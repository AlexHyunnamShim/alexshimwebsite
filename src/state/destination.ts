import { createContext, useContext } from 'react';
import type { PlanetId } from '../components/SpaceScene/planetData';

export interface DestinationState {
  dest: PlanetId;
  setDest: (id: PlanetId) => void;
}

/** Which planet the craft is flying to; shared by the hero picker and the scene. */
export const DestinationContext = createContext<DestinationState>({
  dest: 'earth',
  setDest: () => {},
});

export const useDestination = () => useContext(DestinationContext);
