/* =====================================================================
   COURIERS UNITED · Zones et parcelles de la Map d'une organisation (prototype validé le 29/12/2026)
   Une zone : un périmètre tracé par le chef ou un officier. Dedans, chaque membre prend une parcelle, un carré qu'il découpe s'il veut.
   Même scène de points que la Map (cu-map.js la prête) : le globe devient le plan. Contours en mètres autour du centre (x est, y nord).
   Les points d'une zone viennent de /showlocation, tapé par le joueur en survolant : jamais de la télémétrie (conditions de CIG, § 5).
   Tout est revérifié par la base (sql/2026-12-29-zones-parcelles.sql) : dedans, sans chevauchement, pas trop grand.
   CUZone(ctx) → { open(zone), create(), refresh(zone), repaint(), leave(), click, over, key }
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var TX = {
  fr:{ w1:'Où est <span>ta zone</span> ?', w1o:'Clique un lieu déjà noté : la zone se dessine autour, toute seule.', w1g:'Ou va au milieu de la zone et tape cette commande une fois', w1n:'Aucun lieu noté sur cet astre. Note d\'abord un lieu au milieu de la zone.', w2:'Règle <span>la taille</span>', w2s:'Glisse la zone pour la déplacer.', rad:'Largeur', circ:'Rond', sq:'Carré', fine:'Ajuster point par point', flyb:'Préciser en volant', auto:'Revenir à une forme simple', back:'Retour au globe', sub:'{a} · {n} parcelle(s)', take:'Prendre ma parcelle', mine:'Voir ma parcelle', edit:'Modifier la zone', none:'Personne ici pour l\'instant. Prends la première parcelle.', by:'Parcelle de {n}', me:'Toi',
    t1:'Survole <span>la zone</span>', t1s:'Fais le tour en vaisseau, sans te poser. Au-dessus de chaque bord, tape la commande : le contour se dessine tout seul.', undo:'Retirer le dernier', game:'Retourner en jeu', add:'Point {n} ajouté', add3:'Contour fermé : {n} points. Continue, ou ouvre l\'overlay (Alt+F6).', same:'Trop près du point précédent. Avance un peu.', world:'Ce point est sur un autre astre.', far:'Ce point est trop loin de la zone.', space:'Trop haut : rapproche-toi du sol.', maxp:'14 points au maximum.', busy:'Envoi…', plotOut:'La parcelle de {n} sort de la zone', delZ:'Supprimer la zone', delZQ:'Supprimer {n} et ses {k} parcelle(s) ?', goneZ:'{n} n\'est plus sur la map', ph:'Ajouter une photo', rmPh:'Retirer la photo', stopG:'Arrêter le guidage', pts:'{n} point(s)', min:'3 au minimum', again:'Recommencer', next:'Continuer', quit:'Quitter', prev:'Retour',
    t2:'Ajuste <span>le contour</span>', t2s:'Glisse les points. Le + en ajoute un, la croix retire celui qui est choisi.', rm:'Retirer ce point', cross:'Le contour se croise : écarte les points.',
    t3:'Son <span>nom</span> ?', nameZ:'Nom de la zone', phZ:'Scrap Island', size:'Taille d\'une parcelle', save:'Enregistrer', savedZ:'{n} est sur la map', need:'Donne-lui un nom d\'au moins 3 lettres',
    p1:'Pose <span>ta parcelle</span>', p1s:'Glisse le carré où tu veux t\'installer.', turn:'Tourner', cut:'Découper point par point', uncut:'Revenir au carré', p2:'Découpe <span>ta parcelle</span>', p2s:'Glisse les coins, ajoute des points avec le +.', p3:'Un <span>nom</span> ?', nameP:'Nom de ta parcelle', phP:'Base de Mayco',
    ok:'La place est libre', out:'Elle dépasse de la zone', over:'Elle touche celle de {n}', big:'Trop grande : {a} au maximum', full:'Plus de place pour un carré entier. Pose-le puis découpe-le.', savedP:'{n} est à toi', del:'Libérer', delQ:'Libérer {n} ?', freed:'Parcelle libérée', go:'M\'y emmener', area:'Surface', pos:'Position', close:'Fermer', cmd:'Commande copiée', editP:'Redessiner', scale:'{n} m', globe:'Plan de {n}', pt:'Point {n}', addPt:'Ajouter un point' },
  en:{ w1:'Where is <span>your zone</span>?', w1o:'Click a saved place: the zone draws itself around it.', w1g:'Or go to the middle of the zone and type this command once', w1n:'No saved place on this world. First save a place in the middle of the zone.', w2:'Set <span>its size</span>', w2s:'Drag the zone to move it.', rad:'Width', circ:'Round', sq:'Square', fine:'Adjust point by point', flyb:'Refine by flying', auto:'Back to a simple shape', back:'Back to the globe', sub:'{a} · {n} plot(s)', take:'Claim my plot', mine:'See my plot', edit:'Edit the zone', none:'Nobody here yet. Claim the first plot.', by:'{n}\'s plot', me:'You',
    t1:'Fly over <span>the zone</span>', t1s:'Circle it in your ship, no need to land. Above each edge, type the command: the outline draws itself.', undo:'Remove the last one', game:'Back to the game', add:'Point {n} added', add3:'Outline closed: {n} points. Keep going, or open the overlay (Alt+F6).', same:'Too close to the previous point. Move a little.', world:'This point is on another world.', far:'This point is too far from the zone.', space:'Too high: get closer to the ground.', maxp:'14 points at most.', busy:'Sending…', plotOut:'{n}\'s plot is outside the zone', delZ:'Delete the zone', delZQ:'Delete {n} and its {k} plot(s)?', goneZ:'{n} is off the map', ph:'Add a photo', rmPh:'Remove the photo', stopG:'Stop guidance', pts:'{n} point(s)', min:'3 at least', again:'Start over', next:'Continue', quit:'Quit', prev:'Back',
    t2:'Adjust <span>the outline</span>', t2s:'Drag the points. The + adds one, the cross removes the selected one.', rm:'Remove this point', cross:'The outline crosses itself: spread the points.',
    t3:'What\'s its <span>name</span>?', nameZ:'Zone name', phZ:'Scrap Island', size:'Plot size', save:'Save', savedZ:'{n} is on the map', need:'Give it a name of 3 letters or more',
    p1:'Place <span>your plot</span>', p1s:'Drag the square where you want to settle.', turn:'Rotate', cut:'Shape it point by point', uncut:'Back to the square', p2:'Shape <span>your plot</span>', p2s:'Drag the corners, add points with the +.', p3:'A <span>name</span>?', nameP:'Name of your plot', phP:'Mayco\'s base',
    ok:'This spot is free', out:'It goes outside the zone', over:'It touches {n}\'s plot', big:'Too big: {a} at most', full:'No room left for a full square. Place it, then shape it.', savedP:'{n} is yours', del:'Release', delQ:'Release {n}?', freed:'Plot released', go:'Take me there', area:'Area', pos:'Position', close:'Close', cmd:'Command copied', editP:'Redraw', scale:'{n} m', globe:'Plan of {n}', pt:'Point {n}', addPt:'Add a point' }
};
var COLS = ['#35d0ba', '#f0c24a', '#ff5f8f', '#8fa8ff', '#d7e34a', '#c78bff', '#6fd06a', '#ff7b52'];
/* ---------- géométrie ---------- */
function area(p){ var s = 0; for(var i = 0; i < p.length; i++){ var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); }
function mid(p){ var x = 0, y = 0; p.forEach(function(q){ x += q[0]; y += q[1]; }); return [x / p.length, y / p.length]; }
function inside(q, p){ var c = false; for(var i = 0, j = p.length - 1; i < p.length; j = i++) if((p[i][1] > q[1]) !== (p[j][1] > q[1]) && q[0] < (p[j][0] - p[i][0]) * (q[1] - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; }
function cut(a, b, c, e){ function o(p, q, r){ return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); } return o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0; }
function edges(p, q){ return p.some(function(a, i){ var b = p[(i + 1) % p.length]; return q.some(function(c, j){ return cut(a, b, c, q[(j + 1) % q.length]); }); }); }
function knot(p){ for(var i = 0; i < p.length; i++) for(var j = i + 1; j < p.length; j++) if(cut(p[i], p[(i + 1) % p.length], p[j], p[(j + 1) % p.length])) return true; return false; }
function hit(p, q){ return edges(p, q) || inside(mid(p), q) || inside(mid(q), p) || p.some(function(a){ return inside(a, q); }) || q.some(function(a){ return inside(a, p); }); }
function shr(p){ var c = mid(p); return p.map(function(q){ return [c[0] + (q[0] - c[0]) * .98, c[1] + (q[1] - c[1]) * .98]; }); }
function within(p, z){ return p.every(function(a){ return inside(a, z); }) && !edges(p, z); }
function square(c, s, t){ var a = t * Math.PI / 180, h = s / 2; return [[-h, -h], [h, -h], [h, h], [-h, h]].map(function(q){ return [c[0] + q[0] * Math.cos(a) - q[1] * Math.sin(a), c[1] + q[0] * Math.sin(a) + q[1] * Math.cos(a)]; }); }
// les points d'un survol arrivent dans n'importe quel ordre : on fait le tour depuis le centre
function tour(p){ var c = mid(p); return p.slice().sort(function(a, b){ return Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]); }); }
function samp(p, n, open){ var L = [], T = 0, m = p.length, k = open ? m - 1 : m, i; for(i = 0; i < k; i++){ var a = p[i], b = p[(i + 1) % m], l = Math.hypot(b[0] - a[0], b[1] - a[1]); L.push(l); T += l; } var out = [], j = 0, s = 0; for(i = 0; i < n; i++){ var t = i / n * T; while(j < L.length - 1 && s + L[j] < t){ s += L[j]; j++; } var u = L[j] ? (t - s) / L[j] : 0, a1 = p[j], b1 = p[(j + 1) % m]; out.push([a1[0] + (b1[0] - a1[0]) * u, a1[1] + (b1[1] - a1[1]) * u]); } return out; }
function box(p){ var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; p.forEach(function(q){ x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }); return [x0, y0, x1, y1]; }

w.CUZone = function(X){
  var esc = X.esc, svg = X.svg, IC = X.IC, Z = null, M = 'view', D = null, el = null, lay = null, V = { cx:0, cy:0, k:.001, tx:0, ty:0, tk:.001 }, sel = 0, hov = 0, pick = -1, wave = null, busy = false, D2 = Math.PI / 180;
  function col(p){ return (p.c || 0) % COLS.length; }
  function T(){ return TX[X.L()]; }
  function fill(s, o){ return s.replace(/\{(\w)\}/g, function(m, k){ return o[k]; }); }
  function num(n){ return Math.round(n).toLocaleString(X.L() === 'en' ? 'en-GB' : 'fr-FR'); }
  function am(m2){ return m2 >= 1e6 ? (m2 / 1e6).toLocaleString(X.L() === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits:2 }) + ' km²' : num(Math.round(m2 / 100) * 100) + ' m²'; }
  function pl(s, n){ return s.replace('{n}', n).replace(/\(s\)/g, n > 1 ? 's' : ''); }
  function get(id){ return Z.plots.filter(function(p){ return p.id === id; })[0]; } function me(p){ return p.uid === X.me(); } function mine(){ return Z.plots.filter(me)[0]; }
  // mètres autour du centre ↔ latitude, longitude
  function geo(q){ var R = X.G.get(Z.w).r; return { la:Z.la + q[1] / R / D2, lo:((Z.lo + q[0] / R / D2 / Math.cos(Z.la * D2) + 540) % 360) - 180 }; }
  function loc(o, p){ var R = X.G.get(o.w).r, dl = ((p.lo - o.lo + 540) % 360) - 180; return [dl * D2 * R * Math.cos(o.la * D2), (p.la - o.la) * D2 * R]; }
  function spot(p){ var c = p ? geo(mid(p.poly)) : geo(mid(Z.poly)); return { id:p ? p.id : Z.id, n:p ? p.n : Z.n, w:Z.w, la:c.la, lo:c.lo, al:Z.al, k:'zone', a:{}, ph:p && p.ph || [] }; }
  /* ---------- le plan, en points ---------- */
  var NA = 5200, NZ = 1500, NP = 3300, ND = 900, lat = [], zs = [], ps = [], ds = null, H0 = Array.from({ length:NP }, function(_, i){ var x = Math.sin(i * 91.7) * 43758.5453; return x - Math.floor(x); });
  function plan(){   // recalculé seulement quand quelque chose change
    var poly = M === 'trace' ? D.pts : Z.poly, b = box(M === 'trace' && D.st === 1 && poly.length < 2 ? [[-1150, -760], [1150, 760]] : poly), m = 160, W = b[2] - b[0] + 2 * m, H = b[3] - b[1] + 2 * m, st = Math.sqrt(W * H / NA) * 1.01; lat = [];
    var x0 = Math.floor((b[0] - m) / st) * st, y0 = Math.floor((b[1] - m) / st) * st; for(var y = y0; y < b[3] + m; y += st) for(var x = x0; x < b[2] + m; x += st) if(lat.length < NA) lat.push([x, y, poly.length > 2 && inside([x, y], poly) ? 1 : 0]);
    zs = poly.length > 1 ? samp(poly, NZ, poly.length < 3) : []; var vis = M === 'trace' ? [] : Z.plots.filter(function(p){ return !(D && D.id === p.id); }), n = vis.length ? Math.min(520, Math.floor(NP / vis.length)) : 0; ps = [];
    vis.forEach(function(p){ var o = samp(p.poly, Math.floor(n * .55)), c = 4 + col(p), bb = box(p.poly), k = 0, i = 0; o.forEach(function(q){ ps.push([q[0], q[1], c, 1, p.id]); }); while(k < n * .45 && i < 4000){ i++; var q = [bb[0] + H0[(i * 2 + ps.length) % NP] * (bb[2] - bb[0]), bb[1] + H0[(i * 7 + 3) % NP] * (bb[3] - bb[1])]; if(inside(q, p.poly)){ ps.push([q[0], q[1], c, .5, p.id]); k++; } } });
    ds = D && M === 'plot' ? samp(D.poly, 620).map(function(q){ return [q[0], q[1], 1]; }) : null; if(ds){ var bx = box(D.poly), g = 0; for(var u = 0; u < 3000 && g < ND - 620; u++){ var r = [bx[0] + H0[(u * 3) % NP] * (bx[2] - bx[0]), bx[1] + H0[(u * 11 + 5) % NP] * (bx[3] - bx[1])]; if(inside(r, D.poly)){ ds.push([r[0], r[1], .4]); g++; } } }
  }
  function fit(now){ var cw = X.cv.offsetWidth || 900, ch = X.cv.offsetHeight || 600, b = box(M === 'trace' && D.pts.length < 2 ? [[-860, -640], [860, 640]] : M === 'trace' ? D.pts : Z.poly), k = Math.min(cw * .8 / Math.max(200, b[2] - b[0]), (ch - 120) / Math.max(200, b[3] - b[1])); V.tx = (b[0] + b[2]) / 2; V.ty = (b[1] + b[3]) / 2; V.tk = k; if(now){ V.cx = V.tx; V.cy = V.ty; V.k = V.tk; } }
  var A = { mas:1, flat:1, still:1, pit:0, pal:COLS,
    tick:function(t, dt){ var sz = X.cv.offsetWidth + 'x' + X.cv.offsetHeight; if(sz !== V.sz){ V.sz = sz; fit(true); }   // fenêtre redimensionnée, ou overlay rouvert après un survol
      var e = RM ? 1 : 1 - Math.exp(-dt * 6); if(!drag){ V.cx += (V.tx - V.cx) * e; V.cy += (V.ty - V.cy) * e; V.k += (V.tk - V.k) * e; } this.u = V.k / this.vs; place(); },
    dyn:function(i, o, t){
      var u = this.u; o[2] = 0; o[4] = 0; o[3] = 0; function at(x, y){ o[0] = (x - V.cx) * u; o[1] = -(y - V.cy) * u; }
      if(i < NA){ var q = lat[i]; if(!q) return; at(q[0], q[1]); var gl = q[2] ? .62 + .2 * Math.sin(q[0] * .009 + t * .7) * Math.cos(q[1] * .011 - t * .5) : .1, wv = 0; if(wave){ var r = Math.hypot(q[0] - wave.x, q[1] - wave.y), f = r - (t - wave.t) * 900; wv = f > 0 ? 0 : Math.exp(-f * f / 9000) * Math.exp(-(t - wave.t) * 1.2); } o[3] = Math.min(1, gl + wv); o[4] = wv > .3 ? 1 : 0; o[5] = ((q[2] ? 1.9 : 1.5) + wv * 2) / this.vs; return; }
      i -= NA; if(i < NZ){ var z = zs[i]; if(!z) return; at(z[0], z[1]); var dash = (i + Math.floor(t * 40)) % 60; o[3] = dash < 44 ? 1 : .35; o[5] = 2.3 / this.vs; return; }
      i -= NZ; if(i < NP){ var p = ps[i]; if(!p) return; at(p[0], p[1]); var on = p[4] === sel || p[4] === hov; o[4] = p[2]; o[3] = p[3] === 1 ? 1 : on ? .85 : .4; o[5] = (p[3] === 1 ? (on ? 3 : 2.2) : 1.7) / this.vs; return; }
      i -= NP; if(i < ND){ var e = D && ds && ds[i]; if(!e) return; at(e[0], e[1]); o[4] = D.bad ? 2 : 1; o[3] = e[2]; o[5] = (e[2] === 1 ? 2.8 : 1.8) / this.vs; return; }
    } };
  /* ---------- étiquettes et poignées, posées sur le plan ---------- */
  function px(q){ var v = X.E().view; return [v.x + (q[0] - V.cx) * V.k, v.y - (q[1] - V.cy) * V.k]; } function m(x, y){ var v = X.E().view, r = X.cv.getBoundingClientRect(); return [(x - r.left - v.x) / V.k + V.cx, -(y - r.top - v.y) / V.k + V.cy]; }
  function polyNow(){ return M === 'trace' && D.st === 2 && !D.rad && !D.fly ? D.pts : M === 'plot' && D.cut && D.st === 1 ? D.poly : null; }
  function layer(){
    if(!lay) return; var t = T(), h = '', p = polyNow();
    if(M !== 'trace') h += Z.plots.map(function(q){ return D && D.id === q.id ? '' : '<button type="button" class="zn-tag" data-zn="open:' + q.id + '" data-zh="' + q.id + '" style="--c:' + COLS[col(q)] + '"><i></i><b>' + esc(q.n) + '</b></button>'; }).join('');
    if(p) h += p.map(function(q, i){ return '<button type="button" class="zn-h' + (i === pick ? ' on' : '') + '" data-i="' + i + '" aria-label="' + esc(fill(t.pt, { n:i + 1 })) + '"></button>' + (p.length < 14 ? '<button type="button" class="zn-h is-m" data-m="' + i + '" aria-label="' + esc(t.addPt) + '">' + svg(IC.plus) + '</button>' : ''); }).join('');
    if(M === 'plot' && D.st === 1 && !D.cut) h += '<button type="button" class="zn-h is-r" data-r="1" aria-label="' + esc(t.turn) + '">' + svg('M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5') + '</button>';
    lay.innerHTML = h; place();
  }
  function place(){
    if(!lay) return; var p = polyNow();
    [].forEach.call(lay.children, function(b){ var q; if(b.hasAttribute('data-zh')){ q = get(b.getAttribute('data-zh')); if(!q) return; q = px(mid(q.poly)); b.classList.toggle('on', b.getAttribute('data-zh') === sel || b.getAttribute('data-zh') === hov); }
      else if(b.hasAttribute('data-i')) q = p && p[+b.getAttribute('data-i')] && px(p[+b.getAttribute('data-i')]); else if(b.hasAttribute('data-m')){ var i = +b.getAttribute('data-m'); q = p && p[i] && px([(p[i][0] + p[(i + 1) % p.length][0]) / 2, (p[i][1] + p[(i + 1) % p.length][1]) / 2]); }
      else { var c = px(D.c), a = D.a * Math.PI / 180; q = [c[0] + Math.sin(a) * -(Z.size / 2 * V.k + 34), c[1] - Math.cos(a) * (Z.size / 2 * V.k + 34)]; }
      if(q) b.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px) translate(-50%,-50%)'; });
    var s = el.querySelector('.zn-sc'); if(s){ var n = [50, 100, 200, 500, 1000].filter(function(x){ return x * V.k < 170; }).pop() || 50; if(s.__n !== n){ s.__n = n; s.querySelector('b').textContent = fill(T().scale, { n:num(n) }); } s.style.setProperty('--w', (n * V.k).toFixed(1) + 'px'); }
  }
  /* ---------- validité ---------- */
  function check(){
    var t = T(), msg = ''; if(M === 'trace'){ var rb = el.querySelector('.zn-rg b'); if(rb) rb.textContent = fill(t.scale, { n:num(D.rad * 2) }); D.bad = D.pts.length > 3 && knot(D.pts); var po = !D.bad && Z && Z.plots.filter(function(p){ return !within(shr(p.poly), D.pts); })[0]; msg = D.bad ? t.cross : po ? fill(t.plotOut, { n:me(po) ? t.me : po.by }) : am(area(D.pts)); if(po) D.bad = true; }
    else { var o = Z.plots.filter(function(p){ return p.id !== D.id && hit(shr(D.poly), p.poly); })[0], mx = Z.size * Z.size; D.bad = true;
      if(knot(D.poly)) msg = t.cross; else if(!within(shr(D.poly), Z.poly)) msg = t.out; else if(o) msg = fill(t.over, { n:me(o) ? t.me : o.by }); else if(area(D.poly) > mx * 1.005) msg = fill(t.big, { a:am(mx) }); else { D.bad = false; msg = t.ok + ' · ' + am(area(D.poly)); } }
    var s = el.querySelector('.zn-st'); if(s){ s.textContent = msg; s.classList.toggle('is-bad', !!D.bad); } var b = el.querySelector('[data-zn=next]'); if(b) b.disabled = !!D.bad; plan();
  }
  /* ---------- panneau ---------- */
  function H(q, s){ return '<div class="zn-hd"><h2 class="cd zn-q">' + q + '</h2>' + (s ? '<p>' + esc(s) + '</p>' : '') + '</div>'; }
  function foot(a){ return '<div class="pm-ft pm-foot zn-ft">' + a + '</div>'; } function btn(k, l, c, x){ return '<button type="button" class="btn ' + (c || 's') + '" data-zn="' + k + '"' + (x || '') + '>' + l + '</button>'; }
  function goBtn(id, c){ var t = T(); return X.guiding() === id ? btn('unguide', esc(t.stopG), c) : btn('go:' + id, svg(IC.go) + esc(t.go), c); }
  function cmd(){ return '<button type="button" class="pm-cmd mono" data-zn="cmd">/showlocation' + svg(IC.copy) + '</button>'; }
  // forme simple : un rond ou un carré autour de D.c, largeur D.rad × 2
  function shape(){ var p = [], n = D.form === 's' ? 4 : 12, k; for(k = 0; k < n; k++){ var a = (k + (n === 4 ? .5 : 0)) / n * 2 * Math.PI, l = n === 4 ? D.rad * Math.SQRT2 : D.rad; p.push([D.c[0] + Math.cos(a) * l, D.c[1] + Math.sin(a) * l]); } D.pts = p; D.log = p.slice(); }
  function auto(o, n){ D.o = o; D.c = [0, 0]; D.rad = 500; D.form = 'c'; D.n = D.n || n || ''; D.st = 2; D.fly = false; wave = { x:0, y:0, t:performance.now() / 1000 }; shape(); fit(); plan(); panel(); if(X.cv.offsetWidth) X.E().redo(700); }
  function panel(){
    var a = el.querySelector('.pm-pa'), t = T(), h;
    if(M === 'view'){ h = '<div class="pm-sc">' + (Z.plots.length ? Z.plots.map(function(p, i){ return '<button type="button" class="pm-row" style="--i:' + i + '" data-zn="open:' + p.id + '" data-zh="' + p.id + '"><span class="zn-dot" style="--c:' + COLS[col(p)] + '"></span><span class="og-n"><b>' + esc(p.n) + '</b><small>' + esc((me(p) ? t.me : p.by) + ' · ' + am(area(p.poly))) + '</small></span></button>'; }).join('') : '<p class="pm-no">' + esc(t.none) + '</p>') + '</div>' + foot((mine() ? btn('open:' + mine().id, esc(t.mine), 'p') : btn('take', svg(IC.plus) + esc(t.take), 'p')) + goBtn(Z.id, 's') + (X.staff() ? btn('edit', esc(t.edit)) : '')); }
    else if(M === 'trace' && D.fly){ var n = D.pts.length; h = '<div class="pm-sc zn-bd">' + H(t.t1, t.t1s) + cmd() + '<p class="zn-ct"><b class="cd">' + n + '</b><span>' + esc(pl(t.pts, n).replace(/^\d+ /, '')) + (n < 3 ? ' · ' + esc(t.min) : '') + '</span></p>' + (n ? btn('undo', svg(IC.x) + esc(t.undo), 's sm') : '') + '</div>' +
      foot((n > 2 ? btn('next', esc(t.next), 'p') : '') + btn('game', esc(t.game), n > 2 ? 's' : 'p') + btn('prev', esc(t.prev))); X.catcher().listen(caught, true); }
    // un lieu cliqué, ou une seule commande au milieu : la zone se dessine toute seule
    else if(M === 'trace' && D.st === 1){ var lv = X.catcher(), pls = X.places(); h = '<div class="pm-sc zn-bd">' + H(t.w1, pls.length ? t.w1o : lv ? '' : t.w1n) + (pls.length ? '<div class="zn-pls">' + pls.map(function(p){ return btn('from:' + p.id, svg(X.G.kinds[p.k].p) + esc(p.n)); }).join('') + '</div>' : '') +
      (lv ? '<p class="zn-k">' + esc(t.w1g) + '</p>' + cmd() : '') + '</div>' + foot((lv ? btn('game', esc(t.game)) : '') + btn('quit', esc(t.quit), 's pm-q')); if(lv) lv.listen(caught); }
    else if(M === 'trace' && D.st === 2 && D.rad) h = '<div class="pm-sc zn-bd">' + H(t.w2, t.w2s) + '<label class="zn-rg"><span>' + esc(t.rad) + '</span><b class="cd"></b><input type="range" min="200" max="4000" step="50" value="' + D.rad * 2 + '" aria-label="' + esc(t.rad) + '"></label><div class="pm-os" role="group">' + [['c', t.circ], ['s', t.sq]].map(function(x){ return '<button type="button" class="pm-o" aria-pressed="' + (D.form === x[0]) + '" data-zn="form:' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div><p class="zn-st"></p>' + btn('fine', esc(t.fine), 's sm') + (X.catcher() ? btn('flyb', esc(t.flyb), 's sm') : '') + '</div>' + foot(btn('next', esc(t.next), 'p') + btn('prev', esc(t.prev)));
    else if(M === 'trace' && D.st === 2) h = '<div class="pm-sc zn-bd">' + H(t.t2, t.t2s) + '<p class="zn-st"></p>' + btn('rm', svg(IC.x) + esc(t.rm), 's sm', pick < 0 || D.pts.length < 4 ? ' disabled' : '') + (Z ? '' : btn('auto', esc(t.auto), 's sm')) + '</div>' + foot(btn('next', esc(t.next), 'p') + (Z ? btn('quit', esc(t.quit)) + btn('delz', esc(t.delZ), 's sp-del') : btn('prev', esc(t.prev))));
    else if(M === 'plot' && D.st === 1) h = '<div class="pm-sc zn-bd">' + H(D.cut ? t.p2 : t.p1, D.cut ? t.p2s : t.p1s) + '<p class="zn-st"></p>' + (D.cut ? btn('rm', svg(IC.x) + esc(t.rm), 's sm', pick < 0 || D.poly.length < 4 ? ' disabled' : '') + btn('uncut', esc(t.uncut), 's sm') : btn('cut', esc(t.cut), 's sm')) + '</div>' + foot(btn('next', esc(t.next), 'p') + btn('quit', esc(t.quit), 's pm-q'));
    else { var z = M === 'trace'; h = '<div class="pm-sc zn-bd">' + H(z ? t.t3 : t.p3) + '<label class="og-fld is-big"><input name="zn" maxlength="28" autocomplete="off" aria-label="' + esc(z ? t.nameZ : t.nameP) + '" placeholder="' + esc(z ? t.phZ : t.phP) + '" value="' + esc(D.n || '') + '"></label><p class="og-err" role="alert" hidden></p>' + (z ? '<div class="zn-sz"><span class="pm-ql">' + esc(t.size) + '</span><div class="pm-os" role="group" aria-label="' + esc(t.size) + '">' + [100, 200, 300].map(function(n){ return '<button type="button" class="pm-o" aria-pressed="' + (D.size === n) + '" data-zn="size:' + n + '">' + n + ' × ' + n + ' m</button>'; }).join('') + '</div></div>' : '<div class="zn-ph"></div>') + '</div>' + foot(btn('save', esc(t.save), 'p') + btn('prev', esc(t.prev))); }
    if(!(M === 'trace' && (D.st === 1 || D.fly))) X.unlisten();
    if(M !== 'view') el.querySelector('.is-zone').setAttribute('data-e', '1'); else el.querySelector('.is-zone').removeAttribute('data-e');
    a.innerHTML = h; a.classList.add('is-in'); var i = a.querySelector('[name=zn]'); if(i){ i.addEventListener('input', function(){ D.n = i.value; a.querySelector('.og-err').hidden = true; }); i.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); save(); } }); setTimeout(function(){ i.focus({ preventScroll:true }); }, 80); }
    var rg = a.querySelector('.zn-rg input'); if(rg){ rg.addEventListener('input', function(){ D.rad = rg.value / 2; shape(); check(); if(D.rad * 2.1 * V.tk > X.cv.offsetHeight) fit(); }); rg.addEventListener('change', function(){ fit(); }); }
    if(D) check(); layer(); pics();
  }
  // photos de la parcelle : même chaîne que celles d'un lieu (cu-map.js : ré-encodées en WebP, vignette à côté)
  function pics(){ var b = el.querySelector('.zn-ph'), t = T(); if(!b || !D) return; b.innerHTML = D.ph.map(function(x, i){ return '<span class="' + (x.busy ? 'is-busy' : '') + '"><img src="' + esc(x.url) + '" alt=""><button type="button" class="pm-fb is-x" data-zn="rmph:' + i + '" aria-label="' + esc(t.rmPh) + '" title="' + esc(t.rmPh) + '">' + svg(IC.x) + '</button></span>'; }).join('') + (D.ph.length < 3 ? '<label class="og-drop pm-drop is-s">' + svg(IC.pic) + '<b class="cd">' + esc(t.ph) + '</b><input type="file" accept="image/*" multiple></label>' : ''); var f = b.querySelector('input'); if(f) f.addEventListener('change', function(){ X.take(f.files, D.ph, 3, pics); }); }
  function head(){ var h = el.querySelector('.pm-w'), t = T(), n = M === 'trace' && !(Z && Z.n) ? '' : Z.n; h.innerHTML = '<button type="button" class="pm-wb" data-zn="back" aria-label="' + esc(t.back) + '" title="' + esc(t.back) + '">' + svg(IC.prev) + '</button><div><h2 class="cd">' + esc(n || X.G.get(X.world()).n) + '</h2><small>' + (n && M !== 'trace' ? esc(pl(fill(t.sub, { a:am(area(Z.poly)), n:'{n}' }), Z.plots.length)) : '&nbsp;') + '</small></div>'; }
  function screen(from){
    el = X.el(); el.innerHTML = '<div class="pm-map is-zone"><div class="pm-st plate"><div class="pm-cv"></div><div class="zn-ov"></div><div class="pm-w"></div><span class="zn-n mono" aria-hidden="true">N</span><span class="zn-sc" aria-hidden="true"><b class="mono"></b></span></div><aside class="pm-pa plate"></aside></div>';
    el.querySelector('.pm-cv').appendChild(X.cv); X.cv.classList.remove('is-grab', 'is-off'); lay = el.querySelector('.zn-ov'); lay.addEventListener('pointerdown', down); fit(true); plan(); head(); panel(); X.E().go(A, { dur:1300 });
  }
  /* ---------- gestes ---------- */
  var drag = null;
  function down(e){
    var b = e.target.closest('button'), p = polyNow(), q = m(e.clientX, e.clientY); if(b && b.hasAttribute('data-zn')) return;
    if(b && b.hasAttribute('data-m')){ var i = +b.getAttribute('data-m'); if(p.length >= 14) return; p.splice(i + 1, 0, q); pick = i + 1; drag = { i:pick }; panel(); } else if(b && b.hasAttribute('data-i')){ pick = +b.getAttribute('data-i'); drag = { i:pick }; panel(); } else if(b && b.hasAttribute('data-r')) drag = { r:1 };
    else if(M === 'trace' && D.st === 2 && D.rad && inside(q, D.pts)) drag = { z:q }; else if(M === 'plot' && D.st === 1 && inside(q, D.poly)) drag = { o:q }; else if(M === 'view'){ var hitp = Z.plots.filter(function(x){ return inside(q, x.poly); })[0]; if(hitp) sheet(hitp.id); return; } else return;
    e.preventDefault(); lay.classList.add('is-drag'); d.addEventListener('pointermove', move); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up);
  }
  function move(e){ if(!drag) return; var q = m(e.clientX, e.clientY), p = polyNow(); if(drag.z){ D.c = [D.c[0] + q[0] - drag.z[0], D.c[1] + q[1] - drag.z[1]]; drag.z = q; shape(); } else if(drag.i != null) p[drag.i] = q; else if(drag.r){ D.a = Math.round(Math.atan2(-(q[0] - D.c[0]), q[1] - D.c[1]) * 180 / Math.PI / 5) * 5; D.poly = square(D.c, Z.size, D.a); } else { var x = q[0] - drag.o[0], y = q[1] - drag.o[1]; drag.o = q; D.c = [D.c[0] + x, D.c[1] + y]; D.poly = D.poly.map(function(a){ return [a[0] + x, a[1] + y]; }); } check(); place(); }
  function up(){ drag = null; lay.classList.remove('is-drag'); d.removeEventListener('pointermove', move); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up); if(M === 'trace') fit(); }
  function key(e){ var b = e.target.closest && e.target.closest('.zn-h[data-i]'), p = polyNow(), k = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, 1], ArrowDown:[0, -1] }[e.key]; if(!b || !p || !k) return; e.preventDefault(); var i = +b.getAttribute('data-i'), s = e.shiftKey ? 50 : 10; p[i] = [p[i][0] + k[0] * s, p[i][1] + k[1] * s]; pick = i; check(); place(); }
  // une position attrapée par l'overlay pendant le survol : elle devient un point du contour, sans rouvrir la fenêtre
  function caught(q){
    if(M !== 'trace' || !D || !(D.st === 1 || D.fly)) return; var t = T(), p = X.G.locate(q.v, q.t + X.G.skew()), say = X.say;
    if(p.space){ say(t.space, true); return; } if(!D.fly){ auto({ w:p.w, la:p.la, lo:p.lo, al:null }); return; } if(D.o && p.w !== D.o.w){ say(t.world, true); return; } if(D.pts.length >= 14){ say(t.maxp, true); return; }
    if(!D.o) D.o = { w:p.w, la:p.la, lo:p.lo, al:null }; var m1 = loc(D.o, p); if(Math.hypot(m1[0], m1[1]) > 9000){ say(t.far, true); return; }
    if(D.pts.some(function(a){ return Math.hypot(a[0] - m1[0], a[1] - m1[1]) < 20; })){ say(t.same, true); return; }
    D.log.push(m1); D.pts = tour(D.log); wave = { x:m1[0], y:m1[1], t:performance.now() / 1000 }; fit(); plan(); panel(); say(fill(D.pts.length < 3 ? t.add : t.add3, { n:D.pts.length }));
  }
  /* ---------- parcours ---------- */
  function take(p){ var t = T(); D = p ? { ph:(p.ph || []).map(function(u){ return { url:u, a:0, b:0 }; }), id:p.id, st:1, cut:true, poly:p.poly.map(function(q){ return q.slice(); }), c:mid(p.poly), a:0, n:p.n } : { ph:[], st:1, cut:false, a:0, c:mid(Z.poly), n:'' }; M = 'plot'; pick = -1; sel = 0;
    if(!p){ var b = box(Z.poly), best = null, s = Z.size; for(var y = b[1] + s / 2; y < b[3] && !best; y += 40) for(var x = b[0] + s / 2; x < b[2]; x += 40){ var q = square([x, y], s + 24, 0); if(within(q, Z.poly) && !Z.plots.some(function(o){ return hit(q, o.poly); })){ best = [x, y]; break; } } if(best) D.c = best; else X.toast(t.full); D.poly = square(D.c, s, 0); }
    head(); panel(); X.E().redo(600); }
  async function save(b){
    var t = T(), n = String(D.n || '').trim(), er = el.querySelector('.og-err'), z = M === 'trace', me0 = D; if(busy) return; if(n.length < 3){ er.textContent = t.need; er.hidden = false; return; } if(!z && D.ph.some(function(x){ return x.busy; })) return;
    busy = true; b = el.querySelector('[data-zn=save]'); var lab = b.textContent; b.disabled = true; b.textContent = t.busy; var r, c, old = !z && D.id && get(D.id), o;
    try{
      if(z){ // le centre d'une nouvelle zone se place au milieu du contour ; il ne bouge plus ensuite
        o = Z ? { n:n, poly:rd(D.pts), size:D.size } : (function(){ var k = mid(D.pts), R = X.G.get(D.o.w).r; return { n:n, size:D.size, w:D.o.w, al:D.o.al, la:D.o.la + k[1] / R / D2, lo:((D.o.lo + k[0] / R / D2 / Math.cos(D.o.la * D2) + 540) % 360) - 180, poly:rd(D.pts.map(function(q){ return [q[0] - k[0], q[1] - k[1]]; })) }; })(); r = await X.rpc('org_zone_save', { p_zone:o, p_id:Z ? Z.id : null }); }
      else { o = { n:n, poly:rd(D.poly), ph:[] }; for(var i = 0; i < D.ph.length; i++) o.ph.push(await X.send(D.ph[i])); r = await X.rpc('org_plot_save', { p_zone:Z.id, p_plot:o }); }
      if(r.error) throw r.error;
    }catch(e){ busy = false; console.warn('org zone', e); X.toast(X.errMsg(e), true); if(b.isConnected){ b.disabled = false; b.textContent = lab; } X.reload(); return; }
    busy = false; if(z){ if(Z){ Z.n = n; Z.poly = o.poly; Z.size = o.size; } else Z = Object.assign(o, { id:r.data, plots:[], uid:X.me(), by:X.name(), at:new Date().toISOString() }); }
    else { if(old){ X.wipe((old.ph || []).filter(function(u){ return o.ph.indexOf(u) === -1; })); Object.assign(old, o); } else { var u = Z.plots.map(col), k = 0; while(u.indexOf(k) !== -1 && k < 7) k++; Z.plots.push(Object.assign(o, { id:r.data, uid:X.me(), by:X.name(), c:k })); } }
    X.saved(Z); X.reload(); if(D !== me0 || !el || !el.isConnected) return; c = mid(z ? Z.poly : o.poly); D = null; M = 'view'; pick = -1; fit(z); plan(); head(); panel(); wave = { x:c[0], y:c[1], t:performance.now() / 1000 }; X.E().redo(900); X.toast(fill(z ? t.savedZ : t.savedP, { n:n }));
  }
  function rd(p){ return p.map(function(q){ return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; }); }
  function sheet(id){
    var p = get(id), t = T(), ph = p.ph || [], c = mid(p.poly); sel = id; layer(); function sec(k, h){ return '<section class="sp-dk-sec"><h4 class="sp-dk-k">' + esc(k) + '</h4>' + h + '</section>'; }
    var b = box(p.poly), W = b[2] - b[0], Hh = b[3] - b[1], s = Math.max(W, Hh) * 1.15, pts = p.poly.map(function(q){ return ((q[0] - (b[0] + b[2]) / 2) / s * 200 + 100).toFixed(1) + ',' + (100 - (q[1] - (b[1] + b[3]) / 2) / s * 200).toFixed(1); }).join(' ');
    w.CUSp.sheet('<div class="sp-dk-vis pm-vis' + (ph.length ? ' has-img' : '') + '">' + (ph.length ? '<div class="pm-car" tabindex="0">' + ph.map(function(u){ return '<img src="' + esc(u) + '" alt="' + esc(p.n) + '" draggable="false">'; }).join('') + '</div>' + (ph.length > 1 ? '<button type="button" class="pm-ar" data-zn="ph:-1" aria-label="‹">' + svg(IC.prev) + '</button><button type="button" class="pm-ar is-n" data-zn="ph:1" aria-label="›">' + svg(IC.next) + '</button>' : '') : '<svg class="zn-fig" viewBox="0 0 200 200" style="--c:' + COLS[col(p)] + '" aria-hidden="true"><polygon points="' + pts + '"/></svg>') + '<button type="button" class="ib sp-drx" aria-label="' + esc(t.close) + '" data-act="drClose">✕</button></div><div class="scroll sp-dk-body"><header class="sp-dk-head"><div class="sp-dk-tags"><span class="sp-dk-tag">' + esc(Z.n) + '</span></div><h2 class="cd">' + esc(p.n) + '</h2><p class="pm-by"><span>' + esc(me(p) ? t.me : fill(t.by, { n:p.by })) + '</span></p></header>' +
      sec(t.area, '<b class="cd zn-ar">' + am(area(p.poly)) + '</b>') + (me(p) || X.staff() ? '<div class="pm-own">' + (me(p) ? btn('redraw:' + p.id, esc(t.editP), 's sm') : '') + btn('free:' + p.id, esc(t.del), 's sm sp-del') + '</div>' : '') + '</div><div class="sp-drfoot sp-dk-foot pm-foot">' + goBtn(p.id, 'p') + '</div>',
      { cls:'pm pm-dk', label:p.n, click:click, close:function(){ sel = 0; if(lay) place(); } });
  }
  async function click(e){
    if(e.target.closest('[data-pm=getov]')){ w.CUSp.sheet(null); w.CU.go('overlay'); return; } var b = e.target.closest('[data-zn]'); if(!b || busy) return; var q = b.getAttribute('data-zn').split(':'), a = q[0], t = T();
    if(a === 'open') sheet(q[1]); else if(a === 'take') take(); else if(a === 'cmd') X.copy('/showlocation', t.cmd); else if(a === 'go') X.guide(spot(q[1] === Z.id ? null : get(q[1])), b); else if(a === 'unguide'){ X.unguide(); w.CUSp.sheet(null); panel(); }
    else if(a === 'game'){ var g = X.catcher(); if(g) g.game(); } else if(a === 'undo'){ D.log.pop(); D.pts = D.log.length ? tour(D.log) : []; fit(); plan(); panel(); X.E().redo(400); }
    else if(a === 'from'){ var pc = X.places().filter(function(x){ return x.id === q[1]; })[0]; if(pc) auto({ w:pc.w, la:pc.la, lo:pc.lo, al:pc.al }, pc.n); } else if(a === 'form'){ D.form = q[1]; shape(); plan(); panel(); X.E().redo(400); }
    else if(a === 'fine'){ D.rad = 0; pick = -1; panel(); } else if(a === 'auto'){ var bz = box(D.pts); D.c = [(bz[0] + bz[2]) / 2, (bz[1] + bz[3]) / 2]; D.rad = Math.max(100, Math.min(2000, Math.round(Math.max(bz[2] - bz[0], bz[3] - bz[1]) / 100) * 50)); D.form = D.form || 'c'; shape(); fit(); plan(); panel(); X.E().redo(400); }
    else if(a === 'flyb'){ D.fly = true; D.rad = 0; D.pts = []; D.log = []; fit(); plan(); panel(); }
    else if(a === 'ph'){ var cr = b.parentNode.querySelector('.pm-car'), cn = cr.children.length; cr.scrollTo({ left:(Math.round(cr.scrollLeft / cr.clientWidth) + +q[1] + cn) % cn * cr.clientWidth, behavior:RM ? 'auto' : 'smooth' }); } else if(a === 'rmph'){ var gp = D.ph.splice(+q[1], 1)[0]; if(gp.sent) X.wipe([gp.sent]); pics(); }
    else if(a === 'delz'){ if(!await X.ask(pl(fill(t.delZQ, { n:Z.n, k:Z.plots.length }), Z.plots.length), { danger:true })) return; var rz = await X.rpc('org_zone_del', { p_id:Z.id }); if(rz.error){ X.toast(X.errMsg(rz.error), true); return; } X.toast(fill(t.goneZ, { n:Z.n })); X.gone(Z); leave(); X.back(); X.reload(); }
    else if(a === 'edit'){ D = { st:2, log:[], pts:Z.poly.map(function(x){ return x.slice(); }), n:Z.n, size:Z.size }; M = 'trace'; pick = -1; head(); fit(); panel(); X.E().redo(500); }
    else if(a === 'next' && D.fly){ D.fly = false; pick = -1; fit(); panel(); } else if(a === 'next'){ D.st = M === 'trace' ? D.st + 1 : 2; pick = -1; fit(); panel(); } else if(a === 'prev'){ if(M === 'trace' && D.fly){ D.fly = false; if(D.c){ D.rad = 500; shape(); } } else D.st--; pick = -1; if(M === 'trace' && D.st === 1){ D.pts = []; D.log = []; D.o = null; D.rad = 0; } fit(); plan(); panel(); }
    else if(a === 'rm'){ var p = polyNow(); if(p && pick >= 0 && p.length > 3){ p.splice(pick, 1); pick = -1; panel(); } } else if(a === 'cut'){ D.cut = true; panel(); } else if(a === 'uncut'){ D.cut = false; D.c = mid(D.poly); D.a = 0; D.poly = square(D.c, Z.size, 0); pick = -1; panel(); }
    else if(a === 'size'){ D.size = +q[1]; panel(); } else if(a === 'save') save(); else if(a === 'redraw'){ w.CUSp.sheet(null); take(get(q[1])); }
    else if(a === 'free'){ var o = get(q[1]); if(!await X.ask(fill(t.delQ, { n:o.n }), { danger:true })) return; var rf = await X.rpc('org_plot_del', { p_id:o.id }); if(rf.error){ X.toast(X.errMsg(rf.error), true); return; } if(me(o)) X.wipe(o.ph || []); w.CUSp.sheet(null); Z.plots.splice(Z.plots.indexOf(o), 1); X.saved(Z); plan(); head(); panel(); X.E().redo(500); X.toast(t.freed); }
    else if(a === 'quit' || a === 'back'){ if(D && D.ph) X.wipe(D.ph.filter(function(x){ return x.sent; }).map(function(x){ return x.sent; })); if(M === 'view' || !Z){ leave(); X.back(); } else { D = null; M = 'view'; plan(); head(); fit(); panel(); X.E().redo(500); } }
  }
  function over(e){ var b = e.target.closest && e.target.closest('[data-zh]'); hov = b ? b.getAttribute('data-zh') : 0; }
  function leave(){ X.unlisten(); lay = null; D = null; }
  return { open:function(z){ Z = z; M = 'view'; D = null; sel = 0; screen(); }, create:function(){ Z = null; M = 'trace'; D = { st:1, pts:[], log:[], o:null, n:'', size:300 }; screen(); }, refresh:function(z){ if(M !== 'view' || drag || busy) return; if(!z){ leave(); X.back(); return; } if(JSON.stringify(z) === JSON.stringify(Z)) return; Z = z; fit(); plan(); head(); panel(); X.E().redo(500); }, id:function(){ return Z && Z.id; }, repaint:function(){ head(); panel(); }, click:click, over:over, key:key, leave:leave };
};
})();
