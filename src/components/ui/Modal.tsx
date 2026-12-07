import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  variant?: 'center' | 'sheet';
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  variant = 'center',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex ${
        variant === 'sheet' ? 'items-end justify-center' : 'items-center justify-center p-4'
      } bg-black/60`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <div
        className={`w-full bg-paper border-2 border-ink flex flex-col max-h-[90vh] ${
          variant === 'sheet' ? 'max-w-xl border-b-0' : 'max-w-md shadow-ink'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 px-4 py-3 border-b-2 border-ink bg-paper-pure">
          <div className="min-w-0">
            <h2 className="sheet-title text-lg leading-tight truncate">{title}</h2>
            {subtitle && <p className="text-xs text-ink-secondary mt-0.5 truncate">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="min-w-[44px] min-h-[44px] -mr-2 -my-1 flex items-center justify-center border border-ink bg-paper-pure hover:bg-paper-muted active:bg-ink active:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="overflow-y-auto p-4">{children}</div>
      </div>
    </div>
  );
};
