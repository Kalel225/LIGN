import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';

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
        className="inline-flex items-center gap-1.5 px-3 py-2 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-none lign-transition whitespace-nowrap shrink-0"
      >
        <Download className="w-3.5 h-3.5" strokeWidth={1.75} />
        <span>Installer {appLabel}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 bg-[#14213D]/60 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Installer l'application ${appLabel}`}
          onClick={() => setShowGuide(false)}
        >
          <div
            className="w-full max-w-md papier-mache-surface border border-[#14213D] p-5 sm:p-6 text-[#14213D] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#BEB099]">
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
                className="p-1 text-[#3A4966] hover:text-[#14213D] rounded-none"
              >
                <X className="w-4 h-4" strokeWidth={1.75} />
              </button>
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
              className="w-full py-2.5 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold rounded-none lign-transition"
            >
              Compris
            </button>
          </div>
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
      className="fixed bottom-4 left-4 z-50 inline-flex items-center gap-2 bg-[#B45309] text-[#F5F1E8] px-3.5 py-2 text-xs font-semibold border border-[#14213D]/30 shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} />
      <span>Mode hors ligne — Données locales actives</span>
    </div>
  );
};
