import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import {
  CENTRAL_REQUEST_EMAIL,
  PRODUCT_METADATA,
  productMatchesPortfolio,
} from '../src/config/entityConfig.ts';
import type { ExchangeProduct, LeadershipVP } from '../src/types/cms.ts';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REQUESTS_LOG_PATH = path.resolve(process.cwd(), '.aiesec-requests.json');

function sanitizeHeaderValue(value: string): string {
  return value.replace(/[\r\n]+/g, ' ').trim();
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export interface PartnerRequestEmailInput {
  referenceId: string;
  product: ExchangeProduct;
  name: string;
  email: string;
  homeEntity: string;
  preferredDates: string;
  projectInterest: string;
  message: string;
}

export interface DispatchResult {
  emailDispatched: boolean;
  smtpConfigured: boolean;
  vpEmailConfigured: boolean;
  vpName: string;
  vpRole: string;
  vpEmail: string;
  mailtoFallback: string;
}

function resolveVpEmailFromEnv(product: ExchangeProduct): string {
  if (product === 'iGV') return (process.env.VP_IGV_EMAIL || '').trim();
  if (product === 'iGTa') return (process.env.VP_IGTA_EMAIL || '').trim();
  return (process.env.VP_IGTE_EMAIL || '').trim();
}

function resolveSmtpHost(): string {
  const explicit = process.env.SMTP_HOST?.trim();
  if (explicit) return explicit;
  const user = process.env.SMTP_USER?.trim() || '';
  return user ? 'smtp.gmail.com' : '';
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    resolveSmtpHost() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

export function isResendConfigured(): boolean {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function persistPartnerRequest(entry: PartnerRequestEmailInput & { targetEmails: string[]; submittedAt: string }): void {
  try {
    let existing: unknown[] = [];
    if (fs.existsSync(REQUESTS_LOG_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(REQUESTS_LOG_PATH, 'utf8'));
      if (Array.isArray(parsed)) existing = parsed;
    }
    const updated = [entry, ...existing].slice(0, 250);
    fs.writeFileSync(REQUESTS_LOG_PATH, JSON.stringify(updated, null, 2), 'utf8');
  } catch {
    // Non-fatal persistence safeguard
  }
}

export async function dispatchPartnerRequestEmail(
  input: PartnerRequestEmailInput,
  leadership: LeadershipVP[]
): Promise<DispatchResult> {
  const meta = PRODUCT_METADATA[input.product];
  const matchedVps = leadership.filter(
    (vp) => vp.Active && productMatchesPortfolio(vp.Product, input.product)
  );
  const primaryVp = matchedVps[0];

  const vpName =
    matchedVps.length > 1
      ? matchedVps.map((v) => v.VP_Name).filter(Boolean).join(' & ')
      : primaryVp?.VP_Name || `VP ${input.product}`;
  const vpRole = primaryVp?.Position || `Vice President — ${meta.fullName}`;

  const centralInbox = (process.env.REQUEST_INBOX_EMAIL || CENTRAL_REQUEST_EMAIL).trim();
  const targetEmails = EMAIL_REGEX.test(centralInbox) ? [centralInbox] : [CENTRAL_REQUEST_EMAIL];
  const primaryTargetEmail = targetEmails[0];

  persistPartnerRequest({
    ...input,
    targetEmails,
    submittedAt: new Date().toISOString(),
  });

  const requestNoun = input.product === 'iGV' ? 'Project' : 'Opportunity';

  const safeSubject = sanitizeHeaderValue(
    `[AIESEC Jalandhar · ${input.product}] New ${requestNoun} Request from ${input.homeEntity} (${input.referenceId})`
  );

  const plainLines = [
    `Reference: ${input.referenceId}`,
    `Portfolio: ${input.product} (${meta.fullName})`,
    `Request Type: ${requestNoun} Request`,
    '',
    `Partner Name: ${input.name}`,
    `Partner Email: ${input.email}`,
    `Home Entity / Country: ${input.homeEntity}`,
    `Preferred Dates / Duration: ${input.preferredDates || 'Not specified'}`,
    `${requestNoun} Interest: ${input.projectInterest || 'Open / Custom'}`,
    '',
    'Message:',
    input.message,
  ];
  const plainBody = plainLines.join('\n');

  const htmlBody = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0B1528; max-width: 600px; line-height: 1.6;">
      <p style="font-size: 12px; text-transform: uppercase; letter-spacing: 0.14em; color: #037EF3; margin-bottom: 6px;">
        AIESEC in Jalandhar · ${escapeHtml(input.product)}
      </p>
      <h2 style="margin: 0 0 16px; font-size: 22px; color: #0B1528;">
        New ${escapeHtml(requestNoun)} Request (${escapeHtml(input.referenceId)})
      </h2>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 18px; font-size: 14px;">
        <tr><td style="padding: 6px 0; color: #57534E; width: 170px;">Partner Name</td><td style="padding: 6px 0; font-weight: 600;">${escapeHtml(input.name)}</td></tr>
        <tr><td style="padding: 6px 0; color: #57534E;">Partner Email</td><td style="padding: 6px 0;">${escapeHtml(input.email)}</td></tr>
        <tr><td style="padding: 6px 0; color: #57534E;">Home Entity / Country</td><td style="padding: 6px 0;">${escapeHtml(input.homeEntity)}</td></tr>
        <tr><td style="padding: 6px 0; color: #57534E;">Preferred Dates</td><td style="padding: 6px 0;">${escapeHtml(input.preferredDates || 'Not specified')}</td></tr>
        <tr><td style="padding: 6px 0; color: #57534E;">${escapeHtml(requestNoun)} Interest</td><td style="padding: 6px 0;">${escapeHtml(input.projectInterest || 'Open / Custom')}</td></tr>
      </table>
      <div style="padding: 16px; background: #FAF9F6; border: 1px solid #E7E5E4; border-radius: 8px; white-space: pre-wrap; font-size: 14px;">${escapeHtml(input.message)}</div>
      <p style="font-size: 12px; color: #78716C; margin-top: 18px;">
        Reply directly to this email to respond to ${escapeHtml(input.name)} (${escapeHtml(input.email)}).
      </p>
    </div>
  `;

  const mailtoRecipient = primaryTargetEmail ? encodeURIComponent(primaryTargetEmail) : '';
  const mailtoFallback = `mailto:${mailtoRecipient}?subject=${encodeURIComponent(
    safeSubject
  )}&body=${encodeURIComponent(plainBody)}`;

  const smtpConfigured = isSmtpConfigured();
  const resendConfigured = isResendConfigured();
  const vpEmailConfigured = targetEmails.length > 0;
  let dispatched = false;

  // 1. Optional webhook dispatch (e.g. Google Apps Script Web App calling MailApp.sendEmail)
  const webhookUrl = process.env.REQUEST_WEBHOOK_URL?.trim() || '';
  if (webhookUrl && /^https:\/\//i.test(webhookUrl)) {
    try {
      const hookRes = await fetch(webhookUrl, {
        method: 'POST',
        redirect: 'follow',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...input,
          requestNoun,
          vpName,
          vpEmails: targetEmails,
          to: targetEmails.join(', '),
          replyTo: sanitizeHeaderValue(input.email),
          subject: safeSubject,
          text: plainBody,
          html: htmlBody,
        }),
      });
      if (hookRes.ok) dispatched = true;
    } catch (err) {
      console.error('[mailer] Webhook dispatch failed:', err);
    }
  }

  // 2. Optional Resend HTTP API dispatch (when RESEND_API_KEY is configured)
  if (!dispatched && resendConfigured && vpEmailConfigured) {
    try {
      const resendFrom =
        process.env.RESEND_FROM?.trim() || 'AIESEC in Jalandhar <onboarding@resend.dev>';
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: sanitizeHeaderValue(resendFrom),
          to: targetEmails,
          reply_to: sanitizeHeaderValue(input.email),
          subject: safeSubject,
          text: plainBody,
          html: htmlBody,
        }),
      });
      if (resendRes.ok) {
        dispatched = true;
      } else {
        console.error('[mailer] Resend API error:', resendRes.status, await resendRes.text());
      }
    } catch (err) {
      console.error('[mailer] Resend API request failed:', err);
    }
  }

  // 3. Nodemailer SMTP dispatch (defaults to smtp.gmail.com:465 when only SMTP_USER + SMTP_PASS are set)
  if (!dispatched && smtpConfigured && vpEmailConfigured) {
    const smtpHost = resolveSmtpHost();
    const hasExplicitHost = Boolean(process.env.SMTP_HOST?.trim());
    const port = Number(process.env.SMTP_PORT) || (hasExplicitHost ? 587 : 465);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? String(process.env.SMTP_SECURE).toLowerCase() === 'true'
        : port === 465;

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port,
      secure,
      auth: {
        user: process.env.SMTP_USER!.trim(),
        pass: process.env.SMTP_PASS!.trim(),
      },
    });

    const fromAddress =
      process.env.SMTP_FROM?.trim() ||
      `AIESEC in Jalandhar <${process.env.SMTP_USER!.trim()}>`;

    try {
      await transporter.sendMail({
        from: sanitizeHeaderValue(fromAddress),
        to: targetEmails.join(', '),
        replyTo: sanitizeHeaderValue(input.email),
        subject: safeSubject,
        text: plainBody,
        html: htmlBody,
      });
      dispatched = true;
    } catch (err) {
      console.error('[mailer] Failed to send VP notification email via SMTP:', err);
    }
  }

  return {
    emailDispatched: dispatched,
    smtpConfigured: smtpConfigured || resendConfigured || Boolean(webhookUrl),
    vpEmailConfigured,
    vpName,
    vpRole,
    vpEmail: primaryTargetEmail,
    mailtoFallback,
  };
}

