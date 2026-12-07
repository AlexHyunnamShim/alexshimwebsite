import { DOTS, rng, wobblyCircle } from './stipple';

const rand = rng(11);

function Moon({
  cx,
  cy,
  r,
  craters,
}: {
  cx: number;
  cy: number;
  r: number;
  craters: [number, number, number][];
}) {
  const outline = wobblyCircle(cx, cy, r, rand, 0.8, 24);
  const id = `moon-${cx}`;
  const shade: string[] = [];
  for (let dy = -r + 4; dy < r - 2; dy += 4.5) {
    const w = Math.sqrt(r * r - dy * dy);
    shade.push(`M${cx + w * 0.15},${cy + dy} L${cx + w},${cy + dy}`);
  }
  return (
    <g>
      <defs>
        <clipPath id={id}>
          <circle cx={cx} cy={cy} r={r - 0.8} />
        </clipPath>
      </defs>
      <path d={outline} fill="var(--bg)" stroke="none" />
      <g clipPath={`url(#${id})`} fill="none" stroke="var(--line)" strokeLinecap="round">
        {shade.map((d, i) => (
          <path key={i} d={d} strokeWidth={1.2} strokeDasharray={DOTS.dense} opacity={0.75} />
        ))}
        {craters.map(([x, y, cr], i) => (
          <ellipse
            key={i}
            cx={cx + x}
            cy={cy + y}
            rx={cr}
            ry={cr * 0.8}
            strokeWidth={0.9}
            opacity={0.8}
          />
        ))}
      </g>
      <path d={outline} fill="none" stroke="var(--line)" strokeWidth={1.3} />
    </g>
  );
}

export function Moons() {
  return (
    <g>
      <Moon
        cx={560}
        cy={470}
        r={26}
        craters={[
          [-10, -8, 5],
          [6, 9, 3.5],
          [-3, 14, 2.2],
        ]}
      />
      <Moon cx={1488} cy={244} r={14} craters={[[-3, -2, 2.6]]} />
      {/* thin crescent */}
      <path
        d="M1594,300 a10,10 0 1,1 -6,18 a8,8 0 1,0 6,-18Z"
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.1}
        transform="translate(-60 -10)"
      />
    </g>
  );
}
