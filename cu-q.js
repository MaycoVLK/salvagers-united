/* =====================================================================
   COURIERS UNITED · CUQ, micro-interactions du design system 2 « Quantum »
   ---------------------------------------------------------------------
   Actif seulement quand html[data-da="quantum"] (styles : cu-q.css).
   Partagé site + overlay ; le ciel n'est pas dessiné dans l'overlay en jeu.

   CUQ.da()              → 'quantum' | 'terminal'
   CUQ.set(nom)          → change de DA (mémorisé : localStorage « cu-da »), événement 'cu-da'
   CUQ.warp(force, ms)   → étire les étoiles (saut quantique), force 0..1
   CUQ.decrypt(el, txt)  → le texte arrive comme un signal capté
   CUQ.rails()           → recale le rail d'accent sous l'onglet actif

   Automatique :
   · ciel étoilé en profondeur + horizon (canvas .q-sky, div .q-limb), sans parallaxe
   · réticule de verrouillage (.q-lock) qui glisse vers la tuile / carte visée
   · cartes qui s'inclinent sous la souris (.q-tilt)
   · bouton principal « magnétique » (attiré par le curseur)
   · rail d'accent qui glisse entre les onglets (.q-rail)
   · changement de page : saut quantique, balayage (.q-scan), numéro de quai + titre décrypté,
     blocs qui entrent en cascade (.q-rise), chiffres qui défilent (.mk-stat-v, .q-count)
   · fenêtre cuConfirm dangereuse : on MAINTIENT « Confirmer » (Entrée au clavier reste possible)
   Mouvement réduit : rien ne bouge, état final directement.
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var KEY = 'cu-da', DEF = 'quantum';

  function on(){ return root.getAttribute('data-da') === 'quantum'; }
  function rm(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function fine(){ try{ return w.matchMedia('(hover: hover) and (pointer: fine)').matches; }catch(e){ return true; } }
  function noSky(){ return root.classList.contains('cu-ovengine') || root.classList.contains('q-noski'); }
  // style global (skin) : change la palette, les textures et le fond, jamais la construction des pages
  var SKIN_KEY = 'cu-skin', SKINS = ['spatioport', 'terminal'];
  function skinOf(){ var v = root.getAttribute('data-skin'); return SKINS.indexOf(v) < 0 ? 'spatioport' : v; }
  function isTerm(){ return skinOf() === 'terminal'; }   // Terminal : la console ambrée (grille de points animée) à la place du ciel étoilé
  function skin(name){
    if(name === undefined) return skinOf();
    name = SKINS.indexOf(name) < 0 ? 'spatioport' : name;
    try{ localStorage.setItem(SKIN_KEY, name); }catch(e){}
    root.setAttribute('data-skin', name);
    palApply(palOf(name));
    if(!on()) set('quantum'); else start();
    try{ w.dispatchEvent(new CustomEvent('cu-skin', { detail:name })); }catch(e){}
  }
  // palette de couleurs du style (cu-skin.css), mémorisée pour chaque style
  var PALS = ['cobalt', 'radar', 'soleil'];   // « soleil » remplace l'ancienne « braise »
  function palOf(sk){ try{ var v = localStorage.getItem('cu-pal:' + (sk || skinOf())); if(v === 'braise') v = 'soleil'; return PALS.indexOf(v) < 0 ? '' : v; }catch(e){ return ''; } }
  function palApply(v){ if(v) root.setAttribute('data-pal', v); else root.removeAttribute('data-pal'); }
  function palSet(v){
    if(v === undefined) return PALS.indexOf(root.getAttribute('data-pal')) < 0 ? '' : root.getAttribute('data-pal');
    v = PALS.indexOf(v) < 0 ? '' : v;
    try{ if(v) localStorage.setItem('cu-pal:' + skinOf(), v); else localStorage.removeItem('cu-pal:' + skinOf()); }catch(e){}
    palApply(v);
    try{ w.dispatchEvent(new CustomEvent('cu-pal', { detail:v })); }catch(e){}
  }
  function accent(){ return (getComputedStyle(root).getPropertyValue('--accent') || '#ffa43a').trim() || '#ffa43a'; }

  /* ---------- DA ---------- */
  function da(){ return on() ? 'quantum' : 'terminal'; }
  function set(name){
    name = name === 'terminal' ? 'terminal' : 'quantum';
    try{ localStorage.setItem(KEY, name); }catch(e){}
    root.setAttribute('data-da', name);
    if(name === 'quantum') start(); else stop();
    try{ w.dispatchEvent(new CustomEvent('cu-da', { detail:name })); }catch(e){}
  }

  /* ---------- ciel ---------- */
  var cv = null, limb = null, ctx = null, stars = [], raf = 0, last = 0, W = 0, H = 0, DPR = 1;
  var warpT0 = 0, warpMs = 0, warpF = 0, col = '#ffa43a', voidc = '#07080a', inkc = '#ece8e1', rgb = [255, 164, 58];
  // couleurs du ciel = celles du style (cu-skin.css) : fond, étoiles, accent
  function colors(){
    col = accent();
    var cs = getComputedStyle(root);
    voidc = (cs.getPropertyValue('--q-void') || '#07080a').trim() || '#07080a';
    inkc = (cs.getPropertyValue('--q-ink') || '#ece8e1').trim() || '#ece8e1';
    if(ctx){ ctx.fillStyle = col; var h = String(ctx.fillStyle); if(/^#[0-9a-f]{6}$/i.test(h)) rgb = [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  }
  function mkStar(init){ return { x:(Math.random() - .5) * 2, y:(Math.random() - .5) * 2, z:init ? Math.random() : 1, c:Math.random() < .12 }; }
  function size(){
    if(!cv) return;
    DPR = Math.min(1.5, w.devicePixelRatio || 1);
    W = w.innerWidth; H = w.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    if(ctx) ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    var n = Math.round(Math.min(520, W * H / 3800));
    while(stars.length < n) stars.push(mkStar(true));
    stars.length = n;
    frame(performance.now(), true);
  }
  /* ---------- Terminal : la grille de la console respire ----------
     Des halos partent de temps en temps d'un point de la grille (et à chaque changement d'onglet),
     quelques points clignotent comme des données. La grille elle-même ne bouge pas.
     Seuls les points concernés sont dessinés (la grille fixe est le fond CSS du body), à 30 images/s. */
  var TG = 22, TO = 11, term = { rip:[], next:0, blips:[], t:0, px:-1, py:-1 };
  // le halo d'un changement de page part de l'endroit où le joueur vient de cliquer
  d.addEventListener('pointerdown', function(e){ term.px = e.clientX; term.py = e.clientY; }, { passive:true, capture:true });
  function rgba(a){ return 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + a.toFixed(3) + ')'; }
  function frameTerm(now){
    if(!ctx) return;
    ctx.clearRect(0, 0, W, H); ctx.fillStyle = ctx.strokeStyle = col;
    var cols = Math.ceil(W / TG), rows = Math.ceil(H / TG), i, j, x, y, a;
    // changement d'onglet : un halo part d'un point de la grille pris au hasard (à la place du saut d'étoiles)
    if(warpT0){
      var hx = term.px >= 0 ? term.px : Math.random() * W, hy = term.py >= 0 ? term.py : Math.random() * H;
      term.rip.push({ x:TO + Math.round((hx - TO) / TG) * TG, y:TO + Math.round((hy - TO) / TG) * TG, t:now, big:1 }); warpT0 = 0; term.px = term.py = -1; term.next = Math.max(term.next, now + 2200);
    }
    // échos radar
    if(now > term.next){ term.rip.push({ x:TO + Math.floor(Math.random() * cols) * TG, y:TO + Math.floor(Math.random() * rows) * TG, t:now }); term.next = now + 2200 + Math.random() * 2600; }
    for(var k = term.rip.length - 1; k >= 0; k--){
      var R = term.rip[k], p = (now - R.t) / (R.big ? 3000 : 2800); if(p >= 1){ term.rip.splice(k, 1); continue; } if(p < 0) continue;
      var rr = (1 - Math.pow(1 - p, 2)) * (R.big ? 900 : 520), bw = 26, lo = rr - bw, hi = rr + bw;
      // onde : un anneau doux, puis les points de la grille qu'elle traverse s'allument
      ctx.globalAlpha = (1 - p) * .14; ctx.lineWidth = 14; ctx.beginPath(); ctx.arc(R.x, R.y, rr, 0, 6.2832); ctx.stroke();
      var i0 = Math.max(0, Math.floor((R.x - hi) / TG)), i1 = Math.min(cols, Math.ceil((R.x + hi) / TG)), j0 = Math.max(0, Math.floor((R.y - hi) / TG)), j1 = Math.min(rows, Math.ceil((R.y + hi) / TG));
      for(j = j0; j <= j1; j++) for(i = i0; i <= i1; i++){
        x = TO + i * TG; y = TO + j * TG; var dd = Math.sqrt((x - R.x) * (x - R.x) + (y - R.y) * (y - R.y));
        if(dd < lo || dd > hi) continue;
        ctx.globalAlpha = (1 - Math.abs(dd - rr) / bw) * (1 - p * .7); ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
      if(p < .3){ ctx.globalAlpha = (1 - p / .3); ctx.fillRect(R.x - 3, R.y - 3, 6, 6); }
    }
    // données qui clignotent
    var nb = Math.min(70, Math.max(16, Math.round(W * H / 70000)));   // grand écran : plus de données qui clignotent
    if(term.blips.length < nb) for(k = term.blips.length; k < nb; k++) term.blips.push({ i:Math.floor(Math.random() * cols), j:Math.floor(Math.random() * rows), ph:Math.random() * 6.28, sp:500 + Math.random() * 900 });
    for(k = 0; k < term.blips.length; k++){
      var B = term.blips[k], v = Math.sin(now / B.sp + B.ph);
      if(v > .97 && Math.random() < .02){ B.i = Math.floor(Math.random() * cols); B.j = Math.floor(Math.random() * rows); }
      a = Math.pow(Math.max(0, v), 10); if(a < .02) continue;
      ctx.globalAlpha = a * .85; ctx.fillRect(TO + B.i * TG - 1.5, TO + B.j * TG - 1.5, 3, 3);
    }
    ctx.globalAlpha = 1;
  }
  function frame(now, once){
    if(!ctx) return;
    if(isTerm()){ if(once) ctx.clearRect(0, 0, W, H); else frameTerm(now); return; }
    var dt = Math.min(50, now - (last || now)); last = now;
    var wf = 0;
    if(warpT0){ var t = now - warpT0, a = warpMs * .3, b = warpMs * .55; wf = t < a ? t / a : t < b ? 1 : t < warpMs ? 1 - (t - b) / (warpMs - b) : 0; wf *= warpF; if(t >= warpMs) warpT0 = 0; }
    var sp = (.00006 + wf * .0028) * dt;
    ctx.fillStyle = wf > .03 ? rgba0(voidc, .35) : voidc;
    ctx.fillRect(0, 0, W, H);
    var cx = W * .5, cy = H * .42, f = Math.max(W, H) * .55;
    for(var i = 0; i < stars.length; i++){
      var s = stars[i], pz = s.z;
      if(!once) s.z -= sp;
      if(s.z <= .02){ stars[i] = mkStar(false); continue; }
      var x = cx + s.x * f / (s.z * 1.6), y = cy + s.y * f / (s.z * 1.6);
      if(x < -20 || x > W + 20 || y < -20 || y > H + 20){ stars[i] = mkStar(false); continue; }
      var near = 1 - s.z;
      ctx.globalAlpha = Math.min(1, .15 + near * 1.1) * (s.c ? 1 : .7);
      ctx.fillStyle = ctx.strokeStyle = s.c ? col : inkc;
      if(wf > .03){
        var px = cx + s.x * f / (pz * 1.6), py = cy + s.y * f / (pz * 1.6);
        ctx.lineWidth = .5 + near * 1.8; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      } else { var r = .4 + near * 1.8; ctx.fillRect(x, y, r, r); }
    }
    ctx.globalAlpha = 1;
  }
  function rgba0(c, a){ var m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(c); return m ? 'rgba(' + parseInt(m[1], 16) + ',' + parseInt(m[2], 16) + ',' + parseInt(m[3], 16) + ',' + a + ')' : 'rgba(7,8,10,' + a + ')'; }
  var lastT = 0;
  function loop(now){
    raf = 0;
    if(!on() || d.hidden || !cv) return;
    if(!isTerm() || warpT0 || now - lastT >= 32){ lastT = now; frame(now); }   // Terminal : 30 images/s suffisent
    raf = requestAnimationFrame(loop);
  }
  function kick(){ if(!raf && cv && on() && !rm() && !d.hidden) raf = requestAnimationFrame(function(t){ last = t; loop(t); }); }
  function sky(){
    if(noSky() || cv) return;
    cv = d.createElement('canvas'); cv.className = 'q-sky'; cv.setAttribute('aria-hidden', 'true');
    limb = d.createElement('div'); limb.className = 'q-limb'; limb.setAttribute('aria-hidden', 'true');
    d.body.insertBefore(limb, d.body.firstChild); d.body.insertBefore(cv, d.body.firstChild);
    ctx = cv.getContext('2d'); colors();
    size();
    w.addEventListener('resize', size);
    d.addEventListener('visibilitychange', kick);
    // la couleur du joueur change : les étoiles d'accent suivent
    new MutationObserver(function(){ colors(); if(rm()) frame(performance.now(), true); }).observe(root, { attributes:true, attributeFilter:['data-color', 'class', 'data-skin', 'data-pal'] });
  }
  function warp(force, ms){
    if(!cv || rm() || !on()) return;
    warpF = force == null ? 1 : force; warpMs = ms || 1400; warpT0 = performance.now(); kick();
  }

  /* ---------- texte décrypté ---------- */
  var G = 'ABCDEFGHJKLMNPRSTUVWXYZ0123456789#/<>';
  function decrypt(el, txt, ms){
    if(!el) return;
    txt = txt == null ? el.textContent : String(txt);
    if(rm() || !on()){ el.__q = 1; el.textContent = txt; el.__q = 0; return; }
    ms = ms || Math.min(900, 260 + txt.length * 28);
    clearInterval(el.__qi);
    var t0 = performance.now();
    el.__qt = txt; el.__qrun = 1;
    el.__qi = setInterval(function(){
      var T = el.__qt, p = Math.min(1, (performance.now() - t0) / ms), n = Math.floor(p * T.length), s = T.slice(0, n);
      for(var i = n; i < T.length; i++) s += /\s/.test(T[i]) ? T[i] : G[(Math.random() * G.length) | 0];
      el.__q = 1; el.__qw = s; el.textContent = s; el.__q = 0;
      if(p >= 1){ clearInterval(el.__qi); el.__qrun = 0; }
    }, 38);
  }

  /* ---------- changement de page : saut, balayage, titre ---------- */
  var lastTitle = '';
  function onTitle(el){
    if(el.__q) return;
    var t = (el.textContent || '').trim();
    if(!t || t === el.__qw) return;                  // notre propre texte en cours de décryptage
    if(t === lastTitle){ if(el.__qrun) el.__qt = t; return; }
    var first = !lastTitle; lastTitle = t;
    if(!on()) return;
    number(el);
    // Spatioport (cu-sp.js) : le titre de section est masqué, on ne le décrypte pas (sinon 25 réécritures qui redessinent l’écran)
    var sp = d.body.classList.contains('sp-on');
    if(sp){ el.__q = 1; el.textContent = t; el.__q = 0; } else decrypt(el, t);
    warp(1, first ? 2100 : 1300); scan();
    setTimeout(enter, 30);
  }
  // numéro de quai de la page : sa place dans la navigation (01, 02…)
  function navBtns(){ return [].filter.call(d.querySelectorAll('#cuNav .cu-nav-btn:not(.cu-off-b):not([data-k="faq"]):not([data-k="ingame"]):not([data-k="more"])'), function(b){ return !b.hidden; }); }
  function nn(i){ return (i < 9 ? '0' : '') + (i + 1); }
  function numberNav(){ navBtns().forEach(function(b, k){ var v = nn(k); if(b.getAttribute('data-q-n') !== v) b.setAttribute('data-q-n', v); }); }
  function number(el){
    numberNav();
    var i = -1; navBtns().forEach(function(b, k){ if(b.classList.contains('on')) i = k; });
    var heads = d.querySelectorAll('.cu-hero:not(.cu-home-head)');
    // n'écrire que si la valeur change : chaque écriture relance les observateurs (boucle à 60 images/s sinon)
    function put(h){ if(i >= 0){ if(h.getAttribute('data-q-n') !== nn(i)) h.setAttribute('data-q-n', nn(i)); } else if(h.hasAttribute('data-q-n')) h.removeAttribute('data-q-n'); }
    put(el); [].forEach.call(heads, put);
  }
  // entrée de page en cascade : chaque grand bloc monte à son tour, les chiffres défilent
  function enter(){
    if(!on() || rm()) return;
    var secs = [].filter.call(d.querySelectorAll('#app > section:not([hidden]), #app > div > section:not([hidden]), #app > .cu-page:not([hidden])'), function(x){ return x.offsetHeight > 40; });
    var blocks = [];
    secs.forEach(function(sec){
      var kids = [].filter.call(sec.children, function(c){ return c.offsetHeight > 4; });
      if(kids.length === 1 && kids[0].children.length > 1) kids = [].filter.call(kids[0].children, function(c){ return c.offsetHeight > 4; });
      blocks = blocks.concat(kids);
    });
    blocks.slice(0, 14).forEach(function(b, i){
      b.classList.remove('q-rise'); void b.offsetWidth;
      b.style.setProperty('--qi', i); b.classList.add('q-rise');
      clearTimeout(b.__qr); b.__qr = setTimeout(function(){ b.classList.remove('q-rise'); }, 2400 + i * 90);
    });
    secs.forEach(function(sec){ [].forEach.call(sec.querySelectorAll('.mk-stat-v, .cu-strip dt, .q-count'), count); });
  }
  function count(el){
    var raw = (el.textContent || '').trim(), m = raw.match(/^([^0-9]*)([0-9][0-9 \u202f.,]*)(.*)$/);
    if(!m) return; var n = parseFloat(m[2].replace(/[\s\u202f]/g, '').replace(',', '.')); if(!(n > 0) || n > 1e9) return;
    var dec = /[.,]\d/.test(m[2]) ? 1 : 0, t0 = performance.now(), D = 1100;
    clearInterval(el.__qc);
    el.__qc = setInterval(function(){
      var p = Math.min(1, (performance.now() - t0) / D), e = 1 - Math.pow(1 - p, 3), v = n * e;
      el.textContent = m[1] + (dec ? v.toFixed(1) : Math.round(v).toLocaleString('fr-FR')) + m[3];
      if(p >= 1){ clearInterval(el.__qc); el.textContent = raw; }
    }, 30);
  }
  function scan(){
    if(rm() || !on() || isTerm() || d.querySelector('.q-scan')) return;   // Terminal : pas de balayage, c'est un halo sur la grille (frameTerm)
    var s = d.createElement('div'); s.className = 'q-scan'; s.setAttribute('aria-hidden', 'true');
    d.body.appendChild(s); setTimeout(function(){ if(s.parentNode) s.remove(); }, 1000);
  }
  function watchTitle(){
    var el = d.getElementById('cuSecTitle'); if(!el || el.__qw) return; el.__qw = 1;
    new MutationObserver(function(){ onTitle(el); }).observe(el, { childList:true, characterData:true, subtree:true });
    onTitle(el);
  }

  /* ---------- réticule de verrouillage ---------- */
  var LOCK = '.ds-tile, .cu-dk-t, .ds-card, .ds-fn-rc, .ds-fn-choice, .ds-fn-mc, .cu-arc-gc, .cu-jship, .cu-chs-card, .ol-row, .cu-me-c, .q-lockable';
  var lk = null, tgt = null, lraf = 0;
  function lockEl(){ if(!lk){ lk = d.createElement('div'); lk.className = 'q-lock'; lk.setAttribute('aria-hidden', 'true'); d.body.appendChild(lk); } return lk; }
  function place(el, pad, instant){
    var r = el.getBoundingClientRect(), L = lockEl();
    if(instant) L.style.transition = 'none';
    L.style.transform = 'translate(' + (r.left - pad) + 'px,' + (r.top - pad) + 'px)';
    L.style.width = (r.width + pad * 2) + 'px'; L.style.height = (r.height + pad * 2) + 'px';
    if(instant){ void L.offsetWidth; L.style.transition = ''; }
  }
  function follow(){ lraf = 0; if(!tgt) return; if(!tgt.isConnected){ release(); return; } place(tgt, 6); lraf = requestAnimationFrame(follow); }
  function acquire(el){
    if(el === tgt) return;
    var r = el.getBoundingClientRect();
    if(r.height > w.innerHeight * .7 || r.width > 900){ release(); return; }   // pas sur les grands blocs
    var L = lockEl(), was = !!tgt; tgt = el;
    L.classList.toggle('is-danger', !!el.closest('.is-pirate, .tone-danger, .is-danger'));
    if(!was && !rm()){ place(el, 34, true); L.style.opacity = '0'; void L.offsetWidth; L.style.opacity = ''; }
    L.classList.add('on'); place(el, 6);
    if(!lraf) lraf = requestAnimationFrame(follow);
  }
  function release(){ tgt = null; if(lk) lk.classList.remove('on'); if(lraf){ cancelAnimationFrame(lraf); lraf = 0; } }

  /* ---------- carte inclinée ---------- */
  var TILT = '.q-tiltable';
  var tl = null;
  function tilt(el, e){
    var r = el.getBoundingClientRect(); if(r.width > 560) return;
    var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.classList.add('q-tilt', 'q-live');
    el.style.setProperty('--q-ry', ((x - .5) * 9).toFixed(2) + 'deg');
    el.style.setProperty('--q-rx', ((.5 - y) * 7).toFixed(2) + 'deg');
    el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    tl = el;
  }
  function untilt(el){ if(!el) return; el.classList.remove('q-live'); el.style.setProperty('--q-rx', '0deg'); el.style.setProperty('--q-ry', '0deg'); if(tl === el) tl = null; }

  /* ---------- bouton principal magnétique ---------- */
  var MAG = '.q-magnet';
  var mg = null;
  function magnet(el, e){
    var r = el.getBoundingClientRect(); if(r.width > 420) return;
    var dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    el.style.translate = (dx * .14).toFixed(1) + 'px ' + (dy * .22).toFixed(1) + 'px'; mg = el;
  }
  function unmagnet(){ if(mg){ mg.style.translate = ''; mg = null; } }

  function onMove(e){
    if(e.pointerType && e.pointerType !== 'mouse') return;
    if(!on() || rm()) return;
    var t = e.target && e.target.closest ? e.target : null; if(!t) return;
    var L = t.closest(LOCK); if(L) acquire(L); else if(tgt) release();
    var T = t.closest(TILT); if(T) tilt(T, e); else if(tl) untilt(tl);
    if(tl && T !== tl) untilt(tl);
    var M = t.closest(MAG); if(M) magnet(M, e); else if(mg) unmagnet();
  }

  /* ---------- rail des onglets ---------- */
  var rq = 0;
  function rails(){
    rq = 0; if(!on()) return;
    [].forEach.call(d.querySelectorAll('.tabs:not([hidden]), .tabs-client:not([hidden])'), function(bar){
      var a = bar.querySelector('.tab-btn.active, .admin-view-btn.active'), r = bar.querySelector(':scope > .q-rail');
      if(!a || !a.offsetParent){ if(r) r.style.width = '0'; return; }
      if(!r){ r = d.createElement('i'); r.className = 'q-rail'; r.setAttribute('aria-hidden', 'true'); bar.appendChild(r); bar.classList.add('q-has-rail'); }
      r.style.width = a.offsetWidth + 'px'; r.style.transform = 'translateX(' + a.offsetLeft + 'px)';
    });
  }
  function railsSoon(){ if(!rq) rq = requestAnimationFrame(rails); }

  /* ---------- maintenir pour confirmer (cuConfirm dangereux) ---------- */
  var HOLD = { fr:'Maintiens pour confirmer · Entrée au clavier', en:'Hold to confirm · Enter on keyboard' };
  function lang(){ try{ if(w.CU && w.CU.lang) return w.CU.lang(); }catch(e){} return (root.lang || 'fr').slice(0, 2); }
  function holdify(dlg){
    var b = dlg.querySelector('.cu-dlg.is-danger [data-dlg="1"], [data-dlg="1"].is-danger');
    if(!b || b.__qh || !on()) return; b.__qh = 1;
    b.classList.add('q-hold');
    var hint = d.createElement('small'); hint.className = 'q-hold-hint'; hint.textContent = HOLD[lang() === 'en' ? 'en' : 'fr'];
    var ft = b.closest('footer'); if(ft && ft.parentNode) ft.parentNode.insertBefore(hint, ft.nextSibling);
    var p = 0, held = false, iv = 0, armed = false;
    function draw(){ b.style.setProperty('--q-p', p.toFixed(3)); }
    b.addEventListener('pointerdown', function(e){
      if(e.button) return; held = true; clearInterval(iv);
      iv = setInterval(function(){
        p = Math.max(0, Math.min(1, p + (held ? .028 : -.06))); draw();
        if(p >= 1){ clearInterval(iv); armed = true; b.click(); }
        else if(p <= 0 && !held) clearInterval(iv);
      }, 16);
    });
    function up(){ held = false; }
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    // un clic de souris ne suffit pas : seul le maintien (ou le clavier, detail === 0) valide
    b.addEventListener('click', function(e){
      if(armed){ armed = false; return; }
      if(e.detail === 0) return;
      e.stopImmediatePropagation(); e.preventDefault();
    }, true);
  }

  /* ---------- logo 2027 dans le menu (fichier SVG en ligne : il suit la couleur du joueur) ---------- */
  var logoP = null;
  function logo(){
    var box = d.querySelector('#cuNav .cu-rail-brand .cu-logo'); if(!box || box.querySelector('.q-lg27')) return;
    if(!logoP) logoP = fetch('/cu-logo-2027-live.svg?v=1').then(function(r){ return r.ok ? r.text() : ''; }).catch(function(){ return ''; });
    logoP.then(function(svg){
      if(!svg || box.querySelector('.q-lg27')) return;
      box.insertAdjacentHTML('beforeend', svg); box.classList.add('q-l27');
    });
  }

  /* ---------- barre de commande (Ctrl K) : aller quelque part, créer, chercher ---------- */
  var PT = {
    fr:{ ph:'Où vas-tu ? Un écran, une action, un objet…', btn:'Où vas-tu ? Un objet, une action…', go:'Aller', make:'Créer', find:'Chercher', srch:'Chercher « {q} » dans le Market', msg:'Ouvrir la messagerie', me:'Mon profil et réglages', none:'Rien ici. Entrée pour chercher dans le Market.', ft:['↑↓ choisir', 'Entrée ouvrir', 'Échap fermer'] },
    en:{ ph:'Where to? A screen, an action, an item…', btn:'Where to? An item, an action…', go:'Go to', make:'Create', find:'Search', srch:'Search the Market for “{q}”', msg:'Open messages', me:'My profile and settings', none:'Nothing here. Enter to search the Market.', ft:['↑↓ select', 'Enter open', 'Esc close'] }
  };
  function pt(){ return PT[lang() === 'en' ? 'en' : 'fr']; }
  var IC = {
    go:'<path d="M5 12h12M13 7l5 5-5 5"/>', make:'<path d="M12 5v14M5 12h14"/>', find:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>',
    msg:'<path d="M4 5h16v11H9l-5 4v-4H4z"/>', me:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-4 3.6-6 7-6s6.2 2 7 6"/>'
  };
  var pal = null, palSel = 0, palItems = [], palBack = null;
  function cmdBtn(){
    var bar = d.querySelector('body.cu-shell .app-topbar'); if(!bar || d.getElementById('qCmd')) return;
    var b = d.createElement('button'); b.type = 'button'; b.id = 'qCmd'; b.className = 'q-cmd';
    b.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 11L15 15" stroke="currentColor" stroke-width="2"/></svg><span></span><kbd>Ctrl K</kbd>';
    b.addEventListener('click', openPal);
    bar.insertBefore(b, bar.querySelector('.topbar-actions') || null);
    cmdLabel();
  }
  function cmdLabel(){ var b = d.getElementById('qCmd'); if(!b) return; var s = b.querySelector('span'), v = pt().btn; if(s && s.textContent !== v) s.textContent = v; if(b.getAttribute('aria-label') !== v) b.setAttribute('aria-label', v); }
  function norm(x){ return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function palAll(){
    var t = pt(), out = [];
    navBtns().concat([].slice.call(d.querySelectorAll('#cuNav .cu-nav-btn[data-k="faq"]:not([hidden]), #cuNav .cu-nav-btn[data-k="ingame"]:not([hidden])'))).forEach(function(b){
      var k = b.getAttribute('data-k'), l = (b.querySelector('.cu-nav-l') || b).textContent.trim();
      out.push({ g:t.go, ic:IC.go, l:l, n:b.getAttribute('data-q-n') || '', run:function(){ b.click(); } });
    });
    if(w.CU && w.CU.createKeys && !(w.CU.isGuest && w.CU.isGuest())){
      w.CU.createKeys().forEach(function(k){ var l = w.CU.createLabel(k); if(!l) return; out.push({ g:t.make, ic:IC.make, l:l[0], s:l[1], run:function(){ w.CU.create(k); } }); });
    }
    if(d.getElementById('messagesBtn') && !(w.CU && w.CU.isGuest && w.CU.isGuest())) out.push({ g:t.go, ic:IC.msg, l:t.msg, run:function(){ try{ w.onMessagesBtnClick(); }catch(e){} } });
    if(typeof w.toggleSettings === 'function' && !(w.CU && w.CU.isGuest && w.CU.isGuest())) out.push({ g:t.go, ic:IC.me, l:t.me, run:function(){ try{ w.toggleSettings(); }catch(e){} } });
    return out;
  }
  function searchMarket(q){
    try{
      if(w.CU) w.CU.go('market');
      setTimeout(function(){
        try{ if(typeof w.setClientTab === 'function') w.setClientTab('marketplace'); }catch(e){}
        var i = d.getElementById('marketplaceSearchInput'); if(!i) return;
        i.value = q; try{ w.onMarketplaceSearchInput(); }catch(e){}
        i.scrollIntoView({ block:'center', behavior:rm() ? 'auto' : 'smooth' });
      }, 120);
    }catch(e){}
  }
  function palRender(){
    if(!pal) return;
    var t = pt(), q = norm(pal.querySelector('input').value).trim(), raw = pal.querySelector('input').value.trim();
    var all = palAll();
    palItems = q ? all.filter(function(it){ return norm(it.l + ' ' + (it.s || '')).indexOf(q) !== -1; }) : all;
    if(raw) palItems.push({ g:t.find, ic:IC.find, l:t.srch.replace('{q}', raw), run:function(){ searchMarket(raw); } });
    palSel = Math.min(palSel, Math.max(0, palItems.length - 1));
    var html = '', g = '';
    palItems.forEach(function(it, i){
      if(it.g !== g){ g = it.g; html += '<div class="q-pal-h">' + esc(g) + '</div>'; }
      html += '<button type="button" class="q-pal-it' + (i === palSel ? ' on' : '') + '" role="option" aria-selected="' + (i === palSel) + '" data-i="' + i + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + it.ic + '</svg><b>' + esc(it.l) + (it.s ? '<em>' + esc(it.s) + '</em>' : '') + '</b><small>' + esc(it.n || '') + '</small></button>';
    });
    if(!palItems.length) html = '<div class="q-pal-none">' + esc(t.none) + '</div>';
    var list = pal.querySelector('.q-pal-list'); list.innerHTML = html;
    var on = list.querySelector('.q-pal-it.on'); if(on) on.scrollIntoView({ block:'nearest' });
  }
  function esc(x){ return String(x == null ? '' : x).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function palRun(i){ var it = palItems[i]; closePal(); if(it) setTimeout(function(){ try{ it.run(); }catch(e){ console.error(e); } }, 30); }
  function openPal(){
    if(!on()) return;
    if(!pal){
      pal = d.createElement('div'); pal.className = 'q-pal'; pal.hidden = true; pal.setAttribute('role', 'dialog'); pal.setAttribute('aria-modal', 'true');
      pal.innerHTML = '<div class="q-pal-box"><label class="q-pal-in"><svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M11 11L15 15" stroke="currentColor" stroke-width="2"/></svg><input type="text" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="true"><kbd>Échap</kbd></label><div class="q-pal-list" role="listbox"></div><div class="q-pal-ft"></div></div>';
      d.body.appendChild(pal);
      pal.addEventListener('mousedown', function(e){ if(e.target === pal) closePal(); });
      pal.addEventListener('click', function(e){ var b = e.target.closest('.q-pal-it'); if(b) palRun(+b.getAttribute('data-i')); });
      pal.addEventListener('mousemove', function(e){ var b = e.target.closest('.q-pal-it'); if(!b) return; var i = +b.getAttribute('data-i'); if(i !== palSel){ palSel = i; [].forEach.call(pal.querySelectorAll('.q-pal-it'), function(x){ var o = +x.getAttribute('data-i') === i; x.classList.toggle('on', o); x.setAttribute('aria-selected', o); }); } });
      var inp = pal.querySelector('input');
      inp.addEventListener('input', function(){ palSel = 0; palRender(); });
      inp.addEventListener('keydown', function(e){
        if(e.key === 'ArrowDown'){ e.preventDefault(); palSel = Math.min(palItems.length - 1, palSel + 1); palRender(); }
        else if(e.key === 'ArrowUp'){ e.preventDefault(); palSel = Math.max(0, palSel - 1); palRender(); }
        else if(e.key === 'Enter'){ e.preventDefault(); palRun(palSel); }
        else if(e.key === 'Escape'){ e.preventDefault(); closePal(); }
      });
    }
    var t = pt(), inp2 = pal.querySelector('input');
    inp2.placeholder = t.ph; inp2.setAttribute('aria-label', t.ph); inp2.value = '';
    pal.querySelector('kbd').textContent = lang() === 'en' ? 'Esc' : 'Échap';
    pal.querySelector('.q-pal-ft').innerHTML = t.ft.map(function(x){ return '<span>' + esc(x) + '</span>'; }).join('');
    palSel = 0; palBack = d.activeElement; pal.hidden = false; palRender();
    try{ inp2.focus(); }catch(e){}
    setTimeout(function(){ if(d.activeElement !== inp2) inp2.focus(); }, 20);
  }
  function closePal(){ if(!pal || pal.hidden) return; pal.hidden = true; try{ if(palBack && palBack.focus) palBack.focus(); }catch(e){} }
  d.addEventListener('keydown', function(e){
    if((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 'k' || e.key === 'K') && on() && d.body.classList.contains('cu-shell') && !root.classList.contains('cu-ovengine')){
      e.preventDefault(); if(pal && !pal.hidden) closePal(); else openPal();
    }
  });

  /* ---------- démarrage ---------- */
  var booted = false, navQ = 0;
  function start(){
    if(!d.body) return;
    sky(); if(cv){ colors(); size(); kick(); }
    watchTitle(); railsSoon(); logo(); cmdBtn(); numberNav();
  }
  function stop(){ release(); unmagnet(); if(tl) untilt(tl); }
  function boot(){
    if(booted) return; booted = true;
    d.addEventListener('pointermove', onMove, { passive:true });
    d.addEventListener('pointerleave', function(){ release(); }, true);
    w.addEventListener('scroll', function(){ if(tgt) place(tgt, 6); }, { passive:true, capture:true });
    w.addEventListener('resize', railsSoon);
    // onglets (classe .active), fenêtres cuConfirm, titre qui apparaît après coup
    new MutationObserver(function(list){
      if(!on()) return;
      for(var i = 0; i < list.length; i++){
        var m = list[i];
        if(m.type === 'attributes'){ if(m.target.classList && m.target.classList.contains('tab-btn')) railsSoon(); if(m.attributeName === 'hidden') railsSoon(); continue; }
        for(var j = 0; j < m.addedNodes.length; j++){
          var n = m.addedNodes[j]; if(n.nodeType !== 1) continue;
          if(n.classList.contains('cu-dlg')) holdify(n);
          if(n.querySelector && n.querySelector('.tab-btn')) railsSoon();
        }
      }
      if(!d.getElementById('cuSecTitle') || !d.getElementById('cuSecTitle').__qw) watchTitle();
      if(!navQ){ navQ = requestAnimationFrame(function(){ navQ = 0; numberNav(); logo(); cmdBtn(); cmdLabel(); var st = d.getElementById('cuSecTitle'); if(st) number(st); }); }
    }).observe(d.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class', 'hidden'] });
    if(on()) start();
  }

  // DA mémorisée (déjà posée par le petit script du <head> pour éviter un flash) ; Quantum par défaut
  try{ if(!root.getAttribute('data-da')) root.setAttribute('data-da', localStorage.getItem(KEY) || DEF); }catch(e){ root.setAttribute('data-da', DEF); }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();

  // un halo sur la grille du style Terminal, à un point de l'écran (visite guidée : il part de l'élément montré)
  function ripple(x, y, big){ if(!isTerm() || rm() || !on()) return; term.rip.push({ x:TO + Math.round((x - TO) / TG) * TG, y:TO + Math.round((y - TO) / TG) * TG, t:performance.now(), big:big ? 1 : 0 }); if(term.rip.length > 6) term.rip.shift(); }
  w.CUQ = { da:da, set:set, skin:skin, skins:SKINS, pal:palSet, pals:PALS, warp:warp, decrypt:decrypt, rails:rails, enter:enter, palette:openPal, ripple:ripple };
})();
