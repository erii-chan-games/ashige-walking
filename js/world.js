// world.js : 背景（区間ごとに 空・遠く・近く・地面 の4枚。横に流れる）と、道の上のもの
(function () {
  'use strict';
  var TD = window.TD, S = TD.S;
  var V = (TD.V = {});
  var ell = TD.ell, rect = TD.rect, poly = TD.poly;
  V.W = 260;  // 画面の横のドット数（小さいほどキャラが大きく見える）
  var TILE = 480;
  V.TILE = TILE;

  // 区間（m ごと）。6のあとは 2 にもどってくりかえし
  V.SEC_LEN = 200;
  V.SECTIONS = [
    { name: 'かぶきちょう', sub: 'リリロゼの前から しゅっぱつ！', sky: ['#120a24', '#2a1442', '#4a2058'], ground: '#3a3444', path: '#4a4456', line: '#8a8498', grass: null },
    { name: 'あけがたの こうえん', sub: '', sky: ['#5a5aa8', '#c48ab8', '#ffc4a0'], ground: '#5a8a4a', path: '#cdb894', line: '#e8d8b4', grass: '#6a9a54' },
    { name: 'かせんじき', sub: '', sky: ['#5aaef0', '#9ad4fa', '#e0f4ff'], ground: '#6ab04e', path: '#d8c49a', line: '#ecdcb6', grass: '#7cc45c' },
    { name: 'ぼくじょう', sub: '', sky: ['#3c9aee', '#7ac4fa', '#cdeeff'], ground: '#5cb048', path: '#c8a87a', line: '#dcc098', grass: '#72c656' },
    { name: 'おはなばたけ', sub: '', sky: ['#7a5ab0', '#f08a9a', '#ffd08a'], ground: '#6a9a4a', path: '#d4b28a', line: '#e8cca4', grass: '#7aac56' },
    { name: 'ほしの おか', sub: '', sky: ['#0a0c2a', '#1a2050', '#2c3a6a'], ground: '#2a4a3a', path: '#5a5a6a', line: '#7a7a8a', grass: '#34584a' }
  ];
  V.secIndex = function (m) {
    var k = Math.floor(m / V.SEC_LEN);
    if (k < V.SECTIONS.length) return k;
    return 2 + ((k - V.SECTIONS.length) % (V.SECTIONS.length - 2));
  };
  V.lap = function (m) { var k = Math.floor(m / V.SEC_LEN); return k < V.SECTIONS.length ? 0 : 1 + Math.floor((k - V.SECTIONS.length) / (V.SECTIONS.length - 2)); };

  V.layout = function (H) {
    V.H = H;
    V.HUD = 18;
    V.groundY = Math.round(Math.max(250, H - 215)); // 馬の足もと
    V.laneY = V.groundY + 20;                                         // 横を歩くわんこの足もと
    V.FAR_H = 170; V.MID_H = 120;
    V.cache = {};
  };

  function mk(w, h) { return TD.mk(w, h); }
  // 横につながる絵：fn(x, ox) を ox = 0, -TILE, +TILE で描く
  function tile(h, fn) {
    var c = mk(TILE, h), x = c.getContext('2d');
    [-TILE, 0, TILE].forEach(function (ox) { x.save(); x.translate(ox, 0); fn(x); x.restore(); });
    return TD.pix(TILE, h, function (y) { y.drawImage(c, 0, 0); }, { threshold: 90 });
  }
  function sky(sec) {
    var c = mk(1, V.groundY), x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, V.groundY);
    g.addColorStop(0, sec.sky[0]); g.addColorStop(0.55, sec.sky[1]); g.addColorStop(1, sec.sky[2]);
    x.fillStyle = g; x.fillRect(0, 0, 1, V.groundY);
    return c;
  }
  function stars(x, n, seed, h, col) {
    var R = TD.rng(seed);
    for (var i = 0; i < n; i++) {
      var sx = Math.floor(R() * TILE), sy = Math.floor(R() * h), b = R();
      rect(x, sx, sy, 1, 1, col || (b > 0.8 ? '#ffffff' : '#bcb0e0'));
      if (b > 0.93) { rect(x, sx - 1, sy, 3, 1, '#ffffff'); rect(x, sx, sy - 1, 1, 3, '#ffffff'); }
    }
  }
  function hills(x, base, amp, col, seed, n) {
    var R = TD.rng(seed); x.fillStyle = col; x.beginPath(); x.moveTo(0, V.FAR_H);
    var ph = [R() * 6, R() * 6], k = n || 2;
    for (var i = 0; i <= TILE; i += 4) {
      var y = base - amp * (0.55 * Math.sin(i / TILE * Math.PI * 2 * k + ph[0]) + 0.45 * Math.sin(i / TILE * Math.PI * 2 * (k + 1) + ph[1]));
      x.lineTo(i, y);
    }
    x.lineTo(TILE, V.FAR_H); x.closePath(); x.fill();
  }
  function tree(x, tx, ty, r, c1, c2, trunk) {
    rect(x, tx - 2, ty - r * 0.6, 4, r * 1.6, trunk || '#6a4a34');
    ell(x, tx, ty - r, r, r * 0.9, c1);
    ell(x, tx - r * 0.35, ty - r * 1.25, r * 0.55, r * 0.45, c2);
  }

  // ---------------- 遠くの景色（ゆっくり流れる） ----------------
  var FAR = [
    function (x) { // 歌舞伎町：ビルのシルエットと窓の明かり
      var h = V.FAR_H; stars(x, 40, 3, 90);
      var R = TD.rng(11), bx = 0;
      while (bx < TILE) {
        var bw = 22 + Math.floor(R() * 30), bh = 60 + Math.floor(R() * 90), col = R() > 0.5 ? '#241838' : '#2c1e42';
        rect(x, bx, h - bh, bw, bh, col);
        for (var wy = h - bh + 6; wy < h - 6; wy += 7) for (var wx = bx + 3; wx < bx + bw - 3; wx += 5) {
          var r = R(); if (r < 0.35) rect(x, wx, wy, 2, 3, r < 0.12 ? '#ff9fc8' : (r < 0.24 ? '#ffe9a0' : '#9ad8ff'));
        }
        bx += bw + 2;
      }
    },
    function (x) { // 公園（明け方）：うすい街並みと森
      var h = V.FAR_H, R = TD.rng(21), bx = 0;
      while (bx < TILE) { var bw = 18 + Math.floor(R() * 26), bh = 40 + Math.floor(R() * 70); rect(x, bx, h - bh, bw, bh, '#a888b8'); bx += bw + 3; }
      hills(x, h - 18, 8, '#5e7a6a', 22, 3);
      for (var t = 0; t < TILE; t += 26) ell(x, t + 6, h - 20, 16, 12, '#4e6e5a');
    },
    function (x) { // 河川敷：川と遠くの橋
      var h = V.FAR_H;
      hills(x, h - 50, 14, '#9ab8d8', 31, 2);
      rect(x, 0, h - 42, TILE, 14, '#5a9ad8');
      for (var i = 0; i < TILE; i += 9) rect(x, i, h - 38 + (i % 3), 4, 1, '#bfe2ff');
      rect(x, 40, h - 66, 300, 4, '#8a96a8'); // 橋
      for (var p = 40; p <= 340; p += 30) rect(x, p, h - 62, 3, 22, '#7a8698');
      rect(x, 0, h - 28, TILE, 28, '#82c464');
      for (var g = 0; g < TILE; g += 5) rect(x, g, h - 30 + (g % 2), 2, 3, '#6aae50');
    },
    function (x) { // 牧場：山と丘、牛舎
      var h = V.FAR_H;
      poly(x, [0, h - 60, 80, h - 130, 150, h - 70, 240, h - 120, 330, h - 60, 410, h - 140, TILE, h - 70, TILE, h, 0, h], '#7a9ac8');
      poly(x, [80, h - 130, 70, h - 118, 92, h - 118], '#ffffff'); poly(x, [410, h - 140, 398, h - 124, 424, h - 126], '#ffffff');
      hills(x, h - 40, 14, '#8ad070', 41, 2);
      hills(x, h - 18, 8, '#74c05a', 42, 3);
      rect(x, 300, h - 64, 26, 20, '#c04a3a'); poly(x, [296, h - 64, 313, h - 78, 330, h - 64], '#8a2a2a'); rect(x, 310, h - 56, 6, 12, '#ffffff');
      ell(x, 120, h - 30, 4, 3, '#ffffff'); ell(x, 128, h - 28, 4, 3, '#ffffff'); ell(x, 200, h - 22, 4, 3, '#ffffff');
    },
    function (x) { // お花畑（夕方）：むらさきの丘と風車
      var h = V.FAR_H;
      ell(x, 360, h - 90, 22, 22, '#ffe0a0');
      hills(x, h - 46, 18, '#a86a9a', 51, 2);
      hills(x, h - 22, 8, '#8a5a8a', 52, 3);
      rect(x, 140, h - 82, 8, 40, '#f4e0d0'); poly(x, [138, h - 82, 144, h - 92, 150, h - 82], '#c46a5a');
      [[0, -18], [18, 0], [0, 18], [-18, 0]].forEach(function (d) { poly(x, [144, h - 80, 144 + d[0] + d[1] * 0.2, h - 80 + d[1] - d[0] * 0.2, 144 + d[0] - d[1] * 0.2, h - 80 + d[1] + d[0] * 0.2], '#fff4e8'); });
    },
    function (x) { // 星の丘：満天の星と月
      var h = V.FAR_H; stars(x, 110, 61, 130); stars(x, 20, 62, 130, '#ffe9a0');
      ell(x, 300, 34, 13, 13, '#fff6d0'); ell(x, 306, 30, 11, 11, V._skyTop || '#141838');
      hills(x, h - 30, 16, '#1a2a40', 63, 2);
      hills(x, h - 12, 6, '#22383a', 64, 3);
    }
  ];

  // ---------------- 近くの景色（地面のすぐ上） ----------------
  function sign(x, sx, sy, txt, col, bg) {
    var t = TD.vtext(txt, 8, '#ffffff', col);
    rect(x, sx - 2, sy - 2, t.width + 4, t.height + 4, bg || '#1a1028');
    rect(x, sx - 2, sy - 2, t.width + 4, 1, col); rect(x, sx - 2, sy + t.height + 1, t.width + 4, 1, col);
    x.drawImage(t, sx, sy);
  }
  var MID = [
    function (x) { // 歌舞伎町：ネオン看板と街灯
      var h = V.MID_H;
      var list = [['カラオケ', '#2bd4ff'], ['ラーメン', '#ffb040'], ['えいがかん', '#ff5aa0'], ['ゲーム', '#8aff6a'], ['やきとり', '#ff7a4a'], ['バー', '#c08aff']];
      list.forEach(function (s, i) { sign(x, 18 + i * 78, h - 100 + (i % 2) * 14, s[0], s[1]); });
      for (var l = 50; l < TILE; l += 160) { rect(x, l, h - 70, 2, 70, '#5a5068'); ell(x, l + 1, h - 72, 4, 3, '#ffe9a0'); }
      for (var c = 0; c < TILE; c += 96) { rect(x, c + 30, h - 22, 14, 22, '#4a4258'); rect(x, c + 32, h - 20, 10, 8, '#7ad0ff'); }
    },
    function (x) { // 公園：木・ベンチ・街灯
      var h = V.MID_H;
      for (var t = 20; t < TILE; t += 90) tree(x, t, h - 10, 20, '#4e8a4a', '#6aa85e');
      for (var b = 60; b < TILE; b += 180) { rect(x, b, h - 12, 22, 3, '#a8744a'); rect(x, b + 2, h - 9, 2, 9, '#5a4a40'); rect(x, b + 18, h - 9, 2, 9, '#5a4a40'); rect(x, b, h - 18, 22, 2, '#a8744a'); }
      for (var l = 130; l < TILE; l += 180) { rect(x, l, h - 56, 2, 56, '#4a4a58'); ell(x, l + 1, h - 58, 4, 3, '#fff0c0'); }
    },
    function (x) { // 河川敷：背の高い草と看板
      var h = V.MID_H, R = TD.rng(71);
      for (var g = 0; g < TILE; g += 3) { var gh = 6 + Math.floor(R() * 12); rect(x, g, h - gh, 1, gh, R() > 0.5 ? '#5aa048' : '#76b85a'); }
      rect(x, 240, h - 34, 2, 34, '#8a7a6a'); rect(x, 226, h - 46, 30, 14, '#ffffff'); rect(x, 226, h - 46, 30, 2, '#3a9ad8');
      var t = TD.text('かわ', 8, '#3a6ab8', null, true); x.drawImage(t, 232, h - 46);
    },
    function (x) { // 牧場：白いさく
      var h = V.MID_H;
      for (var f = 0; f < TILE; f += 24) { rect(x, f, h - 24, 3, 24, '#ffffff'); rect(x, f + 3, h - 24, 1, 24, '#d8d8e0'); }
      rect(x, 0, h - 20, TILE, 3, '#ffffff'); rect(x, 0, h - 11, TILE, 3, '#ffffff');
      rect(x, 0, h - 17, TILE, 1, '#d8d8e0'); rect(x, 0, h - 8, TILE, 1, '#d8d8e0');
      tree(x, 170, h - 24, 18, '#4e9a44', '#6ab85a');
    },
    function (x) { // お花畑：花の列
      var h = V.MID_H, R = TD.rng(81), cols = ['#ff7ab0', '#ffd24a', '#ffffff', '#c08aff', '#ff9a5a'];
      for (var f = 0; f < TILE; f += 4) {
        var fh = 4 + Math.floor(R() * 14), c = cols[Math.floor(R() * cols.length)];
        rect(x, f + 1, h - fh, 1, fh, '#4e8a40');
        rect(x, f, h - fh - 2, 3, 3, c); rect(x, f + 1, h - fh - 1, 1, 1, '#ffe9a0');
      }
    },
    function (x) { // 星の丘：小さな木とほたる
      var h = V.MID_H, R = TD.rng(91);
      for (var t = 40; t < TILE; t += 150) tree(x, t, h - 6, 14, '#1e3a34', '#2a4a40', '#2a2030');
      for (var i = 0; i < 18; i++) rect(x, Math.floor(R() * TILE), Math.floor(h - 10 - R() * 60), 1, 1, '#e8ff9a');
    }
  ];

  // ---------------- 地面（道） ----------------
  function ground(si) {
    var sec = V.SECTIONS[si], h = V.H - V.groundY + 8;
    return tile(h, function (x) {
      rect(x, 0, 0, TILE, h, sec.ground);
      rect(x, 0, 4, TILE, 26, sec.path);               // 馬が歩く道
      rect(x, 0, 4, TILE, 1, sec.line);
      rect(x, 0, 29, TILE, 1, sec.line);
      var R = TD.rng(100 + si);
      for (var i = 0; i < 70; i++) rect(x, Math.floor(R() * TILE), 6 + Math.floor(R() * 22), 2, 1, sec.line);
      if (si === 0) { for (var d = 0; d < TILE; d += 40) rect(x, d, 44, 20, 2, '#d8d4e0'); }
      if (sec.grass) for (var g = 0; g < TILE; g += 6) { var gx = g + Math.floor(R() * 4), gy = 34 + Math.floor(R() * (h - 40)); rect(x, gx, gy, 1, 3, sec.grass); rect(x, gx + 1, gy + 1, 1, 2, sec.grass); }
      if (si === 4) for (var f = 0; f < 40; f++) rect(x, Math.floor(R() * TILE), 36 + Math.floor(R() * (h - 40)), 2, 2, ['#ff7ab0', '#ffd24a', '#ffffff'][f % 3]);
    });
  }

  // 空の上のほう（星・雲）
  function cloud(x, cx, cy, w, col, col2) {
    ell(x, cx, cy, w * 0.5, w * 0.18, col);
    ell(x, cx - w * 0.18, cy - w * 0.12, w * 0.2, w * 0.16, col);
    ell(x, cx + w * 0.1, cy - w * 0.16, w * 0.24, w * 0.2, col);
    rect(x, cx - w * 0.45, cy + w * 0.08, w * 0.9, 1, col2);
  }
  function skyDeco(si) {
    var h = Math.max(20, V.groundY - V.FAR_H + 10);
    return tile(h, function (x) {
      var R = TD.rng(200 + si);
      if (si === 0 || si === 5) {
        for (var i = 0; i < (si === 5 ? 90 : 45); i++) {
          var sx = Math.floor(R() * TILE), sy = Math.floor(R() * h), b = R();
          rect(x, sx, sy, 1, 1, b > 0.75 ? '#ffffff' : '#9a90c8');
          if (b > 0.94) { rect(x, sx - 1, sy, 3, 1, '#ffffff'); rect(x, sx, sy - 1, 1, 3, '#ffffff'); }
        }
        if (si === 5) { ell(x, 120, h * 0.3, 12, 12, '#fff6d0'); ell(x, 126, h * 0.3 - 4, 10, 10, '#141838'); }
        return;
      }
      var col = si === 1 ? '#ffd8e0' : (si === 4 ? '#ffd0b8' : '#ffffff'), col2 = si === 1 ? '#d8a0c0' : (si === 4 ? '#e8908a' : '#d8ecff');
      for (var c = 0; c < 6; c++) cloud(x, 30 + c * 80 + R() * 30, h * (0.15 + R() * 0.7), 40 + R() * 40, col, col2);
      if (si === 2) for (var b2 = 0; b2 < 3; b2++) { var bx = 60 + b2 * 150, by = h * 0.4 + b2 * 10; rect(x, bx, by, 2, 1, '#4a4a5a'); rect(x, bx + 2, by - 1, 2, 1, '#4a4a5a'); rect(x, bx - 2, by - 1, 2, 1, '#4a4a5a'); }
    });
  }

  function get(si) {
    var c = V.cache[si];
    if (c) return c;
    V._skyTop = V.SECTIONS[si].sky[0];
    c = V.cache[si] = { sky: sky(V.SECTIONS[si]), deco: skyDeco(si), far: tile(V.FAR_H, FAR[si]), mid: tile(V.MID_H, MID[si]), ground: ground(si) };
    return c;
  }
  V.prepare = function (si) { get(si); };

  // 背景を描く。dist = 進んだきょり(px)、si = 区間、alpha = その区間の濃さ
  V.drawBg = function (ctx, si, dist, alpha) {
    var c = get(si), W = V.W;
    ctx.globalAlpha = alpha;
    ctx.drawImage(c.sky, 0, 0, W, V.groundY);
    function strip(img, y, f) {
      var off = Math.floor(dist * f) % TILE;
      for (var xx = -off; xx < W; xx += TILE) ctx.drawImage(img, xx, y);
    }
    strip(c.deco, 0, 0.04);
    strip(c.far, V.groundY - V.FAR_H + 4, 0.12);
    strip(c.mid, V.groundY - V.MID_H + 6, 0.45);
    strip(c.ground, V.groundY - 6, 1);
    ctx.globalAlpha = 1;
  };

  // ---------------- 道の上のもの ----------------
  S.buildProps = function () {
    var P = {};
    var o = { outline: '#2a2030', threshold: 100 };
    P.stone = TD.pix(12, 8, function (x) { ell(x, 6, 5, 5.5, 3.5, '#8a8a96'); ell(x, 5, 4, 3, 2, '#b0b0bc'); }, o);
    P.puddle = TD.pix(30, 8, function (x) { ell(x, 15, 4, 14.5, 3.4, '#5aa0e0'); ell(x, 11, 3.4, 6, 1.4, '#bfe4ff'); rect(x, 20, 4, 4, 1, '#bfe4ff'); }, { threshold: 100 });
    P.log = TD.pix(36, 14, function (x) {
      rect(x, 3, 2, 30, 10, '#9a6a44'); ell(x, 3, 7, 3, 5, '#c8a070'); ell(x, 3, 7, 1.5, 2.5, '#9a6a44');
      rect(x, 6, 4, 24, 1, '#7a4e30'); rect(x, 8, 8, 20, 1, '#7a4e30'); ell(x, 33, 7, 3, 5, '#7a4e30');
    }, o);
    P.carrot = TD.pix(16, 14, function (x) {
      poly(x, [2, 9, 12, 5, 13, 9, 3, 11], '#ff8a2a'); rect(x, 5, 8, 2, 1, '#d8601a'); rect(x, 8, 7, 2, 1, '#d8601a');
      poly(x, [12, 6, 16, 1, 14, 7], '#4ab84a'); poly(x, [12, 7, 16, 5, 13, 9], '#3a9a3a'); poly(x, [12, 6, 12, 0, 14, 6], '#5ac85a');
    }, o);
    P.fly = [0, 1].map(function (k) {
      return TD.pix(12, 10, function (x) {
        var wy = k ? 2 : 0;
        ell(x, 3.5, 3 + wy, 3, 3 - wy * 0.8, '#ffd24a'); ell(x, 8.5, 3 + wy, 3, 3 - wy * 0.8, '#ffd24a');
        ell(x, 4, 7, 2, 1.6, '#ffb03a'); ell(x, 8, 7, 2, 1.6, '#ffb03a');
        rect(x, 5.5, 2, 1, 7, '#3a2a30');
      }, o);
    });
    P.leaf = [0, 1, 2].map(function (k) {
      return TD.pix(7, 6, function (x) { ell(x, 3.5, 3, 3, 1.8, ['#7cc45c', '#ffb04a', '#ff7ab0'][k], 0.5); rect(x, 1, 4, 3, 1, '#4e8a40'); }, { threshold: 100 });
    });
    // リリロゼのお店（スタート地点の建物）
    P.shop = TD.pix(90, 150, function (x) {
      rect(x, 4, 0, 82, 150, '#2e2240');
      for (var f = 0; f < 5; f++) {
        var fy = 150 - (f + 1) * 28;
        rect(x, 4, fy, 82, 1, '#4a3a5a');
        for (var w = 0; w < 4; w++) rect(x, 12 + w * 19, fy + 8, 11, 12, f === 4 ? '#ff9fc8' : (w % 2 ? '#ffe9a0' : '#5a4a6a'));
      }
      rect(x, 30, 126, 28, 24, '#ffe9a0'); rect(x, 43, 126, 2, 24, '#c8a060');
    }, { threshold: 100 });
    var t1 = TD.text('Lilly＊Roserium', 9, '#ffffff', '#ff4fa0', true), t2 = TD.text('5F', 9, '#ffe07a', '#a0105a', true);
    var sg = TD.mk(Math.max(t1.width, 90) + 6, t1.height + t2.height + 6), sx = sg.getContext('2d');
    rect(sx, 0, 0, sg.width, sg.height, '#1a1028'); rect(sx, 0, 0, sg.width, 1, '#ff86b4'); rect(sx, 0, sg.height - 1, sg.width, 1, '#ff86b4');
    sx.drawImage(t1, Math.round((sg.width - t1.width) / 2), 2); sx.drawImage(t2, Math.round((sg.width - t2.width) / 2), t1.height + 2);
    P.shopSign = sg;
    S.props = P;
  };
})();
