/* 手紙：封筒（ハートのシール）をタップ → 便箋が出て一文字ずつ → 最後に差出人 */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  // 絵文字や濁点つきの文字も「1文字」として扱う（core.js の M.chars）
  var chars = M.chars;

  /**
   * el に text を一文字ずつ書く。「。！？」のあとは 6 倍、「、」は 3 倍、改行は 8 倍待つ。
   * 動きを控えめにする設定なら、すぐに全文。戻り値の skip() で全文を出して終わる。
   */
  M.typewriter = function (el, text, opts) {
    var o = opts || {};
    var speed = o.speed > 0 ? o.speed : 45;
    var onDone = typeof o.onDone === 'function' ? o.onDone : function () {};
    var source = String(text === null || text === undefined ? '' : text);
    var steps = [];
    source.split(/(【[^】]*】)/).forEach(function (part, segIndex) {
      if (!part) return;
      var mark = /^【[^】]*】$/.test(part);
      chars(part).forEach(function (ch) {
        steps.push({ ch: ch, mark: mark, seg: segIndex });
      });
    });

    var i = 0;
    var timer = null;
    var finished = false;
    var container = el;
    var currentSeg = -1;

    function put(step) {
      if (step.seg !== currentSeg) {
        currentSeg = step.seg;
        container = step.mark ? el.appendChild(h('mark', { class: 'todo' })) : el;
      }
      if (step.ch === '\n') {
        container.appendChild(document.createElement('br'));
        return;
      }
      var last = container.lastChild;
      if (last && last.nodeType === 3) last.data += step.ch;
      else container.appendChild(document.createTextNode(step.ch));
    }

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      el.classList.remove('is-typing');
      onDone();
    }

    function tick() {
      if (i >= steps.length) {
        finish();
        return;
      }
      var step = steps[i++];
      put(step);
      var wait = speed;
      if (step.ch === '\n') wait = speed * 8;
      else if (/^[。！？!?]$/.test(step.ch)) wait = speed * 6;
      else if (/^[、，,]$/.test(step.ch)) wait = speed * 3;
      timer = setTimeout(tick, wait);
    }

    function skip() {
      if (finished) return;
      clearTimeout(timer);
      el.textContent = '';
      el.appendChild(M.text(source));
      finish();
    }

    el.textContent = '';
    if (M.reduced() || !steps.length) {
      skip();
    } else {
      el.classList.add('is-typing');
      timer = setTimeout(tick, speed);
    }
    return { skip: skip };
  };

  M.render.letter = function (root) {
    var c = M.get('letter', {});
    if (!c.body && !c.from) return false;

    var envelope = h('button', {
      class: 'envelope',
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': 'letter-paper',
      'aria-label': (c.envelope || 'ママへ').replace(/[【】]/g, '') + '：手紙をひらく',
    },
      // ボタンそのものは動かさず、中の封筒の絵だけをふわふわさせる
      h('span', { class: 'env-body', 'aria-hidden': 'true' },
        h('span', { class: 'env-back' }),
        h('span', { class: 'env-flap' }),
        h('span', { class: 'env-peek' }),
        h('span', { class: 'env-front' }),
        h('span', { class: 'env-to' }, M.text(c.envelope || 'ママへ')),
        h('span', { class: 'env-seal', text: '♥' })
      )
    );
    var stage = h('div', { class: 'env-stage' },
      envelope,
      h('p', { class: 'env-hint' }, M.text(c.hint || 'タップしてひらいてね'))
    );

    // 画面の文字は一文字ずつ。読み上げ用には全文を別に置いておく
    var body = h('div', { class: 'letter-body', 'aria-hidden': 'true' });
    var from = h('p', { class: 'letter-from', hidden: true }, M.text(c.from || ''));
    var skipBtn = h('button', { class: 'letter-skip btn btn--ghost btn--small', type: 'button', text: c.skip || 'ぜんぶ表示' });
    var paper = h('div', { class: 'paper', id: 'letter-paper', tabindex: '-1', hidden: true },
      c.to ? h('p', { class: 'letter-to' }, M.text(c.to)) : null,
      body,
      h('div', { class: 'sr-only' }, M.text(c.body || '')),
      from,
      skipBtn
    );
    root.appendChild(stage);
    root.appendChild(paper);

    var writer = null;
    function done() {
      from.hidden = false;
      var hadFocus = document.activeElement === skipBtn;
      skipBtn.hidden = true;
      if (hadFocus) paper.focus();
    }
    skipBtn.addEventListener('click', function () {
      if (writer) writer.skip();
    });

    envelope.addEventListener('click', function () {
      if (root.classList.contains('is-open')) return;
      var quick = M.reduced();
      root.classList.add('is-open');
      envelope.setAttribute('aria-expanded', 'true');
      if (M.sound) M.sound.play('paper');
      function show() {
        stage.hidden = true;
        paper.hidden = false;
        try { paper.focus({ preventScroll: true }); } catch (e) { paper.focus(); }
        try {
          paper.scrollIntoView({ block: 'start', behavior: quick ? 'auto' : 'smooth' });
        } catch (e) { /* 古いブラウザ */ }
        var r = paper.getBoundingClientRect();
        if (M.fx && M.fx.hearts) M.fx.hearts(r.left + r.width / 2, Math.max(60, r.top + 30), 14);
        writer = M.typewriter(body, c.body || '', { speed: 70, onDone: done });
      }
      // 動き控えめの設定なら、待たずにすぐ手紙を見せる
      if (quick) show();
      else setTimeout(show, 1000);
    });
  };
})();
