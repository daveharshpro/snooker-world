/**
 * Where the Videos and Social pages get their content.
 *
 * Only official bodies, broadcasters and genuine creators: channels that re-upload
 * TV coverage without permission are deliberately left out.
 * Every account can be switched off on /admin/sources.
 */

/** Who is posting. Used for the Social tabs; videos carry it too. */
export type Group = 'players' | 'official' | 'media' | 'coaching';

export interface YouTubeChannel {
  slug: string; name: string; channelId: string; region: 'india' | 'global'; group: Group;
  /** Channel also covers other sports, so each video is checked for snooker. */
  mixed?: boolean;
}

export const CHANNELS: YouTubeChannel[] = [
  { slug: 'yt-wst', name: 'WST', channelId: 'UC5lTEvtwu6SR3LMSmU9VZ2Q', region: 'global', group: 'official' },
  { slug: 'yt-wpbsa', name: 'WPBSA', channelId: 'UC2hoNrZFk6ydVKbKygDphFQ', region: 'global', group: 'official' },
  { slug: 'yt-ibsf', name: 'IBSF TV', channelId: 'UC237Yn6esqq2KeUquIUAXZw', region: 'global', group: 'official' },
  { slug: 'yt-bsfi', name: 'BSFI (Billiards & Snooker Federation of India)', channelId: 'UCcfPwCbpk6NANDEyzqfMVUA', region: 'india', group: 'official' },
  { slug: 'yt-upbsa', name: 'UPBSA TV', channelId: 'UCLZeg6E4NSvOMuExk8U8BJQ', region: 'india', group: 'official' },
  { slug: 'yt-world-billiards', name: 'World Billiards', channelId: 'UCwan1g_8gB4c4gL0o8xVl1Q', region: 'global', group: 'official' },
  { slug: 'yt-tnt-snooker', name: 'TNT Sports Snooker', channelId: 'UCexJsWmC7rvfRaqK8MF3JFA', region: 'global', group: 'media' },
  { slug: 'yt-matchroom', name: 'Matchroom Multi Sport', channelId: 'UCQ8cM7o5Gu9l9G3fDP5Xpsg', region: 'global', group: 'media', mixed: true },
  { slug: 'yt-snookerhq', name: 'SnookerHQ', channelId: 'UCP4l20fEvsOP4S_3L4UAUdg', region: 'global', group: 'media' },
  { slug: 'yt-talking-snooker', name: 'Talking Snooker', channelId: 'UCGO9NKMe-QcoJqwRiiDF81g', region: 'global', group: 'media' },
  { slug: 'yt-shaun-murphy', name: 'Shaun Murphy Snooker', channelId: 'UCd0s35kgCwudqwfmq-zmU4Q', region: 'global', group: 'players' },
  { slug: 'yt-barry-stark', name: 'Barry Stark Snooker Coach', channelId: 'UCDQiSi2iaA-FWw1J-cf8c6Q', region: 'global', group: 'coaching' },
  { slug: 'yt-snooker-gym', name: 'The Snooker Gym', channelId: 'UCqyXIYMLnnnSvTvJP8bt9jQ', region: 'global', group: 'coaching' },
];

export interface BlueskyAccount {
  slug: string; name: string; handle: string; region: 'india' | 'global'; group: Group;
  /** Also posts about other things, so each post is checked for snooker. */
  mixed?: boolean;
}

export const BLUESKY: BlueskyAccount[] = [
  { slug: 'bsky-wst', name: 'WST', handle: 'wearewst.bsky.social', region: 'global', group: 'official' },
  { slug: 'bsky-reanne-evans', name: 'Reanne Evans MBE', handle: 'reannembe.bsky.social', region: 'global', group: 'players', mixed: true },
  { slug: 'bsky-snookerorg', name: 'snooker.org', handle: 'snookerorg.bsky.social', region: 'global', group: 'media' },
  { slug: 'bsky-snookerhq', name: 'SnookerHQ (David Caulfield)', handle: 'snookerhq.com', region: 'global', group: 'media', mixed: true },
  { slug: 'bsky-totally-snookered', name: 'Totally Snookered', handle: 'totallysnookered.bsky.social', region: 'global', group: 'media' },
  { slug: 'bsky-snooker-chat', name: 'Snooker Chat', handle: 'snooker-chat.bsky.social', region: 'global', group: 'media' },
  { slug: 'bsky-lucre-snooker', name: 'Lucre Snooker', handle: 'lucresnooker.bsky.social', region: 'global', group: 'media', mixed: true },
];

/** Posts added by staff on /admin/social are filed under one source per platform. */
export const CURATED_PLATFORMS = {
  instagram: { name: 'Instagram', homepage: 'https://www.instagram.com' },
  x: { name: 'X', homepage: 'https://x.com' },
  facebook: { name: 'Facebook', homepage: 'https://www.facebook.com' },
  tiktok: { name: 'TikTok', homepage: 'https://www.tiktok.com' },
  youtube: { name: 'YouTube', homepage: 'https://www.youtube.com' },
} as const;
export type CuratedPlatform = keyof typeof CURATED_PLATFORMS;
