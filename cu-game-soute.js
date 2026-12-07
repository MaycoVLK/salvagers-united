/* Arcade · « Soute » (faisceau tracteur) — chargé à la demande par cu-arcade.js
   Vue de dessus : un Drake Ironclad Assault, toit de soute ouvert. Les caisses (et des débris) dérivent depuis le haut
   et le bas de l'écran : attrape-les au faisceau tracteur et dépose-les (ou lance-les) dans la soute.
   Grosse caisse = plus de points, plus lourde, et le faisceau chauffe. Livraisons rapprochées = combo.
   Duel : les deux Ironclad face à face, un de chaque côté, sur le même écran. Deux faisceaux sur la même caisse :
   ça tire chacun de son côté et les deux chauffent plus vite ; le premier en surchauffe lâche la caisse à l'autre.
   Réseau (duel) : l'hôte fait tourner la simulation et envoie l'état, l'invité son curseur : 15 fois / s en connexion directe
   entre les deux joueurs (WebRTC), 8 fois / s en repli par le canal Supabase.
   Rendu (même matière qu'Assaut au sol, kit commun api.kit) : décor précalculé (nébuleuses, géante gazeuse, station),
   caisses et débris précalculés en sprites éclairés, faisceau tracteur et lumières en additif, particules en réserve bornée. */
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
    var KIT = api.kit, SP = KIT.SP, FXP = KIT.pool(420), LTS = KIT.lights(), mix = KIT.mix, rgb = KIT.rgb;
    var crates = [], floats = [], stars = [], remote = { x:W / 2, y:H / 2, d:false }, bayF = [0, 0], sfxT = 0;
    for(var i = 0; i < 70; i++) stars.push({ x:Math.random() * W, y:Math.random() * H, z:Math.random() * .8 + .2 });
    var X0 = duel ? 200 : 210, X1 = duel ? 760 : 900;
    var CR = {}, LBL = [], BG = backdrop(), VIG = KIT.vignette(.62);

    function pick(){ var r = rng(), a = 0; for(var i = 0; i < SIZES.length; i++){ a += SIZES[i][2]; if(r <= a) return SIZES[i]; } return SIZES[0]; }
    function spawn(first){
      var rock = rng() < .14, sz = rock ? [0, 30 + rng() * 14, 0] : pick(), top = rng() < .5;
      var c = { id:++S.uid, x:X0 + 30 + rng() * (X1 - X0 - 60), y:first ? 60 + rng() * (H - 120) : (top ? -40 : H + 40), vx:(rng() - .5) * 30, vy:(top ? 1 : -1) * (22 + rng() * 36),
        a:rng() * 6.28, va:(rng() - .5) * 1.2, s:sz[1], scu:sz[0], rock:rock, m:rock ? 2.6 : Math.sqrt(sz[0] || 1) + .4, pts:[], by:[] };
      if(rock){ var n = 9; for(var k = 0; k < n; k++){ var ang = k / n * 6.283, rr = c.s / 2 * (.72 + rng() * .4); c.pts.push([Math.cos(ang) * rr, Math.sin(ang) * rr]); } }
      crates.push(c);
    }
    function burst(x, y, k, n, sp){ for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = (Math.random() * .8 + .2) * (sp || 160); FXP.add(i % 3 ? { k:'dot', x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, s:4 + Math.random() * 5, l:.5 + Math.random() * .5, dr:.93, c:k } : { k:'spark', x:x, y:y, vx:Math.cos(a) * v * 1.6, vy:Math.sin(a) * v * 1.6, l:.35 + Math.random() * .3, dr:.92, c:k }); } }
    function float(x, y, txt, k, big){ floats.push({ x:x, y:y, t:txt, c:k, l:1.2, big:big }); if(role === 'host') S.fq.push([x | 0, y | 0, txt, k, big ? 1 : 0]); }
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
          if(best){ p.grab = best; best.by.push(k); if(k === me || !duel) api.sfx('grab', { x:best.x, p:1.2 - Math.min(.5, best.m * .12) }); }
        }
        if(!want && p.grab) release(k);
        var contested = p.grab && p.grab.by.length > 1;
        p.heat += (p.grab ? 9 + p.grab.m * 7 + (contested ? 14 : 0) : want ? 6 : -34) * dt;
        if(p.heat >= 100){ p.heat = 100; p.over = true; release(k); var tu0 = turOf(k); for(var sm = 0; sm < 10; sm++) FXP.add({ k:'smoke', x:tu0.x, y:tu0.y, vx:(Math.random() - .5) * 60, vy:-20 - Math.random() * 50, s:6, gs:22, l:1.2 + Math.random(), dr:.96, a:.7 }); burst(tu0.x, tu0.y, 'bad', 10, 120); if(k === me || !duel) api.sfx('overheat'); }
        p.heat = Math.max(0, p.heat);
      });
      crates.forEach(function(c){
        if(c.by.length){
          c.by.forEach(function(k){ var p = PL[k], kk = 26 / c.m; c.vx += (p.px - c.x) * kk * dt; c.vy += (p.py - c.y) * kk * dt; });
          var dmp = 5.5; c.vx -= c.vx * dmp * dt; c.vy -= c.vy * dmp * dt; c.va *= Math.pow(.2, dt);
          if(c.by.length > 1 && Math.random() < .4) FXP.add({ k:'spark', x:c.x + (Math.random() - .5) * c.s, y:c.y + (Math.random() - .5) * c.s, vx:(Math.random() - .5) * 300, vy:(Math.random() - .5) * 300, l:.25, c:'warn' });
        }
        c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.va * dt;
        hull(c, 0); if(duel) hull(c, 1);
      });
      for(var i = 0; i < crates.length; i++) for(var k2 = i + 1; k2 < crates.length; k2++){
        var a = crates[i], b = crates[k2], dx = b.x - a.x, dy = b.y - a.y, r = (a.s + b.s) * .45, dd = dx * dx + dy * dy;
        if(dd > 0 && dd < r * r){ var dist = Math.sqrt(dd), nx = dx / dist, ny = dy / dist, ov = (r - dist) / 2, mt = a.m + b.m;
          a.x -= nx * ov * b.m / mt * 2; a.y -= ny * ov * b.m / mt * 2; b.x += nx * ov * a.m / mt * 2; b.y += ny * ov * a.m / mt * 2;
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if(rv < -40 && S.el - sfxT > .08){ sfxT = S.el; api.sfx('clank', { x:(a.x + b.x) / 2, v:Math.min(1, -rv / 160), p:a.rock || b.rock ? .7 : 1 }); FXP.add({ k:'flash', x:a.x + nx * a.s * .45, y:a.y + ny * a.s * .45, s:26, l:.12, c:'warn' }); } if(rv < 0){ var imp = -1.6 * rv / mt; a.vx -= imp * b.m * nx; a.vy -= imp * b.m * ny; b.vx += imp * a.m * nx; b.vy += imp * a.m * ny; a.va += (Math.random() - .5); b.va += (Math.random() - .5); } }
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
      if(c.rock){ p.score = Math.max(0, p.score - 300); p.combo = 1; p.comboT = 0; float(fx, c.y, t.debris + ' −300', 'bad'); FXP.boom(c.x, c.y, 16, 'bad'); bayF[k] = -1; if(k === me || !duel){ S.shake = .35; api.sfx('debris', { x:c.x }); } return; }
      var pts = c.scu * 100 * p.combo; p.score += pts; p.n++; p.scu += c.scu; p.stored.push(c.s); if(p.stored.length > 24) p.stored.shift();
      float(fx, c.y, '+' + pts + (p.combo > 1 ? ' ×' + p.combo : ''), p.combo > 1 ? 'accent' : 'ok', p.combo > 2);
      burst(c.x, c.y, 'ok', 16 + c.scu, 140); FXP.add({ k:'flash', x:c.x, y:c.y, s:90 + c.scu * 6, l:.25, c:'ok' }); FXP.add({ k:'ring', x:c.x, y:c.y, s:c.s * .4, vs:220, l:.45, c:'ok' }); bayF[k] = 1;
      if(p.comboT > 0) p.combo = Math.min(8, p.combo + 1);
      p.comboT = 2.6; p.best = Math.max(p.best, p.combo);
      if(k === me || !duel) api.sfx('score', { x:c.x, p:1 + (p.combo - 1) * .07 });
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
        (m.f || []).forEach(function(f){ floats.push({ x:f[0], y:f[1], t:f[2], c:f[3], l:1.2, big:!!f[4] }); burst(f[0] + 20, f[1], f[3], 12, 140); if(f[3] === 'bad') api.sfx('debris', { x:f[0] }); });
      });
      net.on('e', function(m){ if(role !== 'guest' || S.ended) return; S.ended = true; PL[0].score = m.a; PL[1].score = m.b; api.end(m.b, m.sb || [], { opp:m.a }); });
    }

    // en direct entre les deux joueurs : 15 envois / s (plus fluide) ; en repli par Supabase : 8 / s
    function rate(){ return net && net.fast && net.fast() ? 1 / 15 : .125; }
    function update(dt){
      if(role === 'guest'){
        S.el += dt;
        S.sendT -= dt; if(S.sendT <= 0){ S.sendT = rate(); net.send('p', { x:P.x | 0, y:P.y | 0, d:P.down && P.inside ? 1 : 0 }); }
        var kf = Math.min(1, dt * 12);
        Object.keys(view).forEach(function(id){ var v = view[id]; v.x += (v.tx - v.x) * kf; v.y += (v.ty - v.y) * kf; v.a += (v.ta - v.a) * kf; });
        PL.forEach(function(p){ if(p.rpx != null){ p.px += (p.rpx - p.px) * kf; p.py += (p.rpy - p.py) * kf; } });
        PL[1].px = P.x; PL[1].py = P.y;
      } else {
        sim(dt);
        if(role === 'host'){ S.sendT -= dt; if(S.sendT <= 0){ S.sendT = rate(); net.send('w', snap()); } }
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
      FXP.step(dt);
      floats.forEach(function(f){ f.y -= 34 * dt; f.l -= dt; }); floats = floats.filter(function(f){ return f.l > 0; });
      stars.forEach(function(s){ s.y += s.z * 8 * dt; if(s.y > H) s.y -= H; });
      if(S.shake > 0) S.shake -= dt;
      for(var k = 0; k < 2; k++) bayF[k] += (0 - bayF[k]) * Math.min(1, dt * 3);
      // faisceau : particules aspirées le long du rayon, vers l'émetteur
      PL.forEach(function(p, k){ if(!p.beam || (k && !duel)) return; var tu = turOf(k), tg = beamTarget(k), tx = tg ? tg.x : p.px, ty = tg ? tg.y : p.py;
        if(Math.random() < dt * (tg ? 40 : 14)){ var f = Math.random(), sp = (tg ? 1.6 : 1) * 2; FXP.add({ k:'dot', x:tx + (Math.random() - .5) * (tg ? tg.s : 16), y:ty + (Math.random() - .5) * (tg ? tg.s : 16), vx:(tu.x - tx) * sp * (.6 + f * .5), vy:(tu.y - ty) * sp * (.6 + f * .5), s:3 + Math.random() * 3, l:.45, c:k === me ? 'info' : 'warn' }); } });
      // son : bourdonnement du faisceau, plus aigu quand il chauffe, plus grave sous une grosse caisse
      var my = PL[me];
      if(my.beam){ var gm = beamTarget(me); api.loop('beam', 'beam', gm ? .09 + Math.min(.06, gm.s / 900) : .045, 70 + my.heat * 1.1 - (gm ? gm.s * .3 : 0), my.px); }
      if(S.time < 10.5 && S.time > 0 && Math.ceil(S.time) !== S.tk){ S.tk = Math.ceil(S.time); api.sfx('tick', { p:S.time < 4 ? 1.3 : 1 }); }
    }
    function beamTarget(k){ var p = PL[k]; return role === 'guest' ? (p.grabId && view[p.grabId]) || null : p.grab; }

    // ---------- dessin ----------
    // décor précalculé une fois : fond, nébuleuses, étoiles fixes, limbe d'une géante gazeuse, station lointaine, quadrillage tactique
    function backdrop(){
      var c = KIT.cnv(W, H), x = c.getContext('2d'), r = mulberry(api.seed != null ? api.seed + 3 : 77);
      var gr = x.createRadialGradient(W / 2, H * .42, 40, W / 2, H * .5, W * .75); gr.addColorStop(0, mix('bg', 'accent', .07)); gr.addColorStop(.6, mix('bg', 'info', .03)); gr.addColorStop(1, mix('bg', 'bg', 0));
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
      KIT.nebula(x, W * .26, H * .18, 260, 110, 'info', 9, .05, r);
      KIT.nebula(x, W * .8, H * .28, 280, 150, 'bad', 10, .06, r);
      KIT.nebula(x, W * .52, H * .5, 340, 130, 'accent', 8, .035, r);
      for(var i = 0; i < 380; i++){ var z = r(), sz = z > .97 ? 2 : 1; x.fillStyle = 'rgba(' + rgb(z > .95 ? 'info' : 'text') + ',' + (.07 + z * .5) + ')'; x.fillRect(r() * W, r() * H, sz, sz); }
      // géante gazeuse : on survole son limbe (bas de l'écran)
      var px = W * .6, py = H + 540, pr = 610;
      x.save(); x.beginPath(); x.arc(px, py, pr, 0, 6.283); x.clip();
      var pg = x.createLinearGradient(0, py - pr, 0, py - pr + 170); pg.addColorStop(0, mix('bg2', 'accent', .36)); pg.addColorStop(1, mix('bg', 'bad', .2)); x.fillStyle = pg; x.fillRect(px - pr, py - pr, pr * 2, pr);
      for(var b = 0; b < 18; b++){ var rr = pr - 6 - b * 8 - r() * 4; x.globalAlpha = .07 + r() * .12; x.strokeStyle = b % 3 ? mix('bg', 'accent', .55) : mix('bg', 'bad', .5); x.lineWidth = 2 + r() * 5; x.beginPath(); x.arc(px, py, rr, 0, 6.283); x.stroke(); }
      x.globalAlpha = 1; var tm = x.createLinearGradient(px - pr, 0, px + pr, 0); tm.addColorStop(0, 'rgba(0,0,0,.85)'); tm.addColorStop(.32, 'rgba(0,0,0,.45)'); tm.addColorStop(.55, 'rgba(0,0,0,.06)'); tm.addColorStop(.8, 'rgba(0,0,0,.3)'); tm.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = tm; x.fillRect(px - pr, py - pr, pr * 2, pr);
      x.restore();
      var at = x.createRadialGradient(px, py, pr * .985, px, py, pr * 1.07); at.addColorStop(0, 'rgba(' + rgb('accent') + ',.5)'); at.addColorStop(1, 'rgba(' + rgb('accent') + ',0)'); x.fillStyle = at; x.beginPath(); x.arc(px, py, pr * 1.07, 0, 6.283); x.arc(px, py, pr * .985, 0, 6.283, true); x.fill();
      // station-relais lointaine (anneau + rayons)
      var sx = W * (duel ? .5 : .83), sy = H * .14; x.strokeStyle = 'rgba(' + rgb('accent') + ',.35)'; x.fillStyle = mix('bg', 'accent', .08); x.lineWidth = 1.2;
      x.beginPath(); x.ellipse(sx, sy, 26, 9, -.2, 0, 6.283); x.stroke(); x.beginPath(); x.ellipse(sx, sy, 20, 6.5, -.2, 0, 6.283); x.stroke();
      x.beginPath(); x.moveTo(sx - 4, sy - 22); x.lineTo(sx + 4, sy - 22); x.lineTo(sx + 5, sy + 20); x.lineTo(sx - 5, sy + 20); x.closePath(); x.fill(); x.stroke();
      x.fillRect(sx - 14, sy - 3, 28, 6); x.strokeRect(sx - 14, sy - 3, 28, 6);
      // quadrillage tactique + couloirs d'arrivée des caisses
      x.strokeStyle = 'rgba(' + rgb('accent') + ',.045)'; x.lineWidth = 1; x.beginPath(); for(var gx = 0; gx <= W; gx += 40){ x.moveTo(gx + .5, 0); x.lineTo(gx + .5, H); } for(var gy = 0; gy <= H; gy += 40){ x.moveTo(0, gy + .5); x.lineTo(W, gy + .5); } x.stroke();
      [0, 1].forEach(function(bt){ var lg = x.createLinearGradient(0, bt ? H : 0, 0, bt ? H - 40 : 40); lg.addColorStop(0, 'rgba(' + rgb('accent') + ',.12)'); lg.addColorStop(1, 'rgba(' + rgb('accent') + ',0)'); x.fillStyle = lg; x.fillRect(X0, bt ? H - 40 : 0, X1 - X0, 40);
        x.strokeStyle = 'rgba(' + rgb('accent') + ',.4)'; x.beginPath(); x.moveTo(X0, bt ? H - .5 : .5); x.lineTo(X0 + 30, bt ? H - .5 : .5); x.moveTo(X1 - 30, bt ? H - .5 : .5); x.lineTo(X1, bt ? H - .5 : .5); x.stroke(); });
      return c;
    }
    // sprites des caisses (une fois par taille) : volume en trois tons, nervures, coins renforcés, bande de danger sur les 16 SCU
    function crateSpr(sz, scu){
      var key = sz + '|' + scu; if(CR[key]) return CR[key];
      var k = scu >= 8 ? 'warn' : 'accent', n = Math.ceil(sz + 8), Z = 2, c = KIT.cnv(n * Z, n * Z), x = c.getContext('2d'), h = sz / 2;
      x.scale(Z, Z); x.translate(n / 2, n / 2);
      var gr = x.createLinearGradient(-h, -h, h, h); gr.addColorStop(0, mix('bg2', k, .42)); gr.addColorStop(.35, mix('bg2', k, .16)); gr.addColorStop(1, mix('bg', k, .04));
      x.fillStyle = gr; x.fillRect(-h, -h, sz, sz);
      x.fillStyle = 'rgba(0,0,0,.35)'; x.fillRect(-h, h - 3, sz, 3); x.fillRect(h - 3, -h, 3, sz);
      x.fillStyle = 'rgba(' + rgb(k) + ',.35)'; x.fillRect(-h, -h, sz, 2); x.fillRect(-h, -h, 2, sz);
      if(scu >= 16){ x.save(); x.beginPath(); x.rect(-h, -h * .22, sz, h * .44); x.clip(); x.strokeStyle = 'rgba(' + rgb('warn') + ',.8)'; x.lineWidth = 3; x.beginPath(); for(var q = -sz; q < sz; q += 8){ x.moveTo(q, h * .22); x.lineTo(q + h * .44, -h * .22); } x.stroke(); x.restore(); }
      x.strokeStyle = 'rgba(' + rgb(k) + ',.55)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-h + 3, -h * .32); x.lineTo(h - 3, -h * .32); x.moveTo(-h + 3, h * .32); x.lineTo(h - 3, h * .32); x.stroke();
      var cc = Math.max(3, sz * .14); x.fillStyle = mix('bg2', k, .55); [[-h, -h], [h - cc, -h], [-h, h - cc], [h - cc, h - cc]].forEach(function(p){ x.fillRect(p[0], p[1], cc, cc); });
      x.strokeStyle = C.a(k, .95); x.lineWidth = 1.4; x.strokeRect(-h + .7, -h + .7, sz - 1.4, sz - 1.4);
      return (CR[key] = { c:c, n:n });
    }
    function rockSpr(c){
      if(c.spr) return c.spr;
      var n = Math.ceil(c.s + 10), Z = 2, cv = KIT.cnv(n * Z, n * Z), x = cv.getContext('2d'), r = c.s / 2;
      x.scale(Z, Z); x.translate(n / 2, n / 2);
      x.beginPath(); c.pts.forEach(function(p, i){ if(i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath();
      var gr = x.createLinearGradient(-r, -r, r, r); gr.addColorStop(0, mix('bg2', 'bad', .28)); gr.addColorStop(.5, mix('bg2', 'bad', .1)); gr.addColorStop(1, mix('bg', 'bg', 0)); x.fillStyle = gr; x.fill();
      x.save(); x.clip(); x.fillStyle = 'rgba(0,0,0,.45)'; for(var i = 0; i < 4; i++){ var a = i * 1.9 + c.s, d2 = r * .45 * ((i * 7) % 5) / 5; x.beginPath(); x.arc(Math.cos(a) * d2, Math.sin(a) * d2, r * (.12 + (i % 3) * .06), 0, 6.283); x.fill(); } x.restore();
      x.beginPath(); c.pts.forEach(function(p, i){ if(i) x.lineTo(p[0], p[1]); else x.moveTo(p[0], p[1]); }); x.closePath();
      x.strokeStyle = C.a('bad', .9); x.lineWidth = 1.5; x.stroke();
      return (c.spr = { c:cv, n:n });
    }
    function drawShip(k){
      var s = SHIP[k], b = bayOf(k), p = PL[k], col = k === me ? C.accent : C.info, fl = s.side < 0 ? -1 : 1;
      // halo sombre sous la coque : le vaisseau se détache des nébuleuses
      g.save(); var sh = g.createRadialGradient(s.x, s.y, 20, s.x, s.y, 260); sh.addColorStop(0, 'rgba(0,0,0,.6)'); sh.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = sh; g.fillRect(s.x - 260, s.y - 260, 520, 520); g.restore();
      g.save(); g.translate(s.x, s.y); g.rotate(-Math.PI / 2); if(s.side < 0) g.scale(1, -1); g.scale(SC, SC);
      api.ship('ironcladTop', { t:S.el, col:col, open:true });
      g.restore();
      // éclairage : réacteurs au repos, projecteurs de soute (vert, ou rouge si débris), feux de navigation, verrière
      var ey = s.y + 262 * SC, pulse = .75 + Math.sin(S.el * 22 + k) * .1;
      [-44, -16, 16, 44].forEach(function(o){ LTS.add(s.x + o * SC * fl, ey + 6, 16 * pulse, 'fire', .55); });
      var bf = bayF[k], bk = bf < 0 ? 'bad' : 'ok', bx = (b.x0 + b.x1) / 2, by = (b.y0 + b.y1) / 2;
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, .16 + Math.sin(S.el * 2) * .03 + Math.abs(bf) * .6); g.drawImage(SP[bk], b.x0 - 30, b.y0 - 20, b.x1 - b.x0 + 60, b.y1 - b.y0 + 40); g.restore();
      var blink = (S.el * 1.3 + k * .5) % 1 < .12;
      LTS.add(s.x - 84 * SC * fl, s.y + 120 * SC, blink ? 18 : 6, 'bad', blink ? 1 : .5); LTS.add(s.x + 84 * SC * fl, s.y + 120 * SC, blink ? 18 : 6, 'ok', blink ? 1 : .5);
      LTS.add(s.x, s.y - 232 * SC, 14, 'info', .55);
      // porte latérale ouverte côté terrain (c'est par là que les caisses entrent)
      var ex = s.x + s.side * 84 * SC;
      g.strokeStyle = C.a('ok', .55); g.lineWidth = 2; g.beginPath();
      for(var cy = b.y0 + 30; cy < b.y1 - 10; cy += 40){ var ph = ((S.el * 1.5 + cy / 40) % 1), ax = ex + s.side * (18 + ph * 14); g.moveTo(ax + s.side * 8, cy - 8); g.lineTo(ax, cy); g.lineTo(ax + s.side * 8, cy + 8); }
      g.stroke();
      // caisses déjà rangées dans la soute
      var ix0 = s.side > 0 ? b.x0 : b.x0 + 34 * SC, ix1 = s.side > 0 ? b.x1 - 34 * SC : b.x1;
      var bx2 = ix0 + 4, by2 = b.y1 - 4, rowH = 0;
      p.stored.forEach(function(sz){ var s2 = Math.max(9, sz * .45); if(bx2 + s2 > ix1 - 3){ bx2 = ix0 + 4; by2 -= rowH + 2; rowH = 0; } if(by2 - s2 < b.y0 + 2) return;
        g.fillStyle = C.a('ok', .18); g.strokeStyle = C.a('ok', .75); g.lineWidth = 1; g.fillRect(bx2, by2 - s2, s2, s2); g.strokeRect(bx2 + .5, by2 - s2 + .5, s2 - 1, s2 - 1); bx2 += s2 + 2; rowH = Math.max(rowH, s2); });
      // nom + jauge de chaleur sous le vaisseau
      var lx = s.x - 70, ly = s.y + HULL_H + 22;
      g.fillStyle = k === me ? C.text : C.text2; g.font = api.font(12, 'hud'); g.textAlign = 'left';
      g.fillText(duel ? (k === me ? t.you : (api.oppName || '?')).toUpperCase() + ' · ' + fmt(p.score) : 'IRONCLAD ASSAULT', lx, ly);
      g.fillStyle = C.line2; g.fillRect(lx, ly + 6, 140, 4); g.fillStyle = p.over || p.heat > 75 ? C.bad : C.info; g.fillRect(lx, ly + 6, 140 * p.heat / 100, 4);
      g.fillStyle = p.over ? C.bad : C.a('info', .8); g.font = api.font(9, 'mono'); g.fillText(p.over ? t.over : t.beam + ' ' + Math.round(p.heat) + '%', lx, ly + 22);
    }
    // faisceau tracteur : cône lumineux, deux brins en hélice, cœur blanc, lueurs à l'émetteur et sur la caisse
    function beam(k){
      var p = PL[k]; if(!p.beam) return;
      var tu = turOf(k), tg = beamTarget(k), tx = tg ? tg.x : p.px, ty = tg ? tg.y : p.py, ang = Math.atan2(ty - tu.y, tx - tu.x), len = Math.hypot(tx - tu.x, ty - tu.y), wd = tg ? tg.s * .6 : 12, ck = k === me ? 'info' : 'warn', v = rgb(ck), fl = .85 + Math.sin(S.el * 40) * .15;
      g.save(); g.globalCompositeOperation = 'lighter'; g.translate(tu.x, tu.y); g.rotate(ang);
      var gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, 'rgba(' + v + ',' + .45 * fl + ')'); gr.addColorStop(1, 'rgba(' + v + ',' + (tg ? .24 : .05) + ')');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, -5); g.lineTo(len, -wd); g.lineTo(len, wd); g.lineTo(0, 5); g.closePath(); g.fill();
      g.fillStyle = 'rgba(' + v + ',' + .25 * fl + ')'; g.beginPath(); g.moveTo(0, -2); g.lineTo(len, -wd * .35); g.lineTo(len, wd * .35); g.lineTo(0, 2); g.closePath(); g.fill();
      g.lineWidth = 1.3; g.strokeStyle = 'rgba(' + v + ',.8)';
      for(var sg = -1; sg <= 1; sg += 2){ g.beginPath(); for(var i = 0; i <= 28; i++){ var u = i / 28, ww = 4 + (wd - 4) * u, yy = Math.sin(u * 16 - S.el * 18 + sg * 1.57) * ww * .75; if(i) g.lineTo(u * len, yy); else g.moveTo(0, yy); } g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,' + .55 * fl + ')'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, 0); g.lineTo(len, 0); g.stroke();
      g.restore();
      LTS.add(tu.x, tu.y, 30 * fl, ck, .95); if(tg) LTS.add(tx, ty, tg.s * 1.1, ck, .4); else LTS.add(tx, ty, 18, ck, .35);
    }
    function turret(k){
      var tu = turOf(k), p = PL[k], a = Math.atan2(p.py - tu.y, p.px - tu.x), ck = k === me ? 'info' : 'warn', hot = Math.max(0, (p.heat - 55) / 45);
      g.save(); g.translate(tu.x, tu.y);
      var gr = g.createRadialGradient(-3, -3, 1, 0, 0, 11); gr.addColorStop(0, mix('bg2', ck, .45)); gr.addColorStop(1, C.bg2); g.fillStyle = gr; g.strokeStyle = C[ck]; g.lineWidth = 1.6; g.beginPath(); g.arc(0, 0, 10, 0, 6.283); g.fill(); g.stroke();
      g.rotate(a); g.fillStyle = mix('bg2', ck, .25); g.fillRect(6, -3.5, 14, 7); g.strokeRect(6, -3.5, 14, 7); g.fillStyle = C[ck]; g.fillRect(19, -2, 3, 4);
      g.restore();
      if(hot > 0) LTS.add(tu.x, tu.y, 18 + hot * 16, 'bad', hot * .9);
    }
    function crate(c, held){
      g.save(); g.translate(c.x, c.y); g.rotate(c.a);
      var sp = c.rock ? rockSpr(c) : crateSpr(c.s, c.scu); g.drawImage(sp.c, -sp.n / 2, -sp.n / 2, sp.n, sp.n);
      if(held){ g.strokeStyle = held > 1 ? C.warn : C.info; g.lineWidth = 2; var h = c.s / 2 + 3; g.strokeRect(-h, -h, h * 2, h * 2); }
      g.restore();
      if(c.rock){ var pu = .5 + Math.sin(S.el * 6 + c.s) * .5; g.strokeStyle = C.a('bad', .35 + pu * .45); g.lineWidth = 1.5; g.setLineDash([5, 5]); g.lineDashOffset = -S.el * 20; g.beginPath(); g.arc(c.x, c.y, c.s * .62 + 4 + pu * 3, 0, 6.283); g.stroke(); g.setLineDash([]); return; }
      LBL.push(c);   // le nombre de SCU est posé après l'éclairage : toujours lisible, même dans le faisceau
      if(c.scu >= 4 && (S.el * 1.6 + c.s) % 1 < .14) LTS.add(c.x + Math.cos(c.a + .785) * c.s * .6, c.y + Math.sin(c.a + .785) * c.s * .6, 9, c.scu >= 8 ? 'warn' : 'fire', 1);
    }
    function draw(){
      g.save();
      if(S.shake > 0 && !api.reduced) g.translate((Math.random() - .5) * 18 * S.shake, (Math.random() - .5) * 18 * S.shake);
      g.drawImage(BG, 0, 0);
      stars.forEach(function(s){ g.globalAlpha = .2 + s.z * .5; g.fillStyle = C.text2; g.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6 + s.z * 2); }); g.globalAlpha = 1;
      // flux d'arrivée : chevrons qui défilent vers le centre
      g.strokeStyle = C.a('accent', .22); g.lineWidth = 1.5; g.beginPath();
      for(var cx = X0 + 40; cx < X1 - 20; cx += 80){ var o = (S.el * 18) % 14; g.moveTo(cx - 6, 4 + o); g.lineTo(cx, 10 + o); g.lineTo(cx + 6, 4 + o); g.moveTo(cx - 6, H - 4 - o); g.lineTo(cx, H - 10 - o); g.lineTo(cx + 6, H - 4 - o); }
      g.stroke();
      if((S.el * .8) % 1 < .1) LTS.add(W * (duel ? .5 : .83), H * .14 - 22, 10, 'bad', 1);
      drawShip(0); if(duel) drawShip(1);
      if(role === 'guest'){ Object.keys(view).forEach(function(id){ crate(view[id], view[id].held); }); }
      else crates.forEach(function(c){ crate(c, c.by.length); });
      FXP.draw(false, LTS);
      beam(0); if(duel) beam(1);
      turret(0); if(duel) turret(1);
      LTS.flush();
      g.globalCompositeOperation = 'lighter'; FXP.draw(true); g.globalCompositeOperation = 'source-over';
      g.textAlign = 'center'; g.textBaseline = 'middle'; LBL.forEach(function(c){ g.font = api.font(Math.max(10, c.s * .32), 'mono', 600); g.fillStyle = 'rgba(0,0,0,.55)'; g.fillText(c.scu, c.x + 1, c.y + 2); g.fillStyle = C.text; g.fillText(c.scu, c.x, c.y + 1); }); g.textBaseline = 'alphabetic'; LBL.length = 0;
      floats.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 1.6); g.fillStyle = C[f.c] || C.ok; g.font = api.font(f.big ? 24 : 18, 'hud'); g.textAlign = 'left'; g.fillText(f.t, f.x, f.y); }); g.globalAlpha = 1;
      var me2 = PL[me];
      if(P.inside){ g.strokeStyle = me2.over ? C.bad : C.info; g.lineWidth = 1.5; g.beginPath(); g.arc(P.x, P.y, 12, 0, 6.283); g.moveTo(P.x - 18, P.y); g.lineTo(P.x - 8, P.y); g.moveTo(P.x + 8, P.y); g.lineTo(P.x + 18, P.y); g.moveTo(P.x, P.y - 18); g.lineTo(P.x, P.y - 8); g.moveTo(P.x, P.y + 8); g.lineTo(P.x, P.y + 18); g.stroke(); }
      if(duel && PL[1 - me].px != null){ var o2 = PL[1 - me]; g.strokeStyle = C.a('warn', .7); g.lineWidth = 1.2; g.beginPath(); g.arc(o2.px, o2.py, 10, 0, 6.283); g.stroke(); }
      g.restore();
      g.drawImage(VIG, 0, 0);
      if(role === 'guest' && !S.got){ g.fillStyle = C.text2; g.font = api.font(18, 'hud'); g.textAlign = 'center'; g.fillText(t.sync, W / 2, H / 2); }
      else if(S.el < 6 && !me2.n){ g.globalAlpha = Math.max(0, 1 - S.el / 6); g.fillStyle = C.text2; g.font = api.font(15, 'body', 500); g.textAlign = 'center'; g.fillText(t.hint, (X0 + X1) / 2, H / 2); g.globalAlpha = 1; }
    }
    function clock(s){ s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    return { update:update, draw:draw, vsHud:true, _s:S, _pl:PL, _c:crates };   // _s / _pl : lecture pour les tests locaux
  };
})();
