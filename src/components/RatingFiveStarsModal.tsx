import React, { useState } from 'react';
import { Star, X } from 'lucide-react';
import { SwipeableSheet } from './SwipeableSheet';

interface RatingFiveStarsModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  criteriaOptions: string[];
  onSubmit: (payload: { score: number; criteria: string[]; comment: string }) => void;
}

export const RatingFiveStarsModal: React.FC<RatingFiveStarsModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  criteriaOptions,
  onSubmit,
}) => {
  const [score, setScore] = useState<number>(5);
  const [hoveredScore, setHoveredScore] = useState<number>(0);
  const [selectedCriteria, setSelectedCriteria] = useState<string[]>([criteriaOptions[0] || '']);
  const [comment, setComment] = useState<string>('');

  if (!isOpen) return null;

  const toggleCriteria = (item: string) => {
    setSelectedCriteria((prev) =>
      prev.includes(item) ? prev.filter((c) => c !== item) : [...prev, item]
    );
  };

  const handleConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({
      score,
      criteria: selectedCriteria.filter(Boolean),
      comment: comment.trim(),
    });
    setComment('');
    onClose();
  };

  const displayScore = hoveredScore || score;

  return (
    <div
      className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
    >
      <SwipeableSheet
        onClose={onClose}
        className="w-full max-w-md rounded-t-[28px] sm:rounded-[26px] papier-mache-surface border-t sm:border border-[#14213D]/12 ios-sheet-shadow ios-modal-enter text-[#14213D] overflow-hidden"
      >
        <div
          data-swipe-handle="true"
          className="ios-glass-bar border-b border-[#14213D]/10 touch-none cursor-grab active:cursor-grabbing"
        >
          <div className="pt-2.5 pb-1 flex justify-center" aria-hidden="true">
            <div className="ios-grabber" />
          </div>
          <div className="px-5 py-4 flex items-start justify-between gap-3">
            <div>
              <p className="font-mono-tabular text-[10px] font-bold uppercase text-[#3A4966]">
                Qualité & Confiance LIGN · Notation 5★
              </p>
              <h3 className="text-base font-extrabold tracking-[-0.015em] text-[#14213D] mt-0.5">
                {title}
              </h3>
              <p className="text-xs text-[#3A4966] mt-0.5">{subtitle}</p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la notation"
              className="w-9 h-9 rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D]/[0.13] text-[#14213D] flex items-center justify-center shrink-0 lign-transition"
            >
              <X className="w-4 h-4" strokeWidth={2} />
            </button>
          </div>
        </div>

        <form onSubmit={handleConfirm} className="p-5 pb-safe space-y-5">
          {/* Interactive 5-Star Selector */}
          <div className="text-center space-y-2 p-4 rounded-[18px] ios-surface-card">
            <div className="flex items-center justify-center gap-2">
              {[1, 2, 3, 4, 5].map((starValue) => {
                const filled = starValue <= displayScore;
                return (
                  <button
                    key={starValue}
                    type="button"
                    onMouseEnter={() => setHoveredScore(starValue)}
                    onMouseLeave={() => setHoveredScore(0)}
                    onClick={() => setScore(starValue)}
                    aria-label={`${starValue} étoile${starValue > 1 ? 's' : ''}`}
                    className="p-1.5 rounded-full hover:scale-110 lign-transition"
                  >
                    <Star
                      className={`w-8 h-8 ${
                        filled
                          ? 'fill-[#B45309] text-[#B45309]'
                          : 'fill-transparent text-[#B4A68E]'
                      }`}
                      strokeWidth={1.6}
                    />
                  </button>
                );
              })}
            </div>
            <p className="font-mono-tabular text-xs font-bold text-[#14213D]">
              {score} / 5 —{' '}
              {score === 5
                ? 'Excellent'
                : score === 4
                  ? 'Très bien'
                  : score === 3
                    ? 'Correct'
                    : score === 2
                      ? 'Insuffisant'
                      : 'Problème signalé'}
            </p>
          </div>

          {/* Criteria Interactive Toggle Chips */}
          <div className="space-y-2.5">
            <p className="text-xs font-semibold text-[#14213D]">Points observés</p>
            <div className="flex flex-wrap gap-2">
              {criteriaOptions.map((item) => {
                const active = selectedCriteria.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleCriteria(item)}
                    className={`px-3.5 py-1.5 text-xs font-semibold rounded-full border lign-transition ${
                      active
                        ? 'bg-[#14213D] text-[#F5F1E8] border-[#14213D] shadow-[0_4px_12px_-4px_rgba(20,33,61,0.35)]'
                        : 'bg-[#F5F0E6]/90 text-[#14213D] border-[#14213D]/14 hover:border-[#14213D]/35'
                    }`}
                  >
                    {item}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-[#14213D]">
              Commentaire (optionnel)
            </span>
            <textarea
              rows={2}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Précisez un détail utile pour l’équipe qualité LIGN..."
              className="mt-1.5 w-full px-3.5 py-2.5 text-xs rounded-[14px] bg-[#F5F0E6]/90 border border-[#14213D]/14 focus:bg-[#FAF6EE] focus:border-[#14213D]/50 outline-none text-[#14213D] lign-transition"
            />
          </label>

          <button
            type="submit"
            className="w-full min-h-[48px] py-3.5 px-4 bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-bold font-mono-tabular rounded-[14px] shadow-[0_8px_20px_-6px_rgba(20,33,61,0.4)] lign-transition"
          >
            ENREGISTRER L’ÉVALUATION ({score}★)
          </button>
        </form>
      </SwipeableSheet>
    </div>
  );
};
