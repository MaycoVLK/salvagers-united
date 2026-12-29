/* =====================================================================
   COURIERS UNITED · Personnalisation dans la DA « Terminal »
   - Cadres animés des shops redessinés en HUD (mêmes clés et mêmes conditions de
     déblocage : rien ne change pour les shops existants, seul le rendu change).
   - Pictogrammes des rangs Vendeur / Coursier refaits + 3e carrière « Jobber ».
   - Aperçu en direct de l'éditeur de shop = la vraie bannière du profil.
   Remplace applyShopFrame() d'index.html (toutes les vignettes, l'aperçu et la bannière en profitent).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var uid = 0;
  function R(a, b){ return a + Math.random() * (b - a); }
  function n2(v){ return Math.round(v * 10) / 10; }
  // petite aide : animation SVG (désactivée si l'utilisateur limite les animations)
  function an(attr, values, dur, extra){
    if(reduced) return '';
    return '<animate attributeName="' + attr + '" values="' + values + '" dur="' + n2(dur) + 's" repeatCount="indefinite"' + (extra || '') + '/>';
  }
  function beg(){ return ' begin="-' + n2(R(0, 6)) + 's"'; }
  function brackets(W, H, L, ins, cls){
    var i = ins || 6, l = L || 16;
    return '<path class="' + (cls || 'cf-br') + '" d="M' + i + ' ' + (i + l) + 'V' + i + 'H' + (i + l) + 'M' + (W - i - l) + ' ' + i + 'H' + (W - i) + 'V' + (i + l) +
      'M' + (W - i) + ' ' + (H - i - l) + 'V' + (H - i) + 'H' + (W - i - l) + 'M' + (i + l) + ' ' + (H - i) + 'H' + i + 'V' + (H - i - l) + '"/>';
  }
  function rectPath(W, H, i){ return 'M' + i + ' ' + i + 'H' + (W - i) + 'V' + (H - i) + 'H' + i + 'Z'; }
  function count(W, H, div, lo, hi){ return Math.max(lo, Math.min(hi, Math.round(W * H / div))); }

  /* ------------------------------------------------------------------ les cadres */
  var F = {
    // Pluie de données : des traits qui tombent
    drops:function(W, H, f){
      var s = '', n = count(W, H, 2600, 6, 40);
      for(var i = 0; i < n; i++){
        var x = n2(R(4, W - 4)), l = n2(R(5, 14) * f), du = R(2.2, 5);
        s += '<rect class="cf-fill" x="' + x + '" width="' + n2(Math.max(1, 1.6 * f)) + '" height="' + l + '" y="-20" opacity="' + n2(R(.25, .8)) + '">' +
          an('y', '-20;' + (H + 10), du, beg()) + '</rect>';
      }
      return brackets(W, H, 14 * f) + s;
    },
    // Coins en orbite : repères d'angle + deux balises qui font le tour
    orbit:function(W, H, f){
      var p = rectPath(W, H, 6);
      var dot = function(r, du, rev){ return '<circle class="cf-fill cf-glow" r="' + n2(r) + '">' + (reduced ? '' : '<animateMotion dur="' + du + 's" repeatCount="indefinite" path="' + p + '"' + (rev ? ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : '') + '/>') + '</circle>'; };
      return '<path class="cf-ln cf-dim" d="' + p + '"/>' + brackets(W, H, 22 * f) + dot(3 * f, 9, false) + dot(2.2 * f, 13, true);
    },
    // Néon : double filet qui respire, balisage qui défile
    neon:function(W, H, f){
      var per = 2 * (W + H);
      return '<rect class="cf-ln cf-glow" x="2" y="2" width="' + (W - 4) + '" height="' + (H - 4) + '" stroke-width="' + n2(2 * f + .5) + '">' + an('opacity', '.55;1;.55', 2.4) + '</rect>' +
        '<rect class="cf-ln" x="9" y="9" width="' + (W - 18) + '" height="' + (H - 18) + '" stroke-dasharray="2 10" opacity=".8">' + an('stroke-dashoffset', '0;-' + Math.round(per / 4), 6) + '</rect>';
    },
    // Flashs : éclairs de lumière qui balayent la bannière
    flash:function(W, H, f){
      var id = 'cfg' + (++uid);
      return '<defs><linearGradient id="' + id + '" x1="0" x2="1"><stop offset="0" stop-color="currentColor" stop-opacity="0"/><stop offset=".5" stop-color="currentColor" stop-opacity=".35"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' +
        brackets(W, H, 18 * f) +
        '<g transform="skewX(-20)"><rect y="0" height="' + H + '" width="' + n2(W * .18) + '" fill="url(#' + id + ')" x="-' + n2(W * .4) + '">' + an('x', '-' + n2(W * .4) + ';' + n2(W * 1.4), 4.5) + '</rect></g>' +
        [0, 1, 2].map(function(i){
          var x = n2(R(.1, .9) * W), y = n2(R(.15, .85) * H), r = n2(R(5, 10) * f);
          return '<path class="cf-ln" d="M' + (x - r) + ' ' + y + 'H' + (x + r) + 'M' + x + ' ' + (y - r) + 'V' + (y + r) + '" opacity="0">' + an('opacity', '0;0;1;0', R(3, 5), beg()) + '</path>';
        }).join('');
    },
    // Éclairs : arcs électriques qui crépitent sur les bords
    bolts:function(W, H, f){
      var s = '';
      for(var k = 0; k < 4; k++){
        var side = k % 4, pts = [], steps = 7;
        for(var i = 0; i <= steps; i++){
          var t = i / steps;
          if(side === 0) pts.push(n2(R(.1, .3) * W + t * W * .4) + ',' + n2(R(3, 14) * f));
          else if(side === 1) pts.push(n2(W - R(3, 14) * f) + ',' + n2(R(.2, .3) * H + t * H * .5));
          else if(side === 2) pts.push(n2(R(.55, .65) * W + t * W * .35) + ',' + n2(H - R(3, 14) * f));
          else pts.push(n2(R(3, 14) * f) + ',' + n2(R(.25, .35) * H + t * H * .5));
        }
        s += '<polyline class="cf-ln cf-glow" points="' + pts.join(' ') + '" opacity="0">' + an('opacity', '0;0;0;1;.2;1;0;0', R(2.5, 4.5), beg()) + '</polyline>';
      }
      return brackets(W, H, 16 * f) + s;
    },
    // Glitch : bandes de signal qui sautent
    glitch:function(W, H, f){
      var s = '';
      for(var i = 0; i < 7; i++){
        var y = n2(R(0, H)), h = n2(R(1, 5) * f), w = n2(R(.15, .6) * W), x = n2(R(0, W - w));
        s += '<rect class="cf-fill" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" opacity="0">' +
          an('opacity', '0;0;.7;0;.4;0', R(1.6, 3.2), beg() + ' calcMode="discrete"') + an('x', x + ';' + n2(x + R(-30, 30)) + ';' + x, R(.4, 1.2), ' calcMode="discrete"') + '</rect>';
      }
      return '<rect class="cf-ln" x="3" y="3" width="' + (W - 6) + '" height="' + (H - 6) + '" opacity=".6">' + an('x', '3;5;2;3', .9, ' calcMode="discrete"') + '</rect>' + s;
    },
    // Poches pleines : des crédits qui montent
    fifteen:function(W, H, f){
      var s = '', n = count(W, H, 9000, 4, 16);
      for(var i = 0; i < n; i++){
        var x = n2(R(10, W - 10)), r = n2(R(4, 7) * f), du = R(4, 8);
        s += '<g opacity="0"><circle class="cf-ln" cx="' + x + '" cy="0" r="' + r + '"/><path class="cf-ln" d="M' + (x - r * .45) + ' 0H' + n2(x + r * .45) + '"/>' +
          (reduced ? '' : '<animateTransform attributeName="transform" type="translate" values="0 ' + (H + 10) + ';0 ' + n2(H * .2) + '" dur="' + n2(du) + 's"' + beg() + ' repeatCount="indefinite"/>') +
          an('opacity', '0;.9;0', du, beg()) + '</g>';
      }
      return brackets(W, H, 16 * f) + s;
    },
    // Cœurs
    hearts:function(W, H, f){
      var s = '', n = count(W, H, 9000, 4, 14);
      for(var i = 0; i < n; i++){
        var x = n2(R(14, W - 14)), k = n2(R(.5, .9) * f), du = R(5, 9);
        s += '<g opacity="0"><path class="cf-ln" transform="translate(' + x + ' 0) scale(' + k + ')" d="M0 6C-3-1-12 0-8 8L0 15 8 8C12 0 3-1 0 6Z"/>' +
          (reduced ? '' : '<animateTransform attributeName="transform" type="translate" values="0 ' + (H + 10) + ';0 ' + n2(H * .1) + '" dur="' + n2(du) + 's"' + beg() + ' repeatCount="indefinite"/>') +
          an('opacity', '0;.85;0', du, beg()) + '</g>';
      }
      return brackets(W, H, 16 * f) + s;
    },
    // Éclats : vitre fissurée
    shatter:function(W, H, f){
      var s = '', n = count(W, H, 30000, 2, 5);
      for(var i = 0; i < n; i++){
        var side = i % 4, x = side === 1 ? W : side === 3 ? 0 : R(.1, .9) * W, y = side === 0 ? 0 : side === 2 ? H : R(.1, .9) * H;
        var dx = side === 1 ? -1 : side === 3 ? 1 : R(-.5, .5), dy = side === 0 ? 1 : side === 2 ? -1 : R(-.5, .5);
        var len = Math.min(W, H) * R(.25, .45), pts = [n2(x) + ',' + n2(y)];
        for(var k = 1; k <= 6; k++){ x += dx * len / 6 + R(-6, 6) * f; y += dy * len / 6 + R(-6, 6) * f; pts.push(n2(x) + ',' + n2(y)); }
        s += '<polyline class="cf-ln" points="' + pts.join(' ') + '">' + an('opacity', '.9;.35;.9', R(3, 6), beg()) + '</polyline>';
      }
      return '<rect class="cf-ln cf-dim" x="3" y="3" width="' + (W - 6) + '" height="' + (H - 6) + '"/>' + s;
    },
    // Vitesse lumière : étoiles étirées
    route:function(W, H, f){
      var s = '', n = count(W, H, 2200, 8, 50);
      for(var i = 0; i < n; i++){
        var y = n2(R(4, H - 4)), l = n2(R(20, 90) * f), du = R(.6, 1.8);
        s += '<rect class="cf-fill" y="' + y + '" height="' + n2(Math.max(.8, f)) + '" width="' + l + '" x="' + W + '" opacity="' + n2(R(.2, .7)) + '">' + an('x', W + ';-' + l, du, beg()) + '</rect>';
      }
      return brackets(W, H, 16 * f) + s;
    },
    // Armée : chevrons qui avancent au pas
    ammo:function(W, H, f){
      var s = '', step = 18 * f, n = Math.ceil(W / step) + 2, y = H - 12 * f;
      for(var i = 0; i < n; i++) s += '<path class="cf-ln" d="M' + n2(i * step) + ' ' + n2(y - 5 * f) + 'l' + n2(5 * f) + ' ' + n2(5 * f) + 'l-' + n2(5 * f) + ' ' + n2(5 * f) + '"/>';
      var tr = '';
      for(var k = 0; k < 4; k++){ var ty = n2(R(.1, .45) * H); tr += '<rect class="cf-fill" y="' + ty + '" height="1.2" width="' + n2(30 * f) + '" x="-40" opacity=".6">' + an('x', '-40;' + W, R(1.2, 2.4), beg()) + '</rect>'; }
      return brackets(W, H, 16 * f) + '<g>' + s + (reduced ? '' : '<animateTransform attributeName="transform" type="translate" values="-' + n2(step) + ' 0;0 0" dur="1s" repeatCount="indefinite"/>') + '</g>' + tr;
    },
    // Poignée de main : deux flèches qui se rejoignent, onde au centre
    coins:function(W, H, f){
      var cx = W / 2, cy = H - 18 * f, a = 26 * f;
      return brackets(W, H, 18 * f) +
        '<path class="cf-ln" d="M' + n2(cx - a * 2.2) + ' ' + n2(cy) + 'H' + n2(cx - a * .4) + 'm-6 -5l6 5-6 5"/>' +
        '<path class="cf-ln" d="M' + n2(cx + a * 2.2) + ' ' + n2(cy) + 'H' + n2(cx + a * .4) + 'm6 -5l-6 5 6 5"/>' +
        '<circle class="cf-ln" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="4">' + an('r', '3;' + n2(a), 2.4) + an('opacity', '1;0', 2.4) + '</circle>' +
        '<circle class="cf-fill cf-glow" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(2.5 * f + .5) + '"/>';
    },
    // Bombardement : bouclier hexagonal et impacts
    shield:function(W, H, f){
      var id = 'cfh' + (++uid), hx = 14 * f, s = '';
      for(var i = 0; i < 5; i++){
        var x = n2(R(.08, .92) * W), y = n2(R(.15, .85) * H), du = R(2.5, 4.5), r = n2(R(18, 40) * f);
        s += '<circle class="cf-ln" cx="' + x + '" cy="' + y + '" r="1" opacity="0">' + an('r', '1;' + r, du, beg()) + an('opacity', '0;1;0', du, beg()) + '</circle>';
      }
      return '<defs><pattern id="' + id + '" width="' + n2(hx * 1.732) + '" height="' + n2(hx * 3) + '" patternUnits="userSpaceOnUse"><path class="cf-ln cf-dim" d="M0 ' + n2(hx * .5) + 'L' + n2(hx * .866) + ' 0 ' + n2(hx * 1.732) + ' ' + n2(hx * .5) + 'V' + n2(hx * 1.5) + 'L' + n2(hx * .866) + ' ' + n2(hx * 2) + ' 0 ' + n2(hx * 1.5) + 'Z M' + n2(hx * .866) + ' ' + n2(hx * 2) + 'V' + n2(hx * 3) + '"/></pattern></defs>' +
        '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')" opacity=".5"/>' + brackets(W, H, 18 * f) + s;
    },
    // Pyro : une géante rouge qui pulse
    pyro:function(W, H, f){
      var id = 'cfp' + (++uid), cx = W - H * .45, cy = H * .5, r = H * .32;
      return '<defs><radialGradient id="' + id + '"><stop offset="0" stop-color="currentColor" stop-opacity=".9"/><stop offset=".55" stop-color="currentColor" stop-opacity=".25"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>' +
        '<circle cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r * 1.8) + '" fill="url(#' + id + ')">' + an('r', n2(r * 1.6) + ';' + n2(r * 1.95) + ';' + n2(r * 1.6), 4) + '</circle>' +
        '<circle class="cf-ln" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r) + '"/>' +
        [1.35, 1.75].map(function(k, i){ return '<circle class="cf-ln cf-dim" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r * k) + '" stroke-dasharray="3 7">' + an('stroke-dashoffset', '0;' + (i ? '-' : '') + '60', 12 + i * 6) + '</circle>'; }).join('') +
        brackets(W, H, 16 * f);
    },
    // Stanton : planète à anneau et lune en orbite
    stanton:function(W, H, f){
      var cx = W - H * .5, cy = H * .55, r = H * .24;
      return '<circle class="cf-ln" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r) + '"/>' +
        '<path class="cf-ln cf-dim" d="M' + n2(cx - r) + ' ' + n2(cy) + 'a' + n2(r) + ' ' + n2(r * .35) + ' 0 0 0 ' + n2(2 * r) + ' 0"/>' +
        '<ellipse class="cf-ln" cx="' + n2(cx) + '" cy="' + n2(cy) + '" rx="' + n2(r * 1.9) + '" ry="' + n2(r * .45) + '" transform="rotate(-12 ' + n2(cx) + ' ' + n2(cy) + ')"/>' +
        '<circle class="cf-fill cf-glow" r="' + n2(3 * f + 1) + '">' + (reduced ? '' : '<animateMotion dur="10s" repeatCount="indefinite" path="M' + n2(cx - r * 2.6) + ' ' + n2(cy) + 'a' + n2(r * 2.6) + ' ' + n2(r * .9) + ' 0 1 0 ' + n2(r * 5.2) + ' 0a' + n2(r * 2.6) + ' ' + n2(r * .9) + ' 0 1 0 -' + n2(r * 5.2) + ' 0"/>') + '</circle>' +
        brackets(W, H, 16 * f);
    },
    // Nyx : ceinture d'astéroïdes et nébuleuse
    nyx:function(W, H, f){
      var id = 'cfn' + (++uid), cx = W * .78, cy = H * .5, s = '';
      for(var i = 0; i < 40; i++){
        var a = R(0, Math.PI * 2), rx = H * R(.55, .75), ry = H * R(.16, .26);
        s += '<circle class="cf-fill" cx="' + n2(cx + Math.cos(a) * rx) + '" cy="' + n2(cy + Math.sin(a) * ry) + '" r="' + n2(R(.6, 1.8) * f) + '" opacity="' + n2(R(.25, .8)) + '"/>';
      }
      return '<defs><radialGradient id="' + id + '" cx="70%" cy="40%" r="60%"><stop offset="0" stop-color="currentColor" stop-opacity=".22"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></radialGradient></defs>' +
        '<rect width="' + W + '" height="' + H + '" fill="url(#' + id + ')"/>' +
        '<g>' + s + (reduced ? '' : '<animateTransform attributeName="transform" type="rotate" values="0 ' + n2(cx) + ' ' + n2(cy) + ';360 ' + n2(cx) + ' ' + n2(cy) + '" dur="120s" repeatCount="indefinite"/>') + '</g>' +
        '<circle class="cf-ln" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(H * .12) + '"/>' + brackets(W, H, 16 * f);
    },
    // Forge : étincelles et ligne de chaleur
    forge:function(W, H, f){
      var s = '', n = count(W, H, 3500, 6, 30);
      for(var i = 0; i < n; i++){
        var x = n2(R(.05, .95) * W), du = R(1.6, 3.4), dx = n2(R(-20, 20));
        s += '<circle class="cf-fill cf-glow" r="' + n2(R(.8, 1.8) * f) + '" cx="' + x + '" cy="' + H + '" opacity="0">' +
          an('cy', H + ';' + n2(H * R(.2, .6)), du, beg()) + an('cx', x + ';' + n2(+x + +dx), du, beg()) + an('opacity', '1;0', du, beg()) + '</circle>';
      }
      return '<path class="cf-ln cf-glow" d="M0 ' + (H - 2) + 'H' + W + '">' + an('opacity', '.4;1;.4', 1.8) + '</path>' + brackets(W, H, 16 * f) + s;
    },
    // Largage : caisses sous parachute
    crates:function(W, H, f){
      var s = '', n = count(W, H, 16000, 2, 6);
      for(var i = 0; i < n; i++){
        var x = n2(R(.08, .92) * W), k = R(.7, 1) * f, du = R(6, 10), c = 7 * k;
        s += '<g opacity="0"><path class="cf-ln" d="M' + n2(x - c * 1.6) + ' -' + n2(c * 3) + 'a' + n2(c * 1.6) + ' ' + n2(c * 1.2) + ' 0 0 1 ' + n2(c * 3.2) + ' 0M' + n2(x - c * 1.6) + ' -' + n2(c * 3) + 'L' + n2(x - c * .5) + ' -' + n2(c) + 'M' + n2(x + c * 1.6) + ' -' + n2(c * 3) + 'L' + n2(x + c * .5) + ' -' + n2(c) + '"/>' +
          '<rect class="cf-ln" x="' + n2(x - c * .6) + '" y="-' + n2(c) + '" width="' + n2(c * 1.2) + '" height="' + n2(c * 1.2) + '"/>' +
          (reduced ? '' : '<animateTransform attributeName="transform" type="translate" values="0 0;0 ' + n2(H + c * 4) + '" dur="' + n2(du) + 's"' + beg() + ' repeatCount="indefinite"/>') +
          an('opacity', '0;.9;.9;0', du, beg()) + '</g>';
      }
      return brackets(W, H, 16 * f) + s;
    },
    // Manœuvre : un vaisseau et sa traînée
    trail:function(W, H, f){
      var p = 'M-20 ' + n2(H * .7) + ' C' + n2(W * .25) + ' ' + n2(H * .05) + ' ' + n2(W * .55) + ' ' + n2(H * 1.05) + ' ' + n2(W + 20) + ' ' + n2(H * .3);
      return '<path class="cf-ln cf-dim" d="' + p + '" stroke-dasharray="4 6"/>' + brackets(W, H, 16 * f) +
        (reduced ? '' : '<g class="cf-fill cf-glow"><path d="M0 -' + n2(5 * f + 1) + 'L' + n2(4 * f + 1) + ' ' + n2(5 * f + 1) + 'L0 ' + n2(3 * f) + 'L-' + n2(4 * f + 1) + ' ' + n2(5 * f + 1) + 'Z" transform="rotate(90)"/><animateMotion dur="7s" repeatCount="indefinite" rotate="auto" path="' + p + '"/></g>');
    },
    // Vue sur la ville : silhouette et fenêtres qui s'allument
    skyline:function(W, H, f){
      var x = 0, pts = [], win = '', base = H;
      while(x < W){
        var w = R(18, 46) * f, h = R(.15, .45) * H;
        pts.push(n2(x) + ',' + n2(base - h), n2(x + w) + ',' + n2(base - h));
        for(var k = 0; k < 3; k++){
          if(Math.random() < .6) win += '<rect class="cf-fill" x="' + n2(x + R(3, w - 6)) + '" y="' + n2(base - R(6, h - 4)) + '" width="' + n2(2.2 * f) + '" height="' + n2(2.2 * f) + '" opacity=".2">' + an('opacity', '.15;.9;.15', R(3, 8), beg()) + '</rect>';
        }
        x += w;
      }
      return '<polyline class="cf-ln" points="0,' + base + ' ' + pts.join(' ') + ' ' + W + ',' + base + '"/>' + win + brackets(W, H, 16 * f);
    },
    // Falaise glacée : courbes de niveau et neige
    cliff:function(W, H, f){
      var s = '', lines = '';
      for(var c = 0; c < 4; c++){
        var pts = [];
        for(var x = 0; x <= W; x += W / 10) pts.push(n2(x) + ',' + n2(H - (c * 8 + 10) * f - Math.sin(x / W * 5 + c) * 8 * f - (x / W) * H * .25));
        lines += '<polyline class="cf-ln' + (c ? ' cf-dim' : '') + '" points="' + pts.join(' ') + '"/>';
      }
      var n = count(W, H, 3000, 8, 40);
      for(var i = 0; i < n; i++){
        var sx = n2(R(0, W)), du = R(4, 9);
        s += '<circle class="cf-fill" r="' + n2(R(.6, 1.5) * f) + '" cx="' + sx + '" cy="-5" opacity="' + n2(R(.3, .8)) + '">' + an('cy', '-5;' + (H + 5), du, beg()) + an('cx', sx + ';' + n2(sx - R(10, 40)), du, beg()) + '</circle>';
      }
      return lines + s + brackets(W, H, 16 * f);
    },
    // Poste de pilotage : verrière, horizon et réticule
    cockpit:function(W, H, f){
      var cx = W / 2, cy = H / 2, r = 10 * f;
      return '<path class="cf-ln" d="M0 ' + n2(H * .15) + 'L' + n2(W * .14) + ' 0M' + W + ' ' + n2(H * .15) + 'L' + n2(W * .86) + ' 0M0 ' + n2(H * .85) + 'L' + n2(W * .1) + ' ' + H + 'M' + W + ' ' + n2(H * .85) + 'L' + n2(W * .9) + ' ' + H + '"/>' +
        '<g>' + '<path class="cf-ln cf-dim" d="M' + n2(cx - W * .3) + ' ' + n2(cy) + 'H' + n2(cx - r * 2) + 'M' + n2(cx + r * 2) + ' ' + n2(cy) + 'H' + n2(cx + W * .3) + '"/>' +
          [-2, -1, 1, 2].map(function(k){ return '<path class="cf-ln cf-dim" d="M' + n2(cx - W * .05) + ' ' + n2(cy + k * 14 * f) + 'H' + n2(cx + W * .05) + '"/>'; }).join('') +
          (reduced ? '' : '<animateTransform attributeName="transform" type="rotate" values="-4 ' + n2(cx) + ' ' + n2(cy) + ';4 ' + n2(cx) + ' ' + n2(cy) + ';-4 ' + n2(cx) + ' ' + n2(cy) + '" dur="8s" repeatCount="indefinite"/>') + '</g>' +
        '<circle class="cf-ln" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(r) + '"/><circle class="cf-fill" cx="' + n2(cx) + '" cy="' + n2(cy) + '" r="' + n2(1.5 * f + .5) + '"/>';
    },
    // Lumière divine : rayons depuis le haut
    godray:function(W, H, f){
      var id = 'cfr' + (++uid), s = '';
      for(var i = 0; i < 5; i++){
        var x = R(.05, .75) * W, w = R(.04, .1) * W;
        s += '<polygon points="' + n2(x) + ',0 ' + n2(x + w) + ',0 ' + n2(x + w + H * .6) + ',' + H + ' ' + n2(x + H * .6 - w) + ',' + H + '" fill="url(#' + id + ')" opacity=".5">' + an('opacity', '.15;.6;.15', R(4, 8), beg()) + '</polygon>';
      }
      return '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".55"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>' + s + brackets(W, H, 16 * f);
    },
    // Caverne luminescente : roche et spores
    cavern:function(W, H, f){
      var top = [], bot = [], s = '';
      for(var x = 0; x <= W; x += W / 14){ top.push(n2(x) + ',' + n2(R(2, 16) * f + (Math.random() < .3 ? R(8, 22) * f : 0))); bot.push(n2(x) + ',' + n2(H - R(2, 14) * f - (Math.random() < .3 ? R(6, 18) * f : 0))); }
      for(var i = 0; i < count(W, H, 7000, 5, 18); i++){
        s += '<circle class="cf-fill cf-glow" cx="' + n2(R(0, W)) + '" cy="' + n2(R(.2, .8) * H) + '" r="' + n2(R(1, 2.4) * f) + '" opacity=".2">' + an('opacity', '.1;.9;.1', R(3, 7), beg()) + '</circle>';
      }
      return '<polyline class="cf-ln" points="' + top.join(' ') + '"/><polyline class="cf-ln" points="' + bot.join(' ') + '"/>' + s;
    }
  };

  /* ------------------------------------------------------------------ moteur : remplace applyShopFrame */
  var ro = null;
  function draw(host){
    var layer = host.querySelector(':scope > .shop-frame-layer'); if(!layer) return;
    var key = layer.getAttribute('data-k');
    var W = Math.max(60, Math.round(host.clientWidth || 120)), H = Math.max(40, Math.round(host.clientHeight || 80));
    var f = Math.max(.35, Math.min(1.2, H / 200));
    layer.__wh = W + 'x' + H;
    var fn = F[key];
    layer.innerHTML = fn ? '<svg viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" aria-hidden="true">' + fn(W, H, f) + '</svg>' : '';
  }
  function applyFrame(host, key){
    if(!host) return;
    var layer = host.querySelector(':scope > .shop-frame-layer');
    host.querySelectorAll(':scope > .shop-frame-extra').forEach(function(e){ e.remove(); });
    if(!key || key === 'none' || !F[key]){ if(layer) layer.remove(); return; }
    if(layer && layer.getAttribute('data-k') === key && layer.classList.contains('cu-frm')) return;
    if(!layer){ layer = d.createElement('div'); host.appendChild(layer); }
    layer.className = 'shop-frame-layer cu-frm cf-' + key;
    layer.setAttribute('data-k', key);
    layer.removeAttribute('style'); layer.dataset.built = '1';
    draw(host);
    if(!ro && window.ResizeObserver){
      ro = new ResizeObserver(function(es){
        es.forEach(function(e){
          var h = e.target, l = h.querySelector(':scope > .shop-frame-layer.cu-frm'); if(!l) return;
          var wh = Math.round(h.clientWidth) + 'x' + Math.round(h.clientHeight);
          if(l.__wh && l.__wh !== wh){ var a = l.__wh.split('x'), b = wh.split('x'); if(Math.abs(a[0] - b[0]) > 12 || Math.abs(a[1] - b[1]) > 12){ clearTimeout(h.__cft); h.__cft = setTimeout(function(){ draw(h); }, 160); } }
        });
      });
    }
    if(ro && !host.__cfo){ host.__cfo = true; ro.observe(host); }
  }

  /* ------------------------------------------------------------------ pictogrammes des rangs (4 carrières) */
  // Insigne HUD : forme propre à la carrière (hexagone vendeur, losange coursier, cercle jobber, pentagone explorateur),
  // symbole au centre, barrettes sous l'insigne (1 à 3), ailes pour le rang maximum.
  var SHAPE = {
    seller:'<path d="M16 2.5 26 8.2v11.6L16 25.5 6 19.8V8.2Z"/>',
    courier:'<path d="M16 2 27.5 14 16 26 4.5 14Z"/>',
    jobber:'<circle cx="16" cy="14" r="11"/>',
    explorer:'<path d="M16 1.8 28 10.6 23.4 24.7H8.600L4 10.600Z"/>'
  };
  var SYM = {
    seller:'<path d="M12 11.5h8l-1 7h-6z"/><path d="M13.5 11.5a2.5 2.5 0 0 1 5 0"/>',
    courier:'<path d="M16 8.5 20.5 18 16 15.6 11.5 18Z"/>',
    jobber:'<circle cx="16" cy="14" r="4.2"/><path d="M16 6.5v3M16 18.5v3M8.5 14h3M20.5 14h3"/>',
    explorer:'<path d="M9.800 19.500 14.600 11l3 4.800 1.700-2.300 3 6zM14.600 11V6.500l3.600 1.500-3.600 1.500"/>'
  };
  function rankSvg(kind, tier){
    var bars = '';
    var ys = [28, 30.5, 33];
    for(var k = 0; k < Math.min(tier, 3); k++) bars += '<path d="M10.5 ' + ys[k] + 'l5.5 2 5.5-2"/>';
    var wings = tier >= 4 ? '<path d="M5 10 1 8.5M5 14H.5M5 18l-4 1.5M27 10l4-1.5M27 14h4.5M27 18l4 1.5"/>' : '';
    return '<svg class="cu-rk" viewBox="-1 0 34 36" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square" stroke-linejoin="miter" aria-hidden="true">' +
      '<g class="cu-rk-s">' + SHAPE[kind] + '</g>' + (tier >= 3 ? '<g opacity=".45" transform="translate(16 14) scale(.72) translate(-16 -14)">' + SHAPE[kind] + '</g>' : '') +
      '<g class="cu-rk-y">' + SYM[kind] + '</g>' + bars + wings + '</svg>';
  }
  var JOBBER_RANKS = [ { key:'freelancer', min:0, max:4 }, { key:'mercenary', min:5, max:14 }, { key:'veteran', min:15, max:24 }, { key:'legend', min:25, max:Infinity } ];
  var EXPLORER_RANKS = [ { key:'scout', min:0, max:4 }, { key:'pathfinder', min:5, max:14 }, { key:'cartographer', min:15, max:24 }, { key:'pioneer', min:25, max:Infinity } ];
  var RANK_LBL = {
    fr:{ novice:'Novice', trader:'Trader', merchant:'Marchand', tycoon:'Magnat', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', freelancer:'Freelance', mercenary:'Mercenaire', veteran:'Vétéran', legend:'Légende', scout:'Éclaireur', pathfinder:'Pisteur', cartographer:'Cartographe', pioneer:'Pionnier' },
    en:{ novice:'Novice', trader:'Trader', merchant:'Merchant', tycoon:'Tycoon', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', freelancer:'Freelancer', mercenary:'Mercenary', veteran:'Veteran', legend:'Legend', scout:'Scout', pathfinder:'Pathfinder', cartographer:'Cartographer', pioneer:'Pioneer' }
  };
  function installRanks(){
    var order = { seller:['novice','trader','merchant','tycoon'], courier:['rookie','junior','senior','master'] };
    try{ order.seller.forEach(function(k, i){ SELLER_RANK_ICONS[k] = rankSvg('seller', i + 1); }); }catch(e){}
    try{ order.courier.forEach(function(k, i){ RANK_ICONS[k] = rankSvg('courier', i + 1); }); }catch(e){}
  }
  function rankOf(kind, n){
    n = n || 0;
    var list = kind === 'jobber' ? JOBBER_RANKS : kind === 'explorer' ? EXPLORER_RANKS : kind === 'seller' ? (window.__cuSR || [ { key:'novice', min:0, max:4 }, { key:'trader', min:5, max:14 }, { key:'merchant', min:15, max:24 }, { key:'tycoon', min:25, max:Infinity } ])
      : [ { key:'rookie', min:0, max:4 }, { key:'junior', min:5, max:14 }, { key:'senior', min:15, max:24 }, { key:'master', min:25, max:Infinity } ];
    var i = list.findIndex(function(r){ return n >= r.min && n <= r.max; }); if(i < 0) i = 0;
    var r = list[i], nx = list[i + 1] || null;
    return { key:r.key, tier:i + 1, next:nx ? nx.key : null, nextAt:nx ? nx.min : null, from:r.min,
      pct: nx ? Math.max(0, Math.min(100, Math.round((n - r.min) / (nx.min - r.min) * 100))) : 100 };
  }

  /* ------------------------------------------------------------------ éditeur : l'aperçu = la vraie bannière */
  function pvLabel(){ return (window.CU && window.CU.lang() === 'en') ? 'Live preview — your company banner' : 'Aperçu en direct — la bannière de ton entreprise'; }
  function updatePreview(){
    var orig = $('shopLivePreview'); if(!orig) return;
    var wrap = orig.parentNode, pv = $('cuPv');
    if(!pv){
      pv = d.createElement('div'); pv.id = 'cuPv'; pv.className = 'cu-ph cu-pv';
      pv.innerHTML = '<div class="cu-ph-cover shop-texture-host"><div class="shop-texture-layer"></div></div><div class="cu-ph-body"><div class="cu-ph-logo"><div></div></div><div class="cu-ph-id"><div class="cu-ph-nm"><h1 class="cu-ph-name"></h1></div><p class="cu-ph-desc"></p><div class="cu-ph-meta"></div></div></div>';
      wrap.insertBefore(pv, orig);
    }
    var lbl = wrap.parentNode && wrap.parentNode.querySelector('.shop-preview-label'); if(lbl) lbl.textContent = pvLabel();
    var col = '#ffa43a', tex = 'dots', frame = 'none';
    try{ col = selectedShopColor; }catch(e){} try{ tex = selectedShopTexture; }catch(e){} try{ frame = selectedShopFrame; }catch(e){}
    pv.style.setProperty('--accent', col); pv.style.setProperty('--accent-dim', col + '55');
    var fp = $('shopFramePicker'); if(fp){ fp.style.setProperty('--accent', col); fp.style.setProperty('--accent-dim', col + '55'); }
    if(window.CUProfile) window.CUProfile.cover(pv.querySelector('.cu-ph-cover'), tex, frame);
    pv.querySelector('.cu-ph-name').textContent = ($('shopLivePreviewName') || {}).textContent || '';
    pv.querySelector('.cu-ph-desc').textContent = ($('shopLivePreviewDesc') || {}).textContent || '';
    var loc = $('shopLivePreviewLoc');
    pv.querySelector('.cu-ph-meta').innerHTML = loc && !loc.hidden ? '<span>' + loc.innerHTML + '</span>' : '';
    var img = $('shopLogoPreviewImg'), logo = pv.querySelector('.cu-ph-logo > div');
    var src = img && !img.hidden ? img.src : '';
    var nm = pv.querySelector('.cu-ph-name').textContent || '?';
    var want = src ? '<img loading="lazy" decoding="async" src="' + src.replace(/"/g, '&quot;') + '" alt="">' : '<span>' + nm.charAt(0).toUpperCase().replace(/[<>&]/g, '') + '</span>';
    if(logo.__h !== want){ logo.innerHTML = want; logo.__h = want; }
  }

  /* ------------------------------------------------------------------ démarrage */
  // Cadres : on garde les animations d'origine d'index.html (préférées). Passer à true pour réactiver les cadres HUD.
  var HUD_FRAMES = false;
  function init(){
    if(HUD_FRAMES && typeof window.applyShopFrame === 'function') window.applyShopFrame = applyFrame;
    installRanks();
    var o = window.updateShopLivePreview;
    if(typeof o === 'function') window.updateShopLivePreview = function(){ var r = o.apply(this, arguments); try{ updatePreview(); }catch(e){ console.warn(e); } return r; };
    // les vignettes déjà construites avec l'ancien moteur sont redessinées
    if(HUD_FRAMES) d.querySelectorAll('.shop-frame-layer:not(.cu-frm)').forEach(function(l){
      var m = /frame-([a-z]+)/.exec(l.className); var host = l.parentNode;
      if(m && host){ l.remove(); applyFrame(host, m[1]); }
    });
  }
  window.CURanks = { svg:rankSvg, of:rankOf, label:function(k){ var L = (window.CU && window.CU.lang() === 'en') ? 'en' : 'fr'; try{ var t = T[LANG]; var v = (t.sellerRankLabels && t.sellerRankLabels[k]) || (t.rankLabels && t.rankLabels[k]); if(v) return v; }catch(e){} return RANK_LBL[L][k] || k; }, JOBBER:JOBBER_RANKS };
  window.CUFrames = { apply:applyFrame, keys:Object.keys(F) };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
