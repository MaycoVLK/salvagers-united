/* =====================================================================
   COURIERS UNITED · Les astres de Star Citizen, et où l'on se trouve dessus (site et overlay)
   Le jeu donne, avec /showlocation, une position dans le SYSTÈME : or les astres tournent (700 m par seconde à l'équateur de Nyx I).
   Pour en faire un point au sol il faut donc l'heure exacte où la position a été prise. Dans l'overlay, l'appli Windows la note
   à l'instant où le jeu copie la ligne ; sur le site, on ne connaît que l'heure du collage (d'où l'imprécision annoncée).
     CUWorlds.list                       : [{ id, n, s (système), x, y, z, r (rayon, m), p (heures par tour), a (décalage, degrés), seed }]
     CUWorlds.get(id)
     CUWorlds.read(texte)                : [x, y, z] ou null
     CUWorlds.coord(texte, astre)        : { w, la, lo } lu dans des coordonnées de la starmap du jeu (« -13.895°, 69.126° », « Daymar 13,895° S 69,126° E »), ou null
     CUWorlds.label(p, nom)              : l'inverse, écrit comme la starmap du jeu, avec le nom de l'astre si demandé
     CUWorlds.locate([x, y, z], ms)      : { w, la, lo, al } ; { space:true, w } loin de tout sol, w = astre le plus proche
     CUWorlds.where({ w, la, lo, al }, ms) : l'inverse, [x, y, z]
     CUWorlds.path(a, b)                 : { m, brg } distance au sol et cap (0 = nord, 90 = est)
     CUWorlds.move(p, cap, mètres)       : le point d'arrivée
     CUWorlds.oms(astre)                 : les six repères orbitaux OM-1 à OM-6 · CUWorlds.hop(p, lieux) : le meilleur saut quantique vers p · CUWorlds.croisiere(astre) : altitude des longs trajets (m) · CUWorlds.via(a, b) : le repère par lequel passer quand la planète cache b
     CUWorlds.hour(p, ms)                : heure solaire locale (0 à 24) · CUWorlds.sun(p, ms) : { day, m } minutes avant que ça change
     CUWorlds.now() / skew(ms, rtt) / sync(f) : heure du serveur (l'horloge d'un PC se trompe parfois de plusieurs secondes)
   Sources des mesures : relevés de la communauté (starmap.space, sc-nav de ByteCollective pour Nyx I, Star-Citizen-Navigation de Valalol).
   À revérifier quand CIG déplace ou redimensionne un astre : node outils/test-worlds.js
   ===================================================================== */
(function(root){
  'use strict';
  var EPOCH = Date.UTC(2020, 0, 1), D = Math.PI / 180, skew = 0;
  var RAW = [
    ['nyxi', 'Nyx I', 'Nyx', 6469339219.8, -3794425469.2, 0, 1000000, 2.48, 117.37875],
    ['hurston', 'Hurston', 'Stanton', 12850457093, 0, 0, 1000000, 2.48000002, 117.48148],
    ['arial', 'Arial', 'Stanton', 12892673308, -31476128, 0, 344500, 5.51000023, 23.73835],
    ['aberdeen', 'Aberdeen', 'Stanton', 12905757636, 40955550, 0, 274000, 2.5999999, 288.9812],
    ['magda', 'Magda', 'Stanton', 12792686359, -74464581, 0, 340830, 1.94000006, 207.21682],
    ['ita', 'Ita', 'Stanton', 12830194716, 114913608, 0, 325000, 4.8499999, 233.81845],
    ['crusader', 'Crusader', 'Stanton', -18962176000, -2664960000, 0, 7450000, 5.0999999, 242.31134],
    ['cellin', 'Cellin', 'Stanton', -18987611119, -2709009661, 0, 260000, 4.44999981, 30.53055],
    ['daymar', 'Daymar', 'Stanton', -18930539540, -2610158765, 0, 295000, 2.48000002, 117.48225],
    ['yela', 'Yela', 'Stanton', -19022916799, -2613996152, 0, 313000, 1.8200005, 1.83177],
    ['arccorp', 'ArcCorp', 'Stanton', 18587664740, -22151916920, 0, 800000, 3.1099999, 178.71797],
    ['lyria', 'Lyria', 'Stanton', 18703607170, -22121650134, 0, 223000, 6.42999983, 175.38341],
    ['wala', 'Wala', 'Stanton', 18379649310, -22000466768, 0, 283000, 6.32000017, 24.84139],
    ['microtech', 'microTech', 'Stanton', 22462085252, 37185744964, 0, 1000000, 4.11999999, 221.62093],
    ['calliope', 'Calliope', 'Stanton', 22398369308, 37168840679, 0, 240000, 4.59000015, 204.33502],
    ['clio', 'Clio', 'Stanton', 22476728221, 37091020074, 0, 337170, 3.25, 15.4201],
    ['euterpe', 'Euterpe', 'Stanton', 22488109736, 37081123565, 0, 213000, 4.28000021, 162.55387],
    ['pyroi', 'Pyro I', 'Pyro', -7920920853, -2386976476.4, 0, 411700, 2.4200001, 346.83225],
    ['monox', 'Monox', 'Pyro', 6057267168.1, -8724931116.6, 0, 529500, 3.1099999, 178.71904],
    ['bloom', 'Bloom', 'Pyro', -16103894579.6, 7587938798.8, 0, 413900, 5.0300002, 199.58337],
    ['pyroiv', 'Pyro IV', 'Pyro', -3704137543.7, -43071659310.9, 0, 321400, 4.0900002, 203.36183],
    ['pyrov', 'Pyro V', 'Pyro', -3912426734.5, -42758732597.6, 0, 7812300, 5.0999999, 260.16524],
    ['ignis', 'Ignis', 'Pyro', -3965335404.7, -42774798744.9, 0, 393170, 3.4400001, 340.61587],
    ['vatra', 'Vatra', 'Pyro', -3889837194.4, -42688068412.1, 0, 365810, 3.4200001, 320.6521],
    ['adir', 'Adir', 'Pyro', -3815641311.4, -42729093564, 0, 431000, 2.3699999, 281.86974],
    ['fairo', 'Fairo', 'Pyro', -3946435046.9, -42879838720.2, 0, 392240, 5.0799999, 354.57656],
    ['fuego', 'Fuego', 'Pyro', -3780112370.1, -42827196064.9, 0, 465670, 0, 255.3318],
    ['vuur', 'Vuur', 'Pyro', -4049992263.4, -42648947302.3, 0, 452830, 5.1599998, 112.7668],
    ['terminus', 'Terminus', 'Pyro', -48118273944.4, 48503131770.8, 0, 285000, 2.8699999, 126.30462]
  ];
  var list = RAW.map(function(r){ var h = 7; for(var i = 0; i < r[0].length; i++) h = (h * 31 + r[0].charCodeAt(i)) % 9973; return { id:r[0], n:r[1], s:r[2], x:r[3], y:r[4], z:r[5], r:r[6], p:r[7], a:r[8], seed:1 + h % 97 / 7 }; }), by = {};
  list.forEach(function(o){ by[o.id] = o; });
  function mod(a, n){ return ((a % n) + n) % n; }
  function now(){ return Date.now() + skew; }
  // l'écart avec l'horloge du serveur ; rtt = durée de l'aller-retour qui l'a mesuré : on garde la mesure la plus rapide, donc la plus juste
  var best = 1e9, bestAt = 0;
  function skewed(ms, rtt){ if(ms != null){ var q = rtt == null ? 1e8 : rtt, n = Date.now(); if(q <= best || n - bestAt > 12e5){ skew = ms; best = q; bestAt = n; } } return skew; }
  // cinq mesures de suite. Un dixième de seconde d'erreur, c'est 70 m à l'équateur de Nyx I. ask() → l'heure du serveur en ms, ou rien
  var syncing = null;
  function sync(ask){ if(syncing || Date.now() - bestAt < 3e5 && best < 200) return syncing || Promise.resolve(); var i = 0; return syncing = (function go(){ var t = Date.now(); return Promise.resolve(ask()).then(function(ms){ var n = Date.now(); if(ms > 1e12) skewed(Math.round(ms - (t + n) / 2), n - t); else i = 9; return ++i < 5 ? go() : null; }, function(){}); })().then(function(){ syncing = null; }); }
  function spin(o, t){ return o.p ? mod((t - EPOCH) / 36e5 / o.p * 360 + o.a, 360) : o.a; }
  function read(s){
    var m = String(s || '').match(/x\s*[:=]\s*(-?[\d.,]+(?:e[+-]?\d+)?)[\s,;]+y\s*[:=]\s*(-?[\d.,]+(?:e[+-]?\d+)?)[\s,;]+z\s*[:=]\s*(-?[\d.,]+(?:e[+-]?\d+)?)/i); if(!m) return null;
    var v = [m[1], m[2], m[3]].map(function(q){ q = q.replace(/[.,]$/, ''); return +(q.indexOf('.') === -1 ? q.replace(',', '.') : q.replace(/,/g, '')); }); return v.every(isFinite) ? v : null;
  }
  /* la starmap du jeu compte ses latitudes et longitudes exactement comme nous : l'épave du Javelin de Daymar y est à -13.895°, 69.126°,
     et sa position mesurée au sol donne les mêmes chiffres. Pas besoin de l'heure : ces coordonnées tournent avec l'astre. */
  function coord(s, w0){
    s = String(s || '').slice(0, 200).replace(/[\u2212\u2013\u2014]/g, '-').replace(/[\u00a0\u202f]/g, ' '); var w = by[w0], low = s.toLowerCase();
    list.slice().sort(function(a, b){ return b.n.length - a.n.length; }).some(function(o){ var i = low.search(new RegExp('(^|[^a-z])' + o.n.toLowerCase() + '(?![a-z])')); if(i < 0) return false; w = o; i = low.indexOf(o.n.toLowerCase(), i); s = s.slice(0, i) + ' ' + s.slice(i + o.n.length); return true; });
    s = s.replace(/\b(latitude|longitude|lat|long?|coordinates|coordonn\u00e9es)\b/gi, ' ');
    var m = s.match(/^[\s:;,()\[\]]*([NS])?\s*([-+]?\d{1,3}(?:[.,]\d+)?)\s*\u00b0?\s*([NS])?[\s:;,|/]+([EWO])?\s*([-+]?\d{1,3}(?:[.,]\d+)?)\s*\u00b0?\s*([EWO])?[\s:;,.()\[\]]*$/i); if(!m || !w) return null;
    var la = +m[2].replace(',', '.'), lo = +m[5].replace(',', '.'), a = (m[1] || m[3] || '').toUpperCase(), b = (m[4] || m[6] || '').toUpperCase(); if(a === 'S') la = -Math.abs(la); if(b === 'W' || b === 'O') lo = -Math.abs(lo);
    return Math.abs(la) > 90 || Math.abs(lo) > 360 ? null : { w:w.id, la:la, lo:mod(lo + 180, 360) - 180 };
  }
  function label(p, nom){ return (nom ? by[p.w].n + ' ' : '') + p.la.toFixed(3) + '\u00b0, ' + p.lo.toFixed(3) + '\u00b0'; }
  function locate(v, t){
    var best = null, k = 1e99; list.forEach(function(o){ var q = Math.hypot(v[0] - o.x, v[1] - o.y, v[2] - o.z), e = q / o.r; if(e < k){ k = e; best = o; best.__d = q; } });
    if(k > 1.45 || k < .5) return { space:true, w:best.id };
    var d = best.__d; return { w:best.id, la:Math.asin((v[2] - best.z) / d) / D, lo:mod(Math.atan2(v[1] - best.y, v[0] - best.x) / D - spin(best, t == null ? now() : t) + 180, 360) - 180, al:Math.round(d - best.r) };
  }
  function where(p, t){ var o = by[p.w], r = o.r + (p.al || 0), a = p.la * D, b = (p.lo + spin(o, t == null ? now() : t)) * D; return [o.x + r * Math.cos(a) * Math.cos(b), o.y + r * Math.cos(a) * Math.sin(b), o.z + r * Math.sin(a)]; }
  function path(a, b){
    var o = by[b.w], p = a.la * D, q = b.la * D, l = (b.lo - a.lo) * D, h = Math.pow(Math.sin((q - p) / 2), 2) + Math.cos(p) * Math.cos(q) * Math.pow(Math.sin(l / 2), 2);
    return { m:2 * o.r * Math.asin(Math.min(1, Math.sqrt(h))), brg:mod(Math.atan2(Math.sin(l) * Math.cos(q), Math.cos(p) * Math.sin(q) - Math.sin(p) * Math.cos(q) * Math.cos(l)) / D, 360) };
  }
  function move(p, brg, m){ var o = by[p.w], d = m / o.r, a = p.la * D, b = brg * D, q = Math.asin(Math.sin(a) * Math.cos(d) + Math.cos(a) * Math.sin(d) * Math.cos(b)), l = Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(a), Math.cos(d) - Math.sin(a) * Math.sin(q)); return { w:p.w, la:q / D, lo:mod(p.lo + l / D + 180, 360) - 180, al:p.al }; }
  /* les repères orbitaux du jeu : OM-1 au-dessus du pôle nord, OM-2 du pôle sud, les quatre autres au-dessus de l'équateur, et ils tournent avec l'astre.
     Leur altitude : 45 % du rayon, à 3 % près d'un astre à l'autre. On n'annonce donc qu'une distance arrondie. */
  var OM = [['OM-1', 90, 0], ['OM-2', -90, 0], ['OM-3', 0, 90], ['OM-4', 0, -90], ['OM-5', 0, 0], ['OM-6', 0, 180]];
  function oms(w){ var o = by[w]; return o ? OM.map(function(m){ return { n:m[0], w:w, la:m[1], lo:m[2], al:Math.round(o.r * .455), om:1 }; }) : []; }
  function chord(a, b){ var R = by[a.w].r, p = R + (a.al || 0), q = R + (b.al || 0); return Math.sqrt(Math.max(0, p * p + q * q - 2 * p * q * Math.cos(path(a, b).m / R))); }
  // où sauter pour finir au plus près de p : un repère orbital, ou un point quantum / une station déjà notés sur le même astre → { n, om, id, m distance qui reste, brg cap (absent depuis un pôle) }
  function hop(p, places){
    if(!by[p.w]) return null; var b = null;
    oms(p.w).concat((places || []).filter(function(x){ return x.w === p.w && x.id !== p.id && (x.k === 'qt' || x.k === 'station') && !(x.a && x.a.approx); })).forEach(function(m){ var d = chord(m, p); if(!b || d < b.m) b = { n:m.n, om:m.om || 0, id:m.id || null, m:d, la:m.la, lo:m.lo, w:m.w, brg:Math.abs(m.la) > 89 ? null : path(m, p).brg }; });
    return b;
  }
  // épaisseur de l'air, en km : au-dessus, un vaisseau n'est plus freiné. croisiere(w) : l'altitude où le GPS fait voler les longs trajets, 30 km au plus (demande de Victor)
  var AIR = { nyxi:80, hurston:80, arccorp:80, microtech:32, arial:13, aberdeen:20, magda:7, ita:4.5, cellin:11, daymar:5, yela:6, lyria:10, wala:32, calliope:10, clio:12, euterpe:12, pyroi:38, monox:30, bloom:48, pyroiv:30, ignis:25, vatra:20, adir:20, fairo:30, fuego:37, vuur:60, terminus:32 };
  function croisiere(w){ return Math.min(30, (AIR[w] || 29) + 1) * 1000; }
  // vu(a, b) : la planète ne cache pas b depuis a. via(a, b) : le repère orbital d'où b est visible, et visible depuis a ; null si le saut direct est dégagé, ou s'il n'y en a pas
  function vu(a, b){ var R = by[a.w].r, h = function(p){ return Math.acos(Math.min(1, R / (R + Math.max(0, p.al || 0)))); }; return path(a, b).m / R <= h(a) + h(b) + .02; }
  function via(a, b){ if(vu(a, b)) return null; var o = oms(a.w).filter(function(m){ return vu(a, m) && vu(m, b); }).sort(function(x, y){ return chord(x, b) - chord(y, b); })[0]; return o ? o.n : null; }
  // l'étoile est au centre du système : longitude où il est midi
  function noon(o, t){ return mod(Math.atan2(-o.y, -o.x) / D - spin(o, t) + 180, 360) - 180; }
  function hour(p, t){ return mod(12 + (p.lo - noon(by[p.w], t == null ? now() : t)) / 15, 24); }
  function sun(p, t){ var o = by[p.w], h = hour(p, t), day = h >= 6 && h < 18; return { day:day, m:o.p ? Math.max(1, Math.round((day ? 18 - h : mod(6 - h, 24)) / 24 * o.p * 60)) : null }; }
  // types de lieux : nom et pictogramme, pour la Map du site et le guidage de l'overlay
  var KINDS = {
    zone:{ fr:'Zone', en:'Zone', p:'M4 8l7-5 9 4 1 9-8 5-9-4zM9 10h6v5H9z' },
    camp:{ fr:'Camp', en:'Camp', p:'M2 20h20M12 5L4 20M12 5l8 15M12 5l2-2M12 5l-2-2M12 13l-3 7M12 13l3 7' }, cave:{ fr:'Grotte', en:'Cave', p:'M2 20h20M4 20c0-10 4-15 8-15s8 5 8 15M9 20c0-5 1-7 3-7s3 2 3 7' },
    ore:{ fr:'Gisement', en:'Deposit', p:'M12 3l6 6-6 12L6 9zM6 9h12M12 3v18' }, wreck:{ fr:'Épave', en:'Wreck', p:'M3 17l7-3 2-7 3 6 6 1-5 4H8zM3 21h18' },
    post:{ fr:'Avant-poste', en:'Outpost', p:'M4 21V10l8-6 8 6v11M2 21h20M10 21v-6h4v6' }, land:{ fr:'Zone de pose', en:'Landing spot', p:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5M12 8v8M8.500 12.500L12 16l3.500-3.500' },
    view:{ fr:'Panorama', en:'Viewpoint', p:'M2 12c5-8 15-8 20 0-5 8-15 8-20 0zM12 9a3 3 0 1 1-.1 0' }, danger:{ fr:'Danger', en:'Danger', p:'M12 3l10 18H2zM12 10v5M12 18v.200' },
    qt:{ fr:'Point quantum', en:'Quantum marker', p:'M12 2v6M12 16v6M2 12h6M16 12h6M12 9.500a2.500 2.500 0 1 1-.1 0M5.500 5.500l2 2M16.500 16.500l2 2M18.500 5.500l-2 2M7.500 16.500l-2 2' }, station:{ fr:'Station', en:'Station', p:'M12 2v20M9 6h6v12H9zM2 9h4v6H2zM18 9h4v6h-4zM6 12h3M15 12h3' },
    bunker:{ fr:'Bunker', en:'Bunker', p:'M2 20h20M4 20v-6l4-5h8l4 5v6M9 20v-5h6v5M8 9V5h8v4' }, meet:{ fr:'Rendez-vous', en:'Meeting point', p:'M6 22V3M6 4h13l-3 4.500 3 4.500H6' }
  };
  root.CUWorlds = { list:list, kinds:KINDS, get:function(id){ return by[id]; }, read:read, coord:coord, label:label, locate:locate, where:where, path:path, move:move, oms:oms, hop:hop, via:via, croisiere:croisiere, chord:chord, noon:noon, hour:hour, sun:sun, now:now, skew:skewed, sync:sync };
  if(typeof module !== 'undefined') module.exports = root.CUWorlds;
})(typeof window !== 'undefined' ? window : globalThis);
