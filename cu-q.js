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
  var warpT0 = 0, warpMs = 0, warpF = 0, col = '#ffa43a';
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
  function frame(now, once){
    if(!ctx) return;
    var dt = Math.min(50, now - (last || now)); last = now;
    var wf = 0;
    if(warpT0){ var t = now - warpT0, a = warpMs * .3, b = warpMs * .55; wf = t < a ? t / a : t < b ? 1 : t < warpMs ? 1 - (t - b) / (warpMs - b) : 0; wf *= warpF; if(t >= warpMs) warpT0 = 0; }
    var sp = (.00006 + wf * .0028) * dt;
    ctx.fillStyle = wf > .03 ? 'rgba(7,8,10,.35)' : '#07080a';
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
      ctx.fillStyle = ctx.strokeStyle = s.c ? col : '#ece8e1';
      if(wf > .03){
        var px = cx + s.x * f / (pz * 1.6), py = cy + s.y * f / (pz * 1.6);
        ctx.lineWidth = .5 + near * 1.8; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
      } else { var r = .4 + near * 1.8; ctx.fillRect(x, y, r, r); }
    }
    ctx.globalAlpha = 1;
  }
  function loop(now){
    raf = 0;
    if(!on() || d.hidden || !cv) return;
    frame(now);
    raf = requestAnimationFrame(loop);
  }
  function kick(){ if(!raf && cv && on() && !rm() && !d.hidden) raf = requestAnimationFrame(function(t){ last = t; loop(t); }); }
  function sky(){
    if(noSky() || cv) return;
    cv = d.createElement('canvas'); cv.className = 'q-sky'; cv.setAttribute('aria-hidden', 'true');
    limb = d.createElement('div'); limb.className = 'q-limb'; limb.setAttribute('aria-hidden', 'true');
    d.body.insertBefore(limb, d.body.firstChild); d.body.insertBefore(cv, d.body.firstChild);
    ctx = cv.getContext('2d'); col = accent();
    size();
    w.addEventListener('resize', size);
    d.addEventListener('visibilitychange', kick);
    // la couleur du joueur change : les étoiles d'accent suivent
    new MutationObserver(function(){ col = accent(); if(rm()) frame(performance.now(), true); }).observe(root, { attributes:true, attributeFilter:['data-color', 'class'] });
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
    decrypt(el, t);
    warp(1, first ? 2100 : 1300); scan();
    setTimeout(enter, 30);
  }
  // numéro de quai de la page : sa place dans la navigation (01, 02…)
  function number(el){
    var btns = [].filter.call(d.querySelectorAll('#cuNav .cu-nav-btn'), function(b){ return b.offsetParent || b.getClientRects().length; });
    var i = -1; btns.forEach(function(b, k){ if(b.classList.contains('on')) i = k; });
    if(i >= 0) el.setAttribute('data-q-n', (i < 9 ? '0' : '') + (i + 1)); else el.removeAttribute('data-q-n');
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
    if(rm() || !on() || d.querySelector('.q-scan')) return;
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
  var TILT = '.ds-card, .ds-fn-rc, .ds-fn-mc, .cu-arc-gc, .cu-chs-card, .q-tiltable';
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
  var MAG = '.btn-primary, .cu-btn-primary, .mk-btn:not(.ghost):not(.mute), .ls-go, .tt-btn:not(.ghost)';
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

  /* ---------- démarrage ---------- */
  var booted = false;
  function start(){
    if(!d.body) return;
    sky(); if(cv){ col = accent(); size(); kick(); }
    watchTitle(); railsSoon();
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
    }).observe(d.body, { childList:true, subtree:true, attributes:true, attributeFilter:['class', 'hidden'] });
    if(on()) start();
  }

  // DA mémorisée (déjà posée par le petit script du <head> pour éviter un flash) ; Quantum par défaut
  try{ if(!root.getAttribute('data-da')) root.setAttribute('data-da', localStorage.getItem(KEY) || DEF); }catch(e){ root.setAttribute('data-da', DEF); }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();

  w.CUQ = { da:da, set:set, warp:warp, decrypt:decrypt, rails:rails, enter:enter };
})();
