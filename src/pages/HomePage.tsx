import React from 'react';
import { motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, MessageCircle } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { CENTRAL_REQUEST_EMAIL, PRODUCT_METADATA } from '../config/entityConfig.ts';
import type { ExchangeProduct, WebsiteContentPayload } from '../types/cms.ts';

interface HomePageProps {
  data: WebsiteContentPayload;
  onNavigate: (path: string) => void;
}

const PRODUCT_SHOWCASE: Array<{
  code: ExchangeProduct;
  durationHint: string;
  route: string;
}> = [
  { code: 'iGV', durationHint: '6–8 WEEKS', route: '/igv' },
  { code: 'iGTa', durationHint: '3–12 MONTHS', route: '/igta' },
  { code: 'iGTe', durationHint: '3–18 MONTHS', route: '/igte' },
];

function renderHeroHeadline(headline: string) {
  const words = headline.trim().split(/\s+/);
  if (words.length <= 1) return headline;
  const lastWord = words[words.length - 1];
  const leading = words.slice(0, -1).join(' ');
  return (
    <>
      {leading} <span className="text-[#E0A32E]">{lastWord}</span>
    </>
  );
}

export const HomePage: React.FC<HomePageProps> = ({ data, onNavigate }) => {
  const heroHeadline =
    data.homepageSettings.HERO_HEADLINE?.Setting_Value || 'Where Punjab Meets the World';
  const heroSubtitle =
    data.homepageSettings.HERO_SUBTITLE?.Setting_Value ||
    'Discover opportunities, partnerships and meaningful global experiences with AIESEC in Jalandhar.';
  const heroImageUrl =
    data.homepageSettings.HERO_IMAGE?.resolvedMediaUrl ||
    '/src/assets/images/punjab_mustard_hero_1797011962621.jpg';
  const homepageIntro =
    data.homepageSettings.HOMEPAGE_INTRO?.Setting_Value ||
    'One of Punjab’s oldest cities, Jalandhar sits in the fertile Doaba between the Beas and the Sutlej — a vibrant crossroads of universities, enterprise, classical heritage and hospitality that treats every guest like family.';

  const openOpportunities = data.opportunities.filter((o) => o.Status !== 'Closed');
  const featuredOpportunities = openOpportunities.slice(0, 4);
  const storyItems = data.jalandharStories.slice(0, 3);
  const featuredEp = data.epExperiences[0];

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="bg-[#FAF9F6]">
      {/* SECTION 1: HERO — PUNJAB */}
      <section className="relative min-h-[92vh] w-full flex items-end overflow-hidden bg-[#0B1528]">
        <SafeImage
          src={heroImageUrl}
          alt="Golden mustard fields in rural Punjab at sunrise"
          loading="eager"
          fallbackTitle="Punjab — Golden Mustard Fields"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

        {/* Editorial Contrast Gradient */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-[#0B1528]/90 via-[#0B1528]/45 to-[#0B1528]/35"
        />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-5 sm:px-8 pt-32 pb-14 sm:pb-20 flex flex-col justify-end">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl space-y-6"
            >
              <p className="text-[11px] sm:text-xs font-mono font-medium uppercase tracking-[0.22em] text-stone-300">
                AIESEC IN JALANDHAR — PUNJAB, INDIA
              </p>

              <h1 className="font-serif text-5xl sm:text-6xl lg:text-[4.5rem] font-medium text-white leading-[1.03] tracking-tight">
                {renderHeroHeadline(heroHeadline)}
              </h1>

              <p className="text-base sm:text-lg text-stone-200 leading-relaxed max-w-xl">
                {heroSubtitle}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3.5">
                <a
                  href="/igv"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/igv');
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold bg-[#037EF3] text-white rounded-full hover:bg-[#0266C8] transition-colors whitespace-nowrap"
                >
                  Explore opportunities
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>

                <button
                  type="button"
                  onClick={() => scrollToSection('leadership-section')}
                  className="inline-flex items-center justify-center px-6 py-3 text-sm font-medium text-white border border-white/30 hover:border-white/70 rounded-full transition-colors whitespace-nowrap"
                >
                  Meet the team
                </button>
              </div>
            </motion.div>

            {/* Right-Aligned Minimal Scroll Indicator */}
            <button
              type="button"
              onClick={() => scrollToSection('discover-jalandhar')}
              aria-label="Scroll to Discover Jalandhar"
              className="hidden sm:flex flex-col items-center gap-3 text-[10px] font-mono uppercase tracking-[0.26em] text-stone-300 hover:text-white transition-colors self-end"
            >
              <span>SCROLL</span>
              <span className="w-[1px] h-12 bg-gradient-to-b from-[#E0A32E] to-transparent" />
            </button>
          </div>
        </div>
      </section>

      {/* PUNJAB CULTURAL RIBBON (Continuously Moving Marquee) */}
      <div className="bg-[#D99B26] text-[#0B1528] border-y border-[#B88016]/30 overflow-hidden select-none">
        <div className="animate-marquee py-3">
          {[0, 1].map((dupIdx) => (
            <div
              key={dupIdx}
              aria-hidden={dupIdx === 1}
              className="flex items-center gap-10 pr-10 text-[11px] font-mono font-medium uppercase tracking-[0.24em] whitespace-nowrap shrink-0"
            >
              <span>MAST JALANDHAR</span>
              <span aria-hidden="true">*</span>
              <span>SPORTS CAPITAL OF INDIA</span>
              <span aria-hidden="true">*</span>
              <span>HEART OF THE DOABA</span>
              <span aria-hidden="true">*</span>
              <span>GLOBAL YOUTH LEADERSHIP</span>
              <span aria-hidden="true">*</span>
              <span>WHERE PUNJAB MEETS THE WORLD</span>
              <span aria-hidden="true">*</span>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION 01: DISCOVER JALANDHAR */}
      <section
        id="discover-jalandhar"
        className="py-20 sm:py-28 bg-[#FAF9F6] border-b border-stone-200/80"
      >
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center gap-3 mb-6">
            <span className="w-8 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
            <span className="text-xs font-mono font-medium uppercase tracking-[0.22em] text-[#037EF3]">
              01 — DISCOVER JALANDHAR
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end pb-16 border-b border-stone-200">
            <div className="lg:col-span-6">
              <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] leading-[1.08] tracking-tight">
                Rooted in Punjab. Connected to the World.
              </h2>
            </div>
            <div className="lg:col-span-6">
              <p className="text-base text-stone-600 leading-relaxed max-w-xl">
                {homepageIntro}
              </p>
            </div>
          </div>

          {/* Alternating Storytelling Chapters */}
          <div className="mt-16 sm:mt-20 space-y-20 sm:space-y-24">
            {storyItems.map((item, idx) => {
              const imageFirst = idx % 2 === 0;
              return (
                <article
                  key={item.Image_ID}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center"
                >
                  <div className={`lg:col-span-6 ${imageFirst ? 'lg:order-1' : 'lg:order-2'}`}>
                    <figure>
                      <div className="aspect-[4/3] w-full overflow-hidden rounded-xl bg-stone-200">
                        <SafeImage
                          src={item.resolvedImageUrl}
                          alt={item.Image_Title}
                          fallbackTitle={item.Image_Title}
                          fallbackSubtitle={item.Image_Category}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <figcaption className="mt-3 text-[11px] font-mono uppercase tracking-[0.14em] text-stone-500">
                        {item.Image_Title}
                        {item.Attribution ? ` — ${item.Attribution}` : ''}
                      </figcaption>
                    </figure>
                  </div>

                  <div
                    className={`lg:col-span-6 space-y-4 ${
                      imageFirst ? 'lg:order-2 lg:pl-6' : 'lg:order-1 lg:pr-6'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-7 h-[1.5px] bg-[#D99B26]" aria-hidden="true" />
                      <span className="text-[11px] font-mono font-medium uppercase tracking-[0.22em] text-[#B88016]">
                        0{idx + 1} — {item.Image_Category}
                      </span>
                    </div>
                    <h3 className="font-serif text-3xl sm:text-4xl font-medium text-[#0B1528] leading-[1.14]">
                      {item.Image_Title}
                    </h3>
                    <p className="text-base text-stone-600 leading-relaxed max-w-lg">
                      {item.Image_Description}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 02: EXCHANGE PRODUCTS ("Three doorways to the world.") */}
      <section className="py-20 sm:py-28 bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-8 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
            <span className="text-xs font-mono font-medium uppercase tracking-[0.22em] text-[#037EF3]">
              02 — EXCHANGE PRODUCTS
            </span>
          </div>

          <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] tracking-tight mb-12">
            Three doorways to the world.
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {PRODUCT_SHOWCASE.map((item) => {
              const meta = PRODUCT_METADATA[item.code];
              const activeCount = openOpportunities.filter(
                (o) => o.Product === item.code
              ).length;

              return (
                <article
                  key={item.code}
                  className="group bg-[#FAF9F6] border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col justify-between transition-shadow duration-200 hover:shadow-md"
                >
                  <div>
                    <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                      <SafeImage
                        src={meta.defaultCoverImage}
                        alt={meta.fullName}
                        fallbackTitle={meta.fullName}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>

                    <div className="p-7 space-y-3">
                      <p className="text-xs font-mono font-semibold tracking-[0.18em] text-[#037EF3]">
                        {item.code}
                      </p>
                      <h3 className="font-serif text-2xl sm:text-[1.7rem] font-medium text-[#0B1528] leading-snug">
                        {meta.fullName}
                      </h3>
                      <p className="text-sm text-stone-600 leading-relaxed">
                        {meta.shortTagline}
                      </p>
                    </div>
                  </div>

                  <div className="px-7 pb-7">
                    <div className="pt-5 border-t border-stone-200 flex items-center justify-between gap-4">
                      <span className="text-[11px] font-mono uppercase tracking-[0.14em] text-stone-500 tabular-nums">
                        {item.durationHint} · {activeCount} ACTIVE
                      </span>

                      <button
                        type="button"
                        onClick={() => onNavigate(item.route)}
                        aria-label={`Explore ${item.code} opportunities`}
                        className="w-9 h-9 rounded-full border border-stone-300 flex items-center justify-center text-[#0B1528] group-hover:bg-[#037EF3] group-hover:border-[#037EF3] group-hover:text-white transition-colors"
                      >
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* SECTION 03: THE PEOPLE (Midnight Navy Contrast Section) */}
      <section id="leadership-section" className="py-20 sm:py-28 bg-[#0B1528] text-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-8 h-[1.5px] bg-[#E0A32E]" aria-hidden="true" />
            <span className="text-xs font-mono font-medium uppercase tracking-[0.22em] text-[#E0A32E]">
              03 — THE PEOPLE
            </span>
          </div>

          <div className="max-w-2xl space-y-4 mb-14">
            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-white leading-[1.08] tracking-tight">
              Meet the people behind the handshake.
            </h2>
            <p className="text-base text-stone-300 leading-relaxed">
              Our operational Vice Presidents curate every project, partnership and experience —
              personally.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-7">
            {data.leadership.map((vp) => (
              <article
                key={vp.VP_ID}
                className="bg-[#101C33] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#162440]">
                  <SafeImage
                    src={vp.resolvedPhotoUrl}
                    alt={`${vp.VP_Name} — ${vp.Position}`}
                    variant="portrait"
                    fallbackTitle={vp.VP_Name}
                    fallbackSubtitle={vp.Product}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="p-6 sm:p-7 flex flex-col flex-1">
                  <div className="space-y-3 flex-1">
                    <p className="text-xs font-mono font-semibold tracking-[0.18em] text-[#037EF3]">
                      {vp.Product}
                    </p>
                    <h3 className="font-serif text-2xl font-medium text-white">
                      {vp.VP_Name}
                    </h3>
                    <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-[#E0A32E] leading-relaxed">
                      {vp.Position}
                    </p>
                    <p className="text-sm text-stone-300 leading-relaxed pt-1">
                      {vp.Introduction}
                    </p>
                  </div>
                  <div className="pt-5 mt-5 border-t border-white/10">
                    <a
                      href={
                        vp.resolvedWhatsAppUrl ||
                        `mailto:${vp.VP_Email || CENTRAL_REQUEST_EMAIL}`
                      }
                      target={vp.resolvedWhatsAppUrl ? '_blank' : undefined}
                      rel={vp.resolvedWhatsAppUrl ? 'noopener noreferrer' : undefined}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-white/10 hover:bg-[#25D366] hover:text-[#0B1528] border border-white/15 hover:border-[#25D366] rounded-full transition-colors whitespace-nowrap"
                    >
                      <MessageCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Contact us</span>
                    </a>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Separate Product Navigation Buttons Below VP Profiles */}
          <div className="mt-12 border border-white/15 rounded-2xl px-6 sm:px-8 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-stone-300">
              CHOOSE YOUR PATHWAY
            </span>

            <div className="flex flex-wrap items-center gap-3">
              {PRODUCT_SHOWCASE.map((item) => (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white border border-white/25 hover:bg-[#037EF3] hover:border-[#037EF3] rounded-full transition-colors whitespace-nowrap"
                >
                  <span>{item.code}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 04: LIVE OPPORTUNITIES ("Featured right now.") */}
      <section className="py-20 sm:py-24 bg-[#FAF9F6] border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8">
          <div className="flex items-center gap-3 mb-5">
            <span className="w-8 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
            <span className="text-xs font-mono font-medium uppercase tracking-[0.22em] text-[#037EF3]">
              04 — LIVE OPPORTUNITIES
            </span>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] tracking-tight">
              Featured right now.
            </h2>

            <a
              href="/igv"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/igv');
              }}
              className="text-sm font-semibold text-[#037EF3] hover:text-[#0266C8] transition-colors whitespace-nowrap"
            >
              See all opportunities →
            </a>
          </div>

          {featuredOpportunities.length > 0 ? (
            <div className="divide-y divide-stone-200 border-y border-stone-200">
              {featuredOpportunities.map((opp) => {
                const feeDisplay =
                  opp.Project_Fee && Number(opp.Project_Fee) > 0
                    ? `${opp.Currency || 'USD'} ${opp.Project_Fee}`
                    : opp.Project_Fee === '0'
                    ? 'No Fee'
                    : 'On Booklet';

                return (
                  <div
                    key={opp.Opportunity_ID}
                    className="py-6 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                  >
                    <div className="md:col-span-5 space-y-1">
                      <p className="text-[11px] font-mono tracking-[0.18em] text-stone-500">
                        <span>{opp.Product}</span> ·{' '}
                        <span className="uppercase">{opp.Country}</span>
                      </p>
                      <h3 className="font-serif text-2xl font-medium text-[#0B1528]">
                        <a
                          href={`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`);
                          }}
                          className="hover:text-[#037EF3] transition-colors"
                        >
                          {opp.Opportunity_Name}
                        </a>
                      </h3>
                    </div>

                    <div className="md:col-span-3 text-sm text-stone-600">
                      {opp.Opportunity_Provider}
                    </div>

                    <div className="md:col-span-2 text-sm text-stone-600 font-mono tabular-nums">
                      {opp.Duration || 'Flexible'}
                    </div>

                    <div className="md:col-span-2 flex items-center justify-between md:justify-end gap-4">
                      <div className="text-left md:text-right">
                        <span className="block text-sm font-semibold text-[#0B1528] font-mono tabular-nums">
                          {feeDisplay}
                        </span>
                        <span className="block text-[11px] font-mono uppercase tracking-wider text-[#037EF3]">
                          {opp.Status}
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(`/opportunities/${encodeURIComponent(opp.Opportunity_ID)}`)
                        }
                        aria-label={`Open ${opp.Opportunity_Name}`}
                        className="w-10 h-10 rounded-full bg-[#037EF3] text-white hover:bg-[#0266C8] flex items-center justify-center transition-colors shrink-0"
                      >
                        <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="py-8 text-sm text-stone-600 border-y border-stone-200">
              No active opportunities listed right now. Connect Google Sheets to publish placements.
            </p>
          )}
        </div>
      </section>

      {/* SECTION 05: PAST EXPERIENCES ("Stories Beyond Borders.") */}
      <section className="py-20 sm:py-28 bg-white border-b border-stone-200/80">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          <div className="lg:col-span-6">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-stone-100">
              <SafeImage
                src={
                  featuredEp?.resolvedPhotoUrl ||
                  '/src/assets/images/igv_impact_punjab_1797011966832.jpg'
                }
                alt="Exchange Participants in Jalandhar"
                fallbackTitle="Stories Beyond Borders"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="flex items-center gap-3">
              <span className="w-7 h-[1.5px] bg-[#D99B26]" aria-hidden="true" />
              <span className="text-xs font-mono font-medium uppercase tracking-[0.22em] text-[#B88016]">
                05 — PAST EXPERIENCES
              </span>
            </div>

            <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] leading-[1.08]">
              Stories Beyond Borders.
            </h2>

            <p className="text-base text-stone-600 leading-relaxed max-w-lg">
              Exchange Participants who lived and worked in Jalandhar tell it best — watch their
              journeys in their own words.
            </p>

            <div className="pt-2">
              <a
                href="/past-experiences"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/past-experiences');
                }}
                className="inline-flex items-center gap-2.5 px-6 py-3.5 text-sm font-semibold bg-[#0B1528] text-white hover:bg-[#037EF3] rounded-full transition-colors whitespace-nowrap"
              >
                Watch their stories
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* WARM PARCHMENT CLOSING INVITATION */}
      <section className="py-20 sm:py-24 bg-[#FBF3E4]">
        <div className="max-w-3xl mx-auto px-5 sm:px-8 text-center space-y-6">
          <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] leading-[1.1] tracking-tight">
            Bring the world to Jalandhar. Take Jalandhar to the world.
          </h2>
          <p className="text-base text-stone-600 leading-relaxed max-w-xl mx-auto">
            Whether you represent an international entity or you are ready for your own exchange —
            start the conversation today.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <a
              href="/igv"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/igv');
              }}
              className="px-6 py-3 text-sm font-semibold bg-[#037EF3] text-white hover:bg-[#0266C8] rounded-full transition-colors whitespace-nowrap"
            >
              Explore opportunities
            </a>
            <a
              href="/about"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/about');
              }}
              className="px-6 py-3 text-sm font-medium text-[#0B1528] bg-white/70 border border-stone-300 hover:border-[#0B1528] rounded-full transition-colors whitespace-nowrap"
            >
              Meet the entity
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
