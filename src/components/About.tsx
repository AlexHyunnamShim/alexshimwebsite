import { site } from '../content/site';
import { Section } from './Section';
import './About.css';

export function About() {
  return (
    <Section id="about" index="01" title="About">
      <div className="about__lead">
        {site.about.paragraphs.map((p, i) => (
          <p key={i}>{p}</p>
        ))}
      </div>
      <h3 className="section-subhead mono-meta">Now</h3>
      <ul className="about__now">
        {site.about.now.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
      <h3 className="section-subhead mono-meta">Also, I&rsquo;m a</h3>
      <ul className="about__tags" aria-label="Interests">
        {site.titles.slice(1).map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </Section>
  );
}
