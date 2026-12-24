# Termômetro e nomes nos peixes: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task (native, one session: the tasks share the same six files). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the dive into a thermometer: 0 at the bottom, each fish at its level, a slim scale at the right edge and a name tag under each fish.

**Architecture:** `depth.ts` stays the only place that turns ml into a height, and gets simpler: one straight scale, always whole on the screen. The thermometer and the tags are plain HTML over the canvas, drawn by `World.tsx` for both the living and the still water. The scale stands still, so the engine stops reporting ticks and reports where each fish is instead.

**Tech Stack:** React 19, TypeScript strict, Tailwind 4, WebGL2 world in `src/features/world/`, Vitest + React Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-24-mergulho-design.md`, sections *Thermometer* and *Name tags*. The picked mockup is option A in `.tmp/gatos/regua/` (`fonte/src/features/world/Regua.tsx`, `Termometro`): a picture to match, not code to copy.

## Global Constraints

- Branch `gatos`, local only. Nothing is pushed or deployed without Leo's yes.
- Do not start before the turn/3D work in `src/features/world/{draw,swim}/` is reviewed and committed; this plan does not touch those folders.
- It is a PWA on an iPhone: look at it installed (safe areas 59/34 px, no browser bars), at 375×667, 393×852 and 430×932. `.tmp/gatos/regua/fotos.mjs` does that.
- UI text in pt-BR, only from `src/lib/strings.ts`; amounts through `formatVolume`. The names come from `memberName`.
- Colours only from tokens (`--color-accent-*`, `--color-bg`). No `any`. Files near 200 lines at most.
- The world is `aria-hidden`; the placar already says every amount.
- With reduced motion nothing glides: marks, bars and tags are simply in place.

## Review Focus

1. A day or month with more than 2 L (2,35 L; 40 L in Ranking): the top of the scale is the largest amount and the labels stay apart. Task 2.
2. Little free water (375×667 with the add sheet open, or the shore pulled up to 120 px): fewer labels, none over another; tags stay above the shore. Tasks 2 and 3.
3. Both with nothing, or the same amount and the same fish: a dot at 0 in each bar, both tags readable. Tasks 2 and 3.
4. A group of one person: one bar, one tag. Task 2.
5. No WebGL2, or offline on the first open: thermometer and tags are there with the still picture. Task 3.

---

### Task 1: More water is higher

**Files:** Modify `src/features/world/{depth,camera,shot,StillWater}.ts*`, `src/features/celebrations/deep.ts`, and every `floorMl` in `src/` (Hoje, Histórico, Ranking, RegisterSheet, Ajustes, Aquario, Waterfront). Test `camera.test.ts`, `deep.test.ts`, `World.test.tsx`, `shoal.test.ts`.

**Interfaces, produced:**
- `Shot.fullMl: number` (renamed from `floorMl`): ml on top of the scale.
- `type Depths = { surface: number; floor: number; pad: number; zero: number; full: number }`, screen px; `zero` and `full` are the y of 0 ml and of `fullMl`.
- `depthsOf(shot: Pick<Shot, 'top' | 'bottom' | 'fullMl'>): Depths`, `depthY(ml, shot, of?): number`, `mlAt(y, shot): number` (the inverse, not clamped).

- [ ] **Step 1: failing tests** in `camera.test.ts`, in place of the ones about diving, pushing apart and the surface leaving the screen:

```ts
it('has nothing drunk at the bottom and 2 L on top', () => {
  expect(depthY(0, hoje(0, 0))).toBeGreaterThan(depthY(1000, hoje(0, 0)))
  expect(depthY(1000, hoje(0, 0))).toBeCloseTo((depthY(0, hoje(0, 0)) + depthY(2000, hoje(0, 0))) / 2, 5)
})
it('is the same scale whatever they drank', () => expect(depthY(500, hoje(0, 1500))).toBe(depthY(500, hoje(1900, 250))))
it('always shows the whole column', () => { const v = depthsOf(hoje(250, 1900)); expect([v.surface, v.floor]).toEqual([170, 620]) })
it('leaves a whole fish over the top mark, and a fish with its name under the lowest', () => {
  const v = depthsOf(hoje(0, 0))
  expect(v.full - 170).toBeCloseTo(54, 0)
  expect(620 - v.zero).toBeCloseTo(82, 0)
})
it('shrinks that room in little water', () => {
  const v = depthsOf(hoje(0, 0, { top: 200, bottom: 320 }))
  expect(v.zero - v.full).toBeGreaterThan(70)
})
it('finds the amount of a height', () => expect(mlAt(depthY(1300, hoje(0, 0)), hoje(0, 0))).toBeCloseTo(1300, 5))
```

  `deep.test.ts` keeps its assertions. `World.test.tsx` and `shoal.test.ts`: turn "deeper" round where the test is about more water.
- [ ] **Step 2:** `npx vitest run src/features/world/camera.test.ts src/features/celebrations/deep.test.ts` fails on the direction.
- [ ] **Step 3: implement.** Room over the top mark `min(54, free * 0.14)`, under the lowest `min(82, free * 0.2)`; `surface = top`, `floor = bottom`, `pad` = the room on top (the water's colours use it). `deep` becomes `top: -OVER, bottom: height + UNDER` for every cast, with `ml: mlAt(y, shot)`; its `PAD` and thirds go. Ranking's `fullMl` becomes `Math.max(GLASS_ML, most)`.
- [ ] **Step 4:** those tests and `npx tsc -b --noEmit` pass; `grep -rn floorMl src` is empty.
- [ ] **Step 5:** commit `feat(mundo): more water is higher, on one straight scale`.

### Task 2: The thermometer

**Files:** Create `src/features/world/marks.ts`, `src/features/world/Thermometer.tsx`, and tests for both. Modify `shot.ts`, `World.tsx`, `engine.ts`, `shoal.ts:62-67`, `Nina.tsx:20-26`, `src/screens/group.ts`, Hoje, Histórico, Ranking, RegisterSheet and their tests.

**Interfaces:**
- Consumes: `depthsOf`, `depthY`, `Shot.fullMl` from Task 1.
- Produces: `Shot.scale?: boolean` in place of `ticks`; `Swimmer.name?: string` and `Swimmer.accent?: Accent`, filled by `inTheWater`; `marksOf(fullMl: number, px: number): { labels: number[]; ticks: number[] }`; `RAIL = 84` and `railOf(shot): number` (84 with a scale, else 0) in `marks.ts`; `<Thermometer shot={shot} still={boolean} />`.

- [ ] **Step 1: failing tests** `marks.test.ts`:

```ts
it('labels every half litre on a day', () => expect(marksOf(2000, 345)).toEqual({ labels: [0, 500, 1000, 1500, 2000], ticks: [250, 750, 1250, 1750] }))
it('goes on past 2 L', () => expect(marksOf(2350, 345).labels).toEqual([0, 500, 1000, 1500, 2000]))
it('has fewer labels in little water', () => expect(marksOf(2000, 130).labels).toEqual([0, 1000, 2000]))
it('keeps round numbers for a month', () => expect(marksOf(40_000, 345).labels).toEqual([0, 10_000, 20_000, 30_000, 40_000]))
it('never puts two labels closer than 44 px', () => {
  for (const full of [2000, 2350, 9700, 38_000, 412_000]) for (const px of [70, 130, 250, 345, 420]) {
    const { labels } = marksOf(full, px)
    if (labels.length > 1) expect((labels[1]! / full) * px).toBeGreaterThanOrEqual(44)
  }
})
```

  `Thermometer.test.tsx`: the labels read `0`, `500 ml`, `1 L`, `1,5 L`, `2 L`; one `[data-bar]` per named swimmer in the order of the cast, with `data-share` `0`, `0.75`, `1`; one bar for one person; a ghost adds a `[data-landing]` to its owner's bar and no bar of its own. Hoje, Histórico, Ranking and RegisterSheet tests: `currentShot()?.scale` is `true`; Aquario and Ajustes have none.
- [ ] **Step 2:** they fail.
- [ ] **Step 3: implement.** Steps to choose from: 500 and 1 000, 2 000, 5 000 times powers of ten; the first whose labels are 44 px apart, ticks half-way. Look: 10 px from the edge, bars 6 px wide and 3 px apart, track `bg` at 50 %, labels 13 px extrabold white; the track runs 3 px past both end marks so the round cap is centred on the mark; an empty bar is a 6 px dot. Fill and marks move by `transform` (700 ms and 300 ms, `cubic-bezier(0.23,1,0.32,1)`), nothing with `still`. The ghost's fill lies under the solid one at 45 %, matched by accent. Fish and Nina keep left of `railOf(shot)`, and the half of `sides` is the half of what is left. `[data-tick]`, `ticks` in the engine and `moved`'s first argument go away.
- [ ] **Step 4:** the world and screen tests and `tsc` pass.
- [ ] **Step 5:** commit `feat(mundo): a thermometer beside the fish`.

### Task 3: A name on every fish

**Files:** Create `src/features/world/NameTags.tsx` and its test. Modify `engine.ts` (`tell`), `World.tsx`, `StillWater.tsx`.

**Interfaces:**
- Consumes: `Swimmer.name`, `Swimmer.accent`.
- Produces: `type Place = { key: string; x: number; y: number; down: number }`; `Host.moved: (x: number, fish: readonly Place[]) => void`; `tagAt(place: Place, half: number, shot: Shot, width: number): { x: number; y: number }`, pure.

- [ ] **Step 1: failing tests:** `tagAt` puts the tag 5 px under the fish, keeps `half + 6` px from both edges and from the rail, and never lower than `shot.bottom - 22`. In `World.test.tsx`: two named swimmers show `Você` and `Ana`; a ghost, a swimmer without a name and a shot with `scroll` show none; the tags are there in the still picture.
- [ ] **Step 2:** they fail.
- [ ] **Step 3: implement.** 13 px extrabold in the accent on a pill of `bg` at 62 %, radius 8, at most 120 px wide with an ellipsis, `pointer-events: none`. Moved by `transform` from `moved`, Nina through `pets.get(key).at()`; hidden until the fish is on the screen; the still picture places it from the fish's box.
- [ ] **Step 4:** pass, then commit `feat(mundo): a small name under each fish`.

### Task 4: Look, harden, check

- [ ] Phases 3 to 6 of `designing-frontend` (`impeccable`, `emil-design-eng`, `animate`, `break-ui`, `include`, `mobile-native`).
- [ ] Rebuild the demo (`bash .tmp/gatos/demo/montar.sh`). Photograph Hoje, Histórico, Ranking, the add sheet with and without an amount, editing a register down, and a celebration, on the three phone sizes as the installed app: 0 against 1,5 L, the same fish at 1 L and 850 ml, equal amounts, 2,35 L, Nina with a fish. Known from the mockup, to check: Nina's back half left the screen on the left, and "500 ml" was touched by a fish when the rail was 62 px.
- [ ] `npx vitest run --dir src`, `npx tsc -b --noEmit`, `npm run build`, and the stand-in e2e (`normal`/chromium, `vazio`/webkit).
- [ ] One fresh reviewer over the whole diff; fix; commit. Then show Leo.
