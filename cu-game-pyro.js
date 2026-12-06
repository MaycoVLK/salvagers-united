/* Arcade · « Embuscade dans Pyro » — chargé à la demande par cu-arcade.js
   Des pirates arrachent un Drake Ironclad Assault à son saut quantique. Aux commandes d'un Anvil F7A Hornet Mk II, escorte-le
   le plus loin possible : la partie dure tant que l'Ironclad tient (ton Hornet, lui, se relance après 3 s).
   Ça se corse avec la distance (plus de pirates, plus rapides, mieux armés). Les épaves lâchent parfois un bonus :
   Bouclier capital (Ironclad intouchable 5 s) · Escadrille (2 Hornets en renfort 20 s) · Missiles (autoguidés 10 s) · Tir soutenu (4 canons 20 s).
   Les bonus se cumulent et l'escadrille en profite aussi. (Et si l'Ironclad tient assez longtemps… on verra.) */
(function(){
  'use strict';
  var TX = {
    fr:{ score:'Score', dist:'Distance', shield:'Bouclier', iron:'Ironclad', saved:'Sauvé', surv:'Survie', jump:'SAUT QUANTIQUE INTERROMPU', hold:'Escorte l\'Ironclad le plus loin possible',
      gun:'CANONNIÈRE EN APPROCHE', down:'HORNET ABATTU · RETOUR DANS {n}', lost:'IRONCLAD DÉTRUIT', dead:'HORNET DÉTRUIT',
      spool:'IRONCLAD · MOTEUR QUANTIQUE EN CHARGE', esc:'L\'IRONCLAD S\'EN EST SORTI', newObj:'Nouvel objectif : survivre le plus longtemps possible',
      kills:'Pirates abattus', pw:'Bonus ramassés', ironS:'Ironclad', ironOk:'Sauvé ★', ironKo:'Détruit', distS:'Distance parcourue',
      P:{ cap:'Bouclier capital', squad:'Escadrille', missile:'Missiles', twin:'Tir soutenu' } },
    en:{ score:'Score', dist:'Distance', shield:'Shield', iron:'Ironclad', saved:'Safe', surv:'Survival', jump:'QUANTUM JUMP INTERRUPTED', hold:'Escort the Ironclad as far as you can',
      gun:'GUNSHIP INBOUND', down:'HORNET DOWN · BACK IN {n}', lost:'IRONCLAD DESTROYED', dead:'HORNET DESTROYED',
      spool:'IRONCLAD · QUANTUM DRIVE SPOOLING', esc:'THE IRONCLAD GOT AWAY', newObj:'New objective: survive as long as you can',
      kills:'Pirates downed', pw:'Power-ups', ironS:'Ironclad', ironOk:'Safe ★', ironKo:'Destroyed', distS:'Distance flown',
      P:{ cap:'Capital Shield', squad:'Squadron', missile:'Missiles', twin:'Sustained fire' } }
  };
  var PW = { cap:{ dur:5, col:'ok' }, squad:{ dur:20, col:'info' }, missile:{ dur:10, col:'warn' }, twin:{ dur:20, col:'accent' } };
  var KMS = 150, ESCAPE = 50000;          // km/s ; la fin cachée arrive à 50 000 km (≈ 5 min 30 d'escorte)
  var IRON = { x:190, y:290, s:.6 };       // l'Ironclad vu de dessus (nez à droite), 520 × 160 à l'échelle 1
  var HB = { x0:IRON.x - 256 * IRON.s, x1:IRON.x + 246 * IRON.s, y0:IRON.y - 80 * IRON.s, y1:IRON.y + 80 * IRON.s };

  (window.CUGames = window.CUGames || {}).pyro = function(api){
    var g = api.g, W = api.W, H = api.H, C = api.col, t = TX[api.lang] || TX.fr, P = api.ptr, K = api.keys;
    var me = { x:430, y:270, vx:0, vy:0, a:0, sh:100, hitT:0, cd:0, mcd:0, inv:2, dead:0 };
    var S = { el:0, dist:0, score:0, kills:0, pups:0, hull:260, max:260, spawnT:1.4, shake:0, flash:0, msg:t.jump, msg2:t.hold, msgT:3, nextGun:40, lastDrop:-99,
      esc:null, escT:0, ix:IRON.x, free:false, freeT:0, over:false, endT:0, endMsg:'', turT:1.2 };
    var A = { cap:0, squad:0, missile:0, twin:0 };
    var foes = [], bul = [], ebul = [], mis = [], parts = [], floats = [], stars = [], pups = [], wing = [];
    for(var i = 0; i < 120; i++) stars.push({ x:Math.random() * W, y:Math.random() * H, z:Math.random() * .9 + .1 });

    function R(a, b){ return a + Math.random() * (b - a); }
    function spawn(kind){
      var y = 40 + Math.random() * (H - 80), e = S.el, lvl = Math.floor(e / 150);
      var f = kind === 'gun' ? { k:'gun', hp:18 + lvl * 6, r:30, sp:42, cd:2, pts:600 }
        : kind === 'bomb' ? { k:'bomb', hp:6 + lvl * 2, r:18, sp:70, cd:3, pts:300 }
        : kind === 'elite' ? { k:'elite', hp:5 + lvl, r:14, sp:230, cd:1.1, pts:250 }
        : kind === 'int' ? { k:'int', hp:3 + lvl, r:13, sp:190, cd:1.4 + Math.random(), pts:150 }
        : { k:'raid', hp:2 + lvl, r:12, sp:120, cd:1.2 + Math.random() * .8, pts:100, ty:HB.y0 + 10 + Math.random() * (HB.y1 - HB.y0 - 20), tx:HB.x1 + 90 + Math.random() * 200 };
      f.x = W + 40; f.y = kind === 'gun' ? H / 2 : y; f.vx = -f.sp; f.vy = 0; f.a = Math.PI; f.hitT = 0; f.max = f.hp; f.ph = Math.random() * 6;
      foes.push(f);
    }
    function burst(x, y, col, n, sp, life){ for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = (Math.random() * .8 + .2) * (sp || 220); parts.push({ x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:(life || .6) * (.6 + Math.random() * .6), c:col }); } }
    function float(x, y, txt, col){ floats.push({ x:x, y:y, t:txt, c:col, l:1.1 }); }
    function nearestFoe(x, y, maxD){ var b = null, bd = (maxD || 1e9) * (maxD || 1e9); foes.forEach(function(f){ if(f.hp <= 0 || f.x > W + 10) return; var dd = (f.x - x) * (f.x - x) + (f.y - y) * (f.y - y); if(dd < bd){ bd = dd; b = f; } }); return b; }
    function inIron(x, y){ return !S.free && x > HB.x0 + (S.ix - IRON.x) && x < HB.x1 + (S.ix - IRON.x) && y > HB.y0 && y < HB.y1; }
    function hurtMe(n){
      if(me.inv > 0 || me.dead > 0) return;
      me.sh -= n; me.hitT = 2; S.shake = Math.max(S.shake, .2); S.flash = .15; api.sfx('hurt'); burst(me.x, me.y, C.info, 8, 160);
      if(me.sh <= 0){
        me.sh = 0; burst(me.x, me.y, C.warn, 40, 300, 1); api.sfx('boom'); S.shake = .5;
        if(S.free){ finish(t.dead); return; }
        me.dead = 3; wing.forEach(function(w){ w.leave = true; }); A.squad = 0;
      }
    }
    function hurtIron(n, x, y){
      if(S.free || S.esc === 'jump') return;
      if(A.cap > 0){ burst(x, y, C.ok, 5, 90, .35); return; }   // bouclier capital : tout est absorbé
      S.hull -= n; S.ironHit = .25; burst(x, y, C.bad, 6, 140, .4);
      if(S.hull <= 0){ S.hull = 0; burst(S.ix, IRON.y, C.warn, 90, 380, 1.4); api.sfx('boom'); finish(t.lost); }
    }
    function finish(msg){ if(S.over) return; S.over = true; S.endMsg = msg; S.endT = 1.8; S.shake = .6; }
    function kill(f){
      S.kills++; S.score += f.pts; float(f.x, f.y - 16, '+' + f.pts, C.accent);
      burst(f.x, f.y, C.warn, f.k === 'gun' ? 46 : 22, f.k === 'gun' ? 320 : 220, .8); burst(f.x, f.y, C.bad, 10, 160, .5); S.shake = Math.max(S.shake, f.k === 'gun' ? .4 : .12); api.sfx('boom');
      // bonus : rare (au plus un à l'écran, 14 s d'écart minimum) ; la canonnière en lâche souvent un
      // bonus : la canonnière en lâche toujours un ; les autres de temps en temps (au plus 2 à l'écran, 7 s d'écart minimum)
      if(f.k === 'gun' || (pups.length < 2 && S.el - S.lastDrop > 7 && Math.random() < (f.k === 'bomb' || f.k === 'elite' ? .3 : .15))){
        var ks = Object.keys(PW), k = ks[Math.floor(Math.random() * ks.length)]; pups.push({ k:k, x:f.x, y:f.y, l:12 }); S.lastDrop = S.el;
      }
    }
    function take(p){
      A[p.k] = Math.max(A[p.k], PW[p.k].dur); S.pups++; api.sfx('power'); float(p.x, p.y - 20, t.P[p.k], C[PW[p.k].col]); burst(p.x, p.y, C[PW[p.k].col], 18, 200);
      if(p.k === 'squad' && !wing.length){ wing.push({ x:-30, y:me.y - 80, a:0, cd:.3, mcd:.4, off:-56 }, { x:-30, y:me.y + 80, a:0, cd:.45, mcd:.8, off:56 }); }
    }
    // tir d'un « tireur » (le Hornet du joueur ou un ailier) : double canon et missiles s'il y a les bonus
    function shoot(s, ang){
      // 2 canons de base (gros projectiles) ; Tir soutenu : 4 canons, projectiles encore plus gros
      var twin = A.twin > 0, sp = 800, dmg = twin ? 2 : 1;
      var o = twin ? [-13, -5, 5, 13] : [-6, 6];
      o.forEach(function(off){ var px = s.x + Math.cos(ang) * 18 - Math.sin(ang) * off, py = s.y + Math.sin(ang) * 18 + Math.cos(ang) * off;
        bul.push({ x:px, y:py, vx:Math.cos(ang) * sp + (s.vx || 0) * .3, vy:Math.sin(ang) * sp + (s.vy || 0) * .3, l:.9, dmg:dmg, big:twin, base:!twin }); });
    }
    function missile(s){ var tg = nearestFoe(s.x, s.y); if(!tg) return; mis.push({ x:s.x, y:s.y, a:s.a || 0, sp:260, tg:tg, l:3.2 }); api.sfx('missile'); }

    function update(dt){
      tickFx(dt);
      if(S.over){ S.endT -= dt; if(S.endT <= 0) end(); return; }
      S.el += dt; S.dist += KMS * dt;
      if(S.msgT > 0) S.msgT -= dt;
      for(var k in A) if(A[k] > 0) A[k] = Math.max(0, A[k] - dt);
      if(!A.squad) wing.forEach(function(w){ w.leave = true; });
      // fin cachée : l'Ironclad passe en saut quantique, puis la partie continue sans lui
      if(!S.esc && S.dist >= ESCAPE){ S.esc = 'spool'; S.escT = 4.5; api.sfx('warn'); }
      if(S.esc === 'spool'){ S.escT -= dt; if(S.escT <= 0){ S.esc = 'jump'; S.escT = 1.4; api.sfx('jump'); } }
      else if(S.esc === 'jump'){ S.escT -= dt; S.ix += (300 + (1.4 - S.escT) * 2400) * dt; if(S.escT <= 0){ S.esc = 'done'; S.free = true; S.freeT = 0; S.score += 5000; float(W / 2, H / 2 + 60, '+5 000', C.ok); S.msg = t.esc; S.msg2 = t.newObj; S.msgT = 5; S.flash = .4; api.sfx('best'); } }
      if(S.free) S.freeT += dt;
      // apparitions : de plus en plus dense, varié et rapide
      var e = S.el; S.spawnT -= dt;
      if(S.spawnT <= 0 && foes.length < Math.min(18, 4 + e / 10)){
        var r = Math.random(), kind = 'raid';
        if(e > 200 && r < .1) kind = 'bomb'; else if(e > 120 && r < .25) kind = 'elite'; else if(r < Math.min(.5, .25 + e / 300)) kind = 'int';
        if(S.free && kind === 'raid') kind = 'int';
        spawn(kind); S.spawnT = Math.max(.33, 1.6 - e / 90) * R(.7, 1.3);
      }
      if(e >= S.nextGun){ spawn('gun'); S.nextGun = e + Math.max(25, 45 - e / 20); if(!S.esc){ S.msg = t.gun; S.msg2 = ''; S.msgT = 2.2; } api.sfx('warn'); }
      var fire = 1 + e / 240, bsp = Math.min(560, 340 + e * .8);
      // Hornet du joueur
      if(me.dead > 0){
        me.dead -= dt;
        if(me.dead <= 0){ me.dead = 0; me.x = HB.x1 + 60; me.y = IRON.y - 90; me.vx = me.vy = 0; me.sh = 100; me.inv = 2.2; api.sfx('jump'); }
      } else {
        var ax = 0, ay = 0;
        if(K.KeyA || K.KeyQ || K.ArrowLeft) ax -= 1; if(K.KeyD || K.ArrowRight) ax += 1; if(K.KeyW || K.KeyZ || K.ArrowUp) ay -= 1; if(K.KeyS || K.ArrowDown) ay += 1;
        var al = Math.hypot(ax, ay); if(al > 1){ ax /= al; ay /= al; }
        me.vx += ax * 1150 * dt; me.vy += ay * 1150 * dt; me.vx *= Math.pow(.04, dt); me.vy *= Math.pow(.04, dt);
        var sp = Math.hypot(me.vx, me.vy); if(sp > 370){ me.vx *= 370 / sp; me.vy *= 370 / sp; }
        var minX = S.free ? 20 : HB.x1 + 18;
        me.x = Math.max(minX, Math.min(W - 20, me.x + me.vx * dt)); me.y = Math.max(20, Math.min(H - 20, me.y + me.vy * dt));
        me.a = P.inside ? Math.atan2(P.y - me.y, P.x - me.x) : 0;
        me.cd -= dt; me.mcd -= dt;
        if(((P.down) || K.Space) && me.cd <= 0){ me.cd = .12; shoot(me, me.a); api.sfx('shoot'); }
        if(A.missile > 0 && me.mcd <= 0){ me.mcd = .7; missile(me); }
        if(me.hitT > 0) me.hitT -= dt; else me.sh = Math.min(100, me.sh + 7 * dt);
        if(me.inv > 0) me.inv -= dt;
      }
      // escadrille : 2 Hornets en formation, tirent sur le pirate le plus proche, profitent des bonus
      wing.forEach(function(w){
        var tx = w.leave ? W + 80 : me.x - 40, ty = w.leave ? w.y : me.y + w.off;
        w.vx = (tx - w.x) * 5; w.vy = (ty - w.y) * 5; w.x += w.vx * dt; w.y += w.vy * dt;
        var tg = nearestFoe(w.x, w.y, 520); w.a = tg ? Math.atan2(tg.y - w.y, tg.x - w.x) : 0;
        w.cd -= dt; w.mcd -= dt;
        if(tg && !w.leave && w.cd <= 0){ w.cd = .22; shoot(w, w.a); }
        if(tg && !w.leave && A.missile > 0 && w.mcd <= 0){ w.mcd = .9; missile(w); }
      });
      wing = wing.filter(function(w){ return !(w.leave && w.x > W + 40); });
      // tourelles de l'Ironclad : un tir de temps en temps sur le pirate le plus proche
      if(!S.free && S.esc !== 'jump'){ S.turT -= dt; if(S.turT <= 0){ S.turT = 1.1; var tx0 = S.ix + 152 * IRON.s, tg = nearestFoe(tx0, IRON.y, 360); if(tg){ var ta = Math.atan2(tg.y - IRON.y, tg.x - tx0); bul.push({ x:tx0, y:IRON.y, vx:Math.cos(ta) * 600, vy:Math.sin(ta) * 600, l:.8, dmg:1, tur:true }); } } }
      // pirates
      foes.forEach(function(f){
        f.cd -= dt; if(f.hitT > 0) f.hitT -= dt;
        var tx, ty, tgIron = !S.free && (f.k === 'raid' || f.k === 'bomb');
        if(f.k === 'raid'){ tx = f.tx; ty = f.ty + Math.sin(S.el * 1.7 + f.ph) * 40; }
        else if(f.k === 'bomb'){ tx = HB.x1 + 260; ty = IRON.y + Math.sin(S.el * .8 + f.ph) * 90; }
        else if(f.k === 'gun'){ tx = W - 190; ty = H / 2 + Math.sin(S.el * .7 + f.ph) * 150; }
        else { tx = (me.dead ? W - 200 : me.x + 130); ty = me.dead ? H / 2 : me.y + Math.sin(S.el * 2 + f.ph) * 30; }
        var dx = tx - f.x, dy = ty - f.y, d0 = Math.hypot(dx, dy) || 1;
        f.vx += (dx / d0 * f.sp - f.vx) * Math.min(1, 1.8 * dt); f.vy += (dy / d0 * f.sp - f.vy) * Math.min(1, 1.8 * dt);
        f.x += f.vx * dt; f.y += f.vy * dt;
        var aimX = tgIron ? S.ix + 60 : me.x, aimY = tgIron ? IRON.y + (Math.random() - .5) * 40 : me.y;
        if(me.dead && !tgIron){ aimX = S.ix; aimY = IRON.y; }
        f.a = Math.atan2(aimY - f.y, aimX - f.x);
        if(f.cd <= 0 && f.x < W - 20){
          if(f.k === 'gun'){ f.cd = 1.6 / fire; for(var s = -1; s <= 1; s++){ var aa = f.a + s * .2; ebul.push({ x:f.x, y:f.y, vx:Math.cos(aa) * bsp * .85, vy:Math.sin(aa) * bsp * .85, l:3.5, big:true, dmg:6 }); } }
          else if(f.k === 'bomb'){ f.cd = 3 / fire; ebul.push({ x:f.x, y:f.y, vx:Math.cos(f.a) * 160, vy:Math.sin(f.a) * 160, l:6, torp:true, dmg:15 }); }
          else { f.cd = (f.k === 'elite' ? .9 : f.k === 'int' ? 1.2 : 1.6) / fire * R(.8, 1.2); ebul.push({ x:f.x, y:f.y, vx:Math.cos(f.a) * bsp, vy:Math.sin(f.a) * bsp, l:3, dmg:f.k === 'raid' ? 3 : 4 }); }
        }
        if(!me.dead && Math.hypot(f.x - me.x, f.y - me.y) < f.r + 12){ hurtMe(f.k === 'gun' ? 40 : 22); f.hp = 0; f.ram = true; }
      });
      // tirs alliés
      bul.forEach(function(b){ b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
        for(var i = 0; i < foes.length; i++){ var f = foes[i]; if(f.hp > 0 && Math.hypot(b.x - f.x, b.y - f.y) < f.r + (b.big ? 6 : b.tur ? 2 : 4)){ f.hp -= b.dmg; f.hitT = .08; b.l = 0; burst(b.x, b.y, C.accent, 4, 120, .3); api.sfx('hit'); break; } } });
      bul = bul.filter(function(b){ return b.l > 0 && b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10; });
      mis.forEach(function(m){
        if(!m.tg || m.tg.hp <= 0) m.tg = nearestFoe(m.x, m.y);
        m.sp = Math.min(480, m.sp + 500 * dt);
        if(m.tg){ var want = Math.atan2(m.tg.y - m.y, m.tg.x - m.x), da = Math.atan2(Math.sin(want - m.a), Math.cos(want - m.a)); m.a += Math.max(-5 * dt, Math.min(5 * dt, da)); }
        m.x += Math.cos(m.a) * m.sp * dt; m.y += Math.sin(m.a) * m.sp * dt; m.l -= dt;
        if(Math.random() < .7) parts.push({ x:m.x, y:m.y, vx:0, vy:0, l:.3, c:C.a('warn', .6) });
        if(m.tg && Math.hypot(m.tg.x - m.x, m.tg.y - m.y) < m.tg.r + 4){ m.tg.hp -= 3; m.tg.hitT = .1; m.l = 0; burst(m.x, m.y, C.warn, 14, 180, .5); api.sfx('hit'); }
      });
      mis = mis.filter(function(m){ return m.l > 0 && m.x > -20 && m.x < W + 40 && m.y > -40 && m.y < H + 40; });
      // tirs pirates
      ebul.forEach(function(b){ b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
        if(!me.dead && Math.hypot(b.x - me.x, b.y - me.y) < (b.big || b.torp ? 16 : 13)){ b.l = 0; hurtMe(b.torp ? 30 : b.big ? 18 : 12); }
        else if(inIron(b.x, b.y)){ b.l = 0; hurtIron(b.dmg || 4, b.x, b.y); } });
      ebul = ebul.filter(function(b){ return b.l > 0 && b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20; });
      for(var q = foes.length - 1; q >= 0; q--){ var f = foes[q];
        if(f.hp <= 0){ foes.splice(q, 1); if(f.ram){ burst(f.x, f.y, C.warn, 20, 220, .7); api.sfx('boom'); } else kill(f); }
        else if(f.x < -60) foes.splice(q, 1);
      }
      // bonus
      pups.forEach(function(p){ p.x -= 38 * dt; p.y += Math.sin(S.el * 2 + p.x / 50) * 12 * dt; p.l -= dt; if(!me.dead && Math.hypot(p.x - me.x, p.y - me.y) < 28){ p.l = 0; take(p); } });
      pups = pups.filter(function(p){ return p.l > 0 && p.x > -30; });
      if(S.ironHit > 0) S.ironHit -= dt;
      S.score = Math.max(S.score, 0);
      var total = Math.round(S.score + S.dist / 10);
      api.score(total);
      api.hud([{ k:t.score, v:fmt(total) }, S.free ? { k:t.surv, v:clock(S.freeT), tone:'ok' } : { k:t.dist, v:fmt(S.dist) + ' km' },
        { k:t.shield, v:me.dead ? '—' : Math.round(me.sh) + ' %', tone:me.dead || me.sh < 35 ? 'bad' : '' },
        { k:t.iron, v:S.free ? t.saved : Math.round(S.hull / S.max * 100) + ' %', tone:S.free ? 'ok' : A.cap > 0 ? 'ok' : S.hull / S.max < .35 ? 'bad' : '' }]);
    }
    function end(){
      var total = Math.round(S.score + S.dist / 10);
      api.end(total, [[t.distS, fmt(S.dist) + ' km'], [t.kills, S.kills], [t.pw, S.pups], [t.ironS, S.free ? t.ironOk : t.ironKo]]);
    }
    function tickFx(dt){
      parts.forEach(function(p){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .95; p.vy *= .95; p.l -= dt; }); parts = parts.filter(function(p){ return p.l > 0; });
      floats.forEach(function(f){ f.y -= 30 * dt; f.l -= dt; }); floats = floats.filter(function(f){ return f.l > 0; });
      var warp = Math.max(0, 2.4 - S.el) / 2.4 + (S.esc === 'jump' ? 1 : 0);
      stars.forEach(function(s){ s.x -= s.z * (60 + warp * 1600) * dt; if(s.x < 0){ s.x += W; s.y = Math.random() * H; } });
      if(S.shake > 0) S.shake -= dt; if(S.flash > 0) S.flash -= dt;
    }

    function draw(){
      g.save();
      if(S.shake > 0 && !api.reduced) g.translate((Math.random() - .5) * 40 * S.shake, (Math.random() - .5) * 40 * S.shake);
      g.fillStyle = C.bg; g.fillRect(-30, -30, W + 60, H + 60);
      var neb = g.createRadialGradient(W * .78, H * .3, 10, W * .78, H * .3, W * .6); neb.addColorStop(0, C.a('bad', .14)); neb.addColorStop(.5, C.a('accent', .05)); neb.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = neb; g.fillRect(0, 0, W, H);
      var warp = Math.max(0, 2.4 - S.el) / 2.4 + (S.esc === 'jump' ? 1 : 0);
      stars.forEach(function(s){ g.globalAlpha = .2 + s.z * .6; g.fillStyle = C.text2; g.fillRect(s.x, s.y, s.z * 1.8 + warp * 60 * s.z, s.z * 1.4); }); g.globalAlpha = 1;
      // l'Ironclad Assault
      if(!S.free || S.esc === 'jump'){
        g.save(); g.translate(S.ix, IRON.y); g.scale(IRON.s, IRON.s);
        if(S.esc === 'jump'){ g.globalAlpha = Math.max(0, S.escT / 1.4); g.fillStyle = C.a('info', .25); g.fillRect(-640, -60, 380, 120); }
        api.ship('ironcladTop', { t:S.el, open:false, hurt:S.ironHit > 0 ? S.ironHit * 3 : 0, boost:S.esc ? .6 : 0, col:S.hull / S.max < .3 && Math.sin(S.el * 12) > 0 ? C.bad : null });
        g.restore(); g.globalAlpha = 1;
        if(A.cap > 0){ var blink = A.cap < 1.2 && Math.sin(S.el * 20) > 0; if(!blink){ g.strokeStyle = C.a('ok', .8); g.fillStyle = C.a('ok', .07); g.lineWidth = 2; g.beginPath(); g.ellipse(S.ix, IRON.y, 280 * IRON.s + 20, 90 * IRON.s + 22, 0, 0, 6.283); g.fill(); g.stroke(); } }
        if(!S.esc || S.esc === 'spool'){
          var hw = 150, hp = S.hull / S.max; g.fillStyle = C.line2; g.fillRect(S.ix - hw / 2, HB.y1 + 24, hw, 3); g.fillStyle = hp < .35 ? C.bad : C.ok; g.fillRect(S.ix - hw / 2, HB.y1 + 24, hw * hp, 3);
          g.fillStyle = hp < .35 ? C.bad : C.ok; g.font = api.font(11, 'mono'); g.textAlign = 'center'; g.fillText('IRONCLAD ASSAULT · ' + Math.round(hp * 100) + '%', S.ix, HB.y1 + 42);
        }
        if(S.esc === 'spool'){ var k2 = 1 - S.escT / 4.5; g.fillStyle = C.line2; g.fillRect(S.ix - 75, HB.y0 - 30, 150, 4); g.fillStyle = C.info; g.fillRect(S.ix - 75, HB.y0 - 30, 150 * k2, 4); g.fillStyle = C.info; g.font = api.font(11, 'mono'); g.textAlign = 'center'; g.fillText('QT ' + Math.round(k2 * 100) + '%', S.ix, HB.y0 - 38); }
      }
      // bonus
      pups.forEach(function(p){
        if(p.l < 3 && Math.sin(S.el * 18) > 0) return;
        var col = C[PW[p.k].col]; g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(S.el * 2) * .2);
        g.fillStyle = C.a(PW[p.k].col, .14); g.strokeStyle = col; g.lineWidth = 1.8; g.beginPath(); for(var i = 0; i < 6; i++){ var a = i / 6 * 6.283 + Math.PI / 6; g.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); } g.closePath(); g.fill(); g.stroke();
        g.lineWidth = 1.8; g.beginPath();
        if(p.k === 'cap'){ g.arc(0, 2, 7, Math.PI, 0); g.moveTo(-7, 2); g.lineTo(7, 2); }
        else if(p.k === 'squad'){ [-5, 0, 5].forEach(function(y){ g.moveTo(-4, y - 3); g.lineTo(2, y); g.lineTo(-4, y + 3); }); }
        else if(p.k === 'missile'){ g.moveTo(-7, 0); g.lineTo(5, 0); g.moveTo(5, -3); g.lineTo(8, 0); g.lineTo(5, 3); g.moveTo(-7, -3); g.lineTo(-4, 0); g.lineTo(-7, 3); }
        else { g.moveTo(-6, -3); g.lineTo(6, -3); g.moveTo(-6, 3); g.lineTo(6, 3); }
        g.stroke(); g.restore();
      });
      // tirs
      g.strokeStyle = C.accent; bul.forEach(function(b){ g.lineWidth = b.big ? 5.5 : b.tur ? 1.6 : 3.6; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); g.stroke(); });
      mis.forEach(function(m){ g.save(); g.translate(m.x, m.y); g.rotate(m.a); g.fillStyle = C.warn; g.fillRect(-6, -1.5, 10, 3); g.fillStyle = C.a('accent', .7); g.fillRect(-10, -1, 4, 2); g.restore(); });
      ebul.forEach(function(b){ g.fillStyle = C.bad; g.beginPath(); g.arc(b.x, b.y, b.torp ? 6 : b.big ? 4.5 : 3, 0, 6.283); g.fill(); if(b.torp){ g.strokeStyle = C.a('bad', .5); g.lineWidth = 1; g.beginPath(); g.arc(b.x, b.y, 10 + Math.sin(S.el * 20) * 2, 0, 6.283); g.stroke(); } });
      // pirates
      foes.forEach(function(f){
        var col = f.hitT > 0 ? C.text : f.k === 'elite' ? C.warn : C.bad;
        g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 1.8; g.lineJoin = 'round';
        if(f.k === 'gun'){ g.beginPath(); g.moveTo(34, 0); g.lineTo(6, -24); g.lineTo(-30, -20); g.lineTo(-22, 0); g.lineTo(-30, 20); g.lineTo(6, 24); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.moveTo(-8, -12); g.lineTo(14, -6); g.moveTo(-8, 12); g.lineTo(14, 6); g.stroke(); }
        else if(f.k === 'bomb'){ g.beginPath(); g.moveTo(20, 0); g.lineTo(8, -14); g.lineTo(-18, -12); g.lineTo(-18, 12); g.lineTo(8, 14); g.closePath(); g.fill(); g.stroke(); g.strokeRect(-10, -5, 14, 10); }
        else { var sc = f.k === 'int' ? .9 : f.k === 'elite' ? 1 : 1.05; g.scale(sc, sc); g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -13); g.lineTo(-4, -4); g.lineTo(-14, 0); g.lineTo(-4, 4); g.lineTo(-10, 13); g.closePath(); g.fill(); g.stroke(); }
        g.restore();
        if(f.k === 'gun' || f.k === 'bomb'){ var bw = f.k === 'gun' ? 60 : 36; g.fillStyle = C.line2; g.fillRect(f.x - bw / 2, f.y - f.r - 12, bw, 3); g.fillStyle = C.bad; g.fillRect(f.x - bw / 2, f.y - f.r - 12, bw * Math.max(0, f.hp) / f.max, 3); }
      });
      // escadrille
      wing.forEach(function(w){ g.save(); g.translate(w.x, w.y); g.rotate(w.a); api.ship('hornet', { col:C.info, thr:.6 }); g.restore(); });
      // Hornet du joueur
      if(!me.dead && !(S.over && S.endMsg === t.dead)){
        if(me.inv > 0 && Math.sin(S.el * 30) > 0){} else {
          if(me.sh > 0){ g.globalAlpha = .1 + me.sh / 100 * .22; g.strokeStyle = C.info; g.lineWidth = 1.4; g.beginPath(); g.arc(me.x, me.y, 26, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
          g.save(); g.translate(me.x, me.y); g.rotate(me.a); g.scale(1.15, 1.15); api.ship('hornet', { thr:Math.min(1, Math.hypot(me.vx, me.vy) / 370) }); g.restore();
        }
      }
      parts.forEach(function(p){ g.globalAlpha = Math.max(0, p.l * 1.4); g.fillStyle = p.c; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }); g.globalAlpha = 1;
      floats.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 1.5); g.fillStyle = f.c; g.font = api.font(17, 'hud'); g.textAlign = 'center'; g.fillText(f.t, f.x, f.y); }); g.globalAlpha = 1;
      if(P.inside && !me.dead){ g.strokeStyle = C.accent; g.lineWidth = 1.4; g.beginPath(); g.arc(P.x, P.y, 9, 0, 6.283); g.moveTo(P.x - 14, P.y); g.lineTo(P.x - 5, P.y); g.moveTo(P.x + 5, P.y); g.lineTo(P.x + 14, P.y); g.stroke(); }
      // bonus actifs (haut gauche)
      var y = 18; Object.keys(PW).forEach(function(k){ if(!(A[k] > 0)) return; var col = C[PW[k].col];
        g.fillStyle = col; g.font = api.font(11, 'mono', 600); g.textAlign = 'left'; g.fillText(t.P[k].toUpperCase(), 14, y + 9);
        g.fillStyle = C.line2; g.fillRect(14, y + 13, 110, 3); g.fillStyle = col; g.fillRect(14, y + 13, 110 * A[k] / PW[k].dur, 3); y += 26; });
      // messages
      var msg = S.over ? S.endMsg : me.dead > 0 ? t.down.replace('{n}', Math.ceil(me.dead)) : S.esc === 'spool' ? t.spool : S.msgT > 0 ? S.msg : '';
      if(msg){
        var big = S.over || me.dead > 0 || S.esc === 'spool' || S.msgT > 0;
        g.globalAlpha = S.over || me.dead > 0 || S.esc === 'spool' ? 1 : Math.min(1, S.msgT);
        g.fillStyle = (S.over && S.endMsg !== t.dead && S.endMsg !== t.lost) || msg === t.esc ? C.ok : S.over || me.dead > 0 ? C.bad : msg === t.spool ? C.info : C.accent;
        g.font = api.font(big ? 30 : 22, 'hud'); g.textAlign = 'center'; g.fillText(msg, W / 2 + 90, H / 2 - 10);
        var sub = !S.over && !me.dead && S.msgT > 0 && S.esc !== 'spool' ? S.msg2 : '';
        if(sub){ g.fillStyle = C.text2; g.font = api.font(16, 'body', 500); g.fillText(sub, W / 2 + 90, H / 2 + 20); }
        g.globalAlpha = 1;
      }
      if(S.flash > 0 && !api.reduced){ g.fillStyle = S.free && S.freeT < .5 ? C.a('info', S.flash) : C.a('bad', S.flash); g.fillRect(-30, -30, W + 60, H + 60); }
      g.restore();
    }
    function clock(s){ s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    // _s / _a / _take : accès en lecture pour les tests locaux
    return { update:update, draw:draw, _s:S, _a:A, _take:function(k){ take({ k:k, x:me.x, y:me.y }); } };
  };
})();
