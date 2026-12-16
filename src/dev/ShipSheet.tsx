import { RacerFront, RacerRear, RacerSide, RacerTop } from '../components/SpaceScene/Racer';

/*
 * Dev only (/?sheet=ship on the dev server): the ship's four views, large, for the reference
 * sheet in docs/prototypes/planet-landings/v3. Never part of the built site.
 */
const VIEWS = [
  { name: 'Front (parked on the Moon, coming home)', box: '-95 -70 190 100', art: <RacerFront /> },
  { name: 'Rear (flying away)', box: '-95 -70 190 100', art: <RacerRear /> },
  { name: 'Side (parked where it landed)', box: '-120 -70 240 110', art: <RacerSide /> },
  { name: 'Top (sheet only)', box: '-120 -80 240 160', art: <RacerTop /> },
];

export default function ShipSheet() {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 24,
        padding: 24,
        background: 'var(--bg)',
        minHeight: '100vh',
      }}
    >
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <radialGradient id="thrust-glow">
            <stop offset="0" stopColor="var(--glow)" stopOpacity="0.6" />
            <stop offset="0.4" stopColor="var(--glow)" stopOpacity="0.16" />
            <stop offset="1" stopColor="var(--glow)" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
      {VIEWS.map((v) => (
        <figure key={v.name} style={{ margin: 0 }}>
          <svg viewBox={v.box} style={{ width: '100%', display: 'block' }}>
            {v.art}
          </svg>
          <figcaption className="mono-meta" style={{ color: 'var(--fg-muted)', fontSize: 12 }}>
            {v.name}
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
