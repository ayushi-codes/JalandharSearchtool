import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Play, X } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import type { EPExperience, ExchangeProduct, WebsiteContentPayload } from '../types/cms.ts';

interface PastExperiencesPageProps {
  data: WebsiteContentPayload;
  onNavigate?: (path: string) => void;
}

const PRODUCT_BADGE_BG: Record<ExchangeProduct, string> = {
  iGV: 'bg-[#E35638]',
  iGTa: 'bg-[#0C9D6D]',
  iGTe: 'bg-[#E0A32E]',
};

export const PastExperiencesPage: React.FC<PastExperiencesPageProps> = ({ data, onNavigate }) => {
  const [productFilter, setProductFilter] = useState<'ALL' | 'iGV' | 'iGTa' | 'iGTe'>('ALL');
  const [selectedEp, setSelectedEp] = useState<EPExperience | null>(null);

  const filteredExperiences = useMemo(() => {
    if (productFilter === 'ALL') return data.epExperiences;
    return data.epExperiences.filter(
      (ep) => ep.Product.toLowerCase() === productFilter.toLowerCase()
    );
  }, [data.epExperiences, productFilter]);

  useEffect(() => {
    if (!selectedEp) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedEp(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedEp]);

  const handleCardClick = (ep: EPExperience) => {
    if (!ep.resolvedVideoEmbedUrl && ep.resolvedVideoExternalUrl) {
      window.open(ep.resolvedVideoExternalUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    setSelectedEp(ep);
  };

  const isDirectVideoFile = (url: string | null) =>
    Boolean(url && /\.(mp4|webm|ogg)(\?.*)?$/i.test(url));

  const getBadgeColor = (product: string) => {
    const lower = product.trim().toLowerCase();
    if (lower === 'igta') return PRODUCT_BADGE_BG.iGTa;
    if (lower === 'igte') return PRODUCT_BADGE_BG.iGTe;
    return PRODUCT_BADGE_BG.iGV;
  };

  const formatProductCode = (product: string): ExchangeProduct => {
    const lower = product.trim().toLowerCase();
    if (lower === 'igta') return 'iGTa';
    if (lower === 'igte') return 'iGTe';
    return 'iGV';
  };

  return (
    <div className="bg-[#FAF9F6] min-h-screen">
      {/* Editorial Header */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-10 space-y-6">
        <nav
          aria-label="Breadcrumb"
          className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-500 flex items-center gap-2.5"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate?.('/');
            }}
            className="hover:text-[#037EF3] transition-colors"
          >
            HOME
          </a>
          <span aria-hidden="true">&gt;</span>
          <span className="text-[#0B1528]">PAST EXPERIENCES</span>
        </nav>

        <div className="max-w-3xl space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-7 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
            <span className="text-[11px] font-mono font-medium uppercase tracking-[0.22em] text-[#037EF3]">
              STORIES BEYOND BORDERS
            </span>
          </div>

          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-[#0B1528] tracking-tight leading-[1.06]">
            Voices from the <em className="italic text-[#037EF3]">exchange.</em>
          </h1>

          <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
            Exchange Participants who have taken part in opportunities associated with AIESEC in
            Jalandhar — in their own words. Click any story to watch the experience.
          </p>
        </div>

        {/* Clean Product Filter Bar */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="inline-flex flex-wrap items-center gap-2">
            {(['ALL', 'iGV', 'iGTa', 'iGTe'] as const).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setProductFilter(filter)}
                className={`px-4 py-1.5 text-xs font-mono font-semibold rounded-full border transition-colors whitespace-nowrap ${
                  productFilter === filter
                    ? 'bg-[#0B1528] text-white border-[#0B1528]'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-400 hover:text-[#0B1528]'
                }`}
              >
                {filter === 'ALL' ? 'All Stories' : filter}
              </button>
            ))}
          </div>

          <p className="text-xs text-stone-500 font-mono uppercase tracking-[0.16em] tabular-nums">
            {filteredExperiences.length}{' '}
            {filteredExperiences.length === 1 ? 'STORY' : 'STORIES'}
          </p>
        </div>
      </section>

      {/* 2-Column Editorial Story Grid */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pb-20 sm:pb-24">
        {filteredExperiences.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {filteredExperiences.map((ep) => {
              const displayProduct = formatProductCode(ep.Product);
              const badgeColor = getBadgeColor(ep.Product);
              const hasVideo = Boolean(ep.resolvedVideoEmbedUrl || ep.resolvedVideoExternalUrl);

              return (
                <article
                  key={ep.EP_ID}
                  className="group bg-white border border-stone-200/80 rounded-2xl overflow-hidden shadow-xs hover:shadow-md transition-shadow duration-200 flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => handleCardClick(ep)}
                    className="text-left flex-1 flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#037EF3]"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-stone-100">
                      <SafeImage
                        src={ep.resolvedPhotoUrl}
                        alt={`${ep.EP_Name} — ${ep.Project_Name}`}
                        variant="portrait"
                        fallbackTitle={ep.EP_Name}
                        fallbackSubtitle={`${ep.Home_Country} → ${ep.Host_Country}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent"
                      />

                      {/* Top-Left Product Tag */}
                      <div className="absolute top-4 left-4">
                        <span
                          className={`inline-block px-3 py-1 rounded-full ${badgeColor} text-white text-[10px] font-mono font-bold tracking-[0.14em]`}
                        >
                          {displayProduct}
                        </span>
                      </div>

                      {/* Center Play Button */}
                      {hasVideo && (
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <span className="w-14 h-14 rounded-full bg-white text-[#0B1528] shadow-lg flex items-center justify-center transition-transform duration-200 group-hover:scale-105">
                            <Play className="w-5 h-5 fill-[#0B1528] ml-0.5" aria-hidden="true" />
                          </span>
                        </div>
                      )}

                      {/* Bottom Route & Frosted Watch Trigger */}
                      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between gap-3">
                        <span className="text-[11px] font-mono uppercase tracking-[0.16em] text-white/95">
                          {ep.Home_Country} → {ep.Host_Country}
                        </span>

                        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#0B1528]/65 backdrop-blur-sm border border-white/25 text-[10px] font-mono uppercase tracking-[0.16em] text-white whitespace-nowrap">
                          <Play className="w-2.5 h-2.5 fill-white" aria-hidden="true" />
                          WATCH EXPERIENCE
                        </span>
                      </div>
                    </div>

                    <div className="p-6 sm:p-7 space-y-2 flex-1">
                      <h2 className="font-serif text-2xl sm:text-[1.75rem] font-medium text-[#0B1528] group-hover:text-[#037EF3] transition-colors">
                        {ep.EP_Name}
                      </h2>
                      <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#037EF3]">
                        {ep.Project_Name}
                      </p>
                      {ep.Short_Description && (
                        <p className="text-sm sm:text-[15px] text-stone-600 leading-relaxed pt-1">
                          {ep.Short_Description}
                        </p>
                      )}
                    </div>
                  </button>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-stone-200/90 rounded-2xl p-12 text-center space-y-3">
            <h2 className="font-serif text-2xl font-medium text-[#0B1528]">
              No stories listed for {productFilter} yet
            </h2>
            <p className="text-sm text-stone-600 max-w-md mx-auto">
              Add Exchange Participant stories and testimonial videos in the EP_EXPERIENCES tab of
              your Google Sheet to publish them here.
            </p>
          </div>
        )}
      </section>

      {/* Video Testimonial Modal */}
      {selectedEp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1528]/85 backdrop-blur-sm p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ep-modal-title"
          onClick={() => setSelectedEp(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-4xl w-full overflow-hidden shadow-2xl border border-stone-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-stone-500">
                  {formatProductCode(selectedEp.Product)} · {selectedEp.Home_Country} →{' '}
                  {selectedEp.Host_Country}
                </p>
                <h2
                  id="ep-modal-title"
                  className="font-serif text-xl font-medium text-[#0B1528]"
                >
                  {selectedEp.EP_Name} — {selectedEp.Project_Name}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setSelectedEp(null)}
                aria-label="Close video modal"
                className="w-9 h-9 rounded-full inline-flex items-center justify-center text-stone-500 hover:bg-stone-100 hover:text-[#0B1528] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-[#0B1528] aspect-video w-full flex items-center justify-center">
              {selectedEp.resolvedVideoEmbedUrl ? (
                isDirectVideoFile(selectedEp.resolvedVideoEmbedUrl) ? (
                  <video
                    src={selectedEp.resolvedVideoEmbedUrl}
                    controls
                    autoPlay
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <iframe
                    src={selectedEp.resolvedVideoEmbedUrl}
                    title={`${selectedEp.EP_Name} Testimonial Video`}
                    allow="autoplay; encrypted-media; fullscreen"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                )
              ) : (
                <div className="p-8 text-center text-stone-200 max-w-lg space-y-3">
                  <p className="font-serif text-2xl text-white">
                    Video Testimonial Coming Soon
                  </p>
                  <p className="text-sm text-stone-300 leading-relaxed">
                    {selectedEp.Short_Description ||
                      `Read ${selectedEp.EP_Name}’s reflections from their exchange experience with AIESEC in Jalandhar.`}
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-[#FAF9F6] flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-stone-600 max-w-xl">
                {selectedEp.Short_Description}
              </p>

              {selectedEp.resolvedVideoExternalUrl && (
                <a
                  href={selectedEp.resolvedVideoExternalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#0B1528] text-white hover:bg-[#037EF3] rounded-full transition-colors whitespace-nowrap"
                >
                  Open Original Video
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
