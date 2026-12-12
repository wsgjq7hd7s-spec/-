/* 拡大表示：全画面・左右スワイプ・ボタン・← → Esc・「2 / 6」・キャプション */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  var box, stage, caption, count, prevBtn, nextBtn, closeBtn;
  var items = [];
  var index = 0;
  var current = null; // いま表示している写真・動画の要素
  var opener = null; // 閉じたらフォーカスを戻す先
  var closeTimer = null;
  var swipe = null;
  // スマホの「戻る」で拡大表示だけを閉じるため、開くときに戻り先を1つ足す
  var pushed = false;
  var skipPops = 0; // 自分で history.back() したぶんの popstate は無視する

  function build() {
    box = document.getElementById('lightbox');
    if (!box) {
      box = h('div', { id: 'lightbox', class: 'lightbox' });
      document.body.appendChild(box);
    }
    box.hidden = true;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', '大きく表示');

    closeBtn = h('button', { class: 'lb-close', type: 'button', 'aria-label': '閉じる', on: { click: close } },
      h('span', { 'aria-hidden': 'true', text: '×' })
    );
    stage = h('div', { class: 'lb-stage' });
    caption = h('p', { class: 'lb-caption' });
    prevBtn = h('button', { class: 'lb-prev', type: 'button', 'aria-label': 'まえの写真', on: { click: function () { go(-1); } } });
    count = h('p', { class: 'lb-count', 'aria-live': 'polite' });
    nextBtn = h('button', { class: 'lb-next', type: 'button', 'aria-label': 'つぎの写真', on: { click: function () { go(1); } } });

    box.appendChild(h('div', { class: 'lb-top' }, closeBtn));
    box.appendChild(stage);
    box.appendChild(h('div', { class: 'lb-foot' }, caption, h('div', { class: 'lb-bar' }, prevBtn, count, nextBtn)));

    // スワイプ（左右）と、写真の外をタップで閉じる
    box.addEventListener('pointerdown', function (e) {
      if (e.button > 0 || !stage.contains(e.target)) return;
      if (swipe && swipe.id !== e.pointerId) {
        swipe = null; // 2本指（拡大）のときはスワイプにしない
        return;
      }
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, target: e.target };
    });
    box.addEventListener('pointerup', function (e) {
      if (!swipe || swipe.id !== e.pointerId) return;
      var s = swipe;
      swipe = null;
      var dx = e.clientX - s.x;
      var dy = e.clientY - s.y;
      if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        go(dx < 0 ? 1 : -1);
      } else if (Math.abs(dx) < 10 && Math.abs(dy) < 10 && !(current && current.contains(s.target))) {
        close();
      }
    });
    box.addEventListener('pointercancel', function () { swipe = null; });
    box.addEventListener('dragstart', function (e) { e.preventDefault(); });
    window.addEventListener('popstate', onPop);
  }

  function onPop() {
    if (skipPops > 0) {
      skipPops--;
      return;
    }
    if (pushed && box && !box.hidden && box.classList.contains('is-open')) {
      pushed = false; // 戻るボタンで足したぶんはもう消えている
      close();
    }
  }

  function clearStage() {
    if (!stage) return;
    Array.prototype.forEach.call(stage.querySelectorAll('video'), function (v) {
      v.pause();
      v.removeAttribute('src');
      try { v.load(); } catch (e) { /* 何もしない */ }
    });
    stage.textContent = '';
    current = null;
  }

  function show() {
    var it = items[index];
    clearStage();
    current = M.media.create(it, { autoplay: false, eager: true });
    stage.appendChild(current);
    caption.textContent = '';
    caption.appendChild(M.text(it.caption || ''));
    caption.hidden = !it.caption;
    count.textContent = index + 1 + ' / ' + items.length;
    prevBtn.hidden = nextBtn.hidden = items.length < 2;
    if (it.type === 'video') {
      var v = current.querySelector && current.querySelector('video');
      if (v) {
        v._visible = true;
        M.media.play(v);
      }
    }
  }

  function go(step) {
    if (!items.length || !box || box.hidden) return;
    index = (index + step + items.length) % items.length;
    show();
    if (M.sound) M.sound.play('pop');
  }

  function focusables() {
    return Array.prototype.filter.call(box.querySelectorAll('button'), function (b) {
      return !b.hidden && b.offsetParent !== null;
    });
  }

  function onKey(e) {
    if (e.key === 'Escape' || e.key === 'Esc') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.key === 'Tab') {
      // フォーカスを拡大表示の中だけでまわす
      var list = focusables();
      if (!list.length) return;
      var first = list[0];
      var last = list[list.length - 1];
      if (e.shiftKey && (document.activeElement === first || !box.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (document.activeElement === last || !box.contains(document.activeElement))) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  /** 拡大表示を開く。from = 閉じたあとフォーカスを戻すボタン（省略可） */
  function open(list, i, from) {
    if (!list || !list.length) return;
    if (!box) build();
    clearTimeout(closeTimer);
    items = list.slice();
    index = Math.max(0, Math.min(items.length - 1, i | 0));
    opener = from || document.activeElement;
    if (!pushed) {
      try {
        history.pushState({ mamaLightbox: true }, '');
        pushed = true;
      } catch (e) { /* 使えないときは、戻るでサイトを出るだけ */ }
    }
    box.hidden = false;
    document.documentElement.classList.add('lb-lock');
    if (M.media.hold) M.media.hold(true);
    show();
    void box.offsetWidth; // ふわっと開くように、表示してからクラスをつける
    box.classList.add('is-open');
    document.addEventListener('keydown', onKey);
    try { closeBtn.focus({ preventScroll: true }); } catch (e) { closeBtn.focus(); }
    if (M.sound) M.sound.play('pop');
  }

  function close() {
    if (!box || box.hidden) return;
    if (pushed) {
      // ×やEscで閉じたときは、足した戻り先を消しておく（戻るを2回押さなくていいように）
      pushed = false;
      skipPops++;
      try { history.back(); } catch (e) { skipPops--; }
    }
    document.removeEventListener('keydown', onKey);
    box.classList.remove('is-open');
    document.documentElement.classList.remove('lb-lock');
    var done = function () {
      box.hidden = true;
      clearStage();
    };
    clearTimeout(closeTimer);
    if (M.reduced()) done();
    else closeTimer = setTimeout(done, 220);
    if (M.media.hold) M.media.hold(false);
    var back = opener;
    opener = null;
    if (back && back.focus && document.documentElement.contains(back)) {
      try { back.focus({ preventScroll: true }); } catch (e) { back.focus(); }
    }
  }

  M.lightbox = { open: open, close: close };
})();
