import { fetchDriveFolderImages } from '../../../server/driveUtils.ts';
import { getGoogleAccessToken, getServiceAccountConfig } from '../../../server/googleAuth.ts';

interface VercelReq {
  query?: { folderId?: string | string[] };
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{20,64}$/;

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const raw = req.query?.folderId;
  const folderId = String(Array.isArray(raw) ? raw[0] : raw || '').trim();
  if (!DRIVE_ID_REGEX.test(folderId)) {
    res.status(400).json({ error: 'Invalid Google Drive folder ID.' });
    return;
  }

  try {
    const config = getServiceAccountConfig();
    const serviceToken = config.configured ? await getGoogleAccessToken() : null;
    const images = await fetchDriveFolderImages(folderId, serviceToken);
    res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
    res.status(200).json({ images });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unable to load photos from Google Drive folder.';
    res.status(400).json({ error: message, images: [] });
  }
}
