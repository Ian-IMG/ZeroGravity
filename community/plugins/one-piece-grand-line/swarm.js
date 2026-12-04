// ============================================================================
// One Piece: Straw Hat Grand Fleet — Swarm Sidecar Sprite & War Room Script
// Executed inside `plugin://...swarm...` iframes by BetterGravity's SwarmBridge.
// Receives `swarm` context: { pluginId, settings, storage, enabledThemes,
//   isThemeEnabled, onUpdate, onDispose }.
// ============================================================================
(function (ctx) {
  "use strict";

  var CREW_ORDER = [
    "luffy",
    "zoro",
    "sanji",
    "chopper",
    "robin",
    "franky",
    "usopp",
    "brook",
    "jinbe",
    "law",
    "shanks",
    "ace"
  ];

  var CHARACTER_SPECS = {
    luffy:   { hat: "#f5b82e", hatBand: "#e63946", hair: "#16161d", skin: "#ffdbac", outfit: "#e63946", accent: "#f5b82e", pants: "#1d4ed8", special: "strawhat" },
    zoro:    { hat: null,      hatBand: null,      hair: "#22c55e", skin: "#f8d5ac", outfit: "#14532d", accent: "#4ade80", pants: "#0f172a", special: "katana" },
    nami:    { hat: null,      hatBand: null,      hair: "#fb923c", skin: "#ffdfba", outfit: "#38bdf8", accent: "#f8fafc", pants: "#1e40af", special: "climatact" },
    sanji:   { hat: null,      hatBand: null,      hair: "#facc15", skin: "#ffe0bd", outfit: "#18181b", accent: "#fde047", pants: "#09090b", special: "suit" },
    chopper: { hat: "#f472b6", hatBand: "#ffffff", hair: "#92400e", skin: "#d6a46c", outfit: "#dc2626", accent: "#60a5fa", pants: "#78350f", special: "antlers" },
    robin:   { hat: "#6d28d9", hatBand: "#c084fc", hair: "#111827", skin: "#fce0c5", outfit: "#581c87", accent: "#d8b4fe", pants: "#3b0764", special: "cowboyhat" },
    franky:  { hat: null,      hatBand: null,      hair: "#00e5ff", skin: "#f7cfa4", outfit: "#ef4444", accent: "#facc15", pants: "#111827", special: "pompadour" },
    usopp:   { hat: "#15803d", hatBand: "#facc15", hair: "#18181b", skin: "#eab686", outfit: "#92400e", accent: "#fde047", pants: "#713f12", special: "goggles" },
    brook:   { hat: "#f5b82e", hatBand: "#e63946", hair: "#09090b", skin: "#f8fafc", outfit: "#1e1b4b", accent: "#a855f7", pants: "#111827", special: "afro" },
    jinbe:   { hat: null,      hatBand: null,      hair: "#111827", skin: "#60a5fa", outfit: "#f97316", accent: "#facc15", pants: "#1e293b", special: "topknot" },
    law:     { hat: "#f8fafc", hatBand: "#18181b", hair: "#111827", skin: "#f5d0ab", outfit: "#eab308", accent: "#111827", pants: "#1f2937", special: "spottedhat" },
    shanks:  { hat: null,      hatBand: null,      hair: "#dc2626", skin: "#f6cfab", outfit: "#18181b", accent: "#f8fafc", pants: "#3f2e21", special: "cloak" },
    ace:     { hat: "#f97316", hatBand: "#ef4444", hair: "#111827", skin: "#f6cfa6", outfit: "#18181b", accent: "#ef4444", pants: "#1f2937", special: "flame" },
    pirate:  { hat: "#dc2626", hatBand: "#f8fafc", hair: "#27272a", skin: "#f5cfa4", outfit: "#1e293b", accent: "#f5b82e", pants: "#0f172a", special: "bandana" }
  };

  var FALLBACK_BANDANAS = ["#e63946", "#2ec4b6", "#f5b82e", "#a855f7", "#38bdf8", "#f97316"];

  var crewMap = {};
  var crewUsed = {};
  var pirateImgCache = {};
  var currentCtx = ctx;

  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return Math.abs(h);
  }

  function resolveCharacter(rawName) {
    var key = String(rawName || "pirate").trim().toLowerCase();
    // Coordinator / Lead is always Nami (Navigator of the Grand Fleet!)
    if (!key || key === "coordinator" || key === "lead" || key.indexOf("nami") !== -1) {
      return { id: "nami", spec: CHARACTER_SPECS.nami, tint: null };
    }
    if (crewMap[key]) return crewMap[key];

    // 1. Direct name match (e.g. "luffy", "zoro-1", "sanji")
    for (var i = 0; i < CREW_ORDER.length; i++) {
      var cid = CREW_ORDER[i];
      if (key === cid || key.indexOf(cid) !== -1) {
        crewUsed[cid] = true;
        crewMap[key] = { id: cid, spec: CHARACTER_SPECS[cid], tint: null };
        return crewMap[key];
      }
    }

    // 2. Deterministic assignment of next unused character for generic worker names
    for (var j = 0; j < CREW_ORDER.length; j++) {
      var nextId = CREW_ORDER[j];
      if (!crewUsed[nextId]) {
        crewUsed[nextId] = true;
        crewMap[key] = { id: nextId, spec: CHARACTER_SPECS[nextId], tint: null };
        return crewMap[key];
      }
    }

    // 3. Default Grand Fleet Pirate Sailor fallback once all 12 unique crew are used
    var tint = FALLBACK_BANDANAS[hashStr(key) % FALLBACK_BANDANAS.length];
    crewMap[key] = { id: "pirate", spec: Object.assign({}, CHARACTER_SPECS.pirate, { hat: tint }), tint: tint };
    return crewMap[key];
  }

  function drawPirateSprite(cv, name, state, frame) {
    if (cv.width !== 22) cv.width = 22;
    if (cv.height !== 18) cv.height = 18;
    var c = cv.getContext("2d");
    if (!c) return;
    c.imageSmoothingEnabled = false;
    c.clearRect(0, 0, 22, 18);

    var info = resolveCharacter(name);
    var sp = info.spec;
    var st = String(state || "working").toLowerCase();
    var isKilled = st === "killed" || st === "error";
    var isAsleep = st === "stopped" || st === "sleeping" || st === "idle";
    var isWorking = st === "working" || st === "running" || st === "active";
    var bob = frame === 1 && !isKilled && !isAsleep ? -1 : 0;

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

    // Ground shadow
    c.fillStyle = "rgba(0,0,0,0.35)";
    c.fillRect(7, 17, 8, 1);

    // Head base
    R(8, 5, 6, 1, sp.hair);
    R(7, 6, 1, 3, sp.hair);
    R(14, 6, 1, 3, sp.hair);
    R(8, 6, 6, 4, sp.skin);

    // Character-specific headwear & iconic silhouettes
    if (sp.special === "strawhat") {
      R(8, 2, 6, 2, sp.hat);
      R(7, 4, 8, 1, sp.hatBand);
      R(5, 5, 12, 1, "#ffd166");
      P(4, 5, "#c68612");
      P(17, 5, "#c68612");
    } else if (sp.special === "antlers") {
      P(5, 2, "#78350f"); P(6, 3, "#78350f"); P(7, 4, "#78350f"); P(5, 4, "#78350f");
      P(16, 2, "#78350f"); P(15, 3, "#78350f"); P(14, 4, "#78350f"); P(16, 4, "#78350f");
      R(8, 2, 6, 3, sp.hat);
      R(7, 5, 8, 1, sp.hat);
      P(10, 3, "#ffffff"); P(12, 3, "#ffffff"); P(11, 4, "#ffffff");
      P(11, 8, "#38bdf8");
    } else if (sp.special === "pompadour") {
      R(8, 2, 7, 3, sp.hair);
      R(13, 1, 3, 2, sp.hair);
      R(8, 7, 6, 1, "#111111");
    } else if (sp.special === "afro") {
      R(6, 2, 10, 4, "#09090b");
      R(7, 1, 8, 1, "#09090b");
      R(9, 0, 4, 1, "#f5b82e");
    } else if (sp.special === "spottedhat") {
      R(7, 2, 8, 3, sp.hat);
      P(8, 3, "#18181b"); P(11, 2, "#18181b"); P(13, 4, "#18181b");
    } else if (sp.special === "cowboyhat") {
      R(8, 2, 6, 2, sp.hat);
      R(6, 4, 10, 1, sp.hatBand);
      R(7, 6, 1, 6, sp.hair);
      R(14, 6, 1, 6, sp.hair);
    } else if (sp.special === "goggles") {
      R(7, 3, 8, 2, sp.hair);
      R(7, 4, 8, 1, sp.hat);
      R(8, 4, 2, 1, sp.hatBand);
      R(12, 4, 2, 1, sp.hatBand);
      R(14, 7, 2, 1, sp.skin);
    } else if (sp.special === "flame") {
      R(8, 2, 6, 2, sp.hat);
      R(6, 4, 10, 1, sp.hat);
      P(9, 3, "#ef4444"); P(12, 3, "#ef4444");
      P(16, 8, "#fb923c"); P(17, 7, "#facc15");
    } else if (sp.special === "bandana") {
      R(7, 3, 8, 2, sp.hat);
      P(15, 4, sp.hat); P(16, 5, sp.hat);
      P(10, 4, "#ffffff"); P(11, 4, "#ffffff");
      P(8, 7, "#111111"); P(9, 7, "#111111");
    } else if (sp.special === "topknot") {
      R(9, 2, 4, 2, sp.hair);
      R(10, 1, 2, 1, sp.hair);
      R(7, 5, 8, 1, sp.skin);
    } else if (sp.special === "climatact") {
      R(7, 3, 8, 2, sp.hair);
      R(6, 5, 2, 5, sp.hair);
      R(14, 5, 2, 5, sp.hair);
      R(17, 6, 1, 9, "#38bdf8");
      P(17, 5, "#facc15");
    } else if (sp.special === "katana") {
      R(7, 3, 8, 2, sp.hair);
      P(8, 2, sp.hair); P(11, 2, sp.hair); P(13, 2, sp.hair);
      P(7, 8, "#facc15");
      R(4, 11, 3, 1, "#cbd5e1");
      P(6, 11, "#f5b82e");
    } else if (sp.special === "suit") {
      R(7, 3, 8, 2, sp.hair);
      R(8, 5, 3, 3, sp.hair);
      P(14, 9, "#fb923c");
    } else if (sp.special === "cloak") {
      R(7, 3, 8, 2, sp.hair);
      R(6, 5, 1, 4, sp.hair);
      P(9, 6, "#991b1b");
    }

    // Eyes & expression
    if (isKilled) {
      P(9, 7, "#ef4444"); P(12, 7, "#ef4444");
    } else if (isAsleep) {
      P(9, 7, "#475569"); P(12, 7, "#475569");
      P(16, 1, "#94a3b8"); P(17, 1, "#94a3b8"); P(16, 2, "#94a3b8"); P(17, 3, "#94a3b8");
    } else {
      if (sp.special !== "pompadour" && sp.special !== "suit") P(9, 7, "#111111");
      if (sp.special !== "pompadour") P(12, 7, "#111111");
      if (sp.special === "strawhat" || sp.special === "afro") {
        R(9, 9, 4, 1, "#ffffff");
      }
    }

    // Torso
    R(7, 10, 8, 4, sp.outfit);
    if (sp.special === "strawhat") {
      R(10, 10, 2, 3, sp.skin);
      P(9, 11, sp.accent); P(12, 11, sp.accent);
      R(7, 13, 8, 1, sp.accent);
    } else if (sp.special === "climatact") {
      R(7, 11, 8, 1, sp.accent);
      R(7, 13, 8, 1, sp.accent);
    } else if (sp.special === "suit") {
      R(10, 10, 2, 2, "#ffffff");
      P(11, 11, sp.accent);
    } else {
      R(9, 11, 4, 1, sp.accent);
    }

    // Arms
    var armY = isWorking && frame === 1 ? 9 : 10;
    R(6, armY, 1, 3, sp.special === "suit" || sp.special === "cloak" ? sp.outfit : sp.skin);
    R(15, armY, 1, 3, sp.special === "suit" || sp.special === "cloak" ? sp.outfit : sp.skin);

    // Legs & footwear
    R(8, 14, 2, 2, sp.pants);
    R(12, 14, 2, 2, sp.pants);
    R(8, 16, 2, 1, "#78350f");
    R(12, 16, 2, 1, "#78350f");

    if (isWorking) {
      if (frame === 0) { P(3, 3, "#ffd166"); P(18, 10, "#e63946"); }
      else { P(4, 2, "#e63946"); P(19, 9, "#ffd166"); }
    }

    if (isKilled) {
      c.fillStyle = "rgba(15, 23, 42, 0.48)";
      c.fillRect(0, 0, 22, 18);
    }
  }

  function getPirateDataUrl(name, state) {
    var st = state || "landed";
    var info = resolveCharacter(name);
    var ck = info.id + ":" + (info.tint || "") + ":" + st;
    if (!pirateImgCache[ck]) {
      var off = document.createElement("canvas");
      drawPirateSprite(off, name, st, 0);
      pirateImgCache[ck] = off.toDataURL();
    }
    return pirateImgCache[ck];
  }

  function paintAllPirates() {
    var wraps = document.querySelectorAll(".beewrap");
    for (var i = 0; i < wraps.length; i++) {
      var w = wraps[i];
      var beeName = w.getAttribute("data-bee") || "pirate";
      var beeState = w.getAttribute("data-state") || "working";
      var canvases = w.querySelectorAll("canvas");
      if (canvases.length >= 2) {
        drawPirateSprite(canvases[0], beeName, beeState, 0);
        drawPirateSprite(canvases[1], beeName, beeState, 1);
        w.setAttribute("data-op-char", resolveCharacter(beeName).id);
      } else if (canvases.length === 1) {
        drawPirateSprite(canvases[0], beeName, beeState, 0);
        w.setAttribute("data-op-char", resolveCharacter(beeName).id);
      }
    }

    var msgs = document.querySelectorAll(".msg-av.bee");
    for (var j = 0; j < msgs.length; j++) {
      var av = msgs[j];
      var img = av.querySelector("img");
      if (!img) continue;
      var row = av.closest("[data-agent], .msg, .msg-row, li, div");
      var who =
        av.getAttribute("data-op-name") ||
        (row && row.getAttribute && row.getAttribute("data-agent")) ||
        (row && row.querySelector && row.querySelector(".msg-from, .agent-name, strong")?.textContent) ||
        "pirate";
      var url = getPirateDataUrl(who.replace(/^@/, ""), "landed");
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
        return getPirateDataUrl(name, "landed");
      };
    }
    if (typeof sh.avatarHtml === "function") {
      sh.avatarHtml = function (name) {
        var safeName = String(name || "pirate").replace(/"/g, "&quot;");
        var src = getPirateDataUrl(name, "landed");
        return '<span class="msg-av bee" data-op-name="' + safeName + '" aria-hidden="true"><img src="' + src + '" alt="" width="22" height="18" style="image-rendering:pixelated"></span>';
      };
    }
    if (typeof sh.map === "function") {
      sh.map = function () {
        var res = origHooks.map.apply(sh, arguments);
        try { decorate(); } catch (e) {}
        return res;
      };
    }
    if (typeof sh.update === "function") {
      sh.update = function () {
        var res = origHooks.update.apply(sh, arguments);
        try { decorate(); } catch (e) {}
        return res;
      };
    }
  }

  function decorate() {
    var s = currentCtx.settings || {};
    var saga = typeof s.saga === "string" ? s.saga : "grand-line";
    var mapOn = s.showMapBackdrop !== false;
    var reskinOn = s.pirateReskin !== false;

    document.documentElement.setAttribute("data-op-saga", saga);
    document.documentElement.setAttribute("data-op-map", mapOn ? "on" : "off");

    hookSwarmHive();

    var crewCount = 0;
    var btns = Array.prototype.slice.call(document.querySelectorAll("button,[role='tab']"));
    var ov = btns.find(function (x) { return /^(Overview|Voyage Map)$/.test((x.textContent || "").trim()); });
    var bar = ov && ov.parentElement;
    if (bar) {
      bar.setAttribute("data-op-swarm-subtabs", "true");
      var m = (bar.textContent || "").match(/(?:Members|Pirate Crew)\s*(\d+)/i);
      if (m) crewCount = Number(m[1]) || 0;
      var subMap = [
        [/^Overview$/, "Voyage Map"],
        [/^Board(\s+\d+)?$/, function (_, num) { return "Den Den Board" + (num || ""); }],
        [/^Members(\s+\d+)?$/, function (_, num) { return "Pirate Crew" + (num || ""); }],
        [/^Graph$/, "Fleet Chart"]
      ];
      var barBtns = bar.querySelectorAll("button,[role='tab']");
      for (var bi = 0; bi < barBtns.length; bi++) {
        var btn = barBtns[bi];
        var tn =
          Array.prototype.slice.call(btn.childNodes).find(function (x) { return x.nodeType === 3 && x.textContent.trim(); }) ||
          Array.prototype.slice.call(btn.querySelectorAll("span")).find(function (sp) { return sp.children.length === 0 && sp.textContent.trim(); });
        if (!tn) continue;
        var cur = tn.textContent.trim();
        if (reskinOn) {
          for (var si = 0; si < subMap.length; si++) {
            var rx = subMap[si][0];
            var rp = subMap[si][1];
            if (rx.test(cur)) {
              if (!btn.dataset.opOrig) btn.dataset.opOrig = cur;
              tn.textContent = typeof rp === "function" ? cur.replace(rx, rp) : rp;
              break;
            }
          }
        } else if (btn.dataset.opOrig) {
          tn.textContent = btn.dataset.opOrig;
          delete btn.dataset.opOrig;
        }
      }
    }

    var banner = document.querySelector(".op-swarm-war-banner");
    if (!banner) {
      banner = document.createElement("div");
      banner.className = "op-swarm-war-banner";
      var left = document.createElement("span");
      left.textContent = "☠ STRAW HAT GRAND FLEET · WAR ROOM";
      var right = document.createElement("span");
      right.className = "op-swarm-war-badge";
      right.textContent = crewCount > 0 ? crewCount + " CREW" : "LIVE";
      banner.append(left, right);
      document.body.prepend(banner);
    } else {
      var badgeEl = banner.querySelector(".op-swarm-war-badge");
      if (badgeEl) badgeEl.textContent = crewCount > 0 ? crewCount + " CREW" : "LIVE";
    }

    var allBtns = document.querySelectorAll("button");
    for (var k = 0; k < allBtns.length; k++) {
      var b = allBtns[k];
      if (b.children.length > 0) continue;
      var tx = (b.textContent || "").trim();
      if (reskinOn) {
        if (tx === "Hive") { b.dataset.opOrig = "Hive"; b.textContent = "Fleet Islands"; }
        else if (tx === "Mentions") { b.dataset.opOrig = "Mentions"; b.textContent = "Transmissions"; }
      } else if (b.dataset.opOrig) {
        b.textContent = b.dataset.opOrig;
        delete b.dataset.opOrig;
      }
    }

    var svgs = Array.prototype.slice.call(document.querySelectorAll("svg"));
    var gsvg = svgs.find(function (el) { return el.querySelector("polygon"); });
    if (gsvg && gsvg.parentElement) gsvg.parentElement.setAttribute("data-op-swarm-graph", "true");

    var els = document.querySelectorAll("span,div");
    for (var ei = 0; ei < els.length; ei++) {
      var sp = els[ei];
      if (sp.children.length > 0) continue;
      var val = (sp.textContent || "").trim().toLowerCase();
      if (val === "working" || val === "waiting" || val === "killed") {
        sp.setAttribute("data-op-fleet-status", val);
      }
    }

    paintAllPirates();
  }

  decorate();
  var timer = window.setInterval(function () {
    try { decorate(); } catch (e) {}
  }, 600);

  ctx.onUpdate(function (nextCtx) {
    currentCtx = nextCtx;
    decorate();
  });

  ctx.onDispose(function () {
    window.clearInterval(timer);
    var banner = document.querySelector(".op-swarm-war-banner");
    if (banner) banner.remove();
    document.documentElement.removeAttribute("data-op-saga");
    document.documentElement.removeAttribute("data-op-map");
    if (origHooks && window.SwarmHive) {
      window.SwarmHive.beeSrc = origHooks.beeSrc;
      window.SwarmHive.avatarHtml = origHooks.avatarHtml;
      window.SwarmHive.map = origHooks.map;
      window.SwarmHive.update = origHooks.update;
      origHooks = null;
    }
  });
})(swarm);
