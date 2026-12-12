import { getWebsiteContent } from '../server/sheetsSync.ts';
import type { SyncMetadata } from '../src/types/cms.ts';

interface VercelRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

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

export default async function handler(_req: unknown, res: VercelRes): Promise<void> {
  try {
    const payload = await getWebsiteContent(false);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      ...payload,
      sync: redactPublicSync(payload.sync),
    });
  } catch (error) {
    console.error('[api/content] Error:', error);
    res.status(500).json({ error: 'Unable to load website content.' });
  }
}
