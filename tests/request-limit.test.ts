import { describe, expect, it } from "vitest";
import { POST as accountPost } from "../src/app/api/account/route";
import { POST as coursePost } from "../src/app/api/course/route";
import { isSameOrigin, readLimited } from "../src/lib/http";

function request(url: string, body: string) {
  return new Request(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
}

describe("bounded request bodies", () => {
  it("measures the limit in UTF-8 bytes", async () => {
    expect(await readLimited(request("http://test", "éé").body, 4)).toBe("éé");
    expect(await readLimited(request("http://test", "éé").body, 3)).toBeNull();
  });

  it("allows same-origin writes and rejects cross-origin browser writes", () => {
    expect(isSameOrigin(new Request("http://test/api/account", {
      method: "POST",
      headers: { origin: "http://test", "sec-fetch-site": "same-origin" },
    }))).toBe(true);
    expect(isSameOrigin(new Request("http://test/api/account", {
      method: "POST",
      headers: { origin: "https://attacker.example", "sec-fetch-site": "same-site" },
    }))).toBe(false);
    expect(isSameOrigin(new Request("http://test/api/account", {
      method: "POST",
      headers: { "sec-fetch-site": "cross-site" },
    }))).toBe(false);
  });

  it("cancels the request stream as soon as the byte limit is exceeded", async () => {
    let cancelled = false;
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new TextEncoder().encode("too large"));
      },
      cancel() {
        cancelled = true;
      },
    });
    expect(await readLimited(body, 3)).toBeNull();
    expect(cancelled).toBe(true);
  });

  it("rejects oversized account and course API requests", async () => {
    const account = await accountPost(request("http://test/api/account", "x".repeat(500_001)));
    const course = await coursePost(request("http://test/api/course", "x".repeat(20_001)));

    expect(account.status).toBe(413);
    expect(course.status).toBe(413);
  });
});
