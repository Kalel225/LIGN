import React from 'react';
import { X } from 'lucide-react';
import { LEGAL_DOCUMENTS } from '../data/catalog';
import { LegalDocKey } from '../types/lign';

interface LegalModalProps {
  docKey: LegalDocKey | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ docKey, onClose }) => {
  if (!docKey) return null;
  const doc = LEGAL_DOCUMENTS[docKey];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#14213D]/55 backdrop-blur-[2px] flex items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <div
        className="papier-mache-surface w-full max-w-2xl h-[100dvh] sm:h-auto sm:max-h-[85vh] overflow-y-auto border-0 sm:border border-[#BEB099] text-[#14213D]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 sm:px-6 py-4 sm:py-5 border-b border-[#BEB099] flex items-start justify-between gap-4 sticky top-0 papier-mache-surface">
          <div>
            <h2 id="legal-modal-title" className="lign-text-h2 font-bold text-[#14213D]">
              {doc.title}
            </h2>
            <p className="text-xs text-[#3A4966] mt-1">{doc.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le document juridique"
            className="p-1.5 text-[#3A4966] hover:text-[#14213D] rounded-none"
          >
            <X className="w-5 h-5" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-6">
          {doc.sections.map((section) => (
            <div key={section.heading}>
              <h3 className="text-sm font-bold text-[#14213D] mb-1.5">{section.heading}</h3>
              <p className="text-sm text-[#3A4966] leading-relaxed">{section.body}</p>
            </div>
          ))}

          <div className="pt-4 border-t border-[#BEB099] text-xs text-[#3A4966]">
            Note liminaire : Modèle opérationnel LIGN COMMERCE CI SARL établi selon le droit
            ivoirien et l’espace OHADA, soumis à revue finale d’un conseil inscrit au Barreau de
            Côte d’Ivoire avant mise en production officielle.
          </div>
        </div>
      </div>
    </div>
  );
};
