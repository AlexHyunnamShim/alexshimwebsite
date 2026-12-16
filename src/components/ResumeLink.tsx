import type { ReactNode } from 'react';
import { useLanding } from '../landing/LandingProvider';

/**
 * A link to the résumé. On the page it goes to the Résumé section; standing on another world
 * it flies there, to Venus.
 */
export function ResumeLink({ className, children }: { className?: string; children: ReactNode }) {
  const { section, visit } = useLanding();
  return (
    <a
      className={className}
      href="#resume"
      onClick={(e) => {
        if (!section) return;
        e.preventDefault();
        visit('resume');
      }}
    >
      {children}
    </a>
  );
}
