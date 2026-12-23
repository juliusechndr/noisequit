# FallenAverage

A calm, offline-first **social media detox tracker**. One React codebase, three targets:

- **Responsive website** — mobile-first UI that expands to a desktop layout
- **Installable PWA** — works fully offline, installable from any modern browser
- **Native apps (Phase 2)** — the same build wraps into iOS/Android apps via Capacitor

No accounts. No servers. No tracking. **All data lives on your device** (IndexedDB), with
one-click JSON export/import to move or back it up.

See [`PROJECT_PLAN.md`](PROJECT_PLAN.md) for the full plan, version history (MVP v0.1 →
v1.1/v0.2), and progress toward the program goals.

## Features

| | |
|---|---|
| **Daily check-ins** | One tap: clean day, slip, or freeze — plus a note and cravings count |
| **Streaks** | Animated streak ring with milestones; slips reset gently, freezes pause without breaking |
| **Detox styles** | Full quit, daily minute limit (with log-based check-in suggestion), or allowed-days schedule (free days never touch your streak) |
| **Real brand icons** | Official logos for 24 platforms (Instagram, TikTok, X, YouTube, Bluesky…); add any other platform by name or profile link — `insta`, `tiktok.com/@you` — with automatic detection and a clean fallback badge |
| **Calendar** | Month view with status colors and indicators; tap any day to view, check in, or backfill it, and jump into its screen-time log or journal |
| **Craving SOS** | Tap to log a craving you rode out — counted, celebrated |
| **Screen-time log** | Daily total + per-app breakdown (with brand icons), goal comparison, 7-day trend |
| **Journal** | Drawn mood faces & battery energy scales, notes, tags, edit/delete |
| **Stats** | GitHub-style detox calendar heatmap, screen-time & mood trends, success rate |
| **Achievements** | 14 badges from First Step to Zen Master, with unlock celebrations |
| **Dark mode** | Light / dark / system theme |
| **Data control** | Export/import JSON backup (v2, imports v1), full reset, multi-plan management |

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Zustand · Dexie (IndexedDB) · Recharts ·
simple-icons (brand glyphs, CC0) · vite-plugin-pwa · Vitest — with a strict-free,
forgiving domain core:

- `src/lib/streak.ts` — pure streak engine (unit-tested, incl. allowed-days skipping)
- `src/lib/achievements.ts` — pure badge evaluator (unit-tested)
- `src/lib/platforms.ts` — brand registry + name/link detection (unit-tested)
- `src/db/` — Dexie schema + repositories (swap-friendly for future cloud sync)

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check + production build to `dist/` (includes PWA service worker) |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Run the unit test suite (43 tests) |
| `npm run lint` | ESLint |
| `npm run icons` | Regenerate PWA app icons (Windows PowerShell) |

## Installing as an app (PWA)

1. `npm run build && npm run preview` — or deploy (see below)
2. **Android/Chrome:** menu → *Install app* · **iOS/Safari:** share → *Add to Home Screen*
3. It launches standalone, works offline, and never asks for a login

## Deploying the website

Any static host works. On [Vercel](https://vercel.com):

```bash
npm i -g vercel && vercel   # framework preset: Vite, output dir: dist
```

## Native apps — Phase 2 (Capacitor)

The config is already in place (`capacitor.config.ts`). When you're ready for the
Play Store / App Store:

```bash
npm i @capacitor/core @capacitor/android @capacitor/ios
npm i -D @capacitor/cli
npx cap add android && npx cap add ios
npm run build && npx cap sync
npx cap open android   # build/AAB in Android Studio
npx cap open ios       # archive in Xcode
```

## Project structure

```
src/
├── components/     ui primitives, responsive shell (bottom nav / sidebar), charts,
│                   PlatformIcon, PlatformPicker
├── features/       onboarding, home, calendar, check-in, screen time, journal, stats,
│                   achievements, plan, more (settings)
├── db/             Dexie schema (v2), repositories, achievement sync
├── lib/            dates, streak engine, achievements, platforms/detection, backup, planStyle
├── store/          Zustand settings (theme, name, active plan)
└── types/          domain types
scripts/            generate-icons.ps1 (PWA icon set)
```

## Design language

Calm & minimal: warm off-white canvas, sage green primary, terracotta accents for
slips (never red — slips aren't failures). Real brand icons keep each platform
recognizable; everything else is a consistent drawn line-icon set — no emoji.
Generous whitespace, soft rounded cards, dark mode included. Mobile-first: bottom tab
bar (Home · Calendar · Journal · Stats · More) + safe-area padding; desktop gets a
sidebar and a centered reading-width column.

## Roadmap

- **Phase 2** — Capacitor builds, local push reminders, shareable progress cards,
  opt-in cloud sync
- **Phase 3** — OS-level screen-time auto-tracking (native plugins), focus/blocking mode,
  friend challenges, AI-generated weekly insights

Full detail in [`PROJECT_PLAN.md`](PROJECT_PLAN.md).

## Privacy

FallenAverage collects nothing. No analytics, no network calls, no accounts. Your
check-ins, logs and journal entries never leave the browser storage on your device.
