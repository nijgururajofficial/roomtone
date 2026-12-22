import { beforeEach, describe, expect, it, vi } from "vitest";
import { useRoomtone } from "./store";
import { trackerDay } from "./trackers/progress";

// The store saves to localStorage, which Node's test environment doesn't have.
vi.hoisted(() => {
  const kept = new Map<string, string>();
  const localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) };
  Object.assign(globalThis, { window: { localStorage } });
});

const st = () => useRoomtone.getState();
const undoLast = () => st().undoToast(st().toasts.findLast((t) => t.undo)!.id);

beforeEach(() => {
  st().startFresh();
  useRoomtone.setState({ toasts: [] });
});

describe("undo", () => {
  it("takes back a tracker entry", () => {
    const id = st().addFromTemplate("meditation");
    st().logEntry(id, { value: 5 });
    expect(st().trackerEntries).toHaveLength(1);
    undoLast();
    expect(st().trackerEntries).toHaveLength(0);
  });

  it("takes back pages read, along with the bookmark", () => {
    st().addBook({ title: "A book", author: "Someone", status: "want", currentPage: 10 } as Parameters<ReturnType<typeof st>["addBook"]>[0]);
    const book = st().books.at(-1)!;
    st().readPages(book.id, 5);
    const first = st().toasts.at(-1)!.id;
    st().readPages(book.id, 7);
    st().undoToast(first);
    expect(st().books.at(-1)!.currentPage).toBe(17);
    expect(st().logs).toHaveLength(1);
  });

  it("takes back something shipped", () => {
    st().ship("A fix");
    undoLast();
    expect(st().shipped).toHaveLength(0);
    expect(st().logs).toHaveLength(0);
  });

  it("doesn't complete a task that was already unticked by hand", () => {
    st().addTask({ title: "Tidy", category: "life", minutes: 5 });
    const id = st().tasks[0].id;
    st().toggleTask(id);
    st().toggleTask(id);
    undoLast();
    expect(st().tasks[0].done).toBe(false);
    expect(st().logs).toHaveLength(0);
  });
});

describe("tracker lifecycle", () => {
  it("archives, keeps the history, and restores", () => {
    const id = st().addFromTemplate("meditation");
    const entry = st().logEntry(id, { value: 5 })!;
    st().archiveTracker(id);
    expect(st().trackers.find((t) => t.id === id)!.archived).toBe(true);
    expect(st().trackerEntries).toEqual([entry]);
    st().restoreTracker(id);
    const t = st().trackers.find((x) => x.id === id)!;
    expect([t.archived, t.paused]).toEqual([false, false]);
    expect(trackerDay(t, { logs: [], entries: st().trackerEntries, goals: st().settings.goals }, entry.date).value).toBe(5);
  });

  it("pauses and undoes the pause", () => {
    const id = st().addFromTemplate("meditation");
    st().pauseTracker(id, true);
    expect(st().trackers.find((t) => t.id === id)!.paused).toBe(true);
    undoLast();
    expect(st().trackers.find((t) => t.id === id)!.paused).toBe(false);
  });
});
