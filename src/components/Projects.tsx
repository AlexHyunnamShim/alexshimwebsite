import { site } from '../content/site';
import { Section } from './Section';
import './Projects.css';

export function Projects() {
  return (
    <Section id="projects" index="03" title="Projects">
      <ul className="projects">
        {site.projects.map((project) => (
          <li key={project.name} className="project">
            <a className="project__link" href={project.href} target="_blank" rel="noreferrer">
              <img
                className="project__image"
                src={project.image.src}
                alt={project.image.alt}
                width={720}
                height={405}
                loading="lazy"
              />
              <h3 className="project__name">
                {project.name} <span className="project__kind">· {project.kind}</span>
              </h3>
              <p>{project.description}</p>
              <p className="project__tags">{project.tags.join(' · ')}</p>
              <span className="project__cta text-link">
                {project.cta} <span aria-hidden="true">↗</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </Section>
  );
}
