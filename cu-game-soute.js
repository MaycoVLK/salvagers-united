/* Arcade · « Soute » (faisceau tracteur) — chargé à la demande par cu-arcade.js
   Attrape les caisses à la dérive au faisceau tracteur et ramène-les dans la soute (on peut aussi les lancer).
   Plus la caisse est grosse, plus elle rapporte, plus elle est lourde et plus le faisceau chauffe.
   Les débris ne se livrent pas : ils coûtent des points. Livraisons rapprochées = combo. */
(function(){
  'use strict';
  var TX = {
    fr:{ score:'Score', time:'Temps', combo:'Combo', heat:'Chaleur', over:'SURCHAUFFE', debris:'Débris !', lost:'Perdue',
      st:[['Caisses livrées', 0], ['SCU livrés', 0], ['Meilleur combo', 0]], hold:'SOUTE', hint:'Maintiens le clic sur une caisse' },
    en:{ score:'Score', time:'Time', combo:'Combo', heat:'Heat', over:'OVERHEAT', debris:'Debris!', lost:'Lost',
      st:[['Crates delivered', 0], ['SCU delivered', 0], ['Best combo', 0]], hold:'HOLD', hint:'Hold the click on a crate' }
  };
  var SIZES = [[1, 20, .34], [2, 26, .3], [4, 32, .2], [8, 42, .12], [16, 54, .04]];
  var DUR = 90;

  (window.CUGames = window.CUGames || {}).soute = function(api){
    var g = api.g, W = api.W, H = api.H, C = api.col, t = TX[api.lang] || TX.fr, P = api.ptr;
    var HOLD = { x:0, y:318, w:176, h:222 };
    var TUR = { x:176, y:282 };
    var S = { time:DUR, score:0, combo:1, comboT:0, bestCombo:1, heat:0, over:false, grab:null, n:0, scu:0, spawnT:0, shake:0, beamOn:false };
    var crates = [], parts = [], floats = [], stars = [];
    for(var i = 0; i < 90; i++) stars.push({ x:Math.random() * W, y:Math.random() * H, z:Math.random() * .8 + .2 });

    function pick(){ var r = Math.random(), a = 0; for(var i = 0; i < SIZES.length; i++){ a += SIZES[i][2]; if(r <= a) return SIZES[i]; } return SIZES[0]; }
    function spawn(first){
      var rock = Math.random() < .14, sz = rock ? [0, 30 + Math.random() * 14, 0] : pick();
      var c = { x:first ? 380 + Math.random() * 540 : W + 40, y:60 + Math.random() * (H - 120), vx:-(18 + Math.random() * 38), vy:(Math.random() - .5) * 26,
        a:Math.random() * 6.28, va:(Math.random() - .5) * 1.2, s:sz[1], scu:sz[0], rock:rock, m:rock ? 2.6 : Math.sqrt(sz[0] || 1) + .4, pts:[] };
      if(rock){ var n = 9; for(var k = 0; k < n; k++){ var ang = k / n * 6.283, rr = c.s / 2 * (.72 + Math.random() * .4); c.pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]); } }
      crates.push(c);
    }
    for(var j = 0; j < 6; j++) spawn(true);

    function burst(x, y, col, n, sp){ for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = (Math.random() * .8 + .2) * (sp || 160); parts.push({ x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:.6 + Math.random() * .5, c:col }); } }
    function float(x, y, txt, col){ floats.push({ x:x, y:y, t:txt, c:col, l:1.1 }); }
    function inHold(c){ return c.x < HOLD.x + HOLD.w - 6 && c.y > HOLD.y + 6 && c.y < HOLD.y + HOLD.h; }

    function update(dt){
      S.time -= dt;
      if(S.time <= 0){ S.time = 0; api.end(S.score, [[t.st[0][0], S.n], [t.st[1][0], S.scu], [t.st[2][0], '×' + S.bestCombo]]); return; }
      S.spawnT -= dt; var live = crates.length;
      if(S.spawnT <= 0 && live < 11){ spawn(false); S.spawnT = .7 + Math.random() * .9 - Math.min(.4, (DUR - S.time) / DUR * .4); }
      if(S.comboT > 0){ S.comboT -= dt; if(S.comboT <= 0) S.combo = 1; }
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
        if(c.held){
          var k = 26 / c.m, dmp = 5.5;
          c.vx += ((P.x - c.x) * k - c.vx * dmp) * dt; c.vy += ((P.y - c.y) * k - c.vy * dmp) * dt;
          c.va *= Math.pow(.2, dt);
        }
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
        if(c.y < c.s / 2){ c.y = c.s / 2; c.vy = Math.abs(c.vy) * .5; } if(c.y > H - c.s / 2){ c.y = H - c.s / 2; c.vy = -Math.abs(c.vy) * .5; }
      });
      // chocs entre caisses (simple : on écarte les cercles)
      for(var i = 0; i < crates.length; i++) for(var k2 = i + 1; k2 < crates.length; k2++){
        var a = crates[i], b = crates[k2], dx = b.x - a.x, dy = b.y - a.y, r = (a.s + b.s) * .45, dd = dx * dx + dy * dy;
        if(dd > 0 && dd < r * r){ var dist = Math.sqrt(dd), nx = dx / dist, ny = dy / dist, ov = (r - dist) / 2, mt = a.m + b.m;
          a.x -= nx * ov * b.m / mt * 2; a.y -= ny * ov * b.m / mt * 2; b.x += nx * ov * a.m / mt * 2; b.y += ny * ov * a.m / mt * 2;
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if(rv < 0){ var imp = -1.6 * rv / mt; a.vx -= imp * b.m * nx; a.vy -= imp * b.m * ny; b.vx += imp * a.m * nx; b.vy += imp * a.m * ny; a.va += (Math.random() - .5); b.va += (Math.random() - .5); } }
      }
      // livraison / pertes
      for(var q = crates.length - 1; q >= 0; q--){
        var c = crates[q];
        if(inHold(c)){
          crates.splice(q, 1); if(S.grab === c) S.grab = null;
          if(c.rock){ S.score = Math.max(0, S.score - 300); S.combo = 1; S.comboT = 0; float(c.x + 30, c.y - 20, t.debris + ' −300', C.bad); burst(c.x, c.y, C.bad, 18); S.shake = .25; api.sfx('hurt'); continue; }
          var pts = c.scu * 100 * S.combo; S.score += pts; S.n++; S.scu += c.scu;
          float(c.x + 34, c.y - 16, '+' + pts + (S.combo > 1 ? '  ×' + S.combo : ''), S.combo > 1 ? C.accent : C.ok);
          burst(c.x, c.y, C.ok, 14, 120);
          S.combo = Math.min(8, S.combo + (S.comboT > 0 ? 1 : 0)); if(S.comboT <= 0) S.combo = Math.max(S.combo, 1);
          S.comboT = 2.6; S.bestCombo = Math.max(S.bestCombo, S.combo);
          api.sfx('score');
          continue;
        }
        if(c.y < HOLD.y - 4 && c.x - c.s / 2 < 196 && c.x > 0){ c.x = 196 + c.s / 2; c.vx = Math.abs(c.vx) * .5 + 6; }   // la coque du vaisseau : on rebondit
        if(c.x < -80 || c.x > W + 160){ if(c.x < -80 && !c.rock) float(40, Math.min(H - 30, Math.max(30, c.y)), t.lost, C.muted); crates.splice(q, 1); if(S.grab === c) S.grab = null; }
      }
      parts.forEach(function(p){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.l -= dt; }); parts = parts.filter(function(p){ return p.l > 0; });
      floats.forEach(function(f){ f.y -= 34 * dt; f.l -= dt; }); floats = floats.filter(function(f){ return f.l > 0; });
      stars.forEach(function(s){ s.x -= s.z * 14 * dt; if(s.x < 0) s.x += W; });
      if(S.shake > 0) S.shake -= dt;
      api.hud([{ k:t.score, v:fmt(S.score) }, { k:t.time, v:clock(S.time), tone:S.time < 10 ? 'bad' : '' }, { k:t.combo, v:'×' + S.combo, tone:S.combo > 1 ? 'accent' : '' },
        { k:t.heat, v:S.over ? t.over : Math.round(S.heat) + ' %', tone:S.over || S.heat > 75 ? 'bad' : '' }]);
    }

    function draw(){
      g.save();
      if(S.shake > 0 && !api.reduced) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
      g.fillStyle = C.bg; g.fillRect(-10, -10, W + 20, H + 20);
      // étoiles + grille
      stars.forEach(function(s){ g.globalAlpha = .25 + s.z * .5; g.fillStyle = C.text2; g.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6); });
      g.globalAlpha = .35; g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath();
      for(var x = 0; x <= W; x += 80){ g.moveTo(x + .5, 0); g.lineTo(x + .5, H); } for(var y = 0; y <= H; y += 80){ g.moveTo(0, y + .5); g.lineTo(W, y + .5); } g.stroke(); g.globalAlpha = 1;
      // vaisseau + soute
      g.strokeStyle = C.accent; g.lineWidth = 2; g.fillStyle = C.bg2;
      g.beginPath(); g.moveTo(0, 40); g.lineTo(120, 70); g.lineTo(176, 150); g.lineTo(196, 282); g.lineTo(176, 318); g.lineTo(0, 318); g.closePath(); g.fill(); g.stroke();
      g.globalAlpha = .5; g.beginPath(); g.moveTo(20, 120); g.lineTo(130, 120); g.moveTo(20, 200); g.lineTo(160, 200); g.stroke(); g.globalAlpha = 1;
      var hg = g.createLinearGradient(HOLD.w, 0, 0, 0); hg.addColorStop(0, C.a('ok', .2)); hg.addColorStop(1, C.a('ok', .02));
      g.fillStyle = hg; g.fillRect(HOLD.x, HOLD.y, HOLD.w, HOLD.h);
      g.strokeStyle = C.ok; g.setLineDash([8, 6]); g.lineDashOffset = -(DUR - S.time) * 20; g.strokeRect(HOLD.x - 2, HOLD.y + .5, HOLD.w, HOLD.h - 1); g.setLineDash([]);
      g.fillStyle = C.ok; g.font = api.font(14, 'hud'); g.textAlign = 'left'; g.fillText(t.hold, 14, HOLD.y + 24);
      g.font = api.font(11, 'mono'); g.globalAlpha = .7; g.fillText('BAY-02 · ' + S.scu + ' SCU', 14, HOLD.y + 42); g.globalAlpha = 1;
      // tourelle
      g.fillStyle = C.accent; g.beginPath(); g.arc(TUR.x, TUR.y, 7, 0, 6.283); g.fill();
      // faisceau
      if(S.beamOn){
        var tx = S.grab ? S.grab.x : P.x, ty = S.grab ? S.grab.y : P.y, ang = Math.atan2(ty - TUR.y, tx - TUR.x), len = Math.hypot(tx - TUR.x, ty - TUR.y), wdt = S.grab ? S.grab.s * .55 : 14;
        g.save(); g.translate(TUR.x, TUR.y); g.rotate(ang);
        var bg2 = g.createLinearGradient(0, 0, len, 0); bg2.addColorStop(0, C.a('info', .55)); bg2.addColorStop(1, C.a('info', S.grab ? .25 : .06));
        g.fillStyle = bg2; g.beginPath(); g.moveTo(0, -4); g.lineTo(len, -wdt); g.lineTo(len, wdt); g.lineTo(0, 4); g.closePath(); g.fill();
        g.strokeStyle = C.a('info', .8); g.lineWidth = 1; g.setLineDash([3, 7]); g.lineDashOffset = -performance.now() / 20; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke(); g.setLineDash([]);
        g.restore();
      }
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
      // particules + textes
      parts.forEach(function(p){ g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.fillRect(p.x, p.y, 2.5, 2.5); }); g.globalAlpha = 1;
      floats.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 1.6); g.fillStyle = f.c; g.font = api.font(18, 'hud'); g.textAlign = 'left'; g.fillText(f.t, f.x, f.y); }); g.globalAlpha = 1;
      // curseur de visée
      if(P.inside && !P.touch){ g.strokeStyle = S.over ? C.bad : C.info; g.lineWidth = 1.5; g.beginPath(); g.arc(P.x, P.y, 12, 0, 6.283); g.moveTo(P.x - 18, P.y); g.lineTo(P.x - 8, P.y); g.moveTo(P.x + 8, P.y); g.lineTo(P.x + 18, P.y); g.moveTo(P.x, P.y - 18); g.lineTo(P.x, P.y - 8); g.moveTo(P.x, P.y + 8); g.lineTo(P.x, P.y + 18); g.stroke(); }
      // jauge de chaleur sous la tourelle
      g.fillStyle = C.line2; g.fillRect(200, 300, 110, 5); g.fillStyle = S.over || S.heat > 75 ? C.bad : C.info; g.fillRect(200, 300, 110 * S.heat / 100, 5);
      if(S.over){ g.fillStyle = C.bad; g.font = api.font(12, 'mono'); g.textAlign = 'left'; g.fillText(t.over, 200, 322); }
      if(DUR - S.time < 5 && !S.n){ g.globalAlpha = Math.max(0, 1 - (DUR - S.time) / 5); g.fillStyle = C.text2; g.font = api.font(16, 'body', 500); g.textAlign = 'center'; g.fillText(t.hint, W / 2 + 90, H - 30); g.globalAlpha = 1; }
      g.restore();
    }
    function clock(s){ s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    return { update:update, draw:draw };
  };
})();
