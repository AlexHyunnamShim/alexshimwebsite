import { DOTS, type Pt, ridge, rng, smoothPath, yAt } from './stipple';

const HORIZON = 652;
const rand = rng(99);

/* ---------- distant ridges (the "planetrise" horizon) ---------- */

const LEFT_RIDGE = ridge(
  -10,
  640,
  16,
  (x) =>
    HORIZON -
    58 * Math.exp(-Math.pow((x - 210) / 190, 2)) -
    10 * Math.sin(x / 47) * Math.exp(-Math.pow((x - 260) / 260, 2)) -
    (x > 560 ? 0 : 6),
  rand,
  2.4,
);
const RIGHT_RIDGE = ridge(
  1000,
  1610,
  16,
  (x) =>
    HORIZON -
    40 * Math.min(1, Math.max(0, (x - 1000) / 260)) -
    8 * Math.sin(x / 61) -
    6 * Math.sin(x / 23),
  rand,
  2.2,
);

function ridgeShape(pts: Pt[]) {
  const last = pts[pts.length - 1];
  return `${smoothPath(pts)} L${last[0]},${HORIZON + 4} L${pts[0][0]},${HORIZON + 4} Z`;
}

/** Dotted contour lines below a ridge crest, fading with depth. */
function contours(pts: Pt[], count: number, spacing: number) {
  return Array.from({ length: count }, (_, i) => {
    const off = (i + 1) * spacing;
    const shifted: Pt[] = pts.map(([x, y]) => [x, Math.min(HORIZON, y + off)]);
    return { d: smoothPath(shifted), opacity: 0.75 - i * (0.55 / count) };
  });
}

const LEFT_CONTOURS = contours(LEFT_RIDGE, 8, 7);
const RIGHT_CONTOURS = contours(RIGHT_RIDGE, 6, 7);

/* ---------- plain: horizon line and ground marks ---------- */

const HORIZON_SEGMENTS: [number, number][] = [
  [0, 470],
  [500, 760],
  [800, 1040],
  [1090, 1600],
];

const GROUND_MARKS = Array.from({ length: 70 }, () => {
  const t = rand();
  const y = HORIZON + 14 + Math.pow(t, 1.4) * 230;
  const x = rand() * 1600;
  const w = 5 + t * 8;
  return { x, y, w };
}).filter(({ x, y }) => !(x < 820 && y > 790) && !(x > 1180 && y > 800));

/* ---------- foreground: cratered mound, boulders, stalks ---------- */

const MOUND: Pt[] = [
  [-10, 812],
  [40, 796],
  [105, 783],
  [168, 790],
  [232, 766],
  [300, 770],
  [362, 788],
  [432, 798],
  [498, 812],
  [560, 810],
  [622, 834],
  [690, 862],
  [770, 912],
];
const MOUND_PATH = `${smoothPath(MOUND)} L770,920 L-10,920 Z`;

const HATCH = (() => {
  const out: string[] = [];
  for (let x = 4; x < 760; x += 8 + rand() * 4) {
    const top = yAt(MOUND, x) + 7 + rand() * 6;
    const len = 18 + rand() * 70;
    if (rand() < 0.22) continue;
    out.push(
      `M${x.toFixed(1)},${top.toFixed(1)} L${(x + (rand() - 0.5) * 3).toFixed(1)},${(top + len).toFixed(1)}`,
    );
  }
  return out;
})();

const CRATERS: [number, number, number][] = [
  [150, 826, 38],
  [338, 812, 24],
  [470, 846, 32],
  [610, 868, 18],
];

const BOULDERS: { d: string; hatch: string[] }[] = [
  [
    [850, 905],
    [868, 876],
    [902, 864],
    [940, 872],
    [962, 905],
  ],
  [
    [990, 905],
    [1004, 888],
    [1028, 883],
    [1046, 905],
  ],
].map((pts) => {
  const p = pts as Pt[];
  const hatch: string[] = [];
  for (let x = p[0][0] + 6; x < p[p.length - 1][0] - 4; x += 7) {
    const top = yAt(p, x) + 5;
    hatch.push(`M${x},${top} L${x},${top + 10 + rand() * 18}`);
  }
  return { d: `${smoothPath(p)} Z`, hatch };
});

const STALKS = Array.from({ length: 26 }, (_, i) => {
  const x = 1190 + i * 16 + (rand() - 0.5) * 12;
  const h = 55 + rand() * 115;
  const lean = (rand() - 0.35) * 40;
  const tipX = x + lean;
  const tipY = 905 - h;
  const kind = rand();
  return {
    d: `M${x.toFixed(1)},905 Q${(x + lean * 0.15).toFixed(1)},${(905 - h * 0.6).toFixed(1)} ${tipX.toFixed(1)},${tipY.toFixed(1)}`,
    tip: [tipX, tipY] as Pt,
    kind: kind < 0.3 ? 'bulb' : kind < 0.45 ? 'curl' : 'plain',
    lean,
  };
});

/* ---------- small outpost on the right ridge (the reference's pagoda) ---------- */

function Outpost() {
  const gy = (x: number) => yAt(RIGHT_RIDGE, x);
  const domeX = 1352;
  const towerX = 1412;
  const dishX = 1466;
  return (
    <g
      fill="var(--bg)"
      stroke="var(--line)"
      strokeWidth={1.1}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {/* dome observatory */}
      <path d={`M${domeX - 14},${gy(domeX)} a14,14 0 0,1 28,0 Z`} />
      <path d={`M${domeX - 2},${gy(domeX) - 13.5} l0,7`} />
      <path d={`M${domeX - 18},${gy(domeX)} l36,0`} />
      {/* lattice antenna tower */}
      <path
        d={`M${towerX - 6},${gy(towerX)} L${towerX},${gy(towerX) - 44} L${towerX + 6},${gy(towerX)}`}
        fill="none"
      />
      <path
        d={`M${towerX - 4.5},${gy(towerX) - 10} L${towerX + 3.6},${gy(towerX) - 22} M${towerX + 4.5},${gy(towerX) - 10} L${towerX - 3.6},${gy(towerX) - 22} M${towerX - 2.6},${gy(towerX) - 26} L${towerX + 1.8},${gy(towerX) - 36}`}
        fill="none"
        strokeWidth={0.8}
      />
      <circle
        className="blink"
        cx={towerX}
        cy={gy(towerX) - 47}
        r={1.8}
        fill="var(--glow)"
        stroke="none"
      />
      {/* radio dish */}
      <path d={`M${dishX},${gy(dishX)} l0,-12`} fill="none" />
      <path
        d={`M${dishX - 11},${gy(dishX) - 22} q8,14 22,4 z`}
        transform={`rotate(-28 ${dishX} ${gy(dishX) - 14})`}
      />
      <path d={`M${dishX},${gy(dishX) - 15} l9,-9`} fill="none" strokeWidth={0.8} />
      {/* tiny habitat modules */}
      <rect x={1288} y={gy(1296) - 7} width={16} height={7} rx={3.5} />
      <rect x={1306} y={gy(1310) - 5} width={10} height={5} rx={2.5} />
    </g>
  );
}

export function Surface() {
  return (
    <g strokeLinecap="round" strokeLinejoin="round">
      {/* ridges hide the lower part of the planet */}
      <path d={ridgeShape(LEFT_RIDGE)} fill="var(--bg)" stroke="none" />
      <path d={ridgeShape(RIGHT_RIDGE)} fill="var(--bg)" stroke="none" />
      <g fill="none" stroke="var(--line)">
        {[...LEFT_CONTOURS, ...RIGHT_CONTOURS].map((c, i) => (
          <path
            key={i}
            d={c.d}
            strokeWidth={1.3}
            strokeDasharray={DOTS.medium}
            opacity={c.opacity}
          />
        ))}
        <path d={smoothPath(LEFT_RIDGE)} strokeWidth={1.5} />
        <path d={smoothPath(RIGHT_RIDGE)} strokeWidth={1.5} />
      </g>
      <Outpost />

      {/* the plain */}
      <rect x={-10} y={HORIZON} width={1620} height={260} fill="var(--bg)" />
      <g fill="none" stroke="var(--line)">
        {HORIZON_SEGMENTS.map(([a, b]) => (
          <path key={a} d={`M${a},${HORIZON} L${b},${HORIZON}`} strokeWidth={1.1} opacity={0.75} />
        ))}
        <path
          d={`M0,${HORIZON + 4} L1600,${HORIZON + 4}`}
          strokeWidth={1.2}
          strokeDasharray={DOTS.sparse}
          opacity={0.45}
        />
        {GROUND_MARKS.map(({ x, y, w }, i) => (
          <path
            key={i}
            d={`M${x.toFixed(1)},${y.toFixed(1)} q${(w / 2).toFixed(1)},${(w / 3.2).toFixed(1)} ${w.toFixed(1)},0`}
            strokeWidth={1}
            opacity={0.5}
          />
        ))}
      </g>

      {/* foreground mound */}
      <path d={MOUND_PATH} fill="var(--bg)" stroke="none" />
      <g fill="none" stroke="var(--line)">
        {HATCH.map((d, i) => (
          <path key={i} d={d} strokeWidth={1.3} strokeDasharray={DOTS.dense} opacity={0.6} />
        ))}
      </g>
      {CRATERS.map(([cx, cy, r], i) => (
        <g key={i} fill="var(--bg)" stroke="var(--line)">
          <ellipse cx={cx} cy={cy} rx={r} ry={r * 0.2} strokeWidth={1.2} />
          <path
            d={`M${cx - r * 0.82},${cy - r * 0.02} Q${cx},${cy + r * 0.3} ${cx + r * 0.82},${cy - r * 0.02}`}
            fill="none"
            strokeWidth={1.3}
            strokeDasharray={DOTS.dense}
          />
        </g>
      ))}
      <path d={smoothPath(MOUND)} fill="none" stroke="var(--line)" strokeWidth={1.7} />

      {BOULDERS.map((b, i) => (
        <g key={i}>
          <path d={b.d} fill="var(--bg)" stroke="var(--line)" strokeWidth={1.5} />
          {b.hatch.map((d, j) => (
            <path
              key={j}
              d={d}
              stroke="var(--line)"
              strokeWidth={1.2}
              strokeDasharray={DOTS.dense}
              opacity={0.6}
            />
          ))}
        </g>
      ))}

      {/* alien stalks, the scene's reeds */}
      <g fill="none" stroke="var(--line)" strokeWidth={1.1} opacity={0.85}>
        {STALKS.map((s, i) => (
          <g key={i}>
            <path d={s.d} />
            {s.kind === 'bulb' && (
              <circle cx={s.tip[0]} cy={s.tip[1] - 2.5} r={2.6} fill="var(--bg)" />
            )}
            {s.kind === 'curl' && (
              <path
                d={`M${s.tip[0]},${s.tip[1]} q${s.lean > 0 ? 7 : -7},-4 ${s.lean > 0 ? 5 : -5},4`}
              />
            )}
          </g>
        ))}
      </g>
    </g>
  );
}
