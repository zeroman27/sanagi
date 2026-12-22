/* © 2026 Sanagi, MIT License
   Lantern Drift — a tiny offline HTML5 demo for Sanagi App Review. */
(function () {
  "use strict";

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  var scoreEl = document.getElementById("score");
  var bestEl = document.getElementById("best");
  var overlay = document.getElementById("overlay");
  var overlayTitle = document.getElementById("overlay-title");
  var overlayMsg = document.getElementById("overlay-msg");
  var hintEl = document.getElementById("hint");

  var BEST_KEY = "lanternDriftBest";
  var best = 0;
  try {
    best = parseInt(localStorage.getItem(BEST_KEY) || "0", 10) || 0;
  } catch (e) {
    best = 0;
  }
  bestEl.textContent = String(best);

  var W = 0;
  var H = 0;
  var dpr = 1;
  var keys = Object.create(null);
  var touchTarget = null;
  var paused = false;
  var gameOver = false;
  var started = false;
  var score = 0;
  var time = 0;
  var lastTs = 0;

  var player = { x: 0, y: 0, r: 14, vx: 0, vy: 0 };
  var sparks = [];
  var shadows = [];
  var particles = [];
  var stars = [];

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * dpr);
    canvas.height = Math.floor(H * dpr);
    canvas.style.width = W + "px";
    canvas.style.height = H + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!started) {
      player.x = W * 0.5;
      player.y = H * 0.55;
    }
    seedStars();
  }

  function seedStars() {
    stars = [];
    var n = Math.max(40, Math.floor((W * H) / 18000));
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: 0.4 + Math.random() * 1.4,
        a: 0.15 + Math.random() * 0.55,
        tw: Math.random() * Math.PI * 2
      });
    }
  }

  function resetGame() {
    score = 0;
    time = 0;
    gameOver = false;
    paused = false;
    started = true;
    player.x = W * 0.5;
    player.y = H * 0.55;
    player.vx = 0;
    player.vy = 0;
    sparks = [];
    shadows = [];
    particles = [];
    for (var i = 0; i < 5; i++) spawnSpark(true);
    for (var j = 0; j < 3; j++) spawnShadow(true);
    scoreEl.textContent = "0";
    hideOverlay();
    if (hintEl) hintEl.style.opacity = "0.55";
  }

  function spawnSpark(anywhere) {
    var margin = 40;
    sparks.push({
      x: margin + Math.random() * (W - margin * 2),
      y: anywhere
        ? margin + Math.random() * (H - margin * 2)
        : -20 - Math.random() * 40,
      r: 5 + Math.random() * 4,
      pulse: Math.random() * Math.PI * 2,
      drift: (Math.random() - 0.5) * 20
    });
  }

  function spawnShadow(anywhere) {
    var size = 22 + Math.random() * 28;
    shadows.push({
      x: 30 + Math.random() * (W - 60),
      y: anywhere ? 40 + Math.random() * (H - 80) : -size - Math.random() * 80,
      r: size,
      vx: (Math.random() - 0.5) * 40,
      vy: 25 + Math.random() * 35,
      wobble: Math.random() * Math.PI * 2
    });
  }

  function showOverlay(title, msg) {
    overlayTitle.textContent = title;
    overlayMsg.textContent = msg;
    overlay.classList.remove("hidden");
  }

  function hideOverlay() {
    overlay.classList.add("hidden");
  }

  function setBest(n) {
    if (n <= best) return;
    best = n;
    bestEl.textContent = String(best);
    try {
      localStorage.setItem(BEST_KEY, String(best));
    } catch (e) {}
  }

  function burst(x, y, color, n) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 40 + Math.random() * 120;
      particles.push({
        x: x,
        y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.4 + Math.random() * 0.5,
        r: 1.5 + Math.random() * 2.5,
        color: color
      });
    }
  }

  function pointerPos(e) {
    if (e.touches && e.touches.length) {
      return { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
    return { x: e.clientX, y: e.clientY };
  }

  function onKey(e, down) {
    var k = e.key;
    if (
      k === "ArrowUp" ||
      k === "ArrowDown" ||
      k === "ArrowLeft" ||
      k === "ArrowRight" ||
      k === " " ||
      k === "Enter" ||
      k === "w" ||
      k === "a" ||
      k === "s" ||
      k === "d" ||
      k === "W" ||
      k === "A" ||
      k === "S" ||
      k === "D"
    ) {
      e.preventDefault();
    }
    keys[k] = down;
    if (!down) return;
    // Space / Enter — старт, пауза, повтор; стрелки/WASD тоже поднимают старт (геймпад Sanagi).
    var startKey =
      k === " " ||
      k === "Enter" ||
      k === "Spacebar" ||
      k === "Space" ||
      k === "ArrowUp" ||
      k === "ArrowDown" ||
      k === "ArrowLeft" ||
      k === "ArrowRight" ||
      k === "w" ||
      k === "a" ||
      k === "s" ||
      k === "d" ||
      k === "W" ||
      k === "A" ||
      k === "S" ||
      k === "D";
    if (!started || gameOver) {
      if (startKey) resetGame();
      return;
    }
    if (k === " " || k === "Enter" || k === "Spacebar" || k === "Space") {
      paused = !paused;
      if (paused) showOverlay("Paused", "Press Space or Enter to continue");
      else hideOverlay();
    }
  }

  window.addEventListener("keydown", function (e) {
    onKey(e, true);
  });
  window.addEventListener("keyup", function (e) {
    onKey(e, false);
  });

  canvas.addEventListener(
    "touchstart",
    function (e) {
      e.preventDefault();
      if (!started || gameOver) {
        resetGame();
        return;
      }
      if (paused) {
        paused = false;
        hideOverlay();
      }
      touchTarget = pointerPos(e);
    },
    { passive: false }
  );
  canvas.addEventListener(
    "touchmove",
    function (e) {
      e.preventDefault();
      touchTarget = pointerPos(e);
    },
    { passive: false }
  );
  canvas.addEventListener(
    "touchend",
    function (e) {
      e.preventDefault();
      touchTarget = null;
    },
    { passive: false }
  );
  canvas.addEventListener("mousedown", function (e) {
    if (!started || gameOver) {
      resetGame();
      return;
    }
    if (paused) {
      paused = false;
      hideOverlay();
    }
    touchTarget = pointerPos(e);
  });
  canvas.addEventListener("mousemove", function (e) {
    if (touchTarget) touchTarget = pointerPos(e);
  });
  canvas.addEventListener("mouseup", function () {
    touchTarget = null;
  });

  function wantDir() {
    var dx = 0;
    var dy = 0;
    if (keys.ArrowLeft || keys.a || keys.A) dx -= 1;
    if (keys.ArrowRight || keys.d || keys.D) dx += 1;
    if (keys.ArrowUp || keys.w || keys.W) dy -= 1;
    if (keys.ArrowDown || keys.s || keys.S) dy += 1;
    if (touchTarget) {
      dx = touchTarget.x - player.x;
      dy = touchTarget.y - player.y;
      var len = Math.hypot(dx, dy) || 1;
      if (len < 8) return { dx: 0, dy: 0 };
      dx /= len;
      dy /= len;
    } else if (dx || dy) {
      var l = Math.hypot(dx, dy);
      dx /= l;
      dy /= l;
    }
    return { dx: dx, dy: dy };
  }

  function update(dt) {
    if (!started || paused || gameOver) return;
    time += dt;
    var dir = wantDir();
    var accel = 520;
    var drag = 0.88;
    player.vx = player.vx * drag + dir.dx * accel * dt;
    player.vy = player.vy * drag + dir.dy * accel * dt;
    player.x += player.vx * dt;
    player.y += player.vy * dt;
    var m = player.r + 4;
    player.x = Math.max(m, Math.min(W - m, player.x));
    player.y = Math.max(m + 36, Math.min(H - m, player.y));

    var i;
    for (i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i];
      s.pulse += dt * 4;
      s.x += Math.sin(time * 1.2 + s.pulse) * s.drift * dt * 0.05;
      s.y += 12 * dt;
      if (s.y > H + 30) {
        sparks.splice(i, 1);
        spawnSpark(false);
        continue;
      }
      if (Math.hypot(s.x - player.x, s.y - player.y) < player.r + s.r) {
        score += 1;
        scoreEl.textContent = String(score);
        setBest(score);
        burst(s.x, s.y, "rgba(255,230,140,0.95)", 12);
        sparks.splice(i, 1);
        spawnSpark(false);
        if (score % 8 === 0) spawnShadow(false);
      }
    }

    var danger = 1 + Math.min(1.6, score * 0.04);
    for (i = shadows.length - 1; i >= 0; i--) {
      var sh = shadows[i];
      sh.wobble += dt * 2;
      sh.x += sh.vx * dt * danger + Math.sin(sh.wobble) * 18 * dt;
      sh.y += sh.vy * dt * danger;
      if (sh.y > H + sh.r + 20 || sh.x < -80 || sh.x > W + 80) {
        shadows.splice(i, 1);
        spawnShadow(false);
        continue;
      }
      if (Math.hypot(sh.x - player.x, sh.y - player.y) < player.r * 0.7 + sh.r * 0.72) {
        gameOver = true;
        burst(player.x, player.y, "rgba(180,210,255,0.9)", 22);
        setBest(score);
        showOverlay("Drift ended", "Score " + score + " · Space / Enter to retry");
      }
    }

    while (sparks.length < 5) spawnSpark(false);
    while (shadows.length < 3 + Math.floor(score / 12)) spawnShadow(false);

    for (i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
      if (p.life <= 0) particles.splice(i, 1);
    }
  }

  function drawBackground() {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#070918");
    g.addColorStop(0.45, "#0c1430");
    g.addColorStop(1, "#12102a");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    var vg = ctx.createRadialGradient(
      W * 0.5,
      H * 0.35,
      20,
      W * 0.5,
      H * 0.5,
      Math.max(W, H) * 0.75
    );
    vg.addColorStop(0, "rgba(60,120,200,0.12)");
    vg.addColorStop(1, "rgba(0,0,0,0.55)");
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, W, H);

    for (var i = 0; i < stars.length; i++) {
      var st = stars[i];
      var tw = 0.55 + 0.45 * Math.sin(time * 1.5 + st.tw);
      ctx.beginPath();
      ctx.fillStyle = "rgba(210,230,255," + st.a * tw + ")";
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawGlow(x, y, r, color) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  function draw() {
    drawBackground();

    var i;
    for (i = 0; i < shadows.length; i++) {
      var sh = shadows[i];
      drawGlow(sh.x, sh.y, sh.r * 1.8, "rgba(20,10,40,0.55)");
      ctx.beginPath();
      ctx.fillStyle = "rgba(12,8,28,0.92)";
      ctx.arc(sh.x, sh.y, sh.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.strokeStyle = "rgba(90,70,140,0.35)";
      ctx.lineWidth = 2;
      ctx.arc(sh.x, sh.y, sh.r * 0.85, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (i = 0; i < sparks.length; i++) {
      var s = sparks[i];
      var pulse = 1 + 0.18 * Math.sin(s.pulse);
      drawGlow(s.x, s.y, s.r * 5 * pulse, "rgba(255,210,90,0.35)");
      ctx.beginPath();
      ctx.fillStyle = "#ffe79a";
      ctx.arc(s.x, s.y, s.r * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "#fff8e0";
      ctx.arc(s.x - s.r * 0.2, s.y - s.r * 0.25, s.r * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }

    for (i = 0; i < particles.length; i++) {
      var p = particles[i];
      ctx.globalAlpha = Math.max(0, p.life * 1.4);
      ctx.beginPath();
      ctx.fillStyle = p.color;
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (started) {
      var glow = 28 + 6 * Math.sin(time * 5);
      drawGlow(player.x, player.y, glow, "rgba(140,220,255,0.45)");
      drawGlow(player.x, player.y, 14, "rgba(255,255,220,0.55)");
      ctx.beginPath();
      ctx.fillStyle = "#f5fbff";
      ctx.arc(player.x, player.y, player.r * 0.55, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "rgba(180,255,230,0.85)";
      ctx.ellipse(
        player.x - 8,
        player.y + 2,
        7,
        3.5,
        -0.5 + Math.sin(time * 12) * 0.25,
        0,
        Math.PI * 2
      );
      ctx.ellipse(
        player.x + 8,
        player.y + 2,
        7,
        3.5,
        0.5 - Math.sin(time * 12) * 0.25,
        0,
        Math.PI * 2
      );
      ctx.fill();
    }
  }

  function frame(ts) {
    if (!lastTs) lastTs = ts;
    var dt = Math.min(0.033, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }

  window.addEventListener("resize", resize);
  window.addEventListener("orientationchange", function () {
    setTimeout(resize, 80);
  });

  resize();
  showOverlay("Lantern Drift", "Collect the lights · dodge the shadows\nSpace / Enter or tap to begin");
  overlayMsg.innerHTML =
    "Collect the lights · dodge the shadows<br>Space / Enter or tap to begin";
  requestAnimationFrame(frame);
})();
