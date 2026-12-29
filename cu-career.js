/* =====================================================================
   COURIERS UNITED · Cartes « Carrière » partagées
   Une seule source pour l'affichage des carrières (Vendeur, Coursier, Jobber, Explorateur) :
   même icône de rang, même libellé, même barre de progression partout
   (Ma boutique, dashboard, overlay en jeu).
   Autonome : fonctionne sur le site comme dans l'overlay (pas de dépendance au site).
   Utilisation : CUCareer.html({ seller:{ on, n, earned }, courier:{…}, jobber:{…} }, { own, lang, fmt })
   ===================================================================== */
(function(){
  'use strict';
  var SHAPE = {
    seller:'<path d="M16 2.5 26 8.2v11.6L16 25.5 6 19.8V8.2Z"/>',
    courier:'<path d="M16 2 27.5 14 16 26 4.5 14Z"/>',
    jobber:'<circle cx="16" cy="14" r="11"/>',
    explorer:'<path d="M16 1.8 28 10.6 23.4 24.7H8.600L4 10.600Z"/>'
  };
  var SYM = {
    seller:'<path d="M12 11.5h8l-1 7h-6z"/><path d="M13.5 11.5a2.5 2.5 0 0 1 5 0"/>',
    courier:'<path d="M16 8.5 20.5 18 16 15.6 11.5 18Z"/>',
    jobber:'<circle cx="16" cy="14" r="4.2"/><path d="M16 6.5v3M16 18.5v3M8.5 14h3M20.5 14h3"/>',
    explorer:'<path d="M9.800 19.500 14.600 11l3 4.800 1.700-2.300 3 6zM14.600 11V6.500l3.600 1.500-3.600 1.500"/>'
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
    jobber:['freelancer','mercenary','veteran','legend'], explorer:['scout','pathfinder','cartographer','pioneer'], courier:['rookie','junior','senior','master'], seller:['novice','trader','merchant','tycoon']
  };
  var LBL = {
    fr:{ novice:'Novice', trader:'Trader', merchant:'Marchand', tycoon:'Magnat', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', freelancer:'Freelance', mercenary:'Mercenaire', veteran:'Vétéran', legend:'Légende', scout:'Éclaireur', pathfinder:'Pisteur', cartographer:'Cartographe', pioneer:'Pionnier' },
    en:{ novice:'Novice', trader:'Trader', merchant:'Merchant', tycoon:'Tycoon', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', freelancer:'Freelancer', mercenary:'Mercenary', veteran:'Veteran', legend:'Legend', scout:'Scout', pathfinder:'Pathfinder', cartographer:'Cartographer', pioneer:'Pioneer' }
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
    fr:{ seller:'Vendeur', courier:'Coursier', jobber:'Jobber', explorer:'Explorateur', unit:{ seller:'ventes', courier:'livraisons', jobber:'missions', explorer:'lieux notés' }, unit1:{ seller:'vente', courier:'livraison', jobber:'mission', explorer:'lieu noté' },
      earned:'aUEC gagnés', next:'encore {n} pour {r}', max:'Rang maximum',
      off:{ seller:'Pas encore de shop', courier:'Pas encore coursier', jobber:'Aucune mission', explorer:'Aucun lieu noté' }, cta:{ seller:'Ouvrir mon shop', courier:'Devenir coursier', jobber:'Voir les jobs', explorer:'Ouvrir la Map' } },
    en:{ seller:'Seller', courier:'Courier', jobber:'Jobber', explorer:'Explorer', unit:{ seller:'sales', courier:'deliveries', jobber:'missions', explorer:'places saved' }, unit1:{ seller:'sale', courier:'delivery', jobber:'mission', explorer:'place saved' },
      earned:'aUEC earned', next:'{n} more for {r}', max:'Top rank',
      off:{ seller:'No shop yet', courier:'Not a courier yet', jobber:'No mission yet', explorer:'No place saved' }, cta:{ seller:'Open my shop', courier:'Become a courier', jobber:'See jobs', explorer:'Open the Map' } }
  };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function fmt0(n){ return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }

  // data : { seller:{ on, n, earned, newRank }, courier:{…}, jobber:{…} } ; opts : { own, lang, fmt, order, cta:'data-ph' }
  function html(data, opts){
    opts = opts || {};
    var lang = opts.lang === 'en' ? 'en' : 'fr', t = TXT[lang], fmt = opts.fmt || fmt0, own = !!opts.own, ctaAttr = opts.cta || 'data-ph';
    return (opts.order || ['seller','courier','jobber','explorer']).map(function(k){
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

  /* ------------------------------------------------------------------
     CUKit · petits composants partagés site + overlay
     - seats(taken, slots) : les places d'un vaisseau, une case par place (pleine = prise)
     - manifest(ships, …)  : l'équipage d'un event, vaisseau par vaisseau + total
     - cd(iso, lang)       : compte à rebours sur deux lignes (jours / hh:mm:ss) pour les anneaux
     ------------------------------------------------------------------ */
  var KT = { fr:{ aboard:'à bord', more:'+ {n} autre vaisseau', moreP:'+ {n} autres vaisseaux', free:'{n} place(s) libre(s)', full:'Complet', crew:'Équipage', live:'En cours', d:'j' },
             en:{ aboard:'aboard', more:'+ {n} more ship', moreP:'+ {n} more ships', free:'{n} seat(s) open', full:'Full', crew:'Crew', live:'Live now', d:'d' } };
  // même composant que les cartes de jobs (.cu-slots) : un bloc par place, plein = pris, puis « 4/7 »
  function seats(taken, slots, max, noCount){
    slots = Math.max(1, slots || 1); taken = Math.max(0, Math.min(slots, taken || 0)); max = max || 12;
    var shown = Math.min(slots, max), on = Math.min(taken, shown), out = '';
    for(var i = 0; i < shown; i++) out += '<i class="' + (i < on ? 'on' : '') + '" style="--k:' + i + '"></i>';
    return '<span class="cu-slots" title="' + taken + '/' + slots + '" role="img" aria-label="' + taken + '/' + slots + '">' + out + (slots > shown ? '<em>+' + (slots - shown) + '</em>' : '') + (noCount ? '' : '<b>' + taken + '/' + slots + '</b>') + '</span>';
  }
  // opts.max : nombre de vaisseaux affichés ; les totaux (à bord, places libres) comptent TOUS les vaisseaux
  function manifest(ships, total, lang, opts){
    var t = KT[lang === 'en' ? 'en' : 'fr'], max = opts && opts.max > 0 ? opts.max : Infinity;
    var list = Array.isArray(ships) && ships.length ? ships : [{ name:t.crew, slots:(total && total.slots) || 1, taken:(total && total.taken) || 0 }];
    var T = 0, N = 0;
    var rows = list.map(function(sh, i){
      var sl = Math.max(1, sh.slots || 1), tk = Math.min(sl, sh.taken || 0); T += tk; N += sl;
      return i < max ? '<li class="cu-man-r' + (tk >= sl ? ' is-full' : '') + '" style="--i:' + i + '"><b title="' + esc(sh.name) + '">' + esc(sh.name) + '</b>' + seats(tk, sl) + '</li>' : '';
    }).join('');
    var free = Math.max(0, N - T), hidden = Math.max(0, list.length - max);
    return '<div class="cu-man"><ul>' + rows + '</ul>' + (hidden ? '<p class="cu-man-more">' + esc((hidden > 1 ? t.moreP : t.more).replace('{n}', hidden)) + '</p>' : '') +
      '<div class="cu-man-t"><span><b>' + T + '/' + N + '</b> ' + esc(t.aboard) + '</span><span class="' + (free ? 'free' : 'full') + '">' + esc(free ? t.free.replace('{n}', free).replace(/\(s\)/g, free > 1 ? 's' : '') : t.full) + '</span></div></div>';
  }
  function cd(iso, lang){
    var t = KT[lang === 'en' ? 'en' : 'fr'], ms = new Date(iso).getTime() - Date.now();
    if(!(ms > 0)) return '<b class="cd-live">' + esc(t.live) + '</b>';
    var s = Math.floor(ms / 1000), dd = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    function p(x){ return (x < 10 ? '0' : '') + x; }
    return '<small>T-</small>' + (dd ? '<b class="cd-d">' + dd + '<u>' + t.d + '</u></b><span class="cd-hms">' + p(h) + ':' + p(m) + ':' + p(ss) + '</span>' : '<b class="cd-h">' + p(h) + ':' + p(m) + ':' + p(ss) + '</b>');
  }
  /* prochain event du joueur : même règle sur le site et dans l'overlay
     = l'event / l'opération à vaisseaux ouvert(e) le plus proche (démarré il y a moins de 4 h) où il organise ou a une place.
     takes : { job_id: inscription } ; une inscription abandonnée, ou refusée sur un event, ne compte pas. */
  function nextEvent(jobs, takes, uid){
    var from = Date.now() - 4 * 3600000, seen = {};
    function grp(j){ return j.category === 'event' || (Array.isArray(j.ships) && j.ships.length > 0); }
    function mine(j){ var tk = takes && takes[j.id]; return j.poster_id === uid || j.cohost_id === uid || (!!tk && tk.status !== 'abandoned' && !(tk.status === 'rejected' && grp(j))); }
    return (jobs || []).filter(function(j){
      if(!j || seen[j.id]) return false; seen[j.id] = 1;
      return j.starts_at && (j.status === 'open' || j.status === 'full') && new Date(j.starts_at).getTime() >= from && mine(j);
    }).sort(function(a, b){ return new Date(a.starts_at) - new Date(b.starts_at); })[0] || null;
  }
  /* bandeau de chiffres (tableau des jobs, onglet coursier…) : items = [[libellé, valeur, ton], …]
     ton : '' (accent) · 'ok' (vert) · 'pirate' (rouge) ; à poser dans un <dl class="cu-strip nN"> ou via stripHtml */
  function stripItems(items){ return items.map(function(it){ return '<div><dt class="' + esc(it[2] || '') + '">' + it[1] + '</dt><dd>' + esc(it[0]) + '</dd></div>'; }).join(''); }
  function stripHtml(items){ return '<dl class="cu-strip n' + items.length + '">' + stripItems(items) + '</dl>'; }
  /* ÉTIQUETTE (design system) : petit badge bordé, couleur = ton.
     tone : nom de variable CSS ('accent', 'ok', 'warn', 'danger', 'sys-nyx'…) ou couleur directe. Le texte doit être déjà échappé. */
  function tag(label, tone){
    var c = !tone ? '' : /^[a-z-]+$/.test(tone) ? 'var(--' + tone + ')' : tone;
    return '<span class="ds-tag"' + (c ? ' style="--tone:' + c + '"' : '') + '>' + label + '</span>';
  }
  /* CARTE (design system) : annonces, blueprints, objets recherchés… toujours la même structure de lignes
       en-tête (nature + à droite) / visuel (option, avec étiquettes) / corps (titre + lignes) / pied (vendeur + actions)
     o = { el, cls, attrs, kind, kindIcon, side, media, tags, title, body, by, acts }  (HTML déjà échappé sauf title) */
  function card(o){
    var el = o.el || 'article';
    return '<' + el + ' class="ds-card' + (o.cls ? ' ' + o.cls : '') + '"' + (o.attrs || '') + '>' +
      '<div class="ds-card-k"><span class="ds-card-kind">' + (o.kindIcon || '') + '<span>' + (o.kind || '') + '</span></span>' + (o.side || '') + '</div>' +
      (o.media != null ? '<div class="ds-card-media">' + o.media + (o.tags ? '<div class="ds-card-tags">' + o.tags + '</div>' : '') + '</div>' : '') +
      '<div class="ds-card-b"><h3 class="ds-card-t" title="' + esc(o.title) + '">' + esc(o.title) + '</h3>' + (o.body || '') + '</div>' +
      (o.by || o.acts ? '<div class="ds-card-f">' + (o.by || '') + (o.acts ? '<div class="ds-card-acts">' + o.acts + '</div>' : '') + '</div>' : '') +
      '</' + el + '>';
  }
  /* COMBO (design system) : suggestions dans la DA du site, à la place des listes natives du navigateur (<datalist>)
       CUKit.combo(input, { items:function(q){ return [ { v, label, sub, side } | { head } ] }, onPick:function(it, input){}, empty:'Aucun résultat' })
         v = valeur mise dans le champ · label / sub / side = HTML (label et sub échappés ici, side déjà prêt : une étiquette CUKit.tag…)
         { head:'Récents' } = intertitre non sélectionnable · la liste s'ouvre au focus (items('') : récents, suggestions…)
       Déclaratif (champs créés en HTML) : <input data-combo="nom"> + window.CU_COMBOS.nom = { items, onPick, empty }
         branché au premier focus ; un choix remplit le champ et déclenche « input » puis « change » (les handlers existants suivent).
       Clavier : ↑ ↓ pour parcourir, Entrée pour choisir, Échap pour fermer. Styles : cu-ds.css (.ds-combo). */
  var comboN = 0;
  function norm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  /* filtre + classement : commence par > mot qui commence par > contient ; key(x) = texte(s) cherché(s) */
  function comboFilter(list, q, key, max){
    q = norm(q).trim(); if(!q) return (list || []).slice(0, max || 8);
    var out = [];
    (list || []).forEach(function(x){
      var k = norm(key(x)), i = k.indexOf(q); if(i < 0) return;
      out.push({ x:x, s:i === 0 ? 0 : /[\s·(\-']/.test(k.charAt(i - 1)) ? 1 : 2, i:i });
    });
    return out.sort(function(a, b){ return a.s - b.s || a.i - b.i; }).slice(0, max || 8).map(function(o){ return o.x; });
  }
  function hilite(text, q){
    var t = String(text == null ? '' : text); q = norm(q).trim(); if(!q) return esc(t);
    var i = norm(t).indexOf(q); if(i < 0) return esc(t);
    return esc(t.slice(0, i)) + '<mark>' + esc(t.slice(i, i + q.length)) + '</mark>' + esc(t.slice(i + q.length));
  }
  function combo(input, o){
    if(!input || input._cuCombo) return input && input._cuCombo;
    o = o || {};
    var id = 'dsCombo' + (++comboN), ul = document.createElement('ul'), rows = [], act = -1, open = false, mute = false;
    ul.className = 'ds-combo-list'; ul.id = id; ul.setAttribute('role', 'listbox'); ul.hidden = true;
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false'); input.setAttribute('aria-controls', id);
    input.setAttribute('autocomplete', 'off'); input.removeAttribute('list');
    input.insertAdjacentElement('afterend', ul);
    var host = input.parentElement; if(getComputedStyle(host).position === 'static') host.style.position = 'relative';
    host.classList.add('ds-combo');
    function place(){ ul.style.top = (input.offsetTop + input.offsetHeight) + 'px'; ul.style.left = input.offsetLeft + 'px'; ul.style.width = input.offsetWidth + 'px'; }
    function setAct(n){
      var opts = ul.querySelectorAll('[role=option]'); if(!opts.length){ act = -1; input.removeAttribute('aria-activedescendant'); return; }
      act = (n + opts.length) % opts.length;
      opts.forEach(function(el, k){ el.classList.toggle('on', k === act); el.setAttribute('aria-selected', k === act ? 'true' : 'false'); });
      input.setAttribute('aria-activedescendant', opts[act].id); opts[act].scrollIntoView({ block:'nearest' });
    }
    function render(){
      var q = input.value; rows = (o.items ? o.items(q) : []) || [];
      var k = 0, opts = rows.filter(function(r){ return !r.head; });
      if(!opts.length && !(q.trim() && o.empty)){ close(); return; }
      ul.innerHTML = opts.length ? rows.map(function(r){
        if(r.head) return '<li class="ds-combo-h" role="presentation">' + esc(r.head) + '</li>';
        var n = k++;
        return '<li class="ds-combo-o" role="option" id="' + id + '-' + n + '" data-i="' + n + '" aria-selected="false">' +
          '<span class="ds-combo-l"><b>' + hilite(r.label != null ? r.label : r.v, q) + '</b>' + (r.sub ? '<small>' + esc(r.sub) + '</small>' : '') + '</span>' + (r.side || '') + '</li>';
      }).join('') : '<li class="ds-combo-e" role="presentation">' + esc(o.empty) + '</li>';
      rows = opts; place();
      if(!open){ open = true; ul.hidden = false; input.setAttribute('aria-expanded', 'true'); }
      setAct(q.trim() && opts.length ? 0 : -1);   // en tapant, Entrée prend la première suggestion
    }
    function close(){ open = false; act = -1; ul.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); }
    function pick(n){
      var r = rows[n]; if(!r) return;
      input.value = r.v; close();
      mute = true;
      try{ input.dispatchEvent(new Event('input', { bubbles:true })); input.dispatchEvent(new Event('change', { bubbles:true })); }catch(e){}
      mute = false;
      if(o.onPick) o.onPick(r, input);
    }
    input.addEventListener('focus', render);
    input.addEventListener('input', function(){ if(!mute) render(); });
    input.addEventListener('blur', close);
    input.addEventListener('keydown', function(e){
      if(e.key === 'ArrowDown' || e.key === 'ArrowUp'){ e.preventDefault(); if(!open) render(); else setAct(act + (e.key === 'ArrowDown' ? 1 : -1)); }
      else if(e.key === 'Enter' && open && act >= 0){ e.preventDefault(); pick(act); }
      else if(e.key === 'Escape' && open){ e.preventDefault(); e.stopPropagation(); close(); }
    });
    ul.addEventListener('mousedown', function(e){ e.preventDefault(); });   // le champ garde le focus
    ul.addEventListener('click', function(e){ var li = e.target.closest('[role=option]'); if(li) pick(+li.getAttribute('data-i')); });
    input._cuCombo = { close:close, refresh:function(){ if(open) render(); } };
    return input._cuCombo;
  }
  combo.filter = comboFilter;
  /* TAP (design system) : un curseur vient cliquer un élément (visites guidées, nouveautés) pour montrer QUOI cliquer.
       CUKit.tap(el) → Promise résolue juste après le « clic » (~1,1 s ; quasi immédiat en mouvement réduit).
       N'appuie pas vraiment : c'est à l'appelant de faire ce que le clic ferait. Styles : cu-ds.css (.ds-tap). */
  function tap(el){
    return new Promise(function(res){
      if(!el || !el.getBoundingClientRect || !document.body) return res();
      var red = false; try{ red = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
      var r = el.getBoundingClientRect(), c = document.createElement('div');
      c.className = 'ds-tap' + (red ? ' is-reduced' : ''); c.setAttribute('aria-hidden', 'true');
      c.innerHTML = '<i></i><svg viewBox="0 0 24 24"><path d="M4 2.5 19.5 11l-6.6 1.9-3.4 6.6z"/></svg>';
      c.style.left = Math.round(r.left + r.width * .62) + 'px'; c.style.top = Math.round(r.top + r.height * .58) + 'px';
      document.body.appendChild(c);
      var T = red ? [20, 60, 320, 380, 600] : [40, 680, 1020, 1120, 1450];
      setTimeout(function(){ c.classList.add('go'); }, T[0]);
      setTimeout(function(){ c.classList.add('press'); el.classList.add('ds-tapped'); }, T[1]);
      setTimeout(function(){ el.classList.remove('ds-tapped'); }, T[2]);
      setTimeout(function(){ c.classList.add('out'); res(); }, T[3]);
      setTimeout(function(){ c.remove(); }, T[4]);
    });
  }
  /* CUKit.jobStats(uid, force) → Promise<{ data }> : statistiques de jobs (RPC job_stats) partagées par tous les écrans
       (Jobs, dashboard, succès, Ma boutique, overlay). Même joueur dans les 30 s = la même réponse, et un seul appel
       à la fois (avant : ~540 appels / jour, chaque rechargement des jobs en relançait un). CUKit.jobStats.reset() après une action. */
  var JS = {};
  function jobStats(uid, force){
    if(!uid || typeof sb === 'undefined') return Promise.resolve({ data:null });
    var c = JS[uid];
    if(!force && c && (c.p || Date.now() - c.at < 30000)) return c.p || Promise.resolve({ data:c.data });
    var p = Promise.resolve(sb.rpc('job_stats', { p_user:uid })).then(function(r){
      if(r && !r.error) JS[uid] = { at:Date.now(), data:r.data }; else delete JS[uid];
      return r || { data:null };
    }, function(e){ delete JS[uid]; return { data:null, error:e }; });
    JS[uid] = { at:0, p:p }; return p;
  }
  /* CUKit.explorer(uid, force) → Promise<nombre> : lieux notés par un joueur (carrière d'explorateur). Un nombre seulement, gardé 60 s ; 0 si la base ne connaît pas encore la fonction. */
  var EX = {};
  function explorer(uid, force){
    if(!uid || typeof sb === 'undefined') return Promise.resolve(0); var c = EX[uid]; if(!force && c && Date.now() - c.at < 60000) return c.p;
    var p = Promise.resolve(sb.rpc('explorer_stats', { p_user:uid })).then(function(r){ return r && !r.error ? +r.data || 0 : 0; }, function(){ return 0; }); EX[uid] = { at:Date.now(), p:p }; return p;
  }
  jobStats.reset = function(uid){ if(uid) delete JS[uid]; else JS = {}; };

  /* CUKit.menu(ancre, items, o) → menu déroulant du design system (.cu-sfm, styles cu-ui.css), le même partout (⋯ Signaler / Bloquer, Jouer › Solo / Duel…)
       items = [{ k, label, sub?, icon? (svg), g? (pictogramme CSS g-clear / g-flag / g-block), danger? }] · o = { onPick(k), align:'right'|'left', label }
       Clavier : ↑ ↓ pour parcourir, Échap ferme et rend le focus à l'ancre. Clic à côté = ferme. Retourne une fonction de fermeture. */
  var menuOpen = null;
  function menuClose(){ if(!menuOpen) return; var m = menuOpen; menuOpen = null; document.removeEventListener('click', m.__out, true); window.removeEventListener('resize', m.__close); window.removeEventListener('scroll', m.__close, true);
    if(m.__anchor) m.__anchor.setAttribute('aria-expanded', 'false'); m.remove(); }
  function menu(anchor, items, o){
    o = o || {}; menuClose(); if(!anchor || !items || !items.length) return menuClose;
    var m = document.createElement('div'); m.className = 'cu-sfm'; m.setAttribute('role', 'menu'); if(o.label) m.setAttribute('aria-label', o.label);
    m.innerHTML = items.map(function(it){
      return '<button type="button" role="menuitem" data-mk="' + esc(it.k) + '"' + (it.danger ? ' class="is-danger"' : '') + '>' +
        (it.icon ? '<span class="cu-sfm-ic" aria-hidden="true">' + it.icon + '</span>' : '<i class="' + esc(it.g || '') + '"></i>') +
        (it.sub ? '<span class="cu-sfm-t"><b>' + esc(it.label) + '</b><small>' + esc(it.sub) + '</small></span>' : esc(it.label)) + '</button>';
    }).join('');
    document.body.appendChild(m); menuOpen = m; m.__anchor = anchor; anchor.setAttribute('aria-haspopup', 'menu'); anchor.setAttribute('aria-expanded', 'true');
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth, h = m.offsetHeight;
    var top = r.bottom + 6; if(top + h > innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6;
    var left = o.align === 'left' ? r.left : r.right - w;
    m.style.top = Math.round(top) + 'px'; m.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, left))) + 'px';
    requestAnimationFrame(function(){ m.classList.add('in'); var f = m.querySelector('button'); if(f) f.focus(); });
    m.addEventListener('click', function(e){ var b = e.target.closest('[data-mk]'); if(!b) return; e.stopPropagation(); var k = b.getAttribute('data-mk'); menuClose(); if(o.onPick) o.onPick(k); });
    m.addEventListener('keydown', function(e){
      var it = [].slice.call(m.querySelectorAll('button')), i = it.indexOf(document.activeElement);
      if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); menuClose(); try{ anchor.focus(); }catch(err){} }
      else if(e.key === 'ArrowDown'){ e.preventDefault(); it[(i + 1) % it.length].focus(); }
      else if(e.key === 'ArrowUp'){ e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
      else if(e.key === 'Tab'){ menuClose(); }
    });
    m.__out = function(e){ if(menuOpen === m && !m.contains(e.target) && !anchor.contains(e.target)) menuClose(); };
    m.__close = function(){ if(menuOpen === m) menuClose(); };
    setTimeout(function(){ document.addEventListener('click', m.__out, true); window.addEventListener('resize', m.__close); window.addEventListener('scroll', m.__close, true); }, 0);
    return menuClose;
  }
  menu.close = menuClose; menu.isOpen = function(){ return !!menuOpen; };

  // suggestions déclaratives : <input data-combo="nom"> + window.CU_COMBOS.nom (lieux, objets d'une commande, vaisseaux…), branchées au premier focus
  window.CU_COMBOS = window.CU_COMBOS || {};
  document.addEventListener('focusin', function(e){
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-combo');
    if(k && !t._cuCombo && window.CU_COMBOS[k]){ combo(t, window.CU_COMBOS[k]); t._cuCombo && t.dispatchEvent(new Event('focus')); }
  });
  window.CUKit = { seats:seats, manifest:manifest, cd:cd, nextEvent:nextEvent, strip:stripHtml, stripItems:stripItems, tag:tag, card:card, combo:combo, tap:tap, menu:menu, jobStats:jobStats, explorer:explorer };
})();
