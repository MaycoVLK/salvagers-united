/* =====================================================================
   COURIERS UNITED · Cartes « Carrière » partagées
   Une seule source pour l'affichage des carrières (Vendeur, Coursier, Jobber) :
   même icône de rang, même libellé, même barre de progression partout
   (Mon entreprise, dashboard, overlay en jeu).
   Autonome : fonctionne sur le site comme dans l'overlay (pas de dépendance au site).
   Utilisation : CUCareer.html({ seller:{ on, n, earned }, courier:{…}, jobber:{…} }, { own, lang, fmt })
   ===================================================================== */
(function(){
  'use strict';
  var SHAPE = {
    seller:'<path d="M16 2.5 26 8.2v11.6L16 25.5 6 19.8V8.2Z"/>',
    courier:'<path d="M16 2 27.5 14 16 26 4.5 14Z"/>',
    jobber:'<circle cx="16" cy="14" r="11"/>'
  };
  var SYM = {
    seller:'<path d="M12 11.5h8l-1 7h-6z"/><path d="M13.5 11.5a2.5 2.5 0 0 1 5 0"/>',
    courier:'<path d="M16 8.5 20.5 18 16 15.6 11.5 18Z"/>',
    jobber:'<circle cx="16" cy="14" r="4.2"/><path d="M16 6.5v3M16 18.5v3M8.5 14h3M20.5 14h3"/>'
  };
  function svg(kind, tier){
    if(window.CURanks && window.CURanks.svg) return window.CURanks.svg(kind, tier);   // site : même source que le reste
    var bars = '', ys = [28, 30.5, 33];
    for(var k = 0; k < Math.min(tier, 3); k++) bars += '<path d="M10.5 ' + ys[k] + 'l5.5 2 5.5-2"/>';
    var wings = tier >= 4 ? '<path d="M5 10 1 8.5M5 14H.5M5 18l-4 1.5M27 10l4-1.5M27 14h4.5M27 18l4 1.5"/>' : '';
    return '<svg class="cu-rk" viewBox="-1 0 34 36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">' +
      '<g class="cu-rk-s">' + SHAPE[kind] + '</g>' + (tier >= 3 ? '<g opacity=".45" transform="translate(16 14) scale(.72) translate(-16 -14)">' + SHAPE[kind] + '</g>' : '') +
      '<g class="cu-rk-y">' + SYM[kind] + '</g>' + bars + wings + '</svg>';
  }
  var RANKS = {
    jobber:['freelancer','mercenary','veteran','legend'], courier:['rookie','junior','senior','master'], seller:['novice','trader','merchant','tycoon']
  };
  var LBL = {
    fr:{ novice:'Novice', trader:'Trader', merchant:'Marchand', tycoon:'Magnat', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', freelancer:'Freelance', mercenary:'Mercenaire', veteran:'Vétéran', legend:'Légende' },
    en:{ novice:'Novice', trader:'Trader', merchant:'Merchant', tycoon:'Tycoon', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', freelancer:'Freelancer', mercenary:'Mercenary', veteran:'Veteran', legend:'Legend' }
  };
  function of(kind, n){
    if(window.CURanks && window.CURanks.of) return window.CURanks.of(kind, n);
    n = n || 0; var m = [0, 5, 15, 25], i = n >= 25 ? 3 : n >= 15 ? 2 : n >= 5 ? 1 : 0, keys = RANKS[kind];
    return { key:keys[i], tier:i + 1, next:i < 3 ? keys[i + 1] : null, nextAt:i < 3 ? m[i + 1] : null, from:m[i],
      pct:i < 3 ? Math.max(0, Math.min(100, Math.round((n - m[i]) / (m[i + 1] - m[i]) * 100))) : 100 };
  }
  function label(k, lang){
    if(window.CURanks && window.CURanks.label) return window.CURanks.label(k);
    return (LBL[lang === 'en' ? 'en' : 'fr'] || LBL.fr)[k] || k;
  }
  var TXT = {
    fr:{ seller:'Vendeur', courier:'Coursier', jobber:'Jobber', unit:{ seller:'ventes', courier:'livraisons', jobber:'missions' }, unit1:{ seller:'vente', courier:'livraison', jobber:'mission' },
      earned:'aUEC gagnés', next:'encore {n} pour {r}', max:'Rang maximum',
      off:{ seller:'Pas encore de shop', courier:'Pas encore coursier', jobber:'Aucune mission' }, cta:{ seller:'Ouvrir mon shop', courier:'Devenir coursier', jobber:'Voir les jobs' } },
    en:{ seller:'Seller', courier:'Courier', jobber:'Jobber', unit:{ seller:'sales', courier:'deliveries', jobber:'missions' }, unit1:{ seller:'sale', courier:'delivery', jobber:'mission' },
      earned:'aUEC earned', next:'{n} more for {r}', max:'Top rank',
      off:{ seller:'No shop yet', courier:'Not a courier yet', jobber:'No mission yet' }, cta:{ seller:'Open my shop', courier:'Become a courier', jobber:'See jobs' } }
  };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function fmt0(n){ return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  // data : { seller:{ on, n, earned, newRank }, courier:{…}, jobber:{…} } ; opts : { own, lang, fmt, order, cta:'data-ph' }
  function html(data, opts){
    opts = opts || {};
    var lang = opts.lang === 'en' ? 'en' : 'fr', t = TXT[lang], fmt = opts.fmt || fmt0, own = !!opts.own, ctaAttr = opts.cta || 'data-ph';
    return (opts.order || ['seller','courier','jobber']).map(function(k){
      var c = data[k] || {}; if(!c.on && !own) return '';
      var n = c.n || 0, R = of(k, n);
      var prog = R.next ? esc(t.next.replace('{n}', Math.max(0, R.nextAt - n)).replace('{r}', label(R.next, lang))) : esc(t.max);
      return '<div class="cu-car c-' + k + (c.on ? '' : ' is-off') + (c.up ? ' is-up' : '') + '">' +
        '<span class="cu-car-ic">' + svg(k, c.on ? R.tier : 1) + '</span>' +
        '<div class="cu-car-b"><div class="cu-car-k">' + esc(t[k]) + '</div>' +
          (c.on ? '<div class="cu-car-r">' + esc(label(R.key, lang)) + '</div>' +
            '<div class="cu-car-n"><b>' + (typeof c.n === 'number' ? fmt(n) : '—') + '</b> ' + esc(n > 1 || typeof c.n !== 'number' ? t.unit[k] : t.unit1[k]) + (c.earned ? ' · <span>' + fmt(c.earned) + ' ' + esc(t.earned) + '</span>' : '') + '</div>' +
            '<div class="cu-car-bar"><i style="width:' + R.pct + '%"></i></div><div class="cu-car-p">' + prog + '</div>'
          : '<div class="cu-car-r off">' + esc(t.off[k]) + '</div>' + (own ? '<button type="button" class="mk-link" ' + ctaAttr + '="cta" data-v="' + k + '">' + esc(t.cta[k]) + ' ›</button>' : '')) +
        '</div></div>';
    }).join('');
  }
  window.CUCareer = { html:html, svg:svg, of:of, label:label, TXT:TXT };
})();
