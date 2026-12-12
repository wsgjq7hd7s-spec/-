/* 起動：各セクションを順番に組み立てる（1つ失敗しても、ほかは動く） */
(function () {
  'use strict';
  var M = window.MAMA;
  var order = ['opening', 'cake', 'sugoi', 'gohan', 'kusuri', 'marathon', 'banitore', 'opanchu', 'family', 'letter', 'ending'];

  // 読みこみ直したときは、いつも上（プレゼント箱）から
  try {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  } catch (e) { /* 何もしない */ }

  if (M.fx && M.fx.init) M.fx.init();

  // content.js からコーナーのかたまりを消した（または false と書いた）ら、そのコーナーは出さない。
  // 最初の「おめでとう」画面は消せない。content.js が読みこめていないときは見本の文で全部出す。
  function removed(name) {
    var C = window.CONTENT;
    if (name === 'opening' || !C || typeof C !== 'object') return false;
    return C[name] === undefined || C[name] === null || C[name] === false;
  }

  order.forEach(function (name) {
    var root = document.getElementById(name === 'opening' ? 'hero' : name);
    var render = M.render[name];
    if (!root) return;
    if (removed(name)) {
      root.hidden = true;
      return;
    }
    if (typeof render !== 'function') return;
    try {
      if (render(root) === false) root.hidden = true;
    } catch (e) {
      console.error('[' + name + '] を表示できませんでした', e);
      root.hidden = true;
    }
  });

  // 隠れたセクションへ飛ぶボタンは出さない
  Array.prototype.forEach.call(document.querySelectorAll('a.chip[href^="#"]'), function (a) {
    var target = document.getElementById(a.getAttribute('href').slice(1));
    if (!target || target.hidden) a.hidden = true;
  });

  // 「すごいところ」の4つのコーナーが全部かくれたら、その見出しもかくす
  var sugoi = document.getElementById('sugoi');
  if (sugoi && !sugoi.hidden) {
    var chips = sugoi.querySelectorAll('a.chip');
    if (chips.length && Array.prototype.every.call(chips, function (a) { return a.hidden; })) sugoi.hidden = true;
  }

  ['runbar', 'soundToggle'].forEach(function (name) {
    if (M[name] && M[name].init) {
      try { M[name].init(); } catch (e) { console.error('[' + name + ']', e); }
    }
  });

  M.draftCheck();
  document.documentElement.classList.add('is-ready');
})();
