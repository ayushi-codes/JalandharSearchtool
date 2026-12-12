import type { ExchangeProduct } from '../types/cms.ts';

/**
 * Fixed LCP Welcome Note (Immutable Website Configuration)
 * Per governance guidelines, this message remains fixed and never changes
 * when LCP_Name, LCP_Photograph_URL, or LCP_Introduction are updated in Google Sheets.
 */
export const FIXED_LCP_NOTE = {
  heading: 'A Permanent Note to Our Global Partners',
  paragraphs: [
    'When you partner with AIESEC in Jalandhar, you are not simply signing an Exchange Agreement across time zones—you are placing your trust in a local committee that treats every incoming and outgoing Exchange Participant like family.',
    'Punjab is known across the world for its warmth, generosity, and spirited hospitality. Whether an international volunteer arrives in Jalandhar to teach in our community schools or a young graduate steps into an academic or corporate role abroad, our commitment remains constant: disciplined operational standards, heartfelt care, and partnerships built on mutual respect.',
    'Our doors in Jalandhar are always open to Entities seeking honest collaboration, shared growth, and leadership experiences that leave a lasting mark long after the internship ends.',
  ],
  signatureLine: 'With warmth and commitment from Punjab — Local Committee Jalandhar',
};

export const CENTRAL_REQUEST_EMAIL = 'aiesecinjalandhar@aiesec.in';

export interface ProductStaticMetadata {
  code: ExchangeProduct;
  fullName: string;
  shortTagline: string;
  overview: string;
  partnerFocus: string;
  defaultCoverImage: string;
}

export function normalizeLeadershipProduct(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return 'iGV';
  const cleaned = trimmed.toLowerCase();

  const hasTa = cleaned.includes('igta') || cleaned.includes('academia') || cleaned.includes('teacher');
  const hasTe = cleaned.includes('igte') || cleaned.includes('experience') || cleaned.includes('intern');
  if (
    cleaned === 'igta/e' ||
    cleaned === 'igta/igte' ||
    cleaned === 'igte/igta' ||
    cleaned === 'igt' ||
    (hasTa && hasTe)
  ) {
    return 'iGTa/e';
  }
  if (hasTa) return 'iGTa';
  if (hasTe) return 'iGTe';
  if (cleaned === 'igv' || cleaned.includes('igv') || cleaned.includes('volunteer')) return 'iGV';
  return trimmed;
}

export function productMatchesPortfolio(
  vpProduct: string,
  targetProduct: ExchangeProduct
): boolean {
  const cleaned = (vpProduct || '').trim().toLowerCase();
  const target = targetProduct.toLowerCase();
  if (!cleaned) return false;
  if (cleaned === target) return true;

  if (
    (target === 'igta' || target === 'igte') &&
    (cleaned === 'igta/e' ||
      cleaned === 'igta/igte' ||
      cleaned === 'igte/igta' ||
      cleaned === 'igt' ||
      cleaned.includes('igta/e') ||
      (cleaned.includes('igta') && cleaned.includes('igte')))
  ) {
    return true;
  }

  return cleaned
    .split(/[/,&+\s]+/)
    .map((part) => part.trim())
    .includes(target);
}

export const PRODUCT_METADATA: Record<ExchangeProduct, ProductStaticMetadata> = {
  iGV: {
    code: 'iGV',
    fullName: 'Incoming Global Volunteer',
    shortTagline: 'Cross-cultural community projects aligned with the UN Sustainable Development Goals',
    overview:
      'Incoming Global Volunteer welcomes passionate young changemakers from around the world to Punjab for 6 to 8 weeks. Hosted across Jalandhar and neighbouring communities, volunteers work directly with local schools, NGOs, and youth collectives on literacy, environmental stewardship, and community wellbeing.',
    partnerFocus:
      'Ideal for international AIESEC entities seeking supportive arrival logistics, structured host family or hostel arrangements, and deep cultural immersion in North India.',
    defaultCoverImage: '/src/assets/images/igv_impact_punjab_1797011966832.jpg',
  },
  iGTa: {
    code: 'iGTa',
    fullName: 'Incoming Global Talent — Academia',
    shortTagline: 'International teaching & educational fellowships across Punjabi universities and schools',
    overview:
      'Incoming Global Talent — Academia connects qualified international graduates and educators with Jalandhar’s thriving university campuses and progressive secondary institutions. Fellows lead language workshops, curriculum enrichment, and cross-cultural seminars across durations ranging from 8 weeks to 12 months.',
    partnerFocus:
      'Designed for partners whose EPs want structured academic mentorship, competitive stipend-supported placements, and meaningful campus engagement.',
    defaultCoverImage: '/src/assets/images/igta_teaching_jalandhar_1797011967729.jpg',
  },
  iGTe: {
    code: 'iGTe',
    fullName: 'Incoming Global Talent — Experience',
    shortTagline: 'Professional internships in business, technology, and global operations in Punjab',
    overview:
      'Incoming Global Talent — Experience places international young professionals inside fast-growing enterprises, manufacturing exporters, and digital teams across Jalandhar’s industrial and commercial corridors. Participants gain hands-on responsibility in international trade, marketing, operations, and software.',
    partnerFocus:
      'Built for IR partners looking for career-accelerating corporate placements paired with Jalandhar’s renowned hospitality and vibrant young leadership community.',
    defaultCoverImage: '/src/assets/images/jalandhar_university_city_1797011964361.jpg',
  },
};

export const GOOGLE_DRIVE_FOLDER_STRUCTURE = [
  'AIESEC Jalandhar Website/',
  '├── Homepage Images/',
  '├── Punjab and Jalandhar/',
  '├── Leadership and VP Photos/',
  '├── LCP Photos/',
  '├── Opportunity Images/',
  '├── Project Booklets/',
  '├── EP Photographs/',
  '├── EP Testimonial Videos/',
  '└── Membership and Team Photos/',
];

export const GOOGLE_SHEET_TABS = [
  {
    name: 'LEADERSHIP',
    columns: [
      'VP_ID',
      'VP_Name',
      'Position',
      'Product',
      'Photograph_URL',
      'Introduction',
      'Display_Order',
      'Active',
      'VP_Email',
      'VP_WhatsApp',
    ],
  },
  {
    name: 'OPPORTUNITIES',
    columns: [
      'Opportunity_ID',
      'Product',
      'Opportunity_Name',
      'Country',
      'City',
      'Opportunity_Provider',
      'Duration',
      'Start_Date',
      'End_Date',
      'Application_Deadline',
      'Project_Fee',
      'Currency',
      'Short_Description',
      'Full_Description',
      'Job_Description',
      'SDGs',
      'Accommodation',
      'Accommodation_Photos_URL',
      'Other_Logistics',
      'Project_Booklet_URL',
      'Apply_URL',
      'Cover_Image_URL',
      'Status',
      'Featured',
      'Display_Order',
    ],
  },
  {
    name: 'EP_EXPERIENCES',
    columns: [
      'EP_ID',
      'EP_Name',
      'Home_Country',
      'Host_Country',
      'Project_Name',
      'Product',
      'EP_Photograph_URL',
      'Testimonial_Video_URL',
      'Short_Description',
      'Display_Order',
      'Featured',
      'Active',
    ],
  },
  {
    name: 'ENTITY_INFORMATION',
    columns: [
      'Entity_Name',
      'Entity_Introduction',
      'Vision',
      'Mission',
      'Membership_Count',
      'LCP_Name',
      'LCP_Photograph_URL',
      'LCP_Introduction',
    ],
  },
  {
    name: 'JALANDHAR_AND_PUNJAB',
    columns: [
      'Image_ID',
      'Image_Title',
      'Image_URL',
      'Image_Category',
      'Image_Description',
      'Source_Name',
      'Source_URL',
      'Attribution',
      'Display_Order',
      'Active',
    ],
  },
  {
    name: 'HOMEPAGE_SETTINGS',
    columns: [
      'Setting_ID',
      'Setting_Name',
      'Setting_Value',
      'Media_URL',
      'Active',
    ],
  },
  {
    name: 'MEDIA_LIBRARY',
    columns: [
      'Media_ID',
      'Media_Name',
      'Media_Category',
      'Google_Drive_File_ID',
      'Google_Drive_URL',
      'External_Image_URL',
      'Source_Name',
      'Source_URL',
      'Attribution',
      'Alt_Text',
      'Active',
      'Display_Order',
    ],
  },
];
