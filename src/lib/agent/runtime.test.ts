import { describe, it, expect } from 'vitest';
import { buildUserContext, type LiveState } from './context';
import { plan, stepFor, runTurn, type Memory } from './runtime';

// Minimal live state for tests
const live: LiveState = {
  bookings: [],
  interests: [],
  personal: [],
  preferredDealerId: 'chatswood',
  pendingVehicles: [],
  regoOverrides: {},
};

const providers = {
  addBooking: () => {},
  removeBooking: () => {},
  openFlyout: () => {},
  setInterests: () => {},
  navigate: () => {},
  openVehicle: () => {},
  openBenefit: () => {},
};

describe('planner', () => {
  it('maps a service booking request to book-service tool', () => {
    const ctx = buildUserContext(live);
    const turn = plan('Book my next service', ctx, {});
    expect(turn.steps.length).toBeGreaterThan(0);
    expect(turn.steps[0].toolId).toBe('book-service');
  });

  it('returns benefits for benefit queries', () => {
    const ctx = buildUserContext(live);
    const turn = plan('What can I redeem?', ctx, {});
    expect(turn.steps.some((s) => s.toolId === 'list-benefits')).toBe(true);
  });

  it('runs the standing offer on a bare "yes"', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = {
      offer: { toolId: 'list-benefits', label: 'Review your benefits' },
    };
    const turn = plan('yes', ctx, memory);
    expect(turn.steps[0]?.toolId).toBe('list-benefits');
  });

  it('runs the standing offer on a lone 👍', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = {
      offer: { toolId: 'list-benefits', label: 'Review your benefits' },
    };
    const turn = plan('👍', ctx, memory);
    expect(turn.steps[0]?.toolId).toBe('list-benefits');
  });

  it('does NOT run the offer when "yes" carries a correction', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = {
      offer: { toolId: 'list-benefits', label: 'Review your benefits' },
    };
    const turn = plan('yes but book my service instead', ctx, memory);
    expect(turn.steps[0]?.toolId).toBe('book-service');
  });

  it('does NOT misread "cancel my service" as a decline', () => {
    const ctx = buildUserContext(live);
    // No standing offer → "cancel" must route to intents, not the decline path.
    const turn = plan('cancel my service', ctx, {});
    expect(turn.say).not.toMatch(/I'll leave it/i);
  });

  it('acknowledges a decline only when an offer is standing', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = {
      offer: { toolId: 'connect-vehicle', label: 'Connect your car' },
    };
    const turn = plan('no thanks', ctx, memory);
    expect(turn.steps.length).toBe(0);
    expect(turn.say).toMatch(/leave it/i);
  });

  it('speaks only intents whose steps survive a compound request', () => {
    const ctx = buildUserContext(live);
    const turn = plan('book my service and set up a lounge pass', ctx, {});
    const toolIds = turn.steps.map((s) => s.toolId);
    expect(toolIds).toContain('book-service');
    expect(toolIds).toContain('redeem-lounge');
    expect(turn.say).toMatch(/service/i);
    expect(turn.say).toMatch(/lounge/i);
  });

  // Regression: "how do I book one?" after travel picks must NOT open the
  // owner's manual (the reported hallucination) — it's about the escapes.
  it('routes a booking follow-up after travel picks to the concierge, not the manual', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = { lastToolIds: ['recommend-travel'] };
    for (const q of ['how do I book one?', 'how much to book one?', 'can I reserve one?']) {
      const turn = plan(q, ctx, memory);
      expect(turn.steps).toHaveLength(0);
      expect(turn.say).not.toMatch(/manual|brochure/i);
      expect(turn.say).toMatch(/concierge/i);
    }
  });

  // ...but a genuine manual question after travel still opens the manual.
  it('still answers a real manual question after travel picks', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = { lastToolIds: ['recommend-travel'] };
    const turn = plan('how do I charge it?', ctx, memory);
    expect(turn.steps[0]?.toolId).toBe('owners-manual');
  });

  // ...and a concrete new intent after travel is never hijacked.
  it('does not hijack a concrete intent after travel picks', () => {
    const ctx = buildUserContext(live);
    const memory: Memory = { lastToolIds: ['recommend-travel'] };
    const turn = plan('book my service', ctx, memory);
    expect(turn.steps[0]?.toolId).toBe('book-service');
  });

  // "how do I book one?" with no prior travel context is answered honestly
  // (capabilities), never confidently RUN against the manual tool.
  it('does not run the manual tool for a generic "how do I book" with no context', () => {
    const ctx = buildUserContext(live);
    const turn = plan('how do I book one?', ctx, {});
    expect(turn.steps).toHaveLength(0);
  });
});

describe('runtime runTurn', () => {
  it('executes a read tool and marks it done', async () => {
    const ctx = buildUserContext(live);
    const step = stepFor('list-benefits');
    const final = await runTurn([step], { ctx, providers }, {
      onUpdate: () => {},
      confirm: async () => false,
      isCancelled: () => false,
      delay: async () => {},
    });
    expect(final).toHaveLength(1);
    expect(final[0].status).toBe('done');
    expect(final[0].result?.ok).toBe(true);
  });

  it('skips a consequential step when the confirm is declined', async () => {
    const ctx = buildUserContext(live);
    const step = stepFor('connect-vehicle', { vehicleId: ctx.defaultVehicle.id });
    const final = await runTurn([step], { ctx, providers }, {
      onUpdate: () => {},
      confirm: async () => false,
      isCancelled: () => false,
      delay: async () => {},
    });
    expect(final[0].status).toBe('skipped');
  });

  it('runs a consequential step to done once confirmed', async () => {
    const ctx = buildUserContext(live);
    const step = stepFor('connect-vehicle', { vehicleId: ctx.defaultVehicle.id });
    const final = await runTurn([step], { ctx, providers }, {
      onUpdate: () => {},
      confirm: async () => true,
      isCancelled: () => false,
      delay: async () => {},
    });
    expect(final[0].status).toBe('done');
    expect(final[0].result?.ok).toBe(true);
  });
});
