/* =====================================================================
   COURIERS UNITED · CUHolo, les objets 3D filaires de Rétro et de Néon (deux couleurs), et les petits écrans animés de Rétro, Néon et Matériel de bord (chargé par cu-look.js, seulement avec ces styles)
   ---------------------------------------------------------------------
   Dessin maison en canvas 2D, sans bibliothèque : des pièces (extrusions, révolutions), triées de l'arrière vers l'avant.
   Où : partout où un élément porte data-holo="objet" (cu-sp.js), plus la liste HOSTS. Le canvas est ajouté DANS l'élément :
   la page ne change pas, et les autres styles n'en voient rien.
   Objets : ship fighter hauler gun rifle crystal crate crates drive helm suit med rover pilot globe · en 2D : wave tape route radar
   Vie d'un objet : il s'assemble pièce par pièce à l'arrivée, tourne, s'ouvre en éclaté au survol, se tourne à la souris (data-holo-drag).
   Perf : seuls les objets à l'écran sont dessinés, à 30 images/s ; rien quand l'onglet est caché ; une seule image si « mouvement réduit ».
   Tous les modèles sont des créations originales. Un vrai modèle du Fankit RSI peut s'ajouter avec CUHolo.add(nom, { v, f }, taille).
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, root = d.documentElement;
var M = {}, TAU = Math.PI * 2;
var mk = () => ({ v: [], f: [] });
var add = (a, b, t = (p) => p) => { var o = a.v.length, q = a.q = a.q || 0; b.v.forEach((p) => a.v.push(t(p))); var mx = 0; b.f.forEach((f) => { var g = f.map((i) => i + o); g.p = q + (f.p || 0); mx = Math.max(mx, f.p || 0); a.f.push(g); }); a.q = q + mx + 1; return a; };
var at = (x, y, z, s = 1) => (p) => [p[0] * s + x, p[1] * s + y, p[2] * s + z];
// sections : boucles de même taille reliées entre elles, bouts fermés
var loft = (rings, open) => { var m = mk(), n = rings[0].length; rings.forEach((r) => r.forEach((p) => m.v.push(p))); for (var i = 0; i < rings.length - 1; i++) for (var j = 0; j < n; j++) { var k = (j + 1) % n; m.f.push([i * n + j, i * n + k, (i + 1) * n + k, (i + 1) * n + j]); } if (!open) { m.f.push([...Array(n).keys()].reverse()); m.f.push([...Array(n).keys()].map((j) => (rings.length - 1) * n + j)); } return m; };
var lathe = (pr, n = 12, ax = 'y') => loft(pr.map(([r, h]) => [...Array(n)].map((_, i) => { var a = i / n * TAU, c = Math.max(r, .002) * Math.cos(a), s = Math.max(r, .002) * Math.sin(a); return ax === 'y' ? [s, h, c] : ax === 'x' ? [h, c, s] : [c, s, h]; })));
var ext = (poly, z, b = 0) => { var c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]), ins = (k, zz) => poly.map((p) => [p[0] + (c[0] - p[0]) * k, p[1] + (c[1] - p[1]) * k, zz]); return b ? loft([ins(b, -z), ins(0, -z * .55), ins(0, z * .55), ins(b, z)]) : loft([ins(0, -z), ins(0, z)]); };
var box = (x, y, z, w, h, d, c = .12) => { var k = Math.min(w, h) * c; return add(mk(), ext([[-w + k, -h], [w - k, -h], [w, -h + k], [w, h - k], [w - k, h], [-w + k, h], [-w, h - k], [-w, -h + k]], d), at(x, y, z)); };
var hex = (x, w, h, y = 0, t = .55) => [[x, y + h, -w * t], [x, y + h, w * t], [x, y + h * .15, w], [x, y - h * .7, w * .8], [x, y - h, w * .4], [x, y - h, -w * .4], [x, y - h * .7, -w * .8], [x, y + h * .15, -w]];
var wing = (pts, y, t, s) => { var m = loft([pts.map(([x, z]) => [x, y + t, z * s]), pts.map(([x, z]) => [x, y - t, z * s])]); return m; };
// --- vaisseau de récupération, dessin original
M.ship = () => { var m = mk();
add(m, loft([hex(1.75, .1, .07, -.06), hex(1.5, .24, .16, -.04), hex(1.1, .34, .26), hex(.55, .38, .3, .02), hex(.45, .5, .36, .03), hex(-.75, .52, .38, .03), hex(-.9, .4, .32, .03), hex(-1.35, .34, .26, .03)]));
add(m, loft([hex(1.12, .16, .03, .24), hex(.95, .2, .13, .27), hex(.6, .22, .16, .3), hex(.4, .2, .06, .33)]));
[1, -1].forEach((s) => { var w = wing([[.35, .45], [.05, 1.15], [-.35, 1.3], [-.85, 1.3], [-.8, .45]], -.02, .045, s); add(m, w);
add(m, lathe([[.13, .55], [.2, .42], [.24, .1], [.24, -.7], [.2, -.95], [.15, -1.05]], 10, 'x'), at(-.35, -.02, 1.38 * s));
add(m, lathe([[.1, 0], [.17, -.12], [.19, -.3]], 10, 'x'), at(-1.3, .06, .2 * s));
add(m, wing([[-.7, .3], [-1.15, .42], [-1.5, .42], [-1.3, .3]], .55, .03, s)); add(m, box(-1.05, .42, .33 * s, .22, .16, .025));
add(m, box(1.25, -.2, .42 * s, .32, .05, .05)); add(m, box(1.62, -.2, .42 * s, .12, .09, .07)); });
for (var i = 0; i < 3; i++) add(m, box(.2 - i * .4, .46, 0, .17, .09, .36));
return m; };
M.gun = () => { var m = mk(); add(m, ext([[-1.1, .28], [1.15, .28], [1.15, .02], [.9, -.1], [-.5, -.1], [-1.05, .02]], .16, .12)); add(m, ext([[-.95, -.02], [-.4, -.1], [-.55, -.5], [-.7, -1.05], [-1.18, -1.05], [-1.1, -.5]], .13, .14)); add(m, lathe([[.09, 1.1], [.12, 1.2], [.12, 1.42], [.07, 1.42]], 10, 'x'), at(0, .15, 0)); add(m, box(-.1, .37, 0, .7, .07, .06)); add(m, box(.4, -.2, 0, .32, .1, .1)); add(m, box(-.2, -.3, 0, .03, .17, .04)); add(m, box(-.02, -.45, 0, .2, .025, .04)); return m; };
M.rifle = () => { var m = mk(); add(m, ext([[-.55, .22], [.75, .22], [.8, -.05], [-.5, -.12]], .12, .1)); add(m, ext([[-1.7, .16], [-.55, .2], [-.5, -.06], [-1.2, -.18], [-1.7, -.4]], .09, .12)); add(m, ext([[-.45, -.1], [-.15, -.1], [-.32, -.62], [-.6, -.62]], .08, .1)); add(m, ext([[.15, -.08], [.48, -.08], [.62, -.72], [.32, -.76]], .07, .1)); add(m, lathe([[.05, .7], [.05, 1.5], [.085, 1.5], [.085, 1.75], [.05, 1.75]], 8, 'x'), at(0, .1, 0)); add(m, box(1, .02, 0, .3, .09, .09)); add(m, lathe([[.1, -.35], [.075, -.25], [.075, .15], [.12, .3]], 10, 'x'), at(.05, .42, 0)); add(m, box(.05, .28, 0, .22, .05, .05)); return m; };
M.crystal = () => { var m = mk(), pr = [[.001, -.25], [.3, -.1], [.36, .75], [.001, 1.25]]; [[0, -.55, 0, 1.15, 0, 0], [.42, -.6, .12, .72, .5, 0], [-.42, -.6, .05, .8, -.45, .1], [.08, -.6, .45, .62, .12, .6], [-.1, -.6, -.42, .7, -.1, -.5], [.62, -.65, -.25, .42, .8, -.25]].forEach(([x, y, z, s, a, b]) => add(m, lathe(pr, 6), (p) => { var [X, Y, Z] = p.map((q) => q * s); [X, Y] = [X * Math.cos(a) + Y * Math.sin(a), Y * Math.cos(a) - X * Math.sin(a)]; [Z, Y] = [Z * Math.cos(b) + Y * Math.sin(b), Y * Math.cos(b) - Z * Math.sin(b)]; return [X + x, Y + y, Z + z]; })); return m; };
M.crate = () => { var m = mk(); add(m, box(0, 0, 0, .82, .62, .82, .1)); [-.55, .55].forEach((x) => { add(m, box(x, .66, 0, .1, .05, .84)); add(m, box(x, -.66, 0, .1, .05, .84)); add(m, box(x, 0, .87, .1, .6, .05)); add(m, box(x, 0, -.87, .1, .6, .05)); }); add(m, box(0, .08, .86, .28, .2, .05)); add(m, box(0, .08, -.86, .28, .2, .05)); return m; };
M.crates = () => { var m = mk(), c = M.crate(); [[-.62, -.5, .3], [.62, -.5, .3], [0, .42, .3], [-.05, -.5, -.95]].forEach(([x, y, z]) => add(m, c, at(x, y, z, .62))); return m; };
M.drive = () => { var m = mk(); add(m, lathe([[.3, -1.1], [.62, -1], [.62, -.72], [.4, -.62], [.4, .5], [.7, .66], [.7, .95], [.36, 1.1]], 16, 'x')); [-.4, -.1, .2].forEach((x) => add(m, lathe([[.42, x - .07], [.6, x - .07], [.6, x + .07], [.42, x + .07]], 16, 'x'))); for (var i = 0; i < 4; i++) { var a = i * TAU / 4 + .4; add(m, box(0, 0, 0, .62, .05, .05), at(-.05, Math.cos(a) * .7, Math.sin(a) * .7)); } return m; };
M.helm = () => { var m = mk(), r = (h, w, d, z = 0) => [...Array(14)].map((_, i) => { var a = i / 14 * TAU; return [Math.sin(a) * w, h, Math.cos(a) * d + z]; }); add(m, loft([r(-.85, .5, .5), r(-.7, .7, .74), r(-.35, .78, .9, .04), r(.1, .78, .88, .02), r(.5, .66, .72, -.02), r(.78, .42, .46, -.05), r(.9, .12, .14, -.05)])); add(m, loft([[-.46, .34, .78], [.46, .34, .78], [.66, .1, .74], [.5, -.26, .9], [-.5, -.26, .9], [-.66, .1, .74]].reduce((q, p) => { q[0].push(p); q[1].push([p[0] * .92, p[1] * .92, p[2] + .13]); return q; }, [[], []]))); [1, -1].forEach((s) => add(m, lathe([[.24, .7], [.24, .86], [.14, .92]], 10, 'x'), (p) => [p[0] * s, p[1] - .05, p[2]])); add(m, box(0, -.58, .86, .2, .1, .1)); return m; };
M.suit = () => { var m = mk(), r = (h, w, d, z = 0) => [...Array(12)].map((_, i) => { var a = i / 12 * TAU; return [Math.sin(a) * w, h, Math.cos(a) * d + z]; }); add(m, loft([r(-.8, .34, .24), r(-.45, .42, .3), r(.1, .56, .36, .02), r(.45, .6, .34), r(.68, .36, .26), r(.8, .24, .22)])); add(m, box(0, .12, .38, .26, .22, .07)); add(m, box(0, .1, -.42, .36, .42, .14)); [1, -1].forEach((s) => add(m, loft([r(.62, .2, .22), r(.5, .3, .3), r(.24, .27, .28), r(.12, .14, .18)]), (p) => [p[0] + .72 * s, p[1], p[2]])); return m; };
M.med = () => { var m = mk(); add(m, lathe([[.03, 1.35], [.03, 1.05], [.12, 1], [.12, .85], [.24, .8], [.24, .3], [.29, .3], [.29, -.7], [.24, -.75], [.24, -.95], [.14, -1.05]], 12)); add(m, box(0, -.2, .28, .1, .3, .05)); return m; };
M.rover = () => { var m = mk(); add(m, ext([[-1, .1], [-.95, .5], [-.35, .55], [.1, .75], [.55, .7], [.95, .2], [1.1, 0], [1.05, -.15], [-1, -.15]], .42, .08)); [[-.68, 1], [.68, 1], [-.68, -1], [.68, -1]].forEach(([x, s]) => add(m, lathe([[.2, -.14], [.36, -.12], [.36, .12], [.2, .14]], 12, 'z'), at(x, -.22, .6 * s))); add(m, lathe([[.06, .9], [.06, 1.4], [.14, 1.4], [.03, 1.75]], 8, 'x'), at(0, .42, 0)); add(m, box(-.6, .68, 0, .3, .13, .3)); return m; };
M.pilot = () => { var m = mk(), r = (h, w, d, x = 0, z = 0) => [...Array(10)].map((_, i) => { var a = i / 10 * TAU; return [Math.sin(a) * w + x, h, Math.cos(a) * d + z]; }); add(m, M.helm(), at(0, 1.42, 0, .3)); add(m, M.suit(), at(0, .72, 0, .52)); add(m, loft([r(.32, .2, .14), r(.18, .25, .17), r(.04, .24, .17)]));
[1, -1].forEach((s) => { add(m, loft([r(.1, .14, .15, .13 * s), r(-.4, .125, .14, .16 * s), r(-.46, .15, .17, .16 * s, .01), r(-.6, .13, .15, .17 * s), r(-1.1, .11, .12, .19 * s), r(-1.14, .15, .17, .19 * s, .02), r(-1.32, .15, .24, .19 * s, .06)])); add(m, loft([r(.92, .1, .11, .4 * s), r(.5, .095, .1, .47 * s), r(.44, .115, .12, .48 * s), r(.1, .08, .09, .53 * s, .04), r(-.02, .09, .1, .54 * s, .05), r(-.14, .05, .08, .54 * s, .06)])); }); return m; };
M.globe = () => { var m = mk(), n = 18, k = 10; for (var i = 0; i <= k; i++) { var a = Math.PI * i / k; for (var j = 0; j < n; j++) m.v.push([Math.max(.001, Math.sin(a)) * Math.cos(j / n * TAU), Math.cos(a), Math.max(.001, Math.sin(a)) * Math.sin(j / n * TAU)]); } for (var i = 0; i < k; i++) for (var j = 0; j < n; j++) m.f.push([i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j]); return m; };

// --- chasseur
M.fighter = () => { var m = mk(); add(m, loft([hex(2, .04, .04), hex(1.5, .13, .1), hex(.8, .24, .18, .02), hex(.1, .32, .22, .03), hex(-.7, .3, .2, .03), hex(-1.1, .18, .14, .03)])); add(m, loft([hex(.95, .08, .02, .2), hex(.65, .15, .11, .24), hex(.2, .16, .13, .26), hex(-.2, .08, .04, .25)]));
[1, -1].forEach((s) => { add(m, wing([[.35, .28], [-.35, 1.55], [-.8, 1.62], [-.75, .28]], -.02, .035, s)); add(m, wing([[1.05, .2], [.72, .62], [.55, .62], [.6, .2]], .02, .025, s)); add(m, lathe([[.1, .3], [.19, .15], [.2, -.75], [.15, -.98]], 10, 'x'), at(-.35, .02, .42 * s)); add(m, lathe([[.03, 1.25], [.045, 1.2], [.045, .2], [.07, .1], [.07, -.4]], 8, 'x'), at(-.35, -.06, 1.12 * s)); add(m, ext([[-.35, .1], [-.75, .78], [-1.1, .78], [-.95, .1]], .025), (p) => [p[0], p[1], p[2] + .36 * s + (p[1] - .1) * .3 * s]); }); return m; };
// --- cargo
M.hauler = () => { var m = mk(); add(m, loft([hex(1.95, .22, .16, -.05), hex(1.7, .36, .3), hex(1.15, .4, .34, .02), hex(1.05, .3, .26, .02)])); add(m, box(1.62, .2, 0, .16, .08, .3)); add(m, box(-.1, 0, 0, 1.2, .09, .12)); add(m, box(-.1, .42, 0, 1.2, .04, .1));
for (var i = 0; i < 4; i++) [1, -1].forEach((s) => { add(m, box(.72 - i * .52, .02, .42 * s, .235, .34, .26, .08)); add(m, box(.72 - i * .52, .02, .69 * s, .03, .3, .02)); });
add(m, loft([hex(-1.3, .3, .26), hex(-1.42, .5, .42), hex(-1.85, .48, .4), hex(-1.95, .36, .3)])); [1, -1].forEach((s) => { add(m, lathe([[.14, .4], [.24, .25], [.26, -.4], [.19, -.62]], 10, 'x'), at(-1.62, .02, .74 * s)); add(m, box(-1.6, .02, .52 * s, .2, .07, .1)); }); return m; };

var BIAS = { crate: .8, crates: .5, gun: .2, helm: .5, suit: .3, globe: 0 }, cache = {}, SC = { ship: .54, fighter: .52, hauler: .5, gun: .7, rifle: .56, crystal: .82, crate: .74, crates: .62, drive: .74, helm: .74, suit: .98, med: .68, rover: .66, pilot: .68, globe: .8 }, TILT = { ship: .42, fighter: .42, hauler: .38, globe: .35, crate: .45, crates: .42, rover: .35, pilot: .08 };
// chaque pièce est orientée vers l'extérieur ; les petites passent devant les grandes à profondeur égale
var get = (n) => { if (cache[n]) return cache[n]; var m = M[n](), P = {}; m.f.forEach((f) => (P[f.p || 0] = P[f.p || 0] || []).push(f)); var mx = 0; var R = Object.values(P).map((fs) => { var lo = [9, 9, 9], hi = [-9, -9, -9]; fs.forEach((f) => f.forEach((i) => m.v[i].forEach((q, k) => { lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }))); var c = lo.map((q, k) => (q + hi[k]) / 2); var vote = 0; fs.forEach((f) => { var N = [0, 0, 0], F = [0, 0, 0]; f.forEach((i, k) => { var a = m.v[i], b = m.v[f[(k + 1) % f.length]]; N[0] += (a[1] - b[1]) * (a[2] + b[2]); N[1] += (a[2] - b[2]) * (a[0] + b[0]); N[2] += (a[0] - b[0]) * (a[1] + b[1]); a.forEach((q, z) => { F[z] += q / f.length; }); }); vote += N.reduce((s, q, z) => s + q * (F[z] - c[z]), 0); }); var sz = Math.hypot(...hi.map((q, k) => q - lo[k])); mx = Math.max(mx, sz); return [fs, vote < 0, sz]; }); R.forEach(([fs, fl, sz]) => fs.forEach((f) => { if (fl) f.reverse(); f.b = (1 - sz / mx) * (BIAS[n] == null ? .12 : BIAS[n]); })); 
  // assemblage : rang de la face le long de l'axe long, direction d'arrivée, centre de sa pièce
  var lo = [9, 9, 9], hi = [-9, -9, -9]; m.v.forEach(function(v){ v.forEach(function(q, k){ lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q); }); });
  var ax = [0, 1, 2].sort(function(a, b){ return (hi[b] - lo[b]) - (hi[a] - lo[a]); })[0], mid = lo.map(function(q, k){ return (q + hi[k]) / 2; }), rd = 7; function rnd(){ rd = (rd * 16807) % 2147483647; return rd / 2147483647; }
  R.forEach(function(q){ var c = [0, 0, 0], nb = 0; q[0].forEach(function(f){ f.forEach(function(i){ m.v[i].forEach(function(z, k){ c[k] += z; }); nb++; }); }); c = c.map(function(z, k){ return z / nb - mid[k]; });
    q[0].forEach(function(f){ var z = 0; f.forEach(function(i){ z += m.v[i][ax] / f.length; }); f.c = c; f.h = 1 - (z - lo[ax]) / ((hi[ax] - lo[ax]) || 1); f.k = [c[0] * .5 + rnd() - .5, c[1] * .5 + rnd() - .5, c[2] * .5 + rnd() - .5]; }); });
  return cache[n] = m; };
var TW = null;   // deux couleurs (Néon) : la teinte d'une face dépend de son orientation
function hx(h){ var n = parseInt(String(h).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function ease(p){ return p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.pow(1 - p, 3); }
// encombrement d'un modèle sur un tour complet : il tient toujours dans son cadre, quel que soit l'angle
var FIT = {};
function fit(name, m, t, D, pad, py){
  var id = name + (pad || ''), r = FIT[id]; if(r) return r; r = FIT[id] = { x:.01, t:.01, b:.01 };
  var V = m.v, i, k, ct = Math.cos(t), st = Math.sin(t); if(pad){ V = V.slice(); for(i = 0; i < 12; i++) V.push([Math.cos(i / 12 * TAU) * pad * 1.16, py, Math.sin(i / 12 * TAU) * pad * 1.16]); }
  for(k = 0; k < 24; k++){ var cy = Math.cos(k / 24 * TAU), sy = Math.sin(k / 24 * TAU); for(i = 0; i < V.length; i++){ var v = V[i], X = v[0] * cy + v[2] * sy, Z = v[2] * cy - v[0] * sy, Y = v[1] * ct - Z * st, q = D / (D - v[1] * st - Z * ct); r.x = Math.max(r.x, Math.abs(X * q)); r.t = Math.max(r.t, Y * q); r.b = Math.max(r.b, -Y * q); } }
  return r;
}
// o : yaw, w, s, x, y (cadrage), pad (plateau), py, lw (trait), b = assemblage 0→1, e = éclaté 0→1
function solid(g, W, H, name, yaw, C, dpr, bg, o){
  var m = get(name), s = Math.min(W / (o.w || 1), H) * .5 * (SC[name] || .7) * (o.s || 1), t = TILT[name] == null ? .22 : TILT[name], cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(t), st = Math.sin(t), D = 6;
  var cx = W * (o.x || .5), c0 = H * (o.y || .5), b = o.b == null ? 1 : o.b, e = o.e || 0, i, k, ft = fit(name, m, t, D, o.pad, o.py), mg = 4 * dpr, z1 = 1 + e * .4;
  s = Math.min(s, (W / 2 - mg) / (ft.x * z1), (H - 2 * mg) / ((ft.t + ft.b) * z1)); if(!o.x) c0 = Math.max(mg + ft.t * s * z1, Math.min(H - mg - ft.b * s * z1, c0));
  function pr(x, y, z){ var X = x * cy + z * sy, Z = z * cy - x * sy, Y = y * ct - Z * st, Q = y * st + Z * ct, q = D / (D - Q); return [cx + X * s * q, c0 - Y * s * q, Q, X, Y]; }
  function ring(r, a){ g.strokeStyle = 'rgba(' + C + ',' + a + ')'; g.beginPath(); for(i = 0; i <= 72 * Math.min(1, b * 1.4); i++){ var p = pr(Math.cos(i / 72 * TAU) * r, o.py, Math.sin(i / 72 * TAU) * r); if(i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); } g.stroke(); }
  if(o.pad){
    g.lineWidth = dpr; ring(o.pad, .5); ring(o.pad * 1.06, .16); ring(o.pad * .62, .16);
    g.strokeStyle = 'rgba(' + C + ',.6)'; g.beginPath();
    for(i = 0; i < 48 * Math.min(1, b * 1.4); i++){ var a = i / 48 * TAU, l = i % 4 ? 1.09 : 1.15, p1 = pr(Math.cos(a) * o.pad * 1.06, o.py, Math.sin(a) * o.pad * 1.06), p2 = pr(Math.cos(a) * o.pad * l, o.py, Math.sin(a) * o.pad * l); g.moveTo(p1[0], p1[1]); g.lineTo(p2[0], p2[1]); }
    g.stroke();
  }
  var still = b >= 1 && e <= .002, P = still ? m.v.map(function(p){ return pr(p[0], p[1], p[2]); }) : null, F = [];
  m.f.forEach(function(f, n){
    var q, al = 1, z = 0, ar = 0;
    if(still) q = f.map(function(j){ return P[j]; });
    else {
      // assemblage : les faces arrivent dans l'ordre de l'axe long, chacune depuis le large ; éclaté : chaque pièce s'écarte du centre
      var h = f.h, p = ease((b * 1.55 - h) / .55); if(p <= 0) return; al = p;
      var ox = f.c[0] * e * .42 + f.k[0] * (1 - p) * 1.5, oy = f.c[1] * e * .55 + f.k[1] * (1 - p) * 1.5, oz = f.c[2] * e * .42 + f.k[2] * (1 - p) * 1.5;
      q = f.map(function(j){ var v = m.v[j]; return pr(v[0] + ox, v[1] + oy, v[2] + oz); });
    }
    for(i = 0; i < q.length; i++){ var A = q[i], B = q[(i + 1) % q.length]; ar += A[0] * B[1] - B[0] * A[1]; z += A[2]; }
    if(ar < 0) F.push([z / q.length + (f.b || 0), q, al]);
  });
  F.sort(function(x, y){ return x[0] - y[0]; });
  g.lineJoin = 'round';
  for(k = 0; k < F.length; k++){
    var q = F[k][1], z = F[k][0], al = F[k][2], ux = q[1][3] - q[0][3], uy = q[1][4] - q[0][4], uz = q[1][2] - q[0][2], vx = q[2][3] - q[0][3], vy = q[2][4] - q[0][4], vz = q[2][2] - q[0][2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; if(nz < 0){ nx = -nx; ny = -ny; nz = -nz; }
    var li = Math.max(0, (nx * -.45 + ny * .75 + nz * .5) / l), hot = al < 1 ? 1 - al : 0;
    g.beginPath(); for(i = 0; i < q.length; i++) if(i) g.lineTo(q[i][0], q[i][1]); else g.moveTo(q[i][0], q[i][1]); g.closePath();
    var CC = C; if(TW){ var tw = Math.max(0, Math.min(1, .5 + nx / l * .55 + ny / l * .35)); CC = TW[0].map(function(a, n){ return Math.round(a + (TW[1][n] - a) * tw); }).join(','); }
    g.globalAlpha = al; g.fillStyle = bg; g.fill(); g.fillStyle = 'rgba(' + CC + ',' + (.03 + li * li * .4 + hot * .5).toFixed(3) + ')'; g.fill();
    var ed = Math.max(.25, Math.min(1, .62 + z * .3 + hot));
    if(!TW){ g.strokeStyle = 'rgba(' + CC + ',' + (ed * .16).toFixed(3) + ')'; g.lineWidth = 4.5 * dpr; g.stroke(); }   // halo : Rétro seulement
    g.strokeStyle = 'rgba(' + CC + ',' + ed.toFixed(3) + ')'; g.lineWidth = (o.lw || 1.15) * dpr; g.stroke();
  }
  g.globalAlpha = 1;
}
/* ---------- petits écrans en 2D ---------- */
var HEX = '0123456789ABCDEF', tape = '';
for(var ti = 0; ti < 260; ti++) tape += ti % 5 === 4 ? ' ' : HEX[(Math.random() * 16) | 0];
var FLAT = {
  // l'onde de la radio, au-dessus de « Hors service » : plate quand rien ne joue
  wave:function(g, W, H, t, C, r){
    var on = playing(), amp = FLAT.amp = (FLAT.amp || .25) + ((on ? 1 : .25) - (FLAT.amp || .25)) * .05;
    [[.18, 5], [1, 1.5]].forEach(function(q){ g.strokeStyle = 'rgba(' + C + ',' + q[0] + ')'; g.lineWidth = q[1] * r; g.beginPath();
      for(var i = 0; i <= 90; i++){ var x = i / 90, e = Math.sin(x * Math.PI), y = Math.sin(x * 17 + t * 5) * .5 + Math.sin(x * 41 - t * 8) * .28 * Math.sin(t * 1.3 + x * 3) + Math.sin(x * 7 + t * 2) * .3; g.lineTo(x * W, H / 2 + y * e * H * .42 * amp); } g.stroke(); });
  },
  // l'égaliseur du Néon : il ondule doucement, et s'emballe quand la radio joue
  eq:function(g, W, H, t, C, r){
    var on = playing(), a = FLAT.eqa = (FLAT.eqa || .2) + ((on ? 1 : .22) - (FLAT.eqa || .2)) * .06, n = 22, bw = W / n, i, q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'rgb(' + (TW ? TW[0] : C) + ')'); q.addColorStop(1, 'rgb(' + (TW ? TW[1] : C) + ')'); g.fillStyle = q;
    for(i = 0; i < n; i++){ var v = Math.abs(Math.sin(t * (on ? 5.2 : 1.6) + i * .55) * .55 + Math.sin(t * (on ? 9.1 : 2.3) - i * 1.3) * .35) * a + .05, h = Math.max(2 * r, v * H * .62), x = i * bw + bw * .18; g.globalAlpha = 1; g.fillRect(x, H * .66 - h, bw * .64, h); g.globalAlpha = .22; g.fillRect(x, H * .69, bw * .64, h * .45); } g.globalAlpha = 1;
  },
  // le ruban de données qui défile : un décor, illisible exprès, jamais une information
  tape:function(g, W, H, t, C, r){
    g.font = 11 * r + "px 'LK Tech', monospace"; g.textBaseline = 'middle'; var cw = g.measureText('0').width, off = (t * 26 * r) % (cw * tape.length);
    [0, 1].forEach(function(n){ g.fillStyle = 'rgba(' + C + ',' + (n ? .34 : .6) + ')'; var o = n ? (off * .6) % (cw * tape.length) : off; g.fillText(tape, -o, H * (n ? .74 : .28)); g.fillText(tape, -o + cw * tape.length, H * (n ? .74 : .28)); });
    // bords fondus
    g.globalCompositeOperation = 'destination-in'; var q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, 'transparent'); q.addColorStop(.12, '#000'); q.addColorStop(.88, '#000'); q.addColorStop(1, 'transparent'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over';
  },
  // écran rétro-éclairé du module « prochaine action » : ce qu'il y a à faire défile, au-dessus d'un vumètre
  lcd:function(g, W, H, t, C, r, bg, b, el){
    var cs = getComputedStyle(el), ink = cs.getPropertyValue('--b-li').trim(), p = 11 * r, s = [].map.call(el.querySelectorAll(':scope > .cd, :scope > div:not(.cd)'), function(e){ return e.textContent.trim(); }).join(' · ').toUpperCase() + ' · ';
    g.save(); g.beginPath(); g.rect(p, p, W - 2 * p, H - 2 * p); g.clip(); g.fillStyle = ink; g.font = '700 ' + 13 * r + "px 'LK B612M', monospace"; g.textBaseline = 'middle'; while(s.length < 60) s += s;
    var w1 = g.measureText(s).width, x = p - (t * 34 * r) % w1; g.fillText(s, x, p + 13 * r); g.fillText(s, x + w1, p + 13 * r);
    var n = 30, bw = (W - 2 * p - 12 * r) / n, h = H - 2 * p - 34 * r; if(h > 4) for(var i = 0; i < n; i++){ var v = .5 + .5 * Math.sin(Math.floor(t * 9 + i * 3.7) * 12.9898 + i * 4.1) * Math.sin(t * 1.7 + i * .5), k = Math.max(1, Math.round(v * h / (4 * r))); for(var q = 0; q < k; q++) g.fillRect(p + 6 * r + i * bw, H - p - 4 * r - (q + 1) * 4 * r + r, bw - 2.5 * r, 3 * r); }
    g.restore();
  },
  route:function(g, W, H, t, C, r, bg, b){
    var R = H * .3, A = [W * .25, H * .64], B = [W * .8, H * .34];
    [[A, R, 1], [B, R * .62, -1]].forEach(function(q){ solid(g, W, H, 'globe', t * .25 * q[2], C, r, bg, { x:q[0][0] / W, y:q[0][1] / H, s:q[1] / (Math.min(W, H) * .4), lw:.8, b:b }); });
    function at(k){ var u = 1 - k, p = [A[0] + R * .6, A[1] - R * .8], c = [W * .48, -H * .12], q = [B[0] - R * .3, B[1] - R * .5]; return [u * u * p[0] + 2 * u * k * c[0] + k * k * q[0], u * u * p[1] + 2 * u * k * c[1] + k * k * q[1]]; }
    g.fillStyle = 'rgba(' + C + ',.45)'; for(var i = 0; i <= 26 * b; i++){ var p = at(i / 26); g.fillRect(p[0] - r, p[1] - r, 2 * r, 2 * r); }
    var k = (t * .16) % 1; if(b >= 1) for(i = 0; i < 9; i++){ var kk = k - i * .012; if(kk < 0) break; p = at(kk); var z = (5 - i * .45) * r; g.fillStyle = 'rgba(' + C + ',' + (1 - i * .1) + ')'; g.fillRect(p[0] - z / 2, p[1] - z / 2, z, z); }
  }
};
function playing(){ return d.body.classList.contains('cu-mp-playing') || !!d.querySelector('.sp-offs.on'); }

/* ---------- où : [sélecteur, objet, réglages] ; data-holo dans la page l'emporte ---------- */
var HOSTS = { neon:[
  ['.spx .sp-mission .sp-mr', 'ship', { w:1.2, s:1.12, y0:.75, sp:.3, pad:1.75, py:-.72, cy:.46, lw:1.5, drag:1 }],
  ['.spx .crate .vis:not(:has(img))', 'crate', { y0:.5, sp:.45, lw:1.4 }],
  ['.spx .sp-jimg:not(:has(img))', 'crates', { y0:.7, sp:.4, s:.92, lw:1.3 }],
  ['.spx .sp-dk-vis:not(.has-img)', 'crate', { y0:.6, sp:.4, lw:1.5, drag:1 }],
  ['.spx .sp-next', 'crystal', { y0:.2, sp:.6 }],
  ['.spx .sp-nav-w', 'eq', {}],
  ['body.sp-on .ds-fn-choices:not(.is-grid) > .ds-fn-choice[data-fn-pick]', '', { y0:.6, sp:.4, s:.92, lw:1.5 }],
  ['#onlinePanel .ol-head', 'globe', { y0:.2, sp:.9, lw:.8 }],
  ['body.sp-on .cu-rf-fn:has(.ds-fn-rows)', 'crystal', { y0:.3, sp:.4, drag:1 }]
], retro:[
  ['.spx .sp-mission .sp-mr', 'ship', { w:1.2, s:1.02, y0:.75, sp:.22, pad:1.75, py:-.72, cy:.46, drag:1 }],
  ['.spx .crate .vis:not(:has(img))', 'crate', { y0:.5, sp:.25 }],
  ['.spx .sp-jimg:not(:has(img))', 'crates', { y0:.7, sp:.25, s:.92 }],
  ['.spx .sp-dk-vis:not(.has-img)', 'crate', { y0:.6, sp:.3, drag:1 }],
  ['.spx .sp-next', 'crystal', { y0:.2, sp:.5 }],
  ['.spx .sp-nav-w', 'wave', {}],
  ['.spx [data-holo="tape"]', 'tape', {}],
  ['body.sp-on .ds-fn-choices:not(.is-grid) > .ds-fn-choice[data-fn-pick]', '', { y0:.6, sp:.3, s:.86 }],
  ['#messagesPanel #msgListView', 'helm', { y0:.5, sp:.35, s:.86 }],
  ['#onlinePanel .ol-head', 'globe', { y0:.2, sp:.8, lw:.8 }],
  ['html.q-noski #deck .lv-p', 'pilot', { y0:.2, sp:.6, lw:.8, w:.66, s:.8, cy:.52 }],
  ['body.sp-on .cu-rf-fn:has(.ds-fn-rows)', 'crystal', { y0:.3, sp:.3, drag:1 }]
],
// Matériel de bord : seulement de petits écrans, dans leurs cadres
bord:[
  ['.spx .sp-next', 'lcd', {}],
  ['.spx [data-holo="tape"]', 'tape', {}]
] };
var PICK = { trade:'route', buy:'route', route:'route', sell:'crates', vente:'crates' };
var look = '', LIST = [], born = {}, seed = 0, t0 = performance.now(), last = 0, scanAt = 0, raf = 0, on = false, drag = null, calm = false;
try{ calm = w.matchMedia('(prefers-reduced-motion:reduce)').matches; }catch(e){}
// Les pages se reconstruisent à chaque donnée reçue : l'objet garde son canvas (et son image) d'une version à l'autre, sinon il clignote.
function scan(){
  var free = {}; LIST = LIST.filter(function(x){
    if(x.c.isConnected && x.el.matches(x.sel)) return true;      // toujours à sa place (une photo a pu arriver : elle remplace l'objet)
    if(x.c.isConnected) x.c.remove(); (free[x.id] = free[x.id] || []).push(x); return false;
  });
  (HOSTS[look] || []).forEach(function(h){
    [].forEach.call(d.querySelectorAll(h[0]), function(el){
      if(el.querySelector(':scope > .cu-holo')) return;
      var n = look === 'bord' ? h[1] : el.getAttribute('data-holo') || h[1] || PICK[el.getAttribute('data-fn-pick')]; if(!n || !(M[n] || FLAT[n])) return;
      var id = (el.closest('[data-crate], [data-job]') || el); id = h[0] + (id.getAttribute('data-crate') || id.getAttribute('data-job') || '') + n;
      var x = free[id] && free[id].shift(); if(x){ x.el = el; el.appendChild(x.c); LIST.push(x); return; }
      var c = d.createElement('canvas'); c.className = 'cu-holo is-' + n; c.setAttribute('aria-hidden', 'true'); el.appendChild(c);
      LIST.push({ c:c, el:el, sel:h[0], n:n, o:h[2], id:id, off:0, e:0, i:seed++ });
    });
  });
}
// une page changée est relue avant d'être affichée
var mo = w.MutationObserver ? new MutationObserver(function(L){
  for(var i = 0; i < L.length; i++){ var m = L[i], k, n; for(k = 0; k < m.addedNodes.length; k++){ n = m.addedNodes[k]; if(n.nodeType === 1 && !(n.classList && (n.classList.contains('cu-holo') || n.classList.contains('cu-npop')))){ scan(); mo.takeRecords(); return; } } }
}) : null;
var INK = null, PACE = root.classList.contains('cu-ovengine') ? 49 : 31;   // dans l'overlay, le jeu passe avant : 20 images/s

function inks(){ var cs = getComputedStyle(root); INK = { C:hx(cs.getPropertyValue('--l-c').trim() || '#2bff88').join(','), bg:cs.getPropertyValue('--l-bg0').trim() }; TW = null; if(look === 'neon'){ var A = hx(cs.getPropertyValue('--l-a').trim()), S = [206, 216, 232]; TW = [A, S]; INK.C = '170,180,200'; INK.bg = 'rgba(9, 11, 17, .94)'; } }
function draw(now){
  raf = requestAnimationFrame(draw); if(d.hidden || now - last < PACE) return;
  if(now > scanAt){ scanAt = now + (mo ? 1500 : 260); scan(); inks(); }
  var dt = Math.min(.1, (now - last) / 1000), C = INK.C, bg = INK.bg, t = (now - t0) / 1000, vis = 0; last = now;
  // toutes les mesures d'abord, les dessins ensuite : une seule mise en page par image
  var J = LIST.map(function(x){ var r = x.c.getBoundingClientRect(); return r.width < 4 || r.bottom < 0 || r.top > w.innerHeight || r.right < 0 || r.left > w.innerWidth || (x.c.checkVisibility && !x.c.checkVisibility({ visibilityProperty:true, opacityProperty:true })) ? null : [x.c.clientWidth, x.c.clientHeight]; });
  LIST.forEach(function(x, n){
    var z = J[n]; if(!z) return;
    var q = Math.min(2, Math.max(1, w.devicePixelRatio || 1)), W, H; if(z[0] * z[1] * q * q > 9e5) q = Math.sqrt(9e5 / (z[0] * z[1])); W = Math.round(z[0] * q); H = Math.round(z[1] * q); var o = x.o; if(x.done && x.done === W + C) return;
    if(x.c.width !== W || x.c.height !== H){ x.c.width = W; x.c.height = H; }
    if(born[x.id] == null) born[x.id] = now + (calm ? -1e5 : 90 * vis);   // les objets d'une même page se montent l'un après l'autre
    vis++;
    var g = x.c.getContext('2d'), b = Math.max(0, Math.min(1, (now - born[x.id]) / 1300)), over = !o.drag && x.el.matches(':hover') && x.el.closest('button, [role="button"]');
    x.e += ((over ? 1 : 0) - x.e) * .16; if(!calm && !(drag && drag.x === x)) x.off += dt * (o.sp || .3) * (1 - x.e * .5);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
    if(FLAT[x.n]) FLAT[x.n](g, W, H, calm ? 3 : t, look === 'bord' && x.n === 'tape' ? '18,20,15' : C, q, bg, b, x.el);
    else {
      solid(g, W, H, x.n, (o.y0 || .6) + x.off, C, q, bg, { w:o.w, s:o.s, y:o.cy, pad:o.pad, py:o.py, lw:o.lw, b:b, e:x.e });
      // de temps en temps, l'image décroche une fraction de seconde
      var gl = Math.sin(t * .7 + x.i * 2.1) * Math.sin(t * 2.3 + x.i); if(look === 'retro' && b >= 1 && gl > .93 && !calm) for(var i = 0; i < 3; i++){ var y = Math.random() * H, h = (6 + Math.random() * 22) * q; g.drawImage(x.c, 0, y, W, h, (Math.random() - .5) * 26 * q, y, W, h); }
    }
    if(calm) x.done = W + C;
  });
}
function start(){ inks(); if(on) return; on = true; scanAt = 0; if(mo && d.body) mo.observe(d.body, { childList:true, subtree:true }); raf = requestAnimationFrame(draw); }
function stop(){ on = false; cancelAnimationFrame(raf); if(mo) mo.disconnect(); LIST.forEach(function(x){ x.c.remove(); }); LIST = []; born = {}; }
d.addEventListener('pointerdown', function(e){ var c = e.target.closest && e.target.closest('.cu-holo'); if(!c) return; LIST.forEach(function(x){ if(x.c === c && x.o.drag){ drag = { x:x, p:e.clientX }; c.classList.add('is-drag'); e.preventDefault(); } }); });
w.addEventListener('pointermove', function(e){ if(drag){ drag.x.off += (e.clientX - drag.p) * .011; drag.p = e.clientX; } });
w.addEventListener('pointerup', function(){ if(drag){ drag.x.c.classList.remove('is-drag'); drag = null; } });
function sync(){ var k = w.CULook ? w.CULook.get().look : ''; if(k !== look) stop(); look = k; if(HOSTS[k]) start(); }
w.addEventListener('cu-look', sync); sync();
w.CUHolo = {
  // nouvelle page : les objets se remontent
  again:function(delay){ born = {}; LIST.forEach(function(x, i){ born[x.id] = performance.now() + (delay || 0) + 90 * i; }); },
  add:function(n, m, size, tilt){ M[n] = function(){ return m; }; delete cache[n]; SC[n] = size || .6; if(tilt != null) TILT[n] = tilt; },
  has:function(n){ return !!M[n]; }
};
})();
