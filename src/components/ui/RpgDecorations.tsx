import React from 'react';

interface ClassEmblemProps {
  classId?: string;
  className?: string;
}

/**
 * Emblemas geométricos lineales minimalistas para las 12 clases de D&D 2024
 * + un d20 lineal como respaldo para clases personalizadas o desconocidas.
 * Todos heredan currentColor para el trazo principal y --theme-accent para detalles sutiles.
 */
export const ClassEmblem: React.FC<ClassEmblemProps> = ({
  classId,
  className = 'w-6 h-6',
}) => {
  const normalized = (classId ?? '').trim().toLowerCase();
  const commonProps = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.75,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    className,
    'aria-hidden': true as const,
  };

  switch (normalized) {
    case 'barbaro':
      // Hacha doble
      return (
        <svg {...commonProps}>
          <line x1="12" y1="3" x2="12" y2="21" />
          <path d="M12 6C9.5 4.5 6.5 5 5 7.5C6.5 9.5 9.5 10 12 10" />
          <path d="M12 6C14.5 4.5 17.5 5 19 7.5C17.5 9.5 14.5 10 12 10" />
          <circle cx="12" cy="8" r="1" fill="var(--theme-accent)" stroke="none" />
        </svg>
      );

    case 'bardo':
      // Laúd / nota geométrica
      return (
        <svg {...commonProps}>
          <path d="M13 4v10.5a3.5 3.5 0 1 1-2-3.16V6l7-2v3.5" />
          <circle cx="9.5" cy="14.5" r="1" fill="var(--theme-accent)" stroke="none" />
          <line x1="13" y1="9" x2="18" y2="7.5" stroke="var(--theme-accent)" />
        </svg>
      );

    case 'brujo':
      // Ojo / pacto arcano
      return (
        <svg {...commonProps}>
          <path d="M2.5 12S6.5 6.5 12 6.5 21.5 12 21.5 12 17.5 17.5 12 17.5 2.5 12 2.5 12Z" />
          <circle cx="12" cy="12" r="2.75" stroke="var(--theme-accent)" />
          <path d="M12 10.2v3.6" />
          <path d="M12 3.5v1.5M12 19v1.5" stroke="var(--theme-accent)" />
        </svg>
      );

    case 'clerigo':
      // Maza / estrella sagrada
      return (
        <svg {...commonProps}>
          <line x1="12" y1="13" x2="12" y2="21" />
          <circle cx="12" cy="8.5" r="3.5" />
          <line x1="12" y1="2.5" x2="12" y2="5" stroke="var(--theme-accent)" />
          <line x1="6" y1="8.5" x2="8.5" y2="8.5" stroke="var(--theme-accent)" />
          <line x1="15.5" y1="8.5" x2="18" y2="8.5" stroke="var(--theme-accent)" />
          <line x1="9" y1="17" x2="15" y2="17" />
        </svg>
      );

    case 'druida':
      // Hoja / media luna
      return (
        <svg {...commonProps}>
          <path d="M5 19c0-8 5.5-14 14-14 0 8.5-6 14-14 14Z" />
          <path d="M5 19L15 9" stroke="var(--theme-accent)" />
          <path d="M9.5 14.5l-1-3" />
          <path d="M12 12l3 1" />
        </svg>
      );

    case 'explorador':
      // Arco y flecha
      return (
        <svg {...commonProps}>
          <path d="M6 19C4 14 5.5 7 11.5 4.5" />
          <line x1="6" y1="19" x2="11.5" y2="4.5" />
          <line x1="5" y1="19" x2="19" y2="5" stroke="var(--theme-accent)" />
          <polyline points="14.5 5 19 5 19 9.5" stroke="var(--theme-accent)" />
        </svg>
      );

    case 'guerrero':
      // Espada recta
      return (
        <svg {...commonProps}>
          <line x1="12" y1="3" x2="12" y2="21" />
          <polyline points="9.5 5.5 12 3 14.5 5.5" />
          <line x1="7" y1="15" x2="17" y2="15" stroke="var(--theme-accent)" />
          <circle cx="12" cy="20.5" r="0.9" fill="var(--theme-accent)" stroke="none" />
        </svg>
      );

    case 'hechicero':
      // Llama / chispa geométrica
      return (
        <svg {...commonProps}>
          <path d="M12 3.5c2 3 5.5 5.5 5.5 10a5.5 5.5 0 0 1-11 0c0-2.5 1.2-4.6 2.5-6 .3 1.4 1.2 2.2 2 2.5-.2-2.4.2-4.6 1-6.5Z" />
          <path d="M12 14l1.2 2-1.2 1.8-1.2-1.8L12 14Z" stroke="var(--theme-accent)" />
        </svg>
      );

    case 'mago':
      // Grimorio / estrella arcana
      return (
        <svg {...commonProps}>
          <path d="M5 4.5h11.5a2 2 0 0 1 2 2V19a.5.5 0 0 1-.5.5H7a2 2 0 0 1-2-2V4.5Z" />
          <line x1="5" y1="16.5" x2="18.5" y2="16.5" />
          <path
            d="M12 7.5l1 2.2 2.2 1-2.2 1-1 2.2-1-2.2-2.2-1 2.2-1 1-2.2Z"
            stroke="var(--theme-accent)"
          />
        </svg>
      );

    case 'monje':
      // Círculo zen / energía interior
      return (
        <svg {...commonProps}>
          <circle cx="12" cy="12" r="8" />
          <path d="M12 4a4 4 0 0 1 0 8 4 4 0 0 0 0 8" stroke="var(--theme-accent)" />
          <circle cx="12" cy="8" r="1" fill="currentColor" stroke="none" />
          <circle cx="12" cy="16" r="1" fill="var(--theme-accent)" stroke="none" />
        </svg>
      );

    case 'paladin':
      // Escudo y espada
      return (
        <svg {...commonProps}>
          <path d="M12 3.5l7 2.8v5.5c0 4.2-2.9 7.6-7 8.7-4.1-1.1-7-4.5-7-8.7V6.3L12 3.5Z" />
          <line x1="12" y1="7" x2="12" y2="16.5" stroke="var(--theme-accent)" />
          <line x1="8.5" y1="10.5" x2="15.5" y2="10.5" stroke="var(--theme-accent)" />
        </svg>
      );

    case 'picaro':
      // Daga estilizada
      return (
        <svg {...commonProps}>
          <path d="M19 5l-9.5 9.5" />
          <path d="M19 5l-3 7.5-4.5 2L14 10 19 5Z" />
          <line x1="7.5" y1="12.5" x2="11.5" y2="16.5" stroke="var(--theme-accent)" />
          <line x1="5" y1="19" x2="9.5" y2="14.5" />
        </svg>
      );

    default:
      // Respaldo: d20 lineal
      return (
        <svg {...commonProps}>
          <polygon points="12 2.5 20.2 7.2 20.2 16.8 12 21.5 3.8 16.8 3.8 7.2" />
          <polygon points="12 6.8 16.8 15 7.2 15" stroke="var(--theme-accent)" />
          <line x1="12" y1="2.5" x2="12" y2="6.8" />
          <line x1="20.2" y1="7.2" x2="16.8" y2="15" />
          <line x1="3.8" y1="7.2" x2="7.2" y2="15" />
          <line x1="12" y1="21.5" x2="16.8" y2="15" />
          <line x1="12" y1="21.5" x2="7.2" y2="15" />
        </svg>
      );
  }
};

interface RpgDividerProps {
  variant?: 'diamond' | 'd20';
  className?: string;
}

/**
 * Divisor horizontal fino interrumpido en el centro por un rombo o un d20 lineal.
 */
export const RpgDivider: React.FC<RpgDividerProps> = ({
  variant = 'diamond',
  className = '',
}) => {
  return (
    <div
      className={`flex items-center gap-3 my-2 select-none ${className}`}
      aria-hidden="true"
    >
      <div
        className="flex-1 h-px"
        style={{ backgroundColor: 'var(--theme-border)', opacity: 0.3 }}
      />
      {variant === 'd20' ? (
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--theme-border)"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 shrink-0 opacity-60"
        >
          <polygon points="12 2.5 20.2 7.2 20.2 16.8 12 21.5 3.8 16.8 3.8 7.2" />
          <polygon points="12 7 16.5 14.8 7.5 14.8" stroke="var(--theme-accent)" />
        </svg>
      ) : (
        <span
          className="w-2 h-2 rotate-45 border shrink-0 opacity-60"
          style={{
            borderColor: 'var(--theme-border)',
            backgroundColor: 'var(--theme-surface)',
          }}
        />
      )}
      <div
        className="flex-1 h-px"
        style={{ backgroundColor: 'var(--theme-border)', opacity: 0.3 }}
      />
    </div>
  );
};

interface ArmorClassShieldProps {
  children: React.ReactNode;
  className?: string;
}

/**
 * Marco de escudo geométrico minimalista que envuelve el valor de CA en Combate.
 */
export const ArmorClassShield: React.FC<ArmorClassShieldProps> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`relative inline-flex items-center justify-center w-16 h-16 ${className}`}>
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="absolute inset-0 w-full h-full"
        aria-hidden="true"
      >
        <path
          d="M32 4L56 12.5V29.5C56 44.5 45.8 54.6 32 60C18.2 54.6 8 44.5 8 29.5V12.5L32 4Z"
          fill="var(--theme-surface)"
          stroke="var(--theme-border)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <path
          d="M32 9L51 15.8V29.2C51 41.2 42.9 49.4 32 54C21.1 49.4 13 41.2 13 29.2V15.8L32 9Z"
          stroke="var(--theme-accent)"
          strokeWidth="1.25"
          strokeOpacity="0.45"
          strokeLinejoin="round"
        />
      </svg>
      <div className="relative z-10 flex items-center justify-center">{children}</div>
    </div>
  );
};
