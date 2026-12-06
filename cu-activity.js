/* =====================================================================
   COURIERS UNITED · « Cette semaine dans le 'verse »
   Montre que la communauté vit, même quand le tableau est vide :
   chiffres des 7 derniers jours + fil des dernières actions publiques.
   Se pose dans les emplacements .cu-act-slot (accueil visiteur, tableau des jobs vide).
   Données : rpc public_activity (sql/2026-12-01-activity.sql), au plus une fois toutes les 5 minutes.
   ===================================================================== */
(function(){
  'use strict';
  var d = document, data = null, at = 0, busy = false, failed = false;
  function L(){ try{ return window.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function esc(s){ return window.CU ? window.CU.esc(s) : String(s == null ? '' : s); }
  function fmt(n){ try{ return fmtNum(n || 0); }catch(e){ return String(n || 0); } }
  var TX = {
    fr:{ k:'Activité', t:'Cette semaine dans le \'verse', s:'Ce que la communauté a fait ces 7 derniers jours.', live:'en direct',
      w:{ done:'jobs terminés', deliveries:'livraisons terminées', members:'nouveaux pilotes', events:'events à venir' },
      f:{ job_new:'{n} a publié « {t} »', job_done:'« {t} » est terminé', delivery:'Une livraison vient d\'être remise', member:'{n} a rejoint Couriers United', news:'Nouvelle fonctionnalité intégrée au site et à l\'overlay : {t}', newsS:'Nouvelle fonctionnalité sur le site : {t}' },
      nw:'Nouveau', quiet:'La semaine démarre : sois le premier à lancer quelque chose.', ago:{ now:'à l\'instant', m:'il y a {n} min', h:'il y a {n} h', d:'il y a {n} j' } },
    en:{ k:'Activity', t:'This week in the \'verse', s:'What the community did over the last 7 days.', live:'live',
      w:{ done:'jobs done', deliveries:'deliveries done', members:'new pilots', events:'upcoming events' },
      f:{ job_new:'{n} posted “{t}”', job_done:'“{t}” is complete', delivery:'A delivery was just handed over', member:'{n} joined Couriers United', news:'New feature added to the site and the overlay: {t}', newsS:'New feature on the site: {t}' },
      nw:'New', quiet:'The week is just starting: be the first to launch something.', ago:{ now:'just now', m:'{n} min ago', h:'{n} h ago', d:'{n} d ago' } }
  };
  function ago(iso){ var t = TX[L()].ago, s = (Date.now() - new Date(iso).getTime()) / 1000; if(s < 90) return t.now; if(s < 3600) return t.m.replace('{n}', Math.round(s / 60)); if(s < 86400) return t.h.replace('{n}', Math.round(s / 3600)); return t.d.replace('{n}', Math.round(s / 86400)); }
  var IC = {
    job_new:'<path d="M12 5v14M5 12h14"/>', job_done:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    delivery:'<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
    member:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>',
    news:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 16l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>'
  };
  function html(){
    // nouveautés de la semaine (cu-news.js) épinglées en tête du fil, puis les dernières actions publiques
    var t = TX[L()], w = (data && data.week) || {}, week = Date.now() - 7 * 864e5;
    var news = (window.CU_NEWS || []).filter(function(x){ return new Date(x.at + 'T00:00:00Z').getTime() >= week; }).slice(0, 2)
      .map(function(x){ return { k:'news', site:!(x.overlay || []).length, t:(x[L()] || x.fr).t }; });
    var feed = news.concat(((data && data.feed) || []).slice(0, 7 - news.length));
    var cells = ['done','deliveries','members','events'].map(function(k, i){ return '<div style="--i:' + i + '"><b>' + fmt(w[k]) + '</b><span>' + esc(t.w[k]) + '</span></div>'; }).join('');
    var list = feed.length ? '<ol class="cu-act-feed">' + feed.map(function(x, i){
      var line = ((x.site && t.f.newsS) || t.f[x.k] || '').replace('{n}', x.n || '?').replace('{t}', x.t || '');
      return '<li style="--i:' + i + '" class="k-' + x.k + '"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[x.k] || '') + '</svg></span><span class="tx">' + esc(line) + '</span><time>' + esc(x.k === 'news' ? t.nw : ago(x.at)) + '</time></li>'; }).join('') + '</ol>'
      : '<p class="cu-act-quiet">' + esc(t.quiet) + '</p>';
    return '<div class="cu-act"><header><div><span class="cu-act-k"><i></i>' + esc(t.k) + ' · ' + esc(t.live) + '</span><h3>' + esc(t.t) + '</h3><p>' + esc(t.s) + '</p></div></header>' +
      '<div class="cu-act-b"><div class="cu-act-w">' + cells + '</div>' + list + '</div></div>';
  }
  async function load(){
    if(busy || typeof sb === 'undefined') return;
    if(window.CU && window.CU.quiet && window.CU.quiet()) return;
    busy = true;
    try{ var r = await sb.rpc('public_activity'); if(r && !r.error && r.data){ data = r.data; failed = false; } else failed = true; }catch(e){ failed = true; }
    busy = false; at = Date.now(); paint(true);
  }
  function paint(force){
    var slots = d.querySelectorAll('.cu-act-slot'); if(!slots.length) return;
    if(!data){ if(Date.now() - at > (failed ? 300000 : 15000)) load(); return; }
    var h = html();
    [].forEach.call(slots, function(s){ if(force || s.getAttribute('data-lang') !== L() || !s.firstChild){ s.innerHTML = h; s.setAttribute('data-lang', L()); } });
    if(Date.now() - at > 300000) load();
  }
  setInterval(function(){ paint(false); }, 1500);
})();
