import { DOTS, rng, wobblyCircle } from './stipple';

const CX = 1120;
const CY = 470;
const R = 230;
const TILT = -12;
const RINGS = [
  { rx: 300, kind: 'solid' as const },
  { rx: 316, kind: 'dense' as const },
  { rx: 332, kind: 'medium' as const },
  { rx: 352, kind: 'sparse' as const },
  { rx: 368, kind: 'medium' as const },
  { rx: 384, kind: 'solid' as const },
];
const RY_RATIO = 0.17;

const rand = rng(42);
const OUTLINE = wobblyCircle(CX, CY, R, rand, 1.6, 48);

/**
 * Crescent contour lines hugging the lower-right limb (the shadow side), like the dotted
 * contours under the reference's mountain ridge. Each line is the visible arc of a copy of
 * the disc shifted toward the light; they fade as they move inward.
 */
const CONTOURS = Array.from({ length: 11 }, (_, k) => ({
  cx: CX - (k + 1) * 9,
  cy: CY - (k + 1) * 6,
  opacity: 0.85 - k * 0.07,
  dash: k < 4 ? DOTS.dense : k < 8 ? DOTS.medium : DOTS.sparse,
}));

/** Sparse latitude texture across the lit side. */
const BANDS = Array.from({ length: 13 }, (_, i) => {
  const dy = -R + 30 + i * 33;
  const w = Math.sqrt(R * R - dy * dy) - 4;
  const y = CY + dy;
  const sag = 5 * (dy / R);
  return `M${CX - w},${y} Q${CX},${y + sag} ${CX + w},${y}`;
});

/** A few faint solid belts, like cloud bands on a gas giant. */
const BELTS = [-118, -52, 26, 96].map((dy, i) => {
  const w = Math.sqrt(R * R - dy * dy) - 6;
  const y = CY + dy;
  const amp = i % 2 ? 3 : -3;
  return `M${CX - w},${y} C${CX - w / 2},${y + amp} ${CX + w / 3},${y - amp} ${CX + w},${y + amp / 2}`;
});

function Ring({ rx, kind }: { rx: number; kind: 'solid' | keyof typeof DOTS }) {
  const solid = kind === 'solid';
  return (
    <ellipse
      cx={CX}
      cy={CY}
      rx={rx}
      ry={rx * RY_RATIO}
      fill="none"
      stroke="var(--line)"
      strokeWidth={solid ? 1.2 : 1.5}
      strokeDasharray={solid ? undefined : DOTS[kind]}
      strokeLinecap="round"
      opacity={solid ? 0.9 : 0.75}
    />
  );
}

export function Planet() {
  return (
    <g transform={`rotate(${TILT} ${CX} ${CY})`}>
      <defs>
        <clipPath id="planet-clip">
          <circle cx={CX} cy={CY} r={R - 1} />
        </clipPath>
        <clipPath id="ring-front">
          <rect x={CX - 420} y={CY} width={840} height={120} />
        </clipPath>
      </defs>

      {/* back half of the rings */}
      <g>
        {RINGS.map((r) => (
          <Ring key={r.rx} {...r} />
        ))}
      </g>

      {/* body */}
      <path d={OUTLINE} fill="var(--bg)" stroke="none" />
      <g clipPath="url(#planet-clip)" strokeLinecap="round" fill="none">
        {BANDS.map((d, i) => (
          <path
            key={i}
            d={d}
            stroke="var(--line)"
            strokeWidth={1.3}
            strokeDasharray={DOTS.airy}
            opacity={0.5}
          />
        ))}
        {CONTOURS.map((c, i) => (
          <circle
            key={i}
            cx={c.cx}
            cy={c.cy}
            r={R}
            stroke="var(--line)"
            strokeWidth={1.4}
            strokeDasharray={c.dash}
            opacity={c.opacity}
          />
        ))}
        {BELTS.map((d, i) => (
          <path key={i} d={d} stroke="var(--line-soft)" strokeWidth={1} />
        ))}
      </g>
      <path d={OUTLINE} fill="none" stroke="var(--line)" strokeWidth={1.6} />

      {/* front half of the rings, over the body */}
      <g clipPath="url(#ring-front)">
        {RINGS.map((r) => (
          <Ring key={r.rx} {...r} />
        ))}
      </g>
    </g>
  );
}
