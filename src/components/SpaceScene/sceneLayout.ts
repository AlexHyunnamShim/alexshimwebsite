import { createContext, useContext } from 'react';
import type { SceneLayout } from './planetData';

export const SceneLayoutContext = createContext<SceneLayout>('wide');
export const useSceneLayout = () => useContext(SceneLayoutContext);

/** Below this width:height the landscape would lose its sides, so go tall. */
export const TALL_BELOW_ASPECT = 0.85;
