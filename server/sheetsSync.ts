import { getGoogleAccessToken, getServiceAccountConfig } from './googleAuth.ts';
import {
  isSafeHttpUrl,
  parseAccommodationPhotos,
  resolveMediaUrl,
  resolveOfficialApplyUrl,
  resolvePdfBookletUrl,
  resolveVideoTestimonialUrls,
} from './driveUtils.ts';
import { normalizeLeadershipProduct } from '../src/config/entityConfig.ts';
import { loadConnectedSheetConfig } from './sheetConfigStore.ts';
import { buildDevelopmentSamplePayload } from './sampleData.ts';
import type {
  EntityInformation,
  EPExperience,
  ExchangeProduct,
  HomepageSetting,
  JalandharStoryItem,
  LeadershipVP,
  MediaLibraryItem,
  Opportunity,
  OpportunityStatus,
  ValidationWarning,
  WebsiteContentPayload,
} from '../src/types/cms.ts';

const CACHE_TTL_MS = 8_000;
const POLL_INTERVAL_MS = 20_000;

let cachedPayload: WebsiteContentPayload | null = null;
let lastFetchedTimestamp = 0;
let inflightPromise: Promise<WebsiteContentPayload> | null = null;
let pollerStarted = false;

function normalizeKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s-]+/g, '_');
}

function parseBoolean(val: unknown, defaultVal = true): boolean {
  if (val === undefined || val === null || val === '') return defaultVal;
  const s = String(val).trim().toLowerCase();
  if (['false', 'no', '0', 'n', 'inactive'].includes(s)) return false;
  if (['true', 'yes', '1', 'y', 'active'].includes(s)) return true;
  return defaultVal;
}

function parseOrder(val: unknown, fallback = 999): number {
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function parseCsv(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  const normalized = csvText.replace(/^\uFEFF/, '');
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (inQuotes) {
      if (ch === '"') {
        if (normalized[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (normalized[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function parseRows(values: string[][] | undefined): Record<string, string>[] {
  if (!values || values.length < 2) return [];
  const headers = values[0].map((h) => normalizeKey(String(h || '')));
  const rows: Record<string, string>[] = [];

  for (let i = 1; i < values.length; i++) {
    const rawRow = values[i];
    if (!rawRow || rawRow.every((cell) => !String(cell ?? '').trim())) continue;
    const obj: Record<string, string> = {};
    headers.forEach((header, idx) => {
      if (header) {
        obj[header] = String(rawRow[idx] ?? '').trim();
      }
    });
    rows.push(obj);
  }
  return rows;
}

function normalizeProduct(raw: string): ExchangeProduct {
  const cleaned = raw.trim().toLowerCase();
  if (
    cleaned === 'igta' ||
    cleaned.includes('igta') ||
    cleaned.includes('academia') ||
    cleaned.includes('teacher')
  ) {
    return 'iGTa';
  }
  if (
    cleaned === 'igte' ||
    cleaned.includes('igte') ||
    cleaned.includes('experience') ||
    cleaned.includes('intern')
  ) {
    return 'iGTe';
  }
  return 'iGV';
}

function normalizeStatus(raw: string): OpportunityStatus {
  const cleaned = raw.trim().toLowerCase();
  if (cleaned === 'closed' || cleaned === 'inactive' || cleaned === 'archived') return 'Closed';
  if (cleaned === 'upcoming' || cleaned === 'soon') return 'Upcoming';
  if (cleaned === 'draft') return 'Draft';
  return 'Open';
}

function parseSdgs(raw: string): string[] {
  if (!raw.trim()) return [];
  return raw
    .split(/[,;|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function resolveWhatsAppUrl(raw: string, vpName: string, product: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Allow direct wa.me or api.whatsapp.com URLs pasted into the Sheet
  if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//i.test(trimmed)) {
    return trimmed;
  }

  // Extract digits from phone number (e.g. "+91 98765 43210" or "9876543210")
  let digits = trimmed.replace(/\D/g, '');
  if (digits.length === 10) {
    // Default to India country code for 10-digit local numbers
    digits = `91${digits}`;
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = `91${digits.slice(1)}`;
  }

  if (digits.length < 10 || digits.length > 15) return '';

  const greeting = `Hi ${vpName || 'there'}, I'd like to connect regarding ${product || 'exchange opportunities'} at AIESEC in Jalandhar.`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`;
}

async function fetchPublicSheetTabCsv(spreadsheetId: string, tabName: string): Promise<string[][]> {
  const url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(
    spreadsheetId
  )}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tabName)}`;

  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (compatible; AIESEC-Jalandhar-CMS/1.0)',
    },
    redirect: 'follow',
  });

  const text = await res.text();
  const contentType = (res.headers.get('content-type') || '').toLowerCase();

  if (
    contentType.includes('text/html') ||
    text.trimStart().startsWith('<!DOCTYPE') ||
    text.trimStart().startsWith('<html')
  ) {
    throw new Error(
      'Your Google Sheet is currently Restricted. In Google Sheets, click Share (top-right) → under General access select "Anyone with the link" (Viewer) → Done, then click Sync Now.'
    );
  }

  if (!res.ok) {
    throw new Error(`Unable to read tab "${tabName}" from Google Sheets (${res.status}).`);
  }

  return parseCsv(text);
}

function buildPayloadFromRawTables(params: {
  rawLeadership: Record<string, string>[];
  rawOpportunities: Record<string, string>[];
  rawEpExperiences: Record<string, string>[];
  rawEntityInfo: Record<string, string>[];
  rawJalandhar: Record<string, string>[];
  rawHomepage: Record<string, string>[];
  rawMedia: Record<string, string>[];
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  connectionType: 'service_account' | 'public_sheet';
  startedAt: number;
}): WebsiteContentPayload {
  const {
    rawLeadership,
    rawOpportunities,
    rawEpExperiences,
    rawEntityInfo,
    rawJalandhar,
    rawHomepage,
    rawMedia,
    spreadsheetId,
    spreadsheetUrl,
    spreadsheetTitle,
    connectionType,
    startedAt,
  } = params;

  const warnings: ValidationWarning[] = [];

  // 1. MEDIA_LIBRARY first so other tabs can reference Media_ID
  const mediaLibrary: MediaLibraryItem[] = rawMedia
    .map((r, idx) => {
      const driveRaw = r.google_drive_file_id || r.google_drive_url || '';
      const externalRaw = r.external_image_url || '';
      const resolvedUrl = resolveMediaUrl(driveRaw) || resolveMediaUrl(externalRaw);

      if (r.external_image_url && !r.attribution && !r.source_name) {
        warnings.push({
          tab: 'MEDIA_LIBRARY',
          rowId: r.media_id || `row_${idx + 2}`,
          field: 'Attribution',
          message: 'External image is missing Source_Name or Attribution.',
        });
      }

      return {
        Media_ID: r.media_id || `MED_${idx + 1}`,
        Media_Name: r.media_name || '',
        Media_Category: r.media_category || '',
        Google_Drive_File_ID: r.google_drive_file_id || '',
        Google_Drive_URL: r.google_drive_url || '',
        External_Image_URL: r.external_image_url || '',
        resolvedUrl,
        Source_Name: r.source_name || '',
        Source_URL: isSafeHttpUrl(r.source_url || '') ? r.source_url : '',
        Attribution: r.attribution || '',
        Alt_Text: r.alt_text || r.media_name || '',
        Active: parseBoolean(r.active, true),
        Display_Order: parseOrder(r.display_order, idx + 1),
      };
    })
    .filter((m) => m.Active)
    .sort((a, b) => a.Display_Order - b.Display_Order);

  const mediaMap = new Map<string, MediaLibraryItem>(
    mediaLibrary.map((item) => [item.Media_ID, item])
  );

  // 2. LEADERSHIP
  const leadership: LeadershipVP[] = rawLeadership
    .map((r, idx) => {
      const vpName = r.vp_name || '';
      const product = r.product ? normalizeLeadershipProduct(r.product) : 'iGV';
      const whatsappRaw =
        r.vp_whatsapp ||
        r.vp_whatsappnumber ||
        r.whatsapp_number ||
        r.whatsappnumber ||
        r.whatsapp ||
        r.vp_phonenumber ||
        r.vp_phone_number ||
        r.vp_phone ||
        r.phonenumber ||
        r.phone_number ||
        r.phone ||
        r.vp_contact ||
        r.contact_number ||
        r.mobile ||
        '';
      return {
        VP_ID: r.vp_id || `VP_${idx + 1}`,
        VP_Name: vpName,
        Position: r.position || '',
        Product: product,
        Photograph_URL: r.photograph_url || '',
        resolvedPhotoUrl: resolveMediaUrl(r.photograph_url || '', mediaMap),
        Introduction: r.introduction || '',
        Display_Order: parseOrder(r.display_order, idx + 1),
        Active: parseBoolean(r.active, true),
        VP_Email: r.vp_email || r.email || '',
        VP_WhatsApp: whatsappRaw,
        resolvedWhatsAppUrl: resolveWhatsAppUrl(whatsappRaw, vpName, product),
      };
    })
    .filter((vp) => vp.Active && vp.VP_Name)
    .sort((a, b) => a.Display_Order - b.Display_Order);

  // 3. OPPORTUNITIES
  const opportunities: Opportunity[] = rawOpportunities
    .map((r, idx) => {
      const id = r.opportunity_id || `OPP_${idx + 1}`;
      const bookletUrl = resolvePdfBookletUrl(r.project_booklet_url || '');
      const applyCheck = resolveOfficialApplyUrl(r.apply_url || '');
      const accRaw = r.accommodation_photos_url || r.accommodation_gallery_url || '';
      const accParsed = parseAccommodationPhotos(accRaw, mediaMap);

      if (r.apply_url && !applyCheck.isValidAiesecUrl) {
        warnings.push({
          tab: 'OPPORTUNITIES',
          rowId: id,
          field: 'Apply_URL',
          message: 'Apply_URL should point to an official aiesec.org opportunity link.',
        });
      }
      if (r.project_booklet_url && !bookletUrl) {
        warnings.push({
          tab: 'OPPORTUNITIES',
          rowId: id,
          field: 'Project_Booklet_URL',
          message: 'Invalid Project_Booklet_URL format.',
        });
      }

      const rawName = r.opportunity_name || '';
      const isSample =
        id.toUpperCase().includes('SAMPLE') || rawName.toUpperCase().includes('[SAMPLE]');

      return {
        Opportunity_ID: id,
        Product: normalizeProduct(r.product || 'iGV'),
        Opportunity_Name: rawName,
        Country: r.country || 'India',
        City: r.city || 'Jalandhar',
        Opportunity_Provider: r.opportunity_provider || 'AIESEC in Jalandhar',
        Duration: r.duration || '',
        Start_Date: r.start_date || '',
        End_Date: r.end_date || '',
        Application_Deadline: r.application_deadline || '',
        Project_Fee: r.project_fee || '',
        Currency: r.currency || 'USD',
        Short_Description: r.short_description || '',
        Full_Description: r.full_description || r.short_description || '',
        Job_Description: r.job_description || '',
        SDGs: parseSdgs(r.sdgs || ''),
        Accommodation: r.accommodation || '',
        Accommodation_Photos_URL: accRaw,
        resolvedAccommodationFolderId: accParsed.folderId,
        resolvedAccommodationPhotos: accParsed.photos,
        Other_Logistics: r.other_logistics || '',
        Project_Booklet_URL: r.project_booklet_url || '',
        resolvedBookletUrl: bookletUrl,
        Apply_URL: r.apply_url || '',
        resolvedApplyUrl: applyCheck.isValidAiesecUrl ? applyCheck.url : '',
        Cover_Image_URL: r.cover_image_url || '',
        resolvedCoverImageUrl: resolveMediaUrl(r.cover_image_url || '', mediaMap),
        Status: normalizeStatus(r.status || 'Open'),
        Featured: parseBoolean(r.featured, false),
        Display_Order: parseOrder(r.display_order, idx + 1),
        isSample,
      };
    })
    .filter((o) => o.Opportunity_Name && o.Status !== 'Draft')
    .sort((a, b) => a.Display_Order - b.Display_Order);

  // 4. EP_EXPERIENCES
  const epExperiences: EPExperience[] = rawEpExperiences
    .map((r, idx) => {
      const videoResolved = resolveVideoTestimonialUrls(r.testimonial_video_url || '');
      const id = r.ep_id || `EP_${idx + 1}`;
      const epName = r.ep_name || '';
      return {
        EP_ID: id,
        EP_Name: epName,
        Home_Country: r.home_country || '',
        Host_Country: r.host_country || 'India',
        Project_Name: r.project_name || '',
        Product: r.product ? normalizeProduct(r.product) : 'iGV',
        EP_Photograph_URL: r.ep_photograph_url || '',
        resolvedPhotoUrl: resolveMediaUrl(r.ep_photograph_url || '', mediaMap),
        Testimonial_Video_URL: r.testimonial_video_url || '',
        resolvedVideoEmbedUrl: videoResolved.embedUrl,
        resolvedVideoExternalUrl: videoResolved.externalUrl,
        Short_Description: r.short_description || '',
        Display_Order: parseOrder(r.display_order, idx + 1),
        Featured: parseBoolean(r.featured, false),
        Active: parseBoolean(r.active, true),
        isSample: id.toUpperCase().includes('SAMPLE') || epName.toUpperCase().includes('[SAMPLE]'),
      };
    })
    .filter((ep) => ep.Active && ep.EP_Name)
    .sort((a, b) => a.Display_Order - b.Display_Order);

  // 5. ENTITY_INFORMATION
  const entityRow = rawEntityInfo[0] ?? {};
  const entityInfo: EntityInformation = {
    Entity_Name: entityRow.entity_name || 'AIESEC in Jalandhar',
    Entity_Introduction: entityRow.entity_introduction || '',
    Vision: entityRow.vision || '',
    Mission: entityRow.mission || '',
    Membership_Count: entityRow.membership_count || '',
    LCP_Name: entityRow.lcp_name || '',
    LCP_Photograph_URL: entityRow.lcp_photograph_url || '',
    resolvedLcpPhotoUrl: resolveMediaUrl(entityRow.lcp_photograph_url || '', mediaMap),
    LCP_Introduction: entityRow.lcp_introduction || '',
  };

  // 6. JALANDHAR_AND_PUNJAB
  const jalandharStories: JalandharStoryItem[] = rawJalandhar
    .map((r, idx) => ({
      Image_ID: r.image_id || `JP_${idx + 1}`,
      Image_Title: r.image_title || '',
      Image_URL: r.image_url || '',
      resolvedImageUrl: resolveMediaUrl(r.image_url || '', mediaMap),
      Image_Category: r.image_category || 'Jalandhar',
      Image_Description: r.image_description || '',
      Source_Name: r.source_name || '',
      Source_URL: isSafeHttpUrl(r.source_url || '') ? r.source_url : '',
      Attribution: r.attribution || '',
      Display_Order: parseOrder(r.display_order, idx + 1),
      Active: parseBoolean(r.active, true),
    }))
    .filter((j) => j.Active && (j.Image_Title || j.resolvedImageUrl))
    .sort((a, b) => a.Display_Order - b.Display_Order);

  // 7. HOMEPAGE_SETTINGS
  const homepageSettings: Record<string, HomepageSetting> = {};
  rawHomepage.forEach((r, idx) => {
    const active = parseBoolean(r.active, true);
    if (!active || !r.setting_name) return;
    const key = r.setting_name.trim().toUpperCase();
    homepageSettings[key] = {
      Setting_ID: r.setting_id || `SET_${idx + 1}`,
      Setting_Name: key,
      Setting_Value: r.setting_value || '',
      Media_URL: r.media_url || '',
      resolvedMediaUrl: resolveMediaUrl(r.media_url || '', mediaMap),
      Active: active,
    };
  });

  const now = new Date();
  const nextSync = new Date(now.getTime() + POLL_INTERVAL_MS);

  return {
    leadership,
    opportunities,
    epExperiences,
    entityInfo,
    jalandharStories,
    homepageSettings,
    mediaLibrary,
    sync: {
      mode: 'google_sheets',
      connectionType,
      configured: true,
      spreadsheetId,
      spreadsheetUrl,
      spreadsheetTitle,
      lastSyncedAt: now.toISOString(),
      syncDurationMs: Date.now() - startedAt,
      cacheTtlSeconds: Math.round(CACHE_TTL_MS / 1000),
      nextScheduledSyncAt: nextSync.toISOString(),
      lastError: null,
      validationWarnings: warnings,
    },
  };
}

async function fetchFromGoogleSheets(): Promise<WebsiteContentPayload> {
  const startedAt = Date.now();
  const serviceConfig = getServiceAccountConfig();

  // Path A: Server-Side Service Account configured
  if (serviceConfig.configured) {
    const token = await getGoogleAccessToken();
    const headers = { Authorization: `Bearer ${token}` };

    const metaUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      serviceConfig.spreadsheetId
    )}?fields=properties.title`;

    const ranges = [
      'LEADERSHIP!A1:Z500',
      'OPPORTUNITIES!A1:Z1000',
      'EP_EXPERIENCES!A1:Z500',
      'ENTITY_INFORMATION!A1:Z50',
      'JALANDHAR_AND_PUNJAB!A1:Z500',
      'HOMEPAGE_SETTINGS!A1:Z200',
      'MEDIA_LIBRARY!A1:Z1000',
    ];

    const batchParams = new URLSearchParams();
    for (const r of ranges) {
      batchParams.append('ranges', r);
    }
    const batchUrl = `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(
      serviceConfig.spreadsheetId
    )}/values:batchGet?${batchParams.toString()}`;

    const [metaRes, batchRes] = await Promise.all([
      fetch(metaUrl, { headers }),
      fetch(batchUrl, { headers }),
    ]);

    if (!metaRes.ok) {
      const errText = await metaRes.text();
      throw new Error(`Google Sheets metadata error (${metaRes.status}): ${errText}`);
    }
    if (!batchRes.ok) {
      const errText = await batchRes.text();
      throw new Error(`Google Sheets batchGet error (${batchRes.status}): ${errText}`);
    }

    const metaJson = (await metaRes.json()) as { properties?: { title?: string } };
    const batchJson = (await batchRes.json()) as {
      valueRanges?: Array<{ range?: string; values?: string[][] }>;
    };
    const valueRanges = batchJson.valueRanges ?? [];

    return buildPayloadFromRawTables({
      rawLeadership: parseRows(valueRanges[0]?.values),
      rawOpportunities: parseRows(valueRanges[1]?.values),
      rawEpExperiences: parseRows(valueRanges[2]?.values),
      rawEntityInfo: parseRows(valueRanges[3]?.values),
      rawJalandhar: parseRows(valueRanges[4]?.values),
      rawHomepage: parseRows(valueRanges[5]?.values),
      rawMedia: parseRows(valueRanges[6]?.values),
      spreadsheetId: serviceConfig.spreadsheetId,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${serviceConfig.spreadsheetId}/edit`,
      spreadsheetTitle:
        metaJson.properties?.title || 'AIESEC Jalandhar — Website Content Manager',
      connectionType: 'service_account',
      startedAt,
    });
  }

  // Path B: Publicly shared Google Sheet ("Anyone with the link can view")
  const publicSheet = loadConnectedSheetConfig();
  if (publicSheet) {
    const [
      leadershipValues,
      opportunitiesValues,
      epValues,
      entityValues,
      jalandharValues,
      homepageValues,
      mediaValues,
    ] = await Promise.all([
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'LEADERSHIP'),
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'OPPORTUNITIES'),
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'EP_EXPERIENCES'),
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'ENTITY_INFORMATION'),
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'JALANDHAR_AND_PUNJAB'),
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'HOMEPAGE_SETTINGS'),
      fetchPublicSheetTabCsv(publicSheet.spreadsheetId, 'MEDIA_LIBRARY'),
    ]);

    return buildPayloadFromRawTables({
      rawLeadership: parseRows(leadershipValues),
      rawOpportunities: parseRows(opportunitiesValues),
      rawEpExperiences: parseRows(epValues),
      rawEntityInfo: parseRows(entityValues),
      rawJalandhar: parseRows(jalandharValues),
      rawHomepage: parseRows(homepageValues),
      rawMedia: parseRows(mediaValues),
      spreadsheetId: publicSheet.spreadsheetId,
      spreadsheetUrl: publicSheet.spreadsheetUrl,
      spreadsheetTitle: publicSheet.spreadsheetTitle,
      connectionType: 'public_sheet',
      startedAt,
    });
  }

  // Path C: Labelled Development Sample Mode
  return buildDevelopmentSamplePayload();
}

export async function getWebsiteContent(forceRefresh = false): Promise<WebsiteContentPayload> {
  const now = Date.now();
  if (!forceRefresh && cachedPayload && now - lastFetchedTimestamp < CACHE_TTL_MS) {
    return cachedPayload;
  }

  if (inflightPromise && !forceRefresh) {
    return inflightPromise;
  }

  inflightPromise = (async () => {
    try {
      const payload = await fetchFromGoogleSheets();
      cachedPayload = payload;
      lastFetchedTimestamp = Date.now();
      return payload;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown Google Sheets sync error';
      console.error('[sheetsSync] Sync error:', message);
      if (cachedPayload && cachedPayload.sync.mode === 'google_sheets') {
        return {
          ...cachedPayload,
          sync: {
            ...cachedPayload.sync,
            lastError: message,
          },
        };
      }
      const publicSheet = loadConnectedSheetConfig();
      const fallback = buildDevelopmentSamplePayload(message);
      if (publicSheet) {
        fallback.sync.spreadsheetId = publicSheet.spreadsheetId;
        fallback.sync.spreadsheetUrl = publicSheet.spreadsheetUrl;
        fallback.sync.spreadsheetTitle = publicSheet.spreadsheetTitle;
        fallback.sync.connectionType = 'public_sheet';
      }
      cachedPayload = fallback;
      lastFetchedTimestamp = Date.now();
      return fallback;
    } finally {
      inflightPromise = null;
    }
  })();

  return inflightPromise;
}

export function invalidateSheetsCache(): void {
  cachedPayload = null;
  lastFetchedTimestamp = 0;
}

export function startBackgroundSyncPoller(): void {
  if (pollerStarted) return;
  pollerStarted = true;

  setInterval(() => {
    const serviceConfig = getServiceAccountConfig();
    const publicSheet = loadConnectedSheetConfig();
    if (serviceConfig.configured || publicSheet) {
      void getWebsiteContent(true);
    }
  }, POLL_INTERVAL_MS).unref();
}
