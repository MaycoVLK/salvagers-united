/* =====================================================================
   COURIERS UNITED · Secourisme (site + overlay)
   Un joueur à terre lance un SOS en deux gestes (où, combien) ; le premier secouriste qui accepte a le job.
   Un SOS EST un job (table jobs, category = 'rescue') : mêmes fonctions serveur que les autres (job_accept, job_review,
   job_set_status, job_abandon), règles propres dans sql/2026-12-21-secourisme.sql (1 seul en cours, fermé après 15 min).

   CURescue.init({ sb, me(), lang(), host:élément, who(id)→Promise<pseudo>, online()→nombre, toast(texte, erreur), alert(carte),
                   chat(id), login(), changed(job) : la page met à jour ses listes, muted() : pas d'alerte ici, overlay:true })
   CURescue.feed(jobs, takes)  : ce que la page a déjà chargé (aucune requête de plus)
   CURescue.open()             : le bon écran : lancer un SOS, suivre le sien, ou suivre celui qu'on a accepté
   CURescue.game(evt, lieu)    : overlay · le jeu signale « downed », « dead », « respawn » (télémétrie officielle)
   CURescue.stale(job)         : SOS expiré (à cacher des listes)     CURescue.owns(job) : ouvrir ici plutôt que la fiche classique

   Télémétrie : le lieu lu dans le jeu est montré au joueur, sur son PC. Il n'est jamais envoyé ni pré-rempli
   (conditions développeur de CIG) : c'est le joueur qui choisit ce qu'il partage.
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, C = null, TTL = 15 * 60000;
  // site chargé DANS l'overlay : c'est l'overlay qui tient le SOS (une seule fenêtre, une seule alerte)
  try{ if(w.parent !== w && w.parent.CURescue && /[?&]overlay=1/.test(location.search)){ w.CURescue = Object.assign({}, w.parent.CURescue, { init:function(){}, feed:function(){}, auth:function(){} }); return; } }catch(e){}
  var TX = {
    fr:{ sos:'SOS', close:'Fermer', where:'Où es-tu <span>à terre</span> ?', whereS:'Choisis le plus proche. Tu pourras préciser juste après.', game:'Le jeu te situe ici', here:'Tu es ici', spot:'Le jeu indique', gameS:'Visible par toi seul',
      space:'Dans l\'espace', offer:'Combien tu <span>offres</span> ?', offerS:'Tu paieras dans le jeu, une fois debout.', change:'Changer', precise:'Précise l\'endroit', precisePh:'Avant-poste, grotte, vaisseau…',
      zone:'Autour de toi', calm:'Zone calme', hot:'Hostiles', send:'Maintenir · lancer le SOS', sending:'Envoi…', other:'Autre montant', back:'Retour', free:'Gratuit',
      on0:'Aucun autre pilote en ligne pour l\'instant', on1:'1 pilote en ligne va recevoir ton appel', onN:'{n} pilotes en ligne vont recevoir ton appel',
      callT:'Appel <span>en cours</span>', callS:'Reste où tu es. Dès qu\'un secouriste accepte, tu le sauras ici.', ends:'Se ferme dans', since:'Lancé depuis', cancel:'Annuler le SOS', sure:'Confirmer l\'annulation',
      comeT:'{n} <span>arrive</span>', comeS:'Accepte son invitation de groupe dans le jeu : c\'est comme ça qu\'on te retrouve.', msg:'Message', up:'Maintenir · je suis debout',
      st:['SOS lancé', 'Accepté', 'Groupe en jeu', 'Debout'], stR:['Accepté', 'Groupe en jeu', 'Sur place', 'Debout'],
      runT:'Va chercher <span>{n}</span>', runS:'Invite ce joueur dans ton groupe, dans le jeu : son marqueur te mène à lui.', copy:'Copier le pseudo', copied:'Pseudo copié', leave:'Je ne peux plus y aller', sureL:'Confirmer', runWait:'Une fois debout, ce pilote confirme et ta mission est comptée.',
      upT:'De retour <span>debout</span>', upS:'Pense à payer {r} à {n}, dans le jeu.', upS0:'{n} t\'a aidé gratuitement. Un petit merci ?', doneT:'Mission <span>réussie</span>', doneS:'{n} est debout. {r} à recevoir dans le jeu.', doneS0:'{n} est debout. Bravo, et merci.', ok:'Terminé',
      reward:'Prime', place:'Lieu', elapsed:'Temps',
      aK:'SOS · pilote à terre', aX:'{r} · {p}', aTake:'J\'y vais', aSee:'Voir', aHot:'Hostiles sur zone',
      pK:'Tu es à terre', pT:'Demander une réanimation ?', pX:'Ton appel part aux pilotes en ligne. Tu choisis ce que tu partages.', pYes:'Lancer un SOS', pNo:'Non merci',
      rT:'Tu n\'es plus à terre', rX:'Ton SOS est toujours actif.', rYes:'Fermer le SOS', rNo:'Le garder', accT:'{n} vient te chercher', accX:'Accepte son invitation de groupe dans le jeu.', lostT:'{n} ne peut plus venir', lostX:'Ton SOS est relancé auprès des autres pilotes.',
      gone:'{n} a annulé son SOS.', expired:'Personne n\'a pu venir. Ton SOS s\'est fermé, tu peux le relancer.', okCancel:'SOS annulé.', okLeave:'Le SOS est relancé auprès des autres pilotes.', okTake:'SOS accepté. Invite {n} dans ton groupe.',
      pillCall:'SOS en cours', pillCome:'{n} arrive', pillRun:'Va chercher {n}',
      err:'Ça n\'a pas marché. Réessaie.', e:{ rescue_active:'Tu as déjà un SOS en cours.', rescue_limit:'Trop de SOS en une heure. Réessaie plus tard.', job_not_open:'Trop tard : un autre secouriste a accepté.', job_full:'Trop tard : un autre secouriste a accepté.', own_job:'C\'est ton propre SOS.', jobs_category_check:'Le secourisme n\'est pas encore activé sur le serveur.', blocked:'Action impossible avec ce joueur.' } },
    en:{ sos:'SOS', close:'Close', where:'Where are you <span>down</span>?', whereS:'Pick the closest one. You can be more precise right after.', game:'The game places you here', here:'You are here', spot:'The game says', gameS:'Only visible to you',
      space:'In space', offer:'How much do you <span>offer</span>?', offerS:'You pay in game, once you\'re back up.', change:'Change', precise:'Be more precise', precisePh:'Outpost, cave, ship…',
      zone:'Around you', calm:'Area clear', hot:'Hostiles', send:'Hold · send the SOS', sending:'Sending…', other:'Other amount', back:'Back', free:'Free',
      on0:'No other pilot online right now', on1:'1 pilot online will get your call', onN:'{n} pilots online will get your call',
      callT:'Call <span>in progress</span>', callS:'Stay where you are. You\'ll know right here when a rescuer accepts.', ends:'Closes in', since:'Sent', cancel:'Cancel the SOS', sure:'Confirm cancel',
      comeT:'{n} <span>is coming</span>', comeS:'Accept their party invite in game: that\'s how they find you.', msg:'Message', up:'Hold · I\'m back up',
      st:['SOS sent', 'Accepted', 'In-game party', 'Back up'], stR:['Accepted', 'In-game party', 'On site', 'Back up'],
      runT:'Go get <span>{n}</span>', runS:'Invite this player to your party in game: their marker leads you to them.', copy:'Copy handle', copied:'Handle copied', leave:'I can\'t make it', sureL:'Confirm', runWait:'Once they\'re back up, they confirm and the mission counts.',
      upT:'Back <span>on your feet</span>', upS:'Remember to pay {r} to {n}, in game.', upS0:'{n} helped you for free. Say thanks?', doneT:'Mission <span>accomplished</span>', doneS:'{n} is back up. {r} to receive in game.', doneS0:'{n} is back up. Well done, and thank you.', ok:'Done',
      reward:'Reward', place:'Place', elapsed:'Time',
      aK:'SOS · pilot down', aX:'{r} · {p}', aTake:'I\'m going', aSee:'View', aHot:'Hostiles on site',
      pK:'You\'re down', pT:'Call for a rescue?', pX:'Your call goes to pilots online. You choose what you share.', pYes:'Send an SOS', pNo:'No thanks',
      rT:'You\'re no longer down', rX:'Your SOS is still active.', rYes:'Close the SOS', rNo:'Keep it', accT:'{n} is coming for you', accX:'Accept their party invite in game.', lostT:'{n} can\'t make it', lostX:'Your SOS is out again to the other pilots.',
      gone:'{n} cancelled their SOS.', expired:'Nobody could make it. Your SOS has closed, you can send it again.', okCancel:'SOS cancelled.', okLeave:'The SOS is out again to the other pilots.', okTake:'SOS accepted. Invite {n} to your party.',
      pillCall:'SOS in progress', pillCome:'{n} is coming', pillRun:'Go get {n}',
      err:'That didn\'t work. Try again.', e:{ rescue_active:'You already have an SOS in progress.', rescue_limit:'Too many SOS in an hour. Try again later.', job_not_open:'Too late: another rescuer accepted.', job_full:'Too late: another rescuer accepted.', own_job:'This is your own SOS.', jobs_category_check:'Rescues aren\'t enabled on the server yet.', blocked:'Not possible with this player.' } }
  };
  /* planètes et leurs lunes : le choix se fait en un geste */
  var MAP = {
    Stanton:[['Hurston', ['Arial', 'Aberdeen', 'Magda', 'Ita']], ['Crusader', ['Cellin', 'Daymar', 'Yela']], ['ArcCorp', ['Lyria', 'Wala']], ['microTech', ['Calliope', 'Clio', 'Euterpe']]],
    Pyro:[['Pyro I', []], ['Monox', []], ['Bloom', []], ['Pyro IV', []], ['Pyro V', ['Ignis', 'Vatra', 'Adir', 'Fairo', 'Fuego', 'Vuur']], ['Terminus', []]],
    Nyx:[['Nyx I', []], ['Delamar', ['Levski']]]
  };
  var CROSS = '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>';

  /* ---------------------------------------------------------------- petits outils */
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function L(){ return C && C.lang() === 'en' ? 'en' : 'fr'; }
  function T(){ return TX[L()]; }
  function num(n){ return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function money(n){ return n ? num(n) + ' aUEC' : T().free; }
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k) || ''; localStorage.setItem(k, v); }catch(e){} return ''; }
  function svg(p, c){ return '<svg class="' + (c || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  function clock(ms){ ms = Math.max(0, ms); var s = Math.floor(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s = s % 60; return (h ? h + ':' + (m < 10 ? '0' : '') : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function at(iso){ var t = new Date(iso).getTime(); return isNaN(t) ? Date.now() : t; }
  function isR(j){ return !!j && j.category === 'rescue'; }
  function stale(j){ return isR(j) && j.status === 'open' && Date.now() - at(j.updated_at || j.created_at) > TTL; }
  function alive(j){ return isR(j) && (j.status === 'full' || (j.status === 'open' && !stale(j))); }
  function hostile(j){ return /hostile/i.test(j && j.description || ''); }
  function placeOf(j){ return [j.location, j.system && j.system !== 'Any' ? j.system : ''].filter(Boolean).join(' · '); }
  function errTx(e){ var m = String(e && (e.message || e.details) || ''), k = Object.keys(T().e).filter(function(x){ return m.indexOf(x) !== -1; })[0]; return k ? T().e[k] : T().err; }
  function rpc(n, a){ return Promise.resolve(C.sb.rpc(n, a)).then(function(r){ return r || {}; }, function(e){ return { error:e }; }); }
  function online(){ var n = 0; try{ n = +C.online() || 0; }catch(e){} return Math.max(0, n - 1); }

  /* ---------------------------------------------------------------- état : mon SOS (mine) et celui que j'ai accepté (run) */
  var R = { mine:null, taker:'', takerId:'', run:null, victim:'', done:null, prompt:null, ask:false, busy:false, loc:null };
  var F = { step:'where', sys:'Stanton', body:'', note:'', pay:50000, hot:false };
  var root = null, pill = null, chan = null, chanFor = null, tickT = 0, lastFocus = null, seen = {};

  function setMine(j){
    var me = C.me(), was = R.mine;
    j = j && alive(j) ? Object.assign({}, j) : null;   // copie : la page met à jour ses propres lignes de son côté
    R.mine = j;
    if(!j){ R.taker = R.takerId = ''; if(was) R.ask = false; return Promise.resolve(); }
    if(j.status !== 'full'){
      if(was && was.id === j.id && was.status === 'full' && R.taker) say({ title:T().lostT.replace('{n}', R.taker), text:T().lostX, ms:12000 });
      R.taker = R.takerId = ''; return Promise.resolve();
    }
    if(R.takerId && was && was.id === j.id) return Promise.resolve();
    return Promise.resolve(C.sb.from('job_takers').select('taker_id,status').eq('job_id', j.id)).then(function(r){
      var x = ((r && r.data) || []).filter(function(t){ return ['accepted', 'submitted', 'validated'].indexOf(t.status) !== -1 && t.taker_id !== me; })[0]; if(!x) return;
      return C.who(x.taker_id).then(function(n){
        if(!R.mine || R.mine.id !== j.id) return;
        var fresh = !R.takerId && was && was.id === j.id && was.status === 'open';
        R.takerId = x.taker_id; R.taker = n || '—';
        if(fresh){ say({ title:T().accT.replace('{n}', R.taker), text:T().accX, ms:20000, sound:'courier' }); }
      });
    }, function(){});
  }
  function setRun(j){
    j = j && alive(j) ? Object.assign({}, j) : null;
    if(!j){ R.run = null; R.victim = ''; return Promise.resolve(); }
    var same = R.run && R.run.id === j.id; R.run = j;
    return same && R.victim ? Promise.resolve() : C.who(j.poster_id).then(function(n){ if(R.run && R.run.id === j.id) R.victim = n || '—'; });
  }
  // les listes déjà chargées par la page : jobs, et mes participations { job_id: ligne }
  function feed(jobs, takes){
    if(!C) return; listen(); var me = C.me(); if(!me){ R.mine = R.run = null; paint(); return; }
    jobs = jobs || []; takes = takes || {};
    var mine = jobs.filter(function(j){ return isR(j) && j.poster_id === me && alive(j); })[0] || null;
    var run = jobs.filter(function(j){ var t = takes[j.id]; return isR(j) && alive(j) && j.poster_id !== me && t && ['accepted', 'submitted'].indexOf(t.status) !== -1; })[0] || null;
    // une liste chargée juste avant l'envoi ne doit pas effacer le SOS qu'on vient de lancer ou d'accepter
    if(!mine && R.mine && Date.now() - (R.mine.__at || 0) < 8000) mine = R.mine;
    if(!run && R.run && Date.now() - (R.run.__at || 0) < 8000) run = R.run;
    jobs.forEach(function(j){ if(isR(j)) seen[j.id] = 1; });
    Promise.all([setMine(mine), setRun(run)]).then(paint);
  }

  /* ---------------------------------------------------------------- temps réel : canal à part, il ne gêne pas les autres s'il échoue */
  function listen(){
    var me = C.me(); if(me === chanFor) return; chanFor = me;
    if(chan){ try{ C.sb.removeChannel(chan); }catch(e){} chan = null; }
    if(!me) return;
    try{
      chan = C.sb.channel('cu-rescue' + (C.overlay ? '-ov' : ''))
        .on('postgres_changes', { event:'INSERT', schema:'public', table:'jobs', filter:'category=eq.rescue' }, function(p){ onJob(p && p.new, true); })
        .on('postgres_changes', { event:'UPDATE', schema:'public', table:'jobs', filter:'category=eq.rescue' }, function(p){ onJob(p && p.new, false); })
        .subscribe();
    }catch(e){ console.warn('rescue', e); }
  }
  function onJob(j, isNew){
    if(!isR(j)) return; var me = C.me(); if(!me) return;
    try{ C.changed(j); }catch(e){}
    if(j.poster_id === me){
      if(R.mine && R.mine.id !== j.id && !alive(j)) return;
      var had = R.mine && R.mine.id === j.id;
      if(had && j.status === 'cancelled' && !R.done && !R.closing) say({ title:T().sos, text:T().expired, ms:15000 });
      if(had || alive(j)) setMine(j).then(paint);
      return;
    }
    if(R.run && R.run.id === j.id){
      if(j.status === 'completed'){ finish('run', j, R.victim); return; }
      if(j.status === 'cancelled'){ var n = R.victim; setRun(null).then(paint); say({ title:T().sos, text:T().gone.replace('{n}', n), ms:9000 }); return; }
      if(j.status === 'open' && R.run.status === 'full'){ setRun(null).then(paint); return; }
      R.run = Object.assign(R.run, j); paint(); return;
    }
    if(j.status !== 'open'){ if(R.alertFor === j.id && R.alertClose){ try{ R.alertClose(); }catch(e){} R.alertFor = null; } return; }   // pris ou annulé : la carte disparaît
    if(isNew && !seen[j.id] && !stale(j)) ring(j);
    seen[j.id] = 1;
  }
  /* un pilote est à terre : la carte chez tous les autres */
  function ring(j){
    if(R.run || R.mine || (C.muted && C.muted())) return;
    var t = T();
    C.who(j.poster_id).then(function(n){
      R.alertFor = j.id;
      R.alertClose = C.alert({ kind:'sos', icon:'rescue', sound:'sos', k:t.aK, title:n + (hostile(j) ? ' · ' + t.aHot : ''), text:t.aX.replace('{r}', money(j.reward)).replace('{p}', placeOf(j) || '—'), ms:45000, inLive:true, job:j,
        action:function(){ if(C.see) C.see(j); },
        buttons:[{ label:t.aTake + (C.hotkey ? ' · ' + C.hotkey : ''), primary:true, fn:function(){ take(j); } }, { label:t.aSee, fn:function(){ if(C.see) C.see(j); } }] });
    });
  }
  function say(o){ if(C.muted && C.muted()) return;
    if(root && !(C.folded && C.folded()) && (R.mine || R.run)){ if(C.play) C.play(o.sound || 'courier'); return; }   // l'écran de suivi le montre déjà : le son suffit
    C.alert({ kind:'sos', icon:'rescue', sound:o.sound || 'courier', k:T().sos, title:o.title, text:o.text, ms:o.ms || 9000, inLive:true, action:function(){ if(R.mine || R.run) open(); } }); }

  /* ---------------------------------------------------------------- actions */
  function take(j){
    if(R.busy) return Promise.resolve(false); R.busy = true;
    return rpc('job_accept', { p_job:j.id }).then(function(r){
      R.busy = false;
      if(r.error){ C.toast(errTx(r.error), true); return false; }
      took(j); return true;
    });
  }
  function took(j){   // accepté (d'ici ou depuis la liste des jobs)
    if(R.alertClose){ try{ R.alertClose(); }catch(e){} R.alertClose = R.alertFor = null; }
    var x = Object.assign({}, j, { status:'full', taken:1, __at:Date.now(), __t0:Date.now() });
    try{ C.changed(x, true); }catch(e){}
    setRun(x).then(function(){ C.toast(T().okTake.replace('{n}', R.victim)); paint(); if(!C.folded || !C.folded()) open(); });
  }
  function send(btn){
    if(R.busy) return; R.busy = true; if(btn) btn.classList.add('is-busy');
    var note = F.note.trim(), loc = ((F.body || (L() === 'en' ? 'Space' : 'Espace')) + (note ? ' · ' + note : '')).slice(0, 80);
    var row = { poster_id:C.me(), category:'rescue', title:('SOS · ' + (F.body || 'Space')).slice(0, 80), description:F.hot ? 'Hostiles nearby.' : null, reward:F.pay, system:F.sys, location:loc, slots:1, proof_required:false, is_pirate:false, voice_lang:L() };
    ls('cu-rs-pay', String(F.pay)); ls('cu-rs-sys', F.sys);
    var ins = function(){ return Promise.resolve(C.sb.from('jobs').insert(row).select().single()).then(function(r){ return r || {}; }, function(e){ return { error:e }; }); };
    ins().then(function(r){ if(r.error && /voice_lang/.test(r.error.message || '')){ delete row.voice_lang; return ins(); } return r; }).then(function(r){
      R.busy = false;
      if(r.error || !r.data){ if(btn) btn.classList.remove('is-busy', 'is-done'); C.toast(errTx(r.error), true); return; }
      var j = r.data; j.__at = Date.now(); seen[j.id] = 1; F.note = ''; F.step = 'where'; F.body = ''; F.hot = false;
      closePrompt();
      try{ C.changed(j, true); }catch(e){}
      setMine(j).then(function(){ paint(true); });
      if(window.CUPts) window.CUPts.play({ sos:1, from:btn, t:L() === 'en' ? 'SOS sent' : 'SOS lancé', s:L() === 'en' ? 'Stay where you are' : 'Reste où tu es', keep:'sos', land:['.cu-rs-sonar'] });
    });
  }
  function cancel(quiet){
    var j = R.mine; if(!j || R.busy) return; R.busy = R.closing = true;
    rpc('job_set_status', { p_job:j.id, p_status:'cancelled' }).then(function(r){
      R.busy = false; setTimeout(function(){ R.closing = false; }, 4000);
      if(r.error && !/already_closed/.test(r.error.message || '')){ C.toast(errTx(r.error), true); return; }
      R.ask = false; R.mine = null; R.taker = R.takerId = ''; try{ C.changed(Object.assign({}, j, { status:'cancelled' }), true); }catch(e){}
      if(!quiet) C.toast(T().okCancel); close(); paint();
    });
  }
  function leave(){
    var j = R.run; if(!j || R.busy) return; R.busy = true;
    rpc('job_abandon', { p_job:j.id }).then(function(r){
      R.busy = false; if(r.error){ C.toast(errTx(r.error), true); return; }
      R.ask = false; R.run = null; R.victim = ''; try{ C.changed(Object.assign({}, j, { status:'open', taken:0 }), true); }catch(e){}
      C.toast(T().okLeave); close(); paint();
    });
  }
  function standUp(){
    var j = R.mine, n = R.taker, id = R.takerId; if(!j || !id || R.busy) return; R.busy = R.closing = true;
    rpc('job_review', { p_job:j.id, p_taker:id, p_ok:true }).then(function(r){
      R.busy = false; setTimeout(function(){ R.closing = false; }, 4000);
      if(r.error){ C.toast(errTx(r.error), true); paint(true); return; }
      R.doneId = id; finish('mine', Object.assign({}, j, { status:'completed' }), n);
    });
  }
  function finish(kind, j, name){
    R.done = { kind:kind, j:j, n:name }; R.ask = false;
    if(kind === 'mine'){ R.mine = null; R.taker = R.takerId = ''; } else { R.run = null; R.victim = ''; }
    try{ C.changed(j, true); }catch(e){}
    var t = T();
    if(kind === 'run' && (!root || (C.folded && C.folded()))) say({ title:t.doneT.replace(/<[^>]*>/g, ''), text:(j.reward ? t.doneS : t.doneS0).replace('{n}', name).replace('{r}', money(j.reward)), ms:15000, sound:'ach' });
    if(root) paint(true); else if(kind === 'run' && !(C.folded && C.folded()) && !(C.muted && C.muted())) open(); else paint();
  }

  /* ---------------------------------------------------------------- le jeu (télémétrie, overlay seulement) */
  function closePrompt(){ if(R.prompt){ try{ R.prompt(); }catch(e){} R.prompt = null; } }
  function game(ev, loc){
    if(!C || !C.me()) return; R.loc = loc && loc.length ? loc : R.loc;
    var t = T();
    if(ev === 'downed'){
      if(R.mine) return; closePrompt();
      R.prompt = C.alert({ kind:'sos', icon:'rescue', sound:'sos', k:t.pK, title:t.pT, text:t.pX, ms:300000, inLive:true,
        buttons:[{ label:t.pYes + (C.hotkey ? ' · ' + C.hotkey : ''), primary:true, fn:function(){ R.prompt = null; open(); } }, { label:t.pNo, fn:function(){ R.prompt = null; } }] });
    } else if(ev === 'dead' || ev === 'respawn' || ev === 'spawn'){
      closePrompt();
      if(!R.mine || ev === 'spawn') return;
      R.prompt = C.alert({ kind:'sos', icon:'rescue', k:T().sos, title:t.rT, text:t.rX, ms:120000, inLive:true,
        buttons:[{ label:t.rYes, primary:true, fn:function(){ R.prompt = null; cancel(); } }, { label:t.rNo, fn:function(){ R.prompt = null; } }] });
    }
  }

  /* ---------------------------------------------------------------- écrans */
  function mode(){ return R.done ? 'done' : R.mine ? 'mine' : R.run ? 'run' : F.step; }
  function hold(act, label){ return '<button type="button" class="cu-rs-hold" data-rs-hold="' + act + '"><i class="f"></i><span>' + esc(label) + '</span></button>'; }
  function sonar(cls){ return '<div class="cu-rs-sonar ' + (cls || '') + '" aria-hidden="true">' + (window.CUPts ? '<cu-beacon' + (cls === 'is-call' ? '' : ' ok') + '></cu-beacon>' : '<i></i><i></i><i></i>') + '<u></u><b>' + svg(CROSS) + '</b>' + (/is-come|is-run/.test(cls || '') ? '<em></em>' : '') + '</div>'; }
  function steps(list, n){ return '<ol class="cu-rs-steps">' + list.map(function(l, i){ return '<li class="' + (i < n ? 'is-done' : i === n ? 'is-now' : '') + '"><i></i><span>' + esc(l) + '</span></li>'; }).join('') + '</ol>'; }
  function facts(j, more){ var t = T(); return '<dl class="cu-rs-facts"><div><dt>' + esc(t.place) + '</dt><dd>' + esc(placeOf(j) || '—') + '</dd></div><div><dt>' + esc(t.reward) + '</dt><dd class="acc">' + esc(money(j.reward)) + '</dd></div>' + more + '</dl>'; }
  function askBtn(act, label, sure){ return '<button type="button" class="cu-rs-quiet' + (R.ask ? ' is-sure' : '') + '" data-rs="' + act + '">' + esc(R.ask ? sure : label) + '</button>'; }

  /* le lieu lu dans le jeu est MONTRÉ au joueur (repère « Tu es ici ») ; il ne remplit jamais le formulaire : c'est le joueur qui choisit et écrit ce qui part */
  function here(){ var l = C.overlay && R.loc; if(!l) return ''; for(var i = l.length - 1; i >= 0; i--) for(var s in MAP) for(var k = 0; k < MAP[s].length; k++){ var p = MAP[s][k], hit = [p[0]].concat(p[1]).filter(function(n){ return n.toLowerCase() === l[i].toLowerCase(); })[0]; if(hit) return hit; } return ''; }
  function hereC(n){ return here() === n ? ' is-here' : ''; }
  function hereT(n, t){ return here() === n ? '<em class="cu-rs-here">' + esc(t.here) + '</em>' : ''; }
  function spot(t){ var h = here(), l = C.overlay && R.loc ? R.loc[R.loc.length - 1] : ''; return l && l !== h ? '<small class="cu-rs-spot"><i></i>' + esc(t.spot) + ' <b>' + esc(l) + '</b></small>' : ''; }
  function whereHtml(t){
    var g = R.loc && C.overlay ? '<div class="cu-rs-game" title="' + esc(t.gameS) + '"><i></i><span>' + esc(t.game) + '</span><b>' + R.loc.slice(-3).map(esc).join(' <em>›</em> ') + '</b><small>' + esc(t.gameS) + '</small></div>' : '';
    return '<h2 class="cu-rs-q">' + t.where + '</h2>' + (g || '<p class="cu-rs-lead">' + esc(t.whereS) + '</p>') +
      '<div class="cu-rs-sys" role="tablist">' + Object.keys(MAP).map(function(s){ return '<button type="button" role="tab" aria-selected="' + (F.sys === s) + '" data-rs="sys" data-v="' + s + '">' + s + '</button>'; }).join('') + '</div>' +
      '<div class="cu-rs-map n' + MAP[F.sys].length + '">' + MAP[F.sys].map(function(p, i){
        return '<div class="cu-rs-pl" style="--i:' + i + '"><button type="button" class="cu-rs-p' + hereC(p[0]) + '" data-rs="body" data-v="' + esc(p[0]) + '">' + (w.CUStars && w.CUDots ? '<cu-pt class="cu-rs-orb" k="astre:' + esc(p[0]) + '"></cu-pt>' : '<i class="orb o' + (i % 6) + '" aria-hidden="true"></i>') + '<b>' + esc(p[0]) + '</b>' + hereT(p[0], t) + '</button>' +
          (p[1].length ? '<div class="cu-rs-mo">' + p[1].map(function(m){ return '<button type="button" class="' + hereC(m) + '" data-rs="body" data-v="' + esc(m) + '"><i aria-hidden="true"></i>' + esc(m) + hereT(m, t) + '</button>'; }).join('') + '</div>' : '') + '</div>'; }).join('') + '</div>' +
      '<button type="button" class="cu-rs-space" data-rs="body" data-v="">' + svg('<path d="M12 3l1.8 7.2L21 12l-7.2 1.8L12 21l-1.8-7.2L3 12l7.2-1.8z"/>') + esc(t.space) + ' · ' + esc(F.sys) + '</button>';
  }
  function offerHtml(t){
    var n = online(), amounts = [25000, 50000, 100000, 250000], own = amounts.indexOf(F.pay) === -1;
    return '<button type="button" class="cu-rs-back" data-rs="back">' + svg('<path d="M15 5l-7 7 7 7"/>') + '<b>' + esc(F.body || t.space) + '</b><span>' + esc(F.sys) + '</span><u>' + esc(t.change) + '</u></button>' +
      '<h2 class="cu-rs-q">' + t.offer + '</h2><p class="cu-rs-lead">' + esc(t.offerS) + '</p>' +
      '<div class="cu-rs-pay">' + amounts.map(function(a){ return '<button type="button" data-rs="pay" data-v="' + a + '" aria-pressed="' + (F.pay === a) + '"><b>' + num(a) + '</b><small>aUEC</small></button>'; }).join('') +
        '<label class="' + (own ? 'on' : '') + '"><input type="text" inputmode="numeric" autocomplete="off" data-rs-in="pay" value="' + (own ? num(F.pay) : '') + '" placeholder="' + esc(t.other) + '" aria-label="' + esc(t.other) + '"><small>aUEC</small></label></div>' +
      '<div class="cu-rs-two"><label class="cu-rs-f"><span>' + esc(t.precise) + '</span><input type="text" maxlength="50" autocomplete="off" data-rs-in="note" value="' + esc(F.note) + '" placeholder="' + esc(t.precisePh) + '">' + spot(t) + '</label>' +
        '<div class="cu-rs-f"><span>' + esc(t.zone) + '</span><div class="cu-rs-seg"><button type="button" data-rs="hot" data-v="0" aria-pressed="' + !F.hot + '">' + esc(t.calm) + '</button><button type="button" class="is-hot" data-rs="hot" data-v="1" aria-pressed="' + F.hot + '">' + esc(t.hot) + '</button></div></div></div>' +
      hold('send', t.send) + '<p class="cu-rs-on' + (n ? '' : ' is-0') + '"><i></i>' + esc(n > 1 ? t.onN.replace('{n}', n) : n === 1 ? t.on1 : t.on0) + '</p>';
  }
  function mineHtml(t){
    var j = R.mine, come = j.status === 'full', t0 = at(j.created_at), end = at(j.updated_at || j.created_at) + TTL;
    return '<div class="cu-rs-live">' + sonar(come ? 'is-come' : 'is-call') + '<div class="cu-rs-info">' +
      '<h2 class="cu-rs-q">' + (come ? t.comeT.replace('{n}', esc(R.taker || '…')) : t.callT) + '</h2><p class="cu-rs-lead">' + esc(come ? t.comeS : t.callS) + '</p>' +
      steps(t.st, come ? 2 : 1) +
      facts(j, '<div><dt>' + esc(come ? t.elapsed : t.ends) + '</dt><dd class="mono" data-rs-' + (come ? 'up="' + t0 : 'down="' + end) + '">' + clock(come ? Date.now() - t0 : end - Date.now()) + '</dd></div>') +
      '<div class="cu-rs-acts">' + (come ? hold('up', t.up) + '<button type="button" class="cu-rs-btn" data-rs="chat" data-v="' + esc(R.takerId) + '">' + esc(t.msg) + '</button>' : '') + askBtn('cancel', t.cancel, t.sure) + '</div></div></div>';
  }
  function runHtml(t){
    var j = R.run, t0 = j.__t0 || at(j.updated_at || j.created_at);
    return '<div class="cu-rs-live">' + sonar('is-run') + '<div class="cu-rs-info">' +
      '<h2 class="cu-rs-q">' + t.runT.replace('{n}', esc(R.victim || '…')) + '</h2><p class="cu-rs-lead">' + esc(t.runS) + '</p>' + steps(t.stR, 1) +
      (hostile(j) ? '<p class="cu-rs-warn">' + svg('<path d="M12 4 21 20H3z"/><path d="M12 10v5M12 17.4v.2"/>') + esc(t.aHot) + '</p>' : '') +
      facts(j, '<div><dt>' + esc(t.elapsed) + '</dt><dd class="mono" data-rs-up="' + t0 + '">' + clock(Date.now() - t0) + '</dd></div>') +
      '<div class="cu-rs-acts"><button type="button" class="cu-rs-btn is-p" data-rs="copy" data-v="' + esc(R.victim) + '">' + esc(t.copy) + '</button><button type="button" class="cu-rs-btn" data-rs="chat" data-v="' + esc(j.poster_id) + '">' + esc(t.msg) + '</button>' + askBtn('leave', t.leave, t.sureL) + '</div>' +
      '<p class="cu-rs-foot">' + esc(t.runWait) + '</p></div></div>';
  }
  function doneHtml(t){
    var x = R.done, mine = x.kind === 'mine', s = mine ? (x.j.reward ? t.upS : t.upS0) : (x.j.reward ? t.doneS : t.doneS0);
    return '<div class="cu-rs-live is-done">' + sonar('is-ok') + '<div class="cu-rs-info"><h2 class="cu-rs-q">' + (mine ? t.upT : t.doneT) + '</h2><p class="cu-rs-lead">' + esc(s.replace('{n}', x.n).replace('{r}', money(x.j.reward))) + '</p>' +
      '<div class="cu-rs-acts"><button type="button" class="cu-rs-btn is-p" data-rs="x">' + esc(t.ok) + '</button>' + (mine ? '<button type="button" class="cu-rs-btn" data-rs="copy" data-v="' + esc(x.n) + '">' + esc(t.copy) + '</button><button type="button" class="cu-rs-btn" data-rs="chat" data-v="' + esc(R.doneId || '') + '">' + esc(t.msg) + '</button>' : '') + '</div></div></div>';
  }

  /* l'écran n'est redessiné que s'il change vraiment : la saisie et les animations ne sautent pas */
  function sig(){ var j = R.mine || R.run || (R.done && R.done.j) || {}; return [mode(), L(), F.sys, F.body, j.id, j.status, j.updated_at, R.taker, R.victim, R.ask, (R.loc || []).join('>')].join('|'); }
  function paint(force){
    paintPill();
    if(!root) return;
    var s = sig(), m = mode(); if(!force && root.__sig === s) return;
    var same = root.__m === m; root.__sig = s; root.__m = m;
    var t = T(), box = root.querySelector('.cu-rs-body');
    root.setAttribute('data-m', m); root.classList.toggle('is-come', m === 'mine' && R.mine.status === 'full'); root.setAttribute('aria-label', t.sos); root.querySelector('.cu-rs-x').setAttribute('aria-label', t.close);
    box.classList.toggle('is-still', same);
    box.innerHTML = m === 'where' ? whereHtml(t) : m === 'offer' ? offerHtml(t) : m === 'mine' ? mineHtml(t) : m === 'run' ? runHtml(t) : doneHtml(t);
    if(!same){ root.scrollTop = 0; box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); }
  }
  function tick(){
    if(R.mine && !alive(R.mine)){ var was = R.mine; R.mine = null; R.taker = R.takerId = ''; if(was.status === 'open') say({ title:T().sos, text:T().expired, ms:15000 }); try{ C.changed(was, true); }catch(e){} paint(); }
    [root, pill].forEach(function(x){ if(!x) return;
      [].forEach.call(x.querySelectorAll('[data-rs-up]'), function(e){ e.textContent = clock(Date.now() - +e.getAttribute('data-rs-up')); });
      [].forEach.call(x.querySelectorAll('[data-rs-down]'), function(e){ e.textContent = clock(+e.getAttribute('data-rs-down') - Date.now()); }); });
  }
  /* pastille : le SOS reste sous les yeux quand la fenêtre est fermée */
  function paintPill(){
    var j = R.mine || R.run, show = !!j && !root;
    if(C.badge) C.badge(!!j, !!(R.run || (R.mine && R.mine.status === 'full')));
    clearInterval(tickT); if(j || root) tickT = setInterval(tick, 1000);
    d.body.classList.toggle('cu-rs-pilled', show && !C.pillHost);
    if(!show){ if(pill) pill.hidden = true; return; }
    if(!pill){ pill = d.createElement('button'); pill.type = 'button'; pill.className = 'cu-rs-pill' + (C.pillHost ? ' cu-mp-pill' : ''); pill.addEventListener('click', function(e){ e.stopPropagation(); open(); }); (C.pillHost || d.body).appendChild(pill); }
    var t = T(), come = R.mine && j.status === 'full', tx = R.mine ? (come ? t.pillCome.replace('{n}', R.taker || '…') : t.pillCall) : t.pillRun.replace('{n}', R.victim || '…');
    var tm = R.mine && !come ? 'data-rs-down="' + (at(j.updated_at || j.created_at) + TTL) + '"' : 'data-rs-up="' + (R.mine ? at(j.created_at) : j.__t0 || at(j.updated_at || j.created_at)) + '"';
    var h = '<i>' + svg(CROSS) + '</i><span><small>' + esc(placeOf(j)) + '</small><b>' + esc(tx) + '</b></span><em class="mono" ' + tm + '></em>';
    if(pill.__h !== h){ pill.__h = h; pill.innerHTML = h; }
    pill.hidden = false; pill.classList.toggle('is-ok', !!(come || R.run)); tick();
  }

  /* ---------------------------------------------------------------- fenêtre */
  function open(){
    if(!C) return;
    if(!C.me()){ if(C.login) C.login(); return; }
    if(root){ paint(true); return; }
    closePrompt(); if(C.folded && C.folded() && C.unfold) C.unfold();
    F.step = 'where'; F.sys = MAP[ls('cu-rs-sys')] ? ls('cu-rs-sys') : 'Stanton'; F.pay = Math.min(1e9, parseInt(ls('cu-rs-pay'), 10)) || 50000; R.ask = false;
    if(R.loc) Object.keys(MAP).forEach(function(s){ if(R.loc.some(function(x){ return x.toLowerCase().indexOf(s.toLowerCase()) === 0; })) F.sys = s; });   // seulement l'onglet affiché ; le lieu, c'est le joueur qui le choisit
    lastFocus = d.activeElement;
    root = d.createElement('div'); root.className = 'cu-rs' + (C.overlay ? ' is-ov' : ''); root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.tabIndex = -1;
    root.innerHTML = '<div class="cu-rs-bg" aria-hidden="true"></div><header class="cu-rs-top"><span>' + svg(CROSS) + 'SOS</span><button type="button" class="cu-rs-x" data-rs="x">' + svg('<path d="M6 6l12 12M18 6 6 18"/>') + '</button></header><div class="cu-rs-body"></div>';
    root.addEventListener('click', onClick); root.addEventListener('input', onInput);
    root.addEventListener('pointerdown', holdDown); ['pointerup', 'pointerleave', 'pointercancel'].forEach(function(e){ root.addEventListener(e, holdUp); });
    root.addEventListener('contextmenu', function(e){ if(e.target.closest('[data-rs-hold]')) e.preventDefault(); });
    d.addEventListener('keydown', onKey, true);
    C.host().appendChild(root); d.documentElement.classList.add('cu-rs-open');
    paint(true); try{ root.focus({ preventScroll:true }); }catch(e){}
    if(C.opened) C.opened(true);
  }
  function close(){
    if(!root) return; var r = root; root = null; holdUp();
    d.removeEventListener('keydown', onKey, true); d.documentElement.classList.remove('cu-rs-open');
    R.done = null; R.ask = false;
    r.classList.add('out'); setTimeout(function(){ r.remove(); }, 200);
    paint(); try{ if(lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll:true }); }catch(e){}
    if(C.opened) C.opened(false);
  }
  function onKey(e){
    if(!root) return;
    if(e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); if(mode() === 'offer'){ F.step = 'where'; paint(); } else close(); return; }
    if(e.key === 'Tab'){ var l = [].filter.call(root.querySelectorAll('button, input'), function(x){ return x.offsetWidth; }); if(!l.length) return; var a = d.activeElement, f = l[0], z = l[l.length - 1];
      if(!root.contains(a)){ e.preventDefault(); f.focus(); } else if(e.shiftKey && (a === f || a === root)){ e.preventDefault(); z.focus(); } else if(!e.shiftKey && a === z){ e.preventDefault(); f.focus(); } }
  }
  function onInput(e){
    var k = e.target.getAttribute('data-rs-in');
    if(k === 'note') F.note = e.target.value;
    if(k === 'pay'){ var n = parseInt(e.target.value.replace(/\D/g, '').slice(0, 10), 10) || 0; F.pay = Math.min(n, 1e9); e.target.value = n ? num(F.pay) : ''; e.target.parentNode.classList.add('on');
      [].forEach.call(root.querySelectorAll('[data-rs="pay"]'), function(b){ b.setAttribute('aria-pressed', 'false'); }); }
  }
  function onClick(e){
    e.stopPropagation();
    var h = e.target.closest('[data-rs-hold]'); if(h){ if(e.detail === 0) fire(h); return; }   // à la souris il faut maintenir ; le clavier valide directement
    var b = e.target.closest('[data-rs]'); if(!b) return; var a = b.getAttribute('data-rs'), v = b.getAttribute('data-v');
    if(a !== 'cancel' && a !== 'leave') R.ask = false;
    if(a === 'x') close();
    else if(a === 'sys'){ F.sys = v; paint(); }
    else if(a === 'body'){ F.body = v; F.step = 'offer'; paint(); }
    else if(a === 'back'){ F.step = 'where'; paint(); }
    else if(a === 'pay'){ F.pay = +v; [].forEach.call(root.querySelectorAll('[data-rs="pay"]'), function(x){ x.setAttribute('aria-pressed', x === b); }); var i = root.querySelector('[data-rs-in="pay"]'); i.value = ''; i.parentNode.classList.remove('on'); }
    else if(a === 'hot'){ F.hot = v === '1'; [].forEach.call(b.parentNode.children, function(x){ x.setAttribute('aria-pressed', x === b); }); }
    else if(a === 'chat'){ close(); if(v) C.chat(v); }
    else if(a === 'copy') copy(v);
    else if(a === 'cancel'){ if(R.ask) cancel(); else { R.ask = true; paint(); } }
    else if(a === 'leave'){ if(R.ask) leave(); else { R.ask = true; paint(); } }
  }
  function copy(v){
    var ok = function(){ C.toast(T().copied); }, old = function(){ var i = d.createElement('textarea'); i.value = v; i.style.cssText = 'position:fixed;opacity:0'; d.body.appendChild(i); i.select(); try{ d.execCommand('copy'); ok(); }catch(e){} i.remove(); };
    try{ navigator.clipboard.writeText(v).then(ok, old); }catch(e){ old(); }
  }
  /* bouton à maintenir : 0,65 s, le même geste que sur les jobs */
  var hd = null;
  function holdDown(e){ var b = e.target.closest('[data-rs-hold]'); if(!b || e.button || b.classList.contains('is-busy')) return; b.classList.add('is-holding'); hd = { b:b, t:setTimeout(function(){ var x = hd && hd.b; hd = null; if(x){ x.classList.remove('is-holding'); fire(x); } }, 650) }; }
  function holdUp(){ if(!hd) return; clearTimeout(hd.t); hd.b.classList.remove('is-holding'); hd = null; }
  function fire(b){ if(b.classList.contains('is-busy')) return; b.classList.add('is-done'); if(navigator.vibrate) try{ navigator.vibrate(30); }catch(e){} var a = b.getAttribute('data-rs-hold'); if(a === 'send') send(b); else if(a === 'up') standUp(); }

  w.CURescue = { ICON:CROSS,
    init:function(o){ C = o; listen(); }, auth:function(){ if(C) listen(); }, feed:feed, open:open, close:close, take:take, took:took, game:game, stale:stale, hostile:hostile, prompt:function(){ return !!R.prompt; },
    owns:function(j){ return alive(j) && ((R.mine && R.mine.id === j.id) || (R.run && R.run.id === j.id)); }, isOpen:function(){ return !!root; }, state:function(){ return R; }, place:function(l){ R.loc = l && l.length ? l : null; if(root && mode() === 'where') paint(); }, repaint:function(){ paint(true); } };
})();
