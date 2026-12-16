import { site } from '../content/site';
import { Icon } from './Icon';
import { ResumeLink } from './ResumeLink';
import { Section } from './Section';
import './Contact.css';

export function Contact() {
  const email = site.contact.links.find((l) => l.icon === 'mail');
  return (
    <Section id="contact" index="05" title="Contact">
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
          // the résumé is read on its own section (on Venus), which has the download
          if (link.icon === 'file')
            return (
              <li key={link.label}>
                <ResumeLink className="contact__link">
                  <Icon name={link.icon} />
                  <span className="mono-meta">{link.label}</span>
                </ResumeLink>
              </li>
            );
          return (
            <li key={link.label}>
              <a
                href={link.href}
                {...(external ? { target: '_blank', rel: 'noreferrer' } : {})}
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
