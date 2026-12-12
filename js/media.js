/* 写真・動画：一覧（photos/list.js）を読む、表示する部品を作る、画面に入ったら動画を再生する */
(function () {
  'use strict';
  var M = (window.MAMA = window.MAMA || {});
  var h = M.h;

  var IMAGE = /\.(jpe?g|png|gif|webp|avif|heic|heif)$/i;
  var VIDEO = /\.(mp4|mov|m4v|webm)$/i;
  var GLYPHS = ['♡', '★', '✦'];

  /** "photos/<folder>/<file>" を URL として安全な形に（日本語・空白・#・% も OK） */
  function srcOf(folder, file) {
    return 'photos/' + encodeURIComponent(folder) + '/' + String(file).split('/').map(encodeURIComponent).join('/');
  }

  function nfc(s) {
    return s.normalize ? s.normalize('NFC') : s;
  }

  /** 濁点の形（NFC / NFD）をもう一方にした名前。同じなら null */
  function otherForm(file) {
    if (!String.prototype.normalize) return null;
    var c = file.normalize('NFC');
    var alt = file === c ? file.normalize('NFD') : c;
    return alt === file ? null : alt;
  }

  var captions = null;
  function captionOf(folder, file) {
    if (!captions) {
      captions = {};
      var raw = M.get('captions', {});
      if (raw && typeof raw === 'object') {
        Object.keys(raw).forEach(function (k) {
          if (typeof raw[k] === 'string') captions[nfc(k)] = raw[k];
        });
      }
    }
    return captions[nfc(folder + '/' + file)] || '';
  }

  var cache = {};
  /** フォルダの写真・動画の一覧（ファイル名順のまま） */
  function list(folder) {
    if (!cache[folder]) {
      var all = window.PHOTO_LIST;
      var names = all && Array.isArray(all[folder]) ? all[folder] : [];
      cache[folder] = [];
      names.forEach(function (file) {
        if (typeof file !== 'string' || !file || file.charAt(0) === '.') return;
        var type = VIDEO.test(file) ? 'video' : IMAGE.test(file) ? 'image' : null;
        if (!type) return;
        cache[folder].push({ folder: folder, file: file, src: srcOf(folder, file), type: type, caption: captionOf(folder, file) });
      });
    }
    return cache[folder].slice();
  }

  /** "family/01.jpg"（"photos/family/01.jpg" でも可）から MediaItem を作る。一覧に無いファイルでも作る */
  function item(path) {
    if (typeof path !== 'string' || !path) return null;
    var p = path.replace(/\\/g, '/').replace(/^\.?\//, '').replace(/^photos\//, '');
    var cut = p.indexOf('/');
    if (cut < 1 || cut === p.length - 1) return null;
    var folder = p.slice(0, cut);
    var file = p.slice(cut + 1);
    var found = list(folder).filter(function (it) { return nfc(it.file) === nfc(file); })[0];
    if (found) return found;
    var type = VIDEO.test(file) ? 'video' : IMAGE.test(file) ? 'image' : null;
    if (!type) return null;
    return { folder: folder, file: file, src: srcOf(folder, file), type: type, caption: captionOf(folder, file) };
  }

  /** 読みこめなかったときの小さなお知らせ（仮枠と同じ見た目） */
  function broken(item) {
    var msg = /\.(heic|heif)$/i.test(item.file)
      ? 'HEIC の写真は この端末では表示できません（jpg にすると見られます）'
      : item.type === 'video'
        ? 'この動画は この端末では再生できませんでした'
        : 'この写真を 読みこめませんでした';
    return h('div', { class: 'ph m-broken', role: 'img', 'aria-label': msg },
      h('span', { text: msg }),
      h('small', { text: item.file })
    );
  }

  /** 読みこみ失敗 → 濁点の形を変えて1回だけ再挑戦 → それでもだめなら giveUp() */
  function retry(el, item, giveUp) {
    var tried = false;
    el.addEventListener('error', function () {
      var alt = tried ? null : otherForm(item.file);
      tried = true;
      if (alt) {
        el.setAttribute('src', srcOf(item.folder, alt) + (item.type === 'video' ? '#t=0.001' : ''));
        if (el.tagName === 'VIDEO' && el._visible && !held) start(el);
        return;
      }
      giveUp();
    });
  }

  /** 動画を再生する。動き控えめの設定のときは、本人がボタンを押したときだけ */
  function start(video) {
    var wrap = video.parentNode;
    var mark = function (on) {
      if (wrap && wrap.classList) wrap.classList.toggle('needs-tap', on);
    };
    if (M.reduced() && !video._user) {
      mark(true);
      return;
    }
    var p;
    try {
      p = video.play();
    } catch (e) {
      mark(true);
      return;
    }
    if (p && typeof p.then === 'function') {
      p.then(function () { mark(false); }, function (e) {
        if (e && e.name === 'AbortError') return; // 再生の途中で止めただけ
        mark(true);
      });
    } else {
      mark(false);
    }
  }

  // 画面に入ったら再生・出たら一時停止（拡大表示を開いている間は止めておく）
  var watched = [];
  var io = null;
  var held = false;
  function observe(video) {
    if (!('IntersectionObserver' in window)) {
      video._visible = true;
      start(video);
      return;
    }
    if (!io) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          v._visible = en.isIntersecting && en.intersectionRatio >= 0.2;
          if (v._visible && !held) start(v);
          else if (!v.paused) v.pause();
        });
      }, { threshold: [0, 0.2, 0.6] });
    }
    watched.push(video);
    io.observe(video);
  }

  function hold(on) {
    held = !!on;
    watched = watched.filter(function (v) { return document.documentElement.contains(v); });
    watched.forEach(function (v) {
      if (held) {
        if (!v.paused) v.pause();
      } else if (v._visible) {
        start(v);
      }
    });
  }

  function createVideo(item, autoplay) {
    var video = h('video', {
      muted: true,
      playsinline: true,
      loop: true,
      preload: 'metadata',
      disableremoteplayback: true,
      'aria-label': item.caption || '動画',
    });
    video.defaultMuted = true;
    video.playsInline = true;
    video.setAttribute('src', item.src + '#t=0.001');
    var button = h('button', { class: 'm-play', type: 'button', 'aria-label': (item.caption ? item.caption + '：' : '') + '動画を再生' });
    var wrap = h('div', { class: 'm-video' }, video, button);
    button.addEventListener('click', function (e) {
      e.stopPropagation();
      video._user = true;
      start(video);
    });
    retry(video, item, function () {
      if (wrap.parentNode) wrap.parentNode.replaceChild(broken(item), wrap);
    });
    if (autoplay) observe(video);
    else if (M.reduced()) wrap.classList.add('needs-tap');
    return wrap;
  }

  /** 表示する部品を作る。画像は img、動画は .m-video（中に video と再生ボタン） */
  function create(item, opts) {
    var o = opts || {};
    if (item.type === 'video') return createVideo(item, o.autoplay !== false);
    var img = h('img', {
      class: 'm-img',
      src: item.src,
      alt: item.caption || '',
      loading: o.eager ? 'eager' : 'lazy',
      decoding: 'async',
      draggable: 'false',
    });
    retry(img, item, function () {
      if (img.parentNode) img.parentNode.replaceChild(broken(item), img);
    });
    return img;
  }

  /** ステッカーに使える、おぱんちゅうさぎの画像（動画はのぞく） */
  function stickers() {
    return list('opanchu').filter(function (it) { return it.type === 'image'; });
  }

  var nextSticker = 0;
  var nextGlyph = 0;
  /** 見出しなどに貼るステッカー。画像が無ければハート・星（glyph:false なら null） */
  function sticker(opts) {
    var o = opts || {};
    var s = stickers();
    if (s.length) {
      var it = s[nextSticker++ % s.length];
      var img = h('img', { class: 'sticker', src: it.src, alt: '', 'aria-hidden': 'true', loading: 'lazy', decoding: 'async', draggable: 'false' });
      retry(img, it, function () {
        if (img.parentNode) img.parentNode.removeChild(img);
      });
      return img;
    }
    if (o.glyph === false) return null;
    var g = nextGlyph++ % GLYPHS.length;
    return h('span', { class: 'sticker sticker--glyph sticker--g' + g, 'aria-hidden': 'true', text: GLYPHS[g] });
  }

  M.media = {
    list: list,
    item: item,
    create: create,
    observe: observe,
    play: start,
    hold: hold,
    stickers: stickers,
    sticker: sticker,
    src: srcOf,
  };
})();
