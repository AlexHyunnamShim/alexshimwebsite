import { rng } from './stipple';

interface Star {
  x: number;
  y: number;
  r: number;
  twinkle: boolean;
  delay: number;
  dur: number;
}

const rand = rng(7);
const STARS: Star[] = Array.from({ length: 150 }, () => {
  const big = rand() < 0.12;
  return {
    x: rand() * 1600,
    // denser toward the top, thinning near the horizon
    y: Math.pow(rand(), 1.35) * 620,
    r: big ? 1.5 + rand() * 0.8 : 0.5 + rand() * 0.7,
    twinkle: rand() < 0.35,
    delay: rand() * 6,
    dur: 3 + rand() * 4,
  };
});

/** Extra sky above the scene, shown only by the tall (portrait) layout. */
const HIGH_STARS: Star[] = Array.from({ length: 90 }, () => {
  const big = rand() < 0.12;
  return {
    x: 380 + rand() * 840,
    y: -900 + rand() * 900,
    r: big ? 1.5 + rand() * 0.8 : 0.5 + rand() * 0.7,
    twinkle: rand() < 0.35,
    delay: rand() * 6,
    dur: 3 + rand() * 4,
  };
});
const ALL_STARS = [...STARS, ...HIGH_STARS];

/** A few brighter stars drawn as tiny four-point sparkles. */
const SPARKLES: [number, number, number][] = [
  [212, 300, 5],
  [905, 128, 4],
  [1500, 205, 5],
  [640, 470, 3.5],
  [1556, 520, 3.5],
  [372, 560, 3],
];

/** Tiny drifting "dust" marks, the scene's version of the reference's distant birds. */
const DUST: [number, number][] = [
  [196, 250],
  [1090, 172],
  [1566, 360],
  [470, 395],
];

export function Starfield() {
  return (
    <g className="starfield">
      {ALL_STARS.map((s, i) => (
        <circle
          key={i}
          cx={s.x}
          cy={s.y}
          r={s.r}
          fill="var(--fg)"
          opacity={s.r > 1.4 ? 0.95 : 0.7}
          className={s.twinkle ? 'twinkle' : undefined}
          style={
            s.twinkle
              ? { animationDelay: `${s.delay}s`, animationDuration: `${s.dur}s` }
              : undefined
          }
        />
      ))}
      {SPARKLES.map(([x, y, s], i) => (
        <path
          key={i}
          className="twinkle"
          style={{ animationDelay: `${i * 1.3}s`, animationDuration: '5s' }}
          d={`M${x},${y - s} Q${x},${y} ${x + s},${y} Q${x},${y} ${x},${y + s} Q${x},${y} ${x - s},${y} Q${x},${y} ${x},${y - s}Z`}
          fill="var(--fg)"
        />
      ))}
      {DUST.map(([x, y], i) => (
        <path
          key={i}
          d={`M${x},${y} q3,2.4 6,0 q3,2.4 6,0`}
          fill="none"
          stroke="var(--line-soft)"
          strokeWidth={1}
          strokeLinecap="round"
        />
      ))}
    </g>
  );
}
