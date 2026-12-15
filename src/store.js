import { initialState } from "./data.js";

const STORAGE_KEY = "project-pulse-state-v1";
const statuses = new Set(["todo", "in-progress", "review", "done"]);
const priorities = new Set(["low", "medium", "high"]);

function isValidState(value) {
  return value
    && Array.isArray(value.projects)
    && Array.isArray(value.tasks)
    && Array.isArray(value.activity)
    && value.tasks.every((task) => task && typeof task.id === "string" && typeof task.title === "string" && statuses.has(task.status));
}

function makeActivity(text, initials, id) {
  return { id, text, time: "Just now", initials, tone: "purple" };
}

export function createStore({ storage, seed = initialState, makeId = () => crypto.randomUUID() } = {}) {
  let state = structuredClone(seed);

  if (storage) {
    const saved = storage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (isValidState(parsed)) state = parsed;
        else console.warn("Saved Project Pulse data has an unsupported shape; using sample data.");
      } catch (error) {
        console.warn("Saved Project Pulse data could not be read; using sample data.", error);
      }
    }
  }

  const listeners = new Set();
  const commit = (next) => {
    if (storage) storage.setItem(STORAGE_KEY, JSON.stringify(next));
    state = next;
    for (const listener of listeners) listener(structuredClone(state));
  };
  const getTask = (id) => {
    const task = state.tasks.find((item) => item.id === id);
    if (!task) throw new Error(`Task "${id}" does not exist.`);
    return task;
  };

  return {
    getState: () => structuredClone(state),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    addTask(input) {
      const title = String(input.title ?? "").trim();
      if (!title) throw new Error("A task title is required.");
      if (!statuses.has(input.status ?? "todo")) throw new Error("Choose a valid task status.");
      if (!priorities.has(input.priority ?? "medium")) throw new Error("Choose a valid task priority.");

      const task = {
        id: makeId(),
        title,
        projectId: input.projectId,
        status: input.status ?? "todo",
        priority: input.priority ?? "medium",
        assignee: input.assignee ?? "Unassigned",
        initials: input.initials ?? "—",
        dueDate: input.dueDate ?? "",
        tags: Array.isArray(input.tags) ? input.tags : [],
        description: String(input.description ?? ""),
        createdAt: new Date().toISOString().slice(0, 10),
      };
      const next = {
        ...state,
        tasks: [task, ...state.tasks],
        activity: [makeActivity(`You created “${title}”`, "YO", makeId()), ...state.activity].slice(0, 12),
      };
      commit(next);
      return structuredClone(task);
    },
    updateTask(id, changes) {
      const current = getTask(id);
      if (changes.status !== undefined && !statuses.has(changes.status)) throw new Error("Choose a valid task status.");
      if (changes.priority !== undefined && !priorities.has(changes.priority)) throw new Error("Choose a valid task priority.");
      const updated = { ...current, ...changes, id: current.id };
      const next = { ...state, tasks: state.tasks.map((task) => task.id === id ? updated : task) };
      if (changes.status && changes.status !== current.status) {
        next.activity = [makeActivity(`You moved “${current.title}” to ${changes.status.replace("-", " ")}`, current.initials, makeId()), ...state.activity].slice(0, 12);
      }
      commit(next);
      return structuredClone(updated);
    },
    deleteTask(id) {
      const task = getTask(id);
      commit({ ...state, tasks: state.tasks.filter((item) => item.id !== id) });
      return structuredClone(task);
    },
  };
}

export { STORAGE_KEY };
