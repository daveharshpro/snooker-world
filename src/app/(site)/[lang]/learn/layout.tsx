import { notFound } from 'next/navigation';
import './learn.css';
import { LearnDefs } from '@/components/learn/svg/kit';
import { getT, isLang } from '@/lib/i18n';
import { getCourse } from '@/lib/learn/course';

export default async function LearnLayout({ children, params }: { children: React.ReactNode; params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const { translated } = getCourse(lang);
  return (
    <div className="ln">
      <LearnDefs />
      {!translated && <p className="ln-fallback" lang={lang}>{getT(lang)('learn.fallback')}</p>}
      <div lang={translated ? undefined : 'en'}>{children}</div>
    </div>
  );
}
