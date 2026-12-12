import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  FileText,
  Globe2,
  Home,
  Images,
  Info,
  Loader2,
  MapPin,
  Plane,
  Wallet,
  X,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { PRODUCT_METADATA } from '../config/entityConfig.ts';
import type {
  AccommodationPhotoItem,
  ExchangeProduct,
  Opportunity,
  WebsiteContentPayload,
} from '../types/cms.ts';

interface OpportunityDetailPageProps {
  opportunityId: string;
  data: WebsiteContentPayload;
  onNavigate: (path: string) => void;
  onBack: (fallback?: string) => void;
}

const PRODUCT_BADGE_COLORS: Record<ExchangeProduct, string> = {
  iGV: 'bg-[#E35638]',
  iGTa: 'bg-[#0C9D6D]',
  iGTe: 'bg-[#E0A32E]',
};

function parseSdgDisplay(raw: string): { num: string | null; label: string } {
  const match = raw.match(/^(?:SDG\s*)?(\d{1,2})\s*[·:\-–]?\s*(.*)$/i);
  if (match && match[2]) {
    return { num: match[1], label: match[2].trim() };
  }
  return { num: null, label: raw.trim() };
}

export const OpportunityDetailPage: React.FC<OpportunityDetailPageProps> = ({
  opportunityId,
  data,
  onNavigate,
  onBack,
}) => {
  const decodedId = decodeURIComponent(opportunityId);
  const opportunity = data.opportunities.find((o) => o.Opportunity_ID === decodedId);

  const [galleryOpen, setGalleryOpen] = useState(false);
  const [selectedPhotoIdx, setSelectedPhotoIdx] = useState(0);
  const [folderPhotos, setFolderPhotos] = useState<AccommodationPhotoItem[]>([]);
  const [folderLoading, setFolderLoading] = useState(false);
  const [folderError, setFolderError] = useState<string | null>(null);

  const relatedOpportunities = useMemo(() => {
    if (!opportunity) return [];
    return data.opportunities
      .filter(
        (o) =>
          o.Product === opportunity.Product &&
          o.Opportunity_ID !== opportunity.Opportunity_ID &&
          o.Status !== 'Closed'
      )
      .slice(0, 2);
  }, [data.opportunities, opportunity]);

  const folderId = opportunity?.resolvedAccommodationFolderId ?? null;
  const directPhotos = useMemo(
    () => opportunity?.resolvedAccommodationPhotos ?? [],
    [opportunity]
  );

  useEffect(() => {
    if (!galleryOpen || !folderId) return;
    let active = true;
    setFolderLoading(true);
    setFolderError(null);

    fetch(`/api/media/drive-folder/${encodeURIComponent(folderId)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          images?: AccommodationPhotoItem[];
          error?: string;
        };
        if (!res.ok) {
          throw new Error(json.error || 'Could not load photos from Google Drive folder.');
        }
        return json.images ?? [];
      })
      .then((imgs) => {
        if (active) {
          setFolderPhotos(imgs);
        }
      })
      .catch((err) => {
        if (active) {
          setFolderError(
            err instanceof Error
              ? err.message
              : 'Could not load photos from the shared Google Drive folder.'
          );
        }
      })
      .finally(() => {
        if (active) setFolderLoading(false);
      });

    return () => {
      active = false;
    };
  }, [galleryOpen, folderId]);

  const galleryPhotos = useMemo(() => {
    const merged: AccommodationPhotoItem[] = [...directPhotos, ...folderPhotos];
    const seen = new Set<string>();
    return merged.filter((item) => {
      if (!item.url || seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });
  }, [directPhotos, folderPhotos]);

  useEffect(() => {
    if (!galleryOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGalleryOpen(false);
      } else if (e.key === 'ArrowRight' && galleryPhotos.length > 1) {
        setSelectedPhotoIdx((prev) => (prev + 1) % galleryPhotos.length);
      } else if (e.key === 'ArrowLeft' && galleryPhotos.length > 1) {
        setSelectedPhotoIdx((prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [galleryOpen, galleryPhotos.length]);

  useEffect(() => {
    setGalleryOpen(false);
    setSelectedPhotoIdx(0);
    setFolderPhotos([]);
    setFolderError(null);
  }, [decodedId]);

  if (!opportunity) {
    return (
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-28 text-center space-y-5">
        <h1 className="font-serif text-4xl font-medium text-[#0B1528]">
          Opportunity Not Found
        </h1>
        <p className="text-stone-600">
          This opportunity may have been closed or removed in Google Sheets.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('/igv')}
          className="px-6 py-3 text-sm font-semibold bg-[#037EF3] text-white rounded-full hover:bg-[#0266C8] transition-colors"
        >
          Browse Active Opportunities
        </button>
      </div>
    );
  }

  const productMeta = PRODUCT_METADATA[opportunity.Product];
  const productRoute = `/${opportunity.Product.toLowerCase()}`;
  const isClosed = opportunity.Status === 'Closed';
  const hasBooklet = Boolean(opportunity.resolvedBookletUrl);
  const hasApply = Boolean(opportunity.resolvedApplyUrl);
  const badgeBg = PRODUCT_BADGE_COLORS[opportunity.Product] || 'bg-[#037EF3]';

  const formatFee = (opp: Opportunity) => {
    if (opp.Project_Fee && Number(opp.Project_Fee) > 0) {
      return `${opp.Currency || 'USD'} ${opp.Project_Fee}`;
    }
    if (opp.Project_Fee === '0') return 'No Project Fee';
    return 'See Project Booklet';
  };

  return (
    <div className="bg-[#FAF9F6] min-h-screen pb-20">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-8 sm:pt-12">
        {/* Top Breadcrumb & Back Link */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <nav
            aria-label="Breadcrumb"
            className="text-[11px] font-mono tracking-[0.18em] text-stone-500 flex flex-wrap items-center gap-2.5"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="uppercase hover:text-[#037EF3] transition-colors"
            >
              HOME
            </a>
            <span aria-hidden="true">&gt;</span>
            <a
              href={productRoute}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(productRoute);
              }}
              className="hover:text-[#037EF3] transition-colors"
            >
              {opportunity.Product}
            </a>
            <span aria-hidden="true">&gt;</span>
            <span className="uppercase text-[#0B1528] truncate max-w-[240px] sm:max-w-md">
              {opportunity.Opportunity_Name}
            </span>
          </nav>

          <button
            type="button"
            onClick={() => onBack(productRoute)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B1528] hover:text-[#037EF3] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to {opportunity.Product}
          </button>
        </div>

        {/* Status + Product Tag */}
        <div className="flex flex-wrap items-center gap-2.5 mb-5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#E6F7EE] text-[#0C7A4B] text-[10px] font-mono font-semibold uppercase tracking-[0.16em]">
            <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
            {opportunity.Status}
          </span>
          <span
            className={`px-3 py-1 rounded-full ${badgeBg} text-white text-[10px] font-mono font-bold tracking-[0.16em]`}
          >
            {opportunity.Product}
          </span>
        </div>

        {/* Editorial Headline & Meta Line */}
        <header className="max-w-4xl space-y-4 mb-8">
          <h1 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] leading-[1.08] tracking-tight">
            {opportunity.Opportunity_Name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-stone-600">
            <span className="inline-flex items-center gap-1.5">
              <Building2 className="w-4 h-4 text-stone-400" aria-hidden="true" />
              {opportunity.Opportunity_Provider}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-stone-400" aria-hidden="true" />
              {opportunity.City}, {opportunity.Country}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-xs sm:text-sm tabular-nums">
              <Clock className="w-4 h-4 text-stone-400" aria-hidden="true" />
              {opportunity.Duration || 'Flexible'}
            </span>
          </div>

          {opportunity.Short_Description && (
            <p className="text-base sm:text-lg text-stone-600 leading-relaxed pt-1">
              {opportunity.Short_Description}
            </p>
          )}
        </header>

        {/* Full-Width Rounded Hero Photo */}
        <div className="aspect-[16/9] sm:aspect-[16/8] w-full overflow-hidden rounded-2xl border border-stone-200/80 bg-stone-100 mb-12 sm:mb-14">
          <SafeImage
            src={opportunity.resolvedCoverImageUrl}
            alt={opportunity.Opportunity_Name}
            loading="eager"
            fallbackTitle={opportunity.Opportunity_Name}
            fallbackSubtitle={`${opportunity.City}, ${opportunity.Country}`}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Main 2-Column Content & Sticky Fee/Apply Sidebar */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Left Editorial Sections */}
          <div className="lg:col-span-7 divide-y divide-stone-200 border-t border-stone-200">
            {/* About this project / opportunity */}
            <section className="py-8 space-y-4">
              <h2 className="font-serif text-3xl font-medium text-[#0B1528]">
                {opportunity.Product === 'iGV' ? 'About this project' : 'About this opportunity'}
              </h2>
              <div className="flex items-start gap-3 text-base text-stone-600 leading-relaxed">
                <Info className="w-4 h-4 text-[#037EF3] shrink-0 mt-1.5" aria-hidden="true" />
                <p className="whitespace-pre-line">
                  {opportunity.Full_Description || opportunity.Short_Description}
                </p>
              </div>
            </section>

            {/* Your role */}
            {opportunity.Job_Description && (
              <section className="py-8 space-y-4">
                <h2 className="font-serif text-3xl font-medium text-[#0B1528]">
                  Your role
                </h2>
                <div className="flex items-start gap-3 text-base text-stone-600 leading-relaxed">
                  <FileText className="w-4 h-4 text-[#037EF3] shrink-0 mt-1.5" aria-hidden="true" />
                  <p className="whitespace-pre-line">{opportunity.Job_Description}</p>
                </div>
              </section>
            )}

            {/* Sustainable Development Goals */}
            {opportunity.SDGs.length > 0 && (
              <section className="py-8 space-y-4">
                <h2 className="font-serif text-3xl font-medium text-[#0B1528]">
                  Sustainable Development Goals
                </h2>
                <div className="flex flex-wrap gap-3">
                  {opportunity.SDGs.map((sdg, idx) => {
                    const parsed = parseSdgDisplay(sdg);
                    return (
                      <div
                        key={`${sdg}-${idx}`}
                        className="inline-flex items-center gap-2.5 px-4 py-2 bg-white border border-stone-200/90 rounded-full text-sm font-medium text-[#0B1528]"
                      >
                        {parsed.num && (
                          <span className="w-6 h-6 rounded-full bg-[#037EF3] text-white text-xs font-mono font-bold flex items-center justify-center shrink-0 tabular-nums">
                            {parsed.num}
                          </span>
                        )}
                        <span>{parsed.label}</span>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Accommodation (Tapping opens Photo Gallery Modal) */}
            {(opportunity.Accommodation ||
              Boolean(folderId) ||
              directPhotos.length > 0) && (
              <section className="py-8 space-y-4">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPhotoIdx(0);
                    setGalleryOpen(true);
                  }}
                  className="w-full text-left group rounded-2xl p-5 -mx-5 sm:p-6 sm:-mx-6 transition-colors hover:bg-white border border-transparent hover:border-stone-200/90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#037EF3]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h2 className="font-serif text-3xl font-medium text-[#0B1528] group-hover:text-[#037EF3] transition-colors">
                      Accommodation
                    </h2>
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#EBF5FF] text-[#037EF3] text-xs font-semibold">
                      <Images className="w-3.5 h-3.5" aria-hidden="true" />
                      {directPhotos.length > 0
                        ? `View accommodation photos (${directPhotos.length})`
                        : folderId
                        ? 'Open Drive photo gallery'
                        : 'Accommodation photos'}
                    </span>
                  </div>

                  {opportunity.Accommodation && (
                    <div className="flex items-start gap-3 text-base text-stone-600 leading-relaxed">
                      <Home className="w-4 h-4 text-[#037EF3] shrink-0 mt-1.5" aria-hidden="true" />
                      <p className="whitespace-pre-line">{opportunity.Accommodation}</p>
                    </div>
                  )}

                  {directPhotos.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-4 gap-2.5 mt-4 pl-7">
                      {directPhotos.slice(0, 4).map((photo, idx) => (
                        <div
                          key={photo.id}
                          className="relative aspect-[4/3] rounded-lg overflow-hidden border border-stone-200 bg-stone-100"
                        >
                          <SafeImage
                            src={photo.url}
                            alt={photo.caption}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          {idx === 3 && directPhotos.length > 4 && (
                            <div className="absolute inset-0 bg-[#0B1528]/65 flex items-center justify-center text-white text-xs font-mono font-semibold">
                              +{directPhotos.length - 4}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </button>
              </section>
            )}

            {/* Other logistics */}
            {opportunity.Other_Logistics && (
              <section className="py-8 space-y-4">
                <h2 className="font-serif text-3xl font-medium text-[#0B1528]">
                  Other logistics
                </h2>
                <div className="flex items-start gap-3 text-base text-stone-600 leading-relaxed">
                  <Plane className="w-4 h-4 text-[#037EF3] shrink-0 mt-1.5" aria-hidden="true" />
                  <p className="whitespace-pre-line">{opportunity.Other_Logistics}</p>
                </div>
              </section>
            )}

            {/* Project booklet */}
            <section className="py-8 space-y-4">
              <h2 className="font-serif text-3xl font-medium text-[#0B1528]">
                Project booklet
              </h2>
              {hasBooklet ? (
                <a
                  href={opportunity.resolvedBookletUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-3 px-5 py-3.5 bg-white border border-stone-200 hover:border-[#037EF3] rounded-xl text-sm font-semibold text-[#0B1528] hover:text-[#037EF3] transition-colors"
                >
                  <FileText className="w-4 h-4 text-[#037EF3]" aria-hidden="true" />
                  <span>Open Official Project Booklet (Google Drive PDF)</span>
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <div className="p-5 rounded-xl border border-dashed border-stone-300 bg-white/60 text-sm text-stone-500">
                  The project booklet for this opportunity hasn’t been uploaded yet.
                </div>
              )}
            </section>
          </div>

          {/* Right Sticky Fee & Apply Card */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 bg-white border border-stone-200/90 rounded-2xl p-7 sm:p-8 space-y-6">
            <div className="space-y-3 pb-6 border-b border-stone-200">
              <div className="flex items-center gap-3">
                <span className="w-7 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
                <span className="text-[11px] font-mono font-medium uppercase tracking-[0.2em] text-[#037EF3]">
                  PROJECT FEE
                </span>
              </div>

              <div className="flex items-center gap-3">
                <Wallet className="w-5 h-5 text-[#037EF3]" aria-hidden="true" />
                <span className="font-serif text-3xl font-medium text-[#0B1528] tabular-nums">
                  {formatFee(opportunity)}
                </span>
              </div>
            </div>

            <dl className="space-y-4 text-sm">
              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-500 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-stone-400" aria-hidden="true" />
                  Duration
                </dt>
                <dd className="font-medium text-[#0B1528] tabular-nums text-right">
                  {opportunity.Duration || 'Flexible'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-500 flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-stone-400" aria-hidden="true" />
                  Dates
                </dt>
                <dd className="font-medium text-[#0B1528] tabular-nums text-right">
                  {opportunity.Start_Date && opportunity.End_Date
                    ? `${opportunity.Start_Date} → ${opportunity.End_Date}`
                    : opportunity.Start_Date || 'Rolling'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-500 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-stone-400" aria-hidden="true" />
                  Application deadline
                </dt>
                <dd className="font-medium text-[#0B1528] tabular-nums text-right">
                  {opportunity.Application_Deadline || 'Open'}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-500 flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-stone-400" aria-hidden="true" />
                  Location
                </dt>
                <dd className="font-medium text-[#0B1528] text-right">
                  {opportunity.City}, {opportunity.Country}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-500 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-stone-400" aria-hidden="true" />
                  Host entity
                </dt>
                <dd className="font-medium text-[#0B1528] text-right">
                  {opportunity.Opportunity_Provider}
                </dd>
              </div>

              <div className="flex items-center justify-between gap-4">
                <dt className="text-stone-500 flex items-center gap-2">
                  <Globe2 className="w-4 h-4 text-stone-400" aria-hidden="true" />
                  Product
                </dt>
                <dd className="font-medium text-[#0B1528] text-right">
                  {productMeta.fullName}
                </dd>
              </div>
            </dl>

            <div className="pt-4 border-t border-stone-200 space-y-4">
              {hasApply && !isClosed ? (
                <a
                  href={opportunity.resolvedApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-[#037EF3] hover:bg-[#0266C8] text-white rounded-full transition-colors"
                >
                  Apply now on aiesec.org
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 text-sm font-semibold bg-stone-200 text-stone-500 rounded-full cursor-not-allowed"
                >
                  {isClosed
                    ? 'Opportunity closed'
                    : 'Apply link configured in Google Sheets'}
                </button>
              )}
            </div>
          </aside>
        </div>

        {/* MORE IN PRODUCT SECTION */}
        {relatedOpportunities.length > 0 && (
          <section className="mt-16 pt-12 border-t border-stone-200 space-y-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B1528]">
                More in {opportunity.Product}
              </h2>
              <a
                href={productRoute}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(productRoute);
                }}
                className="text-sm font-semibold text-[#037EF3] hover:text-[#0266C8] transition-colors"
              >
                See all
              </a>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
              {relatedOpportunities.map((rel) => {
                const relHasApply = Boolean(rel.resolvedApplyUrl);
                return (
                  <article
                    key={rel.Opportunity_ID}
                    className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col justify-between transition-shadow duration-200 hover:shadow-md"
                  >
                    <div>
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/opportunities/${encodeURIComponent(rel.Opportunity_ID)}`)
                        }
                        className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100 block text-left"
                      >
                        <SafeImage
                          src={rel.resolvedCoverImageUrl}
                          alt={rel.Opportunity_Name}
                          fallbackTitle={rel.Opportunity_Name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B1528]/80 text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-white">
                            <CheckCircle2 className="w-3 h-3 text-[#E0A32E]" aria-hidden="true" />
                            {rel.Status}
                          </span>
                          <span
                            className={`px-2.5 py-1 rounded-full ${badgeBg} text-[10px] font-mono font-bold tracking-[0.14em] text-white`}
                          >
                            {rel.Product}
                          </span>
                        </div>
                      </button>

                      <div className="p-6 sm:p-7 space-y-3">
                        <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-stone-500 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                          {rel.City}, {rel.Country}
                        </p>
                        <h3 className="font-serif text-2xl font-medium text-[#0B1528] group-hover:text-[#037EF3] transition-colors">
                          <a
                            href={`/opportunities/${encodeURIComponent(rel.Opportunity_ID)}`}
                            onClick={(e) => {
                              e.preventDefault();
                              onNavigate(
                                `/opportunities/${encodeURIComponent(rel.Opportunity_ID)}`
                              );
                            }}
                          >
                            {rel.Opportunity_Name}
                          </a>
                        </h3>
                        <p className="text-sm text-stone-600">{rel.Opportunity_Provider}</p>
                        <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-stone-600 tabular-nums pt-1">
                          <span>{rel.Duration || 'Flexible'}</span>
                          <span>{formatFee(rel)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="px-6 sm:px-7 pb-6 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/opportunities/${encodeURIComponent(rel.Opportunity_ID)}`)
                        }
                        className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B1528] border border-stone-300 hover:border-[#0B1528] rounded-full transition-colors"
                      >
                        View details
                      </button>

                      {relHasApply && (
                        <a
                          href={rel.resolvedApplyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#037EF3] text-white hover:bg-[#0266C8] rounded-full transition-colors"
                        >
                          Apply now
                          <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                        </a>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {/* Accommodation Photo Gallery Modal */}
      {galleryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Accommodation photo gallery"
          className="fixed inset-0 z-50 bg-[#0B1528]/85 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6"
          onClick={() => setGalleryOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-stone-200 max-w-4xl w-full overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between gap-4">
              <div>
                <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#037EF3]">
                  Accommodation Gallery
                </p>
                <h3 className="font-serif text-xl sm:text-2xl font-medium text-[#0B1528]">
                  {opportunity.Opportunity_Name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGalleryOpen(false)}
                aria-label="Close accommodation gallery"
                className="w-9 h-9 rounded-full border border-stone-200 hover:bg-stone-100 flex items-center justify-center text-[#0B1528] transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {folderLoading && (
                <div className="py-16 flex flex-col items-center justify-center gap-3 text-stone-500 text-sm">
                  <Loader2 className="w-6 h-6 animate-spin text-[#037EF3]" />
                  <span>Loading photos from Google Drive folder...</span>
                </div>
              )}

              {!folderLoading && folderError && galleryPhotos.length === 0 && (
                <div className="p-6 rounded-xl bg-amber-50 border border-amber-200 text-sm text-amber-900 space-y-2">
                  <p className="font-semibold">Unable to open Drive folder images</p>
                  <p>{folderError}</p>
                </div>
              )}

              {!folderLoading && galleryPhotos.length === 0 && !folderError && (
                <div className="py-12 px-6 text-center rounded-xl border border-dashed border-stone-300 bg-[#FAF9F6] space-y-2">
                  <Images className="w-8 h-8 text-stone-400 mx-auto" aria-hidden="true" />
                  <p className="font-medium text-[#0B1528]">
                    No accommodation photos added yet
                  </p>
                  <p className="text-sm text-stone-600 max-w-md mx-auto">
                    Add a shared Google Drive folder link or comma-separated image links in the{' '}
                    <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-stone-200">
                      Accommodation_Photos_URL
                    </code>{' '}
                    column of the Google Sheet to show a gallery here.
                  </p>
                </div>
              )}

              {galleryPhotos.length > 0 && (
                <>
                  <div className="relative aspect-[16/10] w-full rounded-xl overflow-hidden bg-stone-100 border border-stone-200">
                    <SafeImage
                      src={galleryPhotos[Math.min(selectedPhotoIdx, galleryPhotos.length - 1)]?.url}
                      alt={
                        galleryPhotos[Math.min(selectedPhotoIdx, galleryPhotos.length - 1)]?.caption ||
                        'Accommodation photo'
                      }
                      className="w-full h-full object-cover"
                    />

                    {galleryPhotos.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPhotoIdx(
                              (prev) => (prev - 1 + galleryPhotos.length) % galleryPhotos.length
                            )
                          }
                          aria-label="Previous accommodation photo"
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0B1528] shadow flex items-center justify-center transition-colors"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPhotoIdx((prev) => (prev + 1) % galleryPhotos.length)
                          }
                          aria-label="Next accommodation photo"
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 hover:bg-white text-[#0B1528] shadow flex items-center justify-center transition-colors"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}

                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-3 pointer-events-none">
                      <span className="px-3 py-1 rounded-full bg-[#0B1528]/80 text-white text-xs truncate max-w-[75%]">
                        {
                          galleryPhotos[Math.min(selectedPhotoIdx, galleryPhotos.length - 1)]
                            ?.caption
                        }
                      </span>
                      <span className="px-3 py-1 rounded-full bg-[#0B1528]/80 text-white text-xs font-mono tabular-nums">
                        {Math.min(selectedPhotoIdx, galleryPhotos.length - 1) + 1} /{' '}
                        {galleryPhotos.length}
                      </span>
                    </div>
                  </div>

                  {galleryPhotos.length > 1 && (
                    <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                      {galleryPhotos.map((photo, idx) => {
                        const isActive = idx === selectedPhotoIdx;
                        return (
                          <button
                            key={photo.id}
                            type="button"
                            onClick={() => setSelectedPhotoIdx(idx)}
                            className={`relative w-20 h-14 rounded-lg overflow-hidden shrink-0 border-2 transition-all ${
                              isActive
                                ? 'border-[#037EF3] ring-2 ring-[#037EF3]/25'
                                : 'border-stone-200 opacity-75 hover:opacity-100'
                            }`}
                          >
                            <SafeImage
                              src={photo.url}
                              alt={photo.caption}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </>
              )}

              {opportunity.Accommodation && (
                <p className="text-sm text-stone-600 leading-relaxed pt-2 border-t border-stone-200">
                  {opportunity.Accommodation}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
