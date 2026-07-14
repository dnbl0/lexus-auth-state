import { useState } from "react";
import { accounts, type AccountId } from "../data/accounts";
import { timeBasedGreeting, offers } from "../data/dashboard";
import { seedBookings as bookings } from "../data/bookings";
import { useFlyout } from "../flyout/FlyoutProvider";
import { relativeFromNow } from "../lib/relativeTime";
import type { SubView } from "../App";
import type { Section } from "../data/dashboard";

/* =============================================================================
   DashboardAlt — "This Edition" home, mosaic edition.

   Every section is a tightly-packed asymmetric grid — no orphan tiles left
   sitting alone on a fresh row. Content and imagery are the same as the
   default Dashboard (hero photo, dashboardBenefits, offers, vehicles,
   TodayModule agenda).
   ============================================================================= */

type Props = {
  account: (typeof accounts)[AccountId];
  onAllBenefits: () => void;
  onOpenBenefit: (id: SubView) => void;
  onManageVehicle: (id: string) => void;
  onLinkVehicle: () => void;
  onNavigate: (s: Section) => void;
};

export function DashboardAlt({
  account,
  onAllBenefits,
  onOpenBenefit,
  onManageVehicle,
  onLinkVehicle,
  onNavigate,
}: Props) {
  const greeting = timeBasedGreeting();
  const vehicle = account.vehicles[0] ?? null;
  const editionNo = editionNumber();
  const editionDate = editionLabel();

  const { open: openFlyout, bookings: userBookings, preferredDealerId } = useFlyout();
  const nextService = vehicle?.nextService ?? null;
  const dueRel = nextService ? relativeFromNow(nextService) : null;
  const upcomingCount = userBookings.length + bookings.length;

  const bookSmart = () => {
    if (!vehicle) return;
    openFlyout("book-service", {
      vehicleName: `${vehicle.year} ${vehicle.name}`,
      smart: true,
      preferredDealerId,
    });
  };

  const benefitAction = (id: string) => {
    if (!account.canRedeemEncore) return onAllBenefits;
    if (id === "valet") return () => onOpenBenefit("valet");
    if (id === "lounge") return () => onOpenBenefit("lounge");
    return onAllBenefits;
  };

  const benefitCta = (id: string) =>
    !account.canRedeemEncore
      ? "Join Encore"
      : id === "valet"
      ? "Book valet"
      : id === "lounge"
      ? "Enter lounge"
      : "Explore";

  const [prompt, setPrompt] = useState("");
  const promptChips = [
    vehicle ? "When is my next service?" : "Show me the Lexus range",
    "Find a lounge in Melbourne",
    "Book valet at Crown Sydney",
  ];

  const b0 = account.dashboardBenefits[0];
  const b1 = account.dashboardBenefits[1];
  const b2 = account.dashboardBenefits[2];

  return (
    <div className="edition">
      {/* 1 — COVER */}
      <section
        className="edition__cover"
        style={{ backgroundImage: `linear-gradient(180deg, rgba(21,23,29,0.15) 0%, rgba(21,23,29,0.85) 100%), url(${account.heroImage})` }}
      >
        <div className="edition__cover-inner">
          <div className="edition__masthead">
            <span className="edition__masthead-title">This Edition</span>
            <span className="edition__masthead-rule" />
            <span className="edition__masthead-meta">
              Issue {editionNo} · {editionDate}
            </span>
          </div>
          <div className="edition__coverbody">
            <span className="edition__eyebrow">{greeting}, {account.member.firstName}</span>
            <h1 className="edition__cover-h1">
              Your <em>Encore</em>, curated for the week ahead.
            </h1>
            {account.heroMarketing && (
              <p className="edition__cover-lead">{account.heroMarketing.lead}</p>
            )}
          </div>
          <div className="edition__cover-foot">
            <span className="edition__cover-name">
              {account.member.firstName} {account.member.lastName}
            </span>
            <span className="edition__cover-tier">{account.member.program} · {account.member.tier}</span>
          </div>
        </div>
      </section>

      {/* 2 — VEHICLE MOSAIC (3×2) */}
      <section className="edition__section">
        <header className="edition__sectionhead">
          <span className="edition__label">Feature 01 · Your Lexus</span>
          <h2 className="edition__sectionh2">
            {vehicle ? (
              <>The {vehicle.shortName}, <em>ready when you are.</em></>
            ) : (
              <>Bring a Lexus into <em>your account.</em></>
            )}
          </h2>
        </header>
        <div className="edition__mosaic edition__mosaic--vehicle">
          {/* Big hero tile — vehicle image with overlay copy + CTA */}
          <button
            type="button"
            className="edition__mosaictile edition__mosaictile--hero edition__mosaictile--vehicle"
            onClick={() => (vehicle ? onManageVehicle(vehicle.id) : onLinkVehicle())}
            style={vehicle ? {
              backgroundImage: `linear-gradient(180deg, rgba(21,23,29,0.15) 0%, rgba(21,23,29,0.85) 100%), url(${vehicle.image})`,
            } : undefined}
          >
            <span className="edition__mosaic-num">01</span>
            <div className="edition__mosaic-meta">
              <span className="edition__mosaic-brand">
                {vehicle ? vehicle.shortName : "No Lexus linked"}
              </span>
              <span className="edition__mosaic-loc">
                {vehicle ? `${vehicle.year} · ${vehicle.bodyType}` : "Link one to unlock service, valet & lounge"}
              </span>
            </div>
          </button>

          {/* Top-right tile — Next service */}
          <div
            className={`edition__mosaictile edition__mosaictile--stat${nextService ? " is-accent" : ""}`}
            onClick={vehicle && nextService && account.canBookService ? bookSmart : undefined}
            role={vehicle && nextService && account.canBookService ? "button" : undefined}
            tabIndex={vehicle && nextService && account.canBookService ? 0 : undefined}
          >
            <span className="edition__label">Next service</span>
            <div className="edition__stat-val">
              {nextService ? (dueRel ?? nextService.split(" · ")[0]) : vehicle ? "None due" : "—"}
            </div>
            <div className="edition__stat-sub">
              {nextService
                ? nextService.split(" · ")[0]
                : vehicle
                ? "You're up to date"
                : "Link a Lexus"}
            </div>
            {vehicle && nextService && account.canBookService && (
              <span className="edition__stat-cta">Smart book →</span>
            )}
          </div>

          {/* Bottom-right tile — Live agenda + rego + odometer */}
          <div className="edition__mosaictile edition__mosaictile--stat">
            <span className="edition__label">Agenda</span>
            <div className="edition__stat-val">
              {upcomingCount} {upcomingCount === 1 ? "booking" : "bookings"}
            </div>
            <div className="edition__stat-sub">
              {vehicle ? `${vehicle.rego} · ${vehicle.odometer}` : "Nothing scheduled"}
            </div>
            {vehicle && (
              <button
                type="button"
                className="edition__stat-cta"
                onClick={() => onManageVehicle(vehicle.id)}
              >
                Open vehicle →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 3 — BENEFITS MOSAIC (3×2 · big + 2 stacked) */}
      {b0 && (
        <section className="edition__section">
          <header className="edition__sectionhead">
            <span className="edition__label">Features 02–04 · Encore Benefits</span>
            <h2 className="edition__sectionh2">
              This edition's <em>member privileges.</em>
            </h2>
          </header>
          <div className="edition__mosaic edition__mosaic--benefits">
            {/* Big hero benefit */}
            <button
              type="button"
              className="edition__mosaictile edition__mosaictile--hero"
              onClick={benefitAction(b0.id)}
              style={{ backgroundImage: `linear-gradient(180deg, rgba(21,23,29,0.15) 0%, rgba(21,23,29,0.85) 100%), url(${b0.image})` }}
            >
              <span className="edition__mosaic-num">02</span>
              <div className="edition__mosaic-meta">
                <span className="edition__mosaic-brand">{b0.title}</span>
                <span className="edition__mosaic-loc">{b0.kicker}</span>
                <p className="edition__mosaic-body">{b0.body}</p>
                <span className="edition__mosaic-cta">{benefitCta(b0.id)} →</span>
              </div>
            </button>

            {b1 && (
              <button
                type="button"
                className="edition__mosaictile edition__mosaictile--half"
                onClick={benefitAction(b1.id)}
                style={{ backgroundImage: `linear-gradient(180deg, rgba(21,23,29,0.15) 0%, rgba(21,23,29,0.85) 100%), url(${b1.image})` }}
              >
                <span className="edition__mosaic-num">03</span>
                <div className="edition__mosaic-meta">
                  <span className="edition__mosaic-brand">{b1.title}</span>
                  <span className="edition__mosaic-loc">{b1.kicker}</span>
                </div>
              </button>
            )}

            {b2 && (
              <button
                type="button"
                className="edition__mosaictile edition__mosaictile--half"
                onClick={benefitAction(b2.id)}
                style={{ backgroundImage: `linear-gradient(180deg, rgba(21,23,29,0.15) 0%, rgba(21,23,29,0.85) 100%), url(${b2.image})` }}
              >
                <span className="edition__mosaic-num">04</span>
                <div className="edition__mosaic-meta">
                  <span className="edition__mosaic-brand">{b2.title}</span>
                  <span className="edition__mosaic-loc">{b2.kicker}</span>
                </div>
              </button>
            )}
          </div>
        </section>
      )}

      {/* 4 — OFFERS MOSAIC (4×2 · no orphans) */}
      <section className="edition__section">
        <header className="edition__sectionhead">
          <span className="edition__label">Feature 05 · Members' Offers</span>
          <h2 className="edition__sectionh2">
            Places for members, <em>this week.</em>
          </h2>
          <button type="button" className="edition__sectionall" onClick={onAllBenefits}>
            Every offer →
          </button>
        </header>
        <div className="edition__mosaic edition__mosaic--offers">
          {offers.slice(0, 4).map((o, idx) => (
            <button
              key={o.id}
              type="button"
              className={`edition__mosaictile edition__mosaictile--offer-${idx}`}
              onClick={onAllBenefits}
              style={{ backgroundImage: `linear-gradient(180deg, rgba(21,23,29,0.05) 0%, rgba(21,23,29,0.85) 100%), url(${o.image})` }}
            >
              <span className="edition__mosaic-num">{String(idx + 1).padStart(2, "0")}</span>
              <div className="edition__mosaic-meta">
                <span className="edition__mosaic-brand">{o.brand}</span>
                <span className="edition__mosaic-loc">{o.location}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 5 — COLOPHON MOSAIC (3×2 · packed) */}
      <section className="edition__section">
        <header className="edition__sectionhead">
          <span className="edition__label">Colophon · Issue {editionNo}</span>
          <h2 className="edition__sectionh2">
            Your desk, <em>your concierge.</em>
          </h2>
        </header>
        <div className="edition__mosaic edition__mosaic--colophon">
          {/* Big — concierge prompt */}
          <div className="edition__mosaictile edition__mosaictile--prompt">
            <span className="edition__label">Ask your concierge</span>
            <div className="edition__prompt">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="edition__prompt-input"
                placeholder="Ask the concierge, or start typing…"
                aria-label="Ask your concierge"
              />
              <kbd>↵</kbd>
            </div>
            <div className="edition__promptchips">
              {promptChips.map((c) => (
                <button key={c} type="button" className="edition__chip" onClick={() => setPrompt(c)}>
                  {c}
                </button>
              ))}
            </div>
          </div>

          {/* Member card */}
          <div className="edition__mosaictile edition__mosaictile--member">
            <span className="edition__label">Member</span>
            <div className="edition__member-name">
              {account.member.firstName} {account.member.lastName}
            </div>
            <div className="edition__member-tier">
              {account.member.program} · {account.member.tier}
            </div>
            <div className="edition__member-since">
              Since {account.member.memberSinceYear}
            </div>
            <button type="button" className="edition__stat-cta" onClick={() => onNavigate("Profile")}>
              Profile →
            </button>
          </div>

          {/* Points card */}
          <div className="edition__mosaictile edition__mosaictile--points">
            <span className="edition__label">Points</span>
            <div className="edition__stat-val">{account.membership.points}</div>
            <div className="edition__stat-sub">Renews {account.membership.renews}</div>
            <button type="button" className="edition__stat-cta" onClick={onAllBenefits}>
              Redeem →
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

/* ------------------------------ Small helpers ------------------------------ */

function editionNumber(now: Date = new Date()): string {
  const start = new Date(now.getFullYear(), 0, 1);
  const days = Math.floor((now.getTime() - start.getTime()) / 86_400_000);
  const week = Math.floor(days / 7) + 1;
  return String(week).padStart(2, "0");
}

function editionLabel(now: Date = new Date()): string {
  return now
    .toLocaleDateString(undefined, { month: "long", year: "numeric" })
    .replace(/^\w/, (c) => c.toUpperCase());
}
