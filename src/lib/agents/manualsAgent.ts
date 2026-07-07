import { Agent, Task, Result } from './types';

export function createManualsAgent(): Agent {
  return {
    id: 'manuals-agent',
    supports: (t) => t === 'fetch-manual',
    handle: async (task: Task): Promise<Result> => {
      const model = String(task.payload?.model || 'unknown');
      // Mock manual URL
      const url = `https://example.com/manuals/${encodeURIComponent(model)}.pdf`;
      return { ok: true, data: { model, url } };
    },
  };
}
