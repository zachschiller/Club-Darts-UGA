/* Club Darts at UGA: practice board game.
   Board geometry and scoring follow a regulation steel-tip dartboard (millimetres). */

var DartsBoard = (function () {
  "use strict";
  // Numbers clockwise from the top of the board
  var ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  // Ring radii from the centre, in mm
  var R = { bull: 6.35, outerBull: 15.9, trebleIn: 99, trebleOut: 107, doubleIn: 162, doubleOut: 170, board: 225 };

  // Score a dart that lands x mm right and y mm down from the centre of the board.
  function score(x, y) {
    var r = Math.sqrt(x * x + y * y);
    if (r <= R.bull) return { short: "Bull", label: "the bullseye", points: 50, isDouble: true, mult: 2, number: 25 };
    if (r <= R.outerBull) return { short: "25", label: "the outer bull", points: 25, isDouble: false, mult: 1, number: 25 };
    if (r > R.doubleOut) return { short: "Miss", label: "a miss", points: 0, isDouble: false, mult: 0, number: 0 };
    var deg = Math.atan2(y, x) * 180 / Math.PI + 90; // 0 = straight up, increasing clockwise
    var index = Math.floor((((deg + 9) % 360) + 360) % 360 / 18);
    var number = ORDER[index];
    var mult = r >= R.trebleIn && r <= R.trebleOut ? 3 : r >= R.doubleIn ? 2 : 1;
    return {
      short: (mult === 3 ? "T" : mult === 2 ? "D" : "") + number,
      label: (mult === 3 ? "treble " : mult === 2 ? "double " : "") + number,
      points: number * mult,
      isDouble: mult === 2,
      mult: mult,
      number: number
    };
  }

  // 301 rules for one dart: straight in, double out. Returns what happens next.
  function apply301(remaining, dart) {
    var left = remaining - dart.points;
    if (left < 0) return { bust: true, reason: "over", left: remaining };
    if (left === 1) return { bust: true, reason: "one", left: remaining };
    if (left === 0 && !dart.isDouble) return { bust: true, reason: "double", left: remaining };
    return { bust: false, finished: left === 0, left: left };
  }

  return { ORDER: ORDER, R: R, score: score, apply301: apply301 };
})();

if (typeof module !== "undefined" && module.exports) { module.exports = DartsBoard; }

(function () {
  "use strict";
  if (typeof document === "undefined") return;
  var root = document.getElementById("dart-game");
  if (!root) return;

  var ORDER = DartsBoard.ORDER, R = DartsBoard.R;
  var canvas = root.querySelector(".game__canvas");
  var ctx = canvas.getContext("2d");
  var throwBtn = root.querySelector("[data-throw]");
  var ui = {
    hint: root.querySelector("[data-hint]"),
    rules: root.querySelector("[data-rules]"),
    big: root.querySelector("[data-big]"),
    bigLabel: root.querySelector("[data-big-label]"),
    side: root.querySelector("[data-side]"),
    slots: root.querySelectorAll("[data-turn] .turn__dart"),
    turnTotal: root.querySelector("[data-turn-total]"),
    history: root.querySelector("[data-history]"),
    msg: root.querySelector("[data-msg]"),
    best: root.querySelector("[data-best]"),
    live: root.querySelector("[data-live]")
  };

  // UGA colors: Bulldog Red, Arch Black, Chapel Bell White, Creamery wedges, Stegeman steel
  var C = {
    black: "#1A1A1A", cream: "#D6D2C4", red: "#BA0C2F", wire: "#C9CCCC", ring: "#0E0E0E",
    white: "#FFFFFF", steel: "#B8BBBB", steelLight: "#E6E8E8", rim: "#9EA2A2", shaft: "#111111"
  };
  var SPEEDS = { casual: { period: 3.4, scatter: 0 }, pro: { period: 2.3, scatter: 2.6 } }; // seconds per full sweep
  var AMP = 178;  // how far the aim lines travel from the centre (mm), just past the double ring
  var VIEW = 236; // half the width of the drawing (mm)
  var reduceMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  var KEYS = { mode: "dartsAtUga.mode", speed: "dartsAtUga.speed", best: "dartsAtUga.best" };

  function load(key, fallback) {
    try { var v = window.localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage blocked: fine */ }
  }

  var mode = load(KEYS.mode, "nine"); if (mode !== "nine" && mode !== "301") mode = "nine";
  var speed = load(KEYS.speed, "casual"); if (!SPEEDS[speed]) speed = "casual";
  var best = load(KEYS.best, { nine: null, "301": null }) || { nine: null, "301": null };

  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }

  // ------------------------------------------------------------------ state
  var G;
  function newGame() {
    G = {
      phase: "aimX",          // aimX -> aimY -> flying -> landed -> aimX ... | turnOver | over
      dartsThrown: 0,
      total: 0,               // Nine-dart challenge score
      remaining: 301,         // 301 score left
      turnStart: 301,
      turn: [],
      history: mode === "301" ? [{ value: 301 }] : [],
      stuck: [],
      aim: { x: 0, y: 0 },
      sweepStart: now(),
      sweepOffset: Math.random(),
      flying: null,
      popup: null,
      resumeAt: 0,
      message: ""
    };
    renderPanel();
    startLoop();
  }

  // The aim line moves at a steady speed and bounces back at the edges (a triangle wave),
  // so every part of the board is equally easy to stop on.
  function sweepPos(t) {
    var p = ((t - G.sweepStart) / (SPEEDS[speed].period * 1000) + G.sweepOffset) % 1;
    return AMP * (p < 0.5 ? p * 4 - 1 : 3 - p * 4);
  }

  function restartSweep() { G.sweepStart = now(); G.sweepOffset = Math.random(); }

  // ------------------------------------------------------------------ actions
  function act() {
    if (G.phase === "aimX") {
      G.aim.x = sweepPos(now());
      G.phase = "aimY";
      restartSweep();
      renderPanel();
    } else if (G.phase === "aimY") {
      G.aim.y = sweepPos(now());
      throwDart();
    } else if (G.phase === "turnOver") {
      nextTurn();
    } else if (G.phase === "over") {
      newGame();
    }
    startLoop();
  }

  function throwDart() {
    var s = SPEEDS[speed].scatter;
    G.flying = {
      x: G.aim.x + gauss() * s,
      y: G.aim.y + gauss() * s,
      start: now(),
      dur: reduceMotion ? 0 : 340,
      angle: (-62 + Math.random() * 30) * Math.PI / 180
    };
    G.phase = "flying";
    renderPanel();
    if (reduceMotion) land();
  }

  function land() {
    var f = G.flying;
    G.flying = null;
    var res = DartsBoard.score(f.x, f.y);
    G.stuck.push({ x: f.x, y: f.y, angle: f.angle });
    G.turn.push(res);
    G.dartsThrown += 1;
    G.popup = { x: f.x, y: f.y, res: res, start: now() };

    if (mode === "nine") {
      G.total += res.points;
      say(capital(res.label) + ", " + res.points + " points. Total " + G.total + ".");
      if (G.dartsThrown >= 9) { endTurn(); finish(res); }
      else if (G.turn.length === 3) endTurn();
      else pauseThenAim();
    } else {
      var out = DartsBoard.apply301(G.remaining, res);
      if (out.bust) {
        bust(res, out.reason);
      } else if (out.finished) {
        G.remaining = 0;
        endTurn();
        finish(res);
      } else {
        G.remaining = out.left;
        if (G.turn.length === 3) endTurn(); else pauseThenAim();
        say(capital(res.label) + ", " + res.points + " points. " + G.remaining + " left.");
      }
    }
    renderPanel();
  }

  function pauseThenAim() { G.phase = "landed"; G.resumeAt = now() + 650; }

  function endTurn() {
    var turnTotal = G.turn.reduce(function (sum, d) { return sum + d.points; }, 0);
    G.history.push(mode === "nine" ? { value: turnTotal } : { value: G.remaining });
    G.phase = "turnOver";
  }

  function bust(res, reason) {
    G.remaining = G.turnStart;
    G.history.push({ value: G.remaining, bust: true });
    G.phase = "turnOver";
    var why = reason === "double" ? "You have to finish on a double or the bullseye."
      : reason === "one" ? "You can't leave 1, because there's no double to finish it."
      : "That went past zero.";
    G.message = "Bust! " + why + " Your score goes back to " + G.remaining + ".";
    say(capital(res.label) + ". Bust. Back to " + G.remaining + ".");
  }

  function nextTurn() {
    G.turn = [];
    G.stuck = [];
    G.turnStart = G.remaining;
    G.popup = null;
    G.message = "";
    G.phase = "aimX";
    restartSweep();
    renderPanel();
  }

  function finish(lastDart) {
    G.phase = "over";
    var isBest;
    if (mode === "nine") {
      isBest = best.nine === null || G.total > best.nine;
      if (isBest) best.nine = G.total;
      G.message = "Nine darts, " + G.total + " points." + (isBest ? " That's your best yet." : "");
    } else {
      isBest = best["301"] === null || G.dartsThrown < best["301"];
      if (isBest) best["301"] = G.dartsThrown;
      G.message = "Checked out on " + lastDart.label + " in " + G.dartsThrown + " darts." + (isBest ? " That's your best yet." : "");
    }
    save(KEYS.best, best);
    say(G.message);
  }

  function capital(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function say(text) { if (ui.live) ui.live.textContent = text; }

  // ------------------------------------------------------------------ scoreboard panel
  var HINTS = {
    aimX: "Stop the moving line where you want to aim, left to right.",
    aimY: "Now stop the line up and down. The dart lands where the two lines cross.",
    flying: "",
    landed: "",
    turnOver: "That's three darts. Pull them out and throw your next turn.",
    over: "Game over. Play again to beat your best."
  };
  var BUTTON = { aimX: "Aim", aimY: "Throw", flying: "Throw", landed: "Aim", turnOver: "Next turn", over: "Play again" };
  var RULES = {
    nine: "Score as many points as you can with nine darts. A perfect game is 540 (nine treble 20s).",
    "301": "Count down from 301 to exactly zero. Your last dart has to land in a double or the bullseye."
  };

  function renderPanel() {
    throwBtn.textContent = BUTTON[G.phase];
    throwBtn.disabled = G.phase === "flying" || G.phase === "landed";
    if (HINTS[G.phase]) ui.hint.textContent = HINTS[G.phase];
    if (G.phase === "turnOver" && G.message) ui.hint.textContent = "The turn doesn't count. Throw your next turn when you're ready.";
    ui.rules.textContent = RULES[mode];

    if (mode === "nine") {
      ui.big.textContent = G.total;
      ui.bigLabel.textContent = "Score";
      var shown = G.phase === "over" ? 9 : Math.min(G.dartsThrown + (G.phase === "turnOver" ? 0 : 1), 9);
      ui.side.textContent = "Dart " + Math.max(shown, 1) + " of 9";
    } else {
      ui.big.textContent = G.remaining;
      ui.bigLabel.textContent = "Left";
      ui.side.textContent = G.dartsThrown + (G.dartsThrown === 1 ? " dart" : " darts") + " thrown";
    }

    var turnTotal = 0;
    for (var i = 0; i < 3; i++) {
      var d = G.turn[i];
      var slot = ui.slots[i];
      slot.textContent = d ? d.short : "";
      slot.classList.toggle("is-hit", !!d);
      slot.classList.toggle("is-big", !!d && d.points >= 40);
      if (d) turnTotal += d.points;
    }
    ui.turnTotal.textContent = "This turn: " + turnTotal;

    ui.history.innerHTML = G.history.map(function (h, idx) {
      var cls = [];
      if (mode === "301" && idx < G.history.length - 1) cls.push("is-old");
      if (h.bust) cls.push("is-bust");
      return '<li class="' + cls.join(" ") + '">' + h.value + (h.bust ? " (bust)" : "") + "</li>";
    }).join("");
    ui.history.setAttribute("aria-label", mode === "301" ? "Score left after each turn" : "Points scored each turn");

    var msg = G.message ? "<strong>" + G.message + "</strong>" : "";
    if (G.phase === "over") {
      msg += '<p class="game__join"><a href="join.html">Want to throw at a real board? Join the club.</a></p>';
    }
    ui.msg.innerHTML = msg;

    ui.best.textContent = mode === "nine"
      ? (best.nine === null ? "Best score: none yet" : "Best score: " + best.nine)
      : (best["301"] === null ? "Fewest darts to finish: none yet" : "Fewest darts to finish: " + best["301"]);
  }

  // ------------------------------------------------------------------ drawing
  var dpr = 1, px = 600, scale = 1, boardCache = null;

  function resize() {
    var css = canvas.clientWidth || 600;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    px = Math.round(css * dpr);
    canvas.width = px;
    canvas.height = px;
    scale = px / (2 * VIEW);
    buildBoard();
    draw(now());
  }

  function sector(c, r1, r2, a1, a2, color) {
    c.beginPath();
    c.arc(0, 0, r2, a1, a2);
    c.arc(0, 0, r1, a2, a1, true);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  function buildBoard() {
    boardCache = document.createElement("canvas");
    boardCache.width = px;
    boardCache.height = px;
    var c = boardCache.getContext("2d");
    c.translate(px / 2, px / 2);
    c.scale(scale, scale);
    c.beginPath(); c.arc(0, 0, R.board, 0, Math.PI * 2); c.fillStyle = C.ring; c.fill();
    var step = Math.PI / 10, rad = Math.PI / 180;
    for (var i = 0; i < 20; i++) {
      var mid = (-90 + i * 18) * rad, a1 = mid - step / 2, a2 = mid + step / 2;
      var dark = i % 2 === 0;
      var single = dark ? C.black : C.cream, ring = dark ? C.red : C.black;
      sector(c, R.outerBull, R.trebleIn, a1, a2, single);
      sector(c, R.trebleIn, R.trebleOut, a1, a2, ring);
      sector(c, R.trebleOut, R.doubleIn, a1, a2, single);
      sector(c, R.doubleIn, R.doubleOut, a1, a2, ring);
    }
    c.beginPath(); c.arc(0, 0, R.outerBull, 0, Math.PI * 2); c.fillStyle = C.black; c.fill();
    c.beginPath(); c.arc(0, 0, R.bull, 0, Math.PI * 2); c.fillStyle = C.red; c.fill();
    // wire spider
    c.strokeStyle = C.wire; c.globalAlpha = 0.85; c.lineWidth = 0.9;
    [R.outerBull, R.trebleIn, R.trebleOut, R.doubleIn, R.doubleOut].forEach(function (r) {
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
    });
    for (var k = 0; k < 20; k++) {
      var a = (-99 + k * 18) * rad;
      c.beginPath();
      c.moveTo(Math.cos(a) * R.outerBull, Math.sin(a) * R.outerBull);
      c.lineTo(Math.cos(a) * R.doubleOut, Math.sin(a) * R.doubleOut);
      c.stroke();
    }
    c.globalAlpha = 1;
    // numbers
    c.fillStyle = C.white;
    c.font = "800 30px 'Big Shoulders Display', 'Arial Narrow', sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    for (var n = 0; n < 20; n++) {
      var an = (-90 + n * 18) * rad;
      c.fillText(String(ORDER[n]), Math.cos(an) * 197, Math.sin(an) * 197 + 1);
    }
    c.strokeStyle = C.rim; c.lineWidth = 4;                      // steel rim so the edge reads on black
    c.beginPath(); c.arc(0, 0, R.board - 2, 0, Math.PI * 2); c.stroke();
  }

  function drawStuckDart(c, d) {
    c.save();
    c.translate(d.x, d.y);
    c.rotate(d.angle);
    c.lineCap = "round";
    c.strokeStyle = "rgba(0,0,0,0.3)"; c.lineWidth = 7;          // shadow on the board
    c.beginPath(); c.moveTo(2, 4); c.lineTo(96, 11); c.stroke();
    c.fillStyle = "#D9DBDB";                                      // point
    c.beginPath(); c.moveTo(0, 0); c.lineTo(12, -1.6); c.lineTo(12, 1.6); c.closePath(); c.fill();
    c.fillStyle = C.steel; roundRect(c, 11, -4.6, 30, 9.2, 4); c.fill();   // steel barrel
    c.fillStyle = C.steelLight; roundRect(c, 12, -4.6, 28, 2.6, 1.3); c.fill();
    c.fillStyle = C.shaft;
    for (var k = 0; k < 5; k++) c.fillRect(15 + k * 4.6, -4.6, 1.6, 9.2);
    c.fillStyle = C.shaft; roundRect(c, 40, -2.4, 36, 4.8, 2); c.fill();  // shaft
    var L = 74;                                                   // flight
    c.fillStyle = C.red;
    c.beginPath(); c.moveTo(L, 0); c.lineTo(L + 10, -15); c.lineTo(L + 26, -17); c.lineTo(L + 24, 0); c.closePath(); c.fill();
    c.globalAlpha = 0.82;
    c.beginPath(); c.moveTo(L, 0); c.lineTo(L + 10, 15); c.lineTo(L + 26, 17); c.lineTo(L + 24, 0); c.closePath(); c.fill();
    c.globalAlpha = 1;
    c.fillStyle = C.white; c.fillRect(L + 4, -1.2, 21, 2.4);
    c.restore();
  }

  function drawFlyingDart(c, x, y, k) {
    // seen from behind as it flies away: flights get smaller as the dart reaches the board
    var size = 30 * (1 + 2.2 * (1 - k));
    c.save();
    c.translate(x, y);
    c.rotate(Math.PI / 4 + k * 0.6);
    for (var i = 0; i < 4; i++) {
      c.fillStyle = i % 2 ? C.red : C.white;
      c.beginPath(); c.moveTo(0, 0); c.lineTo(size * 0.35, -size * 0.18); c.lineTo(size, 0); c.closePath(); c.fill();
      c.rotate(Math.PI / 2);
    }
    c.fillStyle = C.shaft;
    c.beginPath(); c.arc(0, 0, size * 0.08, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
    c.closePath();
  }

  function aimLine(c, x1, y1, x2, y2, faded) {
    c.lineCap = "round";
    c.strokeStyle = faded ? "rgba(0,0,0,0.35)" : "rgba(0,0,0,0.6)";
    c.lineWidth = 4.2;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = faded ? "rgba(255,255,255,0.55)" : "#FFFFFF";
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
  }

  function marker(c, x, y, rot) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = C.red; c.strokeStyle = C.white; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(-8, -13); c.lineTo(8, -13); c.closePath(); c.fill(); c.stroke();
    c.restore();
  }

  function draw(t) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, px, px);
    if (boardCache) ctx.drawImage(boardCache, 0, 0);
    ctx.translate(px / 2, px / 2);
    ctx.scale(scale, scale);

    G.stuck.forEach(function (d) { drawStuckDart(ctx, d); });

    var ext = AMP + 16;
    if (G.phase === "aimX") {
      var x = sweepPos(t);
      aimLine(ctx, x, -ext, x, ext, false);
      marker(ctx, x, -ext, 0); marker(ctx, x, ext, Math.PI);
    } else if (G.phase === "aimY") {
      var y = sweepPos(t);
      aimLine(ctx, G.aim.x, -ext, G.aim.x, ext, true);
      aimLine(ctx, -ext, y, ext, y, false);
      marker(ctx, -ext, y, -Math.PI / 2); marker(ctx, ext, y, Math.PI / 2);
      ctx.strokeStyle = "#FFFFFF"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(G.aim.x, y, 7, 0, Math.PI * 2); ctx.stroke();
    }

    if (G.flying) {
      var k = G.flying.dur ? Math.min(1, (t - G.flying.start) / G.flying.dur) : 1;
      var e = 1 - Math.pow(1 - k, 2);
      var sx = G.flying.x * 0.6, sy = VIEW + 60;
      var fx = sx + (G.flying.x - sx) * e;
      var fy = sy + (G.flying.y - sy) * e - Math.sin(Math.PI * e) * 40;
      drawFlyingDart(ctx, fx, fy, e);
      if (k >= 1) land();
    }

    if (G.popup) {
      var age = t - G.popup.start, life = 1300;
      if (age > life) {
        G.popup = null;
      } else {
        var res = G.popup.res;
        var alpha = age < life * 0.7 ? 1 : 1 - (age - life * 0.7) / (life * 0.3);
        var rise = reduceMotion ? 0 : (age / life) * 18;
        var px0 = Math.max(-170, Math.min(170, G.popup.x));
        var py0 = Math.max(-170, Math.min(150, G.popup.y - 38 - rise));
        ctx.globalAlpha = alpha;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "400 44px 'Caveat Brush', 'Comic Sans MS', cursive";
        ctx.lineJoin = "round";
        ctx.lineWidth = 8;
        ctx.strokeStyle = "rgba(20, 22, 20, 0.85)";
        var main = res.short === "Bull" ? "Bull!" : res.short;
        ctx.strokeText(main, px0, py0);
        ctx.fillStyle = "#FFFFFF";
        ctx.fillText(main, px0, py0);
        if (res.mult > 1 || res.short === "Bull") {
          ctx.font = "400 28px 'Caveat Brush', 'Comic Sans MS', cursive";
          ctx.strokeText(String(res.points), px0, py0 + 34);
          ctx.fillText(String(res.points), px0, py0 + 34);
        }
        ctx.globalAlpha = 1;
      }
    }

    if (G.phase === "landed" && t >= G.resumeAt) {
      G.phase = "aimX";
      restartSweep();
      renderPanel();
    }
  }

  // ------------------------------------------------------------------ loop
  var raf = 0;
  function animating() {
    return G.phase === "aimX" || G.phase === "aimY" || G.phase === "flying" || G.phase === "landed" || !!G.popup;
  }
  function tick(t) {
    raf = 0;
    draw(t);
    if (animating()) raf = window.requestAnimationFrame(tick);
  }
  function startLoop() { if (!raf) raf = window.requestAnimationFrame(tick); }

  // ------------------------------------------------------------------ inputs
  canvas.addEventListener("pointerdown", function (e) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    act();
  });
  canvas.addEventListener("keydown", function (e) {
    if (e.key === " " || e.key === "Enter") { e.preventDefault(); act(); }
  });
  throwBtn.addEventListener("click", act);
  document.addEventListener("keydown", function (e) {
    var tag = (e.target && e.target.tagName) || "";
    if (e.key === " " && (e.target === document.body || tag === "HTML")) { e.preventDefault(); act(); }
  });

  Array.prototype.forEach.call(root.querySelectorAll('input[name="mode"]'), function (input) {
    input.checked = input.value === mode;
    input.addEventListener("change", function () {
      if (!input.checked) return;
      mode = input.value;
      save(KEYS.mode, mode);
      newGame();
    });
  });
  Array.prototype.forEach.call(root.querySelectorAll('input[name="speed"]'), function (input) {
    input.checked = input.value === speed;
    input.addEventListener("change", function () {
      if (!input.checked) return;
      speed = input.value;
      save(KEYS.speed, speed);
      if (G.phase === "aimX" || G.phase === "aimY") restartSweep();
    });
  });

  if (window.ResizeObserver) {
    new ResizeObserver(function () { resize(); }).observe(canvas);
  } else {
    window.addEventListener("resize", resize);
  }

  newGame();
  resize();
  if (document.fonts && document.fonts.load) {
    Promise.all([
      document.fonts.load("800 30px 'Big Shoulders Display'"),
      document.fonts.load("400 30px 'Caveat Brush'")
    ]).then(function () { buildBoard(); draw(now()); startLoop(); }, function () {});
  }
})();
