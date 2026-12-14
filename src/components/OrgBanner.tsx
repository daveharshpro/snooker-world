import { ORGS, type Org } from '@/lib/news/orgs';

/** "Showing WPBSA only · Show everything", on any page the header flags filter. */
export function OrgBanner({ org, path, text, allLabel }: { org?: Org; path: string; text: (code: string) => string; allLabel: string }) {
  if (!org) return null;
  const o = ORGS[org];
  return (
    <div className="org-banner">
      <img src={o.logo} alt="" width={o.width} height={o.height} />
      <p><b>{text(o.code)}</b><span lang="en">{o.name}</span></p>
      <a className="btn btn-ghost" href={`${path}${path.includes('?') ? '&' : '?'}org=all`}>{allLabel}</a>
    </div>
  );
}
