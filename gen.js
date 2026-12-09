/* Shared helpers: payload encoding, the image invite, and the video invite. */
(function () {
  var AR = '٠١٢٣٤٥٦٧٨٩';
  function ar(v) { return String(v == null ? '' : v).replace(/[0-9]/g, function (d) { return AR[+d]; }); }

  function b64url(str) {
    return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function unb64url(s) {
    var t = s.replace(/-/g, '+').replace(/_/g, '/');
    while (t.length % 4) t += '=';
    return decodeURIComponent(escape(atob(t)));
  }
  function encode(data) { return b64url(JSON.stringify(data)); }
  function decode(str) { try { return JSON.parse(unb64url(str)); } catch (e) { return null; } }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso + 'T12:00:00');
    if (isNaN(d)) return iso;
    var days = ['الأحد', 'الاتنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    var months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
    return days[d.getDay()] + ' ' + ar(d.getDate()) + ' ' + months[d.getMonth()] + ' ' + ar(d.getFullYear());
  }
  function fmtTime(t) {
    if (!t) return '';
    var p = t.split(':'), h = +p[0], m = p[1] || '00';
    var suf = h >= 12 ? 'مساءً' : 'صباحاً';
    var h12 = h % 12 || 12;
    return ar(h12) + ':' + ar(m) + ' ' + suf;
  }

  /* ---------- image invite ---------- */
  function drawCard(canvas, data) {
    var W = 1080, H = 1350;
    canvas.width = W; canvas.height = H;
    var g = canvas.getContext('2d');
    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#171310'); bg.addColorStop(.55, '#211A14'); bg.addColorStop(1, '#120F0C');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);

    var glow = g.createRadialGradient(W / 2, H * .34, 40, W / 2, H * .34, W * .85);
    glow.addColorStop(0, 'rgba(198,166,103,.20)'); glow.addColorStop(1, 'rgba(198,166,103,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);

    g.strokeStyle = 'rgba(198,166,103,.55)'; g.lineWidth = 3;
    g.strokeRect(46, 46, W - 92, H - 92);
    g.strokeStyle = 'rgba(198,166,103,.22)'; g.lineWidth = 1;
    g.strokeRect(66, 66, W - 132, H - 132);

    g.textAlign = 'center'; g.direction = 'rtl';
    g.fillStyle = '#C6A667';
    g.font = '400 34px Amiri, serif';
    g.fillText('بسم الله ما شاء الله', W / 2, 220);

    g.fillStyle = '#F7F1E6';
    g.font = '700 118px "Aref Ruqaa", serif';
    g.fillText(data.groom || '', W / 2, 470);
    g.fillStyle = '#C6A667';
    g.font = '400 62px Amiri, serif';
    g.fillText('و', W / 2, 560);
    g.fillStyle = '#F7F1E6';
    g.font = '700 118px "Aref Ruqaa", serif';
    g.fillText(data.bride || '', W / 2, 700);

    g.fillStyle = 'rgba(247,241,230,.75)';
    g.font = '300 36px Tajawal, sans-serif';
    g.fillText('يتشرفان بدعوتكم لحضور حفل زفافهما', W / 2, 790);

    g.fillStyle = 'rgba(198,166,103,.7)';
    g.fillRect(W / 2 - 90, 840, 180, 2);

    g.fillStyle = '#F7F1E6';
    g.font = '500 44px Tajawal, sans-serif';
    g.fillText(fmtDate(data.date), W / 2, 930);
    g.fillStyle = '#C6A667';
    g.font = '400 38px Tajawal, sans-serif';
    g.fillText(fmtTime(data.time), W / 2, 995);

    g.fillStyle = 'rgba(247,241,230,.85)';
    g.font = '400 40px Tajawal, sans-serif';
    wrapText(g, data.venue || '', W / 2, 1085, W - 220, 56);

    if (data.link) {
      g.fillStyle = 'rgba(247,241,230,.45)';
      g.font = '300 26px Tajawal, sans-serif';
      g.fillText('تفاصيل أكتر و تأكيد الحضور على اللينك', W / 2, 1230);
    }
    return canvas;
  }
  function wrapText(g, text, x, y, maxW, lh) {
    var words = String(text).split(/\s+/), line = '', lines = [];
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + ' ' + words[i] : words[i];
      if (g.measureText(test).width > maxW && line) { lines.push(line); line = words[i]; }
      else line = test;
    }
    if (line) lines.push(line);
    lines.slice(0, 3).forEach(function (l, i) { g.fillText(l, x, y + i * lh); });
  }

  function downloadCard(data, filename) {
    var canvas = document.createElement('canvas');
    drawCard(canvas, data);
    canvas.toBlob(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url; a.download = filename || 'invitation.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, 'image/png');
  }

  /* ---------- video invite ---------- */
  function recordVideo(data, seconds, onDone, onError) {
    var canvas = document.createElement('canvas');
    canvas.width = 1080; canvas.height = 1920;
    var g = canvas.getContext('2d');
    var mime = ['video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].filter(function (m) {
      return window.MediaRecorder && MediaRecorder.isTypeSupported(m);
    })[0];
    if (!mime || !canvas.captureStream) { onError('المتصفح ده مش بيدعم تسجيل الفيديو.'); return; }

    var stream = canvas.captureStream(30);
    var rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2500000 });
    var chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      var blob = new Blob(chunks, { type: mime.split(';')[0] });
      onDone(blob, mime.indexOf('mp4') > -1 ? 'invitation.mp4' : 'invitation.webm');
    };
    var total = (seconds || 15) * 1000, start = performance.now();
    rec.start(200);
    function frame(now) {
      var t = Math.min(1, (now - start) / total);
      paintVideoFrame(g, data, t);
      if (t < 1) requestAnimationFrame(frame); else setTimeout(function () { rec.stop(); }, 250);
    }
    requestAnimationFrame(frame);
  }
  function paintVideoFrame(g, data, t) {
    var W = 1080, H = 1920;
    var bg = g.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#171310'); bg.addColorStop(1, '#0F0C0A');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    var glow = g.createRadialGradient(W / 2, H * .4, 30, W / 2, H * .4, W * (0.5 + 0.35 * t));
    glow.addColorStop(0, 'rgba(198,166,103,' + (0.10 + 0.18 * t) + ')');
    glow.addColorStop(1, 'rgba(198,166,103,0)');
    g.fillStyle = glow; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(198,166,103,.4)'; g.lineWidth = 3;
    g.strokeRect(50, 50, W - 100, H - 100);
    g.textAlign = 'center'; g.direction = 'rtl';

    var a1 = Math.min(1, Math.max(0, (t - 0.05) / 0.18));
    var a2 = Math.min(1, Math.max(0, (t - 0.35) / 0.2));
    var a3 = Math.min(1, Math.max(0, (t - 0.62) / 0.2));

    g.globalAlpha = a1; g.fillStyle = '#C6A667'; g.font = '400 40px Amiri, serif';
    g.fillText('بسم الله ما شاء الله', W / 2, 420);
    g.globalAlpha = 1;

    g.globalAlpha = a1; g.fillStyle = '#F7F1E6'; g.font = '700 150px "Aref Ruqaa", serif';
    g.fillText(data.groom || '', W / 2, 700); g.globalAlpha = 1;

    g.globalAlpha = a2; g.fillStyle = '#C6A667'; g.font = '400 80px Amiri, serif';
    g.fillText('و', W / 2, 830); g.globalAlpha = 1;

    g.globalAlpha = a2; g.fillStyle = '#F7F1E6'; g.font = '700 150px "Aref Ruqaa", serif';
    g.fillText(data.bride || '', W / 2, 1020); g.globalAlpha = 1;

    g.globalAlpha = a3; g.fillStyle = 'rgba(247,241,230,.8)'; g.font = '300 44px Tajawal, sans-serif';
    g.fillText('يتشرفان بدعوتكم', W / 2, 1160);
    g.fillStyle = '#F7F1E6'; g.font = '500 52px Tajawal, sans-serif';
    g.fillText(fmtDate(data.date), W / 2, 1250);
    g.fillStyle = '#C6A667'; g.font = '400 44px Tajawal, sans-serif';
    g.fillText(fmtTime(data.time), W / 2, 1320);
    g.fillStyle = 'rgba(247,241,230,.75)'; g.font = '400 40px Tajawal, sans-serif';
    g.fillText((data.venue || '').slice(0, 40), W / 2, 1400);
    g.globalAlpha = 1;
  }

  window.GEN = {
    ar: ar, encode: encode, decode: decode, fmtDate: fmtDate, fmtTime: fmtTime,
    drawCard: drawCard, downloadCard: downloadCard, recordVideo: recordVideo
  };
})();

/* --- platform helpers: send to the Apps Script store and confirm it landed --- */
GEN.post = function (payload) {
  try {
    if (!window.PLATFORM || !PLATFORM.API) return false;
    fetch(PLATFORM.API, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(payload) }).catch(function () {});
    return true;
  } catch (e) { return false; }
};

GEN.confirm = function (id, kind, id2) {
  return new Promise(function (resolve) {
    if (!window.PLATFORM || !PLATFORM.API) { resolve(false); return; }
    var cb = 'da3wacb' + Math.random().toString(36).slice(2);
    var s = document.createElement('script');
    var done = false;
    var t = setTimeout(function () { finish(false); }, 12000);
    function finish(v) {
      if (done) return; done = true;
      clearTimeout(t);
      try { delete window[cb]; } catch (e) { window[cb] = undefined; }
      if (s.parentNode) s.parentNode.removeChild(s);
      resolve(v);
    }
    window[cb] = function (d) { finish(!!(d && d.found)); };
    s.onerror = function () { finish(false); };
    var url = PLATFORM.API + '?check=' + encodeURIComponent(id) + '&kind=' + encodeURIComponent(kind) +
      (id2 ? '&check2=' + encodeURIComponent(id2) : '') + '&callback=' + cb;
    s.src = url;
    document.body.appendChild(s);
  });
};

/* retry the confirmation a few times, then give up */
GEN.confirmRetry = function (id, kind, id2, tries) {
  var n = tries || 4;
  function attempt(i) {
    return GEN.confirm(id, kind, id2).then(function (ok) {
      if (ok) return true;
      if (i + 1 >= n) return false;
      return new Promise(function (r) { setTimeout(r, 1400); }).then(function () { return attempt(i + 1); });
    });
  }
  return attempt(0);
};
