/* =====================================================================
   COURIERS UNITED · Les biomes de la Map (prototype validé par Victor le 01/01/2027)
   Un interrupteur sous le nom de la planète : les points du globe prennent la couleur de leur zone, la légende la nomme.
   Survoler une ligne n'allume qu'elle ; un clic la garde et tourne l'astre vers sa plus grande étendue ; un second clic (ou Échap) rend tout.
   Les zones viennent du climat du jeu (température, humidité) et de son sol, calculées par nos soins : relief/b-<astre>.png (gris = numéro x 16 + 8).
   Aucune donnée du jeu dans ce dépôt, aucune position de joueur ici.
     CUBiomes.at(astre, la, lo) → Promise du biome (celui du formulaire « Noter un lieu ») ou ''
     B = CUBiomes.create({ TR, L, esc }) : B.html() · B.ouvert() · B.world(id) · B.click(x) · B.frame() → nom sous la souris · B.paint()
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document;
// zone : français, anglais, couleur, biome du formulaire (vide = le joueur choisit)
var Z = {
    glace:['Glace et neige', 'Ice and snow', '#e9f3fa', 'arctic'],
    sapin:['Forêt enneigée', 'Snowy forest', '#78afcb', 'arctic'],
    toundra:['Toundra', 'Tundra', '#a98f62', 'arctic'],
    prairie:['Prairie', 'Grassland', '#a8c256', 'prairie'],
    foret:['Forêt', 'Forest', '#3f8f4f', 'forest'],
    obsi:['Obsidienne', 'Obsidian', '#7c6f9c', 'volcan'],
    desert:['Désert', 'Desert', '#e6b877', 'desert'],
    savane:['Savane', 'Savanna', '#9aa83c', 'prairie'],
    boise:['Savane boisée', 'Wooded savanna', '#3f8f4f', 'forest'],
    acide:['Zone acide', 'Acid land', '#d8e05a', ''],
    mort:['Terres mortes', 'Dead land', '#8d8378', ''],
    mine:['Zone minière', 'Mining land', '#c77a4b', ''],
    dech:['Décharge', 'Scrapyard', '#b0586a', ''],
    roche:['Roche', 'Rock', '#b08a76', ''],
    sombre:['Sable sombre', 'Dark sand', '#7b7488', 'desert'],
    sable:['Sable clair', 'Light sand', '#d9c39a', 'desert'],
    mousse:['Mousse jaune', 'Yellow moss', '#e6b422', ''],
    volcan:['Volcanique', 'Volcanic', '#d2553d', 'volcan'],
    sel:['Plaine de sel', 'Salt flat', '#f1ece0', ''],
    dune:['Dunes', 'Dunes', '#d98a72', 'desert'],
    brun:['Sol brun', 'Brown soil', '#a87652', ''],
    steppe:['Steppe', 'Steppe', '#a58f3a', 'prairie'],
    humide:['Prairie humide', 'Wet grassland', '#62b58a', 'prairie'],
    tropic:['Côte tropicale', 'Tropical coast', '#2fa37c', 'beach'],
    geyser:['Champ de geysers', 'Geyser field', '#6fb3a6', ''],
    cristal:['Cristaux', 'Crystals', '#8fb7e8', ''],
    rouge:['Sol rouge', 'Red soil', '#c0563f', ''],
    orange:['Sol orange', 'Orange soil', '#e08a45', ''],
    jaune:['Sol jaune', 'Yellow soil', '#e3bd55', ''],
    bleu:['Sol bleu', 'Blue soil', '#6f9fd0', ''],
    beige:['Sol beige', 'Beige soil', '#dcc09a', ''],
    clair:['Sol clair', 'Light soil', '#e4ddd0', ''],
    noir:['Sol sombre', 'Dark soil', '#716b7c', ''],
    gris:['Sol gris', 'Grey soil', '#a3a5ad', ''],
    bdes:['Désert brun', 'Brown desert', '#a87652', 'desert']
  },
  // astre : [zone, part des terres en %, latitude, longitude de sa plus grande étendue]
  A = {
    nyxi:[['prairie',46,-21,278],['humide',27,-48,302],['foret',13,-49,244],['steppe',9.3,-4,140],['desert',4.3,-9,237],['tropic',1.3,49,258],['glace',0.3,-65,278]],
    hurston:[['desert',52,-38,308],['mort',14,-26,76],['acide',11,-4,105],['dech',10,50,105],['savane',9.8,-69,203],['mine',1.8,-55,9],['boise',0.8,69,219]],
    arial:[['rouge',42,-69,234],['gris',29,69,240],['orange',20,13,50],['jaune',6.9,69,140],['clair',1.4,49,174]],
    aberdeen:[['brun',53,69,73],['noir',21,-15,143],['clair',17,4,26],['orange',9.0,-63,191]],
    magda:[['rouge',84,10,321],['bleu',9.0,65,337],['brun',3.6,69,151],['beige',3.2,-10,279]],
    ita:[['rouge',43,-69,10],['gris',22,41,35],['noir',22,12,97],['beige',11,-24,244],['brun',2.2,-5,44]],
    cellin:[['clair',50,-19,44],['gris',26,-69,268],['geyser',21,41,142],['volcan',3.4,-69,66]],
    daymar:[['desert',38,21,129],['bdes',34,-12,246],['dune',19,-69,16],['sel',8.2,-60,171]],
    yela:[['gris',66,-46,152],['glace',34,-69,218]],
    lyria:[['gris',36,-1,145],['bleu',26,-28,272],['glace',19,69,306],['clair',19,47,331]],
    wala:[['volcan',54,-69,206],['toundra',25,4,210],['desert',11,22,293],['cristal',10,40,313]],
    microtech:[['sapin',60,48,333],['toundra',17,0,209],['prairie',9.5,7,127],['glace',8.0,-67,299],['obsi',3.8,-69,352],['foret',1.6,0,25]],
    calliope:[['gris',34,-10,85],['obsi',30,-58,44],['glace',30,-54,320],['brun',5.6,-1,114]],
    clio:[['gris',51,-47,153],['glace',36,58,4],['beige',12,-14,213]],
    euterpe:[['noir',51,-69,221],['glace',49,66,315]],
    pyroi:[['roche',54,2,191],['volcan',46,-54,18]],
    monox:[['prairie',55,53,22],['savane',18,-18,31],['desert',11,-2,314],['acide',8.7,48,330],['mine',6.9,-69,275]],
    bloom:[['sombre',41,36,327],['mousse',19,2,269],['glace',16,-69,209],['roche',15,31,215],['prairie',5.3,4,207],['sable',4.4,-52,282]],
    pyroiv:[['prairie',45,51,235],['beige',28,20,164],['roche',15,2,222],['volcan',7.3,-1,257],['desert',2.9,62,59],['clair',2.0,5,191]],
    ignis:[['orange',30,0,223],['noir',29,-69,2],['brun',28,0,48],['jaune',12,27,330],['bleu',1.5,69,231]],
    vatra:[['gris',35,1,224],['roche',26,-69,260],['noir',19,69,221],['clair',8.4,54,237],['rouge',8.1,1,195],['orange',3.5,-69,214]],
    adir:[['gris',96,69,0],['noir',1.2,26,215],['rouge',1.1,20,28],['obsi',1.1,21,245],['prairie',0.4,28,228]],
    fairo:[['volcan',47,-69,324],['rouge',22,-12,87],['clair',18,-1,257],['noir',13,38,153]],
    fuego:[['acide',62,13,34],['desert',22,-10,144],['volcan',16,-69,276]],
    vuur:[['roche',72,-14,14],['volcan',28,-63,220]],
    terminus:[['clair',54,28,123],['gris',38,61,351],['brun',4.9,-43,255],['rouge',3.1,-24,337]]
  };
var TX = { fr:{ b:'Biomes', k:'Biomes de {n}' }, en:{ b:'Biomes', k:'Biomes of {n}' } };
function src(id){ return '/relief/b-' + id + '.png?v=1'; }
var memo = {};
function carte(id){ return memo[id] || (memo[id] = new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ var c = d.createElement('canvas'), x; c.width = i.width; c.height = i.height; x = c.getContext('2d', { willReadFrequently:true }); x.drawImage(i, 0, 0); ok({ w:i.width, h:i.height, d:x.getImageData(0, 0, i.width, i.height).data }); }; i.onerror = function(){ delete memo[id]; no(Error('biomes')); }; i.src = src(id); })); }
function at(id, la, lo){
  if(!A[id] || !isFinite(la) || !isFinite(lo)) return Promise.resolve('');
  return carte(id).then(function(m){ var u = ((lo % 360) + 360) % 360 / 360, k = m.d[(Math.min(m.h - 1, Math.floor((.5 - la / 180) * m.h)) * m.w + Math.min(m.w - 1, Math.floor(u * m.w))) * 4] >> 4, z = A[id][k]; return z ? Z[z[0]][3] : ''; }, function(){ return ''; });
}
function create(o){
  var on = false, id = null, un = -1, vu = -2, mono = false; try{ on = localStorage.getItem('cu-map-bio') === '1'; }catch(e){}
  function t(){ return TX[o.L()]; } function box(){ return d.querySelector('.pm-map.is-tr .tr-bio'); } function nom(k){ return Z[A[id][k][0]][o.L() === 'en' ? 1 : 0]; }
  // une seule encre (Rétro vert, ambre, blanc) : des niveaux bien séparés, d'une zone à la suivante, à la place des couleurs
  function cols(){ var l = A[id]; mono = o.TR.tons().TE[3] > 0; return l.map(function(z, i){ if(!mono) return Z[z[0]][2]; var v = Math.round(255 * [1, .32, .68, .18, .84, .5, .26][i % 7]).toString(16); return '#' + v + v + v; }); }
  function past(c, col){ var x = c.getContext('2d'), s = 7, i, a, r; function h(){ return (s = s * 16807 % 2147483647) / 2147483647; } c.width = 60; c.height = 44; x.fillStyle = mono ? getComputedStyle(c).color : col; var k = mono ? .2 + .8 * parseInt(col.slice(1, 3), 16) / 255 : 1; for(i = 0; i < 70; i++){ a = h() * 6.2832; r = Math.sqrt(h()); x.globalAlpha = (.6 + .4 * h()) * k; x.beginPath(); x.arc(30 + Math.cos(a) * r * 26, 22 + Math.sin(a) * r * 18, 1.6 + h() * 1.7, 0, 7); x.fill(); } }
  function html(){ return '<div class="tr-bio" hidden></div>'; }
  function draw(){
    var b = box(); if(!b) return; var l = A[id]; b.hidden = !l; if(!l) return;
    b.innerHTML = '<button type="button" class="tb-sw" role="switch" aria-checked="' + on + '" data-pm="bm:sw"><i aria-hidden="true"></i>' + t().b + '</button>' + (on ? '<ul aria-label="' + o.esc(t().k.replace('{n}', w.CUWorlds.get(id).n)) + '">' + l.map(function(z, i){ return '<li style="--i:' + i + '"><button type="button" data-pm="bm:' + i + '" data-bm="' + i + '" aria-pressed="false"><canvas aria-hidden="true"></canvas><span>' + o.esc(nom(i)) + '</span><b>' + (z[1] < 1 ? '< 1' : Math.round(z[1])) + ' %</b></button></li>'; }).join('') + '</ul>' : '');
    if(on){ var c = cols(); [].forEach.call(b.querySelectorAll('canvas'), function(x, i){ past(x, c[i]); });
      [].forEach.call(b.querySelectorAll('[data-bm]'), function(x, i){ x.addEventListener('pointerenter', function(e){ if(e.pointerType !== 'touch' && un < 0) o.TR.seul(i); }); x.addEventListener('pointerleave', function(){ if(un < 0) o.TR.seul(-1); }); }); }
    vu = -2;
  }
  function teinte(){ if(on && A[id]) o.TR.biomes(src(id), cols()); else o.TR.biomes(null); }
  function garde(k){ un = k; o.TR.seul(k); var b = box(); if(b){ b.classList.toggle('is-un', k >= 0); [].forEach.call(b.querySelectorAll('[data-bm]'), function(x, i){ x.setAttribute('aria-pressed', String(i === k)); }); } if(k >= 0){ var z = A[id][k]; o.TR.aim(Math.max(-60, Math.min(60, z[2])), z[3], 3); } else o.TR.free(); }
  d.addEventListener('keydown', function(e){ var m = d.querySelector('.pm-map.is-tr'); if(e.key === 'Escape' && un >= 0 && m && (d.activeElement === d.body || m.contains(d.activeElement))) garde(-1); });
  return {
    html:html, ouvert:function(){ return on && !!A[id]; },
    world:function(x){ var b = box(); if(id === x){ if(b && !b.firstChild) { un = -1; b.classList.remove('is-un'); draw(); if(on) o.TR.seul(-1); } return; } id = x; un = -1; if(b) b.classList.remove('is-un'); draw(); teinte(); },
    click:function(x){ if(x === 'sw'){ on = !on; un = -1; try{ localStorage.setItem('cu-map-bio', on ? '1' : '0'); }catch(e){} var b = box(); b.classList.remove('is-un'); draw(); teinte(); b.querySelector('.tb-sw').focus({ preventScroll:true }); if(!on) o.TR.free(); } else garde(un === +x ? -1 : +x); },
    // le nom de la zone sous la souris, et sa ligne dans la légende
    frame:function(){ var s = on && A[id] ? o.TR.sous() : null, k = s && A[id][s.b] ? s.b : -1, b; if(k !== vu){ vu = k; if((b = box())) [].forEach.call(b.querySelectorAll('[data-bm]'), function(x, i){ x.classList.toggle('is-vu', i === k); }); } return k < 0 ? '' : nom(k); },
    paint:function(){ if(!id) return; draw(); teinte(); }
  };
}
w.CUBiomes = { at:at, create:create };
})();
