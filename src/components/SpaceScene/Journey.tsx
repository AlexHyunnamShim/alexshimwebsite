import { useEffect, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useDestination } from '../../state/destination';
import { RacerFront, RacerRear } from './Racer';
import { planetsFor } from './planetData';
import { useSceneLayout } from './sceneLayout';
import { DOTS } from './stipple';
import { Trip, formatKm, parkedSnapshot, type View } from './tripMath';

interface Status {
  label: string;
  percent: number;
  km: string;
}

/**
 * The craft's trips to the chosen planet, plus a hover / focus / tap tracker showing how far
 * along it is. Animation writes straight to the DOM each frame; React only re-renders when
 * the shown numbers change.
 */
export function Journey({ tipRef }: { tipRef: RefObject<HTMLDivElement | null> }) {
  const reduced = useReducedMotion();
  const { dest } = useDestination();
  const placed = planetsFor(useSceneLayout());
  const planet = dest === 'moon' ? null : placed[dest];
  const [trip] = useState(() => new Trip(planet, placed.earth));
  const planetRef = useRef(planet);
  const craftRef = useRef<SVGGElement>(null);
  const hitRef = useRef<SVGCircleElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const lingerRef = useRef<number | undefined>(undefined);
  const [view, setView] = useState<View>('rear');
  const [status, setStatus] = useState<Status>({ label: '', percent: 0, km: '' });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || focused || pinned;

  useEffect(() => {
    planetRef.current = planet;
    trip.retarget(planet);
  }, [planet, trip]);

  useEffect(() => {
    // dev only: ?trip=<seconds> jumps the trip ahead, for checking each phase
    if (import.meta.env.DEV) {
      const skip = Number(new URLSearchParams(location.search).get('trip') ?? 0) * 1000;
      for (let t = 0; t < skip; t += 100) trip.update(100);
    }
  }, [trip]);

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let shown = '';
    let lod = '';

    const frame = (now: number) => {
      // clamp so a hidden tab resumes where it left off instead of jumping
      const dt = Math.max(0, Math.min(now - last, 100));
      last = now;
      // while the ship is boarded the scene is zoomed through: hold still, so it isn't redrawn
      if (document.documentElement.hasAttribute('data-boarding')) {
        raf = requestAnimationFrame(frame);
        return;
      }
      if (!reduced) trip.update(dt);
      const snap = reduced ? parkedSnapshot(planetRef.current) : trip.snapshot();
      const { x, y, s } = snap.pose;

      const craft = craftRef.current;
      craft?.setAttribute(
        'transform',
        `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${snap.angle.toFixed(2)}) scale(${s.toFixed(4)})`,
      );
      craft?.setAttribute('opacity', snap.opacity.toFixed(3));
      if (craft) craft.dataset.parked = String(!!snap.parked);
      // drop fine detail as the craft shrinks, so a far craft stays a crisp outline
      const nextLod = s < 0.32 ? 'far' : s < 0.7 ? 'mid' : 'near';
      if (craft && nextLod !== lod) {
        lod = nextLod;
        craft.dataset.lod = lod;
      }
      hitRef.current?.setAttribute('cx', x.toFixed(1));
      hitRef.current?.setAttribute('cy', (y - 10 * s).toFixed(1));
      hitRef.current?.setAttribute('r', Math.max(22, 82 * s).toFixed(1));
      trailRef.current?.setAttribute(
        'd',
        snap.trail
          .map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${(p.y + 12 * p.s).toFixed(1)}`)
          .join(''),
      );

      setView((v) => (v === snap.view ? v : snap.view));
      const pct = Math.floor(snap.percent);
      const key = `${snap.label}:${pct}`;
      if (key !== shown) {
        shown = key;
        setStatus({
          label: snap.label,
          percent: pct,
          km: snap.detail ?? (snap.kmToGo > 0 ? `${formatKm(snap.kmToGo)} to go` : 'next leg soon'),
        });
      }

      // keep the tracker pinned above the craft
      const tip = tipRef.current;
      if (tip && craft && tip.dataset.open === 'true') {
        const host = tip.offsetParent as HTMLElement | null;
        const box = craft.getBoundingClientRect();
        const hostBox = host?.getBoundingClientRect() ?? { left: 0, top: 0 };
        tip.style.transform = `translate(${(box.left + box.width / 2 - hostBox.left).toFixed(1)}px, ${(box.top - hostBox.top - 10).toFixed(1)}px) translate(-50%, -100%)`;
      }

      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [reduced, tipRef, trip]);

  // the tracker itself lives in HTML (see TripTracker); fill it in here
  useEffect(() => {
    const tip = tipRef.current;
    if (!tip) return;
    tip.dataset.open = String(open);
    tip.querySelector<HTMLElement>('[data-label]')!.textContent = status.label;
    tip.querySelector<HTMLElement>('[data-percent]')!.textContent = `${status.percent}%`;
    tip.querySelector<HTMLElement>('[data-km]')!.textContent = status.km;
    tip.querySelector<HTMLElement>('[data-bar]')!.style.width = `${status.percent}%`;
  }, [open, status, tipRef]);

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setPinned((p) => !p);
    } else if (e.key === 'Escape') {
      setPinned(false);
    }
  };

  return (
    <g>
      <path
        ref={trailRef}
        fill="none"
        stroke="var(--fg)"
        strokeWidth={1.6}
        strokeDasharray={DOTS.medium}
        strokeLinecap="round"
        opacity={0.55}
      />
      <g className="craft-bob">
        <g ref={craftRef} className="craft">
          {view === 'rear' ? <RacerRear /> : <RacerFront />}
        </g>
      </g>
      <circle
        ref={hitRef}
        className="journey-hit"
        data-focused={focused}
        role="button"
        tabIndex={0}
        aria-label={`Trip tracker: ${status.label}, ${status.percent}% of this leg`}
        aria-pressed={pinned}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'mouse') return;
          window.clearTimeout(lingerRef.current);
          setHovered(true);
        }}
        onPointerLeave={() => {
          // the craft drifts out from under a still cursor, so let the readout linger
          window.clearTimeout(lingerRef.current);
          lingerRef.current = window.setTimeout(() => setHovered(false), 1500);
        }}
        onClick={() => setPinned((p) => !p)}
        onFocus={() => setFocused(true)}
        onBlur={() => {
          setFocused(false);
          setPinned(false);
        }}
        onKeyDown={onKey}
      />
    </g>
  );
}
