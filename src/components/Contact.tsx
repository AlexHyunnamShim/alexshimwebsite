import { site } from '../content/site';
import { Icon } from './Icon';
import { Section } from './Section';
import './Contact.css';

export function Contact() {
  const email = site.contact.links.find((l) => l.icon === 'mail');
  return (
    <Section id="contact" index="03" title="Contact">
      <p className="contact__intro">{site.contact.intro}</p>
      {email && (
        <p>
          <a className="contact__email" href={email.href}>
            {email.href.replace('mailto:', '')}
          </a>
        </p>
      )}
      <ul className="contact__links">
        {site.contact.links.map((link) => {
          const external = link.href.startsWith('http');
          return (
            <li key={link.label}>
              <a
                href={link.href}
                {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
                {...(link.icon === 'file' ? { download: 'Alex-Shim-Resume.pdf' } : {})}
                className="contact__link"
              >
                <Icon name={link.icon} />
                <span className="mono-meta">{link.label}</span>
                {external && <span aria-hidden="true">↗</span>}
              </a>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
