/**
 * Job runner (BullMQ + Redis). Start with `npm run workers`.
 *
 *   detect     every 10 min  official sources → published straight away (each source keeps its own poll interval)
 *   news       every 5 min   news feeds → News page
 *   media      every 10 min  YouTube + Bluesky → Videos and Social pages
 *   track      every 2 hours  tournaments re-read from official pages + PDFs, details extracted and kept up to date
 *   recheck    daily 06:00 IST  registration links checked (and, without Claude, changed pages flagged)
 *   gaps       daily 06:30 IST  official calendars vs portal coverage
 *   reminders  every hour    deadline alerts
 *   wst        daily 05:20 IST  professional tournaments from the worldsnooker.com calendar
 *   live       every minute  live scores (WST, snooker.org, CueScore); each source keeps its own pace
 *
 * One-off run without Redis: `npx tsx workers/index.ts --once detect`
 */
import { Queue, Worker } from 'bullmq';
import { detectOnce } from './detect';
import { recheckOnce } from './recheck';
import { trackOnce } from './track';
import { publishPending, republishAll } from './publish';
import { gapsOnce } from './gaps';
import { remindersOnce } from './reminders';
import { ingestNews } from '../src/lib/news/ingest';
import { ingestMedia } from '../src/lib/media/ingest';
import { ingestLive } from '../src/lib/live/ingest';
import { wstCalendarOnce } from './wst-calendar';

const JOBS = { detect: detectOnce, publish: publishPending, republish: republishAll, track: trackOnce, recheck: recheckOnce, gaps: gapsOnce, reminders: remindersOnce, news: ingestNews, media: ingestMedia, live: ingestLive, wst: wstCalendarOnce } as const;
type JobName = keyof typeof JOBS;

async function main() {
  const onceIdx = process.argv.indexOf('--once');
  if (onceIdx > -1) {
    const name = process.argv[onceIdx + 1] as JobName;
    if (!(name in JOBS)) throw new Error(`Unknown job ${name}. Use one of: ${Object.keys(JOBS).join(', ')}`);
    const slugIdx = process.argv.indexOf('--slug');
    console.log(name, await (name === 'track' && slugIdx > -1 ? trackOnce({ slug: process.argv[slugIdx + 1] }) : JOBS[name]()));
    process.exit(0);
  }

  const url = new URL(process.env.REDIS_URL ?? 'redis://localhost:6379');
  const connection = { host: url.hostname, port: Number(url.port || 6379), password: url.password || undefined, maxRetriesPerRequest: null };
  const queue = new Queue('snooker-world', { connection });

  await queue.upsertJobScheduler('detect', { every: 10 * 60_000 }, { name: 'detect' });
  await queue.upsertJobScheduler('news', { every: 5 * 60_000 }, { name: 'news' });
  await queue.upsertJobScheduler('wst', { pattern: '20 5 * * *', tz: 'Asia/Kolkata' }, { name: 'wst' });
  await queue.upsertJobScheduler('live', { every: 60_000 }, { name: 'live' });
  await queue.upsertJobScheduler('media', { every: 10 * 60_000 }, { name: 'media' });
  await queue.upsertJobScheduler('track', { pattern: '20 */2 * * *', tz: 'Asia/Kolkata' }, { name: 'track' });
  await queue.upsertJobScheduler('recheck', { pattern: '0 6 * * *', tz: 'Asia/Kolkata' }, { name: 'recheck' });
  await queue.upsertJobScheduler('gaps', { pattern: '30 6 * * *', tz: 'Asia/Kolkata' }, { name: 'gaps' });
  await queue.upsertJobScheduler('reminders', { pattern: '5 * * * *', tz: 'Asia/Kolkata' }, { name: 'reminders' });

  const worker = new Worker('snooker-world', async (job) => {
    const fn = JOBS[job.name as JobName];
    if (!fn) throw new Error(`Unknown job ${job.name}`);
    const result = await fn();
    console.log(new Date().toISOString(), job.name, JSON.stringify(result));
    return result;
  }, { connection, concurrency: 1 });

  worker.on('failed', (job, err) => console.error(new Date().toISOString(), job?.name, 'failed:', err.message));
  console.log('Snooker World workers running. Jobs:', Object.keys(JOBS).join(', '));
  const stop = async () => { await worker.close(); await queue.close(); process.exit(0); };
  process.on('SIGINT', stop); process.on('SIGTERM', stop);
}

main().catch((e) => { console.error(e); process.exit(1); });
