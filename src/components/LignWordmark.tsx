import React from 'react';

interface LignWordmarkProps {
  inverted?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Wordmark "LIGN" en capitales géométriques ExtraBold, sans ligne en bas,
 * teinte Bleu Marine (#14213D) par défaut.
 */
export const LignWordmark: React.FC<LignWordmarkProps> = ({
  inverted = false,
  size = 'md',
}) => {
  const color = inverted ? '#F5F1E8' : '#14213D';
  const fontSize = {
    sm: '18px',
    md: '22px',
    lg: '34px',
  }[size];

  return (
    <span
      className="inline-flex items-center select-none whitespace-nowrap shrink-0 font-extrabold uppercase"
      style={{
        color,
        fontSize,
        lineHeight: 1,
        letterSpacing: '-0.04em',
      }}
      aria-label="LIGN"
    >
      LIGN
    </span>
  );
};

export const LignMonogram: React.FC<{ size?: number }> = ({ size = 32 }) => (
  <span
    className="inline-flex items-center justify-center bg-[#14213D] text-[#F5F1E8] rounded-none select-none shrink-0"
    style={{ width: size, height: size }}
    aria-label="Monogramme LIGN"
  >
    <span
      className="font-extrabold leading-none"
      style={{ fontSize: Math.round(size * 0.52) }}
    >
      L
    </span>
  </span>
);
