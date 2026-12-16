import { Earth } from '../components/SpaceScene/Earth';
import { PlanetArt } from '../components/SpaceScene/Planets';
import { StillContext } from '../components/SpaceScene/Spin';
import { PLANETS_BY_ID } from '../components/SpaceScene/planetData';
import { DOTS, rng } from '../components/SpaceScene/stipple';
import type { BodyId } from './flight/model';

/*
 * Every body the flight and the landing skies can show, drawable at any position and size.
 * Planets reuse the scene's own drawings, held still; the Moon and Enceladus are drawn here.
 */

const LINE = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
} as const;
const f = (n: number) => n.toFixed(2);

/** The Moon, drawn about (0, 0) with radius 50: maria, craters, a dotted terminator. */
export function MoonArt() {
  const rand = rng(5);
  const maria = [
    'M-24,-22 C-12,-30 4,-26 8,-16 C12,-6 2,0 -8,-2 C-18,-4 -30,-12 -24,-22 Z',
    'M10,-8 C18,-14 30,-8 28,2 C26,10 16,12 10,6 C6,2 6,-4 10,-8 Z',
    'M-18,8 C-8,4 2,10 0,18 C-2,26 -14,28 -20,22 C-26,16 -24,10 -18,8 Z',
  ];
  return (
    <g>
      <defs>
        <clipPath id="body-moon-clip">
          <circle r={49.4} />
        </clipPath>
      </defs>
      <circle r={50} fill="var(--bg)" />
      <circle r={50} fill="var(--tint-mercury)" fillOpacity={0.28} />
      <g clipPath="url(#body-moon-clip)">
        {maria.map((d, i) => (
          <path
            key={i}
            d={d}
            {...LINE}
            fill="var(--line)"
            fillOpacity={0.12}
            strokeWidth={0.9}
            strokeDasharray={DOTS.dense}
          />
        ))}
        {Array.from({ length: 14 }, (_, i) => {
          const a = rand() * Math.PI * 2;
          const d = Math.sqrt(rand()) * 42;
          const cr = 1.5 + rand() * 4.5;
          return (
            <circle
              key={i}
              cx={f(Math.cos(a) * d)}
              cy={f(Math.sin(a) * d)}
              r={f(cr)}
              {...LINE}
              strokeWidth={0.9}
            />
          );
        })}
        {/* Tycho and its rays */}
        <circle cx={-6} cy={34} r={2.4} {...LINE} strokeWidth={1} />
        {Array.from({ length: 10 }, (_, i) => {
          const a = (i / 10) * Math.PI * 2;
          return (
            <path
              key={i}
              d={`M${f(-6 + Math.cos(a) * 3.4)},${f(34 + Math.sin(a) * 3.4)} l${f(Math.cos(a) * 14)},${f(Math.sin(a) * 14)}`}
              {...LINE}
              strokeWidth={0.8}
              strokeDasharray="0.1 2.2"
            />
          );
        })}
        {Array.from({ length: 7 }, (_, k) => (
          <circle
            key={k}
            cx={(k + 1) * 4.2}
            cy={(k + 1) * 1.4}
            r={50}
            {...LINE}
            strokeWidth={1.2}
            strokeDasharray={k < 3 ? DOTS.dense : DOTS.medium}
            opacity={0.75 - k * 0.08}
          />
        ))}
      </g>
      <circle r={50} {...LINE} strokeWidth={1.4} />
    </g>
  );
}

/**
 * Enceladus, about (0, 0) with radius 50: bright ice, old craters in the north, and the
 * south polar "tiger stripes" venting plumes (Cassini). The south pole is drawn at the top,
 * where the craft comes down.
 */
export function EnceladusArt() {
  const rand = rng(23);
  const stripes = [-15, -6, 3, 12];
  return (
    <g>
      <defs>
        <clipPath id="body-enc-clip">
          <circle r={49.4} />
        </clipPath>
      </defs>
      {/* plumes from the stripes, fanning out above the limb */}
      {stripes.map((x, i) =>
        [-0.5, -0.2, 0.15, 0.45].map((s, j) => (
          <path
            key={`${i}-${j}`}
            d={`M${x},-40 q${f(s * 10)},-22 ${f(s * 26)},-46`}
            {...LINE}
            strokeWidth={1}
            strokeDasharray="0.1 3.4"
            opacity={0.55 - j * 0.06}
          />
        )),
      )}
      <circle r={50} fill="var(--bg)" />
      <circle r={50} fill="var(--tint-uranus, #bfe3e8)" fillOpacity={0.14} />
      <g clipPath="url(#body-enc-clip)">
        {stripes.map((x, i) => (
          <path
            key={i}
            d={`M${x - 12},${-30 + i * 2} C${x - 4},${-36 + i * 2} ${x + 6},${-33 + i * 2} ${x + 13},${-38 + i * 2}`}
            {...LINE}
            strokeWidth={1.3}
          />
        ))}
        {/* ridged plains around the pole */}
        {Array.from({ length: 6 }, (_, i) => (
          <path
            key={i}
            d={`M-40,${-14 + i * 4} C-20,${-20 + i * 4} 20,${-16 + i * 4} 40,${-22 + i * 4}`}
            {...LINE}
            strokeWidth={0.8}
            strokeDasharray={DOTS.dense}
            opacity={0.5}
          />
        ))}
        {Array.from({ length: 12 }, (_, i) => {
          const a = Math.PI * (0.15 + rand() * 0.7);
          const d = 16 + rand() * 28;
          const cr = 1.2 + rand() * 3.2;
          return (
            <circle
              key={i}
              cx={f(Math.cos(a) * d)}
              cy={f(Math.sin(a) * d)}
              r={f(cr)}
              {...LINE}
              strokeWidth={0.8}
            />
          );
        })}
        {Array.from({ length: 6 }, (_, k) => (
          <circle
            key={k}
            cx={-(k + 1) * 4}
            cy={(k + 1) * 2.4}
            r={50}
            {...LINE}
            strokeWidth={1.2}
            strokeDasharray={DOTS.medium}
            opacity={0.6 - k * 0.08}
          />
        ))}
      </g>
      <circle r={50} {...LINE} strokeWidth={1.4} />
    </g>
  );
}

/** Each body's drawing and where it sits in its own coordinates. */
export function bodyNative(id: BodyId) {
  if (id === 'moon' || id === 'enceladus') return { x: 0, y: 0, r: 50 };
  return PLANETS_BY_ID[id];
}

/** A body's drawing in its own coordinates (wrap in a transform to place it). */
export function BodyDrawing({ id }: { id: BodyId }) {
  if (id === 'moon') return <MoonArt />;
  if (id === 'enceladus') return <EnceladusArt />;
  return (
    <StillContext.Provider value>
      {id === 'earth' ? <Earth /> : <PlanetArt id={id} />}
    </StillContext.Provider>
  );
}

/** The transform that puts a body at (x, y) with radius r. */
export function placeBody(id: BodyId, x: number, y: number, r: number) {
  const n = bodyNative(id);
  const k = r / n.r;
  return `translate(${f(x - n.x * k)} ${f(y - n.y * k)}) scale(${k.toFixed(5)})`;
}

export function BodyAt({ id, x, y, r }: { id: BodyId; x: number; y: number; r: number }) {
  return (
    <g className="body-art" transform={placeBody(id, x, y, r)}>
      <BodyDrawing id={id} />
    </g>
  );
}
