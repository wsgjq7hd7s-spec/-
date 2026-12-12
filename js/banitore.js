/* 今日のバニトレ カウンター：タップで +1、日付ごとに保存、合計も表示 */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;
  var TOTAL = 'mama-banitore-total';

  function num(v) {
    var n = parseInt(v, 10);
    return isFinite(n) && n > 0 ? n : 0;
  }

  function keyOf() {
    return 'mama-banitore-' + M.todayKey();
  }

  M.render.banitore = function (root) {
    var c = M.get('banitore', {});
    var goal = Math.max(1, num(c.goal) || 30);
    var unit = c.unit || '回';
    var miles = c.milestones && typeof c.milestones === 'object' ? c.milestones : {};
    var dayKey = keyOf();
    var count = num(M.store.get(dayKey, 0));
    var total = Math.max(num(M.store.get(TOTAL, 0)), count);

    root.appendChild(M.head(c.title || '今日のバニトレ カウンター', c.lead));

    var countEl = h('span', { class: 'bt-count', text: String(count) });
    var ring = h('div', { class: 'bt-ring' },
      h('p', { class: 'bt-num' }, countEl, h('span', { class: 'bt-unit', text: unit })),
      h('p', { class: 'bt-goal', text: (c.goalLabel || '目標') + ' ' + goal + unit })
    );
    var button = h('button', { class: 'bt-button', type: 'button', 'aria-label': (c.button || 'ぴょん！') + '（1回ふやす）' },
      h('span', { class: 'bt-button-text', text: c.button || 'ぴょん！' })
    );
    var msg = h('p', { class: 'bt-msg', 'aria-live': 'polite' });
    var totalEl = h('p', { class: 'bt-total' });
    var reset = h('button', { class: 'bt-reset btn btn--ghost btn--small', type: 'button', text: c.reset || '今日の回数を0にもどす' });

    function paint() {
      countEl.textContent = String(count);
      ring.style.setProperty('--p', String(Math.min(1, count / goal)));
      ring.classList.toggle('is-done', count >= goal);
      totalEl.textContent = '';
      totalEl.appendChild(h('span', { text: c.total || 'これまでの合計' }));
      totalEl.appendChild(h('b', { text: String(total) }));
      totalEl.appendChild(h('span', { text: unit }));
    }

    function say(text) {
      msg.textContent = text || '';
      msg.classList.remove('is-pop');
      if (text) {
        void msg.offsetWidth;
        msg.classList.add('is-pop');
      }
    }

    // 日付が変わっていたら、今日の分は 0 から
    function rollover() {
      var k = keyOf();
      if (k !== dayKey) {
        dayKey = k;
        count = num(M.store.get(dayKey, 0));
        say('');
        paint();
      }
    }

    function burst(kind) {
      var r = button.getBoundingClientRect();
      var x = r.left + r.width / 2;
      var y = r.top + r.height / 2;
      if (kind === 'goal' && M.fx && M.fx.confetti) M.fx.confetti({ x: x, y: y, count: 120, spread: 1.4 });
      else if (M.fx && M.fx.hearts) M.fx.hearts(x, y, 12);
    }

    button.addEventListener('click', function () {
      rollover();
      count += 1;
      total += 1;
      M.store.set(dayKey, count);
      M.store.set(TOTAL, total);
      paint();

      if (!M.reduced()) {
        button.classList.remove('is-boing');
        void button.offsetWidth;
        button.classList.add('is-boing');
        var plus = h('span', { class: 'bt-plus', 'aria-hidden': 'true', text: '+1' });
        button.appendChild(plus);
        setTimeout(function () {
          if (plus.parentNode) plus.parentNode.removeChild(plus);
        }, 900);
      }

      var m = miles[count];
      if (count === goal) {
        say(m || c.goalDone || '今日の目標たっせい！');
        burst('goal');
        if (M.sound) M.sound.play('fanfare');
      } else if (m) {
        say(m);
        burst('milestone');
        if (M.sound) M.sound.play('chime');
      } else {
        if (count % 10 === 0) say(String(c.cheer || '{n}回！ナイスぴょん！').replace('{n}', count));
        if (M.sound) M.sound.play('boing');
      }
    });

    reset.addEventListener('click', function () {
      rollover();
      var ok = false;
      try { ok = window.confirm(c.resetConfirm || '今日の回数を0にもどしてもいい？'); } catch (e) { ok = false; }
      if (!ok) return;
      total = Math.max(0, total - count);
      count = 0;
      M.store.set(dayKey, 0);
      M.store.set(TOTAL, total);
      say('');
      paint();
    });

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) rollover();
    });

    paint();
    var box = h('div', { class: 'bt' }, ring, button, msg, totalEl, reset);
    M.reveal(box);
    root.appendChild(box);
  };
})();
