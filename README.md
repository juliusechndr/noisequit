# Noisequit

> Renamed from FallenAverage in v0.3.1 — existing local data migrates automatically.

A calm, offline-first **social media detox protocol** — not a diary. It sets up friction
in your phone, gives you a tool for urges, and asks for two minutes a week. No streaks to
babysit, no badges, no journaling homework.

One React codebase, three targets:

- **Responsive website** — mobile-first UI that expands to a desktop layout
- **Installable PWA** — works fully offline, installable from any modern browser
- **Native apps (next phase)** — the same build wraps into iOS/Android via Capacitor,
  which also unlocks automatic screen-time data

No accounts. No servers. No tracking. **All data lives on your device** (IndexedDB), with
one-click JSON export/import to move or back it up.

See [`PROJECT_PLAN.md`](PROJECT_PLAN.md) for the full plan history (MVP v0.1 → v1.1 →
v2.0 overhaul), the feature purge rationale, and progress toward the program goals.

## How it works

```
Measure baseline → Pick a protocol → Set up friction once
→ Follow the plan daily (urge tool when it gets hard)
→ Weekly review → Adjust ONE thing → Repeat
```

| Mechanism | What it does |
|---|---|
| **Protocols** | Taper down 10–30%/week from your measured baseline (default), full quit, or scheduled windows (allowed days + optional daily window) |
| **Friction setup** | One-time checklist with Android/iPhone step guides: OS app limits, notifications off, home-screen removal, per-app decisions (delete / browser-only / time-box / keep) |
| **If–then plans** | Pre-committed responses to your riskiest moments, shown on Today |
| **Urge tool (90 sec)** | Surfing timer → pick a replacement behaviour → one-tap trigger tag. Every urge becomes pattern data |
| **Slip debrief (1 min)** | Trigger → what was missing → the one fix to add to setup. Slips improve the system |
| **Weekly review (2 min)** | Adherence %, minutes vs target, top triggers — then exactly one adjustment for next week |
| **Accountability report** | Copyable weekly text report to send a partner/friend. Specific, regular, private |

The primary metric is **adherence** (days you followed the plan ÷ decided days) and
minutes vs baseline — deliberately not streaks or badges, which tend to collapse after the
first slip.

## Features

- **Today tab** — today's target/window, one-tap verification (followed / slipped / planned
  break), urge tool, if–then reminders, setup nudges, 5-second minutes quick-log
- **Plan tab** — protocol editor, platform picker with **real brand icons** (24 platforms)
  and **custom platform detection** (type `insta` or paste `tiktok.com/@you`), per-app
  actions, friction checklist with device guides, if–then plan builder
- **Review tab** — weekly adherence & minutes, daily log, urge/trigger patterns, slip
  debriefs, the one-adjustment ritual, accountability report
- **Local-first** — works 100% offline; backup v3 export/import (imports v1/v2; archived
  journal/achievement data preserved in exports)
- **Dark mode** — light / dark / system

v2.0 note: the earlier diary features (daily journal, mood scales, badges, streak ring,
calendar heatmap, manual per-app logging) were removed in the overhaul — see
`PROJECT_PLAN.md` §3b for why.

## Tech stack

React 19 · TypeScript · Vite · Tailwind CSS v4 · Zustand · Dexie (IndexedDB) ·
simple-icons (brand glyphs, CC0) · vite-plugin-pwa · Vitest. Domain core:

- `src/lib/planStyle.ts` — protocols + taper math (unit-tested)
- `src/lib/behavior.ts` — triggers, replacements, setup guides, weekly stats (unit-tested)
- `src/lib/platforms.ts` — brand registry + name/link detection (unit-tested)
- `src/lib/streak.ts` — adherence engine incl. allowed-day skipping (unit-tested)
- `src/db/` — Dexie schema v3 + repositories

## Getting started

```bash
npm install
npm run dev        # http://localhost:5173
```

| Command | What it does |
|---|---|
| `npm run dev` | Dev server with HMR |
| `npm run build` | Type-check + production build to `dist/` (PWA service worker included) |
| `npm run preview` | Serve the production build locally |
| `npm run test` | Unit tests (40) |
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

## Native apps — next phase (Capacitor)

Config is in place (`capacitor.config.ts`). With the native shell we can add automatic
screen-time data (Android UsageStats, iOS DeviceActivity) and window notifications:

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
├── components/     ui primitives, responsive shell (3-tab), PlatformIcon/Picker
├── features/       onboarding, today (verify + urge tool + debriefs),
│                   plan (protocol, setup checklist, if–then), review (weekly)
├── db/             Dexie schema v3, repositories (plans, checkins, behaviour…)
├── lib/            planStyle (taper), behavior (guides/stats), platforms, backup,
│                   streak (adherence engine), dates
├── store/          Zustand settings (theme, name, active plan)
└── types/          domain + behaviour-protocol types
scripts/            generate-icons.ps1 (PWA icon set)
```

## Design language

Calm & minimal: warm off-white canvas, sage green primary, terracotta for slips (never
red — slips are data). A consistent drawn line-icon set; real brand icons only for the
platforms themselves. Mobile-first: bottom tabs (Today · Plan · Review) + safe-area
padding; desktop gets a sidebar.

## Roadmap

- **Phase 3** — Capacitor builds + store submission, automatic OS screen-time data,
  scheduled-window notifications, opt-in cloud sync
- **Phase 4** — focus/blocking mode, friend challenges, AI weekly insights from local data

Full detail in [`PROJECT_PLAN.md`](PROJECT_PLAN.md) §5.

## Privacy

Noisequit collects nothing. No analytics, no network calls, no accounts. Your
protocol, urges, debriefs and reviews never leave the browser storage on your device.

## License

Noisequit is free software: you can redistribute it and/or modify it under the terms of
the **GNU General Public License, version 3**. See [`LICENSE`](LICENSE) for the full
text. It comes with no warranty, to the extent permitted by law.

```
Copyright (C) 2026 Noisequit contributors

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU General Public License as published by
the Free Software Foundation, version 3 of the License.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU General Public License for more details.
```
