/* =====================================================================
   COURIERS UNITED · CULook, les styles du site au choix du joueur (site + overlay)
   ---------------------------------------------------------------------
   Quatre styles : '' = Terminal (d'origine), 'neon', 'casse', 'retro'. Chacun a ses palettes.
   Un style change les couleurs, le fond, la matière des encarts et des boutons, la typo et les animations.
   JAMAIS la construction des pages : même menu, mêmes écrans, mêmes gestes. Rendu : cu-looks.css (html[data-look][data-pal]).

   Chargé en tête de page, avant les styles : pas de flash. Partagé par index.html et overlay.html.
   Mémoire : localStorage « cu-look » = 'style:palette' (événement storage : le site affiché dans l'overlay et l'overlay se suivent)
             et profiles.ui_look (même valeur) : le choix suit le joueur du navigateur à l'overlay, en direct.
   CULook.get() → { look, pal } · CULook.set(look, pal) · CULook.sync(profil, enregistrer) · CULook.turn() = transition de page
   CULook.frame(ctx, W, H, t, fixe) = fond animé (appelé par le ciel de cu-q.js, 30 images/s)
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, root = d.documentElement, KEY = 'cu-look';
  // c = les trois couleurs montrées dans le choix (fond, accent, second)
  var LOOKS = [
    { k:'', fr:'Terminal', en:'Terminal', pals:[
      { k:'', fr:'Ambre', en:'Amber', c:['#14110d', '#ffa43a', '#eef0ea'] }, { k:'cobalt', fr:'Cobalt', en:'Cobalt', c:['#0c1017', '#4d8dff', '#eef0ea'] },
      { k:'radar', fr:'Radar', en:'Radar', c:['#10130c', '#b8f24a', '#eef0ea'] }, { k:'soleil', fr:'Soleil', en:'Sun', c:['#14130b', '#ffd43b', '#eef0ea'] }] },
    { k:'neon', fr:'Néon', en:'Neon', pals:[
      { k:'area18', fr:'Area 18', en:'Area 18', c:['#0a0614', '#ff5aa7', '#2be4ff'] }, { k:'acide', fr:'Acide', en:'Acid', c:['#04110d', '#b6ff3c', '#ff7be2'] },
      { k:'elec', fr:'Électrique', en:'Electric', c:['#050a1c', '#8aa2ff', '#ffd23c'] }] },
    { k:'casse', fr:'Casse', en:'Scrapyard', pals:[
      { k:'olive', fr:'Olive', en:'Olive', c:['#363b2b', '#c9ef3a', '#ddd5bb'] }, { k:'rouille', fr:'Rouille', en:'Rust', c:['#50301f', '#ffb52b', '#e6d6bd'] },
      { k:'marine', fr:'Marine', en:'Navy', c:['#30414d', '#ff8a5c', '#d5dcdc'] }] },
    { k:'retro', fr:'Rétro 79', en:'Retro 79', pals:[
      { k:'desert', fr:'Désert', en:'Desert', c:['#f6e7c6', '#b93a12', '#17645f'] }, { k:'lagon', fr:'Lagon', en:'Lagoon', c:['#e3f0e6', '#0d5f8a', '#f28a5b'] },
      { k:'prune', fr:'Prune', en:'Plum', c:['#f7e3dc', '#7a2454', '#f0a13a'] }] }
  ];
  function find(a, k){ for(var i = 0; i < a.length; i++) if(a[i].k === k) return a[i]; return null; }
  function parse(v){
    var p = String(v == null ? '' : v).split(':'), L = find(LOOKS, p[0]) || LOOKS[0];
    return { look:L.k, pal:(find(L.pals, p[1] || '') || L.pals[0]).k };
  }
  function str(o){ return o.look + ':' + o.pal; }
  function read(){
    var v = null;
    try{
      v = localStorage.getItem(KEY);
      if(v === null){ var old = localStorage.getItem('cu-pal:terminal'); if(old) v = ':' + (old === 'braise' ? 'soleil' : old); }   // couleur choisie avant l'arrivée des styles
    }catch(e){}
    return v;
  }
  var cur = parse(read()), saveTo = null, mine = 0;
  function paint(){
    if(cur.look) root.setAttribute('data-look', cur.look); else root.removeAttribute('data-look');
    if(cur.pal) root.setAttribute('data-pal', cur.pal); else root.removeAttribute('data-pal');
    still(); try{ w.dispatchEvent(new CustomEvent('cu-look', { detail:get() })); }catch(e){}
  }
  function get(){ return { look:cur.look, pal:cur.pal }; }
  function put(v){ var n = parse(v), same = str(n) === str(cur); cur = n; try{ if(localStorage.getItem(KEY) !== str(n)) localStorage.setItem(KEY, str(n)); }catch(e){} if(!same) paint(); return !same; }
  // choix du joueur : posé tout de suite, puis enregistré sur son profil
  function set(look, pal){
    var L = find(LOOKS, look) || LOOKS[0];
    if(pal === undefined) try{ pal = localStorage.getItem(KEY + ':' + L.k) || ''; }catch(e){}   // on retrouve la palette qu'on avait dans ce style
    var was = cur.look; put(L.k + ':' + (pal || '')); mine = Date.now();
    try{ localStorage.setItem(KEY + ':' + L.k, cur.pal); }catch(e){}
    if(was !== cur.look) turn();
    if(saveTo) try{ saveTo(str(cur)); }catch(e){}
  }
  // profil chargé ou modifié ailleurs (temps réel) : son style s'applique ici aussi
  function sync(p, save){
    if(save) saveTo = save;
    if(!p || Date.now() - mine < 5000) return;   // on vient de choisir ici : l'écho d'une ancienne valeur ne doit pas l'annuler
    if(p.ui_look) put(p.ui_look);
    else if(saveTo && 'ui_look' in p && str(cur) !== ':') saveTo(str(cur));   // premier passage : le choix fait sur cet appareil devient celui du compte
  }
  w.addEventListener('storage', function(e){ if(e.key === KEY && e.newValue !== null) put(e.newValue); });

  /* ---------- changement de page : la transition du style ---------- */
  function calm(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  var wipe = null, wipeT = 0;
  function turn(){
    if(!cur.look || calm() || d.hidden || !d.body) return;
    if(wipe) wipe.remove(); clearTimeout(wipeT);
    wipe = d.createElement('div'); wipe.className = 'cu-wipe'; wipe.setAttribute('aria-hidden', 'true'); wipe.innerHTML = '<i></i><i></i><i></i><i></i>';
    d.body.appendChild(wipe); wipeT = setTimeout(function(){ if(wipe) wipe.remove(); wipe = null; }, 1300);
  }

  /* ---------- fonds ---------- */
  // tirage reproductible : le décor ne change pas d'une visite à l'autre
  function rng(s){ return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function v(n){ return getComputedStyle(root).getPropertyValue(n).trim() || '#000'; }
  var set1 = null, C = {}, W = 0, H = 0;
  function colors(){ ['bg0', 'bg1', 'b1', 'b2', 'glow', 'a', 'a2', 'rust', 'c1', 'c2', 'c3', 'c4'].forEach(function(k){ C[k] = v('--l-' + k); }); }
  // décor fixe : dessiné une seule fois (et au redimensionnement), sur son propre calque
  function still(){
    if(root.classList.contains('q-noski') || root.classList.contains('cu-ovengine') || !d.body) return;   // dans l'overlay en jeu : pas de décor, le jeu est derrière
    if(!cur.look){ if(set1){ set1.remove(); set1 = null; } return; }
    if(!set1){ set1 = d.createElement('canvas'); set1.className = 'cu-set'; set1.setAttribute('aria-hidden', 'true'); d.body.insertBefore(set1, d.body.firstChild); }
    colors(); W = w.innerWidth; H = w.innerHeight;
    var r = Math.min(1.5, w.devicePixelRatio || 1), g; set1.width = Math.round(W * r); set1.height = Math.round(H * r);
    g = set1.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); SET[cur.look](g);
  }
  var SET = {
    neon:function(g){
      var R = rng(5), s = g.createLinearGradient(0, 0, 0, H); s.addColorStop(0, C.bg0); s.addColorStop(.7, C.bg1); s.addColorStop(1, C.glow); g.fillStyle = s; g.fillRect(0, 0, W, H);
      function city(y, lo, hi, w0, w1, col, lit){
        for(var x = -10; x < W;){
          var bw = w0 + R() * (w1 - w0), bh = (lo + R() * (hi - lo)) * H / 900; g.globalAlpha = 1; g.fillStyle = col; g.fillRect(x, y - bh, bw, H - y + bh);
          if(R() < .4) g.fillRect(x + bw / 2, y - bh - 24 - R() * 46, 3, 70);
          if(lit) for(var yy = y - bh + 14; yy < H; yy += 17) for(var xx = x + 9; xx < x + bw - 10; xx += 13) if(R() < .24){ g.globalAlpha = [.16, .28, .44][(R() * 3) | 0]; g.fillStyle = [C.a, C.a2, '#ffe9b0'][(R() * 3) | 0]; g.fillRect(xx, yy, 6, 8); }
          x += bw + 2 + R() * 12;
        }
        g.globalAlpha = 1;
      }
      city(H * .91, 220, 560, 60, 120, C.b1, false); city(H * .98, 120, 470, 70, 150, C.b2, true);
    },
    casse:function(g){
      var R = rng(21), i, x, y; g.fillStyle = C.bg1; g.fillRect(0, 0, W, H);
      var sx = W > 900 ? [Math.round(244 + (W - 244) * .5)] : [], sy = [Math.round(H * .52)];
      g.lineCap = 'round'; g.strokeStyle = C.rust;
      for(i = 0; i < W / 55; i++){ x = R() * W; y = R() < .6 ? 0 : sy[0]; g.globalAlpha = .16 + R() * .22; g.lineWidth = 3 + R() * 10; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + R() * 28 - 14, y + 20 + R() * 40, x + R() * 8 - 4, y + 70 + R() * 120); g.stroke(); }
      for(i = 0; i < W * H / 8600; i++){ x = R() * W; y = R() * H; g.globalAlpha = .04 + R() * .1; g.strokeStyle = R() < .5 ? '#fff' : '#000'; g.lineWidth = R() < .7 ? 1 : 2; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 18 + R() * 100, y + R() * 40 - 26); g.stroke(); }
      g.globalAlpha = 1;
      function seam(x0, y0, x1, y1){ g.lineCap = 'butt'; g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); var o = x0 === x1; g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + (o ? 3 : 0), y0 + (o ? 0 : 3)); g.lineTo(x1 + (o ? 3 : 0), y1 + (o ? 0 : 3)); g.stroke(); }
      function bolt(bx, by){ g.fillStyle = C.b2; g.beginPath(); g.arc(bx, by, 5, 0, 6.2832); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.arc(bx - 1, by - 1.5, 3, 0, 6.2832); g.fill(); }
      sx.forEach(function(q){ seam(q, 0, q, H); for(y = 40; y < H; y += 76) bolt(q - 14, y); }); sy.forEach(function(q){ seam(0, q, W, q); for(x = 30; x < W; x += 80) bolt(x, q - 14); });
      for(y = 40; y < H; y += 76) bolt(W - 14, y);
    },
    retro:function(g){ g.fillStyle = C.bg0; g.fillRect(0, 0, W, H); }
  };
  // partie vivante du fond : légère, à 30 images/s ; fixe = une seule image (mouvement réduit)
  var S = { rain:null, spark:[], next:0 };
  function frame(g, FW, FH, t, once){
    g.clearRect(0, 0, FW, FH); if(!set1) still();
    if(cur.look === 'neon'){
      if(!S.rain || S.rain.w !== FW){ var n = Math.round(Math.min(110, FW / 15)); S.rain = { w:FW, a:[] }; for(var i = 0; i < n; i++) S.rain.a.push({ x:Math.random() * (FW + 200), v:.75 + Math.random() * .7, l:26 + Math.random() * 40, o:Math.random() * 2000 }); }
      if(!once){
        g.strokeStyle = '#d2e6ff'; g.lineWidth = 1;
        [.16, .3].forEach(function(al, z){ g.globalAlpha = al; g.beginPath(); S.rain.a.forEach(function(r, k){ if(k % 2 !== z) return; var y = ((t * r.v + r.o) % (FH + 120)) - 60, x = r.x - y * .16; g.moveTo(x, y); g.lineTo(x - r.l * .16, y + r.l); }); g.stroke(); });
        [[9000, 1, C.a2, .47, .41], [13000, -1, C.a, .33, .38]].forEach(function(c){ var p = (t % c[0]) / c[0], x = c[1] > 0 ? -80 + p * (FW + 160) : FW + 80 - p * (FW + 160), y = FH * (c[3] + (c[4] - c[3]) * p); g.globalAlpha = .9; g.fillStyle = c[2]; g.fillRect(c[1] > 0 ? x - 46 : x, y - 1.5, 46, 3); g.fillStyle = '#fff'; g.fillRect(x - 3, y - 3, 6, 6); });
      }
    } else if(cur.look === 'casse'){
      var lx = FW - 150, al = once ? .3 : .2 + .16 * Math.sin(t / 760), gr = g.createRadialGradient(lx, 70, 0, lx, 70, 260); g.globalAlpha = Math.max(.05, al); gr.addColorStop(0, C.a); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(lx - 260, 0, 520, 330);
      // de temps en temps, une soudure crépite sur le joint des tôles
      if(!once){
        if(t > S.next){ if(S.next){ var ox = 260 + Math.random() * Math.max(80, FW - 300), oy = FH * .52; for(var k = 0; k < 26; k++) S.spark.push({ x:ox, y:oy, a:Math.random() * 6.28, v:.04 + Math.random() * .2, t:t + Math.random() * 380 }); } S.next = t + 4200 + Math.random() * 5200; }
        g.strokeStyle = '#ffd98a'; g.lineWidth = 1.6;
        S.spark = S.spark.filter(function(q){ return t - q.t < 760; });
        S.spark.forEach(function(q){ var e = t - q.t; if(e < 0) return; var x = q.x + Math.cos(q.a) * q.v * e, y = q.y + Math.sin(q.a) * q.v * e + e * e * .00022; g.globalAlpha = 1 - e / 760; g.beginPath(); g.moveTo(x, y); g.lineTo(x - Math.cos(q.a) * 7, y - Math.sin(q.a) * 7 - e * .006); g.stroke(); });
      }
    } else if(cur.look === 'retro'){
      // les écrans dont le texte est posé directement sur le fond (Classement, FAQ, Gestion…) : les bandes se rangent dans le coin
      var big = d.body.classList.contains('sp-own') && !once ? 1 : .46; S.k = S.k && !once ? S.k + (big - S.k) * .09 : big;
      var s = S.k * Math.max(FW, FH) / 1440 * (once ? 1 : 1 + .055 * Math.sin(t / 2900)); g.globalAlpha = 1;
      [[600, C.c1], [512, C.c2], [424, C.c3], [336, C.c4], [248, C.bg0]].forEach(function(q){ g.fillStyle = q[1]; g.beginPath(); g.arc(FW * .955, FH * 1.02, q[0] * s, 0, 6.2832); g.fill(); });
    }
    g.globalAlpha = 1;
  }

  /* ---------- le choix, partagé par le menu du joueur (cu-me.js) et les réglages de l'overlay (cu-ov.js) ---------- */
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]; }); }
  function sw(c){ return '<i class="lk-sw" aria-hidden="true">' + c.map(function(x){ return '<u style="background:' + x + '"></u>'; }).join('') + '</i>'; }
  function picker(lang){
    var L = find(LOOKS, cur.look), n = lang === 'en' ? 'en' : 'fr';
    return '<div class="lk-list" role="group">' + LOOKS.map(function(x){ var on = x === L, p = on ? find(x.pals, cur.pal) : x.pals[0];
      return '<button type="button" class="lk-l" data-look-pick="' + x.k + '" aria-pressed="' + on + '">' + sw(p.c) + '<b>' + esc(x[n]) + '</b></button>'; }).join('') + '</div>' +
      '<div class="lk-pals" role="group">' + L.pals.map(function(p){ return '<button type="button" class="lk-p" data-pal-pick="' + p.k + '" aria-pressed="' + (p.k === cur.pal) + '">' + sw(p.c.slice(1, cur.look ? 3 : 2)) + '<span>' + esc(p[n]) + '</span></button>'; }).join('') + '</div>';
  }
  // clic dans le choix : renvoie true si c'était pour nous
  function click(e){
    var b = e.target.closest('[data-look-pick], [data-pal-pick]'); if(!b) return false;
    if(b.hasAttribute('data-look-pick')){ if(b.getAttribute('data-look-pick') !== cur.look) set(b.getAttribute('data-look-pick')); }
    else set(cur.look, b.getAttribute('data-pal-pick'));
    return true;
  }
  function label(lang){ var L = find(LOOKS, cur.look), n = lang === 'en' ? 'en' : 'fr'; return L[n] + ' · ' + find(L.pals, cur.pal)[n]; }

  paint();
  d.addEventListener('DOMContentLoaded', still);
  w.addEventListener('resize', still);
  w.CULook = { list:LOOKS, get:get, set:set, sync:sync, turn:turn, frame:frame, picker:picker, click:click, label:label };
})();
