import React from 'react';
import { ArrowLeft, Compass, FileEdit } from 'lucide-react';

interface CreationChoicePageProps {
  onBack: () => void;
  onSelectWizard: () => void;
  onSelectFreeEdit: () => void;
}

export const CreationChoicePage: React.FC<CreationChoicePageProps> = ({
  onBack,
  onSelectWizard,
  onSelectFreeEdit,
}) => {
  return (
    <div className="min-h-screen bg-paper pb-10">
      <header className="bg-paper-pure border-b-2 border-ink px-4 py-3">
        <div className="max-w-xl mx-auto flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center border-2 border-ink bg-paper-pure"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h1 className="sheet-title text-xl">Crear Personaje</h1>
            <p className="text-xs text-ink-secondary">Elige cómo construir tu ficha de D&amp;D 2024</p>
          </div>
        </div>
      </header>

      <main className="max-w-xl mx-auto px-4 pt-6 space-y-4">
        <button
          type="button"
          onClick={onSelectWizard}
          className="w-full text-left sheet-box p-5 shadow-ink hover:bg-paper-muted active:translate-y-[1px] space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 font-serif font-bold text-xl">
              <Compass className="w-6 h-6 text-crimson" />
              Asistente Guiado
            </span>
            <span className="text-[11px] font-bold uppercase px-2 py-0.5 bg-crimson text-white">
              Recomendado
            </span>
          </div>
          <p className="text-sm text-ink-secondary">
            Paso a paso siguiendo las reglas de 2024: Especie → Clase y Nivel → Trasfondo y Atributos (Compra de
            puntos / Array estándar / Manual) → Dotes de Origen y Competencias → Equipo inicial → Resumen.
          </p>
          <p className="text-xs font-bold uppercase tracking-wider text-ink">
            Aplica automáticamente bonificadores, rasgos y cálculos →
          </p>
        </button>

        <button
          type="button"
          onClick={onSelectFreeEdit}
          className="w-full text-left sheet-box p-5 shadow-ink hover:bg-paper-muted active:translate-y-[1px] space-y-3"
        >
          <div className="flex items-center gap-2 font-serif font-bold text-xl">
            <FileEdit className="w-6 h-6 text-ink" />
            <span>Edición Libre</span>
          </div>
          <p className="text-sm text-ink-secondary">
            Abre directamente la ficha completa desbloqueada para rellenar manualmente cualquier atributo,
            competencia, arma, conjuro o sobrescritura manteniendo activo el motor de cálculos automáticos.
          </p>
          <p className="text-xs font-bold uppercase tracking-wider text-ink">
            Ideal para veteranos o trasladar fichas de mesa →
          </p>
        </button>
      </main>
    </div>
  );
};
