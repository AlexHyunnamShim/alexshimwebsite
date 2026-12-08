/** Shared ground geometry, so props can stand on the ridges and the foreground mound. */
import { type Pt, ridge, rng } from './stipple';

export const HORIZON = 652;
const rand = rng(99);

export const LEFT_RIDGE = ridge(
  -10,
  640,
  16,
  (x) =>
    HORIZON -
    58 * Math.exp(-Math.pow((x - 210) / 190, 2)) -
    10 * Math.sin(x / 47) * Math.exp(-Math.pow((x - 260) / 260, 2)) -
    (x > 560 ? 0 : 6),
  rand,
  2.4,
);
export const RIGHT_RIDGE = ridge(
  1000,
  1610,
  16,
  (x) =>
    HORIZON -
    40 * Math.min(1, Math.max(0, (x - 1000) / 260)) -
    8 * Math.sin(x / 61) -
    6 * Math.sin(x / 23),
  rand,
  2.2,
);

/** Foreground mound silhouette, left of the plain. */
export const MOUND: Pt[] = [
  [-10, 812],
  [40, 796],
  [105, 783],
  [168, 790],
  [232, 766],
  [300, 770],
  [362, 788],
  [432, 798],
  [498, 812],
  [560, 810],
  [622, 834],
  [690, 862],
  [770, 912],
];
