import { PLANETS_BY_ID } from './planetData';
import { Spin } from './Spin';
import { DOTS, type Pt, jitter, rng, smoothPath, wobblyCircle } from './stipple';

const { x: CX, y: CY, r: R } = PLANETS_BY_ID.earth;

const rand = rng(42);
const OUTLINE = wobblyCircle(CX, CY, R, rand, 1.6, 48);

/** Shape in Earth-radius units, mapped onto the disc with a little hand-drawn wobble. */
function land(shape: [number, number][]) {
  const pts: Pt[] = shape.map(([x, y]) => [CX + x * R, CY + y * R]);
  return smoothPath(jitter(pts, 3, rand), true);
}

// The Americas, facing us, with a sliver of West Africa and Europe on the far limb.
const AMERICAS = land([
  [-0.62, -0.62],
  [-0.4, -0.74],
  [-0.15, -0.78],
  [0.05, -0.7],
  [0.02, -0.58],
  [0.12, -0.52],
  [0.08, -0.42],
  [-0.02, -0.36],
  [-0.05, -0.24],
  [-0.1, -0.14],
  [-0.06, -0.06],
  [0.0, 0.04],
  [0.12, 0.06],
  [0.26, 0.14],
  [0.36, 0.22],
  [0.32, 0.36],
  [0.22, 0.5],
  [0.12, 0.66],
  [0.04, 0.8],
  [0.0, 0.7],
  [0.02, 0.52],
  [-0.06, 0.36],
  [-0.1, 0.22],
  [-0.08, 0.1],
  [-0.14, 0.0],
  [-0.22, -0.08],
  [-0.32, -0.2],
  [-0.44, -0.3],
  [-0.52, -0.42],
  [-0.6, -0.5],
]);
const GREENLAND = land([
  [0.12, -0.86],
  [0.26, -0.86],
  [0.3, -0.76],
  [0.2, -0.66],
  [0.12, -0.74],
]);
const OLD_WORLD = land([
  [0.66, -0.56],
  [0.8, -0.5],
  [0.86, -0.3],
  [0.96, -0.1],
  [0.94, 0.2],
  [0.82, 0.34],
  [0.74, 0.16],
  [0.66, 0.02],
  [0.7, -0.2],
  [0.6, -0.36],
]);

/** A snowy mountain range along western North America: somewhere to ride. */
const PEAKS = Array.from({ length: 5 }, (_, i) => {
  const t = i / 4;
  const bx = CX + (-0.47 + 0.26 * t) * R;
  const by = CY + (-0.5 + 0.21 * t) * R;
  const h = 11 + (i % 2) * 4;
  return {
    body: `M${bx - 8},${by} L${bx},${by - h} L${bx + 8},${by} Z`,
    cap: `M${bx - 3.4},${by - h + 4.3} L${bx - 1},${by - h + 2.6} L${bx + 1},${by - h + 4.2} L${bx + 3.4},${by - h + 4.3}`,
  };
});

/** Thin cloud swirls drawn over land and sea. */
const CLOUDS = [
  `M${CX - 190},${CY - 60} C${CX - 120},${CY - 92} ${CX - 40},${CY - 40} ${CX + 40},${CY - 70}`,
  `M${CX - 80},${CY + 120} C${CX - 20},${CY + 96} ${CX + 60},${CY + 140} ${CX + 140},${CY + 110}`,
  `M${CX + 60},${CY - 150} c30,-16 70,-4 90,14`,
  `M${CX - 150},${CY + 40} c24,-10 52,-6 66,8`,
  `M${CX + 110},${CY + 30} c18,-14 50,-12 62,4 c-14,10 -34,8 -40,-2`,
];

/** Crescent contours hugging the night side (lower right), fading inward. */
const CONTOURS = Array.from({ length: 11 }, (_, k) => ({
  cx: CX - (k + 1) * 9,
  cy: CY - (k + 1) * 6,
  opacity: 0.85 - k * 0.07,
  dash: k < 4 ? DOTS.dense : k < 8 ? DOTS.medium : DOTS.sparse,
}));

export function Earth() {
  return (
    <g>
      <defs>
        <clipPath id="earth-clip">
          <circle cx={CX} cy={CY} r={R - 1} />
        </clipPath>
        <pattern id="land-dots" width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="0.75" fill="var(--line)" />
        </pattern>
      </defs>

      {/* atmosphere */}
      <circle
        cx={CX}
        cy={CY}
        r={R + 9}
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.3}
        strokeDasharray={DOTS.medium}
        strokeLinecap="round"
        opacity={0.55}
      />
      <circle
        cx={CX}
        cy={CY}
        r={R + 18}
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.2}
        strokeDasharray={DOTS.airy}
        strokeLinecap="round"
        opacity={0.35}
      />

      <path d={OUTLINE} fill="var(--bg)" stroke="none" />
      <g clipPath="url(#earth-clip)" strokeLinecap="round" strokeLinejoin="round">
        <circle cx={CX} cy={CY} r={R} fill="var(--tint-ocean)" fillOpacity={0.16} />
        <Spin id="earth" cx={CX} cy={CY} r={R}>
          {[AMERICAS, GREENLAND, OLD_WORLD].map((d, i) => (
            <path key={`tint-${i}`} d={d} fill="var(--tint-land)" fillOpacity={0.3} stroke="none" />
          ))}
          {[AMERICAS, GREENLAND, OLD_WORLD].map((d, i) => (
            <path
              key={i}
              d={d}
              fill="url(#land-dots)"
              fillOpacity={0.55}
              stroke="var(--line)"
              strokeWidth={1.2}
            />
          ))}
          {PEAKS.map((p, i) => (
            <g key={i}>
              <path d={p.body} fill="var(--bg)" stroke="var(--line)" strokeWidth={1.1} />
              <path d={p.cap} fill="none" stroke="var(--line)" strokeWidth={1} />
            </g>
          ))}
          <g fill="none" stroke="var(--line)">
            {CLOUDS.map((d, i) => (
              <g key={i}>
                <path d={d} stroke="var(--bg)" strokeWidth={4} />
                <path d={d} strokeWidth={1.1} opacity={0.8} />
              </g>
            ))}
          </g>
        </Spin>
        <g fill="none" stroke="var(--line)">
          {CONTOURS.map((c, i) => (
            <circle
              key={i}
              cx={c.cx}
              cy={c.cy}
              r={R}
              strokeWidth={1.4}
              strokeDasharray={c.dash}
              opacity={c.opacity}
            />
          ))}
        </g>
      </g>
      <path d={OUTLINE} fill="none" stroke="var(--line)" strokeWidth={1.6} />
    </g>
  );
}
