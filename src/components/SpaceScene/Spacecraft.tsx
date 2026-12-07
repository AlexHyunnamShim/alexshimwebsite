import { DOTS } from './stipple';

/** Small crew capsule with a lamp — the scene's version of the reference's lantern boat. */
export function Spacecraft({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
      {/* lamp glow */}
      <circle className="glow" cx={-37} cy={-16} r={30} fill="url(#lamp-glow)" />

      {/* antenna */}
      <g fill="none" stroke="var(--line)" strokeWidth={1}>
        <path d="M0,-31 L0,-46" />
        <path d="M-6,-52 q6,8 12,0" />
        <path d="M0,-48 l0,-3" />
      </g>

      {/* body */}
      <path
        d="M-34,22 L-20,-20 Q-12,-30 0,-31 Q12,-30 20,-20 L34,22 Z"
        fill="var(--bg)"
        stroke="var(--line)"
        strokeWidth={1.5}
      />
      {/* shading on the right flank */}
      <g
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.2}
        strokeDasharray={DOTS.dense}
        opacity={0.75}
      >
        {[14, 18, 22, 26].map((dx, i) => (
          <path key={dx} d={`M${dx - 1 - i},${-17 + i * 3} L${dx + 9},${20}`} />
        ))}
      </g>
      {/* panel seams */}
      <g fill="none" stroke="var(--line)" strokeWidth={1}>
        <path d="M-29,8 Q0,13 29,8" strokeDasharray={DOTS.medium} />
        <path d="M-24,-6 Q0,-1 24,-6" strokeDasharray={DOTS.medium} />
      </g>
      {/* window */}
      <circle cx={-7} cy={-9} r={6} fill="var(--bg)" stroke="var(--line)" strokeWidth={1.3} />
      <path d="M-10,-11 a3.5,3.5 0 0,1 4,-2" fill="none" stroke="var(--line)" strokeWidth={1} />
      {/* hatch, where the tether attaches */}
      <rect
        x={10}
        y={-6}
        width={9}
        height={17}
        rx={2.5}
        fill="var(--bg)"
        stroke="var(--line)"
        strokeWidth={1.1}
      />
      <circle cx={16} cy={3} r={1} fill="var(--line)" />
      {/* heat shield */}
      <path
        d="M-37,22 Q0,33 37,22 Q0,27 -37,22 Z"
        fill="var(--bg)"
        stroke="var(--line)"
        strokeWidth={1.4}
      />
      {/* thruster */}
      <path d="M-21,24 l-4,7 l8,0 z" fill="var(--bg)" stroke="var(--line)" strokeWidth={1} />
      <g fill="var(--line)" opacity={0.6}>
        <circle cx={-22} cy={36} r={0.8} />
        <circle cx={-20} cy={40} r={0.7} />
        <circle cx={-23} cy={43} r={0.6} />
      </g>

      {/* lamp arm and lamp */}
      <path d="M-27,-4 L-37,-12" stroke="var(--line)" strokeWidth={1.1} fill="none" />
      <circle cx={-37} cy={-16} r={3.2} fill="var(--glow)" stroke="var(--line)" strokeWidth={0.8} />
    </g>
  );
}
