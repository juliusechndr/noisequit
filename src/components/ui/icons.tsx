import type { ReactNode, SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function Icon({ children, ...props }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {children}
    </svg>
  );
}

export const IconHome = (p: IconProps) => (
  <Icon {...p}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5 9.5V21h14V9.5" />
    <path d="M9.5 21v-6h5v6" />
  </Icon>
);

export const IconClock = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </Icon>
);

export const IconJournal = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 21.5z" />
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    <path d="M9 7.5h6M9 11h4" />
  </Icon>
);

export const IconStats = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20h16" />
    <path d="M7 20v-6M12 20V6M17 20v-9" />
  </Icon>
);

export const IconMore = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </Icon>
);

export const IconFlame = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3c.5 3-1.5 4.5-2.5 6C8 11 7 12.5 7 15a5 5 0 0 0 10 0c0-1.5-.5-2.5-1-3.5-.5 1-1.5 1.5-2 1.5.5-2.5-.5-6-2-10z" />
  </Icon>
);

export const IconCheck = (p: IconProps) => (
  <Icon {...p}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Icon>
);

export const IconX = (p: IconProps) => (
  <Icon {...p}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const IconSnowflake = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" />
    <path d="M9.5 5 12 7l2.5-2M9.5 19 12 17l2.5 2" />
    <path d="m5.5 10.5 1 2.7-2.7 1M18.5 13.5l-1-2.7 2.7-1" />
  </Icon>
);

export const IconPlus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

export const IconMinus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 12h14" />
  </Icon>
);

export const IconChevronLeft = (p: IconProps) => (
  <Icon {...p}>
    <path d="m14.5 6-6 6 6 6" />
  </Icon>
);

export const IconChevronRight = (p: IconProps) => (
  <Icon {...p}>
    <path d="m9.5 6 6 6-6 6" />
  </Icon>
);

export const IconTrash = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" />
    <path d="M10 11v5M14 11v5" />
  </Icon>
);

export const IconDownload = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3v11M7.5 10.5 12 14.5l4.5-4" />
    <path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </Icon>
);

export const IconUpload = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 14.5v-11M7.5 7.5 12 3.5l4.5 4" />
    <path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </Icon>
);

export const IconSun = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="4" />
    <path d="M12 2.5V5M12 19v2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M2.5 12H5M19 12h2.5M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8" />
  </Icon>
);

export const IconMoon = (p: IconProps) => (
  <Icon {...p}>
    <path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z" />
  </Icon>
);

export const IconMonitor = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3" y="4.5" width="18" height="12" rx="2" />
    <path d="M9 20.5h6M12 16.5v4" />
  </Icon>
);

export const IconTrophy = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
    <path d="M7 5.5H4.5v1A3.5 3.5 0 0 0 7.5 10M17 5.5h2.5v1a3.5 3.5 0 0 1-3 3.5" />
    <path d="M9.5 20.5h5M12 14v6.5" />
  </Icon>
);

export const IconEdit = (p: IconProps) => (
  <Icon {...p}>
    <path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z" />
    <path d="m13.5 6.5 3 3" />
  </Icon>
);

export const IconLock = (p: IconProps) => (
  <Icon {...p}>
    <rect x="5" y="10.5" width="14" height="9.5" rx="2" />
    <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
  </Icon>
);

export const IconPause = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.5 5v14M14.5 5v14" />
  </Icon>
);

export const IconLeaf = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 19C5 9 12 4 20 4c0 8-5 15-15 15z" />
    <path d="M5 19c3-6 7-9 11-11" />
  </Icon>
);

export const IconLogo = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 3.5v7" />
    <path d="M7.8 7.2a6 6 0 1 0 8.4 0" />
  </Icon>
);

export const IconCalendar = (p: IconProps) => (
  <Icon {...p}>
    <rect x="3.5" y="5" width="17" height="16" rx="2.5" />
    <path d="M8 3v4M16 3v4M3.5 9.8h17" />
    <path d="M12 12.5v4M10 14.5h4" />
  </Icon>
);

export const IconBan = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="m6 6 12 12" />
  </Icon>
);

export const IconWave = (p: IconProps) => (
  <Icon {...p}>
    <path d="M2 9c2.2-2.8 4.4-2.8 6.7 0 2.3 2.8 4.5 2.8 6.7 0 2.2-2.8 4.4-2.8 6.7 0" />
    <path d="M2 15c2.2-2.8 4.4-2.8 6.7 0 2.3 2.8 4.5 2.8 6.7 0 2.2-2.8 4.4-2.8 6.7 0" />
  </Icon>
);

export const IconSprout = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 21v-7.5" />
    <path d="M12 13.5c0-3.6-2.6-5.8-6.2-5.8 0 3.6 2.6 5.8 6.2 5.8z" />
    <path d="M12 10.5c0-3.6 2.6-5.8 6.2-5.8 0 3.6-2.6 5.8-6.2 5.8z" />
    <path d="M5 21h14" />
  </Icon>
);

export const IconLeafFall = (p: IconProps) => (
  <Icon {...p}>
    <path d="M7 17C7 10 12 5.5 19 5c.5 7-4 12-11 12" />
    <path d="M7 17c1.2-3.6 3.4-6 6.5-7.8" />
    <path d="M8.5 21.5c2.5-1.3 4.8-1.4 7-.3" />
  </Icon>
);

export const IconMountain = (p: IconProps) => (
  <Icon {...p}>
    <path d="m3 19 6.5-11 3.8 5.6L15.5 10 21 19z" />
    <path d="m8.2 10.2 1.3 1.8 1.4-1.4" />
  </Icon>
);

export const IconMedal = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="10" r="5.5" />
    <path d="m9 10 2 2 4-4.5" />
    <path d="M8.8 14.4 6.8 20.8l3.2-1.8 2 1.8 2-1.8 3.2 1.8-2-6.4" />
  </Icon>
);

export const IconFlag = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5 21V3.5" />
    <path d="M5 4c2.8-1.6 5.4 1.4 8.2-.2 1.4-.8 3-1 5-.6v6.4c-2 .4-3.6.2-5-.6C10.4 7.4 7.8 10.4 5 8.8" />
  </Icon>
);

export const IconGlobe = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.1 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.1-3.6-8.5S9.6 5.8 12 3.5z" />
  </Icon>
);

export const IconSunrise = (p: IconProps) => (
  <Icon {...p}>
    <path d="M5.5 17a6.5 6.5 0 0 1 13 0" />
    <path d="M12 3v2.5M5.4 5.2l1.7 1.8M18.6 5.2 16.9 7" />
    <path d="M3 17h18M7 20.5h10" />
    <path d="M12 14.5V11M10.5 12.8 12 11.3l1.5 1.5" />
  </Icon>
);

export const IconFeather = (p: IconProps) => (
  <Icon {...p}>
    <path d="M19.5 4C10.5 4.5 5 10.5 4.5 19.5 13.5 19 19 13.5 19.5 4z" />
    <path d="M4.5 19.5C7.5 13 12 8.8 17 6.5" />
  </Icon>
);

export const IconScissors = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="6" cy="7" r="2.6" />
    <circle cx="6" cy="17" r="2.6" />
    <path d="m8.1 8.8 11.4 8.4M8.1 15.2 19.5 6.8" />
  </Icon>
);

export const IconLotus = (p: IconProps) => (
  <Icon {...p}>
    <path d="M12 5c2 2.2 2 5 0 7.2-2-2.2-2-5 0-7.2z" />
    <path d="M4.8 9.2c3.1.5 5.2 2.6 5.9 5.8-2.8.3-5.1-1.9-5.9-5.8z" />
    <path d="M19.2 9.2c-3.1.5-5.2 2.6-5.9 5.8 2.8.3 5.1-1.9 5.9-5.8z" />
    <path d="M4 16.8c2.4 1.9 5.1 2.9 8 2.9s5.6-1 8-2.9" />
  </Icon>
);

/** Minimalist mood face, levels 1 (awful) .. 5 (great). */
export function MoodFaceIcon({ level, ...props }: IconProps & { level: number }) {
  const l = Math.min(5, Math.max(1, level));
  const happyEyes = l >= 5;
  const brows = l <= 2;
  const mouth =
    l === 1
      ? 'M8.2 16.8Q12 13.6 15.8 16.8'
      : l === 2
        ? 'M8.6 16.2Q12 14.2 15.4 16.2'
        : l === 3
          ? 'M8.8 15.6h6.4'
          : l === 4
            ? 'M8.6 15.2Q12 18 15.4 15.2'
            : 'M8.2 14.4Q12 18.6 15.8 14.4';
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <circle cx="12" cy="12" r="8.8" />
      {happyEyes ? (
        <>
          <path d="M7.8 11.2q1.1-1.4 2.3 0" />
          <path d="M13.9 11.2q1.1-1.4 2.3 0" />
        </>
      ) : (
        <>
          <circle cx="9" cy="10.8" r="0.4" fill="currentColor" stroke="none" />
          <circle cx="15" cy="10.8" r="0.4" fill="currentColor" stroke="none" />
        </>
      )}
      {brows && <path d={l === 1 ? 'M7.4 7.6 10.2 9M16.6 7.6 13.8 9' : 'M7.6 8h2.4M14 8h2.4'} />}
      <path d={mouth} />
    </svg>
  );
}

/** Battery-fill energy icon, levels 1 (drained) .. 5 (buzzing). */
export function BatteryIcon({ level, ...props }: IconProps & { level: number }) {
  const l = Math.min(5, Math.max(1, level));
  const bars = [0, 1, 2, 3, 4];
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="2.5" y="8" width="16.5" height="8" rx="2" />
      <path d="M21.2 10.8v2.4" strokeWidth={2.2} />
      {bars.map((i) =>
        i < l ? (
          <rect key={i} x={4.6 + i * 2.9} y="10.4" width="2" height="3.2" rx="0.6" fill="currentColor" stroke="none" />
        ) : (
          <rect key={i} x={4.6 + i * 2.9} y="10.4" width="2" height="3.2" rx="0.6" opacity={0.3} />
        )
      )}
    </svg>
  );
}

const ACHIEVEMENT_ICONS: Record<string, (p: IconProps) => ReactNode> = {
  sprout: (p) => <IconSprout {...p} />,
  flame: (p) => <IconFlame {...p} />,
  mountain: (p) => <IconMountain {...p} />,
  moon: (p) => <IconMoon {...p} />,
  medal: (p) => <IconMedal {...p} />,
  flag: (p) => <IconFlag {...p} />,
  globe: (p) => <IconGlobe {...p} />,
  sunrise: (p) => <IconSunrise {...p} />,
  wave: (p) => <IconWave {...p} />,
  feather: (p) => <IconFeather {...p} />,
  snowflake: (p) => <IconSnowflake {...p} />,
  journal: (p) => <IconJournal {...p} />,
  scissors: (p) => <IconScissors {...p} />,
  lotus: (p) => <IconLotus {...p} />,
};

/** Drawn line icon for an achievement badge, by key. */
export function AchievementIcon({ icon, ...props }: IconProps & { icon: string }) {
  const Cmp = ACHIEVEMENT_ICONS[icon] ?? ACHIEVEMENT_ICONS.medal;
  return <>{Cmp(props)}</>;
}

export const IconList = (p: IconProps) => (
  <Icon {...p}>
    <path d="M8.5 6.5h12M8.5 12h12M8.5 17.5h12" />
    <path d="m4 6.2 1.2 1.2L7.4 5" />
    <path d="m4 11.8 1.2 1.2 2.2-2.4" />
    <path d="m4 17.4 1.2 1.2 2.2-2.4" />
  </Icon>
);

export const IconTarget = (p: IconProps) => (
  <Icon {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <circle cx="12" cy="12" r="4.8" />
    <circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" />
  </Icon>
);

export const IconTimer = (p: IconProps) => (
  <Icon {...p}>
    <path d="M9.5 2.8h5" />
    <path d="M12 2.8V8" />
    <circle cx="12" cy="14" r="7" />
    <path d="M12 10.8V14l2.4 1.6" />
  </Icon>
);
