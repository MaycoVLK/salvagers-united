/* =====================================================================
   COURIERS UNITED · Arcade de bord (window.CUArcade) — site, sur ordinateur uniquement (pour l'instant)
   - page « maison » discrète (coin « Hors service » de la barre latérale), jamais dans la navigation principale ;
   - 3 jeux chargés à la demande (cu-game-*.js) : rien n'est téléchargé tant que le joueur ne lance pas une partie ;
   - moteur commun : canvas 960×540 mis à l'échelle, boucle limitée à 60 i/s, pause automatique (onglet caché, fenêtre
     quittée, page quittée), clavier + souris, petits sons synthétisés (aucun fichier) ;
   - couleurs lues dans le thème du site (--accent, --ok, --danger…) : les jeux suivent la DA et les thèmes ;
   - vaisseaux vectoriels communs (Drake Ironclad Assault, Anvil F7A Hornet Mk II) : api.ship('ironclad' | 'hornet', options) ;
   - classement de la semaine : 1 écriture seulement quand le joueur bat son record (RPC arcade_submit), lecture arcade_board ;
   - duels en direct (Soute) : l'invitation arrive dans la messagerie (RPC arcade_duel_invite), la partie passe par un canal
     temps réel Supabase (présence + diffusion, aucune écriture pendant le jeu), même graine pour les deux joueurs.
   API des jeux : window.CUGames[clé] = function(api){ return { update(dt), draw(), start?(), destroy?() } }
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var GAMES = ['soute', 'pyro', 'assaut'];
  var V = '6';
  var META = {
    soute:{ duel:true, role:{ fr:'Coursier', en:'Courier' }, t:{ fr:'Soute', en:'Cargo Hold' }, dur:'90 s',
      s:{ fr:'Une cargaison s\'est éparpillée dans le vide. Les caisses dérivent par le haut et le bas : attrape-les au faisceau tracteur de ton Ironclad Assault et dépose-les dans sa soute, toit ouvert. En solo ou en duel face à un autre joueur.',
          en:'A cargo load drifted into the void. Crates drift in from top and bottom: grab them with your Ironclad Assault\'s tractor beam and drop them in its open-roof hold. Solo or head-to-head against another player.' },
      ctl:{ fr:[['Souris', 'viser'], ['Clic maintenu', 'faisceau tracteur'], ['Relâcher dans la soute', 'livrer (on peut lancer)'], ['En duel', 'le premier en surchauffe lâche la caisse']], en:[['Mouse', 'aim'], ['Hold click', 'tractor beam'], ['Release in the hold', 'deliver (you can throw)'], ['In a duel', 'first to overheat lets go']] } },
    assaut:{ crew:true, music:true, role:{ fr:'Escouade', en:'Squad' }, t:{ fr:'Assaut au sol', en:'Ground Assault' }, dur:{ fr:'sans fin', en:'endless' },
      s:{ fr:'Un char contre les Nine Tails sur une lune de Pyro : fantassins et bunkers au sol, chasseurs et barges dans le ciel. Seul ou jusqu\'à 4 dans le même char : pilote, anti-aérien, tourelle lourde, AA arrière.',
          en:'One tank against the Nine Tails on a Pyro moon: infantry and bunkers on the ground, fighters and dropships in the sky. Solo or up to 4 in the same tank: driver, anti-air, heavy turret, rear AA.' },
      ctl:{ fr:[['A / D · Q / D · flèches', 'avancer, reculer'], ['Souris + clic gauche', 'canon principal'], ['Clic droit / Maj', 'flak anti-aérienne (seul)'], ['1 · 2 · 3', 'énergie : moteurs, armes, boucliers']],
            en:[['A / D · arrows', 'drive forward, back'], ['Mouse + left click', 'main cannon'], ['Right click / Shift', 'anti-air flak (solo)'], ['1 · 2 · 3', 'power: engines, weapons, shields']] } },
    pyro:{ role:{ fr:'Escorte', en:'Escort' }, t:{ fr:'Embuscade dans Pyro', en:'Pyro Ambush' }, dur:{ fr:'sans fin', en:'endless' },
      s:{ fr:'Des pirates arrachent un Ironclad Assault à son saut quantique. Aux commandes de ton F7A Hornet Mk II, escorte-le le plus loin possible. Ramasse les bonus laissés par les épaves.',
          en:'Pirates rip an Ironclad Assault out of quantum. In your F7A Hornet Mk II, escort it as far as you can. Grab the power-ups left in the wrecks.' },
      ctl:{ fr:[['ZQSD / WASD / flèches', 'piloter'], ['Souris', 'viser'], ['Clic / espace', 'tirer'], ['Bonus', 'passe dessus']], en:[['WASD / arrows', 'fly'], ['Mouse', 'aim'], ['Click / space', 'fire'], ['Power-ups', 'fly over them']] } }
  };
  var TX = {
    fr:{ k:'Hors service', h:'Arcade', hs:'de bord', l:'Trois jeux pour passer le temps pendant les trajets quantum, dont un à jouer jusqu\'à 4 dans le même char. Classement de la semaine (remis à zéro chaque lundi) et de tous les temps.',
      reset:'Remise à zéro dans {t}', play:'Jouer', solo:'Mode solo', soloS:'90 s pour battre ton record', soloC:'Pilote et artilleur à la fois', mVs:'Mode versus', mVsS:'Défie un joueur en direct', best:'Ton record', top:'N°1 de la semaine', none:'Place libre', noneMe:'Pas encore joué',
      board:'Classement de la semaine', boardT:'Classement', boardS:'Le meilleur score de chaque joueur, du lundi au dimanche.', boardSA:'Le meilleur score de chaque joueur depuis l\'ouverture de l\'arcade.', perW:'Semaine', perA:'Tous les temps', boardNone:'Personne n\'a encore joué à ce jeu cette semaine. La première place est libre.', boardNoneA:'Personne n\'a encore joué à ce jeu. La première place est libre.',
      boardOff:'Le classement arrive bientôt. Tes records sont gardés sur cet appareil.', me:'Toi', back:'Arcade', pause:'Pause', resume:'Reprendre', quit:'Quitter', mute:'Couper les sons', unmute:'Remettre les sons',
      go:'Lancer la partie', ctl:'Commandes', paused:'En pause', over:'Fin de partie', score:'Score', again:'Rejouer', toLobby:'Retour à l\'arcade', newBest:'Nouveau record !',
      rank:'{n}e du classement cette semaine', rank1:'1er du classement cette semaine', rankA:'{n}e de tous les temps', rankA1:'1er de tous les temps', login:'Connecte-toi pour entrer au classement.', saving:'Envoi du score…',
      keys:'Entrée pour lancer · Échap pour la pause', keysO:'Entrée pour lancer · P pour la pause · Échap pour revenir au jeu (la partie se met en pause)', d:'j', hr:'h', mn:'min', score_s:'pts', players:'{n} joueurs', player:'1 joueur', crews:'{n} équipages', crew1:'1 équipage',
      desk:'L\'arcade se joue sur ordinateur', deskS:'Les jeux demandent une souris et un clavier : ouvre Couriers United sur ton PC pour jouer. Le classement de la semaine reste consultable ici.',
      duel:'Défier un joueur', duelT:'Duel · Soute', duelS:'Vos deux Ironclad face à face, les mêmes caisses à vous disputer, en direct. Ton adversaire reçoit le défi dans sa messagerie.', who:'Qui veux-tu défier ?', whoPh:'Pseudo RSI ou Discord…',
      send:'Envoyer le défi', cancel:'Annuler', noOne:'Aucun joueur trouvé.', needLogin:'Connecte-toi pour défier un joueur.',
      sent:'Défi envoyé à {n}', wait:'Il le reçoit dans sa messagerie. La partie démarre dès qu\'il le relève.', waitHost:'Connexion à la salle de {n}…', hostGone:'{n} n\'est plus dans la salle de duel.',
      hostGoneS:'Renvoie-lui un défi : il le recevra dans sa messagerie.', reInvite:'Lui renvoyer un défi', ready:'prêt', waiting:'en attente', you:'Toi',
      vs:'VS {n}', count:'Mêmes caisses, un faisceau chacun', win:'Victoire', lose:'Défaite', draw:'Égalité', oppWait:'En attente du score de {n}…', oppLeft:'{n} a quitté le duel.',
      rematch:'Revanche', declined:'{n} a refusé le défi.', errors:{ blocked:'Impossible de défier ce joueur.', too_many:'Trop de défis envoyés : attends quelques minutes.', expired:'Ce défi a expiré.', closed:'Ce défi est terminé.', generic:'Le défi n\'a pas pu être envoyé.' },
      msgIn:'{n} te défie à Soute', msgOut:'Tu as défié {n} à Soute', msgS:'Arcade de bord · duel en direct, 90 s', msgOk:'{n} a relevé ton défi', msgAcc:'Tu as relevé le défi de {n}', msgOkS:'Rejoins la salle de duel : la partie démarre dès que vous y êtes tous les deux.',
      accept:'Relever le défi', refuse:'Refuser', join:'Rejoindre la salle', stPend:'En attente de sa réponse', stDecl:'Défi refusé', stExp:'Défi expiré', stDone:'Résultat : {a} – {b}', stDesk:'À jouer sur ordinateur.', later:'Plus tard', prev:'Défi Arcade', crewT:'Équipage · Assaut au sol', crewRoles:['Pilote', 'Artilleur AA', 'Tourelle lourde', 'AA arrière'], seatHeavy:'char lourd, dès 3', free:'Libre', invite:'Inviter', p2p:'direct', relay:'relais', crewGone:'{n} a quitté l\'équipage.', crewHost:'Ton équipage', crewHostS:'Invite jusqu\'à 3 joueurs : ils reçoivent l\'invitation dans leur messagerie et peuvent monter à bord même en pleine partie. Tu peux aussi partir seul et les attendre en route.', crewWait:'Équipage de {n}', crewWaitS:'Tu es à bord. La mission démarre dès que le pilote la lance.', crewMult:'{n} à bord · bonus d\'équipage ×{m}', crewGo:'Lancer la mission', crewAgainWait:'En attente du pilote…', crewRank:'{n}e du classement {s} cette semaine', crewRank1:'1er du classement {s} cette semaine', sizes:['solo', 'duo', 'à 3', 'à 4'], crewSent:'Invitation envoyée à {n}', mCrew:'Mode équipage', mCrewS:'Jusqu\'à 4 dans le même char', crewInvT:'Inviter dans ton équipage', crewInvS:'Il reçoit l\'invitation dans sa messagerie (site ou overlay) et monte à bord dès qu\'il l\'accepte, même en pleine partie.', crewSend:'Envoyer l\'invitation', msgCrewIn:'{n} t\'invite dans son équipage', msgCrewOut:'Tu as invité {n} dans ton équipage', msgCrewS:'Assaut au sol · jusqu\'à 4 dans le même char', joinCrew:'Monter à bord', stCrewExp:'Invitation expirée', prevCrew:'Invitation d\'équipage', size:['Solo', 'Duo', 'À 3', 'À 4'], boardSC:'Le meilleur score de chaque équipage, du lundi au dimanche.', boardSCA:'Le meilleur score de chaque équipage depuis l\'ouverture de l\'arcade.' },
    en:{ k:'Off duty', h:'Onboard', hs:'arcade', l:'Three games to kill time during quantum travel, one of them for up to 4 players in the same tank. Weekly leaderboard (resets every Monday) and all-time leaderboard.',
      reset:'Resets in {t}', play:'Play', solo:'Solo mode', soloS:'90 s to beat your best', soloC:'Driver and gunner at once', mVs:'Versus mode', mVsS:'Challenge a player, live', best:'Your best', top:'This week\'s #1', none:'Up for grabs', noneMe:'Not played yet',
      board:'This week\'s leaderboard', boardT:'Leaderboard', boardS:'Each player\'s best score, Monday to Sunday.', boardSA:'Each player\'s best score since the arcade opened.', perW:'This week', perA:'All time', boardNone:'Nobody has played this game this week. First place is up for grabs.', boardNoneA:'Nobody has played this game yet. First place is up for grabs.',
      boardOff:'The leaderboard is coming soon. Your records are kept on this device.', me:'You', back:'Arcade', pause:'Pause', resume:'Resume', quit:'Quit', mute:'Mute sounds', unmute:'Unmute sounds',
      go:'Start the run', ctl:'Controls', paused:'Paused', over:'Game over', score:'Score', again:'Play again', toLobby:'Back to the arcade', newBest:'New record!',
      rank:'#{n} on this week\'s leaderboard', rank1:'#1 on this week\'s leaderboard', rankA:'#{n} all time', rankA1:'#1 all time', login:'Sign in to enter the leaderboard.', saving:'Sending score…',
      keys:'Enter to start · Esc to pause', keysO:'Enter to start · P to pause · Esc to go back to the game (the run pauses)', d:'d', hr:'h', mn:'min', score_s:'pts', players:'{n} players', player:'1 player', crews:'{n} crews', crew1:'1 crew',
      desk:'The arcade is played on a computer', deskS:'The games need a mouse and keyboard: open Couriers United on your PC to play. You can still check this week\'s leaderboard here.',
      duel:'Challenge a player', duelT:'Duel · Cargo Hold', duelS:'Your two Ironclads face to face, the same crates to fight over, live. Your opponent gets the challenge in their messages.', who:'Who do you want to challenge?', whoPh:'RSI or Discord name…',
      send:'Send the challenge', cancel:'Cancel', noOne:'No player found.', needLogin:'Sign in to challenge a player.',
      sent:'Challenge sent to {n}', wait:'They get it in their messages. The match starts as soon as they accept.', waitHost:'Joining {n}\'s room…', hostGone:'{n} is no longer in the duel room.',
      hostGoneS:'Send them a challenge back: they will get it in their messages.', reInvite:'Challenge them back', ready:'ready', waiting:'waiting', you:'You',
      vs:'VS {n}', count:'Same crates, one beam each', win:'Victory', lose:'Defeat', draw:'Draw', oppWait:'Waiting for {n}\'s score…', oppLeft:'{n} left the duel.',
      rematch:'Rematch', declined:'{n} declined the challenge.', errors:{ blocked:'You can\'t challenge this player.', too_many:'Too many challenges sent: wait a few minutes.', expired:'This challenge has expired.', closed:'This challenge is over.', generic:'The challenge could not be sent.' },
      msgIn:'{n} challenges you to Cargo Hold', msgOut:'You challenged {n} to Cargo Hold', msgS:'Onboard arcade · live duel, 90 s', msgOk:'{n} accepted your challenge', msgAcc:'You accepted {n}\'s challenge', msgOkS:'Join the duel room: the match starts as soon as you are both in.',
      accept:'Accept the challenge', refuse:'Decline', join:'Join the room', stPend:'Waiting for their answer', stDecl:'Challenge declined', stExp:'Challenge expired', stDone:'Result: {a} – {b}', stDesk:'Play it on a computer.', later:'Later', prev:'Arcade challenge', crewT:'Crew · Ground Assault', crewRoles:['Driver', 'AA gunner', 'Heavy turret', 'Rear AA'], seatHeavy:'heavy tank, 3+', free:'Open', invite:'Invite', p2p:'direct', relay:'relay', crewGone:'{n} left the crew.', crewHost:'Your crew', crewHostS:'Invite up to 3 players: they get the invite in their messages and can climb aboard even mid-run. You can also roll out alone and pick them up on the way.', crewWait:'{n}\'s crew', crewWaitS:'You are aboard. The mission starts as soon as the driver launches it.', crewMult:'{n} aboard · crew bonus ×{m}', crewGo:'Launch the mission', crewAgainWait:'Waiting for the driver…', crewRank:'#{n} on this week\'s {s} leaderboard', crewRank1:'#1 on this week\'s {s} leaderboard', sizes:['solo', 'duo', '3-player', '4-player'], crewSent:'Invite sent to {n}', mCrew:'Crew mode', mCrewS:'Up to 4 in the same tank', crewInvT:'Invite to your crew', crewInvS:'They get the invite in their messages (website or overlay) and climb aboard as soon as they accept, even mid-run.', crewSend:'Send the invite', msgCrewIn:'{n} invites you to their crew', msgCrewOut:'You invited {n} to your crew', msgCrewS:'Ground Assault · up to 4 in the same tank', joinCrew:'Climb aboard', stCrewExp:'Invite expired', prevCrew:'Crew invite', size:['Solo', 'Duo', '3', '4'], boardSC:'Each crew\'s best score, Monday to Sunday.', boardSCA:'Each crew\'s best score since the arcade opened.' }
  };
  /* hôte : le site (CU, sb, session, profile, toastShow) par défaut ; l'overlay en jeu passe le sien à CUArcade.mount(el, hôte)
       hôte = { lang(), client(), me(), name(), toast(msg, bad), show() (affiche l'arcade), shown() } */
  var HOST = null;
  function L(){ try{ if(HOST) return HOST.lang(); return window.CU && window.CU.lang ? window.CU.lang() : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function fmt(n){ try{ return new Intl.NumberFormat(L() === 'fr' ? 'fr-FR' : 'en-GB').format(Math.round(n || 0)); }catch(e){ return String(Math.round(n || 0)); } }
  function client(){ try{ if(HOST) return HOST.client(); return typeof sb !== 'undefined' ? sb : null; }catch(e){ return null; } }
  function me(){ try{ if(HOST) return HOST.me(); return typeof session !== 'undefined' && session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function lsGet(k, def){ try{ var v = localStorage.getItem(k); return v == null ? def : v; }catch(e){ return def; } }
  function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
  var reduced = false; try{ reduced = w.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  // ordinateur : écran assez large et un pointeur précis (souris / pavé) — sinon l'arcade n'est pas proposée
  function desktop(){ if(HOST) return true;   // l'overlay tourne sur le PC du joueur, souris + clavier
    try{ return w.innerWidth >= 900 && w.matchMedia('(any-pointer: fine)').matches; }catch(e){ return w.innerWidth >= 900; } }
  // icône « duel » (deux lames croisées) : la police mono n'a pas le glyphe ⚔
  var SW = '<svg class="cu-arc-sw" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4l10 10M20 4L10 14M7 17l-3 3M17 17l3 3M5.5 12.5l6 6M18.5 12.5l-6 6"/></svg>';
  function dur(m){ return typeof m.dur === 'string' ? m.dur : m.dur[L()]; }
  function myName(){ try{ if(HOST && HOST.name) return HOST.name() || ''; var p = typeof profile !== 'undefined' ? profile : null; return (p && (p.rsi_handle || p.discord_username)) || ''; }catch(e){ return ''; } }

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
    var crew = META[g] && META[g].crew;
    try{
      var r = await cl.rpc(crew ? 'arcade_crew_board' : 'arcade_board', { p_game:g });
      if(r.error){ if(/arcade_|function|schema/i.test(r.error.message || '')) boardOff = true; BOARD[g] = { at:Date.now(), v:null }; return null; }
      BOARD[g] = crew ? { at:Date.now(), raw:r.data, v:crewPick(r.data) } : { at:Date.now(), v:r.data }; boardOff = false; return BOARD[g].v;
    }catch(e){ return null; }
  }
  // classement d'équipage : une réponse pour les 4 tailles (solo, duo, à 3, à 4) ; on affiche celle choisie
  var csz = Math.max(1, Math.min(4, +lsGet('cu-arc-csz', '1') || 1));
  function crewPick(raw){ if(!raw) return null; var x = raw['s' + csz] || {}; return { top:(x.week && x.week.top) || [], me:x.week && x.week.me, total:(x.week && x.week.total) || 0, all:x.all || { top:[], me:null, total:0 } }; }
  async function submitCrew(g, score, members){
    var cl = client(); if(!cl || !me() || !members.length) return null;
    try{
      var r = await cl.rpc('arcade_crew_submit', { p_game:g, p_members:members, p_score:Math.round(score) }); if(r.error) return null;
      await loadBoard(g, true);
      return r.data ? { rank:r.data.rank, score:r.data.best, size:r.data.size } : null;
    }catch(e){ return null; }
  }
  async function submit(g, score){
    var cl = client(); if(!cl || !me()) return null;
    if(META[g] && META[g].crew){ var rc = await submitCrew(g, score, [me()]); return rc ? { rank:rc.rank, score:rc.score } : null; }
    // pas d'écriture seulement si le serveur a déjà mieux cette semaine (le record local ne compte pas : il est mis à jour juste avant,
    // et c'est lui qui bloquait l'envoi des nouveaux records)
    var v = BOARD[g] && BOARD[g].v, srv = v && v.me && v.me.score;
    if(srv != null && score <= srv) return { rank:v.me.rank, score:srv, rankAll:v.all && v.all.me ? v.all.me.rank : null };
    try{
      var r = await cl.rpc('arcade_submit', { p_game:g, p_score:Math.round(score) }); if(r.error) return null;
      await loadBoard(g, true);
      return r.data ? { rank:r.data.rank, score:r.data.best, rankAll:r.data.rank_all || null } : null;
    }catch(e){ return null; }
  }

  /* ---------- sons : petits bips synthétisés, aucun fichier ---------- */
  var actx = null, muted = lsGet('cu-arc-mute', '') === '1';
  var SFX = {
    grab:[[520, 780, .07, 'square', .05]], drop:[[300, 180, .09, 'triangle', .07]], score:[[660, 990, .08, 'square', .05], [990, 1320, .1, 'square', .04, .07]],
    shoot:[[900, 300, .05, 'square', .025]], hit:[[180, 90, .12, 'sawtooth', .06]], boom:[[140, 40, .35, 'sawtooth', .09]], hurt:[[220, 110, .2, 'square', .07]],
    tick:[[1200, 1200, .03, 'square', .025]], buy:[[520, 660, .06, 'triangle', .06], [660, 880, .08, 'triangle', .05, .06]], warn:[[440, 440, .12, 'square', .05], [440, 440, .12, 'square', .05, .18]],
    jump:[[200, 900, .35, 'sine', .06]], count:[[660, 660, .09, 'square', .05]], go:[[880, 1320, .18, 'square', .06]], power:[[440, 880, .1, 'triangle', .07], [660, 1320, .14, 'triangle', .06, .08]], missile:[[300, 700, .12, 'sawtooth', .025]], end:[[660, 440, .15, 'triangle', .07], [440, 330, .25, 'triangle', .07, .16]], best:[[523, 523, .1, 'square', .05], [659, 659, .1, 'square', .05, .1], [784, 784, .1, 'square', .05, .2], [1046, 1046, .22, 'square', .05, .3]]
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

  /* ---------- vaisseaux vectoriels communs (DA du site : traits à l'accent, coque sombre, détails en --line-2) ----------
     ironclad(g, C, o) : Drake Ironclad Assault de profil, nez vers la droite, ~300 × 140 (origine au centre).
       o.bay : soute arrière ouverte (rampe baissée, intérieur visible) · o.t : temps (lumières, réacteurs) · o.hurt : 0..1
     hornet(g, C, o) : Anvil F7A Hornet Mk II vu de dessus, nez vers la droite, ~44 × 42. o.col : couleur du trait, o.thr : poussée 0..1 */
  function poly(g, pts){ g.beginPath(); for(var i = 0; i < pts.length; i += 2){ if(i) g.lineTo(pts[i], pts[i + 1]); else g.moveTo(pts[i], pts[i + 1]); } g.closePath(); }
  var SHIPS = {
    ironclad:function(g, C, o){
      o = o || {}; var t = o.t || 0, col = o.col || C.accent;
      g.lineJoin = 'round'; g.lineCap = 'round';
      // réacteurs (arrière) : 2 nacelles + flamme
      var fl = .7 + Math.sin(t * 22) * .15 + (o.boost || 0);
      (o.bay ? [[-48, -12]] : [[-62, -22], [24, 22]]).forEach(function(e){   // soute ouverte : la rampe prend la place du réacteur bas
        g.fillStyle = C.a('accent', .18 + .12 * fl); poly(g, [-176, e[0] + 3, -176 - 28 * fl, e[0] + e[1] / 2, -176, e[0] + e[1] - 3]); g.fill();
        g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 1.6; poly(g, [-176, e[0], -142, e[0] - 4, -142, e[0] + e[1] + 4, -176, e[0] + e[1]]); g.fill(); g.stroke();
        g.strokeStyle = C.line2; g.beginPath(); g.moveTo(-168, e[0] + 4); g.lineTo(-168, e[0] + e[1] - 4); g.stroke();
      });
      // coque principale (brique Drake : flancs droits, proue en biseau)
      g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 2;
      poly(g, [-150, -46, -132, -58, 70, -58, 104, -44, 152, -14, 152, 22, 126, 46, -132, 46, -150, 34]); g.fill(); g.stroke();
      // passerelle surélevée (cockpit) à l'avant
      poly(g, [44, -58, 58, -80, 104, -80, 118, -58]); g.fill(); g.stroke();
      g.strokeStyle = C.a('info', .8); g.lineWidth = 2.2; g.beginPath(); g.moveTo(64, -70); g.lineTo(104, -70); g.stroke();
      // échine blindée + tourelles (variante Assault)
      g.strokeStyle = col; g.lineWidth = 1.6; g.fillStyle = C.bg2;
      poly(g, [-118, -58, -108, -68, 14, -68, 24, -58]); g.fill(); g.stroke();
      [[-70, -68, -1], [-10, 46, 1], [96, 46, 1]].forEach(function(tu){ g.beginPath(); g.arc(tu[0], tu[1], 7, tu[2] < 0 ? Math.PI : 0, tu[2] < 0 ? 0 : Math.PI); g.fill(); g.stroke(); g.beginPath(); g.moveTo(tu[0] + 4, tu[1] + tu[2] * 5); g.lineTo(tu[0] + 18, tu[1] + tu[2] * 5); g.stroke(); });
      // panneaux, bande de danger Drake, train d'atterrissage
      g.strokeStyle = C.line2; g.lineWidth = 1; g.beginPath();
      [-96, -40, 16].forEach(function(x){ g.moveTo(x, -56); g.lineTo(x, 44); }); g.moveTo(-128, -8); g.lineTo(150, -8); g.moveTo(104, -44); g.lineTo(104, 44); g.stroke();
      g.strokeStyle = C.a('accent', .55); g.lineWidth = 2; g.beginPath(); for(var k = 0; k < 6; k++){ g.moveTo(60 + k * 9, 30); g.lineTo(66 + k * 9, 40); } g.stroke();
      g.strokeStyle = col; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-100, 46); g.lineTo(-108, 60); g.moveTo(-116, 60); g.lineTo(-100, 60); g.moveTo(80, 46); g.lineTo(88, 60); g.moveTo(80, 60); g.lineTo(96, 60); g.stroke();
      // soute arrière ouverte : intérieur + racks + rampe baissée
      if(o.bay){
        g.fillStyle = C.bg; g.strokeStyle = C.ok; g.lineWidth = 1.6; poly(g, [-150, -36, -40, -36, -40, 20, -150, 20]); g.fill();
        g.strokeStyle = C.a('ok', .22); g.lineWidth = 1; g.beginPath(); for(var x = -136; x < -40; x += 16){ g.moveTo(x, -34); g.lineTo(x, 18); } for(var y = -22; y < 20; y += 13){ g.moveTo(-148, y); g.lineTo(-42, y); } g.stroke();
        g.strokeStyle = C.ok; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-40, -36); g.lineTo(-40, 20); g.stroke();
        g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 2; poly(g, [-150, 20, -150, 28, -194, 50, -198, 43]); g.fill(); g.stroke();   // rampe
        g.strokeStyle = C.a('accent', .6); g.lineWidth = 1.6; g.beginPath(); for(var r = 0; r < 4; r++){ g.moveTo(-158 - r * 9, 27 + r * 5); g.lineTo(-162 - r * 9, 33 + r * 5); } g.stroke();
        var on = Math.sin(t * 6) > 0; g.fillStyle = on ? C.ok : C.a('ok', .3); g.fillRect(-148, -42, 8, 4); g.fillRect(-148, 22, 8, 4);
      }
      // hublots
      g.fillStyle = C.a('info', .45); for(var wq = -26; wq < 100; wq += 14) g.fillRect(wq, -50, 7, 4);
      // nom sur la coque
      if(!o.bay){ g.save(); g.scale(o.flip ? -1 : 1, 1); g.fillStyle = C.a('text', .55); g.font = '600 9px ' + C.mono; g.textAlign = 'center'; g.fillText('IRONCLAD ASSAULT', 40, -13); g.restore(); }
      if(o.hurt){ g.fillStyle = C.a('bad', o.hurt * .35); poly(g, [-150, -46, -132, -58, 70, -58, 104, -44, 152, -14, 152, 22, 126, 46, -132, 46, -150, 34]); g.fill(); }
    },
    // Ironclad Assault vu de dessus (proposition 01 « Brique Drake ») : 520 × 160, nez vers la droite, origine au centre ; o.open : toit de soute ouvert
    ironcladTop:function(g, C, o){
      o = o || {}; var col = o.col || C.accent, fl = .75 + Math.sin((o.t || 0) * 22) * .15 + (o.boost || 0);
      function P(d){ return new Path2D(d); }
      g.save(); g.translate(-300, -130); g.lineJoin = 'round'; g.lineCap = 'round';
      g.fillStyle = C.a('accent', .25 + .2 * fl); ['M44 76l-22 6v8l22 6z', 'M44 104l-26 6v8l26 6z', 'M44 136l-26 6v8l26 6z', 'M44 164l-22 6v8l22 6z'].forEach(function(d){ g.save(); g.translate(44, 0); g.scale(fl, 1); g.translate(-44, 0); g.fill(P(d)); g.restore(); });
      var hull = P('M60 50h410l50 18 36 32v60l-36 32-50 18H60l-18-18V68z');
      g.fillStyle = C.bg2; g.fill(hull); g.strokeStyle = col; g.lineWidth = 2.2; g.stroke(hull);
      g.strokeStyle = C.line2; g.lineWidth = 1; g.stroke(P('M70 62h390M70 198h390M110 62v136M440 62v136'));
      if(o.open !== false){
        g.fillStyle = C.bg; g.fillRect(186, 80, 244, 100); g.strokeStyle = C.ok; g.lineWidth = 1.6; g.strokeRect(186, 80, 244, 100);
        g.strokeStyle = C.a('ok', .28); g.lineWidth = 1; g.stroke(P('M216 80v100M246 80v100M276 80v100M306 80v100M336 80v100M366 80v100M396 80v100M186 105h244M186 130h244M186 155h244'));
        g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 1.2; [132, 150, 168].forEach(function(x){ g.fillRect(x, 80, 16, 100); g.strokeRect(x, 80, 16, 100); });
        // porte latérale ouverte (côté +y) : la soute donne directement sur l'extérieur
        g.fillStyle = C.bg; g.fillRect(186, 178, 244, 36);
        g.strokeStyle = C.ok; g.lineWidth = 1.6; g.beginPath(); g.moveTo(186, 180); g.lineTo(186, 212); g.moveTo(430, 180); g.lineTo(430, 212); g.stroke();
        g.setLineDash([6, 6]); g.lineDashOffset = -(o.t || 0) * 18; g.strokeStyle = C.a('ok', .7); g.beginPath(); g.moveTo(190, 211); g.lineTo(426, 211); g.stroke(); g.setLineDash([]);
        var on = Math.sin((o.t || 0) * 6) > 0; g.fillStyle = on ? C.ok : C.a('ok', .3); g.fillRect(178, 204, 6, 8); g.fillRect(432, 204, 6, 8);
      } else { g.fillStyle = C.bg2; g.strokeStyle = col; g.lineWidth = 1.2; for(var x = 132; x < 430; x += 18){ g.fillRect(x, 80, 16, 100); g.strokeRect(x, 80, 16, 100); } }
      g.strokeStyle = C.warn; g.lineWidth = 2; g.stroke(P(o.open !== false ? 'M190 76l8-6M204 76l8-6M218 76l8-6M232 76l8-6' : 'M190 76l8-6M204 76l8-6M218 76l8-6M232 76l8-6M190 190l8-6M204 190l8-6M218 190l8-6M232 190l8-6'));
      var cm = P('M470 86h44l24 20v48l-24 20h-44z'); g.fillStyle = C.bg2; g.fill(cm); g.strokeStyle = col; g.lineWidth = 2; g.stroke(cm);
      g.fillStyle = C.a('info', .6); g.fill(P('M530 100l10 10v40l-10 10z'));
      g.strokeStyle = C.a('bad', .8); g.lineWidth = 1; g.fillStyle = C.bg2; [84, 96, 108, 120, 132].forEach(function(x){ g.fillRect(x, 56, 10, 10); g.strokeRect(x, 56, 10, 10); if(o.open === false){ g.fillRect(x, 194, 10, 10); g.strokeRect(x, 194, 10, 10); } });
      g.strokeStyle = col; g.lineWidth = 1.6; [[500, 66, 8], [500, 194, 8], [452, 130, 9]].forEach(function(c){ g.beginPath(); g.arc(c[0], c[1], c[2], 0, 6.283); g.fill(); g.stroke(); });
      g.lineWidth = 2; g.stroke(P('M508 66h22M508 194h22M461 130h14'));
      if(o.hurt){ g.fillStyle = C.a('bad', o.hurt * .35); g.fill(hull); }
      g.restore();
    },
    hornet:function(g, C, o){
      o = o || {}; var col = o.col || C.accent, thr = o.thr || 0;
      g.lineJoin = 'round';
      if(thr > .05){ g.fillStyle = C.a('accent', .55); [-4, 4].forEach(function(y){ poly(g, [-19, y - 2.2, -19 - 14 * thr - Math.random() * 4, y, -19, y + 2.2]); g.fill(); }); }
      g.fillStyle = o.fill || C.bg2; g.strokeStyle = col; g.lineWidth = 1.5;
      // ailes en flèche avec canons en saumon
      poly(g, [6, -5, -6, -19, -13, -19, -11, -6]); g.fill(); g.stroke(); poly(g, [6, 5, -6, 19, -13, 19, -11, 6]); g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-4, -20); g.lineTo(6, -20); g.moveTo(-4, 20); g.lineTo(6, 20); g.stroke();
      // dérives doubles inclinées
      poly(g, [-11, -6, -20, -11, -21, -8, -15, -4]); g.fill(); g.stroke(); poly(g, [-11, 6, -20, 11, -21, 8, -15, 4]); g.fill(); g.stroke();
      // fuselage + nez
      poly(g, [24, 0, 13, -4.5, -12, -6.5, -19, -4, -19, 4, -12, 6.5, 13, 4.5]); g.fill(); g.stroke();
      g.fillStyle = C.a('info', .65); g.beginPath(); g.ellipse(7, 0, 6, 2.6, 0, 0, 6.283); g.fill();
      g.strokeStyle = C.line2; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, 0); g.lineTo(0, 0); g.stroke();
    }
  };

  /* ---------- moteur commun ---------- */
  var run = null;   // partie en cours
  // opts.duel : { id, seed, host, oppId, oppName } → salle de duel au lieu de l'écran d'accueil
  function startRun(g, root, opts){
    stopRun();
    opts = opts || {};
    var t = T(), m = META[g], lang = L(), D = opts.duel || null, CR = opts.crew || null, NP = !!(D || CR);   // NP : pas de pause (duel, équipage)
    root.innerHTML =
      '<div class="cu-arc-run" data-g="' + g + '">' +
        '<div class="cu-arc-bar">' +
          '<button type="button" class="cu-arc-bk" data-arc="lobby"><span aria-hidden="true">‹</span> ' + esc(t.back) + '</button>' +
          '<b class="cu-arc-name">' + esc(D ? t.duelT : CR ? t.crewT : m.t[lang]) + '</b>' +
          '<div class="cu-arc-hud" aria-live="off"></div>' +
          '<button type="button" class="cu-arc-ib" data-arc="mute" aria-pressed="' + muted + '"></button>' +
          (NP ? '' : '<button type="button" class="cu-arc-ib" data-arc="pause" aria-label="' + esc(t.pause) + '" title="' + esc(t.pause) + ' (Échap)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/></svg></button>') +
        '</div>' +
        '<div class="cu-arc-stage"><canvas class="cu-arc-cv" tabindex="0"></canvas><div class="cu-arc-scr" hidden></div></div>' +
      '</div>';
    var stage = root.querySelector('.cu-arc-stage'), cv = stage.querySelector('canvas'), g2 = cv.getContext('2d');
    var W = 960, H = 540, scale = 1, dpr = 1;
    function fit(){
      var bw = stage.clientWidth, mh = Math.max(240, w.innerHeight - 210);
      var cw = Math.min(bw, mh * W / H), ch = cw * H / W;
      dpr = Math.min(2, w.devicePixelRatio || 1);
      cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
      cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr); scale = cw / W;
      stage.style.setProperty('--ch', ch + 'px');
    }
    fit();
    var ro = null; try{ ro = new ResizeObserver(function(){ fit(); if(R.game && R.paused) draw(); }); ro.observe(stage); }catch(e){ w.addEventListener('resize', fit); }

    var ptr = { x:W / 2, y:H / 2, down:false, inside:false, touch:false }, keys = {}, hit = {};
    function toWorld(e){ var r = cv.getBoundingClientRect(); return { x:(e.clientX - r.left) / r.width * W, y:(e.clientY - r.top) / r.height * H }; }
    cv.addEventListener('pointerdown', function(e){ var p = toWorld(e); ptr.x = p.x; ptr.y = p.y; ptr.down = true; ptr.right = e.button === 2; ptr.inside = true; hit.click = true; try{ cv.setPointerCapture(e.pointerId); }catch(er){} cv.focus({ preventScroll:true }); e.preventDefault(); });
    cv.addEventListener('pointermove', function(e){ var p = toWorld(e); ptr.x = p.x; ptr.y = p.y; ptr.inside = true; });
    cv.addEventListener('pointerup', function(){ ptr.down = false; ptr.right = false; hit.release = true; });
    cv.addEventListener('pointercancel', function(){ ptr.down = false; });
    cv.addEventListener('pointerleave', function(){ if(!ptr.down) ptr.inside = false; });
    cv.addEventListener('contextmenu', function(e){ e.preventDefault(); });
    function onKey(e){
      if(!R || !root.isConnected) return;
      var k = e.code || e.key, dn = e.type === 'keydown';
      if(/^(Arrow|Space)/.test(k) && dn && R.state === 'play') e.preventDefault();
      // overlay : Échap appartient au terminal (retour au jeu, la partie se met en pause toute seule) ; P met en pause
      if(dn && ((k === 'Escape' && !HOST) || k === 'KeyP') && !NP){ if(R.state === 'play'){ pause(); e.preventDefault(); } else if(R.state === 'pause'){ resume(); e.preventDefault(); } return; }
      if(dn && e.target && e.target.tagName === 'BUTTON' && (k === 'Enter' || k === 'NumpadEnter' || k === 'Space')) return;   // le bouton fait déjà l'action
      if(dn && !NP && ((k === 'Enter' || k === 'NumpadEnter') && (R.state === 'intro' || R.state === 'end') || (k === 'KeyR' && R.state === 'end'))){ e.preventDefault(); loadGame(g).then(function(){ if(run === R) begin(); }); return; }
      if(dn && !keys[k]) hit[k] = true;
      keys[k] = dn;
    }
    w.addEventListener('keydown', onKey); w.addEventListener('keyup', onKey);
    function onBlur(){ if(R && R.state === 'play' && !NP) pause(); }   // en duel la course continue (comme en vrai)
    function onVis(){ if(d.hidden) onBlur(); }
    w.addEventListener('blur', onBlur); d.addEventListener('visibilitychange', onVis);

    var hudEl = root.querySelector('.cu-arc-hud'), scr = root.querySelector('.cu-arc-scr');
    var api = {
      W:W, H:H, g:g2, lang:lang, col:palette(), ptr:ptr, keys:keys, reduced:reduced, seed:D ? D.seed : CR ? CR.seed : null, oppName:D ? D.oppName : null,
      // duel : l'hôte fait tourner la partie, l'invité l'affiche (canal temps réel de la salle)
      net:D ? { role:D.host ? 'host' : 'guest', send:function(ev, p){ duelSend(D, ev, p); }, on:function(ev, cb){ D.netH[ev] = cb; } } : CR ? crewNet(CR) : null,
      pressed:function(k){ if(hit[k]){ hit[k] = false; return true; } return false; },
      font:function(px, kind, weight){ var c = api.col; return (weight || (kind === 'mono' ? 500 : 700)) + ' ' + px + 'px ' + (kind === 'mono' ? c.mono : kind === 'body' ? c.body : c.hud); },
      hud:function(items){
        if(D && !(R.game && R.game.vsHud)) items = items.concat([{ k:t.vs.replace('{n}', D.oppName), v:fmt(D.oppScore || 0), tone:(D.oppScore || 0) > (R.score || 0) ? 'bad' : 'ok' }]);
        var h = items.map(function(it){ return '<span class="cu-arc-hi' + (it.tone ? ' is-' + it.tone : '') + '"><small>' + esc(it.k) + '</small><b>' + esc(it.v) + '</b></span>'; }).join('');
        if(hudEl.__h !== h){ hudEl.__h = h; hudEl.innerHTML = h; }
      },
      score:function(n){ R.score = n; },
      sfx:sfx,
      end:function(score, stats, extra){ finish(score, stats || [], extra || {}); },
      ship:function(kind, o){ SHIPS[kind](g2, api.col, o); }
    };
    var R = run = { g:g, root:root, state:'intro', paused:true, game:null, raf:0, last:0, api:api, fit:fit, score:0, duel:D, crew:CR,
      destroy:function(){ cancelAnimationFrame(R.raf); clearInterval(R.cdT); w.removeEventListener('keydown', onKey); w.removeEventListener('keyup', onKey); w.removeEventListener('blur', onBlur); d.removeEventListener('visibilitychange', onVis); if(ro) ro.disconnect(); if(R.game && R.game.destroy) try{ R.game.destroy(); }catch(e){} if(D) duelLeave(D); if(CR) crewLeave(CR); if(m.music) music(false); } };
    paintMute();

    function draw(){ g2.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0); if(R.game) try{ R.game.draw(); }catch(e){ console.error(e); } }
    var lastSend = 0;
    function frame(ts){
      if(run !== R) return;
      R.raf = requestAnimationFrame(frame);
      if(R.state !== 'play') return;
      var dt = Math.min(1 / 30, ((ts - (R.last || ts)) / 1000) || 0); R.last = ts;
      try{ R.game.update(dt); }catch(e){ console.error(e); }
      for(var hk in hit) hit[hk] = false;   // clics / touches non lus pendant cette image : oubliés
      if(R.state === 'play') draw();
      if(D && !R.game.vsHud && ts - lastSend > 400){ lastSend = ts; duelSend(D, 's', { s:R.score || 0 }); }
    }
    function screen(html){ scr.innerHTML = html; scr.hidden = !html; }
    function focusIn(sel){ setTimeout(function(){ var bt = scr.querySelector(sel); if(bt) bt.focus({ preventScroll:true }); }, 30); }
    function intro(){
      var m2 = META[g], c = m2.ctl[lang], b = bestOf(g);
      R.state = 'intro';
      screen('<div class="cu-arc-card-s is-intro"><span class="cu-arc-role">' + esc(m2.role[lang]) + ' · ' + esc(dur(m2)) + '</span><h2>' + esc(m2.t[lang]) + '</h2><p>' + esc(m2.s[lang]) + '</p>' +
        '<div class="cu-arc-ctl"><small>' + esc(t.ctl) + '</small>' + c.map(function(x){ return '<div><kbd>' + esc(x[0]) + '</kbd><span>' + esc(x[1]) + '</span></div>'; }).join('') + '</div>' +
        (b ? '<div class="cu-arc-mini"><small>' + esc(t.best) + '</small><b>' + fmt(b) + '</b></div>' : '') +
        '<button type="button" class="btn-primary" data-arc="go">▶ ' + esc(t.go) + '</button><em class="cu-arc-keys">' + esc(HOST ? t.keysO : t.keys) + '</em></div>');
      focusIn('[data-arc="go"]');
    }
    function begin(){
      if(R.game && R.game.destroy) try{ R.game.destroy(); }catch(e){}
      api.col = palette();
      if(CR){ api.seed = CR.seed; api.net = crewNet(CR); }
      try{ R.game = w.CUGames[g](api); }catch(e){ console.error(e); return; }
      R.state = 'play'; R.paused = false; R.last = 0; R.score = 0; screen(''); sfx(NP ? 'go' : 'jump');
      if(m.music) music(true);   // la radio de bord passe en fond pendant la partie
      for(var k in keys) keys[k] = false;
      cv.focus({ preventScroll:true });
      if(R.game.start) R.game.start();
    }
    function pause(){
      if(R.state !== 'play' || NP) return;
      R.state = 'pause'; R.paused = true;
      screen('<div class="cu-arc-card-s is-pause"><h2>' + esc(t.paused) + '</h2><div class="cu-arc-acts"><button type="button" class="btn-primary" data-arc="resume">▶ ' + esc(t.resume) + '</button><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.quit) + '</button></div></div>');
      focusIn('[data-arc="resume"]');
    }
    function resume(){ if(R.state !== 'pause') return; R.state = 'play'; R.paused = false; R.last = 0; screen(''); cv.focus({ preventScroll:true }); }
    async function finish(score, stats, extra){
      if(R.state !== 'play') return;
      R.state = 'end'; R.paused = true; draw();
      score = Math.max(0, Math.round(score)); R.score = score; R.stats = stats;
      var prev = bestOf(g), rec = score > prev && score > 0;
      if(rec) setBest(g, score);
      if(CR){ crewEnd(R, score, stats); return; }
      if(D){ D.myFinal = score; if(extra && extra.opp != null){ D.oppFinal = extra.opp; D.oppScore = extra.opp; } duelSend(D, 'f', { s:score }); duelResult(R); duelSave(D, score); if(me()) submit(g, score); return; }
      sfx(rec ? 'best' : 'end');
      screen('<div class="cu-arc-card-s is-end"><span class="cu-arc-role">' + esc(t.over) + '</span>' + (rec ? '<span class="cu-arc-rec">★ ' + esc(t.newBest) + '</span>' : '') +
        '<div class="cu-arc-big"><b data-to="' + score + '">' + (reduced ? fmt(score) : '0') + '</b><small>' + esc(t.score_s) + '</small></div>' +
        '<dl class="cu-arc-stats">' + stats.map(function(s){ return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '<div><dt>' + esc(t.best) + '</dt><dd>' + fmt(Math.max(prev, score)) + '</dd></div></dl>' +
        '<p class="cu-arc-rk">' + esc(me() ? (client() && !boardOff ? t.saving : '') : t.login) + '</p>' +
        '<div class="cu-arc-acts"><button type="button" class="btn-primary" data-arc="go">↻ ' + esc(t.again) + '</button><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div></div>');
      countUp(scr.querySelector('.cu-arc-big b'));
      focusIn('[data-arc="go"]');
      if(me()){
        var r = await submit(g, score), p = scr.querySelector('.cu-arc-rk');
        if(p && R.state === 'end') p.textContent = r && r.rank ? (r.rank === 1 ? t.rank1 : t.rank.replace('{n}', r.rank)) + (r.rankAll ? ' · ' + (r.rankAll === 1 ? t.rankA1 : t.rankA.replace('{n}', r.rankAll)) : '') : '';
      }
    }
    R.pause = pause; R.resume = resume; R.begin = begin; R.screen = screen; R.draw = draw;
    R.raf = requestAnimationFrame(frame);
    if(D){ duelJoin(R); }
    else if(CR){ crewJoin(R); }
    else intro();
    loadGame(g).catch(function(){});
    return R;
  }
  function stopRun(){ if(run){ var r = run; run = null; r.destroy(); } }
  function paintMute(){
    if(!run) return; var b = run.root.querySelector('[data-arc="mute"]'), t = T(); if(!b) return;
    b.setAttribute('aria-pressed', muted ? 'true' : 'false'); b.title = muted ? t.unmute : t.mute; b.setAttribute('aria-label', b.title);
    b.innerHTML = muted ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="m16 9.5 5 5m0-5-5 5"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" stroke="none"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/></svg>';
  }
  function countUp(el){
    if(!el || reduced) return; var to = +el.getAttribute('data-to') || 0, t0 = performance.now(), dur2 = 700;
    (function f(now){ var k = Math.min(1, (now - t0) / dur2); el.textContent = fmt(to * (1 - Math.pow(1 - k, 3))); if(k < 1 && el.isConnected) requestAnimationFrame(f); })(t0);
  }
  var loading = {};
  function loadGame(g){
    w.CUGames = w.CUGames || {};
    if(w.CUGames[g]) return Promise.resolve();
    if(loading[g]) return loading[g];
    return (loading[g] = new Promise(function(res, rej){ var s = d.createElement('script'); s.src = '/cu-game-' + g + '.js?v=' + V; s.onload = res; s.onerror = function(e){ loading[g] = null; rej(e); }; d.head.appendChild(s); }));
  }

  /* ---------- radio de bord en fond de partie (CUMusic.game) ---------- */
  function music(on){ try{ if(w.CUMusic && w.CUMusic.game) w.CUMusic.game(on); }catch(e){} }

  /* ---------- équipage (jusqu'à 4 joueurs dans le même véhicule) ----------
     Salle = canal temps réel « arc-crew-<id> » : présence (qui est là) + signalisation.
     Les parties passent en direct entre les joueurs (WebRTC, canaux de données) : elles ne coûtent presque rien côté Supabase.
     Si la connexion directe échoue (pare-feu, box), le message repasse par le canal Supabase, moins souvent (repli).
     L'hôte fait tourner la partie ; les autres envoient leurs commandes. On peut rejoindre une partie déjà lancée. */
  var ICE = [{ urls:'stun:stun.l.google.com:19302' }, { urls:'stun:stun1.l.google.com:19302' }];
  function newCrew(g, o){ return { g:g, id:o.id, host:!!o.host, hostId:o.hostId, hostName:o.hostName || '', seed:o.seed || Math.floor(Math.random() * 1e9), seats:[null, null, null, null], here:{}, peers:{}, h:{}, started:false }; }
  function crewSeat(CR, uid){ for(var i = 0; i < 4; i++) if(CR.seats[i] && CR.seats[i].id === uid) return i; return -1; }
  function crewSend(CR, ev, payload, to){
    var msg = JSON.stringify({ e:ev, p:payload }), cl = client(), fb = false;
    var targets = CR.host ? Object.keys(CR.peers) : [CR.hostId];
    if(to) targets = [to];
    targets.forEach(function(uid){
      var pr = CR.peers[uid], ch = pr && (ev === 'w' || ev === 'p' ? pr.u : pr.r);
      if(ch && ch.readyState === 'open'){ try{ ch.send(msg); return; }catch(e){} }
      fb = true;
    });
    if(!CR.host && !CR.peers[CR.hostId]) fb = true;
    if(fb && CR.ch){ if(!rate(CR, ev)) return; try{ CR.ch.send({ type:'broadcast', event:'m', payload:{ e:ev, p:payload, to:to || null, f:me() } }); }catch(e){} }
  }
  // repli Supabase : au plus ~8 messages / s par joueur (limite du temps réel)
  function rate(CR, ev){ var n = Date.now(); CR.rt = (CR.rt || []).filter(function(t){ return n - t < 1000; }); if(CR.rt.length >= 8 && ev !== 'e' && ev !== 'seats' && ev !== 'go' && ev !== 'end') return false; CR.rt.push(n); return true; }
  function crewFast(CR){ var ks = CR.host ? Object.keys(CR.here).filter(function(u){ return u !== me(); }) : [CR.hostId]; return ks.every(function(u){ var p = CR.peers[u]; return p && p.u && p.u.readyState === 'open'; }); }
  function crewNet(CR){
    return { role:CR.host ? 'host' : 'guest', seat:function(){ var s = crewSeat(CR, me()); return s < 0 ? 0 : s; }, seats:function(){ return CR.seats.slice(); },
      send:function(ev, p){ crewSend(CR, ev, p); }, on:function(ev, cb){ CR.h[ev] = cb; }, fast:function(){ return crewFast(CR); } };
  }
  function crewRecv(CR, ev, p, from){
    if(ev === 'seats'){ CR.seats = p.s || CR.seats; if(CR.h.seats) try{ CR.h.seats(CR.seats.slice()); }catch(e){} if(run && run.crew === CR && run.state === 'room') crewPaint(run); return; }
    if(ev === 'go'){ if(!CR.host && run && run.crew === CR && run.state !== 'play'){ CR.seed = p.seed; CR.started = true; loadGame(CR.g).then(function(){ if(run && run.crew === CR) run.begin(); }); } return; }
    var h = CR.h[ev]; if(h) try{ h(p || {}, from); }catch(e){ console.error(e); }
  }
  // WebRTC : l'hôte appelle chaque coéquipier ; la signalisation passe par le canal de la salle
  function peerOf(CR, uid){
    var pr = CR.peers[uid]; if(pr) return pr;
    if(!w.RTCPeerConnection) return null;
    pr = CR.peers[uid] = { pc:new RTCPeerConnection({ iceServers:ICE }), u:null, r:null };
    pr.pc.onicecandidate = function(e){ if(e.candidate) sig(CR, uid, { c:e.candidate.toJSON ? e.candidate.toJSON() : e.candidate }); };
    pr.pc.onconnectionstatechange = function(){ var st = pr.pc.connectionState; if(st === 'failed' || st === 'closed'){ try{ pr.pc.close(); }catch(e){} if(CR.peers[uid] === pr) delete CR.peers[uid]; } if(run && run.crew === CR && run.state === 'room') crewPaint(run); };
    function wire(ch){ ch.onmessage = function(e){ var m = null; try{ m = JSON.parse(e.data); }catch(er){} if(m) crewRecv(CR, m.e, m.p, uid); }; ch.onopen = function(){ if(run && run.crew === CR && run.state === 'room') crewPaint(run); }; }
    if(CR.host){ pr.u = pr.pc.createDataChannel('u', { ordered:false, maxRetransmits:0 }); pr.r = pr.pc.createDataChannel('r'); wire(pr.u); wire(pr.r); }
    else pr.pc.ondatachannel = function(e){ if(e.channel.label === 'u') pr.u = e.channel; else pr.r = e.channel; wire(e.channel); };
    return pr;
  }
  function sig(CR, to, d){ if(CR.ch) try{ CR.ch.send({ type:'broadcast', event:'sig', payload:{ to:to, f:me(), d:d } }); }catch(e){} }
  async function call(CR, uid){ var pr = peerOf(CR, uid); if(!pr) return; try{ var of = await pr.pc.createOffer(); await pr.pc.setLocalDescription(of); sig(CR, uid, { sdp:pr.pc.localDescription }); }catch(e){} }
  async function onSig(CR, m){
    if(!m || m.to !== me()) return;
    var uid = m.f, d = m.d || {};
    if(!CR.host && uid !== CR.hostId) return;
    var pr = peerOf(CR, uid); if(!pr) return;
    try{
      if(d.sdp){ await pr.pc.setRemoteDescription(d.sdp); (pr.q || []).forEach(function(c){ pr.pc.addIceCandidate(c).catch(function(){}); }); pr.q = [];
        if(d.sdp.type === 'offer'){ var an = await pr.pc.createAnswer(); await pr.pc.setLocalDescription(an); sig(CR, uid, { sdp:pr.pc.localDescription }); } }
      else if(d.c){ if(pr.pc.remoteDescription) await pr.pc.addIceCandidate(d.c); else (pr.q = pr.q || []).push(d.c); }
    }catch(e){}
  }
  function crewAssign(CR){
    // l'hôte place chacun : 0 pilote (hôte), puis AA, tourelle lourde, AA arrière, dans l'ordre d'arrivée
    var ids = Object.keys(CR.here), changed = false;
    for(var i = 1; i < 4; i++) if(CR.seats[i] && ids.indexOf(CR.seats[i].id) < 0){ CR.seats[i] = null; changed = true; }
    if(!CR.seats[0]){ CR.seats[0] = { id:me(), name:myName() || '?' }; changed = true; }
    ids.forEach(function(uid){ if(uid === me() || crewSeat(CR, uid) >= 0) return; for(var j = 1; j < 4; j++) if(!CR.seats[j]){ CR.seats[j] = { id:uid, name:CR.here[uid] || '?' }; changed = true; if(CR.started){ crewSend(CR, 'go', { seed:CR.seed, late:1 }, uid); } return; } });
    if(changed){ crewSend(CR, 'seats', { s:CR.seats }); if(CR.h.seats) try{ CR.h.seats(CR.seats.slice()); }catch(e){} }
    return changed;
  }
  function crewJoin(R){
    var CR = R.crew, cl = client();
    CR.h = {}; if(CR.host) CR.seats[0] = { id:me(), name:myName() || '?' };
    crewPaint(R);
    if(!cl || !cl.channel) return;
    var ch = CR.ch = cl.channel('arc-crew-' + CR.id, { config:{ presence:{ key:me() || 'x' }, broadcast:{ self:false } } });
    ch.on('presence', { event:'sync' }, function(){
      var st = ch.presenceState(), here = {};
      Object.keys(st).forEach(function(k){ var p = st[k] && st[k][0]; here[k] = (p && p.n) || '?'; });
      CR.here = here;
      if(CR.host){
        Object.keys(CR.peers).forEach(function(uid){ if(!here[uid]){ try{ CR.peers[uid].pc.close(); }catch(e){} delete CR.peers[uid]; } });
        Object.keys(here).forEach(function(uid){ if(uid !== me() && !CR.peers[uid]) call(CR, uid); });
        crewAssign(CR);
      } else if(!here[CR.hostId] && CR.hadHost){ crewHostGone(R); }
      if(here[CR.hostId]) CR.hadHost = true;
      if(R.state === 'room') crewPaint(R);
    });
    ch.on('broadcast', { event:'sig' }, function(p){ onSig(CR, p.payload); });
    ch.on('broadcast', { event:'m' }, function(p){
      var m = p.payload || {}; if(m.to && m.to !== me()) return;
      if(!CR.host && m.f !== CR.hostId) return;
      // un coéquipier déjà relié en direct à l'hôte reçoit l'état par là : la copie du repli est ignorée (l'hôte, lui, prend tout)
      var pr = CR.peers[m.f], dc = pr && (m.e === 'w' ? pr.u : pr.r); if(!CR.host && dc && dc.readyState === 'open' && (m.e === 'w' || m.e === 'e')) return;
      crewRecv(CR, m.e, m.p, m.f);
    });
    ch.on('broadcast', { event:'bye' }, function(p){ var f = p.payload && p.payload.f; if(!CR.host && f === CR.hostId) crewHostGone(R); });
    ch.subscribe(function(st2){ if(st2 === 'SUBSCRIBED') try{ ch.track({ n:myName() || '?', at:Date.now() }); }catch(e){} });
    if(!CR.host) CR.goneT = setTimeout(function(){ if(R.state === 'room' && !CR.here[CR.hostId]){ CR.gone = true; crewPaint(R); } }, 20000);
  }
  function crewHostGone(R){
    var CR = R.crew; if(CR.gone) return; CR.gone = true;
    if(R.state === 'play' && R.game) R.api.end(R.score || 0, []);
    else if(R.state === 'room') crewPaint(R);
  }
  function crewLeave(CR){
    if(CR.left) return; CR.left = true;
    try{ if(CR.ch) CR.ch.send({ type:'broadcast', event:'bye', payload:{ f:me() } }); }catch(e){}
    Object.keys(CR.peers).forEach(function(uid){ try{ CR.peers[uid].pc.close(); }catch(e){} });
    var cl = client(), ch = CR.ch; CR.ch = null; clearTimeout(CR.goneT);
    setTimeout(function(){ try{ if(cl && ch) cl.removeChannel(ch); }catch(e){} }, 300);
  }
  function crewStart(R){
    var CR = R.crew; if(!CR.host) return;
    CR.seed = Math.floor(Math.random() * 1e9); CR.started = true;
    crewAssign(CR);
    crewSend(CR, 'seats', { s:CR.seats }); crewSend(CR, 'go', { seed:CR.seed });
    loadGame(CR.g).then(function(){ if(run === R) R.begin(); });
  }
  function crewPaint(R){
    var CR = R.crew, t = T(), lang = L(); R.state = 'room';
    var roles = t.crewRoles, cols = ['accent', 'info', 'ok', 'warn'], n = 0;
    var rows = CR.seats.map(function(x, i){
      if(x) n++;
      var mine = x && x.id === me(), pr = x && CR.peers[x.id], link = !x || mine || (!CR.host && x.id !== CR.hostId) ? '' : pr && pr.u && pr.u.readyState === 'open' ? t.p2p : t.relay;
      return '<li class="cu-arc-seat" style="--c:' + ['var(--accent)', 'var(--info, #5ec8ff)', 'var(--ok, #43e08e)', 'var(--warn, #ffc94a)'][i] + '"><i class="cu-arc-dot' + (x ? ' is-on' : '') + '"></i><span class="cu-arc-seat-r">' + esc(roles[i]) + (i >= 2 ? ' <small>' + esc(t.seatHeavy) + '</small>' : '') + '</span>' +
        '<b>' + (x ? esc(mine ? t.you : x.name) : '<span class="muted">' + esc(t.free) + '</span>') + '</b>' + (link ? '<em>' + esc(link) + '</em>' : '') +
        (!x && CR.host ? '<button type="button" class="btn-secondary btn-sm" data-arc="crewInv">' + esc(t.invite) + '</button>' : '') + '</li>';
    }).join('');
    var body;
    if(CR.gone) body = '<h2>' + esc(t.crewGone.replace('{n}', CR.hostName || '?')) + '</h2><div class="cu-arc-acts"><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div>';
    else body = '<h2>' + esc(CR.host ? t.crewHost : t.crewWait.replace('{n}', CR.hostName || '?')) + '</h2><p>' + esc(CR.host ? t.crewHostS : t.crewWaitS) + '</p>' +
      '<ul class="cu-arc-room cu-arc-crew">' + rows + '</ul>' +
      '<p class="cu-arc-mult">' + esc(t.crewMult.replace('{n}', n).replace('{m}', ['1', '1,3', '1,6', '2'][Math.max(0, n - 1)])) + '</p>' +
      '<div class="cu-arc-acts">' + (CR.host ? '<button type="button" class="btn-primary" data-arc="crewGo">▶ ' + esc(t.crewGo) + '</button>' : '') + '<button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.cancel) + '</button></div>';
    R.screen('<div class="cu-arc-card-s is-room"><span class="cu-arc-role">' + CREW_IC + ' ' + esc(t.crewT) + '</span>' + body + '</div>');
  }
  async function crewEnd(R, score, stats){
    var CR = R.crew, t = T(), names = CR.seats.filter(Boolean).map(function(x){ return x.id === me() ? t.you : x.name; });
    sfx('end');
    R.screen('<div class="cu-arc-card-s is-end"><span class="cu-arc-role">' + esc(t.over) + ' · ' + esc(t.crewT) + '</span>' +
      '<div class="cu-arc-big"><b data-to="' + score + '">' + (reduced ? fmt(score) : '0') + '</b><small>' + esc(t.score_s) + '</small></div>' +
      '<p class="cu-arc-crewn">' + esc(names.join(' · ')) + '</p>' +
      '<dl class="cu-arc-stats">' + stats.map(function(s){ return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<p class="cu-arc-rk">' + esc(CR.host ? (me() ? t.saving : t.login) : CR.gone ? t.crewGone.replace('{n}', CR.hostName || '?') : t.crewAgainWait) + '</p>' +
      '<div class="cu-arc-acts">' + (CR.host ? '<button type="button" class="btn-primary" data-arc="crewAgain">↻ ' + esc(t.again) + '</button>' : '') + '<button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div></div>');
    countUp(R.root.querySelector('.cu-arc-big b'));
    CR.started = false;
    if(CR.host && me()){
      var r = await submitCrew(CR.g, score, CR.seats.filter(Boolean).map(function(x){ return x.id; })), p = R.root.querySelector('.cu-arc-rk');
      if(p && R.state === 'end') p.textContent = r && r.rank ? (r.rank === 1 ? t.crewRank1 : t.crewRank).replace('{n}', r.rank).replace('{s}', t.sizes[r.size - 1] || '') : '';
    }
  }
  // un équipage par son invitation (bulle de la messagerie, site ou overlay)
  function crewFromInvite(j, hostName){
    if(!j || !j.id) return; var t = T();
    if(!me()){ toast(t.needLogin, true); return; }
    if(!desktop()){ toast(t.stDesk); return; }
    if(run && run.crew && run.crew.id === j.id){ showPage(); return; }
    var CR = newCrew(j.g || 'assaut', { id:j.id, host:false, hostId:j.h, hostName:hostName || j.n || '?', seed:j.s });
    openCrewRun(CR);
  }
  function openCrewRun(CR){
    if(!page && HOST) showPage();
    if(!page) return;
    var was = shown(); showPage();
    setTimeout(function(){ startRun(CR.g, page, { crew:CR }); if(!HOST) try{ w.scrollTo({ top:0 }); }catch(e){} }, was ? 0 : 120);
  }
  function newCrewRoom(g){
    var t = T(); if(!me()){ toast(t.needLogin, true); return; }
    var id = (w.crypto && w.crypto.randomUUID) ? w.crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, function(){ return (Math.random() * 16 | 0).toString(16); });
    openCrewRun(newCrew(g, { id:id, host:true, hostId:me(), hostName:myName() }));
  }
  async function crewInvite(oppId, oppName){
    var R = run, CR = R && R.crew, cl = client(), t = T(); if(!CR || !CR.host || !cl) return false;
    var r = null; try{ r = await cl.rpc('arcade_crew_invite', { p_guest:oppId, p_room:CR.id, p_game:CR.g }); }catch(e){ r = { error:e }; }
    if(!r || r.error){ toast(errMsg(r && r.error), true); return false; }
    toast(t.crewSent.replace('{n}', oppName)); return true;
  }
  var CREW_IC = '<svg class="cu-arc-sw" viewBox="0 0 24 24" aria-hidden="true"><circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2.5 19c.8-3.4 3-5 5.5-5s4.7 1.6 5.5 5M10.5 19c.8-3.4 3-5 5.5-5s4.7 1.6 5.5 5"/></svg>';

  /* ---------- duels (Soute) ----------
     Salle = canal temps réel « arc-duel-<id> » : présence (qui est là) + diffusion (départ, scores toutes les 0,4 s, score final).
     L'hôte lance le compte à rebours dès que l'invité est présent ; les deux jouent la même graine. */
  function errMsg(e){ var t = T(), m = String((e && (e.message || e.details)) || ''); for(var k in t.errors) if(m.indexOf(k) >= 0) return t.errors[k]; return t.errors.generic; }
  function duelSend(D, ev, payload){ if(D.ch) try{ D.ch.send({ type:'broadcast', event:ev, payload:payload }); }catch(e){} }
  function duelLeave(D){ if(D.left) return; D.left = true; duelSend(D, 'bye', {}); var cl = client(), ch = D.ch; D.ch = null; setTimeout(function(){ try{ if(cl && ch) cl.removeChannel(ch); }catch(e){} }, 300); clearTimeout(D.goneT); clearTimeout(D.finT); }
  async function duelSave(D, score){ var cl = client(); if(!cl) return; try{ var r = await cl.rpc('arcade_duel_result', { p_id:D.id, p_score:score }); if(r && r.data && D.oppFinal == null){ var o = D.host ? r.data.guest_score : r.data.host_score; if(o != null){ D.oppFinal = o; if(run && run.duel === D) duelResult(run); } } }catch(e){} }
  function duelJoin(R){
    var D = R.duel, t = T(), cl = client();
    D.oppScore = 0; D.oppFinal = null; D.myFinal = null; D.oppHere = false; D.netH = {};
    roomPaint(R);
    if(!cl || !cl.channel) return;
    var ch = D.ch = cl.channel('arc-duel-' + D.id, { config:{ presence:{ key:me() || 'x' }, broadcast:{ self:false } } });
    ch.on('presence', { event:'sync' }, function(){
      var st = ch.presenceState(); D.oppHere = !!st[D.oppId]; if(D.oppHere) D.gone = false;
      if(R.state === 'room'){ roomPaint(R); if(D.oppHere && D.host && !D.started) duelGo(R, 3200, true); }
    });
    ch.on('broadcast', { event:'go' }, function(p){ if(!D.started) duelGo(R, (p.payload && p.payload.ms) || 3000, false); });
    ch.on('broadcast', { event:'s' }, function(p){ D.oppScore = (p.payload && p.payload.s) || 0; });
    ch.on('broadcast', { event:'f' }, function(p){ D.oppFinal = (p.payload && p.payload.s) || 0; D.oppScore = D.oppFinal; if(R.state === 'end') duelResult(R); });
    ['w', 'p', 'e'].forEach(function(ev){ ch.on('broadcast', { event:ev }, function(m){ var h = D.netH[ev]; if(h) try{ h(m.payload || {}); }catch(e){ console.error(e); } }); });
    ch.on('broadcast', { event:'no' }, function(){ D.declined = true; if(R.state === 'room') roomPaint(R); });
    ch.on('broadcast', { event:'bye' }, function(){
      D.oppHere = false; D.oppLeft = true;
      if(R.state === 'room') roomPaint(R);
      else if(R.state === 'play'){ if(D.host){ if(D.netH.p) D.netH.p({ x:0, y:0, d:0 }); } else R.api.end(R.score || 0, [], {}); }   // l'hôte continue seul ; l'invité s'arrête
      else if(R.state === 'end' && D.oppFinal == null) duelResult(R);
    });
    ch.subscribe(function(status){ if(status === 'SUBSCRIBED') try{ ch.track({ n:myName(), at:Date.now() }); }catch(e){} });
    // invité arrivé avant (ou après le départ de) l'hôte : au bout de 20 s, on propose de lui renvoyer un défi
    if(!D.host) D.goneT = setTimeout(function(){ if(R.state === 'room' && !D.oppHere){ D.gone = true; roomPaint(R); } }, 20000);
  }
  function roomPaint(R){
    var D = R.duel, t = T();
    R.state = 'room';
    var dot = function(on){ return '<i class="cu-arc-dot' + (on ? ' is-on' : '') + '"></i>'; };
    var body;
    if(D.declined) body = '<h2>' + esc(t.declined.replace('{n}', D.oppName)) + '</h2><div class="cu-arc-acts"><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div>';
    else if(D.gone || (D.oppLeft && !D.host)) body = '<h2>' + esc(t.hostGone.replace('{n}', D.oppName)) + '</h2><p>' + esc(t.hostGoneS) + '</p><div class="cu-arc-acts"><button type="button" class="btn-primary" data-arc="reinvite">' + SW + ' ' + esc(t.reInvite) + '</button><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div>';
    else body = '<h2>' + esc(D.host ? t.sent.replace('{n}', D.oppName) : t.waitHost.replace('{n}', D.oppName)) + '</h2>' + (D.host ? '<p>' + esc(t.wait) + '</p>' : '') +
      '<ul class="cu-arc-room"><li>' + dot(true) + '<b>' + esc(t.you) + '</b><span>' + esc(t.ready) + '</span></li><li>' + dot(D.oppHere) + '<b>' + esc(D.oppName) + '</b><span>' + esc(D.oppHere ? t.ready : t.waiting) + '</span></li></ul>' +
      '<div class="cu-arc-acts"><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.cancel) + '</button></div>';
    R.screen('<div class="cu-arc-card-s is-room"><span class="cu-arc-role">' + SW + ' ' + esc(t.duelT) + '</span>' + body + '</div>');
  }
  function duelGo(R, ms, send){
    var D = R.duel, t = T(); if(D.started) return; D.started = true;
    if(send) duelSend(D, 'go', { ms:ms });
    R.state = 'count'; var end = Date.now() + ms;
    loadGame(R.g).then(function(){
      function tick(){
        if(run !== R) return clearInterval(R.cdT);
        var left = Math.ceil((end - Date.now()) / 1000);
        if(left <= 0){ clearInterval(R.cdT); R.begin(); return; }
        if(R.cdN !== left){ R.cdN = left; sfx('count'); R.screen('<div class="cu-arc-count"><small>' + esc(t.vs.replace('{n}', D.oppName)) + '</small><b>' + left + '</b><span>' + esc(t.count) + '</span></div>'); }
      }
      tick(); R.cdT = setInterval(tick, 100);
    });
  }
  function duelResult(R){
    var D = R.duel, t = T(), my = D.myFinal, op = D.oppFinal;
    var waitingOpp = op == null && !D.oppLeft;
    if(waitingOpp && !D.finT) D.finT = setTimeout(function(){ if(run === R && D.oppFinal == null){ D.oppLeft = true; duelResult(R); } }, 12000);
    var verdict = waitingOpp ? '' : op == null ? t.win : my > op ? t.win : my < op ? t.lose : t.draw;
    if(verdict && !D.sounded){ D.sounded = true; sfx(verdict === t.lose ? 'end' : 'best'); }
    R.screen('<div class="cu-arc-card-s is-end is-duel"><span class="cu-arc-role">' + SW + ' ' + esc(t.duelT) + '</span>' +
      (verdict ? '<h2 class="cu-arc-verdict ' + (verdict === t.win ? 'is-win' : verdict === t.lose ? 'is-lose' : '') + '">' + esc(verdict) + '</h2>' : '<h2>' + esc(t.over) + '</h2>') +
      '<div class="cu-arc-vs"><div class="' + (op == null || my >= op ? 'is-top' : '') + '"><small>' + esc(t.you) + '</small><b>' + fmt(my) + '</b></div><em>vs</em>' +
        '<div class="' + (op != null && op >= my ? 'is-top' : '') + '"><small>' + esc(D.oppName) + '</small><b>' + (op == null ? (waitingOpp ? '…' : '—') : fmt(op)) + '</b></div></div>' +
      (waitingOpp ? '<p class="cu-arc-rk">' + esc(t.oppWait.replace('{n}', D.oppName)) + '</p>' : D.oppLeft && op == null ? '<p class="cu-arc-rk is-muted">' + esc(t.oppLeft.replace('{n}', D.oppName)) + '</p>' : '') +
      '<dl class="cu-arc-stats">' + (R.stats || []).map(function(s){ return '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + '</dd></div>'; }).join('') + '</dl>' +
      '<div class="cu-arc-acts"><button type="button" class="btn-primary" data-arc="reinvite">' + SW + ' ' + esc(t.rematch) + '</button><button type="button" class="btn-secondary" data-arc="lobby">' + esc(t.toLobby) + '</button></div></div>');
  }
  async function invite(oppId, oppName){
    var cl = client(), t = T();
    if(!cl || !me()){ toast(t.needLogin, true); return false; }
    var r = null; try{ r = await cl.rpc('arcade_duel_invite', { p_guest:oppId }); }catch(e){ r = { error:e }; }
    if(!r || r.error || !r.data){ toast(errMsg(r && r.error), true); return false; }
    openDuel({ id:r.data.id, seed:r.data.seed, host:true, oppId:oppId, oppName:oppName });
    return true;
  }
  // afficher l'arcade (onglet du site ou vue de l'overlay)
  function shown(){ return !!(page && page.isConnected && !page.hidden && page.offsetParent); }
  function showPage(){ if(HOST){ try{ HOST.show(); }catch(e){} } else if(window.CU && window.CU.go && page && page.hidden) window.CU.go('arcade'); }
  function openDuel(D){
    if(!page && HOST) showPage();
    if(!page) return;
    var was = shown(); showPage();
    setTimeout(function(){ startRun('soute', page, { duel:D }); if(!HOST) try{ w.scrollTo({ top:0 }); }catch(e){} }, was ? 0 : 120);
  }
  async function answer(id, ok){
    var cl = client(), t = T(); if(!cl) return;
    var r = null; try{ r = await cl.rpc('arcade_duel_answer', { p_id:id, p_ok:ok }); }catch(e){ r = { error:e }; }
    if(!r || r.error){ toast(errMsg(r && r.error), true); fillDuels(true); return; }
    if(!ok){
      // l'hôte attend peut-être dans la salle : on le prévient en passant
      try{ var ch = cl.channel('arc-duel-' + id); ch.subscribe(function(st){ if(st === 'SUBSCRIBED'){ ch.send({ type:'broadcast', event:'no', payload:{} }); setTimeout(function(){ cl.removeChannel(ch); }, 600); } }); }catch(e){}
      fillDuels(true); return;
    }
    openDuel({ id:id, seed:r.data.seed, host:false, oppId:r.data.host, oppName:r.data.name || '?' });
  }
  // lien direct « ?duel=<id> » (bouton de l'overlay, lien partagé) : fenêtre Relever / Plus tard, ou salle si déjà accepté
  var deepTried = false;
  async function deepLink(){
    if(deepTried) return; var id = null; try{ id = new URLSearchParams(w.location.search).get('duel'); }catch(e){} if(!id){ deepTried = true; return; }
    var cl = client(), my = me(); if(!cl || !my) return;   // pas encore connecté : on réessaie au prochain passage
    deepTried = true;
    try{ var u = new URL(w.location.href); u.searchParams.delete('duel'); w.history.replaceState(w.history.state, '', u.pathname + u.search + u.hash); }catch(e){}
    duelById(id);
  }
  // un défi par son id (lien direct du site, bouton de la bulle dans l'overlay) : Relever / Plus tard, salle si déjà accepté, sinon son état
  async function duelById(id){
    var cl = client(), my = me(), t = T(); if(!cl || !my || !id) return;
    if(!desktop()){ toast(t.stDesk); return; }
    var r = null; try{ r = await cl.from('arcade_duels').select('id,status,host,guest,seed,created_at,host_score,guest_score').eq('id', id).maybeSingle(); }catch(e){}
    var x = r && r.data; if(!x){ toast(t.stExp); return; }
    var role = my === x.host ? 'host' : 'guest', opp = role === 'host' ? x.guest : x.host, n = '?';
    try{ var pr = await cl.from('profiles').select('rsi_handle,discord_username').eq('id', opp).maybeSingle(); if(pr && pr.data) n = pr.data.rsi_handle || pr.data.discord_username || '?'; }catch(e){}
    var fresh = Date.now() - new Date(x.created_at).getTime() < 15 * 60000;
    if(x.status === 'accepted' && fresh){ openDuel({ id:x.id, seed:x.seed, host:role === 'host', oppId:opp, oppName:n }); return; }
    if(x.status !== 'pending' || role !== 'guest'){ toast(x.status === 'declined' ? t.stDecl : x.status === 'done' ? t.stDone.replace('{a}', fmt(role === 'host' ? x.host_score : x.guest_score)).replace('{b}', fmt(role === 'host' ? x.guest_score : x.host_score)) : x.status === 'pending' ? t.stPend : t.stExp); return; }
    if(!fresh){ toast(t.stExp); return; }
    var ok = w.cuConfirm ? await w.cuConfirm(t.msgIn.replace('{n}', n) + '\n' + t.msgS, { title:t.duelT, ok:t.accept, cancel:t.later, danger:false }) : w.confirm(t.msgIn.replace('{n}', n));
    if(ok){ showPage(); answer(x.id, true); }
  }
  function toast(msg, bad){ if(HOST && HOST.toast){ try{ return HOST.toast(msg, !!bad); }catch(e){} } try{ if(typeof toastShow === 'function') return toastShow(msg, !!bad); }catch(e){} try{ if(w.cuAlert) return w.cuAlert(msg); }catch(e){} }

  /* ---------- défier : petite fenêtre avec recherche de joueur (CUKit.combo) ---------- */
  function openInvite(mode){
    var t = T(), crew = mode === 'crew';
    if(!me()){ toast(t.needLogin, true); return; }
    var old = d.querySelector('.cu-arc-invite'); if(old) old.remove();
    // fenêtre du design system (même composant que cuConfirm, cu-dialog.js) : en-tête, message, champ de recherche, pied Annuler / Envoyer
    var dlg = d.createElement('div'); dlg.className = 'cu-dlg cu-arc-invite';
    dlg.innerHTML = '<div class="cu-dlg-box" role="dialog" aria-modal="true" aria-labelledby="cuArcInvT" aria-describedby="cuArcInvM"><header><i aria-hidden="true"></i><h2 id="cuArcInvT">' + esc(crew ? t.crewInvT : t.duel) + '</h2></header>' +
      '<div class="cu-dlg-m"><p id="cuArcInvM">' + esc(crew ? t.crewInvS : t.duelS) + '</p><label class="cu-arc-who"><span>' + esc(t.who) + '</span><input type="text" autocomplete="off" spellcheck="false" placeholder="' + esc(t.whoPh) + '"></label></div>' +
      '<footer><button type="button" class="btn-secondary" data-dl="x">' + esc(t.cancel) + '</button><button type="button" class="btn-primary" data-dl="send" disabled>' + (crew ? CREW_IC : SW) + ' ' + esc(crew ? t.crewSend : t.send) + '</button></footer></div>';
    d.body.appendChild(dlg); requestAnimationFrame(function(){ dlg.classList.add('in'); });
    var inp = dlg.querySelector('input'), sendB = dlg.querySelector('[data-dl="send"]'), picked = null, last = [], lastQ = null;
    function setPick(p){ picked = p; sendB.disabled = !p; if(p) inp.value = p.name; }
    async function search(q){
      var cl = client(); if(!cl) return [];
      var qq = String(q || '').replace(/[%,()]/g, '').trim();
      var req = cl.from('profiles').select('id,rsi_handle,discord_username,avatar_url').neq('id', me()).limit(8);
      if(qq) req = req.or('rsi_handle.ilike.%' + qq + '%,discord_username.ilike.%' + qq + '%');
      var r = null; try{ r = await req; }catch(e){}
      return ((r && r.data) || []).map(function(p){ return { id:p.id, name:p.rsi_handle || p.discord_username || '?', sub:p.rsi_handle && p.discord_username ? '@' + p.discord_username : '' }; });
    }
    if(w.CUKit && w.CUKit.combo){
      var qT = null;
      w.CUKit.combo(inp, {
        items:function(q){
          if(q !== lastQ){ lastQ = q; clearTimeout(qT); qT = setTimeout(function(){ search(q).then(function(list){ if(q !== lastQ) return; last = list; if(d.activeElement === inp) inp.dispatchEvent(new Event('focus')); }); }, 180); }
          return last.filter(function(p){ return !q || (p.name + ' ' + p.sub).toLowerCase().indexOf(String(q).toLowerCase()) >= 0; }).map(function(p){ return { v:p.name, label:p.name, sub:p.sub, value:p }; }); },
        onPick:function(it){ setPick(it.value || it); },
        empty:t.noOne
      });
    }
    inp.addEventListener('input', function(){ if(picked && inp.value !== picked.name) setPick(null); });
    search('').then(function(list){ last = list; lastQ = ''; if(d.activeElement === inp) inp.dispatchEvent(new Event('focus')); });
    dlg.addEventListener('click', async function(e){
      if(e.target === dlg || e.target.closest('[data-dl="x"]')){ closeInvite(); return; }
      if(e.target.closest('[data-dl="send"]') && picked){ sendB.disabled = true; var ok = crew ? await crewInvite(picked.id, picked.name) : await invite(picked.id, picked.name); if(ok) closeInvite(); else sendB.disabled = false; }
    });
    // Échap : ferme d'abord la liste de suggestions, puis la fenêtre (comme cuConfirm)
    function key(e){ if(!dlg.isConnected){ d.removeEventListener('keydown', key, true); return; } if(e.key !== 'Escape' || dlg.querySelector('.ds-combo-list:not([hidden])')) return; e.preventDefault(); e.stopPropagation(); d.removeEventListener('keydown', key, true); closeInvite(); }
    d.addEventListener('keydown', key, true);
    setTimeout(function(){ inp.focus(); }, 30);
  }
  function closeInvite(){ var x = d.querySelector('.cu-arc-invite'); if(!x) return; x.classList.remove('in'); x.classList.add('is-out'); setTimeout(function(){ x.remove(); }, 220); }

  /* ---------- messagerie : bulle du défi (« ::duel:: ») et de l'acceptation (« ::duelok:: ») ---------- */
  var DUEL = '::duel::', DUELOK = '::duelok::', CREW = '::crew::';
  var CREW_TTL = 2 * 3600000;   // une invitation d'équipage reste valable 2 h (la salle n'existe que tant que l'hôte y est)
  function parse(c, mark){ if(!c || c.indexOf(mark) !== 0) return null; try{ return JSON.parse(c.slice(mark.length)); }catch(e){ return null; } }
  var SWORD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 3H21v6.5L10 20.5 3.5 14z"/><path d="M6 13l5 5M4 20l3-3"/></svg>';
  function nameOf(){ try{ var el = d.getElementById(w.innerWidth < 900 ? 'msgThreadPartnerNameMobile' : 'msgThreadPartnerName') || d.getElementById('msgThreadPartnerName'); var n = el && el.textContent.trim(); return n && n !== '—' ? n : '?'; }catch(e){ return '?'; } }
  function duelBubble(j, isMine, item, ok){
    var t = T(), n = nameOf(), kind = ok ? 'ok' : 'duel';
    return '<div class="cu-jmsg cu-duel' + (ok ? ' is-ok' : '') + '"><div class="cu-jmsg-h"><span class="cu-jmsg-ic">' + SWORD + '</span><div><b class="cu-duel-t">' + esc(title(kind, isMine, n)) + '</b><small>' + esc(t.msgS) + '</small></div></div>' +
      (ok && !isMine ? '<div class="cu-capp-m">' + esc(t.msgOkS) + '</div>' : '') +
      '<div class="cu-duel-st" data-duel="' + esc(j.id) + '" data-kind="' + kind + '" data-mine="' + (isMine ? 1 : 0) + '"></div></div>';
  }
  function crewBubble(j, isMine, item){
    var t = T(), n = nameOf(), old = Date.now() - new Date(item.created_at).getTime() > CREW_TTL;
    var act = isMine ? '' : old ? '<div class="cu-jmsg-rvst">' + esc(t.stCrewExp) + '</div>' : !desktop() ? '<div class="cu-jmsg-rvst">' + esc(t.stDesk) + '</div>'
      : '<div class="cu-jmsg-rva"><button type="button" class="btn-primary btn-sm" data-crew-j="' + esc(j.id) + '" data-h="' + esc(j.h || '') + '" data-g="' + esc(j.g || 'assaut') + '" data-n="' + esc(n) + '">' + CREW_IC + ' ' + esc(t.joinCrew) + '</button></div>';
    return '<div class="cu-jmsg cu-duel is-crew"><div class="cu-jmsg-h"><span class="cu-jmsg-ic">' + CREW_IC + '</span><div><b class="cu-duel-t">' + esc((isMine ? t.msgCrewOut : t.msgCrewIn).replace('{n}', n)) + '</b><small>' + esc(t.msgCrewS) + '</small></div></div>' + act + '</div>';
  }
  function title(kind, mine, n){ var t = T(); return (kind === 'ok' ? (mine ? t.msgAcc : t.msgOk) : (mine ? t.msgOut : t.msgIn)).replace('{n}', n || '?'); }
  var fillT = null;
  function fillLater(){ clearTimeout(fillT); fillT = setTimeout(function(){ fillDuels(false); }, 40); }
  async function fillDuels(all){
    var boxes = [].slice.call(d.querySelectorAll('.cu-duel-st' + (all ? '' : ':not([data-st])'))); if(!boxes.length) return;
    var ids = {}; boxes.forEach(function(b){ ids[b.getAttribute('data-duel')] = 1; b.setAttribute('data-st', '…'); });
    var cl = client(), r = null; if(!cl) return;
    try{ r = await cl.from('arcade_duels').select('id,status,host,guest,host_score,guest_score,created_at').in('id', Object.keys(ids)); }catch(e){ r = { error:e }; }
    if(r && r.error) console.warn('[arcade] lecture des duels', r.error);
    var map = {}, who = {}, my = me(); ((r && r.data) || []).forEach(function(x){ map[x.id] = x; who[my === x.host ? x.guest : x.host] = 1; });
    var names = {}; try{ var pr = await cl.from('profiles').select('id,rsi_handle,discord_username').in('id', Object.keys(who)); ((pr && pr.data) || []).forEach(function(p){ names[p.id] = p.rsi_handle || p.discord_username || '?'; }); }catch(e){}
    boxes.forEach(function(b){
      var x = map[b.getAttribute('data-duel')]; b.setAttribute('data-st', x ? x.status : '?');
      // ligne illisible (réseau, droits) : celui qui est défié garde quand même Relever / Refuser — le serveur vérifie tout
      if(!x){ b.innerHTML = b.getAttribute('data-kind') === 'duel' && b.getAttribute('data-mine') !== '1' ? stHtml({ id:b.getAttribute('data-duel'), status:'pending', created_at:new Date().toISOString() }, 'guest', '?', false) : ''; return; }
      var role = my === x.host ? 'host' : 'guest', n = names[role === 'host' ? x.guest : x.host] || '?', kind = b.getAttribute('data-kind');
      var tt = b.parentNode && b.parentNode.querySelector('.cu-duel-t'); if(tt) tt.textContent = title(kind, b.getAttribute('data-mine') === '1', n);
      b.innerHTML = stHtml(x, role, n, kind === 'ok');
    });
  }
  function stHtml(x, role, n, okMsg){
    var t = T(); if(!x) return '';
    var fresh = Date.now() - new Date(x.created_at).getTime() < 15 * 60000;
    if(x.status === 'done'){ var a = role === 'host' ? x.host_score : x.guest_score, b = role === 'host' ? x.guest_score : x.host_score; return '<div class="cu-jmsg-rvst' + (a > b ? ' is-validated' : a < b ? ' is-rejected' : '') + '">' + esc(t.stDone.replace('{a}', fmt(a)).replace('{b}', fmt(b))) + '</div>'; }
    if(x.status === 'declined') return '<div class="cu-jmsg-rvst is-rejected">' + esc(t.stDecl) + '</div>';
    if(!desktop()) return '<div class="cu-jmsg-rvst">' + esc(t.stDesk) + '</div>' + (role === 'guest' && x.status === 'pending' && !okMsg ? '<div class="cu-jmsg-rva"><button type="button" class="btn-logout btn-sm" data-duel-a="0" data-id="' + esc(x.id) + '">' + esc(t.refuse) + '</button></div>' : '');
    if(x.status === 'pending' && !fresh) return '<div class="cu-jmsg-rvst">' + esc(t.stExp) + '</div>';
    if(role === 'guest' && x.status === 'pending' && !okMsg) return '<div class="cu-jmsg-rva"><button type="button" class="btn-logout btn-sm" data-duel-a="0" data-id="' + esc(x.id) + '">' + esc(t.refuse) + '</button><button type="button" class="btn-primary btn-sm" data-duel-a="1" data-id="' + esc(x.id) + '">' + SW + ' ' + esc(t.accept) + '</button></div>';
    if(x.status === 'accepted' && fresh) return '<div class="cu-jmsg-rva"><button type="button" class="btn-primary btn-sm" data-duel-j="' + esc(x.id) + '" data-host="' + (role === 'host' ? 1 : 0) + '" data-opp="' + esc(role === 'host' ? x.guest : x.host) + '" data-n="' + esc(n) + '">' + SW + ' ' + esc(t.join) + '</button></div>';
    if(role === 'host' && x.status === 'pending') return '<div class="cu-jmsg-rvst">' + esc(t.stPend) + '</div>';
    return '';
  }
  d.addEventListener('click', async function(e){
    var cj = e.target.closest && e.target.closest('[data-crew-j]');
    if(cj){ e.stopPropagation(); crewFromInvite({ id:cj.getAttribute('data-crew-j'), h:cj.getAttribute('data-h'), g:cj.getAttribute('data-g') }, cj.getAttribute('data-n')); return; }
    var a = e.target.closest && e.target.closest('[data-duel-a]'), j = e.target.closest && e.target.closest('[data-duel-j]');
    if(a){ e.stopPropagation(); a.disabled = true; await answer(a.getAttribute('data-id'), a.getAttribute('data-duel-a') === '1'); return; }
    if(j){ e.stopPropagation(); var cl = client(), r = null; try{ r = await cl.from('arcade_duels').select('id,seed').eq('id', j.getAttribute('data-duel-j')).maybeSingle(); }catch(er){}
      if(r && r.data) openDuel({ id:r.data.id, seed:r.data.seed, host:j.getAttribute('data-host') === '1', oppId:j.getAttribute('data-opp'), oppName:j.getAttribute('data-n') || '?' }); }
  }, true);
  function hooks(){
    var ob = window.chatBubbleHtml;
    if(typeof ob === 'function' && !ob.__arc) { window.chatBubbleHtml = function(item, isMine){
      var j = item && parse(item.content, DUEL), k = !j && item && parse(item.content, DUELOK), cw = !j && !k && item && parse(item.content, CREW);
      if(!j && !k && !cw) return ob.apply(this, arguments);
      var time = ''; try{ time = new Date(item.created_at).toLocaleTimeString(L() === 'en' ? 'en-GB' : 'fr-FR', { hour:'2-digit', minute:'2-digit' }); }catch(e){}
      if(cw) return '<div class="chat-bubble-row ' + (isMine ? 'mine' : 'theirs') + '"><div class="chat-bubble cu-jmsg-b">' + crewBubble(cw, isMine, item) + '<div class="chat-bubble-time">' + esc(time) + '</div></div></div>';
      fillLater();
      return '<div class="chat-bubble-row ' + (isMine ? 'mine' : 'theirs') + '"><div class="chat-bubble cu-jmsg-b">' + duelBubble(j || k, isMine, item, !!k) + '<div class="chat-bubble-time">' + esc(time) + '</div></div></div>';
    }; window.chatBubbleHtml.__arc = 1; }
    var op = window.msgConvPreviewHtml;
    if(typeof op === 'function' && !op.__arc){ window.msgConvPreviewHtml = function(latest){
      var c = latest && latest.content;
      if(c && (c.indexOf(DUEL) === 0 || c.indexOf(DUELOK) === 0)) return '<span class="cu-jmsg-prev">◎ ' + esc(T().prev) + '</span>';
      if(c && c.indexOf(CREW) === 0) return '<span class="cu-jmsg-prev">◎ ' + esc(T().prevCrew) + '</span>';
      return op.apply(this, arguments);
    }; window.msgConvPreviewHtml.__arc = 1; }
  }

  /* ---------- aperçus vectoriels des cartes (animés en CSS, figés en mouvement réduit) ---------- */
  // aperçus des bornes : la même scène que le jeu (Soute = deux Ironclad vus de dessus, porte latérale ouverte, caisses par le haut et le bas ;
  // Pyro = Ironclad escorté par le F7 Hornet Mk II à deux canons, raiders, bonus)
  var VIS = {
    // Assaut au sol : la même scène que le jeu (formes du char reprises du jeu, planète à anneaux, crêtes, fantassins, chasseurs)
    assaut:'<svg viewBox="0 0 320 150" aria-hidden="true" class="a-scene"><defs><linearGradient id="aSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:var(--bg)"/><stop offset=".62" style="stop-color:color-mix(in srgb, var(--accent) 16%, var(--bg))"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--danger, #ff5a4f) 18%, var(--bg))"/></linearGradient><radialGradient id="aPl" cx=".35" cy=".3" r=".8"><stop offset="0" style="stop-color:color-mix(in srgb, var(--warn, #ffc94a) 55%, var(--bg2))"/><stop offset=".55" style="stop-color:color-mix(in srgb, var(--accent) 38%, var(--bg2))"/><stop offset="1" style="stop-color:color-mix(in srgb, var(--danger, #ff5a4f) 20%, var(--bg))"/></radialGradient><linearGradient id="aHull" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:color-mix(in srgb, var(--accent) 32%, var(--bg2))"/><stop offset=".25" style="stop-color:color-mix(in srgb, var(--accent) 14%, var(--bg2))"/><stop offset="1" style="stop-color:var(--bg)"/></linearGradient><linearGradient id="aTerm" x1="0" y1="0" x2="1" y2="1"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".85"/></linearGradient><radialGradient id="aGlow"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" style="stop-color:var(--warn, #ffc94a)" stop-opacity=".85"/><stop offset=".6" style="stop-color:var(--accent)" stop-opacity=".3"/><stop offset="1" style="stop-color:var(--accent)" stop-opacity="0"/></radialGradient><radialGradient id="aBlue"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".3" style="stop-color:var(--info, #5ec8ff)" stop-opacity=".7"/><stop offset="1" style="stop-color:var(--info, #5ec8ff)" stop-opacity="0"/></radialGradient></defs><rect width="320" height="150" fill="url(#aSky)" stroke="none"/><g class="a-stars"><circle cx="24" cy="14" r=".7"/><circle cx="70" cy="34" r=".6"/><circle cx="118" cy="10" r=".8"/><circle cx="160" cy="44" r=".5"/><circle cx="300" cy="20" r=".6"/><circle cx="12" cy="60" r=".5"/></g><g class="a-pl"><ellipse class="rg" cx="232" cy="58" rx="86" ry="13" transform="rotate(-12 232 58)"/><circle cx="232" cy="58" r="46" fill="url(#aPl)"/><circle cx="232" cy="58" r="46" fill="url(#aTerm)" stroke="none"/><path class="rgf" d="M146 58A86 13 0 0 0 318 58" transform="rotate(-12 232 58)"/></g><path class="a-r1" d="M0 150 L0.0 63.7 L5.0 68.3 L10.0 70.0 L15.0 77.3 L20.0 85.9 L25.0 89.0 L30.0 91.4 L35.0 93.0 L40.0 91.3 L45.0 92.3 L50.0 98.0 L55.0 95.0 L60.0 95.2 L65.0 97.7 L70.0 96.1 L75.0 90.8 L80.0 86.7 L85.0 86.9 L90.0 87.5 L95.0 82.2 L100.0 83.1 L105.0 79.6 L110.0 79.9 L115.0 84.2 L120.0 85.2 L125.0 76.9 L130.0 76.4 L135.0 70.9 L140.0 59.1 L145.0 57.7 L150.0 55.0 L155.0 52.0 L160.0 53.1 L165.0 57.1 L170.0 55.5 L175.0 58.6 L180.0 61.6 L185.0 69.1 L190.0 69.2 L195.0 70.0 L200.0 73.5 L205.0 73.5 L210.0 77.7 L215.0 79.8 L220.0 83.2 L225.0 84.3 L230.0 91.6 L235.0 91.4 L240.0 88.2 L245.0 83.6 L250.0 82.1 L255.0 72.3 L260.0 64.0 L265.0 64.7 L270.0 66.6 L275.0 64.3 L280.0 61.2 L285.0 59.5 L290.0 63.2 L295.0 63.1 L300.0 70.1 L305.0 67.9 L310.0 65.3 L315.0 60.7 L320.0 58.6 L320 150Z"/><path class="a-r2" d="M0 150 L0.0 103.3 L5.0 104.5 L10.0 104.7 L15.0 107.3 L20.0 110.5 L25.0 107.0 L30.0 107.0 L35.0 107.0 L40.0 108.5 L45.0 108.7 L50.0 109.1 L55.0 107.5 L60.0 106.7 L65.0 104.3 L70.0 103.3 L75.0 102.7 L80.0 98.7 L85.0 98.3 L90.0 100.9 L95.0 100.0 L100.0 101.2 L105.0 98.4 L110.0 98.5 L115.0 98.6 L120.0 101.0 L125.0 96.8 L130.0 91.8 L135.0 90.7 L140.0 88.9 L145.0 90.8 L150.0 89.8 L155.0 87.4 L160.0 86.0 L165.0 93.1 L170.0 96.9 L175.0 101.8 L180.0 103.4 L185.0 107.2 L190.0 108.8 L195.0 110.9 L200.0 110.5 L205.0 112.7 L210.0 113.7 L215.0 115.2 L220.0 113.4 L225.0 115.7 L230.0 114.3 L235.0 116.0 L240.0 115.1 L245.0 114.1 L250.0 110.2 L255.0 108.8 L260.0 106.5 L265.0 107.2 L270.0 104.4 L275.0 100.4 L280.0 99.2 L285.0 98.7 L290.0 99.2 L295.0 97.2 L300.0 92.5 L305.0 94.4 L310.0 94.5 L315.0 95.5 L320.0 95.3 L320 150Z"/><path class="a-gnd" d="M0 150 L0.0 126.0 L8.0 124.3 L16.0 123.1 L24.0 122.8 L32.0 123.2 L40.0 123.9 L48.0 124.4 L56.0 124.4 L64.0 123.9 L72.0 123.2 L80.0 122.8 L88.0 123.1 L96.0 124.2 L104.0 125.8 L112.0 127.6 L120.0 128.8 L128.0 129.2 L136.0 128.9 L144.0 128.2 L152.0 127.6 L160.0 127.5 L168.0 128.0 L176.0 128.7 L184.0 129.2 L192.0 129.0 L200.0 128.0 L208.0 126.3 L216.0 124.6 L224.0 123.3 L232.0 122.8 L240.0 123.0 L248.0 123.7 L256.0 124.3 L264.0 124.5 L272.0 124.1 L280.0 123.3 L288.0 122.8 L296.0 122.9 L304.0 123.9 L312.0 125.5 L320.0 127.3 L320 150Z"/><path class="a-gl" d="M0.0 126.0 L8.0 124.3 L16.0 123.1 L24.0 122.8 L32.0 123.2 L40.0 123.9 L48.0 124.4 L56.0 124.4 L64.0 123.9 L72.0 123.2 L80.0 122.8 L88.0 123.1 L96.0 124.2 L104.0 125.8 L112.0 127.6 L120.0 128.8 L128.0 129.2 L136.0 128.9 L144.0 128.2 L152.0 127.6 L160.0 127.5 L168.0 128.0 L176.0 128.7 L184.0 129.2 L192.0 129.0 L200.0 128.0 L208.0 126.3 L216.0 124.6 L224.0 123.3 L232.0 122.8 L240.0 123.0 L248.0 123.7 L256.0 124.3 L264.0 124.5 L272.0 124.1 L280.0 123.3 L288.0 122.8 L296.0 122.9 L304.0 123.9 L312.0 125.5 L320.0 127.3"/><g class="a-ftr" transform="translate(250 46) scale(.62)"><polygon points="-30,0 -18,-5 10,-6 24,-12 28,-12 26,-3 30,2 20,5 -14,5"/><polygon points="-4,2 10,2 18,12 8,12"/><polygon class="gl" points="-18,-4 -10,-9 -2,-8 -4,-5"/></g><g class="a-ftr f2" transform="translate(292 30) scale(.5)"><polygon points="-30,0 -18,-5 10,-6 24,-12 28,-12 26,-3 30,2 20,5 -14,5"/><polygon points="-4,2 10,2 18,12 8,12"/><polygon class="gl" points="-18,-4 -10,-9 -2,-8 -4,-5"/></g><circle class="a-flak" cx="238" cy="50" r="9" fill="url(#aBlue)"/><circle class="a-flak k2" cx="270" cy="38" r="7" fill="url(#aBlue)"/><g class="a-inf" transform="translate(214 125) scale(.55)"><path d="M0 -23l-3 11-2 12M0 -23l4 11 2 12"/><path class="b" d="M-4 -23h7l.5-14h-8z"/><circle class="b" cx="-1.5" cy="-41" r="4.6"/><path class="v" d="M-6.2 -42.5h4.7l-.5 2.5h-4z"/><path class="w" d="M4 -34l-24 -1"/></g><g class="a-inf" transform="translate(232 124) scale(.55)"><path d="M0 -23l-3 11-2 12M0 -23l4 11 2 12"/><path class="b" d="M-4 -23h7l.5-14h-8z"/><circle class="b" cx="-1.5" cy="-41" r="4.6"/><path class="v" d="M-6.2 -42.5h4.7l-.5 2.5h-4z"/><path class="w" d="M4 -34l-24 -1"/></g><g class="a-inf" transform="translate(262 124) scale(.55)"><path d="M0 -23l-3 11-2 12M0 -23l4 11 2 12"/><path class="b" d="M-4 -23h7l.5-14h-8z"/><circle class="b" cx="-1.5" cy="-41" r="4.6"/><path class="v" d="M-6.2 -42.5h4.7l-.5 2.5h-4z"/><path class="w" d="M4 -34l-24 -1"/></g><g class="a-tank" transform="translate(84 125) rotate(-2) scale(.4)"><ellipse class="sh" cx="0" cy="3" rx="118" ry="7"/><path class="trk" d="M-70 0L60 0L92 -14A16 16 0 0 0 94 -42L56 -44L20 -45L-20 -45L-60 -44L-94 -38A14 14 0 0 0 -92 -10Z"/><g class="whl"><circle cx="-70" cy="-14" r="14"/><circle class="h" cx="-70" cy="-14" r="5"/><circle cx="-44" cy="-14" r="14"/><circle class="h" cx="-44" cy="-14" r="5"/><circle cx="-18" cy="-14" r="14"/><circle class="h" cx="-18" cy="-14" r="5"/><circle cx="8" cy="-14" r="14"/><circle class="h" cx="8" cy="-14" r="5"/><circle cx="34" cy="-14" r="14"/><circle class="h" cx="34" cy="-14" r="5"/><circle cx="60" cy="-14" r="14"/><circle class="h" cx="60" cy="-14" r="5"/><circle cx="-94" cy="-24" r="11"/><circle cx="94" cy="-26" r="13"/></g><polygon class="f" points="-106,-46 -108,-62 -98,-66 44,-66 116,-50 112,-46"/><polyline class="e" points="-98,-66 44,-66 116,-50"/><polygon class="f" points="-104,-46 100,-46 112,-34 106,-24 -98,-24 -106,-32"/><polyline class="e" points="-104,-46 100,-46 112,-34"/><path class="pl" d="M-62 -45v20M-20 -45v20M22 -45v20M64 -45v20"/><g class="a-gun"><polygon class="f" points="58,-80 182,-78 182,-72 58,-71"/><rect class="f" x="162" y="-82" width="18" height="14"/><rect class="f" x="128" y="-81" width="16" height="11"/></g><polygon class="f" points="-74,-66 -80,-80 -66,-90 24,-92 52,-81 58,-70 46,-66"/><polyline class="e" points="-66,-90 24,-92 52,-81"/><polygon class="f" points="-48,-92 -45,-100 -27,-100 -24,-92"/><rect class="gl" x="-33" y="-99" width="6" height="3"/><g class="a-aa"><polygon class="f2" points="-59,-92 -42,-92 -39,-86 -59,-86"/><path class="aa" d="M-44 -96l20 -18M-41 -93l20 -18"/></g><rect class="gl" x="104" y="-56" width="10" height="5"/><path class="ant" d="M-76 -88q-4 -30 -10 -60"/></g><path class="a-shell" d="M162 92l12 -1"/><g class="a-boom"><circle cx="196" cy="118" r="20" fill="url(#aGlow)"/><circle class="ring" cx="196" cy="118" r="10"/></g><circle class="a-hl" cx="129" cy="104" r="10" fill="url(#aBlue)"/></svg>',
    soute:'<svg viewBox="0 0 320 150" aria-hidden="true"><g class="v-grid"><path d="M0 30h320M0 75h320M0 120h320M100 0v150M160 0v150M220 0v150"/></g>' +
      '<g class="v-ship"><path d="M28 8h24l9 13v110l-7 11H26l-7-11V21z"/><path class="v-bay" d="M25 46h36v62H25z"/><path class="v-grid2" d="M25 67h36M25 88h36M37 46v62M49 46v62"/><path d="M30 15h20l4 8v12H26V23z"/><path class="v-glass" d="M33 18h14l2 4H31z"/><path d="M26 142l3 6h6l3-6M42 142l3 6h6l3-6"/></g><path class="v-door" d="M61 46v62"/><circle class="v-tur" cx="56" cy="34" r="4"/>' +
      '<g transform="translate(320 0) scale(-1 1)" class="v-opp"><g class="v-ship"><path d="M28 8h24l9 13v110l-7 11H26l-7-11V21z"/><path class="v-bay" d="M25 46h36v62H25z"/><path class="v-grid2" d="M25 67h36M25 88h36M37 46v62M49 46v62"/><path d="M30 15h20l4 8v12H26V23z"/><path class="v-glass" d="M33 18h14l2 4H31z"/><path d="M26 142l3 6h6l3-6M42 142l3 6h6l3-6"/></g><path class="v-door" d="M61 46v62"/><circle class="v-tur" cx="56" cy="34" r="4"/></g>' +
      '<path class="v-beam" d="M56 34 L170 46 L170 104 Z"/><g class="v-crate c1"><rect x="150" y="64" width="22" height="22"/><path d="M150 75h22M161 64v22"/></g><g class="v-crate c2"><rect x="196" y="-20" width="16" height="16"/><path d="M196 -12h16"/></g><g class="v-crate c3"><rect x="112" y="152" width="14" height="14"/></g><path class="v-rock" d="M226 104l9-4 8 3 3 8-5 8-10 1-6-7z"/></svg>',
    pyro:'<svg viewBox="0 0 320 150" aria-hidden="true"><g class="v-stars"><circle cx="30" cy="20" r="1"/><circle cx="90" cy="134" r="1"/><circle cx="200" cy="18" r="1.2"/><circle cx="290" cy="128" r="1"/><circle cx="150" cy="30" r=".8"/><circle cx="250" cy="60" r=".8"/></g>' +
      '<g class="v-ship"><path d="M4 54h70l12 5 14 12v18l-14 12-12 5H4l-4-5V59z"/><path d="M22 64h44v32H22z"/><path class="v-grid2" d="M33 64v32M44 64v32M55 64v32M22 80h44"/>' +
      '<path d="M74 66h12l8 7v14l-8 7H74z"/><path class="v-glass" d="M88 70l4 4v12l-4 4z"/><path d="M-2 64h4v8h-4zM-2 88h4v8h-4z"/></g>' +
      '<circle class="v-tur" cx="80" cy="58" r="3.5"/><circle class="v-tur" cx="80" cy="102" r="3.5"/>' +
      '<g class="v-me"><g transform="translate(142 80) scale(1.15)"><path d="M6 -5L-6 -19H-13L-11 -6z"/><path d="M6 5L-6 19H-13L-11 6z"/><path d="M-11 -6L-20 -11-21 -8-15 -4zM-11 6L-20 11-21 8-15 4z"/><path d="M24 0L13 -4.5-12 -6.5-19 -4V4L-12 6.5 13 4.5z"/><path class="v-glass" d="M2 -2h9l2 2-2 2H2z"/></g></g>' +
      '<path class="v-shot s1" d="M152 58h14M152 102h14"/><path class="v-shot s2" d="M152 58h14M152 102h14"/>' +
      '<g class="v-foe f1"><path d="M250 50l18-9-7 9 7 9z"/></g><g class="v-foe f2"><path d="M276 104l18-9-7 9 7 9z"/></g><g class="v-foe f3"><path d="M300 70l14-7-5 7 5 7z"/></g>' +
      '<g class="v-boom"><circle cx="224" cy="80" r="10"/><path d="M224 64v-6M240 80h6M224 96v6M208 80h-6"/></g>' +
      '<g class="v-pw"><path d="M190 120l8-5 8 5v9l-8 5-8-5z"/><path d="M195 124h6"/></g></svg>'
  };

  /* ---------- page ---------- */
  var page = null, tab = lsGet('cu-arc-tab', 'soute'), per = lsGet('cu-arc-per', 'week');
  if(GAMES.indexOf(tab) < 0) tab = 'soute';
  if(per !== 'all') per = 'week';
  function segHtml(kind, list, cur){   // sélecteur du DS (.lb-seg, celui du Classement)
    return '<div class="lb-seg cu-arc-seg" role="tablist">' + list.map(function(o){ return '<button type="button" role="tab" data-arc="' + kind + '" data-g="' + o[0] + '" aria-selected="' + (o[0] === cur) + '"' + (o[0] === cur ? ' class="on"' : '') + '>' + esc(o[1]) + '</button>'; }).join('') + '</div>';
  }
  function setSeg(kind, v){ if(!page) return; page.querySelectorAll('[data-arc="' + kind + '"]').forEach(function(x){ var on = x.getAttribute('data-g') === v; x.setAttribute('aria-selected', on); x.classList.toggle('on', on); }); }
  function lobby(){
    stopRun(); closeInvite();
    if(!page) return;
    var t = T(), lang = L(), desk = desktop();
    page.innerHTML =
      '<header class="cu-arc-head"><div class="cu-arc-hc"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div><h1 class="cu-arc-h1">' + esc(t.h) + ' <span>' + esc(t.hs) + '</span></h1><p>' + esc(t.l) + '</p></div>' +
        '<div class="cu-arc-wk"><small>' + esc(t.board) + '</small><b>' + esc(t.reset.replace('{t}', resetIn())) + '</b></div></header>' +
      (desk ? '<div class="cu-arc-grid">' + GAMES.map(function(g, i){
        var m = META[g];
        return '<article class="cu-arc-gc" data-g="' + g + '" style="--i:' + i + '">' +
          '<button type="button" class="cu-arc-vis" data-arc="' + (m.duel || m.crew ? 'mode' : 'play') + '" data-g="' + g + '" aria-label="' + esc(t.play + ' · ' + m.t[lang]) + '">' + VIS[g] + '<span class="cu-arc-play" aria-hidden="true">▶</span></button>' +
          '<div class="cu-arc-gb"><div class="cu-arc-tg"><span class="cu-arc-role">' + esc(m.role[lang]) + '</span>' + (m.duel ? '<span class="cu-arc-duel-tag">' + SW + ' ' + esc(lang === 'en' ? 'Duel' : 'Duel') + '</span>' : m.crew ? '<span class="cu-arc-duel-tag">' + CREW_IC + ' 1 – 4</span>' : '') + '<span class="cu-arc-dur">' + esc(dur(m)) + '</span></div>' +
            '<h2>' + esc(m.t[lang]) + '</h2><p>' + esc(m.s[lang]) + '</p>' +
            '<dl class="cu-arc-st"><div><dt>' + esc(t.best) + '</dt><dd data-best="' + g + '">' + (bestOf(g) ? fmt(bestOf(g)) : '<span class="muted">' + esc(t.noneMe) + '</span>') + '</dd></div>' +
              '<div><dt>' + esc(t.top) + '</dt><dd data-top="' + g + '"><span class="muted">—</span></dd></div></dl>' +
            // un seul bouton Jouer ; pour un jeu à duel, il ouvre le menu du DS (CUKit.menu) : Mode solo / Mode versus
            '<div class="cu-arc-btns"><button type="button" class="btn-primary btn-sm cu-arc-go" data-arc="' + (m.duel || m.crew ? 'mode' : 'play') + '" data-g="' + g + '">' + esc(t.play) + ' ' + (m.duel || m.crew ? '▾' : '›') + '</button></div></div></article>';
      }).join('') + '</div>' : '<div class="cu-arc-desk"><span class="cu-arc-desk-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="12"/><path d="M8 20h8M12 16v4"/></svg></span><div><b>' + esc(t.desk) + '</b><p>' + esc(t.deskS) + '</p></div></div>') +
      '<section class="cu-arc-board"><header class="cu-arc-bh"><div><h2>' + esc(t.boardT) + '</h2><p id="cuArcBS">' + esc(per === 'all' ? t.boardSA : t.boardS) + '</p></div>' +
        '<div class="cu-arc-segs">' + segHtml('tab', GAMES.map(function(g){ return [g, META[g].t[lang]]; }), tab) + segHtml('per', [['week', t.perW], ['all', t.perA]], per) + '<span class="cu-arc-csz"' + (META[tab] && META[tab].crew ? '' : ' hidden') + '>' + segHtml('csz', [['1', t.size[0]], ['2', t.size[1]], ['3', t.size[2]], ['4', t.size[3]]], String(csz)) + '</span></div></header>' +
        '<div class="cu-arc-list" id="cuArcList"><div class="cu-arc-load"><i></i><i></i><i></i></div></div></section>';
    GAMES.forEach(function(g){ loadBoard(g).then(function(v){ paintCard(g, v); if(g === tab) paintBoard(); }); });
  }
  function paintCard(g, v){
    if(!page) return; var t = T();
    var top = v && v.top && v.top[0], el = page.querySelector('[data-top="' + g + '"]'), be = page.querySelector('[data-best="' + g + '"]');
    if(el) el.innerHTML = top ? esc(top.name) + ' <b>' + fmt(top.score) + '</b>' : '<span class="muted">' + esc(v ? t.none : '—') + '</span>';
    var raw = BOARD[g] && BOARD[g].raw;
    if(raw){ var bt = null, bm = null; [1, 2, 3, 4].forEach(function(n){ var x = raw['s' + n] || {}; var tp = x.week && x.week.top && x.week.top[0]; if(tp && (!bt || tp.score > bt.score)) bt = tp; var am = x.all && x.all.me; if(am && (!bm || am.score > bm.score)) bm = am; });
      if(el) el.innerHTML = bt ? esc(bt.name) + ' <b>' + fmt(bt.score) + '</b>' : '<span class="muted">' + esc(t.none) + '</span>';
      var mineC = Math.max(bestOf(g), (bm && bm.score) || 0); if(be && mineC) be.innerHTML = fmt(mineC); return; }
    var al = v && v.all && v.all.me, mine = Math.max(bestOf(g), (v && v.me && v.me.score) || 0, (al && al.score) || 0);   // ton record de tous les temps
    if(be && mine) be.innerHTML = fmt(mine) + (al ? ' <small>#' + al.rank + '</small>' : v && v.me ? ' <small>#' + v.me.rank + '</small>' : '');
  }
  function paintBoard(){
    var box = page && page.querySelector('#cuArcList'); if(!box) return;
    var t = T(), c = BOARD[tab], v = c && c.v, mine = me(), bs = page.querySelector('#cuArcBS');
    var crewT = META[tab] && META[tab].crew, cz = page.querySelector('.cu-arc-csz'); if(cz) cz.hidden = !crewT;
    if(bs) bs.textContent = crewT ? (per === 'all' ? t.boardSCA : t.boardSC) : per === 'all' ? t.boardSA : t.boardS;
    if(!c){ box.innerHTML = '<div class="cu-arc-load"><i></i><i></i><i></i></div>'; return; }
    if(v && per === 'all') v = v.all || null;   // « tous les temps » : la même réponse du serveur (un seul appel)
    if(!v){ box.innerHTML = '<p class="cu-arc-empty">' + esc(t.boardOff) + '</p>'; return; }
    var top = v.top || [];
    if(!top.length){ box.innerHTML = '<div class="cu-arc-empty"><p>' + esc(per === 'all' ? t.boardNoneA : t.boardNone) + '</p>' + (desktop() ? '<button type="button" class="btn-secondary btn-sm" data-arc="play" data-g="' + tab + '">' + esc(t.play) + ' ›</button>' : '') + '</div>'; return; }
    var max = top[0].score || 1, isMe = function(p){ return p.id === mine || p.mine === true; }, inTop = top.some(isMe);
    box.innerHTML = '<ol class="cu-arc-rows">' + top.map(function(p, i){
      return '<li class="cu-arc-row' + (isMe(p) ? ' is-me' : '') + (p.rank <= 3 ? ' r' + p.rank : '') + '" style="--i:' + i + ';--w:' + Math.max(4, Math.round(p.score / max * 100)) + '%">' +
        '<span class="r">' + p.rank + '</span><span class="av">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" loading="lazy">' : esc((p.name || '?').charAt(0).toUpperCase())) + '</span>' +
        '<span class="n">' + esc(p.name) + (isMe(p) ? ' <em>' + esc(t.me) + '</em>' : '') + '</span><span class="s">' + fmt(p.score) + '</span><i class="bar" aria-hidden="true"></i></li>';
    }).join('') + (mine && v.me && !inTop ? '<li class="cu-arc-row is-me is-sticky"><span class="r">' + v.me.rank + '</span><span class="av">★</span><span class="n">' + esc(t.me) + '</span><span class="s">' + fmt(v.me.score) + '</span></li>' : '') + '</ol>' +
      '<p class="cu-arc-tot">' + esc(crewT ? (v.total > 1 ? t.crews.replace('{n}', v.total) : t.crew1) : v.total > 1 ? t.players.replace('{n}', v.total) : t.player) + '</p>';
  }

  function onClick(e){
    var b = e.target.closest('[data-arc]'); if(!b || !page || !page.contains(b)) return;
    var a = b.getAttribute('data-arc'), g = b.getAttribute('data-g');
    if(a === 'play'){ play(g); return; }
    if(a === 'duel'){ openInvite(); return; }
    if(a === 'mode'){ modes(g, page.querySelector('.cu-arc-go[data-g="' + g + '"]') || b); return; }
    if(a === 'tab'){ tab = g; lsSet('cu-arc-tab', g); setSeg('tab', g); paintBoard(); loadBoard(g).then(paintBoard); return; }
    if(a === 'per'){ per = g; lsSet('cu-arc-per', g); setSeg('per', g); paintBoard(); return; }
    if(a === 'csz'){ csz = +g || 1; lsSet('cu-arc-csz', String(csz)); setSeg('csz', g); GAMES.forEach(function(k){ var b = BOARD[k]; if(b && b.raw) b.v = crewPick(b.raw); }); paintBoard(); return; }
    if(a === 'lobby'){ lobby(); try{ w.scrollTo({ top:0 }); }catch(er){} return; }
    if(!run) return;
    if(a === 'reinvite' && run.duel){ var D = run.duel; invite(D.oppId, D.oppName); return; }
    if(a === 'crewInv' && run && run.crew){ openInvite('crew'); return; }
    if((a === 'crewGo' || a === 'crewAgain') && run && run.crew){ crewStart(run); return; }
    if(a === 'go'){ loadGame(run.g).then(function(){ if(run) run.begin(); }); return; }
    if(a === 'pause'){ if(run.state === 'play') run.pause(); else if(run.state === 'pause') run.resume(); return; }
    if(a === 'resume'){ run.resume(); return; }
    if(a === 'mute'){ muted = !muted; lsSet('cu-arc-mute', muted ? '1' : ''); paintMute(); if(!muted) sfx('tick'); return; }
  }
  var SOLO = '<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 3.6-6 7-6s6 2 7 6"/></svg>';
  function modes(g, anchor){
    var t = T();
    if(!w.CUKit || !w.CUKit.menu){ play(g); return; }
    var crew = META[g] && META[g].crew;
    w.CUKit.menu(anchor, [
      { k:'solo', icon:SOLO, label:t.solo, sub:crew ? t.soloC : t.soloS },
      crew ? { k:'crew', icon:CREW_IC.replace(' class="cu-arc-sw"', ''), label:t.mCrew, sub:t.mCrewS } : { k:'vs', icon:SW.replace(' class="cu-arc-sw"', ''), label:t.mVs, sub:t.mVsS }
    ], { align:'left', label:t.play, onPick:function(k){ if(k === 'solo') play(g); else if(k === 'crew') newCrewRoom(g); else openInvite(); } });
  }
  function play(g){
    if(META[g] === undefined || !page || !desktop()) return;
    startRun(g, page);
    if(!HOST) try{ var r = page.getBoundingClientRect(); if(r.top < 0 || r.top > 120) w.scrollTo({ top:Math.max(0, w.scrollY + r.top - 90), behavior:reduced ? 'auto' : 'smooth' }); }catch(e){}
  }

  function ready(fn){ if(window.CU && window.CU.register) fn(); else setTimeout(function(){ ready(fn); }, 120); }
  // page de l'arcade (site et overlay) : un seul élément, créé une fois ; la partie en cours continue quand il est déplacé
  function makePage(){
    if(page) return page;
    page = d.createElement('div'); page.id = 'cuArcPage'; page.className = 'cu-page cu-arc';
    page.addEventListener('click', onClick);
    return page;
  }
  // quitter l'arcade (autre onglet, terminal replié) : la partie solo se met en pause ; un duel pas encore lancé est abandonné
  function left(){ if(!run) return; if(run.duel){ if(run.state !== 'play') lobby(); } else if(run.state === 'play') run.pause(); }
  /* overlay en jeu : CUArcade.mount(el, hôte) place l'arcade dans el (vue « Arcade » du terminal) */
  function mount(el, host){
    if(host) HOST = host;
    makePage();
    if(page.parentNode !== el) el.appendChild(page);
    page.hidden = false;
    if(!run || page.__lang !== L()){ if(run && run.duel) return page; page.__lang = L(); lobby(); }
    else if(run.fit) run.fit();
    return page;
  }
  if(d.getElementById('view-client-dash')) ready(function(){   // site uniquement (l'overlay passe par CUArcade.mount)
    hooks(); setTimeout(hooks, 1500);   // après cu-courier.js, qui enveloppe aussi les bulles
    (function dl(n){ deepLink(); if(!deepTried && n < 30) setTimeout(function(){ dl(n + 1); }, 1000); })(0);   // ?duel=<id> dès que la session est là
    var anchor = d.getElementById('view-client-dash'); if(!anchor) return;
    makePage(); page.hidden = true;
    anchor.parentNode.insertBefore(page, anchor);
    try{ new MutationObserver(function(){ if(page.hidden) left(); }).observe(page, { attributes:true, attributeFilter:['hidden'] }); }catch(e){}
    window.CU.register('arcade', {
      el:function(){ return page; },
      onShow:function(){ if(!run || page.__lang !== L()){ if(run && run.duel) return; page.__lang = L(); lobby(); } else if(run) run.fit(); }
    });
    var orig = window.setLang;
    if(typeof orig === 'function') window.setLang = function(){ var r = orig.apply(this, arguments); page.__lang = null; if(!page.hidden && !run) { page.__lang = L(); lobby(); } return r; };
    try{ if(/[?&]tab=arcade\b/.test(location.search) || location.hash === '#arcade') setTimeout(function(){ window.CU.go('arcade'); }, 600); }catch(e){}
  });

  w.CUArcade = { mount:mount, left:left, duel:duelById, crew:crewFromInvite, crewRoom:newCrewRoom, lobby:function(){ if(page && !run) lobby(); },
    busy:function(){ return !!(run && /^(play|pause|room|count)$/.test(run.state)); },   // une partie ou une salle de duel est ouverte (pas de mise à jour automatique)
    ships:SHIPS, desktop:desktop, _run:function(){ return run; }, _open:function(D){ openDuel(D); }, open:function(g){ if(window.CU) window.CU.go('arcade'); if(g) setTimeout(function(){ play(g); }, 200); }, palette:palette, sfx:sfx, invite:openInvite };
})();
