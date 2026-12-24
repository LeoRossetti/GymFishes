# GymFishes — Roadmap / Backlog

**Spec:** [`../specs/2026-08-11-gymfishes-design.md`](../specs/2026-08-11-gymfishes-design.md)
**Criado:** 2026-08-11

Six milestones. Each one ends with software that runs, is testable on a real
iPhone, and is worth using on its own. Each gets its own detailed plan document,
written immediately before it is executed so it can be written against the real
codebase rather than an imagined one.

| # | Milestone | Plan | Status |
|---|---|---|---|
| M1 | Foundation | [`2026-08-11-m1-foundation.md`](2026-08-11-m1-foundation.md) | **code-complete** — pending user handoff: Vercel deploy, two-phone install, cloud RLS behavioral checklist |
| M2 | Core loop — registrar e ver água | [`2026-09-01-m2-core-loop.md`](2026-09-01-m2-core-loop.md) | **code-complete** — pending owner verifications: two-browser realtime check, one register from a real phone |
| M3 | Offline e sync | [`2026-09-06-m3-offline-sync.md`](2026-09-06-m3-offline-sync.md) | **code-complete** — pending owner verification: airplane-mode register survives a force-quit on a real iPhone |
| M4 | Competição — Ranking e Histórico | [`2026-09-07-m4-competicao.md`](2026-09-07-m4-competicao.md) | **code-complete** — pending owner verification: step back one week on a real phone and sanity-check the standings; edit a past register from Histórico |
| M5 | Peixes e celebrações | [`2026-09-08-m5-peixes-celebracoes.md`](2026-09-08-m5-peixes-celebracoes.md) | **code-complete** — pending owner verification: both fish on both phones; a round litre, an overtake, and the first real 7-day streak celebrating once; open Perfil › Trocar peixe and judge the 13 shapes (nudge `svg/<id>.ts` paths if any reads badly, keeping the five layers) |
| M5.5 | Polimento de UX | [`2026-09-17-m5-polish.md`](2026-09-17-m5-polish.md) | **code-complete** — pending owner verification: swipe the sheet handle and scroll a tall sheet on a real phone; tap every control and feel the press state; VoiceOver on Histórico and on a celebration |
| M6 | PWA e endurecimento | [`2026-09-22-m6-pwa-endurecimento.md`](2026-09-22-m6-pwa-endurecimento.md) | **code-complete** — pending owner verification: deploy, open the installed app on both phones and see the update bar appear after the next deploy; airplane mode → the app opens to yesterday's data; Perfil › Sobre shows the new version |
| M7 | Redesign visual e casca do PWA | [`2026-09-24-m7-redesign.md`](2026-09-24-m7-redesign.md) | **code-complete** — pending owner verification: the §11 manual checklist of the M7 spec on both installed phones |
| M8 | Conquistas | [`2026-09-24-m8-conquistas.md`](2026-09-24-m8-conquistas.md) | **code-complete** — pending owner verification: on a real phone, register with a bottle and see the Baiacu popup; open Perfil › Trocar peixe and read the nine conditions; watch the GIFs in `.tmp/celebracoes/` after `npm run celebration:shots` |
| M9 | Fechamento | [`2026-10-20-m9-fechamento.md`](2026-10-20-m9-fechamento.md) | **merged into `development` 2026-10-22** (local, not pushed); e2e passed after the Supabase reset — pending owner verification: on both phones open the sheet with the note open and see the confirm button stay; register the first 250 ml of a day before anyone passes 3 L and see the tube without a fish, then 500 ml with it (the tube scale grows past 3 L on a big day, which raises the threshold); open the sheet with three bottles and tap nota: the field appears above the confirm button; the home-screen icon only changes after removing and re-adding the app on iPhone (sync the outbox first); (M9b) register twice within half a second (or on both phones at once) and Hoje's tube total never counts backwards; flick the sheet shut; long-press a tab shows no callout; (candidates) a row slides open and shut, the toast rises in and fades out, the sheet's backdrop fades with the sheet, the period pill slides between Hoje / Semana / Mês, the celebration screen fades out on tap, "Excluir mesmo?" returns to "Excluir" by itself after 3 s, the month wrap-up names both totals, Histórico's ‹ dims on the first register's month; (pre-M10) a register lands with the water taking a full second and the number counting along with it |
| M10 | Aquário vivo, peixes e conquistas | [`2026-10-22-m10-aquario-peixes-conquistas.md`](2026-10-22-m10-aquario-peixes-conquistas.md); the aquarium's design: [`../specs/2026-10-20-m10-aquario-design.md`](../specs/2026-10-20-m10-aquario-design.md); the fish and achievements design: [`../specs/2026-10-22-m10-peixes-conquistas-design.md`](../specs/2026-10-22-m10-peixes-conquistas-design.md); next steps: [`2026-10-22-m10-handoff.md`](2026-10-22-m10-handoff.md) | **built on `m10` 2026-10-22, not merged** — the living aquarium (river and reef tubes, bubbles, the Tubo switch), eighteen fish and the four-month achievement ladder with progress in the gallery; version 1.4.0. Pending owner verification on the phone: the tubes at several litres for a river fish and a reef fish; both habitats' bubbles; the Tubo switch (Com cenário / Só água); the gallery progress lines and the "N de 18 peixes" count; all 18 fish at real size; each fish in its full habitat tube; Hoje smooth with two full tubes (one river, one reef), scrolling, bubbles running; the water colour steps per 0,5 L while the level springs — does it look right |
| M11 | Mergulho — gatos, peixes e a água viva | design: [`../specs/2026-12-24-mergulho-design.md`](../specs/2026-12-24-mergulho-design.md) | **built on `gatos` 2026-12-24, not merged** — version 2.0.0. The Christmas event went live earlier the same day. Pending owner verification on a real iPhone: the water's smoothness and battery on all four tabs; Nina and Fred together with the water; the swipe in Aquário, Ranking and Histórico; the shore sliding over the water; touching the glass; the photo picker; VoiceOver on the Placar and the list |

---

## M1 — Foundation

**Done when:** two real accounts exist in one group, on two real iPhones, both
installed to the home screen, landing on an empty "Hoje".

- Vite + React 19 + TS strict + Tailwind v4 + Vitest harness
- Design tokens and the flat Button primitive
- `format.ts` — pt-BR volume, date and time formatting
- `dates.ts` / `periods.ts` — `America/Sao_Paulo`, Monday weeks, period stepping
- Supabase schema migration: all tables, the `drank_on` trigger, indexes
- RLS policies, `is_group_member`, the `join_group` RPC, and the §11 checklist
- Typed Supabase client and env handling
- Email + password auth with a session provider
- Onboarding: nome → criar grupo / entrar com código
- App shell: route table, tab bar driven by that table, per-tab error boundary
- Vercel deploy, web manifest, icons, home-screen install verified
- README setup guide and CLAUDE.md conventions

**Deliberate sequencing note:** the spec's onboarding has four steps
(conta → nome → peixe → grupo). M1 ships three — the fish picker arrives with
the gallery in M5, and new profiles default to `guppy`. The end state matches the
spec exactly; this only avoids building a throwaway fish renderer in M1.

## M2 — Core loop

**Done when:** both people log water from their phones and see each other's
registers appear live, without refreshing.

- `bottles` CRUD and the bottle manager in Perfil
- Perfil basics: nome, cor, código do grupo, sair
- Register sheet: bottle chips with ×N, quick pills, keypad, optional
  foto/nota/hora chips, running total
- `composition.ts` — bottles × quantity + loose amount → `total_ml`
- Entry insert / edit / soft-delete with optimistic cache updates
- Hoje: scrollable member tubes, the live wave surface, gap line, register rows
  with tap-to-expand, empty state
- Photo pipeline: canvas resize to 1080px, 96px thumbnail, private bucket upload,
  signed URLs
- Storage: the private `photos` bucket plus its read/write policies on
  `storage.objects` (spec §11)
- Realtime subscription on `entries` filtered by group

**Deliberate sequencing note:** the spec's Hoje shows the member's fish riding the wave
and a streak chip on the registers card. M2 ships a 🐟 emoji placeholder (the 13 SVG fish
are M5) and no streak chip (`streaks.ts` is M5). Photo uploads happen before the entry
write, directly — the durable outbox that makes this crash-safe is M3. End state still
matches the spec.

**§11 RLS checklist:** the entry-level half M1 could not run (no `entries` rows existed yet)
was run programmatically on 2026-09-01 via `curl` against the REST/Auth/Storage APIs with two
throwaway accounts in a throwaway group, cross-checked against the real group read-only —
all 7 negative checks and all positive controls passed. Evidence:
[`../2026-09-01-rls-checklist-evidence.md`](../2026-09-01-rls-checklist-evidence.md).

## M3 — Offline e sync

**Done when:** a register made in airplane mode survives a force-quit and syncs
on next open.

- IndexedDB outbox with FIFO ordering and op merging
- Watermark sync on `updated_at`, honouring `deleted_at`
- TanStack Query IndexedDB persister for the local mirror
- Pending dot, failed state with manual retry, backoff capped at 5 attempts
- "sem conexão" pill and the 5-minute stale-data pill
- Flush on app start, `visibilitychange`, `online`, and after each mutation

## M4 — Competição

**Done when:** all four questions are answerable — who won today, this week,
this month, ever — plus who has the better average.

- Period control with `‹ ›` stepping through days, weeks and months
- `rankings.ts` — totals per member per period, ordering, ties
- `averages.ts` — days-elapsed divisor, best day, days registered
- Standings rows with share bars and the flat first-place badge
- "Médias e recordes" comparison card
- Month wrap-up card with per-device dismissal
- Histórico: month calendar with five flat fill steps, day detail reusing the
  Hoje register row, month footer

**Deliberate sequencing note:** the spec's standings row shows the member's fish; M4 ships the
same 🐟 emoji placeholder as Hoje (the 13 SVG fish are M5). No streak chip anywhere yet
(`streaks.ts` is M5). Calls the spec left open — forward arrow disabled at the current period,
"Hoje"/"Ontem" day labels, shared positions on ties, the wrap-up showing all month until
dismissed, one comparison column per member, opacity steps for the calendar fills — are
recorded in the plan and folded into spec §5.3/§5.4.

## M5 — Peixes e celebrações

**Done when:** crossing a streak milestone unlocks a fish and celebrates exactly
once.

- `catalog.ts` — the 13 fish with unlock conditions
- 13 flat SVG fish behind `<Fish variant state size />`
- `unlocks.ts` — derived unlock set, never stored
- `streaks.ts` — consecutive days, today-not-yet-logged, backdated repair
- Fish gallery in Perfil with locked silhouettes and conditions
- Celebration engine: priority ordering, one full screen per register, toasts
- `motion` sequences and CSS keyframes; `prefers-reduced-motion` fallbacks
- Fish picker added to onboarding

**Deliberate sequencing note:** no GSAP — the fish idle loop is CSS keyframes (like the water)
and celebration choreography is `motion`, which already ships; the spec's decision log now says
so. `<Fish>` dropped the `level` prop (the tube positions it). Calls the spec left open — all-time
unlock facts, completed-months-only wins, inserts-only celebrations with a self-seeding
`seen_unlocks`, "lead" meaning an overtake, the unlock screen waiting for a button, joined toasts,
the litre caption on the gap line, a hidden 0-day chip, tap-to-save in onboarding, an in-place
gallery — are recorded in the plan and folded into spec §3/§5/§6/§7/§8. Accepted edge: a
brand-new device that registers before its first sync completes seeds `seen_unlocks` from an
empty mirror and will celebrate already-earned fish at the following register.

## M5.5 — Polimento de UX

- Task 1 — Accessibility: contrast scoping, targets, focus, disabled state, screen-reader parity
- Task 2 — Visual polish: press feedback, fish tones, disclosure, hierarchy
- Task 3 — Copy and small behaviours: honest labels, feedback, recovery
- Task 4 — The register sheet and dialogs: gesture conflict, modal semantics, announced celebrations
- Task 5 — Docs: spec alignment and roadmap

Re-examined 2026-09-17 and standing as designed: no password reset (§3), at-risk chip
opacity (§4), no group exit (§3), the streak mechanic (§2). Rejected as mechanisms: a
dismiss confirmation, remembering the Ranking period across tabs, an unarchive view, a
keypad cap signal.

## M6 — PWA e endurecimento

**Done when:** installed, offline-capable, and the RLS checklist passes clean.

- Task 1 — Version, build date and Perfil › Sobre; the app version doubles as the
  TanStack persister `buster`
- Task 2 — `vite-plugin-pwa` precache of the app shell in prompt mode, Supabase never
  SW-cached; latin-only Nunito subsets; the `useAppUpdate()` hook
- Task 3 — The update bar: "Nova versão disponível" / "Atualizar", living in `AppShell`
- Task 4 — Paged read sync in 1000-row windows; the first-ever sync skips soft-deleted rows
- Task 5 — Playwright smoke: login → registrar 500 ml → Hoje → Ranking → reload → limpar,
  against the production build and the cloud project with a throwaway account
- Task 6 — Vendor chunk split for precache stability; Lighthouse pass against §1 criterion 4
- Task 7 — Re-run of the §11 RLS checklist against the live project, now with real entries
  and photos
- Task 8 — Docs: spec alignment, roadmap, README

Calls made here: version 1.0.0 doubles as the persister buster; the update bar has no
dismiss, never auto-reloads, and lives in the shell (which reserves its space — the login
screen shows none); one vendor chunk is split off so a deploy re-downloads only app code
(~27 kB gzip instead of ~206 kB), screens are not lazy-loaded; the first sync skips
soft-deleted rows and all reads are paged in 1000-row windows. Measured (see
[`../2026-09-22-m6-performance.md`](../2026-09-22-m6-performance.md)): precached cold start
LCP and interactive 1.1 s — §1 criterion 4 met; uncached first load LCP 2.5 s, over the
mark, and not the path the criterion names. The smoke exposed and M6 fixed a real bug: the
route guard read a pending bootstrap as finished, so a reload on any tab bounced through
onboarding to Hoje. RLS re-run 2026-09-22: 7/7 negative checks pass, admin-verified —
[`../2026-09-22-rls-checklist-evidence.md`](../2026-09-22-rls-checklist-evidence.md). The
e2e account lives in a throwaway group and doubled as account E of that run.

## M7 — Redesign visual e casca do PWA

**Done when:** the installed app on both iPhones no longer rubber-bands, zooms or pans; six
themes are pickable in Perfil; every icon-role emoji is an SVG; Hoje reads as the hero
screen; and all thirteen fish are flat, cel-shaded illustrations of the real species.

- Cluster 1 — Frame and icons: `src/ui/icons.tsx` (11 SVG icons, `currentColor`); the tab
  bar rebuilt on them with 11px labels; the app frame (`#root` a fixed `100dvh` flex column,
  `AppShell` and `AuthFrame` each owning a `<main class="scroll-region">`), the zoom lock
  (`maximum-scale=1, user-scalable=no`, `touch-action: manipulation`, 16px inputs) and the
  safe-area handling
- Cluster 2 — Themes and type: six token sets (`src/features/theme/themes.ts` mirrored in
  `styles/tokens.css` under `html[data-theme]`, a parity test enforces it), the pre-paint
  boot script, `useTheme()`, the "Tema" picker in Perfil (six previewing tiles), the
  `lib/contrast.ts` WCAG/L* audit gating every theme, and the type-size bump (screen titles
  24px, labels 10px, tab labels 11px)
- Cluster 3 — Hoje hero: two tubes side by side (the scroll strip returns only with a third
  member), 56px fish, 4px/3px wave crests, the avatar ringed in the member accent (three
  rising bubbles per tube shipped and were removed the same day at Leo's request)
- Cluster 4 — Fish: all 13 redrawn as flat cel-shaded illustrations in a 160×100 box behind
  the unchanged `<Fish>` interface, `tambaqui` replacing `angelfish` as the 100-day fish,
  `npm run fish:sheet` for a contact-sheet check, larger placements everywhere (two-column
  gallery, Perfil hero, celebration, standings)

Calls made here: the app frame is a fixed shell with an inner scroll region — the only
reliable fix for iOS's document rubber-band in standalone mode. Six themes live in
`localStorage` per device, no sync and no schema change; Fundo do mar stays the default for
continuity with the pre-M7 look, and Breu is a soft black (`#0D0F12`), not pure black, which
read as too much on the mockup canvas. Emoji were removed everywhere they played an icon
role and kept only inside copy. The fish are drawn at the level of the mockup canvas's first
realistic betta sample — real silhouette, three tones, scales, fin rays, a real eye — not the
naturalist push, as a stopgap until Leo draws them in Rive; per-species palettes stay the one
documented exception to the tokens-only rule. `tambaqui` replaced `angelfish` as the 100-day
streak fish at Leo's request; no migration needed since `fish_variant` is free text and
nobody could hold a 100-day streak yet. Version bumped to 1.1.0, which doubles as the
persister buster, so the first open after the update re-syncs the mirror from the server.
Measured (see [`../2026-09-22-m6-performance.md`](../2026-09-22-m6-performance.md), the M7
addendum): precached cold start LCP and interactive both 1.1 s, essentially unchanged from
M6 despite ~31 kB raw / ~12 kB gzip added by the fish, icons, theme tokens and the contrast
audit — §1 criterion 4 stays met.

## M8 — Conquistas

**Done when:** the nine non-starter fish are earned through achievements a regular user completes
in about a month, with the tambaqui in the middle of the ladder; earning one raises a game-style
popup that names the achievement; and the three full-screen celebrations can be watched as GIFs
without a phone.

- Catalog: `Unlock` kinds `bottle`, `note`, `morning`, `streak`, `record`, `count`, `volume`;
  the ladder of spec §6 in gallery order; `ALL_FISH_AVAILABLE` back to `false`; streak
  milestones 3/7/14 read off the streak fish
- `unlocks.ts`: facts from your own registers only (`UnlockEntry`); `monthsWon` deleted;
  `hourOf` in `dates.ts` for "antes das 9h"
- Celebrations: the unlock screen as a reward (checked achievement chip, the fish springing in
  behind a flat ring pulse); `seen_unlocks` only counts fish unlocked before the register, so the
  phones that stored all thirteen still celebrate
- Gallery: locked fish show their achievement; the fish you wear stays yours
- `npm run celebration:shots` — Playwright WebKit records unlock, record and streak into
  `.tmp/celebracoes/` (frame strip, `.webm`, GIF through Playwright's ffmpeg plus Pillow)
- Version 1.2.0

Calls made here: every condition is derived from registers so a fish never re-locks and the
popup fires from the one place celebrations already fire; "register with a bottle" stands in for
Leo's "add a bottle" because adding one in the sheet taps it straight into the draft, and a
photo is not a condition because its path only lands after the upload. Monthly wins were
dropped: a month has to end first, which no "all in a month" ladder can wait for. Yellow, the
streak and first-place colour, now also marks a completed achievement. Playwright's ffmpeg has
no GIF muxer and no filters, so the GIF is frames at 12 fps through Pillow with one shared
palette; without Pillow the strip and the video remain.

## M9 — Fechamento

**Done when:** the final review's soft joints are closed without adding a screen or an option: the
register sheet keeps its confirm button in reach, Hoje stops drawing a fish the water does not cover,
and the app installs with its own icon.

- Register sheet: confirm sticky at the bottom of the scroll area, unit case kept ("REGISTRAR 250 ml"),
  focus on the handle and Escape closes, loose-amount line removed, keys 48px with 20px / 800 digits,
  15px segmented labels, 2px selected bottle tile
- Hoje: the fish only once the water covers it (35px, 480 ml at 3 L); loose-only rows without subtitle
  or chips; streak chip and sync pill with accessible names
- Ranking and Histórico: "Médias e recordes" only for week, month and all with data; the shared `Close`
  icon on the month wrap-up; today's ring in `--ink`
- Celebrations: no toast under a full screen; a yellow trophy on the unlock screen when the register also
  took the lead; the ring behind the fish removed
- Themes: Tinta removed (five left, a stored `tinta` falls back to Fundo do mar); Breu `--surface` `#1B1E24`
- Install: "Instalar o app" in Perfil through `beforeinstallprompt`, an iPhone hint otherwise; manifest
  `description`, `lang`, `id`; README "Como instalar"
- Icon: the owner's dreaming-fish illustration (`docs/img/icone-origem.jpg`) as 512, 192, 180 and a
  maskable 512; `icon.svg` deleted; only `icon-192.png` is precached (`globIgnores` keeps the other
  three out)
- Small fixes: tabs open at the top, one focus ring on inputs, swatches expose `aria-pressed`, the toast
  on one line, "Salvar garrafa", `Sequência de 1 dia` in the singular
- Version 1.3.0

**Polimento pós-auditoria (M9b).** Four audits (mobile-native, Emil Kowalski's design-engineering review, a worst-case-data stress test and the motion standards) gave ten small fixes, none adding a screen or option: instant press feedback, a primary button that never shifts, counters that never run backwards, a sheet that closes on a flick and crossfades under reduced motion, no long-press callout, long names that wrap in Ranking, no crest on an empty tube, two bugs (splash reset, sheet reopened mid-exit), a fish that rides the water, and small polish (rounded highlights, aligned bottle rows, ease-out fades).

Calls made here: rejected after the owner saw before/after renders on the canvas: larger totals on Hoje,
a lead marker on the record and streak screens, a pulse of any kind, a streak animation on the chip or a
Duolingo-style streak screen, a red border on destructive buttons (the red text stays), and an
"e-mail not confirmed" branch at login (confirmations are off in the cloud project). The version bump
doubles as the persister buster. The trophy lives only on the unlock screen, which waits for the owner's
tap, so it is never missed; the lead still shows on Hoje's gap line. The icon source is the owner's
illustration, so the three install-only PNGs stay out of the precache and the shell does not grow.
The comparison card is also hidden on empty periods, where it printed zeros. Pending owner
verifications are in the table row; every cloud-dependent check waits for the Supabase reset.

**Candidatos (2026-10-21):** eight mechanisms proposed by the audits were built in a throwaway copy,
shown before/after on the canvas and kept by the owner (sheet backdrop fade, toast motion, row expand,
sliding segmented pill, celebration fade-out, delete auto-disarm, names on the wrap-up totals, Histórico
lower bound); faster springs and narrower tubes were rejected. Pending owner verification: the candidate
motions on a real phone, and the slower water rise once rendered. Next milestone brief:
[`2026-10-21-m10-handoff.md`](2026-10-21-m10-handoff.md).

## M11 — Mergulho

**Done when:** both amounts and who is ahead read at a glance from the first screen, every fish moves like an animal,
and there is something new to find every few days, down to Nina and Fred.

- The look Leo picked from three working mockups: one body of water behind every tab, fish as deep as you drank
- Amounts huge on top, the day's registers on a shore, Histórico for any day with a calendar of split glasses and the
  month's photos, settings behind the Aquário's gear
- Aquário: a river and a sea in one panorama, the chest that opens the list, the secrets as "?" on stones
- Four new ones, secret until earned: Coridora, Colisa, Cascudo, and last Nina (Big Bilba) e Fred
- Sixteen fish redrawn after Leo's verdict on each, colours to choose for seven
- A swimming engine: bending, turning with a front view, fins and mouths, habits, reactions to a touch and to a meal
- Ladder without anything over 2 L in a day; ⌫ undoes the last tap and ✕ clears the amount
- Christmas until midnight on 31 December: hats, lights, snow

Calls made here: the new fish count from the release day on, so nobody opens the update with them earned; colours live
inside `fish_variant`, so there is no migration; the tubes, the cards and the "Hoje" period of Ranking are gone.
