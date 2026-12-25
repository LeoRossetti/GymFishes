# Jorro — the water you drink falls in, and the river grows

**Date:** 2026-12-25
**Status:** approved by the owner on the mockup ("i like the pour"); built on branch `gatos`; nothing goes live without his yes
**Adds to:** `2026-12-24-mergulho-design.md`

## 1. What the owner asked for

1. Hoje felt cluttered: the fish were always on top of each other and always turning. Smaller, and they "swim around a little and sometimes turn around", not parked face to face.
2. Drinking lost its reward when the old cup went. The river grows, from what **both** drank.
3. Water falls in when you register, "the more ml it has, the bigger the pour and the longer it is", about 8 sizes. The smaller half pours for the same time; the first four must be easy to tell apart.
4. No new buttons: it comes from the normal +.
5. "It cant be a heavy solution": as smooth as before on an iPhone 15 and 16.

## 2. What it does

**The pour.** A register of today lets water fall from the top of the screen into the river. Eight sizes:

| up to | 150 ml | 250 | 400 | 600 | 800 | 1100 | 1600 | more |
|---|---|---|---|---|---|---|---|---|
| half its width, px | 15 | 26 | 40 | 56 | 67 | 78 | 90 | 104 |
| pours for, s | 0.6 | 0.6 | 0.6 | 0.6 | 0.8 | 1.1 | 1.5 | 2 |

The stream, its drops and the skin of the river are one liquid. It opens a hollow, waves run to both sides, bubbles go
down and come back up, and the fish are rocked by it, Nina and Fred too. The day changes only when the water lands: the numbers, the
bars and the levels of the fish wait for it, and run for as long as it pours.

It does not fall for a register of another day (your fish comes up to eat, as before), for an edit, for the
partner's register, or when a celebration takes the screen: then that is the reward.

**The river of the day.** On Hoje the scenery comes with what the two drank together: one more piece at 500 ml, 1 L,
1,5 L, 2 L, 2,5 L and 3 L, in the river and in the sea. A new piece comes up out of the ground once the pour is over, and
your fish swims over for a look. At 3 L there are animals nobody sees anywhere else. Ranking, Histórico, the Aquário and
everything else always show the whole scenery, without those animals.

**Calmer fish.** Every fish with a level is about a quarter smaller. It floats, swims a few strokes on, and turns when
there is no more ahead, or now and then. It goes where the other one is not. It puts on no shows of its own there; a finger still wakes it.
With that, two fish no longer need a half each, no longer change places, and those that never stop float like the others.

**Reduced motion, or no WebGL2.** No water falls and nothing waits for it. The pieces of the day are simply there
(the still picture never had scenery).

## 3. Approaches

- **The river grows, plus the pour** (picked). A single drop, the old cup and the pour alone were shown as well.
- A video or a sprite for the water: would not meet the river's own skin, and eight sizes are eight files.

## 4. How it is built

- `world/liquid.ts`: the physics, plain numbers with its own dice. `world/draw/pour.ts`: the same in GLSL, and all bubbles in one draw. `world/pour.ts`: the way in from React (`pour(ml)`) and back out (`useLanded`, `runsFor`).
- `world/growth.ts`: when a piece is due and how it comes up. `Layer.from` says with how much, `Layer.daily` that it is only there on Hoje. `Shot.drunk` says how far the river of this screen has grown; without it, all of it is there.
- `world/swim/calm.ts`: floating, a few strokes, somewhere free.
- A pour is no reason for `pace.ts` to make the picture coarser.
