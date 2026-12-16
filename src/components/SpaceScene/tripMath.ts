/**
 * The craft's trips between our moon and any planet.
 *
 * Positions are interpolated in perspective: each pose has a screen position and a scale
 * (1 / depth), and moving between two poses moves in a straight 3D line, so the craft
 * shrinks as it leaves, crawls near the far end, and grows again on the way back.
 */
import type { Planet, SceneLayout } from './planetData';
import { HORIZON } from './terrain';

export interface Pose {
  x: number;
  y: number;
  s: number;
}
export type View = 'rear' | 'front';

/** Lift-off spot near the viewer, and the vanishing point trips head toward, per layout. */
interface Stage {
  home: Pose;
  center: { x: number; y: number };
  /** How small the craft gets at a planet: scale = r / div, kept within [min, max]. */
  arrive: { div: number; min: number; max: number };
}
const STAGES: Record<SceneLayout, Stage> = {
  wide: {
    home: { x: 720, y: 790, s: 2.1 },
    center: { x: 800, y: 450 },
    arrive: { div: 1500, min: 0.03, max: 0.15 },
  },
  // a phone held sideways: the same lift-off, a bigger craft out at the planets
  short: {
    home: { x: 720, y: 790, s: 2.1 },
    center: { x: 800, y: 520 },
    arrive: { div: 900, min: 0.08, max: 0.2 },
  },
  // a phone shows the scene smaller, so the craft stays bigger out there to stay visible
  tall: {
    home: { x: 800, y: 800, s: 1.5 },
    center: { x: 800, y: 380 },
    arrive: { div: 520, min: 0.12, max: 0.24 },
  },
};
let HOME: Pose = STAGES.wide.home;
let CENTER = STAGES.wide.center;
let ARRIVE = STAGES.wide.arrive;

/** Switch layouts. Trips made before the switch should be thrown away. */
export function setTripLayout(layout: SceneLayout) {
  HOME = STAGES[layout].home;
  CENTER = STAGES[layout].center;
  ARRIVE = STAGES[layout].arrive;
}
const PAUSE_MS = 3_500;
const TURN_MS = 900;
const TRAIL_SPAN = 0.22;
const EARTH_KM = 384_400;

/** Where the craft ends up at a planet: just inside its lower-left limb, tiny. */
export function arrivalPose(p: Planet): Pose {
  return {
    x: p.x - 0.15 * p.r,
    // stay above the horizon when the planet is half risen behind the ground
    y: Math.min(p.y + 0.25 * p.r, HORIZON - 24),
    s: Math.min(ARRIVE.max, Math.max(ARRIVE.min, p.r / ARRIVE.div)),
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

/** `kmFrom` / `kmTo` (and a hold's `km`) are distances from the Moon. */
type Leg = {
  kind: 'out' | 'back';
  from: Pose;
  to: Pose;
  dur: number;
  view: View;
  kmFrom: number;
  kmTo: number;
};
type Hold = {
  kind: 'atDest' | 'home' | 'turn' | 'parked';
  at: Pose;
  dur: number;
  viewA: View;
  viewB: View;
  km: number;
};
type Segment = Leg | Hold;

export interface Snapshot {
  pose: Pose;
  angle: number;
  view: View;
  opacity: number;
  label: string;
  percent: number;
  kmToGo: number;
  /** Shown under the label when there is no distance left to show. */
  detail?: string;
  /** Standing on its pad on the Moon (where a trip boards it). */
  parked?: boolean;
  trail: Pose[];
}

/** Parked on the Moon, facing the viewer, until a planet is picked. */
const parked = (): Hold => ({
  kind: 'parked',
  at: HOME,
  dur: Infinity,
  viewA: 'front',
  viewB: 'front',
  km: 0,
});

/**
 * Runs the loop: fly out to the destination, pause, fly home, refuel, repeat.
 * Picking a new destination mid-flight changes course from wherever the craft is; picking
 * the Moon (`null`) brings it home to park until a planet is picked again.
 */
export class Trip {
  private seg: Segment;
  private queue: Segment[] = [];
  private t = 0;
  /** The planet of the current or last trip, used to size the legs either way. */
  dest: Planet;
  pending: Planet;
  /** Heading home to stay. */
  homeBound = false;

  constructor(dest: Planet | null, fallback: Planet) {
    this.dest = dest ?? fallback;
    this.pending = this.dest;
    this.homeBound = !dest;
    this.seg = dest ? this.leg(HOME, dest, 'out', 0) : parked();
  }

  private leg(from: Pose, planet: Planet, kind: Leg['kind'], kmFrom: number): Leg {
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
      kmFrom,
      kmTo: kind === 'out' ? planet.km : 0,
    };
  }

  private next(): Segment {
    const queued = this.queue.shift();
    if (queued) return queued;
    const s = this.seg;
    switch (s.kind) {
      case 'out':
        return {
          kind: 'atDest',
          at: s.to,
          dur: PAUSE_MS,
          viewA: s.view,
          viewB: 'front',
          km: s.kmTo,
        };
      case 'atDest':
        return this.leg(s.at, this.dest, 'back', s.km);
      case 'back':
        if (this.homeBound) return parked();
        return { kind: 'home', at: HOME, dur: PAUSE_MS, viewA: 'front', viewB: 'rear', km: 0 };
      case 'home':
        if (this.homeBound) return parked();
        this.dest = this.pending;
        return this.leg(HOME, this.dest, 'out', 0);
      case 'turn':
        return this.leg(s.at, this.dest, this.homeBound ? 'back' : 'out', s.km);
      case 'parked':
        return parked();
    }
  }

  update(dtMs: number) {
    this.t += dtMs;
    while (this.t >= this.seg.dur) {
      this.t -= this.seg.dur;
      this.seg = this.next();
    }
  }

  /**
   * Change course to a new planet, or home to the Moon (`null`), turning around first if the
   * craft must face the other way.
   */
  retarget(planet: Planet | null) {
    if (!planet) {
      if (this.homeBound) return;
      this.homeBound = true;
      // already heading home: it simply stays on arrival
      if (this.seg.kind === 'back') return;
      if (this.seg.kind === 'home') {
        this.seg = parked();
        this.t = 0;
        return;
      }
      this.steer(this.leg(this.snapshot().pose, this.dest, 'back', this.kmFromHome()));
      return;
    }
    if (!this.homeBound && planet.id === this.pending.id) return;
    const wasHomeBound = this.homeBound;
    this.homeBound = false;
    this.pending = planet;
    // while refueling at home it simply leaves for the new planet next
    if (this.seg.kind === 'home') return;
    // heading home to park and the same planet is picked again: just carry on with the loop
    if (wasHomeBound && this.seg.kind === 'back' && planet.id === this.dest.id) return;
    this.dest = planet;
    this.steer(this.leg(this.snapshot().pose, planet, 'out', this.kmFromHome()));
  }

  /** How far the craft is from the Moon right now. */
  private kmFromHome() {
    const s = this.seg;
    if (s.kind === 'out' || s.kind === 'back') {
      const tt = Math.min(1, Math.max(0, this.t / s.dur));
      return s.kmFrom + (s.kmTo - s.kmFrom) * tt;
    }
    return (s as Hold).km;
  }

  private steer(leg: Leg) {
    const now = this.snapshot();
    this.queue = [];
    this.t = 0;
    if (leg.view !== now.view) {
      this.seg = {
        kind: 'turn',
        at: now.pose,
        dur: TURN_MS,
        viewA: now.view,
        viewB: leg.view,
        km: leg.kmFrom,
      };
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
        kmToGo: Math.abs(s.kmTo - s.kmFrom) * (1 - tt),
        trail,
      };
    }
    const h = s as Hold;
    if (h.kind === 'parked') return parkedAtHome();
    const swap = h.viewA !== h.viewB;
    const fade = swap ? Math.min(1, Math.abs(tt - 0.5) / (h.kind === 'turn' ? 0.5 : 0.3)) : 1;
    const label =
      h.kind === 'atDest'
        ? `Arrived at ${this.dest.name}`
        : h.kind === 'turn'
          ? this.homeBound
            ? 'Turning for home'
            : `Changing course for ${this.dest.name}`
          : this.homeBound
            ? 'Home on the Moon'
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
      kmToGo: h.kind === 'turn' && this.queue[0] ? legKm(this.queue[0]) : 0,
      trail: [],
    };
  }
}

function legKm(s: Segment) {
  return s.kind === 'out' || s.kind === 'back' ? Math.abs(s.kmTo - s.kmFrom) : 0;
}

function parkedAtHome(): Snapshot {
  return {
    pose: HOME,
    angle: -2,
    view: 'front',
    opacity: 1,
    label: 'Parked on the Moon',
    percent: 100,
    kmToGo: 0,
    detail: 'pick a destination',
    trail: [],
    parked: true,
  };
}

/** Reduced motion: the craft waits partway to the chosen planet, or at home. */
export function parkedSnapshot(planet: Planet | null): Snapshot {
  if (!planet) return parkedAtHome();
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
