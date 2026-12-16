import { type BodyId, DOT_ALPHAS, DOT_SIZES, type Frame, STREAK_ALPHAS } from './model';

/*
 * The flight is drawn on a 2D canvas, with the planets drawn from rasters of the scene's own
 * vector drawings. Canvas was chosen over SVG, WebGL and a hybrid by measurement: it was the
 * only one without a visible hitch on a slowed phone (docs/prototypes/planet-landings/v2).
 */

export interface Renderer {
  draw(fr: Frame): void;
  resize(w: number, h: number, dpr: number): void;
  destroy(): void;
}

export interface Palette {
  bg: string;
  fg: string;
}

export function palette(): Palette {
  const cs = getComputedStyle(document.documentElement);
  return {
    bg: cs.getPropertyValue('--bg').trim() || '#151412',
    fg: cs.getPropertyValue('--fg').trim() || '#ece8df',
  };
}

/* ---------- rasters of the vector drawings, for the canvas ---------- */

export interface Raster {
  img: HTMLImageElement;
  /** raster pixels per unit of the drawing's own radius */
  scale: number;
  /** where the drawing's centre falls in the raster, in raster pixels */
  cx: number;
  cy: number;
}

/** How far round a body its drawing reaches (rings, moons), in body radii. */
const EXTENT = 2.7;

export async function rasterize(
  templates: Map<BodyId, SVGGElement>,
  sizes: Partial<Record<BodyId, number>>,
) {
  const cs = getComputedStyle(document.documentElement);
  const resolve = (s: string) =>
    s.replace(
      /var\((--[\w-]+)(?:,\s*([^)]+))?\)/g,
      (_, name: string, fb?: string) => cs.getPropertyValue(name).trim() || fb || 'none',
    );
  const out = new Map<BodyId, Raster>();
  const ser = new XMLSerializer();
  await Promise.all(
    [...templates].map(async ([id, tpl]) => {
      const native = tpl.dataset;
      const nx = Number(native.x);
      const ny = Number(native.y);
      const nr = Number(native.r);
      const S = sizes[id] ?? 768;
      const half = nr * EXTENT;
      const markup = resolve(ser.serializeToString(tpl));
      const doc =
        `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="${nx - half} ${ny - half} ${2 * half} ${2 * half}">` +
        `<style>*{vector-effect:non-scaling-stroke}</style>` +
        `<defs><pattern id="land-dots" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="0.75" fill="${resolve('var(--line)')}"/></pattern></defs>` +
        `${markup}</svg>`;
      const img = new Image();
      img.decoding = 'async';
      img.src = URL.createObjectURL(new Blob([doc], { type: 'image/svg+xml' }));
      await img.decode();
      out.set(id, { img, scale: S / (2 * EXTENT), cx: S / 2, cy: S / 2 });
    }),
  );
  return out;
}

/* ---------- Canvas 2D ---------- */

export function canvasRenderer(
  host: HTMLElement,
  rasters: Map<BodyId, Raster>,
  pal: Palette,
): Renderer {
  const canvas = document.createElement('canvas');
  canvas.className = 'flight__surface';
  const ctx = canvas.getContext('2d', { alpha: false })!;
  host.append(canvas);
  let dpr = 1;
  return {
    resize(w, h, d) {
      dpr = d;
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
    },
    draw(fr) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.fillStyle = pal.bg;
      ctx.fillRect(0, 0, fr.w, fr.h);
      ctx.translate(fr.w / 2, fr.h / 2);
      ctx.rotate(fr.roll);
      ctx.translate(-fr.w / 2, -fr.h / 2);
      for (const b of fr.bodies) {
        const r = rasters.get(b.id);
        if (!r) continue;
        const k = b.r / r.scale;
        ctx.globalAlpha = b.a;
        ctx.drawImage(r.img, b.x - r.cx * k, b.y - r.cy * k, r.img.width * k, r.img.height * k);
      }
      ctx.globalAlpha = 1;
      if (fr.skyline.length) {
        ctx.beginPath();
        for (let i = 0; i < fr.skyline.length; i += 2) ctx.lineTo(fr.skyline[i], fr.skyline[i + 1]);
        ctx.lineTo(fr.w * 1.2, fr.h * 1.3);
        ctx.lineTo(-fr.w * 0.2, fr.h * 1.3);
        ctx.fill();
      }
      ctx.fillStyle = pal.fg;
      fr.dots.forEach((pts, i) => {
        if (!pts.length) return;
        const s = DOT_SIZES[Math.floor(i / 3)] / 2;
        ctx.globalAlpha = DOT_ALPHAS[i % 3];
        ctx.beginPath();
        for (let k = 0; k < pts.length; k += 2) {
          ctx.moveTo(pts[k] + s, pts[k + 1]);
          ctx.arc(pts[k], pts[k + 1], s, 0, Math.PI * 2);
        }
        ctx.fill();
      });
      ctx.strokeStyle = pal.fg;
      ctx.lineWidth = 1.2;
      ctx.lineCap = 'round';
      fr.streaks.forEach((pts, i) => {
        if (!pts.length) return;
        ctx.globalAlpha = STREAK_ALPHAS[i];
        ctx.beginPath();
        for (let k = 0; k < pts.length; k += 4) {
          ctx.moveTo(pts[k], pts[k + 1]);
          ctx.lineTo(pts[k + 2], pts[k + 3]);
        }
        ctx.stroke();
      });
      if (fr.fade > 0) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.globalAlpha = fr.fade;
        ctx.fillStyle = pal.bg;
        ctx.fillRect(0, 0, fr.w, fr.h);
      }
    },
    destroy() {
      canvas.remove();
    },
  };
}
