import { type ReactNode, useLayoutEffect, useRef } from 'react';
import type { PlanetId } from './planetData';
import { registerSpinner } from './spinEngine';

/**
 * A planet's turning surface. "slide" draws the surface twice, one turn apart, and slides
 * both across the disc (the disc's clip hides what is round the back); "rotate" turns it
 * about the centre.
 */
export function Spin({
  id,
  cx,
  cy,
  r,
  mode = 'slide',
  children,
}: {
  id: PlanetId;
  cx: number;
  cy: number;
  r: number;
  mode?: 'slide' | 'rotate';
  children: ReactNode;
}) {
  const a = useRef<SVGGElement>(null);
  const b = useRef<SVGGElement>(null);
  useLayoutEffect(() => {
    const nodes = [a.current, b.current].filter((n): n is SVGGElement => !!n);
    return registerSpinner(id, { mode, cx, cy, r }, nodes);
  }, [id, mode, cx, cy, r]);
  return (
    <g className="planet-surface">
      <g ref={a}>{children}</g>
      {mode === 'slide' && (
        <g ref={b} transform={`translate(${-2 * r} 0)`}>
          {children}
        </g>
      )}
    </g>
  );
}
