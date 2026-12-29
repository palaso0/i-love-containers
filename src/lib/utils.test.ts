import { describe, it, expect } from "vitest";
import {
  formatBytes,
  normalizePath,
  getParentPath,
  sanitizeLogMessage,
  getCleanContainerName,
  getErrorMessage,
} from "@/lib/utils";

describe("utils", () => {
  it("formats byte sizes cleanly", () => {
    expect(formatBytes(0)).toBe("0 B");
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(1024)).toBe("1 KB");
    expect(formatBytes(1024 * 1024 * 2.5)).toBe("2.5 MB");
  });

  it("normalizes paths and resolves parent directories", () => {
    expect(normalizePath("")).toBe("/");
    expect(normalizePath("///var//log/nginx/")).toBe("/var/log/nginx");
    expect(getParentPath("/")).toBeNull();
    expect(getParentPath("/var")).toBe("/");
    expect(getParentPath("/var/log/nginx")).toBe("/var/log");
  });

  it("sanitizes ANSI and Docker stream control bytes from logs", () => {
    expect(sanitizeLogMessage("\x1b[32mINFO\x1b[0m server started")).toBe(
      "INFO server started",
    );
    expect(sanitizeLogMessage("")).toBe("");
  });

  it("cleans compose container names with or without project prefix", () => {
    expect(getCleanContainerName("/myproj-api-1", "myproj")).toBe("api");
    expect(getCleanContainerName("/myproj_db_1", "myproj")).toBe("db");
    expect(getCleanContainerName("/stack-worker-2")).toBe("worker");
    expect(getCleanContainerName("/standalone")).toBe("standalone");
  });

  it("extracts readable error messages", () => {
    expect(getErrorMessage(new Error("boom"))).toBe("boom");
    expect(getErrorMessage("plain")).toBe("plain");
    expect(getErrorMessage(404)).toBe("404");
  });
});
