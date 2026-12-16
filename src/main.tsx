import { StrictMode, Suspense, lazy } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource/eb-garamond/400-italic.css';
import '@fontsource/eb-garamond/400.css';
import '@fontsource/ibm-plex-mono/400.css';
import '@fontsource/ibm-plex-mono/500.css';
import './styles/global.css';
import App from './App';

const root = document.getElementById('root')!;
// dev only: /?sheet=ship shows the ship's views for the reference sheet
const Sheet =
  import.meta.env.DEV && location.search.includes('sheet=ship')
    ? lazy(() => import('./dev/ShipSheet'))
    : null;
const app = (
  <StrictMode>
    {Sheet ? (
      <Suspense>
        <Sheet />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>
);
// the build pre-renders the page into #root; the dev server doesn't
if (root.hasChildNodes()) hydrateRoot(root, app);
else createRoot(root).render(app);
