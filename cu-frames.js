/* =====================================================================
   COURIERS UNITED · Les cadres animés : leur rareté, et le moment où on en gagne un
   - Rareté : « 3 joueurs sur 113 l'ont gagné ». Comptée en base (frame_base, sql/2026-12-29-cadres.sql) à partir des vrais déblocages,
     jamais de ce qui est porté (un admin peut porter un cadre sans l'avoir gagné). Les règles restent dans SHOP_FRAMES : un nouveau cadre suit tout seul.
   - Le moment : la médaille en points éclate et devient la bannière, puis « Le porter ». Une fois par cadre.
     Première fois sur un appareil : rien n'est rejoué, sauf si le joueur a gagné des cadres et n'en porte aucun (le plus rare lui est alors proposé, une fois).
     Jamais dans l'overlay, ni par-dessus un parcours, une fenêtre ou une saisie : on attend.
   API : window.CUFrameInfo = { load(), rarity(key), text(key), short(key), name(key), mine(règle), check(force), open(keys, info) }. Styles : cu-ui.css, section « CADRE GAGNÉ ».
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, B = null, at = 0, wait = null, bad = 0, on = false, queue = null, timer = 0;
  var TX = {
    fr:{ one:'1 joueur sur {t} l\'a gagné', many:'{n} joueurs sur {t} l\'ont gagné', me1:'Tu es le seul à l\'avoir, sur {t} joueurs', me:'{n} joueurs sur {t} l\'ont, dont toi', sh:'{n} sur {t}',
      k:'Cadre gagné', kn:'{n} cadres gagnés', old:'Gagné, jamais porté', wear:'Le porter', later:'Plus tard', mk:'Créer mon shop pour le porter', ok:'Il est sur ta bannière', okS:'Tous les joueurs le voient.', err:'Ça n\'est pas passé, réessaie.', pick:'Tes cadres' },
    en:{ one:'1 player out of {t} has earned it', many:'{n} players out of {t} have earned it', me1:'You are the only one with it, out of {t} players', me:'{n} players out of {t} have it, you included', sh:'{n} of {t}',
      k:'Frame earned', kn:'{n} frames earned', old:'Earned, never worn', wear:'Wear it', later:'Later', mk:'Create my shop to wear it', ok:'It\'s on your banner', okS:'Every player can see it.', err:'It did not go through, try again.', pick:'Your frames' } };
  function tx(){ try{ return TX[LANG === 'en' ? 'en' : 'fr']; }catch(e){ return TX.fr; } }
  function put(s, n, t){ return s.replace('{n}', n).replace('{t}', t); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function def(k){ try{ return k && k !== 'none' ? frameDef(k) || null : null; }catch(e){ return null; } }
  function name(k){ var f = def(k); try{ return f ? T[LANG][f.nameKey] || k : ''; }catch(e){ return k; } }

  /* ---------- les chiffres ---------- */
  function load(force){
    if(wait) return wait; if(B && !force && Date.now() - at < 6e5) return Promise.resolve(B); if(Date.now() < bad) return Promise.resolve(B);
    var u = me(); wait = Promise.resolve(sb.rpc('frame_base')).then(function(r){ if(!r || r.error || !r.data || !r.data.keys) throw r && r.error || 'vide'; B = r.data; B.uid = u; at = Date.now(); return B; })
      .catch(function(e){ console.warn('cadres', e && e.message || e); bad = Date.now() + 3e5; return B; }).then(function(x){ wait = null; return x; });
    return wait;
  }
  function atLeast(h, min){ return Object.keys(h || {}).reduce(function(s, k){ return +k >= min ? s + h[k] : s; }, 0); }
  function count(r){
    if(!B || !r) return null; var K = function(k, v){ return (B.keys[k] || {})[v] || 0; };
    return r.jrank ? atLeast(B.jobs, r.jobs) : r.rank || r.sales ? atLeast(B.sales, r.sales) : r.upvotes ? atLeast(B.ups, r.upvotes) : r.ach ? K(r.both ? 'both' : 'ach', r.ach) : r.cach ? K('cach', r.cach) : r.crank ? K('crank', r.crank) : r.jach ? K('jach', r.jach) : r.each ? K('each', r.each) : null;
  }
  // mêmes règles que unlockRuleMet, sans le passe-droit des admins : ici, on parle de ce qui est vraiment gagné
  function mine(r){
    var m = B && B.me; if(!m || !r) return false; var K = function(k, v){ return ((m.keys || {})[k] || []).indexOf(v) >= 0; };
    return r.jrank ? m.jobs >= r.jobs : r.rank || r.sales ? m.sales >= r.sales : r.upvotes ? m.ups >= r.upvotes : r.ach ? K('ach', r.ach) || !!r.both && K('cach', r.ach) : r.cach ? K('cach', r.cach) : r.crank ? K('cach', 'five_deliveries') || K('cach', 'veteran') : r.jach ? K('jach', r.jach) : r.each ? K('each', r.each) : false;
  }
  function rarity(k){ var f = def(k), n = f && count(f.unlock); return n && B.total ? { n:n, total:Math.max(B.total, n) } : null; }   // personne ne l'a gagné : on ne dit rien
  function text(k, own){ var r = rarity(k), t = tx(); return r ? put(own ? (r.n === 1 ? t.me1 : t.me) : (r.n === 1 ? t.one : t.many), r.n, r.total) : ''; }
  function short(k){ var r = rarity(k); return r ? put(tx().sh, r.n, r.total) : ''; }
  // cadres faits d'un simple contour ou de quelques effets : la bannière montre alors le logo du joueur, flouté, derrière
  var THIN = ['drops', 'orbit', 'neon', 'flash', 'bolts', 'glitch', 'shatter'];
  function full(k){ return !!def(k) && THIN.indexOf(k) < 0; }
  function rare(a, b){ var x = rarity(a), y = rarity(b); return (x ? x.n : 1e6) - (y ? y.n : 1e6); }

  /* ---------- ai-je gagné quelque chose ? ---------- */
  function check(force){
    var u = me(); if(!u || d.documentElement.classList.contains('cu-ovengine') || queue || on) return Promise.resolve();
    return load(force).then(function(){
      if(!B || !B.me || B.uid !== u || me() !== u || queue || on) return; var K = 'cu-frames:' + u, old = null, has = SHOP_FRAMES.filter(function(f){ return f.unlock && mine(f.unlock); }).map(function(f){ return f.key; });
      try{ old = JSON.parse(localStorage.getItem(K)); }catch(e){} if(!Array.isArray(old)) old = null;
      var neu = old ? has.filter(function(k){ return old.indexOf(k) < 0; }) : has; if(!neu.length){ if(!old) save(K, has); return; }
      return sb.from('marketplace_shops').select('id,shop_name,logo_url,theme_color,texture,frame').eq('id', u).maybeSingle().then(function(r){
        if(!r || r.error || me() !== u) return; var s = r.data || null, worn = s && s.frame && s.frame !== 'none' ? s.frame : null;
        if(!old && worn){ save(K, has); return; } neu = neu.filter(function(k){ return k !== worn; }).sort(rare); if(!neu.length){ save(K, has.concat(old || [])); return; }
        queue = { uid:u, keys:neu, shop:s, old:!old, done:function(){ save(K, has.concat(old || [])); } }; since = 0; turn();
      });
    }).catch(function(e){ console.warn('cadres', e); });
  }
  function save(K, l){ try{ localStorage.setItem(K, JSON.stringify(l.filter(function(k, i){ return l.indexOf(k) === i; }))); }catch(e){} }
  var since = 0;
  function free(){
    var P = w.CUPts, a = d.activeElement; if(!P || P.busy() || d.hidden || a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a && a.isContentEditable) return false;
    if(w.CUStart && (w.CUStart.isOpen() || w.CUStart.due()) || w.CUTour && w.CUTour.due && w.CUTour.due()) return false;
    return ![].some.call(d.querySelectorAll('.cu-tv, .cu-jmodal, .cu-rs, .cu-dlg, .cu-tc-ov, .modal-overlay, .ds-fn-step, [role="dialog"][aria-modal="true"]'), function(x){ return !x.hidden && x.offsetWidth > 4 && x.offsetHeight > 4 && getComputedStyle(x).visibility !== 'hidden'; });
  }
  function turn(){   // la page doit être libre depuis un moment
    clearTimeout(timer); if(!queue) return; if(queue.uid !== me()){ queue = null; return; }
    if(free()){ if(!since) since = Date.now(); if(Date.now() - since > 1500){ var q = queue; queue = null; q.done(); open(q.keys, q); return; } } else since = 0;
    timer = setTimeout(turn, 700);
  }

  /* ---------- le moment ---------- */
  /* la bannière en points : ses couleurs si le cadre est peint (canvas), sinon son contour et une trame */
  function cardShape(cover, zone){
    var W = cover.offsetWidth, H = cover.offsetHeight, z = zone.getBoundingClientRect(), s = .335 * Math.min(z.width, z.height * 1.12), P = [], pal = [], cv = [].filter.call(cover.querySelectorAll('canvas'), function(c){ return c.width > 80 && c.offsetWidth > W * .6; })[0], D = null, gw = 170, gh = Math.max(20, Math.round(gw * H / W));
    if(cv) try{ var c = d.createElement('canvas'); c.width = gw; c.height = gh; var g = c.getContext('2d', { willReadFrequently:true }); g.drawImage(cv, 0, 0, gw, gh); D = g.getImageData(0, 0, gw, gh).data; }catch(e){ D = null; }
    var id = {}, per = 2 * (W + H), i, x, y;
    for(i = 0; i < 1100; i++){ var t = i / 1100 * per; x = t < W ? t : t < W + H ? W : t < 2 * W + H ? 2 * W + H - t : 0; y = t < W ? 0 : t < W + H ? t - W : t < 2 * W + H ? H : per - t; P.push([x, y, 0, 1]); }
    for(i = 0; i < 26000 && P.length < 5900; i++){
      x = Math.random(); y = Math.random(); var col = 0, a = .32;
      if(D){ var o = ((y * gh | 0) * gw + (x * gw | 0)) * 4, r = D[o], v = D[o + 1], b = D[o + 2], l = (r * .3 + v * .6 + b * .1) / 255 * D[o + 3] / 255; if(Math.random() > .08 + l * 1.5) continue;
        var q = (r >> 5) + ',' + (v >> 5) + ',' + (b >> 5); if(id[q] == null){ if(pal.length < 60){ id[q] = pal.length; pal.push('rgb(' + [r, v, b].map(function(n){ return Math.min(255, Math.round(n * 1.25 + 34)); }).join() + ')'); } else id[q] = -4; } col = 4 + id[q]; a = Math.min(1, .55 + l * 1.6); }
      else if(P.length > 2600) break;
      P.push([x * W, y * H, col, a]);
    }
    P.forEach(function(p){ p[0] = (p[0] - W / 2) / s; p[1] = (p[1] - H / 2) / s; });
    for(i = P.length - 1; i > 0; i--){ var j = Math.random() * (i + 1) | 0, m = P[i]; P[i] = P[j]; P[j] = m; }
    return { mas:1, flat:1, still:1, pit:0, pal:pal, dyn:function(n, o, T, now, k){ var p = P[n % P.length]; o[0] = p[0]; o[1] = p[1]; o[2] = 0; o[4] = p[2]; o[3] = p[3] * Math.max(0, Math.min(1, 2.3 - k)); } };
  }
  function open(keys, q){
    var P = w.CUPts; keys = (keys || []).filter(def).slice(0, 4); if(!P || on || !keys.length) return; q = q || {}; on = true; if(w.CUPeek) w.CUPeek.hide();
    var t = tx(), s = q.shop || null, cur = keys[0], L = P.layer('is-frame'), r = L.r, back = d.activeElement, busy = false, over = false, col = s && /^#[0-9a-f]{3,8}$/i.test(s.theme_color || '') ? s.theme_color : '', logo = s && s.logo_url || '', who = s && s.shop_name || '';
    try{ if(!who) who = profile.rsi_handle || profile.discord_username || ''; if(!logo) logo = profile.avatar_url || ''; }catch(e){}
    r.setAttribute('role', 'dialog'); r.setAttribute('aria-modal', 'true'); r.setAttribute('aria-labelledby', 'cuFwN');
    var box = d.createElement('div'); box.className = 'cu-fw'; if(col) box.style.setProperty('--accent', col);
    box.innerHTML = '<div class="fw-c"><div class="cu-ph-cover fw-cv shop-texture-host"><div class="shop-texture-layer"></div></div><div class="fw-id"><span class="fw-lg">' + (logo ? '<img src="' + esc(logo) + '" alt="" decoding="async">' : esc((who || '?').charAt(0).toUpperCase())) + '</span><b>' + esc(who) + '</b></div></div>' +
      '<div class="fw-t"><p class="fw-k">' + esc(q.old ? t.old : keys.length > 1 ? t.kn.replace('{n}', keys.length) : t.k) + '</p><h2 id="cuFwN"></h2><p class="fw-r"></p><p class="fw-h"></p>' +
      (keys.length > 1 ? '<div class="fw-l" role="group" aria-label="' + esc(t.pick) + '">' + keys.map(function(k){ return '<button type="button" data-fw="' + esc(k) + '">' + esc(name(k)) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="fw-a"><button type="button" class="btn-primary" data-fw-go>' + esc(s ? t.wear : t.mk) + '</button><button type="button" class="fw-q" data-fw-no>' + esc(t.later) + '</button></div></div>';
    r.appendChild(box); var cv = box.querySelector('.fw-cv'), go = box.querySelector('[data-fw-go]');
    function show(){ var f = def(cur), how = ''; try{ how = unlockRuleText(f.unlock); }catch(e){} box.querySelector('h2').textContent = name(cur); box.querySelector('.fw-r').textContent = text(cur, true); box.querySelector('.fw-h').textContent = how; [].forEach.call(box.querySelectorAll('[data-fw]'), function(b){ b.setAttribute('aria-pressed', b.getAttribute('data-fw') === cur); });
      if(w.CUProfile) w.CUProfile.cover(cv, s && s.texture || 'none', cur); }
    show();
    // la médaille se forme, puis ses points partent dessiner la bannière, qui s'allume dessous
    async function reveal(first){
      if(first){ L.E.go(P.shape.mascot({ free:0 }), { from:[innerWidth / 2, innerHeight * .9], dur:850 }); await P.wait(1000); if(over) return; var m = P.shape.solo('medal'); m.base = 0; m.lens = 1; m.pit = 0; L.E.go(m, { dur:800 }); await P.wait(1350); if(over) return; }
      else box.classList.remove('is-lit');
      var my = cur; if(!P.reduced){ L.E.zone(cv); L.E.go(cardShape(cv, cv), { dur:first ? 1000 : 700 }); await P.wait(first ? 1100 : 700); if(over || my !== cur) return; }
      box.classList.add('is-lit', 'is-on'); if(first) [150, 500, 1000].forEach(function(ms){ setTimeout(function(){ if(!over && !box.contains(d.activeElement)) go.focus({ preventScroll:true }); }, ms); });
    }
    function close(){ if(over) return; over = true; on = false; d.removeEventListener('keydown', key, true); r.classList.add('bye'); setTimeout(function(){ try{ applyShopFrame(cv, 'none'); }catch(e){} L.off(); }, P.reduced ? 0 : 420); try{ if(back && back.isConnected) back.focus({ preventScroll:true }); }catch(e){} }
    async function wear(){
      if(busy) return; busy = true; go.disabled = true; var u = me(), k = cur;
      if(!s){ close(); try{ await openSellerShopEdit(); selectedShopFrame = k; syncShopFramePicker(); updateShopLivePreview(); }catch(e){ console.warn(e); } return; }
      var res = null; try{ res = await sb.from('marketplace_shops').update({ frame:k }).eq('id', u).select('id'); }catch(e){ res = { error:e }; }
      if(over) return; if(!res || res.error || !res.data || !res.data.length){ busy = false; go.disabled = false; box.querySelector('.fw-h').textContent = t.err; box.querySelector('.fw-h').classList.add('is-err'); return; }
      try{ if(w.CUPeek) w.CUPeek.forget(u); if(w.CUProfile) w.CUProfile.invalidate(u); if(w.CURankShops) w.CURankShops(u); }catch(e){}
      box.classList.add('is-ok'); box.querySelector('.fw-k').textContent = t.ok; box.querySelector('.fw-r').textContent = t.okS; if(!P.reduced) L.E.go(P.shape.frame4(cv.offsetWidth, cv.offsetHeight), { from:[go.getBoundingClientRect().left + go.offsetWidth / 2, go.getBoundingClientRect().top + 20], dur:800 });
      setTimeout(close, 2100);
    }
    function key(e){
      if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); return; } if(e.key !== 'Tab') return;
      var l = [].filter.call(box.querySelectorAll('button'), function(b){ return !b.disabled && b.offsetWidth; }), i = l.indexOf(d.activeElement); if(!l.length) return; e.preventDefault(); l[(i + (e.shiftKey ? -1 : 1) + l.length) % l.length].focus();
    }
    d.addEventListener('keydown', key, true);
    box.addEventListener('click', function(e){ var b = e.target.closest('button'); if(!b || busy) return; if(b.hasAttribute('data-fw-go')) wear(); else if(b.hasAttribute('data-fw-no')) close(); else { var k = b.getAttribute('data-fw'); if(k === cur) return; cur = k; show(); setTimeout(function(){ if(!over && cur === k) reveal(false); }, 60); } });
    reveal(true);
  }

  /* ---------- quand regarder ---------- */
  var last = null, soon = 0;
  function later(ms){ clearTimeout(soon); soon = setTimeout(function(){ check(true); }, ms); }
  function init(){
    var P = w.CUPts; if(P){ var oB = P.busy; P.busy = function(){ return on || oB(); }; }   // visite, première connexion et rang attendent la fin
    setInterval(function(){ var u = me(); if(u !== last){ last = u; queue = null; if(u) later(5000); } }, 2000);
    setInterval(function(){ if(me() && !d.hidden) check(true); }, 6e5);
    ['cuAch'].forEach(function(n){ var o = w[n]; if(typeof o === 'function') w[n] = function(){ later(2500); return o.apply(this, arguments); }; });   // un succès vient de tomber
    d.addEventListener('cu:places', function(){ later(4000); });
  }
  w.CUFrameInfo = { load:load, rarity:rarity, text:text, short:short, name:name, mine:mine, full:full, check:check, open:open };
  if(d.readyState === 'complete') init(); else w.addEventListener('load', init);
})();
