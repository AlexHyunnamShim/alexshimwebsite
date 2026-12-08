/**
 * The craft's trips between our moon and any planet.
 *
 * Positions are interpolated in perspective: each pose has a screen position and a scale
 * (1 / depth), and moving between two poses moves in a straight 3D line, so the craft
 * shrinks as it leaves, crawls near the far end, and grows again on the way back.
 */
import type { Planet } from './planetData';

export interface Pose {
  x: number;
  y: number;
  s: number;
}
export type View = 'rear' | 'front';

/** Lift-off spot near the viewer. */
export const HOME: Pose = { x: 720, y: 790, s: 2.1 };
const CENTER = { x: 800, y: 450 };
const PAUSE_MS = 3_500;
const TURN_MS = 900;
const TRAIL_SPAN = 0.22;
const EARTH_KM = 384_400;

/** Where the craft ends up at a planet: just inside its lower-left limb, tiny. */
export function arrivalPose(p: Planet): Pose {
  return {
    x: p.x - 0.15 * p.r,
    y: p.y + 0.25 * p.r,
    s: Math.min(0.15, Math.max(0.03, p.r / 1500)),
  };
}

/** Earth takes 45s; farther planets take a little longer each. */
export function legMs(p: Planet) {
  return 45_000 + 10_000 * Math.log10(Math.max(1, p.km / EARTH_KM));
}

export function lerpPose(a: Pose, b: Pose, u: number): Pose {
  const za = 1 / a.s;
  const zb = 1 / b.s;
  const xa = (a.x - CENTER.x) * za;
  const ya = (a.y - CENTER.y) * za;
  const xb = (b.x - CENTER.x) * zb;
  const yb = (b.y - CENTER.y) * zb;
  const z = za + (zb - za) * u;
  return {
    x: CENTER.x + (xa + (xb - xa) * u) / z,
    y: CENTER.y + (ya + (yb - ya) * u) / z,
    s: 1 / z,
  };
}

/** Slow near the viewer at either end of a leg. */
function ease(t: number, away: boolean) {
  return away ? Math.pow(t, 1.6) : 1 - Math.pow(1 - t, 1.6);
}

export function formatKm(km: number) {
  if (km >= 1e9) return `${(km / 1e9).toFixed(2)} billion km`;
  if (km >= 1e6) return `${(km / 1e6).toFixed(1)} million km`;
  return `${(Math.round(km / 100) * 100).toLocaleString('en-US')} km`;
}

type Leg = { kind: 'out' | 'back'; from: Pose; to: Pose; dur: number; view: View };
type Hold = { kind: 'atDest' | 'home' | 'turn'; at: Pose; dur: number; viewA: View; viewB: View };
type Segment = Leg | Hold;

export interface Snapshot {
  pose: Pose;
  angle: number;
  view: View;
  opacity: number;
  label: string;
  percent: number;
  kmToGo: number;
  trail: Pose[];
}

/**
 * Runs the loop: fly out to the destination, pause, fly home, refuel, repeat.
 * Picking a new destination mid-flight changes course from wherever the craft is.
 */
export class Trip {
  private seg: Segment;
  private queue: Segment[] = [];
  private t = 0;
  dest: Planet;
  pending: Planet;

  constructor(dest: Planet) {
    this.dest = dest;
    this.pending = dest;
    this.seg = this.leg(HOME, dest, 'out');
  }

  private leg(from: Pose, planet: Planet, kind: Leg['kind']): Leg {
    const to = kind === 'out' ? arrivalPose(planet) : HOME;
    const full = Math.abs(1 / arrivalPose(planet).s - 1 / HOME.s);
    const part = Math.abs(1 / to.s - 1 / from.s) / full;
    const away = 1 / to.s > 1 / from.s;
    return {
      kind,
      from,
      to,
      dur: legMs(planet) * Math.min(1, Math.max(0.25, part)),
      view: away ? 'rear' : 'front',
    };
  }

  private next(): Segment {
    const queued = this.queue.shift();
    if (queued) return queued;
    const s = this.seg;
    switch (s.kind) {
      case 'out':
        return { kind: 'atDest', at: s.to, dur: PAUSE_MS, viewA: s.view, viewB: 'front' };
      case 'atDest':
        return this.leg(s.at, this.dest, 'back');
      case 'back':
        return { kind: 'home', at: HOME, dur: PAUSE_MS, viewA: 'front', viewB: 'rear' };
      case 'home':
        this.dest = this.pending;
        return this.leg(HOME, this.dest, 'out');
      case 'turn':
        return this.leg(s.at, this.dest, 'out');
    }
  }

  update(dtMs: number) {
    this.t += dtMs;
    while (this.t >= this.seg.dur) {
      this.t -= this.seg.dur;
      this.seg = this.next();
    }
  }

  /** Change course to a new planet, turning around first if the craft must face the other way. */
  retarget(planet: Planet) {
    if (planet.id === this.pending.id) return;
    this.pending = planet;
    // while refueling at home it simply leaves for the new planet next
    if (this.seg.kind === 'home') return;
    const now = this.snapshot();
    this.dest = planet;
    const leg = this.leg(now.pose, planet, 'out');
    this.queue = [];
    this.t = 0;
    if (leg.view !== now.view) {
      this.seg = { kind: 'turn', at: now.pose, dur: TURN_MS, viewA: now.view, viewB: leg.view };
      this.queue.push(leg);
    } else {
      this.seg = leg;
    }
  }

  snapshot(): Snapshot {
    const s = this.seg;
    const tt = Math.min(1, Math.max(0, this.t / s.dur));
    if (s.kind === 'out' || s.kind === 'back') {
      const away = s.view === 'rear';
      const u = ease(tt, away);
      const t0 = Math.max(0, tt - TRAIL_SPAN);
      const trail = Array.from({ length: 17 }, (_, i) =>
        lerpPose(s.from, s.to, ease(t0 + ((tt - t0) * i) / 16, away)),
      );
      return {
        pose: lerpPose(s.from, s.to, u),
        angle: -2 - 4 * Math.sin(Math.PI * u),
        view: s.view,
        opacity: 1,
        label: s.kind === 'out' ? `En route to ${this.dest.name}` : 'Returning to the Moon',
        percent: tt * 100,
        kmToGo: this.dest.km * (1 - tt),
        trail,
      };
    }
    const h = s as Hold;
    const swap = h.viewA !== h.viewB;
    const fade = swap ? Math.min(1, Math.abs(tt - 0.5) / (h.kind === 'turn' ? 0.5 : 0.3)) : 1;
    const label =
      h.kind === 'atDest'
        ? `Arrived at ${this.dest.name}`
        : h.kind === 'turn'
          ? `Changing course for ${this.dest.name}`
          : this.pending.id !== this.dest.id
            ? `Home — next stop ${this.pending.name}`
            : 'Home — refueling';
    return {
      pose: h.at,
      angle: -2,
      view: tt < 0.5 ? h.viewA : h.viewB,
      opacity: fade,
      label,
      percent: h.kind === 'turn' ? 0 : 100,
      kmToGo: h.kind === 'turn' ? this.dest.km : 0,
      trail: [],
    };
  }
}

/** Reduced motion: the craft waits partway to the chosen planet. */
export function parkedSnapshot(planet: Planet): Snapshot {
  return {
    pose: lerpPose(HOME, arrivalPose(planet), 0.3),
    angle: -3,
    view: 'rear',
    opacity: 1,
    label: `En route to ${planet.name}`,
    percent: 30,
    kmToGo: planet.km * 0.7,
    trail: [],
  };
}
