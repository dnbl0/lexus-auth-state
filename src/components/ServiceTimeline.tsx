import { serviceHistory } from "../data/service";
import type { Vehicle } from "../data/vehicles";

/**
 * Horizontal service timeline for a vehicle. Past services and the next
 * upcoming service are plotted along a single axis; markers carry status
 * and dealer info. Renders as inline SVG so it scales with text size.
 */
const MONTHS: Record<string, number> = {
  Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5,
  Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11,
};

function parseDate(label: string): Date | null {
  const cleaned = label.replace(/^(Due|Completed)\s+/i, "").trim();
  const m = /^(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})$/.exec(cleaned);
  if (!m) return null;
  return new Date(Number(m[3]), MONTHS[m[2]] ?? 0, Number(m[1]));
}

export function ServiceTimeline({ vehicle }: { vehicle: Vehicle }) {
  const points = serviceHistory
    .map((r) => ({ record: r, date: parseDate(r.date) }))
    .filter((p): p is { record: typeof serviceHistory[number]; date: Date } => !!p.date);

  if (points.length === 0) return null;

  // Establish bounds across all known dates, then pad both ends so the first
  // and last markers never sit hard against the rail edges — otherwise their
  // (always-open) tooltips overflow and clip outside the card.
  const today = new Date();
  const times = points.map((p) => p.date.getTime());
  const upcoming = points.find((p) => p.record.status === "upcoming");
  const tail = upcoming ? upcoming.date.getTime() : today.getTime();
  const dataMin = Math.min(...times);
  const dataMax = Math.max(...times, tail);
  const pad = Math.max(dataMax - dataMin, 1) * 0.2;
  const min = dataMin - pad;
  const max = dataMax + pad;
  const span = max - min;

  const positionFor = (d: Date) => ((d.getTime() - min) / span) * 100;
  const todayPos = Math.min(
    100,
    Math.max(0, ((today.getTime() - min) / span) * 100)
  );

  return (
    <section className="card timeline">
      <header className="timeline__head">
        <h2 className="card__title card__title--flush">Service timeline</h2>
        <span className="timeline__odo">{vehicle.odometer}</span>
      </header>
      <p className="timeline__lede">
        A view of every service on record for {vehicle.shortName} and what's
        coming up next.
      </p>

      <div className="timeline__rail" role="img" aria-label="Service timeline">
        <span className="timeline__line" aria-hidden="true" />
        <span
          className="timeline__today"
          style={{ left: `${todayPos}%` }}
          aria-hidden="true"
        >
          <span className="timeline__todaylabel">Today</span>
        </span>
        {points.map(({ record, date }) => {
          const left = positionFor(date);
          const isUpcoming = record.status === "upcoming";
          return (
            <div
              key={record.id}
              className={`timeline__point${
                isUpcoming ? " timeline__point--up" : ""
              }`}
              style={{ left: `${left}%` }}
            >
              <span className="timeline__dot" aria-hidden="true" />
              <div className="timeline__card">
                <p className="timeline__date">{record.date}</p>
                <p className="timeline__title">{record.title}</p>
                <p className="timeline__meta">{record.dealer}</p>
              </div>
            </div>
          );
        })}
      </div>

      <footer className="timeline__legend">
        <span className="timeline__legenditem">
          <span className="timeline__legenddot timeline__legenddot--past" />
          Completed
        </span>
        <span className="timeline__legenditem">
          <span className="timeline__legenddot timeline__legenddot--up" />
          Upcoming
        </span>
      </footer>
    </section>
  );
}
