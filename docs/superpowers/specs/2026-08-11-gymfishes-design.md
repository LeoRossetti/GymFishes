# GymFishes — Design Spec

**Data:** 2026-08-11
**Status:** aprovado para planejamento
**Autor:** Leonardo Rossetti Francatto (com Claude)

Aplicativo de registro de ingestão de água para duas pessoas, com competição no estilo
GymRats. PWA mobile-only, interface em português (pt-BR).

> Este documento é a fonte única de verdade do produto e da arquitetura. A UI é em
> pt-BR; a documentação técnica é em inglês para facilitar a implementação. Strings de
> interface aparecem entre aspas exatamente como devem ser exibidas.

---

## Índice

1. [Goals and non-goals](#1-goals-and-non-goals)
2. [Decision log](#2-decision-log)
3. [Users, groups and auth](#3-users-groups-and-auth)
4. [Time rules](#4-time-rules)
5. [Screens](#5-screens)
6. [Fish catalog and unlocks](#6-fish-catalog-and-unlocks)
7. [Celebrations](#7-celebrations)
8. [Design system](#8-design-system)
9. [Architecture](#9-architecture)
10. [Data model](#10-data-model)
11. [Security (RLS)](#11-security-rls)
12. [Sync, offline and the outbox](#12-sync-offline-and-the-outbox)
13. [Photos pipeline](#13-photos-pipeline)
14. [Error handling](#14-error-handling)
15. [Testing strategy](#15-testing-strategy)
16. [Project structure](#16-project-structure)
17. [Out of scope for v1](#17-out-of-scope-for-v1)
18. [Future upgrades](#18-future-upgrades)

---

## 1. Goals and non-goals

### Goals

- Register water intake in **three taps** from app open, many times per day.
- See the other person's progress **live**, without refreshing.
- Answer, cleanly and separately: *who drank more today / this week / this month / ever*,
  and *who has the better daily average*.
- Feel good to use: flat, sharp, dark, water-themed, with earned celebration moments.
- Cost **R$ 0/month** to run.

### Non-goals

- Anti-cheat, validation, or proof of any kind. Two people who trust each other.
- Desktop or tablet layouts. The app is mobile-only; on a wide screen it renders as a
  centered phone-width column.
- Health advice, hydration targets, or medical framing.
- Any server-side code. The app is a static bundle plus a managed backend.

### Success criteria

1. A register with a known bottle takes ≤ 3 taps (open, bottle, confirm) and ≤ 3 seconds.
2. A register made by one person appears on the other's device in < 2 seconds while both
   are open.
3. A register made with no connectivity is never lost, and syncs on next app open.
4. Cold start to interactive on 4G, installed to home screen: < 2 seconds.
5. Both people still use it daily after one month.

---

## 2. Decision log

Every decision below was explicitly settled during design. Recorded so we don't relitigate.

| Topic | Decision | Rationale |
|---|---|---|
| Platform | PWA installed to iOS home screen | Avoids Apple developer fees; iOS 26 treats home-screen sites as web apps by default |
| App shell | Vite SPA (React 19 + TS) | No SSR needed behind auth; cleanest offline/PWA story; no server runtime |
| Backend | Supabase (Postgres, Auth, Realtime, Storage) | Free tier far exceeds our needs; SQL makes ranking trivial; portable Postgres |
| Auth | Email + password | Magic links and OAuth redirects break out of the installed PWA on iOS |
| Photos | Optional per register | Most registers are quick 200 ml logs; forcing a photo would kill the fast path |
| Ranking metric | Raw volume (ml) | Explicitly chosen over % of goal |
| Daily goals | **None** | Removed entirely; celebrations are driven by records and streaks instead |
| Ranking periods | Calendar: Hoje / Semana / Mês / Total | A month that *ends* produces a real winner |
| Week start | Monday–Sunday (ISO) | Reads as a challenge week; weekend sits at the end |
| Timezone | Fixed `America/Sao_Paulo`, day boundary at local midnight | Both users in one timezone; no per-user tz config |
| Backdating | Free — any date and time | Covers forgotten morning glasses and 00:30 water |
| Reactions/comments | **None** | Read-only feed; comments feel dead without notifications |
| Push notifications | **Not in v1** | Requires a server piece; revisit once the app is a daily habit |
| Offline writes | Durable outbox in IndexedDB, flushed on open/focus/online | iOS has no Background Sync API |
| Bottles | Personal per user, not shared | Chosen over a shared household list |
| Members | 2 today, group-based schema, horizontally scrollable columns | A third person is a row, not a migration |
| Navigation | 4 tabs + center "+" | Each tab answers exactly one question |
| Register list | Compact rows with small thumbnail, tap to expand | Most registers have no photo; big cards would leave an uneven feed |
| Register input | Bottle chips + quick pills + numeric keypad | Fastest path; a draggable dial fights you at exactly 250 ml |
| Theme | **Dark only**, deep-sea | Chosen over light-only or both |
| Visual tone | Flat solid fills, 1px borders, solid bottom edge on buttons | Duolingo-like; no gradients, no glow |
| Water surface | Continuously drifting sine waves, paused when hidden | The signature of a water app; it's shape rather than light, so it stays inside the no-glow rule |
| Fish art | Flat cel-shaded illustrations of the real species, layered SVG in a 160×100 box, species palettes; Rive stays the later swap | Real silhouettes at the "first realistic betta" level, drawn in code as a stopgap (M7); a second animation library (GSAP) buys nothing `motion` and CSS don't already do; per-species palette is the one documented exception to the tokens-only rule |
| Rive | Optional future upgrade for **one** large moment | ~$9/mo for `.riv` export, plus a learning and illustration project |
| Component base | A few hand-written primitives in `src/ui/` (Button, Field, Segmented, Stepper, Toast, icons) | No component library: the flat style is a handful of classes, and a library would bring more than it saves |
| i18n | None — pt-BR strings in one module | Single locale forever |
| Overriding constraint | **Never overcomplicate anything** | Simplicity is a product feature, not a tradeoff |
| Display font | Nunito, self-hosted | System stack read generic on first real use (2026-09-01); ~30 KB buys the rounded Duolingo feel |
| App version | `package.json` version, injected at build, shown in Perfil › Sobre with the build date, and used as the persister `buster` | One number answers "which build is this phone on?" and a bump is what discards an old-shaped mirror |
| App frame (M7) | Fixed frame, inner scroll region; the document never scrolls | The only reliable way to stop iOS document rubber-band in standalone mode; also clips any horizontal overflow |
| Zoom (M7) | `maximum-scale=1, user-scalable=no`; honoured by installed apps | Installed home-screen apps honour the meta; Safari in the browser ignores it, which is fine. Accepted WCAG 1.4.4 trade-off for a two-person app whose type sizes are fixed by the spec |
| Themes (M7) | Five dark themes (six until M9) as token sets under `data-theme`, per device in `localStorage`, picked in Perfil | Leo asked for a theme option explicitly. This is the leanest form: no sync, no schema, no new screen; a section in Perfil |
| Fish availability (M7) | All thirteen selectable from the start; `ALL_FISH_AVAILABLE` in `catalog.ts` | Leo's call on 2026-09-24 after seeing the redrawn set. The unlock conditions stay in the catalog: they still drive the streak milestones, and flipping the constant re-gates the gallery |
| Conquistas (M8) | The gate is back on, behind nine achievements derived from your own registers and all reachable in about a month; the tambaqui is the 7-day fish, in the middle of the ladder; the unlock screen names the achievement like a game reward | Leo's call later on 2026-09-24: the fish should be rewards again, but easier, not only about streaks, and announced with a popup. Monthly wins were dropped because a month has to end first |

---

## 3. Users, groups and auth

### Accounts

Email + password via Supabase Auth. Sessions persist in `localStorage` and refresh
automatically, so in practice you log in once per device and never again.

There is no password-reset UI in v1. If needed, it is done from the Supabase dashboard.
Documented deliberately: building a reset flow for two people who own the project is the
kind of machinery we're avoiding.

### Onboarding (first run)

Four steps, one screen each, no skipping:

1. **Conta** — "Criar conta" / "Entrar" (email + senha).
2. **Nome** — "Como você quer aparecer?" (display name, 2–20 chars).
3. **Peixe** — pick one of the four starter fish. "Escolha seu peixe". Tapping a fish saves it
   and moves on.
4. **Grupo** — either:
   - "Criar grupo" → group name, generates a 6-character invite code, shows it with a
     copy/share button; or
   - "Entrar com código" → enters a code.

After onboarding, a user belongs to exactly one group. The schema permits many; the UI
assumes one. If a user somehow has several, the first by `joined_at` is used.

### Invite codes

Six characters from the unambiguous alphabet `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no
`I`, `O`, `0`, `1`). Generated client-side; the unique constraint plus a retry loop
handles collisions. Codes do not expire and are not single-use — the group owner can see
and re-share the code from **Perfil** at any time.

**Accepted risk, decided deliberately (security review 2026-08-25):** a leaked code lets
anyone join, there is no member-eviction mechanism in v1, and leaving is voluntary. The
creator can rotate the invite code to stop *new* joins, but cannot remove someone already
inside. For a two-person household app this is fine; if a third member ever becomes a real
feature, an eviction policy (creator-may-delete-members) must ship with it.

Joining someone else's group happens through a `join_group(code)` RPC, because RLS must
not let a user insert themselves into an arbitrary group. See
[Security](#11-security-rls).

---

## 4. Time rules

A single module (`lib/dates.ts`) owns every one of these. No date math anywhere else.

- **Timezone:** `America/Sao_Paulo`, hardcoded as `APP_TZ`.
- **Day:** local midnight to local midnight. A register at 00:30 belongs to the new day;
  backdating exists precisely so late-night water can be moved if you disagree.
- **Week:** Monday 00:00 through Sunday 23:59:59.
- **Month:** calendar month.
- **Total:** everything since the first register in the group.
- **Streak:** the number of consecutive days, counting backwards, on which *you* have at
  least one register.
  - If you have registered today, today counts and the streak includes it.
  - If you have not registered today yet, the streak shows the value as of **yesterday**
    and is displayed as at risk (yellow chip, "🔥 12 dias" with reduced opacity). It
    breaks only once yesterday also has no register.
  - Because the streak is derived from stored registers, backdating retroactively repairs
    it. That is intended.

---

## 5. Screens

Five destinations: four tabs plus a modal register sheet. Perfil is the fourth tab; the
center "+" is not a tab but a button.

```
┌─────────────────────────────────────────────┐
│  Hoje   Ranking   ( + )   Histórico  Perfil │
└─────────────────────────────────────────────┘
```

The "+" is a 52px round key raised 18px above the bar's top border, over the screen (M7 spec §5).
Each tab shows a 26px icon over its name (2026-11-03; icons only from 2026-10-23). The bar is a 50px
row over the home-indicator space, 76px on an iPhone and 58px without an indicator. Every earlier
"too tall" (91px, 73px, 52px) was the bar plus a 59px band iOS 26 left under installed apps; the
frame now asks for the whole screen (M7 spec §4.3). The bar stacks above the scroll
region (`relative z-10`), so content scrolling behind never covers the raised part, in WebKit or
Chromium, in any theme (2026-10-22: in WebKit the whole cap was hidden behind the scroll region).

**Header** — every tab opens with the same one (`ui/ScreenHeader`): the screen's name at 28px / 800
centred on a 32px line, an optional 15px / 500 `--ink-2` line centred under it (only Hoje has one,
the date), and the sync pill (§14), the streak chip's 24px pill, centred on its own line 8px below
while it shows. The header ends 16px above the first card. Nothing else lives up there: no avatar,
no shortcut to Perfil, which is a tab (2026-10-22, Leo). (2026-10-23, second pass, Leo: "bolder and centred") Until
then the title was 24px, left-aligned with the cards, and the pill sat at the title row's right
end. Centred, a side slot cannot hold "Pode estar desatualizado" at 320px, so the pill takes its
own line and pushes the screen down 32px while it shows instead of crowding the title. The date
went from 13px to 15px to read at a glance.

### 5.1 Hoje

The default screen. Answers *how are we doing right now*.

**Header** — "Hoje" at 28px / 800, centred, the date in full pt-BR ("segunda, 10 de agosto") centred beneath it. The fish
avatar that sat on the right (a 44px circle ringed in your accent, tap → Perfil) was removed on
2026-10-22 at Leo's request: the Perfil tab already goes there.

**Progress card** — with two members, both tubes render side by side inside the card,
centred, 16px apart, with no scroll; a third member brings back the horizontally scrollable
strip of member columns, left-aligned (M7). Each column is a tube: flat dark base, 2px
border, and a flat blue fill whose height is that member's total for today. The top of the
fill is a **live wave surface**, not a straight edge — see [Water surface](#water-surface).
The member's fish (56px) swims just under that surface, and, once the water covers it, stays 6px
under the crest (the fish is not drawn before; M9b noted its belly clipped by the floor between
480 and 560 ml, which M10's lift ends, below). Below the tube: the total ("1,8 L") and the name
("VOCÊ", "ELA"). Rising bubbles were tried in M7 and removed the same day at Leo's request. (M9) The fish is drawn only
once the water covers it: 35px of the tube's inner 216px, 325 ml on the 2 L tube (2026-11-10; 487 ml on the old 3 L tube in M10; M9 measured the outer 220px, 480 ml); below that the tube shows water alone. (M9b) The fish lives inside the water block, 6px under the crest, so it follows the level's own spring; an empty tube shows no crest, and the first drink still rises.

(M10) **The tube is a small aquarium** (aquarium spec `2026-10-20-m10-aquario-design.md`). Under "Com
cenário" (§5.5) the tube's water moves in OKLab from the theme's water to river green (`#2A9C80`,
crest `#6ACDB2`) or reef blue (`#1769C2`, crest `#4F98E6`) by 2 L, after the habitat of the fish
that member wears (§6). The tube's root carries the mix as inline `--color-water` /
`--color-water-hi`, so the body, both crests and the reduced-motion band take it and nothing
outside the tube changes. A river or a reef builds up one step every ⅓ L: plain water below 0,67 L,
floor pieces first, mid-water pieces last and only once the water covers them. The drawing is the
tube's inner box (156×216 px) anchored to the floor and squeezed to the tube's real width. Back to
front: water, crest, scene (clipped to the water), the mangrove roots or the anchor chain above the
water (clipped to the air, 1,5 px into the water so no seam shows), the fish. A few bubbles rise in
irregular bursts from up to five sources (they return, few and irregular, at Leo's request). "Só
água" is the plain tube above. With either choice the fish rides up in shallow water: its top sits
`min(6, water − 35)` px under the crest, so it never sinks into the floor, and the water is measured
in the tube's inner 216px, so the fish shows from 325 ml at 2 L.

The tube's full height is scaled to `max(2000, highestTotalToday)` ml (2026-11-10: the tube is full at
2 L, it was 3 L), so the columns stay
comparable and nobody's ever pinned at 100%. Since there are no goals, the scale is
relative, not a target.

Under the strip: the gap line — "Ela está 500 ml na frente" / "Você está 500 ml na frente"
/ "Empate técnico" — in flat blue.

**Registers card** — "Registros de hoje · 4" with the streak chip on the right (hidden
while the streak is 0). Then the day's registers from **both** members, newest first,
as compact rows:

`[thumb 42px] [name · time / note or composition] [total, right-aligned, blue]`

- (M9) A loose-only register has no subtitle (it repeated the amount) and, expanded, no composition chips.
- Registers with a photo show the 96px thumbnail; those without show a 💧 tile, so the
  rhythm never breaks.
- Tapping a row expands it in place: full photo, full note, composition chips
  ("1 × Garrafa azul 1,5 L", "+ 300 ml"), the resolved total, and — only on **your own**
  registers — "Editar" and "Excluir".
- A register still in the outbox shows a small dot next to the time. It stays editable —
  edits and deletes while it waits merge into the queued operation (§12). If sending has
  definitively failed, the row shows "Falha ao enviar — tentar novamente".

**Empty state** — "Nenhum registro hoje. Bora beber água. 💧"

### 5.2 Registrar (modal sheet)

Opened by the center "+". A bottom sheet, dismissible by tapping or swiping the handle
down, or tapping the backdrop; the content scrolls freely. Everything on one screen — no
steps, no wizard.

(M9) The confirm button is sticky at the bottom of the sheet's scroll area, so it never falls below the
fold when the note is open; Escape closes the sheet and opening it focuses the handle. (M9b) A flick down closes the sheet too (it need not travel the full distance).

**Running total** — large, centered ("1,8 L"), with the composition beneath it in small
muted text ("1 × Garrafa azul + 300 ml"). (M9) The blue loose-amount line
under the pills is gone; the total and this line already show it. (M9b) The total changes instantly, with no count-up in the sheet; the tubes and the record screen still count.

**"Minhas garrafas"** — a 2-column grid of your bottles, each showing emoji, name and
volume. Tapping adds one; tapping again increments to `×2`, `×3`. A badge shows the
count; tapping the badge decrements by one. Last cell is a dashed "+ nova garrafa"
which opens an inline mini-form (name, volume, optional emoji).

**"Valor avulso"** — four quick pills (`+100`, `+200`, `+250`, `+500`) and a numeric
keypad (digits, `00`, `⌫`). There is exactly one loose amount per register, added to
whatever the bottles contribute. The pills **add** to it; the keypad **replaces** it. (M9) Keys are 48px
with 20px / 800 digits, and a selected bottle tile has a 2px border.

**Optional chips** — three dashed chips that turn solid green once set:
- "📷 foto" → opens `<input type="file" accept="image/*">`, which on iOS offers camera or
  library. Once chosen, shows a thumbnail and an ✕ to remove.
- "📝 nota" → expands a 140-character text field.
- "🕐 agora" → expands a date + time picker, defaulting to now. Label becomes the chosen
  moment once changed.

**CTA** — a full-width button, "REGISTRAR 1,8 L", disabled while the total is zero. (M9) The unit keeps
its case: "REGISTRAR 250 ml".

Saving is **optimistic**: the sheet closes immediately, the register appears in Hoje, the
water rises, and the outbox handles delivery. The user never waits on the network.

**Editing** reuses this exact sheet, pre-filled, with the CTA reading "SALVAR ALTERAÇÕES".

### 5.3 Ranking

Answers *who is winning*. Nothing else lives here.

**Period control** — a segmented control: `Hoje | Semana | Mês | Total`, with `‹ ›`
arrows to step backwards and forwards through periods (previous day, previous week,
previous month). `Total` has no arrows. The current period label sits between the arrows
("Semana de 4–10 de agosto", "Julho", "Desde 12 de junho").

The `›` arrow is disabled while the current period is shown — there is no future to step
into. A single day is labelled "Hoje", "Ontem", then the full date ("sexta, 7 de agosto").
Months outside the current year carry it ("Julho de 2025"), as does the all-time label.

Stepping into a past period is how you answer *"quem bebeu mais na semana passada?"*.

**Standings** — one row per member, ordered by volume descending:

`[position] [fish] [name] [·············· bar ··············] [total]`

The bar shows each member's share of the period leader's total. First place is marked with
a flat first-place treatment (yellow position badge); no crowns, no glow. (M9b) A long name wraps inside the row instead of truncating, and totals share one minimum width so every bar has the same track length. Tied members
share a position (1, 1, 3) and every tied leader gets the badge. A period with no
registers shows "Nada registrado neste período".

**"Médias e recordes"** — a comparison card, one column per member:

| | Você | Ela |
|---|---|---|
| Média por dia | 2,4 L | 2,9 L |
| Melhor dia | 4,2 L (7 ago) | 3,8 L (2 ago) |
| Dias registrados | 9 de 10 | 10 de 10 |
| Registros | 41 | 58 |

"Média por dia" divides by *days elapsed in the period*, not days registered — so skipping
a day genuinely costs you. For `Total`, days elapsed counts from the group's first
register. This is the figure that answers *"quem tem a maior média?"*.

The card is shown for every period, Hoje included; a single day simply reads "1 de 1". (M9) It now shows
only for week, month and all-time, and only when someone has water in the period; on a day it repeated the
standings, on an empty period it printed zeros.

**Month wrap-up** — during a month, if the previous month has registers, a dismissible card
sits at the top of Ranking until it is dismissed (a tie reads "Empate"):

> **Julho encerrado** — Ela venceu 🏆
> 68,4 L × 61,2 L

Dismissal is stored per device in `localStorage`, one key per month
(`gymfishes:wrapup:YYYY-MM`). Deliberately not synced; re-showing it
once on a second device is harmless.

### 5.4 Histórico

Answers *what happened before*.

**Member toggle** — two small tabs, "Você" / "Ela", switching whose history is shown.

**Calendar** — a month grid with `‹ ›` month arrows. Each day cell is filled with one of
five discrete flat blue steps based on that day's total (0, <1L, 1–2L, 2–3L, >3L). Flat
steps, not a continuous gradient. Today gets a border (M9: `--ink`, so it stays visible on a filled day). Days before the group's first
register, and days after today, are blank. The toggle opens on "Você". Day numbers sit on
the fills at the best available contrast; the 2–3 L step is a known 4.1:1 against AA's
4.5:1 and is accepted.

**Day detail** — tapping a day expands a panel below the calendar showing both members'
totals for that day and the full register list, reusing the same compact-row component
from Hoje (including tap-to-expand and, for your own registers, edit/delete).

**Month footer** — "Agosto: 61,2 L · média 2,4 L/dia · 22 de 25 dias".

### 5.5 Perfil

Settings and identity. Nothing competitive lives here.

- **Seu peixe** — your current fish, large. Tapping expands the fish gallery in place: a grid of all
  fish, unlocked ones in full colour and tappable, locked ones as a flat silhouette with
  the unlock condition below ("Sequência de 14 dias"). Selecting one saves immediately and
  the partner sees the change. (M10) A locked fish also shows how far you are under its condition:
  the number against the target ("12 de 14") and a slim 4 px bar (`bg-line` track, `bg-water` fill).
  Records show one decimal ("2,3 de 2,5"), accumulated litres whole ("84 de 150"), the rest whole
  numbers; a streak fish shows the current run, not the longest. Above the grid, one line counts the
  collection, the worn fish included: "9 de 18 peixes". The onboarding picker shows no progress.
  (2026-11-13) Every card in the grid is the same size, locked or not: the rows share one height, the
  card fills its cell, the border is 2 px whether the fish is worn or not (only its colour changes, as
  in the theme tiles), a locked card's progress sits at its bottom, an unlocked card's fish and name
  sit in its middle, and the fish shrinks on a narrow phone instead of spilling past the card.
- **Nome** — inline editable.
- **Cor** — a row of six flat accent swatches used for your name label under the tube
  and in the ranking. The water itself is always `--water` blue — it's water. (M10: under "Com
  cenário" each tube's water shifts toward its fish's habitat colour, §5.1.)
- **Tema** (M7) — five previewing tiles in a 3-column grid, each painted in that theme's own
  background, card and water colour, not the current theme's. Tapping applies it
  immediately, no save button. Lives per device in `localStorage`, not synced. Default
  "Fundo do mar". See the M7 spec §7 for the five token sets and the picker layout (M9: Tinta removed; a stored `tinta` falls back to
  Fundo do mar).
- **Tubo** (M10) — right under Tema, the two-option selector "Com cenário" (default) / "Só água".
  Per device in `localStorage` (`gymfishes:tube`), like the theme, and it applies to every tube that
  device shows, the partner's included. "Só água" is the plain tube: the theme's water, no scene, no
  bubbles, no colour shift (§5.1).
- **Instalar o app** (M9) — a ghost button between the group card and Sair, shown only while the browser has
  offered `beforeinstallprompt` and the app is not standalone; tapping it opens the browser's prompt. On an iPhone
  browser, not standalone, one line replaces it: "No iPhone: Compartilhar → Adicionar à Tela de Início".
- **Minhas garrafas** — list with volume; add, rename, change volume, or archive.
  Archiving hides a bottle from the register sheet but never rewrites history, because
  every register stores a snapshot of the bottle's name and volume at the time. The button
  reads "Remover" — that is what the user experiences — while the row is archived, never
  deleted.
- **Grupo** — group name, members, and the invite code with a copy button.
- **Sair** — sign out, with a confirm.
- **Sobre** — app version and build date. Useful when debugging a stale service worker.

---

## 6. Fish catalog and unlocks

Eighteen fish: four starters plus fourteen earned through achievements ("conquistas", M8,
2026-09-24; reworked in M10). Every achievement is an all-time fact of your own registers, so
nothing waits for a month to end and, once earned, a fish never re-locks. The ladder is paced so
that nothing opens before day 3 and a regular user (§ below) lands the whale around month four. The order
below is the order of the ladder and of the gallery, quickest first, which is also the animals'
real size, the whale last. Ids stay English; the pt-BR name is what the app shows.

| Fish | pt-BR | Habitat | Achievement, as shown |
|---|---|---|---|
| Guppy | Guppy | Rio | Inicial |
| Betta | Betta | Rio | Inicial |
| Goldfish | Kinguio | Rio | Inicial |
| Neon tetra | Neon | Rio | Inicial |
| Clownfish | Peixe-palhaço | Mar | Sequência de 3 dias |
| Pufferfish | Baiacu | Mar | Antes das 10h em 5 dias |
| Peacock bass | Tucunaré | Rio | Sequência de 5 dias |
| Tambaqui | Tambaqui | Rio | 5 dias com 2 L |
| Dorado | Dourado | Rio | 75 registros |
| Barracuda | Barracuda | Mar | Sequência de 10 dias |
| Mahi-mahi | Mahi-mahi | Mar | Um dia com 2,5 L |
| Grouper | Garoupa | Mar | 60 L acumulados |
| Pintado catfish | Pintado | Rio | 50 dias com registro |
| Pirarucu | Pirarucu | Rio | Sequência de 14 dias |
| Tuna | Atum | Mar | 15 dias com 2 L |
| Sailfish | Agulhão-bandeira | Mar | 250 registros |
| Shark | Tubarão | Mar | 150 L acumulados |
| Whale | Baleia | Mar | 100 dias com registro |

The achievement kinds, all derived from registers and evaluated in one place (`UNLOCKS` in
`catalog.ts`): a **streak** of N days in a row; **mornings**, registers before a given hour on N
different days; **goal days**, N days at or above a given volume; **days**, N different days with
any register; a **record**, one day at or above a volume; a **count** of registers; an accumulated
**volume**. "Antes das 10h" is the São Paulo wall clock (`hourOf` in `dates.ts`). Photos and
notes are not conditions: the photo path only lands after the upload, which would delay the popup
to the next register.

(M10) The M8 ladder (thirteen fish, done in about a month) was replaced by this one. The harder
targets re-lock some fish earned before M10 once, for example the shark's 50 registers becoming
200 L; that was accepted as the leanest path, with no schema change on the only database. Since every
condition is an all-time fact, nothing re-locks after this. The fish you wear stays yours in the
gallery, and a re-locked fish is celebrated again when re-earned (`seen_unlocks`). Four fish were
dropped, and `fishOf` shows a stored `fish_variant` of one of them as its replacement: seahorse as
barracuda, octopus as sailfish, turtle as mahi-mahi, dolphin as grouper (and `swordfish`, the first
drawing for the octopus's slot, as the sailfish that replaced it); any other unknown value shows the
guppy. The old condition "Registre com uma garrafa" went away with the fish it unlocked.

(2026-11-13) The targets were eased, same fish, same order, same kinds. Leo: "some of the achievements
are too hard or just impossible, like no one is going to drink 3.5 liters in a day … my gf only got to
the clown fish and its been 2 weeks already." The M10 ladder had been paced for someone who logs nine
days in ten at about 2,2 L; the regular user is now someone who misses about a day a week and drinks
about 1,7 L, with one day in four at 2 L or more (the pacing fixture, `regularUser.fixture.ts`). They
land three fish in the first ten days and the whale around day 114. A 30-day streak, a 3,5 L day and
45 days of 2 L were out of their reach. Lowering targets re-locks nothing; fish that the old data now
meets are each celebrated, one per register, as in the M10 update.

Every fish has a **habitat** (`HABITAT` / `habitatOf` in `catalog.ts`), which picks its tube's
scene and water colour (§5.1). Nine live in the river (freshwater): guppy, betta, kinguio, neon,
tucunaré, tambaqui, dourado, pintado, pirarucu. Nine live on the reef (saltwater): clownfish,
baiacu, barracuda, mahi-mahi, garoupa, atum, agulhão-bandeira, tubarão, baleia. Changing fish changes
the scene at once.

### How unlocks work

The gate is `ALL_FISH_AVAILABLE` in `catalog.ts`, read by `availableFish`, which the gallery
and the celebrations use. It was `true` for a few hours on 2026-09-24 and is `false` since the
achievements arrived; it stays as the one-line switch to open every fish again. The fish you
already wear is always yours in the gallery, so a choice made while every fish was open never
shows as locked.

Unlocked status is **derived**, never stored. A pure function takes your synced registers and
returns the set of unlocked ids:

```ts
unlockedFish(entries: Entry[], profileId: string): Set<FishId>
```

This means no extra table, no writes, no drift, and it self-heals if data changes.

Every condition is an all-time fact — longest streak ever, best day ever, accumulated volume,
number of registers, whether a bottle, a note or a morning register ever happened — so a fish
never re-locks when a streak breaks. The streak milestones the celebrations use (3, 5, 10, 14) are
read off the streak fish, so the two can never disagree.

The only stored value is `profiles.fish_variant` — your current choice — because the
other person has to see it.

"Newly unlocked, not yet celebrated" is tracked per device in `localStorage`
(`seen_unlocks`). A fish counts as seen only if it was already unlocked before the register
being evaluated: the phones stored all thirteen (then) while every fish was open, and that must not
silence the achievements. The set seeds itself with whatever is already unlocked the first
time it is needed, so a fresh device may miss a past celebration but never repeats one. The
fish is unlocked either way. Acceptable.

### Art

Since M7, each fish is drawn in code from a layered model rather than a fixed five-part
structure: `FishArt` (`features/fish/svg/types.ts`) is a silhouette `body` plus an ordered
list of `Layer`s — fins, shading, scales, head, mouth — built from shared pure helpers in
`features/fish/svg/helpers.ts` (`part`, `shade`, `stroke`, `rays`, `scaleRows`, `dots`,
`tone`), one file per fish, each under 200 lines. All eighteen face right in a shared
160×100 box. Instead of the accent and ink tokens, each fish draws from its own species
palette — hex constants in its art file, the one documented exception to the tokens-only
rule (§8), because a real betta is red and blue whatever the theme. `npm run fish:sheet`
renders all eighteen to a contact sheet (`scripts/fish-sheet.mjs` +
`scripts/fish-sheet.entry.tsx`) for a quick visual check outside the running app.

The public interface stays deliberately narrow so any single fish can later be swapped for a
Rive file without touching callers:

```tsx
<Fish variant="betta" state="idle" size={20} />
```

CSS keyframes drive a slow tail wag and vertical bob at rest, paused with the water whenever
the tube is hidden; the tube's own spring lifts the fish when a register lands.
`prefers-reduced-motion` disables both. States are `idle`, `still` and `locked` (every layer
flattened to `--ink-3` with no stroke, for the gallery).

---

## 7. Celebrations

All celebrations are evaluated by one pure function after a register is committed locally,
comparing the state before and after:

```ts
celebrationsFor(before: DayState, after: DayState): Celebration[]
```

| Trigger | Presentation | Text |
|---|---|---|
| New fish unlocked (§6) | Full screen | the achievement as a checked chip ("Sequência de 7 dias"), the fish springing in (M9: no ring), "Novo peixe!" + the name, "Escolher agora" / "Depois" |
| New personal best day | Full screen | "Novo recorde! 4,2 L" |
| Streak milestone (3/7/14/30, read off the streak fish) | Full screen | "🔥 7 dias seguidos!" |
| Took the lead today | Toast | "Você assumiu a liderança 🏆" |
| Round litre crossed (1L, 2L, 3L…) | Inline | water surge + count-up + "2 L hoje" |

**Rules that keep it from becoming noise:**

- At most **one** full-screen celebration per register. Priority is the table order:
  unlock > record > streak > lead > round litre.
- Anything outranked degrades to a toast, or is dropped if it was already inline. (M9) No toast is drawn while a
  full screen is up; outranked kinds are dropped, since the lead shows on Hoje's gap line and the streak on its chip.
- Record and streak screens dismiss on tap and auto-dismiss after 4 seconds; the unlock screen
  waits for "Escolher agora" or "Depois" (a tap outside counts as Depois).
- (M9) When the register that earned the unlock screen also put you in the lead, a flat yellow trophy (44px, the
  shared icon, named "Você está na frente") springs in above the achievement chip. Record and streak screens carry
  no marker, and the ring behind the fish is gone: the app has no pulse.
- Only your own *new* registers from the sheet are evaluated — edits and deletes never fire;
  anything they unlock is celebrated at your next register (`seen_unlocks`).
- "Took the lead" means overtaking a partner who has registered today.
- Only the lead celebration toasts, and only when no full screen is up; outranked unlocks are
  celebrated at the next register (M9). The round-litre caption replaces the Hoje gap
  line for 2,5 s.
- The personal-best celebration requires a previous best to beat, so day one is not a
  record.
- Nothing fires for registers that arrive via realtime from the other person. You only
  celebrate your own water.
- `prefers-reduced-motion` replaces every animation with a crossfade.

Implementation is a `motion` sequence per celebration type, over flat shapes — bubbles rising,
the fish leaping, the number counting. No particles, no bloom. The bubbles (`Bubbles.tsx`) are a
seeded, irregular field of fourteen: sizes 6–28 px skewed small, each with its own delay, speed,
rise and sideways sway, drawn as a thin ring with a translucent fill and a highlight dot, fading
in at the bottom and swelling as they fade at the top. Seeded so every recording is comparable. The unlock screen is the reward
screen (M8): yellow, until then the streak and first-place colour, also marks the achievement
just completed. `npm run celebration:shots` records the three full screens with Playwright
WebKit into `.tmp/celebracoes/` (a frame strip, the video and a GIF each), which is how they
are reviewed without a phone.

---

## 8. Design system

### Tokens

Defined once as CSS custom properties, consumed through Tailwind v4's `@theme`. Dark only —
there is no light palette to maintain. Since M7, dark theme token sets exist (five since M9, when Tinta was removed) instead of
one fixed palette — `--bg`, `--surface`, `--surface-2`, `--line`, `--ink`, `--ink-2`,
`--ink-3`, `--water`, `--water-edge`, `--water-hi` and `--ink-on-water` each vary by theme,
switched by `data-theme` on `<html>` and picked per device from Perfil. See the M7 spec §7.1
for the mechanism and §7.2 for the five value tables; default theme is Fundo do mar.

The rest hold the same value in every theme: `--ok` `#58CC02` (confirmation, set-state
chips), `--streak` `#FFC800` (streak chip, first place), `--danger` `#FF4B4B` (delete).

Six accent swatches for member colours — `#1CB0F6` blue, `#58CC02` green, `#FFC800` yellow,
`#FF9600` orange, `#CE82FF` purple, `#FF86D0` pink — picked to stay legible on `--bg` and to
remain distinguishable from each other in the tubes; unaffected by the theme.

### Rules

- **Flat only.** No gradients, no glow, no drop shadows on surfaces, and (M9) no pulse of any kind. Depth comes from a
  1px `--line` border and, on primary buttons, a 3–4px solid `--water-edge` bottom edge.
- **One accent at a time.** Beyond blue, only green (confirm), yellow (streak/first) and
  red (delete) exist. If a screen needs a fourth, the screen is wrong.
- (M10) **Two documented palettes** sit outside the tokens: each fish's species palette (§6 Art)
  and the aquarium's decor palettes, hex constants per habitat in `features/aquarium/art/river.ts`
  and `reef.ts` (the reef's tones pulled toward the ocean blue). The far bank, the far reef, the
  school and the jellyfish derive their tones from the tube's current water. Flat tones and a
  darkest-tone outline, like the fish: no gradients, glow or shadows.
- **Numbers carry the emphasis.** Totals are the largest, heaviest text on any screen.
- **Radius:** 16px cards and sheets, 12px controls, 10px keypad keys, 99px pills.
- (M9) Segmented controls use 15px labels; keypad keys are 48px tall with 20px / 800 digits; the toast keeps its
  text on one line up to the screen width.
- **Spacing:** 4px scale; 13px screen gutter; 11px between cards.
- **Type:** Nunito, self-hosted (Fontsource), weights 500 / 700 / 800, falling back to
  the system stack. Rounded and friendly — the Duolingo feel. Scale: 38 / 28 / 24 / 20 / 17 /
  15 / 13 / 11 / 10. Tight tracking (`-0.4px` and below) on large numbers only. Screen
  titles sit at 28px, centred (2026-10-23; 24px from M7, 20px before).
- **Labels** are 10px (M7, up from 9px), uppercase, `letter-spacing: 1px`, `--ink-3`,
  weight 800. The tab bar's names are the exception: 11px / 700, sentence case, in the tab's
  colour (screen-reader text only from 2026-10-23 to 2026-11-03).
- **Icons** (M7): one shared SVG set in `src/ui/icons.tsx` — stroke 2, round caps and
  joins, 24×24 viewBox, `currentColor` — replaces every emoji used as a UI icon: the tab
  bar, the register row's water-drop tile, the streak chip's flame, the register sheet's
  optional chips. Emoji remain only inside copy: "Nenhum registro hoje. Bora beber água.
  💧", "Ela venceu 🏆", celebration text.
- **Touch targets** never below 44px.
- **Press feedback:** every tappable control has a 100 ms flat `active` state; nothing
  relies on the removed tap highlight. (M9b) The press lands on the first frame and fades only on release; the primary button never changes its box when pressed or disabled; counted numbers use tabular digits.
- **Focus:** a 2px `--water` focus-visible ring, globally.
- **Safe areas:** `env(safe-area-inset-*)` on the tab bar and sheets.

### Motion

| Class | Duration | Easing |
|---|---|---|
| State/toggle | 150 ms | ease-out |
| Sheet in/out | 280 ms | spring, low bounce |
| Water level change | 1000 ms | spring, bounce 0.25 |
| Number count-up | 1000 ms | ease-out |
| Water surface wave | continuous loop | linear, see below |
| Celebration sequence | 900–1400 ms | `motion` spring + stagger |
| (M10) Aquarium bubble | one seeded burst per source every 8 s | linear rise, sway ease-in-out |
| (M10) Aquarium piece joins | 400 ms | ease-out, opacity only |

`motion` handles component and layout transitions and the celebration sequences; the water
and the fish idle loop are CSS keyframes. `prefers-reduced-motion` collapses everything to a
120ms crossfade. (M9b) The count-up starts from the number on screen, never from the previous target; the register sheet crossfades under reduced motion too. (M10) The water lands in a full second and the number counts with it, after Leo saw 0.6 s against 0.8 s on the canvas and asked for slower still (2026-10-20). (M10) The aquarium's bubbles are CSS keyframes on `transform` and `opacity` only, rising at `30 + 6 × radius` px/s; they pause with the waves and are left out under reduced motion, where the scene shows still. When a drink brings new pieces while Hoje is open they fade in over 400 ms; pieces already earned when Hoje opens are simply there, and nothing fades under reduced motion.

### Water surface

The water's top edge is never a straight line. Two SVG sine paths sit inside the tube's
clip region and drift horizontally at different speeds, so the crest never visibly repeats:

| | Back crest | Front crest |
|---|---|---|
| Amplitude | 4 px (M7, up from 3 px) | 3 px (M7, up from 2 px) |
| Period | 1.4 × tube width | 1.0 × tube width |
| Drift | 7 s per cycle | 4.5 s per cycle, opposite direction |
| Fill | `--water-hi` | `--water` |

Both are CSS `translateX` keyframe loops — GPU-composited, with no per-frame JavaScript.
The animation pauses when the document is hidden (`visibilitychange`) and when the tube
scrolls out of view (`IntersectionObserver`), so an idle app costs nothing.

This is **shape, not light**: flat fills and a wavy edge, no gradients and no glow.

When a register lands, the level springs to its new height over 1 s while the wave
amplitude briefly doubles and settles back over ~900 ms, so new water reads as a splash
rather than a rectangle getting taller. The fish is displaced upward by the same spring.

Under `prefers-reduced-motion` the wave is replaced by a static 3px `--water-hi` band and
the level change becomes a 120 ms crossfade.

### Natal

(2026-12-24) Leo: "I want a little christmas event, which until new year, every fish has a santa hat and
theres some christmas decoration through the app, and also in the tubes". It is on for the whole of
December in `APP_TZ` (`isDecember` in `lib/dates.ts`), so it ends by itself at midnight on 1 January and
returns the next December. Nothing is stored and there is no setting.

- **Fish:** every fish wears a santa hat wherever it is drawn, in colour on a locked silhouette too. One
  drawing, placed per species by `HAT_FIT`; the hanging end swings on a swimming fish.
- **Tubes:** a string of lights hangs from the rim from the first moment, empty tube included, with its
  middle left bare for the fish. From 667 to 1667 ml each step of the ladder (M10 §3.3) brings a Christmas
  piece along with the scene's own. River: snow on the rock, a small pine and snow on the log, a present
  and the crab's hat, lights wound round the root. Reef: a present, a branching coral dressed as the tree,
  a wreath on the anchor, the seahorse's hat. "Só água" stays plain water.
- **App:** the same lights over the title of the four tabs, never over the text, and snow on the tab bar's
  top edge and on the round button. All of it floats: no layout moves and no touch is taken.
- **Exception to "flat only":** each lit bulb has a faint two-step halo. Colours are the app's red, green
  and yellow plus a snow white.
- **Motion:** the pompom (1.3 s) and the lights (a 4.2 s cycle in three phases), `transform` and `opacity`
  only, paused with the waves, still under reduced motion.

Everything lives in `features/natal/`; to retire the event, delete the folder, `isDecember` and the lines
that import it.

---

## 9. Architecture

```
  iPhone — PWA installed to home screen
  ┌───────────────────────────────────────────────┐
  │  React 19 + TypeScript + Tailwind v4          │
  │  hand-written ui/ primitives  ·  motion       │
  │                                               │
  │  TanStack Query ── persisted ──┐              │
  │      │                          ▼             │
  │      │                   IndexedDB            │
  │      │                    · query cache       │
  │      │                    · outbox (writes)   │
  │      │                    · pending photos    │
  │      ▼                                        │
  │  selectors: rankings, streaks, unlocks        │
  │  (pure functions over the local mirror)       │
  └───────────────────────────────────────────────┘
        │  REST (writes, sync)   │  WebSocket (realtime)
        ▼                        ▼
  ┌───────────────────────────────────────────────┐
  │  SUPABASE (free tier)                         │
  │   Auth — email + password                     │
  │   Postgres — profiles, groups, bottles,        │
  │              entries  (+ RLS)                 │
  │   Realtime — entries changes for my group     │
  │   Storage — photos + thumbs (private bucket)  │
  └───────────────────────────────────────────────┘

  Hosting: Vercel, static output. No server runtime.
```

### Local-first, and why

The entire dataset is small — two people at roughly eight registers a day is about 6,000
rows a year, well under 1 MB of JSON. So the client keeps a **full mirror** and computes
every ranking, average, streak and unlock locally as pure functions.

This one decision buys a lot:

- Switching between Hoje / Semana / Mês / Total is instant, with no queries.
- Every ranking works offline.
- Realtime becomes trivial: an incoming row is appended to the mirror and every derived
  view recomputes.
- No SQL views, no RPC aggregations, no cache invalidation logic.

If the dataset ever outgrows this — years away, and only if more people join — the escape
hatch is a Postgres view plus a windowed query, without changing the UI.

### App frame (M7)

`#root` is a fixed-height flex column (`100dvh`) that never scrolls; each screen renders
inside its own `<main class="scroll-region">` — `AppShell` for the four tabs, `AuthFrame`
for login, sign-up and onboarding — so the tab bar and the update bar stay still while
content scrolls underneath. This is what stops iOS's document rubber-band and pinch/
double-tap zoom inside the installed PWA. See the M7 spec §4 for the full layout, the zoom
rules and the safe-area handling.

### Theming (M7)

Five dark themes are token sets: each is an `html[data-theme="<id>"] { --color-bg: …; }`
block in `styles/tokens.css` overriding the same custom properties Tailwind's utilities
already read, so theming needed no component changes. The choice lives in `localStorage`,
applied by a two-line boot script in `index.html` before first paint and by `useTheme()` at
runtime, which also updates `<meta name="theme-color">`. A WCAG/L* contrast audit in
`lib/contrast.ts` gates every theme's text and surface pairs. See the M7 spec §7 for the five
value tables and the picker. (M9) Breu's `--surface` is `#1B1E24` so cards clear the L* 5 floor.

### Stack

| Concern | Choice |
|---|---|
| Build | Vite 8 (rolldown) |
| Language | TypeScript, `strict` |
| UI | React 19 |
| Styling | Tailwind v4 + CSS custom properties |
| Components | Hand-written primitives in `src/ui/` (Button, Field, Segmented, Stepper, Toast, icons) |
| Routing | React Router (4 tab routes; the register sheet is `AppShell` state, not a route) |
| Server state | TanStack Query + IndexedDB persister |
| Local writes | `idb-keyval` for the outbox |
| Animation | `motion` (UI, celebrations) + CSS keyframes (water, fish idle) |
| PWA | `vite-plugin-pwa` (Workbox) |
| Backend | `@supabase/supabase-js` |
| Tests | Vitest + React Testing Library; Playwright smoke |
| Hosting | Vercel (static) |

### PWA specifics

- `display: standalone`, `orientation: portrait`, `theme_color: #0A1421`,
  `background_color: #0A1421`, icons as listed below. The `<meta name="theme-color">`
  follows the picked theme at runtime via `applyTheme` (M7).
- (M9) The manifest also carries `description`, `lang` and `id`. The icon is the owner's illustration of a fish
  in bed dreaming of a glass of water (`docs/img/icone-origem.jpg`): 512 and 192 `any`, a 180 Apple touch icon, and
  a maskable 512 with the scene at 80% on `#2B3D4B`. Only `icon-192.png` is precached; the other three are
  install-only and kept out by `globIgnores`.
- (M9) Perfil offers "Instalar o app" when the browser fires `beforeinstallprompt`; iOS has no install API, so an
  iPhone browser gets a one-line hint instead.
- Service worker precaches the app shell. Supabase requests are **never** cached by the
  service worker — TanStack Query's persisted cache is the only read cache, so there is
  one source of staleness instead of two.
- iOS caps Cache API storage at roughly 50 MB per partition and may evict after disuse.
  The shell is a few hundred KB, so this is only a concern for pending photo uploads,
  which is why photos are compressed to ~200 KB before they ever enter the outbox.
- No Background Sync API on iOS. The outbox flushes on app start, `visibilitychange` to
  visible, the `online` event, and after each successful mutation. Never in the background.
- A version string and build date are displayed in Perfil › Sobre. The worker is registered in
  prompt mode: when a new build is waiting, a flat bar above the tab bar reads "Nova versão
  disponível" with an "Atualizar" button. The bar lives in the app shell, which reserves its
  space so it never covers content; the worker registers on the first authenticated screen, so
  the login screen shows no prompt — a waiting build applies itself on the next cold open
  anyway. Nothing reloads on its own — a reload mid-register would drop the draft. New builds
  are checked for when the app returns to the foreground. The persisted query cache is keyed
  by the app version, so a version bump discards it; the outbox and seen unlocks are stored
  separately and survive. The outbox surviving means a changed `Entry` shape still needs a
  migration for queued ops, and a register queued at the very moment of a bump is invisible
  until its op lands and the next sync brings it back — accepted.
- Only the latin Nunito subsets ship; pt-BR needs nothing else, and the precache stays small.

---

## 10. Data model

```sql
-- ─── profiles ──────────────────────────────────────────────────────────
create table profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text not null check (char_length(display_name) between 2 and 20),
  fish_variant  text not null default 'guppy',
  accent        text not null default 'blue',
  created_at    timestamptz not null default now()
);

-- ─── groups ────────────────────────────────────────────────────────────
create table groups (
  id           uuid primary key default gen_random_uuid(),
  name         text not null check (char_length(name) between 1 and 40),
  invite_code  text not null unique check (invite_code ~ '^[A-Z2-9]{6}$'),
  created_by   uuid not null references profiles(id),
  created_at   timestamptz not null default now()
);

create table group_members (
  group_id    uuid not null references groups(id) on delete cascade,
  profile_id  uuid not null references profiles(id) on delete cascade,
  joined_at   timestamptz not null default now(),
  primary key (group_id, profile_id)
);

-- ─── bottles (personal) ────────────────────────────────────────────────
create table bottles (
  id           uuid primary key default gen_random_uuid(),
  profile_id   uuid not null references profiles(id) on delete cascade,
  name         text not null check (char_length(name) between 1 and 30),
  volume_ml    int  not null check (volume_ml between 1 and 10000),
  emoji        text,
  archived_at  timestamptz,
  created_at   timestamptz not null default now()
);

-- ─── entries ───────────────────────────────────────────────────────────
create table entries (
  id           uuid primary key,          -- client-generated, makes writes idempotent
  profile_id   uuid not null references profiles(id) on delete cascade,
  group_id     uuid not null references groups(id)   on delete cascade,
  total_ml     int  not null check (total_ml between 1 and 20000),
  composition  jsonb not null default '[]'::jsonb,
  note         text check (char_length(note) <= 140),
  photo_path   text,
  thumb_path   text,
  drank_at     timestamptz not null,
  drank_on     date not null,             -- set by trigger, local calendar day
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz                -- soft delete, so deletions can sync
);

create index entries_group_updated_idx on entries (group_id, updated_at);
create index entries_group_day_idx     on entries (group_id, drank_on);
```

### `composition`

A descriptive JSONB array; `total_ml` is authoritative. Kept as JSON rather than a child
table because nothing ever queries inside it — it exists to render
"1 × Garrafa azul + 300 ml".

```json
[
  { "kind": "bottle", "name": "Garrafa azul", "volume_ml": 1500, "qty": 1 },
  { "kind": "loose",  "amount_ml": 300 }
]
```

Bottle name and volume are **snapshotted** at write time, so renaming, changing the volume
of, or archiving a bottle never rewrites history.

### `drank_on` trigger

`drank_on` cannot be a generated column: `timestamptz at time zone 'America/Sao_Paulo'` is
`STABLE`, not `IMMUTABLE`, and generated columns require immutability. A trigger keeps it
correct and keeps the client from having to compute it.

```sql
create or replace function set_entry_day() returns trigger
language plpgsql as $$
begin
  new.drank_on   := (new.drank_at at time zone 'America/Sao_Paulo')::date;
  new.updated_at := now();
  return new;
end $$;

create trigger entries_set_day
  before insert or update on entries
  for each row execute function set_entry_day();
```

### `join_group` RPC

```sql
create or replace function join_group(code text)
returns uuid
language plpgsql security definer set search_path = public, pg_temp as $$
declare gid uuid;
begin
  if auth.uid() is null then
    raise exception 'invalid_code';
  end if;
  select id into gid from groups where invite_code = upper(code);
  if gid is null then
    raise exception 'invalid_code';
  end if;
  insert into group_members (group_id, profile_id)
  values (gid, auth.uid())
  on conflict do nothing;
  return gid;
end $$;
```

---

## 11. Security (RLS)

RLS is enabled on every table. The client talks straight to Postgres, so a wrong policy is
a data leak — these are the policies to get right and to check manually before shipping.

A `security definer` helper avoids the classic recursive-RLS trap, where a policy on
`group_members` queries `group_members`:

```sql
create or replace function is_group_member(gid uuid) returns boolean
language sql security definer stable set search_path = public, pg_temp as $$
  select exists (
    select 1 from group_members
    where group_id = gid and profile_id = auth.uid()
  );
$$;
```

`pg_temp` is pinned last deliberately: Postgres otherwise resolves temporary relations
*before* `pg_catalog`, so an unpinned definer function could be shadowed by a temp table.
Every `security definer` function in the project carries the same setting.

| Table | select | insert | update | delete |
|---|---|---|---|---|
| `profiles` | self, or shares a group with me | self only (`id = auth.uid()`) | self only | — |
| `groups` | `is_group_member(id)` or `created_by = auth.uid()` — the creator disjunct exists because `createGroup` uses `insert … returning` before the creator's membership row exists | `created_by = auth.uid()` | creator only | — |
| `group_members` | `is_group_member(group_id)` | self, and only into a group I created (otherwise use `join_group`) | — | self only (leave group) |
| `bottles` | `profile_id = auth.uid()` | self | self | self |
| `entries` | `is_group_member(group_id)` | `profile_id = auth.uid()` and `is_group_member(group_id)` | self only, and the row must remain in a group the author belongs to — `is_group_member(group_id)` in both USING and WITH CHECK, or an author could move an entry into a group they never joined | **not granted** — deletion is always a soft delete, i.e. an update setting `deleted_at` |

Bottles are strictly private — the partner never needs to read them, because every entry
carries its own snapshot. That keeps the policy trivial.

### Storage

Private bucket `photos`. Paths are `{group_id}/{profile_id}/{entry_id}.jpg` and
`{group_id}/{profile_id}/{entry_id}_thumb.jpg`.

- **read:** first path segment must be a group I belong to
- **write/delete:** first segment a group I belong to **and** second segment `auth.uid()`

Rendering uses signed URLs with a one-hour expiry, cached in the query cache.

### Manual RLS checklist (run before shipping)

Automated multi-user RLS tests would need a dedicated test project — deliberately skipped.
Instead, with two real accounts A and B in different groups, verify by hand:

1. B cannot read A's entries.
2. B cannot read A's bottles, even in the same group.
3. B cannot update or soft-delete A's entry.
4. B cannot insert an entry with `profile_id` set to A.
5. B cannot read A's photo objects.
6. B cannot insert themselves into A's group directly, only via `join_group`.
7. An invalid invite code raises `invalid_code` and creates nothing.

---

## 12. Sync, offline and the outbox

### Reads

On app start and on regaining focus, sync incrementally:

1. Derive `lastSyncAt` as the newest server `updated_at` present in the local mirror
   (optimistic rows carry an empty `updated_at` and are excluded, so client clocks never
   pollute the watermark).
2. `select * from entries where group_id = ? and updated_at > lastSyncAt`.
3. Merge into the mirror by `id`; drop rows with `deleted_at` set.
4. Nothing extra is stored: because the watermark is derived from the mirror itself, a
   crash between fetch and persist can never leave it ahead of the data.
5. Reads are paged in 1000-row windows (PostgREST caps a response there). The first-ever
   sync skips soft-deleted rows — an empty mirror has nothing to un-delete — and a
   deleted row newer than the resulting watermark is fetched and dropped on every pass
   until a newer live row moves the watermark. Windows are offset-based, so a row the
   other member updates between two pages of one first sync can shift out of a window and
   be missed until it changes again — accepted for two people.

Soft deletes are what make this correct — a hard delete would be invisible to a watermark
query. Profiles, group and bottles are small and refetched whole on focus.

### Realtime

One subscription: `postgres_changes` on `entries`, filtered `group_id=eq.<my group>`.
Inserts, updates and deletes patch the query cache directly via `setQueryData`. Realtime
is treated as an accelerator, never as the source of truth — the watermark sync on focus
is what guarantees correctness if a socket drops.

### Writes (the outbox)

Every mutation goes into a durable IndexedDB queue before it is attempted:

```ts
type OutboxOp =
  | { type: 'insert'; id: string; groupId; profileId; row; photo?: { photo: Blob; thumb: Blob }
      createdAt: number; attempts: number; rev: number }
  | { type: 'update'; id; groupId; profileId; patch; photo?; removePaths: string[]; …meta }
  | { type: 'delete'; id; groupId; profileId; patch; removePaths: string[]; …meta }
// 'delete' is sent as an update setting deleted_at; removePaths are cleaned up after it lands.
// rev bumps on every merge, so a send racing an edit can never drop the newer version.
```

- The UI updates optimistically the moment the op is enqueued. Pending entries render with
  a small dot; they stay editable — edits and deletes merge into the queued op.
- Entry ids are client-generated, so inserts are idempotent: `upsert` on conflict.
- Flush triggers: app start, `visibilitychange` → visible, `online`, and after each
  successful mutation. No background flushing — iOS has no Background Sync.
- Photos upload first; only when both objects land does the entry write go out carrying
  their paths. A failed photo upload retries with the op rather than orphaning the entry.
- Server rejections retry with exponential backoff, capped at 5 attempts and 60 seconds.
  After 5 failures the op is marked failed and surfaced in Hoje as "Falha ao enviar —
  tentar novamente", with a manual retry. Network and auth errors never count as attempts —
  offline is a wait, not a failure — and retry on the next flush trigger (or every 30 s
  while the browser still claims to be online). Nothing is ever silently dropped.
- Ordering is FIFO. An update or delete for an entry still queued is merged into the
  pending op instead of being enqueued separately, so a create-then-edit while offline
  produces one clean insert. A delete for an entry still queued as an insert simply drops
  the op — the entry never reached the server. Merging resets the attempt count.

### Conflicts

Only the author can edit an entry, so real conflicts require the same person on two
devices. Last write wins on `updated_at`. Documented and accepted; building anything more
would be exactly the kind of machinery this project avoids.

---

## 13. Photos pipeline

1. `<input type="file" accept="image/*">` — on iOS this presents camera or library. No
   custom camera UI.
2. Decode into a canvas, scale so the longest edge is ≤ 1080px, export JPEG at quality
   0.8. Result is typically 150–250 KB.
3. Also export a 96px square centre-cropped thumbnail at quality 0.7 (~8 KB). Generated
   client-side because Supabase image transformations are not on the free tier.
4. Both blobs go into the outbox; the original is discarded and never uploaded.
5. On flush, upload both to the private `photos` bucket, then write the entry with
   `photo_path` and `thumb_path`.
6. Lists render `thumb_path`; the expanded row and Histórico render `photo_path`. Signed
   URLs, one-hour expiry, cached.
7. Deleting an entry soft-deletes the row and removes both objects. If object removal
   fails, the row is still deleted — an orphaned object costs nothing and a cleanup can be
   done by hand.

At 200 KB per photo, the 1 GB free tier holds roughly 5,000 photos, or several years of
occasional use.

---

## 14. Error handling

The principle: **never fail silently, and never block the fast path**.

| Situation | Behaviour |
|---|---|
| Offline register | Succeeds locally, syncs later. A "sem conexão" pill appears in the header |
| Failed sync (transient) | Silent retry with backoff; nothing shown until 5 attempts fail |
| Failed sync (final) | Entry shows "Falha ao enviar — tentar novamente" with a retry button |
| Photo too large / unreadable | "Não foi possível usar essa imagem." Register proceeds without it |
| Expired session | Redirect to login, outbox preserved and flushed after re-auth |
| Invalid invite code | Inline "Código inválido" on the field |
| Realtime socket dropped | Silent. Focus-sync covers it. A stale-data pill appears after 5 minutes with no successful sync |
| Unexpected render error | Error boundary per tab: "Algo quebrou nesta aba" plus a reload button, so one broken screen never takes down the app |
| Name too short/long in Perfil | Inline field error, same strings as onboarding |
| Register above 20 L | "Máximo de 20 L por registro" under the CTA; CTA disabled |
| Sign-up returns no session | "Confira seu e-mail para confirmar a conta." |

---

## 15. Testing strategy

Testing concentrates where bugs would actually hurt: the pure functions that decide who is
winning. Those are cheap to test and expensive to get wrong.

**Vitest — pure logic (the priority):**
- `periods.ts` — day/week/month/total boundaries, Monday week start, São Paulo offset,
  month and week arithmetic across year boundaries
- `rankings.ts` — totals per member per period, ordering, ties, empty periods
- `averages.ts` — days-elapsed divisor, best day, days registered
- `streaks.ts` — consecutive days, today-not-yet-logged behaviour, gaps, backdated repair
- `features/fish/unlocks.ts` — every one of the eighteen fish conditions, boundary values
- `features/celebrations/engine.ts` — priority ordering, one-full-screen rule, day-one has
  no record
- `composition.ts` — bottles × quantity + loose amount, rounding, formatting
- `format.ts` — "1,8 L" vs "350 ml" thresholds, decimal comma

**Vitest + RTL — components:**
- Register sheet: bottle tap increments, running total, disabled CTA at zero
- Compact row: expand/collapse, edit and delete only on own entries
- Outbox: enqueue → optimistic render → confirm clears the pending dot

**Playwright — one smoke flow**, iPhone 14 preset, against the production build and the
cloud project with a throwaway account alone in its own group: login → register 500 ml →
appears in Hoje → appears in Ranking → survives reload → the register is deleted so the
run is idempotent. `npm run e2e`; credentials in `.env.local` without the `VITE_` prefix.

**Playwright — the celebration shots** (`npm run celebration:shots`, M8): not a pass/fail test
but the visual check for celebration work. It mounts each full-screen celebration on an iPhone
14 viewport in WebKit and writes a strip of frames at fixed moments, the video, and a GIF (via
Playwright's own ffmpeg plus Pillow) to `.tmp/celebracoes/`. `npm run fish:sheet` is the same
idea for the fish.

**Manual:** the RLS checklist in §11, plus installing to a real iPhone home screen and
verifying standalone display, safe areas, and an offline register surviving a force-quit.

No unit tests for RLS policies and no visual regression testing in v1 — both need
infrastructure that outweighs their value here.

---

## 16. Project structure

Small, focused modules. A file that grows past roughly 200 lines is a signal it is doing
too much.

```
src/
  main.tsx
  globals.d.ts            declares the Vite `define` globals (version, build date)
  app/
    routes.tsx            the route table: /hoje /ranking /historico /perfil — the tab bar
                           builds itself from it
    AppShell.tsx          fixed frame, tab bar, update bar; the register sheet is AppShell
                           state, not a route (deep-linking a modal buys nothing here)
    AuthFrame.tsx         the same frame without the tab bar, for login and onboarding
    Guard.tsx             session, profile and group checks before the tab shell
    RedirectIfAuthed.tsx  keeps a signed-in user out of /entrar and /criar-conta
    TabBar.tsx
    ErrorBoundary.tsx
  screens/
    auth/                 Login, SignUp
    onboarding/           Onboarding (nome → peixe → grupo)
    hoje/                 Hoje, ProgressStrip, MemberTube, WaveSurface, RegistersCard, EntryRow,
                           EntryList, SyncPill, useWavePause
    registrar/            RegisterSheet, BottleGrid, LooseAmount, OptionalChips, draft, submit
    ranking/              Ranking, PeriodControl, Standings, StatsCompare, MonthWrapUp
    historico/            Historico, CalendarGrid, DayDetail
    perfil/               Perfil, FishGallery, BottleManager, GroupCard
  features/
    auth/                 AuthProvider.tsx api.ts validate.ts
    entries/              api.ts cache.ts queries.ts mutations.ts outbox.ts outboxStore.ts
                           flush.ts sync.ts realtime.ts photos.ts
    bottles/              queries.ts mutations.ts BottleForm.tsx
    group/                queries.ts mutations.ts inviteCode.ts useGroupData.ts
    profile/              mutations.ts useBootstrap.ts
    fish/                 catalog.ts unlocks.ts Fish.tsx FishGrid.tsx svg/ (helpers.ts +
                           types.ts + one file per fish)
    celebrations/         engine.ts dayState.ts seenUnlocks.ts bubbleField.ts Bubbles.tsx
                           CelebrationProvider.tsx CelebrationScreen.tsx
    pwa/                  registerSW.ts UpdatePrompt.tsx useInstallPrompt.ts  (M9)
    theme/                themes.ts theme.ts useTheme.ts ThemePicker.tsx  (M7)
    natal/                the December event (§8 Natal): natal.ts, the hat, the lights, the snow, tube pieces
  lib/
    supabase.ts  env.ts  idb.ts  dates.ts  periods.ts  rankings.ts  averages.ts  calendar.ts
    wrapup.ts  streaks.ts  composition.ts  keypad.ts  gap.ts  accents.ts  format.ts  image.ts
    strings.ts  version.ts  contrast.ts (M7)  database.types.ts (generated, never hand-edited)
  styles/
    tokens.css  globals.css
  ui/                     Button, Field, ScreenHeader, Segmented, Stepper, Toast, icons.tsx (M7), useCountUp —
                           a few hand-written primitives, no component library
  test/                   setup.ts utils.tsx (Vitest setup and the render-with-providers helper)
e2e/                    smoke.spec.ts (Playwright)
playwright.config.ts
scripts/                fish-sheet.mjs + fish-sheet.entry.tsx (M7 — `npm run fish:sheet` renders
                        all 18 fish to a contact sheet)
                        celebration-shots.mjs + .entry.tsx + .html (M8 — `npm run
                        celebration:shots` records the three full-screen celebrations)
public/                 apple-touch-icon.png icon-192.png icon-512.png icon-maskable-512.png
                        manifest.webmanifest  (M9: the dreaming-fish icon set; no icon.svg, no favicon.svg)
docs/
  superpowers/specs/      this document
```

`lib/strings.ts` holds every pt-BR string. Not for future translation — so copy can be
reviewed in one place.

---

## 17. Out of scope for v1

Listed explicitly so they don't creep in:

- Push notifications and drink reminders
- Comments and emoji reactions
- Daily goals and goal-based ranking
- Charts and trend graphs
- Light theme, or a theme toggle
- Rive animations
- Desktop or tablet layouts
- More than one group per user
- Data export
- Password reset UI
- Anti-cheat of any kind
- Any language other than pt-BR

---

## 18. Future upgrades

Each is a self-contained addition, deliberately deferred:

- **Push notifications** — reminders and partner-activity nudges. Needs a server piece
  (Vercel function plus a cron) and a `push_subscriptions` table. Works on iOS 16.4+ only
  for home-screen-installed apps. The most likely first addition once the habit sticks.
- **Rive for one large moment** — the full-screen celebration or the Perfil fish gallery,
  where scale makes the quality visible. Requires ~$9/mo for `.riv` export. The
  `<Fish variant level state size />` boundary already permits a per-fish swap with no
  caller changes.
- **Duolingo-style reward animations** (Leo, 2026-09-24) — a flame that lights and burns on the
  streak screen (and something for 30 and 100 days, which no longer have a fish behind them),
  the fish leaping out of the tube on a record, a flat burst behind a new fish. Still flat, still
  no particles; the point is that every reward moves. `npm run celebration:shots` is the review
  loop for them, so each idea can be watched as a GIF before it ships.
- **Charts in Histórico** — a 14-day bar chart and a monthly trend line.
- **Incremental photo cleanup** — a scheduled job removing objects orphaned by failed
  deletes.
- **A third member** — the schema, RLS and the scrollable column strip already support it.
  The Ranking comparison card already renders one column per member.
