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
| Navigation | 4 tabs + center "+"; since 2.0 the last is Aquário, with the settings behind its gear | Each tab answers exactly one question |
| Register list | Compact rows with small thumbnail, tap to expand | Most registers have no photo; big cards would leave an uneven feed |
| Register input | Bottle chips + quick pills + numeric keypad | Fastest path; a draggable dial fights you at exactly 250 ml |
| Theme | **Dark only**, deep-sea | Chosen over light-only or both |
| Visual tone | Flat solid fills, 1px borders, solid bottom edge on buttons | Duolingo-like; since 2.0 gradients and light exist inside the water only |
| Look (2.0) | Mergulho: one body of water behind the whole app, the fish as deep as you drank | Leo picked it from three working mockups on 2026-12-24 and allowed light and depth inside the water; it replaces the tubes and cards |
| Water (2.0) | One WebGL2 canvas mounted once, screens ask it for a view | Every fish alive at 60 fps on a phone is out of reach for SVG; one canvas also lets the fish travel between tabs |
| Fish art | Flat cel-shaded illustrations of the real species, layered SVG in a 160×100 box, species palettes; Rive stays the later swap | Real silhouettes at the "first realistic betta" level, drawn in code as a stopgap (M7); a second animation library (GSAP) buys nothing `motion` and CSS don't already do; per-species palette is the one documented exception to the tokens-only rule |
| Rive | Optional future upgrade for **one** large moment | ~$9/mo for `.riv` export, plus a learning and illustration project |
| Component base | A few hand-written primitives in `src/ui/` (Button, Field, Segmented, Stepper, Toast, icons) | No component library: the flat style is a handful of classes, and a library would bring more than it saves |
| i18n | None — pt-BR strings in one module | Single locale forever |
| Overriding constraint | **Never overcomplicate anything** | Simplicity is a product feature, not a tradeoff |
| Display font | Nunito, self-hosted | System stack read generic on first real use (2026-09-01); ~30 KB buys the rounded Duolingo feel |
| App version | `package.json` version, injected at build, shown in Ajustes with the build date, and used as the persister `buster` | One number answers "which build is this phone on?" and a bump is what discards an old-shaped mirror |
| App frame (M7) | Fixed frame, inner scroll region; the document never scrolls | The only reliable way to stop iOS document rubber-band in standalone mode; also clips any horizontal overflow |
| Zoom (M7) | `maximum-scale=1, user-scalable=no`; honoured by installed apps | Installed home-screen apps honour the meta; Safari in the browser ignores it, which is fine. Accepted WCAG 1.4.4 trade-off for a two-person app whose type sizes are fixed by the spec |
| Themes (M7) | Five dark themes (six until M9) as token sets under `data-theme`, per device in `localStorage`, picked in Ajustes | Leo asked for a theme option explicitly. This is the leanest form: no sync, no schema, no new screen |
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
and re-share the code from **Ajustes** at any time.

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

(2.0, 2026-12-24) Rewritten with the Mergulho look; its design and the reasons are in
[`2026-12-24-mergulho-design.md`](2026-12-24-mergulho-design.md). What each screen was before (the tubes, the
cards, the header with a title) is in this file's history.

One body of water stands behind the whole app and everything read or pressed is written over it: amounts on top,
the shore at the foot. Changing tabs moves the same water and the same fish, it never loads another picture.

```
┌───────────────────────────────────────────────┐
│  Hoje   Ranking   ( + )   Histórico   Aquário │
└───────────────────────────────────────────────┘
```

Four tabs and a round "+" for the register sheet. Settings are `/aquario/ajustes`, behind the gear of Aquário,
with that tab still lit; `/perfil` redirects to `/aquario`. The bar is a 50px row over the home-indicator space
and each tab is a 26px icon over its name; the four icons are one family, the fish is a tambaqui.

**What the three water tabs share** (`screens/group.ts`, `ui/Placar`, `ui/Waterside`)

- **Placar:** both names in their colours and both amounts, 48px, the one ahead 1.2 times bigger; 38px once a total
  is longer than six characters and 33px past seven, so four-digit totals fit at 320px. One sentence under
  them says who is ahead ("Ana está 250 ml na frente") or who won. The sync pill (§14) takes its own centred line
  under it and no room otherwise. Alone in the group there is one amount and no sentence.
- **Water:** the biome of your own fish. A fish swims at the depth of what its owner drank: the more, the deeper.
- **Shore:** the dark ground at the foot, with a waved edge, that slides up over the water.
- A dark wash over the first 200px keeps the names readable. The page's `h1` is for screen readers only.

### 5.1 Hoje

The default screen. Answers *how are we doing right now* before anything is touched.

The Placar, the date and the streak ("13 dias", hidden at 0). The water is 2 L deep, deeper on a day that passes it,
with faint marks at 1 L and 2 L. The shore shows the last register in one line ("Ana bebeu 500 ml às 15:10");
tapping or pulling it opens the day.

**The day's registers** (`DayLedger`, shared with Histórico): two columns, one per person, newest first: time,
amount, bottles, note, photo. A photo opens on the whole screen. Your own rows open "Editar" and "Excluir". A
register in the outbox is marked and stays editable (§12); a failed one offers "tentar novamente".

**Empty:** "Beba água e seu peixe mergulha".

### 5.2 Registrar (modal sheet)

Opened by the "+", over the water. Closes by flicking the handle, tapping outside or Escape. Opened again within ten
minutes, a new register is as you left it; an edit closed without saving is given up.

- **The answer first:** your total on the Placar already counts what you are about to register, the sentence says
  how it leaves the two of you, and a pale copy of your fish waits at the depth you will reach.
- **The amount,** large, with its composition under it. ✕ clears it, ⌫ undoes the last tap, the dotted key opens the
  keypad.
- **Bottles** as drawings of their size: a tap adds one and the chosen one gets `− 1 +`. The last place is a new
  bottle.
- **`+100` `+200` `+250` `+500`** add to the one loose amount; the keypad replaces it.
- **Photo, note and time** are three icons beside the button, which waits for a photo still being prepared.
- **"Registrar 1 L"** is always in reach, disabled at zero. Saving is optimistic: the sheet closes, your fish comes up
  to eat and dives to its new depth.

Editing is the same sheet, filled in, with "Salvar alterações".

### 5.3 Ranking

Answers *who is winning*. `Semana | Mês | Total` with arrows, or a swipe on the water, to step through periods; it
opens on the month. The old "Hoje" period is gone, the Hoje tab is that. `Total` has no arrows, and there is no
future to step into. Past months of another year carry the year.

The Placar shows the period's totals and the leader swims deeper. Under them, four lines with both people and the
better number brighter: média por dia, melhor dia, dias registrados ("19 de 24"), registros. "Média por dia" divides
by the days elapsed in the period, not the days registered, so skipping a day costs you; for `Total` they count from
the group's first register.

**Month wrap-up** — during a month, if the last one has registers, "Novembro encerrado: Você venceu" with both
totals is the first thing ashore until dismissed (`gymfishes:wrapup:YYYY-MM`, per device). A tie reads "Empate";
somebody alone sees nothing.

### 5.4 Histórico

Hoje for any day, and the month at a glance. Opens on the last day with a register.

- **The day:** Placar, result ("Ana venceu por 250 ml") and date stay on top, with both fish at that day's depth.
  Arrows, a swipe on the water or a tap on the calendar change the day.
- **The month:** "Você venceu 12 dias, Ana 7" with both totals, then the calendar. Each day is a glass split in two,
  you on the left, in both people's colours; full is 2 L and a line above it means past 2 L. Exact amounts are in
  each day's accessible name.
- **That day's registers,** then **"Fotos de dezembro"**, a strip that opens large.

### 5.5 Aquário

Every fish you have, in the place it lives. One panorama, river on one side and sea on the other, scrolled sideways;
"Rio" and "Mar" jump to each. Fish leave the screen and come back. It opens where the fish you wear lives.

- **Earned fish** swim. The older ones you do not have yet are dark shapes. The four **secret** ones (§6) are a "?" on
  a stone on the bottom, never a shape.
- **Touching a fish** brings it big to the glass over a sheet: name, how it was earned, its colours, "Usar este
  peixe". A locked one shows its condition and a bar with numbers. A stone asks "Quem mora aqui?".
- **The chest in the sand, "Conquistas",** opens the list: "Quase lá" with the three closest, then every fish of the
  river and of the sea in big tiles. Secrets are called "Peixe secreto".
- "13 de 22 peixes" and the gear for the settings on top.

**Ajustes:** your name and its colour, the theme (samples of its water), "Cenário" (off leaves water and fish only;
`gymfishes:tube`, the key the tube had), your bottles (archived, never deleted), the group and its invite code,
"Instalar o app" (§9), sign out, and the version.

Login, sign-up and the first run stand in the same water; the four starters swim there and you pick one by touching
it.

---

## 6. Fish catalog and unlocks

Twenty-two (2.0): four starters, seventeen earned through achievements ("conquistas", M8, 2026-09-24; reworked in M10
and again in 2.0) and, last, a cat. Every achievement is an all-time fact of your own registers, so nothing waits for a
month to end and, once earned, a fish never re-locks. The order below is the order of the ladder and of the list,
quickest first for the regular user of `regularUser.fixture.ts`. Ids stay English; the pt-BR name is what the app shows.

| Fish | pt-BR | Habitat | Achievement, as shown |
|---|---|---|---|
| Guppy | Guppy | Rio | Inicial |
| Betta | Betta | Rio | Inicial |
| Goldfish | Kinguio | Rio | Inicial |
| Neon tetra | Neon | Rio | Inicial |
| Corydoras | Coridora, **secret** | Rio | 2 dias com registro (since 2.0) |
| Dwarf gourami | Colisa, **secret** | Rio | 6 registros (since 2.0) |
| Pleco | Cascudo, **secret** | Rio | 4 L acumulados (since 2.0) |
| Clownfish | Peixe-palhaço | Mar | Sequência de 3 dias |
| Peacock bass | Tucunaré | Rio | Sequência de 5 dias |
| Pufferfish | Baiacu | Mar | Antes das 10h em 5 dias |
| Dorado | Dourado | Rio | 75 registros |
| Tambaqui | Tambaqui | Rio | 5 dias com 2 L |
| Mahi-mahi | Mahi-mahi | Mar | 30 dias com registro |
| Grouper | Garoupa | Mar | 60 L acumulados |
| Pintado catfish | Pintado | Rio | 50 dias com registro |
| Barracuda | Barracuda | Mar | Sequência de 10 dias |
| Pirarucu | Pirarucu | Rio | Sequência de 14 dias |
| Tuna | Atum | Mar | 15 dias com 2 L |
| Whale | Baleia | Mar | 75 dias com registro |
| Sailfish | Agulhão-bandeira | Mar | 250 registros |
| Shark | Tubarão | Mar | 150 L acumulados |
| A cat and a stray | Nina (Big Bilba) e Fred, **secret** | Rio | 100 dias com registro |

**Secrets** (2.0, Leo: "every new fish is a ?"): the four new ones show neither shape nor name anywhere until earned,
only how to earn them (`isMystery`, `shownName`). If your partner wears one, it swims on Hoje like any other.

**`SINCE`** in `catalog.ts` is the release day of 2.0. The three quick ones count only the registers from it on, so nobody
opens the update and finds them already earned; Nina counts every day ever registered.

**Balance** (2.0): nothing asks for more than 2 L in a day (Leo: "we wont ever drink 2,5 liters"), so the mahi-mahi's
2,5 L day became 30 days with a register, and the "record" kind is gone. Nina took the whale's 100 days and the whale
moved to 75.

**Colours** (2.0): guppy, betta, kinguio, peixe-palhaço, coridora, colisa and cascudo have four varieties each. The first
is the default. The choice is stored after the fish in `profiles.fish_variant` (`guppy:azul`), so there is no migration.

The achievement kinds, all derived from registers and evaluated in one place (`UNLOCKS` in
`catalog.ts`): a **streak** of N days in a row; **mornings**, registers before a given hour on N
different days; **goal days**, N days at or above a given volume; **days**, N different days with
any register; a **count** of registers; an accumulated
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

Every fish has a **habitat** (`HABITAT` / `habitatOf` in `catalog.ts`), which picks the water it lives in: twelve in the
river and Nina with them, nine in the sea.

### How unlocks work

The gate is `ALL_FISH_AVAILABLE` in `catalog.ts`, read by `availableFish`, which the Aquário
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

Each fish is drawn in code from a layered model: `FishArt` (`features/fish/svg/types.ts`) is a silhouette `body`, a tail with
its pivot, an ordered list of `Layer`s, the fins that move on their own, the eyes and where the head ends. One file per
fish, in a shared 160×100 box, facing right, fetched when the fish is first drawn (2.0: together they would have tripled
the first load; the worker precaches them all). Each fish has its own species palette, hex constants in its art file, the
documented exception to the tokens-only rule (§8). `npm run fish:sheet` renders them all to a contact sheet.

There are two ways to see one. **Swimming**, in `features/world`: the drawing is a texture on a mesh that bends along the
spine and turns with a real front view. **Still**, `<Fish variant colour state size />`, for lists and buttons, and `locked`,
one flat shape or a "?" for a secret. Nina and Fred are a rig of their own in `features/cats`, over the water's canvas.

---

## 7. Celebrations

All celebrations are evaluated by one pure function after a register is committed locally,
comparing the state before and after:

```ts
celebrationsFor(before: DayState, after: DayState): Celebration[]
```

| Trigger | Presentation | Text |
|---|---|---|
| New fish unlocked (§6) | Full screen, in the deep | the achievement with a check, a shadow or a "?" that becomes the fish, "Novo peixe!" + the name, "Escolher agora" / "Depois". Nina: "Olha quem chegou!" and both cats swim in |
| New personal best day | Full screen | "Novo recorde! 4,2 L" |
| Streak milestone (3/7/14/30, read off the streak fish) | Full screen | "🔥 7 dias seguidos!" |
| Took the lead today | Toast | "Você assumiu a liderança 🏆" |
| Round litre crossed (1L, 2L, 3L…) | Inline | count-up + "2 L hoje" |

**Rules that keep it from becoming noise:**

- At most **one** full-screen celebration per register. Priority is the table order:
  unlock > record > streak > lead > round litre.
- Anything outranked degrades to a toast, or is dropped if it was already inline. (M9) No toast is drawn while a
  full screen is up; outranked kinds are dropped, since the lead shows on Hoje's gap line and the streak on its chip.
- Record and streak screens dismiss on tap and auto-dismiss after 4 seconds; the unlock screen
  waits for "Escolher agora", "Depois" or Escape (2.0: a tap on the water is for the fish).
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

(2.0) Every full screen happens in the same water: the camera goes down where it is dark and empty and the guest is a
living fish; a record or a streak takes your own fish down. Yellow marks the achievement just completed.
`npm run celebration:shots` records the three full screens with Playwright
WebKit into `.tmp/celebracoes/` (a frame strip, the video and a GIF each), which is how they
are reviewed without a phone.

---

## 8. Design system

### Tokens

Defined once as CSS custom properties, consumed through Tailwind v4's `@theme`. Dark only —
there is no light palette to maintain. Since M7, dark theme token sets exist (five since M9, when Tinta was removed) instead of
one fixed palette — `--bg`, `--surface`, `--surface-2`, `--line`, `--ink`, `--ink-2`,
`--ink-3`, `--water`, `--water-edge`, `--water-hi` and `--ink-on-water` each vary by theme,
switched by `data-theme` on `<html>` and picked per device from Ajustes. See the M7 spec §7.1
for the mechanism and §7.2 for the five value tables; default theme is Fundo do mar.

The rest hold the same value in every theme: `--ok` `#58CC02` (confirmation, set-state
chips), `--streak` `#FFC800` (streak chip, first place), `--danger` `#FF4B4B` (delete).

Six accent swatches for member colours — `#1CB0F6` blue, `#58CC02` green, `#FFC800` yellow,
`#FF9600` orange, `#CE82FF` purple, `#FF86D0` pink — picked to stay legible on `--bg` and to
remain distinguishable from each other in the calendar's glasses; unaffected by the theme.

### Rules

- **Flat controls, deep water** (2.0). Buttons, sheets and text are flat: no gradient, no glow, no drop shadow, no pulse,
  a 1px `--line` border where one is needed and a solid `--water-edge` bottom edge on primary buttons. Light, colour that
  falls with depth and haze belong to the water alone, where they mean something: how deep you are.
- **One accent at a time.** Beyond blue, only green (confirm), yellow (streak/first) and
  red (delete) exist. If a screen needs a fourth, the screen is wrong.
- **Two documented palettes** sit outside the tokens: each fish's species palette (§6 Art) and the scenery's
  (`features/world/scenery/palette.ts`). The water's colours are per theme and biome in `features/world/water.ts`.
- **Numbers carry the emphasis.** Totals are the largest, heaviest text on any screen.
- **Radius:** 16px cards and sheets, 12px controls, 10px keypad keys, 99px pills.
- Segmented controls are words with a short underline (2.0); keypad keys are 48px tall with 20px / 800 digits; the toast
  keeps its text on one line up to the screen width.
- **Spacing:** 4px scale; 13px screen gutter; 11px between cards.
- **Type:** Nunito, self-hosted (Fontsource), weights 500 / 700 / 800, falling back to
  the system stack. Rounded and friendly — the Duolingo feel. Scale: 38 / 28 / 24 / 20 / 17 /
  15 / 13 / 11 / 10. Tight tracking (`-0.4px` and below) on large numbers only. Screen
  titles sit at 28px, centred (2026-10-23; 24px from M7, 20px before).
- **Labels and buttons** are sentence case (2.0; small uppercase before): labels 15px / 700 in `--ink-2`, buttons
  17px / 800 and at least 48px high. The tab bar's names are 11px / 700.
- **Icons** (M7): one shared SVG set in `src/ui/icons.tsx` — stroke 2, round caps and
  joins, 24×24 viewBox, `currentColor` — replaces every emoji used as a UI icon. Emoji
  remain only in celebration text and in the name of a bottle.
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
| A register lands | the fish comes up to eat, then dives | the swimming engine |
| Change of tab, sheet or day | the camera eases to the new view | spring, interruptible |
| Number count-up | 1000 ms | ease-out |
| Water, fish, scenery | continuous | one canvas, see below |
| Celebration sequence | 900–1400 ms | `motion` spring + stagger |

`motion` handles the sheets, the shore and the celebration sequences; the water and everything in it is one canvas.
`prefers-reduced-motion` shows the water as a still picture and turns every movement into a 120ms crossfade. The count-up
starts from the number on screen, never from the previous target.

### The water

(2.0) One WebGL2 canvas (`features/world`), mounted once by the shell behind every tab. A screen says what it wants to see
with `useShot` (biome, where the surface and the bottom are, who swims and how deep) and the camera eases there; the
newest mounted view wins, so a sheet borrows the water and gives it back. Back to front: water, far scenery, fish,
near scenery. Two painted panoramas of 1500px, river and sea, meet at a river mouth; their planes slide at different
speeds.

- **Fish** bend along the spine, turn with a real front view, breathe, and each kind has its own habits. The two you wear
  stay whole on the screen on every tab but Aquário.
- **Touching the glass:** the shy ones flee, the bold ones come to look, and knocking on and on makes them all wary.
- **It costs nothing when nobody looks:** no frames while the page is hidden.
- **Without WebGL2, with reduced motion or after a lost context** the same view is a still picture: a gradient and the
  still fish at the right depths.

### Natal

(2026-12-24) Leo: "I want a little christmas event, which until new year, every fish has a santa hat and
theres some christmas decoration through the app, and also in the tubes". It is on for the whole of
December in `APP_TZ` (`isDecember` in `lib/dates.ts`), so it ends by itself at midnight on 1 January and
returns the next December. Nothing is stored and there is no setting.

- **Fish:** every fish wears a santa hat wherever it is drawn, in colour on a locked silhouette too. One
  drawing, placed per species by `HAT_FIT`; the hanging end swings on a swimming fish.
- **Tubes** (gone with them in 2.0): a string of lights hangs from the rim from the first moment, empty tube included, with its
  middle left bare for the fish. From 667 to 1667 ml each step of the ladder (M10 §3.3) brings a Christmas
  piece along with the scene's own. River: snow on the rock, a small pine and snow on the log, a present
  and the crab's hat, lights wound round the root. Reef: a present, a branching coral dressed as the tree,
  a wreath on the anchor, the seahorse's hat. "Só água" stays plain water.
- **App:** a string of lights once, in the shell, under the status bar of every tab and never over the text, and snow on the tab bar's
  top edge and on the round button. All of it floats: no layout moves and no touch is taken.
- **Exception to "flat only":** each lit bulb has a faint two-step halo. Colours are the app's red, green
  and yellow plus a snow white.
- **Motion:** the pompom (1.3 s) and the lights (a 4.2 s cycle in three phases), `transform` and `opacity`
  only, still under reduced motion.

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
inside its own `<main class="scroll-region">` — `AppShell` for the four tabs and the settings, `AuthFrame`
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
- (M9) Ajustes offers "Instalar o app" when the browser fires `beforeinstallprompt`; iOS has no install API, so an
  iPhone browser gets a one-line hint instead.
- Service worker precaches the app shell. Supabase requests are **never** cached by the
  service worker — TanStack Query's persisted cache is the only read cache, so there is
  one source of staleness instead of two.
- iOS caps Cache API storage at roughly 50 MB per partition and may evict after disuse.
  The shell is a few hundred KB, so this is only a concern for pending photo uploads,
  which is why photos are compressed to ~200 KB before they ever enter the outbox.
- No Background Sync API on iOS. The outbox flushes on app start, `visibilitychange` to
  visible, the `online` event, and after each successful mutation. Never in the background.
- A version string and build date are displayed in Ajustes. The worker is registered in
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
Inserts, updates and deletes patch the query cache directly via `setQueryData`, once the
history is there: only a whole load may start the mirror, because a lone row would pass for
all of it and move the watermark. Local writes keep the same rule. Realtime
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
  while the browser still claims to be online). Opening the app gives a failed op its five
  attempts back. Nothing is ever silently dropped.
- A new version discards the mirror but not the queue: the first load puts what is still
  queued back on screen.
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
| Failed sync (final) | A "Falha ao enviar" pill in the header; the entry offers "tentar novamente"; tried again when the app opens |
| Photo too large / unreadable | "Não foi possível usar essa imagem." Register proceeds without it |
| Expired session | Redirect to login, outbox preserved and flushed after re-auth |
| Invalid invite code | Inline "Código inválido" on the field |
| Realtime socket dropped | Silent. Focus-sync covers it. A stale-data pill appears after 5 minutes with no successful sync |
| Unexpected render error | Error boundary per tab: "Algo quebrou nesta aba" plus a reload button, so one broken screen never takes down the app |
| Name too short/long in Ajustes | Inline field error, same strings as onboarding |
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
    routes.tsx            the route table: /hoje /ranking /historico /aquario — the tab bar
                           builds itself from it — and /aquario/ajustes
    AppShell.tsx          fixed frame, tab bar, update bar; the register sheet is AppShell
                           state, not a route (deep-linking a modal buys nothing here)
    AuthFrame.tsx         the same frame without the tab bar, for login and onboarding
    Guard.tsx             session, profile and group checks before the tab shell
    RedirectIfAuthed.tsx  keeps a signed-in user out of /entrar and /criar-conta
    TabBar.tsx
    ErrorBoundary.tsx
  screens/
    auth/                 Login, SignUp
    onboarding/           Onboarding (nome → peixe → grupo), StarterPicker, InviteCode
    group.ts              who is in the water and the sentence about them, the same on every tab
    hoje/                 Hoje, LastRegister, DayLedger, LedgerRow, SyncPill
    registrar/            RegisterSheet, BottleShelf, Vessel, NewBottle, AmountPad, Extras, landing, draft, submit
    ranking/              Ranking, PeriodControl, StatsCompare, MonthWrapUp
    historico/            Historico, MonthCalendar, DayGlass, MonthLine, MonthPhotos
    aquario/              Aquario, Chest, Stone, Album (the list), FishSheet, Colours, collection.ts, panorama.ts
    perfil/               Ajustes, NameAndColour, BottleManager, GroupInfo
  features/
    auth/                 AuthProvider.tsx api.ts validate.ts
    entries/              api.ts cache.ts queries.ts mutations.ts outbox.ts outboxStore.ts
                           flush.ts sync.ts realtime.ts photos.ts
    bottles/              queries.ts mutations.ts BottleForm.tsx
    group/                queries.ts mutations.ts inviteCode.ts useGroupData.ts
    profile/              mutations.ts useBootstrap.ts
    fish/                 catalog.ts unlocks.ts colours.ts progress.ts Fish.tsx Nina.tsx svg/ (helpers.ts +
                           types.ts + one file per fish)
    world/                the water (§8): shot.ts is all a screen needs; draw/ swim/ scenery/
    cats/                 Nina and Fred: NinaEFred.tsx (alive), NinaStill.tsx
    celebrations/         engine.ts dayState.ts seenUnlocks.ts deep.ts NinaArrives.tsx
                           CelebrationProvider.tsx CelebrationScreen.tsx
    pwa/                  registerSW.ts UpdatePrompt.tsx useInstallPrompt.ts  (M9)
    theme/                themes.ts theme.ts useTheme.ts ThemePicker.tsx  (M7)
    natal/                the December event (§8 Natal): natal.ts, the hat, the lights, the snow
  lib/
    supabase.ts  env.ts  idb.ts  dates.ts  periods.ts  rankings.ts  averages.ts  calendar.ts
    wrapup.ts  streaks.ts  composition.ts  keypad.ts  gap.ts  accents.ts  format.ts  image.ts
    strings.ts  version.ts  contrast.ts (M7)  database.types.ts (generated, never hand-edited)
  styles/
    tokens.css  globals.css
  ui/                     Button, Field, Placar, Waterside, Shore, Segmented, Stepper, PhotoView, Toast, icons.tsx, useCountUp —
                           a few hand-written primitives, no component library
  test/                   setup.ts utils.tsx (Vitest setup and the render-with-providers helper)
e2e/                    smoke.spec.ts (Playwright)
playwright.config.ts
scripts/                fish-sheet.mjs + fish-sheet.entry.tsx (M7 — `npm run fish:sheet` renders
                        every fish to a contact sheet)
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
