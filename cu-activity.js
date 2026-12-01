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
      w:{ missions:'missions réussies', deliveries:'livraisons terminées', members:'nouveaux pilotes', events:'events à venir' },
      f:{ job_new:'{n} a publié « {t} »', job_done:'« {t} » est terminé', delivery:'Une livraison vient d\'être remise', member:'{n} a rejoint Couriers United' },
      quiet:'La semaine démarre : sois le premier à lancer quelque chose.', ago:{ now:'à l\'instant', m:'il y a {n} min', h:'il y a {n} h', d:'il y a {n} j' } },
    en:{ k:'Activity', t:'This week in the \'verse', s:'What the community did over the last 7 days.', live:'live',
      w:{ missions:'missions completed', deliveries:'deliveries done', members:'new pilots', events:'upcoming events' },
      f:{ job_new:'{n} posted “{t}”', job_done:'“{t}” is complete', delivery:'A delivery was just handed over', member:'{n} joined Couriers United' },
      quiet:'The week is just starting: be the first to launch something.', ago:{ now:'just now', m:'{n} min ago', h:'{n} h ago', d:'{n} d ago' } }
  };
  function ago(iso){ var t = TX[L()].ago, s = (Date.now() - new Date(iso).getTime()) / 1000; if(s < 90) return t.now; if(s < 3600) return t.m.replace('{n}', Math.round(s / 60)); if(s < 86400) return t.h.replace('{n}', Math.round(s / 3600)); return t.d.replace('{n}', Math.round(s / 86400)); }
  var IC = {
    job_new:'<path d="M12 5v14M5 12h14"/>', job_done:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    delivery:'<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/>',
    member:'<circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c1-4 4-5.5 7-5.5s6 1.5 7 5.5"/>'
  };
  function html(){
    var t = TX[L()], w = (data && data.week) || {}, feed = ((data && data.feed) || []).slice(0, 7);
    var cells = ['missions','deliveries','members','events'].map(function(k, i){ return '<div style="--i:' + i + '"><b>' + fmt(w[k]) + '</b><span>' + esc(t.w[k]) + '</span></div>'; }).join('');
    var list = feed.length ? '<ol class="cu-act-feed">' + feed.map(function(x, i){
      var line = (t.f[x.k] || '').replace('{n}', x.n || '?').replace('{t}', x.t || '');
      return '<li style="--i:' + i + '" class="k-' + x.k + '"><span class="ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (IC[x.k] || '') + '</svg></span><span class="tx">' + esc(line) + '</span><time>' + esc(ago(x.at)) + '</time></li>'; }).join('') + '</ol>'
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
