import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PLANETS_BY_ID, type PlanetId } from '../../components/SpaceScene/planetData';
import { DOTS } from '../../components/SpaceScene/stipple';
import { BodyDrawing, bodyNative } from '../bodies';
import type { FlightPlan } from '../LandingProvider';
import { recordFrames } from '../measure';
import { SECTION_FOR_PLANET, WORLDS } from '../worlds';
import {
  BEATS,
  type BodyId,
  type Depart,
  SKY_FROM,
  besideOf,
  buildModel,
  frameAt,
  landsOn,
  passing,
} from './model';
import { type Renderer, canvasRenderer, palette, rasterize } from './renderers';
import './Flight.css';

const param = (k: string, d: string) =>
  typeof location === 'undefined' ? d : (new URLSearchParams(location.search).get(k) ?? d);

/** ?fl=<seconds> sets the flight's length (for measuring); the flight is drawn on a 2D canvas. */
export const flightSeconds = () => Math.min(8, Math.max(1.5, Number(param('fl', '4.5')) || 4.5));
/** ?bd=<seconds> sets how long boarding takes. */
const boardSeconds = () => Math.min(2, Math.max(0.3, Number(param('bd', '1')) || 1));

/**
 * PROTOTYPE SWITCH: how you get into the ship. ?board=dolly|iris|cut
 *   dolly  the camera pushes in on the parked ship and through its canopy
 *   iris   a circle closes on the ship, then opens from inside the cockpit
 *   cut    straight to the cockpit; only the canopy closing and the lights coming on
 */
type Board = 'dolly' | 'iris' | 'cut';
const boardMode = (): Board => {
  const b = param('board', 'dolly');
  return b === 'iris' || b === 'cut' ? b : 'dolly';
};
/** ?depart=runway|vtol: how a planet-to-planet trip leaves the ground (the Moon has a runway). */
const departMode = (): Depart => (param('depart', 'vtol') === 'runway' ? 'runway' : 'vtol');

const nameOf = (id: PlanetId | 'moon') => (id === 'moon' ? 'the Moon' : PLANETS_BY_ID[id].name);

const clamp01 = (t: number) => Math.max(0, Math.min(1, t));
const seg = (u: number, a: number, b: number) => clamp01((u - a) / (b - a));
const inOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const out3 = (t: number) => 1 - Math.pow(1 - t, 3);

/** How far the dolly zooms into the parked ship before the cockpit takes over. ?dz=<n> */
const ZOOM = Math.min(16, Math.max(2, Number(param('dz', '12')) || 12));

/** The share of boarding spent getting in; the rest is the canopy closing and power coming on. */
const APPROACH = 0.75;

interface Parked {
  /** What the camera pushes into: the hero's drawing, or a landing. */
  place: HTMLElement | SVGSVGElement;
  /** Text standing over the place, faded out as the push begins (the hero's). */
  text: HTMLElement[];
  /** The canopy, in the place's own coordinates. */
  x: number;
  y: number;
}

/** The parked ship the trip boards, and the place it stands in. */
function findShip(): Parked | null {
  const ship =
    document.querySelector<SVGGraphicsElement>('.landing .landing__ship') ??
    document.querySelector<SVGGraphicsElement>('.space-scene .craft[data-parked="true"]');
  // in the hero only the drawing moves (the text fades): zooming the whole hero, text and all,
  // measured too slow on a slowed phone (docs/prototypes/planet-landings/v3)
  const place =
    ship?.closest<HTMLElement>('.landing') ?? ship?.closest<SVGSVGElement>('.space-scene') ?? null;
  if (!ship || !place) return null;
  const r = ship.getBoundingClientRect();
  if (!r.width || r.bottom < 0 || r.top > innerHeight) return null;
  const p = place.getBoundingClientRect();
  const text = place.classList.contains('space-scene')
    ? [...document.querySelectorAll<HTMLElement>('.hero')]
    : [];
  // aim at the canopy: a little above the middle of the ship
  return { place, text, x: r.left + r.width * 0.5 - p.left, y: r.top + r.height * 0.4 - p.top };
}

/**
 * A trip, seen from the cockpit: boarding the parked ship, then the flight. Plays once, then
 * calls `onArrive`; a click, a tap or any key (other than Tab) skips straight there.
 */
export function Flight({
  plan,
  board,
  onBoarded,
  onArrive,
}: {
  plan: FlightPlan;
  /** Board the ship first (not when changing course mid-flight). */
  board: boolean;
  onBoarded: () => void;
  onArrive: () => void;
}) {
  const seconds = flightSeconds();
  const kind = 'canvas';
  const tint = param('cockpit', '') === 'teal' ? 'teal' : undefined;
  const model = useMemo(
    () => buildModel(plan.from, plan.to, seconds, departMode()),
    [plan, seconds],
  );
  const ids = useMemo(() => {
    const sky = SKY_FROM[plan.from];
    const set = new Set<BodyId>([...passing(plan.from, plan.to), landsOn(plan.to)]);
    if (sky) set.add(sky.id);
    const by = besideOf(plan.to);
    if (by) set.add(by);
    return [...set];
  }, [plan]);

  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const tpl = useRef<SVGSVGElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const cockpit = useRef<SVGSVGElement>(null);
  const hud = useRef<{
    speed: HTMLElement | null;
    beat: HTMLElement | null;
    eta: HTMLElement | null;
  }>({
    speed: null,
    beat: null,
    eta: null,
  });
  const dials = useRef<SVGGElement[]>([]);
  const reticle = useRef<SVGCircleElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const live = useRef(size);
  const done = useRef(false);
  const calls = useRef({ onArrive, onBoarded });
  /** The place the ship was parked in, while boarding moves it. */
  const parked = useRef<Parked | null>(null);
  useLayoutEffect(() => {
    calls.current = { onArrive, onBoarded };
    live.current = size;
  });

  /** Put the parked place back the way it was. */
  const release = () => {
    const { place, text = [] } = parked.current ?? {};
    for (const el of [place, ...text]) {
      for (const k of ['transform', 'transform-origin', 'opacity', 'will-change', 'clip-path'])
        el?.style.removeProperty(k);
    }
    parked.current = null;
    document.documentElement.removeAttribute('data-boarding');
  };
  const finish = () => {
    if (done.current) return;
    done.current = true;
    release();
    calls.current.onArrive();
  };

  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // boarding is set up before the first paint, so the cockpit never flashes up ahead of it
  useLayoutEffect(() => {
    const el = root.current!;
    const boarding = board && !param('ff', '');
    el.dataset.stage = boarding ? 'boarding' : 'flying';
    if (!boarding) return;
    const mode = boardMode();
    const ship = mode === 'cut' ? null : findShip();
    parked.current = ship;
    document.documentElement.setAttribute('data-boarding', '');
    el.dataset.board = ship ? mode : 'cut';
    if (ship) {
      ship.place.style.willChange = 'transform, opacity';
      ship.place.style.transformOrigin = `${ship.x.toFixed(1)}px ${ship.y.toFixed(1)}px`;
    }
    return release;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    skip.current?.focus({ preventScroll: true });
    const since = performance.now();
    const onKey = (e: KeyboardEvent) => {
      // the key that chose the planet can still be on its way up: it doesn't skip
      if (e.timeStamp < since || e.repeat) return;
      if (['Tab', 'Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      e.preventDefault();
      finish();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let renderer: Renderer | null = null;
    let raf = 0;
    let cancelled = false;
    const templates = new Map<BodyId, SVGGElement>();
    tpl.current
      ?.querySelectorAll<SVGGElement>('[data-body]')
      .forEach((g) => templates.set(g.dataset.body as BodyId, g));
    const pal = palette();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const el = root.current!;
    const B = el.dataset.stage === 'boarding' ? boardSeconds() * 1000 : 0;
    const how = (el.dataset.board ?? 'cut') as Board;
    performance.mark(`flight-${kind}:setup`);

    /** One frame of boarding, b = 0..1. */
    const boardAt = (b: number) => {
      const view = host.current!;
      const cp = cockpit.current;
      const ship = parked.current;
      const a = seg(b, 0, APPROACH);
      // the canopy closes from above, then the lights flicker on
      const close = how === 'cut' ? seg(b, 0, 0.7) : seg(b, APPROACH, 1);
      const on = how === 'cut' ? seg(b, 0.55, 1) : seg(b, APPROACH, 1);
      cp?.querySelector('.cockpit__canopy')
        ?.setAttribute(
          'transform',
          `translate(0 ${(-(1 - out3(close)) * live.current.h * 0.4).toFixed(1)})`,
        );
      cp?.querySelector('.cockpit__lights')
        ?.setAttribute('opacity', on < 0.3 ? '0.18' : on < 0.45 ? '1' : on < 0.6 ? '0.3' : '1');
      if (how === 'dolly' && ship) {
        const p = inOut(a);
        ship.place.style.transform = `scale(${(1 + (ZOOM - 1) * p * p).toFixed(3)})`;
        ship.place.style.opacity = String(1 - seg(p, 0.55, 1));
        for (const t of ship.text) t.style.opacity = String(1 - seg(a, 0, 0.25));
        el.style.background = 'transparent';
        view.style.opacity = String(seg(p, 0.45, 0.95));
        // the flight's own text comes in with the cockpit, never over the place's
        for (const t of el.querySelectorAll<HTMLElement>('.flight__dash, .flight__route'))
          t.style.opacity = String(seg(p, 0.6, 0.9));
        if (cp) {
          cp.style.opacity = String(seg(p, 0.3, 0.8));
          cp.style.transform = `scale(${(1 + 1.2 * (1 - out3(seg(p, 0.3, 1)))).toFixed(3)})`;
        }
      } else if (how === 'iris' && ship) {
        // close on the ship, then open from the middle of the cockpit
        const { w, h } = live.current;
        const far = Math.hypot(w, h);
        const shut = inOut(seg(a, 0, 0.55));
        const open = inOut(seg(a, 0.55, 1));
        for (const t of el.querySelectorAll<HTMLElement>('.flight__dash, .flight__route'))
          t.style.opacity = open === 0 ? '0' : '';
        if (open === 0) {
          el.style.background = 'transparent';
          view.style.opacity = '0';
          if (cp) cp.style.opacity = '0';
          ship.place.style.clipPath = `circle(${((1 - shut) * far).toFixed(1)}px at ${ship.x.toFixed(1)}px ${ship.y.toFixed(1)}px)`;
        } else {
          ship.place.style.opacity = '0';
          el.style.background = '';
          el.style.clipPath = `circle(${(open * far * 0.6).toFixed(1)}px at 50% 50%)`;
          view.style.opacity = '1';
          if (cp) cp.style.opacity = '1';
        }
      }
    };
    const boardEnd = () => {
      const cp = cockpit.current;
      release();
      el.style.background = '';
      el.style.clipPath = '';
      if (host.current) host.current.style.opacity = '';
      for (const t of el.querySelectorAll<HTMLElement>('.flight__dash, .flight__route'))
        t.style.opacity = '';
      if (cp) {
        cp.style.opacity = '';
        cp.style.transform = '';
        cp.querySelector('.cockpit__canopy')?.removeAttribute('transform');
        cp.querySelector('.cockpit__lights')?.removeAttribute('opacity');
      }
      el.dataset.stage = 'flying';
      calls.current.onBoarded();
    };
    if (B) boardAt(0);

    (async () => {
      const rasters = await rasterize(templates, { [landsOn(plan.to)]: 2048 });
      if (cancelled) return;
      renderer = canvasRenderer(host.current!, rasters, pal);
      if (cancelled) return renderer?.destroy();
      let { w, h } = live.current;
      renderer.resize(w, h, dpr);
      const stop = recordFrames(`flight-${kind}`);
      // ?measure: the main thread's own work for each frame (model + draw calls)
      const work: number[] = [];
      (window as Window & { __flightWork?: number[] }).__flightWork = work;
      const t0 = performance.now();
      let boarding = B > 0;
      // ?ff=<0..1> holds the flight at that point; ?bf=<0..1> holds boarding
      const hold = param('ff', '');
      const holdBoard = B ? param('bf', '') : '';
      const step = (now: number) => {
        if (hold) now = t0 + B + Number(hold) * seconds * 1000;
        if (holdBoard) now = t0 + Number(holdBoard) * B;
        if (live.current.w !== w || live.current.h !== h) {
          ({ w, h } = live.current);
          renderer!.resize(w, h, dpr);
        }
        const e = now - t0;
        if (boarding && e >= B) {
          boarding = false;
          boardEnd();
        }
        const w0 = performance.now();
        const fr = frameAt(model, Math.max(0, e - B), w, h);
        renderer!.draw(fr);
        if (boarding) boardAt(e / B);
        work.push(performance.now() - w0);
        const { speed, beat, eta } = hud.current;
        if (speed) speed.textContent = `${(fr.speed * 0.06).toFixed(1)} km/s`;
        if (beat) beat.textContent = boarding ? 'Boarding' : BEATS[fr.beat].label;
        if (eta) {
          const left = seconds * (1 - fr.progress) + Math.max(0, B - e) / 1000;
          eta.textContent = `${Math.max(0, left).toFixed(1)} s`;
        }
        dials.current[0]?.setAttribute(
          'transform',
          `rotate(${(-120 + Math.min(1, fr.speed / 900) * 240).toFixed(1)})`,
        );
        dials.current[1]?.setAttribute(
          'transform',
          `rotate(${(-120 + fr.progress * 240).toFixed(1)})`,
        );
        const d = fr.bodies.find((b) => b.id === landsOn(plan.to));
        if (reticle.current) {
          const show = d && d.r < Math.min(w, h) * 0.3;
          reticle.current.style.display = show ? '' : 'none';
          if (show) {
            reticle.current.setAttribute('cx', d.x.toFixed(1));
            reticle.current.setAttribute('cy', d.y.toFixed(1));
            reticle.current.setAttribute('r', (d.r + 9).toFixed(1));
          }
        }
        if (fr.progress >= 1 && !hold && !holdBoard) {
          stop();
          finish();
          return;
        }
        raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    })();
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      renderer?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model]);

  const section = plan.to === 'moon' ? undefined : SECTION_FOR_PLANET[plan.to];
  const world = section ? WORLDS[section] : null;
  const { w, h } = size;
  const g = w > 0 ? geometry(w, h) : null;
  const home = plan.to === 'moon';

  return (
    <div
      ref={root}
      className="flight"
      data-renderer={kind}
      data-tint={tint}
      role="dialog"
      aria-modal="true"
      aria-label={`Flying to ${nameOf(plan.to)}`}
      // a click (not a press) skips, so the click can't fall through to the landing beneath
      onClick={(e) => {
        if ((e.target as Element).closest('.flight__skip')) return;
        finish();
      }}
    >
      <div ref={host} className="flight__view" aria-hidden="true" />
      {g && (
        <Cockpit
          svgRef={cockpit}
          g={g}
          dialRef={(i, el) => {
            if (el) dials.current[i] = el;
          }}
          reticleRef={reticle}
        />
      )}
      <p className="flight__route mono-meta" aria-hidden="true">
        {nameOf(plan.from)} <span aria-hidden="true">→</span> {nameOf(plan.to)}
      </p>
      <button ref={skip} type="button" className="flight__skip mono-meta" onClick={finish}>
        Skip to {nameOf(plan.to)} <span aria-hidden="true">›</span>
      </button>
      <div
        className="flight__dash"
        aria-hidden="true"
        style={
          g ? { left: g.screen.x, width: g.screen.w, top: g.screen.y, height: g.screen.h } : undefined
        }
      >
        <p className="flight__dest">
          {world?.title ?? (home ? 'Home' : nameOf(plan.to))}
          <span className="flight__dest-sub mono-meta"> · {nameOf(plan.to)}</span>
        </p>
        <p className="flight__read mono-meta">
          <span ref={(el) => void (hud.current.beat = el)}>
            {board ? 'Boarding' : BEATS[0].label}
          </span>
          {' · '}
          <span ref={(el) => void (hud.current.speed = el)}>0.0 km/s</span>
          {/* a narrow screen (a phone) takes the time left on a line of its own */}
          {g && g.screen.w >= 240 ? ' · ' : <br />}
          <span ref={(el) => void (hud.current.eta = el)}>{seconds.toFixed(1)} s</span>
        </p>
      </div>
      <p className="visually-hidden" role="status">
        Flying from {nameOf(plan.from)} to {nameOf(plan.to)}
        {world ? `, where ${world.title} is` : ''}. Press any key to skip.
      </p>
      {/* the bodies' drawings, kept hidden: the renderer rasterizes them */}
      <svg ref={tpl} className="flight__templates" aria-hidden="true" focusable="false">
        <defs>
          <pattern id="land-dots" width="5" height="5" patternUnits="userSpaceOnUse">
            <circle cx="2.5" cy="2.5" r="0.75" fill="var(--line)" />
          </pattern>
        </defs>
        {ids.map((id) => {
          const n = bodyNative(id);
          return (
            <g key={id} data-body={id} data-x={n.x} data-y={n.y} data-r={n.r}>
              <BodyDrawing id={id} />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/* ---------- the cockpit ---------- */

type Rect = { x: number; y: number; w: number; h: number };
type Geometry = ReturnType<typeof geometry>;

/**
 * Where the cockpit's parts go for a screen. After the reference Alex picked: a canopy arch
 * with an overhead console, HUD panels floating over the view, a glare shield with three
 * screens, a centre console running down between edge-lit side consoles, and the seat.
 */
function geometry(w: number, h: number) {
  const tall = h > w * 1.1;
  const band = Math.max(26, h * 0.055);
  const dh = tall ? h * 0.32 : Math.max(70, Math.min(190, h * 0.24));
  const y0 = h - dh;
  const side = Math.max(10, w * 0.035);
  const archTop = band + (tall ? h * 0.05 : h * 0.025);
  const archSide = archTop + (tall ? h * 0.07 : h * 0.1);
  const cw = Math.max(18, Math.min(w * 0.07, 70));
  // the screens, set into the glare shield
  const sh = Math.max(34, tall ? dh * 0.26 : dh * 0.46);
  const sy = y0 + dh * 0.1;
  const swc = Math.min(w * 0.42, 300);
  const sws = Math.min(w * 0.17, 140);
  const gap = Math.max(6, w * 0.015);
  const screen: Rect = { x: w / 2 - swc / 2, y: sy, w: swc, h: sh };
  const left: Rect = { x: screen.x - gap - sws, y: sy + sh * 0.08, w: sws, h: sh * 0.84 };
  const right: Rect = { x: screen.x + swc + gap, y: sy + sh * 0.08, w: sws, h: sh * 0.84 };
  // the overhead console, hanging into the top of the canopy
  const ow = Math.min(w * 0.28, 300);
  const oh = archTop + (tall ? h * 0.035 : h * 0.05);
  // HUD panels floating over the view
  const pw = Math.min(w * (tall ? 0.28 : 0.16), 170);
  const ph = Math.min(pw * 0.66, h * 0.11);
  const py = archSide + (tall ? h * 0.015 : h * 0.02);
  const huds: Rect[] = [
    { x: side + w * 0.04, y: py, w: pw, h: ph },
    { x: w - side - w * 0.04 - pw, y: py, w: pw, h: ph },
  ];
  return {
    w,
    h,
    tall,
    band,
    dh,
    y0,
    side,
    archTop,
    archSide,
    cw,
    screen,
    left,
    right,
    ow,
    oh,
    huds,
  };
}

const f = (n: number) => n.toFixed(1);
const line = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
} as const;
const lit = { ...line, stroke: 'var(--cockpit)' } as const;

function Screen({ r, children }: { r: Rect; children?: React.ReactNode }) {
  return (
    <g>
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx={4}
        {...line}
        fill="var(--bg)"
        strokeWidth={1.2}
      />
      <rect
        x={r.x + 2.5}
        y={r.y + 2.5}
        width={r.w - 5}
        height={r.h - 5}
        rx={3}
        {...lit}
        fill="var(--cockpit)"
        fillOpacity={0.06}
        strokeWidth={1}
        opacity={0.9}
      />
      {children}
    </g>
  );
}

function Dial({
  r,
  i,
  dialRef,
}: {
  r: Rect;
  i: number;
  dialRef: (i: number, el: SVGGElement | null) => void;
}) {
  const gr = Math.max(8, Math.min(r.h * 0.38, r.w * 0.3));
  return (
    <g transform={`translate(${f(r.x + r.w / 2)} ${f(r.y + r.h / 2 + gr * 0.12)})`}>
      <circle r={gr} {...lit} strokeWidth={1.1} opacity={0.85} />
      <circle r={gr - 4} {...line} strokeDasharray={DOTS.dense} opacity={0.45} />
      {Array.from({ length: 9 }, (_, k) => {
        const a = ((-120 + k * 30 - 90) * Math.PI) / 180;
        return (
          <path
            key={k}
            d={`M${f(Math.cos(a) * (gr - 1.5))},${f(Math.sin(a) * (gr - 1.5))} L${f(Math.cos(a) * (gr - 5))},${f(Math.sin(a) * (gr - 5))}`}
            {...line}
            strokeWidth={1}
          />
        );
      })}
      <g ref={(el) => dialRef(i, el)} transform="rotate(-120)">
        <path
          d={`M0,2 L0,${f(-(gr - 6))}`}
          stroke="var(--cockpit)"
          strokeWidth={1.6}
          strokeLinecap="round"
        />
      </g>
      <circle r={2} fill="var(--line)" />
    </g>
  );
}

/** A floating HUD panel: a dial and some lines of readout, in the cockpit's light. */
function Hud({ r, seed }: { r: Rect; seed: number }) {
  const rows = Math.max(2, Math.min(4, Math.floor(r.h / 14)));
  const cr = Math.min(r.h * 0.28, r.w * 0.16);
  return (
    <g>
      <rect
        x={r.x}
        y={r.y}
        width={r.w}
        height={r.h}
        rx={3}
        {...lit}
        fill="var(--cockpit)"
        fillOpacity={0.05}
        strokeWidth={1}
        opacity={0.8}
      />
      <path
        d={`M${f(r.x + 6)},${f(r.y + 8)} h${f(r.w * 0.4)}`}
        {...lit}
        strokeWidth={1.6}
        opacity={0.9}
      />
      <circle
        cx={r.x + r.w * 0.24}
        cy={r.y + r.h * 0.6}
        r={cr}
        {...lit}
        strokeWidth={1}
        strokeDasharray={seed ? DOTS.dense : undefined}
        opacity={0.8}
      />
      <path
        d={`M${f(r.x + r.w * 0.24)},${f(r.y + r.h * 0.6)} l${f(cr * 0.7)},${f(-cr * 0.5)}`}
        {...lit}
        strokeWidth={1.2}
      />
      {Array.from({ length: rows }, (_, k) => (
        <path
          key={k}
          d={`M${f(r.x + r.w * 0.48)},${f(r.y + r.h * 0.36 + k * ((r.h * 0.52) / rows))} h${f(r.w * (0.42 - ((k + seed) % 3) * 0.08))}`}
          {...lit}
          strokeWidth={1.2}
          strokeDasharray={DOTS.dense}
          opacity={0.75}
        />
      ))}
    </g>
  );
}

/** The canopy and its overhead console, the HUD, the dash, its consoles, and the seat. */
function Cockpit({
  svgRef,
  g,
  dialRef,
  reticleRef,
}: {
  svgRef: React.RefObject<SVGSVGElement>;
  g: Geometry;
  dialRef: (i: number, el: SVGGElement | null) => void;
  reticleRef: React.RefObject<SVGCircleElement>;
}) {
  const { w, h, y0, dh, side, archTop, archSide, cw, ow, oh, band } = g;
  const shield = y0 - dh * 0.1;
  const arch = (dy: number, inset: number) =>
    `M${f(inset)},${f(archSide + dy)} C${f(inset)},${f(archTop + dy)} ${f(w * 0.3)},${f(archTop + dy)} ${f(w / 2)},${f(archTop + dy)} C${f(w * 0.7)},${f(archTop + dy)} ${f(w - inset)},${f(archTop + dy)} ${f(w - inset)},${f(archSide + dy)}`;
  // the window: the canopy's arch on top, the glare shield's curve along the bottom
  const inner = `${arch(0, side)} L${f(w - side * 0.6)},${f(y0 + dh * 0.05)} Q${f(w / 2)},${f(shield)} ${f(side * 0.6)},${f(y0 + dh * 0.05)} Z`;
  const frame = `M-2,-2 H${w + 2} V${h + 2} H-2 Z ${inner}`;
  const overhead = `M${f(w / 2 - ow / 2)},-2 L${f(w / 2 + ow / 2)},-2 L${f(w / 2 + ow * 0.3)},${f(oh)} Q${f(w / 2)},${f(oh + 6)} ${f(w / 2 - ow * 0.3)},${f(oh)} Z`;
  const dash = `M-2,${f(y0 + dh * 0.05)} Q${f(w / 2)},${f(shield)} ${w + 2},${f(y0 + dh * 0.05)} L${w + 2},${h + 2} L-2,${h + 2} Z`;
  const lip = `M${f(side)},${f(y0 + dh * 0.09)} Q${f(w / 2)},${f(shield + dh * 0.045)} ${f(w - side)},${f(y0 + dh * 0.09)}`;
  const cTop = g.screen.y + g.screen.h + dh * 0.05;
  const console = `M${f(w / 2 - cw)},${f(cTop)} L${f(w / 2 + cw)},${f(cTop)} L${f(w / 2 + cw * 1.35)},${h + 2} L${f(w / 2 - cw * 1.35)},${h + 2} Z`;
  const seatW = Math.min(w * 0.34, 260);
  const seatTop = h - Math.min(dh * 0.3, h * 0.1);
  const seat = g.tall || h > 520;
  const rowH = Math.max(9, dh * 0.07);
  const rows = Math.max(0, Math.min(4, Math.floor((seatTop - cTop - 10) / rowH)));
  return (
    <svg ref={svgRef} className="flight__cockpit" width={w} height={h} aria-hidden="true">
      <circle
        ref={reticleRef}
        {...line}
        strokeWidth={1.2}
        strokeDasharray="0.1 5"
        style={{ display: 'none' }}
      />
      <path d={frame} fill="var(--bg)" fillRule="evenodd" />
      <path d={inner} {...line} strokeWidth={1.4} />
      <g className="cockpit__canopy">
        <path d={arch(-band * 0.55, side * 0.4)} {...line} strokeWidth={1.2} />
        <path
          d={arch(-band * 0.55 - 5, side * 0.4)}
          {...line}
          strokeDasharray={DOTS.dense}
          opacity={0.5}
        />
        <path d={overhead} {...line} fill="var(--bg)" strokeWidth={1.3} />
        <path
          d={`M${f(w / 2 - ow * 0.36)},${f(oh * 0.5)} L${f(w / 2 + ow * 0.36)},${f(oh * 0.5)}`}
          {...line}
          strokeDasharray={DOTS.dense}
          opacity={0.6}
        />
        <rect
          x={w / 2 - ow * 0.12}
          y={oh * 0.64}
          width={ow * 0.24}
          height={Math.max(6, oh * 0.16)}
          rx={1.5}
          fill="var(--tail)"
          fillOpacity={0.25}
          stroke="var(--tail)"
          strokeWidth={1}
        />
        <circle cx={w / 2 + ow * 0.2} cy={oh * 0.72} r={Math.max(2.5, oh * 0.06)} {...line} />
      </g>
      <path d={dash} {...line} fill="var(--bg)" strokeWidth={1.4} />
      <path d={console} {...line} fill="var(--bg)" strokeWidth={1.2} />
      {/* switches on the centre console */}
      <g {...line} strokeWidth={1} opacity={0.7}>
        {Array.from({ length: rows }, (_, row) =>
          Array.from({ length: 4 }, (_, k) => (
            <rect
              key={`${row}-${k}`}
              x={w / 2 - cw * 0.78 + k * cw * 0.4}
              y={cTop + 8 + row * rowH}
              width={cw * 0.26}
              height={Math.max(4, rowH * 0.5)}
              rx={1}
            />
          )),
        )}
      </g>
      {/* everything the cockpit lights: these come on as the canopy closes */}
      <g className="cockpit__lights">
        {g.huds.map((r, i) => (
          <Hud key={i} r={r} seed={i} />
        ))}
        <path d={lip} {...lit} strokeWidth={1.6} />
        <path d={arch(3, side)} {...lit} opacity={0.55} />
        <path
          d={`M${f(w / 2 - cw)},${f(cTop)} L${f(w / 2 - cw * 1.35)},${h} M${f(w / 2 + cw)},${f(cTop)} L${f(w / 2 + cw * 1.35)},${h}`}
          {...lit}
          strokeWidth={1.6}
        />
        <path
          d={`M${f(w * 0.02)},${f(y0 + dh * 0.42)} L${f(w / 2 - cw * 2.3)},${h} M${f(w * 0.98)},${f(y0 + dh * 0.42)} L${f(w / 2 + cw * 2.3)},${h}`}
          {...lit}
          strokeWidth={1.6}
        />
        <path
          d={`M${f(w * 0.02)},${f(y0 + dh * 0.6)} L${f(w / 2 - cw * 3.2)},${h} M${f(w * 0.98)},${f(y0 + dh * 0.6)} L${f(w / 2 + cw * 3.2)},${h}`}
          {...lit}
          strokeDasharray={DOTS.dense}
          opacity={0.7}
        />
        <Screen r={g.left}>
          <Dial r={g.left} i={0} dialRef={dialRef} />
        </Screen>
        <Screen r={g.screen} />
        <Screen r={g.right}>
          <Dial r={g.right} i={1} dialRef={dialRef} />
        </Screen>
      </g>
      {seat && (
        <g>
          <path
            d={`M${f(w / 2 - seatW / 2)},${h + 2} L${f(w / 2 - seatW / 2)},${f(seatTop + 14)} Q${f(w / 2 - seatW / 2)},${f(seatTop)} ${f(w / 2 - seatW / 2 + 16)},${f(seatTop)} L${f(w / 2 + seatW / 2 - 16)},${f(seatTop)} Q${f(w / 2 + seatW / 2)},${f(seatTop)} ${f(w / 2 + seatW / 2)},${f(seatTop + 14)} L${f(w / 2 + seatW / 2)},${h + 2} Z`}
            {...line}
            fill="var(--bg)"
            strokeWidth={1.3}
          />
          <path
            d={`M${f(w / 2 - seatW / 2 + 10)},${f(seatTop + 10)} H${f(w / 2 + seatW / 2 - 10)} M${f(w / 2)},${f(seatTop + 10)} V${h}`}
            {...line}
            strokeDasharray={DOTS.dense}
            opacity={0.5}
          />
        </g>
      )}
    </svg>
  );
}
