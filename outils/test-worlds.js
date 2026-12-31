// node outils/test-worlds.js : relevés réels faits en jeu (5.0, 28/11 au 5/12/2026, publiés par le projet sc-nav de ByteCollective)
const W = require('../cu-worlds.js'), as = require('assert');
const M = (a, b) => W.path(a, b).m;
// un vaisseau posé, relu pendant 24 h : le point au sol ne doit pas bouger alors que l'astre a fait 9,7 tours
const P = [[1795891111.953, 6468736057.43836, -3795221161.769263, -69425.137692], [1795908566.962, 6468537659.475676, -3795020811.489474, -69426.000327], [1795968374.68, 6469026890.697721, -3793477111.726416, -69426.551723], [1795978109.133, 6468566413.705564, -3793793249.900956, -69430.334794]]
  .map(r => W.locate(r.slice(1), r[0] * 1000));
P.forEach(p => { as.equal(p.w, 'nyxi'); as(M(P[0], p) < 1500, 'écart ' + M(P[0], p)); as(Math.abs(p.al) < 1500); });
// un joueur debout dans l'angle d'un bâtiment, dont les fichiers du jeu donnent la place
const f = W.locate([6468883512.445232, -3793830384.288086, 662040.844492], 1796484039871), g = [736003.34, -141744.757, 662039.98], r = Math.hypot(...g);
const site = { w: 'nyxi', la: Math.asin(g[2] / r) * 180 / Math.PI, lo: Math.atan2(g[1], g[0]) * 180 / Math.PI };
as(M(f, site) < 100, 'écart au bâtiment ' + M(f, site));
// aller et retour, lecture du texte copié par le jeu, chemin
const t = 1796484039871, v = W.where(f, t), b = W.locate(v, t); as(M(f, b) < 1);
as.deepEqual(W.read('Coordinates: x:-18930439540.12 y:-2610058765.01 z:210.5'), [-18930439540.12, -2610058765.01, 210.5]); as.equal(W.read('bonjour'), null);
const a = { w: 'nyxi', la: 10, lo: 20, al: 0 }, n = W.move(a, 90, 5000), q = W.path(a, n); as(Math.abs(q.m - 5000) < 1 && Math.abs(q.brg - 90) < .1);
as(Math.abs(W.path(a, { w: 'nyxi', la: 11, lo: 20 }).brg) < .01); as(W.locate([1e12, 0, 0], t).space);
// coordonnées de la starmap du jeu : l'épave du Javelin de Daymar, relevée au sol par la communauté
const j = [102055, 267619, -70856], jr = Math.hypot(...j), J = { w: 'daymar', la: Math.asin(j[2] / jr) * 180 / Math.PI, lo: Math.atan2(j[1], j[0]) * 180 / Math.PI };
['-13.895°, 69.126°', '-13,895 ; 69,126', '13.895° S 69.126° E', 'Daymar -13.895 69.126', W.label(J, true)].forEach(s => as(M(J, W.coord(s, 'daymar')) < 5, s));
as.equal(W.coord('Pyro IV 1, 2', 'daymar').w, 'pyroiv'); ['bonjour 1 2', '95, 10', 'x:1 y:2 z:3'].forEach(s => as.equal(W.coord(s, 'daymar'), null)); as.equal(W.coord('1, 2'), null);
console.log('positions : ok · bâtiment à', Math.round(M(f, site)), 'm · vaisseau posé :', P.map(p => Math.round(M(P[0], p)) + ' m').join(', '));
