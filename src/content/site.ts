/**
 * All the site's copy lives here. Edit this file to update your content.
 * Everything below marked "placeholder" is sample text to replace.
 */

export interface ExperienceItem {
  role: string;
  org: string;
  start: string;
  end: string;
  location?: string;
  points: string[];
}

export interface EducationItem {
  school: string;
  degree: string;
  start: string;
  end: string;
}

export interface ContactLink {
  label: string;
  href: string;
  icon: 'mail' | 'github' | 'linkedin' | 'camera';
}

export const site = {
  name: 'Alex Shim',
  firstName: 'Alex',
  /** First title is the "real" one; it's also the static text for reduced motion. */
  titles: ['Software Engineer', 'Photographer', 'Snowboarder', 'Reader', 'Cook', 'Gamer'],
  blurb: ['Currently Oracle', '[x] Open to opportunities'],
  /** Used for the footer's "I've been Alex for N days" counter. Placeholder. */
  birthDate: '1998-01-01',
  city: 'Austin',
  timeZone: 'America/Chicago',

  about: {
    // placeholder
    paragraphs: [
      "I'm a software engineer at Oracle, where I build and maintain distributed services that keep cloud infrastructure running. I like problems that sit between systems and people: making something fast, reliable and pleasant to use.",
      "Away from the keyboard I'm usually behind a camera, on a snowboard, buried in a book, testing a new recipe, or losing track of time in a game. Each of those feeds the way I build: patience, a good eye for detail, and a lot of iteration.",
    ],
    now: [
      'Building backend services in Java and Python',
      'Reading — The Left Hand of Darkness',
      'Shooting 35mm film around the city',
    ],
  },

  // placeholder
  experience: [
    {
      role: 'Software Engineer',
      org: 'Oracle',
      start: '2022',
      end: 'Present',
      location: 'Austin, TX',
      points: [
        'Design and ship backend services for Oracle Cloud Infrastructure in Java and Python.',
        'Cut p99 latency of a core provisioning API by 40% through caching and query tuning.',
        'Lead on-call rotations and wrote the runbooks the team uses today.',
      ],
    },
    {
      role: 'Software Engineering Intern',
      org: 'Placeholder Co.',
      start: '2021',
      end: '2021',
      location: 'Remote',
      points: [
        'Built an internal dashboard in React and TypeScript used by 200+ employees.',
        'Added end-to-end tests that caught regressions before every release.',
      ],
    },
  ] satisfies ExperienceItem[],

  // placeholder
  education: [
    {
      school: 'University Placeholder',
      degree: 'B.S. Computer Science',
      start: '2018',
      end: '2022',
    },
  ] satisfies EducationItem[],

  resumeUrl: '/resume.pdf',

  contact: {
    intro:
      "Whether it's a role, a project, or a photo spot recommendation, my inbox is open. I usually reply within a couple of days.",
    // placeholder links
    links: [
      { label: 'Email', href: 'mailto:hello@example.com', icon: 'mail' },
      { label: 'GitHub', href: 'https://github.com/AlexHyunnamShim', icon: 'github' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/your-handle', icon: 'linkedin' },
    ] satisfies ContactLink[],
  },
};
