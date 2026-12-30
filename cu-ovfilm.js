/* =====================================================================
   COURIERS UNITED · Le film de l'overlay (page Overlay)
   Vue cockpit : l'overlay vit par-dessus le jeu, chapitre par chapitre (vol, job, terminal, messages, secours, retour).
   Tout dépend d'une seule horloge (t, en secondes) : FLAGS dit quels éléments sont visibles à chaque instant, le CSS anime le
   passage de l'un à l'autre. On peut donc sauter à n'importe quel chapitre, mettre en pause, ou relancer, sans rien casser.
   Décor : un canvas (étoiles, planète, saut quantique, sol lunaire). Il ne tourne que si le film est à l'écran et en lecture.

   var f = CUOvFilm.mount(el, { lang:function(){ return 'fr'|'en'; } });  f.play() · f.pause() · f.seek(chapitre) · f.destroy()
   Styles : cu-ovfilm.css
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, END = 48;
  var CH = [0, 6, 13, 24, 30.4, 42.4];
  // [drapeau, début, fin]
  var FLAGS = [
    ['jump', 0, 4.2], ['dock', .9, 14], ['mark', 2, 5.6],
    ['job', 6.6, 12.4], ['ok', 9.5, 12.4], ['n1', 10, END],
    ['kj', 8.1, 10.1], ['pj', 9.2, 9.6],
    ['kf', 12.9, 14.7], ['pf', 13.7, 14.1], ['term', 14, 29.8],
    ['cur', 15.4, 18.2], ['cur1', 16, 18.2], ['click', 17.1, 17.5], ['trade', 17.4, 24.2], ['r1', 18.2, 24.2], ['r2', 20.8, 24.2],
    ['msg', 24, 29.8], ['m1', 24.7, 29.8], ['type', 26, 27.7], ['m2', 27.8, 29.8],
    ['ke', 28.9, 30.3], ['pe', 29.5, 29.9], ['dock', 30, 34.8],
    ['hit', 30.5, 31.1], ['moon', 30.8, 42.3], ['card', 32, 34.8], ['kj', 33.1, 35], ['pj', 34.2, 34.6],
    ['sos', 34.9, 41.8], ['come', 38, 41.8], ['near', 38.3, 41.8],
    ['end', 43, END]
  ];
  var TX = {
    fr:{ ch:['En vol', 'Un job', 'Le site', 'Messages', 'Secours', 'Retour'], play:'Lecture', pause:'Pause', full:'Plein écran', film:'L\'overlay en vol',
      cap:[[.6, 5.7, 'Tu voles.', 'Ton vaisseau en direct, dans ce coin.'], [6.4, 9.1, 'Un job tombe.', 'Il s\'affiche en plein vol.'], [9.4, 12.6, 'Il est à toi.', 'Les mains n\'ont pas quitté le manche.'], [14.2, 17.2, 'Tout le site, en jeu.', 'Une touche l\'ouvre, une touche le range.'],
        [18, 23.8, 'Tes routes, calculées.', 'Tu choisis, le cap reste à l\'écran.'], [24.4, 29.4, 'Réponds d\'ici.', 'Sans Alt+Tab, sans quitter ton siège.'], [31.4, 34.7, 'Tu tombes.', 'L\'overlay l\'a vu.'], [35.4, 37.9, 'Ton SOS est parti.', 'Tous les pilotes en ligne le reçoivent.'], [38.4, 41.7, 'On vient te chercher.', '']],
      on:'en ligne', job:'Nouveau job · Escorte', jobT:'Escorte cargo vers Pyro', take:'Prendre', okT:'Job accepté', okS:'L\'organisateur est prévenu',
      nav:['Dashboard', 'Market', 'Jobs', 'Trade', 'Raffinerie'], g:['Coque', 'Boucliers', 'Hydrogène', 'Quantum'], v:'Vitesse', k:'Contrat · en cours', dep:'Départ dans', st:['Inscrit', 'Rassemblement', 'Départ'], tasks:'Tâches en cours', rows:[['21:40', 'Escorte cargo vers Pyro', 'À l\'heure'], ['22:15', 'Quantainium · CRU-L1', 'Dans 35 min'], ['23:00', 'Soirée course Nyx', 'À l\'heure']],
      tr:'Tes meilleures routes', rt:['Sur place', 'Gros chargement', 'Vaut le voyage'], go:'Prendre cette route', comms:'Messagerie', m1:'On décolle de Ruin Station dans 5 min ?', m2:'J\'arrive. Quai 3.', now:'à l\'instant', w:'Écrire à Nomad_77',
      dk:'Tu es à terre', dt:'Demander une réanimation ?', db:'Lancer un SOS', call:'Appel en cours', come:'Nomad_77 arrive', place:'Daymar · Stanton', end:'Dans ton cockpit.', endS:'Gratuit · Windows 10 et 11', esc:'Échap' },
    en:{ ch:['In flight', 'A job', 'The site', 'Messages', 'Rescue', 'Back'], play:'Play', pause:'Pause', full:'Full screen', film:'The overlay in flight',
      cap:[[.6, 5.7, 'You\'re flying.', 'Your ship, live, in that corner.'], [6.4, 9.1, 'A job drops.', 'Right there, mid-flight.'], [9.4, 12.6, 'It\'s yours.', 'Your hands never left the stick.'], [14.2, 17.2, 'The whole site, in game.', 'One key opens it, one key puts it away.'],
        [18, 23.8, 'Your routes, worked out.', 'Pick one, the heading stays on screen.'], [24.4, 29.4, 'Reply from here.', 'No Alt+Tab, no leaving your seat.'], [31.4, 34.7, 'You go down.', 'The overlay saw it.'], [35.4, 37.9, 'Your SOS is out.', 'Every pilot online receives it.'], [38.4, 41.7, 'Someone\'s coming for you.', '']],
      on:'online', job:'New job · Escort', jobT:'Cargo escort to Pyro', take:'Take it', okT:'Job accepted', okS:'The host has been told',
      nav:['Dashboard', 'Market', 'Jobs', 'Trade', 'Refinery'], g:['Hull', 'Shields', 'Hydrogen', 'Quantum'], v:'Speed', k:'Contract · ongoing', dep:'Departure in', st:['Signed up', 'Rally point', 'Departure'], tasks:'Ongoing tasks', rows:[['21:40', 'Cargo escort to Pyro', 'On time'], ['22:15', 'Quantainium · CRU-L1', 'In 35 min'], ['23:00', 'Nyx race night', 'On time']],
      tr:'Your best routes', rt:['Right here', 'Bulk haul', 'Worth the trip'], go:'Take this route', comms:'Messages', m1:'Leaving Ruin Station in 5 min?', m2:'On my way. Dock 3.', now:'just now', w:'Write to Nomad_77',
      dk:'You\'re down', dt:'Call for a rescue?', db:'Send an SOS', call:'Call in progress', come:'Nomad_77 is coming', place:'Daymar · Stanton', end:'In your cockpit.', endS:'Free · Windows 10 and 11', esc:'Esc' }
  };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function reduced(){ try{ return w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  var CROSS = '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>';
  var IC = { nav:['<path d="M4 11l8-7 8 7v9H4z"/>', '<path d="M4 8h16l-1 12H5zM8 8V5h8v3"/>', '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', '<path d="M5 21V10l4 3V9l4 3V7l6 4v10z"/>'], chat:'<path d="M4 5h16v11H9l-5 4z"/>', shield:'<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.1 7.5 9.5 4.4-1.4 7.5-5.1 7.5-9.5V6z"/>', hull:'<path d="M12 3l2.3 7 6.2 5v3l-6-1.5-1 3.5h-3l-1-3.5-6 1.5v-3l6.2-5z"/>', fuel:'<path d="M6 20V5h8v15M4.5 20h11M14 9h2.5l2 2v6a1.5 1.5 0 0 1-3 0v-3H14"/>', heart:'<path d="M12 20.5 4.2 12.6a5 5 0 0 1 7.1-7.1l.7.8.7-.8a5 5 0 0 1 7.1 7.1z"/>', o2:'<path d="M12 3.5c3.6 4.3 5.5 7.3 5.5 10a5.5 5.5 0 0 1-11 0c0-2.7 1.9-5.7 5.5-10z"/>' };
  function svg(p, c){ return '<svg class="' + (c || 'i') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  function keys(cls, list){ return '<div class="ovf-keys ' + cls + '">' + list.map(function(k){ return '<kbd>' + esc(k) + '</kbd>'; }).join('<i>+</i>') + '</div>'; }

  /* premier plan : la verrière du cockpit, puis la visière du casque (scène du sol) */
  var COCKPIT = '<svg class="ovf-cock" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="ovfM" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#191613"/><stop offset="1" stop-color="#060505"/></linearGradient><linearGradient id="ovfL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--accent)" stop-opacity=".55"/><stop offset="1" stop-color="var(--accent)" stop-opacity="0"/></linearGradient></defs>' +
    '<path d="M0 0H1600V26L1130 14H470L0 26Z" fill="url(#ovfM)"/><path d="M0 0H120L330 640 250 900H0Z" fill="url(#ovfM)"/><path d="M1600 0H1480L1270 640 1350 900H1600Z" fill="url(#ovfM)"/>' +
    '<path d="M120 0 330 640M1480 0 1270 640" stroke="var(--accent)" stroke-opacity=".28" stroke-width="2" fill="none"/>' +
    '<path d="M0 900V742L330 640C520 700 640 716 800 716S1080 700 1270 640L1600 742V900Z" fill="url(#ovfM)"/><path d="M0 742 330 640C520 700 640 716 800 716S1080 700 1270 640L1600 742" stroke="var(--accent)" stroke-opacity=".42" stroke-width="2.5" fill="none"/>' +
    '<g class="ovf-inst"><path d="M610 768H990L1030 900H570Z" fill="#0b0a09" stroke="var(--accent)" stroke-opacity=".3"/><path d="M610 768H990" stroke="var(--accent)" stroke-opacity=".8"/><circle cx="800" cy="846" r="46" fill="none" stroke="var(--accent)" stroke-opacity=".35"/><circle cx="800" cy="846" r="24" fill="none" stroke="var(--accent)" stroke-opacity=".5"/><path class="sw" d="M800 846V800" stroke="var(--accent)" stroke-width="2"/>' +
    '<path d="M660 810h52M660 830h34M660 850h44M890 810h52M908 830h34M898 850h44" stroke="var(--accent)" stroke-opacity=".55" stroke-width="4"/><path d="M350 742l150 22 14 136H300z" fill="#0b0a09" stroke="var(--accent)" stroke-opacity=".22"/><path d="M1250 742l-150 22-14 136h214z" fill="#0b0a09" stroke="var(--accent)" stroke-opacity=".22"/><path d="M372 790h86M368 816h60M1142 790h86M1172 816h60" stroke="var(--accent)" stroke-opacity=".35" stroke-width="4"/></g></svg>';
  var VISOR = '<div class="ovf-visor" aria-hidden="true"><i></i><i></i></div>';

  function html(t){
    var nav = t.nav.map(function(n, i){ return '<span class="n' + i + '"><i>0' + (i + 1) + '</i><em>' + esc(n) + '</em></span>'; }).join('');
    return '<div class="ovf-view"><canvas class="ovf-sky" aria-hidden="true"></canvas>' + COCKPIT + VISOR + '<div class="ovf-flash" aria-hidden="true"></div><div class="ovf-fit"><div class="ovf-ui" aria-hidden="true">' +
      '<div class="ovf-ret"><i></i></div>' +
      '<div class="ovf-dock"><span class="lg"></span><span class="lv sh">' + svg(IC.hull) + '<b>92</b>' + svg(IC.shield) + '<b>75</b>' + svg(IC.fuel) + '<b>64</b></span><span class="lv ps">' + svg(IC.heart) + '<b>4</b>' + svg(IC.o2) + '<b>61</b></span><span class="c">' + svg(IC.nav[2]) + '<b class="z">0</b><b class="u">1</b></span><span class="c">' + svg(IC.chat) + '<b>2</b></span><kbd>ALT+F6</kbd></div><div class="ovf-mark"></div>' +
      '<div class="ovf-nt ovf-job"><span class="ic">' + svg(IC.shield) + '</span><div class="a"><small>' + esc(t.job) + '</small><b>' + esc(t.jobT) + '</b><p><u>80 000 aUEC</u> · Stanton</p><span class="bt">' + esc(t.take) + ' · Alt+J</span></div><div class="b"><small>' + svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>') + '</small><b>' + esc(t.okT) + '</b><p>' + esc(t.okS) + '</p></div><i class="lf"></i></div>' +
      '<div class="ovf-term"><header><svg class="rg" viewBox="0 0 64 64"><path d="M12.5 15.5A29 29 0 0 1 51.5 15.5M12.5 48.5A29 29 0 0 0 51.5 48.5M9 19.5A29 29 0 0 0 9 44.5M55 19.5A29 29 0 0 1 55 44.5"/><path class="h" d="M32 15l3.8 14 11.2 9.5v5L36.5 41 35 48h-6l-1.5-7L17 43.5v-5L28.2 29z"/></svg><b>Drake Cutlass Black</b>' + [92, 75, 64, 40].map(function(v, i){ return '<span class="ga"><small>' + esc(t.g[i]) + '</small><b>' + v + '<i>%</i></b><u><s style="width:' + v + '%"></s></u></span>'; }).join('') + '<span class="ga sp"><small>' + esc(t.v) + '</small><b>212<i>m/s</i></b></span></header><nav><span class="br"><span class="lg"></span><b>Couriers</b></span>' + nav + '</nav><div class="ovf-main">' +
        '<div class="ovf-dash"><section class="hero"><small>' + esc(t.k) + '</small><h4>' + esc(t.jobT) + '</h4><p><span>' + esc(t.dep) + '</span><b>00:04:12</b></p><ol>' + t.st.map(function(s, i){ return '<li class="' + (i < 1 ? 'd' : i === 1 ? 'o' : '') + '">' + esc(s) + '</li>'; }).join('') + '</ol></section>' +
          '<section class="rows"><h5>' + esc(t.tasks) + '</h5>' + t.rows.map(function(r){ return '<div><b>' + r[0] + '</b><span>' + esc(r[1]) + '</span><em>' + esc(r[2]) + '</em></div>'; }).join('') + '</section></div>' +
        '<div class="ovf-trade"><h4>' + esc(t.tr) + '</h4><svg viewBox="0 0 520 300" aria-hidden="true"><g class="or"><ellipse cx="250" cy="150" rx="90" ry="48"/><ellipse cx="250" cy="150" rx="160" ry="88"/><ellipse cx="250" cy="150" rx="232" ry="128"/></g><circle class="sun" cx="250" cy="150" r="9"/><g class="pl"><circle cx="112" cy="196" r="9"/><circle cx="336" cy="112" r="11"/><circle cx="432" cy="230" r="8"/><circle cx="196" cy="74" r="7"/></g>' +
          '<path class="p p1" pathLength="1" d="M112 196C170 130 260 90 336 112"/><path class="p p2" pathLength="1" d="M112 196C200 262 330 280 432 230"/><text x="112" y="224" text-anchor="middle">New Babbage</text><text class="t1" x="336" y="90" text-anchor="middle">Baijini Point</text><text class="t2" x="432" y="256" text-anchor="middle">Everus Harbor</text></svg>' +
          '<div class="cards">' + [['+110 400', '16 min'], ['+456 000', '42 min'], ['+396 000', '44 min']].map(function(c, i){ return '<div class="c' + i + '"><small>' + esc(t.rt[i]) + '</small><b>' + c[0] + '</b><span>' + c[1] + '</span></div>'; }).join('') + '</div><span class="bt">' + esc(t.go) + '</span></div>' +
      '</div></div>' +
      '<div class="ovf-comms"><header><b>' + esc(t.comms) + '</b></header><div class="who"><span class="av">NO</span><b>Nomad_77</b><i></i></div><div class="th"><p class="in m1">' + esc(t.m1) + '<small>' + esc(t.now) + '</small></p><p class="out m2">' + esc(t.m2) + '</p></div><div class="wr"><span class="ph">' + esc(t.w) + '</span><span class="ty">' + t.m2.split('').map(function(c, i){ return '<i style="--n:' + i + '">' + (c === ' ' ? '&nbsp;' : esc(c)) + '</i>'; }).join('') + '</span></div></div>' +
      '<div class="ovf-cur">' + '<svg viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z"/></svg><i></i></div>' +
      '<div class="ovf-nt ovf-down"><span class="ic">' + svg(CROSS) + '</span><div class="a"><small>' + esc(t.dk) + '</small><b>' + esc(t.dt) + '</b><span class="bt">' + esc(t.db) + ' · Alt+J</span></div><i class="lf"></i></div>' +
      '<div class="ovf-sos"><div class="sn"><i></i><i></i><i></i><u></u><em></em><b>' + svg(CROSS) + '</b></div><div class="tx"><h4 class="x1">' + esc(t.call) + '</h4><h4 class="x2">' + esc(t.come) + '</h4><p>' + esc(t.place) + ' · <u>50 000 aUEC</u></p></div></div>' +
      keys('kj', ['Alt', 'J']) + keys('kf', ['Alt', 'F6']) + keys('ke', [t.esc]) +
      '<div class="ovf-end"><span class="lg"></span><h3>' + esc(t.end) + '</h3><p>' + esc(t.endS) + '</p></div>' +
      '</div></div><div class="ovf-cap"><b></b><p></p></div><button type="button" class="ovf-big" data-f="pp" tabindex="-1" aria-hidden="true"></button></div>' +
      '<div class="ovf-bar"><button type="button" class="pp" data-f="pp"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="a" d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/><path class="b" d="M7 4.5 19 12 7 19.5z"/></svg></button><ol>' + t.ch.map(function(c, i){ return '<li><button type="button" data-f="ch" data-v="' + i + '"><i><b></b></i><span>' + esc(c) + '</span></button></li>'; }).join('') + '</ol><button type="button" class="fs" data-f="fs"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button></div>';
  }

  /* ------------------------------------------------------------------ décor */
  function sky(cv){
    var g = cv.getContext('2d'), W = 0, H = 0, acc = [255, 164, 58], stars = [], pl = null, gr = null, gf = null, seed = 7;
    function rnd(){ seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for(var i = 0; i < 420; i++) stars.push([rnd() * 2 - 1, rnd() * 2 - 1, rnd() * .95 + .05, rnd()]);
    function off(a, b){ var c = d.createElement('canvas'); c.width = Math.max(1, a | 0); c.height = Math.max(1, b | 0); return c; }
    function rgba(k, a, m){ m = m || 0; return 'rgba(' + acc.map(function(v, i){ return Math.round(v * k + (255 - v) * m); }).join(',') + ',' + a + ')'; }
    function bake(){
      // planète : disque ombré, bandes, atmosphère
      var R = Math.round(Math.max(W * .3, H * .46)), S = R * 2 + 120, c = pl = off(S, S), x = c.getContext('2d'), m = S / 2; seed = 11;
      var at = x.createRadialGradient(m, m, R * .96, m, m, R + 58); at.addColorStop(0, rgba(1, .5, .3)); at.addColorStop(.35, rgba(1, .16)); at.addColorStop(1, rgba(1, 0)); x.fillStyle = at; x.fillRect(0, 0, S, S);
      x.save(); x.beginPath(); x.arc(m, m, R, 0, 7); x.clip(); x.fillStyle = '#1b1410'; x.fillRect(0, 0, S, S);
      // l'astre en nuage de points : bandes de géante gazeuse, éclairé par la gauche
      x.fillStyle = '#080706'; x.fillRect(0, 0, S, S); x.restore();
      var q = Math.max(1.6, R / 190), N = Math.round(R * R * 3.1 / (q * q * 6.5)), i; for(i = 0; i < N; i++){ var u = rnd() * 2 - 1, a0 = rnd() * 6.2832, k0 = Math.sqrt(1 - u * u), X = k0 * Math.cos(a0), Z = Math.abs(k0 * Math.sin(a0)), Y = u, band = Math.sin(Y * 13 + Math.sin(X * 2.2) * .8) + .5 * Math.sin(Y * 29 + 1) + .35 * Math.sin(X * 5 + Y * 7), li = Math.max(.03, -X * .62 - Y * .42 + Z * .5), al = (band > .4 ? 1 : band > -.4 ? .5 : .16) * li * 1.5; if(rnd() > .25 + al) continue; var ca = Math.cos(-.32), sa = Math.sin(-.32); x.fillStyle = band > .8 && li > .6 ? 'rgba(255,244,222,' + Math.min(1, al).toFixed(2) + ')' : rgba(1, Math.min(1, al + .05).toFixed(2), .08); x.fillRect(m + (X * ca - Y * sa) * R, m + (X * sa + Y * ca) * R, q, q); }
      for(i = 0; i < R * 1.6; i++){ a0 = 2.55 + rnd() * 2.8; k0 = R * (1.008 + rnd() * rnd() * .05); x.fillStyle = rgba(1, (.9 - Math.abs(a0 - 3.95) * .55).toFixed(2), .3); x.fillRect(m + Math.cos(a0) * k0, m + Math.sin(a0) * k0, q, q); }
      // sol lunaire : deux crêtes, un premier plan, des rochers
      var ridge = function(y0, amp, n, col, sd){ var c = off(W * 1.3, H), x = c.getContext('2d'); seed = sd; x.fillStyle = col; x.beginPath(); x.moveTo(0, H); var y = y0; for(var i = 0; i <= n; i++){ y += (rnd() - .5) * amp; y = Math.max(y0 - amp * 1.4, Math.min(y0 + amp, y)); x.lineTo(i * c.width / n, y); } x.lineTo(c.width, H); x.fill(); return [c, x]; };
      var a = ridge(H * .58, H * .07, 26, '#2a211a', 31), b = ridge(H * .69, H * .035, 40, '#17120f', 77); gf = a[0];
      // les crêtes : une trame de points, plus serrée vers la ligne d'horizon
      var dot = function(l, y0, h, n, k){ var x = l[1], q = Math.max(1.4, W / 900); x.globalCompositeOperation = 'source-atop'; for(var i = 0; i < n; i++){ var v = rnd() * rnd(); x.fillStyle = rgba(1, ((1 - v) * k).toFixed(2), .12); x.fillRect(rnd() * W * 1.3, y0 + v * h, q, q); } x.globalCompositeOperation = 'source-over'; }; dot(a, H * .5, H * .3, 3600, .75); dot(b, H * .66, H * .34, 3000, .42);
      var gl = a[1].createLinearGradient(0, H * .5, 0, H * .72); gl.addColorStop(0, rgba(1, .3)); gl.addColorStop(1, rgba(1, 0)); a[1].globalCompositeOperation = 'source-atop'; a[1].fillStyle = gl; a[1].fillRect(0, 0, W * 1.3, H);
      gr = b[0]; for(i = 0; i < 34; i++){ var rx = rnd() * W * 1.3, ry = H * (.74 + rnd() * .24), rs = 5 + rnd() * W * .02; b[1].fillStyle = '#0c0a08'; b[1].beginPath(); b[1].moveTo(rx - rs, ry); b[1].lineTo(rx - rs * .5, ry - rs * .7); b[1].lineTo(rx + rs * .35, ry - rs * .85); b[1].lineTo(rx + rs, ry); b[1].fill(); b[1].strokeStyle = rgba(1, .3); b[1].lineWidth = 1.2; b[1].beginPath(); b[1].moveTo(rx - rs * .5, ry - rs * .7); b[1].lineTo(rx + rs * .35, ry - rs * .85); b[1].stroke(); }
    }
    function size(){
      var r = cv.getBoundingClientRect(), k = Math.min(w.devicePixelRatio || 1, 1.5); var a = Math.round(r.width * k), b = Math.round(r.height * k); if(!a || !b || (a === W && b === H)) return false; if(a > 1920){ b = Math.round(b * 1920 / a); a = 1920; }
      if(a === W && b === H) return false; W = cv.width = a; H = cv.height = b;
      var cs = getComputedStyle(cv).getPropertyValue('--accent').trim(), m = cs.match(/^#([0-9a-f]{6})$/i); if(m) acc = [0, 2, 4].map(function(i){ return parseInt(m[1].substr(i, 2), 16); });
      bake(); return true;
    }
    function ease(x){ x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function draw(t, clk){
      if(!W) return; var moon = ease((t - 30.8) / .5) * (1 - ease((t - 42) / .6)), jump = t < 4.4 ? 1 - ease((t - 3.4) / 1) : 0, cx = W * .5, cy = H * .42;
      g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#040405'; g.fillRect(0, 0, W, H);
      if(moon < 1){
        var sway = Math.sin(clk * .32), rol = Math.sin(clk * .21) * .012; g.save(); g.translate(cx, cy); g.rotate(rol); g.translate(-cx, -cy + sway * H * .008);
        // étoiles : traits pendant le saut quantique, points ensuite
        var sp = .015 + jump * .9; g.lineCap = 'round';
        for(var i = 0; i < stars.length; i++){ var s = stars[i], z = (s[2] - clk * (.012 + jump * .55) * (.5 + s[3])) % 1; if(z < 0) z += 1; z = z * .96 + .04; var px = cx + s[0] * W * .34 / z, py = cy + s[1] * W * .34 / z; if(px < -80 || py < -80 || px > W + 80 || py > H + 80) continue;
          var al = Math.min(1, (1 - z) * 1.6) * (.35 + s[3] * .65), z2 = z + sp * .12 * (jump ? 1 + s[3] : .3); g.globalAlpha = al;
          if(jump > .02){ g.fillStyle = i % 3 ? '#fff3df' : rgba(1, 1, .2); var ex = cx + s[0] * W * .34 / z2, ey = cy + s[1] * W * .34 / z2, nq = Math.max(2, Math.min(16, Math.round(Math.hypot(ex - px, ey - py) / (W / 130)))), lq = Math.max(1.2, W / 760 * (1.6 - z)); for(var nk = 0; nk < nq; nk++){ var f = nk / nq; g.globalAlpha = al * (1 - f * .85); g.fillRect(px + (ex - px) * f, py + (ey - py) * f, lq, lq); } }
          else { g.fillStyle = i % 4 ? '#fff' : rgba(1, 1, .3); var q = Math.max(1, W / 1500 * (1.8 - z)); g.fillRect(px, py, q, q); } }
        g.globalAlpha = 1;
        if(jump > .02){ var tn = g.createRadialGradient(cx, cy, 0, cx, cy, W * .5); tn.addColorStop(0, rgba(1, .5 * jump, .45)); tn.addColorStop(.12, rgba(1, .2 * jump)); tn.addColorStop(1, rgba(1, 0)); g.fillStyle = tn; g.fillRect(-40, -40, W + 80, H + 80); }
        // la planète jaillit à la sortie du saut, puis grandit très lentement
        var ap = ease((t - 3.5) / 1.4), gs = (.2 + .8 * ap) * (1 + Math.min(t, 48) * .0016), ps = pl.width * gs; if(ap > 0){ g.globalAlpha = Math.min(1, ap * 1.6); g.drawImage(pl, cx + W * .16 * ap - ps / 2 + sway * 6, cy + H * .2 * ap - ps / 2, ps, ps); g.globalAlpha = 1; }
        g.restore();
      }
      if(moon > 0){
        // à terre : l'horizon penché, la respiration
        var br = Math.sin(clk * 1.7), rise = ease((t - 39.4) / 2.2), til = -.2 + rise * .13 + br * .004; g.save(); g.globalAlpha = moon; g.fillStyle = '#060506'; g.fillRect(0, 0, W, H); g.translate(cx, H * .6); g.rotate(til); g.scale(1.16, 1.16); g.translate(-W * .65, -H * .6 + br * H * .005 + rise * H * .05);
        for(i = 0; i < 150; i++){ s = stars[i]; g.globalAlpha = moon * (.25 + s[3] * .6); g.fillStyle = '#fff'; q = Math.max(1, W / 1300 * (.6 + s[3])); g.fillRect((s[0] * .5 + .5) * W * 1.3, (s[1] * .5 + .5) * H * .6, q, q); }
        g.globalAlpha = moon; var pp = H * .86; g.drawImage(pl, W * .92 - pp / 2, H * .22 - pp / 2, pp, pp); g.drawImage(gf, 0, 0); g.drawImage(gr, 0, 0);
        // les feux du vaisseau de secours descendent
        if(t > 38.2){ var u = ease((t - 38.2) / 3), lx = W * (1.12 - u * .16), ly = H * (.2 + u * .3), pw = W * (.02 + u * .05), bl = .75 + Math.sin(clk * 6) * .25; var lg = g.createRadialGradient(lx, ly, 0, lx, ly, pw * 2.6); lg.addColorStop(0, 'rgba(190,255,220,.8)'); lg.addColorStop(.1, 'rgba(90,240,160,.42)'); lg.addColorStop(1, 'rgba(60,240,140,0)'); g.fillStyle = lg; g.fillRect(lx - pw * 4, ly - pw * 4, pw * 8, pw * 8);
          // vaisseau vu de face : fuselage, ailes tombantes, deux nacelles, et ses deux phares
          [-1, 1].forEach(function(m){ var px = lx + m * pw * .5, py = ly + pw * .12, c2 = g.createLinearGradient(px, py, px + m * pw * .3, ly + H * .34); c2.addColorStop(0, 'rgba(190,255,225,' + .34 * u + ')'); c2.addColorStop(1, 'rgba(150,255,205,0)'); g.fillStyle = c2; g.beginPath(); g.moveTo(px - pw * .05, py); g.lineTo(px + pw * .05, py); g.lineTo(px + pw * (m * .3 + .42), ly + H * .34); g.lineTo(px + pw * (m * .3 - .42), ly + H * .34); g.fill(); });
          var P = function(l, c){ g.fillStyle = c; g.beginPath(); l.forEach(function(p, i){ g[i ? 'lineTo' : 'moveTo'](lx + p[0] * pw, ly + p[1] * pw); }); g.closePath(); g.fill(); };
          P([[-.2, -.06], [-1.15, .2], [-1.2, .27], [-.2, .12]], '#0b110e'); P([[.2, -.06], [1.15, .2], [1.2, .27], [.2, .12]], '#0b110e'); P([[-.14, -.26], [.14, -.26], [.27, -.04], [.2, .17], [-.2, .17], [-.27, -.04]], '#101814'); P([[-.1, -.2], [.1, -.2], [.16, -.07], [-.16, -.07]], 'rgba(150,255,205,.5)');
          [-.5, .5].forEach(function(p){ P([[p - .13, 0], [p + .13, 0], [p + .15, .15], [p - .15, .15]], '#080c0a'); g.fillStyle = 'rgba(215,255,235,' + bl + ')'; g.beginPath(); g.arc(lx + p * pw, ly + pw * .1, Math.max(1.5, pw * .055), 0, 7); g.fill(); }); }
        g.restore();
      }
    }
    return { size:size, draw:draw };
  }

  /* ------------------------------------------------------------------ lecture */
  function mount(el, o){
    var lang = function(){ return o && o.lang && o.lang() === 'en' ? 'en' : 'fr'; }, t = TX[lang()], T = 0, clk = 0, playing = false, wanted = !reduced(), seen = false, raf = 0, last = 0, sig = '', capI = -2, chI = -1, dead = false, mini = null;
    el.className = 'ovf'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', t.film); el.innerHTML = html(t);
    var ui = el.querySelector('.ovf-ui'), view = el.querySelector('.ovf-view'), cap = el.querySelector('.ovf-cap'), pp = el.querySelector('.pp'), lis = [].slice.call(el.querySelectorAll('.ovf-bar li')), S = sky(el.querySelector('.ovf-sky'));
    el.querySelector('.fs').setAttribute('aria-label', t.full); if(!view.requestFullscreen) el.querySelector('.fs').hidden = true;
    fetch('/cu-logo-2027-live.svg?v=1').then(function(r){ return r.ok ? r.text() : ''; }).then(function(x){ if(x && !dead) [].forEach.call(el.querySelectorAll('.lg'), function(n){ n.innerHTML = x; }); }).catch(function(){});
    function fit(){ var r = view.getBoundingClientRect(); if(!r.width) return; var tall = r.width / r.height < 1.2; el.classList.toggle('is-tall', tall); var vw = tall ? 640 : 1600, vh = tall ? 800 : 900, k = Math.min(r.width / vw, r.height / vh); ui.style.width = (r.width / k) + 'px'; ui.style.height = (r.height / k) + 'px'; ui.style.transform = 'scale(' + k + ')'; if(S.size() || !playing) S.draw(T, clk); }
    function paint(){
      var on = {}; FLAGS.forEach(function(f){ if(T >= f[1] && T < f[2]) on[f[0]] = 1; }); var s = Object.keys(on).join(' '); if(s !== sig){ sig = s; view.setAttribute('data-on', s); }
      var ci = -1; t.cap.forEach(function(c, i){ if(T >= c[0] && T < c[1]) ci = i; });
      if(ci !== capI){ capI = ci; cap.classList.remove('in'); if(ci >= 0){ cap.querySelector('b').textContent = t.cap[ci][2]; cap.querySelector('p').textContent = t.cap[ci][3]; void cap.offsetWidth; cap.classList.add('in'); } }
      var k = 0; CH.forEach(function(a, i){ if(T >= a) k = i; }); if(k !== chI){ chI = k; lis.forEach(function(li, i){ li.className = i < k ? 'd' : i === k ? 'o' : ''; li.firstChild.setAttribute('aria-current', i === k ? 'step' : 'false'); li.querySelector('b').style.transform = i < k ? 'none' : ''; }); }
      if(on.trade && w.CUStars){ if(!mini){ var ms = el.querySelector('.ovf-trade > svg'); if(ms){ var mc = d.createElement('canvas'); mc.className = 'ovf-stars'; ms.parentNode.replaceChild(mc, ms); mini = w.CUStars.demo(mc); } } if(mini){ if(on.r2) mini.at(3, 0, Math.min(1, (T - 20.8) / 1.3)); else mini.at(3, 1, on.r1 ? Math.min(1, (T - 18.2) / 1.3) : 0); } }
      lis[k].querySelector('b').style.transform = 'scaleX(' + Math.min(1, (T - CH[k]) / ((CH[k + 1] || END) - CH[k])).toFixed(4) + ')';
    }
    function frame(now){ raf = 0; if(!playing || dead) return; var dt = Math.min(.1, (now - last) / 1000); last = now; T += dt; clk += dt; if(T >= END) T = 0; paint(); S.draw(T, clk); raf = requestAnimationFrame(frame); }
    function sync(){ var run = wanted && seen && !d.hidden && !dead; if(run !== playing){ playing = run; if(run){ last = performance.now(); if(!raf) raf = requestAnimationFrame(frame); } } el.classList.toggle('is-paused', !wanted); pp.setAttribute('aria-label', wanted ? t.pause : t.play); }
    function seek(i){ T = CH[Math.max(0, Math.min(CH.length - 1, i))] + .01; if(!wanted) T = Math.min(END - .1, T + [2.6, 3.6, 4.2, 4.2, 8.6, 2.4][i]); paint(); S.draw(T, clk); }
    el.addEventListener('click', function(e){ var b = e.target.closest('[data-f]'); if(!b) return; var a = b.getAttribute('data-f');
      if(a === 'pp'){ wanted = !wanted; sync(); } else if(a === 'ch') seek(+b.getAttribute('data-v'));
      else if(a === 'fs'){ try{ if(d.fullscreenElement) d.exitFullscreen(); else el.requestFullscreen(); }catch(err){} } });
    el.addEventListener('keydown', function(e){ if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ e.preventDefault(); seek((chI + (e.key === 'ArrowRight' ? 1 : -1) + CH.length) % CH.length); } });
    var io = w.IntersectionObserver ? new IntersectionObserver(function(x){ seen = x[x.length - 1].isIntersecting; sync(); }, { threshold:.25 }) : null; if(io) io.observe(view); else seen = true;
    var ro = w.ResizeObserver ? new ResizeObserver(fit) : null; if(ro) ro.observe(view); else w.addEventListener('resize', fit);
    var vis = function(){ sync(); }; d.addEventListener('visibilitychange', vis);
    if(!wanted) T = 3.2; fit(); paint(); sync();
    return el.__film = { play:function(){ wanted = true; sync(); }, pause:function(){ wanted = false; sync(); }, seek:seek, at:function(x){ if(x != null){ T = x; paint(); S.draw(T, clk); } return T; }, focus:function(){ pp.focus({ preventScroll:true }); },
      destroy:function(){ dead = true; if(mini) mini.stop(); playing = false; cancelAnimationFrame(raf); if(io) io.disconnect(); if(ro) ro.disconnect(); d.removeEventListener('visibilitychange', vis); el.innerHTML = ''; } };
  }
  w.CUOvFilm = { mount:mount };
})();
