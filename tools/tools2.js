/* 선생님 무료 도구함 — 도구 6~10
   6 QR 코드 만들기 · 7 정리 타이머·순서 뽑기 · 8 PDF → 이미지 · 9 이미지 → PDF · 10 PDF 합치기·나누기 */
(function () {
  'use strict';
  var $ = TU.$, $$ = TU.$$;
  var FONT = '"Pretendard","Noto Sans KR","Noto Sans CJK KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  function font(weight, px) { return weight + ' ' + px + 'px ' + FONT; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function baseName(name) { return String(name || '파일').replace(/\.[^.]+$/, ''); }

  /* ══════════════════════════════════════════════════════════
     6. QR 코드 만들기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<div class="box">' +
        '<label class="field">URL 또는 글자 <textarea id="qr-text" rows="2" placeholder="https://... 또는 안내 문구를 입력하세요"></textarea></label>' +
        '<label class="field">QR 아래 안내 문구 (선택) <input id="qr-cap" maxlength="80" placeholder="예: 원 가정통신문 안내"></label>' +
        '<div class="grid2">' +
          '<label class="field">QR 색 <input type="color" id="qr-fg" value="#26241F"></label>' +
          '<label class="field">배경 색 <input type="color" id="qr-bg" value="#FFFFFF"></label>' +
        '</div>' +
        '<label class="field-row">저장 크기 <select id="qr-size"><option value="512">512px</option><option value="1024" selected>1024px</option><option value="2048">2048px</option></select></label>' +
        '<p class="hint">색은 진할수록 잘 읽혀요. 인쇄용이라면 밝은 배경에 어두운 색을 추천해요.</p>' +
      '</div>' +
      '<div class="box">' +
        '<h4 class="box-t">미리보기</h4>' +
        '<div class="qr-preview"><canvas id="qr-canvas" width="512" height="512"></canvas></div>' +
        '<p class="hint" id="qr-hint" style="text-align:center">내용을 입력하면 QR 코드가 만들어집니다.</p>' +
      '</div>' +
      '<div class="btnrow">' +
        '<button type="button" class="btn primary" id="qr-png" disabled><i data-i="download"></i> PNG 저장</button>' +
        '<button type="button" class="btn mint" id="qr-svg" disabled><i data-i="download"></i> SVG 저장</button>' +
      '</div>';

    var S = { text: '', cap: '', fg: '#26241F', bg: '#FFFFFF' };

    function makeQR(text) {
      var qr = qrcode(0, 'M');
      qr.addData(text);
      qr.make();
      return qr;
    }
    function capLayout(ctx, text, size) {
      if (!text) return { lines: [], fontPx: 0, lineH: 0, gap: 0, bottom: 0, h: size };
      var fontPx = Math.round(Math.max(20, size * 0.05));
      ctx.font = font(700, fontPx);
      var lines = TU.wrapText(ctx, text, size * 0.86);
      var lineH = Math.round(fontPx * 1.42), gap = Math.round(fontPx * 0.75), bottom = Math.round(fontPx * 1.0);
      return { lines: lines, fontPx: fontPx, lineH: lineH, gap: gap, bottom: bottom, h: size + gap + lines.length * lineH + bottom };
    }
    function drawQR(canvas, text, size, fg, bg, caption) {
      var qr = makeQR(text);
      var n = qr.getModuleCount(), quiet = 4, total = n + quiet * 2, cell = size / total;
      var m = document.createElement('canvas'); m.width = total; m.height = total;
      var mx = m.getContext('2d');
      mx.fillStyle = bg; mx.fillRect(0, 0, total, total);
      mx.fillStyle = fg;
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) mx.fillRect(quiet + c, quiet + r, 1, 1);
      }
      var ctx = canvas.getContext('2d');
      var L = capLayout(ctx, caption, size);
      canvas.width = size; canvas.height = L.h;
      ctx = canvas.getContext('2d');
      ctx.fillStyle = bg; ctx.fillRect(0, 0, size, L.h);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(m, 0, 0, total, total, 0, 0, size, size);
      ctx.imageSmoothingEnabled = true;
      if (L.lines.length) {
        ctx.fillStyle = '#26241F'; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.font = font(700, L.fontPx);
        var y = size + L.gap + L.fontPx * 0.98;
        L.lines.forEach(function (ln, i) { ctx.fillText(ln, size / 2, y + i * L.lineH); });
      }
      return L;
    }
    function escXml(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
    function buildSVG(text, size, fg, bg, caption) {
      var qr = makeQR(text);
      var n = qr.getModuleCount(), quiet = 4, total = n + quiet * 2, cell = size / total;
      var meas = document.createElement('canvas').getContext('2d');
      var L = capLayout(meas, caption, size);
      var W = size, H = L.h, parts = [];
      parts.push('<svg xmlns="http://www.w3.org/2000/svg" width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '">');
      parts.push('<rect width="' + W + '" height="' + H + '" fill="' + bg + '"/>');
      parts.push('<g fill="' + fg + '">');
      var cc = Math.round(cell * 1000) / 1000;
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        if (qr.isDark(r, c)) parts.push('<rect x="' + ((quiet + c) * cell).toFixed(2) + '" y="' + ((quiet + r) * cell).toFixed(2) + '" width="' + (cc + 0.02) + '" height="' + (cc + 0.02) + '"/>');
      }
      parts.push('</g>');
      if (L.lines.length) {
        var y = size + L.gap + L.fontPx * 0.98;
        L.lines.forEach(function (ln, i) {
          parts.push('<text x="' + (W / 2) + '" y="' + (y + i * L.lineH).toFixed(1) + '" text-anchor="middle" font-family="Pretendard, \'Noto Sans KR\', \'Apple SD Gothic Neo\', \'Malgun Gothic\', sans-serif" font-weight="700" font-size="' + L.fontPx + '" fill="#26241F">' + escXml(ln) + '</text>');
        });
      }
      parts.push('</svg>');
      return parts.join('');
    }

    function init(root) {
      var textEl = document.getElementById('qr-text');
      var capEl = document.getElementById('qr-cap');
      var fgEl = document.getElementById('qr-fg');
      var bgEl = document.getElementById('qr-bg');
      var canvas = document.getElementById('qr-canvas');
      var hint = document.getElementById('qr-hint');

      async function render() {
        S.text = textEl.value.trim(); S.cap = capEl.value.trim();
        S.fg = fgEl.value; S.bg = bgEl.value;
        var ok = !!S.text;
        document.getElementById('qr-png').disabled = !ok;
        document.getElementById('qr-svg').disabled = !ok;
        if (!ok) {
          canvas.width = 512; canvas.height = 512;
          var c = canvas.getContext('2d'); c.fillStyle = '#FAF7F2'; c.fillRect(0, 0, 512, 512);
          hint.hidden = false; hint.textContent = '내용을 입력하면 QR 코드가 만들어집니다.';
          return;
        }
        hint.hidden = true;
        try {
          await TU.vendor('qrcode');
          drawQR(canvas, S.text, 512, S.fg, S.bg, S.cap);
        } catch (err) {
          hint.hidden = false; hint.textContent = err.message || 'QR을 만들지 못했어요. 내용이 너무 길 수 있어요.';
          document.getElementById('qr-png').disabled = true;
          document.getElementById('qr-svg').disabled = true;
        }
      }
      var renderDeb = TU.debounce(render, 160);
      textEl.addEventListener('input', renderDeb);
      capEl.addEventListener('input', renderDeb);
      fgEl.addEventListener('input', renderDeb);
      bgEl.addEventListener('input', renderDeb);

      document.getElementById('qr-png').addEventListener('click', async function () {
        if (!S.text) return;
        var size = parseInt(document.getElementById('qr-size').value, 10);
        var c = document.createElement('canvas');
        drawQR(c, S.text, size, S.fg, S.bg, S.cap);
        await TU.downloadCanvas(c, 'QR코드.png', 'image/png');
        TU.toast('QR 코드를 PNG로 저장했어요 (' + size + 'px)');
      });
      document.getElementById('qr-svg').addEventListener('click', function () {
        if (!S.text) return;
        var size = parseInt(document.getElementById('qr-size').value, 10);
        var svg = buildSVG(S.text, size, S.fg, S.bg, S.cap);
        TU.downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'QR코드.svg');
        TU.toast('QR 코드를 SVG로 저장했어요');
      });
      render();
    }

    Tools.register({
      id: 'qr', name: 'QR 코드 만들기', icon: 'qr', tint: 'coral', cat: 'class', tab: 'QR 코드',
      desc: '가정통신문 QR을 색깔·문구와 함께',
      sub: 'URL이나 글자를 넣으면 QR 코드가 바로 만들어져요. 색·크기·아래 안내 문구를 정해 고해상도 PNG나 SVG로 저장하세요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     7. 정리 타이머 · 순서 뽑기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<div class="chips seg" id="tm-tabs">' +
        '<button type="button" class="chip on" data-tab="timer">정리 타이머</button>' +
        '<button type="button" class="chip" data-tab="order">순서 뽑기</button>' +
      '</div>' +
      '<div id="tm-timer" class="box" style="margin-top:12px">' +
        '<div class="timer-wrap" id="tm-ringwrap">' +
          '<svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" class="ring-bg"/><circle cx="100" cy="100" r="88" class="ring-fg" id="tm-ring"/></svg>' +
          '<div class="timer-mid"><span id="tm-time">03:00</span><small id="tm-label">정리 시간</small></div>' +
        '</div>' +
        '<div class="chips" id="tm-presets" style="justify-content:center;margin-top:6px">' +
          '<button type="button" class="chip" data-min="1">1분</button>' +
          '<button type="button" class="chip on" data-min="3">3분</button>' +
          '<button type="button" class="chip" data-min="5">5분</button>' +
        '</div>' +
        '<div class="field-row" style="justify-content:center;margin-top:14px">직접 입력' +
          '<input type="number" id="tm-custom" min="1" max="60" value="3" style="width:68px"> 분' +
          '<button type="button" class="btn ghost sm" id="tm-set">설정</button>' +
        '</div>' +
        '<div class="btnrow" style="justify-content:center">' +
          '<button type="button" class="btn primary" id="tm-start">시작</button>' +
          '<button type="button" class="btn ghost" id="tm-reset">초기화</button>' +
          '<button type="button" class="btn ghost" id="tm-mute" aria-pressed="false">소리 켜짐</button>' +
        '</div>' +
        '<p class="hint" style="text-align:center">시간이 다 되면 알림음이 울려요. 소리는 버튼으로 끌 수 있어요.</p>' +
      '</div>' +
      '<div id="tm-order" hidden>' +
        '<div class="box">' +
          '<label class="field">아이들 이름 <textarea id="od-names" rows="3" placeholder="한 줄에 한 명씩, 또는 쉼표로 구분"></textarea></label>' +
          '<div class="btnrow" style="margin-top:8px"><button type="button" class="btn ghost xs" id="od-sample"><i data-i="sparkle"></i> 예시 명단 넣기</button></div>' +
          '<div class="chips seg" id="od-mode" style="margin-top:12px">' +
            '<button type="button" class="chip on" data-mode="one">한 명 뽑기 · 당번·발표자</button>' +
            '<button type="button" class="chip" data-mode="all">전체 순서 정하기</button>' +
          '</div>' +
          '<div class="wheel-wrap" id="od-wheelwrap"><canvas id="od-wheel" width="720" height="720"></canvas><span class="wheel-arrow" aria-hidden="true"></span></div>' +
        '</div>' +
        '<div class="result-big" id="od-result">이름을 넣고 뽑기를 눌러 보세요!</div>' +
        '<div class="btnrow"><button type="button" class="btn primary" id="od-go"><i data-i="sparkle"></i> 뽑기 시작</button></div>' +
        '<ol class="order-list" id="od-list"></ol>' +
      '</div>';

    var T = { total: 180, remain: 180, running: false, endAt: 0, muted: false, timer: null, done: false };
    var O = { mode: 'one', names: [], spinning: false, rotation: 0, raf: 0, revealTimers: [] };
    var RING_C = 2 * Math.PI * 88;
    var SAMPLE = ['김민준', '이서연', '박도윤', '최하은', '정시우', '강지아', '조예준', '윤수아', '임하준', '한유나', '오은우', '서다은'];
    var WHEEL_COLORS = ['#F9EDEA', '#FFF5DB', '#F0ECF9', '#E9F3EA', '#E8F1FA', '#FBEFF2', '#F4F1E6', '#EAF3F5'];

    function init(root) {
      /* ── 탭 ── */
      $$('#tm-tabs .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#tm-tabs .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          document.getElementById('tm-timer').hidden = b.dataset.tab !== 'timer';
          document.getElementById('tm-order').hidden = b.dataset.tab !== 'order';
          if (b.dataset.tab === 'order') { O.rotation = 0; drawWheel(); }
        });
      });

      /* ── 타이머 ── */
      var wrap = document.getElementById('tm-ringwrap');
      var ring = document.getElementById('tm-ring');
      var timeEl = document.getElementById('tm-time');
      var labelEl = document.getElementById('tm-label');
      var startBtn = document.getElementById('tm-start');
      ring.style.strokeDasharray = RING_C.toFixed(2);

      function fmt(sec) {
        sec = Math.max(0, Math.ceil(sec));
        var m = Math.floor(sec / 60), s = sec % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
      }
      function paint() {
        timeEl.textContent = fmt(T.remain);
        var frac = T.total > 0 ? T.remain / T.total : 0;
        ring.style.strokeDashoffset = (RING_C * (1 - frac)).toFixed(2);
      }
      var audioCtx = null;
      function ensureAudio() {
        try {
          if (!audioCtx) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
          }
          if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        } catch (e) {}
        return audioCtx;
      }
      function playChime() {
        if (T.muted) return;
        var ac = ensureAudio();
        if (!ac) return;
        try {
          var now = ac.currentTime;
          var notes = [784, 988, 1175, 1568];
          for (var rep = 0; rep < 2; rep++) {
            notes.forEach(function (f, i) {
              var t = now + rep * 1.15 + i * 0.17;
              var o = ac.createOscillator(), g = ac.createGain();
              o.type = 'sine'; o.frequency.value = f;
              g.gain.setValueAtTime(0.0001, t);
              g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
              g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
              o.connect(g); g.connect(ac.destination);
              o.start(t); o.stop(t + 0.6);
            });
          }
        } catch (e) {}
        Tools.debug.timer = Tools.debug.timer || {};
        Tools.debug.timer.lastChime = Date.now();
      }
      function stopTimer() {
        if (T.timer) { clearInterval(T.timer); T.timer = null; }
        T.running = false;
      }
      function finish() {
        stopTimer();
        T.remain = 0; T.done = true;
        paint();
        wrap.classList.remove('pulse');
        wrap.classList.add('done');
        void wrap.offsetWidth;
        wrap.classList.add('pulse');
        labelEl.textContent = '정리 시간이에요!';
        startBtn.textContent = '다시 시작';
        playChime();
        Tools.debug.timer = Tools.debug.timer || {};
        Tools.debug.timer.finished = (Tools.debug.timer.finished || 0) + 1;
      }
      function tick() {
        var left = (T.endAt - Date.now()) / 1000;
        if (left <= 0) { finish(); return; }
        T.remain = left; paint();
      }
      function setTotal(min) {
        stopTimer();
        T.total = Math.max(1, Math.min(60, Math.round(min))) * 60;
        T.remain = T.total; T.done = false;
        wrap.classList.remove('done', 'pulse');
        labelEl.textContent = '정리 시간';
        startBtn.textContent = '시작';
        paint();
      }
      document.getElementById('tm-presets').addEventListener('click', function (e) {
        var b = e.target.closest('.chip'); if (!b) return;
        $$('#tm-presets .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
        var min = parseInt(b.dataset.min, 10);
        document.getElementById('tm-custom').value = min;
        setTotal(min);
      });
      document.getElementById('tm-set').addEventListener('click', function () {
        var min = parseInt(document.getElementById('tm-custom').value, 10);
        if (!min || min < 1 || min > 60) { TU.toast('1분에서 60분 사이로 넣어 주세요', true); return; }
        $$('#tm-presets .chip').forEach(function (x) { x.classList.toggle('on', parseInt(x.dataset.min, 10) === min); });
        setTotal(min);
        TU.toast(min + '분으로 맞췄어요');
      });
      startBtn.addEventListener('click', function () {
        if (T.running) {
          stopTimer();
          T.remain = Math.max(0, (T.endAt - Date.now()) / 1000);
          startBtn.textContent = '계속';
          labelEl.textContent = '잠깐 멈춤';
          paint();
          return;
        }
        ensureAudio();
        if (T.remain <= 0.05) { T.remain = T.total; T.done = false; wrap.classList.remove('done', 'pulse'); }
        T.endAt = Date.now() + T.remain * 1000;
        T.running = true; T.done = false;
        labelEl.textContent = '정리 시간';
        startBtn.textContent = '일시정지';
        if (T.timer) clearInterval(T.timer);
        T.timer = setInterval(tick, 100);
      });
      document.getElementById('tm-reset').addEventListener('click', function () {
        stopTimer();
        T.remain = T.total; T.done = false;
        wrap.classList.remove('done', 'pulse');
        labelEl.textContent = '정리 시간';
        startBtn.textContent = '시작';
        paint();
      });
      document.getElementById('tm-mute').addEventListener('click', function () {
        T.muted = !T.muted;
        this.textContent = T.muted ? '소리 꺼짐' : '소리 켜짐';
        this.setAttribute('aria-pressed', T.muted ? 'true' : 'false');
        if (!T.muted) ensureAudio();
      });
      paint();
      Tools.debug.timer = Tools.debug.timer || {};
      Tools.debug.timer.state = T;
      Tools.debug.timer.finish = finish;

      /* ── 순서 뽑기 ── */
      var wheel = document.getElementById('od-wheel');
      var wctx = wheel.getContext('2d');
      var resEl = document.getElementById('od-result');
      var listEl = document.getElementById('od-list');
      var goBtn = document.getElementById('od-go');

      function readNames() { return TU.parseNames(document.getElementById('od-names').value); }

      function drawWheel() {
        var names = O.names, W = wheel.width, cx = W / 2, cy = W / 2, R = W / 2 - 14;
        wctx.clearRect(0, 0, W, W);
        if (!names.length) {
          wctx.fillStyle = '#F7F2EA'; wctx.beginPath(); wctx.arc(cx, cy, R, 0, 6.3); wctx.fill();
          wctx.fillStyle = '#A7A096'; wctx.textAlign = 'center'; wctx.textBaseline = 'middle';
          wctx.font = font(700, 30);
          wctx.fillText('이름을 입력하면', cx, cy - 22);
          wctx.fillText('룰렛이 나와요', cx, cy + 22);
          return;
        }
        var n = names.length, seg = Math.PI * 2 / n;
        for (var i = 0; i < n; i++) {
          var a0 = O.rotation + i * seg, a1 = a0 + seg;
          wctx.beginPath(); wctx.moveTo(cx, cy); wctx.arc(cx, cy, R, a0, a1); wctx.closePath();
          wctx.fillStyle = WHEEL_COLORS[i % WHEEL_COLORS.length]; wctx.fill();
          wctx.lineWidth = 3; wctx.strokeStyle = 'rgba(255,255,255,.9)'; wctx.stroke();
        }
        wctx.lineWidth = 6; wctx.strokeStyle = '#26241F';
        wctx.beginPath(); wctx.arc(cx, cy, R, 0, 6.3); wctx.stroke();
        /* 조각 이름 */
        var maxLen = names.reduce(function (m, s) { return Math.max(m, s.length); }, 1);
        var fsize = n <= 6 ? 34 : n <= 10 ? 28 : n <= 16 ? 22 : 17;
        if (maxLen > 5) fsize = Math.min(fsize, Math.round(fsize * 5 / maxLen));
        fsize = Math.max(13, fsize);
        for (var j = 0; j < n; j++) {
          var mid = O.rotation + (j + 0.5) * seg;
          wctx.save();
          wctx.translate(cx, cy);
          wctx.rotate(mid);
          wctx.textAlign = 'right'; wctx.textBaseline = 'middle';
          wctx.fillStyle = '#3A362F';
          wctx.font = font(800, fsize);
          wctx.fillText(names[j].slice(0, 8), R - 26, 0);
          wctx.restore();
        }
        /* 가운데 단추 */
        wctx.beginPath(); wctx.arc(cx, cy, 44, 0, 6.3);
        wctx.fillStyle = '#26241F'; wctx.fill();
        wctx.lineWidth = 5; wctx.strokeStyle = '#fff'; wctx.stroke();
        wctx.fillStyle = '#fff'; wctx.beginPath(); wctx.arc(cx, cy, 10, 0, 6.3); wctx.fill();
      }

      function wheelWinner(rotation) {
        var n = O.names.length, seg = Math.PI * 2 / n;
        /* 포인터는 맨 위(−π/2) */
        var rel = (-Math.PI / 2 - rotation) % (Math.PI * 2);
        if (rel < 0) rel += Math.PI * 2;
        return Math.min(n - 1, Math.floor(rel / seg));
      }

      function clearReveal() {
        O.revealTimers.forEach(function (t) { clearTimeout(t); });
        O.revealTimers = [];
        listEl.innerHTML = '';
      }

      function resetOrder(keepResult) {
        clearReveal();
        O.names = readNames();
        O.spinning = false;
        goBtn.disabled = false;
        if (O.mode === 'one') {
          document.getElementById('od-wheelwrap').hidden = false;
          drawWheel();
          if (!keepResult) { resEl.classList.remove('win'); resEl.textContent = O.names.length ? '뽑기 시작을 눌러 당번을 정해요!' : '이름을 넣고 뽑기를 눌러 보세요!'; }
        } else {
          document.getElementById('od-wheelwrap').hidden = true;
          if (!keepResult) { resEl.classList.remove('win'); resEl.textContent = O.names.length ? '전체 순서를 정해 볼까요?' : '이름을 넣고 뽑기를 눌러 보세요!'; }
        }
      }

      document.getElementById('od-names').addEventListener('input', TU.debounce(function () { resetOrder(false); }, 200));
      document.getElementById('od-sample').addEventListener('click', function () {
        document.getElementById('od-names').value = SAMPLE.join(', ');
        resetOrder(false);
      });
      $$('#od-mode .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#od-mode .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          O.mode = b.dataset.mode;
          resetOrder(false);
        });
      });

      function spinOne() {
        var names = O.names;
        var n = names.length, seg = Math.PI * 2 / n;
        var winner = Math.floor(Math.random() * n);
        /* 당첨 조각 가운데가 포인터(맨 위)에 오도록 최종 회전각을 맞춘다 */
        var finalRot = -Math.PI / 2 - (winner + 0.5) * seg;
        var r0 = O.rotation;
        var turns = 5 + Math.floor(Math.random() * 2);
        var target = finalRot - Math.PI * 2 * turns;
        while (target > r0 - Math.PI * 2 * 4) target -= Math.PI * 2;
        var dur = 3200, t0 = performance.now();
        O.spinning = true; goBtn.disabled = true;
        resEl.classList.remove('win'); resEl.textContent = '두구두구… 뽑는 중!';
        function frame(now) {
          var t = Math.min(1, (now - t0) / dur);
          var e = 1 - Math.pow(1 - t, 3);
          O.rotation = r0 + (target - r0) * e;
          drawWheel();
          if (t < 1) { O.raf = requestAnimationFrame(frame); return; }
          O.spinning = false; O.rotation = finalRot % (Math.PI * 2);
          drawWheel();
          goBtn.disabled = false;
          resEl.classList.add('win');
          resEl.textContent = '오늘의 당번은 ' + names[winner] + ' 어린이!';
          Tools.debug.order = { lastWinner: names[winner], lastWinnerIndex: winner };
        }
        O.raf = requestAnimationFrame(frame);
      }

      function spinAll() {
        var names = O.names.slice();
        for (var i = names.length - 1; i > 0; i--) {
          var j = Math.floor(Math.random() * (i + 1));
          var tmp = names[i]; names[i] = names[j]; names[j] = tmp;
        }
        O.spinning = true; goBtn.disabled = true;
        clearReveal();
        resEl.classList.remove('win'); resEl.textContent = '제비를 섞는 중…';
        names.forEach(function (nm) {
          var li = document.createElement('li');
          li.innerHTML = '<span>' + nm.replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }) + '</span>';
          listEl.appendChild(li);
        });
        var t = setTimeout(function () { resEl.textContent = '전체 순서를 뽑았어요!'; }, 500);
        O.revealTimers.push(t);
        names.forEach(function (_, idx) {
          var tm = setTimeout(function () {
            var li = listEl.children[idx];
            if (li) li.classList.add('show');
            if (idx === names.length - 1) {
              O.spinning = false; goBtn.disabled = false;
              resEl.classList.add('win');
              resEl.textContent = '전체 순서를 뽑았어요! 1번은 ' + names[0] + ' 어린이';
              Tools.debug.order = { lastOrder: names.slice() };
            }
          }, 800 + idx * 170);
          O.revealTimers.push(tm);
        });
      }

      goBtn.addEventListener('click', function () {
        if (O.spinning) return;
        O.names = readNames();
        if (!O.names.length) { TU.toast('아이들 이름을 먼저 넣어 주세요', true); return; }
        if (O.mode === 'one') {
          if (O.names.length === 1) { resEl.classList.add('win'); resEl.textContent = '오늘의 당번은 ' + O.names[0] + ' 어린이!'; return; }
          spinOne();
        } else {
          if (O.names.length < 2) { TU.toast('두 명 이상 넣어 주세요', true); return; }
          spinAll();
        }
      });

      resetOrder(false);
    }

    Tools.register({
      id: 'timer', name: '정리 타이머 · 순서 뽑기', icon: 'timer', tint: 'mint', cat: 'class', tab: '타이머·뽑기',
      desc: '정리 시간 알림과 발표자 뽑기 룰렛',
      sub: '정리 시간을 큰 원형 타이머로 보여 주고, 이름을 넣으면 룰렛으로 당번·발표자를 뽑거나 전체 순서를 정해요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     8. PDF → 이미지
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="p2i-file"><span class="di"><i data-i="upload"></i></span><b>PDF 파일 선택하기</b><span>페이지마다 이미지로 바꿔 드려요 · .pdf</span></label>' +
      '<input type="file" id="p2i-file" accept="application/pdf,.pdf" hidden>' +
      '<div id="p2i-work" hidden>' +
        '<div class="box">' +
          '<label class="field-row">저장 형식 <span class="chips seg" id="p2i-fmt" style="margin-top:0">' +
            '<button type="button" class="chip on" data-f="png">PNG</button><button type="button" class="chip" data-f="jpg">JPG</button></span></label>' +
          '<label class="field-row" style="margin-top:12px">해상도 <select id="p2i-scale"><option value="1.5">보통</option><option value="2" selected>선명 (2배)</option><option value="3">고화질 (3배)</option></select></label>' +
          '<p class="pdfinfo" id="p2i-info"></p>' +
        '</div>' +
        '<div class="thumbs" id="p2i-thumbs"></div>' +
        '<div class="btnrow">' +
          '<button type="button" class="btn ghost sm" id="p2i-all">전체 선택</button>' +
          '<button type="button" class="btn ghost sm" id="p2i-none">선택 해제</button>' +
          '<button type="button" class="btn primary" id="p2i-zip"><i data-i="zip"></i> 선택한 페이지 ZIP 저장</button>' +
        '</div>' +
      '</div>';

    var S = { doc: null, n: 0, sel: [], fmt: 'png', scale: 2, name: 'PDF' };

    function init(root) {
      var fileEl = document.getElementById('p2i-file');
      var thumbs = document.getElementById('p2i-thumbs');

      function updateInfo() {
        var picked = S.sel.filter(Boolean).length;
        var scaleLabel = document.getElementById('p2i-scale').selectedOptions[0].textContent;
        document.getElementById('p2i-info').textContent = '총 ' + S.n + '쪽 · ' + S.fmt.toUpperCase() + ' · ' + scaleLabel + ' · ' + picked + '쪽 선택됨';
      }

      async function renderPage(n, scale) {
        var page = await S.doc.getPage(n);
        var vp = page.getViewport({ scale: scale });
        var c = document.createElement('canvas');
        c.width = Math.max(1, Math.floor(vp.width)); c.height = Math.max(1, Math.floor(vp.height));
        var cx = c.getContext('2d');
        cx.fillStyle = '#FFFFFF'; cx.fillRect(0, 0, c.width, c.height);
        await page.render({ canvasContext: cx, viewport: vp }).promise;
        return c;
      }
      function blobOf(canvas) {
        return S.fmt === 'jpg' ? TU.canvasToBlob(canvas, 'image/jpeg', 0.92) : TU.canvasToBlob(canvas, 'image/png');
      }
      async function saveOne(n) {
        var c = await renderPage(n, S.scale);
        var b = await blobOf(c);
        TU.downloadBlob(b, '페이지-' + (n < 10 ? '0' + n : n) + '.' + S.fmt);
      }

      fileEl.addEventListener('change', async function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        var drop = document.querySelector('#p2i-work').parentNode.querySelector('.drop');
        drop.querySelector('b').textContent = 'PDF 여는 중…';
        try {
          await TU.vendor('pdfjs');
          var buf = await f.arrayBuffer();
          S.doc = await window.pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
          S.n = S.doc.numPages; S.name = baseName(f.name);
          S.sel = new Array(S.n).fill(true);
          thumbs.innerHTML = '';
          document.getElementById('p2i-work').hidden = false;
          drop.classList.add('sm');
          drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + f.name + '</b><span>다른 PDF를 고르려면 누르세요</span>';
          updateInfo();
          for (var i = 1; i <= S.n; i++) {
            var card = document.createElement('div');
            card.className = 'thumb-card on'; card.dataset.page = i;
            card.innerHTML = '<label class="tc-top"><input type="checkbox" checked><span>' + i + '쪽</span></label>' +
              '<canvas></canvas>' +
              '<div class="tc-bot"><button type="button" class="btn ghost xs" data-dl="' + i + '">' + TU.icon('download') + ' 저장</button></div>';
            thumbs.appendChild(card);
            var cv = card.querySelector('canvas');
            var c = await renderPage(i, 0.42);
            cv.width = c.width; cv.height = c.height;
            cv.getContext('2d').drawImage(c, 0, 0);
            card.querySelector('input').addEventListener('change', function (ev) {
              var pg = parseInt(ev.target.closest('.thumb-card').dataset.page, 10);
              S.sel[pg - 1] = ev.target.checked;
              ev.target.closest('.thumb-card').classList.toggle('on', ev.target.checked);
              updateInfo();
            });
            card.querySelector('[data-dl]').addEventListener('click', async function (ev) {
              var pg = parseInt(ev.currentTarget.dataset.dl, 10);
              try { await saveOne(pg); TU.toast(pg + '쪽을 ' + S.fmt.toUpperCase() + '로 저장했어요'); }
              catch (err) { console.error(err); TU.toast('저장하지 못했어요', true); }
            });
          }
        } catch (err) {
          console.error(err);
          drop.querySelector('b').textContent = 'PDF 파일 선택하기';
          var m = /password/i.test(String(err && err.name + err.message)) ? '비밀번호가 걸린 PDF는 열 수 없어요.' : (err.message || 'PDF를 열지 못했어요.');
          TU.toast(m, true);
        }
      });
      $$('#p2i-fmt .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#p2i-fmt .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          S.fmt = b.dataset.f; updateInfo();
        });
      });
      document.getElementById('p2i-scale').addEventListener('change', function () { S.scale = parseFloat(this.value); updateInfo(); });
      document.getElementById('p2i-all').addEventListener('click', function () {
        S.sel = S.sel.map(function () { return true; });
        $$('#p2i-thumbs .thumb-card').forEach(function (c) { c.classList.add('on'); c.querySelector('input').checked = true; });
        updateInfo();
      });
      document.getElementById('p2i-none').addEventListener('click', function () {
        S.sel = S.sel.map(function () { return false; });
        $$('#p2i-thumbs .thumb-card').forEach(function (c) { c.classList.remove('on'); c.querySelector('input').checked = false; });
        updateInfo();
      });
      document.getElementById('p2i-zip').addEventListener('click', async function () {
        if (!S.doc) return;
        var idx = [];
        S.sel.forEach(function (v, i) { if (v) idx.push(i + 1); });
        if (!idx.length) { TU.toast('저장할 페이지를 먼저 선택해 주세요', true); return; }
        var btn = this; btn.disabled = true;
        try {
          await TU.vendor('jszip');
          var zip = new JSZip();
          for (var k = 0; k < idx.length; k++) {
            var c = await renderPage(idx[k], S.scale);
            var b = await blobOf(c);
            zip.file('페이지-' + (idx[k] < 10 ? '0' + idx[k] : idx[k]) + '.' + S.fmt, b);
          }
          var z = await zip.generateAsync({ type: 'blob' });
          TU.downloadBlob(z, S.name + '_이미지.zip');
          TU.toast(idx.length + '쪽 이미지를 ZIP으로 저장했어요');
        } catch (err) { console.error(err); TU.toast(err.message || 'ZIP을 만들지 못했어요', true); }
        btn.disabled = false;
      });
    }

    Tools.register({
      id: 'pdf2img', name: 'PDF → 이미지', icon: 'pdf2img', tint: 'sky', cat: 'pdf', tab: 'PDF → 이미지',
      desc: 'PDF 페이지를 깔끔한 이미지로',
      sub: 'PDF의 모든 페이지를 미리 보고, 원하는 페이지만 골라 PNG나 JPG 이미지로 저장해요. 여러 장은 ZIP 하나로 받아요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     9. 이미지 → PDF
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<label class="drop" for="i2p-file"><span class="di"><i data-i="upload"></i></span><b>사진 여러 장 고르기</b><span>고른 순서대로 한 PDF로 묶어 드려요</span></label>' +
      '<input type="file" id="i2p-file" accept="image/*" multiple hidden>' +
      '<div id="i2p-work" hidden>' +
        '<div class="box">' +
          '<label class="field-row">용지 <select id="i2p-paper"><option value="a4p">A4 세로</option><option value="a4l">A4 가로</option><option value="orig">원본 비율 그대로</option></select></label>' +
          '<label class="slider-row" style="margin-top:12px">여백 <input type="range" id="i2p-margin" min="0" max="40" value="10"><span id="i2p-marginv">10mm</span></label>' +
        '</div>' +
        '<ol class="filelist" id="i2p-list"></ol>' +
        '<div class="btnrow"><button type="button" class="btn primary" id="i2p-go"><i data-i="file"></i> PDF 만들기</button></div>' +
        '<div class="result" id="i2p-result" hidden></div>' +
      '</div>';

    var items = [];

    function init(root) {
      var listEl = document.getElementById('i2p-list');
      var lastBlob = null, lastName = '사진모음.pdf';

      function esc(s) { return String(s).replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }); }
      function renderList() {
        listEl.innerHTML = '';
        items.forEach(function (it, i) {
          var li = document.createElement('li');
          li.className = 'fileitem';
          li.innerHTML = '<span class="idx">' + (i + 1) + '</span>' +
            '<div class="thumb"><img alt="" src="' + it.url + '"></div>' +
            '<div class="meta"><div class="name">' + esc(it.name) + '</div><div class="sub">' + it.w + '×' + it.h + 'px · ' + TU.fmtBytes(it.size) + '</div></div>' +
            '<div class="acts">' +
              '<button type="button" class="btn ghost xs" data-act="up" aria-label="위로" ' + (i === 0 ? 'disabled' : '') + '>' + TU.icon('up') + '</button>' +
              '<button type="button" class="btn ghost xs" data-act="down" aria-label="아래로" ' + (i === items.length - 1 ? 'disabled' : '') + '>' + TU.icon('down') + '</button>' +
              '<button type="button" class="btn ghost xs" data-act="del" aria-label="삭제">' + TU.icon('trash') + '</button>' +
            '</div>';
          listEl.appendChild(li);
        });
      }
      listEl.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-act]'); if (!b) return;
        var li = b.closest('.fileitem'), idx = Array.prototype.indexOf.call(listEl.children, li);
        var act = b.dataset.act;
        if (act === 'up' && idx > 0) { var t = items[idx - 1]; items[idx - 1] = items[idx]; items[idx] = t; }
        else if (act === 'down' && idx < items.length - 1) { var t2 = items[idx + 1]; items[idx + 1] = items[idx]; items[idx] = t2; }
        else if (act === 'del') { items.splice(idx, 1); }
        renderList();
      });
      document.getElementById('i2p-margin').addEventListener('input', function () {
        document.getElementById('i2p-marginv').textContent = this.value + 'mm';
      });
      document.getElementById('i2p-file').addEventListener('change', async function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        if (!files.length) return;
        var drop = document.querySelector('#i2p-work').parentNode.querySelector('.drop');
        for (var i = 0; i < files.length; i++) {
          try {
            var img = await TU.loadImageFile(files[i]);
            items.push({ name: files[i].name, size: files[i].size, img: img, w: img.width, h: img.height, url: URL.createObjectURL(files[i]) });
          } catch (err) { TU.toast(files[i].name + '은(는) 열 수 없어요', true); }
        }
        drop.classList.add('sm');
        drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + items.length + '장 준비됨</b><span>사진을 더 고르려면 누르세요</span>';
        document.getElementById('i2p-work').hidden = false;
        renderList();
      });

      document.getElementById('i2p-go').addEventListener('click', async function () {
        if (!items.length) { TU.toast('사진을 먼저 골라 주세요', true); return; }
        var btn = this; btn.disabled = true; btn.textContent = 'PDF 만드는 중…';
        try {
          await TU.vendor('pdflib');
          var doc = await PDFLib.PDFDocument.create();
          var paper = document.getElementById('i2p-paper').value;
          var marginMM = parseInt(document.getElementById('i2p-margin').value, 10) || 0;
          var mpt = marginMM * 72 / 25.4;
          for (var i = 0; i < items.length; i++) {
            var it = items[i];
            var sc = Math.min(1, 2200 / Math.max(it.w, it.h));
            var c = document.createElement('canvas');
            c.width = Math.max(1, Math.round(it.w * sc)); c.height = Math.max(1, Math.round(it.h * sc));
            var cx = c.getContext('2d'); cx.fillStyle = '#fff'; cx.fillRect(0, 0, c.width, c.height);
            cx.imageSmoothingQuality = 'high';
            cx.drawImage(it.img, 0, 0, c.width, c.height);
            var blob = await TU.canvasToBlob(c, 'image/jpeg', 0.9);
            var jpg = await doc.embedJpg(await blob.arrayBuffer());
            var pw, ph;
            if (paper === 'a4p') { pw = 595.28; ph = 841.89; }
            else if (paper === 'a4l') { pw = 841.89; ph = 595.28; }
            else {
              var wPt = it.w * 72 / 96, hPt = it.h * 72 / 96;
              var k = Math.min(1, 780 / Math.max(wPt, hPt));
              pw = wPt * k + mpt * 2; ph = hPt * k + mpt * 2;
            }
            var page = doc.addPage([pw, ph]);
            var availW = Math.max(1, pw - mpt * 2), availH = Math.max(1, ph - mpt * 2);
            var fs = Math.min(availW / jpg.width, availH / jpg.height);
            var dw = jpg.width * fs, dh = jpg.height * fs;
            page.drawImage(jpg, { x: (pw - dw) / 2, y: (ph - dh) / 2, width: dw, height: dh });
          }
          var out = await doc.save();
          lastBlob = new Blob([out], { type: 'application/pdf' });
          lastName = '사진모음.pdf';
          TU.downloadBlob(lastBlob, lastName);
          var res = document.getElementById('i2p-result');
          res.hidden = false;
          res.innerHTML = '<b>PDF 완성!</b> 사진 ' + items.length + '장 → ' + items.length + '쪽 · ' + TU.fmtBytes(lastBlob.size) +
            '<div class="btnrow"><button type="button" class="btn mint sm" id="i2p-again">' + TU.icon('download') + ' 다시 저장</button></div>';
          document.getElementById('i2p-again').addEventListener('click', function () { if (lastBlob) TU.downloadBlob(lastBlob, lastName); });
          TU.toast('PDF를 만들었어요 (' + items.length + '쪽)');
        } catch (err) { console.error(err); TU.toast(err.message || 'PDF를 만들지 못했어요', true); }
        btn.disabled = false; btn.innerHTML = TU.icon('file') + ' PDF 만들기';
      });
    }

    Tools.register({
      id: 'img2pdf', name: '이미지 → PDF', icon: 'img2pdf', tint: 'lav', cat: 'pdf', tab: '이미지 → PDF',
      desc: '사진을 순서대로 한 PDF로 묶어요',
      sub: '활동 사진 여러 장을 고른 순서대로 한 개의 PDF로 묶어요. 용지 방향과 여백을 골라 순서도 바꿀 수 있어요.',
      html: HTML, init: init
    });
  })();

  /* ══════════════════════════════════════════════════════════
     10. PDF 합치기 · 나누기
     ══════════════════════════════════════════════════════════ */
  (function () {
    var HTML =
      '<div class="chips seg" id="pm-tabs">' +
        '<button type="button" class="chip on" data-tab="merge">PDF 합치기</button>' +
        '<button type="button" class="chip" data-tab="split">PDF 나누기</button>' +
      '</div>' +
      '<div id="pm-merge" style="margin-top:12px">' +
        '<label class="drop" for="pm-files"><span class="di"><i data-i="upload"></i></span><b>PDF 여러 개 고르기</b><span>고른 순서대로 하나로 합쳐요</span></label>' +
        '<input type="file" id="pm-files" accept="application/pdf,.pdf" multiple hidden>' +
        '<ol class="filelist" id="pm-list"></ol>' +
        '<div class="btnrow"><button type="button" class="btn primary" id="pm-go"><i data-i="file"></i> 하나로 합치기</button></div>' +
        '<div class="result" id="pm-result" hidden></div>' +
      '</div>' +
      '<div id="pm-split" hidden style="margin-top:12px">' +
        '<label class="drop" for="pm-one"><span class="di"><i data-i="upload"></i></span><b>PDF 한 개 고르기</b><span>원하는 페이지만 골라 새 PDF로 꺼내요</span></label>' +
        '<input type="file" id="pm-one" accept="application/pdf,.pdf" hidden>' +
        '<div class="box" style="margin-top:12px">' +
          '<p class="pdfinfo" id="pm-oneinfo">PDF를 고르면 전체 쪽 수가 표시돼요.</p>' +
          '<label class="field">추출할 페이지 <input id="pm-range" placeholder="예: 1-3, 5"></label>' +
          '<p class="hint">쉼표로 여러 범위를 넣을 수 있어요. 예) 1-3, 5 → 1, 2, 3, 5쪽</p>' +
          '<div class="btnrow"><button type="button" class="btn primary" id="pm-splitgo"><i data-i="file"></i> 새 PDF로 추출</button></div>' +
          '<div class="result" id="pm-splitresult" hidden></div>' +
        '</div>' +
      '</div>';

    var merges = [];
    var splitFile = null, splitPages = 0;

    function esc(s) { return String(s).replace(/[<>&]/g, function (c) { return ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' })[c]; }); }

    function parseRange(str, n) {
      var out = [], seen = {};
      String(str || '').split(/[\s,，]+/).filter(Boolean).forEach(function (part) {
        var m = /^(\d+)(?:\s*[-~]\s*(\d+))?$/.exec(part);
        if (!m) throw new Error('페이지 범위를 읽을 수 없어요: ' + part);
        var a = parseInt(m[1], 10), b = m[2] ? parseInt(m[2], 10) : a;
        if (a > b) { var t = a; a = b; b = t; }
        if (a < 1 || b > n) throw new Error('1~' + n + ' 사이의 페이지를 입력해 주세요.');
        for (var i = a; i <= b; i++) if (!seen[i]) { seen[i] = 1; out.push(i); }
      });
      if (!out.length) throw new Error('추출할 페이지 번호를 입력해 주세요.');
      return out;
    }

    function init(root) {
      var listEl = document.getElementById('pm-list');
      var resEl = document.getElementById('pm-result');
      var splitRes = document.getElementById('pm-splitresult');
      var drag = null;

      $$('#pm-tabs .chip').forEach(function (b) {
        b.addEventListener('click', function () {
          $$('#pm-tabs .chip').forEach(function (x) { x.classList.toggle('on', x === b); });
          document.getElementById('pm-merge').hidden = b.dataset.tab !== 'merge';
          document.getElementById('pm-split').hidden = b.dataset.tab !== 'split';
        });
      });

      /* ── 합치기 ── */
      function renderMerges() {
        listEl.innerHTML = '';
        merges.forEach(function (it, i) {
          var li = document.createElement('li');
          li.className = 'fileitem';
          li.innerHTML = '<span class="idx">' + (i + 1) + '</span>' +
            '<div class="thumb">' + TU.icon('file') + '</div>' +
            '<div class="meta"><div class="name">' + esc(it.name) + '</div><div class="sub">' + it.pages + '쪽 · ' + TU.fmtBytes(it.size) + '</div></div>' +
            '<div class="acts">' +
              '<button type="button" class="btn ghost xs" data-act="up" aria-label="위로" ' + (i === 0 ? 'disabled' : '') + '>' + TU.icon('up') + '</button>' +
              '<button type="button" class="btn ghost xs" data-act="down" aria-label="아래로" ' + (i === merges.length - 1 ? 'disabled' : '') + '>' + TU.icon('down') + '</button>' +
              '<button type="button" class="btn ghost xs" data-act="del" aria-label="삭제">' + TU.icon('trash') + '</button>' +
            '</div>';
          listEl.appendChild(li);
        });
        if (merges.length) resEl.hidden = true;
      }
      listEl.addEventListener('click', function (e) {
        var b = e.target.closest('button[data-act]'); if (!b) return;
        var li = b.closest('.fileitem'), idx = Array.prototype.indexOf.call(listEl.children, li);
        if (b.dataset.act === 'up' && idx > 0) { var t = merges[idx - 1]; merges[idx - 1] = merges[idx]; merges[idx] = t; }
        else if (b.dataset.act === 'down' && idx < merges.length - 1) { var t2 = merges[idx + 1]; merges[idx + 1] = merges[idx]; merges[idx] = t2; }
        else if (b.dataset.act === 'del') merges.splice(idx, 1);
        renderMerges();
      });
      document.getElementById('pm-files').addEventListener('change', async function (e) {
        var files = Array.prototype.slice.call(e.target.files || []);
        if (!files.length) return;
        var drop = document.querySelector('#pm-merge .drop');
        try {
          await TU.vendor('pdflib');
          for (var i = 0; i < files.length; i++) {
            try {
              var bytes = await TU.readBuf(files[i]);
              var d = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
              merges.push({ name: files[i].name, bytes: bytes, pages: d.getPageCount(), size: files[i].size });
            } catch (err) { TU.toast(files[i].name + '은(는) PDF로 열 수 없어요', true); }
          }
          drop.classList.add('sm');
          drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + merges.length + '개 PDF 준비됨</b><span>PDF를 더 고르려면 누르세요</span>';
          renderMerges();
        } catch (err) { console.error(err); TU.toast(err.message, true); }
      });
      document.getElementById('pm-go').addEventListener('click', async function () {
        if (merges.length < 1) { TU.toast('PDF를 먼저 골라 주세요', true); return; }
        var btn = this; btn.disabled = true;
        try {
          await TU.vendor('pdflib');
          var doc = await PDFLib.PDFDocument.create();
          var total = 0;
          for (var i = 0; i < merges.length; i++) {
            var src = await PDFLib.PDFDocument.load(merges[i].bytes, { ignoreEncryption: true });
            var pages = await doc.copyPages(src, src.getPageIndices());
            pages.forEach(function (p) { doc.addPage(p); total++; });
          }
          var out = await doc.save();
          var blob = new Blob([out], { type: 'application/pdf' });
          TU.downloadBlob(blob, '합친파일.pdf');
          resEl.hidden = false;
          resEl.innerHTML = '<b>PDF 합치기 완성!</b> ' + merges.length + '개 파일 → ' + total + '쪽 · ' + TU.fmtBytes(blob.size);
          TU.toast('PDF ' + merges.length + '개를 하나로 합쳤어요');
        } catch (err) { console.error(err); TU.toast(err.message || '합치지 못했어요', true); }
        btn.disabled = false;
      });

      /* ── 나누기 ── */
      document.getElementById('pm-one').addEventListener('change', async function (e) {
        var f = e.target.files && e.target.files[0];
        if (!f) return;
        try {
          await TU.vendor('pdflib');
          var bytes = await TU.readBuf(f);
          var d = await PDFLib.PDFDocument.load(bytes, { ignoreEncryption: true });
          splitFile = { name: f.name, bytes: bytes }; splitPages = d.getPageCount();
          var info = document.getElementById('pm-oneinfo');
          info.textContent = f.name + ' · 전체 ' + splitPages + '쪽';
          var drop = document.querySelector('#pm-split .drop');
          drop.classList.add('sm');
          drop.innerHTML = '<span class="di">' + TU.icon('check') + '</span><b>' + f.name + '</b><span>' + splitPages + '쪽 · 다른 PDF를 고르려면 누르세요</span>';
          splitRes.hidden = true;
        } catch (err) {
          console.error(err);
          TU.toast(err.message || 'PDF를 열지 못했어요', true);
        }
      });
      document.getElementById('pm-splitgo').addEventListener('click', async function () {
        if (!splitFile) { TU.toast('PDF를 먼저 골라 주세요', true); return; }
        var btn = this; btn.disabled = true;
        try {
          var idx = parseRange(document.getElementById('pm-range').value, splitPages);
          var src = await PDFLib.PDFDocument.load(splitFile.bytes, { ignoreEncryption: true });
          var out = await PDFLib.PDFDocument.create();
          var pages = await out.copyPages(src, idx.map(function (n) { return n - 1; }));
          pages.forEach(function (p) { out.addPage(p); });
          var bytes = await out.save();
          var blob = new Blob([bytes], { type: 'application/pdf' });
          var safeRange = idx.length > 6 ? idx.slice(0, 6).join('-') + '등' : idx.join('-');
          var fname = baseName(splitFile.name) + '_' + safeRange + '.pdf';
          TU.downloadBlob(blob, fname);
          splitRes.hidden = false;
          splitRes.innerHTML = '<b>새 PDF로 추출했어요!</b> ' + idx.join(', ') + '쪽 → ' + fname + ' · ' + TU.fmtBytes(blob.size);
          TU.toast(idx.length + '쪽을 새 PDF로 추출했어요');
        } catch (err) { console.error(err); TU.toast(err.message || '추출하지 못했어요', true); }
        btn.disabled = false;
      });
    }

    Tools.register({
      id: 'pdfmerge', name: 'PDF 합치기 · 나누기', icon: 'pdfmerge', tint: 'butter', cat: 'pdf', tab: 'PDF 합치기·나누기',
      desc: '여러 PDF 합치고 원하는 페이지만 쏙',
      sub: 'PDF 여러 개를 순서대로 하나로 합치거나, PDF 한 개에서 원하는 페이지(예: 1-3, 5)만 골라 새 PDF로 추출해요.',
      html: HTML, init: init
    });
  })();
})();
