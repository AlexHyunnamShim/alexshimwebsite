import { createContext, useContext } from 'react';
import type { Destination } from '../components/SpaceScene/planetData';

export interface DestinationState {
  dest: Destination;
  setDest: (id: Destination) => void;
}

/** Where the craft is flying (a planet, or home to the Moon); shared by the hero picker and the scene. */
export const DestinationContext = createContext<DestinationState>({
  dest: 'earth',
  setDest: () => {},
});

export const useDestination = () => useContext(DestinationContext);
