// game.js : ゲーム本体（タイトル・カウントダウン・おさんぽ・ひとやすみ・結果）
(function () {
  'use strict';
  var TD = window.TD, S = TD.S, V = TD.V, A = TD.A;
  var G = (TD.G = {});
  var W = V.W, H = 560;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('game'), ctx = cv.getContext('2d');
  var PI = Math.PI;

  // ---------------- 調整用の数字 ----------------
  var CFG = {
    HORSE_NAME: 'しらたま', // お馬さんの名前（ここだけ変えれば画面の名前がぜんぶ変わる）
    PXM: 22,          // 1m が何ドットか
    HX: 22,           // 馬の絵の左はし（画面）
    FOOT: 102,        // 馬の絵の中の、ひづめの下
    TH_MAX: 0.95,     // これより傾くと落ちる（ラジアン）
    TH_WARN: 0.58,    // あぶないの表示
    INPUT_RATE: 11,   // 体重のかけかたが切りかわる速さ
    KI: 0.55,         // 加速・減速で体がもっていかれる強さ
    STRIDE: { walk: 1.8, trot: 2.4, canter: 3.0 },
    SWAY: { walk: 0.9, trot: 1.3, canter: 1.7 },   // ゆらゆら（ゆっくりした揺れ）の強さ
    SWAP_GAP: [130, 170]
  };
  G.CFG = CFG;
  var DIFF = {
    easy: {
      name: 'のんびりおさんぽ', G: 1.9, P: 5.0, C: 2.3, sway: 0.85, M: 0.82, v: [1.7, 3.0, 4.2], at: [140, 420],
      gap0: [20, 32], gap1: [13, 20], first: 16,
      w: { stone: 3, puddle: 2, fly: 2, carrot: 1.6, wind: 1.4, log: 0.8 }, logFrom: 400, windFrom: 90
    },
    busy: {
      name: 'ぱかぱか遠出', G: 2.6, P: 6.0, C: 1.9, sway: 1.0, M: 1.0, v: [1.9, 3.3, 5.0], at: [80, 260],
      gap0: [14, 22], gap1: [9, 14], first: 12,
      w: { stone: 3, puddle: 2.4, fly: 1.4, carrot: 1.0, wind: 2.0, log: 1.6 }, logFrom: 140, windFrom: 40
    }
  };
  G.DIFF = DIFF;
  var GAIT_NAME = { stand: 'とまってる', walk: 'なみあし', trot: 'はやあし', canter: 'かけあし' };
  var GAIT_BPM = { stand: 96, walk: 100, trot: 116, canter: 134 };

  // ---------------- 画面の大きさ ----------------
  var scale = 1;
  function resize() {
    var iw = window.innerWidth || 390, ih = window.innerHeight || 844;
    var nh = Math.round(W * ih / iw);
    nh = Math.max(440, Math.min(640, nh));
    if (nh !== H || !V.cache) {
      H = nh; cv.width = W; cv.height = H; ctx.imageSmoothingEnabled = false; V.layout(H);
    }
    scale = Math.min(iw / W, ih / H);
    var cw = Math.floor(W * scale), ch = Math.floor(H * scale);
    var offX = Math.floor((iw - cw) / 2), offY = Math.floor((ih - ch) / 2);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    cv.style.left = offX + 'px'; cv.style.top = offY + 'px';
    document.documentElement.style.setProperty('--gw', cw + 'px');
    document.documentElement.style.setProperty('--gx', offX + 'px');
    document.documentElement.style.setProperty('--gy', offY + 'px');
  }

  // ---------------- 状態 ----------------
  var st = { mode: 'title', t: 0 };
  // 傾きメーター（はじめはOFF。タイトル画面のスイッチでON、このブラウザに保存）
  var meterOn = false;
  try { meterOn = window.localStorage.getItem('erd_meter') === '1'; } catch (e) {}
  G.setMeter = function (on) { meterOn = !!on; lsSet('erd_meter', on ? '1' : '0'); setMeterBtn(); };
  function setMeterBtn() { var b = document.getElementById('meter'); if (b) { b.textContent = '傾きメーター：' + (meterOn ? 'ON' : 'OFF'); if (meterOn) b.classList.add('on'); else b.classList.remove('on'); } }
  G.state = function () { return st; };
  function lsGet(k, d) { try { var v = window.localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lerp(a, b, p) { return a + (b - a) * Math.max(0, Math.min(1, p)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function reset(key) {
    st.diff = key; st.D = DIFF[key];
    st.m = 0; st.v = 0; st.vT = 0; st.acc = 0; st.ph = 0; st.gait = 'stand';
    st.th = 0; st.om = 0; st.u = 0; st.uIn = 0; st.noise = 0; st.ext = 0;
    st.hearts = 0; st.swaps = 0;
    st.objs = []; st.fx = []; st.parts = [];
    st.nextEv = st.D.first; st.nextSwap = 60;
    st.stopUntil = 0; st.slowUntil = 0; st.slowK = 1; st.eat = null; st.jump = null; st.swap = null; st.wind = null;
    st.rider = 'shar'; st.walker = 'cha';
    st.sec = 0; st.secPrev = -1; st.secFade = 1; st.secBanner = -9;
    st.gaitShown = 'walk'; st.warnT = 0; st.joyT = -9; st.fall = null; st.endT = 0;
    st.legPh = [0, 0, 0, 0];
    st.dogRun = 0;
    st.items = []; st.decos = {}; st.decoOrder = []; st.bonusM = 0; st.charm = false; st.calmUntil = 0; st.boostT = -9;
    st.nextItem = 22 + gauss() * 4;
  }
  G.start = function (key) {
    reset(key);
    st.mode = 'count'; st.cd = 3.0; st.lastCd = 4;
    hide('title'); hide('result'); show('hud'); show('pads');
    A.bgmTempo(GAIT_BPM.walk);
    if (!A.muted()) A.bgmStart();
    A.sfx('whinny');
  };
  G.toTitle = function () {
    reset(st.diff || 'easy');
    st.mode = 'title';
    hide('result'); hide('hud'); hide('pads'); show('title');
    refreshBest();
  };

  // ---------------- 速さと歩様 ----------------
  function targetSpeed() {
    var D = st.D, v = st.m < D.at[0] ? D.v[0] : (st.m < D.at[1] ? D.v[1] : D.v[2]);
    if (st.t < st.stopUntil) v = 0;
    else if (st.t < st.slowUntil) v *= st.slowK;
    if (st.mode !== 'play') v = 0;
    return v;
  }
  function gaitOf(v) { return v < 0.15 ? 'stand' : (v < 2.4 ? 'walk' : (v < 3.9 ? 'trot' : 'canter')); }
  function gaitIdx(g) { return { stand: 0, walk: 0, trot: 1, canter: 2 }[g]; }

  // ---------------- できごと ----------------
  var FRONT = function () { return CFG.HX + 100; };   // 前足のあたり（画面x）
  var HEAD = function () { return CFG.HX + 124; };    // 鼻先のあたり
  function screenX(m) { return FRONT() + (m - st.m) * CFG.PXM; }
  function mAtScreen(x) { return st.m + (x - FRONT()) / CFG.PXM; }

  function pickEvent() {
    var D = st.D, w = Object.assign({}, D.w), m = st.m;
    if (m < D.logFrom) w.log = 0;
    if (m < D.windFrom) w.wind = 0;
    if (m < 30) { w.carrot = 0; w.fly = 0; }
    var sum = 0, k; for (k in w) sum += w[k];
    var r = Math.random() * sum;
    for (k in w) { r -= w[k]; if (r <= 0) return k; }
    return 'stone';
  }
  function scheduleTick() {
    var D = st.D;
    if (st.m >= st.nextSwap && !st.swap && !st.jump && !st.eat && st.mode === 'play') {
      startSwap();
      st.nextSwap = st.m + rnd(CFG.SWAP_GAP[0], CFG.SWAP_GAP[1]);
      st.nextEv = Math.max(st.nextEv, st.m + 8);
    }
    if (st.m < st.nextEv) return;
    if (Math.abs(st.nextSwap - st.m) < 7) { st.nextEv = st.nextSwap + 7; return; }
    var p = st.m / 900;
    st.nextEv = st.m + rnd(lerp(D.gap0[0], D.gap1[0], p), lerp(D.gap0[1], D.gap1[1], p));
    var kind = pickEvent();
    var spawnM = mAtScreen(W + 24);
    if (kind === 'wind') { st.wind = { t0: st.t, dur: 2.6 }; A.sfx('wind'); pop(W - 40, V.groundY - 140, 'かぜ！', '#3a7ad8'); return; }
    var o = { kind: kind, m: spawnM, done: 0, id: Math.random() };
    if (kind === 'stone') o.n = Math.random() < 0.35 ? 2 : 1;
    if (kind === 'fly') { o.y = V.groundY - 120; o.x = W + 20; o.state = 'in'; }
    st.objs.push(o);
  }
  // 正規分布っぽい乱数（平均0・標準偏差1）
  function gauss() { var u = Math.random() || 1e-6, v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * PI * v); }
  function calm() { return st.t < st.calmUntil ? 0.5 : 1; }   // ぽかぽかクッキーの間は揺れ・衝撃が半分
  function boostF() { var b = st.t - st.boostT; return b < 0 || b > 4 ? 1 : 1 + 0.6 * Math.sin(Math.min(1, b / 4) * PI); }
  function shownM() { return Math.floor(st.m + st.bonusM); }

  // ---------------- 空を飛んでくるアイテム ----------------
  function itemTick(dt) {
    if (st.mode === 'play' && st.m >= st.nextItem) {
      var mean = 30 + st.m / 40, sd = 6 + st.m / 150;
      st.nextItem = st.m + Math.max(14, mean + gauss() * sd);
      var left = S.DECOS.filter(function (d) { return !st.decos[d.id]; }), it;
      if (left.length && Math.random() < 0.65) it = { type: 'deco', d: left[Math.floor(Math.random() * left.length)] };
      else {
        var hs = S.HELPS.filter(function (h) { return !(h.id === 'charm' && st.charm); });
        it = { type: 'help', d: hs[Math.floor(Math.random() * hs.length)] };
      }
      var top = V.HUD + 30, bot = Math.max(top + 20, seatY() - 72);
      it.x = W + 14; it.y0 = top + Math.random() * (bot - top); it.y = it.y0; it.ph = Math.random() * 6; it.t0 = st.t;
      st.items.push(it);
    }
    var keep = [];
    st.items.forEach(function (it) {
      it.x -= (28 + st.v * CFG.PXM * 0.5) * dt;
      it.y = it.y0 + Math.sin((st.t - it.t0) * 2.6 + it.ph) * 5;
      if (it.x > -20) keep.push(it);
    });
    st.items = keep;
  }
  function tapItem(x, y) {
    for (var i = st.items.length - 1; i >= 0; i--) {
      var it = st.items[i], dx = x - it.x, dy = y - it.y;
      if (dx * dx + dy * dy <= 22 * 22) { st.items.splice(i, 1); collect(it); return true; }
    }
    return false;
  }
  G.tapAt = function (x, y) { return st.mode === 'play' && tapItem(x, y); };
  G.items = function () { return st.items; };
  function collect(it) {
    var d = it.d;
    for (var k = 0; k < 8; k++) st.parts.push({ x: it.x, y: it.y, vx: Math.cos(k / 8 * PI * 2) * 60, vy: Math.sin(k / 8 * PI * 2) * 60, t: st.t, life: 0.45, col: k % 2 ? '#ffe07a' : '#ffffff', g: 0 });
    if (it.type === 'deco') {
      st.decos[d.id] = true; st.decoOrder.push(d.id);
      st.boostT = st.t; st.joyT = st.t; A.sfx('deco');
      pop(clamp(it.x, 50, W - 50), it.y + 10, d.name + '！', '#e0206a');
      st.fx.push({ k: 'heart', x: HEAD() - 4, y: horseY() + 4, t: st.t });
      if (S.DECOS.every(function (x) { return st.decos[x.id]; })) big('かざり コンプリート！', true);
      else big('しらたま うれしい！', true);
    } else {
      A.sfx('help');
      if (d.id === 'cookie') { st.calmUntil = st.t + 10; pop(clamp(it.x, 50, W - 50), it.y + 10, 'ぽかぽか（揺れがおだやかに）', '#c06a2a'); }
      if (d.id === 'charm') { st.charm = true; pop(clamp(it.x, 50, W - 50), it.y + 10, 'はねのお守り（1回たすけてくれる）', '#e0507e'); }
      if (d.id === 'star') { st.bonusM += 25; pop(clamp(it.x, 50, W - 50), it.y + 10, 'ほしのかけら +25m', '#d89a1a'); }
    }
  }
  function drawItems() {
    st.items.forEach(function (it) {
      var ic = S.itemIcon[it.d.id], x = Math.round(it.x), y = Math.round(it.y);
      // ふわふわのシャボン玉
      ctx.globalAlpha = 0.35; TD.ell(ctx, x, y, 13, 13, it.type === 'deco' ? '#ffd0e8' : '#d0f0ff'); ctx.globalAlpha = 1;
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 0.5, y + 0.5, 13, 0, PI * 2); ctx.stroke();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 8, y - 8, 2, 2); ctx.fillRect(x - 6, y - 10, 2, 1);
      ctx.drawImage(ic, x - Math.round(ic.width / 2), y - Math.round(ic.height / 2));
      if (Math.floor((st.t - it.t0) * 4) % 2) { ctx.fillStyle = '#fff6b0'; ctx.fillRect(x + 9, y - 11, 1, 3); ctx.fillRect(x + 8, y - 10, 3, 1); }
    });
  }

  // ---------------- かざりを描く ----------------
  // えりいちゃん（ux,uy = 上半身の絵の左上）
  function eriiDeco(ux, uy) {
    var D = S.decoImg;
    if (st.decos.ribbon) ctx.drawImage(D.ribbon, ux + 6, uy + 7);
    if (st.decos.tiara) ctx.drawImage(D.tiara, ux + 14, uy + 1);
  }
  function horseDeco(hx, hy, hf) {
    var D = S.decoImg, b = hf.bob || 0;
    if (st.decos.tail) ctx.drawImage(D.tail, hx + 6, hy + 33 + b);
    if (st.decos.saddle) ctx.drawImage(D.saddle, hx + 45, hy + 38 + b);
    if (st.decos.mane && hf.mane) [[100, 1], [104, 7]].forEach(function (p) { ctx.drawImage(D.flower, hx + p[0], hy + p[1] + b); });
  }
  // わんこ（img を x,y に描いて、かざりものせる）
  function dogDraw(img, x, y, who, flipped, set) {
    ctx.drawImage(img, x, y);
    var D = S.decoImg, sit = set && set.sit.indexOf(img) >= 0, dy = sit ? -2 : 0, di, ox, oy;
    if (who === 'shar' && st.decos.crown) { di = D.crown; ox = 26; oy = -1 + dy; }
    else if (who === 'cha' && st.decos.hat) { di = D.hat; ox = 17; oy = -4 + dy; }
    else return;
    if (flipped) { ox = img.width - ox - di.width; di = TD.flipCache(di); }
    ctx.drawImage(di, x + ox, y + oy);
  }
  function M() { return st.D.M * (0.9 + 0.12 * gaitIdx(st.gait)) * lerp(0.75, 1, st.m / 220); }
  function kick(v) { st.om += v * calm(); }

  function stepObjs(dt) {
    var keep = [];
    st.objs.forEach(function (o) {
      var sx = screenX(o.m);
      if (o.kind === 'stone') {
        if (!o.done && sx <= FRONT()) { o.done = 1; kick(-1.05 * M() * o.n); A.sfx('stone'); st.bump = 0.15; }
        if (o.done === 1 && sx <= FRONT() - 72) { o.done = 2; kick(0.75 * M() * o.n); A.sfx('stone'); st.bump = 0.15; }
      } else if (o.kind === 'puddle' || o.kind === 'log') {
        var big = o.kind === 'log';
        if (!o.done && sx <= FRONT() + (big ? 22 : 16)) {
          o.done = 1;
          st.jump = { t0: st.t, dur: big ? 0.7 : 0.55, h: big ? 16 : 10, big: big };
          kick((big ? -1.7 : -1.25) * M()); A.sfx('jump');
        }
      } else if (o.kind === 'carrot') {
        if (!o.done && sx <= HEAD() + 4) {
          o.done = 1; st.stopUntil = st.t + 2.6; st.eat = { t0: st.t, o: o };
        }
        if (o.done === 1 && st.eat && st.t - st.eat.t0 > 1.0 && !o.ate) {
          o.ate = true; A.sfx('munch'); addHeart(HEAD() + 4, V.groundY - 40, 'もぐもぐ');
        }
      } else if (o.kind === 'fly') {
        // ちょうちょ：右から飛んできて、お馬さんの鼻先でくるくる → 空へ
        if (o.state === 'in') { o.x -= (24 + st.v * CFG.PXM) * dt; o.y += Math.sin(st.t * 6 + o.id * 9) * 0.6; if (o.x <= HEAD() + 6) { o.state = 'stay'; o.t0 = st.t; st.slowUntil = st.t + 1.8; st.slowK = 0.25; } }
        else if (o.state === 'stay') {
          var a = (st.t - o.t0) * 5; o.x = HEAD() + 4 + Math.cos(a) * 10; o.y = V.groundY - 98 + Math.sin(a * 1.3) * 7;
          if (st.t - o.t0 > 1.8) { o.state = 'out'; addHeart(HEAD(), V.groundY - 100, 'ちょうちょ'); }
        } else { o.x += 30 * dt; o.y -= 50 * dt; if (o.y < -20) return; }
        keep.push(o); return;
      }
      if (sx > -60) keep.push(o);
    });
    st.objs = keep;
    if (st.jump) {
      var jt = (st.t - st.jump.t0) / st.jump.dur;
      if (jt >= 1) {
        kick((st.jump.big ? 2.15 : 1.6) * M()); A.sfx(st.jump.big ? 'land' : 'splash');
        if (!st.jump.big) splash(FRONT() - 30, V.groundY);
        st.jump = null; st.bump = 0.2;
      }
    }
    if (st.eat && st.t > st.stopUntil) st.eat = null;
  }
  function addHeart(x, y, label) {
    st.hearts++; A.sfx('heart'); st.joyT = st.t;
    st.fx.push({ k: 'heart', x: x, y: y, t: st.t });
    if (label) pop(x, y - 10, label, '#e0206a');
  }
  function pop(x, y, txt, col) { st.fx.push({ k: 'pop', x: x, y: y, txt: txt, col: col, t: st.t }); }
  function splash(x, y) {
    for (var i = 0; i < 10; i++) st.parts.push({ x: x + rnd(-8, 8), y: y - 2, vx: rnd(-40, 40), vy: rnd(-90, -40), t: st.t, life: 0.6, col: i % 2 ? '#bfe4ff' : '#5aa0e0', g: 260 });
  }

  // ---- こうたい（わんこの乗りかえ）----
  function startSwap() {
    st.swap = { t0: st.t, phase: 0 };
    pop(dogLaneX() + 10, V.laneY - 40, 'こうたい！', '#e07a1a');
    A.sfx('bark', st.walker);
  }
  function swapTick() {
    var s = st.swap; if (!s) return;
    var t = st.t - s.t0;
    if (s.phase === 0 && t > 1.0) { s.phase = 1; kick(-0.85 * M()); A.sfx('jump'); }
    if (s.phase === 1 && t > 1.6) { s.phase = 2; kick(1.0 * M()); A.sfx('swap'); }
    if (s.phase === 2 && t > 1.7) {
      var r = st.rider; st.rider = st.walker; st.walker = r; st.swaps++;
      addHeart(seatX() + 10, seatY() - 50, 'なかよし♪');
      st.swap = null;
    }
  }

  // ---------------- 入力 ----------------
  var touches = {}, keys = { l: 0, r: 0 };
  function readInput() {
    var u = keys.r - keys.l, latest = -1;
    for (var id in touches) { if (touches[id].t > latest) { latest = touches[id].t; u = touches[id].s; } }
    st.uIn = u;
  }
  function onDown(e) {
    if (e.target && e.target.closest && e.target.closest('button')) return;
    if (st.mode !== 'play' && st.mode !== 'count') return;
    e.preventDefault && e.preventDefault();
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
    if (st.mode === 'play' && tapItem(x, y)) return;   // アイテムをタップしたときは体重をかけない
    touches[e.pointerId == null ? 'm' : e.pointerId] = { s: x < W / 2 ? -1 : 1, t: performance.now() };
    readInput();
  }
  function onMove(e) {
    var id = e.pointerId == null ? 'm' : e.pointerId;
    if (!touches[id]) return;
    var r = cv.getBoundingClientRect(), x = (e.clientX - r.left) * W / r.width, s = x < W / 2 ? -1 : 1;
    if (s !== touches[id].s) { touches[id].s = s; touches[id].t = performance.now(); readInput(); }
  }
  function onUp(e) { delete touches[e.pointerId == null ? 'm' : e.pointerId]; readInput(); }
  G.press = function (u) { keys.l = u < 0 ? 1 : 0; keys.r = u > 0 ? 1 : 0; readInput(); };

  // ---------------- 進める ----------------
  function physics(dt) {
    var D = st.D;
    st.u += clamp(st.uIn - st.u, -CFG.INPUT_RATE * dt, CFG.INPUT_RATE * dt);
    var g = st.gait === 'stand' ? 'walk' : st.gait;
    var amp = CFG.SWAY[g] * D.sway * Math.min(1, st.v / 1.6) * calm();
    // ゆっくりした揺れ（3秒くらいで1往復、少しずつ周期が変わる）＋足どりの小さな揺れ
    st.swPh = (st.swPh || 0) + dt * (0.33 + 0.08 * Math.sin(st.t * 0.21));
    var k = st.gait === 'canter' ? 1 : 2;
    var sway = amp * (Math.sin(st.swPh * PI * 2) + 0.6 * Math.sin(st.ph * PI * 2 * k + 0.6));
    st.noise += (rnd(-1, 1) * 2.2 - st.noise) * Math.min(1, dt * 2);
    var wind = 0;
    if (st.wind) {
      var wt = st.t - st.wind.t0;
      if (wt > st.wind.dur) st.wind = null;
      else wind = -1.25 * M() * calm() * Math.sin(Math.min(1, wt / st.wind.dur) * PI);
    }
    var ramp = 1 + Math.max(0, st.m - 600) / 1600;  // 遠くへ行くほど少しだけむずかしく
    var acc = D.G * ramp * Math.sin(st.th) + D.P * st.u - D.C * st.om + sway + wind - CFG.KI * st.acc + st.noise * 0.25;
    st.om += acc * dt;
    st.th += st.om * dt;
  }
  function update(dt) {
    st.t += dt;
    st.blink = (st.blink || 0) - dt; if (st.blink < -0.14) st.blink = rnd(2, 4.5);
    st.fx = st.fx.filter(function (f) { return st.t - f.t < 1.8; });
    st.parts = st.parts.filter(function (p) { return st.t - p.t < p.life; });
    st.parts.forEach(function (p) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; });
    if (st.secFade < 1) st.secFade = Math.min(1, st.secFade + dt / 1.4);
    st.bump = Math.max(0, (st.bump || 0) - dt);

    if (st.mode === 'title' || st.mode === 'result') { idleHorse(dt); return; }
    if (st.mode === 'count') {
      idleHorse(dt);
      st.cd -= dt;
      var n = Math.ceil(st.cd);
      if (n !== st.lastCd && n >= 1) { st.lastCd = n; A.sfx('tick'); }
      if (st.cd <= 0) { st.mode = 'play'; A.sfx('go'); big('しゅっぱつ！'); }
      return;
    }
    // 速さ
    var vT = targetSpeed(), pv = st.v;
    var a = st.mode === 'fall' ? 5 : (vT < st.v ? 2.2 : 1.1);
    st.v += clamp(vT - st.v, -a * dt, a * dt);
    st.acc = st.acc + ((st.v - pv) / Math.max(dt, 1e-4) - st.acc) * Math.min(1, dt * 12);
    st.m += st.v * dt * boostF();   // かざりのごほうびで少しの間はやく進む（傾きの計算はふだんどおり）
    var g = gaitOf(st.v);
    if (g !== st.gait) st.gait = g;
    if (st.gait !== 'stand') {
      var pph = st.ph;
      st.ph = (st.ph + dt * st.v * boostF() / CFG.STRIDE[st.gait]) % 1;
      hoofSounds(pph, st.ph);
    }
    // 区間
    var si = V.secIndex(st.m);
    if (si !== st.sec) { st.secPrev = st.sec; st.sec = si; st.secFade = 0; st.secBanner = st.t; A.sfx('section'); }
    if (st.mode === 'play' && st.m > (Math.floor(st.m / V.SEC_LEN) + 1) * V.SEC_LEN - 40) V.prepare(V.secIndex(st.m + 50));

    if (st.mode === 'fall') { fallTick(dt); stepObjs(dt); return; }

    // 歩様が上がったお知らせ
    var shown = st.m < st.D.at[0] ? 'walk' : (st.m < st.D.at[1] ? 'trot' : 'canter');
    if (shown !== st.gaitShown) { st.gaitShown = shown; big(GAIT_NAME[shown] + 'に なったよ！', true); A.sfx('gait'); A.bgmTempo(GAIT_BPM[shown]); }

    scheduleTick();
    itemTick(dt);
    stepObjs(dt);
    swapTick();
    // 物理（こまかく分けて計算）
    var nstep = Math.ceil(dt / 0.008);
    for (var i = 0; i < nstep; i++) physics(dt / nstep);
    if (Math.abs(st.th) > CFG.TH_WARN) {
      st.warnT -= dt; if (st.warnT <= 0) { st.warnT = 0.35; A.sfx('warn'); }
      if (st.t - (st.ohnoT || -9) > 2.5) { st.ohnoT = st.t; pop(dogLaneX(), V.laneY - 34, st.walker === 'cha' ? 'わわっ' : 'あぶない！', '#e0206a'); A.sfx('bark', st.walker); }
    } else st.warnT = 0;
    if (Math.abs(st.th) > CFG.TH_MAX) {
      if (st.charm) {
        var sg = st.th > 0 ? 1 : -1;
        st.charm = false; st.th = sg * 0.35; st.om = -sg * 0.4; A.sfx('help');
        pop(seatX(), seatY() - 64, 'セーフ！お守りがたすけてくれた', '#e0507e');
        for (var q = 0; q < 10; q++) st.parts.push({ x: seatX() + rnd(-20, 20), y: seatY() - 30 + rnd(-20, 20), vx: rnd(-30, 30), vy: rnd(-60, -20), t: st.t, life: 0.7, col: '#ffffff', g: 40 });
      } else startFall();
    }
  }
  function idleHorse(dt) { st.v = 0; st.gait = 'stand'; st.dogRun += dt; }
  function hoofSounds(a, b) {
    var off = S.GAITS[st.gait].off;
    for (var i = 0; i < 4; i++) {
      var pa = (a + off[i]) % 1, pb = (b + off[i]) % 1;
      if (pb < pa) A.sfx('hoof', st.gait === 'walk' ? 'soft' : null);
    }
  }
  function big(txt, small) { st.fx.push({ k: 'big', txt: txt, small: small, t: st.t }); }

  // ---------------- ころん → ひとやすみ ----------------
  function startFall() {
    st.mode = 'fall';
    var dir = st.th > 0 ? 1 : -1;
    st.fall = { t0: st.t, dir: dir, th0: st.th, landM: mAtScreen(seatX() + (dir > 0 ? 44 : -40)) + st.v * 0.35, x0: seatX(), y0: seatY(), landed: false };
    st.stopUntil = 1e9; st.swap = null; st.jump = null; st.wind = null;
    A.sfx('fall'); A.bgmStop();
  }
  function fallTick() {
    var f = st.fall, t = st.t - f.t0;
    if (!f.landed && t > 0.85) { f.landed = true; A.sfx('land'); big('ひとやすみ'); st.fx.push({ k: 'heart', x: screenX(f.landM), y: V.laneY - 50, t: st.t }); }
    if (t > 1.6 && !f.whinny) { f.whinny = true; A.sfx('whinny'); }
    if (t > 1.9 && !f.bark) { f.bark = true; A.sfx('bark', 'cha'); }
    if (t > 2.3 && !f.bark2) { f.bark2 = true; A.sfx('bark', 'shar'); st.fx.push({ k: 'heart', x: screenX(f.landM) + 20, y: V.laneY - 50, t: st.t }); }
    if (t > 3.6) showResult();
  }

  // ---------------- 位置 ----------------
  var horseFrame = null;
  function curHorse() {
    var Hs = S.horse;
    if (st.mode === 'fall' && st.fall && st.t - st.fall.t0 > 1.2 && st.v < 0.1) return { img: Hs.nuzzle, bob: 0, bit: null };
    if (st.eat) return { img: Hs.eat[Math.floor(st.t * 3) % 2], bob: 0, bit: [128, 52] };
    if (st.jump) {
      var jt = (st.t - st.jump.t0) / st.jump.dur;
      return { img: Hs.jump[jt < 0.33 ? 0 : (jt < 0.75 ? 1 : 2)], bob: 0, bit: [118, 32], mane: true };
    }
    if (st.gait === 'stand') {
      if (st.mode !== 'play' && Math.floor(st.t / 3) % 3 === 2 && st.t % 3 < 0.15) return { img: Hs.blink, bob: 0, bit: [118, 32], mane: true };
      return { img: Hs.stand, bob: 0, bit: [118, 32], mane: true };
    }
    var fr = Hs[st.gait][Math.floor(st.ph * 12) % 12];
    return { img: fr.img, bob: fr.bob, bit: [118, 32 + fr.bob], mane: true };
  }
  function horseY() {
    var y = V.groundY - CFG.FOOT;
    if (st.jump) { var jt = (st.t - st.jump.t0) / st.jump.dur; y -= Math.round(Math.sin(jt * PI) * st.jump.h); }
    if (st.bump > 0) y -= 1;
    return y;
  }
  function seatX() { return CFG.HX + S.HORSE_SEAT.x; }
  function seatY() { return horseY() + S.HORSE_SEAT.y + (horseFrame ? horseFrame.bob : 0); }
  function dogLaneX() { return CFG.HX + 66 + Math.round(Math.sin(st.t * 0.7) * 10); }

  // ---------------- 描く ----------------
  var glyphs = {};
  function hudText(str, x, y, col, size, align, outline) {
    size = size || 10; col = col || '#ffffff';
    var chars = Array.from(String(str)), imgs = chars.map(function (c) {
      var k = c + size + col + (outline || '');
      return glyphs[k] || (glyphs[k] = TD.text(c, size, col, outline || '#1a1028', true));
    });
    var w = imgs.reduce(function (s, g) { return s + g.width - 2; }, 0);
    var xx = align === 'center' ? x - w / 2 : (align === 'right' ? x - w : x);
    imgs.forEach(function (g) { ctx.drawImage(g, Math.round(xx), Math.round(y)); xx += g.width - 2; });
    return w;
  }
  function heartAt(x, y, col, s) {
    s = s || 1;
    TD.ell(ctx, x - 1.6 * s, y, 1.9 * s, 1.9 * s, col); TD.ell(ctx, x + 1.6 * s, y, 1.9 * s, 1.9 * s, col);
    TD.poly(ctx, [x - 3.4 * s, y + 0.5 * s, x + 3.4 * s, y + 0.5 * s, x, y + 4 * s], col);
  }
  function pixLine(x0, y0, x1, y1, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    var dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, err = dx + dy;
    ctx.fillStyle = col;
    for (var n = 0; n < 400; n++) {
      ctx.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      var e2 = 2 * err; if (e2 >= dy) { err += dy; x0 += sx; } if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function dogSet(who) { return who === 'cha' ? S.chacha : S.shar; }

  function drawWorld() {
    var dist = st.m * CFG.PXM;
    if (st.secFade < 1 && st.secPrev >= 0) { V.drawBg(ctx, st.secPrev, dist, 1); V.drawBg(ctx, st.sec, dist, st.secFade); }
    else V.drawBg(ctx, st.sec, dist, 1);
    // スタート地点のお店
    var shopX = Math.round(CFG.HX - 8 - dist);
    if (shopX > -140) {
      var P = S.props;
      ctx.drawImage(P.shop, shopX, V.groundY - P.shop.height - 2);
      ctx.drawImage(P.shopSign, shopX + 45 - Math.round(P.shopSign.width / 2), V.groundY - P.shop.height + 6);
    }
    ctx.fillStyle = '#0006'; // 地面のうっすら影（区間の境目をなじませる）
  }
  function drawObjs(front) {
    var P = S.props;
    st.objs.forEach(function (o) {
      var sx = Math.round(screenX(o.m));
      if (o.kind === 'fly') { if (front) { var f = P.fly[Math.floor(st.t * 10) % 2]; ctx.drawImage(f, Math.round(o.x - 6), Math.round(o.y - 5)); } return; }
      if (front) return;
      var y = V.groundY;
      if (o.kind === 'stone') { for (var k = 0; k < o.n; k++) ctx.drawImage(P.stone, sx - 6 + k * 9, y - 6 - k * 2); }
      if (o.kind === 'puddle') ctx.drawImage(P.puddle, sx - 6, y - 5);
      if (o.kind === 'log') ctx.drawImage(P.log, sx - 8, y - 12);
      if (o.kind === 'carrot' && !o.ate) ctx.drawImage(P.carrot, sx - 2, y - 11);
      if (o.kind === 'carrot' && o.ate && st.eat && st.t - st.eat.t0 < 1.4) ctx.drawImage(P.carrot, sx - 2, y - 11, 8, 14);
    });
  }
  function drawHorseAndRider() {
    var hf = horseFrame = curHorse();
    var hy = horseY();
    // 地面の影
    ctx.fillStyle = 'rgba(20,10,30,0.22)';
    var sh = st.jump ? 0.7 : 1;
    ctx.fillRect(CFG.HX + 14 + Math.round((1 - sh) * 40), V.groundY - 1, Math.round(104 * sh), 3);
    ctx.drawImage(hf.img, CFG.HX, hy);
    horseDeco(CFG.HX, hy, hf);
    var E = S.erii, U = S.UPPER, L = S.LEGS;
    var sx = seatX(), sy = seatY();
    var falling = st.mode === 'fall' && st.fall;
    var swapPh = st.swap ? st.swap.phase : 0;
    var riderDog = st.swap && swapPh >= 1 ? null : st.rider;
    if (!falling) {
      // 傾きの大きさで表情・しぐさが段階的に変わる（メーターなしでも読めるように）
      var at = Math.abs(st.th), lv = at > 0.68 ? 2 : (at > 0.34 ? 1 : 0);
      var face = 'idle';
      if (lv === 2) face = 'oops';
      else if (lv === 1) face = 'worry';
      else if (st.t - st.joyT < 1.0 || (st.eat && st.t - st.eat.t0 > 0.8)) face = 'joy';
      else if (st.blink < 0) face = 'blink';
      var hair = Math.abs(st.om) > 0.6 || st.gait === 'canter' ? Math.floor(st.t * 6) % 2 : Math.floor(st.t * 1.5) % 2;
      var th = Math.round(st.th * 40) / 40;
      var jx = 0, jy = 0;
      if (at > 0.75 && st.mode === 'play') { jx = Math.floor(st.t * 20) % 2 ? 1 : -1; jy = Math.floor(st.t * 13) % 2; } // ぷるぷる
      ctx.save(); ctx.translate(sx + jx, sy + jy); ctx.rotate(th);
      ctx.drawImage(E[face][hair], -U.px, -U.py);
      eriiDeco(-U.px, -U.py);
      if (riderDog) {
        var ds = dogSet(riderDog), di = ds.sit[Math.floor(st.t * 1.2) % 2];
        if (st.t - st.joyT < 0.8) di = ds.happy;
        if (lv >= 1 && st.mode === 'play') di = ds.hurt;   // 耳をうしろにして、しがみつく
        dogDraw(di, -2 + Math.round(st.th * 5), -di.height + (riderDog === 'cha' ? 4 : 5), riderDog, false, ds);
      }
      var waving = st.mode === 'count' || (st.eat && st.t - st.eat.t0 > 0.9);
      var flail = lv === 2 && st.mode === 'play' && Math.floor(st.t * 8) % 2 === 0;  // あわあわ
      ctx.drawImage(waving || flail ? E.wave : E.arm, -U.px, -U.py);
      // 手綱（手から）
      var hx = 18.5, hyy = -9;
      var c = Math.cos(th), s = Math.sin(th);
      var handX = sx + hx * c - hyy * s, handY = sy + hx * s + hyy * c;
      ctx.restore();
      ctx.drawImage(E.legs, sx - L.px, sy - L.py);
      if (hf.bit && !waving) pixLine(handX, handY, CFG.HX + hf.bit[0], hy + hf.bit[1], '#e0507e');
      else if (hf.bit) pixLine(sx + 20, sy - 2, CFG.HX + hf.bit[0], hy + hf.bit[1], '#e0507e');
      if (meterOn) drawRiderGauge(sx, sy);
      // あせりの汗のつぶ
      if (lv === 2 && st.mode === 'play' && Math.random() < 0.25) {
        var hx2 = sx + Math.sin(th) * 44, hy2 = sy - Math.cos(th) * 44;
        st.parts.push({ x: hx2 + rnd(-4, 4), y: hy2, vx: (st.th > 0 ? -1 : 1) * rnd(20, 50), vy: rnd(-60, -30), t: st.t, life: 0.5, col: '#7ac8ff', g: 220 });
      }
    } else {
      drawFallen();
    }
  }
  function drawFallen() {
    var f = st.fall, t = st.t - f.t0, E = S.erii, U = S.UPPER;
    var lx = screenX(f.landM), ly = V.laneY;
    if (t < 0.85) {
      // 体はひとつの絵のまま、すべり落ちるように「ころん」
      var p = t / 0.85, B = S.eriiBody;
      var e = p * p * (3 - 2 * p);
      var x = lerp(f.x0, lx, e), y = lerp(f.y0, ly - 20, p * p) - Math.sin(p * PI) * 10;
      var rot = lerp(f.th0, f.dir * 0.35, e) + Math.sin(p * PI) * f.dir * 0.25;
      ctx.save(); ctx.translate(Math.round(x), Math.round(y)); ctx.rotate(Math.round(rot * 30) / 30);
      ctx.drawImage(B, -B.ox, -B.oy);
      eriiDeco(-B.ox + 2, -B.oy + 2);
      ctx.restore();
    } else {
      var img = st.blink < 0 ? E.sitBlink : E.sit;
      ctx.drawImage(img, Math.round(lx - 30), Math.round(ly - img.height + 3));
      eriiDeco(Math.round(lx - 30) + 4, Math.round(ly - img.height + 3) + 4);
    }
  }
  function drawDogs() {
    var lane = V.laneY;
    // 横を歩くわんこ
    var falling = st.mode === 'fall' && st.fall;
    if (falling) {
      var f = st.fall, t = st.t - f.t0, lx = screenX(f.landM);
      [[st.walker, -1], [st.rider, 1]].forEach(function (d, i) {
        var ds = dogSet(d[0]), tx = lx + (d[1] < 0 ? -44 : 30), from = d[1] < 0 ? dogLaneX() : seatX();
        var p = clamp((t - 0.6 - i * 0.3) / 0.8, 0, 1), x = lerp(from, tx, p), y = lerp(d[1] < 0 ? lane : seatY() - 4, lane, p) - (d[1] > 0 ? Math.sin(p * PI) * 20 : 0);
        var img = p < 1 ? (d[1] > 0 ? ds.jump : ds.run[Math.floor(st.t * 12) % 6]) : (t > 2 ? ds.happy : ds.sit[Math.floor(st.t * 2) % 2]);
        var hop = p >= 1 && t > 2 ? -Math.round(Math.abs(Math.sin(st.t * 6)) * 4) : 0;
        var fl = d[1] > 0 && p >= 1;
        if (fl) img = TD.flipCache(img);
        dogDraw(img, Math.round(x - img.width / 2), Math.round(y - img.height + 2 + hop), d[0], fl, fl ? null : ds);
      });
      return;
    }
    var w = st.walker, ds = dogSet(w), x = dogLaneX(), img;
    if (st.swap && st.swap.phase >= 1) {
      // 乗っていた子がおりて、歩いていた子がとびのる
      var t = st.t - st.swap.t0;
      var p1 = clamp((t - 1.0) / 0.55, 0, 1), p2 = clamp((t - 1.05) / 0.55, 0, 1);
      var rs = dogSet(st.rider), ax = lerp(seatX() + 16, x + 30, p1), ay = lerp(seatY() - 2, lane, p1) - Math.sin(p1 * PI) * 18;
      var bx = lerp(x, seatX() + 16, p2), by = lerp(lane, seatY() - 2, p2) - Math.sin(p2 * PI) * 26;
      var ri = p1 < 1 ? rs.jump : rs.run[Math.floor(st.t * 12) % 6];
      dogDraw(ri, Math.round(ax - ri.width / 2), Math.round(ay - ri.height + 2), st.rider, false, rs);
      var wi = ds.jump;
      dogDraw(wi, Math.round(bx - wi.width / 2), Math.round(by - wi.height + 2), w, false, ds);
      return;
    }
    if (st.gait === 'stand' || st.mode !== 'play') img = ds.sit[Math.floor(st.t * 1.5) % 2];
    else img = ds.run[Math.floor(st.t * (6 + st.v * 3)) % 6];
    if (st.swap) img = ds.happy;
    var worried = st.mode === 'play' && Math.abs(st.th) > CFG.TH_WARN;
    if (worried) img = ds.jump;   // 見上げて、ぴょんぴょん
    var bounce = st.swap || worried ? -Math.round(Math.abs(Math.sin(st.t * (worried ? 14 : 10))) * 4) : 0;
    dogDraw(img, Math.round(x - img.width / 2), Math.round(lane - img.height + 2 + bounce), w, false, ds);
  }
  function drawParts() {
    st.parts.forEach(function (p) { ctx.fillStyle = p.col; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 2); });
    if (st.wind) {
      var wt = st.t - st.wind.t0;
      for (var i = 0; i < 9; i++) {
        var q = ((wt * 0.9 + i * 0.37) % 1);
        var lx = W + 10 - q * (W + 30), ly = V.groundY - 150 + ((i * 37) % 130) + Math.sin(st.t * 5 + i) * 6;
        ctx.drawImage(S.props.leaf[i % 3], Math.round(lx), Math.round(ly));
        ctx.fillStyle = 'rgba(255,255,255,0.5)'; ctx.fillRect(Math.round(lx + 8), Math.round(ly + 3), 10 + (i % 3) * 4, 1);
      }
    }
  }
  function drawFx() {
    st.fx.forEach(function (f) {
      var age = st.t - f.t;
      if (age < 0) return;
      if (f.k === 'heart') { if (age < 1.2) heartAt(Math.round(f.x + Math.sin(age * 8) * 2), Math.round(f.y - age * 18), age < 0.8 ? '#ff4f8a' : '#ffb0c8', 1.2); }
      else if (f.k === 'pop') {
        if (age < 1.1) { var tp = TD.text(f.txt, 10, '#ffffff', f.col || '#e0206a', true); var px = clamp(f.x, tp.width / 2 + 1, W - tp.width / 2 - 1); ctx.drawImage(tp, Math.round(px - tp.width / 2), Math.round(f.y - age * 12)); }
      } else if (f.k === 'big') {
        var tb = TD.text(f.txt, f.small ? 16 : 22, '#ffe36a', '#a0105a', true);
        var sc = Math.min(1, (W - 16) / tb.width);
        var yy = V.HUD + 44 + (age < 0.2 ? (0.2 - age) * -60 : 0);
        if (age < 1.5) ctx.drawImage(tb, Math.round(W / 2 - tb.width * sc / 2), Math.round(yy), Math.round(tb.width * sc), Math.round(tb.height * sc));
      }
    });
    // 区間の名前
    var ba = st.t - st.secBanner;
    if (ba >= 0 && ba < 2.4 && st.mode !== 'title') {
      var sec = V.SECTIONS[st.sec], lap = V.lap(st.m);
      var tt = TD.text(sec.name + (lap ? '（' + (lap + 1) + 'しゅうめ）' : ''), 14, '#ffffff', '#3a1a5a', true);
      ctx.globalAlpha = ba < 2 ? 1 : (2.4 - ba) / 0.4;
      ctx.fillStyle = 'rgba(26,16,40,0.6)'; ctx.fillRect(0, V.HUD + 76, W, tt.height + 6);
      ctx.drawImage(tt, Math.round(W / 2 - tt.width / 2), V.HUD + 79);
      ctx.globalAlpha = 1;
    }
    if (st.mode === 'count') {
      var n = Math.ceil(st.cd);
      if (n >= 1 && n <= 3) {
        var tc = TD.text(String(n), 30, '#ffffff', '#a0105a', true);
        ctx.drawImage(tc, Math.round(W / 2 - tc.width / 2), V.HUD + 40);
      }
      tip('左＝うしろへ　右＝まえへ 体重をかけるよ', V.HUD + 84);
      if (meterOn) { tip('えりいちゃんの上のハートが', V.HUD + 100); tip('赤の「！」まで行くと 落ちちゃう', V.HUD + 116); }
      else { tip('えりいちゃんが傾いたら 反対がわを押そう', V.HUD + 100); tip('あわあわしだしたら あぶない！', V.HUD + 116); }
      tip('空のアイテムは タップでゲット', V.HUD + 132);
    }
  }
  function tip(str, y) {
    var tp = TD.text(str, 10, '#ffffff', '#3a1030', true), s = Math.min(1, (W - 8) / tp.width);
    ctx.fillStyle = 'rgba(26,16,40,0.65)'; ctx.fillRect(0, y - 1, W, tp.height + 2);
    ctx.drawImage(tp, Math.round(W / 2 - tp.width * s / 2), y, Math.round(tp.width * s), Math.round(tp.height * s));
  }
  // えりいちゃんのまわりの傾きメーター（腰を中心にした弧。体そのものが針になる）
  function drawRiderGauge(sx, sy) {
    if (st.mode !== 'play' && st.mode !== 'count') return;
    var R = 50, TM = CFG.TH_MAX, warn = CFG.TH_WARN, danger = Math.abs(st.th) > warn;
    var blink = danger && Math.floor(st.t * 8) % 2;
    for (var a = -TM; a <= TM + 1e-6; a += 0.04) {
      var aa = Math.abs(a), col = aa < warn * 0.55 ? '#7ad86a' : (aa < warn ? '#ffd24a' : '#ff5a6a');
      var px = sx + Math.sin(a) * R, py = sy - Math.cos(a) * R;
      ctx.globalAlpha = aa >= warn && blink ? 1 : 0.75;
      ctx.fillStyle = '#1a1028'; ctx.fillRect(Math.round(px) - 1, Math.round(py) - 1, 4, 4);
      ctx.fillStyle = col; ctx.fillRect(Math.round(px), Math.round(py), 2, 2);
    }
    ctx.globalAlpha = 1;
    // はしの「！」
    [-1, 1].forEach(function (k) {
      var px = sx + Math.sin(k * (TM + 0.12)) * R, py = sy - Math.cos(k * (TM + 0.12)) * R;
      hudText('!', px, py - 6, '#ff5a6a', 9, 'center');
    });
    // いまの傾きのハート
    var th = clamp(st.th, -TM, TM), hx = sx + Math.sin(th) * (R + 1), hy = sy - Math.cos(th) * (R + 1);
    heartAt(Math.round(hx), Math.round(hy) - 2, '#1a1028', 1.5);
    heartAt(Math.round(hx), Math.round(hy) - 2, blink ? '#ff2a4a' : '#ff6aa8', 1.1);
    // どっちを押せばいいか（傾きすぎたら、反対がわに矢印）
    if (Math.abs(st.th) > warn * 0.75 && Math.floor(st.t * 5) % 2 === 0) {
      var back = st.th > 0;
      var tx = back ? sx - R - 6 : sx + R + 6;
      hudText(back ? '◀' : '▶', tx, sy - 30, '#ffffff', 14, 'center', '#e0206a');
      hudText(back ? 'うしろへ' : 'まえへ', tx, sy - 14, '#ffffff', 9, 'center', '#e0206a');
    }
  }
  // 傾きすぎのとき、画面のはしがうっすら赤くなる
  function drawDangerEdge() {
    if (st.mode !== 'play' || !meterOn) return;
    var over = (Math.abs(st.th) - CFG.TH_WARN) / (CFG.TH_MAX - CFG.TH_WARN);
    if (over <= 0) return;
    var a = Math.min(0.55, 0.2 + over * 0.4) * (0.7 + 0.3 * Math.sin(st.t * 14));
    ctx.fillStyle = 'rgba(255,40,80,' + a.toFixed(2) + ')';
    ctx.fillRect(0, V.HUD, 5, H - V.HUD); ctx.fillRect(W - 5, V.HUD, 5, H - V.HUD);
    ctx.fillRect(0, V.HUD, W, 3); ctx.fillRect(0, H - 3, W, 3);
  }
  function drawPads() {
    if (st.mode !== 'play' && st.mode !== 'count') return;
    var h = 66, y0 = H - h - 12;
    if (y0 < V.laneY + 16) { y0 = V.laneY + 16; h = H - y0 - 6; }
    if (h < 24) return;
    [[-1, 6], [1, W / 2 + 3]].forEach(function (p) {
      var on = st.uIn === p[0];
      ctx.fillStyle = on ? 'rgba(255,134,180,0.55)' : 'rgba(26,16,40,0.35)';
      ctx.fillRect(p[1], y0, W / 2 - 9, h);
      ctx.fillStyle = on ? '#ffffff' : 'rgba(255,255,255,0.5)';
      ctx.fillRect(p[1], y0, W / 2 - 9, 1); ctx.fillRect(p[1], y0 + h - 1, W / 2 - 9, 1);
      hudText(p[0] < 0 ? '◀ うしろへ' : 'まえへ ▶', p[1] + (W / 2 - 9) / 2, y0 + h / 2 - 7, on ? '#ffffff' : '#e8e0f0', 11, 'center', '#3a1030');
    });
  }
  function drawHud() {
    ctx.fillStyle = '#1a1028'; ctx.fillRect(0, 0, W, V.HUD);
    ctx.fillStyle = '#ff86b4'; ctx.fillRect(0, V.HUD - 1, W, 1);
    if (st.mode === 'title') { hudText('えりいちゃんと 芦毛のおさんぽ', W / 2, 3, '#ffc2d6', 10, 'center'); return; }
    hudText(shownM() + 'm', 40, 3, '#ffe36a', 10);
    heartAt(W / 2 - 14, 9, '#ff4f8a', 1.1);
    hudText('×' + st.hearts, W / 2 - 8, 3, '#ffffff', 10);
    var ix = W / 2 + 22;
    if (st.charm) { ctx.drawImage(S.itemIcon.charm, ix, 1, 9, 12); ix += 11; }
    if (st.t < st.calmUntil && (st.calmUntil - st.t > 2 || Math.floor(st.t * 6) % 2)) { ctx.drawImage(S.itemIcon.cookie, ix, 2, 12, 12); ix += 13; }
    var dn = st.decoOrder.length; if (dn) hudText('✿' + dn, ix, 3, '#ffb0d0', 10);
    hudText(GAIT_NAME[st.gaitShown] || '', W - 30, 3, '#c8f0ff', 10, 'right');
  }
  function render() {
    ctx.imageSmoothingEnabled = false;
    drawWorld();
    drawObjs(false);
    drawHorseAndRider();
    drawDogs();
    drawObjs(true);
    drawItems();
    drawParts();
    drawFx();
    drawDangerEdge();
    drawPads();
    drawHud();
  }

  // ---------------- 結果 ----------------
  function comment(m) {
    var si = V.secIndex(m), lap = V.lap(m);
    if (lap >= 1) return '星の丘をこえて、' + (lap + 1) + 'しゅうめ！ずっと遠くまで来たね';
    return ['リリロゼの前で ひとやすみ。もう1回いこう！', 'あけがたの公園まで来たよ', '河川敷まで来たよ。川がきらきら', '牧場まで来たよ。' + CFG.HORSE_NAME + 'もうれしそう', 'お花畑まで来たよ。夕やけがきれい', '星の丘まで来たよ！すごい！'][si];
  }
  function showResult() {
    st.mode = 'result';
    A.sfx('result');
    var dist = shownM();
    var key = 'erd_best_' + st.diff, best = parseInt(lsGet(key, '0'), 10) || 0, isBest = dist > best;
    if (isBest) lsSet(key, String(dist));
    $('r-diff').textContent = st.D.name;
    $('r-dist').textContent = dist + 'm';
    $('r-hearts').textContent = st.hearts + 'こ';
    $('r-swaps').textContent = st.swaps + 'かい';
    var html = st.decoOrder.map(function (id) { return decoURL[id] ? '<img src="' + decoURL[id] + '" alt="">' : ''; }).join('');
    $('r-decos').innerHTML = html + '<span>' + st.decoOrder.length + ' / ' + S.DECOS.length + '</span>';
    if (st.decoOrder.length) show('r-decos-row'); else hide('r-decos-row');
    $('r-comment').textContent = comment(st.m);
    $('r-best').textContent = isBest && dist > 0 ? 'じこベスト！' : (best ? 'ベスト ' + best + 'm' : '');
    show('result'); hide('hud'); hide('pads');
    touches = {}; readInput();
  }
  function refreshBest() {
    ['easy', 'busy'].forEach(function (k) {
      var b = parseInt(lsGet('erd_best_' + k, '0'), 10);
      $('best-' + k).textContent = b ? 'ベスト ' + b + 'm' : '';
    });
  }
  function show(id) { var e = $(id); if (e) e.classList.remove('hide'); }
  function hide(id) { var e = $(id); if (e) e.classList.add('hide'); }

  // ---------------- ループ ----------------
  var last = 0, paused = false;
  function frame(now) {
    var dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
    last = now;
    if (!paused) update(dt);
    render();
    window.requestAnimationFrame(frame);
  }
  G.step = function (dt) { update(dt); };
  G.render = render;
  function setMuteIcon() { $('mute').textContent = A.muted() ? '🔇' : '🔊'; }

  // 反転した絵のキャッシュ
  var flipMemo = [], decoURL = {};
  TD.flipCache = function (img) {
    for (var i = 0; i < flipMemo.length; i++) if (flipMemo[i][0] === img) return flipMemo[i][1];
    var f = TD.flip(img); flipMemo.push([img, f]); return f;
  };

  // タイトルの絵（お馬さんに乗ったえりいちゃんとシャル）
  G.portrait = function (c) {
    var x = c.getContext('2d'), E = S.erii, U = S.UPPER, L = S.LEGS, seat = S.HORSE_SEAT;
    c.width = 150; c.height = 130; x.imageSmoothingEnabled = false;
    var ox = 2, oy = 22;
    x.drawImage(S.horse.happy, ox, oy);
    var sx = ox + seat.x, sy = oy + seat.y;
    x.drawImage(E.joy[0], sx - U.px, sy - U.py);
    var d = S.shar.happy; x.drawImage(d, sx - 2, sy - d.height + 5);
    x.drawImage(E.wave, sx - U.px, sy - U.py);
    x.drawImage(E.legs, sx - L.px, sy - L.py);
    var ch = S.chacha.happy; x.drawImage(ch, 104, 130 - ch.height);
  };

  G.init = function () {
    Array.prototype.forEach.call(document.querySelectorAll ? document.querySelectorAll('.horse-name') : [], function (e) { e.textContent = CFG.HORSE_NAME; });
    S.buildReal(); S.buildHorse(); S.buildErii(); S.buildProps(); S.buildDeco();
    S.DECOS.forEach(function (d) {
      try { var ic = S.itemIcon[d.id], c = TD.mk(ic.width * 2, ic.height * 2), x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(ic, 0, 0, c.width, c.height); decoURL[d.id] = c.toDataURL('image/png'); } catch (e) {}
    });
    // 落ちるときの絵：上半身・手前の腕・足とスカートを1まいにまとめる（腰が原点）
    (function () {
      var E = S.erii, U = S.UPPER, L = S.LEGS, ox = 24, oy = 57;
      var c = TD.mk(60, 100), x = c.getContext('2d');
      x.drawImage(E.oops[1], ox - U.px, oy - U.py);
      x.drawImage(E.legs, ox - L.px, oy - L.py);
      x.drawImage(E.wave, ox - U.px, oy - U.py);
      c.ox = ox; c.oy = oy; S.eriiBody = c;
    })();
    resize();
    V.prepare(0); V.prepare(1);
    window.addEventListener('resize', resize);
    window.addEventListener('pointerdown', onDown, { passive: false });
    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    window.addEventListener('blur', function () { touches = {}; keys.l = keys.r = 0; readInput(); });
    window.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = 1;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.r = 1;
      readInput();
    });
    window.addEventListener('keyup', function (e) {
      if (e.key === 'ArrowLeft' || e.key === 'a') keys.l = 0;
      if (e.key === 'ArrowRight' || e.key === 'd') keys.r = 0;
      readInput();
    });
    $('btn-easy').addEventListener('click', function () { A.unlock(); A.sfx('select'); G.start('easy'); });
    $('btn-busy').addEventListener('click', function () { A.unlock(); A.sfx('select'); G.start('busy'); });
    $('again').addEventListener('click', function () { A.unlock(); A.sfx('select'); G.start(st.diff || 'easy'); });
    $('to-title').addEventListener('click', function () { A.sfx('select'); G.toTitle(); });
    $('quit').addEventListener('click', function () { A.bgmStop(); G.toTitle(); });
    $('mute').addEventListener('click', function () { A.unlock(); A.setMute(!A.muted()); setMuteIcon(); });
    $('meter').addEventListener('click', function () { A.unlock(); A.sfx('select'); G.setMeter(!meterOn); });
    setMeterBtn();
    document.addEventListener('visibilitychange', function () {
      paused = document.hidden; last = 0; touches = {}; readInput();
      A.suspend(document.hidden);
    });
    setMuteIcon();
    G.toTitle();
    window.requestAnimationFrame(frame);
  };
})();
