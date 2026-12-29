/* =====================================================================
   COURIERS UNITED · La carte d'un joueur au survol de son pseudo (souris seulement)
   Sa bannière avec son cadre animé, son logo, son shop, comment ce cadre se gagne et combien de joueurs l'ont (cu-frames.js).
   Elle marche partout où un pseudo mène à un shop : liste des joueurs en ligne, vendeurs du Market, classement, fiches.
   Rien à brancher : l'identifiant est lu sur le lien lui-même (openPublicProfile, openSellerShop, data-act="shop:…", data-peek="…").
   Données : une seule lecture pour toute la liste des joueurs en ligne, gardée 5 minutes. Styles : cu-ui.css, section « CARTE JOUEUR ».
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, ID = '[0-9a-f]{8}-[0-9a-f-]{27}', C = {}, box = null, cur = null, at = null, tIn = 0, tOut = 0, KEEP = 3e5;
  var FINE = w.matchMedia ? w.matchMedia('(hover:hover) and (pointer:fine)') : { matches:false };
  var LINK = '[data-peek], [data-j="profile"][data-u], [data-og="prof"][data-id], [data-rk="who"][data-v], [data-act^="shop:"], [onclick*="openPublicProfile("], [onclick*="openSellerShop("]', RE = new RegExp('(?:openPublicProfile|openSellerShop)\\(\'(' + ID + ')\'\\)|^shop:(' + ID + ')$|^(' + ID + ')$', 'i');
  var TX = { fr:{ frame:'Cadre {n}', none:'Pas encore de cadre animé', noShop:'Pas encore de shop' }, en:{ frame:'{n} frame', none:'No animated frame yet', noShop:'No shop yet' } };
  function tx(){ return TX[w.CU && w.CU.lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }

  function idOf(el){ var m = RE.exec(el.getAttribute('data-peek') || el.getAttribute('data-u') || el.getAttribute('data-id') || el.getAttribute('data-v') || el.getAttribute('data-act') || el.getAttribute('onclick') || ''); return m ? (m[1] || m[2] || m[3]).toLowerCase() : null; }
  // le lien survolé ; dans la liste des joueurs en ligne, toute la ligne compte. Une carte de shop ou le podium montre déjà son cadre : on n'ajoute rien.
  function target(n){
    if(!n || !n.closest || n.closest('#cuPeek, .sd-card, .ol-msg, .lr-p')) return null;
    var row = n.closest('.ol-row'), a = row ? row.querySelector(LINK) : n.closest(LINK), id = a && idOf(a); return id ? { id:id, el:row || a } : null;
  }

  /* ---------- données ---------- */
  function fresh(id){ var c = C[id]; return c && Date.now() - c.at < KEEP ? c : null; }
  function read(ids){
    ids = ids.filter(function(i, k){ return !fresh(i) && ids.indexOf(i) === k; }); if(!ids.length) return;
    if(w.CUFrameInfo) w.CUFrameInfo.load();   // la rareté, gardée 10 minutes
    var p = Promise.all([
      sb.from('marketplace_shops').select('id,shop_name,logo_url,theme_color,texture,frame').in('id', ids),
      sb.from('profiles').select('id,rsi_handle,discord_username,avatar_url,ship_class,ship_name').in('id', ids)
    ]).then(function(r){
      if(r[0].error || r[1].error) throw r[0].error || r[1].error; var S = {}, P = {}; r[0].data.forEach(function(x){ S[x.id] = x; }); r[1].data.forEach(function(x){ P[x.id] = x; });
      ids.forEach(function(i){ C[i] = { at:Date.now(), shop:S[i] || null, prof:P[i] || null }; });
    }).catch(function(e){ console.warn('peek', e); ids.forEach(function(i){ delete C[i]; }); });
    ids.forEach(function(i){ C[i] = { at:Date.now(), wait:p }; });
  }

  /* ---------- la carte ---------- */
  function frameLine(key){
    var t = tx(), f = null; try{ f = key && key !== 'none' ? frameDef(key) : null; }catch(e){} if(!f) return '<p class="pk-fr is-no">' + esc(t.none) + '</p>';
    var n = '', how = '', ra = w.CUFrameInfo ? w.CUFrameInfo.text(key) : ''; try{ n = T[LANG][f.nameKey] || f.key; how = f.unlock ? unlockRuleText(f.unlock) : ''; }catch(e){}
    return '<p class="pk-fr"><b>' + esc(t.frame.replace('{n}', function(){ return n || f.key; })) + '</b>' + (ra ? '<em>' + esc(ra) + '</em>' : '') + (how ? '<span>' + esc(how) + '</span>' : '') + '</p>';
  }
  function paint(id, el){
    var c = C[id]; if(!c || c.wait || !c.prof && !c.shop) return; var s = c.shop, p = c.prof || {}, t = tx(), hd = p.rsi_handle || p.discord_username || '', name = s && s.shop_name || hd || '—', pic = s && s.logo_url || p.avatar_url, ship = [p.ship_name, p.ship_class].filter(Boolean).join(' · ');
    drop(); box = d.createElement('div'); box.id = 'cuPeek'; box.className = 'cu-pk' + (s && s.frame && s.frame !== 'none' ? '' : ' is-low'); box.setAttribute('role', 'tooltip'); if(s && /^#[0-9a-f]{3,8}$/i.test(s.theme_color || '')) box.style.setProperty('--accent', s.theme_color);
    box.innerHTML = '<div class="cu-ph-cover pk-cv shop-texture-host"><div class="shop-texture-layer"></div></div><div class="pk-b"><div class="pk-lg">' + (pic ? '<img src="' + esc(pic) + '" alt="" decoding="async">' : '<span>' + esc(name.charAt(0).toUpperCase()) + '</span>') + '</div>' +
      '<b class="pk-n">' + esc(name) + '</b><span class="pk-h">' + esc([s && hd && hd !== name ? '@' + hd : '', s ? '' : t.noShop, ship].filter(Boolean).join(' · ')) + '</span>' + (s ? frameLine(s.frame) : '') + '</div>';
    d.body.appendChild(box); cur = id; at = el; place();
    if(w.CUProfile) w.CUProfile.cover(box.firstChild, s && s.texture || 'none', s && s.frame || 'none');
  }
  // à côté du pseudo : à gauche ou à droite pour la liste des joueurs (contre le bord), sinon dessus ou dessous
  function place(){
    var r = at.getBoundingClientRect(), W = box.offsetWidth, H = box.offsetHeight, G = 12, x, y, side = at.closest('#onlinePanel');
    if(side){ r = side.getBoundingClientRect(); x = r.left - W - G >= 8 ? r.left - W - G : r.right + G; y = at.getBoundingClientRect().top - 60; }
    else { x = r.left; y = r.bottom + G + H <= innerHeight - 8 ? r.bottom + G : r.top - H - G; }
    box.style.left = Math.max(8, Math.min(innerWidth - W - 8, x)) + 'px'; box.style.top = Math.max(8, Math.min(innerHeight - H - 8, y)) + 'px';
  }
  function drop(){ if(!box) return; var b = box; try{ applyShopFrame(b.firstChild, 'none'); }catch(e){} b.remove(); box = null; cur = at = null; }
  function hide(){ clearTimeout(tIn); clearTimeout(tOut); drop(); }

  function enter(g){
    clearTimeout(tOut); if(box && cur === g.id && at === g.el) return; clearTimeout(tIn); read([g.id]);
    tIn = setTimeout(function(){ var c = C[g.id], go = function(){ if(want && want.el === g.el && g.el.isConnected) paint(g.id, g.el); }; if(c && c.wait) c.wait.then(go); else go(); }, box ? 60 : 260);   // une carte déjà ouverte : on passe tout de suite à la suivante
  }
  var want = null;
  d.addEventListener('pointerover', function(e){
    if(e.pointerType !== 'mouse' || !FINE.matches) return; var g = target(e.target);
    if(!g){ if(want){ want = null; clearTimeout(tIn); clearTimeout(tOut); tOut = setTimeout(drop, 120); } return; }
    if(want && want.el === g.el){ clearTimeout(tOut); return; } want = g; enter(g);
  });
  d.addEventListener('pointerdown', function(){ want = null; hide(); }, true); d.addEventListener('scroll', function(){ if(box || want){ want = null; hide(); } }, true);
  d.addEventListener('keydown', function(e){ if(e.key === 'Escape') hide(); }); w.addEventListener('blur', hide); d.documentElement.addEventListener('mouseleave', function(){ want = null; hide(); });
  // la liste s'ouvre : tous ses shops en une seule lecture, la première carte est donc immédiate
  function watch(){ var b = d.getElementById('olBody'); if(!b || !w.MutationObserver) return; new MutationObserver(function(){ if(at && !at.isConnected) hide(); if(!FINE.matches) return; read([].map.call(b.querySelectorAll(LINK), idOf).filter(Boolean).slice(0, 100)); }).observe(b, { childList:true }); }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', watch); else watch();
  w.CUPeek = { hide:hide, forget:function(id){ delete C[id]; } };
})();
