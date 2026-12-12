/* 共通の小道具（ほかの js から MAMA.xxx で使う） */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  M.C = window.CONTENT || {};
  M.render = M.render || {};

  /** "cake.title" のような道すじで content.js の値を取る。無ければ fallback */
  M.get = function (path, fallback) {
    var cur = M.C;
    var parts = String(path).split('.');
    for (var i = 0; i < parts.length; i++) {
      if (cur === null || typeof cur !== 'object' || !(parts[i] in cur)) return fallback;
      cur = cur[parts[i]];
    }
    return cur === undefined || cur === null ? fallback : cur;
  };

  function append(el, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) {
      child.forEach(function (c) { append(el, c); });
      return;
    }
    el.appendChild(typeof child === 'string' || typeof child === 'number' ? document.createTextNode(String(child)) : child);
  }

  /** 要素を作る。attrs: class / text / on:{click:fn} / それ以外は属性（boolean は DOM プロパティ） */
  M.h = function (tag, attrs) {
    var el = document.createElement(tag);
    var a = attrs || {};
    Object.keys(a).forEach(function (k) {
      var v = a[k];
      if (v === null || v === undefined || v === false) return;
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'on') Object.keys(v).forEach(function (ev) { el.addEventListener(ev, v[ev]); });
      else if (typeof v === 'boolean') { el[k] = v; if (v) el.setAttribute(k, ''); }
      else el.setAttribute(k, v);
    });
    for (var i = 2; i < arguments.length; i++) append(el, arguments[i]);
    return el;
  };

  /** 文章を DOM にする：改行 → <br>、【…】 → <mark class="todo"> */
  M.text = function (str) {
    var frag = document.createDocumentFragment();
    String(str === null || str === undefined ? '' : str)
      .split(/(【[^】]*】)/)
      .forEach(function (part) {
        if (!part) return;
        if (/^【[^】]*】$/.test(part)) {
          frag.appendChild(M.h('mark', { class: 'todo', text: part }));
          return;
        }
        part.split('\n').forEach(function (line, i) {
          if (i) frag.appendChild(document.createElement('br'));
          if (line) frag.appendChild(document.createTextNode(line));
        });
      });
    return frag;
  };

  /** 文字に分ける。絵文字（👩‍👧 など）や濁点つきの文字も「1文字」として扱う */
  var segmenter = null;
  M.chars = function (str) {
    var s = String(str === null || str === undefined ? '' : str);
    if (window.Intl && Intl.Segmenter) {
      if (!segmenter) segmenter = new Intl.Segmenter('ja', { granularity: 'grapheme' });
      return Array.from(segmenter.segment(s), function (x) { return x.segment; });
    }
    return Array.from(s);
  };

  /** localStorage（使えないときはメモリにだけ保存して動き続ける） */
  var memory = {};
  M.store = {
    get: function (key, fallback) {
      try {
        var v = window.localStorage.getItem(key);
        if (v !== null) return JSON.parse(v);
      } catch (e) { /* プライベートモードなど */ }
      return Object.prototype.hasOwnProperty.call(memory, key) ? memory[key] : fallback;
    },
    set: function (key, value) {
      memory[key] = value;
      try { window.localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* メモリだけで続ける */ }
    },
  };

  /** 動きを控えめにする設定か */
  M.reduced = function () {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  /** スクロールで「ぺたっ」と出てくる要素に登録 */
  var observer = null;
  M.reveal = function (el) {
    if (!el) return;
    el.classList.add('reveal');
    if (!('IntersectionObserver' in window)) {
      el.classList.add('is-in');
      return;
    }
    if (!observer) {
      observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) {
            en.target.classList.add('is-in');
            observer.unobserve(en.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });
    }
    observer.observe(el);
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  /** 端末の時刻での日付 "YYYY-MM-DD" */
  M.todayKey = function (d) {
    var t = d || new Date();
    return t.getFullYear() + '-' + pad(t.getMonth() + 1) + '-' + pad(t.getDate());
  };

  /** セクションの見出し（ステッカー風ラベル＋ひとこと） */
  M.head = function (title, lead) {
    var head = M.h('div', { class: 'page-head' });
    var sticker = M.media && M.media.sticker ? M.media.sticker() : null;
    head.appendChild(M.h('h2', { class: 'label' }, M.h('span', { class: 'label-text' }, M.text(title))));
    if (sticker) head.appendChild(sticker);
    if (lead) head.appendChild(M.h('p', { class: 'lead' }, M.text(lead)));
    return head;
  };

  /** 【】の書き残しを数える。パソコンで開いたとき（file:）か ?check のときだけ右下に出す */
  M.draftCheck = function () {
    var count = 0;
    (function walk(v) {
      if (typeof v === 'string') count += (v.match(/【/g) || []).length;
      else if (v && typeof v === 'object') Object.keys(v).forEach(function (k) { walk(v[k]); });
    })(M.C);
    var box = document.getElementById('draft-check');
    var show = location.protocol === 'file:' || /[?&]check\b/.test(location.search);
    if (box && show && !window.CONTENT) {
      // content.js の書きまちがいで読みこめなかったとき（サイトは見本の文で動き続ける）
      box.textContent = 'content.js が読みこめていません（書きかえたところの「,」や「"」を確認してね）';
      box.classList.add('is-error');
      box.hidden = false;
    } else if (box && show && count > 0) {
      box.textContent = '【】の書きこみ 残り ' + count + ' か所';
      box.hidden = false;
    }
    return count;
  };
})();
