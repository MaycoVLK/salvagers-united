/* =====================================================================
   COURIERS UNITED · « Où vendre ? » : données et route en cours (partagé site + overlay)
   L'interface est le parcours « Commerce » (cu-trade.js, CUTrade) ; ce fichier garde :
     CUSell.loadList() / loadPlaces() / loadPlan(idRessource, idLieu, volée) → données UEX via /api/uex (cache serveur + mémoire)
     CUSell.active() → route en cours (ou null) · CUSell.setActive(info | null) · CUSell.clear() · évènement window « cu-sell-route »
     CUSell.now(lang, avecTerminer) → bandeau « Route en cours » (.cu-sell-now) · CUSell.range(valeur, lang) → fourchette publique
     CUSell.hot() / setHot(vrai|faux) → « Marchandises volées » (mode pirate du site et de l'overlay, html.cu-pirate)
     CUSell.pirateJob(job) → active le mode pirate si le joueur vient de rejoindre un job / event pirate
   ===================================================================== */
(function(){
  'use strict';
  var TX = {
    fr:{ now:'Route en cours', done:'Terminer', min:'min', hot:'Marchandises volées', hotOff:'Désactiver' },
    en:{ now:'Current route', done:'Done', min:'min', hot:'Stolen goods', hotOff:'Turn off' }
  };
  var ROUTE_KEY = 'cu-sell-route', ROUTE_TTL = 4 * 3600e3;
  var list = null, listP = null, places = null, placesP = null, plans = {};
  function num(n){ try{ return Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' '); }catch(e){ return String(Math.round(n)); } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function ls(k, v){ try{ if(v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){ return null; } }
  function getJSON(u){ return fetch(u).then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); return j; }); }
  function loadList(){ if(list) return Promise.resolve(list); return listP || (listP = getJSON('/api/uex?q=commodities').then(function(j){ return (list = j.data); }).catch(function(e){ listP = null; throw e; })); }
  function loadPlaces(){ if(places) return Promise.resolve(places); return placesP || (placesP = getJSON('/api/uex?q=places').then(function(j){ return (places = j.data); }).catch(function(e){ placesP = null; throw e; })); }
  function loadPlan(id, from, hot){
    var k = id + ':' + from + (hot ? ':hot' : ''), c = plans[k];
    if(c && Date.now() - c.at < 240000) return Promise.resolve(c.j);
    return getJSON('/api/uex?q=plan&id=' + id + '&from=' + from + (hot ? '&hot=1' : '')).then(function(j){ plans[k] = { at:Date.now(), j:j }; return j; });
  }

  // route choisie : partagée par tous les écrans (site, overlay, overlay réduit)
  function active(){ var r = ls(ROUTE_KEY); if(r && r.at && Date.now() - r.at < ROUTE_TTL) return r; if(r) ls(ROUTE_KEY, null); return null; }
  function setActive(r){ ls(ROUTE_KEY, r); try{ window.dispatchEvent(new CustomEvent('cu-sell-route', { detail:r })); }catch(e){} }
  window.addEventListener('storage', function(e){ if(e.key === ROUTE_KEY) try{ window.dispatchEvent(new CustomEvent('cu-sell-route', { detail:active() })); }catch(err){} });

  /* bandeau « route en cours » : même élément dans l'outil, sur le dashboard et dans l'overlay réduit
     withDone : bouton « Terminer » (data-sell="done", géré par l'outil ou par CUSell.bindDone) */
  function nowHtml(r, t, withDone){
    return '<span class="cu-sell-now-k"><i class="ds-live"></i>' + esc(t.now) + '</span>' +
      '<b class="cu-sell-now-to" title="' + esc(r.terminal) + '">→ ' + (r.via ? esc(r.via) + ' → ' : '') + esc(r.place) + '</b>' +
      '<span class="cu-sell-now-s">' + esc((r.crates && r.crates.length ? r.crates.map(function(x){ return x.n + ' × ' + x.s; }).join(' + ') : r.qty) + ' SCU ' + r.code) + ' · ≈ ' + r.min + ' ' + esc(t.min) + '</span>' +
      '<span class="cu-sell-now-g">+' + num(r.total) + ' <small>aUEC</small></span>' +
      (withDone ? '<button type="button" class="mk-link" data-sell="done">' + esc(t.done) + '</button>' : '');
  }
  function now(lang, withDone){ var r = active(); return r ? nowHtml(r, TX[lang === 'en' ? 'en' : 'fr'], withDone) : ''; }

  // fourchette de valeur pour une annonce publique (on n'affiche pas le montant exact d'une cargaison)
  function range(v, lang){
    var M = 1e6, en = lang === 'en';
    if(v < M) return en ? 'under 1M aUEC' : 'moins d\'1 M aUEC';
    var steps = [1, 5, 10, 25, 50, 100];
    for(var i = 0; i < steps.length - 1; i++) if(v < steps[i + 1] * M) return steps[i] + '–' + steps[i + 1] + ' M aUEC';
    return en ? 'over 100M aUEC' : 'plus de 100 M aUEC';
  }

  /* « Marchandises volées » (mode pirate) : un seul réglage pour tout le site et l'overlay (même domaine, même localStorage).
     Activé : « Où vendre » ne propose que les terminaux sans questions, et tout passe en rouge (html.cu-pirate, logo pirate).
     Évènement window « cu-hot » à chaque changement (ici ou dans une autre fenêtre). */
  var HOT_KEY = 'cu-hot', d = document;
  function hot(){ try{ return localStorage.getItem(HOT_KEY) === '1'; }catch(e){ return false; } }
  function L(){ var l = 'fr'; try{ l = (window.CU && window.CU.lang && window.CU.lang()) || localStorage.getItem('su-lang') || 'fr'; }catch(e){} return TX[l === 'en' ? 'en' : 'fr']; }
  function applyHot(fx){
    var on = hot(), h = d.documentElement;
    if(h.classList.contains('cu-pirate') !== on && fx){ h.classList.remove('cu-pirate-fx'); void h.offsetWidth; h.classList.add('cu-pirate-fx'); setTimeout(function(){ h.classList.remove('cu-pirate-fx'); }, 900); }
    h.classList.toggle('cu-pirate', on);
    // nom : COURIERS UNITED → RAVAGERS UNITED (barre latérale du site, en-tête de l'overlay)
    [].forEach.call(d.querySelectorAll('.cu-wm b, #ov .top-t b'), function(b){
      if(b.__cu == null) b.__cu = b.textContent;
      var want = on ? b.__cu.replace(/Couriers/i, function(m){ return m === 'COURIERS' ? 'RAVAGERS' : 'Ravagers'; }) : b.__cu;
      if(b.textContent !== want) b.textContent = want;
    });
    // logo dessiné en SVG (barre du haut sur téléphone) : l'image du symbole change aussi
    var im = d.querySelector('#cuLogoStatic image'); if(im){ var want = on ? '/cu-logo-pirate.webp?v=4' : '/cu-logo.png'; if(im.getAttribute('href') !== want) im.setAttribute('href', want); }
    chip();
  }
  function setHot(v){ try{ if(v) localStorage.setItem(HOT_KEY, '1'); else localStorage.removeItem(HOT_KEY); }catch(e){} applyHot(true); try{ window.dispatchEvent(new CustomEvent('cu-hot', { detail:!!v })); }catch(e){} }
  // site : une petite pastille rappelle le mode pirate partout, avec de quoi l'arrêter (l'overlay a son propre panneau Commerce)
  var chipEl = null;
  function chip(){
    if(/overlay/.test(location.pathname) || !d.body) return;
    var on = hot();
    if(!on){ if(chipEl) chipEl.hidden = true; return; }
    if(!chipEl){ chipEl = d.createElement('button'); chipEl.type = 'button'; chipEl.className = 'cu-pirate-chip'; chipEl.addEventListener('click', function(){ setHot(false); }); }
    if(chipEl.parentNode !== d.body) d.body.appendChild(chipEl);
    var t = L(); chipEl.hidden = false; chipEl.setAttribute('aria-label', t.hot + ' · ' + t.hotOff);
    chipEl.innerHTML = '<i aria-hidden="true">☠</i><b>' + esc(t.hot) + '</b><span>' + esc(t.hotOff) + ' ✕</span>';
  }
  // inscription à un job / event pirate : le site passe en mode pirate (désactivable depuis la pastille ou le menu du joueur)
  function pirateJob(j){ if(j && j.is_pirate && !hot()) setHot(true); }
  window.addEventListener('storage', function(e){ if(e.key === HOT_KEY){ applyHot(true); try{ window.dispatchEvent(new CustomEvent('cu-hot', { detail:hot() })); }catch(err){} } });
  applyHot(false);
  function boot(){ applyHot(false); var sl = window.setLang; if(typeof sl === 'function' && !sl.__hot){ window.setLang = function(){ var r = sl.apply(this, arguments); setTimeout(chip, 0); return r; }; window.setLang.__hot = 1; } }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else setTimeout(boot, 0);

  window.CUSell = { loadList:loadList, loadPlaces:loadPlaces, loadPlan:loadPlan, range:range, active:active, setActive:setActive, clear:function(){ setActive(null); }, now:now,
    hot:hot, setHot:setHot, chip:chip, pirateJob:pirateJob };
})();
