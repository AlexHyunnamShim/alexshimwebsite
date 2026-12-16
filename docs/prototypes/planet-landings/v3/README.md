# Planet landings v3: board the ship, land it, leave from where you are

Status: **prototype, not committed until Alex picks.** Defaults are set to the options the
experiments below recommend; the prototype switches (`?board=`, `?bd=`, `?depart=`,
`?cockpit=`, `?home=`) let each be tried against the others.

## What changed

| Asked for | Built |
|---|---|
| Leave the ship parked on the Moon until a destination is picked | The destination starts as *The Moon (home)*; the ship stands on its pad facing you until a planet is clicked or picked. |
| Feel like you move into the ship before leaving | **Boarding**: the camera pushes in on the parked ship and through its canopy, the canopy closes from above, and the cockpit's lights flicker on. Then take-off. |
| A better cockpit, after the reference | Redrawn in the site's line art: a canopy arch with an overhead console (a red readout, a lens), two HUD panels floating over the view, a glare shield with three screens (speed dial, the destination readout, a progress dial), a centre console with switches, edge-lit side consoles, the seat. |
| A redesigned ship, after the racer sketch | An original retro racer: a long needle nose, twin chrome jet pods with blue bands and cone spinners, open engine stacks, a high rear wing on an endplate, a low swept white front wing with red stripes, a roundel with a number. Four views, below. |
| The ship lands on each planet and stays there | It stands beside the panel on every world, dropping onto its pads as the ground comes up. A trip leaves from the planet it's on; going home is a trip from that planet back to the Moon. |
| The same animation every time | The repeat-visit fade and its `sessionStorage` memory are gone. Every trip boards and flies; only reduced motion fades. Skip still works at any moment (a click, a tap, any key). |

Unchanged: the header and `/#section` links still give the plain page; browser Back and Forward
still step through stops with a fade (no flight), as Back should be quick; the planet mapping
and the panels on each world are as they were.

## The beat sheet

Written before the art, then checked against the recordings. Times are the defaults: 1.0 s of
boarding, then the 4.5 s flight from v2.

| # | Beat | What you see | Starts | Lasts |
|---|------|--------------|-------:|------:|
| 0 | Parked | The ship on its pad: in the hero on the Moon, or beside the panel on a world. | – | – |
| 1 | Board: approach | The camera pushes in on the ship (the hero's text fades first); the view outside the canopy fades in as you pass through the glass, the cockpit settling around you. | 0 ms | 750 ms |
| 2 | Board: canopy and power | The canopy and overhead console close down from above; the edge lights and HUD flicker on. | 750 ms | 250 ms |
| 3 | Take-off | From the Moon: the runway roll. From a planet: straight up off the pad, the ground falling away. | 1.00 s | 0.90 s |
| 4 | Lift-off, open space | Nose up, the stars swing down, the burn. | 1.90 s | 1.17 s |
| 5 | Cruise | Streaks; the planets between slide past. | 3.07 s | 1.53 s |
| 6 | Approach | Slowing; the destination swells ahead. | 4.60 s | 0.68 s |
| 7 | Touchdown | The limb flattens into a horizon; cut to the ground. | 5.28 s | 0.22 s |
| 8 | Settle | The ship drops onto its pads beside the panel; the ground comes up. The panel is readable from the first frame. | 5.50 s | 0.52 s |
| | **Total** | | | **6.02 s**, panel readable at **5.50 s** |

Measured click to landing on a phone with the CPU slowed 4×: 5.67–5.85 s (`board-perf.json`).

## Where the ship is: the rules

```
parked on the Moon ──click a planet──▶ board, fly ──▶ landed on it (ship beside the panel)
landed on A ──click B in the panel──▶ board on A, fly A → B ──▶ landed on B
landed on A ──Fly home to the Moon──▶ board on A, fly A → the Moon ──▶ the page, ship parked
```

History is as in v2, plus: *Fly home* plays its flight, then goes back exactly `depth` entries
(or, after a deep link, replaces with `/`). Escape on a landing is *Fly home* too.

## Experiments

### 1. How you get into the ship: dolly, iris or cut → **dolly**

Frame timings on a 390×844 phone, CPU slowed 4×, three runs each (`board-perf*.json`). A slow
frame is one over 20 ms.

| Boarding | From the Moon: slow frames, worst | From a landing: slow frames, worst |
|---|---|---|
| dolly, zooming the whole hero | **47–64%**, 79–97 ms | 2–3%, 43–91 ms |
| dolly, hero animations paused | 37–41%, 85–97 ms | 1–3%, 42–91 ms |
| dolly, zoom capped at 2× or 4× | 43–61%, 85–103 ms | 1–4%, 54–91 ms |
| **dolly, the drawing only (text fades)** | **7–12%**, 79–91 ms | **1–4%**, 30–85 ms |
| iris | 4–13%, 85–97 ms | 2–6%, 42–49 ms |
| cut | 3–5%, 85–91 ms | about 2%, 36–55 ms |

The first dolly failed from the Moon: zooming the hero (its text and its drawing together)
made the browser redraw it every frame. Pausing its animations and capping the zoom barely
helped; zooming only the drawing and fading the text brought it into line with the others.

Looks, from the strips (`strip-board-*.png`): the **dolly** is the only one that reads as moving
*into* the ship: the ship grows, you pass through its canopy, the cockpit forms around you. The
**iris** reads as a scene change (the page closes to black, the cockpit opens). The **cut** is
quick but skips the feeling you asked for. Recommended: dolly, from everywhere.

### 2. How long boarding takes: 0.7, 1.0 or 1.4 s → **1.0 s**

From `strip-board-dolly-{0.7,1,1.4}s-*.png`: at **0.7 s** the ship is on screen for about two
frames before you're inside; it registers as a jump. At **1.4 s** the push-in is clearest, but
the cockpit then waits, dim, for most of a third of a second before the canopy closes, and the
total (6.4 s) would need the flight cut to about 4.0 s. **1.0 s** shows the ship for about three
frames, closes the canopy promptly, and keeps the whole trip at 6.0 s.

### 3. Leaving a planet: runway or straight up → **straight up (vtol)** from planets

From `takeoff-mars-to-saturn.png` (stills held at fixed points of a Mars → Saturn flight): with
a runway, every world gets the Moon's runway, so leaving Mars looks like leaving the Moon. Rising
off a pad, the ground sinks away beneath before the nose comes up, which reads as a different
place and fits a ship that set down beside the panel. The Moon keeps its runway.

### 4. Cockpit: SVG layer or drawn into the canvas → **SVG layer**

Measured with the cockpit hidden versus shown (`board-perf.json`, `dolly-nocockpit`): flight slow
frames 0.2–0.4% without, 0.2–0.6% with; boarding from a landing 0.9–1.9% without, 1.9–3.4% with.
The cockpit costs at most a point or two, so drawing it into the canvas could save at most that,
at the price of redrawing it every frame and losing its crisp lines on resize. Kept as SVG.

## The ship

![The ship's four views](ship-views.png)

Front (parked on the Moon, coming home), rear (flying away), side (parked on a world), top
(reference only). All views keep the same proportions. Parked on a world the ship's engines are
off (no glow) and its nav lights blink. The racing number is a placeholder (`01`) until Alex picks
one (below).

**Reference notes.** Both pictures Alex supplied are someone else's work: the cockpit is a
watermarked stock image, the ship a signed concept sketch. Neither is committed here. They were
used for layout and design language only (what sits where in a pilot's view; the racer's
silhouette, pods, wings and livery), and everything was redrawn as original line art in the
site's style. The ship doesn't copy the sketch's number 7, its flag or its sponsor decals.

## Landings with the ship parked

`landings-{1280x800,740x360,375x812,320x640}.png`. The ship stands on the ground strip behind
the panel on laptops, on the ground above the panel on phones, and at the bottom left on phones
held sideways. The panel is opaque, so the ship never crosses its text.

## The cockpit's colour

`cockpit-colours.png`: the site's warm off-white edge light (default) beside the reference's teal
(`?cockpit=teal`), at 1280×800 and 390×844.

## Proof

| Check | Result |
|---|---|
| Playwright, the production build | **38/38** passed, three runs in a row. New: 7 tests on where the ship is (parked until picked, boarding before take-off, every trip flies however many times, a hop leaves from the planet you're on, a deep link's first trip leaves from that planet, going home flies to the Moon and parks, the ship stands on every world), 3 on the cockpit readout fitting its screen (390×844, 812×375, 1280×800). Written first, failing (5 of the 7 location tests; the readout test failed against the old one-line readout), then passing. |
| axe (WCAG 2.2 AA + best practice) | 0 violations: space, the plain page, mid-flight, each of the 4 landings (in the suite). |
| `tsc -b` | clean. |
| eslint | 0 errors; 9 warnings, the same count as before (fast-refresh export notes, one existing hook-dependency note). |
| Lighthouse, mobile, median of 3 | Before (00da482) → after: Performance 97 → 97, Accessibility 100 → 100, Best practices 100 → 100, SEO 92 → 92, LCP 2.22 → 2.22 s, TBT 0 → 1 ms, CLS 0.003 → 0.003. |
| Bundle (gzipped) | JS 83.2 → 86.2 kB; CSS 6.27 → 6.35 kB. The dev-only ship sheet (`/?sheet=ship` on the dev server) isn't in the build. |
| Frames, 4× slower phone | Boarding 1–12% slow frames (above); the flight 0.2–0.8% (v2: 0.2%). |

Recordings: `board-*.webm` (local only, gitignored). The video recorder freezes after boarding
in headless Edge, so the take-off was compared with held stills instead; the flight itself was
checked live (boarding 1.0 s, then runway, lift-off, open space, cruise, approach, touchdown,
landing at 5.7 s).

## Weak spots seen, not fixed

- Between lift-off and open space (about u = 0.34 to 0.40) the sky is still empty for about a
  quarter of a second (also in v2).
- Every world's ground is drawn in the same off-white dots in the flight, so Mars's ground
  doesn't look red as you leave it.
- On a phone held sideways (740×360) the ship at the bottom left is small (about a fifth of the
  screen wide).
- On the Moon the dolly's worst frame is still 79–91 ms on a 4× slowed phone (one or two
  frames per trip, the first of the zoom).

## Test plan

Automated: `npx playwright test` (runs against the production build). Measurements:
`e2e/measure/board-perf.mjs`, `record-board.mjs` + `filmstrip.mjs`, `takeoff-strip.mjs`,
`cockpit-sheet.mjs`, `landing-sheet.mjs`.

By hand, on a phone and a laptop:

1. Load `/`. The ship stands still on the Moon facing you; the destination reads *The Moon (home)*.
2. Click Mars. The camera pushes into the ship, the canopy closes, the lights come on, it rolls
   down the runway and flies. You land beside the rover with the ship dropping onto its pads.
3. Click *Projects* on the panel. You board the ship on Mars and lift straight off; the route
   reads *Mars → Saturn*.
4. Click *Fly home to the Moon*. You board on Enceladus and fly home; you're back on the page
   where you left it, the ship parked.
5. Click Mars again: the whole trip plays again.
6. Tap anywhere mid-trip, or press a key: you skip straight there.
7. Turn on reduced motion: trips are a short fade.
8. Use the header's *Experience*: the plain page, no trip.

**The check with people who haven't seen it** (2–3 people, five minutes each; Alex to run).
Hand them a phone on `/`, say nothing about the site, and ask them to "find out what Alex works
on". After one trip, ask: *Where are you now?* and *How would you get back to where you
started?* Note whether they say a place ("on Mars", "beside the ship") or a page ("in
Experience"), and whether they find *Fly home* without help. If two of three can't say how to get
back, the home action needs to be plainer.

## Alex's choices (no experiment settles these)

1. **The ship's livery**: its number (placeholder `01`), its colours (now a red wash, blue pod
   bands, a white front wing with red stripes), and whether it carries any flag.
2. **The cockpit's colour**: the site's warm off-white edge light (default), or the reference's
   teal (`?cockpit=teal`). See `cockpit-colours.png`.
3. **What "home" does from a landing**: *Fly home to the Moon*, a trip like any other (default),
   or *Back to the page*, a plain fade with the ship left where it landed (`?home=leave`).
4. **Repeat trips**: always the full trip (as asked, and the default), or a shorter one on a
   second visit. There is no switch for a shorter repeat; it would be built if picked.
