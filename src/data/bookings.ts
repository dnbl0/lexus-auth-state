export type BookingKind = "service" | "valet" | "lounge";

export interface Booking {
  id: string;
  kind: BookingKind;
  title: string;
  detail: string;
  /** ISO-ish display label, e.g. "12 Aug 2026" or "Today" */
  when: string;
  /** Sortable JS timestamp for ordering. */
  at: number;
  /** ISO yyyy-mm-dd of the scheduled day — present on reschedulable bookings. */
  date?: string;
  /** Drop-off / arrival time, e.g. "8:30am". */
  time?: string;
  /** Dealer or venue name, surfaced in the detail view. */
  location?: string;
  /** The vehicle this booking is for, when applicable (e.g. a service). */
  vehicleId?: string;
  /** When a time-limited entitlement (e.g. a lounge e-certificate) lapses. */
  expiresAt?: number;
  /** Free-text note the member attached when booking or editing. */
  note?: string;
  /** Optional idempotency key supplied by callers to avoid duplicate writes. */
  idempotencyKey?: string;
  /** Which agent or system produced this booking (dev-only provenance). */
  provenance?: string;
}

const dayMs = 86_400_000;
const inDays = (n: number) => Date.now() + n * dayMs;
const fmt = (ts: number) =>
  new Date(ts).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
/** Local ISO yyyy-mm-dd (no UTC shift) — pairs with DatePicker values. */
export const isoDay = (ts: number) => {
  const d = new Date(ts);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
};

/** Mock seed — these survive in localStorage via the bookings provider. */
export const seedBookings: Booking[] = [
  // ── Previous (completed) ──────────────────────────────────────────────────
  {
    id: "service-past-city",
    kind: "service",
    title: "45,000 km Service · City Lexus",
    detail: "2023 ES 300h · drop-off 8:30am",
    when: fmt(inDays(-126)),
    at: inDays(-126),
    date: isoDay(inDays(-126)),
    time: "8:30am",
    location: "City Lexus",
    note: "Requested a wash and vacuum.",
  },
  {
    id: "valet-past-airport",
    kind: "valet",
    title: "Valet parking · Melbourne Airport",
    detail: "T1 Domestic · 3 nights",
    when: fmt(inDays(-34)),
    at: inDays(-34),
    date: isoDay(inDays(-34)),
    location: "Melbourne Airport T1",
  },
  // ── Upcoming ──────────────────────────────────────────────────────────────
  {
    id: "valet-bondi",
    kind: "valet",
    title: "Valet parking · Bondi Junction",
    detail: "Westfield · 500 Oxford St",
    when: fmt(inDays(2)),
    at: inDays(2),
    date: isoDay(inDays(2)),
    location: "Westfield Bondi Junction",
  },
  {
    id: "lounge-may",
    kind: "lounge",
    title: "Airport Lounge e-certificate",
    detail: "Expires in 14 days",
    when: fmt(inDays(14)),
    at: inDays(14),
    expiresAt: inDays(14),
  },
];

export const bookingKindLabel: Record<BookingKind, string> = {
  service: "Service",
  valet: "Valet",
  lounge: "Lounge",
};

/** Service & valet bookings can be rescheduled; lounge certificates cannot. */
export const editableKinds: readonly BookingKind[] = ["service", "valet"];
export const isEditable = (b: Booking) => editableKinds.includes(b.kind);

/**
 * A booking is "previous" once its day has passed. Compare against the start of
 * today so a booking scheduled for later today still reads as upcoming.
 */
export function isPastBooking(b: Booking, now = Date.now()): boolean {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  return b.at < start.getTime();
}
