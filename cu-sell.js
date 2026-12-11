/* =====================================================================
   COURIERS UNITED · « Où vendre ? » : données et route en cours (partagé site + overlay)
   L'interface est le parcours « Commerce » (cu-trade.js, CUTrade) ; ce fichier garde :
     CUSell.loadList() / loadPlaces() / loadPlan(idRessource, idLieu) → données UEX via /api/uex (cache serveur + mémoire)
     CUSell.active() → route en cours (ou null) · CUSell.setActive(info | null) · CUSell.clear() · évènement window « cu-sell-route »
     CUSell.now(lang, avecTerminer) → bandeau « Route en cours » (.cu-sell-now) · CUSell.range(valeur, lang) → fourchette publique
   ===================================================================== */
(function(){
  'use strict';
  var TX = {
    fr:{ now:'Route en cours', done:'Terminer', min:'min' },
    en:{ now:'Current route', done:'Done', min:'min' }
  };
  var ROUTE_KEY = 'cu-sell-route', ROUTE_TTL = 4 * 3600e3;
  var list = null, listP = null, places = null, placesP = null, plans = {};
  function num(n){ try{ return Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' '); }catch(e){ return String(Math.round(n)); } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function ls(k, v){ try{ if(v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){ return null; } }
  function getJSON(u){ return fetch(u).then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); return j; }); }
  function loadList(){ if(list) return Promise.resolve(list); return listP || (listP = getJSON('/api/uex?q=commodities').then(function(j){ return (list = j.data); }).catch(function(e){ listP = null; throw e; })); }
  function loadPlaces(){ if(places) return Promise.resolve(places); return placesP || (placesP = getJSON('/api/uex?q=places').then(function(j){ return (places = j.data); }).catch(function(e){ placesP = null; throw e; })); }
  function loadPlan(id, from){
    var k = id + ':' + from, c = plans[k];
    if(c && Date.now() - c.at < 240000) return Promise.resolve(c.j);
    return getJSON('/api/uex?q=plan&id=' + id + '&from=' + from).then(function(j){ plans[k] = { at:Date.now(), j:j }; return j; });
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

  window.CUSell = { loadList:loadList, loadPlaces:loadPlaces, loadPlan:loadPlan, range:range, active:active, setActive:setActive, clear:function(){ setActive(null); }, now:now };
})();
