# Planet landings v2: the flight, the places, two routes

**Status:** decided. Alex chose all four proposals in section 7. The options that lost were removed from the code:

- the SVG, WebGL and hybrid flight renderers, and three.js with them;
- the tilted and `foreignObject` placements.

The site now flies on Canvas, for 4.5 s, with the panel anchored flat, and remembers visits for the browser session. The measurements below were taken while all the options were still in. Two of the scripts that compared them are gone (`sharpness.mjs`, `placement-matrix.mjs`), but their output is kept here.

The v1 report one folder up is kept as history.

**Switches still in, for measuring:** `?fl=<seconds>` (flight length, 1.5–8, default 4.5), `?ff=<0..1>` (freeze the flight for stills), `?measure` (record frame timings).

## 1. The Back to space bug: fixed and tested

**Cause:** each hop between landings pushed a history entry, and Back to space called `history.back()`, which undid only one hop.

**Test first:** `e2e/back-to-space.spec.ts` was written against the old code and failed: one click after three hops left the visitor landed (`Expected: 0, Received: 1`). It now lives in `e2e/landing.spec.ts` under "the bug" and passes, along with a second case that starts from a deep link.

### History rules (in `src/landing/LandingProvider.tsx`, each one tested)

| Action                                   | What happens to history                                                                                                  | Test                                               |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------- |
| Click a planet (from space or a landing) | Pushes `#planet`. The entry remembers how many stops deep it is.                                                         | the bug ×2                                         |
| Back to space                            | `history.go(-depth)`: one click, back to the entry you set off from, with the scroll position you left.                  | the bug ×2, "returns to where the visitor set off" |
| Arrived by a deep link to `#planet`      | That entry is the root. Back to space replaces it with the plain page, so Back doesn't bounce you onto the planet again. | "after a deep link and hops"                       |
| Browser Back / Forward                   | Step through the stops one at a time, shown with a short fade and no flight.                                             | "Back and Forward step through the stops"          |
| Typing `#mars` in the address bar        | Lands there. An unknown hash stays put.                                                                                  | "typing a planet address"                          |
| Header link while landed                 | Leaves the planet and takes the plain route to that section.                                                             | "a header link while landed"                       |

## 2. Two routes

- **Plain route.** Header links (About, Experience, Projects, Contact, Résumé) and `/#about`-style addresses show the normal page, scrolled to the section. There is no flight and no landing. Tests: four deep links, a header click, and the résumé.
- **Trip route.** Clicking a planet, or opening `/#earth`, `/#mars`, `/#saturn` or `/#mercury`, flies there and lands.
- **Both routes are tested** with deep links, Back, keyboard only (the skip button gets focus, Tab never reaches the page behind, and Escape goes home and returns focus), and reduced motion (a 150 ms fade, no flight).

## 3. The flight

First person from the NSX, through its windshield: frame, rear-view mirror, the hood with its pop-up lights, and a dash with speed and trip dials. The route and destination appear on the dash with a short readout (beat · speed · ETA). **Skip to X ›** is focused when the flight opens, and any click or key skips. Screen readers hear one announcement: "Flying from the Moon to Mars, where Experience is. Press any key to skip."

### Storyboard and timing sheet (4.5 s)

The pacing compresses real events:

- **Runway roll** is based on an airliner's take-off: the ground rushes faster and faster, and the nose lifts only at the end.
- **Lift-off** draws on rocket onboard cameras: the horizon drops away under the nose, and the sky takes over the frame within seconds.
- **Approach and touchdown** borrow from the Shuttle's runway landings: a steep, fast descent that only flattens out at the very end, then the ground settles.

These are documented numbers for those events, not a frame-by-frame study of footage. I could not play video here. Checking the timing against real clips is in the test plan below.

| Beat       | Share of flight | At 4.5 s    | What you see                                                                                                                 | Speed           |
| ---------- | --------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Runway     | 0–20%           | 0.00–0.90 s | The Moon's runway: centre dashes and edge lights streaming toward you, regolith, craters, boulders, Earth on the horizon     | 0 → 30, rising  |
| Lift-off   | 20–34%          | 0.90–1.53 s | The nose pitches up and the horizon drops away under the hood, with the runway lights falling behind                         | 30 → 70         |
| Open space | 34–46%          | 1.53–2.07 s | The sky opens. Far stars hold still while near stars start to streak: real parallax from a 3D star field                     | 70 → 900, sharp |
| Cruise     | 46–80%          | 2.07–3.60 s | Streaks. One or two planets on the way swing past, near and far at different speeds. Saturn swings in on a trip to Enceladus | 900             |
| Approach   | 80–95%          | 3.60–4.28 s | Hard braking. Streaks turn back into stars, and the destination swells until its limb fills the lower windshield             | 900 → 50        |
| Touchdown  | 95–100%         | 4.28–4.50 s | The view fades to the landing; the ground then rises into place over 0.52 s with a small bounce                              | 50 → 12         |

Contact sheet of one flight, one frame per beat: `flight-beats-canvas.png`.

### Which renderer: measured

**Setup:**

- Screen and device: 390×844 phone screen at 3× density, touch, CPU slowed 4×.
- Build and browser: production build, headless Edge.
- Trip: Moon to Enceladus (the heaviest, because Saturn swings in).
- Runs: 3 for each renderer and length.
- Script and raw data: `e2e/measure/flight-perf.mjs`; numbers in `flight-perf.json`.

| Renderer                                                 | Frames over 20 ms | Worst frame (3 runs)                                        | Script work per frame, p95 | Setup before the first frame | Sharpness at the closest point                                              |
| -------------------------------------------------------- | ----------------- | ----------------------------------------------------------- | -------------------------- | ---------------------------- | --------------------------------------------------------------------------- |
| svg: one path per dot batch, planets as vectors          | 0.9%              | 109–139 ms, when Saturn swings in                           | 4.2 ms                     | 3 ms                         | Sharpest; keeps the dotted shading                                          |
| **canvas**: 2D canvas, planets drawn from rasterised SVG | **0.2%**          | **24–55 ms**                                                | 4.1 ms                     | 65–83 ms                     | Close to SVG; the limb is a touch soft and the fine shading stipple is lost |
| webgl: three.js, lazy-loaded                             | 0.3%              | 255–309 ms freeze on the first frame (shaders and textures) | 2.8 ms                     | 136–149 ms                   | Softest; Earth comes out darker                                             |
| hybrid: canvas dots + SVG planets                        | 0.6%              | 121–139 ms, the same Saturn hitch as SVG                    | 4.0 ms                     | 3 ms                         | As SVG                                                                      |

The pattern held at 3 s and 6 s as well.

- **Canvas:** worst frame 42–55 ms at 3 s and 24–55 ms at 6 s.
- **SVG:** 109–139 ms at 3 s and 115–139 ms at 6 s.
- **WebGL:** 248–333 ms at 3 s and 152–170 ms at 6 s.

Earlier runs in this session put more frames over 20 ms for every renderer (SVG 20–27%, Canvas 5–6%, WebGL 2–4%), most likely because the machine was busier. The order and the worst-frame hitches were the same both times.

Sharpness crop of Mars at its largest, at device pixels: `sharpness-approach.png`.

**Recommendation: Canvas** (chosen).

- **Why:** it is the only renderer without a visible hitch. Its worst frame is about 3 frames long. The others stall for 7–20 frames, either mid-flight (SVG, hybrid) or at the start (WebGL).
- **Size:** it adds nothing to the download. WebGL would add 130 kB gzipped.
- **The cost:** a little softness on the destination in its last half-second. The 65–83 ms of rasterising happens before the first frame, while the overlay fades in.
- **If that softness bothers you:** re-raster the destination once at full screen size when the approach begins.

### How long: from the recordings

Recordings of a full trip on the slowed phone (Moon → Mars, look around, hop to Enceladus, Back to space):

- `flight-canvas-3s-4x-slower-phone.webm`
- `flight-canvas-4.5s-4x-slower-phone.webm`
- `flight-canvas-6s-4x-slower-phone.webm`
- the other renderers at 4.5 s: `flight-svg-4.5s-…`, `flight-webgl-4.5s-…`

Frames pulled from each at a fixed step: `filmstrip-3s.png`, `filmstrip-4.5s.png`, `filmstrip-6s.png`.

- **3 s:** every beat is there, but the runway lasts about 0.6 s, so the take-off reads as a blink, not a roll. The approach is about 0.45 s.
- **6 s:** the runway holds for about 1.2 s with little change, and cruise is about 2 s of the same streaks. On a third visit that is a long wait.
- **4.5 s:** the runway is just long enough to register (0.9 s), the destination has time to grow, and click-to-landed is 5.2 s.

**Recommendation: 4.5 s** (the default). Remembering visits (choice 4) would make the third trip a fade anyway.

**Caveat:** I judged this from frame strips, not by watching the videos in motion. Please watch the three recordings; this is the cheapest call to overrule.

**Two weak spots the strips show, not yet fixed:**

- About 0.3 s of nearly empty sky between lift-off and the first streaks.
- The Moon → Mars trip has no planet to pass, so its cruise is streaks only. Trips that cross other orbits do get passers.

## 4. The landings

Each is redrawn in the dotted line art from real pictures. Each has foreground, middle ground and background, and the light comes from where it does in the reference. The section sits on an object that belongs in the place.

| Planet (section)  | Place                            | Drawn from                                                                                           | Carrier (proposal)                    |
| ----------------- | -------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------- |
| Earth (About)     | Centre Island, Toronto, at night | The skyline from Centre Island (Wikimedia Commons)                                                   | A heritage plaque on the island shore |
| Mars (Experience) | Gale crater, at dusk             | Curiosity: Mount Sharp panorama PIA16768, Earth as the evening star PIA17936, self-portrait PIA16239 | Curiosity's rover log                 |
| Saturn (Projects) | South pole of Enceladus          | Cassini: plumes PIA08321, backlit Saturn PIA17172                                                    | A lander's payload manifest           |
| Mercury (Contact) | Cratered plains beside a scarp   | MESSENGER: Enterprise Rupes, EW0223018028G                                                           | A relay station                       |

Venus is not used: no section maps to it, so no Venera scene was drawn.

Side by side with the references (`reference-earth.png` stays local because it includes a CC BY-SA photo; regenerate it with `e2e/measure/reference-sheets.mjs`): `reference-mars.png`, `reference-saturn.png`, `reference-mercury.png`. All four landings at each size: `landings-1280x800.png`, `landings-375x812.png`, `landings-740x360.png`, `landings-320x640.png`.

**How close they come to the references:**

- **Toronto:** the CN Tower, the cluster of towers, the dome, and the island shore with willows are all there. But it is drawn at **night** and the reference is a daytime photo. That was deliberate, so it sits in the site's night sky; it is the one landing whose light doesn't match its reference. The skyline is simplified to a single block of towers to the right of the CN Tower; the photo has towers on both sides. The ferry is left out.
- **Gale crater:** Mount Sharp sits in the right place with its layered base, and Earth is the evening star at dusk. But its outline is bumpier than the broad, smooth mound in PIA16768.
- **Enceladus:** the tiger-stripe trench, the plumes, Saturn fixed low in the sky, and its rings edge-on are all faithful to Cassini.
- **Mercury:** no spacecraft has ever stood on Mercury, so there is no surface photo to copy. The scarp, the crater shading and the long shadows come from MESSENGER's orbital view, and the low, oversized Sun from the geometry.

**The planets in space got more surface detail**, all of it turning with the planet:

- **Mercury:** the Caloris basin rings, a lobate scarp, and a field of small craters.
- **Mars:** the three Tharsis volcanoes, the Hellas basin, the south polar cap, and craters.
- **Venus:** more cloud bands and its polar collars.
- **Jupiter:** white ovals, a brown barge, and the Red Spot's wake.
- **Saturn:** the north polar hexagon.
- **All of them:** fine latitude grain.

Sheet: `planets-in-space.png`.

### Where the section sits: measured

Script: `e2e/measure/placement-matrix.mjs`. It covers 4 worlds × 4 sizes for each option.

- **Covered:** text points where the drawing, not the panel, is topmost (`elementFromPoint` at 3 points on every line of text).
- **Smallest text:** rendered px, measured at the top of the panel and again scrolled to its end.

| Option                                                 | Covered text | Smallest text                                        | Heading on first screen | Sideways scroll | Screen-reader order                         |
| ------------------------------------------------------ | ------------ | ---------------------------------------------------- | ----------------------- | --------------- | ------------------------------------------- |
| **anchor**: flat HTML panel standing on the ground     | **0**        | **12 px**                                            | **16/16**               | **0/16**        | panel → heading → content                   |
| tilt: same panel, CSS perspective 9°                   | 0            | 11.9 px; 0 at 740×360 (the far end tips out of view) | 16/16                   | **8/16**        | same                                        |
| fo: whole place in one SVG, panel in a `foreignObject` | 0            | **4.8 px** on a 320 phone, 5.6 px at 375             | 12/16 (0/4 at 740×360)  | 0/16            | adds the drawing's group before the heading |

**Recommendation: anchor (the default).** It is the only option that keeps text at full size on every screen without sideways scrolling. Tilt sells the "on the ground" idea a little better on desktop. But its far edge shrinks and pokes out on phones, and the perspective makes selected text look blurry. `foreignObject` scales the text with the drawing, which is unreadable on phones.

## 5. Proof

| Check                                             | Result                                                                                                                                                                                                                                                                                   |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Full Playwright suite (`npx playwright test`)     | **29/29 pass**: the bug ×2, history ×3, plain route ×6, trip route ×5 (including the repeat visit), turning the phone ×2, keyboard ×2, raw HTML ×1, axe ×7                                                                                                                               |
| Flakiness                                         | Fixed. `/#section` deep links sometimes ended out of view. Cause: the browser's smooth jump to the anchor could be cut short when the scene mounted above it and the page changed height. The app now jumps to the section again once the scene is in. 4 full runs since then, all clean |
| axe (WCAG 2.1 AA)                                 | **0 violations**: space, plain page, mid-flight, and all four landings                                                                                                                                                                                                                   |
| Raw HTML holds every section's text               | Yes (test "raw HTML"; 12.6 kB prerendered)                                                                                                                                                                                                                                               |
| Lighthouse, mobile, median of 3 (before → after)  | Performance 97 → 97, accessibility 100 → 100, best practices 100 → 100, SEO 92 → 92. LCP 2.26 → 2.22 s, TBT 45 → 6 ms, CLS 0.006 → 0.003                                                                                                                                                 |
| Download size, gzipped (before → after)           | JS 66.9 → 84.4 kB, CSS 5.4 → 6.3 kB. three.js (+129.8 kB) loads only with `?fr=webgl`                                                                                                                                                                                                    |
| Recordings on a phone-sized screen, CPU 4× slower | Five videos and three film strips in this folder, plus `flight-beats-canvas.png`                                                                                                                                                                                                         |

**Known behaviour, unchanged:** a click in the first ~250 ms after returning to space is dropped. The fade home is a View Transition, and its overlay takes clicks while it runs. A person rarely clicks that fast. The repeat-visit test waits for the fade to finish.

## 6. Test plan with 3–5 people

**Who:** 3–5 people who haven't seen the site: at least one recruiter or hiring manager, one engineer, and one person on a phone. **Session:** 15 minutes each, on their own device, thinking aloud. Record the screen with their permission.

1. **First look (2 min).** "Have a look around." Don't mention the planets. _Watch for:_ do they find that planets are clickable? How long until the first click?
2. **First flight.** _Ask afterwards:_ "How did that feel?" (1–5) and "Was it too long, too short, or fine?" _Watch for:_ do they skip it? Do they smile or look away?
3. **Find the résumé (trip route).** From the landing they're on: "Get Alex's résumé." _Measure:_ time to download, wrong turns.
4. **Find contact details (plain route).** Reload the home page: "How would you email Alex?" _Measure:_ time, and whether they use the header or a planet.
5. **Third flight.** Ask them to visit two more planets. _Ask:_ "Is the flight still fun, or in the way now?" _Watch for:_ skip rate on the 2nd and 3rd flights against the 1st.
6. **Back.** "Get back to where you started." _Watch for:_ Back to space against the browser Back button, and whether either surprises them.

**Pass:** most rate the first flight 4 or more and fewer than half skip it the first time. Everyone downloads the résumé and finds the email in under 30 s by both routes. No one is lost after pressing Back. **If the third flight annoys people,** that points to remembering visits (choice 4 below) or a shorter length.

## 7. Choices for you

Each comes with a proposal and the reason for it. Nothing here can be settled by measuring.

1. **Which planet holds which section.**
   - **Proposal:** keep the current mapping: Earth = About, Mars = Experience, Enceladus (Saturn) = Projects, Mercury = Contact.
   - **Why:** Earth is home, so it fits who you are. Mars holds the rover, the "work log", so it fits Experience. Enceladus's lander carries a payload manifest, so it fits Projects. Mercury, nearest the Sun, is about signals and the relay, so it fits Contact.
2. **What carries each section.**
   - **Proposal:** a plaque, a rover log, a payload manifest and a relay station.
   - **Alternatives:** a Toronto Island ferry timetable board; Curiosity's mast display instead of its log; a cairn or flag on Enceladus.
3. **Playful or realistic flight.**
   - **Proposal:** what's built, realistic with a wink. The physics are real (parallax, braking, Saturn's edge-on rings from Enceladus), but a car is flying in space.
   - **More playful:** a little bank and wobble on lift-off, a fuel-gauge gag, the dashboard bobbing.
   - **More realistic:** a spacecraft cockpit instead of the NSX.
4. **Remember visits so the flight can be skipped next time.** _(Chosen and built. Test: "a planet already flown to in this visit fades instead of flying again".)_
   - **Proposal:** remember for the browser session only (`sessionStorage`). The first flight to each planet plays; going back to a planet you've already flown to in that visit uses the short fade.
   - **Why:** this answers "fun the first time, not annoying the third" without hiding the flight from someone who comes back next week.
   - **Alternatives:** always fly; remember forever (`localStorage`); or offer a "Skip flights" toggle.
