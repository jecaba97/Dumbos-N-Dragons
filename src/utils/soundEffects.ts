const SOUND_BASE = `${import.meta.env.BASE_URL}sounds/`;

const DAMAGE_TYPE_SOUND_MAP: Record<string, string> = {
  // Español
  fuego: 'damage-fire.mp3',
  frio: 'damage-cold.mp3',
  relampago: 'damage-lightning.mp3',
  trueno: 'damage-thunder.mp3',
  acido: 'damage-acid-poison.mp3',
  veneno: 'damage-acid-poison.mp3',
  radiante: 'damage-radiant.mp3',
  necrotico: 'damage-necrotic.mp3',
  psiquico: 'damage-psychic.mp3',
  fuerza: 'damage-force.mp3',
  cortante: 'damage-slashing.mp3',
  perforante: 'damage-piercing.mp3',
  contundente: 'damage-bludgeoning.mp3',
  // Inglés
  fire: 'damage-fire.mp3',
  cold: 'damage-cold.mp3',
  lightning: 'damage-lightning.mp3',
  thunder: 'damage-thunder.mp3',
  acid: 'damage-acid-poison.mp3',
  poison: 'damage-acid-poison.mp3',
  radiant: 'damage-radiant.mp3',
  necrotic: 'damage-necrotic.mp3',
  psychic: 'damage-psychic.mp3',
  force: 'damage-force.mp3',
  slashing: 'damage-slashing.mp3',
  piercing: 'damage-piercing.mp3',
  bludgeoning: 'damage-bludgeoning.mp3',
};

const audioCache = new Map<string, HTMLAudioElement>();

function normalizeKey(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
}

export function isRangedWeaponCategory(category?: string | null): boolean {
  if (!category) return false;
  const normalized = normalizeKey(category);
  return (
    normalized === 'simple-ranged' ||
    normalized === 'martial-ranged' ||
    normalized.includes('ranged')
  );
}

function getOrCreateAudio(fileName: string): HTMLAudioElement {
  const src = `${SOUND_BASE}${fileName}`;
  const existing = audioCache.get(src);
  if (existing) return existing;
  const audio = new Audio(src);
  audio.preload = 'auto';
  audioCache.set(src, audio);
  return audio;
}

export function playSound(fileName: string, isMuted = false, volume = 0.7): void {
  if (isMuted || typeof window === 'undefined' || typeof Audio === 'undefined') return;
  try {
    const audio = getOrCreateAudio(fileName);
    audio.volume = Math.max(0, Math.min(1, volume));
    audio.currentTime = 0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      void playPromise.catch(() => {
        // Ignorar bloqueos de autoplay o errores de reproducción sin romper la UI
      });
    }
  } catch {
    // Entorno sin soporte de audio
  }
}

export function playDiceRollSound(isMuted = false): void {
  playSound('dice-roll.mp3', isMuted, 0.75);
}

export function playSpellSound(isMuted = false): void {
  playSound('spell-sound.mp3', isMuted, 0.7);
}

export interface PlayDamageSoundOptions {
  isRangedWeapon?: boolean;
}

/**
 * Reproduce el efecto de sonido correspondiente al tipo de daño o arma de rango.
 * - Si `options.isRangedWeapon` es true, reproduce `damage-arrow.mp3`.
 * - En caso contrario, busca el tipo de daño normalizado (ES/EN).
 * - Si no coincide ningún tipo, reproduce `spell-sound.mp3`.
 */
export function playDamageSound(
  damageType?: string | null,
  isMuted = false,
  options?: PlayDamageSoundOptions
): void {
  if (options?.isRangedWeapon) {
    playSound('damage-arrow.mp3', isMuted, 0.75);
    return;
  }
  if (!damageType) {
    playSpellSound(isMuted);
    return;
  }
  const key = normalizeKey(damageType);
  const file = DAMAGE_TYPE_SOUND_MAP[key];
  playSound(file ?? 'spell-sound.mp3', isMuted, 0.75);
}
