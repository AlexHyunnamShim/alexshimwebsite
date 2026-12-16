import { site } from '../content/site';
import { ResumeViewer } from './ResumeViewer';
import { Section } from './Section';
import './Experience.css';

export function Experience() {
  return (
    <Section id="experience" index="02" title="Experience">
      <ol className="timeline">
        {site.experience.map((job) => (
          <li key={`${job.org}-${job.start}`} className="timeline__item">
            <p className="timeline__dates mono-meta">
              {job.start === job.end ? job.start : `${job.start} — ${job.end}`}
            </p>
            <div>
              <div className="timeline__head">
                {job.logo && (
                  <span className="timeline__logo" aria-hidden="true">
                    <img src={job.logo} alt="" width={28} height={28} loading="lazy" />
                  </span>
                )}
                <div>
                  <h3 className="timeline__role">
                    {job.role} <span className="timeline__org">· {job.org}</span>
                  </h3>
                  {job.location && <p className="timeline__loc">{job.location}</p>}
                </div>
              </div>
              <ul className="timeline__points">
                {job.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </div>
          </li>
        ))}
      </ol>

      <h3 className="section-subhead mono-meta">Education</h3>
      <ol className="timeline">
        {site.education.map((ed) => (
          <li key={ed.school} className="timeline__item">
            <p className="timeline__dates mono-meta">
              {ed.start} — {ed.end}
            </p>
            <div className="timeline__head">
              {ed.logo && (
                <span className="timeline__logo" aria-hidden="true">
                  <img src={ed.logo} alt="" width={28} height={28} loading="lazy" />
                </span>
              )}
              <h3 className="timeline__role">
                {ed.degree} <span className="timeline__org">· {ed.school}</span>
              </h3>
            </div>
          </li>
        ))}
      </ol>

      <p className="resume-link">
        <ResumeViewer />
        <span aria-hidden="true"> · </span>
        <a className="text-link" href={site.resumeUrl} download="Alex-Shim-Resume.pdf">
          Download (PDF) ↓
        </a>
      </p>
    </Section>
  );
}
