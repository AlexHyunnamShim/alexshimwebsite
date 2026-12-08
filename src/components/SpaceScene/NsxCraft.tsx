import { DOTS } from './stipple';

const STROKE = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

/** The wheels, turned into hover pods; shared by both views. */
function Pods() {
  const stroke = STROKE;
  return (
    <>
      <ellipse className="thrust" cx={-48} cy={23} rx={16} ry={5} fill="url(#thrust-glow)" />
      <ellipse className="thrust" cx={48} cy={23} rx={16} ry={5} fill="url(#thrust-glow)" />
      {[-48, 48].map((cx) => (
        <g key={cx}>
          <rect
            x={cx - 10}
            y={-4}
            width={20}
            height={23}
            rx={4}
            fill="var(--bg)"
            {...stroke}
            strokeWidth={1.4}
          />
          <path
            d={`M${cx - 6},-1 L${cx - 6},16 M${cx},-1 L${cx},16 M${cx + 6},-1 L${cx + 6},16`}
            fill="none"
            {...stroke}
            strokeWidth={1.2}
            strokeDasharray={DOTS.dense}
            opacity={0.7}
          />
          <ellipse cx={cx} cy={20} rx={7} ry={1.6} fill="var(--glow)" opacity={0.9} />
        </g>
      ))}
    </>
  );
}

/**
 * A first-generation NSX-style coupe converted into a spacecraft, seen from behind as it
 * flies away: full-width taillight bar, rear wing, wide hips. Drawn around the origin.
 */
export function NsxRear() {
  const stroke = STROKE;
  return (
    <g>
      <Pods />
      <circle className="thrust" cx={0} cy={12} r={26} fill="url(#thrust-glow)" />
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
      <g fill="none" {...stroke} strokeWidth={1.1} strokeDasharray={DOTS.dense} opacity={0.6}>
        <path d="M8,-41 L16,-28" />
        <path d="M13,-40 L20,-28" />
      </g>
      {/* side mirrors */}
      <path d="M-31,-31 l-7,-1 l0,3 l6,1 Z" fill="var(--bg)" {...stroke} strokeWidth={1} />
      <path d="M31,-31 l7,-1 l0,3 l-6,1 Z" fill="var(--bg)" {...stroke} strokeWidth={1} />

      {/* body: wide hips over the pods */}
      <path
        d="M-61,-4 Q-62,-16 -54,-22 L-38,-26 L38,-26 L54,-22 Q62,-16 61,-4 L57,8 L-57,8 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.5}
      />
      {/* shading down the right hip */}
      <g fill="none" {...stroke} strokeWidth={1.2} strokeDasharray={DOTS.dense} opacity={0.65}>
        <path d="M50,-21 L53,6" />
        <path d="M54,-19 L56,4" />
        <path d="M58,-15 L58.5,1" />
      </g>

      {/* full-width taillight bar */}
      <rect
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

      {/* bumper, plate recess and diffuser */}
      <path d="M-56,-8 L56,-8" fill="none" {...stroke} strokeWidth={1} />
      <rect x={-12} y={-6} width={24} height={9} rx={1.5} fill="none" {...stroke} strokeWidth={1} />
      <path
        d="M-36,8 L-33,15 L33,15 L36,8 M-22,8 l-2,7 M-10,8 l-1,7 M10,8 l1,7 M22,8 l2,7"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.1}
      />
      {/* twin engines where the exhausts were */}
      <circle cx={-16} cy={11} r={2.6} fill="var(--glow)" {...stroke} strokeWidth={0.8} />
      <circle cx={16} cy={11} r={2.6} fill="var(--glow)" {...stroke} strokeWidth={0.8} />

      {/* rear wing on two uprights */}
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
      <path d="M-56,-40 L-56,-31 M56,-40 L56,-31" fill="none" {...stroke} strokeWidth={1.4} />
    </g>
  );
}

/**
 * The same craft seen from the front as it flies home: pop-up headlights raised and lit,
 * big windshield, low pointed nose with clear corner lights and a lower intake.
 */
export function NsxFront() {
  const stroke = STROKE;
  return (
    <g>
      {/* headlight beams toward the viewer */}
      <ellipse className="thrust" cx={-27} cy={-22} rx={20} ry={12} fill="url(#thrust-glow)" />
      <ellipse className="thrust" cx={27} cy={-22} rx={20} ry={12} fill="url(#thrust-glow)" />
      <Pods />

      {/* cabin and windshield */}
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
      <g fill="none" {...stroke} strokeWidth={1.1} strokeDasharray={DOTS.dense} opacity={0.6}>
        <path d="M-12,-39 L-20,-26" />
        <path d="M-6,-40 L-14,-25" />
      </g>
      <path d="M-31,-28 l-7,-1 l0,3 l6,1 Z" fill="var(--bg)" {...stroke} strokeWidth={1} />
      <path d="M31,-28 l7,-1 l0,3 l-6,1 Z" fill="var(--bg)" {...stroke} strokeWidth={1} />

      {/* body: low nose, fenders over the pods */}
      <path
        d="M-61,-2 Q-62,-12 -54,-17 L-40,-21 Q0,-25 40,-21 L54,-17 Q62,-12 61,-2 L57,8 L-57,8 Z"
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.5}
      />
      {/* hood creases */}
      <path
        d="M-14,-22 Q-10,-12 -6,-6 M14,-22 Q10,-12 6,-6"
        fill="none"
        {...stroke}
        strokeWidth={0.9}
        opacity={0.7}
      />
      <g fill="none" {...stroke} strokeWidth={1.2} strokeDasharray={DOTS.dense} opacity={0.65}>
        <path d="M50,-16 L53,6" />
        <path d="M54,-14 L56,4" />
        <path d="M58,-11 L58.5,1" />
      </g>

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

      {/* clear corner lights in the bumper */}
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

      {/* lower intake and lip */}
      <rect
        x={-24}
        y={-3}
        width={48}
        height={8}
        rx={2.5}
        fill="var(--bg)"
        {...stroke}
        strokeWidth={1.1}
      />
      <path
        d="M-20,0 L20,0 M-20,2.6 L20,2.6"
        fill="none"
        {...stroke}
        strokeWidth={1}
        strokeDasharray={DOTS.dense}
      />
      <path d="M-52,10 Q0,14 52,10" fill="none" {...stroke} strokeWidth={1.2} />
    </g>
  );
}
