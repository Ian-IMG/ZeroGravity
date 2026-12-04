// ============================================================================
// One Piece: Grand Line Edition v2.0 — Full Interactive BetterGravity Plugin
// Features:
//  1. Live Berry Bounty System & Woodblock "DEAD OR ALIVE" Wanted Poster
//  2. Animated Walking / Cheering / Napping Pixel Straw Hat Companion
//  3. Straw Hat Grand Fleet /swarm Visual Overhaul & Crew Preset Launcher
//  4. Reversible Live Pirate UI Terminology Re-skin
//  5. 6-Saga Log Pose Live Theme Switcher
//  6. Synthesized Web Audio Den Den Mushi, Haki Pulse & Bounty Fanfare
//  7. Optional One Piece Discord Rich Presence (via plugin.presence)
// ============================================================================
(function () {
  "use strict";

  const SAGAS = [
    {
      id: "grand-line",
      name: "Grand Line Night",
      desc: "Midnight Ocean, Straw Hat Gold & Crimson",
      swatch: "linear-gradient(135deg, #09111f 40%, #f5b82e 70%, #e63946 100%)",
      hex: "#f5b82e"
    },
    {
      id: "wanted-poster",
      name: "Wanted Poster",
      desc: "Aged Bounty Parchment & Wax Seal Crimson",
      swatch: "linear-gradient(135deg, #efe0be 45%, #b5262e 100%)",
      hex: "#e5cd99"
    },
    {
      id: "gear-5",
      name: "Gear 5 (Sun God Nika)",
      desc: "Cosmic Dawn, Cloud Gold & Nika Magenta",
      swatch: "linear-gradient(135deg, #120d21 38%, #ffd166 70%, #ff5ca8 100%)",
      hex: "#ffd166"
    },
    {
      id: "wano",
      name: "Wano Kuni (Onigashima)",
      desc: "Lacquer Obsidian, Sakura Crimson & Gold Leaf",
      swatch: "linear-gradient(135deg, #110b12 40%, #e83f6f 70%, #f4c430 100%)",
      hex: "#e83f6f"
    },
    {
      id: "egghead",
      name: "Egghead Island",
      desc: "Vegapunk Future Navy, Holo Cyan & Neon Orange",
      swatch: "linear-gradient(135deg, #0b1426 40%, #00e5ff 70%, #ff7b29 100%)",
      hex: "#00e5ff"
    },
    {
      id: "zoro",
      name: "Roronoa Zoro (Enma)",
      desc: "Midnight Bamboo, Santoryu Emerald & Enma Violet",
      swatch: "linear-gradient(135deg, #08110d 40%, #22c55e 70%, #a855f7 100%)",
      hex: "#22c55e"
    }
  ];

  const RANKS = [
    { min: 0,             title: "East Blue Rookie" },
    { min: 100_000_000,   title: "Grand Line Supernova" },
    { min: 300_000_000,   title: "Worst Generation" },
    { min: 500_000_000,   title: "Shichibukai Warlord" },
    { min: 1_000_000_000, title: "New World Commander" },
    { min: 1_500_000_000, title: "Fifth Emperor" },
    { min: 3_000_000_000, title: "Yonko (Four Emperors)" },
    { min: 5_564_800_000, title: "King of the Pirates" }
  ];

  const GRAND_FLEET_CREW = [
    { name: "zoro",    role: "Lead Swordsman (Core Implementation)", color: "#22c55e" },
    { name: "nami",    role: "Navigator (Architecture & Planning)",  color: "#f59e0b" },
    { name: "franky",  role: "Shipwright (Build, Tests & Infra)",    color: "#00e5ff" },
    { name: "robin",   role: "Archaeologist (Codebase Research)",    color: "#a855f7" },
    { name: "chopper", role: "Ship Doctor (Debugging & QA)",         color: "#ff5ca8" },
    { name: "sanji",   role: "Black Leg (UI Polish & Styling)",      color: "#f5b82e" }
  ];

  const GRAND_FLEET_SWARM_PROMPT =
    "/swarm Assemble the Straw Hat Grand Fleet! Name the swarm 'Straw Hat Grand Fleet' and assign crew roles as needed: zoro (core implementation), nami (architecture & navigation), robin (codebase research), franky (build & tooling), chopper (debugging & verification), sanji (UI & polish). Report updates concisely in nautical crew style. Mission: ";

  const PET_QUOTES = [
    "I'm gonna be King of the Pirates!",
    "Shishishi! Let's ship this!",
    "Meat!! 🍖",
    "Set sail for the New World!",
    "Gomu Gomu no Deploy!",
    "Summon the Grand Fleet with /swarm!",
    "Check your Bounty on the Wanted Poster!"
  ];

  // Reversible pirate terminology map (exact match -> pirate label)
  const PIRATE_LABELS = new Map([
    ["New Conversation", "Set Sail (New Voyage)"],
    ["Conversations", "Ship's Logbook"],
    ["Projects", "Islands & Territories"],
    ["Automations", "Den Den Transmissions"],
    ["Customizations", "Shipwright Deck"],
    ["Settings", "Captain's Quarters"]
  ]);

  const COMPASS_ICON =
    "M480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm-180-140 240-120 120-240-240 120-120 240Zm180-140q-17 0-28.5-11.5T440-480q0-17 11.5-28.5T480-520q17 0 28.5 11.5T520-480q0 17-11.5 28.5T480-440Z";
  const SKULL_STAR_ICON =
    "m354-287 126-76 126 77-33-144 111-96-146-13-58-136-58 135-146 13 111 97-33 143ZM233-120l65-281L80-590l288-25 112-265 112 265 288 25-218 189 65 281-247-149-247 149Z";

  // Crisp 16x16 Pixel-Art Straw Hat Captain SVG (zero external files!)
  const PIXEL_LUFFY_SVG = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges" class="op-pet-sprite">
      <!-- Golden Straw Hat Crown & Brim -->
      <rect x="5" y="1" width="6" height="2" fill="#f5b82e"/>
      <rect x="4" y="2" width="1" height="1" fill="#d99a1e"/>
      <rect x="11" y="2" width="1" height="1" fill="#d99a1e"/>
      <!-- Iconic Crimson Ribbon -->
      <rect x="4" y="3" width="8" height="1" fill="#e63946"/>
      <!-- Wide Straw Brim -->
      <rect x="2" y="4" width="12" height="1" fill="#ffd166"/>
      <rect x="1" y="4" width="1" height="1" fill="#c68612"/>
      <rect x="14" y="4" width="1" height="1" fill="#c68612"/>
      <!-- Hair & Face -->
      <rect x="4" y="5" width="8" height="1" fill="#18181b"/>
      <rect x="4" y="6" width="1" height="2" fill="#18181b"/>
      <rect x="11" y="6" width="1" height="2" fill="#18181b"/>
      <rect x="5" y="6" width="6" height="3" fill="#ffdbac"/>
      <!-- Eyes & Iconic Grin -->
      <rect x="6" y="6" width="1" height="1" fill="#111111"/>
      <rect x="9" y="6" width="1" height="1" fill="#111111"/>
      <rect x="6" y="8" width="4" height="1" fill="#ffffff"/>
      <!-- Red Captain Vest & Gold Buttons -->
      <rect x="4" y="9" width="8" height="3" fill="#e63946"/>
      <rect x="7" y="9" width="2" height="3" fill="#ffdbac"/>
      <rect x="6" y="10" width="1" height="1" fill="#ffd166"/>
      <rect x="9" y="10" width="1" height="1" fill="#ffd166"/>
      <!-- Arms -->
      <rect x="3" y="9" width="1" height="3" fill="#ffdbac"/>
      <rect x="12" y="9" width="1" height="3" fill="#ffdbac"/>
      <!-- Gold Waist Sash & Blue Shorts -->
      <rect x="4" y="12" width="8" height="1" fill="#f5b82e"/>
      <rect x="4" y="13" width="3" height="2" fill="#1d4ed8"/>
      <rect x="9" y="13" width="3" height="2" fill="#1d4ed8"/>
      <!-- Sandals -->
      <rect x="4" y="15" width="3" height="1" fill="#a16207"/>
      <rect x="9" y="15" width="3" height="1" fill="#a16207"/>
    </svg>
  `;

  // --------------------------------------------------------------------------
  // 1. Declarative BetterGravity Plugin Settings
  // --------------------------------------------------------------------------
  const settings = plugin.settings.define({
    pirateName: {
      type: "string",
      label: "Pirate Name",
      description: "Printed across your DEAD OR ALIVE Wanted Poster.",
      default: "MONKEY D. IAN"
    },
    epithet: {
      type: "string",
      label: "Pirate Epithet",
      description: "Your infamous title above your name.",
      default: "STRAW HAT ARCHITECT"
    },
    saga: {
      type: "palette",
      label: "Saga / Crew Palette",
      description: "Instantly switches the One Piece theme across 6 iconic arcs.",
      default: "grand-line",
      options: SAGAS.map((s) => ({ value: s.id, label: s.name, hex: s.hex }))
    },
    pixelCompanion: {
      type: "boolean",
      label: "Animated Pixel Straw Hat Companion",
      description: "Mini pixel pirate patrols the bottom deck, cheers on finished replies, and naps when idle.",
      default: true
    },
    pirateReskin: {
      type: "boolean",
      label: "Pirate UI Terminology Re-skin",
      description: "Re-skins sidebar & button labels (Set Sail, Ship's Logbook, Captain's Quarters). Instant & reversible.",
      default: true
    },
    showMapBackdrop: {
      type: "boolean",
      label: "Grand Line Nautical Chart",
      description: "Show the subtle golden compass rose & sea chart background.",
      default: true
    },
    showHud: {
      type: "boolean",
      label: "Floating Log Pose & Bounty HUD",
      description: "Shows a live compass dome and Berry bounty pill in the bottom-right corner.",
      default: true
    },
    hakiBurst: {
      type: "boolean",
      label: "Conqueror's Haki Send Burst",
      description: "Fires a golden-crimson shockwave around the prompt box when sending a message.",
      default: true
    },
    soundEffects: {
      type: "boolean",
      label: "Den Den Mushi Audio Alerts",
      description: "Plays synthesized Den Den Mushi chimes on finished replies and Bounty rank-ups.",
      default: true
    },
    discordEnabled: {
      type: "boolean",
      label: "Discord Rich Presence (Grand Line)",
      description: "Broadcasts your live Berry Bounty & Pirate Rank to Discord (requires a Discord Application ID below).",
      default: false
    },
    discordAppId: {
      type: "string",
      label: "Discord Application ID",
      description: "Optional ID from discord.com/developers/applications for your One Piece Discord status.",
      default: ""
    },
    discordImageKey: {
      type: "string",
      label: "Discord Artwork Key",
      description: "Optional Rich Presence art asset key uploaded to your Discord app (e.g. strawhat).",
      default: "strawhat"
    },
    testSound: {
      type: "action",
      label: "Test Den Den Mushi Ring",
      description: "Preview the synthesized Puru-puru-puru... Gacha! alert.",
      action: "Ring",
      onSelect: () => {
        playDenDenMushi(true);
        return "Puru-puru-puru... Gacha!";
      }
    },
    bountyStatus: {
      type: "note",
      label: "Current Bounty & Discord",
      read: () => `${formatBounty(getBounty())} · ${getRank(getBounty()).title} · Discord: ${discordState}`
    }
  });

  // --------------------------------------------------------------------------
  // 2. Persistent Bounty & Stats Store
  // --------------------------------------------------------------------------
  function getBounty() {
    const val = Number(plugin.storage.get("bounty", 30_000_000));
    return Number.isFinite(val) && val >= 0 ? val : 30_000_000;
  }

  function getStats() {
    return {
      prompts: Number(plugin.storage.get("prompts", 0)) || 0,
      voyages: Number(plugin.storage.get("voyages", 0)) || 0,
      targets: Array.isArray(plugin.storage.get("targets", [])) ? plugin.storage.get("targets", []) : []
    };
  }

  function getRank(bounty) {
    let current = RANKS[0];
    for (const rank of RANKS) {
      if (bounty >= rank.min) current = rank;
    }
    return current;
  }

  function formatBounty(amount) {
    return `₿ ${Math.round(amount).toLocaleString("en-US")}`;
  }

  function formatCompactBounty(amount) {
    if (amount >= 1_000_000_000) return `₿${(amount / 1_000_000_000).toFixed(2)}B`;
    if (amount >= 1_000_000) return `₿${Math.round(amount / 1_000_000)}M`;
    return `₿${Math.round(amount).toLocaleString("en-US")}`;
  }

  function addBounty(delta, reason) {
    const before = getBounty();
    const after = before + delta;
    const prevRank = getRank(before);
    const nextRank = getRank(after);
    plugin.storage.set("bounty", after);
    syncHud();
    syncSidebarButton();
    syncDiscordPresence();
    if (nextRank.title !== prevRank.title) {
      playBountyFanfare();
      petCheer(`NEW RANK: ${nextRank.title}!`);
      plugin.ui.toast({
        title: `BOUNTY INCREASE! ${formatBounty(after)}`,
        body: `New Rank Unlocked: ${nextRank.title}! (${reason})`,
        kind: "success",
        duration: 6000,
        actions: [{ label: "View Wanted Poster", onSelect: openWantedPoster }]
      });
    }
    return after;
  }

  // --------------------------------------------------------------------------
  // 3. Web Audio Synthesizer (Den Den Mushi, Haki Pulse, Bounty Fanfare)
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

  function playDenDenMushi(force = false) {
    if (!force && !settings.soundEffects) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.22].forEach((offset) => {
      const osc = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(660, now + offset);
      osc.frequency.exponentialRampToValueAtTime(780, now + offset + 0.14);
      lfo.frequency.value = 28;
      lfoGain.gain.value = 36;
      lfo.connect(lfoGain).connect(osc.frequency);

      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.09, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);

      osc.connect(gain).connect(ctx.destination);
      osc.start(now + offset);
      lfo.start(now + offset);
      osc.stop(now + offset + 0.17);
      lfo.stop(now + offset + 0.17);
    });

    const pop = ctx.createOscillator();
    const popGain = ctx.createGain();
    pop.type = "sine";
    pop.frequency.setValueAtTime(980, now + 0.48);
    pop.frequency.exponentialRampToValueAtTime(320, now + 0.55);
    popGain.gain.setValueAtTime(0.08, now + 0.48);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.56);
    pop.connect(popGain).connect(ctx.destination);
    pop.start(now + 0.48);
    pop.stop(now + 0.57);
  }

  function playHakiPulse() {
    if (!settings.soundEffects) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.24);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  function playBountyFanfare() {
    if (!settings.soundEffects) return;
    const ctx = getAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = now + idx * 0.085;
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.055, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.34);
    });
  }

  // --------------------------------------------------------------------------
  // 4. Animated Pixel Straw Hat Companion (Walk, Sail, Cheer, Nap)
  // --------------------------------------------------------------------------
  let petStage = null;
  let petActor = null;
  let petBubble = null;
  let petBubbleTimer = null;
  let petCheerTimer = null;
  let petX = 260;
  let petDir = 1;
  let petMode = "walk"; // walk | sail | cheer | nap
  let lastActivityAt = Date.now();
  let petRafId = null;
  let lastTick = performance.now();

  function showPetBubble(text, duration = 2600) {
    if (!petBubble) return;
    petBubble.textContent = text;
    petBubble.classList.add("is-visible");
    if (petBubbleTimer) window.clearTimeout(petBubbleTimer);
    petBubbleTimer = window.setTimeout(() => {
      petBubble?.classList.remove("is-visible");
    }, duration);
  }

  function petCheer(message) {
    if (!petActor) return;
    lastActivityAt = Date.now();
    petMode = "cheer";
    showPetBubble(message || "Shishishi! Island reached!", 3000);
    if (petCheerTimer) window.clearTimeout(petCheerTimer);
    petCheerTimer = window.setTimeout(() => {
      petMode = isNavigating || fleetCount > 0 ? "sail" : "walk";
    }, 2400);
  }

  function ensurePet() {
    if (!document.body) return;
    if (!settings.pixelCompanion) {
      if (petRafId) {
        cancelAnimationFrame(petRafId);
        petRafId = null;
      }
      document.querySelectorAll(".op-pet-stage").forEach((el) => el.remove());
      petStage = null;
      petActor = null;
      petBubble = null;
      return;
    }
    if (petStage && document.body.contains(petStage)) return;
    // Always purge any stale stages left from an earlier reload so there is strictly 1 companion
    document.querySelectorAll(".op-pet-stage").forEach((el) => el.remove());

    petStage = plugin.ui.element("div", { class: "op-pet-stage" });
    petBubble = plugin.ui.element("div", { class: "op-pet-bubble" });
    const shadow = plugin.ui.element("div", { class: "op-pet-shadow" });

    petActor = plugin.ui.element("div", {
      class: "op-pet-actor is-walking",
      title: "Click your Straw Hat companion!"
    });
    petActor.innerHTML = PIXEL_LUFFY_SVG;
    petActor.prepend(petBubble);
    petActor.append(shadow);

    petActor.addEventListener("click", (e) => {
      e.stopPropagation();
      const quote = PET_QUOTES[Math.floor(Math.random() * PET_QUOTES.length)];
      petCheer(quote);
      addBounty(1_000_000, "Crew Morale Boost");
    });

    petStage.append(petActor);
    document.body.appendChild(petStage);

    lastTick = performance.now();
    const animate = (now) => {
      if (!petActor || !settings.pixelCompanion) return;
      const dt = Math.min(0.05, (now - lastTick) / 1000);
      lastTick = now;

      const minX = 240;
      const maxX = Math.max(minX + 120, window.innerWidth - 260);
      const idleMs = Date.now() - lastActivityAt;

      if (petMode !== "cheer") {
        if (isNavigating || fleetCount > 0) {
          petMode = "sail";
        } else if (idleMs > 90_000) {
          petMode = "nap";
        } else {
          petMode = "walk";
        }
      }

      if (petMode === "walk" || petMode === "sail") {
        const speed = petMode === "sail" ? 56 : 28;
        petX += petDir * speed * dt;
        if (petX >= maxX) {
          petX = maxX;
          petDir = -1;
        } else if (petX <= minX) {
          petX = minX;
          petDir = 1;
        }
      }

      petActor.style.left = `${Math.round(petX)}px`;
      petActor.classList.toggle("is-facing-left", petDir < 0);
      petActor.classList.toggle("is-walking", petMode === "walk");
      petActor.classList.toggle("is-sailing", petMode === "sail");
      petActor.classList.toggle("is-cheering", petMode === "cheer");
      petActor.classList.toggle("is-napping", petMode === "nap");

      petRafId = requestAnimationFrame(animate);
    };
    petRafId = requestAnimationFrame(animate);
  }

  // --------------------------------------------------------------------------
  // 5. Reversible Pirate UI Terminology Re-skin + /swarm Grand Fleet Tagging
  // --------------------------------------------------------------------------
  let fleetCount = 0;

  function applyPirateTerminology() {
    const enabled = Boolean(settings.pirateReskin);
    const candidates = document.querySelectorAll(
      '[data-testid="new-conversation-button"], [data-testid="section-header"], nav button, nav span, aside button, aside span, [role="navigation"] span, [role="navigation"] button'
    );

    for (const node of candidates) {
      // Only rewrite pure leaf text nodes so we never touch nested SVGs or buttons
      if (node.children.length > 0) continue;
      if (node.closest?.(".settings-modal-container")) continue;

      if (enabled) {
        const text = (node.textContent || "").trim();
        const mapped = PIRATE_LABELS.get(text);
        if (mapped) {
          node.dataset.opOrigText = text;
          node.textContent = mapped;
        }
      } else if (node.dataset.opOrigText) {
        node.textContent = node.dataset.opOrigText;
        delete node.dataset.opOrigText;
      }
    }

    // Prompt placeholder flair
    const input = document.querySelector(
      '[data-testid="agent-input-box"] textarea, [data-testid="agent-input-box"] [data-placeholder]'
    );
    if (input) {
      if (enabled) {
        if (input.tagName === "TEXTAREA") {
          if (!input.dataset.opOrigPh) input.dataset.opOrigPh = input.getAttribute("placeholder") || "";
          input.setAttribute("placeholder", "Chart a course across the Grand Line… (type /swarm for Grand Fleet)");
        }
      } else if (input.dataset.opOrigPh !== undefined) {
        input.setAttribute("placeholder", input.dataset.opOrigPh);
        delete input.dataset.opOrigPh;
      }
    }
  }

  // Build self-contained Grand Fleet War Room CSS for injection into the Swarm sidecar <iframe>!
  function buildSwarmIframeCss() {
    const cs = getComputedStyle(document.documentElement);
    const v = (name, fb) => (cs.getPropertyValue(name) || "").trim() || fb;
    const bg = v("--op-bg", "#09111f");
    const card = v("--op-card", "#10192b");
    const primary = v("--op-primary", "#f5b82e");
    const crimson = v("--op-crimson", "#e63946");
    const teal = v("--op-teal", "#2ec4b6");
    const text = v("--op-text", "#f5ebd6");
    const muted = v("--op-text-muted", "#a89d8a");
    const border = v("--op-border", "rgba(245, 184, 46, 0.28)");
    const borderStrong = v("--op-border-strong", "rgba(245, 184, 46, 0.58)");
    const glow = v("--op-glow", "rgba(245, 184, 46, 0.22)");
    const crimsonGlow = v("--op-crimson-glow", "rgba(230, 57, 70, 0.28)");

    return `
      :root {
        --background: ${bg} !important;
        --foreground: ${text} !important;
        --primary: ${primary} !important;
        --card: ${card} !important;
        --border: ${border} !important;
        --muted-foreground: ${muted} !important;
      }
      html, body {
        background:
          radial-gradient(circle at 50% 58%, ${glow} 0%, transparent 56%),
          linear-gradient(180deg, ${crimsonGlow} 0%, transparent 130px),
          ${bg} !important;
        color: ${text} !important;
      }
      body::before {
        content: "";
        position: fixed;
        inset: 0;
        pointer-events: none;
        z-index: 0;
        background-image:
          radial-gradient(circle at 50% 56%, transparent 18%, ${border} 18.4%, transparent 19%),
          radial-gradient(circle at 50% 56%, transparent 34%, ${border} 34.4%, transparent 35%),
          radial-gradient(circle at 50% 56%, transparent 50%, ${border} 50.4%, transparent 51%),
          repeating-linear-gradient(0deg, rgba(245,184,46,0.035) 0 1px, transparent 1px 32px),
          repeating-linear-gradient(90deg, rgba(245,184,46,0.035) 0 1px, transparent 1px 32px);
      }
      .op-fleet-war-banner {
        position: sticky;
        top: 0;
        z-index: 50;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 14px;
        background: linear-gradient(90deg, ${crimsonGlow}, ${glow}, rgba(9, 17, 31, 0.85));
        border-bottom: 1.5px solid ${primary};
        box-shadow: 0 4px 18px rgba(0, 0, 0, 0.45);
        font-family: Georgia, serif;
        font-weight: 800;
        letter-spacing: 0.1em;
        color: ${primary};
        font-size: 12px;
        text-transform: uppercase;
        user-select: none;
      }
      .op-fleet-war-banner-badge {
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.08em;
        padding: 2px 8px;
        border-radius: 999px;
        background: ${crimson};
        color: #fff6e5;
        border: 1px solid ${primary};
        box-shadow: 0 0 10px ${crimsonGlow};
      }
      [data-op-swarm-subtabs="true"] {
        border-bottom: 1px solid ${borderStrong} !important;
        padding-bottom: 5px !important;
      }
      [data-op-swarm-subtabs="true"] button,
      [data-op-swarm-subtabs="true"] [role="tab"] {
        font-weight: 700 !important;
        letter-spacing: 0.04em !important;
      }
      /* Transform the Hex Graph into glowing Grand Line Islands! */
      svg polygon {
        stroke: ${primary} !important;
        stroke-width: 2.4 !important;
        fill: ${card} !important;
        filter: drop-shadow(0 0 10px ${glow}) !important;
        transition: filter 160ms ease, stroke 160ms ease !important;
      }
      svg polygon:hover {
        stroke: ${crimson} !important;
        filter: drop-shadow(0 0 16px ${crimsonGlow}) !important;
      }
      svg line, svg path {
        filter: drop-shadow(0 0 5px ${glow}) !important;
      }
      svg text {
        fill: ${text} !important;
      }
      /* Crew / Board cards & status badges */
      [data-op-fleet-status="working"] {
        border: 1px solid ${primary} !important;
        background: ${glow} !important;
        color: ${primary} !important;
        box-shadow: 0 0 10px ${glow} !important;
        border-radius: 999px !important;
        padding: 1px 8px !important;
        font-weight: 700 !important;
      }
      [data-op-fleet-status="waiting"] {
        border: 1px solid ${teal} !important;
        background: rgba(46, 196, 182, 0.16) !important;
        color: ${teal} !important;
        border-radius: 999px !important;
        padding: 1px 8px !important;
        font-weight: 700 !important;
      }
      [data-op-fleet-status="killed"] {
        border: 1px solid ${crimson} !important;
        background: ${crimsonGlow} !important;
        color: ${crimson} !important;
        border-radius: 999px !important;
        padding: 1px 8px !important;
        font-weight: 700 !important;
      }
      ::-webkit-scrollbar { width: 6px; height: 6px; }
      ::-webkit-scrollbar-thumb { background: ${borderStrong}; border-radius: 999px; }
      ::-webkit-scrollbar-thumb:hover { background: ${primary}; }
    `;
  }

  let lastIframeCssKey = "";

  function enhanceSwarmDocument(doc, isIframe, reskinOn) {
    let members = 0;
    let found = false;

    const allButtons = [...doc.querySelectorAll("button, [role='tab']")];
    const overviewBtn = allButtons.find(
      (b) => /^(Overview|Voyage Map)$/.test((b.textContent || "").trim()) && !b.closest(".settings-modal-container")
    );
    const subtabBar = overviewBtn?.parentElement;
    if (!subtabBar) return { found: false, members: 0 };

    const barText = (subtabBar.textContent || "").trim();
    if (
      !/(Board|Den Den Board)/i.test(barText) ||
      !/(Members|Pirate Crew)/i.test(barText) ||
      !/(Graph|Fleet Chart)/i.test(barText)
    ) {
      return { found: false, members: 0 };
    }

    found = true;
    subtabBar.setAttribute("data-op-swarm-subtabs", "true");

    const mMatch = barText.match(/(?:Members|Pirate Crew)\s*(\d+)/i);
    if (mMatch) members = Number(mMatch[1]) || 0;

    // Inject full War Room CSS into the Swarm sidecar <iframe>!
    if (isIframe && doc.head) {
      const cssKey = `${settings.saga || "grand-line"}:${Boolean(settings.showMapBackdrop)}`;
      let styleEl = doc.head.querySelector('style[data-op-swarm-iframe="true"]');
      if (!styleEl || lastIframeCssKey !== cssKey) {
        if (!styleEl) {
          styleEl = doc.createElement("style");
          styleEl.setAttribute("data-op-swarm-iframe", "true");
          doc.head.appendChild(styleEl);
        }
        styleEl.textContent = buildSwarmIframeCss();
        lastIframeCssKey = cssKey;
      }
    }

    // Re-skin sub-tab labels cleanly & reversibly
    const subMap = [
      [/^Overview$/, "Voyage Map"],
      [/^Board(\s+\d+)?$/, (_, n) => `Den Den Board${n || ""}`],
      [/^Members(\s+\d+)?$/, (_, n) => `Pirate Crew${n || ""}`],
      [/^Graph$/, "Fleet Chart"]
    ];
    for (const btn of subtabBar.querySelectorAll("button, [role='tab']")) {
      const targetNode =
        [...btn.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()) ||
        [...btn.querySelectorAll("span")].find((s) => s.children.length === 0 && s.textContent.trim());
      if (!targetNode) continue;
      const cur = targetNode.textContent.trim();
      if (reskinOn) {
        for (const [rx, repl] of subMap) {
          if (rx.test(cur)) {
            if (!btn.dataset.opOrigSub) btn.dataset.opOrigSub = cur;
            targetNode.textContent = typeof repl === "function" ? cur.replace(rx, repl) : repl;
            break;
          }
        }
      } else if (btn.dataset.opOrigSub) {
        targetNode.textContent = btn.dataset.opOrigSub;
        delete btn.dataset.opOrigSub;
      }
    }

    // Determine pane root (body if iframe, tall container if inline)
    let pane = isIframe ? doc.body : subtabBar.parentElement;
    if (!isIframe) {
      while (pane && pane.parentElement && pane.parentElement !== doc.body) {
        const rect = pane.getBoundingClientRect();
        if (rect.height > window.innerHeight * 0.55 && rect.width < window.innerWidth * 0.65) break;
        pane = pane.parentElement;
      }
    }

    if (pane) {
      pane.setAttribute("data-op-swarm-pane", "true");

      // Inject War Room header banner once at top of the Swarm pane
      let banner = pane.querySelector(".op-fleet-war-banner");
      if (!banner) {
        banner = doc.createElement("div");
        banner.className = "op-fleet-war-banner";
        const left = doc.createElement("span");
        left.textContent = "☠ STRAW HAT GRAND FLEET · WAR ROOM";
        const right = doc.createElement("span");
        right.className = "op-fleet-war-banner-badge";
        right.textContent = members > 0 ? `${members} CREW` : "LIVE";
        banner.append(left, right);
        pane.prepend(banner);
      } else {
        const badge = banner.querySelector(".op-fleet-war-banner-badge");
        if (badge) badge.textContent = members > 0 ? `${members} CREW` : "LIVE";
      }

      // Style Hex Graph container if inline
      const graphSvg = [...pane.querySelectorAll("svg")].find(
        (s) => s.querySelector("polygon") || s.getBoundingClientRect().width > 160
      );
      if (graphSvg?.parentElement) {
        graphSvg.parentElement.setAttribute("data-op-swarm-graph-wrap", "true");
      }

      // Re-skin "Hive" -> "Fleet Islands" and "Mentions" -> "Transmissions"
      for (const b of pane.querySelectorAll("button")) {
        if (b.children.length > 0) continue;
        const txt = (b.textContent || "").trim();
        if (reskinOn) {
          if (txt === "Hive") {
            b.dataset.opOrigText = "Hive";
            b.textContent = "Fleet Islands";
          } else if (txt === "Mentions") {
            b.dataset.opOrigText = "Mentions";
            b.textContent = "Transmissions";
          }
        } else if (b.dataset.opOrigText) {
          b.textContent = b.dataset.opOrigText;
          delete b.dataset.opOrigText;
        }
      }

      // Tag working / waiting / killed status badges
      for (const badge of pane.querySelectorAll("span, div")) {
        if (badge.children.length > 0) continue;
        const val = (badge.textContent || "").trim().toLowerCase();
        if (val === "working" || val === "waiting" || val === "killed") {
          badge.setAttribute("data-op-fleet-status", val);
        }
      }
    }

    return { found, members };
  }

  function tagSwarmGrandFleet() {
    const reskinOn = Boolean(settings.pirateReskin);
    let detectedMembers = 0;
    let hasOpenSwarmPane = false;

    // 1. Highlight the /swarm autocomplete row above the prompt box
    const swarmCmdRx = /\bswarm\b[\s\S]*(?:run a swarm|preview\s*&\s*quota|several agents working in parallel)/i;
    const rowSelector = 'button, [role="option"], [role="menuitem"], li, div';
    for (const el of document.querySelectorAll(rowSelector)) {
      if (el.closest(".settings-modal-container")) continue;
      if (el.classList.contains("op-swarm-crest")) continue;
      const t = (el.textContent || "").trim();
      if (t.length >= 5 && t.length <= 900 && swarmCmdRx.test(t)) {
        const hasBlockChildMatch = [...el.children].some(
          (ch) => ch.matches(rowSelector) && swarmCmdRx.test((ch.textContent || "").trim())
        );
        if (!hasBlockChildMatch) {
          const targetRow = el.closest('button, [role="option"], [role="menuitem"], li') || el;
          targetRow.setAttribute("data-op-swarm-cmd", "true");
          if (!targetRow.querySelector(".op-swarm-crest")) {
            const crest = plugin.ui.element("span", { class: "op-swarm-crest", text: "☠ GRAND FLEET" });
            targetRow.append(crest);
          }
        }
      }
    }

    // 2. Style the right-pane "Swarm" tab pill & re-skin to "☠ Grand Fleet" (supports both text nodes and spans!)
    for (const el of document.querySelectorAll('button, [role="tab"]')) {
      if (el.closest(".settings-modal-container")) continue;
      const t = (el.textContent || "").trim();
      if ((t === "Swarm" || t === "☠ Grand Fleet") && el.getBoundingClientRect().top < 110) {
        el.setAttribute("data-op-swarm-tab", "true");
        hasOpenSwarmPane = true;
        const leaf =
          [...el.querySelectorAll("span, div")].find(
            (s) => s.children.length === 0 && /^(Swarm|☠ Grand Fleet)$/.test((s.textContent || "").trim())
          ) || [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && /^(Swarm|☠ Grand Fleet)$/.test(n.textContent.trim()));
        if (leaf) {
          if (reskinOn && leaf.textContent.trim() === "Swarm") {
            el.dataset.opOrigTab = "Swarm";
            leaf.textContent = "☠ Grand Fleet";
          } else if (!reskinOn && el.dataset.opOrigTab) {
            leaf.textContent = el.dataset.opOrigTab;
            delete el.dataset.opOrigTab;
          }
        }
      }
    }

    // 3. Scan BOTH top document AND all same-origin sidecar <iframe>s for the Swarm War Room!
    const topRes = enhanceSwarmDocument(document, false, reskinOn);
    if (topRes.found) {
      hasOpenSwarmPane = true;
      detectedMembers = Math.max(detectedMembers, topRes.members);
    }

    let loggedFrameDiag = false;
    for (const frame of document.querySelectorAll("iframe")) {
      try {
        const fdoc = frame.contentDocument;
        if (!fdoc || !fdoc.body) continue;
        const fRes = enhanceSwarmDocument(fdoc, true, reskinOn);
        if (fRes.found) {
          hasOpenSwarmPane = true;
          detectedMembers = Math.max(detectedMembers, fRes.members);
        }
      } catch (err) {
        if (!loggedFrameDiag && !frame.dataset.opLogged) {
          frame.dataset.opLogged = "1";
          loggedFrameDiag = true;
          plugin.log.info(`Swarm iframe cross-origin: src=${frame.src || "(none)"} err=${err?.message || err}`);
        }
      }
    }

    // 4. Style in-chat "Open the Swarm UI" links and inline "swarm" command chips
    for (const el of document.querySelectorAll("button, a, span")) {
      if (el.closest(".settings-modal-container")) continue;
      const t = (el.textContent || "").trim();
      if ((t === "Open the Swarm UI" || t === "☠ Open Grand Fleet Deck") && el.children.length <= 2) {
        el.setAttribute("data-op-swarm-open", "true");
        if (reskinOn && t === "Open the Swarm UI") {
          const textNode = [...el.childNodes].find((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
          if (textNode) {
            el.dataset.opOrigOpen = "Open the Swarm UI";
            textNode.textContent = "☠ Open Grand Fleet Deck";
          }
        }
      } else if (t === "swarm" && el.children.length === 0 && el.closest('[role="article"], [data-testid="user-input-step"]')) {
        el.setAttribute("data-op-swarm-pill", "true");
      }
    }

    fleetCount = detectedMembers > 0 ? detectedMembers : hasOpenSwarmPane ? 1 : 0;
  }

  // --------------------------------------------------------------------------
  // 6. Optional One Piece Discord Rich Presence (via plugin.presence)
  // --------------------------------------------------------------------------
  const sessionStart = Date.now();
  let discordState = "off";
  let discordConnectedId = "";

  if (plugin.presence?.onStatusChanged) {
    plugin.presence.onStatusChanged((status) => {
      discordState = status?.state || "off";
      settingsSection?.refresh();
    });
  }

  async function syncDiscordPresence() {
    if (!plugin.presence) return;
    const enabled = Boolean(settings.discordEnabled);
    const appId = String(settings.discordAppId || "").trim();

    if (!enabled || !appId) {
      if (discordConnectedId) {
        discordConnectedId = "";
        discordState = "off";
        await plugin.presence.close().catch(() => {});
      }
      return;
    }

    if (discordConnectedId !== appId) {
      discordConnectedId = appId;
      const res = await plugin.presence.open(appId).catch(() => null);
      if (res?.state) discordState = res.state;
    }

    const bounty = getBounty();
    const rank = getRank(bounty).title;
    const details =
      fleetCount > 0
        ? `Commanding Grand Fleet (${fleetCount} Crew)`
        : isNavigating
          ? "Navigating the New World…"
          : "Sailing the Grand Line";
    const imageKey = String(settings.discordImageKey || "").trim();

    await plugin.presence
      .update({
        details,
        state: `${formatCompactBounty(bounty)} · ${rank}`,
        startTimestamp: sessionStart,
        ...(imageKey ? { largeImageKey: imageKey, largeImageText: "One Piece: Grand Line · Antigravity" } : {})
      })
      .catch(() => {});
  }

  // --------------------------------------------------------------------------
  // 7. Saga Palette & Visual Sync
  // --------------------------------------------------------------------------
  function applyVisualState() {
    const saga = settings.saga || "grand-line";
    document.documentElement.setAttribute("data-op-saga", saga);
    document.documentElement.setAttribute("data-op-map", settings.showMapBackdrop ? "on" : "off");
    ensureHud();
    ensurePet();
    applyPirateTerminology();
    syncDiscordPresence();
  }

  function setSaga(sagaId) {
    if (!SAGAS.some((s) => s.id === sagaId)) return;
    BetterGravity.plugins.setSetting("one-piece-grand-line", "saga", sagaId);
    document.documentElement.setAttribute("data-op-saga", sagaId);
    const chosen = SAGAS.find((s) => s.id === sagaId);
    if (chosen) {
      petCheer(`Set course for ${chosen.name}!`);
      plugin.ui.toast({
        title: `Log Pose Locked: ${chosen.name}`,
        body: chosen.desc,
        kind: "info",
        duration: 2800
      });
    }
    closeSagaPopover();
    settingsSection?.refresh();
  }

  function copyGrandFleetCommand() {
    navigator.clipboard?.writeText(GRAND_FLEET_SWARM_PROMPT).catch(() => {});
    petCheer("Grand Fleet /swarm command ready!");
    plugin.ui.toast({
      title: "Straw Hat Grand Fleet /swarm Copied!",
      body: "Paste into the prompt box, add your mission at the end, and press Enter to launch your themed crew!",
      kind: "success",
      duration: 5000
    });
  }

  // --------------------------------------------------------------------------
  // 8. DEAD OR ALIVE Wanted Poster Modal
  // --------------------------------------------------------------------------
  function openWantedPoster() {
    const bounty = getBounty();
    const rank = getRank(bounty);
    const stats = getStats();
    const pirateName = (settings.pirateName || "MONKEY D. IAN").toUpperCase();
    const epithet = (settings.epithet || "STRAW HAT ARCHITECT").toUpperCase();

    plugin.ui.modal({
      title: "Grand Line Bounty Dossier",
      description: "Your bounty climbs automatically as you code, complete replies, and claim targets.",
      width: 470,
      render: (body, close) => {
        const wrap = plugin.ui.element("div", { class: "op-poster-wrap" });

        const poster = plugin.ui.element("div", { class: "op-poster" }, [
          plugin.ui.element("div", { class: "op-poster-wanted", text: "WANTED" }),
          plugin.ui.element("div", { class: "op-poster-portrait" }, [
            plugin.ui.element("span", { class: "op-poster-portrait-stamp", text: rank.title })
          ]),
          plugin.ui.element("div", { class: "op-poster-dead-or-alive", text: "DEAD OR ALIVE" }),
          plugin.ui.element("div", { class: "op-poster-epithet", text: `"${epithet}"` }),
          plugin.ui.element("div", { class: "op-poster-name", text: pirateName }),
          plugin.ui.element("div", { class: "op-poster-bounty-row" }, [
            plugin.ui.element("span", { class: "op-poster-berry", text: "₿" }),
            plugin.ui.element("span", {
              class: "op-poster-amount",
              text: `${Math.round(bounty).toLocaleString("en-US")} -`
            })
          ]),
          plugin.ui.element("div", { class: "op-poster-footer" }, [
            plugin.ui.element("span", { text: "GRAND LINE EDITION" }),
            plugin.ui.element("span", { class: "op-poster-marine", text: "MARINE" })
          ])
        ]);

        const statsRow = plugin.ui.element("div", { class: "op-poster-stats" }, [
          plugin.ui.element("div", { class: "op-stat-card" }, [
            plugin.ui.element("div", { class: "op-stat-val", text: String(stats.prompts) }),
            plugin.ui.element("div", { class: "op-stat-lbl", text: "Commands Sent" })
          ]),
          plugin.ui.element("div", { class: "op-stat-card" }, [
            plugin.ui.element("div", { class: "op-stat-val", text: String(stats.voyages) }),
            plugin.ui.element("div", { class: "op-stat-lbl", text: "Completed Replies" })
          ]),
          plugin.ui.element("div", { class: "op-stat-card" }, [
            plugin.ui.element("div", { class: "op-stat-val", text: String(stats.targets.length) }),
            plugin.ui.element("div", { class: "op-stat-lbl", text: "Bounty Targets" })
          ])
        ]);

        const boostBtn = plugin.ui.element("button", {
          type: "button",
          class: plugin.ui.classes.button,
          text: "+₿ 50M Victory Bonus"
        });
        boostBtn.addEventListener("click", () => {
          addBounty(50_000_000, "Captain's Victory Bonus");
          close();
          openWantedPoster();
        });

        const fleetBtn = plugin.ui.element("button", {
          type: "button",
          class: plugin.ui.classes.button,
          text: "Copy /swarm Grand Fleet"
        });
        fleetBtn.addEventListener("click", copyGrandFleetCommand);

        const ringBtn = plugin.ui.element("button", {
          type: "button",
          class: plugin.ui.classes.button,
          text: "Ring Den Den Mushi"
        });
        ringBtn.addEventListener("click", () => playDenDenMushi(true));

        const actions = plugin.ui.element("div", { class: "op-poster-actions" }, [boostBtn, fleetBtn, ringBtn]);
        wrap.append(poster, statsRow, actions);
        body.append(wrap);
      }
    });
  }

  // --------------------------------------------------------------------------
  // 9. Saga / Crew Switcher Popover
  // --------------------------------------------------------------------------
  let sagaPopoverEl = null;

  function closeSagaPopover() {
    if (sagaPopoverEl) {
      sagaPopoverEl.remove();
      sagaPopoverEl = null;
    }
  }

  function openSagaPopover(anchor) {
    if (sagaPopoverEl) {
      closeSagaPopover();
      return;
    }

    const activeSaga = settings.saga || "grand-line";
    const pop = plugin.ui.element("div", { class: "op-saga-popover" });
    const header = plugin.ui.element("div", { class: "op-saga-header" }, [
      plugin.ui.element("span", { class: "op-saga-title", text: "☠ Log Pose · Choose Saga" })
    ]);

    const list = plugin.ui.element("div", { class: "op-saga-list" });
    for (const saga of SAGAS) {
      const btn = plugin.ui.element("button", {
        type: "button",
        class: `op-saga-item${saga.id === activeSaga ? " is-active" : ""}`
      });
      const swatch = plugin.ui.element("span", { class: "op-saga-swatch" });
      swatch.style.background = saga.swatch;
      const info = plugin.ui.element("span", { class: "op-saga-info" }, [
        plugin.ui.element("span", { class: "op-saga-name", text: saga.name }),
        plugin.ui.element("span", { class: "op-saga-desc", text: saga.desc })
      ]);
      btn.append(swatch, info);
      btn.addEventListener("click", () => setSaga(saga.id));
      list.append(btn);
    }

    const fleetAction = plugin.ui.element("button", {
      type: "button",
      class: plugin.ui.classes.button,
      style: "width: 100%; margin-top: 10px;",
      text: "☠ Copy /swarm Grand Fleet Prompt"
    });
    fleetAction.addEventListener("click", () => {
      copyGrandFleetCommand();
      closeSagaPopover();
    });

    pop.append(header, list, fleetAction);
    document.body.appendChild(pop);

    const rect = anchor?.getBoundingClientRect?.();
    if (rect && rect.width > 0) {
      const top = rect.bottom + 8 + 370 > window.innerHeight ? Math.max(12, rect.top - 370) : rect.bottom + 8;
      const left = Math.min(window.innerWidth - 314, Math.max(12, rect.right - 298));
      pop.style.top = `${top}px`;
      pop.style.left = `${left}px`;
    } else {
      pop.style.top = "52px";
      pop.style.right = "16px";
    }
    sagaPopoverEl = pop;
  }

  const onOutsideClick = (e) => {
    if (!sagaPopoverEl) return;
    if (sagaPopoverEl.contains(e.target)) return;
    if (e.target?.closest?.('[data-bettergravity-button="Log Pose"], .op-hud-saga-btn')) return;
    closeSagaPopover();
  };
  document.addEventListener("click", onOutsideClick, true);

  // --------------------------------------------------------------------------
  // 10. Floating Log Pose & Bounty HUD
  // --------------------------------------------------------------------------
  let hudEl = null;
  let hudBountyEl = null;
  let hudStatusEl = null;
  let isNavigating = false;

  function ensureHud() {
    if (!document.body) return;
    if (!settings.showHud) {
      document.querySelectorAll(".op-hud").forEach((el) => el.remove());
      hudEl = null;
      return;
    }
    if (hudEl && document.body.contains(hudEl)) return;
    document.querySelectorAll(".op-hud").forEach((el) => el.remove());

    const dome = plugin.ui.element("div", { class: "op-logpose-dome" }, [
      plugin.ui.element("div", { class: "op-logpose-needle" })
    ]);
    hudBountyEl = plugin.ui.element("div", { class: "op-hud-bounty", text: formatCompactBounty(getBounty()) });
    hudStatusEl = plugin.ui.element("div", { class: "op-hud-status", text: "Sailing Calm Belt" });
    const meta = plugin.ui.element("div", { class: "op-hud-meta" }, [hudBountyEl, hudStatusEl]);

    const sagaToggle = plugin.ui.element("button", {
      type: "button",
      class: "op-hud-saga-btn",
      title: "Switch One Piece Saga Palette & Grand Fleet",
      text: "✦"
    });
    sagaToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      openSagaPopover(sagaToggle);
    });

    hudEl = plugin.ui.element("div", { class: "op-hud", title: "Click to open your Wanted Poster" }, [
      dome,
      meta,
      sagaToggle
    ]);
    hudEl.addEventListener("click", () => openWantedPoster());
    document.body.appendChild(hudEl);
  }

  function syncHud() {
    ensureHud();
    if (!hudEl) return;
    hudEl.classList.toggle("is-navigating", isNavigating);
    hudEl.classList.toggle("is-fleet", fleetCount > 0);
    if (hudBountyEl) hudBountyEl.textContent = formatCompactBounty(getBounty());
    if (hudStatusEl) {
      hudStatusEl.textContent =
        fleetCount > 0
          ? `☠ Grand Fleet (${fleetCount} Crew)`
          : isNavigating
            ? "Navigating Grand Line…"
            : getRank(getBounty()).title;
    }
  }

  // --------------------------------------------------------------------------
  // 11. Native Buttons, Context Menu & Settings → BetterGravity → One Piece
  // --------------------------------------------------------------------------
  const titleBarBtn = plugin.ui.button({
    area: "titleBar",
    label: "Log Pose",
    icon: COMPASS_ICON,
    tooltip: "One Piece Log Pose — Switch Saga Palette & Grand Fleet",
    onClick: () => openSagaPopover(titleBarBtn.element)
  });

  const sidebarBtn = plugin.ui.button({
    area: "sidebar",
    label: `Wanted · ${formatCompactBounty(getBounty())}`,
    icon: SKULL_STAR_ICON,
    tooltip: "Open your DEAD OR ALIVE Wanted Poster & Bounty stats",
    onClick: () => openWantedPoster()
  });

  function syncSidebarButton() {
    sidebarBtn.setLabel(`Wanted · ${formatCompactBounty(getBounty())}`);
  }

  plugin.ui.contextMenu((menu) => {
    if (!menu.has("conversation-rename-menu-item")) return undefined;
    const row = menu.trigger?.closest?.("[data-cascade-id], [data-testid='conversation-row-sidebar']");
    const id = row?.dataset?.cascadeId || row?.textContent?.trim()?.slice(0, 48);
    if (!id) return undefined;

    const stats = getStats();
    const isTarget = stats.targets.includes(id);
    return [
      {
        label: isTarget ? "Clear Bounty Target" : "Claim as Bounty Target (+₿25M)",
        icon: SKULL_STAR_ICON,
        onSelect: () => {
          const current = getStats().targets;
          if (isTarget) {
            plugin.storage.set("targets", current.filter((x) => x !== id));
            if (row) row.removeAttribute("data-op-bounty-target");
            plugin.ui.toast({ title: "Bounty Target Cleared", kind: "info", duration: 2200 });
          } else {
            plugin.storage.set("targets", [...current, id]);
            if (row) row.setAttribute("data-op-bounty-target", "true");
            addBounty(25_000_000, "Claimed Bounty Target");
            plugin.ui.toast({
              title: "Bounty Target Claimed! +₿25,000,000",
              body: "Marked in crimson-gold on your ship's logbook.",
              kind: "success",
              duration: 3200
            });
          }
        }
      }
    ];
  });

  plugin.dom.observe('[data-testid="conversation-row-sidebar"]', (row) => {
    const id = row.dataset?.cascadeId || row.textContent?.trim()?.slice(0, 48);
    if (id && getStats().targets.includes(id)) {
      row.setAttribute("data-op-bounty-target", "true");
    }
  });

  const settingsSection = plugin.ui.settingsSection({
    label: "One Piece",
    render: (container) => {
      const bounty = getBounty();
      const rank = getRank(bounty);
      const activeSaga = settings.saga || "grand-line";

      const openBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Open Wanted Poster"
      });
      openBtn.addEventListener("click", openWantedPoster);

      const fleetBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Copy /swarm Grand Fleet Prompt"
      });
      fleetBtn.addEventListener("click", copyGrandFleetCommand);

      const testRingBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Test Den Den Mushi"
      });
      testRingBtn.addEventListener("click", () => playDenDenMushi(true));

      const resetBtn = plugin.ui.element("button", {
        type: "button",
        class: plugin.ui.classes.button,
        text: "Reset Bounty to ₿30M"
      });
      resetBtn.addEventListener("click", () => {
        plugin.storage.set("bounty", 30_000_000);
        syncHud();
        syncSidebarButton();
        syncDiscordPresence();
        settingsSection.refresh();
        plugin.ui.toast({ title: "Bounty Reset to ₿ 30,000,000", kind: "info", duration: 2500 });
      });

      const sagaGrid = plugin.ui.element("div", { class: "op-settings-grid" });
      for (const saga of SAGAS) {
        const card = plugin.ui.element("button", {
          type: "button",
          class: `op-saga-item${saga.id === activeSaga ? " is-active" : ""}`
        });
        const swatch = plugin.ui.element("span", { class: "op-saga-swatch" });
        swatch.style.background = saga.swatch;
        card.append(
          swatch,
          plugin.ui.element("span", { class: "op-saga-info" }, [
            plugin.ui.element("span", { class: "op-saga-name", text: saga.name }),
            plugin.ui.element("span", { class: "op-saga-desc", text: saga.desc })
          ])
        );
        card.addEventListener("click", () => setSaga(saga.id));
        sagaGrid.append(card);
      }

      const rosterGrid = plugin.ui.element("div", { class: "op-fleet-roster" });
      for (const member of GRAND_FLEET_CREW) {
        const dot = plugin.ui.element("span", { class: "op-crew-dot" });
        dot.style.background = member.color;
        rosterGrid.append(
          plugin.ui.element("div", { class: "op-crew-chip" }, [
            dot,
            plugin.ui.element("span", { text: `@${member.name} — ${member.role}` })
          ])
        );
      }

      const fleetCard = plugin.ui.element("div", { class: "op-fleet-card" }, [
        plugin.ui.element("div", {
          style: "font-family: var(--op-font-pirata); font-size: 16px; color: var(--op-primary);",
          text: "☠ Straw Hat Grand Fleet (/swarm Preset)"
        }),
        plugin.ui.element("div", {
          class: plugin.ui.classes.subtitle,
          text: "Launch a themed /swarm with One Piece crew roles, Grand Fleet styling, and live Log Pose tracking:"
        }),
        rosterGrid
      ]);

      const page = plugin.ui.element("div", { class: "p-6 flex flex-col gap-5 max-w-2xl mx-auto" }, [
        plugin.ui.element("div", {}, [
          plugin.ui.element("h2", { class: plugin.ui.classes.title, text: "One Piece: Grand Line Edition v2.0" }),
          plugin.ui.element("p", {
            class: plugin.ui.classes.subtitle,
            text: `${formatBounty(bounty)} · ${rank.title} · Discord Presence: ${discordState}. Fine-tune Pirate Name, Pixel Companion, Pirate UI Re-skin & Discord App ID under BetterGravity → Plugins → One Piece.`
          })
        ]),
        plugin.ui.element("div", { class: "flex items-center gap-2 flex-wrap" }, [openBtn, fleetBtn, testRingBtn, resetBtn]),
        fleetCard,
        plugin.ui.element("div", {}, [
          plugin.ui.element("h3", { class: plugin.ui.classes.groupHeading, text: "Log Pose — Switch Saga Palette" }),
          sagaGrid
        ])
      ]);

      container.replaceChildren(page);
    }
  });

  // --------------------------------------------------------------------------
  // 12. Prompt Send Haki Burst + Streaming / Fleet Detector Loop
  // --------------------------------------------------------------------------
  function triggerSendEffects() {
    lastActivityAt = Date.now();
    const prompts = (Number(plugin.storage.get("prompts", 0)) || 0) + 1;
    plugin.storage.set("prompts", prompts);
    addBounty(5_000_000, "Command Sent");
    playHakiPulse();

    if (settings.hakiBurst) {
      const box = document.querySelector('[data-testid="agent-input-box"]');
      if (box) {
        box.classList.remove("op-haki-burst");
        void box.offsetWidth;
        box.classList.add("op-haki-burst");
        window.setTimeout(() => box.classList.remove("op-haki-burst"), 660);
      }
    }
  }

  const onPointerDown = (e) => {
    lastActivityAt = Date.now();
    if (e.target?.closest?.('[data-testid="send-button"]')) {
      triggerSendEffects();
    }
  };
  const onKeyDown = (e) => {
    lastActivityAt = Date.now();
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing) {
      if (e.target?.closest?.('[data-testid="agent-input-box"]')) {
        triggerSendEffects();
      }
    } else if (e.target?.closest?.('[data-testid="agent-input-box"]')) {
      // Tag slash-command autocomplete popups almost instantly as you type /swa
      window.setTimeout(tagSwarmGrandFleet, 60);
    }
  };
  document.addEventListener("pointerdown", onPointerDown, true);
  document.addEventListener("keydown", onKeyDown, true);

  let wasStreaming = false;
  let lastFleetCount = 0;
  let lastDiscordKey = "";

  const pollTimer = window.setInterval(() => {
    const streamingNow = Boolean(
      document.querySelector(
        '[data-testid="stop-button"], button[aria-label*="Stop" i], button[aria-label*="Cancel" i]'
      )
    );
    if (streamingNow !== wasStreaming) {
      wasStreaming = streamingNow;
      isNavigating = streamingNow;
      lastActivityAt = Date.now();
      syncHud();
      syncDiscordPresence();
      if (!streamingNow) {
        const voyages = (Number(plugin.storage.get("voyages", 0)) || 0) + 1;
        plugin.storage.set("voyages", voyages);
        addBounty(15_000_000, "Island Reached");
        playDenDenMushi();
        petCheer("Shishishi! Island reached!");
      }
    }

    applyPirateTerminology();
    tagSwarmGrandFleet();

    if (fleetCount !== lastFleetCount) {
      lastFleetCount = fleetCount;
      syncHud();
      syncDiscordPresence();
      if (fleetCount > 0) petCheer(`Grand Fleet active! (${fleetCount} crew)`);
    }

    // Keep live settings synced
    const desiredSaga = settings.saga || "grand-line";
    if (document.documentElement.getAttribute("data-op-saga") !== desiredSaga) {
      document.documentElement.setAttribute("data-op-saga", desiredSaga);
    }
    const desiredMap = settings.showMapBackdrop ? "on" : "off";
    if (document.documentElement.getAttribute("data-op-map") !== desiredMap) {
      document.documentElement.setAttribute("data-op-map", desiredMap);
    }
    ensureHud();
    ensurePet();

    const discordKey = `${Boolean(settings.discordEnabled)}:${settings.discordAppId || ""}:${settings.discordImageKey || ""}`;
    if (discordKey !== lastDiscordKey) {
      lastDiscordKey = discordKey;
      syncDiscordPresence();
    }
  }, 900);

  // Initial activation (wait for document.body if booted before DOM ready!)
  const startAll = () => {
    applyVisualState();
    tagSwarmGrandFleet();
    syncHud();
    syncSidebarButton();
  };
  if (document.body) startAll();
  else document.addEventListener("DOMContentLoaded", startAll, { once: true });
  plugin.log.info("One Piece: Grand Line Edition v2.6 set sail!");

  // Full cleanup on disable / hot-reload
  plugin.onDispose(() => {
    window.clearInterval(pollTimer);
    if (petRafId) cancelAnimationFrame(petRafId);
    if (petBubbleTimer) window.clearTimeout(petBubbleTimer);
    if (petCheerTimer) window.clearTimeout(petCheerTimer);
    document.removeEventListener("click", onOutsideClick, true);
    document.removeEventListener("pointerdown", onPointerDown, true);
    document.removeEventListener("keydown", onKeyDown, true);
    closeSagaPopover();
    document.querySelectorAll(".op-fleet-war-banner, .op-swarm-crest").forEach((el) => el.remove());
    if (hudEl) {
      hudEl.remove();
      hudEl = null;
    }
    if (petStage) {
      petStage.remove();
      petStage = null;
    }
    // Restore original labels cleanly on disable
    for (const node of document.querySelectorAll("[data-op-orig-text]")) {
      node.textContent = node.dataset.opOrigText;
      delete node.dataset.opOrigText;
    }
    for (const attr of ["data-op-swarm-cmd", "data-op-swarm-tab", "data-op-swarm-pane", "data-op-swarm-subtabs", "data-op-swarm-graph-wrap", "data-op-swarm-open", "data-op-swarm-pill", "data-op-fleet-status"]) {
      document.querySelectorAll(`[${attr}]`).forEach((el) => el.removeAttribute(attr));
    }
    document.documentElement.removeAttribute("data-op-saga");
    document.documentElement.removeAttribute("data-op-map");
    if (audioCtx) {
      audioCtx.close().catch(() => {});
      audioCtx = null;
    }
  });
})();
