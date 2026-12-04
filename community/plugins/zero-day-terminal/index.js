// ============================================================================
// Zero-Day Terminal v1.0.0 — Interactive Black & Green Hacker Plugin
// Features:
//  1. 4 Live-Switchable Green Phosphor Palettes (`data-zd-palette`)
//  2. CRT Scanline Toggle (`data-zd-scanlines`)
//  3. Subtle Low-Opacity Fixed Canvas Matrix Digital Rain Overlay
//  4. Compact Corner `[ROOT@ZEROGRAVITY]` Hex / Session Telemetry HUD
//  5. Web Audio Retro Terminal Beep Synthesizer
//  6. Reversible Leaf-Node Hacker Terminal UI Label Re-skinning
//  7. Hacker Command Deck Modal, Context Menu Target Flagging & Settings Tab
// ============================================================================
(function () {
  "use strict";

  const PALETTES = [
    {
      id: "phosphor",
      name: "Classic Phosphor",
      desc: "Matrix #00FF41 on Pitch-Black CRT",
      swatch: "linear-gradient(135deg, #020502 42%, #00ff41 100%)",
      hex: "#00ff41",
      rainColor: "#00ff41"
    },
    {
      id: "emerald-breach",
      name: "Emerald Breach",
      desc: "Cyber Emerald #10B981 on Obsidian",
      swatch: "linear-gradient(135deg, #030806 42%, #10b981 75%, #34d399 100%)",
      hex: "#10b981",
      rainColor: "#10b981"
    },
    {
      id: "toxic-neon",
      name: "Toxic Neon",
      desc: "Acid Radioactive #39FF14 High Contrast",
      swatch: "linear-gradient(135deg, #020402 42%, #39ff14 75%, #76ff03 100%)",
      hex: "#39ff14",
      rainColor: "#39ff14"
    },
    {
      id: "stealth-ops",
      name: "Stealth Ops",
      desc: "Tactical Carbon Green #2EA043 Low Glare",
      swatch: "linear-gradient(135deg, #050806 42%, #2ea043 75%, #4ade80 100%)",
      hex: "#2ea043",
      rainColor: "#2ea043"
    }
  ];

  const SWARM_OPERATIVES = [
    { name: "root",     role: "SysOp Coordinator (Swarm Lead)",    color: "#00ff41" },
    { name: "daemon",   role: "Core Systems & Implementation",     color: "#39ff14" },
    { name: "cipher",   role: "Architecture, Types & Contracts",   color: "#22d3ee" },
    { name: "exploit",  role: "Deep Debugging & Patching",         color: "#76ff03" },
    { name: "scanner",  role: "Codebase Recon & Auditing",         color: "#10b981" },
    { name: "firewall", role: "Tests, Validation & Verification",  color: "#2ea043" }
  ];

  const ZERO_DAY_SWARM_PROMPT =
    "/swarm Initialize Zero-Day Ops! Name the swarm 'Zero-Day Ops' and assign operative roles as needed: daemon (core implementation), cipher (architecture & contracts), scanner (codebase recon), exploit (debugging & fixes), firewall (tests & verification), proxy (UI & styling). Keep board updates crisp and technical. Objective: ";

  // Reversible terminal UI terminology map (exact leaf text -> hacker label)
  const TERMINAL_LABELS = new Map([
    ["New Conversation", ">_ New Shell"],
    ["Conversations", "Active Shells"],
    ["Projects", "Target Nodes"],
    ["Automations", "Cron Daemons"],
    ["Customizations", "Kernel Modules"],
    ["Settings", "/etc/config"]
  ]);

  // Material Symbols `terminal` SVG path on 0 -960 960 960 viewBox
  const TERMINAL_ICON =
    "M160-160q-33 0-56.5-23.5T80-240v-480q0-33 23.5-56.5T160-800h640q33 0 56.5 23.5T880-720v480q0 33-23.5 56.5T800-160H160Zm0-80h640v-400H160v400Zm140-40-56-56 103-104-104-104 57-56 160 160-160 160Zm180 0v-80h240v80H480Z";
  const TARGET_ICON =
    "M440-42v-80q-125-14-214.5-103.5T122-440H42v-80h80q14-125 103.5-214.5T440-838v-80h80v80q125 14 214.5 103.5T838-520h80v80h-80q-14 125-103.5 214.5T520-122v80h-80Zm40-158q116 0 198-82t82-198q0-116-82-198t-198-82q-116 0-198 82t-82 198q0 116 82 198t198 82Zm0-160q-50 0-85-35t-35-85q0-50 35-85t85-35q50 0 85 35t35 85q0 50-35 85t-85 35Z";

  const MATRIX_GLYPHS = "0123456789ABCDEF$>_#/:[]{}<>+=-*";
  const sessionStart = Date.now();

  // --------------------------------------------------------------------------
  // 1. Declarative BetterGravity Plugin Settings
  // --------------------------------------------------------------------------
  const settings = plugin.settings.define({
    palette: {
      type: "palette",
      label: "Phosphor Palette",
      description: "Live-switches Zero-Day Terminal across 4 black-and-green CRT palettes.",
      default: "phosphor",
      options: PALETTES.map((p) => ({ value: p.id, label: p.name, hex: p.hex }))
    },
    matrixRain: {
      type: "boolean",
      label: "Matrix Digital Rain Overlay",
      description: "Renders a subtle low-opacity falling glyph canvas behind the terminal workspace.",
      default: true
    },
    scanlines: {
      type: "boolean",
      label: "CRT Scanlines",
      description: "Toggles the CRT phosphor scanline overlay (`data-zd-scanlines`).",
      default: true
    },
    hudOverlay: {
      type: "boolean",
      label: "Corner Telemetry HUD",
      description: "Shows the compact [ROOT@ZEROGRAVITY] hex & session telemetry bar in the corner.",
      default: true
    },
    soundFx: {
      type: "boolean",
      label: "Terminal Audio Synth",
      description: "Plays synthesized retro terminal chirps on command uplinks and completed replies.",
      default: true
    },
    terminalLabels: {
      type: "boolean",
      label: "Terminal UI Label Re-skin",
      description: "Re-skins sidebar & Swarm labels into hacker terminal terminology. Instant & reversible.",
      default: true
    },
    openDeck: {
      type: "action",
      label: "Hacker Command Deck",
      description: "Open the Zero-Day Terminal Command Deck modal with telemetry, palettes & Swarm ops.",
      action: "Open Deck",
      onSelect: () => {
        openCommandDeck();
        return "Hacker Command Deck online.";
      }
    },
    telemetryStatus: {
      type: "note",
      label: "Session Telemetry",
      read: () => {
        const st = getStats();
        return `CMD:${st.commands} · ACK:${st.replies} · TGT:${st.targets.length} · UP:${formatUptime()}`;
      }
    }
  });

  // --------------------------------------------------------------------------
  // 2. Persistent Telemetry Store
  // --------------------------------------------------------------------------
  function getStats() {
    const rawTargets = plugin.storage.get("targets", []);
    return {
      commands: Number(plugin.storage.get("commands", 0)) || 0,
      replies: Number(plugin.storage.get("replies", 0)) || 0,
      targets: Array.isArray(rawTargets) ? rawTargets : []
    };
  }

  function getActivePalette() {
    const id = typeof settings.palette === "string" ? settings.palette : "phosphor";
    return PALETTES.find((p) => p.id === id) || PALETTES[0];
  }

  function formatUptime() {
    const totalSec = Math.max(0, Math.floor((Date.now() - sessionStart) / 1000));
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  }

  function formatHexChecksum(commands, replies) {
    const seed = (commands * 2654435761 + replies * 40503 + Math.floor((Date.now() - sessionStart) / 5000)) >>> 0;
    return `0x${(seed & 0xffff).toString(16).toUpperCase().padStart(4, "0")}`;
  }

  // --------------------------------------------------------------------------
  // 3. Web Audio Retro Terminal Beep Synthesizer
  // --------------------------------------------------------------------------
  let audioCtx = null;

  function getAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtx = new Ctx();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playUplinkBeep(force = false) {
    if (!force && !settings.soundFx) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.055);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playAckChime(force = false) {
    if (!force && !settings.soundFx) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [523.25, 659.25, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.065;
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  function playPaletteBlip(force = false) {
    if (!force && !settings.soundFx) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(960, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  // --------------------------------------------------------------------------
  // 4. Subtle Fixed Canvas Matrix Digital Rain Overlay
  // --------------------------------------------------------------------------
  let rainCanvas = null;
  let rainCtx = null;
  let rainRafId = null;
  let rainDrops = [];
  let rainLastFrame = 0;
  const RAIN_FONT_SIZE = 14;

  function stopMatrixRain() {
    if (rainRafId !== null) {
      cancelAnimationFrame(rainRafId);
      rainRafId = null;
    }
    document.querySelectorAll(".zd-matrix-rain").forEach((el) => el.remove());
    rainCanvas = null;
    rainCtx = null;
    rainDrops = [];
  }

  function resizeRainCanvas() {
    if (!rainCanvas) return;
    const w = Math.max(320, window.innerWidth || 1280);
    const h = Math.max(240, window.innerHeight || 720);
    rainCanvas.width = w;
    rainCanvas.height = h;
    const cols = Math.max(1, Math.floor(w / RAIN_FONT_SIZE));
    const nextDrops = new Array(cols);
    for (let i = 0; i < cols; i++) {
      nextDrops[i] = rainDrops[i] !== undefined ? rainDrops[i] : Math.floor(Math.random() * -30);
    }
    rainDrops = nextDrops;
  }

  function ensureMatrixRain() {
    if (!document.body) return;
    if (!settings.matrixRain) {
      stopMatrixRain();
      return;
    }
    if (rainCanvas && document.body.contains(rainCanvas)) return;

    // Deduplicate any stale rain canvas left over from hot-reloads
    stopMatrixRain();

    rainCanvas = document.createElement("canvas");
    rainCanvas.className = "zd-matrix-rain";
    rainCanvas.setAttribute("aria-hidden", "true");
    document.body.appendChild(rainCanvas);

    rainCtx = rainCanvas.getContext("2d");
    resizeRainCanvas();
    rainLastFrame = performance.now();

    const step = (now) => {
      if (!rainCanvas || !rainCtx || !settings.matrixRain) {
        rainRafId = null;
        return;
      }
      if (now - rainLastFrame >= 65) {
        rainLastFrame = now;
        const w = rainCanvas.width;
        const h = rainCanvas.height;
        const pal = getActivePalette();

        rainCtx.fillStyle = "rgba(2, 5, 2, 0.12)";
        rainCtx.fillRect(0, 0, w, h);

        rainCtx.fillStyle = pal.rainColor;
        rainCtx.font = `${RAIN_FONT_SIZE}px monospace`;

        for (let i = 0; i < rainDrops.length; i++) {
          const y = rainDrops[i] * RAIN_FONT_SIZE;
          if (y >= 0 && y < h + RAIN_FONT_SIZE) {
            const ch = MATRIX_GLYPHS[Math.floor(Math.random() * MATRIX_GLYPHS.length)];
            rainCtx.fillText(ch, i * RAIN_FONT_SIZE, y);
          }
          if (y > h && Math.random() > 0.975) {
            rainDrops[i] = Math.floor(Math.random() * -18);
          } else {
            rainDrops[i] += 1;
          }
        }
      }
      rainRafId = requestAnimationFrame(step);
    };

    rainRafId = requestAnimationFrame(step);
  }

  const onWindowResize = () => {
    if (rainCanvas) resizeRainCanvas();
  };
  window.addEventListener("resize", onWindowResize);

  // --------------------------------------------------------------------------
  // 5. Corner [ROOT@ZEROGRAVITY] Telemetry HUD Bar
  // --------------------------------------------------------------------------
  let hudEl = null;
  let hudHexEl = null;
  let hudUptimeEl = null;
  let hudStateEl = null;
  let isStreaming = false;
  let activeSwarmNodes = 0;

  function ensureHud() {
    if (!document.body) return;
    if (!settings.hudOverlay) {
      document.querySelectorAll(".zd-hud").forEach((el) => el.remove());
      hudEl = null;
      hudHexEl = null;
      hudUptimeEl = null;
      hudStateEl = null;
      return;
    }
    if (hudEl && document.body.contains(hudEl)) return;

    document.querySelectorAll(".zd-hud").forEach((el) => el.remove());

    const dot = plugin.ui.element("span", { class: "zd-hud-dot" });
    const prompt = plugin.ui.element("span", { class: "zd-hud-prompt", text: "[ROOT@ZEROGRAVITY]" });
    const sep1 = plugin.ui.element("span", { class: "zd-hud-sep", text: "::" });
    hudHexEl = plugin.ui.element("span", { class: "zd-hud-hex", text: "0x0000" });
    const sep2 = plugin.ui.element("span", { class: "zd-hud-sep", text: "|" });
    hudUptimeEl = plugin.ui.element("span", { class: "zd-hud-uptime", text: "00:00" });
    hudStateEl = plugin.ui.element("span", { class: "zd-hud-state", text: "IDLE" });

    const cycleBtn = plugin.ui.element("button", {
      type: "button",
      class: "zd-hud-cycle-btn",
      title: "Cycle Phosphor Palette",
      text: "#"
    });
    cycleBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      cyclePalette();
    });

    hudEl = plugin.ui.element(
      "div",
      { class: "zd-hud", title: "Click to open Zero-Day Hacker Command Deck" },
      [dot, prompt, sep1, hudHexEl, sep2, hudUptimeEl, hudStateEl, cycleBtn]
    );
    hudEl.addEventListener("click", () => openCommandDeck());
    document.body.appendChild(hudEl);
  }

  function syncHud() {
    ensureHud();
    if (!hudEl) return;
    const stats = getStats();
    hudEl.classList.toggle("is-streaming", isStreaming);
    hudEl.classList.toggle("is-swarm", activeSwarmNodes > 0);
    if (hudHexEl) hudHexEl.textContent = formatHexChecksum(stats.commands, stats.replies);
    if (hudUptimeEl) hudUptimeEl.textContent = formatUptime();
    if (hudStateEl) {
      hudStateEl.textContent =
        activeSwarmNodes > 0
          ? `SWARM:${activeSwarmNodes}`
          : isStreaming
            ? "UPLINK"
            : `CMD:${stats.commands}`;
    }
  }

  // --------------------------------------------------------------------------
  // 6. Reversible Leaf-Node Hacker Terminal UI Label Re-skinning
  // --------------------------------------------------------------------------
  function applyTerminalLabels() {
    const enabled = Boolean(settings.terminalLabels);
    const candidates = document.querySelectorAll(
      '[data-testid="new-conversation-button"], [data-testid="section-header"], nav button, nav span, aside button, aside span, [role="navigation"] span, [role="navigation"] button'
    );

    for (const node of candidates) {
      if (node.children.length > 0) continue;
      if (node.closest?.(".settings-modal-container")) continue;

      if (enabled) {
        const text = (node.textContent || "").trim();
        const mapped = TERMINAL_LABELS.get(text);
        if (mapped) {
          if (!node.getAttribute("data-zd-orig-text")) {
            node.setAttribute("data-zd-orig-text", text);
          }
          node.textContent = mapped;
        }
      } else {
        const orig = node.getAttribute("data-zd-orig-text");
        if (orig !== null) {
          node.textContent = orig;
          node.removeAttribute("data-zd-orig-text");
        }
      }
    }

    // Reversible textarea placeholder styling
    const input = document.querySelector('[data-testid="agent-input-box"] textarea');
    if (input) {
      if (enabled) {
        if (input.getAttribute("data-zd-orig-ph") === null) {
          input.setAttribute("data-zd-orig-ph", input.getAttribute("placeholder") || "");
        }
        input.setAttribute("placeholder", "root@zerogravity:~# enter command or /swarm...");
      } else {
        const origPh = input.getAttribute("data-zd-orig-ph");
        if (origPh !== null) {
          input.setAttribute("placeholder", origPh);
          input.removeAttribute("data-zd-orig-ph");
        }
      }
    }
  }

  function tagSwarmSurface() {
    const reskinOn = Boolean(settings.terminalLabels);
    let swarmOpen = false;

    // 1. Highlight /swarm autocomplete option above composer
    const swarmCmdRx = /\bswarm\b[\s\S]*(?:run a swarm|preview\s*&\s*quota|several agents working in parallel)/i;
    const rowSelector = 'button, [role="option"], [role="menuitem"], li, div';
    for (const el of document.querySelectorAll(rowSelector)) {
      if (el.closest?.(".settings-modal-container")) continue;
      if (el.classList.contains("zd-swarm-badge")) continue;
      const t = (el.textContent || "").trim();
      if (t.length >= 5 && t.length <= 900 && swarmCmdRx.test(t)) {
        const hasBlockChildMatch = [...el.children].some(
          (ch) => ch.matches(rowSelector) && swarmCmdRx.test((ch.textContent || "").trim())
        );
        if (!hasBlockChildMatch) {
          const targetRow = el.closest('button, [role="option"], [role="menuitem"], li') || el;
          targetRow.setAttribute("data-zd-swarm-cmd", "true");
          if (!targetRow.querySelector(".zd-swarm-badge")) {
            const badge = plugin.ui.element("span", { class: "zd-swarm-badge", text: "[ZERO-DAY]" });
            targetRow.append(badge);
          }
        }
      }
    }

    // 2. Detect right-pane Swarm tab and reversibly re-skin label
    for (const el of document.querySelectorAll('button, [role="tab"]')) {
      if (el.closest?.(".settings-modal-container")) continue;
      const t = (el.textContent || "").trim();
      if ((t === "Swarm" || t === ">_ Swarm Matrix") && el.getBoundingClientRect().top < 110) {
        swarmOpen = true;
        const leaf =
          [...el.querySelectorAll("span, div")].find(
            (s) => s.children.length === 0 && /^(Swarm|>_ Swarm Matrix)$/.test((s.textContent || "").trim())
          ) ||
          [...el.childNodes].find(
            (n) => n.nodeType === Node.TEXT_NODE && /^(Swarm|>_ Swarm Matrix)$/.test(n.textContent.trim())
          );
        if (leaf) {
          if (reskinOn && leaf.textContent.trim() === "Swarm") {
            el.setAttribute("data-zd-orig-tab", "Swarm");
            leaf.textContent = ">_ Swarm Matrix";
          } else if (!reskinOn && el.getAttribute("data-zd-orig-tab")) {
            leaf.textContent = el.getAttribute("data-zd-orig-tab");
            el.removeAttribute("data-zd-orig-tab");
          }
        }
      }
    }

    activeSwarmNodes = swarmOpen ? Math.max(activeSwarmNodes, 1) : 0;
  }

  // --------------------------------------------------------------------------
  // 7. Shared Palette & Scanlines Contract Sync
  // --------------------------------------------------------------------------
  function applySharedAttributes() {
    const palette = getActivePalette().id;
    const scanlines = settings.scanlines ? "on" : "off";
    if (document.documentElement.getAttribute("data-zd-palette") !== palette) {
      document.documentElement.setAttribute("data-zd-palette", palette);
    }
    if (document.documentElement.getAttribute("data-zd-scanlines") !== scanlines) {
      document.documentElement.setAttribute("data-zd-scanlines", scanlines);
    }
  }

  function applyVisualState() {
    applySharedAttributes();
    ensureMatrixRain();
    ensureHud();
    applyTerminalLabels();
    tagSwarmSurface();
    syncHud();
  }

  function setPalette(paletteId) {
    const chosen = PALETTES.find((p) => p.id === paletteId);
    if (!chosen) return;
    BetterGravity.plugins.setSetting("zero-day-terminal", "palette", chosen.id);
    document.documentElement.setAttribute("data-zd-palette", chosen.id);
    playPaletteBlip();
    plugin.ui.toast({
      title: `Phosphor Locked: ${chosen.name}`,
      body: chosen.desc,
      kind: "info",
      duration: 2400
    });
    settingsSection?.refresh();
  }

  function cyclePalette() {
    const current = getActivePalette();
    const idx = PALETTES.findIndex((p) => p.id === current.id);
    const next = PALETTES[(idx + 1) % PALETTES.length];
    setPalette(next.id);
  }

  function toggleBoolSetting(key) {
    const next = !Boolean(settings[key]);
    BetterGravity.plugins.setSetting("zero-day-terminal", key, next);
    playPaletteBlip();
    applyVisualState();
    settingsSection?.refresh();
  }

  function copySwarmOpsPrompt() {
    navigator.clipboard?.writeText(ZERO_DAY_SWARM_PROMPT).catch(() => {});
    playAckChime();
    plugin.ui.toast({
      title: "Zero-Day Ops /swarm Prompt Copied",
      body: "Paste into the composer, append your objective, and press Enter to deploy hacker operatives.",
      kind: "success",
      duration: 4200
    });
  }

  // --------------------------------------------------------------------------
  // 8. Hacker Command Deck Modal
  // --------------------------------------------------------------------------
  function openCommandDeck() {
    plugin.ui.modal({
      title: "Zero-Day Terminal · Command Deck",
      description: "Live CRT phosphor palettes, Matrix digital rain, scanlines, audio synth & Hacker Swarm controls.",
      width: 520,
      render: (body, close) => {
        const rerender = () => {
          close();
          openCommandDeck();
        };

        const stats = getStats();
        const activePal = getActivePalette();
        const deck = plugin.ui.element("div", { class: "zd-deck" });

        // Top terminal banner
        const banner = plugin.ui.element("div", { class: "zd-deck-banner" }, [
          plugin.ui.element("div", {}, [
            plugin.ui.element("div", { class: "zd-deck-title", text: "[ROOT@ZEROGRAVITY // SECURE SHELL]" }),
            plugin.ui.element("div", {
              class: "zd-deck-sub",
              text: `PALETTE: ${activePal.id.toUpperCase()} · CHECKSUM: ${formatHexChecksum(stats.commands, stats.replies)}`
            })
          ]),
          plugin.ui.element("span", {
            class: "zd-deck-badge",
            text: isStreaming ? "UPLINK ACTIVE" : "SHELL READY"
          })
        ]);

        // Live telemetry stats
        const statsGrid = plugin.ui.element("div", { class: "zd-stats-grid" }, [
          plugin.ui.element("div", { class: "zd-stat-box" }, [
            plugin.ui.element("div", { class: "zd-stat-val", text: String(stats.commands) }),
            plugin.ui.element("div", { class: "zd-stat-lbl", text: "Commands" })
          ]),
          plugin.ui.element("div", { class: "zd-stat-box" }, [
            plugin.ui.element("div", { class: "zd-stat-val", text: String(stats.replies) }),
            plugin.ui.element("div", { class: "zd-stat-lbl", text: "ACK Replies" })
          ]),
          plugin.ui.element("div", { class: "zd-stat-box" }, [
            plugin.ui.element("div", { class: "zd-stat-val", text: String(stats.targets.length) }),
            plugin.ui.element("div", { class: "zd-stat-lbl", text: "Targets" })
          ]),
          plugin.ui.element("div", { class: "zd-stat-box" }, [
            plugin.ui.element("div", { class: "zd-stat-val", text: formatUptime() }),
            plugin.ui.element("div", { class: "zd-stat-lbl", text: "Uptime" })
          ])
        ]);

        // 4-Palette switcher grid
        const paletteGrid = plugin.ui.element("div", { class: "zd-palette-grid" });
        for (const pal of PALETTES) {
          const btn = plugin.ui.element("button", {
            type: "button",
            class: `zd-palette-btn${pal.id === activePal.id ? " is-active" : ""}`
          });
          const swatch = plugin.ui.element("span", { class: "zd-palette-swatch" });
          swatch.style.background = pal.swatch;
          btn.append(
            swatch,
            plugin.ui.element("span", { class: "zd-palette-info" }, [
              plugin.ui.element("span", { class: "zd-palette-name", text: pal.name }),
              plugin.ui.element("span", { class: "zd-palette-desc", text: pal.desc })
            ])
          );
          btn.addEventListener("click", () => {
            setPalette(pal.id);
            rerender();
          });
          paletteGrid.append(btn);
        }

        // Quick Subsystem Toggles
        const toggles = [
          { key: "matrixRain", label: "Matrix Rain" },
          { key: "scanlines", label: "CRT Scanlines" },
          { key: "hudOverlay", label: "Telemetry HUD" },
          { key: "soundFx", label: "Terminal Synth" },
          { key: "terminalLabels", label: "Terminal Labels" }
        ];
        const togglesGrid = plugin.ui.element("div", { class: "zd-toggles-grid" });
        for (const t of toggles) {
          const isOn = Boolean(settings[t.key]);
          const pill = plugin.ui.element(
            "button",
            { type: "button", class: `zd-toggle-pill${isOn ? " is-on" : ""}` },
            [
              plugin.ui.element("span", { text: t.label }),
              plugin.ui.element("span", { class: "zd-toggle-state", text: isOn ? "ON" : "OFF" })
            ]
          );
          pill.addEventListener("click", () => {
            toggleBoolSetting(t.key);
            rerender();
          });
          togglesGrid.append(pill);
        }

        // Swarm Operative Roster
        const rosterGrid = plugin.ui.element("div", { class: "zd-roster-grid" });
        for (const op of SWARM_OPERATIVES) {
          const dot = plugin.ui.element("span", { class: "zd-op-dot" });
          dot.style.background = op.color;
          rosterGrid.append(
            plugin.ui.element("div", { class: "zd-op-chip" }, [
              dot,
              plugin.ui.element("span", { text: `@${op.name} — ${op.role}` })
            ])
          );
        }

        // Deck actions
        const swarmBtn = plugin.ui.element("button", {
          type: "button",
          class: plugin.ui.classes.button,
          text: ">_ Copy /swarm Zero-Day Prompt"
        });
        swarmBtn.addEventListener("click", copySwarmOpsPrompt);

        const pingBtn = plugin.ui.element("button", {
          type: "button",
          class: plugin.ui.classes.button,
          text: "Test Terminal Synth"
        });
        pingBtn.addEventListener("click", () => playAckChime(true));

        const actions = plugin.ui.element("div", { class: "zd-deck-actions" }, [swarmBtn, pingBtn]);

        deck.append(
          banner,
          statsGrid,
          plugin.ui.element("div", {}, [
            plugin.ui.element("div", { class: "zd-section-head", text: "Phosphor Palette Matrix" }),
            paletteGrid
          ]),
          plugin.ui.element("div", {}, [
            plugin.ui.element("div", { class: "zd-section-head", text: "Subsystems" }),
            togglesGrid
          ]),
          plugin.ui.element("div", {}, [
            plugin.ui.element("div", { class: "zd-section-head", text: "Hacker Swarm Operatives (12 + node-bot fallback)" }),
            rosterGrid
          ]),
          actions
        );

        body.append(deck);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 9. Native Title Bar Button, Context Menu & Settings Section
  // --------------------------------------------------------------------------
  plugin.ui.button({
    area: "titleBar",
    label: "Terminal",
    icon: TERMINAL_ICON,
    tooltip: "Zero-Day Terminal — Open Hacker Command Deck",
    onClick: () => openCommandDeck()
  });

  plugin.ui.contextMenu((menu) => {
    if (!menu.has("conversation-rename-menu-item")) return undefined;
    const row = menu.trigger?.closest?.("[data-cascade-id], [data-testid='conversation-row-sidebar']");
    const id = row?.dataset?.cascadeId || row?.textContent?.trim()?.slice(0, 48);
    if (!id) return undefined;

    const stats = getStats();
    const isTarget = stats.targets.includes(id);
    return [
      {
        label: isTarget ? "Clear Target Flag" : "Flag as High-Priority Target",
        icon: TARGET_ICON,
        onSelect: () => {
          const current = getStats().targets;
          if (isTarget) {
            plugin.storage.set("targets", current.filter((x) => x !== id));
            if (row) row.removeAttribute("data-zd-target");
            playPaletteBlip();
            plugin.ui.toast({ title: "Target Flag Cleared", kind: "info", duration: 2200 });
          } else {
            plugin.storage.set("targets", [...current, id]);
            if (row) row.setAttribute("data-zd-target", "true");
            playUplinkBeep();
            plugin.ui.toast({
              title: "High-Priority Target Flagged",
              body: "Marked with phosphor telemetry highlight in Active Shells.",
              kind: "success",
              duration: 2800
            });
          }
          syncHud();
          settingsSection?.refresh();
        }
      }
    ];
  });

  plugin.dom.observe('[data-testid="conversation-row-sidebar"]', (row) => {
    const id = row.dataset?.cascadeId || row.textContent?.trim()?.slice(0, 48);
    if (id && getStats().targets.includes(id)) {
      row.setAttribute("data-zd-target", "true");
    }
  });

  const settingsSection = plugin.ui.settingsSection({
    label: "Zero-Day Terminal",
    render: (container) => {
      const stats = getStats();
      const activePal = getActivePalette();

      const deckBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Open Hacker Command Deck"
      });
      deckBtn.addEventListener("click", openCommandDeck);

      const swarmBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Copy /swarm Zero-Day Prompt"
      });
      swarmBtn.addEventListener("click", copySwarmOpsPrompt);

      const synthBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Test Terminal Synth"
      });
      synthBtn.addEventListener("click", () => playAckChime(true));

      const paletteGrid = plugin.ui.element("div", { class: "zd-palette-grid" });
      for (const pal of PALETTES) {
        const card = plugin.ui.element("button", {
          type: "button",
          class: `zd-palette-btn${pal.id === activePal.id ? " is-active" : ""}`
        });
        const swatch = plugin.ui.element("span", { class: "zd-palette-swatch" });
        swatch.style.background = pal.swatch;
        card.append(
          swatch,
          plugin.ui.element("span", { class: "zd-palette-info" }, [
            plugin.ui.element("span", { class: "zd-palette-name", text: pal.name }),
            plugin.ui.element("span", { class: "zd-palette-desc", text: pal.desc })
          ])
        );
        card.addEventListener("click", () => setPalette(pal.id));
        paletteGrid.append(card);
      }

      const rosterGrid = plugin.ui.element("div", { class: "zd-roster-grid" });
      for (const op of SWARM_OPERATIVES) {
        const dot = plugin.ui.element("span", { class: "zd-op-dot" });
        dot.style.background = op.color;
        rosterGrid.append(
          plugin.ui.element("div", { class: "zd-op-chip" }, [
            dot,
            plugin.ui.element("span", { text: `@${op.name} — ${op.role}` })
          ])
        );
      }

      const page = plugin.ui.element("div", { class: "p-6 flex flex-col gap-5 max-w-2xl mx-auto" }, [
        plugin.ui.element("div", {}, [
          plugin.ui.element("h2", { class: plugin.ui.classes.title, text: "Zero-Day Terminal v1.0.0" }),
          plugin.ui.element("p", {
            class: plugin.ui.classes.subtitle,
            text: `Active Palette: ${activePal.name} · Commands: ${stats.commands} · ACK Replies: ${stats.replies} · Flagged Targets: ${stats.targets.length} · Uptime: ${formatUptime()}.`
          })
        ]),
        plugin.ui.element("div", { class: "flex items-center gap-2 flex-wrap" }, [deckBtn, swarmBtn, synthBtn]),
        plugin.ui.element("div", {}, [
          plugin.ui.element("h3", { class: plugin.ui.classes.groupHeading, text: "Phosphor Palette Matrix" }),
          paletteGrid
        ]),
        plugin.ui.element("div", {}, [
          plugin.ui.element("h3", { class: plugin.ui.classes.groupHeading, text: "Hacker Swarm Operatives" }),
          rosterGrid
        ])
      ]);

      container.replaceChildren(page);
    }
  });

  // --------------------------------------------------------------------------
  // 10. Uplink Detection & Live Polling Sync
  // --------------------------------------------------------------------------
  function triggerUplinkEffects() {
    const commands = (Number(plugin.storage.get("commands", 0)) || 0) + 1;
    plugin.storage.set("commands", commands);
    playUplinkBeep();
    syncHud();

    const box = document.querySelector('[data-testid="agent-input-box"]');
    if (box) {
      box.classList.remove("zd-uplink-pulse");
      void box.offsetWidth;
      box.classList.add("zd-uplink-pulse");
      window.setTimeout(() => box.classList.remove("zd-uplink-pulse"), 500);
    }
  }

  const onPointerDown = (e) => {
    if (e.target?.closest?.('[data-testid="send-button"]')) {
      triggerUplinkEffects();
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      if (e.target?.closest?.('[data-testid="agent-input-box"]')) {
        triggerUplinkEffects();
      }
    } else if (e.target?.closest?.('[data-testid="agent-input-box"]')) {
      window.setTimeout(tagSwarmSurface, 60);
    }
  };

  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);

  let wasStreaming = false;
  const pollTimer = window.setInterval(() => {
    const streamingNow = Boolean(
      document.querySelector(
        '[data-testid="stop-button"], button[aria-label*="Stop" i], button[aria-label*="Cancel" i]'
      )
    );
    if (streamingNow !== wasStreaming) {
      wasStreaming = streamingNow;
      isStreaming = streamingNow;
      if (!streamingNow) {
        const replies = (Number(plugin.storage.get("replies", 0)) || 0) + 1;
        plugin.storage.set("replies", replies);
        playAckChime();
      }
    }

    applySharedAttributes();
    ensureMatrixRain();
    applyTerminalLabels();
    tagSwarmSurface();
    syncHud();
  }, 900);

  // Initial activation (guard document.body if booted before DOM ready)
  const startAll = () => {
    applyVisualState();
  };
  if (document.body) startAll();
  else document.addEventListener("DOMContentLoaded", startAll, { once: true });

  // --------------------------------------------------------------------------
  // 11. Full Cleanup on Disable / Hot-Reload
  // --------------------------------------------------------------------------
  plugin.onDispose(() => {
    window.clearInterval(pollTimer);
    stopMatrixRain();
    window.removeEventListener("resize", onWindowResize);
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("keydown", onKeyDown, true);

    document.querySelectorAll(".zd-hud, .zd-swarm-badge").forEach((el) => el.remove());
    hudEl = null;
    hudHexEl = null;
    hudUptimeEl = null;
    hudStateEl = null;

    // Restore original leaf text labels
    for (const node of document.querySelectorAll("[data-zd-orig-text]")) {
      const orig = node.getAttribute("data-zd-orig-text");
      if (orig !== null) node.textContent = orig;
      node.removeAttribute("data-zd-orig-text");
    }

    // Restore original textarea placeholder
    for (const input of document.querySelectorAll("[data-zd-orig-ph]")) {
      const origPh = input.getAttribute("data-zd-orig-ph");
      if (origPh !== null) input.setAttribute("placeholder", origPh);
      input.removeAttribute("data-zd-orig-ph");
    }

    // Restore original right-pane Swarm tab label
    for (const tab of document.querySelectorAll("[data-zd-orig-tab]")) {
      const origTab = tab.getAttribute("data-zd-orig-tab");
      const leaf =
        [...tab.querySelectorAll("span, div")].find(
          (s) => s.children.length === 0 && s.textContent.trim() === ">_ Swarm Matrix"
        ) ||
        [...tab.childNodes].find(
          (n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim() === ">_ Swarm Matrix"
        );
      if (leaf && origTab) leaf.textContent = origTab;
      tab.removeAttribute("data-zd-orig-tab");
    }

    for (const attr of ["data-zd-target", "data-zd-swarm-cmd"]) {
      document.querySelectorAll(`[${attr}]`).forEach((el) => el.removeAttribute(attr));
    }

    document.documentElement.removeAttribute("data-zd-palette");
    document.documentElement.removeAttribute("data-zd-scanlines");

    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  });
})();
