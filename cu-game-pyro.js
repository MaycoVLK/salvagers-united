/* Arcade · « Embuscade dans Pyro » — chargé à la demande par cu-arcade.js
   Les pirates coupent ton saut quantique : tiens 60 s, protège le cargo, abats-en un maximum.
   Raiders : visent le cargo · Intercepteurs : te prennent en chasse · Canonnière : arrive à 25 s et 45 s.
   Clavier/souris (ZQSD, WASD, flèches + viser/tirer) ou tactile (glisser pour piloter, tir automatique). */
(function(){
  'use strict';
  var TX = {
    fr:{ score:'Score', time:'Temps', shield:'Bouclier', cargo:'Cargo', jump:'SAUT QUANTIQUE INTERROMPU', hold:'Tiens 60 secondes', gun:'CANONNIÈRE EN APPROCHE',
      won:'SAUT RÉTABLI', dead:'VAISSEAU DÉTRUIT', lost:'CARGO PERDU', kills:'Pirates abattus', acc:'Précision', intact:'Cargo intact', bonus:'Bonus de survie' },
    en:{ score:'Score', time:'Time', shield:'Shield', cargo:'Cargo', jump:'QUANTUM JUMP INTERRUPTED', hold:'Hold for 60 seconds', gun:'GUNSHIP INBOUND',
      won:'JUMP RESTORED', dead:'SHIP DESTROYED', lost:'CARGO LOST', kills:'Pirates downed', acc:'Accuracy', intact:'Cargo intact', bonus:'Survival bonus' }
  };
  var DUR = 60;

  (window.CUGames = window.CUGames || {}).pyro = function(api){
    var g = api.g, W = api.W, H = api.H, C = api.col, t = TX[api.lang] || TX.fr, P = api.ptr, K = api.keys;
    var FR = { x:30, y:190, w:170, h:160 };   // cargo à protéger
    var me = { x:300, y:270, vx:0, vy:0, a:0, sh:100, hitT:0, cd:0, inv:0 };
    var S = { time:DUR, score:0, kills:0, shots:0, hits:0, hull:100, spawnT:1.2, shake:0, flash:0, msg:t.jump, msgT:2.6, gun:[25, 45], over:false, endT:0, endMsg:'' };
    var foes = [], bul = [], ebul = [], parts = [], floats = [], stars = [];
    for(var i = 0; i < 110; i++) stars.push({ x:Math.random() * W, y:Math.random() * H, z:Math.random() * .9 + .1 });

    function spawn(kind){
      var y = 50 + Math.random() * (H - 100);
      var f = kind === 'gun' ? { k:'gun', x:W + 60, y:H / 2, hp:18, max:18, r:30, sp:40, cd:2, pts:600 }
        : kind === 'int' ? { k:'int', x:W + 30, y:y, hp:3, max:3, r:13, sp:190, cd:1.4 + Math.random(), pts:150 }
        : { k:'raid', x:W + 30, y:y, hp:2, max:2, r:12, sp:120, cd:1.2 + Math.random() * .8, pts:100, ty:FR.y + 20 + Math.random() * (FR.h - 40), tx:300 + Math.random() * 220 };
      f.vx = -f.sp; f.vy = 0; f.a = Math.PI; f.hitT = 0; foes.push(f);
    }
    function burst(x, y, col, n, sp, life){ for(var i = 0; i < n; i++){ var a = Math.random() * 6.283, v = (Math.random() * .8 + .2) * (sp || 220); parts.push({ x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v, l:(life || .6) * (.6 + Math.random() * .6), c:col }); } }
    function float(x, y, txt, col){ floats.push({ x:x, y:y, t:txt, c:col, l:1 }); }
    function nearest(){ var b = null, bd = 1e9; foes.forEach(function(f){ var dd = (f.x - me.x) * (f.x - me.x) + (f.y - me.y) * (f.y - me.y); if(f.x < W - 10 && dd < bd){ bd = dd; b = f; } }); return b; }
    function hurtMe(n){ if(me.inv > 0) return; me.sh -= n; me.hitT = 2; S.shake = .2; S.flash = .15; api.sfx('hurt'); burst(me.x, me.y, C.info, 8, 160); if(me.sh <= 0){ me.sh = 0; finish(t.dead); } }
    function hurtCargo(n){ S.hull -= n; S.shake = Math.max(S.shake, .1); if(S.hull <= 0){ S.hull = 0; finish(t.lost); } }
    function finish(msg){
      if(S.over) return; S.over = true; S.endMsg = msg; S.endT = 1.4;
      if(msg === t.dead){ burst(me.x, me.y, C.warn, 40, 300, 1); api.sfx('boom'); }
      if(msg === t.won){ api.sfx('jump'); }
    }

    function update(dt){
      if(S.over){
        S.endT -= dt; tickFx(dt);
        if(S.endT <= 0){
          var won = S.endMsg === t.won, bonus = won ? Math.round(S.hull * 30 + me.sh * 10) : 0; S.score += bonus;
          api.end(S.score, [[t.kills, S.kills], [t.acc, (S.shots ? Math.round(S.hits / S.shots * 100) : 0) + ' %'], [t.intact, Math.round(S.hull) + ' %'], [t.bonus, bonus ? '+' + fmt(bonus) : '—']]);
        }
        return;
      }
      S.time -= dt; if(S.time <= 0){ S.time = 0; finish(t.won); }
      if(S.msgT > 0) S.msgT -= dt;
      // apparition des pirates
      var el = DUR - S.time; S.spawnT -= dt;
      if(S.spawnT <= 0 && foes.length < 4 + el / 8){ spawn(Math.random() < .25 + el / 150 ? 'int' : 'raid'); S.spawnT = Math.max(.55, 1.7 - el / 45) * (.7 + Math.random() * .6); }
      if(S.gun.length && el >= S.gun[0]){ S.gun.shift(); spawn('gun'); S.msg = t.gun; S.msgT = 2.2; api.sfx('warn'); }
      // pilotage
      var ax = 0, ay = 0;
      if(K.KeyA || K.KeyQ || K.ArrowLeft) ax -= 1; if(K.KeyD || K.ArrowRight) ax += 1; if(K.KeyW || K.KeyZ || K.ArrowUp) ay -= 1; if(K.KeyS || K.ArrowDown) ay += 1;
      if(P.touch && P.down){ var tx = P.x, ty = P.y - 70, dx = tx - me.x, dy = ty - me.y, dd = Math.hypot(dx, dy); if(dd > 6){ ax = dx / Math.max(dd, 60); ay = dy / Math.max(dd, 60); } }
      var al = Math.hypot(ax, ay); if(al > 1){ ax /= al; ay /= al; }
      me.vx += ax * 1100 * dt; me.vy += ay * 1100 * dt; me.vx *= Math.pow(.04, dt); me.vy *= Math.pow(.04, dt);
      var sp = Math.hypot(me.vx, me.vy); if(sp > 360){ me.vx *= 360 / sp; me.vy *= 360 / sp; }
      me.x = Math.max(FR.x + FR.w + 20, Math.min(W - 20, me.x + me.vx * dt)); me.y = Math.max(20, Math.min(H - 20, me.y + me.vy * dt));
      // visée + tir
      var tgt = P.touch ? nearest() : null;
      if(P.touch){ if(tgt) me.a = Math.atan2(tgt.y - me.y, tgt.x - me.x); else me.a = 0; }
      else if(P.inside) me.a = Math.atan2(P.y - me.y, P.x - me.x);
      else me.a = 0;
      var fire = (P.down && !P.touch) || K.Space || (P.touch && tgt);
      me.cd -= dt;
      if(fire && me.cd <= 0){ me.cd = P.touch ? .17 : .12; S.shots++;
        bul.push({ x:me.x + Math.cos(me.a) * 18, y:me.y + Math.sin(me.a) * 18, vx:Math.cos(me.a) * 780 + me.vx * .3, vy:Math.sin(me.a) * 780 + me.vy * .3, l:.9 }); api.sfx('shoot'); }
      if(me.hitT > 0) me.hitT -= dt; else me.sh = Math.min(100, me.sh + 7 * dt);
      if(me.inv > 0) me.inv -= dt;
      // pirates
      foes.forEach(function(f){
        f.cd -= dt; if(f.hitT > 0) f.hitT -= dt;
        var tx2, ty2;
        if(f.k === 'raid'){ tx2 = f.tx; ty2 = f.ty + Math.sin(performance.now() / 600 + f.r) * 40; }
        else if(f.k === 'int'){ tx2 = me.x + 120; ty2 = me.y; }
        else { tx2 = W - 190; ty2 = H / 2 + Math.sin(performance.now() / 1400) * 140; }
        var dx = tx2 - f.x, dy = ty2 - f.y, d0 = Math.hypot(dx, dy) || 1;
        f.vx += (dx / d0 * f.sp - f.vx) * Math.min(1, 1.8 * dt); f.vy += (dy / d0 * f.sp - f.vy) * Math.min(1, 1.8 * dt);
        f.x += f.vx * dt; f.y += f.vy * dt;
        var aimX = f.k === 'raid' ? FR.x + FR.w - 10 : me.x, aimY = f.k === 'raid' ? f.ty : me.y;
        f.a = Math.atan2(aimY - f.y, aimX - f.x);
        if(f.cd <= 0 && f.x < W - 20){
          if(f.k === 'gun'){ f.cd = 1.6; for(var s = -1; s <= 1; s++){ var aa = f.a + s * .2; ebul.push({ x:f.x, y:f.y, vx:Math.cos(aa) * 300, vy:Math.sin(aa) * 300, l:3, big:true }); } }
          else { f.cd = f.k === 'int' ? 1.1 + Math.random() * .5 : 1.5 + Math.random() * .7; ebul.push({ x:f.x, y:f.y, vx:Math.cos(f.a) * 360, vy:Math.sin(f.a) * 360, l:3, cargo:f.k === 'raid' }); }
        }
        if(Math.hypot(f.x - me.x, f.y - me.y) < f.r + 12){ hurtMe(f.k === 'gun' ? 40 : 22); f.hp = 0; f.ram = true; }
      });
      // tirs du joueur
      bul.forEach(function(b){ b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
        for(var i = 0; i < foes.length; i++){ var f = foes[i]; if(f.hp > 0 && Math.hypot(b.x - f.x, b.y - f.y) < f.r + 3){ f.hp--; f.hitT = .08; b.l = 0; S.hits++; burst(b.x, b.y, C.accent, 4, 120, .3); api.sfx('hit'); break; } } });
      bul = bul.filter(function(b){ return b.l > 0 && b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < H + 10; });
      // tirs pirates
      ebul.forEach(function(b){ b.x += b.vx * dt; b.y += b.vy * dt; b.l -= dt;
        if(Math.hypot(b.x - me.x, b.y - me.y) < (b.big ? 16 : 13)){ b.l = 0; hurtMe(b.big ? 18 : 12); }
        else if(b.x < FR.x + FR.w && b.x > FR.x && b.y > FR.y && b.y < FR.y + FR.h){ b.l = 0; hurtCargo(b.big ? 6 : 4); burst(b.x, b.y, C.bad, 6, 140, .4); } });
      ebul = ebul.filter(function(b){ return b.l > 0 && b.x > -20 && b.x < W + 20 && b.y > -20 && b.y < H + 20; });
      // pirates abattus
      for(var q = foes.length - 1; q >= 0; q--){ var f = foes[q];
        if(f.hp <= 0){ foes.splice(q, 1); burst(f.x, f.y, C.warn, f.k === 'gun' ? 46 : 22, f.k === 'gun' ? 320 : 220, .8); burst(f.x, f.y, C.bad, 10, 160, .5); S.shake = Math.max(S.shake, f.k === 'gun' ? .4 : .15); api.sfx('boom');
          if(!f.ram){ S.kills++; S.score += f.pts; float(f.x, f.y - 16, '+' + f.pts, C.accent); } }
        else if(f.x < -60) foes.splice(q, 1);
      }
      tickFx(dt);
      api.hud([{ k:t.score, v:fmt(S.score) }, { k:t.time, v:clock(S.time), tone:S.time < 10 ? 'ok' : '' }, { k:t.shield, v:Math.round(me.sh) + ' %', tone:me.sh < 35 ? 'bad' : '' }, { k:t.cargo, v:Math.round(S.hull) + ' %', tone:S.hull < 35 ? 'bad' : '' }]);
    }
    function tickFx(dt){
      parts.forEach(function(p){ p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .95; p.vy *= .95; p.l -= dt; }); parts = parts.filter(function(p){ return p.l > 0; });
      floats.forEach(function(f){ f.y -= 30 * dt; f.l -= dt; }); floats = floats.filter(function(f){ return f.l > 0; });
      var warp = Math.max(0, 2.2 - (DUR - S.time)) / 2.2;
      stars.forEach(function(s){ s.x -= s.z * (40 + warp * 1600) * dt; if(s.x < 0){ s.x += W; s.y = Math.random() * H; } });
      if(S.shake > 0) S.shake -= dt; if(S.flash > 0) S.flash -= dt;
    }

    function ship(x, y, a, col, fill, sc){
      g.save(); g.translate(x, y); g.rotate(a); g.scale(sc || 1, sc || 1);
      g.fillStyle = fill; g.strokeStyle = col; g.lineWidth = 1.8 / (sc || 1);
      g.beginPath(); g.moveTo(18, 0); g.lineTo(-12, -11); g.lineTo(-6, 0); g.lineTo(-12, 11); g.closePath(); g.fill(); g.stroke(); g.restore();
    }
    function draw(){
      g.save();
      if(S.shake > 0 && !api.reduced) g.translate((Math.random() - .5) * 10 * S.shake * 4, (Math.random() - .5) * 10 * S.shake * 4);
      g.fillStyle = C.bg; g.fillRect(-20, -20, W + 40, H + 40);
      // nébuleuse de Pyro
      var neb = g.createRadialGradient(W * .78, H * .3, 10, W * .78, H * .3, W * .6); neb.addColorStop(0, C.a('bad', .14)); neb.addColorStop(.5, C.a('accent', .05)); neb.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = neb; g.fillRect(0, 0, W, H);
      var warp = Math.max(0, 2.2 - (DUR - S.time)) / 2.2;
      stars.forEach(function(s){ g.globalAlpha = .2 + s.z * .6; g.fillStyle = C.text2; g.fillRect(s.x, s.y, s.z * 1.8 + warp * 60 * s.z, s.z * 1.4); }); g.globalAlpha = 1;
      // cargo (Hull)
      g.strokeStyle = S.hull < 35 ? C.bad : C.ok; g.lineWidth = 2; g.fillStyle = C.bg2;
      g.beginPath(); g.moveTo(FR.x, FR.y + 20); g.lineTo(FR.x + FR.w - 30, FR.y); g.lineTo(FR.x + FR.w, FR.y + FR.h / 2); g.lineTo(FR.x + FR.w - 30, FR.y + FR.h); g.lineTo(FR.x, FR.y + FR.h - 20); g.closePath(); g.fill(); g.stroke();
      g.globalAlpha = .55; for(var k = 0; k < 4; k++){ g.strokeRect(FR.x + 18 + k * 30, FR.y + 44, 24, FR.h - 88); } g.globalAlpha = 1;
      g.fillStyle = C.ok; g.font = api.font(11, 'mono'); g.textAlign = 'left'; g.fillText('HULL-C · ' + Math.round(S.hull) + '%', FR.x + 8, FR.y + FR.h + 18);
      g.fillStyle = C.line2; g.fillRect(FR.x + 8, FR.y + FR.h + 24, 150, 3); g.fillStyle = S.hull < 35 ? C.bad : C.ok; g.fillRect(FR.x + 8, FR.y + FR.h + 24, 150 * S.hull / 100, 3);
      // tirs
      g.lineWidth = 2.4; g.strokeStyle = C.accent; g.beginPath(); bul.forEach(function(b){ g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); }); g.stroke();
      g.fillStyle = C.bad; ebul.forEach(function(b){ g.beginPath(); g.arc(b.x, b.y, b.big ? 4.5 : 3, 0, 6.283); g.fill(); });
      // pirates
      foes.forEach(function(f){
        var col = f.hitT > 0 ? C.text : C.bad;
        if(f.k === 'gun'){
          g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 2;
          g.beginPath(); g.moveTo(34, 0); g.lineTo(6, -24); g.lineTo(-30, -20); g.lineTo(-22, 0); g.lineTo(-30, 20); g.lineTo(6, 24); g.closePath(); g.fill(); g.stroke(); g.restore();
          g.fillStyle = C.line2; g.fillRect(f.x - 30, f.y - 42, 60, 4); g.fillStyle = C.bad; g.fillRect(f.x - 30, f.y - 42, 60 * f.hp / f.max, 4);
        } else ship(f.x, f.y, f.a, col, C.bg2, f.k === 'int' ? .9 : 1.05);
      });
      // joueur
      if(!(S.over && S.endMsg === t.dead)){
        if(me.sh > 0){ g.globalAlpha = .12 + me.sh / 100 * .25; g.strokeStyle = C.info; g.lineWidth = 1.4; g.beginPath(); g.arc(me.x, me.y, 22, 0, 6.283); g.stroke(); g.globalAlpha = 1; }
        var thr = Math.hypot(me.vx, me.vy) / 360;
        if(thr > .1){ g.save(); g.translate(me.x, me.y); g.rotate(Math.atan2(-me.vy, -me.vx)); g.fillStyle = C.a('accent', .6); g.beginPath(); g.moveTo(8, -4); g.lineTo(8 + 18 * thr + Math.random() * 6, 0); g.lineTo(8, 4); g.fill(); g.restore(); }
        ship(me.x, me.y, me.a, C.accent, C.bg2, 1.1);
      }
      parts.forEach(function(p){ g.globalAlpha = Math.max(0, p.l * 1.4); g.fillStyle = p.c; g.fillRect(p.x - 1.5, p.y - 1.5, 3, 3); }); g.globalAlpha = 1;
      floats.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 1.5); g.fillStyle = f.c; g.font = api.font(17, 'hud'); g.textAlign = 'center'; g.fillText(f.t, f.x, f.y); }); g.globalAlpha = 1;
      if(P.inside && !P.touch){ g.strokeStyle = C.accent; g.lineWidth = 1.4; g.beginPath(); g.arc(P.x, P.y, 9, 0, 6.283); g.moveTo(P.x - 14, P.y); g.lineTo(P.x - 5, P.y); g.moveTo(P.x + 5, P.y); g.lineTo(P.x + 14, P.y); g.stroke(); }
      // messages
      var msg = S.over ? S.endMsg : S.msgT > 0 ? S.msg : '';
      if(msg){ g.globalAlpha = S.over ? 1 : Math.min(1, S.msgT); g.fillStyle = S.over && S.endMsg === t.won ? C.ok : S.over ? C.bad : C.accent; g.font = api.font(30, 'hud'); g.textAlign = 'center'; g.fillText(msg, W / 2 + 80, H / 2 - 10);
        if(!S.over && S.msg === t.jump){ g.fillStyle = C.text2; g.font = api.font(15, 'body', 500); g.fillText(t.hold, W / 2 + 80, H / 2 + 18); } g.globalAlpha = 1; }
      if(S.flash > 0 && !api.reduced){ g.fillStyle = C.a('bad', S.flash); g.fillRect(0, 0, W, H); }
      g.restore();
    }
    function clock(s){ s = Math.ceil(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    return { update:update, draw:draw };
  };
})();
