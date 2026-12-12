/* キラキラ・紙吹雪・ハート（canvas 1枚で描く。粒が無いときは止まる） */
(function () {
  'use strict';
  var M = window.MAMA;
  var COLORS = ['#ff5c9a', '#ff9ec4', '#ffc8dd', '#dccbff', '#bdefd9', '#fff0a8', '#cfe8ff', '#ffc94d', '#ffffff'];
  var MAX = 420;
  var canvas, ctx, dpr = 1, w = 0, h = 0;
  var parts = [];
  var running = false;
  var last = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function add(p) {
    if (parts.length >= MAX) parts.shift();
    parts.push(p);
    if (!running) {
      running = true;
      last = performance.now();
      requestAnimationFrame(tick);
    }
  }

  function star(c, r) {
    // 4つの角のキラッ ✦
    c.beginPath();
    c.moveTo(0, -r);
    c.quadraticCurveTo(r * 0.18, -r * 0.18, r, 0);
    c.quadraticCurveTo(r * 0.18, r * 0.18, 0, r);
    c.quadraticCurveTo(-r * 0.18, r * 0.18, -r, 0);
    c.quadraticCurveTo(-r * 0.18, -r * 0.18, 0, -r);
    c.fill();
  }

  function heart(c, r) {
    c.beginPath();
    c.moveTo(0, r * 0.35);
    c.bezierCurveTo(-r * 1.1, -r * 0.35, -r * 0.55, -r * 1.15, 0, -r * 0.45);
    c.bezierCurveTo(r * 0.55, -r * 1.15, r * 1.1, -r * 0.35, 0, r * 0.35);
    c.fill();
  }

  function tick(now) {
    var dt = Math.min((now - last) / 1000, 0.05);
    last = now;
    ctx.clearRect(0, 0, w, h);
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life += dt;
      if (p.life >= p.max) {
        parts.splice(i, 1);
        continue;
      }
      p.vx *= 1 - p.drag * dt;
      p.vy = p.vy * (1 - p.drag * dt) + p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      var k = p.life / p.max;
      var alpha = k < 0.75 ? 1 : 1 - (k - 0.75) / 0.25;
      ctx.save();
      ctx.globalAlpha = Math.max(alpha, 0);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (p.shape === 'star') star(ctx, p.size * (p.twinkle ? 0.7 + 0.3 * Math.sin(p.life * 18) : 1));
      else if (p.shape === 'heart') heart(ctx, p.size);
      else if (p.shape === 'dot') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // 紙吹雪：くるくる回って見える長方形
        ctx.scale(1, Math.cos(p.life * p.flip));
        ctx.fillRect(-p.size, -p.size * 0.45, p.size * 2, p.size * 0.9);
      }
      ctx.restore();
    }
    if (parts.length) requestAnimationFrame(tick);
    else {
      running = false;
      ctx.clearRect(0, 0, w, h);
    }
  }

  M.fx = {
    init: function () {
      canvas = document.getElementById('fx-canvas');
      if (!canvas || !canvas.getContext) return;
      ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      // タップした場所にキラキラ
      document.addEventListener('pointerdown', function (e) {
        if (e.isPrimary === false) return;
        M.fx.sparkle(e.clientX, e.clientY);
      }, { passive: true });
    },

    /** タップした場所のキラキラ */
    sparkle: function (x, y, n) {
      if (!ctx || M.reduced()) return;
      var count = n || 14;
      for (var i = 0; i < count; i++) {
        var a = (Math.PI * 2 * i) / count + rand(-0.2, 0.2);
        var sp = rand(90, 260);
        add({
          x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          g: 120, drag: 3.2, life: 0, max: rand(0.45, 0.8),
          size: i % 3 === 0 ? rand(5, 8) : rand(2, 3.2),
          shape: i % 3 === 0 ? 'star' : 'dot', twinkle: true,
          rot: rand(0, 1), vr: rand(-3, 3), color: pick(['#ffffff', '#fff0a8', '#ff9ec4', '#ffc94d', '#ff5c9a']),
        });
      }
    },

    /** 紙吹雪。x, y を省くと画面の上からふってくる */
    confetti: function (opts) {
      if (!ctx || M.reduced()) return;
      var o = opts || {};
      var count = o.count || 140;
      var power = o.power || 1;
      var fromTop = typeof o.x !== 'number';
      for (var i = 0; i < count; i++) {
        var shape = i % 7 === 0 ? 'heart' : i % 5 === 0 ? 'star' : i % 3 === 0 ? 'dot' : 'rect';
        var p = {
          life: 0, max: rand(2.2, 3.6), g: rand(260, 420), drag: 1.1,
          size: shape === 'rect' ? rand(5, 8) : shape === 'dot' ? rand(3, 4.5) : rand(6, 9),
          shape: shape, rot: rand(0, Math.PI * 2), vr: rand(-6, 6), flip: rand(4, 10),
          color: pick(COLORS),
        };
        if (fromTop) {
          p.x = rand(0, w);
          p.y = rand(-h * 0.25, -10);
          p.vx = rand(-60, 60);
          p.vy = rand(40, 160);
          p.g = rand(90, 160);
        } else {
          var spread = o.spread || 1.6;
          var a = -Math.PI / 2 + rand(-spread / 2, spread / 2);
          var sp = rand(380, 900) * power;
          p.x = o.x;
          p.y = o.y;
          p.vx = Math.cos(a) * sp;
          p.vy = Math.sin(a) * sp;
        }
        add(p);
      }
    },

    /** ハートがふわっと上る */
    hearts: function (x, y, n) {
      if (!ctx || M.reduced()) return;
      var count = n || 12;
      for (var i = 0; i < count; i++) {
        add({
          x: x + rand(-30, 30), y: y + rand(-10, 10), vx: rand(-70, 70), vy: rand(-260, -120),
          g: -40, drag: 1.4, life: 0, max: rand(1.1, 1.8), size: rand(7, 13),
          shape: 'heart', rot: rand(-0.4, 0.4), vr: rand(-1, 1),
          color: pick(['#ff5c9a', '#ff9ec4', '#e8357a', '#ffc8dd', '#ffffff']),
        });
      }
    },
  };
})();
