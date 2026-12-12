/* 上の「いま◯km」バー：ページ全体をママのマラソンに見立てる */
(function () {
  'use strict';
  var M = window.MAMA;
  var h = M.h;
  var FULL = 42.195;

  M.runbar = {
    init: function () {
      var bar = document.getElementById('runbar');
      if (!bar) return;
      var runner = h('span', { class: 'rb-runner', text: '🏃‍♀️' });
      var fill = h('span', { class: 'rb-fill' });
      var km = h('b', { class: 'rb-km', text: '0.0' });
      var label = h('span', { class: 'rb-text' }, km, h('span', { class: 'rb-unit', text: 'km' }));
      bar.appendChild(h('div', { class: 'rb-inner' },
        h('span', { class: 'rb-track' }, fill, runner, h('span', { class: 'rb-flag', text: '🏁' })),
        label
      ));

      var goal = false;
      var queued = false;
      function update() {
        queued = false;
        var doc = document.documentElement;
        var max = doc.scrollHeight - window.innerHeight;
        var p = max > 0 ? Math.min(Math.max(window.scrollY / max, 0), 1) : 0;
        bar.style.setProperty('--p', p.toFixed(4));
        var reached = p >= 0.995;
        if (reached) {
          label.textContent = 'GOAL! ' + FULL + 'km';
        } else {
          if (!km.isConnected) {
            label.textContent = '';
            label.appendChild(km);
            label.appendChild(h('span', { class: 'rb-unit', text: 'km' }));
          }
          km.textContent = (p * FULL).toFixed(1);
        }
        bar.classList.toggle('is-goal', reached);
        if (reached && !goal) {
          goal = true;
          M.fx.confetti({ count: 120 });
          M.sound.play('fanfare');
        }
      }
      window.addEventListener('scroll', function () {
        if (!queued) {
          queued = true;
          requestAnimationFrame(update);
        }
      }, { passive: true });
      window.addEventListener('resize', update);
      update();
    },
    show: function () {
      var bar = document.getElementById('runbar');
      if (bar) bar.classList.add('is-on');
    },
  };
})();
