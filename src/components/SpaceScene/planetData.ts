export type PlanetId =
  'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

/** Where the craft can be sent: a planet, or back home to the Moon to park. */
export type Destination = PlanetId | 'moon';

export interface Planet {
  id: PlanetId;
  name: string;
  /**
   * Position and radius in scene units (viewBox 1600×900). Kept clear of the hero text
   * (top left) and the status / destination picker (top right) at common screen sizes.
   */
  x: number;
  y: number;
  r: number;
  /** Distance from the Moon, in km: Earth's average, the others at closest approach. */
  km: number;
}

/** In order from the Sun, which is also the order of the destination picker. */
export const PLANETS: Planet[] = [
  { id: 'mercury', name: 'Mercury', x: 1468, y: 432, r: 15, km: 77e6 },
  { id: 'venus', name: 'Venus', x: 418, y: 512, r: 22, km: 38e6 },
  { id: 'earth', name: 'Earth', x: 1160, y: 500, r: 230, km: 384_400 },
  { id: 'mars', name: 'Mars', x: 800, y: 392, r: 27, km: 54.6e6 },
  { id: 'jupiter', name: 'Jupiter', x: 596, y: 424, r: 56, km: 588e6 },
  { id: 'saturn', name: 'Saturn', x: 246, y: 414, r: 34, km: 1.2e9 },
  { id: 'uranus', name: 'Uranus', x: 1530, y: 372, r: 23, km: 2.6e9 },
  { id: 'neptune', name: 'Neptune', x: 1516, y: 556, r: 22, km: 4.3e9 },
];

export const PLANETS_BY_ID = Object.fromEntries(PLANETS.map((p) => [p.id, p])) as Record<
  PlanetId,
  Planet
>;
