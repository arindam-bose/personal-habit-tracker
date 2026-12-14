// A connected folder: which side wins when the tracker and a file differ, and that neither a
// missing folder, a damaged file nor a deleted year ever costs anyone their log.

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { exportYear, importYear } from "../src/backup";
import { closeDb, eraseAll, getSetting, loadYear } from "../src/db";
import { contentHash, disconnectFolder, folderProblems, folderState, reconnectFolder, syncFolder, useFolder, yearOfFileName } from "../src/folder";
import { closeYear, current, eraseEverything, openYear, removeYear, setValue, startYear, storeAndOpen, switchYear, today, weekStart } from "../src/state";
import type { DayLog, YearFile } from "../src/types";
import { HABITS, yearFile } from "./helpers";

// A browser's folder handle can be stored in IndexedDB; a stand-in with methods can't, so it's kept here.
const kept = vi.hoisted(() => ({ folder: undefined as unknown, broken: false }));
vi.mock("../src/db", async (load) => {
  const db = await load<typeof import("../src/db")>();
  return {
    ...db,
    getSetting: async (key: never) => {
      if (kept.broken) throw new Error("no database");
      return key === "folder" ? kept.folder : db.getSetting(key);
    },
    setSetting: async (key: never, value: never) => (key === "folder" ? void (kept.folder = value) : db.setSetting(key, value)),
    dropSettings: (...keys: never[]) => {
      if (keys.includes("folder" as never)) kept.folder = undefined;
      return db.dropSettings(...keys);
    },
    eraseAll: () => {
      kept.folder = undefined;
      return db.eraseAll();
    },
  };
});

class FakeFolder {
  files = new Map<string, string>();
  permission: PermissionState = "granted";
  gone = false;
  writes = 0;
  /** A file another program has open. */
  locked = "";
  /** Runs once, after the next file is read: something happening at just the wrong moment. */
  afterRead: (() => Promise<unknown>) | null = null;
  constructor(readonly name: string) {}
  queryPermission = async () => this.permission;
  requestPermission = async () => (this.permission = "granted");
  isSameEntry = async (other: unknown) => other === this;
  async *keys() {
    if (this.gone) throw new DOMException("gone", "NotFoundError");
    yield* [...this.files.keys()];
  }
  async getFileHandle(name: string, options?: { create: boolean }) {
    if (this.gone || (!options?.create && !this.files.has(name))) throw new DOMException("gone", "NotFoundError");
    return {
      getFile: async () => ({
        text: async () => {
          const text = this.files.get(name)!;
          const then = this.afterRead;
          this.afterRead = null;
          await then?.();
          return text;
        },
      }),
      createWritable: async () => {
        if (name === this.locked) throw new DOMException("locked", "NoModificationAllowedError");
        let text = "";
        return {
          write: async (t: string) => void (text = t),
          close: async () => {
            this.files.set(name, text);
            this.writes++;
          },
          abort: async () => undefined,
        };
      },
    };
  }
  put(file: YearFile) {
    this.files.set(`habit-tracker-${file.year}.json`, JSON.stringify(file));
  }
  year(year = 2026): YearFile {
    return JSON.parse(this.files.get(`habit-tracker-${year}.json`)!) as YearFile;
  }
}

const connect = (f: FakeFolder) => useFolder(f as unknown as FileSystemDirectoryHandle);
const DAY1: DayLog = { date: "2026-01-01", values: { h_med: true } };
const DAY2: DayLog = { date: "2026-01-02", values: { h_sleep: 480 } };
const days = async (year = 2026) => (await loadYear(year))?.days.map((d) => d.date);

afterEach(() => vi.unstubAllGlobals());

let folder: FakeFolder;
beforeEach(async () => {
  await eraseAll();
  await closeDb();
  current.value = null;
  today.value = "2026-12-31";
  folder = new FakeFolder("Habits");
});

it("only takes its own year files, not dated backups", () => {
  expect(yearOfFileName("habit-tracker-2026.json")).toBe(2026);
  for (const name of ["habit-tracker-2026_2026-11-11_21-30-05_chrome_linux.json", "money-tracker-2026.json", "habit-tracker-2026 (1).json"]) {
    expect(yearOfFileName(name)).toBeNull();
  }
});

it("takes the same log as the same, whatever the key order, export time and change times", async () => {
  const a = yearFile([{ date: "2026-01-01", values: { h_med: true, h_sleep: 480 } }], { lastChangedAt: "2026-01-01T00:00:00Z" });
  const b = yearFile([{ values: { h_sleep: 480, h_med: true }, date: "2026-01-01" }], { exportedAt: "2026-12-01T00:00:00Z" });
  expect(await contentHash(a)).toBe(await contentHash(b));
  expect(await contentHash({ ...a, closed: true })).not.toBe(await contentHash(a));
});

it("saves every year to a new folder, in the backup's format", async () => {
  await importYear(yearFile([], { year: 2025 }));
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  expect([...folder.files.keys()].sort()).toEqual(["habit-tracker-2025.json", "habit-tracker-2026.json"]);
  expect({ ...folder.year(), exportedAt: "" }).toEqual({ ...(await exportYear(2026)), exportedAt: "" });
  expect(folderState.value).toEqual({ kind: "saved", name: "Habits" });
});

it("loads the folder's years on a device with nothing stored, settings included", async () => {
  folder.put(yearFile([], { year: 2025 }));
  folder.put(yearFile([DAY1], { settings: { weekStart: 0 } }));
  await connect(folder);
  expect(current.value?.setup.year).toBe(2026);
  expect(await days()).toEqual(["2026-01-01"]);
  expect(await days(2025)).toEqual([]);
  expect(weekStart.value).toBe(0);
  expect(folder.writes).toBe(0);
});

it("writes a change made here, and writes nothing when nothing changed", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  await syncFolder();
  expect(folder.writes).toBe(1);
  await setValue("2026-01-02", "h_med", true);
  await syncFolder();
  expect(folder.year().days).toHaveLength(2);
  expect(folder.writes).toBe(2);
});

it("loads a change made to the file", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  folder.put(yearFile([DAY1, DAY2]));
  await syncFolder();
  expect(current.value!.days).toHaveLength(2);
  expect(folderProblems.value).toEqual([]);
});

it("saves closing a year, which sets no change time", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  await closeYear();
  await syncFolder();
  expect(folder.year().closed).toBe(true);
  expect(folder.files.has("habit-tracker-2027.json")).toBe(true);
});

it("asks when both changed, touching neither until told which to keep", async () => {
  for (const keep of ["tracker", "file"] as const) {
    await eraseAll();
    folder = new FakeFolder("Habits");
    await importYear(yearFile([DAY1]));
    await openYear(2026);
    await connect(folder);
    folder.put(yearFile([DAY1, DAY2]));
    await setValue("2026-03-01", "h_med", true);
    await syncFolder();
    await syncFolder();
    expect(folderProblems.value).toMatchObject([{ kind: "differs", year: 2026 }]);
    expect(folder.year().days).toEqual([DAY1, DAY2]);
    expect(await days()).toEqual(["2026-01-01", "2026-03-01"]);

    await syncFolder({ year: 2026, keep });
    const expected = keep === "tracker" ? ["2026-01-01", "2026-03-01"] : ["2026-01-01", "2026-01-02"];
    expect(folderProblems.value).toEqual([]);
    expect(await days()).toEqual(expected);
    expect(folder.year().days.map((d) => d.date)).toEqual(expected);
  }
});

it("asks when a folder is first connected whose file differs", async () => {
  folder.put(yearFile([DAY2]));
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  expect(folderProblems.value).toMatchObject([{ kind: "differs" }]);
  expect(folder.writes).toBe(0);
});

it("doesn't load a file over a change made while it was being read", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  folder.put(yearFile([DAY1, DAY2]));
  // Queued as the file's turn to load comes, so it lands between the decision and the load.
  let change: Promise<void> | undefined;
  folder.afterRead = async () => {
    void storeAndOpen(() => new Promise((r) => setTimeout(r, 50)), 2026);
    change = setValue("2026-03-01", "h_med", true);
  };
  await syncFolder();
  await change;
  expect(await days()).toEqual(["2026-01-01", "2026-03-01"]);
  await syncFolder();
  expect(folderProblems.value).toMatchObject([{ kind: "differs" }]);
});

it("leaves a damaged file alone until told to replace it, and still saves the other years", async () => {
  await importYear(yearFile([], { year: 2025 }));
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  for (const text of ["{ half", JSON.stringify(yearFile([], { year: 2024 })), JSON.stringify({ app: "money-tracker" })]) {
    folder.files.set("habit-tracker-2026.json", text);
    await connect(folder);
    expect(folderProblems.value).toMatchObject([{ kind: "damaged", year: 2026, stored: true }]);
    expect(folder.files.get("habit-tracker-2026.json")).toBe(text);
    expect(folder.files.has("habit-tracker-2025.json")).toBe(true);
  }
  await syncFolder({ year: 2026, keep: "tracker" });
  expect(folderProblems.value).toEqual([]);
  expect(folder.year().days).toEqual([DAY1]);
});

it("leaves a deleted year's file, doesn't load it back, and asks before a new start replaces it", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  // Deleted and started again before the folder is looked at, as when it needs reconnecting.
  folder.permission = "prompt";
  await removeYear(2026);
  await startYear(2026, HABITS);
  folder.permission = "granted";
  await syncFolder();
  expect(folderProblems.value).toMatchObject([{ kind: "differs" }]);
  expect(folder.year().days).toEqual([DAY1]);

  await removeYear(2026);
  await syncFolder();
  await syncFolder();
  expect(await loadYear(2026)).toBeNull();
  expect(folder.year().days).toEqual([DAY1]);
  expect(folderProblems.value).toEqual([]);
});

it("keeps the log when the folder is gone or not allowed, and catches up after", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  folder.gone = true;
  await setValue("2026-01-02", "h_med", true);
  await syncFolder();
  expect(folderState.value).toMatchObject({ kind: "failed", why: expect.stringContaining("isn't there") });
  folder.gone = false;
  folder.permission = "prompt";
  await syncFolder();
  expect(folderState.value).toEqual({ kind: "ask", name: "Habits" });
  expect(folder.year().days).toEqual([DAY1]);
  await reconnectFolder();
  expect(folderState.value.kind).toBe("saved");
  expect(folder.year().days).toHaveLength(2);
});

it("disconnecting, or erasing everything, leaves the files", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  await disconnectFolder();
  expect(folderState.value).toEqual({ kind: "none" });
  expect(await getSetting("folderSynced")).toBeUndefined();
  expect(await days()).toEqual(["2026-01-01"]);

  await connect(folder);
  await eraseEverything();
  await syncFolder();
  expect(folderState.value).toEqual({ kind: "none" });
  expect(await loadYear(2026)).toBeNull();
  expect(folder.year().days).toEqual([DAY1]);

  // Connected again, the folder brings it all back.
  await connect(folder);
  expect(await days()).toEqual(["2026-01-01"]);
});

it("takes an empty file, left by a first save cut short, as not there yet", async () => {
  folder.files.set("habit-tracker-2026.json", "");
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  expect(folderProblems.value).toEqual([]);
  expect(folder.writes).toBe(1);
});

it("still saves the other years when one file is in use, and says which", async () => {
  await importYear(yearFile([], { year: 2025 }));
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  folder.locked = "habit-tracker-2026.json";
  await connect(folder);
  expect(folder.files.has("habit-tracker-2025.json")).toBe(true);
  expect(folderProblems.value).toEqual([{ kind: "failed", year: 2026, why: "Another program is using the file." }]);
  folder.locked = "";
  await syncFolder();
  expect(folderProblems.value).toEqual([]);
  expect(folder.files.has("habit-tracker-2026.json")).toBe(true);
});

it("waits to load a file while something is being edited, unless it was just chosen", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  folder.put(yearFile([DAY1, DAY2]));
  vi.stubGlobal("document", { querySelector: () => ({}) });
  await syncFolder();
  expect(folderProblems.value).toEqual([{ kind: "waiting", year: 2026 }]);
  expect(await days()).toHaveLength(1);
  // It looks again by itself once the form is closed.
  vi.stubGlobal("document", { querySelector: () => null });
  await vi.waitFor(() => expect(folderProblems.value).toEqual([]), 4000);
  expect(await days()).toHaveLength(2);
});

it("doesn't count a file it loads as a backup taken", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  const before = (await loadYear(2026))!.setup.lastBackupAt;
  expect(before).toBeDefined();
  folder.put({ ...yearFile([DAY1, DAY2]), exportedAt: "2026-12-30T00:00:00.000Z" });
  await syncFolder();
  expect(await days()).toHaveLength(2);
  expect((await loadYear(2026))!.setup.lastBackupAt).toBe(before);
  await eraseEverything();
  await connect(folder);
  expect(await days()).toHaveLength(2);
  expect((await loadYear(2026))!.setup.lastBackupAt).toBeUndefined();
});

it("doesn't go back to a year left while its file was being loaded", async () => {
  await importYear(yearFile([], { year: 2025 }));
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  folder.put(yearFile([DAY1, DAY2]));
  let left: Promise<void> | undefined;
  folder.afterRead = async () => {
    void storeAndOpen(() => new Promise((r) => setTimeout(r, 50)), 2026);
    left = switchYear(2025);
  };
  await syncFolder();
  await left;
  expect(await days()).toHaveLength(2);
  expect(current.value!.setup.year).toBe(2025);
});

it("says when the folder can't be reached at all, rather than go on saying Saving", async () => {
  await importYear(yearFile([DAY1]));
  await openYear(2026);
  await connect(folder);
  kept.broken = true;
  await syncFolder();
  expect(folderState.value).toEqual({ kind: "failed", name: "Habits", why: "no database" });
  kept.broken = false;
  folder.requestPermission = async () => { throw new Error("not now"); };
  await reconnectFolder();
  expect(folderState.value).toEqual({ kind: "failed", name: "Habits", why: "not now" });
});
