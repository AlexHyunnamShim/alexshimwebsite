import { Earth } from './Earth';
import { Moons } from './Moons';
import { NsxCraft } from './NsxCraft';
import { Starfield } from './Starfield';
import { Surface } from './Surface';
import { DOTS } from './stipple';
import './SpaceScene.css';

/** Where the craft is, flying away from the viewer toward Earth. */
const CRAFT = { x: 1010, y: 590 };

/** Two vapor trails from the engines, widening as they come back toward the viewer. */
const TRAILS = [
  `M${CRAFT.x - 15},${CRAFT.y + 11} C${CRAFT.x - 60},${CRAFT.y + 80} ${CRAFT.x - 230},${CRAFT.y + 150} ${CRAFT.x - 380},${CRAFT.y + 250}`,
  `M${CRAFT.x + 15},${CRAFT.y + 11} C${CRAFT.x - 20},${CRAFT.y + 90} ${CRAFT.x - 140},${CRAFT.y + 180} ${CRAFT.x - 230},${CRAFT.y + 280}`,
];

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
        Line drawing of a sports car turned spacecraft flying away from a cratered moon, heading
        home toward Earth as it rises over the horizon.
      </title>
      <defs>
        <radialGradient id="thrust-glow">
          <stop offset="0" stopColor="var(--glow)" stopOpacity="0.6" />
          <stop offset="0.4" stopColor="var(--glow)" stopOpacity="0.16" />
          <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="trail-fade"
          gradientUnits="userSpaceOnUse"
          x1={CRAFT.x}
          y1={CRAFT.y}
          x2={CRAFT.x - 300}
          y2={CRAFT.y + 270}
        >
          <stop offset="0" stopColor="var(--fg)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--fg)" stopOpacity="0" />
        </linearGradient>
        <filter id="tail-blur" x="-50%" y="-200%" width="200%" height="500%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>

      <Starfield />
      <Earth />
      <Moons />
      <Surface />

      {/* the focal point: the craft heading home */}
      <g fill="none" stroke="url(#trail-fade)" strokeLinecap="round">
        {TRAILS.map((d, i) => (
          <path key={i} d={d} strokeWidth={1.6} strokeDasharray={DOTS.medium} />
        ))}
      </g>
      <g className="craft-bob">
        <NsxCraft {...CRAFT} scale={1.4} angle={-3} />
      </g>
    </svg>
  );
}
