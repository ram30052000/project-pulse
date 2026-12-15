import test from "node:test";
import assert from "node:assert/strict";
import { initialState } from "../src/data.js";
import { createStore, STORAGE_KEY } from "../src/store.js";

function memoryStorage(saved = null) {
  let value = saved;
  return {
    getItem: () => value,
    setItem: (_key, next) => { value = next; },
    value: () => value,
  };
}

test("loads saved state and returns defensive copies", () => {
  const saved = structuredClone(initialState);
  saved.tasks[0].title = "Saved task";
  const store = createStore({ storage: memoryStorage(JSON.stringify(saved)) });
  const state = store.getState();

  assert.equal(state.tasks[0].title, "Saved task");
  state.tasks[0].title = "Mutated outside the store";
  assert.equal(store.getState().tasks[0].title, "Saved task");
});

test("creates tasks with normalized titles and persists notifications", () => {
  const storage = memoryStorage();
  const store = createStore({ storage, makeId: () => "new-id" });
  const task = store.addTask({ title: "  Ship the milestone  ", projectId: "atlas" });

  assert.equal(task.title, "Ship the milestone");
  assert.equal(task.status, "todo");
  assert.equal(store.getState().tasks[0].id, "new-id");
  assert.equal(store.getState().activity[0].text, "You created “Ship the milestone”");
  assert.equal(JSON.parse(storage.value()).tasks[0].title, "Ship the milestone");
});

test("rejects invalid input without changing the saved state", () => {
  const storage = memoryStorage();
  const store = createStore({ storage });

  assert.throws(() => store.addTask({ title: " " }), /title is required/);
  assert.throws(() => store.addTask({ title: "Valid", status: "blocked" }), /valid task status/);
  assert.equal(storage.value(), null);
});

test("updates status, records activity, and notifies subscribers", () => {
  const store = createStore({ makeId: () => "activity-id" });
  let updates = 0;
  const unsubscribe = store.subscribe(() => { updates += 1; });

  store.updateTask("t-01", { status: "done" });

  assert.equal(store.getState().tasks[0].status, "done");
  assert.match(store.getState().activity[0].text, /moved.*to done/);
  assert.equal(updates, 1);
  unsubscribe();
  store.updateTask("t-01", { priority: "low" });
  assert.equal(updates, 1);
});

test("deletes an existing task and rejects unknown task ids", () => {
  const store = createStore();
  assert.equal(store.deleteTask("t-01").id, "t-01");
  assert.equal(store.getState().tasks.some((task) => task.id === "t-01"), false);
  assert.throws(() => store.deleteTask("missing"), /does not exist/);
});

test("uses the documented storage key", () => {
  assert.equal(STORAGE_KEY, "project-pulse-state-v1");
});
