import { DOTS } from './stipple';

/**
 * A first-generation NSX-style coupe converted into a spacecraft, seen from behind as it
 * flies away toward Earth: full-width taillight bar, rear wing, wide hips, and the wheels
 * turned into hover pods. Drawn in local coordinates centered on the rear deck.
 */
export function NsxCraft({
  x,
  y,
  scale = 1,
  angle = 0,
}: {
  x: number;
  y: number;
  scale?: number;
  angle?: number;
}) {
  const stroke = {
    stroke: 'var(--line)',
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
  } as const;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
      {/* hover-pod and engine glow */}
      <ellipse className="thrust" cx={-48} cy={23} rx={16} ry={5} fill="url(#thrust-glow)" />
      <ellipse className="thrust" cx={48} cy={23} rx={16} ry={5} fill="url(#thrust-glow)" />
      <circle className="thrust" cx={0} cy={12} r={26} fill="url(#thrust-glow)" />

      {/* tires, now hover pods */}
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
