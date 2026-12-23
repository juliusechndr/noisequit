import { BRAND_ICONS } from '@/lib/brandIcons';
import { brandForName, platformColor, platformInitials } from '@/lib/platforms';
import { cx } from '@/lib/cx';

interface PlatformIconProps {
  name: string;
  size?: number;
  className?: string;
}

/**
 * Real brand glyph (official color) for known platforms; a deterministic
 * colored monogram badge for anything else. Purely name-driven, so it works
 * identically for built-in brands and user-added custom platforms.
 */
export function PlatformIcon({ name, size = 16, className }: PlatformIconProps) {
  const def = brandForName(name);
  const icon = def ? BRAND_ICONS[def.slug] : undefined;

  if (icon) {
    // Pure-black brands (X, TikTok, Threads) follow the text color so they
    // stay visible in dark mode.
    const fill = icon.hex.toLowerCase() === '000000' ? 'currentColor' : `#${icon.hex}`;
    return (
      <span className={cx('inline-flex shrink-0 items-center', className)} aria-hidden="true">
        <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} aria-hidden="true">
          <path d={icon.path} />
        </svg>
      </span>
    );
  }

  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white', className)}
      style={{
        width: size,
        height: size,
        backgroundColor: platformColor(name),
        fontSize: Math.max(8, size * 0.55),
        lineHeight: 1,
      }}
      aria-hidden="true"
    >
      {platformInitials(name)}
    </span>
  );
}
