import { useCallback, useEffect, useState } from 'react';

export const WAKE_LOCK_STORAGE_KEY = 'dumbos_n_dragons_wakelock_v1';

export function isWakeLockSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  return 'wakeLock' in navigator && typeof navigator.wakeLock?.request === 'function';
}

export function loadWakeLockEnabled(): boolean {
  try {
    if (typeof window === 'undefined') return false;
    return window.localStorage.getItem(WAKE_LOCK_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveWakeLockEnabled(enabled: boolean): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(WAKE_LOCK_STORAGE_KEY, String(enabled));
  } catch {
    // Ignorar errores de cuota o modo privado
  }
}

const listeners = new Set<(enabled: boolean) => void>();
let currentEnabled: boolean | null = null;

function getCurrentEnabled(): boolean {
  if (currentEnabled === null) {
    currentEnabled = loadWakeLockEnabled();
  }
  return currentEnabled;
}

export function setWakeLockEnabled(next: boolean): void {
  currentEnabled = next;
  saveWakeLockEnabled(next);
  listeners.forEach((fn) => fn(next));
}

export function useWakeLock() {
  const supported = isWakeLockSupported();
  const [enabled, setEnabledState] = useState<boolean>(() => getCurrentEnabled());

  useEffect(() => {
    const sync = (next: boolean) => setEnabledState(next);
    listeners.add(sync);
    setEnabledState(getCurrentEnabled());
    return () => {
      listeners.delete(sync);
    };
  }, []);

  const setEnabled = useCallback((next: boolean) => {
    setWakeLockEnabled(next);
  }, []);

  const toggle = useCallback(() => {
    setWakeLockEnabled(!getCurrentEnabled());
  }, []);

  return { supported, enabled, setEnabled, toggle };
}

/**
 * Mantiene el Screen Wake Lock activo a nivel global mientras el usuario tenga
 * activada la preferencia, re-adquiriéndolo automáticamente al volver a la pestaña.
 */
export function useWakeLockManager(): void {
  const { supported, enabled } = useWakeLock();

  useEffect(() => {
    if (!supported || !enabled) return;

    let sentinel: WakeLockSentinel | null = null;
    let disposed = false;

    const releaseSentinel = async () => {
      if (!sentinel) return;
      const current = sentinel;
      sentinel = null;
      try {
        await current.release();
      } catch {
        // Silencioso para nunca romper la app
      }
    };

    const requestSentinel = async () => {
      if (disposed || document.visibilityState !== 'visible') return;
      if (sentinel && !sentinel.released) return;
      try {
        const acquired = await navigator.wakeLock.request('screen');
        if (disposed) {
          try {
            await acquired.release();
          } catch {
            // Silencioso
          }
          return;
        }
        sentinel = acquired;
        acquired.addEventListener('release', () => {
          if (sentinel === acquired) {
            sentinel = null;
          }
        });
      } catch {
        // Silencioso (batería baja, política del navegador, etc.)
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        void requestSentinel();
      }
    };

    void requestSentinel();
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseSentinel();
    };
  }, [supported, enabled]);
}
