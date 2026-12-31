/* =====================================================================
   COURIERS UNITED · Data packages (31/12/2026) : vendre des lieux de sa Map sur le Market
   Une annonce normale (marketplace_listings) avec une fiche « pack » publique : astres, types de lieux, biomes, ressources. JAMAIS une position, un nom de lieu,
   une note ou une photo : elles restent dans une table fermée (data_packs) et n'en sortent que par pack_deliver(), appelé par le vendeur quand il a été payé.
   Chez l'acheteur : une scène en nuage de points, puis sa Map s'ouvre et les lieux y tombent (CUMap.arrivee). Ils sont à lui seul ; il peut les modifier et les partager
   avec son organisation, pas les revendre. Un pack se vend autant de fois qu'on veut. SQL : sql/2026-12-31-data-packages.sql
     CUPack.vis(x, grand) · chips(x, max) · secs(x) : morceaux de carte et de fiche (cu-sp.js)
     CUPack.form(annonce | null, [lieux]) : le parcours de vente · CUPack.deliver(demande) : le vendeur valide · CUPack.arrive(force) : l'acheteur reçoit
     CUPack.has(annonce) : déjà acheté · CUPack.sync() : relit mes achats
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, OV = d.documentElement.classList.contains('cu-ovengine'), RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var TX = {
  fr:{ s:{ spots:'Lieux', info:'Annonce' }, q1:'Quels lieux <span>vends-tu</span> ?', q2:'Ton <span>annonce</span>', next:'Continuer', n:'{n} lieu(x)', plans:'{n} avec plan', ph:'{n} avec photos', quit:'Quitter', quitQ:'Quitter sans publier ce data package ?', find:'Un nom, une planète, une ressource…', all:'Tout cocher', shOrg:'partagé avec ton organisation',
    none:'Aucun lieu à vendre', noneS:'Note d\'abord un lieu sur ta Map. Un lieu acheté ne se revend pas.', map:'Ouvrir la Map', bare:'{n} lieu(x) sans ressource notée : complète-les sur la Map, l\'acheteur saura quoi y trouver.',
    name:'Nom du pack', namePh:'Trois filons de Quantainium', price:'Prix', pricePh:'50 000', desc:'Description', descPh:'Ce qui rend ces lieux intéressants, sans dire où ils sont.', see:'Ce que voit l\'acheteur', hid:'Positions, noms, notes et photos restent cachés jusqu\'à ce que tu valides le paiement.', pub:'Mettre en vente', save:'Enregistrer', needN:'Donne-lui un nom d\'au moins 3 lettres', needP:'Indique un prix',
    on:'En vente', onS:'Ton data package est sur le Market', upd:'Pack mis à jour', where:'Où', find1:'On y trouve', kinds:'Types de lieux', biome:'Biomes', water:'De l\'eau', nores:'Ressources non précisées',
    steps:['Envoie ta demande, puis paie le vendeur en jeu.', 'Il valide le paiement : les lieux arrivent sur ta Map, avec leurs positions, notes et photos.', 'Ils sont à toi seul. Tu peux les modifier et les partager avec ton organisation, pas les revendre.'], own:'Déjà sur ta Map', open:'Voir sur ma Map',
    payB:'Paie le vendeur en jeu. Dès qu\'il valide, les lieux arrivent sur ta Map.', payS:'Quand l\'acheteur t\'a payé en jeu, envoie-lui les données.', send:'Paiement reçu, envoyer les données', sendQ:'Tu as bien reçu le paiement en jeu ? Les lieux partent tout de suite sur la Map de l\'acheteur, et c\'est définitif.', sent:'Données envoyées', sentS:'{n} lieu(x) sur la Map de l\'acheteur', via:'Data package : livré sur la Map',
    a1:'Paiement validé', a1s:'{n} t\'envoie ses données', a2:'Déchiffrement', a3s:'{n} lieu(x), {w}', cta:'Voir sur ma Map', later:'Plus tard',
    err:{ pack_places:'Un de ces lieux ne peut pas être vendu.', pack_name:'Donne-lui un nom d\'au moins 3 lettres.', pack_price:'Ce prix ne va pas.', pack_many:'20 data packages en vente au maximum.', pack_slow:'Tu vas trop vite : réessaie dans une heure.', pack_gone:'Ce data package n\'est plus en vente.', pack_seller_only:'Seul le vendeur peut envoyer les données.', inquiry_not_accepted:'Accepte d\'abord la demande.', not_signed_in:'Reconnecte-toi.' }, errG:'Ça n\'est pas passé, réessaie.', soon:'Les data packages arrivent dans un instant : réessaie bientôt.' },
  en:{ s:{ spots:'Places', info:'Listing' }, q1:'Which places are you <span>selling</span>?', q2:'Your <span>listing</span>', next:'Continue', n:'{n} place(s)', plans:'{n} with a plan', ph:'{n} with photos', quit:'Quit', quitQ:'Quit without publishing this data package?', find:'A name, a planet, a resource…', all:'Select all', shOrg:'shared with your organization',
    none:'No place to sell', noneS:'Save a place on your Map first. A place you bought can\'t be resold.', map:'Open the Map', bare:'{n} place(s) with no resource noted: complete them on the Map so buyers know what\'s there.',
    name:'Package name', namePh:'Three Quantainium deposits', price:'Price', pricePh:'50,000', desc:'Description', descPh:'What makes these places worth it, without saying where they are.', see:'What buyers see', hid:'Positions, names, notes and photos stay hidden until you confirm the payment.', pub:'Put on sale', save:'Save', needN:'Give it a name of 3 letters or more', needP:'Set a price',
    on:'On sale', onS:'Your data package is on the Market', upd:'Package updated', where:'Where', find1:'What\'s there', kinds:'Place types', biome:'Biomes', water:'Water', nores:'Resources not specified',
    steps:['Send your request, then pay the seller in game.', 'They confirm the payment: the places land on your Map, with their positions, notes and photos.', 'They are yours alone. You can edit them and share them with your organization, not resell them.'], own:'Already on your Map', open:'See on my Map',
    payB:'Pay the seller in game. As soon as they confirm, the places land on your Map.', payS:'Once the buyer has paid you in game, send them the data.', send:'Payment received, send the data', sendQ:'Did you receive the payment in game? The places go straight to the buyer\'s Map, and it\'s final.', sent:'Data sent', sentS:'{n} place(s) on the buyer\'s Map', via:'Data package: delivered to the Map',
    a1:'Payment confirmed', a1s:'{n} is sending you their data', a2:'Decrypting', a3s:'{n} place(s), {w}', cta:'See on my Map', later:'Later',
    err:{ pack_places:'One of these places can\'t be sold.', pack_name:'Give it a name of 3 letters or more.', pack_price:'That price doesn\'t work.', pack_many:'20 data packages on sale at most.', pack_slow:'Too fast: try again in an hour.', pack_gone:'This data package is no longer on sale.', pack_seller_only:'Only the seller can send the data.', inquiry_not_accepted:'Accept the request first.', not_signed_in:'Sign in again.' }, errG:'It didn\'t go through, try again.', soon:'Data packages are about to open: try again shortly.' }
};
function L(){ try{ return w.CU && w.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
function T(){ return TX[L()]; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
function pl(s, n){ return String(s).replace('{n}', n).replace(/\((s|x)\)/g, n > 1 ? '$1' : ''); }
function num(n){ return (+n || 0).toLocaleString(L() === 'en' ? 'en-GB' : 'fr-FR'); }
function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
function toast(m, bad){ try{ toastShow(m, bad); }catch(e){} }
function rpc(n, a){ return Promise.resolve(sb.rpc(n, a || {})).then(function(r){ return r || {}; }, function(e){ return { error:e }; }); }
function errMsg(e){ var m = (e && e.message) || '', t = T(), k = Object.keys(t.err).filter(function(x){ return m.indexOf(x) !== -1; })[0]; return k ? t.err[k] : /PGRST202|42883/.test((e && e.code) || '') ? t.soon : t.errG; }
function mot(k, v){ return w.CUMap ? w.CUMap.mot(k, v) : String(v); }
function arr(x){ return Array.isArray(x) ? x.filter(function(v){ return typeof v === 'string'; }) : []; }

/* ---------- la fiche publique, sur les cartes et dans le tiroir ---------- */
function vis(x, big){ var i = x.pack || {}, a = arr(i.w)[0], n = mot('world', a) || 'Hurston'; return '<cu-pt class="pk-as" k="astre:' + esc(n) + '"' + (big ? ' live big' : '') + '></cu-pt><span class="pk-n mono">' + esc(pl(T().n, i.n || 1)) + '</span>'; }
// les ressources nommées d'abord, puis la façon de les récolter, puis le biome
function mots(i){ return arr(i.what).concat(arr(i.loot).map(function(v){ return mot('loot', v); }), arr(i.biome).map(function(v){ return mot('biome', v); })).filter(Boolean); }
function chips(x, max){ var l = mots(x.pack || {}), m = max || 3; return l.length ? '<span class="pk-ch">' + l.slice(0, m).map(function(s){ return '<i>' + esc(s) + '</i>'; }).join('') + (l.length > m ? '<i>+' + (l.length - m) + '</i>' : '') + '</span>' : ''; }
function secs(x){
  var i = x.pack || {}, t = T(), k = i.k && typeof i.k === 'object' ? i.k : {}, res = arr(i.what).concat(arr(i.loot).map(function(v){ return mot('loot', v); }), i.water ? [t.water] : []).filter(Boolean), out = [];
  function l(a){ return '<span class="pk-ch is-b">' + a.map(function(s){ return '<i>' + esc(s) + '</i>'; }).join('') + '</span>'; }
  out.push([t.find1, res.length ? l(res) : '<p class="sp-dk-desc none">' + esc(t.nores) + '</p>']);
  out.push([t.where, l(arr(i.w).map(function(v){ return mot('world', v); }).filter(Boolean))]);
  if(arr(i.biome).length) out.push([t.biome, l(arr(i.biome).map(function(v){ return mot('biome', v); }).filter(Boolean))]);
  out.push([t.kinds, l(Object.keys(k).map(function(v){ var n = mot('kind', v); return n ? n + (k[v] > 1 ? ' ×' + (+k[v] || 1) : '') : ''; }).filter(Boolean).concat(i.plans ? [pl(t.plans, i.plans)] : [], i.ph ? [pl(t.ph, i.ph)] : []))]);
  return out;
}

/* ---------- mes achats ---------- */
var OWN = {}, asked = 0;
function took(D){ if(D && Array.isArray(D.own)) D.own.forEach(function(id){ OWN[id] = 1; }); }
function sync(){ if(!me() || asked) return Promise.resolve(); asked = 1; return rpc('pack_inbox').then(function(r){ if(r.error) return; took(r.data); if((r.data && r.data['new'] || []).length) arrive(); try{ w.CUSp.soon(); }catch(e){} }); }

/* ---------- le parcours de vente ---------- */
var page = null, F = null, fn = null, busy = false;
function mine(){ return w.CUMap.places().filter(function(p){ return p.uid === me() && !p.src; }); }
function plain(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
function info(l){ // la même fiche que cu_private.pack_info, pour l'aperçu
  function set(f){ var o = {}; l.forEach(function(p){ [].concat(f(p) || []).forEach(function(v){ if(v) o[v] = 1; }); }); return Object.keys(o).sort(); }
  var k = {}; l.forEach(function(p){ k[p.k] = (k[p.k] || 0) + 1; });
  return { n:l.length, w:set(function(p){ return p.w; }), k:k, biome:set(function(p){ return (p.a || {}).biome; }), loot:set(function(p){ return (p.a || {}).loot; }), what:set(function(p){ return (p.a || {}).what; }), water:l.some(function(p){ return /yes|near/.test((p.a || {}).water || ''); }), plans:l.filter(function(p){ return p.zone; }).length, ph:l.filter(function(p){ return (p.ph || []).length; }).length };
}
function form(l, ids){
  if(!me()){ try{ needLogin('sell'); }catch(e){} return; } if(!page || !w.CUMap){ toast(T().errG, true); return; }
  F = { id:l ? l.id : null, sel:(ids || []).slice(), name:l ? l.item_name : '', price:l ? String(Math.round(l.price)) : '', desc:l && l.description || '', q:'', old:[], ready:false, dirty:false }; var f = F;
  w.CU.go('pack');
  Promise.all([w.CUMap.ready(), l ? rpc('pack_mine', { p_id:l.id }) : null]).then(function(r){ if(F !== f) return; if(l && r[1] && Array.isArray(r[1].data)){ f.old = r[1].data; f.sel = f.old.map(function(p){ return p.id; }); } f.ready = true; if(shown()) draw(); });
}
// mes lieux, plus ceux du pack que j'ai supprimés de ma Map depuis : ils restent dans le pack
function pool(){ var l = mine(); return l.concat(F.old.filter(function(o){ return !l.some(function(p){ return p.id === o.id; }) && w.CUWorlds.get(o.w); }).map(function(o){ return Object.assign({ ph:[], vis:'me', a:{} }, o); })); }
function chosen(){ var l = pool(); return F.sel.map(function(id){ return l.filter(function(p){ return p.id === id; })[0]; }).filter(Boolean); }
function shown(){ return !!(page && !page.hidden && page.isConnected); }
function draw(){
  var h = page.firstChild; if(!F){ w.CU.go('market'); return; } h.innerHTML = '<div class="pm is-pk"><div class="pk-fn"></div></div>'; fn = null;
  fn = w.CUFunnel.create(h.querySelector('.pk-fn'), { lang:L, cls:'og-fn', steps:['spots', 'info'].map(function(k){ return { key:k, label:{ fr:TX.fr.s[k], en:TX.en.s[k] } }; }), render:function(k, b, f){ fn = f; (k === 'spots' ? spots : infos)(b); } });
}
function acts(lab, off, k){ return '<div class="og-acts og-go"><button type="button" class="btn p" data-pk="' + k + '"' + (off ? ' disabled' : '') + '>' + esc(lab) + '</button><button type="button" class="btn s pm-q" data-pk="quit">' + esc(T().quit) + '</button></div>'; }
function spots(b){
  var t = T(), H = w.CUFunnel.head; if(!F.ready){ b.innerHTML = H(1, t.q1) + w.CUFunnel.scan(''); return; }
  var l = pool(); if(!l.length){ b.innerHTML = H(1, t.q1) + '<div class="plate">' + w.CUDots.empty({ k:'scan', t:t.none, s:t.noneS, btn:'<button type="button" class="btn p" data-pk="map">' + esc(t.map) + '</button>' }) + '</div>'; return; }
  b.innerHTML = H(1, t.q1) + (l.length > 6 ? '<label class="og-fld pm-find"><input type="search" data-pkq maxlength="40" autocomplete="off" placeholder="' + esc(t.find) + '" aria-label="' + esc(t.find) + '" value="' + esc(F.q) + '"></label>' : '') + '<div class="pk-l"></div><p class="pk-w" role="status"></p>' + acts(t.next, true, 'next');
  var q = b.querySelector('[data-pkq]'); if(q) q.addEventListener('input', function(){ F.q = q.value; rows(b); }); rows(b);
}
function rows(b){
  var t = T(), ws = plain(F.q).split(/\s+/).filter(Boolean), l = pool().filter(function(p){ var h = plain([p.n, mot('world', p.w), mot('kind', p.k)].concat(mots({ what:(p.a || {}).what, loot:(p.a || {}).loot, biome:[(p.a || {}).biome] })).join(' ')); return ws.every(function(x){ return h.indexOf(x) !== -1; }); });
  b.querySelector('.pk-l').innerHTML = l.map(function(p, i){ var on = F.sel.indexOf(p.id) !== -1, a = p.a || {}, m = mots({ what:a.what, loot:a.loot, biome:[a.biome] });
    return '<button type="button" class="pk-r' + (on ? ' on' : '') + '" role="checkbox" aria-checked="' + on + '" style="--i:' + Math.min(i, 9) + '" data-pk="pick:' + esc(p.id) + '"><i class="pk-ck" aria-hidden="true"></i>' + w.CUMap.thumb(p) + '<span class="og-n"><b>' + esc(p.n) + '</b><small>' + esc([mot('kind', p.k), mot('world', p.w)].concat(p.vis === 'org' ? [t.shOrg] : []).join(' · ')) + '</small></span><span class="pk-ch">' + m.slice(0, 3).map(function(s){ return '<i>' + esc(s) + '</i>'; }).join('') + '</span></button>'; }).join('');
  foot(b);
}
function foot(b){ var c = chosen(), t = T(), n = c.filter(function(p){ var a = p.a || {}; return !(a.what || []).length && !(a.loot || []).length; }).length, x = b.querySelector('[data-pk=next]'); if(x) x.disabled = !c.length; b.querySelector('.pk-w').textContent = n ? pl(t.bare, n) : ''; if(fn) fn.set('spots', c.length ? pl(t.n, c.length) : ''); }
function digits(s){ return String(s).replace(/\D/g, '').slice(0, 10); }
function infos(b){
  var t = T(), i = info(chosen()), x = { pack:i };
  b.innerHTML = w.CUFunnel.head(2, t.q2) + '<div class="pk-2"><div class="pk-f"><label class="og-fld is-big"><input name="n" maxlength="60" autocomplete="off" aria-label="' + esc(t.name) + '" placeholder="' + esc(t.namePh) + '" value="' + esc(F.name) + '"></label>' +
    '<label class="og-fld is-big pk-p"><input name="p" inputmode="numeric" maxlength="14" autocomplete="off" aria-label="' + esc(t.price) + '" placeholder="' + esc(t.pricePh) + '" value="' + (F.price ? esc(num(F.price)) : '') + '"><span class="mono">aUEC</span></label>' +
    '<label class="og-fld is-area"><textarea name="d" rows="3" maxlength="1000" aria-label="' + esc(t.desc) + '" placeholder="' + esc(t.descPh) + '">' + esc(F.desc) + '</textarea></label><p class="og-err" role="alert" hidden></p></div>' +
    '<aside class="pk-see plate"><span class="k">' + esc(t.see) + '</span><div class="pk-v">' + vis(x, true) + '</div>' + secs(x).map(function(s){ return '<section class="sp-dk-sec"><h4 class="sp-dk-k">' + esc(s[0]) + '</h4>' + s[1] + '</section>'; }).join('') + '<p class="pk-hid">' + esc(t.hid) + '</p></aside></div>' + acts(F.id ? t.save : t.pub, false, 'save');
  var n = b.querySelector('[name=n]'), p = b.querySelector('[name=p]'), s = b.querySelector('[name=d]');
  n.addEventListener('input', function(){ F.name = n.value; F.dirty = true; err(''); }); s.addEventListener('input', function(){ F.desc = s.value; F.dirty = true; }); p.addEventListener('input', function(){ F.price = digits(p.value); F.dirty = true; p.value = F.price ? num(F.price) : ''; err(''); });
}
function err(m){ var e = page.querySelector('.og-err'); if(!e) return; e.textContent = m; e.hidden = !m; }
async function save(btn){
  var t = T(), c = chosen(), n = F.name.trim(); if(busy) return; if(n.length < 3){ err(t.needN); page.querySelector('[name=n]').focus(); return; } if(!(+F.price > 0)){ err(t.needP); page.querySelector('[name=p]').focus(); return; } if(!c.length){ fn.go('spots'); return; }
  busy = true; btn.disabled = true; var anim = w.CUPts && !d.hidden; if(anim) w.CUPts.begin(btn);
  var r = await rpc('pack_save', { p:{ name:n, price:F.price, desc:F.desc.trim(), places:c.map(function(p){ return p.id; }) }, p_id:F.id }), neu = !F.id; busy = false;
  if(r.error){ console.warn('data package', r.error); btn.disabled = false; if(anim) await w.CUPts.fail(errMsg(r.error)); else toast(errMsg(r.error), true); return; }
  F = null; if(neu) try{ notifyAllUsersOfNewListing(r.data, me()); trackEvent('listing_created'); }catch(e){}
  w.CUMap.reload(); try{ await loadMarketplaceFeed(); loadMyListings(); }catch(e){}
  if(anim) await w.CUPts.end({ obj:'crate', t:neu ? t.on : t.upd, s:neu ? t.onS : n, land:['.sp-crates .crate[data-crate="' + r.data + '"]', '.sp-crates'] }); else toast(neu ? t.onS : t.upd);
  market();
}
function market(){ try{ w.CUSp.market(3); }catch(e){ w.CU.go('market'); } }
async function quit(){ if(F && (F.dirty || F.sel.length) && w.cuConfirm && !await w.cuConfirm(T().quitQ, { danger:true })) return; F = null; market(); }
function click(e){
  var b = e.target.closest('[data-pk]'); if(!b || !F) return; var q = b.getAttribute('data-pk').split(':');
  if(q[0] === 'pick'){ var i = F.sel.indexOf(q[1]); if(i < 0){ if(F.sel.length > 19) return; F.sel.push(q[1]); } else F.sel.splice(i, 1); F.dirty = true; b.classList.toggle('on', i < 0); b.setAttribute('aria-checked', String(i < 0)); foot(page); }
  else if(q[0] === 'next') fn.next(); else if(q[0] === 'quit') quit(); else if(q[0] === 'save') save(b); else if(q[0] === 'map'){ F = null; w.CU.go('map'); }
}

/* ---------- le vendeur valide : les données partent ---------- */
async function deliver(id, btn){
  if(busy) return; var t = T(); if(w.cuConfirm && !await w.cuConfirm(t.sendQ, { ok:t.send })) return; busy = true; var anim = w.CUPts && !d.hidden; if(anim) w.CUPts.begin(btn || null);
  var r = await rpc('pack_deliver', { p_inquiry:id }); busy = false;
  if(r.error){ console.warn('data package', r.error); if(anim) await w.CUPts.fail(errMsg(r.error)); else toast(errMsg(r.error), true); return; }
  try{ msgRefreshAfterAction(); loadMyListings(); }catch(e){} var s = pl(t.sentS, r.data || 1); if(anim) await w.CUPts.end({ obj:'crate', obj2:'route', t:t.sent, s:s }); else toast(t.sent);
}

/* ---------- l'acheteur reçoit : la scène, puis sa Map ---------- */
var on = false, tm = 0;
function free(force){
  var P = w.CUPts, a = d.activeElement; if(!P || P.busy() || d.hidden || on || shown()) return false; if(OV && !(w.CU.current && w.CU.current() === 'map')) return false;
  if(w.CUTour && w.CUTour.due && w.CUTour.due() || w.CUStart && (w.CUStart.isOpen() || w.CUStart.due())) return false; if(w.CUMap && w.CUMap.busy()) return false;
  if(force) return true; if(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) return false;
  return ![].some.call(d.querySelectorAll('.cu-tv, .cu-jmodal, .cu-rs, .cu-dlg, .cu-tc-ov, .modal-overlay, .ds-fn-step, [role="dialog"][aria-modal="true"]'), function(x){ return !x.hidden && x.offsetWidth > 4 && x.offsetHeight > 4 && getComputedStyle(x).visibility !== 'hidden'; });
}
// jamais par-dessus un formulaire commencé : on attend que la page soit libre
function arrive(force){ clearTimeout(tm); if(!me()) return false; if(on) return true; if(!free(force === true)){ tm = setTimeout(arrive, 2500); return false; } on = true;
  rpc('pack_inbox').then(function(r){ var l = r.data && r.data['new'] || []; if(r.error || !l.length){ on = false; try{ if(!r.error) markCategoryRead('data_pack'); }catch(e){} return; } took(r.data); scene(l[0]); }); return true; }
function vu(id){ return rpc('pack_inbox', { p_seen:id }).then(function(r){ try{ markCategoryRead('data_pack'); }catch(e){} return r.data && (r.data['new'] || []).length; }); }
async function scene(o){
  var t = T(), ids = arr(o.p), wd = '', box = d.createElement('div'), n = ids.length, gone = false, E = null; box.className = 'pk-in'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', o.n);
  box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="pk-t"><b class="cd"></b><span></span></div><div class="pk-a"><button type="button" class="btn-primary" data-k="go">' + esc(t.cta) + '</button><button type="button" class="btn-secondary" data-k="no">' + esc(t.later) + '</button></div>'; d.body.appendChild(box); void box.offsetWidth; box.classList.add('on');
  function say(a, b){ var x = box.querySelector('.pk-t'); x.classList.remove('on'); setTimeout(function(){ if(gone) return; x.children[0].textContent = a; x.children[1].textContent = b || ''; x.classList.add('on'); }, RM ? 0 : 220); }
  function wait(ms){ return new Promise(function(q){ setTimeout(q, RM ? Math.min(ms, 300) : ms); }); }
  var pr = w.CUMap.reload().then(function(){ var l = w.CUMap.places().filter(function(p){ return ids.indexOf(p.id) !== -1; }), u = {}; l.forEach(function(p){ u[p.w] = 1; }); wd = Object.keys(u).map(function(k){ return mot('world', k); }).join(', '); return Object.keys(u); }, function(){ return []; });
  function fin(go){ if(gone) return; gone = true; d.removeEventListener('keydown', key, true); box.classList.remove('on'); setTimeout(function(){ if(E) E.stop(); box.remove(); on = false; }, RM ? 0 : 450); if(go) w.CUMap.arrivee(ids); vu(o.id).then(function(left){ if(left) setTimeout(arrive, 9000 + n * 500); }); }
  function key(e){ if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); fin(false); } } d.addEventListener('keydown', key, true);
  box.addEventListener('click', function(e){ var b = e.target.closest('[data-k]'); if(b) fin(b.getAttribute('data-k') === 'go'); });
  try{ E = w.CUPts.engine(box.querySelector('canvas')); E.blank(); }catch(e){ console.warn('data package', e); }
  var S = w.CUPts.shape; function go(s, dur){ if(E && s && !gone) E.go(s, { dur:RM ? 1 : dur }); }
  go(Object.assign(S.solo('crate'), { base:0 }), 900); say(t.a1, t.a1s.replace('{n}', o.by)); await wait(2100); if(gone) return;
  go(S.dust(), 700); say(t.a2, o.n); var k = await pr; await wait(1300); if(gone) return;
  var a = w.CUWorlds.get(k[0] || 'hurston'); go(S.arrive(a.r < 6e5 ? 'moon' : 'planet', a.n), 1200); say(o.n, pl(t.a3s, n).replace('{w}', wd)); await wait(700); if(gone) return;
  box.classList.add('is-fin'); box.querySelector('[data-k=go]').focus({ preventScroll:true }); await wait(4200); fin(true);   // la Map suit toute seule
}

(function ready(){
  var a = d.getElementById('view-client-dash'); if(!w.CU || !w.CU.register || !a || typeof sb === 'undefined'){ setTimeout(ready, 80); return; }
  page = d.createElement('div'); page.id = 'cuPackPage'; page.className = 'cu-page cu-orgp spx'; page.hidden = true; page.innerHTML = '<div class="og-scr is-still is-fun"></div>'; page.addEventListener('click', click); a.parentNode.insertBefore(page, a);
  w.CU.register('pack', { el:function(){ return page; }, onShow:function(){ if(F) draw(); else setTimeout(function(){ if(!F && shown()) market(); }, 0); } });
  var sl = w.setLang; if(typeof sl === 'function') w.setLang = function(){ var r = sl.apply(this, arguments); if(shown() && F) draw(); return r; };
  if(w.CU_UNREAD && w.CU_UNREAD.cnt.data_pack) arrive();   // compteurs déjà lus par cu-app.js : aucune requête de plus au démarrage
})();
w.CUPack = { vis:vis, chips:chips, secs:secs, form:form, deliver:deliver, arrive:arrive, sync:sync, has:function(id){ return !!OWN[id]; }, words:mots, nb:function(n){ return pl(T().n, n); }, t:T };
})();
