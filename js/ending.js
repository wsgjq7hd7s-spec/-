/* エンディング：写真＋もう一度おめでとう＋ひみつのメッセージ＋もう一回／最初から */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  function photo(c) {
    var fig = h('figure', { class: 'ending-photo' });
    var item = c.photo ? M.media.item(c.photo) : null;
    if (!item) {
      fig.appendChild(h('div', { class: 'ph' }, M.text(M.get('family.empty', 'ここに 写真が入ります'))));
      return fig;
    }
    var open = h('button', { class: 'tile-open', type: 'button', 'aria-label': (item.caption || '写真') + '：大きく見る' });
    open.addEventListener('click', function () {
      if (M.lightbox) M.lightbox.open([item], 0, open);
    });
    fig.classList.add('tile');
    fig.appendChild(h('div', { class: 'tile-media' }, M.media.create(item)));
    fig.appendChild(open);
    return fig;
  }

  function sky() {
    var stars = [];
    for (var i = 0; i < 9; i++) stars.push(h('span', { class: 'sky-star s' + i, text: i % 3 === 1 ? '♡' : '✦' }));
    return h('div', { class: 'ending-sky', 'aria-hidden': 'true' }, stars);
  }

  M.render.ending = function (root) {
    var c = M.get('ending', {});
    var inner = h('div', { class: 'ending-inner' });
    var sticker = M.media.sticker({ glyph: false });
    if (sticker) {
      sticker.classList.add('ending-sticker');
      inner.appendChild(sticker);
    }
    inner.appendChild(photo(c));
    inner.appendChild(h('h2', { class: 'ending-title puffy' }, M.text(c.title || 'ママ、誕生日おめでとう！')));
    if (c.message) inner.appendChild(h('p', { class: 'ending-message' }, M.text(c.message)));

    if (c.secret) {
      var secret = h('div', { class: 'secret', tabindex: '-1', hidden: true }, M.text(c.secret));
      var secretBtn = h('button', { class: 'secret-btn btn', type: 'button', 'aria-expanded': 'false' },
        h('span', { 'aria-hidden': 'true', text: '🔒' }),
        h('span', {}, M.text(c.secretButton || 'ひみつのメッセージ'))
      );
      secretBtn.addEventListener('click', function () {
        var r = secretBtn.getBoundingClientRect();
        secret.hidden = false;
        secret.classList.add('is-shown');
        secretBtn.setAttribute('aria-expanded', 'true');
        secretBtn.hidden = true;
        if (M.fx && M.fx.hearts) M.fx.hearts(r.left + r.width / 2, r.top + r.height / 2, 22);
        if (M.sound) M.sound.play('chime');
        try { secret.focus({ preventScroll: true }); } catch (e) { secret.focus(); }
      });
      inner.appendChild(secretBtn);
      inner.appendChild(secret);
    }

    var again = h('button', { class: 'again btn btn--ghost', type: 'button', text: c.again || 'もう一回ろうそくを消す' });
    again.addEventListener('click', function () {
      if (M.cake && M.cake.relight) M.cake.relight();
      var cake = document.getElementById('cake');
      if (cake && !cake.hidden) {
        try {
          cake.scrollIntoView({ block: 'start', behavior: M.reduced() ? 'auto' : 'smooth' });
        } catch (e) {
          cake.scrollIntoView();
        }
      }
    });
    var restart = h('button', { class: 'restart btn btn--ghost', type: 'button', text: c.restart || '最初から見る' });
    restart.addEventListener('click', function () {
      // いちばん上にもどして読みこみ直す（プレゼント箱からもう一度）
      document.documentElement.style.scrollBehavior = 'auto';
      window.scrollTo(0, 0);
      window.location.reload();
    });
    // ケーキのコーナーが無いときは「もう一回ろうそくを消す」は出さない
    var cakeShown = M.cake && M.cake.relight && !(document.getElementById('cake') || {}).hidden;
    inner.appendChild(h('div', { class: 'ending-actions' }, cakeShown ? again : null, restart));
    if (c.footer) inner.appendChild(h('p', { class: 'ending-footer' }, M.text(c.footer)));

    root.appendChild(sky());
    root.appendChild(inner);
    M.reveal(inner);
  };
})();
