import { app, webContents, webFrameMain, type WebContents, type WebFrameMain } from "electron";
import { SETTING_PREFIX, type RuntimeState } from "../protocol.js";
import { logger } from "./logger.js";
import type { PluginStorageStore } from "./storage.js";

const SWARM_FRAME_URL = /^plugin:\/\/[^/]*swarm/i;

export function isSwarmFrameUrl(url: string | undefined): boolean {
  return typeof url === "string" && SWARM_FRAME_URL.test(url);
}

export interface SwarmThemePayload {
  readonly id: string;
  readonly css: string;
}

export interface SwarmPluginPayload {
  readonly id: string;
  readonly script?: string;
  readonly styles?: string;
  readonly settings: Record<string, unknown>;
  readonly storage: Record<string, unknown>;
}

export interface SwarmInjectionPayload {
  readonly themes: readonly SwarmThemePayload[];
  readonly plugins: readonly SwarmPluginPayload[];
  readonly enabledThemes: readonly string[];
}

interface SwarmRuntimeResult {
  readonly ok: boolean;
  readonly themes: number;
  readonly plugins: readonly string[];
  readonly error?: string;
}

/**
 * Executed directly inside each Swarm sidecar iframe (`plugin://...swarm...`)
 * via Electron's `WebFrameMain.executeJavaScript`.
 *
 * Kept as a standalone ES5-safe function serialized via `.toString()` so it
 * never suffers from nested template-literal escaping bugs and can be unit
 * tested directly against a mock DOM in Node.
 */
function swarmFrameRunner(payload: SwarmInjectionPayload): SwarmRuntimeResult {
  try {
    if (!document.head || !document.body) {
      return { ok: false, themes: 0, plugins: [], error: "no-dom" };
    }

    // 1. Sync enabled BetterGravity theme stylesheets into the iframe
    const existingThemes = document.head.querySelectorAll("style[data-bettergravity-theme]");
    for (let i = 0; i < existingThemes.length; i++) existingThemes[i]?.remove();

    for (let i = 0; i < payload.themes.length; i++) {
      const theme = payload.themes[i]!;
      const style = document.createElement("style");
      style.setAttribute("data-bettergravity-theme", theme.id);
      style.textContent = theme.css;
      document.head.appendChild(style);
    }

    // 2. Sync enabled plugin swarmStyles into the iframe
    const existingPluginStyles = document.head.querySelectorAll("style[data-bettergravity-swarm-style]");
    for (let i = 0; i < existingPluginStyles.length; i++) existingPluginStyles[i]?.remove();

    for (let i = 0; i < payload.plugins.length; i++) {
      const plugin = payload.plugins[i]!;
      if (!plugin.styles) continue;
      const style = document.createElement("style");
      style.setAttribute("data-bettergravity-swarm-style", plugin.id);
      style.textContent = plugin.styles;
      document.head.appendChild(style);
    }

    // 3. Manage per-plugin swarm script lifecycle cleanly across live updates
    const win = window as unknown as Record<string, unknown>;
    type PluginSlot = {
      source: string;
      disposers: Array<() => void>;
      updaters: Array<(ctx: unknown) => void>;
    };
    let registry = win.__bgSwarmRegistry as Record<string, PluginSlot> | undefined;
    if (!registry) {
      registry = {};
      win.__bgSwarmRegistry = registry;
    }

    const activeIds: Record<string, boolean> = {};
    for (let i = 0; i < payload.plugins.length; i++) {
      activeIds[payload.plugins[i]!.id] = true;
    }

    // Dispose plugins that were disabled or removed
    const knownIds = Object.keys(registry);
    for (let i = 0; i < knownIds.length; i++) {
      const id = knownIds[i]!;
      if (!activeIds[id]) {
        const slot = registry[id];
        if (slot) {
          for (let d = 0; d < slot.disposers.length; d++) {
            try { slot.disposers[d]!(); } catch { /* ignore */ }
          }
        }
        delete registry[id];
      }
    }

    const activePluginNames: string[] = [];
    for (let i = 0; i < payload.plugins.length; i++) {
      const plugin = payload.plugins[i]!;
      if (!plugin.script) continue;
      activePluginNames.push(plugin.id);

      let slot = registry[plugin.id];
      const needsBoot = !slot || slot.source !== plugin.script;
      if (slot && needsBoot) {
        for (let d = 0; d < slot.disposers.length; d++) {
          try { slot.disposers[d]!(); } catch { /* ignore */ }
        }
      }

      if (needsBoot) {
        slot = { source: plugin.script, disposers: [], updaters: [] };
        registry[plugin.id] = slot;
      }

      const currentSlot = slot!;
      const ctx = {
        pluginId: plugin.id,
        settings: plugin.settings,
        storage: plugin.storage,
        enabledThemes: payload.enabledThemes,
        isThemeEnabled: function (themeId: string): boolean {
          return payload.enabledThemes.indexOf(themeId) !== -1;
        },
        onUpdate: function (cb: (nextCtx: unknown) => void): void {
          currentSlot.updaters.push(cb);
        },
        onDispose: function (cb: () => void): void {
          currentSlot.disposers.push(cb);
        }
      };

      if (needsBoot) {
        try {
          const run = new Function("swarm", plugin.script) as (s: unknown) => void;
          run(ctx);
        } catch (err) {
          return {
            ok: false,
            themes: payload.themes.length,
            plugins: activePluginNames,
            error: `plugin ${plugin.id} swarm script threw: ${String(err)}`
          };
        }
      } else {
        for (let u = 0; u < currentSlot.updaters.length; u++) {
          try { currentSlot.updaters[u]!(ctx); } catch { /* ignore */ }
        }
      }
    }

    return { ok: true, themes: payload.themes.length, plugins: activePluginNames };
  } catch (err) {
    return { ok: false, themes: 0, plugins: [], error: String(err) };
  }
}

export function extractPluginSettings(bucket: Record<string, unknown>): Record<string, unknown> {
  const settings: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(bucket)) {
    if (key.startsWith(SETTING_PREFIX)) {
      settings[key.slice(SETTING_PREFIX.length)] = value;
    }
  }
  return settings;
}

export function buildSwarmPayload(state: RuntimeState, storage: PluginStorageStore): SwarmInjectionPayload {
  const enabledThemes = state.themes.filter((t) => t.enabled);
  const enabledPlugins = state.settings.plugins.developerMode
    ? state.plugins.filter((p) => p.enabled && (p.swarm !== undefined || p.swarmStyles !== undefined))
    : [];

  return {
    themes: enabledThemes.map((t) => ({ id: t.id, css: t.css })),
    enabledThemes: enabledThemes.map((t) => t.id),
    plugins: enabledPlugins.map((p) => {
      const bucket = storage.namespace(p.id);
      return {
        id: p.id,
        ...(p.swarm !== undefined ? { script: p.swarm } : {}),
        ...(p.swarmStyles !== undefined ? { styles: p.swarmStyles } : {}),
        settings: extractPluginSettings(bucket),
        storage: bucket
      };
    })
  };
}

export function buildSwarmInjectionScript(payload: SwarmInjectionPayload): string {
  return `(${swarmFrameRunner.toString()})(${JSON.stringify(payload)})`;
}

/**
 * Bridges BetterGravity themes and plugin `swarm` / `swarmStyles` hooks into
 * Antigravity's cross-origin `plugin://...swarm...` sidecar iframes.
 *
 * Antigravity sets `nodeIntegrationInSubFrames: false`, so Electron never runs
 * `preload.cjs` inside iframes. Injecting from the main process via
 * `WebFrameMain.executeJavaScript` works cleanly across `plugin://` origins
 * without weakening Antigravity's renderer sandbox.
 */
export class SwarmBridge {
  private readonly hookedContents = new WeakSet<WebContents>();
  private latestState: RuntimeState | undefined;

  constructor(
    private readonly getState: () => RuntimeState,
    private readonly storage: PluginStorageStore
  ) {}

  arm(): void {
    app.on("web-contents-created", (_event, contents) => this.attach(contents));
    for (const contents of webContents.getAllWebContents()) {
      this.attach(contents);
    }
    logger.info("[swarm-bridge] Armed webFrameMain bridge for plugin://swarm sidecar iframes.");
  }

  sync(state?: RuntimeState): void {
    const resolved = state ?? this.getState();
    this.latestState = resolved;
    const all = typeof webContents?.getAllWebContents === "function" ? webContents.getAllWebContents() : [];
    for (const contents of all) {
      if (contents.isDestroyed()) continue;
      for (const frame of contents.mainFrame?.framesInSubtree ?? []) {
        if (isSwarmFrameUrl(frame.url)) {
          this.injectFrame(frame, resolved);
        }
      }
    }
  }

  private attach(contents: WebContents): void {
    if (contents.isDestroyed() || this.hookedContents.has(contents)) return;
    this.hookedContents.add(contents);

    contents.on("did-frame-finish-load", (_event, isMainFrame, processId, routingId) => {
      if (isMainFrame) return;
      const frame = webFrameMain?.fromId?.(processId, routingId);
      if (frame && isSwarmFrameUrl(frame.url)) {
        setTimeout(() => this.injectFrame(frame, this.latestState ?? this.getState()), 150);
      }
    });
  }

  private injectFrame(frame: WebFrameMain, state: RuntimeState): void {
    try {
      if (frame.isDestroyed() || !isSwarmFrameUrl(frame.url)) return;
      const script = buildSwarmInjectionScript(buildSwarmPayload(state, this.storage));
      void frame
        .executeJavaScript(script, true)
        .then((res) => {
          logger.info(`[swarm-bridge] Synced ${frame.url.slice(0, 60)} -> ${JSON.stringify(res)}`);
        })
        .catch((error: unknown) => {
          logger.error(`[swarm-bridge] Injection failed for ${frame.url.slice(0, 60)}`, error);
        });
    } catch (error) {
      logger.error("[swarm-bridge] Failed to sync swarm frame.", error);
    }
  }
}
