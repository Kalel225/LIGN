import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { SwipeableSheet } from './SwipeableSheet';

interface PWAInstallButtonProps {
  appLabel: string;
  startPath: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  appLabel,
  startPath,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) {
        setShowGuide(true);
      }
      return;
    }
    setShowGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[12px] shadow-[0_2px_10px_rgba(20,33,61,0.16)] lign-transition whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
        <span>Installer {appLabel}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Installer l'application ${appLabel}`}
          onClick={() => setShowGuide(false)}
        >
          <SwipeableSheet
            onClose={() => setShowGuide(false)}
            className="w-full max-w-md papier-mache-surface ios-sheet-shadow rounded-t-[28px] sm:rounded-[24px] border-t sm:border border-white/50 p-5 sm:p-6 pb-safe text-[#14213D] space-y-4 ios-sheet-enter"
          >
            <div
              data-swipe-handle="true"
              className="touch-none cursor-grab active:cursor-grabbing"
            >
              <div className="pb-2.5 flex justify-center" aria-hidden="true">
                <div className="ios-grabber" />
              </div>
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#14213D]/10">
                <div className="flex items-center gap-2">
                  <Smartphone className="w-4 h-4 text-[#14213D] shrink-0" strokeWidth={1.75} />
                  <h3 className="text-sm font-bold text-[#14213D]">
                    Installer {appLabel} (PWA)
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label="Fermer le guide d’installation"
                  className="w-8 h-8 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.07] text-[#3A4966] hover:text-[#14213D] lign-transition"
                >
                  <X className="w-4 h-4" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            {isIOS ? (
              <div className="space-y-2 text-xs text-[#3A4966] leading-relaxed">
                <p className="font-semibold text-[#14213D]">Installation sur iPhone / iPad (Safari) :</p>
                <p>
                  1. Appuyez sur le bouton <strong>Partager</strong> dans la barre Safari.
                </p>
                <p>
                  2. Faites défiler et touchez <strong>Sur l’écran d’accueil</strong>.
                </p>
                <p>
                  3. Confirmez pour lancer <strong>{appLabel}</strong> en plein écran hors navigateur.
                </p>
              </div>
            ) : (
              <div className="space-y-2 text-xs text-[#3A4966] leading-relaxed">
                <p className="font-semibold text-[#14213D]">
                  Installation sur Android, Chrome ou Edge :
                </p>
                <p>
                  1. Ouvrez le menu du navigateur (<strong>⋮</strong>) ou cliquez sur l’icône
                  d’installation dans la barre d’adresse.
                </p>
                <p>
                  2. Sélectionnez <strong>Installer l’application</strong> ou{' '}
                  <strong>Ajouter à l’écran d’accueil</strong>.
                </p>
                <p className="font-mono-tabular text-[11px] text-[#14213D] pt-1">
                  Point d’entrée PWA : {startPath}
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[46px] py-2.5 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-[14px] shadow-sm lign-transition"
            >
              Compris
            </button>
          </SwipeableSheet>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 left-4 z-50 inline-flex items-center gap-2 bg-[#B45309]/95 backdrop-blur-xl text-[#F5F1E8] px-4 py-2.5 rounded-full text-xs font-semibold border border-white/20 shadow-[0_12px_28px_rgba(180,83,9,0.3)] ios-toast-enter"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
      <span>Mode hors ligne — Données locales actives</span>
    </div>
  );
};
