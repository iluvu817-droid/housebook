/* ── 시네마 편집기 · app.js ─────────────────────────────── */
(function () {
  'use strict';

  var $ = function (s) { return document.querySelector(s); };
  var cv = $('#cv');
  var ctx = cv.getContext('2d', { alpha: false });
  var videoEl = $('#video');
  var fileInput = $('#file');
  var imgEl = null;
  var mediaKind = null;
  var mediaURL = null;

  /* ── 프레임 정의 ── */
  var FRAMES = {
    none: { name: '없음', sub: '프레임 없음' },
    letterbox: {
      name: '시네마 레터박스', sub: '상하 검은 바',
      safe: { 9: 0.107, 16: 0.117 },
      src: { 9: 'frames/01_cinema_letterbox_9x16.png', 16: 'frames/06_cinema_letterbox_16x9.png' }
    },
    kodak: {
      name: '빈티지 35mm', sub: '필름 구멍 · 날짜',
      safe: { 9: 0.085, 16: 0.105 },
      src: { 9: 'frames/02_kodak_film_9x16.png', 16: 'frames/07_kodak_film_16x9.png' }
    },
    camcorder: {
      name: '캠코더 REC', sub: '뷰파인더 · 타임코드',
      safe: { 9: 0.10, 16: 0.085 },
      src: { 9: 'frames/03_camcorder_rec_9x16.png', 16: 'frames/08_camcorder_rec_16x9.png' }
    },
    polaroid: {
      name: '폴라로이드', sub: '크림 여백',
      safe: { 9: 0.172, 16: 0.198 },
      src: { 9: 'frames/04_polaroid_white_9x16.png', 16: 'frames/09_polaroid_white_16x9.png' }
    },
    super8: {
      name: '슈퍼 8mm', sub: '빛 번짐 · 둥근 모서리',
      safe: { 9: 0.13, 16: 0.163 },
      src: { 9: 'frames/05_super8_frame_9x16.png', 16: 'frames/10_super8_frame_16x9.png' }
    }
  };
  var FRAME_ORDER = ['none', 'letterbox', 'kodak', 'camcorder', 'polaroid', 'super8'];

  /* ── 색감 정의 ── */
  var GRADES = {
    none: { name: '오리지널', short: '오리지널', sw: 'g-none', layers: [] },
    warm: {
      name: '따뜻한 코닥', short: '따뜻한 코닥', sw: 'g-warm',
      layers: [['soft-light', '#F0B478', 0.46], ['multiply', '#FFE3C0', 0.16], ['screen', '#3A1E0A', 0.05]]
    },
    cool: {
      name: '차가운 인디', short: '차가운 인디', sw: 'g-cool',
      layers: [['soft-light', '#7FA7CC', 0.42], ['multiply', '#DCEBF6', 0.14], ['overlay', '#0A1726', 0.10]]
    },
    bw: {
      name: '흑백 느와르', short: '흑백', sw: 'g-bw',
      layers: [['saturation', '#808080', 1], ['overlay', '#000000', 0.22], ['screen', '#FFFFFF', 0.04]]
    },
    fade: {
      name: '빈티지 페이드', short: '빈티지', sw: 'g-fade',
      layers: [['screen', '#6E5F4E', 0.26], ['soft-light', '#C9AE8C', 0.20], ['multiply', '#241C14', 0.06]]
    }
  };
  var GRADE_ORDER = ['none', 'warm', 'cool', 'bw', 'fade'];

  var FONT_STACK = {
    sans: '-apple-system, "Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif',
    serif: '"AppleMyungjo", "Nanum Myeongjo", "Noto Serif KR", "Batang", serif',
    mono: '"Courier New", ui-monospace, "Apple SD Gothic Neo", monospace'
  };

  /* ── 상태 ── */
  var KEY = 'cinema-editor-v1';
  var PAIRS = ['ko|en', 'ko|ja', 'en|ko'];
  var state = { ratio: 9, frame: 'letterbox', grade: 'warm', text: '', color: '#F6D66B', font: 'sans', size: 54, pair: 'ko|en' };
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || '{}');
    Object.keys(state).forEach(function (k) { if (saved[k] !== undefined) state[k] = saved[k]; });
  } catch (e) { /* 없는 값으로 시작 */ }
  if (!FRAMES[state.frame]) state.frame = 'letterbox';
  if (!GRADES[state.grade]) state.grade = 'warm';
  if (!FONT_STACK[state.font]) state.font = 'sans';
  if (PAIRS.indexOf(state.pair) < 0) state.pair = 'ko|en';

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { }
  }

  var frameImgs = {};
  function frameImg(key, ratio) {
    var id = key + '_' + ratio;
    if (frameImgs[id]) return frameImgs[id];
    var im = new Image();
    im.decoding = 'async';
    im.onload = function () { render(); };
    im.src = FRAMES[key].src[ratio];
    frameImgs[id] = im;
    return im;
  }

  /* ── 캔버스 크기 ── */
  function setCanvas(ratio) {
    cv.width = ratio === 9 ? 1080 : 1920;
    cv.height = ratio === 9 ? 1920 : 1080;
    $('#ratioBadge').textContent = ratio === 9 ? '9:16 · 1080×1920' : '16:9 · 1920×1080';
    render();
  }

  /* ── 그리기 ── */
  function drawCover(src, W, H) {
    var sw = src.videoWidth || src.naturalWidth || src.width;
    var sh = src.videoHeight || src.naturalHeight || src.height;
    if (!sw || !sh) return;
    var scale = Math.max(W / sw, H / sh);
    var dw = sw * scale, dh = sh * scale;
    ctx.drawImage(src, (W - dw) / 2, (H - dh) / 2, dw, dh);
  }

  function drawPlaceholder(W, H) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2b2620');
    g.addColorStop(0.55, '#201c18');
    g.addColorStop(1, '#151210');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // 아주 옅은 사선 텍스처
    ctx.save();
    ctx.globalAlpha = 0.05;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1, W / 540);
    for (var i = -H; i < W; i += 26 * (W / 540)) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + H, H); ctx.stroke();
    }
    ctx.restore();
  }

  function applyGrade(W, H) {
    var layers = (GRADES[state.grade] || GRADES.none).layers;
    if (!layers.length) return;
    ctx.save();
    for (var i = 0; i < layers.length; i++) {
      var L = layers[i];
      ctx.globalCompositeOperation = L[0];
      ctx.globalAlpha = L[2];
      ctx.fillStyle = L[1];
      ctx.fillRect(0, 0, W, H);
    }
    ctx.restore();
  }

  function drawSubtitle(W, H) {
    var lines = String(state.text || '').split('\n')
      .map(function (l) { return l.replace(/\s+$/, ''); })
      .filter(function (l) { return l.length > 0; })
      .slice(0, 2);
    if (!lines.length) return;
    var f = FRAMES[state.frame] || FRAMES.none;
    var safe = f.safe ? f.safe[state.ratio] : 0.09;
    var size = state.size;
    var lh = size * 1.26;
    var y = H * (1 - safe) - size * 0.55 - (lines.length - 1) * lh;
    ctx.save();
    ctx.font = '600 ' + size + 'px ' + FONT_STACK[state.font];
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = state.color;
    ctx.shadowColor = 'rgba(0,0,0,0.88)';
    ctx.shadowBlur = size * 0.42;
    ctx.shadowOffsetY = size * 0.05;
    for (var i = 0; i < lines.length; i++) {
      ctx.fillText(lines[i], W / 2, y + i * lh, W * 0.86);
    }
    ctx.restore();
  }

  var drawnOnce = false;
  function render() {
    var W = cv.width, H = cv.height;
    var ready = false;
    if (mediaKind === 'video' && videoEl.readyState >= 2) ready = true;
    else if (mediaKind === 'image' && imgEl && imgEl.complete && imgEl.naturalWidth) ready = true;
    // 영상이 잠깐 준비되지 않은 순간(시크 직후 등)에는 직전 화면을 그대로 둔다
    if (!ready && drawnOnce) return;

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, W, H);

    if (mediaKind === 'video' && videoEl.readyState >= 2) drawCover(videoEl, W, H);
    else if (mediaKind === 'image' && imgEl && imgEl.complete && imgEl.naturalWidth) drawCover(imgEl, W, H);
    else drawPlaceholder(W, H);
    drawnOnce = true;

    applyGrade(W, H);
    drawSubtitle(W, H);

    if (state.frame !== 'none') {
      var im = frameImg(state.frame, state.ratio);
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, 0, 0, W, H);
    }
  }

  /* ── 재생 루프 ── */
  var looping = false, rafId = 0;
  function loop() {
    render();
    updateTimecode();
    if (looping) rafId = requestAnimationFrame(loop);
  }
  function startLoop() { if (looping) return; looping = true; loop(); }
  function stopLoop() { looping = false; if (rafId) cancelAnimationFrame(rafId); render(); }

  videoEl.addEventListener('play', function () {
    $('#playLabel').textContent = '일시정지';
    $('#playIcon').setAttribute('d', 'M7 5h3.4v14H7zM13.6 5H17v14h-3.4z');
    startLoop();
  });
  videoEl.addEventListener('pause', function () {
    $('#playLabel').textContent = '재생';
    $('#playIcon').setAttribute('d', 'M8 5.5v13l11-6.5z');
    stopLoop();
  });
  videoEl.addEventListener('ended', function () {
    $('#playLabel').textContent = '다시 보기';
    if (recorder && recorder.state === 'recording') { finishRecord(); }
  });
  videoEl.addEventListener('loadeddata', function () { render(); });
  videoEl.addEventListener('durationchange', function () { updateTimecode(); });
  videoEl.addEventListener('seeked', function () { render(); });

  function fmt(t) {
    if (!isFinite(t) || t < 0) t = 0;
    var m = Math.floor(t / 60), s = Math.floor(t % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }
  function updateTimecode() {
    var el = $('#timecode');
    if (mediaKind === 'video') {
      var d = videoEl.duration;
      el.textContent = (isFinite(d) && d > 0)
        ? fmt(videoEl.currentTime) + ' / ' + fmt(d)
        : fmt(videoEl.currentTime);
    } else if (mediaKind === 'image') {
      el.textContent = '사진 · 스틸컷';
    } else {
      el.textContent = '0:00 / 0:00';
    }
  }

  /* ── 파일 고르기 ── */
  function enableMediaUi(on) {
    $('#playBtn').disabled = !on || mediaKind !== 'video';
    $('#saveBtn').disabled = !on;
    $('#stillBtn').disabled = !on;
    $('#stageHint').classList.toggle('hidden', !!on);
  }

  function cleanupMedia() {
    drawnOnce = false;
    if (mediaURL) { URL.revokeObjectURL(mediaURL); mediaURL = null; }
    videoEl.pause();
    videoEl.removeAttribute('src');
    videoEl.load();
    imgEl = null;
    mediaKind = null;
    enableMediaUi(false);
  }

  fileInput.addEventListener('change', function (e) {
    var f = e.target.files && e.target.files[0];
    if (!f) return;
    cleanupMedia();
    mediaURL = URL.createObjectURL(f);
    if (/^image\//.test(f.type)) {
      mediaKind = 'image';
      imgEl = new Image();
      imgEl.onload = function () { render(); updateTimecode(); };
      imgEl.src = mediaURL;
      enableMediaUi(true);
      $('#saveLabel').textContent = '사진으로 저장 (PNG)';
      render();
    } else {
      mediaKind = 'video';
      $('#saveLabel').textContent = '영상으로 저장';
      videoEl.src = mediaURL;
      videoEl.load();
      enableMediaUi(true);
      videoEl.addEventListener('loadedmetadata', function once() {
        videoEl.removeEventListener('loadedmetadata', once);
        updateTimecode(); render();
      });
    }
    saveNoteDefault();
  });

  function saveNoteDefault() {
    $('#saveNote').textContent = mediaKind === 'image'
      ? '사진은 프레임·색감·자막을 얹어 PNG로 저장해요.'
      : '영상은 기기 안에서만 편집돼요 — 서버로 올라가지 않아요.';
  }

  /* ── 컨트롤 만들기 ── */
  function buildFrameChips() {
    var wrap = $('#frameChips');
    wrap.innerHTML = '';
    FRAME_ORDER.forEach(function (key) {
      var f = FRAMES[key];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (state.frame === key ? ' on' : '');
      b.setAttribute('data-frame', key);
      b.innerHTML = '<span class="sw ' + key + '"></span><span>' + (key === 'none' ? '없음' : f.name.replace('시네마 ', '').replace('빈티지 ', '').replace('캠코더 ', '').replace('슈퍼 ', '')) + '</span>';
      b.addEventListener('click', function () {
        state.frame = key; save();
        Array.prototype.forEach.call(wrap.children, function (c) { c.classList.toggle('on', c === b); });
        $('#frameSub').textContent = f.name;
        render();
      });
      wrap.appendChild(b);
    });
  }

  function buildGradeChips() {
    var wrap = $('#gradeChips');
    wrap.innerHTML = '';
    GRADE_ORDER.forEach(function (key) {
      var g = GRADES[key];
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (state.grade === key ? ' on' : '');
      b.setAttribute('data-grade', key);
      b.innerHTML = '<span class="sw ' + g.sw + '"></span><span>' + (g.short || g.name) + '</span>';
      b.addEventListener('click', function () {
        state.grade = key; save();
        Array.prototype.forEach.call(wrap.children, function (c) { c.classList.toggle('on', c === b); });
        $('#gradeSub').textContent = g.name;
        render();
      });
      wrap.appendChild(b);
    });
  }

  /* 비율 */
  function setRatio(ratio, updSeg) {
    state.ratio = ratio; save();
    if (updSeg) {
      Array.prototype.forEach.call($('#ratioSeg').children, function (b) {
        b.classList.toggle('on', Number(b.getAttribute('data-ratio')) === ratio);
      });
    }
    setCanvas(ratio);
    buildFrameGrid($('#frameRatioSeg').querySelector('.on').getAttribute('data-ratio'));
  }
  Array.prototype.forEach.call($('#ratioSeg').children, function (b) {
    b.addEventListener('click', function () { setRatio(Number(b.getAttribute('data-ratio')), true); });
  });

  /* 자막 */
  var subInput = $('#subText');
  subInput.value = state.text;
  subInput.addEventListener('input', function () { state.text = subInput.value; save(); render(); });

  Array.prototype.forEach.call($('#colorSeg').children, function (b) {
    b.classList.toggle('on', b.getAttribute('data-color') === state.color);
    b.addEventListener('click', function () {
      state.color = b.getAttribute('data-color'); save();
      Array.prototype.forEach.call($('#colorSeg').children, function (c) { c.classList.toggle('on', c === b); });
      render();
    });
  });
  Array.prototype.forEach.call($('#fontSeg').children, function (b) {
    b.classList.toggle('on', b.getAttribute('data-font') === state.font);
    b.addEventListener('click', function () {
      state.font = b.getAttribute('data-font'); save();
      Array.prototype.forEach.call($('#fontSeg').children, function (c) { c.classList.toggle('on', c === b); });
      render();
    });
  });
  var sizeInput = $('#size');
  sizeInput.value = state.size;
  $('#sizeVal').textContent = state.size;
  sizeInput.addEventListener('input', function () {
    state.size = Number(sizeInput.value); $('#sizeVal').textContent = state.size; save(); render();
  });

  /* ── 자막 자동 번역 (API 키 없이) ──
     번역은 사용자가 누를 때만, 그 문장만 구글/MyMemory로 보내요.
     ① clients5.google.com(dict-chrome-ex) → ② translate.googleapis.com(gtx) → ③ MyMemory 순서로
     시도하고, 모두 실패하면 안내만 남겨요.
     ⚠ ①을 먼저 두는 이유: translate_a/single(gtx)은 응답에 Access-Control-Allow-Origin이
     붙었다 빠졌다 해서, 브라우저에서 CORS 거부·콘솔 오류가 나는 경우가 있었어요(2026-12-05 실측).
     ②는 ①이 막혔을 때만 타므로 평소엔 콘솔이 깨끗해요. */
  var TR_ENDPOINTS = [
    {
      name: 'google',
      url: function (s, t, q) {
        return 'https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=' + s + '&tl=' + t + '&q=' + encodeURIComponent(q);
      },
      parse: function (d) {
        if (typeof d === 'string') return d;
        if (d && d.sentences) return d.sentences.map(function (x) { return (x && x.trans) || ''; }).join('');
        if (Object.prototype.toString.call(d) === '[object Array]') {
          return d.map(function (x) { return typeof x === 'string' ? x : ((x && x.trans) || ''); }).join('');
        }
        throw new Error('bad');
      }
    },
    {
      name: 'google-single',
      url: function (s, t, q) {
        return 'https://translate.googleapis.com/translate_a/single?client=gtx&sl=' + s + '&tl=' + t + '&dt=t&q=' + encodeURIComponent(q);
      },
      parse: function (d) {
        if (!d || !d[0] || !d[0].length) throw new Error('bad');
        return d[0].map(function (seg) { return (seg && seg[0]) || ''; }).join('');
      }
    },
    {
      name: 'mymemory',
      url: function (s, t, q) {
        return 'https://api.mymemory.translated.net/get?q=' + encodeURIComponent(q) + '&langpair=' + s + '|' + t;
      },
      parse: function (d) {
        var txt = d && d.responseData && d.responseData.translatedText;
        if (!txt) throw new Error('bad');
        if (d.responseStatus && Number(d.responseStatus) !== 200) throw new Error('bad');
        if (/^(MYMEMORY WARNING|QUERY LENGTH LIMIT|PLEASE SELECT|INVALID)/i.test(txt)) throw new Error('limit');
        return decodeEnt(String(txt));
      }
    }
  ];

  function decodeEnt(s) {
    var ta = document.createElement('textarea');
    ta.innerHTML = s;
    return ta.value;
  }

  function fetchJSON(url, ms) {
    return new Promise(function (resolve, reject) {
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var timer = setTimeout(function () {
        if (ctrl) { try { ctrl.abort(); } catch (e) { } }
        reject(new Error('timeout'));
      }, ms || 8000);
      fetch(url, ctrl ? { mode: 'cors', signal: ctrl.signal } : { mode: 'cors' }).then(function (res) {
        if (!res.ok) throw new Error('http ' + res.status);
        return res.json();
      }).then(function (d) {
        clearTimeout(timer); resolve(d);
      }).catch(function (e) {
        clearTimeout(timer); reject(e);
      });
    });
  }

  var trLog = [];
  function translateText(text, s, t) {
    var i = 0;
    function next() {
      if (i >= TR_ENDPOINTS.length) return Promise.reject(new Error('all-failed'));
      var ep = TR_ENDPOINTS[i++];
      return fetchJSON(ep.url(s, t, text), 8000).then(function (d) {
        var out = String(ep.parse(d) || '').replace(/\s+/g, ' ').trim();
        if (!out) throw new Error('empty');
        trLog.push(ep.name + ':ok');
        return out;
      }).catch(function (e) {
        trLog.push(ep.name + ':' + ((e && e.message) || 'fail'));
        return next();
      });
    }
    return next();
  }

  var subWrap = $('#subText');
  var translateBtn = $('#translateBtn');
  var translateLabel = $('#translateLabel');
  var swapBtn = $('#swapBtn');
  var trStatus = $('#trStatus');
  var trBusy = false;

  function setTrStatus(msg, isErr) {
    if (!msg) {
      trStatus.textContent = '';
      trStatus.classList.add('hidden');
      trStatus.classList.remove('err');
      return;
    }
    trStatus.textContent = msg;
    trStatus.classList.remove('hidden');
    trStatus.classList.toggle('err', !!isErr);
  }

  function commitSubtitle(value) {
    subWrap.value = value;
    state.text = value; save(); render();
  }

  Array.prototype.forEach.call($('#langSeg').children, function (b) {
    b.classList.toggle('on', b.getAttribute('data-pair') === state.pair);
    b.addEventListener('click', function () {
      state.pair = b.getAttribute('data-pair'); save();
      Array.prototype.forEach.call($('#langSeg').children, function (c) { c.classList.toggle('on', c === b); });
      setTrStatus('');
    });
  });

  translateBtn.addEventListener('click', function () {
    if (trBusy) return;
    var lines = subWrap.value.split('\n');
    var src = (lines[0] || '').trim();
    if (!src) {
      setTrStatus('첫째 줄에 번역할 문장을 적어 주세요.', true);
      subWrap.focus();
      return;
    }
    var pair = state.pair.split('|');
    trBusy = true;
    translateBtn.disabled = true;
    translateBtn.classList.add('busy');
    translateLabel.textContent = '번역 중...';
    setTrStatus('번역 중...');
    translateText(src, pair[0], pair[1]).then(function (out) {
      commitSubtitle(src + '\n' + out);
      setTrStatus('');
    }).catch(function () {
      setTrStatus('번역이 안 됐어요. 인터넷을 확인하고 잠시 뒤 다시 눌러 주세요.', true);
    }).then(function () {
      trBusy = false;
      translateBtn.disabled = false;
      translateBtn.classList.remove('busy');
      translateLabel.textContent = '✨ 자동 번역';
    });
  });

  swapBtn.addEventListener('click', function () {
    var lines = subWrap.value.split('\n');
    if (lines.length < 2 || !lines[1].trim()) {
      setTrStatus('두 줄이 모두 있어야 바꿀 수 있어요.', true);
      return;
    }
    var rest = lines.slice(2);
    commitSubtitle([lines[1], lines[0]].concat(rest).join('\n'));
    setTrStatus('');
  });

  /* ── 재생 버튼 ── */
  $('#playBtn').addEventListener('click', function () {
    if (mediaKind !== 'video') return;
    if (videoEl.paused) {
      if (videoEl.ended) videoEl.currentTime = 0;
      var p = videoEl.play();
      if (p && p.catch) p.catch(function () { toast('재생할 수 없어요. 다른 영상을 골라 주세요.'); });
    } else {
      videoEl.pause();
    }
  });

  /* ── 오디오 ── */
  var audioCtx = null, mediaSrcNode = null, speakerGain = null, streamDest = null;
  function beginAudio() {
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return [];
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (!mediaSrcNode) {
        mediaSrcNode = audioCtx.createMediaElementSource(videoEl);
        streamDest = audioCtx.createMediaStreamDestination();
        speakerGain = audioCtx.createGain();
        speakerGain.gain.value = 0.0001;
        mediaSrcNode.connect(streamDest);
        mediaSrcNode.connect(speakerGain);
        speakerGain.connect(audioCtx.destination);
      }
      return streamDest.stream.getAudioTracks();
    } catch (e) {
      return [];
    }
  }
  function restoreAudio() {
    try { if (speakerGain) speakerGain.gain.value = 1; } catch (e) { }
  }

  /* ── 포맷 고르기 ── */
  function pickMime() {
    if (!window.MediaRecorder) return null;
    var cands = [
      'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
      'video/mp4;codecs=avc1',
      'video/mp4',
      'video/webm;codecs=vp9,opus',
      'video/webm;codecs=vp8,opus',
      'video/webm'
    ];
    if (typeof MediaRecorder.isTypeSupported !== 'function') return '';
    for (var i = 0; i < cands.length; i++) {
      if (MediaRecorder.isTypeSupported(cands[i])) return cands[i];
    }
    return '';
  }
  function extFor(mime) {
    return /mp4/i.test(mime) ? 'mp4' : 'webm';
  }

  /* ── 녹화 ── */
  var recorder = null, chunks = [], recStart = 0, recTimer = 0, recRatio = 0;
  var recordOverlay = $('#recordOverlay'), recBar = $('#recBar'), recTime = $('#recTime');

  function startExport() {
    if (!mediaKind) return;
    if (mediaKind === 'image') { exportStill(); return; }
    var mime = pickMime();
    if (mime === null) {
      toast('이 브라우저는 영상 저장을 지원하지 않아요. 프레임 PNG를 캡컷에 얹어 주세요.');
      return;
    }
    chunks = [];
    var tracks = beginAudio();
    var stream;
    try {
      stream = cv.captureStream ? cv.captureStream(30) : null;
      if (!stream) throw new Error('no captureStream');
    } catch (e) {
      try { stream = cv.captureStream(); } catch (e2) {
        toast('이 브라우저에서는 캔버스 녹화가 안 돼요. 프레임 PNG를 캡컷에 얹어 주세요.');
        return;
      }
    }
    tracks.forEach(function (t) { try { stream.addTrack(t); } catch (e) { } });

    var opts = { videoBitsPerSecond: 9000000 };
    if (mime) opts.mimeType = mime;
    try {
      recorder = new MediaRecorder(stream, opts);
    } catch (e) {
      try { recorder = new MediaRecorder(stream); } catch (e2) {
        toast('녹화를 시작할 수 없어요. 프레임 PNG를 캡컷에 얹는 방법을 써 보세요.');
        return;
      }
    }
    var realMime = recorder.mimeType || mime || 'video/webm';
    recRatio = 0;
    recorder.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    recorder.onstop = function () {
      restoreAudio();
      var blob = new Blob(chunks, { type: realMime.split(';')[0] });
      showResult(blob, 'video', extFor(realMime), realMime);
      recordOverlay.classList.add('hidden');
    };

    videoEl.pause();
    videoEl.currentTime = 0;
    updateRecUi(0);
    recordOverlay.classList.remove('hidden');
    try {
      recorder.start(250);
    } catch (e) {
      recordOverlay.classList.add('hidden');
      toast('녹화를 시작할 수 없어요.');
      return;
    }
    var p = videoEl.play();
    if (p && p.catch) p.catch(function () { toast('영상을 재생할 수 없어요.'); finishRecord(); });
    startLoop();
    recStart = performance.now();
    recTimer = setInterval(function () {
      var dur = videoEl.duration || 0;
      var t = videoEl.currentTime || 0;
      updateRecUi(dur ? t / dur : 0, t, dur);
      if (isFinite(dur) && dur > 0 && t >= dur - 0.06 && recorder && recorder.state === 'recording') finishRecord();
      if (performance.now() - recStart > 10 * 60 * 1000) finishRecord();
    }, 200);
  }

  function updateRecUi(ratio, t, dur) {
    var known = isFinite(dur) && dur > 0;
    var pct = Math.max(0, Math.min(100, ratio * 100));
    recBar.style.width = pct.toFixed(1) + '%';
    recBar.parentNode.classList.toggle('indet', !known);
    recTime.textContent = fmt(t || 0) + ' / ' + (known ? fmt(dur) : '--:--');
  }

  function finishRecord() {
    if (!recorder) return;
    if (recTimer) { clearInterval(recTimer); recTimer = 0; }
    if (recorder.state === 'recording') {
      try { recorder.stop(); } catch (e) { recordOverlay.classList.add('hidden'); }
    }
    videoEl.pause();
    recorder = null;
  }
  $('#recStop').addEventListener('click', function () { finishRecord(); recordOverlay.classList.add('hidden'); });

  /* ── 결과 시트 ── */
  var resultSheet = $('#resultSheet');
  var lastURL = null;

  function showResult(blob, kind, ext, mime) {
    if (lastURL) URL.revokeObjectURL(lastURL);
    lastURL = URL.createObjectURL(blob);
    var name = 'cinema_' + stamp() + '.' + ext;
    var media = $('#resultMedia');
    media.innerHTML = '';
    if (kind === 'video') {
      var v = document.createElement('video');
      v.src = lastURL; v.controls = true; v.playsInline = true; v.setAttribute('playsinline', '');
      media.appendChild(v);
      $('#resultTitle').textContent = '영상이 완성됐어요';
      $('#resultNote').textContent = '아이폰은 ‘공유 → 비디오 저장’으로 앨범에 담고, 캡컷에서 이어 편집해요. (' + ext.toUpperCase() + ')';
    } else {
      var im = document.createElement('img');
      im.src = lastURL; im.alt = '완성된 스틸컷';
      media.appendChild(im);
      $('#resultTitle').textContent = '사진이 완성됐어요';
      $('#resultNote').textContent = '공유하면 앨범(사진)에 저장돼요. (PNG)';
    }
    var acts = $('#resultActions');
    acts.innerHTML = '';
    var file = new File([blob], name, { type: blob.type || 'application/octet-stream' });

    if (navigator.canShare && navigator.share) {
      try {
        if (navigator.canShare({ files: [file] })) {
          var shareBtn = document.createElement('button');
          shareBtn.className = 'btn gold';
          shareBtn.type = 'button';
          shareBtn.innerHTML = '<span>공유해서 저장</span>';
          shareBtn.addEventListener('click', function () {
            navigator.share({ files: [file], title: '시네마 편집기' }).catch(function () { });
          });
          acts.appendChild(shareBtn);
        }
      } catch (e) { }
    }
    var dl = document.createElement('a');
    dl.className = 'btn';
    dl.href = lastURL; dl.download = name;
    dl.innerHTML = '<span>다운로드</span>';
    acts.appendChild(dl);

    var close = document.createElement('button');
    close.className = 'btn ghost';
    close.type = 'button';
    close.textContent = '닫기';
    close.addEventListener('click', function () { resultSheet.classList.add('hidden'); });
    acts.appendChild(close);

    resultSheet.classList.remove('hidden');
  }
  $('#resultClose').addEventListener('click', function () { resultSheet.classList.add('hidden'); });
  $('#resultSheet').addEventListener('click', function (e) {
    if (e.target === resultSheet) resultSheet.classList.add('hidden');
  });

  function stamp() {
    var d = new Date();
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes());
  }

  /* ── 스틸컷 PNG ── */
  function exportStill() {
    render();
    var done = function (blob) { if (blob) showResult(blob, 'image', 'png', 'image/png'); };
    if (cv.toBlob) cv.toBlob(done, 'image/png');
    else {
      try {
        var data = cv.toDataURL('image/png').split(',')[1];
        var bin = atob(data), arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        done(new Blob([arr], { type: 'image/png' }));
      } catch (e) { toast('사진으로 저장하지 못했어요.'); }
    }
  }

  $('#saveBtn').addEventListener('click', function () { startExport(); });
  $('#stillBtn').addEventListener('click', function () { exportStill(); });

  /* ── 토스트 ── */
  var toastTimer = 0;
  function toast(msg) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.add('hidden'); }, 3600);
  }

  /* ── 프레임 PNG 탭 ── */
  function buildFrameGrid(ratio) {
    var grid = $('#frameGrid');
    var r = String(ratio);
    grid.innerHTML = '';
    FRAME_ORDER.forEach(function (key, i) {
      if (key === 'none') return;
      var f = FRAMES[key];
      var idx = i < 10 ? '0' + i : '' + i;
      var card = document.createElement('div');
      card.className = 'frame-card';
      card.innerHTML =
        '<div class="shot"><img loading="lazy" alt="' + f.name + ' 프레임" src="' + f.src[r] + '"></div>' +
        '<div class="meta"><div class="nm">' + f.name + '<small>' + f.sub + ' · ' + (r === '9' ? '1080×1920' : '1920×1080') + '</small></div>' +
        '<a class="dl" href="' + f.src[r] + '" download="' + f.src[r].split('/').pop() + '" aria-label="' + f.name + ' PNG 내려받기">↓</a></div>';
      grid.appendChild(card);
    });
  }
  Array.prototype.forEach.call($('#frameRatioSeg').children, function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call($('#frameRatioSeg').children, function (c) { c.classList.toggle('on', c === b); });
      buildFrameGrid(b.getAttribute('data-ratio'));
    });
  });

  /* ── 탭 전환 ── */
  Array.prototype.forEach.call(document.querySelectorAll('.tabbar button'), function (b) {
    b.addEventListener('click', function () {
      var tab = b.getAttribute('data-tab');
      Array.prototype.forEach.call(document.querySelectorAll('.tabbar button'), function (c) {
        c.classList.toggle('on', c === b);
        c.setAttribute('aria-pressed', c === b ? 'true' : 'false');
      });
      ['edit', 'frames', 'tips'].forEach(function (t) {
        $('#panel-' + t).classList.toggle('hidden', t !== tab);
      });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (tab === 'edit') render();
    });
  });

  /* ── 시작 ── */
  videoEl.muted = false;
  videoEl.volume = 1;
  buildFrameChips();
  buildGradeChips();
  $('#frameSub').textContent = FRAMES[state.frame].name;
  $('#gradeSub').textContent = GRADES[state.grade].name;
  Array.prototype.forEach.call($('#ratioSeg').children, function (b) {
    b.classList.toggle('on', Number(b.getAttribute('data-ratio')) === state.ratio);
  });
  setCanvas(state.ratio);
  buildFrameGrid(String(state.ratio));
  enableMediaUi(false);
  updateTimecode();
  saveNoteDefault();

  // 사용하지 않는 프레임 이미지 미리 데우기 (첫 선택이 빨라지도록)
  window.setTimeout(function () {
    Object.keys(FRAMES).forEach(function (k) {
      if (k !== 'none' && k !== state.frame) frameImg(k, state.ratio);
    });
  }, 1200);

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { });
    });
  }
})();
