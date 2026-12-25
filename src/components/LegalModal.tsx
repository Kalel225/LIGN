import React from 'react';
import { X } from 'lucide-react';
import { LEGAL_DOCUMENTS } from '../data/catalog';
import { LegalDocKey } from '../types/lign';
import { SwipeableSheet } from './SwipeableSheet';

interface LegalModalProps {
  docKey: LegalDocKey | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ docKey, onClose }) => {
  if (!docKey) return null;
  const doc = LEGAL_DOCUMENTS[docKey];

  return (
    <div
      className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      onClick={onClose}
    >
      <SwipeableSheet
        onClose={onClose}
        className="papier-mache-surface w-full max-w-2xl h-[92dvh] sm:h-auto sm:max-h-[85vh] rounded-t-[28px] sm:rounded-[26px] overflow-y-auto border-t sm:border border-[#14213D]/12 ios-sheet-shadow ios-sheet-enter text-[#14213D]"
      >
        <div
          data-swipe-handle="true"
          className="sticky top-0 z-10 ios-glass-bar border-b border-[#14213D]/10 touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
            <div className="ios-grabber" />
          </div>
          <div className="px-5 sm:px-6 py-4 sm:py-5 flex items-start justify-between gap-4">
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
              className="w-9 h-9 rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D]/[0.13] text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 pb-safe space-y-4">
          {doc.sections.map((section) => (
            <div key={section.heading} className="p-4 sm:p-5 rounded-[18px] ios-surface-card">
              <h3 className="text-sm font-bold text-[#14213D] mb-1.5">{section.heading}</h3>
              <p className="text-sm text-[#3A4966] leading-relaxed">{section.body}</p>
            </div>
          ))}

          <div className="pt-3 border-t border-[#14213D]/10 text-xs text-[#3A4966] leading-relaxed px-1">
            Note liminaire : Modèle opérationnel LIGN établi selon le droit
            ivoirien et l’espace OHADA, soumis à revue finale d’un conseil inscrit au Barreau de
            Côte d’Ivoire avant mise en production officielle.
          </div>
        </div>
      </SwipeableSheet>
    </div>
  );
};
