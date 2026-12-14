/**
 * The governing bodies a reader can filter the news by, using the flags at the top.
 * A story belongs to a body if the body published it, or it names the body.
 */
export const ORGS = {
  wpbsa: {
    code: 'WPBSA', name: 'World Professional Billiards and Snooker Association',
    logo: '/flags/wpbsa.png', width: 45, height: 40,
    sources: ['wpbsa', 'yt-wpbsa', 'yt-wst', 'bsky-wst'],
    pattern: '\\mWPBSA\\M|World Professional Billiards (and|&) Snooker Association',
    // Tournaments: the professional tour, Q School, and events run by WPBSA, WST or the
    // World Snooker Federation (WPBSA's amateur body).
    levels: ['professional_tour', 'q_school'],
    // Also WPBSA's own tours for seniors, women and players with disabilities.
    organisers: '\\mWPBSA\\M|World Snooker (Tour|Federation)|World Seniors Snooker|World Women.?s Snooker|World Disability Billiards',
    indianBodies: false,
  },
  ibsf: {
    code: 'IBSF', name: 'International Billiards & Snooker Federation',
    logo: '/flags/ibsf.png', width: 40, height: 40,
    // IBSF's announcements are read from the World Confederation of Billiards Sports
    // (wcbs), because ibsf.info had spam injected into it when checked on 11 Dec 2026.
    sources: ['wcbs', 'ibsf', 'yt-ibsf'],
    pattern: '\\mIBSF\\M|International Billiards (and|&) Snooker Federation',
    // Tournaments: events run by IBSF, WCBS, the continental confederations, and IBSF's
    // member federations: BSFI and the Indian state associations under it.
    levels: [],
    organisers: '\\mIBSF\\M|International Billiards|World Confederation of Billiards|Asian Confederation|European Billiards|\\mBSFI\\M|Billiards (and|&) Snooker Federation of India',
    indianBodies: true,
  },
};

export type Org = keyof typeof ORGS;
export const isOrg = (x: unknown): x is Org => typeof x === 'string' && Object.hasOwn(ORGS, x);
