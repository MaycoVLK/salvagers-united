/* =====================================================================
   COURIERS UNITED · Page « Classement »
   - Companies de la semaine : le classement des shops existant (index.html), déplacé ici ;
   - Pilotes : jobbers (missions réussies) et coursiers (livraisons), semaine / semaine passée / depuis toujours
     (RPC leaderboard_people, sql/2026-11-30-leaderboard.sql) ;
   - Toutes les companies : l'annuaire existant (recherche + tri), déplacé ici.
   Sur le Marché, une bande « Top 3 de la semaine » renvoie vers cette page.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var TX = {
    fr:{
      k:'Hall of fame · mis à jour en direct', a:'Le classement', b:'des pilotes',
      l:'Les companies les plus actives, les meilleurs jobbers et les coursiers les plus fiables du \'verse. Le compteur repart à zéro chaque lundi.',
      cap:'Leaderboard · semaine en cours', you:'Ta place (général)', none:'Pas encore classé',
      s1:['02','Companies de la semaine','Ventes, upvotes et plus grosse vente : les shops qui ont fait bouger le marché.'],
      s2:['01','Pilotes','Comme ta carrière : missions réussies chez les autres + jobs et events que tu as organisés et terminés, livraisons terminées. Il faut au moins 1 mission ou 1 livraison pour être classé.'],
      s3:['03','Toutes les companies','Cherche, trie et trouve ton prochain vendeur.'],
      kinds:{ jobber:'Jobbers', courier:'Coursiers' }, units:{ jobber:'missions', courier:'livraisons' }, unit1:{ jobber:'mission', courier:'livraison' },
      per:{ week:'Cette semaine', last:'Semaine passée', all:'Depuis toujours' },
      earned:{ jobber:'aUEC gagnés', courier:'aUEC de commission' },
      empty:{ jobber:'Aucune mission réussie sur cette période. Accepte un job et sois le premier du classement.', courier:'Aucune livraison terminée sur cette période. Les coursiers, c\'est votre moment.' },
      setup:'Le classement des pilotes arrive bientôt.', meRow:'Toi', rankOf:'{r}e sur {t} classés', go:'Voir les jobs', goC:'Voir les livraisons',
      strip:'Top companies de la semaine', stripGo:'Voir le classement ›', stripNone:'Le classement de la semaine t\'attend', endsIn:'Fin dans {t}'
    },
    en:{
      k:'Hall of fame · updated live', a:'The leaderboard', b:'of pilots',
      l:'The most active companies, the best jobbers and the most reliable couriers in the \'verse. The counter resets every Monday.',
      cap:'Leaderboard · current week', you:'Your rank (all time)', none:'Not ranked yet',
      s1:['02','Companies of the week','Sales, upvotes and biggest sale: the shops that moved the market.'],
      s2:['01','Pilots','Same as your career: missions completed for others + jobs and events you hosted and completed, finished deliveries. You need at least 1 mission or 1 delivery to be ranked.'],
      s3:['03','All companies','Search, sort and find your next seller.'],
      kinds:{ jobber:'Jobbers', courier:'Couriers' }, units:{ jobber:'missions', courier:'deliveries' }, unit1:{ jobber:'mission', courier:'delivery' },
      per:{ week:'This week', last:'Last week', all:'All time' },
      earned:{ jobber:'aUEC earned', courier:'aUEC commission' },
      empty:{ jobber:'No successful mission in this period. Take a job and top the board.', courier:'No completed delivery in this period. Couriers, this is your moment.' },
      setup:'The pilot leaderboard is coming soon.', meRow:'You', rankOf:'#{r} of {t} ranked', go:'See the jobs', goC:'See deliveries',
      strip:'Top companies this week', stripGo:'See the leaderboard ›', stripNone:'This week\'s leaderboard is waiting for you', endsIn:'Ends in {t}'
    }
  };
  function L(){ try{ return window.CU && window.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function fmt(n){ try{ return fmtNum(n); }catch(e){ return String(Math.round(n || 0)); } }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  var S = { kind:'jobber', per:'week', data:{}, busy:false };

  function range(per){
    if(per === 'all') return { from:null, to:null };
    try{ var w = lbWeek(per === 'last' ? -1 : 0); return { from:new Date(w.start).toISOString(), to:new Date(w.end).toISOString() }; }
    catch(e){ var now = Date.now(); return per === 'last' ? { from:new Date(now - 14 * 864e5).toISOString(), to:new Date(now - 7 * 864e5).toISOString() } : { from:new Date(now - 7 * 864e5).toISOString(), to:null }; }
  }
  function endsIn(){ try{ var w = lbWeek(0), ms = Math.max(0, w.end - Date.now()), dd = Math.floor(ms / 864e5), hh = Math.floor(ms % 864e5 / 36e5); return (dd ? dd + (L() === 'en' ? 'd ' : 'j ') : '') + hh + ' h'; }catch(e){ return ''; } }

  /* ------------------------------------------------------------------ scène : podium HUD */
  function scene(){
    var bars = [[150, 70, 2], [210, 100, 1], [270, 50, 3]];
    return '<defs><pattern id="rkG" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="cs-g"/></pattern></defs>' +
      '<rect width="480" height="200" fill="url(#rkG)"/>' +
      '<g class="cs-t"><text x="14" y="22">HALL OF FAME</text><text x="466" y="22" text-anchor="end">WK ' + weekNo() + '</text></g>' +
      bars.map(function(b, i){ var x = b[0], h = b[1]; return '<g class="rk-bar" style="--i:' + i + '"><rect x="' + x + '" y="' + (170 - h) + '" width="56" height="' + h + '"/><text x="' + (x + 28) + '" y="' + (190) + '" text-anchor="middle">' + b[2] + '</text></g>'; }).join('') +
      '<g class="rk-cup" transform="translate(238 40)"><path d="M-14 0h28v10a14 14 0 0 1-28 0z"/><path d="M-14 4h-7v3a7 7 0 0 0 7 7M14 4h7v3a7 7 0 0 1-7 7M0 24v8M-9 36h18"/></g>' +
      '<g class="rk-spark">' + [[200, 34], [282, 48], [190, 70], [300, 26]].map(function(p, i){ return '<path d="M' + p[0] + ' ' + (p[1] - 5) + 'v10M' + (p[0] - 5) + ' ' + p[1] + 'h10" style="--i:' + i + '"/>'; }).join('') + '</g>' +
      '<path d="M40 170 H440" class="rk-floor"/>' +
      '<g class="rk-scan"><rect x="130" y="60" width="216" height="2"/></g>';
  }
  function weekNo(){ var t = new Date(), o = new Date(Date.UTC(t.getFullYear(), t.getMonth(), t.getDate())); var day = o.getUTCDay() || 7; o.setUTCDate(o.getUTCDate() + 4 - day); var y0 = new Date(Date.UTC(o.getUTCFullYear(), 0, 1)); return ('0' + Math.ceil(((o - y0) / 864e5 + 1) / 7)).slice(-2); }

  /* ------------------------------------------------------------------ page */
  function build(el){
    var t = T(), head = function(a, extra){ return '<header class="cu-sec-h"><span class="cu-sec-k">' + a[0] + '</span><div class="cu-sec-tt"><h2>' + esc(a[1]) + '</h2><p>' + esc(a[2]) + '</p></div>' + (extra || '') + '</header>'; };
    el.innerHTML =
      '<header class="cu-hero cu-rk-hero"><div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div>' +
        '<h1 class="cu-hero-t">' + esc(t.a) + ' <span>' + esc(t.b) + '</span></h1><p class="cu-hero-l">' + esc(t.l) + '</p>' +
        '<div class="cu-rk-me" id="cuRkMe"></div></div>' + window.CU.sceneHtml('rkPodium', t.cap) + '</header>' +
      '<section class="cu-rk-sec" id="cuRkPilots">' + head(t.s2) +
        '<div class="cu-rk-bar"><div class="tabs cu-rk-kinds">' + ['jobber','courier'].map(function(k){ return '<button type="button" class="tab-btn' + (S.kind === k ? ' active' : '') + '" data-rk="kind" data-v="' + k + '">' + esc(t.kinds[k]) + '</button>'; }).join('') + '</div>' +
        '<div class="lb-seg cu-rk-per">' + ['week','last','all'].map(function(p){ return '<button type="button" class="' + (S.per === p ? 'on' : '') + '" data-rk="per" data-v="' + p + '">' + esc(t.per[p]) + '</button>'; }).join('') + '</div></div>' +
        '<div id="cuRkList" class="cu-rk-list"></div></section>' +
      '<section class="cu-rk-sec cu-rk-shops">' + head(t.s1) + '<div id="cuRkShops"></div></section>' +
      '<section class="cu-rk-sec" id="cuRkDirSec">' + head(t.s3) + '<div id="cuRkDir"></div></section>';
    el.__lang = L();
  }
  // les blocs d'origine (classement des shops, annuaire) sont déplacés dans la page : toute leur logique reste celle d'index.html
  var CARD = null, DIR = null;   // gardés en mémoire : un nouveau rendu de la page ne les perd pas
  function adopt(){
    CARD = CARD || d.querySelector('.shop-leaderboard-card'); DIR = DIR || d.querySelector('#view-shops-directory > .mk-col');
    var slot = d.getElementById('cuRkShops'), dslot = d.getElementById('cuRkDir');
    if(CARD && slot && CARD.parentNode !== slot) slot.appendChild(CARD);
    if(DIR && dslot && DIR.parentNode !== dslot) dslot.appendChild(DIR);
  }
  async function loadPeople(){
    var key = S.kind + ':' + S.per, box = d.getElementById('cuRkList'); if(!box) return;
    if(!S.data[key] || Date.now() - S.data[key].at > 60000){
      if(!S.data[key]) box.innerHTML = '<div class="cu-rk-load"><i></i><i></i><i></i></div>';
      var r = range(S.per), res = null;
      try{ res = await sb.rpc('leaderboard_people', { p_kind:S.kind, p_from:r.from, p_to:r.to }); }catch(e){ res = { error:e }; }
      S.data[key] = { at:Date.now(), v:res && !res.error ? res.data : null, err:res && res.error };
    }
    if(key === S.kind + ':' + S.per) renderPeople();
    renderMe();
  }
  function avatar(p, big){
    var n = p.name || '?';
    return '<span class="cu-rk-av' + (big ? ' big' : '') + '">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" loading="lazy">' : esc(n.charAt(0).toUpperCase())) + '</span>';
  }
  // les trois premiers sur leur bannière : une seule lecture pour les trois, gardée 5 minutes
  var SH = {};
  window.CURankShops = function(id){ delete SH[id]; };   // je viens de changer de cadre
  function dress(box){
    var pods = [].slice.call(box.querySelectorAll('.cu-rk-pod[data-v]')), ids = pods.map(function(p){ return p.getAttribute('data-v'); });
    var need = ids.filter(function(i){ return !SH[i] || Date.now() - SH[i].at > 3e5; });
    if(need.length) Promise.resolve(sb.from('marketplace_shops').select('id,theme_color,texture,frame').in('id', need)).then(function(r){
      if(!r || r.error) return; need.forEach(function(i){ SH[i] = { at:Date.now(), s:null }; }); r.data.forEach(function(s){ SH[s.id] = { at:Date.now(), s:s }; }); paint();
    }).catch(function(){});
    if(window.CUFrames) window.CUFrames.load().then(paint);
    paint();
    function paint(){ pods.forEach(function(p){
      if(!p.isConnected) return; var c = SH[p.getAttribute('data-v')], s = c && c.s, f = s && s.frame && s.frame !== 'none' ? s.frame : null, l = p.querySelector('.f'), F = window.CUFrames;
      var cv = p.querySelector('.cu-ph-cover'); if(s && /^#[0-9a-f]{3,8}$/i.test(s.theme_color || '')) cv.style.setProperty('--accent', s.theme_color); p.classList.toggle('has-f', !!f);
      if(window.CUProfile) window.CUProfile.cover(cv, s && s.texture || 'none', f || 'none');
      l.innerHTML = f && F ? '<span>' + esc(F.name(f)) + '</span>' + (F.short(f) ? '<em>' + esc(F.short(f)) + '</em>' : '') : ''; if(f && F && F.text(f)) l.title = F.text(f); else l.removeAttribute('title');
    }); }
  }
  function renderPeople(){
    var t = T(), box = d.getElementById('cuRkList'); if(!box) return;
    var cur = S.data[S.kind + ':' + S.per], v = cur && cur.v;
    if(!v){ box.innerHTML = '<div class="cu-empty"><span class="cu-empty-ic"></span><div><b>' + esc(t.setup) + '</b></div></div>'; return; }
    var top = v.top || [], unit = t.units[S.kind], u1 = t.unit1[S.kind], mine = me();
    if(!top.length){
      box.innerHTML = '<div class="cu-rk-empty"><cu-emblem st="idle"></cu-emblem><p>' + esc(t.empty[S.kind]) + '</p><button type="button" class="btn-primary" data-rk="go">' + esc(S.kind === 'courier' ? t.goC : t.go) + ' ›</button></div>';
      return;
    }
    var podium = [top[1], top[0], top[2]].map(function(p, i){
      if(!p) return '<div class="cu-rk-pod empty p' + [2, 1, 3][i] + '"><span class="cu-rk-av big">·</span><div class="cu-rk-step"><b>' + [2, 1, 3][i] + '</b></div></div>';
      return '<button type="button" class="cu-rk-pod p' + p.rank + (p.id === mine ? ' is-me' : '') + '" data-rk="who" data-v="' + esc(p.id) + '" style="--i:' + i + '">' +
        (p.rank === 1 ? '<i class="cu-rk-crown" aria-hidden="true"></i>' : '') + '<div class="cu-ph-cover cu-rk-cv shop-texture-host"><div class="shop-texture-layer"></div></div>' + avatar(p, true) +
        '<span class="n">' + esc(p.name) + '</span><span class="v"><b>' + p.n + '</b> ' + esc(p.n > 1 ? unit : u1) + '</span><span class="f"></span>' +
        '<div class="cu-rk-step"><b>' + p.rank + '</b></div></button>';
    }).join('');
    var rows = top.slice(3).map(function(p, i){
      return '<button type="button" class="cu-rk-row' + (p.id === mine ? ' is-me' : '') + '" data-rk="who" data-v="' + esc(p.id) + '" style="--i:' + i + '"><span class="r">' + p.rank + '</span>' + avatar(p) +
        '<span class="n">' + esc(p.name) + '</span><span class="g">' + fmt(p.gain) + ' <small>' + esc(t.earned[S.kind]) + '</small></span><span class="v"><b>' + p.n + '</b> ' + esc(p.n > 1 ? unit : u1) + '</span></button>';
    }).join('');
    var inTop = top.some(function(p){ return p.id === mine; });
    var meRow = mine && v.me && !inTop ? '<div class="cu-rk-row is-me is-sticky"><span class="r">' + v.me.rank + '</span><span class="cu-rk-av">★</span><span class="n">' + esc(t.meRow) + '</span><span class="g"></span><span class="v"><b>' + v.me.n + '</b> ' + esc(v.me.n > 1 ? unit : u1) + '</span></div>' : '';
    box.innerHTML = '<div class="cu-rk-podium">' + podium + '</div>' + (rows || meRow ? '<div class="cu-rk-rows">' + rows + meRow + '</div>' : '');
    dress(box);
  }
  function renderMe(){
    var t = T(), box = d.getElementById('cuRkMe'); if(!box) return;
    if(!me()){ box.innerHTML = ''; return; }
    box.innerHTML = ['jobber','courier'].map(function(k){
      var cur = S.data[k + ':all'], v = cur && cur.v, m = v && v.me;
      return '<button type="button" class="cu-rk-mine" data-rk="mine" data-v="' + k + '"><small>' + esc(t.you) + ' · ' + esc(t.kinds[k]) + '</small><b>' + (m ? esc(t.rankOf.replace('{r}', m.rank).replace('{t}', v.total)) : esc(t.none)) + '</b></button>';
    }).join('') + '<span class="cu-rk-ends"><i></i>' + esc(t.endsIn.replace('{t}', endsIn())) + '</span>';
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
    window.CU.addScene('rkPodium', scene);
    var el = d.createElement('div'); el.id = 'cuRankPage'; el.className = 'cu-page cu-rk-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); anchor.parentNode.insertBefore(el, anchor);
    build(el); adopt();
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-rk]'); if(!b) return;
      var a = b.getAttribute('data-rk'), v = b.getAttribute('data-v');
      if(a === 'kind' || a === 'per'){ S[a] = v; [].forEach.call(el.querySelectorAll('[data-rk="' + a + '"]'), function(x){ x.classList.toggle(a === 'kind' ? 'active' : 'on', x === b); }); loadPeople(); }
      else if(a === 'mine'){ S.kind = v; S.per = 'all'; [].forEach.call(el.querySelectorAll('[data-rk="kind"]'), function(x){ x.classList.toggle('active', x.getAttribute('data-v') === v); }); [].forEach.call(el.querySelectorAll('[data-rk="per"]'), function(x){ x.classList.toggle('on', x.getAttribute('data-v') === 'all'); }); loadPeople(); scrollTo('pilots'); }
      else if(a === 'who'){ try{ openPublicProfile(v); }catch(err){} }
      else if(a === 'go'){ window.CU.go('jobs'); if(S.kind === 'courier') setTimeout(function(){ try{ window.CUJobs.setTab('courier'); }catch(err){} }, 300); }
    });
    d.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('#cuRankStrip [data-rk="open"]'); if(b) window.CU.go('rank'); });
    window.CU.register('rank', {
      el:function(){ return el; },
      onShow:function(){
        if(el.__lang !== L()) build(el);
        adopt();
        try{ loadShopLeaderboard(); }catch(e){}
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
    // le Marché : bande « Top 3 » à la place du classement complet
    var oLb = window.loadShopLeaderboard;
    if(typeof oLb === 'function') window.loadShopLeaderboard = function(){ var r = oLb.apply(this, arguments); try{ strip(); }catch(e){} return r; };
    var oSL = window.setLang;
    if(typeof oSL === 'function') window.setLang = function(){ var r = oSL.apply(this, arguments); try{ if(!el.hidden){ build(el); adopt(); loadPeople(); } else el.__lang = null; strip(); }catch(e){} return r; };
  });
  window.CURank = { scrollTo:scrollTo, strip:strip };
})();
