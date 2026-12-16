/* 선생님 무료 도구함 — 도구 11~13
   11 HEIC → JPG · 12 사진 모음(콜라주) 만들기 · 13 칭찬 상장·카드 만들기 */
(function () {
  'use strict';
  var $ = TU.$, $$ = TU.$$;
  var FONT = '"Pretendard","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  function font(weight, px) { return weight + ' ' + px + 'px ' + FONT; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s).replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }); }

  /* ══════════════════════════════════════════════════════════
     11. HEIC → JPG
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="hc-file"><span class="di"><i data-i="upload"></i></span><b>아이폰 사진(.heic) 고르기</b><span>여러 장 한 번에 선택할 수 있어요 · .heic · .heif</span></label>' +
      '<input type="file" id="hc-file" accept=".heic,.heif,image/heic,image/heif" multiple hidden>' +
      '<div id="hc-work" hidden>' +
        '<div class="box">' +
          '<label class="field-row">저장 형식 <span class="chips seg" id="hc-fmt" style="margin-top:0">' +
            '<button type="button" class="chip on" data-f="jpg">JPG</button><button type="button" class="chip" data-f="png">PNG</button></span></label>' +
          '<p class="hc-status" id="hc-status"></p>' +
        '</div>' +
        '<ul class="hc-list" id="hc-list"></ul>' +
        '<div class="btnrow"><button type="button" class="btn mint" id="hc-zip" disabled><i data-i="zip"></i> ZIP 일괄 저장</button></div>' +
      '</div>';

    var items = [], fmt = 'jpg', runToken = 0;

    function init(root) {
      var listEl = document.getElementById('hc-list');
      var statusEl = document.getElementById('hc-status');
      var zipBtn = document.getElementById('hc-zip');

      function rowFor(it, idx) {
        var li = document.createElement('li');
        li.className = 'fileitem' + (it.out || it.err ? '' : ' proc');
        li.innerHTML = '<span class="idx">' + (idx + 1) + '</span>' +
          '<div class="thumb">' + (it.out ? '<img alt="" src="' + it.out.url + '">' : (it.err ? TU.icon('file') : TU.icon('clock'))) + '</div>' +
          '<div class="meta"><div class="name">' + esc(it.name) + '</div><div class="sub"></div></div>' +
          '<div class="acts">' + (it.out ? '<button type="button" class="save-pill" data-act="dl">' + TU.icon('download') + ' ' + it.out.ext.toUpperCase() + '</button>' : '') + '</div>';
        var sub = li.querySelector('.sub');
        if (it.out) sub.innerHTML = '변환 완료 · 원본 ' + TU.fmtBytes(it.origSize) + ' → <b>' + TU.fmtBytes(it.out.blob.size) + '</b> · ' + it.out.w + '×' + it.out.h;
        else if (it.err) sub.innerHTML = '<span style="color:#A4524B;font-weight:700">' + esc(it.err) + '</span>';
        else sub.textContent = '변환 중… (' + TU.fmtBytes(it.origSize) + ')';
        var dl = li.querySelector('[data-act="dl"]');
        if (dl) dl.addEventListener('click', function () { TU.downloadBlob(it.out.blob, it.out.name); });
        return li;
      }
      function renderAll() {
        listEl.innerHTML = '';
        items.forEach(function (it, i) { listEl.appendChild(rowFor(it, i)); });
        var done = items.filter(function (it) { return it.out; }).length;
        zipBtn.disabled = done === 0;
      }
      function updateRow(it) {
        var idx = items.indexOf(it); if (idx < 0) return;
        var old = listEl.children[idx];
        var li = rowFor(it, idx);
        if (old) listEl.replaceChild(li, old); else listEl.appendChild(li);
      }

      async function convertAll() {
        var my = ++runToken;
        statusEl.textContent = '변환을 시작해요…';
        zipBtn.disabled = true;
        items.forEach(function (it) { it.out = null; it.err = null; });
        renderAll();
        try { await TU.vendor('heic'); }
        catch (err) { statusEl.textContent = err.message; TU.toast(err.message, true); return; }
        var toType = fmt === 'png' ? 'image/png' : 'image/jpeg';
        var done = 0;
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          statusEl.textContent = '변환 중… ' + (i + 1) + ' / ' + items.length;
          try {
            var res = await heic2any({ blob: it.file, toType: toType, quality: 0.92 });
            var blob = Array.isArray(res) ? res[0] : res;
            if (!blob) throw new Error('변환 결과가 비어 있어요');
            var img = await TU.loadImage(blob);
            if (my !== runToken) return;
            it.out = { blob: blob, url: URL.createObjectURL(blob), ext: fmt, w: img.width, h: img.height, name: (it.name.replace(/\.[^.]+$/, '')) + '.' + fmt };
            done++;
          } catch (err) {
            if (my !== runToken) return;
            it.err = '이 파일은 변환할 수 없어요';
          }
          updateRow(it);
          if (i === items.length - 1) statusEl.textContent = done + ' / ' + items.length + '장을 ' + fmt.toUpperCase() + '로 바꿨어요';
        }
        zipBtn.disabled = done === 0;
        if (done) TU.toast(done + '장을 ' + fmt.toUpperCase() + '로 변환했어요');
      }

      document.getElementById('hc-file').addEventListener('change', function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        if (!files.length) return;
        files.forEach(function (f) { items.push({ file: f, name: f.name, origSize: f.size, out: null, err: null }); });
        var drop = document.querySelector('#hc-work').parentNode.querySelector('.drop');
        drop.classList.add('sm');
        drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + items.length + '장 선택됨</b><span>사진을 더 고르려면 누르세요</span>';
        document.getElementById('hc-work').hidden = false;
        renderAll();
        convertAll();
      });
      $$('#hc-fmt .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.dataset.f === fmt) return;
          fmt = b.dataset.f;
          $$('#hc-fmt .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          if (items.length) convertAll();
        });
      });
      zipBtn.addEventListener('click', async function () {
        var ok = items.filter(function (it) { return it.out; });
        if (!ok.length) return;
        var btn = this; btn.disabled = true;
        try {
          await TU.vendor('jszip');
          var zip = new JSZip();
          ok.forEach(function (it) { zip.file(it.out.name, it.out.blob); });
          var z = await zip.generateAsync({ type: 'blob' });
          TU.downloadBlob(z, '아이폰_사진_' + fmt.toUpperCase() + '.zip');
          TU.toast(ok.length + '장을 ZIP 하나로 저장했어요');
        } catch (err) { console.error(err); TU.toast(err.message || 'ZIP을 만들지 못했어요', true); }
        btn.disabled = false;
      });
    }

    Tools.register({
      id: 'heic', name: 'HEIC → JPG', icon: 'heic', tint: 'sky', cat: 'photo', tab: 'HEIC → JPG',
      desc: '아이폰 사진을 바로 JPG로 변환',
      sub: '아이폰 사진(.heic)을 누구나 열 수 있는 JPG나 PNG로 바꿔요. 여러 장을 한 번에 ZIP으로 저장할 수 있어요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     12. 사진 모음(콜라주) 만들기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="cl-file"><span class="di"><i data-i="upload"></i></span><b>활동 사진 고르기 (2~6장)</b><span>알림장·학급 소식지에 딱 좋은 한 장으로 묶어요</span></label>' +
      '<input type="file" id="cl-file" accept="image/*" multiple hidden>' +
      '<div id="cl-work" hidden>' +
        '<div class="box">' +
          '<h4 class="box-t">레이아웃</h4>' +
          '<div class="chips" id="cl-layout">' +
            '<button type="button" class="chip on" data-layout="2h">2장 가로</button>' +
            '<button type="button" class="chip" data-layout="2x2">2×2 4컷</button>' +
            '<button type="button" class="chip" data-layout="3x2">3×2 6컷</button>' +
            '<button type="button" class="chip" data-layout="1p2">1+2컷</button>' +
          '</div>' +
          '<label class="slider-row" style="margin-top:14px">테두리 둥글기 <input type="range" id="cl-radius" min="0" max="60" value="26"><span id="cl-radiusv">26</span></label>' +
          '<label class="slider-row">사진 간격 <input type="range" id="cl-gap" min="0" max="40" value="14"><span id="cl-gapv">14</span></label>' +
          '<h4>배경색</h4>' +
          '<div class="chips" id="cl-bgs">' +
            '<button type="button" class="chip sw on" data-bg="#FFF9F0" style="background:#FFF9F0" aria-label="크림"></button>' +
            '<button type="button" class="chip sw" data-bg="#FDECEC" style="background:#FDECEC" aria-label="핑크"></button>' +
            '<button type="button" class="chip sw" data-bg="#E8F3E8" style="background:#E8F3E8" aria-label="민트"></button>' +
            '<button type="button" class="chip sw" data-bg="#E6F0FA" style="background:#E6F0FA" aria-label="스카이"></button>' +
            '<button type="button" class="chip sw" data-bg="#EFEAF8" style="background:#EFEAF8" aria-label="라벤더"></button>' +
            '<button type="button" class="chip sw" data-bg="#FFF4D6" style="background:#FFF4D6" aria-label="버터"></button>' +
            '<button type="button" class="chip sw" data-bg="#FFFFFF" style="background:#FFFFFF" aria-label="화이트"></button>' +
            '<input type="color" id="cl-custom" value="#FFF9F0" aria-label="직접 색 고르기" style="width:38px;height:34px;border:0;background:none;padding:0">' +
          '</div>' +
          '<div class="grid2">' +
            '<label class="field">제목 문구 <input id="cl-title" maxlength="40" placeholder="예: 우리 반 가을 소풍"></label>' +
            '<label class="field">반 이름 · 날짜 <input id="cl-sub" maxlength="50" placeholder="예: 해님반 · 2026. 10. 12"></label>' +
          '</div>' +
          '<label class="check"><input type="checkbox" id="cl-frame" checked> 사진에 흰 테두리 (폴라로이드 느낌)</label>' +
        '</div>' +
        '<div class="paper-preview"><canvas id="cl-canvas" width="1600" height="1200"></canvas></div>' +
        '<p class="hint" id="cl-info" style="text-align:center"></p>' +
        '<div class="btnrow">' +
          '<button type="button" class="btn primary" id="cl-png"><i data-i="download"></i> 고화질 PNG 저장</button>' +
          '<button type="button" class="btn mint" id="cl-jpg"><i data-i="download"></i> JPG 저장</button>' +
        '</div>' +
      '</div>';

    var W = 1600, H = 1200;
    var S = { layout: '2h', radius: 26, gap: 14, bg: '#FFF9F0', frame: true, photos: [] };
    var canvas, ctx;

    function cellsFor(layout, x, y, w, h, g) {
      var out = [];
      if (layout === '2h') {
        var cw = (w - g) / 2;
        out = [[x, y, cw, h], [x + cw + g, y, cw, h]];
      } else if (layout === '2x2') {
        var w2 = (w - g) / 2, h2 = (h - g) / 2;
        out = [[x, y, w2, h2], [x + w2 + g, y, w2, h2], [x, y + h2 + g, w2, h2], [x + w2 + g, y + h2 + g, w2, h2]];
      } else if (layout === '3x2') {
        var w3 = (w - g * 2) / 3, h3 = (h - g) / 2;
        for (var r = 0; r < 2; r++) for (var c = 0; c < 3; c++) out.push([x + c * (w3 + g), y + r * (h3 + g), w3, h3]);
      } else { /* 1p2 */
        var lw = Math.round(w * 0.54), rw = w - lw - g, rh = (h - g) / 2;
        out = [[x, y, lw, h], [x + lw + g, y, rw, rh], [x + lw + g, y + rh + g, rw, rh]];
      }
      return out;
    }
    var MAXCELLS = { '2h': 2, '2x2': 4, '3x2': 6, '1p2': 3 };

    function drawPhoto(c, img, x, y, w, h, r) {
      c.save();
      TU.roundRect(c, x, y, w, h, r); c.clip();
      var sc = Math.max(w / img.width, h / img.height);
      var dw = img.width * sc, dh = img.height * sc;
      c.imageSmoothingQuality = 'high';
      c.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
      c.restore();
    }

    function render() {
      if (!ctx) return;
      var c = ctx;
      c.save();
      c.clearRect(0, 0, W, H);
      c.fillStyle = S.bg; c.fillRect(0, 0, W, H);
      var title = document.getElementById('cl-title').value.trim();
      var sub = document.getElementById('cl-sub').value.trim();
      var padX = 56, padTop = title ? 66 : 50, padBot = sub ? 78 : 50;
      var titleH = title ? 104 : 0, subH = sub ? 66 : 0;
      if (title) {
        c.fillStyle = '#26241F'; c.textAlign = 'center'; c.textBaseline = 'middle';
        var ts = 58; c.font = font(800, ts);
        while (c.measureText(title).width > W - padX * 2 && ts > 30) { ts -= 3; c.font = font(800, ts); }
        c.fillText(title, W / 2, padTop + 46);
      }
      var ax = padX, ay = padTop + titleH, aw = W - padX * 2, ah = H - padTop - padBot - titleH - subH;
      var cells = cellsFor(S.layout, ax, ay, aw, ah, S.gap);
      var frameInset = S.frame ? 12 : 0;
      for (var i = 0; i < cells.length; i++) {
        var cell = cells[i];
        var img = S.photos[i];
        if (S.frame) {
          c.save();
          c.shadowColor = 'rgba(70,55,40,.14)'; c.shadowBlur = 18; c.shadowOffsetY = 5;
          c.fillStyle = '#FFFFFF';
          TU.roundRect(c, cell[0], cell[1], cell[2], cell[3], S.radius + 4); c.fill();
          c.restore();
        }
        if (!img) continue;
        var px = cell[0] + frameInset, py = cell[1] + frameInset, pw = cell[2] - frameInset * 2, ph = cell[3] - frameInset * 2;
        drawPhoto(c, img, px, py, pw, ph, Math.max(0, S.radius - (S.frame ? 6 : 0)));
        c.save();
        c.strokeStyle = 'rgba(28,25,20,.07)'; c.lineWidth = 2;
        TU.roundRect(c, px, py, pw, ph, Math.max(0, S.radius - (S.frame ? 6 : 0))); c.stroke();
        c.restore();
      }
      if (sub) {
        c.fillStyle = '#7E786E'; c.textAlign = 'center'; c.textBaseline = 'middle';
        var ss = 36; c.font = font(600, ss);
        while (c.measureText(sub).width > W - padX * 2 && ss > 22) { ss -= 2; c.font = font(600, ss); }
        c.fillText(sub, W / 2, H - padBot + 6);
      }
      c.restore();

      var info = document.getElementById('cl-info');
      var max = MAXCELLS[S.layout];
      if (!S.photos.length) info.textContent = '사진을 고르면 여기에 콜라주가 미리 보여요.';
      else info.textContent = '사진 ' + S.photos.length + '장 · 이 레이아웃은 ' + max + '칸까지예요' + (S.photos.length > max ? ' (앞의 ' + max + '장만 보여요)' : '');
    }
    var renderDeb = TU.debounce(render, 110);

    function init(root) {
      canvas = document.getElementById('cl-canvas');
      ctx = canvas.getContext('2d');
      $$('#cl-layout .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          S.layout = b.dataset.layout;
          $$('#cl-layout .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
      document.getElementById('cl-radius').addEventListener('input', function () {
        S.radius = parseInt(this.value, 10); document.getElementById('cl-radiusv').textContent = this.value; renderDeb();
      });
      document.getElementById('cl-gap').addEventListener('input', function () {
        S.gap = parseInt(this.value, 10); document.getElementById('cl-gapv').textContent = this.value; renderDeb();
      });
      $$('#cl-bgs .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          S.bg = b.dataset.bg;
          $$('#cl-bgs .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
      });
      document.getElementById('cl-custom').addEventListener('input', function () {
        S.bg = this.value;
        $$('#cl-bgs .chip').forEach(function (x) { x.classList.remove('on'); });
        renderDeb();
      });
      document.getElementById('cl-title').addEventListener('input', renderDeb);
      document.getElementById('cl-sub').addEventListener('input', renderDeb);
      document.getElementById('cl-frame').addEventListener('change', function () { S.frame = this.checked; render(); });

      document.getElementById('cl-file').addEventListener('change', async function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        if (!files.length) return;
        var drop = document.querySelector('#cl-work').parentNode.querySelector('.drop');
        drop.querySelector('b').textContent = '사진 불러오는 중…';
        var loaded = [];
        for (var i = 0; i < files.length && loaded.length < 6; i++) {
          try { loaded.push(await TU.loadImageFile(files[i])); }
          catch (err) { TU.toast(files[i].name + '은(는) 열 수 없어요', true); }
        }
        S.photos = loaded;
        drop.classList.add('sm');
        drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>사진 ' + loaded.length + '장 선택됨</b><span>다시 고르면 이 사진들로 바뀌어요</span>';
        document.getElementById('cl-work').hidden = false;
        render();
      });

      document.getElementById('cl-png').addEventListener('click', async function () {
        await TU.downloadCanvas(canvas, '사진모음.png', 'image/png');
        TU.toast('사진 모음을 PNG로 저장했어요 (' + W + ' × ' + H + 'px)');
      });
      document.getElementById('cl-jpg').addEventListener('click', async function () {
        await TU.downloadCanvas(canvas, '사진모음.jpg', 'image/jpeg', 0.93);
        TU.toast('사진 모음을 JPG로 저장했어요');
      });
      render();
    }

    Tools.register({
      id: 'collage', name: '사진 모음(콜라주) 만들기', icon: 'collage', tint: 'mint', cat: 'photo', tab: '사진 모음',
      desc: '활동 사진을 알림장용 한 장으로',
      sub: '활동 사진 2~6장을 레이아웃에 맞춰 예쁜 한 장으로 묶어요. 둥글기·간격·파스텔 배경과 제목, 반 이름·날짜를 넣어 알림장에 딱 맞게 저장하세요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     13. 칭찬 상장·카드 만들기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var TPL = {
      bear:    { name: '곰돌이', bg: '#FFF8E6', line: '#DFB77C', accent: '#B98551', ink: '#5B4636', soft: '#FBEBCF', sub: '#8A6F58' },
      rabbit:  { name: '토끼',   bg: '#FDF0F0', line: '#EEB0B9', accent: '#DD7F91', ink: '#8A4A55', soft: '#F9DDE0', sub: '#9B6A73' },
      rainbow: { name: '무지개', bg: '#F2F8FD', line: '#9CC1E8', accent: '#5E8FBC', ink: '#40607F', soft: '#DCECF9', sub: '#64809A' },
      star:    { name: '별님',   bg: '#F5F1FB', line: '#B9A4DE', accent: '#8B70BF', ink: '#5F4B86', soft: '#E4D9F5', sub: '#7B6B97' },
      flower:  { name: '꽃밭',   bg: '#F0F7EE', line: '#9BCAA2', accent: '#5E996E', ink: '#3F6B4E', soft: '#D8ECD6', sub: '#66816C' },
      crown:   { name: '왕관',   bg: '#FFF9EC', line: '#E2BA62', accent: '#C4922F', ink: '#6E5217', soft: '#F8E6B7', sub: '#8C7440' }
    };
    var ORDER = ['bear', 'rabbit', 'rainbow', 'star', 'flower', 'crown'];
    var PRESETS = ['씩씩이상', '배려상', '정리왕상', '다정이상', '미소상', '성실상', '창의상', '최고상'];
    var W = 1654, H = 2339;
    var S = { tpl: 'bear' };

    var HTML =
      '<div class="box">' +
        '<div class="grid2">' +
          '<label class="field">상 이름 <input id="aw-title" maxlength="20" value="씩씩이상"></label>' +
          '<label class="field">아이 이름 <input id="aw-name" maxlength="20" value="김민준"></label>' +
        '</div>' +
        '<div class="chips" id="aw-chips" aria-label="추천 상 이름"></div>' +
        '<label class="field" style="margin-top:12px">칭찬 한마디 <textarea id="aw-msg" rows="3" maxlength="160">매일 아침 밝은 미소로 인사해 주는 우리 반의 햇살! 오늘 모험 활동에서도 씩씩하게 도전했어요.</textarea></label>' +
        '<div class="grid2">' +
          '<label class="field">날짜 <input id="aw-date" maxlength="24"></label>' +
          '<label class="field">반 이름 <input id="aw-class" maxlength="20" value="해님반"></label>' +
        '</div>' +
        '<label class="field" style="margin-top:12px">원 이름 <input id="aw-org" maxlength="24" placeholder="예: 로뎀나무유치원"></label>' +
        '<h4>테두리 템플릿</h4>' +
        '<div class="chips" id="aw-tpl"></div>' +
      '</div>' +
      '<div class="paper-preview"><canvas id="aw-canvas" width="1654" height="2339"></canvas></div>' +
      '<div class="btnrow">' +
        '<button type="button" class="btn primary" id="aw-print"><i data-i="print"></i> A4 인쇄하기</button>' +
        '<button type="button" class="btn mint" id="aw-png"><i data-i="download"></i> PNG 저장</button>' +
        '<button type="button" class="btn ghost" id="aw-jpg"><i data-i="download"></i> JPG 저장</button>' +
      '</div>';

    function starPath(c, cx, cy, ro, ri, n) {
      c.beginPath();
      for (var i = 0; i < n * 2; i++) {
        var rr = i % 2 ? ri : ro, a = -Math.PI / 2 + i * Math.PI / n;
        if (i === 0) c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      c.closePath();
    }
    function drawSpaced(c, text, cx, y, spacing) {
      var chars = Array.from(text), ws = chars.map(function (ch) { return c.measureText(ch).width; });
      var total = ws.reduce(function (a, b) { return a + b; }, 0) + spacing * (chars.length - 1);
      var x = cx - total / 2;
      c.textAlign = 'left';
      chars.forEach(function (ch, i) { c.fillText(ch, x, y); x += ws[i] + spacing; });
      c.textAlign = 'center';
    }
    function bearHead(c, cx, cy, r, t) {
      c.save();
      c.fillStyle = t.soft; c.strokeStyle = t.line; c.lineWidth = 5;
      [-1, 1].forEach(function (d) { c.beginPath(); c.arc(cx + d * r * 0.62, cy - r * 0.62, r * 0.32, 0, 6.3); c.fill(); c.stroke(); });
      c.beginPath(); c.arc(cx, cy, r, 0, 6.3); c.fill(); c.stroke();
      c.fillStyle = '#FFFDF8'; c.beginPath(); c.ellipse(cx, cy + r * 0.3, r * 0.42, r * 0.32, 0, 0, 6.3); c.fill();
      c.fillStyle = t.ink;
      c.beginPath(); c.arc(cx - r * 0.32, cy - r * 0.1, r * 0.075, 0, 6.3); c.fill();
      c.beginPath(); c.arc(cx + r * 0.32, cy - r * 0.1, r * 0.075, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(cx, cy + r * 0.18, r * 0.1, r * 0.07, 0, 0, 6.3); c.fill();
      c.strokeStyle = t.ink; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.arc(cx, cy + r * 0.3, r * 0.16, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
      c.restore();
    }
    function rabbitHead(c, cx, cy, r, t) {
      c.save();
      c.fillStyle = t.soft; c.strokeStyle = t.line; c.lineWidth = 5;
      [-1, 1].forEach(function (d) {
        c.beginPath(); c.ellipse(cx + d * r * 0.34, cy - r * 0.82, r * 0.2, r * 0.5, d * 0.14, 0, 6.3); c.fill(); c.stroke();
      });
      c.fillStyle = '#F7C6CF';
      [-1, 1].forEach(function (d) { c.beginPath(); c.ellipse(cx + d * r * 0.34, cy - r * 0.82, r * 0.08, r * 0.3, d * 0.14, 0, 6.3); c.fill(); });
      c.fillStyle = '#FFFFFF'; c.strokeStyle = t.line; c.lineWidth = 5;
      c.beginPath(); c.ellipse(cx, cy, r * 0.86, r * 0.76, 0, 0, 6.3); c.fill(); c.stroke();
      c.fillStyle = t.ink;
      c.beginPath(); c.arc(cx - r * 0.3, cy - r * 0.02, r * 0.075, 0, 6.3); c.fill();
      c.beginPath(); c.arc(cx + r * 0.3, cy - r * 0.02, r * 0.075, 0, 6.3); c.fill();
      c.fillStyle = '#E8909F'; c.beginPath(); c.moveTo(cx, cy + r * 0.18); c.lineTo(cx - r * 0.09, cy + r * 0.09); c.lineTo(cx + r * 0.09, cy + r * 0.09); c.closePath(); c.fill();
      c.restore();
    }
    function flower(c, cx, cy, r, petal, center) {
      c.save();
      c.fillStyle = petal;
      for (var i = 0; i < 5; i++) {
        var a = i * Math.PI * 2 / 5 - Math.PI / 2;
        c.beginPath(); c.arc(cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62, r * 0.46, 0, 6.3); c.fill();
      }
      c.fillStyle = center; c.beginPath(); c.arc(cx, cy, r * 0.42, 0, 6.3); c.fill();
      c.restore();
    }
    function crown(c, cx, cy, w, t) {
      c.save();
      var h = w * 0.62;
      c.fillStyle = t.soft; c.strokeStyle = t.line; c.lineWidth = 6; c.lineJoin = 'round';
      c.beginPath();
      c.moveTo(cx - w / 2, cy + h * 0.42);
      c.lineTo(cx - w / 2, cy - h * 0.28);
      c.lineTo(cx - w * 0.24, cy + h * 0.06);
      c.lineTo(cx, cy - h * 0.5);
      c.lineTo(cx + w * 0.24, cy + h * 0.06);
      c.lineTo(cx + w / 2, cy - h * 0.28);
      c.lineTo(cx + w / 2, cy + h * 0.42);
      c.closePath(); c.fill(); c.stroke();
      c.fillStyle = t.accent;
      [[-0.5, -0.3], [0, -0.52], [0.5, -0.3]].forEach(function (p) { c.beginPath(); c.arc(cx + p[0] * w, cy + p[1] * h, 12, 0, 6.3); c.fill(); });
      c.restore();
    }

    function decorate(c, t, id) {
      var cx = W / 2;
      c.save();
      if (id === 'bear') {
        bearHead(c, 190, 190, 78, t);
        bearHead(c, W - 162, H - 162, 58, t);
      } else if (id === 'rabbit') {
        rabbitHead(c, 200, 210, 74, t);
        rabbitHead(c, W - 170, H - 172, 56, t);
      } else if (id === 'rainbow') {
        var cols = ['#F6A6A6', '#F9CC8C', '#F7E39A', '#A8D8B0', '#A9C8EC', '#C7B2E4'];
        cols.forEach(function (col, i) {
          c.strokeStyle = col; c.lineWidth = 16; c.globalAlpha = 0.85;
          c.beginPath(); c.arc(W - 150, 150, 290 - i * 17, Math.PI * 0.5, Math.PI * 1.02); c.stroke();
          c.beginPath(); c.arc(150, H - 150, 250 - i * 17, Math.PI * 1.5, Math.PI * 2.02); c.stroke();
        });
        c.globalAlpha = 0.9; c.fillStyle = '#FFFFFF';
        [[W - 430, 200, 54], [W - 520, 250, 36], [220, H - 260, 42]].forEach(function (p) {
          c.beginPath(); c.arc(p[0] - p[2] * 0.8, p[1], p[2] * 0.6, 0, 6.3); c.fill();
          c.beginPath(); c.arc(p[0], p[1] - p[2] * 0.25, p[2] * 0.8, 0, 6.3); c.fill();
          c.beginPath(); c.arc(p[0] + p[2] * 0.8, p[1], p[2] * 0.6, 0, 6.3); c.fill();
        });
      } else if (id === 'star') {
        c.fillStyle = t.soft;
        [[190, 200, 64], [300, 270, 30], [W - 168, H - 172, 58], [W - 268, H - 130, 26]].forEach(function (p) { starPath(c, p[0], p[1], p[2], p[2] * 0.46, 5); c.fill(); });
        c.fillStyle = '#FFE59A';
        [[W - 230, 210, 40], [230, H - 210, 46]].forEach(function (p) { starPath(c, p[0], p[1], p[2], p[2] * 0.46, 5); c.fill(); });
        c.fillStyle = t.accent; c.globalAlpha = 0.5;
        [[90, 90, 10], [W - 90, 90, 10], [90, H - 90, 10], [W - 90, H - 90, 10]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, 6.3); c.fill(); });
      } else if (id === 'flower') {
        flower(c, 200, 205, 76, '#F8B7C8', '#FFDF7E');
        flower(c, 310, 290, 34, '#FFF0A6', '#F5A96B');
        flower(c, W - 168, H - 170, 56, '#F8B7C8', '#FFDF7E');
        flower(c, W - 264, H - 236, 27, '#B7DCF4', '#FFDF7E');
        c.fillStyle = t.line; c.globalAlpha = 0.55;
        [[90, 90, 8], [W - 90, 90, 8], [90, H - 90, 8], [W - 90, H - 90, 8]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], p[2], 0, 6.3); c.fill(); });
      } else if (id === 'crown') {
        crown(c, cx, 165, 230, t);
        c.fillStyle = t.soft;
        [[170, H - 160, 38], [W - 170, H - 160, 38]].forEach(function (p) { starPath(c, p[0], p[1], p[2], p[2] * 0.46, 5); c.fill(); });
      }
      c.restore();
    }

    function render() {
      var canvas = document.getElementById('aw-canvas');
      var c = canvas.getContext('2d');
      var t = TPL[S.tpl];
      var title = document.getElementById('aw-title').value.trim() || '칭찬 상장';
      var name = document.getElementById('aw-name').value.trim();
      var msg = document.getElementById('aw-msg').value.trim();
      var date = document.getElementById('aw-date').value.trim();
      var cls = document.getElementById('aw-class').value.trim();
      var org = document.getElementById('aw-org').value.trim();

      c.save();
      c.clearRect(0, 0, W, H);
      c.fillStyle = t.bg; c.fillRect(0, 0, W, H);
      /* 은은한 바탕 무늬 점 */
      c.fillStyle = t.line; c.globalAlpha = 0.16;
      for (var gy = 0; gy < 26; gy++) for (var gx = 0; gx < 18; gx++) {
        c.beginPath(); c.arc(60 + gx * 92 + (gy % 2) * 46, 60 + gy * 92, 3, 0, 6.3); c.fill();
      }
      c.globalAlpha = 1;
      /* 테두리 */
      c.strokeStyle = t.line; c.lineWidth = 10;
      TU.roundRect(c, 58, 58, W - 116, H - 116, 76); c.stroke();
      c.strokeStyle = t.accent; c.globalAlpha = 0.42; c.lineWidth = 2.6;
      TU.roundRect(c, 92, 92, W - 184, H - 184, 52); c.stroke();
      c.globalAlpha = 1;

      decorate(c, t, S.tpl);

      var cx = W / 2;
      /* 머리말 */
      c.fillStyle = t.accent; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = font(800, 44);
      drawSpaced(c, '칭찬 상장', cx, 330, 26);
      c.strokeStyle = t.accent; c.globalAlpha = 0.5; c.lineWidth = 3;
      c.beginPath(); c.moveTo(cx - 120, 384); c.lineTo(cx - 22, 384); c.moveTo(cx + 22, 384); c.lineTo(cx + 120, 384); c.stroke();
      c.globalAlpha = 1;
      starPath(c, cx, 384, 16, 7, 5); c.fillStyle = t.accent; c.fill();

      /* 상 이름 (리본 알약) */
      var ts = 138; c.font = font(800, ts);
      while (c.measureText(title).width > 1080 && ts > 60) { ts -= 4; c.font = font(800, ts); }
      var tw = c.measureText(title).width;
      var pw = Math.max(560, tw + 190), ph = 208, py = 480;
      c.save();
      c.shadowColor = 'rgba(90,70,40,.10)'; c.shadowBlur = 22; c.shadowOffsetY = 8;
      c.fillStyle = t.soft; TU.roundRect(c, cx - pw / 2, py - ph / 2, pw, ph, ph / 2); c.fill();
      c.restore();
      c.strokeStyle = t.line; c.lineWidth = 4; TU.roundRect(c, cx - pw / 2, py - ph / 2, pw, ph, ph / 2); c.stroke();
      c.fillStyle = t.ink; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(title, cx, py + 4);

      /* 아이 이름 */
      var ns = 108; c.font = font(800, ns);
      while (c.measureText(name + ' 어린이').width > 1150 && ns > 48) { ns -= 4; c.font = font(800, ns); }
      c.fillStyle = t.ink;
      c.fillText(name ? name + ' 어린이' : '어린이 이름', cx, 690);

      /* 칭찬 한마디 */
      if (msg) {
        var ms = 52, lh = 86;
        c.font = font(500, ms);
        var lines = TU.wrapText(c, msg, 1180);
        if (lines.length > 5) { ms = 44; lh = 74; c.font = font(500, ms); lines = TU.wrapText(c, msg, 1180); }
        var mstart = 830;
        c.fillStyle = t.ink; c.globalAlpha = 0.92;
        c.font = font(500, ms);
        lines.forEach(function (ln, i) { c.fillText(ln, cx, mstart + i * lh); });
        c.globalAlpha = 1;
        var mend = mstart + (lines.length - 1) * lh;
        /* 날짜 */
        if (date) {
          c.font = font(700, 48); c.fillStyle = t.sub;
          c.fillText(date, cx, Math.max(mend + 160, 1380));
        }
      } else if (date) {
        c.font = font(700, 48); c.fillStyle = t.sub;
        c.fillText(date, cx, 1200);
      }

      /* 아래 서명 */
      var by = H - 330;
      if (org) {
        var os = 56; c.font = font(800, os);
        while (c.measureText(org).width > 880 && os > 34) { os -= 2; c.font = font(800, os); }
        c.fillStyle = t.ink; c.fillText(org, cx, by);
      }
      var line2 = (cls ? cls + ' · ' : '') + '선생님 드림';
      c.font = font(600, 44); c.fillStyle = t.sub;
      c.fillText(line2, cx, by + 82);

      /* 참 잘했어요 도장 */
      var sx = W - 250, sy = H - 342, sr = 80;
      c.save();
      c.fillStyle = t.soft; c.beginPath(); c.arc(sx, sy, sr, 0, 6.3); c.fill();
      c.strokeStyle = t.accent; c.lineWidth = 6; c.setLineDash([14, 10]);
      c.beginPath(); c.arc(sx, sy, sr, 0, 6.3); c.stroke();
      c.setLineDash([]);
      starPath(c, sx, sy - 6, 38, 17, 5); c.fillStyle = t.accent; c.fill();
      c.fillStyle = t.accent; c.font = font(800, 22);
      c.fillText('참 잘했어요', sx, sy + 46);
      c.restore();
      c.restore();
    }
    var renderDeb = TU.debounce(render, 130);

    function init(root) {
      var d = new Date();
      document.getElementById('aw-date').value = d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';

      var chips = document.getElementById('aw-chips');
      PRESETS.forEach(function (p) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'chip'; b.textContent = p;
        b.addEventListener('click', function () {
          document.getElementById('aw-title').value = p;
          render();
        });
        chips.appendChild(b);
      });
      var tplWrap = document.getElementById('aw-tpl');
      ORDER.forEach(function (id) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'chip' + (id === S.tpl ? ' on' : ''); b.dataset.tpl = id;
        b.innerHTML = '<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:' + TPL[id].bg + ';border:2px solid ' + TPL[id].line + '"></span>' + TPL[id].name;
        b.addEventListener('click', function () {
          S.tpl = id;
          $$('#aw-tpl .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          render();
        });
        tplWrap.appendChild(b);
      });
      ['aw-title', 'aw-name', 'aw-msg', 'aw-date', 'aw-class', 'aw-org'].forEach(function (id) {
        document.getElementById(id).addEventListener('input', renderDeb);
      });

      document.getElementById('aw-print').addEventListener('click', function () {
        var canvas = document.getElementById('aw-canvas');
        TU.printCanvases([canvas]);
      });
      document.getElementById('aw-png').addEventListener('click', async function () {
        await TU.downloadCanvas(document.getElementById('aw-canvas'), '칭찬상장.png', 'image/png');
        TU.toast('칭찬 상장을 PNG로 저장했어요');
      });
      document.getElementById('aw-jpg').addEventListener('click', async function () {
        await TU.downloadCanvas(document.getElementById('aw-canvas'), '칭찬상장.jpg', 'image/jpeg', 0.94);
        TU.toast('칭찬 상장을 JPG로 저장했어요');
      });
      render();
    }

    Tools.register({
      id: 'award', name: '칭찬 상장·카드 만들기', icon: 'award', tint: 'butter', cat: 'class', tab: '칭찬 상장',
      desc: '예쁜 상장과 칭찬 카드를 A4로',
      sub: '아이 이름, 상 이름, 칭찬 한마디를 넣으면 귀여운 파스텔 상장이 완성돼요. 추천 상 이름 칩으로 빠르게 고르고 A4로 인쇄하거나 이미지로 저장하세요.',
      html: HTML, init: init
    });
  })();
})();
