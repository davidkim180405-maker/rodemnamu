/* 선생님 무료 도구함 — 도구 1~5
   1 이미지 분할인쇄 · 2 얼굴 가리기 · 3 배경 지우기 · 4 사진 용량 줄이기 · 5 이름표 만들기 */
(function () {
  'use strict';
  var $ = TU.$, $$ = TU.$$;
  var FONT = '"Pretendard","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  function font(weight, px) { return weight + ' ' + px + 'px ' + FONT; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ══════════════════════════════════════════════════════════
     1. 이미지 분할인쇄
     ══════════════════════════════════════════════════════════ */
  (function () {
    var state = { img: null, name: '사진', cols: 2, rows: 2, preset: '2x2', ovOn: true, ov: 5, crop: true, fit: 'contain' };

    var HTML =
      '<label class="drop" id="sp-drop" for="sp-file"><span class="di"><i data-i="upload"></i></span><b>사진 선택하기</b><span>JPG · PNG · WEBP · 한 장</span></label>' +
      '<input type="file" id="sp-file" accept="image/*" hidden>' +
      '<div id="sp-work" hidden>' +
        '<div class="box">' +
          '<h4 class="box-t">분할 설정</h4>' +
          '<div class="chips" id="sp-presets">' +
            '<button type="button" class="chip on" data-c="2" data-r="2">2 × 2 (4장)</button>' +
            '<button type="button" class="chip" data-c="3" data-r="3">3 × 3 (9장)</button>' +
            '<button type="button" class="chip" data-c="2" data-r="3">2 × 3 (6장)</button>' +
            '<button type="button" class="chip" data-c="4" data-r="4">4 × 4 (16장)</button>' +
            '<button type="button" class="chip" data-c="0" data-r="0">직접 지정</button>' +
          '</div>' +
          '<div class="grid2" id="sp-custom" hidden>' +
            '<label class="field">가로 칸 수 <input type="number" id="sp-cols" min="1" max="8" value="2"></label>' +
            '<label class="field">세로 칸 수 <input type="number" id="sp-rows" min="1" max="8" value="2"></label>' +
          '</div>' +
          '<label class="check"><input type="checkbox" id="sp-ovon" checked> 풀칠 여백 겹치게 인쇄 <input type="number" id="sp-ov" min="0" max="20" value="5"> mm</label>' +
          '<label class="check"><input type="checkbox" id="sp-crop" checked> 자르기선 표시</label>' +
          '<label class="field-row">사진 맞춤 <select id="sp-fit">' +
            '<option value="contain">전체 보이기 (여백 생김)</option><option value="cover">꽉 채우기 (가장자리 잘림)</option></select></label>' +
          '<p class="split-meta" id="sp-meta"></p>' +
        '</div>' +
        '<div class="box">' +
          '<h4 class="box-t">A4 미리보기</h4>' +
          '<div class="preview-pages" id="sp-preview"></div>' +
        '</div>' +
        '<div class="btnrow">' +
          '<button type="button" class="btn primary" id="sp-print"><i data-i="print"></i> A4 인쇄하기</button>' +
          '<button type="button" class="btn mint" id="sp-pdf"><i data-i="file"></i> PDF로 저장</button>' +
          '<button type="button" class="btn ghost" id="sp-zip"><i data-i="zip"></i> 분할 이미지 ZIP 저장</button>' +
        '</div>' +
      '</div>';

    var A4W = 210, A4H = 297, OUT_W = 1654;

    /* 한 쪽(r, c)을 pageW 폭 A4 캔버스에 그린다 */
    function drawTile(r, c, pageW) {
      var pageH = Math.round(pageW * A4H / A4W);
      var cv = document.createElement('canvas');
      cv.width = pageW; cv.height = pageH;
      var ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, pageW, pageH);
      var img = state.img, cols = state.cols, rows = state.rows;
      var PW = cols * A4W, PH = rows * A4H;
      var s = state.fit === 'cover' ? Math.max(PW / img.width, PH / img.height) : Math.min(PW / img.width, PH / img.height);
      var dw = img.width * s, dh = img.height * s;
      var ox = (PW - dw) / 2, oy = (PH - dh) / 2;
      var ov = state.ovOn ? Math.max(0, state.ov) : 0;
      var x0 = c * A4W, y0 = r * A4H, x1 = x0 + A4W, y1 = y0 + A4H;
      var ex0 = x0 - (c > 0 ? ov : 0), ex1 = x1 + (c < cols - 1 ? ov : 0);
      var ey0 = y0 - (r > 0 ? ov : 0), ey1 = y1 + (r < rows - 1 ? ov : 0);
      var k = Math.max(pageW / (ex1 - ex0), pageH / (ey1 - ey0));
      var tx = (pageW - (ex1 - ex0) * k) / 2 - ex0 * k;
      var ty = (pageH - (ey1 - ey0) * k) / 2 - ey0 * k;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, ox * k + tx, oy * k + ty, dw * k, dh * k);
      if (state.crop) {
        ctx.save();
        ctx.strokeStyle = 'rgba(120,112,105,.75)';
        ctx.lineWidth = Math.max(1, pageW * 0.0014);
        ctx.setLineDash([pageW * 0.012, pageW * 0.009]);
        function vline(x) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, pageH); ctx.stroke(); }
        function hline(y) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(pageW, y); ctx.stroke(); }
        if (c > 0) vline(x0 * k + tx);
        if (c < cols - 1) vline(x1 * k + tx);
        if (r > 0) hline(y0 * k + ty);
        if (r < rows - 1) hline(y1 * k + ty);
        ctx.restore();
      }
      return cv;
    }

    function eachPage(fn) {
      for (var r = 0; r < state.rows; r++) for (var c = 0; c < state.cols; c++) fn(r, c, r * state.cols + c + 1);
    }
    function count() { return state.rows * state.cols; }

    function renderPreview() {
      var wrap = document.getElementById('sp-preview');
      wrap.innerHTML = '';
      if (!state.img) return;
      var frag = document.createDocumentFragment();
      eachPage(function (r, c, n) {
        var fig = document.createElement('figure');
        var cv = drawTile(r, c, 380);
        fig.appendChild(cv);
        var cap = document.createElement('figcaption');
        cap.textContent = n + '쪽 · ' + (r + 1) + '행 ' + (c + 1) + '열';
        fig.appendChild(cap);
        frag.appendChild(fig);
      });
      wrap.appendChild(frag);
      var meta = document.getElementById('sp-meta');
      meta.innerHTML = '사진 <b>' + state.img.width + ' × ' + state.img.height + 'px</b> · A4 <b>' + count() + '장</b>' +
        (state.ovOn ? ' · 풀칠 여백 <b>' + state.ov + 'mm</b>' : '');
    }

    function outputName(ext) {
      var base = state.name.replace(/\.[^.]+$/, '');
      return base + '_분할' + state.cols + 'x' + state.rows + '.' + ext;
    }

    function allOutputCanvases() {
      var arr = [];
      eachPage(function (r, c) { arr.push(drawTile(r, c, OUT_W)); });
      return arr;
    }

    function syncFromControls() {
      state.ovOn = document.getElementById('sp-ovon').checked;
      state.ov = clamp(parseInt(document.getElementById('sp-ov').value, 10) || 0, 0, 20);
      state.crop = document.getElementById('sp-crop').checked;
      state.fit = document.getElementById('sp-fit').value;
      if (state.preset === 'custom') {
        state.cols = clamp(parseInt(document.getElementById('sp-cols').value, 10) || 2, 1, 8);
        state.rows = clamp(parseInt(document.getElementById('sp-rows').value, 10) || 2, 1, 8);
      }
    }
    var rerender = TU.debounce(function () { syncFromControls(); renderPreview(); }, 120);

    function init(root) {
      function byId(id) { return document.getElementById(id); }
      byId('sp-file').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        TU.loadImageFile(f).then(function (img) {
          state.img = img; state.name = f.name || '사진';
          byId('sp-work').hidden = false;
          byId('sp-drop').classList.add('sm');
          byId('sp-drop').innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + f.name + '</b><span>다른 사진을 고르려면 누르세요</span>';
          syncFromControls(); renderPreview();
        }).catch(function (err) { TU.toast(err.message, true); });
      });
      $$('#sp-presets .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#sp-presets .chip').forEach(function (x) { x.classList.remove('on'); });
          b.classList.add('on');
          var c = parseInt(b.dataset.c, 10), r = parseInt(b.dataset.r, 10);
          if (c === 0) {
            state.preset = 'custom';
            byId('sp-custom').hidden = false;
            byId('sp-cols').value = state.cols; byId('sp-rows').value = state.rows;
          } else {
            state.preset = c + 'x' + r; state.cols = c; state.rows = r;
            byId('sp-custom').hidden = true;
            byId('sp-cols').value = c; byId('sp-rows').value = r;
            renderPreview();
          }
        });
      });
      ['sp-cols', 'sp-rows'].forEach(function (id) {
        byId(id).addEventListener('input', function () {
          state.preset = 'custom';
          $$('#sp-presets .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.c === '0'); });
          rerender();
        });
      });
      ['sp-ovon', 'sp-ov', 'sp-crop', 'sp-fit'].forEach(function (id) {
        byId(id).addEventListener('input', rerender);
        byId(id).addEventListener('change', rerender);
      });

      byId('sp-print').addEventListener('click', function () {
        if (!state.img) return;
        syncFromControls();
        var canvases = allOutputCanvases();
        TU.printCanvases(canvases);
      });

      byId('sp-pdf').addEventListener('click', async function () {
        if (!state.img) return;
        var btn = this; btn.disabled = true;
        try {
          syncFromControls();
          await TU.vendor('pdflib');
          var doc = await PDFLib.PDFDocument.create();
          var canvases = allOutputCanvases();
          for (var i = 0; i < canvases.length; i++) {
            var blob = await TU.canvasToBlob(canvases[i], 'image/jpeg', 0.9);
            var bytes = await blob.arrayBuffer();
            var jpg = await doc.embedJpg(bytes);
            var page = doc.addPage([595.28, 841.89]);
            page.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
          }
          var out = await doc.save();
          TU.downloadBlob(new Blob([out], { type: 'application/pdf' }), outputName('pdf'));
          TU.toast('PDF로 저장했어요 (' + canvases.length + '쪽)');
        } catch (err) { console.error(err); TU.toast(err.message || 'PDF를 만들지 못했어요', true); }
        btn.disabled = false;
      });

      byId('sp-zip').addEventListener('click', async function () {
        if (!state.img) return;
        var btn = this; btn.disabled = true;
        try {
          syncFromControls();
          await TU.vendor('jszip');
          var zip = new JSZip();
          var canvases = allOutputCanvases();
          var i = 0, n = 0;
          for (var r = 0; r < state.rows; r++) for (var c = 0; c < state.cols; c++) {
            var b = await TU.canvasToBlob(canvases[i++], 'image/png');
            zip.file('분할_' + (r + 1) + '행_' + (c + 1) + '열.png', b);
            n++;
          }
          var zblob = await zip.generateAsync({ type: 'blob' });
          TU.downloadBlob(zblob, outputName('zip'));
          TU.toast(n + '장의 분할 이미지를 ZIP으로 저장했어요');
        } catch (err) { console.error(err); TU.toast(err.message || 'ZIP을 만들지 못했어요', true); }
        btn.disabled = false;
      });
    }

    Tools.register({
      id: 'split', name: '이미지 분할인쇄', icon: 'split', badge: '인기', tint: 'coral', cat: 'photo', tab: '분할인쇄',
      desc: '큰 사진을 A4 여러 장으로 나눠 크게 출력해요',
      sub: '사진 한 장을 A4 여러 장으로 나누어 크게 인쇄해요. 풀칠 여백과 자르기선도 넣을 수 있어요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     2. 얼굴 가리기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="cv-file"><span class="di"><i data-i="upload"></i></span><b>사진 선택하기</b><span>JPG · PNG · WEBP</span></label>' +
      '<input type="file" id="cv-file" accept="image/*" hidden>' +
      '<div id="cv-work" hidden>' +
        '<p class="hint">사진 위를 <b>터치하거나 드래그</b>해서 가릴 곳을 그리세요. 가린 영역을 눌러 옮기거나 모서리 동그라미를 끌어 크기를 바꿀 수 있어요.</p>' +
        '<div class="canvas-wrap w100" id="cv-wrap"><canvas id="cv-canvas"></canvas></div>' +
        '<div class="btnrow">' +
          '<button type="button" class="btn ghost sm" id="cv-del" disabled>선택 영역 지우기</button>' +
          '<button type="button" class="btn ghost sm" id="cv-clear">전체 지우기</button>' +
          '<span class="hint" id="cv-count" style="margin:8px 0 0 auto"></span>' +
        '</div>' +
        '<div class="box" style="margin-top:10px">' +
          '<h4 class="box-t">가리는 방법</h4>' +
          '<div class="chips" id="cv-styles">' +
            '<button type="button" class="chip on" data-style="sticker">스티커</button>' +
            '<button type="button" class="chip" data-style="mosaic">모자이크</button>' +
            '<button type="button" class="chip" data-style="blur">블러</button>' +
          '</div>' +
          '<div class="chips sticker-row" id="cv-stickers">' +
            '<button type="button" class="chip on" data-sticker="bear">곰</button>' +
            '<button type="button" class="chip" data-sticker="rabbit">토끼</button>' +
            '<button type="button" class="chip" data-sticker="chick">병아리</button>' +
            '<button type="button" class="chip" data-sticker="cat">고양이</button>' +
            '<button type="button" class="chip" data-sticker="heart">하트</button>' +
            '<button type="button" class="chip" data-sticker="star">별</button>' +
            '<button type="button" class="chip" data-sticker="flower">꽃</button>' +
          '</div>' +
          '<div class="field-row">선택한 영역 모양 <span class="chips" id="cv-shapes" style="margin-top:0">' +
            '<button type="button" class="chip on" data-shape="circle">원형</button>' +
            '<button type="button" class="chip" data-shape="rect">사각형</button>' +
          '</span></div>' +
        '</div>' +
        '<div class="btnrow">' +
          '<button type="button" class="btn primary" id="cv-png"><i data-i="download"></i> 고화질 PNG 저장</button>' +
          '<button type="button" class="btn mint" id="cv-jpg"><i data-i="download"></i> JPG 저장</button>' +
        '</div>' +
      '</div>';

    var S = { img: null, iw: 0, ih: 0, regions: [], sel: -1, style: 'sticker', sticker: 'bear', defShape: 'circle' };
    var dispW = 0, dispH = 0, canvas, ctx, srcCache = { key: '', canvas: null };

    /* ── 스티커(단위 원 [-1,1] 안에 그린다) ── */
    function eyes(c, x, y, r, col) {
      c.fillStyle = col || '#4A3B33';
      c.beginPath(); c.arc(-x, y, r, 0, 6.3); c.fill();
      c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
    }
    function blush(c, x, y, r) {
      c.fillStyle = 'rgba(244,150,150,.55)';
      c.beginPath(); c.arc(-x, y, r, 0, 6.3); c.fill();
      c.beginPath(); c.arc(x, y, r, 0, 6.3); c.fill();
    }
    function smile(c, y, w, col) {
      c.strokeStyle = col || '#4A3B33'; c.lineWidth = 0.07; c.lineCap = 'round';
      c.beginPath(); c.arc(0, y, w, 0.15 * Math.PI, 0.85 * Math.PI); c.stroke();
    }
    function whiteOutline(c) { c.strokeStyle = '#FFFFFF'; c.lineWidth = 0.09; c.lineJoin = 'round'; c.stroke(); }

    var STICKERS = {
      bear: function (c) {
        c.fillStyle = '#C89B6E';
        [-0.6, 0.6].forEach(function (x) { c.beginPath(); c.arc(x, -0.62, 0.3, 0, 6.3); c.fill(); whiteOutline(c); });
        c.fillStyle = '#EBC8A6';
        [-0.6, 0.6].forEach(function (x) { c.beginPath(); c.arc(x, -0.62, 0.15, 0, 6.3); c.fill(); });
        c.fillStyle = '#C89B6E'; c.beginPath(); c.arc(0, 0.08, 0.82, 0, 6.3); c.fill(); whiteOutline(c);
        c.fillStyle = '#F3D9BC'; c.beginPath(); c.ellipse(0, 0.36, 0.4, 0.3, 0, 0, 6.3); c.fill();
        eyes(c, 0.3, 0.0, 0.085);
        c.fillStyle = '#5B4636'; c.beginPath(); c.ellipse(0, 0.22, 0.1, 0.07, 0, 0, 6.3); c.fill();
        smile(c, 0.3, 0.17);
        blush(c, 0.56, 0.28, 0.12);
      },
      rabbit: function (c) {
        c.fillStyle = '#FFFFFF';
        [-0.31, 0.31].forEach(function (x) { c.beginPath(); c.ellipse(x, -0.5, 0.2, 0.44, x < 0 ? -0.12 : 0.12, 0, 6.3); c.fill(); whiteOutline(c); });
        c.fillStyle = '#F7C6CF';
        [-0.31, 0.31].forEach(function (x) { c.beginPath(); c.ellipse(x, -0.5, 0.09, 0.28, x < 0 ? -0.12 : 0.12, 0, 6.3); c.fill(); });
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.ellipse(0, 0.25, 0.68, 0.62, 0, 0, 6.3); c.fill(); whiteOutline(c);
        c.strokeStyle = '#E7C6CC'; c.lineWidth = 0.035; c.stroke();
        eyes(c, 0.27, 0.14, 0.08);
        c.fillStyle = '#F19BAB'; c.beginPath(); c.moveTo(0, 0.3); c.lineTo(-0.07, 0.22); c.lineTo(0.07, 0.22); c.closePath(); c.fill();
        smile(c, 0.36, 0.12, '#8A5A5A');
        blush(c, 0.46, 0.38, 0.11);
      },
      chick: function (c) {
        c.fillStyle = '#FFE07A'; c.beginPath(); c.arc(0, 0.08, 0.78, 0, 6.3); c.fill(); whiteOutline(c);
        c.strokeStyle = '#F2B93B'; c.lineWidth = 0.08; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-0.12, -0.66); c.quadraticCurveTo(-0.05, -0.9, 0.05, -0.68); c.stroke();
        c.beginPath(); c.moveTo(0.08, -0.68); c.quadraticCurveTo(0.16, -0.88, 0.2, -0.62); c.stroke();
        eyes(c, 0.27, 0.0, 0.08);
        c.fillStyle = '#F39A4A'; c.beginPath(); c.moveTo(-0.14, 0.2); c.lineTo(0.14, 0.2); c.lineTo(0, 0.36); c.closePath(); c.fill();
        blush(c, 0.5, 0.24, 0.12);
      },
      cat: function (c) {
        c.fillStyle = '#FFF1E2';
        c.beginPath(); c.moveTo(-0.72, -0.3); c.lineTo(-0.55, -0.88); c.lineTo(-0.16, -0.55); c.closePath(); c.fill(); whiteOutline(c);
        c.beginPath(); c.moveTo(0.72, -0.3); c.lineTo(0.55, -0.88); c.lineTo(0.16, -0.55); c.closePath(); c.fill(); whiteOutline(c);
        c.fillStyle = '#F7B9AE';
        c.beginPath(); c.moveTo(-0.6, -0.42); c.lineTo(-0.52, -0.72); c.lineTo(-0.3, -0.55); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(0.6, -0.42); c.lineTo(0.52, -0.72); c.lineTo(0.3, -0.55); c.closePath(); c.fill();
        c.fillStyle = '#FFF1E2'; c.beginPath(); c.ellipse(0, 0.1, 0.8, 0.72, 0, 0, 6.3); c.fill(); whiteOutline(c);
        c.strokeStyle = '#EAD3BF'; c.lineWidth = 0.035; c.stroke();
        eyes(c, 0.3, 0.02, 0.085);
        c.fillStyle = '#F28B93'; c.beginPath(); c.moveTo(0, 0.22); c.lineTo(-0.08, 0.15); c.lineTo(0.08, 0.15); c.closePath(); c.fill();
        smile(c, 0.28, 0.13, '#7A5A55');
        c.strokeStyle = 'rgba(120,95,88,.6)'; c.lineWidth = 0.04;
        [-0.42, 0.42].forEach(function (x) {
          var d = x < 0 ? -1 : 1;
          c.beginPath(); c.moveTo(x, 0.26); c.lineTo(x + d * 0.3, 0.2); c.stroke();
          c.beginPath(); c.moveTo(x, 0.32); c.lineTo(x + d * 0.3, 0.36); c.stroke();
        });
        blush(c, 0.55, 0.34, 0.11);
      },
      heart: function (c) {
        c.fillStyle = '#F594A6';
        c.beginPath();
        c.moveTo(0, 0.82);
        c.bezierCurveTo(-1.25, 0.1, -0.78, -0.95, 0, -0.32);
        c.bezierCurveTo(0.78, -0.95, 1.25, 0.1, 0, 0.82);
        c.closePath(); c.fill(); whiteOutline(c);
        eyes(c, 0.24, 0.02, 0.08, '#5A3A42');
        smile(c, 0.16, 0.15, '#5A3A42');
        blush(c, 0.46, 0.22, 0.1);
      },
      star: function (c) {
        c.fillStyle = '#FFD35C';
        c.beginPath();
        for (var i = 0; i < 10; i++) {
          var rr = i % 2 ? 0.46 : 0.96, a = -Math.PI / 2 + i * Math.PI / 5;
          var x = Math.cos(a) * rr, y = Math.sin(a) * rr + 0.05;
          if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.closePath(); c.fill(); whiteOutline(c);
        eyes(c, 0.2, 0.0, 0.075, '#6B4E14');
        smile(c, 0.12, 0.13, '#6B4E14');
        blush(c, 0.4, 0.2, 0.09);
      },
      flower: function (c) {
        c.fillStyle = '#F8AEC6';
        for (var i = 0; i < 6; i++) {
          var a = i * Math.PI / 3 - Math.PI / 2;
          c.beginPath(); c.arc(Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.34, 0, 6.3); c.fill();
        }
        c.strokeStyle = '#fff'; c.lineWidth = 0.08; c.stroke();
        c.fillStyle = '#FFD85E'; c.beginPath(); c.arc(0, 0, 0.42, 0, 6.3); c.fill(); whiteOutline(c);
        eyes(c, 0.15, -0.05, 0.06, '#6B4E14');
        smile(c, 0.06, 0.1, '#6B4E14');
      }
    };

    /* ── 원본을 가득 채운 보조 캔버스(모자이크·블러 원본용) ── */
    function srcCanvas(W, H) {
      var key = W + 'x' + H;
      if (srcCache.key !== key) {
        var c = document.createElement('canvas'); c.width = W; c.height = H;
        var x = c.getContext('2d'); x.imageSmoothingQuality = 'high';
        x.drawImage(S.img, 0, 0, W, H);
        srcCache = { key: key, canvas: c };
      }
      return srcCache.canvas;
    }

    function pathRegion(c, reg, W, H) {
      var cx = reg.cx * W, cy = reg.cy * H, rw = reg.w * W, rh = reg.h * H;
      if (reg.shape === 'rect') {
        TU.roundRect(c, cx - rw / 2, cy - rh / 2, rw, rh, Math.min(rw, rh) * 0.1);
      } else {
        c.beginPath(); c.ellipse(cx, cy, rw / 2, rh / 2, 0, 0, 6.3);
      }
    }

    function drawCover(c, reg, W, H, style, sticker, src) {
      var cx = reg.cx * W, cy = reg.cy * H, rw = reg.w * W, rh = reg.h * H;
      if (rw < 2 || rh < 2) return;
      c.save();
      pathRegion(c, reg, W, H);
      c.clip();
      if (style === 'sticker') {
        c.fillStyle = '#FFF7EC'; c.fillRect(cx - rw / 2 - 2, cy - rh / 2 - 2, rw + 4, rh + 4);
        var s = Math.min(rw, rh) * 0.5;
        c.translate(cx, cy);
        c.scale(s, s);
        var fn = STICKERS[sticker] || STICKERS.bear;
        fn(c);
        c.setTransform(1, 0, 0, 1, 0, 0);
      } else if (style === 'mosaic') {
        var block = Math.max(6, Math.min(rw, rh) / 10);
        var sw = Math.max(2, Math.round(rw / block)), sh = Math.max(2, Math.round(rh / block));
        var t = document.createElement('canvas'); t.width = sw; t.height = sh;
        var tctx = t.getContext('2d');
        tctx.drawImage(src, cx - rw / 2, cy - rh / 2, rw, rh, 0, 0, sw, sh);
        c.imageSmoothingEnabled = false;
        c.drawImage(t, 0, 0, sw, sh, cx - rw / 2, cy - rh / 2, rw, rh);
        c.imageSmoothingEnabled = true;
      } else { /* blur */
        var bs = Math.max(6, Math.min(rw, rh) / 14);
        var bw = Math.max(2, Math.round(rw / bs)), bh = Math.max(2, Math.round(rh / bs));
        var t2 = document.createElement('canvas'); t2.width = bw; t2.height = bh;
        var t2c = t2.getContext('2d');
        t2c.imageSmoothingEnabled = true; t2c.imageSmoothingQuality = 'high';
        t2c.drawImage(src, cx - rw / 2, cy - rh / 2, rw, rh, 0, 0, bw, bh);
        /* 조금 더 부드럽게 두 번 왕복 */
        var t3 = document.createElement('canvas'); t3.width = bw; t3.height = bh;
        var t3c = t3.getContext('2d');
        t3c.imageSmoothingEnabled = true; t3c.imageSmoothingQuality = 'high';
        t3c.drawImage(t2, 0, 0);
        c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
        c.drawImage(t3, 0, 0, bw, bh, cx - rw / 2, cy - rh / 2, rw, rh);
      }
      c.restore();
    }

    function drawScene(c, W, H, withUi) {
      c.clearRect(0, 0, W, H);
      c.imageSmoothingQuality = 'high';
      c.drawImage(S.img, 0, 0, W, H);
      var src = srcCanvas(W, H);
      S.regions.forEach(function (reg) { drawCover(c, reg, W, H, S.style, S.sticker, src); });
      if (withUi && S.sel >= 0 && S.regions[S.sel]) {
        var reg = S.regions[S.sel];
        var cx = reg.cx * W, cy = reg.cy * H, rw = reg.w * W, rh = reg.h * H;
        c.save();
        c.strokeStyle = '#C15F5A'; c.lineWidth = Math.max(2, W * 0.004); c.setLineDash([W * 0.014, W * 0.01]);
        pathRegion(c, reg, W, H); c.stroke();
        c.setLineDash([]);
        var hx = cx + rw / 2, hy = cy + rh / 2, hr = Math.max(7, W * 0.018);
        c.fillStyle = '#fff'; c.beginPath(); c.arc(hx, hy, hr, 0, 6.3); c.fill();
        c.strokeStyle = '#C15F5A'; c.lineWidth = Math.max(2, W * 0.004); c.stroke();
        c.restore();
      }
    }

    function redraw() {
      if (!S.img) return;
      drawScene(ctx, dispW, dispH, true);
      var cnt = document.getElementById('cv-count');
      cnt.textContent = S.regions.length ? '가린 곳 ' + S.regions.length + '군데' : '';
      document.getElementById('cv-del').disabled = S.sel < 0;
      $$('#cv-shapes .chip').forEach(function (b) {
        var sh = S.sel >= 0 && S.regions[S.sel] ? S.regions[S.sel].shape : S.defShape;
        b.classList.toggle('on', b.dataset.shape === sh);
      });
    }

    function hitRegion(nx, ny) {
      for (var i = S.regions.length - 1; i >= 0; i--) {
        var r = S.regions[i];
        if (r.shape === 'rect') {
          if (Math.abs(nx - r.cx) <= r.w / 2 && Math.abs(ny - r.cy) <= r.h / 2) return i;
        } else {
          var dx = (nx - r.cx) / (r.w / 2), dy = (ny - r.cy) / (r.h / 2);
          if (dx * dx + dy * dy <= 1) return i;
        }
      }
      return -1;
    }

    function init(root) {
      canvas = document.getElementById('cv-canvas');
      ctx = canvas.getContext('2d');
      var drag = null;

      function pos(e) {
        var rect = canvas.getBoundingClientRect();
        return { x: (e.clientX - rect.left) / rect.width, y: (e.clientY - rect.top) / rect.height };
      }

      document.getElementById('cv-file').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        TU.loadImageFile(f).then(function (img) {
          S.img = img; S.iw = img.width; S.ih = img.height; S.regions = []; S.sel = -1;
          dispW = Math.min(S.iw, 900); dispH = Math.max(1, Math.round(dispW * S.ih / S.iw));
          canvas.width = dispW; canvas.height = dispH;
          srcCache = { key: '', canvas: null };
          document.getElementById('cv-work').hidden = false;
          var drop = document.querySelector('#cv-work').parentNode.querySelector('.drop');
          drop.classList.add('sm');
          drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + f.name + '</b><span>다른 사진을 고르려면 누르세요</span>';
          redraw();
        }).catch(function (err) { TU.toast(err.message, true); });
      });

      $$('#cv-styles .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          S.style = b.dataset.style;
          $$('#cv-styles .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          redraw();
        });
      });
      $$('#cv-stickers .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          S.sticker = b.dataset.sticker; S.style = 'sticker';
          $$('#cv-stickers .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          $$('#cv-styles .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.style === 'sticker'); });
          redraw();
        });
      });
      $$('#cv-shapes .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          var sh = b.dataset.shape; S.defShape = sh;
          if (S.sel >= 0 && S.regions[S.sel]) {
            var r = S.regions[S.sel];
            r.shape = sh;
            if (sh === 'circle') { var m = Math.max(r.w, r.h); r.w = r.h = m; }
          }
          redraw();
        });
      });
      document.getElementById('cv-del').addEventListener('click', function () {
        if (S.sel >= 0) { S.regions.splice(S.sel, 1); S.sel = -1; redraw(); }
      });
      document.getElementById('cv-clear').addEventListener('click', function () {
        S.regions = []; S.sel = -1; redraw();
      });

      canvas.addEventListener('pointerdown', function (e) {
        if (!S.img) return;
        e.preventDefault();
        canvas.setPointerCapture(e.pointerId);
        var p = pos(e);
        /* 1) 선택한 영역의 모서리 손잡이 */
        if (S.sel >= 0 && S.regions[S.sel]) {
          var r = S.regions[S.sel];
          var rect = canvas.getBoundingClientRect();
          var hx = (r.cx + r.w / 2) * rect.width, hy = (r.cy + r.h / 2) * rect.height;
          var dx = e.clientX - rect.left - hx, dy = e.clientY - rect.top - hy;
          if (dx * dx + dy * dy <= 26 * 26) {
            drag = { mode: 'resize', idx: S.sel, r: r };
            return;
          }
        }
        /* 2) 기존 영역 누르기 → 선택하고 옮기기 */
        var hit = hitRegion(p.x, p.y);
        if (hit >= 0) {
          S.sel = hit;
          var rr = S.regions[hit];
          drag = { mode: 'move', idx: hit, r: rr, ox: p.x - rr.cx, oy: p.y - rr.cy };
          redraw();
          return;
        }
        /* 3) 빈 곳 → 새 영역 그리기 */
        var reg = { cx: p.x, cy: p.y, w: 0.04, h: 0.04, shape: S.defShape };
        S.regions.push(reg); S.sel = S.regions.length - 1;
        drag = { mode: 'draw', idx: S.sel, r: reg, sx: p.x, sy: p.y };
        redraw();
      });

      canvas.addEventListener('pointermove', function (e) {
        if (!drag) return;
        var p = pos(e), r = drag.r;
        var minS = 0.04;
        if (drag.mode === 'move') {
          r.cx = clamp(p.x - drag.ox, r.w / 2, 1 - r.w / 2);
          r.cy = clamp(p.y - drag.oy, r.h / 2, 1 - r.h / 2);
        } else if (drag.mode === 'resize') {
          var hw = Math.abs(p.x - r.cx) * 2, hh = Math.abs(p.y - r.cy) * 2;
          var maxW = 2 * Math.min(r.cx, 1 - r.cx), maxH = 2 * Math.min(r.cy, 1 - r.cy);
          if (r.shape === 'circle') {
            var s = clamp(Math.max(hw, hh), minS, Math.min(maxW, maxH));
            r.w = r.h = s;
          } else {
            r.w = clamp(hw, minS, Math.max(minS, maxW));
            r.h = clamp(hh, minS, Math.max(minS, maxH));
          }
        } else if (drag.mode === 'draw') {
          var x0 = Math.min(drag.sx, p.x), x1 = Math.max(drag.sx, p.x);
          var y0 = Math.min(drag.sy, p.y), y1 = Math.max(drag.sy, p.y);
          var w = x1 - x0, h = y1 - y0;
          if (r.shape === 'circle') {
            var ccx = x0 + w / 2, ccy = y0 + h / 2;
            var maxS = 2 * Math.min(ccx, 1 - ccx, ccy, 1 - ccy);
            r.w = r.h = clamp(Math.max(w, h), minS, Math.max(minS, maxS));
            r.cx = clamp(ccx, r.w / 2, 1 - r.w / 2);
            r.cy = clamp(ccy, r.h / 2, 1 - r.h / 2);
          } else {
            r.w = Math.max(w, minS); r.h = Math.max(h, minS);
            r.cx = clamp(x0 + w / 2, r.w / 2, 1 - r.w / 2);
            r.cy = clamp(y0 + h / 2, r.h / 2, 1 - r.h / 2);
          }
        }
        redraw();
      });

      function endDrag(e) {
        if (!drag) return;
        var r = drag.r;
        if (drag.mode === 'draw' && (r.w < 0.035 || r.h < 0.035)) {
          S.regions.splice(drag.idx, 1); S.sel = -1;
        }
        drag = null;
        redraw();
      }
      canvas.addEventListener('pointerup', endDrag);
      canvas.addEventListener('pointercancel', endDrag);

      function renderOutput() {
        var c = document.createElement('canvas');
        c.width = S.iw; c.height = S.ih;
        drawScene(c.getContext('2d'), S.iw, S.ih, false);
        return c;
      }
      document.getElementById('cv-png').addEventListener('click', async function () {
        if (!S.img) return;
        var c = renderOutput();
        await TU.downloadCanvas(c, '얼굴가리기.png', 'image/png');
        TU.toast('PNG로 저장했어요 (' + S.iw + ' × ' + S.ih + 'px)');
      });
      document.getElementById('cv-jpg').addEventListener('click', async function () {
        if (!S.img) return;
        var src = renderOutput();
        var c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
        var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(src, 0, 0);
        await TU.downloadCanvas(c, '얼굴가리기.jpg', 'image/jpeg', 0.93);
        TU.toast('JPG로 저장했어요');
      });
    }

    Tools.register({
      id: 'cover', name: '얼굴 가리기', icon: 'cover', tint: 'butter', cat: 'photo', tab: '얼굴 가리기',
      desc: '스티커·모자이크·블러로 아이 얼굴을 가려요',
      sub: '사진 속 아이 얼굴을 귀여운 스티커, 모자이크, 블러로 가려요. 여러 곳을 한 번에 가릴 수 있어요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     3. 배경 지우기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="bg-file"><span class="di"><i data-i="upload"></i></span><b>사진 선택하기</b><span>JPG · PNG · WEBP</span></label>' +
      '<input type="file" id="bg-file" accept="image/*" hidden>' +
      '<div id="bg-work" hidden>' +
        '<p class="hint"><b>색 클릭 지우기</b>를 고른 뒤 지우고 싶은 배경을 누르면 같은 색이 지워져요. 지우개·되살리기 브러시로 가장자리를 다듬으세요.</p>' +
        '<div class="chips seg toolrow" id="bg-mode">' +
          '<button type="button" class="chip on" data-mode="pick">색 클릭 지우기</button>' +
          '<button type="button" class="chip" data-mode="erase">지우개</button>' +
          '<button type="button" class="chip" data-mode="restore">되살리기</button>' +
        '</div>' +
        '<div class="box" style="margin-top:10px">' +
          '<label class="slider-row">색 허용치 <input type="range" id="bg-tol" min="1" max="100" value="32"><span id="bg-tolv">32</span></label>' +
          '<label class="slider-row">브러시 크기 <input type="range" id="bg-size" min="6" max="120" value="36"><span id="bg-sizev">36</span></label>' +
          '<label class="check"><input type="checkbox" id="bg-global"> 같은 색을 사진 전체에서 지우기 (떨어진 부분도 함께)</label>' +
          '<div class="toolrow">' +
            '<button type="button" class="btn ghost sm" id="bg-zoomout" aria-label="축소">−</button>' +
            '<span id="bg-zoomv" style="min-width:52px;text-align:center;font-size:13px;font-weight:800">100%</span>' +
            '<button type="button" class="btn ghost sm" id="bg-zoomin" aria-label="확대">＋</button>' +
            '<button type="button" class="btn ghost sm" id="bg-undo">↶ 되돌리기</button>' +
            '<button type="button" class="btn ghost sm" id="bg-reset">초기화</button>' +
            '<span class="hint" id="bg-picked" style="margin:0 0 0 auto"></span>' +
          '</div>' +
        '</div>' +
        '<div class="zoom-wrap" id="bg-zoomwrap"><canvas id="bg-canvas"></canvas></div>' +
        '<div class="box" style="margin-top:12px">' +
          '<h4 class="box-t">저장할 배경</h4>' +
          '<div class="chips" id="bg-bgs">' +
            '<button type="button" class="chip on" data-bg="transparent">투명 PNG</button>' +
            '<button type="button" class="chip sw" data-bg="#FFFFFF" style="background:#FFFFFF" aria-label="흰색"></button>' +
            '<button type="button" class="chip sw" data-bg="#FFF6E9" style="background:#FFF6E9" aria-label="크림"></button>' +
            '<button type="button" class="chip sw" data-bg="#FDECEC" style="background:#FDECEC" aria-label="핑크"></button>' +
            '<button type="button" class="chip sw" data-bg="#FFF4D6" style="background:#FFF4D6" aria-label="버터"></button>' +
            '<button type="button" class="chip sw" data-bg="#E8F3E8" style="background:#E8F3E8" aria-label="민트"></button>' +
            '<button type="button" class="chip sw" data-bg="#E6F0FA" style="background:#E6F0FA" aria-label="스카이"></button>' +
            '<button type="button" class="chip sw" data-bg="#EFEAF8" style="background:#EFEAF8" aria-label="라벤더"></button>' +
            '<input type="color" id="bg-custom" value="#FFF6E9" aria-label="직접 색 고르기" style="width:40px;height:38px;border:0;background:none;padding:0">' +
          '</div>' +
          '<div class="btnrow"><button type="button" class="btn primary" id="bg-save"><i data-i="download"></i> PNG로 저장</button></div>' +
        '</div>' +
      '</div>';

    var S = { W: 0, H: 0, mode: 'pick', tol: 32, brush: 36, bg: 'transparent', zoom: 1, hist: [], busy: false };
    var cv, ctx, orig, octx, imgEl, origData = null;

    function pushHist() {
      var d = ctx.getImageData(0, 0, S.W, S.H).data;
      var a = new Uint8Array(S.W * S.H);
      for (var i = 0, p = 3; i < a.length; i++, p += 4) a[i] = d[p];
      S.hist.push(a);
      if (S.hist.length > 8) S.hist.shift();
    }
    function popHist() {
      if (!S.hist.length) { TU.toast('되돌릴 작업이 없어요'); return; }
      var a = S.hist.pop();
      var id = ctx.getImageData(0, 0, S.W, S.H);
      var d = id.data;
      /* 지워졌던 자리의 색은 원본 RGB 로 되살린다(투명 픽셀은 RGB 가 0 이 돼 있음) */
      var od = origData ? origData.data : null;
      for (var i = 0, p = 0; i < a.length; i++, p += 4) {
        if (a[i] > 0 && od) { d[p] = od[p]; d[p + 1] = od[p + 1]; d[p + 2] = od[p + 2]; }
        d[p + 3] = a[i];
      }
      ctx.putImageData(id, 0, 0);
    }
    function drawOrig() {
      ctx.clearRect(0, 0, S.W, S.H);
      ctx.drawImage(orig, 0, 0);
      S.hist = [];
    }
    function floodFill(sx, sy) {
      var id = ctx.getImageData(0, 0, S.W, S.H);
      var d = id.data, W = S.W, H = S.H;
      if (sx < 0 || sy < 0 || sx >= W || sy >= H) return false;
      var p0 = (sy * W + sx) * 4;
      if (d[p0 + 3] === 0) return false;
      var r0 = d[p0], g0 = d[p0 + 1], b0 = d[p0 + 2];
      var th = S.tol * 2.2, th2 = th * th;
      var changed = 0, i, p, dr, dg, db;
      if (document.getElementById('bg-global').checked) {
        for (i = 0, p = 0; i < W * H; i++, p += 4) {
          if (d[p + 3] === 0) continue;
          dr = d[p] - r0; dg = d[p + 1] - g0; db = d[p + 2] - b0;
          if (dr * dr + dg * dg + db * db <= th2) { d[p + 3] = 0; changed++; }
        }
      } else {
        var visited = new Uint8Array(W * H);
        var stack = new Int32Array(W * H);
        var sp = 0, start = sy * W + sx;
        stack[sp++] = start; visited[start] = 1;
        while (sp > 0) {
          i = stack[--sp]; p = i * 4;
          if (d[p + 3] === 0) continue;
          dr = d[p] - r0; dg = d[p + 1] - g0; db = d[p + 2] - b0;
          if (dr * dr + dg * dg + db * db > th2) continue;
          d[p + 3] = 0; changed++;
          var x = i % W, y = (i - x) / W;
          if (x > 0 && !visited[i - 1]) { visited[i - 1] = 1; stack[sp++] = i - 1; }
          if (x < W - 1 && !visited[i + 1]) { visited[i + 1] = 1; stack[sp++] = i + 1; }
          if (y > 0 && !visited[i - W]) { visited[i - W] = 1; stack[sp++] = i - W; }
          if (y < H - 1 && !visited[i + W]) { visited[i + W] = 1; stack[sp++] = i + W; }
        }
      }
      ctx.putImageData(id, 0, 0);
      return changed > 0;
    }
    function brushR() { return S.brush * Math.max(1, Math.max(S.W, S.H) / 900) / 2 + 2; }
    function stamp(x, y, r, restore) {
      if (restore) {
        ctx.save();
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.clip();
        ctx.drawImage(orig, 0, 0);
        ctx.restore();
      } else {
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill();
        ctx.restore();
      }
    }
    function line(x0, y0, x1, y1, r, restore) {
      var dx = x1 - x0, dy = y1 - y0, dist = Math.sqrt(dx * dx + dy * dy);
      var steps = Math.max(1, Math.ceil(dist / (r * 0.35)));
      for (var i = 1; i <= steps; i++) stamp(x0 + dx * i / steps, y0 + dy * i / steps, r, restore);
    }

    function init(root) {
      cv = document.getElementById('bg-canvas');
      ctx = cv.getContext('2d');
      orig = document.createElement('canvas');
      octx = orig.getContext('2d');
      var drawing = null;

      function pos(e) {
        var rect = cv.getBoundingClientRect();
        return { x: (e.clientX - rect.left) / rect.width * S.W, y: (e.clientY - rect.top) / rect.height * S.H };
      }
      function setZoom(z) {
        S.zoom = clamp(z, 1, 4);
        cv.style.width = (S.zoom * 100) + '%';
        document.getElementById('bg-zoomv').textContent = Math.round(S.zoom * 100) + '%';
      }

      document.getElementById('bg-file').addEventListener('change', function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        TU.loadImageFile(f).then(function (img) {
          imgEl = img;
          var MAX = 3000, sc = Math.min(1, MAX / Math.max(img.width, img.height));
          S.W = Math.round(img.width * sc); S.H = Math.round(img.height * sc);
          cv.width = S.W; cv.height = S.H;
          orig.width = S.W; orig.height = S.H;
          octx.clearRect(0, 0, S.W, S.H);
          octx.drawImage(img, 0, 0, S.W, S.H);
          origData = octx.getImageData(0, 0, S.W, S.H);
          S.hist = []; setZoom(1); drawOrig();
          document.getElementById('bg-work').hidden = false;
          var drop = document.querySelector('#bg-work').parentNode.querySelector('.drop');
          drop.classList.add('sm');
          drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + f.name + '</b><span>다른 사진을 고르려면 누르세요</span>';
        }).catch(function (err) { TU.toast(err.message, true); });
      });

      $$('#bg-mode .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          S.mode = b.dataset.mode;
          $$('#bg-mode .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          cv.style.cursor = S.mode === 'pick' ? 'crosshair' : 'cell';
        });
      });
      document.getElementById('bg-tol').addEventListener('input', function () {
        S.tol = parseInt(this.value, 10); document.getElementById('bg-tolv').textContent = S.tol;
      });
      document.getElementById('bg-size').addEventListener('input', function () {
        S.brush = parseInt(this.value, 10); document.getElementById('bg-sizev').textContent = S.brush;
      });
      $$('#bg-bgs .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          S.bg = b.dataset.bg;
          $$('#bg-bgs .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
        });
      });
      document.getElementById('bg-custom').addEventListener('input', function () {
        S.bg = this.value;
        $$('#bg-bgs .chip').forEach(function (x) { x.classList.remove('on'); });
      });
      document.getElementById('bg-zoomin').addEventListener('click', function () { setZoom(S.zoom + 0.5); });
      document.getElementById('bg-zoomout').addEventListener('click', function () { setZoom(S.zoom - 0.5); });
      document.getElementById('bg-undo').addEventListener('click', function () { popHist(); });
      document.getElementById('bg-reset').addEventListener('click', function () { if (imgEl) { drawOrig(); TU.toast('처음 사진으로 되돌렸어요'); } });

      cv.addEventListener('pointerdown', function (e) {
        if (!S.W) return;
        e.preventDefault();
        var p = pos(e);
        var x = Math.round(p.x), y = Math.round(p.y);
        if (S.mode === 'pick') {
          if (x < 0 || y < 0 || x >= S.W || y >= S.H) return;
          var d = octx.getImageData(x, y, 1, 1).data;
          document.getElementById('bg-picked').innerHTML = '고른 색 <span style="display:inline-block;width:14px;height:14px;border-radius:4px;vertical-align:-2px;border:1px solid #ddd;background:rgb(' + d[0] + ',' + d[1] + ',' + d[2] + ')"></span>';
          pushHist();
          if (!floodFill(x, y)) { S.hist.pop(); TU.toast('이곳은 이미 지워졌어요'); }
        } else {
          cv.setPointerCapture(e.pointerId);
          pushHist();
          var r = brushR(), restore = S.mode === 'restore';
          stamp(p.x, p.y, r, restore);
          drawing = { x: p.x, y: p.y, r: r, restore: restore };
        }
      });
      cv.addEventListener('pointermove', function (e) {
        if (!drawing) return;
        var p = pos(e);
        line(drawing.x, drawing.y, p.x, p.y, drawing.r, drawing.restore);
        drawing.x = p.x; drawing.y = p.y;
      });
      function endBrush() { drawing = null; }
      cv.addEventListener('pointerup', endBrush);
      cv.addEventListener('pointercancel', endBrush);

      document.getElementById('bg-save').addEventListener('click', async function () {
        if (!S.W) return;
        var out = document.createElement('canvas'); out.width = S.W; out.height = S.H;
        var x = out.getContext('2d');
        if (S.bg !== 'transparent') { x.fillStyle = S.bg; x.fillRect(0, 0, S.W, S.H); }
        x.drawImage(cv, 0, 0);
        await TU.downloadCanvas(out, '배경지우기.png', 'image/png');
        TU.toast(S.bg === 'transparent' ? '투명 배경 PNG로 저장했어요' : '파스텔 배경을 입혀 저장했어요');
      });
    }

    Tools.register({
      id: 'bg', name: '배경 지우기', icon: 'bg', tint: 'lav', cat: 'photo', tab: '배경 지우기',
      desc: '누끼 따기, 클릭 한 번으로 배경을 지워요',
      sub: '지우고 싶은 배경 색을 클릭하면 지워져요. 지우개·되살리기 브러시로 다듬고 투명 PNG나 파스텔 배경으로 저장하세요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     4. 사진 용량 줄이기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="cp-file"><span class="di"><i data-i="upload"></i></span><b>사진 여러 장 고르기</b><span>한 번에 여러 장 선택할 수 있어요 · JPG · PNG · WEBP</span></label>' +
      '<input type="file" id="cp-file" accept="image/*" multiple hidden>' +
      '<div id="cp-work" hidden>' +
        '<div class="box">' +
          '<label class="slider-row">화질 <input type="range" id="cp-q" min="40" max="90" value="75"><span id="cp-qv">75%</span></label>' +
          '<label class="field-row">최대 가로폭 <select id="cp-maxw">' +
            '<option value="0">원본 그대로</option><option value="2560">2560px</option><option value="1920" selected>1920px</option><option value="1280">1280px</option><option value="800">800px</option>' +
          '</select></label>' +
          '<p class="sum" id="cp-sum"></p>' +
        '</div>' +
        '<ul class="cp-list" id="cp-list"></ul>' +
        '<div class="btnrow"><button type="button" class="btn mint" id="cp-zip"><i data-i="zip"></i> ZIP 일괄 저장</button></div>' +
      '</div>';

    var items = [], token = 0;

    function init(root) {
      var qEl = document.getElementById('cp-q'), maxEl = document.getElementById('cp-maxw');

      function baseName(name) { return String(name || '사진').replace(/\.[^.]+$/, ''); }

      async function processAll() {
        var my = ++token;
        var q = parseInt(qEl.value, 10) / 100, maxW = parseInt(maxEl.value, 10);
        for (var i = 0; i < items.length; i++) {
          var it = items[i];
          var w = maxW > 0 ? Math.min(it.w, maxW) : it.w;
          var h = Math.max(1, Math.round(it.h * w / it.w));
          var c = document.createElement('canvas'); c.width = w; c.height = h;
          var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h);
          x.imageSmoothingQuality = 'high';
          x.drawImage(it.img, 0, 0, w, h);
          var blob = await TU.canvasToBlob(c, 'image/jpeg', q);
          if (my !== token) return;
          it.out = { blob: blob, w: w, h: h, size: blob.size, name: baseName(it.name) + '_압축.jpg' };
          it.el = updateRow(it, it.el);
        }
        if (my === token) updateSum();
      }
      var reprocess = TU.debounce(processAll, 150);

      function updateRow(it, li) {
        if (!li) {
          li = document.createElement('li');
          li.className = 'fileitem';
          li.innerHTML =
            '<div class="thumb"><img alt="" loading="lazy"></div>' +
            '<div class="meta"><div class="name"></div><div class="sub"></div></div>' +
            '<div class="acts"><button type="button" class="save-pill" data-act="dl">⤓ JPG</button></div>';
          li.querySelector('img').src = it.url;
          li.querySelector('.name').textContent = it.name;
          li.querySelector('[data-act=dl]').addEventListener('click', function () {
            if (it.out) TU.downloadBlob(it.out.blob, it.out.name);
          });
        }
        var sub = li.querySelector('.sub');
        if (it.out) {
          var pct = it.origSize > 0 ? Math.round((1 - it.out.size / it.origSize) * 100) : 0;
          sub.innerHTML = '원본 ' + TU.fmtBytes(it.origSize) + ' · ' + it.w + '×' + it.h + ' → <b>' + TU.fmtBytes(it.out.size) +
            '</b> · ' + it.out.w + '×' + it.out.h + ' ' +
            (pct > 0 ? '<span class="reduce">' + pct + '% 절감</span>' : '<span class="reduce">' + (pct < 0 ? '+' + (-pct) + '% 늘어남' : '같음') + '</span>');
        } else {
          sub.textContent = '원본 ' + TU.fmtBytes(it.origSize) + ' · ' + it.w + '×' + it.h + ' → 변환 중…';
        }
        return li;
      }

      function updateSum() {
        var so = 0, sn = 0;
        items.forEach(function (it) { so += it.origSize; if (it.out) sn += it.out.size; });
        var pct = so > 0 ? Math.round((1 - sn / so) * 100) : 0;
        document.getElementById('cp-sum').innerHTML = '<span class="cp-sum-big">전체 ' + items.length + '장 · 원본 ' + TU.fmtBytes(so) +
          ' → <b>' + TU.fmtBytes(sn) + '</b>' + (so > 0 ? ' <span class="reduce">' + pct + '% 절감</span>' : '') + '</span>';
      }

      document.getElementById('cp-file').addEventListener('change', async function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        if (!files.length) return;
        var drop = document.querySelector('#cp-work').parentNode.querySelector('.drop');
        drop.innerHTML = '<span class="di">' + TU.icon('clock') + '</span><b>사진을 불러오는 중…</b>';
        for (var i = 0; i < files.length; i++) {
          try {
            var img = await TU.loadImageFile(files[i]);
            items.push({ file: files[i], name: files[i].name, origSize: files[i].size, img: img, w: img.width, h: img.height, url: URL.createObjectURL(files[i]) });
          } catch (err) { TU.toast(files[i].name + '은(는) 열 수 없어요', true); }
        }
        drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + files.length + '장 선택됨</b><span>사진을 더 고르려면 누르세요</span>';
        document.getElementById('cp-work').hidden = false;
        var list = document.getElementById('cp-list');
        list.innerHTML = '';
        items.forEach(function (it) { it.el = updateRow(it, null); list.appendChild(it.el); });
        updateSum();
        await processAll();
      });
      qEl.addEventListener('input', function () { document.getElementById('cp-qv').textContent = qEl.value + '%'; reprocess(); });
      maxEl.addEventListener('change', reprocess);

      document.getElementById('cp-zip').addEventListener('click', async function () {
        if (!items.length) return;
        var btn = this; btn.disabled = true;
        try {
          await TU.vendor('jszip');
          var zip = new JSZip();
          items.forEach(function (it) { if (it.out) zip.file(it.out.name, it.out.blob); });
          var blob = await zip.generateAsync({ type: 'blob' });
          TU.downloadBlob(blob, '사진_용량줄이기.zip');
          TU.toast(items.length + '장을 ZIP 하나로 저장했어요');
        } catch (err) { console.error(err); TU.toast(err.message || 'ZIP을 만들지 못했어요', true); }
        btn.disabled = false;
      });
    }

    Tools.register({
      id: 'compress', name: '사진 용량 줄이기', icon: 'compress', tint: 'mint', cat: 'photo', tab: '용량 줄이기',
      desc: '여러 장을 한 번에 가볍게, ZIP 저장',
      sub: '사진 여러 장의 화질과 가로폭을 정해 한 번에 용량을 줄이고, 하나씩 또는 ZIP으로 저장하세요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     5. 이름표 만들기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var TPL = {
      bear:   { name: '곰돌이', bg: '#FFF4D6', card: '#FFFDF4', line: '#E9C98F', accent: '#C89B6E', ink: '#5B4636', soft: '#F2D9B0' },
      rabbit: { name: '토끼',   bg: '#FDECEC', card: '#FFF8F8', line: '#F2BFC7', accent: '#E8909F', ink: '#8A4A55', soft: '#F9D3D8' },
      star:   { name: '별님',   bg: '#EFEAF8', card: '#FAF8FF', line: '#C9B8E4', accent: '#9E84C9', ink: '#5F4B86', soft: '#DCD0F0' },
      rainbow:{ name: '무지개', bg: '#E6F0FA', card: '#F8FBFF', line: '#B2D0EA', accent: '#E98B8B', ink: '#40607F', soft: '#CFE2F3' },
      tulip:  { name: '튤립',   bg: '#E8F3E8', card: '#F9FCF6', line: '#B9D8BC', accent: '#6FA97E', ink: '#3F6B4E', soft: '#CCE5CE' },
      cloud:  { name: '구름',   bg: '#FFF9F0', card: '#FFFFFF', line: '#D8E4EF', accent: '#7FAED6', ink: '#4C6E8E', soft: '#DCEAF6' },
      sun:    { name: '해님',   bg: '#FFF1CE', card: '#FFFDF2', line: '#F0CE86', accent: '#E8A83E', ink: '#7C5A1B', soft: '#FFE3A6' }
    };
    var ORDER = ['bear', 'rabbit', 'star', 'rainbow', 'tulip', 'cloud', 'sun'];
    var W = 1654, H = 2339, PER_PAGE = 8, COLS = 2, ROWS = 4;

    var HTML =
      '<div class="box">' +
        '<div class="grid2">' +
          '<label class="field">반 이름 (선택) <input id="nt-class" placeholder="예: 해님반" value="해님반"></label>' +
          '<label class="field">용도 <select id="nt-kind"><option>명찰</option><option>사물함</option><option>신발장</option><option>교재</option></select></label>' +
        '</div>' +
        '<label class="field">아이들 이름 <textarea id="nt-names" rows="3" placeholder="한 줄에 한 명씩, 또는 쉼표로 구분 (예: 김민준, 이서연, 박도윤)"></textarea></label>' +
        '<div class="btnrow" style="margin-top:8px"><button type="button" class="btn ghost xs" id="nt-sample"><i data-i="sparkle"></i> 예시 이름 넣기</button><span class="hint" style="margin:6px 0 0">한 쪽에 8개씩, 이름이 많으면 저절로 다음 쪽으로 넘어가요.</span></div>' +
      '</div>' +
      '<div class="box">' +
        '<h4 class="box-t">템플릿</h4>' +
        '<div class="chips" id="nt-tpl"></div>' +
      '</div>' +
      '<div class="preview-bar">' +
        '<button type="button" class="btn ghost sm" id="nt-prev" aria-label="이전 쪽">‹</button>' +
        '<span id="nt-page">1 / 1쪽</span>' +
        '<button type="button" class="btn ghost sm" id="nt-next" aria-label="다음 쪽">›</button>' +
      '</div>' +
      '<div class="paper-preview"><canvas id="nt-canvas" width="1654" height="2339"></canvas></div>' +
      '<div class="btnrow">' +
        '<button type="button" class="btn primary" id="nt-print"><i data-i="print"></i> A4 인쇄하기</button>' +
        '<button type="button" class="btn mint" id="nt-pdf"><i data-i="file"></i> PDF로 저장</button>' +
        '<button type="button" class="btn ghost" id="nt-png"><i data-i="download"></i> 이 쪽 PNG 저장</button>' +
      '</div>';

    var S = { tpl: 'bear', page: 0 };

    function drawStar(c, cx, cy, r, n) {
      c.beginPath();
      for (var i = 0; i < n * 2; i++) {
        var rr = i % 2 ? r * 0.45 : r, a = -Math.PI / 2 + i * Math.PI / n;
        if (i === 0) c.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        else c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      c.closePath();
    }

    function decorate(ctx, t, x, y, w, h) {
      var k = w / 714; /* 카드 폭 기준 비율 */
      ctx.save();
      TU.roundRect(ctx, x, y, w, h, 46 * k); ctx.clip();
      ctx.globalAlpha = 0.9;
      if (t === 'bear') {
        ctx.fillStyle = TPL.bear.soft;
        ctx.beginPath(); ctx.arc(x + w - 52 * k, y + 46 * k, 58 * k, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(x + w - 150 * k, y + 46 * k, 58 * k, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#E7B98B';
        ctx.beginPath(); ctx.arc(x + w - 52 * k, y + 46 * k, 30 * k, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(x + w - 150 * k, y + 46 * k, 30 * k, 0, 6.3); ctx.fill();
        ctx.fillStyle = TPL.bear.soft; ctx.globalAlpha = 0.55;
        [[x + w - 92 * k, y + 102 * k, 30], [x + w - 122 * k, y + 150 * k, 22]].forEach(function (p) {
          ctx.beginPath(); ctx.ellipse(p[0], p[1], p[2] * k, p[2] * k * 1.3, 0, 0, 6.3); ctx.fill();
        });
        ctx.beginPath(); ctx.arc(x + 46 * k, y + h - 40 * k, 34 * k, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 88 * k, y + h - 30 * k, 22 * k, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 62 * k, y + h - 82 * k, 18 * k, 0, 6.3); ctx.fill();
      } else if (t === 'rabbit') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.ellipse(x + w - 76 * k, y + 20 * k, 22 * k, 74 * k, 0.28, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + w - 122 * k, y + 30 * k, 22 * k, 70 * k, -0.05, 0, 6.3); ctx.fill();
        ctx.fillStyle = TPL.rabbit.soft;
        ctx.beginPath(); ctx.ellipse(x + w - 76 * k, y + 22 * k, 10 * k, 50 * k, 0.28, 0, 6.3); ctx.fill();
        ctx.beginPath(); ctx.ellipse(x + w - 122 * k, y + 32 * k, 10 * k, 46 * k, -0.05, 0, 6.3); ctx.fill();
        ctx.fillStyle = TPL.rabbit.soft; ctx.globalAlpha = 0.8;
        [[x + 46 * k, y + h - 44 * k, 16], [x + w - 46 * k, y + h - 46 * k, 18]].forEach(function (p) {
          heartPath(ctx, p[0], p[1], p[2] * k); ctx.fill();
        });
      } else if (t === 'star') {
        ctx.fillStyle = '#D9C9F0';
        ctx.globalAlpha = 0.9;
        drawStar(ctx, x + w - 62 * k, y + 54 * k, 34 * k, 5); ctx.fill();
        drawStar(ctx, x + w - 118 * k, y + 34 * k, 18 * k, 5); ctx.fill();
        ctx.fillStyle = '#FFE9A8';
        drawStar(ctx, x + 46 * k, y + h - 44 * k, 26 * k, 5); ctx.fill();
        drawStar(ctx, x + 92 * k, y + h - 32 * k, 16 * k, 5); ctx.fill();
      } else if (t === 'rainbow') {
        var cols = ['#F6A6A6', '#F9CC8C', '#F7E39A', '#A8D8B0', '#A9C8EC', '#C7B2E4'];
        cols.forEach(function (col, i) {
          ctx.strokeStyle = col; ctx.lineWidth = 15 * k; ctx.lineCap = 'butt';
          ctx.beginPath(); ctx.arc(x + w, y, (230 - i * 15) * k, Math.PI * 0.55, Math.PI * 0.98); ctx.stroke();
        });
        ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.85;
        cloudPath(ctx, x + 46 * k, y + h - 46 * k, 44 * k); ctx.fill();
      } else if (t === 'tulip') {
        [[x + 56 * k, y + h - 42 * k, 32], [x + 112 * k, y + h - 30 * k, 22]].forEach(function (p) {
          var cx = p[0], cy = p[1], s = p[2] * k;
          ctx.fillStyle = TPL.tulip.accent; ctx.globalAlpha = 0.85;
          ctx.beginPath(); ctx.moveTo(cx - s * 0.7, cy - s * 0.2); ctx.lineTo(cx - s * 0.55, cy - s); ctx.lineTo(cx, cy - s * 0.55); ctx.lineTo(cx + s * 0.55, cy - s); ctx.lineTo(cx + s * 0.7, cy - s * 0.2); ctx.quadraticCurveTo(cx, cy + s * 0.7, cx - s * 0.7, cy - s * 0.2); ctx.fill();
          ctx.fillStyle = '#8FBF96'; ctx.globalAlpha = 0.9;
          ctx.fillRect(cx - 2 * k, cy + s * 0.2, 4 * k, s * 0.8);
          ctx.beginPath(); ctx.ellipse(cx + s * 0.35, cy + s * 0.75, s * 0.4, s * 0.16, -0.5, 0, 6.3); ctx.fill();
        });
        ctx.fillStyle = '#FFFFFF'; ctx.globalAlpha = 0.85;
        cloudPath(ctx, x + w - 54 * k, y + 48 * k, 30 * k); ctx.fill();
      } else if (t === 'cloud') {
        ctx.fillStyle = TPL.cloud.soft; ctx.globalAlpha = 0.95;
        cloudPath(ctx, x + w - 70 * k, y + 50 * k, 38 * k); ctx.fill();
        cloudPath(ctx, x + w - 142 * k, y + 40 * k, 24 * k); ctx.fill();
        ctx.fillStyle = '#B7D5EE';
        [[x + 42 * k, y + h - 52 * k, 8], [x + 66 * k, y + h - 38 * k, 10], [x + 92 * k, y + h - 48 * k, 7]].forEach(function (p) {
          ctx.beginPath(); ctx.arc(p[0], p[1], p[2] * k, 0, 6.3); ctx.fill();
        });
      } else if (t === 'sun') {
        var sx = x + w - 62 * k, sy = y + 56 * k;
        ctx.strokeStyle = '#F3BE5C'; ctx.lineWidth = 9 * k; ctx.lineCap = 'round';
        for (var i = 0; i < 10; i++) {
          var a = i * Math.PI / 5;
          ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 44 * k, sy + Math.sin(a) * 44 * k);
          ctx.lineTo(sx + Math.cos(a) * 62 * k, sy + Math.sin(a) * 62 * k); ctx.stroke();
        }
        ctx.fillStyle = '#FFD86B'; ctx.beginPath(); ctx.arc(sx, sy, 34 * k, 0, 6.3); ctx.fill();
        ctx.fillStyle = '#F7E6B8';
        cloudPath(ctx, x + 50 * k, y + h - 44 * k, 30 * k); ctx.fill();
      }
      ctx.restore();
    }
    function heartPath(c, x, y, r) {
      c.beginPath();
      c.moveTo(x, y + r * 0.7);
      c.bezierCurveTo(x - r * 1.25, y - r * 0.15, x - r * 0.75, y - r * 1.05, x, y - r * 0.4);
      c.bezierCurveTo(x + r * 0.75, y - r * 1.05, x + r * 1.25, y - r * 0.15, x, y + r * 0.7);
      c.closePath();
    }
    function cloudPath(c, x, y, r) {
      c.beginPath();
      c.arc(x - r, y, r * 0.68, 0, 6.3);
      c.arc(x, y - r * 0.3, r * 0.85, 0, 6.3);
      c.arc(x + r, y, r * 0.65, 0, 6.3);
      c.rect(x - r * 1.6, y, r * 3.2, r * 0.68);
      c.fill();
    }

    function renderPage(ctx, page, names, cls, kind, tplId) {
      var t = TPL[tplId] || TPL.bear;
      ctx.fillStyle = t.bg; ctx.fillRect(0, 0, W, H);
      var margin = 84, gapX = 44, gapY = 40;
      var headerH = cls ? 92 : 26;
      var top = margin + headerH;
      var cardW = (W - margin * 2 - gapX) / COLS;
      var cardH = (H - top - margin - gapY * (ROWS - 1)) / ROWS;
      if (cls) {
        ctx.fillStyle = t.ink; ctx.globalAlpha = 0.62;
        ctx.font = font(800, 44); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.fillText(cls + ' · ' + kind + ' 이름표', margin, margin + 34);
        ctx.globalAlpha = 1;
      }
      var slice = names.slice(page * PER_PAGE, page * PER_PAGE + PER_PAGE);
      for (var i = 0; i < slice.length; i++) {
        var r = Math.floor(i / COLS), c = i % COLS;
        var x = margin + c * (cardW + gapX), y = top + r * (cardH + gapY);
        drawCard(ctx, t, x, y, cardW, cardH, slice[i], cls, kind);
      }
    }

    function drawCard(ctx, t, x, y, w, h, name, cls, kind) {
      ctx.save();
      ctx.shadowColor = 'rgba(120,90,60,.12)'; ctx.shadowBlur = 16; ctx.shadowOffsetY = 6;
      ctx.fillStyle = t.card;
      TU.roundRect(ctx, x, y, w, h, 44); ctx.fill();
      ctx.restore();

      decorate(ctx, Object.keys(TPL).find(function (k) { return TPL[k] === t; }), x, y, w, h);

      /* 테두리 + 오려 쓰는 점선 */
      ctx.strokeStyle = t.line; ctx.lineWidth = 5;
      TU.roundRect(ctx, x + 2.5, y + 2.5, w - 5, h - 5, 42); ctx.stroke();
      ctx.save();
      ctx.strokeStyle = t.accent; ctx.globalAlpha = 0.45; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
      TU.roundRect(ctx, x + 16, y + 16, w - 32, h - 32, 34); ctx.stroke();
      ctx.restore();

      /* 용도 알약 */
      var pill = kind + (cls ? ' · ' + cls : '');
      ctx.font = font(800, 34);
      var tw = ctx.measureText(pill).width + 44;
      ctx.fillStyle = t.soft;
      TU.roundRect(ctx, x + 44, y + 40, tw, 58, 29); ctx.fill();
      ctx.fillStyle = t.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(pill, x + 66, y + 70);

      /* 이름 */
      var maxW = w * 0.8, size = Math.min(172, h * 0.42);
      ctx.font = font(800, size);
      while (ctx.measureText(name).width > maxW && size > 36) {
        size -= 4; ctx.font = font(800, size);
      }
      ctx.fillStyle = t.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(name, x + w / 2, y + h * 0.58);
      ctx.restore && 0;
    }

    function init(root) {
      var canvas = document.getElementById('nt-canvas');
      var ctx = canvas.getContext('2d');
      var namesArea = document.getElementById('nt-names');
      var tplWrap = document.getElementById('nt-tpl');

      ORDER.forEach(function (id) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'chip' + (id === S.tpl ? ' on' : ''); b.dataset.tpl = id;
        b.innerHTML = '<span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:' + TPL[id].bg + ';border:2px solid ' + TPL[id].accent + '"></span>' + TPL[id].name;
        b.addEventListener('click', function () {
          S.tpl = id; S.page = 0;
          $$('#nt-tpl .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          update(true);
        });
        tplWrap.appendChild(b);
      });

      function state() {
        var names = TU.parseNames(namesArea.value);
        var cls = document.getElementById('nt-class').value.trim();
        var kind = document.getElementById('nt-kind').value;
        var pages = Math.max(1, Math.ceil(names.length / PER_PAGE));
        return { names: names, cls: cls, kind: kind, pages: pages };
      }
      function update(resetPage) {
        var st = state();
        if (resetPage) S.page = 0;
        if (S.page > st.pages - 1) S.page = st.pages - 1;
        if (S.page < 0) S.page = 0;
        if (!st.names.length) {
          ctx.fillStyle = '#FFFDF8'; ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = '#AEA39C'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = font(800, 62);
          ctx.fillText('아이들 이름을 입력하면', W / 2, H / 2 - 50);
          ctx.fillText('이름표가 여기에 만들어져요', W / 2, H / 2 + 50);
        } else {
          renderPage(ctx, S.page, st.names, st.cls, st.kind, S.tpl);
        }
        document.getElementById('nt-page').textContent = (S.page + 1) + ' / ' + st.pages + '쪽';
        document.getElementById('nt-prev').disabled = S.page <= 0;
        document.getElementById('nt-next').disabled = S.page >= st.pages - 1;
      }
      var upd = TU.debounce(function () { update(false); }, 140);

      namesArea.addEventListener('input', function () { S.page = 0; upd(); });
      document.getElementById('nt-class').addEventListener('input', upd);
      document.getElementById('nt-kind').addEventListener('change', upd);
      document.getElementById('nt-sample').addEventListener('click', function () {
        namesArea.value = '김민준, 이서연, 박도윤, 최하은, 정시우, 강지아, 조예준, 윤수아, 임하준, 한유나, 오은우, 서다은';
        S.page = 0; update(true);
      });
      document.getElementById('nt-prev').addEventListener('click', function () { S.page--; update(null); });
      document.getElementById('nt-next').addEventListener('click', function () { S.page++; update(null); });

      function allPages() {
        var st = state();
        var arr = [];
        if (!st.names.length) return arr;
        for (var p = 0; p < st.pages; p++) {
          var c = document.createElement('canvas'); c.width = W; c.height = H;
          renderPage(c.getContext('2d'), p, st.names, st.cls, st.kind, S.tpl);
          arr.push(c);
        }
        return arr;
      }
      document.getElementById('nt-print').addEventListener('click', function () {
        var arr = allPages();
        if (!arr.length) { TU.toast('아이들 이름을 먼저 입력해 주세요'); return; }
        TU.printCanvases(arr);
      });
      document.getElementById('nt-png').addEventListener('click', async function () {
        var st = state();
        if (!st.names.length) { TU.toast('아이들 이름을 먼저 입력해 주세요'); return; }
        await TU.downloadCanvas(canvas, '이름표_' + (S.page + 1) + '쪽.png', 'image/png');
        TU.toast('이름표 이미지를 저장했어요');
      });
      document.getElementById('nt-pdf').addEventListener('click', async function () {
        var arr = allPages();
        if (!arr.length) { TU.toast('아이들 이름을 먼저 입력해 주세요'); return; }
        var btn = this; btn.disabled = true;
        try {
          await TU.vendor('pdflib');
          var doc = await PDFLib.PDFDocument.create();
          for (var i = 0; i < arr.length; i++) {
            var b = await TU.canvasToBlob(arr[i], 'image/jpeg', 0.92);
            var jpg = await doc.embedJpg(await b.arrayBuffer());
            var pg = doc.addPage([595.28, 841.89]);
            pg.drawImage(jpg, { x: 0, y: 0, width: 595.28, height: 841.89 });
          }
          var out = await doc.save();
          TU.downloadBlob(new Blob([out], { type: 'application/pdf' }), '이름표.pdf');
          TU.toast('이름표 PDF를 저장했어요 (' + arr.length + '쪽)');
        } catch (err) { console.error(err); TU.toast(err.message || 'PDF를 만들지 못했어요', true); }
        btn.disabled = false;
      });

      update(true);
    }

    Tools.register({
      id: 'nametag', name: '이름표 만들기', icon: 'nametag', tint: 'sky', cat: 'class', tab: '이름표',
      desc: '명찰·사물함 이름표를 A4로 뽑아요',
      sub: '아이들 이름을 한 번에 넣으면 귀여운 파스텔 이름표가 A4로 만들어져요. 명찰·사물함·신발장·교재에 맞춰 인쇄하거나 PDF·이미지로 저장하세요.',
      html: HTML, init: init
    });
  })();
})();
