# alexshimwebsite

Personal portfolio for Alex Shim: a dark, minimal page with a hand-drawn, dotted line-art space scene (an NSX-style car turned spacecraft flying home toward Earth as it rises over a cratered moon) and a typewriter hero.

Built with **React 18 + Vite + TypeScript**. It has no backend, so it deploys as a static site.

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build into dist/
npm run lint
```

## Edit your content

Almost everything lives in **`src/content/site.ts`**:

| Field                                         | What it controls                                                                              |
| --------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `titles`                                      | The typewriter words. The first one is the main title and the text shown under reduced motion |
| `blurb`                                       | The two lines at the top right ("Currently Oracle", …)                                        |
| `birthDate`, `city`, `timeZone`               | The footer: "I've been Alex for N days" plus your local time                                  |
| `about`, `experience`, `education`, `contact` | The three sections. `about` is still placeholder text                                         |

The downloadable résumé is `public/Alex-Shim-Resume.pdf`; replace that file to update it.

## Project layout

```
src/
  content/site.ts          all copy
  components/
    Hero.tsx               typewriter headline (hooks/useTypewriter.ts)
    SpaceScene/            the line-art scene as inline SVG
      stipple.ts           seeded randomness, smooth paths, dotted-line dash patterns
      Earth, Moons, Surface, NsxCraft, Starfield
    About, Experience, Contact, Header, Footer
  styles/tokens.css        colors, fonts, spacing
```

The scene's "granular" look comes from strokes with `stroke-dasharray="0.1 N"` and round line caps, which render as rows of dots. A smaller N gives denser shading.

## Deploy (Vercel)

1. Push this repo to GitHub.
2. In Vercel, choose **Add New → Project**, import `alexshimwebsite`, and keep the detected Vite settings (`vercel.json` already sets the build command and output).
3. Every push to `main` redeploys. Add your custom domain under **Settings → Domains**.

Respects `prefers-reduced-motion`: the typewriter shows the static title and the scene stops animating.
