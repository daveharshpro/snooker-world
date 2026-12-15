/**
 * Reads a tournament's official pages and documents with Claude and returns the details as
 * structured data, each with a short word-for-word quote from the official source, so the
 * tracker can check what it applies.
 *
 * Credentials: ANTHROPIC_API_KEY in .env.local, or a profile from `ant auth login`.
 */
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';
import { DOC_KINDS } from '../documents';

export const MODEL = 'claude-opus-5-5';

/** True when the Anthropic SDK will find credentials (env var or `ant auth login` profile). */
export function claudeConfigured(): boolean {
  return !!(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE
    || existsSync(join(homedir(), '.config', 'anthropic')));
}

const LEVELS = ['district', 'state', 'national', 'asian', 'world', 'professional_tour', 'q_school', 'amateur_open', 'other'] as const;
const CATEGORIES = ['open', 'junior', 'women', 'seniors', 'para', 'masters'] as const;

const Evidence = z.object({
  field: z.string().describe('Name of the field this quote supports, e.g. "starts_on", "closes_at", "entry_fee_amount".'),
  quote: z.string().describe('The exact words from the source (max 200 characters), copied character for character.'),
  source_url: z.string().describe('URL of the page or document the quote is from, exactly as given in the input.'),
});

export const Extraction = z.object({
  is_snooker_tournament: z.boolean().describe('False if the sources are not about a snooker (or billiards/6-red) tournament.'),
  tournament: z.object({
    name: z.string().nullable(),
    level: z.enum(LEVELS).nullable(),
    starts_on: z.string().nullable().describe('YYYY-MM-DD'),
    ends_on: z.string().nullable().describe('YYYY-MM-DD'),
    venue: z.string().nullable(),
    city: z.string().nullable(),
    country_code: z.string().nullable().describe('ISO 3166-1 alpha-2, e.g. IN, GB'),
    indian_state_code: z.string().nullable().describe('ISO 3166-2:IN subdivision code without the IN- prefix, e.g. MH, only for events in India'),
    event_status: z.enum(['scheduled', 'postponed', 'cancelled', 'completed']),
    categories: z.array(z.enum(CATEGORIES)),
    evidence: z.array(Evidence),
  }),
  entry_windows: z.array(z.object({
    label: z.string().nullable().describe('e.g. "Junior U-18 entries"; null if there is just one entry'),
    categories: z.array(z.enum(CATEGORIES)),
    opens_at: z.string().nullable().describe('ISO 8601 with UTC offset'),
    closes_at: z.string().nullable().describe('ISO 8601 with UTC offset'),
    entry_fee_amount: z.number().nullable(),
    entry_fee_currency: z.string().nullable().describe('ISO 4217, e.g. INR, GBP'),
    age_min: z.number().nullable(),
    age_max: z.number().nullable(),
    age_cutoff_date: z.string().nullable().describe('YYYY-MM-DD the age is counted on'),
    eligibility_summary: z.string().nullable().describe('Who may enter, plain English, max 300 characters'),
    registration_url: z.string().nullable().describe('The organiser\'s own entry/registration page or form, exactly as it appears in the sources'),
    evidence: z.array(Evidence),
  })),
  documents: z.array(z.object({
    title: z.string(),
    url: z.string().describe('Exactly as it appears in the sources'),
    kind: z.enum(DOC_KINDS),
  })),
});
export type ExtractionT = z.infer<typeof Extraction>;

export type SourceInput =
  | { kind: 'page'; url: string; text: string }
  | { kind: 'pdf'; url: string; base64: string };

const SYSTEM = `You extract snooker tournament details for a public tournament portal in India, from the official sources you are given (the organiser's or federation's own web pages and documents).

Rules:
- Use only what the sources state. If something isn't stated, use null (or an empty list). Never guess, infer from other events, or fill in typical values.
- For every non-null value, add an evidence entry: the field name, the exact words from the source (copied character for character, at most 200 characters) and the source URL as given.
- Dates: YYYY-MM-DD. Entry opening and closing times: ISO 8601 with the UTC offset of the event's time zone (India is +05:30). If a closing date has no time, use 23:59 local time on that date; if an opening date has no time, use 00:00.
- Look carefully for when entries open as well as when they close: wording such as "entries open on", "registration starts", "online entry begins" or "entries will be accepted from". For an entry period "from X to Y", opens_at is X and closes_at is Y. If the sources only say entries are "now open" without giving a date, opens_at is null.
- One entry window per separately announced entry (for example separate deadlines or fees for juniors and seniors). If the sources give one entry for everyone, return one window.
- event_status is "postponed" or "cancelled" only when the sources say so; "completed" only when they say the event has finished.
- registration_url and document URLs must appear in the sources; never construct one.
- Sources may be in Hindi or other Indian languages; write names as the source does and summaries in English.`;

/** One extraction call. Throws on API errors; returns null when the model declined. */
export async function extractTournament(context: string, sources: SourceInput[]): Promise<ExtractionT | null> {
  const client = new Anthropic();
  const content: Anthropic.Beta.BetaContentBlockParam[] = [];
  for (const s of sources) {
    if (s.kind === 'pdf') {
      content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data: s.base64 }, title: s.url });
    } else {
      content.push({ type: 'text', text: `<source url="${s.url}">\n${s.text}\n</source>` });
    }
  }
  content.push({ type: 'text', text: `${context}\n\nExtract this tournament's details from the official sources above.` });

  const res = await client.beta.messages.parse({
    model: MODEL,
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { effort: 'high', format: betaZodOutputFormat(Extraction) },
    system: SYSTEM,
    messages: [{ role: 'user', content }],
  });
  if (res.stop_reason === 'refusal') return null;
  return res.parsed_output ?? null;
}
