export type TaskType = string;

export interface Task {
  id?: string;
  type: TaskType;
  payload?: Record<string, unknown>;
}

export interface Result {
  ok: boolean;
  data?: unknown;
  error?: string;
}

export type EventHandler = (evt: { type: string; task: Task; result?: Result }) => void;

export interface Agent {
  id: string;
  supports: (type: TaskType) => boolean;
  handle: (task: Task) => Promise<Result>;
}

export class EventBus {
  private handlers: EventHandler[] = [];
  on(h: EventHandler) {
    this.handlers.push(h);
    return () => {
      this.handlers = this.handlers.filter((x) => x !== h);
    };
  }
  emit(evt: { type: string; task: Task; result?: Result }) {
    this.handlers.forEach((h) => {
      try {
        h(evt);
      } catch (e) {
        // swallow handler errors
      }
    });
  }
}
