import type { AppAction, CheckIn, ScreenLog, TriggerKind, UrgeEvent } from '@/types';
import { isAllowedWeekday } from '@/lib/streak';

export const TRIGGER_OPTIONS: { value: TriggerKind; label: string }[] = [
  { value: 'boredom', label: 'Boredom' },
  { value: 'stress', label: 'Stress' },
  { value: 'habit', label: 'Habit / autopilot' },
  { value: 'notification', label: 'Notification' },
  { value: 'social', label: 'Someone mentioned it' },
  { value: 'tired', label: 'Tired / low energy' },
  { value: 'other', label: 'Something else' },
];

export function triggerLabel(value: string): string {
  return TRIGGER_OPTIONS.find((t) => t.value === value)?.label ?? value;
}

export const REPLACEMENT_PRESETS: string[] = [
  'Walk around the block',
  'Make tea or coffee',
  'Take a shower',
  'Stretch for two minutes',
  'Text or call a person',
  'Put the phone in another room',
  'Listen to music — no feed',
];

export const APP_ACTION_DEFS: { value: AppAction; label: string; blurb: string }[] = [
  { value: 'delete', label: 'Delete app', blurb: 'Remove it entirely. Browser-only if desperate.' },
  { value: 'browser', label: 'Browser only', blurb: 'No app icon, no push. Friction on every open.' },
  { value: 'timebox', label: 'Time-box it', blurb: 'Keep the app, OS-level daily limit applies.' },
  { value: 'keep', label: 'Keep for now', blurb: 'No change this round. Revisit at the weekly review.' },
];

export function appActionLabel(action: AppAction): string {
  return APP_ACTION_DEFS.find((a) => a.value === action)?.label ?? action;
}

export interface SetupGuideItem {
  key: string;
  title: string;
  why: string;
  android: string[];
  ios: string[];
}

/** Global friction-setup items, with per-OS step guides. Per-platform items are generated in the Plan page. */
export const SETUP_GUIDE_ITEMS: SetupGuideItem[] = [
  {
    key: 'os_limits',
    title: 'Set limits in your phone OS',
    why: 'Limits enforced by the phone beat willpower. This also gives you real usage numbers.',
    android: [
      'Open Settings → Digital Wellbeing & parental controls',
      'Tap the app timer circle for each social app',
      'Set a daily limit near your taper target, then tap Done',
    ],
    ios: [
      'Open Settings → Screen Time (turn it on if needed)',
      'Tap App Limits → Add Limit → pick social apps',
      'Set the daily allowance, then name it and tap Next',
    ],
  },
  {
    key: 'notifications_off',
    title: 'Turn off social notifications',
    why: 'Most "urges" are manufactured by badges and push alerts. Silence the triggers.',
    android: [
      'Settings → Apps → see all apps → pick the social app',
      'Tap Notifications and switch everything off (or keep only direct messages)',
    ],
    ios: [
      'Settings → Notifications → pick the social app',
      'Turn off Allow Notifications (or keep DMs only under the options below)',
    ],
  },
  {
    key: 'home_screen',
    title: 'Remove social apps from your home screen',
    why: 'Out of sight, out of autopilot. Opening a folder breaks the habit loop.',
    android: [
      'Long-press the app icon and choose Remove (or drag to Uninstall if deleting)',
      'If keeping the app, bury it in the app drawer or a renamed folder',
    ],
    ios: [
      'Long-press the icon → Remove App → Remove from Home Screen (keeps it in the App Library)',
      'Find it via search only when a scheduled window allows it',
    ],
  },
  {
    key: 'log_out_desktop',
    title: 'Log out of feeds on your computer browser',
    why: 'Desktop feeds undo weekday detoxes. Logged-out = friction every single time.',
    android: [
      'On Chrome, visit each site and log out; also remove saved passwords for those sites',
      'Delete home-screen shortcuts/bookmarks to the feeds',
    ],
    ios: [
      'In Safari, log out on each site and delete saved passwords (Settings → Passwords)',
      'Remove bookmarks and home-screen web shortcuts to social sites',
    ],
  },
  {
    key: 'grayscale',
    title: 'Try grayscale display',
    why: 'Color is a slot machine. Black-and-white feeds are noticeably less sticky.',
    android: [
      'Settings → Digital Wellbeing → Bedtime mode can force grayscale at night',
      'Or enable Developer options → Color space → Monochrome (advanced)',
    ],
    ios: [
      'Settings → Accessibility → Display & Text Size → Color Filters → Grayscale',
      'Optionally assign it to the Accessibility Shortcut (triple-click side button)',
    ],
  },
  {
    key: 'charge_outside',
    title: 'Charge your phone outside the bedroom',
    why: 'The highest-risk scroll window is the first and last 30 minutes in bed.',
    android: [
      'Pick a charging spot outside the bedroom (kitchen, hallway)',
      'Use it every night for a week; set a cheap alarm clock if needed',
    ],
    ios: [
      'Pick a charging spot outside the bedroom (kitchen, hallway)',
      'Use it every night for a week; set a cheap alarm clock if needed',
    ],
  },
];

/** Setup-check key for a per-platform action item. */
export function platformCheckKey(platform: string, part: string): string {
  return `app:${platform}:${part}`;
}

export interface WeekStats {
  weekStart: string;
  followed: number;
  slipped: number;
  plannedBreaks: number;
  /** followed / (followed + slipped), 0..1; null when no decided days */
  adherence: number | null;
  loggedDays: number;
  avgMinutes: number | null;
  totalMinutes: number;
  urgeCount: number;
  rodeOut: number;
  triggerCounts: Record<string, number>;
  topTrigger: string | null;
}

/**
 * Pure weekly aggregation for the Review tab. Allowed (schedule) days are
 * excluded from adherence, exactly as the streak engine treats them.
 */
export function computeWeekStats(input: {
  checkins: CheckIn[];
  logs: ScreenLog[];
  urges: UrgeEvent[];
  weekStart: string;
  today: string;
  allowedDays?: number[];
}): WeekStats {
  const { checkins, logs, urges, weekStart, today, allowedDays } = input;
  const inWeek = (d: string) => d >= weekStart && d <= today;

  let followed = 0;
  let slipped = 0;
  let plannedBreaks = 0;
  for (const c of checkins) {
    if (!c.status || !inWeek(c.date) || isAllowedWeekday(c.date, allowedDays)) continue;
    if (c.status === 'success') followed += 1;
    else if (c.status === 'slip') slipped += 1;
    else plannedBreaks += 1;
  }

  const weekLogs = logs.filter((l) => inWeek(l.date));
  const totalMinutes = weekLogs.reduce((s, l) => s + l.totalMinutes, 0);

  const weekUrges = urges.filter((u) => inWeek(u.date));
  const triggerCounts: Record<string, number> = {};
  for (const u of weekUrges) triggerCounts[u.trigger] = (triggerCounts[u.trigger] ?? 0) + 1;
  const topEntry = Object.entries(triggerCounts).sort((a, b) => b[1] - a[1])[0];

  const decided = followed + slipped;
  return {
    weekStart,
    followed,
    slipped,
    plannedBreaks,
    adherence: decided === 0 ? null : followed / decided,
    loggedDays: weekLogs.length,
    avgMinutes: weekLogs.length === 0 ? null : Math.round(totalMinutes / weekLogs.length),
    totalMinutes,
    urgeCount: weekUrges.length,
    rodeOut: weekUrges.filter((u) => u.outcome === 'rode_out').length,
    triggerCounts,
    topTrigger: topEntry ? topEntry[0] : null,
  };
}
