import { site } from '../content/site';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTypewriter } from '../hooks/useTypewriter';
import './Hero.css';

function article(word: string) {
  return /^[aeiou]/i.test(word) ? 'an' : 'a';
}

export function Hero() {
  const reduced = useReducedMotion();
  const { text } = useTypewriter(site.titles, { disabled: reduced });
  const [mainTitle] = site.titles;
  // Article follows the word being typed ("an Engineer" vs "a Cook").
  const current = site.titles.find((t) => text && t.startsWith(text)) ?? mainTitle;

  return (
    <section className="hero" id="top" aria-labelledby="hero-heading">
      <h1 id="hero-heading" className="hero__headline">
        <span className="visually-hidden">
          Hi, I&rsquo;m {site.firstName}, {article(mainTitle)} {mainTitle}.
        </span>
        <span aria-hidden="true">
          Hi, I&rsquo;m {site.firstName},
          <br />
          {article(current)} {text}
          <span className="hero__cursor">_</span>
        </span>
      </h1>
      <ul className="hero__blurb" aria-label="Status">
        {site.blurb.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </section>
  );
}
