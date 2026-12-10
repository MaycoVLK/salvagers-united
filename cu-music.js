/* =====================================================================
   COURIERS UNITED · Radio de bord (window.CUMusic) : plusieurs stations (Salvage and Riff, Quasi Jazzy Radio…)
   Composant du design system, partagé par le site (panneau radio) et l'overlay (accueil du terminal).
   - un seul lecteur audio pour toute la page : chaque vue montée (mount) n'est qu'un écran de contrôle ;
   - deux écrans par vue : le choix de la station, puis le détail de l'album (titre en cours + liste des titres) ;
   - fichiers statiques /music/… (128 kb/s) + pochettes webp, chargés seulement au 1er « Lecture » ;
   - jamais de lecture automatique ; station, titre et position de chaque station, volume : mémorisés (localStorage « cu-music ») ;
   - égaliseur piloté par timeupdate (~4 fois / s), pas d'animation CSS en boucle (règle de l'overlay en jeu) ;
   - mini lecteur (pill) : site = quand le lecteur n'est pas à l'écran, overlay = sous la pastille réduite ;
   - touches multimédia du clavier / du système (Media Session) ; un seul onglet du site joue à la fois.
   - radios des joueurs (cu-radio.js) : addStations(liste) ajoute des stations « joueur » (fichiers sur Cloudflare R2, adresses absolues),
     rangées sous « Radios des joueurs » ; hooks({ create, report, mine }) branche « Créer ma radio », « Signaler » et l'état de la radio du joueur.
   API : mount(host, { lang }) · pill(host, { lang, always, onOpen }) · panel(true|false, { lang, onClose }) · refresh() · toggle() · next() · prev() · play(i)
         preview(true|false) (visite guidée : lance un extrait en fondu, puis remet tout comme avant) · game(true|false) · title(lang) · stations
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, BASE = '/music/';
  // une station = un album : dossier, artiste, genre, pochette de la station (mosaïque si chaque titre a la sienne), titres
  var STATIONS = [
    { id:'sr', name:'Salvage and Riff', artist:'Salvage and Riff', dir:'', g:{ fr:'Synthwave industrielle', en:'Industrial synthwave' }, mosaic:['09.webp', '07.webp', '05.webp', '03.webp'], tracks:[
      { f:'01-nice-tits-iba.mp3',        c:'01.webp', t:'Nice tits Iba',                  v:1, d:225 },
      { f:'02-escape-from-work.mp3',     c:'02.webp', t:'Escape from Work',               v:2, d:239 },
      { f:'03-ashford-special-power.mp3', c:'03.webp', t:'Ashford got some special power', v:3, d:249 },
      { f:'04-broadback-system.mp3',     c:'04.webp', t:'Broadback System',               v:4, d:222 },
      { f:'05-the-way-of-scrapshido.mp3', c:'05.webp', t:'The Way of Scrapshido',        v:5, d:228 },
      { f:'06-detatryne-wars-flashback.mp3', c:'06.webp', t:'Detatryne Wars Flashback',   v:6, d:240 },
      { f:'07-su-medical-check-up.mp3',  c:'07.webp', t:'S.U Medical Check-up',          v:7, d:198 },
      { f:'08-nyxian-bikini-chicks.mp3', c:'08.webp', t:'Nyxian Bikini Chicks',          v:8, d:238 },
      { f:'09-fill-my-hold.mp3',         c:'09.webp', t:'Fill my Hold',                  v:9, d:233 }
    ] },
    { id:'qj', name:'Quasi Jazzy Radio', artist:'Jon Martel', dir:'qj/', g:{ fr:'Jazz spatial', en:'Space jazz' }, cover:'cover.webp', tracks:[
      { f:'01-void-drifta.mp3',              t:'Void Drifta',            d:260 },
      { f:'02-salvage-protocol.mp3',         t:'Salvage Protocol',       d:279 },
      { f:'03-ghost-in-the-hull.mp3',        t:'Ghost in the Hull',      d:145 },
      { f:'04-cigarette-and-sunglasses.mp3', t:'Cigarette & Sunglasses', d:212 },
      { f:'05-hostile-frequencies.mp3',      t:'Hostile Frequencies',    d:272 },
      { f:'06-orbital-chase.mp3',            t:'Orbital Chase',          d:268 },
      { f:'07-to-theta-and-beyond.mp3',      t:'To Theta and Beyond',    d:228 }
    ] }
  ];
  var SID = {}; STATIONS.forEach(function(st){ SID[st.id] = st; });
  var OFFICIAL = STATIONS.length, HK = {};   // stations officielles d'abord ; HK = branchements de cu-radio.js
  var TX = {
    fr:{ k:'Radio', sts:'Stations', pick:'Choisis ta station', back:'Toutes les stations', openSt:'Ouvrir la station', playSt:'Écouter cette station', now:'En ce moment', tr:'Piste', air:'À l\'antenne', off:'En pause', ready:'Prêt à jouer', play:'Lecture', pause:'Pause', prev:'Titre précédent', next:'Titre suivant',
      vol:'Volume', mute:'Couper le son', unmute:'Remettre le son', seek:'Position dans le titre', list:'Les titres', up:'À suivre', track:'Titre', playT:'Écouter', open:'Ouvrir le lecteur', close:'Arrêter la radio', closeP:'Fermer le lecteur (la musique continue)', n:'{n} titres',
      off2:'Stations officielles', pl:'Radios des joueurs', by:'par {n}', mk:'Crée ta radio', mkS:'Ta pochette, tes morceaux (Suno…), jusqu\'à 10 titres. Validée par un admin avant d\'être à l\'antenne.', mine:'Ma radio', report:'Signaler cette radio', mkK:'Ta station', st1:'station', n1:'1 titre' },
    en:{ k:'Radio', sts:'Stations', pick:'Pick your station', back:'All stations', openSt:'Open the station', playSt:'Play this station', now:'Now playing', tr:'Track', air:'On air', off:'Paused', ready:'Ready to play', play:'Play', pause:'Pause', prev:'Previous track', next:'Next track',
      vol:'Volume', mute:'Mute', unmute:'Unmute', seek:'Track position', list:'Tracks', up:'Up next', track:'Track', playT:'Play', open:'Open the player', close:'Stop the radio', closeP:'Close the player (music keeps playing)', n:'{n} tracks',
      off2:'Official stations', pl:'Player radios', by:'by {n}', mk:'Create your radio', mkS:'Your cover, your tracks (Suno…), up to 10 songs. Checked by an admin before going on air.', mine:'My radio', report:'Report this radio', mkK:'Your station', st1:'station', n1:'1 track' }
  };
  var IC = {
    play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg>',
    pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 4.5h4v15h-4zM13.5 4.5h4v15h-4z" fill="currentColor"/></svg>',
    prev:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 5v14L8 12z" fill="currentColor"/><path d="M6 5v14" stroke="currentColor" stroke-width="2"/></svg>',
    next:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14l10-7z" fill="currentColor"/><path d="M18 5v14" stroke="currentColor" stroke-width="2"/></svg>',
    vol:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
    mute:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="m16 9.5 5 5m0-5-5 5"/></svg>',
    x:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m7 7 10 10M17 7 7 17"/></svg>',
    back:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    go:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="m9 5 7 7-7 7"/></svg>'
  };

  /* ---------- état (un seul lecteur) ---------- */
  var S = { st:'sr', i:0, vol:.6, muted:false, pos:0, started:false, mem:{} };   // mem[station] = { i, p } : titre et position gardés par station
  try{ var sv = JSON.parse(localStorage.getItem('cu-music') || '{}');
    if(sv.mem && typeof sv.mem === 'object') Object.keys(sv.mem).forEach(function(k){ var m = sv.mem[k]; if(SID[k] && m && m.i >= 0 && m.i < SID[k].tracks.length) S.mem[k] = { i:m.i | 0, p:m.p > 0 ? m.p : 0 }; });
    if(sv.st && SID[sv.st]) S.st = sv.st; else if(sv.st && /^p-/.test(sv.st)) S.want = { st:sv.st, i:sv.i | 0, p:sv.p > 0 ? sv.p : 0, mem:sv.mem && sv.mem[sv.st] };   // radio de joueur : rétablie quand la liste arrive
    if(sv.i >= 0 && sv.i < SID[S.st].tracks.length) S.i = sv.i; if(typeof sv.v === 'number') S.vol = Math.min(1, Math.max(0, sv.v)); S.muted = !!sv.m; if(sv.p > 0) S.pos = sv.p; }catch(e){}
  var a = null, views = [], pills = [], pv = null, fadeT = null, lastSave = 0, durs = {};
  function ST(){ return SID[S.st]; }
  function TR(){ return ST().tracks; }
  function memOf(id){ return id === S.st ? { i:S.i, p:a ? a.currentTime : S.pos } : (S.mem[id] || { i:0, p:0 }); }
  function save(){ try{ S.mem[S.st] = { i:S.i, p:a ? Math.floor(a.currentTime) : S.pos }; localStorage.setItem('cu-music', JSON.stringify({ st:S.st, i:S.i, v:Math.round(S.vol * 100) / 100, m:S.muted, p:a ? Math.floor(a.currentTime) : S.pos, mem:S.mem })); }catch(e){} }
  function playing(){ return !!a && !a.paused && !a.ended; }
  function cur(){ return TR()[S.i]; }
  function cov(st, t){ if(st.abs) return (t && t.c) || st.cover || ''; return BASE + st.dir + (t && t.c || st.cover || st.tracks[0].c); }
  function src(st, t){ return st.abs ? t.f : BASE + st.dir + t.f; }
  function dur(i, st){ st = st || ST(); return durs[st.id + i] || st.tracks[i].d; }
  function mmss(s){ s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function L(o){ var l = o && o.lang; if(typeof l === 'function') l = l(); return TX[l === 'en' ? 'en' : 'fr']; }
  var bc = null; try{ bc = new BroadcastChannel('cu-music'); bc.onmessage = function(e){ if(e.data === 'play' && playing()){ a.pause(); } }; }catch(e){}

  function audio(){
    if(a) return a;
    a = new Audio(); a.preload = 'none';
    a.addEventListener('play', function(){ if(bc) try{ bc.postMessage('play'); }catch(e){} paint(); session(); });
    a.addEventListener('pause', function(){ save(); paint(); session(); });
    a.addEventListener('ended', function(){ load((S.i + 1) % TR().length, 0); go(); });
    a.addEventListener('loadedmetadata', function(){ if(isFinite(a.duration)) durs[S.st + S.i] = a.duration; tick(); });
    a.addEventListener('timeupdate', function(){ tick(); if(Date.now() - lastSave > 10000){ lastSave = Date.now(); save(); } });
    a.addEventListener('error', function(){ paint(); });
    w.addEventListener('pagehide', save);
    load(S.i, S.pos);
    return a;
  }
  function load(i, at){
    S.i = (i + TR().length) % TR().length; S.pos = at || 0;
    if(a){ a.src = src(ST(), cur()); if(S.pos){ var p = S.pos; a.addEventListener('loadedmetadata', function f(){ a.removeEventListener('loadedmetadata', f); try{ a.currentTime = p; }catch(e){} }); } }
    save(); paint(); session();
  }
  function tune(id){ if(!SID[id] || id === S.st) return; save(); S.st = id; var m = S.mem[id] || { i:0, p:0 }; S.i = m.i; S.pos = m.p; if(a) load(S.i, S.pos); else { save(); paint(); } }
  function vol(){ if(a) a.volume = S.muted ? 0 : S.vol; }
  function go(fadeIn){
    audio(); clearInterval(fadeT); S.started = true;
    if(fadeIn){ a.volume = 0; } else vol();
    var p = a.play(); if(p && p.catch) p.catch(function(){ paint(); });
    if(fadeIn){ var k = 0; fadeT = setInterval(function(){ k++; a.volume = Math.min(1, k / 14) * (S.muted ? 0 : S.vol); if(k >= 14) clearInterval(fadeT); }, 50); }
    paint();
  }
  function stop(fadeOut, then){
    if(!a){ if(then) then(); return; }
    clearInterval(fadeT);
    if(!fadeOut || !playing()){ a.pause(); vol(); if(then) then(); return; }
    var v0 = a.volume, k = 0; fadeT = setInterval(function(){ k++; a.volume = Math.max(0, v0 * (1 - k / 10)); if(k >= 10){ clearInterval(fadeT); a.pause(); vol(); if(then) then(); } }, 50);
  }
  // une action du joueur : la visite guidée ne « reprend » plus la main sur la radio
  function own(){ pv = null; }
  function toggle(){ own(); if(playing()) stop(); else go(); }
  function next(){ own(); var on = playing(); load(S.i + 1, 0); if(on) go(); }
  function prev(){ own(); var on = playing(); if(a && a.currentTime > 4){ a.currentTime = 0; return; } load(S.i - 1, 0); if(on) go(); }
  function setVol(v){ S.vol = Math.min(1, Math.max(0, v)); S.muted = S.vol === 0 ? S.muted : false; vol(); save(); paintVol(); }
  function muteT(){ S.muted = !S.muted; vol(); save(); paintVol(); }
  function play(i, id){ own(); if(id && id !== S.st){ audio(); tune(id); load(i, 0); go(); return; } if(i === S.i && a){ if(!playing()) go(); return; } audio(); load(i, 0); go(); }
  function playSt(id){ own(); if(id === S.st){ toggle(); return; } audio(); tune(id); go(); }
  function seek(f){ audio(); var du = dur(S.i); try{ a.currentTime = Math.max(0, Math.min(du - .5, f * du)); }catch(e){} tick(); }
  function close(){ own(); stop(true, function(){ S.started = false; paint(); }); }
  /* visite guidée : un extrait qui démarre en fondu, puis tout redevient comme avant (sauf si le joueur a pris la main) */
  function preview(on){
    if(on){ if(pv || playing()) return; pv = { started:S.started, st:S.st, i:S.i, pos:a ? a.currentTime : S.pos }; go(true); return; }
    if(!pv) return; var was = pv; pv = null;
    stop(true, function(){ S.started = was.started; if(was.st !== S.st) tune(was.st); if(a){ if(S.i !== was.i) load(was.i, was.pos); else try{ a.currentTime = was.pos; }catch(e){} } paint(); });
  }

  /* partie d'arcade : la radio passe en fond (un titre au hasard), puis tout redevient comme avant la partie
     (si le joueur écoutait déjà la radio, elle reprend son titre et sa position) */
  var gm = null;
  function game(on){
    if(on){ if(gm) return; own(); gm = { started:S.started, st:S.st, i:S.i, pos:a ? a.currentTime : S.pos, was:playing() }; audio(); var n = Math.floor(Math.random() * TR().length); if(n === S.i) n = (n + 1) % TR().length; load(n, 0); go(true); return; }
    if(!gm) return; var was = gm; gm = null;
    stop(true, function(){ S.started = was.started; if(was.st !== S.st) tune(was.st); load(was.i, was.pos); if(was.was) go(true); paint(); });
  }

  /* ---------- touches multimédia / contrôles du système ---------- */
  function session(){
    var ms = navigator.mediaSession; if(!ms || !w.MediaMetadata) return;
    try{
      var t = cur();
      var cv = cov(ST(), t); ms.metadata = new MediaMetadata({ title:t.t, artist:ST().artist, album:ST().name, artwork:cv ? [{ src:/^https?:/.test(cv) ? cv : location.origin + cv, sizes:'320x320' }] : [] });
      ms.playbackState = playing() ? 'playing' : 'paused';
      if(!session.on){ session.on = 1;
        ms.setActionHandler('play', function(){ own(); go(); }); ms.setActionHandler('pause', function(){ own(); stop(); });
        ms.setActionHandler('nexttrack', next); ms.setActionHandler('previoustrack', prev); }
    }catch(e){}
  }

  /* ---------- vues ---------- */
  function eq(){ return '<span class="cu-mp-eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'; }
  function cnt(x, n){ return n === 1 ? x.n1 : x.n.replace('{n}', n); }
  function nst(x, n){ return n + ' ' + (n === 1 ? x.st1 : x.sts.toLowerCase()); }
  function n2(k){ return String(k + 1).padStart(2, '0'); }
  function total(st){ var t = 0; st.tracks.forEach(function(tr, k){ t += dur(k, st); }); return Math.round(t / 60); }
  function lg(v){ return L(v.o) === TX.en ? 'en' : 'fr'; }
  // où en était le joueur (choix de la station ou détail d'un album) : partagé par toutes les vues de la page
  var NAV = null;
  function nav(){ return NAV || (NAV = { view:S.started ? 'album' : 'stations', st:S.st }); }   // figé au 1er affichage : lancer une station ne change pas d'écran
  // pochette générée (radio de joueur sans image) : initiale sur un dégradé dérivé du nom
  function gen(st, cls){ var h = 0; for(var k = 0; k < st.name.length; k++) h = (h * 31 + st.name.charCodeAt(k)) % 360;
    return '<span class="' + cls + ' is-gen" style="--h:' + h + '"><b>' + esc((st.name.trim()[0] || '?').toUpperCase()) + '</b></span>'; }
  function img(st, t, lazy){ var c = cov(st, t); return c ? '<img src="' + esc(c) + '" alt="" width="320" height="320"' + (lazy ? ' loading="lazy"' : '') + ' decoding="async">' : ''; }
  function art(st, cls){
    if(!cov(st)) return gen(st, cls);
    if(st.mosaic) return '<span class="' + cls + ' is-mosaic">' + st.mosaic.map(function(c){ return '<img src="' + BASE + st.dir + c + '" alt="" width="320" height="320" loading="lazy" decoding="async">'; }).join('') + '</span>';
    return '<span class="' + cls + '">' + img(st, null, true) + '</span>';
  }
  // écran 1 : les stations (pochette, nom, artiste, genre, nombre de titres ; « en ce moment » sur la station à l'antenne)
  function stationsHtml(v, x){
    var on = playing(), L2 = lg(v), off = STATIONS.slice(0, OFFICIAL), pl = STATIONS.slice(OFFICIAL), mk = HK.create && v.kind === 'player';
    function card(st){
      var live = st.id === S.st && S.started, act = live && on, m = memOf(st.id), t = st.tracks[m.i] || st.tracks[0];
      return '<li class="cu-mp-sc' + (live ? ' is-live' : '') + (act ? ' is-act' : '') + (st.abs ? ' is-pl' : '') + '">' +
          '<button type="button" class="cu-mp-so" data-mp="st" data-s="' + st.id + '" aria-label="' + esc(x.openSt + ' ' + st.name) + '">' +
            '<span class="cu-mp-samb" aria-hidden="true">' + img(st, st.mosaic ? st.tracks[st.tracks.length - 1] : null, true) + '</span>' +
            art(st, 'cu-mp-sa') +
            '<span class="cu-mp-si">' +
              '<span class="cu-mp-sk">' + (live ? '<i class="cu-mp-dot"></i>' + esc(act ? x.air : x.off) : esc(st.g[L2] || st.g.fr || '')) + '</span>' +
              '<b>' + esc(st.name) + '</b>' +
              '<small>' + esc(st.abs ? x.by.replace('{n}', st.artist) + ' · ' : st.artist !== st.name ? st.artist + ' · ' : '') + esc(cnt(x, st.tracks.length)) + ' · ' + total(st) + ' min</small>' +
              (live ? '<span class="cu-mp-sn">' + (act ? eq() : '') + '<span>' + esc(x.now) + ' : <em>' + esc(t.t) + '</em></span></span>' : '') +
            '</span>' +
            '<span class="cu-mp-sg" aria-hidden="true">' + IC.go + '</span>' +
          '</button>' +
          '<button type="button" class="cu-mp-b cu-mp-play cu-mp-sp" data-mp="stplay" data-s="' + st.id + '" aria-label="' + esc(act ? x.pause : x.playSt + ' · ' + st.name) + '" title="' + esc(act ? x.pause : x.playSt) + '">' + (act ? IC.pause : IC.play) + '</button>' +
        '</li>';
    }
    // carte « Crée ta radio » / « Ma radio » (état fourni par cu-radio.js : brouillon, en attente, refusée, à l'antenne)
    var mi = HK.mine && HK.mine(L2);
    var mkc = mk ? '<li class="cu-mp-sc cu-mp-mk"><button type="button" class="cu-mp-so" data-mp="create">' +
        (mi && mi.c ? '<span class="cu-mp-sa" aria-hidden="true"><img src="' + esc(mi.c) + '" alt="" width="320" height="320" loading="lazy" decoding="async"></span>'
          : mi ? gen({ name:mi.n || '?' }, 'cu-mp-sa') : '<span class="cu-mp-sa is-mk" aria-hidden="true"><b>+</b></span>') +
        '<span class="cu-mp-si"><span class="cu-mp-sk">' + esc(mi ? mi.k : x.mkK) + '</span><b>' + esc(mi ? x.mine : x.mk) + '</b><small>' + esc(mi ? mi.s : x.mkS) + '</small></span>' +
        '<span class="cu-mp-sg" aria-hidden="true">' + IC.go + '</span></button></li>' : '';
    var two = pl.length || mk;
    return '<div class="cu-mp-sh"><b>' + esc(two ? x.off2 : x.pick) + '</b><span>' + esc(nst(x, off.length)) + '</span></div>' +
      '<ul class="cu-mp-sts">' + off.map(card).join('') + '</ul>' +
      (two ? '<div class="cu-mp-sh is-pl"><b>' + esc(x.pl) + '</b><span>' + (pl.length ? esc(nst(x, pl.length)) : '') + '</span></div>' +
        '<ul class="cu-mp-sts">' + pl.map(card).join('') + mkc + '</ul>' : '');
  }
  // écran 2 : l'album d'une station. Station à l'antenne : lecteur en direct ; autre station : son titre mémorisé, prêt à jouer
  function albumHtml(v, x){
    var st = SID[nav().st] || ST(), live = st.id === S.st, m = memOf(st.id), i = m.i, t = st.tracks[i], on = live && playing(), N = st.tracks.length, nx = (i + 1) % N, L2 = lg(v);
    var du = dur(i, st), pos = live ? (a ? a.currentTime : S.pos) : m.p;
    var one = st.abs || !st.tracks.some(function(tr){ return tr.c; });   // une seule pochette pour tout l'album : pas de vignette répétée dans la liste
    return '<div class="cu-mp-nav"><button type="button" class="cu-mp-bk" data-mp="back">' + IC.back + '<span>' + esc(x.back) + '</span></button><span class="cu-mp-ng">' + esc(st.g[L2] || st.g.fr || '') + '</span>' +
        (st.abs && HK.report && !st.mine ? '<button type="button" class="cu-sf-btn cu-mp-rep" data-mp="report" aria-label="' + esc(x.report) + '" title="' + esc(x.report) + '">⋯</button>' : '') + '</div>' +
      '<div class="cu-mp-g">' +
      '<div class="cu-mp-main' + (live ? ' is-live' : '') + '">' +
        '<div class="cu-mp-amb" aria-hidden="true">' + img(st, t) + '</div>' +
        (cov(st, t) ? '<div class="cu-mp-art">' + img(st, t) + eq() + '</div>' : gen(st, 'cu-mp-art').replace('</span>', eq() + '</span>')) +
        '<div class="cu-mp-info">' +
          '<div class="cu-mp-k"><i class="cu-mp-dot"></i><span class="cu-mp-st">' + esc(on ? x.air : live && S.started ? x.off : x.ready) + '</span><span class="cu-mp-vn">' + n2(i) + '<span>/' + n2(N - 1) + '</span></span></div>' +
          '<div class="cu-mp-t" title="' + esc(t.t) + '">' + esc(t.t) + '</div>' +
          '<div class="cu-mp-a">' + esc(st.abs ? x.by.replace('{n}', st.artist) : st.artist) + ' <span>· ' + esc(t.v ? 'Vol.' + t.v : st.name) + '</span></div>' +
        '</div>' +
        '<div class="cu-mp-seek"><span class="cu-mp-ct">' + mmss(pos) + '</span>' +
          '<input type="range" class="cu-mp-bar" min="0" max="1000" step="1" value="' + Math.round(Math.min(1, pos / du) * 1000) + '" style="--p:' + (Math.min(1, pos / du) * 100).toFixed(2) + '%" aria-label="' + esc(x.seek) + '"' + (live ? '' : ' disabled') + '>' +
          '<span class="cu-mp-dt">' + mmss(du) + '</span></div>' +
        '<div class="cu-mp-ctl">' +
          '<button type="button" class="cu-mp-b" data-mp="prev" aria-label="' + esc(x.prev) + '" title="' + esc(x.prev) + '">' + IC.prev + '</button>' +
          '<button type="button" class="cu-mp-b cu-mp-play" data-mp="toggle" aria-label="' + esc(on ? x.pause : x.play) + '" title="' + esc(on ? x.pause : x.play) + '">' + (on ? IC.pause : IC.play) + '</button>' +
          '<button type="button" class="cu-mp-b" data-mp="next" aria-label="' + esc(x.next) + '" title="' + esc(x.next) + '">' + IC.next + '</button>' +
          '<span class="cu-mp-vol"><button type="button" class="cu-mp-b cu-mp-mute" data-mp="mute" aria-label="' + esc(S.muted ? x.unmute : x.mute) + '" title="' + esc(S.muted ? x.unmute : x.mute) + '">' + (S.muted || !S.vol ? IC.mute : IC.vol) + '</button>' +
            '<input type="range" class="cu-mp-vr" min="0" max="100" step="1" value="' + Math.round(S.vol * 100) + '" aria-label="' + esc(x.vol) + '"></span>' +
        '</div>' +
      '</div>' +
      '<div class="cu-mp-side">' +
        '<div class="cu-mp-lh"><b>' + esc(st.name) + '</b><span>' + esc(cnt(x, N)) + ' · ' + total(st) + ' min</span></div>' +
        '<ol class="cu-mp-list' + (one ? ' is-one' : '') + '" aria-label="' + esc(x.list) + '">' + st.tracks.map(function(tr, k){
          var c = k === i, up = k === nx && on;
          return '<li><button type="button" class="cu-mp-row' + (c ? ' is-cur' : '') + (up ? ' is-next' : '') + '" data-mp="pick" data-i="' + k + '"' + (c ? ' aria-current="true"' : '') + '>' +
            '<span class="cu-mp-rn">' + (c && live ? eq() : '<em>' + n2(k) + '</em>' + IC.play) + '</span>' +
            (one ? '' : img(st, tr, true)) +
            '<span class="cu-mp-rt"><b>' + esc(tr.t) + '</b>' + (tr.v || up ? '<small>' + (tr.v ? 'Vol.' + tr.v : '') + (up ? (tr.v ? ' · ' : '') + '<i>' + esc(x.up) + '</i>' : '') + '</small>' : '') + '</span>' +
            '<span class="cu-mp-rd">' + mmss(dur(k, st)) + '</span></button></li>';
        }).join('') + '</ol>' +
      '</div></div>';
  }
  function pillHtml(x){
    var t = cur(), on = playing();
    return '<button type="button" class="cu-mp-po" data-mp="open" aria-label="' + esc(x.open) + '" title="' + esc(x.open) + '"><span class="cu-mp-pa">' + (cov(ST(), t) ? img(ST(), t) : gen(ST(), 'cu-mp-pg')) + eq() + '</span>' +
        '<span class="cu-mp-pt"><b>' + esc(t.t) + '</b><small>' + esc(on ? x.air : x.off) + ' · ' + esc(ST().name) + '</small></span><i class="cu-mp-pbar"></i></button>' +
      '<button type="button" class="cu-mp-b" data-mp="toggle" aria-label="' + esc(on ? x.pause : x.play) + '">' + (on ? IC.pause : IC.play) + '</button>' +
      '<button type="button" class="cu-mp-b" data-mp="next" aria-label="' + esc(x.next) + '">' + IC.next + '</button>' +
      '<button type="button" class="cu-mp-b cu-mp-px" data-mp="close" aria-label="' + esc(x.close) + '" title="' + esc(x.close) + '">' + IC.x + '</button>';
  }
  function go2(view, id){ NAV = { view:view, st:id || nav().st }; paint(); var f = null; views.forEach(function(v){ if(!f && v.el.contains(d.activeElement)) f = v; });
    views.forEach(function(v){ var tg = v.el.querySelector(view === 'album' ? '[data-mp="back"]' : '[data-mp="st"][data-s="' + (id || S.st) + '"]'); if(tg && f === null && v.kind === 'player' && v.focus){ v.focus = false; try{ tg.focus({ preventScroll:true }); }catch(e){} } }); }
  function onClick(v){ return function(e){
    var b = e.target.closest('[data-mp]'); if(!b || !v.el.contains(b)) return;
    var k = b.getAttribute('data-mp');
    if(k === 'open'){ if(v.o.onOpen) v.o.onOpen(); return; }
    e.stopPropagation();
    if(k === 'st'){ v.focus = true; go2('album', b.getAttribute('data-s')); return; }
    if(k === 'back'){ v.focus = true; go2('stations'); return; }
    if(k === 'stplay'){ playSt(b.getAttribute('data-s')); return; }
    if(k === 'create'){ if(HK.create) HK.create(); return; }
    if(k === 'report'){ var rs = SID[nav().st]; if(rs && HK.report) HK.report(rs, b); return; }
    // dans l'album d'une station qui n'est pas à l'antenne : on choisit le titre, « Lecture » la met à l'antenne
    var vs = v.kind === 'player' ? nav().st : S.st;
    if(vs !== S.st){
      var m = S.mem[vs] || (S.mem[vs] = { i:0, p:0 }), n = SID[vs].tracks.length;
      if(k === 'next' || k === 'prev'){ m.i = (m.i + (k === 'next' ? 1 : n - 1)) % n; m.p = 0; save(); paint(); return; }
      if(k === 'toggle'){ playSt(vs); return; }
      if(k === 'pick'){ play(+b.getAttribute('data-i'), vs); return; }
    }
    if(k === 'toggle') toggle(); else if(k === 'next') next(); else if(k === 'prev') prev(); else if(k === 'mute') muteT(); else if(k === 'close') close();
    else if(k === 'pick') play(+b.getAttribute('data-i'));
  }; }
  function onInput(e){
    var t = e.target;
    if(t.classList.contains('cu-mp-bar')){ own(); seek(t.value / 1000); }
    else if(t.classList.contains('cu-mp-vr')){ setVol(t.value / 100); }
  }
  var gen0 = 0;   // incrémenté quand la liste des stations ou l'état « Ma radio » change
  function sig(v){ var n = nav(), m = memOf(n.st); return [gen0, v.kind, S.st, S.i, playing(), S.started, S.muted || !S.vol, L(v.o) === TX.en, dur(S.i) | 0, v.kind === 'player' ? n.view + n.st + m.i : ''].join('|'); }
  function paint(){
    // une vue hors de la page (overlay : replacée à chaque rendu) reste inscrite jusqu'à destroy()
    views.concat(pills).forEach(function(v){
      var s = sig(v), x = L(v.o);
      if(v.sig !== s){
        // le curseur de volume garde le focus clavier : on ne redessine pas sous les doigts du joueur
        var fv = v.el.contains(d.activeElement) && d.activeElement.classList && d.activeElement.className.match(/cu-mp-(vr|bar)/);
        v.sig = s; v.el.innerHTML = v.kind === 'pill' ? pillHtml(x) : nav().view === 'album' ? albumHtml(v, x) : stationsHtml(v, x);
        v.el.setAttribute('data-view', v.kind === 'pill' ? 'pill' : nav().view);
        if(fv){ var f = v.el.querySelector('.' + fv[0]); if(f) f.focus(); }
        var ls = v.el.querySelector('.cu-mp-list'), rc = ls && ls.querySelector('.is-cur');
        if(rc && ls.scrollHeight > ls.clientHeight){ var li = rc.parentNode, top = li.offsetTop - ls.offsetTop; if(top < ls.scrollTop || top + li.offsetHeight > ls.scrollTop + ls.clientHeight) ls.scrollTop = Math.max(0, top - ls.clientHeight / 2 + li.offsetHeight / 2); }
      }
      v.el.classList.toggle('is-on', playing()); v.el.classList.toggle('is-started', S.started);
    });
    if(pop && popV) pop.querySelector('.cu-mp-pop-h b').textContent = L(popV.o).k + ' · ' + (nav().view === 'album' ? (SID[nav().st] || ST()).name : L(popV.o).sts);
    pillVis(); tick();
    try{ w.dispatchEvent(new CustomEvent('cu-music', { detail:{ on:playing(), started:S.started, st:S.st, i:S.i } })); }catch(e){}
  }
  function paintVol(){
    views.forEach(function(v){
      var r = v.el.querySelector('.cu-mp-vr'); if(r && d.activeElement !== r) r.value = Math.round(S.vol * 100);
      if(r) r.style.setProperty('--p', Math.round(S.vol * 100) + '%');
    });
    paint();
  }
  var eqT = 0;
  function tick(){
    var t = a ? a.currentTime : S.pos, du = dur(S.i), f = du ? Math.min(1, t / du) : 0, on = playing(), liveV = nav().view === 'album' && nav().st === S.st;
    var hs = null; if(on && Date.now() - eqT > 200){ eqT = Date.now(); hs = [0, 1, 2, 3].map(function(){ return (.25 + Math.random() * .75).toFixed(2); }); }
    views.concat(pills).forEach(function(v){
      if(v.kind === 'player' && !liveV){ var vr0 = v.el.querySelector('.cu-mp-vr'); if(vr0) vr0.style.setProperty('--p', Math.round((S.muted ? 0 : S.vol) * 100) + '%'); if(hs) [].forEach.call(v.el.querySelectorAll('.cu-mp-sts .cu-mp-eq'), function(q){ hs.forEach(function(h, k){ q.style.setProperty('--h' + k, h); }); }); return; }
      var b = v.el.querySelector('.cu-mp-bar'); if(b && d.activeElement !== b) b.value = Math.round(f * 1000);
      if(b) b.style.setProperty('--p', (f * 100).toFixed(2) + '%');
      var vr = v.el.querySelector('.cu-mp-vr'); if(vr) vr.style.setProperty('--p', Math.round((S.muted ? 0 : S.vol) * 100) + '%');
      var c = v.el.querySelector('.cu-mp-ct'); if(c) c.textContent = mmss(t);
      var pb = v.el.querySelector('.cu-mp-pbar'); if(pb) pb.style.transform = 'scaleX(' + f.toFixed(4) + ')';
      if(hs) [].forEach.call(v.el.querySelectorAll('.cu-mp-eq'), function(q){ hs.forEach(function(h, k){ q.style.setProperty('--h' + k, h); }); });
    });
  }
  /* site : le mini lecteur n'apparaît que si le grand lecteur n'est pas à l'écran */
  var io = null, seen = new Set();
  function watch(el){
    if(!('IntersectionObserver' in w)) return;
    if(!io) io = new IntersectionObserver(function(es){ es.forEach(function(e){ if(e.isIntersecting) seen.add(e.target); else seen.delete(e.target); }); pillVis(); }, { threshold:.25 });
    io.observe(el);
  }
  function pillVis(){
    seen.forEach(function(el){ if(!el.isConnected) seen.delete(el); });
    var shown = seen.size > 0;
    var fl = false;
    pills.forEach(function(v){ v.el.hidden = !S.started || (!v.o.always && shown); if(!v.el.hidden && v.el.parentNode === d.body) fl = true; });
    if(d.body) d.body.classList.toggle('cu-mp-pill-on', fl);   // le site laisse la place au mini lecteur flottant (téléphone)
  }

  function mount(host, o){
    if(!host) return null;
    o = o || {};
    var el = d.createElement('div'); el.className = 'cu-mp'; host.innerHTML = ''; host.appendChild(el);
    var v = { el:el, o:o, kind:'player', sig:'' };
    el.addEventListener('click', onClick(v)); el.addEventListener('input', onInput);
    views.push(v); watch(el); paint(); paintVol();
    return { el:el, destroy:function(){ views = views.filter(function(x){ return x !== v; }); if(io) io.unobserve(el); seen.delete(el); el.remove(); } };
  }
  function pill(host, o){
    if(!host) return null;
    o = o || {};
    var el = d.createElement('div'); el.className = 'cu-mp-pill'; el.hidden = true; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Radio');
    host.appendChild(el);
    var v = { el:el, o:o, kind:'pill', sig:'' };
    el.addEventListener('click', onClick(v));
    pills.push(v); paint();
    return { el:el, destroy:function(){ pills = pills.filter(function(x){ return x !== v; }); el.remove(); } };
  }

  /* panneau radio (site) : le lecteur s'ouvre par-dessus la page, sans place réservée sur le dashboard.
     Ordinateur : à côté de la barre latérale ; téléphone : feuille au-dessus de la barre d'onglets. Échap / clic dehors pour fermer. */
  var pop = null, popO = null, popV = null;
  function panel(on, o){
    if(on === undefined) on = !(pop && !pop.hidden);
    if(!on){ if(pop && !pop.hidden){ pop.hidden = true; pop.classList.remove('is-in'); if(popO && popO.onClose) try{ popO.onClose(); }catch(e){} } return; }
    popO = o || popO || {};
    var x = L(popO);
    if(!pop){
      pop = d.createElement('div'); pop.className = 'cu-mp-pop'; pop.hidden = true; pop.setAttribute('role', 'dialog');
      pop.innerHTML = '<div class="cu-mp-pop-h"><b></b><button type="button" class="cu-mp-b cu-mp-px" data-pop="x"></button></div><div class="cu-mp-pop-b"></div>';
      d.body.appendChild(pop);
      pop.querySelector('[data-pop="x"]').innerHTML = IC.x;
      pop.addEventListener('click', function(e){ if(e.target.closest('[data-pop="x"]')) panel(false); });
      mount(pop.querySelector('.cu-mp-pop-b'), { lang:function(){ return popO && popO.lang ? (typeof popO.lang === 'function' ? popO.lang() : popO.lang) : 'fr'; } }); popV = views[views.length - 1];
      d.addEventListener('keydown', function(e){ if(e.key === 'Escape' && pop && !pop.hidden) panel(false); });
      d.addEventListener('pointerdown', function(e){
        if(!pop || pop.hidden || pop.contains(e.target) || (e.target.closest && e.target.closest('[data-mp-panel], .cu-mp-pill, .cu-tour'))) return;
        if(pv) return;   // visite guidée en cours sur la radio
        panel(false);
      }, true);
    }
    var xb = pop.querySelector('[data-pop="x"]'); xb.setAttribute('aria-label', x.closeP); xb.title = x.closeP;
    pop.setAttribute('aria-label', x.k);
    pop.hidden = false; paint(); paintVol();
    requestAnimationFrame(function(){ pop.classList.add('is-in'); });
  }
  function panelOpen(){ return !!(pop && !pop.hidden); }

  /* ---------- radios des joueurs ---------- */
  // liste = [{ id:'p-…', name, artist, g:{fr,en}, cover, abs:true, mine, tracks:[{ f:url, t, d }] }] : remplace les stations « joueur » précédentes
  function addStations(list){
    var keep = STATIONS.slice(0, OFFICIAL);
    (list || []).forEach(function(st){ if(st && st.id && st.tracks && st.tracks.length) keep.push(st); });
    STATIONS.length = 0; Array.prototype.push.apply(STATIONS, keep);
    SID = {}; STATIONS.forEach(function(st){ SID[st.id] = st; });
    Object.keys(S.mem).forEach(function(k){ var st = SID[k]; if(!st || S.mem[k].i >= st.tracks.length) delete S.mem[k]; });
    if(S.want && SID[S.want.st] && !S.started){ var wt = S.want; S.want = null; S.st = wt.st; S.i = Math.min(wt.i, SID[wt.st].tracks.length - 1); S.pos = wt.p; if(wt.mem) S.mem[wt.st] = wt.mem; if(a) load(S.i, S.pos); }
    if(!SID[S.st]){ if(a && playing()) a.pause(); S.st = 'sr'; S.i = 0; S.pos = 0; if(a) load(0, 0); }   // la radio écoutée a été retirée
    else if(S.i >= TR().length){ S.i = 0; S.pos = 0; }
    if(NAV && !SID[NAV.st]) NAV = { view:'stations', st:S.st };
    gen0++; paint();
  }
  function hooks(o){ HK = o || {}; gen0++; paint(); }

  w.CUMusic = { stations:STATIONS, addStations:addStations, hooks:hooks, tracks:SID.sr.tracks, mount:mount, pill:pill, panel:panel, panelOpen:panelOpen, panelEl:function(){ return pop; }, toggle:toggle, next:next, prev:prev, play:play, preview:preview, game:game,
    refresh:paint, playing:playing, started:function(){ return S.started; }, title:function(lang){ var x = TX[lang === 'en' ? 'en' : 'fr']; return x.k; } };
})();
