import { About } from './components/About';
import { Contact } from './components/Contact';
import { Experience } from './components/Experience';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/Hero';
import { SpaceScene } from './components/SpaceScene/SpaceScene';

export default function App() {
  return (
    <>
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
        <Contact />
      </main>
      <Footer />
    </>
  );
}
