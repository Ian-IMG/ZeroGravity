# Agent Guide: Creating Antigravity Themes, Plugins & Swarm Visualizations

> **Audience:** AI coding agents (Antigravity, Claude Code, Codex, Cursor) and human power-users building rich themes, interactive plugins, and custom `/swarm` visualizations on this platform.
>
> This guide captures every real architectural fact, Electron quirk, DOM targeting trap, and self-verification technique discovered while building the reference templates in `community/`.

---

## 1. Existing Reference Templates

Start by cloning or adapting one of the verified templates in `community/`:

| Template | Location | Demonstrates |
| --- | --- | --- |
| **Single-File CSS Theme** | [`community/themes/scarlet-protocol.css`](../community/themes/scarlet-protocol.css) | Design tokens with `!important`, subtle `body::after` CRT scanlines, composer focus glow, slim scrollbars, zero JS. |
| **Hacker Folder Theme (Zero-Day Terminal)** | [`community/themes/zero-day-terminal/`](../community/themes/zero-day-terminal/theme.css) | Pitch-black CRT hacker tokens, offline `assets/matrix-grid.svg` circuit backdrop, toggleable CRT scanlines, glowing focus composer, and 4 live-switchable green phosphor palettes via `:root[data-zd-palette="..."]`. |
| **Hacker Plugin + Swarm Visualization** | [`community/plugins/zero-day-terminal/`](../community/plugins/zero-day-terminal/plugin.json) | Matrix digital rain canvas overlay, 4 live green phosphor palettes & scanline toggle, `[ROOT@ZEROGRAVITY]` telemetry HUD & Command Deck modal, zero-dependency Web Audio terminal synth, **and** `swarm.js` + `styles/swarm.css` custom 22×18 Hacker Swarm operatives (`root` SysOp Coordinator + 12 operatives + `node-bot` fallback). |
| **Folder Theme + Offline Fonts & SVG Art** | [`community/themes/one-piece-grand-line/`](../community/themes/one-piece-grand-line/theme.css) | Bundled offline `.ttf` fonts (`Rye`, `Pirata One`), embedded `assets/grand-line-map.svg` backdrop via `body::before`, 6 live-switchable palettes via `:root[data-op-saga="..."]`. |
| **Full Interactive Plugin + Swarm Visualization** | [`community/plugins/one-piece-grand-line/`](../community/plugins/one-piece-grand-line/plugin.json) | Every UI surface: `plugin.ui.button`, `modal`, `toast`, `contextMenu`, `settingsSection`, `plugin.settings.define` (including `palette` swatches), `plugin.storage`, `plugin.presence`, Web Audio synthesizer, animated pixel companion, reversible UI re-skinning, **and** `swarm.js` + `styles/swarm.css` custom 22×18 2-frame pixel-art Swarm crew sprites with overflow fallback. |

---

## 2. How Antigravity's Electron Runtime Actually Works

Understanding the host architecture avoids 90% of wasted debugging turns:

1. **Loopback Web App (No Static UI Files on Disk):**
   - Antigravity's `app.asar` is a small Electron launcher that spawns a native language server and points the UI at `https://127.0.0.1:<port>`.
   - All styling and UI hooks are injected at runtime by `packages/runtime`.
2. **`WebContentsView` vs `BrowserWindow` (Antigravity 2.37+ / Electron 44+):**
   - Antigravity renders its workspace inside a `WebContentsView`, which is **not** included in `BrowserWindow.getAllWindows()`.
   - Our runtime (`packages/runtime/src/main/index.ts`) broadcasts all IPC events (`stateChanged`, `presenceStatus`, `overlayStatus`, `geminiStatus`, `petsChanged`) via **`webContents.getAllWebContents()`** so toggles, installs, and live CSS edits update immediately without reloading.
3. **Cross-Origin Swarm Sidecar Iframes (`plugin://swarm--swarm_board-...`):**
   - Antigravity mounts the right-hand Swarm Board (`Overview | Board | Members | Graph`) inside a cross-origin `<iframe>` using the custom `plugin://` scheme.
   - Antigravity sets `webPreferences.nodeIntegrationInSubFrames = false`, which means **Electron never executes `preload.cjs` inside iframes**, and top-frame plugins on `https://127.0.0.1:<port>` cannot access `iframe.contentDocument` due to same-origin policy.
   - **Our Solution (`packages/runtime/src/main/swarm-bridge.ts`):** The main process listens on `did-frame-finish-load`, resolves `webFrameMain.fromId(processId, routingId)`, and injects enabled themes plus plugin `"swarm"` / `"swarmStyles"` declarations via `frame.executeJavaScript(...)`.
4. **Never Kill Antigravity From Inside an Agent Session:**
   - The native installer executes `taskkill /PID <antigravity_pid> /T` before patching `app.asar`. Running it headlessly from inside Antigravity kills the agent's own parent process tree mid-turn.
   - Always launch the GUI installer for the user, or edit runtime/content files under `%APPDATA%\BetterGravity\` (Windows) / `~/Library/Application Support/BetterGravity/` (macOS) / `~/.config/BetterGravity/` (Linux) which hot-reload without restarting.

---

## 3. Content Paths, Hot Reload & Windows Pitfalls

| OS | Content Root |
| --- | --- |
| Windows | `%APPDATA%\BetterGravity\` (`themes/`, `plugins/`, `settings.json`, `storage.json`, `runtime.log`) |
| macOS | `~/Library/Application Support/BetterGravity/` |
| Linux | `~/.config/BetterGravity/` |

### Critical Rules When Deploying Live
- **Never write a UTF-8 BOM to `settings.json`:** Windows PowerShell 5.1 `Set-Content -Encoding UTF8` prepends a BOM (`EF BB BF`) which breaks `JSON.parse()` in Node. Always write JSON using Node (`fs.writeFileSync(..., "utf8")`) or `[System.Text.UTF8Encoding]::new($false)`.
- **Order of writes for instant hot-reload:** The file watcher monitors `themes/` and `plugins/` (150ms debounce), not `settings.json`. To activate a theme/plugin and see it apply live immediately:
  1. Write `settings.json` first.
  2. Write or `utimesSync` (touch) the target `theme.css` or `index.js` second so the watcher triggers `broadcast(buildState(...))`.
- **Inspect `runtime.log` after every deploy:** Confirm `started plugin(s): <id>` or `reloaded plugin(s): <id>` appears with zero errors.
- **Keep `main.cjs` vs content changes distinct:** Edits to `themes/` and `plugins/` hot-reload live. Edits to `packages/runtime/src/main/*.ts` (bundled to `main.cjs`) require a full quit & reopen of Antigravity because Electron loads `main.cjs` once at startup.

---

## 4. Authoring Themes (Single-File & Folder Themes)

### Required Metadata Header
Every theme (the `.css` file or a folder's `theme.css`) must begin with:

```css
/**
 * @name        My Theme Name
 * @description One-line summary shown in Settings and the community catalog.
 * @author      your-name
 * @version     1.0.0
 * @source      https://github.com/Ian-IMG/ZeroGravity
 * @preview     preview.png
 * @features    Feature One | Feature Two | Feature Three
 */
```

- File/folder names must be lowercase with single hyphens (`my-theme.css` or `my-theme/theme.css`).
- Optional `@preview` points to a relative preview image inside a folder theme (`.png`, `.jpg`, `.jpeg`, `.webp`, or `.gif`, no path traversal) shown in the in-app Settings and Community catalog cards. Single-file themes may omit `@preview` and provide `docs/images/templates/<id>.png`, which the catalog builder picks up automatically.
- Optional `@features` lists concise pipe-separated (`|`) feature callouts rendered as badges on theme cards.
- Size limits enforced by `pnpm community:check`: **2 MB** for single-file themes, **8 MB** for folder themes, **4 MB** for plugins.

### CSS Rules & Gotchas
1. **`!important` is mandatory on `:root` tokens:** Antigravity writes hundreds of inline custom properties onto `<html>`. Without `!important`, token overrides are silently ignored.
2. **Core design tokens to override:**
   `--background`, `--foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--border`, `--card`, `--card-border`, `--sidebar`, `--sidebar-secondary`, `--sidebar-muted`, `--placeholder`, `--link`, `--focus-ring-color`, `--error`, `--warning`, `--success`, `--code-foreground`.
3. **Pseudo-element backdrops:** Antigravity does not render `html::before` or `html::after`. Always attach full-screen sea charts, scanlines, or ambient vignettes to **`body::before`** or **`body::after`** with `position: fixed; inset: 0; pointer-events: none;`.
4. **Offline fonts & artwork in folder themes:** Put `.ttf`/`.woff2`/`.svg`/`.png`/`.jpg` assets inside `fonts/` and `assets/` in the theme folder and reference them with relative `url("fonts/...")` or `url("assets/...")`. BetterGravity automatically folds `@import` and base64-inlines local `url(...)` assets so themes work 100% offline inside the loopback app.
5. **Multi-palette switching:** Define a default palette on `:root` and alternate palettes on `:root[data-mytheme-variant="..."]`, toggled live by a companion plugin via `document.documentElement.setAttribute(...)`.
6. **Stable `data-testid` selectors:** Prefer `[data-testid="agent-input-box"]`, `[data-testid="send-button"]`, `[data-testid="new-conversation-button"]`, `[data-testid="conversation-row-sidebar"]`, `[data-testid="section-header"]`, `[data-testid="title-menu-bar"]`, `[data-testid="model-selector-trigger"]` over volatile Tailwind utility classes.

---

## 5. Authoring Interactive Plugins

### Manifest (`plugin.json`)

```json
{
  "name": "My Awesome Plugin",
  "description": "What it does in one clear sentence.",
  "version": "1.0.0",
  "author": "your-name",
  "main": "index.js",
  "styles": ["styles/ui.css"],
  "swarm": "swarm.js",
  "swarmStyles": ["styles/swarm.css"],
  "preview": "preview.png",
  "features": [
    "Custom 22x18 Swarm Sprites",
    "Interactive HUD & Modal",
    "Zero-Dependency Web Audio Synth"
  ],
  "source": "https://github.com/Ian-IMG/ZeroGravity"
}
```

- Optional `"preview"` points to a relative image inside the plugin folder (`.png`, `.jpg`, `.jpeg`, `.webp`, or `.gif`) rendered in Settings and Community catalog cards.
- Optional `"features"` is an array of concise feature highlights (non-empty strings, up to 12 items) shown alongside the preview card so users can inspect capabilities before enabling or installing.

### Complete Runtime API Surface
- **Settings (`plugin.settings.define`):** Supports `boolean`, `string`, `number`, `select` (`options: [{ value, label }]`), **`palette`** (`options: [{ value, label, hex }]` — renders native color swatches!), `action` (`action`, `onSelect`), and live `note` (`read: () => string`).
- **Storage:** `plugin.storage.get(key, fallback)` (synchronous!) and `plugin.storage.set(key, value)` (persists across restarts in `storage.json`; declared settings are stored under `setting:<key>`).
- **UI Hooks (`plugin.ui`):**
  - `plugin.ui.button({ area: "titleBar" | "sidebar", label, icon, tooltip, onClick })` — icons use Material Symbols SVG path data on a `0 -960 960 960` viewBox.
  - `plugin.ui.modal({ title, description, width, render(body, close) })`
  - `plugin.ui.toast({ title, body, kind, duration, actions })`
  - `plugin.ui.contextMenu((menu) => ...)` — identify host menus via `menu.has("conversation-rename-menu-item")`.
  - `plugin.ui.settingsSection({ label, render(container) })` — adds a native tab under **Settings → BetterGravity**.
- **Discord Rich Presence (`plugin.presence`):** `open(appId)`, `update({ details, state, startTimestamp, largeImageKey, largeImageText })`, `close()`, `status()`, `onStatusChanged(cb)`.
- **Zero-Dependency Audio:** Synthesize crisp notifications with the browser's built-in `AudioContext` (`OscillatorNode` + `GainNode`) instead of shipping large MP3 files.

### DOM Targeting & Lifecycle Pitfalls (Learn From Our Bugs!)
1. **Guard `document.body` on startup:** Plugins can boot before `DOMContentLoaded`. Always check `if (document.body) start(); else document.addEventListener("DOMContentLoaded", start, { once: true });` to prevent `Cannot read properties of null (reading 'appendChild')`.
2. **Deduplicate injected HUDs/pets before appending:** Always run `document.querySelectorAll(".my-hud").forEach(el => el.remove())` before appending a new fixed overlay so hot-reloads never leave duplicate companions or HUDs on screen.
3. **Avoid the `<button><span>` child-deduplication trap:** When matching a clickable row containing specific text across `querySelectorAll("button, div, li")`, do **not** skip an element merely because a child `<span>` or `<mark>` has matching `textContent`. Only skip if a nested *block/row* child matching the same row selector also matches.
4. **Slash-command autocomplete (`/swa`) pitfalls:**
   - Autocomplete rows render `swarm` **without** a leading `/`, and split the matched prefix across highlight spans (`<span>swa</span>rm`).
   - Ellipsis-clipped descriptions (`text-overflow: ellipsis`) still contain their full untruncated `textContent` (>220 chars)—do not set a tiny max-length cap.
   - Do not rely on `::after` pseudo-elements inside `overflow: hidden` rows; append a real `<span class="my-badge">` with `flex-shrink: 0` inside a `display: flex; flex-wrap: nowrap;` row.
5. **Reversible UI text re-skinning:** Always restrict text replacement to leaf nodes (`el.children.length === 0`), skip `.settings-modal-container`, store original text in `el.dataset.origText`, and restore it both when the toggle turns off and inside `plugin.onDispose(...)`.
6. **Never trigger layout thrash in `MutationObserver`:** Never mutate the subtree you are observing synchronously inside a `MutationObserver` callback without a guard attribute (`data-my-tagged="true"`), and prefer a lightweight debounced/interval pass for non-urgent decorations.

---

## 6. Building Custom `/swarm` Visualizations (`swarm.js` + `swarmStyles`)

This fork adds a first-class Swarm Sidecar API (`SwarmBridge`) so plugins can theme and customize Antigravity's `plugin://...swarm...` sidecar iframes directly.

### How `swarm.js` Runs
When a plugin declares `"swarm": "swarm.js"` (and optionally `"swarmStyles": ["styles/swarm.css"]`) in `plugin.json`, `SwarmBridge` automatically injects:
1. All enabled BetterGravity theme stylesheets (`<style data-bettergravity-theme="...">`) — so your theme's CSS custom properties and embedded `@font-face` fonts work inside the Swarm iframe automatically!
2. Your plugin's folded `swarmStyles` (`<style data-bettergravity-swarm-style="...">`).
3. Your `swarm.js` script with a `swarm` context object in scope:

```js
// Available inside swarm.js:
swarm.pluginId;               // e.g. "my-swarm-theme"
swarm.settings;               // Live map of your plugin.settings.define values (no "setting:" prefix)
swarm.storage;                // Raw storage bucket for this plugin
swarm.enabledThemes;          // Array of enabled theme IDs
swarm.isThemeEnabled(id);     // Boolean helper
swarm.onUpdate((next) => {}); // Called live when themes or settings change
swarm.onDispose(() => {});    // Called cleanly if the plugin is disabled or reloaded
```

### Exact DOM & JS Hooks Inside Antigravity's Swarm Sidecar (`hive.js` / `app.js`)
Inspecting Antigravity's Swarm sidecar (`swarm_board/hive.js` & `app.js`) reveals exact, stable hooks:

| Swarm Surface | DOM / Global Hook | Notes |
| --- | --- | --- |
| **Animated Agent Sprites** *(Hive Graph, Overview, Members)* | `.beewrap[data-bee="<name>"][data-state="<state>"]` containing **two `22×18` `<canvas>` elements** (frame 0 & frame 1) | Paint your own 2-frame pixel-art sprites directly onto `canvases[0]` and `canvases[1]` with `ctx.imageSmoothingEnabled = false`. |
| **Board Message Avatars** | `window.SwarmHive.avatarHtml(name)` & `.msg-av.bee img` | Override `window.SwarmHive.avatarHtml` to return an `<img width="22" height="18">` pointing at a base64 PNG data URI. |
| **Mentions Graph Node Avatars** | `window.SwarmHive.beeSrc(name)` | Override to return a base64 PNG data URI from an offscreen `22×18` canvas. |
| **Live Render Lifecycle (Zero Flicker)** | `window.SwarmHive.map(snap, el, opts)` & `window.SwarmHive.update(snap, el, opts)` | Wrap both functions so your sprite painter & DOM decorator run synchronously right after `hive.js` finishes drawing. Always restore originals inside `swarm.onDispose(...)`. |
| **Sub-Tab Bar** | Buttons matching `Overview`, `Board N`, `Members N`, `Graph` | Extract live member count from `Members N` and re-skin labels reversibly. |
| **Hex Graph SVG** | `svg` containing `<polygon>` elements | Style `svg polygon` with custom borders/fills/glows, and decorate `svg.parentElement` with radar/grid/map backgrounds. |
| **Status Badges** | Leaf `span`/`div` elements with text `working`, `waiting`, `killed` | Tag with a `data-*` attribute to color-code states. |

### Character Roster Design Rule (Always Include a Default Fallback!)
When replacing Swarm bees with custom characters:
1. **Reserve a dedicated Lead/Coordinator character** for `coordinator` / `lead` (e.g., Nami in our One Piece template).
2. **Match named workers first** (`key === charId || key.includes(charId)`).
3. **Auto-assign unused characters deterministically** to generic worker names (`worker-1`, `researcher`, `monitor`) using a persistent per-swarm map so workers keep stable identities and never collide while unique characters remain.
4. **Always provide a default fallback character** once all unique characters are taken (e.g., a generic crewmate/soldier/droid with a deterministic accent tint hashed from the worker name) so large 15–30 worker swarms never break or repeat a named hero awkwardly.
5. **Respect agent states:** Animate frame 0 ↔ frame 1 when `working`, draw idle/sleeping cues when `stopped`/`sleeping`, and apply a dimmed/defeated visual when `killed`.

---

## 7. Mandatory Self-Validation Checklist for Agents

Never hand control back to the user without running these checks first:

1. **Syntax check every JS file:**
   ```bash
   node --check community/plugins/<id>/index.js
   node --check community/plugins/<id>/swarm.js
   ```
2. **Run a headless VM DOM test for Swarm scripts:**
   - Execute `buildSwarmInjectionScript(...)` in Node `vm.runInNewContext` against a mock DOM containing `Overview | Board | Members | Graph`, `Hive | Mentions`, `<svg><polygon/></svg>`, `.beewrap` double canvases (testing Coordinator, named workers, generic auto-assignment, **and** overflow fallback!), and `window.SwarmHive` hooks.
   - See [`packages/runtime/tests/swarm-bridge.test.ts`](../packages/runtime/tests/swarm-bridge.test.ts) for the reusable Vitest harness.
3. **Rebuild the community catalog & run full CI locally:**
   ```bash
   pnpm community:build
   pnpm check
   ```
   `pnpm check` verifies repo structure, markdown links, community catalog SHA-256 hashes & size limits, TypeScript types across all packages, runtime/patcher builds, and the entire Vitest suite.
4. **Verify live activation in `runtime.log`:**
   - When deploying to a user's live Antigravity install, check `%APPDATA%\BetterGravity\runtime.log` for clean startup (`started plugin(s)` / `reloaded plugin(s)` / `[swarm-bridge] Synced ...`) and zero uncaught errors.
   - Remember: `main.cjs` changes require a full quit & reopen of Antigravity (not just `Ctrl+R`).
