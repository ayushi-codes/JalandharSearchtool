import { getGoogleAccessToken, getServiceAccountConfig } from '../../../server/googleAuth.ts';

interface VercelReq {
  query?: { fileId?: string | string[] };
}

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
  send: (body: Buffer) => void;
}

const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{20,64}$/;

function isRenderableImage(mime: string, buf: Buffer): boolean {
  const lower = mime.toLowerCase();
  if (
    lower.startsWith('image/jpeg') ||
    lower.startsWith('image/jpg') ||
    lower.startsWith('image/png') ||
    lower.startsWith('image/webp') ||
    lower.startsWith('image/gif') ||
    lower.startsWith('image/avif') ||
    lower.startsWith('image/svg+xml')
  ) {
    return true;
  }
  if (lower === 'application/octet-stream' && buf.length >= 12) {
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
    if (
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true;
    }
  }
  return false;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  const raw = req.query?.fileId;
  const fileId = String(Array.isArray(raw) ? raw[0] : raw || '').trim();
  if (!DRIVE_ID_REGEX.test(fileId)) {
    res.status(400).json({ error: 'Invalid Google Drive file ID.' });
    return;
  }

  const config = getServiceAccountConfig();
  try {
    const upstream = config.configured
      ? await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
          {
            headers: { Authorization: `Bearer ${await getGoogleAccessToken()}` },
          }
        )
      : await fetch(
          `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
          {
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; AIESEC-Jalandhar-CMS/1.0)',
            },
          }
        );

    if (upstream.ok) {
      const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
      const buffer = Buffer.from(await upstream.arrayBuffer());
      if (isRenderableImage(contentType, buffer)) {
        res.setHeader('Content-Type', contentType);
        res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
        res.status(200).send(buffer);
        return;
      }
    }

    const thumbHeaders: Record<string, string> = {
      'User-Agent': 'Mozilla/5.0 (compatible; AIESEC-Jalandhar-CMS/1.0)',
    };
    if (config.configured) {
      thumbHeaders.Authorization = `Bearer ${await getGoogleAccessToken()}`;
    }

    const thumbRes = await fetch(
      `https://drive.google.com/thumbnail?id=${encodeURIComponent(fileId)}&sz=w1600`,
      {
        redirect: 'follow',
        headers: thumbHeaders,
      }
    );

    if (!thumbRes.ok) {
      res.status(thumbRes.status === 404 ? 404 : 502).json({
        error: 'Drive image is unavailable or not shared as "Anyone with the link → Viewer".',
      });
      return;
    }

    const thumbType = (thumbRes.headers.get('content-type') || '').toLowerCase();
    if (!thumbType.startsWith('image/')) {
      res.status(404).json({
        error: 'Drive file is private or not an image. Share it as "Anyone with the link → Viewer".',
      });
      return;
    }

    const thumbBuffer = Buffer.from(await thumbRes.arrayBuffer());
    res.setHeader('Content-Type', thumbType);
    res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
    res.status(200).send(thumbBuffer);
  } catch (error) {
    console.error('[api/media/drive] Proxy error:', error);
    res.status(502).json({ error: 'Failed to load Drive asset.' });
  }
}
