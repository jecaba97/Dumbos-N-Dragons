import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Check, Copy, QrCode } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { buildCharacterShareUrl } from '../engine/share';
import type { Character } from '../types/dnd';
import { Modal } from './ui/Modal';

interface ShareCharacterModalProps {
  character: Character | null;
  onClose: () => void;
}

export const ShareCharacterModal: React.FC<ShareCharacterModalProps> = ({
  character,
  onClose,
}) => {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState<string | null>(null);

  useEffect(() => {
    setCopied(false);
    setCopyError(null);
  }, [character?.id]);

  const shareData = useMemo(
    () => (character ? buildCharacterShareUrl(character) : null),
    [character]
  );

  if (!character || !shareData) return null;

  const handleCopyLink = async () => {
    setCopyError(null);
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareData.url);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = shareData.url;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopyError('No se pudo copiar automáticamente. Selecciona el enlace manualmente abajo.');
    }
  };

  return (
    <Modal
      open={Boolean(character)}
      onClose={onClose}
      title="Compartir / Código QR"
      subtitle={`${character.name || 'Sin nombre'} · ${character.className} Nv.${character.level}`}
    >
      <div className="space-y-4">
        <p className="text-xs text-ink-secondary leading-relaxed">
          Escanea este código QR desde otro dispositivo o copia el enlace para transferir esta ficha sin servidor.
        </p>

        {/* Contenedor del Código QR en negro sobre blanco */}
        {!shareData.qrTooLarge ? (
          <div className="bg-paper-pure border-2 border-ink p-4 flex flex-col items-center justify-center shadow-ink">
            <div className="bg-white qr-keep-light p-2">
              <QRCodeSVG
                value={shareData.url}
                size={228}
                level="L"
                bgColor="#FFFFFF"
                fgColor="#000000"
                includeMargin={false}
              />
            </div>
            <div className="mt-3 pt-2 border-t border-ink-rule w-full flex items-center justify-between text-[11px] font-mono text-ink-secondary">
              <span className="inline-flex items-center gap-1 font-bold text-ink">
                <QrCode className="w-3.5 h-3.5 text-crimson" />
                Transferencia directa
              </span>
              <span>{shareData.compressedLength} car.</span>
            </div>
          </div>
        ) : (
          <div className="p-3.5 border-2 border-crimson bg-crimson-soft space-y-1.5 text-xs">
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-crimson shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-crimson-dark">
                  Ficha demasiado extensa para código QR ({shareData.compressedLength} caracteres)
                </p>
                <p className="text-ink mt-0.5">
                  Usa el botón <strong>Copiar enlace</strong> de abajo para enviarla por mensaje o correo, o exporta su archivo <code>.json</code>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Nota discreta sobre exclusión automática del retrato */}
        <p className="text-[11px] text-ink-muted text-center italic">
          El retrato se omite para mantener el código QR ligero
        </p>

        {/* Botón Copiar Enlace con confirmación visual */}
        <button
          type="button"
          onClick={handleCopyLink}
          className={`w-full shadow-ink ${copied ? 'btn-ink' : 'btn-primary'}`}
        >
          {copied ? (
            <>
              <Check className="w-5 h-5 text-crimson" />
              <span>¡Enlace copiado al portapapeles!</span>
            </>
          ) : (
            <>
              <Copy className="w-5 h-5" />
              <span>Copiar enlace</span>
            </>
          )}
        </button>

        {copyError && (
          <div className="space-y-1.5">
            <p className="text-xs font-bold text-crimson">{copyError}</p>
            <input
              type="text"
              readOnly
              value={shareData.url}
              onFocus={(e) => e.currentTarget.select()}
              className="paper-input font-mono text-[11px]"
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
