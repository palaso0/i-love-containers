import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const xtermInstances: Array<{
  options: Record<string, unknown>;
  cols: number;
  rows: number;
  open: ReturnType<typeof vi.fn>;
  write: ReturnType<typeof vi.fn>;
  writeln: ReturnType<typeof vi.fn>;
  clear: ReturnType<typeof vi.fn>;
  dispose: ReturnType<typeof vi.fn>;
}> = [];

const fitCalls: number[] = [];

vi.mock("@xterm/xterm", () => {
  class MockTerminal {
    options: Record<string, unknown>;
    cols: number;
    rows: number;
    open = vi.fn();
    write = vi.fn();
    writeln = vi.fn();
    clear = vi.fn();
    dispose = vi.fn();
    loadAddon = vi.fn();
    onData = vi.fn(() => ({ dispose: vi.fn() }));
    onResize = vi.fn(() => ({ dispose: vi.fn() }));
    attachCustomKeyEventHandler = vi.fn();

    constructor(opts: Record<string, unknown>) {
      this.options = { ...opts };
      this.cols = Number(opts.cols ?? 80);
      this.rows = Number(opts.rows ?? 24);
      xtermInstances.push(this);
    }
  }
  return { Terminal: MockTerminal };
});

vi.mock("@xterm/addon-fit", () => {
  class MockFitAddon {
    fit = vi.fn(() => {
      const latest = xtermInstances[xtermInstances.length - 1];
      if (latest) {
        latest.cols = 132;
        latest.rows = 36;
      }
      fitCalls.push(1);
    });
  }
  return { FitAddon: MockFitAddon };
});

interface MockSocket {
  url: string;
  readyState: number;
  binaryType: string;
  sent: string[];
  onopen: (() => void) | null;
  onmessage: ((event: { data: string | ArrayBuffer }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
  send: ReturnType<typeof vi.fn>;
  close: ReturnType<typeof vi.fn>;
}

const createdSockets: MockSocket[] = [];

class FakeWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  url: string;
  readyState = FakeWebSocket.OPEN;
  binaryType = "blob";
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((event: { data: string | ArrayBuffer }) => void) | null = null;
  onclose: (() => void) | null = null;
  onerror: (() => void) | null = null;
  send = vi.fn((data: string) => {
    this.sent.push(data);
  });
  close = vi.fn(() => {
    this.readyState = FakeWebSocket.CLOSED;
  });

  constructor(url: string) {
    this.url = url;
    createdSockets.push(this);
  }
}

import {
  getOrCreateTerminalSession,
  clearAllTerminalSessions,
} from "@/lib/terminalSessionManager";

describe("terminalSessionManager", () => {
  const originalWebSocket = globalThis.WebSocket;

  beforeEach(() => {
    xtermInstances.length = 0;
    fitCalls.length = 0;
    createdSockets.length = 0;
    localStorage.clear();
    globalThis.WebSocket = FakeWebSocket as unknown as typeof WebSocket;
  });

  afterEach(() => {
    clearAllTerminalSessions();
    globalThis.WebSocket = originalWebSocket;
  });

  it("disables convertEol and defers WebSocket connection until attached and fitted", () => {
    const session = getOrCreateTerminalSession("abc123456789", "api", true);

    expect(xtermInstances).toHaveLength(1);
    expect(xtermInstances[0].options.convertEol).toBe(false);
    expect(createdSockets).toHaveLength(0);
    expect(xtermInstances[0].open).not.toHaveBeenCalled();

    const hostEl = document.createElement("div");
    Object.defineProperty(session.wrapperEl, "clientWidth", { value: 900 });
    Object.defineProperty(session.wrapperEl, "clientHeight", { value: 500 });

    session.attach(hostEl);

    expect(xtermInstances[0].open).toHaveBeenCalledWith(session.wrapperEl);
    expect(fitCalls.length).toBeGreaterThanOrEqual(1);
    expect(createdSockets).toHaveLength(1);
    expect(createdSockets[0].url).toContain("cols=132&rows=36");
  });

  it("sends resize payload when pty-ready arrives and clamps zoom bounds", () => {
    const session = getOrCreateTerminalSession("def987654321", "web", false);
    const hostEl = document.createElement("div");
    Object.defineProperty(session.wrapperEl, "clientWidth", { value: 900 });
    Object.defineProperty(session.wrapperEl, "clientHeight", { value: 500 });

    session.attach(hostEl);
    const ws = createdSockets[0];
    ws.onmessage?.({ data: '{"type":"pty-ready","cols":132,"rows":36}' });

    expect(ws.sent).toContain(
      JSON.stringify({ type: "resize", cols: 132, rows: 36 }),
    );

    for (let i = 0; i < 20; i++) {
      session.zoomIn();
    }
    expect(session.fontSize).toBe(30);

    for (let i = 0; i < 30; i++) {
      session.zoomOut();
    }
    expect(session.fontSize).toBe(9);

    session.resetZoom();
    expect(session.fontSize).toBe(12.5);
  });
});
