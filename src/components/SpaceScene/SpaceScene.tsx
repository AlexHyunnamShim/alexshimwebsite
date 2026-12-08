import { GroundHobbies, SkyHobbies } from './Hobbies';
import { Moons } from './Moons';
import { Planets } from './Planets';
import { Journey } from './Journey';
import { TripTracker } from './TripTracker';
import { Starfield } from './Starfield';
import { Surface } from './Surface';
import { useRef } from 'react';
import './SpaceScene.css';

/** The hand-drawn, dotted line-art space landscape behind the hero. */
export function SpaceScene() {
  const tipRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <svg
        className="space-scene"
        viewBox="0 0 1600 900"
        preserveAspectRatio="xMidYMax slice"
        role="img"
        aria-labelledby="scene-title"
      >
        <title id="scene-title">
          Line drawing of a sports car turned spacecraft shuttling between a cratered moon and
          Earth, which rises over the horizon.
        </title>
        <defs>
          <radialGradient id="thrust-glow">
            <stop offset="0" stopColor="var(--glow)" stopOpacity="0.6" />
            <stop offset="0.4" stopColor="var(--glow)" stopOpacity="0.16" />
            <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
          </radialGradient>
          <filter id="tail-blur" x="-50%" y="-200%" width="200%" height="500%">
            <feGaussianBlur stdDeviation="4" />
          </filter>
        </defs>

        <Starfield />
        <Planets />
        <Moons />
        <SkyHobbies />
        <Surface />
        <GroundHobbies />

        {/* the focal point: the craft on its round trip */}
        <Journey tipRef={tipRef} />
      </svg>
      <TripTracker ref={tipRef} />
    </>
  );
}
