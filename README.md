# Roomtone

A softer rhythm for music, code, reading and the rest of life. A cozy life OS: Next.js, React, TypeScript, Tailwind 4, Radix primitives (shadcn-style, restyled), Motion, Zustand, TanStack Query, Supabase Auth + Postgres, Zod, date-fns, Lucide.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # row level security + sync tests
npm run typecheck && npm run lint && npm run build
```

Without Supabase keys, Roomtone runs as a demo: everything lives in this browser's localStorage, seeded with two weeks of sample data. With keys, people sign in with Google (or an emailed link) and their meadow syncs across devices. See [Accounts and sync](#accounts-and-sync).

## What's here

- **Today**: the illustrated meadow hero, four category cards (progress ring, weekly wave, gentle note), Tonight list, Harmony, Evening reflection.
- **Plan, Music, Code, Reading, Life, Journal, Archive, Settings**: each page header is a different camera angle on the same meadow.
- **⌘K** command palette: jump to pages, log a moment, finish tasks, find songs and books.

## How the meadow reacts

`src/components/scene/landscape.tsx` is one layered SVG (sky, hills, lake, tree, guitar, desk, books, tea, flowers) driven by `useSceneState()` in `src/lib/hooks.ts`:

| You do | The meadow does |
| --- | --- |
| Guitar or singing | String lights warm up, notes rise from the guitar, singing adds sparkles in the sky |
| Deep work | Laptop screen lights, fireflies gather; a running timer adds a focus vignette |
| Reading | Book stack glows; the top spine shows the current book with a bookmark at your page |
| Water, walk, sleep, mood | Tea steams, sunlight widens, flowers bloom; short sleep or low energy adds a soft fog |
| 3+ areas in a day | Harmony bonus (+30 XP), sparkles, a shooting star at dusk |
| Clock / Settings | Morning, afternoon, golden hour, plum night, or rainy |

Parallax follows the mouse on the hero. All motion respects `prefers-reduced-motion`.

## XP

Rules live in `src/lib/progress.ts`: 1 XP per practice or deep-work minute, 1 per page, fixed amounts for sleep, water, walks and check-ins. Time beyond twice a daily goal earns half, so balance beats grinding. Harmony is derived per day, so unchecking a task removes its XP cleanly.

## Design notes

- Tokens are in `src/app/globals.css` (cream and plum themes, category tints, card surface, grain).
- The brief's pastel category colors stay for surfaces and decoration, where an icon and a label always carry identity. They fail as chart colors (too light, and rose and sage collide for deuteranopia), so every chart is a single titled series drawn in a deeper `--*-chart` step that passes 3:1 contrast.

## Accounts and sync

### Connect a Supabase project

1. Create a project at [supabase.com](https://supabase.com).
2. Create the tables. Either paste `supabase/migrations/20261221000000_roomtone_init.sql` into the dashboard's SQL editor and run it, or use the CLI:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
3. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to Redirect URLs. Add your deployed URL and its `/auth/callback` later.
4. For Google sign-in, create an OAuth client (type: Web application) in Google Cloud Console with the authorized redirect URI `https://<your-project-ref>.supabase.co/auth/v1/callback`. Paste its client ID and secret into **Authentication → Sign In / Providers → Google**.
5. Copy `.env.example` to `.env.local`, fill in the project URL and publishable key (**Project Settings → API Keys**), and restart `npm run dev`.

Email sign-in links work without extra setup, with two caveats:

- Out of the box, a link only works in the browser that asked for it (Roomtone says so if someone opens it elsewhere). To let people request on a laptop and tap the link on their phone, edit the **Magic link** and **Confirm signup** templates in **Authentication → Emails** so the link points to `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email`.
- Supabase's built-in mailer only sends to members of your Supabase team, a few emails an hour. Add your own SMTP provider (**Authentication → Emails → SMTP settings**) before anyone else signs in by email.

### How it works

- **Routes**: once keys are set, `src/proxy.ts` refreshes the session cookie and sends visitors without a session to `/sign-in`, unless they chose "Look around the demo first". That check is only for convenience; row level security is what protects the data.
- **Database**: 14 tables (`profiles`, `activity_logs`, `tasks`, `songs`, `tone_presets`, `books`, `book_notes`, `projects`, `shipped`, `learning_items`, `daily_check_ins`, `journal_entries`, `reminders`, `day_notes`). Every table has RLS so a person reads and writes only their own rows; anonymous requests get nothing. Row ids are made on the device, so keys are `(user_id, id)`. A trigger creates the profile on sign-up, named from the Google account.
- **Sync**: the Zustand store stays the source of truth on screen, so logging a session, XP, harmony and the meadow react instantly. Each change is diffed into an outbox (`src/lib/sync/`) that is saved to localStorage, collapses repeated edits, and is pushed by a TanStack Query mutation with backoff that pauses while offline. The server copy is pulled with `useQuery` on load and when the window regains focus, with any unsent changes laid on top. A row the server refuses is dropped with a toast so it can't block the rest.
- **First sign-in**: people choose an empty meadow or bring this browser's demo data into their account.
- **Signing out** sends what's left (or warns if it can't), then removes the account's copy from the device.
- **Not synced**: a running practice timer stays on its device.

`npm test` applies the real migration to an in-memory Postgres (PGlite) and checks the RLS policies, then runs the sync engine against a fake Supabase client: a full round trip of the demo data, offline queueing across reloads, a refused row, edits made mid-push, and servers that cap rows per request.

## Next, per the build guide

7. Accessibility and mobile polish pass, then deploy to Vercel. Set the same two environment variables there, and add the production URL to Supabase's redirect list and the Google client.
