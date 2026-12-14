import type { Lang, T } from '@/lib/i18n';
import { fmtDate, fmtRelative, hostOf } from '@/lib/format';

/**
 * The badge every visible item carries: favicon · source name · published ·
 * last checked · verification state · translation note · link to the original.
 */
export function SourceBadge(props: {
  t: T; lang: Lang; name: string; url: string; favicon?: string | null; official?: boolean;
  publishedAt?: Date | null; lastCheckedAt?: Date | null; verifiedAt?: Date | null;
  /** Published straight from the source, details read automatically (no manual check). */
  autoRead?: boolean;
  pendingRecheck?: boolean; machineTranslated?: boolean; showOriginalLanguage?: boolean;
}) {
  const { t, lang } = props;
  const initial = (props.name || hostOf(props.url) || '?').trim()[0]?.toUpperCase();
  return (
    <div className="source">
      <span className="fav" aria-hidden="true">
        {props.favicon ? <img src={props.favicon} alt="" width={18} height={18} loading="lazy" /> : initial}
      </span>
      <span>
        {t('src.source')}: <b>{props.name}</b>{props.official ? ` (${t('src.official')})` : ''}
      </span>
      <span>{props.publishedAt ? t('src.published', { time: fmtRelative(props.publishedAt, lang)! }) : t('src.publishedUnknown')}</span>
      {props.lastCheckedAt && <span>{t('src.lastChecked', { time: fmtRelative(props.lastCheckedAt, lang)! })}</span>}
      {props.pendingRecheck ? (
        <span className="chip pending">{t('src.pendingRecheck')}</span>
      ) : props.autoRead ? (
        <span>{t('reg.fromSource', { source: props.name })}</span>
      ) : props.verifiedAt ? (
        <span className="verified">
          <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
            <circle cx="7" cy="7" r="6" fill="#2E9E4F" stroke="currentColor" />
            <path d="M4 7.2l2 2 4-4.4" stroke="#111" strokeWidth="1.8" fill="none" />
          </svg>
          {t('src.verifiedBy', { date: fmtDate(props.verifiedAt, lang)! })}
        </span>
      ) : null}
      {props.machineTranslated && <span>{t('src.machineTranslated')}</span>}
      {props.showOriginalLanguage && <span>{t('src.originalLanguage')}</span>}
      <a href={props.url} rel="noopener noreferrer" target="_blank" className="external">{t('src.viewOriginal')}</a>
    </div>
  );
}

export function StatusChip({ status, t }: { status: string; t: T }) {
  return (
    <span className={`chip ${status}`}>
      {status === 'closing_soon' && <span className="ball pulse" style={{ background: 'var(--ball-red)', width: 10, height: 10 }} aria-hidden="true" />}
      {t(`status.${status}`)}
    </span>
  );
}
