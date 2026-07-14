import { useState } from "react";
import { DataTable } from "./Table";
import { ChevronRight, Check } from "./icons";
import { PointsSparkline } from "./PointsSparkline";
import { useFlyout } from "../flyout/FlyoutProvider";
import { dealers } from "../data/service";
import { commsPreferences, type DetailRow, type PaymentMethod } from "../data/profile";

/** Expiry state from an MM/YY string, for the card's status flag. */
function expiryState(expiry: string, now: Date = new Date()): "ok" | "soon" | "expired" {
  const m = /^(\d{2})\/(\d{2})$/.exec(expiry.trim());
  if (!m) return "ok";
  const month = Number(m[1]); // 1-based
  const year = 2000 + Number(m[2]);
  // Last day of the expiry month — the card is valid through month-end.
  const end = new Date(year, month, 0, 23, 59, 59);
  if (end.getTime() < now.getTime()) return "expired";
  const monthsLeft = (year - now.getFullYear()) * 12 + (month - 1 - now.getMonth());
  return monthsLeft <= 3 ? "soon" : "ok";
}

export function ProfilePage({
  profile,
  membership,
  canEditProfile = true,
  hasLexusVehicle = true,
  restrictionsCopy,
}: {
  profile: {
    firstName: string;
    lastName: string;
    initials: string;
    personal: DetailRow[];
    interests: string[];
    payments: PaymentMethod[];
  };
  membership: {
    program: string;
    tier: string;
    memberId: string;
    memberSince: string;
    renews: string;
    points: string;
  };
  canEditProfile?: boolean;
  hasLexusVehicle?: boolean;
  restrictionsCopy?: string;
}) {
  const {
    open: openFlyout,
    preferredDealerId,
    personal,
    interests,
    payments,
  } = useFlyout();
  const dealer =
    dealers.find((d) => d.id === preferredDealerId) ?? dealers[0];

  const shownPersonal = canEditProfile ? personal : profile.personal;
  const shownInterests = canEditProfile ? interests : profile.interests;
  const shownPayments = canEditProfile ? payments : profile.payments;

  const [comms, setComms] = useState(commsPreferences);
  const toggleComm = (id: string) =>
    setComms((prev) =>
      prev.map((c) => (c.id === id ? { ...c, enabled: !c.enabled } : c))
    );

  return (
    <div className="profile">
      <header className="profile__head">
        <div className="shell">
          <p className="eyebrow eyebrow--muted">
            <span className="tick" /> My Profile
          </p>
          <div className="profile__identity">
            <span className="avatar avatar--xl">{profile.initials}</span>
            <div>
              <h1 className="page-title">
                {profile.firstName} {profile.lastName}
              </h1>
              <span className="profile__sub">
                {membership.program} · {membership.tier}
              </span>
            </div>
          </div>
        </div>
      </header>

      <div className="shell profile__grid">
        {/* ---- Main column ---- */}
        <div className="profile__main">
          {/* Personal details */}
          <section className="card">
            <header className="profile__sectionhead">
              <h2 className="card__title card__title--flush">
                Personal Details
              </h2>
              <button
                className="link-arrow"
                type="button"
                disabled={!canEditProfile}
                onClick={() => canEditProfile && openFlyout("edit-personal")}
              >
                Edit
              </button>
            </header>
            <DataTable rows={shownPersonal} />
          </section>

          {/* Interests */}
          <section className="card">
            <header className="profile__sectionhead">
              <h2 className="card__title card__title--flush">Interests</h2>
              <button
                className="link-arrow"
                type="button"
                disabled={!canEditProfile}
                onClick={() => canEditProfile && openFlyout("edit-interests")}
              >
                Edit
              </button>
            </header>
            <p className="profile__hint">
              We use your interests to tailor offers and experiences.
            </p>
            <ul className="taglist">
              {shownInterests.map((tag) => (
                <li key={tag} className="tag">
                  {tag}
                </li>
              ))}
            </ul>
          </section>

          {/* Communication preferences */}
          <section className="card">
            <header className="profile__sectionhead">
              <h2 className="card__title card__title--flush">
                Communication Preferences
              </h2>
            </header>
            <ul className="prefs">
              {comms.map((c) => (
                <li key={c.id} className="prefs__row">
                  <div className="prefs__text">
                    <span className="prefs__label">{c.label}</span>
                    <span className="prefs__desc">{c.description}</span>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={c.enabled}
                    aria-label={c.label}
                    className={`switch${c.enabled ? " is-on" : ""}`}
                    onClick={() => toggleComm(c.id)}
                  >
                    <span className="switch__thumb" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Payment methods */}
          <section className="card">
            <header className="profile__sectionhead">
              <h2 className="card__title card__title--flush">
                Payment Methods
              </h2>
              <button
                className="link-arrow"
                type="button"
                disabled={!canEditProfile}
                onClick={() => canEditProfile && openFlyout("payment-methods")}
              >
                Manage
              </button>
            </header>
            <ul className="paylist">
              {shownPayments.length === 0 && (
                <li className="paycard paycard--empty">
                  <span className="paycard__empty">
                    No payment methods available on this account.
                  </span>
                </li>
              )}
              {shownPayments.map((p) => {
                const exp = expiryState(p.expiry);
                return (
                  <li
                    key={p.id}
                    className={`paycard${p.primary ? " paycard--primary" : ""}`}
                    data-brand={p.brand.toLowerCase()}
                  >
                    <span className="paycard__face" aria-hidden="true">
                      <span className="paycard__chip" />
                      <span className="paycard__brandmark">{p.brand}</span>
                    </span>
                    <div className="paycard__body">
                      <span className="paycard__name">
                        {p.brand}{" "}
                        <span className="paycard__num">
                          <span aria-hidden="true">•••• </span>
                          <span className="sr-only">ending </span>
                          {p.last4}
                        </span>
                      </span>
                      <span className="paycard__meta">
                        Expires {p.expiry}
                        {exp !== "ok" && (
                          <span className={`paycard__flag paycard__flag--${exp}`}>
                            {exp === "soon" ? "Expiring soon" : "Expired"}
                          </span>
                        )}
                      </span>
                    </div>
                    {p.primary && (
                      <span className="paycard__badge">
                        <Check width={12} height={12} /> Primary
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        {/* ---- Side column ---- */}
        <aside className="profile__side">
          {/* Encore membership */}
          <section className="card">
            <h2 className="card__title">Encore Membership</h2>
            <div className="profile__points">
              <span className="profile__pointsval">
                {membership.points}
              </span>
              <span className="profile__pointslabel">Points balance</span>
            </div>
            {canEditProfile && <PointsSparkline />}
            <DataTable
              rows={[
                {
                  label: "Tier",
                  value: (
                    <span className="profile__tierval">
                      {membership.tier}
                    </span>
                  ),
                },
                { label: "Member ID", value: membership.memberId },
                { label: "Member since", value: membership.memberSince },
                { label: "Renews", value: membership.renews },
              ]}
            />
            {!canEditProfile && restrictionsCopy && (
              <p className="profile__hint">{restrictionsCopy}</p>
            )}
          </section>

          {/* Preferred dealer */}
          <section className="card">
            <header className="profile__sectionhead">
              <h2 className="card__title card__title--flush">
                Preferred Dealer
              </h2>
              <button
                className="link-arrow"
                type="button"
                disabled={!hasLexusVehicle}
                onClick={() => hasLexusVehicle && openFlyout("preferred-dealer")}
              >
                Change
              </button>
            </header>
            {hasLexusVehicle ? (
              <div className="dealercard">
                <span className="dealercard__name">{dealer.name}</span>
                <span className="dealercard__addr">{dealer.address}</span>
                <button
                  className="link-arrow dealercard__cta"
                  type="button"
                  onClick={() => openFlyout("preferred-dealer")}
                >
                  View dealer <ChevronRight width={15} height={15} />
                </button>
              </div>
            ) : (
              <p className="profile__hint">
                Preferred dealer is available once a Lexus is linked.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
