/* =====================================================================
   COURIERS UNITED · Guidage vers un lieu de la Map, par-dessus le jeu (overlay, appli 0.5.11+)
   Le jeu ne donne pas la position en continu. Elle n'arrive que quand le joueur tape /showlocation : le jeu copie alors une ligne,
   et l'appli la transmet avec l'heure exacte (les astres tournent). Entre deux, aux commandes d'un vaisseau, le cap et la vitesse de la
   télémétrie permettent d'estimer où il en est ; l'incertitude grandit et s'affiche. À pied, le jeu ne donne ni cap ni vitesse :
   on montre la direction depuis la dernière position, et deux positions de suite disent vers où il marche.
   Tout est calculé ici, sur le PC : la position du joueur n'est ni envoyée ni enregistrée (conditions développeur de CIG).

   La position est gardée en mémoire et suivie aussi entre deux guidages (M) : en vaisseau, une seule commande suffit jusqu'au prochain saut.

   CUGuide.init({ api, lang(), sb, box, fold(), unfold(), toast(m, bad), store(), changed() })
   CUGuide.start(lieu | identifiant) · stop() · on() → identifiant du lieu, ou null
   CUGuide.can() · listen(fn | null, garder) : attend une position pour « Noter un lieu » ; garder = sans rouvrir la fenêtre, pour tracer une zone en vol · waiting() · game() : retour au jeu
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, G = w.CUWorlds, C = null, S = null, H = null, linked = false, wait = null, waitK = false, M = null, bg = 0, box = null, X = null, raf = 0, last = 0, was = 0, FOV = 120, NEAR = 400;   // NEAR : à cette distance (m), le lieu est validé
var TX = {
  fr:{ ask:'Tape /showlocation dans le chat', askS:'Le jeu copie ta position, la boussole démarre.', near:'Encore {d}', left:'Tourne à gauche', right:'Tourne à droite', re:'/showlocation pour recaler', err:'à {d} près', foot:'Direction {c}, cap {n}°', footS:'Avance un peu et retape /showlocation : tu sauras où tourner.', veh:'Ce véhicule', ahead:'Tout droit', sit:'Le jeu ne donne pas le cap ici : /showlocation pour recaler', guess:'Estimé sur ton allure : /showlocation pour recaler', val:'/showlocation pour valider', noHd:'{v} ne donne pas son cap : avance et retape /showlocation', noLk:'L\'overlay n\'est pas relié au jeu : Réglages, Lien avec le jeu', other:'C\'est sur {w}', otherS:'Va sur {w}, puis retape /showlocation.', there:'Tu y es', about:'C\'est par ici', aboutS:'Position notée à 2 km près : cherche autour.', close:'Tu y es presque', last:'{n}, à {d} direction {c}', down:'C\'est en dessous : descends', up:'C\'est au-dessus : monte', stop:'Arrêter le guidage', eta:'{t}', min:'min', sec:'s', card:['N','NE','E','SE','S','SO','O','NO'], long:['nord','nord-est','est','sud-est','sud','sud-ouest','ouest','nord-ouest'], old:'Mets l\'appli à jour pour être guidé jusqu\'aux lieux.', gone:'Ce lieu n\'est plus sur la map.', bad:'Le lieu n\'a pas pu être chargé. Réessaie.' },
  en:{ ask:'Type /showlocation in the chat', askS:'The game copies your position, the compass starts.', near:'{d} to go', left:'Turn left', right:'Turn right', re:'/showlocation to correct', err:'within {d}', foot:'Heading {c}, {n}°', footS:'Move a little and type /showlocation again: you\'ll know which way to turn.', veh:'This vehicle', ahead:'Straight ahead', sit:'The game gives no heading here: /showlocation to update', guess:'Estimated from your pace: /showlocation to correct', val:'/showlocation to confirm', noHd:'{v} doesn\'t share its heading: move and type /showlocation again', noLk:'The overlay isn\'t linked to the game: Settings, Game link', other:'It\'s on {w}', otherS:'Go to {w}, then type /showlocation again.', there:'You\'re there', about:'It\'s around here', aboutS:'Position saved within 2 km: look around.', close:'Almost there', last:'{n}, {d} to the {c}', down:'It\'s below you: descend', up:'It\'s above you: climb', stop:'Stop guidance', eta:'{t}', min:'min', sec:'s', card:['N','NE','E','SE','S','SW','W','NW'], long:['north','north-east','east','south-east','south','south-west','west','north-west'], old:'Update the app to be guided to places.', gone:'This place is no longer on the map.', bad:'The place could not be loaded. Try again.' }
};
function T(){ return TX[C && C.lang() === 'en' ? 'en' : 'fr']; }
function fill(s, o){ return s.replace(/\{(\w)\}/g, function(m, k){ return o[k]; }); }
function dist(m){ var L = C.lang() === 'en' ? 'en-GB' : 'fr-FR'; return m < 1000 ? Math.round(m / 10) * 10 + ' m' : (m / 1000).toLocaleString(L, { maximumFractionDigits:m < 1e5 ? 1 : 0 }) + ' km'; }
function off(a, b){ return ((a - b + 540) % 360) - 180; }
function can(){ return !!(C && C.api && C.api.loc); }
// distance réelle, altitude comprise : passer 2 km au-dessus d'un camp, ce n'est pas y être
function gap(){ var x = G.path(S.est || S.fix, S.p); x.est = !!S.est; x.z = ship() && S.p.al != null ? (S.fix.al || 0) - (S.p.al || 0) : 0; x.d = Math.sqrt(x.m * x.m + x.z * x.z); return x; }
function reached(x){ return !S.done && !x.est && x.d < (S.p.a && S.p.a.approx ? 2500 : NEAR); }
// aux commandes, avec un cap. Un véhicule au sol qui ne donne pas le sien annonce 0 en permanence : on n'y croit qu'après l'avoir vu changer
var turn = '';
function ship(){ var v = linked && H && H.v; if(!v || !(v.hd >= 0)) return null; if(v.t > 1){ if(v.hd !== 0) turn = v.n; if(turn !== v.n) return null; } return v; }
// assis, mais sans données de véhicule : le jeu n'en envoie aucune pour les véhicules au sol (cig-oss/starcitizen-sdk, ticket 21)
function seated(){ return !!(linked && H && !H.v && H.p && H.p.mv === 3); }
function arm(){ if(can()) try{ C.api.loc(!!(S || wait)); }catch(e){} if(w.CULive && w.CULive.fast) w.CULive.fast(!!S && S.st === 'fly'); }

/* ---------- une position vient d'arriver ---------- */
function onPos(m){
  if(!m || !m.v) return; var p = G.locate(m.v, m.t + G.skew());
  if(!p.space) M = { fix:p, err:15, live:!!ship(), t:Date.now() }; else M = null;
  if(wait && waitK){ watch(); try{ wait(m); }catch(e){ wait = null; arm(); } return; }   // tracé d'une zone en vol : la fenêtre reste repliée
  if(wait){ watch(); var f = wait; if(C.unfold) C.unfold(); setTimeout(function(){ try{ f(m); }catch(e){ wait = null; arm(); } }, 350); return; }
  if(!S) return; if(!S.p){ S.first = m; return; }
  if(p.space || p.w !== S.p.w){ S.st = 'other'; S.fix = null; S.foot = null; arm(); draw(true); return; }
  // à pied : deux positions de suite donnent la direction de la marche
  var o = S.raw; S.foot = null; if(o && o.foot && !ship() && m.t - o.t < (seated() ? 9e5 : 18e4) && o.p.w === p.w){ var q = G.path(o.p, p); if(q.m > 12 && q.m < (seated() ? 3e4 : 1500)) S.foot = { hd:q.brg, t:Date.now(), v:q.m / Math.max(1, (m.t - o.t) / 1000), at:m.t }; }
  S.raw = { p:p, t:m.t, foot:!ship() }; S.fix = p; S.est = null; S.err = 15; S.t0 = Date.now(); S.live = !!ship(); M = null;
  var x = gap(); if(reached(x)){ arrive(x); return; } if(S.done && x.d < 60){ stop(); return; }
  var neu = S.st !== 'fly'; S.st = 'fly'; arm(); if(neu) X.go(tape, { from:[innerWidth / 2, box.getBoundingClientRect().top + 60], dur:1100 }); else X.redo(420); draw(true);
}
/* aux commandes : on avance la position estimée avec le cap et la vitesse du vaisseau */
function drift(dt, o){
  if(!o.fix) return; var v = ship(); if(!v){ if(o.live) o.err += dt * 3; return; }
  o.live = true; if(v.qs === 4){ o.fix = null; if(o === S && S.st === 'fly'){ S.st = 'ask'; arm(); draw(true); } return; }   // saut quantique : la position estimée ne vaut plus rien
  var z = v.vs || 0, h = v.land && !(v.t > 1) ? 0 : Math.sqrt(Math.max(0, v.spd * v.spd - z * z)); o.v = h; if(h < 1 && Math.abs(z) < 1) return;
  o.fix = G.move(o.fix, v.hd, h * dt); o.fix.al = Math.max(0, (o.fix.al || 0) + z * dt); o.err += h * dt * .06;
}
// véhicule au sol : le jeu ne dit rien. On prolonge la route des deux dernières positions, à la même allure, deux minutes au plus.
// C'est une supposition : affichée avec « ≈ », elle ne valide jamais un lieu.
function guess(){ if(ship()){ S.est = null; return; } var f = S.foot, k = f && (Date.now() - f.at) / 1000; if(!f || !seated() || f.v < 2 || k > 120) return; S.est = G.move(S.fix, f.hd, f.v * k); }
// entre deux guidages : la position continue d'être suivie, une fois par seconde, tant qu'elle vaut quelque chose
function watch(){ clearInterval(bg); var l = performance.now(); bg = setInterval(function(){ if(S){ clearInterval(bg); return; } var n = performance.now(), dt = Math.min(3, (n - l) / 1000); l = n; if(M) drift(dt, M); if(!M || !M.fix || !linked || M.err > 5000 || Date.now() - M.t > 36e5){ M = null; clearInterval(bg); } }, 1000); }
function head(){ var v = ship(); if(v) return v.hd; if(S.foot && Date.now() - S.foot.t < (seated() ? 6e5 : 18e4)) return S.foot.hd; return null; }

/* ---------- la bande : une graduation tous les 5 degrés, et le repère du lieu qui glisse quand on tourne ---------- */
var tape = { sig:function(){ return S ? (S.h == null ? 'x' : Math.round(S.h * 10)) + ':' + Math.round(S.brg * 10) : ''; }, mas:1, flat:1, still:1, pit:0, dyn:function(i, o){
  var vs = this.vs, z0 = box.querySelector('.gd-z'), wd = z0.offsetWidth, u = wd / FOV, h = S ? S.h : null, no = h == null; o[2] = 0; o[4] = 0; if(!S){ o[3] = 0; return; }
  if(i < 1152){ var k = i % 72, n = Math.floor(i / 72), a = no ? 999 : off(k * 5, h), big = k % 9 === 0, mid = k % 3 === 0, hh = big ? 20 : mid ? 13 : 7; if(Math.abs(a) > FOV / 2){ o[3] = 0; return; } o[0] = (a * u + (n % 2) * 1.5) / vs; o[1] = (-14 + n / 16 * hh) / vs; var f = 1 - Math.pow(Math.abs(a) / (FOV / 2), 3); o[3] = (big ? 1 : .6) * f; o[4] = big ? 1 : 0; o[5] = 1.7 / vs; return; }
  i -= 1152; if(i < 400){ var x = i / 400 * 2 - 1; o[0] = x * wd / 2 / vs; o[1] = -18 / vs; o[3] = .55 * (1 - Math.abs(x)); o[5] = 1.4 / vs; return; }
  i -= 400; var da = no ? 0 : Math.max(-FOV / 2 + 6, Math.min(FOV / 2 - 6, off(S.brg, h))), cx = da * u, y0 = no ? 20 : 42, ok = !no && Math.abs(da) < 6 ? 1 : 0, z = 44 + ok * 6, mk = S.mk;
  if(i < 1000){ if(!mk){ o[3] = 0; return; } var l = mk.L[i % mk.L.length]; o[0] = (cx + l[0] * z) / vs; o[1] = (y0 + l[1] * z) / vs; o[3] = 1; o[4] = 1; o[5] = Math.max(1.4, mk.q * z * 1.15) / vs; return; }
  i -= 1000; if(i < 480){ var q = i / 480 * 6.2832, rr = 35 + ok * 4 + (i % 2) * 2.2 , gap = Math.abs(((q * 4 / 6.2832) % 1) - .5) < (ok ? .5 : .32); o[0] = (cx + Math.cos(q) * rr) / vs; o[1] = (y0 + Math.sin(q) * rr) / vs; o[3] = gap ? .95 : 0; o[5] = 1.7 / vs; return; }
  i -= 480; if(i < 30 && !no){ o[0] = cx / vs; o[1] = (-15 + i / 30 * 18) / vs; o[3] = .9; o[4] = 1; o[5] = 1.7 / vs; return; } o[3] = 0; } };
var memo = {};
function glyph(k){ if(memo[k]) return memo[k]; var c = d.createElement('canvas'), g = c.getContext('2d'), K = G.kinds[k] || G.kinds.post; c.width = c.height = 420; g.scale(17.5, 17.5); g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(new Path2D(K.p)); return memo[k] = w.CUPts.shape.cloud(c); }
function tick(){ if(memo.ok) return memo.ok; var c = d.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 420; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = 26; g.beginPath(); g.arc(210, 210, 180, 0, 6.2832); g.stroke(); g.lineWidth = 40; g.beginPath(); g.moveTo(125, 215); g.lineTo(188, 278); g.lineTo(300, 150); g.stroke(); return memo.ok = w.CUPts.shape.cloud(c); }
function cloud(o, z){ return { sig:function(){ return 1; }, mas:1, lens:1, flat:1, still:1, pit:0, pal:o.pal || [], dyn:function(i, p){ var l = o.L[i % o.L.length]; p[0] = l[0] * z; p[1] = l[1] * z; p[2] = 0; p[3] = l[3]; p[4] = o.pal && o.pal.length ? l[2] : 1; p[5] = o.q * z * .95; } }; }

/* ---------- affichage ---------- */
function build(){
  if(box) return; box = d.createElement('div'); box.id = 'cuGuide'; box.setAttribute('role', 'status');
  box.innerHTML = '<div class="gd-p"><div class="gd-l" aria-hidden="true"></div><div class="gd-z"></div><div class="gd-i"></div><canvas aria-hidden="true"></canvas><b class="gd-d"></b><span class="gd-t"></span><small class="gd-n"></small></div><button type="button" class="gd-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  box.querySelector('.gd-x').addEventListener('click', function(e){ e.stopPropagation(); stop(); }); C.box.appendChild(box); X = w.CUPts.engine(box.querySelector('canvas'), { zone:box.querySelector('.gd-z'), n:3100, eco:33, edge:true }); X.blank();
}
function put(q, v){ var e = box.querySelector(q); if(e.__v !== v){ e.__v = v; e.textContent = v; e.hidden = !v; } }
function draw(now){
  if(!S || !box) return; var t = T(), p = S.p, st = S.st; if(!p) return;
  if(box.__l !== C.lang()){ box.__l = C.lang(); box.querySelector('.gd-l').innerHTML = t.card.map(function(c){ return '<b>' + c + '</b>'; }).join(''); box.querySelector('.gd-x').setAttribute('aria-label', t.stop); box.querySelector('.gd-x').title = t.stop; }
  put('.gd-n', st === 'in' ? '' : p.n);
  if(st === 'fly' && S.fix){
    var x = gap(); if(reached(x)){ arrive(x); return; } if(S.done && !x.est && x.d < 60){ stop(); return; }   // la position estimée suffit : pas besoin de retaper la commande pour valider
    var over = x.m < NEAR && Math.abs(x.z) >= NEAR, h = head(), ap = p.a && p.a.approx ? 2000 : 0, er = S.err + ap, fly = !!ship(), low = S.err > Math.max(500, x.d * .3); S.brg = x.brg;
    put('.gd-d', x.d < er && !over && !fly && !S.done && !x.est ? t.close : (x.est ? '≈ ' : '') + dist(x.d));
    var a = h == null ? null : off(x.brg, h), al = a != null && Math.abs(a) < 12, v = ship() ? S.v : 0, eta = v > 5 ? x.d / v : 0;
    put('.gd-t', x.est && x.d < NEAR ? t.val : over ? (x.z > 0 ? t.down : t.up) : a == null ? fill(t.foot, { c:t.long[Math.round(x.brg / 45) % 8], n:Math.round(x.brg) % 360 }) : al ? [eta ? (eta > 90 ? Math.round(eta / 60) + ' ' + t.min : Math.round(eta) + ' ' + t.sec) : '', S.err > 60 ? fill(t.err, { d:dist(er) }) : ''].filter(Boolean).join(' · ') || t.ahead : (a < 0 ? '‹  ' + t.left : t.right + '  ›'));
    if(seated() && h != null) put('.gd-n', x.est ? t.guess : t.sit); else if(low) put('.gd-n', p.n + ' · ' + t.re);   // une seule commande au départ : en vol, recaler est proposé en petit, jamais exigé
    if(a == null) put('.gd-n', !linked ? t.noLk : H && H.v ? fill(t.noHd, { v:H.v.n || t.veh }) : seated() ? t.sit : t.footS);   // on dit pourquoi la bande ne tourne pas
    box.className = 'is-fly' + (al ? ' is-al' : '') + (h == null ? ' is-foot' : '');
    return;
  }
  if(st === 'in'){ put('.gd-d', p.a && p.a.approx ? t.about : t.there); put('.gd-t', p.a && p.a.approx ? t.aboutS : S.end.m > 30 ? fill(t.last, { n:p.n, d:dist(S.end.m), c:t.long[Math.round(S.end.brg / 45) % 8] }) : p.n); box.className = 'is-in' + (S.pic ? ' is-pic' : ''); return; }
  var W = G.get(p.w).n; if(st === 'other'){ put('.gd-d', fill(t.other, { w:W })); put('.gd-t', fill(t.otherS, { w:W })); } else { put('.gd-d', t.ask); put('.gd-t', t.askS); } box.className = 'is-ask';
  if(now && X) X.go(cloud(glyph(p.k), 1.3), { dur:700 });
}
function loop(n){
  if(!S) return; n = performance.now(); var dt = Math.min(1, (n - last) / 1000); last = n; if(!S.fix && M) drift(dt, M); if(S.st !== 'fly'){ if(S.st === 'in') drift(dt, S); return; }
  drift(dt, S); if(S) guess(); if(!S || S.st !== 'fly') return; var h = head(); if(h == null) S.h = null; else S.h = S.h == null ? h : (S.h + off(h, S.h) * Math.min(1, dt * 7) + 360) % 360;
  var hk = S.h == null ? null : Math.round(S.h * 10); if(hk !== S.hk){ S.hk = hk;
  var u = box.querySelector('.gd-z').offsetWidth / FOV; [].forEach.call(box.querySelectorAll('.gd-l b'), function(b, i){ var a = S.h == null ? 999 : off(i * 45, S.h), on = Math.abs(a) < FOV / 2 - 4; b.style.opacity = on ? 1 - Math.pow(Math.abs(a) / (FOV / 2), 3) : 0; if(on) b.style.transform = 'translate(-50%, 0) translateX(' + (a * u).toFixed(1) + 'px)'; }); }
  if(n - was > 200){ was = n; draw(); }
}
function arrive(x){
  var p = S.p, me = S, t0 = performance.now(); S.st = 'in'; S.end = x; arm(); draw(); X.go(cloud(tick(), 1.55), { dur:800 }); var u = p.ph && p.ph[0];   // validé : le repère devient une coche, puis la photo du lieu
  if(u){ var im = new Image(); im.crossOrigin = 'anonymous'; im.onload = function(){ if(S !== me) return; var c = d.createElement('canvas'), k = Math.max(480 / im.naturalWidth, 270 / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; c.width = 480; c.height = 270; c.getContext('2d').drawImage(im, (480 - a) / 2, (270 - b) / 2, a, b); var o = null; try{ o = w.CUPts.shape.cloud(c); }catch(e){} if(!o) return; setTimeout(function(){ if(S !== me) return; S.pic = 1; draw(); requestAnimationFrame(function(){ X.go(cloud(o, 4.45), { dur:1300 }); }); setTimeout(function(){ var i = S === me && box.querySelector('.gd-i'); if(i){ i.style.backgroundImage = 'url("' + im.src.replace(/["\\]/g, '') + '")'; i.classList.add('on'); } }, 1700); }, Math.max(0, 2200 - (performance.now() - t0))); }; im.src = u + (u.indexOf('?') === -1 ? '?' : '&') + 'pts=1'; }
  if(C.sound) C.sound(); setTimeout(function(){
    if(S !== me) return; S.done = true; if(!S.fix || gap().d < 60 || p.a && p.a.approx){ stop(); return; }
    // encore quelques centaines de mètres : la boussole revient toute seule, sans rien redemander
    S.st = 'fly'; S.pic = 0; S.hk = null; var i = box.querySelector('.gd-i'); i.classList.remove('on'); arm(); X.go(tape, { dur:900 }); draw(); setTimeout(function(){ if(S === me) stop(); }, 3e5);
  }, u ? 9000 : 5000);
}
// une zone ou une parcelle : on vise son milieu
function zoned(l, id){ var o = null; (Array.isArray(l) ? l : []).forEach(function(z){ if(!G.get(z.w)) return; [z].concat(z.plots || []).forEach(function(p){ if(p.id !== id) return; var x = 0, y = 0, R = G.get(z.w).r, k = Math.PI / 180; p.poly.forEach(function(q){ x += q[0] / p.poly.length; y += q[1] / p.poly.length; }); o = { id:p.id, n:p.n, w:z.w, la:z.la + y / R / k, lo:z.lo + x / R / k / Math.cos(z.la * k), al:z.al, k:'zone', a:{}, ph:p.ph || [] }; }); }); return o; }
function start(p){
  if(!can()){ C.old(T().old); return; }
  build(); var id = typeof p === 'string' ? p : p.id, me = S = { st:'ask', p:null, err:0, h:null, v:0 }; last = was = 0; clearInterval(raf); raf = setInterval(loop, 33); arm();
  function go(x){ if(S !== me) return; S.p = x; S.id = x.id; S.mk = glyph(x.k); box.hidden = false; box.className = 'is-ask'; S.err = 0; if(!S.first && M && M.fix && M.fix.w === x.w){ S.fix = M.fix; S.err = M.err; S.live = M.live; S.t0 = M.t; M = null; var g0 = gap(); if(reached(g0)){ C.changed(); arrive(g0); return; } S.st = 'fly'; arm(); X.go(tape, { dur:900 }); draw(); } else draw(true); C.changed(); if(S.first){ var f = S.first; S.first = null; onPos(f); } }
  S.id = id; if(typeof p !== 'string'){ go(p); C.fold(); return; }
  var t0 = Date.now(); Promise.all([C.sb.rpc('org_places'), C.sb.rpc('org_zones')]).then(function(rr){ if(S !== me) return; var D = rr[0] && rr[0].data, x = D && (D.places || []).filter(function(q){ return q.id === id && G.get(q.w); })[0] || zoned(rr[1] && rr[1].data, id); if(D && D.now) G.skew(Math.round(D.now - (t0 + Date.now()) / 2)); if(x) go(x); else { stop(); C.toast(D ? T().gone : T().bad, true); } }, function(){ if(S === me){ stop(); C.toast(T().bad, true); } });
}
function stop(){ if(!S) return; if(S.fix){ M = { fix:S.fix, err:S.err, live:S.live, t:S.t0 || Date.now() }; } S = null;   // sinon M vaut déjà ce qu'il faut : suivi sur un autre astre, ou vide après un saut
  watch(); clearInterval(raf); if(X) X.stop(); if(box){ box.remove(); box = X = null; } arm(); C.changed(); }

w.CUGuide = {
  init:function(o){ C = o; if(!C.api) return; C.api.on('cu:pos', onPos); C.api.on('cu:tele', function(m){ if(!m) return; if(m.state){ linked = m.state === 'on'; if(!linked) H = null; } if(m.hud) H = m.hud; }); },
  start:start, stop:stop, on:function(){ return S ? S.id : null; }, can:can, listen:function(f, keep){ wait = f || null; waitK = !!(f && keep); arm(); }, say:function(m, bad){ C.toast(m, bad); if(!bad && C.tick) C.tick(); }, waiting:function(){ return !!wait; }, game:function(){ C.fold(); }, name:function(){ return S && S.p ? S.p.n : ''; }, _:function(){ return S; }
};
})();
