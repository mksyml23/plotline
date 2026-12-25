import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET, POST } from "../src/app/api/account/route";
import { demoOutline } from "../src/lib/course";

const call = async (body: object, cookie = "", headers = {}) => {
  const res = await POST(new Request("http://x/api/account", { method: "POST", headers: { "content-type": "application/json", cookie, ...headers }, body: JSON.stringify(body) }));
  return { status: res.status, json: await res.json(), cookie: res.headers.get("set-cookie")?.split(";")[0] ?? "" };
};
const read = async (cookie: string) => (await GET(new Request("http://x", { headers: { cookie } }))).json();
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
  });

  it("ends the session on logout", async () => {
    const d = await call({ action: "register", email: "d@x.nl", password });
    await call({ action: "logout" }, d.cookie);
    expect((await read(d.cookie)).email).toBeNull();
  });
});

describe("lesson progress", () => {
  it("is stored per account", async () => {
    const lesson = { visited: ["intro"], questions: {}, misconceptions: {}, updatedAt: 5 };
    const a = await call({ action: "register", email: "p@x.nl", password });
    const b = await call({ action: "register", email: "q@x.nl", password });
    await call({ action: "progress", progress: { version: 1, lessons: { "exponential-growth": lesson } } }, a.cookie);
    const empty = { action: "progress", progress: { version: 1, lessons: {} } };
    expect((await call(empty, a.cookie)).json.progress.lessons["exponential-growth"].visited).toEqual(["intro"]);
    expect(Object.keys((await call(empty, b.cookie)).json.progress.lessons)).toHaveLength(0);
  });
});
