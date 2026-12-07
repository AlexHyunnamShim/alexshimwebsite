/**
 * A floating astronaut drawn in local coordinates whose origin is the waist,
 * where the tether attaches; the sway animation pivots around that point.
 */
function Limb({ d }: { d: string }) {
  return (
    <>
      <path d={d} fill="none" stroke="var(--line)" strokeWidth={6.6} strokeLinecap="round" />
      <path d={d} fill="none" stroke="var(--bg)" strokeWidth={4.2} strokeLinecap="round" />
    </>
  );
}

export function Astronaut({ x, y, angle = -18 }: { x: number; y: number; angle?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`} strokeLinejoin="round">
      <g className="astronaut-sway">
        {/* back arm and back leg */}
        <Limb d="M-6,-19 C-15,-15 -19,-8 -18,-1" />
        <Limb d="M-4,-3 C-7,6 -4,13 -9,21" />
        {/* backpack */}
        <rect
          x={-14}
          y={-24}
          width={8}
          height={18}
          rx={2}
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth={1.2}
        />
        {/* torso */}
        <rect
          x={-8}
          y={-25}
          width={16}
          height={22}
          rx={5}
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth={1.3}
        />
        <rect
          x={-3.5}
          y={-19}
          width={8}
          height={5}
          rx={1}
          fill="none"
          stroke="var(--line)"
          strokeWidth={0.9}
        />
        <circle cx={-1.5} cy={-9} r={0.9} fill="var(--line)" />
        <circle cx={1.8} cy={-9} r={0.9} fill="var(--line)" />
        {/* front leg and reaching arm */}
        <Limb d="M4,-3 C8,4 14,9 13,18" />
        <Limb d="M6,-20 C14,-23 21,-27 25,-33" />
        {/* boots and gloves */}
        <rect
          x={-13}
          y={20}
          width={8}
          height={5}
          rx={2}
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth={1.1}
        />
        <rect
          x={9}
          y={17}
          width={8}
          height={5}
          rx={2}
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth={1.1}
        />
        <circle
          cx={25.5}
          cy={-34}
          r={2.6}
          fill="var(--bg)"
          stroke="var(--line)"
          strokeWidth={1.1}
        />
        <circle cx={-18} cy={0.5} r={2.6} fill="var(--bg)" stroke="var(--line)" strokeWidth={1.1} />
        {/* helmet */}
        <circle cx={0} cy={-34} r={10} fill="var(--bg)" stroke="var(--line)" strokeWidth={1.4} />
        <ellipse
          cx={2.4}
          cy={-34}
          rx={6.4}
          ry={5.2}
          fill="rgba(245,233,200,0.12)"
          stroke="var(--line)"
          strokeWidth={1.1}
        />
        <path
          d="M-0.5,-37 a4,4 0 0,1 4,-1.6"
          fill="none"
          stroke="var(--line)"
          strokeWidth={0.9}
          strokeLinecap="round"
        />
      </g>
    </g>
  );
}
