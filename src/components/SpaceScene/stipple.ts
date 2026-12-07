/** Geometry helpers for the hand-drawn, dotted line-art look. */

export type Pt = [number, number];

/** Small deterministic PRNG (mulberry32) so the scene is identical on every load. */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

/** Catmull-Rom spline through points, emitted as cubic Béziers. */
export function smoothPath(pts: Pt[], closed = false): string {
  if (pts.length < 2) return '';
  const p = closed
    ? [pts[pts.length - 1], ...pts, pts[0], pts[1]]
    : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${r1(p[1][0])},${r1(p[1][1])}`;
  for (let i = 1; i < p.length - 2; i++) {
    const [x0, y0] = p[i - 1];
    const [x1, y1] = p[i];
    const [x2, y2] = p[i + 1];
    const [x3, y3] = p[i + 2];
    const c1x = x1 + (x2 - x0) / 6;
    const c1y = y1 + (y2 - y0) / 6;
    const c2x = x2 - (x3 - x1) / 6;
    const c2y = y2 - (y3 - y1) / 6;
    d += ` C${r1(c1x)},${r1(c1y)} ${r1(c2x)},${r1(c2y)} ${r1(x2)},${r1(y2)}`;
  }
  return closed ? d + ' Z' : d;
}

/** Adds a little hand-drawn wobble to each point. */
export function jitter(pts: Pt[], amount: number, rand: () => number): Pt[] {
  return pts.map(([x, y]) => [x + (rand() - 0.5) * amount, y + (rand() - 0.5) * amount]);
}

/** Linear interpolation of y on a polyline at a given x. */
export function yAt(pts: Pt[], x: number): number {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[i + 1];
    if (x >= x0 && x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return x < pts[0][0] ? pts[0][1] : pts[pts.length - 1][1];
}

/** Samples a ridge silhouette between x0 and x1 from a height function, with wobble. */
export function ridge(
  x0: number,
  x1: number,
  step: number,
  f: (x: number) => number,
  rand: () => number,
  wobble = 2,
): Pt[] {
  const pts: Pt[] = [];
  for (let x = x0; x <= x1 + 0.001; x += step) pts.push([x, f(x) + (rand() - 0.5) * wobble]);
  return pts;
}

/** Wobbly circle as a closed smooth path. */
export function wobblyCircle(
  cx: number,
  cy: number,
  r: number,
  rand: () => number,
  wobble = 1.2,
  n = 36,
) {
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const rr = r + (rand() - 0.5) * wobble;
    pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return smoothPath(pts, true);
}

/** Dash patterns that render as dots with round line caps. */
export const DOTS = {
  dense: '0.1 3',
  medium: '0.1 5',
  sparse: '0.1 8',
  airy: '0.1 13',
} as const;
