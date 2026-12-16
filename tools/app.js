/* 선생님 무료 도구함 — 공통 코어 (아이콘 · 라우터 · 도우미 · 도구 등록)
   모든 처리는 이 브라우저 안에서만 한다. 서버 전송 없음. */
(function () {
  'use strict';

  /* ── 도우미 ─────────────────────────────────────────── */
  var TU = {};
  TU.$ = function (sel, root) { return (root || document).querySelector(sel); };
  TU.$$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  TU.fmtBytes = function (n) {
    if (n == null || isNaN(n)) return '-';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    return (n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0) + ' MB';
  };

  TU.debounce = function (fn, ms) {
    var t = null;
    return function () {
      var a = arguments, self = this;
      clearTimeout(t);
      t = setTimeout(function () { fn.apply(self, a); }, ms == null ? 180 : ms);
    };
  };

  TU.canvasToBlob = function (canvas, type, quality) {
    type = type || 'image/png';
    return new Promise(function (res, rej) {
      canvas.toBlob(function (b) {
        if (b) res(b); else rej(new Error('이미지를 저장하지 못했어요.'));
      }, type, quality == null ? 0.92 : quality);
    });
  };

  TU.loadImage = function (src) {
    return new Promise(function (res, rej) {
      var url = null, own = false;
      if (typeof src === 'string') { url = src; }
      else { url = URL.createObjectURL(src); own = true; }
      var img = new Image();
      img.onload = function () {
        if (own) setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        res(img);
      };
      img.onerror = function () {
        if (own) URL.revokeObjectURL(url);
        rej(new Error('이미지를 열 수 없어요. 다른 사진으로 해 보세요.'));
      };
      img.src = url;
    });
  };

  TU.loadImageFile = function (file) {
    /* createImageBitmap 은 사진의 회전 정보를 반영한다(아이폰 세로 사진). 실패하면 Image 로. */
    if (window.createImageBitmap) {
      return createImageBitmap(file).catch(function () { return TU.loadImage(file); });
    }
    return TU.loadImage(file);
  };

  TU.downloadBlob = function (blob, filename) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url; a.download = filename; a.style.display = 'none';
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(url); if (a.parentNode) a.parentNode.removeChild(a); }, 5000);
  };

  TU.downloadCanvas = function (canvas, filename, type, quality) {
    return TU.canvasToBlob(canvas, type || 'image/png', quality).then(function (blob) {
      TU.downloadBlob(blob, filename);
      return blob;
    });
  };

  TU.toast = function (msg, isErr) {
    var t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast' + (isErr ? ' err' : '');
    t.hidden = false;
    clearTimeout(TU._toastT);
    TU._toastT = setTimeout(function () { t.hidden = true; }, 2800);
  };

  /* ── 커스텀 선 아이콘 (24×24 · 같은 굵기 · 둥근 끝) ─────── */
  var ICONS = {
    split: '<rect x="4" y="3" width="16" height="18" rx="2.6"/><path d="M12 3v18M4 12h16" stroke-dasharray="2.4 2.6"/>',
    cover: '<circle cx="12" cy="12.4" r="8.3"/><circle cx="9" cy="10.6" r="0.95" fill="currentColor" stroke="none"/><circle cx="15" cy="10.6" r="0.95" fill="currentColor" stroke="none"/><path d="M8.6 14.4c.9 1.3 2.1 2 3.4 2s2.5-.7 3.4-2"/><path d="M18.6 3.1l.6 1.5 1.5.6-1.5.6-.6 1.5-.6-1.5-1.5-.6 1.5-.6z" fill="currentColor" stroke="none"/>',
    bg: '<path d="M8.4 19.6h11.1"/><path d="M4.9 15.5l8.7-8.7a1.9 1.9 0 0 1 2.7 0l2.4 2.4a1.9 1.9 0 0 1 0 2.7l-6.8 6.8H8.2L4.9 15.5z"/><path d="M10.4 9.9l5.2 5.2"/><path d="M19.2 4.2l.5 1.2 1.2.5-1.2.5-.5 1.2-.5-1.2-1.2-.5 1.2-.5z" fill="currentColor" stroke="none"/>',
    compress: '<path d="M9 4H4.2v4.8M15 4h4.8v4.8M9 20H4.2v-4.8M15 20h4.8v-4.8"/><rect x="8.6" y="8.6" width="6.8" height="6.8" rx="1.9"/>',
    nametag: '<path d="M12.4 4H19a1 1 0 0 1 1 1v6.6a2 2 0 0 1-.6 1.4l-6.2 6.2a2 2 0 0 1-2.8 0l-5.6-5.6a2 2 0 0 1 0-2.8l6.2-6.2a2 2 0 0 1 1.4-.6z"/><circle cx="15.6" cy="8.4" r="1.2"/>',
    qr: '<rect x="4" y="4" width="6.2" height="6.2" rx="1.6"/><rect x="13.8" y="4" width="6.2" height="6.2" rx="1.6"/><rect x="4" y="13.8" width="6.2" height="6.2" rx="1.6"/><path d="M13.8 13.6h2.5v2.5h-2.5z" fill="currentColor" stroke="none"/><path d="M17.6 17.4h2.5v2.5h-2.5z" fill="currentColor" stroke="none"/><path d="M18 13.8h2.1M13.9 18.2v2.1M17.3 20h2.7"/>',
    timer: '<circle cx="12" cy="13.6" r="7.4"/><path d="M12 9.8v3.8l2.5 1.5"/><path d="M9.6 3.2h4.8"/><path d="M12 3.2v3"/>',
    pdf2img: '<path d="M6.2 3.5h6.6l4.7 4.7v11.3a1.5 1.5 0 0 1-1.5 1.5H6.2a1.5 1.5 0 0 1-1.5-1.5V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M12.8 3.5V8.2h4.7"/><circle cx="8.8" cy="12.6" r="1.2"/><path d="M7 17.6l2.6-2.6 1.8 1.8 1.5-1.5 2.9 2.7"/>',
    img2pdf: '<rect x="3.5" y="4.5" width="10.5" height="10.5" rx="2.3"/><path d="M6 12.2l2.4-2.4 1.8 1.8 1.2-1.2 2 2"/><path d="M16.8 21V9.4"/><path d="M14.3 11.9l2.5-2.5 2.5 2.5"/><path d="M15.4 21h2.8"/>',
    pdfmerge: '<rect x="7.5" y="3.5" width="12" height="14.5" rx="2.1"/><path d="M4.5 7v11.5a2 2 0 0 0 2 2H15"/><path d="M10.5 8.5h6M10.5 12h4.2M10.5 15.3h5"/>',
    heic: '<rect x="3.5" y="6.8" width="17" height="12.6" rx="3.1"/><path d="M8.6 6.8l1.2-2.2h4.4l1.2 2.2"/><circle cx="12" cy="13.1" r="3.4"/><circle cx="16.9" cy="9.9" r="0.8" fill="currentColor" stroke="none"/>',
    collage: '<rect x="3.5" y="4.5" width="8" height="15" rx="2.1"/><rect x="13" y="4.5" width="7.5" height="6.8" rx="2.1"/><rect x="13" y="12.7" width="7.5" height="6.8" rx="2.1"/>',
    award: '<rect x="3.5" y="4.5" width="17" height="12" rx="2.4"/><path d="M7.4 8.4h7.2M7.4 11.8h4.6"/><circle cx="16.2" cy="16.1" r="3"/><path d="M14.6 18.5l-.5 2.9 2.1-1.1 2.1 1.1-.5-2.9"/>',
    /* UI */
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="3"/><circle cx="8.6" cy="9.4" r="1.5"/><path d="M4.5 17l4.6-4.6 3.2 3.2 2.4-2.4 4.8 4.2"/>',
    upload: '<path d="M12 15.5V4.8"/><path d="M7.6 9.2L12 4.8l4.4 4.4"/><path d="M4.5 16.5v2.2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2.2"/>',
    check: '<path d="M5 12.5l4.4 4.4L19 7.3"/>',
    print: '<path d="M7 8.5V3.8h10v4.7"/><rect x="3.8" y="8.5" width="16.4" height="8.2" rx="2.2"/><path d="M7 14.2h10v6H7z"/>',
    file: '<path d="M6.5 3.5h7l4.5 4.5v11.5a1.5 1.5 0 0 1-1.5 1.5H6.5A1.5 1.5 0 0 1 5 19.5V5a1.5 1.5 0 0 1 1.5-1.5z"/><path d="M13.5 3.5V8H18"/>',
    zip: '<path d="M6 3.5h12a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H6A1.5 1.5 0 0 1 4.5 19V5A1.5 1.5 0 0 1 6 3.5z"/><path d="M10.5 3.5v4.6M13.5 3.5v4.6M10.5 8.1h3M10.5 11h3M12 11v4.2"/>',
    download: '<path d="M12 4v10.5"/><path d="M7.6 10.3L12 14.7l4.4-4.4"/><path d="M4.5 17v2a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5v-2"/>',
    clock: '<circle cx="12" cy="12" r="8.4"/><path d="M12 7.6v4.6l3 1.8"/>',
    sparkle: '<path d="M11 4.5l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z"/><path d="M18.2 15l.7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7z"/>',
    shield: '<path d="M12 3.8l7 2.5v5.4c0 4.2-2.9 7.6-7 8.5-4.1-.9-7-4.3-7-8.5V6.3z"/><path d="M9.2 12.1l2 2 3.6-3.8"/>',
    arrowleft: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6.5 9.5V19a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1V9.5"/>',
    chat: '<path d="M20 11.8c0 3.4-3.6 6.2-8 6.2-.8 0-1.6-.1-2.4-.3L5.5 20l1.1-3C5.3 15.6 4 13.8 4 11.8 4 8.4 7.6 5.6 12 5.6s8 2.8 8 6.2z"/>',
    trash: '<path d="M4.5 7h15"/><path d="M9 7V4.8h6V7"/><path d="M6.5 7l.8 12a1.5 1.5 0 0 0 1.5 1.4h6.4a1.5 1.5 0 0 0 1.5-1.4l.8-12"/>',
    up: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    down: '<path d="M12 5v14M6 13l6 6 6-6"/>',
    tool: '<path d="M14.5 6.5a4 4 0 0 1 5.2 5.2l-8.9 8.9a2.1 2.1 0 0 1-3 0l-2.4-2.4a2.1 2.1 0 0 1 0-3l8.9-8.9z"/><path d="M6.2 14.8l3 3"/>'
  };
  function icoMarkup(name, cls) {
    var inner = ICONS[name] || ICONS.sparkle;
    return '<svg class="icn' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  TU.icon = icoMarkup;
  function applyIcons(html) {
    return String(html || '').replace(/<i data-i="([a-z0-9-]+)"(?: class="([^"]*)")?><\/i>/g, function (m, n, c) { return icoMarkup(n, c || ''); });
  }
  TU.applyIcons = applyIcons;

  /* 로컬 벤더 라이브러리 지연 로딩 (CDN 아님) */
  var vendorPromises = {};
  var VENDOR = {
    pdflib: ['vendor/pdf-lib.min.js'],
    pdfjs: ['vendor/pdf.min.js'],
    heic: ['vendor/heic2any.min.js'],
    jszip: ['vendor/jszip.min.js'],
    qrcode: ['vendor/qrcode.min.js']
  };
  TU.vendor = function (name) {
    if (vendorPromises[name]) return vendorPromises[name];
    var files = VENDOR[name] || [];
    var chain = Promise.resolve();
    files.forEach(function (src) {
      chain = chain.then(function () {
        return new Promise(function (res, rej) {
          var s = document.createElement('script');
          s.src = src; s.async = true;
          s.onload = function () { res(); };
          s.onerror = function () { rej(new Error('도구 부품을 불러오지 못했어요. 인터넷 연결을 확인해 주세요.')); };
          document.head.appendChild(s);
        });
      });
    });
    chain = chain.then(function () {
      if (name === 'pdfjs' && window.pdfjsLib) {
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'vendor/pdf.worker.min.js'; } catch (e) {}
      }
      if (name === 'qrcode' && window.qrcode && window.qrcode.stringToBytesFuncs) {
        try { window.qrcode.stringToBytes = window.qrcode.stringToBytesFuncs['UTF-8']; } catch (e) {}
      }
    });
    vendorPromises[name] = chain.catch(function (err) { delete vendorPromises[name]; throw err; });
    return vendorPromises[name];
  };

  /* 이름 나누기: 줄바꿈 · 쉼표 */
  TU.parseNames = function (text) {
    return String(text || '').split(/[\n,，、;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
  };

  /* 캔버스 글자 줄바꿈(한글은 글자 단위) */
  TU.wrapText = function (ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (para) {
      if (!para) { out.push(''); return; }
      var line = '';
      for (var i = 0; i < para.length; i++) {
        var ch = para[i];
        if (ctx.measureText(line + ch).width > maxW && line) { out.push(line); line = ch; }
        else line += ch;
      }
      if (line) out.push(line);
    });
    return out;
  };

  TU.roundRect = function (ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  };

  /* A4 인쇄: 캔버스들을 차례로 인쇄 영역에 옮긴다 */
  TU.printCanvases = function (canvases) {
    var area = document.getElementById('printArea');
    area.innerHTML = '';
    var imgs = canvases.map(function (c) {
      var img = document.createElement('img');
      img.alt = '';
      img.src = c.toDataURL('image/jpeg', 0.95);
      area.appendChild(img);
      return img;
    });
    var wait = Promise.all(imgs.map(function (im) {
      if (im.decode) return im.decode().catch(function () {});
      return Promise.resolve();
    }));
    return wait.then(function () {
      setTimeout(function () { window.print(); }, 60);
    });
  };

  TU.readBuf = function (file) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = function () { rej(new Error('파일을 읽지 못했어요.')); };
      r.readAsArrayBuffer(file);
    });
  };

  /* ── 분류 ───────────────────────────────────────────── */
  var CATS = [
    { id: 'all', name: '전체' },
    { id: 'photo', name: '사진·이미지' },
    { id: 'pdf', name: 'PDF' },
    { id: 'class', name: '교실·인쇄' }
  ];
  var activeCat = 'all';

  /* ── 도구 등록 · 화면 ───────────────────────────────── */
  var registry = [], byId = {}, inited = {}, currentId = null;
  var TI = {};

  function register(def) {
    registry.push(def);
    byId[def.id] = def;
    TI[def.id] = def;
  }

  function buildUI() {
    var cards = document.getElementById('toolCards');
    var tabs = document.getElementById('toolTabs');
    var panels = document.getElementById('toolPanels');
    var catbar = document.getElementById('catbar');

    /* 분류 칩 */
    if (catbar) {
      CATS.forEach(function (c) {
        var n = c.id === 'all' ? registry.length : registry.filter(function (d) { return d.cat === c.id; }).length;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'cat' + (c.id === activeCat ? ' on' : '');
        b.dataset.cat = c.id; b.setAttribute('role', 'tab');
        b.innerHTML = c.name + ' <span>' + n + '</span>';
        b.addEventListener('click', function () { activeCat = c.id; applyFilter(); });
        catbar.appendChild(b);
      });
    }

    registry.forEach(function (d, i) {
      var tint = d.tint || 'coral';
      var a = document.createElement('a');
      a.className = 'tcard';
      a.href = '#/t/' + d.id;
      a.dataset.tool = d.id;
      a.dataset.cat = d.cat || 'class';
      a.innerHTML =
        '<div class="tc-top"><span class="ico ico-' + tint + '">' + icoMarkup(d.icon || 'sparkle') + '</span>' +
          '<span class="num">' + (i + 1 < 10 ? '0' : '') + (i + 1) + '</span></div>' +
        '<h3>' + d.name + (d.badge ? ' <span class="badge">' + d.badge + '</span>' : '') + '</h3>' +
        '<p>' + d.desc + '</p>' +
        '<span class="go">열기 →</span>';
      cards.appendChild(a);

      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('role', 'tab'); b.dataset.tool = d.id;
      b.innerHTML = icoMarkup(d.icon || 'sparkle') + '<span>' + (d.tab || d.name) + '</span>';
      b.addEventListener('click', function () { location.hash = '#/t/' + d.id; });
      tabs.appendChild(b);

      var sec = document.createElement('section');
      sec.className = 'panel';
      sec.hidden = true;
      sec.dataset.panel = d.id;
      sec.innerHTML = applyIcons(d.html || '');
      panels.appendChild(sec);
      d._el = sec;
    });
    applyFilter();
  }

  function applyFilter() {
    TU.$$('#toolCards .tcard').forEach(function (el) {
      el.hidden = !(activeCat === 'all' || el.dataset.cat === activeCat);
    });
    TU.$$('#catbar button').forEach(function (b) {
      var on = b.dataset.cat === activeCat;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
    });
  }

  function showHome() {
    document.getElementById('home').hidden = false;
    document.getElementById('toolView').hidden = true;
    currentId = null;
    window.scrollTo(0, 0);
    document.title = '선생님 무료 도구함 13종 | 로뎀나무EDU';
    document.body.dataset.view = 'home';
  }

  function showTool(id) {
    var d = byId[id];
    document.getElementById('home').hidden = true;
    document.getElementById('toolView').hidden = false;
    document.body.dataset.view = 'tool';
    registry.forEach(function (x) { x._el.hidden = x.id !== id; });
    TU.$$('#toolTabs button').forEach(function (b) {
      var on = b.dataset.tool === id;
      b.classList.toggle('on', on);
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      if (on && b.scrollIntoView) {
        try { b.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) {}
      }
    });
    var title = document.getElementById('toolTitle');
    title.innerHTML = '<span class="tico ico-' + (d.tint || 'coral') + '">' + icoMarkup(d.icon || 'sparkle') + '</span>' +
      '<span class="tt">' + d.name + (d.badge ? ' <span class="badge">' + d.badge + '</span>' : '') + '</span>';
    document.getElementById('toolSub').textContent = d.sub || d.desc;
    document.title = d.name + ' | 선생님 무료 도구함';
    var changed = currentId !== id;
    if (!inited[id]) {
      inited[id] = true;
      try { if (d.init) d.init(d._el); }
      catch (e) { console.error(e); TU.toast('도구를 준비하지 못했어요: ' + e.message, true); }
    }
    if (changed) { currentId = id; window.scrollTo(0, 0); }
    try { if (d.onShow) d.onShow(); } catch (e2) { console.error(e2); }
  }

  function route() {
    var m = /^#\/t\/([a-z0-9-]+)/.exec(location.hash || '');
    if (m && byId[m[1]]) showTool(m[1]);
    else showHome();
  }

  function boot() {
    buildUI();
    var back = document.getElementById('backBtn');
    if (back) back.addEventListener('click', function () { location.hash = '#/'; });
    window.addEventListener('hashchange', route);
    route();
  }

  window.TU = TU;
  window.Tools = {
    register: register, boot: boot, byId: byId, registry: registry,
    get current() { return currentId; },
    debug: {}
  };
})();
