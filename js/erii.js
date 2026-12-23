// erii.js : お馬さんに乗るえりいちゃん（私服・ワインレッドのロング・細かいドット絵）
//   上半身（傾く）と、足・スカート（鞍の上で動かない）を別の絵にする
(function () {
  'use strict';
  var TD = window.TD, S = TD.S;
  var ell = TD.ell, rect = TD.rect, poly = TD.poly, PI = Math.PI;
  var SKIN = '#fde3d6', SKIN2 = '#f3c6b4', SKIN3 = '#e2a592';
  var HAIR = '#5c1f2c', HAIR2 = '#7a2a3a', HAIR3 = '#9c3c4c', HAIR0 = '#3e1320';
  var TOP = '#25202a', TOP2 = '#3a3440', TOP3 = '#4c4654';
  var FUR = '#fbf1dc', FUR2 = '#eadcbc', FUR3 = '#d6c49e';
  var SKIRT = '#ffffff', SKIRT2 = '#ece8f0', SKIRT3 = '#d8d2e0';
  var GOLD = '#f2c14e', SHOE = '#2a2230', SHOE2 = '#4a4054', SOCK = '#ffffff';
  var EYE = '#3a1e26', EYE2 = '#6a2e3a', EYE3 = '#b0605a', LIP = '#d8485e', LIP2 = '#ff8a9a', BLUSH = '#ffa6b8';
  var SWEAT = '#7ac8ff';
  var PAL = [SKIN, SKIN2, SKIN3, HAIR, HAIR2, HAIR3, HAIR0, TOP, TOP2, TOP3, FUR, FUR2, FUR3, SKIRT, SKIRT2, SKIRT3,
    GOLD, SHOE, SHOE2, SOCK, EYE, EYE2, EYE3, LIP, LIP2, BLUSH, SWEAT, '#ffffff', '#e8f6ff'];
  var OPT = { palette: PAL, outline: '#2a1418', threshold: 100 };

  // 上半身の絵の大きさと、腰（回転の中心）の位置
  var UW = 54, UH = 60;
  S.UPPER = { w: UW, h: UH, px: 22, py: 55 };

  function clip(x, pts, fn) {
    x.save(); x.beginPath(); x.moveTo(pts[0], pts[1]);
    for (var i = 2; i < pts.length; i += 2) x.lineTo(pts[i], pts[i + 1]);
    x.closePath(); x.clip(); fn(); x.restore();
  }
  function line(x, a, b, c, d, w, col) {
    x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round';
    x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke();
  }

  // 頭（3/4、右向き）。cx,cy = 頭の中心
  function headBack(x, cx, cy, sw) {
    // うしろ髪（長い・背中に流れる）
    for (var k = 0; k <= 12; k++) {
      var t = k / 12;
      var px = cx - 3 - t * 9 - Math.sin(t * 2.6) * 1.5 + sw * t * 3, py = cy + 2 + t * 34;
      ell(x, px, py, 9.5 - t * 3.6, 4.6, t > 0.85 ? HAIR0 : HAIR);
    }
    for (var q = 2; q < 12; q += 2) rect(x, Math.round(cx - 6 - q * 0.8 + sw * q * 0.25), cy + 6 + q * 2.8, 1, 3, HAIR2);
    ell(x, cx - 1, cy, 11, 11, HAIR);
  }
  function headFront(x, cx, cy, sw) {
    // 顔
    ell(x, cx + 2, cy + 2, 8.6, 9, SKIN);
    ell(x, cx + 3, cy + 6.5, 6, 4.4, SKIN);
    ell(x, cx - 1.5, cy + 4, 3.4, 4, SKIN2); // 首側の影
    // 前髪（ぱっつん）と頭のてっぺん
    x.fillStyle = HAIR;
    x.beginPath();
    x.moveTo(cx - 10.5, cy + 6);
    x.quadraticCurveTo(cx - 12, cy - 11.5, cx + 1, cy - 11);
    x.quadraticCurveTo(cx + 12.5, cy - 10, cx + 11, cy + 1);
    x.lineTo(cx + 10.5, cy + 0.5); x.lineTo(cx - 5.5, cy + 0.5); x.lineTo(cx - 6, cy + 6);
    x.closePath(); x.fill();
    // 前髪の毛先のギザ
    for (var b = -5; b <= 10; b += 2.5) rect(x, cx + b, cy + 0.5, 1, 1, HAIR2);
    // 顔の横の髪（耳の前に流れる・こちら側）
    poly(x, [cx - 7, cy - 1, cx - 3.5, cy - 1, cx - 3, cy + 10, cx - 5, cy + 15, cx - 8, cy + 10], HAIR);
    // 顔の向こう側の髪
    poly(x, [cx + 9.5, cy - 1, cx + 11.5, cy - 1, cx + 12, cy + 8, cx + 10, cy + 12, cx + 9.5, cy + 6], HAIR);
    // つや
    rect(x, cx - 6, cy - 7, 4, 1, HAIR3); rect(x, cx - 2, cy - 8, 5, 1, HAIR3); rect(x, cx + 4, cy - 7, 3, 1, HAIR2);
    rect(x, cx - 7, cy - 5, 2, 1, HAIR2);
  }
  // 顔のパーツ（1ドット単位）
  function face(x, cx, cy, f) {
    var P = function (a, b, w, h, c) { rect(x, Math.round(a), Math.round(b), w || 1, h || 1, c); };
    var L = cx - 1, Rr = cx + 6, Y = cy + 2; // 目の左上
    if (f === 'blink') { P(L, Y + 2, 3, 1, EYE); P(Rr, Y + 2, 2, 1, EYE); }
    else if (f === 'joy') {
      [[L, 3], [Rr, 2]].forEach(function (e) { P(e[0], Y + 2, 1, 1, EYE); P(e[0] + 1, Y + 1, e[1] - 1, 1, EYE); P(e[0] + e[1], Y + 2, 1, 1, EYE); });
    } else if (f === 'oops') {
      // ＞＜
      P(L, Y, 1, 1, EYE); P(L + 1, Y + 1, 1, 1, EYE); P(L + 2, Y + 2, 1, 1, EYE); P(L + 1, Y + 3, 1, 1, EYE); P(L, Y + 4, 1, 1, EYE);
      P(Rr + 2, Y, 1, 1, EYE); P(Rr + 1, Y + 1, 1, 1, EYE); P(Rr, Y + 2, 1, 1, EYE); P(Rr + 1, Y + 3, 1, 1, EYE); P(Rr + 2, Y + 4, 1, 1, EYE);
    } else {
      // ふつうの目（大きめ、たれ気味）
      P(L - 1, Y - 1, 4, 1, EYE); P(Rr, Y - 1, 3, 1, EYE);
      P(L, Y, 3, 4, EYE); P(Rr, Y, 2, 4, EYE);
      P(L, Y + 2, 3, 2, EYE2); P(Rr, Y + 2, 2, 2, EYE2);
      P(L + 1, Y + 3, 2, 1, EYE3); P(Rr + 1, Y + 3, 1, 1, EYE3);
      P(L, Y, 1, 1, '#ffffff'); P(Rr, Y, 1, 1, '#ffffff');
      P(L + 2, Y + 3, 1, 1, '#ffffff');
      if (f === 'worry') { P(L - 1, Y - 3, 2, 1, HAIR0); P(L + 1, Y - 4, 2, 1, HAIR0); P(Rr + 2, Y - 3, 1, 1, HAIR0); P(Rr, Y - 4, 2, 1, HAIR0); }
    }
    // ほっぺ
    P(L - 2, Y + 5, 3, 1, BLUSH); P(Rr + 1, Y + 5, 2, 1, BLUSH);
    // 口
    var my = cy + 9.5, mx = cx + 3.5;
    if (f === 'joy') { P(mx - 1, my, 3, 1, LIP); P(mx, my + 1, 2, 1, LIP2); }
    else if (f === 'worry') { P(mx, my, 2, 2, LIP); }
    else if (f === 'oops') { P(mx - 1, my + 1, 1, 1, LIP); P(mx, my, 2, 1, LIP); P(mx + 2, my + 1, 1, 1, LIP); }
    else { P(mx, my, 2, 1, LIP); }
    // 汗
    if (f === 'worry' || f === 'oops') {
      poly(x, [cx + 13, cy + 1, cx + 11.4, cy + 4, cx + 14.6, cy + 4], SWEAT);
      ell(x, cx + 13, cy + 4.3, 1.7, 1.7, SWEAT);
      P(cx + 12, cy + 3, 1, 1, '#e8f6ff');
    }
  }

  // 上半身（うしろの層）：髪・向こうの腕・胴・頭
  function upperBack(x, o) {
    var sw = o.sway || 0, cx = 25, cy = 15;
    headBack(x, cx, cy, sw);
    // 向こう側の腕（手綱へ）
    if (!o.noReins) {
    line(x, 29, 32, 34, 41, 5, TOP);
    line(x, 34, 41, 41, 43, 4.4, TOP);
    ell(x, 41, 43, 3.6, 3.4, FUR2);
    ell(x, 44, 43, 1.8, 1.8, SKIN2);
    }
    // 胴（黒いトップス）
    poly(x, [16, 30, 31, 29, 33, 42, 31, 55, 15, 55, 14, 42], TOP);
    poly(x, [26, 31, 31, 29, 33, 42, 31, 55, 27, 55], TOP2);
    rect(x, 18, 36, 1, 16, TOP3);
    // 首と胸元
    rect(x, 23, 24, 5, 7, SKIN2);
    poly(x, [22, 30, 30, 30, 26, 35], SKIN);
    // クリーム色のファーのえり
    for (var f = 0; f < 6; f++) ell(x, 21 + f * 2, 34.5 + Math.abs(f - 2.5) * 0.3, 2, 1.8, f % 2 ? FUR : FUR2);
    // 首のクロスストラップ
    line(x, 23, 25, 30, 33, 1, TOP);
    line(x, 28, 25, 21, 33, 1, TOP);
    // ネックレス
    rect(x, 25, 31, 2, 2, GOLD);
    // むねのリボン
    rect(x, 25, 37, 2, 1, TOP3); line(x, 26, 38, 24, 42, 1, TOP3); line(x, 26, 38, 28, 42, 1, TOP3);
    // 頭（前側）
    headFront(x, cx, cy, sw);
  }
  // 上半身（手前の層）：こちら側の腕（手綱を持つ）
  function upperFront(x, o) {
    var wave = o.wave;
    if (wave) {
      line(x, 21, 32, 33, 31, 5, TOP);
      line(x, 33, 31, 42, 19, 4.4, TOP);
      ell(x, 41.5, 20, 3.8, 3.6, FUR);
      ell(x, 43, 16, 2.2, 2.4, SKIN);
      return;
    }
    line(x, 21, 32, 25, 43, 5.4, TOP);
    line(x, 25, 43, 36, 46, 4.6, TOP);
    rect(x, 22, 36, 1, 5, TOP3);
    // ファーの袖口（もこもこ）
    ell(x, 36.5, 46, 4.2, 4, FUR);
    ell(x, 35, 44.5, 2, 1.6, '#ffffff');
    rect(x, 34, 48, 4, 1, FUR3);
    // 手
    ell(x, 40.5, 46, 2.4, 2.2, SKIN);
    rect(x, 40, 47, 2, 1, SKIN2);
  }

  // 足とスカート（馬の座標で鞍の上に置く。sx,sy = 腰）
  var LW = 44, LH = 44;
  S.LEGS = { w: LW, h: LH, px: 14, py: 6 };
  function legs(x) {
    var px = 14, py = 6;
    // 太もも〜ひざ〜すね
    line(x, px + 2, py + 4, px + 13, py + 14, 6.4, SKIN);
    line(x, px + 13, py + 14, px + 12, py + 29, 5, SKIN);
    line(x, px + 11, py + 18, px + 11, py + 27, 1, SKIN2);
    // くつした・くつ
    rect(x, px + 9.5, py + 27, 5, 4, SOCK);
    rect(x, px + 9.5, py + 30, 5, 1, SKIRT3);
    poly(x, [px + 9, py + 31, px + 15, py + 31, px + 19, py + 34.5, px + 9, py + 35], SHOE);
    rect(x, px + 11, py + 32, 3, 1, SHOE2);
    // あぶみ
    rect(x, px + 8, py + 35, 11, 1.6, '#c0c4cc');
    rect(x, px + 12.5, py + 18, 1, 17, '#7a4630');
    // スカート（白・すそにフリル）
    poly(x, [px - 9, py - 2, px + 8, py - 3, px + 18, py + 11, px + 18, py + 17, px - 6, py + 15, px - 11, py + 7], SKIRT);
    poly(x, [px + 4, py - 2, px + 8, py - 3, px + 18, py + 11, px + 18, py + 17, px + 12, py + 16], SKIRT2);
    for (var r = 0; r < 7; r++) ell(x, px - 6 + r * 4, py + 16 - (r > 4 ? (r - 4) * 0.5 : 0), 2.2, 1.6, r % 2 ? SKIRT2 : SKIRT3);
    line(x, px - 4, py + 3, px - 2, py + 13, 1, SKIRT3);
    line(x, px + 5, py + 2, px + 10, py + 13, 1, SKIRT3);
    // 黒いトップスのすそ（腰）
    poly(x, [px - 8, py - 6, px + 8, py - 6, px + 9, py - 1, px - 9, py], TOP);
  }

  // ころんと落ちたあと、草の上にすわっている絵（えへへ）
  var SW_ = 74, SH_ = 60;
  function sitting(x, o) {
    // うしろ髪・頭・胴は上半身と同じ形をまっすぐ置く
    x.save(); x.translate(4, 4);
    line(x, 20, 34, 11, 50, 4.6, TOP);   // うしろについた手
    ell(x, 11, 51, 3.4, 2.6, FUR);
    upperBack(x, { sway: 0.5, noReins: true });
    x.restore();
    // 足を前にのばしてすわる
    var bx = 18, by = 58;
    poly(x, [bx - 2, by - 12, bx + 18, by - 12, bx + 26, by - 2, bx - 6, by - 1], SKIRT);
    for (var r = 0; r < 8; r++) ell(x, bx - 4 + r * 4, by - 1.5, 2.2, 1.6, r % 2 ? SKIRT2 : SKIRT3);
    line(x, bx + 20, by - 4, bx + 33, by - 4, 5, SKIN);
    rect(x, bx + 31, by - 7, 4, 5, SOCK);
    poly(x, [bx + 34, by - 8, bx + 38, by - 9, bx + 39, by - 1, bx + 34, by - 1], SHOE);
    // 手前の手はひざの上
    line(x, 26, 37, 31, 46, 5, TOP);
    line(x, 31, 46, 38, 48, 4.4, TOP);
    ell(x, 38.5, 48, 3.8, 3.4, FUR);
    ell(x, 42, 48, 2, 1.8, SKIN);
    face(x, 29, 19, o.face || 'joy');
  }

  S.buildErii = function () {
    function up(o) {
      return TD.pix(UW, UH, function (x) { upperBack(x, o); face(x, 25, 15, o.face || 'idle'); }, OPT);
    }
    var E = {};
    ['idle', 'blink', 'joy', 'worry', 'oops'].forEach(function (f) {
      E[f] = [up({ face: f, sway: 0 }), up({ face: f, sway: 1 })];
    });
    E.arm = TD.pix(UW, UH, function (x) { upperFront(x, {}); }, OPT);
    E.wave = TD.pix(UW, UH, function (x) { upperFront(x, { wave: true }); }, OPT);
    E.legs = TD.pix(LW, LH, legs, OPT);
    E.sit = TD.pix(SW_, SH_, function (x) { sitting(x, { face: 'joy' }); }, OPT);
    E.sitBlink = TD.pix(SW_, SH_, function (x) { sitting(x, { face: 'blink' }); }, OPT);
    S.erii = E;
  };
})();
