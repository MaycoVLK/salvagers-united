/* =====================================================================
   COURIERS UNITED · Échecs « Drake Interplanetary » (window.CUChess) — chargé à la demande par cu-arcade.js (page « Échecs »)
   Partie en différé entre deux joueurs : chacun joue quand il veut (minutes, heures, jours). La partie reste ouverte.
   - Données : une ligne par partie (table chess_games, liste des coups UCI) ; RPC chess_new / chess_move / chess_resign /
     chess_draw / chess_list (sql/2026-12-08-chess.sql). Aucune requête en boucle : le coup adverse arrive en direct par un
     canal temps réel (diffusion, sans écriture), sinon par la notification « chess », sinon au retour sur l'onglet.
   - Règles : cu-chess-engine.js (window.CUChessRules), chaque client rejoue et vérifie toute la partie.
   - Rendu : Three.js (vendor/three-r170.min.js, chargé seulement à l'ouverture d'un échiquier), deux vues animées :
     « 3D » (vue oblique, ombres, reflets, pièces tournées) et « Dessus » (vue de dessus classique, jetons à symboles).
     Plateau Drake Interplanetary peint en canvas (cadre blindé, voyants orange = couleur d'accent du thème).
   - Sons synthétisés en temps réel (aucun fichier) : servo, glissement hydraulique, impact métallique, capture, alarme d'échec…
     Même bouton « couper les sons » que l'arcade (cu-arc-mute).
   API : CUChess.hub(page) · CUChess.open(id) · CUChess.challenge(id, nom) · CUChess.stop() · CUChess.pause() ·
         CUChess.watching(id) · CUChess.ping(id) (notification reçue) · CUChess.busy()
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var RULES = function(){ return w.CUChessRules; };
  var TX = {
    fr:{ title:'Échecs', sub:'Drake Interplanetary', back:'Mes parties', hubL:'Des parties en différé contre les autres joueurs : joue ton coup quand tu veux, ton adversaire est prévenu et répond quand il peut, même des jours plus tard.',
      newG:'Nouvelle partie', mine:'Mes parties', live:'En cours', done:'Terminées', none:'Aucune partie en cours. Défie un joueur : il reçoit l\'invitation dans sa messagerie.',
      yourTurn:'À toi de jouer', theirTurn:'À {n} de jouer', waitAcc:'En attente de {n}', youWhite:'Tu as les blancs', youBlack:'Tu as les noirs', white:'Blancs', black:'Noirs',
      ago:'il y a {t}', now:'à l\'instant', mn:'min', h:'h', d:'j', moves:'{n} coups', move1:'1 coup', open:'Ouvrir', play:'Jouer',
      win:'Victoire', lose:'Défaite', draw:'Nulle', declined:'Partie refusée', declinedBy:'{n} a refusé la partie',
      reason:{ mate:'échec et mat', resign:'abandon', stalemate:'pat', repetition:'triple répétition', fifty:'règle des 50 coups', material:'matériel insuffisant', agreement:'nulle acceptée', timeout:'30 jours sans coup', declined:'refusée' },
      view3d:'3D', viewTop:'Dessus', viewL:'Vue', sound:'Sons', mute:'Couper les sons', unmute:'Remettre les sons', more:'Plus d\'actions',
      offer:'Proposer la nulle', resign:'Abandonner', decline:'Refuser la partie', resignQ:'Abandonner la partie contre {n} ? Elle sera comptée comme perdue.', declineQ:'Refuser la partie de {n} ? Elle sera fermée.',
      offerQ:'Proposer la nulle à {n} ? Il pourra l\'accepter ou continuer à jouer.', offered:'Nulle proposée à {n}', theyOffer:'{n} propose la nulle', accept:'Accepter', refuse:'Continuer à jouer', cancelOffer:'Retirer',
      check:'Échec !', mateT:'Échec et mat', you:'Toi', online:'regarde la partie', offline:'hors ligne', lastSeen:'dernier coup {t}',
      moveList:'Coups', noMoves:'Les blancs commencent.', toLive:'Revenir à la position actuelle', review:'Position du coup {n}', rematch:'Revanche', toHub:'Mes parties',
      promo:'Promotion', promoS:'Choisis la pièce', sending:'Envoi du coup…', sent:'Coup envoyé', err:'Le coup n\'a pas pu être envoyé. La partie est rechargée.',
      stale:'Ton adversaire a joué entre-temps : la partie est à jour.', loadErr:'Impossible d\'ouvrir cette partie.', bad:'Un coup invalide a été trouvé dans cette partie : elle s\'arrête au coup {n}.',
      noSql:'Les échecs arrivent bientôt.', loading:'Préparation de l\'échiquier…', webgl:'Ton navigateur n\'affiche pas la 3D : vue de dessus seulement.',
      hint:'Clique une pièce puis sa case, ou glisse-la. Clic droit maintenu : tourner autour du plateau. Molette : zoom.', hintTop:'Clique une pièce puis sa case, ou glisse-la.',
      hintTouch:'Touche une pièce puis sa case, ou fais-la glisser. En 3D, deux doigts : tourner autour du plateau et zoomer.', hintTouchTop:'Touche une pièce puis sa case, ou fais-la glisser.',
      keys:'← → revoir les coups · V changer de vue', challenge:'Défier aux échecs', challengeS:'Une partie en différé : vous jouez chacun à votre rythme. Ton adversaire reçoit l\'invitation dans sa messagerie et sur l\'overlay.',
      started:'Partie lancée contre {n}', errors:{ too_many:'Trop de parties créées : attends quelques minutes.', too_many_games:'Tu as déjà 30 parties en cours.', blocked:'Impossible de défier ce joueur.', generic:'La partie n\'a pas pu être créée.' },
      msgIn:'{n} te défie aux échecs', msgOut:'Tu as défié {n} aux échecs', msgS:'Arcade · Échecs Drake Interplanetary, en différé', prev:'Défi aux échecs', notifT:'Échecs', notifS:'{n} a joué. À toi !', notifG:'Du nouveau dans une partie d\'échecs.',
      winW:'Les blancs gagnent', winB:'Les noirs gagnent', test:'Partie de test', testS:'Admin : une partie contre toi-même, tu joues les deux couleurs (base, coups, fin de partie, sons, vues).', testN:'Partie de test (contre toi-même)',
      captured:'Prises', adv:'+{n}', turnN:'Coup {n}', capT:'Pièces prises', gameN:'Partie contre {n}', liveTag:'En direct' },
    en:{ title:'Chess', sub:'Drake Interplanetary', back:'My games', hubL:'Correspondence games against other players: play your move whenever you like, your opponent is notified and answers when they can, even days later.',
      newG:'New game', mine:'My games', live:'Ongoing', done:'Finished', none:'No game in progress. Challenge a player: they get the invite in their messages.',
      yourTurn:'Your move', theirTurn:'{n} to move', waitAcc:'Waiting for {n}', youWhite:'You play white', youBlack:'You play black', white:'White', black:'Black',
      ago:'{t} ago', now:'just now', mn:'min', h:'h', d:'d', moves:'{n} moves', move1:'1 move', open:'Open', play:'Play',
      win:'Victory', lose:'Defeat', draw:'Draw', declined:'Game declined', declinedBy:'{n} declined the game',
      reason:{ mate:'checkmate', resign:'resignation', stalemate:'stalemate', repetition:'threefold repetition', fifty:'50-move rule', material:'insufficient material', agreement:'draw agreed', timeout:'30 days without a move', declined:'declined' },
      view3d:'3D', viewTop:'Top', viewL:'View', sound:'Sounds', mute:'Mute sounds', unmute:'Unmute sounds', more:'More actions',
      offer:'Offer a draw', resign:'Resign', decline:'Decline the game', resignQ:'Resign the game against {n}? It will count as a loss.', declineQ:'Decline {n}\'s game? It will be closed.',
      offerQ:'Offer {n} a draw? They can accept it or keep playing.', offered:'Draw offered to {n}', theyOffer:'{n} offers a draw', accept:'Accept', refuse:'Keep playing', cancelOffer:'Withdraw',
      check:'Check!', mateT:'Checkmate', you:'You', online:'watching the game', offline:'offline', lastSeen:'last move {t}',
      moveList:'Moves', noMoves:'White moves first.', toLive:'Back to the current position', review:'Position after move {n}', rematch:'Rematch', toHub:'My games',
      promo:'Promotion', promoS:'Pick the piece', sending:'Sending move…', sent:'Move sent', err:'The move could not be sent. The game was reloaded.',
      stale:'Your opponent played in the meantime: the game is up to date.', loadErr:'This game could not be opened.', bad:'An invalid move was found in this game: it stops at move {n}.',
      noSql:'Chess is coming soon.', loading:'Setting up the board…', webgl:'Your browser can\'t show 3D: top view only.',
      hint:'Click a piece then its square, or drag it. Hold right click: orbit the board. Wheel: zoom.', hintTop:'Click a piece then its square, or drag it.',
      hintTouch:'Tap a piece then its square, or drag it. In 3D, two fingers: orbit the board and zoom.', hintTouchTop:'Tap a piece then its square, or drag it.',
      keys:'← → step through moves · V switch view', challenge:'Challenge to chess', challengeS:'A correspondence game: you each play at your own pace. Your opponent gets the invite in their messages and on the overlay.',
      started:'Game started against {n}', errors:{ too_many:'Too many games created: wait a few minutes.', too_many_games:'You already have 30 games in progress.', blocked:'You can\'t challenge this player.', generic:'The game could not be created.' },
      msgIn:'{n} challenges you to chess', msgOut:'You challenged {n} to chess', msgS:'Arcade · Drake Interplanetary chess, correspondence', prev:'Chess challenge', notifT:'Chess', notifS:'{n} played. Your move!', notifG:'News in one of your chess games.',
      winW:'White wins', winB:'Black wins', test:'Test game', testS:'Admin: a game against yourself, you play both colours (database, moves, game end, sounds, views).', testN:'Test game (against yourself)',
      captured:'Captured', adv:'+{n}', turnN:'Move {n}', capT:'Captured pieces', gameN:'Game against {n}', liveTag:'Live' }
  };
  // contexte partagé avec l'arcade (site ou overlay) : langue, client Supabase, joueur, notifications
  function X(){ return (w.CUArcade && w.CUArcade.ctx) ? w.CUArcade.ctx() : { lang:function(){ return 'fr'; }, client:function(){ return null; }, me:function(){ return null; }, toast:function(){}, show:function(){} }; }
  function L(){ try{ return X().lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function client(){ try{ return X().client(); }catch(e){ return null; } }
  function me(){ try{ return X().me(); }catch(e){ return null; } }
  function toast(m, bad){ try{ X().toast(m, bad); }catch(e){} }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function lsGet(k, def){ try{ var v = localStorage.getItem(k); return v == null ? def : v; }catch(e){ return def; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  var reduced = false; try{ reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  // téléphone / tablette : écran tactile sans souris → vue de dessus par défaut, rendu allégé, consignes tactiles
  function touch(){ try{ return !w.matchMedia('(any-pointer: fine)').matches; }catch(e){ return false; } }
  function small(){ return w.innerWidth < 700; }
  function ago(ts){ var t = T(), s = (Date.now() - new Date(ts).getTime()) / 1000; if(!(s >= 0) || s < 60) return t.now;
    var v = s < 3600 ? Math.floor(s / 60) + ' ' + t.mn : s < 86400 ? Math.floor(s / 3600) + ' ' + t.h : Math.floor(s / 86400) + ' ' + t.d; return t.ago.replace('{t}', v); }
  function errMsg(e){ var t = T(), m = String((e && (e.message || e.details)) || ''); for(var k in t.errors) if(m.indexOf(k) >= 0) return t.errors[k]; return t.errors.generic; }

  /* ---------- symboles des pièces (vue de dessus, liste des coups, promotion, miniatures) : viewBox 100 × 100 ---------- */
  var GL = {
    p:'M50 16a12 12 0 0 1 8.6 20.4C64.4 39.6 68 45 68 51h-8l5 21H35l5-21h-8c0-6 3.6-11.4 9.4-14.6A12 12 0 0 1 50 16z',
    r:'M27 16h11v8h6v-8h12v8h6v-8h11v20l-8 6v25l5 5H30l5-5V42l-8-6z',
    b:'M50 8a6 6 0 1 1 0 12a6 6 0 1 1 0-12zM50 21c13 9 19 19 17 31-1 7-5 11-9 14h4v6H38v-6h4c-4-3-8-7-9-14-2-12 4-22 17-31z',
    n:'M30 72c1-10 6-16 12-21 3-3 4-6 3-9-5 3-11 5-16 8-5 1-9-2-9-7 0-4 3-7 6-10 6-8 13-15 19-19l1-8 6 5c15 2 25 14 26 30 1 13-2 23-5 31z',
    q:'M17 30l11 34h44l11-34-15 14-5-24-11 23-2-25-2 25-11-23-5 24zM28 64h44l-3 8H31z',
    k:'M46 4h8v8h8v8h-8v9h-8v-9h-8v-8h8zM50 31c15 0 26 6 26 16 0 7-6 13-9 19H33c-3-6-9-12-9-19 0-10 11-16 26-16zM33 66h34l-2 6H35z'
  };
  var GBASE = 'M24 74h52l3 6H21zM19 82h62l3 8H16z';
  var QBALLS = [[17, 28], [33, 18], [50, 14], [67, 18], [83, 28]];
  function glyphSvg(p, cls){
    var k = p.toLowerCase(), wt = p !== k;
    return '<svg class="cu-chs-gl ' + (wt ? 'is-w' : 'is-b') + (cls ? ' ' + cls : '') + '" viewBox="0 0 100 100" aria-hidden="true"><path d="' + GL[k] + GBASE + '"/>' +
      (k === 'q' ? QBALLS.map(function(b){ return '<circle cx="' + b[0] + '" cy="' + b[1] + '" r="5"/>'; }).join('') : '') +
      (k === 'b' ? '<path class="sl" d="M56 30l-11 14"/>' : '') + (k === 'n' ? '<circle class="ey" cx="56" cy="30" r="3"/>' : '') + '</svg>';
  }
  function glyphDraw(x, p, cx, cy, sz, fill, line, lw){
    var k = p.toLowerCase(), s = sz / 100;
    x.save(); x.translate(cx - sz / 2, cy - sz / 2); x.scale(s, s);
    var path = new Path2D(GL[k] + GBASE); x.fillStyle = fill; x.strokeStyle = line; x.lineWidth = lw / s; x.lineJoin = 'round';
    x.fill(path); if(lw) x.stroke(path);
    if(k === 'q') QBALLS.forEach(function(b){ var c = new Path2D(); c.arc(b[0], b[1], 5, 0, 6.283); x.fill(c); if(lw) x.stroke(c); });
    if(k === 'b'){ x.strokeStyle = line; x.lineWidth = 5; x.beginPath(); x.moveTo(56, 30); x.lineTo(45, 44); x.stroke(); }
    if(k === 'n'){ x.fillStyle = line; x.beginPath(); x.arc(56, 30, 3.2, 0, 6.283); x.fill(); }
    x.restore();
  }
  // couleur d'accent du thème (le canvas ne comprend pas color-mix : on laisse le navigateur la résoudre)
  function cssColor(name, def){
    try{ var pr = d.createElement('i'); pr.style.cssText = 'position:absolute;width:0;height:0;color:var(' + name + ',' + def + ')'; d.body.appendChild(pr); var c = getComputedStyle(pr).color; pr.remove();
      var m = c.match(/[\d.]+/g); if(m && m.length >= 3) return [+m[0], +m[1], +m[2]]; }catch(e){}
    var h = def.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbS(c, a){ return a == null ? 'rgb(' + c.join(',') + ')' : 'rgba(' + c.join(',') + ',' + a + ')'; }

  /* ---------- miniature 2D (liste des parties) ---------- */
  function mini(pos, flip, size){
    var c = d.createElement('canvas'), dpr = Math.min(2, w.devicePixelRatio || 1); c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = size + 'px';
    var x = c.getContext('2d'), q = size * dpr / 8, acc = cssColor('--accent', '#ff7a1a');
    for(var s = 0; s < 64; s++){
      var f = s & 7, r = s >> 3, px = (flip ? 7 - f : f) * q, py = (flip ? r : 7 - r) * q;
      x.fillStyle = (f + r) % 2 ? '#b9a682' : '#18191b'; x.fillRect(px, py, q, q);
      var p = pos.b[s]; if(p) glyphDraw(x, p, px + q / 2, py + q / 2, q * .92, p === p.toUpperCase() ? '#e6d6b2' : '#26282c', rgbS(acc), q * .045);
    }
    if(pos.hist.length){ var m = pos.hist[pos.hist.length - 1]; [m.from, m.to].forEach(function(s2){ var f2 = s2 & 7, r2 = s2 >> 3; x.fillStyle = rgbS(acc, .28); x.fillRect((flip ? 7 - f2 : f2) * q, (flip ? r2 : 7 - r2) * q, q, q); }); }
    return c;
  }

  /* =====================================================================
     SONS — synthèse procédurale (oscillateurs + bruit filtré + réverbération générée), aucun fichier.
     ===================================================================== */
  var AU = null, muted = lsGet('cu-arc-mute', '') === '1', AMB = null;
  function au(){
    if(AU) return AU;
    var A = w.AudioContext || w.webkitAudioContext; if(!A) return null;
    var c = new A(), comp = c.createDynamicsCompressor(), master = c.createGain();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .003; comp.release.value = .25;
    master.gain.value = .9; master.connect(comp); comp.connect(c.destination);
    // salle métallique courte : réverbération générée (bruit à décroissance exponentielle, un peu « hangar »)
    var len = Math.floor(c.sampleRate * 2.2), ir = c.createBuffer(2, len, c.sampleRate);
    for(var ch = 0; ch < 2; ch++){ var dd = ir.getChannelData(ch); for(var i = 0; i < len; i++){ var k = i / len; dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 3.2) * (1 + .4 * Math.sin(i / 37)); } }
    var verb = c.createConvolver(), wet = c.createGain(); verb.buffer = ir; wet.gain.value = .34; verb.connect(wet); wet.connect(master);
    var nb = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for(var j = 0; j < nd.length; j++) nd[j] = Math.random() * 2 - 1;
    AU = { c:c, master:master, verb:verb, noise:nb, last:{} };
    return AU;
  }
  function out(a, node, pan, verb){
    var dst = node;
    if(pan && a.c.createStereoPanner){ var p = a.c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); node.connect(p); dst = p; }
    dst.connect(a.master);
    if(verb){ var s = a.c.createGain(); s.gain.value = verb; dst.connect(s); s.connect(a.verb); }
  }
  function tone(a, t, o, base){
    var c = a.c, osc = c.createOscillator(), g = c.createGain(), st = t + (o.dl || 0), end = st + o.d, v = o.v * (base.v || 1), p = base.p || 1;
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f0 * p, st); if(o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1 * p), end);
    if(o.det) osc.detune.value = o.det;
    g.gain.setValueAtTime(.0001, st); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), st + (o.at || .004)); g.gain.exponentialRampToValueAtTime(.0001, end);
    osc.connect(g); var node = g;
    if(o.lp){ var f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); node = f; }
    out(a, node, base.pan, o.verb); osc.start(st); osc.stop(end + .05);
  }
  function noise(a, t, o, base){
    var c = a.c, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), st = t + (o.dl || 0), end = st + o.d, v = o.v * (base.v || 1);
    s.buffer = a.noise; s.loop = true;
    f.type = o.ft || 'lowpass'; f.Q.value = o.q || .7; f.frequency.setValueAtTime(o.f0, st); if(o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, end);
    g.gain.setValueAtTime(.0001, st); g.gain.exponentialRampToValueAtTime(Math.max(.0002, v), st + (o.at || .003)); g.gain.exponentialRampToValueAtTime(.0001, end);
    s.connect(f); f.connect(g); out(a, g, base.pan, o.verb); s.start(st, Math.random() * 1.2); s.stop(end + .05);
  }
  function N(o){ o.n = 1; return o; }
  // impact métallique : partiels inharmoniques (une plaque d'acier frappée) + coup sourd + bruit filtré
  function metal(f, v, d, dl){ return [{ f0:f, d:d, v:v, dl:dl || 0, verb:.4 }, { f0:f * 2.76, d:d * .7, v:v * .55, dl:dl || 0, verb:.4 }, { f0:f * 5.4, d:d * .45, v:v * .3, dl:dl || 0, verb:.3 }, { f0:f * 8.93, d:d * .3, v:v * .16, dl:dl || 0 }]; }
  var SND = {
    hover:{ gap:60, l:[{ f0:2400, d:.018, type:'square', v:.012, lp:5200 }] },
    select:{ l:[N({ ft:'bandpass', f0:300, f1:2200, q:3, d:.22, at:.06, v:.07 }), { f0:180, f1:330, d:.2, type:'triangle', v:.05, at:.05 }, { f0:2600, d:.03, type:'square', v:.018, lp:6000, dl:.16 }] },
    drop:{ l:[N({ ft:'bandpass', f0:2000, f1:300, q:3, d:.18, v:.05 }), { f0:300, f1:160, d:.16, type:'triangle', v:.04 }] },
    slide:{ l:[N({ ft:'bandpass', f0:500, f1:1500, q:1.4, d:.42, at:.12, v:.06 }), N({ ft:'highpass', f0:5000, d:.3, at:.1, v:.012 }), { f0:90, f1:120, d:.4, type:'sawtooth', v:.018, lp:500, at:.1 }] },
    land:{ l:[{ f0:120, f1:52, d:.32, v:.32 }, N({ f0:2400, f1:300, d:.12, v:.16 }), N({ ft:'bandpass', f0:900, q:1.2, d:.08, v:.08 })].concat(metal(523, .05, .9)) },
    capture:{ l:[{ f0:1400, f1:70, d:.32, type:'sawtooth', v:.07, lp:3600 }, N({ ft:'highpass', f0:2600, f1:900, d:.2, v:.1 }), { f0:95, f1:38, d:.5, v:.36 }, N({ f0:3000, f1:160, d:.7, v:.22, verb:.45 }),
      N({ ft:'bandpass', f0:1600, q:4, d:.05, v:.1, dl:.07 }), N({ ft:'bandpass', f0:900, q:4, d:.06, v:.09, dl:.13 }), N({ ft:'bandpass', f0:2300, q:5, d:.05, v:.07, dl:.2 })].concat(metal(392, .045, 1.1, .02)) },
    castle:{ l:[{ f0:120, f1:52, d:.3, v:.26 }, N({ f0:2200, f1:300, d:.1, v:.12 }), { f0:110, f1:50, d:.3, v:.22, dl:.22 }, N({ f0:2000, f1:300, d:.1, v:.1, dl:.22 })].concat(metal(587, .04, .8), metal(440, .04, .8, .22)) },
    check:{ l:[{ f0:880, d:.14, type:'square', v:.05, lp:2600 }, { f0:660, d:.14, type:'square', v:.05, lp:2600, dl:.18 }, { f0:880, d:.14, type:'square', v:.04, lp:2600, dl:.36 }, { f0:660, d:.22, type:'square', v:.04, lp:2600, dl:.54, verb:.35 }] },
    promo:{ l:[{ f0:523, d:.16, type:'triangle', v:.06, verb:.4 }, { f0:659, d:.16, type:'triangle', v:.06, dl:.08, verb:.4 }, { f0:784, d:.16, type:'triangle', v:.06, dl:.16, verb:.4 }, { f0:1046, d:.6, type:'triangle', v:.06, dl:.24, verb:.6 },
      N({ ft:'highpass', f0:5000, f1:9000, d:.8, at:.2, v:.03, dl:.1 }), { f0:65, f1:130, d:.7, v:.1, at:.2 }] },
    mate:{ l:[N({ f0:1800, f1:70, d:2.2, v:.42, verb:.6 }), { f0:62, f1:26, d:1.6, v:.42 }, { f0:46, f1:30, d:1.2, type:'triangle', v:.2, dl:.1 },
      { f0:392, f1:370, d:1.4, type:'sawtooth', v:.03, lp:1400, dl:.35, verb:.5 }, { f0:466, f1:440, d:1.4, type:'sawtooth', v:.025, lp:1400, dl:.35, verb:.5 }, { f0:587, f1:554, d:1.6, type:'sawtooth', v:.02, lp:1400, dl:.35, verb:.5 }] },
    win:{ l:[{ f0:523, d:.14, type:'square', v:.04, lp:3000 }, { f0:659, d:.14, type:'square', v:.04, lp:3000, dl:.12 }, { f0:784, d:.14, type:'square', v:.04, lp:3000, dl:.24 }, { f0:1046, d:.7, type:'square', v:.045, lp:3200, dl:.36, verb:.5 },
      { f0:523, d:.9, type:'triangle', v:.05, dl:.36, verb:.5 }, N({ ft:'highpass', f0:7000, d:.8, at:.1, v:.02, dl:.36 })] },
    lose:{ l:[{ f0:440, f1:415, d:.4, type:'triangle', v:.06, verb:.4 }, { f0:349, f1:330, d:.5, type:'triangle', v:.06, dl:.3, verb:.4 }, { f0:262, f1:247, d:1, type:'triangle', v:.07, dl:.6, verb:.6 }] },
    drawn:{ l:[{ f0:440, d:.3, type:'triangle', v:.05, verb:.4 }, { f0:554, d:.3, type:'triangle', v:.05, dl:.2, verb:.4 }, { f0:440, d:.7, type:'triangle', v:.05, dl:.4, verb:.6 }] },
    boot:{ l:[N({ ft:'bandpass', f0:120, f1:2400, q:2, d:1.1, at:.5, v:.08, verb:.4 }), { f0:55, f1:110, d:1.1, at:.5, v:.12 }, { f0:880, d:.06, type:'square', v:.03, lp:3000, dl:.9 }, { f0:1320, d:.06, type:'square', v:.03, lp:3000, dl:1 }, { f0:1760, d:.18, type:'square', v:.03, lp:3400, dl:1.1, verb:.4 }] },
    ping:{ l:[{ f0:1318, d:.35, v:.05, verb:.5 }, { f0:1760, d:.5, v:.045, dl:.12, verb:.6 }, { f0:2637, d:.2, v:.015, dl:.12 }] },
    nope:{ gap:120, l:[{ f0:110, d:.14, type:'square', v:.05, lp:900 }, { f0:104, d:.14, type:'square', v:.04, lp:900, dl:.02 }] },
    view:{ l:[N({ ft:'bandpass', f0:200, f1:1800, q:1.2, d:.7, at:.3, v:.07, verb:.3 }), { f0:70, f1:140, d:.7, at:.3, v:.06 }] },
    tick:{ gap:40, l:[{ f0:1900, d:.02, type:'square', v:.02, lp:4200 }] },
    offer:{ l:[{ f0:660, d:.18, type:'triangle', v:.05, verb:.4 }, { f0:880, d:.3, type:'triangle', v:.05, dl:.14, verb:.5 }] }
  };
  function sfx(n, o){
    if(muted) return; o = o || {}; var r = SND[n]; if(!r) return;
    var a = au(); if(!a) return; if(a.c.state === 'suspended') try{ a.c.resume(); }catch(e){}
    var now = performance.now(); if(r.gap && a.last[n] && now - a.last[n] < r.gap) return; a.last[n] = now;
    var base = { v:o.v || 1, p:o.p || 1, pan:o.pan || 0 }, t = a.c.currentTime + .005;
    r.l.forEach(function(l){ if(l.n) noise(a, t, l, base); else tone(a, t, l, base); });
  }
  // nappe d'ambiance très basse (salle des machines d'un Drake : bourdonnement, ventilation) pendant qu'un échiquier est ouvert
  function ambient(on){
    var a = AU || (on ? au() : null); if(!a) return;
    var t = a.c.currentTime;
    if(on && !muted && !AMB){
      var g = a.c.createGain(); g.gain.value = 0; g.connect(a.master);
      var src = [], o1 = a.c.createOscillator(), o2 = a.c.createOscillator(), lp = a.c.createBiquadFilter(), ns = a.c.createBufferSource(), nf = a.c.createBiquadFilter(), ng = a.c.createGain(), lfo = a.c.createOscillator(), lg = a.c.createGain();
      o1.type = 'sawtooth'; o1.frequency.value = 55; o2.type = 'sawtooth'; o2.frequency.value = 55.35; lp.type = 'lowpass'; lp.frequency.value = 180; o1.connect(lp); o2.connect(lp);
      var og = a.c.createGain(); og.gain.value = .22; lp.connect(og); og.connect(g);
      ns.buffer = a.noise; ns.loop = true; nf.type = 'bandpass'; nf.frequency.value = 700; nf.Q.value = .5; ng.gain.value = .12; ns.connect(nf); nf.connect(ng); ng.connect(g);
      lfo.frequency.value = .07; lg.gain.value = 260; lfo.connect(lg); lg.connect(nf.frequency);
      [o1, o2, ns, lfo].forEach(function(s){ s.start(); src.push(s); });
      g.gain.setTargetAtTime(.05, t, 1.2);
      AMB = { g:g, src:src };
    } else if((!on || muted) && AMB){
      var A2 = AMB; AMB = null; A2.g.gain.setTargetAtTime(0, t, .3); setTimeout(function(){ A2.src.forEach(function(s){ try{ s.stop(); }catch(e){} }); try{ A2.g.disconnect(); }catch(e){} }, 1500);
    }
  }
  function setMuted(v){ muted = v; lsSet('cu-arc-mute', v ? '1' : ''); if(v) ambient(false); else if(G && G.open) ambient(true); }

  /* =====================================================================
     DONNÉES (Supabase)
     ===================================================================== */
  var LIST = null, LIST_AT = 0, sqlOff = false;
  async function list(force){
    var cl = client(); if(!cl || !me()) return [];
    if(!force && LIST && Date.now() - LIST_AT < 20000) return LIST;
    var r = null; try{ r = await cl.rpc('chess_list'); }catch(e){ r = { error:e }; }
    if(r && r.error){ if(/chess_|function|schema/i.test(r.error.message || '')) sqlOff = true; return LIST || []; }
    sqlOff = false; LIST = (r && r.data) || []; LIST_AT = Date.now(); return LIST;
  }
  function nMoves(ply){ var n = Math.ceil(ply / 2), t = T(); return n === 1 ? t.move1 : t.moves.replace('{n}', n); }
  function selfGame(g){ return !!g && g.white === g.black; }   // partie de test (admin) : on joue les deux camps
  function myColor(g){ return selfGame(g) ? toMove(g) : g.white === me() ? 'w' : 'b'; }
  function isAdmin(){ try{ return !!(X().admin && X().admin()); }catch(e){ return false; } }
  function toMove(g){ return g.ply % 2 === 0 ? 'w' : 'b'; }
  function myTurn(g){ return g.status === 'active' && toMove(g) === myColor(g); }
  function outcome(g){ if(g.status === 'declined') return 'declined'; if(!g.result) return null; if(g.result === '1/2') return 'draw'; return (g.result === '1-0') === (myColor(g) === 'w') ? 'win' : 'lose'; }

  /* =====================================================================
     ÉCRAN « MES PARTIES » (dans la page de l'arcade)
     ===================================================================== */
  var PAGE = null, G = null, B3 = null, VIEW = null;
  var KNIGHT_IC = '<svg viewBox="0 0 100 100" aria-hidden="true" class="cu-chs-ic"><path d="' + GL.n + GBASE + '"/></svg>';
  function bar(title, right, hub1){
    var t = T();
    return '<div class="cu-arc-bar cu-chs-bar">' + (hub1 ? '' : '<button type="button" class="cu-arc-bk" data-chs="back">‹ ' + esc(t.back) + '</button>') +
      '<span class="cu-arc-name">' + title + '</span>' + (right || '') + '</div>';
  }
  async function hub(page){
    stop(); PAGE = page || PAGE; if(!PAGE) return;
    var t = T();
    PAGE.innerHTML = '<div class="cu-chs cu-chs-hub">' + bar(esc(t.title) + ' <span class="cu-chs-sub">' + esc(t.sub) + '</span>',
        '<div class="cu-arc-hud">' + (isAdmin() ? '<button type="button" class="btn-secondary btn-sm" data-chs="test" title="' + esc(t.testS) + '">' + esc(t.test) + '</button>' : '') +
        '<button type="button" class="btn-primary btn-sm" data-chs="new">' + KNIGHT_IC + ' ' + esc(t.newG) + '</button></div>', true) +
      '<p class="cu-chs-lead">' + esc(t.hubL) + '</p><div class="cu-chs-lists" id="cuChsLists"><div class="cu-arc-load"><i></i><i></i><i></i></div></div></div>';
    bind();
    var l = await list(true); if(!PAGE || !PAGE.querySelector('#cuChsLists') || G) return;
    paintHub(l);
  }
  function paintHub(l){
    var box = PAGE && PAGE.querySelector('#cuChsLists'); if(!box) return; var t = T();
    if(sqlOff){ box.innerHTML = '<p class="cu-arc-empty">' + esc(t.noSql) + '</p>'; return; }
    var act = l.filter(function(g){ return g.status === 'active'; }), fin = l.filter(function(g){ return g.status !== 'active'; });
    act.sort(function(a, b){ return (myTurn(b) ? 1 : 0) - (myTurn(a) ? 1 : 0) || new Date(b.updated_at) - new Date(a.updated_at); });
    box.innerHTML = '<section class="cu-chs-sec"><h2 class="cu-chs-h">' + esc(t.live) + ' <span>' + act.length + '</span></h2>' +
        (act.length ? '<div class="cu-chs-grid">' + act.map(cardHtml).join('') + '</div>' : (w.CUDots ? w.CUDots.empty({ svg:KNIGHT_IC, t:t.none, btn:'<button type="button" class="btn-primary" data-chs="new">' + esc(t.newG) + '</button>' }) : '<p class="cu-arc-empty">' + esc(t.none) + '</p>')) + '</section>' +
      (fin.length ? '<section class="cu-chs-sec"><h2 class="cu-chs-h">' + esc(t.done) + ' <span>' + fin.length + '</span></h2><div class="cu-chs-grid is-done">' + fin.map(cardHtml).join('') + '</div></section>' : '');
    box.querySelectorAll('[data-mini]').forEach(function(el){
      var g = l.filter(function(x){ return x.id === el.getAttribute('data-mini'); })[0]; if(!g) return;
      var R = RULES(), pos = R.replay(g.moves ? g.moves.split(' ') : []).pos; el.appendChild(mini(pos, myColor(g) === 'b', 92));
    });
  }
  function cardHtml(g, i){
    var t = T(), mine = myTurn(g), oc = outcome(g), n = selfGame(g) ? t.testN : (g.opp_name || '?'), col = myColor(g);
    var st = g.status === 'active'
      ? (mine ? '<span class="cu-chs-pill is-turn"><i class="ds-live"></i>' + esc(t.yourTurn) + '</span>' : '<span class="cu-chs-pill">' + esc(g.ply === 0 || (g.ply === 1 && col === 'w') ? t.waitAcc.replace('{n}', n) : t.theirTurn.replace('{n}', n)) + '</span>') +
        (g.draw_by && g.draw_by !== me() ? '<span class="cu-chs-pill is-warn">½ ' + esc(t.theyOffer.replace('{n}', n)) + '</span>' : '')
      : '<span class="cu-chs-pill is-' + (selfGame(g) && oc !== 'draw' ? 'draw' : oc) + '">' + esc(oc === 'declined' ? t.declined : selfGame(g) && oc !== 'draw' ? (g.result === '1-0' ? t.winW : t.winB) : t[oc]) + (g.reason && oc !== 'declined' ? ' · ' + esc(t.reason[g.reason] || '') : '') + '</span>';
    return '<button type="button" class="cu-chs-card' + (mine ? ' is-turn' : '') + '" data-chs="open" data-id="' + esc(g.id) + '" style="--i:' + i + '">' +
      '<span class="cu-chs-mini" data-mini="' + esc(g.id) + '"></span>' +
      '<span class="cu-chs-cb"><span class="cu-chs-opp"><span class="av">' + (g.opp_avatar ? '<img src="' + esc(g.opp_avatar) + '" alt="" loading="lazy">' : esc(n.charAt(0).toUpperCase())) + '</span><b title="' + esc(n) + '">' + esc(n) + '</b></span>' +
        '<span class="cu-chs-meta"><span class="cu-chs-col is-' + col + '"></span>' + esc(col === 'w' ? t.youWhite : t.youBlack) + (g.ply ? ' · ' + esc(nMoves(g.ply)) : '') + '</span>' +
        '<span class="cu-chs-sts">' + st + '</span><small class="cu-chs-ago">' + esc(ago(g.updated_at)) + '</small></span></button>';
  }

  /* =====================================================================
     ÉCRAN « PARTIE »
     ===================================================================== */
  async function open(id, opts){
    opts = opts || {};
    if(!PAGE){ try{ PAGE = w.CUArcade && w.CUArcade.page ? w.CUArcade.page() : null; }catch(e){} }
    if(!PAGE) return;
    var t = T(), cl = client(), my = me(); if(!cl || !my) return;
    stop();
    G = { id:id, open:true, loading:true };
    var g0 = G;
    PAGE.innerHTML = '<div class="cu-chs cu-chs-game is-loading">' + bar(esc(t.title)) + '<div class="cu-arc-load"><i></i><i></i><i></i></div></div>';
    bind();
    var g = await fetchGame(id);
    if(G !== g0) return;
    if(!g){ toast(t.loadErr, true); hub(); return; }
    Object.assign(G, g); G.loading = false;
    var R = RULES(), rp = R.replay(G.moves), seen = +lsGet('cu-chs-seen-' + id, '-1');
    G.pos = rp.pos; G.bad = rp.bad; G.view = null;
    layout();
    mark(id);
    // le dernier coup de l'adversaire, pas encore vu sur cet appareil : on le rejoue en animation
    var replayLast = !selfGame(G) && G.ply > 0 && seen >= 0 && seen < G.ply && G.pos.hist.length === G.ply && G.pos.hist[G.ply - 1].color !== myColor(G);
    await boardUp(replayLast);
    if(G !== g0) return;
    lsSet('cu-chs-seen-' + id, String(G.ply));
    channel();
    sfx('boot', { v:.8 }); ambient(true);
    if(G.bad >= 0) toast(t.bad.replace('{n}', G.bad + 1), true);
    if(G.status !== 'active') setTimeout(function(){ if(G === g0) result(false); }, replayLast ? 1400 : 500);
  }
  async function fetchGame(id){
    var cl = client(), my = me(); if(!cl) return null;
    var r = null; try{ r = await cl.from('chess_games').select('id,white,black,created_by,moves,ply,status,result,reason,draw_by,created_at,updated_at').eq('id', id).maybeSingle(); }catch(e){}
    var x = r && r.data; if(!x) return null;
    var oppId = x.white === my ? x.black : x.white, opp = { id:oppId, name:'?', avatar:null };
    if(G && G.opp && G.opp.id === oppId) opp = G.opp;
    else try{ var p = await cl.from('profiles').select('id,rsi_handle,discord_username,avatar_url').eq('id', oppId).maybeSingle(); if(p && p.data) opp = { id:oppId, name:p.data.rsi_handle || p.data.discord_username || '?', avatar:p.data.avatar_url || null }; }catch(e){}
    return { id:x.id, white:x.white, black:x.black, created_by:x.created_by, moves:x.moves ? x.moves.split(' ') : [], ply:x.ply, status:x.status, result:x.result, reason:x.reason, draw_by:x.draw_by, updated_at:x.updated_at, opp:opp };
  }
  function mark(id){ var cl = client(), my = me(); if(!cl || !my) return; try{ cl.from('notifications').update({ read:true }).eq('user_id', my).eq('category', 'chess').eq('ref_id', id).eq('read', false).then(function(){}, function(){}); }catch(e){} }

  function layout(){
    var t = T(), view = VIEW || lsGet('cu-chs-view', touch() && small() ? 'top' : '3d');
    VIEW = view;
    var segs = '<div class="lb-seg cu-chs-seg" role="tablist" aria-label="' + esc(t.viewL) + '">' + [['3d', t.view3d], ['top', t.viewTop]].map(function(v){ return '<button type="button" role="tab" data-chs="view" data-v="' + v[0] + '" aria-selected="' + (v[0] === view) + '"' + (v[0] === view ? ' class="on"' : '') + '>' + esc(v[1]) + '</button>'; }).join('') + '</div>';
    PAGE.innerHTML = '<div class="cu-chs cu-chs-game">' +
      bar('<span class="cu-chs-vs">' + esc(t.title) + ' <span class="cu-chs-sub">' + esc(selfGame(G) ? t.testN : t.gameN.replace('{n}', G.opp.name)) + '</span></span>',
        '<div class="cu-arc-hud">' + segs + '<button type="button" class="cu-arc-ib" data-chs="mute" aria-label="' + esc(muted ? t.unmute : t.mute) + '" title="' + esc(muted ? t.unmute : t.mute) + '">' + muteIc() + '</button>' +
          '<button type="button" class="cu-arc-ib" data-chs="more" aria-label="' + esc(t.more) + '" title="' + esc(t.more) + '"><svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg></button></div>') +
      '<div class="cu-chs-main"><div class="cu-chs-stage" id="cuChsStage"><div class="cu-chs-boot"><i></i><span>' + esc(t.loading) + '</span></div><div class="cu-chs-banner" id="cuChsBan" hidden></div><div class="cu-chs-scr" id="cuChsScr" hidden></div></div>' +
        '<aside class="cu-chs-side">' +
          '<div class="cu-chs-pl is-opp" id="cuChsOpp"></div>' +
          '<div class="cu-chs-offer" id="cuChsOffer" hidden></div>' +
          '<div class="cu-chs-mv"><div class="cu-chs-mvh"><h3>' + esc(t.moveList) + '</h3><span class="cu-chs-rev" id="cuChsRev"></span></div><ol class="cu-chs-ml" id="cuChsMl"></ol>' +
            '<div class="cu-chs-nav"><button type="button" class="cu-arc-ib" data-chs="nav" data-k="first" aria-label="«">«</button><button type="button" class="cu-arc-ib" data-chs="nav" data-k="prev" aria-label="‹">‹</button><button type="button" class="cu-arc-ib" data-chs="nav" data-k="next" aria-label="›">›</button><button type="button" class="cu-arc-ib" data-chs="nav" data-k="last" aria-label="»">»</button></div></div>' +
          '<div class="cu-chs-pl is-me" id="cuChsMe"></div>' +
          '<p class="cu-chs-hint">' + hintHtml(view) + '</p>' +
        '</aside></div></div>';
    bind(); panel();
  }
  function hintHtml(v){ var t = T(); return touch() ? esc(v === 'top' ? t.hintTouchTop : t.hintTouch) : esc(v === 'top' ? t.hintTop : t.hint) + '<br><span>' + esc(t.keys) + '</span>'; }
  function muteIc(){ return muted ? '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M17 9l4 6M21 9l-4 6"/></svg>' : '<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>'; }
  // valeur du matériel pris (avantage affiché « +3 »)
  var VAL = { p:1, n:3, b:3, r:5, q:9, k:0 };
  function caps(pos, upto){
    var c = { w:[], b:[] }; pos.hist.slice(0, upto == null ? pos.hist.length : upto).forEach(function(m){ if(m.cap) c[m.color].push(m.cap); }); return c;
  }
  function panel(){
    if(!G || !G.pos || !PAGE) return; var t = T(), my = myColor(G), op = my === 'w' ? 'b' : 'w', vp = G.view == null ? G.pos.hist.length : G.view;
    var cp = caps(G.pos, vp), mv = function(c){ return cp[c].reduce(function(a, p){ return a + VAL[p.toLowerCase()]; }, 0); }, adv = mv(my) - mv(op);
    var live = G.status === 'active', turn = live ? toMove(G) : null;
    function pl(who, col, name, av, isMe){
      var on = !isMe && G.online, act = turn === col;
      return '<div class="cu-chs-plh"><span class="av">' + (av ? '<img src="' + esc(av) + '" alt="" loading="lazy">' : esc((name || '?').charAt(0).toUpperCase())) + '</span>' +
        '<div class="cu-chs-pln"><b title="' + esc(name) + '">' + esc(name) + (isMe ? ' <em>' + esc(t.you) + '</em>' : '') + '</b>' +
          '<small><span class="cu-chs-col is-' + col + '"></span>' + esc(col === 'w' ? t.white : t.black) + (isMe || selfGame(G) ? '' : ' · <span class="cu-chs-on' + (on ? ' is-on' : '') + '">' + esc(on ? t.online : t.offline) + '</span>') + '</small></div>' +
        (act ? '<span class="cu-chs-turn' + (isMe ? ' is-me' : '') + '"><i class="ds-live"></i>' + esc(isMe ? t.yourTurn : '…') + '</span>' : '') + '</div>' +
        '<div class="cu-chs-caps" aria-label="' + esc(t.capT) + '">' + cp[col].slice().sort(function(a, b){ return VAL[b.toLowerCase()] - VAL[a.toLowerCase()]; }).map(function(p){ return glyphSvg(p); }).join('') +
          ((isMe ? adv : -adv) > 0 ? '<b>' + esc(t.adv.replace('{n}', isMe ? adv : -adv)) + '</b>' : '') + '</div>';
    }
    var o = PAGE.querySelector('#cuChsOpp'), m = PAGE.querySelector('#cuChsMe');
    if(o){ o.innerHTML = pl('opp', op, G.opp.name, G.opp.avatar, false); o.classList.toggle('is-act', turn === op); }
    if(m){ var mn = ''; try{ mn = X().name ? X().name() : ''; }catch(e){} m.innerHTML = pl('me', my, mn || t.you, myAvatar(), true); m.classList.toggle('is-act', turn === my); }
    // liste des coups
    var ml = PAGE.querySelector('#cuChsMl'), h = G.pos.hist;
    if(ml){
      if(!h.length) ml.innerHTML = '<li class="cu-chs-none">' + esc(t.noMoves) + '</li>';
      else { var rows = ''; for(var i = 0; i < h.length; i += 2){
        rows += '<li><span class="n">' + (i / 2 + 1) + '.</span>' + [i, i + 1].map(function(k){ if(!h[k]) return '<span></span>'; return '<button type="button" data-chs="ply" data-k="' + (k + 1) + '" class="' + (k + 1 === vp ? 'on' : '') + '">' + glyphSvg(h[k].color === 'w' ? h[k].piece.toUpperCase() : h[k].piece.toLowerCase(), 'sm') + esc(h[k].san) + '</button>'; }).join('') + '</li>'; }
        ml.innerHTML = rows; var on = ml.querySelector('.on'); if(on) try{ on.scrollIntoView({ block:'nearest' }); }catch(e){} }
    }
    var rv = PAGE.querySelector('#cuChsRev'); if(rv) rv.innerHTML = G.view != null ? '<button type="button" class="mk-link" data-chs="nav" data-k="last">' + esc(t.toLive) + ' ›</button>' : '';
    // proposition de nulle
    var of = PAGE.querySelector('#cuChsOffer');
    if(of){ var show = live && G.draw_by; of.hidden = !show;
      if(show) of.innerHTML = G.draw_by === me() ? '<span>½ ' + esc(t.offered.replace('{n}', G.opp.name)) + '</span><button type="button" class="btn-secondary btn-sm" data-chs="draw" data-k="cancel">' + esc(t.cancelOffer) + '</button>'
        : '<span>½ ' + esc(t.theyOffer.replace('{n}', G.opp.name)) + '</span><div><button type="button" class="btn-secondary btn-sm" data-chs="draw" data-k="decline">' + esc(t.refuse) + '</button><button type="button" class="btn-primary btn-sm" data-chs="draw" data-k="accept">' + esc(t.accept) + '</button></div>'; }
  }
  function myAvatar(){ try{ var p = typeof profile !== 'undefined' ? profile : null; return (p && p.avatar_url) || null; }catch(e){ return null; } }

  /* ---------- échiquier 3D (chargé à la demande) ---------- */
  var THREE_P = null;
  function three(){
    if(w.THREE && w.THREE.WebGLRenderer) return Promise.resolve(w.THREE);
    if(!THREE_P) THREE_P = import('/vendor/three-r170.min.js').then(function(m){ return m; });
    return THREE_P;
  }
  async function boardUp(replayLast){
    var stage = PAGE && PAGE.querySelector('#cuChsStage'); if(!stage) return;
    var TH = null; try{ TH = await three(); }catch(e){ console.warn('[chess] three', e); }
    if(!G || !PAGE.contains(stage)) return;
    var bt = stage.querySelector('.cu-chs-boot');
    if(!TH){ if(bt) bt.querySelector('span').textContent = T().webgl; return; }
    try{
      if(d.fonts && d.fonts.load) await Promise.all([d.fonts.load('700 64px Oxanium'), d.fonts.load('600 40px Oxanium')]).catch(function(){});
      B3 = Board3D(TH, stage, { flip:!selfGame(G) && myColor(G) === 'b', view:VIEW, onPick:onPick, canMove:canMove, legalFrom:legalFrom, sfx:sfx });
    }catch(e){ console.error('[chess] 3D', e); if(bt) bt.querySelector('span').textContent = T().webgl; return; }
    if(bt) bt.remove();
    if(replayLast){
      var prev = RULES().replay(G.moves.slice(0, G.ply - 1)).pos; B3.set(prev, true);
      await wait(reduced ? 50 : 700);
      if(!B3) return; var m = G.pos.hist[G.ply - 1]; await B3.move(m, G.pos); sfx('ping', { v:.6 });
    } else B3.set(G.pos, false);
    fx();
  }
  function wait(ms){ return new Promise(function(r){ setTimeout(r, ms); }); }
  // surbrillances : dernier coup, échec
  function fx(){
    if(!B3 || !G) return; var pos = shownPos(), h = pos.hist, last = h[h.length - 1];
    B3.marks({ last:last ? [last.from, last.to] : null, check:pos.inCheck() ? pos.king(pos.turn) : -1 });
  }
  function shownPos(){ return G.view == null ? G.pos : RULES().replay(G.moves.slice(0, G.view)).pos; }
  function canMove(){ return !!(G && G.pos && G.status === 'active' && G.view == null && !G.pending && toMove(G) === myColor(G) && G.bad < 0); }
  function legalFrom(sq){ if(!canMove()) return []; var p = G.pos.b[sq]; if(!p || RULES().side(p) !== myColor(G)) return []; return G.pos.legal().filter(function(m){ return m.from === sq; }); }
  // coup choisi sur le plateau (clic ou glisser) : promotion éventuelle, puis envoi
  async function onPick(from, to){
    if(!canMove()) return false;
    var cands = G.pos.legal().filter(function(m){ return m.from === from && m.to === to; }); if(!cands.length){ sfx('nope'); return false; }
    var mv = cands[0];
    if(cands.length > 1){ var pr = await promoAsk(); if(!pr) return false; mv = cands.filter(function(m){ return m.promo === pr; })[0]; }
    play(mv); return true;
  }
  function promoAsk(){
    return new Promise(function(res){
      var scr = PAGE.querySelector('#cuChsScr'), t = T(), c = myColor(G); if(!scr){ res('q'); return; }
      scr.hidden = false; scr.innerHTML = '<div class="cu-arc-card-s cu-chs-promo" role="dialog" aria-label="' + esc(t.promo) + '"><h2>' + esc(t.promo) + '</h2><p>' + esc(t.promoS) + '</p><div class="cu-chs-pr">' +
        ['q', 'r', 'b', 'n'].map(function(k){ return '<button type="button" data-pr="' + k + '">' + glyphSvg(c === 'w' ? k.toUpperCase() : k) + '</button>'; }).join('') + '</div></div>';
      function done(v){ scr.hidden = true; scr.innerHTML = ''; d.removeEventListener('keydown', key, true); res(v); }
      function key(e){ if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); done(null); } }
      d.addEventListener('keydown', key, true);
      scr.onclick = function(e){ var b = e.target.closest('[data-pr]'); if(b){ sfx('tick'); done(b.getAttribute('data-pr')); } else if(e.target === scr) done(null); };
      setTimeout(function(){ var b = scr.querySelector('[data-pr]'); if(b) b.focus(); }, 30);
    });
  }
  async function play(mv){
    var t = T(), cl = client(), g0 = G, plyBefore = G.ply;
    G.pending = true;
    var m = G.pos.play(mv); G.moves.push(m.uci); G.ply++; G.draw_by = G.draw_by === me() ? G.draw_by : null;
    var st = G.pos.status();
    panel();
    var anim = B3 ? B3.move(m, G.pos) : Promise.resolve();
    var r = null; try{ r = await cl.rpc('chess_move', { p_id:G.id, p_ply:plyBefore, p_uci:m.uci, p_end:st ? st.reason : null, p_result:st ? st.result : null }); }catch(e){ r = { error:e }; }
    await anim; if(G !== g0) return;
    G.pending = false; fx();
    if(r && r.error){
      var stale = /stale|not_your_turn|closed/.test(r.error.message || '');
      toast(stale ? t.stale : t.err, !stale); await resync(true); return;
    }
    lsSet('cu-chs-seen-' + G.id, String(G.ply)); G.updated_at = new Date().toISOString();
    send('mv', { ply:G.ply, uci:m.uci });
    LIST = null;
    if(st){ G.status = 'done'; G.result = st.result; G.reason = st.reason; panel(); setTimeout(function(){ if(G === g0) result(true); }, 600); }
  }
  // coup de l'adversaire reçu en direct
  async function remote(ply, uci, fromSync){
    if(!G || !G.pos || G.pending) return;
    if(ply !== G.ply + 1){ if(!fromSync) resync(true); return; }
    var m = G.pos.find(uci); if(!m){ if(!fromSync) resync(true); return; }
    var g0 = G; G.pending = true;
    var view = G.view; if(view != null){ G.view = null; if(B3) B3.set(G.pos, false); }
    m = G.pos.play(m); G.moves.push(m.uci); G.ply++; G.draw_by = null; G.updated_at = new Date().toISOString();
    panel();
    if(B3) await B3.move(m, G.pos);
    if(G !== g0) return;
    G.pending = false; fx(); sfx('ping', { v:.5 });
    lsSet('cu-chs-seen-' + G.id, String(G.ply)); mark(G.id); LIST = null;
    var st = G.pos.status(); if(st){ G.status = 'done'; G.result = st.result; G.reason = st.reason; panel(); setTimeout(function(){ if(G === g0) result(true); }, 600); }
  }
  // relit la partie en base : un coup de plus → animé ; sinon la position est remise d'un coup
  async function resync(quiet){
    if(!G || !G.id) return; var g0 = G, g = await fetchGame(G.id); if(!g || G !== g0) return;
    var same = g.moves.join(' ') === G.moves.join(' ');
    var oneMore = !same && g.moves.length === G.moves.length + 1 && g.moves.slice(0, -1).join(' ') === G.moves.join(' ');
    var stChanged = g.status !== G.status || g.draw_by !== G.draw_by;
    if(oneMore && g.status === 'active' && !G.pending && G.pos.find(g.moves[g.moves.length - 1])){ G.draw_by = g.draw_by; await remote(g.ply, g.moves[g.moves.length - 1], true); return; }
    var wasActive = G.status === 'active';
    Object.assign(G, { moves:g.moves, ply:g.ply, status:g.status, result:g.result, reason:g.reason, draw_by:g.draw_by, updated_at:g.updated_at, opp:g.opp });
    if(!same){ var rp = RULES().replay(G.moves); G.pos = rp.pos; G.bad = rp.bad; G.view = null; if(B3) B3.set(G.pos, true); fx(); }
    panel();
    if(stChanged && g.draw_by && g.draw_by !== me() && g.status === 'active') sfx('offer');
    if(wasActive && G.status !== 'active') result(true);
    lsSet('cu-chs-seen-' + G.id, String(G.ply)); mark(G.id);
  }
  // fin de partie : bandeau + écran de résultat (Revanche / Mes parties)
  function result(fresh){
    if(!G || !PAGE) return; var t = T(), oc = outcome(G), scr = PAGE.querySelector('#cuChsScr'); if(!scr || !oc) return;
    if(fresh){
      if(G.reason === 'mate'){ sfx('mate'); if(B3) B3.topple(G.pos.king(G.pos.turn)); setTimeout(function(){ sfx(oc === 'win' ? 'win' : 'lose'); }, 1300); }
      else sfx(oc === 'win' ? 'win' : oc === 'draw' ? 'drawn' : 'lose');
    } else if(G.reason === 'mate' && B3) B3.topple(G.pos.king(G.pos.turn), true);
    var title = oc === 'declined' ? t.declined : selfGame(G) && oc !== 'draw' ? (G.result === '1-0' ? t.winW : t.winB) : t[oc], why = oc === 'declined' ? t.declinedBy.replace('{n}', G.opp.name) : (t.reason[G.reason] || '');
    setTimeout(function(){
      if(!G || !scr.isConnected) return;
      scr.hidden = false; scr.classList.add('is-end');
      scr.innerHTML = '<div class="cu-arc-card-s cu-chs-end"><span class="cu-arc-role">' + esc(t.title + ' · ' + t.sub) + '</span><h2 class="cu-arc-verdict is-' + (selfGame(G) ? 'draw' : oc === 'win' ? 'win' : oc === 'lose' ? 'lose' : 'draw') + '">' + esc(title) + '</h2>' +
        '<p>' + esc(why.charAt(0).toUpperCase() + why.slice(1)) + (G.ply ? ' · ' + esc(nMoves(G.ply)) : '') + '</p>' +
        '<div class="cu-arc-acts"><button type="button" class="btn-primary" data-chs="rematch">' + KNIGHT_IC + ' ' + esc(t.rematch) + '</button><button type="button" class="btn-secondary" data-chs="hub">' + esc(t.toHub) + '</button><button type="button" class="mk-link" data-chs="closeEnd">' + esc(t.moveList) + ' ›</button></div></div>';
    }, fresh ? (G.reason === 'mate' ? 2200 : 900) : 0);
  }

  /* ---------- temps réel : présence de l'adversaire + coups diffusés (aucune écriture en base) ---------- */
  var CH = null;
  function channel(){
    var cl = client(), my = me(); if(!cl || !my || !G) return;
    leaveCh();
    try{
      var id = G.id, ch = cl.channel('chess-' + id, { config:{ presence:{ key:my }, broadcast:{ self:false } } });
      ch.on('broadcast', { event:'mv' }, function(m){ var p = m && m.payload; if(G && G.id === id && p) remote(p.ply, p.uci); })
        .on('broadcast', { event:'st' }, function(){ if(G && G.id === id) resync(true); })
        .on('presence', { event:'sync' }, function(){ if(!G || G.id !== id) return; var s = ch.presenceState() || {}, was = G.online; G.online = !!(G.opp && s[G.opp.id]); if(was !== G.online) panel(); })
        .subscribe(function(st){ if(st === 'SUBSCRIBED') try{ ch.track({ u:my, at:Date.now() }); }catch(e){} });
      CH = ch;
    }catch(e){ console.warn('[chess] canal', e); }
  }
  function send(ev, p){ if(CH) try{ CH.send({ type:'broadcast', event:ev, payload:p || {} }); }catch(e){} }
  function leaveCh(){ var cl = client(), ch = CH; CH = null; if(ch) try{ ch.untrack && ch.untrack(); cl && cl.removeChannel(ch); }catch(e){} }

  /* ---------- actions ---------- */
  async function resign(){
    var t = T(), cl = client(); if(!G || G.status !== 'active') return;
    var guestNoMove = G.created_by !== me() && ((myColor(G) === 'w' && G.ply === 0) || (myColor(G) === 'b' && G.ply <= 1));
    var ok = w.cuConfirm ? await w.cuConfirm((guestNoMove ? t.declineQ : t.resignQ).replace('{n}', G.opp.name), { title:guestNoMove ? t.decline : t.resign, ok:guestNoMove ? t.decline : t.resign, danger:true }) : false;
    if(!ok || !G) return;
    var r = null; try{ r = await cl.rpc('chess_resign', { p_id:G.id }); }catch(e){ r = { error:e }; }
    if(r && r.error){ toast(t.err, true); return; }
    send('st'); LIST = null;
    if(guestNoMove){ hub(); return; }
    G.status = 'done'; G.reason = 'resign'; G.result = myColor(G) === 'w' ? '0-1' : '1-0'; panel(); result(true);
  }
  async function draw(act){
    var t = T(), cl = client(); if(!G || G.status !== 'active') return;
    if(act === 'offer'){ var ok = w.cuConfirm ? await w.cuConfirm(t.offerQ.replace('{n}', G.opp.name), { title:t.offer, ok:t.offer }) : false; if(!ok) return; }
    var r = null; try{ r = await cl.rpc('chess_draw', { p_id:G.id, p_act:act }); }catch(e){ r = { error:e }; }
    if(r && r.error){ toast(t.err, true); resync(true); return; }
    send('st'); LIST = null;
    var x = r.data || {}; G.draw_by = x.draw_by || null; G.status = x.status || G.status; G.result = x.result || G.result; G.reason = x.reason || G.reason;
    panel(); if(act === 'offer') sfx('offer');
    if(G.status !== 'active') result(true);
  }
  async function challenge(oppId, oppName, color){
    var t = T(), cl = client(); if(!cl || !me()) return false;
    var r = null; try{ r = await cl.rpc('chess_new', { p_opp:oppId, p_color:color || 'random' }); }catch(e){ r = { error:e }; }
    if(!r || r.error || !r.data){ toast(errMsg(r && r.error), true); return false; }
    LIST = null; toast(t.started.replace('{n}', oppName || '?'));
    try{ X().show(); }catch(e){}
    if(!PAGE) try{ PAGE = w.CUArcade.page(); }catch(e){}
    open(r.data.id);
    return true;
  }
  function moreMenu(anchor){
    var t = T(); if(!G || !w.CUKit || !w.CUKit.menu) return;
    var live = G.status === 'active', guestNoMove = G.created_by !== me() && ((myColor(G) === 'w' && G.ply === 0) || (myColor(G) === 'b' && G.ply <= 1));
    var items = [];
    if(live && G.ply >= 2 && !G.draw_by && !selfGame(G)) items.push({ k:'offer', label:t.offer, icon:'<svg viewBox="0 0 24 24"><path d="M5 12h14M12 5v14" transform="rotate(45 12 12)"/></svg>' });
    if(live) items.push({ k:'resign', label:guestNoMove ? t.decline : t.resign, danger:true, icon:'<svg viewBox="0 0 24 24"><path d="M6 21V4h11l-2 4 2 4H6"/></svg>' });
    items.push({ k:'hub', label:t.toHub, icon:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h10"/></svg>' });
    w.CUKit.menu(anchor, items, { align:'right', onPick:function(k){ if(k === 'offer') draw('offer'); else if(k === 'resign') resign(); else if(k === 'hub') hub(); } });
  }
  function nav(k){
    if(!G || !G.pos) return; var n = G.pos.hist.length, v = G.view == null ? n : G.view;
    v = k === 'first' ? 0 : k === 'prev' ? Math.max(0, v - 1) : k === 'next' ? Math.min(n, v + 1) : k === 'last' ? n : +k;
    if(isNaN(v)) return;
    var was = G.view == null ? n : G.view; G.view = v >= n ? null : v;
    if(B3){ var p = shownPos();
      if(v === was + 1 && p.hist.length){ var hm = p.hist[p.hist.length - 1]; B3.set(RULES().replay(G.moves.slice(0, v - 1)).pos, false); B3.move(hm, p, true).then(fx); }
      else { B3.set(p, false); fx(); } }
    sfx('tick'); panel();
  }
  function setView(v){
    if(!G || v === VIEW) return; VIEW = v; lsSet('cu-chs-view', v);
    PAGE.querySelectorAll('[data-chs="view"]').forEach(function(b){ var on = b.getAttribute('data-v') === v; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    var h = PAGE.querySelector('.cu-chs-hint'); if(h) h.innerHTML = hintHtml(v);
    if(B3) B3.view(v); sfx('view');
  }

  /* ---------- événements de la page ---------- */
  function bind(){
    if(!PAGE || PAGE.__chs) return; PAGE.__chs = 1;
    PAGE.addEventListener('click', function(e){
      var b = e.target.closest && e.target.closest('[data-chs]'); if(!b || !PAGE.contains(b)) return;
      var a = b.getAttribute('data-chs');
      if(a === 'back'){ e.stopPropagation(); hub(); return; }
      if(a === 'hub'){ hub(); return; }
      if(a === 'test'){ var my = me(); if(my) challenge(my, T().testN, 'white'); return; }
      if(a === 'new'){ if(w.CUArcade && w.CUArcade.invite) w.CUArcade.invite('chess'); return; }
      if(a === 'open'){ open(b.getAttribute('data-id')); return; }
      if(a === 'view'){ setView(b.getAttribute('data-v')); return; }
      if(a === 'mute'){ setMuted(!muted); b.innerHTML = muteIc(); b.setAttribute('aria-label', muted ? T().unmute : T().mute); b.title = muted ? T().unmute : T().mute; if(!muted) sfx('tick'); return; }
      if(a === 'more'){ moreMenu(b); return; }
      if(a === 'nav'){ nav(b.getAttribute('data-k')); return; }
      if(a === 'ply'){ nav(b.getAttribute('data-k')); return; }
      if(a === 'draw'){ draw(b.getAttribute('data-k')); return; }
      if(a === 'closeEnd'){ var s = PAGE.querySelector('#cuChsScr'); if(s){ s.hidden = true; s.innerHTML = ''; } return; }
      if(a === 'rematch' && G && G.opp){ var c = myColor(G) === 'w' ? 'black' : 'white'; challenge(G.opp.id, G.opp.name, c); return; }
    });
  }
  d.addEventListener('keydown', function(e){
    if(!G || !G.pos || !PAGE || !PAGE.isConnected || PAGE.hidden || !PAGE.offsetParent) return;
    var tg = e.target; if(tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    if(d.querySelector('.cu-dlg.in, .cu-sfm')) return;
    if(e.key === 'ArrowLeft'){ e.preventDefault(); nav('prev'); }
    else if(e.key === 'ArrowRight'){ e.preventDefault(); nav('next'); }
    else if(e.key === 'v' || e.key === 'V'){ setView(VIEW === 'top' ? '3d' : 'top'); }
    else if(e.key === 'Escape' && B3){ B3.cancel(); }
  });
  // retour sur l'onglet : une seule relecture si la partie est ouverte (rattrape un coup manqué pendant une coupure)
  var lastVis = 0;
  d.addEventListener('visibilitychange', function(){ if(d.hidden){ if(B3) B3.pause(true); return; } if(B3) B3.pause(false); if(G && G.id && !G.pending && Date.now() - lastVis > 4000){ lastVis = Date.now(); resync(true); } });

  function stop(){
    leaveCh(); ambient(false);
    if(B3){ try{ B3.destroy(); }catch(e){} B3 = null; }
    G = null;
  }
  // notification « chess » reçue (cu-notify.js) : la partie ouverte se met à jour, sinon on prévient
  function ping(id){
    LIST = null;
    if(G && G.id === id){ resync(true); return true; }
    if(PAGE && PAGE.querySelector('#cuChsLists')) list(true).then(function(l){ if(!G) paintHub(l); });
    return false;
  }

  /* =====================================================================
     ÉCHIQUIER 3D — Board3D(THREE, conteneur, options)
     Repère : une case = 1 ; a1 en (-3.5, 0, 3.5), h8 en (3.5, 0, -3.5) ; les blancs du côté +z.
     ===================================================================== */
  function Board3D(TH, host, o){
    var acc = cssColor('--accent', '#ff7a1a'), dang = cssColor('--danger', '#ff5a4f');
    var ACC = new TH.Color(rgbS(acc)), DANG = new TH.Color(rgbS(dang));
    var BS = 11, flip = !!o.flip, view = o.view === 'top' ? 'top' : '3d';
    var wrap = d.createElement('div'); wrap.className = 'cu-chs-cvw'; host.insertBefore(wrap, host.firstChild);
    var R = new TH.WebGLRenderer({ antialias:true, alpha:true, powerPreference:'high-performance' });
    var inOverlay = !!d.querySelector('html.arc, .cuo, #rail'), lite = inOverlay || touch();
    R.setPixelRatio(w.CU_CHS_PR || Math.min(w.devicePixelRatio || 1, inOverlay ? 1.25 : touch() ? 1.75 : 2));
    R.outputColorSpace = TH.SRGBColorSpace; R.toneMapping = TH.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = true; R.shadowMap.type = TH.PCFSoftShadowMap;
    R.domElement.className = 'cu-chs-cv'; R.domElement.tabIndex = 0; wrap.appendChild(R.domElement);
    var S = new TH.Scene(), cam = new TH.PerspectiveCamera(32, 1, .1, 200);
    var maxAniso = R.capabilities.getMaxAnisotropy ? R.capabilities.getMaxAnisotropy() : 4;

    /* --- environnement (reflets métalliques) : une petite salle lumineuse précalculée --- */
    (function(){
      var es = new TH.Scene(), pm = new TH.PMREMGenerator(R);
      var room = new TH.Mesh(new TH.BoxGeometry(30, 14, 30), new TH.MeshBasicMaterial({ color:0x15171b, side:TH.BackSide })); room.position.y = 5; es.add(room);
      function panel(x, y, z, sx, sy, col, ry, rx){ var m = new TH.Mesh(new TH.PlaneGeometry(sx, sy), new TH.MeshBasicMaterial({ color:col, side:TH.DoubleSide })); m.position.set(x, y, z); m.rotation.y = ry || 0; m.rotation.x = rx || 0; es.add(m); }
      panel(0, 11.9, 0, 10, 3, 0xfff1dc, 0, Math.PI / 2); panel(-14.9, 5, -4, 6, 4, 0xffe0bd, Math.PI / 2); panel(14.9, 4, 6, 6, 2, new TH.Color(rgbS(acc)).multiplyScalar(1.6), -Math.PI / 2);
      panel(0, 3, -14.9, 14, 1.2, new TH.Color(rgbS(acc)).multiplyScalar(.9)); panel(6, 6, 14.9, 4, 6, 0x8fa4c2, Math.PI);
      var env = pm.fromScene(es, .035).texture; S.environment = env; pm.dispose();
    })();

    /* --- lumières : clé chaude avec ombres, contre-jour à la couleur d'accent, ambiance froide --- */
    S.add(new TH.HemisphereLight(0x9fb0c8, 0x1b130c, .55));
    var key = new TH.DirectionalLight(0xffe4c4, 2.6); key.position.set(-5, 13, 7); key.castShadow = true;
    key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); var sc = key.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7; sc.bottom = -7; sc.near = 2; sc.far = 30; key.shadow.bias = -.0004; key.shadow.normalBias = .025; key.shadow.radius = 3;
    S.add(key);
    var rim = new TH.DirectionalLight(new TH.Color(rgbS(acc)), 1.3); rim.position.set(6, 4, -10); S.add(rim);
    var fill = new TH.DirectionalLight(0x9ab4ff, .35); fill.position.set(8, 6, 8); S.add(fill);
    if(flip) [key, rim, fill].forEach(function(l){ l.position.x *= -1; l.position.z *= -1; });   // les noirs voient la même lumière que les blancs
    var chkL = new TH.PointLight(DANG, 0, 3.5, 1.6); chkL.position.y = .8; S.add(chkL);

    /* --- plateau : dalle blindée biseautée, dessus peint (couleur, émission, rugosité, relief) --- */
    var TEX = paintBoard(TH, acc, flip, maxAniso);
    var BOARD = new TH.Group(); S.add(BOARD);
    (function(){
      var h = BS / 2, c = 1.05, sh = new TH.Shape();
      sh.moveTo(-h + c, -h); sh.lineTo(h - c, -h); sh.lineTo(h, -h + c); sh.lineTo(h, h - c); sh.lineTo(h - c, h); sh.lineTo(-h + c, h); sh.lineTo(-h, h - c); sh.lineTo(-h, -h + c); sh.closePath();
      var geo = new TH.ExtrudeGeometry(sh, { depth:.42, bevelEnabled:true, bevelThickness:.05, bevelSize:.05, bevelSegments:2, curveSegments:1 });
      geo.rotateX(-Math.PI / 2); geo.translate(0, -.47, 0);
      // UV du dessus : position dans le plateau (0..1)
      var pa = geo.attributes.position, uv = geo.attributes.uv;
      // dessus (groupe 0) : plaqué ; flancs (groupe 1) : u = pourtour, v = hauteur
      var g0 = geo.groups[0], inCap = function(i){ return i >= g0.start && i < g0.start + g0.count; };
      for(var i = 0; i < pa.count; i++){ if(inCap(i)) uv.setXY(i, (pa.getX(i) + h) / BS, (-pa.getZ(i) + h) / BS); else uv.setXY(i, (pa.getX(i) - pa.getZ(i) + 2 * h) * .25, (pa.getY(i) + .52) / .52); }
      var top = new TH.MeshStandardMaterial({ map:TEX.map, emissiveMap:TEX.emi, emissive:0xffffff, emissiveIntensity:1.25, roughnessMap:TEX.rough, roughness:1, metalness:.35, bumpMap:TEX.bump, bumpScale:1.6, envMapIntensity:.85 });
      var side = new TH.MeshStandardMaterial({ map:TEX.side, emissiveMap:TEX.sideE, emissive:0xffffff, emissiveIntensity:1.4, color:0xffffff, roughness:.5, metalness:.75, envMapIntensity:.9 });
      var m = new TH.Mesh(geo, [top, side]); m.receiveShadow = true; m.castShadow = true; BOARD.add(m);
      // socle en retrait sous la dalle + ombre portée au sol
      var base = new TH.Mesh(new TH.BoxGeometry(BS - 1.4, .5, BS - 1.4), new TH.MeshStandardMaterial({ color:0x0c0d0f, roughness:.6, metalness:.6 })); base.position.y = -.75; BOARD.add(base);
      var gl = new TH.Mesh(new TH.PlaneGeometry(BS * 2.4, BS * 2.4), new TH.ShadowMaterial({ opacity:.45 })); gl.rotation.x = -Math.PI / 2; gl.position.y = -1.0; gl.receiveShadow = true; S.add(gl);
      // halo sous le plateau, à la couleur d'accent
      var halo = new TH.Sprite(new TH.SpriteMaterial({ map:radial(TH, acc, .5), color:0xffffff, transparent:true, opacity:.5, depthWrite:false, blending:TH.AdditiveBlending }));
      halo.scale.set(BS * 2.2, BS * 2.2, 1); halo.position.set(0, -1.02, 0); halo.material.rotation = 0; S.add(halo);
      var hp = new TH.Mesh(new TH.PlaneGeometry(BS * 2, BS * 2), new TH.MeshBasicMaterial({ map:radial(TH, acc, .35), transparent:true, depthWrite:false, blending:TH.AdditiveBlending })); hp.rotation.x = -Math.PI / 2; hp.position.y = -.99; S.add(hp); halo.visible = false;
      // rampes lumineuses : 4 barres d'accent aux coins du cadre (lueur additive)
      var gs = radial(TH, acc, 1);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function(q){ var sp = new TH.Sprite(new TH.SpriteMaterial({ map:gs, transparent:true, opacity:.55, depthWrite:false, blending:TH.AdditiveBlending })); sp.scale.set(1.5, 1.5, 1); sp.material.opacity = .4; sp.position.set(q[0] * (h - 1.05), .05, q[1] * (h - 1.05)); BOARD.add(sp); });
    })();

    /* --- pièces : profils tournés (LatheGeometry) + détails ; deux matières (alliage sable Drake / acier canon) --- */
    var MAT = {
      w:new TH.MeshPhysicalMaterial({ color:0xd8c39a, metalness:.55, roughness:.34, clearcoat:.5, clearcoatRoughness:.35, envMapIntensity:1.1 }),
      b:new TH.MeshPhysicalMaterial({ color:0x3b4049, metalness:.85, roughness:.3, clearcoat:.7, clearcoatRoughness:.2, envMapIntensity:1.5 }),
      ring:new TH.MeshStandardMaterial({ color:0x111111, emissive:ACC, emissiveIntensity:2.2, roughness:.4, metalness:.2 }),
      ringW:new TH.MeshStandardMaterial({ color:0x111111, emissive:ACC, emissiveIntensity:1.1, roughness:.4, metalness:.2 }),
      trim:new TH.MeshStandardMaterial({ color:0x0e0f11, metalness:.8, roughness:.35 })
    };
    var GEO = pieceGeos(TH);
    var TOK = tokenTex(TH, acc, maxAniso);
    var tokGeo = new TH.CylinderGeometry(.41, .43, .07, 48), tokSide = new TH.MeshStandardMaterial({ color:0x0d0e10, metalness:.8, roughness:.35, emissive:ACC, emissiveIntensity:.12 });
    var PIECES = [];   // { mesh, tok, p, sq }
    function makePiece(p, sq){
      var k = p.toLowerCase(), wt = p !== k, grp = new TH.Group(), body = new TH.Group();
      GEO[k].forEach(function(part){ var m = new TH.Mesh(part.g, part.m === 'ring' ? (wt ? MAT.ringW : MAT.ring) : part.m === 'trim' ? MAT.trim : MAT[wt ? 'w' : 'b']); m.castShadow = true; m.receiveShadow = true; if(part.rot) m.rotation.y = part.rot; body.add(m); });
      if(k === 'n'){ var toR = (sq & 7) < 4, fw = wt ? -1 : 1; body.rotation.y = (toR ? Math.PI : 0) + (toR ? -1 : 1) * fw * .45; }
      grp.add(body);
      var tok = new TH.Mesh(tokGeo, [tokSide, new TH.MeshStandardMaterial({ map:TOK[p], roughness:.45, metalness:.3, transparent:true, emissive:0xffffff, emissiveMap:TOK['e' + p], emissiveIntensity:.9 }), tokSide]);
      tok.position.y = .035; tok.castShadow = true; tok.rotation.y = Math.PI / 2 + (flip ? Math.PI : 0); grp.add(tok);   // haut du symbole vers l'adversaire
      grp.userData = { body:body, tok:tok };
      var pc = { g:grp, p:p, sq:sq, body:body, tok:tok, lift:0 };
      place(pc, sq); S.add(grp); PIECES.push(pc);
      body.traverse(function(m){ m.userData.pc = pc; }); tok.userData.pc = pc;
      return pc;
    }
    function sqPos(sq){ return { x:(sq & 7) - 3.5, z:3.5 - (sq >> 3) }; }
    function place(pc, sq){ var p = sqPos(sq); pc.g.position.set(p.x, 0, p.z); pc.sq = sq; }
    function at(sq){ for(var i = 0; i < PIECES.length; i++) if(PIECES[i].sq === sq && !PIECES[i].dead) return PIECES[i]; return null; }
    function clear(){ PIECES.forEach(function(pc){ S.remove(pc.g); }); PIECES = []; TRAY = { w:[], b:[] }; }
    // pièces prises : rangées sur les rails latéraux du cadre (à droite de chaque joueur)
    var TRAY = { w:[], b:[] };
    function trayPos(byColor, i){
      var sideX = byColor === 'w' ? 4.86 : -4.86, z = byColor === 'w' ? 3.3 - i * .46 : -3.3 + i * .46;
      return { x:sideX, z:z };
    }
    function toTray(pc, byColor, instant){
      var i = TRAY[byColor].length; TRAY[byColor].push(pc); pc.dead = true; pc.sq = -1;
      var tp = trayPos(byColor, i), sc = .46;
      if(instant){ pc.g.position.set(tp.x, -.02, tp.z); pc.g.scale.setScalar(sc); pc.g.rotation.set(0, 0, 0); return; }
      var y0 = pc.g.position.clone();
      tween(.55, function(k){ var e = ease(k); pc.g.position.set(y0.x + (tp.x - y0.x) * e, -.02 + Math.sin(k * Math.PI) * 1.2, y0.z + (tp.z - y0.z) * e); pc.g.scale.setScalar(1 + (sc - 1) * e); pc.g.rotation.y = k * Math.PI * 2; },
        function(){ pc.g.rotation.y = 0; dust(tp.x, -.02, tp.z, .5); });
    }

    /* --- repères : dernier coup, sélection, coups possibles, survol, échec --- */
    function sqPlane(col, op){ var m = new TH.Mesh(new TH.PlaneGeometry(.98, .98), new TH.MeshBasicMaterial({ color:col, transparent:true, opacity:op, depthWrite:false, blending:TH.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.y = .006; m.visible = false; S.add(m); return m; }
    var MK = { last:[sqPlane(ACC, .26), sqPlane(ACC, .4)], sel:sqPlane(ACC, .32), hov:sqPlane(ACC, .14), chk:sqPlane(DANG, .5) };
    var selFrame = (function(){ var m = new TH.Mesh(new TH.RingGeometry(.47, .5, 4, 1), new TH.MeshBasicMaterial({ color:ACC, transparent:true, opacity:.9, depthWrite:false, blending:TH.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 4; m.scale.set(1.414, 1.414, 1); m.position.y = .008; m.visible = false; S.add(m); return m; })();
    var dotGeo = new TH.CircleGeometry(.17, 32), capGeo = new TH.RingGeometry(.36, .47, 48), dotMat = new TH.MeshBasicMaterial({ color:new TH.Color(rgbS(acc)).multiplyScalar(1.6), transparent:true, opacity:.9, depthWrite:false, blending:TH.AdditiveBlending });
    var TARGETS = [];
    function showTargets(list){ TARGETS.forEach(function(m){ S.remove(m); }); TARGETS = [];
      (list || []).forEach(function(m, i){ var cap = m.cap, mesh = new TH.Mesh(cap ? capGeo : dotGeo, dotMat); var p = sqPos(m.to); mesh.position.set(p.x, .012, p.z); mesh.rotation.x = -Math.PI / 2; mesh.userData = { born:now, i:i }; S.add(mesh); TARGETS.push(mesh); }); }
    var glowTex = radial(TH, acc, 1), redTex = radial(TH, dang, 1);
    var chkGlow = new TH.Sprite(new TH.SpriteMaterial({ map:redTex, transparent:true, opacity:0, depthWrite:false, blending:TH.AdditiveBlending })); chkGlow.scale.set(2.4, 2.4, 1); S.add(chkGlow);
    var MARK = { last:null, check:-1, prevChk:-1 };
    function marks(m){
      m.prevChk = MARK.prevChk; MARK = m;
      MK.last.forEach(function(pl, i){ var s = m.last && m.last[i]; pl.visible = s != null && s >= 0; if(pl.visible){ var p = sqPos(s); pl.position.x = p.x; pl.position.z = p.z; } });
      var c = m.check; MK.chk.visible = c >= 0; if(c >= 0){ var p = sqPos(c); MK.chk.position.x = p.x; MK.chk.position.z = p.z; chkGlow.position.set(p.x, .5, p.z); chkL.position.set(p.x, .9, p.z); }
      if(c >= 0 && c !== MARK.prevChk && !m.silent) o.sfx('check'); MARK.prevChk = c; wake();
    }

    /* --- particules : poussière d'atterrissage, étincelles de capture, éclairs --- */
    var FX = [], sparkTex = radial(TH, [255, 220, 170], 1), ringTex = ringT(TH, acc);
    function sprite(tex, add){ var s = new TH.Sprite(new TH.SpriteMaterial({ map:tex, transparent:true, depthWrite:false, blending:add === false ? TH.NormalBlending : TH.AdditiveBlending })); S.add(s); return s; }
    function dust(x, y, z, k){
      if(reduced) return; k = k || 1;
      var rg = new TH.Mesh(new TH.PlaneGeometry(1, 1), new TH.MeshBasicMaterial({ map:ringTex, transparent:true, depthWrite:false, blending:TH.AdditiveBlending, opacity:.8 })); rg.rotation.x = -Math.PI / 2; rg.position.set(x, y + .01, z); S.add(rg);
      FX.push({ o:rg, t:0, d:.55, up:function(f){ var s = .4 + f * 1.4 * k; rg.scale.set(s, s, 1); rg.material.opacity = .8 * (1 - f); } });
      for(var i = 0; i < 10 * k; i++){ var a = Math.random() * 6.283, v = .6 + Math.random() * .8, s = sprite(glowTex); s.scale.setScalar(.12);
        (function(s, a, v){ FX.push({ o:s, t:0, d:.5 + Math.random() * .3, vx:Math.cos(a) * v, vz:Math.sin(a) * v, y:y + .03, up:function(f, dt, me2){ s.position.set(x + me2.vx * f * .7, me2.y + Math.sin(f * 3) * .06, z + me2.vz * f * .7); s.material.opacity = (1 - f) * .7; } }); })(s, a, v); }
    }
    function burst(x, y, z){
      if(reduced) return;
      var fl = sprite(glowTex); fl.position.set(x, y + .4, z); FX.push({ o:fl, t:0, d:.4, up:function(f){ fl.scale.setScalar(.5 + f * 3); fl.material.opacity = 1 - f; } });
      var hot = sprite(sparkTex); hot.position.set(x, y + .4, z); FX.push({ o:hot, t:0, d:.25, up:function(f){ hot.scale.setScalar(1.6 - f); hot.material.opacity = 1 - f; } });
      for(var i = 0; i < 34; i++){ var a = Math.random() * 6.283, el = Math.random() * 1.2 + .2, v = 1.5 + Math.random() * 3.2, s = sprite(i % 3 ? sparkTex : glowTex); s.scale.setScalar(.06 + Math.random() * .08);
        (function(s, vx, vy, vz){ var px = x, py = y + .4, pz = z, vy2 = vy; FX.push({ o:s, t:0, d:.6 + Math.random() * .6, up:function(f, dt){ vy2 -= 9 * dt; px += vx * dt; py = Math.max(.02, py + vy2 * dt); pz += vz * dt; if(py <= .02) vy2 = Math.abs(vy2) * .3; s.position.set(px, py, pz); s.material.opacity = 1 - f; } }); })(s, Math.cos(a) * Math.cos(el) * v, Math.sin(el) * v * 1.2, Math.sin(a) * Math.cos(el) * v); }
      dust(x, .0, z, 1.3);
    }
    function beam(x, z){
      if(reduced) return;
      var g = new TH.CylinderGeometry(.42, .42, 3.2, 32, 1, true), m = new TH.Mesh(g, new TH.MeshBasicMaterial({ map:beamT(TH, acc), transparent:true, depthWrite:false, blending:TH.AdditiveBlending, side:TH.DoubleSide, opacity:0 }));
      m.position.set(x, 1.6, z); S.add(m);
      FX.push({ o:m, t:0, d:1.1, up:function(f){ m.material.opacity = Math.sin(f * Math.PI) * .9; m.scale.set(1 - f * .4, 1, 1 - f * .4); m.rotation.y += .05; } });
    }
    // poussière en suspension au-dessus du plateau (ambiance)
    var motes = (function(){
      var n = reduced ? 0 : 90, g = new TH.BufferGeometry(), a = new Float32Array(n * 3), sp = [];
      for(var i = 0; i < n; i++){ a[i * 3] = (Math.random() - .5) * 12; a[i * 3 + 1] = Math.random() * 4 + .2; a[i * 3 + 2] = (Math.random() - .5) * 12; sp.push(Math.random() * .1 + .03); }
      g.setAttribute('position', new TH.BufferAttribute(a, 3));
      var pts = new TH.Points(g, new TH.PointsMaterial({ size:.07, map:sparkTex, transparent:true, opacity:.35, depthWrite:false, blending:TH.AdditiveBlending, color:new TH.Color(rgbS(acc)).lerp(new TH.Color(0xffffff), .5) }));
      S.add(pts); return { pts:pts, a:a, sp:sp, n:n };
    })();

    /* --- caméra : deux vues + rotation au clic droit, zoom molette ; transition animée --- */
    var CAM = { az:flip ? Math.PI : 0, pol:view === 'top' ? .0001 : .86, zoom:1, t:view === 'top' ? 1 : 0 };   // t : 0 = 3D, 1 = dessus
    var camT = { az:CAM.az, pol:CAM.pol, zoom:1, t:CAM.t };
    var W0 = 1, H0 = 1;
    function fitDist(pol, az){
      // distance minimale pour que tout le plateau (+ hauteur des pièces) tienne dans le cadre
      var pts = [], h = BS / 2; [[-h, -h], [h, -h], [h, h], [-h, h]].forEach(function(c){ pts.push(new TH.Vector3(c[0], 0, c[1])); pts.push(new TH.Vector3(c[0] * .73, 1.25, c[1] * .73)); });
      var lo = 4, hi = 80, tmp = new TH.PerspectiveCamera(cam.fov, cam.aspect, .1, 200);
      for(var it = 0; it < 22; it++){ var mid = (lo + hi) / 2; setCam(tmp, pol, az, mid); var ok = pts.every(function(p){ var v = p.clone().project(tmp); return Math.abs(v.x) < .975 && Math.abs(v.y) < .955; }); if(ok) hi = mid; else lo = mid; }
      return hi;
    }
    // haut de l'image = tangente « nord » de la sphère : continue de la vue 3D à la vue de dessus
    function setCam(c, pol, az, dist){ c.position.set(Math.sin(pol) * Math.sin(az) * dist, Math.cos(pol) * dist, Math.sin(pol) * Math.cos(az) * dist);
      c.up.set(-Math.cos(pol) * Math.sin(az), Math.sin(pol), -Math.cos(pol) * Math.cos(az)); c.lookAt(0, -.15 * Math.min(1, pol / .86), 0); c.updateMatrixWorld(); }
    var DIST = { top:20, d3:20 };
    function resize(){
      var r = host.getBoundingClientRect(); W0 = Math.max(200, r.width); H0 = Math.max(200, r.height);
      R.setSize(W0, H0, false); R.domElement.style.width = W0 + 'px'; R.domElement.style.height = H0 + 'px';
      cam.aspect = W0 / H0; cam.updateProjectionMatrix();
      DIST.top = fitDist(.0001, CAM.az); DIST.d3 = fitDist(.86, CAM.az); wake();
    }
    function applyCam(){
      var tt = CAM.t, pol = CAM.pol, dist = (DIST.d3 + (DIST.top - DIST.d3) * tt) / CAM.zoom;
      setCam(cam, pol, CAM.az, dist);
      // pièces : en vue de dessus elles s'aplatissent en jetons
      var k = Math.max(0, Math.min(1, (tt - .25) / .6));
      PIECES.forEach(function(pc){ var dead = pc.dead; pc.body.scale.set(1, Math.max(.02, 1 - k * .98), 1); pc.body.visible = k < .99; pc.tok.visible = k > .01; pc.tok.material[1].opacity = k; pc.tok.scale.set(1, k, 1); if(dead) pc.tok.visible = pc.tok.visible; });
    }
    function setView(v){ view = v; camT.t = v === 'top' ? 1 : 0; camT.pol = v === 'top' ? .0001 : .86; camT.zoom = 1; if(v === 'top') camT.az = flip ? Math.PI : 0; wake(); }

    /* --- animations --- */
    var TW = [], now = 0;
    function ease(k){ return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }
    function tween(dur, fn, done){ return new Promise(function(res){ if(reduced) dur = Math.min(dur, .12); TW.push({ t:0, d:dur, fn:fn, done:function(){ if(done) done(); res(); } }); wake(); }); }
    function arc(pc, to, hop, dur){
      var a = pc.g.position.clone(), b = sqPos(to), dist = Math.hypot(b.x - a.x, b.z - a.z);
      var drop = dist < .05;   // pièce déjà lâchée au-dessus de sa case (glisser-déposer) : elle se pose
      dur = dur || (drop ? .2 : Math.min(.95, .38 + dist * .07)); var H = drop ? 0 : hop != null ? hop : .35 + dist * .06;
      return tween(dur, function(k){ var e = ease(k); pc.g.position.set(a.x + (b.x - a.x) * e, a.y * (1 - e) + Math.sin(Math.PI * Math.min(1, k * 1.05)) * H, a.z + (b.z - a.z) * e);
        var tilt = Math.sin(Math.PI * k) * .12; pc.g.rotation.x = (b.z - a.z) / (dist || 1) * tilt * -1; pc.g.rotation.z = (b.x - a.x) / (dist || 1) * tilt; },
        function(){ pc.g.position.set(b.x, 0, b.z); pc.g.rotation.x = 0; pc.g.rotation.z = 0; pc.sq = to; });
    }
    function squash(pc){ return tween(.22, function(k){ pc.g.scale.y = 1 - Math.sin(k * Math.PI) * .08; }, function(){ pc.g.scale.y = 1; }); }
    var shake = 0;
    // joue un coup déjà validé par les règles (m : from, to, flag, promo, cap) — pos : position APRÈS le coup
    async function move(m, pos, quiet){
      var pc = at(m.from); if(!pc){ set(pos, false); return; }
      SEL = null; MK.sel.visible = false; selFrame.visible = false; showTargets(null);
      for(var ti = TW.length - 1; ti >= 0; ti--) if(TW[ti].pc === pc){ TW.splice(ti, 1); }
      var victim = m.flag === 'ep' ? at(m.to + (m.color === 'w' ? -8 : 8)) : at(m.to);
      var pan = ((m.to & 7) - 3.5) / 5 * (flip ? -1 : 1);
      if(!quiet) o.sfx('select', { pan:pan, v:.6 });
      var knight = m.piece.toLowerCase() === 'n';
      setTimeout(function(){ if(!quiet) o.sfx('slide', { pan:pan, v:.8 }); }, 60);
      await arc(pc, m.to, knight ? 1.1 : null);
      if(victim){ var vp = victim.g.position; burst(vp.x, 0, vp.z); if(!quiet) o.sfx('capture', { pan:pan }); shake = .16; toTray(victim, m.color, reduced); }
      else if(!quiet) o.sfx('land', { pan:pan });
      var lp = sqPos(m.to); dust(lp.x, 0, lp.z, victim ? .6 : 1);
      squash(pc);
      if(m.flag === 'k' || m.flag === 'q'){
        var rf = m.flag === 'k' ? m.to + 1 : m.to - 2, rt = m.flag === 'k' ? m.to - 1 : m.to + 1, rook = at(rf);
        if(rook){ await arc(rook, rt, .9, .55); var rp = sqPos(rt); dust(rp.x, 0, rp.z, .8); if(!quiet) o.sfx('castle', { pan:pan, v:.8 }); squash(rook); }
      }
      if(m.promo){
        beam(lp.x, lp.z); if(!quiet) o.sfx('promo');
        await tween(.35, function(k){ pc.g.scale.setScalar(1 - k * .9); });
        S.remove(pc.g); PIECES.splice(PIECES.indexOf(pc), 1);
        var np = makePiece(m.color === 'w' ? m.promo.toUpperCase() : m.promo, m.to); np.g.scale.setScalar(.1); applyCam();
        await tween(.45, function(k){ var e = 1 - Math.pow(1 - k, 3); np.g.scale.setScalar(.1 + e * .9 + Math.sin(k * Math.PI) * .12); });
      }
      // contrôle : si l'état diffère (coup spécial manqué), on replace tout
      if(pos) verify(pos);
    }
    function verify(pos){ var ok = true; for(var s = 0; s < 64; s++){ var p = pos.b[s], pc = at(s); if((p || null) !== (pc ? pc.p : null)){ ok = false; break; } } if(!ok) set(pos, false); }
    function set(pos, keepTray){
      clear();
      for(var s = 0; s < 64; s++) if(pos.b[s]) makePiece(pos.b[s], s);
      // les prises de la partie, rangées sur les rails
      pos.hist.forEach(function(m){ if(m.cap){ var pc = makePiece(m.cap, 0); toTray(pc, m.color, true); } });
      applyCam(); deselect(); wake();
    }
    function topple(ksq, instant){
      var pc = at(ksq); if(!pc) return;
      var dir = Math.random() < .5 ? 1 : -1;
      // seul le corps 3D bascule (le jeton de la vue de dessus reste à plat)
      if(instant){ pc.body.rotation.z = dir * 1.35; pc.body.position.y = .22; return; }
      setTimeout(function(){ tween(1.1, function(k){ var e = k < .8 ? Math.pow(k / .8, 2.2) : 1 - Math.sin((k - .8) / .2 * Math.PI) * .04; pc.body.rotation.z = dir * 1.35 * e; pc.body.position.y = .22 * e; }, function(){ var p = pc.g.position; dust(p.x + dir * .5, 0, p.z, 1.4); shake = .22; }); }, 300);
    }

    /* --- interaction : clic / glisser, survol --- */
    var ray = new TH.Raycaster(), ndc = new TH.Vector2(), plane = new TH.Plane(new TH.Vector3(0, 1, 0), 0), SEL = null, DRAG = null, HOV = -1, ORB = null;
    function pick(e){
      var r = R.domElement.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); ray.setFromCamera(ndc, cam);
      // case sous le curseur (plan du plateau) et pièce touchée (en 3D une pièce haute peut cacher la case derrière elle)
      var pt = new TH.Vector3(), flat = -1;
      if(ray.ray.intersectPlane(plane, pt)){ var f = Math.floor(pt.x + 4), rr = Math.floor(4 - pt.z); flat = f >= 0 && f < 8 && rr >= 0 && rr < 8 ? rr * 8 + f : -1; } else pt = null;
      if(view !== 'top' && CAM.t < .5){
        var hits = ray.intersectObjects(PIECES.filter(function(p){ return !p.dead && p !== (DRAG && DRAG.pc); }).map(function(p){ return p.g; }), true);
        if(hits.length){ var pc = hits[0].object.userData.pc; if(pc) return { sq:pc.sq, flat:flat, pt:pt }; }
      }
      return { sq:flat, flat:flat, pt:pt };
    }
    function select(sq){
      SEL = sq; var pc = at(sq); var l = o.legalFrom(sq);
      var p = sqPos(sq); MK.sel.position.set(p.x, .007, p.z); MK.sel.visible = true; selFrame.position.set(p.x, .009, p.z); selFrame.visible = true;
      showTargets(l); if(pc){ lift(pc, .32); }
      o.sfx('select', { v:.5, pan:p.x / 5 });
    }
    function deselect(){ if(SEL != null){ var pc = at(SEL); if(pc && !DRAG) lift(pc, 0); } SEL = null; MK.sel.visible = false; selFrame.visible = false; showTargets(null); }
    function lift(pc, y){ var y0 = pc.g.position.y; if(Math.abs(y0 - y) < .001) return; pc.lift = y; tween(.18, function(k){ pc.g.position.y = y0 + (y - y0) * ease(k); }); TW[TW.length - 1].pc = pc; }
    async function tryMove(from, to){ var ok = await o.onPick(from, to); if(!ok){ var pc = at(from); if(pc){ place(pc, from); pc.g.position.y = 0; } deselect(); } return ok; }
    var cv = R.domElement;
    cv.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    // tactile : deux doigts = tourner autour du plateau (3D) et zoomer (les deux vues) ; un doigt = jouer comme à la souris
    var TP = {}, GEST = null, MUTE_T = false;
    function tpN(){ return Object.keys(TP).length; }
    function tpGeo(){ var k = Object.keys(TP), a = TP[k[0]], b = TP[k[1]]; return { x:(a.x + b.x) / 2, y:(a.y + b.y) / 2, d:Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)) }; }
    cv.addEventListener('pointerdown', function(e){
      if(e.pointerType !== 'touch') return;
      TP[e.pointerId] = { x:e.clientX, y:e.clientY };
      if(tpN() === 2){
        if(DRAG){ var dg = DRAG; DRAG = null; var p0 = sqPos(dg.from); dg.pc.g.position.set(p0.x, .32, p0.z); }
        var g0 = tpGeo(); GEST = { x:g0.x, y:g0.y, d:g0.d, az:camT.az, pol:camT.pol, zoom:camT.zoom }; MUTE_T = true; MK.hov.visible = false;
        e.stopImmediatePropagation(); return;
      }
      if(tpN() > 2 || MUTE_T) e.stopImmediatePropagation();
    });
    cv.addEventListener('pointermove', function(e){
      if(e.pointerType !== 'touch' || !TP[e.pointerId]) return;
      TP[e.pointerId] = { x:e.clientX, y:e.clientY };
      if(!GEST){ if(MUTE_T) e.stopImmediatePropagation(); return; }
      e.stopImmediatePropagation();
      if(tpN() < 2) return;
      var g = tpGeo();
      camT.zoom = Math.max(.85, Math.min(1.8, GEST.zoom * g.d / GEST.d));
      if(view !== 'top'){ var base = flip ? Math.PI : 0; camT.az = Math.max(base - .9, Math.min(base + .9, GEST.az - (g.x - GEST.x) * .008)); camT.pol = Math.max(.35, Math.min(1.2, GEST.pol - (g.y - GEST.y) * .005)); }
      wake();
    });
    function tpUp(e){ if(e.pointerType !== 'touch') return; delete TP[e.pointerId]; if(GEST || MUTE_T){ e.stopImmediatePropagation(); if(tpN() < 2) GEST = null; if(!tpN()) MUTE_T = false; } }
    cv.addEventListener('pointerup', tpUp); cv.addEventListener('pointercancel', tpUp);
    cv.addEventListener('pointerdown', function(e){
      if(au()) try{ AU.c.resume(); }catch(er){}
      cv.focus({ preventScroll:true });
      if(e.button === 2 || (e.button === 0 && e.altKey)){ if(view !== 'top'){ ORB = { x:e.clientX, y:e.clientY, az:camT.az, pol:camT.pol }; cv.setPointerCapture(e.pointerId); } return; }
      if(e.button !== 0) return;
      var h = pick(e); if(h.sq < 0 && h.flat < 0){ deselect(); return; }
      if(SEL != null){ var tg = o.legalFrom(SEL), dest = tg.some(function(m){ return m.to === h.sq; }) ? h.sq : tg.some(function(m){ return m.to === h.flat; }) ? h.flat : -1;
        if(dest >= 0 && dest !== SEL){ var f = SEL; deselect(); tryMove(f, dest); return; } }
      if(h.sq < 0){ deselect(); return; }
      if(!o.legalFrom(h.sq).length && h.flat >= 0 && o.legalFrom(h.flat).length) h.sq = h.flat;   // pièce immobile devant une pièce jouable : on prend celle visée au sol
      if(o.legalFrom(h.sq).length){ if(SEL !== h.sq) select(h.sq); var pc = at(h.sq); if(pc){ DRAG = { pc:pc, from:h.sq, x:e.clientX, y:e.clientY, moved:false }; cv.setPointerCapture(e.pointerId); } return; }
      if(at(h.sq) && SEL == null) o.sfx('nope', { v:.5 });
      deselect();
    });
    cv.addEventListener('pointermove', function(e){
      if(ORB){ camT.az = ORB.az - (e.clientX - ORB.x) * .006; camT.pol = Math.max(.35, Math.min(1.2, ORB.pol - (e.clientY - ORB.y) * .004)); var base = flip ? Math.PI : 0; camT.az = Math.max(base - .9, Math.min(base + .9, camT.az)); wake(); return; }
      if(DRAG){
        if(!DRAG.moved && Math.hypot(e.clientX - DRAG.x, e.clientY - DRAG.y) < 6) return;
        DRAG.moved = true; var h = pick(e); if(h.pt){ DRAG.pc.g.position.set(h.pt.x, .55, h.pt.z); }
        hover(h.flat, true); wake(); return;
      }
      var h2 = pick(e), tg2 = SEL != null ? o.legalFrom(SEL) : null;
      hover(tg2 && !tg2.some(function(m){ return m.to === h2.sq; }) && tg2.some(function(m){ return m.to === h2.flat; }) ? h2.flat : h2.sq, false);
    });
    function endDrag(e){
      if(ORB){ ORB = null; return; }
      if(!DRAG) return; var dg = DRAG; DRAG = null; MK.hov.visible = false;
      if(!dg.moved) return;
      var h = pick(e); h.sq = h.flat;   // en glissant, c'est la case sous le curseur qui compte
      if(h.sq >= 0 && h.sq !== dg.from && o.legalFrom(dg.from).some(function(m){ return m.to === h.sq; })){ var p = sqPos(h.sq); dg.pc.g.position.set(p.x, .55, p.z); deselect(); tryMove(dg.from, h.sq); }
      else { var p0 = sqPos(dg.from); var a = dg.pc.g.position.clone(); tween(.25, function(k){ dg.pc.g.position.set(a.x + (p0.x - a.x) * ease(k), a.y + (.32 - a.y) * ease(k), a.z + (p0.z - a.z) * ease(k)); }); if(h.sq !== dg.from) o.sfx('drop', { v:.6 }); }
    }
    cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
    cv.addEventListener('pointerleave', function(){ if(!DRAG) hover(-1); });
    cv.addEventListener('wheel', function(e){ if(view === 'top') return; e.preventDefault(); camT.zoom = Math.max(.85, Math.min(1.5, camT.zoom * (e.deltaY > 0 ? .93 : 1.07))); wake(); }, { passive:false });
    function hover(sq, dragging){
      var movable = sq >= 0 && (o.legalFrom(sq).length > 0 || (SEL != null && o.legalFrom(SEL).some(function(m){ return m.to === sq; })));
      if(dragging) movable = sq >= 0 && DRAG && o.legalFrom(DRAG.from).some(function(m){ return m.to === sq; });
      cv.style.cursor = DRAG ? 'grabbing' : movable ? 'pointer' : ORB ? 'grabbing' : 'default';
      if(sq !== HOV){ HOV = sq; if(movable){ var p = sqPos(sq); MK.hov.position.set(p.x, .006, p.z); MK.hov.visible = true; o.sfx('hover'); } else MK.hov.visible = false; wake(); }
    }

    /* --- boucle de rendu : 60 i/s pendant les animations, ~20 i/s au repos, rien quand l'onglet est caché --- */
    var raf = 0, last = 0, idleT = 0, paused = false, alive = true, busyUntil = 0;
    function wake(){ busyUntil = performance.now() + 1200; if(!raf && !paused && alive) raf = requestAnimationFrame(frame); }
    function frame(ts){
      raf = 0; if(!alive || paused) return;
      var dt = last ? Math.min(.05, (ts - last) / 1000) : .016;
      var busy = ts < busyUntil || TW.length || FX.length || DRAG || ORB;
      if(!busy && ts - last < 48){ raf = requestAnimationFrame(frame); return; }   // repos : ~20 images / s pour l'ambiance
      last = ts; now += dt;
      // caméra : approche amortie
      var kk = 1 - Math.pow(.0009, dt);
      CAM.az += (camT.az - CAM.az) * kk; CAM.pol += (camT.pol - CAM.pol) * kk; CAM.zoom += (camT.zoom - CAM.zoom) * kk; CAM.t += (camT.t - CAM.t) * Math.min(1, kk * .85);
      if(Math.abs(camT.t - CAM.t) > .001 || Math.abs(camT.pol - CAM.pol) > .0005 || Math.abs(camT.az - CAM.az) > .0005 || Math.abs(camT.zoom - CAM.zoom) > .0005) busyUntil = ts + 200;
      // tweens
      for(var i = TW.length - 1; i >= 0; i--){ var tw = TW[i]; tw.t += dt; var k = Math.min(1, tw.t / tw.d); tw.fn(k); if(k >= 1){ TW.splice(i, 1); tw.done(); } }
      for(var j = FX.length - 1; j >= 0; j--){ var f = FX[j]; f.t += dt; var fk = Math.min(1, f.t / f.d); f.up(fk, dt, f); if(fk >= 1){ S.remove(f.o); if(f.o.geometry && f.o.geometry !== dotGeo) f.o.geometry.dispose(); if(f.o.material) f.o.material.dispose(); FX.splice(j, 1); } }
      // pulsations : coups possibles, échec, voyants
      TARGETS.forEach(function(m){ var s = 1 + Math.sin(now * 5 + m.userData.i * .6) * .08; m.scale.set(s, s, 1); });
      dotMat.opacity = .75 + Math.sin(now * 4) * .2;
      var chk = MK.chk.visible; MK.chk.material.opacity = chk ? .32 + Math.sin(now * 6) * .2 : 0; chkGlow.material.opacity = chk ? .55 + Math.sin(now * 6) * .3 : 0; chkL.intensity = chk ? 6 + Math.sin(now * 6) * 4 : 0;
      selFrame.material.opacity = .65 + Math.sin(now * 6) * .3;
      MAT.ring.emissiveIntensity = 2 + Math.sin(now * 1.7) * .35;
      if(motes.n){ for(var m2 = 0; m2 < motes.n; m2++){ var y = motes.a[m2 * 3 + 1] + motes.sp[m2] * dt; motes.a[m2 * 3 + 1] = y > 4.4 ? .2 : y; motes.a[m2 * 3] += Math.sin(now * .3 + m2) * dt * .03; } motes.pts.geometry.attributes.position.needsUpdate = true; }
      applyCam();
      if(shake > 0){ shake = Math.max(0, shake - dt * .9); cam.position.x += (Math.random() - .5) * shake * .25; cam.position.y += (Math.random() - .5) * shake * .25; }
      else if(!reduced && CAM.t < .5 && !ORB){ cam.position.x += Math.sin(now * .25) * .04; cam.position.y += Math.sin(now * .31) * .03; cam.lookAt(0, -.15 * Math.min(1, CAM.pol / .86), 0); }
      var t0r = performance.now(); R.render(S, cam); perf(performance.now() - t0r, dt);
      raf = requestAnimationFrame(frame);
    }
    var PQ = { n:0, sum:0, lvl:0 };
    function perf(ms, dt){
      if(!(TW.length || DRAG || ORB)) return;   // mesuré seulement pendant les animations
      PQ.n++; PQ.sum += Math.max(ms, dt * 1000 * .6); if(PQ.n < 40) return;
      var avg = PQ.sum / PQ.n; PQ.n = 0; PQ.sum = 0;
      if(avg > 28 && PQ.lvl < 3){ PQ.lvl++;
        if(PQ.lvl === 1) R.setPixelRatio(Math.min(1, R.getPixelRatio()));
        if(PQ.lvl === 2){ key.shadow.mapSize.set(1024, 1024); if(key.shadow.map){ key.shadow.map.dispose(); key.shadow.map = null; } }
        if(PQ.lvl === 3){ R.setPixelRatio(.75); R.shadowMap.type = TH.PCFShadowMap; }
        resize(); }
    }
    var ro = null; try{ ro = new ResizeObserver(function(){ resize(); }); ro.observe(host); }catch(e){ w.addEventListener('resize', resize); }
    resize(); applyCam(); wake();
    return {
      set:set, move:move, marks:marks, topple:topple, view:function(v){ setView(v); },
      cancel:function(){ deselect(); },
      pause:function(v){ paused = !!v; if(!v){ last = 0; wake(); } },
      destroy:function(){ alive = false; if(raf) cancelAnimationFrame(raf); try{ ro && ro.disconnect(); }catch(e){} try{ R.dispose(); R.forceContextLoss && R.forceContextLoss(); }catch(e){} wrap.remove(); },
      _screen:function(sq, y){ var p = sqPos(sq), v = new TH.Vector3(p.x, y || 0, p.z).project(cam), r = R.domElement.getBoundingClientRect(); return { x:r.left + (v.x + 1) / 2 * r.width, y:r.top + (1 - v.y) / 2 * r.height }; },
      _sel:function(){ return SEL; }, _camT:function(o){ Object.assign(camT, o); wake(); }, _pick:function(x, y){ return pick({ clientX:x, clientY:y }); },
      _scene:S, _cam:cam, _r:R, _pieces:function(){ return PIECES; }, _state:function(){ return { cam:CAM, view:view, tw:TW.length, fx:FX.length }; }
    };
  }

  /* --- géométries des pièces (profils tournés + détails), partagées par toutes les pièces --- */
  function pieceGeos(TH){
    var SEG = 56;
    function lathe(pts){ return new TH.LatheGeometry(pts.map(function(p){ return new TH.Vector2(p[0], p[1]); }), SEG); }
    function ball(cy, r, a0, a1, n){ var out = []; for(var i = 0; i <= n; i++){ var a = a0 + (a1 - a0) * i / n; out.push([Math.max(0, Math.cos(a) * r), cy + Math.sin(a) * r]); } return out; }
    // socle commun (sabot blindé + rainure), s = largeur
    function base(s){ return [[0, 0], [.37 * s, 0], [.385 * s, .025], [.385 * s, .07], [.36 * s, .09], [.335 * s, .1], [.335 * s, .118], [.355 * s, .13], [.355 * s, .15], [.31 * s, .175]]; }
    function ring(r, y){ var g = new TH.TorusGeometry(r, .016, 10, SEG); g.rotateX(Math.PI / 2); g.translate(0, y, 0); return g; }
    function box(sx, sy, sz, x, y, z, ry){ var g = new TH.BoxGeometry(sx, sy, sz); if(ry) g.rotateY(ry); g.translate(x, y, z); return g; }
    var P = {};
    P.p = [{ g:lathe(base(.86).concat([[.21, .22], [.16, .32], [.145, .38], [.21, .395], [.215, .42], [.13, .44]], ball(.55, .135, -1.1, Math.PI / 2, 14))) }, { g:ring(.31, .122), m:'ring' }];
    P.r = [{ g:lathe(base(.98).concat([[.27, .22], [.235, .52], [.25, .55], [.3, .58], [.305, .62], [.3, .78], [.23, .78], [.23, .72], [0, .72]])) }, { g:ring(.355, .125), m:'ring' }, { g:ring(.3, .6), m:'ring' }]
      .concat([0, 1, 2, 3, 4, 5].map(function(i){ var a = i / 6 * Math.PI * 2 + Math.PI / 6; return { g:box(.13, .11, .1, Math.sin(a) * .265, .835, Math.cos(a) * .265, a) }; }));
    P.b = [{ g:lathe(base(.92).concat([[.22, .22], [.15, .5], [.13, .58], [.22, .6], [.225, .635], [.14, .655]], ball(.82, .17, -1.18, 1.25, 16), [[.035, 1.0]], ball(1.04, .045, -1.3, Math.PI / 2, 8))) },
      { g:ring(.335, .123), m:'ring' }, { g:ring(.2, .617), m:'ring' }, { g:box(.03, .2, .22, 0, .86, 0, Math.PI / 4), m:'trim' }];
    P.q = [{ g:lathe(base(1.02).concat([[.28, .22], [.175, .54], [.14, .76], [.25, .79], [.255, .83], [.16, .86], [.19, .95], [.235, 1.03], [.215, 1.05], [.14, 1.02], [0, 1.0]])) },
      { g:ring(.37, .125), m:'ring' }, { g:ring(.24, .81), m:'ring' }, { g:new TH.SphereGeometry(.07, 20, 14).translate(0, 1.11, 0) }]
      .concat([0, 1, 2, 3, 4, 5, 6, 7].map(function(i){ var a = i / 8 * Math.PI * 2; return { g:new TH.SphereGeometry(.038, 12, 10).translate(Math.sin(a) * .215, 1.07, Math.cos(a) * .215) }; }));
    P.k = [{ g:lathe(base(1.05).concat([[.29, .22], [.18, .58], [.15, .8], [.26, .83], [.265, .87], [.17, .9], [.21, 1.02], [.19, 1.065], [0, 1.065]])) },
      { g:ring(.38, .125), m:'ring' }, { g:ring(.255, .85), m:'ring' }, { g:box(.075, .3, .075, 0, 1.2, 0) }, { g:box(.23, .07, .075, 0, 1.25, 0) }];
    // cavalier : tête extrudée (profil maison, nez vers -x) posée sur un socle tourné
    var sh = new TH.Shape();
    sh.moveTo(.17, 0); sh.lineTo(-.17, 0); sh.quadraticCurveTo(-.2, .14, -.13, .28); sh.quadraticCurveTo(-.2, .33, -.3, .38); sh.quadraticCurveTo(-.37, .42, -.34, .5);
    sh.quadraticCurveTo(-.3, .57, -.2, .6); sh.quadraticCurveTo(-.12, .66, -.06, .72); sh.lineTo(-.03, .8); sh.lineTo(.02, .72); sh.quadraticCurveTo(.12, .68, .17, .56);
    sh.quadraticCurveTo(.24, .4, .2, .2); sh.closePath();
    var head = new TH.ExtrudeGeometry(sh, { depth:.2, bevelEnabled:true, bevelThickness:.045, bevelSize:.035, bevelSegments:4, curveSegments:10 }); head.translate(0, .2, -.1);
    var mane = new TH.ExtrudeGeometry((function(){ var s = new TH.Shape(); s.moveTo(.02, .72); s.quadraticCurveTo(.15, .66, .2, .5); s.quadraticCurveTo(.24, .36, .2, .2); s.lineTo(.24, .2); s.quadraticCurveTo(.29, .4, .23, .56); s.quadraticCurveTo(.16, .7, .04, .77); s.closePath(); return s; })(), { depth:.07, bevelEnabled:false, curveSegments:8 });
    mane.translate(0, .2, -.035);
    P.n = [{ g:lathe(base(.98).concat([[.28, .22], [.2, .3], [0, .3]])) }, { g:head }, { g:mane, m:'trim' }, { g:ring(.355, .125), m:'ring' },
      { g:new TH.SphereGeometry(.03, 10, 8).translate(-.2, .78, .085), m:'ring' }, { g:new TH.SphereGeometry(.03, 10, 8).translate(-.2, .78, -.085), m:'ring' }];
    return P;
  }

  /* --- textures peintes en canvas --- */
  function cnv(wd, ht){ var c = d.createElement('canvas'); c.width = wd; c.height = ht || wd; return c; }
  function tex(TH, c, srgb, aniso){ var t = new TH.CanvasTexture(c); if(srgb) t.colorSpace = TH.SRGBColorSpace; t.anisotropy = aniso || 4; t.needsUpdate = true; return t; }
  function radial(TH, col, k){ var c = cnv(128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, rgbS(col, k)); g.addColorStop(.35, rgbS(col, k * .35)); g.addColorStop(1, rgbS(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(TH, c, true); }
  function ringT(TH, col){ var c = cnv(128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 30, 64, 64, 62); g.addColorStop(0, rgbS(col, 0)); g.addColorStop(.6, rgbS(col, .55)); g.addColorStop(.8, 'rgba(255,230,200,.5)'); g.addColorStop(1, rgbS(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(TH, c, true); }
  function beamT(TH, col){ var c = cnv(64, 256), x = c.getContext('2d'), g = x.createLinearGradient(0, 256, 0, 0); g.addColorStop(0, rgbS(col, .9)); g.addColorStop(.4, rgbS(col, .35)); g.addColorStop(1, rgbS(col, 0)); x.fillStyle = g; x.fillRect(0, 0, 64, 256);
    x.globalCompositeOperation = 'lighter'; for(var i = 0; i < 14; i++){ x.fillStyle = 'rgba(255,240,220,' + (Math.random() * .25) + ')'; x.fillRect(Math.random() * 64, Math.random() * 256, 2, 30 + Math.random() * 60); } var t = tex(TH, c, true); t.wrapS = TH.RepeatWrapping; t.repeat.set(3, 1); return t; }
  // jetons (vue de dessus) : disque à symbole, couleur du camp, liseré d'accent
  function tokenTex(TH, acc, aniso){
    var out = {};
    'PNBRQKpnbrqk'.split('').forEach(function(p){
      var wt = p === p.toUpperCase(), c = cnv(256), x = c.getContext('2d'), e = cnv(256), ex = e.getContext('2d');
      var g = x.createRadialGradient(100, 90, 10, 128, 128, 128); g.addColorStop(0, wt ? '#f1e3c2' : '#2c3036'); g.addColorStop(.75, wt ? '#d2bc90' : '#16181c'); g.addColorStop(1, wt ? '#9c8662' : '#0b0c0e');
      x.fillStyle = g; x.beginPath(); x.arc(128, 128, 128, 0, 6.283); x.fill();
      x.strokeStyle = rgbS(acc, .9); x.lineWidth = 7; x.beginPath(); x.arc(128, 128, 116, 0, 6.283); x.stroke();
      x.strokeStyle = wt ? 'rgba(60,40,20,.35)' : 'rgba(255,255,255,.08)'; x.lineWidth = 2; x.beginPath(); x.arc(128, 128, 104, 0, 6.283); x.stroke();
      // blancs : symbole sombre sur disque sable (contraste) ; noirs : symbole acier cerclé d'accent sur disque sombre
      if(wt) glyphDraw(x, p, 128, 132, 178, '#2a2116', '#2a2116', 3);
      else glyphDraw(x, p, 128, 132, 178, '#3a3f47', rgbS(acc), 6);
      ex.fillStyle = '#000'; ex.fillRect(0, 0, 256, 256); ex.strokeStyle = rgbS(acc, wt ? .5 : .8); ex.lineWidth = 7; ex.beginPath(); ex.arc(128, 128, 116, 0, 6.283); ex.stroke();
      if(!wt) glyphDraw(ex, p, 128, 132, 178, 'rgba(0,0,0,0)', rgbS(acc, .55), 5);
      out[p] = tex(TH, c, true, aniso); out['e' + p] = tex(TH, e, true, aniso);
    });
    return out;
  }
  // plateau Drake Interplanetary : 2048 px pour 11 unités (186 px / case)
  function paintBoard(TH, acc, flip, aniso){
    var N = 2048, BS = 11, U = N / BS, O = (BS - 8) / 2 * U;
    var c = cnv(N), x = c.getContext('2d'), e = cnv(N), ex = e.getContext('2d'), r = cnv(N), rx = r.getContext('2d'), b = cnv(N), bx = b.getContext('2d');
    var ACC = rgbS(acc), seed = 7; function rnd(){ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
    ex.fillStyle = '#000'; ex.fillRect(0, 0, N, N); rx.fillStyle = 'rgb(140,140,140)'; rx.fillRect(0, 0, N, N); bx.fillStyle = 'rgb(128,128,128)'; bx.fillRect(0, 0, N, N);
    function oct(ctx, inset, ch){ var a = inset, z = N - inset, k = ch; ctx.beginPath(); ctx.moveTo(a + k, a); ctx.lineTo(z - k, a); ctx.lineTo(z, a + k); ctx.lineTo(z, z - k); ctx.lineTo(z - k, z); ctx.lineTo(a + k, z); ctx.lineTo(a, z - k); ctx.lineTo(a, a + k); ctx.closePath(); }
    // 1. cadre : acier canon brossé + salissures
    var g = x.createLinearGradient(0, 0, N, N); g.addColorStop(0, '#2a2b2e'); g.addColorStop(.5, '#1c1d20'); g.addColorStop(1, '#141517'); x.fillStyle = g; x.fillRect(0, 0, N, N);
    for(var i = 0; i < 26000; i++){ var v = rnd(); x.fillStyle = 'rgba(' + (v < .5 ? '0,0,0' : '255,240,220') + ',' + (rnd() * .05) + ')'; x.fillRect(rnd() * N, rnd() * N, 1 + rnd() * 3, 1 + rnd() * 2); }
    x.globalAlpha = .06; for(var s2 = 0; s2 < 700; s2++){ x.strokeStyle = rnd() < .5 ? '#fff' : '#000'; x.lineWidth = rnd() * 1.4; x.beginPath(); var sx = rnd() * N, sy = rnd() * N, ln = 10 + rnd() * 90, an = rnd() * 6.283; x.moveTo(sx, sy); x.lineTo(sx + Math.cos(an) * ln, sy + Math.sin(an) * ln); x.stroke(); } x.globalAlpha = 1;
    // biseau extérieur, panneaux, joints
    x.lineWidth = 6; x.strokeStyle = 'rgba(255,255,255,.08)'; oct(x, 14, 190); x.stroke(); x.strokeStyle = 'rgba(0,0,0,.6)'; x.lineWidth = 3; oct(x, 40, 175); x.stroke();
    bx.strokeStyle = 'rgb(60,60,60)'; bx.lineWidth = 6; oct(bx, 40, 175); bx.stroke();
    function seam(x0, y0, x1, y1){ x.strokeStyle = 'rgba(0,0,0,.7)'; x.lineWidth = 4; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); x.strokeStyle = 'rgba(255,255,255,.07)'; x.lineWidth = 2; x.beginPath(); x.moveTo(x0 + 2, y0 + 2); x.lineTo(x1 + 2, y1 + 2); x.stroke(); bx.strokeStyle = 'rgb(40,40,40)'; bx.lineWidth = 5; bx.beginPath(); bx.moveTo(x0, y0); bx.lineTo(x1, y1); bx.stroke(); }
    var i0 = O - 40, i1 = N - O + 40;
    seam(i0 - 120, 120, i0 - 120, N - 120); seam(i1 + 120, 120, i1 + 120, N - 120); seam(260, i0 - 110, N - 260, i0 - 110); seam(260, i1 + 110, N - 260, i1 + 110);
    function rivet(px, py){ var rg = x.createRadialGradient(px - 3, py - 3, 1, px, py, 9); rg.addColorStop(0, '#8d8a84'); rg.addColorStop(.5, '#3a3936'); rg.addColorStop(1, 'rgba(0,0,0,.8)'); x.fillStyle = rg; x.beginPath(); x.arc(px, py, 9, 0, 6.283); x.fill();
      bx.fillStyle = 'rgb(230,230,230)'; bx.beginPath(); bx.arc(px, py, 8, 0, 6.283); bx.fill(); rx.fillStyle = 'rgb(90,90,90)'; rx.beginPath(); rx.arc(px, py, 9, 0, 6.283); rx.fill(); }
    for(var k = 0; k < 9; k++){ var t2 = 300 + k * (N - 600) / 8; rivet(i0 - 70, t2); rivet(i1 + 70, t2); if(k % 2 === 0){ rivet(t2, i0 - 70); rivet(t2, i1 + 70); } }
    // grilles d'aération obliques (flancs) et voyants
    function vent(cx, cy, wd, ht, n){ x.save(); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(cx - wd / 2, cy - ht / 2, wd, ht);
      for(var q = 0; q < n; q++){ var yy = cy - ht / 2 + 8 + q * (ht - 16) / n; x.fillStyle = '#0b0b0c'; x.beginPath(); x.moveTo(cx - wd / 2 + 8, yy); x.lineTo(cx + wd / 2 - 8, yy - 10); x.lineTo(cx + wd / 2 - 8, yy - 2); x.lineTo(cx - wd / 2 + 8, yy + 8); x.fill(); x.fillStyle = 'rgba(255,255,255,.06)'; x.fillRect(cx - wd / 2 + 8, yy + 8, wd - 16, 2); }
      x.restore(); bx.fillStyle = 'rgb(70,70,70)'; bx.fillRect(cx - wd / 2, cy - ht / 2, wd, ht); }
    // 2. rails latéraux (pièces prises) : gorge creusée le long de chaque flanc
    function tray(cx){ var y0 = O + 10, h2 = 8 * U - 20; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(cx - 52, y0, 104, h2); x.strokeStyle = 'rgba(255,255,255,.08)'; x.lineWidth = 2; x.strokeRect(cx - 52, y0, 104, h2);
      x.strokeStyle = rgbS(acc, .35); x.setLineDash([18, 14]); x.beginPath(); x.moveTo(cx, y0 + 20); x.lineTo(cx, y0 + h2 - 20); x.stroke(); x.setLineDash([]);
      bx.fillStyle = 'rgb(80,80,80)'; bx.fillRect(cx - 52, y0, 104, h2); rx.fillStyle = 'rgb(110,110,110)'; rx.fillRect(cx - 52, y0, 104, h2); }
    tray(N / 2 - 4.86 * U); tray(N / 2 + 4.86 * U);
    vent(150, 260, 120, 150, 7); vent(N - 150, 260, 120, 150, 7); vent(150, N - 260, 120, 150, 7); vent(N - 150, N - 260, 120, 150, 7);
    // 3. lèvre intérieure en relief + liseré orange autour des cases
    var L0 = O - 34, L1 = N - O + 34;
    x.fillStyle = '#121315'; x.fillRect(L0, L0, L1 - L0, L1 - L0);
    x.strokeStyle = 'rgba(255,255,255,.12)'; x.lineWidth = 4; x.beginPath(); x.moveTo(L0, L1); x.lineTo(L0, L0); x.lineTo(L1, L0); x.stroke();
    x.strokeStyle = 'rgba(0,0,0,.8)'; x.beginPath(); x.moveTo(L1, L0); x.lineTo(L1, L1); x.lineTo(L0, L1); x.stroke();
    bx.fillStyle = 'rgb(175,175,175)'; bx.fillRect(L0, L0, L1 - L0, L1 - L0);
    x.strokeStyle = ACC; x.lineWidth = 4; x.strokeRect(O - 12, O - 12, 8 * U + 24, 8 * U + 24); ex.strokeStyle = ACC; ex.lineWidth = 4; ex.strokeRect(O - 12, O - 12, 8 * U + 24, 8 * U + 24);
    // 4. cases : sable Drake usé / noir mat, grain et rayures
    for(var sq = 0; sq < 64; sq++){
      var f = sq & 7, rk = sq >> 3, px = O + f * U, py = O + (7 - rk) * U, light = (f + rk) % 2 === 1;
      x.fillStyle = light ? '#b7a37f' : '#151617'; x.fillRect(px, py, U + 1, U + 1);
      var n2 = light ? 650 : 380; for(var q2 = 0; q2 < n2; q2++){ x.fillStyle = light ? 'rgba(' + (rnd() < .5 ? '70,50,30' : '255,245,225') + ',' + (rnd() * .16) + ')' : 'rgba(255,255,255,' + (rnd() * .035) + ')'; var sz = rnd() * 4 + 1; x.fillRect(px + rnd() * U, py + rnd() * U, sz, sz * (rnd() + .4)); }
      // marbrure : petites taches
      if(light) for(var mm = 0; mm < 26; mm++){ x.strokeStyle = 'rgba(80,60,40,' + (rnd() * .12) + ')'; x.lineWidth = 1 + rnd() * 1.5; x.beginPath(); var a0 = px + rnd() * U, b0 = py + rnd() * U; x.moveTo(a0, b0); x.quadraticCurveTo(a0 + (rnd() - .5) * 20, b0 + (rnd() - .5) * 20, a0 + (rnd() - .5) * 26, b0 + (rnd() - .5) * 26); x.stroke(); }
      var sg = x.createLinearGradient(px, py, px + U, py + U); sg.addColorStop(0, 'rgba(255,255,255,' + (light ? .06 : .03) + ')'); sg.addColorStop(1, 'rgba(0,0,0,' + (light ? .1 : .15) + ')'); x.fillStyle = sg; x.fillRect(px, py, U, U);
      rx.fillStyle = light ? 'rgb(175,175,175)' : 'rgb(70,70,70)'; rx.fillRect(px, py, U + 1, U + 1);
      bx.fillStyle = 'rgb(168,168,168)'; bx.fillRect(px, py, U + 1, U + 1); bx.fillStyle = 'rgb(150,150,150)'; bx.fillRect(px, py, U + 1, 2); bx.fillRect(px, py, 2, U + 1);
    }
    x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 2; for(var gl2 = 0; gl2 <= 8; gl2++){ x.beginPath(); x.moveTo(O + gl2 * U, O); x.lineTo(O + gl2 * U, O + 8 * U); x.stroke(); x.beginPath(); x.moveTo(O, O + gl2 * U); x.lineTo(O + 8 * U, O + gl2 * U); x.stroke(); }
    // 5. coordonnées (orientées vers le joueur), orange lumineux
    function txt(s, px, py, size, col, rot, ctx, weight, ls){ ctx.save(); ctx.translate(px, py); ctx.rotate(rot || 0); ctx.font = (weight || 600) + ' ' + size + 'px Oxanium, "Barlow Semi Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; if(ls) try{ ctx.letterSpacing = ls + 'px'; }catch(er){} ctx.fillText(s, 0, 0); ctx.restore(); }
    var rot = flip ? Math.PI : 0;
    for(var cc = 0; cc < 8; cc++){
      var letter = 'ABCDEFGH'[cc], cx2 = O + cc * U + U / 2, cy2 = O + (7 - cc) * U + U / 2;
      [O - 92, N - O + 92].forEach(function(yy){ txt(letter, cx2, yy, 58, ACC, rot, x); txt(letter, cx2, yy, 58, rgbS(acc, .75), rot, ex); });
      [O - 92, N - O + 92].forEach(function(xx){ txt(String(cc + 1), xx, cy2, 58, ACC, rot, x); txt(String(cc + 1), xx, cy2, 58, rgbS(acc, .75), rot, ex); });
    }
    // 6. plaque « DRAKE INTERPLANETARY » sur le bord opposé au joueur (et plaque technique côté joueur)
    function plaque(atTop){
      var cy = atTop ? 92 : N - 92, pw = 760, ph = 150, xx = N / 2;
      x.save(); x.translate(xx, cy); if(!atTop) x.rotate(Math.PI); x.translate(-xx, -cy);
      // tôle surélevée trapézoïdale
      x.fillStyle = '#1e1f22'; x.beginPath(); x.moveTo(xx - pw / 2, cy - ph / 2); x.lineTo(xx + pw / 2, cy - ph / 2); x.lineTo(xx + pw / 2 - 60, cy + ph / 2); x.lineTo(xx - pw / 2 + 60, cy + ph / 2); x.closePath(); x.fill();
      x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 3; x.stroke();
      x.restore();
      bx.save(); bx.translate(xx, cy); if(!atTop) bx.rotate(Math.PI); bx.translate(-xx, -cy); bx.fillStyle = 'rgb(200,200,200)'; bx.beginPath(); bx.moveTo(xx - pw / 2, cy - ph / 2); bx.lineTo(xx + pw / 2, cy - ph / 2); bx.lineTo(xx + pw / 2 - 60, cy + ph / 2); bx.lineTo(xx - pw / 2 + 60, cy + ph / 2); bx.closePath(); bx.fill(); bx.restore();
    }
    var farTop = !flip;   // le logo se lit depuis la place du joueur : en haut de l'image pour les blancs, en bas pour les noirs
    plaque(true); plaque(false);
    var lr = flip ? Math.PI : 0, ly = farTop ? 0 : N;
    function at2(dy){ return farTop ? dy : N - dy; }
    // côté joueur : « DRAKE INTERPLANETARY » (jamais caché par les pièces) ; en face : la mention technique
    var nearY = function(dy){ return farTop ? N - dy : dy; };
    txt('DRAKE', N / 2, nearY(124), 92, '#d2bf98', lr, x, 700, 12);
    txt('INTERPLANETARY', N / 2, nearY(62), 40, '#a8977a', lr, x, 600, 16);
    txt('DRAKE', N / 2, nearY(124), 92, 'rgba(255,214,160,.16)', lr, ex, 700, 12);
    // filets orange de part et d'autre du logo (lumineux)
    [-1, 1].forEach(function(sg2){ var xx2 = N / 2 + sg2 * 290 * (flip ? -1 : 1); [x, ex].forEach(function(ctx){ ctx.fillStyle = ACC; ctx.fillRect(xx2 - 60, nearY(124) - 3, 120, 6); ctx.fillRect(xx2 + (sg2 * (flip ? -1 : 1)) * 60 - 3, nearY(124) - 14, 6, 28); }); });
    txt('TACTICAL GAMING BOARD  ·  MODEL DI-8', N / 2, at2(92), 34, rgbS(acc, .95), lr, x, 600, 6); txt('TACTICAL GAMING BOARD  ·  MODEL DI-8', N / 2, at2(92), 34, rgbS(acc, .55), lr, ex, 600, 6);
    // 7. équerres orange aux quatre coins intérieurs (comme sur la référence) + petites diodes
    function corner(cx3, cy3, sx, sy){ [x, ex].forEach(function(ctx, ii){ ctx.save(); ctx.strokeStyle = ACC; ctx.lineWidth = ii ? 14 : 12; ctx.lineCap = 'square'; ctx.beginPath(); ctx.moveTo(cx3 + sx * 210, cy3); ctx.lineTo(cx3 + sx * 40, cy3); ctx.lineTo(cx3, cy3 + sy * 40); ctx.lineTo(cx3, cy3 + sy * 210); ctx.stroke();
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(cx3 + sx * 240, cy3 + sy * 26); ctx.lineTo(cx3 + sx * 320, cy3 + sy * 26); ctx.stroke(); ctx.restore(); });
      rx.fillStyle = 'rgb(60,60,60)'; rx.fillRect(cx3 - 20, cy3 - 20, 40, 40); }
    corner(L0 - 60, L0 - 60, 1, 1); corner(L1 + 60, L0 - 60, -1, 1); corner(L0 - 60, L1 + 60, 1, -1); corner(L1 + 60, L1 + 60, -1, -1);
    for(var dd = 0; dd < 4; dd++){ [x, ex].forEach(function(ctx){ ctx.fillStyle = rgbS(acc, .9); [[220 + dd * 26, 180], [N - 220 - dd * 26, 180], [220 + dd * 26, N - 180], [N - 220 - dd * 26, N - 180]].forEach(function(p){ ctx.fillRect(p[0] - 6, p[1] - 4, 12, 8); }); }); }
    // marques d'usure sur le cadre (éclats de peinture)
    for(var wr = 0; wr < 160; wr++){ var wx = rnd() * N, wy = rnd() * N; if(wx > L0 && wx < L1 && wy > L0 && wy < L1) continue; x.fillStyle = 'rgba(150,140,125,' + (rnd() * .18) + ')'; x.beginPath(); x.ellipse(wx, wy, rnd() * 10 + 2, rnd() * 4 + 1, rnd() * 3, 0, 6.283); x.fill(); }
    // côtés de la dalle : bande métallique à grilles + diodes d'accent
    var sd = cnv(1024, 64), sx2 = sd.getContext('2d'), se = cnv(1024, 64), sex = se.getContext('2d');
    sx2.fillStyle = '#1a1b1e'; sx2.fillRect(0, 0, 1024, 64); sex.fillStyle = '#000'; sex.fillRect(0, 0, 1024, 64);
    for(var vv = 0; vv < 1024; vv += 16){ sx2.fillStyle = vv % 128 < 80 ? '#0c0d0e' : '#24262a'; sx2.fillRect(vv, 18, 9, 28); }
    sx2.fillStyle = 'rgba(255,255,255,.12)'; sx2.fillRect(0, 2, 1024, 2); sx2.fillStyle = 'rgba(0,0,0,.6)'; sx2.fillRect(0, 58, 1024, 4);
    for(var led = 96; led < 1024; led += 128){ sex.fillStyle = ACC; sex.fillRect(led, 26, 22, 10); sx2.fillStyle = ACC; sx2.fillRect(led, 26, 22, 10); }
    var sideT = tex(TH, sd, true, aniso), sideE = tex(TH, se, true, aniso); sideT.wrapS = sideE.wrapS = TH.RepeatWrapping; 
    return { map:tex(TH, c, true, aniso), emi:tex(TH, e, true, aniso), rough:tex(TH, r, false, aniso), bump:tex(TH, b, false, aniso), side:sideT, sideE:sideE };
  }

  w.CUChess = {
    hub:hub, open:open, challenge:challenge, stop:function(){ stop(); }, ping:ping, list:list,
    pause:function(){ if(B3) B3.pause(true); ambient(false); },
    resume:function(){ if(B3) B3.pause(false); if(G) ambient(true); },
    watching:function(id){ return !!(G && (id == null || G.id === id) && PAGE && PAGE.isConnected && !PAGE.hidden && !d.hidden); },
    busy:function(){ return !!(G && G.pending); },
    page:function(p){ if(p) PAGE = p; return PAGE; },
    glyph:glyphSvg, sfx:sfx, T:T,
    _g:function(){ return G; }, _b3:function(){ return B3; }
  };
})();
