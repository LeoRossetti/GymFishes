# Mergulho — the new look, the living fish and Nina

**Date:** 2026-12-24
**Status:** direction picked by the owner (Mergulho, with the changes below); built on branch `gatos`; nothing goes live without his yes
**Replaces:** the look of M7 (§4, §5, §7, §8) and the tubes of M10. Data, sync, periods, rankings and achievements' rules stay.

## 1. What the owner asked for

1. Mergulho, with a better background.
2. How much each one drank must be readable the moment the app opens. The marks on the right edge are out.
3. Fish that turn like animals, not like deflating paper; they answer when you touch the glass.
4. A tab bar with well-drawn icons; the fish icon must be a good fish, and its tab must be about fish.
5. The collection as a river and a sea with every fish swimming, wider than the screen, scrolled sideways.
6. In it, a button that belongs to the scene and opens a good-looking list of fish and achievements.
7. A Histórico that is not empty.
8. New fish (coridora, colisa, cascudo, and Nina with Fred) are a "?" until earned; colours to choose for some fish.

## 2. The idea

One body of water behind the whole app. It is mounted once in the shell and never goes away; changing tabs moves
the camera. Everything you read or press is plain HTML above it: the **placar** on top, the **shore** at the bottom.

**Placar.** The same block, in the same place, on Hoje, Ranking and Histórico: `Você` on the left and the partner on
the right, each in their accent, with the amount in 44px numbers under the name, and one sentence below
("Ana está 250 ml na frente"). It is the first thing on the screen. In the add sheet your number counts up as you type.

**Thermometer** (picked by Leo on 2026-12-24 out of four, in place of the dive and its 1 L and 2 L ticks). A scale at the
right edge of the water, `0` at the bottom and 2 L on top, or the largest amount when somebody passed 2 L. One thin bar for each person, in their
accent and in the order of the placar, filled up to what they drank. Every fish swims at its own level: nothing drunk is
at the bottom, and more water is higher. Levels are exact; fish that would lie over each other keep to a half each, as before.
Two that never stop swimming (shark, tuna, sailfish, mahi-mahi), or two Ninas, lean up to 20 px apart instead, and two names that meet make way up and down. In little water, as over the add
sheet, fish are a bit smaller, and one at 0 or 2 L may stand a few px off its mark so that all of it shows.
It stands on Hoje, Histórico, Ranking and the add sheet, where the see-through part of your bar is where you would land,
and the see-through fish rises out of your own and goes along with it. Fish never swim over its numbers.

**Name tags.** A small tag under each fish in its owner's accent (`Você`, or the partner's name), so that two of the same
fish can be told apart. Not on the see-through fish, not in the Aquário, not in a celebration.

**Shore.** The dark ground with the waved edge from the mockup. On Hoje it holds the last register and pulls up into the day.

**Hoje.** Placar, date and streak, the two fish at their levels beside the thermometer, the shore.

**Ranking.** Placar for the period, the two fish at their levels beside the thermometer, the winner on top, shore with Semana/Mês/Total and the comparison.

**Histórico.** Hoje for any day. The water shows the chosen day: its placar, both fish at that day's levels; they rise or
sink when the day changes. Under it, on the shore: the month as a calendar in which every day is a small glass split in two,
your water and the partner's; then that day's registers in two columns with bottle, note and photo; then the month's photos
in a strip. It opens on the last day with a register, so it is never empty. Swiping the water also changes the day.

**Aquário** (fourth tab, was Perfil). River on the left, sea on the right, one panorama of six pages, three for each water;
a swipe always stops on a whole page. `Rio` and `Mar` jump to the first page of each, and three small marks under each word
show where you are. Every earned fish lives on a page of its own water, at a height of its own, and never leaves it, so all
of them can be seen and touched. Older locked fish are dark shapes on their page; the new ones are a "?" on a stone. It opens
on the page of the fish you wear. Tapping one opens its sheet: name or "?", how it is earned, progress, colours,
`Usar este peixe`. A **treasure chest** sits in the sand at the front, pinned to the screen: it opens with bubbles
into the list. A gear opens the settings (what Perfil was, without the gallery).

**Whole fish.** Nothing that swims is ever cut by the edge of the screen, the placar or the shore: fins, feelers and hat
included, on every tab, while it turns, flees or eats. Nina too: her sprints go from wall to wall and stay inside.

**The list.** A tall sheet: "11 de 22", the ones closest to being earned first with their progress, then Rio and Mar.
Every fish on a tile of its own water, name, achievement, bar when locked, a check when earned. The new ones keep the "?".

**Glass.** Touch the water: a ring where the finger landed, the shy flee, the bold come to look, each in its own way.
A fish touched directly is startled. New water means feeding time.

## 3. Approaches considered

- *A canvas per fish* (as today's tubes): simple, but browsers keep about 16 WebGL contexts and tabs could not flow into each other.
- *Everything in the canvas, text too* (as some games): beautiful and inaccessible, untestable.
- **One canvas for the water, HTML for everything else** (chosen): one context, one clock, a camera; screens say what they want to see.

## 4. Architecture

`src/features/world/` owns the canvas.

```ts
/** What a screen asks to see. Lengths in CSS px of the visible water. */
export type Shot = {
  biome: 'rio' | 'mar'
  /** Screen y between which the water is free to be seen (under the placar, above the shore). */
  top: number
  bottom: number
  /** Who swims, and at the level of how many ml (`null`: roams freely). */
  cast: readonly Swimmer[]
  /** ml on top of the scale: `max(2000, …totals)`. */
  fullMl: number
  /** The thermometer at the right edge. */
  scale?: boolean
  /** Aquário only: how far the panorama is scrolled, px. */
  scroll?: number
  hats?: boolean
}
export type Swimmer = { key: string; fish: FishId; colour?: string; ml: number | null; name?: string; accent?: Accent; ghost?: boolean; shadow?: boolean }

export function useShot(shot: Shot): void            // the screen's only way in
export function useWorldTap(on: (key: string | null, x: number, y: number) => void): void
export function feed(key: string): void              // a register: that fish rises to eat
```

- `<World>` is mounted once by the shell, behind the route. The camera eases between shots; the cast is matched by `key`.
- Without WebGL2 (and in tests) `<World>` paints a CSS gradient and the still `<Fish>` at the same places. This is also what
  shows while the context is lost, and what reduced motion shows.
- It sleeps when the page is hidden, a full-screen sheet covers it, or nothing moves. It lowers its own resolution when frames are late.
- A fish never faces us. It turns with its back to the glass, and a curious one looks our way only a little (`OUR_WAY` in
  `swim/swimmer.ts`). There is no drawing of a face from the front, and the side one stretched over it slides the mouth across.
- Nina and Fred are a rig of their own, painted on a small canvas above the water and placed by the same camera
  (`src/features/cats/`).
- Pure parts (camera, brain, spine, places) have unit tests; the shader and the drawings are checked by eye.

`fish_variant` stays free text: `guppy` or `guppy:azul`. `fishOf` and `colourOf` read it, so no migration, and an unknown colour is the default one.

## 5. Rules that change

- Gradients and depth are allowed **in the water only**. Buttons, sheets and cards stay flat.
- The achievements of coridora, colisa and cascudo count from the day this version ships (`SINCE`), so they are earned, not found.
- Ladder: coridora 2 dias com registro, colisa 6 registros, cascudo 4 L; mahi-mahi 30 dias; baleia 75 dias; Nina 100 dias com registro, last.
- Christmas keeps its hats, lights and snow in the new look.

## 6. Order of work

1. World (canvas, camera, turning, glass, hats) · scenery · fish art, colours and ladder · cats. In parallel, by folder.
2. Shell and Placar, then Hoje and the add sheet, Ranking, Histórico, Aquário with chest and list, settings, first-run and login.
3. Hardening: worst-case data, offline, no WebGL2, small phones, reduced motion, speed. Spec, roadmap, version 2.0.0.
