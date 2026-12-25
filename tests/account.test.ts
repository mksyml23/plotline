import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../src/app/api/account/route";
import { demoOutline } from "../src/lib/course";

const call = async (body: object, cookie = "", headers = {}) => {
  const res = await POST(new Request("http://x/api/account", { method: "POST", headers: { "content-type": "application/json", cookie, ...headers }, body: JSON.stringify(body) }));
  const setCookie = res.headers.get("set-cookie") ?? "";
  return { status: res.status, json: await res.json(), cookie: setCookie.split(";")[0] ?? "", setCookie };
};
const read = async (cookie: string) => (await GET(new Request("http://x", { headers: { cookie } }))).json();
const readResponse = (cookie: string) => GET(new Request("http://x", { headers: { cookie } }));
const course = { id: "c1", request: { topic: "t", language: "English" }, outline: demoOutline, units: {}, done: ["0.0"], demo: true };
const password = "long-password";

describe("accounts", () => {
  beforeEach(() => { vi.stubEnv("DATABASE_PATH", ":memory:"); });

  it("keeps each user's courses private and merges progress", async () => {
    const a = await call({ action: "register", email: "a@x.nl", password });
    const b = await call({ action: "register", email: "b@x.nl", password });
    expect((await call({ action: "save", course }, a.cookie)).status).toBe(200);
    await call({ action: "save", course: { ...course, done: ["0.1"] } }, a.cookie);
    const again = await call({ action: "login", email: "a@x.nl", password });
    expect((await read(again.cookie)).courses[0].done).toEqual(["0.0", "0.1"]);
    expect((await read(b.cookie)).courses).toHaveLength(0);
  });

  it("rejects bad logins, anonymous saves and cross-site posts", async () => {
    await call({ action: "register", email: "c@x.nl", password });
    expect((await call({ action: "register", email: "c@x.nl", password })).status).toBe(409);
    expect((await call({ action: "login", email: "c@x.nl", password: "wrong-password" })).status).toBe(401);
    expect((await call({ action: "save", course })).status).toBe(401);
    expect((await call({ action: "logout" }, "", { "sec-fetch-site": "cross-site" })).status).toBe(403);
    expect((await call({ action: "logout" }, "", { origin: "https://attacker.example" })).status).toBe(403);
  });

  it("ends the session on logout", async () => {
    const d = await call({ action: "register", email: "d@x.nl", password });
    await call({ action: "logout" }, d.cookie);
    expect((await read(d.cookie)).email).toBeNull();
  });

  it("deletes an account only after password confirmation and revokes every session", async () => {
    const first = await call({ action: "register", email: "delete@x.nl", password });
    const second = await call({ action: "login", email: "delete@x.nl", password });
    expect((await call({ action: "save", course }, first.cookie)).status).toBe(200);
    await call({
      action: "progress",
      progress: { version: 1, lessons: { "exponential-growth": { visited: ["multiply"], questions: {}, misconceptions: {}, updatedAt: 10 } } },
    }, first.cookie);

    expect((await call({ action: "delete", password: "incorrect-password" }, first.cookie)).status).toBe(403);
    expect((await read(second.cookie)).email).toBe("delete@x.nl");

    const deleted = await call({ action: "delete", password }, first.cookie);
    expect(deleted.status).toBe(200);
    expect(deleted.cookie).toContain("session=");
    expect(deleted.setCookie).toContain("Max-Age=0");
    expect((await read(second.cookie)).email).toBeNull();
    expect((await read(second.cookie)).courses).toEqual([]);
    const expired = await readResponse(second.cookie);
    expect((await expired.json()).sessionExpired).toBe(true);
    expect(expired.headers.get("set-cookie")).toContain("Max-Age=0");
    expect((await call({ action: "save", course }, second.cookie)).status).toBe(401);

    const recreated = await call({ action: "register", email: "delete@x.nl", password });
    expect(recreated.status).toBe(200);
    expect((await read(recreated.cookie)).courses).toEqual([]);
    const progress = await call({ action: "progress", progress: { version: 1, lessons: {} } }, recreated.cookie);
    expect(progress.json.progress.lessons).toEqual({});
  });
});

describe("lesson progress", () => {
  it("is stored per account", async () => {
    const lesson = { visited: ["multiply"], questions: {}, misconceptions: {}, updatedAt: 5 };
    const a = await call({ action: "register", email: "p@x.nl", password });
    const b = await call({ action: "register", email: "q@x.nl", password });
    await call({ action: "progress", progress: { version: 1, lessons: { "exponential-growth": lesson } } }, a.cookie);
    const empty = { action: "progress", progress: { version: 1, lessons: {} } };
    expect((await call(empty, a.cookie)).json.progress.lessons["exponential-growth"].visited).toEqual(["multiply"]);
    expect(Object.keys((await call(empty, b.cookie)).json.progress.lessons)).toHaveLength(0);
  });

  it("merges simultaneous progress writes without dropping either device's work", async () => {
    const user = await call({ action: "register", email: "merge@x.nl", password });
    const update = (section: string, updatedAt: number) => call({
      action: "progress",
      progress: { version: 1, lessons: { "exponential-growth": { visited: [section], questions: {}, misconceptions: {}, updatedAt } } },
    }, user.cookie);
    await Promise.all([update("multiply", 10), update("factor", 20)]);
    const saved = await call({ action: "progress", progress: { version: 1, lessons: {} } }, user.cookie);
    expect(saved.json.progress.lessons["exponential-growth"].visited).toEqual(["multiply", "factor"]);
  });
});
