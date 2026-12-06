/* Arcade · « Soute » (faisceau tracteur) — chargé à la demande par cu-arcade.js
   Vue de dessus : un Drake Ironclad Assault, toit de soute ouvert. Les caisses (et des débris) dérivent depuis le haut
   et le bas de l'écran : attrape-les au faisceau tracteur et dépose-les (ou lance-les) dans la soute.
   Grosse caisse = plus de points, plus lourde, et le faisceau chauffe. Livraisons rapprochées = combo.
   Duel : les deux Ironclad face à face, un de chaque côté, sur le même écran. Deux faisceaux sur la même caisse :
   ça tire chacun de son côté et les deux chauffent plus vite ; le premier en surchauffe lâche la caisse à l'autre.
   Réseau (duel) : l'hôte fait tourner la simulation et envoie l'état ~8 fois / s ; l'invité envoie son curseur ~8 fois / s. */
(function(){
  'use strict';
  var TX = {
    fr:{ score:'Score', time:'Temps', combo:'Combo', heat:'Chaleur', over:'SURCHAUFFE', debris:'Débris !', you:'Toi',
      st:['Caisses livrées', 'SCU livrés', 'Meilleur combo'], hint:'Maintiens le clic sur une caisse, dépose-la dans ta soute', sync:'Synchronisation…', beam:'FAISCEAU', bay:'SOUTE' },
    en:{ score:'Score', time:'Time', combo:'Combo', heat:'Heat', over:'OVERHEAT', debris:'Debris!', you:'You',
      st:['Crates delivered', 'SCU delivered', 'Best combo'], hint:'Hold the click on a crate, drop it in your hold', sync:'Syncing…', beam:'BEAM', bay:'HOLD' }
  };
  var SIZES = [[1, 20, .34], [2, 26, .3], [4, 32, .2], [8, 42, .12], [16, 54, .04]];
  var DUR = 90, SC = .85;
  // deux Ironclad vus de dessus, nez vers le haut : 0 = gauche (toi / l'hôte), 1 = droite (l'adversaire)
  var SHIP = [{ x:95, y:270, side:1 }, { x:865, y:270, side:-1 }];
  // soute : toit ouvert + porte latérale ouverte côté terrain (jusqu'au bord de la coque) → on entre par le haut ou par le flanc
  function bayOf(k){ var s = SHIP[k], a = s.x - s.side * 50 * SC, e = s.x + s.side * 84 * SC; return { x0:Math.min(a, e), x1:Math.max(a, e), y0:s.y - 130 * SC, y1:s.y + 114 * SC }; }
  function turOf(k){ var s = SHIP[k]; return { x:s.x + s.side * 80 * SC, y:s.y - 178 * SC }; }   // en avant de la soute, hors de la porte latérale
  var HULL_W = 92 * SC, HULL_H = 262 * SC;

  function mulberry(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  (window.CUGames = window.CUGames || {}).soute = function(api){
    var g = api.g, W = api.W, H = api.H, C = api.col, t = TX[api.lang] || TX.fr, P = api.ptr, net = api.net || null;
    var role = net ? net.role : 'solo', duel = !!net, me = role === 'guest' ? 1 : 0;
    var rng = api.seed != null ? mulberry(api.seed) : Math.random;
    var S = { time:DUR, el:0, spawnT:0, shake:0, uid:0, sendT:0, got:false };
    function pl(){ return { score:0, combo:1, comboT:0, best:1, heat:0, over:false, grab:null, n:0, scu:0, px:W / 2, py:H / 2, beam:false, stored:[] }; }
    var PL = [pl(), pl()];
    var crates = [], parts = [], floats = [], stars = [], remote = { x:W / 2, y:H / 2, d:false };
    for(var i = 0; i < 90; i++) stars.push({ x:Math.random() * W, y:Math.random() * H, z:Math.random() * .8 + .2 });
    var X0 = duel ? 200 : 210, X1 = duel ? 760 : 900;

    function pick(){ var r = rng(), a = 0; for(var i = 0; i < SIZES.length; i++){ a += SIZES[i][2]; if(r <= a) return SIZES[i]; } return SIZES[0]; }
    function spawn(first){
      var rock = rng() < .14, sz = rock ? [0, 30 + rng() * 14, 0] : pick(), top = rng() < .5;
      var c = { id:++S.uid, x:X0 + 30 + rng() * (X1 - X0 - 60), y:first ? 60 + rng() * (H - 120) : (top ? -40 : H + 40), vx:(rng() - .5) * 30, vy:(top ? 1 : -1) * (22 + rng() * 36),
        a:rng() * 6.28, va:(rng() - .5) * 1.2, s:sz[1], scu:sz[0], rock:rock, m:rock ? 2.6 : Math.sqrt(sz[0] || 1) + .4, pts:[], by:[] };
      if(rock){ var n = 9; for(var k = 0; k < n; k++){ var ang = k / n * 6.283, rr = c.s / 2 * (.72 + rng() * .4); c.pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]); } }
      crates.push(c);
    }
    function burst(x, y, col, n, sp){ for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = (Math.random() * .8 + .2) * (sp || 160); parts.push({ x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:.6 + Math.random() * .5, c:col }); } }
    function float(x, y, txt, col){ floats.push({ x:x, y:y, t:txt, c:col, l:1.1 }); if(role === 'host') S.fq.push([x | 0, y | 0, txt, col === C.bad ? 'bad' : col === C.accent ? 'accent' : 'ok']); }
    S.fq = [];
    function inBay(c, k){ var b = bayOf(k); return c.x > b.x0 - 6 && c.x < b.x1 + 6 && c.y > b.y0 - 6 && c.y < b.y1 + 6; }
    function hull(c, k){
      var s = SHIP[k], r = c.s / 2, hx0 = s.x - HULL_W, hx1 = s.x + HULL_W, hy0 = s.y - HULL_H, hy1 = s.y + HULL_H;
      if(c.x + r < hx0 || c.x - r > hx1 || c.y + r < hy0 || c.y - r > hy1 || inBay(c, k)) return;
      var b = bayOf(k); if(c.y > b.y0 + 2 && c.y < b.y1 - 2) return;   // porte latérale de la soute, côté terrain : les caisses passent
      if(s.side > 0){ c.x = hx1 + r; c.vx = Math.abs(c.vx) * .5 + 6; } else { c.x = hx0 - r; c.vx = -Math.abs(c.vx) * .5 - 6; }
    }
    if(role !== 'guest') for(var j = 0; j < 6; j++) spawn(true);

    // ---------- simulation (solo, ou l'hôte en duel) ----------
    function sim(dt){
      S.time -= dt; S.el += dt;
      if(S.time <= 0){ S.time = 0; return over(); }
      S.spawnT -= dt;
      if(S.spawnT <= 0 && crates.length < (duel ? 13 : 11)){ spawn(false); S.spawnT = (duel ? .55 : .7) + rng() * .9 - Math.min(.35, S.el / DUR * .35); }
      var inputs = [{ x:P.x, y:P.y, d:P.down && P.inside }, duel ? remote : null];
      PL.forEach(function(p, k){
        var inp = inputs[k]; if(!inp){ return; }
        p.px = inp.x; p.py = inp.y;
        if(p.comboT > 0){ p.comboT -= dt; if(p.comboT <= 0) p.combo = 1; }
        var want = inp.d; if(p.over){ want = false; if(p.heat <= 30) p.over = false; }
        p.beam = want;
        if(want && !p.grab){
          var best = null, bd = 1e9;
          crates.forEach(function(c){ var dd = Math.hypot(c.x - inp.x, c.y - inp.y); if(dd < c.s * .8 + 26 && dd < bd){ bd = dd; best = c; } });
          if(best){ p.grab = best; best.by.push(k); if(k === me || !duel) api.sfx('grab'); }
        }
        if(!want && p.grab) release(k);
        var contested = p.grab && p.grab.by.length > 1;
        p.heat += (p.grab ? 9 + p.grab.m * 7 + (contested ? 14 : 0) : want ? 6 : -34) * dt;
        if(p.heat >= 100){ p.heat = 100; p.over = true; release(k); if(k === me || !duel) api.sfx('warn'); }
        p.heat = Math.max(0, p.heat);
      });
      crates.forEach(function(c){
        if(c.by.length){
          c.by.forEach(function(k){ var p = PL[k], kk = 26 / c.m; c.vx += (p.px - c.x) * kk * dt; c.vy += (p.py - c.y) * kk * dt; });
          var dmp = 5.5; c.vx -= c.vx * dmp * dt; c.vy -= c.vy * dmp * dt; c.va *= Math.pow(.2, dt);
          if(c.by.length > 1 && Math.random() < .3) parts.push({ x:c.x + (Math.random() - .5) * c.s, y:c.y + (Math.random() - .5) * c.s, vx:0, vy:0, l:.25, c:C.warn });
        }
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
        hull(c, 0); if(duel) hull(c, 1);
      });
      for(var i = 0; i < crates.length; i++) for(var k2 = i + 1; k2 < crates.length; k2++){
        var a = crates[i], b = crates[k2], dx = b.x - a.x, dy = b.y - a.y, r = (a.s + b.s) * .45, dd = dx * dx + dy * dy;
        if(dd > 0 && dd < r * r){ var dist = Math.sqrt(dd), nx = dx / dist, ny = dy / dist, ov = (r - dist) / 2, mt = a.m + b.m;
          a.x -= nx * ov * b.m / mt * 2; a.y -= ny * ov * b.m / mt * 2; b.x += nx * ov * a.m / mt * 2; b.y += ny * ov * a.m / mt * 2;
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if(rv < 0){ var imp = -1.6 * rv / mt; a.vx -= imp * b.m * nx; a.vy -= imp * b.m * ny; b.vx += imp * a.m * nx; b.vy += imp * a.m * ny; a.va += (Math.random() - .5); b.va += (Math.random() - .5); } }
      }
      for(var q = crates.length - 1; q >= 0; q--){
        var c = crates[q], into = inBay(c, 0) ? 0 : duel && inBay(c, 1) ? 1 : -1;
        if(into >= 0){ deliver(c, into); continue; }
        if(c.y < -90 || c.y > H + 90 || c.x < -90 || c.x > W + 90){ drop(c); }
      }
    }
    function release(k){ var p = PL[k], c = p.grab; if(!c) return; c.by = c.by.filter(function(x){ return x !== k; }); p.grab = null; }
    function drop(c){ c.by.slice().forEach(function(k){ release(k); }); crates.splice(crates.indexOf(c), 1); }
    function deliver(c, k){
      var p = PL[k], b = bayOf(k), fx = SHIP[k].side > 0 ? b.x1 + 14 : b.x0 - 90;
      drop(c);
      if(c.rock){ p.score = Math.max(0, p.score - 300); p.combo = 1; p.comboT = 0; float(fx, c.y, t.debris + ' −300', C.bad); burst(c.x, c.y, C.bad, 18); if(k === me || !duel){ S.shake = .25; api.sfx('hurt'); } return; }
      var pts = c.scu * 100 * p.combo; p.score += pts; p.n++; p.scu += c.scu; p.stored.push(c.s); if(p.stored.length > 24) p.stored.shift();
      float(fx, c.y, '+' + pts + (p.combo > 1 ? ' ×' + p.combo : ''), p.combo > 1 ? C.accent : C.ok);
      burst(c.x, c.y, C.ok, 14, 120);
      if(p.comboT > 0) p.combo = Math.min(8, p.combo + 1);
      p.comboT = 2.6; p.best = Math.max(p.best, p.combo);
      if(k === me || !duel) api.sfx('score');
    }
    function stats(p){ return [[t.st[0], p.n], [t.st[1], p.scu], [t.st[2], '×' + p.best]]; }
    function over(){
      if(S.ended) return; S.ended = true;
      if(role === 'host'){ net.send('e', { a:PL[0].score, b:PL[1].score, sa:stats(PL[0]), sb:stats(PL[1]) }); api.end(PL[0].score, stats(PL[0]), { opp:PL[1].score }); }
      else api.end(PL[0].score, stats(PL[0]));
    }
    // ---------- réseau ----------
    function snap(){
      return { t:Math.round(S.time * 10) / 10, c:crates.map(function(c){ return [c.id, c.x | 0, c.y | 0, Math.round(c.a * 100), c.s | 0, c.scu, c.rock ? 1 : 0, c.by.length]; }),
        p:PL.map(function(p){ return [p.score, p.heat | 0, p.combo, p.over ? 1 : 0, p.px | 0, p.py | 0, p.beam ? 1 : 0, p.grab ? p.grab.id : 0, p.n, p.scu, p.stored.length]; }),
        f:S.fq.splice(0) };
    }
    var view = {};   // invité : caisses lissées
    if(net){
      net.on('p', function(m){ remote.x = m.x; remote.y = m.y; remote.d = !!m.d; });
      net.on('w', function(m){
        S.got = true; S.time = m.t;
        var seen = {};
        m.c.forEach(function(r){ seen[r[0]] = 1; var v = view[r[0]];
          if(!v){ v = view[r[0]] = { id:r[0], x:r[1], y:r[2], a:r[3] / 100, s:r[4], scu:r[5], rock:!!r[6], pts:[] };
            if(v.rock){ for(var k = 0; k < 9; k++){ var ang = k / 9 * 6.283, rr = v.s / 2 * (.8 + (k * 37 % 10) / 30); v.pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]); } } }
          v.tx = r[1]; v.ty = r[2]; v.ta = r[3] / 100; v.held = r[7]; });
        Object.keys(view).forEach(function(id){ if(!seen[id]) delete view[id]; });
        m.p.forEach(function(r, k){ var p = PL[k]; p.score = r[0]; p.heat = r[1]; p.combo = r[2]; p.over = !!r[3]; p.rpx = r[4]; p.rpy = r[5]; p.beam = !!r[6]; p.grabId = r[7]; p.n = r[8]; p.scu = r[9];
          while(p.stored.length < r[10]) p.stored.push(26); while(p.stored.length > r[10]) p.stored.shift(); });
        (m.f || []).forEach(function(f){ floats.push({ x:f[0], y:f[1], t:f[2], c:C[f[3]] || C.ok, l:1.1 }); burst(f[0] + 20, f[1], C[f[3]] || C.ok, 10, 120); if(f[3] === 'bad') api.sfx('hurt'); });
      });
      net.on('e', function(m){ if(role !== 'guest' || S.ended) return; S.ended = true; PL[0].score = m.a; PL[1].score = m.b; api.end(m.b, m.sb || [], { opp:m.a }); });
    }

    function update(dt){
      if(role === 'guest'){
        S.el += dt;
        S.sendT -= dt; if(S.sendT <= 0){ S.sendT = .125; net.send('p', { x:P.x | 0, y:P.y | 0, d:P.down && P.inside ? 1 : 0 }); }
        var kf = Math.min(1, dt * 12);
        Object.keys(view).forEach(function(id){ var v = view[id]; v.x += (v.tx - v.x) * kf; v.y += (v.ty - v.y) * kf; v.a += (v.ta - v.a) * kf; });
        PL.forEach(function(p){ if(p.rpx != null){ p.px += (p.rpx - p.px) * kf; p.py += (p.rpy - p.py) * kf; } });
        PL[1].px = P.x; PL[1].py = P.y;
      } else {
        sim(dt);
        if(role === 'host'){ S.sendT -= dt; if(S.sendT <= 0){ S.sendT = .125; net.send('w', snap()); } }
      }
      fx(dt);
      var my = PL[me];
      api.score(my.score);
      var items = [{ k:t.score, v:fmt(my.score) }, { k:t.time, v:clock(S.time), tone:S.time < 10 ? 'bad' : '' }, { k:t.combo, v:'×' + my.combo, tone:my.combo > 1 ? 'accent' : '' },
        { k:t.heat, v:my.over ? t.over : Math.round(my.heat) + ' %', tone:my.over || my.heat > 75 ? 'bad' : '' }];
      if(duel) items.push({ k:api.oppName ? 'VS ' + api.oppName : 'VS', v:fmt(PL[1 - me].score), tone:PL[1 - me].score > my.score ? 'bad' : 'ok' });
      api.hud(items);
    }
    function fx(dt){
      parts.forEach(function(p){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.l -= dt; }); parts = parts.filter(function(p){ return p.l > 0; });
      floats.forEach(function(f){ f.y -= 34 * dt; f.l -= dt; }); floats = floats.filter(function(f){ return f.l > 0; });
      stars.forEach(function(s){ s.y += s.z * 8 * dt; if(s.y > H) s.y -= H; });
      if(S.shake > 0) S.shake -= dt;
    }

    // ---------- dessin ----------
    function drawShip(k){
      var s = SHIP[k], b = bayOf(k), p = PL[k], col = k === me ? C.accent : C.info;
      var hg = g.createRadialGradient((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 10, (b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, 150); hg.addColorStop(0, C.a('ok', .1)); hg.addColorStop(1, C.a('ok', 0));
      g.fillStyle = hg; g.fillRect(b.x0 - 150, b.y0 - 60, b.x1 - b.x0 + 300, b.y1 - b.y0 + 120);
      g.save(); g.translate(s.x, s.y); g.rotate(-Math.PI / 2); if(s.side < 0) g.scale(1, -1); g.scale(SC, SC);
      api.ship('ironcladTop', { t:S.el, col:col, open:true });
      g.restore();
      // porte latérale ouverte côté terrain (c'est par là que les caisses entrent)
      var ex = s.x + s.side * 84 * SC;
      g.strokeStyle = C.a('ok', .55); g.lineWidth = 2; g.beginPath();
      for(var cy = b.y0 + 30; cy < b.y1 - 10; cy += 40){ var ax = ex + s.side * 26; g.moveTo(ax + s.side * 8, cy - 8); g.lineTo(ax, cy); g.lineTo(ax + s.side * 8, cy + 8); }
      g.stroke();
      // caisses déjà rangées dans la soute
      var ix0 = s.side > 0 ? b.x0 : b.x0 + 34 * SC, ix1 = s.side > 0 ? b.x1 - 34 * SC : b.x1;   // rangement dans la soute, pas dans l'encadrement de la porte
      var bx = ix0 + 4, by = b.y1 - 4, rowH = 0;
      p.stored.forEach(function(sz){ var s2 = Math.max(9, sz * .45); if(bx + s2 > ix1 - 3){ bx = ix0 + 4; by -= rowH + 2; rowH = 0; } if(by - s2 < b.y0 + 2) return;
        g.fillStyle = C.a('ok', .16); g.strokeStyle = C.a('ok', .7); g.lineWidth = 1; g.fillRect(bx, by - s2, s2, s2); g.strokeRect(bx + .5, by - s2 + .5, s2 - 1, s2 - 1); bx += s2 + 2; rowH = Math.max(rowH, s2); });
      // nom + jauge de chaleur sous le vaisseau
      var lx = s.x - 70, ly = s.y + HULL_H + 22;
      g.fillStyle = k === me ? C.text : C.text2; g.font = api.font(12, 'hud'); g.textAlign = 'left';
      g.fillText(duel ? (k === me ? t.you : (api.oppName || '?')).toUpperCase() + ' · ' + fmt(p.score) : 'IRONCLAD ASSAULT', lx, ly);
      g.fillStyle = C.line2; g.fillRect(lx, ly + 6, 140, 4); g.fillStyle = p.over || p.heat > 75 ? C.bad : C.info; g.fillRect(lx, ly + 6, 140 * p.heat / 100, 4);
      g.fillStyle = p.over ? C.bad : C.a('info', .8); g.font = api.font(9, 'mono'); g.fillText(p.over ? t.over : t.beam + ' ' + Math.round(p.heat) + '%', lx, ly + 22);
    }
    function beam(k){
      var p = PL[k]; if(!p.beam) return;
      var tu = turOf(k), tgt = null;
      if(role === 'guest'){ if(p.grabId && view[p.grabId]) tgt = view[p.grabId]; } else tgt = p.grab;
      var tx = tgt ? tgt.x : p.px, ty = tgt ? tgt.y : p.py, ang = Math.atan2(ty - tu.y, tx - tu.x), len = Math.hypot(tx - tu.x, ty - tu.y), wdt = tgt ? tgt.s * .55 : 14, ck = k === me ? 'info' : 'warn';
      g.save(); g.translate(tu.x, tu.y); g.rotate(ang);
      var bg2 = g.createLinearGradient(0, 0, len, 0); bg2.addColorStop(0, C.a(ck, .55)); bg2.addColorStop(1, C.a(ck, tgt ? .25 : .06));
      g.fillStyle = bg2; g.beginPath(); g.moveTo(0, -4); g.lineTo(len, -wdt); g.lineTo(len, wdt); g.lineTo(0, 4); g.closePath(); g.fill();
      g.strokeStyle = C.a(ck, .8); g.lineWidth = 1; g.setLineDash([3, 7]); g.lineDashOffset = -S.el * 50; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke(); g.setLineDash([]);
      g.restore();
    }
    function turret(k){ var tu = turOf(k), p = PL[k], a = Math.atan2(p.py - tu.y, p.px - tu.x), ck = k === me ? C.info : C.warn;
      g.save(); g.translate(tu.x, tu.y); g.fillStyle = C.bg2; g.strokeStyle = ck; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 9, 0, 6.283); g.fill(); g.stroke();
      g.rotate(a); g.beginPath(); g.moveTo(6, -3); g.lineTo(18, -3); g.lineTo(18, 3); g.lineTo(6, 3); g.stroke(); g.restore(); }
    function crate(c, held){
      g.save(); g.translate(c.x, c.y); g.rotate(c.a);
      if(c.rock){ g.fillStyle = C.bg2; g.strokeStyle = C.a('bad', .9); g.lineWidth = 1.6; g.beginPath(); c.pts.forEach(function(p, i){ if(i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); g.fill(); g.stroke(); }
      else {
        var h = c.s / 2, col = held > 1 ? C.warn : held ? C.info : C.accent;
        g.fillStyle = C.bg2; g.fillRect(-h, -h, c.s, c.s); g.strokeStyle = col; g.lineWidth = held ? 2 : 1.4; g.strokeRect(-h, -h, c.s, c.s);
        g.globalAlpha = .45; g.beginPath(); g.moveTo(-h, -h * .3); g.lineTo(h, -h * .3); g.moveTo(-h, h * .3); g.lineTo(h, h * .3); g.stroke(); g.globalAlpha = 1;
        g.rotate(-c.a); g.fillStyle = C.text; g.font = api.font(Math.max(10, c.s * .32), 'mono', 600); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c.scu, 0, 1); g.textBaseline = 'alphabetic';
      }
      g.restore();
    }
    function draw(){
      g.save();
      if(S.shake > 0 && !api.reduced) g.translate((Math.random() - .5) * 8, (Math.random() - .5) * 8);
      g.fillStyle = C.bg; g.fillRect(-10, -10, W + 20, H + 20);
      stars.forEach(function(s){ g.globalAlpha = .25 + s.z * .5; g.fillStyle = C.text2; g.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6); });
      g.globalAlpha = .28; g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath();
      for(var x = 0; x <= W; x += 80){ g.moveTo(x + .5, 0); g.lineTo(x + .5, H); } for(var y = 0; y <= H; y += 80){ g.moveTo(0, y + .5); g.lineTo(W, y + .5); } g.stroke(); g.globalAlpha = 1;
      // flux d'arrivée en haut et en bas
      g.fillStyle = C.a('accent', .05); g.fillRect(X0, 0, X1 - X0, 18); g.fillRect(X0, H - 18, X1 - X0, 18);
      drawShip(0); if(duel) drawShip(1);
      if(role === 'guest'){ Object.keys(view).forEach(function(id){ crate(view[id], view[id].held); }); }
      else crates.forEach(function(c){ crate(c, c.by.length); });
      beam(0); if(duel) beam(1);
      turret(0); if(duel) turret(1);
      parts.forEach(function(p){ g.globalAlpha = Math.max(0, p.l); g.fillStyle = p.c; g.fillRect(p.x, p.y, 2.5, 2.5); }); g.globalAlpha = 1;
      floats.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 1.6); g.fillStyle = f.c; g.font = api.font(18, 'hud'); g.textAlign = 'left'; g.fillText(f.t, f.x, f.y); }); g.globalAlpha = 1;
      var me2 = PL[me];
      if(P.inside){ g.strokeStyle = me2.over ? C.bad : C.info; g.lineWidth = 1.5; g.beginPath(); g.arc(P.x, P.y, 12, 0, 6.283); g.moveTo(P.x - 18, P.y); g.lineTo(P.x - 8, P.y); g.moveTo(P.x + 8, P.y); g.lineTo(P.x + 18, P.y); g.moveTo(P.x, P.y - 18); g.lineTo(P.x, P.y - 8); g.moveTo(P.x, P.y + 8); g.lineTo(P.x, P.y + 18); g.stroke(); }
      if(duel && PL[1 - me].px != null){ var o = PL[1 - me]; g.strokeStyle = C.a('warn', .7); g.lineWidth = 1.2; g.beginPath(); g.arc(o.px, o.py, 10, 0, 6.283); g.stroke(); }
      if(role === 'guest' && !S.got){ g.fillStyle = C.text2; g.font = api.font(18, 'hud'); g.textAlign = 'center'; g.fillText(t.sync, W / 2, H / 2); }
      else if(S.el < 6 && !me2.n){ g.globalAlpha = Math.max(0, 1 - S.el / 6); g.fillStyle = C.text2; g.font = api.font(15, 'body', 500); g.textAlign = 'center'; g.fillText(t.hint, (X0 + X1) / 2, H / 2); g.globalAlpha = 1; }
      g.restore();
    }
    function clock(s){ s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    return { update:update, draw:draw, vsHud:true, _s:S, _pl:PL, _c:crates };   // _s / _pl : lecture pour les tests locaux
  };
})();
