import React from 'react';
import { ArrowUpRight, Calendar, CheckCircle2, Clock, FileText, MapPin } from 'lucide-react';
import { SafeImage } from './SafeImage.tsx';
import type { Opportunity } from '../types/cms.ts';

interface OpportunityCardProps {
  opportunity: Opportunity;
  onOpenDetail: (opportunityId: string) => void;
}

export const OpportunityCard: React.FC<OpportunityCardProps> = ({
  opportunity,
  onOpenDetail,
}) => {
  const hasBooklet = Boolean(opportunity.resolvedBookletUrl);
  const hasApply = Boolean(opportunity.resolvedApplyUrl);
  const isClosed = opportunity.Status === 'Closed';

  const formattedFee =
    opportunity.Project_Fee && Number(opportunity.Project_Fee) > 0
      ? `${opportunity.Currency || 'USD'} ${opportunity.Project_Fee}`
      : opportunity.Project_Fee === '0'
      ? 'No Project Fee'
      : 'Fee on Booklet';

  return (
    <article className="group bg-white border border-stone-200/90 rounded-lg overflow-hidden transition-shadow duration-200 hover:shadow-md">
      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Visual Preview Column */}
        <button
          type="button"
          onClick={() => onOpenDetail(opportunity.Opportunity_ID)}
          className="lg:col-span-4 relative aspect-[4/3] lg:aspect-auto lg:min-h-[260px] overflow-hidden bg-stone-100 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#037EF3]"
        >
          <SafeImage
            src={opportunity.resolvedCoverImageUrl}
            alt={opportunity.Opportunity_Name}
            fallbackTitle={opportunity.Opportunity_Name}
            fallbackSubtitle={`${opportunity.City}, ${opportunity.Country}`}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        {/* Content Column */}
        <div className="lg:col-span-8 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            {/* Unboxed Clean Metadata Header */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <div className="flex flex-wrap items-center gap-2 font-medium">
                <span className="text-[#037EF3] font-semibold">{opportunity.Product}</span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1 text-stone-700">
                  <MapPin className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  {opportunity.City}, {opportunity.Country}
                </span>
                <span aria-hidden="true">·</span>
                <span>{opportunity.Opportunity_Provider}</span>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  isClosed ? 'text-stone-500' : 'text-[#0B1528]'
                }`}
              >
                <CheckCircle2
                  className={`w-3.5 h-3.5 ${isClosed ? 'text-stone-400' : 'text-[#037EF3]'}`}
                  aria-hidden="true"
                />
                {opportunity.Status}
                {opportunity.isSample ? ' · Sample Preview' : ''}
              </span>
            </div>

            {/* Title & Description */}
            <div>
              <h3 className="font-serif text-2xl font-semibold text-[#0B1528] tracking-tight group-hover:text-[#037EF3] transition-colors">
                <a
                  href={`/opportunities/${encodeURIComponent(opportunity.Opportunity_ID)}`}
                  onClick={(e) => {
                    e.preventDefault();
                    onOpenDetail(opportunity.Opportunity_ID);
                  }}
                  className="focus-visible:outline-none focus-visible:underline"
                >
                  {opportunity.Opportunity_Name}
                </a>
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] text-stone-600 leading-relaxed line-clamp-2">
                {opportunity.Short_Description || opportunity.Full_Description}
              </p>
            </div>

            {/* Structured Logistics Strip */}
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-stone-200/80 text-sm">
              <div>
                <dt className="text-xs text-stone-500 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  Duration
                </dt>
                <dd className="mt-0.5 font-medium text-[#18181B] font-mono text-xs sm:text-sm tabular-nums">
                  {opportunity.Duration || 'Flexible'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-stone-400" aria-hidden="true" />
                  Dates
                </dt>
                <dd className="mt-0.5 font-medium text-[#18181B] font-mono text-xs tabular-nums">
                  {opportunity.Start_Date && opportunity.End_Date
                    ? `${opportunity.Start_Date} → ${opportunity.End_Date}`
                    : opportunity.Start_Date || 'Rolling'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Application Deadline</dt>
                <dd className="mt-0.5 font-medium text-[#18181B] font-mono text-xs sm:text-sm tabular-nums">
                  {opportunity.Application_Deadline || 'Open'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-stone-500">Project Fee</dt>
                <dd className="mt-0.5 font-semibold text-[#0B1528] font-mono text-xs sm:text-sm tabular-nums">
                  {formattedFee}
                </dd>
              </div>
            </dl>
          </div>

          {/* Opportunity Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={() => onOpenDetail(opportunity.Opportunity_ID)}
              className="text-sm font-semibold text-[#0B1528] hover:text-[#037EF3] transition-colors whitespace-nowrap"
            >
              Read full details →
            </button>

            <div className="flex flex-wrap items-center gap-3">
              {hasBooklet ? (
                <a
                  href={opportunity.resolvedBookletUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-[#0B1528] bg-stone-100 hover:bg-stone-200/80 rounded-md transition-colors whitespace-nowrap"
                >
                  <FileText className="w-4 h-4 text-stone-600" aria-hidden="true" />
                  Project Booklet
                </a>
              ) : (
                <span
                  aria-disabled="true"
                  title="Project booklet link not yet added in Google Sheets"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-medium text-stone-400 bg-stone-100/70 rounded-md cursor-not-allowed whitespace-nowrap"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  Booklet Unavailable
                </span>
              )}

              {hasApply && !isClosed ? (
                <a
                  href={opportunity.resolvedApplyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-[#037EF3] text-white hover:bg-[#0266C8] rounded-md transition-colors whitespace-nowrap"
                >
                  Apply Now
                  <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  title={
                    isClosed
                      ? 'This opportunity is closed'
                      : 'Official AIESEC.org application URL configured in Google Sheets'
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold bg-stone-200 text-stone-500 rounded-md cursor-not-allowed whitespace-nowrap"
                >
                  {isClosed ? 'Closed' : 'Apply via AIESEC.org'}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
};
