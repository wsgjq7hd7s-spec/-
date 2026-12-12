/* 2. ケーキ：ろうそくをタップ or 息で「ふーっ」→ オルゴール */
(function () {
  'use strict';
  var M = window.MAMA;
  var h = M.h;

  /** 音の大きさ（二乗平均の平方根） */
  M.rms = function (samples) {
    var sum = 0;
    for (var i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return samples.length ? Math.sqrt(sum / samples.length) : 0;
  };

  /**
   * 息の検出。最初の calibrateMs は周りの音の大きさ（静かな瞬間＝下から2割の値）を測る。
   * しきい値 = 周りの音 × factor を minThreshold〜maxThreshold の間におさめた値。
   * ・上限があるので、にぎやかな部屋でも、測っている間に吹いてしまっても、ちゃんと消せる
   * ・そのあと静かな瞬間があれば、周りの音の値を下げなおす（ゆっくり上げなおす）
   * しきい値を超える音が holdMs 続くたびに blow:true を1回返す。ready は測り終わったか。
   */
  function BlowDetector(opts) {
    var o = opts || {};
    this.calibrateMs = o.calibrateMs || 600;
    this.minThreshold = o.minThreshold || 0.08;
    this.maxThreshold = o.maxThreshold || 0.2;
    this.factor = o.factor || 3.2;
    this.holdMs = o.holdMs || 160;
    this.t = 0;
    this.samples = [];
    this.floor = null;
    this.threshold = null;
    this.over = 0;
  }
  BlowDetector.prototype.update = function (level, dtMs) {
    this.t += dtMs;
    if (this.t <= this.calibrateMs) {
      this.samples.push(level);
      return { wind: 0, blow: false, ready: false };
    }
    if (this.floor === null) {
      var s = this.samples.slice().sort(function (a, b) { return a - b; });
      this.floor = s.length ? s[Math.floor((s.length - 1) * 0.2)] : 0;
    } else if (level < this.floor) {
      this.floor = level;
    } else if (level < this.threshold) {
      this.floor += (level - this.floor) * Math.min(1, dtMs / 4000);
    }
    this.threshold = Math.min(this.maxThreshold, Math.max(this.minThreshold, this.floor * this.factor));
    var th = this.threshold;
    var wind = Math.min(Math.max((level - th * 0.5) / (th * 1.5), 0), 1);
    var blow = false;
    if (level >= th) {
      this.over += dtMs;
      if (this.over >= this.holdMs) {
        blow = true;
        this.over = 0;
      }
    } else {
      this.over = Math.max(0, this.over - dtMs * 2);
    }
    return { wind: wind, blow: blow, ready: true };
  };
  M.BlowDetector = BlowDetector;

  M.render.cake = function (root) {
    var c = M.get('cake', {});
    var count = Math.min(Math.max(parseInt(M.get('settings.candles', 5), 10) || 5, 1), 9);

    root.appendChild(M.head(c.title || 'ろうそくを ふーっ', c.hint));

    // ---- ケーキ ----
    var row = h('div', { class: 'candles' });
    var candles = [];
    for (var i = 0; i < count; i++) {
      var flame = h('button', { class: 'flame', type: 'button', 'aria-label': 'ろうそく ' + (i + 1) + ' の火を消す' },
        h('span', { class: 'flame-fire', 'aria-hidden': 'true' }));
      var candle = h('div', { class: 'candle' },
        h('span', { class: 'smoke', 'aria-hidden': 'true' }),
        flame,
        h('span', { class: 'wick', 'aria-hidden': 'true' }),
        h('span', { class: 'stick', 'aria-hidden': 'true' }));
      candle.classList.add('c' + (i % 5));
      candle.style.setProperty('--d', (i * -0.37).toFixed(2) + 's');
      (function (cd) {
        flame.addEventListener('click', function () { blowOut(cd); });
      })(candle);
      candles.push(candle);
      row.appendChild(candle);
    }
    var notes = h('div', { class: 'cake-notes', 'aria-hidden': 'true' },
      ['♪', '♫', '♪', '♬', '♪', '♫'].map(function (n, k) {
        var s = h('span', { text: n });
        s.style.setProperty('--k', String(k));
        return s;
      }));
    var cake = h('div', { class: 'cake' },
      notes,
      row,
      h('div', { class: 'tier tier--top', 'aria-hidden': 'true' }),
      h('div', { class: 'tier tier--bottom', 'aria-hidden': 'true' },
        h('span', { class: 'berry' }), h('span', { class: 'berry' }), h('span', { class: 'berry' }), h('span', { class: 'berry' })),
      h('div', { class: 'plate', 'aria-hidden': 'true' })
    );
    if (count >= 7) cake.classList.add('is-many');

    // ---- 操作 ----
    var micBtn = h('button', { class: 'btn cake-mic', type: 'button' },
      h('span', { class: 'mic-icon', 'aria-hidden': 'true', text: '🎤' }),
      h('span', { class: 'mic-label', text: c.micButton || '息でふーっ' }));
    var meter = h('div', { class: 'cake-meter', hidden: true, 'aria-hidden': 'true' }, h('span'));
    var note = h('p', { class: 'cake-note', 'aria-live': 'polite' });
    var relight = h('button', { class: 'btn btn--ghost btn--small cake-relight', type: 'button', text: c.relight || 'もう一回つける' });
    var done = h('div', { class: 'cake-done', hidden: true },
      h('p', { class: 'cake-done-title puffy', text: c.doneTitle || 'おめでとう！' }),
      c.done ? h('p', { class: 'cake-done-msg' }, M.text(c.done)) : null,
      relight);

    root.appendChild(h('div', { class: 'cake-stage' }, cake));
    root.appendChild(h('div', { class: 'cake-controls' }, micBtn, meter, note));
    root.appendChild(done);

    // ---- 動き ----
    var mic = null;

    function lit() { return candles.filter(function (cd) { return !cd.classList.contains('is-out'); }); }

    function blowOut(cd) {
      if (cd.classList.contains('is-out')) return;
      cd.classList.add('is-out');
      M.sound.play('puff');
      if (lit().length === 0) finish();
    }

    var song = 0; // 何回目のオルゴールか（古いオルゴールの「終わった」を無視するため）
    function finish() {
      stopMic();
      done.hidden = false;
      cake.classList.add('is-singing');
      var r = cake.getBoundingClientRect();
      M.fx.confetti({ x: r.left + r.width / 2, y: r.top + r.height * 0.3, count: 160, spread: 2 });
      M.fx.hearts(r.left + r.width / 2, r.top + r.height * 0.4, 14);
      var mine = ++song;
      M.sound.birthday().then(function () {
        if (mine === song) cake.classList.remove('is-singing');
      });
    }

    function relightAll() {
      stopMic();
      song++;
      if (M.sound.stopMelody) M.sound.stopMelody();
      candles.forEach(function (cd) { cd.classList.remove('is-out'); });
      done.hidden = true;
      cake.classList.remove('is-singing');
      note.textContent = '';
      M.sound.play('pop');
    }

    function stopMic() {
      if (!mic) return;
      mic.stop = true;
      try { mic.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { /* 何もしない */ }
      try { if (mic.ctx && mic.ctx.close) mic.ctx.close(); } catch (e) { /* 何もしない */ }
      mic = null;
      cake.style.setProperty('--wind', '0');
      meter.hidden = true;
      micBtn.disabled = false;
      micBtn.classList.remove('is-listening');
    }

    function micFailed() {
      stopMic();
      note.textContent = c.micNotAvailable || 'マイクが使えないみたい。火をタップして消してね';
    }

    function startMic() {
      if (mic) return;
      if (lit().length === 0) relightAll();
      var md = navigator.mediaDevices;
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!md || !md.getUserMedia || !AC) {
        micFailed();
        return;
      }
      micBtn.disabled = true;
      md.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } })
        .then(function (stream) {
          var ctx = new AC();
          if (ctx.resume) ctx.resume();
          var analyser = ctx.createAnalyser();
          analyser.fftSize = 1024;
          ctx.createMediaStreamSource(stream).connect(analyser);
          mic = { stream: stream, ctx: ctx, stop: false };
          var det = new BlowDetector();
          var floats = new Float32Array(analyser.fftSize);
          var bytes = new Uint8Array(analyser.fftSize);
          var started = performance.now();
          var last = started;
          micBtn.classList.add('is-listening');
          meter.hidden = false;
          // 周りの音を測っている間は「じゅんび中」。測り終わってから「ふーっ！」と出す
          note.textContent = c.micPreparing || 'じゅんび中…';
          var asked = false;
          (function loop(now) {
            if (!mic || mic.stop) return;
            if (analyser.getFloatTimeDomainData) analyser.getFloatTimeDomainData(floats);
            else {
              analyser.getByteTimeDomainData(bytes);
              for (var k = 0; k < bytes.length; k++) floats[k] = (bytes[k] - 128) / 128;
            }
            var res = det.update(M.rms(floats), now - last);
            last = now;
            if (res.ready && !asked) {
              asked = true;
              note.textContent = c.micListening || 'ふーっ！ と息をふきかけてね';
            }
            cake.style.setProperty('--wind', res.wind.toFixed(3));
            meter.style.setProperty('--wind', res.wind.toFixed(3));
            if (res.blow) {
              var rest = lit();
              if (rest.length) blowOut(rest[(Math.random() * rest.length) | 0]);
            }
            if (now - started > 20000) {
              stopMic();
              note.textContent = c.hint || '';
              return;
            }
            requestAnimationFrame(loop);
          })(performance.now());
        })
        .catch(micFailed);
    }

    micBtn.addEventListener('click', function () {
      M.sound.unlock();
      startMic();
    });
    relight.addEventListener('click', relightAll);

    M.cake = { relight: relightAll };
    M.reveal(cake);
    return true;
  };
})();
