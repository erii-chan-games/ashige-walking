// deco.js : 空を飛んでくるアイテム（かざり・おたすけ）の絵と、かざりを4人につけた絵
(function () {
  'use strict';
  var TD = window.TD, S = TD.S;
  var ell = TD.ell, rect = TD.rect, poly = TD.poly;
  var O = { outline: '#2a1418', threshold: 100 };

  function bow(x, cx, cy, s, c1, c2) {
    poly(x, [cx, cy, cx - 5 * s, cy - 3.5 * s, cx - 5.5 * s, cy + 3 * s], c1);
    poly(x, [cx, cy, cx + 5 * s, cy - 3.5 * s, cx + 5.5 * s, cy + 3 * s], c1);
    poly(x, [cx - 1, cy + 1, cx - 3 * s, cy + 6 * s, cx - 1 * s, cy + 5.5 * s], c2);
    poly(x, [cx + 1, cy + 1, cx + 3 * s, cy + 6 * s, cx + 1 * s, cy + 5.5 * s], c2);
    rect(x, cx - 1.2 * s, cy - 1.2 * s, 2.4 * s, 2.4 * s, c2);
  }
  function heart(x, cx, cy, s, col) {
    ell(x, cx - 1.6 * s, cy, 1.9 * s, 1.9 * s, col); ell(x, cx + 1.6 * s, cy, 1.9 * s, 1.9 * s, col);
    poly(x, [cx - 3.4 * s, cy + 0.5 * s, cx + 3.4 * s, cy + 0.5 * s, cx, cy + 4 * s], col);
  }
  function flower(x, cx, cy, r, c1, c2) {
    for (var k = 0; k < 5; k++) { var a = k / 5 * Math.PI * 2; ell(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r, r * 0.8, r * 0.8, c1); }
    ell(x, cx, cy, r * 0.6, r * 0.6, c2);
  }

  // かざり（7こ）。who = つける相手、name = 表示名
  S.DECOS = [
    { id: 'ribbon', who: 'erii', name: 'えりいちゃんの おおきなリボン' },
    { id: 'tiara', who: 'erii', name: 'えりいちゃんの カチューシャ' },
    { id: 'tail', who: 'horse', name: 'しらたまの しっぽリボン' },
    { id: 'mane', who: 'horse', name: 'しらたまの お花かざり' },
    { id: 'saddle', who: 'horse', name: 'しらたまの ハートのくら' },
    { id: 'crown', who: 'shar', name: 'シャルの ちいさな王冠' },
    { id: 'hat', who: 'cha', name: 'チャチャの おでかけぼうし' }
  ];
  // おたすけ（見た目は変わらない）
  S.HELPS = [
    { id: 'cookie', name: 'ぽかぽかクッキー', desc: 'しばらく揺れがおだやかに' },
    { id: 'charm', name: 'はねのお守り', desc: '1回だけ落ちそうなのを助けてくれる' },
    { id: 'star', name: 'ほしのかけら', desc: '+25m' }
  ];

  S.buildDeco = function () {
    var I = {}, D = {};
    // ---- 空を飛ぶアイコン（16x16くらい）----
    I.ribbon = TD.pix(16, 14, function (x) { bow(x, 8, 6, 1.3, '#ff6aa8', '#e0307a'); }, O);
    I.tiara = TD.pix(18, 12, function (x) {
      x.strokeStyle = '#ff86b4'; x.lineWidth = 2.4; x.beginPath(); x.arc(9, 12, 7, Math.PI * 1.1, Math.PI * 1.9); x.stroke();
      [[4, 7], [9, 4.6], [14, 7]].forEach(function (p) { ell(x, p[0], p[1], 1.6, 1.6, '#ffffff'); });
      heart(x, 9, 3, 0.7, '#ff4f8a');
    }, O);
    I.tail = TD.pix(16, 14, function (x) { bow(x, 8, 6, 1.3, '#7ac8ff', '#3a8ad8'); }, O);
    I.mane = TD.pix(16, 16, function (x) { flower(x, 8, 8, 3, '#ffb0d0', '#ffe07a'); }, O);
    I.saddle = TD.pix(14, 12, function (x) { heart(x, 7, 4, 1.5, '#ff4f8a'); rect(x, 4, 4, 2, 1, '#ffd0e0'); }, O);
    I.crown = TD.pix(14, 11, function (x) {
      poly(x, [1, 10, 1, 3, 4, 6, 7, 1, 10, 6, 13, 3, 13, 10], '#ffd24a'); rect(x, 1, 8, 12, 2, '#f2a830');
      ell(x, 7, 7, 1.3, 1.3, '#ff4f8a');
    }, O);
    I.hat = TD.pix(16, 12, function (x) {
      ell(x, 8, 9, 7.5, 2.2, '#2bb3a8'); poly(x, [3, 9, 4, 3, 12, 3, 13, 9], '#2bb3a8'); rect(x, 3, 6, 10, 2, '#ffe07a');
      ell(x, 12, 4, 1.6, 1.6, '#ff86b4');
    }, O);
    I.cookie = TD.pix(14, 14, function (x) { ell(x, 7, 7, 6, 6, '#d8a060'); ell(x, 6, 6, 4.5, 4.5, '#e8b878'); [[5, 5], [9, 6], [6, 9], [9, 9]].forEach(function (p) { rect(x, p[0], p[1], 1.5, 1.5, '#7a4a2a'); }); }, O);
    I.charm = TD.pix(12, 16, function (x) {
      rect(x, 2, 4, 8, 11, '#ff86b4'); rect(x, 2, 4, 8, 2, '#e0507e'); rect(x, 5, 0, 2, 4, '#ffd24a');
      ell(x, 4, 10, 2, 1.2, '#ffffff', -0.6); ell(x, 8, 10, 2, 1.2, '#ffffff', 0.6); // はね
    }, O);
    I.star = TD.pix(16, 16, function (x) {
      var pts = [];
      for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 3.2 : 7.2; pts.push(8 + Math.cos(a) * r, 8.5 + Math.sin(a) * r); }
      poly(x, pts, '#ffe07a'); ell(x, 6.5, 6.5, 1.5, 1.5, '#ffffff');
    }, O);
    // ---- 4人につけるかざり（小さめ）----
    D.ribbon = TD.pix(12, 10, function (x) { bow(x, 6, 4, 1.05, '#ff6aa8', '#e0307a'); }, O);
    D.tiara = TD.pix(22, 8, function (x) {
      x.strokeStyle = '#ff86b4'; x.lineWidth = 2; x.beginPath(); x.moveTo(1, 7); x.quadraticCurveTo(10, -1, 21, 5); x.stroke();
      [[5, 4], [10, 2.4], [15, 2.6]].forEach(function (p) { rect(x, p[0], p[1], 1.5, 1.5, '#ffffff'); });
      heart(x, 11, 1.6, 0.55, '#ff4f8a');
    }, { threshold: 100 });
    D.tail = TD.pix(12, 10, function (x) { bow(x, 6, 4, 1.05, '#7ac8ff', '#3a8ad8'); }, O);
    D.flower = TD.pix(9, 9, function (x) { flower(x, 4.5, 4.5, 2.1, '#ff6aa8', '#ffe07a'); }, O);
    D.saddle = TD.pix(10, 9, function (x) { heart(x, 5, 3, 1.1, '#ff4f8a'); rect(x, 3, 3, 1, 1, '#ffd0e0'); }, O);
    D.crown = TD.pix(10, 8, function (x) {
      poly(x, [1, 7, 1, 2, 3, 4, 5, 0.5, 7, 4, 9, 2, 9, 7], '#ffd24a'); rect(x, 1, 6, 8, 1.5, '#f2a830'); rect(x, 4.5, 4.5, 1, 1, '#ff4f8a');
    }, O);
    D.hat = TD.pix(13, 9, function (x) {
      ell(x, 6.5, 7, 6, 1.6, '#2bb3a8'); poly(x, [2.5, 7, 3.5, 2, 9.5, 2, 10.5, 7], '#2bb3a8'); rect(x, 2.8, 4.5, 7.4, 1.5, '#ffe07a');
      rect(x, 9, 2, 2, 2, '#ff86b4');
    }, O);
    S.itemIcon = I; S.decoImg = D;
  };
})();
