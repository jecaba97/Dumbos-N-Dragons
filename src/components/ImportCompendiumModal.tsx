import React from 'react';
import { AlertTriangle, Database, Download, Loader2, RefreshCw } from 'lucide-react';
import { formatCompendiumCounts, type CompendiumCounts } from '../engine/compendiumDb';
import type { CompendiumPack } from '../types/dnd';
import { Modal } from './ui/Modal';

interface ImportCompendiumModalProps {
  loading: boolean;
  loadingUrl: string | null;
  pendingCompendium: { pack: CompendiumPack; counts: CompendiumCounts } | null;
  errorMessage: string | null;
  existingPack: CompendiumPack | null;
  saving?: boolean;
  onConfirmImport: (pack: CompendiumPack) => void;
  onCancel: () => void;
}

export const ImportCompendiumModal: React.FC<ImportCompendiumModalProps> = ({
  loading,
  loadingUrl,
  pendingCompendium,
  errorMessage,
  existingPack,
  saving = false,
  onConfirmImport,
  onCancel,
}) => {
  const isOpen = Boolean(loading || pendingCompendium || errorMessage);
  if (!isOpen) return null;

  const title = loading
    ? 'Descargando Compendio...'
    : errorMessage
      ? 'Error al Cargar Compendio'
      : existingPack
        ? 'Actualizar Compendio Compartido'
        : 'Importar Compendio Compartido';

  const subtitle = loading
    ? 'Validando paquete JSON remoto'
    : errorMessage
      ? 'No se pudo importar desde el enlace mágico'
      : 'Enlace mágico de compendio (IndexedDB)';

  return (
    <Modal open={isOpen} onClose={onCancel} title={title} subtitle={subtitle}>
      {loading ? (
        <div className="space-y-4">
          <div className="sheet-box p-4 flex items-center gap-3">
            <Loader2 className="w-6 h-6 text-crimson animate-spin shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-ink">Descargando JSON remoto...</p>
              {loadingUrl && (
                <p className="text-[11px] font-mono text-ink-secondary truncate mt-0.5">
                  {loadingUrl}
                </p>
              )}
            </div>
          </div>
          <button type="button" onClick={onCancel} className="btn-paper w-full">
            Cancelar
          </button>
        </div>
      ) : errorMessage ? (
        <div className="space-y-4">
          <div className="p-3.5 border-2 border-crimson bg-crimson-soft flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
            <div className="text-xs text-ink leading-relaxed space-y-1">
              <p className="font-bold text-crimson-dark">No se pudo completar la importación</p>
              <p>{errorMessage}</p>
            </div>
          </div>
          <button type="button" onClick={onCancel} className="btn-ink w-full">
            Entendido
          </button>
        </div>
      ) : pendingCompendium ? (
        <div className="space-y-4">
          <div className="sheet-box p-3.5 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="sheet-label text-crimson flex items-center gap-1">
                  <Database className="w-3.5 h-3.5" />
                  Compendio Detectado
                </span>
                <h3 className="sheet-title text-xl break-words mt-0.5">
                  {pendingCompendium.pack.name}
                </h3>
                <p className="text-xs text-ink-secondary mt-0.5">
                  ID: <span className="font-mono">{pendingCompendium.pack.id}</span>
                  {pendingCompendium.pack.author ? ` · por ${pendingCompendium.pack.author}` : ''}
                </p>
              </div>
              <div className="border-2 border-ink bg-ink text-white px-2.5 py-1 text-center shrink-0">
                <span className="block text-[9px] uppercase tracking-wider">Versión</span>
                <span className="font-mono font-bold text-sm leading-none">
                  v{pendingCompendium.pack.version}
                </span>
              </div>
            </div>

            {pendingCompendium.pack.description && (
              <p className="text-xs text-ink leading-relaxed">
                {pendingCompendium.pack.description}
              </p>
            )}

            <div className="bg-paper border border-ink p-2.5 text-xs">
              <span className="font-bold text-ink block">Contenido detectado:</span>
              <span className="font-mono font-bold text-crimson block mt-0.5">
                {formatCompendiumCounts(pendingCompendium.counts)}
              </span>
            </div>

            {pendingCompendium.pack.sourceUrl && (
              <p className="text-[11px] font-mono text-ink-muted truncate" title={pendingCompendium.pack.sourceUrl}>
                Origen: {pendingCompendium.pack.sourceUrl}
              </p>
            )}
          </div>

          {existingPack && (
            <div className="p-3 border-2 border-crimson bg-crimson-soft/60 flex items-start gap-2 text-xs">
              <RefreshCw className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
              <p className="text-ink leading-relaxed">
                Ya tienes instalado <strong>{existingPack.name}</strong> (v{existingPack.version}). Al confirmar, se sobrescribirá con esta versión en <code>IndexedDB</code>.
              </p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <button type="button" onClick={onCancel} className="btn-paper" disabled={saving}>
              Cancelar
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => onConfirmImport(pendingCompendium.pack)}
              className="btn-primary shadow-ink"
            >
              {existingPack ? <RefreshCw className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              <span>{saving ? 'Guardando...' : existingPack ? 'Actualizar' : 'Importar'}</span>
            </button>
          </div>
        </div>
      ) : null}
    </Modal>
  );
};
