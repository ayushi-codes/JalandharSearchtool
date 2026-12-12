import fs from 'fs';
import path from 'path';

export interface ConnectedSheetConfig {
  spreadsheetId: string;
  spreadsheetUrl: string;
  spreadsheetTitle: string;
  connectedByEmail?: string;
  connectedAt: string;
}

const CONFIG_PATH = path.resolve(process.cwd(), '.aiesec-sheet-config.json');
const SPREADSHEET_ID_REGEX = /^[a-zA-Z0-9_-]{20,90}$/;

export function extractSpreadsheetId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  if (SPREADSHEET_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();
    if (!host.includes('google.com')) return null;

    const match = parsed.pathname.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]{20,90})/);
    if (match?.[1]) return match[1];
  } catch {
    return null;
  }

  return null;
}

export function loadConnectedSheetConfig(): ConnectedSheetConfig | null {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const raw = fs.readFileSync(CONFIG_PATH, 'utf8');
      const parsed = JSON.parse(raw) as Partial<ConnectedSheetConfig>;
      if (parsed.spreadsheetId && SPREADSHEET_ID_REGEX.test(parsed.spreadsheetId)) {
        return {
          spreadsheetId: parsed.spreadsheetId,
          spreadsheetUrl:
            parsed.spreadsheetUrl ||
            `https://docs.google.com/spreadsheets/d/${parsed.spreadsheetId}/edit`,
          spreadsheetTitle:
            parsed.spreadsheetTitle || 'AIESEC Jalandhar — Website Content Manager',
          connectedByEmail: parsed.connectedByEmail,
          connectedAt: parsed.connectedAt || new Date().toISOString(),
        };
      }
    }
  } catch {
    // Fallback to environment variable below
  }

  const envSheetId = extractSpreadsheetId(process.env.GOOGLE_SPREADSHEET_ID || '');
  if (envSheetId) {
    return {
      spreadsheetId: envSheetId,
      spreadsheetUrl: `https://docs.google.com/spreadsheets/d/${envSheetId}/edit`,
      spreadsheetTitle: 'AIESEC Jalandhar — Website Content Manager',
      connectedAt: new Date().toISOString(),
    };
  }

  return null;
}
