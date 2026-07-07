import { Flyout } from "../components/Flyout";
import { useFlyout } from "./FlyoutProvider";
import {
  bookingKindLabel,
  isEditable,
  isPastBooking,
  type Booking,
} from "../data/bookings";
import { X, ChevronRight } from "../components/icons";

export function UpcomingFlyout({ open }: { open: boolean }) {
  const { close, open: openFlyout, bookings, removeBooking } = useFlyout();

  const upcoming = bookings.filter((b) => !isPastBooking(b));
  // Most-recent-first for history (the provider keeps bookings ascending by date).
  const previous = bookings.filter((b) => isPastBooking(b)).reverse();

  const Item = ({ b }: { b: Booking }) => {
    const past = isPastBooking(b);
    return (
      <li className="upcoming__item">
        <div className="upcoming__row">
          <span className={`upcoming__kind upcoming__kind--${b.kind}`}>
            {bookingKindLabel[b.kind]}
          </span>
          <span className="upcoming__when">{b.when}</span>
        </div>
        <h3 className="upcoming__title">{b.title}</h3>
        <p className="upcoming__detail">{b.detail}</p>
        <div className="upcoming__actions">
          {past ? (
            <button
              type="button"
              className="upcoming__action"
              onClick={() =>
                openFlyout("booking-details", {
                  bookingId: b.id,
                  returnTo: "upcoming",
                })
              }
            >
              View details <ChevronRight width={14} height={14} />
            </button>
          ) : (
            <>
              {isEditable(b) ? (
                <button
                  type="button"
                  className="upcoming__action"
                  onClick={() =>
                    openFlyout("edit-booking", {
                      bookingId: b.id,
                      returnTo: "upcoming",
                    })
                  }
                >
                  Edit <ChevronRight width={14} height={14} />
                </button>
              ) : (
                <button
                  type="button"
                  className="upcoming__action"
                  onClick={() =>
                    openFlyout("booking-details", {
                      bookingId: b.id,
                      returnTo: "upcoming",
                    })
                  }
                >
                  View details <ChevronRight width={14} height={14} />
                </button>
              )}
              <button
                type="button"
                className="upcoming__cancel"
                aria-label={`Cancel ${b.title}`}
                onClick={() => removeBooking(b.id)}
              >
                <X width={14} height={14} /> Cancel
              </button>
            </>
          )}
        </div>
      </li>
    );
  };

  return (
    <Flyout
      open={open}
      title="Bookings"
      onClose={close}
      heading="Your bookings"
      description="Service bookings, valet visits and lounge access — edit what's coming up, or revisit past visits."
    >
      {bookings.length === 0 ? (
        <p className="dealerlist__empty">
          Nothing scheduled. Book a service or redeem a benefit to see it here.
        </p>
      ) : (
        <>
          {upcoming.length > 0 && (
            <section className="upcoming__section">
              <h4 className="upcoming__heading">Upcoming</h4>
              <ul className="upcoming">
                {upcoming.map((b) => (
                  <Item key={b.id} b={b} />
                ))}
              </ul>
            </section>
          )}
          {previous.length > 0 && (
            <section className="upcoming__section">
              <h4 className="upcoming__heading">Previous</h4>
              <ul className="upcoming">
                {previous.map((b) => (
                  <Item key={b.id} b={b} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </Flyout>
  );
}
