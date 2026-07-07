// ──────────────────────────────────────────────────────────────────────────
// useAgent — React controller binding the headless runtime to the panel UI.
//
// Owns the transcript, the streaming typewriter, the live step list, the
// confirm gate and a short conversational memory (so "yes" / "the other car"
// resolve against the previous turn). Rebuilds UserContext from live provider
// state on every send so the agent always reasons over current data. The
// transcript persists across reloads. UI components stay presentational.
// ──────────────────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useFlyout } from "../../flyout/FlyoutProvider";
import type { Section } from "../../data/dashboard";
import type { SubView } from "../../App";
import { usePersistedState } from "../usePersistedState";
import { buildUserContext, type Insight, type UserContext } from "./context";
import {
  getTool,
  type AgentProviders,
  type ToolContext,
} from "./tools";
import {
  plan,
  runTurn,
  stepFor,
  type AgentTurn,
  type Memory,
  type PlanStep,
  type RunStep,
} from "./runtime";
import { geminiEnabled, planWithGemini, type HistoryTurn } from "./gemini";
import { logEvent } from "../telemetry";

export type Msg =
  | { id: string; role: "user"; text: string; at: number }
  | { id: string; role: "agent"; text: string; streaming: boolean; at: number }
  | { id: string; role: "steps"; steps: RunStep[]; at: number };

interface PendingConfirm {
  step: RunStep;
  resolve: (ok: boolean) => void;
}

interface AgentNav {
  onNavigate: (section: Section) => void;
  onOpenVehicle: (id: string) => void;
  onOpenBenefit: (subview: SubView) => void;
}

let msgSeq = 0;
const mid = () => `m-${++msgSeq}`;
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Last vehicleId an ordered step list acted on, for conversational memory. */
function lastVehicleId(steps: PlanStep[]): string | undefined {
  for (let i = steps.length - 1; i >= 0; i--) {
    const id = steps[i].args.vehicleId;
    if (typeof id === "string") return id;
  }
  return undefined;
}

export function useAgent({ onNavigate, onOpenVehicle, onOpenBenefit }: AgentNav) {
  const flyout = useFlyout();
  const [messages, setMessages] = usePersistedState<Msg[]>(
    "lexus.agent.thread",
    []
  );
  const [followups, setFollowups] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(
    null
  );
  // Monotonic run token. Each new turn bumps it; any in-flight code compares the
  // token it captured at start against the current one, so a Stop or a fresh
  // send cleanly invalidates an earlier turn without a shared boolean leaking
  // cancellation across turns.
  const runSeq = useRef(0);
  const startRun = () => ++runSeq.current;
  const isStale = (my: number) => runSeq.current !== my;
  // Synchronous re-entrancy guard — set before any state commit so a double
  // Enter / rapid chip tap can't launch two overlapping turns.
  const inFlight = useRef(false);
  // Live mirror of the transcript, read when building LLM history so it never
  // lags a render behind the messages the member can already see.
  const messagesRef = useRef(messages);
  messagesRef.current = messages;
  // Short carry-over between messages (last offer + last vehicle touched).
  const memory = useRef<Memory>({});

  // On mount: (1) seed the module id counter past any persisted ids so new
  // messages can't collide with restored ones (the counter resets to 0 on every
  // reload); (2) heal a transcript restored from storage — drop a stuck
  // streaming caret and any empty agent bubble left by an interrupted reload.
  useEffect(() => {
    for (const m of messagesRef.current) {
      const n = Number(/^m-(\d+)$/.exec(m.id)?.[1]);
      if (Number.isFinite(n) && n > msgSeq) msgSeq = n;
    }
    setMessages((prev) => {
      if (!prev.some((m) => m.role === "agent" && (m.streaming || !m.text))) return prev;
      return prev
        .filter((m) => !(m.role === "agent" && !m.text))
        .map((m) => (m.role === "agent" && m.streaming ? { ...m, streaming: false } : m));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // A fresh snapshot of everything the agent knows, on demand.
  const snapshot = useCallback(
    (): UserContext =>
      buildUserContext({
        bookings: flyout.bookings,
        interests: flyout.interests,
        personal: flyout.personal,
        preferredDealerId: flyout.preferredDealerId,
        pendingVehicles: flyout.pendingVehicles,
        regoOverrides: flyout.regoOverrides,
      }),
    [flyout]
  );

  // The action bridge handed to tools — real app mutations.
  const providers: AgentProviders = useMemo(
    () => ({
      addBooking: flyout.addBooking,
      removeBooking: flyout.removeBooking,
      openFlyout: (kind, payload) => flyout.open(kind, payload ?? {}),
      setInterests: flyout.setInterests,
      navigate: onNavigate,
      openVehicle: onOpenVehicle,
      openBenefit: onOpenBenefit,
    }),
    [flyout, onNavigate, onOpenVehicle, onOpenBenefit]
  );

  const patch = (id: string, next: Partial<Msg>) =>
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? ({ ...m, ...next } as Msg) : m))
    );

  const push = (m: Msg) => setMessages((prev) => [...prev, m]);

  // Typewriter — fills an agent message progressively.
  const stream = async (id: string, full: string, myRun: number) => {
    const step = full.length > 90 ? 9 : 16;
    for (let i = 1; i <= full.length; i += 2) {
      if (isStale(myRun)) {
        patch(id, { text: full, streaming: false });
        return;
      }
      patch(id, { text: full.slice(0, i) });
      await wait(step);
    }
    patch(id, { text: full, streaming: false });
  };

  const executeTurn = useCallback(
    async (turn: AgentTurn, myRun: number) => {
      setBusy(true);
      setFollowups([]);
      // Telemetry is structural only — never the spoken prose (it embeds the
      // member's name, vehicle, dealer and dates).
      void logEvent("agent-turn-start", {
        stepCount: turn.steps.length,
        toolIds: turn.steps.map((s) => s.toolId),
      });
      // Remember what this turn offered / touched for the next message.
      memory.current.offer = turn.offer;
      memory.current.lastToolIds = turn.steps.map((s) => s.toolId);
      const vid = lastVehicleId(turn.steps);
      if (vid) memory.current.vehicleId = vid;

      const ctx = snapshot();
      const tctx: ToolContext = { ctx, providers };

      const sayId = mid();
      push({ id: sayId, role: "agent", text: "", streaming: true, at: Date.now() });
      await stream(sayId, turn.say, myRun);

      if (turn.steps.length && !isStale(myRun)) {
        const stepsId = mid();
        push({ id: stepsId, role: "steps", steps: [], at: Date.now() });

        const final = await runTurn(turn.steps, tctx, {
          onUpdate: (steps) => patch(stepsId, { steps }),
          isCancelled: () => isStale(myRun),
          // Guard the resolver so a Confirm click and a near-simultaneous Stop
          // can't both settle the gate — first wins, the rest are no-ops.
          confirm: (step) =>
            new Promise<boolean>((resolve) => {
              let settled = false;
              const once = (ok: boolean) => {
                if (settled) return;
                settled = true;
                resolve(ok);
              };
              setPendingConfirm({ step, resolve: once });
            }).finally(() => setPendingConfirm(null)),
        });

        // Closing line drawn from the last meaningful result.
        const last = [...final].reverse().find((s) => s.result?.summary);
        const ranAny = final.some((s) => s.status === "done");
        const skipped = final.length > 0 && final.every((s) => s.status === "skipped");
        if (!isStale(myRun) && (last || skipped)) {
          const closeId = mid();
          push({ id: closeId, role: "agent", text: "", streaming: true, at: Date.now() });
          await stream(
            closeId,
            skipped
              ? "No problem — I've left that as is. Anything else?"
              : ranAny && last
                ? last.result!.summary
                : "Done.",
            myRun
          );
        }
        // A completed consequential action clears the standing offer.
        if (ranAny) memory.current.offer = undefined;
      }

      // Only the still-current run may release the busy/in-flight locks — a
      // superseded turn must not clear the lock the new turn now owns.
      if (!isStale(myRun)) {
        setFollowups(turn.followups);
        setBusy(false);
        inFlight.current = false;
      }
      void logEvent("agent-turn-end", { stepCount: turn.steps.length });
    },
    [providers, snapshot, setMessages]
  );

  const send = useCallback(
    (text: string) => {
      const clean = text.trim();
      if (!clean || inFlight.current) return;
      inFlight.current = true;
      const myRun = startRun();
      push({ id: mid(), role: "user", text: clean, at: Date.now() });

      const ctx = snapshot();
      // Recent transcript for the LLM (prior turns; the new message is sent
      // separately). Read the live mirror so it reflects what the member sees.
      // Steps messages carry no prose, so they're skipped.
      const history: HistoryTurn[] = [];
      for (const m of messagesRef.current.slice(-10)) {
        if (m.role === "user") history.push({ role: "user", text: m.text });
        else if (m.role === "agent" && m.text)
          history.push({ role: "model", text: m.text });
      }

      setBusy(true);
      void (async () => {
        // Gemini chooses tools + lead-in when enabled; deterministic planner
        // is the fallback (no key, error, timeout, or mid-flight Stop).
        let turn: AgentTurn | null = null;
        if (geminiEnabled()) {
          turn = await planWithGemini(clean, ctx, history.slice(-8));
        }
        // Superseded by a Stop or a newer send — leave the locks to whoever
        // owns the current run.
        if (isStale(myRun)) return;
        await executeTurn(turn ?? plan(clean, ctx, memory.current), myRun);
      })();
    },
    [executeTurn, snapshot, setMessages]
  );

  // One-tap run of a specific tool (insight CTAs / suggestion chips).
  const runSuggestion = useCallback(
    (toolId: string, args: Record<string, unknown>, echo: string, confirm?: string) => {
      if (inFlight.current) return;
      const tool = getTool(toolId);
      if (!tool) return;
      inFlight.current = true;
      const myRun = startRun();
      push({ id: mid(), role: "user", text: echo, at: Date.now() });
      const stepPlan: PlanStep = stepFor(toolId, args, {
        confirm:
          confirm ??
          (tool.consequential
            ? `Go ahead and ${tool.label.toLowerCase()}?`
            : undefined),
      });
      void executeTurn(
        {
          say: "On it.",
          steps: [stepPlan],
          followups: [],
        },
        myRun
      );
    },
    [executeTurn, setMessages]
  );

  const runInsight = useCallback(
    (insight: Insight) => {
      if (!insight.suggest) return;
      runSuggestion(
        insight.suggest.toolId,
        insight.suggest.args ?? {},
        insight.suggest.label
      );
    },
    [runSuggestion]
  );

  const resolveConfirm = useCallback(
    (ok: boolean) => {
      pendingConfirm?.resolve(ok);
    },
    [pendingConfirm]
  );

  /** Interrupt the current turn — stop streaming, skip remaining steps. */
  const stop = useCallback(() => {
    startRun(); // invalidate the in-flight run
    inFlight.current = false;
    pendingConfirm?.resolve(false);
    setPendingConfirm(null);
    setMessages((prev) =>
      prev.map((m) =>
        m.role === "agent" && m.streaming ? { ...m, streaming: false } : m
      )
    );
    setBusy(false);
  }, [pendingConfirm, setMessages]);

  const reset = useCallback(() => {
    startRun();
    inFlight.current = false;
    memory.current = {};
    pendingConfirm?.resolve(false);
    setMessages([]);
    setFollowups([]);
    setPendingConfirm(null);
    setBusy(false);
  }, [pendingConfirm, setMessages]);

  // Panel closed mid-run: invalidate the run AND release a stuck confirm gate,
  // otherwise the run loop hangs forever awaiting a resolution that never comes.
  const markClosed = useCallback(() => {
    startRun();
    inFlight.current = false;
    pendingConfirm?.resolve(false);
    setPendingConfirm(null);
    setBusy(false);
  }, [pendingConfirm]);

  return {
    messages,
    followups,
    busy,
    pendingConfirm,
    send,
    runSuggestion,
    runInsight,
    resolveConfirm,
    stop,
    reset,
    markClosed,
    snapshot,
  };
}
