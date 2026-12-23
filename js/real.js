// real.js : シャルとチャチャのドット絵（横向き）
(function () {
  'use strict';
  var TD = window.TD;
  var S = (TD.S = TD.S || {});
  var PI = Math.PI;
  function ell(x, cx, cy, rx, ry, col, rot) {
    x.fillStyle = col;
    x.beginPath();
    x.ellipse(cx, cy, Math.max(rx, 0.1), Math.max(ry, 0.1), rot || 0, 0, PI * 2);
    x.fill();
  }
  function rect(x, a, b, w, h, col) { x.fillStyle = col; x.fillRect(a, b, w, h); }
  function poly(x, pts, col) {
    x.fillStyle = col; x.beginPath(); x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath(); x.fill();
  }
  TD.ell = ell; TD.rect = rect; TD.poly = poly;

  // ---------------- シャル（マルチーズ・白） ----------------
  var SHAR_PAL = ['#ffffff', '#ece6ee', '#d9d0dc', '#f4ebdc', '#1b1418', '#ff86b4', '#ffc2d6', '#e0507e'];
  // pose: {legs:[bx1,bx2,fx1,fx2] 足のずれ, bob, ear, tail, kind}
  function drawShar(x, p) {
    var bob = p.bob || 0, ear = p.ear || 0;
    var by = 20 + bob;
    // しっぽ（ふさふさ）
    ell(x, 7, by - 8 + (p.tail || 0), 5, 3.5, '#ece6ee', -0.6);
    ell(x, 6, by - 10 + (p.tail || 0), 3, 2.5, '#ffffff', -0.6);
    // 足
    var L = p.legs || [0, 0, 0, 0];
    var lift = p.lift || [0, 0, 0, 0];
    var lx = [11, 14, 23, 26];
    for (var i = 0; i < 4; i++) {
      var col = (i === 0 || i === 2) ? '#d9d0dc' : '#ffffff';
      rect(x, lx[i] + L[i], by + 2 - lift[i], 3, 8 - (p.kind === 'sit' && i < 2 ? 3 : 0), col);
    }
    // 胴体
    ell(x, 18, by, 11, 7, '#ffffff');
    ell(x, 18, by + 4, 11, 3.5, '#ece6ee');
    ell(x, 17, by - 2, 8, 4, '#ffffff');
    // 頭
    var hx = 28, hy = 12 + bob;
    if (p.kind === 'sit') { hy -= 2; }
    ell(x, hx, hy, 8, 7.5, '#ffffff');
    ell(x, hx + 5, hy + 2.5, 4, 3, '#ffffff'); // 鼻先
    // 長い耳
    ell(x, hx - 4, hy + 4, 3.6, 7.5, '#f4ebdc', 0.15 + ear);
    ell(x, hx - 4.5, hy + 3, 2.4, 6, '#ffffff', 0.15 + ear);
    // 目・鼻
    rect(x, hx + 1, hy - 2, 2, 3, '#1b1418');
    rect(x, hx + 1, hy - 2, 1, 1, '#ffffff');
    rect(x, hx + 7, hy + 1, 2, 2, '#1b1418');
    if (p.happy) { rect(x, hx + 4, hy + 4, 2, 1, '#e0507e'); }
    rect(x, hx, hy + 2, 2, 1, '#ffc2d6');
    // ピンクのリボン
    poly(x, [hx - 4, hy - 9, hx - 1, hy - 7, hx - 4, hy - 5], '#ff86b4');
    poly(x, [hx + 2, hy - 10, hx - 1, hy - 7, hx + 2, hy - 4], '#ff86b4');
    rect(x, hx - 2, hy - 8, 2, 2, '#e0507e');
  }

  function dogFrames(drawFn, w, h, pal, outline) {
    var out = { run: [], jump: null, fall: null, sit: [], happy: null, w: w, h: h };
    var N = 6;
    for (var f = 0; f < N; f++) {
      var a = (f / N) * PI * 2;
      var s = Math.sin(a), c = Math.cos(a);
      out.run.push(TD.pix(w, h, function (x) {
        drawFn(x, {
          legs: [Math.round(-s * 2.5), Math.round(s * 2.5), Math.round(s * 2.5), Math.round(-s * 2.5)],
          lift: [Math.max(0, Math.round(c * 2)), Math.max(0, Math.round(-c * 2)), Math.max(0, Math.round(-c * 2)), Math.max(0, Math.round(c * 2))],
          bob: Math.round(-Math.abs(s) * 1.2),
          ear: s * 0.35, tail: Math.round(c)
        });
      }, { palette: pal, outline: outline }));
    }
    out.jump = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [-3, -2, 3, 4], lift: [1, 2, 3, 2], bob: -1, ear: -0.5, tail: -1 });
    }, { palette: pal, outline: outline });
    out.fall = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [-2, -1, 2, 3], lift: [0, 1, 0, 1], bob: 0, ear: 0.45, tail: 1 });
    }, { palette: pal, outline: outline });
    for (var k = 0; k < 2; k++) {
      out.sit.push(TD.pix(w, h, function (x) {
        drawFn(x, { kind: 'sit', legs: [1, 2, 0, 0], lift: [0, 0, 0, 0], bob: 0, ear: 0, tail: k ? -2 : 1, happy: true });
      }, { palette: pal, outline: outline }));
    }
    out.happy = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [-1, 1, 1, -1], lift: [0, 0, 0, 0], bob: -1, ear: -0.3, tail: -2, happy: true });
    }, { palette: pal, outline: outline });
    out.hurt = TD.pix(w, h, function (x) {
      drawFn(x, { legs: [2, 3, -2, -1], lift: [0, 0, 0, 0], bob: 1, ear: 0.6, tail: 2 });
    }, { palette: pal, outline: outline });
    return out;
  }

  // ---------------- チャチャ（タイニープードル・赤茶） ----------------
  var CHA_PAL = ['#b8622f', '#d4854f', '#e9a56e', '#8a4019', '#5e2a10', '#1b1418', '#ffffff', '#2bb3a8', '#1f7f78', '#ffc2d6'];
  function drawChacha(x, p) {
    var bob = p.bob || 0;
    var by = 17 + bob;
    // しっぽ（ぽんぽん）
    ell(x, 5, by - 7 + (p.tail || 0), 3, 3, '#b8622f');
    ell(x, 4.5, by - 8 + (p.tail || 0), 1.6, 1.6, '#d4854f');
    var L = p.legs || [0, 0, 0, 0];
    var lift = p.lift || [0, 0, 0, 0];
    var lx = [9, 12, 19, 22];
    for (var i = 0; i < 4; i++) {
      var col = (i === 0 || i === 2) ? '#8a4019' : '#b8622f';
      var hh = 7 - (p.kind === 'sit' && i < 2 ? 3 : 0);
      rect(x, lx[i] + L[i], by + 2 - lift[i], 3, hh, col);
      ell(x, lx[i] + L[i] + 1.5, by + 2 - lift[i] + hh - 1, 2, 1.6, col);
    }
    // 胴体（もこもこ）
    ell(x, 15, by, 9, 6, '#b8622f');
    ell(x, 10, by - 1, 4.5, 4.5, '#b8622f');
    ell(x, 20, by - 1, 5, 5, '#b8622f');
    ell(x, 14, by - 3, 4, 2.5, '#d4854f');
    // くるくるの毛の影
    var dots = [[9, by + 2], [13, by + 3], [17, by + 2], [11, by - 3], [19, by + 3], [16, by - 1]];
    for (var d = 0; d < dots.length; d++) rect(x, dots[d][0], dots[d][1], 1, 1, '#8a4019');
    // 頭
    var hx = 24, hy = 10 + bob;
    if (p.kind === 'sit') hy -= 2;
    ell(x, hx, hy, 6.5, 6, '#b8622f');
    ell(x, hx - 2, hy - 6, 3, 2.6, '#b8622f');
    ell(x, hx + 2, hy - 6.5, 3, 2.6, '#d4854f');
    ell(x, hx + 4.5, hy - 4.5, 2.2, 2, '#b8622f');
    ell(x, hx + 5, hy + 2, 3.2, 2.6, '#d4854f'); // マズル
    // 耳（もこもこ）
    ell(x, hx - 4, hy + 2, 2.8, 3, '#8a4019');
    ell(x, hx - 4, hy + 5.5, 2.6, 2.6, '#8a4019');
    // 目・鼻
    rect(x, hx + 1, hy - 1, 2, 2, '#1b1418');
    rect(x, hx + 1, hy - 1, 1, 1, '#ffffff');
    rect(x, hx + 7, hy + 1, 2, 2, '#1b1418');
    if (p.happy) rect(x, hx + 4, hy + 4, 2, 1, '#5e2a10');
    rect(x, hx + 1, hy + 2, 1, 1, '#ffc2d6');
    // 青緑の蝶ネクタイ
    poly(x, [hx - 3, hy + 6, hx, hy + 8, hx - 3, hy + 10], '#2bb3a8');
    poly(x, [hx + 3, hy + 6, hx, hy + 8, hx + 3, hy + 10], '#2bb3a8');
    rect(x, hx - 1, hy + 7, 2, 2, '#1f7f78');
  }

  S.buildReal = function () {
    S.shar = dogFrames(drawShar, 38, 30, SHAR_PAL, '#6d5a66');
    S.chacha = dogFrames(drawChacha, 32, 26, CHA_PAL, '#3d1a08');
    // チャチャは右向き（そのまま）、シャルは左向き（反転）
    S.sharL = {}; ['sit', 'run'].forEach(function (k) { S.sharL[k] = S.shar[k].map(TD.flip); });
    ['jump', 'happy', 'hurt'].forEach(function (k) { S.sharL[k] = TD.flip(S.shar[k]); });
  };
})();
