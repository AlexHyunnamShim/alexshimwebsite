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
  /** Company emblem, served from public/logos/. */
  logo?: string;
  points: string[];
}

export interface EducationItem {
  school: string;
  degree: string;
  start: string;
  end: string;
  /** School crest, served from public/logos/. */
  logo?: string;
}

export interface ProjectItem {
  name: string;
  kind: string;
  href: string;
  /** Call to action on the link, e.g. "Play in your browser". */
  cta: string;
  description: string;
  tags: string[];
  /** 16:9 picture, served from public/projects/. */
  image: { src: string; alt: string };
}

export interface ContactLink {
  label: string;
  href: string;
  icon: 'mail' | 'phone' | 'github' | 'linkedin' | 'camera' | 'file';
}

export const site = {
  name: 'Alex Shim',
  firstName: 'Alex',
  /** First title is the "real" one; it's also the static text for reduced motion. */
  titles: [
    'Software Engineer',
    'Curious Photographer',
    'Adventurous Snowboarder',
    'Avid Reader',
    'Experimental Home Chef',
    'Weekend Gamer',
  ],
  blurb: ['Currently Oracle', 'Open to opportunities'],
  /** Used for the footer's "I've been Alex for N days" counter. Placeholder. */
  birthDate: '2000-12-16',
  city: 'Toronto',
  timeZone: 'America/Toronto',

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

  experience: [
    {
      role: 'Machine Learning Engineer',
      org: 'Oracle',
      logo: '/logos/oracle.svg',
      start: 'Dec 2023',
      end: 'Present',
      location: 'Toronto, ON',
      points: [
        "Advanced Oracle NetSuite's enterprise MLP Toolkit through 16 releases, supporting ML workloads for 40,000+ customers and expanding the AI platform from 1 to 6 ML workflow types.",
        'Built a batch inference workflow that stores encrypted predictions in OCI Object Storage and streams completion and error events through Kafka at up to 1,000 messages per second, cutting compute costs by $90,000 a year versus real-time inference.',
        'Integrated MLflow into training and evaluation workflows, powering champion–challenger comparisons across 100,000+ experiment runs per day.',
        'Parallelized Docker and TeamCity build stages and added multi-region fleet-validation builds, cutting CI/CD runtime by 82%.',
        'Standardized PDM packaging and TeamCity release workflows, reducing deployment errors by 30% and shortening release cycles from two weeks to three days.',
      ],
    },
    {
      role: 'Software Engineer Intern',
      org: 'Abnormal Security',
      logo: '/logos/abnormal.png',
      start: 'Sep 2022',
      end: 'Dec 2022',
      location: 'San Francisco, CA',
      points: [
        'Created a React/Django application for searching and aggregating server logs in Elasticsearch, cutting anomaly detection time by 70%.',
        'Designed an ingestion pipeline in Go and Kafka that indexes server logs into Elasticsearch on an EC2 autoscaling group.',
        'Optimized Salesforce API usage with batch processing, reducing API calls 500-fold and saving $96,000 a year.',
      ],
    },
    {
      role: 'Machine Learning Developer Intern',
      org: 'Arctic Wolf Networks',
      logo: '/logos/arcticwolf.png',
      start: 'Jan 2022',
      end: 'Apr 2022',
      location: 'Toronto, ON',
      points: [
        'Built a TensorFlow BERT model to classify security vulnerabilities and deployed it on AWS Lambda for data analysts.',
        'Implemented a Python data-anonymization step that redacts PII before training, so the classifier never sees sensitive user information.',
      ],
    },
    {
      role: 'Computer Vision Engineer Intern',
      org: 'National Research Council Canada',
      logo: '/logos/nrc.png',
      start: 'Jan 2021',
      end: 'Apr 2021',
      location: 'Vancouver, BC',
      points: [
        'Developed a PyTorch CNN that detects COVID-19 from chest X-rays with 96% accuracy, and published the findings on arXiv.',
      ],
    },
    {
      role: 'Software Developer Intern',
      org: 'OpenText',
      logo: '/logos/opentext.svg',
      start: 'Sep 2019',
      end: 'Dec 2019',
      location: 'Waterloo, ON',
      points: [
        'Built a Bash, Python and Splunk pipeline that loads 3,000+ daily user logs into a MySQL database, streamlining analysis of user behaviour and suspicious activity.',
      ],
    },
    {
      role: 'Software Engineer Intern',
      org: 'RedIron Technologies',
      logo: '/logos/rediron.png',
      start: 'Jan 2019',
      end: 'Apr 2019',
      location: 'London, ON',
      points: [
        'Developed a JavaScript and Selenium framework that automates end-to-end tests for a customer-facing SaaS product, cutting testing time by 80% and removing 90% of manual QA.',
      ],
    },
  ] satisfies ExperienceItem[],

  education: [
    {
      school: 'University of Waterloo',
      degree: 'Honours BASc, Computer Engineering',
      logo: '/logos/uwaterloo.svg',
      start: '2018',
      end: '2023',
    },
  ] satisfies EducationItem[],

  projects: [
    {
      name: 'Pocket Front',
      kind: 'Browser game',
      href: 'https://worldwargame.alexshim1216.workers.dev/',
      cta: 'Play in your browser',
      description:
        'A WWII real-time strategy game in isometric pixel art. Pick one of three factions, mine ore and oil, raise a base, and send infantry, tanks and aircraft through the fog of war. There is a tutorial, three historical campaigns, skirmishes against the computer, and multiplayer.',
      tags: ['Real-time strategy', 'Pixel art', 'Mouse, keyboard or touch'],
      image: {
        src: '/projects/pocket-front.webp',
        alt: 'Pocket Front: four engineers beside a headquarters, with ore deposits around the base',
      },
    },
  ] satisfies ProjectItem[],

  resumeUrl: '/Alex-Shim-Resume.pdf',
  /** The PDF's pages and their shape (US Letter), so their space is kept before they're drawn. */
  resumePages: { count: 1, width: 612, height: 792 },

  contact: {
    intro:
      "Whether it's a role, a project, or a photo spot recommendation, my inbox is open. I usually reply within a couple of days.",
    links: [
      { label: 'Email', href: 'mailto:alexshim1216@gmail.com', icon: 'mail' },
      { label: '226-978-7107', href: 'tel:+12269787107', icon: 'phone' },
      { label: 'LinkedIn', href: 'https://www.linkedin.com/in/alexhyunnamshim', icon: 'linkedin' },
      { label: 'GitHub', href: 'https://github.com/AlexHyunnamShim', icon: 'github' },
      { label: 'Résumé', href: '#resume', icon: 'file' },
    ] satisfies ContactLink[],
  },
};
