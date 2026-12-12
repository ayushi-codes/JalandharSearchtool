import crypto from 'crypto';

interface CachedToken {
  accessToken: string;
  expiresAt: number;
}

let cachedToken: CachedToken | null = null;

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

export function getServiceAccountConfig() {
  const spreadsheetId = process.env.GOOGLE_SPREADSHEET_ID?.trim() || '';
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL?.trim() || '';
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY?.trim() || '';
  const privateKey = rawPrivateKey.replace(/\\n/g, '\n');

  return {
    spreadsheetId,
    clientEmail,
    privateKey,
    driveRootFolderId: process.env.GOOGLE_DRIVE_ROOT_FOLDER_ID?.trim() || '',
    configured: Boolean(spreadsheetId && clientEmail && privateKey),
  };
}

export async function getGoogleAccessToken(): Promise<string> {
  const { clientEmail, privateKey, configured } = getServiceAccountConfig();
  if (!configured) {
    throw new Error('Google Service Account credentials are not configured.');
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.expiresAt - 60 > nowSeconds) {
    return cachedToken.accessToken;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: clientEmail,
      scope: [
        'https://www.googleapis.com/auth/spreadsheets.readonly',
        'https://www.googleapis.com/auth/drive.readonly',
      ].join(' '),
      aud: 'https://oauth2.googleapis.com/token',
      exp: nowSeconds + 3600,
      iat: nowSeconds,
    })
  );

  const signingInput = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = base64UrlEncode(signer.sign(privateKey));
  const assertion = `${signingInput}.${signature}`;

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Google OAuth token exchange failed (${response.status}): ${errorText}`);
  }

  const data = (await response.json()) as { access_token: string; expires_in?: number };
  cachedToken = {
    accessToken: data.access_token,
    expiresAt: nowSeconds + (data.expires_in ?? 3600),
  };

  return cachedToken.accessToken;
}
