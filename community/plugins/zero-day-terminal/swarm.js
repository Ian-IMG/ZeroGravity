// ============================================================================
// Zero-Day Terminal — Swarm Sidecar Sprite Engine & Matrix Board Script
// Executed inside `plugin://...swarm...` iframes by BetterGravity's SwarmBridge.
// Receives `swarm` context: { pluginId, settings, storage, enabledThemes,
//   isThemeEnabled, onUpdate, onDispose }.
// ============================================================================
(function (ctx) {
  "use strict";

  var OPERATIVE_ORDER = [
    "daemon",
    "cipher",
    "proxy",
    "kernel",
    "ghost",
    "packet",
    "exploit",
    "scanner",
    "firewall",
    "tracer",
    "payload",
    "botnet"
  ];

  var OPERATIVE_SPECS = {
    root:     { hood: "#091409", coat: "#0d1f0d", visor: "#00ff41", accent: "#b8ffcc", trim: "#16a34a", special: "root" },
    daemon:   { hood: "#0c1210", coat: "#111c16", visor: "#39ff14", accent: "#ff2a55", trim: "#15803d", special: "daemon" },
    cipher:   { hood: "#071316", coat: "#0a1d22", visor: "#22d3ee", accent: "#00ff41", trim: "#0e7490", special: "cipher" },
    proxy:    { hood: "#0a1412", coat: "#10211d", visor: "#10b981", accent: "#2dd4bf", trim: "#047857", special: "proxy" },
    kernel:   { hood: "#0c150e", coat: "#142618", visor: "#4ade80", accent: "#a3e635", trim: "#166534", special: "kernel" },
    ghost:    { hood: "#112419", coat: "#183324", visor: "#d4ffe0", accent: "#6ee7b7", trim: "#22c55e", special: "ghost" },
    packet:   { hood: "#091512", coat: "#0e221d", visor: "#34d399", accent: "#38bdf8", trim: "#059669", special: "packet" },
    exploit:  { hood: "#091108", coat: "#11200f", visor: "#76ff03", accent: "#39ff14", trim: "#3f6212", special: "exploit" },
    scanner:  { hood: "#0b1414", coat: "#122222", visor: "#00ff41", accent: "#ef4444", trim: "#14532d", special: "scanner" },
    firewall: { hood: "#0d1710", coat: "#172b1d", visor: "#2ea043", accent: "#4ade80", trim: "#16a34a", special: "firewall" },
    tracer:   { hood: "#08120c", coat: "#0e1f14", visor: "#00ff41", accent: "#bef264", trim: "#15803d", special: "tracer" },
    payload:  { hood: "#0b130a", coat: "#162414", visor: "#a3e635", accent: "#39ff14", trim: "#4d7c0f", special: "payload" },
    botnet:   { hood: "#081414", coat: "#0d2224", visor: "#00e5ff", accent: "#00ff41", trim: "#0891b2", special: "botnet" },
    "node-bot": { hood: "#0c1410", coat: "#13221a", visor: "#00ff41", accent: "#22d3ee", trim: "#15803d", special: "node-bot" }
  };

  var FALLBACK_TINTS = [
    "#00ff41",
    "#10b981",
    "#39ff14",
    "#00e5ff",
    "#2dd4bf",
    "#4ade80",
    "#84cc16",
    "#22d3ee"
  ];

  var operativeMap = {};
  var operativeUsed = {};
  var spriteImgCache = {};
  var currentCtx = ctx;

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function resolveOperative(rawName) {
    var key = String(rawName || "node-bot").trim().toLowerCase();
    // Coordinator / Lead / Root / SysOp always gets the dedicated `root` operative
    if (
      !key ||
      key === "coordinator" ||
      key === "lead" ||
      key === "root" ||
      key.indexOf("root") !== -1 ||
      key.indexOf("sysop") !== -1
    ) {
      return { id: "root", spec: OPERATIVE_SPECS.root, tint: null };
    }
    if (operativeMap[key]) return operativeMap[key];

    // 1. Direct archetype name match (e.g. "daemon", "cipher-1", "exploit-ops")
    for (var i = 0; i < OPERATIVE_ORDER.length; i++) {
      var oid = OPERATIVE_ORDER[i];
      if (key === oid || key.indexOf(oid) !== -1) {
        operativeUsed[oid] = true;
        operativeMap[key] = { id: oid, spec: OPERATIVE_SPECS[oid], tint: null };
        return operativeMap[key];
      }
    }

    // 2. Deterministic assignment of next unused archetype for generic worker names
    for (var j = 0; j < OPERATIVE_ORDER.length; j++) {
      var nextId = OPERATIVE_ORDER[j];
      if (!operativeUsed[nextId]) {
        operativeUsed[nextId] = true;
        operativeMap[key] = { id: nextId, spec: OPERATIVE_SPECS[nextId], tint: null };
        return operativeMap[key];
      }
    }

    // 3. Deterministic `node-bot` overflow fallback once all 12 unique archetypes are assigned
    var tint = FALLBACK_TINTS[hashStr(key) % FALLBACK_TINTS.length];
    operativeMap[key] = {
      id: "node-bot",
      spec: Object.assign({}, OPERATIVE_SPECS["node-bot"], { visor: tint, accent: tint }),
      tint: tint
    };
    return operativeMap[key];
  }

  function drawOperativeSprite(cv, name, state, frame) {
    if (cv.width !== 22) cv.width = 22;
    if (cv.height !== 18) cv.height = 18;
    var c = cv.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 22, 18);

    var info = resolveOperative(name);
    var sp = info.spec;
    var st = String(state || "working").toLowerCase();
    var isKilled = st === "killed" || st === "error";
    var isStandby = st === "waiting" || st === "stopped" || st === "sleeping" || st === "idle";
    var isWorking = st === "working" || st === "running" || st === "active";
    var bob = frame === 1 && isWorking ? -1 : 0;
    var visorColor = isKilled ? "#ff2a55" : isStandby ? "#1f6e3a" : sp.visor;
    var accentColor = isKilled ? "#ff2a55" : isStandby ? "#255e3c" : sp.accent;

    function P(x, y, col) {
      var yy = y + bob;
      if (x < 0 || x >= 22 || yy < 0 || yy >= 18) return;
      c.fillStyle = col;
      c.fillRect(x, yy, 1, 1);
    }
    function R(x, y, w, h, col) {
      for (var dx = 0; dx < w; dx++) {
        for (var dy = 0; dy < h; dy++) P(x + dx, y + dy, col);
      }
    }

    // Terminal floor shadow
    c.fillStyle = "rgba(0, 0, 0, 0.45)";
    c.fillRect(6, 17, 10, 1);

    if (sp.special === "node-bot") {
      // Compact CRT Drone / Bot silhouette for overflow workers
      P(10, 1, accentColor);
      P(11, 2, sp.trim);
      R(6, 3, 10, 7, sp.hood);
      R(7, 4, 8, 5, "#030a05");
      // Glowing tinted CRT screen face
      R(8, 5, 6, 1, visorColor);
      if (isKilled) {
        P(9, 6, "#ff2a55"); P(12, 6, "#ff2a55");
        P(10, 7, "#ff2a55"); P(11, 7, "#ff2a55");
      } else {
        P(9, 6, visorColor); P(12, 6, visorColor);
        R(9, 7, 4, 1, frame === 1 && isWorking ? accentColor : sp.trim);
      }
      // Chassis & treads
      R(7, 10, 8, 4, sp.coat);
      R(9, 11, 4, 2, visorColor);
      P(5, isWorking && frame === 1 ? 10 : 11, sp.trim);
      P(16, isWorking && frame === 1 ? 10 : 11, sp.trim);
      R(7, 14, 3, 2, "#07120a");
      R(12, 14, 3, 2, "#07120a");
      P(8, 16, sp.trim);
      P(13, 16, sp.trim);
    } else {
      // Hooded / armored hacker head base
      R(7, 3, 8, 2, sp.hood);
      R(6, 5, 10, 5, sp.hood);
      // Dark shadowed face interior inside hood
      R(8, 5, 6, 4, "#030804");

      // Archetype-specific headgear, silhouettes & hardware
      if (sp.special === "root") {
        // Dedicated SysOp Coordinator: pointed hood peak + matrix aura + glowing crown pixels
        R(8, 2, 6, 1, sp.hood);
        R(9, 1, 4, 1, sp.trim);
        P(10, 1, visorColor); P(11, 1, visorColor);
        // Glowing visor band
        R(8, 6, 6, 2, visorColor);
        R(9, 6, 4, 1, accentColor);
        // Terminal aura nodes around hood
        if (!isKilled) {
          if (frame === 0) {
            P(3, 4, visorColor); P(18, 4, visorColor);
            P(4, 10, accentColor); P(17, 10, accentColor);
          } else {
            P(4, 2, accentColor); P(17, 2, accentColor);
            P(3, 8, visorColor); P(18, 8, visorColor);
          }
        }
      } else if (sp.special === "daemon") {
        // Twin cyber daemon horns
        P(6, 2, accentColor); P(7, 2, sp.trim); P(5, 1, accentColor);
        P(15, 2, accentColor); P(14, 2, sp.trim); P(16, 1, accentColor);
        P(9, 6, visorColor); P(10, 6, visorColor);
        P(12, 6, visorColor); P(13, 6, visorColor);
      } else if (sp.special === "cipher") {
        // Hexagonal hood trim + glowing crypto key visor + data scarf
        R(7, 2, 8, 1, sp.trim);
        R(8, 6, 6, 1, visorColor);
        P(10, 7, accentColor); P(11, 7, accentColor);
        R(7, 9, 8, 1, accentColor);
        P(15, 10, accentColor); P(16, 11, visorColor);
      } else if (sp.special === "proxy") {
        // Dual-tone mirrored phantom mask
        R(8, 5, 3, 4, visorColor);
        R(11, 5, 3, 4, accentColor);
        P(9, 6, "#030804"); P(12, 6, "#030804");
      } else if (sp.special === "kernel") {
        // Ring-0 armored helmet with flat brow & core chest
        R(6, 2, 10, 2, sp.trim);
        R(8, 6, 6, 2, visorColor);
        R(9, 7, 4, 1, "#030804");
      } else if (sp.special === "ghost") {
        // Spectral shroud with floating digital wisp tail
        R(7, 2, 8, 1, sp.hood);
        P(9, 6, visorColor); P(12, 6, visorColor);
        P(8, 8, accentColor); P(13, 8, accentColor);
      } else if (sp.special === "packet") {
        // Comm headset + pulsing transmission antenna
        R(5, 5, 1, 3, sp.trim);
        R(16, 5, 1, 3, sp.trim);
        R(16, 2, 1, 3, sp.trim);
        P(16, 1, frame === 1 && isWorking ? "#ffffff" : accentColor);
        R(8, 6, 6, 1, visorColor);
      } else if (sp.special === "exploit") {
        // Sharp cyber-shades + spiked collar + glowing blade chevron
        R(7, 5, 8, 2, visorColor);
        P(10, 5, "#030804"); P(11, 5, "#030804");
        P(6, 9, accentColor); P(15, 9, accentColor);
        R(17, 7, 1, 6, accentColor);
        P(17, 6, "#ffffff");
      } else if (sp.special === "scanner") {
        // Wide sweeping cyclops laser visor (shifts between frame 0 and frame 1)
        R(7, 6, 8, 2, "#06180a");
        var scanX = isWorking && frame === 1 ? 11 : 8;
        R(scanX, 6, 3, 2, visorColor);
        P(scanX + 1, 6, accentColor);
        // Radar backpack dish
        R(4, 8, 2, 4, sp.trim);
        P(4, 7, accentColor);
      } else if (sp.special === "firewall") {
        // Heavy bastion pauldrons + glowing forward shield
        R(5, 9, 2, 4, sp.trim);
        R(15, 9, 2, 4, sp.trim);
        R(8, 6, 6, 1, visorColor);
        R(18, 6, 1, 7, visorColor);
        R(19, 7, 1, 5, accentColor);
      } else if (sp.special === "tracer") {
        // Night-vision triple-lens goggles
        R(7, 5, 8, 3, "#0a1c10");
        P(8, 6, visorColor);
        P(10, 5, accentColor); P(11, 5, accentColor);
        P(13, 6, visorColor);
      } else if (sp.special === "payload") {
        // Bio-cyber respirator mask + radioactive canister pack
        R(8, 5, 6, 2, visorColor);
        R(9, 7, 4, 2, sp.trim);
        P(8, 8, accentColor); P(13, 8, accentColor);
        R(16, 9, 2, 4, accentColor);
      } else if (sp.special === "botnet") {
        // Hive antenna crown + twin orbiting micro-drones
        P(8, 2, sp.trim); P(11, 1, visorColor); P(13, 2, sp.trim);
        R(8, 6, 6, 1, visorColor);
        var dy = frame === 1 && isWorking ? 0 : 1;
        R(2, 4 + dy, 2, 2, accentColor);
        R(18, 5 - dy, 2, 2, visorColor);
      }

      // Torso / tactical trenchcoat
      R(7, 10, 8, 4, sp.coat);
      if (sp.special === "root") {
        R(10, 10, 2, 4, sp.trim);
        P(10, 11, visorColor); P(11, 12, visorColor);
      } else if (sp.special === "kernel") {
        R(9, 11, 4, 2, visorColor);
        P(10, 11, "#030804");
      } else if (sp.special === "packet") {
        P(8, 10, accentColor); P(10, 11, visorColor); P(12, 12, accentColor); P(14, 13, visorColor);
      } else {
        R(9, 11, 4, 1, sp.trim);
        P(10, 11, visorColor);
      }

      // Arms (typing/operating motion when working)
      var armY = isWorking && frame === 1 ? 9 : 10;
      R(6, armY, 1, 3, sp.coat);
      R(15, armY, 1, 3, sp.coat);
      P(6, armY + 2, sp.trim);
      P(15, armY + 2, sp.trim);

      // Legs / spectral tail
      if (sp.special === "ghost") {
        R(7, 14, 2, 2, sp.coat);
        R(10, 14, 2, 1, sp.trim);
        R(13, 14, 2, 2, sp.coat);
        P(8, 16, frame === 1 ? accentColor : sp.trim);
        P(13, 16, frame === 0 ? accentColor : sp.trim);
      } else {
        R(8, 14, 2, 2, "#071009");
        R(12, 14, 2, 2, "#071009");
        R(8, 16, 2, 1, sp.trim);
        R(12, 16, 2, 1, sp.trim);
      }
    }

    // Active working matrix sparks
    if (isWorking) {
      if (frame === 0) {
        P(2, 2, visorColor);
        P(19, 11, accentColor);
      } else {
        P(3, 1, accentColor);
        P(20, 9, visorColor);
      }
    }

    // Standby dim cue (waiting / stopped)
    if (isStandby) {
      c.fillStyle = "rgba(2, 10, 6, 0.36)";
      c.fillRect(0, 0, 22, 18);
      // Dim standby terminal cursor indicator
      c.fillStyle = "#22d3ee";
      c.fillRect(16, 2, 3, 1);
      c.fillRect(17, 4, 2, 1);
    }

    // Killed redline termination overlay
    if (isKilled) {
      c.fillStyle = "rgba(26, 4, 10, 0.52)";
      c.fillRect(0, 0, 22, 18);
      c.fillStyle = "#ff2a55";
      c.fillRect(4, 7, 14, 1);
      c.fillRect(9, 6, 1, 1);
      c.fillRect(12, 6, 1, 1);
    }
  }

  function getOperativeDataUrl(name, state) {
    var st = state || "working";
    var info = resolveOperative(name);
    var ck = info.id + ":" + (info.tint || "") + ":" + st;
    if (!spriteImgCache[ck]) {
      var off = document.createElement("canvas");
      drawOperativeSprite(off, name, st, 0);
      spriteImgCache[ck] = off.toDataURL();
    }
    return spriteImgCache[ck];
  }

  function paintAllOperatives() {
    var wraps = document.querySelectorAll(".beewrap");
    for (var i = 0; i < wraps.length; i++) {
      var w = wraps[i];
      var beeName = w.getAttribute("data-bee") || "node-bot";
      var beeState = w.getAttribute("data-state") || "working";
      var info = resolveOperative(beeName);
      var canvases = w.querySelectorAll("canvas");
      if (canvases.length >= 2) {
        drawOperativeSprite(canvases[0], beeName, beeState, 0);
        drawOperativeSprite(canvases[1], beeName, beeState, 1);
      } else if (canvases.length === 1) {
        drawOperativeSprite(canvases[0], beeName, beeState, 0);
      }
      w.setAttribute("data-zd-operative", info.id);
      if (info.tint) {
        w.setAttribute("data-zd-tint", info.tint);
      } else {
        w.removeAttribute("data-zd-tint");
      }
    }

    var msgs = document.querySelectorAll(".msg-av.bee");
    for (var j = 0; j < msgs.length; j++) {
      var av = msgs[j];
      var img = av.querySelector("img");
      if (!img) continue;
      var row = av.closest("[data-agent], .msg, .msg-row, li, div");
      var who =
        av.getAttribute("data-zd-name") ||
        (row && row.getAttribute && row.getAttribute("data-agent")) ||
        (row && row.querySelector && row.querySelector(".msg-from, .agent-name, strong")?.textContent) ||
        "node-bot";
      var url = getOperativeDataUrl(String(who).replace(/^@/, ""), "working");
      if (img.src !== url) img.src = url;
    }
  }

  var origHooks = null;
  function hookSwarmHive() {
    var sh = window.SwarmHive;
    if (!sh || origHooks) return;
    origHooks = {
      beeSrc: sh.beeSrc,
      avatarHtml: sh.avatarHtml,
      map: sh.map,
      update: sh.update
    };

    if (typeof sh.beeSrc === "function") {
      sh.beeSrc = function (name) {
        return getOperativeDataUrl(name, "working");
      };
    }
    if (typeof sh.avatarHtml === "function") {
      sh.avatarHtml = function (name) {
        var safeName = String(name || "node-bot").replace(/"/g, "&quot;");
        var src = getOperativeDataUrl(name, "working");
        return (
          '<span class="msg-av bee" data-zd-name="' +
          safeName +
          '" aria-hidden="true"><img src="' +
          src +
          '" alt="" width="22" height="18" style="image-rendering:pixelated"></span>'
        );
      };
    }
    if (typeof sh.map === "function") {
      sh.map = function () {
        var res = origHooks.map.apply(sh, arguments);
        try {
          decorate();
        } catch (e) {}
        return res;
      };
    }
    if (typeof sh.update === "function") {
      sh.update = function () {
        var res = origHooks.update.apply(sh, arguments);
        try {
          decorate();
        } catch (e) {}
        return res;
      };
    }
  }

  function findLabelNode(btn) {
    var textNode = Array.prototype.slice.call(btn.childNodes).find(function (n) {
      return n.nodeType === 3 && n.textContent.trim();
    });
    if (textNode) return textNode;
    return Array.prototype.slice.call(btn.querySelectorAll("span")).find(function (sp) {
      return sp.children.length === 0 && sp.textContent.trim();
    });
  }

  function restoreReskinnedLabels() {
    var tagged = document.querySelectorAll("[data-zd-orig]");
    for (var i = 0; i < tagged.length; i++) {
      var el = tagged[i];
      var orig = el.getAttribute("data-zd-orig");
      if (orig !== null) {
        var tn = findLabelNode(el);
        if (tn) tn.textContent = orig;
        else el.textContent = orig;
      }
      el.removeAttribute("data-zd-orig");
    }
  }

  function decorate() {
    var s = currentCtx.settings || {};
    var palette = typeof s.palette === "string" ? s.palette : "phosphor";
    var scanlinesOn = s.scanlines !== false;
    var reskinOn = s.terminalLabels !== false;

    document.documentElement.setAttribute("data-zd-palette", palette);
    document.documentElement.setAttribute("data-zd-scanlines", scanlinesOn ? "on" : "off");

    hookSwarmHive();

    var nodeCount = 0;
    var btns = Array.prototype.slice.call(document.querySelectorAll("button,[role='tab']"));
    var ov = btns.find(function (x) {
      return /^(Overview|SysMap)$/.test((x.textContent || "").trim());
    });
    var bar = ov && ov.parentElement;
    if (bar) {
      bar.setAttribute("data-zd-swarm-subtabs", "true");
      var m = (bar.textContent || "").match(/(?:Members|Nodes)\s*(\d+)/i);
      if (m) nodeCount = Number(m[1]) || 0;

      var subMap = [
        [/^Overview$/, "SysMap"],
        [/^Board(\s+\d+)?$/, function (_, num) { return "Comms" + (num || ""); }],
        [/^Members(\s+\d+)?$/, function (_, num) { return "Nodes" + (num || ""); }],
        [/^Graph$/, "Topology"]
      ];
      var barBtns = bar.querySelectorAll("button,[role='tab']");
      for (var bi = 0; bi < barBtns.length; bi++) {
        var btn = barBtns[bi];
        var tn = findLabelNode(btn);
        if (!tn) continue;
        var cur = tn.textContent.trim();
        if (reskinOn) {
          for (var si = 0; si < subMap.length; si++) {
            var rx = subMap[si][0];
            var rp = subMap[si][1];
            if (rx.test(cur)) {
              if (!btn.getAttribute("data-zd-orig")) btn.setAttribute("data-zd-orig", cur);
              tn.textContent = typeof rp === "function" ? cur.replace(rx, rp) : rp;
              break;
            }
          }
        } else if (btn.getAttribute("data-zd-orig")) {
          tn.textContent = btn.getAttribute("data-zd-orig");
          btn.removeAttribute("data-zd-orig");
        }
      }
    }

    var banner = document.querySelector(".zd-swarm-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "zd-swarm-banner";
      var left = document.createElement("span");
      left.textContent = ">_ ZERO-DAY OPS // SWARM MATRIX";
      var right = document.createElement("span");
      right.className = "zd-swarm-badge-live";
      right.textContent = nodeCount > 0 ? nodeCount + " NODES" : "ONLINE";
      banner.append(left, right);
      document.body.prepend(banner);
    } else {
      var badgeEl = banner.querySelector(".zd-swarm-badge-live");
      if (badgeEl) badgeEl.textContent = nodeCount > 0 ? nodeCount + " NODES" : "ONLINE";
    }

    var allBtns = document.querySelectorAll("button");
    for (var k = 0; k < allBtns.length; k++) {
      var b = allBtns[k];
      if (b.children.length > 0) continue;
      var tx = (b.textContent || "").trim();
      if (reskinOn) {
        if (tx === "Hive") {
          b.setAttribute("data-zd-orig", "Hive");
          b.textContent = "HexGrid";
        } else if (tx === "Mentions") {
          b.setAttribute("data-zd-orig", "Mentions");
          b.textContent = "Signals";
        }
      } else if (b.getAttribute("data-zd-orig")) {
        b.textContent = b.getAttribute("data-zd-orig");
        b.removeAttribute("data-zd-orig");
      }
    }

    var svgs = Array.prototype.slice.call(document.querySelectorAll("svg"));
    var gsvg = svgs.find(function (el) {
      return el.querySelector("polygon");
    });
    if (gsvg && gsvg.parentElement) {
      gsvg.parentElement.setAttribute("data-zd-swarm-graph", "true");
    }

    var els = document.querySelectorAll("span,div");
    for (var ei = 0; ei < els.length; ei++) {
      var sp = els[ei];
      if (sp.children.length > 0) continue;
      var val = (sp.textContent || "").trim().toLowerCase();
      if (val === "working" || val === "waiting" || val === "stopped" || val === "killed") {
        sp.setAttribute("data-zd-status", val);
      }
    }

    paintAllOperatives();
  }

  decorate();
  var timer = window.setInterval(function () {
    try {
      decorate();
    } catch (e) {}
  }, 600);

  ctx.onUpdate(function (nextCtx) {
    currentCtx = nextCtx;
    decorate();
  });

  ctx.onDispose(function () {
    window.clearInterval(timer);
    var banners = document.querySelectorAll(".zd-swarm-banner");
    for (var bi = 0; bi < banners.length; bi++) banners[bi].remove();

    restoreReskinnedLabels();

    var attrs = [
      "data-zd-swarm-subtabs",
      "data-zd-swarm-graph",
      "data-zd-status",
      "data-zd-operative",
      "data-zd-tint"
    ];
    for (var ai = 0; ai < attrs.length; ai++) {
      var nodes = document.querySelectorAll("[" + attrs[ai] + "]");
      for (var ni = 0; ni < nodes.length; ni++) {
        nodes[ni].removeAttribute(attrs[ai]);
      }
    }

    document.documentElement.removeAttribute("data-zd-palette");
    document.documentElement.removeAttribute("data-zd-scanlines");

    if (origHooks && window.SwarmHive) {
      window.SwarmHive.beeSrc = origHooks.beeSrc;
      window.SwarmHive.avatarHtml = origHooks.avatarHtml;
      window.SwarmHive.map = origHooks.map;
      window.SwarmHive.update = origHooks.update;
      origHooks = null;
    }
  });
})(swarm);
