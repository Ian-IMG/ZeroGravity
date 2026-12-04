import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { describe, expect, it } from "vitest";
import {
  buildSwarmInjectionScript,
  buildSwarmPayload,
  extractPluginSettings,
  isSwarmFrameUrl
} from "../src/main/swarm-bridge.js";
import type { RuntimeState } from "../src/protocol.js";
import type { PluginStorageStore } from "../src/main/storage.js";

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
    return {
      imageSmoothingEnabled: true,
      fillStyle: "",
      clearRect: () => {},
      fillRect: () => {
        this.drawCalls++;
      }
    };
  }
  toDataURL(): string {
    return `data:image/png;base64,MOCK_${this.drawCalls}`;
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

describe("SwarmBridge", () => {
  it("recognizes plugin:// swarm sidecar URLs and ignores host loopback URLs", () => {
    expect(isSwarmFrameUrl("plugin://swarm--swarm_board-50524/?token=abc")).toBe(true);
    expect(isSwarmFrameUrl("https://127.0.0.1:62379/c/123")).toBe(false);
    expect(isSwarmFrameUrl(undefined)).toBe(false);
  });

  it("extracts declared plugin settings by stripping the setting: prefix", () => {
    expect(
      extractPluginSettings({
        "setting:saga": "gear-5",
        "setting:pirateReskin": true,
        bounty: 30000000
      })
    ).toEqual({ saga: "gear-5", pirateReskin: true });
  });

  it("injects themes, swarmStyles, and executes the One Piece swarm.js reference template with Nami as Coordinator and pirate overflow fallback", () => {
    const repoRoot = path.resolve(import.meta.dirname, "../../..");
    const onePieceTheme = fs.readFileSync(
      path.join(repoRoot, "community/themes/one-piece-grand-line/theme.css"),
      "utf8"
    );
    const onePieceSwarmJs = fs.readFileSync(
      path.join(repoRoot, "community/plugins/one-piece-grand-line/swarm.js"),
      "utf8"
    );
    const onePieceSwarmCss = fs.readFileSync(
      path.join(repoRoot, "community/plugins/one-piece-grand-line/styles/swarm.css"),
      "utf8"
    );

    const state: RuntimeState = {
      version: "3.0.0",
      hostVersion: "2.37.0",
      directories: { root: "/tmp", themes: "/tmp/themes", plugins: "/tmp/plugins" },
      settings: {
        schemaVersion: 1,
        themes: { enabled: ["one-piece-grand-line"] },
        plugins: { developerMode: true, enabled: ["one-piece-grand-line"] },
        reapplyAfterHostUpdate: true
      },
      themes: [
        {
          id: "one-piece-grand-line",
          name: "One Piece: Grand Line Edition",
          description: "Test",
          author: "Test",
          version: "2.1.0",
          css: onePieceTheme,
          folder: true,
          enabled: true
        }
      ],
      plugins: [
        {
          id: "one-piece-grand-line",
          name: "One Piece: Grand Line",
          description: "Test",
          author: "Test",
          version: "2.6.0",
          source: "",
          swarm: onePieceSwarmJs,
          swarmStyles: onePieceSwarmCss,
          enabled: true
        }
      ],
      diagnostics: []
    };

    const storage = {
      namespace: () => ({
        "setting:saga": "grand-line",
        "setting:showMapBackdrop": true,
        "setting:pirateReskin": true
      })
    } as unknown as PluginStorageStore;

    const payload = buildSwarmPayload(state, storage);
    expect(payload.themes).toHaveLength(1);
    expect(payload.plugins).toHaveLength(1);

    const documentElement = new MockEl("html");
    const head = new MockEl("head");
    const body = new MockEl("body");
    documentElement.append(head, body);

    const subtabs = new MockEl("div");
    const bOverview = new MockEl("button", "Overview");
    const bBoard = new MockEl("button", "Board 7");
    const bMembers = new MockEl("button", "Members 18");
    const bGraph = new MockEl("button", "Graph");
    subtabs.append(bOverview, bBoard, bMembers, bGraph);

    const bHive = new MockEl("button", "Hive");
    const bMentions = new MockEl("button", "Mentions");
    const graphWrap = new MockEl("div");
    const svg = new MockEl("svg");
    svg.append(new MockEl("polygon"), new MockEl("polygon"));
    graphWrap.append(svg);

    const names = [
      "coordinator",
      "luffy",
      "zoro",
      "sanji",
      ...Array.from({ length: 15 }, (_, i) => `worker-${i + 1}`)
    ];
    const wraps = names.map((name) => {
      const w = new MockEl("span");
      w.className = "beewrap";
      w.setAttribute("data-bee", name);
      w.setAttribute("data-state", name === "sanji" ? "killed" : "working");
      w.append(new MockEl("canvas"), new MockEl("canvas"));
      body.append(w);
      return w;
    });

    const sWorking = new MockEl("span", "working");
    const sWaiting = new MockEl("span", "waiting");
    const sKilled = new MockEl("span", "killed");
    body.append(subtabs, bHive, bMentions, graphWrap, sWorking, sWaiting, sKilled);

    const mockDoc = {
      documentElement,
      head,
      body,
      createElement: (tag: string) => new MockEl(tag),
      querySelector: (sel: string) => documentElement.querySelector(sel),
      querySelectorAll: (sel: string) => documentElement.querySelectorAll(sel)
    };
    const mockWin: Record<string, unknown> = {
      SwarmHive: {
        beeSrc: () => "orig",
        avatarHtml: () => "orig",
        map: () => {},
        update: () => {}
      },
      setInterval: () => 1,
      clearInterval: () => {}
    };

    const script = buildSwarmInjectionScript(payload);
    const res = vm.runInNewContext(script, { document: mockDoc, window: mockWin }) as {
      ok: boolean;
      themes: number;
      plugins: string[];
    };

    expect(res).toEqual({ ok: true, themes: 1, plugins: ["one-piece-grand-line"] });
    expect(head.querySelector('style[data-bettergravity-theme="one-piece-grand-line"]')).not.toBeNull();
    expect(head.querySelector('style[data-bettergravity-swarm-style="one-piece-grand-line"]')).not.toBeNull();
    expect(body.querySelector(".op-swarm-war-banner")).not.toBeNull();
    expect(bOverview.textContent).toBe("Voyage Map");
    expect(bBoard.textContent).toBe("Den Den Board 7");
    expect(bMembers.textContent).toBe("Pirate Crew 18");
    expect(bGraph.textContent).toBe("Fleet Chart");
    expect(bHive.textContent).toBe("Fleet Islands");
    expect(bMentions.textContent).toBe("Transmissions");
    expect(graphWrap.getAttribute("data-op-swarm-graph")).toBe("true");

    // Coordinator = Nami, Luffy + Zoro + Sanji matched, 9 remaining unique crew, 6 default pirate fallbacks
    expect(wraps[0]!.getAttribute("data-op-char")).toBe("nami");
    expect(wraps[1]!.getAttribute("data-op-char")).toBe("luffy");
    expect(wraps[2]!.getAttribute("data-op-char")).toBe("zoro");
    expect(wraps[3]!.getAttribute("data-op-char")).toBe("sanji");

    const uniqueAuto = wraps.slice(4, 13).map((w) => w.getAttribute("data-op-char"));
    expect(new Set(uniqueAuto).size).toBe(9);
    expect(uniqueAuto).not.toContain("pirate");

    const fallbacks = wraps.slice(13).map((w) => w.getAttribute("data-op-char"));
    expect(fallbacks.every((c) => c === "pirate")).toBe(true);

    // Disabling the plugin cleanly disposes the banner & restores hooks
    const disabledPayload = buildSwarmPayload(
      { ...state, plugins: state.plugins.map((p) => ({ ...p, enabled: false })) },
      storage
    );
    const afterDisable = vm.runInNewContext(buildSwarmInjectionScript(disabledPayload), {
      document: mockDoc,
      window: mockWin
    }) as { ok: boolean; plugins: string[] };
    expect(afterDisable.ok).toBe(true);
    expect(afterDisable.plugins).toEqual([]);
    expect(body.querySelector(".op-swarm-war-banner")).toBeNull();
  });
});
