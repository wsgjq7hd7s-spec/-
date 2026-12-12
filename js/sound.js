/* 効果音とオルゴール（Web Audio でその場で作る音。音声ファイルは使わない） */
(function () {
  'use strict';
  var M = window.MAMA;
  var KEY = 'mama-sound';
  var ctx = null;
  var master = null;
  var melodyBus = null; // いま鳴っているオルゴールの通り道（止めるときはここを絞る）
  var VOLUME = 0.55;
  var on = M.store.get(KEY, M.get('settings.sound', true) !== false);

  function ensure() {
    if (ctx) return ctx;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = on ? VOLUME : 0;
      master.connect(ctx.destination);
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function ready() {
    return on && ensure() && ctx.state !== 'closed';
  }

  // スマホをロックしたり別のアプリに行くと、音が一時停止のままになることがある → 起こす
  function wake() {
    if (!ctx || ctx.state === 'running' || ctx.state === 'closed' || !ctx.resume) return;
    try {
      var p = ctx.resume();
      if (p && p.catch) p.catch(function () { /* 次のタップでまた起こす */ });
    } catch (e) { /* 気にしない */ }
  }

  // 音量をなめらかに変える（ブツッと鳴らないように）
  function fade(param, value) {
    try {
      var now = ctx.currentTime;
      param.cancelScheduledValues(now);
      param.setValueAtTime(param.value, now);
      param.linearRampToValueAtTime(value, now + 0.06);
    } catch (e) {
      param.value = value;
    }
  }

  function stopMelody() {
    var bus = melodyBus;
    melodyBus = null;
    if (!bus || !ctx) return;
    fade(bus.gain, 0);
    setTimeout(function () {
      try { bus.disconnect(); } catch (e) { /* もう外れている */ }
    }, 300);
  }

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // オルゴールの音色：基音＋倍音、すぐ鳴ってゆっくり消える
  function bell(freq, t, dur, vol, out) {
    var g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.22, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(out || master);
    [[1, 1], [2, 0.32], [3.01, 0.12], [4.2, 0.05]].forEach(function (pt) {
      var o = ctx.createOscillator();
      var og = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = freq * pt[0];
      og.gain.value = pt[1];
      o.connect(og);
      og.connect(g);
      o.start(t);
      o.stop(t + dur + 0.05);
    });
  }

  function tone(type, f0, f1, t, dur, vol) {
    var o = ctx.createOscillator();
    var g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function noise(t, dur, vol, filterType, freq) {
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buf.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource();
    src.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = filterType;
    f.frequency.value = freq;
    var g = ctx.createGain();
    g.gain.value = vol;
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start(t);
  }

  var SOUNDS = {
    open: function (t) {
      noise(t, 0.12, 0.5, 'bandpass', 1800);
      [72, 76, 79, 84, 88].forEach(function (n, i) { bell(midi(n + 12), t + 0.05 + i * 0.07, 0.9, 0.16); });
    },
    pop: function (t) { tone('sine', 900, 260, t, 0.12, 0.3); },
    puff: function (t) { noise(t, 0.35, 0.45, 'lowpass', 900); },
    boing: function (t) { tone('sine', 520, 820, t, 0.14, 0.22); },
    chime: function (t) {
      bell(midi(88), t, 1.0, 0.16);
      bell(midi(95), t + 0.09, 1.2, 0.13);
    },
    fanfare: function (t) {
      [72, 76, 79].forEach(function (n, i) { bell(midi(n + 12), t + i * 0.11, 1.0, 0.16); });
      [72, 76, 79, 84].forEach(function (n) { bell(midi(n + 12), t + 0.4, 1.6, 0.1); });
    },
    paper: function (t) { noise(t, 0.18, 0.25, 'highpass', 2500); },
  };

  // 「Happy Birthday to You」のメロディ（拍の長さ）。1オクターブ上のオルゴールで鳴らす
  var MELODY = [
    [67, 0.75], [67, 0.25], [69, 1], [67, 1], [72, 1], [71, 2],
    [67, 0.75], [67, 0.25], [69, 1], [67, 1], [74, 1], [72, 2],
    [67, 0.75], [67, 0.25], [79, 1], [76, 1], [72, 1], [71, 1], [69, 2],
    [77, 0.75], [77, 0.25], [76, 1], [72, 1], [74, 1], [72, 3],
  ];

  M.sound = {
    /** タップの中で呼ぶ（スマホは最初のタップで音が使えるようになる） */
    unlock: function () {
      if (!ensure()) return;
      wake();
      try {
        // iPhone の古い Safari 向け：無音を一度鳴らす
        var b = ctx.createBuffer(1, 1, 22050);
        var s = ctx.createBufferSource();
        s.buffer = b;
        s.connect(ctx.destination);
        s.start(0);
      } catch (e) { /* 気にしない */ }
    },
    isOn: function () { return !!on; },
    setOn: function (value) {
      on = !!value;
      M.store.set(KEY, on);
      // 鳴っている途中の音（オルゴールも）も、すぐに消す／戻す
      if (master) fade(master.gain, on ? VOLUME : 0);
    },
    play: function (name) {
      if (!ready() || !SOUNDS[name]) return;
      wake();
      try { SOUNDS[name](ctx.currentTime + 0.01); } catch (e) { /* 音は鳴らなくても先に進む */ }
    },
    /** オルゴールのハッピーバースデー。鳴り終わる頃に resolve（前のオルゴールは止める） */
    birthday: function () {
      var beat = 60 / 132;
      var total = MELODY.reduce(function (s, n) { return s + n[1]; }, 0) * beat;
      stopMelody();
      if (ready()) {
        wake();
        try {
          melodyBus = ctx.createGain();
          melodyBus.connect(master);
          var t = ctx.currentTime + 0.05;
          MELODY.forEach(function (n) {
            bell(midi(n[0] + 12), t, Math.max(n[1] * beat * 1.8, 0.9), 0.2, melodyBus);
            t += n[1] * beat;
          });
        } catch (e) { /* 鳴らなくても先に進む */ }
      }
      return new Promise(function (resolve) { setTimeout(resolve, total * 1000); });
    },
    /** オルゴールを止める（ろうそくをつけ直したとき） */
    stopMelody: stopMelody,
  };

  /** 右下の音のON/OFFボタン */
  M.soundToggle = {
    init: function () {
      var btn = document.getElementById('sound-toggle');
      if (!btn) return;
      function paint() {
        btn.setAttribute('aria-pressed', on ? 'true' : 'false');
        btn.setAttribute('aria-label', on ? '音を消す' : '音を出す');
        btn.textContent = on ? '🔊' : '🔈';
        btn.classList.toggle('is-off', !on);
      }
      btn.addEventListener('click', function () {
        M.sound.setOn(!on);
        if (on) {
          M.sound.unlock();
          M.sound.play('chime');
        }
        paint();
      });
      paint();
    },
  };
})();
