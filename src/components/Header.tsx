import { site } from '../content/site';
import './Header.css';

const NAV = [
  { href: '#about', label: 'About' },
  { href: '#experience', label: 'Experience' },
  { href: '#projects', label: 'Projects' },
  { href: '#contact', label: 'Contact' },
];

export function Header() {
  return (
    <header className="site-header">
      <a href="#top" className="site-header__name mono-meta">
        {site.name}
      </a>
      <nav aria-label="Primary">
        <ul className="site-header__nav">
          {NAV.map((item) => (
            <li key={item.href}>
              <a href={item.href} className="mono-meta">
                {item.label}
              </a>
            </li>
          ))}
          <li>
            <a href={site.resumeUrl} download="Alex-Shim-Resume.pdf" className="mono-meta">
              Résumé ↓
            </a>
          </li>
        </ul>
      </nav>
    </header>
  );
}
