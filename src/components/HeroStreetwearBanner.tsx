import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  HeroBannerConfig,
  HeroBannerTheme,
  ProductCategory,
} from '../types/lign';

interface HeroStreetwearBannerProps {
  config: HeroBannerConfig;
  onSelectCategory?: (category: 'Tout' | ProductCategory) => void;
  pausedOverride?: boolean;
}

interface ThemeVisuals {
  shell: string;
  stampBg: string;
  titleColor: string;
  subtitleColor: string;
  counterColor: string;
  stripeColor: string;
  progressTrack: string;
  progressFill: string;
  barActive: string;
  barIdle: string;
  arrowColor: string;
}

export const HERO_BANNER_THEMES: Record<
  HeroBannerTheme,
  { label: string; previewSwatch: string; visuals: ThemeVisuals }
> = {
  NAVY_EMERALD: {
    label: 'Marine & Émeraude',
    previewSwatch: 'bg-[#14213D] text-[#4ADE80] border-[#15803D]',
    visuals: {
      shell:
        'bg-[#14213D] border border-[#14213D] text-[#F5F1E8] shadow-[0_10px_26px_-10px_rgba(20,33,61,0.45)]',
      stampBg: 'bg-[#15803D] text-[#F5F1E8]',
      titleColor: 'text-[#F5F1E8]',
      subtitleColor: 'text-[#E7DFD1]/80',
      counterColor: 'text-[#4ADE80]',
      stripeColor: '#4ADE80',
      progressTrack: 'bg-white/10',
      progressFill: 'bg-[#4ADE80]',
      barActive: 'bg-[#4ADE80]',
      barIdle: 'bg-white/25',
      arrowColor: 'text-[#4ADE80]',
    },
  },
  BEIGE_NAVY: {
    label: 'Papier Mâché & Marine',
    previewSwatch: 'bg-[#F5F1E8] text-[#14213D] border-[#14213D]',
    visuals: {
      shell:
        'papier-mache-surface border-[1.5px] border-[#14213D] text-[#14213D] shadow-[0_8px_22px_-10px_rgba(20,33,61,0.22)]',
      stampBg: 'bg-[#14213D] text-[#F5F1E8]',
      titleColor: 'text-[#14213D]',
      subtitleColor: 'text-[#3A4966]',
      counterColor: 'text-[#14213D]',
      stripeColor: '#14213D',
      progressTrack: 'bg-[#14213D]/10',
      progressFill: 'bg-[#14213D]',
      barActive: 'bg-[#14213D]',
      barIdle: 'bg-[#14213D]/20',
      arrowColor: 'text-[#14213D]',
    },
  },
  EMERALD_NAVY: {
    label: 'Émeraude & Marine',
    previewSwatch: 'bg-[#15803D] text-[#F5F1E8] border-[#14213D]',
    visuals: {
      shell:
        'bg-[#14532D] border border-[#15803D] text-[#F5F1E8] shadow-[0_10px_26px_-10px_rgba(20,83,45,0.45)]',
      stampBg: 'bg-[#0D172B] text-[#4ADE80]',
      titleColor: 'text-[#F5F1E8]',
      subtitleColor: 'text-[#EFE8DC]/85',
      counterColor: 'text-[#F5F1E8]',
      stripeColor: '#F5F1E8',
      progressTrack: 'bg-white/15',
      progressFill: 'bg-[#F5F1E8]',
      barActive: 'bg-[#F5F1E8]',
      barIdle: 'bg-white/28',
      arrowColor: 'text-[#F5F1E8]',
    },
  },
  NAVY_CREAM: {
    label: 'Nuit & Crème Studio',
    previewSwatch: 'bg-[#0D172B] text-[#EFE8DC] border-[#C9BFA9]',
    visuals: {
      shell:
        'bg-[#0D172B] border border-[#14213D] text-[#F5F1E8] shadow-[0_10px_26px_-10px_rgba(13,23,43,0.48)]',
      stampBg: 'bg-[#EFE8DC] text-[#14213D]',
      titleColor: 'text-[#F5F1E8]',
      subtitleColor: 'text-[#C9BFA9]',
      counterColor: 'text-[#EFE8DC]',
      stripeColor: '#EFE8DC',
      progressTrack: 'bg-white/10',
      progressFill: 'bg-[#EFE8DC]',
      barActive: 'bg-[#EFE8DC]',
      barIdle: 'bg-white/25',
      arrowColor: 'text-[#EFE8DC]',
    },
  },
};

export const HeroStreetwearBanner: React.FC<HeroStreetwearBannerProps> = ({
  config,
  onSelectCategory,
  pausedOverride = false,
}) => {
  const activeItems = useMemo(
    () => config.items.filter((item) => item.active),
    [config.items]
  );

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const safeIndex = activeItems.length > 0 ? currentIndex % activeItems.length : 0;
  const effectiveInterval = Math.max(600, Math.min(8000, config.intervalMs || 1000));

  useEffect(() => {
    if (activeItems.length <= 1 || isPaused || pausedOverride) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const delay = prefersReduced ? Math.max(effectiveInterval * 4, 4000) : effectiveInterval;

    const timer = window.setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % activeItems.length);
    }, delay);

    return () => window.clearInterval(timer);
  }, [activeItems.length, effectiveInterval, isPaused, pausedOverride]);

  if (activeItems.length === 0) return null;

  const banner = activeItems[safeIndex];
  const themeEntry = HERO_BANNER_THEMES[banner.theme] ?? HERO_BANNER_THEMES.NAVY_EMERALD;
  const v = themeEntry.visuals;

  const handleBannerClick = () => {
    if (banner.actionCategory !== 'NONE' && onSelectCategory) {
      onSelectCategory(banner.actionCategory);
      return;
    }
    if (activeItems.length > 1) {
      setCurrentIndex((prev) => (prev + 1) % activeItems.length);
    }
  };

  return (
    <div
      className={`relative w-full h-[58px] sm:h-[64px] rounded-[16px] overflow-hidden select-none lign-transition ${v.shell}`}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      role="region"
      aria-roledescription="carrousel"
      aria-label="Annonces LIGN"
    >
      {/* Subtle geometric streetwear diagonal architectural stripe accent on right edge */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 h-full w-36 opacity-[0.09]"
        viewBox="0 0 144 64"
        preserveAspectRatio="none"
      >
        <path
          d="M28 0H44L16 64H0L28 0ZM58 0H74L46 64H30L58 0ZM88 0H104L76 64H60L88 0ZM118 0H134L106 64H90L118 0Z"
          fill={v.stripeColor}
        />
      </svg>

      {/* Main interactive banner surface */}
      <button
        key={`${banner.id}-${safeIndex}`}
        type="button"
        onClick={handleBannerClick}
        className="ios-no-scale lign-banner-snap-in relative z-10 w-full h-full flex items-stretch text-left focus-visible:outline-none group"
        aria-label={`${banner.title} — ${banner.subtitle}`}
      >
        {/* Left High-Impact Architectural Streetwear Stamp Block with Diagonal Cut */}
        <div
          className={`shrink-0 flex items-center justify-center pl-3.5 pr-5 sm:pl-4 sm:pr-6 ${v.stampBg}`}
          style={{ clipPath: 'polygon(0 0, 100% 0, 88% 100%, 0% 100%)' }}
        >
          <span className="font-mono-tabular text-[11px] sm:text-[13px] font-black tracking-[-0.03em] uppercase whitespace-nowrap">
            {banner.stamp}
          </span>
        </div>

        {/* Center Streetwear Headline + Mono Subline */}
        <div className="flex-1 min-w-0 flex flex-col justify-center px-2.5 sm:px-3.5 py-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`font-extrabold uppercase tracking-[-0.02em] text-[12.5px] sm:text-[14.5px] leading-none truncate ${v.titleColor}`}
            >
              {banner.title}
            </span>
          </div>
          <span
            className={`font-mono-tabular text-[10px] sm:text-[11px] leading-tight mt-1 truncate ${v.subtitleColor}`}
          >
            {banner.subtitle}
          </span>
        </div>

        {/* Right Index Counter + Action Affordance */}
        <div className="shrink-0 flex flex-col items-end justify-between py-2 pr-3 sm:pr-3.5 pl-1">
          <div className="flex items-center gap-1">
            {activeItems.length > 1 && (
              <span
                className={`font-mono-tabular text-[9.5px] sm:text-[10px] font-bold tracking-wider ${v.counterColor}`}
              >
                {String(safeIndex + 1).padStart(2, '0')}/{String(activeItems.length).padStart(2, '0')}
              </span>
            )}
            {banner.actionCategory !== 'NONE' && onSelectCategory && (
              <ArrowUpRight
                className={`w-3.5 h-3.5 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${v.arrowColor}`}
                strokeWidth={2.2}
              />
            )}
          </div>

          {activeItems.length > 1 && (
            <div className="flex items-center gap-1" aria-hidden="true">
              {activeItems.map((item, idx) => (
                <span
                  key={item.id}
                  className={`h-[3px] rounded-full transition-all duration-150 ${
                    idx === safeIndex ? `w-4 ${v.barActive}` : `w-1.5 ${v.barIdle}`
                  }`}
                />
              ))}
            </div>
          )}
        </div>
      </button>

      {/* Bottom Kinetic Progress Rail synced to switch interval */}
      {activeItems.length > 1 && !pausedOverride && (
        <div className={`absolute bottom-0 inset-x-0 h-[2.5px] ${v.progressTrack}`}>
          <div
            key={`prog-${banner.id}-${safeIndex}-${effectiveInterval}`}
            className={`h-full w-full lign-banner-progress ${v.progressFill}`}
            style={{
              ['--banner-duration' as string]: `${effectiveInterval}ms`,
              animationPlayState: isPaused ? 'paused' : 'running',
            }}
          />
        </div>
      )}
    </div>
  );
};
