// horse.js : 芦毛のお馬さん（オリジナル。白っぽい芦毛にピンクの鞍）・細かいドット絵
(function () {
  'use strict';
  var TD = window.TD, S = (TD.S = TD.S || {});
  var ell = TD.ell, rect = TD.rect, poly = TD.poly, PI = Math.PI;

  // 色
  var C = {
    base: '#dfe2e8', hi: '#f3f4f7', mid: '#c4c8d1', dap: '#b0b5c0', sh: '#9ca1ad', dk: '#80858f',
    leg: '#a9aeb9', leg2: '#8a8f9a', legF: '#7a7f8a', legF2: '#676b75', hoof: '#4a4450', hoof2: '#2e2a33',
    mane: '#fbfbfd', mane2: '#d7dbe3', mane3: '#b9bec9',
    muz: '#8f8a96', muz2: '#6c6672', nos: '#3a3440', eye: '#1e1a22', eyeh: '#ffffff', lash: '#3a3440',
    pad: '#ff86b4', pad2: '#e0507e', padw: '#ffe4ef', sad: '#7a4630', sad2: '#5a3020', sad3: '#a0603e',
    brid: '#e0507e', brid2: '#ff9fc8', gold: '#f2c14e', blush: '#ffb0c8'
  };
  var PAL = Object.keys(C).map(function (k) { return C[k]; });
  S.HORSE_PAL = PAL;
  var HW = 140, HH = 112;
  S.HORSE_W = HW; S.HORSE_H = HH;
  // 鞍の上（お尻をのせる点）とハミ（手綱の先）の位置。フレームごとに bob 分ずれる
  S.HORSE_SEAT = { x: 66, y: 36 };

  function seg(x, x0, y0, a, len, w, col) {
    var x1 = x0 + Math.sin(a) * len, y1 = y0 + Math.cos(a) * len;
    x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round';
    x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke();
    return [x1, y1];
  }
  // 前足：肩 (x0,y0) から。a = ふりの角度（+ で前）、b = ひざの曲げ
  function foreLeg(x, x0, y0, a, b, far) {
    var c1 = far ? C.legF : C.leg, c2 = far ? C.legF2 : C.leg2;
    var p = seg(x, x0, y0, a, 19, 8, c1);
    ell(x, p[0], p[1], 3.4, 3.2, c1); // ひざ
    var a2 = a - b * 1.7;
    var q = seg(x, p[0], p[1], a2, 15, 5, c2);
    var a3 = a2 + 0.55 - b * 0.3;
    var r = seg(x, q[0], q[1], a3, 5, 4.4, c2);
    hoof(x, r[0], r[1], a2 + 0.2, far);
  }
  // 後ろ足：もも (x0,y0) から
  function hindLeg(x, x0, y0, a, b, far) {
    var c0 = far ? C.legF : C.mid, c1 = far ? C.legF : C.leg, c2 = far ? C.legF2 : C.leg2;
    var p = seg(x, x0, y0, a - 0.42, 21, 9, c0);
    ell(x, p[0], p[1], 3.2, 3.2, c1); // ひざ（飛節）
    var a2 = a + 0.12 - b * 1.1;
    var q = seg(x, p[0], p[1], a2, 18, 5, c2);
    var a3 = a2 + 0.55 - b * 0.2;
    var r = seg(x, q[0], q[1], a3, 5, 4.4, c2);
    hoof(x, r[0], r[1], a2 + 0.2, far);
  }
  function hoof(x, hx, hy, a, far) {
    x.save(); x.translate(hx, hy); x.rotate(-a * 0.6);
    poly(x, [-3, -1, 3, -1, 4.2, 3.6, -3.4, 3.6], far ? C.hoof2 : C.hoof);
    rect(x, -3, -1.6, 6, 1.4, far ? C.legF : C.mane2); // 白い毛（バンデージふう）
    x.restore();
  }

  // o: {lf, rf, lh, rh: [角度, 曲げ], bob, head: 0..1 (1 = 頭を下げる), tail, blink, hap, nuzzle}
  function drawHorse(x, o) {
    var bob = o.bob || 0, hd = o.head || 0, tl = o.tail || 0;
    x.save(); x.translate(0, bob);
    // ---- しっぽ（うしろ）----
    var tx0 = 20, ty0 = 34;
    for (var k = 0; k <= 14; k++) {
      var t = k / 14, sw = Math.sin(t * 2.4 + tl) * 3 * t + tl * t * 3;
      ell(x, tx0 - 6 - t * 8 + sw, ty0 + 4 + t * 40, 4.6 - t * 1.4, 4.2, t > 0.75 ? C.mane2 : C.mane);
    }
    for (var q2 = 2; q2 < 13; q2 += 3) rect(x, Math.round(tx0 - 7 - q2 * 0.6 + Math.sin(q2 * 0.2 + tl) * 2), ty0 + 6 + q2 * 3, 1, 4, C.mane3);
    // ---- 向こう側の足 ----
    foreLeg(x, 87, 56, o.rf[0], o.rf[1], true);
    hindLeg(x, 35, 52, o.rh[0], o.rh[1], true);
    // ---- 胴 ----
    ell(x, 30, 45, 18, 17, C.base);      // お尻
    ell(x, 58, 47, 32, 15.5, C.base);    // おなか
    ell(x, 88, 46, 15, 16, C.base);      // 胸
    // 首
    var nx = hd * 10, ny = hd * 30; // 頭を下げるぶん
    poly(x, [74, 38, 100, 58, 111 + nx * 0.6, 30 + ny * 0.7, 108 + nx * 0.4, 12 + ny * 0.8, 96, 13 + ny * 0.35, 84, 26 + ny * 0.15], C.base);
    ell(x, 98 + nx * 0.3, 30 + ny * 0.4, 8, 12, C.base, -0.5);
    // 影（おなか・胸の下）
    x.save();
    x.beginPath(); x.ellipse(30, 45, 18, 17, 0, 0, PI * 2); x.ellipse(58, 47, 32, 15.5, 0, 0, PI * 2); x.ellipse(88, 46, 15, 16, 0, 0, PI * 2); x.clip();
    ell(x, 58, 64, 40, 7, C.mid);
    ell(x, 24, 55, 10, 12, C.mid);
    ell(x, 92, 60, 10, 6, C.mid);
    // 芦毛のまだら（輪っか）
    var R = TD.rng(7);
    var spots = [];
    for (var d = 0; d < 80 && spots.length < 16; d++) {
      var dx = 14 + R() * 86, dy = 36 + R() * 22, rr = 2.4 + R() * 1.6;
      if (spots.some(function (p) { return Math.abs(p[0] - dx) < 8 && Math.abs(p[1] - dy) < 7; })) continue;
      spots.push([dx, dy]);
      ell(x, dx, dy, rr, rr * 0.85, C.dap);
      ell(x, dx + 0.2, dy - 0.2, rr - 1.1, rr * 0.85 - 1.1, C.mid);
    }
    // つや
    ell(x, 40, 35, 14, 3, C.hi);
    ell(x, 86, 36, 7, 3, C.hi);
    x.restore();
    // ---- 頭 ----
    var hx = 112 + nx, hy = 15 + ny;
    x.save(); x.translate(hx, hy); x.rotate(0.95 + hd * 0.45);
    // 頭の形（横向き、+x が鼻先）
    ell(x, 2, 0, 11, 8.6, C.base);
    poly(x, [2, -7.5, 22, -5, 24.5, 4, 4, 8.5], C.base);
    ell(x, 22.5, -0.2, 5.2, 5.4, C.muz);   // 鼻先（芦毛は鼻先が濃い）
    ell(x, 25, -1.8, 1.4, 1.8, C.nos);     // 鼻の穴
    rect(x, 20, 3.4, 6, 1, C.muz2);        // 口
    ell(x, 0, 2.4, 6, 4.6, C.hi);          // ほお
    // 頭絡（ピンク）
    rect(x, 16.5, -6, 1.8, 12, C.brid);
    rect(x, -6, -5.4, 23, 1.6, C.brid);
    ell(x, 17.4, 5, 1.6, 1.6, C.gold);      // ハミ
    x.restore();
    // 目（回転させずに置く・まつげつき）
    var ex = hx + 1.5 - hd * 2, ey = hy + 3.5 + hd * 2;
    if (o.blink) { rect(x, ex - 2, ey + 1, 4, 1, C.lash); }
    else if (o.hap) { rect(x, ex - 2, ey + 1, 1, 1, C.lash); rect(x, ex - 1, ey, 2, 1, C.lash); rect(x, ex + 1, ey + 1, 1, 1, C.lash); }
    else {
      ell(x, ex, ey + 0.5, 2.2, 2.4, C.eye);
      rect(x, ex - 1, ey - 1, 1, 1, C.eyeh);
      rect(x, ex - 2.5, ey - 2, 2, 1, C.lash);
    }
    if (o.hap || o.nuzzle) rect(x, ex + 2, ey + 4, 3, 1, C.blush);
    // 耳
    var ax = hx - 8 + hd * 3, ay = hy - 9 + hd * 6;
    poly(x, [ax, ay + 4, ax + 1.5, ay - 6, ax + 5, ay + 3], C.base);
    poly(x, [ax + 1.2, ay + 2, ax + 1.8, ay - 3, ax + 3.6, ay + 2], C.mid);
    poly(x, [ax + 4, ay + 4, ax + 6, ay - 5, ax + 8, ay + 4], C.mid);
    // ---- たてがみ（首の上を白く流れる）----
    for (var m = 0; m <= 12; m++) {
      var u = m / 12;
      var mx = 100 + nx * 0.4 - u * 22, my = 9 + ny * 0.85 + u * 26 - u * ny * 0.6;
      ell(x, mx - 2 + Math.sin(u * 5 + tl) * 1.2, my + 2, 3.6, 4.2, m % 3 === 0 ? C.mane2 : C.mane);
    }
    // 前髪
    ell(x, hx - 4 + hd * 4, hy - 3 + hd * 5, 3, 3.6, C.mane);
    ell(x, hx - 1 + hd * 4, hy - 1 + hd * 5, 2.4, 3.2, C.mane2);
    // ---- 鞍 ----
    rect(x, 64, 46, 2, 15, C.sad2);                                       // 腹帯
    poly(x, [52, 35, 80, 34, 82, 47, 77, 50, 55, 50, 50, 45], C.pad);   // ゼッケン
    rect(x, 52, 47.5, 29, 1.6, C.padw);
    poly(x, [54, 33, 78, 31, 80, 38, 56, 40], C.sad);                     // 鞍
    poly(x, [52, 30, 58, 32, 56, 38, 51, 36], C.sad2);                    // うしろのへり
    poly(x, [76, 29, 81, 30, 80, 36, 76, 35], C.sad2);                    // まえのへり
    rect(x, 57, 33, 18, 1, C.sad3);
    ell(x, 73, 43, 2, 2, C.gold);                                     // かざり
    // ---- こちら側の足 ----
    foreLeg(x, 92, 57, o.lf[0], o.lf[1], false);
    hindLeg(x, 30, 53, o.lh[0], o.lh[1], false);
    x.restore();
  }
  S.drawHorse = drawHorse;

  // 歩様ごとの足の位相（0..1）。stance（地面について後ろへ）→ swing（上げて前へ）
  var GAITS = {
    stand: { off: [0, 0, 0, 0], A: 0, B: 0, bob: 0, n: 1 },
    walk: { off: [0.25, 0.75, 0.0, 0.5], A: 0.3, B: 0.5, bob: 1, n: 12 },
    trot: { off: [0.0, 0.5, 0.5, 0.0], A: 0.42, B: 0.75, bob: 2, n: 12 },
    canter: { off: [0.62, 0.3, 0.3, 0.0], A: 0.5, B: 0.9, bob: 3, n: 12 }
  };
  S.GAITS = GAITS;
  function legAt(ph, A, B) {
    var s = ((ph % 1) + 1) % 1, st = 0.6;
    if (A === 0) return [0.04, 0];
    if (s < st) return [A - 2 * A * (s / st), 0];
    var u = (s - st) / (1 - st);
    return [-A + 2 * A * (0.5 - 0.5 * Math.cos(PI * u)), Math.sin(PI * u) * B];
  }
  function pose(gait, ph) {
    var g = GAITS[gait];
    var o = {
      lf: legAt(ph + g.off[0], g.A, g.B), rf: legAt(ph + g.off[1], g.A, g.B),
      lh: legAt(ph + g.off[2], g.A, g.B), rh: legAt(ph + g.off[3], g.A, g.B),
      bob: 0, tail: Math.sin(ph * PI * 2) * 0.6
    };
    if (gait === 'walk') o.bob = Math.round(Math.sin(ph * PI * 4) * 0.6);
    if (gait === 'trot') o.bob = Math.round(-Math.abs(Math.sin(ph * PI * 2)) * 2 + 1);
    if (gait === 'canter') o.bob = Math.round(Math.sin(ph * PI * 2) * 2);
    return o;
  }
  S.horsePose = pose;

  var OPT = { palette: PAL, outline: '#3c3a46', threshold: 100 };
  function mk(o) { return TD.pix(HW, HH, function (x) { drawHorse(x, o); }, OPT); }
  S.buildHorse = function () {
    var H = { walk: [], trot: [], canter: [] };
    ['walk', 'trot', 'canter'].forEach(function (g) {
      for (var i = 0; i < 12; i++) {
        var o = pose(g, i / 12);
        H[g].push({ img: mk(o), bob: o.bob });
      }
    });
    var stand = { lf: [0.05, 0], rf: [-0.04, 0], lh: [0.04, 0], rh: [-0.05, 0], bob: 0, tail: 0 };
    H.stand = mk(stand);
    H.blink = mk(Object.assign({}, stand, { blink: true }));
    H.happy = mk(Object.assign({}, stand, { hap: true, tail: 0.8 }));
    H.eat = [mk(Object.assign({}, stand, { head: 1 })), mk(Object.assign({}, stand, { head: 0.9, tail: 0.6 }))];
    H.nuzzle = mk(Object.assign({}, stand, { head: 0.75, hap: true, nuzzle: true, tail: 0.9 }));
    // ジャンプ（前足をたたむ → 後ろ足をたたむ）
    H.jump = [
      mk({ lf: [0.5, 1.0], rf: [0.4, 1.1], lh: [-0.35, 0.1], rh: [-0.3, 0.1], bob: 0, tail: -0.6 }),
      mk({ lf: [0.55, 1.1], rf: [0.5, 1.15], lh: [-0.1, 0.8], rh: [0.0, 0.9], bob: 0, tail: -1 }),
      mk({ lf: [0.25, 0.2], rf: [0.15, 0.3], lh: [-0.4, 0.6], rh: [-0.3, 0.7], bob: 0, tail: 0.6 })
    ];
    S.horse = H;
  };
})();
