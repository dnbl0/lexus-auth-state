import { useEffect, useRef } from "react";
import { timeBasedGreeting, timeBand } from "../data/dashboard";

export interface HeroMarketing {
  eyebrow: string;
  title: string;
  lead: string;
  ctas: { label: string; onClick?: () => void }[];
}

export function Hero({
  member,
  image = "/assets/hero.png",
  marketing,
}: {
  member: {
    firstName: string;
    tier: string;
    program: string;
  };
  image?: string;
  marketing?: HeroMarketing;
}) {
  const band = timeBand();
  const bgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reduced) return;
    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        if (bgRef.current) {
          const y = Math.min(window.scrollY, 400);
          bgRef.current.style.transform = `translate3d(0, ${y * 0.2}px, 0)`;
        }
        ticking = false;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section
      className={`hero hero--${band}${marketing ? " hero--marketing" : ""}`}
    >
      <img ref={bgRef} className="hero__bg" src={image} alt="" />
      <div className="hero__scrim" />
      <div className="hero__wash" aria-hidden="true" />
      <div className="shell hero__content">
        {marketing ? (
          <>
            <p className="hero__eyebrow">
              <span className="tick" /> {marketing.eyebrow}
            </p>
            <h1 className="hero__title">{marketing.title}</h1>
            <p className="hero__lead">{marketing.lead}</p>
            <div className="hero__ctas">
              {marketing.ctas.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  className={`btn ${
                    i === 0 ? "btn--primary" : "btn--ghost"
                  } hero__cta`}
                  onClick={c.onClick}
                >
                  {c.label}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className="hero__eyebrow">
              <span className="tick" /> {member.program} ·{" "}
              <span className="tier-mark">{member.tier}</span> Member
            </p>
            <h1 className="hero__title">
              {timeBasedGreeting()},<br />
              <span className="hero__name">{member.firstName}</span>
            </h1>
          </>
        )}
      </div>
    </section>
  );
}
