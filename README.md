# BURIED

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/Abkhas/best-curling-game-20261228-2125-entry-a/rank.svg)](https://make.fun/c/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/Abkhas/best-curling-game-20261228-2125-entry-a/reward.svg)](https://make.fun/c/best-curling-game-20261228-2125)

**BURIED: Lying Two Behind the Guard — come around, sweep it dying into
the four-foot or hit and lose hammer: 8 ends, 16 stones, 5 shot calls,
4 rival skips on a bonspiel ladder, 4 rotating ice sheets, sweep
steering, measure and replay.**

A complete original curling game in a warm lantern-lit dusk club, shot like a TV
broadcast: full sheet to deliver from the hack, then the camera zooms to
the house end as the stone dies — rings dominating the frame, true
circles, a fat cyan brush trail bending in, two big sweepers leaning
into the brush. HUD lives in broadcast bands off the ice. Every shot is
priced before release — giant **LYING 2**, `DRAW: SCORE 3 IF IT DIES IN
THE FOUR-FOOT / HIT: BLANK + HAMMER LOST IF IT ROLLS OUT`, measured
physics chips on-sheet (curl bend in metres, tonight's ice sheet with
its friction/curl modifiers, ice speed hog→tee, live stone speed and
cm to the button), sweep stamina as metres you can buy, A/D sweep
steering that nudges the line while you brush. While a stone dies, a
live rest projection (same physics integrator) marks where it rests
if let die vs if swept — `LET DIE → EIGHT-FOOT` against
`SWEEP → FOUR-FOOT +0.4m` — and counting stones are numbered on the
ice so the lying count is countable at a glance. The final end
resolves on the ice — steal, measure, match result and the next
skip unlocked in one frame.

Classic rules, enforced: 8 ends × 16 stones, hammer passes on score and
a blank keeps hammer, free-guard zone (no guard removed before stone
five), hog line, steal/force/blank outcomes, extra end on a tie,
measure call on close stones, replay ghost of the last shot. Five shot
calls (DRAW / GUARD / FREEZE / HIT / PEEL). Four named rival skips —
Mabel Quill, Tomas Reed, Ines Vargas, Old Pietr Halvorsen — on a
bonspiel ladder: beat one to unlock the next (stars for a 3+ win,
progress saved). Their AI skip brain reads the house and calls
guard/draw/freeze/hit/peel by hammer, score and ends left, plan and
confidence shown in-world, difficulty ramping by skip. Four named ice
sheets rotate end by end — Dawn Keen, Glazed, Heavy Frost, Rough
Pebble — each a real friction/curl modifier the physics, the ghost
rest-spot and the AI's called weight all honour.

Physics is real: pebble friction, curl proportional to rotation and
growing as the stone dies, in/out-turn handle, called-weight gauge
whose ghost rest-spot uses the same integrator (bands GUARD / DRAW /
TEE / HACK / HIT / PEEL), sweeping that cuts friction and straightens
the line at a stamina cost, stone collisions with momentum and roll-out.
Pure canvas 2D depth-stack (amber boards, lantern reflections on dusk-teal ice, crowd silhouette, window
light shafts, teal ice, light pools, contact shadows, frost haze) plus
one WebGL fragment post-pass (split-tone, vignette, house glow) with
HUD above it and a 2D fallback. Sounds generated in code: stone rumble,
broom strokes, crowd, measure tick. No external assets or network.

## Play

Open `game/index.html` in desktop Chrome (static files, no build step),
or serve the repo with `node serve.ts` and open http://localhost:8080.

- **1–5** call DRAW/GUARD/FREEZE/HIT/PEEL, **mouse** aim, **W/S** or
  wheel weight, **Q/E** handle, **SPACE** release
- Hold **SPACE / mouse** while it slides to sweep (stamina = metres bought),
  **A/D** while sweeping steers the line
- **R** replay ghost, **M** mute, `?shot=cover|hit|aim|measure&seed=7`
  poses the screenshot states

## Structure — one file, one job

`game/` holds single-job modules named for what they do: `match-state`
(ends, hammer, lying count, priced calls), `physics-curl` (friction,
late curl, collisions, ghost), `weight-call` (named bands), `ice-sheets` (4 rotating
physics modifiers), `sweeping` (stamina as metres, steering),
`ai-skip` (rival brain), `bonspiel-ladder` (unlock campaign),
`end-scoring` (score,
measure, steal), `render-ice` (dawn rink, true-circle house, stones),
`render-sweepers` (acting characters), `hud-scoreboard` (ends grid,
giant LYING, gauge), `input-delivery`, `audio-rink`, `shader-post`,
`main`.

MIT licensed. Original names, art and sounds throughout.
