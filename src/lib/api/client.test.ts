import { describe, it, expect, vi, afterEach } from "vitest";
import {
  BACKEND_PORT,
  getApiUrl,
  getTerminalWsUrl,
  getAlternateTerminalWsUrl,
  apiFetch,
} from "@/lib/api/client";

describe("api client helpers", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("builds desktop backend URLs with port 41785 by default", () => {
    expect(getApiUrl("/api/containers")).toBe(
      `http://127.0.0.1:${BACKEND_PORT}/api/containers`,
    );
    expect(getTerminalWsUrl("abc123", undefined, 120, 40)).toBe(
      `ws://127.0.0.1:${BACKEND_PORT}/api/containers/abc123/pty?cols=120&rows=40`,
    );
    expect(getTerminalWsUrl("abc123", 9999)).toBe(
      "ws://127.0.0.1:9999/api/containers/abc123/pty",
    );
    expect(getAlternateTerminalWsUrl("abc123", 100, 30)).toBe(
      "ws://127.0.0.1:5173/api/containers/abc123/pty?cols=100&rows=30",
    );
  });

  it("retries transient fetch failures up to 3 attempts", async () => {
    const fetchMock = vi
      .fn()
      .mockRejectedValueOnce(new Error("network down"))
      .mockResolvedValueOnce(new Response("ok", { status: 200 }));

    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await apiFetch("/api/health");
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenCalledWith(
      `http://127.0.0.1:${BACKEND_PORT}/api/health`,
      undefined,
    );
  });
});
