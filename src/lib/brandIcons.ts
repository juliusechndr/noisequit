import {
  siInstagram,
  siTiktok,
  siX,
  siYoutube,
  siFacebook,
  siSnapchat,
  siReddit,
  siDiscord,
  siTwitch,
  siThreads,
  siBluesky,
  siMastodon,
  siPinterest,
  siTelegram,
  siWhatsapp,
  siWechat,
  siQq,
  siVk,
  siSinaweibo,
  siTumblr,
  siQuora,
  siSignal,
  siLine,
} from 'simple-icons';

export interface BrandIconData {
  /** SVG path data (viewBox 0 0 24 24) */
  path: string;
  /** Brand hex without '#', e.g. "FF0069" */
  hex: string;
}

/**
 * Bundled brand glyphs from simple-icons (CC0), keyed by slug.
 * Only the brands we support are imported, so Rollup tree-shakes the rest.
 * LinkedIn is intentionally absent (removed upstream) — it gets a brand-color
 * fallback instead. See PLATFORMS in lib/platforms.ts.
 */
export const BRAND_ICONS: Record<string, BrandIconData> = {
  instagram: { path: siInstagram.path, hex: siInstagram.hex },
  tiktok: { path: siTiktok.path, hex: siTiktok.hex },
  x: { path: siX.path, hex: siX.hex },
  youtube: { path: siYoutube.path, hex: siYoutube.hex },
  facebook: { path: siFacebook.path, hex: siFacebook.hex },
  snapchat: { path: siSnapchat.path, hex: siSnapchat.hex },
  reddit: { path: siReddit.path, hex: siReddit.hex },
  discord: { path: siDiscord.path, hex: siDiscord.hex },
  twitch: { path: siTwitch.path, hex: siTwitch.hex },
  threads: { path: siThreads.path, hex: siThreads.hex },
  bluesky: { path: siBluesky.path, hex: siBluesky.hex },
  mastodon: { path: siMastodon.path, hex: siMastodon.hex },
  pinterest: { path: siPinterest.path, hex: siPinterest.hex },
  telegram: { path: siTelegram.path, hex: siTelegram.hex },
  whatsapp: { path: siWhatsapp.path, hex: siWhatsapp.hex },
  wechat: { path: siWechat.path, hex: siWechat.hex },
  qq: { path: siQq.path, hex: siQq.hex },
  vk: { path: siVk.path, hex: siVk.hex },
  sinaweibo: { path: siSinaweibo.path, hex: siSinaweibo.hex },
  tumblr: { path: siTumblr.path, hex: siTumblr.hex },
  quora: { path: siQuora.path, hex: siQuora.hex },
  signal: { path: siSignal.path, hex: siSignal.hex },
  line: { path: siLine.path, hex: siLine.hex },
};
