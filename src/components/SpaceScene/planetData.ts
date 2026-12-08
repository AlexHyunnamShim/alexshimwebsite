export type PlanetId =
  'mercury' | 'venus' | 'earth' | 'mars' | 'jupiter' | 'saturn' | 'uranus' | 'neptune';

export interface Planet {
  id: PlanetId;
  name: string;
  /** Position and radius in scene units (viewBox 1600×900). */
  x: number;
  y: number;
  r: number;
  /** Distance from the Moon, in km: Earth's average, the others at closest approach. */
  km: number;
}

/** In order from the Sun, which is also the order of the destination picker. */
export const PLANETS: Planet[] = [
  { id: 'mercury', name: 'Mercury', x: 1062, y: 186, r: 9, km: 77e6 },
  { id: 'venus', name: 'Venus', x: 985, y: 126, r: 15, km: 38e6 },
  { id: 'earth', name: 'Earth', x: 1120, y: 470, r: 230, km: 384_400 },
  { id: 'mars', name: 'Mars', x: 724, y: 364, r: 17, km: 54.6e6 },
  { id: 'jupiter', name: 'Jupiter', x: 1200, y: 112, r: 32, km: 588e6 },
  { id: 'saturn', name: 'Saturn', x: 1500, y: 215, r: 21, km: 1.2e9 },
  { id: 'uranus', name: 'Uranus', x: 88, y: 372, r: 13, km: 2.6e9 },
  { id: 'neptune', name: 'Neptune', x: 440, y: 352, r: 12, km: 4.3e9 },
];

export const PLANETS_BY_ID = Object.fromEntries(PLANETS.map((p) => [p.id, p])) as Record<
  PlanetId,
  Planet
>;
