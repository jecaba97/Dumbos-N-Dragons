import React, { useRef, useState } from 'react';
import { Camera, Trash2, User } from 'lucide-react';
import { processPortraitImage } from '../../engine/portrait';
import { ClassEmblem } from './RpgDecorations';

interface CharacterPortraitProps {
  src?: string;
  name: string;
  classId?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<CharacterPortraitProps['size']>, string> = {
  xs: 'w-10 h-10',
  sm: 'w-11 h-11',
  md: 'w-14 h-14',
  lg: 'w-24 h-24',
};

const ICON_CLASSES: Record<NonNullable<CharacterPortraitProps['size']>, string> = {
  xs: 'w-5 h-5',
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-12 h-12',
};

export const CharacterPortrait: React.FC<CharacterPortraitProps> = ({
  src,
  name,
  classId,
  size = 'md',
  className = '',
}) => {
  return (
    <div
      className={`${SIZE_CLASSES[size]} shrink-0 border-2 overflow-hidden flex items-center justify-center ${className}`}
      style={{
        borderColor: 'var(--theme-border)',
        backgroundColor: 'var(--theme-subtle)',
        color: 'var(--theme-ink)',
      }}
    >
      {src ? (
        <img
          src={src}
          alt={`Retrato de ${name || 'personaje'}`}
          className="w-full h-full object-cover grayscale contrast-150"
        />
      ) : (
        <ClassEmblem classId={classId} className={ICON_CLASSES[size]} />
      )}
    </div>
  );
};

interface PortraitUploaderProps {
  portrait?: string;
  name: string;
  onChange: (portrait: string | undefined) => void;
  compact?: boolean;
}

export const PortraitUploader: React.FC<PortraitUploaderProps> = ({
  portrait,
  name,
  onChange,
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setProcessing(true);
    setError(null);
    try {
      const dataUrl = await processPortraitImage(file);
      onChange(dataUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al procesar la imagen.');
    } finally {
      setProcessing(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3.5">
        {/* Marco en Modo Tinta con pequeña marca roja para cambiar/eliminar */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={processing}
            aria-label={portrait ? 'Cambiar retrato del personaje' : 'Subir retrato del personaje'}
            className="block group focus:outline-none"
          >
            <div
              className={`${
                compact ? 'w-20 h-20' : 'w-24 h-24'
              } border-2 border-black bg-paper-muted overflow-hidden flex items-center justify-center relative`}
            >
              {portrait ? (
                <img
                  src={portrait}
                  alt={`Retrato de ${name || 'personaje'}`}
                  className="w-full h-full object-cover grayscale contrast-150"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-ink-muted p-1 text-center">
                  <User className="w-8 h-8" />
                  <span className="text-[9px] font-bold uppercase tracking-wider mt-0.5">
                    Sin retrato
                  </span>
                </div>
              )}
            </div>
            {/* Marca en rojo intenso para cambiar */}
            <span
              className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-crimson text-white border-2 border-black flex items-center justify-center group-hover:bg-crimson-dark transition-colors"
              title={portrait ? 'Cambiar imagen' : 'Subir imagen'}
            >
              <Camera className="w-3.5 h-3.5" />
            </span>
          </button>

          {/* Marca en rojo intenso para eliminar si ya hay imagen */}
          {portrait && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                onChange(undefined);
              }}
              aria-label="Eliminar retrato"
              title="Eliminar retrato"
              className="absolute -top-1.5 -right-1.5 w-6 h-6 bg-crimson text-white border-2 border-black flex items-center justify-center hover:bg-crimson-dark transition-colors"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          )}
        </div>

        {/* Texto de ayuda y botones explícitos */}
        <div className="min-w-0 flex-1 space-y-1.5">
          <div>
            <p className="sheet-label text-ink">Retrato en Modo Tinta</p>
            <p className="text-[11px] text-ink-secondary leading-snug mt-0.5">
              Recorte automático 1:1 (256×256px) con filtro de tinta de alto contraste.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={processing}
              onClick={() => inputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 min-h-[34px] text-xs font-bold bg-crimson text-white border-2 border-black hover:bg-crimson-dark active:translate-y-[1px] disabled:opacity-50"
            >
              <Camera className="w-3.5 h-3.5" />
              <span>{processing ? 'Procesando...' : portrait ? 'Cambiar imagen' : 'Subir retrato'}</span>
            </button>
            {portrait && (
              <button
                type="button"
                disabled={processing}
                onClick={() => {
                  setError(null);
                  onChange(undefined);
                }}
                className="inline-flex items-center gap-1 px-2.5 min-h-[34px] text-xs font-bold bg-paper-pure text-crimson border-2 border-crimson hover:bg-crimson-soft active:translate-y-[1px]"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Eliminar</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <p className="text-xs font-bold text-crimson">{error}</p>
      )}

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />
    </div>
  );
};
