/* Arcade · « Soute » (faisceau tracteur) — chargé à la demande par cu-arcade.js
   Un Drake Ironclad Assault, soute arrière ouverte : attrape les caisses à la dérive au faisceau tracteur et ramène-les
   (ou lance-les) dans la soute. Grosse caisse = plus de points, plus lourde, et le faisceau chauffe.
   Les débris coûtent des points. Livraisons rapprochées = combo. En duel, les deux joueurs ont exactement les mêmes caisses (graine commune). */
(function(){
  'use strict';
  var TX = {
    fr:{ score:'Score', time:'Temps', combo:'Combo', heat:'Chaleur', over:'SURCHAUFFE', debris:'Débris !', lost:'Perdue',
      st:['Caisses livrées', 'SCU livrés', 'Meilleur combo'], hold:'SOUTE OUVERTE', beam:'FAISCEAU TRACTEUR', hint:'Maintiens le clic sur une caisse, ramène-la dans la soute', full:'SOUTE PLEINE · DÉCHARGEMENT' },
    en:{ score:'Score', time:'Time', combo:'Combo', heat:'Heat', over:'OVERHEAT', debris:'Debris!', lost:'Lost',
      st:['Crates delivered', 'SCU delivered', 'Best combo'], hold:'BAY OPEN', beam:'TRACTOR BEAM', hint:'Hold the click on a crate, bring it into the hold', full:'HOLD FULL · UNLOADING' }
  };
  var SIZES = [[1, 20, .34], [2, 26, .3], [4, 32, .2], [8, 42, .12], [16, 54, .04]];
  var DUR = 90;
  // l'Ironclad (profil retourné : soute vers la droite) — géométrie en coordonnées du monde
  var SC = 1.7, CX = 45, CY = 300;
  function wx(lx){ return CX - lx * SC; } function wy(ly){ return CY + ly * SC; }
  var REAR = wx(-150), BAY = { x0:wx(-40), x1:REAR, y0:wy(-36), y1:wy(20) };
  var TUR = { x:wx(-92), y:wy(-70) };

  function mulberry(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  (window.CUGames = window.CUGames || {}).soute = function(api){
    var g = api.g, W = api.W, H = api.H, C = api.col, t = TX[api.lang] || TX.fr, P = api.ptr;
    var rng = api.seed != null ? mulberry(api.seed) : Math.random;   // gameplay (même suite en duel) ; Math.random pour le décor
    var S = { time:DUR, score:0, combo:1, comboT:0, bestCombo:1, heat:0, over:false, grab:null, n:0, scu:0, spawnT:0, shake:0, beamOn:false, el:0, fullT:0 };
    var crates = [], parts = [], floats = [], stars = [], stored = [];
    for(var i = 0; i < 90; i++) stars.push({ x:Math.random() * W, y:Math.random() * H, z:Math.random() * .8 + .2 });

    function pick(){ var r = rng(), a = 0; for(var i = 0; i < SIZES.length; i++){ a += SIZES[i][2]; if(r <= a) return SIZES[i]; } return SIZES[0]; }
    function spawn(first){
      var rock = rng() < .14, sz = rock ? [0, 30 + rng() * 14, 0] : pick();
      var c = { x:first ? 420 + rng() * 500 : W + 40, y:50 + rng() * (H - 100), vx:-(18 + rng() * 38), vy:(rng() - .5) * 26,
        a:rng() * 6.28, va:(rng() - .5) * 1.2, s:sz[1], scu:sz[0], rock:rock, m:rock ? 2.6 : Math.sqrt(sz[0] || 1) + .4, pts:[] };
      if(rock){ var n = 9; for(var k = 0; k < n; k++){ var ang = k / n * 6.283, rr = c.s / 2 * (.72 + rng() * .4); c.pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]); } }
      crates.push(c);
    }
    for(var j = 0; j < 6; j++) spawn(true);

    function burst(x, y, col, n, sp){ for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = (Math.random() * .8 + .2) * (sp || 160); parts.push({ x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:.6 + Math.random() * .5, c:col }); } }
    function float(x, y, txt, col){ floats.push({ x:x, y:y, t:txt, c:col, l:1.1 }); }
    function inBay(c){ return c.x < BAY.x1 + 6 && c.x > BAY.x0 && c.y > BAY.y0 - 8 && c.y < BAY.y1 + 8; }
    // la coque arrière (hors ouverture de la soute) repousse les caisses
    function hull(c){
      var r = c.s / 2;
      var edge = c.y < BAY.y0 && c.y > wy(-52) - c.s / 2 ? REAR + 44 : REAR + 4;   // réacteur en haut, rampe en bas
      if(c.x - r < edge && (c.y < BAY.y0 - 4 || c.y > BAY.y1 + 4) && c.y > wy(-78) - r && c.y < wy(48) + r){ c.x = edge + r; c.vx = Math.abs(c.vx) * .5 + 8; }
    }
    function store(c){ stored.push(c.s); var tot = stored.reduce(function(s, x){ return s + x * x; }, 0); if(tot > (BAY.x1 - BAY.x0 - 10) * (BAY.y1 - BAY.y0 - 10) * .55){ stored = []; S.fullT = 1.6; } }

    function update(dt){
      S.time -= dt; S.el += dt;
      if(S.time <= 0){ S.time = 0; api.end(S.score, [[t.st[0], S.n], [t.st[1], S.scu], [t.st[2], '×' + S.bestCombo]]); return; }
      S.spawnT -= dt;
      if(S.spawnT <= 0 && crates.length < 11){ spawn(false); S.spawnT = .7 + rng() * .9 - Math.min(.4, S.el / DUR * .4); }
      if(S.comboT > 0){ S.comboT -= dt; if(S.comboT <= 0) S.combo = 1; }
      if(S.fullT > 0) S.fullT -= dt;
      // faisceau
      var want = P.down && P.inside;
      if(S.over){ want = false; if(S.heat <= 30) S.over = false; }
      S.beamOn = want;
      if(want && !S.grab){
        var best = null, bd = 1e9;
        crates.forEach(function(c){ var dx = c.x - P.x, dy = c.y - P.y, dd = Math.sqrt(dx * dx + dy * dy); if(dd < c.s * .8 + 26 && dd < bd){ bd = dd; best = c; } });
        if(best){ S.grab = best; best.held = true; api.sfx('grab'); }
      }
      if(!want && S.grab){ S.grab.held = false; S.grab = null; }
      S.heat += (S.grab ? 9 + S.grab.m * 7 : want ? 6 : -34) * dt;
      if(S.heat >= 100){ S.heat = 100; S.over = true; if(S.grab){ S.grab.held = false; S.grab = null; } api.sfx('warn'); }
      S.heat = Math.max(0, S.heat);
      // physique
      crates.forEach(function(c){
        if(c.held){ var k = 26 / c.m, dmp = 5.5; c.vx += ((P.x - c.x) * k - c.vx * dmp) * dt; c.vy += ((P.y - c.y) * k - c.vy * dmp) * dt; c.va *= Math.pow(.2, dt); }
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
        if(c.y < c.s / 2){ c.y = c.s / 2; c.vy = Math.abs(c.vy) * .5; } if(c.y > H - c.s / 2){ c.y = H - c.s / 2; c.vy = -Math.abs(c.vy) * .5; }
        hull(c);
      });
      for(var i = 0; i < crates.length; i++) for(var k2 = i + 1; k2 < crates.length; k2++){
        var a = crates[i], b = crates[k2], dx = b.x - a.x, dy = b.y - a.y, r = (a.s + b.s) * .45, dd = dx * dx + dy * dy;
        if(dd > 0 && dd < r * r){ var dist = Math.sqrt(dd), nx = dx / dist, ny = dy / dist, ov = (r - dist) / 2, mt = a.m + b.m;
          a.x -= nx * ov * b.m / mt * 2; a.y -= ny * ov * b.m / mt * 2; b.x += nx * ov * a.m / mt * 2; b.y += ny * ov * a.m / mt * 2;
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if(rv < 0){ var imp = -1.6 * rv / mt; a.vx -= imp * b.m * nx; a.vy -= imp * b.m * ny; b.vx += imp * a.m * nx; b.vy += imp * a.m * ny; a.va += (Math.random() - .5); b.va += (Math.random() - .5); } }
      }
      for(var q = crates.length - 1; q >= 0; q--){
        var c = crates[q];
        if(inBay(c)){
          crates.splice(q, 1); if(S.grab === c) S.grab = null;
          if(c.rock){ S.score = Math.max(0, S.score - 300); S.combo = 1; S.comboT = 0; float(c.x + 30, c.y - 20, t.debris + ' −300', C.bad); burst(c.x, c.y, C.bad, 18); S.shake = .25; api.sfx('hurt'); continue; }
          var pts = c.scu * 100 * S.combo; S.score += pts; S.n++; S.scu += c.scu; store(c);
          float(REAR + 20, c.y - 16, '+' + pts + (S.combo > 1 ? '  ×' + S.combo : ''), S.combo > 1 ? C.accent : C.ok);
          burst(REAR, c.y, C.ok, 14, 120);
          if(S.comboT > 0) S.combo = Math.min(8, S.combo + 1);
          S.comboT = 2.6; S.bestCombo = Math.max(S.bestCombo, S.combo);
          api.sfx('score');
          continue;
        }
        if(c.x < -80 || c.x > W + 160){ crates.splice(q, 1); if(S.grab === c) S.grab = null; }
      }
      parts.forEach(function(p){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.l -= dt; }); parts = parts.filter(function(p){ return p.l > 0; });
      floats.forEach(function(f){ f.y -= 34 * dt; f.l -= dt; }); floats = floats.filter(function(f){ return f.l > 0; });
      stars.forEach(function(s){ s.x -= s.z * 14 * dt; if(s.x < 0) s.x += W; });
      if(S.shake > 0) S.shake -= dt;
      api.score(S.score);
      api.hud([{ k:t.score, v:fmt(S.score) }, { k:t.time, v:clock(S.time), tone:S.time < 10 ? 'bad' : '' }, { k:t.combo, v:'×' + S.combo, tone:S.combo > 1 ? 'accent' : '' },
        { k:t.heat, v:S.over ? t.over : Math.round(S.heat) + ' %', tone:S.over || S.heat > 75 ? 'bad' : '' }]);
    }

    function draw(){
      g.save();
      if(S.shake > 0 && !api.reduced) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
      g.fillStyle = C.bg; g.fillRect(-10, -10, W + 20, H + 20);
      stars.forEach(function(s){ g.globalAlpha = .25 + s.z * .5; g.fillStyle = C.text2; g.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6); });
      g.globalAlpha = .3; g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath();
      for(var x = 0; x <= W; x += 80){ g.moveTo(x + .5, 0); g.lineTo(x + .5, H); } for(var y = 0; y <= H; y += 80){ g.moveTo(0, y + .5); g.lineTo(W, y + .5); } g.stroke(); g.globalAlpha = 1;
      // halo de la soute
      var hg = g.createLinearGradient(REAR + 120, 0, REAR, 0); hg.addColorStop(0, C.a('ok', 0)); hg.addColorStop(1, C.a('ok', .12));
      g.fillStyle = hg; g.fillRect(REAR, BAY.y0 - 10, 120, BAY.y1 - BAY.y0 + 20);
      // l'Ironclad
      g.save(); g.translate(CX, CY); g.scale(-SC, SC); api.ship('ironclad', { bay:true, flip:true, t:S.el }); g.restore();
      // caisses rangées dans la soute
      var bx = BAY.x0 + 8, by = BAY.y1 - 4, rowH = 0;
      g.lineWidth = 1;
      stored.forEach(function(sz){ var s2 = Math.max(9, sz * .55); if(bx + s2 > BAY.x1 - 4){ bx = BAY.x0 + 8; by -= rowH + 2; rowH = 0; } if(by - s2 < BAY.y0 + 2) return;
        g.fillStyle = C.a('ok', .16); g.strokeStyle = C.a('ok', .7); g.fillRect(bx, by - s2, s2, s2); g.strokeRect(bx + .5, by - s2 + .5, s2 - 1, s2 - 1); bx += s2 + 2; rowH = Math.max(rowH, s2); });
      g.fillStyle = C.ok; g.font = api.font(13, 'hud'); g.textAlign = 'left'; g.fillText(S.fullT > 0 ? t.full : t.hold, BAY.x0 + 8, BAY.y0 - 10);
      g.fillStyle = C.a('text', .7); g.font = api.font(11, 'mono'); g.fillText('IRONCLAD ASSAULT · ' + S.scu + ' SCU', 14, 26);
      // faisceau
      if(S.beamOn){
        var tx = S.grab ? S.grab.x : P.x, ty = S.grab ? S.grab.y : P.y, ang = Math.atan2(ty - TUR.y, tx - TUR.x), len = Math.hypot(tx - TUR.x, ty - TUR.y), wdt = S.grab ? S.grab.s * .55 : 14;
        g.save(); g.translate(TUR.x, TUR.y); g.rotate(ang);
        var bg2 = g.createLinearGradient(0, 0, len, 0); bg2.addColorStop(0, C.a('info', .55)); bg2.addColorStop(1, C.a('info', S.grab ? .25 : .06));
        g.fillStyle = bg2; g.beginPath(); g.moveTo(0, -4); g.lineTo(len, -wdt); g.lineTo(len, wdt); g.lineTo(0, 4); g.closePath(); g.fill();
        g.strokeStyle = C.a('info', .8); g.lineWidth = 1; g.setLineDash([3, 7]); g.lineDashOffset = -S.el * 50; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke(); g.setLineDash([]);
        g.restore();
      }
      // tourelle du faisceau (suit la visée)
      var ta = Math.atan2(P.y - TUR.y, P.x - TUR.x);
      g.save(); g.translate(TUR.x, TUR.y); g.fillStyle = C.bg2; g.strokeStyle = C.info; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 9, 0, 6.283); g.fill(); g.stroke();
      g.rotate(ta); g.beginPath(); g.moveTo(6, -3); g.lineTo(18, -3); g.lineTo(18, 3); g.lineTo(6, 3); g.stroke(); g.restore();
      // caisses
      crates.forEach(function(c){
        g.save(); g.translate(c.x, c.y); g.rotate(c.a);
        if(c.rock){
          g.fillStyle = C.bg2; g.strokeStyle = C.a('bad', .9); g.lineWidth = 1.6; g.beginPath(); c.pts.forEach(function(p, i){ if(i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); g.stroke();
        } else {
          var h = c.s / 2, col = c.held ? C.info : C.accent;
          g.fillStyle = C.bg2; g.fillRect(-h, -h, c.s, c.s);
          g.strokeStyle = col; g.lineWidth = c.held ? 2 : 1.4; g.strokeRect(-h, -h, c.s, c.s);
          g.globalAlpha = .45; g.beginPath(); g.moveTo(-h, -h * .3); g.lineTo(h, -h * .3); g.moveTo(-h, h * .3); g.lineTo(h, h * .3); g.stroke(); g.globalAlpha = 1;
          g.rotate(-c.a); g.fillStyle = C.text; g.font = api.font(Math.max(10, c.s * .32), 'mono', 600); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.scu, 0, 1); g.textBaseline = 'alphabetic';
        }
        g.restore();
      });
      parts.forEach(function(p){ g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.fillRect(p.x, p.y, 2.5, 2.5); }); g.globalAlpha = 1;
      floats.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 1.6); g.fillStyle = f.c; g.font = api.font(18, 'hud'); g.textAlign = 'left'; g.fillText(f.t, f.x, f.y); }); g.globalAlpha = 1;
      if(P.inside && !P.touch){ g.strokeStyle = S.over ? C.bad : C.info; g.lineWidth = 1.5; g.beginPath(); g.arc(P.x, P.y, 12, 0, 6.283); g.moveTo(P.x - 18, P.y); g.lineTo(P.x - 8, P.y); g.moveTo(P.x + 8, P.y); g.lineTo(P.x + 18, P.y); g.moveTo(P.x, P.y - 18); g.lineTo(P.x, P.y - 8); g.moveTo(P.x, P.y + 8); g.lineTo(P.x, P.y + 18); g.stroke(); }
      // jauge de chaleur à côté de la tourelle
      g.fillStyle = S.over ? C.bad : C.a('info', .85); g.font = api.font(10, 'mono'); g.textAlign = 'left'; g.fillText(S.over ? t.over : t.beam, 14, 46);
      g.fillStyle = C.line2; g.fillRect(14, 52, 150, 4); g.fillStyle = S.over || S.heat > 75 ? C.bad : C.info; g.fillRect(14, 52, 150 * S.heat / 100, 4);
      if(S.el < 6 && !S.n){ g.globalAlpha = Math.max(0, 1 - S.el / 6); g.fillStyle = C.text2; g.font = api.font(16, 'body', 500); g.textAlign = 'center'; g.fillText(t.hint, W / 2 + 120, H - 28); g.globalAlpha = 1; }
      g.restore();
    }
    function clock(s){ s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    return { update:update, draw:draw, _s:S };   // _s : lecture pour les tests locaux
  };
})();
