import { DOTS } from './stipple';

/*
 * A first-generation NSX-style coupe rebuilt as a spacecraft. The silhouette keeps the car
 * (wide hips, long cabin, full-width taillight, pop-up headlights); the hardware is a ship's:
 * outboard thruster nacelles on stub wings, a triple main engine, a dorsal fin, RCS jets and
 * nav lights. Drawn around the origin, about 160 wide.
 *
 * Class names drive the level of detail as the craft shrinks into the distance (see
 * SpaceScene.css): `craft-fine` goes first, then `craft-detail` and `craft-glow`, so a far
 * craft is a crisp outline with its lights instead of a smudge of tiny marks.
 */

const STROKE = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** Stub wings and outboard thruster nacelles; shared by both views. */
function Nacelles({ front }: { front: boolean }) {
  const stroke = STROKE;
  return (
    <>
      {[-1, 1].map((side) => {
        const cx = side * 74;
        return (
          <g key={side}>
            {/* exhaust plume (rear) or intake glow (front) */}
            <ellipse
              className="thrust craft-glow"
              cx={cx}
              cy={front ? 0 : 24}
              rx={front ? 9 : 13}
              ry={front ? 9 : 6}
              fill="url(#thrust-glow)"
            />
            {/* stub wing, swept down to the nacelle */}
            <path
              d={`M${side * 58},-15 L${side * 66},-12 L${side * 66},0 L${side * 57},2 Z`}
              fill="var(--bg)"
              {...stroke}
              strokeWidth={1.2}
            />
            <path
              className="craft-fine"
              d={`M${side * 60},-11 L${side * 65},-9.5 M${side * 60},-6 L${side * 65},-5`}
              fill="none"
              {...stroke}
              strokeWidth={0.7}
            />
            {/* nacelle body */}
            <rect
              x={cx - 8}
              y={-20}
              width={16}
              height={34}
              rx={7}
              fill="var(--bg)"
              {...stroke}
              strokeWidth={1.4}
            />
            <path
              className="craft-detail"
              d={`M${cx - 8},-12 h16 M${cx - 8},7 h16`}
              fill="none"
              {...stroke}
              strokeWidth={0.8}
            />
            {front ? (
              // intake fan, facing us
              <g className="craft-detail">
                <circle cx={cx} cy={-2} r={5.4} fill="var(--bg)" {...stroke} strokeWidth={1} />
                <path
                  d={Array.from({ length: 6 }, (_, i) => {
                    const a = (i / 6) * Math.PI * 2;
                    return `M${cx},-2 L${(cx + Math.cos(a) * 4.8).toFixed(2)},${(-2 + Math.sin(a) * 4.8).toFixed(2)}`;
                  }).join(' ')}
                  fill="none"
                  {...stroke}
                  strokeWidth={0.6}
                />
                <circle cx={cx} cy={-2} r={1.4} fill="var(--line)" />
              </g>
            ) : (
              // ribbed nozzle at the back
              <g className="craft-detail">
                <path
                  d={`M${cx - 4},-8 v14 M${cx},-8 v14 M${cx + 4},-8 v14`}
                  fill="none"
                  {...stroke}
                  strokeWidth={1}
                  strokeDasharray={DOTS.dense}
                  opacity={0.7}
                />
              </g>
            )}
            <path
              d={`M${cx - 6},14 L${cx - 7.5},19 L${cx + 7.5},19 L${cx + 6},14`}
              fill="var(--bg)"
              {...stroke}
              strokeWidth={1.1}
            />
            <ellipse cx={cx} cy={19} rx={6.4} ry={1.5} fill="var(--glow)" opacity={0.9} />
            {/* nav light on the nacelle tip: red to port, white to starboard */}
            <circle
              className="blink"
              cx={cx + side * 3}
              cy={-20}
              r={1.7}
              fill={side < 0 ? 'var(--tail)' : 'var(--glow)'}
            />
          </g>
        );
      })}
    </>
  );
}

/** Dorsal fin with an antenna light; shared by both views. */
function Fin({ top }: { top: number }) {
  return (
    <g>
      <path
        d={`M-3,${top + 2} L-1.5,${top - 12} L1.5,${top - 12} L3,${top + 2} Z`}
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.1}
      />
      <path
        className="craft-fine"
        d={`M0,${top - 12} v-6`}
        fill="none"
        {...STROKE}
        strokeWidth={0.7}
      />
      <circle className="blink" cx={0} cy={top - 19} r={1.3} fill="var(--glow)" />
    </g>
  );
}

/** Four-nozzle reaction-control cluster. */
function Rcs({ x, y }: { x: number; y: number }) {
  return (
    <g className="craft-fine" fill="var(--bg)" {...STROKE} strokeWidth={0.7}>
      <rect x={x - 2.4} y={y - 2.4} width={4.8} height={4.8} rx={1} />
      <path
        d={`M${x},${y - 2.4} v-1.6 M${x},${y + 2.4} v1.6 M${x - 2.4},${y} h-1.6 M${x + 2.4},${y} h1.6`}
      />
    </g>
  );
}

/** Seen from behind as it flies away: taillight bar, triple main engine, rear wing. */
export function NsxRear() {
  const stroke = STROKE;
  return (
    <g>
      <Nacelles front={false} />
      <circle className="thrust craft-glow" cx={0} cy={16} r={28} fill="url(#thrust-glow)" />
      <Fin top={-47} />

      {/* cabin and long rear glass */}
      <path
        d="M-31,-25 L-22,-44 Q0,-50 22,-44 L31,-25 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.4}
      />
      <path
        d="M-25,-27 L-18,-41 Q0,-45.5 18,-41 L25,-27 Z"
        fill="none"
        {...stroke}
        strokeWidth={1}
      />
      {/* engine-bay louvers under the glass */}
      <path
        className="craft-fine"
        d="M-16,-38 h32 M-18,-35 h36 M-20,-32 h40 M-21.5,-29 h43"
        fill="none"
        {...stroke}
        strokeWidth={0.6}
        opacity={0.7}
      />
      <g
        className="craft-fine"
        fill="none"
        {...stroke}
        strokeWidth={1.1}
        strokeDasharray={DOTS.dense}
        opacity={0.6}
      >
        <path d="M8,-41 L16,-28" />
        <path d="M13,-40 L20,-28" />
      </g>

      {/* body: wide hips */}
      <path
        d="M-61,-4 Q-62,-16 -54,-22 L-38,-26 L38,-26 L54,-22 Q62,-16 61,-4 L57,8 L-57,8 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.5}
      />
      {/* hull panel seams */}
      <path
        className="craft-detail"
        d="M-58,-4 L58,-4 M-42,-26 L-44,-8 M42,-26 L44,-8"
        fill="none"
        {...stroke}
        strokeWidth={0.7}
        opacity={0.75}
      />
      <g
        className="craft-fine"
        fill="none"
        {...stroke}
        strokeWidth={1.2}
        strokeDasharray={DOTS.dense}
        opacity={0.65}
      >
        <path d="M50,-21 L53,6" />
        <path d="M54,-19 L56,4" />
        <path d="M58,-15 L58.5,1" />
      </g>
      <Rcs x={-52} y={-16} />
      <Rcs x={52} y={-16} />

      {/* full-width taillight bar */}
      <rect
        className="craft-glow"
        x={-50}
        y={-20}
        width={100}
        height={7.5}
        rx={2}
        fill="var(--tail)"
        opacity={0.28}
        filter="url(#tail-blur)"
      />
      <rect
        className="taillight"
        x={-50}
        y={-20}
        width={100}
        height={7.5}
        rx={2}
        fill="var(--tail)"
        fillOpacity={0.55}
        {...stroke}
        strokeWidth={1.2}
      />
      <path
        className="craft-detail"
        d="M-34,-20 v7.5 M-20,-20 v7.5 M20,-20 v7.5 M34,-20 v7.5"
        fill="none"
        {...stroke}
        strokeWidth={0.9}
      />
      <rect
        x={-7}
        y={-19}
        width={14}
        height={5.5}
        rx={1}
        fill="var(--bg)"
        {...stroke}
        strokeWidth={0.9}
      />

      {/* registration plate */}
      <rect
        x={-13}
        y={-10}
        width={26}
        height={8}
        rx={1.5}
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1}
      />
      <text
        className="craft-detail"
        x={0}
        y={-4}
        textAnchor="middle"
        fontFamily="'IBM Plex Mono', monospace"
        fontSize={5.4}
        letterSpacing={0.8}
        fill="var(--fg)"
      >
        ALEX
      </text>

      {/* triple main engine where the diffuser was */}
      <path d="M-36,8 L-33,12 L33,12 L36,8" fill="var(--bg)" {...stroke} strokeWidth={1.1} />
      {[-18, 0, 18].map((x) => (
        <g key={x}>
          <path
            d={`M${x - 5},12 L${x - 7.5},20 L${x + 7.5},20 L${x + 5},12 Z`}
            fill="var(--bg)"
            {...stroke}
            strokeWidth={1.1}
          />
          <path
            className="craft-fine"
            d={`M${x - 6},16 h12`}
            fill="none"
            {...stroke}
            strokeWidth={0.6}
          />
          <ellipse cx={x} cy={20} rx={6.2} ry={1.6} fill="var(--glow)" />
        </g>
      ))}

      {/* rear wing, now a stabilizer with swept end plates */}
      <path d="M-28,-34 L-26,-26 M28,-34 L26,-26" fill="none" {...stroke} strokeWidth={1.2} />
      <rect
        x={-56}
        y={-37.5}
        width={112}
        height={4}
        rx={1.6}
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.3}
      />
      <path
        d="M-56,-42 L-58,-30 L-54,-31 Z M56,-42 L58,-30 L54,-31 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.2}
      />
    </g>
  );
}

/** Seen from the front as it flies home: pop-up headlights lit, canards, sensor nose. */
export function NsxFront() {
  const stroke = STROKE;
  return (
    <g>
      {/* headlight beams toward the viewer */}
      <ellipse
        className="thrust craft-glow"
        cx={-27}
        cy={-24}
        rx={20}
        ry={12}
        fill="url(#thrust-glow)"
      />
      <ellipse
        className="thrust craft-glow"
        cx={27}
        cy={-24}
        rx={20}
        ry={12}
        fill="url(#thrust-glow)"
      />
      <Nacelles front />
      <Fin top={-45} />

      {/* cabin and windshield with a HUD frame */}
      <path
        d="M-31,-22 L-21,-42 Q0,-47 21,-42 L31,-22 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.4}
      />
      <path
        d="M-26,-24 L-18,-39.5 Q0,-43.5 18,-39.5 L26,-24 Z"
        fill="none"
        {...stroke}
        strokeWidth={1}
      />
      <g className="craft-fine" fill="none" {...stroke} strokeWidth={0.7} opacity={0.8}>
        <path d="M-6,-34 h-3 v3 M6,-34 h3 v3 M-6,-27 h-3 v-3 M6,-27 h3 v-3" />
        <circle cx={0} cy={-30.5} r={1.2} />
      </g>
      <g
        className="craft-fine"
        fill="none"
        {...stroke}
        strokeWidth={1.1}
        strokeDasharray={DOTS.dense}
        opacity={0.6}
      >
        <path d="M-12,-39 L-20,-26" />
        <path d="M-6,-40 L-14,-25" />
      </g>

      {/* body: low nose */}
      <path
        d="M-61,-2 Q-62,-12 -54,-17 L-40,-21 Q0,-25 40,-21 L54,-17 Q62,-12 61,-2 L57,8 L-57,8 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.5}
      />
      <path
        className="craft-detail"
        d="M-14,-22 Q-10,-12 -6,-6 M14,-22 Q10,-12 6,-6 M-42,-20 L-44,-4 M42,-20 L44,-4"
        fill="none"
        {...stroke}
        strokeWidth={0.8}
        opacity={0.7}
      />
      <g
        className="craft-fine"
        fill="none"
        {...stroke}
        strokeWidth={1.2}
        strokeDasharray={DOTS.dense}
        opacity={0.65}
      >
        <path d="M50,-16 L53,6" />
        <path d="M54,-14 L56,4" />
        <path d="M58,-11 L58.5,1" />
      </g>
      <Rcs x={-51} y={-11} />
      <Rcs x={51} y={-11} />

      {/* pop-up headlights, raised and lit */}
      {[-1, 1].map((side) => (
        <g key={side}>
          <rect
            x={side < 0 ? -36 : 18}
            y={-28.5}
            width={18}
            height={8}
            rx={1.5}
            fill="var(--bg)"
            {...stroke}
            strokeWidth={1.2}
          />
          <rect
            x={side < 0 ? -34 : 20}
            y={-27}
            width={14}
            height={4.6}
            rx={1}
            fill="var(--glow)"
            className="headlight"
          />
        </g>
      ))}

      {/* sensor dome in the nose */}
      <path d="M-6,-8 a6,4.5 0 0,1 12,0 Z" fill="var(--bg)" {...stroke} strokeWidth={1} />
      <circle cx={0} cy={-10} r={1.4} fill="var(--tail)" className="blink" />

      {/* clear corner lights */}
      <rect
        x={-53}
        y={-10}
        width={20}
        height={3.6}
        rx={1.4}
        fill="var(--glow)"
        fillOpacity={0.35}
        {...stroke}
        strokeWidth={0.9}
      />
      <rect
        x={33}
        y={-10}
        width={20}
        height={3.6}
        rx={1.4}
        fill="var(--glow)"
        fillOpacity={0.35}
        {...stroke}
        strokeWidth={0.9}
      />

      {/* lower intake, lip and canards */}
      <rect
        x={-24}
        y={-1}
        width={48}
        height={7}
        rx={2.5}
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.1}
      />
      <path
        className="craft-fine"
        d="M-20,1.6 L20,1.6 M-20,4 L20,4"
        fill="none"
        {...stroke}
        strokeWidth={1}
        strokeDasharray={DOTS.dense}
      />
      <path d="M-52,10 Q0,14 52,10" fill="none" {...stroke} strokeWidth={1.2} />
      <path
        d="M-40,9 L-50,15 L-34,12 Z M40,9 L50,15 L34,12 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1}
      />
    </g>
  );
}
