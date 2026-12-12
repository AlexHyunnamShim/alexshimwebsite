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
import { useMemo, useState } from 'react';

export default function App() {
  const [dest, setDest] = useState<Destination>('earth');
  const destination = useMemo(() => ({ dest, setDest }), [dest]);
  return (
    <DestinationContext.Provider value={destination}>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <div className="hero-wrap">
          <SpaceScene />
          <Hero />
        </div>
        <About />
        <Experience />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </DestinationContext.Provider>
  );
}
