import type { MediaLibraryItem } from '../src/types/cms.ts';

const DRIVE_FILE_ID_REGEX = /^[a-zA-Z0-9_-]{20,64}$/;

const BLOCKED_HOSTS = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '169.254.169.254',
]);

function isPrivateIpOrHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (BLOCKED_HOSTS.has(lower)) return true;
  if (/^10\./.test(lower)) return true;
  if (/^192\.168\./.test(lower)) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(lower)) return true;
  return false;
}

export function isSafeHttpUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    if (isPrivateIpOrHost(parsed.hostname)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

export function extractGoogleDriveFileId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (DRIVE_FILE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    if (!host.includes('google.com') && !host.includes('googleusercontent.com')) {
      return null;
    }

    // /file/d/<ID>/view or /d/<ID>
    const dMatch = url.pathname.match(/\/d\/([a-zA-Z0-9_-]{20,64})/);
    if (dMatch?.[1]) return dMatch[1];

    // ?id=<ID>
    const idParam = url.searchParams.get('id');
    if (idParam && DRIVE_FILE_ID_REGEX.test(idParam)) {
      return idParam;
    }
  } catch {
    return null;
  }

  return null;
}

export function resolveMediaUrl(
  rawInput: string,
  mediaLibraryMap?: Map<string, MediaLibraryItem>
): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  // Support MEDIA_LIBRARY lookup via "media:MED_001" or direct Media_ID
  const lookupKey = trimmed.startsWith('media:')
    ? trimmed.slice('media:'.length).trim()
    : trimmed;
  if (mediaLibraryMap?.has(lookupKey)) {
    const item = mediaLibraryMap.get(lookupKey)!;
    if (item.resolvedUrl) return item.resolvedUrl;
  }

  if (trimmed.startsWith('/src/assets/')) {
    return trimmed;
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `/api/media/drive/${driveId}`;
  }

  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }

  return '';
}

export function resolvePdfBookletUrl(rawInput: string): string {
  const trimmed = rawInput.trim();
  if (!trimmed) return '';

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return `https://drive.google.com/file/d/${driveId}/view`;
  }

  return isSafeHttpUrl(trimmed) ? trimmed : '';
}

export function resolveOfficialApplyUrl(rawInput: string): {
  url: string;
  isValidAiesecUrl: boolean;
} {
  const trimmed = rawInput.trim();
  if (!trimmed || !isSafeHttpUrl(trimmed)) {
    return { url: '', isValidAiesecUrl: false };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    const isAiesec = host === 'aiesec.org' || host.endsWith('.aiesec.org');
    return {
      url: parsed.toString(),
      isValidAiesecUrl: isAiesec,
    };
  } catch {
    return { url: '', isValidAiesecUrl: false };
  }
}

export function resolveVideoTestimonialUrls(rawInput: string): {
  embedUrl: string | null;
  externalUrl: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { embedUrl: null, externalUrl: '' };
  }

  const driveId = extractGoogleDriveFileId(trimmed);
  if (driveId) {
    return {
      embedUrl: `https://drive.google.com/file/d/${driveId}/preview`,
      externalUrl: `https://drive.google.com/file/d/${driveId}/view`,
    };
  }

  if (!isSafeHttpUrl(trimmed)) {
    return { embedUrl: null, externalUrl: '' };
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    // YouTube watch or youtu.be links -> embed URL
    if (host.includes('youtube.com')) {
      const v = parsed.searchParams.get('v');
      if (v) {
        return {
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v)}`,
          externalUrl: trimmed,
        };
      }
      if (parsed.pathname.startsWith('/embed/')) {
        return { embedUrl: trimmed, externalUrl: trimmed };
      }
    }

    if (host === 'youtu.be') {
      const videoId = parsed.pathname.replace(/^\//, '');
      if (videoId) {
        return {
          embedUrl: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}`,
          externalUrl: trimmed,
        };
      }
    }

    if (host.includes('vimeo.com')) {
      const vimeoId = parsed.pathname.match(/\/(\d+)/)?.[1];
      if (vimeoId) {
        return {
          embedUrl: `https://player.vimeo.com/video/${vimeoId}`,
          externalUrl: trimmed,
        };
      }
    }

    // Direct MP4/WebM video file
    if (/\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname)) {
      return { embedUrl: trimmed, externalUrl: trimmed };
    }

    return { embedUrl: null, externalUrl: trimmed };
  } catch {
    return { embedUrl: null, externalUrl: '' };
  }
}

export function extractGoogleDriveFolderId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  try {
    const url = new URL(trimmed);
    const host = url.hostname.toLowerCase();
    if (!host.includes('google.com')) return null;

    const foldersMatch = url.pathname.match(/\/folders\/([a-zA-Z0-9_-]{20,64})/);
    if (foldersMatch?.[1]) return foldersMatch[1];

    if (url.pathname.includes('folderview')) {
      const idParam = url.searchParams.get('id');
      if (idParam && DRIVE_FILE_ID_REGEX.test(idParam)) return idParam;
    }
  } catch {
    return null;
  }

  return null;
}

export function parseAccommodationPhotos(
  rawInput: string,
  mediaLibraryMap?: Map<string, MediaLibraryItem>
): {
  folderId: string | null;
  photos: Array<{ id: string; url: string; caption: string }>;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { folderId: null, photos: [] };
  }

  const tokens = trimmed
    .split(/[\n,|]+/)
    .map((t) => t.trim())
    .filter(Boolean);

  let folderId: string | null = null;
  const photos: Array<{ id: string; url: string; caption: string }> = [];

  tokens.forEach((token, idx) => {
    const maybeFolder = extractGoogleDriveFolderId(token);
    if (maybeFolder) {
      if (!folderId) folderId = maybeFolder;
      return;
    }

    const resolved = resolveMediaUrl(token, mediaLibraryMap);
    if (resolved) {
      photos.push({
        id: `acc-${idx + 1}`,
        url: resolved,
        caption: `Accommodation photo ${photos.length + 1}`,
      });
    }
  });

  return { folderId, photos };
}

export async function fetchDriveFolderImages(
  folderId: string,
  accessToken?: string | null
): Promise<Array<{ id: string; url: string; caption: string }>> {
  if (!DRIVE_FILE_ID_REGEX.test(folderId)) {
    throw new Error('Invalid Google Drive folder ID.');
  }

  // Try authenticated Drive API v3 first when an access token is available
  if (accessToken) {
    try {
      const query = encodeURIComponent(
        `'${folderId}' in parents and mimeType contains 'image/' and trashed = false`
      );
      const apiRes = await fetch(
        `https://www.googleapis.com/drive/v3/files?q=${query}&fields=files(id,name,mimeType)&orderBy=name&pageSize=40`,
        {
          headers: { Authorization: `Bearer ${accessToken}` },
        }
      );
      if (apiRes.ok) {
        const json = (await apiRes.json()) as {
          files?: Array<{ id?: string; name?: string }>;
        };
        const files = json.files ?? [];
        if (files.length > 0) {
          return files
            .filter((f) => f.id && DRIVE_FILE_ID_REGEX.test(f.id))
            .map((f, idx) => ({
              id: f.id!,
              url: `/api/media/drive/${encodeURIComponent(f.id!)}`,
              caption: f.name || `Accommodation photo ${idx + 1}`,
            }));
        }
      }
    } catch {
      // Fall through to public embedded folder view
    }
  }

  // Fallback for "Anyone with the link can view" Drive folders
  const embedRes = await fetch(
    `https://drive.google.com/embeddedfolderview?id=${encodeURIComponent(folderId)}#grid`,
    {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AIESEC-Jalandhar-CMS/1.0)',
      },
      redirect: 'follow',
    }
  );

  if (!embedRes.ok) {
    throw new Error('Drive folder is not publicly accessible.');
  }

  const html = await embedRes.text();
  if (html.includes('accounts.google.com/ServiceLogin') || html.includes('Sign in - Google Accounts')) {
    throw new Error('This Google Drive folder is private. Share it as "Anyone with the link can view".');
  }

  const items: Array<{ id: string; url: string; caption: string }> = [];
  const seen = new Set<string>();
  const entryRegex = /id="entry-([a-zA-Z0-9_-]{20,64})"[\s\S]*?<div class="flip-entry-title">([^<]*)<\/div>/g;

  let match: RegExpExecArray | null;
  while ((match = entryRegex.exec(html)) !== null && items.length < 30) {
    const fileId = match[1];
    const title = match[2]?.trim() || `Accommodation photo ${items.length + 1}`;
    // Skip non-image documents like PDFs if clearly labelled
    if (/\.(pdf|docx?|xlsx?|pptx?|txt|zip)$/i.test(title)) continue;
    if (!seen.has(fileId)) {
      seen.add(fileId);
      items.push({
        id: fileId,
        url: `/api/media/drive/${encodeURIComponent(fileId)}`,
        caption: title,
      });
    }
  }

  // Simpler ID fallback if Drive HTML structure varies
  if (items.length === 0) {
    const simpleRegex = /id="entry-([a-zA-Z0-9_-]{20,64})"/g;
    while ((match = simpleRegex.exec(html)) !== null && items.length < 30) {
      const fileId = match[1];
      if (!seen.has(fileId)) {
        seen.add(fileId);
        items.push({
          id: fileId,
          url: `/api/media/drive/${encodeURIComponent(fileId)}`,
          caption: `Accommodation photo ${items.length + 1}`,
        });
      }
    }
  }

  return items;
}

