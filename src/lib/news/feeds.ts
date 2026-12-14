/**
 * Where snooker news comes from. All are public feeds that need no API key.
 *
 * `snookerOnly`  every entry is about snooker; otherwise we filter by keyword.
 * `official`     the source row is managed by config/sources.yaml and is only read
 *                after a staff member has checked it in /admin/sources.
 */
export interface Feed {
  slug: string;
  name: string;
  kind: 'news_outlet' | 'snooker_site' | 'news_aggregator' | 'official_body';
  homepage: string;
  url: string;
  region: 'india' | 'global';
  snookerOnly?: boolean;
  official?: boolean;
  format?: 'rss' | 'gdelt' | 'wordpress';
  /** For bodies that post rarely, keep older stories than usual. */
  maxAgeDays?: number;
}

export const FEEDS: Feed[] = [
  { slug: 'bbc-sport', name: 'BBC Sport', kind: 'news_outlet', region: 'global', snookerOnly: true,
    homepage: 'https://www.bbc.co.uk/sport/snooker', url: 'https://feeds.bbci.co.uk/sport/snooker/rss.xml' },
  { slug: 'guardian', name: 'The Guardian', kind: 'news_outlet', region: 'global', snookerOnly: true,
    homepage: 'https://www.theguardian.com/sport/snooker', url: 'https://www.theguardian.com/sport/snooker/rss' },
  { slug: 'metro-uk', name: 'Metro', kind: 'news_outlet', region: 'global', snookerOnly: true,
    homepage: 'https://metro.co.uk/tag/snooker/', url: 'https://metro.co.uk/tag/snooker/feed/' },
  { slug: 'snookerhq', name: 'SnookerHQ', kind: 'snooker_site', region: 'global', snookerOnly: true,
    homepage: 'https://snookerhq.com', url: 'https://snookerhq.com/feed/' },
  { slug: 'telangana-today', name: 'Telangana Today', kind: 'news_outlet', region: 'india', snookerOnly: true,
    homepage: 'https://telanganatoday.com', url: 'https://telanganatoday.com/tag/snooker/feed' },
  { slug: 'telangana-today', name: 'Telangana Today', kind: 'news_outlet', region: 'india', snookerOnly: true,
    homepage: 'https://telanganatoday.com', url: 'https://telanganatoday.com/tag/pankaj-advani/feed' },
  { slug: 'the-hindu', name: 'The Hindu', kind: 'news_outlet', region: 'india',
    homepage: 'https://www.thehindu.com', url: 'https://www.thehindu.com/sport/other-sports/feeder/default.rss' },
  // Worldwide index of online news. Each story is credited to its own publisher.
  { slug: 'gdelt', name: 'GDELT Project', kind: 'news_aggregator', region: 'global', format: 'gdelt',
    homepage: 'https://www.gdeltproject.org',
    url: 'https://api.gdeltproject.org/api/v2/doc/doc?query=snooker%20sourcelang:english&mode=artlist&format=json&maxrecords=150&sort=datedesc&timespan=2weeks' },
  { slug: 'wpbsa', name: 'WPBSA', kind: 'official_body', region: 'global', snookerOnly: true, official: true,
    homepage: 'https://www.wpbsa.com', url: 'https://www.wpbsa.com/feed/' },
  { slug: 'wpbsa', name: 'WPBSA', kind: 'official_body', region: 'global', snookerOnly: true, official: true,
    homepage: 'https://www.wpbsa.com', url: 'https://www.wpbsa.com/feed/?paged=2' },
  { slug: 'wpbsa', name: 'WPBSA', kind: 'official_body', region: 'global', snookerOnly: true, official: true,
    homepage: 'https://www.wpbsa.com', url: 'https://www.wpbsa.com/feed/?paged=3' },
  // IBSF announcements, as published by the World Confederation of Billiards Sports.
  { slug: 'wcbs', name: 'WCBS (IBSF announcements)', kind: 'official_body', region: 'global', snookerOnly: true, official: true,
    format: 'wordpress', maxAgeDays: 1100,
    homepage: 'https://wcbs.sport', url: 'https://wcbs.sport/wp-json/wp/v2/posts?search=IBSF&per_page=30&_embed=wp:featuredmedia' },
  { slug: 'wsf', name: 'World Snooker Federation', kind: 'official_body', region: 'global', snookerOnly: true, official: true,
    homepage: 'https://worldsnookerfederation.org', url: 'https://worldsnookerfederation.org/feed/' },
  { slug: 'ebsa', name: 'EBSA', kind: 'official_body', region: 'global', snookerOnly: true, official: true,
    homepage: 'https://www.ebsa.tv', url: 'https://www.ebsa.tv/feed/' },
];
