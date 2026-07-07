import { EventBus } from './types';
import { Coordinator } from './coordinator';
import { createBookingAgent } from './bookingAgent';
import { createManualsAgent } from './manualsAgent';

const bus = new EventBus();
const coordinator = new Coordinator(bus);

// Register built-in specialist agents for development.
coordinator.register(createBookingAgent());
coordinator.register(createManualsAgent());

export { bus, coordinator };
