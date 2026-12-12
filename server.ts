import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { GOOGLE_SHEET_TABS } from './src/config/entityConfig.ts';
import { fetchDriveFolderImages } from './server/driveUtils.ts';
import { getGoogleAccessToken, getServiceAccountConfig } from './server/googleAuth.ts';
import { dispatchPartnerRequestEmail } from './server/mailer.ts';
import {
  getWebsiteContent,
  invalidateSheetsCache,
  startBackgroundSyncPoller,
} from './server/sheetsSync.ts';
import type { ExchangeProduct, SyncMetadata } from './src/types/cms.ts';

function redactPublicSync(sync: SyncMetadata): SyncMetadata {
  return {
    mode: sync.mode,
    configured: sync.configured,
    spreadsheetId: null,
    spreadsheetUrl: null,
    spreadsheetTitle: 'AIESEC in Jalandhar',
    lastSyncedAt: sync.lastSyncedAt,
    syncDurationMs: sync.syncDurationMs,
    cacheTtlSeconds: sync.cacheTtlSeconds,
    nextScheduledSyncAt: sync.nextScheduledSyncAt,
    lastError: null,
    validationWarnings: [],
  };
}

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const DRIVE_ID_REGEX = /^[a-zA-Z0-9_-]{20,64}$/;

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Start background polling if Google Sheets service account is configured
  startBackgroundSyncPoller();

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    const config = getServiceAccountConfig();
    res.json({
      ok: true,
      googleConfigured: config.configured,
      timestamp: new Date().toISOString(),
    });
  });

  // Main CMS content endpoint (redacts Sheet URL/ID & admin diagnostics from public visitors)
  app.get('/api/content', async (_req, res) => {
    const payload = await getWebsiteContent(false);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ...payload,
      sync: redactPublicSync(payload.sync),
    });
  });

  // Public sync status endpoint (redacted)
  app.get('/api/sync/status', async (_req, res) => {
    const payload = await getWebsiteContent(false);
    res.json(redactPublicSync(payload.sync));
  });

  // Google Apps Script onEdit webhook endpoint (requires SYNC_WEBHOOK_SECRET)
  app.post('/api/sync/webhook', async (req, res) => {
    const expectedSecret = process.env.SYNC_WEBHOOK_SECRET?.trim() || '';
    if (!expectedSecret) {
      res.status(403).json({ error: 'Sync webhook is not enabled.' });
      return;
    }

    const headerSecret =
      req.header('x-sync-secret') ||
      (req.header('authorization')?.replace(/^Bearer\s+/i, '') ?? '');
    if (!headerSecret || !safeEqual(headerSecret, expectedSecret)) {
      res.status(401).json({ error: 'Invalid sync webhook secret.' });
      return;
    }

    invalidateSheetsCache();
    const payload = await getWebsiteContent(true);
    res.json({
      ok: true,
      sync: redactPublicSync(payload.sync),
    });
  });

  // Secure Google Drive media proxy (keeps Service Account credentials purely server-side)
  app.get('/api/media/drive/:fileId', async (req, res) => {
    const fileId = String(req.params.fileId || '').trim();
    if (!DRIVE_ID_REGEX.test(fileId)) {
      res.status(400).json({ error: 'Invalid Google Drive file ID.' });
      return;
    }

    const isRenderableImage = (mime: string, buf: Buffer): boolean => {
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
        // Check JPEG, PNG, GIF, WebP magic bytes
        if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
        if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
        if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return true;
        if (buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return true;
      }
      return false;
    };

    const config = getServiceAccountConfig();
    try {
      let upstream: Response;

      if (config.configured) {
        const token = await getGoogleAccessToken();
        upstream = await fetch(
          `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
      } else {
        upstream = await fetch(
          `https://drive.google.com/uc?export=download&id=${encodeURIComponent(fileId)}`,
          {
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (compatible; AIESEC-Jalandhar-CMS/1.0)',
            },
          }
        );
      }

      if (upstream.ok) {
        const contentType = upstream.headers.get('content-type') || 'application/octet-stream';
        const buffer = Buffer.from(await upstream.arrayBuffer());
        if (isRenderableImage(contentType, buffer)) {
          res.setHeader('Content-Type', contentType);
          res.setHeader('Cache-Control', 'public, max-age=300, stale-while-revalidate=600');
          res.send(buffer);
          return;
        }
      }

      // Fallback for PDF-wrapped photos, iPhone HEICs, or large Drive images:
      // Google Drive's thumbnail renderer outputs a crisp browser-ready PNG/JPEG
      const thumbHeaders: Record<string, string> = {
        'User-Agent': 'Mozilla/5.0 (compatible; AIESEC-Jalandhar-CMS/1.0)',
      };
      if (config.configured) {
        const token = await getGoogleAccessToken();
        thumbHeaders.Authorization = `Bearer ${token}`;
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
      res.send(thumbBuffer);
    } catch (error) {
      console.error('[media/drive] Proxy error:', error);
      res.status(502).json({ error: 'Failed to load Drive asset.' });
    }
  });

  // List images inside a Google Drive folder (for Opportunity Accommodation Photo Gallery)
  app.get('/api/media/drive-folder/:folderId', async (req, res) => {
    const folderId = String(req.params.folderId || '').trim();
    if (!DRIVE_ID_REGEX.test(folderId)) {
      res.status(400).json({ error: 'Invalid Google Drive folder ID.' });
      return;
    }

    try {
      const config = getServiceAccountConfig();
      const serviceToken = config.configured ? await getGoogleAccessToken() : null;
      const images = await fetchDriveFolderImages(folderId, serviceToken);
      res.setHeader('Cache-Control', 'public, max-age=120, stale-while-revalidate=300');
      res.json({ images });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unable to load photos from Google Drive folder.';
      res.status(400).json({ error: message, images: [] });
    }
  });

  // Download starter CSV templates for each of the 7 Google Sheets tabs
  app.get('/api/templates/:tabName.csv', (req, res) => {
    const requested = String(req.params.tabName || '').toUpperCase();
    const tab = GOOGLE_SHEET_TABS.find((t) => t.name === requested);
    if (!tab) {
      res.status(404).json({ error: 'Template tab not found.' });
      return;
    }

    const csvHeader = tab.columns.join(',') + '\n';
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${tab.name}.csv"`);
    res.send(csvHeader);
  });

  // Partner Project Request endpoint from Operations pages (iGV / iGTA / iGTE)
  const recentRequests: Array<{
    id: string;
    product: string;
    name: string;
    email: string;
    homeEntity: string;
    preferredDates: string;
    projectInterest: string;
    message: string;
    submittedAt: string;
  }> = [];

  app.post('/api/project-requests', async (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().slice(0, 160);
    const homeEntity = String(body.homeEntity || '').trim().slice(0, 160);
    const preferredDates = String(body.preferredDates || '').trim().slice(0, 120);
    const projectInterest = String(body.projectInterest || '').trim().slice(0, 200);
    const message = String(body.message || '').trim().slice(0, 2000);
    const rawProduct = String(body.product || 'iGV').trim().toLowerCase();

    const product: ExchangeProduct =
      rawProduct === 'igta'
        ? 'iGTa'
        : rawProduct === 'igte'
        ? 'iGTe'
        : 'iGV';

    const requestNoun = product === 'iGV' ? 'project' : 'opportunity';
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!name || !emailRegex.test(email) || !homeEntity || !message) {
      res.status(400).json({
        error: `Please fill in your name, a valid email address, home entity/country, and ${requestNoun} details.`,
      });
      return;
    }

    const entry = {
      id: `REQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      product,
      name,
      email,
      homeEntity,
      preferredDates,
      projectInterest,
      message,
      submittedAt: new Date().toISOString(),
    };
    recentRequests.unshift(entry);
    if (recentRequests.length > 100) recentRequests.pop();

    const content = await getWebsiteContent(false);
    const dispatch = await dispatchPartnerRequestEmail(
      {
        referenceId: entry.id,
        product,
        name,
        email,
        homeEntity,
        preferredDates,
        projectInterest,
        message,
      },
      content.leadership
    );

    res.status(201).json({
      ok: true,
      referenceId: entry.id,
      submittedAt: entry.submittedAt,
      emailDispatched: dispatch.emailDispatched,
      smtpConfigured: dispatch.smtpConfigured,
      vpEmailConfigured: dispatch.vpEmailConfigured,
      vpName: dispatch.vpName,
      vpRole: dispatch.vpRole,
      vpEmail: dispatch.vpEmail,
      mailtoFallback: dispatch.mailtoFallback,
    });
  });

  // Vite middleware (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AIESEC in Jalandhar server listening on http://localhost:${PORT}`);
  });
}

void startServer();
