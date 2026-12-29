import { describe, it, expect } from "vitest";
import {
  findLongestCommonPrefix,
  formatCompletionCandidates,
} from "@/lib/terminalCompletion";

describe("terminalCompletion", () => {
  it("computes longest common prefix", () => {
    expect(findLongestCommonPrefix([])).toBe("");
    expect(findLongestCommonPrefix(["docker"])).toBe("docker");
    expect(findLongestCommonPrefix(["docker", "dockerfile", "docs"])).toBe("doc");
    expect(findLongestCommonPrefix(["alpha", "beta"])).toBe("");
  });

  it("sorts directories before files and wraps columns by terminal width", () => {
    const lines = formatCompletionCandidates(
      [
        { name: "zebra.txt", isDirectory: false },
        { name: "src", isDirectory: true },
        { name: "app", isDirectory: true },
        { name: "alpha.txt", isDirectory: false },
      ],
      30,
    );

    expect(lines.length).toBe(2);
    expect(lines[0]).toContain("app/");
    expect(lines[0]).toContain("src/");
    expect(lines[1]).toContain("alpha.txt");
    expect(lines[1]).toContain("zebra.txt");
  });
});
