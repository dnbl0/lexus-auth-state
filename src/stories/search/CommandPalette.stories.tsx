import type { Meta, StoryObj } from "@storybook/react";
import { CommandPalette } from "../../components/CommandPalette";
import { Search } from "../../components/icons";
import { accounts } from "../../data/accounts";

// The product opens the palette from the nav search bar by dispatching ⌘K —
// re-used here so the demo mirrors the real entry point.
const openPalette = () =>
  document.dispatchEvent(
    new KeyboardEvent("keydown", {
      key: "k",
      metaKey: true,
      ctrlKey: true,
      bubbles: true,
    })
  );

const meta: Meta<typeof CommandPalette> = {
  title: "Search/Command palette",
  component: CommandPalette,
  parameters: {
    layout: "fullscreen",
    docs: {
      description: {
        component: `
Global search palette. Hit **⌘K** (or **Ctrl+K**) anywhere to open.

### What it searches

- Sections (Dashboard, My Lexus, Encore, Profile).
- Vehicles by name + rego.
- Benefits.
- Manuals (Owner's manual, warranty, EV battery care…).
- Dealers by name + address.
- Service history records.
- Actions (Book a service, Open concierge, Refer a friend, Settings,
  Upcoming, Add a vehicle).

### Keyboard

- **↑ / ↓** navigate.
- **Enter** select.
- **Esc** close.
- **⌘K / Ctrl+K** open/close from anywhere.

### Accessibility

- \`role="dialog"\` \`aria-modal="true"\` with focus on the input on open.
- Results list uses \`role="listbox"\` and each item \`role="option"\` with
  \`aria-selected\`.
- Body scroll is locked while open.
        `.trim(),
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof CommandPalette>;

export const Default: Story = {
  render: () => (
    <div style={{ display: "flex", justifyContent: "center", padding: 24 }}>
      {/* A standalone search bar (the nav's own .topnav__search is
          responsively hidden under 860px, which is narrower than this embed). */}
      <button
        type="button"
        aria-label="Open search"
        onClick={openPalette}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 10,
          width: "min(360px, 100%)",
          height: 42,
          padding: "0 8px 0 16px",
          background: "var(--elevation-inset)",
          border: "1px solid var(--border-strong)",
          borderRadius: "var(--radius-pill)",
          color: "var(--fg-muted)",
          font: "inherit",
          fontSize: "var(--ld-s-typography-body2-font-size)",
          cursor: "pointer",
        }}
      >
        <Search width={16} height={16} />
        <span style={{ flex: 1, textAlign: "left" }}>Search My Lexus…</span>
        <kbd
          style={{
            fontSize: 11,
            padding: "3px 7px",
            border: "1px solid var(--border-strong)",
            borderRadius: 6,
            color: "var(--fg-dim)",
          }}
        >
          ⌘K
        </kbd>
      </button>
      <CommandPalette
        onNavigate={() => {}}
        onOpenVehicle={() => {}}
        vehicles={accounts.owner.vehicles}
        benefits={accounts.owner.encoreBenefits}
      />
    </div>
  ),
};
