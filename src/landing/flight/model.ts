import type { PlanetId } from '../../components/SpaceScene/planetData';
import { rng } from '../../components/SpaceScene/stipple';

/*
 * The flight, seen from the cockpit: a small 3D model projected to the screen once a frame.
 * Renderers (SVG, Canvas 2D, WebGL) only draw what this returns, so they can be compared
 * like for like.
 *
 * Storyboard (fractions of the flight; timing sheet in docs/prototypes/planet-landings):
 *   runway     0.00–0.20  roll down the runway, accelerating; the home planet hangs in the sky
 *   liftoff    0.20–0.34  wheels up, nose up: the horizon drops, a gentle bank
 *   open       0.34–0.46  the sky opens: the stars swing down past the windshield, then a burn
 *   cruise     0.46–0.80  stars streak by, near ones faster; planets on the way slide past
 *   approach   0.80–0.95  slowing; the destination swells ahead
 *   touchdown  0.95–1.00  its limb flattens into a horizon at 70% of the screen; cut to the ground
 */

export type BodyId = PlanetId | 'enceladus' | 'moon';
export type Origin = PlanetId | 'moon';

export const BEATS = [
  { id: 'runway', label: 'Runway', to: 0.2 },
  { id: 'liftoff', label: 'Lift-off', to: 0.34 },
  { id: 'open', label: 'Open space', to: 0.46 },
  { id: 'cruise', label: 'Cruise', to: 0.8 },
  { id: 'approach', label: 'Approach', to: 0.95 },
  { id: 'touchdown', label: 'Touchdown', to: 1 },
] as const;

/** Dots come in buckets of size × brightness, so each renderer draws a few batches. */
export const DOT_SIZES = [0.9, 1.5, 2.4];
export const DOT_ALPHAS = [0.35, 0.65, 1];
export const STREAK_ALPHAS = [0.25, 0.5, 0.9];

export interface Body {
  id: BodyId;
  x: number;
  y: number;
  r: number;
  a: number;
}

export interface Frame {
  w: number;
  h: number;
  /** Bank, in radians, about the screen centre. */
  roll: number;
  /** dots[size * 3 + alpha] = x, y, x, y, ... */
  dots: number[][];
  /** streaks[alpha] = x1, y1, x2, y2, ... */
  streaks: number[][];
  /** The ground's skyline, x, y pairs left to right, filled down to the bottom; or empty. */
  skyline: number[];
  bodies: Body[];
  /** 0..1: cover everything with the background (the touchdown cut). */
  fade: number;
  beat: number;
  /** For the dashboard. */
  speed: number;
  progress: number;
}

/** The order out from the Sun; the craft passes the planets between home and destination. */
const ORDER: PlanetId[] = [
  'mercury',
  'venus',
  'earth',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
];

/** Worlds whose landing is on a moon: the planet slides aside and the moon comes up. */
const LAND_ON: Partial<Record<Origin, BodyId>> = { saturn: 'enceladus' };
/** The big body beside the one you land on, swinging into view on the approach. */
const BESIDE: Partial<Record<Origin, BodyId>> = { saturn: 'saturn', moon: 'earth' };

/** What hangs in the sky over the ground you take off from, and how big (of the short side). */
export const SKY_FROM: Record<Origin, { id: BodyId; r: number } | null> = {
  moon: { id: 'earth', r: 0.08 },
  earth: { id: 'moon', r: 0.06 },
  // Earth is an evening star from Gale crater: a small disc, so it still reads
  mars: { id: 'earth', r: 0.025 },
  // Saturn fills Enceladus's sky
  saturn: { id: 'saturn', r: 0.2 },
  mercury: null,
  venus: null,
  jupiter: null,
  uranus: null,
  neptune: null,
};

/** The body you touch down on. */
export const landsOn = (to: Origin): BodyId => LAND_ON[to] ?? to;
export const besideOf = (to: Origin): BodyId | undefined => BESIDE[to];

/**
 * PROTOTYPE SWITCH: how a planet-to-planet trip leaves the ground.
 *   runway  roll down a runway, as from the Moon
 *   vtol    lift straight up off the ground, which falls away beneath (no runway)
 * The Moon always has its runway. ?depart=runway|vtol.
 */
export type Depart = 'runway' | 'vtol';

export function passing(from: Origin, to: Origin): PlanetId[] {
  const a = ORDER.indexOf(from === 'moon' ? 'earth' : from);
  const b = ORDER.indexOf(to === 'moon' ? 'earth' : to);
  const lo = Math.min(a, b);
  const hi = Math.max(a, b);
  const between = ORDER.slice(lo + 1, hi);
  if (b < a) between.reverse();
  // the Moon's own Earth is behind us at launch, not passed
  // the Moon's own Earth is behind us at launch (or beside us on the way home), not passed
  return between.filter((p) => !((from === 'moon' || to === 'moon') && p === 'earth')).slice(-2);
}

/* ---------- speed profile (units / second) ---------- */

const ease = {
  in: (t: number) => t * t,
  out: (t: number) => 1 - (1 - t) * (1 - t),
  inOut: (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
};
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

function speedAt(u: number) {
  if (u < 0.2) return lerp(0, 30, ease.in(seg(u, 0, 0.2)));
  if (u < 0.34) return lerp(30, 70, seg(u, 0.2, 0.34));
  if (u < 0.46) return lerp(70, 900, ease.in(seg(u, 0.34, 0.46)));
  if (u < 0.8) return 900;
  if (u < 0.95) return lerp(900, 50, ease.out(seg(u, 0.8, 0.95)));
  return lerp(50, 12, seg(u, 0.95, 1));
}

/* ---------- the world ---------- */

interface Model {
  T: number;
  from: Origin;
  to: Origin;
  depart: Depart;
  /** camera distance travelled, sampled at u = i / N */
  camZ: Float64Array;
  far: { dx: number; dy: number; s: number; a: number }[];
  tunnel: { x: number; y: number; z: number; s: number }[];
  ground: { x: number; z: number; s: number; a: number }[];
  passers: { id: BodyId; x: number; y: number; z: number; R: number }[];
  /** the planet you're heading for; when landing on a moon, the moon */
  dest: { id: BodyId; R: number; y: number; z: number };
  side?: { id: BodyId; R: number; x: number; y: number; z: number };
  ridge: number[];
}

const N = 600;
const TUNNEL_DEPTH = 2400;
const GROUND_DEPTH = 90;

export function buildModel(
  from: Origin,
  to: Origin,
  seconds: number,
  departAs: Depart = 'runway',
): Model {
  const depart: Depart = from === 'moon' ? 'runway' : departAs;
  const camZ = new Float64Array(N + 1);
  for (let i = 1; i <= N; i++) camZ[i] = camZ[i - 1] + (speedAt((i - 0.5) / N) * seconds) / N;
  const at = (u: number) => camZ[Math.round(clamp01(u) * N)];

  const rand = rng(7);
  const far = Array.from({ length: 260 }, () => ({
    dx: (rand() - 0.5) * 3.2,
    dy: rand() * 2.4 - 1.6,
    s: rand() < 0.1 ? 2 : rand() < 0.5 ? 1 : 0,
    a: rand(),
  }));
  const tunnel = Array.from({ length: 420 }, () => {
    let x = 0;
    let y = 0;
    while (Math.hypot(x, y) < 40) {
      x = (rand() - 0.5) * 1200;
      y = (rand() - 0.5) * 1200;
    }
    return { x, y, z: rand() * TUNNEL_DEPTH, s: rand() };
  });

  // the runway: centre dashes, edge lines, edge lights, then regolith and crater rims
  const ground: Model['ground'] = [];
  if (depart === 'runway') {
    for (let z = 0; z < GROUND_DEPTH; z += 0.35)
      if (z % 3 < 1.6) ground.push({ x: 0, z, s: 1, a: 2 });
    for (let z = 0; z < GROUND_DEPTH; z += 0.7) {
      ground.push({ x: -3.2, z, s: 0, a: 1 }, { x: 3.2, z, s: 0, a: 1 });
    }
    for (let z = 0; z < GROUND_DEPTH; z += 4) {
      ground.push({ x: -3.8, z, s: 2, a: 2 }, { x: 3.8, z, s: 2, a: 2 });
    }
  } else {
    // the pad you lift off from: a ring of lights round the ship
    for (let k = 0; k < 16; k++) {
      const t = (k / 16) * Math.PI * 2;
      ground.push({ x: Math.cos(t) * 3.4, z: 4.5 + Math.sin(t) * 3.4, s: 2, a: 2 });
    }
  }
  // regolith: dense near the runway, thinning out to the sides (open ground without one)
  const gap = depart === 'runway' ? 4.6 : 0.8;
  for (let i = 0; i < 3200; i++) {
    const x = Math.sign(rand() - 0.5) * (gap + Math.pow(rand(), 1.6) * 26);
    // more of them near the craft, where the ground spreads across the screen
    const z = Math.pow(rand(), 1.8) * GROUND_DEPTH;
    ground.push({ x, z, s: rand() < 0.06 ? 1 : 0, a: rand() < 0.55 ? 0 : 1 });
  }
  // crater rims, lit on the far side, with a shadowed near wall
  for (let c = 0; c < 26; c++) {
    const side = rand() < 0.5 ? -1 : 1;
    const r = 0.7 + Math.pow(rand(), 2) * 4;
    const cx = side * (5.5 + r + rand() * 18);
    const cz = rand() * GROUND_DEPTH;
    const n = Math.round(14 + r * 10);
    for (let k = 0; k < n; k++) {
      const t = (k / n) * Math.PI * 2;
      ground.push({
        x: cx + Math.cos(t) * r,
        z: cz + Math.sin(t) * r * 0.9,
        s: Math.sin(t) > 0.3 ? 1 : 0,
        a: Math.sin(t) > 0 ? 2 : 1,
      });
    }
  }
  // boulders, in little clusters
  for (let c = 0; c < 30; c++) {
    const cx = Math.sign(rand() - 0.5) * (5 + rand() * 20);
    const cz = rand() * GROUND_DEPTH;
    for (let k = 0; k < 5; k++) {
      ground.push({ x: cx + (rand() - 0.5) * 1.4, z: cz + (rand() - 0.5) * 1.4, s: 2, a: 1 });
    }
  }

  const ids = passing(from, to);
  const passers = ids
    .map((id, i) => {
      const R = 70;
      const zAt = at(ids.length === 1 ? 0.66 : 0.58 + i * 0.14);
      const sideX = i % 2 === 0 ? 1 : -1;
      return {
        id: id as BodyId,
        x: sideX * R * 2.4,
        y: i % 2 === 0 ? -R * 0.5 : R * 0.6,
        z: zAt + R * 0.7,
      };
    })
    .map((p) => ({ ...p, R: 70 }));

  // touchdown: one unit from the destination, its limb sits at 70% height and spans the screen
  const end = at(1);
  const by = BESIDE[to];
  const dest = { id: landsOn(to), R: 0, y: 0, z: end + 1 };
  const side = by ? { id: by, R: 260, x: -520, y: -260, z: at(0.92) + 300 } : undefined;

  // a far ridge on the home world's horizon
  const ridge: number[] = [];
  const rr = rng(3);
  let v = 0;
  for (let i = 0; i <= 64; i++) {
    v = v * 0.7 + (rr() - 0.4) * 0.6;
    ridge.push(i / 64, Math.max(0, v));
  }

  return { T: seconds, from, to, depart, camZ, far, tunnel, ground, passers, dest, side, ridge };
}

export function frameAt(m: Model, elapsed: number, w: number, h: number): Frame {
  const u = clamp01(elapsed / (m.T * 1000));
  const cx = w / 2;
  const cy = h / 2;
  const minD = Math.min(w, h);
  const f = 0.68 * minD;
  const cz = m.camZ[Math.round(u * N)];
  const speed = speedAt(u);
  const beat = BEATS.findIndex((b) => u <= b.to);

  const dots: number[][] = Array.from({ length: 9 }, () => []);
  const streaks: number[][] = [[], [], []];
  const put = (s: number, a: number, x: number, y: number) => {
    if (x < -40 || x > w + 40 || y < -40 || y > h + 40) return;
    dots[s * 3 + a].push(x, y);
  };

  // pitch: the nose comes up at lift-off and keeps going, so the ground drops away below
  const pitch =
    u < 0.2
      ? 0
      : u < 0.34
        ? 0.4 * h * ease.in(seg(u, 0.2, 0.34))
        : lerp(0.4 * h, 1.6 * h, ease.out(seg(u, 0.34, 0.46)));
  const roll =
    u < 0.2
      ? 0
      : u < 0.46
        ? Math.sin(seg(u, 0.2, 0.46) * Math.PI) * 0.07
        : u < 0.8
          ? Math.sin(seg(u, 0.46, 0.8) * Math.PI * 2) * 0.035
          : 0;
  const horizon = cy + pitch;

  // the sky dome, at infinity: only the pitch moves it
  const span = 2.4 * f;
  for (const s of m.far) {
    let y = cy + s.dy * f + pitch;
    y = ((((y + 0.3 * h) % span) + span) % span) - 0.3 * h;
    if (y > horizon - 1) continue;
    put(s.s, s.a < 0.4 ? 0 : s.a < 0.8 ? 1 : 2, cx + s.dx * f, y);
  }

  // the home world: its sky body, ground and runway, until the ground falls away
  const skyline: number[] = [];
  const bodies: Body[] = [];
  if (horizon < h + 60) {
    // camera height: a runway rolls level, then climbs; vtol rises straight off the pad first
    const rise = m.depart === 'vtol' ? 7 * ease.inOut(seg(u, 0.02, 0.2)) : 0;
    const H = 2.2 + rise + (u < 0.2 ? 0 : Math.pow(seg(u, 0.2, 0.46) * 8, 2));
    const sky = SKY_FROM[m.from];
    if (sky)
      bodies.push({ id: sky.id, x: cx + 0.26 * w, y: horizon - 0.26 * h, r: sky.r * minD, a: 1 });
    // vtol: no roll along the ground before lift-off
    const c20 = m.camZ[Math.round(0.2 * N)];
    const gz = m.depart !== 'vtol' ? cz : u < 0.2 ? cz * 0.15 : cz - 0.85 * c20;
    for (const g of m.ground) {
      const z = (((g.z - gz) % GROUND_DEPTH) + GROUND_DEPTH) % GROUND_DEPTH;
      if (z < 0.6) continue;
      const near = 1 - z / GROUND_DEPTH;
      const s = Math.min(2, g.s + (near > 0.85 ? 1 : 0));
      const a = z > GROUND_DEPTH * 0.7 ? 0 : g.a;
      put(s, a, cx + (f * g.x) / z, horizon + (f * H) / z);
    }
    // far ridge, sitting on the horizon
    for (let i = 0; i < m.ridge.length; i += 2) {
      const x = -0.1 * w + m.ridge[i] * 1.2 * w;
      const y = horizon - m.ridge[i + 1] * 0.05 * h;
      skyline.push(x, y);
      if (i % 4 === 0) put(0, 2, x, y);
    }
  }

  // open space: the tunnel of near stars fades in, and streaks as the speed climbs
  const open = seg(u, 0.36, 0.48) * (1 - seg(u, 0.985, 1));
  if (open > 0) {
    const tail = Math.min(0.09, speed / 9000);
    for (const s of m.tunnel) {
      const z = (((s.z - cz) % TUNNEL_DEPTH) + TUNNEL_DEPTH) % TUNNEL_DEPTH;
      if (z < 8) continue;
      const x1 = cx + (f * s.x) / z;
      const y1 = cy + (f * s.y) / z;
      if (x1 < -20 || x1 > w + 20 || y1 < -20 || y1 > h + 20) continue;
      const depthA = z > TUNNEL_DEPTH * 0.75 ? 0 : z > TUNNEL_DEPTH * 0.35 ? 1 : 2;
      const a = open < 0.5 ? Math.min(depthA, 0) : open < 0.9 ? Math.min(depthA, 1) : depthA;
      const zt = z + speed * tail;
      const x2 = cx + (f * s.x) / zt;
      const y2 = cy + (f * s.y) / zt;
      if (Math.hypot(x1 - x2, y1 - y2) > 3) streaks[a].push(x1, y1, x2, y2);
      else put(s.s > 0.9 ? 1 : 0, a, x1, y1);
    }
    const show = (b: { id: BodyId; x: number; y: number; z: number; R: number }, a: number) => {
      const z = b.z - cz;
      if (z < b.R * 0.5) return;
      const r = (f * b.R) / z;
      if (r < 1.2) return;
      bodies.push({ id: b.id, x: cx + (f * b.x) / z, y: cy + (f * b.y) / z, r, a });
    };
    for (const p of m.passers) show(p, open);
    // the planet whose moon you land on only swings into view on the approach
    if (m.side) show(m.side, open * seg(u, 0.7, 0.8));
  }

  // the destination: aimed so its limb lands on the landing's horizon (70% down) at the end
  {
    const D1 = 1;
    const r1 = 3 * Math.max(w, h);
    const R = (r1 * D1) / f;
    const Y = ((0.7 * h - cy + r1) * D1) / f;
    const z = m.dest.z - cz;
    const r = (f * R) / z;
    if (r > 1.2 && open > 0)
      bodies.push({
        id: m.dest.id,
        x: cx,
        y: cy + (f * Y) / z,
        r,
        a: Math.max(open, seg(u, 0.8, 0.9)),
      });
  }
  // far to near
  bodies.sort((a, b) => a.r - b.r);

  return {
    w,
    h,
    roll,
    dots,
    streaks,
    skyline,
    bodies,
    fade: seg(u, 0.975, 1),
    beat,
    speed,
    progress: u,
  };
}
