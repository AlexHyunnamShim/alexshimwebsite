import { DOTS } from './stipple';

/*
 * The ship: a retro racing spacecraft, drawn in the scene's dotted line art. Its language comes
 * from a red racer concept sketch Alex picked as reference (a long needle nose, twin chrome jet
 * pods with coloured bands and cone spinners, a high rear wing on struts, a low swept front wing
 * in racing livery), redrawn as an original design rather than traced.
 *
 * Four views share one set of proportions (docs/prototypes/planet-landings/v3/ship-views.png):
 *   front  parked on the Moon, coming home       ~170 wide about (0, 0), pads at y = 22
 *   rear   flying away                           the same box
 *   side   parked on a world it landed on        ~210 long, facing right, pads at y = 34
 *   top    the reference sheet only
 *
 * Class names drive the level of detail as the ship shrinks (see SpaceScene.css): `craft-fine`
 * goes first, then `craft-detail` and `craft-glow`.
 */

/** PROTOTYPE (Alex's call): the racing number and markings. No flag until picked. */
const LIVERY = { number: '01' };

const STROKE = {
  stroke: 'var(--line)',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;
const NONE = { ...STROKE, fill: 'none' } as const;
/** the hull's red, kept to a low wash under the linework like the planets' tints */
const HULL = { fill: 'var(--tail)', fillOpacity: 0.16 } as const;
const BAND = 'var(--tint-neptune)';

/* ---------- head-on views (front and rear share the frame) ---------- */

/** A jet pod seen end-on: chrome ring, coloured band, then the spinner (front) or nozzle (rear). */
function PodEnd({ x, front }: { x: number; front: boolean }) {
  return (
    <g>
      <ellipse
        className="thrust craft-glow"
        cx={x}
        cy={front ? -2 : 4}
        rx={front ? 12 : 20}
        ry={front ? 12 : 12}
        fill="url(#thrust-glow)"
      />
      <circle cx={x} cy={-2} r={17} fill="var(--bg)" {...STROKE} strokeWidth={1.4} />
      <circle
        className="craft-detail"
        cx={x}
        cy={-2}
        r={14.6}
        fill="none"
        stroke={BAND}
        strokeWidth={2.6}
        opacity={0.75}
      />
      <circle cx={x} cy={-2} r={11.5} {...NONE} strokeWidth={1} />
      {front ? (
        // the cone spinner, point towards us
        <g className="craft-detail">
          <circle cx={x} cy={-2} r={6.5} fill="var(--bg)" {...STROKE} strokeWidth={1} />
          <path
            d={Array.from({ length: 8 }, (_, i) => {
              const a = (i / 8) * Math.PI * 2;
              return `M${x},-2 L${(x + Math.cos(a) * 6.5).toFixed(2)},${(-2 + Math.sin(a) * 6.5).toFixed(2)}`;
            }).join(' ')}
            {...NONE}
            strokeWidth={0.6}
            opacity={0.7}
          />
          <circle cx={x - 1.6} cy={-3.6} r={1.3} fill="var(--fg)" />
        </g>
      ) : (
        // the nozzle, lit
        <g>
          <circle cx={x} cy={-2} r={8} fill="var(--glow)" fillOpacity={0.5} />
          <circle
            className="craft-fine"
            cx={x}
            cy={-2}
            r={8}
            {...NONE}
            strokeWidth={0.8}
            strokeDasharray={DOTS.dense}
          />
          <circle cx={x} cy={-2} r={3.4} fill="var(--glow)" />
        </g>
      )}
      {/* the chrome's highlight */}
      <path
        className="craft-fine"
        d={`M${x - 12},${-12} A15.5 15.5 0 0 1 ${x + 2},${-17.4}`}
        {...NONE}
        stroke="var(--fg)"
        strokeWidth={1}
        opacity={0.8}
      />
      {/* pylon to the hull */}
      <path
        d={`M${x - Math.sign(x) * 15},-8 L${Math.sign(x) * 24},-12 L${Math.sign(x) * 22},0 L${x - Math.sign(x) * 16},2`}
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.1}
      />
    </g>
  );
}

/** The high rear wing on its struts, with endplates; seen end-on. */
function RearWing({ y = -46, number = false }: { y?: number; number?: boolean }) {
  return (
    <g>
      <path d={`M-12,${y + 8} L-10,-24 M12,${y + 8} L10,-24`} {...NONE} strokeWidth={1.2} />
      <rect
        x={-64}
        y={y}
        width={128}
        height={7}
        rx={2}
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.3}
      />
      <rect x={-64} y={y} width={128} height={7} rx={2} {...HULL} />
      {[-1, 1].map((s) => (
        <g key={s}>
          <path
            d={`M${s * 62},${y - 9} L${s * 68},${y - 9} L${s * 68},${y + 15} L${s * 62},${y + 12} Z`}
            fill="var(--bg)"
            {...STROKE}
            strokeWidth={1.2}
          />
          <circle
            className="blink"
            cx={s * 68}
            cy={y - 9}
            r={1.7}
            fill={s < 0 ? 'var(--tail)' : 'var(--glow)'}
          />
        </g>
      ))}
      {number && (
        <text
          className="craft-detail"
          x={0}
          y={y + 5.8}
          textAnchor="middle"
          fontFamily="var(--font-mono)"
          fontSize={6.5}
          fontWeight={600}
          fill="var(--fg)"
        >
          {LIVERY.number}
        </text>
      )}
    </g>
  );
}

/** The low front wing, swept forward under the nose, in white with two red stripes. */
function FrontWing() {
  return (
    <g>
      <path
        d="M-80,9 L-24,6 L24,6 L80,9 L78,14 L-78,14 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.2}
      />
      <path d="M-80,9 L-24,6 L24,6 L80,9 L78,14 L-78,14 Z" fill="var(--fg)" fillOpacity={0.12} />
      <path
        className="craft-detail"
        d="M60,7.4 L59,13.6 M65,7.8 L64,13.8 M-60,7.4 L-59,13.6 M-65,7.8 L-64,13.8"
        {...NONE}
        stroke="var(--tail)"
        strokeWidth={1.6}
      />
      {[-1, 1].map((s) => (
        <path
          key={s}
          d={`M${s * 80},9 L${s * 82},2 L${s * 82},16 L${s * 78},14`}
          fill="var(--bg)"
          {...STROKE}
          strokeWidth={1}
        />
      ))}
    </g>
  );
}

/** Landing legs and pads, folded down. */
function Legs({ pad = 22 }: { pad?: number }) {
  return (
    <g className="craft-detail" {...NONE} strokeWidth={1.1}>
      {[-1, 1].map((s) => (
        <g key={s}>
          <path d={`M${s * 18},12 L${s * 30},${pad} M${s * 46},14 L${s * 44},${pad}`} />
          <path d={`M${s * 26},${pad} h${s * 9} M${s * 40},${pad} h${s * 8}`} strokeWidth={1.6} />
        </g>
      ))}
    </g>
  );
}

/** The hull seen end-on, under its canopy bubble. */
function HullEnd({ front }: { front: boolean }) {
  const hull = 'M-26,-10 Q-27,-24 -14,-29 L14,-29 Q27,-24 26,-10 L20,12 L-20,12 Z';
  return (
    <g>
      <path d={hull} fill="var(--bg)" {...STROKE} strokeWidth={1.4} />
      <path d={hull} {...HULL} />
      {/* canopy bubble */}
      <path
        d="M-14,-28 Q-15,-42 0,-43 Q15,-42 14,-28 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.3}
      />
      <path
        className="craft-fine"
        d="M-9,-31 Q-10,-39 -2,-40"
        {...NONE}
        stroke="var(--fg)"
        strokeWidth={1}
        opacity={0.8}
      />
      {front ? (
        <g>
          {/* the needle nose, coming straight at us */}
          <circle cx={0} cy={-8} r={7} fill="var(--bg)" {...STROKE} strokeWidth={1.2} />
          <circle cx={0} cy={-8} r={2.2} fill="var(--fg)" />
          <path
            className="craft-detail"
            d="M-20,2 h12 M8,2 h12"
            {...NONE}
            strokeWidth={1}
            strokeDasharray={DOTS.dense}
          />
          {/* headlamps */}
          <ellipse className="headlight" cx={-16} cy={-14} rx={3.2} ry={1.6} fill="var(--glow)" />
          <ellipse className="headlight" cx={16} cy={-14} rx={3.2} ry={1.6} fill="var(--glow)" />
        </g>
      ) : (
        <g>
          {/* full-width taillight and the centre engine */}
          <rect x={-22} y={-18} width={44} height={3.6} rx={1.8} fill="var(--tail)" />
          <circle cx={0} cy={0} r={7} fill="var(--bg)" {...STROKE} strokeWidth={1.2} />
          <circle cx={0} cy={0} r={4.4} fill="var(--glow)" fillOpacity={0.7} />
          <circle className="thrust craft-glow" cx={0} cy={6} r={22} fill="url(#thrust-glow)" />
        </g>
      )}
    </g>
  );
}

/** Coming towards you, or parked facing you. */
export function RacerFront() {
  return (
    <g>
      <RearWing />
      {[-50, 50].map((x) => (
        <PodEnd key={x} x={x} front />
      ))}
      <HullEnd front />
      <Legs />
      <FrontWing />
    </g>
  );
}

/** Flying away from you. */
export function RacerRear() {
  return (
    <g>
      <FrontWing />
      <Legs />
      {[-50, 50].map((x) => (
        <PodEnd key={x} x={x} front={false} />
      ))}
      <HullEnd front={false} />
      <RearWing number />
    </g>
  );
}

/* ---------- side and top ---------- */

/** Parked on a world, facing right. */
export function RacerSide() {
  const hull =
    'M-94,-4 L-98,-20 L-62,-25 Q-44,-27 -32,-30 Q-14,-34 10,-30 L58,-19 Q84,-12 106,-8 L104,-5 Q78,-2 58,0 L-60,4 Q-80,4 -94,-4 Z';
  return (
    <g>
      {/* the far pod, just showing past the near one */}
      <path
        d="M-76,-12 L2,-12 Q10,-12 12,-6 L-78,-6 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1}
      />
      {/* rear wing: struts, the endplate, then the wing itself */}
      <path d="M-84,-22 L-92,-42 M-72,-24 L-80,-42" {...NONE} strokeWidth={1.2} />
      <path
        d="M-114,-62 L-102,-62 L-98,-30 L-112,-34 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.2}
      />
      <path d="M-114,-62 L-102,-62 L-98,-30 L-112,-34 Z" fill="var(--fg)" fillOpacity={0.1} />
      <path
        d="M-110,-48 L-72,-46 L-70,-40 L-108,-41 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.2}
      />
      <path d="M-110,-48 L-72,-46 L-70,-40 L-108,-41 Z" {...HULL} fillOpacity={0.3} />
      <circle className="blink" cx={-114} cy={-62} r={1.7} fill="var(--tail)" />

      {/* hull */}
      <path d={hull} fill="var(--bg)" {...STROKE} strokeWidth={1.4} />
      <path d={hull} {...HULL} />
      {/* shade along the belly, in dots like the rest of the scene */}
      <path
        className="craft-fine"
        d="M-86,-2 Q-60,2 0,-1 L56,-4 Q80,-6 100,-7"
        {...NONE}
        strokeWidth={1.4}
        strokeDasharray={DOTS.dense}
        opacity={0.55}
      />
      <path
        className="craft-fine"
        d="M-60,-8 L56,-14 M-36,-21 L-6,-23"
        {...NONE}
        strokeWidth={0.7}
        opacity={0.6}
      />
      {/* the engine's stacks, out in the open behind the canopy */}
      <g className="craft-detail">
        {[-66, -58, -50, -42].map((x) => (
          <rect
            key={x}
            x={x}
            y={-34}
            width={6}
            height={9}
            rx={2}
            fill="var(--bg)"
            {...STROKE}
            strokeWidth={1}
          />
        ))}
        <path d="M-68,-30 h30" {...NONE} strokeWidth={0.8} strokeDasharray={DOTS.dense} />
      </g>
      {/* canopy */}
      <path
        d="M-30,-30 Q-18,-46 2,-42 Q12,-40 18,-28 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.3}
      />
      <path
        className="craft-fine"
        d="M-22,-33 Q-14,-41 -2,-40"
        {...NONE}
        stroke="var(--fg)"
        strokeWidth={1}
        opacity={0.8}
      />
      {/* roundel with the number */}
      <circle cx={40} cy={-14} r={7} fill="var(--bg)" {...STROKE} strokeWidth={1} />
      <text
        className="craft-detail"
        x={40}
        y={-11.6}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize={6.5}
        fontWeight={600}
        fill="var(--fg)"
      >
        {LIVERY.number}
      </text>
      <circle className="blink" cx={105} cy={-7} r={1.4} fill="var(--glow)" />

      {/* the near pod, big and chrome: band, cone spinner, lit nozzle */}
      <ellipse
        className="thrust craft-glow"
        cx={-92}
        cy={8}
        rx={14}
        ry={12}
        fill="url(#thrust-glow)"
      />
      <path
        d="M-84,-8 L4,-8 Q16,-8 16,8 Q16,24 4,24 L-84,24 Q-89,8 -84,-8 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.4}
      />
      <path
        className="craft-detail"
        d="M-70,-7 L-70,23 M-66,-7 L-66,23"
        {...NONE}
        stroke={BAND}
        strokeWidth={2.6}
        opacity={0.75}
      />
      {/* chrome: a bright highlight along the top, a dotted shadow underneath */}
      <path
        className="craft-fine"
        d="M-80,-3 L4,-3"
        {...NONE}
        stroke="var(--fg)"
        strokeWidth={1.2}
        opacity={0.8}
      />
      <path
        className="craft-fine"
        d="M-82,18 L6,18"
        {...NONE}
        strokeWidth={1.2}
        strokeDasharray={DOTS.dense}
        opacity={0.6}
      />
      <path
        className="craft-detail"
        d="M-44,12 h3 M-37,12 h3 M-30,12 h3 M-23,12 h3 M-16,12 h3"
        {...NONE}
        stroke="var(--glow)"
        strokeWidth={1.8}
      />
      <path d="M16,-1 L34,8 L16,17" fill="var(--bg)" {...STROKE} strokeWidth={1.2} />
      <path
        className="craft-fine"
        d="M16,4 L30,8"
        {...NONE}
        stroke="var(--fg)"
        strokeWidth={0.8}
        opacity={0.8}
      />
      <path d="M-84,-4 Q-91,8 -84,20" {...NONE} stroke="var(--glow)" strokeWidth={2.2} />

      {/* the front wing, low and swept, white with red stripes */}
      <path d="M20,12 L94,4 L102,12 L30,22 Z" fill="var(--bg)" {...STROKE} strokeWidth={1.1} />
      <path d="M20,12 L94,4 L102,12 L30,22 Z" fill="var(--fg)" fillOpacity={0.12} />
      <path
        className="craft-detail"
        d="M74,7 L80,15.4 M81,6.2 L87,14.4"
        {...NONE}
        stroke="var(--tail)"
        strokeWidth={1.4}
      />

      {/* legs and pads */}
      <g className="craft-detail" {...NONE} strokeWidth={1.1}>
        <path d="M-60,24 L-66,34 M-10,24 L-4,34 M52,-2 L58,34" />
        <path d="M-74,34 h14 M-10,34 h14 M52,34 h12" strokeWidth={1.6} />
      </g>
    </g>
  );
}

/** From above, nose to the right: the reference sheet's plan view. */
export function RacerTop() {
  const hull =
    'M-96,0 L-92,-14 L-40,-20 Q-10,-22 30,-14 Q80,-6 108,0 Q80,6 30,14 Q-10,22 -40,20 L-92,14 Z';
  return (
    <g>
      {/* front wing */}
      <path
        d="M18,-12 L82,-74 L94,-70 L44,0 L94,70 L82,74 L18,12 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.1}
      />
      <path
        d="M18,-12 L82,-74 L94,-70 L44,0 L94,70 L82,74 L18,12 Z"
        fill="var(--fg)"
        fillOpacity={0.1}
      />
      {/* rear wing */}
      <path
        d="M-110,-66 L-96,-66 L-96,66 L-110,66 Z"
        fill="var(--bg)"
        {...STROKE}
        strokeWidth={1.2}
      />
      <path d="M-110,-66 L-96,-66 L-96,66 L-110,66 Z" {...HULL} />
      {/* pods */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <path
            d={`M-80,${s * 34} L4,${s * 34} Q14,${s * 34} 26,${s * 50} Q14,${s * 66} 4,${s * 66} L-80,${s * 66} Z`}
            fill="var(--bg)"
            {...STROKE}
            strokeWidth={1.3}
          />
          <path
            d={`M-66,${s * 35} L-66,${s * 65} M-62,${s * 35} L-62,${s * 65}`}
            {...NONE}
            stroke={BAND}
            strokeWidth={2.4}
            opacity={0.75}
          />
          <path
            d={`M-30,${s * 20} L-30,${s * 34} M-6,${s * 18} L-6,${s * 34}`}
            {...NONE}
            strokeWidth={1.2}
          />
        </g>
      ))}
      <path d={hull} fill="var(--bg)" {...STROKE} strokeWidth={1.4} />
      <path d={hull} {...HULL} />
      <ellipse cx={-8} cy={0} rx={22} ry={10} fill="var(--bg)" {...STROKE} strokeWidth={1.3} />
      <path d="M-28,0 L-92,0" {...NONE} strokeWidth={0.8} strokeDasharray={DOTS.dense} />
      <circle cx={52} cy={0} r={6.5} fill="var(--bg)" {...STROKE} strokeWidth={1} />
      <text
        x={52}
        y={2.4}
        textAnchor="middle"
        fontFamily="var(--font-mono)"
        fontSize={6.5}
        fontWeight={600}
        fill="var(--fg)"
      >
        {LIVERY.number}
      </text>
    </g>
  );
}
