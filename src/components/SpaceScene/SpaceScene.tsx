import { Astronaut } from './Astronaut';
import { Moons } from './Moons';
import { Planet } from './Planet';
import { Spacecraft } from './Spacecraft';
import { Starfield } from './Starfield';
import { Surface } from './Surface';
import { DOTS } from './stipple';
import './SpaceScene.css';

const SHIP = { x: 760, y: 700 };
const SUIT = { x: 872, y: 660 };

/** The hand-drawn, dotted line-art space landscape behind the hero. */
export function SpaceScene() {
  return (
    <svg
      className="space-scene"
      viewBox="0 0 1600 900"
      preserveAspectRatio="xMidYMax slice"
      role="img"
      aria-labelledby="scene-title"
    >
      <title id="scene-title">
        Line drawing of an astronaut tethered to a small spacecraft, floating above a cratered moon
        with a ringed planet rising over the horizon.
      </title>
      <defs>
        <radialGradient id="lamp-glow">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.55" />
          <stop offset="0.35" stopColor="var(--glow)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </radialGradient>
      </defs>

      <Starfield />
      <Planet />
      <Moons />
      <Surface />

      {/* the focal point: capsule, tether and astronaut */}
      <ellipse
        cx={SHIP.x + 50}
        cy={800}
        rx={96}
        ry={5}
        fill="none"
        stroke="var(--line)"
        strokeWidth={1.2}
        strokeDasharray={DOTS.medium}
        opacity={0.45}
      />
      <g className="craft-bob">
        <g
          transform={`translate(${SHIP.x + 50} ${SHIP.y}) scale(1.3) translate(${-SHIP.x - 50} ${-SHIP.y})`}
        >
          <path
            d={`M${SHIP.x + 19},${SHIP.y + 3} C${SHIP.x + 52},${SHIP.y + 38} ${SUIT.x - 30},${SUIT.y + 34} ${SUIT.x},${SUIT.y}`}
            fill="none"
            stroke="var(--line)"
            strokeWidth={1}
            strokeLinecap="round"
          />
          <Spacecraft {...SHIP} />
          <Astronaut {...SUIT} />
        </g>
      </g>
    </svg>
  );
}
