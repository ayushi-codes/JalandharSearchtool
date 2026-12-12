import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark.tsx';

interface SiteHeaderProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  overHero?: boolean;
}

const OPERATION_OPTIONS = [
  { label: 'Volunteer', code: 'iGV', path: '/igv' },
  { label: 'Teach', code: 'iGTa', path: '/igta' },
  { label: 'Intern', code: 'iGTe', path: '/igte' },
];

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  currentPath,
  onNavigate,
  overHero = false,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [opsOpen, setOpsOpen] = useState(false);
  const [mobileOpsOpen, setMobileOpsOpen] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const opsDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        opsDropdownRef.current &&
        !opsDropdownRef.current.contains(e.target as Node)
      ) {
        setOpsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpsOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const isSeamlessTop = overHero && !scrolled && !mobileOpen;

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setOpsOpen(false);
    setMobileOpen(false);
    onNavigate(path);
  };

  const isHomeActive = currentPath === '/';
  const isOpsActive =
    currentPath === '/igv' ||
    currentPath === '/igta' ||
    currentPath === '/igte' ||
    currentPath.startsWith('/opportunities/');
  const isPastExpActive = currentPath === '/past-experiences';
  const isAboutActive = currentPath === '/about';

  const linkClass = (active: boolean) =>
    `relative py-1 whitespace-nowrap shrink-0 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#037EF3] rounded-sm ${
      isSeamlessTop
        ? active
          ? 'text-white'
          : 'text-white/85 hover:text-white'
        : active
        ? 'text-[#037EF3]'
        : 'text-stone-600 hover:text-[#0B1528]'
    }`;

  return (
    <header
      className={`${
        overHero ? 'fixed' : 'sticky'
      } top-0 left-0 right-0 z-40 w-full transition-colors duration-200 border-b ${
        isSeamlessTop
          ? 'bg-transparent text-white border-transparent'
          : scrolled || mobileOpen
          ? 'bg-[#FAF9F6]/95 backdrop-blur-md text-[#18181B] border-stone-200/80'
          : 'bg-[#FAF9F6] text-[#18181B] border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-16 sm:h-[76px] flex items-center justify-between gap-8">
        {/* Zone 1: Brand Lockup */}
        <a
          href="/"
          onClick={(e) => handleLinkClick(e, '/')}
          className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#037EF3] rounded-sm shrink-0"
        >
          <BrandMark tone={isSeamlessTop ? 'light' : 'dark'} />
        </a>

        {/* Zone 2: Clean Menu (Home, Operations, Past Experiences, About Us) */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-8 text-sm font-medium"
        >
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            className={linkClass(isHomeActive)}
          >
            Home
            {isHomeActive && (
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-0.5 h-[2px] ${
                  isSeamlessTop ? 'bg-[#D49B27]' : 'bg-[#037EF3]'
                }`}
              />
            )}
          </a>

          {/* Operations Dropdown Trigger */}
          <div className="relative" ref={opsDropdownRef}>
            <button
              type="button"
              onClick={() => setOpsOpen((prev) => !prev)}
              aria-expanded={opsOpen}
              aria-haspopup="menu"
              className={`inline-flex items-center gap-1.5 ${linkClass(isOpsActive)}`}
            >
              <span>Operations</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  opsOpen ? 'rotate-180' : ''
                }`}
                aria-hidden="true"
              />
              {isOpsActive && (
                <span
                  aria-hidden="true"
                  className={`absolute left-0 right-0 -bottom-0.5 h-[2px] ${
                    isSeamlessTop ? 'bg-[#D49B27]' : 'bg-[#037EF3]'
                  }`}
                />
              )}
            </button>

            {opsOpen && (
              <div
                role="menu"
                aria-label="Operations"
                className="absolute left-0 mt-3 w-56 bg-white border border-stone-200/90 rounded-xl shadow-lg py-2 text-[#0B1528] z-50"
              >
                {OPERATION_OPTIONS.map((opt) => {
                  const selected = currentPath === opt.path;
                  return (
                    <a
                      key={opt.code}
                      role="menuitem"
                      href={opt.path}
                      onClick={(e) => handleLinkClick(e, opt.path)}
                      className={`flex items-center justify-between px-4 py-2.5 text-sm transition-colors ${
                        selected
                          ? 'bg-[#037EF3]/8 text-[#037EF3] font-semibold'
                          : 'text-[#0B1528] hover:bg-stone-100/80'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span className="text-xs font-mono text-stone-500">
                        {opt.code}
                      </span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          <a
            href="/past-experiences"
            onClick={(e) => handleLinkClick(e, '/past-experiences')}
            className={linkClass(isPastExpActive)}
          >
            Past Experiences
            {isPastExpActive && (
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-0.5 h-[2px] ${
                  isSeamlessTop ? 'bg-[#D49B27]' : 'bg-[#037EF3]'
                }`}
              />
            )}
          </a>

          <a
            href="/about"
            onClick={(e) => handleLinkClick(e, '/about')}
            className={linkClass(isAboutActive)}
          >
            About Us
            {isAboutActive && (
              <span
                aria-hidden="true"
                className={`absolute left-0 right-0 -bottom-0.5 h-[2px] ${
                  isSeamlessTop ? 'bg-[#D49B27]' : 'bg-[#037EF3]'
                }`}
              />
            )}
          </a>
        </nav>

        {/* Mobile Menu Trigger (No Explore Exchange button) */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
          className={`lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md transition-colors ${
            isSeamlessTop
              ? 'text-white hover:bg-white/10'
              : 'text-[#0B1528] hover:bg-stone-200/60'
          }`}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Responsive Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t bg-[#FAF9F6] border-stone-200 text-[#18181B]">
          <nav aria-label="Mobile Navigation" className="px-5 py-4 flex flex-col gap-1">
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              className={`py-2.5 px-3 rounded-md text-sm font-medium transition-colors ${
                isHomeActive
                  ? 'bg-[#037EF3]/10 text-[#037EF3]'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              Home
            </a>

            <div>
              <button
                type="button"
                onClick={() => setMobileOpsOpen((prev) => !prev)}
                aria-expanded={mobileOpsOpen}
                className={`w-full flex items-center justify-between py-2.5 px-3 rounded-md text-sm font-medium transition-colors ${
                  isOpsActive
                    ? 'bg-[#037EF3]/10 text-[#037EF3]'
                    : 'text-stone-700 hover:bg-stone-100'
                }`}
              >
                <span>Operations</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform ${
                    mobileOpsOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {mobileOpsOpen && (
                <div className="pl-4 mt-1 flex flex-col gap-1 border-l border-stone-200 ml-3">
                  {OPERATION_OPTIONS.map((opt) => {
                    const selected = currentPath === opt.path;
                    return (
                      <a
                        key={opt.code}
                        href={opt.path}
                        onClick={(e) => handleLinkClick(e, opt.path)}
                        className={`flex items-center justify-between py-2 px-3 rounded-md text-sm transition-colors ${
                          selected
                            ? 'text-[#037EF3] font-semibold bg-[#037EF3]/5'
                            : 'text-stone-600 hover:bg-stone-100'
                        }`}
                      >
                        <span>{opt.label}</span>
                        <span className="text-xs font-mono text-stone-400">
                          {opt.code}
                        </span>
                      </a>
                    );
                  })}
                </div>
              )}
            </div>

            <a
              href="/past-experiences"
              onClick={(e) => handleLinkClick(e, '/past-experiences')}
              className={`py-2.5 px-3 rounded-md text-sm font-medium transition-colors ${
                isPastExpActive
                  ? 'bg-[#037EF3]/10 text-[#037EF3]'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              Past Experiences
            </a>

            <a
              href="/about"
              onClick={(e) => handleLinkClick(e, '/about')}
              className={`py-2.5 px-3 rounded-md text-sm font-medium transition-colors ${
                isAboutActive
                  ? 'bg-[#037EF3]/10 text-[#037EF3]'
                  : 'text-stone-700 hover:bg-stone-100'
              }`}
            >
              About Us
            </a>
          </nav>
        </div>
      )}
    </header>
  );
};
