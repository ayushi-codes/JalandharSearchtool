import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { BrandMark } from './BrandMark.tsx';
import type { SyncMetadata } from '../types/cms.ts';

interface SiteFooterProps {
  onNavigate: (path: string) => void;
  sync?: SyncMetadata;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({ onNavigate }) => {
  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="bg-[#0B1528] text-stone-200 border-t border-white/10">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-16 sm:py-20">
        {/* Top Editorial CTA Row */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-14 border-b border-white/10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-7 h-[1.5px] bg-[#E0A32E]" aria-hidden="true" />
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E0A32E]">
                AIESEC IN JALANDHAR
              </span>
            </div>
            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-white leading-[1.08] max-w-lg">
              Start your chapter in Punjab.
            </h2>
          </div>

          <a
            href="/igv"
            onClick={(e) => handleLink(e, '/igv')}
            className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#037EF3] text-white hover:bg-[#0266C8] rounded-full transition-colors whitespace-nowrap self-start md:self-end"
          >
            <span>Explore opportunities</span>
            <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>

        {/* 4-Column Editorial Footer Grid (col-start-6 guarantees wide gap after Brand lockup) */}
        <div className="py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-12 border-b border-white/10">
          <div className="lg:col-span-4 space-y-5">
            <BrandMark tone="light" compact />
            <p className="text-sm text-stone-300 leading-relaxed max-w-sm">
              A youth-run local committee of AIESEC in the heart of Punjab’s Doaba region —
              building international partnerships and life-changing exchange experiences.
            </p>
          </div>

          <div className="lg:col-span-2 lg:col-start-6 space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-400">
              Exchange Products
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/igv"
                  onClick={(e) => handleLink(e, '/igv')}
                  className="inline-flex items-center gap-2.5 text-stone-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  <span className="w-2 h-2 rounded-full bg-[#E35638]" aria-hidden="true" />
                  <span>Volunteer · iGV</span>
                </a>
              </li>
              <li>
                <a
                  href="/igta"
                  onClick={(e) => handleLink(e, '/igta')}
                  className="inline-flex items-center gap-2.5 text-stone-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  <span className="w-2 h-2 rounded-full bg-[#0C9D6D]" aria-hidden="true" />
                  <span>Teach · iGTa</span>
                </a>
              </li>
              <li>
                <a
                  href="/igte"
                  onClick={(e) => handleLink(e, '/igte')}
                  className="inline-flex items-center gap-2.5 text-stone-300 hover:text-white transition-colors whitespace-nowrap"
                >
                  <span className="w-2 h-2 rounded-full bg-[#E0A32E]" aria-hidden="true" />
                  <span>Intern · iGTe</span>
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-400">
              Explore
            </h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a
                  href="/"
                  onClick={(e) => handleLink(e, '/')}
                  className="text-stone-300 hover:text-white transition-colors"
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/past-experiences"
                  onClick={(e) => handleLink(e, '/past-experiences')}
                  className="text-stone-300 hover:text-white transition-colors"
                >
                  Past Experiences
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  onClick={(e) => handleLink(e, '/about')}
                  className="text-stone-300 hover:text-white transition-colors"
                >
                  About Us
                </a>
              </li>
              <li>
                <a
                  href="https://aiesec.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-stone-300 hover:text-white transition-colors"
                >
                  <span>aiesec.org</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-400">
              For Entities
            </h3>
            <p className="text-sm text-stone-300 leading-relaxed">
              Dear IR partners, reach out through your entity’s IR channel or apply directly via the
              official links on{' '}
              <a
                href="https://aiesec.org"
                target="_blank"
                rel="noopener noreferrer"
                className="text-white underline decoration-white/30 hover:decoration-white underline-offset-4 transition-colors"
              >
                aiesec.org
              </a>{' '}
              or{' '}
              <a
                href="mailto:aiesecinjalandhar@aiesec.in"
                className="text-white underline decoration-white/30 hover:decoration-white underline-offset-4 transition-colors"
              >
                aiesecinjalandhar@aiesec.in
              </a>
              .
            </p>
          </div>
        </div>

        {/* Bottom Quiet Copyright Row */}
        <div className="pt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 text-xs text-stone-400">
          <p>
            AIESEC in Jalandhar — Local Committee. AIESEC is a global, non-political, independent,
            not-for-profit youth-led organization.
          </p>
          <p className="font-serif italic text-[15px] tracking-wide text-stone-300 whitespace-nowrap">
            Made with love for AIESEC in Jalandhar by{' '}
            <span className="not-italic font-sans text-xs font-medium tracking-wider uppercase text-white/95">
              Ayushi Sharma
            </span>{' '}
            <span className="text-[#E0A32E]" aria-hidden="true">
              ♥
            </span>
          </p>
        </div>
      </div>
    </footer>
  );
};
