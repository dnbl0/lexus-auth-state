import type { Meta, StoryObj } from "@storybook/react";
import { PointsSparkline } from "../../components/PointsSparkline";

const meta: Meta<typeof PointsSparkline> = {
  title: "Visualisation/PointsSparkline",
  component: PointsSparkline,
  parameters: {
    layout: "padded",
    docs: {
      description: {
        component: `
Compact points-earned sparkline on the Profile Encore Membership card.

### Anatomy

- Gradient area fill (currentColor 32% → 0%).
- 1.4px stroke line.
- End-point emphasised, prior months smaller.
- Caption row: "Month · N pts earned" left, delta vs start of series right.

### Props

- \`data\` — array of numbers (defaults to a sample 12-month series).
- \`height\` — number, default 72.

### Tinting

The whole SVG inherits \`currentColor\` from the parent. We tint it clay
(\`--ld-color-lexus-clay-400\`) to track tier identity. Drop it in any other
context and it will tint with whatever the parent's color is.

### Accessibility

- Wrapped in \`<figure role="figure">\` with an \`aria-label\` summarising the
  series.
- \`<figcaption>\` carries the textual data so SR users get the headline.
        `.trim(),
      },
    },
  },
};

export default meta;
type Story = StoryObj<typeof PointsSparkline>;

export const Default: Story = {
  render: () => (
    <div
      style={{
        width: "100%",
        maxWidth: 360,
        margin: "0 auto",
        padding: 24,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-lg)",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          marginBottom: 16,
        }}
      >
        <span
          style={{
            fontSize: "var(--ld-s-typography-label1-font-size)",
            letterSpacing: "var(--ld-s-typography-label1-letter-spacing)",
            textTransform: "uppercase",
            color: "var(--fg-muted)",
          }}
        >
          Encore points
        </span>
        <span
          style={{
            fontSize: "1.9rem",
            fontWeight: 700,
            letterSpacing: "-0.02em",
            color: "var(--fg-strong)",
          }}
        >
          2,580
        </span>
      </div>
      <div style={{ color: "var(--ld-color-lexus-clay-400)" }}>
        <PointsSparkline />
      </div>
    </div>
  ),
};

export const ShorterSeries: Story = {
  name: "Custom series",
  render: () => (
    <div
      style={{
        width: "100%",
        maxWidth: 360,
        margin: "0 auto",
        padding: 16,
        background: "var(--surface)",
        border: "1px solid var(--border)",
        borderRadius: "var(--radius-md)",
        color: "var(--accent)",
      }}
    >
      <PointsSparkline data={[100, 240, 180, 320, 420, 380, 510]} />
    </div>
  ),
};
