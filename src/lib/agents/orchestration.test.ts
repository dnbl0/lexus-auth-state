import { describe, it, expect } from 'vitest';
import { EventBus } from './types';
import { Coordinator } from './coordinator';
import { createBookingAgent } from './bookingAgent';
import { createManualsAgent } from './manualsAgent';

describe('multi-agent orchestration', () => {
  it('routes tasks to appropriate agents and emits events', async () => {
    const bus = new EventBus();
    const coord = new Coordinator(bus);
    const booking = createBookingAgent();
    const manuals = createManualsAgent();
    coord.register(booking);
    coord.register(manuals);

    const events: any[] = [];
    bus.on((e) => events.push(e));

    const task1 = { type: 'book-service', payload: { detail: 'Test', when: 'Tomorrow' } };
    const res1 = await coord.handleTask(task1);
    expect(res1.ok).toBe(true);
    expect((res1.data as any).id).toBeTruthy();

    const task2 = { type: 'fetch-manual', payload: { model: 'ES300h' } };
    const res2 = await coord.handleTask(task2);
    expect(res2.ok).toBe(true);
    expect((res2.data as any).url).toContain('ES300h');

    // verify events were emitted: start/end for each
    const types = events.map((e) => e.type);
    expect(types).toContain('task-start');
    expect(types).toContain('task-end');
  });

  it('returns error when no agent supports a task', async () => {
    const bus = new EventBus();
    const coord = new Coordinator(bus);
    const res = await coord.handleTask({ type: 'unknown-task' });
    expect(res.ok).toBe(false);
    expect(res.error).toContain('no-agent-for');
  });
});
