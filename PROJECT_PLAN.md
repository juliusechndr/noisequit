# Noisequit — Project Plan & Progress Tracker

> Living document: the original MVP plan, what was completed, the current (v1.1) plan,
> and progress toward the program goals. Update checkboxes as work lands.

**Last updated:** 2026-12-23 · **Current version:** 0.3.1 (renamed to Noisequit) · **License:** GPL-3.0

---

## 1. Program goals (end-state)

| # | Goal | Source |
|---|------|--------|
| G1 | One React codebase that runs as a **website, installable PWA, and native mobile app** | Original request: "multiplatform… apply it as a mobile app" |
| G2 | **Mobile-first and desktop-first**: polished at phone width, enhanced (sidebar) at desktop width | Original request |
| G3 | Track a social-media detox end-to-end: plans, daily check-ins, streaks, cravings, screen time, journal, stats, achievements | Original request |
| G4 | **Local-first & private**: works 100% offline, no accounts/server needed; data on-device with export/import backup | Implemented in M1–M5 |
| G5 | Calm, minimal, forgiving UX (slips are data, not failure); dark mode; accessible | Design decision in MVP plan |
| G6 | Real-world flexibility: detox styles (full quit / daily limit / allowed days), any platform (real brand icons, custom platforms via name/link detection), calendar-based day navigation & backfilling | v1.1 feedback |

---

## 2. MVP plan (v1.0) — completed ✅

Decisions locked at kickoff: local-first storage · PWA + Capacitor · all four
feature groups in MVP (core tracking, screen time, journal/mood, stats/achievements) ·
calm & minimal design.

### Phase 0 — Scaffold
- [x] Vite + React 19 + TypeScript + Tailwind v4 project
- [x] ESLint + Prettier + strict TS tooling
- [x] Folder structure (components / features / db / lib / store), Dexie schema
- [x] PWA plugin + Capacitor config stub; build/deploy pipeline verified

### M1 — Foundation
- [x] Design tokens + dark mode (light/dark/system)
- [x] Responsive `AppShell` (mobile bottom nav / desktop sidebar), shared UI primitives
- [x] DB layer (Dexie repos: plans, check-ins, screen logs, journals)
- [x] 3-step onboarding (name → plan setup → how it works)

### M2 — Core loop
- [x] Home "Today" screen with animated streak ring + milestone progress
- [x] Check-in flow: clean 🌿 / slip 🍂 / freeze ❄️ + note + cravings count
- [x] Pure streak engine (slip resets, freeze pauses, strict-mode option) — unit-tested
- [x] Craving SOS tap-counter (draft check-ins that never affect streaks)

### M3 — Logging
- [x] Screen-time log: daily total + per-app breakdown + goal comparison + 7-day chart
- [x] Journal: mood & energy (1–5), note, tags, edit/delete

### M4 — Insight & reward
- [x] Stats dashboard: 16-week detox calendar heatmap, screen-time/mood trends, success rate
- [x] Achievements engine (14 badges) + badge gallery + unlock celebration modal

### M5 — Ship
- [x] Settings: theme, display name, plan management (complete/archive/reactivate)
- [x] JSON backup export/import + full reset
- [x] PWA: manifest, generated icon set (192/512/maskable/apple-touch/favicon), offline SW
- [x] Unit tests for domain engines (25 tests), lint + type-check clean, production build verified
- [x] Git repo initialized (initial commit)

**MVP status: shipped.** Core product, PWA install, offline guarantee all verified
at v0.1.0 (`npm run build` → main chunk ≈129 KB gz, charts lazy-loaded).

---

## 3. v1.1 plan — completed ✅ (shipped as v0.2.0)

User feedback driving this release: *"Too much emoji. Use real icon for each
social media. Give options to add other social media too — use name detection
or link detection. People detoxing might differ. Use calendar function for day
tracking so it is easier to navigate."* All three scope questions answered:
**all three detox styles · new Calendar tab · drawn SVG mood/energy icons.**

### A. Real brand icons + custom platforms
- [x] Bundle real brand icons (`simple-icons`, offline, official brand colors) for
      Instagram, TikTok, X, YouTube, Facebook, Snapchat, Reddit, Discord, Twitch,
      Threads + extended list (Bluesky, Mastodon, LinkedIn, Pinterest, Telegram,
      WhatsApp, WeChat, QQ, VK, Weibo, Tumblr, Quora, Signal, LINE, …)
- [x] `PlatformIcon` component: brand SVG when known, deterministic colored-initial
      fallback when unknown (never a broken icon)
- [x] Platform detection (`detectPlatform`): link/hostname match (`tiktok.com/@x`,
      `bsky.app/...`) → name/alias match (`insta`, `ig`, `tt`, `yt`, …) → fallback
- [x] Custom-platform adder in onboarding + plan editor with live icon preview
      ("Detected: TikTok"); custom platforms persist in new `customPlatforms` table,
      appear as chips, flow into backups
      (Note: LinkedIn has no glyph in simple-icons v16, so it renders a brand-color
      "in" monogram; every other listed brand ships its real path.)

### B. Detox styles (`style` on every plan)
- [x] **Full quit** — existing behaviour (default; legacy plans migrate to this)
- [x] **Daily limit** — goal (min/day) required; Home suggests today's check-in from
      today's screen-time log (under → clean, over → slip)
- [x] **Allowed days** — pick allowed weekdays; Home shows a guilt-free "free day";
      streak engine skips allowed days entirely (can't break or pad a streak);
      calendar marks them distinctly
- [x] Style picker shared by onboarding + plan editor, editable later

### C. Calendar day-tracking
- [x] New **Calendar tab** (replaces Screen-time tab; `/log` stays reachable from
      Home, the day sheet, and its URL)
- [x] Month grid: prev/next/**Today**, status fills (clean/slip/freeze), allowed-day
      styling, today highlight, screen-time/journal indicators + legend
- [x] **Day sheet**: tap any day → that day's check-in editor (past-day backfill),
      screen-time summary + deep link, journal summary + deep link
      (`/log?date=…`, `/journal?date=…` open pre-set to that date)
- [x] Stats keeps the 16-week heatmap as the long-range overview

### D. De-emoji pass
- [x] Status options, onboarding cards, SOS button, empty states, celebration modal:
      drawn line icons (leaf / falling leaf / snowflake / wave / calendar / ban …)
- [x] Mood scale: 5 drawn minimalist faces · Energy scale: 5 battery-fill icons
- [x] All 14 achievements: consistent drawn line icons

### E. Data, tests & verification
- [x] Dexie **v2** (additive: `customPlatforms` table; plan `style`/`allowedDays`
      fields default safely — no destructive migration)
- [x] Backup **v2** (exports include custom platforms; v1 files import transparently)
- [x] New unit tests: platform detection, allowed-days streak logic (43 tests total)
- [x] Emoji sweep grep = clean in `src/`; `npm test` + `npm run lint` + `npm run build` green
- [x] README updated; version bump to 0.2.0; dev server restarted & verified

### Acceptance criteria (v1.1)
- "insta", "https://www.tiktok.com/@me", "bsky.app/profile/x" resolve to the right
  brand icon; a made-up platform renders a clean initial fallback.
- A daily-limit plan suggests today's check-in from the screen log; an allowed-days
  plan shows a free day and its streak ignores allowed days (unit-tested).
- Calendar: navigate months, tap a past day, backfill a check-in, open its
  screen-time/journal pre-filled.
- No emoji pictographs remain in `src/`; existing v1.0 data still loads.

---

## 3b. v2.0 overhaul (shipped as v0.3.0) — from diary to protocol

Decision: the v1.x feature set was performative (streaks, badges, heatmaps, mood
journaling, manual logging). v2.0 purges it and rebuilds around behaviour-change
mechanisms. Locked decisions: **full purge · hybrid screen-time · guided taper
default · accountability report.**

### Killed (removed from UI; data archived in DB/backup only)
- [x] Streak ring, milestones, 14 achievement badges + celebrations
- [x] Daily journal, mood/energy emoji scales, mood trend charts
- [x] Manual per-app screen-time logging (replaced: OS limits + 5-sec quick log)
- [x] Craving tap-counter, 16-week heatmap, detox-calendar diary, stats dashboard
- [x] Recharts dependency removed (precache 965 KB → 509 KB)

### New effective core
- [x] **3-tab IA:** Today · Plan · Review (legacy routes redirect to Today)
- [x] **Protocols:** taper (−10/20/30% per week from a measured baseline, default),
      full quit, scheduled windows (allowed days + optional daily window)
- [x] **Friction setup checklist:** global items + per-platform actions
      (delete / browser-only / time-box / keep) with Android & iPhone step guides;
      persisted in `setupChecks`
- [x] **If–then plans:** pre-committed cue→response pairs, shown on Today
- [x] **Urge tool:** 90-second surf timer → replacement behaviour → one-tap trigger;
      every urge becomes pattern data (`urgeEvents`)
- [x] **Slip debrief:** trigger → what was missing → one fix (`slipDebriefs`);
      slips improve the setup instead of resetting a counter
- [x] **Weekly review:** adherence % (primary metric), minutes vs target, trigger
      breakdown, exactly one adjustment (`weeklyReviews`), copyable accountability
      report (no accounts/server)
- [x] **Today:** protocol + this week's taper target, followed/slipped/planned-break
      verification, setup-incomplete nudge, 5-second quick minutes log

### Data & verification
- [x] Dexie **v3** additive (setupChecks, ifThenPlans, urgeEvents, slipDebriefs,
      weeklyReviews; journals/achievements archived, still exported)
- [x] Backup **v3** (imports v1/v2 transparently)
- [x] Tests: taper math + weekly stats added (40 total); `npm test`, `lint`, `build` green;
      emoji grep clean in `src/`

### Acceptance criteria (v2.0)
- New user: onboarding (platforms → baseline/mode) → Plan checklist → Today verify/urge → Review weekly.
- Taper target decreases weekly from baseline; adherence excludes allowed days.
- No badges/streaks/journal/heatmaps/manual-logging UI remains.

---

## 3c. Rename (shipped as v0.3.1) — app is now **Noisequit**

- [x] All user-visible naming: title, sidebar/header, onboarding, About, weekly report,
      backup filename & messages, docs
- [x] Package name `noisequit`; PWA manifest name/short_name + refreshed description;
      Capacitor appId `app.noisequit.detox`, appName `Noisequit`
- [x] Backup format v3 now writes `app: "noisequit"` and `noisequit-backup-*.json`;
      pre-rename backups (`app: "fallenaverage"`) still import
- [x] Local data continuity: one-time migration copies all tables from the
      `fallenaverage` IndexedDB to `noisequit` before first render, then deletes the
      old DB (never overwrites a populated new store); settings persist key kept
      (`fa-settings`) so onboarding/theme/name survive; unit-tested with fake-indexeddb

---

## 4. Progress toward program goals

| Goal | v1.0 (MVP) | v1.1 → v2.0 overhaul | Remaining |
|------|-----------|-----------|-----------|
| G1 Multiplatform (web/PWA/native) | ✅ Web + installable PWA; Capacitor config ready | ✅ PWA leaner (509 KB precache) | Capacitor store builds (Phase 3) |
| G2 Mobile-first + desktop | ✅ Bottom nav → sidebar shell | ✅ 3-tab shell (Today · Plan · Review) | — |
| G3 Detox tracking core | ✅ Check-ins, streaks, journal, stats, badges | ✅ **Replaced:** protocol + adherence, urge tool, slip debriefs, weekly review (v2.0) | OS auto screen-time (Phase 3) |
| G4 Local-first / private | ✅ Offline IndexedDB, JSON backup, zero network | ✅ Backup v3 | Optional cloud sync (Phase 3) |
| G5 Calm minimal UX | ✅ Design system + dark mode | ✅ Drawn icons only; purge of gamified clutter | — |
| G6 Real-world flexibility | ❌ Single quit-only flow, emoji platform glyphs | ✅ Taper/schedule/quit, brand icons, link detection (v1.1); friction setup + if–then plans (v2.0) | Friend challenges (Phase 4) |

## 5. Roadmap ahead

- **Phase 3 — Native & growth:** Capacitor Android/iOS builds → store submission ·
  automatic screen-time data (Android UsageStats, iOS DeviceActivity) · scheduled-window
  notifications · shareable progress cards · opt-in cloud sync
- **Phase 4 — Advanced:** in-app focus/blocking mode · friend challenges & accountability
  groups · AI-generated weekly insights from local data
