import { Agent, Task, Result } from './types';
import { Booking } from '../../data/bookings';

function stableStringify(obj: unknown): string {
  if (obj === null || typeof obj !== 'object') return JSON.stringify(obj);
  if (Array.isArray(obj)) return '[' + obj.map(stableStringify).join(',') + ']';
  const keys = Object.keys(obj as Record<string, unknown>).sort();
  return '{' + keys.map((k) => `${k}:${stableStringify((obj as Record<string, unknown>)[k])}`).join(',') + '}';
}

// Simple FNV-1a 32-bit hash -> hex
function fnv1aHex(str: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = (h >>> 0) * 0x01000193 >>> 0;
  }
  // convert to 8-char hex
  return ('00000000' + (h >>> 0).toString(16)).slice(-8);
}

export function createBookingAgent(): Agent {
  return {
    id: 'booking-agent',
    supports: (t) => t === 'book-service' || t === 'cancel-booking',
    handle: async (task: Task): Promise<Result> => {
      if (task.type === 'book-service') {
        // Create a mock booking object from the payload
        const payload = task.payload || {};
        const now = Date.now();
        // Generate a deterministic idempotency key when not provided.
        const providedKey = String(payload['idempotencyKey'] || '').trim();
        const user = String(payload['userId'] || payload['user'] || 'anon');
        const base = `${task.type}|user:${user}|payload:${stableStringify(payload)}`;
        const idempotencyKey = providedKey || fnv1aHex(base + `|ts:${Math.floor(now / 1000)}`);

        const b: Booking = {
          id: `bk-${now}`,
          kind: 'service',
          title: 'Service booking (mock)',
          detail: String(payload['detail'] || 'Scheduled service'),
          when: String(payload['when'] || 'Soon'),
          at: (payload['at'] as number) || now + 86400_000,
          date: payload['date'] as string | undefined,
          time: payload['time'] as string | undefined,
          location: payload['location'] as string | undefined,
          note: payload['note'] as string | undefined,
          idempotencyKey: idempotencyKey,
          provenance: 'booking-agent',
        };
        return { ok: true, data: b };
      }

      if (task.type === 'cancel-booking') {
        const id = String(task.payload?.id || '');
        if (!id) return { ok: false, error: 'missing-id' };
        return { ok: true, data: { cancelled: id } };
      }

      return { ok: false, error: 'unsupported' };
    },
  };
}
