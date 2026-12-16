import { GroundHobbies, SkyHobbies } from './Hobbies';
import { Planets } from './Planets';
import { Journey } from './Journey';
import { TripTracker } from './TripTracker';
import { Starfield } from './Starfield';
import { Surface } from './Surface';
import { type CSSProperties, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { SceneLayout } from './planetData';
import { SceneLayoutContext, TALL_BELOW_ASPECT } from './sceneLayout';
import { setTripLayout } from './tripMath';
import './SpaceScene.css';

const WIDE_VIEWBOX = '0 0 1600 900';

/** In the tall layout everything drawn sits below this line, so it must clear the text. */
const TALL_CLEAR_Y = 100;
/** Scenes this short (px) on a wide screen are a phone on its side. */
const SHORT_MAX_HEIGHT = 460;
/** Scene units the tall layout's planet column needs across. */
const TALL_MIN_WIDTH = 560;

/**
 * Wide screens show the 1600×900 landscape. Tall ones show a column of it centred on
 * x = 800, scaled so the planets fill the space between the hero text (`textPx`, its
 * bottom measured from the top of the scene) and the bottom of the screen.
 */
interface View {
  layout: SceneLayout;
  viewBox: string;
  /** Screen px per scene unit. */
  scale: number;
}

function viewFor(w: number, h: number, textPx: number): View {
  if (!w || !h) return { layout: 'wide', viewBox: WIDE_VIEWBOX, scale: 1 };
  if (w / h >= TALL_BELOW_ASPECT) {
    // a phone on its side: same landscape, planets lowered out from under the text
    const layout = h <= SHORT_MAX_HEIGHT && w / h >= 1.3 ? 'short' : 'wide';
    return { layout, viewBox: WIDE_VIEWBOX, scale: Math.max(w / 1600, h / 900) };
  }
  const fit = (h - textPx - 12) / (900 - TALL_CLEAR_Y);
  // px per scene unit: fill the space under the text, but keep the planet column on screen
  const scale = Math.max(0.25, Math.min(fit, w / TALL_MIN_WIDTH));
  const vw = w / scale;
  const vh = h / scale;
  return {
    layout: 'tall',
    scale,
    viewBox: `${(800 - vw / 2).toFixed(1)} ${(900 - vh).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`,
  };
}

/** How far below the top of the scene the hero's text reaches, in px. */
function textBottom(svg: SVGSVGElement) {
  const top = svg.getBoundingClientRect().top;
  let bottom = 0;
  document.querySelectorAll('.hero__headline, .hero__blurb').forEach((el) => {
    bottom = Math.max(bottom, el.getBoundingClientRect().bottom - top);
  });
  return bottom;
}

/** False during the build-time render and hydration, true once running in the browser. */
const useHydrated = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/**
 * PROTOTYPE SWITCH: whether the build-time HTML includes the scene's drawing (about 95% of
 * the HTML) or the browser draws it after load. Measured faster without; VITE_SCENE_IN_HTML=1
 * puts it back.
 */
const SCENE_IN_HTML = import.meta.env.VITE_SCENE_IN_HTML === '1';

/** The hand-drawn, dotted line-art space landscape behind the hero. */
export function SpaceScene() {
  const hydrated = useHydrated();
  if (!SCENE_IN_HTML && !hydrated) return null;
  return <Scene />;
}

function Scene() {
  const tipRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [view, setView] = useState(() => viewFor(0, 0, 0));

  useLayoutEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const measure = () => {
      const next = viewFor(svg.clientWidth, svg.clientHeight, textBottom(svg));
      setView((v) => (v.layout === next.layout && v.viewBox === next.viewBox ? v : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(svg);
    document.querySelectorAll('.hero__headline, .hero__blurb').forEach((el) => ro.observe(el));
    return () => ro.disconnect();
  }, []);

  // the trip's lift-off spot depends on the layout; a layout change starts a fresh trip
  setTripLayout(view.layout);

  return (
    <SceneLayoutContext.Provider value={view.layout}>
      <svg
        ref={svgRef}
        className="space-scene"
        data-layout={view.layout}
        style={
          view.layout !== 'wide'
            ? ({ '--planet-label': `${(11 / view.scale).toFixed(1)}px` } as CSSProperties)
            : undefined
        }
        viewBox={view.viewBox}
        preserveAspectRatio="xMidYMax slice"
        // a group, not an image: it holds the planet buttons and the trip tracker
        role="group"
        aria-labelledby="scene-title"
      >
        <title id="scene-title">
          Line drawing of a retro racing spacecraft parked on a cratered moon, ready to fly to
          the planets, with Earth rising over the horizon.
        </title>
        <defs>
          <radialGradient id="thrust-glow">
            <stop offset="0" stopColor="var(--glow)" stopOpacity="0.6" />
            <stop offset="0.4" stopColor="var(--glow)" stopOpacity="0.16" />
            <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
          </radialGradient>
          <filter id="tail-blur" x="-50%" y="-200%" width="200%" height="500%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        <Starfield />
        <Planets />
        <SkyHobbies />
        <Surface />
        <GroundHobbies />

        {/* the focal point: the craft on its round trip */}
        <Journey key={view.layout} tipRef={tipRef} />
      </svg>
      <TripTracker ref={tipRef} />
    </SceneLayoutContext.Provider>
  );
}
