/* =====================================================================
   COURIERS UNITED · Dashboard, sous la scène : la carrière et l'overlay, en nuage de points (30/12/2026)
     CUDash.career(boîte)  : quatre carrières ; celle choisie devient un voyage entre quatre mondes (un par rang), le vaisseau est là où en est le joueur.
                             Dessous : le prochain cadre, joué sur SA bannière, et les trois succès les plus proches.
     CUDash.overlay(boîte) : l'overlay présenté à ceux qui ne l'ont pas (rendu vrai tant qu'il est affiché).
   Le plus proche = ce qui est déjà le plus avancé, puis ce que le plus de joueurs ont déjà gagné (rareté, cu-frames.js).
   Données : frame_base() (mes compteurs, déjà lue par cu-frames.js), mes succès (cu-achv.js), mes lieux notés. Relues au plus toutes les 5 minutes.
   Rien ne vient du jeu. Styles : cu-dash-kit.css.
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, OVL = /[?&]overlay=1\b/.test(location.search);
  var ORDER = ['jobber', 'courier', 'seller', 'explorer'], AT = [0, 5, 15, 25];
  var STORE = 'https://apps.microsoft.com/detail/9P38WKDVHFBH?mode=direct';
  var TX = {
    fr:{ t:'Ta carrière', left:['Encore 1 {u} pour devenir {r}', 'Encore {n} {u} pour devenir {r}'], max:'Rang maximum, plus personne au-dessus', at:'{n} {u}', start:'Départ', here:'Tu es ici',
      go:{ jobber:'Voir les jobs', courier:'Voir les livraisons', seller:'Vendre un objet', explorer:'Ouvrir la Map' }, be:'Devenir coursier', wait:'Candidature envoyée',
      nf:'Prochain cadre', nfr:'Encore un pas et il est sur ta bannière', all:'Tous les cadres de cette carrière sont à toi', allS:'Choisis celui que tu portes dans ta boutique.', wear:'Mes cadres', na:'Succès à portée', got:'{n} sur {t}', see:'Tout voir', done:'Tous les succès de cette carrière sont à toi', gives:'Donne le cadre {n}', frame:'Cadre {n}', by:'Avec le succès « {n} »', rar:'{n} joueurs l\'ont déjà', rar1:'1 seul joueur l\'a déjà', rar0:'Personne ne l\'a encore',
      need:{ sales:['À ta première vente', 'Au bout de {n} ventes'], ups:['Au premier upvote sur ton shop', 'À {n} upvotes sur ton shop'], jobs:['À ta première mission', 'Au bout de {n} missions'], cour:['À ta première livraison', 'Au bout de {n} livraisons'], places:['Au premier lieu noté', 'Au bout de {n} lieux notés'] },
      ov:{ t:'Emmène CU en jeu', s:'Tes jobs, tes messages et ta route s\'affichent par-dessus Star Citizen. Une touche l\'ouvre, une touche le range.', b:'Obtenir sur le Microsoft Store', b2:'Voir comment ça marche', x:'Je l\'ai déjà', m:'Gratuit, Windows 10 et 11', mob:'À installer sur ton PC, gratuit', ok:'Compris, on ne te le propose plus.' } },
    en:{ t:'Your career', left:['1 more {u} to become {r}', '{n} more {u} to become {r}'], max:'Top rank, nobody above you', at:'{n} {u}', start:'Start', here:'You are here',
      go:{ jobber:'See jobs', courier:'See deliveries', seller:'Sell an item', explorer:'Open the Map' }, be:'Become a courier', wait:'Application sent',
      nf:'Next frame', nfr:'One more step and it\'s on your banner', all:'Every frame of this career is yours', allS:'Pick the one you wear in your shop.', wear:'My frames', na:'Achievements within reach', got:'{n} of {t}', see:'See all', done:'Every achievement of this career is yours', gives:'Gives the {n} frame', frame:'{n} frame', by:'With the "{n}" achievement', rar:'{n} players already have it', rar1:'Only 1 player has it', rar0:'Nobody has it yet',
      need:{ sales:['On your first sale', 'After {n} sales'], ups:['On your shop\'s first upvote', 'At {n} upvotes on your shop'], jobs:['On your first mission', 'After {n} missions'], cour:['On your first delivery', 'After {n} deliveries'], places:['On your first place', 'After {n} places'] },
      ov:{ t:'Take CU into the game', s:'Your jobs, your messages and your route show on top of Star Citizen. One key opens it, one key puts it away.', b:'Get it from Microsoft Store', b2:'See how it works', x:'I already have it', m:'Free, Windows 10 and 11', mob:'Install it on your PC, free', ok:'Got it, we won\'t suggest it again.' } }
  };
  function L(){ return w.CU && w.CU.lang() === 'en' ? 'en' : 'fr'; }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function fill(s, o){ return String(s).replace(/\{(\w+)\}/g, function(m, k){ return o[k] == null ? '' : o[k]; }); }
  function many(a, n){ return fill(a[n > 1 ? 1 : 0], { n:n }); }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile || {}; }catch(e){ return {}; } }
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){ return null; } }
  function safe(p, f){ return Promise.resolve(p).then(function(r){ return r == null ? f : r; }, function(){ return f; }); }
  function rows(q){ return safe(q, {}).then(function(r){ return r && r.data || null; }); }

  /* ------------------------------------------------------------------ données */
  var C = { uid:null, at:0, v:null, wait:null, k:null, box:null, A:null, key:'', html:'' };
  function load(){
    var uid = me(); if(!uid) return Promise.resolve(null);
    if(C.uid !== uid){ C.uid = uid; C.at = 0; C.v = null; C.k = null; C.wait = null; }
    if(C.wait) return C.wait; if(C.v && Date.now() - C.at < 3e5) return Promise.resolve(C.v);
    var p = prof(), cour = p.is_courier || p.role === 'admin';
    return (C.wait = Promise.all([
      w.CUFrameInfo ? safe(w.CUFrameInfo.load(!!C.v), null) : null, w.CUAch ? w.CUAch.load(uid) : null, w.CUKit && w.CUKit.explorer ? w.CUKit.explorer(uid) : 0,
      cour ? safe(fetchCourierCareerStats(uid), null) : null, rows(sb.from('marketplace_shops').select('id,shop_name,logo_url,theme_color,texture,frame').eq('id', uid).maybeSingle()),
      w.CUKit && w.CUKit.jobStats ? safe(w.CUKit.jobStats(uid), {}) : {}
    ]).then(function(r){
      C.wait = null; if(me() !== uid) return null; var b = r[0], m = b && b.uid === uid && b.me || {}, js = r[5] && r[5].data || {};
      C.at = Date.now(); return (C.v = { uid:uid, base:b, me:!!(b && b.me), ach:r[1] || { seller:new Set(), courier:new Set(), jobber:new Set(), explorer:new Set() }, shop:r[4], cour:!!cour,
        n:{ sales:m.sales || 0, ups:m.ups || 0, jobs:m.jobs != null ? m.jobs : (js.validated || 0) + (js.completed || 0), done:js.validated || 0, cour:r[3] && r[3].deliveries || 0, places:+r[2] || 0 } });
    }).catch(function(e){ C.wait = null; console.warn('carrière', e); return C.v; }));
  }
  var CNT = { jobber:'jobs', courier:'cour', seller:'sales', explorer:'places' };
  // ce qui se compte : clé du succès → [compteur, objectif]
  var GOAL = { first_sale:['sales', 1], five_sales:['sales', 5], first_delivery:['cour', 1], five_deliveries:['cour', 5], veteran:['cour', 20], j_first:['done', 1], j_five:['done', 5], j_twenty:['done', 20], e_first:['places', 1], e_ten:['places', 10] };
  var KIND = { seller:'ach', courier:'cach', jobber:'jach', explorer:'each' };
  function own(v, k, key){ return v.ach[k].has(key); }
  // combien de joueurs ont déjà ce succès : le plus gagné est le plus facile
  function pop(v, k, key){ return v.base && ((v.base.keys || {})[KIND[k]] || {})[key] || 0; }
  function prog(v, g){ var n = Math.min(v.n[g[0]], g[1]); return { c:g[0] === 'done' ? 'jobs' : g[0], n:n, of:g[1] }; }
  function near(a, b){ return (b.p ? b.p.n / b.p.of : 0) - (a.p ? a.p.n / a.p.of : 0) || (b.pop - a.pop) || (a.p ? a.p.of : 9) - (b.p ? b.p.of : 9); }
  function achs(v, k){
    var c = w.CUAch.careers[k]; return c.keys().filter(function(x){ return !own(v, k, x); }).map(function(x){ var g = GOAL[x]; return { k:k, key:x, p:g ? prog(v, g) : null, pop:pop(v, k, x) }; }).sort(near);
  }
  function frameOf(u){ return u.jrank || u.jach ? 'jobber' : u.crank || u.cach ? 'courier' : u.each ? 'explorer' : 'seller'; }
  function framesFor(v, k){
    return SHOP_FRAMES.filter(function(f){ var u = f.unlock; return u && (frameOf(u) === k || u.both && k === 'courier'); });
  }
  function nextFrame(v, k){
    var l = framesFor(v, k).filter(function(f){ return !w.CUFrameInfo.mine(f.unlock); }).map(function(f){
      var u = f.unlock, a = u.ach || u.cach || u.jach || u.each, g = u.jrank ? ['jobs', u.jobs] : u.crank ? ['cour', 5] : u.rank || u.sales ? ['sales', u.sales] : u.upvotes ? ['ups', u.upvotes] : GOAL[a], r = w.CUFrameInfo.rarity(f.key);
      return { f:f, a:a, p:g ? prog(v, g) : null, pop:r ? r.n : 0 };
    }).sort(near);
    return l[0] || null;
  }
  // la carrière montrée d'abord : celle où il reste le moins de chemin, parmi celles déjà commencées
  function first(v){
    var s = ls('cu-dash-car'); if(ORDER.indexOf(s) >= 0) return s;
    var l = ORDER.filter(function(k){ return v.n[CNT[k]] > 0; }).sort(function(a, b){ var x = w.CUCareer.of(a, v.n[CNT[a]]), y = w.CUCareer.of(b, v.n[CNT[b]]); return (y.next ? y.pct : -1) - (x.next ? x.pct : -1) || v.n[CNT[b]] - v.n[CNT[a]]; });
    return l[0] || 'jobber';
  }

  /* ------------------------------------------------------------------ le voyage : quatre mondes sur une courbe */
  // une courbe par carrière, pour que le changement se voie ; x, y, rayon
  var PATH = { jobber:[[90, 178], [330, 96], [610, 184], [900, 104]], courier:[[90, 108], [330, 190], [610, 96], [900, 170]], seller:[[90, 190], [330, 150], [610, 116], [900, 96]], explorer:[[90, 120], [330, 84], [610, 190], [900, 130]] }, RR = [13, 19, 27, 40];
  function curve(P){   // passe par les quatre mondes (Catmull-Rom), 24 points par tronçon
    var o = [], g = function(i){ return P[Math.max(0, Math.min(P.length - 1, i))]; };
    for(var i = 0; i < P.length - 1; i++) for(var q = i ? 1 : 0; q <= 24; q++){ var t = q / 24, a = g(i - 1), b = g(i), c = g(i + 1), e = g(i + 2); o.push([0, 1].map(function(j){ return .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t); })); }
    return o;
  }
  function along(P, u){ var s = u * 3, i = Math.min(2, Math.floor(s)); return P[Math.min(P.length - 1, Math.round(i * 24 + (s - i) * 24))]; }
  function where(n){ for(var i = 3; i > 0; i--) if(n >= AT[i]) return i === 3 ? 1 : (i + (n - AT[i]) / (AT[i + 1] - AT[i])) / 3; return n / 5 / 3; }
  var A = null, cv = null, ro = null;
  function trip(v, k){
    if(!w.CUStars) return; var host = C.box.querySelector('.dc-sky'); if(!host) return;
    if(!A){ cv = d.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); A = w.CUStars.scene(cv); if(w.ResizeObserver) ro = new ResizeObserver(view); }
    if(cv.parentNode !== host){ host.insertBefore(cv, host.firstChild); if(ro){ ro.disconnect(); ro.observe(host); } }
    var P = PATH[k], sm = host.offsetWidth < 620 ? 1.75 : 1, n = v.n[CNT[k]], tier = w.CUCareer.of(k, n).tier, pts = curve(P), W = { sys:[], moons:[], lps:[], gates:[], ship:1.25 };
    P.forEach(function(p, i){ W.moons.push({ x:p[0], y:p[1], ox:p[0] - .01, oy:p[1], or:RR[i] * 1.55 * sm, R:RR[i] * sm, P:w.CUStars.sphere(k + ' rang ' + i, 1500), spin:i, dim:i < tier ? 1.25 : .24 }); });
    for(var i = 1; i < 25; i++) if(AT.indexOf(i) < 0) W.lps.push(along(pts, where(i)));
    A.world(W, C.key !== ''); view(); A.route(pts);
    var to = where(n), from = C.go == null ? 0 : C.go, t0 = performance.now(); C.go = to; cancelAnimationFrame(C.raf);
    if(w.CUDots.reduced) A.prog(to); else (function run(now){ var e = Math.max(0, Math.min(1, (now - t0 - 300) / 1500)); e = 1 - Math.pow(1 - e, 3); A.prog(from + (to - from) * e); if(e < 1) C.raf = requestAnimationFrame(run); })(t0);
  }
  function view(){
    if(!A || !cv.offsetWidth) return; var small = cv.offsetWidth < 620, r = cv.offsetHeight / cv.offsetWidth, x0 = small ? -14 : 20, wd = small ? 1030 : 960, h = wd * r, z = { x:x0, y:(small ? 150 : 158) - h / 2, w:wd, h:h }, s = cv.offsetWidth / wd; A.view(z);
    [].forEach.call(C.box.querySelectorAll('.dc-w'), function(b, i){ var p = PATH[C.k][i]; b.style.transform = 'translate(' + ((p[0] - z.x) * s).toFixed(1) + 'px,' + ((p[1] - z.y) * s).toFixed(1) + 'px)'; b.style.setProperty('--r', (Math.max(2.4, RR[i] * s * (small ? 1.75 : 1)) * 1.6).toFixed(1) + 'px'); });
  }

  /* ------------------------------------------------------------------ rendu */
  function dots(p, big){ if(!p || p.of < 2) return ''; var n = Math.min(p.of, 25), on = Math.round(p.n / p.of * n), h = ''; for(var i = 0; i < n; i++) h += '<i' + (i < on ? ' class="on"' : '') + ' style="--i:' + i + '"></i>'; return '<span class="dc-dots' + (big ? ' is-l' : '') + '" role="img" aria-label="' + p.n + ' / ' + p.of + '">' + h + '<b>' + p.n + '/' + p.of + '</b></span>'; }
  function ftitle(f){ var n = w.CUFrameInfo.name(f.key); return fill(T().frame, { n:n }); }
  function html(v){
    var t = T(), K = w.CUCareer, U = K.TXT[L()], k = C.k, n = v.n[CNT[k]], R = K.of(k, n), lb = function(x){ return K.label(x, L()); }, unit = function(x){ return x === 1 ? U.unit1[k] : U.unit[k]; };
    var off = k === 'courier' && !v.cour, pend = off && prof().courier_request === 'pending', c = w.CUAch.careers[k], sum = c.keys(), got = sum.filter(function(x){ return own(v, k, x); }).length;
    var miss = R.next ? R.nextAt - n : 0, keys = { jobber:['freelancer', 'mercenary', 'veteran', 'legend'], explorer:['scout', 'pathfinder', 'cartographer', 'pioneer'], courier:['rookie', 'junior', 'senior', 'master'], seller:['novice', 'trader', 'merchant', 'tycoon'] }[k];
    var act = off ? (pend ? '<span class="dc-note">' + esc(t.wait) + '</span>' : '<button type="button" class="btn p" data-cp="apply">' + esc(t.be) + '</button>') : '<button type="button" class="btn p" data-dc="go">' + esc(t.go[k]) + '</button>';
    var F = v.me ? nextFrame(v, k) : null, l = achs(v, k).filter(function(x){ return !F || F.a !== x.key; }).slice(0, 3), s = v.shop || {}, pic = s.logo_url || prof().avatar_url;
    var tabs = '<div class="dc-tabs" role="tablist">' + ORDER.map(function(x){ var r = K.of(x, v.n[CNT[x]]); return '<button type="button" role="tab" aria-selected="' + (x === k) + '" data-dc="tab" data-v="' + x + '">' + w.CUDots.icon(K.svg(x, r.tier)) + '<span><small>' + esc(U[x]) + '</small><b>' + esc(lb(r.key)) + '</b></span></button>'; }).join('') + '</div>';
    var fr = !v.me ? '' : F ? '<button type="button" class="dc-fr" data-dc="frame" data-v="' + esc(F.f.key) + '" data-a="' + esc(F.a || '') + '"><span class="cu-ph-cover shop-texture-host dc-cv"><span class="shop-texture-layer"></span></span><span class="dc-lg">' + (pic ? '<img src="' + esc(pic) + '" alt="" loading="lazy">' : esc(String(s.shop_name || prof().rsi_handle || prof().discord_username || '?').charAt(0).toUpperCase())) + '</span>' +
        '<span class="dc-ft"><small>' + esc(t.nf) + '</small><b>' + esc(ftitle(F.f)) + '</b><span>' + esc(F.a ? c.desc(F.a) || unlockRuleText(F.f.unlock) : many(t.need[F.p.c], F.p.of)) + '</span>' + dots(F.p, 1) + '<em>' + esc(F.pop ? F.pop === 1 ? t.rar1 : fill(t.rar, { n:F.pop }) : t.rar0) + '</em></span></button>'
      : '<div class="dc-fr is-all"><cu-pt k="medal" live></cu-pt><span class="dc-ft"><b>' + esc(t.all) + '</b><span>' + esc(t.allS) + '</span><button type="button" class="hz-lnk" data-act="custom">' + esc(t.wear) + '</button></span></div>';
    var ac = l.length ? l.map(function(x, i){ var rw = c.reward(x.key)[0]; return '<button type="button" class="dc-ac" data-dc="ach" data-v="' + esc(x.key) + '" style="--i:' + i + '">' + w.CUDots.icon(c.icon(x.key)) + '<span><b>' + esc(c.name(x.key)) + '</b><span>' + esc(c.desc(x.key)) + '</span>' + dots(x.p) + (rw ? '<em>' + esc(fill(t.gives, { n:w.CUFrameInfo.name(rw.key) })) + '</em>' : '') + '</span></button>'; }).join('') : '<p class="dc-none">' + esc(t.done) + '</p>';
    return '<header class="dc-h"><h2>' + esc(t.t) + '</h2>' + tabs + '</header>' +
      '<div class="dc-now"><div><h3>' + esc(lb(R.key)) + '</h3><p>' + esc(R.next ? fill(t.left[miss > 1 ? 1 : 0], { n:miss, u:unit(miss), r:lb(R.next) }) : t.max) + '</p></div>' + act + '</div>' +
      '<div class="dc-sky">' + keys.map(function(x, i){ return '<div class="dc-w' + (i < R.tier ? ' on' : '') + (i === R.tier - 1 ? ' is-now' : '') + '"><b>' + esc(lb(x)) + '</b><small>' + esc(i ? fill(t.at, { n:AT[i], u:U.unit[k] }) : t.start) + '</small></div>'; }).join('') + '</div>' +
      '<div class="dc-rw">' + fr + '<section class="dc-as"><header><h3>' + esc(t.na) + '</h3><button type="button" class="hz-lnk" data-dc="all">' + esc(t.see) + '</button><span>' + esc(fill(t.got, { n:got, t:sum.length })) + '</span></header>' + ac + '</section></div>';
  }
  function paint(v){
    var b = C.box; if(!b || !v || !w.CUCareer || !w.CUAch || !w.CUFrameInfo || !w.CUDots) return; if(!C.k) C.k = first(v);
    var h = html(v), key = C.k + L(); if(h === C.html && b.firstChild) return;
    var focus = d.activeElement && b.contains(d.activeElement) && d.activeElement.getAttribute('data-v'), sky = cv && cv.parentNode; C.html = h; if(sky) sky.removeChild(cv);
    [].forEach.call(b.querySelectorAll('.dc-cv'), function(x){ try{ applyShopFrame(x, 'none'); if(x.__ro) x.__ro.disconnect(); }catch(e){} });
    b.innerHTML = h; b.hidden = false; trip(v, C.k); C.key = key;
    var c = b.querySelector('.dc-cv'), f = b.querySelector('.dc-fr[data-v]'), s = v.shop || {}; if(c && w.CUProfile){ if(/^#[0-9a-f]{3,8}$/i.test(s.theme_color || '')) f.style.setProperty('--fa', s.theme_color); w.CUProfile.cover(c, s.texture || 'none', f.getAttribute('data-v')); }
    if(focus){ var q = b.querySelector('[data-v="' + focus + '"]'); if(q) q.focus({ preventScroll:true }); }
  }
  function onClick(e){
    var b = e.target.closest('[data-dc]'); if(!b) return; var a = b.getAttribute('data-dc'), x = b.getAttribute('data-v'), v = C.v; e.stopPropagation(); if(!v) return;
    if(a === 'tab'){ if(x === C.k) return; C.k = x; ls('cu-dash-car', x); paint(v); }
    else if(a === 'go'){ if(C.k === 'jobber') w.CU.go('jobs'); else if(C.k === 'courier'){ if(w.CUJobs && w.CUJobs.courier) w.CUJobs.courier(); } else if(C.k === 'seller'){ try{ openSellerCreateOption('listing'); }catch(er){} } else w.CU.go('map'); }
    else if(a === 'ach' || a === 'all') w.CUAch.openDetail(v.ach, C.k, x || undefined);
    else if(a === 'frame'){ var k = b.getAttribute('data-a'); if(k) w.CUAch.openDetail(v.ach, C.k, k); else w.CU.go('company'); }
  }
  function onKey(e){ var b = e.target.closest('.dc-tabs [data-v]'); if(!b || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return; var i = ORDER.indexOf(C.k) + (e.key === 'ArrowRight' ? 1 : 3); e.preventDefault(); C.k = ORDER[i % 4]; ls('cu-dash-car', C.k); paint(C.v); var n = C.box.querySelector('.dc-tabs [data-v="' + C.k + '"]'); if(n) n.focus({ preventScroll:true }); }
  // nouveau rang : la médaille en points, une fois (la première lecture sur cet appareil sert de repère). L'overlay a ses propres alertes.
  function rankUp(v){
    if(!v.me || !w.CUCareer || d.documentElement.classList.contains('cu-ovengine')) return;
    var k = 'cu-ranks:' + v.uid, old = null, now = {}, up = null, save = function(){ ls(k, JSON.stringify(now)); };
    ORDER.forEach(function(c){ now[c] = w.CUCareer.of(c, v.n[CNT[c]]).tier; });
    try{ old = JSON.parse(ls(k)); }catch(e){}
    if(!old){ save(); return; } ORDER.forEach(function(c){ if(now[c] > (old[c] || 1)) up = c; }); if(!up){ if(JSON.stringify(old) !== JSON.stringify(now)) save(); return; }
    var P = w.CUPts; if(!P || P.busy() || d.hidden || (w.CUStart && w.CUStart.due()) || d.querySelector('.cu-tv, .cu-jmodal, .cu-rs, .cu-dlg, .modal-overlay:not([hidden])')) return;   // pas le moment : on réessaie au prochain passage
    save(); var en = L() === 'en', n = v.n[CNT[up]];
    P.play({ obj:'medal', long:1, t:en ? 'New rank' : 'Nouveau rang', s:(en ? 'You are now ' : 'Tu passes ') + w.CUCareer.TXT[L()][up] + ' ' + w.CUCareer.label(w.CUCareer.of(up, n).key, L()), land:['.spx.sp-nav [data-go="company"]', '.sp-main .hz-holo'] });
  }
  function career(box){
    if(C.box !== box){ C.box = box; C.html = ''; box.classList.add('dc'); box.hidden = true; box.addEventListener('click', onClick); box.addEventListener('keydown', onKey); }
    if(C.v && C.uid === me()) paint(C.v); load().then(function(v){ if(v){ paint(v); rankUp(v); } });
  }

  /* ------------------------------------------------------------------ l'overlay : une fenêtre de points au-dessus d'un cockpit */
  var UW = 480, UH = 300, SETS = null;
  function raster(fn, st){ st = st || 3.4; var c = d.createElement('canvas'); c.width = UW; c.height = UH; var g = c.getContext('2d', { willReadFrequently:true }); fn(g); var D = g.getImageData(0, 0, UW, UH).data, P = [], r = 0; for(var y = 1.5; y < UH; y += st * .91, r ^= 1) for(var x = r ? st : st / 2; x < UW; x += st){ var i = ((y | 0) * UW + (x | 0)) * 4; if(D[i + 3] > 110) P.push([x, y, D[i] > 128 ? 0 : D[i + 1] > 128 ? 1 : 4]); } return P; }
  function sets(){
    if(SETS) return SETS; var A0 = '#f00', I = '#0f0', K = '#00f', box = function(g, c, x, y, a, b, lw){ g.strokeStyle = c; g.lineWidth = lw || 3; g.strokeRect(x, y, a, b); }, bar = function(g, c, x, y, a, b){ g.fillStyle = c; g.fillRect(x, y, a, b || 5); };
    SETS = {
      pill:raster(function(g){ box(g, A0, 330, 18, 132, 26); for(var i = 0; i < 3; i++){ bar(g, I, 362 + i * 32, 28, 18, 6); } g.fillStyle = A0; g.beginPath(); g.arc(346, 31, 6, 0, 7); g.fill(); }),
      win:raster(function(g){ box(g, A0, 42, 26, 396, 236); bar(g, A0, 42, 50, 396, 3); g.fillStyle = A0; g.beginPath(); g.arc(58, 38, 6, 0, 7); g.fill(); bar(g, I, 74, 35, 60, 6); [0, 1, 2].forEach(function(i){ bar(g, i ? I : A0, 250 + i * 60, 35, 44, 6); });
        bar(g, A0, 118, 52, 3, 210); for(var i = 0; i < 6; i++) bar(g, i === 1 ? A0 : I, 56, 68 + i * 24, i === 1 ? 52 : 38 + i % 3 * 6, 6); bar(g, I, 138, 70, 112, 13); bar(g, I, 138, 90, 78, 13); bar(g, A0, 138, 114, 64, 8); box(g, A0, 138, 214, 96, 26, 3); bar(g, A0, 150, 224, 72, 6);
        g.strokeStyle = A0; g.lineWidth = 3; g.beginPath(); g.moveTo(290, 208); g.quadraticCurveTo(320, 100, 402, 104); g.stroke(); g.fillStyle = I; g.beginPath(); g.arc(290, 208, 12, 0, 7); g.arc(402, 104, 9, 0, 7); g.fill(); bar(g, I, 138, 140, 96, 5); bar(g, I, 138, 154, 74, 5); }),
      card:raster(function(g){ box(g, A0, 330, 18, 132, 26); for(var i = 0; i < 3; i++) bar(g, I, 362 + i * 32, 28, 18, 6); g.fillStyle = A0; g.beginPath(); g.arc(346, 31, 6, 0, 7); g.fill();
        box(g, K, 20, 60, 190, 74); bar(g, K, 20, 60, 6, 74); g.strokeStyle = K; g.lineWidth = 6; g.beginPath(); g.moveTo(44, 98); g.lineTo(54, 109); g.lineTo(74, 86); g.stroke(); bar(g, I, 90, 82, 98, 9); bar(g, I, 90, 100, 66, 5); bar(g, K, 26, 128, 120, 5); }),
      keys:raster(function(g){ box(g, A0, 156, 236, 68, 42, 3); box(g, A0, 256, 236, 68, 42, 3); bar(g, A0, 236, 255, 9, 3); bar(g, A0, 239, 252, 3, 9); g.fillStyle = I; g.font = '600 26px sans-serif'; g.textAlign = 'center'; g.fillText('Alt', 190, 267); g.fillText('F6', 290, 267); }, 2.3)
    };
    return SETS;
  }
  function ez(e){ e = e < 0 ? 0 : e > 1 ? 1 : e; return e < .5 ? 4 * e * e * e : 1 - Math.pow(-2 * e + 2, 3) / 2; }
  var RND = (function(){ var s = 11, a = []; for(var i = 0; i < 3000; i++) a.push((s = s * 16807 % 2147483647) / 2147483647); return a; })(), CYC = 11;
  // déroulé d'un tour : pastille → Alt+F6 → la fenêtre → Alt+F6 → pastille, puis une alerte de job
  var STEP = [[0, 'pill'], [2.2, 'win'], [6.6, 'pill'], [7.6, 'card'], [10.3, 'pill']];
  function drawOv(o){
    var S = sets(), W = o.W, H = o.H, s = Math.min(W / UW, H / UH) * .98, X = (W - UW * s) / 2, Y = (H - UH * s) / 2, T0 = o.still ? 4.5 : o.T % CYC, i, p, q, e, cx = W * .5, cy = H * .46, sway = Math.sin(o.T * .5) * 3;
    // le jeu, derrière : étoiles qui filent, un astre, les montants du cockpit
    for(i = 0; i < 150; i++){ var z = (RND[i] - o.T * .035 * (.4 + RND[i + 200]) % 1 + 2) % 1 * .95 + .05, x = cx + (RND[i + 400] * 2 - 1) * W * .3 / z, y = cy + (RND[i + 600] * 2 - 1) * W * .22 / z; if(x > 0 && y > 0 && x < W && y < H) o.put(i % 3 ? 1 : 0, x, y, 1 + (1 - z), (1 - z) * .6); }
    if(w.CUStars){ var P = w.CUStars.sphere('pyro v', 1500), R = H * .5, a = o.T * .07, ca = Math.cos(a), sa = Math.sin(a), px = W * .73 + sway, py = H * .7 + sway * .4; for(i = 0; i < P.length; i++){ p = P[i]; var zz = -p[0] * sa + p[2] * ca; if(zz > 0) continue; var xx = p[0] * ca + p[2] * sa, x2 = xx * .92 - p[1] * .38, y2 = xx * .38 + p[1] * .92, li = Math.max(.08, -x2 * .6 - y2 * .5 - zz * .5); o.put(0, px + x2 * R, py + y2 * R, 1.5, p[3] * li * .62); } }
    [[.02, 0, .17, 1], [.98, 0, .83, 1], [.17, .97, .83, .97]].forEach(function(l, j){ for(i = 0; i < 90; i++){ q = i / 89; o.put(0, (l[0] + (l[2] - l[0]) * q) * W + sway * .5, (l[1] + (l[3] - l[1]) * q) * H + (j === 2 ? -Math.sin(q * 3.14) * H * .05 : 0), 1.5, .34); } });
    // la fenêtre : les mêmes points passent de l'une à l'autre
    for(var k = 0; k < STEP.length - 1 && T0 >= STEP[k + 1][0]; k++); var B0 = S[STEP[k][1]], A1 = S[STEP[(k + STEP.length - 1) % STEP.length][1]], t = o.still ? 9 : T0 - STEP[k][0], N = 1900;
    var kt = T0 > 1 && T0 < 2.7 ? T0 - 1 : T0 > 5.6 && T0 < 7.1 ? T0 - 5.6 : -1;
    for(i = 0; i < N; i++){ var b = B0[Math.floor(i / N * B0.length) % B0.length], f = A1[Math.floor(i / N * A1.length) % A1.length]; e = ez((t - RND[i] * .35) / .75); var fl = Math.sin(e * 3.14) * 26 * (RND[i + 700] - .5), dup = i % Math.max(1, Math.floor(N / B0.length)) && e >= 1; if(dup || kt > 0 && e >= 1 && b[1] > 230 && b[0] > 150 && b[0] < 330) continue; o.put(e > .6 ? b[2] : f[2], X + (f[0] + (b[0] - f[0]) * e + fl) * s, Y + (f[1] + (b[1] - f[1]) * e + fl * .6) * s, 2 * Math.max(.8, s), .92); }
    // les touches, juste avant chaque bascule
    if(kt >= 0 && !o.still){ var al = Math.min(1, kt * 4, (1.6 - kt) * 5), dn = kt > .85 && kt < 1.15 ? 1 : 0; S.keys.forEach(function(p){ o.put(p[2], X + p[0] * s, Y + (p[1] + dn * 4) * s, 1.5 * Math.max(.8, s), al * (dn ? 1 : .85)); }); }
    // dans la fenêtre, un vaisseau suit la route
    if((STEP[k][1] === 'win') && t > 1.1){ var u = o.still ? .5 : (t - 1.1) / 3.2 % 1, v = 1 - u; x = v * v * 290 + 2 * v * u * 320 + u * u * 402; y = v * v * 208 + 2 * v * u * 100 + u * u * 104; for(i = 0; i < 26; i++) o.put(1, X + (x + (RND[i] - .5) * 9) * s, Y + (y + (RND[i + 50] - .5) * 9) * s, 2.2, 1); }
  }
  function hasOv(){ if(w.cuOverlayActive) ls('cu-ov-has', '1'); return OVL || ls('cu-ov-has') === '1'; }
  var OB = { box:null, L:'', E:null };
  function overlay(box){
    if(hasOv() || !w.CUDots || !w.CUDots.loop){ if(OB.E){ OB.E.stop(); OB.E = null; } box.innerHTML = ''; box.hidden = true; OB.L = ''; return false; }
    var t = T().ov, pc = !/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent); if(OB.box === box && OB.L === L()) return true;
    if(OB.E) OB.E.stop(); OB.box = box; OB.L = L(); box.hidden = false; box.className = 'do';
    box.innerHTML = '<div class="do-cv" aria-hidden="true"><canvas></canvas></div><div class="do-tx"><h2>' + esc(t.t) + '</h2><p>' + esc(t.s) + '</p><div class="do-b">' +
      (pc ? '<a class="btn p" href="' + STORE + '" target="_blank" rel="noopener">' + esc(t.b) + '</a><button type="button" class="hz-lnk" data-do="see">' + esc(t.b2) + '</button>' : '<button type="button" class="btn p" data-do="see">' + esc(t.b2) + '</button>') + '</div><small>' + esc(pc ? t.m : t.mob) + ' <button type="button" data-do="x">' + esc(t.x) + '</button></small></div>';
    if(!box.__do){ box.__do = 1; box.addEventListener('click', function(e){ var b = e.target.closest('[data-do]'); if(!b) return; e.stopPropagation(); if(b.getAttribute('data-do') === 'see'){ w.CU.go('ingame'); return; } ls('cu-ov-has', '1'); try{ toastShow(T().ov.ok); }catch(er){} overlay(box); box.dispatchEvent(new CustomEvent('cu-dash', { bubbles:true })); }); }
    OB.E = w.CUDots.loop(box.querySelector('canvas'), drawOv); return true;
  }
  w.CUDash = { career:career, overlay:overlay, stale:function(){ C.at = 0; } };
})();
