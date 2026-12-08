/**
 * The round trip between our moon and Earth, as pure functions of elapsed time.
 *
 * Depth grows linearly with progress and the craft is projected toward a vanishing point
 * on Earth, so it shrinks as it leaves, crawls as it nears Earth, and grows again on the
 * way home.
 */

export const LEG_MS = 45_000;
export const PAUSE_MS = 3_500;
export const CYCLE_MS = 2 * (LEG_MS + PAUSE_MS);
export const EARTH_MOON_KM = 384_400;

/** Lift-off point near the viewer, and the spot on Earth it flies into. */
const START = { x: 720, y: 790 };
const TARGET = { x: 1062, y: 506 };
const SCALE_NEAR = 2.1;
const SCALE_FAR = 0.15;

export type Phase = 'outbound' | 'atEarth' | 'inbound' | 'home';

export interface Pose {
  x: number;
  y: number;
  scale: number;
  angle: number;
}

/** Where the craft is at trip progress t (0 = home on the moon, 1 = at Earth). */
export function pose(t: number): Pose {
  // ease depth in, so lift-off near the viewer isn't over in a blink
  const depth = Math.pow(t, 1.8);
  const scale = SCALE_NEAR / (1 + depth * (SCALE_NEAR / SCALE_FAR - 1));
  const f = scale / SCALE_NEAR;
  const arc = Math.sin(Math.PI * t) * f;
  return {
    x: TARGET.x + (START.x - TARGET.x) * f - 90 * arc,
    y: TARGET.y + (START.y - TARGET.y) * f - 40 * arc,
    scale,
    angle: -2 - 4 * Math.sin(Math.PI * t),
  };
}

export interface TripState {
  phase: Phase;
  /** 0 at home, 1 at Earth. */
  t: number;
  view: 'rear' | 'front';
  opacity: number;
  /** Percent of the current leg completed (0-100). */
  percent: number;
  kmToGo: number;
}

/** Fades to nothing mid-pause so the craft can turn around unseen. */
function pauseFade(u: number) {
  return Math.min(1, Math.abs(u - 0.5) / 0.3);
}

export function tripAt(elapsedMs: number): TripState {
  const c = ((elapsedMs % CYCLE_MS) + CYCLE_MS) % CYCLE_MS;
  if (c < LEG_MS) {
    const t = c / LEG_MS;
    return {
      phase: 'outbound',
      t,
      view: 'rear',
      opacity: 1,
      percent: t * 100,
      kmToGo: (1 - t) * EARTH_MOON_KM,
    };
  }
  if (c < LEG_MS + PAUSE_MS) {
    const u = (c - LEG_MS) / PAUSE_MS;
    return {
      phase: 'atEarth',
      t: 1,
      view: u < 0.5 ? 'rear' : 'front',
      opacity: pauseFade(u),
      percent: 100,
      kmToGo: 0,
    };
  }
  if (c < 2 * LEG_MS + PAUSE_MS) {
    const p = (c - LEG_MS - PAUSE_MS) / LEG_MS;
    return {
      phase: 'inbound',
      t: 1 - p,
      view: 'front',
      opacity: 1,
      percent: p * 100,
      kmToGo: (1 - p) * EARTH_MOON_KM,
    };
  }
  const u = (c - 2 * LEG_MS - PAUSE_MS) / PAUSE_MS;
  return {
    phase: 'home',
    t: 0,
    view: u < 0.5 ? 'front' : 'rear',
    opacity: pauseFade(u),
    percent: 100,
    kmToGo: 0,
  };
}

export const PHASE_LABEL: Record<Phase, string> = {
  outbound: 'En route to Earth',
  atEarth: 'Arrived at Earth',
  inbound: 'Returning to the Moon',
  home: 'Home — refueling',
};
