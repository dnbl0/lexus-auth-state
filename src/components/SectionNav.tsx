import { navTabs, type Section } from "../data/dashboard";

export function SectionNav({
  active,
  onChange,
}: {
  active: Section;
  onChange: (s: Section) => void;
}) {
  return (
    <div className="secnav">
      <div className="shell secnav__inner">
        <nav className="secnav__tabs" aria-label="Account sections">
          {navTabs.map((t) => (
            <button
              key={t.value}
              className={`secnav__tab${t.value === active ? " is-active" : ""}`}
              onClick={() => onChange(t.value)}
              aria-current={t.value === active ? "page" : undefined}
            >
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}
