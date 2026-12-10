/**
 * Little line-art nods to Alex's hobbies, scattered through the scene:
 * photography (a camera satellite unspooling film, a tripod on the ridge),
 * cooking (a fried-egg planet, a campfire pot, a steaming mug),
 * reading (a drifting open book, a stack of books), and
 * snowboarding (a chairlift, a rider carving the slope, a board planted in the regolith).
 */
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useSceneLayout } from './sceneLayout';
import { DOTS, type Pt, rng, smoothPath, yAt } from './stipple';
import { LEFT_RIDGE, MOUND, RIGHT_RIDGE } from './terrain';

const LINE = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const f1 = (n: number) => n.toFixed(1);

/* =========================== in space =========================== */

/** Cooking: a sunny-side-up egg drifting like a small planet. */
function FriedEggPlanet({ x, y }: { x: number; y: number }) {
  const rand = rng(5);
  const pts: Pt[] = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const r = 33 + (rand() - 0.5) * 14 + (i % 4 === 0 ? 7 : 0);
    return [Math.cos(a) * r * 1.15, Math.sin(a) * r * 0.92];
  });
  const white = smoothPath(pts, true);
  const yolk = { cx: -5, cy: -2, r: 13 };
  return (
    <g transform={`translate(${x} ${y})`}>
      <g className="egg-spin">
        <defs>
          <clipPath id="yolk-clip">
            <circle cx={yolk.cx} cy={yolk.cy} r={yolk.r - 0.6} />
          </clipPath>
        </defs>
        <path d={white} fill="var(--bg)" {...LINE} strokeWidth={1.4} />
        <path
          d={white}
          transform="scale(0.8)"
          fill="none"
          {...LINE}
          strokeWidth={1.2}
          strokeDasharray={DOTS.sparse}
          opacity={0.6}
        />
        <circle {...yolk} fill="var(--bg)" {...LINE} strokeWidth={1.5} />
        <g clipPath="url(#yolk-clip)" fill="none" {...LINE}>
          {[1, 2, 3, 4].map((k) => (
            <circle
              key={k}
              cx={yolk.cx - k * 2.6}
              cy={yolk.cy - k * 2}
              r={yolk.r}
              strokeWidth={1.3}
              strokeDasharray={k < 3 ? DOTS.dense : DOTS.medium}
              opacity={0.9 - k * 0.12}
            />
          ))}
        </g>
        <path d="M-12,-7 a8,8 0 0,1 6,-5" fill="none" {...LINE} strokeWidth={1.1} />
        {[
          [22, 10, 2.2],
          [27, -6, 1.5],
          [-30, 12, 1.8],
          [8, 22, 1.3],
        ].map(([bx, by, br], i) => (
          <circle key={i} cx={bx} cy={by} r={br} fill="none" {...LINE} strokeWidth={0.9} />
        ))}
      </g>
    </g>
  );
}

function cubicAt(p: Pt[], t: number): Pt {
  const u = 1 - t;
  const a = u * u * u;
  const b = 3 * u * u * t;
  const c = 3 * u * t * t;
  const d = t * t * t;
  return [
    a * p[0][0] + b * p[1][0] + c * p[2][0] + d * p[3][0],
    a * p[0][1] + b * p[1][1] + c * p[2][1] + d * p[3][1],
  ];
}

/** A strip of film following a cubic curve: edges, sprocket holes and frame lines. */
function FilmStrip({ curve }: { curve: Pt[] }) {
  const n = 48;
  const center = Array.from({ length: n + 1 }, (_, i) => cubicAt(curve, i / n));
  const normals = center.map((_, i) => {
    const a = center[Math.max(0, i - 1)];
    const b = center[Math.min(n, i + 1)];
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len] as Pt;
  });
  const offset = (d: number): Pt[] =>
    center.map(([x, y], i) => [x + normals[i][0] * d, y + normals[i][1] * d]);
  const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x)},${f1(y)}`).join('');
  const top = offset(-8);
  const bottom = offset(8);
  const body = `${line(top)} ${line([...bottom].reverse()).replace('M', 'L')} Z`;
  const frames = center
    .map((_, i) => i)
    .filter((i) => i % 6 === 3)
    .map((i) => `M${f1(top[i][0])},${f1(top[i][1])}L${f1(bottom[i][0])},${f1(bottom[i][1])}`)
    .join('');
  return (
    <g>
      <path d={body} fill="var(--bg)" {...LINE} strokeWidth={1.2} />
      <path
        d={line(offset(-5.2))}
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.8}
        strokeDasharray="1.6 2.8"
      />
      <path
        d={line(offset(5.2))}
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.8}
        strokeDasharray="1.6 2.8"
      />
      <path d={frames} fill="none" {...LINE} strokeWidth={0.9} opacity={0.8} />
    </g>
  );
}

/** Photography: a camera-bodied satellite with solar panels and a flash that fires now and then. */
function CameraSatellite({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  const iris = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    return [Math.cos(a) * 4.2, Math.sin(a) * 4.2] as Pt;
  });
  const blades = iris
    .map(([px, py], i) => {
      const a = (i / 6) * Math.PI * 2 + 0.75;
      return `M${f1(px)},${f1(py)} L${f1(Math.cos(a) * 8.4)},${f1(Math.sin(a) * 8.4)}`;
    })
    .join('');
  return (
    <g transform={`translate(${x} ${y}) rotate(-8) scale(${s})`}>
      <FilmStrip
        curve={[
          [14, 14],
          [40, 70],
          [70, 40],
          [118, 112],
        ]}
      />
      <g className="sat-bob">
        {/* solar panels */}
        {[-1, 1].map((side) => {
          const px = side < 0 ? -78 : 32;
          return (
            <g key={side}>
              <path d={`M${side * 22},0 L${side * 32},0`} fill="none" {...LINE} strokeWidth={1.3} />
              <rect
                x={px}
                y={-10}
                width={46}
                height={20}
                rx={1}
                fill="var(--bg)"
                {...LINE}
                strokeWidth={1.3}
              />
              <path
                d={[1, 2, 3].map((k) => `M${px + k * 11.5},-10 v20`).join(' ')}
                fill="none"
                {...LINE}
                strokeWidth={0.8}
              />
              <path
                d={`M${px},0 h46`}
                fill="none"
                {...LINE}
                strokeWidth={1.2}
                strokeDasharray={DOTS.dense}
              />
            </g>
          );
        })}
        {/* antenna and viewfinder hump */}
        <path d="M5,-21 L13,-33" fill="none" {...LINE} strokeWidth={1} />
        <circle cx={13.5} cy={-34} r={1.8} fill="var(--bg)" {...LINE} strokeWidth={1} />
        <path d="M-9,-14 L-6,-21 L6,-21 L9,-14" fill="var(--bg)" {...LINE} strokeWidth={1.3} />
        <rect
          x={12}
          y={-17.5}
          width={6}
          height={3.5}
          rx={1}
          fill="var(--bg)"
          {...LINE}
          strokeWidth={1}
        />
        {/* body */}
        <rect
          x={-22}
          y={-14}
          width={44}
          height={28}
          rx={4}
          fill="var(--bg)"
          {...LINE}
          strokeWidth={1.5}
        />
        <path d="M-22,-6 h10 M12,-6 h10" fill="none" {...LINE} strokeWidth={0.9} />
        <g fill="none" {...LINE} strokeWidth={1.2} strokeDasharray={DOTS.dense} opacity={0.7}>
          <path d="M15,-3 v15" />
          <path d="M18.5,-3 v15" />
        </g>
        {/* flash */}
        <circle
          className="flash-burst"
          cx={-15}
          cy={-17}
          r={30}
          fill="url(#thrust-glow)"
          opacity={0}
        />
        <rect
          className="flash-pop"
          x={-20}
          y={-19.5}
          width={9}
          height={5}
          rx={1}
          fill="var(--glow)"
          {...LINE}
          strokeWidth={0.9}
        />
        {/* lens and iris */}
        <circle r={12} fill="var(--bg)" {...LINE} strokeWidth={1.5} />
        <circle r={8.6} fill="none" {...LINE} strokeWidth={1} />
        <path d={`${smoothPath(iris, true)} ${blades}`} fill="none" {...LINE} strokeWidth={0.8} />
        <path d="M-6,-6 a8.5,8.5 0 0,1 5,-2.6" fill="none" {...LINE} strokeWidth={1} />
      </g>
    </g>
  );
}

/** Reading: an open book drifting by, one page lifting, bookmark ribbon trailing. */
function FloatingBook({ x, y }: { x: number; y: number }) {
  const lines = (side: 1 | -1) =>
    Array.from({ length: 6 }, (_, i) => {
      const y0 = 4 + i * 4.4;
      const end = i === 5 ? 26 : 46;
      return `M${side * 7},${f1(y0 + 1)} Q${side * 26},${f1(y0 - 2.5)} ${side * end},${f1(y0 - 1)}`;
    }).join(' ');
  return (
    <g transform={`translate(${x} ${y}) rotate(-12)`}>
      <g className="book-float">
        <path
          d="M-52,30 L-56,34 C-36,30 -14,31 0,38 C14,31 36,30 56,34 L52,30"
          fill="var(--bg)"
          {...LINE}
          strokeWidth={1.3}
        />
        <path
          d="M0,0 C-14,-7 -34,-8 -52,-3 L-52,30 C-34,25 -14,26 0,33 Z"
          fill="var(--bg)"
          {...LINE}
          strokeWidth={1.4}
        />
        <path
          d="M0,0 C14,-7 34,-8 52,-3 L52,30 C34,25 14,26 0,33 Z"
          fill="var(--bg)"
          {...LINE}
          strokeWidth={1.4}
        />
        <g fill="none" {...LINE} strokeWidth={1.1} strokeDasharray={DOTS.dense} opacity={0.75}>
          <path d={lines(-1)} />
          <path d={lines(1)} />
        </g>
        <path
          className="page-lift"
          d="M0,0 C12,-12 30,-16 46,-14 L46,17 C30,15 12,19 0,33 Z"
          fill="var(--bg)"
          {...LINE}
          strokeWidth={1.1}
        />
        <path d="M2,35 C5,44 -3,50 3,60" fill="none" {...LINE} strokeWidth={1.6} />
      </g>
    </g>
  );
}

function Snowflake({ x, y, r }: { x: number; y: number; r: number }) {
  const arms = [0, 60, 120]
    .map((deg) => {
      const a = (deg * Math.PI) / 180;
      const dx = Math.cos(a) * r;
      const dy = Math.sin(a) * r;
      return `M${f1(x - dx)},${f1(y - dy)} L${f1(x + dx)},${f1(y + dy)}`;
    })
    .join(' ');
  const twigs = Array.from({ length: 6 }, (_, i) => {
    const a = (i / 6) * Math.PI * 2;
    const bx = x + Math.cos(a) * r * 0.6;
    const by = y + Math.sin(a) * r * 0.6;
    const t = r * 0.3;
    return [-0.6, 0.6]
      .map((o) => `M${f1(bx)},${f1(by)} l${f1(Math.cos(a + o) * t)},${f1(Math.sin(a + o) * t)}`)
      .join(' ');
  }).join(' ');
  return (
    <path
      className="twinkle"
      style={{ animationDuration: '6s', animationDelay: `${(x % 5).toFixed(1)}s` }}
      d={`${arms} ${twigs}`}
      fill="none"
      {...LINE}
      strokeWidth={1}
    />
  );
}

export function SkyHobbies() {
  const layout = useSceneLayout();
  return (
    <g>
      <FriedEggPlanet x={92} y={520} />
      {layout === 'tall' ? (
        <>
          <CameraSatellite x={612} y={150} s={0.5} />
          <FloatingBook x={1010} y={150} />
        </>
      ) : layout === 'short' ? (
        <>
          <CameraSatellite x={760} y={560} s={0.5} />
          <FloatingBook x={1010} y={600} />
        </>
      ) : (
        <>
          <CameraSatellite x={800} y={488} s={0.6} />
          <FloatingBook x={704} y={566} />
        </>
      )}
      {layout !== 'short' && (
        <>
          <Snowflake x={128} y={338} r={7} />
          <Snowflake x={452} y={352} r={5} />
        </>
      )}
    </g>
  );
}

/* =========================== on the ground =========================== */

/** Snowboarding: a chairlift climbing the left ridge. */
function Chairlift() {
  const towers = [44, 124, 200].map((x) => {
    const g = yAt(LEFT_RIDGE, x);
    return { x, g, top: g - 30 };
  });
  const spans = towers.slice(0, -1).map((a, i) => {
    const b = towers[i + 1];
    const c: Pt = [(a.x + b.x) / 2, (a.top + b.top) / 2 + 6];
    return { a: [a.x, a.top] as Pt, c, b: [b.x, b.top] as Pt };
  });
  const quadAt = (s: (typeof spans)[number], t: number): Pt => {
    const u = 1 - t;
    return [
      u * u * s.a[0] + 2 * u * t * s.c[0] + t * t * s.b[0],
      u * u * s.a[1] + 2 * u * t * s.c[1] + t * t * s.b[1],
    ];
  };
  const chairs = spans.flatMap((s) => [0.32, 0.7].map((t) => quadAt(s, t)));
  const hutX = 226;
  const hutG = yAt(LEFT_RIDGE, hutX);
  return (
    <g fill="none" {...LINE}>
      {towers.map((t) => (
        <path
          key={t.x}
          d={`M${t.x},${f1(t.g)} L${t.x},${f1(t.top)} M${t.x - 6},${f1(t.top)} h12`}
          strokeWidth={1.2}
        />
      ))}
      <path
        d={spans
          .map(
            (s) =>
              `M${f1(s.a[0])},${f1(s.a[1])} Q${f1(s.c[0])},${f1(s.c[1])} ${f1(s.b[0])},${f1(s.b[1])}`,
          )
          .join(' ')}
        strokeWidth={1}
      />
      {chairs.map(([cx, cy], i) => (
        <g key={i} className="chair-sway" style={{ animationDelay: `${i * 0.7}s` }}>
          <path
            d={`M${f1(cx)},${f1(cy)} v9 M${f1(cx - 4)},${f1(cy + 9)} h7 v-5`}
            strokeWidth={1.1}
          />
        </g>
      ))}
      <path
        d={`M${hutX - 9},${f1(hutG)} v-10 l9,-6 l9,6 v10 Z M${hutX - 3},${f1(hutG)} v-5 h5 v5`}
        fill="var(--bg)"
        strokeWidth={1.1}
      />
    </g>
  );
}

/** A rider's carve down the face of the left ridge. */
const CARVE: Pt[] = [
  [262, 604],
  [298, 616],
  [320, 609],
  [352, 625],
  [376, 615],
  [412, 633],
  [436, 625],
  [472, 641],
  [506, 646],
];
const CARVE_PATH = smoothPath(CARVE);

function Rider() {
  return (
    <g fill="none" {...LINE}>
      <path
        d="M-8,0 Q-9.5,-1.6 -7.5,-2 L7.5,-2 Q9.5,-1.6 8,0 Z"
        fill="var(--bg)"
        strokeWidth={1.1}
      />
      <path
        d="M-3.5,-2 L-2.5,-6.5 L0,-8.5 M3.5,-2 L3,-6.5 L0,-8.5 M0,-8.5 L0.8,-14.5"
        strokeWidth={1.4}
      />
      <path d="M-5.5,-10.5 L0.8,-13 L6.5,-10" strokeWidth={1.2} />
      <circle cx={1.2} cy={-17.2} r={2.3} fill="var(--bg)" strokeWidth={1.1} />
      <path d="M-1,-18.4 Q1.2,-21.4 3.4,-18.4" strokeWidth={1.1} />
      <g fill="var(--line)" stroke="none" opacity={0.7}>
        <circle cx={-10} cy={-1.5} r={0.8} />
        <circle cx={-12.5} cy={-3} r={0.6} />
        <circle cx={-11.5} cy={-5} r={0.5} />
      </g>
    </g>
  );
}

function Snowboarder() {
  const reduced = useReducedMotion();
  return (
    <g>
      <path
        d={CARVE_PATH}
        fill="none"
        {...LINE}
        strokeWidth={1.2}
        strokeDasharray={DOTS.dense}
        opacity={0.55}
      />
      {reduced ? (
        <g transform="translate(376 615) rotate(-8)">
          <Rider />
        </g>
      ) : (
        <g>
          <animateMotion dur="16s" repeatCount="indefinite" path={CARVE_PATH} rotate="auto" />
          <animate
            attributeName="opacity"
            dur="16s"
            repeatCount="indefinite"
            values="0;1;1;0"
            keyTimes="0;0.06;0.92;1"
          />
          <Rider />
        </g>
      )}
    </g>
  );
}

/** Photography: a camera on a tripod, aimed at the sky from the right ridge. */
function TripodCamera({ x }: { x: number }) {
  const g = yAt(RIGHT_RIDGE, x);
  return (
    <g fill="none" {...LINE}>
      <path
        d={`M${x},${f1(g - 20)} L${x - 9},${f1(g)} M${x},${f1(g - 20)} L${x + 9},${f1(g)} M${x},${f1(g - 20)} L${x + 1},${f1(g + 1)}`}
        strokeWidth={1.1}
      />
      <g transform={`translate(${x} ${f1(g - 25)}) rotate(-28)`}>
        <rect x={-7} y={-5} width={14} height={9} rx={1.5} fill="var(--bg)" strokeWidth={1.2} />
        <rect x={-12} y={-3.5} width={5} height={6} rx={1} fill="var(--bg)" strokeWidth={1.1} />
        <path d="M-2,-5 v-2.5 h5 v2.5" strokeWidth={1} />
      </g>
    </g>
  );
}

/** Steam that rises and fades from a pot or mug. */
function Steam({
  x,
  y,
  h = 30,
  count = 3,
  spread = 5,
}: {
  x: number;
  y: number;
  h?: number;
  count?: number;
  spread?: number;
}) {
  return (
    <g fill="none" {...LINE}>
      {Array.from({ length: count }, (_, i) => {
        const sx = x + (i - (count - 1) / 2) * spread;
        const q = h / 4;
        return (
          <path
            key={i}
            className="steam"
            style={{ animationDelay: `${i * 0.9}s` }}
            d={`M${f1(sx)},${y} c-3.5,-${f1(q * 0.6)} 3.5,-${f1(q * 1.2)} 0,-${f1(q * 2)} c-3.5,-${f1(q * 0.6)} 3.5,-${f1(q * 1.2)} 0,-${f1(q * 2)}`}
            strokeWidth={1.2}
            strokeDasharray={DOTS.dense}
          />
        );
      })}
    </g>
  );
}

/** Cooking: a pot hanging over a campfire, with a log to sit on. */
function Campfire({ x }: { x: number }) {
  const g = yAt(MOUND, x);
  const apex = g - 50;
  return (
    <g>
      <ellipse className="flame-glow" cx={x} cy={g - 6} rx={46} ry={22} fill="url(#thrust-glow)" />
      <g fill="none" {...LINE}>
        {/* tripod and chain */}
        <path
          d={`M${x - 20},${f1(g + 1)} L${x},${f1(apex)} L${x + 20},${f1(g + 1)} M${x},${f1(apex)} L${x + 5},${f1(g + 3)}`}
          strokeWidth={1.2}
        />
        <path
          d={`M${x},${f1(apex)} L${x},${f1(g - 40)}`}
          strokeWidth={1.3}
          strokeDasharray="0.1 2.4"
        />
        {/* pot with its bail handle */}
        <path
          d={`M${x - 10},${f1(g - 31)} Q${x},${f1(g - 44)} ${x + 10},${f1(g - 31)}`}
          strokeWidth={1}
        />
        <path
          d={`M${x - 11},${f1(g - 31)} L${x + 11},${f1(g - 31)} L${x + 9.5},${f1(g - 21)} Q${x},${f1(g - 16.5)} ${x - 9.5},${f1(g - 21)} Z`}
          fill="var(--bg)"
          strokeWidth={1.4}
        />
        <path d={`M${x - 12},${f1(g - 31)} h24`} strokeWidth={1.6} />
        <g strokeWidth={1.2} strokeDasharray={DOTS.dense} opacity={0.7}>
          <path d={`M${x + 4},${f1(g - 28)} L${x + 4},${f1(g - 20)}`} />
          <path d={`M${x + 7},${f1(g - 28)} L${x + 6.5},${f1(g - 21)}`} />
        </g>
        {/* flames and logs */}
        <g className="flame">
          <path
            d={`M${x - 6},${f1(g - 3)} q-3,-8 2,-14 q1,6 4,7 q2,-5 1,-11 q8,7 5,18 Z`}
            fill="var(--glow)"
            fillOpacity={0.3}
            strokeWidth={1.1}
          />
          <path
            d={`M${x + 4},${f1(g - 3)} q1,-5 4,-7 q1,4 -1,7 Z`}
            fill="var(--glow)"
            fillOpacity={0.3}
            strokeWidth={1}
          />
        </g>
        <path
          d={`M${x - 13},${f1(g)} L${x + 11},${f1(g - 5)} M${x - 11},${f1(g - 5)} L${x + 13},${f1(g)}`}
          strokeWidth={2}
        />
        {/* log seat */}
        <rect
          x={x + 30}
          y={g + 0.5}
          width={26}
          height={7}
          rx={3.5}
          fill="var(--bg)"
          strokeWidth={1.2}
        />
        <ellipse cx={x + 52.5} cy={g + 4} rx={2} ry={3} strokeWidth={0.9} />
      </g>
      <Steam x={x} y={Math.round(g - 34)} h={44} />
    </g>
  );
}

/** Reading (and cocoa): a stack of books with a steaming mug on top. */
function BookStack({ x }: { x: number }) {
  const g = yAt(MOUND, x);
  const books = [
    { w: 52, h: 10, dx: 0 },
    { w: 44, h: 8.5, dx: -3 },
    { w: 40, h: 8, dx: 3 },
  ];
  let top = g + 2;
  return (
    <g fill="none" {...LINE}>
      {books.map((b, i) => {
        top -= b.h;
        const left = x + b.dx - b.w / 2;
        return (
          <g key={i}>
            <rect
              x={f1(left)}
              y={f1(top)}
              width={b.w}
              height={b.h}
              rx={1.5}
              fill="var(--bg)"
              strokeWidth={1.3}
            />
            <path d={`M${f1(left + 5)},${f1(top)} v${b.h}`} strokeWidth={0.9} />
            <path
              d={`M${f1(left + b.w - 12)},${f1(top + b.h / 2)} h9`}
              strokeWidth={1.1}
              strokeDasharray={DOTS.dense}
            />
          </g>
        );
      })}
      <rect
        x={x - 4}
        y={f1(top - 11)}
        width={10}
        height={11}
        rx={2}
        fill="var(--bg)"
        strokeWidth={1.2}
      />
      <path d={`M${x + 6},${f1(top - 8.5)} q4.5,1.5 0,6`} strokeWidth={1.1} />
      <Steam x={x + 1} y={Math.round(top - 12)} h={22} count={2} spread={4} />
    </g>
  );
}

/** Snowboarding: a board planted upright in the regolith, like a flag. */
function PlantedBoard({ x }: { x: number }) {
  const g = yAt(MOUND, x);
  return (
    <g transform={`translate(${x} ${f1(g)}) rotate(9)`} fill="none" {...LINE}>
      <rect x={-7} y={-62} width={14} height={68} rx={7} fill="var(--bg)" strokeWidth={1.4} />
      <rect x={-8.5} y={-42} width={17} height={4} rx={1.2} fill="var(--bg)" strokeWidth={1.1} />
      <rect x={-8.5} y={-24} width={17} height={4} rx={1.2} fill="var(--bg)" strokeWidth={1.1} />
      <path d="M0,-57 V-46 M0,-34 V-28 M0,-16 V-4" strokeWidth={1.3} strokeDasharray={DOTS.dense} />
      <path d="M-15,5 Q0,-4 15,5" fill="var(--bg)" strokeWidth={1.3} />
    </g>
  );
}

export function GroundHobbies() {
  return (
    <g>
      <Chairlift />
      <Snowboarder />
      <TripodCamera x={1560} />
      <Campfire x={250} />
      <BookStack x={400} />
      <PlantedBoard x={548} />
    </g>
  );
}
