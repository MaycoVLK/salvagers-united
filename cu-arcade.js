/* =====================================================================
   COURIERS UNITED · Arcade de bord (window.CUArcade) — site uniquement pour l'instant
   - page « maison » discrète (coin « Hors service » de la barre latérale / menu Plus), jamais dans la navigation principale ;
   - 3 jeux chargés à la demande (cu-game-*.js) : rien n'est téléchargé tant que le joueur ne lance pas une partie ;
   - moteur commun : canvas 960×540 mis à l'échelle, boucle limitée à 60 i/s, pause automatique (onglet caché, fenêtre
     quittée, page quittée), clavier + souris + tactile, petits sons synthétisés (aucun fichier) ;
   - couleurs lues dans le thème du site (--accent, --ok, --danger…) : les jeux suivent la DA et les thèmes ;
   - classement de la semaine : 1 écriture seulement quand le joueur bat son record (RPC arcade_submit), lecture arcade_board.
   API des jeux : window.CUGames[clé] = function(api){ return { update(dt), draw(), start?(), destroy?() } }
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var GAMES = ['soute', 'pyro', 'contrats'];
  var V = '1';
  var META = {
    soute:{ role:{ fr:'Coursier', en:'Courier' }, t:{ fr:'Soute', en:'Cargo Hold' }, dur:'90 s',
      s:{ fr:'Une cargaison s\'est éparpillée dans le vide. Attrape les caisses au faisceau tracteur et ramène-les dans la soute avant la fin du chrono.',
          en:'A cargo load drifted into the void. Grab the crates with your tractor beam and bring them back to the hold before time runs out.' },
      ctl:{ fr:[['Souris / doigt', 'viser'], ['Clic maintenu', 'faisceau'], ['Relâcher dans la soute', 'livrer']], en:[['Mouse / finger', 'aim'], ['Hold click', 'beam'], ['Release in the hold', 'deliver']] } },
    pyro:{ role:{ fr:'Escorte', en:'Escort' }, t:{ fr:'Embuscade dans Pyro', en:'Pyro Ambush' }, dur:'60 s',
      s:{ fr:'Des pirates t\'arrachent à ton saut quantique. Tiens 60 secondes, protège la cargaison, et fais-leur regretter.',
          en:'Pirates rip you out of your quantum jump. Hold for 60 seconds, protect the cargo and make them regret it.' },
      ctl:{ fr:[['ZQSD / WASD / flèches', 'piloter'], ['Souris', 'viser'], ['Clic / espace', 'tirer'], ['Mobile', 'glisser pour piloter, tir auto']], en:[['WASD / arrows', 'fly'], ['Mouse', 'aim'], ['Click / space', 'fire'], ['Mobile', 'drag to fly, auto-fire']] } },
    contrats:{ dom:true, role:{ fr:'Dispatcher', en:'Dispatcher' }, t:{ fr:'Contrats', en:'Contracts' }, dur:'~3 min',
      s:{ fr:'Une journée de livraisons dans Stanton. Choisis tes contrats, gère carburant et soute, et finis la journée avec le plus d\'aUEC.',
          en:'One day of deliveries across Stanton. Pick your contracts, manage fuel and cargo, and end the day with the most aUEC.' },
      ctl:{ fr:[['Clic sur un contrat', 'l\'accepter'], ['Clic sur une destination', 'voyager'], ['Station', 'livrer, faire le plein']], en:[['Click a contract', 'accept it'], ['Click a destination', 'travel'], ['Station', 'deliver, refuel']] } }
  };
  var TX = {
    fr:{ k:'Hors service', h:'Arcade', hs:'de bord', l:'Trois jeux courts pour passer le temps pendant les trajets quantum. Le classement repart à zéro chaque lundi.',
      reset:'Remise à zéro dans {t}', play:'Jouer', best:'Ton record', top:'N°1 de la semaine', none:'Place libre', noneMe:'Pas encore joué',
      board:'Classement de la semaine', boardS:'Le meilleur score de chaque joueur, du lundi au dimanche.', boardNone:'Personne n\'a encore joué à ce jeu cette semaine. La première place est libre.',
      boardOff:'Le classement arrive bientôt. Tes records sont gardés sur cet appareil.', me:'Toi', back:'Arcade', pause:'Pause', resume:'Reprendre', quit:'Quitter', mute:'Couper les sons', unmute:'Remettre les sons',
      go:'Lancer la partie', ctl:'Commandes', paused:'En pause', over:'Fin de partie', score:'Score', again:'Rejouer', toLobby:'Retour à l\'arcade', newBest:'Nouveau record !',
      rank:'{n}e du classement cette semaine', rank1:'1er du classement cette semaine', login:'Connecte-toi pour entrer au classement.', saving:'Envoi du score…',
      keys:'Entrée pour lancer · Échap pour la pause', rot:'Tourne ton téléphone : ça se joue mieux en paysage.', d:'j', hr:'h', mn:'min', score_s:'pts', players:'{n} joueurs', player:'1 joueur' },
    en:{ k:'Off duty', h:'Onboard', hs:'arcade', l:'Three short games to kill time during quantum travel. The leaderboard resets every Monday.',
      reset:'Resets in {t}', play:'Play', best:'Your best', top:'This week\'s #1', none:'Up for grabs', noneMe:'Not played yet',
      board:'This week\'s leaderboard', boardS:'Each player\'s best score, Monday to Sunday.', boardNone:'Nobody has played this game this week. First place is up for grabs.',
      boardOff:'The leaderboard is coming soon. Your records are kept on this device.', me:'You', back:'Arcade', pause:'Pause', resume:'Resume', quit:'Quit', mute:'Mute sounds', unmute:'Unmute sounds',
      go:'Start the run', ctl:'Controls', paused:'Paused', over:'Game over', score:'Score', again:'Play again', toLobby:'Back to the arcade', newBest:'New record!',
      rank:'#{n} on this week\'s leaderboard', rank1:'#1 on this week\'s leaderboard', login:'Sign in to enter the leaderboard.', saving:'Sending score…',
      keys:'Enter to start · Esc to pause', rot:'Turn your phone: it plays better in landscape.', d:'d', hr:'h', mn:'min', score_s:'pts', players:'{n} players', player:'1 player' }
  };
  function L(){ try{ return window.CU && window.CU.lang ? window.CU.lang() : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function fmt(n){ try{ return new Intl.NumberFormat(L() === 'fr' ? 'fr-FR' : 'en-GB').format(Math.round(n || 0)); }catch(e){ return String(Math.round(n || 0)); } }
  function client(){ try{ return typeof sb !== 'undefined' ? sb : null; }catch(e){ return null; } }
  function me(){ try{ return typeof session !== 'undefined' && session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function lsGet(k, def){ try{ var v = localStorage.getItem(k); return v == null ? def : v; }catch(e){ return def; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  var reduced = false; try{ reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}

  /* ---------- semaine (lundi 00:00 UTC) ---------- */
  function weekStart(){ var n = new Date(), day = (n.getUTCDay() + 6) % 7; return Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() - day); }
  function weekKey(){ return new Date(weekStart()).toISOString().slice(0, 10); }
  function resetIn(){
    var ms = weekStart() + 7 * 86400000 - Date.now(), t = T(), dd = Math.floor(ms / 86400000), hh = Math.floor(ms % 86400000 / 3600000), mm = Math.floor(ms % 3600000 / 60000);
    return dd > 0 ? dd + ' ' + t.d + ' ' + hh + ' ' + t.hr : hh > 0 ? hh + ' ' + t.hr + ' ' + mm + ' ' + t.mn : mm + ' ' + t.mn;
  }

  /* ---------- records locaux (cet appareil) ---------- */
  function bestAll(){ try{ return JSON.parse(lsGet('cu-arc-best', '{}')) || {}; }catch(e){ return {}; } }
  function bestOf(g){ var b = bestAll()[g]; return b && b.wk === weekKey() ? b.s : 0; }
  function setBest(g, s){ var a = bestAll(); a[g] = { wk:weekKey(), s:s }; lsSet('cu-arc-best', JSON.stringify(a)); }

  /* ---------- classement (Supabase) ---------- */
  var BOARD = {}, boardOff = false;
  async function loadBoard(g, force){
    var c = BOARD[g];
    if(!force && c && Date.now() - c.at < 60000) return c.v;
    var cl = client(); if(!cl) return null;
    try{
      var r = await cl.rpc('arcade_board', { p_game:g });
      if(r.error){ if(/arcade_board|function|schema/i.test(r.error.message || '')) boardOff = true; BOARD[g] = { at:Date.now(), v:null }; return null; }
      BOARD[g] = { at:Date.now(), v:r.data }; boardOff = false; return r.data;
    }catch(e){ return null; }
  }
  async function submit(g, score){
    var cl = client(); if(!cl || !me()) return null;
    var known = Math.max(bestOf(g), (BOARD[g] && BOARD[g].v && BOARD[g].v.me && BOARD[g].v.me.score) || 0);
    if(score <= known && BOARD[g] && BOARD[g].v && BOARD[g].v.me) return BOARD[g].v.me;   // pas de nouveau record : aucune écriture
    try{ var r = await cl.rpc('arcade_submit', { p_game:g, p_score:Math.round(score) }); if(r.error) return null; await loadBoard(g, true); return r.data ? { rank:r.data.rank, score:r.data.best } : null; }catch(e){ return null; }
  }

  /* ---------- sons : petits bips synthétisés, aucun fichier ---------- */
  var actx = null, muted = lsGet('cu-arc-mute', '') === '1';
  var SFX = {
    grab:[[520, 780, .07, 'square', .05]], drop:[[300, 180, .09, 'triangle', .07]], score:[[660, 990, .08, 'square', .05], [990, 1320, .1, 'square', .04, .07]],
    shoot:[[900, 300, .05, 'square', .025]], hit:[[180, 90, .12, 'sawtooth', .06]], boom:[[140, 40, .35, 'sawtooth', .09]], hurt:[[220, 110, .2, 'square', .07]],
    tick:[[1200, 1200, .03, 'square', .025]], buy:[[520, 660, .06, 'triangle', .06], [660, 880, .08, 'triangle', .05, .06]], warn:[[440, 440, .12, 'square', .05], [440, 440, .12, 'square', .05, .18]],
    jump:[[200, 900, .35, 'sine', .06]], end:[[660, 440, .15, 'triangle', .07], [440, 330, .25, 'triangle', .07, .16]], best:[[523, 523, .1, 'square', .05], [659, 659, .1, 'square', .05, .1], [784, 784, .1, 'square', .05, .2], [1046, 1046, .22, 'square', .05, .3]]
  };
  function sfx(n){
    if(muted || !SFX[n]) return;
    try{
      if(!actx){ var A = w.AudioContext || w.webkitAudioContext; if(!A) return; actx = new A(); }
      if(actx.state === 'suspended') actx.resume();
      var t0 = actx.currentTime;
      SFX[n].forEach(function(s){
        var o = actx.createOscillator(), g = actx.createGain(), st = t0 + (s[5] || 0);
        o.type = s[3]; o.frequency.setValueAtTime(s[0], st); o.frequency.exponentialRampToValueAtTime(Math.max(30, s[1]), st + s[2]);
        g.gain.setValueAtTime(s[4], st); g.gain.exponentialRampToValueAtTime(.0001, st + s[2]);
        o.connect(g); g.connect(actx.destination); o.start(st); o.stop(st + s[2] + .02);
      });
    }catch(e){}
  }

  /* ---------- couleurs et polices du thème ---------- */
  // chaque couleur du thème est résolue par le navigateur (color-mix, var…) puis convertie en rgba() que le canvas comprend toujours
  function rgbaOf(css){
    var m = /rgba?\(([^)]+)\)/.exec(css), p;
    if(m){ p = m[1].split(/[\s,\/]+/).filter(Boolean).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; }
    m = /color\(srgb\s+([^)]+)\)/.exec(css);
    if(m){ p = m[1].split(/[\s\/]+/).filter(Boolean).map(parseFloat); return [p[0] * 255, p[1] * 255, p[2] * 255, p.length > 3 ? p[3] : 1]; }
    return null;
  }
  function palette(){
    var cs = getComputedStyle(d.documentElement), probe = d.createElement('i'); probe.style.display = 'none'; d.body.appendChild(probe);
    function c(n, def){ probe.style.color = ''; probe.style.color = 'var(' + n + ', ' + def + ')'; var v = rgbaOf(getComputedStyle(probe).color) || rgbaOf(def) || [255, 255, 255, 1]; return v; }
    function f(n, def){ var x = (cs.getPropertyValue(n) || '').trim(); return x || def; }
    var raw = { accent:c('--accent', 'rgb(245,165,36)'), ok:c('--ok', 'rgb(67,224,142)'), bad:c('--danger', 'rgb(255,90,79)'), warn:c('--warn', 'rgb(255,201,74)'), text:c('--text', 'rgb(238,240,234)'),
      text2:c('--text-2', 'rgb(180,184,177)'), muted:c('--muted', 'rgb(127,134,128)'), line:c('--line', 'rgba(245,165,36,.2)'), line2:c('--line-2', 'rgba(245,165,36,.4)'), bg:c('--bg', 'rgb(6,8,10)'),
      bg2:c('--bg2', 'rgb(9,11,14)'), info:c('--info', 'rgb(94,200,255)') };
    probe.remove();
    var out = { raw:raw, hud:f('--f-hud', 'sans-serif'), mono:f('--f-mono', 'monospace'), body:f('--f-body', 'sans-serif') };
    Object.keys(raw).forEach(function(k){ var v = raw[k]; out[k] = 'rgba(' + Math.round(v[0]) + ',' + Math.round(v[1]) + ',' + Math.round(v[2]) + ',' + v[3] + ')'; });
    // a('accent', .3) : la couleur du thème avec une transparence
    out.a = function(k, al){ var v = raw[k] || raw.text; return 'rgba(' + Math.round(v[0]) + ',' + Math.round(v[1]) + ',' + Math.round(v[2]) + ',' + (v[3] * al) + ')'; };
    return out;
  }

  /* ---------- moteur commun ---------- */
  var run = null;   // partie en cours
  function startRun(g, root){
    stopRun();
    var t = T(), m = META[g], lang = L();
    root.innerHTML =
      '<div class="cu-arc-run" data-g="' + g + '">' +
        '<div class="cu-arc-bar">' +
          '<button type="button" class="cu-arc-bk" data-arc="lobby"><span aria-hidden="true">‹</span> ' + esc(t.back) + '</button>' +
          '<b class="cu-arc-name">' + esc(m.t[lang]) + '</b>' +
          '<div class="cu-arc-hud" aria-live="off"></div>' +
          '<button type="button" class="cu-arc-ib" data-arc="mute" aria-pressed="' + muted + '"></button>' +
          '<button type="button" class="cu-arc-ib" data-arc="pause" aria-label="' + esc(t.pause) + '" title="' + esc(t.pause) + ' (Échap)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg></button>' +
        '</div>' +
        '<div class="cu-arc-stage"><canvas class="cu-arc-cv" tabindex="0"></canvas><div class="cu-arc-layer" hidden></div><div class="cu-arc-scr" hidden></div></div>' +
      '</div>';
    var runEl = root.querySelector('.cu-arc-run'), stage = root.querySelector('.cu-arc-stage'), cv = stage.querySelector('canvas'), g2 = cv.getContext('2d');
    var W = 960, H = 540, scale = 1, dpr = 1;
    function fit(){
      var fs = d.fullscreenElement === runEl, bar = runEl.querySelector('.cu-arc-bar');
      var bw = stage.clientWidth, mh = fs ? w.innerHeight - (bar ? bar.offsetHeight : 50) - 16 : Math.max(200, w.innerHeight - (w.innerWidth < 900 ? (w.innerHeight < 520 ? 70 : 190) : 210));
      var cw = Math.min(bw, mh * W / H), ch = cw * H / W;
      dpr = Math.min(2, w.devicePixelRatio || 1);
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); scale = cw / W;
      stage.style.setProperty('--ch', ch + 'px');
    }
    fit();
    var ro = null; try{ ro = new ResizeObserver(function(){ fit(); if(R.game && R.paused) draw(); }); ro.observe(stage); }catch(e){ w.addEventListener('resize', fit); }

    var ptr = { x:W / 2, y:H / 2, down:false, inside:false, touch:false, moved:0 }, keys = {}, hit = {};
    function toWorld(e){ var r = cv.getBoundingClientRect(); return { x:(e.clientX - r.left) / r.width * W, y:(e.clientY - r.top) / r.height * H }; }
    cv.addEventListener('pointerdown', function(e){ var p = toWorld(e); ptr.x = p.x; ptr.y = p.y; ptr.down = true; ptr.inside = true; ptr.touch = e.pointerType !== 'mouse'; hit.click = true; try{ cv.setPointerCapture(e.pointerId); }catch(er){} cv.focus({ preventScroll:true }); e.preventDefault(); });
    cv.addEventListener('pointermove', function(e){ var p = toWorld(e); ptr.x = p.x; ptr.y = p.y; ptr.inside = true; ptr.touch = e.pointerType !== 'mouse'; });
    cv.addEventListener('pointerup', function(){ ptr.down = false; hit.release = true; });
    cv.addEventListener('pointercancel', function(){ ptr.down = false; });
    cv.addEventListener('pointerleave', function(){ if(!ptr.down) ptr.inside = false; });
    cv.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    function onKey(e){
      if(!R || !root.isConnected) return;
      var k = e.code || e.key, dn = e.type === 'keydown';
      if(/^(Arrow|Space)/.test(k) && dn && R.state === 'play') e.preventDefault();
      if(dn && (k === 'Escape' || k === 'KeyP')){ if(R.state === 'play'){ pause(); e.preventDefault(); } else if(R.state === 'pause'){ resume(); e.preventDefault(); } return; }
      if(dn && e.target && e.target.tagName === 'BUTTON' && (k === 'Enter' || k === 'NumpadEnter' || k === 'Space')) return;   // le bouton fait déjà l'action
      if(dn && ((k === 'Enter' || k === 'NumpadEnter') && (R.state === 'intro' || R.state === 'end') || (k === 'KeyR' && R.state === 'end'))){ e.preventDefault(); loadGame(g).then(function(){ if(run === R) begin(); }); return; }
      if(dn && !keys[k]) hit[k] = true;
      keys[k] = dn;
    }
    w.addEventListener('keydown', onKey); w.addEventListener('keyup', onKey);
    function onBlur(){ if(R && R.state === 'play') pause(); }
    function onFs(){ setTimeout(fit, 60); if(!d.fullscreenElement && R && R.state === 'play') pause(); }
    d.addEventListener('fullscreenchange', onFs);
    function onVis(){ if(d.hidden) onBlur(); }
    w.addEventListener('blur', onBlur); d.addEventListener('visibilitychange', onVis);

    var hudEl = root.querySelector('.cu-arc-hud'), scr = root.querySelector('.cu-arc-scr'), layer = root.querySelector('.cu-arc-layer');
    var api = {
      W:W, H:H, g:g2, layer:layer, lang:lang, col:palette(), ptr:ptr, keys:keys, reduced:reduced,
      pressed:function(k){ if(hit[k]){ hit[k] = false; return true; } return false; },
      font:function(px, kind, weight){ var c = api.col; return (weight || (kind === 'mono' ? 500 : 700)) + ' ' + px + 'px ' + (kind === 'mono' ? c.mono : kind === 'body' ? c.body : c.hud); },
      hud:function(items){ var h = items.map(function(it){ return '<span class="cu-arc-hi' + (it.tone ? ' is-' + it.tone : '') + '"><small>' + esc(it.k) + '</small><b>' + esc(it.v) + '</b></span>'; }).join(''); if(hudEl.__h !== h){ hudEl.__h = h; hudEl.innerHTML = h; } },
      sfx:sfx,
      end:function(score, stats){ finish(score, stats || []); },
      rnd:function(a, b){ return a + Math.random() * (b - a); }
    };
    var R = run = { g:g, root:root, state:'intro', paused:true, game:null, raf:0, last:0, api:api, fit:fit,
      destroy:function(){ cancelAnimationFrame(R.raf); w.removeEventListener('keydown', onKey); w.removeEventListener('keyup', onKey); w.removeEventListener('blur', onBlur); d.removeEventListener('fullscreenchange', onFs); if(d.fullscreenElement === runEl) try{ d.exitFullscreen(); }catch(e){} d.removeEventListener('visibilitychange', onVis); if(ro) ro.disconnect(); if(R.game && R.game.destroy) try{ R.game.destroy(); }catch(e){} } };
    paintMute();

    function draw(){ if(R.game && R.game.dom) return; g2.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); if(R.game) try{ R.game.draw(); }catch(e){ console.error(e); } }
    function frame(ts){
      if(run !== R) return;
      R.raf = requestAnimationFrame(frame);
      if(R.state !== 'play') return;
      var dt = Math.min(1 / 30, ((ts - (R.last || ts)) / 1000) || 0); R.last = ts;
      try{ R.game.update(dt); }catch(e){ console.error(e); }
      for(var hk in hit) hit[hk] = false;   // clics / touches non lus pendant cette image : oubliés
      // jeux au tour par tour (fps:30) : image redessinée moins souvent
      if(R.state === 'play' && (!R.game.fps || ts - (R.lastDraw || 0) >= 1000 / R.game.fps - 2)){ R.lastDraw = ts; draw(); }
    }
    function screen(html){ scr.innerHTML = html; scr.hidden = !html; }
    function intro(){
      var m2 = META[g], c = m2.ctl[lang], b = bestOf(g);
      R.state = 'intro';
      screen('<div class="cu-arc-card-s is-intro"><span class="cu-arc-role">' + esc(m2.role[lang]) + ' · ' + esc(m2.dur) + '</span><h2>' + esc(m2.t[lang]) + '</h2><p>' + esc(m2.s[lang]) + '</p>' +
        '<div class="cu-arc-ctl"><small>' + esc(t.ctl) + '</small>' + c.map(function(x){ return '<div><kbd>' + esc(x[0]) + '</kbd><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' +
        (coarse() && w.innerHeight > w.innerWidth && !m2.dom ? '<p class="cu-arc-rot">⟲ ' + esc(t.rot) + '</p>' : '') +
        (b ? '<div class="cu-arc-mini"><small>' + esc(t.best) + '</small><b>' + fmt(b) + '</b></div>' : '') +
        '<button type="button" class="btn-primary" data-arc="go">▶ ' + esc(t.go) + '</button><em class="cu-arc-keys">' + esc(t.keys) + '</em></div>');
      setTimeout(function(){ var bt = scr.querySelector('[data-arc="go"]'); if(bt) bt.focus({ preventScroll:true }); }, 30);
    }
    function begin(){
      if(R.game && R.game.destroy) try{ R.game.destroy(); }catch(e){}
      api.col = palette();
      layer.innerHTML = '';
      try{ R.game = w.CUGames[g](api); }catch(e){ console.error(e); return; }
      // jeu en HTML (Contrats) : pas de canvas, la scène suit la largeur de la page (lisible sur téléphone)
      stage.classList.toggle('is-dom', !!R.game.dom); layer.hidden = !R.game.dom;
      R.state = 'play'; R.paused = false; R.last = 0; screen(''); sfx('jump');
      // téléphone tenu en portrait : plein écran + paysage quand le navigateur le permet (Android) ; sinon la consigne de l'écran d'accueil suffit
      if(!R.game.dom && coarse() && w.innerHeight > w.innerWidth && runEl.requestFullscreen && !d.fullscreenElement){
        runEl.requestFullscreen({ navigationUI:'hide' }).then(function(){ try{ return screen0().lock('landscape'); }catch(e){} }).catch(function(){});
      }
      for(var k in keys) keys[k] = false;
      cv.focus({ preventScroll:true });
      if(R.game.start) R.game.start();
    }
    function pause(){
      if(R.state !== 'play') return;
      R.state = 'pause'; R.paused = true;
      screen('<div class="cu-arc-card-s is-pause"><h2>' + esc(t.paused) + '</h2><div class="cu-arc-acts"><button type="button" class="btn-primary" data-arc="resume">▶ ' + esc(t.resume) + '</button><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.quit) + '</button></div></div>');
      setTimeout(function(){ var bt = scr.querySelector('[data-arc="resume"]'); if(bt) bt.focus({ preventScroll:true }); }, 30);
    }
    function resume(){ if(R.state !== 'pause') return; R.state = 'play'; R.paused = false; R.last = 0; screen(''); cv.focus({ preventScroll:true }); }
    async function finish(score, stats){
      if(R.state !== 'play') return;
      R.state = 'end'; R.paused = true; draw();
      score = Math.max(0, Math.round(score));
      var prev = bestOf(g), rec = score > prev && score > 0;
      if(rec) setBest(g, score);
      sfx(rec ? 'best' : 'end');
      screen('<div class="cu-arc-card-s is-end"><span class="cu-arc-role">' + esc(t.over) + '</span>' + (rec ? '<span class="cu-arc-rec">★ ' + esc(t.newBest) + '</span>' : '') +
        '<div class="cu-arc-big"><b data-to="' + score + '">' + (reduced ? fmt(score) : '0') + '</b><small>' + esc(t.score_s) + '</small></div>' +
        '<dl class="cu-arc-stats">' + stats.map(function(s){ return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '<div><dt>' + esc(t.best) + '</dt><dd>' + fmt(Math.max(prev, score)) + '</dd></div></dl>' +
        '<p class="cu-arc-rk">' + esc(me() ? (client() && !boardOff ? t.saving : '') : t.login) + '</p>' +
        '<div class="cu-arc-acts"><button type="button" class="btn-primary" data-arc="go">↻ ' + esc(t.again) + '</button><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div></div>');
      countUp(scr.querySelector('.cu-arc-big b'));
      setTimeout(function(){ var bt = scr.querySelector('[data-arc="go"]'); if(bt) bt.focus({ preventScroll:true }); }, 30);
      if(me()){
        var r = await submit(g, score), p = scr.querySelector('.cu-arc-rk');
        if(p && R.state === 'end') p.textContent = r && r.rank ? (r.rank === 1 ? t.rank1 : t.rank.replace('{n}', r.rank)) : '';
      }
    }
    R.pause = pause; R.resume = resume; R.begin = begin;
    R.raf = requestAnimationFrame(frame);
    // le jeu est chargé à la demande ; l'écran d'accueil du jeu s'affiche tout de suite
    intro();
    loadGame(g).catch(function(){});
    return R;
  }
  function coarse(){ try{ return w.matchMedia('(pointer: coarse)').matches; }catch(e){ return false; } }
  function screen0(){ return w.screen && w.screen.orientation; }
  function stopRun(){ if(run){ var r = run; run = null; r.destroy(); } }
  function paintMute(){
    if(!run) return; var b = run.root.querySelector('[data-arc="mute"]'), t = T(); if(!b) return;
    b.setAttribute('aria-pressed', muted ? 'true' : 'false'); b.title = muted ? t.unmute : t.mute; b.setAttribute('aria-label', b.title);
    b.innerHTML = muted ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="m16 9.5 5 5m0-5-5 5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  }
  function countUp(el){
    if(!el || reduced) return; var to = +el.getAttribute('data-to') || 0, t0 = performance.now(), dur = 700;
    (function f(now){ var k = Math.min(1, (now - t0) / dur); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if(k < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  }
  var loading = {};
  function loadGame(g){
    w.CUGames = w.CUGames || {};
    if(w.CUGames[g]) return Promise.resolve();
    if(loading[g]) return loading[g];
    return (loading[g] = new Promise(function(res, rej){ var s = d.createElement('script'); s.src = '/cu-game-' + g + '.js?v=' + V; s.onload = res; s.onerror = rej; d.head.appendChild(s); }));
  }

  /* ---------- aperçus vectoriels des cartes (animés en CSS, figés en mouvement réduit) ---------- */
  var VIS = {
    soute:'<svg viewBox="0 0 320 150" aria-hidden="true"><g class="v-grid"><path d="M0 30h320M0 75h320M0 120h320M60 0v150M140 0v150M220 0v150M300 0v150"/></g>' +
      '<g class="v-hold"><path d="M20 150V112h72v38"/><path d="M28 120h56" class="v-dash"/></g>' +
      '<path class="v-beam" d="M168 40 L232 92 L250 74 Z"/><g class="v-ship"><path d="M150 32l22 8-22 8-6-8z"/></g>' +
      '<g class="v-crate c1"><rect x="230" y="70" width="26" height="26"/><path d="M230 83h26M243 70v26"/></g><g class="v-crate c2"><rect x="270" y="24" width="18" height="18"/><path d="M270 33h18"/></g><g class="v-crate c3"><rect x="112" y="96" width="14" height="14"/></g></svg>',
    pyro:'<svg viewBox="0 0 320 150" aria-hidden="true"><g class="v-stars"><circle cx="30" cy="20" r="1"/><circle cx="90" cy="120" r="1"/><circle cx="200" cy="30" r="1.2"/><circle cx="280" cy="110" r="1"/><circle cx="150" cy="60" r=".8"/><circle cx="250" cy="70" r=".8"/></g>' +
      '<g class="v-me"><path d="M120 80l-22 10 4-10-4-10z"/></g><path class="v-shot s1" d="M126 80h18"/><path class="v-shot s2" d="M170 66h16"/>' +
      '<g class="v-foe f1"><path d="M240 50l16-8-6 8 6 8z"/></g><g class="v-foe f2"><path d="M262 100l16-8-6 8 6 8z"/></g><g class="v-boom"><circle cx="214" cy="74" r="10"/><path d="M214 58v-6M230 74h6M214 90v6M198 74h-6"/></g></svg>',
    contrats:'<svg viewBox="0 0 320 150" aria-hidden="true"><g class="v-orb"><ellipse cx="160" cy="76" rx="130" ry="52"/><ellipse cx="160" cy="76" rx="80" ry="30"/></g><circle class="v-sun" cx="160" cy="76" r="6"/>' +
      '<path class="v-route" d="M42 60 C 90 20, 150 30, 210 48 S 280 110, 260 120"/><g class="v-node"><circle cx="42" cy="60" r="5"/><circle cx="210" cy="48" r="5"/><circle cx="260" cy="120" r="5"/><circle cx="110" cy="118" r="4"/></g>' +
      '<g class="v-pkg"><rect x="203" y="30" width="14" height="10"/></g><circle class="v-ship2" cx="0" cy="0" r="3.5"/></svg>'
  };

  /* ---------- page ---------- */
  var page = null, tab = lsGet('cu-arc-tab', 'soute');
  function lobby(){
    stopRun();
    if(!page) return;
    var t = T(), lang = L();
    page.innerHTML =
      '<header class="cu-arc-head"><div class="cu-arc-hc"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div><h1 class="cu-arc-h1">' + esc(t.h) + ' <span>' + esc(t.hs) + '</span></h1><p>' + esc(t.l) + '</p></div>' +
        '<div class="cu-arc-wk"><small>' + esc(t.board) + '</small><b>' + esc(t.reset.replace('{t}', resetIn())) + '</b></div></header>' +
      '<div class="cu-arc-grid">' + GAMES.map(function(g, i){
        var m = META[g];
        return '<article class="cu-arc-gc" data-g="' + g + '" style="--i:' + i + '">' +
          '<button type="button" class="cu-arc-vis" data-arc="play" data-g="' + g + '" aria-label="' + esc(t.play + ' · ' + m.t[lang]) + '">' + VIS[g] + '<span class="cu-arc-play" aria-hidden="true">▶</span></button>' +
          '<div class="cu-arc-gb"><div class="cu-arc-tg"><span class="cu-arc-role">' + esc(m.role[lang]) + '</span><span class="cu-arc-dur">' + esc(m.dur) + '</span></div>' +
            '<h2>' + esc(m.t[lang]) + '</h2><p>' + esc(m.s[lang]) + '</p>' +
            '<dl class="cu-arc-st"><div><dt>' + esc(t.best) + '</dt><dd data-best="' + g + '">' + (bestOf(g) ? fmt(bestOf(g)) : '<span class="muted">' + esc(t.noneMe) + '</span>') + '</dd></div>' +
              '<div><dt>' + esc(t.top) + '</dt><dd data-top="' + g + '"><span class="muted">—</span></dd></div></dl>' +
            '<button type="button" class="btn-primary btn-sm cu-arc-go" data-arc="play" data-g="' + g + '">' + esc(t.play) + ' ›</button></div></article>';
      }).join('') + '</div>' +
      '<section class="cu-arc-board"><header class="cu-arc-bh"><div><h2>' + esc(t.board) + '</h2><p>' + esc(t.boardS) + '</p></div>' +
        '<div class="cu-arc-seg" role="tablist">' + GAMES.map(function(g){ return '<button type="button" role="tab" data-arc="tab" data-g="' + g + '" aria-selected="' + (g === tab) + '">' + esc(META[g].t[lang]) + '</button>'; }).join('') + '</div></header>' +
        '<div class="cu-arc-list" id="cuArcList"><div class="cu-arc-load"><i></i><i></i><i></i></div></div></section>';
    GAMES.forEach(function(g){ loadBoard(g).then(function(v){ paintCard(g, v); if(g === tab) paintBoard(); }); });
  }
  function paintCard(g, v){
    if(!page) return; var t = T();
    var top = v && v.top && v.top[0], el = page.querySelector('[data-top="' + g + '"]'), be = page.querySelector('[data-best="' + g + '"]');
    if(el) el.innerHTML = top ? esc(top.name) + ' <b>' + fmt(top.score) + '</b>' : '<span class="muted">' + esc(v ? t.none : '—') + '</span>';
    var mine = Math.max(bestOf(g), (v && v.me && v.me.score) || 0);
    if(be && mine) be.innerHTML = fmt(mine) + (v && v.me ? ' <small>#' + v.me.rank + '</small>' : '');
  }
  function paintBoard(){
    var box = page && page.querySelector('#cuArcList'); if(!box) return;
    var t = T(), c = BOARD[tab], v = c && c.v, mine = me();
    if(!c){ box.innerHTML = '<div class="cu-arc-load"><i></i><i></i><i></i></div>'; return; }
    if(!v){ box.innerHTML = '<p class="cu-arc-empty">' + esc(t.boardOff) + '</p>'; return; }
    var top = v.top || [];
    if(!top.length){ box.innerHTML = '<div class="cu-arc-empty"><p>' + esc(t.boardNone) + '</p><button type="button" class="btn-secondary btn-sm" data-arc="play" data-g="' + tab + '">' + esc(t.play) + ' ›</button></div>'; return; }
    var max = top[0].score || 1, inTop = top.some(function(p){ return p.id === mine; });
    box.innerHTML = '<ol class="cu-arc-rows">' + top.map(function(p, i){
      return '<li class="cu-arc-row' + (p.id === mine ? ' is-me' : '') + (p.rank <= 3 ? ' r' + p.rank : '') + '" style="--i:' + i + ';--w:' + Math.max(4, Math.round(p.score / max * 100)) + '%">' +
        '<span class="r">' + p.rank + '</span><span class="av">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" loading="lazy">' : esc((p.name || '?').charAt(0).toUpperCase())) + '</span>' +
        '<span class="n">' + esc(p.name) + (p.id === mine ? ' <em>' + esc(t.me) + '</em>' : '') + '</span><span class="s">' + fmt(p.score) + '</span><i class="bar" aria-hidden="true"></i></li>';
    }).join('') + (mine && v.me && !inTop ? '<li class="cu-arc-row is-me is-sticky"><span class="r">' + v.me.rank + '</span><span class="av">★</span><span class="n">' + esc(t.me) + '</span><span class="s">' + fmt(v.me.score) + '</span></li>' : '') + '</ol>' +
      '<p class="cu-arc-tot">' + esc(v.total > 1 ? t.players.replace('{n}', v.total) : t.player) + '</p>';
  }

  function onClick(e){
    var b = e.target.closest('[data-arc]'); if(!b || !page || !page.contains(b)) return;
    var a = b.getAttribute('data-arc'), g = b.getAttribute('data-g');
    if(a === 'play'){ play(g); return; }
    if(a === 'tab'){ tab = g; lsSet('cu-arc-tab', g); page.querySelectorAll('[data-arc="tab"]').forEach(function(x){ x.setAttribute('aria-selected', x.getAttribute('data-g') === g); }); paintBoard(); loadBoard(g).then(paintBoard); return; }
    if(a === 'lobby'){ lobby(); try{ w.scrollTo({ top:0 }); }catch(er){} return; }
    if(!run) return;
    if(a === 'go'){ loadGame(run.g).then(function(){ if(run) run.begin(); }); return; }
    if(a === 'pause'){ if(run.state === 'play') run.pause(); else if(run.state === 'pause') run.resume(); return; }
    if(a === 'resume'){ run.resume(); return; }
    if(a === 'mute'){ muted = !muted; lsSet('cu-arc-mute', muted ? '1' : ''); paintMute(); if(!muted) sfx('tick'); return; }
  }
  function play(g){
    if(META[g] === undefined || !page) return;
    startRun(g, page);
    try{ var r = page.getBoundingClientRect(); if(r.top < 0 || r.top > 120) w.scrollTo({ top:Math.max(0, w.scrollY + r.top - 90), behavior:reduced ? 'auto' : 'smooth' }); }catch(e){}
  }

  function ready(fn){ if(window.CU && window.CU.register) fn(); else setTimeout(function(){ ready(fn); }, 120); }
  ready(function(){
    var anchor = d.getElementById('view-client-dash'); if(!anchor) return;
    page = d.createElement('div'); page.id = 'cuArcPage'; page.className = 'cu-page cu-arc'; page.hidden = true;
    anchor.parentNode.insertBefore(page, anchor);
    page.addEventListener('click', onClick);
    // page quittée (autre onglet du site) : la partie se met en pause
    try{ new MutationObserver(function(){ if(page.hidden && run && run.state === 'play') run.pause(); }).observe(page, { attributes:true, attributeFilter:['hidden'] }); }catch(e){}
    window.CU.register('arcade', {
      el:function(){ return page; },
      onShow:function(){ if(!run || page.__lang !== L()){ page.__lang = L(); lobby(); } else if(run) run.fit(); }
    });
    var orig = window.setLang;
    if(typeof orig === 'function') window.setLang = function(){ var r = orig.apply(this, arguments); page.__lang = null; if(!page.hidden && !(run && run.state === 'play')) { page.__lang = L(); lobby(); } return r; };
    // lien direct : /?tab=arcade ou #arcade
    try{ if(/[?&]tab=arcade\b/.test(location.search) || location.hash === '#arcade') setTimeout(function(){ window.CU.go('arcade'); }, 600); }catch(e){}
  });

  w.CUArcade = { open:function(g){ if(window.CU) window.CU.go('arcade'); if(g) setTimeout(function(){ play(g); }, 200); }, palette:palette, sfx:sfx };
})();
