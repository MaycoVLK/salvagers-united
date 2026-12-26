/* =====================================================================
   COURIERS UNITED · CULook, les styles du site au choix du joueur (site + overlay)
   ---------------------------------------------------------------------
   Quatre styles : '' = Terminal (d'origine), 'neon', 'bord' (Matériel de bord, qui a remplacé Casse), 'retro'. Chacun a ses palettes.
   Un style change les couleurs, le fond, la matière des encarts et des boutons, la typo et les animations.
   JAMAIS la construction des pages : même menu, mêmes écrans, mêmes gestes. Rendu : cu-looks.css (html[data-look][data-pal]).

   Chargé en tête de page, avant les styles : pas de flash. Partagé par index.html et overlay.html.
   Mémoire : localStorage « cu-look » = 'style:palette' (événement storage : le site affiché dans l'overlay et l'overlay se suivent)
             et profiles.ui_look (même valeur) : le choix suit le joueur du navigateur à l'overlay, en direct.
   Cinquième style, « le thème de mon organisation » : 'org:'. Le chef part d'un des quatre styles et choisit ses couleurs (cu-org.js) ;
             palette « org », calculée ici et posée dans <style id="cuOrgPal">. Gardé dans localStorage « cu-org-theme » (pas de flash, et l'overlay suit).
   CULook.get() → { look (style de base), pal, org, sig } · CULook.set(look, pal) · CULook.sync(profil, enregistrer) · CULook.turn() = transition de page
   CULook.frame(ctx, W, H, t, fixe) = fond animé (appelé par le ciel de cu-q.js, 30 images/s)
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, root = d.documentElement, KEY = 'cu-look';
  // c = les trois couleurs montrées dans le choix (fond, accent, second)
  var LOOKS = [
    { k:'', fr:'Terminal', en:'Terminal', pals:[
      { k:'', fr:'Ambre', en:'Amber', c:['#14110d', '#ffa43a', '#eef0ea'] }, { k:'cobalt', fr:'Cobalt', en:'Cobalt', c:['#0c1017', '#4d8dff', '#eef0ea'] },
      { k:'radar', fr:'Radar', en:'Radar', c:['#10130c', '#b8f24a', '#eef0ea'] }, { k:'soleil', fr:'Soleil', en:'Sun', c:['#14130b', '#ffd43b', '#eef0ea'] }] },
    { k:'neon', fr:'Néon', en:'Neon', pals:[
      { k:'area18', fr:'Crépuscule', en:'Dusk', c:['#0b0322', '#ff2e97', '#22e6ff'] }, { k:'miami', fr:'Miami', en:'Miami', c:['#03142b', '#ff5f7e', '#2ff5d8'] },
      { k:'acide', fr:'Toxique', en:'Toxic', c:['#04130f', '#9dff2e', '#ff4fe0'] }, { k:'elec', fr:'Électrique', en:'Electric', c:['#050824', '#6d7dff', '#ffd93c'] }] },
    { k:'bord', fr:'Matériel de bord', en:'Ship hardware', s:{ fr:'Bord', en:'Hardware' }, pals:[
      { k:'navette', fr:'Navette', en:'Shuttle', c:['#dcd1c1', '#fd6904', '#b5b6b2'] }, { k:'secours', fr:'Secours', en:'Rescue', c:['#c3cbc4', '#d97135', '#adbc95'] },
      { k:'nuit', fr:'Nuit', en:'Night', c:['#5a5b57', '#e2aa26', '#a5b4b0'] }] },
    { k:'retro', fr:'Rétro', en:'Retro', pals:[
      { k:'vert', fr:'Vert', en:'Green', c:['#04140b', '#2bff88', '#1a8f50'] }, { k:'ambre', fr:'Ambre', en:'Amber', c:['#140c03', '#ffb13d', '#94651f'] },
      { k:'glacier', fr:'Glacier', en:'Ice', c:['#050e14', '#a6e9ff', '#5c8595'] }] }
  ];
  // couleurs à choisir pour un thème d'organisation : autant que le style de base en demande
  var ASK = {
    '':[{ fr:'Couleur', en:'Colour' }], retro:[{ fr:'Couleur', en:'Colour' }],
    neon:[{ fr:'Principale', en:'Main' }, { fr:'Seconde', en:'Second' }, { fr:'Ciel', en:'Sky' }],
    bord:[{ fr:'Coque', en:'Hull' }, { fr:'Touches', en:'Keys' }, { fr:'Écrans', en:'Screens' }]
  };
  var START = { '':['#ffa43a'], retro:['#2bff88'], neon:['#ff2e97', '#22e6ff', '#2a0b6e'], bord:['#dcd1c1', '#fd6904', '#b5b6b2'] };
  function find(a, k){ for(var i = 0; i < a.length; i++) if(a[i].k === k) return a[i]; return null; }
  function parse(v){
    var p = String(v == null ? '' : v).replace(/^casse:.*/, 'bord:').split(':'), L = find(LOOKS, p[0]) || LOOKS[0];
    return { look:L.k, pal:(find(L.pals, p[1] || '') || L.pals[0]).k };
  }
  function str(o){ return o.look + ':' + o.pal; }
  function mineOf(){ return /^org:/.test(want || '') ? own() : parse(want); }
  function kept(){ return /^org:/.test(want || '') ? 'org:' : str(parse(want)); }   // le choix du joueur, tel qu'on le garde (jamais un essai en cours)

  /* ---------- thème d'organisation ---------- */
  var TK = 'cu-org-theme', OWN = KEY + ':own', TH = null, TRY = null;   // TH = celui de mon organisation · TRY = essai en cours (rien n'est enregistré)
  function okTheme(o){ return o && ASK[o.b] && Array.isArray(o.c) && o.c.length === ASK[o.b].length && o.c.every(function(x){ return /^#[0-9a-f]{6}$/.test(x); }) ? o : null; }
  function readTheme(){ try{ return okTheme(JSON.parse(localStorage.getItem(TK) || 'null')); }catch(e){ return null; } }
  function own(){ var v = null; try{ v = localStorage.getItem(OWN); }catch(e){} return parse(v); }   // son propre style, repris si le thème disparaît
  // 'org:' avec un thème → son style de base, palette « org » ; sans thème → son propre style, en gardant le choix pour quand il arrivera
  function resolve(v){
    var o = /^org:/.test(v || ''), t = TRY || (o && TH);
    if(t) return { look:t.b, pal:'org', org:o, sig:t.b + t.c.join('') };
    var n = o ? own() : parse(v); n.org = o; n.sig = n.pal; return n;
  }
  function read(){
    var v = null;
    try{
      v = localStorage.getItem(KEY);
      if(v === null){ var old = localStorage.getItem('cu-pal:terminal'); if(old) v = ':' + (old === 'braise' ? 'soleil' : old); }   // couleur choisie avant l'arrivée des styles
    }catch(e){}
    return v;
  }
  TH = readTheme();
  var want = read(), cur = resolve(want), saveTo = null, mine = 0;
  function paint(){
    orgCss();
    if(cur.look) root.setAttribute('data-look', cur.look); else root.removeAttribute('data-look');
    if(cur.pal) root.setAttribute('data-pal', cur.pal); else root.removeAttribute('data-pal');
    if(cur.look) holo(); if(cur.look === 'neon') neon();
    still(); try{ w.dispatchEvent(new CustomEvent('cu-look', { detail:get() })); }catch(e){}
    bar();
  }
  // couleur de la fenêtre (site installé en appli) et de la barre du navigateur sur téléphone : le fond du style.
  // La balise écrite dans index.html reste orange : c'est elle que Discord prend pour le trait de l'aperçu.
  function bar(){
    var m = d.querySelector('meta[name="theme-color"]'); if(!m) return;
    m.setAttribute('content', getComputedStyle(root).getPropertyValue('--l-bg0').trim() || '#07080a');
  }
  if(d.readyState === 'complete') bar(); else w.addEventListener('load', bar);
  // objets 3D et petits écrans animés : chargés seulement par les styles qui s'en servent
  var hs = null;
  function holo(){ if(hs) return; hs = d.createElement('script'); hs.src = '/cu-holo.js?v=8'; hs.async = true; (d.head || root).appendChild(hs); }
  var ns = null;   // la ville vivante du Néon
  function neon(){ if(ns) return; ns = d.createElement('script'); ns.src = '/cu-neon.js?v=7'; ns.async = true; (d.head || root).appendChild(ns); }
  function get(){ return { look:cur.look, pal:cur.pal, org:cur.pal === 'org', sig:cur.sig }; }
  function put(v){ want = v; var k = kept(), n = resolve(v), same = n.look === cur.look && n.pal === cur.pal && n.sig === cur.sig; cur = n; try{ if(localStorage.getItem(KEY) !== k) localStorage.setItem(KEY, k); }catch(e){} if(!same) paint(); return !same; }
  // choix du joueur : posé tout de suite, puis enregistré sur son profil
  function set(look, pal){
    if(look === 'org'){
      if(!TH || cur.org) return; var b4 = cur.look; try{ localStorage.setItem(OWN, kept()); }catch(e){} put('org:'); mine = Date.now(); if(b4 !== cur.look) (cur.look === 'retro' ? tube : turn)();
      if(saveTo) try{ saveTo('org:'); }catch(e){} return;
    }
    var L = find(LOOKS, look) || LOOKS[0];
    if(pal === undefined) try{ pal = localStorage.getItem(KEY + ':' + L.k) || ''; }catch(e){}   // on retrouve la palette qu'on avait dans ce style
    var was = cur.look; put(L.k + ':' + (pal || '')); mine = Date.now();
    try{ localStorage.setItem(KEY + ':' + L.k, parse(want).pal); localStorage.setItem(OWN, kept()); }catch(e){}
    if(was !== cur.look){ if(cur.look === 'retro') tube(); else turn(); }
    if(saveTo) try{ saveTo(kept()); }catch(e){}
  }
  // profil chargé ou modifié ailleurs (temps réel) : son style s'applique ici aussi
  function sync(p, save){
    if(save) saveTo = save;
    if(!p || Date.now() - mine < 5000) return;   // on vient de choisir ici : l'écho d'une ancienne valeur ne doit pas l'annuler
    if(p.ui_look) put(p.ui_look);
    else if(saveTo && 'ui_look' in p && kept() !== ':') saveTo(kept());   // premier passage : le choix fait sur cet appareil devient celui du compte
  }
  w.addEventListener('storage', function(e){ if(e.key === KEY && e.newValue !== null) put(e.newValue); if(e.key === TK){ TH = readTheme(); redo(); } });

  function redo(){ cur = resolve(want); paint(); }
  // thème de mon organisation, donné par cu-org.js à chaque chargement (null : pas d'organisation, ou pas de thème). { id, n nom, l logo, p tracé de l'emblème, b style, c couleurs }
  function org(o){
    o = okTheme(o); var a = JSON.stringify(o), b = JSON.stringify(TH); if(a === b) return; TH = o;
    try{ if(o) localStorage.setItem(TK, a); else{ localStorage.removeItem(TK); localStorage.removeItem(XK); } }catch(e){}
    redo();
  }
  // essai en direct : tout le site prend ces couleurs, sans rien enregistrer. null = fin de l'essai
  function preview(o){ var a = TRY; TRY = okTheme(o); if(!a && !TRY) return; redo(); }
  function own2(){ var o = own(); set(o.look, o.pal); }
  // logo de l'organisation, à la place de celui de CU tant que son thème est affiché
  function brand(){
    var t = TRY || (cur.org && TH); if(!t || cur.pal !== 'org') return null;
    return { name:t.n || '', html:'<span class="lk-logo" aria-hidden="true">' + (t.l ? '<img src="' + esc(t.l) + '" alt="">' : '<svg viewBox="0 0 24 24"><path d="' + esc(t.p || '') + '"/></svg>') + '</span>' };
  }

  /* ---------- « un des nôtres » : jobs réservés à mon organisation, et SOS d'un de ses membres ----------
     Donné par cu-org.js, gardé pour l'overlay. kin(job) → null, ou { n nom, c couleur, html étiquette, css jetons --og-* } ; même repère partout. */
  var MK = 'cu-org-me', ME = null; try{ ME = JSON.parse(localStorage.getItem(MK) || 'null'); }catch(e){}
  w.addEventListener('storage', function(e){ if(e.key === MK) try{ ME = JSON.parse(e.newValue || 'null'); }catch(x){} });
  function crew(o){ ME = o && /^#[0-9a-f]{6}$/.test(o.c || '') ? o : null; try{ if(ME) localStorage.setItem(MK, JSON.stringify(ME)); else localStorage.removeItem(MK); }catch(e){} }
  function kin(j){
    if(!ME || !j || !(j.org_id ? j.org_id === ME.id : j.category === 'rescue' && (ME.u || []).indexOf(j.poster_id) !== -1)) return null;
    var css = tint(ME.c);
    return { n:ME.n, c:ME.c, css:css, html:'<span class="cu-olock is-mine" style="' + css + '" title="' + esc(ME.n) + '">' + (ME.l ? '<img src="' + esc(ME.l) + '" alt="">' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + esc(ME.p || '') + '"/></svg>') + esc(ME.t || ME.n) + '</span>' };
  }
  function tint(c){ return '--og-c:' + c + ';--og-on:' + on(c) + ';--og-a:' + read4(c, '#14110d', 5); }

  /* couleurs : tout est tiré des 1 ou 3 couleurs choisies, en gardant les textes lisibles */
  function rgb(h){ return [1, 3, 5].map(function(i){ return parseInt(h.substr(i, 2), 16); }); }
  function hex(a){ return '#' + a.map(function(x){ return ('0' + Math.round(Math.max(0, Math.min(255, x))).toString(16)).slice(-2); }).join(''); }
  function lum(h){ var a = rgb(h).map(function(x){ x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); }); return .2126 * a[0] + .7152 * a[1] + .0722 * a[2]; }
  function vs(a, b){ var x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); }
  function mix(a, b, k){ var x = rgb(a), y = rgb(b); return hex(x.map(function(v, i){ return v + (y[i] - v) * k; })); }
  function hsl(h){ var a = rgb(h).map(function(x){ return x / 255; }), M = Math.max.apply(0, a), m = Math.min.apply(0, a), l = (M + m) / 2, D = M - m, H = 0; if(D) H = M === a[0] ? ((a[1] - a[2]) / D + 6) % 6 : M === a[1] ? (a[2] - a[0]) / D + 2 : (a[0] - a[1]) / D + 4; return [H * 60, D ? D / (1 - Math.abs(2 * l - 1)) : 0, l]; }
  function tone(h, s, l){ function f(n){ var k = (n + h / 30) % 12; return 255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1))); } return hex([f(0), f(8), f(4)]); }
  // la même couleur, éclaircie (ou assombrie) juste assez pour se lire : sa teinte et sa vivacité restent
  function read4(c, bg, min){ var h = hsl(c), up = lum(bg) < .2, k = 0, o = c; while(vs(o, bg) < min && k < 1){ k += .03; o = tone(h[0], h[1], up ? h[2] + (1 - h[2]) * k : h[2] * (1 - k)); } return o; }
  function on(c){ var h = hsl(c), dk = tone(h[0], Math.min(.6, h[1]), .03); return vs(dk, c) >= vs('#ffffff', c) * .95 ? dk : '#ffffff'; }
  function sp(h){ return rgb(h).join(' '); }
  function palette(t){
    var c = t.c, a = c[0], h, bg, o = {};
    if(t.b === '') return { accent:read4(a, '#14110d', 5) };
    if(t.b === 'retro'){
      h = hsl(a); var s = Math.min(.75, h[1]); bg = tone(h[0], s, .046); a = read4(a, bg, 8);
      return { 'l-bg0':bg, 'l-bg1':tone(h[0], s, .088), 'l-a':a, kd:sp(bg), kw:sp(a), kl:sp(a), 'l-ph':'grayscale(1) contrast(1.25) sepia(1) hue-rotate(' + Math.round(h[0] - 45) + 'deg) saturate(' + (h[1] < .08 ? 0 : 1.2 + 3 * h[1]).toFixed(1) + ') brightness(.75)' };
    }
    if(t.b === 'neon'){
      h = hsl(c[2]); bg = tone(h[0], Math.min(.8, h[1]), .075); a = read4(a, bg, 4.6); var a2 = read4(c[1], bg, 6), h1 = hsl(a);
      return { 'l-bg0':bg, 'l-bg1':tone(h[0], Math.min(.72, h[1]), .22), 'l-glow':mix(a, bg, .25), 'l-a':a, 'l-a2':a2, 'l-a3':mix(a, '#ffe9a8', .6), 'l-a4':tone(h[0], Math.min(.85, h[1]), .46), 'l-on':on(a), kd:sp(tone(h[0], Math.min(.8, h[1]), .095)) };
    }
    // Matériel de bord : coque, touches, écrans. Encre sombre ou claire selon la coque
    var hu = c[0], k = c[1], sc = c[2], lt = vs('#1f1e19', hu) >= 5, dark = '#14120e', ink = lt ? mix('#1f1e19', hu, .04) : '#f4f1e6'; h = hsl(k);
    if(!lt && vs(ink, hu) < 5) hu = read4(hu, ink, 5);
    if(lum(sc) < .32) sc = read4(sc, '#000000', 7.6);
    var g = read4(mix(k, '#ffffff', .15), dark, 9), kk = read4(k, dark, 4.6), kc = lt ? mix(hu, '#cfcabb', .25) : '#474843';
    bg = tone(h[0], Math.min(.35, h[1]), .06);
    o = { 'l-bg0':bg, kd:sp(tone(h[0], Math.min(.3, h[1]), .075)), 'l-a':kk, 'b-on':on(k), 'b-ka':kk, 'b-ink':ink, 'b-ink2':read4(mix(ink, hu, .34), hu, 4.6), 'b-inka':read4(k, hu, 4.6), 'b-kw':sp(ink), 'b-g':g, 'b-g2':mix(g, dark, .28), 'b-gk':sp(g),
      'b-l':sc, 'b-lh':mix(sc, '#ffffff', .18), 'b-ll':mix(sc, '#000000', .14), 'b-li':'#10120d', 'b-kwi':lt ? '#24231d' : '#efece0', 'b-dg':lt ? '#a3200f' : '#ff9a84', 'b-oni':on(k), 'b-mi':on(k), 'b-pc':hu, 'b-mc':k, 'b-kc':kc, 'b-oc':k };
    if(!lt){ o['b-kwu'] = "url('/looks/bord2/kd.webp')"; o['b-kwd'] = "url('/looks/bord2/kdd.webp')"; }
    o._ = { sh:['sha', hu], fr:['fra', hu], sm:['sma', hu], st:['sta', hu], lb:['lba', hu], cap:['capa', hu], bec:['beca', hu], mo:['moa', hu, k], ko:['kw', k], kod:['kwd', k], lsh:['lsa', hu], lfr:['lfa', hu], lmo:['lma', hu, k] }; if(lt){ o._.kwu = ['kw', kc]; o._.kwd = ['kwd', kc]; }
    return o;
  }
  // Matériel de bord : les tôles et les touches sont des images ; on les repeint, l'usure et les reflets restent
  var XK = 'cu-org-tex2', TEX = null, SRC = {}, texT = 0;
  function src(n){ return SRC[n] || (SRC[n] = new Promise(function(ok, no){ var i = new Image(); i.onload = function(){ ok(i); }; i.onerror = no; i.src = '/looks/bord2/' + n + '.webp'; })); }
  // seule la peinture change : le blanc cassé prend la couleur « to », l'émail rouge la couleur « em » ; l'acier, les vis et les éclats restent
  function dye(img, to, em){
    var c = d.createElement('canvas'), g = c.getContext('2d'), W = c.width = img.naturalWidth, H = c.height = img.naturalHeight, D, p, i, j, q = rgb(to), e = em && rgb(em); g.drawImage(img, 0, 0); D = g.getImageData(0, 0, W, H); p = D.data;
    for(i = 0; i < p.length; i += 4){
      if(!p[i + 3]) continue; var r = p[i], v = p[i + 1], b = p[i + 2], M = Math.max(r, v, b, 1), s = (M - Math.min(r, v, b)) / M, y = r * .3 + v * .59 + b * .11, l = y / 208, k = r > b ? cl((s - .035) * 20) * cl((.42 - s) * 12) : 0, u = cl((l - 1.02) * 4) * .55, k2 = e && r > b ? cl((s - .5) * 7) : 0;
      l = Math.min(l, 1.02); for(j = 0; j < 3; j++){ var o = p[i + j], t = l * q[j] + (255 - q[j]) * u; o += (t - o) * k; if(k2) o += (Math.min(255, e[j] * y / 88) - o) * k2; p[i + j] = o; }
    }
    g.putImageData(D, 0, 0); return c.toDataURL('image/webp', .86);
  }
  function cl(x){ return x < 0 ? 0 : x > 1 ? 1 : x; }
  function textures(list, sig){
    if(TEX && TEX.s === sig) return TEX.v;
    if(!TEX) try{ var o = JSON.parse(localStorage.getItem(XK) || 'null'); if(o && o.s === sig && o.v){ TEX = o; return TEX.v; } }catch(e){}
    clearTimeout(texT); texT = setTimeout(function(){
      var ks = Object.keys(list); Promise.all(ks.map(function(k){ return src(list[k][0]); })).then(function(im){
        if(cur.sig !== sig) return; var v = {}; ks.forEach(function(k, i){ v[k] = dye(im[i], list[k][1], list[k][2]); }); TEX = { s:sig, v:v };
        if(!TRY) try{ var j = JSON.stringify(TEX); if(j.length < 4e5) localStorage.setItem(XK, j); }catch(e){}   // gardées : la prochaine page les a tout de suite
        orgCss();
      }).catch(function(){});
    }, TRY ? 90 : 0);
    return TEX && TRY ? TEX.v : null;
  }
  var ost = null;
  function orgCss(){
    var t = cur.pal === 'org' ? TRY || TH : null; if(!t){ if(ost) ost.textContent = ''; return; }
    if(!ost){ ost = d.createElement('style'); ost.id = 'cuOrgPal'; (d.head || root).appendChild(ost); }
    var p = palette(t), sel = 'html[data-pal="org"][data-pal]' + (t.b ? '[data-look="' + t.b + '"]' : ':not([data-look])') + ':not(.cu-pirate)', x = p._ ? textures(p._, cur.sig) : null, css; delete p._;
    if(x) ['sh', 'fr', 'sm', 'st', 'lb', 'cap', 'bec', 'mo', 'ko', 'kod', 'kwu', 'kwd'].forEach(function(k){ if(x[k]) p['b-' + k] = 'url(' + x[k] + ')'; });
    css = sel + '{' + Object.keys(p).map(function(k){ return '--' + k + ':' + p[k]; }).join(';') + '}';
    if(t.b === '') css += sel + '{--on-accent:#07080a}';
    if(x) css += '@media (max-width:899px){' + sel + ':not(.q-noski){--b-fr:url(' + x.lfr + ');--b-sh:url(' + x.lsh + ');--b-sm:var(--b-sh);--b-st:var(--b-sh);--b-mo:url(' + x.lmo + ')}}';
    if(ost.textContent !== css) ost.textContent = css;
  }

  /* ---------- changement de page : la transition du style ---------- */
  function calm(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  var wipe = null, wipeT = 0;
  function turn(){
    if(!cur.look || calm() || d.hidden || !d.body) return;
    if(wipe) wipe.remove(); clearTimeout(wipeT);
    if(cur.look === 'retro'){ beam(); return; }
    if(cur.look === 'neon'){ if(w.CUNeon) w.CUNeon.warp(); if(w.CUHolo) w.CUHolo.again(120); return; }
    // Matériel de bord : deux volets blindés claquent, le verrou tourne, et la page remontée apparaît derrière
    wipe = d.createElement('div'); wipe.className = 'cu-wipe' + (cur.look === 'bord' ? ' is-door' : ''); wipe.setAttribute('aria-hidden', 'true'); wipe.innerHTML = '<i></i><i></i><i></i><i></i>' + (cur.look === 'bord' ? '<b></b>' : '');
    d.body.appendChild(wipe); wipeT = setTimeout(function(){ if(wipe) wipe.remove(); wipe = null; }, 1300);
  }

  // Rétro · l'écran cathodique s'allume : un point, une ligne, puis l'image s'ouvre (première page de la visite, ou style choisi)
  function tube(){
    if(calm() || !d.body || root.classList.contains('q-noski') || root.classList.contains('cu-ovengine')) return;
    var e = d.createElement('div'); e.className = 'cu-tube'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<i></i><i></i><b></b>'; d.body.appendChild(e);
    if(w.CUHolo) w.CUHolo.again(420); setTimeout(function(){ e.remove(); }, 1000);
  }
  // Rétro · changement de page : l'écran décroche, la page se trace en fil de fer, puis le faisceau l'imprime de haut en bas
  var BOX = '.spx .plate, .spx .crate, .spx .sp-jcard, .spx .btn, .spx .hold, .spx .seg, .spx .srch, .ds-fn-choice, .ds-fn-rail, .ds-fn-rows, .ds-fn-search, .ds-tile, .card, .cu-panel, .cu-faq-cat, .ax-card, .btn-primary, .btn-secondary, .lb-slot, .career-stat, .sp-cohead',
    TXT = '.spx .ttl h1, .spx h1, .spx h3.cd, .spx .cd, .ds-fn-q, #app h2, #app h3, .cu-hero-t', GL = 'ABCDEFGHKLMNPRSTUVXYZ0123456789#%/<>=+*';
  function beam(){
    var side = w.innerWidth > 899 ? 244 : 0, tp = w.innerWidth > 899 ? 68 : 60, BW = w.innerWidth - side, BH = w.innerHeight - tp, r = Math.min(1.5, w.devicePixelRatio || 1);
    wipe = d.createElement('div'); wipe.className = 'cu-wipe is-beam'; wipe.setAttribute('aria-hidden', 'true'); var c = d.createElement('canvas'), g = c.getContext('2d'); c.width = Math.round(BW * r); c.height = Math.round(BH * r); wipe.appendChild(c); d.body.appendChild(wipe);
    var me = wipe, col = v('--l-a'), bg = v('--l-bg0'), t0 = performance.now(), box = [], txt = [], at = -1, D = 780;
    if(w.CUHolo) w.CUHolo.again(120);
    function seen(el){ var q = el.getBoundingClientRect(); return q.width > 24 && q.height > 14 && q.bottom > tp && q.top < w.innerHeight && q.left >= side - 4 && !el.closest('.cu-wipe, .sp-nav, .sp-top, .sp-tabbar, .cu-notifs') ? [q.left - side, q.top - tp, q.width, q.height] : null; }
    function look(){
      box = []; txt = []; [].slice.call(d.querySelectorAll(BOX), 0, 160).forEach(function(el){ var q = box.length < 60 && seen(el); if(q) box.push(q); });
      [].slice.call(d.querySelectorAll(TXT), 0, 160).forEach(function(el){ var q = txt.length < 40 && !el.children.length && seen(el); if(q){ q.push(parseFloat(getComputedStyle(el).fontSize) || 16, Math.min(28, el.textContent.trim().length)); txt.push(q); } });
    }
    (function step(){
      if(me !== wipe || !me.isConnected) return;
      var t = performance.now() - t0; if(t >= D){ me.remove(); if(wipe === me) wipe = null; return; }
      if(at < 0 || (t < 230 && t - at > 70)){ at = t; look(); }
      var y = Math.max(0, (t - 250) / (D - 280)); y = y * y * (3 - 2 * y) * (BH + 30);
      g.setTransform(r, 0, 0, r, 0, 0); g.globalAlpha = 1; g.shadowBlur = 0; g.clearRect(0, 0, BW, BH); g.fillStyle = bg; g.fillRect(0, y, BW, BH - y);
      g.save(); g.beginPath(); g.rect(0, y, BW, BH); g.clip(); g.strokeStyle = g.fillStyle = col; g.lineWidth = 1.5;
      box.forEach(function(q, i){
        // chaque cadre part du coin haut gauche, des deux côtés à la fois
        var p = Math.max(0, Math.min(1, (t - 40 - i * 7) / 300)), l = p * (q[2] + q[3]), a = Math.min(l, q[2]), b = l - a, e = Math.min(l, q[3]), f = l - e; if(!p) return;
        g.globalAlpha = .75; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + a, q[1]); if(b) g.lineTo(q[0] + q[2], q[1] + b); g.moveTo(q[0], q[1]); g.lineTo(q[0], q[1] + e); if(f) g.lineTo(q[0] + f, q[1] + q[3]); g.stroke();
        if(p < 1){ g.globalAlpha = 1; g.fillRect(q[0] + a - 3, q[1] + b - 3, 6, 6); g.fillRect(q[0] + f - 3, q[1] + e - 3, 6, 6); }
      });
      txt.forEach(function(q, i){ var n = Math.min(q[5], Math.floor((t - 90 - i * 5) / 13)), s = ''; if(n < 1) return; for(var k = 0; k < n; k++) s += GL[(Math.random() * GL.length) | 0]; g.globalAlpha = .85; g.font = q[4] + "px 'LK Pip', monospace"; g.textBaseline = 'middle'; g.fillText(s, q[0], q[1] + Math.min(q[3], q[4] * 1.1) / 2, q[2]); g.fillRect(q[0] + Math.min(q[2], g.measureText(s).width) + 4, q[1] + 2, q[4] * .45, Math.min(q[3], q[4]) - 4); });
      g.restore();
      // décrochage du tout début : bandes de bruit
      if(t < 130) for(var k = 0; k < 9; k++){ g.globalAlpha = .12 + Math.random() * .5; g.fillStyle = col; g.fillRect(0, Math.random() * BH, BW, 1 + Math.random() * (k < 2 ? 46 : 5)); }
      if(y > 0 && y < BH){ var q = g.createLinearGradient(0, y - 90, 0, y); q.addColorStop(0, 'transparent'); q.addColorStop(1, col); g.fillStyle = q; g.globalAlpha = .3; g.fillRect(0, y - 90, BW, 90); g.globalAlpha = 1; g.fillStyle = col; g.fillRect(0, y - 1.5, BW, 3); g.fillStyle = '#fff'; g.globalAlpha = .7; g.fillRect(0, y - .5, BW, 1); }
      requestAnimationFrame(step);
    })();
  }

  /* ---------- overlay : passage grand / compact, à la façon du style (appelé par swoosh, cu-ov.js) ----------
     m = { box, g (cache posé sur la fenêtre, avec le logo), con, a, b (cadres de départ et d'arrivée), grow, right, alive(), show() montre la fenêtre, end() range tout }
     Renvoie false pour Terminal : cu-ov.js joue alors son propre mouvement. Rien que des transform, clip-path et opacity : le jeu tourne derrière. */
  function morph(m){
    if(!cur.look) return false;
    var a = m.a, b = m.b, box = m.box, g = m.g, F = { fill:'both' };
    function mk(cls, r, html){ var e = d.createElement('div'); e.className = cls; if(html) e.innerHTML = html; e.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px'; box.appendChild(e); return e; }
    function play(e, k, ms, delay, ease){ return e.animate(k, Object.assign({ duration:ms, delay:delay || 0, easing:ease || 'linear' }, F)); }
    function at(ms, f){ setTimeout(function(){ if(m.alive()) f(); }, ms); }
    [].forEach.call(box.querySelectorAll('.t, .l'), function(e){ e.remove(); });

    if(cur.look === 'retro'){
      // l'image s'écrase en une ligne, la ligne en un point ; le point file en laissant sa trace, puis tout se rouvre à l'arrivée
      var ay = a.top + a.height / 2, by = b.top + b.height / 2, ax = a.left + a.width / 2, bx = b.left + b.width / 2, i;
      play(g, [{ clipPath:'inset(0)', filter:'none' }, { clipPath:'inset(calc(50% - 2px) 0)', filter:'brightness(3)' }], 170, 0, 'cubic-bezier(.6,0,.9,.5)'); play(g, [{ opacity:1 }, { opacity:0 }], 1, 170);
      play(mk('ln', { left:a.left, top:ay - 2, width:a.width, height:4 }), [{ transform:'scaleX(1)', opacity:0 }, { transform:'scaleX(1)', opacity:1, offset:.01 }, { transform:'scaleX(.008)', opacity:1, offset:.99 }, { transform:'scaleX(.008)', opacity:0 }], 150, 160, 'cubic-bezier(.5,0,.8,.4)');
      for(i = 0; i < 9; i++) play(mk('pt', { left:ax - 6, top:ay - 6, width:12, height:12 }), [{ transform:'translate(0,0) scale(' + (1.3 - i * .1) + ')', opacity:0 }, { opacity:1 - i * .1, offset:.05 }, { transform:'translate(' + (bx - ax) * .5 + 'px,' + ((by - ay) * .5 - 90) + 'px) scale(' + (1.3 - i * .1) + ')', offset:.5 }, { opacity:1 - i * .1, offset:.94 }, { transform:'translate(' + (bx - ax) + 'px,' + (by - ay) + 'px) scale(' + (1.3 - i * .1) + ')', opacity:0 }], 270, 300 + i * 14, 'cubic-bezier(.5,0,.4,1)');
      play(mk('ln', { left:b.left, top:by - 2, width:b.width, height:4 }), [{ transform:'scaleX(.008)', opacity:0 }, { transform:'scaleX(.01)', opacity:1, offset:.02 }, { transform:'scaleX(1)', opacity:1, offset:.6 }, { transform:'scaleX(1)', opacity:0 }], 260, 560, 'cubic-bezier(.2,.8,.2,1)');
      at(700, function(){ m.show(); m.con.animate([{ clipPath:'inset(calc(50% - 2px) 0)', filter:'brightness(3)' }, { clipPath:'inset(0)', filter:'none' }], { duration:260, easing:'cubic-bezier(.2,.9,.2,1)' }); });
      at(980, m.end); return true;
    }

    if(cur.look === 'neon'){
      // la fenêtre se referme sur une ligne, ses contours filent l'un derrière l'autre dans le trafic, et elle se rouvre à l'arrivée
      var n = 6, k, e2, ea = 'cubic-bezier(.65,0,.12,1)', dir = b.left + b.width / 2 >= a.left + a.width / 2 ? 1 : -1, A0 = 'translate(' + a.left + 'px,' + a.top + 'px) scale(' + a.width / b.width + ',' + a.height / b.height + ')', B0 = 'translate(' + b.left + 'px,' + b.top + 'px) scale(1,1)';
      play(g, [{ opacity:1, clipPath:'inset(0)' }, { opacity:1, clipPath:'inset(0)', offset:.25 }, { opacity:1, clipPath:'inset(49.4% 0)', offset:.97 }, { opacity:0, clipPath:'inset(49.6% 0)' }], 260, 0, 'cubic-bezier(.5,0,.6,1)');
      for(k = 0; k < n; k++){ e2 = mk('nfr' + (k % 2 ? ' is-b' : ''), { left:0, top:0, width:b.width, height:b.height }); e2.style.transformOrigin = '0 0'; play(e2, [{ transform:A0, opacity:0 }, { transform:A0, opacity:1 - k * .13, offset:.04 }, { transform:B0, opacity:1 - k * .13, offset:.92 }, { transform:B0, opacity:0 }], 470, 170 + k * 36, ea); }
      var L = Math.min(a.left, b.left), R = Math.max(a.left + a.width, b.left + b.width), T0 = Math.min(a.top, b.top), H0 = Math.max(a.height, b.height);
      for(k = 0; k < 12; k++){ e2 = mk('nst', { left:L, top:T0 + H0 * ((k * 7 % 12) + .5) / 12, width:R - L, height:k % 4 ? 2 : 4 }); e2.style.transformOrigin = (dir > 0 ? 0 : 100) + '% 50%'; play(e2, [{ transform:'translateX(' + -30 * dir + '%) scaleX(.02)', opacity:0 }, { transform:'translateX(0) scaleX(' + (.3 + (k % 5) * .1) + ')', opacity:1, offset:.45 }, { transform:'translateX(' + 70 * dir + '%) scaleX(.05)', opacity:0 }], 330, 150 + (k * 5 % 12) * 24, 'cubic-bezier(.5,0,.5,1)'); }
      at(640, function(){ m.show(); m.con.animate([{ clipPath:'inset(49% 0 49% 0)' }, { clipPath:'inset(0)' }], { duration:340, easing:'cubic-bezier(.2,.8,.2,1)' }); });
      at(1040, m.end); return true;
    }

    // Matériel de bord : l'appareil se replie comme un livre, glisse sur son rail, bute, puis ses volets s'ouvrent sur l'écran qui s'allume (vers le grand : l'inverse)
    var big = m.grow ? b : a, small = m.grow ? a : b, half = { left:big.left + big.width / 2, top:big.top, width:big.width / 2, height:big.height }, persp = 'perspective(2200px) ', T = m.grow ? 0 : 60;
    var slab = mk('pl', half, '<span>' + m.logo + '</span>'), leaf = mk('pl is-leaf', { left:big.left, top:big.top, width:big.width / 2, height:big.height }); leaf.style.transformOrigin = '100% 50%'; slab.style.transformOrigin = '0 0';
    var fit = 'translate(' + (small.left - half.left) + 'px,' + (small.top - half.top) + 'px) scale(' + small.width / half.width + ',' + small.height / half.height + ')', dx = small.left > half.left ? -1 : 1;
    var lift = 'translate(' + (small.left - half.left) * .5 + 'px,' + ((small.top - half.top) * .5 - 26) + 'px) scale(' + (small.width / half.width + 1) / 2 + ',' + (small.height / half.height + 1) / 2 + ') rotate(' + 1.4 * dx + 'deg)';
    if(!m.grow){
      play(g, [{ opacity:1 }, { opacity:0 }], 60, T, 'linear'); play(leaf, [{ transform:persp + 'rotateY(0deg)', filter:'none' }, { transform:persp + 'rotateY(90deg)', filter:'brightness(.45)', offset:.5 }, { transform:persp + 'rotateY(178deg)', filter:'brightness(.8)' }], 300, T, 'cubic-bezier(.6,0,.7,1)'); play(leaf, [{ opacity:1 }, { opacity:0 }], 1, T + 300);
      play(slab, [{ transform:'none' }, { transform:'none', offset:.42 }, { transform:lift, offset:.68 }, { transform:fit + ' translateY(10px)', offset:.86 }, { transform:fit + ' translateY(-4px)', offset:.93 }, { transform:fit }], 720, T, 'ease-in');
      at(T + 730, open);
    } else {
      leaf.style.opacity = 0; play(g, [{ opacity:1 }, { opacity:0 }], 60, 0);
      play(slab, [{ transform:fit }, { transform:lift, offset:.45 }, { transform:'translateX(7px)', offset:.8 }, { transform:'none' }], 360, 0, 'cubic-bezier(.5,0,.5,1)');
      play(leaf, [{ opacity:0 }, { opacity:1 }], 1, 350); play(leaf, [{ transform:persp + 'rotateY(178deg)', filter:'brightness(.8)' }, { transform:persp + 'rotateY(90deg)', filter:'brightness(.45)', offset:.5 }, { transform:persp + 'rotateY(-7deg)', filter:'none', offset:.88 }, { transform:persp + 'rotateY(0deg)', filter:'none' }], 330, 350, 'cubic-bezier(.3,0,.6,1)');
      at(700, open);
    }
    function open(){
      var h = b.height / 2, up = mk('pl', { left:b.left, top:b.top, width:b.width, height:h }), dn = mk('pl', { left:b.left, top:b.top + h, width:b.width, height:h }), e = 'cubic-bezier(.7,0,.3,1)';
      slab.remove(); leaf.remove(); m.show();
      m.con.animate([{ filter:'brightness(.2)' }, { filter:'brightness(.2)', offset:.3 }, { filter:'brightness(1.3)', offset:.42 }, { filter:'brightness(.6)', offset:.54 }, { filter:'brightness(1.06)', offset:.7 }, { filter:'none' }], { duration:640 });
      play(up, [{ clipPath:'inset(0)' }, { clipPath:'inset(0 0 100% 0)' }], 330, 70, e); play(dn, [{ clipPath:'inset(0)' }, { clipPath:'inset(100% 0 0 0)' }], 330, 70, e);
      play(up, [{ transform:'none' }, { transform:'translateY(3px)', offset:.3 }, { transform:'none' }], 90); at(450, m.end);
    }
    return true;
  }

  /* ---------- fonds ---------- */
  // tirage reproductible : le décor ne change pas d'une visite à l'autre
  function rng(s){ return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function v(n){ return getComputedStyle(root).getPropertyValue(n).trim() || '#000'; }
  var set1 = null, C = {}, W = 0, H = 0;
  function colors(){ ['bg0', 'bg1', 'b1', 'b2', 'glow', 'a', 'a2'].forEach(function(k){ C[k] = v('--l-' + k); }); }
  // décor fixe : dessiné une seule fois (et au redimensionnement), sur son propre calque
  function still(){
    if(root.classList.contains('q-noski') || root.classList.contains('cu-ovengine') || !d.body) return;   // dans l'overlay en jeu : pas de décor, le jeu est derrière
    device(cur.look === 'bord');
    if(!cur.look){ if(set1){ set1.remove(); set1 = null; } return; }
    if(!set1){ set1 = d.createElement('canvas'); set1.className = 'cu-set'; set1.setAttribute('aria-hidden', 'true'); d.body.insertBefore(set1, d.body.firstChild); }
    colors(); W = w.innerWidth; H = w.innerHeight;
    var r = Math.min(1.5, w.devicePixelRatio || 1), g; set1.width = Math.round(W * r); set1.height = Math.round(H * r);
    g = set1.getContext('2d'); g.setTransform(r, 0, 0, r, 0, 0); SET[cur.look](g);
  }
  // Matériel de bord : la page est un appareil. Derrière, la gaine, les câbles, l'objectif et le tube, dans les gouttières ; devant, le cadre vissé (cu-looks.css)
  var dev = null, CODE = '<svg viewBox="0 0 74 14" preserveAspectRatio="none">' + [2,1,1,3,1,2,1,1,2,3,1,1,2,1,3,1,1,2,2,1,1,3,1,2].reduce(function(o, n, i){ return { x:o.x + n + 1 + i % 2, h:o.h + '<path d="M' + o.x + ' 0h' + n + 'v14h-' + n + 'z"/>' }; }, { x:0, h:'' }).h + '</svg>';
  function device(on){
    if(!on){ if(dev) dev.forEach(function(e){ e.remove(); }); dev = null; return; } if(dev) return;
dev = ['<i class="m1"></i><i class="m2"></i><i class="g"></i><i class="r"></i>', ''].map(function(h, i){ var e = d.createElement('div'); e.className = i ? 'cu-frm' : 'cu-dev'; e.setAttribute('aria-hidden', 'true'); e.innerHTML = h; d.body.appendChild(e); return e; });
  }
  var SET = {
    neon:function(){},   // la ville est une scène à part (cu-neon.js)
    bord:function(){},   // la tôle est une image (.cu-set)
    retro:function(){}   // le verre de l'écran est en CSS (.cu-set, body::after)
  };
  // partie vivante du fond : légère, à 30 images/s ; fixe = une seule image (mouvement réduit)
  function frame(g, FW, FH, t, once){
    g.clearRect(0, 0, FW, FH); if(!set1) still();
    if(cur.look === 'bord' && !once){
      // le vaisseau tourne : la lumière d'une étoile passe lentement sur la tôle
      var p = (t % 17000) / 17000, lx = -FH + p * (FW + FH * 2.2), lg = g.createLinearGradient(lx, 0, lx + FH * .9, FH * .5); lg.addColorStop(0, 'transparent'); lg.addColorStop(.5, 'rgba(255,214,160,.07)'); lg.addColorStop(1, 'transparent'); g.fillStyle = lg; g.fillRect(0, 0, FW, FH);
    }
    g.globalAlpha = 1;
  }

  /* ---------- le choix, partagé par le menu du joueur (cu-me.js) et les réglages de l'overlay (cu-ov.js) ---------- */
  function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' })[c]; }); }
  function sw(c){ return '<i class="lk-sw" aria-hidden="true">' + c.map(function(x){ return '<u style="background:' + x + '"></u>'; }).join('') + '</i>'; }
  function picker(lang){
    var me = mineOf(), L = cur.org && TH ? null : find(LOOKS, me.look), n = lang === 'en' ? 'en' : 'fr';
    return '<div class="lk-list" role="group">' + LOOKS.map(function(x){ var on = x === L, p = on ? find(x.pals, me.pal) : x.pals[0];
      return '<button type="button" class="lk-l" data-look-pick="' + x.k + '" aria-pressed="' + on + '">' + sw(p.c) + '<b>' + esc(x[n]) + '</b></button>'; }).join('') +
      (TH ? '<button type="button" class="lk-l is-org" data-look-pick="org" aria-pressed="' + !L + '">' + swatch(TH) + '<b>' + esc(TH.n) + '</b></button>' : '') + '</div>' +
      (!L ? '' : '<div class="lk-pals" role="group">' + L.pals.map(function(p){ return '<button type="button" class="lk-p" data-pal-pick="' + p.k + '" aria-pressed="' + (p.k === me.pal) + '">' + sw(p.c.slice(1, me.look ? 3 : 2)) + '<span>' + esc(p[n]) + '</span></button>'; }).join('') + '</div>');
  }
  // les couleurs d'un thème d'organisation, dans l'ordre fond, accent, second
  function swatch(t){ return sw(t.b === 'neon' ? [t.c[2], t.c[0], t.c[1]] : t.b === 'bord' ? t.c : [t.b ? tone(hsl(t.c[0])[0], .7, .06) : '#14110d', t.c[0]]); }
  // clic dans le choix : renvoie true si c'était pour nous
  function click(e){
    var b = e.target.closest('[data-look-pick], [data-pal-pick]'); if(!b) return false;
    if(b.hasAttribute('data-look-pick')){ if(b.getAttribute('data-look-pick') !== cur.look || cur.org) set(b.getAttribute('data-look-pick')); }
    else set(cur.look, b.getAttribute('data-pal-pick'));
    return true;
  }
  function label(lang){ if(cur.org && TH) return TH.n; var me = mineOf(), L = find(LOOKS, me.look), n = lang === 'en' ? 'en' : 'fr'; return (L.s ? L.s[n] : L[n]) + ' · ' + find(L.pals, me.pal)[n]; }

  // molette du Matériel de bord : elle suit le menu, page affichée ou page survolée
  function knob(e){ if(cur.look !== 'bord') return; var n = e && e.target.closest && e.target.closest('.sp-nav .navs .navi') || (e && e.type === 'pointerover' ? null : d.querySelector('.sp-nav .navs .navi.on')); if(n) root.style.setProperty('--kn', [].indexOf.call(n.parentNode.children, n)); }
  d.addEventListener('pointerover', knob); d.addEventListener('pointerout', function(e){ if(e.target.closest && e.target.closest('.sp-nav .navs')) knob(); });

  paint();
  d.addEventListener('DOMContentLoaded', function(){ still(); try{ if(cur.look === 'retro' && !sessionStorage.getItem('cu-tube')){ sessionStorage.setItem('cu-tube', '1'); tube(); } }catch(e){} });
  w.addEventListener('resize', still);
  w.CULook = { list:LOOKS, get:get, set:set, sync:sync, turn:turn, morph:morph, frame:frame, picker:picker, click:click, label:label,
    org:org, preview:preview, brand:brand, swatch:swatch, own:own2, theme:function(){ return TH; }, ask:ASK, start:START,
    crew:crew, kin:kin, tint:tint };
})();
