/* =====================================================================
   COURIERS UNITED · Guidage vers un lieu de la Map, par-dessus le jeu (appli 0.5.13+)
   Le ruban (validé le 29/12/2026, redessiné le 01/01/2027 ; la « route » en perspective a été essayée puis retirée par Victor le même jour).
   Un trait de points part de toi vers le lieu : on tourne jusqu'à ce qu'il disparaisse, et le repère se remplit. Dessous, la distance, puis UNE chose à faire.
   Dans la zone, la photo du lieu s'ouvre, puis tout disparaît.

   UNE commande par trajet. Le jeu ne donne pas la position en continu : elle n'arrive que quand le joueur tape /showlocation, que l'appli attrape
   avec l'heure exacte (les astres tournent). Elle est demandée à CHAQUE départ (demande de Victor), jamais pendant le trajet, sauf après un saut quantique.
   Ensuite, aux commandes d'un vaisseau, l'appli additionne le chemin parcouru à chaque trame du jeu (overlay-win/odometer.go) : est, nord, altitude exacte.
   À pied et en véhicule au sol, le jeu ne donne ni cap ni vitesse (cig-oss/starcitizen-sdk, ticket 21) : on le dit, on montre la direction.
   Arrivé, c'est fini : le guidage ne revient jamais tout seul, même si le joueur repart (demande de Victor).
   Tout est calculé ici, sur le PC : la position du joueur n'est ni envoyée ni enregistrée (conditions développeur de CIG).

   CUGuide.init({ api, lang(), sb, box, fold(), unfold(), toast(m, bad), store(), changed() })
   CUGuide.start(lieu | identifiant | [liste d'étapes]) · stop() · on() → identifiant du lieu, ou null
   CUGuide.can() · listen(fn | null) : attend une position pour « Noter un lieu » · waiting() · game() : retour au jeu
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, G = w.CUWorlds, RAD = Math.PI / 180, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var C = null, S = null, H = null, O = [], linked = false, wait = null, box = null, raf = 0, last = 0, was = 0;   // O : les dernières secondes de chemin parcouru
var TX = {
  fr:{ ask:'Tape /showlocation dans le chat', askS:'Pour partir vers {n}', jump:'Retape /showlocation', jumpS:'Tu as sauté : on repart d\'ici.', left:'Tourne à gauche', right:'Tourne à droite', back:'Demi-tour', climb:'Monte à {z} km, tu es à {h} km', hold:'Garde ton altitude, descente dans {d}', dive:'Descends vers {n}', ahead:'Tout droit', down:'Descends', up:'Monte', err:'à {d} près', to:'Vers {c}', walk:'À pied, le jeu ne donne pas ton cap', noHd:'{v} ne donne pas son cap', noLk:'Relie l\'overlay au jeu : Réglages, Lien avec le jeu', guess:'Estimé sur ton allure', val:'/showlocation pour valider', other:'C\'est sur {w}', otherS:'Va sur {w}, puis retape /showlocation.', hop:'Saute à {n}', hopS:'Puis retape /showlocation : il restera {d}', hopV:'Saut bloqué par la planète ? Passe d\'abord par {n}.', hopD:'Pas de saut ? Retape /showlocation, on y va en vol.', hopO:'Va sur {w}, saute à {n}, puis retape /showlocation.', leg:'Étape {i} sur {n}', legS:'Pour repartir vers {n}', there:'Vous êtes arrivé', about:'C\'est par ici', aboutS:'{n}, noté à 2 km près', stop:'Arrêter le guidage', min:'min', sec:'s', veh:'Ce véhicule', long:['le nord','le nord-est','l\'est','le sud-est','le sud','le sud-ouest','l\'ouest','le nord-ouest'], old:'Mets l\'appli à jour pour être guidé jusqu\'aux lieux.', gone:'Ce lieu n\'est plus sur la map.', bad:'Le lieu n\'a pas pu être chargé. Réessaie.' },
  en:{ ask:'Type /showlocation in the chat', askS:'To set off for {n}', jump:'Type /showlocation again', jumpS:'You jumped: we start again from here.', left:'Turn left', right:'Turn right', back:'Turn around', climb:'Climb to {z} km, you are at {h} km', hold:'Hold your altitude, descent in {d}', dive:'Descend to {n}', ahead:'Straight ahead', down:'Descend', up:'Climb', err:'within {d}', to:'Head {c}', walk:'On foot, the game doesn\'t share your heading', noHd:'{v} doesn\'t share its heading', noLk:'Link the overlay to the game: Settings, Game link', guess:'Estimated from your pace', val:'/showlocation to confirm', other:'It\'s on {w}', otherS:'Go to {w}, then type /showlocation again.', hop:'Jump to {n}', hopS:'Then type /showlocation again: {d} left', hopV:'Jump blocked by the planet? Go through {n} first.', hopD:'Not jumping? Type /showlocation again and fly there.', hopO:'Go to {w}, jump to {n}, then type /showlocation again.', leg:'Stop {i} of {n}', legS:'To set off again for {n}', there:'You have arrived', about:'It\'s around here', aboutS:'{n}, saved within 2 km', stop:'Stop guidance', min:'min', sec:'s', veh:'This vehicle', long:['north','north-east','east','south-east','south','south-west','west','north-west'], old:'Update the app to be guided to places.', gone:'This place is no longer on the map.', bad:'The place could not be loaded. Try again.' }
};
function T(){ return TX[C && C.lang() === 'en' ? 'en' : 'fr']; }
function fill(s, o){ return s.replace(/\{(\w)\}/g, function(m, k){ return o[k]; }); }
function dist(m){ var L = C.lang() === 'en' ? 'en-GB' : 'fr-FR'; return m < 1000 ? Math.round(m / 10) * 10 + '\u00a0m' : (m / 1000).toLocaleString(L, { maximumFractionDigits:m < 1e5 ? 1 : 0, minimumFractionDigits:m < 1e5 ? 1 : 0 }) + '\u00a0km'; }
function off(a, b){ return ((a - b + 540) % 360) - 180; }
function cl(v, a, b){ return Math.max(a, Math.min(b, v)); }
function can(){ return !!(C && C.api && C.api.loc); }
function arm(){ if(can()) try{ C.api.loc(!!(S || wait)); }catch(e){} if(w.CULive && w.CULive.fast) w.CULive.fast(!!S && S.st !== 'in'); }

/* ---------- ce que dit le jeu ---------- */
// aux commandes, avec un cap. Un véhicule au sol qui ne donne pas le sien annonce 0 en permanence : on n'y croit qu'après l'avoir vu changer
var turn = '';
function ship(){ var v = linked && H && H.v; if(!v || !(v.hd >= 0)) return null; if(v.t > 1){ if(v.hd !== 0) turn = v.n; if(turn !== v.n) return null; } return v; }
function seated(){ return !!(linked && H && !H.v && H.p && H.p.mv === 3); }
// Le cap arrive jusqu'à 20 fois par seconde, l'écran en montre 60. En vue cockpit il peut arriver par paquets, se répéter, ou manquer sur une trame :
// on ne suit donc jamais la dernière valeur reçue. On garde les derniers caps datés (heure de l'appli, pas celle de la page), on les rejoue avec un court
// retard réglé sur leur rythme réel, et on compense ce retard avec la vitesse de virage lissée. Simulé sur huit cadences : 2 à 4 fois moins d'à-coups.
var K = { q:[], dec:null, vu:0, g:[], d:90, h:null, w:0 }, M = { t:0, n:0, c:0, v:0, f:0, s:'' };   // M : mesure affichée à la demande (réglage visible des admins)
function sample(){
  var v = ship(), n = performance.now(); M.n++; if(S && S.st === 'fly') trou('gj', n); if(!(H && H.v)) M.v++;
  if(v){
    var ms = H.v.ot, t = n; if(ms){ var e = n - ms; K.dec = K.dec == null || Math.abs(e - K.dec) > 2000 ? e : Math.min(K.dec + .05, e); t = ms + K.dec; }
    var b = K.q[K.q.length - 1];
    if(!b || t - K.vu > 1200 || t < b.t - 1200){ K.q = [{ t:t, h:K.h == null ? v.hd : K.h + off(v.hd, K.h) }]; K.vu = t; K.w = 0; }
    else if(t > b.t){ var a = off(v.hd, b.h); if(Math.abs(a) >= .05){ var iv = t - b.t; M.c++; if(iv > 450) K.q.push({ t:K.vu > b.t ? K.vu : t - 50, h:b.h }); else { K.g.push(iv); if(K.g.length > 10) K.g.shift(); } K.q.push({ t:t, h:b.h + a }); while(K.q.length > 24) K.q.shift(); } K.vu = t; }
  } else if(H && H.v){ K.q = []; K.h = null; }   // un véhicule qui ne donne pas son cap
  if(H && H.v && H.v.o){ var q = { t:H.v.ot, e:H.v.o[0], n:H.v.o[1], p:H.v.o[2], s:H.v.o[3], al:H.v.af }; if(O.length && (q.t < O[O.length - 1].t || q.p < O[O.length - 1].p)) O = []; O.push(q); if(O.length > 160) O.shift(); }
  if(S && (S.st === 'fly' || S.st === 'hop')){ if(H && H.v && H.v.qs === 4){ S.st = 'jump'; S.fix = S.od = null; arm(); draw(); } else if(S.st === 'fly') follow(); }
}
function capAt(t){ var q = K.q, i = q.length - 1; if(t >= q[i].t) return q[i].h; while(i > 0 && q[i - 1].t > t) i--; if(!i) return q[0].h; return q[i - 1].h + (q[i].h - q[i - 1].h) * (t - q[i - 1].t) / (q[i].t - q[i - 1].t); }
function live(n, dt){
  if(!K.q.length) return K.h = null; if(n - K.vu > 1200) return ship() ? K.h : (K.h = null);   // immobile, l'appli n'envoie plus rien : le cap reste
  var but = K.g.length < 3 ? 90 : cl(Math.max.apply(null, K.g) * 1.05 + 15, 60, 430), l; K.d += cl(but - K.d, -dt * 150, dt * 150); l = Math.max(80, K.d);
  var x = capAt(n - K.d), v = (x - capAt(n - K.d - l)) / l * 1000; K.w += (v - K.w) * (1 - Math.exp(-dt * 9)); var c = x + K.w * (K.d + 60) / 1000 * .8;
  return K.h = K.h == null ? c : K.h + (c - K.h) * (1 - Math.exp(-dt * 13));
}
function head(){ var v = ship(); if(v) return v.hd; if(S.foot && Date.now() - S.foot.t < (seated() ? 6e5 : 18e4)) return S.foot.hd; return null; }

/* ---------- la position : le dernier /showlocation, plus tout le chemin parcouru depuis ---------- */
// le chemin au moment exact de la commande, entre deux trames
function odo(t){ var i = O.length - 1; if(i < 0 || O[i].t < t) return null; while(i > 0 && O[i - 1].t > t) i--; var b = O[i], a = O[i - 1]; if(!a || b.t === a.t) return b; var k = cl((t - a.t) / (b.t - a.t), 0, 1), r = {}; ['e', 'n', 'p', 's'].forEach(function(x){ r[x] = a[x] + (b[x] - a[x]) * k; }); r.al = b.al; return r; }
function follow(){
  if(!S.fix || !O.length) return; var q = O[O.length - 1], a = S.od; if(q === S.oq) return; S.oq = q;
  if(!a){ if(!(a = odo(S.at))) return; if(a.al != null) S.dz = (S.fix.al || 0) - a.al; }   // altitude : celle du jeu, recalée sur la commande
  if(q.al != null && S.dz != null) S.fix.al = q.al + S.dz;
  var R = G.get(S.fix.w).r + Math.max(0, S.fix.al || 0), la = S.fix.la + (q.n - a.n) / R / RAD; S.fix.lo = ((S.fix.lo + (q.e - a.e) / R / RAD / Math.cos((la + S.fix.la) / 2 * RAD) + 540) % 360) - 180; S.fix.la = la;
  S.err += Math.max(0, q.p - a.p) * .012 + Math.max(0, q.s - a.s) * .12; S.od = q;
}
// véhicule au sol : on prolonge la route des deux dernières positions, à la même allure, deux minutes au plus. Affiché « ≈ », ne valide jamais un lieu.
function guess(){ if(ship()){ S.est = null; return; } var f = S.foot, k = f && (Date.now() - f.at) / 1000; if(!f || !seated() || f.v < 2 || k > 120) return; S.est = G.move(S.fix, f.hd, f.v * k); }
function gap(){ var x = G.path(S.est || S.fix, S.p); x.est = !!S.est; x.z = ship() && S.p.al != null ? (S.fix.al || 0) - (S.p.al || 0) : 0; x.d = Math.sqrt(x.m * x.m + x.z * x.z); return x; }
// arrivé : dans le contour dessiné du lieu (sans le survoler de haut), ou tout près du point noté
function reached(x){
  if(x.est || Math.abs(x.z) > 800) return false; var p = S.p, z = p.zone, f = S.fix; if(p.a && p.a.approx) return x.d < 2500; if(x.d < (z ? cl(150 + S.err * .5, 150, 400) : 400)) return true;
  if(!z || !z.poly || !G.get(p.w)) return false; var R = G.get(p.w).r, q = [off(f.lo, z.lo) * RAD * R * Math.cos(z.la * RAD), (f.la - z.la) * RAD * R], P = z.poly, c = false;
  for(var i = 0, j = P.length - 1; i < P.length; j = i++) if((P[i][1] > q[1]) !== (P[j][1] > q[1]) && q[0] < (P[j][0] - P[i][0]) * (q[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c;
}
function onPos(m){
  if(!m || !m.v) return; if(wait){ var f = wait; if(C.unfold) C.unfold(); setTimeout(function(){ try{ f(m); }catch(e){ wait = null; arm(); } }, 350); return; }
  if(!S || S.st === 'in') return; if(!S.p || S.sync){ S.first = m; return; } var p = G.locate(m.v, m.t + G.skew());
  if(p.space || p.w !== S.p.w){ S.st = 'other'; S.fix = S.foot = null; arm(); draw(); return; }
  var o = S.raw, lim = seated() ? 9e5 : 18e4; S.foot = null; if(o && o.foot && !ship() && m.t - o.t < lim && o.p.w === p.w){ var q = G.path(o.p, p); if(q.m > 12 && q.m < (seated() ? 3e4 : 1500)) S.foot = { hd:q.brg, t:Date.now(), v:q.m / Math.max(1, (m.t - o.t) / 1000), at:m.t }; }   // sans cap : deux positions de suite disent où il va
  S.raw = { p:Object.assign({}, p), t:m.t, foot:!ship() }; S.fix = p; S.vol = null; S.est = null; S.err = 15; S.at = m.t; S.od = S.oq = S.dz = null; follow(); if(reached(gap())){ arrive(); return; }
  // première position : s'il existe un saut bien plus court, on le dit d'abord. La commande suivante affiche le ruban, qu'il ait sauté ou non.
  if(!S.dit){ S.dit = true; S.hp = saut(gap()); if(S.hp){ S.st = 'hop'; arm(); draw(); return; } }
  if(S.st !== 'fly') S.in = performance.now(); S.st = 'fly'; S.hp = null; arm(); draw();
}

/* ---------- le ruban, en points. Petite toile : c'est la seule chose redessinée, rien d'autre ne bouge dans la page. ---------- */
var W = 420, HF = 84, HP = 200, Y = 48, INK = ['#ffa43a', '#fff'], cv = null, g = null, dp = 1, pic = null;
function ink(){ var c = getComputedStyle(cv); INK = [c.color, c.getPropertyValue('--gd-ink').trim() || '#fff']; }
function size(h){ dp = cl(devicePixelRatio || 1, 1, 2); cv.width = Math.round(W * dp); cv.height = Math.round(h * dp); cv.style.height = h + 'px'; g = cv.getContext('2d'); }
function dot(x, y, z, c, a){ if(a <= .02) return; g.globalAlpha = a * .45; g.fillStyle = '#000'; g.fillRect(x - z / 2 - .8, y - z / 2 - .8, z + 1.6, z + 1.6); g.globalAlpha = a; g.fillStyle = c; g.fillRect(x - z / 2, y - z / 2, z, z); }
function icon(x, y, z, c){ var P = S.path || (S.path = new Path2D((G.kinds[S.p.k] || G.kinds.post).p)); g.save(); g.translate(x - z / 2, y - z / 2); g.scale(z / 24, z / 24); g.lineCap = g.lineJoin = 'round'; g.strokeStyle = c || INK[1]; g.lineWidth = 2; g.stroke(P); g.restore(); }
// le lieu : un anneau de points sur un disque sombre ; u (0 à 1) le remplit de la couleur du style quand on est aligné
function mark(x, y, u){ var r = 22, i; g.globalAlpha = .62; g.fillStyle = '#07090c'; g.beginPath(); g.arc(x, y, r + 3, 0, 6.2832); g.fill(); if(u > .01){ g.globalAlpha = u; g.fillStyle = INK[0]; g.beginPath(); g.arc(x, y, (r - 3.5) * (.5 + .5 * u), 0, 6.2832); g.fill(); } for(i = 0; i < 40; i++) dot(x + Math.cos(i / 40 * 6.2832) * r, y + Math.sin(i / 40 * 6.2832) * r, 2.2, INK[0], 1); g.globalAlpha = 1; icon(x, y, 22, u > .5 ? '#07090c' : INK[1]); }
function chev(x, y, dx, dy, a){ g.globalAlpha = a; g.lineCap = g.lineJoin = 'round'; ['rgba(0,0,0,.6)', INK[0]].forEach(function(c, k){ g.strokeStyle = c; g.lineWidth = k ? 2.6 : 5.4; g.beginPath(); g.moveTo(x - dx * 3 - dy * 6, y - dy * 3 - dx * 6); g.lineTo(x + dx * 3, y + dy * 3); g.lineTo(x - dx * 3 + dy * 6, y - dy * 3 + dx * 6); g.stroke(); }); g.globalAlpha = 1; }
function ribbon(n, dt){
  var t = RM ? 0 : n / 1000, a = S.ang, cx = W / 2, R = 166, i, x, p; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, HF);
  if(S.st !== 'fly' || a == null){   // en attente de la commande, ou sans cap : le lieu au centre, des points qui le cherchent
    for(i = 5; i < 26; i++) for(x = -1; x < 2; x += 2){ p = S.st === 'fly' ? 0 : Math.pow(Math.max(0, Math.sin(i * .42 - t * 3.2)), 3); dot(cx + x * i * 7.4, Y, 1.8 + p * 2.6, p > .05 ? INK[0] : INK[1], (.4 + p * .6) * (1 - i / 29)); } mark(cx, Y, S.st === 'fly' ? 1 : 0); return; }
  S.u = (S.u || 0) + ((S.al ? 1 : 0) - (S.u || 0)) * (1 - Math.exp(-dt * 9)); var X = cl(a / 95, -1, 1) * R, dir = a < 0 ? -1 : 1, k = R / 95;
  // les graduations, tous les 15° : elles glissent quand le nez tourne
  for(i = -8; i <= 8; i++){ var q = (i * 15 - ((S.h % 15) + 15) % 15) * k, f = 1 - Math.pow(Math.abs(q) / (R + 26), 2); if(f > 0 && Math.abs(q - X) > 30) dot(cx + q, Y, 2.2, INK[1], .6 * f); }
  // de toi vers le lieu
  for(i = 1, x = Math.abs(X) - 30; i * 7 < x; i++) dot(cx + dir * i * 7, Y, 3.2 + 2 * (.5 + .5 * Math.sin(i * .5 - t * 7)), INK[0], cl((x - i * 7) / 10, .35, 1));
  // toi : l'encoche du haut, et un trait tant qu'il reste à tourner
  g.globalAlpha = 1 - S.u * .55; g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.moveTo(cx - 8.5, 6); g.lineTo(cx + 8.5, 6); g.lineTo(cx, 18.5); g.fill(); g.fillStyle = INK[1]; g.beginPath(); g.moveTo(cx - 6, 7.5); g.lineTo(cx + 6, 7.5); g.lineTo(cx, 16); g.fill();
  if(Math.abs(X) > 34) for(i = -2; i <= 2; i++) dot(cx, Y + i * 6, 2.4, INK[1], 1);
  mark(cx + X, Y, S.u);
  if(Math.abs(a) > 95) for(i = 0; i < 2; i++) chev(cx + X + dir * (32 + i * 8), Y, dir, 0, .4 + .6 * Math.max(0, Math.sin(t * 7 - i)));
  // monter ou descendre : deux chevrons de chaque côté, seulement une fois dans l'axe
  if(S.al && S.vt) for(x = -1; x < 2; x += 2) for(i = 0; i < 2; i++) chev(cx + X + x * 40, Y + S.vt * (4.5 - i * 9), 0, -S.vt, S.u * (.45 + .55 * Math.max(0, Math.sin(t * 6 - i))));
}
// l'arrivée : le ruban se dédouble et s'ouvre sur la photo du lieu, comme un volet
function shutter(k, out){
  var e = k * k * (3 - 2 * k) * (1 - out), cx = W / 2, cy = 100, h = 176 * e, i, s; g.setTransform(dp, 0, 0, dp, 0, 0); g.clearRect(0, 0, W, HP);
  if(h > 2){ g.save(); g.beginPath(); if(g.roundRect) g.roundRect(cx - 156, cy - h / 2, 312, h, 6); else g.rect(cx - 156, cy - h / 2, 312, h); g.clip(); g.fillStyle = '#0b0d10'; g.fillRect(cx - 156, cy - 88, 312, 176); if(pic && pic.naturalWidth){ var z = Math.max(312 / pic.naturalWidth, 176 / pic.naturalHeight), a = pic.naturalWidth * z, b = pic.naturalHeight * z; g.drawImage(pic, cx - a / 2, cy - b / 2, a, b); } else icon(cx, cy, 84); g.restore(); }
  for(s = -1; s < 2; s += 2) for(i = 0; i < 62; i++) dot(cx - 156 + i * 5.1, cy + s * (h / 2 + 3), 2.6, INK[0], 1 - out); g.globalAlpha = 1;
}

/* ---------- le plan de vol ----------
   Un lieu lointain est derrière l'arrondi de la planète : on ne le vise jamais à travers le sol (demande de Victor, 01/01/2027).
   Long trajet : monter hors de l'air (30 km au plus, moins sur les petites lunes), filer à altitude constante, puis redescendre à 30°. Court (moins de 3,5 fois cette altitude, 25 km au moins) : monter ferait perdre du temps, on reste bas.
   Plus haut que ça (après un saut) : on plonge en rasant l'altitude de croisière tant que la planète cache le lieu, puis droit dessus.
   Renvoie { ph: climb | hold | dive | low, g: pente à suivre en degrés, z: altitude de croisière, r: mètres avant la descente }. */
function plan(x){
  var w0 = S.p.w, R = G.get(w0).r, h = Math.max(0, S.fix.al || 0), z = S.p.al || 0, D0 = x.m, top = G.croisiere(w0), V = S.vol, TD = Math.tan(30 * RAD), dh = h - z, c, th;
  if(!V) V = S.vol = { z:D0 < Math.max(25e3, top * 3.5) ? 0 : top, up:true, down:false };
  c = V.z || Math.min(top, 1e4);
  if(h > c + 3000 && !V.down){ th = Math.acos((R + c) / (R + h)); if(D0 / R > th) return { ph:'hold', g:-th / RAD, z:c, r:D0 - th * R }; return { ph:'dive', g:Math.atan2((R + z) * Math.cos(D0 / R) - R - h, (R + z) * Math.sin(D0 / R)) / RAD, z:c, r:0 }; }
  if(V.z && !V.down){
    if(dh > 1500 && D0 <= dh / TD) V.down = true;
    else { if(V.up && h > V.z - 800) V.up = false; else if(!V.up && h < V.z - 5000) V.up = true;
      return V.up ? { ph:'climb', g:cl((V.z - h) / 4000 * 40, 5, 40), z:V.z, r:0 } : { ph:'hold', g:cl((V.z - h) / 500, -5, 5), z:V.z, r:Math.max(0, D0 - dh / TD) }; }
  }
  var s = Math.atan2(dh - (D0 > 1500 ? 150 : 0), Math.max(D0, 200)) / RAD;   // tout près, ou en descente ; loin et bas, on garde son altitude au lieu de raser les collines
  return { ph:V.down ? 'dive' : 'low', g:V.down || s > 8 || s < 0 ? cl(-s, -75, 20) : 0, z:V.z, r:0 };
}
/* ---------- affichage ---------- */
function build(){
  if(box) return; box = d.createElement('div'); box.id = 'cuGuide'; box.setAttribute('role', 'status');
  box.innerHTML = '<canvas aria-hidden="true"></canvas><div class="gd-h"><b class="gd-d"></b><span class="gd-e"></span></div><span class="gd-t"></span><small class="gd-n"></small><button type="button" class="gd-x"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>';
  box.querySelector('.gd-x').addEventListener('click', function(e){ e.stopPropagation(); stop(); }); C.box.appendChild(box); cv = box.firstChild; size(HF); ink();
}
// la commande à taper ressort comme une touche ; tout le reste est du texte pur (un nom de lieu vient d'un joueur)
function put(q, v){ var e = box.querySelector(q); if(e.__v === v) return; e.__v = v; e.textContent = ''; e.hidden = !v; v.split('/showlocation').forEach(function(p, i){ if(i){ var k = d.createElement('kbd'); k.textContent = '/showlocation'; e.appendChild(k); } if(p) e.appendChild(d.createTextNode(p)); }); }
function show(a, b, c, k, eta){ put('.gd-d', a); put('.gd-e', eta || ''); put('.gd-t', b || ''); put('.gd-n', c || ''); if(box.className !== k) box.className = k; }
// où sauter pour finir au plus près, parmi les repères orbitaux et les points de saut notés sur la map : dit seulement quand le saut fait gagner beaucoup.
// C'est le joueur qui saute. via = le repère orbital d'où ce point est visible, quand la planète le cache depuis sa position.
function saut(x){ var h = S.hop === undefined ? S.hop = S.p.hop || G.hop(S.p, S.l) : S.hop; if(!h || x && (x.est || x.d <= 8e4 || h.m >= x.d * .7)) return null; h.via = x && !h.om ? G.via(S.fix, h) : null; return h; }
function draw(){
  if(!S || !box || !(S.p || S.p0)) return; var t = T(), p = S.p || S.p0, st = S.st, W0 = G.get(p.w).n, l = C.lang(), ap = p.a && p.a.approx; if(box.__l !== l){ box.__l = l; var x0 = box.querySelector('.gd-x'); x0.title = t.stop; x0.setAttribute('aria-label', t.stop); }
  if(st === 'in'){ show(ap ? t.about : t.there, ap ? fill(t.aboutS, { n:p.n }) : p.n, '', 'is-in'); return; }
  var R = S.R, leg = R && R.l.length > 1 ? fill(t.leg, { i:R.i + 1, n:R.l.length }) : '', hp;
  if(st === 'other'){ hp = saut(); show(fill(t.other, { w:W0 }), hp ? fill(t.hopO, { w:W0, n:hp.n }) : fill(t.otherS, { w:W0 }), leg, 'is-ask'); return; }
  if(st !== 'fly' && st !== 'hop' || !S.fix){ show(st === 'jump' ? t.jump : t.ask, st === 'jump' ? t.jumpS : fill(R && R.i ? t.legS : t.askS, { n:p.n }), leg, 'is-ask'); return; }
  if(st === 'hop'){ hp = S.hp; show(fill(t.hop, { n:hp.n }), fill(t.hopS, { d:dist(hp.om ? Math.round(hp.m / 5e3) * 5e3 : hp.m) }), hp.via ? fill(t.hopV, { n:hp.via }) : t.hopD, 'is-ask is-hop'); return; }
  var x = gap(), a = S.ang, v = ship(), sp = v ? Math.sqrt(Math.max(0, v.spd * v.spd - (v.vs || 0) * (v.vs || 0))) : 0, eta = S.al && sp > 5 && !(S.pl && S.pl.ph === 'climb') ? x.d / sp : 0, er = S.err + (ap ? 2000 : 0), over = x.m < 400 && Math.abs(x.z) > 400;
  // la distance d'abord, puis une seule consigne : tourner, sinon monter ou descendre, sinon le nom du lieu
  var pl = a != null && !over && S.pl, ph = pl && pl.ph, dv = pl ? pl.g - S.nz : 0, al = S.al, act = true, say, sub = [];
  S.vt = !pl || ph === 'hold' && Math.abs(dv) < 8 ? 0 : Math.abs(dv) > (S.vt ? 2 : 5) ? (dv > 0 ? 1 : -1) : 0;
  if(over) say = x.z > 0 ? t.down : t.up; else if(a == null) say = fill(t.to, { c:t.long[Math.round(x.brg / 45) % 8] }); else if(!al) say = Math.abs(a) > 125 ? t.back : a < 0 ? t.left : t.right;
  else if(ph === 'climb') say = fill(t.climb, { z:Math.round(pl.z / 1000), h:Math.round((S.fix.al || 0) / 1000) }); else if(ph === 'dive') say = fill(t.dive, { n:p.n });
  else if(ph === 'hold'){ say = fill(t.hold, { d:dist(pl.r) }); act = false; } else if(S.vt) say = S.vt > 0 ? t.up : t.down; else { say = p.n; act = false; }
  if(er > Math.max(150, x.d * .1)) sub.push(fill(t.err, { d:dist(er) })); if(leg) sub.push(leg);
  if(x.est) sub = [x.d < 400 ? t.val : t.guess]; else if(C.mesure && C.mesure() && M.s) sub = [M.s]; else if(a == null) sub = [!linked ? t.noLk : H && H.v || seated() ? fill(t.noHd, { v:H && H.v && H.v.n || t.veh }) : t.walk];
  show((x.est ? '≈ ' : '') + dist(x.d), say, sub.join('  ·  '), 'is-fly' + (act ? ' is-act' : ''), eta ? (eta > 90 ? Math.round(eta / 60) + ' ' + t.min : Math.max(1, Math.round(eta)) + ' ' + t.sec) : '');
}
// « jeu » : états reçus par seconde · « cap » : changements de cap · « image » : ce que l'overlay affiche. Entre parenthèses, le plus long trou des 30 dernières
// secondes : on peut donc le lire après un gel. Trou d'image sans trou du jeu = l'overlay n'est plus dessiné ; les deux à la fois = le PC est saturé.
function trou(k, n){ if(M[k + 'L'] && n - M[k + 'L'] > (M[k] || 0)){ M[k] = n - M[k + 'L']; M[k + 'A'] = n; } else if(n - (M[k + 'A'] || 0) > 30000){ M[k] = 0; M[k + 'A'] = n; } M[k + 'L'] = n; }
function mesure(n){
  M.f++; trou('gi', n); var s = (n - M.t) / 1000, q = function(k){ return M[k] > 250 ? ' (trou ' + (M[k] / 1000).toFixed(1) + ' s)' : ''; }; if(s < 2) return;
  if(M.t) M.s = 'jeu ' + Math.round(M.n / s) + '/s' + q('gj') + ' · cap ' + Math.round(M.c / s) + '/s · image ' + Math.round(M.f / s) + '/s' + q('gi') + (B ? ' · priorité ' + B.n + '/' + B.gpu : ' · sans priorité'); M.t = n; M.n = M.c = M.v = M.f = 0;
}
var B = null;   // appli 0.5.14 : processus passés en priorité, et priorité obtenue sur la carte graphique
function loop(n){
  if(!S) return; raf = requestAnimationFrame(loop); if(!S.p) return; var dt = Math.min(1, (n - last) / 1000); if(dt < .004) return; last = n;
  if(S.st === 'in'){ var k = (n - S.in) / 1300, o = cl((n - S.in - S.hold) / 450, 0, 1); if(k < 1.1 || o > 0) shutter(cl(k, 0, 1), o); box.style.opacity = 1 - o; if(o >= 1) suite(); return; }
  if(S.st === 'fly'){
    guess(); var x = gap(); if(reached(x)){ arrive(); return; }
    var h = live(n, dt); if(h == null) h = ship() ? null : head(); S.h = h == null ? null : ((h % 360) + 360) % 360; mesure(n);
    var vv = ship(); if(vv && !S.est){ S.pl = plan(x); var nz = Math.asin(cl((vv.vs || 0) / Math.max(40, vv.spd), -1, 1)) / RAD; S.nz = S.nz == null ? nz : S.nz + (nz - S.nz) * (1 - Math.exp(-dt * 5)); } else S.pl = null;
    S.ang = S.h == null ? null : off(x.brg, S.h); var al = S.ang != null && Math.abs(S.ang) < (S.al ? 10 : 6); if(al !== S.al){ S.al = al; was = 0; } if(n - was > 200){ was = n; draw(); }
  }
  ribbon(n, dt);   // à chaque image : la toile est petite, et un trait qui avance par à-coups se voit
}
function arrive(){
  var p = S.p, me = S, u = p.ph && p.ph[0] || p.zone && p.zone.img, t0 = performance.now(), go = function(){ if(S !== me || S.st === 'in') return; S.st = 'in'; S.in = performance.now(); S.hold = p.a && p.a.approx ? 6000 : 9000; arm(); size(HP); draw(); if(C.sound) C.sound(); C.changed(); };   // validé : la photo, puis tout disparaît tout seul
  S.st = 'end'; pic = null; if(!u){ go(); return; } var im = new Image(); im.onload = function(){ pic = im; go(); }; im.onerror = go; im.src = u; setTimeout(go, 2500);
}

/* ---------- départ, arrêt ---------- */
// une parcelle : on vise son milieu, son contour sert de zone d'arrivée
function zoned(l, id){ var o = null; (Array.isArray(l) ? l : []).forEach(function(z){ if(!G.get(z.w)) return; (z.plots || []).forEach(function(p){ if(p.id !== id) return; var x = 0, y = 0, R = G.get(z.w).r; p.poly.forEach(function(q){ x += q[0] / p.poly.length; y += q[1] / p.poly.length; }); o = { id:p.id, n:p.n, w:z.w, la:z.la + y / R / RAD, lo:z.lo + x / R / RAD / Math.cos(z.la * RAD), al:z.al, k:'zone', a:{}, ph:p.ph || [], zone:{ la:z.la, lo:z.lo, poly:p.poly } }; }); }); return o; }
// l'étape suivante d'un itinéraire : le ruban attend une nouvelle commande, c'est donc le joueur qui décide de repartir
function suite(){ var R = S && S.R; if(R && R.i + 1 < R.l.length){ R.i++; start(R.l[R.i], R); } else stop(); }
function start(p, R){
  if(Array.isArray(p)){ if(!p.length) return; R = { l:p.slice(0, 12), i:0 }; p = R.l[0]; }
  if(!can() || !(C.api.tele && C.api.tele.odo)){ C.old(T().old); return; }
  build(); M = { t:0, n:0, c:0, v:0, f:0, s:'' }; var id = typeof p === 'string' ? p : p.id, me = S = { id:id, st:'ask', p:null, fix:null, err:0, h:null, ang:null, al:false, sync:true, R:R || null }; pic = null; box.style.opacity = 1; size(HF); last = was = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop); arm();
  // l'heure du serveur est mesurée pendant que le joueur tape sa commande ; au pire, on ne l'attend pas plus de trois secondes
  function ready(){ if(S !== me || !S.sync) return; S.sync = false; if(S.p && S.first){ var f = S.first; S.first = null; onPos(f); } }
  G.sync(function(){ return C.sb.rpc('cu_now').then(function(r){ return +r.data; }); }).then(ready, ready); setTimeout(ready, 3000);
  function go(x){ if(S !== me) return; S.p = x; S.id = x.id; box.className = 'is-ask'; draw(); C.changed(); if(S.first && !S.sync){ var f = S.first; S.first = null; onPos(f); } }
  // un point cliqué sur la carte, ou une étape : il arrive sans les points de saut notés par les joueurs, on va les chercher (sinon seuls les repères orbitaux sont proposés)
  if(typeof p !== 'string'){ var ok = function(D){ if(S !== me || S.p) return; S.l = D && D.places; go(p); }; C.fold(); if(p.hop) ok(); else { me.p0 = p; C.sb.rpc('org_places').then(function(r){ ok(r && r.data); }, function(){ ok(); }); setTimeout(ok, 2500); draw(); } return; }
  var t0 = Date.now(); Promise.all([C.sb.rpc('org_places'), C.sb.rpc('org_zones')]).then(function(rr){ if(S !== me) return; var D = rr[0] && rr[0].data, zs = rr[1] && rr[1].data, x = D && (D.places || []).filter(function(q){ return q.id === id && G.get(q.w); })[0]; if(x) x.hop = G.hop(x, D.places); if(x) x.zone = (Array.isArray(zs) ? zs : []).filter(function(z){ return z.pid === id; })[0] || null; else x = zoned(zs, id);
    if(D && D.now) G.skew(Math.round(D.now - (t0 + Date.now()) / 2), Date.now() - t0); if(x) go(x); else { C.toast(D ? T().gone : T().bad, true); suite(); } }, function(){ if(S === me){ stop(); C.toast(T().bad, true); } });
}
function stop(){ if(!S) return; S = null; pic = null; cancelAnimationFrame(raf); if(box){ box.remove(); box = cv = g = null; } arm(); C.changed(); }

var vt = 0;   // dernier état avec un vaisseau : un état isolé sans lui ne fait pas disparaître le ruban
w.CUGuide = {
  init:function(o){ C = o; if(!C.api) return; C.api.on('cu:pos', onPos); C.api.on('cu:boost', function(m){ B = m && m.on ? m : null; }); C.api.on('cu:tele', function(m){ if(!m) return; if(m.state){ linked = m.state === 'on'; if(!linked){ H = null; K.q = []; } } if(m.hud){ var h0 = H; H = m.hud; sample(); if(H.v) vt = performance.now(); else if(h0 && h0.v && performance.now() - vt < 700) H = Object.assign({}, H, { v:h0.v }); } }); w.addEventListener('cu-look', function(){ if(box) requestAnimationFrame(function(){ if(box){ ink(); } }); }); },
  start:start, stop:stop, on:function(){ return S ? S.id : null; }, can:can, listen:function(f){ wait = f || null; arm(); }, say:function(m, bad){ C.toast(m, bad); if(!bad && C.tick) C.tick(); }, waiting:function(){ return !!wait; }, game:function(){ C.fold(); }, name:function(){ return S && S.p ? S.p.n : ''; }, _:function(){ return S; }
};
})();
