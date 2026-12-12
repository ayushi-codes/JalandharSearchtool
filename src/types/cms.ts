export type ExchangeProduct = 'iGV' | 'iGTa' | 'iGTe';

export type OpportunityStatus = 'Open' | 'Closed' | 'Upcoming' | 'Draft';

export type JalandharCategory =
  | 'Punjab'
  | 'Jalandhar'
  | 'Culture'
  | 'Education'
  | 'Community';

export interface LeadershipVP {
  VP_ID: string;
  VP_Name: string;
  Position: string;
  Product: ExchangeProduct | string;
  Photograph_URL: string;
  resolvedPhotoUrl: string;
  Introduction: string;
  Display_Order: number;
  Active: boolean;
  VP_Email?: string;
  VP_WhatsApp?: string;
  resolvedWhatsAppUrl?: string;
}

export interface AccommodationPhotoItem {
  id: string;
  url: string;
  caption: string;
}

export interface Opportunity {
  Opportunity_ID: string;
  Product: ExchangeProduct;
  Opportunity_Name: string;
  Country: string;
  City: string;
  Opportunity_Provider: string;
  Duration: string;
  Start_Date: string;
  End_Date: string;
  Application_Deadline: string;
  Project_Fee: string;
  Currency: string;
  Short_Description: string;
  Full_Description: string;
  Job_Description: string;
  SDGs: string[];
  Accommodation: string;
  Accommodation_Photos_URL: string;
  resolvedAccommodationFolderId: string | null;
  resolvedAccommodationPhotos: AccommodationPhotoItem[];
  Other_Logistics: string;
  Project_Booklet_URL: string;
  resolvedBookletUrl: string;
  Apply_URL: string;
  resolvedApplyUrl: string;
  Cover_Image_URL: string;
  resolvedCoverImageUrl: string;
  Status: OpportunityStatus;
  Featured: boolean;
  Display_Order: number;
  isSample?: boolean;
}

export interface EPExperience {
  EP_ID: string;
  EP_Name: string;
  Home_Country: string;
  Host_Country: string;
  Project_Name: string;
  Product: ExchangeProduct | string;
  EP_Photograph_URL: string;
  resolvedPhotoUrl: string;
  Testimonial_Video_URL: string;
  resolvedVideoEmbedUrl: string | null;
  resolvedVideoExternalUrl: string;
  Short_Description: string;
  Display_Order: number;
  Featured: boolean;
  Active: boolean;
  isSample?: boolean;
}

export interface EntityInformation {
  Entity_Name: string;
  Entity_Introduction: string;
  Vision: string;
  Mission: string;
  Membership_Count: string;
  LCP_Name: string;
  LCP_Photograph_URL: string;
  resolvedLcpPhotoUrl: string;
  LCP_Introduction: string;
}

export interface JalandharStoryItem {
  Image_ID: string;
  Image_Title: string;
  Image_URL: string;
  resolvedImageUrl: string;
  Image_Category: JalandharCategory | string;
  Image_Description: string;
  Source_Name: string;
  Source_URL: string;
  Attribution: string;
  Display_Order: number;
  Active: boolean;
}

export interface HomepageSetting {
  Setting_ID: string;
  Setting_Name: string;
  Setting_Value: string;
  Media_URL: string;
  resolvedMediaUrl: string;
  Active: boolean;
}

export interface MediaLibraryItem {
  Media_ID: string;
  Media_Name: string;
  Media_Category: string;
  Google_Drive_File_ID: string;
  Google_Drive_URL: string;
  External_Image_URL: string;
  resolvedUrl: string;
  Source_Name: string;
  Source_URL: string;
  Attribution: string;
  Alt_Text: string;
  Active: boolean;
  Display_Order: number;
}

export interface ValidationWarning {
  tab: string;
  rowId: string;
  field: string;
  message: string;
}

export interface SyncMetadata {
  mode: 'google_sheets' | 'development_sample';
  connectionType?: 'service_account' | 'public_sheet' | 'sample';
  configured: boolean;
  spreadsheetId: string | null;
  spreadsheetUrl?: string | null;
  spreadsheetTitle: string;
  lastSyncedAt: string;
  syncDurationMs: number;
  cacheTtlSeconds: number;
  nextScheduledSyncAt: string;
  lastError: string | null;
  validationWarnings: ValidationWarning[];
}

export interface WebsiteContentPayload {
  leadership: LeadershipVP[];
  opportunities: Opportunity[];
  epExperiences: EPExperience[];
  entityInfo: EntityInformation;
  jalandharStories: JalandharStoryItem[];
  homepageSettings: Record<string, HomepageSetting>;
  mediaLibrary: MediaLibraryItem[];
  sync: SyncMetadata;
}
