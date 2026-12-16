import {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import type { PlanetId } from '../components/SpaceScene/planetData';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { SECTION_FOR_PLANET, type SectionId, WORLDS, sectionFromHash } from './worlds';

/*
 * Two ways into a section, on purpose:
 *
 * - the plain route: header links and /#experience. The normal page, scrolled to the section.
 *   The browser handles these as ordinary anchors.
 * - the trip route: clicking a planet. A flight from the cockpit, then the section on that
 *   world. The address is the planet: /#mars.
 *
 * Where the ship is: parked on the Moon (the hero scene) until a planet is picked, then on
 * whichever world it last landed on. Every trip boards the ship where it stands and flies from
 * there, every time. Going home is a trip too: from the planet back to the Moon.
 *
 * History rules for the trip route:
 *   planet clicked (from space or from a landing)  push   #mars, depth + 1
 *   another planet picked mid-flight              replace (Back skips the planet never reached)
 *   Home (fly back to the Moon)                   fly, then go back exactly `depth` entries, to
 *                                                 before the trip; after a deep link, replace with /
 *   browser Back / Forward                        step through the stops, shown without a flight
 *   a header link while landed                    the plain route: leave the landing, scroll
 */

/**
 * PROTOTYPE SWITCH (Alex's call): what the landing's "home" button does.
 *   fly    a trip back to the Moon, like any other (default)
 *   leave  a plain fade back to the page, the ship staying where it landed
 * ?home=leave tries the other one.
 */
export const homeMode = (): 'fly' | 'leave' =>
  typeof location !== 'undefined' && new URLSearchParams(location.search).get('home') === 'leave'
    ? 'leave'
    : 'fly';

export type Phase = 'space' | 'flying' | 'landed';

export interface FlightPlan {
  /** Where the flight starts: the Moon (home) or the world you're leaving. */
  from: PlanetId | 'moon';
  /** Where it lands: a planet, or home to the Moon. */
  to: PlanetId | 'moon';
  /** Bumped on each new flight, so the flight view restarts. */
  id: number;
}

interface TripState {
  /** The section whose world you're standing on. */
  section: SectionId | null;
  phase: Phase;
  flight: FlightPlan | null;
  /** The ship is being boarded: the place it's parked in stays on screen until take-off. */
  boarding: boolean;
  /** The flight calls this when boarding ends and the take-off begins. */
  boarded: () => void;
  /** How the visitor got to this landing: by flying, or a fade (Back, Forward, a link in). */
  via: 'flight' | 'fade';
  visit: (s: SectionId) => void;
  /** The flight calls this when it touches down (or is skipped). */
  arrive: () => void;
  backToSpace: () => void;
  /** Call off a flight in progress (a planet with no section was picked instead). */
  cancel: () => void;
}

const Ctx = createContext<TripState>({
  section: null,
  phase: 'space',
  flight: null,
  boarding: false,
  boarded: () => {},
  via: 'fade',
  visit: () => {},
  arrive: () => {},
  backToSpace: () => {},
  cancel: () => {},
});
export const useLanding = () => useContext(Ctx);

export const PLANET_FOR_SECTION = Object.fromEntries(
  Object.values(WORLDS).map((w) => [w.section, w.planet]),
) as Record<SectionId, PlanetId>;

/** The section a trip address points at: #mars → experience. */
export function tripFromHash(hash: string): SectionId | null {
  const id = hash.replace(/^#/, '') as PlanetId;
  return SECTION_FOR_PLANET[id] ?? null;
}

interface Entry {
  trip?: SectionId;
  /** How many trip entries deep this one is; space (or a deep link's first stop) is 0. */
  depth?: number;
  /** The trip began with a deep link, so its first entry is a stop, not space. */
  deepRoot?: boolean;
  /** On the page's own entries: where the visitor had scrolled to when they set off. */
  scrollY?: number;
}
const entry = () => (history.state ?? {}) as Entry;

/** Cross-fade the page between two states, where the browser can. */
function fade(update: () => void, ms: number) {
  const d = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };
  document.documentElement.style.setProperty('--vt-ms', `${ms}ms`);
  if (!d.startViewTransition || ms === 0) {
    flushSync(update);
    return Promise.resolve();
  }
  return d.startViewTransition(() => flushSync(update)).finished.catch(() => {});
}

export function LandingProvider({ children }: { children: ReactNode }) {
  const reduced = useReducedMotion();
  const [section, setSection] = useState<SectionId | null>(null);
  const [phase, setPhase] = useState<Phase>('space');
  const [flight, setFlight] = useState<FlightPlan | null>(null);
  const [via, setVia] = useState<'flight' | 'fade'>('fade');
  const [boarding, setBoarding] = useState(false);
  const live = useRef({ section, phase, flight, reduced });
  useLayoutEffect(() => {
    live.current = { section, phase, flight, reduced };
  });
  const flights = useRef(0);
  /** The section the current flight is heading for. */
  const target = useRef<SectionId | null>(null);
  /** The current flight is the trip home to the Moon. */
  const homeward = useRef(false);
  /** Who sent us, to hand focus back on the way home. */
  const opener = useRef<Element | null>(null);
  /** The address last acted on: popstate and hashchange can both fire for one change. */
  const handled = useRef(typeof location === 'undefined' ? '' : location.hash);

  const show = (s: SectionId | null, how: 'flight' | 'fade' = 'fade') => {
    setVia(how);
    setSection(s);
    setPhase(s ? 'landed' : 'space');
    setFlight(null);
    setBoarding(false);
    target.current = null;
    homeward.current = false;
  };

  const visit = (s: SectionId) => {
    const { phase: now, section: here, reduced: still } = live.current;
    if (now === 'landed' && here === s) return;
    const planet = PLANET_FOR_SECTION[s];
    if (now === 'space') {
      opener.current = document.activeElement;
      history.replaceState({ ...entry(), scrollY: window.scrollY } satisfies Entry, '');
    }
    const { depth = 0, deepRoot } = entry();
    // changing course mid-flight replaces; every other planet click is a new stop
    if (now === 'flying')
      history.replaceState({ trip: s, depth, deepRoot } satisfies Entry, '', `#${planet}`);
    else
      history.pushState({ trip: s, depth: depth + 1, deepRoot } satisfies Entry, '', `#${planet}`);
    handled.current = location.hash;
    // every trip flies, every time; only reduced motion fades
    if (still) {
      void fade(() => show(s), 150);
      return;
    }
    target.current = s;
    homeward.current = false;
    // a course change mid-flight doesn't board again
    setBoarding(now !== 'flying');
    setPhase('flying');
    setFlight({
      from: here ? PLANET_FOR_SECTION[here] : 'moon',
      to: planet,
      id: ++flights.current,
    });
  };

  const arrive = () => {
    if (homeward.current) {
      homeward.current = false;
      goBack();
      return;
    }
    const s = target.current;
    if (s) show(s, 'flight');
  };

  /** Back to the page: to a section (a header link), or where the visitor left it. */
  const leave = (to: { section?: string; y?: number } = {}) => {
    void fade(() => show(null), to.section || live.current.reduced ? 0 : 250).then(() => {
      if (to.section) {
        document.getElementById(to.section)?.scrollIntoView();
        return;
      }
      window.scrollTo(0, to.y ?? 0);
      const back = opener.current?.isConnected ? (opener.current as HTMLElement) : null;
      back?.focus({ preventScroll: true });
    });
  };

  /** Set while stepping back to a deep link's first stop, which then becomes plain space. */
  const clearRoot = useRef(false);

  /** Home: a trip back to the Moon from the planet the ship is on, then back to the page. */
  const backToSpace = () => {
    const { phase: now, section: here, reduced: still } = live.current;
    if (now === 'flying') return;
    if (now === 'landed' && here && !still && homeMode() === 'fly') {
      homeward.current = true;
      target.current = null;
      setBoarding(true);
      setPhase('flying');
      setFlight({ from: PLANET_FOR_SECTION[here], to: 'moon', id: ++flights.current });
      return;
    }
    goBack();
  };

  /** Back to the page: to the history entry before the trip began. */
  const goBack = () => {
    const { depth = 0, deepRoot } = entry();
    if (depth > 0) {
      // back to the entry before the trip began; popstate does the rest
      clearRoot.current = !!deepRoot;
      history.go(-depth);
    } else {
      history.replaceState(null, '', location.pathname + location.search);
      handled.current = '';
      leave();
    }
  };

  const cancel = () => {
    if (live.current.phase !== 'flying') return;
    history.replaceState(null, '', location.pathname + location.search);
    handled.current = '';
    show(live.current.section);
  };

  // arriving at /#mars: be there already. /#experience is the plain page (the browser scrolls).
  useLayoutEffect(() => {
    const s = tripFromHash(location.hash);
    const plain = sectionFromHash(location.hash);
    if (!s && plain) {
      // a plain deep link (/#about): the browser's own jump to the anchor can be cut short when
      // the scene mounts above it and the page changes height, so jump again once it's in
      const el = document.getElementById(plain);
      const id = requestAnimationFrame(() => el?.scrollIntoView({ behavior: 'instant' }));
      return () => cancelAnimationFrame(id);
    }
    if (!s) return;
    if (!entry().depth) {
      history.replaceState(
        { trip: s, depth: 0, deepRoot: true } satisfies Entry,
        '',
        location.href,
      );
    }
    window.scrollTo(0, 0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address only exists in the browser
    show(s);
  }, []);

  useEffect(() => {
    const onNav = () => {
      if (clearRoot.current) {
        // Back to space after a deep link: the trip's first stop turns into space
        clearRoot.current = false;
        history.replaceState(null, '', location.pathname + location.search);
        handled.current = '';
        leave();
        return;
      }
      if (handled.current === location.hash) return;
      handled.current = location.hash;
      const trip = tripFromHash(location.hash);
      const plain = sectionFromHash(location.hash);
      const { section: here, phase: now } = live.current;
      if (trip) {
        // Back / Forward between stops: show the stop, no flight
        if (trip !== here || now !== 'landed') void fade(() => show(trip), 200);
      } else if (here || now === 'flying') {
        const y = entry().scrollY;
        // a header link goes to its section; Back goes to where the visitor set off from
        leave(y !== undefined ? { y } : { section: plain ?? undefined });
      }
    };
    window.addEventListener('popstate', onNav);
    window.addEventListener('hashchange', onNav);
    return () => {
      window.removeEventListener('popstate', onNav);
      window.removeEventListener('hashchange', onNav);
    };
  }, []);

  // while landed or flying, the page behind is out of reach and isn't drawn
  const away = phase !== 'space';
  useEffect(() => {
    const main = document.getElementById('main');
    if (main) main.inert = away;
    document.documentElement.classList.toggle('is-landed', away);
  }, [away]);
  useEffect(() => {
    if (phase !== 'landed' || !section) return;
    const h = document.getElementById(`${section}-title`);
    h?.setAttribute('tabindex', '-1');
    h?.focus({ preventScroll: true });
  }, [phase, section]);

  const boarded = () => setBoarding(false);
  const value = useMemo(
    () => ({
      section,
      phase,
      flight,
      boarding,
      boarded,
      via,
      visit,
      arrive,
      backToSpace,
      cancel,
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [section, phase, flight, boarding, via],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
