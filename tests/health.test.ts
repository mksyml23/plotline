import { resolve } from "node:path";
import { describe, expect, it, vi } from "vitest";
import { GET } from "../src/app/api/health/route";

describe("health check", () => {
  it("reports database failures and can recover after a corrected configuration", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    try {
      vi.stubEnv("DATABASE_PATH", resolve(process.cwd(), "src"));
      expect(GET().status).toBe(503);

      vi.stubEnv("DATABASE_PATH", ":memory:");
      expect(GET().status).toBe(200);
      expect(log).toHaveBeenCalledOnce();
    } finally {
      log.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
