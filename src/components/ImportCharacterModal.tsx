import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, RefreshCw } from 'lucide-react';
import { MAX_CHARACTERS, type Character } from '../types/dnd';
import { Modal } from './ui/Modal';

interface ImportCharacterModalProps {
  pendingCharacter: Character | null;
  errorMessage: string | null;
  existingCharacters: Character[];
  onConfirmImport: (character: Character) => void;
  onReplaceCharacter: (targetId: string, character: Character) => void;
  onCancel: () => void;
}

export const ImportCharacterModal: React.FC<ImportCharacterModalProps> = ({
  pendingCharacter,
  errorMessage,
  existingCharacters,
  onConfirmImport,
  onReplaceCharacter,
  onCancel,
}) => {
  const [selectedReplaceId, setSelectedReplaceId] = useState<string>('');

  const isOpen = Boolean(pendingCharacter || errorMessage);
  if (!isOpen) return null;

  const isFull = existingCharacters.length >= MAX_CHARACTERS;
  const effectiveReplaceId =
    selectedReplaceId && existingCharacters.some((c) => c.id === selectedReplaceId)
      ? selectedReplaceId
      : existingCharacters[0]?.id ?? '';

  return (
    <Modal
      open={isOpen}
      onClose={onCancel}
      title={errorMessage ? 'Enlace de Importación Inválido' : 'Importar Personaje Compartido'}
      subtitle={
        pendingCharacter
          ? 'Transferencia rápida mediante enlace o código QR'
          : 'No se pudo cargar la ficha desde el enlace'
      }
    >
      {errorMessage ? (
        <div className="space-y-4">
          <div className="p-3.5 border-2 border-crimson bg-crimson-soft flex items-start gap-2.5">
            <AlertTriangle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
            <p className="text-xs text-ink leading-relaxed">{errorMessage}</p>
          </div>
          <button type="button" onClick={onCancel} className="btn-ink w-full">
            Entendido
          </button>
        </div>
      ) : pendingCharacter ? (
        <div className="space-y-4">
          {/* Resumen del personaje a importar: Nombre, Clase, Nivel */}
          <div className="sheet-box p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <span className="sheet-label text-crimson block">Personaje Recibido</span>
                <h3 className="sheet-title text-xl truncate">
                  {pendingCharacter.name || 'Sin nombre'}
                </h3>
                <p className="text-sm text-ink-secondary">
                  {pendingCharacter.speciesName} ·{' '}
                  <strong className="text-ink">{pendingCharacter.className}</strong>
                  {pendingCharacter.subclassName ? ` (${pendingCharacter.subclassName})` : ''}
                </p>
                {pendingCharacter.backgroundName && (
                  <p className="text-xs text-ink-muted mt-0.5">
                    Trasfondo: {pendingCharacter.backgroundName}
                  </p>
                )}
              </div>
              <div className="border-2 border-ink bg-ink text-white px-2.5 py-1 text-center shrink-0">
                <span className="block text-[9px] uppercase tracking-wider">Nivel</span>
                <span className="font-mono font-bold text-lg leading-none num">
                  {pendingCharacter.level}
                </span>
              </div>
            </div>
          </div>

          {!isFull ? (
            <>
              <p className="text-xs text-ink-secondary leading-relaxed">
                ¿Quieres guardar a <strong>{pendingCharacter.name}</strong> en tu cuaderno local?
                Actualmente tienes {existingCharacters.length} de {MAX_CHARACTERS} personajes.
              </p>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button type="button" onClick={onCancel} className="btn-paper">
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmImport(pendingCharacter)}
                  className="btn-primary shadow-ink"
                >
                  <Download className="w-4 h-4" />
                  <span>Importar</span>
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="p-3 border-2 border-crimson bg-crimson-soft flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-crimson shrink-0 mt-0.5" />
                <div className="text-xs space-y-1">
                  <p className="font-bold text-crimson-dark">
                    Límite de {MAX_CHARACTERS} personajes alcanzado ({existingCharacters.length}/{MAX_CHARACTERS})
                  </p>
                  <p className="text-ink">
                    Elige qué personaje existente quieres sustituir por{' '}
                    <strong>{pendingCharacter.name}</strong>, o cancela para borrar uno manualmente primero.
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <span className="sheet-label block">Selecciona el personaje a sustituir</span>
                {existingCharacters.map((existing) => {
                  const selected = effectiveReplaceId === existing.id;
                  return (
                    <button
                      key={existing.id}
                      type="button"
                      onClick={() => setSelectedReplaceId(existing.id)}
                      className={`w-full text-left p-2.5 border-2 flex items-center justify-between gap-2 transition-colors ${
                        selected
                          ? 'border-crimson bg-crimson-soft'
                          : 'border-ink bg-paper-pure hover:bg-paper-muted'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">{existing.name || 'Sin nombre'}</p>
                        <p className="text-xs text-ink-secondary truncate">
                          {existing.speciesName} · {existing.className} Nv.{existing.level}
                        </p>
                      </div>
                      {selected && <CheckCircle2 className="w-5 h-5 text-crimson shrink-0" />}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-1">
                <button type="button" onClick={onCancel} className="btn-paper">
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!effectiveReplaceId}
                  onClick={() => onReplaceCharacter(effectiveReplaceId, pendingCharacter)}
                  className="btn-primary shadow-ink"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Sustituir</span>
                </button>
              </div>
            </div>
          )}
        </div>
      ) : null}
    </Modal>
  );
};
