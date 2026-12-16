import type { PlanetId } from './planetData';

/*
 * Planet spin. Each planet turns on its own at a pace loosely scaled from its real day
 * (Jupiter and Saturn fastest, Venus slowly backwards), and a visitor can grab one and
 * flick it: it then spins faster and eases back to its own pace.
 *
 * A "slide" spinner moves the surface sideways across the disc and wraps it around, drawn
 * twice one period apart so there is never a gap. A "rotate" spinner turns the surface about
 * the centre, for Uranus, whose pole faces us. Transforms are written straight to the DOM
 * from one animation loop, so spinning never re-renders React.
 */

/** Seconds per full turn on its own; negative turns the other way. */
const PERIOD: Record<PlanetId, number> = {
  jupiter: 34,
  saturn: 36,
  neptune: 50,
  uranus: 54,
  earth: 80,
  mars: 82,
  mercury: 160,
  venus: -220,
};

/** How fast a flick fades back to the planet's own pace (seconds). */
const EASE_BACK = 1.6;
/** Fastest a flick can spin a planet, in turns per second. */
const MAX_TURNS_PER_S = 3;
/** Pointer travel (px) before a press counts as a drag rather than a click. */
const DRAG_SLOP = 5;

interface Spinner {
  mode: 'slide' | 'rotate';
  cx: number;
  cy: number;
  /** One full turn: 2r of travel for a slide, 360° for a rotation. */
  span: number;
  /** Scene units (or degrees) per scene unit dragged. */
  dragGain: number;
  base: number;
  offset: number;
  /** Speed on top of the base, from a flick; decays to 0. */
  extra: number;
  nodes: SVGGElement[];
}

interface Grab {
  id: PlanetId;
  pointerId: number;
  lastX: number;
  lastT: number;
  moved: number;
  /** Recent speed while dragging, smoothed, in spinner units per second. */
  vel: number;
  /** Screen px per drawing unit at the time of the grab. */
  scale: number;
}

const spinners = new Map<PlanetId, Spinner>();
let grab: Grab | null = null;
const swallowClick = new Set<PlanetId>();
let raf = 0;
let last = 0;
let reduced = false;

if (typeof window !== 'undefined') {
  const mql = window.matchMedia('(prefers-reduced-motion: reduce)');
  reduced = mql.matches;
  mql.addEventListener('change', (e) => {
    reduced = e.matches;
  });
}

function wrap(v: number, span: number) {
  return ((v % span) + span) % span;
}

function paint(s: Spinner) {
  const o = wrap(s.offset, s.span);
  if (s.mode === 'rotate') {
    s.nodes[0]?.setAttribute('transform', `rotate(${o.toFixed(2)} ${s.cx} ${s.cy})`);
  } else {
    s.nodes[0]?.setAttribute('transform', `translate(${o.toFixed(2)} 0)`);
    s.nodes[1]?.setAttribute('transform', `translate(${(o - s.span).toFixed(2)} 0)`);
  }
}

function tick(t: number) {
  const dt = last ? Math.min(0.1, (t - last) / 1000) : 0;
  last = t;
  // while the ship is boarded the scene is zoomed through: hold still, so it isn't redrawn
  const held = document.documentElement.hasAttribute('data-boarding');
  for (const [id, s] of spinners) {
    if (held) break;
    if (grab?.id === id) continue; // the pointer is driving it
    const own = reduced ? 0 : s.base;
    if (own === 0 && Math.abs(s.extra) < 1e-3) continue;
    s.offset += (own + s.extra) * dt;
    s.extra *= Math.exp(-dt / EASE_BACK);
    if (Math.abs(s.extra) < 1e-3) s.extra = 0;
    paint(s);
  }
  raf = requestAnimationFrame(tick);
}

function ensureLoop() {
  if (!raf && spinners.size) {
    last = 0;
    raf = requestAnimationFrame(tick);
  }
}

/** Register a planet's spinning surface; returns the unregister function. */
export function registerSpinner(
  id: PlanetId,
  opts: { mode: 'slide' | 'rotate'; cx: number; cy: number; r: number },
  nodes: SVGGElement[],
) {
  const span = opts.mode === 'rotate' ? 360 : 2 * opts.r;
  const prev = spinners.get(id);
  const s: Spinner = {
    mode: opts.mode,
    cx: opts.cx,
    cy: opts.cy,
    span,
    dragGain: opts.mode === 'rotate' ? 180 / (Math.PI * opts.r) : 1,
    base: span / PERIOD[id],
    offset: prev?.offset ?? 0,
    extra: prev?.extra ?? 0,
    nodes,
  };
  spinners.set(id, s);
  paint(s);
  ensureLoop();
  return () => {
    if (spinners.get(id) === s) spinners.delete(id);
    if (!spinners.size && raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };
}

/** Start a possible drag on a planet. */
export function grabPlanet(id: PlanetId, e: PointerEvent, art: SVGGraphicsElement | null) {
  if (!spinners.has(id) || grab) return;
  swallowClick.delete(id);
  const ctm = art?.getScreenCTM();
  grab = {
    id,
    pointerId: e.pointerId,
    lastX: e.clientX,
    lastT: e.timeStamp,
    moved: 0,
    vel: 0,
    scale: ctm ? Math.hypot(ctm.a, ctm.b) || 1 : 1,
  };
}

/** Follow the pointer. Returns true once the press has become a drag. */
export function dragPlanet(e: PointerEvent): boolean {
  if (!grab || e.pointerId !== grab.pointerId) return false;
  const s = spinners.get(grab.id);
  if (!s) return false;
  const dxPx = e.clientX - grab.lastX;
  const dt = Math.max(1, e.timeStamp - grab.lastT) / 1000;
  grab.moved += Math.abs(dxPx);
  grab.lastX = e.clientX;
  grab.lastT = e.timeStamp;
  const d = (dxPx / grab.scale) * s.dragGain;
  s.offset += d;
  grab.vel = grab.vel * 0.6 + (d / dt) * 0.4;
  paint(s);
  return grab.moved > DRAG_SLOP;
}

/** Let go: a drag hands its speed to the planet as a flick. */
export function releasePlanet(e: PointerEvent) {
  if (!grab || e.pointerId !== grab.pointerId) return;
  const s = spinners.get(grab.id);
  if (s && grab.moved > DRAG_SLOP) {
    // a pause before letting go means no flick
    const still = e.timeStamp - grab.lastT > 90;
    const cap = MAX_TURNS_PER_S * s.span;
    const v = still ? 0 : Math.max(-cap, Math.min(cap, grab.vel));
    s.extra = v - (reduced ? 0 : s.base);
    swallowClick.add(grab.id);
  }
  grab = null;
}

/** True (once) if the click that follows a drag should not pick the planet. */
export function takeSwallowedClick(id: PlanetId) {
  return swallowClick.delete(id);
}
