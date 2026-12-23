export interface Platform {
  name: string;
  emoji: string;
}

export const PLATFORMS: Platform[] = [
  { name: 'Instagram', emoji: '📸' },
  { name: 'TikTok', emoji: '🎵' },
  { name: 'X (Twitter)', emoji: '🐦' },
  { name: 'YouTube', emoji: '▶️' },
  { name: 'Facebook', emoji: '👥' },
  { name: 'Snapchat', emoji: '👻' },
  { name: 'Reddit', emoji: '👾' },
  { name: 'Discord', emoji: '🎮' },
  { name: 'Twitch', emoji: '🎧' },
  { name: 'Threads', emoji: '🧵' },
];

export function platformEmoji(name: string): string {
  return PLATFORMS.find((p) => p.name === name)?.emoji ?? '📱';
}
