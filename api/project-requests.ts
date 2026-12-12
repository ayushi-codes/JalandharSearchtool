import crypto from 'crypto';
import { dispatchPartnerRequestEmail } from '../server/mailer.ts';
import { getWebsiteContent } from '../server/sheetsSync.ts';
import type { ExchangeProduct } from '../src/types/cms.ts';

interface VercelReq {
  method?: string;
  body?: unknown;
}

interface VercelRes {
  status: (code: number) => VercelRes;
  json: (body: unknown) => void;
}

export default async function handler(req: VercelReq, res: VercelRes): Promise<void> {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed.' });
    return;
  }

  let parsedBody: Record<string, unknown> = {};
  if (typeof req.body === 'string') {
    try {
      parsedBody = JSON.parse(req.body) as Record<string, unknown>;
    } catch {
      res.status(400).json({ error: 'Invalid JSON request body.' });
      return;
    }
  } else if (req.body && typeof req.body === 'object') {
    parsedBody = req.body as Record<string, unknown>;
  }

  const name = String(parsedBody.name || '').trim().slice(0, 120);
  const email = String(parsedBody.email || '').trim().slice(0, 160);
  const homeEntity = String(parsedBody.homeEntity || '').trim().slice(0, 160);
  const preferredDates = String(parsedBody.preferredDates || '').trim().slice(0, 120);
  const projectInterest = String(parsedBody.projectInterest || '').trim().slice(0, 200);
  const message = String(parsedBody.message || '').trim().slice(0, 2000);
  const rawProduct = String(parsedBody.product || 'iGV').trim().toLowerCase();

  const product: ExchangeProduct =
    rawProduct === 'igta' ? 'iGTa' : rawProduct === 'igte' ? 'iGTe' : 'iGV';

  const requestNoun = product === 'iGV' ? 'project' : 'opportunity';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!name || !emailRegex.test(email) || !homeEntity || !message) {
    res.status(400).json({
      error: `Please fill in your name, a valid email address, home entity/country, and ${requestNoun} details.`,
    });
    return;
  }

  const referenceId = `REQ-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const submittedAt = new Date().toISOString();

  const content = await getWebsiteContent(false);
  const dispatch = await dispatchPartnerRequestEmail(
    {
      referenceId,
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
    referenceId,
    submittedAt,
    emailDispatched: dispatch.emailDispatched,
    smtpConfigured: dispatch.smtpConfigured,
    vpEmailConfigured: dispatch.vpEmailConfigured,
    vpName: dispatch.vpName,
    vpRole: dispatch.vpRole,
    vpEmail: dispatch.vpEmail,
    mailtoFallback: dispatch.mailtoFallback,
  });
}
