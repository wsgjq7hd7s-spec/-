/* ママへの 元気の処方箋：家族ごとの薬袋 → タップで処方箋が出てくる */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  function row(label, value) {
    return h('div', { class: 'rx-row' }, h('dt', { text: label }), h('dd', {}, M.text(value || '')));
  }

  function card(c, it, i, id, patient) {
    var from = it.from || '';
    return h('article', { class: 'rx', id: id, 'aria-label': (from ? from + 'からの' : '') + (c.rxTitle || '処方箋') },
      h('header', { class: 'rx-head' },
        h('p', { class: 'rx-title', text: c.rxTitle || '処方箋' }),
        h('p', { class: 'rx-no', text: 'No. ' + (i + 1) })
      ),
      h('dl', { class: 'rx-meta' },
        row('患者氏名', patient),
        c.date ? row('処方日', c.date) : null
      ),
      h('div', { class: 'rx-body' },
        h('p', { class: 'rx-rp', 'aria-hidden': 'true', text: 'Rp.' }),
        h('dl', { class: 'rx-drug' },
          it.medicine ? row('薬品名', it.medicine) : null,
          it.dose ? row('用法・用量', it.dose) : null,
          it.effect ? row('効能・効果', it.effect) : null
        )
      ),
      it.message
        ? h('div', { class: 'rx-msg' },
          h('p', { class: 'rx-msg-text' }, M.text(it.message)),
          from ? h('p', { class: 'rx-from' }, h('span', { text: 'from ' }), M.text(from)) : null
        )
        : null,
      h('footer', { class: 'rx-foot' },
        h('p', { class: 'rx-pharmacy' }, M.text(c.pharmacy || '')),
        h('span', { class: 'rx-stamp', 'aria-hidden': 'true', text: c.getWell || 'お大事に' })
      ),
      h('button', { class: 'rx-close btn btn--ghost btn--small', type: 'button', text: c.close || 'とじる' })
    );
  }

  function bag(c, it, i, id, patient) {
    var from = it.from || '';
    return h('button', {
      class: 'bag bag--' + (i % 4),
      type: 'button',
      'aria-expanded': 'false',
      'aria-controls': id,
      'aria-label': (from ? from.replace(/[【】]/g, '') + 'からの' : '') + '薬袋をあける',
    },
      h('span', { class: 'bag-lip', 'aria-hidden': 'true' }),
      h('span', { class: 'bag-band', text: c.bagLabel || '内服薬' }),
      h('span', { class: 'bag-name' }, h('small', { text: 'お名前' }), h('b', {}, M.text(patient))),
      from ? h('span', { class: 'bag-from' }, h('small', { text: 'from' }), h('b', {}, M.text(from))) : null,
      h('span', { class: 'bag-shop' }, M.text(c.pharmacy || '')),
      h('span', { class: 'bag-tap', 'aria-hidden': 'true', text: c.tapHint || 'タップしてあける' })
    );
  }

  M.render.kusuri = function (root) {
    var c = M.get('kusuri', {});
    var items = (Array.isArray(c.items) ? c.items : []).filter(function (it) {
      return it && typeof it === 'object';
    });
    if (!items.length) return false;
    var patient = c.patient || (M.get('mama.name', 'ママ') + ' 様');

    root.appendChild(M.head(c.title || 'ママへの 元気の処方箋', c.lead));
    var grid = h('div', { class: 'rx-grid' + (items.length === 1 ? ' is-single' : '') });
    var wraps = [];

    function setOpen(target) {
      wraps.forEach(function (w) {
        var on = w === target;
        w.el.classList.toggle('is-open', on);
        w.bag.setAttribute('aria-expanded', on ? 'true' : 'false');
        w.rx.hidden = !on;
      });
    }

    items.forEach(function (it, i) {
      var id = 'rx-' + i;
      var b = bag(c, it, i, id, patient);
      var rx = card(c, it, i, id, patient);
      rx.hidden = true;
      // 2列の並びで、ひらいた処方箋はその段のすぐ下に出る
      var line = Math.floor(i / 2);
      b.style.order = String(line * 2);
      rx.style.order = String(line * 2 + 1);
      var w = { el: h('div', { class: 'rx-wrap rx--' + (i % 4) }, b, rx), bag: b, rx: rx };
      wraps.push(w);
      grid.appendChild(w.el);

      b.addEventListener('click', function () {
        if (w.el.classList.contains('is-open')) {
          setOpen(null);
          return;
        }
        setOpen(w);
        if (M.sound) M.sound.play('paper');
        var r = b.getBoundingClientRect();
        if (M.fx && M.fx.hearts) M.fx.hearts(r.left + r.width / 2, r.top + r.height * 0.3, 10);
        if (rx.scrollIntoView) {
          try {
            rx.scrollIntoView({ block: 'nearest', behavior: M.reduced() ? 'auto' : 'smooth' });
          } catch (e) { /* 古いブラウザ */ }
        }
      });
      rx.querySelector('.rx-close').addEventListener('click', function () {
        setOpen(null);
        b.focus();
      });
    });

    M.reveal(grid);
    root.appendChild(grid);
  };
})();
