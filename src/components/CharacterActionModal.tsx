import React, { useState } from 'react';
import {
  ArrowUpCircle,
  Download,
  Heart,
  Pencil,
  Play,
  Printer,
  QrCode,
  Shield,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { computeCharacterStats } from '../engine/rules';
import { useAppStore } from '../store/useAppStore';
import type { Character } from '../types/dnd';
import { CharacterPortrait } from './ui/CharacterPortrait';
import { Modal } from './ui/Modal';

interface CharacterActionModalProps {
  character: Character | null;
  onClose: () => void;
  onPlay: (id: string) => void;
  onEdit: (id: string) => void;
  onLevelUp: (id: string) => void;
  onShare: (id: string) => void;
  onPrint: (id: string) => void;
  onExport: (id: string) => void;
  onDelete: (id: string) => void;
}

export const CharacterActionModal: React.FC<CharacterActionModalProps> = ({
  character,
  onClose,
  onPlay,
  onEdit,
  onLevelUp,
  onShare,
  onPrint,
  onExport,
  onDelete,
}) => {
  const { allClasses, allSpecies, allFeats } = useAppStore();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!character) return null;

  const stats = computeCharacterStats(character, allClasses, allSpecies, allFeats);

  const handleClose = () => {
    setConfirmDelete(false);
    onClose();
  };

  return (
    <Modal
      open={Boolean(character)}
      onClose={handleClose}
      title={character.name || 'Sin nombre'}
      subtitle={`${character.speciesName} · ${character.className} Nivel ${character.level}`}
    >
      <div className="space-y-4">
        {/* Retrato (si existe) + Resumen rápido */}
        <div className="flex items-stretch gap-3">
          {character.portrait && (
            <CharacterPortrait
              src={character.portrait}
              name={character.name}
              size="md"
              className="self-center"
            />
          )}
          <div className="grid grid-cols-3 border-2 border-ink bg-paper-pure text-center flex-1">
            <div className="p-2.5 border-r border-ink">
              <span className="sheet-label block">PG</span>
              <div className="flex items-center justify-center gap-1 mt-0.5 font-mono font-bold text-base num">
                <Heart className="w-4 h-4 text-crimson" />
                <span>
                  {character.hpCurrent}/{stats.hpMax}
                </span>
              </div>
            </div>
            <div className="p-2.5 border-r border-ink">
              <span className="sheet-label block">CA</span>
              <div className="flex items-center justify-center gap-1 mt-0.5 font-mono font-bold text-base num">
                <Shield className="w-4 h-4" />
                <span>{stats.armorClass}</span>
              </div>
            </div>
            <div className="p-2.5">
              <span className="sheet-label block">Competencia</span>
              <div className="flex items-center justify-center gap-1 mt-0.5 font-mono font-bold text-base num">
                {character.heroicInspiration && <Sparkles className="w-4 h-4 text-crimson" />}
                <span>+{stats.proficiencyBonus}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Acciones principales: Jugar vs Editar */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => {
              handleClose();
              onPlay(character.id);
            }}
            className="btn-primary flex-col py-3 min-h-[64px]"
          >
            <Play className="w-5 h-5" />
            <span>Jugar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              handleClose();
              onEdit(character.id);
            }}
            className="btn-paper flex-col py-3 min-h-[64px]"
          >
            <Pencil className="w-5 h-5" />
            <span>Editar</span>
          </button>
        </div>

        {/* Acciones secundarias */}
        <div className="border-t-2 border-ink pt-3 space-y-2">
          <button
            type="button"
            disabled={character.level >= 20}
            onClick={() => {
              handleClose();
              onLevelUp(character.id);
            }}
            className="btn-paper-thin w-full justify-start"
          >
            <ArrowUpCircle className="w-5 h-5 text-crimson" />
            <span>
              {character.level >= 20
                ? 'Nivel máximo alcanzado (20)'
                : `Subir a Nivel ${character.level + 1}`}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const id = character.id;
              handleClose();
              onShare(id);
            }}
            className="btn-paper-thin w-full justify-start"
          >
            <QrCode className="w-5 h-5 text-crimson" />
            <span>Compartir / QR</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const id = character.id;
              handleClose();
              onPrint(id);
            }}
            className="btn-paper-thin w-full justify-start"
          >
            <Printer className="w-5 h-5" />
            <span>Imprimir / PDF</span>
          </button>

          <button
            type="button"
            onClick={() => onExport(character.id)}
            className="btn-paper-thin w-full justify-start"
          >
            <Download className="w-5 h-5" />
            <span>Exportar JSON</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="btn-danger-outline w-full justify-start"
            >
              <Trash2 className="w-5 h-5" />
              <span>Eliminar personaje</span>
            </button>
          ) : (
            <div className="p-3 border-2 border-crimson bg-crimson-soft space-y-2">
              <p className="text-xs font-bold text-crimson-dark">
                ¿Seguro que quieres borrar a "{character.name}"? Esta acción no se puede deshacer.
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="btn-paper-thin flex-1 text-xs"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = character.id;
                    handleClose();
                    onDelete(id);
                  }}
                  className="btn-primary flex-1 text-xs"
                >
                  Sí, eliminar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};
