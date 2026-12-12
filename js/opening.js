/* 1. オープニング：プレゼント箱 → 紙吹雪 → 「ママ、誕生日おめでとう！」 */
(function () {
  'use strict';
  var M = window.MAMA;
  var h = M.h;

  /** 「ちょっと遅れたけど」を出すか（"auto" は誕生日当日だけ出さない） */
  M.lateVisible = function (now) {
    var mode = M.get('settings.late', 'auto');
    if (mode === true) return true;
    if (mode === false) return false;
    var d = now || new Date();
    var bd = M.get('settings.birthday', { month: 12, day: 10 });
    return !(d.getMonth() + 1 === bd.month && d.getDate() === bd.day);
  };

  /** タイトルを1文字ずつの span に（「、」のあとで改行） */
  function splitTitle(text) {
    var frag = document.createDocumentFragment();
    var i = 0;
    M.chars(text).forEach(function (ch) {
      if (ch === '\n') {
        frag.appendChild(document.createElement('br'));
        return;
      }
      var span = h('span', { class: 'char', 'aria-hidden': 'true', text: ch });
      span.style.setProperty('--i', i++);
      frag.appendChild(span);
      if (ch === '、') frag.appendChild(document.createElement('br'));
    });
    return frag;
  }

  function decorations() {
    var marks = [
      ['♡', 8, 14, 1.9, '#ff5c9a'], ['✦', 84, 10, 1.4, '#ffc94d'], ['★', 90, 46, 1.1, '#fff'],
      ['♡', 6, 62, 1.3, '#fff'], ['✦', 14, 84, 1.7, '#fff'], ['♡', 86, 80, 2.1, '#ff9ec4'],
      ['✦', 50, 6, 1, '#fff'], ['★', 30, 30, 0.9, '#ffc94d'],
    ];
    return marks.map(function (m, i) {
      var s = h('span', { class: 'deco', 'aria-hidden': 'true', text: m[0] });
      s.style.left = m[1] + '%';
      s.style.top = m[2] + '%';
      s.style.fontSize = m[3] + 'rem';
      s.style.color = m[4];
      s.style.animationDelay = (i * -0.7) + 's';
      return s;
    });
  }

  M.render.opening = function (hero) {
    var o = M.get('opening', {});
    var gift = document.getElementById('gift');
    var title = o.title || 'ママ、誕生日おめでとう！';

    // ---- 本編のいちばん上（箱をあけたあとに見える） ----
    // おぱんちゅうさぎの画像があるときだけ2枚貼る（無いときは飾りのハート・星だけ）
    var stickers = M.media && M.media.sticker ? [M.media.sticker({ glyph: false }), M.media.sticker({ glyph: false })] : [];
    hero.appendChild(h('div', { class: 'hero-deco' }, decorations()));
    var inner = h('div', { class: 'hero-inner' },
      M.lateVisible() && o.late ? h('p', { class: 'hero-late' }, M.text(o.late)) : null,
      h('h1', { class: 'hero-title puffy', 'aria-label': title }, splitTitle(title)),
      o.date ? h('p', { class: 'hero-date' }, h('span', { text: o.date })) : null,
      o.message ? h('p', { class: 'hero-message' }, M.text(o.message)) : null
    );
    hero.appendChild(inner);
    stickers.forEach(function (s, i) {
      if (!s) return;
      s.classList.add(i === 0 ? 'hero-sticker--l' : 'hero-sticker--r');
      hero.appendChild(s);
    });
    hero.appendChild(h('p', { class: 'hero-scroll', 'aria-hidden': 'true' }, h('span', { text: o.scrollHint || '下にスクロールしてね' })));

    // ---- プレゼント箱 ----
    if (!gift) return true;
    var box = h('button', { class: 'gift-box', type: 'button', 'aria-label': (o.boxLabel || 'ママへ') + '：プレゼントをあける' },
      h('span', { class: 'gift-lid' }, h('span', { class: 'gift-bow', 'aria-hidden': 'true' })),
      h('span', { class: 'gift-body' }),
      h('span', { class: 'gift-tag' }, h('span', { text: o.boxLabel || 'ママへ' }))
    );
    var hint = h('p', { class: 'gift-hint' }, h('span', { text: o.tapHint || 'タップしてあけてね' }));
    gift.appendChild(h('div', { class: 'gift-stage' }, box, hint));
    gift.classList.add('is-ready');
    document.documentElement.classList.add('is-locked');

    var opened = false;
    box.addEventListener('click', function () {
      if (opened) return;
      opened = true;
      M.sound.unlock();
      M.sound.play('open');
      box.classList.add('is-opening');
      var r = box.getBoundingClientRect();
      var cx = r.left + r.width / 2;
      var cy = r.top + r.height * 0.3;
      setTimeout(function () {
        M.fx.confetti({ x: cx, y: cy, count: 170, spread: 2.2 });
        M.fx.confetti({ count: 90 });
      }, M.reduced() ? 0 : 260);
      setTimeout(function () {
        gift.classList.add('is-opened');
        document.documentElement.classList.remove('is-locked');
        document.documentElement.classList.add('is-gift-open');
        hero.classList.add('is-live');
        if (M.runbar && M.runbar.show) M.runbar.show();
        var t = document.getElementById('sound-toggle');
        if (t) t.hidden = false;
      }, M.reduced() ? 50 : 650);
      setTimeout(function () { gift.hidden = true; }, M.reduced() ? 120 : 1050);
    });
    return true;
  };
})();
