/* ママごはん ベスト5（喫茶店のメニュー表）＋ ママ弁当（横スクロール） */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  function menu(c, items) {
    var list = h('ol', { class: 'menu-list' },
      items.map(function (it, i) {
        return h('li', { class: 'menu-item' + (i === 0 ? ' is-first' : '') },
          h('span', { class: 'menu-rank' },
            i === 0 ? h('span', { class: 'crown', 'aria-hidden': 'true', text: '👑' }) : null,
            h('span', { class: 'menu-no', text: String(i + 1) }),
            h('span', { class: 'sr-only', text: '位' })
          ),
          h('div', { class: 'menu-body' },
            h('p', { class: 'menu-name' }, M.text(it.name || '')),
            it.comment ? h('p', { class: 'menu-comment' }, M.text(it.comment)) : null
          )
        );
      })
    );
    var card = h('div', { class: 'menu' },
      h('p', { class: 'menu-shop' }, h('span', { text: c.shop || "MAMA'S KITCHEN" })),
      c.note ? h('p', { class: 'menu-note' }, M.text(c.note)) : null,
      list,
      c.price ? h('p', { class: 'menu-price' }, h('span', {}, M.text(c.price))) : null
    );
    M.reveal(card);
    return card;
  }

  M.render.gohan = function (root) {
    var c = M.get('gohan', {});
    var items = (Array.isArray(c.items) ? c.items : []).filter(function (it) {
      return it && typeof it === 'object' && (it.name || it.comment);
    });
    var hasBento = M.media.list('gohan').length > 0 || !!c.bentoTitle;
    if (!items.length && !hasBento) return false;

    root.appendChild(M.head(c.title || 'ママごはん ベスト5', c.lead));
    if (items.length) root.appendChild(menu(c, items));

    var bento = h('div', { class: 'bento' },
      h('h3', { class: 'sub-title' }, h('span', {}, M.text(c.bentoTitle || 'ママ弁当'))),
      c.bentoMessage ? h('p', { class: 'sub-lead' }, M.text(c.bentoMessage)) : null
    );
    root.appendChild(bento);
    M.gallery(bento, 'gohan', 'strip');
  };
})();
