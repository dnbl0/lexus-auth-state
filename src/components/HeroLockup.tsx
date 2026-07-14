import { useEffect, useRef, useState } from "react";

export interface HeroLockupProps {
  /** First heading line. */
  line1: string;
  /** Optional second heading line. When omitted, a single line renders. */
  line2?: string;
  /** Which line the senkei rule sits inline against (two-line lockups). */
  senkei?: "top" | "bottom";
  className?: string;
}

/**
 * Lexus hero lockup — one or two uppercase Nobel heading lines with the
 * inari-orange senkei rule set inline against the top or bottom line. Mirrors
 * the Figma "Hero Lockup" atom (node 181:91): Nobel Book, 42/48, 2.1px tracking,
 * uppercase, white, with a 64×3px #ca4b19 senkei and an 11px gap.
 */
export function HeroLockup({
  line1,
  line2,
  senkei = "bottom",
  className,
}: HeroLockupProps) {
  // Reveal-in-view: each line eases up + fades in over 1s once the lockup
  // enters the viewport. Fires on load since the hero sits at the top of the
  // page. Runs once, then disconnects.
  const ref = useRef<HTMLHeadingElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setInView(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setInView(true);
          io.disconnect();
        }
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const rule = <span className="hero-lockup__senkei" aria-hidden="true" />;
  const cls = `hero-lockup${inView ? " is-in" : ""}${
    className ? ` ${className}` : ""
  }`;

  // Single line — the senkei always sits inline beside it.
  if (!line2) {
    return (
      <h1 ref={ref} className={cls}>
        <span className="hero-lockup__row">
          {rule}
          <span className="hero-lockup__line">{line1}</span>
        </span>
      </h1>
    );
  }

  // Two lines — the senkei anchors the top or bottom line; the other is full-width.
  return (
    <h1 className={cls}>
      {senkei === "top" ? (
        <>
          <span className="hero-lockup__row">
            {rule}
            <span className="hero-lockup__line">{line1}</span>
          </span>
          <span className="hero-lockup__line">{line2}</span>
        </>
      ) : (
        <>
          <span className="hero-lockup__line">{line1}</span>
          <span className="hero-lockup__row">
            {rule}
            <span className="hero-lockup__line">{line2}</span>
          </span>
        </>
      )}
    </h1>
  );
}
