import { describe, expect, it } from 'vitest';
import { brandForName, detectPlatform, extractHost, platformColor } from '../platforms';

describe('extractHost', () => {
  it('pulls the hostname out of links', () => {
    expect(extractHost('https://www.instagram.com/p/abc')).toBe('instagram.com');
    expect(extractHost('tiktok.com/@me')).toBe('tiktok.com');
    expect(extractHost('https://bsky.app/profile/x')).toBe('bsky.app');
  });

  it('returns null for plain names and phrases', () => {
    expect(extractHost('insta')).toBeNull();
    expect(extractHost('hello world')).toBeNull();
    expect(extractHost('@someuser')).toBeNull();
  });
});

describe('detectPlatform — link detection', () => {
  it('recognizes profile links by hostname', () => {
    expect(detectPlatform('https://www.tiktok.com/@me')?.name).toBe('TikTok');
    expect(detectPlatform('tiktok.com/@me')?.slug).toBe('tiktok');
    expect(detectPlatform('https://www.tiktok.com/@me')?.source).toBe('link');
    expect(detectPlatform('bsky.app/profile/x')?.name).toBe('Bluesky');
    expect(detectPlatform('x.com/user')?.name).toBe('X (Twitter)');
    expect(detectPlatform('twitter.com/user')?.name).toBe('X (Twitter)');
  });

  it('handles subdomains and short links', () => {
    expect(detectPlatform('m.youtube.com/watch?v=1')?.name).toBe('YouTube');
    expect(detectPlatform('youtu.be/abc123')?.name).toBe('YouTube');
    expect(detectPlatform('discord.gg/invite')?.name).toBe('Discord');
    expect(detectPlatform('t.me/channel')?.name).toBe('Telegram');
  });

  it('prefers exact domain matches over suffixes', () => {
    // weixin.qq.com is WeChat's domain; qq.com alone is QQ
    expect(detectPlatform('weixin.qq.com/profile')?.name).toBe('WeChat');
    expect(detectPlatform('qq.com/profile')?.name).toBe('QQ');
  });

  it('detects icon-less brands too', () => {
    const r = detectPlatform('linkedin.com/in/someone');
    expect(r?.name).toBe('LinkedIn');
    expect(r?.slug).toBe('linkedin');
    expect(r?.color).toBe('#0A66C2');
  });
});

describe('detectPlatform — name & alias detection', () => {
  it('recognizes common aliases case-insensitively', () => {
    expect(detectPlatform('INSTA')?.name).toBe('Instagram');
    expect(detectPlatform('ig')?.name).toBe('Instagram');
    expect(detectPlatform('tt')?.name).toBe('TikTok');
    expect(detectPlatform('yt')?.name).toBe('YouTube');
    expect(detectPlatform('fb')?.name).toBe('Facebook');
    expect(detectPlatform('twitter')?.name).toBe('X (Twitter)');
  });

  it('marks name matches as alias detections', () => {
    expect(detectPlatform('insta')?.source).toBe('alias');
    expect(detectPlatform('Bluesky')?.name).toBe('Bluesky');
    expect(detectPlatform('Reddit')?.source).toBe('alias');
  });
});

describe('detectPlatform — fallback', () => {
  it('keeps unknown typed names as custom platforms', () => {
    const r = detectPlatform('MyForum');
    expect(r?.name).toBe('MyForum');
    expect(r?.slug).toBeNull();
    expect(r?.source).toBe('fallback');
    expect(r?.color).toBe(platformColor('MyForum'));
  });

  it('derives a display name from unknown links', () => {
    const r = detectPlatform('myforum.com/community');
    expect(r?.name).toBe('Myforum');
    expect(r?.slug).toBeNull();
    expect(r?.source).toBe('fallback');
  });

  it('returns null for empty input', () => {
    expect(detectPlatform('')).toBeNull();
    expect(detectPlatform('   ')).toBeNull();
  });
});

describe('brandForName', () => {
  it('resolves canonical names, aliases, and slugs', () => {
    expect(brandForName('Instagram')?.slug).toBe('instagram');
    expect(brandForName('insta')?.slug).toBe('instagram');
    expect(brandForName('tiktok')?.slug).toBe('tiktok');
    expect(brandForName('X (Twitter)')?.slug).toBe('x');
    expect(brandForName('Bluesky')?.slug).toBe('bluesky');
  });

  it('returns null for unknown platforms', () => {
    expect(brandForName('WhateverApp')).toBeNull();
  });
});
