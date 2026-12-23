import { BRAND_ICONS } from '@/lib/brandIcons';

/**
 * Known social platforms with real brand identity.
 * `slug` keys into BRAND_ICONS (simple-icons). LinkedIn has no upstream glyph,
 * so it carries an explicit `color` + `initials` fallback.
 */
export interface BrandPlatform {
  slug: string;
  name: string;
  domains: string[];
  aliases: string[];
  quickPick?: boolean;
  color?: string;
  initials?: string;
}

export const BRAND_PLATFORMS: BrandPlatform[] = [
  { slug: 'instagram', name: 'Instagram', domains: ['instagram.com'], aliases: ['instagram', 'insta', 'ig', 'gram'], quickPick: true },
  { slug: 'tiktok', name: 'TikTok', domains: ['tiktok.com'], aliases: ['tiktok', 'tt'], quickPick: true },
  { slug: 'x', name: 'X (Twitter)', domains: ['x.com', 'twitter.com'], aliases: ['x', 'twitter', 'tweet'], quickPick: true },
  { slug: 'youtube', name: 'YouTube', domains: ['youtube.com', 'youtu.be'], aliases: ['youtube', 'yt'], quickPick: true },
  { slug: 'facebook', name: 'Facebook', domains: ['facebook.com', 'fb.com', 'fb.watch'], aliases: ['facebook', 'fb', 'face'], quickPick: true },
  { slug: 'snapchat', name: 'Snapchat', domains: ['snapchat.com'], aliases: ['snapchat', 'snap', 'sc'], quickPick: true },
  { slug: 'reddit', name: 'Reddit', domains: ['reddit.com', 'redd.it'], aliases: ['reddit'], quickPick: true },
  { slug: 'discord', name: 'Discord', domains: ['discord.com', 'discord.gg', 'discordapp.com'], aliases: ['discord'], quickPick: true },
  { slug: 'twitch', name: 'Twitch', domains: ['twitch.tv'], aliases: ['twitch'], quickPick: true },
  { slug: 'threads', name: 'Threads', domains: ['threads.net', 'threads.com'], aliases: ['threads'], quickPick: true },
  { slug: 'bluesky', name: 'Bluesky', domains: ['bsky.app'], aliases: ['bluesky', 'bsky', 'atproto'] },
  { slug: 'mastodon', name: 'Mastodon', domains: ['mastodon.social'], aliases: ['mastodon'] },
  { slug: 'linkedin', name: 'LinkedIn', domains: ['linkedin.com'], aliases: ['linkedin'], color: '#0A66C2', initials: 'in' },
  { slug: 'pinterest', name: 'Pinterest', domains: ['pinterest.com'], aliases: ['pinterest', 'pin'] },
  { slug: 'telegram', name: 'Telegram', domains: ['t.me', 'telegram.org', 'telegram.me'], aliases: ['telegram', 'tg'] },
  { slug: 'whatsapp', name: 'WhatsApp', domains: ['whatsapp.com', 'wa.me'], aliases: ['whatsapp', 'wa'] },
  { slug: 'wechat', name: 'WeChat', domains: ['wechat.com', 'weixin.qq.com'], aliases: ['wechat', 'weixin'] },
  { slug: 'qq', name: 'QQ', domains: ['qq.com'], aliases: ['qq'] },
  { slug: 'vk', name: 'VK', domains: ['vk.com', 'vk.ru'], aliases: ['vk', 'vkontakte'] },
  { slug: 'sinaweibo', name: 'Weibo', domains: ['weibo.com'], aliases: ['weibo', 'sinaweibo', 'sina'] },
  { slug: 'tumblr', name: 'Tumblr', domains: ['tumblr.com'], aliases: ['tumblr'] },
  { slug: 'quora', name: 'Quora', domains: ['quora.com'], aliases: ['quora'] },
  { slug: 'signal', name: 'Signal', domains: ['signal.org'], aliases: ['signal'] },
  { slug: 'line', name: 'LINE', domains: ['line.me'], aliases: ['line', 'lineapp'] },
];

export const QUICK_PLATFORMS: BrandPlatform[] = BRAND_PLATFORMS.filter((b) => b.quickPick);

const FALLBACK_COLORS = ['#7C9A82', '#D98E73', '#8A9BA8', '#B08968', '#7A7FA5', '#5F8D8B', '#C17C84', '#6B8F71'];

/** Lowercase alphanumerics only — the form aliases are compared in. */
export function normalizeKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function bySlug(slug: string): BrandPlatform | null {
  return BRAND_PLATFORMS.find((b) => b.slug === slug) ?? null;
}

/** Resolve a stored platform name to its brand definition, if known. */
export function brandForName(name: string): BrandPlatform | null {
  const key = normalizeKey(name);
  if (!key) return null;
  return (
    BRAND_PLATFORMS.find(
      (b) => normalizeKey(b.name) === key || b.slug === key || b.aliases.includes(key)
    ) ?? null
  );
}

/** Deterministic pleasant color for unknown platforms (stable per name). */
export function fallbackColorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

/** Best display color for a platform name (brand color, else fallback). */
export function platformColor(name: string): string {
  const def = brandForName(name);
  if (def?.color) return def.color;
  const icon = def ? BRAND_ICONS[def.slug] : undefined;
  if (icon) return icon.hex.toLowerCase() === '000000' ? '#26292B' : `#${icon.hex}`;
  return fallbackColorForName(name);
}

/** 1–2 letter monogram for the fallback badge. */
export function platformInitials(name: string): string {
  const def = brandForName(name);
  if (def?.initials) return def.initials;
  const clean = name.replace(/^@+/, '').trim();
  return (clean.charAt(0) || '?').toUpperCase();
}

/** Pull a bare hostname out of a pasted link; null when the input has no host. */
export function extractHost(raw: string): string | null {
  if (/\s/.test(raw)) return null;
  const noScheme = raw.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '').replace(/^\/\//, '');
  const hostPart = noScheme.split(/[/?#]/)[0];
  if (!hostPart.includes('.')) return null;
  let host = hostPart.toLowerCase().replace(/^www\./, '');
  host = host.split('@').pop() ?? host;
  host = host.split(':')[0];
  return host || null;
}

function matchByDomain(host: string): BrandPlatform | null {
  const exact = BRAND_PLATFORMS.find((b) => b.domains.includes(host));
  if (exact) return exact;
  const suffix = BRAND_PLATFORMS.find((b) => b.domains.some((d) => host.endsWith(`.${d}`)));
  if (suffix) return suffix;
  if (host.startsWith('mastodon.')) return bySlug('mastodon');
  if (host.startsWith('pinterest.')) return bySlug('pinterest');
  return null;
}

function fallbackDisplayName(raw: string, host: string | null): string {
  if (host) {
    const label = host.split('.')[0];
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  return raw.replace(/^@+/, '').trim().replace(/\s+/g, ' ');
}

export type DetectionSource = 'link' | 'alias' | 'fallback';

export interface PlatformResolution {
  /** Canonical name to store on the plan, e.g. "TikTok" */
  name: string;
  slug: string | null;
  color: string;
  source: DetectionSource;
  /** The hostname or text that matched, when applicable */
  matchedBy: string | null;
}

/**
 * Resolve free-form input — a name ("insta"), a profile link
 * ("https://www.tiktok.com/@me"), or anything else — to a platform.
 * Returns null only for empty input.
 */
export function detectPlatform(input: string): PlatformResolution | null {
  const raw = input.trim();
  if (!raw) return null;

  const host = extractHost(raw);
  if (host) {
    const def = matchByDomain(host);
    if (def) {
      return { name: def.name, slug: def.slug, color: platformColor(def.name), source: 'link', matchedBy: host };
    }
  }

  const key = normalizeKey(raw);
  const byKey = BRAND_PLATFORMS.find((b) => normalizeKey(b.name) === key || b.aliases.includes(key));
  if (byKey) {
    return {
      name: byKey.name,
      slug: byKey.slug,
      color: platformColor(byKey.name),
      source: host ? 'link' : 'alias',
      matchedBy: host ?? raw,
    };
  }

  // Multi-word input ("tiktok app", "my insta"): first matching token wins.
  const tokens = raw.split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (tokens.length > 1) {
    for (const token of tokens) {
      const tk = normalizeKey(token);
      const def = BRAND_PLATFORMS.find((b) => normalizeKey(b.name) === tk || b.aliases.includes(tk));
      if (def) {
        return { name: def.name, slug: def.slug, color: platformColor(def.name), source: 'alias', matchedBy: token };
      }
    }
  }

  const name = fallbackDisplayName(raw, host);
  if (!name) return null;
  return { name, slug: null, color: fallbackColorForName(name), source: 'fallback', matchedBy: host };
}
