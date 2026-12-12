import React from 'react';
import { ArrowRight, Compass, Globe2, Quote, Target } from 'lucide-react';
import { SafeImage } from '../components/SafeImage.tsx';
import { FIXED_LCP_NOTE } from '../config/entityConfig.ts';
import type { WebsiteContentPayload } from '../types/cms.ts';

interface AboutUsPageProps {
  data: WebsiteContentPayload;
  onNavigate: (path: string) => void;
}

export const AboutUsPage: React.FC<AboutUsPageProps> = ({ data, onNavigate }) => {
  const { entityInfo } = data;

  // Combine JALANDHAR_AND_PUNJAB and Team/Membership/Events items from MEDIA_LIBRARY for "Our People"
  const peopleGallery = [
    ...data.jalandharStories.map((item) => ({
      id: item.Image_ID,
      title: item.Image_Title,
      category: item.Image_Category,
      imageUrl: item.resolvedImageUrl,
      description: item.Image_Description,
      attribution: item.Attribution,
    })),
    ...data.mediaLibrary
      .filter((m) =>
        ['Membership and Team Photos', 'Events', 'Conferences', 'Team'].some((cat) =>
          m.Media_Category.toLowerCase().includes(cat.toLowerCase())
        )
      )
      .map((m) => ({
        id: m.Media_ID,
        title: m.Media_Name,
        category: m.Media_Category,
        imageUrl: m.resolvedUrl,
        description: m.Alt_Text,
        attribution: m.Attribution,
      })),
  ];

  return (
    <div className="bg-[#FAF9F6] min-h-screen">
      {/* SECTION 1: ABOUT US HEADER + VISION & MISSION CARDS */}
      <section className="max-w-7xl mx-auto px-5 sm:px-8 pt-10 sm:pt-14 pb-16 sm:pb-20 space-y-12">
        <nav
          aria-label="Breadcrumb"
          className="text-[11px] font-mono uppercase tracking-[0.2em] text-stone-500 flex items-center gap-2.5"
        >
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="hover:text-[#037EF3] transition-colors"
          >
            HOME
          </a>
          <span aria-hidden="true">&gt;</span>
          <span className="text-[#0B1528]">ABOUT US</span>
        </nav>

        <div className="max-w-3xl space-y-5">
          <div className="flex items-center gap-3">
            <span className="w-7 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
            <span className="text-[11px] font-mono font-medium uppercase tracking-[0.22em] text-[#037EF3]">
              ABOUT US
            </span>
          </div>

          <h1 className="font-serif text-5xl sm:text-6xl font-medium text-[#0B1528] tracking-tight leading-[1.06]">
            {entityInfo.Entity_Name || 'AIESEC in Jalandhar'}
          </h1>

          <p className="text-base sm:text-lg text-stone-600 leading-relaxed max-w-2xl">
            {entityInfo.Entity_Introduction}
          </p>
        </div>

        {/* 2-Column Vision & Mission Editorial Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-7">
          <article className="bg-white border border-stone-200/80 rounded-2xl p-8 sm:p-10 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#037EF3]/10 text-[#037EF3] flex items-center justify-center">
              <Target className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B1528]">
              Our vision
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              {entityInfo.Vision ||
                'A Punjab that is a natural partner in every global conversation — where every young person has crossed a border, hosted the world, or both.'}
            </p>
          </article>

          <article className="bg-white border border-stone-200/80 rounded-2xl p-8 sm:p-10 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-[#037EF3]/10 text-[#037EF3] flex items-center justify-center">
              <Compass className="w-5 h-5" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#0B1528]">
              Our mission
            </h2>
            <p className="text-sm sm:text-base text-stone-600 leading-relaxed">
              {entityInfo.Mission ||
                'To deliver meaningful international exchange through iGV, iGTa and iGTe by building trusted partnerships, curating genuine community impact and developing the leadership of every member and exchange participant.'}
            </p>
          </article>
        </div>
      </section>

      {/* SECTION 2: THE GLOBAL NETWORK (Dark Navy Split) */}
      <section className="bg-[#0B1528] text-white py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-6">
            <div className="flex items-center gap-3">
              <span className="w-7 h-[1.5px] bg-[#E0A32E]" aria-hidden="true" />
              <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#E0A32E]">
                THE GLOBAL NETWORK
              </span>
            </div>

            <h2 className="font-serif text-4xl sm:text-5xl font-medium leading-[1.08] tracking-tight">
              Part of something{' '}
              <em className="italic text-[#E0A32E]">bigger.</em>
            </h2>

            <p className="text-base text-stone-300 leading-relaxed max-w-lg">
              AIESEC is a global, youth-led platform present in more than 100 countries and
              territories. As a local committee, we plug international partners directly into
              Punjab’s communities — and Punjab’s youth into the world. Every exchange is backed by
              a global support network of entities, alumni and partners.
            </p>

            <div className="pt-2">
              <a
                href="https://aiesec.org"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold text-white border border-white/25 hover:border-white rounded-full transition-colors"
              >
                <span>Visit aiesec.org</span>
                <Globe2 className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="aspect-[4/3] w-full overflow-hidden rounded-2xl bg-[#101C33] border border-white/10">
              <SafeImage
                src="/src/assets/images/aiesec_jalandhar_team_1797011965616.jpg"
                alt="AIESEC in Jalandhar leadership and exchange team collaborating"
                fallbackTitle="AIESEC in Jalandhar"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: OUR CURRENT LCP (Warm Cream Band + Immutable LCP Note Card) */}
      <section className="bg-[#FBF3E4] py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start">
          {/* Portrait */}
          <div className="lg:col-span-5">
            <div className="aspect-[4/4.5] w-full overflow-hidden rounded-2xl bg-white border border-stone-200/80 shadow-xs">
              <SafeImage
                src={entityInfo.resolvedLcpPhotoUrl}
                alt={entityInfo.LCP_Name || 'Local Committee President — AIESEC in Jalandhar'}
                variant="portrait"
                fallbackTitle={entityInfo.LCP_Name || 'Local Committee President'}
                fallbackSubtitle="AIESEC in Jalandhar"
                className="w-full h-full object-cover"
              />
            </div>
          </div>

          {/* Bio + Permanent LCP Welcome Quote Card */}
          <div className="lg:col-span-7 space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="w-7 h-[1.5px] bg-[#D99B26]" aria-hidden="true" />
                <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#B88016]">
                  OUR CURRENT LCP
                </span>
              </div>

              <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] leading-[1.08]">
                {entityInfo.LCP_Name || 'Local Committee President'}
              </h2>

              <p className="text-[11px] font-mono uppercase tracking-[0.18em] text-[#B88016]">
                LOCAL COMMITTEE PRESIDENT — AIESEC IN JALANDHAR
              </p>

              {entityInfo.LCP_Introduction && (
                <p className="text-base text-stone-700 leading-relaxed pt-1 max-w-2xl">
                  {entityInfo.LCP_Introduction}
                </p>
              )}
            </div>

            {/* Immutable LCP Note Card */}
            <div className="bg-white rounded-2xl border border-stone-200/80 border-l-4 border-l-[#D99B26] p-7 sm:p-9 space-y-5 shadow-xs">
              <Quote className="w-6 h-6 text-[#D99B26]" aria-hidden="true" />

              <div className="space-y-4 font-serif italic text-lg sm:text-[1.2rem] text-[#0B1528] leading-relaxed">
                {FIXED_LCP_NOTE.paragraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>

              <p className="text-[10px] font-mono uppercase tracking-[0.16em] text-stone-500 pt-2 border-t border-stone-200/70">
                {FIXED_LCP_NOTE.signatureLine}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: OUR PEOPLE GALLERY */}
      <section className="py-16 sm:py-24 max-w-7xl mx-auto px-5 sm:px-8 space-y-12">
        <div className="max-w-2xl space-y-4">
          <div className="flex items-center gap-3">
            <span className="w-7 h-[1.5px] bg-[#037EF3]" aria-hidden="true" />
            <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-[#037EF3]">
              OUR PEOPLE
            </span>
          </div>

          <h2 className="font-serif text-4xl sm:text-5xl font-medium text-[#0B1528] leading-[1.08]">
            The community behind the opportunities.
          </h2>

          <p className="text-base text-stone-600 leading-relaxed">
            Membership, team days, conferences and celebrations — across Jalandhar and Punjab.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {peopleGallery.map((item) => (
            <figure
              key={item.id}
              className="bg-white border border-stone-200/90 rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-stone-100">
                <SafeImage
                  src={item.imageUrl}
                  alt={item.title}
                  fallbackTitle={item.title}
                  fallbackSubtitle={item.category}
                  className="w-full h-full object-cover"
                />
              </div>
              <figcaption className="p-6 space-y-2 flex-1 flex flex-col justify-between">
                <div className="space-y-2">
                  <h3 className="font-serif text-xl font-medium text-[#0B1528]">
                    {item.title}
                  </h3>
                  {item.description && (
                    <p className="text-sm text-stone-600 leading-relaxed">
                      {item.description}
                    </p>
                  )}
                </div>
                {item.attribution && (
                  <p className="text-[10px] font-mono uppercase tracking-[0.14em] text-stone-400 pt-3">
                    {item.attribution}
                  </p>
                )}
              </figcaption>
            </figure>
          ))}
        </div>

        {/* SECTION 5: BOTTOM DARK NAVY CTA CARD */}
        <div className="pt-8">
          <div className="bg-[#0B1528] text-white rounded-2xl px-6 sm:px-12 py-14 sm:py-16 text-center space-y-7">
            <h2 className="font-serif text-3xl sm:text-5xl font-medium leading-[1.12] max-w-2xl mx-auto">
              Ready to create an impact with Jalandhar?
            </h2>
            <div>
              <a
                href="/igv"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/igv');
                }}
                className="inline-flex items-center gap-2.5 px-7 py-3.5 text-sm font-semibold bg-[#037EF3] hover:bg-[#0266C8] text-white rounded-full transition-colors whitespace-nowrap"
              >
                <span>Explore our opportunities</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
