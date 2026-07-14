import { EventBus } from './types';
import { Coordinator } from './coordinator';
import { createBookingAgent } from './bookingAgent';
import { createManualsAgent } from './manualsAgent';

const bus = new EventBus();
const coordinator = new Coordinator(bus);

// Register built-in specialist agents for development.
coordinator.register(createBookingAgent());
coordinator.register(createManualsAgent());

// In dev, persist orchestration events to the dev server so they are
// durable in ./dev-logs/ (vite dev middleware handles /api/agent-event).
if (typeof window !== 'undefined' && typeof window.fetch === 'function') {
	bus.on((evt) => {
		try {
			void window.fetch('/api/agent-event', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(evt),
			}).catch(() => {});
		} catch (e) {
			// swallow in prod or older browsers
		}
	});
}

export { bus, coordinator };
