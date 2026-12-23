/* =====================================================================
   COURIERS UNITED · CULook, les styles du site au choix du joueur (site + overlay)
   ---------------------------------------------------------------------
   Quatre styles : '' = Terminal (d'origine), 'neon', 'bord' (Matériel de bord, qui a remplacé Casse), 'retro'. Chacun a ses palettes.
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
    { k:'bord', fr:'Matériel de bord', en:'Ship hardware', s:{ fr:'Bord', en:'Hardware' }, pals:[
      { k:'navette', fr:'Navette', en:'Shuttle', c:['#e6e0d1', '#e77732', '#b3b5aa'] }, { k:'secours', fr:'Secours', en:'Rescue', c:['#cfd6cf', '#d97135', '#adbc95'] },
      { k:'nuit', fr:'Nuit', en:'Night', c:['#454740', '#dcab35', '#a5b4b0'] }] },
    { k:'retro', fr:'Rétro', en:'Retro', pals:[
      { k:'vert', fr:'Vert', en:'Green', c:['#04140b', '#2bff88', '#1a8f50'] }, { k:'ambre', fr:'Ambre', en:'Amber', c:['#140c03', '#ffb13d', '#94651f'] },
      { k:'glacier', fr:'Glacier', en:'Ice', c:['#050e14', '#a6e9ff', '#5c8595'] }] }
  ];
  function find(a, k){ for(var i = 0; i < a.length; i++) if(a[i].k === k) return a[i]; return null; }
  function parse(v){
    var p = String(v == null ? '' : v).replace(/^casse:.*/, 'bord:').split(':'), L = find(LOOKS, p[0]) || LOOKS[0];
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
    if(cur.look === 'retro' || cur.look === 'bord') holo();
    still(); try{ w.dispatchEvent(new CustomEvent('cu-look', { detail:get() })); }catch(e){}
  }
  // objets 3D et petits écrans animés : chargés seulement par les styles qui s'en servent
  var hs = null;
  function holo(){ if(hs) return; hs = d.createElement('script'); hs.src = '/cu-holo.js?v=4'; hs.async = true; (d.head || root).appendChild(hs); }
  function get(){ return { look:cur.look, pal:cur.pal }; }
  function put(v){ var n = parse(v), same = str(n) === str(cur); cur = n; try{ if(localStorage.getItem(KEY) !== str(n)) localStorage.setItem(KEY, str(n)); }catch(e){} if(!same) paint(); return !same; }
  // choix du joueur : posé tout de suite, puis enregistré sur son profil
  function set(look, pal){
    var L = find(LOOKS, look) || LOOKS[0];
    if(pal === undefined) try{ pal = localStorage.getItem(KEY + ':' + L.k) || ''; }catch(e){}   // on retrouve la palette qu'on avait dans ce style
    var was = cur.look; put(L.k + ':' + (pal || '')); mine = Date.now();
    try{ localStorage.setItem(KEY + ':' + L.k, cur.pal); }catch(e){}
    if(was !== cur.look){ if(cur.look === 'retro') tube(); else turn(); }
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
    if(cur.look === 'retro'){ beam(); return; }
    // Matériel de bord : deux volets blindés claquent, le verrou tourne, et la page remontée apparaît derrière
    wipe = d.createElement('div'); wipe.className = 'cu-wipe' + (cur.look === 'bord' ? ' is-door' : ''); wipe.setAttribute('aria-hidden', 'true'); wipe.innerHTML = '<i></i><i></i><i></i><i></i>' + (cur.look === 'bord' ? '<b></b>' : '');
    d.body.appendChild(wipe); wipeT = setTimeout(function(){ if(wipe) wipe.remove(); wipe = null; }, 1300);
  }

  // Rétro · l'écran cathodique s'allume : un point, une ligne, puis l'image s'ouvre (première page de la visite, ou style choisi)
  function tube(){
    if(calm() || !d.body || root.classList.contains('q-noski') || root.classList.contains('cu-ovengine')) return;
    var e = d.createElement('div'); e.className = 'cu-tube'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i></i><i></i><b></b>'; d.body.appendChild(e);
    if(w.CUHolo) w.CUHolo.again(420); setTimeout(function(){ e.remove(); }, 1000);
  }
  // Rétro · changement de page : l'écran décroche, la page se trace en fil de fer, puis le faisceau l'imprime de haut en bas
  var BOX = '.spx .plate, .spx .sp-next, .spx .crate, .spx .sp-jcard, .spx .btn, .spx .hold, .spx .seg, .spx .srch, .ds-fn-choice, .ds-fn-rail, .ds-fn-rows, .ds-fn-search, .ds-tile, .card, .cu-panel, .cu-faq-cat, .ax-card, .btn-primary, .btn-secondary, .lb-slot, .career-stat, .sp-cohead',
    TXT = '.spx .ttl h1, .spx h1, .spx h3.cd, .spx .cd, .ds-fn-q, #app h2, #app h3, .cu-hero-t', GL = 'ABCDEFGHKLMNPRSTUVXYZ0123456789#%/<>=+*';
  function beam(){
    var side = w.innerWidth > 899 ? 244 : 0, tp = w.innerWidth > 899 ? 68 : 60, BW = w.innerWidth - side, BH = w.innerHeight - tp, r = Math.min(1.5, w.devicePixelRatio || 1);
    wipe = d.createElement('div'); wipe.className = 'cu-wipe is-beam'; wipe.setAttribute('aria-hidden', 'true'); var c = d.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(BW * r); c.height = Math.round(BH * r); wipe.appendChild(c); d.body.appendChild(wipe);
    var me = wipe, col = v('--l-a'), bg = v('--l-bg0'), t0 = performance.now(), box = [], txt = [], at = -1, D = 780;
    if(w.CUHolo) w.CUHolo.again(260);
    function seen(el){ var q = el.getBoundingClientRect(); return q.width > 24 && q.height > 14 && q.bottom > tp && q.top < w.innerHeight && q.left >= side - 4 && !el.closest('.cu-wipe, .sp-nav, .sp-top, .sp-tabbar, .cu-notifs') ? [q.left - side, q.top - tp, q.width, q.height] : null; }
    function look(){
      box = []; txt = []; [].slice.call(d.querySelectorAll(BOX), 0, 160).forEach(function(el){ var q = box.length < 60 && seen(el); if(q) box.push(q); });
      [].slice.call(d.querySelectorAll(TXT), 0, 160).forEach(function(el){ var q = txt.length < 40 && !el.children.length && seen(el); if(q){ q.push(parseFloat(getComputedStyle(el).fontSize) || 16, Math.min(28, el.textContent.trim().length)); txt.push(q); } });
    }
    (function step(){
      if(me !== wipe || !me.isConnected) return;
      var t = performance.now() - t0; if(t >= D){ me.remove(); if(wipe === me) wipe = null; return; }
      if(at < 0 || (t < 230 && t - at > 70)){ at = t; look(); }
      var y = Math.max(0, (t - 250) / (D - 280)); y = y * y * (3 - 2 * y) * (BH + 30);
      g.setTransform(r, 0, 0, r, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0; g.clearRect(0, 0, BW, BH); g.fillStyle = bg; g.fillRect(0, y, BW, BH - y);
      g.save(); g.beginPath(); g.rect(0, y, BW, BH); g.clip(); g.strokeStyle = g.fillStyle = col; g.lineWidth = 1.5;
      box.forEach(function(q, i){
        // chaque cadre part du coin haut gauche, des deux côtés à la fois
        var p = Math.max(0, Math.min(1, (t - 40 - i * 7) / 300)), l = p * (q[2] + q[3]), a = Math.min(l, q[2]), b = l - a, e = Math.min(l, q[3]), f = l - e; if(!p) return;
        g.globalAlpha = .75; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + a, q[1]); if(b) g.lineTo(q[0] + q[2], q[1] + b); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] + e); if(f) g.lineTo(q[0] + f, q[1] + q[3]); g.stroke();
        if(p < 1){ g.globalAlpha = 1; g.fillRect(q[0] + a - 3, q[1] + b - 3, 6, 6); g.fillRect(q[0] + f - 3, q[1] + e - 3, 6, 6); }
      });
      txt.forEach(function(q, i){ var n = Math.min(q[5], Math.floor((t - 90 - i * 5) / 13)), s = ''; if(n < 1) return; for(var k = 0; k < n; k++) s += GL[(Math.random() * GL.length) | 0]; g.globalAlpha = .85; g.font = q[4] + "px 'LK Pip', monospace"; g.textBaseline = 'middle'; g.fillText(s, q[0], q[1] + Math.min(q[3], q[4] * 1.1) / 2, q[2]); g.fillRect(q[0] + Math.min(q[2], g.measureText(s).width) + 4, q[1] + 2, q[4] * .45, Math.min(q[3], q[4]) - 4); });
      g.restore();
      // décrochage du tout début : bandes de bruit
      if(t < 130) for(var k = 0; k < 9; k++){ g.globalAlpha = .12 + Math.random() * .5; g.fillStyle = col; g.fillRect(0, Math.random() * BH, BW, 1 + Math.random() * (k < 2 ? 46 : 5)); }
      if(y > 0 && y < BH){ var q = g.createLinearGradient(0, y - 90, 0, y); q.addColorStop(0, 'transparent'); q.addColorStop(1, col); g.fillStyle = q; g.globalAlpha = .3; g.fillRect(0, y - 90, BW, 90); g.globalAlpha = 1; g.fillStyle = col; g.fillRect(0, y - 1.5, BW, 3); g.fillStyle = '#fff'; g.globalAlpha = .7; g.fillRect(0, y - .5, BW, 1); }
      requestAnimationFrame(step);
    })();
  }

  /* ---------- overlay : passage grand / compact, à la façon du style (appelé par swoosh, cu-ov.js) ----------
     m = { box, g (cache posé sur la fenêtre, avec le logo), con, a, b (cadres de départ et d'arrivée), grow, right, alive(), show() montre la fenêtre, end() range tout }
     Renvoie false pour Terminal : cu-ov.js joue alors son propre mouvement. Rien que des transform, clip-path et opacity : le jeu tourne derrière. */
  function morph(m){
    if(!cur.look) return false;
    var a = m.a, b = m.b, box = m.box, g = m.g, F = { fill:'both' };
    function mk(cls, r, html){ var e = d.createElement('div'); e.className = cls; if(html) e.innerHTML = html; e.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; box.appendChild(e); return e; }
    function play(e, k, ms, delay, ease){ return e.animate(k, Object.assign({ duration:ms, delay:delay || 0, easing:ease || 'linear' }, F)); }
    function at(ms, f){ setTimeout(function(){ if(m.alive()) f(); }, ms); }
    [].forEach.call(box.querySelectorAll('.t, .l'), function(e){ e.remove(); });

    if(cur.look === 'retro'){
      // l'image s'écrase en une ligne, la ligne en un point ; le point file en laissant sa trace, puis tout se rouvre à l'arrivée
      var ay = a.top + a.height / 2, by = b.top + b.height / 2, ax = a.left + a.width / 2, bx = b.left + b.width / 2, i;
      play(g, [{ clipPath:'inset(0)', filter:'none' }, { clipPath:'inset(calc(50% - 2px) 0)', filter:'brightness(3)' }], 170, 0, 'cubic-bezier(.6,0,.9,.5)'); play(g, [{ opacity:1 }, { opacity:0 }], 1, 170);
      play(mk('ln', { left:a.left, top:ay - 2, width:a.width, height:4 }), [{ transform:'scaleX(1)', opacity:0 }, { transform:'scaleX(1)', opacity:1, offset:.01 }, { transform:'scaleX(.008)', opacity:1, offset:.99 }, { transform:'scaleX(.008)', opacity:0 }], 150, 160, 'cubic-bezier(.5,0,.8,.4)');
      for(i = 0; i < 9; i++) play(mk('pt', { left:ax - 6, top:ay - 6, width:12, height:12 }), [{ transform:'translate(0,0) scale(' + (1.3 - i * .1) + ')', opacity:0 }, { opacity:1 - i * .1, offset:.05 }, { transform:'translate(' + (bx - ax) * .5 + 'px,' + ((by - ay) * .5 - 90) + 'px) scale(' + (1.3 - i * .1) + ')', offset:.5 }, { opacity:1 - i * .1, offset:.94 }, { transform:'translate(' + (bx - ax) + 'px,' + (by - ay) + 'px) scale(' + (1.3 - i * .1) + ')', opacity:0 }], 270, 300 + i * 14, 'cubic-bezier(.5,0,.4,1)');
      play(mk('ln', { left:b.left, top:by - 2, width:b.width, height:4 }), [{ transform:'scaleX(.008)', opacity:0 }, { transform:'scaleX(.01)', opacity:1, offset:.02 }, { transform:'scaleX(1)', opacity:1, offset:.6 }, { transform:'scaleX(1)', opacity:0 }], 260, 560, 'cubic-bezier(.2,.8,.2,1)');
      at(700, function(){ m.show(); m.con.animate([{ clipPath:'inset(calc(50% - 2px) 0)', filter:'brightness(3)' }, { clipPath:'inset(0)', filter:'none' }], { duration:260, easing:'cubic-bezier(.2,.9,.2,1)' }); });
      at(980, m.end); return true;
    }

    if(cur.look === 'neon'){
      // la fenêtre se coupe en tranches de tube, qui filent chacune à son heure et se recollent dans une décharge
      var n = 9, k, ea = 'cubic-bezier(.7,0,.15,1)', dir = m.right ? 1 : -1;
      play(g, [{ opacity:1, transform:'none' }, { opacity:1, transform:'translateX(' + -18 * dir + 'px) skewX(' + 5 * dir + 'deg)', offset:.5 }, { opacity:0, transform:'none' }], 90, 0, 'steps(3)');
      for(k = 0; k < n; k++){
        var s = mk('nsl' + (k % 2 ? ' is-b' : ''), { left:0, top:0, width:b.width, height:b.height / n + 1 }), sx = a.width / b.width, sy = a.height / b.height, o = ((k * 4) % n) * 22;
        s.style.transformOrigin = '0 0';
        play(s, [{ transform:'translate(' + a.left + 'px,' + (a.top + a.height * k / n) + 'px) scale(' + sx + ',' + sy + ')', opacity:1 }, { transform:'translate(' + ((a.left + b.left) / 2 + (k % 2 ? 90 : -90)) + 'px,' + ((a.top + b.top) / 2 + (a.height + b.height) / 2 * k / n) + 'px) scale(' + (sx + 1) / 2 + ',' + (sy + 1) / 2 + ') skewX(' + -28 * dir + 'deg)', opacity:.9, offset:.5 }, { transform:'translate(' + b.left + 'px,' + (b.top + b.height * k / n) + 'px)', opacity:1 }], 440, 40 + o, ea);
        play(s, [{ opacity:1 }, { opacity:.2, offset:.3 }, { opacity:.9, offset:.5 }, { opacity:0 }], 220, 680 + (k * 5 % n) * 14, 'steps(5)');
      }
      at(690, function(){ m.show(); m.con.animate([{ transform:'translateX(16px)', filter:'brightness(1.9) drop-shadow(-10px 0 0 var(--l-a2)) drop-shadow(10px 0 0 var(--accent))' }, { transform:'translateX(-9px)', filter:'brightness(1.3) drop-shadow(6px 0 0 var(--l-a2)) drop-shadow(-6px 0 0 var(--accent))' }, { transform:'none', filter:'none' }], { duration:280, easing:'steps(6)' }); });
      at(1060, m.end); return true;
    }

    // Matériel de bord : l'appareil se replie comme un livre, glisse sur son rail, bute, puis ses volets s'ouvrent sur l'écran qui s'allume (vers le grand : l'inverse)
    var big = m.grow ? b : a, small = m.grow ? a : b, half = { left:big.left + big.width / 2, top:big.top, width:big.width / 2, height:big.height }, persp = 'perspective(2200px) ', T = m.grow ? 0 : 60;
    var slab = mk('pl', half, '<span>' + m.logo + '</span>'), leaf = mk('pl is-leaf', { left:big.left, top:big.top, width:big.width / 2, height:big.height }); leaf.style.transformOrigin = '100% 50%'; slab.style.transformOrigin = '0 0';
    var fit = 'translate(' + (small.left - half.left) + 'px,' + (small.top - half.top) + 'px) scale(' + small.width / half.width + ',' + small.height / half.height + ')', dx = small.left > half.left ? -1 : 1;
    var lift = 'translate(' + (small.left - half.left) * .5 + 'px,' + ((small.top - half.top) * .5 - 26) + 'px) scale(' + (small.width / half.width + 1) / 2 + ',' + (small.height / half.height + 1) / 2 + ') rotate(' + 1.4 * dx + 'deg)';
    if(!m.grow){
      play(g, [{ opacity:1 }, { opacity:0 }], 60, T, 'linear'); play(leaf, [{ transform:persp + 'rotateY(0deg)', filter:'none' }, { transform:persp + 'rotateY(90deg)', filter:'brightness(.45)', offset:.5 }, { transform:persp + 'rotateY(178deg)', filter:'brightness(.8)' }], 300, T, 'cubic-bezier(.6,0,.7,1)'); play(leaf, [{ opacity:1 }, { opacity:0 }], 1, T + 300);
      play(slab, [{ transform:'none' }, { transform:'none', offset:.42 }, { transform:lift, offset:.68 }, { transform:fit + ' translateY(10px)', offset:.86 }, { transform:fit + ' translateY(-4px)', offset:.93 }, { transform:fit }], 720, T, 'ease-in');
      at(T + 730, open);
    } else {
      leaf.style.opacity = 0; play(g, [{ opacity:1 }, { opacity:0 }], 60, 0);
      play(slab, [{ transform:fit }, { transform:lift, offset:.45 }, { transform:'translateX(7px)', offset:.8 }, { transform:'none' }], 360, 0, 'cubic-bezier(.5,0,.5,1)');
      play(leaf, [{ opacity:0 }, { opacity:1 }], 1, 350); play(leaf, [{ transform:persp + 'rotateY(178deg)', filter:'brightness(.8)' }, { transform:persp + 'rotateY(90deg)', filter:'brightness(.45)', offset:.5 }, { transform:persp + 'rotateY(-7deg)', filter:'none', offset:.88 }, { transform:persp + 'rotateY(0deg)', filter:'none' }], 330, 350, 'cubic-bezier(.3,0,.6,1)');
      at(700, open);
    }
    function open(){
      var h = b.height / 2, up = mk('pl', { left:b.left, top:b.top, width:b.width, height:h }), dn = mk('pl', { left:b.left, top:b.top + h, width:b.width, height:h }), e = 'cubic-bezier(.7,0,.3,1)';
      slab.remove(); leaf.remove(); m.show();
      m.con.animate([{ filter:'brightness(.2)' }, { filter:'brightness(.2)', offset:.3 }, { filter:'brightness(1.3)', offset:.42 }, { filter:'brightness(.6)', offset:.54 }, { filter:'brightness(1.06)', offset:.7 }, { filter:'none' }], { duration:640 });
      play(up, [{ clipPath:'inset(0)' }, { clipPath:'inset(0 0 100% 0)' }], 330, 70, e); play(dn, [{ clipPath:'inset(0)' }, { clipPath:'inset(100% 0 0 0)' }], 330, 70, e);
      play(up, [{ transform:'none' }, { transform:'translateY(3px)', offset:.3 }, { transform:'none' }], 90); at(450, m.end);
    }
    return true;
  }

  /* ---------- fonds ---------- */
  // tirage reproductible : le décor ne change pas d'une visite à l'autre
  function rng(s){ return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function v(n){ return getComputedStyle(root).getPropertyValue(n).trim() || '#000'; }
  var set1 = null, C = {}, W = 0, H = 0;
  function colors(){ ['bg0', 'bg1', 'b1', 'b2', 'glow', 'a', 'a2'].forEach(function(k){ C[k] = v('--l-' + k); }); }
  // décor fixe : dessiné une seule fois (et au redimensionnement), sur son propre calque
  function still(){
    if(root.classList.contains('q-noski') || root.classList.contains('cu-ovengine') || !d.body) return;   // dans l'overlay en jeu : pas de décor, le jeu est derrière
    device(cur.look === 'bord');
    if(!cur.look){ if(set1){ set1.remove(); set1 = null; } return; }
    if(!set1){ set1 = d.createElement('canvas'); set1.className = 'cu-set'; set1.setAttribute('aria-hidden', 'true'); d.body.insertBefore(set1, d.body.firstChild); }
    colors(); W = w.innerWidth; H = w.innerHeight;
    var r = Math.min(1.5, w.devicePixelRatio || 1), g; set1.width = Math.round(W * r); set1.height = Math.round(H * r);
    g = set1.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); SET[cur.look](g);
  }
  // Matériel de bord : la page est un appareil. Derrière, la gaine, les câbles, l'objectif et le tube, dans les gouttières ; devant, le cadre vissé (cu-looks.css)
  var dev = null, CODE = '<svg viewBox="0 0 74 14" preserveAspectRatio="none">' + [2,1,1,3,1,2,1,1,2,3,1,1,2,1,3,1,1,2,2,1,1,3,1,2].reduce(function(o, n, i){ return { x:o.x + n + 1 + i % 2, h:o.h + '<path d="M' + o.x + ' 0h' + n + 'v14h-' + n + 'z"/>' }; }, { x:0, h:'' }).h + '</svg>';
  function device(on){
    if(!on){ if(dev) dev.forEach(function(e){ e.remove(); }); dev = null; return; } if(dev) return;
    function ld(c, t, y){ return '<i class="ld" style="--c:' + c + ';--t:' + t + 's;--d:-' + (t * .37).toFixed(1) + 's' + (y ? ';top:' + y + 'px' : '') + '"></i>'; }
    dev = ['<i class="g"></i><div class="r"><i class="cb"></i><i class="oe"></i><div class="et">' + CODE + 'CU-09 // 28V<br>PWR 98.7 %</div>' + ld('#c8581a', 3.4, 186) + '<i class="lp"></i></div>', '<div class="bt">' + CODE + '<span>CU-09</span><span>COMM UNIT</span><em></em>' + ld('#c8581a', 3.4) + ld('#c8581a', 5.2) + ld('#4f9a2a', 7.6) + ld('#b4301c', 4.3) + '</div>'].map(function(h, i){ var e = d.createElement('div'); e.className = i ? 'cu-frm' : 'cu-dev'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = h; d.body.appendChild(e); return e; });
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
    bord:function(){},   // la tôle est une image (.cu-set)
    retro:function(){}   // le verre de l'écran est en CSS (.cu-set, body::after)
  };
  // partie vivante du fond : légère, à 30 images/s ; fixe = une seule image (mouvement réduit)
  var S = { rain:null };
  function frame(g, FW, FH, t, once){
    g.clearRect(0, 0, FW, FH); if(!set1) still();
    if(cur.look === 'neon'){
      if(!S.rain || S.rain.w !== FW){ var n = Math.round(Math.min(110, FW / 15)); S.rain = { w:FW, a:[] }; for(var i = 0; i < n; i++) S.rain.a.push({ x:Math.random() * (FW + 200), v:.75 + Math.random() * .7, l:26 + Math.random() * 40, o:Math.random() * 2000 }); }
      if(!once){
        g.strokeStyle = '#d2e6ff'; g.lineWidth = 1;
        [.16, .3].forEach(function(al, z){ g.globalAlpha = al; g.beginPath(); S.rain.a.forEach(function(r, k){ if(k % 2 !== z) return; var y = ((t * r.v + r.o) % (FH + 120)) - 60, x = r.x - y * .16; g.moveTo(x, y); g.lineTo(x - r.l * .16, y + r.l); }); g.stroke(); });
        [[9000, 1, C.a2, .47, .41], [13000, -1, C.a, .33, .38]].forEach(function(c){ var p = (t % c[0]) / c[0], x = c[1] > 0 ? -80 + p * (FW + 160) : FW + 80 - p * (FW + 160), y = FH * (c[3] + (c[4] - c[3]) * p); g.globalAlpha = .9; g.fillStyle = c[2]; g.fillRect(c[1] > 0 ? x - 46 : x, y - 1.5, 46, 3); g.fillStyle = '#fff'; g.fillRect(x - 3, y - 3, 6, 6); });
      }
    } else if(cur.look === 'bord' && !once){
      // le vaisseau tourne : la lumière d'une étoile passe lentement sur la tôle
      var p = (t % 17000) / 17000, lx = -FH + p * (FW + FH * 2.2), lg = g.createLinearGradient(lx, 0, lx + FH * .9, FH * .5); lg.addColorStop(0, 'transparent'); lg.addColorStop(.5, 'rgba(255,214,160,.07)'); lg.addColorStop(1, 'transparent'); g.fillStyle = lg; g.fillRect(0, 0, FW, FH);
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
  function label(lang){ var L = find(LOOKS, cur.look), n = lang === 'en' ? 'en' : 'fr'; return (L.s ? L.s[n] : L[n]) + ' · ' + find(L.pals, cur.pal)[n]; }

  // molette du Matériel de bord : elle suit le menu, page affichée ou page survolée
  function knob(e){ if(cur.look !== 'bord') return; var n = e && e.target.closest && e.target.closest('.sp-nav .navs .navi') || (e && e.type === 'pointerover' ? null : d.querySelector('.sp-nav .navs .navi.on')); if(n) root.style.setProperty('--kn', [].indexOf.call(n.parentNode.children, n)); }
  d.addEventListener('pointerover', knob); d.addEventListener('pointerout', function(e){ if(e.target.closest && e.target.closest('.sp-nav .navs')) knob(); });

  paint();
  d.addEventListener('DOMContentLoaded', function(){ still(); try{ if(cur.look === 'retro' && !sessionStorage.getItem('cu-tube')){ sessionStorage.setItem('cu-tube', '1'); tube(); } }catch(e){} });
  w.addEventListener('resize', still);
  w.CULook = { list:LOOKS, get:get, set:set, sync:sync, turn:turn, morph:morph, frame:frame, picker:picker, click:click, label:label };
})();
