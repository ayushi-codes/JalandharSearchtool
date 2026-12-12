import React, { useEffect, useState } from 'react';
import { Globe2 } from 'lucide-react';

interface SafeImageProps {
  src?: string;
  alt: string;
  className?: string;
  variant?: 'landscape' | 'portrait';
  fallbackTitle?: string;
  fallbackSubtitle?: string;
  loading?: 'lazy' | 'eager';
}

function getInitials(name?: string): string {
  if (!name) return 'AJ';
  const words = name
    .replace(/\(.*?\)/g, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'AJ';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[words.length - 1][0]).toUpperCase();
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  className = '',
  variant = 'landscape',
  fallbackTitle,
  fallbackSubtitle,
  loading = 'lazy',
}) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (!src || failed) {
    if (variant === 'portrait') {
      return (
        <div
          className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#F3EFE6] via-[#FAF8F3] to-[#EAE3D2] text-[#0B1528] border border-stone-200/80 p-6 text-center ${className}`}
          role="img"
          aria-label={alt}
        >
          <div className="w-16 h-16 rounded-full border border-[#D49B27]/50 bg-white/80 flex items-center justify-center font-serif text-xl font-semibold tracking-wide text-[#0B1528] mb-3">
            {getInitials(fallbackTitle || alt)}
          </div>
          {fallbackSubtitle && (
            <p className="text-xs font-medium tracking-wider uppercase text-stone-500 max-w-[20ch]">
              {fallbackSubtitle}
            </p>
          )}
        </div>
      );
    }

    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#EFECE4] to-[#E4DFD3] text-[#0B1528] p-6 text-center ${className}`}
        role="img"
        aria-label={alt}
      >
        <Globe2 className="w-8 h-8 text-[#037EF3]/70 mb-2" strokeWidth={1.5} />
        <p className="font-serif text-base text-[#18181B] max-w-xs">
          {fallbackTitle || alt}
        </p>
        {fallbackSubtitle && (
          <p className="text-xs text-stone-500 mt-1">{fallbackSubtitle}</p>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading={loading}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
