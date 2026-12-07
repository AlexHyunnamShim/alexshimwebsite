import type { ReactNode } from 'react';
import './Section.css';

export function Section({
  id,
  index,
  title,
  children,
}: {
  id: string;
  index: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="section" aria-labelledby={`${id}-title`}>
      <div className="section__head">
        <span className="section__index mono-meta">{index}</span>
        <h2 id={`${id}-title`} className="section__title">
          {title}
        </h2>
      </div>
      <div className="section__body">{children}</div>
    </section>
  );
}
