import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { PLANETS_BY_ID, type PlanetId } from '../../components/SpaceScene/planetData';
import { DOTS } from '../../components/SpaceScene/stipple';
import { BodyDrawing, bodyNative } from '../bodies';
import type { FlightPlan } from '../LandingProvider';
import { recordFrames } from '../measure';
import { SECTION_FOR_PLANET, WORLDS } from '../worlds';
import { BEATS, type BodyId, buildModel, frameAt, passing } from './model';
import { type Renderer, canvasRenderer, palette, rasterize } from './renderers';
import './Flight.css';

const param = (k: string, d: string) =>
  typeof location === 'undefined' ? d : (new URLSearchParams(location.search).get(k) ?? d);

/** ?fl=<seconds> sets the length (for measuring); the flight is drawn on a 2D canvas. */
export const flightSeconds = () => Math.min(8, Math.max(1.5, Number(param('fl', '4.5')) || 4.5));

const nameOf = (id: PlanetId | 'moon') => (id === 'moon' ? 'the Moon' : PLANETS_BY_ID[id].name);
const DESTS: Partial<Record<PlanetId, BodyId>> = { saturn: 'enceladus' };

/**
 * The trip to a planet, seen from the cockpit. Plays once, then calls `onArrive`; a click,
 * a tap or any key (other than Tab) skips straight there.
 */
export function Flight({ plan, onArrive }: { plan: FlightPlan; onArrive: () => void }) {
  const seconds = flightSeconds();
  const kind = 'canvas';
  const model = useMemo(() => buildModel(plan.from, plan.to, seconds), [plan, seconds]);
  const ids = useMemo(() => {
    const set = new Set<BodyId>([
      plan.from === 'moon' ? 'earth' : 'moon',
      ...passing(plan.from, plan.to),
      DESTS[plan.to] ?? plan.to,
    ]);
    if (DESTS[plan.to]) set.add(plan.to);
    return [...set];
  }, [plan]);

  const root = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const tpl = useRef<SVGSVGElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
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
  const arrive = useRef(onArrive);
  useLayoutEffect(() => {
    arrive.current = onArrive;
    live.current = size;
  });
  const finish = () => {
    if (done.current) return;
    done.current = true;
    arrive.current();
  };

  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => setSize({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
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
    performance.mark(`flight-${kind}:setup`);
    (async () => {
      const rasters = await rasterize(templates, { [DESTS[plan.to] ?? plan.to]: 2048 });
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
      // ?ff=<0..1> holds the flight at that point, for checking each beat
      const hold = param('ff', '');
      const step = (now: number) => {
        if (hold) now = t0 + Number(hold) * seconds * 1000;
        if (live.current.w !== w || live.current.h !== h) {
          ({ w, h } = live.current);
          renderer!.resize(w, h, dpr);
        }
        const w0 = performance.now();
        const fr = frameAt(model, now - t0, w, h);
        renderer!.draw(fr);
        work.push(performance.now() - w0);
        const { speed, beat, eta } = hud.current;
        if (speed) speed.textContent = `${(fr.speed * 0.06).toFixed(1)} km/s`;
        if (beat) beat.textContent = BEATS[fr.beat].label;
        if (eta) eta.textContent = `${Math.max(0, seconds * (1 - fr.progress)).toFixed(1)} s`;
        dials.current[0]?.setAttribute(
          'transform',
          `rotate(${(-120 + Math.min(1, fr.speed / 900) * 240).toFixed(1)})`,
        );
        dials.current[1]?.setAttribute(
          'transform',
          `rotate(${(-120 + fr.progress * 240).toFixed(1)})`,
        );
        const d = fr.bodies.find((b) => b.id === (DESTS[plan.to] ?? plan.to));
        if (reticle.current) {
          const show = d && d.r < Math.min(w, h) * 0.3;
          reticle.current.style.display = show ? '' : 'none';
          if (show) {
            reticle.current.setAttribute('cx', d.x.toFixed(1));
            reticle.current.setAttribute('cy', d.y.toFixed(1));
            reticle.current.setAttribute('r', (d.r + 9).toFixed(1));
          }
        }
        if (fr.progress >= 1 && !hold) {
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

  const section = SECTION_FOR_PLANET[plan.to];
  const world = section ? WORLDS[section] : null;
  const { w, h } = size;

  return (
    <div
      ref={root}
      className="flight"
      data-renderer={kind}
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
      {w > 0 && (
        <Cockpit
          w={w}
          h={h}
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
      <div className="flight__dash" aria-hidden="true">
        <p className="flight__dest">
          {world?.title ?? nameOf(plan.to)}
          <span className="flight__dest-sub mono-meta"> · {nameOf(plan.to)}</span>
        </p>
        <p className="flight__read mono-meta">
          <span ref={(el) => void (hud.current.beat = el)}>{BEATS[0].label}</span>
        </p>
        <p className="flight__read mono-meta">
          <span ref={(el) => void (hud.current.speed = el)}>0.0 km/s</span>
          {' · '}
          <span ref={(el) => void (hud.current.eta = el)}>{seconds.toFixed(1)} s</span>
        </p>
      </div>
      <p className="visually-hidden" role="status">
        Flying from {nameOf(plan.from)} to {nameOf(plan.to)}
        {world ? `, where ${world.title} is` : ''}. Press any key to skip.
      </p>
      {/* the bodies' drawings, kept hidden: the renderers copy or rasterize them */}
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

/** The windshield frame, the NSX's hood with its pop-up lights, and the dashboard. */
function Cockpit({
  w,
  h,
  dialRef,
  reticleRef,
}: {
  w: number;
  h: number;
  dialRef: (i: number, el: SVGGElement | null) => void;
  reticleRef: React.RefObject<SVGCircleElement>;
}) {
  const f = (n: number) => n.toFixed(1);
  const dh = Math.max(64, Math.min(150, h * 0.17));
  const y0 = h - dh;
  const side = Math.max(14, w * 0.045);
  const top = Math.max(26, h * 0.055);
  const inner = `M${f(side * 1.6)},${f(top)} L${f(w - side * 1.6)},${f(top)} Q${f(w - side)},${f(top)} ${f(w - side * 0.6)},${f(top * 3)} L${f(w - 2)},${f(y0)} L2,${f(y0)} L${f(side * 0.6)},${f(top * 3)} Q${f(side)},${f(top)} ${f(side * 1.6)},${f(top)} Z`;
  const frame = `M-2,-2 H${w + 2} V${h + 2} H-2 Z ${inner}`;
  // the hood, seen over the dash: wide at the base, narrowing ahead
  const hw = Math.min(w * 0.36, 360);
  const hy = y0 - Math.min(0.05 * h, 40);
  const hood = `M${f(w / 2 - hw)},${f(y0 + 4)} C${f(w / 2 - hw * 0.9)},${f(hy + 6)} ${f(w / 2 - hw * 0.62)},${f(hy)} ${f(w / 2 - hw * 0.4)},${f(hy)} L${f(w / 2 + hw * 0.4)},${f(hy)} C${f(w / 2 + hw * 0.62)},${f(hy)} ${f(w / 2 + hw * 0.9)},${f(hy + 6)} ${f(w / 2 + hw)},${f(y0 + 4)} Z`;
  const dash = `M-2,${f(y0 + dh * 0.22)} Q${f(w / 2)},${f(y0 - dh * 0.18)} ${w + 2},${f(y0 + dh * 0.22)} L${w + 2},${h + 2} L-2,${h + 2} Z`;
  const gr = Math.min(dh * 0.3, w * 0.085);
  const gy = y0 + dh * 0.56;
  const gx = [Math.max(gr + 10, w * 0.14), Math.min(w - gr - 10, w * 0.86)];
  const line = {
    stroke: 'var(--line)',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    fill: 'none',
  } as const;
  return (
    <svg className="flight__cockpit" width={w} height={h} aria-hidden="true">
      <circle
        ref={reticleRef}
        {...line}
        strokeWidth={1.2}
        strokeDasharray="0.1 5"
        style={{ display: 'none' }}
      />
      <path d={frame} fill="var(--bg)" fillRule="evenodd" />
      <path d={inner} {...line} strokeWidth={1.4} />
      <path
        d={inner}
        {...line}
        strokeWidth={1}
        strokeDasharray={DOTS.dense}
        transform={`translate(0 ${-4})`}
        opacity={0.4}
      />
      {/* rear-view mirror */}
      <rect
        x={w / 2 - Math.min(70, w * 0.12)}
        y={top + 6}
        width={Math.min(140, w * 0.24)}
        height={Math.max(14, h * 0.028)}
        rx={7}
        {...line}
        fill="var(--bg)"
        strokeWidth={1.2}
      />
      <path
        d={`M${f(w / 2 - Math.min(52, w * 0.09))},${f(top + 6 + Math.max(14, h * 0.028) * 0.62)} q${f(Math.min(52, w * 0.09))},-6 ${f(Math.min(104, w * 0.18))},0`}
        {...line}
        strokeDasharray={DOTS.dense}
        opacity={0.7}
      />
      <path d={hood} {...line} fill="var(--bg)" strokeWidth={1.3} />
      {[-1, 1].map((s) => (
        <g key={s}>
          {/* pop-up headlight, folded down */}
          <rect
            x={w / 2 + s * hw * 0.62 - hw * 0.12}
            y={hy + 3}
            width={hw * 0.24}
            height={Math.max(4, (y0 - hy) * 0.2)}
            rx={3}
            {...line}
            strokeWidth={1}
          />
          {/* creases running forward */}
          <path
            d={`M${f(w / 2 + s * hw * 0.32)},${f(y0 + 2)} L${f(w / 2 + s * hw * 0.2)},${f(hy + 2)}`}
            {...line}
            strokeDasharray={DOTS.dense}
            opacity={0.7}
          />
        </g>
      ))}
      <path d={dash} {...line} fill="var(--bg)" strokeWidth={1.4} />
      <path
        d={`M-2,${f(y0 + dh * 0.32)} Q${f(w / 2)},${f(y0 - dh * 0.06)} ${w + 2},${f(y0 + dh * 0.32)}`}
        {...line}
        strokeDasharray={DOTS.dense}
        opacity={0.5}
      />
      {gx.map((x, i) => (
        <g key={i} transform={`translate(${f(x)} ${f(gy)})`}>
          <circle r={gr} {...line} strokeWidth={1.2} />
          <circle r={gr - 4} {...line} strokeDasharray={DOTS.dense} opacity={0.5} />
          {Array.from({ length: 9 }, (_, k) => {
            const a = ((-120 + k * 30 - 90) * Math.PI) / 180;
            return (
              <path
                key={k}
                d={`M${f(Math.cos(a) * (gr - 2))},${f(Math.sin(a) * (gr - 2))} L${f(Math.cos(a) * (gr - 7))},${f(Math.sin(a) * (gr - 7))}`}
                {...line}
                strokeWidth={1}
              />
            );
          })}
          <g ref={(el) => dialRef(i, el)} transform="rotate(-120)">
            <path
              d={`M0,2 L0,${f(-(gr - 8))}`}
              stroke="var(--glow)"
              strokeWidth={1.6}
              strokeLinecap="round"
            />
          </g>
          <circle r={2.2} fill="var(--line)" />
        </g>
      ))}
    </svg>
  );
}
