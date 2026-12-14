import 'server-only';
import { cookies } from 'next/headers';
import { isOrg, type Org } from './news/orgs';

/** The governing body chosen with the header flags: from ?org= on this request, else the saved cookie. */
export async function chosenOrg(sp?: Record<string, string | string[] | undefined>): Promise<Org | undefined> {
  const q = sp?.org;
  const v = typeof q === 'string' ? q : (await cookies()).get('org')?.value;
  return isOrg(v) ? v : undefined;
}
