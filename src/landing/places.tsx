import type { ReactNode } from 'react';
import { PLANETS_BY_ID } from '../components/SpaceScene/planetData';
import { DOTS, type Pt, rng, smoothPath } from '../components/SpaceScene/stipple';
import { BodyAt } from './bodies';
import { HAND_SKY, type SkyItem } from './sky';
import type { WorldKind } from './worlds';

/*
 * The places you land on, drawn in the scene's dotted line art at the pixel size of their box.
 * Each is layered back to front (sky, far, middle, near) and lit the way its reference is:
 *
 *   toronto    the skyline from Centre Island at night, moonlight on the lake
 *   gale       Mount Sharp from the crater floor after sunset (Curiosity, PIA16768, PIA17936)
 *   venera     flat slabs of layered rock under a low yellow overcast (Venera 13, 1982)
 *   enceladus  the south polar terrain under Saturn, its rings edge-on, plumes rising (Cassini)
 *   mercury    cratered plains cut by a lobate scarp under a low, huge Sun (MESSENGER)
 *
 * Light follows one rule everywhere: lit faces are sparse dots, shadow is dense dots.
 */

export interface Stage {
  w: number;
  h: number;
  /** horizon */
  hy: number;
  /** where the object that carries the section stands (its foot), and its size unit */
  ox: number;
  oy: number;
  os: number;
  /** where the object's cable meets the section's panel, if it has one */
  cable?: Pt;
}

const f = (n: number) => n.toFixed(1);
const LINE = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  fill: 'none',
} as const;

/* ---------- drawing helpers ---------- */

function inside(poly: Pt[], x: number, y: number) {
  let hit = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Dots scattered on a jittered grid inside a polygon, as one path of zero-length strokes. */
function dotsIn(poly: Pt[], step: number, seed: number, keep = 1) {
  const rand = rng(seed);
  const xs = poly.map((p) => p[0]);
  const ys = poly.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  let d = '';
  let n = 0;
  for (let y = y0 + step / 2; y < y1 && n < 6000; y += step)
    for (let x = x0 + step / 2; x < x1 && n < 6000; x += step) {
      const px = x + (rand() - 0.5) * step * 0.9;
      const py = y + (rand() - 0.5) * step * 0.9;
      if (rand() < keep && inside(poly, px, py)) {
        d += `M${f(px)},${f(py)}h0`;
        n++;
      }
    }
  return d;
}

const path = (pts: Pt[], close = false) =>
  pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f(x)},${f(y)}`).join('') + (close ? 'Z' : '');

function Dots({
  d,
  w = 1.2,
  o = 0.8,
  c = 'var(--line)',
}: {
  d: string;
  w?: number;
  o?: number;
  c?: string;
}) {
  return <path d={d} stroke={c} strokeWidth={w} strokeLinecap="round" fill="none" opacity={o} />;
}

/** A ground profile: points across the width around height y. */
function profile(w: number, y: number, amp: number, seed: number, step = 28): Pt[] {
  const rand = rng(seed);
  const pts: Pt[] = [];
  let v = 0;
  for (let x = -20; x <= w + 40; x += step) {
    v = v * 0.6 + (rand() - 0.5) * amp;
    pts.push([x, y + v]);
  }
  return pts;
}
const below = (pts: Pt[], h: number): Pt[] => [
  ...pts,
  [pts[pts.length - 1][0], h + 4],
  [pts[0][0], h + 4],
];

/* ---------- sky ---------- */

function Stars({ w, hy, seed, n }: { w: number; hy: number; seed: number; n?: number }) {
  const rand = rng(seed);
  const count = n ?? Math.round((w * hy) / 3200);
  let small = '';
  let big = '';
  for (let i = 0; i < count; i++) {
    const x = rand() * w;
    const y = Math.pow(rand(), 1.2) * (hy - 6);
    if (rand() < 0.12) big += `M${f(x)},${f(y)}h0`;
    else small += `M${f(x)},${f(y)}h0`;
  }
  return (
    <g className="pano__stars">
      <Dots d={small} w={1.1} o={0.55} c="var(--fg)" />
      <Dots d={big} w={2.2} o={0.9} c="var(--fg)" />
    </g>
  );
}

export function Sun({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      {Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * Math.PI * 2;
        const r2 = r * (1.3 + (i % 4) * 0.16);
        return (
          <path
            key={i}
            d={`M${f(x + Math.cos(a) * r * 1.08)},${f(y + Math.sin(a) * r * 1.08)} L${f(x + Math.cos(a) * r2)},${f(y + Math.sin(a) * r2)}`}
            {...LINE}
            stroke="var(--glow)"
            strokeWidth={1.2}
            strokeDasharray={DOTS.dense}
            opacity={0.7}
          />
        );
      })}
      <circle cx={x} cy={y} r={r} fill="var(--bg)" />
      <circle cx={x} cy={y} r={r} fill="var(--glow)" fillOpacity={0.2} />
      {[0.84, 0.66, 0.46, 0.26].map((k) => (
        <circle
          key={k}
          cx={x}
          cy={y}
          r={r * k}
          {...LINE}
          stroke="var(--glow)"
          strokeDasharray={DOTS.medium}
          opacity={0.6}
        />
      ))}
      <circle cx={x} cy={y} r={r} {...LINE} stroke="var(--glow)" strokeWidth={1.4} />
    </g>
  );
}

const NAMES: Record<SkyItem['id'], string> = {
  moon: 'The Moon',
  sun: 'The Sun',
  ...Object.fromEntries(Object.values(PLANETS_BY_ID).map((p) => [p.id, p.name])),
} as Record<SkyItem['id'], string>;

function SkyBody({ item, w, hy }: { item: SkyItem; w: number; hy: number }) {
  const side = Math.min(w, hy);
  const x = item.u * w;
  const y = item.v * hy;
  const r = item.size * side;
  if (item.id === 'sun') return <Sun x={x} y={y} r={r} />;
  if (r >= 10) return <BodyAt id={item.id} x={x} y={y} r={r} />;
  // a point of light, named
  const flip = item.u > 0.6;
  return (
    <g className="pano__body" data-id={item.id}>
      <circle cx={x} cy={y} r={Math.max(1.6, r)} fill="var(--fg)" />
      <circle
        cx={x}
        cy={y}
        r={Math.max(1.6, r) + 4}
        {...LINE}
        stroke="var(--fg)"
        strokeWidth={1}
        strokeDasharray={DOTS.dense}
        opacity={0.5}
      />
      <text
        className="pano__label"
        x={flip ? x - 10 : x + 10}
        y={y + 3.5}
        textAnchor={flip ? 'end' : 'start'}
      >
        {NAMES[item.id]}
      </text>
    </g>
  );
}

/* ---------- Earth: Toronto from Centre Island, at night ---------- */

function Toronto(st: Stage) {
  const { w, h, hy } = st;
  const rand = rng(11);
  const H = hy * 0.6;
  const tx = w * 0.4;
  const unit = Math.min(w, hy * 1.6);
  // downtown: towers bunched east of the CN Tower, lower condos along the waterfront
  const blocks: { x: number; bw: number; bh: number }[] = [];
  for (let x = tx + unit * 0.03; x < tx + unit * 0.36;) {
    const bw = unit * (0.014 + rand() * 0.022);
    const peak = 1 - Math.abs((x - (tx + unit * 0.16)) / (unit * 0.22));
    blocks.push({ x, bw, bh: H * (0.12 + Math.max(0, peak) * (0.36 + rand() * 0.22)) });
    x += bw + unit * 0.002;
  }
  for (let x = tx - unit * 0.26; x < tx - unit * 0.07;) {
    const bw = unit * (0.016 + rand() * 0.02);
    blocks.push({ x, bw, bh: H * (0.06 + rand() * 0.1) });
    x += bw + unit * 0.003;
  }
  const lit = blocks
    .map(({ x, bw, bh }, i) =>
      dotsIn(
        [
          [x + 2, hy - bh + 4],
          [x + bw - 2, hy - bh + 4],
          [x + bw - 2, hy - 3],
          [x + 2, hy - 3],
        ],
        Math.max(3.2, bw / 4),
        100 + i,
        0.28,
      ),
    )
    .join('');
  const dome = `M${f(tx - unit * 0.115)},${f(hy)} Q${f(tx - unit * 0.075)},${f(hy - H * 0.13)} ${f(tx - unit * 0.035)},${f(hy)}`;
  // the tower: tapering legs, the main pod, the SkyPod, the antenna
  const pod = hy - H * 0.62;
  const shaft = `M${f(tx - unit * 0.012)},${f(hy)} L${f(tx - unit * 0.004)},${f(pod)} M${f(tx + unit * 0.012)},${f(hy)} L${f(tx + unit * 0.004)},${f(pod)} M${f(tx - unit * 0.003)},${f(pod - H * 0.04)} L${f(tx - unit * 0.002)},${f(hy - H * 0.82)} M${f(tx + unit * 0.003)},${f(pod - H * 0.04)} L${f(tx + unit * 0.002)},${f(hy - H * 0.82)} M${f(tx)},${f(hy - H * 0.86)} L${f(tx)},${f(hy - H)}`;
  // the lake: ripples spreading toward us, the city's lights and the Moon smeared down the water
  const ripples: string[] = [];
  for (let i = 1; i < 16; i++) {
    const y = hy + (h - hy) * Math.pow(i / 16, 1.7);
    ripples.push(smoothPath(profile(w, y, 2 + i * 0.4, 40 + i, 34 + i * 6)));
  }
  let streaks = '';
  for (const b of blocks)
    if (b.bh > H * 0.16)
      for (let y = hy + 4; y < hy + b.bh * 0.7; y += 4 + rand() * 6)
        if (rand() < 0.6) streaks += `M${f(b.x + b.bw * rand())},${f(y)}h${f(1 + rand() * 4)}`;
  const moon = HAND_SKY.toronto[0];
  let glitter = '';
  for (let y = hy + 6; y < h; y += 5 + (y - hy) * 0.04) {
    const spread = 6 + (y - hy) * 0.25;
    for (let k = 0; k < 3; k++)
      glitter += `M${f(moon.u * w + (rand() - 0.5) * spread)},${f(y)}h${f(2 + rand() * 6)}`;
  }
  // willows framing the view, strands hanging into the water
  const willow = (x0: number, dir: 1 | -1, seed: number) => {
    const r = rng(seed);
    const top = hy - hy * 0.42;
    const strands: string[] = [];
    for (let i = 0; i < 110; i++) {
      const x = x0 + dir * r() * unit * 0.16;
      const y = top + r() * hy * 0.18;
      const len = hy * (0.12 + r() * 0.3);
      strands.push(
        `M${f(x)},${f(y)} q${f(dir * 6)},${f(len * 0.5)} ${f(dir * (2 + r() * 6))},${f(len)}`,
      );
    }
    return (
      <g>
        <path
          d={`M${f(x0)},${f(hy + 8)} C${f(x0 + dir * 8)},${f(hy - 40)} ${f(x0 + dir * 4)},${f(top + 40)} ${f(x0 + dir * 20)},${f(top + 10)}`}
          {...LINE}
          strokeWidth={2}
        />
        {strands.map((d, i) => (
          <path
            key={i}
            d={d}
            {...LINE}
            strokeWidth={1}
            strokeDasharray={DOTS.dense}
            opacity={0.75}
          />
        ))}
      </g>
    );
  };
  const shore: Pt[] = [
    [-10, hy + 2],
    [w * 0.2, hy + 2],
  ];
  // the island's own shore in front of us, rising a little toward the plaque
  const edgeY = st.oy - st.os * 0.12;
  const islandEdge = profile(w, edgeY, (h - hy) * 0.03, 27, 40).map(([x, y]): Pt => [
    x,
    y + Math.abs(x - st.ox) * 0.04,
  ]);
  let grass = '';
  const rg = rng(31);
  for (const [x, y] of islandEdge)
    for (let k = 0; k < 9; k++) {
      const gx = x + rg() * 40;
      grass += `M${f(gx)},${f(y + 1)}l${f((rg() - 0.5) * 3)},${f(-3 - rg() * 6)}`;
    }
  return {
    sky: <Stars w={w} hy={hy} seed={3} />,
    far: (
      <g>
        {blocks.map(({ x, bw, bh }, i) => (
          <rect
            {...LINE}
            key={i}
            x={f(x)}
            y={f(hy - bh)}
            width={f(bw)}
            height={f(bh)}
            fill="var(--bg)"

            strokeWidth={1}
          />
        ))}
        <Dots d={lit} w={1.6} o={0.85} c="var(--glow)" />
        <path {...LINE} d={dome} fill="var(--bg)" strokeWidth={1.2} />
        <path d={shaft} {...LINE} strokeWidth={1.4} />
        <rect
          {...LINE}
          x={f(tx - unit * 0.016)}
          y={f(pod - H * 0.04)}
          width={f(unit * 0.032)}
          height={f(H * 0.05)}
          rx={4}
          fill="var(--bg)"

          strokeWidth={1.3}
        />
        <rect
          {...LINE}
          x={f(tx - unit * 0.007)}
          y={f(hy - H * 0.86)}
          width={f(unit * 0.014)}
          height={f(H * 0.03)}
          rx={2}
          fill="var(--bg)"

          strokeWidth={1.1}
        />
        <circle cx={tx} cy={hy - H} r={2} fill="var(--glow)" />
        <path d={`M-10,${f(hy)} L${w + 10},${f(hy)}`} {...LINE} strokeWidth={1.1} opacity={0.8} />
      </g>
    ),
    mid: (
      <g>
        {ripples.map((d, i) => (
          <path
            key={i}
            d={d}
            {...LINE}
            strokeWidth={1}
            strokeDasharray={i < 6 ? DOTS.medium : DOTS.dense}
            opacity={0.35 + i * 0.035}
          />
        ))}
        <Dots d={streaks} w={1.2} o={0.55} c="var(--glow)" />
        <Dots d={glitter} w={1.3} o={0.7} c="var(--fg)" />
        {/* the island shore and its clubhouse */}
        <path d={path(shore)} {...LINE} strokeWidth={1.2} />
        <path
          {...LINE}
          d={`M${f(w * 0.05)},${f(hy + 2)} v${f(-hy * 0.05)} l${f(w * 0.03)},${f(-hy * 0.035)} l${f(w * 0.03)},${f(hy * 0.035)} v${f(hy * 0.05)}`}
          fill="var(--bg)"

          strokeWidth={1.1}
        />
      </g>
    ),
    near: (
      <g>
        {/* the island's own shore in front of us, where the plaque stands, grass along its edge */}
        <path d={path(below(islandEdge, h), true)} fill="var(--bg)" />
        <path d={smoothPath(islandEdge)} {...LINE} strokeWidth={1.3} />
        <Dots d={grass} w={1.1} o={0.7} />
        <Dots d={dotsIn(below(islandEdge, h), 9, 15, 0.5)} w={1.1} o={0.4} />
        {willow(-4, 1, 21)}
        {willow(w + 4, -1, 22)}
      </g>
    ),
    object: <Plaque st={st} />,
  };
}

/** An Ontario heritage plaque on its post: About lives on it. */
function Plaque({ st }: { st: Stage }) {
  const { ox, oy, os } = st;
  const pw = os * 0.9;
  const ph = os * 0.7;
  const top = oy - os * 1.5;
  const d = `M${f(ox - pw / 2)},${f(top + ph)} V${f(top + ph * 0.25)} Q${f(ox - pw / 2)},${f(top)} ${f(ox - pw * 0.2)},${f(top)} Q${f(ox)},${f(top - ph * 0.12)} ${f(ox + pw * 0.2)},${f(top)} Q${f(ox + pw / 2)},${f(top)} ${f(ox + pw / 2)},${f(top + ph * 0.25)} V${f(top + ph)} Z`;
  return (
    <g className="place__object">
      <path
        d={`M${f(ox - os * 0.05)},${f(oy)} V${f(top + ph)} M${f(ox + os * 0.05)},${f(oy)} V${f(top + ph)}`}
        {...LINE}
        strokeWidth={1.4}
      />
      <path {...LINE} d={d} fill="var(--bg)" strokeWidth={1.5} />
      <path
        d={d}
        {...LINE}
        strokeWidth={1}
        strokeDasharray={DOTS.dense}
        transform={`translate(${f(ox)} ${f(top + ph / 2)}) scale(0.84) translate(${f(-ox)} ${f(-top - ph / 2)})`}
        opacity={0.7}
      />
      {/* the crown on top */}
      <circle cx={ox} cy={top + ph * 0.2} r={os * 0.06} {...LINE} strokeWidth={1.1} />
      {Array.from({ length: 4 }, (_, i) => (
        <path
          key={i}
          d={`M${f(ox - pw * 0.28)},${f(top + ph * (0.42 + i * 0.13))} h${f(pw * 0.56)}`}
          {...LINE}
          strokeWidth={1}
          strokeDasharray={DOTS.medium}
          opacity={0.6}
        />
      ))}
    </g>
  );
}

/* ---------- Mars: Gale crater after sunset, Mount Sharp ahead ---------- */

function Gale(st: Stage) {
  const { w, h, hy } = st;
  // the crater's far rim, low on the horizon
  const rim = profile(w, hy - hy * 0.03, hy * 0.035, 7, 40);
  // Mount Sharp: a broad dome, its lower slopes banded with layers
  const mx = w * 0.62;
  const mw = Math.min(w * 0.55, hy * 1.8);
  const mh = hy * 0.34;
  const ridge: Pt[] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    const x = mx - mw / 2 + t * mw;
    const bump = Math.sin(t * Math.PI) ** 1.3 + 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 51);
    ridge.push([x, hy - mh * bump]);
  }
  const strata: string[] = [];
  for (let k = 1; k < 9; k++) {
    const lift = mh * (0.06 + k * 0.045);
    const pts = ridge
      .filter(([, y]) => hy - y > lift * 1.05)
      .map(([x, y]): Pt => [x, Math.max(y + 3, hy - lift + Math.sin(x / 37 + k) * 2)]);
    if (pts.length > 2) strata.push(smoothPath(pts));
  }
  // light from the west, just set: the eastern (right) slopes sit in shadow
  const shade: Pt[] = [...ridge.slice(20), [mx + mw / 2, hy], [mx, hy]];
  // buttes and mesas at the mountain's foot
  const buttes = [0.3, 0.42, 0.78, 0.86].map((u, i) => {
    const x = w * u;
    const bw = hy * (0.05 + (i % 2) * 0.04);
    const bh = hy * (0.03 + (i % 3) * 0.015);
    return `M${f(x - bw)},${f(hy)} L${f(x - bw * 0.6)},${f(hy - bh)} L${f(x + bw * 0.5)},${f(hy - bh)} L${f(x + bw)},${f(hy)}`;
  });
  // the dark dune field (Bagnold dunes) as a band of crescents
  const dunes: string[] = [];
  const rd = rng(17);
  const dy = hy + (h - hy) * 0.12;
  for (let i = 0; i < 22; i++) {
    const x = rd() * w;
    const y = dy + rd() * (h - hy) * 0.1;
    const s = 10 + rd() * 22 * (1 + (y - hy) / (h - hy));
    dunes.push(
      `M${f(x - s)},${f(y)} Q${f(x)},${f(y - s * 0.35)} ${f(x + s)},${f(y)} Q${f(x)},${f(y - s * 0.12)} ${f(x - s)},${f(y)}`,
    );
  }
  const duneBand: Pt[] = [
    [-10, dy - 6],
    [w + 10, dy - 4],
    [w + 10, dy + (h - hy) * 0.14],
    [-10, dy + (h - hy) * 0.13],
  ];
  // the crater floor: gravel, flat layered slabs, the rover's tracks
  const floor: Pt[] = [
    [-10, hy],
    [w + 10, hy],
    [w + 10, h],
    [-10, h],
  ];
  const pebbles = dotsIn(floor, Math.max(10, w / 70), 33, 0.5);
  const slabs: string[] = [];
  const rs = rng(5);
  for (let i = 0; i < 9; i++) {
    const y = hy + (h - hy) * (0.3 + rs() * 0.6);
    const x = rs() * w;
    const s = (12 + rs() * 30) * (0.4 + (y - hy) / (h - hy));
    slabs.push(
      `M${f(x - s)},${f(y)} L${f(x - s * 0.7)},${f(y - s * 0.28)} L${f(x + s * 0.8)},${f(y - s * 0.3)} L${f(x + s)},${f(y)} Z`,
    );
  }
  const { ox, oy } = st;
  const track = (side: number) =>
    smoothPath([
      [ox + side * st.os * 0.5, oy],
      [ox + side * st.os * 0.4 - w * 0.08, hy + (oy - hy) * 0.5],
      [w * 0.2 + side * 3, hy + 6],
    ]);
  return {
    sky: (
      <g>
        <Stars w={w} hy={hy} seed={9} />
        {/* the last of the twilight, low in the west (left) */}
        <ellipse cx={w * 0.12} cy={hy} rx={w * 0.75} ry={hy * 0.55} fill="url(#gale-dusk)" />
        <defs>
          <radialGradient id="gale-dusk">
            <stop offset="0" stopColor="var(--tint-mars)" stopOpacity={0.2} />
            <stop offset="0.55" stopColor="var(--tint-mars)" stopOpacity={0.06} />
            <stop offset="1" stopColor="var(--tint-mars)" stopOpacity={0} />
          </radialGradient>
        </defs>
      </g>
    ),
    far: (
      <g>
        <path d={path(below(rim, hy + 2), true)} fill="var(--bg)" />
        <path
          d={smoothPath(rim)}
          {...LINE}
          strokeWidth={1.1}
          strokeDasharray={DOTS.medium}
          opacity={0.7}
        />
        <path
          d={path([...ridge, [mx + mw / 2, hy + 2], [mx - mw / 2, hy + 2]], true)}
          fill="var(--bg)"
        />
        <path d={path(ridge, true)} fill="var(--tint-mars)" fillOpacity={0.1} stroke="none" />
        <path d={smoothPath(ridge)} {...LINE} strokeWidth={1.4} />
        <Dots d={dotsIn(shade, Math.max(4, mw / 90), 61, 0.7)} w={1.1} o={0.6} />
        {strata.map((d, i) => (
          <path
            key={i}
            d={d}
            {...LINE}
            strokeWidth={1}
            strokeDasharray={i % 2 ? DOTS.dense : DOTS.medium}
            opacity={0.65}
          />
        ))}
        {buttes.map((d, i) => (
          <path {...LINE} key={i} d={d} fill="var(--bg)" strokeWidth={1.2} />
        ))}
        <path d={`M-10,${f(hy)} L${w + 10},${f(hy)}`} {...LINE} strokeWidth={1} opacity={0.6} />
      </g>
    ),
    mid: (
      <g>
        <Dots d={dotsIn(duneBand, 5, 71, 0.85)} w={1.2} o={0.55} c="var(--tint-mars)" />
        {dunes.map((d, i) => (
          <path {...LINE} key={i} d={d} fill="var(--bg)" strokeWidth={1.1} />
        ))}
      </g>
    ),
    near: (
      <g>
        <Dots d={pebbles} w={1.6} o={0.55} c="var(--tint-mars)" />
        {slabs.map((d, i) => (
          <g key={i}>
            <path {...LINE} d={d} fill="var(--bg)" strokeWidth={1.2} />
          </g>
        ))}
        {[-1, 1].map((s) => (
          <path
            key={s}
            d={track(s)}
            {...LINE}
            strokeWidth={2}
            strokeDasharray="0.1 6"
            opacity={0.6}
          />
        ))}
      </g>
    ),
    object: <Rover st={st} />,
  };
}

/** Curiosity, three-quarter view: six wheels on rocker-bogies, the mast and its camera head. */
function Rover({ st }: { st: Stage }) {
  const { ox, oy, os } = st;
  const s = os / 100;
  const g = `translate(${f(ox)} ${f(oy)}) scale(${s.toFixed(4)})`;
  return (
    <g className="place__object" transform={g}>
      {/* shadow under the rover, to the east */}
      <ellipse cx={18} cy={2} rx={70} ry={7} fill="var(--fg)" fillOpacity={0.08} />
      {[-52, -8, 40].map((x, i) => (
        <g key={i}>
          <circle {...LINE} cx={x} cy={-14} r={14} fill="var(--bg)" strokeWidth={1.6} />
          <circle cx={x} cy={-14} r={9} {...LINE} strokeWidth={1} strokeDasharray={DOTS.dense} />
          <circle cx={x} cy={-14} r={2.5} fill="var(--line)" />
        </g>
      ))}
      {/* rocker-bogie */}
      <path d="M-52,-14 L-30,-40 L-8,-14 M-30,-40 L18,-46 L40,-14" {...LINE} strokeWidth={2} />
      {/* body and deck */}
      <path {...LINE} d="M-58,-46 L52,-50 L56,-70 L-54,-66 Z" fill="var(--bg)" strokeWidth={1.6} />
      <path d="M-50,-56 L48,-60" {...LINE} strokeDasharray={DOTS.dense} opacity={0.6} />
      {/* RTG at the back, with its fins */}
      <path {...LINE} d="M-54,-66 L-74,-78 L-80,-60 L-58,-50" fill="var(--bg)" strokeWidth={1.4} />
      {[-62, -68, -74].map((x) => (
        <path key={x} d={`M${x},-72 l-4,14`} {...LINE} strokeWidth={1} />
      ))}
      {/* mast and camera head */}
      <path d="M30,-68 L32,-128" {...LINE} strokeWidth={2.2} />
      <rect
        {...LINE}
        x={18}
        y={-148}
        width={30}
        height={18}
        rx={3}
        fill="var(--bg)"

        strokeWidth={1.5}
      />
      <circle cx={26} cy={-139} r={3.5} {...LINE} strokeWidth={1.2} />
      <circle cx={38} cy={-139} r={2.5} {...LINE} strokeWidth={1.2} />
      {/* the high-gain antenna, a disc on a stalk */}
      <path d="M-20,-68 L-22,-84" {...LINE} strokeWidth={1.4} />
      <ellipse {...LINE} cx={-22} cy={-88} rx={12} ry={4} fill="var(--bg)" strokeWidth={1.3} />
      {/* the arm, folded forward with its turret */}
      <path d="M52,-56 L74,-44 L70,-24" {...LINE} strokeWidth={2} />
      <circle {...LINE} cx={70} cy={-20} r={6} fill="var(--bg)" strokeWidth={1.3} />
    </g>
  );
}

/* ---------- Enceladus: the south polar terrain under Saturn ---------- */

function Enceladus(st: Stage) {
  const { w, h, hy } = st;
  // Saturn is fixed in Enceladus's sky and about 30 degrees across: it fills a good part of it
  const sr = Math.min(hy * 0.5, w * 0.28);
  const sx = w * 0.7;
  const sy = hy * 0.86;
  // from Enceladus, which orbits in the ring plane, the rings are edge-on: one thin line
  const ring = `M${f(sx - sr * 2.4)},${f(sy + sr * 0.05)} L${f(sx + sr * 2.4)},${f(sy - sr * 0.05)}`;
  // the plain, with far sharp-crested ridges
  const far = profile(w, hy, hy * 0.05, 19, 22);
  const farRidges = [0.1, 0.35, 0.7].map((u, i) => {
    const x = w * u;
    const s = hy * (0.07 + i * 0.03);
    return `M${f(x - s * 2)},${f(hy)} L${f(x - s * 0.2)},${f(hy - s)} L${f(x + s * 0.4)},${f(hy - s * 0.7)} L${f(x + s * 1.6)},${f(hy)}`;
  });
  // a tiger stripe: a trench running away to the horizon, ridged both sides, venting plumes
  const sulcus = (side: number) =>
    smoothPath([
      [w * 0.18 + side * w * 0.07, h + 10],
      [w * 0.3 + side * w * 0.035, hy + (h - hy) * 0.45],
      [w * 0.46 + side * w * 0.008, hy + 3],
    ]);
  const plumes: string[] = [];
  const rp = rng(41);
  for (let i = 0; i < 56; i++) {
    const t = rp();
    const bx = w * (0.18 + 0.28 * t);
    const by = h - (h - hy) * (0.0 + t * 1.0) + 6;
    const top = hy * (0.05 + rp() * 0.4);
    const lean = (rp() - 0.5) * w * 0.12;
    plumes.push(
      `M${f(bx)},${f(by)} Q${f(bx + lean * 0.3)},${f((by + top) / 2)} ${f(bx + lean)},${f(top)}`,
    );
  }
  // ice blocks in the foreground, lit from the upper left (the Sun is small and far)
  const blocks: { d: string; shade: Pt[] }[] = [];
  const rb = rng(13);
  for (let i = 0; i < 11; i++) {
    const y = hy + (h - hy) * (0.25 + rb() * 0.7);
    const x = rb() * w;
    const s = (8 + rb() * 26) * (0.4 + (y - hy) / (h - hy));
    const pts: Pt[] = [
      [x - s, y],
      [x - s * 0.8, y - s * 0.7],
      [x - s * 0.1, y - s],
      [x + s * 0.7, y - s * 0.6],
      [x + s, y],
    ];
    blocks.push({
      d: path(pts, true),
      shade: [
        [x - s * 0.1, y - s],
        [x + s * 0.7, y - s * 0.6],
        [x + s, y],
        [x + s * 0.05, y],
      ],
    });
  }
  const snow: Pt[] = [
    [-10, hy],
    [w + 10, hy],
    [w + 10, h],
    [-10, h],
  ];
  return {
    sky: (
      <g>
        <Stars w={w} hy={hy} seed={5} />
        {HAND_SKY.enceladus.slice(1).map((it) => (
          <SkyBody key={it.id} item={it} w={w} hy={hy} />
        ))}
        {/* the E ring, which Enceladus's plumes feed: a faint haze along the ring plane */}
        <path
          d={`M-10,${f(sy + sr * 0.15)} L${w + 10},${f(sy - sr * 0.22)}`}
          {...LINE}
          strokeWidth={6}
          strokeDasharray="0.1 7"
          opacity={0.18}
        />
        <SaturnEdgeOn x={sx} y={sy} r={sr} />
        <path d={ring} {...LINE} strokeWidth={1.8} stroke="var(--tint-jupiter)" />
      </g>
    ),
    far: (
      <g>
        <path d={path(below(far, h), true)} fill="var(--bg)" />
        {farRidges.map((d, i) => (
          <path {...LINE} key={i} d={d} fill="var(--bg)" strokeWidth={1.2} />
        ))}
        <path d={smoothPath(far)} {...LINE} strokeWidth={1.1} opacity={0.8} />
      </g>
    ),
    mid: (
      <g>
        {plumes.map((d, i) => (
          <path
            key={i}
            d={d}
            {...LINE}
            strokeWidth={1.1}
            strokeDasharray="0.1 4.5"
            opacity={0.4 + (i % 4) * 0.1}
          />
        ))}
        <Dots
          d={dotsIn(snow, Math.max(9, w / 80), 29, 0.45)}
          w={1.1}
          o={0.45}
          c="var(--tint-uranus)"
        />
        {[-1, 1].map((s) => (
          <path key={s} d={sulcus(s)} {...LINE} strokeWidth={1.5} />
        ))}
        {[-1, 1].map((s) => (
          <path
            key={`r${s}`}
            d={sulcus(s * 2.2)}
            {...LINE}
            strokeWidth={1}
            strokeDasharray={DOTS.medium}
            opacity={0.6}
          />
        ))}
      </g>
    ),
    near: (
      <g>
        {blocks.map((b, i) => (
          <g key={i}>
            <path {...LINE} d={b.d} fill="var(--bg)" strokeWidth={1.2} />
            <Dots d={dotsIn(b.shade, 3.4, 200 + i, 0.8)} w={1} o={0.55} />
          </g>
        ))}
      </g>
    ),
    object: <Lander st={st} />,
  };
}

/**
 * Saturn seen from Enceladus, which orbits in its ring plane: the rings are a thin line
 * through the planet, and they throw a dark band of shadow across its face.
 */
function SaturnEdgeOn({ x, y, r }: { x: number; y: number; r: number }) {
  const clip = 'enc-saturn-clip';
  const bands = [-0.62, -0.44, -0.3, -0.12, 0.2, 0.36, 0.52, 0.7];
  return (
    <g>
      <defs>
        <clipPath id={clip}>
          <circle cx={x} cy={y} r={r - 0.8} />
        </clipPath>
      </defs>
      <circle cx={x} cy={y} r={r} fill="var(--bg)" />
      <circle cx={x} cy={y} r={r} fill="var(--tint-jupiter)" fillOpacity={0.22} />
      <g clipPath={`url(#${clip})`}>
        {bands.map((b, i) => (
          <path
            key={i}
            d={`M${f(x - r)},${f(y + b * r)} Q${f(x)},${f(y + b * r + r * 0.06)} ${f(x + r)},${f(y + b * r)}`}
            {...LINE}
            strokeWidth={i % 2 ? 1 : 1.3}
            strokeDasharray={i % 2 ? DOTS.dense : undefined}
            opacity={0.55}
          />
        ))}
        {/* the rings' shadow, just south of the equator */}
        <rect
          x={x - r}
          y={y + r * 0.04}
          width={r * 2}
          height={r * 0.07}
          fill="var(--bg)"
          opacity={0.55}
        />
        {/* night side, away from the Sun at upper left */}
        {Array.from({ length: 8 }, (_, k) => (
          <circle
            key={k}
            cx={x - (k + 1) * r * 0.07}
            cy={y - (k + 1) * r * 0.05}
            r={r}
            {...LINE}
            strokeWidth={1.3}
            strokeDasharray={k < 4 ? DOTS.dense : DOTS.medium}
            opacity={0.8 - k * 0.08}
          />
        ))}
      </g>
      <circle cx={x} cy={y} r={r} {...LINE} strokeWidth={1.5} />
    </g>
  );
}

/** A small lander: legs, body, a dish turned toward Saturn, a solar panel. */
function Lander({ st }: { st: Stage }) {
  const { ox, oy, os } = st;
  const g = `translate(${f(ox)} ${f(oy)}) scale(${(os / 100).toFixed(4)})`;
  return (
    <g className="place__object" transform={g}>
      <ellipse cx={10} cy={2} rx={62} ry={6} fill="var(--fg)" fillOpacity={0.07} />
      <path
        d="M-44,0 L-26,-36 M44,0 L26,-36 M-14,0 L-10,-34 M14,0 L10,-34"
        {...LINE}
        strokeWidth={1.8}
      />
      {[-44, 44, -14, 14].map((x) => (
        <ellipse
          {...LINE}
          key={x}
          cx={x}
          cy={0}
          rx={7}
          ry={2.4}
          fill="var(--bg)"

          strokeWidth={1.2}
        />
      ))}
      <path {...LINE} d="M-34,-34 L34,-34 L28,-74 L-28,-74 Z" fill="var(--bg)" strokeWidth={1.6} />
      <path
        d="M-30,-48 L30,-48 M-29,-60 L29,-60"
        {...LINE}
        strokeDasharray={DOTS.dense}
        opacity={0.6}
      />
      {/* solar panel */}
      <path {...LINE} d="M-28,-66 L-88,-82 L-84,-100 L-26,-84" fill="var(--bg)" strokeWidth={1.3} />
      {[-40, -52, -64, -76].map((x) => (
        <path key={x} d={`M${x},-70 l3,-17`} {...LINE} strokeWidth={0.9} opacity={0.7} />
      ))}
      {/* dish, turned up toward Saturn */}
      <path d="M10,-74 L18,-96" {...LINE} strokeWidth={1.6} />
      <path
        {...LINE}
        d="M2,-104 Q18,-86 40,-100 Q22,-112 2,-104 Z"
        fill="var(--bg)"

        strokeWidth={1.4}
      />
      <path d="M20,-102 L30,-118" {...LINE} strokeWidth={1} />
      <circle cx={-12} cy={-42} r={2} fill="var(--glow)" />
    </g>
  );
}

/* ---------- Mercury: cratered plains, a lobate scarp, a low and enormous Sun ---------- */

function Mercury(st: Stage) {
  const { w, h, hy } = st;
  const sun = HAND_SKY.mercury[0];
  // light comes from the low Sun on the right: shadows stretch to the left
  // the scarp: a curving cliff across the middle distance, its face in shadow
  const sy0 = hy + (h - hy) * 0.22;
  const lip: Pt[] = [];
  const foot: Pt[] = [];
  for (let i = 0; i <= 30; i++) {
    const t = i / 30;
    const x = -20 + t * (w + 40);
    const y = sy0 - Math.sin(t * Math.PI * 1.2 + 0.4) * (h - hy) * 0.06 - t * (h - hy) * 0.05;
    // the cliff is tallest in the middle and dies out toward the ends
    const tall = (h - hy) * (0.03 + 0.11 * Math.sin(t * Math.PI) + 0.015 * Math.sin(t * 9));
    lip.push([x, y]);
    foot.push([x, y + tall]);
  }
  const face: Pt[] = [...lip, ...foot.slice().reverse()];
  // craters: ellipses foreshortened by distance, their sunward (right) inner wall lit,
  // the far-side (left) inner wall in shadow; one is cut in two by the scarp
  const craters: { cx: number; cy: number; rx: number; ry: number }[] = [];
  const rc = rng(51);
  for (let i = 0; i < 16; i++) {
    const y = hy + Math.pow(rc(), 1.3) * (h - hy) * 0.95 + 4;
    const depth = (y - hy) / (h - hy);
    const rx = (6 + rc() * 40) * (0.25 + depth);
    craters.push({ cx: rc() * w, cy: y, rx, ry: rx * (0.18 + depth * 0.3) });
  }
  craters.push({
    cx: w * 0.55,
    cy: sy0 + (h - hy) * 0.02,
    rx: (h - hy) * 0.2,
    ry: (h - hy) * 0.06,
  });
  const plains: Pt[] = [
    [-10, hy],
    [w + 10, hy],
    [w + 10, h],
    [-10, h],
  ];
  return {
    sky: (
      <g>
        <Stars w={w} hy={hy} seed={13} n={Math.round((w * hy) / 5200)} />
        {HAND_SKY.mercury.slice(1).map((it) => (
          <SkyBody key={it.id} item={it} w={w} hy={hy} />
        ))}
        <Sun x={sun.u * w} y={sun.v * hy} r={sun.size * Math.min(w, hy)} />
      </g>
    ),
    far: (
      <g>
        <path d={path(below(profile(w, hy, hy * 0.02, 3, 30), h), true)} fill="var(--bg)" />
        <path d={smoothPath(profile(w, hy, hy * 0.02, 3, 30))} {...LINE} strokeWidth={1.2} />
        <Dots d={dotsIn(plains, Math.max(12, w / 60), 77, 0.4)} w={1.1} o={0.45} />
      </g>
    ),
    mid: (
      <g>
        {craters.map((c, i) => (
          <g key={i}>
            <ellipse
              {...LINE}
              cx={c.cx}
              cy={c.cy}
              rx={c.rx}
              ry={c.ry}
              fill="var(--bg)"

              strokeWidth={1.2}
            />
            <Dots
              d={dotsIn(
                Array.from({ length: 16 }, (_, k): Pt => {
                  const a = Math.PI * 0.5 + (k / 15) * Math.PI;
                  return [c.cx + Math.cos(a) * c.rx * 0.96, c.cy + Math.sin(a) * c.ry * 0.9];
                }),
                Math.max(2.4, c.rx / 9),
                300 + i,
                0.9,
              )}
              w={1}
              o={0.7}
            />
            {/* the long shadow the rim throws across the plain, away from the Sun */}
            <path
              d={`M${f(c.cx - c.rx)},${f(c.cy)} l${f(-c.rx * 0.9)},${f(c.ry * 0.1)}`}
              {...LINE}
              strokeWidth={1}
              strokeDasharray={DOTS.dense}
              opacity={0.6}
            />
          </g>
        ))}
        <path d={path(face, true)} fill="var(--bg)" />
        <Dots d={dotsIn(face, 3.2, 91, 0.85)} w={1.1} o={0.7} />
        {lip.map(([x, y], i) =>
          i % 2 ? null : (
            <path
              key={i}
              d={`M${f(x)},${f(y + 2)} L${f(foot[i][0] - 6)},${f(foot[i][1] - 1)}`}
              {...LINE}
              strokeWidth={1}
              opacity={0.5}
            />
          ),
        )}
        <path d={smoothPath(lip)} {...LINE} strokeWidth={1.6} />
        <path
          d={smoothPath(foot)}
          {...LINE}
          strokeWidth={1}
          strokeDasharray={DOTS.medium}
          opacity={0.7}
        />
      </g>
    ),
    near: <g />,
    object: <Radio st={st} />,
  };
}

/*
 * Venus, after Venera 13: under ninety atmospheres there is no sky to see, only a bright, even
 * overcast low over the ground; the light comes from everywhere at once, so the rock slabs are
 * lit on top and dark only along their broken edges. The ground is flat plates of layered rock
 * with fine dark soil between them.
 */
function Venera(st: Stage) {
  const { w, h, hy } = st;
  const gh = h - hy;
  // the overcast: long bands, closer together and denser toward the horizon (the haze)
  const bands: { d: string; o: number; dash: string }[] = [];
  const rb = rng(61);
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const y = hy * (0.06 + 0.9 * Math.pow(t, 0.7));
    const pts: Pt[] = [];
    const ph = rb() * 6;
    for (let x = -30; x <= w + 30; x += 40)
      pts.push([x, y + Math.sin(x / (90 + i * 25) + ph) * (4 + t * 3) + (rb() - 0.5) * 3]);
    bands.push({
      d: smoothPath(pts),
      o: 0.4 + 0.5 * t,
      dash: t > 0.6 ? DOTS.dense : DOTS.medium,
    });
  }
  const haze: Pt[] = [
    [-10, hy * 0.72],
    [w + 10, hy * 0.72],
    [w + 10, hy + 2],
    [-10, hy + 2],
  ];
  const plains: Pt[] = [
    [-10, hy],
    [w + 10, hy],
    [w + 10, h],
    [-10, h],
  ];
  // the slabs: flat, foreshortened plates, wider and thicker the nearer they are
  const slabs: { top: Pt[]; edge: Pt[] }[] = [];
  const rs = rng(67);
  for (let i = 0; i < 24; i++) {
    const depth = Math.pow(rs(), 1.1);
    const cy = hy + 3 + depth * gh * 0.92;
    const sw = (30 + rs() * 120) * (0.3 + depth * 1.6);
    const sh = sw * (0.08 + depth * 0.14);
    const cx = rs() * (w + sw) - sw / 2;
    const thick = Math.max(2, sh * (0.25 + rs() * 0.3));
    // an irregular plate: corners jittered, the near edge straighter (it's the broken face)
    const n = 7;
    const top: Pt[] = [];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2;
      const j = 0.75 + rs() * 0.35;
      top.push([cx + Math.cos(a) * sw * 0.5 * j, cy + Math.sin(a) * sh * 0.5 * j]);
    }
    const front = top.filter(([, y]) => y >= cy).sort((p, q) => p[0] - q[0]);
    const edge: Pt[] = [
      ...front,
      ...front
        .slice()
        .reverse()
        .map(([x, y]): Pt => [x, y + thick]),
    ];
    slabs.push({ top, edge });
  }
  slabs.sort((a, b) => a.top[0][1] - b.top[0][1]);
  return {
    sky: (
      <g>
        {/* the overcast glows brightest low down, where the light has come through most cloud */}
        <defs>
          <linearGradient id="venera-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--tint-venus)" stopOpacity={0.05} />
            <stop offset="1" stopColor="var(--tint-venus)" stopOpacity={0.22} />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={w} height={hy} fill="url(#venera-sky)" />
        <Dots
          d={dotsIn(haze, Math.max(5, w / 140), 63, 0.7)}
          w={1}
          o={0.35}
          c="var(--tint-venus)"
        />
        {bands.map((b, i) => (
          <path
            key={i}
            d={b.d}
            {...LINE}
            stroke="var(--tint-venus)"
            strokeWidth={1.4}
            strokeDasharray={b.dash}
            opacity={b.o}
          />
        ))}
      </g>
    ),
    far: (
      <g>
        <path d={path(below(profile(w, hy, hy * 0.006, 5, 34), h), true)} fill="var(--bg)" />
        <path d={smoothPath(profile(w, hy, hy * 0.006, 5, 34))} {...LINE} strokeWidth={1.1} />
        {/* the soil: fine and dark, packed between the plates */}
        <Dots d={dotsIn(plains, Math.max(7, w / 110), 71, 0.55)} w={1} o={0.45} />
      </g>
    ),
    mid: (
      <g>
        {slabs.map((s, i) => (
          <g key={i}>
            <path d={path(s.edge, true)} fill="var(--bg)" />
            <Dots d={dotsIn(s.edge, 2.4, 400 + i, 0.9)} w={1} o={0.75} />
            <path d={path(s.top, true)} {...LINE} fill="var(--bg)" strokeWidth={1.2} />
            {/* lit from everywhere: the top is sparse dots in the overcast's colour */}
            <Dots
              d={dotsIn(s.top, Math.max(5, (s.top[2][0] - s.top[5][0]) / 9), 500 + i, 0.5)}
              w={1.1}
              o={0.5}
              c="var(--tint-venus)"
            />
            {/* the layers in the broken face */}
            <path
              d={path(s.edge.slice(0, s.edge.length / 2).map(([x, y]): Pt => [x, y + 1.5]))}
              {...LINE}
              strokeWidth={0.9}
              strokeDasharray={DOTS.dense}
              opacity={0.6}
            />
          </g>
        ))}
      </g>
    ),
    near: <g />,
    object: <Probe st={st} />,
  };
}

/**
 * A lander, built the way the Venus landers were: a pressure sphere sitting in a toothed
 * crush ring, a dish-shaped drag plate above it, a camera port, an antenna, and a colour chart
 * on an arm out over the ground.
 */
function Probe({ st }: { st: Stage }) {
  const { ox, oy, os } = st;
  const g = `translate(${f(ox)} ${f(oy)}) scale(${(os / 100).toFixed(4)})`;
  const teeth = Array.from({ length: 13 }, (_, i) => -48 + i * 8);
  return (
    <g className="place__object" transform={g}>
      <ellipse cx={0} cy={2} rx={66} ry={7} fill="var(--line)" opacity={0.1} />
      {/* the crush ring and its teeth */}
      <path {...LINE} d="M-52,0 L52,0 L46,-14 L-46,-14 Z" fill="var(--bg)" strokeWidth={1.5} />
      {teeth.map((x) => (
        <path key={x} d={`M${x},0 l4,-6 l4,6`} {...LINE} strokeWidth={1} opacity={0.8} />
      ))}
      {/* the pressure sphere */}
      <circle {...LINE} cx={0} cy={-46} r={34} fill="var(--bg)" strokeWidth={1.6} />
      <path d="M-34,-46 Q0,-36 34,-46" {...LINE} strokeWidth={1} opacity={0.7} />
      <Dots
        d={dotsIn(
          Array.from({ length: 14 }, (_, k): Pt => {
            const a = -Math.PI * 0.1 + (k / 13) * Math.PI * 0.75;
            return [Math.cos(a) * 32, -46 + Math.sin(a) * 32];
          }),
          3,
          811,
          0.9,
        )}
        w={1}
        o={0.65}
      />
      {/* the camera port, looking out at the ground */}
      <circle {...LINE} cx={-18} cy={-38} r={6} strokeWidth={1.2} />
      <circle cx={-18} cy={-38} r={2} fill="var(--glow)" />
      {/* the drag plate */}
      <path
        {...LINE}
        d="M-56,-86 Q0,-72 56,-86 L46,-92 Q0,-82 -46,-92 Z"
        fill="var(--bg)"
        strokeWidth={1.4}
      />
      <path d="M-6,-80 L-6,-74 M6,-80 L6,-74" {...LINE} strokeWidth={1.2} />
      {/* the antenna */}
      <path d="M0,-90 L0,-128" {...LINE} strokeWidth={1.4} />
      <path {...LINE} d="M-8,-118 L0,-130 L8,-118" strokeWidth={1} />
      <circle cx={0} cy={-131} r={2.6} fill="var(--glow)" />
      {/* the colour chart on its arm, out over the ground */}
      <path d="M34,-14 L70,-22" {...LINE} strokeWidth={1.2} />
      <path {...LINE} d="M66,-30 L92,-34 L94,-24 L68,-20 Z" fill="var(--bg)" strokeWidth={1.1} />
      <path d="M73,-30 L74,-21 M80,-31 L81,-22 M87,-32 L88,-23" {...LINE} strokeWidth={0.9} />
    </g>
  );
}

/** A relay station: a dish on a tripod, turned toward Earth, and the radio console. */
function Radio({ st }: { st: Stage }) {
  const { ox, oy, os } = st;
  const g = `translate(${f(ox)} ${f(oy)}) scale(${(os / 100).toFixed(4)})`;
  return (
    <g className="place__object" transform={g}>
      <path d="M0,4 L-90,10" {...LINE} strokeWidth={6} opacity={0.12} />
      <path d="M-30,0 L-6,-60 M24,0 L-2,-60 M-2,2 L-4,-60" {...LINE} strokeWidth={1.7} />
      <path
        {...LINE}
        d="M-46,-120 Q-4,-56 44,-96 Q2,-142 -46,-120 Z"
        fill="var(--bg)"

        strokeWidth={1.6}
      />
      <path d="M-36,-114 Q-2,-66 36,-98" {...LINE} strokeDasharray={DOTS.dense} opacity={0.6} />
      <path d="M-1,-100 L-22,-140 M-1,-100 L20,-136 M-22,-140 L20,-136" {...LINE} strokeWidth={1} />
      <circle cx={-1} cy={-138} r={3} fill="var(--glow)" />
      {/* the console, low beside the dish */}
      <path {...LINE} d="M30,0 L30,-30 L70,-34 L74,0 Z" fill="var(--bg)" strokeWidth={1.4} />
      <path d="M36,-24 L66,-27" {...LINE} strokeDasharray={DOTS.dense} />
      <circle cx={40} cy={-12} r={2} fill="var(--glow)" />
    </g>
  );
}

const PLACES: Record<
  WorldKind,
  (st: Stage) => {
    sky: ReactNode;
    far: ReactNode;
    mid: ReactNode;
    near: ReactNode;
    object: ReactNode;
  }
> = {
  toronto: Toronto,
  gale: Gale,
  venera: Venera,
  enceladus: Enceladus,
  mercury: Mercury,
};

/** The sky's ordinary bodies for a place (its own fixture, like Saturn, is drawn by the place). */
function SkyItems({ kind, w, hy }: { kind: WorldKind; w: number; hy: number }) {
  if (kind === 'enceladus' || kind === 'mercury' || kind === 'venera') return null;
  return (
    <>
      {HAND_SKY[kind].map((it) => (
        <SkyBody key={it.id} item={it} w={w} hy={hy} />
      ))}
    </>
  );
}

/** The whole place as SVG children, drawn for a stage of w × h pixels. */
export function Place({
  kind,
  st,
  cable,
  ship,
}: {
  kind: WorldKind;
  st: Stage;
  cable?: string;
  /** The ship, parked on this ground, in front of the landscape and behind the object. */
  ship?: ReactNode;
}) {
  const p = PLACES[kind](st);
  return (
    <g className="place" data-kind={kind}>
      <g className="pano__sky">
        {p.sky}
        <SkyItems kind={kind} w={st.w} hy={st.hy} />
      </g>
      <g className="pano__ground">
        {p.far}
        {p.mid}
        {p.near}
        {ship}
        {cable && (
          <path
            className="place__cable"
            d={cable}
            {...LINE}
            strokeWidth={1.4}
            strokeDasharray={DOTS.medium}
          />
        )}
        {p.object}
      </g>
    </g>
  );
}
