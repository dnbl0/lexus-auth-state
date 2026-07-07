import { Flyout } from "../components/Flyout";
import { useFlyout } from "./FlyoutProvider";
import { DataTable } from "../components/Table";
import {
  bookingKindLabel,
  isEditable,
  isPastBooking,
  type Booking,
} from "../data/bookings";

/**
 * Read-only detail view for a single booking — reached from the Previous list
 * and from the concierge confirmation's "View details" link. Upcoming, editable
 * bookings also expose Edit / Cancel actions here.
 */
export function BookingDetailsFlyout({ open }: { open: boolean }) {
  const { close, back, payload, bookings, removeBooking, open: openFlyout } =
    useFlyout();
  const booking = bookings.find((b) => b.id === payload.bookingId);

  if (!booking) {
    return (
      <Flyout
        open={open}
        title="Booking details"
        onClose={close}
        onBack={payload.returnTo ? back : undefined}
      >
        <p className="dealerlist__empty">
          This booking is no longer available. It may have been cancelled.
        </p>
      </Flyout>
    );
  }

  const past = isPastBooking(booking);
  const rows = detailRows(booking, past);

  const cancel = () => {
    removeBooking(booking.id);
    payload.returnTo ? back() : close();
  };

  return (
    <Flyout
      open={open}
      title="Booking details"
      onClose={close}
      onBack={payload.returnTo ? back : undefined}
      heading={booking.title}
      description={booking.detail}
      footer={
        !past && isEditable(booking) ? (
          <div className="flyout__actions">
            <button
              className="btn btn--primary"
              onClick={() =>
                openFlyout("edit-booking", {
                  bookingId: booking.id,
                  returnTo: "upcoming",
                })
              }
            >
              Edit booking
            </button>
            <button className="btn btn--ghost" onClick={cancel}>
              Cancel booking
            </button>
          </div>
        ) : (
          <div className="flyout__actions">
            <button className="btn btn--ghost" onClick={cancel}>
              {past ? "Remove from history" : "Cancel booking"}
            </button>
          </div>
        )
      }
    >
      <span
        className={`bookdtl__status bookdtl__status--${past ? "past" : "upcoming"}`}
      >
        {past ? "Completed" : "Upcoming"}
      </span>
      <DataTable rows={rows} />
      {booking.note && (
        <div className="bookdtl__note">
          <span className="field__label">Your note</span>
          <p className="bookdtl__notebody">{booking.note}</p>
        </div>
      )}
    </Flyout>
  );
}

function detailRows(booking: Booking, past: boolean) {
  const rows: { label: string; value: string }[] = [
    { label: "Type", value: bookingKindLabel[booking.kind] },
    { label: past ? "Date" : "When", value: booking.when },
  ];
  if (booking.time) rows.push({ label: "Time", value: booking.time });
  if (booking.location) rows.push({ label: "Location", value: booking.location });
  rows.push({ label: "Status", value: past ? "Completed" : "Confirmed" });
  return rows;
}
