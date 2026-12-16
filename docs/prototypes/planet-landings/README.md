# Planet landings: prototype findings

**Status:** prototype. Nothing is committed. Try it with `npm run dev`, click a planet, or open `/#experience`.

**Switches**, added to the address for comparing:

| Switch     | Values                                 | Default |
| ---------- | -------------------------------------- | ------- |
| `?t=`      | `svg`, `vt`, `hybrid` (the transition) | `svg`   |
| `?sky=`    | `hand`, `computed`                     | `hand`  |
| `?lay=`    | `auto`, `band`, `side`                 | `auto`  |
| `?measure` | records frame timings                  | off     |

## What was built

- **The four section planets.** Clicking one starts a quick 2.4-second landing trip. The normal leisurely trip to Earth takes 45 seconds, which would bury the content. The camera then dives into the planet and you're standing on it, with the section beside or below the view.
- **The other planets** (Venus, Jupiter, Uranus, Neptune) still send the craft on its normal loop.
- **Each landing has a "You're on …" bar** with Back to space, links to the other sections, and the résumé download.
- **Addresses:** `/#about`, `/#experience`, `/#projects` and `/#contact` open straight onto the planet. Back and forward work, and typing a new `#hash` lands there.
- **Header links** fade straight to the landing, with no trip. So do deep links, Back and Forward, and the reduced-motion setting.
- **One copy of each section's text.** It moves onto the planet while you're landed. The page behind is locked from keyboard, screen reader and scrolling, and isn't drawn at all.
- **The build now writes the section text into `index.html`.** Before, the raw HTML was an empty `<div id="root">`, so there was no text without JavaScript.

## Results of each experiment

### 1. Transition

Setup: a 390×844 phone screen at 3× density, the processor slowed 4×, a production build, headless Edge, 3 runs each. Raw numbers are in `transition-frames.json`. Mid-dive frames: `mid-dive-svg-hybrid-vt.png`. Recordings: `trip-*-4x-slower-phone.webm`.

|                                           | Compositor frames dropped, landing | Compositor frames dropped, returning | Worst main-thread frame | Looks                                                             |
| ----------------------------------------- | ---------------------------------- | ------------------------------------ | ----------------------- | ----------------------------------------------------------------- |
| **A · re-draw the SVG camera each frame** | **3–6%**                           | **2–3%**                             | 60–79 ms                | Sharp the whole way                                               |
| B · View Transitions crossfade            | 13–19%                             | 10–12%                               | 36–115 ms               | Just a fade, no dive                                              |
| C · hybrid (CSS zoom, then crossfade)     | 9–10%                              | 25–27%                               | 140–158 ms              | The zoomed picture goes coarse: dots become blobs, labels balloon |

**Recommendation: A.** It is the smoothest and the only one that stays sharp. I expected B or C to win, because they hand work to the compositor. But they must photograph the whole, very detailed page at phone resolution, and that costs more than re-drawing the SVG. A also needs no browser feature that might be missing.

Caveat: headless Edge on a desktop with a 4× slowdown stands in for a phone. Confirm on a real mid-range phone.

### 2. Sky

Compared on phone: `sky-computed-vs-hand-phone.png`.

|                                  | Overlaps found by the checker (16 screens)                         | Code                                                       | Matches the references?                                                                                           |
| -------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| Computed from the scene's layout | 3 to 31 per screen. Labels stack, and run into the Sun and Saturn. | 62 lines of math, plus collision avoidance still unwritten | From Mars it puts Earth _behind you_. Curiosity photographed it as the evening star.                              |
| **Hand-placed per world**        | **0**                                                              | 30 lines of data                                           | Yes: Earth as the evening star over Gale crater, Saturn fixed in Enceladus's sky, a Sun about 3× wider on Mercury |

**Recommendation: hand-placed.** The scene's layout is a composed picture, not a map, so working out a sky from it gives directions that look wrong. Saturn from Enceladus, the Sun from Mercury and the Moon from Toronto aren't in the layout at all. They had to be placed by hand even in the computed version.

### 3. Where the content sits

Checked at 320×640, 375×812, 740×360 and 1280×800, for 4 worlds and 2 skies (`e2e/measure/landing-matrix.mjs`).

- **No text overlaps the view at any size.** The view and the text never share space.
- **The view across the top** pushes the heading off the first screen on a sideways phone (heading at 404–431px on a 360px screen).
- **The view beside the text** keeps it on the first screen (heading at 275–295px).

**Recommendation (`auto`, now the default):**

- Upright phones: the view across the top, about a third of the screen, then the section.
- Desktops and sideways phones: the view beside the section, staying put while the text scrolls.

### 4. The awkward moments, each with a test in `e2e/landing.spec.ts`

| Situation                                                                | Behaviour                                                                                                                              |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Click another section's planet mid-trip                                  | Changes course and lands there. The address is replaced, so Back doesn't stop at the planet you never reached.                         |
| Click a planet with no section, or change the Destination menu, mid-trip | The landing is called off, the address goes back to plain `/`, and the craft carries on to the new pick.                               |
| Turn the phone while landed                                              | Stays landed and the view refits. Back to space then uses the new layout.                                                              |
| Turn the phone mid-flight                                                | The scene is rebuilt for the new shape and you land straight away rather than being stranded.                                          |
| Back to space / browser Back / Escape                                    | The ground sinks, the camera pulls out, and focus returns to the planet you came from. The craft heads home ("Returning to the Moon"). |
| Deep link, then Back to space                                            | You're at the sky, not the bottom of the page. Found and fixed: the browser had jumped to the section in the HTML.                     |
| Reduced motion                                                           | No flight. A 150ms fade, landing in under 1.5s.                                                                                        |

### 5. Checks outside the code

- **Playwright:** 23 tests, all passing, three runs in a row. Run them with `npm run test:e2e`. They cover deep links, back and forward, typed hashes, keyboard-only use, the trip and the way home, the awkward moments, reduced motion, raw HTML, and axe.
- **axe** (WCAG 2.2 AA plus best practices): no problems on the space page or any of the 4 landings.
  - It also found one problem already on the live site, now fixed: the scene was marked as a single picture while holding buttons.
  - It found one problem the prototype introduced, also fixed: a planet's spoken name didn't contain its visible label.
- **Raw HTML:** the built `index.html` contains every section's text: experience, education, projects and contact.

**Lighthouse**, phone setting, median of 5 runs, every build served locally with the same compression:

| Build                                                                 | Perf      | A11y | First text  | Largest element | Main-thread blocking |
| --------------------------------------------------------------------- | --------- | ---- | ----------- | --------------- | -------------------- |
| Live site (from Vercel, 3 runs)                                       | 98        | 100  | 1.85 s      | 1.95 s          | 59 ms                |
| Current site, served locally                                          | 95        | 100  | 2.28 s      | 2.40 s          | 100 ms               |
| Prototype, scene in the HTML                                          | 97        | 100  | 2.01 s      | 2.16 s          | 77 ms                |
| **Prototype, text in the HTML, scene drawn in the browser** (default) | **98–99** | 100  | 1.66–1.86 s | 1.73–1.90 s     | 44–48 ms             |
| Prototype, deep link `/#experience`                                   | 96        | 100  | 1.66 s      | 2.30 s          | 96 ms                |

Notes:

- Local SEO is 91–92 for every build, including the current one, only because my local server answered `/robots.txt` with the page. The live site scores 100.
- I couldn't use Google's PageSpeed Insights, because its shared free quota was used up for the day. Lighthouse is the same engine that PageSpeed Insights runs.
- An "after" number from PageSpeed Insights needs a deploy.

## Risks I noticed

- **Phone visitors may not find the planets.** Planet names, and now their section names, only show on hover or keyboard focus, and phones have neither. A visitor won't learn that Mars holds Experience unless they tap it. The five-second test below will show whether this matters. If it does, the fix is to show section names under the four planets, re-running the hero overlap check.
- **Deep links briefly show the page before the landing.** The HTML arrives with the normal page and switches to the landing once the script runs, about 1.7s on a slow phone. A tiny inline script could hide that switch.
- **Idea, not built:** park the craft on the ground in each landing view, so you can see you arrived in it.

## A five-second test you can run (3–5 people, about 10 minutes each)

People who haven't seen the site, ideally one or two who hire engineers, on their own phones, with a fresh link.

1. **Five seconds.** Show the home page for 5 seconds, then hide it. Ask:
   - "What is this, and whose is it?"
   - "What could you tap?"

   Note whether anyone says the planets are something to tap.

2. **Timed tasks:**
   - "Find Alex's résumé."
   - "Find how to contact him."
   - "Find something he's built."

   Note the seconds taken and the route (header, planet, or scrolling).

3. **Getting back.** Once someone is on a planet: "Get back to where you started." Note whether they use Back to space, the browser's Back, or get stuck.
4. **Afterwards:** "Was there anything confusing or slow?"

**Passes if:**

- at least 4 of 5 find the résumé and the contact details in under 10 seconds;
- at least 3 of 5 try a planet without being told;
- nobody gets stuck on a landing.

If people don't try the planets, show section names under them, and run the test again.

## Decisions left to Alex

1. **Which planet holds which section.** Proposal:
   - Earth = About (home, "who I am"), drawn as the view across Lake Ontario.
   - Mars = Experience (the most-worked planet, Curiosity's Gale crater).
   - Saturn = Projects (Cassini, the project; landing on its moon Enceladus, under Saturn).
   - Mercury = Contact (the messenger).
   - Scenery: Venus, Jupiter, Uranus, Neptune.
2. **Does the normal scrolling page stay below the scene?** Proposal: keep it. People who scroll still get everything, the text stays in one place for search engines, and the planets stay a second way in, as you specified.
3. **Résumé: a planet, or a download from everywhere?** Proposal: a download from every landing, and from the header as now. A planet would put a flight in front of a one-click download.
4. **How realistic?** Proposal, as built: real places drawn in the dotted line art, each based on its NASA or JPL reference, with gas giants visited by landing on a moon.
   - More literal: true sky sizes, so nearly every planet is a dot.
   - More playful: invented scenery, or landing "on" Saturn's clouds.

## Files

- New:
  - `src/landing/*` (controller, landing view, the four places, skies)
  - `src/entry-server.tsx`
  - `scripts/prerender.mjs`
  - `playwright.config.ts`
  - `e2e/landing.spec.ts`
  - `e2e/measure/*` (the measurement scripts)
- Changed:
  - `App.tsx`, `main.tsx`, `Header.tsx`, `Hero.tsx`, `Footer.tsx`
  - `SpaceScene.tsx`, `Planets.tsx`, `Spin.tsx`, `Journey.tsx`, `tripMath.ts`
  - `package.json` (build step, `test:e2e`, and dev dependencies: Playwright, axe, Lighthouse)
  - `.gitignore`
