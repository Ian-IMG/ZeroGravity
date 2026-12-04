import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { buildSwarmInjectionScript, buildSwarmPayload } from "../src/main/swarm-bridge.js";
import type { RuntimeState } from "../src/protocol.js";
import type { PluginStorageStore } from "../src/main/storage.js";

interface DrawRect {
  x: number;
  y: number;
  w: number;
  h: number;
  fillStyle: string;
}

class MockNode {
  parentElement: MockEl | null = null;
  constructor(
    public readonly nodeType: number,
    public _text = ""
  ) {}
  get textContent(): string {
    return this._text;
  }
  set textContent(v: string) {
    this._text = String(v);
  }
}

class MockEl extends MockNode {
  readonly tagName: string;
  readonly attrs = new Map<string, string>();
  readonly dataset: Record<string, string> = {};
  childNodes: MockNode[] = [];
  width = 0;
  height = 0;
  drawCalls = 0;
  rects: DrawRect[] = [];
  src = "";

  constructor(tag: string, text = "") {
    super(1, "");
    this.tagName = tag.toUpperCase();
    if (text) this.appendChild(new MockNode(3, text));
  }

  get children(): MockEl[] {
    return this.childNodes.filter((c): c is MockEl => c.nodeType === 1);
  }
  get className(): string {
    return this.attrs.get("class") ?? "";
  }
  set className(v: string) {
    this.attrs.set("class", String(v));
  }
  override get textContent(): string {
    return this.childNodes.map((c) => c.textContent).join("");
  }
  override set textContent(v: string) {
    this.childNodes = [new MockNode(3, String(v))];
  }
  setAttribute(k: string, v: string): void {
    this.attrs.set(k, String(v));
  }
  getAttribute(k: string): string | null {
    return this.attrs.get(k) ?? null;
  }
  removeAttribute(k: string): void {
    this.attrs.delete(k);
  }
  appendChild<T extends MockNode>(ch: T): T {
    ch.parentElement = this;
    this.childNodes.push(ch);
    return ch;
  }
  append(...nodes: MockNode[]): void {
    for (const n of nodes) this.appendChild(n);
  }
  prepend(...nodes: MockNode[]): void {
    for (const n of [...nodes].reverse()) {
      n.parentElement = this;
      this.childNodes.unshift(n);
    }
  }
  remove(): void {
    if (!this.parentElement) return;
    this.parentElement.childNodes = this.parentElement.childNodes.filter((c) => c !== this);
  }
  closest(sel: string): MockEl | null {
    let cur: MockEl | null = this;
    while (cur) {
      if (cur.matches(sel)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }
  getContext() {
    let currentFill = "";
    return {
      imageSmoothingEnabled: true,
      get fillStyle() {
        return currentFill;
      },
      set fillStyle(val: string) {
        currentFill = String(val);
      },
      clearRect: () => {
        this.rects = [];
        this.drawCalls = 0;
      },
      fillRect: (x: number, y: number, w: number, h: number) => {
        this.drawCalls++;
        this.rects.push({ x, y, w, h, fillStyle: currentFill });
      }
    };
  }
  toDataURL(): string {
    const hash = this.rects.map((r) => `${r.x},${r.y}:${r.fillStyle}`).join("|");
    return `data:image/png;base64,ZD_${this.drawCalls}_${hash.length}`;
  }
  matches(sel: string): boolean {
    return sel.split(",").some((part) => {
      const s = part.trim();
      if (s === this.tagName.toLowerCase()) return true;
      if (s === ".msg-av.bee") {
        const cls = this.className.split(/\s+/);
        return cls.includes("msg-av") && cls.includes("bee");
      }
      if (s.startsWith(".") && this.className.split(/\s+/).includes(s.slice(1))) return true;
      const am = s.match(/^([a-z]*)\[([^=\]]+)(?:=["']([^"']*)["'])?\]$/i);
      if (am) {
        const [, tag, attr, val] = am;
        if (tag && tag.toLowerCase() !== this.tagName.toLowerCase()) return false;
        if (!this.attrs.has(attr!)) return false;
        return val === undefined || this.attrs.get(attr!) === val;
      }
      if (s === "svg polygon") return this.tagName === "POLYGON" && this.parentElement?.tagName === "SVG";
      return false;
    });
  }
  querySelectorAll(sel: string): MockEl[] {
    const out: MockEl[] = [];
    const walk = (node: MockEl) => {
      for (const ch of node.children) {
        if (ch.matches(sel)) out.push(ch);
        walk(ch);
      }
    };
    walk(this);
    return out;
  }
  querySelector(sel: string): MockEl | null {
    return this.querySelectorAll(sel)[0] ?? null;
  }
}

function createHarness() {
  const repoRoot = path.resolve(import.meta.dirname, "../../..");
  const pluginDir = path.join(repoRoot, "community/plugins/zero-day-terminal");
  const manifest = JSON.parse(fs.readFileSync(path.join(pluginDir, "plugin.json"), "utf8")) as Record<string, unknown>;
  const swarmJs = fs.readFileSync(path.join(pluginDir, "swarm.js"), "utf8");
  const swarmCss = fs.readFileSync(path.join(pluginDir, "styles/swarm.css"), "utf8");

  const documentElement = new MockEl("html");
  const head = new MockEl("head");
  const body = new MockEl("body");
  documentElement.append(head, body);

  const subtabs = new MockEl("div");
  const bOverview = new MockEl("button", "Overview");
  const bBoard = new MockEl("button", "Board 9");
  const bMembers = new MockEl("button", "Members 19");
  const bGraph = new MockEl("button", "Graph");
  subtabs.append(bOverview, bBoard, bMembers, bGraph);

  const bHive = new MockEl("button", "Hive");
  const bMentions = new MockEl("button", "Mentions");
  const graphWrap = new MockEl("div");
  const svg = new MockEl("svg");
  svg.append(new MockEl("polygon"), new MockEl("polygon"));
  graphWrap.append(svg);

  const sWorking = new MockEl("span", "working");
  const sWaiting = new MockEl("span", "waiting");
  const sStopped = new MockEl("span", "stopped");
  const sKilled = new MockEl("span", "killed");
  body.append(subtabs, bHive, bMentions, graphWrap, sWorking, sWaiting, sStopped, sKilled);

  const msgRow = new MockEl("div");
  msgRow.setAttribute("data-agent", "cipher");
  const msgAv = new MockEl("span");
  msgAv.className = "msg-av bee";
  const msgImg = new MockEl("img");
  msgAv.append(msgImg);
  msgRow.append(msgAv);
  body.append(msgRow);

  const origBeeSrc = vi.fn((_name: string) => "orig-bee-src");
  const origAvatarHtml = vi.fn((_name: string) => "orig-avatar-html");
  const origMap = vi.fn((..._args: unknown[]) => "mapped");
  const origUpdate = vi.fn((..._args: unknown[]) => "updated");
  const clearIntervalSpy = vi.fn();

  const mockDoc = {
    documentElement,
    head,
    body,
    createElement: (tag: string) => new MockEl(tag),
    querySelector: (sel: string) => documentElement.querySelector(sel),
    querySelectorAll: (sel: string) => documentElement.querySelectorAll(sel)
  };
  const mockWin = {
    SwarmHive: {
      beeSrc: origBeeSrc,
      avatarHtml: origAvatarHtml,
      map: origMap,
      update: origUpdate
    },
    setInterval: () => 42,
    clearInterval: clearIntervalSpy
  };

  function makeState(enabled = true): RuntimeState {
    return {
      version: "3.1.0",
      hostVersion: "2.37.0",
      directories: { root: "/tmp", themes: "/tmp/themes", plugins: "/tmp/plugins" },
      settings: {
        schemaVersion: 1,
        themes: { enabled: [] },
        plugins: { developerMode: true, enabled: enabled ? ["zero-day-terminal"] : [] },
        reapplyAfterHostUpdate: true
      },
      themes: [],
      plugins: [
        {
          id: "zero-day-terminal",
          name: "Zero-Day Terminal",
          description: "Test",
          author: "Ian-IMG",
          version: "1.0.0",
          source: "https://github.com/Ian-IMG/ZeroGravity",
          swarm: swarmJs,
          swarmStyles: swarmCss,
          enabled
        }
      ],
      diagnostics: []
    };
  }

  function makeStorage(overrides: Record<string, unknown> = {}): PluginStorageStore {
    return {
      namespace: () => ({
        "setting:palette": "phosphor",
        "setting:scanlines": true,
        "setting:terminalLabels": true,
        ...overrides
      })
    } as unknown as PluginStorageStore;
  }

  return {
    manifest,
    documentElement,
    head,
    body,
    bOverview,
    bBoard,
    bMembers,
    bGraph,
    bHive,
    bMentions,
    graphWrap,
    sWorking,
    sWaiting,
    sStopped,
    sKilled,
    msgImg,
    mockDoc,
    mockWin,
    origBeeSrc,
    origAvatarHtml,
    origMap,
    origUpdate,
    clearIntervalSpy,
    makeState,
    makeStorage
  };
}

describe("Zero-Day Terminal Swarm Visualization", () => {
  it("declares valid plugin.json manifest fields for SwarmBridge", () => {
    const h = createHarness();
    expect(h.manifest.name).toBe("Zero-Day Terminal");
    expect(h.manifest.main).toBe("index.js");
    expect(h.manifest.styles).toEqual(["styles/ui.css"]);
    expect(h.manifest.swarm).toBe("swarm.js");
    expect(h.manifest.swarmStyles).toEqual(["styles/swarm.css"]);
    expect(h.manifest.source).toBe("https://github.com/Ian-IMG/ZeroGravity");
  });

  it("assigns Coordinator `root`, matches named operatives, auto-assigns 12 unique archetypes, and falls back to tinted `node-bot` beyond 12 workers", () => {
    const h = createHarness();

    const names = [
      "coordinator",
      "lead",
      "daemon",
      "cipher-ops",
      "exploit",
      ...Array.from({ length: 15 }, (_, i) => `worker-${i + 1}`)
    ];

    const wraps = names.map((name, idx) => {
      const w = new MockEl("span");
      w.className = "beewrap";
      w.setAttribute("data-bee", name);
      const state = idx === 2 ? "waiting" : idx === 3 ? "stopped" : idx === 4 ? "killed" : "working";
      w.setAttribute("data-state", state);
      w.append(new MockEl("canvas"), new MockEl("canvas"));
      h.body.append(w);
      return w;
    });

    const payload = buildSwarmPayload(h.makeState(true), h.makeStorage());
    const script = buildSwarmInjectionScript(payload);
    const res = vm.runInNewContext(script, { document: h.mockDoc, window: h.mockWin }) as {
      ok: boolean;
      plugins: string[];
    };

    expect(res).toEqual({ ok: true, themes: 0, plugins: ["zero-day-terminal"] });
    expect(h.head.querySelector('style[data-bettergravity-swarm-style="zero-day-terminal"]')).not.toBeNull();
    expect(h.documentElement.getAttribute("data-zd-palette")).toBe("phosphor");
    expect(h.documentElement.getAttribute("data-zd-scanlines")).toBe("on");

    // Sticky Matrix banner & reskinned tabs/buttons
    const banner = h.body.querySelector(".zd-swarm-banner");
    expect(banner).not.toBeNull();
    expect(banner?.textContent).toContain("ZERO-DAY OPS");
    expect(banner?.textContent).toContain("19 NODES");
    expect(h.bOverview.textContent).toBe("SysMap");
    expect(h.bBoard.textContent).toBe("Comms 9");
    expect(h.bMembers.textContent).toBe("Nodes 19");
    expect(h.bGraph.textContent).toBe("Topology");
    expect(h.bHive.textContent).toBe("HexGrid");
    expect(h.bMentions.textContent).toBe("Signals");
    expect(h.graphWrap.getAttribute("data-zd-swarm-graph")).toBe("true");

    // Status badges
    expect(h.sWorking.getAttribute("data-zd-status")).toBe("working");
    expect(h.sWaiting.getAttribute("data-zd-status")).toBe("waiting");
    expect(h.sStopped.getAttribute("data-zd-status")).toBe("stopped");
    expect(h.sKilled.getAttribute("data-zd-status")).toBe("killed");

    // Coordinator / Lead -> `root`
    expect(wraps[0]!.getAttribute("data-zd-operative")).toBe("root");
    expect(wraps[1]!.getAttribute("data-zd-operative")).toBe("root");

    // Named operatives matched directly
    expect(wraps[2]!.getAttribute("data-zd-operative")).toBe("daemon");
    expect(wraps[3]!.getAttribute("data-zd-operative")).toBe("cipher");
    expect(wraps[4]!.getAttribute("data-zd-operative")).toBe("exploit");

    // Next 9 generic workers get the remaining 9 unique archetypes with no duplicates
    const autoAssigned = wraps.slice(5, 14).map((w) => w.getAttribute("data-zd-operative"));
    expect(new Set(autoAssigned).size).toBe(9);
    expect(autoAssigned).not.toContain("node-bot");
    expect(autoAssigned).not.toContain("root");
    expect(autoAssigned).not.toContain("daemon");
    expect(autoAssigned).not.toContain("cipher");
    expect(autoAssigned).not.toContain("exploit");

    // Remaining 6 overflow workers get deterministic `node-bot` fallback with valid phosphor tints
    const overflowWraps = wraps.slice(14);
    expect(overflowWraps).toHaveLength(6);
    for (const w of overflowWraps) {
      expect(w.getAttribute("data-zd-operative")).toBe("node-bot");
      const tint = w.getAttribute("data-zd-tint");
      expect(tint).toMatch(/^#[0-9a-f]{6}$/i);
    }

    // Verify 22x18 canvases were painted for working, waiting, stopped, and killed states
    const rootCanvases = wraps[0]!.querySelectorAll("canvas");
    expect(rootCanvases[0]!.width).toBe(22);
    expect(rootCanvases[0]!.height).toBe(18);
    expect(rootCanvases[0]!.drawCalls).toBeGreaterThan(20);
    expect(rootCanvases[1]!.drawCalls).toBeGreaterThan(20);
    // Working frame 0 and frame 1 differ (2-frame animation)
    expect(rootCanvases[0]!.rects).not.toEqual(rootCanvases[1]!.rects);

    // Waiting/stopped draw standby dim overlay, killed draws crimson redline termination
    const waitingCanvas = wraps[2]!.querySelectorAll("canvas")[0]!;
    expect(waitingCanvas.rects.some((r) => r.fillStyle === "rgba(2, 10, 6, 0.36)")).toBe(true);
    const killedCanvas = wraps[4]!.querySelectorAll("canvas")[0]!;
    expect(killedCanvas.rects.some((r) => r.fillStyle === "#ff2a55")).toBe(true);

    // Message avatar img updated
    expect(h.msgImg.src).toMatch(/^data:image\/png;base64,ZD_/);
  });

  it("overrides SwarmHive hooks, supports live settings updates, and cleans up completely on dispose", () => {
    const h = createHarness();
    const initialPayload = buildSwarmPayload(h.makeState(true), h.makeStorage());
    vm.runInNewContext(buildSwarmInjectionScript(initialPayload), {
      document: h.mockDoc,
      window: h.mockWin
    });

    // SwarmHive hooks overridden
    expect(h.mockWin.SwarmHive.beeSrc).not.toBe(h.origBeeSrc);
    expect(h.mockWin.SwarmHive.avatarHtml).not.toBe(h.origAvatarHtml);
    expect(h.mockWin.SwarmHive.map).not.toBe(h.origMap);
    expect(h.mockWin.SwarmHive.update).not.toBe(h.origUpdate);

    const beeDataUrl = h.mockWin.SwarmHive.beeSrc("kernel");
    expect(beeDataUrl).toMatch(/^data:image\/png;base64,ZD_/);

    const avatarHtml = h.mockWin.SwarmHive.avatarHtml("ghost");
    expect(avatarHtml).toContain('class="msg-av bee"');
    expect(avatarHtml).toContain('data-zd-name="ghost"');
    expect(avatarHtml).toContain('width="22" height="18"');

    // Wrapped map & update call originals AND paint newly added operatives synchronously
    const lateWorker = new MockEl("span");
    lateWorker.className = "beewrap";
    lateWorker.setAttribute("data-bee", "scanner");
    lateWorker.setAttribute("data-state", "working");
    lateWorker.append(new MockEl("canvas"), new MockEl("canvas"));
    h.body.append(lateWorker);

    expect(h.mockWin.SwarmHive.map()).toBe("mapped");
    expect(h.origMap).toHaveBeenCalledTimes(1);
    expect(lateWorker.getAttribute("data-zd-operative")).toBe("scanner");

    expect(h.mockWin.SwarmHive.update()).toBe("updated");
    expect(h.origUpdate).toHaveBeenCalledTimes(1);

    // Live update: switch palette, disable scanlines & terminalLabels
    const updatedPayload = buildSwarmPayload(
      h.makeState(true),
      h.makeStorage({
        "setting:palette": "toxic-neon",
        "setting:scanlines": false,
        "setting:terminalLabels": false
      })
    );
    vm.runInNewContext(buildSwarmInjectionScript(updatedPayload), {
      document: h.mockDoc,
      window: h.mockWin
    });

    expect(h.documentElement.getAttribute("data-zd-palette")).toBe("toxic-neon");
    expect(h.documentElement.getAttribute("data-zd-scanlines")).toBe("off");
    expect(h.bOverview.textContent).toBe("Overview");
    expect(h.bBoard.textContent).toBe("Board 9");
    expect(h.bMembers.textContent).toBe("Members 19");
    expect(h.bGraph.textContent).toBe("Graph");
    expect(h.bHive.textContent).toBe("Hive");
    expect(h.bMentions.textContent).toBe("Mentions");

    // Re-enable terminalLabels, then disable plugin to test full onDispose restoration
    const relabeledPayload = buildSwarmPayload(
      h.makeState(true),
      h.makeStorage({ "setting:terminalLabels": true })
    );
    vm.runInNewContext(buildSwarmInjectionScript(relabeledPayload), {
      document: h.mockDoc,
      window: h.mockWin
    });
    expect(h.bOverview.textContent).toBe("SysMap");

    const disabledPayload = buildSwarmPayload(h.makeState(false), h.makeStorage());
    const afterDisable = vm.runInNewContext(buildSwarmInjectionScript(disabledPayload), {
      document: h.mockDoc,
      window: h.mockWin
    }) as { ok: boolean; plugins: string[] };

    expect(afterDisable.ok).toBe(true);
    expect(afterDisable.plugins).toEqual([]);
    expect(h.clearIntervalSpy).toHaveBeenCalledWith(42);
    expect(h.body.querySelector(".zd-swarm-banner")).toBeNull();
    expect(h.documentElement.getAttribute("data-zd-palette")).toBeNull();
    expect(h.documentElement.getAttribute("data-zd-scanlines")).toBeNull();
    expect(h.graphWrap.getAttribute("data-zd-swarm-graph")).toBeNull();
    expect(h.sWorking.getAttribute("data-zd-status")).toBeNull();
    expect(lateWorker.getAttribute("data-zd-operative")).toBeNull();

    // Original labels & SwarmHive hooks cleanly restored
    expect(h.bOverview.textContent).toBe("Overview");
    expect(h.bBoard.textContent).toBe("Board 9");
    expect(h.bMembers.textContent).toBe("Members 19");
    expect(h.bGraph.textContent).toBe("Graph");
    expect(h.bHive.textContent).toBe("Hive");
    expect(h.bMentions.textContent).toBe("Mentions");
    expect(h.mockWin.SwarmHive.beeSrc).toBe(h.origBeeSrc);
    expect(h.mockWin.SwarmHive.avatarHtml).toBe(h.origAvatarHtml);
    expect(h.mockWin.SwarmHive.map).toBe(h.origMap);
    expect(h.mockWin.SwarmHive.update).toBe(h.origUpdate);
  });
});
