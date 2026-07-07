import { Agent, Task, Result, EventBus } from './types';

export class Coordinator {
  private agents: Agent[] = [];
  private bus: EventBus;

  constructor(bus: EventBus) {
    this.bus = bus;
  }

  register(agent: Agent) {
    this.agents.push(agent);
  }

  hasAgentFor(type: string): boolean {
    return this.agents.some((a) => a.supports(type));
  }

  async handleTask(task: Task): Promise<Result> {
    const agent = this.agents.find((a) => a.supports(task.type));
    if (!agent) {
      const res: Result = { ok: false, error: `no-agent-for:${task.type}` };
      this.bus.emit({ type: 'task-error', task, result: res });
      return res;
    }

    this.bus.emit({ type: 'task-start', task });
    try {
      const result = await agent.handle(task);
      this.bus.emit({ type: 'task-end', task, result });
      return result;
    } catch (err: any) {
      const res: Result = { ok: false, error: String(err?.message || err) };
      this.bus.emit({ type: 'task-error', task, result: res });
      return res;
    }
  }
}
