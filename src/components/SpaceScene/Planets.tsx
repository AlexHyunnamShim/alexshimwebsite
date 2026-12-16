import { type KeyboardEvent, type PointerEvent, type ReactNode, useRef, useState } from 'react';
import { useDestination } from '../../state/destination';
import { Earth } from './Earth';
import { Spin, StillContext } from './Spin';
import { useLanding } from '../../landing/LandingProvider';
import { SECTION_FOR_PLANET, WORLDS } from '../../landing/worlds';
import { dragPlanet, grabPlanet, releasePlanet, takeSwallowedClick } from './spinEngine';
import { PLANETS_BY_ID, type Planet, type PlanetId, planetsFor } from './planetData';
import { useSceneLayout } from './sceneLayout';
import { DOTS, type Pt, jitter, rng, smoothPath } from './stipple';

/*
 * Each planet is drawn in the scene's dotted line-art, with a faint hand-tint of its real
 * color underneath and the features that make it recognizable: Mercury's craters, Venus's
 * sideways-Y clouds, Mars's ice cap and canyon, Jupiter's belts, red spot and moons,
 * Saturn's broad rings, Uranus's sideways rings, and Neptune's dark spot.
 */

const LINE = { stroke: 'var(--line)', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;
const f1 = (n: number) => n.toFixed(1);

function ellipsePath(cx: number, cy: number, rx: number, ry: number) {
  return `M${f1(cx - rx)},${f1(cy)} a${f1(rx)},${f1(ry)} 0 1,0 ${f1(2 * rx)},0 a${f1(rx)},${f1(ry)} 0 1,0 ${f1(-2 * rx)},0 Z`;
}

/**
 * Disc, tint, clipped surface detail, crescent stipple shading, outline. `children` stay put
 * (bands and poles look the same as a planet turns); `surface` turns with the planet.
 */
function Body({
  p,
  tint,
  tintOpacity = 0.32,
  spin = 'slide',
  surface,
  children,
}: {
  p: Planet;
  tint: string;
  tintOpacity?: number;
  spin?: 'slide' | 'rotate';
  surface?: ReactNode;
  children?: ReactNode;
}) {
  const { x, y, r } = p;
  const clip = `clip-${p.id}`;
  const n = Math.max(4, Math.min(10, Math.round(r / 4)));
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <circle cx={x} cy={y} r={r - 0.6} />
        </clipPath>
      </defs>
      <circle cx={x} cy={y} r={r} fill="var(--bg)" />
      <circle cx={x} cy={y} r={r} fill={tint} fillOpacity={tintOpacity} />
      <g clipPath={`url(#${clip})`} fill="none" {...LINE}>
        {children}
        {surface && (
          <Spin id={p.id} cx={x} cy={y} r={r} mode={spin}>
            {surface}
          </Spin>
        )}
        {Array.from({ length: n }, (_, k) => (
          <circle
            key={k}
            cx={x - (k + 1) * r * 0.075}
            cy={y - (k + 1) * r * 0.055}
            r={r}
            strokeWidth={1.25}
            strokeDasharray={k < n / 2 ? DOTS.dense : DOTS.medium}
            opacity={0.85 - (k * 0.6) / n}
          />
        ))}
      </g>
      <circle cx={x} cy={y} r={r} fill="none" {...LINE} strokeWidth={1.4} />
    </g>
  );
}

const { mercury, venus, mars, jupiter, saturn, uranus, neptune, earth } = PLANETS_BY_ID;

/** Small craters scattered over a disc: a ring each, its rim shaded on the side away from the Sun. */
function pocks(p: Planet, n: number, seed: number, min: number, max: number) {
  const rand = rng(seed);
  return Array.from({ length: n }, () => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * p.r * 0.92;
    return [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, min + rand() * (max - min)] as const;
  });
}
function Pocks({
  list,
  o = 0.75,
}: {
  list: readonly (readonly [number, number, number])[];
  o?: number;
}) {
  return (
    <g opacity={o}>
      {list.map(([cx, cy, cr], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r={cr} strokeWidth={0.7} />
          <path
            d={`M${f1(cx - cr)},${f1(cy)} A${f1(cr)},${f1(cr)} 0 0,0 ${f1(cx + cr)},${f1(cy)}`}
            strokeWidth={0.8}
            strokeDasharray={DOTS.dense}
          />
        </g>
      ))}
    </g>
  );
}

/** Fine latitude-following grain, so a disc reads as a surface and not a flat fill. */
function Grain({ p, rows, seed, o = 0.35 }: { p: Planet; rows: number; seed: number; o?: number }) {
  const rand = rng(seed);
  return (
    <g opacity={o}>
      {Array.from({ length: rows }, (_, i) => {
        const v = -1 + (2 * (i + 0.5)) / rows;
        const yy = p.y + v * p.r;
        const half = Math.sqrt(1 - v * v) * p.r;
        return (
          <path
            key={i}
            d={`M${f1(p.x - half)},${f1(yy)} Q${f1(p.x)},${f1(yy + (rand() - 0.3) * 2)} ${f1(p.x + half)},${f1(yy)}`}
            strokeWidth={0.6}
            strokeDasharray={`0.1 ${f1(2.2 + rand() * 2)}`}
          />
        );
      })}
    </g>
  );
}

const MERCURY_POCKS = pocks(mercury, 26, 77, 0.4, 1.1);
const MARS_POCKS = pocks(mars, 18, 51, 0.5, 1.2);

/* ---------- Mercury: small, grey, battered by craters ---------- */

const MERCURY_CRATERS = (() => {
  const rand = rng(31);
  return Array.from({ length: 11 }, () => {
    const a = rand() * Math.PI * 2;
    const d = Math.sqrt(rand()) * mercury.r * 0.78;
    return [mercury.x + Math.cos(a) * d, mercury.y + Math.sin(a) * d, 0.9 + rand() * 2.6];
  });
})();

function Mercury() {
  const { x, y } = mercury;
  const ray = [x + 3, y - 5];
  return (
    <Body
      p={mercury}
      tint="var(--tint-mercury)"
      tintOpacity={0.3}
      surface={
        <>
          {MERCURY_CRATERS.map(([cx, cy, cr], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={cr} strokeWidth={0.9} />
              <path
                d={`M${f1(cx - cr * 0.7)},${f1(cy + cr * 0.1)} Q${f1(cx)},${f1(cy + cr * 0.9)} ${f1(cx + cr * 0.7)},${f1(cy + cr * 0.1)}`}
                strokeWidth={0.9}
                strokeDasharray={DOTS.dense}
              />
            </g>
          ))}
          <Pocks list={MERCURY_POCKS} />
          {/* the Caloris basin: rings within rings, near the terminator */}
          <circle cx={x - 7} cy={y + 4} r={6.5} strokeWidth={0.8} strokeDasharray={DOTS.medium} />
          <circle cx={x - 7} cy={y + 4} r={4.2} strokeWidth={0.7} strokeDasharray={DOTS.dense} />
          {/* a lobate scarp, like Enterprise Rupes: a long cliff with its shadow on one side */}
          <path d={`M${x + 2},${y + 13} q5,-6 4,-12 q-1,-5 3,-9`} strokeWidth={1.1} />
          <path
            d={`M${x + 3.4},${y + 13} q5,-6 4,-12 q-1,-5 3,-9`}
            strokeWidth={1}
            strokeDasharray={DOTS.dense}
            opacity={0.7}
          />
          {/* a young rayed crater */}
          <circle cx={ray[0]} cy={ray[1]} r={1.8} strokeWidth={1} />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2 + 0.3;
            const len = 5 + (i % 3) * 2.5;
            return (
              <path
                key={i}
                d={`M${f1(ray[0] + Math.cos(a) * 2.6)},${f1(ray[1] + Math.sin(a) * 2.6)} l${f1(Math.cos(a) * len)},${f1(Math.sin(a) * len)}`}
                strokeWidth={0.9}
                strokeDasharray="0.1 2"
              />
            );
          })}
        </>
      }
    />
  );
}

/* ---------- Venus: pale yellow, wrapped in sideways-Y cloud bands ---------- */

function Venus() {
  const { x, y } = venus;
  const streaks = [
    'M-20,-8 C-8,-12 4,-6 19,-2',
    'M-22,0 C-8,-3 6,1 21,2',
    'M-20,8 C-6,6 6,9 19,6',
    'M-15,-15 C-4,-15 8,-10 15,-12',
    'M-13,15 C-2,13 8,16 13,14',
    'M-8,-19 C-1,-19 5,-17 9,-18',
    'M-21,-4 C-9,-7 5,-2 21,-5',
    'M-21,4 C-7,2 7,6 21,4',
    'M-18,12 C-6,10 6,13 17,10',
    'M-17,-12 C-5,-14 7,-8 17,-9',
  ];
  return (
    <Body
      p={venus}
      tint="var(--tint-venus)"
      tintOpacity={0.34}
      surface={streaks.map((d, i) => (
        <path
          key={i}
          d={d}
          transform={`translate(${x} ${y})`}
          strokeWidth={i >= 6 ? 0.7 : i % 2 ? 1 : 1.3}
          strokeDasharray={i >= 6 ? DOTS.sparse : i % 2 ? undefined : DOTS.dense}
          opacity={i >= 6 ? 0.6 : 0.85}
        />
      ))}
    >
      {/* the cold polar collars, cloudier and brighter */}
      <path
        d={`M${x - 14},${y - 17} Q${x},${y - 24} ${x + 14},${y - 17}`}
        strokeWidth={1}
        strokeDasharray={DOTS.medium}
      />
      <path
        d={`M${x - 14},${y + 17} Q${x},${y + 24} ${x + 14},${y + 17}`}
        strokeWidth={1}
        strokeDasharray={DOTS.medium}
      />
      <Grain p={venus} rows={9} seed={5} o={0.3} />
    </Body>
  );
}

/* ---------- Mars: rust red, ice cap, dark plains, a giant canyon and volcano, two moons ---------- */

function marsBlob(points: Pt[], seed: number) {
  const pts: Pt[] = points.map(([px, py]) => [mars.x + px, mars.y + py]);
  return smoothPath(jitter(pts, 1.4, rng(seed)), true);
}
const MARS_DARK = [
  marsBlob(
    [
      [-4, -6],
      [6, -10],
      [13, -3],
      [9, 6],
      [2, 4],
      [-2, 11],
      [-8, 4],
    ],
    1,
  ),
  marsBlob(
    [
      [-22, 5],
      [-13, 3],
      [-9, 12],
      [-17, 18],
    ],
    2,
  ),
];

function Mars() {
  const { x, y, r } = mars;
  return (
    <g>
      <Body
        p={mars}
        tint="var(--tint-mars)"
        tintOpacity={0.42}
        surface={
          <>
            {MARS_DARK.map((d, i) => (
              <path
                key={i}
                d={d}
                fill="url(#land-dots)"
                fillOpacity={0.8}
                strokeWidth={0.8}
                opacity={0.9}
              />
            ))}
            {/* Valles Marineris and Olympus Mons */}
            <path
              d={`M${x - 20},${y + 2} l5,-2 l4,1.5 l5,-2.5 l5,1 l4,-1.5 l4,1`}
              strokeWidth={1.3}
            />
            <circle cx={x - 15} cy={y - 9} r={3.4} strokeWidth={1} />
            <circle cx={x - 15} cy={y - 9} r={1.5} strokeWidth={0.9} />
            {/* the three Tharsis volcanoes in a row */}
            {[
              [-20, -2],
              [-17, 1.5],
              [-14, 5],
            ].map(([dx, dy]) => (
              <circle key={dx} cx={x + dx} cy={y + dy - 6} r={1.4} strokeWidth={0.8} />
            ))}
            {/* Hellas, the great southern impact basin, pale with dust */}
            <ellipse
              cx={x + 10}
              cy={y + 14}
              rx={5.5}
              ry={4}
              fill="var(--fg)"
              fillOpacity={0.12}
              strokeWidth={0.9}
              strokeDasharray={DOTS.dense}
            />
            <Pocks list={MARS_POCKS} o={0.6} />
          </>
        }
      >
        {/* north polar ice cap */}
        <path
          d={`M${x - 11},${y - r + 6} Q${x},${y - r - 2} ${x + 11},${y - r + 6} Q${x},${y - r + 10} ${x - 11},${y - r + 6} Z`}
          fill="var(--fg)"
          fillOpacity={0.8}
          strokeWidth={1}
        />
        {/* the smaller south polar cap */}
        <path
          d={`M${x - 6},${y + r - 3} Q${x},${y + r + 1} ${x + 6},${y + r - 3}`}
          fill="var(--fg)"
          fillOpacity={0.5}
          strokeWidth={0.9}
        />
        <Grain p={mars} rows={11} seed={8} o={0.28} />
      </Body>
      {/* Phobos and Deimos */}
      <ellipse
        cx={x + r + 12}
        cy={y - 14}
        rx={3.4}
        ry={2.4}
        transform={`rotate(-30 ${x + r + 12} ${y - 14})`}
        fill="var(--bg)"
        {...LINE}
        strokeWidth={1}
      />
      <circle cx={x - r - 15} cy={y + 18} r={1.8} fill="var(--bg)" {...LINE} strokeWidth={1} />
    </g>
  );
}

/* ---------- Jupiter: cream zones, brown belts, the Great Red Spot, four big moons ---------- */

function Jupiter() {
  const { x, y, r } = jupiter;
  const belts: [number, number][] = [
    [-0.66, -0.54],
    [-0.36, -0.14],
    [0.1, 0.32],
    [0.48, 0.58],
    [0.7, 0.78],
  ];
  const wavePts = (yy: number, amp: number, phase: number) =>
    Array.from({ length: 13 }, (_, i) => {
      const px = x - r - 2 + ((2 * r + 4) * i) / 12;
      return `${f1(px)},${f1(yy + (i ? Math.sin(i * 1.3 + phase) * amp : 0))}`;
    });
  const wave = (yy: number, amp: number, phase: number) => `M${wavePts(yy, amp, phase).join(' L')}`;
  const spot = { cx: x + r * 0.3, cy: y + r * 0.27 };
  const bands = belts.map(([a, b], i) => {
    const top = y + a * r;
    const bottom = y + b * r;
    const amp = 1.2 + (i % 2);
    const d = `M${[...wavePts(top, amp, i), ...wavePts(bottom, amp, i + 2).reverse()].join(' L')} Z`;
    return (
      <g key={i}>
        <path d={d} fill="var(--tint-jupiter-belt)" fillOpacity={0.45} stroke="none" />
        <path d={d} fill="url(#land-dots)" fillOpacity={0.45} stroke="none" />
        <path d={wave(top, amp, i)} strokeWidth={0.9} opacity={0.85} />
        <path d={wave(bottom, amp, i + 2)} strokeWidth={0.9} opacity={0.85} />
      </g>
    );
  });
  const turning = (
    <>
      {/* festoons trailing from the north equatorial belt */}
      {[-30, -12, 8, 26].map((dx) => (
        <path
          key={dx}
          d={`M${x + dx},${f1(y - 0.14 * r)} q3,6 8,5`}
          strokeWidth={0.9}
          opacity={0.8}
        />
      ))}
      {/* white ovals in the southern belts, and a brown barge in the north */}
      {[
        [-0.5, 0.52, 3.2, 1.8],
        [-0.15, 0.53, 2.6, 1.5],
        [0.55, 0.62, 2.4, 1.4],
        [-0.62, 0.73, 2, 1.2],
      ].map(([u, v, rx, ry], i) => (
        <ellipse
          key={i}
          cx={x + u * r}
          cy={y + v * r}
          rx={rx}
          ry={ry}
          fill="var(--fg)"
          fillOpacity={0.35}
          strokeWidth={0.8}
        />
      ))}
      <ellipse
        cx={x - 0.3 * r}
        cy={y - 0.25 * r}
        rx={4}
        ry={1.4}
        fill="var(--tint-jupiter-belt)"
        fillOpacity={0.8}
        strokeWidth={0.8}
      />
      {/* turbulent wake behind the Red Spot */}
      <path
        d={`M${f1(x + r * 0.3 - 18)},${f1(y + r * 0.27 - 2)} q-6,-3 -12,1 q-5,3 -10,0`}
        strokeWidth={0.8}
        strokeDasharray={DOTS.dense}
      />
      {/* the Great Red Spot, sitting in its hollow */}
      <ellipse cx={spot.cx} cy={spot.cy} rx={15} ry={9.5} fill="var(--bg)" stroke="none" />
      <ellipse
        cx={spot.cx}
        cy={spot.cy}
        rx={15}
        ry={9.5}
        fill="var(--tint-jupiter)"
        fillOpacity={0.3}
        strokeWidth={0.9}
      />
      <ellipse
        cx={spot.cx}
        cy={spot.cy}
        rx={11}
        ry={6.6}
        fill="var(--tint-spot)"
        fillOpacity={0.6}
        strokeWidth={1.3}
      />
      <path
        d={`M${spot.cx - 6},${spot.cy} a6,3.4 0 1,1 6,3.4 a3,1.8 0 1,1 -2,-3`}
        strokeWidth={0.9}
        strokeDasharray={DOTS.dense}
      />
      {/* white ovals in the south */}
      {[-24, -10, 6].map((dx) => (
        <ellipse
          key={dx}
          cx={x + dx}
          cy={y + 0.52 * r}
          rx={3.4}
          ry={1.9}
          fill="var(--fg)"
          fillOpacity={0.5}
          strokeWidth={0.8}
        />
      ))}
    </>
  );
  return (
    <g>
      <Body p={jupiter} tint="var(--tint-jupiter)" tintOpacity={0.3} surface={turning}>
        {bands}
        <Grain p={jupiter} rows={22} seed={4} o={0.3} />
      </Body>
      {/* Io, Europa, Ganymede and Callisto, lined up along the orbital plane */}
      {[
        { dx: -r - 40, dy: -5, mr: 3, tint: 'var(--tint-venus)' },
        { dx: -r - 20, dy: -2.5, mr: 2.4, tint: 'var(--fg)' },
        { dx: r + 18, dy: 2.5, mr: 3.6, tint: 'var(--tint-mercury)' },
        { dx: r + 40, dy: 5, mr: 3.2, tint: 'var(--tint-mercury)' },
      ].map((m) => (
        <g key={m.dx}>
          <circle cx={x + m.dx} cy={y + m.dy} r={m.mr} fill="var(--bg)" />
          <circle
            cx={x + m.dx}
            cy={y + m.dy}
            r={m.mr}
            fill={m.tint}
            fillOpacity={0.35}
            {...LINE}
            strokeWidth={1}
          />
        </g>
      ))}
    </g>
  );
}

/* ---------- Saturn: golden bands, broad rings with the Cassini division, and Titan ---------- */

function Saturn() {
  const { x, y, r } = saturn;
  const k = 0.27;
  const annulus = (a: number, b: number) =>
    `${ellipsePath(x, y, b * r, b * r * k)} ${ellipsePath(x, y, a * r, a * r * k)}`;
  const rings = (key: string) => (
    <g key={key}>
      {/* C ring (faint), B ring (bright, dense), Cassini division, A ring */}
      <path
        d={annulus(1.25, 1.5)}
        fill="var(--tint-saturn)"
        fillOpacity={0.12}
        fillRule="evenodd"
        stroke="none"
      />
      <path
        d={annulus(1.52, 1.95)}
        fill="var(--tint-saturn)"
        fillOpacity={0.38}
        fillRule="evenodd"
        stroke="none"
      />
      <path
        d={annulus(2.03, 2.32)}
        fill="var(--tint-saturn)"
        fillOpacity={0.24}
        fillRule="evenodd"
        stroke="none"
      />
      {[
        { m: 1.25, w: 0.8, dash: DOTS.medium },
        { m: 1.4, w: 1, dash: DOTS.sparse },
        { m: 1.52, w: 1.1 },
        { m: 1.64, w: 1.4, dash: DOTS.dense },
        { m: 1.78, w: 1.4, dash: DOTS.dense },
        { m: 1.95, w: 1.2 },
        { m: 2.03, w: 1.1 },
        { m: 2.17, w: 1.3, dash: DOTS.medium },
        { m: 2.24, w: 0.7 },
        { m: 2.32, w: 1.2 },
      ].map((g) => (
        <ellipse
          key={g.m}
          cx={x}
          cy={y}
          rx={g.m * r}
          ry={g.m * r * k}
          fill="none"
          {...LINE}
          strokeWidth={g.w}
          strokeDasharray={g.dash}
        />
      ))}
    </g>
  );
  return (
    <g>
      <g transform={`rotate(-16 ${x} ${y})`}>
        <defs>
          <clipPath id="saturn-front">
            <rect x={x - r * 2.5} y={y} width={r * 5} height={r * 1.4} />
          </clipPath>
        </defs>
        {rings('back')}
        <Body
          p={saturn}
          tint="var(--tint-saturn)"
          tintOpacity={0.34}
          surface={
            <>
              {/* a bright northern storm and a few eddies, so you can see it turn */}
              <ellipse
                cx={x - 9}
                cy={y - 15}
                rx={4.2}
                ry={2.2}
                fill="var(--fg)"
                fillOpacity={0.45}
                strokeWidth={0.9}
              />
              <path
                d={`M${x - 3},${y - 15} q5,-1.6 10,0`}
                strokeWidth={0.9}
                strokeDasharray={DOTS.dense}
              />
              <path d={`M${x + 12},${y - 6} q3,-1.2 6,0`} strokeWidth={0.9} opacity={0.8} />
              <path d={`M${x - 14},${y + 8} q4,-1.4 8,0`} strokeWidth={0.8} opacity={0.7} />
              <path d={`M${x + 4},${y + 19} q4,1.2 8,0`} strokeWidth={0.8} opacity={0.7} />
              <path d={`M${x - 22},${y + 2} q3,1.2 6,0`} strokeWidth={0.9} opacity={0.8} />
            </>
          }
        >
          <path d={`M${x - r},${y - 10} Q${x},${y - 7} ${x + r},${y - 10}`} strokeWidth={1} />
          {/* the hexagon around the north pole */}
          <path
            d={`M${x - 7},${y - r + 5} l4,-3 h7 l4,3 l-4,3 h-7 Z`}
            strokeWidth={0.9}
            strokeDasharray={DOTS.dense}
          />
          <Grain p={saturn} rows={14} seed={12} o={0.3} />
          <path
            d={`M${x - r},${y - 3} Q${x},${y} ${x + r},${y - 3}`}
            strokeWidth={1.2}
            strokeDasharray={DOTS.dense}
          />
          <path
            d={`M${x - r},${y + 12} Q${x},${y + 15} ${x + r},${y + 12}`}
            strokeWidth={1}
            opacity={0.7}
          />
          {/* the north-pole hexagon */}
          <path
            d={`M${x - 7},${y - r + 7} l3.5,-2.6 h7 l3.5,2.6 l-3.5,2.6 h-7 Z`}
            strokeWidth={0.9}
            strokeDasharray={DOTS.dense}
          />
          {/* the rings' shadow across the globe */}
          <path
            d={`M${x - r},${y + 5} Q${x},${y + 13} ${x + r},${y + 5} L${x + r},${y + 8} Q${x},${y + 16} ${x - r},${y + 8} Z`}
            fill="var(--bg)"
            fillOpacity={0.6}
            stroke="none"
          />
        </Body>
        <g clipPath="url(#saturn-front)">{rings('front')}</g>
      </g>
      {/* Titan */}
      <circle cx={x + r * 2.55} cy={y - r * 1.05} r={3.6} fill="var(--bg)" />
      <circle
        cx={x + r * 2.55}
        cy={y - r * 1.05}
        r={3.6}
        fill="var(--tint-venus)"
        fillOpacity={0.4}
        {...LINE}
        strokeWidth={1}
      />
    </g>
  );
}

/* ---------- Uranus: pale cyan, featureless, rolling on its side inside thin rings ---------- */

function Uranus() {
  const { x, y, r } = uranus;
  const rings = [
    { m: 1.55, w: 0.8 },
    { m: 1.66, w: 0.8 },
    { m: 1.85, w: 1.4 },
  ];
  const ring = (key: string) =>
    rings.map((g) => (
      <ellipse
        key={`${key}-${g.m}`}
        cx={x}
        cy={y}
        rx={g.m * r}
        ry={g.m * r * 0.55}
        fill="none"
        {...LINE}
        strokeWidth={g.w}
      />
    ));
  return (
    <g transform={`rotate(-74 ${x} ${y})`}>
      <defs>
        <clipPath id="uranus-front">
          <rect x={x - r * 2} y={y} width={r * 4} height={r * 1.2} />
        </clipPath>
      </defs>
      {ring('back')}
      <Body
        p={uranus}
        tint="var(--tint-uranus)"
        tintOpacity={0.4}
        spin="rotate"
        surface={
          <>
            {/* the sunlit pole faces us: faint bands circle it, with a few bright clouds */}
            <circle
              cx={x + 3}
              cy={y - 2}
              r={r * 0.32}
              fill="var(--fg)"
              fillOpacity={0.18}
              strokeWidth={0.9}
              strokeDasharray={DOTS.dense}
            />
            <circle
              cx={x + 3}
              cy={y - 2}
              r={r * 0.62}
              strokeWidth={0.9}
              strokeDasharray={DOTS.medium}
              opacity={0.7}
            />
            <path d={`M${x + 9},${y - 12} q4,2 6,6`} stroke="var(--fg)" strokeWidth={1.3} />
            <path
              d={`M${x - 14},${y + 6} q2,5 7,7`}
              stroke="var(--fg)"
              strokeWidth={1.1}
              opacity={0.8}
            />
          </>
        }
      />
      <g clipPath="url(#uranus-front)">{ring('front')}</g>
    </g>
  );
}

/* ---------- Neptune: deep blue, a great dark spot with bright companion clouds, Triton ---------- */

function Neptune() {
  const { x, y, r } = neptune;
  return (
    <g>
      <Body
        p={neptune}
        tint="var(--tint-neptune)"
        tintOpacity={0.5}
        surface={
          <>
            <ellipse
              cx={x - 5}
              cy={y + 5}
              rx={6.5}
              ry={3.8}
              fill="#0b1030"
              fillOpacity={0.55}
              strokeWidth={1}
            />
            <path d={`M${x - 12},${y + 11} q5,2.5 11,0`} stroke="var(--fg)" strokeWidth={1.6} />
            <path d={`M${x + 6},${y + 13} q3,1 6,-1`} stroke="var(--fg)" strokeWidth={1.4} />
            <path
              d={`M${x - 6},${y - 15} q6,-2 12,1`}
              stroke="var(--fg)"
              strokeWidth={1.2}
              opacity={0.8}
            />
          </>
        }
      >
        {[-12, -4, 14].map((dy, i) => (
          <path
            key={dy}
            d={`M${x - r},${y + dy} Q${x},${y + dy + 2} ${x + r},${y + dy}`}
            strokeWidth={1.1}
            strokeDasharray={i === 1 ? undefined : DOTS.dense}
            opacity={0.8}
          />
        ))}
        <Grain p={neptune} rows={9} seed={3} o={0.3} />
      </Body>
      <circle cx={x - r - 13} cy={y - 10} r={2.8} fill="var(--bg)" {...LINE} strokeWidth={1} />
    </g>
  );
}

const DRAWINGS: { p: Planet; art: ReactNode; ring: number }[] = [
  { p: earth, art: <Earth />, ring: 0 },
  { p: mercury, art: <Mercury />, ring: 8 },
  { p: venus, art: <Venus />, ring: 8 },
  { p: mars, art: <Mars />, ring: 10 },
  { p: jupiter, art: <Jupiter />, ring: 10 },
  { p: saturn, art: <Saturn />, ring: 46 },
  { p: uranus, art: <Uranus />, ring: 22 },
  { p: neptune, art: <Neptune />, ring: 8 },
];

/** A planet you can click, tap or press Enter on to send the craft there. */
function PlanetButton({ p, ring, children }: { p: Planet; ring: number; children: ReactNode }) {
  const { dest, setDest } = useDestination();
  const landing = useLanding();
  const section = SECTION_FOR_PLANET[p.id];
  const go = () => {
    if (section) return landing.visit(section);
    setDest(p.id);
  };
  const selected = dest === p.id;
  // where the planet sits in this layout; its drawing is moved and scaled there
  const at = planetsFor(useSceneLayout())[p.id];
  const moved = at.k !== 1 || at.x !== p.x || at.y !== p.y;
  const place = moved
    ? `translate(${(at.x - p.x * at.k).toFixed(1)} ${(at.y - p.y * at.k).toFixed(1)}) scale(${at.k})`
    : undefined;
  const artRef = useRef<SVGGElement>(null);
  const [dragging, setDragging] = useState(false);
  // press and drag sideways to spin the planet faster; a plain click still picks it
  const onPointerDown = (e: PointerEvent<SVGGElement>) => {
    if (e.button !== 0) return;
    grabPlanet(p.id, e.nativeEvent, artRef.current);
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<SVGGElement>) => {
    if (dragPlanet(e.nativeEvent) && !dragging) setDragging(true);
  };
  const onPointerEnd = (e: PointerEvent<SVGGElement>) => {
    releasePlanet(e.nativeEvent);
    setDragging(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      go();
    }
  };
  const labelY =
    at.y - at.r - (p.id === 'earth' || p.id === 'saturn' ? 26 * at.k : ring * at.k + 6);
  return (
    <g
      className="planet-btn"
      data-selected={selected}
      data-dragging={dragging || undefined}
      role="button"
      tabIndex={0}
      data-planet={p.id}
      aria-label={section ? `${p.name} · ${WORLDS[section].title}, land here` : `Fly to ${p.name}`}
      aria-pressed={selected}
      onClick={() => {
        if (!takeSwallowedClick(p.id)) go();
      }}
      onKeyDown={onKey}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      <g ref={artRef} transform={place}>
        {children}
        {ring > 0 && <circle className="planet-reticle" cx={p.x} cy={p.y} r={p.r + ring} />}
      </g>
      <circle
        className="planet-hit"
        cx={at.x}
        cy={at.y}
        r={at.r + Math.max(ring * at.k, moved ? 16 : 12)}
      />
      <text className="planet-label" x={at.x} y={labelY} textAnchor="middle">
        {section ? `${p.name} · ${WORLDS[section].title}` : p.name}
      </text>
    </g>
  );
}

/** A planet's drawing, held still, for showing it again elsewhere (a landing's sky). */
export function PlanetArt({ id }: { id: PlanetId }) {
  return (
    <StillContext.Provider value>{DRAWINGS.find((d) => d.p.id === id)!.art}</StillContext.Provider>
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
