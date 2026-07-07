import { useState } from "react";
import { Flyout } from "../components/Flyout";
import { useFlyout } from "./FlyoutProvider";
import { useToast } from "../components/Toast";
import { DatePicker } from "../components/DatePicker";
import { serviceTimes } from "../data/service";
import { bookingKindLabel, isoDay, type Booking } from "../data/bookings";

const fmtDate = (ts: number) =>
  new Date(ts).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

/** Keep the "drop-off <time>" phrase in a detail string in sync after a reschedule. */
function applyTime(detail: string, time: string): string {
  if (!time) return detail;
  return /drop-off\s+\S+/.test(detail)
    ? detail.replace(/drop-off\s+\S+/, `drop-off ${time}`)
    : detail;
}

/**
 * Reschedule an upcoming service or valet booking — change the day, time and
 * note, then write the updated Booking back (same id, so it replaces in place).
 */
export function EditBookingFlyout({ open }: { open: boolean }) {
  const { close, back, payload, bookings, addBooking } = useFlyout();
  const { toast } = useToast();
  const booking = bookings.find((b) => b.id === payload.bookingId);

  const timeLabel = booking?.kind === "valet" ? "Arrival time" : "Drop-off time";
  const [date, setDate] = useState(
    booking?.date ?? (booking ? isoDay(booking.at) : "")
  );
  const [time, setTime] = useState(booking?.time ?? "");
  const [note, setNote] = useState(booking?.note ?? "");

  const dismiss = () => (payload.returnTo ? back() : close());

  if (!booking) {
    return (
      <Flyout
        open={open}
        title="Edit booking"
        onClose={close}
        onBack={payload.returnTo ? back : undefined}
      >
        <p className="dealerlist__empty">
          This booking is no longer available. It may have been cancelled.
        </p>
      </Flyout>
    );
  }

  const save = () => {
    if (!date) return;
    const [y, m, d] = date.split("-").map(Number);
    const at = new Date(y, (m ?? 1) - 1, d ?? 1).getTime();
    const updated: Booking = {
      ...booking,
      date,
      at,
      when: fmtDate(at),
      time: time || booking.time,
      note: note.trim() || undefined,
      detail: time ? applyTime(booking.detail, time) : booking.detail,
    };
    addBooking(updated);
    dismiss();
    toast("Booking updated", { description: `${booking.title} · ${fmtDate(at)}` });
  };

  return (
    <Flyout
      open={open}
      title="Edit booking"
      onClose={close}
      onBack={payload.returnTo ? back : undefined}
      heading={booking.title}
      description={`Reschedule your ${bookingKindLabel[
        booking.kind
      ].toLowerCase()} booking or update the note.`}
      footer={
        <div className="flyout__actions">
          <button className="btn btn--primary" disabled={!date} onClick={save}>
            Save changes
          </button>
          <button className="btn btn--ghost" onClick={dismiss}>
            Cancel
          </button>
        </div>
      }
    >
      <div className="editbk">
        <div className="editbk__field">
          <span className="field__label">Date</span>
          <DatePicker value={date} onChange={setDate} minDate={new Date()} />
        </div>

        <div className="editbk__field">
          <span className="field__label">{timeLabel}</span>
          <div className="editbk__times">
            {serviceTimes.map((t) => (
              <button
                key={t}
                type="button"
                className={`editbk__time${time === t ? " is-on" : ""}`}
                aria-pressed={time === t}
                onClick={() => setTime(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        <label className="field field--notes editbk__field">
          <span className="field__label">Note (optional)</span>
          <textarea
            className="field__input field__textarea"
            rows={3}
            placeholder="Anything we should know about this visit?"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </div>
    </Flyout>
  );
}
