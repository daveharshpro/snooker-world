import { getRegistrationById } from '@/lib/registration';
import { deadlineIcs } from '@/lib/calendar';
import { getT, isLang, DEFAULT_LANG } from '@/lib/i18n';

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const qLang = new URL(req.url).searchParams.get('lang');
  const lang = isLang(qLang) ? qLang : DEFAULT_LANG;
  const e = await getRegistrationById(lang, id);
  if (!e || !e.closes_at) return new Response('Not found', { status: 404 });
  const t = getT(lang);
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  const body = deadlineIcs({
    uid: e.id,
    title: `${t('reg.deadline')}: ${e.tournament_name}`,
    closesAt: new Date(e.closes_at),
    description: `${t('reg.register')}: ${e.official_register_url ?? t('reg.registerMissing')}\n${t('src.source')}: ${e.source_name} (${e.source_url})`,
    url: `${site}/${lang}/tournaments/${e.tournament_slug}`,
  });
  return new Response(body, {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="deadline-${e.tournament_slug}.ics"`,
      'Cache-Control': 'public, max-age=300',
    },
  });
}
