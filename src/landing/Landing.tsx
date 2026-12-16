import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { RacerSide } from '../components/SpaceScene/Racer';
import { site } from '../content/site';
import { homeMode, useLanding } from './LandingProvider';
import { Place, type Stage } from './places';
import { SECTION_IDS, type SectionId, WORLDS } from './worlds';
import './Landing.css';

interface Box {
  w: number;
  h: number;
}

/** Where things go for a viewport: the scene, the horizon, the panel, the object beside it. */
function layout({ w, h }: Box) {
  const wide = w >= h;
  const sceneH = wide ? h : Math.round(h * 0.66);
  const hy = Math.round(wide ? h * 0.5 : sceneH * 0.52);
  // on short screens (phones held sideways) the panel starts higher, so its heading shows
  const top = Math.round(wide ? h * (h < 520 ? 0.26 : 0.56) : h * 0.6);
  const margin = Math.max(12, Math.round(w * 0.05));
  const cardW = wide ? Math.min(680, Math.round(w * 0.62)) : w - 2 * margin;
  const left = wide ? w - margin - cardW : margin;
  // the object stands in the open ground: left of the panel on wide screens, above it on tall ones
  const os = wide ? Math.min(left * 0.46, h * 0.2) : Math.min(w * 0.26, (top - hy) * 0.75);
  const ox = wide ? left / 2 : w * 0.72;
  const oy = wide ? Math.min(h * 0.9, top + os * 1.2) : top - 6;
  return { wide, sceneH, hy, top, left, cardW, os, ox, oy };
}

/** The ship's side view is this long and stands on pads this far below its origin. */
const SHIP_LEN = 220;
const SHIP_PADS = 34;

/** Where the ship stands, parked where it landed, clear of the panel and the object. */
function shipAt({ w, h }: Box, L: ReturnType<typeof layout>) {
  if (!L.wide) {
    // on the ground above the panel, across from the object
    const k = (w * 0.42) / SHIP_LEN;
    return { x: w * 0.3, y: L.hy + (L.top - L.hy) * 0.6, k };
  }
  if (L.top < L.hy) {
    // a short screen: the panel starts in the sky, so the ship stands left of it, in front of
    // the object, near the bottom
    const k = Math.min(L.left * 0.6, h * 0.4) / SHIP_LEN;
    return { x: L.left * 0.5, y: h - 12, k };
  }
  // on the strip of ground just behind the panel
  const k = Math.min(L.cardW * 0.36, h * 0.3) / SHIP_LEN;
  return { x: L.left + L.cardW * 0.72, y: L.top - 6, k };
}

export function Landing({ section, children }: { section: SectionId; children: ReactNode }) {
  const { backToSpace, visit, via } = useLanding();
  const world = WORLDS[section];
  const root = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<Box>({ w: 0, h: 0 });

  useLayoutEffect(() => {
    const el = root.current!;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    root.current?.scrollTo(0, 0);
  }, [section]);

  // the panel is drawn once the place has been measured; its heading takes focus then
  const drawn = box.w > 0;
  useEffect(() => {
    if (!drawn) return;
    const h = document.getElementById(`${section}-title`);
    if (!h || h.contains(document.activeElement)) return;
    h.setAttribute('tabindex', '-1');
    h.focus({ preventScroll: true });
  }, [drawn, section]);

  // touchdown: after a flight, the ground comes up to meet you
  useLayoutEffect(() => {
    const el = root.current;
    if (via !== 'flight' || !el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ground = el.querySelector<SVGGElement>('.pano__ground');
    const drop = el.querySelector<SVGGElement>('.landing__ship-drop');
    const h = el.clientHeight;
    const t0 = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / 520);
      // settle with a small bounce, like a landing
      const e = 1 - Math.pow(1 - t, 3) + Math.sin(t * Math.PI) * 0.04;
      ground?.setAttribute('transform', `translate(0 ${((1 - e) * h * 0.25).toFixed(1)})`);
      // the ship comes down onto its pads as the ground comes up
      drop?.setAttribute('transform', `translate(0 ${(-(1 - e) * 160).toFixed(1)})`);
      if (t < 1) raf = requestAnimationFrame(step);
    };
    step(t0);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box.w > 0]);

  const panel = (
    <>
      <nav className="landing__bar" aria-label="Landing">
        <p className="landing__device mono-meta">
          <span className="landing__lamp" aria-hidden="true" />
          <span className="landing__devname">{world.device}</span>
          <span aria-hidden="true"> · </span>
          <span className="visually-hidden">You&rsquo;re on </span>
          <span className="landing__place">{world.place}</span>
        </p>
        <ul className="landing__actions landing__hops">
          <li>
            <button type="button" className="landing__back mono-meta" onClick={backToSpace}>
              <span aria-hidden="true">↑</span>{' '}
              {homeMode() === 'fly' ? 'Fly home to the Moon' : 'Back to the page'}
            </button>
          </li>
          {SECTION_IDS.filter((s) => s !== section).map((s) => (
            <li key={s}>
              <a
                className="mono-meta"
                href={`#${WORLDS[s].planet}`}
                onClick={(e) => {
                  e.preventDefault();
                  visit(s);
                }}
              >
                {WORLDS[s].title}
              </a>
            </li>
          ))}
          <li>
            <a className="mono-meta" href={site.resumeUrl} download="Alex-Shim-Resume.pdf">
              Résumé ↓
            </a>
          </li>
        </ul>
      </nav>
      {children}
    </>
  );

  const common = {
    ref: root,
    className: 'landing',
    'data-kind': world.kind,
    role: 'region',
    'aria-label': `${world.title}, on ${world.place}`,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Escape') backToSpace();
    },
  };

  if (!box.w) return <div {...common} />;

  const L = layout(box);
  const st: Stage = { w: box.w, h: L.sceneH, hy: L.hy, ox: L.ox, oy: L.oy, os: L.os };
  const S = shipAt(box, L);
  return (
    <div {...common}>
      <div className="landing__site" style={{ minHeight: box.h, paddingTop: L.top }}>
        <svg className="landing__scene" width={box.w} height={L.sceneH} aria-hidden="true">
          <Place
            kind={world.kind}
            st={st}
            cable={cableFor(st, L, L.wide)}
            ship={
              <g
                className="landing__ship"
                transform={`translate(${f1(S.x)} ${f1(S.y - SHIP_PADS * S.k)}) scale(${S.k.toFixed(3)})`}
              >
                <g className="landing__ship-drop">
                  <RacerSide />
                </g>
              </g>
            }
          />
        </svg>
        <div className="landing__card" style={{ marginLeft: L.left, width: L.cardW }}>
          {panel}
        </div>
      </div>
    </div>
  );
}

const f1 = (n: number) => n.toFixed(1);

/** The dotted cable from the object to the panel's corner. */
function cableFor(st: Stage, L: ReturnType<typeof layout>, wide: boolean) {
  const f = (n: number) => n.toFixed(1);
  const sx = st.ox + st.os * 0.2;
  const sy = st.oy - st.os * 0.25;
  if (wide) {
    const ex = L.left;
    const ey = L.top + 18;
    return `M${f(sx)},${f(sy)} C${f(sx + (ex - sx) * 0.5)},${f(sy + 30)} ${f(ex - 30)},${f(ey)} ${f(ex)},${f(ey)}`;
  }
  const ex = st.ox - st.os * 0.6;
  const ey = L.top;
  return `M${f(st.ox - st.os * 0.3)},${f(sy)} Q${f(ex - 10)},${f(sy)} ${f(ex)},${f(ey)}`;
}
