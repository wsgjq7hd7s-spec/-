/* ママのすごいところ：見出しと、4つのコーナーへのジャンプ（手帳のインデックス風） */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  var CORNERS = [
    { id: 'gohan', icon: '🍳', fallback: 'ごはん' },
    { id: 'kusuri', icon: '💊', fallback: '処方箋' },
    { id: 'marathon', icon: '🏃‍♀️', fallback: 'マラソン' },
    { id: 'banitore', icon: '💪', fallback: 'バニトレ' },
  ];

  M.render.sugoi = function (root) {
    var c = M.get('sugoi', {});
    var chips = c.chips && typeof c.chips === 'object' ? c.chips : {};
    root.appendChild(M.head(c.title || 'ママのすごいところ', c.lead));
    var nav = h('nav', { class: 'chips', 'aria-label': c.title || 'ママのすごいところ' },
      CORNERS.map(function (corner) {
        return h('a', { class: 'chip chip--' + corner.id, href: '#' + corner.id },
          h('span', { class: 'chip-icon', 'aria-hidden': 'true', text: corner.icon }),
          h('span', { class: 'chip-text', text: chips[corner.id] || corner.fallback })
        );
      })
    );
    M.reveal(nav);
    root.appendChild(nav);
  };
})();
