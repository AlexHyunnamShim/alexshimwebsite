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

/**
 * Scene layouts. "wide" is the original 1600×900 landscape. "tall" is for portrait screens
 * (phones, upright tablets): the scene gains sky above the text, and the planets gather into
 * the middle column, which is all a tall screen shows of the landscape.
 */
export type SceneLayout = 'wide' | 'tall' | 'short';

/** Where each planet sits in the tall layout, and how much it is scaled down to fit. */
const TALL: Record<PlanetId, { x: number; y: number; k: number }> = {
  earth: { x: 948, y: 600, k: 0.5 },
  jupiter: { x: 668, y: 312, k: 0.72 },
  saturn: { x: 912, y: 222, k: 0.62 },
  mars: { x: 838, y: 404, k: 0.85 },
  venus: { x: 610, y: 462, k: 0.85 },
  mercury: { x: 756, y: 196, k: 1 },
  uranus: { x: 1000, y: 352, k: 0.8 },
  neptune: { x: 724, y: 534, k: 0.85 },
};

/**
 * The "short" layout is for phones held sideways: the landscape keeps its full width, but
 * the text takes the top third, so the planets drop into a band above the horizon and Earth
 * rises lower, half behind the ground.
 */
const SHORT: Record<PlanetId, { x: number; y: number; k: number }> = {
  earth: { x: 1260, y: 668, k: 0.72 },
  saturn: { x: 236, y: 520, k: 0.75 },
  jupiter: { x: 440, y: 492, k: 0.75 },
  mars: { x: 650, y: 470, k: 0.8 },
  venus: { x: 320, y: 566, k: 0.8 },
  mercury: { x: 560, y: 590, k: 1 },
  uranus: { x: 904, y: 502, k: 0.8 },
  neptune: { x: 850, y: 610, k: 0.8 },
};

export interface PlacedPlanet extends Planet {
  /** Scale from the planet's drawing (at its wide-layout spot) to where it sits now. */
  k: number;
  /** Where the drawing was made: the wide-layout centre. */
  drawX: number;
  drawY: number;
  drawR: number;
}

function place(p: Planet, layout: SceneLayout): PlacedPlanet {
  const t =
    layout === 'tall' ? TALL[p.id] : layout === 'short' ? SHORT[p.id] : { x: p.x, y: p.y, k: 1 };
  return { ...p, x: t.x, y: t.y, r: p.r * t.k, k: t.k, drawX: p.x, drawY: p.y, drawR: p.r };
}

const PLACED: Record<SceneLayout, Record<PlanetId, PlacedPlanet>> = {
  wide: Object.fromEntries(PLANETS.map((p) => [p.id, place(p, 'wide')])) as Record<
    PlanetId,
    PlacedPlanet
  >,
  tall: Object.fromEntries(PLANETS.map((p) => [p.id, place(p, 'tall')])) as Record<
    PlanetId,
    PlacedPlanet
  >,
  short: Object.fromEntries(PLANETS.map((p) => [p.id, place(p, 'short')])) as Record<
    PlanetId,
    PlacedPlanet
  >,
};

export function planetsFor(layout: SceneLayout) {
  return PLACED[layout];
}
