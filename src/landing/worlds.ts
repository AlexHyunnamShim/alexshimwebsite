import type { PlanetId } from '../components/SpaceScene/planetData';

/** The sections that live on a world. */
export type SectionId = 'about' | 'experience' | 'resume' | 'projects' | 'contact';
export const SECTION_IDS: SectionId[] = ['about', 'experience', 'resume', 'projects', 'contact'];

export type WorldKind = 'toronto' | 'gale' | 'venera' | 'enceladus' | 'mercury';

export interface World {
  section: SectionId;
  title: string;
  /** The planet you click, and fly to. */
  planet: PlanetId;
  /** What you're standing on, shown on landing. */
  place: string;
  kind: WorldKind;
  /** The real pictures the ground and sky are drawn from. */
  reference: string;
  /** PROPOSAL: the thing in that place that carries the section, and what its panel says. */
  device: string;
}

/*
 * PROTOTYPE MAPPING: a proposal for Alex to accept or change. Gas giants have no ground, so
 * "landing at Saturn" stands on its moon Enceladus, with Saturn filling the sky.
 */
export const WORLDS: Record<SectionId, World> = {
  about: {
    section: 'about',
    device: 'Heritage plaque',
    title: 'About',
    planet: 'earth',
    place: 'Centre Island, Toronto, Earth',
    kind: 'toronto',
    reference: 'Home: the Toronto skyline across the lake, the Moon overhead.',
  },
  experience: {
    section: 'experience',
    device: 'Rover log',
    title: 'Experience',
    planet: 'mars',
    place: 'Gale crater, Mars',
    kind: 'gale',
    reference:
      "Curiosity's Mastcam panoramas of Mount Sharp's layered slopes; Earth as an evening star (sol 529, 2014).",
  },
  resume: {
    section: 'resume',
    device: 'Lander archive',
    title: 'Résumé',
    planet: 'venus',
    place: 'Phoebe Regio, Venus',
    kind: 'venera',
    reference:
      "Venera 13's panoramas (1982): flat slabs of layered rock under a thick yellow overcast; no sky beyond the clouds.",
  },
  projects: {
    section: 'projects',
    device: 'Payload manifest',
    title: 'Projects',
    planet: 'saturn',
    place: 'South pole of Enceladus, a moon of Saturn',
    kind: 'enceladus',
    reference:
      "Cassini's views of the tiger-stripe fractures and their plumes; Saturn hangs fixed in Enceladus's sky.",
  },
  contact: {
    section: 'contact',
    device: 'Relay station',
    title: 'Contact',
    planet: 'mercury',
    place: 'Cratered plains, Mercury',
    kind: 'mercury',
    reference:
      "MESSENGER's lobate scarps and cratered plains; the Sun looks about three times wider than from Earth.",
  },
};

export const SECTION_FOR_PLANET: Partial<Record<PlanetId, SectionId>> = Object.fromEntries(
  Object.values(WORLDS).map((w) => [w.planet, w.section]),
);

export function sectionFromHash(hash: string): SectionId | null {
  const id = hash.replace(/^#/, '');
  return (SECTION_IDS as string[]).includes(id) ? (id as SectionId) : null;
}
