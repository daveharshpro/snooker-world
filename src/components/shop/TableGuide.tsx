import Link from 'next/link';
import type { Lang, T } from '@/lib/i18n';
import { getTableGuide, TIERS, type Part, type Pick, type Tier, type TableGuide as Guide } from '@/lib/shop-guide';
import { ShopHeader } from './ShopView';
import { ShopArt } from './ShopArt';

const external = { target: '_blank', rel: 'noopener noreferrer' } as const;

export function TableGuide({ lang, t }: { lang: Lang; t: T }) {
  const { guide: g, translated } = getTableGuide(lang);
  const tables = `/${lang}/shop/tables`;
  return (
    <>
      <ShopHeader lang={lang} tab="table-guide" t={t} />
      {!translated && <p className="tg-fallback">{t('shop.tableGuideFallback')}</p>}

      <div lang={translated ? undefined : 'en'}>
        <section className="panel tg-intro" aria-labelledby="tg-h">
          <div className="tg-intro-art"><ShopArt art="table" bare /></div>
          <div>
            <h2 id="tg-h">{g.title}</h2>
            <p>{g.lede}</p>
          </div>
        </section>

        <section aria-labelledby="tiers-h" className="tg-block">
          <h2 id="tiers-h">{g.tiersTitle}</h2>
          <p className="tg-sub">{g.tiersIntro}</p>
          <ol className="tg-tiers" role="list">
            {TIERS.map((k) => {
              const x = g.tiers[k];
              return (
                <li key={k} className={`panel tg-tier tier-${k}`}>
                  <p className="tg-tier-name"><span className="ball" aria-hidden="true" />{x.name}</p>
                  <p className="tg-tier-sum">{x.sum}</p>
                  <dl>
                    <dt>{g.labels.forWho}</dt><dd>{x.forWho}</dd>
                    <dt>{g.labels.price}</dt><dd>{x.price}</dd>
                  </dl>
                </li>
              );
            })}
          </ol>
          <aside className="panel tg-advice">
            <h3>{g.advice.title}</h3>
            <p>{g.advice.text}</p>
            <Link className="btn btn-primary btn-sm" href={tables}>{g.makersCta} →</Link>
          </aside>
        </section>

        <section aria-labelledby="parts-h" className="tg-block">
          <h2 id="parts-h">{g.partsTitle}</h2>
          <p className="tg-sub">{g.partsIntro}</p>
          <nav className="tg-jump" aria-label={g.labels.jump}>
            {g.parts.map((p) => <a key={p.id} href={`#${p.id}`}>{p.name}</a>)}
          </nav>
          {g.parts.map((p, i) => <PartLadder key={p.id} p={p} n={i + 1} g={g} />)}
        </section>

        <section aria-labelledby="kit-h" className="tg-block">
          <h2 id="kit-h">{g.kitTitle}</h2>
          <p className="tg-sub">{g.kitIntro}</p>
          <nav className="tg-jump" aria-label={g.labels.jump}>
            {g.kit.map((p) => <a key={p.id} href={`#${p.id}`}>{p.name}</a>)}
          </nav>
          {g.kit.map((p, i) => <PartLadder key={p.id} p={p} n={g.parts.length + i + 1} g={g} />)}
        </section>

        <section aria-labelledby="picks-h" className="tg-block">
          <h2 id="picks-h">{g.picksTitle}</h2>
          <p className="tg-sub">{g.picksIntro}</p>
          {g.picks.map((grp) => (
            <div key={grp.title} className="tg-group">
              <h3>{grp.title}</h3>
              <div className="tg-picks">
                {grp.picks.map((p) => <PickCard key={p.name} p={p} g={g} tables={tables} />)}
              </div>
            </div>
          ))}
        </section>

        <section className="panel tg-check" aria-labelledby="check-h">
          <h2 id="check-h">{g.checklistTitle}</h2>
          <ol>{g.checklist.map((q) => <li key={q}>{q}</li>)}</ol>
        </section>

        <section className="tg-sources" aria-labelledby="src-h">
          <h2 id="src-h">{g.sourcesTitle}</h2>
          <ul>{g.sources.map((s) => <li key={s.url}><a href={s.url} {...external}>{s.label}</a></li>)}</ul>
        </section>
      </div>
    </>
  );
}

function PartLadder({ p, n, g }: { p: Part; n: number; g: Guide }) {
  return (
    <section id={p.id} className="panel tg-part" aria-labelledby={`${p.id}-h`}>
      <h3 id={`${p.id}-h`}><span className="tg-num">{n}</span>{p.name}</h3>
      <p className="tg-why">{p.why}</p>
      <ol className="tg-ladder" role="list">
        {TIERS.map((k) => {
          const l = p.levels[k];
          return (
            <li key={k} className={`tier-${k}`}>
              <p className="tg-ladder-tier"><span className="ball" aria-hidden="true" />{g.tiers[k].name}</p>
              <p className="tg-ladder-spec">{l.spec}</p>
              <p>{l.text}</p>
              {l.names && (
                <div className="tg-names">
                  <p className="tg-names-label">{g.labels.names}</p>
                  <ul role="list">{l.names.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="tg-ask"><strong>{g.askLabel}:</strong> {p.ask}</p>
    </section>
  );
}

function PickCard({ p, g, tables }: { p: Pick; g: Guide; tables: string }) {
  const tier: Tier = p.tier;
  return (
    <article className={`panel tg-pick tier-${tier}`}>
      <p className="tg-ladder-tier"><span className="ball" aria-hidden="true" />{g.tiers[tier].name}</p>
      <h4>{p.name}</h4>
      <p className="tg-maker">{p.maker}</p>
      <p>{p.why}</p>
      <dl>
        <dt>{g.labels.bestFor}</dt><dd>{p.bestFor}</dd>
        <dt>{g.labels.india}</dt><dd>{p.india}</dd>
        {p.watch && <><dt>{g.labels.watch}</dt><dd>{p.watch}</dd></>}
      </dl>
      <div className="tg-pick-links">
        {p.links.length === 0
          ? <Link className="btn btn-primary btn-sm" href={tables}>{g.makersCta} →</Link>
          : p.links.map((l, i) => (
            <a key={l.url} className={`btn btn-sm ${i === 0 ? 'btn-primary' : 'btn-ghost'}`} href={l.url} {...external}>{l.label} <span aria-hidden="true">↗</span></a>
          ))}
      </div>
    </article>
  );
}
