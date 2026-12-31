/* =====================================================================
   COURIERS UNITED · Le plan d'un lieu de la Map d'une organisation, et les parcelles des membres
   Un lieu = un dessin (ce fichier) + ses caractéristiques (cu-map.js). Même scène de points que la Map (cu-map.js la prête).
   1) Dessiner : l'étape « Plan » du parcours « Noter un lieu ». Une image vue du dessus (cu-trace.js y trouve la terre et les lacs), ou un simple carré.
      La position vient de /showlocation, tapé par le joueur, ou d'un lieu déjà noté : jamais de la télémétrie (conditions de CIG, § 5).
   2) Voir : le plan, où chaque membre prend une parcelle, un carré qu'il découpe s'il veut.
   Contours en mètres autour du centre (x est, y nord). Tout est revérifié par la base (sql/2026-12-29-lieux-fusion.sql).
   CUZone(ctx) → { draft(zone|null), draw(brouillon, hôte), hide(), data(brouillon), where(brouillon), drop(brouillon) }  · dessiner
                 { open(zone), refresh(zone), repaint(), leave(), id() } · voir     { click, over, key, pos } · branchés par cu-map.js
     étapes du dessin (D.m) : img → see → at → cal, ou img → at → sq (sans image) ; fix : contour déjà enregistré
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, RM = matchMedia('(prefers-reduced-motion:reduce)').matches;
var TX = {
  fr:{ noImg:'Je n\'ai pas de vue du dessus', i3:'Où <span>es-tu</span> ?', i3o:'Retourne en jeu et tape cette commande dans le chat, sur place. L\'overlay attrape ta position tout seul et revient ici.', i3p:'En jeu, sur place, tape cette commande dans le chat, puis colle ici tout de suite : la planète tourne.', i3two:'Va à un autre endroit que tu vois sur l\'image, et tape la commande.', i3l:'Ou un lieu déjà noté, que tu vois sur l\'image', i3x:'Choisis un lieu déjà noté, que tu vois sur l\'image.', wait:'J\'attends ta position…', pPh:'x:… y:… z:… ou -13.895°, 69.126°', near2:'/showlocation collé ici : à 2 km près. Coordonnées de la starmap : quelques mètres.', w2s:'Un carré, à la bonne largeur. Glisse-le pour le déplacer.', rad:'Largeur', hand:'Corriger à la main', handX:'Revenir au dessin automatique', sqr:'Pas de côte ? Prends un carré', rm:'Retirer ce point', opt:'Dessiner depuis une image', info:'Infos du lieu', zin:'Zoomer', zout:'Dézoomer', zfit:'Voir toute la zone', i1:'Montre-nous <span>l\'endroit</span>', i1s:'Prends-le en photo d\'en haut, à la verticale. Le site dessine le contour et les lacs tout seul.', drop:'Dépose ton screenshot', dropS:'ou clique, ou colle-le avec Ctrl+V', rd:'Lecture de l\'image…',
    i2:'C\'est <span>bien ça</span> ?', i2s:'Un morceau est mal vu ? Clique dessus : la terre devient de l\'eau, et l\'inverse.', i2n:'Je ne vois pas de côte. Clique sur la terre, ou prends un carré.', lk:'{n} lac(s)', undoF:'Annuler le dernier clic', other:'Changer d\'image',
    me1:'Ta position',
    i4:'Clique sur <span>{n}</span>', i4s:'Montre où il est sur l\'image.', i4o:'Choisir un autre lieu', i5:'Règle <span>la taille</span>', i5s:'À l\'œil, ça se corrige plus tard.', wid:'Largeur du lieu', nor:'Haut de l\'image', norS:'Le cap de ton vaisseau au moment du screenshot. 0° = nord.', two:'Calcul exact avec un 2e lieu', i6:'Tout est <span>calé</span>', i6s:'Taille et nord calculés avec tes 2 lieux. Reclique l\'image pour corriger.', near:'Trop près du premier. Choisis un endroit plus loin.', huge:'Ça donne une zone de {n} km. Vérifie tes 2 lieux.', adj:'Régler la taille et le nord', newI:'Redessiner depuis une image', inLake:'Une partie est dans un lac', lakesK:'dont {n} lac(s)',
    w2:'Règle <span>la taille</span>', back:'Retour au globe', sub:'{a} · {n} parcelle(s)', take:'Prendre ma parcelle', mine:'Voir ma parcelle', none:'Personne ici pour l\'instant. Prends la première parcelle.', by:'Parcelle de {n}', me:'Toi',
    game:'Retourner en jeu', world:'Ce point est sur un autre astre.', space:'Trop haut : rapproche-toi du sol.', busy:'Envoi…', plotOut:'La parcelle de {n} sort de la zone', ph:'Ajouter une photo', rmPh:'Retirer la photo', stopG:'Arrêter le guidage', next:'Continuer', quit:'Quitter', prev:'Retour',
    t2r:'Il vient du relief. Glisse un point si tu veux le changer.', relB:'Suivre la côte', t2:'Ajuste <span>le contour</span>', t2s:'Glisse les points. Le + en ajoute un, la croix retire celui qui est choisi.', cross:'Le contour se croise : écarte les points.',
    save:'Enregistrer', need:'Donne-lui un nom d\'au moins 3 lettres',
    p1:'Pose <span>ta parcelle</span>', p1s:'Glisse le carré où tu veux t\'installer. Zoome avec la molette ou les boutons, glisse la carte pour te déplacer.', turn:'Tourner', cut:'Découper point par point', uncut:'Revenir au carré', p2:'Découpe <span>ta parcelle</span>', p2s:'Glisse les coins, ajoute des points avec le +.', p3:'Un <span>nom</span> ?', nameP:'Nom de ta parcelle', phP:'Base de Mayco',
    ok:'La place est libre', out:'Elle dépasse de la zone', over:'Elle touche celle de {n}', big:'Trop grande : {a} au maximum', full:'Plus de place pour un carré entier. Pose-le puis découpe-le.', savedP:'{n} est à toi', del:'Libérer', delQ:'Libérer {n} ?', freed:'Parcelle libérée', go:'M\'y guider', area:'Surface', pos:'Position', close:'Fermer', cmd:'Commande copiée', editP:'Redessiner', scale:'{n} m', globe:'Plan de {n}', pt:'Point {n}', addPt:'Ajouter un point' },
  en:{ noImg:'I don\'t have a view from above', i3:'Where <span>are you</span>?', i3o:'Go back to the game and type this command in the chat, on site. The overlay catches your position by itself and comes back here.', i3p:'In game, on site, type this command in the chat, then paste here right away: the planet spins.', i3two:'Go to another spot you can see on the image, and type the command.', i3l:'Or a saved place you can see on the image', i3x:'Pick a saved place you can see on the image.', wait:'Waiting for your position…', pPh:'x:… y:… z:… or -13.895°, 69.126°', near2:'/showlocation pasted here: within 2 km. Starmap coordinates: a few metres.', w2s:'A square, at the right width. Drag it to move it.', rad:'Width', hand:'Correct by hand', handX:'Back to the automatic outline', sqr:'No coast? Use a square', rm:'Remove this point', opt:'Draw from an image', info:'Place info', zin:'Zoom in', zout:'Zoom out', zfit:'See the whole zone', i1:'Show us <span>the spot</span>', i1s:'Take a picture of it from above, straight down. The site draws the outline and the lakes by itself.', drop:'Drop your screenshot', dropS:'or click, or paste it with Ctrl+V', rd:'Reading the image…',
    i2:'Is this <span>right</span>?', i2s:'Something wrong? Click it: land becomes water, and the other way round.', i2n:'I can\'t see a coast. Click on the land, or use a square.', lk:'{n} lake(s)', undoF:'Undo the last click', other:'Change the image',
    me1:'Your position',
    i4:'Click on <span>{n}</span>', i4s:'Show where it is on the image.', i4o:'Pick another place', i5:'Set <span>its size</span>', i5s:'By eye is fine, you can fix it later.', wid:'Width of the place', nor:'Top of the image', norS:'Your ship\'s heading when you took the screenshot. 0° = north.', two:'Exact, from a 2nd place', i6:'All <span>lined up</span>', i6s:'Size and north worked out from your 2 places. Click the image again to correct.', near:'Too close to the first one. Pick a spot further away.', huge:'That makes a zone of {n} km. Check your 2 places.', adj:'Set size and north', newI:'Redraw from an image', inLake:'Part of it is in a lake', lakesK:'including {n} lake(s)',
    w2:'Set <span>its size</span>', back:'Back to the globe', sub:'{a} · {n} plot(s)', take:'Claim my plot', mine:'See my plot', none:'Nobody here yet. Claim the first plot.', by:'{n}\'s plot', me:'You',
    game:'Back to the game', world:'This point is on another world.', space:'Too high: get closer to the ground.', busy:'Sending…', plotOut:'{n}\'s plot is outside the zone', ph:'Add a photo', rmPh:'Remove the photo', stopG:'Stop guidance', next:'Continue', quit:'Quit', prev:'Back',
    t2r:'It comes from the relief. Drag a point if you want to change it.', relB:'Follow the coast', t2:'Adjust <span>the outline</span>', t2s:'Drag the points. The + adds one, the cross removes the selected one.', cross:'The outline crosses itself: spread the points.',
    save:'Save', need:'Give it a name of 3 letters or more',
    p1:'Place <span>your plot</span>', p1s:'Drag the square where you want to settle. Zoom with the wheel or the buttons, drag the map to move around.', turn:'Rotate', cut:'Shape it point by point', uncut:'Back to the square', p2:'Shape <span>your plot</span>', p2s:'Drag the corners, add points with the +.', p3:'A <span>name</span>?', nameP:'Name of your plot', phP:'Mayco\'s base',
    ok:'This spot is free', out:'It goes outside the zone', over:'It touches {n}\'s plot', big:'Too big: {a} at most', full:'No room left for a full square. Place it, then shape it.', savedP:'{n} is yours', del:'Release', delQ:'Release {n}?', freed:'Plot released', go:'Guide me there', area:'Area', pos:'Position', close:'Close', cmd:'Command copied', editP:'Redraw', scale:'{n} m', globe:'Plan of {n}', pt:'Point {n}', addPt:'Add a point' }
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
  function spot(p){ var c = geo(mid(p.poly)); return { id:p.id, n:p.n, w:Z.w, la:c.la, lo:c.lo, al:Z.al, k:'zone', a:{}, ph:p.ph || [], zone:{ la:Z.la, lo:Z.lo, poly:p.poly } }; }
  /* ---------- l'image vue du dessus ----------
     u, v : fractions de la largeur de l'image · C : { x, y : son centre en mètres, w : sa largeur en mètres, r : cap de son bord haut, u, v : le repère } */
  var LK = 4 + COLS.length;
  function toM(C, h, u, v){ var a = C.r * D2, x = (u - .5) * C.w, y = (h / 2 - v) * C.w; return [C.x + x * Math.cos(a) + y * Math.sin(a), C.y - x * Math.sin(a) + y * Math.cos(a)]; }
  function toU(C, h, q){ var a = C.r * D2, x = q[0] - C.x, y = q[1] - C.y; return [.5 + (x * Math.cos(a) - y * Math.sin(a)) / C.w, h / 2 - (x * Math.sin(a) + y * Math.cos(a)) / C.w]; }
  function im(){ if(M === 'trace' && D.im) return D.im; var R = M === 'trace' ? (D.m === 'fix' || D.m === 'sq') && D._rel : Z && Z._rel; if(R) return R; return (M !== 'trace' || D.keep) && Z && Z.img && Z.cal ? { url:Z.img, cal:Z.cal, h:Z._h || 0 } : null; }
  function whole(){ return M === 'trace' && !!D.im && (D.m === 'see' || D.m === 'at' || D.m === 'cal'); }   // l'image entière, avant d'être découpée
  function lakes(){ return M === 'trace' ? D.im || D.rel ? D.lk || [] : Z && D.keep ? Z.lakes || [] : [] : Z && Z.lakes || []; }
  function wet(q){ return lakes().some(function(l){ return inside(q, l); }); }
  function mapped(){ var I = D.im, f = function(p){ return p.map(function(a){ return toM(I.cal, I.h, a[0], a[1]); }); }; D.pts = I.uv ? f(I.uv.land) : []; D.lk = I.uv ? I.uv.lakes.map(f) : []; }
  // largeur et cap : à l'œil avec un seul repère, calculés avec deux
  function solve(){ var I = D.im, c = I.cal, a = D.an[0], b = D.an[1]; if(a && b){ var mx = b.m[0] - a.m[0], my = b.m[1] - a.m[1], ux = b.u - a.u, uy = a.v - b.v; c.w = Math.hypot(mx, my) / Math.hypot(ux, uy); c.r = ((Math.atan2(mx, my) - Math.atan2(ux, uy)) / D2 + 720) % 360; } if(a){ c.x = c.y = 0; var p = toM(c, I.h, a.u, a.v); c.x = a.m[0] - p[0]; c.y = a.m[1] - p[1]; c.u = a.u; c.v = a.v; } mapped(); }
  function span(){ var x0 = 9, x1 = -9; D.im.uv.land.forEach(function(q){ x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); }); return x1 - x0; }
  async function got(files){
    if(!D || M !== 'trace' || D.m !== 'img' || D.busy) return; var me0 = D, L = []; D.busy = true; panel();
    await X.take(files, L, 1, function(){}); if(D !== me0) return; D.busy = false; var x = L[0], i = new Image(); if(!x){ panel(); return; }
    i.src = x.url; try{ await i.decode(); }catch(e){ X.toast(X.errMsg({ message:'map_photo' }), true); panel(); return; } if(D !== me0) return;
    if(D.im && D.im.x && D.im.x.sent) X.wipe([D.im.x.sent]); D.im = { url:x.url, x:x, h:i.naturalHeight / i.naturalWidth, T:w.CUTrace.read(i), fix:[], cal:{ x:0, y:0, w:2000, r:0, u:.5, v:.3 } }; D.an = []; D.q = null; D.ed = false; if(!Z) D.o = null; D.m = 'see'; V.u = false; read();
  }
  function read(){ var I = D.im; I.uv = w.CUTrace.cut(I.T, I.fix); mapped(); plan(); fit(false, true); panel(); X.E().redo(700); if(!V.u) show(); }
  // le contour corrigé à la main reste exprimé dans l'image : il suivra sa taille et son cap
  function back(){ var I = D.im; if(M === 'trace' && I && I.uv) I.uv.land = D.pts.map(function(q){ return toU(I.cal, I.h, q); }); }
  function carre(){ var I = D.im, r = Math.min(1, I.h) * .35; I.hand = true; I.uv = { land:[[.5 - r, I.h / 2 + r], [.5 + r, I.h / 2 + r], [.5 + r, I.h / 2 - r], [.5 - r, I.h / 2 - r]], lakes:[] }; D.ed = true; pick = -1; mapped(); plan(); fit(); panel(); X.E().redo(500); }
  // un endroit à montrer sur l'image : le premier fixe l'origine d'un nouveau lieu
  function aim(p, at){ if(!D.o) D.o = { w:p.w, la:p.la, lo:p.lo, al:p.al == null ? null : Math.round(p.al) }; else if(p.w !== D.o.w){ X.say(T().world, true); return; } D.q = { n:p.n, id:p.id, at:at || null, m:loc(D.o, p) }; panel(); show(); }
  // position donnée par le joueur : attrapée par l'overlay, ou collée sur le site (à 2 km près)
  function pos(v, at, approx){
    if(M !== 'trace' || !lay || D.m !== 'at' || D.q) return; var p = X.G.locate(v, at), t = T(); if(p.space){ X.say(t.space, true); return; } p.al = Math.round(p.al); var a = { w:p.w, la:p.la, lo:p.lo, al:p.al, approx:approx ? 1 : 0 }; D.two = false;
    if(D.im){ aim({ w:p.w, la:p.la, lo:p.lo, al:p.al, n:t.me1 }, a); return; }
    if(D.o && Z && p.w !== D.o.w){ X.say(t.world, true); return; } D.at = a; if(!D.o) D.o = { w:p.w, la:p.la, lo:p.lo, al:p.al }; D.c = loc(D.o, p); if(!D.rad) D.rad = 250; D.m = 'sq'; wave = { x:D.c[0], y:D.c[1], t:performance.now() / 1000 }; shape(); fit(); plan(); panel(); if(X.cv.offsetWidth) X.E().redo(700);
  }
  function caught(q){ pos(q.v, q.t + X.G.skew(), false); }
  // écran étroit : le panneau est sous l'image, on remonte à l'image quand il faut cliquer dessus
  function show(){ var s = el.querySelector('.pm-st').getBoundingClientRect(), p = el.querySelector('.pm-pa').getBoundingClientRect(); if(p.top > s.top + 40) el.querySelector('.pm-st').scrollIntoView({ block:'center', behavior:RM ? 'auto' : 'smooth' }); }
  function pin(u, v){ var I = D.im, q = D.q || D.an[D.an.length - 1], t = T(), a0 = D.an[0]; if(!q || u < 0 || u > 1 || v < 0 || v > I.h) return; if(D.q && a0 && (Math.hypot(q.m[0] - a0.m[0], q.m[1] - a0.m[1]) < 40 || Math.hypot(u - a0.u, v - a0.v) < .02)){ X.toast(t.near, true); return; }
    var old = JSON.stringify(I.cal), n = { n:q.n, id:q.id, at:q.at, m:q.m, u:u, v:v }, an = D.an.slice(); if(D.q) an.push(n); else an[an.length - 1] = n; var keep = D.an; D.an = an; solve(); var bx = box(D.pts), g = Math.max(bx[2] - bx[0], bx[3] - bx[1]); if(an.length > 1 && (g > 10500 || g < 60)){ D.an = keep; I.cal = JSON.parse(old); mapped(); X.toast(fill(t.huge, { n:(g / 1000).toLocaleString(X.L() === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits:2 }) }), true); return; }
    D.q = null; D.two = false; D.m = 'cal'; var c = toM(I.cal, I.h, u, v); wave = { x:c[0], y:c[1], t:performance.now() / 1000 }; plan(); fit(an.length === 1); panel(); if(an.length > 1) X.E().redo(700); }
  function adjust(){ var c = Object.assign({}, Z.cal), h = Z._h, f = function(p){ return p.map(function(q){ return toU(c, h, q); }); }; D.im = { url:Z.img, cal:c, h:h, uv:{ land:f(Z.poly), lakes:(Z.lakes || []).map(f) }, kept:true }; D.an = [{ n:'', m:toM(c, h, c.u, c.v), u:c.u, v:c.v }]; D.q = null; D.m = 'cal'; mapped(); }
  // deux couches : la photo entière en retrait pour se repérer, et la zone découpée par-dessus
  function pic(){
    var I = im(), b = el && el.querySelector('.zn-im:not(.is-bg)'), bg = el && el.querySelector('.zn-im.is-bg'), st = el && el.querySelector('.is-zone'); if(!b) return; st.classList.toggle('has-im', !!I); if(!I){ b.hidden = bg.hidden = true; return; } b.hidden = false; if(bg.getAttribute('src') !== I.url) bg.src = I.url; if(b.getAttribute('src') !== I.url){ b.onload = function(){ if(!I.h){ I.h = b.naturalHeight / b.naturalWidth; if(Z && Z.img === I.url) Z._h = I.h; } if(el) pic(); }; b.src = I.url; }
    var full = whole(), h = I.h; b.classList.toggle('is-full', full); bg.hidden = full; if(!h) return; var p = M === 'trace' ? D.pts : Z.poly; b.style.clipPath = full || p.length < 3 ? '' : 'polygon(' + p.map(function(q){ var u = toU(I.cal, h, q); return (u[0] * 100).toFixed(2) + '% ' + (u[1] / h * 100).toFixed(2) + '%'; }).join(',') + ')';
  }
  /* ---------- le plan, en points ---------- */
  var NA = 5200, NZ = 1500, NP = 3300, ND = 900, lat = [], zs = [], ps = [], ds = null, H0 = Array.from({ length:NP }, function(_, i){ var x = Math.sin(i * 91.7) * 43758.5453; return x - Math.floor(x); });
  var IMG = false; function plan(){   // recalculé seulement quand quelque chose change
    var poly = M === 'trace' ? D.pts : Z.poly, b = box(M === 'trace' && poly.length < 2 ? [[-1150, -760], [1150, 760]] : poly), m = 160, W = b[2] - b[0] + 2 * m, H = b[3] - b[1] + 2 * m, st = Math.sqrt(W * H / NA) * 1.01; lat = [];
    var x0 = Math.floor((b[0] - m) / st) * st, y0 = Math.floor((b[1] - m) / st) * st; for(var y = y0; y < b[3] + m; y += st) for(var x = x0; x < b[2] + m; x += st) if(lat.length < NA) lat.push([x, y, poly.length > 2 && inside([x, y], poly) && !wet([x, y]) ? 1 : 0]);
    var lks = lakes(), nl = lks.length ? Math.min(90, Math.floor(620 / lks.length)) : 0; zs = poly.length > 1 ? samp(poly, NZ - nl * lks.length, poly.length < 3) : []; lks.forEach(function(l){ samp(l, nl).forEach(function(q){ q.push(LK); zs.push(q); }); }); IMG = !!im(); pic(); var vis = M === 'trace' ? [] : Z.plots.filter(function(p){ return !(D && D.id === p.id); }), n = vis.length ? Math.min(520, Math.floor(NP / vis.length)) : 0; ps = [];
    vis.forEach(function(p){ var o = samp(p.poly, Math.floor(n * .55)), c = 4 + col(p), bb = box(p.poly), k = 0, i = 0; o.forEach(function(q){ ps.push([q[0], q[1], c, 1, p.id]); }); while(k < n * .45 && i < 4000){ i++; var q = [bb[0] + H0[(i * 2 + ps.length) % NP] * (bb[2] - bb[0]), bb[1] + H0[(i * 7 + 3) % NP] * (bb[3] - bb[1])]; if(inside(q, p.poly)){ ps.push([q[0], q[1], c, .5, p.id]); k++; } } });
    ds = D && M === 'plot' ? samp(D.poly, 620).map(function(q){ return [q[0], q[1], 1]; }) : null; if(ds){ var bx = box(D.poly), g = 0; for(var u = 0; u < 3000 && g < ND - 620; u++){ var r = [bx[0] + H0[(u * 3) % NP] * (bx[2] - bx[0]), bx[1] + H0[(u * 11 + 5) % NP] * (bx[3] - bx[1])]; if(inside(r, D.poly)){ ds.push([r[0], r[1], .4]); g++; } } }
  }
  function fit(now, keep){ if(keep && V.u) return; V.u = false; var full = whole() && im(), co = full && [[0, 0], [1, 0], [1, full.h], [0, full.h]].map(function(q){ return toM(full.cal, full.h, q[0], q[1]); }), cw = X.cv.offsetWidth || 900, ch = X.cv.offsetHeight || 600, b = box(co || (M === 'trace' && D.pts.length < 2 ? [[-860, -640], [860, 640]] : M === 'trace' ? D.pts : Z.poly)), k = Math.min(cw * (co ? .94 : .8) / Math.max(200, b[2] - b[0]), (ch - 120) / Math.max(200, b[3] - b[1])); V.tx = (b[0] + b[2]) / 2; V.ty = (b[1] + b[3]) / 2; V.tk = V.fk = k; zoomed(); if(now){ V.cx = V.tx; V.cy = V.ty; V.k = V.tk; } }
  // zoom : molette, deux doigts ou boutons ; (sx, sy) = pixels depuis le centre, le point visé ne bouge pas
  function lim(){ var I = im(), b = box(M === 'trace' ? D.pts.length > 1 ? D.pts : [[-860, -640], [860, 640]] : Z.poly), lo = V.fk; if(I && I.h){ var c = box([[0, 0], [1, 0], [1, I.h], [0, I.h]].map(function(q){ return toM(I.cal, I.h, q[0], q[1]); })); b = [Math.min(b[0], c[0]), Math.min(b[1], c[1]), Math.max(b[2], c[2]), Math.max(b[3], c[3])]; lo = Math.min(lo, (X.cv.offsetWidth || 900) * .96 / (b[2] - b[0]), (X.cv.offsetHeight || 600) * .96 / (b[3] - b[1])); } return { b:b, lo:lo, hi:Math.max(3, V.fk * 2) }; }
  function zoom(f, sx, sy, now){ var l = lim(), k = Math.max(l.lo, Math.min(l.hi, V.tk * f)); if(Math.abs(k / V.tk - 1) < .001) return false; V.tx += sx / V.tk - sx / k; V.ty += sy / V.tk - sy / k; V.tk = k; V.u = true; hold(l); if(now){ V.cx = V.tx; V.cy = V.ty; V.k = V.tk; } zoomed(); return true; }
  function hold(l){ V.tx = Math.max(l.b[0], Math.min(l.b[2], V.tx)); V.ty = Math.max(l.b[1], Math.min(l.b[3], V.ty)); }
  function near(c, s){ var l = lim(), k = Math.min(l.hi, Math.min(X.cv.offsetWidth || 900, X.cv.offsetHeight || 600) / s); if(k <= V.fk) return; V.tx = c[0]; V.ty = c[1]; V.tk = k; V.u = true; zoomed(); }
  function off(x, y){ var v = X.E().view, r = X.cv.getBoundingClientRect(); return [x - r.left - v.x, -(y - r.top - v.y)]; }
  function idle(){ return M === 'trace' && (D.m === 'img' || D.m === 'at' && !D.im); }   // rien à voir encore sur le plan
  function wheel(e){ if(!X.cv || idle()) return; var o = off(e.clientX, e.clientY), dy = e.deltaY * (e.deltaMode === 1 ? 30 : 1); if(zoom(Math.exp(-Math.max(-160, Math.min(160, dy)) * .0022), o[0], o[1])) e.preventDefault(); }   // au plus large, la molette refait défiler la page
  function zoomed(){ if(!el) return; var b = el.querySelector('.zn-zm'), z = el.querySelector('.is-zone'); if(!b) return; z.classList.toggle('is-zoom', !!V.u); b.querySelector('[data-zn=zfit]').disabled = !V.u; }
  var A = { mas:1, flat:1, still:1, pit:0, pal:COLS.concat('#62cfff'),
    tick:function(t, dt){ if(!lay) return; var sz = X.cv.offsetWidth + 'x' + X.cv.offsetHeight; if(sz !== V.sz){ V.sz = sz; fit(true, true); }   // fenêtre redimensionnée, ou overlay rouvert après un survol
      var e = RM ? 1 : 1 - Math.exp(-dt * 6); if(!drag){ V.cx += (V.tx - V.cx) * e; V.cy += (V.ty - V.cy) * e; V.k += (V.tk - V.k) * e; } this.u = V.k / this.vs; place(); },
    dyn:function(i, o, t){
      if(!lay){ o[3] = 0; return; } var u = this.u; o[2] = 0; o[4] = 0; o[3] = 0; function at(x, y){ o[0] = (x - V.cx) * u; o[1] = -(y - V.cy) * u; }
      if(i < NA){ var q = lat[i]; if(!q) return; at(q[0], q[1]); var gl = q[2] ? .62 + .2 * Math.sin(q[0] * .009 + t * .7) * Math.cos(q[1] * .011 - t * .5) : IMG ? 0 : .1, wv = 0; if(IMG){ gl *= .22; if(!q[2]) return; } if(wave){ var r = Math.hypot(q[0] - wave.x, q[1] - wave.y), f = r - (t - wave.t) * 900; wv = f > 0 ? 0 : Math.exp(-f * f / 9000) * Math.exp(-(t - wave.t) * 1.2); } o[3] = Math.min(1, gl + wv); o[4] = wv > .3 ? 1 : 0; o[5] = ((q[2] ? 1.9 : 1.5) + wv * 2) / this.vs; return; }
      i -= NA; if(i < NZ){ var z = zs[i]; if(!z) return; at(z[0], z[1]); var dash = (i + Math.floor(t * 40)) % 60; o[4] = z[2] || 0; o[3] = dash < 44 ? 1 : .35; o[5] = 2.3 * Math.min(2, Math.pow(Math.max(1, V.k / V.fk), .32)) / this.vs; return; }
      i -= NZ; if(i < NP){ var p = ps[i]; if(!p) return; at(p[0], p[1]); var on = p[4] === sel || p[4] === hov; o[4] = p[2]; o[3] = p[3] === 1 ? 1 : on ? .85 : .4; o[5] = (p[3] === 1 ? (on ? 3 : 2.2) : 1.7) / this.vs; return; }
      i -= NP; if(i < ND){ var e = D && ds && ds[i]; if(!e) return; at(e[0], e[1]); o[4] = D.bad ? 2 : 1; o[3] = e[2]; o[5] = (e[2] === 1 ? 2.8 : 1.8) / this.vs; return; }
    } };
  /* ---------- étiquettes et poignées, posées sur le plan ---------- */
  function px(q){ var v = X.E().view; return [v.x + (q[0] - V.cx) * V.k, v.y - (q[1] - V.cy) * V.k]; } function m(x, y){ var v = X.E().view, r = X.cv.getBoundingClientRect(); return [(x - r.left - v.x) / V.k + V.cx, -(y - r.top - v.y) / V.k + V.cy]; }
  function polyNow(){ return M === 'trace' && (D.m === 'fix' || D.m === 'see' && D.ed) ? D.pts : M === 'plot' && D.cut && D.st === 1 ? D.poly : null; }
  function layer(){
    if(!lay) return; var t = T(), h = '', p = polyNow();
    if(M !== 'trace') h += Z.plots.map(function(q){ return D && D.id === q.id ? '' : '<button type="button" class="zn-tag" data-zn="open:' + q.id + '" data-zh="' + q.id + '" style="--c:' + COLS[col(q)] + '"><i></i><b>' + esc(q.n) + '</b></button>'; }).join('');
    if(M === 'trace' && D.m === 'img') h = '<label class="og-drop pm-drop zn-drop' + (D.busy ? ' is-busy' : '') + '">' + svg(IC.pic) + '<b class="cd">' + esc(D.busy ? t.rd : t.drop) + '</b>' + (D.busy ? '' : '<small>' + esc(t.dropS) + '</small>') + '<input type="file" accept="image/*"' + (D.busy ? ' disabled' : '') + '></label>';
    if(M === 'trace' && D.im && (D.m === 'cal' || D.m === 'at')) h += D.an.map(function(q, i){ return q.n ? '<span class="zn-pin" data-pn="' + i + '"><b>' + esc(q.n) + '</b></span>' : ''; }).join('');
    if(p) h += p.map(function(q, i){ return '<button type="button" class="zn-h' + (i === pick ? ' on' : '') + '" data-i="' + i + '" aria-label="' + esc(fill(t.pt, { n:i + 1 })) + '"></button>' + (p.length < 25 ? '<button type="button" class="zn-h is-m" data-m="' + i + '" aria-label="' + esc(t.addPt) + '">' + svg(IC.plus) + '</button>' : ''); }).join('');
    if(M === 'plot' && D.st === 1 && !D.cut) h += '<button type="button" class="zn-h is-r" data-r="1" aria-label="' + esc(t.turn) + '">' + svg('M20 12a8 8 0 1 1-2.500-5.800M20 3v5h-5') + '</button>';
    lay.innerHTML = h; lay.classList.toggle('is-many', !!p && p.length > 24); place(); var df = lay.querySelector('.zn-drop input'); if(df) df.addEventListener('change', function(){ got(df.files); });
  }
  function place(){
    if(!lay) return; var p = polyNow();
    [].forEach.call(lay.children, function(b){ var q; if(b.tagName === 'LABEL') return; if(b.hasAttribute('data-zh')){ q = get(b.getAttribute('data-zh')); if(!q) return; q = px(mid(q.poly)); b.classList.toggle('on', b.getAttribute('data-zh') === sel || b.getAttribute('data-zh') === hov); }
      else if(b.hasAttribute('data-pn')){ q = D && D.an && D.an[+b.getAttribute('data-pn')]; q = q && px(toM(D.im.cal, D.im.h, q.u, q.v)); } else if(b.hasAttribute('data-i')) q = p && p[+b.getAttribute('data-i')] && px(p[+b.getAttribute('data-i')]); else if(b.hasAttribute('data-m')){ var i = +b.getAttribute('data-m'); q = p && p[i] && px([(p[i][0] + p[(i + 1) % p.length][0]) / 2, (p[i][1] + p[(i + 1) % p.length][1]) / 2]); }
      else { var c = px(D.c), a = D.a * Math.PI / 180; q = [c[0] + Math.sin(a) * -(Z.size / 2 * V.k + 34), c[1] - Math.cos(a) * (Z.size / 2 * V.k + 34)]; }
      if(q) b.style.transform = 'translate(' + q[0].toFixed(1) + 'px,' + q[1].toFixed(1) + 'px) translate(-50%,-50%)'; });
    var I = im(), ig = I && I.h ? el.querySelectorAll('.zn-im') : []; if(ig.length){ var ic = px([I.cal.x, I.cal.y]); ig[0].style.transform = ig[1].style.transform = 'translate(' + ic[0].toFixed(1) + 'px,' + ic[1].toFixed(1) + 'px) rotate(' + I.cal.r.toFixed(2) + 'deg) scale(' + (I.cal.w * V.k / 1000).toFixed(5) + ') translate(-50%,-50%)'; }
    var s = el.querySelector('.zn-sc'); if(s) s.hidden = M === 'trace' && (D.m === 'img' || D.m === 'see' || D.m === 'at' && !D.an.length); if(s){ var n = [50, 100, 200, 500, 1000].filter(function(x){ return x * V.k < 170; }).pop() || 50; if(s.__n !== n){ s.__n = n; s.querySelector('b').textContent = fill(T().scale, { n:num(n) }); } s.style.setProperty('--w', (n * V.k).toFixed(1) + 'px'); }
  }
  /* ---------- validité ---------- */
  function check(){
    var t = T(), msg = ''; if(M === 'trace' && (D.m === 'img' || D.m === 'at')) D.bad = true;
    else if(M === 'trace'){
      var ws = el.querySelector('[data-b=w]'), rs = el.querySelector('[data-b=r]'), rb = el.querySelector('[data-b=q]'); if(ws) ws.textContent = fill(t.scale, { n:num(span() * D.im.cal.w) }); if(rs) rs.textContent = Math.round(D.im.cal.r) % 360 + '°'; if(rb) rb.textContent = fill(t.scale, { n:num(D.rad * 2) });
      D.bad = D.pts.length < 3 || knot(D.pts); var po = !D.bad && D.m !== 'see' && Z && Z.plots.filter(function(p){ return !within(shr(p.poly), D.pts); })[0];
      msg = D.pts.length < 3 ? '' : D.bad ? t.cross : po ? fill(t.plotOut, { n:me(po) ? t.me : po.by }) : D.m === 'see' ? D.lk.length ? pl(t.lk, D.lk.length) : '' : am(area(D.pts)) + (lakes().length ? ' ' + pl(t.lakesK, lakes().length) : ''); if(po) D.bad = true; }
    else { var o = Z.plots.filter(function(p){ return p.id !== D.id && hit(shr(D.poly), p.poly); })[0], mx = Z.size * Z.size; D.bad = true;
      if(knot(D.poly)) msg = t.cross; else if(!within(shr(D.poly), Z.poly)) msg = t.out; else if(o) msg = fill(t.over, { n:me(o) ? t.me : o.by }); else if(area(D.poly) > mx * 1.005) msg = fill(t.big, { a:am(mx) }); else { D.bad = false; msg = (D.poly.some(wet) || lakes().some(function(l){ return hit(D.poly, l); }) ? t.inLake : t.ok) + ' · ' + am(area(D.poly)); } }
    var s = el.querySelector('.zn-st'); if(s){ s.textContent = msg; s.classList.toggle('is-bad', !!D.bad); } [].forEach.call(el.querySelectorAll('.pm-pa [data-zn=next], .pm-pa [data-zn=keep]'), function(b){ b.disabled = !!D.bad; }); plan();
  }
  /* ---------- panneau ---------- */
  function H(q, s){ return M === 'trace' ? w.CUFunnel.head(1, q) + (s ? '<p class="og-lead">' + esc(s) + '</p>' : '') : '<div class="zn-hd"><h2 class="cd zn-q">' + q + '</h2>' + (s ? '<p>' + esc(s) + '</p>' : '') + '</div>'; }
  function foot(a){ return M === 'trace' ? '<div class="og-acts og-go">' + a + '</div>' : '<div class="pm-ft pm-foot zn-ft">' + a + '</div>'; } function btn(k, l, c, x){ return '<button type="button" class="btn ' + (c || 's') + '" data-zn="' + k + '"' + (x || '') + '>' + l + '</button>'; }
  function goBtn(id, c){ var t = T(); return X.guiding() === id ? btn('unguide', esc(t.stopG), c) : btn('go:' + id, svg(IC.go) + esc(t.go), c); }
  function cmd(){ return '<button type="button" class="pm-cmd mono" data-zn="cmd">/showlocation' + svg(IC.copy) + '</button>'; }
  // sans image : un carré autour de D.c, largeur D.rad × 2
  function shape(){ D.pts = square(D.c, D.rad * 2, 0); }
  // curseur de largeur : fin en bas, large en haut (100 m à 10 km)
  function wv(m){ return Math.round(1000 * Math.log(Math.max(100, Math.min(10000, m)) / 100) / Math.log(100)); } function wm(v){ var m = 100 * Math.pow(100, v / 1000); return m < 1000 ? Math.round(m / 10) * 10 : Math.round(m / 50) * 50; }
  function panel(){
    var a = el.querySelector('.pm-pa'), t = T(), h;
    if(M === 'view'){ h = '<div class="pm-sc">' + (Z.plots.length ? Z.plots.map(function(p, i){ return '<button type="button" class="pm-row" style="--i:' + i + '" data-zn="open:' + p.id + '" data-zh="' + p.id + '"><span class="zn-dot" style="--c:' + COLS[col(p)] + '"></span><span class="og-n"><b>' + esc(p.n) + '</b><small>' + esc((me(p) ? t.me : p.by) + ' · ' + am(area(p.poly))) + '</small></span></button>'; }).join('') : '<p class="pm-no">' + esc(t.none) + '</p>') + '</div>' + foot((mine() ? btn('open:' + mine().id, esc(t.mine), 'p') : btn('take', svg(IC.plus) + esc(t.take), 'p')) + goBtn(Z.pid, 's') + btn('info', esc(t.info))); }
    else if(M === 'trace') h = '<div class="zn-fb">' + draw() ;
    else if(M === 'plot' && D.st === 1) h = '<div class="pm-sc zn-bd">' + H(D.cut ? t.p2 : t.p1, D.cut ? t.p2s : t.p1s) + '<p class="zn-st"></p>' + (D.cut ? btn('rm', svg(IC.x) + esc(t.rm), 's sm', pick < 0 || D.poly.length < 4 ? ' disabled' : '') + btn('uncut', esc(t.uncut), 's sm') : btn('cut', esc(t.cut), 's sm')) + '</div>' + foot(btn('next', esc(t.next), 'p') + btn('quit', esc(t.quit), 's pm-q'));
    else { h = '<div class="pm-sc zn-bd">' + H(t.p3) + '<label class="og-fld is-big"><input name="zn" maxlength="28" autocomplete="off" aria-label="' + esc(t.nameP) + '" placeholder="' + esc(t.phP) + '" value="' + esc(D.n || '') + '"></label><p class="og-err" role="alert" hidden></p><div class="zn-ph"></div>' + '</div>' + foot(btn('save', esc(t.save), 'p') + btn('prev', esc(t.prev))); }
    var lc = M === 'trace' && D.m === 'at' && !D.q && X.catcher(); if(lc) lc.listen(caught); else X.unlisten();
    if(M !== 'view') el.querySelector('.is-zone').setAttribute('data-e', '1'); else el.querySelector('.is-zone').removeAttribute('data-e');
    el.querySelector('.is-zone').classList.toggle('is-drop', M === 'trace' && idle());
    el.querySelector('.is-zone').classList.toggle('is-pick', M === 'trace' && (D.m === 'see' && !D.ed || !!D.im && D.m === 'at' && !!D.q || D.m === 'cal'));
    a.innerHTML = h; a.classList.add('is-in'); var i = a.querySelector('[name=zn]'); if(i){ i.addEventListener('input', function(){ D.n = i.value; a.querySelector('.og-err').hidden = true; }); i.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); save(); } }); setTimeout(function(){ i.focus({ preventScroll:true }); }, 80); }
    [].forEach.call(a.querySelectorAll('[data-r]'), function(g){ g.addEventListener('input', function(){ if(g.getAttribute('data-r') === 'w') D.im.cal.w = wm(+g.value) / span(); else D.im.cal.r = +g.value; solve(); check(); fit(); }); });
    var rg = a.querySelector('[data-q]'); if(rg){ rg.addEventListener('input', function(){ D.rad = wm(+rg.value) / 2; shape(); check(); fit(); }); }
    var pp = a.querySelector('.pm-paste input'); if(pp){ pp.addEventListener('input', function(){ var v = X.G.read(pp.value); if(v) pos(v, X.pasted(), true); }); var lit = function(){ var c = X.G.coord(pp.value, D && D.o ? D.o.w : X.world()), at = X.G.now(); if(c) pos(X.G.where({ w:c.w, la:c.la, lo:c.lo, al:0 }, at), at, false); }; pp.addEventListener('change', lit); pp.addEventListener('paste', function(){ setTimeout(lit, 60); }); setTimeout(function(){ try{ pp.focus({ preventScroll:true }); }catch(e){} }, 80); }
    if(D) check(); layer(); pics();
  }
  // l'étape « Plan » du parcours, morceau par morceau
  function draw(){
    var t = T(), lc = X.catcher(), an = D.an, st = '<p class="zn-st"></p>', E1 = '</div>', nx = btn('next', esc(t.next), 'p') + (X.editing() ? btn('keep', esc(t.save)) : '');
    if(D.m === 'img') return H(t.i1, t.i1s) + E1 + foot((D.busy ? '' : btn('noimg', esc(t.noImg))) + (Z ? btn('prev', esc(t.prev), 's pm-q') : btn('quit', esc(t.quit), 's pm-q')));
    if(D.m === 'see') return (D.ed ? H(t.t2, t.t2s) : H(t.i2, D.im.uv ? t.i2s : t.i2n)) + st + '<div class="zn-tl">' + (D.ed ? (pick >= 0 && D.pts.length > 3 ? btn('rm', svg(IC.x) + esc(t.rm), 's sm') : '') + btn('auto', esc(t.handX), 's sm') : (D.im.fix.length ? btn('undof', esc(t.undoF), 's sm') : '') + (D.im.uv ? btn('hand', esc(t.hand), 's sm') : '') + btn('sqr', esc(t.sqr), 's sm')) + '</div>' + E1 + foot(btn('next', esc(t.next), 'p') + btn('prev', esc(t.other)));
    if(D.m === 'cal') return (an.length > 1 ? H(t.i6, t.i6s) : H(t.i5, t.i5s) + slide1('w', t.wid, wv(span() * D.im.cal.w), 1000) + slide1('r', t.nor, Math.round(D.im.cal.r) % 360, 359, t.norS)) + st + (an.length < 2 && twos().ok ? '<div class="zn-tl">' + btn('two', svg(IC.plus) + esc(t.two), 's sm') + '</div>' : '') + E1 + foot(nx + btn('prev', esc(t.prev)));
    if(D.m === 'sq') return H(t.w2, t.w2s) + '<label class="zn-rg"><span>' + esc(t.rad) + '</span><b class="cd" data-b="q"></b><input type="range" data-q="1" min="0" max="1000" step="1" value="' + wv(D.rad * 2) + '" aria-label="' + esc(t.rad) + '"></label>' + st + (Z ? '<div class="zn-tl">' + (D._rel ? btn('rel', svg(IC.go) + esc(t.relB), 's sm') : '') + btn('newi', svg(IC.pic) + esc(t.opt), 's sm') + '</div>' : '') + E1 + foot(nx + (D.keep ? btn('quit', esc(t.quit), 's pm-q') : btn('prev', esc(t.prev))));
    if(D.m === 'fix') return H(t.t2, D._rel ? t.t2r : t.t2s) + st + '<div class="zn-tl">' + (pick >= 0 && D.pts.length > 3 ? btn('rm', svg(IC.x) + esc(t.rm), 's sm') : '') + (D._rel ? btn('rel', svg(IC.go) + esc(t.relB), 's sm') : '') + (Z && Z.img && Z.cal && !D._rel ? btn('adj', esc(t.adj), 's sm') : '') + btn('newi', svg(IC.pic) + esc(t.newI), 's sm') + '</div>' + E1 + foot(nx + btn('quit', esc(t.quit), 's pm-q'));
    // at : où est-ce ?
    if(D.q) return H(fill(t.i4, { n:esc(D.q.n) }), t.i4s) + E1 + foot(btn('unaim', esc(t.i4o)) + btn('quit', esc(t.quit), 's pm-q'));
    var ls = D.im ? twos().ls : [], list = ls.length ? '<div class="zn-pls">' + ls.map(function(p){ return btn('aim:' + p.id, svg(X.G.kinds[p.k].p) + esc(p.n)); }).join('') + '</div>' : '', site = !lc && !D.two;   // collée sur le site, une position est à 2 km près : jamais pour un 2e repère
    return H(t.i3, lc ? D.two ? t.i3two : t.i3o : site ? t.i3p : t.i3x) + (lc || site ? cmd() : '') + (lc ? '<p class="pm-wait"><i></i>' + esc(t.wait) + '</p>' : '') + (site ? '<label class="og-fld pm-paste"><input name="pos" autocomplete="off" spellcheck="false" aria-label="/showlocation" placeholder="' + esc(t.pPh) + '"></label><p class="og-hint pm-near">' + esc(t.near2) + '</p>' : '') +
      (lc || site ? '' : list) + E1 + foot((lc ? btn('game', esc(t.game), 'p') : '') + btn(D.two ? 'one' : 'prev', esc(t.prev))) + (list && (lc || site) ? '<p class="zn-k">' + esc(t.i3l) + '</p>' + list : '');
  }
  function slide1(k, l, v, max, s){ return '<label class="zn-rg"><span>' + esc(l) + '</span><b class="cd" data-b="' + k + '"></b><input type="range" data-r="' + k + '" min="0" max="' + max + '" step="1" value="' + v + '" aria-label="' + esc(l) + '">' + (s ? '<small>' + esc(s) + '</small>' : '') + '</label>'; }
  // les lieux utilisables comme repère ; un 2e repère n'a de sens que si le premier est précis
  function twos(){ var a = D.an[0], ls = X.places().filter(function(p){ return !(a && a.id === p.id) && (!D.o || p.w === D.o.w) && (!a || Math.hypot.apply(0, loc(D.o, p).map(function(v, i){ return v - a.m[i]; })) < 12000); }); return { ls:ls, ok:!(a && a.at && a.at.approx) && (ls.length > 0 || !!X.catcher()) }; }
  // photos de la parcelle : même chaîne que celles d'un lieu (cu-map.js : ré-encodées en WebP, vignette à côté)
  function pics(){ var b = el.querySelector('.zn-ph'), t = T(); if(!b || !D) return; b.innerHTML = D.ph.map(function(x, i){ return '<span class="' + (x.busy ? 'is-busy' : '') + '"><img src="' + esc(x.url) + '" alt=""><button type="button" class="pm-fb is-x" data-zn="rmph:' + i + '" aria-label="' + esc(t.rmPh) + '" title="' + esc(t.rmPh) + '">' + svg(IC.x) + '</button></span>'; }).join('') + (D.ph.length < 3 ? '<label class="og-drop pm-drop is-s">' + svg(IC.pic) + '<b class="cd">' + esc(t.ph) + '</b><input type="file" accept="image/*" multiple></label>' : ''); var f = b.querySelector('input'); if(f) f.addEventListener('change', function(){ X.take(f.files, D.ph, 3, pics); }); }
  function head(){ var h = el.querySelector('.pm-w'), t = T(); if(!h) return; h.innerHTML = '<button type="button" class="pm-wb" data-zn="back" aria-label="' + esc(t.back) + '" title="' + esc(t.back) + '">' + svg(IC.prev) + '</button><div><h2 class="cd">' + esc(Z.n) + '</h2><small>' + esc(pl(fill(t.sub, { a:am(area(Z.poly)), n:'{n}' }), Z.plots.length)) + '</small></div>'; }
  function stage(){ var t = T(); return '<div class="pm-st plate"><div class="pm-cv"><img class="zn-im is-bg" alt="" draggable="false" hidden><img class="zn-im" alt="" draggable="false" hidden></div><div class="zn-ov"></div><div class="pm-w"></div><span class="zn-n mono" aria-hidden="true">N</span><span class="zn-sc" aria-hidden="true"><b class="mono"></b></span><div class="zn-zm">' + [['zin', t.zin, IC.plus], ['zout', t.zout, 'M5 12h14'], ['zfit', t.zfit, 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5']].map(function(b){ return '<button type="button" data-zn="' + b[0] + '" title="' + esc(b[1]) + '" aria-label="' + esc(b[1]) + '">' + svg(b[2]) + '</button>'; }).join('') + '</div></div>'; }
  function ready(){ el.querySelector('.pm-cv').appendChild(X.cv); X.cv.classList.remove('is-grab', 'is-off'); lay = el.querySelector('.zn-ov'); lay.addEventListener('pointerdown', down); lay.addEventListener('wheel', wheel, { passive:false }); V.sz = X.cv.offsetWidth + 'x' + X.cv.offsetHeight; fit(true); plan(); }
  function screen(){ V.u = false; el = X.el(); el.innerHTML = '<div class="pm-map is-zone">' + stage() + '<aside class="pm-pa plate"></aside></div>'; ready(); head(); panel(); X.E().go(A, { dur:1300 }); }
  // le brouillon d'un dessin : vide, ou parti de ce qui est enregistré
  function draft(z, rel){
    if(!z) return { m:'img', an:[], pts:[], size:300 }; var b = box(z.poly), W = b[2] - b[0], q = !z.img && z.poly.length === 4 && Math.abs(W - (b[3] - b[1])) < 2 && z.poly.every(function(p){ return (Math.abs(p[0] - b[0]) < 1 || Math.abs(p[0] - b[2]) < 1) && (Math.abs(p[1] - b[1]) < 1 || Math.abs(p[1] - b[3]) < 1); });
    return { m:q ? 'sq' : 'fix', keep:true, ok:true, z:z, an:[], o:{ w:z.w, la:z.la, lo:z.lo, al:z.al }, pts:z.poly.map(function(p){ return p.slice(); }), c:[(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], rad:W / 2, size:z.size, _rel:rel || null };
  }
  function trace(dr, side, body){ D = dr; Z = dr.z || null; M = 'trace'; pick = -1; sel = hov = 0; V.u = false; el = X.el(); side.innerHTML = stage(); el.querySelector('.pm-fn').classList.add('is-zone'); body.innerHTML = '<div class="pm-pa"></div>'; ready(); panel(); X.E().go(A, { dur:900 }); [].forEach.call(['dragover', 'dragleave', 'drop'], function(n){ side.firstChild.addEventListener(n, function(x){ if(!D || D.m !== 'img') return; x.preventDefault(); el.querySelector('.is-zone').classList.toggle('is-over', n === 'dragover'); if(n === 'drop') got(x.dataTransfer.files); }); }); }
  function hide(){ if(M !== 'trace') return; leave(); var f = el.querySelector('.pm-fn'); if(f){ f.classList.remove('is-zone', 'has-im', 'is-zoom', 'is-drop', 'is-pick', 'is-over'); f.removeAttribute('data-e'); } M = 'view'; Z = null; }
  // où est le lieu : là où le joueur a tapé sa commande, sinon le milieu du contour (null : rien n'a changé)
  function where(dr){ var a = dr.im ? dr.an.map(function(q){ return q.at; }).filter(Boolean)[0] : dr.at; if(a) return a; if(dr.keep || dr.z) return null; var k = mid(dr.pts), g = from(dr.o, k); return { w:dr.o.w, la:g.la, lo:g.lo, al:dr.o.al || 0, approx:0 }; }
  function from(o, k){ var R = X.G.get(o.w).r; return { la:o.la + k[1] / R / D2, lo:((o.lo + k[0] / R / D2 / Math.cos(o.la * D2) + 540) % 360) - 180 }; }
  // ce qui part en base ; le centre d'un nouveau dessin se place au milieu du contour, il ne bouge plus ensuite
  async function data(dr){
    var o = { size:dr.size }, z = dr.z, p = rd(dr.pts); if(z && !dr.im && JSON.stringify(p) === JSON.stringify(rd(z.poly))) return o; if(dr.im && dr.im.x) await X.send(dr.im.x);
    var k = z ? [0, 0] : mid(dr.pts); function mv(l){ return rd(l.map(function(q){ return [q[0] - k[0], q[1] - k[1]]; })); } o.poly = mv(dr.pts); if(!z){ var g = from(dr.o, k); o.w = dr.o.w; o.la = g.la; o.lo = g.lo; o.al = dr.o.al; }
    if(dr.im){ var c = dr.im.cal; o.img = dr.im.x ? dr.im.x.sent || dr.im.x.url : dr.im.url; o.cal = { x:r1(c.x - k[0]), y:r1(c.y - k[1]), w:r1(c.w), r:r1(c.r), u:Math.round(c.u * 1e4) / 1e4, v:Math.round(c.v * 1e4) / 1e4 }; o.lakes = dr.lk.map(mv); } else if(dr.rel) o.lakes = dr.lk.map(mv); else if(!dr.keep){ o.img = null; o.lakes = []; } return o;
  }
  function drop(dr){ if(dr && dr.im && dr.im.x && dr.im.x.sent) X.wipe([dr.im.x.sent]); }
  /* ---------- gestes ---------- */
  var drag = null;
  // Ctrl+V : un screenshot sort souvent du presse-papiers
  d.addEventListener('paste', function(e){ var f = e.clipboardData && e.clipboardData.files; if(D && lay && M === 'trace' && D.m === 'img' && el && el.isConnected && f && f.length){ e.preventDefault(); got(f); } });
  var fing = {}, pinch = 0;
  function two(){ var k = Object.keys(fing); if(k.length < 2) return null; var a = fing[k[0]], b = fing[k[1]]; return { l:Math.hypot(a[0] - b[0], a[1] - b[1]), x:(a[0] + b[0]) / 2, y:(a[1] + b[1]) / 2 }; }
  function down(e){
    if(e.button || idle()) return; fing[e.pointerId] = [e.clientX, e.clientY]; on(); if(two()){ pinch = two(); if(!drag) drag = { pan:pinch }; drag.tap = null; return; }
    var b = e.target.closest('button'), p = polyNow(), q = m(e.clientX, e.clientY), at = [e.clientX, e.clientY], tap = null; if(b && b.hasAttribute('data-zn')){ fing = {}; free(); return; }
    if(M === 'trace' && D.im && !(D.m === 'see' && D.ed)) tap = function(){ var I = D.im, u = I && toU(I.cal, I.h, q); if(!I || u[0] < 0 || u[0] > 1 || u[1] < 0 || u[1] > I.h) return; if(D.m === 'see'){ I.fix.push({ u:u[0], v:u[1], land:!w.CUTrace.at(I.T, u[0], u[1]) }); wave = { x:q[0], y:q[1], t:performance.now() / 1000 }; read(); } else if(D.q || D.m === 'cal') pin(u[0], u[1]); };
    else if(b && b.hasAttribute('data-m')){ var i = +b.getAttribute('data-m'); if(p.length >= 25) return; p.splice(i + 1, 0, q); pick = i + 1; drag = { i:pick }; panel(); } else if(b && b.hasAttribute('data-i')){ pick = +b.getAttribute('data-i'); drag = { i:pick }; panel(); } else if(b && b.hasAttribute('data-r')) drag = { r:1 };
    else if(M === 'trace' && (D.m === 'sq' || D.m === 'see' && D.ed && D.im.hand) && inside(q, D.pts)) drag = { z:q }; else if(M === 'plot' && D.st === 1 && inside(q, D.poly)) drag = { o:q };
    else if(M === 'view'){ var hitp = Z.plots.filter(function(x){ return inside(q, x.poly); })[0]; if(hitp) tap = function(){ sheet(hitp.id); }; }
    if(!drag){ if(e.pointerType !== 'mouse' && M === 'view' && !V.u){ drag = { tap:tap, at:at, mute:true }; return; } drag = { pan:{ x:e.clientX, y:e.clientY }, tap:tap, at:at }; }   // au doigt, une carte non zoomée laisse défiler la page
    e.preventDefault(); lay.classList.add('is-drag');
  }
  function on(){ d.addEventListener('pointermove', move); d.addEventListener('pointerup', up); d.addEventListener('pointercancel', up); } function free(){ d.removeEventListener('pointermove', move); d.removeEventListener('pointerup', up); d.removeEventListener('pointercancel', up); }
  function move(e){
    if(!drag) return; if(fing[e.pointerId]) fing[e.pointerId] = [e.clientX, e.clientY]; var t2 = two(); if(t2 && pinch){ var o = off(t2.x, t2.y); slide(t2.x - pinch.x, t2.y - pinch.y); zoom(t2.l / Math.max(1, pinch.l), o[0], o[1], true); pinch = t2; place(); return; }
    if(drag.at && Math.hypot(e.clientX - drag.at[0], e.clientY - drag.at[1]) > 6) drag.tap = drag.at = null; if(drag.mute) return; if(drag.pan){ if(drag.at) return; slide(e.clientX - drag.pan.x, e.clientY - drag.pan.y); drag.pan = { x:e.clientX, y:e.clientY }; place(); return; }
    var q = m(e.clientX, e.clientY), p = polyNow(); if(drag.z){ var dx = q[0] - drag.z[0], dy = q[1] - drag.z[1]; drag.z = q; if(D.m === 'sq'){ D.c = [D.c[0] + dx, D.c[1] + dy]; shape(); } else D.pts = D.pts.map(function(a){ return [a[0] + dx, a[1] + dy]; }); } else if(drag.i != null) p[drag.i] = q; else if(drag.r){ D.a = Math.round(Math.atan2(-(q[0] - D.c[0]), q[1] - D.c[1]) * 180 / Math.PI / 5) * 5; D.poly = square(D.c, Z.size, D.a); } else { var x = q[0] - drag.o[0], y = q[1] - drag.o[1]; drag.o = q; D.c = [D.c[0] + x, D.c[1] + y]; D.poly = D.poly.map(function(a){ return [a[0] + x, a[1] + y]; }); } check(); place();
  }
  function slide(x, y){ V.tk = V.k; V.tx = V.cx - x / V.k; V.ty = V.cy + y / V.k; hold(lim()); V.cx = V.tx; V.cy = V.ty; V.u = true; zoomed(); }
  function up(e){ if(e) delete fing[e.pointerId]; if(e && Object.keys(fing).length){ pinch = 0; var r = fing[Object.keys(fing)[0]]; if(drag && drag.pan) drag.pan = { x:r[0], y:r[1] }; return; } var g = drag, tap = g && e && e.type === 'pointerup' && g.tap; drag = null; fing = {}; pinch = 0; lay.classList.remove('is-drag'); free(); if(tap) tap(); else if(M === 'trace' && g && !g.pan){ if(D.m === 'see') back(); fit(false, true); } }
  function key(e){ var b = e.target.closest && e.target.closest('.zn-h[data-i]'), p = polyNow(), k = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, 1], ArrowDown:[0, -1] }[e.key]; if(!b || !p || !k) return; e.preventDefault(); var i = +b.getAttribute('data-i'), s = e.shiftKey ? 50 : 10; p[i] = [p[i][0] + k[0] * s, p[i][1] + k[1] * s]; pick = i; if(M === 'trace' && D.m === 'see') back(); check(); place(); }
  /* ---------- parcours ---------- */
  function take(p){ var t = T(); D = p ? { an:[], ph:(p.ph || []).map(function(u){ return { url:u, a:0, b:0 }; }), id:p.id, st:1, cut:true, poly:p.poly.map(function(q){ return q.slice(); }), c:mid(p.poly), a:0, n:p.n } : { ph:[], st:1, cut:false, a:0, c:mid(Z.poly), n:'' }; M = 'plot'; pick = -1; sel = 0;
    if(!p){ var b = box(Z.poly), best = null, s = Z.size, sp = Math.max(40, (b[2] - b[0]) / 90, (b[3] - b[1]) / 90); for(var dry = lakes().length ? 1 : 0; dry >= 0 && !best; dry--) for(var y = b[1] + s / 2; y < b[3] && !best; y += sp) for(var x = b[0] + s / 2; x < b[2]; x += sp){ if(!inside([x, y], Z.poly) || dry && wet([x, y])) continue; var q = square([x, y], s + 24, 0); if(within(q, Z.poly) && !Z.plots.some(function(o){ return hit(q, o.poly); }) && !(dry && lakes().some(function(l){ return hit(q, l); }))){ best = [x, y]; break; } } if(best) D.c = best; else X.toast(t.full); D.poly = square(D.c, s, 0); }
    near(D.c, Z.size * 5);
    head(); panel(); X.E().redo(600); }
  async function save(){
    var t = T(), n = String(D.n || '').trim(), er = el.querySelector('.og-err'), me0 = D; if(busy) return; if(n.length < 3){ er.textContent = t.need; er.hidden = false; return; } if(D.ph.some(function(x){ return x.busy; })) return;
    busy = true; var b = el.querySelector('[data-zn=save]'), lab = b.textContent, old = D.id && get(D.id), o = { n:n, poly:rd(D.poly), ph:[] }, r, c; b.disabled = true; b.textContent = t.busy;
    try{ for(var i = 0; i < D.ph.length; i++) o.ph.push(await X.send(D.ph[i])); r = await X.rpc('org_plot_save', { p_zone:Z.id, p_plot:o }); if(r.error) throw r.error; try{ d.dispatchEvent(new Event('cu:places')); }catch(e){} }
    catch(e){ busy = false; console.warn('org plot', e); X.toast(X.errMsg(e), true); if(b.isConnected){ b.disabled = false; b.textContent = lab; } X.reload(); return; }
    busy = false; if(old){ X.wipe((old.ph || []).filter(function(u){ return o.ph.indexOf(u) === -1; })); Object.assign(old, o); } else { var u = Z.plots.map(col), k = 0; while(u.indexOf(k) !== -1 && k < 7) k++; Z.plots.push(Object.assign(o, { id:r.data, uid:X.me(), by:X.name(), c:k })); }
    X.saved(Z); X.reload(); if(D !== me0 || !el || !el.isConnected) return; c = mid(o.poly); D = null; M = 'view'; pick = -1; fit(); plan(); head(); panel(); wave = { x:c[0], y:c[1], t:performance.now() / 1000 }; X.E().redo(900); X.toast(fill(t.savedP, { n:n }));
  }
  function r1(v){ return Math.round(v * 10) / 10; }
  function rd(p){ return p.map(function(q){ return [Math.round(q[0] * 10) / 10, Math.round(q[1] * 10) / 10]; }); }
  function sheet(id){
    var p = get(id), t = T(), ph = p.ph || [], c = mid(p.poly); sel = id; layer(); function sec(k, h){ return '<section class="sp-dk-sec"><h4 class="sp-dk-k">' + esc(k) + '</h4>' + h + '</section>'; }
    w.CUSp.sheet('<div class="sp-dk-vis pm-vis' + (ph.length ? ' has-img' : '') + '">' + (ph.length ? '<div class="pm-car" tabindex="0">' + ph.map(function(u){ return '<img src="' + esc(u) + '" alt="' + esc(p.n) + '" draggable="false">'; }).join('') + '</div>' + (ph.length > 1 ? '<button type="button" class="pm-ar" data-zn="ph:-1" aria-label="‹">' + svg(IC.prev) + '</button><button type="button" class="pm-ar is-n" data-zn="ph:1" aria-label="›">' + svg(IC.next) + '</button>' : '') : w.CUZone.fig(p.poly, COLS[col(p)])) + '<button type="button" class="ib sp-drx" aria-label="' + esc(t.close) + '" data-act="drClose">✕</button></div><div class="scroll sp-dk-body"><header class="sp-dk-head"><div class="sp-dk-tags"><span class="sp-dk-tag">' + esc(Z.n) + '</span></div><h2 class="cd">' + esc(p.n) + '</h2><p class="pm-by"><span>' + esc(me(p) ? t.me : fill(t.by, { n:p.by })) + '</span></p></header>' +
      sec(t.area, '<b class="cd zn-ar">' + am(area(p.poly)) + '</b>') + (me(p) || X.staff() ? '<div class="pm-own">' + (me(p) ? btn('redraw:' + p.id, esc(t.editP), 's sm') : '') + btn('free:' + p.id, esc(t.del), 's sm sp-del') + '</div>' : '') + '</div><div class="sp-drfoot sp-dk-foot pm-foot">' + goBtn(p.id, 'p') + '</div>',
      { cls:'pm pm-dk', label:p.n, click:click, close:function(){ sel = 0; if(lay) place(); } });
  }
  // boutons de l'étape « Plan »
  function step(a, k){
    var I = D.im; function go(r){ plan(); fit(); panel(); if(X.cv.offsetWidth) X.E().redo(r || 500); }
    if(a === 'noimg'){ drop(D); D.im = null; D.pts = []; D.lk = []; D.m = 'at'; D.two = false; if(!Z) D.o = null; go(); }
    else if(a === 'undof'){ I.fix.pop(); read(); } else if(a === 'hand'){ D.ed = true; pick = -1; panel(); } else if(a === 'auto'){ D.ed = I.hand = false; pick = -1; read(); } else if(a === 'sqr') carre();
    else if(a === 'rm'){ if(pick >= 0 && D.pts.length > 3){ D.pts.splice(pick, 1); pick = -1; if(D.m === 'see') back(); panel(); } }
    else if(a === 'aim'){ var p = X.places().filter(function(x){ return x.id === k; })[0]; if(p) aim(p); } else if(a === 'unaim'){ D.q = null; if(!D.an.length && !Z) D.o = null; panel(); }
    else if(a === 'two'){ D.two = true; D.m = 'at'; panel(); } else if(a === 'one'){ D.two = false; D.m = 'cal'; panel(); }
    else if(a === 'rel'){ var kr = X.contour(D.o); if(kr){ D.rel = 1; D.m = 'fix'; D.pts = kr.land; D.lk = kr.lakes; pick = -1; D.ed = false; go(); } }
    else if(a === 'adj'){ if(Z._h){ adjust(); go(); } } else if(a === 'newi'){ D.m = 'img'; D.keep = false; D.rel = 0; D.pts = []; go(); }
    else if(a === 'next'){ if(D.bad) return; if(D.m === 'see'){ D.ed = false; pick = -1; D.m = D.an.length ? 'cal' : 'at'; go(); } else { D.ok = true; X.drawn(); } }
    else if(a === 'keep'){ if(!D.bad){ D.ok = true; X.drawn(true); } }
    else if(a === 'prev'){
      if(D.m === 'img'){ Object.keys(D).forEach(function(x){ delete D[x]; }); Object.assign(D, draft(Z)); } else if(D.m === 'see' || D.m === 'at' && !I){ drop(D); D.m = 'img'; D.im = null; D.pts = []; D.lk = []; }
      else if(D.m === 'sq'){ D.m = 'at'; D.at = null; D.pts = []; if(!Z) D.o = null; } else if(D.m === 'cal' && I.kept) Object.assign(D, draft(Z), { im:null });
      else { D.m = 'see'; D.an = []; D.q = null; if(!Z) D.o = null; I.cal = { x:0, y:0, w:2000, r:0, u:.5, v:.3 }; mapped(); } go(400); }
  }
  async function click(e){
    if(e.target.closest('[data-pm=getov]')){ w.CUSp.sheet(null); w.CU.go('overlay'); return; } var b = e.target.closest('[data-zn]'); if(!b || busy) return; var q = b.getAttribute('data-zn').split(':'), a = q[0], t = T();
    if(a === 'zin' || a === 'zout'){ zoom(a === 'zin' ? 1.7 : 1 / 1.7, 0, 0); return; } if(a === 'zfit'){ fit(); return; }
    if(M === 'trace'){ if(a === 'quit') X.quit(); else if(a === 'cmd') X.copy('/showlocation', t.cmd); else if(a === 'game'){ var gc = X.catcher(); if(gc) gc.game(); } else step(a, q[1]); return; }
    if(a === 'open') sheet(q[1]); else if(a === 'take') take(); else if(a === 'cmd') X.copy('/showlocation', t.cmd); else if(a === 'go') X.guide(q[1] === Z.pid ? null : spot(get(q[1])), b); else if(a === 'info') X.info(Z.pid); else if(a === 'unguide'){ X.unguide(); w.CUSp.sheet(null); panel(); }
    else if(a === 'ph'){ var cr = b.parentNode.querySelector('.pm-car'), cn = cr.children.length; cr.scrollTo({ left:(Math.round(cr.scrollLeft / cr.clientWidth) + +q[1] + cn) % cn * cr.clientWidth, behavior:RM ? 'auto' : 'smooth' }); } else if(a === 'rmph'){ var gp = D.ph.splice(+q[1], 1)[0]; if(gp.sent) X.wipe([gp.sent]); pics(); }
    else if(a === 'next' || a === 'prev'){ D.st += a === 'next' ? 1 : -1; pick = -1; plan(); panel(); }
    else if(a === 'rm'){ var p = polyNow(); if(p && pick >= 0 && p.length > 3){ p.splice(pick, 1); pick = -1; panel(); } } else if(a === 'cut'){ D.cut = true; panel(); } else if(a === 'uncut'){ D.cut = false; D.c = mid(D.poly); D.a = 0; D.poly = square(D.c, Z.size, 0); pick = -1; panel(); }
    else if(a === 'save') save(); else if(a === 'redraw'){ w.CUSp.sheet(null); take(get(q[1])); }
    else if(a === 'free'){ var o = get(q[1]); if(!await X.ask(fill(t.delQ, { n:o.n }), { danger:true })) return; var rf = await X.rpc('org_plot_del', { p_id:o.id }); if(rf.error){ X.toast(X.errMsg(rf.error), true); return; } if(me(o)) X.wipe(o.ph || []); w.CUSp.sheet(null); Z.plots.splice(Z.plots.indexOf(o), 1); X.saved(Z); plan(); head(); panel(); X.E().redo(500); X.toast(t.freed); }
    else if(a === 'quit' || a === 'back'){ if(D && D.ph) X.wipe(D.ph.filter(function(x){ return x.sent; }).map(function(x){ return x.sent; })); if(M === 'view'){ leave(); X.back(); } else { D = null; M = 'view'; plan(); head(); fit(); panel(); X.E().redo(500); } }
  }
  function over(e){ var b = e.target.closest && e.target.closest('[data-zh]'); hov = b ? b.getAttribute('data-zh') : 0; }
  function leave(){ X.unlisten(); fing = {}; drag = null; free(); lay = null; D = null; }
  // une position déjà connue (la Map en relief la reçoit avant d'ouvrir ce parcours)
  function give(v, at, approx){ if(M !== 'trace' || !D) return; step('noimg'); pos(v, at, approx); }
  return { give:give, draft:draft, draw:trace, hide:hide, data:data, where:where, drop:drop, open:function(z){ Z = z; M = 'view'; D = null; sel = 0; screen(); }, refresh:function(z){ if(M !== 'view' || drag || busy) return; if(!z){ leave(); X.back(); return; } if(JSON.stringify(z) === JSON.stringify(Object.assign({}, Z, { _h:undefined, _rel:undefined }))) return; if(z.img === Z.img) z._h = Z._h; if(Z._rel) z._rel = Z._rel; Z = z; fit(false, true); plan(); head(); panel(); X.E().redo(500); }, id:function(){ return Z && Z.id; }, repaint:function(){ head(); panel(); }, click:click, over:over, key:key, leave:leave };
};
w.CUZone.color = function(p){ return COLS[(p.c || 0) % COLS.length]; };
w.CUZone.fig = function(p, c){ var b = box(p), s = Math.max(b[2] - b[0], b[3] - b[1]) * 1.15; return '<svg class="zn-fig" viewBox="0 0 200 200"' + (c ? ' style="--c:' + c + '"' : '') + ' aria-hidden="true"><polygon points="' + p.map(function(q){ return ((q[0] - (b[0] + b[2]) / 2) / s * 200 + 100).toFixed(1) + ',' + (100 - (q[1] - (b[1] + b[3]) / 2) / s * 200).toFixed(1); }).join(' ') + '"/></svg>'; };
})();
