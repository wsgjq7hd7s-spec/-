/* ギャラリー：おぱんちゅうさぎ（ステッカー帳）・家族（ポラロイド）・ママ弁当（横スクロール） */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  var PLACEHOLDERS = { sticker: 6, polaroid: 4, strip: 3 };
  var DECO = ['♡', '★', '✦'];

  function tile(it, i, all, style) {
    var media = M.media.create(it);
    var name = it.caption || (it.type === 'video' ? '動画 ' : '写真 ') + (i + 1);
    var open = h('button', { class: 'tile-open', type: 'button', 'aria-label': name + '：大きく見る' });
    open.addEventListener('click', function () {
      if (M.lightbox) M.lightbox.open(all, i, open);
    });
    var live = it.type === 'video' && style !== 'sticker' ? h('span', { class: 'tile-live', 'aria-hidden': 'true', text: 'LIVE' }) : null;
    var fig = h('figure', { class: 'tile tile--' + it.type },
      h('div', { class: 'tile-media' }, media, live),
      style === 'sticker' ? null : h('figcaption', { class: 'tile-cap' }, M.text(it.caption)),
      open
    );
    fig.style.setProperty('--i', String(i % 3));
    M.reveal(fig);
    return fig;
  }

  /** root の中にギャラリーを作る。写真が1枚も無ければ点線の仮枠 */
  M.gallery = function (root, folder, style) {
    var kind = PLACEHOLDERS[style] ? style : 'polaroid';
    var items = M.media.list(folder);
    var grid = h('div', { class: 'gallery gallery--' + kind });
    if (!items.length) {
      var msg = M.get(folder + '.empty', 'ここに 写真が入ります');
      for (var p = 0; p < PLACEHOLDERS[kind]; p++) grid.appendChild(h('div', { class: 'ph' }, M.text(msg)));
    } else {
      items.forEach(function (it, i) {
        grid.appendChild(tile(it, i, items, kind));
      });
      // ステッカー帳の段のすきまは、ハートと星のシールでうめる
      if (kind === 'sticker') {
        for (var k = 0; k < (3 - (items.length % 3)) % 3; k++) {
          grid.appendChild(h('div', { class: 'deco deco--' + k, 'aria-hidden': 'true' }, h('span', { text: DECO[k] })));
        }
      }
    }
    root.appendChild(grid);
    return grid;
  };

  M.render.opanchu = function (root) {
    var c = M.get('opanchu', {});
    root.appendChild(M.head(c.title || 'おぱんちゅうさぎ ギャラリー', c.lead));
    M.gallery(root, 'opanchu', 'sticker');
  };

  M.render.family = function (root) {
    var c = M.get('family', {});
    root.appendChild(M.head(c.title || '家族のアルバム', c.lead));
    M.gallery(root, 'family', 'polaroid');
  };
})();
