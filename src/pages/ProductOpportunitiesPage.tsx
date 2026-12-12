import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  FileText,
  MapPin,
  RotateCcw,
  Search,
  Send,
  Wallet,
} from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import {
  CENTRAL_REQUEST_EMAIL,
  PRODUCT_METADATA,
  productMatchesPortfolio,
} from '../config/entityConfig.ts';
import type { ExchangeProduct, Opportunity, WebsiteContentPayload } from '../types/cms.ts';

interface ProductOpportunitiesPageProps {
  product: ExchangeProduct;
  data: WebsiteContentPayload;
  onNavigate: (path: string) => void;
}

const PRODUCT_HERO_TITLES: Record<
  ExchangeProduct,
  { verb: string; durationRange: string; badgeAccent: string }
> = {
  iGV: {
    verb: 'Volunteer',
    durationRange: '6–8 WEEKS',
    badgeAccent: 'bg-[#E35638]',
  },
  iGTa: {
    verb: 'Teach',
    durationRange: '3–12 MONTHS',
    badgeAccent: 'bg-[#0C9D6D]',
  },
  iGTe: {
    verb: 'Intern',
    durationRange: '3–18 MONTHS',
    badgeAccent: 'bg-[#E0A32E]',
  },
};

export const ProductOpportunitiesPage: React.FC<ProductOpportunitiesPageProps> = ({
  product,
  data,
  onNavigate,
}) => {
  const meta = PRODUCT_METADATA[product];
  const heroStyle = PRODUCT_HERO_TITLES[product];
  const isProject = product === 'iGV';
  const requestNoun = isProject ? 'project' : 'opportunity';
  const otherProducts = (['iGV', 'iGTa', 'iGTe'] as ExchangeProduct[]).filter(
    (p) => p !== product
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [durationFilter, setDurationFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState<'ACTIVE' | 'Open' | 'Upcoming'>('ACTIVE');

  // Request a project / opportunity form state
  const [reqName, setReqName] = useState('');
  const [reqEmail, setReqEmail] = useState('');
  const [reqEntity, setReqEntity] = useState('');
  const [reqDates, setReqDates] = useState('');
  const [reqProject, setReqProject] = useState('');
  const [reqMessage, setReqMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<{
    type: 'success' | 'error';
    referenceId?: string;
    emailDispatched?: boolean;
    text: string;
    vpEmail?: string;
    mailtoFallback?: string;
  } | null>(null);

  // Strictly isolate opportunities belonging to the selected product and exclude Closed listings
  const productOpportunities = useMemo(
    () =>
      data.opportunities.filter(
        (opp) => opp.Product === product && opp.Status !== 'Closed'
      ),
    [data.opportunities, product]
  );

  const projectNames = useMemo(() => {
    if (!isProject) return [];
    const set = new Set<string>();
    productOpportunities.forEach((o) => {
      if (o.Opportunity_Name) set.add(o.Opportunity_Name);
    });
    return Array.from(set).sort();
  }, [isProject, productOpportunities]);

  const durations = useMemo(() => {
    const set = new Set<string>();
    productOpportunities.forEach((o) => {
      if (o.Duration) set.add(o.Duration);
    });
    return Array.from(set).sort();
  }, [productOpportunities]);

  const filteredOpportunities = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return productOpportunities.filter((opp) => {
      if (q) {
        const haystack = [
          opp.Opportunity_Name,
          opp.Opportunity_Provider,
          opp.Short_Description,
          opp.Full_Description,
          opp.City,
          opp.Country,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      if (isProject && projectFilter !== 'ALL' && opp.Opportunity_Name !== projectFilter) {
        return false;
      }
      if (durationFilter !== 'ALL' && opp.Duration !== durationFilter) return false;
      if (statusFilter !== 'ACTIVE' && opp.Status !== statusFilter) return false;

      return true;
    });
  }, [productOpportunities, searchQuery, isProject, projectFilter, durationFilter, statusFilter]);

  const responsibleVp = data.leadership.find((vp) =>
    productMatchesPortfolio(vp.Product, product)
  );

  const hasActiveFilters =
    searchQuery !== '' ||
    (isProject && projectFilter !== 'ALL') ||
    durationFilter !== 'ALL' ||
    statusFilter !== 'ACTIVE';

  const resetFilters = () => {
    setSearchQuery('');
    setProjectFilter('ALL');
    setDurationFilter('ALL');
    setStatusFilter('ACTIVE');
  };

  const handleRequestSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitResult(null);

    if (!reqName.trim() || !reqEmail.trim() || !reqEntity.trim() || !reqMessage.trim()) {
      setSubmitResult({
        type: 'error',
        text: `Please complete your name, email, home entity/country, and ${requestNoun} description.`,
      });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/project-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          product,
          name: reqName.trim(),
          email: reqEmail.trim(),
          homeEntity: reqEntity.trim(),
          preferredDates: reqDates.trim(),
          projectInterest: reqProject.trim(),
          message: reqMessage.trim(),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        referenceId?: string;
        emailDispatched?: boolean;
        vpName?: string;
        vpEmail?: string;
        mailtoFallback?: string;
        error?: string;
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error || 'Unable to submit request.');
      }

      const vpLabel =
        json.vpName && !json.vpName.toLowerCase().includes('configure')
          ? json.vpName
          : `our Vice President for ${meta.fullName}`;

      const submittedFrom = reqEmail.trim();
      const inboxEmail = json.vpEmail || CENTRAL_REQUEST_EMAIL;
      const dispatched = Boolean(json.emailDispatched);
      setSubmitResult({
        type: 'success',
        referenceId: json.referenceId,
        emailDispatched: dispatched,
        vpEmail: inboxEmail,
        mailtoFallback: json.mailtoFallback,
        text: dispatched
          ? `Thank you — your ${requestNoun} request has been sent to AIESEC in Jalandhar (${inboxEmail}). Our team will review your details and write back to ${submittedFrom} shortly.`
          : `Your ${requestNoun} request has been saved for AIESEC in Jalandhar. Automated email delivery isn’t enabled on this server yet — you can also email us at ${inboxEmail}.`,
      });

      setReqName('');
      setReqEmail('');
      setReqEntity('');
      setReqDates('');
      setReqProject('');
      setReqMessage('');
    } catch (err) {
      setSubmitResult({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to submit request.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const formatFee = (opp: Opportunity) => {
    if (opp.Project_Fee && Number(opp.Project_Fee) > 0) {
      return `${opp.Currency || 'USD'} ${opp.Project_Fee}`;
    }
    if (opp.Project_Fee === '0') return 'No Project Fee';
    return 'Fee on Booklet';
  };

  return (
    <div className="bg-[#FAF9F6] min-h-screen">
      {/* DARK EDITORIAL PRODUCT HERO */}
      <section className="relative bg-gradient-to-br from-[#0B1528] via-[#0F1B33] to-[#261B26] text-white pt-28 sm:pt-32 pb-16 sm:pb-20">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          {/* Breadcrumb */}
          <nav
            aria-label="Breadcrumb"
            className="text-[11px] font-mono tracking-[0.2em] text-stone-400 flex items-center gap-2.5 mb-8"
          >
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="uppercase hover:text-white transition-colors"
            >
              HOME
            </a>
            <span aria-hidden="true">&gt;</span>
            <span className="text-stone-200">{product}</span>
          </nav>

          {/* Product Kicker & Display Headline */}
          <div className="max-w-3xl space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-[1.5px] bg-[#E0A32E]" aria-hidden="true" />
              <span className="text-[11px] font-mono font-medium uppercase tracking-[0.22em] text-[#E0A32E]">
                {meta.fullName.toUpperCase()}
              </span>
            </div>

            <h1 className="font-serif text-5xl sm:text-6xl font-medium tracking-tight leading-[1.04]">
              {heroStyle.verb} · <em className="italic text-[#E0A32E]">{product}</em>
            </h1>

            <p className="text-base sm:text-lg text-stone-300 leading-relaxed max-w-2xl">
              {meta.overview}
            </p>

            {/* Clean Inline Metadata Chips */}
            <div className="pt-2 flex flex-wrap items-center gap-3 text-[11px] font-mono uppercase tracking-[0.18em]">
              <span className="px-4 py-2 rounded-full border border-white/20 text-stone-200 tabular-nums">
                {productOpportunities.length} ACTIVE{' '}
                {productOpportunities.length === 1 ? 'OPPORTUNITY' : 'OPPORTUNITIES'}
              </span>
              <span className="px-4 py-2 rounded-full border border-white/20 text-stone-200">
                {heroStyle.durationRange}
              </span>
            </div>
          </div>

          {/* Wide Editorial Hero Photograph */}
          <div className="mt-10 sm:mt-12 aspect-[16/8] sm:aspect-[16/7] w-full overflow-hidden rounded-2xl border border-white/10 bg-[#101C33]">
            <SafeImage
              src={meta.defaultCoverImage}
              alt={meta.fullName}
              loading="eager"
              fallbackTitle={meta.fullName}
              fallbackSubtitle="AIESEC in Jalandhar"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* SEARCH, FILTERS & 2-COLUMN OPPORTUNITY GRID */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 py-14 sm:py-16 space-y-10">
        {/* Search & Filter Toolbar */}
        <div className="bg-white border border-stone-200/90 rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3.5 shadow-xs">
          <div className={isProject ? 'lg:col-span-5 relative' : 'sm:col-span-2 lg:col-span-7 relative'}>
            <label htmlFor="product-opp-search" className="sr-only">
              Search by name, {requestNoun}, or hosting entity
            </label>
            <Search
              className="w-4 h-4 text-stone-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="product-opp-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search by name, ${requestNoun}, or host entity...`}
              className="w-full pl-11 pr-4 py-2.5 text-sm bg-[#FAF9F6] border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3] focus:bg-white transition-colors"
            />
          </div>

          {isProject && (
            <div className="lg:col-span-3">
              <label htmlFor="product-filter-project" className="sr-only">
                Filter by Project
              </label>
              <select
                id="product-filter-project"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
              >
                <option value="ALL">All projects</option>
                {projectNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={isProject ? 'lg:col-span-2' : 'lg:col-span-3'}>
            <label htmlFor="product-filter-duration" className="sr-only">
              Filter by Duration
            </label>
            <select
              id="product-filter-duration"
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
            >
              <option value="ALL">Any duration</option>
              {durations.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-2">
            <label htmlFor="product-filter-status" className="sr-only">
              Filter by Status
            </label>
            <select
              id="product-filter-status"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ACTIVE' | 'Open' | 'Upcoming')
              }
              className="w-full px-3.5 py-2.5 text-sm bg-[#FAF9F6] border border-stone-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
            >
              <option value="ACTIVE">All active</option>
              <option value="Open">Open</option>
              <option value="Upcoming">Upcoming</option>
            </select>
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between text-xs text-stone-600">
            <span className="font-mono tabular-nums">
              Showing {filteredOpportunities.length} of {productOpportunities.length} opportunities
            </span>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-1.5 font-semibold text-[#037EF3] hover:text-[#0266C8]"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset filters
            </button>
          </div>
        )}

        {/* 2-Column Opportunity Cards Grid */}
        {filteredOpportunities.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
            {filteredOpportunities.map((opp) => {
              const hasBooklet = Boolean(opp.resolvedBookletUrl);
              const hasApply = Boolean(opp.resolvedApplyUrl);

              return (
                <article
                  key={opp.Opportunity_ID}
                  className="group bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col justify-between transition-shadow duration-200 hover:shadow-md"
                >
                  <div>
                    {/* Cover Image with Clean Top Status & Product Tag */}
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`)
                      }
                      className="relative aspect-[16/10] w-full overflow-hidden bg-stone-100 block text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#037EF3]"
                    >
                      <SafeImage
                        src={opp.resolvedCoverImageUrl}
                        alt={opp.Opportunity_Name}
                        fallbackTitle={opp.Opportunity_Name}
                        fallbackSubtitle={`${opp.City}, ${opp.Country}`}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-b from-black/35 via-transparent to-transparent"
                      />

                      <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B1528]/80 backdrop-blur-xs text-[10px] font-mono font-semibold uppercase tracking-[0.16em] text-white">
                          <CheckCircle2 className="w-3 h-3 text-[#E0A32E]" aria-hidden="true" />
                          {opp.Status}
                        </span>
                        <span
                          className={`px-2.5 py-1 rounded-full ${heroStyle.badgeAccent} text-[10px] font-mono font-bold tracking-[0.14em] text-white`}
                        >
                          {opp.Product}
                        </span>
                      </div>
                    </button>

                    {/* Card Details */}
                    <div className="p-6 sm:p-7 space-y-4">
                      <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-stone-500 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                        {opp.City}, {opp.Country}
                      </p>

                      <h2 className="font-serif text-2xl sm:text-[1.7rem] font-medium text-[#0B1528] leading-snug group-hover:text-[#037EF3] transition-colors">
                        <a
                          href={`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`);
                          }}
                        >
                          {opp.Opportunity_Name}
                        </a>
                      </h2>

                      <div className="space-y-2.5 text-sm text-stone-600 pt-1">
                        <div className="flex items-center gap-2">
                          <Building2 className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                          <span>{opp.Opportunity_Provider}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs sm:text-sm">
                          <div className="flex items-center gap-2 font-mono tabular-nums">
                            <Clock className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                            <span>{opp.Duration || 'Flexible'}</span>
                          </div>
                          <div className="flex items-center gap-2 font-mono tabular-nums">
                            <Wallet className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                            <span>{formatFee(opp)}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 text-xs sm:text-sm font-mono tabular-nums">
                          <Calendar className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                          <span>
                            {opp.Start_Date && opp.End_Date
                              ? `${opp.Start_Date} → ${opp.End_Date}`
                              : opp.Start_Date || 'Rolling Dates'}
                          </span>
                        </div>

                        <div className="flex items-center gap-2 text-xs sm:text-sm font-mono tabular-nums text-stone-500">
                          <Clock className="w-4 h-4 text-stone-400 shrink-0" aria-hidden="true" />
                          <span>Apply by {opp.Application_Deadline || 'Open'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="px-6 sm:px-7 pb-6 sm:pb-7 pt-2 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigate(`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`)
                      }
                      className="px-4 py-2 text-xs sm:text-sm font-semibold text-[#0B1528] border border-stone-300 hover:border-[#0B1528] rounded-full transition-colors whitespace-nowrap"
                    >
                      View details
                    </button>

                    {hasBooklet && (
                      <a
                        href={opp.resolvedBookletUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-[#0B1528] bg-stone-100 hover:bg-stone-200/80 rounded-full transition-colors whitespace-nowrap"
                      >
                        <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                        Booklet
                      </a>
                    )}

                    {hasApply ? (
                      <a
                        href={opp.resolvedApplyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#037EF3] text-white hover:bg-[#0266C8] rounded-full transition-colors whitespace-nowrap"
                      >
                        Apply now
                        <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    ) : (
                      <button
                        type="button"
                        disabled
                        title="Official AIESEC.org Apply URL configured in Google Sheets"
                        className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-stone-200 text-stone-500 rounded-full cursor-not-allowed whitespace-nowrap"
                      >
                        Apply via AIESEC.org
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="bg-white border border-stone-200/90 rounded-2xl p-12 text-center space-y-4">
            <h2 className="font-serif text-2xl font-medium text-[#0B1528]">
              No matching {product} opportunities found
            </h2>
            <p className="text-sm text-stone-600 max-w-md mx-auto">
              {hasActiveFilters
                ? `Try clearing your search or adjusting the ${
                    isProject ? 'project, ' : ''
                  }duration or status filters.`
                : `No active ${product} opportunities are listed right now, or submit a custom request below.`}
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="px-5 py-2.5 text-sm font-semibold bg-[#0B1528] text-white rounded-full hover:bg-[#037EF3] transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>
        )}

        {/* REQUEST A PROJECT / OPPORTUNITY CARD (Midnight Navy) */}
        <section className="mt-14 bg-[#0B1528] text-white rounded-2xl p-7 sm:p-12">
          <div className="max-w-3xl space-y-4 mb-8">
            <div className="flex items-center gap-3">
              <span className="w-7 h-[1.5px] bg-[#E0A32E]" aria-hidden="true" />
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E0A32E]">
                CAN’T FIND THE RIGHT FIT?
              </span>
            </div>

            <h2 className="font-serif text-3xl sm:text-4xl font-medium">
              {isProject ? 'Request a project.' : 'Request an opportunity.'}
            </h2>

            <p className="text-sm sm:text-base text-stone-300 leading-relaxed max-w-xl">
              Tell us what you are looking for in {product}. Your request goes straight to our
              official AIESEC in Jalandhar inbox ({CENTRAL_REQUEST_EMAIL}), and our team will write
              back to you.
            </p>
          </div>

          <form onSubmit={(e) => void handleRequestSubmit(e)} className="space-y-4 max-w-4xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                required
                value={reqName}
                onChange={(e) => setReqName(e.target.value)}
                placeholder="Your name *"
                aria-label="Your name"
                className="w-full px-4 py-3 text-sm bg-white text-[#0B1528] placeholder:text-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
              />
              <input
                type="email"
                required
                value={reqEmail}
                onChange={(e) => setReqEmail(e.target.value)}
                placeholder="Your email *"
                aria-label="Your email"
                className="w-full px-4 py-3 text-sm bg-white text-[#0B1528] placeholder:text-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
              />
              <input
                type="text"
                required
                value={reqEntity}
                onChange={(e) => setReqEntity(e.target.value)}
                placeholder="Home entity / country *"
                aria-label="Home entity or country"
                className="w-full px-4 py-3 text-sm bg-white text-[#0B1528] placeholder:text-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
              />
              <input
                type="text"
                value={reqDates}
                onChange={(e) => setReqDates(e.target.value)}
                placeholder="Preferred dates or duration"
                aria-label="Preferred dates or duration"
                className="w-full px-4 py-3 text-sm bg-white text-[#0B1528] placeholder:text-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
              />
            </div>

            <select
              value={reqProject}
              onChange={(e) => setReqProject(e.target.value)}
              aria-label={`Which ${requestNoun} interests you`}
              className="w-full px-4 py-3 text-sm bg-white text-[#0B1528] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
            >
              <option value="">
                Which {requestNoun} interests you? (optional)
              </option>
              {productOpportunities.map((o) => (
                <option key={o.Opportunity_ID} value={o.Opportunity_Name}>
                  {o.Opportunity_Name}
                </option>
              ))}
              <option value="Something new">Something new</option>
            </select>

            <textarea
              required
              rows={4}
              value={reqMessage}
              onChange={(e) => setReqMessage(e.target.value)}
              placeholder={
                isProject
                  ? "Describe the project you'd like — focus area, number of participants, anything that helps *"
                  : "Describe the opportunity you'd like — focus area, role profile, number of candidates, anything that helps *"
              }
              aria-label={`Describe the ${requestNoun} you would like`}
              className="w-full px-4 py-3 text-sm bg-white text-[#0B1528] placeholder:text-stone-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#037EF3]"
            />

            {submitResult && (
              <div
                className={`p-5 rounded-xl text-sm space-y-2.5 ${
                  submitResult.type === 'success'
                    ? 'bg-[#037EF3]/15 border border-[#037EF3]/40 text-white'
                    : 'bg-red-500/20 border border-red-400/40 text-red-100'
                }`}
              >
                {submitResult.type === 'success' && (
                  <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-[0.16em] text-[#E0A32E]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Request Received · {submitResult.referenceId}</span>
                  </div>
                )}
                <p className="leading-relaxed text-stone-100">{submitResult.text}</p>
                {submitResult.type === 'success' && submitResult.vpEmail && (
                  <p className="text-xs text-stone-300 pt-0.5">
                    Direct contact:{' '}
                    <a
                      href={submitResult.mailtoFallback || `mailto:${submitResult.vpEmail}`}
                      className="text-white underline decoration-white/30 hover:decoration-white underline-offset-4 transition-colors"
                    >
                      {submitResult.vpEmail}
                    </a>
                  </p>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#037EF3] hover:bg-[#0266C8] text-white rounded-full transition-colors disabled:opacity-60"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              {submitting
                ? `Sending ${requestNoun} request...`
                : `Send ${requestNoun} request`}
            </button>
          </form>
        </section>

        {/* OTHER PATHWAYS STRIP */}
        <section className="bg-white border border-stone-200/90 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="w-7 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#037EF3]">
                OTHER PATHWAYS
              </span>
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B1528]">
              Not what you’re looking for?
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {otherProducts.map((otherCode) => (
              <button
                key={otherCode}
                type="button"
                onClick={() => onNavigate(`/${otherCode.toLowerCase()}`)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B1528] bg-[#FAF9F6] border border-stone-300 hover:border-[#037EF3] hover:text-[#037EF3] rounded-full transition-colors whitespace-nowrap"
              >
                <span>{otherCode}</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>
      </section>
    </div>
  );
};
