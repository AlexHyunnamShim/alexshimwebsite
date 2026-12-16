import type { PlanetId } from '../components/SpaceScene/planetData';
import type { WorldKind } from './worlds';

/** Something in a landing's sky: u, v place it in the sky box (0–1), size is a radius in px. */
export interface SkyItem {
  id: PlanetId | 'moon' | 'sun';
  u: number;
  v: number;
  /** Radius as a fraction of the sky box's shorter side. */
  size: number;
}

export const HAND_SKY: Record<WorldKind, SkyItem[]> = {
  // Toronto at night: the Moon high over the lake, the bright planets low
  toronto: [
    { id: 'moon', u: 0.74, v: 0.3, size: 0.09 },
    { id: 'venus', u: 0.12, v: 0.5, size: 0.012 },
    { id: 'jupiter', u: 0.38, v: 0.16, size: 0.011 },
    { id: 'mars', u: 0.86, v: 0.62, size: 0.008 },
  ],
  // Gale crater after sunset: Earth the evening star, as Curiosity saw it in 2014
  gale: [
    { id: 'earth', u: 0.24, v: 0.42, size: 0.011 },
    { id: 'jupiter', u: 0.6, v: 0.16, size: 0.01 },
    { id: 'venus', u: 0.1, v: 0.62, size: 0.009 },
    { id: 'saturn', u: 0.84, v: 0.3, size: 0.007 },
  ],
  // Venus: nothing shows through the overcast, not even the Sun
  venera: [],
  // Enceladus: Saturn hangs fixed in the sky; the inner planets are faint points beyond it
  enceladus: [
    { id: 'saturn', u: 0.7, v: 0.52, size: 0.22 },
    { id: 'jupiter', u: 0.06, v: 0.1, size: 0.008 },
    { id: 'earth', u: 0.05, v: 0.36, size: 0.005 },
  ],
  // Mercury: a Sun about three times wider than Earth's, Venus and Earth bright beside it
  mercury: [
    { id: 'sun', u: 0.78, v: 0.82, size: 0.22 },
    { id: 'venus', u: 0.44, v: 0.4, size: 0.014 },
    { id: 'earth', u: 0.2, v: 0.24, size: 0.01 },
    { id: 'mars', u: 0.6, v: 0.16, size: 0.007 },
  ],
};
