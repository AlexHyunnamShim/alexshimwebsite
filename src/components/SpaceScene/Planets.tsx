import type { KeyboardEvent, ReactNode } from 'react';
import { useDestination } from '../../state/destination';
import { Earth } from './Earth';
import { PLANETS_BY_ID, type Planet } from './planetData';
import { DOTS } from './stipple';

const LINE = { stroke: 'var(--line)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** A planet disc with the scene's crescent stipple shading; `children` draws surface detail. */
function Body({ p, children }: { p: Planet; children?: ReactNode }) {
  const { x, y, r } = p;
  const clip = `clip-${p.id}`;
  const n = Math.max(3, Math.min(8, Math.round(r / 3.5)));
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <circle cx={x} cy={y} r={r - 0.6} />
        </clipPath>
      </defs>
      <circle cx={x} cy={y} r={r} fill="var(--bg)" />
      <g clipPath={`url(#${clip})`} fill="none" {...LINE}>
        {children}
        {Array.from({ length: n }, (_, k) => (
          <circle
            key={k}
            cx={x - (k + 1) * r * 0.09}
            cy={y - (k + 1) * r * 0.065}
            r={r}
            strokeWidth={1.2}
            strokeDasharray={k < n / 2 ? DOTS.dense : DOTS.medium}
            opacity={0.85 - (k * 0.6) / n}
          />
        ))}
      </g>
      <circle cx={x} cy={y} r={r} fill="none" {...LINE} strokeWidth={1.3} />
    </g>
  );
}

const { mercury, venus, mars, jupiter, saturn, uranus, neptune, earth } = PLANETS_BY_ID;

function Mercury() {
  const { x, y } = mercury;
  return (
    <Body p={mercury}>
      <circle cx={x - 3} cy={y - 2} r={2} strokeWidth={0.9} />
      <circle cx={x + 3} cy={y + 3} r={1.4} strokeWidth={0.9} />
      <circle cx={x - 1} cy={y + 5} r={0.9} strokeWidth={0.8} />
    </Body>
  );
}

function Venus() {
  const { x, y } = venus;
  return (
    <Body p={venus}>
      <g strokeWidth={0.9} opacity={0.8}>
        <path d={`M${x - 14},${y - 5} q7,-5 14,-1 t13,1`} />
        <path d={`M${x - 15},${y + 3} q8,-4 15,0 t12,-1`} />
        <path d={`M${x - 9},${y + 9} q6,-3 12,0`} />
      </g>
    </Body>
  );
}

function Mars() {
  const { x, y, r } = mars;
  return (
    <Body p={mars}>
      <path d={`M${x - 7},${y - r + 3.5} q7,-3.5 14,0`} strokeWidth={1.1} />
      <path d={`M${x - 12},${y + 1} q8,-3 18,2`} strokeWidth={1.2} strokeDasharray={DOTS.dense} />
      <circle cx={x - 5} cy={y + 7} r={2} strokeWidth={0.9} />
      <circle cx={x + 6} cy={y - 6} r={1.4} strokeWidth={0.9} />
    </Body>
  );
}

function Jupiter() {
  const { x, y, r } = jupiter;
  const bands = [-22, -14, -6, 2, 10, 18, 25];
  return (
    <Body p={jupiter}>
      {bands.map((dy, i) => {
        const w = Math.sqrt(r * r - dy * dy);
        return (
          <path
            key={dy}
            d={`M${x - w},${y + dy} Q${x},${y + dy + (i % 2 ? 2 : -2)} ${x + w},${y + dy}`}
            strokeWidth={i % 2 ? 1 : 1.2}
            strokeDasharray={i % 2 ? undefined : DOTS.dense}
            opacity={0.8}
          />
        );
      })}
      <ellipse cx={x + 9} cy={y + 13} rx={6.5} ry={3.8} fill="var(--bg)" strokeWidth={1.1} />
      <ellipse
        cx={x + 9}
        cy={y + 13}
        rx={3.5}
        ry={1.8}
        strokeWidth={1}
        strokeDasharray={DOTS.dense}
      />
    </Body>
  );
}

function Saturn() {
  const { x, y, r } = saturn;
  const rings = [
    { rx: r * 1.55, dash: undefined, w: 1.1 },
    { rx: r * 1.8, dash: DOTS.dense, w: 1.4 },
    { rx: r * 2.05, dash: DOTS.medium, w: 1.3 },
    { rx: r * 2.25, dash: undefined, w: 1.1 },
  ];
  const ring = (key: string) =>
    rings.map((g) => (
      <ellipse
        key={`${key}-${g.rx}`}
        cx={x}
        cy={y}
        rx={g.rx}
        ry={g.rx * 0.24}
        fill="none"
        {...LINE}
        strokeWidth={g.w}
        strokeDasharray={g.dash}
      />
    ));
  return (
    <g transform={`rotate(-14 ${x} ${y})`}>
      <defs>
        <clipPath id="saturn-front">
          <rect x={x - r * 2.4} y={y} width={r * 4.8} height={r * 1.2} />
        </clipPath>
      </defs>
      {ring('back')}
      <Body p={saturn}>
        <path d={`M${x - r},${y - 6} Q${x},${y - 4} ${x + r},${y - 6}`} strokeWidth={1} />
        <path
          d={`M${x - r},${y + 5} Q${x},${y + 7} ${x + r},${y + 5}`}
          strokeWidth={1}
          strokeDasharray={DOTS.dense}
        />
      </Body>
      <g clipPath="url(#saturn-front)">{ring('front')}</g>
    </g>
  );
}

function Uranus() {
  const { x, y, r } = uranus;
  // its rings stand almost upright, since the planet rolls on its side
  const ring = (clip?: string) => (
    <ellipse
      cx={x}
      cy={y}
      rx={r * 0.38}
      ry={r * 2.1}
      fill="none"
      {...LINE}
      strokeWidth={1}
      clipPath={clip}
    />
  );
  return (
    <g transform={`rotate(8 ${x} ${y})`}>
      <defs>
        <clipPath id="uranus-front">
          <rect x={x - r * 2} y={y - r * 2.4} width={r * 2} height={r * 4.8} />
        </clipPath>
      </defs>
      {ring()}
      <Body p={uranus}>
        <path
          d={`M${x - 3},${y - r} L${x - 3},${y + r}`}
          strokeWidth={1}
          strokeDasharray={DOTS.medium}
          opacity={0.7}
        />
      </Body>
      {ring('url(#uranus-front)')}
    </g>
  );
}

function Neptune() {
  const { x, y } = neptune;
  return (
    <Body p={neptune}>
      <path
        d={`M${x - 12},${y - 4} Q${x},${y - 2} ${x + 12},${y - 4}`}
        strokeWidth={1.1}
        strokeDasharray={DOTS.dense}
      />
      <path d={`M${x - 12},${y + 5} Q${x},${y + 7} ${x + 12},${y + 5}`} strokeWidth={1} />
      <ellipse cx={x - 3} cy={y + 1} rx={3.2} ry={1.8} strokeWidth={0.9} />
    </Body>
  );
}

const DRAWINGS: { p: Planet; art: ReactNode; ring: number }[] = [
  { p: earth, art: <Earth />, ring: 0 },
  { p: mercury, art: <Mercury />, ring: 8 },
  { p: venus, art: <Venus />, ring: 8 },
  { p: mars, art: <Mars />, ring: 8 },
  { p: jupiter, art: <Jupiter />, ring: 9 },
  { p: saturn, art: <Saturn />, ring: 30 },
  { p: uranus, art: <Uranus />, ring: 16 },
  { p: neptune, art: <Neptune />, ring: 8 },
];

/** A planet you can click, tap or press Enter on to send the craft there. */
function PlanetButton({ p, ring, children }: { p: Planet; ring: number; children: ReactNode }) {
  const { dest, setDest } = useDestination();
  const selected = dest === p.id;
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setDest(p.id);
    }
  };
  const labelY = p.y - p.r - (p.id === 'earth' ? 26 : ring + 6);
  return (
    <g
      className="planet-btn"
      data-selected={selected}
      role="button"
      tabIndex={0}
      aria-label={`Fly to ${p.name}`}
      aria-pressed={selected}
      onClick={() => setDest(p.id)}
      onKeyDown={onKey}
    >
      {children}
      {ring > 0 && <circle className="planet-reticle" cx={p.x} cy={p.y} r={p.r + ring} />}
      <circle className="planet-hit" cx={p.x} cy={p.y} r={p.r + Math.max(ring, 10)} />
      <text className="planet-label" x={p.x} y={labelY} textAnchor="middle">
        {p.name}
      </text>
    </g>
  );
}

/** Earth and the other planets of the solar system, each one a possible destination. */
export function Planets() {
  return (
    <g>
      {DRAWINGS.map(({ p, art, ring }) => (
        <PlanetButton key={p.id} p={p} ring={ring}>
          {art}
        </PlanetButton>
      ))}
    </g>
  );
}
