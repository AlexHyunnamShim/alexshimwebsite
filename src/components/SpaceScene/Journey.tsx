import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { NsxFront, NsxRear } from './NsxCraft';
import { DOTS } from './stipple';
import { LEG_MS, PHASE_LABEL, pose, tripAt, type TripState } from './tripMath';

/** With reduced motion the craft stays parked mid-trip. */
const PARKED_MS = LEG_MS * 0.55;
const TRAIL_SPAN = 0.22;

interface Status {
  phase: TripState['phase'];
  percent: number;
  kmToGo: number;
}

function trailPath(t: number, phase: TripState['phase']) {
  // the trail stretches back toward where this leg began
  const from = phase === 'inbound' ? Math.min(1, t + TRAIL_SPAN) : Math.max(0, t - TRAIL_SPAN);
  const steps = 18;
  let d = '';
  for (let i = 0; i <= steps; i++) {
    const p = pose(from + ((t - from) * i) / steps);
    d += `${i ? 'L' : 'M'}${p.x.toFixed(1)},${(p.y + 12 * p.scale).toFixed(1)}`;
  }
  return d;
}

/**
 * The craft's round trip, plus a hover / focus / tap tracker that shows how far along it is.
 * Animation writes straight to the DOM each frame; React only re-renders when the shown
 * numbers change.
 */
export function Journey({ tipRef }: { tipRef: React.RefObject<HTMLDivElement | null> }) {
  const reduced = useReducedMotion();
  const craftRef = useRef<SVGGElement>(null);
  const hitRef = useRef<SVGCircleElement>(null);
  const trailRef = useRef<SVGPathElement>(null);
  const elapsedRef = useRef(0);
  const lingerRef = useRef<number | undefined>(undefined);
  const [view, setView] = useState<'rear' | 'front'>('rear');
  const [status, setStatus] = useState<Status>({ phase: 'outbound', percent: 0, kmToGo: 384_400 });
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [pinned, setPinned] = useState(false);
  const open = hovered || focused || pinned;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    if (reduced) elapsedRef.current = PARKED_MS;
    // dev only: ?trip=<seconds> jumps the trip ahead, for checking each phase
    if (import.meta.env.DEV && !reduced && elapsedRef.current === 0) {
      elapsedRef.current = Number(new URLSearchParams(location.search).get('trip') ?? 0) * 1000;
    }
    let shown = '';

    const frame = (now: number) => {
      // clamp so a hidden tab resumes where it left off instead of jumping
      if (!reduced) elapsedRef.current += Math.min(now - last, 100);
      last = now;

      const trip = tripAt(elapsedRef.current);
      const p = pose(trip.t);
      craftRef.current?.setAttribute(
        'transform',
        `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${p.angle.toFixed(2)}) scale(${p.scale.toFixed(4)})`,
      );
      craftRef.current?.setAttribute('opacity', trip.opacity.toFixed(3));
      hitRef.current?.setAttribute('cx', p.x.toFixed(1));
      hitRef.current?.setAttribute('cy', (p.y - 10 * p.scale).toFixed(1));
      hitRef.current?.setAttribute('r', Math.max(26, 66 * p.scale).toFixed(1));
      trailRef.current?.setAttribute('d', trailPath(trip.t, trip.phase));
      trailRef.current?.setAttribute(
        'opacity',
        trip.phase === 'outbound' || trip.phase === 'inbound' ? '0.55' : '0',
      );

      setView((v) => (v === trip.view ? v : trip.view));
      const pct = Math.floor(trip.percent);
      const key = `${trip.phase}:${pct}`;
      if (key !== shown) {
        shown = key;
        setStatus({ phase: trip.phase, percent: pct, kmToGo: Math.round(trip.kmToGo / 100) * 100 });
      }

      // keep the tracker pinned above the craft
      const tip = tipRef.current;
      const craft = craftRef.current;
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
  }, [reduced, tipRef]);

  // the tracker itself lives in HTML (see TripTracker); share state through data attributes
  useEffect(() => {
    const tip = tipRef.current;
    if (!tip) return;
    tip.dataset.open = String(open);
    tip.dataset.phase = status.phase;
    tip.querySelector<HTMLElement>('[data-label]')!.textContent = PHASE_LABEL[status.phase];
    tip.querySelector<HTMLElement>('[data-percent]')!.textContent = `${status.percent}%`;
    tip.querySelector<HTMLElement>('[data-km]')!.textContent =
      status.kmToGo > 0 ? `${status.kmToGo.toLocaleString('en-US')} km to go` : 'next leg soon';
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

  const label = `Trip tracker: ${PHASE_LABEL[status.phase]}, ${status.percent}% of this leg`;

  return (
    <g>
      <path
        ref={trailRef}
        fill="none"
        stroke="var(--fg)"
        strokeWidth={1.6}
        strokeDasharray={DOTS.medium}
        strokeLinecap="round"
      />
      <g className="craft-bob">
        <g ref={craftRef}>{view === 'rear' ? <NsxRear /> : <NsxFront />}</g>
      </g>
      <circle
        ref={hitRef}
        className="journey-hit"
        data-focused={focused}
        role="button"
        tabIndex={0}
        aria-label={label}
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
