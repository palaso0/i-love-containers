import { describe, it, expect, vi } from "vitest";
import type { Terminal as XTerm } from "@xterm/xterm";
import {
  getPrevWordIndex,
  getNextWordIndex,
  setupTerminalInput,
} from "@/lib/terminalInput";

function createMockTerm(cols = 20) {
  const writes: string[] = [];
  let dataHandler: ((data: string) => void) | null = null;
  let keyHandler: ((event: KeyboardEvent) => boolean) | null = null;

  const term = {
    cols,
    rows: 10,
    write: vi.fn((data: string) => {
      writes.push(data);
    }),
    writeln: vi.fn((data: string) => {
      writes.push(`${data}\r\n`);
    }),
    clear: vi.fn(),
    hasSelection: vi.fn(() => false),
    getSelection: vi.fn(() => ""),
    selectAll: vi.fn(),
    attachCustomKeyEventHandler: vi.fn(
      (handler: (event: KeyboardEvent) => boolean) => {
        keyHandler = handler;
      },
    ),
    onData: vi.fn((handler: (data: string) => void) => {
      dataHandler = handler;
      return { dispose: vi.fn() };
    }),
  };

  return {
    term: term as unknown as XTerm,
    mock: term,
    writes,
    emitData: (data: string) => {
      if (dataHandler) dataHandler(data);
    },
    emitKey: (init: Partial<KeyboardEvent> & { key: string; type?: string }) => {
      const event = {
        type: "keydown",
        metaKey: false,
        ctrlKey: false,
        altKey: false,
        shiftKey: false,
        preventDefault: vi.fn(),
        ...init,
      } as unknown as KeyboardEvent;
      return keyHandler ? keyHandler(event) : true;
    },
  };
}

describe("terminalInput word navigation helpers", () => {
  it("finds previous word boundaries", () => {
    expect(getPrevWordIndex("echo hello world", 16)).toBe(11);
    expect(getPrevWordIndex("echo hello world", 11)).toBe(5);
    expect(getPrevWordIndex("echo hello   ", 13)).toBe(5);
    expect(getPrevWordIndex("echo", 0)).toBe(0);
  });

  it("finds next word boundaries", () => {
    expect(getNextWordIndex("echo hello world", 0)).toBe(5);
    expect(getNextWordIndex("echo hello world", 5)).toBe(11);
    expect(getNextWordIndex("echo   world", 0)).toBe(7);
    expect(getNextWordIndex("echo", 4)).toBe(4);
  });
});

describe("setupTerminalInput", () => {
  it("wraps long commands across multiple rows without overwriting previous lines", () => {
    const { term, writes, emitData } = createMockTerm(20);
    const ansiPrompt = "\x1b[1;36mapp\x1b[0m $ ";
    const controller = setupTerminalInput({
      term,
      getPrompt: () => ansiPrompt,
      onExecute: vi.fn(async () => {}),
    });

    controller.redraw();
    writes.length = 0;

    emitData("12345678901234");
    expect(controller.getBuffer()).toBe("12345678901234");
    expect(writes[0]).toBe(`\r\x1b[J${ansiPrompt}12345678901234\r\n\r`);

    writes.length = 0;
    emitData("X");
    expect(writes[0]).toBe(`\x1b[1A\r\x1b[J${ansiPrompt}12345678901234X\r\x1b[1C`);

    writes.length = 0;
    emitData("YYYYYYYYYYYYYYYYYYYY");
    expect(writes[0]).toBe(
      `\x1b[1A\r\x1b[J${ansiPrompt}12345678901234XYYYYYYYYYYYYYYYYYYYY\r\x1b[1C`,
    );

    controller.dispose();
  });

  it("repositions cursor accurately across wrapped lines on Home and End", () => {
    const { term, writes, emitKey } = createMockTerm(20);
    const controller = setupTerminalInput({
      term,
      getPrompt: () => "$ ",
      onExecute: vi.fn(async () => {}),
    });

    controller.setBuffer("abcdefghijklmnopqrstuvwxyz");
    writes.length = 0;

    emitKey({ key: "Home" });
    expect(controller.getCursorPos()).toBe(0);
    expect(writes[0]).toContain("\x1b[1A");
    expect(writes[0]).toMatch(/\x1b\[1A\r\x1b\[2C$/);

    writes.length = 0;
    emitKey({ key: "End" });
    expect(controller.getCursorPos()).toBe(26);
    expect(writes[0]).toMatch(/\r\x1b\[8C$/);

    controller.dispose();
  });

  it("executes commands, records history, and resets wrapped row tracking on Enter", async () => {
    const { term, writes, emitData } = createMockTerm(20);
    const onExecute = vi.fn(async () => {});
    const controller = setupTerminalInput({
      term,
      getPrompt: () => "$ ",
      onExecute,
    });

    controller.setBuffer("echo a-very-long-command-that-wraps");
    writes.length = 0;

    emitData("\r");
    await vi.waitFor(() => {
      expect(onExecute).toHaveBeenCalledWith(
        "echo a-very-long-command-that-wraps",
      );
    });

    expect(controller.getBuffer()).toBe("");
    const lastWrite = writes[writes.length - 1];
    expect(lastWrite).not.toContain("\x1b[1A");
    expect(lastWrite).toBe("\r\x1b[J$ \r\x1b[2C");

    emitData("\x1b[A");
    expect(controller.getBuffer()).toBe("echo a-very-long-command-that-wraps");

    emitData("\x1b[B");
    expect(controller.getBuffer()).toBe("");

    controller.dispose();
  });

  it("handles Ctrl+C, Ctrl+U, Ctrl+K, and Backspace", () => {
    const { term, emitData } = createMockTerm(40);
    const controller = setupTerminalInput({
      term,
      getPrompt: () => "$ ",
      onExecute: vi.fn(async () => {}),
    });

    controller.setBuffer("hello world", 5);
    emitData("\x0b");
    expect(controller.getBuffer()).toBe("hello");

    emitData("\x7f");
    expect(controller.getBuffer()).toBe("hell");

    emitData("\x15");
    expect(controller.getBuffer()).toBe("");

    controller.setBuffer("running");
    emitData("\x03");
    expect(controller.getBuffer()).toBe("");
    expect(controller.getCursorPos()).toBe(0);

    controller.dispose();
  });
});
