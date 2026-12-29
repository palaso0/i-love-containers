import { describe, it, expect, vi, afterEach, beforeEach } from "vitest";
import {
  normalizeVersion,
  isNewerVersion,
  pickDownloadAsset,
  checkForAppUpdate,
  shouldAutoCheckForUpdates,
  skipUpdateVersion,
  getSkippedVersion,
} from "@/lib/updater";

describe("updater helpers", () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("normalizes and compares semver versions accurately", () => {
    expect(normalizeVersion("v0.3.0")).toBe("0.3.0");
    expect(normalizeVersion("0.3.0-beta.1")).toBe("0.3.0");

    expect(isNewerVersion("v0.3.0", "0.2.0")).toBe(true);
    expect(isNewerVersion("0.2.1", "0.2.0")).toBe(true);
    expect(isNewerVersion("1.0.0", "0.9.9")).toBe(true);
    expect(isNewerVersion("v0.2.0", "0.2.0")).toBe(false);
    expect(isNewerVersion("0.1.9", "0.2.0")).toBe(false);
  });

  it("picks the matching installer asset for macOS, Windows, and Linux", () => {
    const assets = [
      { name: "I.Love.Containers_0.3.0_aarch64.dmg", browser_download_url: "https://dl/arm.dmg" },
      { name: "I.Love.Containers_0.3.0_x64.dmg", browser_download_url: "https://dl/x64.dmg" },
      { name: "I.Love.Containers_0.3.0_x64-setup.exe", browser_download_url: "https://dl/win.exe" },
      { name: "I.Love.Containers_0.3.0_amd64.AppImage", browser_download_url: "https://dl/linux.AppImage" },
    ];

    expect(
      pickDownloadAsset(assets, "https://fallback", {
        isMac: true,
        isWindows: false,
        isLinux: false,
        userAgent: "Macintosh; arm64",
      }),
    ).toBe("https://dl/arm.dmg");

    expect(
      pickDownloadAsset(assets, "https://fallback", {
        isMac: true,
        isWindows: false,
        isLinux: false,
        userAgent: "Macintosh; Intel Mac OS X",
      }),
    ).toBe("https://dl/x64.dmg");

    expect(
      pickDownloadAsset(assets, "https://fallback", {
        isMac: false,
        isWindows: true,
        isLinux: false,
      }),
    ).toBe("https://dl/win.exe");

    expect(
      pickDownloadAsset(assets, "https://fallback", {
        isMac: false,
        isWindows: false,
        isLinux: true,
      }),
    ).toBe("https://dl/linux.AppImage");
  });

  it("checks GitHub releases and manages skipped versions and cooldown", async () => {
    globalThis.fetch = vi.fn().mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          tag_name: "v9.9.9",
          html_url: "https://github.com/palaso0/i-love-containers/releases/tag/v9.9.9",
          body: "Release notes",
          assets: [],
        }),
        { status: 200 },
      ),
    ) as unknown as typeof fetch;

    expect(shouldAutoCheckForUpdates()).toBe(true);
    const info = await checkForAppUpdate();

    expect(info.latestVersion).toBe("9.9.9");
    expect(info.hasUpdate).toBe(true);
    expect(shouldAutoCheckForUpdates()).toBe(false);

    skipUpdateVersion("v9.9.9");
    expect(getSkippedVersion()).toBe("9.9.9");
  });
});
