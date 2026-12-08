import type { ContactLink } from '../content/site';

const PATHS: Record<ContactLink['icon'], string> = {
  mail: 'M3 6h18v12H3z M3 7l9 6 9-6',
  github:
    'M9 19c-4 1.3-4-2-6-2.5 M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.3 4.3 0 0 0-.1-3.2s-1-.3-3.4 1.3a11.7 11.7 0 0 0-6.2 0C6.6 2.8 5.6 3.1 5.6 3.1a4.3 4.3 0 0 0-.1 3.2A4.6 4.6 0 0 0 4.2 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21',
  linkedin:
    'M4 9h4v11H4z M6 4.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3 M11 20V9h4v1.6c.6-1 1.8-1.8 3.3-1.8 2.4 0 3.7 1.5 3.7 4.4V20h-4v-6c0-1.3-.6-2-1.7-2s-1.8.8-1.8 2v6z',
  phone:
    'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  file: 'M6 3h8l4 4v14H6z M14 3v4h4 M12 10v7 M9 14l3 3 3-3',
  camera: 'M4 7h4l2-3h4l2 3h4v12H4z M12 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7',
};

export function Icon({ name }: { name: ContactLink['icon'] }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
