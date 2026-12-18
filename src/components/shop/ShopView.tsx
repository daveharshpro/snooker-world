import Link from 'next/link';
import { messages, type Lang, type T } from '@/lib/i18n';
import { CATEGORIES, CATEGORY_STYLE, countFor, vendorsFor, type Category, type Offer, type Vendor } from '@/lib/shop';
import { ShopArt } from './ShopArt';
import './shop.css';

type Tab = Category | 'all';

/** Title, intro and the tab bar, shared by every shop page. */
export function ShopHeader({ lang, tab, t }: { lang: Lang; tab: Tab | 'table-guide'; t: T }) {
  const base = `/${lang}/shop`;
  return (
    <>
      <p className="eyebrow">{t('shop.eyebrow')}</p>
      <h1 className="page-title">{t('nav.shop')}</h1>
      <p className="lede">{t('shop.intro')}</p>

      <nav className="news-tabs shop-tabs" aria-label={t('shop.tabs')}>
        <Link href={base} aria-current={tab === 'all' ? 'page' : undefined} data-tab="all"><span className="ball" aria-hidden="true" />{t('shop.all')}</Link>
        <Link href={`${base}/table-guide`} aria-current={tab === 'table-guide' ? 'page' : undefined} data-tab="table-guide"><span className="ball" aria-hidden="true" />{t('shop.tableGuide')}</Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={`${base}/${c}`} aria-current={tab === c ? 'page' : undefined} data-ball={CATEGORY_STYLE[c].ball}>
            <span className="ball" aria-hidden="true" />{t(`shop.cat.${c}`)}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function ShopView({ lang, tab, t }: { lang: Lang; tab: Tab; t: T }) {
  const base = `/${lang}/shop`;
  const vendors = vendorsFor(tab);
  const contact = process.env.CONTACT_EMAIL;
  return (
    <>
      <ShopHeader lang={lang} tab={tab} t={t} />

      {tab === 'all' ? <Overview base={base} t={t} copy={messages(lang).shop} /> : <CategoryHead cat={tab} t={t} copy={messages(lang).shop} lang={lang} />}

      <div className="listbar"><span>{t('shop.count', { n: vendors.length })}</span></div>
      <div className="shop-grid">
        {vendors.map((v) => <VendorCard key={v.id} v={v} tab={tab} base={base} t={t} />)}
      </div>

      <aside className="panel shop-foot">
        <p className="shop-disclaimer">{t('shop.disclaimer')}</p>
        <p className="shop-suggest">
          <span>{t('shop.suggest')}</span>
          {contact
            ? <a className="btn btn-ghost btn-sm" href={`mailto:${contact}?subject=${encodeURIComponent('Shop: suggest a seller')}`}>{t('shop.suggestCta')}</a>
            : <Link className="btn btn-ghost btn-sm" href={`/${lang}/sources#corrections`}>{t('shop.suggestCta')}</Link>}
        </p>
      </aside>
    </>
  );
}

type Copy = ReturnType<typeof messages>['shop'];

function Overview({ base, t, copy }: { base: string; t: T; copy: Copy }) {
  return (
    <>
      <section className="panel shop-market" aria-labelledby="market-h">
        <h2 id="market-h">{t('shop.marketTitle')}</h2>
        <div className="shop-market-grid">
          {copy.market.map((m) => (
            <div key={m.h}>
              <h3>{m.h}</h3>
              <p>{m.p}</p>
            </div>
          ))}
        </div>
      </section>
      <Link className="panel shop-guide-cta" href={`${base}/table-guide`}>
        <ShopArt art="table" />
        <span><strong>{t('shop.tableGuide')}</strong><span>{t('shop.tableGuideBlurb')}</span></span>
        <span className="btn btn-primary btn-sm" aria-hidden="true">→</span>
      </Link>
      <ul className="shop-cats" role="list">
        {CATEGORIES.map((c) => (
          <li key={c}>
            <Link href={`${base}/${c}`}>
              <ShopArt art={CATEGORY_STYLE[c].art} />
              <span className="shop-cat-name">{t(`shop.cat.${c}`)}</span>
              <span className="shop-cat-n">{t('shop.count', { n: countFor(c) })}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function CategoryHead({ cat, t, copy, lang }: { cat: Category; t: T; copy: Copy; lang: Lang }) {
  return (
    <section className="panel shop-head" aria-labelledby="cat-h">
      <div className="shop-head-art"><ShopArt art={CATEGORY_STYLE[cat].art} bare /></div>
      <div className="shop-head-body">
        <h2 id="cat-h">{t(`shop.cat.${cat}`)}</h2>
        <p className="shop-head-intro">{t(`shop.catIntro.${cat}`)}</p>
        <h3>{t('shop.guideTitle')}</h3>
        <ul className="shop-guide">
          {copy.guide[cat].map((g) => <li key={g}>{g}</li>)}
        </ul>
        {cat === 'tables' && <p className="shop-head-more"><Link className="btn btn-ghost btn-sm" href={`/${lang}/shop/table-guide`}>{t('shop.tableGuide')} →</Link></p>}
      </div>
    </section>
  );
}

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

function VendorCard({ v, tab, base, t }: { v: Vendor; tab: Tab; base: string; t: T }) {
  const offers: Offer[] = tab === 'all' ? v.offers.filter((o) => o.cat !== 'online') : v.offers.filter((o) => o.cat === tab);
  const art = CATEGORY_STYLE[tab === 'all' ? offers[0]?.cat ?? 'online' : tab].art;
  const other = [...new Set(v.offers.map((o) => o.cat))].filter((c) => c !== tab && c !== 'online');
  const place = [v.city, v.state].filter(Boolean).join(', ');
  const host = v.host === 'marketplace' ? v.name : t(`shop.host.${v.host}`);
  const main = tab === 'all' ? v.url : offers[0]?.url ?? v.url;
  return (
    <article className="panel shop-card">
      <ShopArt art={art} />
      <div className="shop-chips">
        <span className={`chip kind-${v.kind}`}>{t(`shop.kind.${v.kind}`)}</span>
        {v.kind !== 'marketplace' && v.kind !== 'import' && <span className="chip india">{t('shop.india')}</span>}
        {v.host !== 'marketplace' && <span className="chip">{host}</span>}
      </div>
      <h3><a href={v.url} {...external}>{v.name}</a></h3>
      {place && <p className="shop-place"><Pin />{place}</p>}
      <p className="shop-blurb">{v.blurb}</p>

      {tab === 'all' ? (
        <ul className="shop-offers compact">
          {offers.map((o) => <li key={o.cat}><Link href={`${base}/${o.cat}`}>{t(`shop.cat.${o.cat}`)}</Link></li>)}
        </ul>
      ) : (
        <ul className="shop-offers">
          {offers.map((o) => (
            <li key={o.url + o.what}>
              <p>{o.what}</p>
              {o.brands && <p className="shop-brands"><span className="sr-only">{t('shop.brands')}: </span>{o.brands.map((b) => <span key={b} className="shop-brand">{b}</span>)}</p>}
              {o.price && <p className="shop-price"><span>{t('shop.price')}</span> {o.price}</p>}
            </li>
          ))}
        </ul>
      )}

      {v.says && (
        <details className="shop-says">
          <summary>{t('shop.says')}</summary>
          <ul>{v.says.map((s) => <li key={s}>{s}</li>)}</ul>
        </details>
      )}

      {(v.address || v.phone) && (
        <dl className="shop-contact">
          {v.address && <><dt>{t('shop.address')}</dt><dd>{v.address}</dd></>}
          {v.phone && <><dt>{t('shop.call')}</dt><dd><a href={`tel:${v.phone.replace(/\s/g, '')}`}>{v.phone}</a></dd></>}
        </dl>
      )}

      <div className="shop-actions">
        <a className="btn btn-primary btn-sm" href={main} {...external}>
          {tab === 'all' || v.host === 'own' ? t('shop.visit') : t('shop.visitOffer', { host })}
          <span aria-hidden="true">↗</span>
        </a>
        {main !== v.url && v.host !== 'own' && <a className="btn btn-ghost btn-sm" href={v.url} {...external}>{t('shop.visit')}</a>}
      </div>

      {tab !== 'all' && other.length > 0 && (
        <p className="shop-also">{t('shop.alsoSells')}: {other.map((c, i) => (
          <span key={c}>{i > 0 && ' · '}<Link href={`${base}/${c}`}>{t(`shop.cat.${c}`)}</Link></span>
        ))}</p>
      )}
    </article>
  );
}

function Pin() {
  return (
    <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
      <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" />
    </svg>
  );
}
