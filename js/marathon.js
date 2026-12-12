/* 思い出マラソン 42.195km：縦のコース。スクロールに合わせてランナーが進み、ゴールでテープが切れる */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  /** 5 → "5km"、21.0975 → "21.0975km" */
  function kmText(km) {
    if (km === '' || km === null || km === undefined) return '';
    var n = Number(km);
    return isFinite(n) ? String(n) + 'km' : String(km);
  }

  function photo(path) {
    var item = M.media.item(path);
    if (!item) return null;
    var open = h('button', { class: 'tile-open', type: 'button', 'aria-label': (item.caption || '写真') + '：大きく見る' });
    open.addEventListener('click', function () {
      if (M.lightbox) M.lightbox.open([item], 0, open);
    });
    return h('figure', { class: 'cp-photo tile tile--' + item.type }, h('div', { class: 'tile-media' }, M.media.create(item)), open);
  }

  function checkpoint(p, i, n) {
    var cls = 'cp' + (i === 0 ? ' cp--start' : '') + (i === n - 1 ? ' cp--goal' : '');
    var km = kmText(p.km);
    var cardEl = h('div', { class: 'cp-card' },
      p.label ? h('p', { class: 'cp-label' }, M.text(p.label)) : null,
      p.title ? h('h3', { class: 'cp-title' }, M.text(p.title)) : null,
      p.text ? h('p', { class: 'cp-text' }, M.text(p.text)) : null,
      p.photo ? photo(p.photo) : null
    );
    M.reveal(cardEl);
    return h('li', { class: cls },
      km ? h('span', { class: 'cp-km', text: km }) : null,
      cardEl
    );
  }

  function track(course, trackEl, last, finishEl, onFinish) {
    var ticking = false;
    var done = false;
    function update() {
      ticking = false;
      var r = trackEl.getBoundingClientRect();
      var vh = window.innerHeight || document.documentElement.clientHeight || 1;
      var p = (vh * 0.55 - r.top) / Math.max(1, r.height);
      course.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(4));
    }
    function onScroll() {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();

    function finish() {
      if (done) return;
      done = true;
      course.classList.add('is-finished');
      onFinish();
    }
    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          finish();
          io.disconnect();
        }
      });
    }, { threshold: 0.5 });
    io.observe(last);
    io.observe(finishEl);
  }

  M.render.marathon = function (root) {
    var c = M.get('marathon', {});
    var points = (Array.isArray(c.points) ? c.points : []).filter(function (p) {
      return p && typeof p === 'object';
    });
    if (!points.length) return false;

    root.appendChild(M.head(c.title || '思い出マラソン 42.195km', c.lead));
    var runner = h('span', { class: 'runner', 'aria-hidden': 'true' }, h('span', { text: '🏃‍♀️' }));
    var list = h('ol', { class: 'cps' }, points.map(function (p, i) { return checkpoint(p, i, points.length); }));
    var tape = h('div', { class: 'tape', 'aria-hidden': 'true' }, h('span', { class: 'tape-l' }), h('span', { class: 'tape-r' }));
    var finishEl = h('div', { class: 'finish' },
      tape,
      h('p', { class: 'finish-text puffy' }, M.text(c.goal || '完走おめでとう！'))
    );
    var trackEl = h('div', { class: 'track' }, h('div', { class: 'road', 'aria-hidden': 'true' }, runner), list);
    var course = h('div', { class: 'course' }, trackEl, finishEl);
    root.appendChild(course);

    track(course, trackEl, list.lastChild, finishEl, function () {
      if (M.sound) M.sound.play('chime');
      if (M.fx && M.fx.confetti) {
        var r = tape.getBoundingClientRect();
        M.fx.confetti({ x: r.left + r.width / 2, y: r.top, count: 90, spread: 1.2, power: 0.8 });
      }
    });
  };
})();
