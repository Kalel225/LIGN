import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowRight, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';
import { AnimatePresence, motion, PanInfo } from 'motion/react';
import {
  HeroBannerConfig,
  HeroBannerItem,
  HeroBannerTheme,
  StudioFilter,
} from '../types/lign';
import { SwipeableSheet } from './SwipeableSheet';

interface HeroStreetwearBannerProps {
  config: HeroBannerConfig;
  onSelectCategory?: (category: StudioFilter) => void;
  pausedOverride?: boolean;
  disablePopup?: boolean;
}

interface ThemeVisuals {
  inkPrimary: string;
  inkSecondary: string;
  accentRule: string;
  stampStyle: 'solid-ink' | 'outlined-gallery' | 'underlined-bauhaus' | 'editorial-italic';
}

/**
 * Contemporary-Art Borderless Banner Styles:
 * 100% transparent background on the papier-mâché page canvas, zero borders,
 * zero bottom status bar, zero dots, zero numbering — switchable manually
 * via native horizontal drag/swipe, trackpad, or discreet side chevrons + 5s auto-rotation.
 */
export const HERO_BANNER_THEMES: Record<
  HeroBannerTheme,
  { label: string; previewSwatch: string; visuals: ThemeVisuals }
> = {
  NAVY_EMERALD: {
    label: 'Galerie Encre Marine',
    previewSwatch: 'bg-transparent text-[#14213D] border-[#14213D]/35',
    visuals: {
      inkPrimary: 'text-[#14213D]',
      inkSecondary: 'text-[#3A4966]',
      accentRule: 'bg-[#14213D]',
      stampStyle: 'solid-ink',
    },
  },
  BEIGE_NAVY: {
    label: 'Bauhaus Contour',
    previewSwatch: 'bg-transparent text-[#14213D] border-[#14213D]/25',
    visuals: {
      inkPrimary: 'text-[#14213D]',
      inkSecondary: 'text-[#3A4966]',
      accentRule: 'bg-[#14213D]/70',
      stampStyle: 'outlined-gallery',
    },
  },
  EMERALD_NAVY: {
    label: 'Trait Contemporain',
    previewSwatch: 'bg-transparent text-[#14213D] border-[#15803D]/40',
    visuals: {
      inkPrimary: 'text-[#14213D]',
      inkSecondary: 'text-[#3A4966]',
      accentRule: 'bg-[#15803D]',
      stampStyle: 'underlined-bauhaus',
    },
  },
  NAVY_CREAM: {
    label: 'Monochrome Atelier',
    previewSwatch: 'bg-transparent text-[#0D172B] border-[#0D172B]/40',
    visuals: {
      inkPrimary: 'text-[#0D172B]',
      inkSecondary: 'text-[#3A4966]',
      accentRule: 'bg-[#0D172B]',
      stampStyle: 'editorial-italic',
    },
  },
};

const bannerSlideVariants = {
  enter: (direction: number) => ({
    x: direction >= 0 ? 44 : -44,
    opacity: 0,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction >= 0 ? -44 : 44,
    opacity: 0,
  }),
};

export const HeroStreetwearBanner: React.FC<HeroStreetwearBannerProps> = ({
  config,
  onSelectCategory,
  pausedOverride = false,
  disablePopup = false,
}) => {
  const activeItems = useMemo(
    () => config.items.filter((item) => item.active),
    [config.items]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [slideDirection, setSlideDirection] = useState<1 | -1>(1);
  const [openBanner, setOpenBanner] = useState<HeroBannerItem | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const lastDragTimestampRef = useRef<number>(0);
  const wheelLockRef = useRef<number>(0);

  const safeIndex = activeItems.length > 0 ? currentIndex % activeItems.length : 0;
  const effectiveInterval = Math.max(1000, Math.min(15000, config.intervalMs || 5000));

  // Reliable 5-second auto-advance that resets cleanly after every manual switch
  useEffect(() => {
    if (activeItems.length <= 1 || pausedOverride || openBanner || isDragging) return;
    const timer = window.setTimeout(() => {
      setSlideDirection(1);
      setCurrentIndex((prev) => (prev + 1) % activeItems.length);
    }, effectiveInterval);

    return () => window.clearTimeout(timer);
  }, [activeItems.length, effectiveInterval, pausedOverride, openBanner, isDragging, currentIndex]);

  // Close popup on Escape key
  useEffect(() => {
    if (!openBanner) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenBanner(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openBanner]);

  if (activeItems.length === 0) return null;

  const banner = activeItems[safeIndex];
  const themeEntry = HERO_BANNER_THEMES[banner.theme] ?? HERO_BANNER_THEMES.NAVY_EMERALD;
  const v = themeEntry.visuals;

  const goPrev = () => {
    if (activeItems.length <= 1) return;
    setSlideDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + activeItems.length) % activeItems.length);
  };

  const goNext = () => {
    if (activeItems.length <= 1) return;
    setSlideDirection(1);
    setCurrentIndex((prev) => (prev + 1) % activeItems.length);
  };

  const isDirectCollectionBanner = (item: HeroBannerItem): StudioFilter | null => {
    if (item.actionCategory === 'Nouveautés' || item.id === 'banner-nouvelles-collections') {
      return 'Nouveautés';
    }
    if (item.actionCategory === 'Best-sellers' || item.id === 'banner-best-sellers') {
      return 'Best-sellers';
    }
    return null;
  };

  const handleBannerActivate = () => {
    // Ignore accidental tap/click right after a horizontal swipe drag
    if (Date.now() - lastDragTimestampRef.current < 220) return;

    const directTarget = isDirectCollectionBanner(banner);
    if (directTarget && onSelectCategory) {
      onSelectCategory(directTarget);
      return;
    }
    if (disablePopup) return;
    setOpenBanner(banner);
  };

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    setIsDragging(false);
    const offset = info.offset.x;
    const velocity = info.velocity.x;

    if (Math.abs(offset) >= 14 || Math.abs(velocity) >= 120) {
      lastDragTimestampRef.current = Date.now();
    }

    if (offset <= -24 || velocity <= -180) {
      goNext();
    } else if (offset >= 24 || velocity >= 180) {
      goPrev();
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (activeItems.length <= 1) return;
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY) || Math.abs(e.deltaX) < 16) return;
    const now = Date.now();
    if (now - wheelLockRef.current < 420) return;
    wheelLockRef.current = now;
    if (e.deltaX > 0) {
      goNext();
    } else {
      goPrev();
    }
  };

  const popupPoints = (openBanner?.popupPoints || []).filter((pt) => pt.trim().length > 0);
  const popupCtaText =
    openBanner?.popupCtaLabel?.trim() ||
    (openBanner?.actionCategory === 'Nouveautés'
      ? 'Découvrir les nouveautés'
      : openBanner?.actionCategory === 'Best-sellers'
        ? 'Voir les best-sellers'
        : openBanner?.actionCategory === 'Chaussures'
          ? 'Voir les chaussures'
          : openBanner?.actionCategory === 'Vêtements'
            ? 'Voir les vêtements'
            : openBanner?.actionCategory === 'Accessoires'
              ? 'Voir les accessoires'
              : 'Explorer la boutique');

  return (
    <>
      <div
        className="relative w-full bg-transparent border-0 select-none flex items-center"
        onWheel={handleWheel}
        role="region"
        aria-roledescription="carrousel"
        aria-label="Annonces LIGN"
      >
        {/* Transparent Previous Switch Zone (visually hidden, keeps manual click switch active) */}
        {activeItems.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goPrev();
            }}
            aria-label="Bannière précédente"
            className="ios-no-scale absolute left-0 inset-y-0 z-20 w-7 inline-flex items-center justify-center bg-transparent border-0 text-transparent opacity-0 cursor-pointer focus-visible:opacity-40"
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={1.85} />
          </button>
        )}

        {/* Swipeable + Clickable Transparent Banner Track */}
        <div className="relative flex-1 min-w-0 overflow-hidden touch-pan-y">
          <AnimatePresence mode="wait" initial={false} custom={slideDirection}>
            <motion.div
              key={`${banner.id}-${safeIndex}`}
              custom={slideDirection}
              variants={bannerSlideVariants}
              initial="enter"
              animate="center"
              exit="exit"
              transition={{ duration: 0.28, ease: [0.32, 0.72, 0, 1] }}
              drag={activeItems.length > 1 ? 'x' : false}
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={0.42}
              dragDirectionLock
              onDragStart={() => {
                setIsDragging(true);
                lastDragTimestampRef.current = Date.now();
              }}
              onDragEnd={handleDragEnd}
              onTap={handleBannerActivate}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handleBannerActivate();
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  goNext();
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  goPrev();
                }
              }}
              className={`relative z-10 w-full min-h-[96px] sm:min-h-[108px] bg-transparent border-0 flex items-center gap-4 sm:gap-5 px-1 sm:px-2 py-2.5 text-left focus-visible:outline-none touch-pan-y group ${
                isDragging
                  ? 'cursor-grabbing'
                  : disablePopup && !isDirectCollectionBanner(banner)
                    ? activeItems.length > 1
                      ? 'cursor-grab'
                      : 'cursor-default'
                    : 'cursor-pointer'
              }`}
              aria-label={`${banner.title} — ${banner.subtitle}. Glisser pour changer ou cliquer pour afficher les détails.`}
            >
              {/* Left Sculptural Contemporary Typographic Figure */}
              <div className="shrink-0 flex flex-col justify-center min-w-[82px] sm:min-w-[108px] pointer-events-none">
                <span
                  className={`font-mono-tabular text-[19px] sm:text-[25px] font-black tracking-[-0.04em] leading-none whitespace-nowrap ${
                    v.stampStyle === 'editorial-italic' ? 'italic' : ''
                  } ${v.inkPrimary}`}
                  style={
                    v.stampStyle === 'outlined-gallery'
                      ? {
                          WebkitTextStroke: '1.25px #14213D',
                          color: 'transparent',
                        }
                      : undefined
                  }
                >
                  {banner.stamp}
                </span>
                <span
                  aria-hidden="true"
                  className={`mt-2 h-[2px] w-8 ${v.accentRule} opacity-80 transition-all duration-200 group-hover:w-12`}
                />
              </div>

              {/* Fine Internal Vertical Hairline */}
              <span
                aria-hidden="true"
                className="shrink-0 w-px self-stretch my-2.5 bg-[#14213D]/18 pointer-events-none"
              />

              {/* Contemporary Editorial Headline & Subline */}
              <div className="flex-1 min-w-0 py-0.5 pr-1 pointer-events-none">
                <p
                  className={`font-black uppercase tracking-[-0.025em] text-[15.5px] sm:text-[19px] leading-[1.12] line-clamp-2 ${v.inkPrimary} group-hover:opacity-85 transition-opacity`}
                >
                  {banner.title}
                </p>
                <p
                  className={`font-mono-tabular text-[11.5px] sm:text-[13px] leading-snug mt-1.5 line-clamp-2 ${v.inkSecondary}`}
                >
                  {banner.subtitle}
                </p>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Transparent Next Switch Zone (visually hidden, keeps manual click switch active) */}
        {activeItems.length > 1 && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              goNext();
            }}
            aria-label="Bannière suivante"
            className="ios-no-scale absolute right-0 inset-y-0 z-20 w-7 inline-flex items-center justify-center bg-transparent border-0 text-transparent opacity-0 cursor-pointer focus-visible:opacity-40"
          >
            <ChevronRight className="w-4 h-4" strokeWidth={1.85} />
          </button>
        )}
      </div>

      {/* BANNER DETAIL POP-UP — NATIVE iOS SHEET (CLICK OUTSIDE OR X TO CLOSE) */}
      {openBanner &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 ios-backdrop flex items-end sm:items-center justify-center p-0 sm:p-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="banner-detail-popup-title"
            onClick={() => setOpenBanner(null)}
          >
            <SwipeableSheet
              onClose={() => setOpenBanner(null)}
              className="papier-mache-surface ios-sheet-shadow ios-sheet-enter w-full max-w-lg max-h-[88dvh] rounded-t-[28px] sm:rounded-[26px] border-t sm:border border-white/55 flex flex-col overflow-hidden text-[#14213D]"
            >
              <div data-swipe-handle="true" className="touch-none cursor-grab active:cursor-grabbing shrink-0">
                <div className="pt-2.5 pb-0.5 flex justify-center" aria-hidden="true">
                  <div className="ios-grabber" />
                </div>
                <div className="ios-glass-bar px-5 sm:px-6 py-3.5 sm:py-4 border-b border-[#14213D]/10 flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="font-mono-tabular text-[11px] font-extrabold uppercase tracking-wider text-[#3A4966]">
                      {openBanner.stamp}
                    </p>
                    <h2
                      id="banner-detail-popup-title"
                      className="lign-text-h2 font-extrabold text-[#14213D] mt-0.5 leading-tight"
                    >
                      {openBanner.popupTitle?.trim() || openBanner.title}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setOpenBanner(null)}
                    aria-label="Fermer"
                    className="w-9 h-9 inline-flex items-center justify-center rounded-full bg-[#14213D]/[0.07] hover:bg-[#14213D] hover:text-[#F5F1E8] text-[#14213D] lign-transition shrink-0"
                  >
                    <X className="w-4 h-4" strokeWidth={1.8} />
                  </button>
                </div>
              </div>

              <div className="p-5 sm:p-6 pb-safe overflow-y-auto flex-1 space-y-4">
                <p className="text-[13.5px] sm:text-sm text-[#3A4966] leading-relaxed">
                  {openBanner.popupDescription?.trim() || openBanner.subtitle}
                </p>

                {popupPoints.length > 0 && (
                  <div className="p-4 papier-mache-bg ios-surface-card border rounded-[18px] space-y-2.5">
                    {popupPoints.map((point, idx) => (
                      <div key={idx} className="flex items-start gap-2.5 text-xs sm:text-[13px]">
                        <span className="mt-0.5 w-4 h-4 rounded-full bg-[#14213D]/10 text-[#14213D] inline-flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" strokeWidth={2.4} />
                        </span>
                        <span className="text-[#14213D] leading-snug">{point}</span>
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setOpenBanner(null)}
                    className="px-4 py-2.5 rounded-[13px] border border-[#14213D]/18 bg-white/45 text-[#14213D] hover:bg-white/75 text-xs font-semibold lign-transition"
                  >
                    Fermer
                  </button>
                  {openBanner.actionCategory !== 'NONE' && onSelectCategory && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetCat = openBanner.actionCategory;
                        setOpenBanner(null);
                        if (targetCat !== 'NONE') {
                          onSelectCategory(targetCat);
                        }
                      }}
                      className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[13px] bg-[#14213D] hover:bg-[#0D172B] text-[#F5F1E8] text-xs font-semibold shadow-[0_8px_18px_-6px_rgba(20,33,61,0.35)] lign-transition"
                    >
                      <span>{popupCtaText}</span>
                      <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.85} />
                    </button>
                  )}
                </div>
              </div>
            </SwipeableSheet>
          </div>,
          document.body
        )}
    </>
  );
};
