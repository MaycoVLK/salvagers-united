/* =====================================================================
   COURIERS UNITED · Page « Classement »
   - Un seul tableau : jobbers, coursiers ou shops, sur une période. Les trois premiers sur leur bannière (même grille, bords alignés),
     les suivants en lignes. À égalité en tête, les trois cartes ont la même taille.
   - Jobbers (missions réussies) et coursiers (livraisons) : RPC leaderboard_people (sql/2026-11-30-leaderboard.sql).
     Shops : lbFetch (cu-app.js), trois premiers de la semaine en ventes, upvotes ou plus grosse vente.
   - Tous les shops : l'annuaire existant (recherche + tri, cu-app.js), déplacé ici.
   Sur le Marché, une bande « Top 3 de la semaine » renvoie vers cette page. Styles : cu-ui.css, section « PAGE CLASSEMENT ».
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var TX = {
    fr:{
      a:'Classement', you:'Ta place', none:'Pas encore classé', all:'Tous les shops', of:'{r} sur {t}', kinds1:{ jobber:'Jobber', courier:'Coursier' },
      kinds:{ jobber:'Jobbers', courier:'Coursiers', shop:'Shops' }, units:{ jobber:'missions', courier:'livraisons', sales:'ventes', ups:'upvotes', exp:'aUEC' }, unit1:{ jobber:'mission', courier:'livraison', sales:'vente', ups:'upvote', exp:'aUEC' },
      per:{ week:'Cette semaine', last:'Semaine passée', all:'Depuis toujours' }, m:{ sales:'Ventes', ups:'Upvotes', exp:'Plus grosse vente' },
      earned:{ jobber:'{n} aUEC gagnés', courier:'{n} aUEC de commission' }, noFrame:'Sans cadre', free:'Place à prendre',
      empty:{ jobber:'Personne n\'est encore classé sur cette période. Une mission réussie suffit.', courier:'Personne n\'est encore classé sur cette période. Une livraison suffit.', shop:'Aucun shop classé sur cette période pour l\'instant.' },
      setup:'Le classement ne répond pas. Réessaie dans un instant.', meRow:'Toi', go:'Voir les jobs', goC:'Voir les livraisons', goS:'Voir le Market',
      strip:'Top companies de la semaine', stripGo:'Voir le classement ›', stripNone:'Le classement de la semaine t\'attend', endsIn:'Remise à zéro dans {t}'
    },
    en:{
      a:'Leaderboard', you:'Your rank', none:'Not ranked yet', all:'All shops', of:'{r} of {t}', kinds1:{ jobber:'Jobber', courier:'Courier' },
      kinds:{ jobber:'Jobbers', courier:'Couriers', shop:'Shops' }, units:{ jobber:'missions', courier:'deliveries', sales:'sales', ups:'upvotes', exp:'aUEC' }, unit1:{ jobber:'mission', courier:'delivery', sales:'sale', ups:'upvote', exp:'aUEC' },
      per:{ week:'This week', last:'Last week', all:'All time' }, m:{ sales:'Sales', ups:'Upvotes', exp:'Biggest sale' },
      earned:{ jobber:'{n} aUEC earned', courier:'{n} aUEC commission' }, noFrame:'No frame', free:'Up for grabs',
      empty:{ jobber:'Nobody is ranked for this period yet. One completed mission is enough.', courier:'Nobody is ranked for this period yet. One delivery is enough.', shop:'No shop is ranked for this period yet.' },
      setup:'The leaderboard is not answering. Try again in a moment.', meRow:'You', go:'See the jobs', goC:'See deliveries', goS:'See the Market',
      strip:'Top companies this week', stripGo:'See the leaderboard ›', stripNone:'This week\'s leaderboard is waiting for you', endsIn:'Resets in {t}'
    }
  };
  function L(){ try{ return window.CU && window.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function fmt(n){ try{ return fmtNum(n); }catch(e){ return String(Math.round(n || 0)); } }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  var S = { kind:'jobber', per:'week', m:'sales', data:{} };

  function range(per){
    if(per === 'all') return { from:null, to:null };
    try{ var w = lbWeek(per === 'last' ? -1 : 0); return { from:new Date(w.start).toISOString(), to:new Date(w.end).toISOString() }; }
    catch(e){ var now = Date.now(); return per === 'last' ? { from:new Date(now - 14 * 864e5).toISOString(), to:new Date(now - 7 * 864e5).toISOString() } : { from:new Date(now - 7 * 864e5).toISOString(), to:null }; }
  }
  function endsIn(){ try{ var w = lbWeek(0), ms = Math.max(0, w.end - Date.now()), dd = Math.floor(ms / 864e5), hh = Math.floor(ms % 864e5 / 36e5); return (dd ? dd + (L() === 'en' ? 'd ' : 'j ') : '') + hh + ' h'; }catch(e){ return ''; } }

  /* ------------------------------------------------------------------ page */
  function seg(a, list, cur, lbl){ return '<div class="lb-seg lr-seg" role="group"' + (a === 'm' ? ' data-seg="m"' : '') + '>' + list.map(function(k){ return '<button type="button" aria-pressed="' + (cur === k) + '" class="' + (cur === k ? 'on' : '') + '" data-rk="' + a + '" data-v="' + k + '">' + esc(lbl[k]) + '</button>'; }).join('') + '</div>'; }
  function build(el){
    var t = T();
    el.innerHTML =
      '<header class="cu-hero cu-rk-hero"><div class="cu-hero-copy"><div class="cu-kicker"><i></i><span id="cuRkEnd"></span></div><h1 class="cu-hero-t">' + esc(t.a) + '</h1><div class="cu-rk-me" id="cuRkMe"></div></div></header>' +
      '<section class="lr-board" id="cuRkPilots"><div class="lr-ctl">' + seg('kind', ['jobber', 'courier', 'shop'], S.kind, t.kinds) + seg('m', ['sales', 'ups', 'exp'], S.m, t.m) + seg('per', ['week', 'last', 'all'], S.per, t.per) + '</div><div id="cuRkList" aria-live="polite"></div></section>' +
      '<section class="lr-dir" id="cuRkDirSec"><h2>' + esc(t.all) + '</h2><div id="cuRkDir"></div></section>';
    el.__lang = L(); sync(el);
  }
  // boutons allumés ; un shop se classe à la semaine : pas de « Depuis toujours »
  function sync(el){
    var shop = S.kind === 'shop'; if(shop && S.per === 'all') S.per = 'week';
    [].forEach.call(el.querySelectorAll('.lr-seg [data-rk]'), function(b){ var on = S[b.getAttribute('data-rk')] === b.getAttribute('data-v'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); if(b.getAttribute('data-v') === 'all') b.hidden = shop; });
    el.querySelector('[data-seg="m"]').hidden = !shop; el.querySelector('#cuRkEnd').textContent = T().endsIn.replace('{t}', endsIn());
  }
  // l'annuaire d'origine est déplacé dans la page, et gardé en mémoire : un nouveau rendu ne le perd pas
  var DIR = null;
  function adopt(){ DIR = DIR || d.querySelector('#view-shops-directory > .mk-col'); var slot = d.getElementById('cuRkDir'); if(DIR && slot && DIR.parentNode !== slot) slot.appendChild(DIR); }

  /* ------------------------------------------------------------------ données : une même forme pour les trois tableaux
     { top:[{ id, name, avatar, n, rank, sub }], me, total } */
  function keyOf(){ return S.kind + ':' + S.per; }
  async function loadPeople(){
    var key = keyOf(), box = d.getElementById('cuRkList'), c = S.data[key]; if(!box) return;
    if(!c || Date.now() - c.at > 60000){
      if(!c) box.innerHTML = '<div class="lr-pod is-load"><i class="lr-p"></i><i class="lr-p"></i><i class="lr-p"></i></div>';
      var v = null;
      try{
        if(S.kind === 'shop') v = await lbFetch(S.per === 'last' ? -1 : 0);
        else { var r = range(S.per), res = await sb.rpc('leaderboard_people', { p_kind:S.kind, p_from:r.from, p_to:r.to }); v = res && !res.error ? res.data : null; }
      }catch(e){ console.warn('classement', e); }
      S.data[key] = { at:v ? Date.now() : 0, v:v };
    }
    if(key === keyOf()) renderPeople();
    renderMe();
  }
  function board(){
    var c = S.data[keyOf()], v = c && c.v, t = T(); if(!v) return null;
    if(S.kind !== 'shop') return { me:v.me, top:(v.top || []).map(function(p){ return { id:p.id, name:p.name, avatar:p.avatar, n:p.n, rank:p.rank, sub:+p.gain ? t.earned[S.kind].replace('{n}', fmt(p.gain)) : '' }; }) };
    var last = 0, prev = null;
    return { top:(v[S.m] || []).map(function(r, i){ var sh = v.shopById[r.id], pr = v.profById[r.id], n = S.m === 'exp' ? r.price : r.n; if(n !== prev || S.m !== 'exp') last = i + 1; prev = n; return { id:r.id, name:(sh && sh.shop_name) || (pr && (pr.rsi_handle || pr.discord_username)) || '—', avatar:sh && sh.logo_url, n:n, rank:last, sub:S.m === 'exp' ? r.item : '' }; }) };
  }

  /* ------------------------------------------------------------------ les bannières : une seule lecture pour les trois, gardée 5 minutes */
  var SH = {};
  window.CURankShops = function(id){ delete SH[id]; };   // je viens de changer de cadre
  function dress(box){
    var pods = [].slice.call(box.querySelectorAll('.lr-p[data-v]')), ids = pods.map(function(p){ return p.getAttribute('data-v'); });
    var need = ids.filter(function(i){ return !SH[i] || Date.now() - SH[i].at > 3e5; });
    if(need.length) Promise.resolve(sb.from('marketplace_shops').select('id,theme_color,texture,frame').in('id', need)).then(function(r){
      if(!r || r.error) return; need.forEach(function(i){ SH[i] = { at:Date.now(), s:null }; }); r.data.forEach(function(s){ SH[s.id] = { at:Date.now(), s:s }; }); paint();
    }).catch(function(){});
    if(window.CUFrameInfo) window.CUFrameInfo.load().then(paint);
    paint();
    // la bannière d'abord ; la rareté est un plus : si cu-frames.js manque, les cadres s'affichent quand même
    function paint(){ pods.forEach(function(p){ try{
      if(!p.isConnected) return; var c = SH[p.getAttribute('data-v')], s = c && c.s, f = s && s.frame && s.frame !== 'none' ? s.frame : null, l = p.querySelector('.f'), F = window.CUFrameInfo, cv = p.querySelector('.cu-ph-cover');
      if(s && /^#[0-9a-f]{3,8}$/i.test(s.theme_color || '')) p.style.setProperty('--pc', s.theme_color);
      if(window.CUProfile) window.CUProfile.cover(cv, s && s.texture || 'none', f || 'none');
      if(c) p.classList.toggle('is-bare', !f || !!F && !F.full(f));
      l.innerHTML = f && F ? '<span>' + esc(F.name(f)) + '</span>' + (F.short(f) ? '<em>' + esc(F.short(f)) + '</em>' : '') : c && !f ? '<span>' + esc(T().noFrame) + '</span>' : ''; if(f && F && F.text(f)) l.title = F.text(f); else l.removeAttribute('title');
    }catch(e){ console.warn('podium', e); }
    }); }
  }
  function avatar(p){ return '<span class="lr-av">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" loading="lazy" decoding="async">' : esc((p.name || '?').charAt(0).toUpperCase())) + '</span>'; }
  function score(n, item){ var t = T(), k = S.kind === 'shop' ? S.m : S.kind; return '<span class="lr-n' + (+n > 99999 ? ' is-long' : '') + '"><b>' + fmt(n) + '</b><small>' + esc(+n > 1 ? t.units[k] : t.unit1[k]) + (item ? ' · ' + esc(item) : '') + '</small></span>'; }
  function renderPeople(){
    var t = T(), box = d.getElementById('cuRkList'); if(!box) return; var B = board(), mine = me(), shop = S.kind === 'shop', act = 'data-rk="' + (shop ? 'shop' : 'who') + '"';
    if(!B){ box.innerHTML = '<div class="cu-rk-empty"><p>' + esc(t.setup) + '</p></div>'; return; }
    var top = B.top; if(!top.length){ box.innerHTML = '<div class="cu-rk-empty"><cu-emblem st="idle"></cu-emblem><p>' + esc(t.empty[S.kind]) + '</p><button type="button" class="btn-primary" data-rk="go">' + esc(shop ? t.goS : S.kind === 'courier' ? t.goC : t.go) + '</button></div>'; return; }
    var tie = top[1] && top[1].rank === 1, cards = [0, 1, 2].map(function(i){
      var p = top[i]; if(!p) return '<div class="lr-p is-free" style="--i:' + i + '"><div class="lr-f"><b class="lr-r">' + (i + 1) + '</b><span class="lr-t"><b>' + esc(t.free) + '</b></span></div></div>';
      return '<button type="button" class="lr-p r' + p.rank + (p.id === mine ? ' is-me' : '') + '" ' + act + ' data-v="' + esc(p.id) + '" style="--i:' + i + '"><div class="cu-ph-cover lr-cv shop-texture-host">' + (p.avatar ? '<img class="lr-bg" src="' + esc(p.avatar) + '" alt="" decoding="async">' : '') + '<div class="shop-texture-layer"></div></div>' +
        '<div class="lr-f"><b class="lr-r">' + p.rank + '</b>' + avatar(p) + '<span class="lr-t"><b>' + esc(p.name) + '</b><span class="f"></span></span>' + score(p.n, shop && p.sub) + '</div></button>';
    }).join('');
    var max = top[0].n || 1, row = function(p, i, cls){ return '<' + (p.id ? 'button type="button" ' + act + ' data-v="' + esc(p.id) + '"' : 'div') + ' class="lr-row' + (cls || '') + (p.id && p.id === mine ? ' is-me' : '') + '" style="--i:' + i + ';--w:' + Math.max(2, Math.round(p.n / max * 100)) + '%"><b class="lr-r">' + p.rank + '</b>' + (p.id ? avatar(p) : '<span class="lr-av">★</span>') + '<span class="lr-t"><b>' + esc(p.name) + '</b></span><span class="lr-g">' + esc(p.sub || '') + '</span>' + score(p.n) + '</' + (p.id ? 'button' : 'div') + '>'; };
    var rows = top.slice(3).map(function(p, i){ return row(p, i + 3); }).join('');
    if(mine && B.me && !top.some(function(p){ return p.id === mine; })) rows += row({ name:t.meRow, n:B.me.n, rank:B.me.rank }, top.length, ' is-me is-out');
    box.innerHTML = '<div class="lr-pod' + (tie ? ' is-tie' : '') + '">' + cards + '</div>' + (rows ? '<div class="lr-rows">' + rows + '</div>' : '');
    dress(box);
  }
  function renderMe(){
    var t = T(), box = d.getElementById('cuRkMe'); if(!box) return;
    if(!me()){ box.innerHTML = ''; return; }
    box.innerHTML = '<span>' + esc(t.you) + '</span>' + ['jobber','courier'].map(function(k){
      var cur = S.data[k + ':all'], v = cur && cur.v, m = v && v.me;
      return '<button type="button" data-rk="mine" data-v="' + k + '"><small>' + esc(t.kinds1[k]) + '</small><b>' + (m ? esc(t.of.replace('{r}', m.rank).replace('{t}', v.total)) : esc(t.none)) + '</b></button>';
    }).join('');
  }
  function scrollTo(what){ var el = d.getElementById(what === 'dir' ? 'cuRkDirSec' : 'cuRkPilots'); if(el) window.scrollTo({ top:el.getBoundingClientRect().top + window.scrollY - 90, behavior:'smooth' }); }

  /* ------------------------------------------------------------------ bande du Marché */
  async function strip(){
    var el = d.getElementById('cuRankStrip'); if(!el) return;
    var t = T(), data = null;
    try{ data = await lbFetch(0); }catch(e){}
    var list = (data && (data.ups && data.ups.length ? data.ups : data.sales)) || [];
    var names = list.slice(0, 3).map(function(r, i){
      var sh = data.shopById && data.shopById[r.id], pr = data.profById && data.profById[r.id];
      var nm = (sh && sh.shop_name) || (pr && (pr.rsi_handle || pr.discord_username)) || '—';
      return '<span class="it"><i>' + (i + 1) + '</i>' + esc(nm) + '</span>';
    }).join('');
    el.innerHTML = '<span class="cup" aria-hidden="true"></span><span class="t">' + esc(t.strip) + '</span><span class="its">' + (names || '<span class="it none">' + esc(t.stripNone) + '</span>') + '</span>' +
      '<button type="button" class="mk-link" data-rk="open">' + esc(t.stripGo) + '</button>';
    el.hidden = false;
  }

  function ready(fn){ if(window.CU && window.CU.register && d.getElementById('view-client-dash')) fn(); else setTimeout(function(){ ready(fn); }, 80); }
  ready(function(){
    var el = d.createElement('div'); el.id = 'cuRankPage'; el.className = 'cu-page cu-rk-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); anchor.parentNode.insertBefore(el, anchor);
    build(el); adopt();
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-rk]'); if(!b) return;
      var a = b.getAttribute('data-rk'), v = b.getAttribute('data-v');
      if(a === 'kind' || a === 'per' || a === 'm'){ if(S[a] === v) return; S[a] = v; sync(el); loadPeople(); }
      else if(a === 'mine'){ S.kind = v; S.per = 'all'; sync(el); loadPeople(); scrollTo('pilots'); }
      else if(a === 'shop'){ try{ openSellerShop(v); }catch(err){} }
      else if(a === 'who'){ try{ openPublicProfile(v); }catch(err){} }
      else if(a === 'go'){ window.CU.go(S.kind === 'shop' ? 'market' : 'jobs'); if(S.kind === 'courier') setTimeout(function(){ try{ window.CUJobs.setTab('courier'); }catch(err){} }, 300); }
    });
    d.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('#cuRankStrip [data-rk="open"]'); if(b) window.CU.go('rank'); });
    window.CU.register('rank', {
      el:function(){ return el; },
      onShow:function(){
        if(el.__lang !== L()) build(el);
        adopt();
        try{ loadShopsDirData(); }catch(e){}
        loadPeople();
        // la place du joueur dans les deux classements « depuis toujours » (en-tête)
        ['jobber','courier'].forEach(function(k){ if(k !== S.kind || S.per !== 'all'){ var key = k + ':all'; if(!S.data[key]){ var r = range('all'); sb.rpc('leaderboard_people', { p_kind:k, p_from:r.from, p_to:r.to }).then(function(res){ S.data[key] = { at:Date.now(), v:res && !res.error ? res.data : null }; renderMe(); }, function(){}); } } });
      }
    });
    // « Visiter » depuis le classement / l'annuaire : la boutique (ou My shop) s'ouvre en haut de page, pas au scroll de l'annuaire
    var oSS = window.openSellerShop;
    if(typeof oSS === 'function') window.openSellerShop = function(){
      var fromRank = !el.hidden, r = oSS.apply(this, arguments);
      if(fromRank){ var top = function(){ window.scrollTo({ top:0, behavior:'auto' }); }; top(); Promise.resolve(r).then(function(){ top(); setTimeout(top, 60); }, top); }
      return r;
    };
    var oSL = window.setLang;
    if(typeof oSL === 'function') window.setLang = function(){ var r = oSL.apply(this, arguments); try{ if(!el.hidden){ build(el); adopt(); loadPeople(); } else el.__lang = null; strip(); }catch(e){} return r; };
  });
  window.CURank = { scrollTo:scrollTo, strip:strip };
})();
