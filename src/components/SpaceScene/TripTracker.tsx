import { forwardRef } from 'react';
import './TripTracker.css';

/** The floating readout above the craft; Journey fills it in and positions it. */
export const TripTracker = forwardRef<HTMLDivElement>(function TripTracker(_props, ref) {
  return (
    <div ref={ref} className="trip-tracker" data-open="false" aria-hidden="true">
      <p className="trip-tracker__label mono-meta" data-label />
      <p className="trip-tracker__value">
        <span data-percent />
        <span className="trip-tracker__km" data-km />
      </p>
      <div className="trip-tracker__bar">
        <span data-bar />
      </div>
    </div>
  );
});
