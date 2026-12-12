import React from 'react';

interface BrandMarkProps {
  tone?: 'light' | 'dark';
  compact?: boolean;
}

export const BrandMark: React.FC<BrandMarkProps> = ({
  tone = 'dark',
  compact = false,
}) => {
  const isLight = tone === 'light';

  return (
    <span className="inline-flex items-center gap-2 sm:gap-2.5 whitespace-nowrap shrink-0 select-none">
      <img
        src={
          isLight
            ? '/assets/aistudio/mast_jalandhar_white.png'
            : '/assets/aistudio/mast_jalandhar_navy.png'
        }
        alt="Mast Jalandhar"
        className={
          compact
            ? 'h-8 sm:h-9 w-auto object-contain shrink-0'
            : 'h-9 sm:h-11 w-auto object-contain shrink-0'
        }
      />

      <span
        className={`text-[9px] font-mono uppercase tracking-[0.2em] font-medium shrink-0 ${
          isLight ? 'text-stone-300' : 'text-stone-500'
        }`}
      >
        with
      </span>

      <img
        src="/assets/aistudio/image_6a56dcc5.png"
        alt="AIESEC"
        className={
          compact
            ? 'h-4 sm:h-5 w-auto object-contain shrink-0'
            : 'h-5 sm:h-6 w-auto object-contain shrink-0'
        }
      />
    </span>
  );
};
