import { langInfo, type Lang } from './i18n';

const IST = 'Asia/Kolkata';

/** "23 Dec 2026, 5:30 pm IST" in the reader's language. */
export function fmtDateTime(d: Date | string | null | undefined, lang: Lang): string | null {
  if (!d) return null;
  const date = typeof d === 'string' ? new Date(d) : d;
  return (
    new Intl.DateTimeFormat(langInfo(lang).intl, {
      day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: IST,
    }).format(date) + ' IST'
  );
}

export function fmtDate(d: Date | string | null | undefined, lang: Lang): string | null {
  if (!d) return null;
  const date = typeof d === 'string' ? new Date(d.length === 10 ? d + 'T00:00:00Z' : d) : d;
  return new Intl.DateTimeFormat(langInfo(lang).intl, {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: d instanceof Date ? IST : 'UTC',
  }).format(date);
}

/** Calendar date ranges such as tournament dates (stored as plain dates). */
export function fmtDateRange(start: string | Date | null, end: string | Date | null, lang: Lang): string | null {
  const s = start ? fmtPlainDate(start, lang) : null;
  const e = end ? fmtPlainDate(end, lang) : null;
  if (!s) return null;
  return e && e !== s ? `${s} – ${e}` : s;
}

function fmtPlainDate(d: string | Date, lang: Lang) {
  const iso = typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10);
  return new Intl.DateTimeFormat(langInfo(lang).intl, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(iso + 'T00:00:00Z'));
}

export function fmtMoney(amount: number | string | null, currency: string | null, lang: Lang): string | null {
  if (amount === null || amount === undefined || !currency) return null;
  const n = typeof amount === 'string' ? Number(amount) : amount;
  // Lakh/crore grouping only for rupees: £550,400 stays £550,400, not £5,50,400.
  return new Intl.NumberFormat(currency === 'INR' ? langInfo(lang).intl : 'en-GB', {
    style: 'currency', currency, maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}

/** "3 hours ago" style relative time. */
export function fmtRelative(d: Date | string | null | undefined, lang: Lang): string | null {
  if (!d) return null;
  const date = typeof d === 'string' ? new Date(d) : d;
  const diff = (date.getTime() - Date.now()) / 1000;
  const rtf = new Intl.RelativeTimeFormat(langInfo(lang).intl, { numeric: 'auto' });
  const abs = Math.abs(diff);
  if (abs < 60) return rtf.format(Math.round(diff), 'second');
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day');
  return fmtDate(date, lang);
}

export function hostOf(url: string | null | undefined): string | null {
  if (!url) return null;
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return null; }
}

/** ISO 3166-2 state codes used for the India filter. */
export const INDIAN_STATES: Record<string, string> = {
  'IN-AN': 'Andaman & Nicobar', 'IN-AP': 'Andhra Pradesh', 'IN-AR': 'Arunachal Pradesh', 'IN-AS': 'Assam',
  'IN-BR': 'Bihar', 'IN-CH': 'Chandigarh', 'IN-CT': 'Chhattisgarh', 'IN-DL': 'Delhi', 'IN-GA': 'Goa',
  'IN-GJ': 'Gujarat', 'IN-HR': 'Haryana', 'IN-HP': 'Himachal Pradesh', 'IN-JK': 'Jammu & Kashmir',
  'IN-JH': 'Jharkhand', 'IN-KA': 'Karnataka', 'IN-KL': 'Kerala', 'IN-LA': 'Ladakh', 'IN-MP': 'Madhya Pradesh',
  'IN-MH': 'Maharashtra', 'IN-MN': 'Manipur', 'IN-ML': 'Meghalaya', 'IN-MZ': 'Mizoram', 'IN-NL': 'Nagaland',
  'IN-OR': 'Odisha', 'IN-PY': 'Puducherry', 'IN-PB': 'Punjab', 'IN-RJ': 'Rajasthan', 'IN-SK': 'Sikkim',
  'IN-TN': 'Tamil Nadu', 'IN-TG': 'Telangana', 'IN-TR': 'Tripura', 'IN-UP': 'Uttar Pradesh',
  'IN-UK': 'Uttarakhand', 'IN-WB': 'West Bengal',
};

/** Country name in the reader's language, from an ISO code. */
export function countryName(code: string | null | undefined, lang: Lang): string | null {
  if (!code) return null;
  try { return new Intl.DisplayNames([langInfo(lang).intl], { type: 'region' }).of(code) ?? code; } catch { return code; }
}
