import { isMac, isWindows, isLinux } from "@/lib/platform";

export const RELEASES_API_URL =
  "https://api.github.com/repos/palaso0/i-love-containers/releases/latest";
export const RELEASES_PAGE_URL =
  "https://github.com/palaso0/i-love-containers/releases/latest";
export const APP_FALLBACK_VERSION = "0.3.1";

const SKIPPED_VERSION_KEY = "ilc_skipped_update_version";
const LAST_CHECK_KEY = "ilc_last_update_check";
const CHECK_COOLDOWN_MS = 6 * 60 * 60 * 1000;

export interface ReleaseAsset {
  name: string;
  browser_download_url: string;
}

export interface UpdateInfo {
  currentVersion: string;
  latestVersion: string;
  hasUpdate: boolean;
  releaseUrl: string;
  downloadUrl: string;
  releaseNotes: string;
  publishedAt?: string;
}

export function normalizeVersion(version: string): string {
  return version.trim().replace(/^v/i, "").split("-")[0];
}

export function isNewerVersion(latest: string, current: string): boolean {
  const a = normalizeVersion(latest)
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const b = normalizeVersion(current)
    .split(".")
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(a.length, b.length, 3);
  for (let i = 0; i < len; i++) {
    const numA = a[i] ?? 0;
    const numB = b[i] ?? 0;
    if (numA > numB) return true;
    if (numA < numB) return false;
  }
  return false;
}

export function pickDownloadAsset(
  assets: ReleaseAsset[],
  fallbackUrl: string,
  env?: { isMac?: boolean; isWindows?: boolean; isLinux?: boolean; userAgent?: string },
): string {
  if (!Array.isArray(assets) || assets.length === 0) {
    return fallbackUrl;
  }

  const mac = env?.isMac ?? isMac;
  const win = env?.isWindows ?? isWindows;
  const linux = env?.isLinux ?? isLinux;
  const ua = (
    env?.userAgent ??
    (typeof navigator !== "undefined" ? navigator.userAgent : "")
  ).toLowerCase();

  if (mac) {
    const isIntel = ua.includes("intel") || ua.includes("x86_64");
    const preferred = assets.find((a) =>
      isIntel ? a.name.endsWith("_x64.dmg") : a.name.endsWith("_aarch64.dmg"),
    );
    const anyDmg = assets.find((a) => a.name.endsWith(".dmg"));
    return preferred?.browser_download_url || anyDmg?.browser_download_url || fallbackUrl;
  }

  if (win) {
    const exe = assets.find((a) => a.name.endsWith("-setup.exe"));
    const msi = assets.find((a) => a.name.endsWith(".msi"));
    return exe?.browser_download_url || msi?.browser_download_url || fallbackUrl;
  }

  if (linux) {
    const appImage = assets.find((a) => a.name.endsWith(".AppImage"));
    const deb = assets.find((a) => a.name.endsWith(".deb"));
    return appImage?.browser_download_url || deb?.browser_download_url || fallbackUrl;
  }

  return fallbackUrl;
}

export async function getCurrentAppVersion(): Promise<string> {
  try {
    const { getVersion } = await import("@tauri-apps/api/app");
    const version = await getVersion();
    if (version) return normalizeVersion(version);
  } catch {}
  return APP_FALLBACK_VERSION;
}

export function getSkippedVersion(): string | null {
  try {
    return localStorage.getItem(SKIPPED_VERSION_KEY);
  } catch {
    return null;
  }
}

export function skipUpdateVersion(version: string): void {
  try {
    localStorage.setItem(SKIPPED_VERSION_KEY, normalizeVersion(version));
  } catch {}
}

export function clearSkippedUpdateVersion(): void {
  try {
    localStorage.removeItem(SKIPPED_VERSION_KEY);
  } catch {}
}

export function shouldAutoCheckForUpdates(): boolean {
  try {
    const raw = localStorage.getItem(LAST_CHECK_KEY);
    if (!raw) return true;
    const lastCheck = parseInt(raw, 10);
    if (isNaN(lastCheck)) return true;
    return Date.now() - lastCheck >= CHECK_COOLDOWN_MS;
  } catch {
    return true;
  }
}

export async function checkForAppUpdate(options?: {
  force?: boolean;
}): Promise<UpdateInfo> {
  const currentVersion = await getCurrentAppVersion();
  const res = await fetch(RELEASES_API_URL, {
    headers: { Accept: "application/vnd.github+json" },
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  const data = (await res.json()) as {
    tag_name?: string;
    html_url?: string;
    body?: string;
    published_at?: string;
    assets?: ReleaseAsset[];
  };

  try {
    localStorage.setItem(LAST_CHECK_KEY, String(Date.now()));
  } catch {}

  const latestVersion = normalizeVersion(data.tag_name || currentVersion);
  const releaseUrl = data.html_url || RELEASES_PAGE_URL;
  const assets = Array.isArray(data.assets) ? data.assets : [];
  const downloadUrl = pickDownloadAsset(assets, releaseUrl);
  const hasUpdate = isNewerVersion(latestVersion, currentVersion);

  if (options?.force && hasUpdate) {
    clearSkippedUpdateVersion();
  }

  return {
    currentVersion,
    latestVersion,
    hasUpdate,
    releaseUrl,
    downloadUrl,
    releaseNotes: (data.body || "").trim(),
    publishedAt: data.published_at,
  };
}

export async function openExternalUpdateUrl(url: string): Promise<void> {
  try {
    const { invoke } = await import("@tauri-apps/api/core");
    await invoke("open_external_url", { url });
    return;
  } catch {}
  if (typeof window !== "undefined") {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}
