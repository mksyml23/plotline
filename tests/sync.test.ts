import { afterEach, describe, expect, it, vi } from "vitest";
import { demoOutline } from "../src/lib/course";
import { getLocalCourses, loadCourses, STORE } from "../src/lib/sync";

const course = {
  id: "private-from-a",
  request: { topic: "private topic", language: "English" },
  outline: demoOutline,
  units: {},
  done: [],
  demo: true,
};

function installBrowserStorage(values: Record<string, string>) {
  const entries = new Map(Object.entries(values));
  const storage = {
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value); },
    removeItem: (key: string) => { entries.delete(key); },
  };
  vi.stubGlobal("localStorage", storage);
  vi.stubGlobal("window", { dispatchEvent: vi.fn() });
  return entries;
}

afterEach(() => vi.unstubAllGlobals());

describe("browser course ownership", () => {
  it("does not display or upload one account's browser copy to another account", async () => {
    const entries = installBrowserStorage({
      "plotline.owner": "a@example.test",
      [STORE]: JSON.stringify([course]),
    });
    const requests: Array<{ method: string; body?: { action?: string } }> = [];
    vi.stubGlobal("fetch", vi.fn(async (_url: string, init?: { method?: string; body?: string }) => {
      requests.push({ method: init?.method ?? "GET", body: init?.body ? JSON.parse(init.body) : undefined });
      return new Response(JSON.stringify({ email: "b@example.test", courses: [] }), { status: 200 });
    }));

    expect(getLocalCourses()).toEqual([]);
    expect(await loadCourses()).toEqual([]);
    expect(requests).toEqual([{ method: "GET" }, { method: "GET" }]);
    expect(entries.get("plotline.owner")).toBe("b@example.test");
    expect(JSON.parse(entries.get(STORE) ?? "null")).toEqual([]);
  });
});
