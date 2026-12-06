/* Arcade · « Assaut au sol » — chargé à la demande par cu-arcade.js
   Vue de côté. Un char traverse une lune de Pyro tenue par les Nine Tails : fantassins, lance-roquettes, buggys, bunkers,
   chars pirates au sol ; chasseurs, bombardiers et barges de débarquement dans le ciel. Partie sans fin, de plus en plus dure.
   De 1 à 4 joueurs dans le MÊME véhicule (l'équipage peut grandir en pleine partie) :
     poste 0 · Pilote       : conduite (A/D, Q/D, flèches) + canon principal (clic gauche) + répartition d'énergie (1 moteurs · 2 armes · 3 boucliers)
     poste 1 · Artilleur AA : flak anti-aérienne (clic gauche), marquage d'une cible au sol pour la tourelle lourde (clic droit)
     poste 2 · Tourelle lourde : mortier de siège, tir en cloche sur le point visé (clic gauche)
     poste 3 · AA arrière   : missiles anti-aériens à verrouillage (clic gauche)
   Seul, le pilote a aussi la flak au clic droit. À 3 joueurs ou plus, le char léger (inspiré du Tumbril Nova) laisse la place
   au char de siège lourd « Drake Bastion » (création maison dans l'esprit Drake : brique blindée, treillis apparent, bandes de danger).
   Jouer ensemble rapporte : multiplicateur d'équipage, combos partagés, « feu croisé » (sol + air enchaînés par deux postes),
   cibles marquées. Réseau : l'hôte fait tourner la partie, les autres envoient leurs commandes et affichent son état (api.net).
   Rendu : décor précalculé une fois (ciel, planète, 3 plans de relief, sprites lumineux), particules en réserve bornée,
   éclairage additif. Aucun fichier image, aucune écriture en base pendant la partie. */
(function(){
  'use strict';
  var TX = {
    fr:{ score:'Score', dist:'Distance', crew:'Équipage', mult:'Bonus', hull:'Coque', shield:'Bouclier', kills:'Ennemis détruits', distS:'Distance parcourue', best:'Meilleur combo',
      roles:['Pilote', 'Artilleur AA', 'Tourelle lourde', 'AA arrière'], free:'Libre', you:'Toi', pw:['Moteurs', 'Armes', 'Boucliers'],
      start:'ASSAUT SUR LA LUNE PYRO II', start2:'Avance le plus loin possible · tiens la coque', heavy:'RENFORTS · CHÂSSIS LOURD DRAKE BASTION', heavy2:'Tourelle lourde et AA arrière opérationnelles',
      join:'{n} REJOINT L\'ÉQUIPAGE', left:'{n} A QUITTÉ L\'ÉQUIPAGE', cross:'FEU CROISÉ', marked:'CIBLE MARQUÉE', air:'MENACE AÉRIENNE', drop:'BARGE DE DÉBARQUEMENT', tank:'CHAR PIRATE EN APPROCHE',
      lost:'CHAR DÉTRUIT', wait:'Connexion à l\'équipage…', reload:'RECHARGE', P:{ rep:'Réparation', shd:'Surcharge bouclier', air:'Frappe aérienne', hex:'Obus explosifs' }, strike:'FRAPPE AÉRIENNE ALLIÉE' },
    en:{ score:'Score', dist:'Distance', crew:'Crew', mult:'Bonus', hull:'Hull', shield:'Shield', kills:'Enemies destroyed', distS:'Distance covered', best:'Best combo',
      roles:['Driver', 'AA gunner', 'Heavy turret', 'Rear AA'], free:'Open', you:'You', pw:['Engines', 'Weapons', 'Shields'],
      start:'ASSAULT ON PYRO II\'S MOON', start2:'Push as far as you can · keep the hull alive', heavy:'REINFORCEMENTS · DRAKE BASTION HEAVY CHASSIS', heavy2:'Heavy turret and rear AA online',
      join:'{n} JOINED THE CREW', left:'{n} LEFT THE CREW', cross:'CROSSFIRE', marked:'TARGET MARKED', air:'AIR THREAT', drop:'DROPSHIP INBOUND', tank:'PIRATE TANK INBOUND',
      lost:'TANK DESTROYED', wait:'Connecting to the crew…', reload:'RELOAD', P:{ rep:'Repair', shd:'Shield overcharge', air:'Air strike', hex:'Explosive shells' }, strike:'ALLIED AIR STRIKE' }
  };
  var MULT = [1, 1.3, 1.6, 2];           // multiplicateur d'équipage (1 à 4 joueurs)
  var PXM = 12;                          // 12 px = 1 m
  var GROUND = 452;                      // niveau moyen du sol
  var CAMX = 250;                        // position du char à l'écran
  var MAXP = 520;                        // particules au plus

  (window.CUGames = window.CUGames || {}).assaut = function(api){
    var g = api.g, W = api.W, H = api.H, C = api.col, t = TX[api.lang] || TX.fr, P = api.ptr, K = api.keys;
    var net = api.net || null, role = net ? net.role : 'solo', host = role !== 'guest', mySeat = net ? net.seat() : 0;
    var seed = api.seed || Math.floor(Math.random() * 1e9);
    var SEATC = ['accent', 'info', 'ok', 'warn'];

    /* ---------- hasard reproductible (terrain identique chez tous les joueurs) ---------- */
    function mul32(a){ return function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var r = Math.imul(a ^ a >>> 15, 1 | a); r = r + Math.imul(r ^ r >>> 7, 61 | r) ^ r; return ((r ^ r >>> 14) >>> 0) / 4294967296; }; }
    var rs = mul32(seed), PH = [rs() * 6.28, rs() * 6.28, rs() * 6.28, rs() * 6.28, rs() * 6.28];
    function R(a, b){ return a + Math.random() * (b - a); }
    function ground(x){ return GROUND - (16 * Math.sin(x * .0031 + PH[0]) + 10 * Math.sin(x * .0083 + PH[1]) + 4.5 * Math.sin(x * .021 + PH[2]) + 1.6 * Math.sin(x * .057 + PH[3])); }
    function slope(x){ return Math.atan2(ground(x + 6) - ground(x - 6), 12); }
    function hash(n){ n = Math.sin(n * 127.1 + seed * .0001) * 43758.5453; return n - Math.floor(n); }

    /* ---------- précalculs : décor + sprites lumineux (une seule fois) ---------- */
    function cnv(w, h){ var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function rgb(k){ var v = C.raw[k] || C.raw.text; return [v[0], v[1], v[2]]; }
    function mix(k1, k2, f){ var a = rgb(k1), b = rgb(k2); return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * f) + ',' + Math.round(a[1] + (b[1] - a[1]) * f) + ',' + Math.round(a[2] + (b[2] - a[2]) * f) + ')'; }
    function glow(k, sz, core){ var c = cnv(sz, sz), x = c.getContext('2d'), v = rgb(k), gr = x.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
      gr.addColorStop(0, 'rgba(255,255,255,' + (core || .9) + ')'); gr.addColorStop(.18, 'rgba(' + v + ',.85)'); gr.addColorStop(.5, 'rgba(' + v + ',.28)'); gr.addColorStop(1, 'rgba(' + v + ',0)');
      x.fillStyle = gr; x.fillRect(0, 0, sz, sz); return c; }
    function puff(){ var c = cnv(64, 64), x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(70,66,62,.55)'); gr.addColorStop(.55, 'rgba(48,46,44,.32)'); gr.addColorStop(1, 'rgba(30,30,30,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return c; }
    var SP = { fire:glow('accent', 96), warn:glow('warn', 96), info:glow('info', 64), bad:glow('bad', 64), ok:glow('ok', 64), white:glow('text', 64, 1), smoke:puff() };

    // ciel : dégradé, étoiles, géante gazeuse Pyro II avec anneaux, petite lune
    // ciel : dégradé chaud vers l'horizon, étoiles, géante gazeuse Pyro II (anneaux devant / derrière), petite lune
    var SKY = cnv(W, H); (function(){
      var x = SKY.getContext('2d'), gr = x.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, mix('bg', 'info', .04)); gr.addColorStop(.42, mix('bg', 'accent', .06)); gr.addColorStop(.68, mix('bg', 'accent', .2)); gr.addColorStop(.8, mix('bg', 'bad', .26)); gr.addColorStop(1, mix('bg', 'bad', .12));
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
      var r2 = mul32(seed + 7); for(var i = 0; i < 320; i++){ var sx = r2() * W, sy = r2() * H * .62, z = r2(), fade = Math.max(0, 1 - sy / (H * .62)); x.fillStyle = 'rgba(' + rgb(z > .97 ? 'info' : 'text') + ',' + (.12 + z * .6) * fade + ')'; x.fillRect(sx, sy, z > .95 ? 2 : 1, z > .95 ? 2 : 1); }
      // voie lactée : bande diffuse
      x.save(); x.translate(W * .3, H * .2); x.rotate(-.35); var mw = x.createLinearGradient(0, -60, 0, 60); mw.addColorStop(0, 'rgba(255,255,255,0)'); mw.addColorStop(.5, 'rgba(' + rgb('text2') + ',.05)'); mw.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = mw; x.fillRect(-500, -60, 1000, 120); x.restore();
      var px = 690, py = 168, pr = 138;
      function ring(front){ x.save(); x.translate(px, py); x.rotate(-.2); x.beginPath(); x.ellipse(0, 0, pr * 1.9, 30, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); x.ellipse(0, 0, pr * 1.45, 20, 0, front ? Math.PI : Math.PI * 2, front ? 0 : Math.PI, true); x.closePath();
        var rg = x.createLinearGradient(-pr * 1.9, 0, pr * 1.9, 0); rg.addColorStop(0, 'rgba(' + rgb('accent') + ',.05)'); rg.addColorStop(.35, 'rgba(' + rgb('accent') + ',.28)'); rg.addColorStop(.7, 'rgba(' + rgb('warn') + ',.18)'); rg.addColorStop(1, 'rgba(' + rgb('accent') + ',.04)');
        x.fillStyle = rg; x.fill(); x.strokeStyle = 'rgba(' + rgb('accent') + ',.12)'; x.lineWidth = 1; for(var k = 0; k < 5; k++){ x.beginPath(); x.ellipse(0, 0, pr * (1.5 + k * .09), 21 + k * 2, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2); x.stroke(); } x.restore(); }
      ring(false);
      x.save(); x.beginPath(); x.arc(px, py, pr, 0, 6.283); x.clip();
      var pg = x.createRadialGradient(px - 50, py - 60, 10, px, py, pr); pg.addColorStop(0, mix('bg2', 'warn', .55)); pg.addColorStop(.5, mix('bg2', 'accent', .38)); pg.addColorStop(1, mix('bg', 'bad', .3));
      x.fillStyle = pg; x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      for(var b = 0; b < 22; b++){ var by = py - pr + b * 13 + r2() * 6; x.globalAlpha = .1 + r2() * .16; x.fillStyle = b % 3 ? mix('bg', 'accent', .6) : mix('bg', 'bad', .5); x.beginPath(); x.ellipse(px, by, pr * 1.3, 2 + r2() * 6, -.2, 0, 6.283); x.fill(); }
      x.globalAlpha = .35; x.fillStyle = mix('bg', 'bad', .6); x.beginPath(); x.ellipse(px + 40, py + 30, 22, 10, -.2, 0, 6.283); x.fill();   // tempête
      x.globalAlpha = 1; var sh = x.createLinearGradient(px - pr, py - pr, px + pr, py + pr); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(.55, 'rgba(0,0,0,.3)'); sh.addColorStop(1, 'rgba(0,0,0,.88)'); x.fillStyle = sh; x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      x.restore();
      var at = x.createRadialGradient(px, py, pr * .96, px, py, pr * 1.14); at.addColorStop(0, 'rgba(' + rgb('accent') + ',.35)'); at.addColorStop(1, 'rgba(' + rgb('accent') + ',0)'); x.fillStyle = at; x.beginPath(); x.arc(px, py, pr * 1.14, 0, 6.283); x.arc(px, py, pr * .96, 0, 6.283, true); x.fill();
      ring(true);
      x.fillStyle = mix('bg2', 'text2', .3); x.beginPath(); x.arc(168, 92, 15, 0, 6.283); x.fill(); var ms = x.createLinearGradient(150, 80, 186, 104); ms.addColorStop(0, 'rgba(0,0,0,0)'); ms.addColorStop(.6, 'rgba(0,0,0,.6)'); ms.addColorStop(1, 'rgba(0,0,0,.9)'); x.fillStyle = ms; x.beginPath(); x.arc(168, 92, 15.5, 0, 6.283); x.fill();
    })();
    // reliefs : crêtes « ridgées » qui bouclent sans couture sur 2048 px, remplies en volume (crête éclairée, brume vers le bas)
    var TW = 2048;
    function layer(hBase, amp, rough, tone, haze, rim, deco){
      // crête fractale (déplacement du point milieu, en boucle) : vraie ligne de montagnes, sans motif répété
      var c = cnv(TW, H), x = c.getContext('2d'), r3 = mul32(seed + hBase), N = 1024, hs = new Array(N), step = N / 8;
      for(var i = 0; i < N; i += step) hs[i] = r3();
      for(var sc = .5; step > 1; step /= 2, sc *= rough){ for(var k = step / 2; k < N; k += step){ var a = hs[k - step / 2], b = hs[(k + step / 2) % N]; hs[k] = (a + b) / 2 + (r3() - .5) * sc; } }
      var mn = Math.min.apply(null, hs), mx = Math.max.apply(null, hs), top = hs.map(function(v){ return hBase - amp * (v - mn) / (mx - mn); });
      var minY = hBase - amp, path = function(){ x.beginPath(); x.moveTo(0, H); top.forEach(function(y, i){ x.lineTo(i * 2, y); }); x.lineTo(TW, top[0]); x.lineTo(TW, H); x.closePath(); };
      var gr = x.createLinearGradient(0, minY, 0, H); gr.addColorStop(0, mix('bg', 'accent', tone + .1)); gr.addColorStop(.3, mix('bg', 'accent', tone)); gr.addColorStop(1, mix('bg', 'bad', haze));
      path(); x.fillStyle = gr; x.fill();
      // relief : la même crête décalée en bas à droite assombrit les versants à l'ombre (lumière venant de la planète, à gauche)
      x.save(); path(); x.clip();
      x.translate(9, 14); path(); x.fillStyle = 'rgba(0,0,0,.28)'; x.fill(); x.translate(-9, -14);
      x.translate(18, 34); path(); x.fillStyle = 'rgba(0,0,0,.22)'; x.fill(); x.translate(-18, -34);
      var hz = x.createLinearGradient(0, hBase - amp * .3, 0, hBase + 30); hz.addColorStop(0, 'rgba(' + rgb('accent') + ',0)'); hz.addColorStop(1, 'rgba(' + rgb('accent') + ',' + rim * .22 + ')'); x.fillStyle = hz; x.fillRect(0, hBase - amp, TW, amp + 80);
      x.restore();
      x.strokeStyle = 'rgba(' + rgb('accent') + ',' + rim + ')'; x.lineWidth = 1; x.beginPath(); top.forEach(function(y, i){ if(i) x.lineTo(i * 2, y); else x.moveTo(0, y); }); x.lineTo(TW, top[0]); x.stroke();
      if(deco) deco(x, top, r3);
      return c;
    }
    var L1 = layer(336, 150, .58, .1, .22, .22);
    var L2 = layer(384, 96, .55, .07, .12, .34, function(x, top, r3){
      // silhouettes pleines : antennes relais, dômes d'habitat, épave de vaisseau échouée, feux d'obstacle
      var dk = mix('bg', 'accent', .05), ln = 'rgba(' + rgb('accent') + ',.4)';
      for(var i = 0; i < 8; i++){
        var px = Math.floor(160 + i * (TW - 320) / 8 + r3() * 120), y = top[Math.round(px / 2)] + 4, kd = r3();
        x.fillStyle = dk; x.strokeStyle = ln; x.lineWidth = 1;
        if(kd < .33){ var hh = 70 + r3() * 50; x.beginPath(); x.moveTo(px - 12, y); x.lineTo(px - 2, y - hh); x.lineTo(px + 2, y - hh); x.lineTo(px + 12, y); x.closePath(); x.fill(); x.stroke(); x.beginPath(); for(var k = 0; k < 6; k++){ var yy = y - hh * k / 6, w1 = 12 - 10 * k / 6; x.moveTo(px - w1, yy); x.lineTo(px + w1 * .8, yy - hh / 6); } x.stroke(); x.fillStyle = 'rgba(' + rgb('bad') + ',.95)'; x.fillRect(px - 2, y - hh - 4, 4, 4); }
        else if(kd < .66){ var r = 20 + r3() * 18; x.beginPath(); x.arc(px, y, r, Math.PI, 0); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.arc(px, y, r * .62, Math.PI, 0); x.stroke(); x.beginPath(); x.moveTo(px + r, y - 6); x.lineTo(px + r + 26, y - 6); x.lineTo(px + r + 26, y); x.stroke(); x.fillStyle = 'rgba(' + rgb('info') + ',.5)'; x.fillRect(px - 6, y - r * .5, 3, 2); x.fillRect(px + 4, y - r * .4, 3, 2); }
        else { x.save(); x.translate(px, y + 6); x.rotate(-.12); x.beginPath(); x.moveTo(-90, 0); x.lineTo(-70, -30); x.lineTo(30, -40); x.lineTo(80, -18); x.lineTo(74, 0); x.closePath(); x.fill(); x.stroke(); x.beginPath(); for(var q = -60; q < 60; q += 14){ x.moveTo(q, -34); x.lineTo(q + 8, 0); } x.stroke(); x.beginPath(); x.moveTo(-40, -32); x.lineTo(-56, -64); x.lineTo(-48, -66); x.lineTo(-30, -34); x.closePath(); x.fill(); x.stroke(); x.restore(); }
      }
    });
    var L3 = layer(430, 52, .52, .06, .05, .5);
    var VIG = cnv(W, H); (function(){ var x = VIG.getContext('2d'), gr = x.createRadialGradient(W / 2, H * .55, H * .3, W / 2, H * .55, W * .7); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.66)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
      var hz = x.createLinearGradient(0, H * .62, 0, H * .86); hz.addColorStop(0, 'rgba(' + rgb('accent') + ',0)'); hz.addColorStop(.5, 'rgba(' + rgb('accent') + ',.05)'); hz.addColorStop(1, 'rgba(' + rgb('accent') + ',0)'); x.fillStyle = hz; x.fillRect(0, 0, W, H); })();

    /* ---------- état ---------- */
    var V = { x:0, v:0, hp:100, max:100, sh:60, shMax:60, shT:0, pw:0, heavy:false, morph:0, hurt:0, ang:0, y:GROUND, bob:0, dist:0,
      ca:-.12, aa:-.9, ma:-.8, a2:-.9, cr:0, ar:0, mr:0, rcd:[0, 0, 0, 0], heat:0, over:false, aaSide:1 };
    var S = { el:0, score:0, kills:0, chain:0, chainT:0, best:1, last:null, msg:t.start, msg2:t.start2, msgT:3.5, shake:0, flash:0, over:false, endT:0,
      sp:{ inf:2, air:14, bnk:24, drp:40, tnk:70, bmb:55 }, hex:0, strike:null, wait:role === 'guest', mark:null, seq:1 };
    var seats = net ? net.seats() : [{ id:'me', name:'' }, null, null, null];
    var E = [], PB = [], EB = [], PK = [], FX = [], DC = [], LT = [], FL = [];
    var IN = [blank(), blank(), blank(), blank()];   // commandes de chaque poste
    function blank(){ return { ax:600, ay:300, f1:false, f2:false, mv:0, pw:-1, mk:false }; }
    function crewN(){ var n = 0; for(var i = 0; i < 4; i++) if(seats[i]) n++; return Math.max(1, n); }
    function manned(s){ return !!seats[s]; }
    function nid(){ return S.seq++; }

    /* ---------- géométrie des deux chars (origine : milieu du train, au sol ; nez à droite) ---------- */
    var LIGHT = { len:212, wh:[-70, -44, -18, 8, 34, 60], wr:14, idl:[-94, -24, 11], spr:[94, -26, 13], rol:[-60, -20, 20, 56], top:-45, hp:100, sh:60,
      skirt:[-104, -46, 100, -46, 112, -34, 106, -24, -98, -24, -106, -32], hull:[-106, -46, -108, -62, -98, -66, 44, -66, 116, -50, 112, -46],
      tur:[-74, -66, -80, -80, -66, -90, 24, -92, 52, -81, 58, -70, 46, -66], piv:[58, -76], blen:124, aa:[-50, -92], hv:null, a2:null, hl:[110, -54], tl:[-106, -58], ex:[-108, -60], h:96 };
    var HEAVY = { len:336, wh:[-126, -92, -58, -24, 10, 44, 78, 112], wr:15, idl:[-154, -26, 12], spr:[152, -28, 14], rol:[-118, -70, -22, 26, 74, 118], top:-49, hp:170, sh:90,
      skirt:[-166, -50, 160, -50, 174, -36, 168, -26, -160, -26, -168, -36], hull:[-168, -50, -172, -74, -160, -80, 100, -80, 176, -56, 172, -50],
      cas:[-152, -80, -148, -100, -36, -100, -30, -80],
      tur:[0, -80, -6, -96, 10, -108, 84, -110, 110, -97, 118, -86, 104, -80], piv:[116, -93], blen:142, aa:[-52, -102], hv:[-104, -100], a2:[-146, -102], hl:[170, -60], tl:[-170, -66], ex:[-172, -70], h:116 };
    function D(){ return V.heavy ? HEAVY : LIGHT; }
    // point du monde d'un point local du char (rotation selon la pente)
    function W2(lx, ly){ var c = Math.cos(V.ang), s = Math.sin(V.ang); return { x:V.x + lx * c - ly * s, y:V.y + lx * s + ly * c }; }
    function muzzle(){ var d = D(), p = W2(d.piv[0], d.piv[1]), a = V.ang + V.ca; return { x:p.x + Math.cos(a) * d.blen, y:p.y + Math.sin(a) * d.blen, a:a }; }

    /* ---------- particules (réserve bornée) ---------- */
    function fx(o){ if(FX.length >= MAXP) FX.shift(); o.ml = o.l; FX.push(o); return o; }
    function light(x, y, r, k, a){ LT.push({ x:x, y:y, r:r, k:k || 'fire', a:a == null ? 1 : a }); }
    function boom(x, y, sz, opt){
      opt = opt || {}; var gx = ground(x), onG = y > gx - 14;
      fx({ k:'flash', x:x, y:y, s:sz * 3.2, l:.22, c:'warn' });
      fx({ k:'ring', x:x, y:y, s:sz * .4, vs:sz * 7, l:.42 });
      var nf = Math.min(14, 4 + sz / 5);
      for(var i = 0; i < nf; i++){ var a = R(0, 6.28), v = R(.2, 1) * sz * 3.2; fx({ k:'fire', x:x, y:y, vx:Math.cos(a) * v, vy:Math.sin(a) * v - (onG ? sz : 0), s:R(.4, .9) * sz * 1.6, l:R(.35, .7), dr:.9 }); }
      for(var j = 0; j < nf; j++){ var a2 = R(0, 6.28), v2 = R(.1, .6) * sz * 2; fx({ k:'smoke', x:x + R(-sz, sz) * .4, y:y, vx:Math.cos(a2) * v2, vy:Math.sin(a2) * v2 - 18 - (onG ? sz * .8 : 0), s:R(.8, 1.4) * sz, gs:sz * 1.3, l:R(1.2, 2.4), dr:.96 }); }
      for(var k = 0; k < nf + 6; k++){ var a3 = R(0, 6.28), v3 = R(.5, 1.4) * sz * 8; fx({ k:'spark', x:x, y:y, vx:Math.cos(a3) * v3, vy:Math.sin(a3) * v3 - (onG ? 120 : 0), l:R(.25, .6), gr:420 }); }
      if(sz >= 14) for(var m = 0; m < Math.min(10, sz / 3); m++) fx({ k:'deb', x:x, y:y - 4, vx:R(-1, 1) * sz * 6, vy:-R(.4, 1.2) * sz * 9, r:R(0, 6), vr:R(-12, 12), s:R(2, 5), l:R(1.2, 2.4), gr:620, c:opt.c || 'accent' });
      if(onG){ DC.push({ x:x, r:sz * 1.4, l:9, ml:9 }); if(DC.length > 34) DC.shift(); for(var q = 0; q < 6; q++) fx({ k:'dust', x:x + R(-sz, sz), y:gx, vx:R(-60, 60), vy:-R(10, 60), s:R(10, 22), gs:30, l:R(.8, 1.6), dr:.94 }); }
      S.shake = Math.min(.6, S.shake + sz / 90);
    }

    /* ---------- apparitions (hôte) ---------- */
    function edgeX(){ return V.x - CAMX + W + 60; }
    function spawn(k, extra){
      var x = edgeX() + R(0, 120), e = { id:nid(), k:k, x:x, y:ground(x), vx:0, vy:0, hp:1, t:0, cd:R(1, 2.4), ph:R(0, 6), hit:0, st:0 };
      var lv = S.lv;
      if(k === 'inf'){ e.hp = 1; e.vx = -R(26, 44); e.range = R(260, 460); }
      else if(k === 'rkt'){ e.hp = 1; e.vx = -R(20, 30); e.range = R(480, 600); e.cd = R(2, 3.4); }
      else if(k === 'bug'){ e.hp = 5 + lv; e.vx = -R(110, 150); e.range = R(220, 320); e.cd = .8; }
      else if(k === 'bnk'){ e.hp = 9 + lv * 2; e.cd = 2.2; }
      else if(k === 'tnk'){ e.hp = 16 + lv * 3; e.vx = -55; e.range = R(460, 560); e.cd = 3.2; }
      else if(k === 'ftr'){ e.hp = 3 + Math.floor(lv / 2); e.y = R(70, 190); e.vx = -R(300, 360); e.cd = .5; e.dive = 0; e.by = e.y; }
      else if(k === 'bmb'){ e.hp = 9 + lv; e.y = R(60, 90); e.vx = -130; e.cd = .6; }
      else if(k === 'drp'){ e.hp = 14 + lv * 2; e.y = -40; e.vx = -150; e.off = R(440, 560); e.tx = V.x + e.off; e.cd = 0; e.st = 0; e.left = 4; }
      if(extra) for(var q in extra) e[q] = extra[q];
      E.push(e); return e;
    }
    function director(dt){
      var d = V.dist, n = crewN(), cf = .6 + .4 * n, lv = S.lv = Math.min(12, Math.floor(d / 260));
      var SPd = S.sp;
      SPd.inf -= dt; if(SPd.inf <= 0){ SPd.inf = Math.max(1.1, 4.6 - d / 420) / cf; var grp = 1 + Math.floor(R(0, 2 + lv / 2)); for(var i = 0; i < grp; i++) spawn(Math.random() < .22 + lv * .02 ? 'rkt' : 'inf', { x:edgeX() + i * 26 + R(0, 40) }); if(d > 120 && Math.random() < .25 + lv * .03) spawn('bug'); }
      if(d > 90){ SPd.air -= dt; if(SPd.air <= 0){ SPd.air = Math.max(2.4, 9 - d / 380) / cf; var nf = 1 + (lv > 3 && Math.random() < .5 ? 1 : 0); for(var j = 0; j < nf; j++) spawn('ftr', { x:edgeX() + j * 70, y:R(70, 170) }); if(S.el > 3) msg(t.air, '', 1.4); } }
      if(d > 380){ SPd.bnk -= dt; if(SPd.bnk <= 0){ SPd.bnk = R(18, 26) / cf; spawn('bnk', { x:edgeX() + 300 }); } }
      if(d > 520){ SPd.drp -= dt; if(SPd.drp <= 0){ SPd.drp = Math.max(16, 34 - lv * 1.5) / cf; spawn('drp'); msg(t.drop, '', 2); } }
      if(d > 900){ SPd.bmb -= dt; if(SPd.bmb <= 0){ SPd.bmb = Math.max(14, 30 - lv) / cf; spawn('bmb'); } }
      if(d > 1300){ SPd.tnk -= dt; if(SPd.tnk <= 0){ SPd.tnk = Math.max(18, 40 - lv * 1.5) / cf; spawn('tnk', { x:edgeX() + 200 }); msg(t.tank, '', 2); } }
    }
    function msg(a, b, d){ S.msg = a; S.msg2 = b || ''; S.msgT = d || 2.2; if(host) ev({ k:'m', a:a, b:b || '', d:d || 2.2 }); }

    /* ---------- événements réseau (hôte → équipage) ---------- */
    var EVQ = [];
    function ev(o){ if(net && host) EVQ.push(o); }
    function shot(o){ o.id = o.id || nid(); PB.push(o); ev({ k:'s', o:pack(o) }); return o; }
    function eshot(o){ o.id = o.id || nid(); EB.push(o); ev({ k:'es', o:pack(o) }); return o; }
    function pack(o){ return [o.id, o.k, Math.round(o.x), Math.round(o.y), Math.round(o.vx), Math.round(o.vy), o.s || 0, o.tg || 0]; }
    function unpack(a){ return { id:a[0], k:a[1], x:a[2], y:a[3], vx:a[4], vy:a[5], s:a[6], tg:a[7], l:6 }; }

    /* ---------- tirs des postes ---------- */
    function fire(s, dt){
      var I = IN[s], rmul = V.pw === 1 ? .65 : 1;
      if(s === 0){
        // canon principal : élévation bornée (-28° .. +6°), obus quasi tendu
        var d = D(), pv = W2(d.piv[0], d.piv[1]), want = Math.atan2(I.ay - pv.y, I.ax - pv.x) - V.ang;
        V.ca += (Math.max(-.55, Math.min(.32, want)) - V.ca) * Math.min(1, dt * 7);
        if(I.f1 && V.rcd[0] <= 0){
          V.rcd[0] = 1.05 * rmul; V.cr = 1; var m = muzzle(), sp = 1050;
          shot({ k:'sh', x:m.x, y:m.y, vx:Math.cos(m.a) * sp + V.v, vy:Math.sin(m.a) * sp, s:0, l:3, hex:S.hex > 0 });
          ev({ k:'mz', s:0 }); muzzleFx(0);
        }
        // seul à bord (solo, ou équipage sans artilleur) : le pilote a aussi la flak au clic droit
        if(pilotAA()){ fireAA(1, I, dt, rmul, true); }
      }
      else if(s === 1 || s === 3){
        if(s === 1) fireAA(1, I, dt, rmul);
        else {
          var p3 = aaPos(3); V.a2 += (Math.atan2(I.ay - p3.y, I.ax - p3.x) - V.a2) * Math.min(1, dt * 8);
          if(I.f1 && V.rcd[3] <= 0){
            V.rcd[3] = 1.5 * rmul;
            var tg = nearestAir(I.ax, I.ay, 260);
            for(var k = 0; k < 2; k++) shot({ k:'ms', x:p3.x, y:p3.y - 4, vx:Math.cos(V.a2) * 160 + R(-30, 30), vy:Math.sin(V.a2) * 160 - 40 * k, s:3, tg:tg ? tg.id : 0, l:4 });
            ev({ k:'mz', s:3 }); muzzleFx(3);
          }
        }
        if(s === 1 && I.mk){ I.mk = false; var gt = nearestGround(I.ax, 160); if(gt){ S.mark = { id:gt.id, l:7 }; msg(t.marked, '', 1); } }
      }
      else if(s === 2){
        // mortier de siège : tir en cloche, temps de vol 1,6 s vers le point visé
        var p2 = W2(HEAVY.hv[0], HEAVY.hv[1] - 18), tx = I.ax, ty = ground(tx), T2 = 1.6, gv = 420;
        V.ma = Math.atan2((ty - p2.y - .5 * gv * T2 * T2) / T2, (tx - p2.x) / T2);
        if(I.f1 && V.rcd[2] <= 0 && tx > V.x + 40){
          V.rcd[2] = 2.4 * rmul; V.mr = 1;
          shot({ k:'mo', x:p2.x, y:p2.y, vx:(tx - p2.x) / T2, vy:(ty - p2.y - .5 * gv * T2 * T2) / T2, s:2, l:4 });
          ev({ k:'mz', s:2 }); muzzleFx(2);
        }
      }
    }
    function aaPos(s){ var d = D(); if(s === 3 && d.a2) return W2(d.a2[0], d.a2[1] - 12); return W2(d.aa[0], d.aa[1] - 9); }
    function pilotAA(){ return role === 'solo' || (host && !seats[1]); }
    function fireAA(s, I, dt, rmul, byPilot){
      var p = aaPos(1), want = Math.atan2(I.ay - p.y, I.ax - p.x);
      if(want > -.05) want = want < Math.PI / 2 ? -.05 : -Math.PI + .05;   // la flak ne tire que vers le ciel
      V.aa += (want - V.aa) * Math.min(1, dt * 12);
      var firing = byPilot ? I.f2 : I.f1;
      if(firing && !V.over && V.rcd[1] <= 0){
        V.rcd[1] = .085 * rmul; V.aaSide = -V.aaSide; V.ar = 1; V.heat += 7.5;
        var sp = 1150, sp2 = R(-.025, .025);
        shot({ k:'fl', x:p.x + Math.cos(V.aa) * 22, y:p.y + Math.sin(V.aa) * 22 + V.aaSide * 2, vx:Math.cos(V.aa + sp2) * sp + V.v, vy:Math.sin(V.aa + sp2) * sp, s:1, l:.9 });
        if(V.heat >= 100){ V.over = true; }
      }
      else V.heat = Math.max(0, V.heat - dt * (V.over ? 38 : 30));
      if(V.over && V.heat <= 20) V.over = false;
    }
    function muzzleFx(s){
      if(s === 0){ var m = muzzle(); fx({ k:'flash', x:m.x, y:m.y, s:120, l:.12, c:'warn' }); for(var i = 0; i < 7; i++) fx({ k:'smoke', x:m.x, y:m.y, vx:Math.cos(m.a + R(-.6, .6)) * R(40, 140) + V.v, vy:Math.sin(m.a + R(-.6, .6)) * R(40, 120) - 10, s:R(10, 18), gs:26, l:R(.7, 1.3), dr:.92 });
        fx({ k:'cone', x:m.x, y:m.y, a:m.a, l:.08 }); for(var j = 0; j < 8; j++) fx({ k:'dust', x:V.x + R(40, 120), y:ground(V.x + 80), vx:R(20, 120), vy:-R(10, 40), s:R(8, 16), gs:20, l:R(.5, 1), dr:.93 }); S.shake = Math.max(S.shake, .22); V.bob = -3; api.sfx('boom'); }
      else if(s === 2){ var p = W2(HEAVY.hv[0], HEAVY.hv[1] - 18); fx({ k:'flash', x:p.x + Math.cos(V.ma) * 52, y:p.y + Math.sin(V.ma) * 52, s:140, l:.14, c:'fire' }); for(var k = 0; k < 9; k++) fx({ k:'smoke', x:p.x + Math.cos(V.ma) * 40, y:p.y + Math.sin(V.ma) * 40, vx:R(-60, 60), vy:-R(40, 120), s:R(12, 20), gs:30, l:R(1, 1.8), dr:.94 }); S.shake = Math.max(S.shake, .3); api.sfx('boom'); }
      else if(s === 3){ var q = aaPos(3); fx({ k:'flash', x:q.x, y:q.y, s:50, l:.1, c:'warn' }); api.sfx('missile'); }
    }
    function nearestAir(x, y, maxD){ var b = null, bd = maxD * maxD; E.forEach(function(e){ if(!air(e) || e.hp <= 0) return; var dd = (e.x - x) * (e.x - x) + (e.y - y) * (e.y - y); if(dd < bd){ bd = dd; b = e; } }); return b; }
    function nearestGround(x, maxD){ var b = null, bd = maxD; E.forEach(function(e){ if(air(e) || e.hp <= 0) return; var dd = Math.abs(e.x - x); if(dd < bd){ bd = dd; b = e; } }); return b; }
    function air(e){ return e.k === 'ftr' || e.k === 'bmb' || e.k === 'drp'; }
    function byId(id){ for(var i = 0; i < E.length; i++) if(E[i].id === id) return E[i]; return null; }

    /* ---------- dégâts, score, combos ---------- */
    var PTS = { inf:60, rkt:90, bug:220, bnk:400, tnk:700, ftr:260, bmb:500, drp:650 };
    function damage(e, n, s){
      if(e.hp <= 0) return;
      if(S.mark && S.mark.id === e.id && s === 2) n *= 2;
      e.hp -= n; e.hit = .12;
      if(e.hp <= 0) kill(e, s);
    }
    function kill(e, s){
      e.hp = 0; e.dead = true;
      var big = e.k === 'tnk' || e.k === 'drp' || e.k === 'bmb' || e.k === 'bnk';
      boom(e.x, e.y - (air(e) ? 0 : 10), big ? 34 : e.k === 'bug' || e.k === 'ftr' ? 20 : 9, { c:air(e) ? 'bad' : 'accent' });
      ev({ k:'x', id:e.id, b:big ? 34 : e.k === 'bug' || e.k === 'ftr' ? 20 : 9, x:Math.round(e.x), y:Math.round(e.y) });
      if(air(e) && e.k !== 'drp'){ e.crash = true; }
      S.kills++; S.chain = S.chainT > 0 ? S.chain + 1 : 1; S.chainT = 1.6; S.best = Math.max(S.best, Math.min(5, 1 + S.chain * .25));
      var combo = Math.min(5, 1 + (S.chain - 1) * .25), pts = Math.round((PTS[e.k] || 50) * combo * MULT[crewN() - 1]);
      S.score += pts; floatTxt(e.x, e.y - 30, '+' + pts, SEATC[s] || 'accent');
      // feu croisé : un poste abat au sol, un autre en l'air, dans la seconde
      var dom = air(e) ? 'air' : 'gnd';
      if(S.last && S.last.s !== s && S.last.d !== dom && S.el - S.last.at < 1.1){ var cb = Math.round(300 * MULT[crewN() - 1]); S.score += cb; floatTxt(e.x, e.y - 52, t.cross + ' +' + cb, 'ok'); msg(t.cross, '+' + cb, 1); api.sfx('power'); }
      S.last = { s:s, d:dom, at:S.el };
      if(S.mark && S.mark.id === e.id) S.mark = null;
      if(Math.random() < (big ? .55 : e.k === 'bug' || e.k === 'ftr' ? .14 : .045)){ var pool = V.hp < V.max * .6 ? ['rep', 'rep', 'shd', 'air', 'hex'] : ['shd', 'air', 'hex'], ty = pool[Math.floor(Math.random() * pool.length)]; var px = Math.max(e.x, V.x + 160); PK.push({ id:nid(), k:ty, x:px, t:0 }); ev({ k:'pk', id:PK[PK.length - 1].id, t:ty, x:Math.round(px) }); }
    }
    function floatTxt(x, y, s, c){ FL.push({ x:x, y:y, s:s, c:c, l:1.1 }); if(host) ev({ k:'f', x:Math.round(x), y:Math.round(y), s:s, c:c }); }
    function hurtTank(n, x, y){
      if(S.over) return;
      V.shT = 2.6; V.hurt = .3;
      if(V.sh > 0){ var a = Math.min(V.sh, n); V.sh -= a; n -= a; fx({ k:'shield', x:x, y:y, l:.35 }); }
      if(n > 0){ V.hp -= n; S.flash = .12; for(var i = 0; i < 6; i++) fx({ k:'spark', x:x, y:y, vx:R(-200, 200), vy:-R(60, 260), l:R(.2, .5), gr:420 }); api.sfx('hurt'); }
      S.shake = Math.max(S.shake, .15);
      if(V.hp <= 0){ V.hp = 0; die(); }
    }
    function die(){
      S.over = true; S.endT = 2.6; msg(t.lost, '', 3);
      for(var i = 0; i < 5; i++) (function(k){ setTimeout(function(){ boom(V.x + R(-80, 80), V.y - R(10, 50), 40 - k * 4); }, k * 180); })(i);
      ev({ k:'die' });
    }

    /* ---------- mise à jour (hôte / solo) ---------- */
    function hostUpdate(dt){
      S.el += dt; if(S.chainT > 0){ S.chainT -= dt; if(S.chainT <= 0) S.chain = 0; }
      if(S.hex > 0) S.hex -= dt; if(S.mark){ S.mark.l -= dt; var me2 = byId(S.mark.id); if(S.mark.l <= 0 || !me2 || me2.hp <= 0) S.mark = null; }
      // équipage : passage au char lourd à 3 joueurs
      if(!V.heavy && crewN() >= 3 && V.morph === 0){ V.morph = .001; msg(t.heavy, t.heavy2, 3.4); ev({ k:'hv' }); }
      morphStep(dt);
      // énergie (pilote)
      var I0 = IN[0]; if(I0.pw >= 0 && I0.pw <= 2){ V.pw = I0.pw; I0.pw = -1; }
      // conduite
      if(!S.over){
        var top = (V.heavy ? 118 : 150) * (V.pw === 0 ? 1.35 : 1), want = I0.mv > 0 ? top : I0.mv < 0 ? -62 : 34;   // sans commande, le char avance au pas
        V.v += (want - V.v) * Math.min(1, dt * (Math.abs(want) > Math.abs(V.v) ? 1.4 : 2.4));
      } else V.v *= .96;
      V.x += V.v * dt; V.dist = Math.max(V.dist, V.x / PXM);
      // bouclier
      V.shT -= dt; if(V.shT <= 0 && V.sh < V.shMax) V.sh = Math.min(V.shMax, V.sh + dt * (V.pw === 2 ? 16 : 6));
      for(var rc = 0; rc < 4; rc++) V.rcd[rc] = Math.max(0, V.rcd[rc] - dt);   // recharges : tous les postes, même tenus par le pilote seul
      if(!S.over) for(var s = 0; s < 4; s++) if(manned(s) && (s !== 2 || V.heavy) && (s !== 3 || V.heavy) && (s !== 1 || !pilotAA())) fire(s, dt);
      director(dt);
      enemies(dt);
      projectiles(dt, true);
      pickups(dt);
      strike(dt);
      S.score += V.v > 0 ? V.v * dt / PXM * 2 * MULT[crewN() - 1] : 0;
      api.score(Math.floor(S.score));
      if(S.over){ S.endT -= dt; if(S.endT <= 0 && !S.ended){ S.ended = true; var st = stats(); ev({ k:'end', sc:Math.floor(S.score), st:st }); flush(true); api.end(Math.floor(S.score), st); } }
    }
    function morphStep(dt){
      if(V.morph > 0 && V.morph < 1){
        V.morph = Math.min(1, V.morph + dt / 1.4);
        if(V.morph > .5 && !V.heavy){ V.heavy = true; V.max = HEAVY.hp; V.hp = Math.min(V.max, V.hp + 70); V.shMax = HEAVY.sh; V.sh = V.shMax; S.flash = .35; boom(V.x, V.y - 30, 12); for(var i = 0; i < 30; i++) fx({ k:'spark', x:V.x + R(-150, 150), y:V.y - R(10, 80), vx:R(-60, 60), vy:-R(40, 200), l:R(.4, 1), gr:200, c:'info' }); api.sfx('power'); }
      }
    }
    function stats(){ return [[t.distS, Math.floor(V.dist).toLocaleString(api.lang === 'en' ? 'en-GB' : 'fr-FR') + ' m'], [t.kills, String(S.kills)], [t.crew, crewN() + ' / 4'], [t.best, '×' + S.best.toFixed(2).replace(/\.?0+$/, '')]]; }
    function enemies(dt){
      var tx = V.x;
      for(var i = E.length - 1; i >= 0; i--){
        var e = E[i]; e.t += dt; e.hit = Math.max(0, e.hit - dt);
        if(e.dead){ if(e.crash){ e.vy = (e.vy || 0) + 300 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot = (e.rot || 0) + dt * 2; if(Math.random() < .6) fx({ k:'smoke', x:e.x, y:e.y, vx:R(-20, 20), vy:-20, s:12, gs:20, l:1.2, dr:.95 }); if(e.y >= ground(e.x) - 6){ boom(e.x, ground(e.x) - 6, 24); E.splice(i, 1); } continue; } E.splice(i, 1); continue; }
        var dx = e.x - tx, gy = ground(e.x);
        if(e.k === 'inf' || e.k === 'rkt'){
          if(dx > e.range) e.x += e.vx * dt; else { e.st = 1; }
          e.y = gy;
          e.cd -= dt;
          if(e.st === 1 && e.cd <= 0 && dx < 700 && !S.over){
            if(e.k === 'inf'){ e.cd = R(1.3, 2.2); var a = Math.atan2(V.y - 40 - (e.y - 35), tx - e.x) + R(-.04, .04); eshot({ k:'b', x:e.x - 20, y:e.y - 35, vx:Math.cos(a) * 520, vy:Math.sin(a) * 520, s:4, l:2 }); e.fl = .06; }
            else { e.cd = R(3, 4.4); var a2 = Math.atan2(V.y - 45 - (e.y - 30), tx - e.x) - .08; eshot({ k:'rk', x:e.x - 18, y:e.y - 30, vx:Math.cos(a2) * 240, vy:Math.sin(a2) * 240, s:12, l:5, hp:1 }); e.fl = .1; }
          }
          if(dx < -120) E.splice(i, 1);
        }
        else if(e.k === 'bug'){
          if(dx > e.range) e.x += e.vx * dt; else e.x += (V.v - 10) * dt;
          e.y = gy; e.cd -= dt;
          if(e.cd <= 0 && dx < 520 && !S.over){ e.cd = .14; e.burst = (e.burst || 0) + 1; if(e.burst > 6){ e.burst = 0; e.cd = 1.8; } var a3 = Math.atan2(V.y - 40 - (e.y - 39), tx - e.x) + R(-.06, .06); eshot({ k:'b', x:e.x - 24, y:e.y - 39, vx:Math.cos(a3) * 600, vy:Math.sin(a3) * 600, s:3, l:2 }); e.fl = .05; }
          if(dx < -200) E.splice(i, 1);
        }
        else if(e.k === 'bnk'){
          e.y = gy; e.cd -= dt;
          if(e.cd <= 0 && dx < 640 && dx > 0 && !S.over){ e.cd = 2.3; var a4 = Math.atan2(V.y - 44 - (e.y - 39), tx - e.x); eshot({ k:'hb', x:e.x - 49, y:e.y - 39, vx:Math.cos(a4) * 640, vy:Math.sin(a4) * 640, s:10, l:2.2 }); e.fl = .1; }
          if(dx < -260) E.splice(i, 1);
        }
        else if(e.k === 'tnk'){
          if(dx > e.range) e.x += e.vx * dt; e.y = gy; e.cd -= dt;
          if(e.cd <= 0 && dx < 700 && !S.over){ e.cd = R(3, 4); var T3 = Math.max(.7, dx / 520), gv = 300; eshot({ k:'es', x:e.x - 108, y:e.y - 66, vx:-(dx - 108) / T3, vy:(V.y - 50 - (e.y - 66) - .5 * gv * T3 * T3) / T3, s:22, l:4 }); e.fl = .12; }
          if(dx < -300) E.splice(i, 1);
        }
        else if(e.k === 'ftr'){
          e.x += (e.vx + V.v) * dt; e.cd -= dt;
          var sx = e.x - (V.x - CAMX);
          if(sx < 760 && sx > 160){ e.dive = Math.min(1, e.dive + dt * .9); if(e.cd <= 0 && !S.over){ e.cd = .12; e.burst = (e.burst || 0) + 1; if(e.burst > 7){ e.burst = 0; e.cd = 1.4; } var a5 = Math.atan2(V.y - 40 - e.y, tx - e.x) + R(-.05, .05); eshot({ k:'b', x:e.x - 30, y:e.y + 6, vx:Math.cos(a5) * 700, vy:Math.sin(a5) * 700, s:3, l:1.4 }); } }
          else e.dive = Math.max(0, e.dive - dt);
          e.y = e.by + Math.sin(e.t * 2 + e.ph) * 10 + e.dive * 70;
          if(sx < -120){ e.x += W + 380; e.vx = -R(300, 380); e.by = R(70, 170); }   // repasse
        }
        else if(e.k === 'bmb'){
          e.x += (e.vx + V.v * .2) * dt; e.y = 70 + Math.sin(e.t) * 6; e.cd -= dt;
          if(Math.abs(e.x - tx) < 130 && e.cd <= 0 && !S.over){ e.cd = .32; eshot({ k:'bo', x:e.x, y:e.y + 14, vx:e.vx * .6, vy:30, s:16, l:5, hp:1 }); }
          if(e.x < V.x - CAMX - 160) E.splice(i, 1);
        }
        else if(e.k === 'drp'){
          e.tx = V.x + e.off;   // se pose toujours devant le char, jamais au-dessus
          if(e.st === 0){ e.x += e.vx * dt * .3 + (e.tx - e.x) * dt * .9; e.y += (gy - 150 - e.y) * dt * 1.2; if(Math.abs(e.x - e.tx) < 30 && e.y > gy - 170){ e.st = 1; e.cd = .6; } }
          else if(e.st === 1){ e.x += (e.tx - e.x) * dt * 1.5; e.y = gy - 150 + Math.sin(e.t * 3) * 4; e.cd -= dt; if(e.cd <= 0 && e.left > 0){ e.cd = .7; e.left--; spawn(Math.random() < .3 ? 'rkt' : 'inf', { x:e.x + R(-20, 20), range:R(200, 360), drop:1 }); } if(e.left <= 0){ e.st = 2; } }
          else { e.x += 120 * dt; e.y -= 160 * dt; if(e.y < -80) E.splice(i, 1); }
        }
      }
    }
    function projectiles(dt, auth){
      var gvs = { sh:60, fl:0, mo:420, ms:0, b:0, rk:30, hb:0, es:300, bo:300 };
      for(var i = PB.length - 1; i >= 0; i--){
        var p = PB[i]; p.l -= dt;
        if(p.k === 'ms'){ var tg = p.tg && byId(p.tg); if(tg && tg.hp > 0){ var a = Math.atan2(tg.y - p.y, tg.x - p.x), sp = Math.min(760, Math.hypot(p.vx, p.vy) + dt * 900), ca = Math.atan2(p.vy, p.vx), da = Math.atan2(Math.sin(a - ca), Math.cos(a - ca)); ca += Math.max(-4 * dt, Math.min(4 * dt, da)); p.vx = Math.cos(ca) * sp; p.vy = Math.sin(ca) * sp; } else { p.vy -= 40 * dt; p.vx *= 1.02; } if(Math.random() < .8) fx({ k:'smoke', x:p.x, y:p.y, vx:R(-10, 10), vy:R(-10, 10), s:5, gs:10, l:.6, dr:.9 }); }
        p.vy += (gvs[p.k] || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt;
        if(p.k === 'mo' && Math.random() < .5) fx({ k:'smoke', x:p.x, y:p.y, vx:0, vy:0, s:4, gs:8, l:.5, dr:.9 });
        var gy = ground(p.x), done = false;
        if(auth){
          for(var j = 0; j < E.length && !done; j++){
            var e = E[j]; if(e.hp <= 0) continue;
            var hr = e.k === 'tnk' ? 70 : e.k === 'drp' ? 70 : e.k === 'bmb' ? 54 : e.k === 'bnk' ? 40 : e.k === 'bug' ? 32 : e.k === 'ftr' ? 40 : 14, vr = e.k === 'tnk' ? 40 : e.k === 'drp' ? 30 : e.k === 'bmb' ? 22 : e.k === 'bnk' ? 26 : e.k === 'bug' ? 24 : e.k === 'ftr' ? 14 : 22, ey = air(e) ? e.y : e.y - (e.k === 'inf' || e.k === 'rkt' ? 22 : e.k === 'tnk' ? 40 : 22);
            if(p.k === 'fl' && air(e) && Math.abs(p.x - e.x) < hr + 14 && Math.abs(p.y - ey) < vr + 18){ damage(e, 1, p.s); fx({ k:'flak', x:p.x, y:p.y, s:R(12, 20), l:.5 }); ev({ k:'fk', x:Math.round(p.x), y:Math.round(p.y) }); done = true; }
            else if(Math.abs(p.x - e.x) < hr && Math.abs(p.y - ey) < vr + 6){
              if(p.k === 'sh'){ damage(e, air(e) ? 4 : 8, 0); splash(p.x, p.y, p.hex ? 70 : 42, p.hex ? 6 : 3, 0, e); boom(p.x, p.y, p.hex ? 26 : 16); ev({ k:'b', x:Math.round(p.x), y:Math.round(p.y), b:p.hex ? 26 : 16 }); done = true; }
              else if(p.k === 'ms' && air(e)){ damage(e, 5, 3); boom(p.x, p.y, 14); ev({ k:'b', x:Math.round(p.x), y:Math.round(p.y), b:14 }); done = true; }
              else if(p.k === 'fl' && !air(e)){ damage(e, .5, 1); done = true; }
            }
          }
          // obus et flak contre roquettes / bombes ennemies
          if(!done && (p.k === 'fl' || p.k === 'ms')) for(var q = 0; q < EB.length; q++){ var b = EB[q]; if(b.hp && Math.abs(b.x - p.x) < 16 && Math.abs(b.y - p.y) < 16){ b.hp = 0; b.l = 0; boom(b.x, b.y, 8); ev({ k:'b', x:Math.round(b.x), y:Math.round(b.y), b:8 }); ev({ k:'xe', id:b.id }); done = true; break; } }
          if(!done && p.y >= gy){
            if(p.k === 'sh'){ splash(p.x, gy, p.hex ? 70 : 46, p.hex ? 6 : 4, 0); boom(p.x, gy - 4, p.hex ? 26 : 18); ev({ k:'b', x:Math.round(p.x), y:Math.round(gy - 4), b:p.hex ? 26 : 18 }); }
            else if(p.k === 'mo'){ splash(p.x, gy, 92, 9, 2); boom(p.x, gy - 4, 40); ev({ k:'b', x:Math.round(p.x), y:Math.round(gy - 4), b:40 }); }
            else if(p.k === 'ms'){ boom(p.x, gy - 2, 10); }
            else fx({ k:'dust', x:p.x, y:gy, vx:0, vy:-20, s:6, gs:10, l:.4, dr:.9 });
            done = true;
          }
          if(done || p.l <= 0 || p.y < -200){ if(!done && p.k === 'fl'){ fx({ k:'flak', x:p.x, y:p.y, s:10, l:.4 }); } PB.splice(i, 1); ev({ k:'xp', id:p.id }); }
        }
        else if(p.y >= gy || p.l <= 0){ PB.splice(i, 1); }
      }
      for(var k = EB.length - 1; k >= 0; k--){
        var b2 = EB[k]; b2.l -= dt; b2.vy += (gvs[b2.k] || 0) * dt; b2.x += b2.vx * dt; b2.y += b2.vy * dt;
        if(b2.k === 'rk' && Math.random() < .9) fx({ k:'smoke', x:b2.x, y:b2.y, vx:R(-8, 8), vy:R(-8, 8), s:4, gs:9, l:.7, dr:.9 });
        var gy2 = ground(b2.x), hitT = false;
        if(auth){
          if(!S.over && tankHit(b2.x, b2.y)){ hurtTank(b2.s || 3, b2.x, b2.y); if(b2.k !== 'b'){ boom(b2.x, b2.y, b2.k === 'es' ? 22 : 12); ev({ k:'b', x:Math.round(b2.x), y:Math.round(b2.y), b:b2.k === 'es' ? 22 : 12 }); } hitT = true; }
          else if(b2.y >= gy2){ if(b2.k !== 'b'){ boom(b2.x, gy2 - 2, b2.k === 'bo' ? 18 : 12); ev({ k:'b', x:Math.round(b2.x), y:Math.round(gy2 - 2), b:b2.k === 'bo' ? 18 : 12 }); } hitT = true; }
          if(hitT || b2.l <= 0){ EB.splice(k, 1); ev({ k:'xe', id:b2.id }); }
        }
        else if(b2.y >= gy2 || b2.l <= 0 || (b2.k === 'b' && tankHit(b2.x, b2.y))){ EB.splice(k, 1); }
      }
    }
    function tankHit(x, y){ var d = D(), dx = x - V.x, dy = y - V.y; return dx > -d.len / 2 - 6 && dx < d.len / 2 + 8 && dy < 4 && dy > -d.h; }
    function splash(x, y, r, dmg, s, skip){ E.forEach(function(e){ if(e === skip || e.hp <= 0 || air(e)) return; var dd = Math.hypot(e.x - x, (e.y - 10) - y); if(dd < r) damage(e, dmg * (1 - dd / r * .6), s); }); }
    function pickups(dt){
      for(var i = PK.length - 1; i >= 0; i--){
        var k = PK[i]; k.t += dt;
        if(Math.abs(k.x - V.x) < D().len / 2 && !S.over){
          if(k.k === 'rep') V.hp = Math.min(V.max, V.hp + V.max * .35);
          else if(k.k === 'shd'){ V.sh = V.shMax * 1.6; }
          else if(k.k === 'hex') S.hex = 20;
          else if(k.k === 'air'){ S.strike = { t:0, x:V.x - CAMX - 80 }; msg(t.strike, '', 2); ev({ k:'st' }); }
          floatTxt(V.x, V.y - 110, t.P[k.k], 'ok'); api.sfx('power'); PK.splice(i, 1); ev({ k:'xk', id:k.id });
        }
        else if(k.x < V.x - CAMX - 80) PK.splice(i, 1);
      }
    }
    function strike(dt){
      if(!S.strike) return; var s = S.strike; s.t += dt; s.x += 620 * dt;
      if(Math.random() < dt * 9){ var tg = null; E.forEach(function(e){ if(!tg && !air(e) && e.hp > 0 && e.x > s.x - 60 && e.x < s.x + 260) tg = e; }); var bx = tg ? tg.x : s.x + R(0, 220); var by = ground(bx) - 4; boom(bx, by, 22); ev({ k:'b', x:Math.round(bx), y:Math.round(by), b:22 }); splash(bx, by, 60, 12, 0); }
      if(s.t > 2.4) S.strike = null;
    }

    /* ---------- réseau ---------- */
    var sendT = 0, inT = 0, snap = null;
    function flush(force){
      if(!net || !host) return;
      if(EVQ.length){ net.send('e', { v:EVQ.splice(0, 60) }); }
    }
    function snapshot(){
      return { t:Math.round(S.el * 100) / 100, v:[Math.round(V.x * 10) / 10, Math.round(V.v), Math.round(V.hp), Math.round(V.sh), V.pw, V.heavy ? 1 : 0, +V.ca.toFixed(3), +V.aa.toFixed(3), +V.ma.toFixed(3), +V.a2.toFixed(3), Math.round(V.heat), V.over ? 1 : 0, V.max, V.shMax, S.hex > 0 ? 1 : 0, V.morph],
        s:[Math.floor(S.score), S.kills, Math.round(V.dist), S.chain, S.mark ? S.mark.id : 0],
        e:E.filter(function(e){ return !e.dead; }).map(function(e){ return [e.id, e.k, Math.round(e.x), Math.round(e.y), Math.round(e.vx), Math.round(e.hp * 10) / 10, e.st || 0, e.fl > 0 ? 1 : 0]; }),
        a:IN.map(function(I){ return [Math.round(I.ax), Math.round(I.ay)]; }), sc:seats.map(function(x){ return x ? x.id : 0; }) };
    }
    if(net){
      net.on('seats', function(list){ var before = seats.map(function(x){ return x && x.id; }); seats = list; mySeat = net.seat();
        list.forEach(function(x, i){ if(x && before.indexOf(x.id) < 0 && S.el > 1) { S.msg = t.join.replace('{n}', (x.name || '?').toUpperCase()); S.msg2 = t.roles[i]; S.msgT = 2.4; } });
        before.forEach(function(id, i){ if(id && !list.some(function(x){ return x && x.id === id; })) IN[i] = blank(); });
      });
      if(host){
        net.on('p', function(m, from){ var s = -1; seats.forEach(function(x, i){ if(x && x.id === from) s = i; }); if(s < 0) return; var I = IN[s];
          I.ax = +m.x || 0; I.ay = +m.y || 0; I.f1 = !!m.a; I.mv = +m.m || 0; if(m.k) I.mk = true; if(m.w >= 0 && m.w <= 2 && s === 0) I.pw = m.w; });
      } else {
        net.on('w', function(m){ snap = m; S.wait = false; if(m.ev) m.ev.forEach(applyEv); });
        net.on('e', function(m){ (m.v || []).forEach(applyEv); });
      }
    }
    function applyEv(o){
      if(o.k === 's'){ var p = unpack(o.o); if(!PB.some(function(q){ return q.id === p.id; })){ PB.push(p); if(p.k === 'fl'){ V.ar = 1; V.aaSide = -V.aaSide; } } }
      else if(o.k === 'es') EB.push(unpack(o.o));
      else if(o.k === 'xp'){ for(var i = PB.length - 1; i >= 0; i--) if(PB[i].id === o.id){ PB.splice(i, 1); break; } }
      else if(o.k === 'xe'){ for(var j = EB.length - 1; j >= 0; j--) if(EB[j].id === o.id){ EB.splice(j, 1); break; } }
      else if(o.k === 'b') boom(o.x, o.y, o.b);
      else if(o.k === 'fk') fx({ k:'flak', x:o.x, y:o.y, s:R(12, 20), l:.5 });
      else if(o.k === 'x'){ var e = byId(o.id); boom(o.x, o.y, o.b); if(e){ e.dead = true; e.hp = 0; if(air(e) && e.k !== 'drp'){ e.crash = true; e.vx = e.vx || -200; } } }
      else if(o.k === 'mz'){ if(o.s === 0) V.cr = 1; if(o.s === 2) V.mr = 1; muzzleFx(o.s); }
      else if(o.k === 'm'){ S.msg = o.a; S.msg2 = o.b; S.msgT = o.d; }
      else if(o.k === 'f') FL.push({ x:o.x, y:o.y, s:o.s, c:o.c, l:1.1 });
      else if(o.k === 'pk') PK.push({ id:o.id, k:o.t, x:o.x, t:0 });
      else if(o.k === 'xk'){ for(var q = PK.length - 1; q >= 0; q--) if(PK[q].id === o.id) PK.splice(q, 1); api.sfx('power'); }
      else if(o.k === 'hv'){ V.morph = .001; }
      else if(o.k === 'st') S.strike = { t:0, x:V.x - CAMX - 80 };
      else if(o.k === 'die'){ S.over = true; for(var i2 = 0; i2 < 5; i2++) (function(k){ setTimeout(function(){ boom(V.x + R(-80, 80), V.y - R(10, 50), 40 - k * 4); }, k * 180); })(i2); }
      else if(o.k === 'end'){ if(!S.ended){ S.ended = true; api.end(o.sc || 0, o.st || []); } }
    }
    function guestUpdate(dt){
      S.el += dt;
      if(snap){
        var v = snap.v;
        V.x += (v[0] + v[1] * .05 - V.x) * Math.min(1, dt * 8) + v[1] * dt * .5; V.v = v[1]; V.hp = v[2]; V.sh = v[3]; V.pw = v[4]; V.max = v[12]; V.shMax = v[13]; S.hex = v[14] ? 1 : 0;
        if(v[5] && !V.heavy){ V.heavy = true; V.morph = Math.max(V.morph, .6); }
        if(mySeat !== 0) V.ca += (v[6] - V.ca) * Math.min(1, dt * 10);
        if(mySeat !== 1) V.aa += (v[7] - V.aa) * Math.min(1, dt * 10);
        if(mySeat !== 2) V.ma = v[8]; if(mySeat !== 3) V.a2 += (v[9] - V.a2) * Math.min(1, dt * 10);
        V.heat = v[10]; V.over = !!v[11];
        S.score = snap.s[0]; S.kills = snap.s[1]; V.dist = snap.s[2]; S.chain = snap.s[3]; S.mark = snap.s[4] ? { id:snap.s[4], l:1 } : null;
        var seen = {};
        snap.e.forEach(function(a){ seen[a[0]] = 1; var e = byId(a[0]); if(!e){ e = { id:a[0], k:a[1], x:a[2], y:a[3], vx:a[4], hp:a[5], t:0, ph:R(0, 6), hit:0, st:a[6] }; E.push(e); }
          if(e.dead) return; e.tx = a[2]; e.ty = a[3]; e.vx = a[4]; if(a[5] < e.hp) e.hit = .12; e.hp = a[5]; e.st = a[6]; if(a[7]) e.fl = .06; });
        E.forEach(function(e){ if(!e.dead && !seen[e.id]) e.gone = true; });
        snap.a.forEach(function(a, i){ if(i !== mySeat){ IN[i].ax += (a[0] - IN[i].ax) * .35; IN[i].ay += (a[1] - IN[i].ay) * .35; } });
      }
      for(var i = E.length - 1; i >= 0; i--){
        var e = E[i]; e.t += dt; e.hit = Math.max(0, e.hit - dt); e.fl = Math.max(0, (e.fl || 0) - dt);
        if(e.dead){ if(e.crash){ e.vy = (e.vy || 0) + 300 * dt; e.x += e.vx * dt; e.y += e.vy * dt; e.rot = (e.rot || 0) + dt * 2; if(e.y >= ground(e.x) - 6){ E.splice(i, 1); } } else E.splice(i, 1); continue; }
        if(e.gone){ E.splice(i, 1); continue; }
        if(e.tx != null){ e.x += (e.tx - e.x) * Math.min(1, dt * 9) + (air(e) ? 0 : 0); e.y += (e.ty - e.y) * Math.min(1, dt * 9); }
      }
      // ma tourelle : je la vois bouger tout de suite (l'hôte confirme ensuite)
      var I = IN[mySeat] || blank();
      if(mySeat === 0){ var d = D(), pv = W2(d.piv[0], d.piv[1]); V.ca += (Math.max(-.55, Math.min(.32, Math.atan2(I.ay - pv.y, I.ax - pv.x) - V.ang)) - V.ca) * Math.min(1, dt * 7); }
      if(mySeat === 1){ var p1 = aaPos(1), w1 = Math.atan2(I.ay - p1.y, I.ax - p1.x); V.aa += (w1 - V.aa) * Math.min(1, dt * 12); }
      if(mySeat === 3){ var p3 = aaPos(3); V.a2 += (Math.atan2(I.ay - p3.y, I.ax - p3.x) - V.a2) * Math.min(1, dt * 8); }
      if(mySeat === 2 && V.heavy){ var p2 = W2(HEAVY.hv[0], HEAVY.hv[1] - 18), T2 = 1.6; V.ma = Math.atan2((ground(I.ax) - p2.y - .5 * 420 * T2 * T2) / T2, (I.ax - p2.x) / T2); }
      morphStep(dt);
      projectiles(dt, false);
      for(var k = PK.length - 1; k >= 0; k--){ PK[k].t += dt; if(PK[k].x < V.x - CAMX - 80) PK.splice(k, 1); }
      if(S.strike){ S.strike.t += dt; S.strike.x += 620 * dt; if(S.strike.t > 2.4) S.strike = null; }
      api.score(Math.floor(S.score));
    }

    /* ---------- commandes du joueur local ---------- */
    function readLocal(){
      var I = IN[mySeat] || (IN[mySeat] = blank()), camX = V.x - CAMX;
      I.ax = P.x + camX; I.ay = P.y;
      var lmb = P.down && !P.right, rmb = P.down && P.right;
      I.f1 = !!(lmb || K.Space); I.f2 = !!(rmb || K.ShiftLeft || K.ShiftRight);
      if(mySeat === 0){ I.mv = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.KeyQ || K.ArrowLeft ? 1 : 0); if(api.pressed('Digit1')) I.pw = 0; if(api.pressed('Digit2')) I.pw = 1; if(api.pressed('Digit3')) I.pw = 2; }
      if(mySeat === 1 && role !== 'solo'){ I.f1 = !!(lmb || K.Space); if(rmb && !I._rm){ I.mk = true; } I._rm = rmb; }
      return I;
    }
    function sendInput(dt){
      if(!net || host) return;
      inT -= dt; if(inT > 0) return; inT = net.fast() ? 1 / 20 : 1 / 7;
      var I = IN[mySeat]; if(!I) return;
      var m = { x:Math.round(I.ax), y:Math.round(I.ay), a:I.f1 ? 1 : 0, m:I.mv || 0 };
      if(I.mk){ m.k = 1; I.mk = false; } if(I.pw >= 0){ m.w = I.pw; I.pw = -1; }
      net.send('p', m);
    }

    /* ---------- boucle ---------- */
    function update(dt){
      readLocal();
      if(host){
        hostUpdate(dt);
        // en direct : 15 états / s + événements à part ; en repli Supabase : 6 / s, événements dans le même message (limite de débit)
        if(net){ sendT -= dt; if(sendT <= 0){ var fast = net.fast(); sendT = fast ? 1 / 15 : 1 / 6; var sn = snapshot(); if(!fast && EVQ.length) sn.ev = EVQ.splice(0, 80); net.send('w', sn); if(fast) flush(); } }
      } else { guestUpdate(dt); sendInput(dt); }
      // effets communs
      V.ang += (Math.atan2(ground(V.x + D().len * .32) - ground(V.x - D().len * .32), D().len * .64) - V.ang) * Math.min(1, dt * 6);
      V.bob += (0 - V.bob) * Math.min(1, dt * 6); V.y = (ground(V.x + D().len * .32) + ground(V.x - D().len * .32)) / 2 + V.bob;
      V.cr = Math.max(0, V.cr - dt * 4); V.ar = Math.max(0, V.ar - dt * 14); V.mr = Math.max(0, V.mr - dt * 2.5); V.hurt = Math.max(0, V.hurt - dt);
      S.msgT -= dt; S.shake = Math.max(0, S.shake - dt); S.flash = Math.max(0, S.flash - dt);
      for(var i = FX.length - 1; i >= 0; i--){
        var f = FX[i]; f.l -= dt; if(f.l <= 0){ FX.splice(i, 1); continue; }
        if(f.vx != null){ if(f.gr) f.vy += f.gr * dt; if(f.dr){ var dk = Math.pow(f.dr, dt * 60); f.vx *= dk; f.vy *= dk; } f.x += f.vx * dt; f.y += f.vy * dt; }
        if(f.gs) f.s += f.gs * dt; if(f.vs) f.s += f.vs * dt; if(f.vr) f.r += f.vr * dt;
        if(f.k === 'deb'){ var gy = ground(f.x); if(f.y > gy){ f.y = gy; f.vy *= -.35; f.vx *= .6; f.vr *= .5; } }
      }
      for(var j = DC.length - 1; j >= 0; j--){ DC[j].l -= dt; if(DC[j].l <= 0 || DC[j].x < V.x - CAMX - 200) DC.splice(j, 1); }
      for(var k = FL.length - 1; k >= 0; k--){ FL[k].l -= dt; FL[k].y -= 30 * dt; if(FL[k].l <= 0) FL.splice(k, 1); }
      // fumée d'échappement + poussière des chenilles
      if(Math.random() < dt * (6 + Math.abs(V.v) / 12)){ var ex = W2(D().ex[0], D().ex[1]); fx({ k:'smoke', x:ex.x, y:ex.y, vx:-20 - V.v * .2, vy:-30, s:5, gs:16, l:1.4, dr:.97, a:.6 }); }
      if(Math.abs(V.v) > 30 && Math.random() < dt * Math.abs(V.v) / 10){ var tx = V.x - D().len / 2 + R(0, 20); fx({ k:'dust', x:tx, y:ground(tx), vx:-V.v * .3 + R(-20, 20), vy:-R(10, 40), s:R(6, 12), gs:18, l:R(.6, 1.1), dr:.94 }); }
      hudOut();
    }

    /* ---------- rendu ---------- */
    function draw(){
      var camX = V.x - CAMX, sh = S.shake > 0 && !api.reduced ? S.shake * 12 : 0;
      LT.length = 0;
      g.save();
      g.drawImage(SKY, 0, 0);
      tile(L1, camX * .08, 0); tile(L2, camX * .2, 0); tile(L3, camX * .42, 0);
      if(sh) g.translate(R(-sh, sh), R(-sh, sh));
      g.translate(-camX, 0);
      drawGround(camX);
      DC.forEach(function(c){ var a = c.l / c.ml, y = ground(c.x); g.fillStyle = 'rgba(0,0,0,' + .55 * a + ')'; g.beginPath(); g.ellipse(c.x, y + 2, c.r, c.r * .22, 0, 0, 6.283); g.fill(); if(a > .55){ g.globalCompositeOperation = 'lighter'; g.globalAlpha = (a - .55) * 1.6; g.drawImage(SP.fire, c.x - c.r * .7, y - c.r * .3, c.r * 1.4, c.r * .5); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; } });
      PK.forEach(drawPickup);
      E.forEach(function(e){ if(!air(e)) drawEnemy(e); });
      drawTank();
      E.forEach(function(e){ if(air(e)) drawEnemy(e); });
      if(S.strike) drawStrike(S.strike);
      drawShots();
      drawFX(false);
      // éclairage additif : flashs, explosions, phares, réacteurs
      g.globalCompositeOperation = 'lighter';
      LT.forEach(function(l){ var sp = SP[l.k] || SP.fire; g.globalAlpha = Math.min(1, l.a); g.drawImage(sp, l.x - l.r, l.y - l.r, l.r * 2, l.r * 2); });
      drawFX(true);
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      drawAims(camX);
      FL.forEach(function(f){ g.globalAlpha = Math.min(1, f.l * 2); g.font = api.font(14, 'hud'); g.textAlign = 'center'; g.fillStyle = C[f.c] || C.accent; g.fillText(f.s, f.x, f.y); });
      g.globalAlpha = 1;
      g.restore();
      g.drawImage(VIG, 0, 0);
      if(S.flash > 0){ g.fillStyle = 'rgba(' + rgb('text') + ',' + S.flash * .5 + ')'; g.fillRect(0, 0, W, H); }
      if(V.hurt > 0){ g.strokeStyle = C.a('bad', V.hurt * 1.6); g.lineWidth = 14; g.strokeRect(0, 0, W, H); }
      drawHud();
      if(S.wait){ g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H); g.font = api.font(16, 'hud'); g.textAlign = 'center'; g.fillStyle = C.accent; g.fillText(t.wait.toUpperCase(), W / 2, H / 2); }
    }
    function tile(cv, off, y){ var x = -((off % TW) + TW) % TW; g.drawImage(cv, x, y); if(x + TW < W) g.drawImage(cv, x + TW, y); }
    function drawGround(camX){
      var x0 = Math.floor(camX / 8) * 8 - 16, x1 = camX + W + 16;
      g.beginPath(); g.moveTo(x0, H + 20);
      for(var x = x0; x <= x1; x += 8) g.lineTo(x, ground(x));
      g.lineTo(x1, H + 20); g.closePath();
      var gr = g.createLinearGradient(0, GROUND - 40, 0, H); gr.addColorStop(0, mix('bg2', 'accent', .16)); gr.addColorStop(.25, mix('bg', 'accent', .06)); gr.addColorStop(1, mix('bg', 'bg', 0));
      g.fillStyle = gr; g.fill();
      // strates : lignes de sol décalées (profondeur)
      g.lineWidth = 1;
      [[6, .18], [18, .1], [38, .06]].forEach(function(l){ g.strokeStyle = C.a('accent', l[1]); g.beginPath(); for(var x2 = x0; x2 <= x1; x2 += 16){ var y = ground(x2) + l[0] + Math.sin(x2 * .05) * 1.5; if(x2 === x0) g.moveTo(x2, y); else g.lineTo(x2, y); } g.stroke(); });
      // crête lumineuse
      g.strokeStyle = C.a('accent', .25); g.lineWidth = 5; g.beginPath(); for(var x3 = x0; x3 <= x1; x3 += 8){ if(x3 === x0) g.moveTo(x3, ground(x3)); else g.lineTo(x3, ground(x3)); } g.stroke();
      g.strokeStyle = C.a('accent', .85); g.lineWidth = 1.4; g.stroke();
      // repères tous les 10 m (DA terminal) + cailloux déterministes
      g.font = api.font(9, 'mono'); g.textAlign = 'center';
      for(var m = Math.ceil(x0 / 120) * 120; m < x1; m += 120){ var gy = ground(m); g.strokeStyle = C.a('accent', .35); g.beginPath(); g.moveTo(m, gy + 3); g.lineTo(m, gy + 9); g.stroke(); if(m % 1200 === 0){ g.fillStyle = C.a('accent', .45); g.fillText(Math.round(m / PXM) + ' m', m, gy + 22); } }
      for(var c = Math.floor(x0 / 46); c * 46 < x1; c++){ var hx = hash(c); if(hx < .45) continue; var rx = c * 46 + hash(c + 9) * 40, ry = ground(rx), rr = 2 + hash(c + 3) * (hx > .9 ? 9 : 4);
        g.fillStyle = mix('bg2', 'accent', .12); g.strokeStyle = C.a('accent', .3); g.beginPath(); g.moveTo(rx - rr, ry + 1); g.lineTo(rx - rr * .5, ry - rr * .8); g.lineTo(rx + rr * .6, ry - rr); g.lineTo(rx + rr, ry + 1); g.closePath(); g.fill(); g.stroke(); }
    }

    /* --- le char : rendu en trois tons (dessus éclairé, flanc, ombre) + arêtes à l'accent, comme une illustration technique --- */
    function P2(pts){ g.beginPath(); for(var i = 0; i < pts.length; i += 2){ if(i) g.lineTo(pts[i], pts[i + 1]); else g.moveTo(pts[i], pts[i + 1]); } g.closePath(); }
    function face(pts, y0, y1, k, lit){ var gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, mix('bg2', k || 'accent', lit || .3)); gr.addColorStop(.18, mix('bg2', k || 'accent', (lit || .3) * .5)); gr.addColorStop(1, mix('bg', k || 'accent', .03)); P2(pts); g.fillStyle = gr; g.fill(); }
    function edge(pts, a, w, k){ g.strokeStyle = C.a(k || 'accent', a); g.lineWidth = w || 1; g.beginPath(); for(var i = 0; i < pts.length; i += 2){ if(i) g.lineTo(pts[i], pts[i + 1]); else g.moveTo(pts[i], pts[i + 1]); } g.stroke(); }
    function out(pts, w){ P2(pts); g.strokeStyle = C.a('accent', .9); g.lineWidth = w || 1.6; g.stroke(); }
    function bolts(x0, x1, y, step){ g.fillStyle = C.a('accent', .55); for(var x = x0; x <= x1; x += step){ g.fillRect(x - .8, y - .8, 1.6, 1.6); } }
    function hazard(clip, x0, x1, y0, y1){ g.save(); P2(clip); g.clip(); g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x0, y0, x1 - x0, y1 - y0); g.strokeStyle = C.a('warn', .85); g.lineWidth = 3.4; g.beginPath(); for(var x = x0 - 20; x < x1 + 20; x += 8){ g.moveTo(x, y1); g.lineTo(x + (y1 - y0), y0); } g.stroke(); g.restore(); }
    function drawTank(){
      var d = D(), dist = V.x;
      if(V.morph > 0 && V.morph < 1){ var mp = Math.sin(V.morph * Math.PI); light(V.x, V.y - 60, 240 * mp, 'info', mp); }
      g.save(); g.translate(V.x, V.y); g.rotate(V.ang); g.lineJoin = 'round'; g.lineCap = 'round';
      if(V.morph > 0 && V.morph < 1){ g.globalAlpha = .2 + .8 * Math.abs(V.morph - .5) * 2; }
      g.fillStyle = 'rgba(0,0,0,.5)'; g.beginPath(); g.ellipse(0, 3, d.len * .56, 7, 0, 0, 6.283); g.fill();
      track(d, dist);
      if(V.heavy) heavyBody(); else lightBody();
      mainGun(d);
      if(V.heavy){ mortar(); aaMount(HEAVY.aa); missiles(); } else aaMount(LIGHT.aa);
      if(V.hurt > 0){ g.globalCompositeOperation = 'lighter'; g.fillStyle = C.a('bad', V.hurt * .45); P2(d.hull); g.fill(); P2(d.tur); g.fill(); g.globalCompositeOperation = 'source-over'; }
      g.restore();
      var shA = V.sh / Math.max(1, V.shMax);
      if(shA > 0){ g.save(); g.translate(V.x, V.y - d.h * .45); g.rotate(V.ang); g.strokeStyle = C.a('info', .06 + .1 * shA); g.lineWidth = 1.2; g.setLineDash([2, 5]); g.beginPath(); g.ellipse(0, 0, d.len * .62, d.h * .78, 0, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); g.setLineDash([]); g.restore(); }
      var hl = W2(d.hl[0], d.hl[1]); light(hl.x + 40, hl.y + 6, 70, 'info', .3); light(hl.x, hl.y, 16, 'white', .9);
      var tl = W2(d.tl[0], d.tl[1]); light(tl.x, tl.y, 10, 'bad', .9);
      if(Math.abs(V.v) > 20){ var exh = W2(d.ex[0], d.ex[1]); light(exh.x - 6, exh.y, 18, 'fire', .22 + Math.random() * .15); }
    }
    function track(d, dist){
      var I = d.idl, Sp = d.spr, wr = d.wr, w0 = d.wh[0], w1 = d.wh[d.wh.length - 1], top = d.top;
      // chenille : brin inférieur au sol, enroulement autour du barbotin et de la poulie, brin supérieur qui ploie entre les rouleaux
      g.beginPath(); g.moveTo(w0, 0); g.lineTo(w1, 0); g.lineTo(Sp[0] - 2, Sp[1] + Sp[2] + 1);
      g.arc(Sp[0], Sp[1], Sp[2] + 3, Math.PI * .45, -Math.PI * .5, true);
      var rl = d.rol.slice().reverse(); rl.forEach(function(x, i){ g.lineTo(x, top + (i % 2 ? .5 : 1.5)); });
      g.lineTo(I[0], I[1] - I[2] - 3); g.arc(I[0], I[1], I[2] + 3, -Math.PI * .5, Math.PI * .55, true); g.closePath();
      g.fillStyle = mix('bg', 'bg2', .6); g.fill();
      g.lineWidth = 6; g.strokeStyle = mix('bg2', 'accent', .22); g.stroke();
      g.setLineDash([2.5, 3.5]); g.lineDashOffset = -dist; g.lineWidth = 4; g.strokeStyle = C.a('accent', .5); g.stroke(); g.setLineDash([]);
      g.lineWidth = 1; g.strokeStyle = C.a('accent', .85); g.stroke();
      // galets doubles à bandage, moyeu boulonné, rotation selon la distance
      d.wh.forEach(function(x){ var cy = -wr;
        var wg = g.createRadialGradient(x - wr * .3, cy - wr * .3, 1, x, cy, wr); wg.addColorStop(0, mix('bg2', 'accent', .22)); wg.addColorStop(1, mix('bg', 'accent', .04));
        g.fillStyle = wg; g.beginPath(); g.arc(x, cy, wr, 0, 6.283); g.fill(); g.strokeStyle = C.a('accent', .8); g.lineWidth = 1.3; g.stroke();
        g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(x, cy, wr - 2.5, 0, 6.283); g.stroke();
        g.strokeStyle = C.a('accent', .35); g.lineWidth = 1; g.beginPath(); g.arc(x, cy, wr * .55, 0, 6.283); g.stroke();
        var rot = dist / wr; g.fillStyle = C.a('accent', .6); for(var k = 0; k < 6; k++){ var a = rot + k * 1.047; g.fillRect(x + Math.cos(a) * wr * .38 - .9, cy + Math.sin(a) * wr * .38 - .9, 1.8, 1.8); }
        g.fillStyle = mix('bg2', 'accent', .3); g.beginPath(); g.arc(x, cy, wr * .18, 0, 6.283); g.fill(); });
      // poulie de tension
      g.fillStyle = mix('bg2', 'accent', .12); g.strokeStyle = C.a('accent', .8); g.lineWidth = 1.2; g.beginPath(); g.arc(I[0], I[1], I[2], 0, 6.283); g.fill(); g.stroke();
      g.save(); g.translate(I[0], I[1]); g.rotate(dist / I[2]); g.strokeStyle = C.a('accent', .45); g.beginPath(); for(var k2 = 0; k2 < 4; k2++){ g.moveTo(0, 0); g.lineTo(Math.cos(k2 * 1.57) * I[2] * .8, Math.sin(k2 * 1.57) * I[2] * .8); } g.stroke(); g.restore();
      // barbotin denté
      g.save(); g.translate(Sp[0], Sp[1]); g.rotate(dist / Sp[2]); g.fillStyle = mix('bg2', 'accent', .16); g.strokeStyle = C.a('accent', .85); g.lineWidth = 1.2;
      g.beginPath(); for(var tth = 0; tth < 22; tth++){ var ta = tth * Math.PI / 11, rr = tth % 2 ? Sp[2] : Sp[2] - 3.5; g.lineTo(Math.cos(ta) * rr, Math.sin(ta) * rr); } g.closePath(); g.fill(); g.stroke();
      g.beginPath(); g.arc(0, 0, Sp[2] * .42, 0, 6.283); g.stroke(); g.fillStyle = C.a('accent', .7); g.beginPath(); g.arc(0, 0, 2.2, 0, 6.283); g.fill(); g.restore();
      d.rol.forEach(function(x){ g.fillStyle = mix('bg2', 'accent', .14); g.beginPath(); g.arc(x, top + 4, 3.6, 0, 6.283); g.fill(); g.strokeStyle = C.a('accent', .6); g.lineWidth = 1; g.stroke(); });
    }
    function lightBody(){
      var d = LIGHT;
      // caisse : flanc + glacis, dessus éclairé
      face(d.hull, -66, -46, 'accent', .34); out(d.hull, 1.7);
      edge([-98, -66, 44, -66, 116, -50], .95, 1.6);                         // arête supérieure éclairée
      edge([-104, -56, 40, -56], .25); edge([44, -66, 50, -56], .25);
      // grille moteur + plaque arrière + échappement
      g.strokeStyle = C.a('accent', .45); g.lineWidth = 1; g.beginPath(); for(var gx = -96; gx < -64; gx += 4){ g.moveTo(gx, -65); g.lineTo(gx + 3, -59); } g.stroke();
      face([-114, -62, -106, -62, -106, -52, -114, -52], -62, -52, 'accent', .2); out([-114, -62, -106, -62, -106, -52, -114, -52], 1.1);
      // coffres latéraux, câble de remorquage, crochets
      [[-56, -64, 30, 9], [-20, -64, 30, 9]].forEach(function(b){ face([b[0], b[1], b[0] + b[2], b[1], b[0] + b[2], b[1] + b[3], b[0], b[1] + b[3]], b[1], b[1] + b[3], 'accent', .22); out([b[0], b[1], b[0] + b[2], b[1], b[0] + b[2], b[1] + b[3], b[0], b[1] + b[3]], 1); edge([b[0] + b[2] / 2 - 3, b[1] + 4, b[0] + b[2] / 2 + 3, b[1] + 4], .6); });
      g.strokeStyle = C.a('text2', .35); g.lineWidth = 1.4; g.beginPath(); g.moveTo(16, -60); g.quadraticCurveTo(40, -54, 60, -58); g.stroke();
      // jupe blindée articulée (panneaux, bavette caoutchouc en bas)
      face(d.skirt, -46, -24, 'accent', .26); out(d.skirt, 1.6);
      edge([-104, -46, 100, -46, 112, -34], .9, 1.4);
      g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 1.4; g.beginPath(); [-62, -20, 22, 64].forEach(function(x){ g.moveTo(x, -45); g.lineTo(x + 1, -25); }); g.stroke();
      edge([-61, -45, -60, -26], .3); edge([-19, -45, -18, -26], .3); edge([23, -45, 24, -26], .3); edge([65, -45, 66, -26], .3);
      g.fillStyle = 'rgba(0,0,0,.45)'; P2([-98, -27, 106, -27, 106, -24, -98, -24]); g.fill();
      bolts(-98, 100, -42, 7);
      hazard([92, -44, 108, -44, 110, -36, 92, -36], 90, 112, -44, -36);
      g.fillStyle = C.a('text', .55); g.font = '700 7px ' + C.mono; g.textAlign = 'left'; g.fillText('CU-07', -94, -31);
      g.fillStyle = C.a('accent', .8); g.fillText('▲ COURIERS UNITED', -50, -31);
      // phare blindé + feu arrière + épiscopes du pilote
      face([104, -56, 114, -52, 114, -47, 104, -50], -56, -47, 'info', .5); out([104, -56, 114, -52, 114, -47, 104, -50], 1);
      g.fillStyle = C.a('bad', .95); g.fillRect(-109, -59, 3, 3);
      g.fillStyle = C.a('info', .7); P2([62, -63, 74, -60, 74, -58, 62, -61]); g.fill(); P2([78, -59, 88, -56, 88, -54, 78, -57]); g.fill();
    }
    function heavyBody(){
      var d = HEAVY;
      face(d.hull, -80, -50, 'accent', .34); out(d.hull, 1.9);
      edge([-160, -80, 100, -80, 176, -56], .95, 1.7);
      edge([-168, -64, 96, -64], .22); [-120, -70, -20, 30].forEach(function(x){ edge([x, -79, x, -51], .18); });
      // casemate arrière (mortier + missiles dessus), grilles, échelle
      face(d.cas, -100, -80, 'accent', .3); out(d.cas, 1.6); edge([-148, -100, -36, -100], .9, 1.5);
      g.strokeStyle = C.a('accent', .4); g.lineWidth = 1; g.beginPath(); for(var gx = -140; gx < -60; gx += 5){ g.moveTo(gx, -96); g.lineTo(gx + 3, -86); } g.stroke();
      g.strokeStyle = C.a('text2', .4); g.beginPath(); g.moveTo(-30, -80); g.lineTo(-26, -98); g.moveTo(-22, -80); g.lineTo(-18, -98); for(var ly = -84; ly > -98; ly -= 4){ g.moveTo(-29, ly); g.lineTo(-20, ly); } g.stroke();
      hazard([-152, -100, -118, -100, -118, -94, -150, -94], -152, -118, -100, -94);
      // jupe à treillis apparent (Drake), bavettes, caisses arrimées
      face(d.skirt, -50, -26, 'accent', .26); out(d.skirt, 1.7); edge([-166, -50, 160, -50, 174, -36], .9, 1.4);
      g.strokeStyle = C.a('accent', .42); g.lineWidth = 1.1; g.beginPath(); for(var x = -160; x < 156; x += 24){ g.moveTo(x, -47); g.lineTo(x + 12, -31); g.lineTo(x + 24, -47); } g.stroke();
      edge([-162, -47, 156, -47], .3); edge([-158, -31, 162, -31], .3);
      g.fillStyle = 'rgba(0,0,0,.45)'; P2([-160, -29, 168, -29, 168, -26, -160, -26]); g.fill();
      bolts(-158, 158, -39, 8);
      [[0, -78, 30, 12], [34, -78, 22, 12]].forEach(function(b){ face([b[0], b[1], b[0] + b[2], b[1], b[0] + b[2], b[1] + b[3], b[0], b[1] + b[3]], b[1], b[1] + b[3], 'warn', .18); out([b[0], b[1], b[0] + b[2], b[1], b[0] + b[2], b[1] + b[3], b[0], b[1] + b[3]], 1); edge([b[0], b[1] + b[3] / 2, b[0] + b[2], b[1] + b[3] / 2], .5); });
      hazard([140, -66, 172, -56, 172, -52, 138, -61], 136, 174, -68, -50);
      // visière du pilote (avant), phares, feux
      face([118, -74, 150, -64, 149, -60, 117, -69], -74, -60, 'info', .55); out([118, -74, 150, -64, 149, -60, 117, -69], 1);
      face([164, -64, 174, -60, 174, -55, 164, -58], -64, -55, 'info', .5); out([164, -64, 174, -60, 174, -55, 164, -58], 1);
      g.fillStyle = C.a('bad', .95); g.fillRect(-173, -68, 3, 3);
      face([-178, -76, -170, -76, -170, -64, -178, -64], -76, -64, 'accent', .2); out([-178, -76, -170, -76, -170, -64, -178, -64], 1.1);
      g.fillStyle = C.a('text', .55); g.font = '700 8px ' + C.mono; g.textAlign = 'left'; g.fillText('DRAKE · BASTION', -110, -34);
      g.fillStyle = C.a('accent', .8); g.fillText('▲ CU', -150, -34);
    }
    function mainGun(d){
      var tur = d.tur, pv = d.piv, rec = V.cr * (V.heavy ? 18 : 15);
      // ombre de l'anneau de tourelle
      g.fillStyle = 'rgba(0,0,0,.55)'; P2([tur[0] + 4, tur[1], tur[tur.length - 2] - 2, tur[tur.length - 1], tur[tur.length - 2] - 4, tur[tur.length - 1] + 3, tur[0] + 6, tur[1] + 3]); g.fill();
      // canon : manchon thermique, évacuateur, frein de bouche, recul
      g.save(); g.translate(pv[0], pv[1]); g.rotate(V.ca);
      var Lb = d.blen, bw = V.heavy ? 5.2 : 4.4;
      var bg = g.createLinearGradient(0, -bw, 0, bw); bg.addColorStop(0, mix('bg2', 'accent', .38)); bg.addColorStop(.45, mix('bg2', 'accent', .14)); bg.addColorStop(1, mix('bg', 'accent', .04));
      g.fillStyle = bg; g.strokeStyle = C.a('accent', .9); g.lineWidth = 1.3;
      P2([-rec, -bw, Lb - rec, -bw * .78, Lb - rec, bw * .78, -rec, bw]); g.fill(); g.stroke();
      [.22, .38].forEach(function(f){ edge([Lb * f - rec, -bw, Lb * f - rec, bw], .4); });
      P2([Lb * .56 - rec, -bw - 2.4, Lb * .7 - rec, -bw - 2.4, Lb * .72 - rec, -bw * .8, Lb * .72 - rec, bw * .8, Lb * .7 - rec, bw + 2.4, Lb * .56 - rec, bw + 2.4, Lb * .54 - rec, bw]); g.fillStyle = bg; g.fill(); g.stroke();
      P2([Lb - 14 - rec, -bw - 3.4, Lb + 2 - rec, -bw - 3.4, Lb + 2 - rec, bw + 3.4, Lb - 14 - rec, bw + 3.4]); g.fill(); g.stroke();
      g.fillStyle = 'rgba(0,0,0,.8)'; [Lb - 10, Lb - 5].forEach(function(x){ g.fillRect(x - rec, -bw - 3.4, 2, bw * 2 + 6.8); });
      // mantelet
      face([-8, -11, 12, -9, 14, 9, -8, 11], -11, 11, 'accent', .34); out([-8, -11, 12, -9, 14, 9, -8, 11], 1.4);
      g.restore();
      // tourelle à facettes : dessus éclairé, joue avant, panier arrière
      face(tur, tur[5], tur[1], 'accent', .38); out(tur, 1.8);
      edge([tur[4], tur[5], tur[6], tur[7], tur[8], tur[9]], .95, 1.6);
      edge([tur[2] + 4, tur[3] + 2, tur[10] - 4, tur[11] - 4], .22);
      edge([tur[8] - 2, tur[9] + 2, tur[10] - 4, tur[11] + 2], .3);
      var bx = tur[2], by = tur[3];
      g.strokeStyle = C.a('text2', .45); g.lineWidth = 1; g.beginPath(); g.moveTo(bx, by - 2); g.lineTo(bx - 12, by - 2); g.lineTo(bx - 12, by + 8); g.lineTo(bx, by + 8); for(var q = 0; q < 3; q++){ g.moveTo(bx - 3 - q * 3, by - 2); g.lineTo(bx - 3 - q * 3, by + 8); } g.stroke();
      // tourelleau du chef + viseurs (verre bleu), lance-pots fumigènes
      var ty = tur[7], cx0 = tur[4] + 18;
      face([cx0, ty, cx0 + 3, ty - 8, cx0 + 21, ty - 8, cx0 + 24, ty], ty - 8, ty, 'accent', .4); out([cx0, ty, cx0 + 3, ty - 8, cx0 + 21, ty - 8, cx0 + 24, ty], 1.2);
      g.fillStyle = C.a('info', .85); g.fillRect(cx0 + 15, ty - 7, 6, 3);
      var gx0 = tur[6] - 22; face([gx0, ty - 1, gx0 + 2, ty - 9, gx0 + 16, ty - 9, gx0 + 18, ty - 1], ty - 9, ty, 'accent', .4); out([gx0, ty - 1, gx0 + 2, ty - 9, gx0 + 16, ty - 9, gx0 + 18, ty - 1], 1.2);
      face([gx0 + 14, ty - 8, gx0 + 18, ty - 8, gx0 + 18, ty - 2, gx0 + 14, ty - 2], ty - 8, ty, 'info', .6);
      for(var sm = 0; sm < 4; sm++){ g.save(); g.translate(tur[8] - 12 + sm * 3.4, tur[9] - 4 + sm * 1.4); g.rotate(-.6); g.fillStyle = mix('bg2', 'accent', .2); g.fillRect(-1.6, -5, 3.2, 6); g.strokeStyle = C.a('accent', .7); g.lineWidth = .8; g.strokeRect(-1.6, -5, 3.2, 6); g.restore(); }
      // antenne fouet (balance avec le mouvement et le recul)
      var sway = Math.sin(S.el * 3.2) * 4 - V.v * .03 - V.cr * 9, ax = tur[4] + 4, ay = tur[5];
      g.strokeStyle = C.a('text2', .75); g.lineWidth = 1; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(ax + sway * .3, ay - 34, ax + sway, ay - 64); g.stroke();
      g.fillStyle = C.a('bad', .95); g.fillRect(ax + sway - 1.2, ay - 66, 2.4, 2.4);
    }
    function aaMount(at){
      // affût téléopéré bitube (flak) : socle, berceau, deux tubes alternés
      var x = at[0], y = at[1];
      face([x - 10, y, x - 7, y - 6, x + 7, y - 6, x + 10, y], y - 6, y, 'info', .2); out([x - 10, y, x - 7, y - 6, x + 7, y - 6, x + 10, y], 1.1);
      g.save(); g.translate(x, y - 9); g.rotate(V.aa - V.ang);
      var rc = V.ar * 3.5;
      [-2.8, 2.8].forEach(function(o, i){ var r = (i === 0) === (V.aaSide > 0) ? rc : 0; g.strokeStyle = mix('bg2', 'info', .4); g.lineWidth = 2.6; g.beginPath(); g.moveTo(6 - r, o); g.lineTo(30 - r, o); g.stroke(); g.strokeStyle = C.a('info', .9); g.lineWidth = .9; g.stroke(); g.fillStyle = C.info; g.fillRect(28 - r, o - 1.6, 3, 3.2); });
      face([-9, -6, 8, -6, 11, 0, 8, 6, -9, 6], -6, 6, 'info', .4); P2([-9, -6, 8, -6, 11, 0, 8, 6, -9, 6]); g.strokeStyle = C.info; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = C.a('info', .9); g.fillRect(-4, -3, 5, 2);
      g.restore();
      if(V.heat > 55){ var p = W2(x, y - 9); light(p.x + Math.cos(V.aa) * 26, p.y + Math.sin(V.aa) * 26, 8 + V.heat * .1, 'bad', (V.heat - 55) / 60); }
    }
    function mortar(){
      var b = HEAVY.hv, x = b[0], y = b[1], rec = V.mr * 10;
      face([x - 32, y, x - 26, y - 14, x + 26, y - 14, x + 32, y], y - 14, y, 'ok', .2); out([x - 32, y, x - 26, y - 14, x + 26, y - 14, x + 32, y], 1.5);
      edge([x - 22, y - 7, x + 22, y - 7], .35);
      g.save(); g.translate(x, y - 18); g.rotate(V.ma - V.ang);
      var mg = g.createLinearGradient(0, -9, 0, 9); mg.addColorStop(0, mix('bg2', 'ok', .4)); mg.addColorStop(.5, mix('bg2', 'ok', .14)); mg.addColorStop(1, mix('bg', 'ok', .04));
      P2([-14 - rec, -9, 36 - rec, -8, 38 - rec, -10.5, 52 - rec, -10.5, 52 - rec, 10.5, 38 - rec, 10.5, 36 - rec, 8, -14 - rec, 9]); g.fillStyle = mg; g.fill(); g.strokeStyle = C.ok; g.lineWidth = 1.5; g.stroke();
      edge([10 - rec, -8.5, 10 - rec, 8.5], .5, 1, 'ok'); edge([24 - rec, -8.2, 24 - rec, 8.2], .5, 1, 'ok');
      g.restore();
      g.fillStyle = mix('bg2', 'ok', .25); g.beginPath(); g.arc(x, y - 18, 7, 0, 6.283); g.fill(); g.strokeStyle = C.ok; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = C.a('ok', .6); g.beginPath(); g.moveTo(x - 18, y - 14); g.lineTo(x - 6, y - 22); g.moveTo(x + 18, y - 14); g.lineTo(x + 6, y - 22); g.stroke();   // vérins
    }
    function missiles(){
      var b = HEAVY.a2, x = b[0], y = b[1];
      face([x - 8, y, x - 6, y - 6, x + 6, y - 6, x + 8, y], y - 6, y, 'warn', .2); out([x - 8, y, x - 6, y - 6, x + 6, y - 6, x + 8, y], 1.1);
      g.save(); g.translate(x, y - 12); g.rotate(V.a2 - V.ang);
      face([-12, -10, 20, -10, 20, 10, -12, 10], -10, 10, 'warn', .32); P2([-12, -10, 20, -10, 20, 10, -12, 10]); g.strokeStyle = C.warn; g.lineWidth = 1.3; g.stroke();
      edge([-12, 0, 20, 0], .35, 1, 'warn');
      g.fillStyle = V.rcd[3] > 0 ? 'rgba(0,0,0,.8)' : C.a('warn', .9); [-5, 5].forEach(function(o){ g.beginPath(); g.arc(20, o, 3, 0, 6.283); g.fill(); });
      g.restore();
    }

    /* --- ennemis --- */
    var ESC = { bug:1.5, bnk:1.45, tnk:1.65, ftr:1.6, bmb:1.45, drp:1.45 };
    function limb(x0, y0, a, l){ return [x0 + Math.sin(a) * l, y0 + Math.cos(a) * l]; }
    function soldier(e, red){
      // fantassin Nine Tails à l'échelle du char (~1,8 m) : jambes articulées, plastron, sac, casque à visière rouge
      var run = e.st === 0, ph = e.t * 9 + e.ph, kneel = e.st === 1 && e.k === 'rkt', hipY = kneel ? -16 : -23;
      var tA, sA, tB, sB;
      if(run){ tA = Math.sin(ph) * .55; tB = -Math.sin(ph) * .55; sA = tA - Math.max(0, Math.cos(ph)) * .9; sB = tB - Math.max(0, -Math.cos(ph)) * .9; }
      else if(kneel){ tA = -1.35; sA = .2; tB = .5; sB = -1.2; }
      else { tA = -.2; sA = -.1; tB = .25; sB = .3; }
      function leg(t1, s1, back){ var k = limb(0, hipY, t1, 11), f = limb(k[0], k[1], s1, 11.5); g.strokeStyle = back ? C.a('bad', .45) : red; g.lineWidth = 3.2; g.beginPath(); g.moveTo(0, hipY); g.lineTo(k[0], k[1]); g.lineTo(f[0], f[1]); g.stroke(); g.fillStyle = back ? C.a('bad', .45) : red; g.fillRect(f[0] - 3.5, f[1] - 1.5, 5, 2.6); }
      leg(tB, sB, true); leg(tA, sA, false);
      var sh = [-2, hipY - 14];
      // sac à dos, torse blindé, plastron
      g.fillStyle = mix('bg2', 'bad', .18); g.strokeStyle = red; g.lineWidth = 1.2;
      P2([1, hipY - 13, 6, hipY - 12, 6, hipY - 3, 2, hipY - 2]); g.fill(); g.stroke();
      P2([-4, hipY + 1, 3, hipY + 1, 3.5, hipY - 14, -5, hipY - 14]); g.fill(); g.stroke();
      g.strokeStyle = C.a('bad', .45); g.beginPath(); g.moveTo(-4, hipY - 7); g.lineTo(3, hipY - 7); g.stroke();
      // casque + visière lumineuse
      g.fillStyle = mix('bg2', 'bad', .22); g.strokeStyle = red; g.lineWidth = 1.2; g.beginPath(); g.arc(-1.5, hipY - 19, 4.6, 0, 6.283); g.fill(); g.stroke();
      g.fillStyle = C.bad; P2([-6.2, hipY - 20.5, -1.5, hipY - 20.5, -2, hipY - 18, -6, hipY - 18]); g.fill();
      light(e.x - 4, e.y + hipY - 19, 5, 'bad', .5);
      // bras + arme
      g.strokeStyle = red; g.lineWidth = 2.4; g.beginPath(); g.moveTo(sh[0], sh[1]); g.lineTo(-7, sh[1] + 5); g.lineTo(-13, sh[1] + 3); g.stroke();
      if(e.k === 'rkt'){ g.fillStyle = mix('bg2', 'text2', .25); g.strokeStyle = C.a('text2', .9); g.lineWidth = 1; P2([8, sh[1] - 3, -18, sh[1] - 3, -18, sh[1] + 2, 8, sh[1] + 2]); g.fill(); g.stroke(); g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(-19, sh[1] - 2.5, 2, 4); }
      else { g.strokeStyle = C.a('text2', .95); g.lineWidth = 2; g.beginPath(); g.moveTo(4, sh[1] + 3); g.lineTo(-20, sh[1] + 2); g.stroke(); g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, sh[1] + 3); g.lineTo(-7, sh[1] + 8); g.stroke(); }
      if(e.fl > 0) light(e.x + (e.k === 'rkt' ? -20 : -21), e.y + sh[1] + 2, 14, 'warn', 1);
    }
    function drawEnemy(e){
      var red = e.hit > 0 ? C.text : C.bad;
      g.save(); g.translate(e.x, e.y); g.lineJoin = 'round'; g.lineCap = 'round';
      if(e.dead && e.crash){ g.rotate(e.rot || 0); }
      if(e.k === 'inf' || e.k === 'rkt'){ soldier(e, red); g.restore(); markRing(e); return; }
      var sc = ESC[e.k] || 1; g.scale(sc, sc);
      if(e.k === 'bug'){
        // buggy pirate : châssis bas, suspension, arceau, mitrailleur sur affût
        var wr = 6.5, rot = e.x / wr / sc;
        [[-13, -6.5], [13, -6.5]].forEach(function(w){ g.fillStyle = mix('bg2', 'bad', .12); g.strokeStyle = red; g.lineWidth = 1.2; g.beginPath(); g.arc(w[0], w[1], wr, 0, 6.283); g.fill(); g.stroke(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.arc(w[0], w[1], wr - 2, 0, 6.283); g.stroke(); g.strokeStyle = C.a('bad', .7); g.lineWidth = 1; g.beginPath(); g.moveTo(w[0] + Math.cos(rot) * 3, w[1] + Math.sin(rot) * 3); g.lineTo(w[0] - Math.cos(rot) * 3, w[1] - Math.sin(rot) * 3); g.stroke(); });
        face([-21, -9, -17, -17, 13, -17, 23, -10, 19, -7, -19, -7], -17, -7, 'bad', .3); P2([-21, -9, -17, -17, 13, -17, 23, -10, 19, -7, -19, -7]); g.strokeStyle = red; g.lineWidth = 1.3; g.stroke();
        g.strokeStyle = red; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, -17); g.lineTo(-5, -27); g.lineTo(8, -27); g.lineTo(11, -17); g.stroke();
        g.fillStyle = C.a('info', .5); P2([-15, -16, -12, -21, -6, -21, -8, -16]); g.fill();
        g.fillStyle = mix('bg2', 'bad', .2); g.beginPath(); g.arc(1, -31, 2.8, 0, 6.283); g.fill(); g.stroke(); g.fillStyle = C.bad; g.fillRect(-2, -32, 2.5, 1.4);
        g.strokeStyle = C.a('text2', .95); g.lineWidth = 2; g.beginPath(); g.moveTo(0, -26); g.lineTo(-16, -26); g.stroke();
        if(e.fl > 0) light(e.x - 17 * sc, e.y - 26 * sc, 14, 'warn', 1);
        if(Math.abs(e.vx) > 40 && Math.random() < .3) fx({ k:'dust', x:e.x + 14, y:ground(e.x), vx:40, vy:-10, s:6, gs:14, l:.6, dr:.94 });
      }
      else if(e.k === 'bnk'){
        // casemate pirate : béton, meurtrière, canon sous bouclier, sacs de sable
        face([-28, 4, -24, -20, 20, -24, 28, 4], -24, 4, 'bad', .22); P2([-28, 4, -24, -20, 20, -24, 28, 4]); g.strokeStyle = red; g.lineWidth = 1.4; g.stroke();
        edge([-24, -20, 20, -24], .9, 1.2, 'bad'); edge([-26, -8, 26, -10], .3, 1, 'bad');
        g.fillStyle = 'rgba(0,0,0,.8)'; g.fillRect(-22, -16, 13, 4); light(e.x - 15 * sc, e.y - 14 * sc, 4, 'bad', .6);
        g.fillStyle = mix('bg2', 'bad', .14); [[-34, -2], [-29, -6], [32, -2]].forEach(function(b){ g.beginPath(); g.ellipse(b[0], b[1], 5, 3, 0, 0, 6.283); g.fill(); g.strokeStyle = C.a('bad', .5); g.lineWidth = 1; g.stroke(); });
        g.strokeStyle = C.a('text2', .9); g.lineWidth = 3; g.beginPath(); g.moveTo(-12, -27); g.lineTo(-34, -27); g.stroke();
        face([-14, -24, -12, -32, -2, -32, 0, -24], -32, -24, 'bad', .3); P2([-14, -24, -12, -32, -2, -32, 0, -24]); g.strokeStyle = red; g.lineWidth = 1.2; g.stroke();
        if(e.fl > 0) light(e.x - 34 * sc, e.y - 27 * sc, 26, 'warn', 1);
      }
      else if(e.k === 'tnk'){
        // char pirate (nez à gauche) : train, caisse, tourelle, canon
        g.scale(-1, 1);
        g.fillStyle = mix('bg', 'bad', .08); g.strokeStyle = red; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-40, 0); g.lineTo(40, 0); g.arc(42, -8, 8, Math.PI / 2, -Math.PI / 2, true); g.lineTo(-42, -16); g.arc(-42, -8, 8, -Math.PI / 2, Math.PI / 2, true); g.closePath(); g.fill(); g.stroke();
        for(var k = -33; k <= 33; k += 13.2){ g.fillStyle = mix('bg2', 'bad', .1); g.beginPath(); g.arc(k, -7, 6, 0, 6.283); g.fill(); g.strokeStyle = C.a('bad', .7); g.stroke(); }
        face([-52, -16, -50, -30, 38, -30, 56, -20, 52, -16], -30, -16, 'bad', .26); P2([-52, -16, -50, -30, 38, -30, 56, -20, 52, -16]); g.strokeStyle = red; g.stroke(); edge([-50, -30, 38, -30, 56, -20], .9, 1.2, 'bad');
        face([-22, -30, -18, -42, 16, -44, 28, -36, 26, -30], -44, -30, 'bad', .32); P2([-22, -30, -18, -42, 16, -44, 28, -36, 26, -30]); g.strokeStyle = red; g.stroke();
        g.fillStyle = mix('bg2', 'bad', .2); P2([24, -40, 66, -41.5, 66, -38.5, 24, -37]); g.fill(); g.stroke(); P2([60, -43, 68, -43, 68, -37, 60, -37]); g.fill(); g.stroke();
        g.fillStyle = C.bad; g.fillRect(-14, -46, 6, 3);
        g.restore(); g.save(); g.translate(e.x, e.y);
        if(e.fl > 0) light(e.x - 108, e.y - 66, 34, 'warn', 1);
      }
      else if(e.k === 'ftr'){
        // chasseur pirate de profil (nez à gauche) : fuselage effilé, verrière, aile basse, dérive, réacteur
        var tilt = e.dive ? .12 * e.dive : 0; g.rotate(tilt);
        face([-30, 0, -18, -5, 10, -6, 24, -12, 28, -12, 26, -3, 30, 2, 20, 5, -14, 5], -12, 5, 'bad', .34); P2([-30, 0, -18, -5, 10, -6, 24, -12, 28, -12, 26, -3, 30, 2, 20, 5, -14, 5]); g.strokeStyle = red; g.lineWidth = 1.1; g.stroke();
        edge([-30, 0, -18, -5, 10, -6, 24, -12], .95, 1, 'bad');
        face([-4, 2, 10, 2, 18, 12, 8, 12], 2, 12, 'bad', .2); P2([-4, 2, 10, 2, 18, 12, 8, 12]); g.stroke();
        g.fillStyle = C.a('info', .7); P2([-18, -4, -10, -9, -2, -8, -4, -5]); g.fill();
        g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(-24, 2, 8, 1.2);
        light(e.x + 33 * sc * Math.cos(tilt), e.y + 2 * sc + 33 * sc * Math.sin(tilt), 22, 'fire', .85);
      }
      else if(e.k === 'bmb'){
        face([-48, 2, -36, -10, 30, -12, 46, -20, 52, -18, 50, 4, 30, 10, -36, 10], -20, 10, 'bad', .3); P2([-48, 2, -36, -10, 30, -12, 46, -20, 52, -18, 50, 4, 30, 10, -36, 10]); g.strokeStyle = red; g.lineWidth = 1.2; g.stroke();
        edge([-48, 2, -36, -10, 30, -12, 46, -20], .95, 1.1, 'bad');
        face([-10, 6, 18, 6, 26, 22, 4, 22], 6, 22, 'bad', .2); P2([-10, 6, 18, 6, 26, 22, 4, 22]); g.stroke();
        g.fillStyle = C.a('info', .65); P2([-42, -2, -34, -8, -24, -8, -28, -2]); g.fill();
        edge([-20, -11, -20, 9], .4, 1, 'bad'); edge([0, -11, 0, 9], .4, 1, 'bad'); edge([20, -11, 20, 9], .4, 1, 'bad');
        g.fillStyle = 'rgba(0,0,0,.75)'; g.fillRect(-14, 9, 22, 2);
        light(e.x + 52 * sc, e.y - 6 * sc, 24, 'fire', .8); light(e.x + 52 * sc, e.y + 4 * sc, 18, 'fire', .6);
      }
      else if(e.k === 'drp'){
        // barge de débarquement : grosse coque, 4 tuyères vers le sol, soute ouverte + filin
        face([-60, -6, -50, -22, 40, -24, 62, -10, 58, 10, -54, 12], -24, 12, 'bad', .28); P2([-60, -6, -50, -22, 40, -24, 62, -10, 58, 10, -54, 12]); g.strokeStyle = red; g.lineWidth = 1.4; g.stroke();
        edge([-60, -6, -50, -22, 40, -24, 62, -10], .95, 1.2, 'bad');
        edge([-50, -4, 56, -6], .35, 1, 'bad'); [-30, -6, 18].forEach(function(x){ edge([x, -22, x, 10], .3, 1, 'bad'); });
        g.fillStyle = C.a('info', .65); P2([44, -18, 58, -10, 54, -8, 42, -14]); g.fill();
        if(e.st === 1){ g.fillStyle = 'rgba(0,0,0,.85)'; g.fillRect(-20, 6, 26, 8); g.strokeStyle = C.a('text2', .6); g.lineWidth = .8; g.beginPath(); g.moveTo(-8, 12); g.lineTo(-8, 104); g.stroke(); light(e.x - 8 * sc, e.y + 12 * sc, 18, 'warn', .5); }
        g.strokeStyle = red; g.lineWidth = 1.2; [-46, -24, 22, 44].forEach(function(x){ face([x - 6, 10, x + 6, 10, x + 4, 18, x - 4, 18], 10, 18, 'bad', .2); P2([x - 6, 10, x + 6, 10, x + 4, 18, x - 4, 18]); g.stroke(); light(e.x + x * sc, e.y + 22 * sc, 22 + Math.random() * 6, 'fire', .7); });
        if(e.st !== 2) for(var q = 0; q < 2; q++) fx({ k:'dust', x:e.x + R(-50, 50), y:ground(e.x), vx:R(-90, 90), vy:-R(5, 20), s:R(10, 18), gs:26, l:.8, dr:.94 });
      }
      g.restore();
      markRing(e);
    }
    function markRing(e){
      // cible marquée par l'artilleur AA (dégâts doublés pour la tourelle lourde)
      if(!(S.mark && S.mark.id === e.id)) return;
      var ry = e.y - 34, rr = 18 + Math.sin(S.el * 8) * 2; g.strokeStyle = C.ok; g.lineWidth = 1.5; g.beginPath(); g.arc(e.x, ry, rr, 0, 6.283); g.stroke();
      g.beginPath(); g.moveTo(e.x - rr - 7, ry); g.lineTo(e.x - rr + 3, ry); g.moveTo(e.x + rr - 3, ry); g.lineTo(e.x + rr + 7, ry); g.moveTo(e.x, ry - rr - 7); g.lineTo(e.x, ry - rr + 3); g.stroke();
    }
    function drawPickup(k){
      var y = ground(k.x) - 14 - Math.abs(Math.sin(k.t * 3)) * 6, col = k.k === 'rep' ? 'ok' : k.k === 'shd' ? 'info' : k.k === 'air' ? 'warn' : 'accent';
      light(k.x, y, 28, col === 'accent' ? 'fire' : col, .55 + Math.sin(k.t * 6) * .2);
      g.fillStyle = C.bg2; g.strokeStyle = C[col]; g.lineWidth = 1.6; P2([k.x - 9, y - 7, k.x + 9, y - 7, k.x + 9, y + 7, k.x - 9, y + 7]); g.fill(); g.stroke();
      g.strokeStyle = C[col]; g.lineWidth = 2; g.beginPath();
      if(k.k === 'rep'){ g.moveTo(k.x - 4, y); g.lineTo(k.x + 4, y); g.moveTo(k.x, y - 4); g.lineTo(k.x, y + 4); }
      else if(k.k === 'shd'){ g.moveTo(k.x, y - 5); g.lineTo(k.x + 4, y - 2); g.lineTo(k.x + 3, y + 3); g.lineTo(k.x, y + 5); g.lineTo(k.x - 3, y + 3); g.lineTo(k.x - 4, y - 2); g.closePath(); }
      else if(k.k === 'air'){ g.moveTo(k.x - 5, y + 3); g.lineTo(k.x, y - 4); g.lineTo(k.x + 5, y + 3); }
      else { g.arc(k.x, y, 3.5, 0, 6.283); }
      g.stroke();
      g.strokeStyle = C.a(col, .35); g.lineWidth = 1; g.beginPath(); g.moveTo(k.x, y + 8); g.lineTo(k.x, ground(k.x)); g.stroke();
    }
    function drawStrike(s){
      // deux Hornet alliés traversent l'écran en rase-mottes
      [0, 1].forEach(function(i){ var x = s.x - i * 70, y = 150 + i * 26; g.save(); g.translate(x, y); g.scale(1.15, 1.15);
        g.fillStyle = mix('bg2', 'info', .2); g.strokeStyle = C.info; g.lineWidth = 1.4; P2([30, 0, 18, -5, -10, -6, -24, -12, -28, -12, -26, -3, -30, 2, -20, 5, 14, 5]); g.fill(); g.stroke(); P2([4, 2, -10, 2, -18, 11, -8, 11]); g.fill(); g.stroke();
        g.restore(); light(x - 34, y + 2, 22, 'info', .8); });
    }
    function drawShots(){
      g.lineCap = 'round';
      PB.forEach(function(p){
        if(p.k === 'sh'){ g.strokeStyle = C.warn; g.lineWidth = 3; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .022, p.y - p.vy * .022); g.stroke(); light(p.x, p.y, 12, 'warn', .8); }
        else if(p.k === 'fl'){ g.strokeStyle = C.a('info', .95); g.lineWidth = 1.8; g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * .016, p.y - p.vy * .016); g.stroke(); }
        else if(p.k === 'mo'){ g.fillStyle = C.ok; g.beginPath(); g.arc(p.x, p.y, 3.5, 0, 6.283); g.fill(); light(p.x, p.y, 14, 'ok', .7); }
        else if(p.k === 'ms'){ g.save(); g.translate(p.x, p.y); g.rotate(Math.atan2(p.vy, p.vx)); g.fillStyle = C.text2; g.fillRect(-6, -1.5, 10, 3); g.restore(); light(p.x - p.vx * .01, p.y - p.vy * .01, 12, 'warn', .9); }
      });
      EB.forEach(function(b){
        if(b.k === 'b'){ g.strokeStyle = C.a('bad', .95); g.lineWidth = 1.6; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .018, b.y - b.vy * .018); g.stroke(); }
        else if(b.k === 'hb'){ g.strokeStyle = C.bad; g.lineWidth = 2.6; g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx * .02, b.y - b.vy * .02); g.stroke(); light(b.x, b.y, 10, 'bad', .8); }
        else if(b.k === 'rk'){ g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = C.text2; g.fillRect(-5, -1.5, 9, 3); g.restore(); light(b.x - b.vx * .02, b.y - b.vy * .02, 10, 'fire', 1); }
        else if(b.k === 'es'){ g.fillStyle = C.bad; g.beginPath(); g.arc(b.x, b.y, 3.2, 0, 6.283); g.fill(); light(b.x, b.y, 14, 'bad', .8); }
        else if(b.k === 'bo'){ g.save(); g.translate(b.x, b.y); g.rotate(Math.atan2(b.vy, b.vx)); g.fillStyle = mix('bg2', 'bad', .3); g.strokeStyle = C.bad; g.lineWidth = 1.2; P2([-6, -3, 4, -3, 7, 0, 4, 3, -6, 3]); g.fill(); g.stroke(); g.restore(); }
      });
    }
    function drawFX(add){
      for(var i = 0; i < FX.length; i++){
        var f = FX[i], a = f.l / f.ml;
        if(add){
          if(f.k === 'fire'){ g.globalAlpha = a * .9; var s = f.s * (1.2 - a * .4); g.drawImage(SP.fire, f.x - s, f.y - s, s * 2, s * 2); }
          else if(f.k === 'flash'){ g.globalAlpha = a; var s2 = f.s; g.drawImage(SP[f.c || 'warn'] || SP.warn, f.x - s2 / 2, f.y - s2 / 2, s2, s2); }
          else if(f.k === 'spark'){ g.globalAlpha = Math.min(1, a * 1.4); g.strokeStyle = f.c ? C[f.c] : C.warn; g.lineWidth = 1.4; g.beginPath(); g.moveTo(f.x, f.y); g.lineTo(f.x - f.vx * .03, f.y - f.vy * .03); g.stroke(); }
          else if(f.k === 'ring'){ g.globalAlpha = a * .7; g.strokeStyle = C.warn; g.lineWidth = 2 + a * 3; g.beginPath(); g.arc(f.x, f.y, f.s, 0, 6.283); g.stroke(); }
          else if(f.k === 'flak'){ g.globalAlpha = a; var s3 = f.s * (1.4 - a * .4); g.drawImage(SP.info, f.x - s3, f.y - s3, s3 * 2, s3 * 2); }
          else if(f.k === 'cone'){ g.globalAlpha = Math.min(1, a * 6); g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.drawImage(SP.warn, -6, -14, 52, 28); g.restore(); }
          else if(f.k === 'shield'){ g.globalAlpha = a; g.drawImage(SP.info, f.x - 24, f.y - 24, 48, 48); }
        } else {
          if(f.k === 'smoke' || f.k === 'dust'){ g.globalAlpha = a * (f.k === 'dust' ? .55 : (f.a || .85)); var s4 = f.s; g.drawImage(SP.smoke, f.x - s4, f.y - s4, s4 * 2, s4 * 2); }
          else if(f.k === 'deb'){ g.globalAlpha = Math.min(1, a * 2); g.save(); g.translate(f.x, f.y); g.rotate(f.r); g.fillStyle = C.bg2; g.strokeStyle = C[f.c] || C.accent; g.lineWidth = 1; g.fillRect(-f.s, -f.s * .6, f.s * 2, f.s * 1.2); g.strokeRect(-f.s, -f.s * .6, f.s * 2, f.s * 1.2); g.restore(); if(a > .5) light(f.x, f.y, 6, 'fire', a - .4); }
        }
      }
      g.globalAlpha = 1;
    }
    function drawAims(camX){
      for(var s = 0; s < 4; s++){
        if(!(seats[s] || (s === 0))) continue;
        if((s === 2 || s === 3) && !V.heavy) continue;
        var I = IN[s], mine = s === mySeat, col = C[SEATC[s]], x = I.ax, y = I.ay;
        if(role === 'solo' && s > 0) continue;
        g.strokeStyle = col; g.lineWidth = mine ? 1.6 : 1.1; g.globalAlpha = mine ? 1 : .7;
        if(s === 2){
          var gy = ground(x); g.beginPath(); g.ellipse(x, gy, 22, 6, 0, 0, 6.283); g.stroke(); g.beginPath(); g.moveTo(x, gy - 10); g.lineTo(x, gy + 6); g.stroke();
          if(mine){ var p2 = W2(HEAVY.hv[0], HEAVY.hv[1] - 18), T2 = 1.6, vx = (x - p2.x) / T2, vy = (gy - p2.y - .5 * 420 * T2 * T2) / T2; g.setLineDash([3, 6]); g.globalAlpha = .55; g.beginPath(); for(var k = 0; k <= 20; k++){ var tt = T2 * k / 20; var px = p2.x + vx * tt, py = p2.y + vy * tt + .5 * 420 * tt * tt; if(k) g.lineTo(px, py); else g.moveTo(px, py); } g.stroke(); g.setLineDash([]); }
        } else {
          var r = s === 0 ? 11 : 9; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.stroke();
          g.beginPath(); g.moveTo(x - r - 6, y); g.lineTo(x - r + 2, y); g.moveTo(x + r - 2, y); g.lineTo(x + r + 6, y); g.moveTo(x, y - r - 6); g.lineTo(x, y - r + 2); g.moveTo(x, y + r - 2); g.lineTo(x, y + r + 6); g.stroke();
          if(s === 0 && V.rcd[0] > 0 && mine){ g.globalAlpha = 1; g.strokeStyle = C.a('accent', .9); g.lineWidth = 2.4; g.beginPath(); g.arc(x, y, r + 5, -Math.PI / 2, -Math.PI / 2 + 6.283 * (1 - V.rcd[0] / 1.05)); g.stroke(); }
        }
        if(!mine && seats[s]){ g.font = api.font(10, 'mono'); g.fillStyle = col; g.textAlign = 'left'; g.fillText(seats[s].name || '?', x + 14, y - 12); }
        g.globalAlpha = 1;
      }
    }
    function drawHud(){
      // panneau d'équipage (bas gauche) : postes, coque, bouclier, énergie
      var n = V.heavy ? 4 : 2, w = 270, h = 74 + n * 18, x = 16, y = 16 + h;   // en haut à gauche : le sol et le char restent dégagés
      g.fillStyle = 'rgba(6,8,10,.62)'; g.fillRect(x, y - h, w, h); g.strokeStyle = C.line2; g.lineWidth = 1; g.strokeRect(x + .5, y - h + .5, w - 1, h - 1);
      g.fillStyle = C.accent; g.fillRect(x, y - h, 3, 14);
      g.font = api.font(10, 'hud'); g.textAlign = 'left'; g.fillStyle = C.accent; g.fillText((V.heavy ? 'DRAKE BASTION' : 'TUMBRIL NOVA · CU-07'), x + 12, y - h + 15);
      function bar(yy, lbl, v, max, k){ g.font = api.font(9, 'mono'); g.fillStyle = C.muted; g.fillText(lbl.toUpperCase(), x + 12, yy); g.fillStyle = C.a(k, .18); g.fillRect(x + 84, yy - 8, w - 100, 8); g.fillStyle = C[k]; g.fillRect(x + 84, yy - 8, (w - 100) * Math.max(0, Math.min(1, v / max)), 8); }
      bar(y - h + 34, t.hull, V.hp, V.max, V.hp < V.max * .3 ? 'bad' : 'accent');
      bar(y - h + 48, t.shield, V.sh, V.shMax, 'info');
      // énergie : 1 moteurs · 2 armes · 3 boucliers
      g.font = api.font(9, 'mono'); for(var k = 0; k < 3; k++){ var on = V.pw === k, bx = x + 12 + k * 84; g.fillStyle = on ? C.accent : 'transparent'; g.strokeStyle = on ? C.accent : C.line2; g.fillRect(bx, y - h + 56, 78, 13); g.strokeRect(bx + .5, y - h + 56.5, 77, 12); g.fillStyle = on ? C.bg : C.muted; g.fillText((k + 1) + ' ' + t.pw[k].toUpperCase(), bx + 5, y - h + 66); }
      for(var s = 0; s < n; s++){
        var yy = y - h + 86 + s * 18, who = seats[s], mine = s === mySeat && role !== 'solo';
        g.fillStyle = C[SEATC[s]]; g.fillRect(x + 12, yy - 8, 4, 10);
        g.fillStyle = C.text2; g.font = api.font(10, 'mono'); g.fillText(t.roles[s], x + 22, yy);
        g.textAlign = 'right'; g.fillStyle = who ? (mine ? C.accent : C.text) : C.muted; g.fillText(role === 'solo' ? (s <= 1 ? t.you : t.free) : who ? (mine ? t.you : who.name || '?') : s === 1 && pilotAA() && mySeat === 0 ? t.you : t.free, x + w - 12, yy); g.textAlign = 'left';
      }
      // surchauffe de la flak
      if((mySeat === 1 || (mySeat === 0 && pilotAA())) && V.heat > 0){ var hx = W / 2 - 60, hy = H - 22; g.fillStyle = C.a(V.over ? 'bad' : 'info', .2); g.fillRect(hx, hy, 120, 5); g.fillStyle = V.over ? C.bad : C.info; g.fillRect(hx, hy, 120 * Math.min(1, V.heat / 100), 5); }
      if(S.hex > 0){ g.font = api.font(11, 'hud'); g.textAlign = 'right'; g.fillStyle = C.accent; g.fillText(t.P.hex.toUpperCase() + ' · ' + Math.ceil(S.hex) + ' s', W - 16, H - 20); }
      // message central
      if(S.msgT > 0){ var a = Math.min(1, S.msgT * 2); g.globalAlpha = a; var mx = (300 + W) / 2; /* à droite du panneau d'équipage */ g.textAlign = 'center'; g.font = api.font(20, 'hud'); g.fillStyle = C.accent; g.fillText(S.msg, mx, 60); if(S.msg2){ g.font = api.font(13, 'body', 500); g.fillStyle = C.text2; g.fillText(S.msg2, mx, 84); } g.globalAlpha = 1; }
      // combo
      if(S.chain > 1){ g.textAlign = 'right'; g.font = api.font(15, 'hud'); g.fillStyle = C.warn; g.fillText('COMBO ×' + Math.min(5, 1 + (S.chain - 1) * .25).toFixed(2).replace(/\.?0+$/, ''), W - 16, 34); }
    }
    function hudOut(){
      var n = crewN();
      api.hud([{ k:t.score, v:Math.floor(S.score).toLocaleString(api.lang === 'en' ? 'en-GB' : 'fr-FR') }, { k:t.dist, v:Math.floor(V.dist) + ' m' }, { k:t.crew, v:n + ' / 4', tone:n > 1 ? 'ok' : '' }, { k:t.mult, v:'×' + MULT[n - 1], tone:n > 1 ? 'accent' : '' }]);
    }

    // départ : le char arrive en roulant, déjà quelques fantassins au loin
    V.x = 0; V.hp = V.max = LIGHT.hp; V.sh = V.shMax = LIGHT.sh; V.v = 60; S.lv = 0;
    if(host){ spawn('inf', { x:900 }); spawn('inf', { x:960 }); }
    for(var i = 0; i < 6; i++) fx({ k:'dust', x:R(-80, 60), y:ground(0), vx:R(-40, 40), vy:-R(5, 30), s:R(10, 20), gs:20, l:R(.6, 1.2), dr:.94 });
    return { update:update, draw:draw, vsHud:true, crew:true, _V:V, _S:S, _E:E, _IN:IN, _spawn:spawn, _seats:function(){ return seats; } };
  };
})();
