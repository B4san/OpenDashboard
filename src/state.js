import { collectSystem } from "./collectors/system.js";
import { collectProcesses } from "./collectors/processes.js";
import { collectDockerSummary } from "./collectors/docker.js";

export function createStateManager({ pollIntervalMs = 2000, storage = null } = {}) {
  const maxEvents = 5000;
  const state = {
    system: null,
    processes: [],
    docker: { reachable: false, containers: [] },
    warnings: [],
    aiTimeline: [],
    incidents: [],
    riskCounters: {
      low: 0,
      medium: 0,
      high: 0,
      critical: 0,
      blocked: 0
    }
  };

  const listeners = new Set();
  let timer;
  let pruneTick = 0;

  async function tick() {
    const [system, processes, docker] = await Promise.all([
      collectSystem(),
      collectProcesses(),
      collectDockerSummary()
    ]);

    state.system = system;
    if (Array.isArray(processes)) {
      state.processes = processes;
    } else {
      state.processes = processes.entries;
      state.warnings = [processes.warning];
    }
    state.docker = docker;

    pruneTick += 1;
    if (storage && pruneTick >= 30) {
      pruneTick = 0;
      storage.pruneOldAiEvents();
    }

    for (const listener of listeners) {
      listener(snapshot());
    }
  }

  function start() {
    if (timer) {
      return;
    }
    timer = setInterval(() => {
      tick().catch(() => undefined);
    }, pollIntervalMs);
    const startPromise = tick();
    if (storage) {
      const historicalEvents = storage.listRecentAiEvents(300);
      for (const item of historicalEvents.reverse()) {
        state.aiTimeline.unshift({
          id: item.id,
          runId: item.runId,
          actor: item.actor,
          command: item.command,
          cwd: item.cwd,
          timestamp: item.timestamp,
          args: item.args,
          notes: item.notes,
          decision: item.decision
        });
      }
    }
    return startPromise;
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
  }

  function snapshot() {
    return structuredClone(state);
  }

  function pushAiEvent(event, decision) {
    if (storage) {
      storage.persistAiEvent(event, decision);
    }
    state.aiTimeline.unshift({ ...event, decision });
    if (state.aiTimeline.length > maxEvents) {
      state.aiTimeline.length = maxEvents;
    }

    if (decision?.riskLevel && state.riskCounters[decision.riskLevel] !== undefined) {
      state.riskCounters[decision.riskLevel] += 1;
    }
    if (decision?.decision === "blocked") {
      state.riskCounters.blocked += 1;
    }

    if (decision?.riskLevel === "high" || decision?.riskLevel === "critical") {
      state.incidents.unshift({
        id: `${event.id}-incident`,
        timestamp: event.timestamp,
        actor: event.actor,
        runId: event.runId,
        riskLevel: decision.riskLevel,
        command: event.command,
        decision: decision.decision
      });
      if (state.incidents.length > maxEvents) {
        state.incidents.length = maxEvents;
      }
    }

    for (const listener of listeners) {
      listener(snapshot());
    }
  }

  function onUpdate(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  return { start, stop, snapshot, onUpdate, pushAiEvent };
}
