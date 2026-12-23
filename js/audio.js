// audio.js : 効果音と、のどかなBGM「ぽかぽか おさんぽ日和」（このゲームのためのオリジナル曲・WebAudioでその場で鳴らす）
(function () {
  'use strict';
  var TD = window.TD;
  var A = (TD.A = {});
  var ac = null, master = null, sfxGain = null, bgmGain = null, muted = false;
  try { muted = window.localStorage.getItem('erd_mute') === '1'; } catch (e) {}
  A.muted = function () { return muted; };

  A.ctx = function () {
    if (ac) return ac;
    var C = window.AudioContext || window.webkitAudioContext;
    if (!C) return null;
    ac = new C();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.85; master.connect(ac.destination);
    sfxGain = ac.createGain(); sfxGain.gain.value = 0.6; sfxGain.connect(master);
    bgmGain = ac.createGain(); bgmGain.gain.value = 0.0001; bgmGain.connect(master);
    return ac;
  };
  A.unlock = function () {
    var c = A.ctx(); if (!c) return;
    if (c.state === 'suspended') c.resume();
    var b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0);
  };
  A.setMute = function (m) {
    muted = m;
    try { window.localStorage.setItem('erd_mute', m ? '1' : '0'); } catch (e) {}
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.85, ac.currentTime, 0.03);
  };
  A.suspend = function (s) { if (!ac) return; if (s) ac.suspend(); else ac.resume(); };

  function freq(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  var noiseBuf = null;
  function getNoise() {
    if (noiseBuf) return noiseBuf;
    var len = Math.floor(ac.sampleRate * 1.0);
    noiseBuf = ac.createBuffer(1, len, ac.sampleRate);
    var d = noiseBuf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }
  function osc(type, t, n, dur, vol, dest, opt) {
    opt = opt || {};
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.value = opt.hz || freq(n);
    if (opt.vib) {
      var l = ac.createOscillator(), lg = ac.createGain();
      l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(o.frequency.value * 0.012, t + Math.min(0.3, dur));
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.1);
    }
    var at = opt.at || 0.006, rel = opt.rel || 0.06;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + at);
    g.gain.setValueAtTime(vol * (opt.sus || 0.8), t + Math.max(at, dur - rel));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + rel);
    if (opt.lp) { var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); f.connect(g); } else o.connect(g);
    g.connect(dest); o.start(t); o.stop(t + dur + rel + 0.02);
  }
  function pluck(t, n, vol, dest, len) {
    var o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'square'; o.frequency.value = freq(n);
    f.type = 'lowpass'; f.frequency.setValueAtTime(freq(n) * 6, t); f.frequency.exponentialRampToValueAtTime(freq(n) * 1.2, t + 0.25);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + (len || 0.35));
    o.connect(f); f.connect(g); g.connect(dest); o.start(t); o.stop(t + (len || 0.35) + 0.05);
  }
  function nz(t, dur, vol, type, f, dest, q) {
    var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = getNoise(); fl.type = type; fl.frequency.value = f; if (q) fl.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(dest); s.start(t, Math.random() * 0.4); s.stop(t + dur + 0.02);
  }
  function sweep(type, f0, f1, t0, dur, vol, dest) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008);
    g.gain.setValueAtTime(vol, t0 + dur * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest || sfxGain); o.start(t0); o.stop(t0 + dur + 0.02);
  }

  // ---- BGM「ぽかぽか おさんぽ日和」（ト長調・2拍子ふう・16小節をくりかえし） ----
  var G4 = 67, A4 = 69, B4 = 71, C5 = 72, D5 = 74, E5 = 76, Fs5 = 78, G5 = 79, A5 = 81, R = 0;
  var MEL = [
    [D5, 2, B4, 1, D5, 1, G5, 2, D5, 2], [E5, 1, D5, 1, B4, 2, G4, 2, B4, 2],
    [C5, 2, E5, 1, G5, 1, E5, 2, C5, 2], [D5, 3, B4, 1, D5, 4],
    [E5, 2, G5, 1, E5, 1, B4, 2, E5, 2], [C5, 1, E5, 1, A5, 2, G5, 1, E5, 1, C5, 2],
    [D5, 2, Fs5, 1, A5, 1, Fs5, 2, D5, 2], [A4, 2, B4, 1, C5, 1, D5, 4],
    [G5, 2, Fs5, 1, G5, 1, D5, 2, B4, 2], [C5, 1, B4, 1, A4, 1, B4, 1, G4, 4],
    [E5, 2, G5, 1, E5, 1, C5, 2, E5, 2], [D5, 2, B4, 1, G4, 1, B4, 4],
    [C5, 1, D5, 1, E5, 2, G5, 2, E5, 2], [D5, 1, E5, 1, Fs5, 2, A5, 2, Fs5, 2],
    [G5, 3, D5, 1, B4, 2, D5, 2], [G5, 4, R, 2, D5, 1, Fs5, 1]
  ];
  var CH = { G: [55, 59, 62], C: [55, 60, 64], D: [54, 57, 62], Em: [55, 59, 64], Am: [57, 60, 64] };
  var ROOT = { G: 43, C: 36, D: 38, Em: 40, Am: 45 };
  var FIFTH = { G: 50, C: 43, D: 45, Em: 47, Am: 40 };
  var PROG = ['G', 'G', 'C', 'G', 'Em', 'Am', 'D', 'D', 'G', 'G', 'C', 'G', 'C', 'D', 'G', 'G'];
  var bgm = { on: false, timer: null, next: 0, step: 0, loop: 0, bpm: 100 };

  function scheduleBar(bar, t0, loop) {
    var e8 = 60 / bgm.bpm / 2, ch = CH[PROG[bar]];
    for (var k = 0; k < 8; k++) {
      var t = t0 + k * e8;
      // ベース：ぽん・ぽん（ルートと5度）
      if (k % 2 === 0) osc('triangle', t, k % 4 === 0 ? ROOT[PROG[bar]] : FIFTH[PROG[bar]], e8 * 0.9, 0.17, bgmGain, { rel: 0.04 });
      // うら拍のコード（ぽろん）
      if (k % 2 === 1) ch.forEach(function (n) { pluck(t, n + 12, 0.022, bgmGain, 0.22); });
      // シェイカー
      nz(t, 0.03, k % 2 ? 0.035 : 0.02, 'highpass', 8000, bgmGain);
    }
    // メロディ（リコーダーふう）
    var m = MEL[bar], tt = t0;
    for (var i = 0; i < m.length; i += 2) {
      var n = m[i], d = m[i + 1];
      if (n) {
        osc('triangle', tt, n, d * e8 * 0.86, 0.11, bgmGain, { vib: d >= 3, rel: 0.05, at: 0.02 });
        osc('square', tt, n, d * e8 * 0.8, 0.02, bgmGain, { lp: 1800, rel: 0.04 });
        if (loop % 2 === 1) osc('sine', tt, n + 12, d * e8 * 0.6, 0.035, bgmGain, { rel: 0.05 });
      }
      tt += d * e8;
    }
  }
  function pump() {
    if (!bgm.on || !ac) return;
    var now = ac.currentTime;
    while (bgm.next < now + 0.5) {
      if (bgm.next < now - 0.2) bgm.next = now + 0.05;
      scheduleBar(bgm.step, bgm.next, bgm.loop);
      bgm.next += 8 * 60 / bgm.bpm / 2;
      bgm.step++;
      if (bgm.step >= 16) { bgm.step = 0; bgm.loop++; }
    }
  }
  A.bgmStart = function () {
    var c = A.ctx(); if (!c) return;
    if (bgm.on) { clearInterval(bgm.timer); }
    bgm.on = true; bgm.next = c.currentTime + 0.12; bgm.step = 0; bgm.loop = 0;
    bgmGain.gain.cancelScheduledValues(c.currentTime);
    bgmGain.gain.setTargetAtTime(0.75, c.currentTime, 0.2);
    pump();
    bgm.timer = setInterval(pump, 100);
  };
  A.bgmStop = function () {
    if (!ac || !bgm.on) return;
    bgm.on = false; clearInterval(bgm.timer); bgm.timer = null;
    bgmGain.gain.setTargetAtTime(0.0001, ac.currentTime, 0.3);
  };
  // 歩様にあわせてテンポを変える（次の小節から）
  A.bgmTempo = function (bpm) { bgm.bpm = bpm; };

  // ---- 効果音 ----
  var hoofN = 0;
  A.sfx = function (name, arg) {
    if (!ac || muted) return;
    var t = ac.currentTime;
    switch (name) {
      case 'hoof': // ぱか（ひづめ）
        hoofN++;
        var hz = (hoofN % 2 ? 820 : 700) * (arg === 'soft' ? 0.85 : 1);
        osc('sine', t, 0, 0.03, arg === 'soft' ? 0.06 : 0.1, sfxGain, { hz: hz, rel: 0.03, at: 0.002 });
        nz(t, 0.035, 0.07, 'bandpass', 2400, sfxGain, 3);
        break;
      case 'stone': sweep('square', 520, 260, t, 0.06, 0.06); nz(t, 0.05, 0.12, 'bandpass', 1200, sfxGain, 2); break;
      case 'jump': sweep('sine', 300, 900, t, 0.18, 0.12); break;
      case 'land': sweep('sine', 160, 50, t, 0.18, 0.25); nz(t, 0.12, 0.12, 'lowpass', 600, sfxGain); break;
      case 'splash':
        nz(t, 0.35, 0.22, 'bandpass', 1600, sfxGain, 0.8); nz(t + 0.04, 0.25, 0.12, 'highpass', 4000, sfxGain);
        [88, 93, 91].forEach(function (n, i) { osc('sine', t + 0.05 + i * 0.05, n, 0.05, 0.05, sfxGain, { rel: 0.04 }); });
        break;
      case 'wind':
        var s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
        s.buffer = getNoise(); s.loop = true; fl.type = 'bandpass'; fl.Q.value = 1.5;
        fl.frequency.setValueAtTime(500, t); fl.frequency.linearRampToValueAtTime(1400, t + 1.2); fl.frequency.linearRampToValueAtTime(600, t + 2.4);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t + 2.6);
        s.connect(fl); fl.connect(g); g.connect(sfxGain); s.start(t); s.stop(t + 2.7);
        break;
      case 'munch': [0, 0.18, 0.36].forEach(function (d) { pluck(t + d, 50, 0.08, sfxGain, 0.08); nz(t + d, 0.05, 0.08, 'bandpass', 900, sfxGain); }); break;
      case 'heart': [84, 88, 91, 96].forEach(function (n, i) { pluck(t + i * 0.05, n, 0.06, sfxGain, 0.2); }); break;
      case 'bark': // わんっ（チャチャは高め）
        var hi = arg === 'cha' ? 1.25 : 1;
        sweep('sawtooth', 760 * hi, 400 * hi, t, 0.09, 0.07); nz(t, 0.05, 0.08, 'bandpass', 1500, sfxGain);
        break;
      case 'swap': [79, 84, 88].forEach(function (n, i) { pluck(t + i * 0.08, n, 0.07, sfxGain, 0.25); }); break;
      case 'whinny': // ひひーん（やさしめ）
        var o = ac.createOscillator(), gg = ac.createGain(), l = ac.createOscillator(), lg = ac.createGain(), f2 = ac.createBiquadFilter();
        o.type = 'sawtooth'; o.frequency.setValueAtTime(600, t); o.frequency.linearRampToValueAtTime(1100, t + 0.15); o.frequency.exponentialRampToValueAtTime(420, t + 0.9);
        l.frequency.value = 24; lg.gain.value = 60; l.connect(lg); lg.connect(o.frequency);
        f2.type = 'lowpass'; f2.frequency.value = 2400;
        gg.gain.setValueAtTime(0.0001, t); gg.gain.exponentialRampToValueAtTime(0.06, t + 0.05); gg.gain.exponentialRampToValueAtTime(0.0001, t + 0.95);
        o.connect(f2); f2.connect(gg); gg.connect(sfxGain); o.start(t); l.start(t); o.stop(t + 1); l.stop(t + 1);
        break;
      case 'warn': osc('sine', t, 88, 0.06, 0.05, sfxGain, { rel: 0.03 }); break;
      case 'fall': sweep('triangle', 900, 200, t, 0.5, 0.12); sweep('sine', 180, 90, t + 0.55, 0.25, 0.2); break;
      case 'gait': [74, 79, 83, 86].forEach(function (n, i) { pluck(t + i * 0.07, n, 0.07, sfxGain, 0.3); }); break;
      case 'section': [79, 83, 86, 91].forEach(function (n, i) { osc('triangle', t + i * 0.1, n, 0.18, 0.08, sfxGain, { rel: 0.1 }); }); break;
      case 'tick': pluck(t, 76, 0.1, sfxGain); break;
      case 'go': pluck(t, 79, 0.1, sfxGain); pluck(t + 0.08, 83, 0.1, sfxGain); pluck(t + 0.16, 86, 0.12, sfxGain); break;
      case 'result':
        [67, 71, 74, 79, 83, 86, 91].forEach(function (n, i) { pluck(t + i * 0.07, n, 0.08, sfxGain); });
        osc('triangle', t + 0.55, 91, 0.6, 0.08, sfxGain, { vib: true });
        break;
      case 'deco': [84, 88, 91, 96, 100].forEach(function (n, i) { osc('triangle', t + i * 0.06, n, 0.12, 0.07, sfxGain, { rel: 0.08 }); }); break;
      case 'help': [79, 86, 91].forEach(function (n, i) { pluck(t + i * 0.06, n, 0.07, sfxGain, 0.25); }); break;
      case 'select': pluck(t, 79, 0.08, sfxGain); pluck(t + 0.07, 86, 0.08, sfxGain); break;
    }
  };
})();
