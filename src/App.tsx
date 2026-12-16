import { About } from './components/About';
import { Contact } from './components/Contact';
import { Experience } from './components/Experience';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { Projects } from './components/Projects';
import { SpaceScene } from './components/SpaceScene/SpaceScene';
import type { Destination } from './components/SpaceScene/planetData';
import { DestinationContext } from './state/destination';
import { type ComponentType, useMemo, useState } from 'react';
import { Landing } from './landing/Landing';
import { Flight } from './landing/flight/Flight';
import { LandingProvider, useLanding } from './landing/LandingProvider';
import type { SectionId } from './landing/worlds';

const SECTIONS: [SectionId, ComponentType][] = [
  ['about', About],
  ['experience', Experience],
  ['projects', Projects],
  ['contact', Contact],
];

/** The page, with whichever section the visitor has landed on moved up onto its planet. */
function Page() {
  const { section, phase, flight, arrive } = useLanding();
  // while flying or landed, the scene behind isn't drawn at all
  const away = phase !== 'space';
  const landed = phase === 'landed' ? section : null;
  return (
    <>
      <main id="main">
        <div className="hero-wrap" data-away={away || undefined}>
          <SpaceScene />
          <Hero />
        </div>
        {SECTIONS.map(([id, S]) => (id === landed ? null : <S key={id} />))}
      </main>
      {flight && <Flight key={flight.id} plan={flight} onArrive={arrive} />}
      {SECTIONS.map(([id, S]) =>
        id === landed ? (
          <Landing key="landing" section={id}>
            <S />
          </Landing>
        ) : null,
      )}
    </>
  );
}

export default function App() {
  const [dest, setDest] = useState<Destination>('earth');
  const destination = useMemo(() => ({ dest, setDest }), [dest]);
  return (
    <DestinationContext.Provider value={destination}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <LandingProvider>
        <Header />
        <Page />
        <Footer />
      </LandingProvider>
    </DestinationContext.Provider>
  );
}
