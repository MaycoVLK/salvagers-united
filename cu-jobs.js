/* =====================================================================
   COURIERS UNITED · Module JOBS (contrats entre joueurs)
   - Tableau public des jobs (primes, équipages, taxis, escortes...).
   - Un joueur connecté publie un job (« jobber ») ; n'importe quel joueur connecté peut l'accepter.
   - Preuve par capture d'écran, validation par le jobber, statistiques des deux côtés.
   Données : tables public.jobs + public.job_takers et fonctions RPC (voir sql/2026-11-29-jobs.sql).
   Si le SQL n'est pas encore lancé, la page l'indique proprement au lieu de planter.
   ===================================================================== */
(function(){
  'use strict';
  // vaisseaux suggérés dans le formulaire (CUKit.combo, design system : <input data-combo="ship">)
  var SHIPS = ['Carrack','Cutlass Black','Constellation Andromeda','Freelancer MAX','Hammerhead','Polaris','Reclaimer','Vulture','Prospector','MOLE','Arrastra','Starfarer','C2 Hercules','Caterpillar','Corsair','Redeemer','Valkyrie','Avenger Titan','Gladius','Arrow','Hornet Mk II','F7A','Pisces','Zeus Mk II ES','Perseus','Idris-P'];
  (window.CU_COMBOS = window.CU_COMBOS || {}).ship = { items:function(q){ return window.CUKit ? window.CUKit.combo.filter(SHIPS, q, function(n){ return n; }, 8).map(function(n){ return { v:n }; }) : []; } };
  var d = document;
  function ready(fn){ if(window.CU && typeof sb !== 'undefined') fn(); else setTimeout(function(){ ready(fn); }, 60); }
  function $(id){ return d.getElementById(id); }
  function me(){ try{ return session ? session.user.id : null; }catch(e){ return null; } }
  function fmtN(n){ try{ return fmtNum(n || 0); }catch(e){ return String(n || 0); } }
  function toast(m, bad){ try{ toastShow(m, bad); }catch(e){} }
  // job / event pirate rejoint : le site passe en mode pirate (cu-sell.js)
  function pirateMode(id){ try{ var j = (S.jobs || []).filter(function(x){ return x.id === id; })[0]; if(window.CUSell && window.CUSell.pirateJob) window.CUSell.pirateJob(j); }catch(e){} }

  /* ------------------------------------------------------------------ textes */
  var TXT = {
    fr:{
      k:'Jobs · contrats entre joueurs', a:'Le tableau', b:'des jobs',
      l:'Primes, recrutement d\'équipage, taxis, escortes… Publie une mission ou accepte-en une : la récompense se règle en aUEC, dans le jeu.',
      post:'+ Publier un job', mine:'Mes missions', cap:'Verrouillage cible',
      tabs:{ board:'Tableau', mine:'Mes jobs', posted:'Mes jobs publiés', missions:'Mes missions', courier:'Livraisons coursier' },
      mj:{ all:'Tout', host:'J\'organise', take:'Je participe', todo:'À traiter', todoS:'Ces jobs attendent une action de ta part.', live:'En cours', hist:'Historique',
        rHost:'Organisateur', rCo:'Co-orga', rTake:'Participant', aProofs:'{n} preuve(s) à vérifier', aSend:'Envoie ta preuve', aResend:'Preuve refusée · renvoie-la',
        sTodo:'À traiter', sLive:'En cours', sDone:'Réussis', sEarn:'aUEC gagnés', more:'Voir tout l\'historique ({n})', less:'Réduire',
        emptyT:'Rien pour l\'instant', emptyS:'Publie un job ou rejoins-en un : tout ce que tu organises et tout ce à quoi tu participes s\'affichera ici.', browse:'Parcourir le tableau', noneF:'Rien dans ce filtre pour l\'instant.' },
      st:{ open:'Jobs ouverts', events:'Events ouverts', bounty:'Primes ouvertes' },
      stP:{ posted:'Publiés', active:'En cours', completed:'Terminés', paid:'aUEC versés' },
      stM:{ active:'En cours', validated:'Validées', earned:'aUEC gagnés', abandoned:'Abandons' },
      all:'Tous', legal:'Légal', pirate:'Pirate', anySys:'Tous les systèmes', anywhere:'Partout',
      ph:'Rechercher un job, une cible, un lieu…',
      cat:{ event:'Event', bounty:'Prime', crew:'Équipage', taxi:'Taxi', escort:'Escorte', cargo:'Ravitaillement', mining:'Minage', salvage:'Salvage', rescue:'Secourisme', other:'Autre' },
      status:{ open:'Ouvert', full:'Complet', completed:'Terminé', cancelled:'Annulé' },
      tstatusRej:'Participation refusée', rejHint:'L\'organisateur a refusé ta place. Tu peux rejoindre un autre vaisseau ci-dessus.', tstatus:{ approved:'Participation confirmée', accepted:'Acceptée', submitted:'Preuve envoyée', validated:'Validée', rejected:'Preuve refusée', abandoned:'Abandonnée' },
      reward:'Récompense', perSlot:'par joueur', slots:'Places', target:'Cible', by:'Publié par', proofReq:'Preuve demandée',
      view:'Voir', accept:'Accepter le job', abandon:'Abandonner', sendProof:'Envoyer la preuve', contact:'Contacter',
      cancel:'Annuler le job', close:'Job complété', closeEv:'Event terminé', noCrew:'Personne n\'a encore rejoint. Tu pourras le marquer terminé dès qu\'un joueur sera inscrit ; en attendant, tu peux l\'annuler.', approve:'Approuver', okApprove:'Participation confirmée.', confirmCloseEv:'Marquer l\'event comme terminé ? Les joueurs approuvés obtiennent leur mission réussie (carrière Jobber).', okCloseEv:'Event terminé. Bravo à l\'équipage !', cancelEv:'Annuler l\'event', validate:'Valider', reject:'Refuser', takers:'Joueurs sur ce job',
      noTakers:'Personne n\'a encore accepté ce job.', proof:'Preuve', note:'Note', noProof:'Pas encore de preuve.',
      yourMission:'Ta mission', proofHint:'Ajoute une capture d\'écran qui prouve que la mission est faite, et une note si besoin.',
      file:'Capture d\'écran', notePh:'ex : Cible abattue à Ruin Station, 21:40', send:'Envoyer',
      emptyBoard:'Aucun job ne correspond à ces filtres.', emptyBoardAll:'Le tableau est vide pour l\'instant. Sois le premier à publier un job !',
      emptyPosted:'Tu n\'as encore publié aucun job.', emptyMissions:'Tu n\'as encore accepté aucun job.',
      setupT:'Le module Jobs attend sa base de données', setupS:'L\'administrateur doit lancer le fichier SQL « 2026-11-29-jobs.sql » dans Supabase. Ensuite, recharge la page.',
      fs1:'Type de mission', fs1s:'Ce que tu proposes, et en quelle langue on parle en vocal.', fs2:'L\'essentiel', fs2s:'Ce que les joueurs voient en premier sur le tableau.', fs3:'Équipage & horaire', fs4:'Détails', fs4s:'Description, image, preuve demandée · facultatif', fPv:'Aperçu', fPvS:'C\'est ainsi que ton annonce apparaîtra sur le tableau.', draftR:'Brouillon restauré', draftX:'Repartir de zéro', fT:'Publier un job', fCat:'Type de job', fMode:'Nature', fVoice:'Langue en vocal', voice:{ fr:'Français', en:'English', both:'FR + EN' }, voiceT:'Vocal', fTitle:'Titre', fTitlePh:'ex : Prime sur un pirate de Ruin Station',
      fDesc:'Détails', fDescPh:'Ce qu\'il faut faire, les conditions, le rendez-vous…', fReward:'Récompense (aUEC, par joueur)',
      noReward:'Sans récompense', cohost:'Co-organisateur', cohostHint:'Il pourra modifier l\'event, approuver les joueurs et le marquer comme terminé.', cohostPh:'Pseudo du joueur…', cohostNone:'Aucun co-organisateur', cohostSet:'Nommer', cohostDel:'Retirer', cohostYou:'Tu es co-organisateur de cet event.', okCohost:'Co-organisateur mis à jour.', errV7:'le co-organisateur n\'est pas encore activé : lance le SQL « Jobs v7 ».', noMatch:'Aucun joueur trouvé', edit:'Modifier', fEdit:'Modifier le job', fEditEv:'Modifier l\'event', fSave:'Enregistrer', okEdit:'Modifications enregistrées. L\'annonce Discord est à jour.', errV5:'la modification n\'est pas encore activée : lance le SQL « Jobs v5 ».', crewOn:'équipage à bord', fEditHint:'La catégorie ne change pas. Un vaisseau avec de l\'équipage à bord ne peut pas être retiré ni avoir moins de places que de joueurs.', mySeat:'Ma place à bord', mySeatNone:'Je ne monte pas à bord', leave:'Quitter ma place', evT:'Events à venir', evS:'Les prochains events organisés par des joueurs : clique pour voir le détail et prendre ta place.', evAll:'Tous les events', okSeat:'Place réservée.', fWhen:'Date et heure', fWhenOpt:'Date et heure (facultatif)', fWhenReq:'Pour un event, indique la date et l\'heure.',
      fShips:'Vaisseaux et places', fShipsHint:'Ajoute les vaisseaux de l\'opération et le nombre de places à bord : chaque joueur choisit son vaisseau. Sans vaisseau, le job garde un simple nombre de places.',
      fShip1:'vaisseau', fShipPh:'Vaisseau (ex : Carrack)', fShipAdd:'+ Ajouter un vaisseau', fShipDel:'Retirer ce vaisseau', fShipErr:'Donne au moins un vaisseau à ton event.',
      errV3:'Les events et les vaisseaux ne sont pas encore activés : l\'administrateur doit lancer le SQL « Jobs v3 ».',
      ships:'Vaisseaux', join:'Rejoindre', when:'Quand', seats:'places', openSeat:'Place libre', yourShip:'Ton vaisseau', crewList:'Équipage', full:'Complet',
      fSlots:'Nombre de places', fSys:'Système', fLoc:'Lieu (facultatif)', fLocPh:'ex : Ruin Station, Lorville…',
      fPhoto:'Photo (facultatif)', fPhotoHint:'Sans photo, un pictogramme du type de job est affiché.', fPhotoPick:'Choisir une image', fPhotoDel:'Retirer', errPhoto:'Photo non enregistrée : la base n\'a pas encore la colonne photo_url. Le job est publié sans photo.', errBig:'Image trop lourde (8 Mo max).',
      fTarget:'Cible (pseudo RSI)', fTargetPh:'ex : Vandal42', fProof:'Demander une capture d\'écran comme preuve', fSubmit:'Publier le job', fCancel:'Annuler',
      fRules:'Les échanges se règlent en jeu. Reste dans les règles de Star Citizen : pas de triche, pas de harcèlement hors jeu.',
      okPost:'Job publié !', pubT:'Job publié', pubS:'Visible par tous les joueurs', pubO:'Visible par ton organisation', okAccept:'Job accepté. Bonne chasse !', okAbandon:'Job abandonné.', okProof:'Preuve envoyée au jobber.',
      okValid:'Mission validée.', okReject:'Preuve refusée.', okCancel:'Job annulé.', okClose:'Job complété.',
      errTitle:'Le titre doit faire au moins 3 caractères.', errGeneric:'Action impossible : ',
      confirmAbandon:'Abandonner ce job ? Ta place sera libérée.', confirmCancel:'Annuler ce job ? Les joueurs qui l\'ont accepté seront prévenus.',
      confirmClose:'Marquer ce job comme complété ?', pending:'{n} preuve(s) à vérifier',
      dashT:'Jobs', dashS:'Tes missions et les jobs que tu as publiés.', dashGo:'Tableau des jobs', dashNewT:'Nouveau : le tableau des jobs',
      dashNewS:'Primes, équipages, taxis : publie ou accepte des missions entre joueurs.', you:'toi', guestAccept:'Se connecter pour accepter',
      org:{ k:'Pour qui', q:'Pour <span>qui</span> ?', all:'Tout le monde', allS:'Visible par tous les joueurs de CU.', onlyS:'Visible par tes membres seulement.', open:'Ouvrir à tous', openQ:'Ouvrir ce job à tous les joueurs de CU ? Il sera aussi annoncé sur le Discord de CU.', okOpen:'Le job est maintenant visible par tous.' },
      err:{ cohost_not_in_org:'le co-organisateur doit être dans ton organisation.', org_outsiders:'un joueur extérieur à ton organisation a déjà une place : le job reste public.', no_org:'tu n\'es plus dans une organisation.', self_review:'tu ne peux pas t\'approuver toi-même.', cohost_self:'tu es déjà l\'organisateur.', cohost_not_found:'joueur introuvable.', cohost_group_only:'réservé aux events et opérations avec vaisseaux.', bad_title:'le titre doit faire au moins 3 caractères.', event_needs_date:'un event a besoin d\'une date.', event_needs_ship:'un event a besoin d\'au moins un vaisseau.', ship_has_crew:'un vaisseau avec de l\'équipage à bord ne peut pas être retiré.', ship_required:'choisis un vaisseau.', ship_full:'ce vaisseau est complet.', ship_not_found:'ce vaisseau n\'existe plus.', own_job:'c\'est ton propre job.', job_not_open:'ce job n\'est plus ouvert.', already_taken:'tu as déjà accepté ce job.', job_full:'ce job est complet.', not_taker:'tu n\'es pas sur ce job.', not_poster:'seul le jobber peut faire ça.', already_closed:'ce job est déjà fermé.', no_participant:'personne n\'a rejoint : tu peux seulement l\'annuler.', nothing_to_review:'rien à valider pour ce joueur.' }
    },
    en:{
      k:'Jobs · player contracts', a:'The job', b:'board',
      l:'Bounties, crew recruitment, taxis, escorts… Post a mission or take one: the reward is paid in aUEC, in game.',
      post:'+ Post a job', mine:'My missions', cap:'Target lock',
      tabs:{ board:'Board', mine:'My jobs', posted:'My posted jobs', missions:'My missions', courier:'Courier runs' },
      mj:{ all:'All', host:'Hosting', take:'Joined', todo:'Action needed', todoS:'These jobs are waiting for you.', live:'In progress', hist:'History',
        rHost:'Host', rCo:'Co-host', rTake:'Crew', aProofs:'{n} proof(s) to review', aSend:'Send your proof', aResend:'Proof rejected · send it again',
        sTodo:'Action needed', sLive:'In progress', sDone:'Completed', sEarn:'aUEC earned', more:'Show full history ({n})', less:'Show less',
        emptyT:'Nothing here yet', emptyS:'Post a job or join one: everything you host and everything you take part in shows up here.', browse:'Browse the board', noneF:'Nothing in this filter yet.' },
      st:{ open:'Open jobs', events:'Open events', bounty:'Open bounties' },
      stP:{ posted:'Posted', active:'In progress', completed:'Completed', paid:'aUEC paid' },
      stM:{ active:'In progress', validated:'Approved', earned:'aUEC earned', abandoned:'Abandoned' },
      all:'All', legal:'Lawful', pirate:'Pirate', anySys:'All systems', anywhere:'Anywhere',
      ph:'Search a job, a target, a place…',
      cat:{ event:'Event', bounty:'Bounty', crew:'Crew', taxi:'Taxi', escort:'Escort', cargo:'Supply', mining:'Mining', salvage:'Salvage', rescue:'Rescue', other:'Other' },
      status:{ open:'Open', full:'Full', completed:'Done', cancelled:'Cancelled' },
      tstatusRej:'Participation declined', rejHint:'The host declined your seat. You can join another ship above.', tstatus:{ approved:'Participation confirmed', accepted:'Accepted', submitted:'Proof sent', validated:'Approved', rejected:'Proof rejected', abandoned:'Abandoned' },
      reward:'Reward', perSlot:'per player', slots:'Slots', target:'Target', by:'Posted by', proofReq:'Proof required',
      view:'View', accept:'Accept job', abandon:'Abandon', sendProof:'Send proof', contact:'Contact',
      cancel:'Cancel job', close:'Job completed', closeEv:'Event finished', noCrew:'Nobody has joined yet. You can mark it finished once a player signs up; meanwhile, you can cancel it.', approve:'Approve', okApprove:'Participation confirmed.', confirmCloseEv:'Mark the event as finished? Approved players get a successful mission (Jobber career).', okCloseEv:'Event finished. Well done, crew!', cancelEv:'Cancel the event', validate:'Approve', reject:'Reject', takers:'Players on this job',
      noTakers:'Nobody has accepted this job yet.', proof:'Proof', note:'Note', noProof:'No proof yet.',
      yourMission:'Your mission', proofHint:'Add a screenshot proving the mission is done, and a note if needed.',
      file:'Screenshot', notePh:'e.g. Target down at Ruin Station, 21:40', send:'Send',
      emptyBoard:'No job matches these filters.', emptyBoardAll:'The board is empty for now. Be the first to post a job!',
      emptyPosted:'You haven\'t posted any job yet.', emptyMissions:'You haven\'t accepted any job yet.',
      setupT:'The Jobs module is waiting for its database', setupS:'The administrator needs to run the SQL file "2026-11-29-jobs.sql" in Supabase. Then reload the page.',
      fs1:'Mission type', fs1s:'What you offer, and which language is spoken on voice.', fs2:'The essentials', fs2s:'What players see first on the board.', fs3:'Crew & schedule', fs4:'Details', fs4s:'Description, image, proof required · optional', fPv:'Preview', fPvS:'This is how your listing will look on the board.', draftR:'Draft restored', draftX:'Start over', fT:'Post a job', fCat:'Job type', fMode:'Nature', fVoice:'Voice language', voice:{ fr:'Français', en:'English', both:'FR + EN' }, voiceT:'Voice', fTitle:'Title', fTitlePh:'e.g. Bounty on a Ruin Station pirate',
      fDesc:'Details', fDescPh:'What to do, conditions, meeting point…', fReward:'Reward (aUEC, per player)',
      noReward:'No reward', cohost:'Co-host', cohostHint:'They can edit the event, approve players and mark it as finished.', cohostPh:'Player name…', cohostNone:'No co-host', cohostSet:'Appoint', cohostDel:'Remove', cohostYou:'You are a co-host of this event.', okCohost:'Co-host updated.', errV7:'co-hosts aren\'t enabled yet: run the "Jobs v7" SQL.', noMatch:'No player found', edit:'Edit', fEdit:'Edit the job', fEditEv:'Edit the event', fSave:'Save', okEdit:'Changes saved. The Discord post is up to date.', errV5:'editing isn\'t enabled yet: run the "Jobs v5" SQL.', crewOn:'crew on board', fEditHint:'The category can\'t change. A ship with crew on board can\'t be removed or get fewer seats than players.', mySeat:'My seat on board', mySeatNone:'I\'m not boarding', leave:'Leave my seat', evT:'Upcoming events', evS:'The next events hosted by players: click to see the details and grab your seat.', evAll:'All events', okSeat:'Seat booked.', fWhen:'Date and time', fWhenOpt:'Date and time (optional)', fWhenReq:'For an event, set the date and time.',
      fShips:'Ships and seats', fShipsHint:'Add the ships of the operation and how many seats each one has: every player picks a ship. Without ships, the job keeps a simple slot count.',
      fShip1:'ship', fShipPh:'Ship (e.g. Carrack)', fShipAdd:'+ Add a ship', fShipDel:'Remove this ship', fShipErr:'Add at least one ship to your event.',
      errV3:'Events and ships are not enabled yet: the administrator needs to run the "Jobs v3" SQL.',
      ships:'Ships', join:'Join', when:'When', seats:'seats', openSeat:'Open seat', yourShip:'Your ship', crewList:'Crew', full:'Full',
      fSlots:'Number of slots', fSys:'System', fLoc:'Location (optional)', fLocPh:'e.g. Ruin Station, Lorville…',
      fPhoto:'Photo (optional)', fPhotoHint:'Without a photo, a pictogram of the job type is shown.', fPhotoPick:'Choose an image', fPhotoDel:'Remove', errPhoto:'Photo not saved: the database doesn\'t have the photo_url column yet. The job is posted without a photo.', errBig:'Image too large (8 MB max).',
      fTarget:'Target (RSI handle)', fTargetPh:'e.g. Vandal42', fProof:'Require a screenshot as proof', fSubmit:'Post the job', fCancel:'Cancel',
      fRules:'Trades are settled in game. Play by Star Citizen\'s rules: no cheating, no harassment outside the game.',
      okPost:'Job posted!', pubT:'Job posted', pubS:'Visible to every player', pubO:'Visible to your organization', okAccept:'Job accepted. Good hunting!', okAbandon:'Job abandoned.', okProof:'Proof sent to the jobber.',
      okValid:'Mission approved.', okReject:'Proof rejected.', okCancel:'Job cancelled.', okClose:'Job completed.',
      errTitle:'The title needs at least 3 characters.', errGeneric:'Action not possible: ',
      confirmAbandon:'Abandon this job? Your slot will be freed.', confirmCancel:'Cancel this job? Players who accepted it will be notified.',
      confirmClose:'Mark this job as completed?', pending:'{n} proof(s) to review',
      dashT:'Jobs', dashS:'Your missions and the jobs you posted.', dashGo:'Job board', dashNewT:'New: the job board',
      dashNewS:'Bounties, crews, taxis: post or take missions between players.', you:'you', guestAccept:'Sign in to accept',
      org:{ k:'Who for', q:'Who is it <span>for</span>?', all:'Everyone', allS:'Visible to every CU player.', onlyS:'Visible to your members only.', open:'Open to everyone', openQ:'Open this job to every CU player? It will also be announced on the CU Discord.', okOpen:'The job is now visible to everyone.' },
      err:{ cohost_not_in_org:'the co-host has to be in your organization.', org_outsiders:'a player from outside your organization already has a seat: the job stays public.', no_org:'you\'re no longer in an organization.', self_review:'you can\'t approve yourself.', cohost_self:'you are already the host.', cohost_not_found:'player not found.', cohost_group_only:'only for events and ship operations.', bad_title:'the title needs at least 3 characters.', event_needs_date:'an event needs a date.', event_needs_ship:'an event needs at least one ship.', ship_has_crew:'a ship with crew on board can\'t be removed.', ship_required:'pick a ship.', ship_full:'this ship is full.', ship_not_found:'this ship no longer exists.', own_job:'it\'s your own job.', job_not_open:'this job is no longer open.', already_taken:'you already accepted this job.', job_full:'this job is full.', not_taker:'you are not on this job.', not_poster:'only the jobber can do that.', already_closed:'this job is already closed.', no_participant:'nobody joined: you can only cancel it.', nothing_to_review:'nothing to review for this player.' }
    }
  };
  function T(){ return TXT[window.CU.lang()]; }
  function esc(s){ return window.CU.esc(s); }
  function httpsUrl(u){ u = String(u || ''); return /^https:\/\//i.test(u) ? u : '#'; }   // lien envoyé par un joueur : jamais « javascript: » ni autre

  var CATS = ['event','bounty','crew','taxi','escort','cargo','mining','salvage','rescue','other'];
  var FLEET = CATS.slice();   // tous les types ont les mêmes options : vaisseaux et places, date et heure, co-organisateur (seul l'event les exige)
  var CAT_IC = {
    event:'<rect x="4" y="5.5" width="16" height="14.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="m10 14.5 1.6 1.6 3-3"/>',
    bounty:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    crew:'<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2.3 0 4.2 1.6 4.8 4.5"/>',
    taxi:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
    escort:'<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.1 7.5 9.5 4.4-1.4 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
    cargo:'<path d="M4 8h16v12H4z"/><path d="M7 8V5h10v3"/><path d="M12 11v6M9 14h6"/>',
    mining:'<path d="M12 3 20 9 12 21 4 9z"/><path d="M4 9h16M9 9l3 12 3-12"/>',
    salvage:'<path d="M14.5 5.5a4 4 0 0 0-5.4 5l-5.6 5.6 2.4 2.4 5.6-5.6a4 4 0 0 0 5-5.4l-2.4 2.4-2-.4-.4-2z"/>',
    rescue:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
    other:'<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>'
  };
  function icon(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (CAT_IC[k] || CAT_IC.other) + '</svg>'; }

  /* Illustration HUD par type de job (affichée quand l'annonce n'a pas de photo) */
  var ART_CODE = { event:'EVT', bounty:'TGT', crew:'CRW', taxi:'NAV', escort:'ESC', cargo:'SUP', mining:'ORE', salvage:'SLV', rescue:'SOS', other:'GEN' };
  var ART_DECO = {
    event:'<g class="ja-d">' + [0,1,2,3,4,5,6].map(function(i){ return '<rect x="' + (130 + i * 32) + '" y="126" width="22" height="10" class="' + (i === 3 ? '' : 'dd') + '"/>'; }).join('') + '</g>',
    bounty:'<g class="ja-d"><circle cx="240" cy="80" r="52"/><circle cx="240" cy="80" r="70" class="dd"/><path d="M240 2v30M240 128v30M150 80h40M290 80h40"/></g>',
    crew:'<g class="ja-d">' + [0,1,2,3,4].map(function(i){ return '<rect x="' + (150 + i * 38) + '" y="128" width="24" height="10" style="--i:' + i + '"/>'; }).join('') + '</g>',
    taxi:'<g class="ja-d"><path d="M40 130 C120 40 360 140 440 40" class="dd"/><circle cx="40" cy="130" r="4"/><circle cx="440" cy="40" r="4"/></g>',
    escort:'<g class="ja-d"><path d="M180 80a60 60 0 0 1 120 0"/><path d="M160 80a80 80 0 0 1 160 0" class="dd"/></g>',
    cargo:'<g class="ja-d"><rect x="120" y="96" width="36" height="36"/><rect x="324" y="96" width="36" height="36"/><rect x="324" y="58" width="36" height="36" class="dd"/></g>',
    mining:'<g class="ja-d"><path d="M100 140 130 100 160 120 190 90" class="dd"/><path d="M290 90 320 120 350 100 380 140" class="dd"/></g>',
    salvage:'<g class="ja-d"><path d="M110 120h50l12-18M370 120h-50l-12-18" class="dd"/><path d="M130 60l20 10M350 60l-20 10"/></g>',
    rescue:'<g class="ja-d"><circle cx="240" cy="80" r="46"/><circle cx="240" cy="80" r="64" class="dd"/><path d="M70 128h70l10-22 14 34 12-24h24M290 128h120"/></g>',
    other:'<g class="ja-d"><circle cx="240" cy="80" r="62" class="dd"/></g>'
  };
  function artHtml(cat){
    var c = CAT_IC[cat] ? cat : 'other';
    return '<svg class="cu-jart" viewBox="0 0 360 160" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' +
      '<g transform="translate(-60 0)">' + (ART_DECO[c] || '') + '</g>' +
      '<g class="ja-ic" transform="translate(144 44) scale(3)">' + CAT_IC[c] + '</g>' +
      '<g class="ja-t"><text x="18" y="30">JOB // ' + ART_CODE[c] + '</text><text x="342" y="142" text-anchor="end">' + ART_CODE[c] + '-' + (CATS.indexOf(c) + 1) + '0</text></g>' +
      '</svg>' +
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? '' : '<i class="ja-scan" aria-hidden="true"></i>');
  }
  // sans photo : un casque par place, allumé quand elle est prise (cu-points.js) ; immobile sur les cartes, vivant sur la fiche
  function crewHtml(j, cls){
    var big = cls === 'cu-jd-cover', tk = S.myTakes[j.id], in_ = tk && tk.status !== 'abandoned' && (j.taken || 0) > 0;
    return '<cu-crew n="' + (j.slots || 1) + '" taken="' + (j.taken || 0) + '" k="' + esc(j.id) + '"' + (big ? '' : ' still') + (big && in_ ? ' me="' + (j.taken - 1) + '"' : '') + '></cu-crew>';
  }
  function coverHtml(j, cls){
    return '<div class="cu-job-cover ' + (cls || '') + (j.photo_url ? ' has-photo' : '') + '">' +
      (j.photo_url ? '<img src="' + esc(j.photo_url) + '" alt="" loading="lazy">' : crewHtml(j, cls)) + '</div>';
  }

  /* ------------------------------------------------------------------ état */
  var S = { jobs:[], people:{}, myTakes:{}, myTakeRows:[], tab:'board', mf:'all', mjAll:false, cat:'', mode:'all', sys:'', q:'', ready:false, missing:false, loading:false, stats:null };

  function errMsg(e){
    var m = (e && (e.message || e.details || e.hint)) || String(e || '');
    var k = Object.keys(T().err).find(function(x){ return m.indexOf(x) !== -1; });
    return k ? T().err[k] : m;
  }
  function isMissing(err){ return err && (err.code === '42P01' || err.code === 'PGRST205' || /relation .*jobs.* does not exist|Could not find the table/i.test(err.message || '')); }

  async function loadPeople(ids){
    ids = ids.filter(function(id){ return id && !S.people[id]; });
    if(!ids.length) return;
    try{
      var r = await sb.from('profiles').select('id,discord_username,rsi_handle,avatar_url').in('id', ids);
      ((r && r.data) || []).forEach(function(p){ S.people[p.id] = p; });
    }catch(e){}
  }
  function nameOf(id){
    if(id && id === me()) return T().you;
    var p = S.people[id]; return p ? (p.rsi_handle || p.discord_username || '—') : '—';
  }

  function rsStale(j){ return !!(window.CURescue && window.CURescue.stale(j)); }   // SOS resté sans réponse plus de 15 min
  var lastAll = 0;
  async function loadAll(){
    if(S.loading) return; S.loading = true; lastAll = Date.now();
    try{
      var r = await sb.from('jobs').select('*').neq('status', 'cancelled').order('created_at', { ascending:false }).limit(300);
      if(r.error){ if(isMissing(r.error)){ S.missing = true; S.ready = true; render(); return; } throw r.error; }
      S.missing = false;
      S.jobs = r.data || [];
      S.myTakes = {}; S.myTakeRows = [];
      if(me()){
        var t = await sb.from('job_takers').select('*').eq('taker_id', me()).order('updated_at', { ascending:false });
        S.myTakeRows = (t && t.data) || [];
        S.myTakeRows.forEach(function(x){ S.myTakes[x.job_id] = x; });
        // jobs que j'ai acceptés mais qui ne sont plus dans la liste (annulés)
        var missingIds = S.myTakeRows.map(function(x){ return x.job_id; }).filter(function(id){ return !S.jobs.some(function(j){ return j.id === id; }); });
        if(missingIds.length){ var mj = await sb.from('jobs').select('*').in('id', missingIds); S.jobs = S.jobs.concat((mj && mj.data) || []); }
        var st = await (window.CUKit && window.CUKit.jobStats ? window.CUKit.jobStats(me()) : sb.rpc('job_stats', { p_user:me() }));
        S.stats = (st && st.data) || null;
        // preuves à vérifier sur mes jobs
        var mine = S.jobs.filter(function(j){ return j.poster_id === me() || j.cohost_id === me(); }).map(function(j){ return j.id; });
        S.pendingByJob = {};
        if(mine.length){
          var pt = await sb.from('job_takers').select('job_id,status').in('job_id', mine).eq('status', 'submitted');
          ((pt && pt.data) || []).forEach(function(x){ S.pendingByJob[x.job_id] = (S.pendingByJob[x.job_id] || 0) + 1; });
        }
      }
      await loadPeople(S.jobs.map(function(j){ return j.poster_id; }).concat(S.jobs.map(function(j){ return j.cohost_id; }).filter(Boolean)));
      S.ready = true;
      if(window.CURescue) window.CURescue.feed(S.jobs, S.myTakes);
      render(); dashBox(); eventsBox(); dot();
      try{ d.dispatchEvent(new Event('cu:jobs')); }catch(e){}
    }catch(e){ console.warn('jobs', e); }
    finally{ S.loading = false; }
  }

  /* ------------------------------------------------------------------ scène « verrouillage de cible » */
  function bountyScene(){
    var cx = 330, cy = 102;
    return '<defs><pattern id="cgJ" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="cs-g"/></pattern></defs>' +
      '<rect width="480" height="200" fill="url(#cgJ)"/>' +
      '<g class="cs-t"><text x="14" y="22">TARGET ACQUISITION</text><text x="466" y="22" text-anchor="end">BOUNTY</text></g>' +
      '<g class="cs-radar"><circle cx="' + cx + '" cy="' + cy + '" r="70" class="d"/><circle cx="' + cx + '" cy="' + cy + '" r="40"/>' +
      '<path d="M' + (cx - 88) + ' ' + cy + 'H' + (cx - 50) + 'M' + (cx + 50) + ' ' + cy + 'H' + (cx + 88) + 'M' + cx + ' ' + (cy - 88) + 'V' + (cy - 50) + 'M' + cx + ' ' + (cy + 50) + 'V' + (cy + 88) + '"/></g>' +
      '<g class="cs-lock" style="transform-origin:' + cx + 'px ' + cy + 'px"><path d="M' + (cx - 30) + ' ' + (cy - 18) + 'v-12h12M' + (cx + 18) + ' ' + (cy - 30) + 'h12v12M' + (cx + 30) + ' ' + (cy + 18) + 'v12h-12M' + (cx - 18) + ' ' + (cy + 30) + 'h-12v-12"/></g>' +
      '<g class="cs-tgt"><circle cx="' + cx + '" cy="' + cy + '" r="4"/><circle cx="' + cx + '" cy="' + cy + '" r="10" class="p"/></g>' +
      '<g class="cs-list">' + ['DIST','VEL','LOCK'].map(function(n, i){ return '<text x="24" y="' + (70 + i * 30) + '">' + n + '</text><rect x="74" y="' + (62 + i * 30) + '" width="' + [92,64,110][i] + '" height="8" style="--i:' + i + '"/>'; }).join('') + '</g>';
  }

  /* ------------------------------------------------------------------ rendu */
  var el;
  function heroHtml(){
    var t = T();
    return '<header class="cu-hero cu-jobs-hero"><div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div>' +
      '<h1 class="cu-hero-t">' + esc(t.a) + ' <span>' + esc(t.b) + '</span></h1><p class="cu-hero-l">' + esc(t.l) + '</p>' +
      '<div class="cu-hero-a"><button type="button" class="btn-primary" data-j="new">' + esc(t.post) + '</button>' +
      '</div></div>' +
      window.CU.sceneHtml('jobsLock', t.cap) + '</header>';
  }
  function statStrip(items){ return window.CUKit.strip(items); }   // composant partagé (design system)
  function boardStats(){   // tableau : jobs ouverts (hors events, primes comprises), events ouverts, primes ouvertes
    var t = T(), open = S.jobs.filter(function(j){ return j.status === 'open'; });
    var ev = open.filter(function(j){ return j.category === 'event'; }).length;
    var bounty = open.filter(function(j){ return j.category === 'bounty'; }).length;
    return statStrip([[t.st.open, fmtN(open.length - ev)], [t.st.events, fmtN(ev)], [t.st.bounty, fmtN(bounty), 'pirate']]);
  }
  function filtered(){
    var q = S.q.trim().toLowerCase();
    return S.jobs.filter(function(j){
      if(j.status === 'cancelled' || j.status === 'completed' || rsStale(j)) return false;   // terminé : il quitte le board (il reste dans « Mes jobs »)
      if(S.cat && j.category !== S.cat) return false;
      if(S.mode === 'legal' && j.is_pirate) return false;
      if(S.mode === 'pirate' && !j.is_pirate) return false;
      if(S.sys && j.system !== S.sys && j.system !== 'Any') return false;
      if(q && ((j.title || '') + ' ' + (j.description || '') + ' ' + (j.location || '') + ' ' + (j.target_handle || '') + ' ' + nameOf(j.poster_id)).toLowerCase().indexOf(q) === -1) return false;
      return true;
    }).sort(function(a, b){
      var o = { open:0, full:1, completed:2 };
      return (o[a.status] - o[b.status]) || ((b.category === 'rescue') - (a.category === 'rescue')) || (new Date(b.created_at) - new Date(a.created_at));
    });
  }
  function whenTxt(iso, long){
    if(!iso) return '';
    try{ return new Date(iso).toLocaleString(window.CU.lang() === 'en' ? 'en-GB' : 'fr-FR', long ? { weekday:'long', day:'numeric', month:'long', hour:'2-digit', minute:'2-digit' } : { weekday:'short', day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }); }catch(e){ return ''; }
  }
  function shipsOf(j){ return Array.isArray(j.ships) ? j.ships : []; }
  function isGroup(j){ return !!j && (j.category === 'event' || shipsOf(j).length > 0); }   // event ou opération avec vaisseaux
  // le joueur occupe-t-il une place ? (refusé sur un event = place libérée, il peut rejoindre un autre vaisseau)
  function stName(j, st){ var t = T(); return st === 'rejected' && isGroup(j) ? t.tstatusRej : (t.tstatus[st] || st); }
  function holds(j, tk){ return !!tk && tk.status !== 'abandoned' && !(tk.status === 'rejected' && isGroup(j)); }
  function slotsHtml(j){
    var n = Math.min(j.slots || 1, 12), s = '';
    for(var i = 0; i < n; i++) s += '<i class="' + (i < (j.taken || 0) ? 'on' : '') + '"></i>';
    return '<span class="cu-slots" title="' + (j.taken || 0) + '/' + (j.slots || 1) + '">' + s + '<b>' + (j.taken || 0) + '/' + (j.slots || 1) + '</b></span>';
  }
  // langue parlée en vocal sur ce job (colonne voice_lang : fr, en ou both)
  function voiceHtml(j){ var v = j && j.voice_lang; if(!v) return ''; var lb = v === 'both' ? 'FR·EN' : v.toUpperCase(); return '<span class="cu-voice" title="' + esc(T().voiceT + ' : ' + (T().voice[v] || v)) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>' + lb + '</span>'; }
  function lockHtml(j){ return window.CUOrg ? window.CUOrg.lock(j) : ''; }   // job réservé à une organisation, ou SOS d'un des siens : son étiquette
  function cardHtml(j){
    var t = T(), mine = j.poster_id === me(), take = S.myTakes[j.id];
    var flag = j.is_pirate ? '<span class="cu-flag pirate">' + esc(t.pirate) + '</span>' : '<span class="cu-flag legal">' + esc(t.legal) + '</span>';
    var badge = j.status !== 'open' ? '<span class="cu-jstatus s-' + j.status + '">' + esc(t.status[j.status]) + '</span>' :
      (take && take.status !== 'abandoned' ? '<span class="cu-jstatus s-mine">' + esc(stName(j, take.status)) + '</span>' : (mine && S.pendingByJob && S.pendingByJob[j.id] ? '<span class="cu-jstatus s-pend">' + esc(t.pending.replace('{n}', S.pendingByJob[j.id]).replace(/\(s\)/g, S.pendingByJob[j.id] > 1 ? 's' : '')) + '</span>' : ''));
    return '<article class="cu-job c-' + j.category + (j.is_pirate ? ' is-pirate' : '') + ' st-' + j.status + '" data-id="' + j.id + '" tabindex="0">' + coverHtml(j) +
      '<div class="cu-job-top"><span class="cu-job-cat">' + icon(j.category) + esc(t.cat[j.category] || j.category) + '</span>' + lockHtml(j) + voiceHtml(j) + flag + '</div>' +
      '<h3 class="cu-job-t">' + esc(j.title) + '</h3>' +
      '<div class="cu-job-meta">' + esc(j.system && j.system !== 'Any' ? j.system : t.anywhere) + (j.location ? ' · ' + esc(j.location) : '') + '</div>' +
      (j.category === 'bounty' && j.target_handle ? '<div class="cu-job-target"><span>' + esc(t.target) + '</span><b>' + esc(j.target_handle) + '</b></div>' : '') +
      (j.starts_at ? '<div class="cu-job-when">' + icon('event') + esc(whenTxt(j.starts_at)) + '</div>' : '') +
      (shipsOf(j).length ? '<div class="cu-job-ships">' + shipsOf(j).slice(0, 4).map(function(sh){ return '<span class="' + ((sh.taken || 0) >= sh.slots ? 'full' : '') + '">' + esc(sh.name) + ' <b>' + (sh.taken || 0) + '/' + sh.slots + '</b></span>'; }).join('') + (shipsOf(j).length > 4 ? '<span>+' + (shipsOf(j).length - 4) + '</span>' : '') + '</div>' : '') +
      '<div class="cu-job-foot"><div class="cu-job-rw">' + (j.reward ? '<b>' + fmtN(j.reward) + '</b><small>aUEC' + ((j.slots || 1) > 1 ? ' · ' + esc(t.perSlot) : '') + '</small>' : '<small class="nr">' + esc(t.noReward) + '</small>') + '</div>' + slotsHtml(j) + '</div>' +
      (badge ? '<div class="cu-job-by">' + badge + '</div>' : '') +   // l'auteur n'est affiché que dans la fiche (carte plus légère)
      '</article>';
  }
  function boardHtml(){
    var t = T(), list = filtered();
    var chips = '<div class="cu-chips"><button type="button" class="cu-chip' + (!S.cat ? ' on' : '') + '" data-j="cat" data-v="">' + esc(t.all) + '</button>' +
      CATS.map(function(c){ return '<button type="button" class="cu-chip' + (S.cat === c ? ' on' : '') + '" data-j="cat" data-v="' + c + '">' + icon(c) + esc(t.cat[c]) + '</button>'; }).join('') + '</div>';
    var tool = '<div class="cu-jtool"><input type="search" class="mkt-search-input" id="cuJobQ" placeholder="' + esc(t.ph) + '" value="' + esc(S.q) + '" autocomplete="off">' +
      '<div class="lb-seg cu-jmode">' + ['all','legal','pirate'].map(function(m){ return '<button type="button" class="' + (S.mode === m ? 'on' : '') + '" data-j="mode" data-v="' + m + '">' + esc(t[m]) + '</button>'; }).join('') + '</div>' +
      '<select id="cuJobSys"><option value="">' + esc(t.anySys) + '</option>' + ['Stanton','Pyro','Nyx'].map(function(s){ return '<option' + (S.sys === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') + '</select></div>';
    var grid = list.length ? '<div class="cu-jgrid">' + list.map(cardHtml).join('') + '</div>' :
      '<div class="cu-empty"><cu-pt class="cu-empty-ic" k="job" live></cu-pt><div><b>' + esc(S.jobs.length ? t.emptyBoard : t.emptyBoardAll) + '</b></div>' + (S.jobs.length ? '' : '<button type="button" class="btn-secondary" data-j="new">' + esc(t.post) + '</button>') + '</div>' +
      (S.cat || S.q || S.sys ? '' : '<div class="cu-act-slot" data-act="board"></div>');   // tableau vide : l'activité de la semaine montre que ça vit
    return boardStats() + tool + chips + grid;
  }
  function rowHtml(j, sub){
    var t = T();
    return '<button type="button" class="cu-jrow" data-id="' + j.id + '"><span class="cu-jrow-ic">' + icon(j.category) + '</span>' +
      '<span class="cu-jrow-t"><b>' + esc(j.title) + '</b><small>' + esc(t.cat[j.category]) + ' · ' + esc(j.system && j.system !== 'Any' ? j.system : t.anywhere) + (j.is_pirate ? ' · ' + esc(t.pirate) : '') + '</small></span>' +
      '<span class="cu-jrow-s">' + sub + '</span><span class="cu-jrow-r">' + fmtN(j.reward) + ' <small>aUEC</small></span><span class="cu-jrow-go">›</span></button>';
  }
  /* « Mes jobs » : ce que j'organise + ce à quoi je participe, triés par urgence */
  function myItems(){
    var out = [], seen = {}, uid = me();
    S.jobs.forEach(function(j){
      if(j.poster_id !== uid && j.cohost_id !== uid) return;
      var p = S.pendingByJob && S.pendingByJob[j.id] || 0, live = j.status === 'open' || j.status === 'full';
      seen[j.id] = 1;
      out.push({ j:j, role:j.poster_id === uid ? 'host' : 'co', pend:p, state:p ? 'todo' : live ? 'live' : 'hist',
        at:j.starts_at || j.updated_at || j.created_at });
    });
    S.myTakeRows.forEach(function(x){
      if(x.status === 'abandoned' || seen[x.job_id]) return;
      var j = S.jobs.find(function(y){ return y.id === x.job_id; }); if(!j) return;
      var live = j.status === 'open' || j.status === 'full', act = null;
      if(j.category === 'rescue'){ /* SOS : pas de preuve à envoyer, c'est le pilote secouru qui confirme */ }
      else if(live && x.status === 'rejected' && !isGroup(j)) act = 'resend';
      else if(live && x.status === 'accepted' && !isGroup(j)) act = 'send';
      out.push({ j:j, role:'take', take:x, act:act, state:act ? 'todo' : (live && x.status !== 'validated' && holds(j, x)) ? 'live' : 'hist',
        at:j.starts_at || x.updated_at || j.created_at });
    });
    return out;
  }
  function mineRow(it){
    var t = T(), m = t.mj, j = it.j, x = it.take;
    var role = '<span class="cu-mj-role r-' + it.role + '">' + esc(it.role === 'host' ? m.rHost : it.role === 'co' ? m.rCo : m.rTake) + '</span>';
    var st;
    if(it.pend) st = '<span class="cu-jstatus s-pend">' + esc(m.aProofs.replace('{n}', it.pend).replace(/\(s\)/g, it.pend > 1 ? 's' : '')) + '</span>';
    else if(it.act) st = '<span class="cu-jstatus s-proof">' + esc(it.act === 'send' ? m.aSend : m.aResend) + '</span>';
    else if(x && j.status !== 'cancelled') st = '<span class="cu-jstatus s-t-' + x.status + '">' + esc(stName(j, x.status)) + '</span>';
    else st = '<span class="cu-jstatus s-' + j.status + '">' + esc(t.status[j.status]) + '</span>';
    var meta = esc(t.cat[j.category] || j.category) + ' · ' + esc(j.system && j.system !== 'Any' ? j.system : t.anywhere) + (j.starts_at ? ' · ' + esc(whenTxt(j.starts_at)) : '');
    return '<button type="button" class="cu-mj-row c-' + j.category + ' s-' + it.state + '" data-id="' + j.id + '">' +
      '<span class="cu-jrow-ic">' + icon(j.category) + '</span>' +
      '<span class="cu-mj-main"><span class="cu-mj-top">' + role + (j.is_pirate ? '<span class="cu-mj-pir">' + esc(t.pirate) + '</span>' : '') + '</span><b>' + esc(j.title) + '</b><small>' + meta + '</small></span>' +
      '<span class="cu-mj-side">' + st + (it.role !== 'take' && (j.status === 'open' || j.status === 'full') ? slotsHtml(j) : '') + '</span>' +
      '<span class="cu-jrow-r">' + (j.reward ? fmtN(j.reward) + ' <small>aUEC</small>' : '<small>—</small>') + '</span><span class="cu-jrow-go">›</span></button>';
  }
  function mineHtml(){
    var t = T(), m = t.mj, s = S.stats || {}, all = myItems();
    var todoN = all.filter(function(i){ return i.state === 'todo'; }).length, liveN = all.filter(function(i){ return i.state === 'live'; }).length;
    var head = statStrip([[m.sTodo, fmtN(todoN), todoN ? 'pirate' : ''], [m.sLive, fmtN(liveN)], [m.sDone, fmtN((s.validated || 0) + (s.completed || 0)), 'ok'], [m.sEarn, fmtN(s.earned || 0)]]);
    if(!all.length) return head + '<div class="cu-mj-empty"><cu-pt class="cu-empty-ic" k="job" live></cu-pt><div><b>' + esc(m.emptyT) + '</b><p>' + esc(m.emptyS) + '</p></div>' +
      '<div class="cu-mj-empty-a"><button type="button" class="btn-primary" data-j="new">' + esc(t.post) + '</button><button type="button" class="btn-secondary" data-j="tab" data-v="board">' + esc(m.browse) + ' ›</button></div></div>';
    var nH = all.filter(function(i){ return i.role !== 'take'; }).length, nT = all.length - nH;
    var seg = '<div class="cu-mj-bar"><div class="lb-seg cu-mj-seg" role="tablist">' + [['all', all.length], ['host', nH], ['take', nT]].map(function(o){
      return '<button type="button" role="tab" aria-selected="' + (S.mf === o[0]) + '" class="' + (S.mf === o[0] ? 'on' : '') + '" data-j="mf" data-v="' + o[0] + '">' + esc(m[o[0]]) + ' <em>' + o[1] + '</em></button>'; }).join('') + '</div></div>';
    var list = all.filter(function(i){ return S.mf === 'all' || (S.mf === 'host' ? i.role !== 'take' : i.role === 'take'); });
    if(!list.length) return head + seg + '<div class="cu-mj-none">' + esc(m.noneF) + '</div>';
    function by(a, b, asc){ var x = new Date(a.at || 0) - new Date(b.at || 0); return asc ? x : -x; }
    var todo = list.filter(function(i){ return i.state === 'todo'; }).sort(function(a, b){ return by(a, b, true); });
    var live = list.filter(function(i){ return i.state === 'live'; }).sort(function(a, b){ return by(a, b, true); });
    var hist = list.filter(function(i){ return i.state === 'hist'; }).sort(function(a, b){ return by(a, b, false); });
    function sec(k, items, sub){
      if(!items.length) return '';
      var shown = k === 'hist' && !S.mjAll ? items.slice(0, 5) : items;
      return '<section class="cu-mj-sec k-' + k + '"><header><h3><i></i>' + esc(m[k]) + ' <em>' + items.length + '</em></h3>' + (sub ? '<p>' + esc(sub) + '</p>' : '') + '</header>' +
        '<div class="cu-mj-list">' + shown.map(mineRow).join('') + '</div>' +
        (k === 'hist' && items.length > 5 ? '<button type="button" class="mk-link cu-mj-more" data-j="mjAll">' + esc(S.mjAll ? m.less : m.more.replace('{n}', items.length)) + '</button>' : '') + '</section>';
    }
    return head + seg + '<div class="cu-mj">' + sec('todo', todo, m.todoS) + sec('live', live) + sec('hist', hist) + '</div>';
  }
  function mineBadge(){
    var n = 0; try{ n = myItems().filter(function(i){ return i.state === 'todo'; }).length; }catch(e){}
    return n;
  }
  function render(){
    if(!el) return;
    var t = T(), guest = window.CU.isGuest();
    if(guest && S.tab !== 'board') S.tab = 'board';
    var body;
    if(!S.ready) body = '<div class="cu-jloading"><cu-pt k="scan" class="pt-scan"></cu-pt></div>';
    else if(S.missing) body = '<div class="cu-empty cu-setup"><cu-pt class="cu-empty-ic" k="job" live></cu-pt><div><b>' + esc(t.setupT) + '</b><p>' + esc(t.setupS) + '</p></div></div>';
    else body = S.tab === 'mine' ? mineHtml() : S.tab === 'courier' ? '<div class="cu-jcourier" id="cuJCourier"></div>' : boardHtml();
    // pas encore coursier : l'onglet présente le métier et la candidature (cu-courier.js)
    var noRole = !guest && !hasCourierRole();
    if(S.tab === 'courier' && noRole) body = '<div data-cp-slot="full"></div>';
    else if(S.tab === 'board' && S.ready && !S.missing && noRole) body += '<div data-cp-slot="mini"></div>';
    var tabList = ['board','courier','mine'];
    var tabs = guest ? '' : '<div class="tabs cu-jtabs">' + tabList.map(function(k){
      var extra = '';
      if(k === 'courier' && courierDot()) extra = ' <i class="cu-tdot"></i>';
      if(k === 'mine' && S.ready){ var n = mineBadge(); if(n) extra = ' <em>' + n + '</em>'; }
      return '<button type="button" class="tab-btn' + (S.tab === k ? ' active' : '') + '" data-j="tab" data-v="' + k + '">' + esc(t.tabs[k]) + extra + '</button>';
    }).join('') + '</div>';
    var focus = d.activeElement && d.activeElement.id === 'cuJobQ', pos = focus ? d.activeElement.selectionStart : 0;
    unmountCourier();
    // barre : onglets à gauche, « Équipage dispo » à droite (la liste se déroule juste en dessous)
    el.innerHTML = heroHtml() + '<div class="cu-jbar">' + tabs + '<div id="cuCrew" class="cu-crew" aria-live="polite"></div></div><div id="cuCrewDrop" class="cu-crew-drop" hidden></div>' +
      '<div class="cu-jbody">' + body + '</div>';
    if(S.tab === 'courier' && isCourier() && hasCourierRole()) mountCourier();
    if(window.CUCourier) [].forEach.call(el.querySelectorAll('[data-cp-slot]'), function(x){ window.CUCourier.promo(x, x.getAttribute('data-cp-slot') === 'mini'); });
    if(window.CUCrew){ var cc = $('cuCrew'); if(cc) window.CUCrew.mount(cc, $('cuCrewDrop')); }   // « Équipage dispo » (cu-crew.js)
    if(focus){ var q = $('cuJobQ'); if(q){ q.focus(); try{ q.setSelectionRange(pos, pos); }catch(e){} } }
  }

  /* ------------------------------------------------------------------ fenêtres (détail, publication) */
  function modal(html, cls){
    closeModal();
    var m = d.createElement('div'); m.className = 'cu-jmodal'; m.id = 'cuJobModal';
    m.innerHTML = '<div class="cu-jmodal-card ' + (cls || '') + '" role="dialog" aria-modal="true"><button type="button" class="modal-close" data-j="x" aria-label="Fermer">✕</button>' + html + '</div>';
    d.body.appendChild(m);
    m.addEventListener('click', function(e){ if(e.target === m && !m.querySelector('.cu-jf')) closeModal(); });   // un clic à côté ferme une fiche, jamais une création en cours
    m.addEventListener('click', onClick);
    d.body.classList.add('cu-modal-open');
    return m;
  }
  function closeModal(){ var m = $('cuJobModal'); if(m) m.remove(); d.body.classList.remove('cu-modal-open'); }
  // création / modification d'un job = page pleine (la barre latérale reste visible) : changer de page la ferme (brouillon gardé)
  d.addEventListener('click', function(e){ var m = $('cuJobModal'); if(m && m.querySelector('.cu-jf') && e.target.closest && e.target.closest('#cuNav .cu-nav-btn')) closeModal(); }, true);
  d.addEventListener('keydown', function(e){ if(e.key === 'Escape') closeModal(); });

  async function openJob(id){
    var t = T(), j = S.jobs.find(function(x){ return x.id === id; }); if(!j) return;
    if(window.CURescue && window.CURescue.owns(j)){ markRead(); window.CURescue.open(); return; }   // SOS en cours (le mien, ou celui que j'ai accepté) : l'écran de suivi
    var mine = j.poster_id === me(), take = S.myTakes[id], guest = window.CU.isGuest();
    var mgr = mine || (!!j.cohost_id && j.cohost_id === me());   // auteur ou co-organisateur
    var takers = [];
    if(mgr){
      var r = await sb.from('job_takers').select('*').eq('job_id', id).order('created_at');
      takers = ((r && r.data) || []).filter(function(x){ return x.status !== 'abandoned'; });
      await loadPeople(takers.map(function(x){ return x.taker_id; }));
    }
    var flag = j.is_pirate ? '<span class="cu-flag pirate">' + esc(t.pirate) + '</span>' : '<span class="cu-flag legal">' + esc(t.legal) + '</span>';
    var facts = '<dl class="cu-jfacts">' +
      (j.starts_at ? '<div class="wide"><dt>' + esc(t.when) + '</dt><dd>' + esc(whenTxt(j.starts_at, true)) + '</dd></div>' : '') +
      '<div><dt>' + esc(t.reward) + '</dt><dd class="rw">' + (j.reward ? fmtN(j.reward) + ' <small>aUEC' + ((j.slots || 1) > 1 ? ' · ' + esc(t.perSlot) : '') + '</small>' : '<small>' + esc(t.noReward) + '</small>') + '</dd></div>' +
      '<div><dt>' + esc(t.slots) + '</dt><dd>' + slotsHtml(j) + '</dd></div>' +
      '<div><dt>' + esc(t.fSys) + '</dt><dd>' + esc(j.system && j.system !== 'Any' ? j.system : t.anywhere) + (j.location ? '<small>' + esc(j.location) + '</small>' : '') + '</dd></div>' +
      (j.voice_lang ? '<div><dt>' + esc(t.voiceT) + '</dt><dd>' + esc(t.voice[j.voice_lang] || j.voice_lang) + '</dd></div>' : '') +
      (j.category === 'bounty' && j.target_handle ? '<div><dt>' + esc(t.target) + '</dt><dd class="tg">' + esc(j.target_handle) + '</dd></div>' : '') +
      '</dl>';
    var actions = '';
    if(guest){ actions = '<button type="button" class="btn-primary" data-j="login">' + esc(t.guestAccept) + '</button>'; }
    else if(mgr){
      // terminer : seulement si au moins un joueur a rejoint (hors auteur et co-organisateur), sinon on ne peut qu'annuler
      var crewN = takers.filter(function(x){ return x.taker_id !== j.poster_id && x.taker_id !== j.cohost_id && ['accepted','submitted','approved','validated'].indexOf(x.status) !== -1; }).length;
      if(j.status === 'open' || j.status === 'full') actions = '<button type="button" class="btn-primary" data-j="edit" data-id="' + id + '">' + esc(t.edit) + '</button>' + (mine && j.org_id ? '<button type="button" class="btn-secondary" data-j="openAll" data-id="' + id + '">' + esc(t.org.open) + '</button>' : '') + '<button type="button" class="btn-secondary" data-j="close" data-id="' + id + '"' + (crewN ? '' : ' disabled aria-disabled="true" aria-describedby="cuNoCrew" title="' + esc(t.noCrew) + '"') + '>' + esc(j.category === 'event' ? t.closeEv : t.close) + '</button>' +
        (mine ? '<button type="button" class="btn-cancel" data-j="cancelJob" data-id="' + id + '">' + esc(j.category === 'event' ? t.cancelEv : t.cancel) + '</button>' : '<button type="button" class="btn-secondary" data-j="msg" data-u="' + j.poster_id + '">' + esc(t.contact) + '</button>');
    } else {
      if(j.status === 'open' && !holds(j, take) && !shipsOf(j).length) actions = '<button type="button" class="btn-primary" data-j="accept" data-id="' + id + '">' + esc(t.accept) + '</button>';
      actions += '<button type="button" class="btn-secondary" data-j="msg" data-u="' + j.poster_id + '">' + esc(t.contact) + '</button>';
    }
    // vaisseaux : équipage de chacun, places libres, bouton « Rejoindre »
    var shipsHtml = '';
    if(shipsOf(j).length){
      var roster = [];
      try{ var rr = await sb.rpc('job_roster', { p_job:id }); roster = (rr && rr.data) || []; }catch(e){}
      var canJoin = !guest && j.status === 'open' && !holds(j, take);
      shipsHtml = '<section class="cu-jsec"><h4>' + esc(t.ships) + '</h4><div class="cu-jships">' + shipsOf(j).map(function(sh){
        var crew = roster.filter(function(r){ return r.ship_key === sh.k; });
        var free = Math.max(0, sh.slots - (sh.taken || 0)), mineHere = holds(j, take) && take.ship_key === sh.k;
        var seats = crew.map(function(r){ return '<li class="on">' + esc(r.handle) + '</li>'; }).join('') +
          (free ? (free <= 4 ? new Array(free + 1).join('<li>' + esc(t.openSeat) + '</li>') : '<li>' + free + ' × ' + esc(t.openSeat) + '</li>') : '');
        return '<div class="cu-jship' + (free ? '' : ' is-full') + (mineHere ? ' is-mine' : '') + '"><div class="cu-jship-h"><b title="' + esc(sh.name) + '">' + esc(sh.name) + '</b><span>' + (sh.taken || 0) + '/' + sh.slots + '</span></div>' +
          (window.CUKit ? window.CUKit.seats(sh.taken || 0, sh.slots, 24, true) : '<div class="cu-jship-bar"><i style="width:' + Math.round((sh.taken || 0) / sh.slots * 100) + '%"></i></div>') + '<ul>' + seats + '</ul>' + '<div class="cu-jship-foot">' +
          (mineHere ? '<div class="cu-jship-me">' + esc(t.yourShip) + '</div>' + (mine ? '<button type="button" class="mk-link cu-jship-leave" data-j="abandon" data-id="' + id + '">' + esc(t.leave) + '</button>' : '') : canJoin ? (free ? '<button type="button" class="btn-primary" data-j="accept" data-id="' + id + '" data-ship="' + esc(sh.k) + '">' + esc(t.join) + '</button>' : '<div class="cu-jship-me off">' + esc(t.full) + '</div>') : '') +
          '</div></div>';
      }).join('') + '</div></section>';
    }
    var mission = '';
    if(!mine && take && ['accepted','submitted','rejected','approved','validated'].indexOf(take.status) !== -1){   // (l'organisateur à bord n'a pas de preuve à envoyer)
      mission = '<section class="cu-jsec"><h4>' + esc(t.yourMission) + ' <span class="cu-jstatus s-t-' + take.status + '">' + esc(stName(j, take.status)) + '</span></h4>' + (isGroup(j) && take.status === 'rejected' && j.status === 'open' ? '<p class="ds-note tone-warn">' + esc(t.rejHint) + '</p>' : '') +
        (take.proof_url ? '<a class="cu-proof" href="' + esc(httpsUrl(take.proof_url)) + '" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="' + esc(take.proof_url) + '" alt=""></a>' : '') +
        (isGroup(j) ? (['accepted','approved'].indexOf(take.status) !== -1 && (j.status === 'open' || j.status === 'full') ? '<div class="cu-jact"><button type="button" class="btn-cancel" data-j="abandon" data-id="' + id + '">' + esc(t.leave) + '</button></div>' : '') :
        take.status === 'accepted' || take.status === 'rejected' ? '<p class="cu-jhint">' + esc(t.proofHint) + '</p>' +
          '<form class="cu-jproof" data-id="' + id + '"><label>' + esc(t.file) + '<input type="file" accept="image/*" name="f"></label>' +
          '<label>' + esc(t.note) + '<input type="text" name="n" maxlength="500" placeholder="' + esc(t.notePh) + '"></label>' +
          '<div class="cu-jact"><button type="submit" class="btn-primary">' + esc(t.sendProof) + '</button><button type="button" class="btn-cancel" data-j="abandon" data-id="' + id + '">' + esc(t.abandon) + '</button></div></form>' : '') +
        '</section>';
    }
    var takersHtml = '';
    if(mgr){
      takers = takers.filter(function(x){ return x.taker_id !== me(); });
      takersHtml = '<section class="cu-jsec"><h4>' + esc(t.takers) + '</h4>' + (takers.length ? takers.map(function(x){
        return '<div class="cu-taker"><div class="cu-taker-h"><button type="button" class="cu-taker-n" data-j="profile" data-u="' + x.taker_id + '">' + esc(nameOf(x.taker_id)) + '</button>' +
          '<span class="cu-jstatus s-t-' + x.status + '">' + esc(stName(j, x.status)) + '</span></div>' +
          (x.proof_url ? '<a class="cu-proof" href="' + esc(httpsUrl(x.proof_url)) + '" target="_blank" rel="noopener"><img loading="lazy" decoding="async" src="' + esc(x.proof_url) + '" alt=""></a>' : (j.proof_required ? '<p class="cu-jhint">' + esc(t.noProof) + '</p>' : '')) +
          (x.proof_note ? '<p class="cu-jnote">' + esc(x.proof_note) + '</p>' : '') +
          '<div class="cu-jact">' + (x.status === 'submitted' || x.status === 'accepted' ? '<button type="button" class="btn-primary" data-j="ok" data-id="' + id + '" data-u="' + x.taker_id + '">' + esc(isGroup(j) ? t.approve : t.validate) + '</button>' : '') +
          (x.status === 'submitted' ? '<button type="button" class="btn-cancel" data-j="ko" data-id="' + id + '" data-u="' + x.taker_id + '">' + esc(t.reject) + '</button>' : '') +
          '<button type="button" class="btn-secondary" data-j="msg" data-u="' + x.taker_id + '">' + esc(t.contact) + '</button></div></div>';
      }).join('') : '<p class="cu-jhint">' + esc(t.noTakers) + '</p>') + '</section>';
    }
    modal(coverHtml(j, 'cu-jd-cover') +
      '<div class="cu-jd-top"><span class="cu-job-cat">' + icon(j.category) + esc(t.cat[j.category]) + '</span>' + lockHtml(j) + flag + '<span class="cu-jstatus s-' + j.status + '">' + esc(t.status[j.status]) + '</span>' + (j.proof_required ? '<span class="cu-jstatus s-proof">' + esc(t.proofReq) + '</span>' : '') + '</div>' +
      '<h2 class="cu-jd-t">' + esc(j.title) + '</h2>' +
      '<div class="cu-jd-by">' + esc(t.by) + ' <button type="button" data-j="profile" data-u="' + j.poster_id + '">' + esc(nameOf(j.poster_id)) + '</button>' +
        (j.cohost_id ? ' &amp; <button type="button" data-j="profile" data-u="' + j.cohost_id + '">' + esc(nameOf(j.cohost_id)) + '</button> <span class="cu-cohost-tag">' + esc(t.cohost) + '</span>' : '') + '</div>' +
      (!mine && mgr ? '<p class="cu-jhint cu-cohost-you">' + esc(t.cohostYou) + '</p>' : '') +
      facts + (j.description ? '<p class="cu-jd-desc">' + esc(j.description) + '</p>' : '') +
      (actions ? '<div class="cu-jact main">' + actions + '</div>' + (mgr && !crewN && (j.status === 'open' || j.status === 'full') ? '<p class="ds-note tone-warn" id="cuNoCrew">' + esc(t.noCrew) + '</p>' : '') : '') + shipsHtml + mission +
      (mine && isGroup(j) && (j.status === 'open' || j.status === 'full') ? '<section class="cu-jsec"><h4>' + esc(t.cohost) + '</h4><p class="cu-jhint">' + esc(t.cohostHint) + '</p><div class="cu-cohost" id="cuCohostBox"></div></section>' : '') + takersHtml,
      'cu-jd ' + (j.is_pirate ? 'is-pirate' : ''));
    var chb = $('cuCohostBox');
    if(chb) cohostPicker(chb, j.cohost_id ? { id:j.cohost_id, name:nameOf(j.cohost_id) } : null, async function(uid){
      var r = await sb.rpc('job_set_cohost', { p_job:id, p_user:uid });
      if(r.error){ toast(t.errGeneric + (/job_set_cohost/.test(r.error.message || '') ? t.errV7 : errMsg(r.error)), true); return false; }
      toast(t.okCohost); await loadAll(); closeModal(); openJob(id); return true;
    });
    var form = d.querySelector('#cuJobModal .cu-jproof');
    if(form) form.addEventListener('submit', function(e){ e.preventDefault(); submitProof(id, form); });
    markRead();
  }

  // Choix d'un joueur par son pseudo (recherche dans les profils) ; onPick(id | null)
  function cohostPicker(box, cur, onPick){
    var t = T();
    var paint = function(sel){
      box.innerHTML = sel
        ? '<div class="cu-cohost-cur"><span class="cu-cohost-av">' + esc((sel.name || '?').charAt(0).toUpperCase()) + '</span><b>' + esc(sel.name) + '</b>' + (onPick ? '<button type="button" class="mk-link" data-ch="del">' + esc(t.cohostDel) + '</button>' : '') + '</div>'
        : '<div class="cu-cohost-q"><input type="search" placeholder="' + esc(t.cohostPh) + '" autocomplete="off" maxlength="40"><div class="cu-cohost-sug" hidden></div></div>';
      box.__sel = sel || null;
    };
    paint(cur);
    var timer = 0;
    box.addEventListener('input', function(e){
      if(!e.target.matches('.cu-cohost-q input')) return;
      var q = e.target.value.trim().replace(/[%,()*]/g, ''), sug = box.querySelector('.cu-cohost-sug');
      clearTimeout(timer);
      if(q.length < 2){ sug.hidden = true; return; }
      timer = setTimeout(async function(){
        var r = await sb.from('profiles').select('id,rsi_handle,discord_username').or('rsi_handle.ilike.%' + q + '%,discord_username.ilike.%' + q + '%').limit(6);
        var list = ((r && r.data) || []).filter(function(p){ return p.id !== me(); });
        sug.innerHTML = list.length ? list.map(function(p){ var n = p.rsi_handle || p.discord_username || '?'; S.people[p.id] = p; return '<button type="button" data-ch="pick" data-id="' + p.id + '" data-n="' + esc(n) + '"><b>' + esc(n) + '</b>' + (p.rsi_handle && p.discord_username ? '<small>@' + esc(p.discord_username) + '</small>' : '') + '</button>'; }).join('') : '<div class="cu-cohost-none">' + esc(t.noMatch) + '</div>';
        sug.hidden = false;
      }, 220);
    });
    box.addEventListener('click', async function(e){
      var b = e.target.closest('[data-ch]'); if(!b) return;
      e.preventDefault();
      if(b.getAttribute('data-ch') === 'pick'){
        var sel = { id:b.getAttribute('data-id'), name:b.getAttribute('data-n') };
        if(onPick){ if(await onPick(sel.id)) return; else return; }
        paint(sel);
      } else {
        if(onPick){ await onPick(null); return; }
        paint(null);
      }
    });
    return function(){ return box.__sel ? box.__sel.id : null; };
  }
  function openForm(preset, edit, prefill){
    var t = T();
    if(window.CU.isGuest()){ try{ needLogin('generic'); }catch(e){} return; }
    if(preset === 'rescue' && !edit && window.CURescue){ window.CURescue.open(); return; }   // secourisme : deux gestes, pas le long formulaire
    var myOrg = window.CUOrg && window.CUOrg.ready() && (!edit || (edit.poster_id === me() && edit.category !== 'rescue')) ? window.CUOrg.mine() : null;
    var orgOn = !!myOrg && (edit ? edit.org_id === myOrg.id : !!(prefill && prefill.org));
    if(prefill && prefill.org && Object.keys(prefill).length === 1) prefill = null;   // ouvert depuis l'organisation : le brouillon reste utilisable
    var m = modal(
      '<h2 class="cu-jd-t">' + esc(edit ? (edit.category === 'event' ? t.fEditEv : t.fEdit) : t.fT) + '</h2>' + (edit ? '<p class="cu-jhint">' + esc(t.fEditHint) + '</p>' : '') +
      '<div class="cu-jf-wrap"><form class="cu-jform' + (edit ? ' is-edit' : '') + '" id="cuJobForm" novalidate>' +
        '<div class="cu-jf-draft" hidden></div>' +
        // 01 · type de mission
        '<section class="cu-jf-sec"><header><span class="cu-jf-n">01</span><div><b>' + esc(t.fs1) + '</b><small>' + esc(t.fs1s) + '</small></div></header>' +
          '<div class="cu-catpick" role="radiogroup" aria-label="' + esc(t.fCat) + '">' + CATS.map(function(c, i){ return '<label class="cu-catopt"><input type="radio" name="cat" value="' + c + '"' + (i === 0 ? ' checked' : '') + '><span>' + icon(c) + esc(t.cat[c]) + '</span></label>'; }).join('') + '</div>' +
          '<div class="cu-jf-row"><div><label>' + esc(t.fMode) + '</label><div class="lb-seg cu-jmode-f"><button type="button" class="on" data-m="0">' + esc(t.legal) + '</button><button type="button" data-m="1">' + esc(t.pirate) + '</button></div></div>' +
          '<div><label>' + esc(t.fVoice) + '</label><div class="lb-seg cu-jvoice-f">' + ['fr','en','both'].map(function(v){ return '<button type="button" data-v="' + v + '">' + esc(t.voice[v]) + '</button>'; }).join('') + '</div></div></div>' +
        '</section>' +
        // 02 · l'essentiel
        '<section class="cu-jf-sec"><header><span class="cu-jf-n">02</span><div><b>' + esc(t.fs2) + '</b><small>' + esc(t.fs2s) + '</small></div></header>' +
          '<div class="cu-jf-f"><label for="cuJfT">' + esc(t.fTitle) + ' <i class="req">*</i></label><input id="cuJfT" name="title" maxlength="80" required placeholder="' + esc(t.fTitlePh) + '" aria-describedby="cuJfTe"><span class="cu-jf-cnt" data-for="cuJfT">0/80</span><p class="cu-jf-err" id="cuJfTe" hidden>' + esc(t.errTitle) + '</p></div>' +
          '<div class="cu-jtarget"><label for="cuJfG">' + esc(t.fTarget) + '</label><input id="cuJfG" name="target" maxlength="40" placeholder="' + esc(t.fTargetPh) + '"></div>' +
          '<div class="cu-jgrid2"><div><label for="cuJfR">' + esc(t.fReward) + '</label><div class="cu-jf-unit"><input id="cuJfR" name="reward" inputmode="numeric" placeholder="50 000"><span>aUEC</span></div></div>' +
          '<div class="cu-jslots"><label for="cuJfN">' + esc(t.fSlots) + '</label><div class="cu-jstep cu-jstep-l"><button type="button" data-fs="ndec" aria-label="−">−</button><input id="cuJfN" class="ss" name="slots" type="number" min="1" max="20" value="1"><button type="button" data-fs="ninc" aria-label="+">+</button></div></div></div>' +
          '<div class="cu-jgrid2"><div><label for="cuJfS">' + esc(t.fSys) + '</label><select id="cuJfS" name="sys"><option value="Any">' + esc(t.anywhere) + '</option><option>Stanton</option><option>Pyro</option><option>Nyx</option></select></div>' +
          '<div><label for="cuJfL">' + esc(t.fLoc) + '</label><input id="cuJfL" name="loc" maxlength="80" data-combo="lieu" autocomplete="off" placeholder="' + esc(t.fLocPh) + '"></div></div>' +
        '</section>' +
        // 03 · équipage & horaire (jobs de groupe et events) : bien visible, jamais replié
        '<section class="cu-jf-sec cu-jfleet"><header><span class="cu-jf-n">03</span><div><b>' + esc(t.fs3) + '</b><small>' + esc(t.fShipsHint) + '</small></div></header>' +
          '<label for="cuJfW" class="cu-jw-l"></label><input id="cuJfW" name="when" type="datetime-local">' +
          '<label>' + esc(t.fShips) + '</label><div class="cu-jshipl" id="cuJfShips"></div><div class="cu-jship-sum" id="cuJfShipSum" aria-live="polite"></div>' +
          '<button type="button" class="btn-secondary cu-jship-add" data-fs="add">' + esc(t.fShipAdd) + '</button>' +
          '<div class="cu-jseat"><label for="cuJfMe">' + esc(t.mySeat) + '</label><select id="cuJfMe" name="myseat"></select></div>' +
          (edit && edit.poster_id !== me() ? '' : '<div class="cu-jcohost"><label>' + esc(t.cohost) + '</label><p class="cu-jhint">' + esc(t.cohostHint) + '</p><div class="cu-cohost" id="cuJfCo"></div></div>') +
        '</section>' +
        // 04 · détails facultatifs
        '<details class="cu-jf-sec cu-jf-more"' + (edit ? ' open' : '') + '><summary><span class="cu-jf-n">04</span><div><b>' + esc(t.fs4) + '</b><small>' + esc(t.fs4s) + '</small></div><i class="chev" aria-hidden="true">▾</i></summary>' +
          '<label for="cuJfD">' + esc(t.fDesc) + '</label><textarea id="cuJfD" name="desc" maxlength="1200" placeholder="' + esc(t.fDescPh) + '"></textarea>' +
          '<label>' + esc(t.fPhoto) + '</label><div class="cu-jphoto" id="cuJfPh"><div class="cu-jphoto-prev">' + artHtml('bounty') + '</div>' +
            '<div class="cu-jphoto-c"><p class="cu-jhint">' + esc(t.fPhotoHint) + '</p><div class="cu-jact"><label class="btn-secondary cu-jphoto-pick">' + esc(t.fPhotoPick) + '<input type="file" accept="image/*" name="photo" hidden></label>' +
            '<button type="button" class="mk-link cu-jphoto-del" hidden>' + esc(t.fPhotoDel) + '</button></div></div></div>' +
          '<label class="cu-check"><input type="checkbox" name="proof" checked> ' + esc(t.fProof) + '</label>' +
        '</details>' +
        // 05 · pour qui (membre d'une organisation, auteur du job ; un SOS reste public) : public ou réservé, voir cu-org.js
        (myOrg ? '<section class="cu-jf-sec cu-jorg"><div class="cu-jorg-c" role="radiogroup" aria-label="' + esc(t.org.k) + '">' +
          '<label class="cu-jorg-o"><input type="radio" name="org" value="0"' + (orgOn ? '' : ' checked') + '><span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18M12 3c-5 5-5 13 0 18"/></svg><b>' + esc(t.org.all) + '</b><small>' + esc(t.org.allS) + '</small></span></label>' +
          '<label class="cu-jorg-o"><input type="radio" name="org" value="1"' + (orgOn ? ' checked' : '') + '><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + window.CUOrg.glyph(myOrg) + '"/></svg><b>' + esc(myOrg.name) + '</b><small>' + esc(t.org.onlyS) + '</small></span></label></div></section>' : '') +
        '<div class="cu-jf-foot"><p class="cu-jhint">' + esc(t.fRules) + '</p><div class="cu-jact"><button type="submit" class="btn-primary">' + esc(edit ? t.fSave : t.fSubmit) + '</button><button type="button" class="btn-secondary" data-j="x">' + esc(t.fCancel) + '</button></div></div>' +
      '</form>' +
      '<aside class="cu-jf-pv" aria-label="' + esc(t.fPv) + '"><div class="cu-jf-pvh"><i></i>' + esc(t.fPv) + '</div><div class="cu-jf-pvc" id="cuJfPv" aria-hidden="true"></div><p class="cu-jhint">' + esc(t.fPvS) + '</p></aside></div>' +
      '</form>', 'cu-jf');
    var f = m.querySelector('#cuJobForm'), pirate = false;
    if(preset && CATS.indexOf(preset) !== -1){ var pr = f.querySelector('input[name=cat][value="' + preset + '"]'); if(pr) pr.checked = true; }
    var photo = null, prev = f.querySelector('.cu-jphoto-prev'), delB = f.querySelector('.cu-jphoto-del'), pIn = f.querySelector('input[name=photo]');
    var showPrev = function(){
      var c = f.querySelector('input[name=cat]:checked').value;
      if(photo){ var u = URL.createObjectURL(photo); prev.innerHTML = '<img loading="lazy" decoding="async" src="' + u + '" alt="">'; prev.classList.add('has-photo'); }
      else { prev.innerHTML = artHtml(c); prev.classList.remove('has-photo'); }
      delB.hidden = !photo;
    };
    var shipBox = f.querySelector('#cuJfShips');
    var shipRow = function(sh){
      var r = d.createElement('div'); r.className = 'cu-jshipr';
      var tk = sh ? (sh.taken || 0) : 0;
      if(sh){ r.setAttribute('data-k', sh.k); r.setAttribute('data-taken', tk); }
      // vaisseau : nom · nombre de places (− / +) · aperçu des places (cases pleines = déjà à bord)
      r.innerHTML = '<span class="cu-jshipr-n"></span><input class="sn" maxlength="40" placeholder="' + esc(t.fShipPh) + '" data-combo="ship" autocomplete="off" value="' + esc(sh ? sh.name : '') + '">' +
        '<div class="cu-jstep"><button type="button" data-fs="dec" aria-label="−">−</button><input class="ss" type="number" min="' + Math.max(1, tk) + '" max="50" value="' + (sh ? sh.slots : 2) + '" aria-label="' + esc(t.seats) + '"><button type="button" data-fs="inc" aria-label="+">+</button></div>' +
        '<div class="cu-jshipr-pv"></div>' +
        '<button type="button" class="gear-btn" data-fs="del" title="' + esc(t.fShipDel) + '" aria-label="' + esc(t.fShipDel) + '"' + (tk ? ' disabled' : '') + '>✕</button>';
      shipBox.appendChild(r); syncShips(); return r;
    };
    var seatSel = f.querySelector('#cuJfMe');
    var coInit = edit && edit.cohost_id ? { id:edit.cohost_id, name:nameOf(edit.cohost_id) } : null;
    var coGet = f.querySelector('#cuJfCo') ? cohostPicker(f.querySelector('#cuJfCo'), coInit, null) : function(){ return undefined; };
    var syncShips = function(){
      f.classList.toggle('has-ships', !!shipBox.children.length);
      var totS = 0, totT = 0, idx = 0;
      shipBox.querySelectorAll('.cu-jshipr').forEach(function(r){
        var ss = r.querySelector('.ss'), tk = +(r.getAttribute('data-taken') || 0), sl = Math.min(50, Math.max(Math.max(1, tk), parseInt(ss.value, 10) || 1));
        totS += sl; totT += tk; idx++;
        r.querySelector('.cu-jshipr-n').textContent = (idx < 10 ? '0' : '') + idx;
        var pv = r.querySelector('.cu-jshipr-pv'); if(pv && window.CUKit) pv.innerHTML = window.CUKit.seats(tk, sl, 16);
      });
      var sum = f.querySelector('#cuJfShipSum');
      if(sum) sum.innerHTML = idx ? '<b>' + idx + '</b> ' + esc(idx > 1 ? t.ships.toLowerCase() : t.fShip1) + ' · <b>' + totS + '</b> ' + esc(t.seats) + (totT ? ' · <b>' + totT + '</b> ' + esc(t.crewOn) : '') : '';
      var cur = seatSel.value, n = 0, opts = '<option value="">' + esc(t.mySeatNone) + '</option>';
      shipBox.querySelectorAll('.cu-jshipr').forEach(function(r){
        var nm = r.querySelector('.sn').value.trim(); if(!nm || n >= 12) return; n++;
        opts += '<option value="s' + n + '">' + esc(nm) + '</option>';
      });
      seatSel.innerHTML = opts;
      if([].some.call(seatSel.options, function(o){ return o.value === cur; })) seatSel.value = cur;
    };
    shipBox.addEventListener('input', function(e){ if(e.target.classList.contains('sn') || e.target.classList.contains('ss')) syncShips(); });
    f.addEventListener('click', function(e){
      var b = e.target.closest('[data-fs]'); if(!b) return;
      var fs = b.getAttribute('data-fs');
      if(fs === 'add'){ var r = shipRow(); r.querySelector('.sn').focus(); }
      else if(fs === 'inc' || fs === 'dec'){ var ss = b.parentNode.querySelector('.ss'), mn = +ss.min || 1; ss.value = Math.min(50, Math.max(mn, (parseInt(ss.value, 10) || 1) + (fs === 'inc' ? 1 : -1))); syncShips(); }
      else if(fs === 'del'){ b.closest('.cu-jshipr').remove(); syncShips(); }
    });
    var syncCat = function(){ var c = f.querySelector('input[name=cat]:checked').value; f.classList.toggle('is-bounty', c === 'bounty');
      var fleet = FLEET.indexOf(c) !== -1; f.classList.toggle('is-fleet', fleet); f.classList.toggle('is-event', c === 'event');
      f.querySelector('.cu-jw-l').textContent = c === 'event' ? t.fWhen : t.fWhenOpt;
      if(c === 'event' && !shipBox.children.length && !edit) shipRow(); if(!edit) f.querySelector('input[name=proof]').checked = (c === 'bounty'); if(!photo) showPrev(); };
    f.addEventListener('change', function(e){
      if(e.target.name === 'cat' && e.target.value === 'rescue' && !edit && window.CURescue){ closeModal(); window.CURescue.open(); return; }
      if(e.target.name === 'cat') syncCat();
      if(e.target.name === 'photo'){
        var fl = e.target.files && e.target.files[0];
        if(fl && fl.size > 8 * 1024 * 1024){ toast(t.errBig, true); e.target.value = ''; return; }
        photo = fl || null; showPrev();
      }
    });
    var keepPhoto = edit && edit.photo_url ? edit.photo_url : null;
    delB.addEventListener('click', function(){ photo = null; keepPhoto = null; pIn.value = ''; showPrev(); });
    if(edit){
      var put = function(n, v){ var x = f.querySelector('[name="' + n + '"]'); if(x && v != null) x.value = v; };
      put('title', edit.title); put('desc', edit.description || ''); put('reward', edit.reward ? String(edit.reward) : '');
      put('sys', edit.system || 'Any'); put('loc', edit.location || ''); put('target', edit.target_handle || '');
      f.querySelector('input[name=proof]').checked = !!edit.proof_required;
      if(edit.starts_at){ var dt = new Date(edit.starts_at), z = function(n){ return ('0' + n).slice(-2); }; put('when', dt.getFullYear() + '-' + z(dt.getMonth() + 1) + '-' + z(dt.getDate()) + 'T' + z(dt.getHours()) + ':' + z(dt.getMinutes())); }
      f.querySelectorAll('input[name=cat]').forEach(function(x){ x.disabled = x.value !== edit.category; });
      shipsOf(edit).forEach(function(sh){ shipRow(sh); });
      if(!shipsOf(edit).length && (edit.taken || 0) > 0) f.classList.add('no-ship-edit');   // places déjà prises sans vaisseaux : on ne passe pas en mode vaisseaux
      if(edit.is_pirate){ pirate = true; f.classList.add('is-pirate'); f.querySelectorAll('.cu-jmode-f button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-m') === '1'); }); }
    }
    var showPrev0 = showPrev;
    showPrev = function(){ showPrev0(); if(!photo && keepPhoto){ prev.innerHTML = '<img loading="lazy" decoding="async" src="' + esc(keepPhoto) + '" alt="">'; prev.classList.add('has-photo'); delB.hidden = false; } };
    syncCat();
    if(edit){ f.querySelector('input[name=proof]').checked = !!edit.proof_required; showPrev(); }
    // langue du vocal : celle du job édité, sinon celle du site
    var voice = (edit && edit.voice_lang) || (window.CU.lang() === 'en' ? 'en' : 'fr');
    function paintVoice(){ f.querySelectorAll('.cu-jvoice-f button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-v') === voice); }); }
    paintVoice();
    f.querySelector('.cu-jvoice-f').addEventListener('click', function(e){ var b = e.target.closest('button[data-v]'); if(!b) return; voice = b.getAttribute('data-v'); paintVoice(); });
    f.querySelector('.cu-jmode-f').addEventListener('click', function(e){
      var b = e.target.closest('button[data-m]'); if(!b) return;
      pirate = b.getAttribute('data-m') === '1';
      f.querySelectorAll('.cu-jmode-f button').forEach(function(x){ x.classList.toggle('on', x === b); });
      f.classList.toggle('is-pirate', pirate);
    });
    /* ---- aperçu en direct, validation dans le champ, brouillon ---- */
    var pvBox = m.querySelector('#cuJfPv'), tIn = f.querySelector('#cuJfT'), tErr = f.querySelector('#cuJfTe'), rIn = f.querySelector('#cuJfR');
    var pvT = null;
    function curShips(){ return [].map.call(shipBox.querySelectorAll('.cu-jshipr'), function(r){ return { name:r.querySelector('.sn').value.trim(), slots:Math.min(50, Math.max(1, parseInt(r.querySelector('.ss').value, 10) || 1)), taken:+(r.getAttribute('data-taken') || 0) }; }).filter(function(x){ return x.name; }); }
    function renderPv(){
      clearTimeout(pvT); pvT = setTimeout(function(){
        if(!pvBox) return;
        var fd0 = new FormData(f), c = fd0.get('cat'), fleet = FLEET.indexOf(c) !== -1, sh = fleet ? curShips() : [];
        var wv = String(fd0.get('when') || '');
        var j = { id:'preview', poster_id:me(), category:c, is_pirate:pirate, title:String(fd0.get('title') || '').trim() || t.fTitlePh, reward:parseInt(String(fd0.get('reward') || '0').replace(/[^\d]/g, ''), 10) || 0,
          system:fd0.get('sys') || 'Any', location:String(fd0.get('loc') || '').trim() || null, target_handle:c === 'bounty' ? (String(fd0.get('target') || '').trim() || null) : null,
          slots:sh.length ? sh.reduce(function(a, x){ return a + x.slots; }, 0) : Math.min(20, Math.max(1, parseInt(fd0.get('slots'), 10) || 1)), taken:sh.reduce(function(a, x){ return a + (x.taken || 0); }, 0),
          ships:sh.map(function(x, i){ return { k:'s' + (i + 1), name:x.name, slots:x.slots, taken:x.taken || 0 }; }), starts_at:fleet && wv ? new Date(wv).toISOString() : null, status:'open', created_at:new Date().toISOString(),
          voice_lang:voice, org_id:myOrg && fd0.get('org') === '1' ? myOrg.id : null, photo_url:photo ? URL.createObjectURL(photo) : (keepPhoto || null), proof_required:!!fd0.get('proof') };
        var h = ''; try{ h = cardHtml(j); }catch(err){ h = ''; }
        pvBox.innerHTML = h + (sh.length && window.CUKit ? '<div class="cu-jf-pvman">' + window.CUKit.manifest(j.ships, null, window.CU.lang()) + '</div>' : '');
      }, 60);
    }
    function cnt(){ var c0 = f.querySelector('.cu-jf-cnt[data-for="cuJfT"]'); if(c0) c0.textContent = tIn.value.length + '/80'; }
    function checkTitle(show){ var ok = tIn.value.trim().length >= 3; if(show || ok){ tErr.hidden = ok; tIn.classList.toggle('is-err', !ok); tIn.setAttribute('aria-invalid', ok ? 'false' : 'true'); } return ok; }
    tIn.addEventListener('blur', function(){ if(tIn.value) checkTitle(true); });
    tIn.addEventListener('input', function(){ cnt(); if(!tErr.hidden) checkTitle(true); });
    rIn.addEventListener('input', function(){ var v = rIn.value.replace(/[^\d]/g, '').slice(0, 10), pos = rIn.value.length - rIn.selectionStart; rIn.value = v ? Number(v).toLocaleString('fr-FR').replace(/ | /g, ' ') : ''; try{ var np = Math.max(0, rIn.value.length - pos); rIn.setSelectionRange(np, np); }catch(err){} });
    f.addEventListener('click', function(e){ var b = e.target.closest('[data-fs="ninc"], [data-fs="ndec"]'); if(!b) return; var n = f.querySelector('#cuJfN'); n.value = Math.min(20, Math.max(1, (parseInt(n.value, 10) || 1) + (b.getAttribute('data-fs') === 'ninc' ? 1 : -1))); renderPv(); saveDraft(); });
    // brouillon (nouvelle annonce seulement) : rien n'est perdu si on ferme la fenêtre par erreur
    var DK = 'cu-jdraft-' + (me() || 'x'), drT = null;
    function saveDraft(){
      if(edit) return; clearTimeout(drT); drT = setTimeout(function(){
        var fd1 = new FormData(f), o = { cat:fd1.get('cat'), pirate:pirate, voice:voice, title:fd1.get('title'), desc:fd1.get('desc'), reward:fd1.get('reward'), slots:fd1.get('slots'), sys:fd1.get('sys'), loc:fd1.get('loc'), target:fd1.get('target'), when:fd1.get('when'), ships:curShips().map(function(x){ return { name:x.name, slots:x.slots }; }), at:Date.now() };
        try{ if((o.title || '').trim() || (o.desc || '').trim()) localStorage.setItem(DK, JSON.stringify(o)); }catch(err){}
      }, 300);
    }
    function dropDraft(){ try{ localStorage.removeItem(DK); }catch(err){} }
    // pré-remplissage (ex. « Demander une escorte » depuis Où vendre ?) : prioritaire sur le brouillon
    if(!edit && prefill){
      var put3 = function(n, v){ var x = f.querySelector('[name="' + n + '"]'); if(x && v != null && v !== ''){ x.value = v; x.dispatchEvent(new Event('input', { bubbles:true })); } };
      put3('title', prefill.title); put3('desc', prefill.desc); put3('reward', prefill.reward ? String(prefill.reward) : ''); put3('sys', prefill.sys); put3('loc', prefill.loc); put3('when', prefill.when);
      if(prefill.desc){ var mo3 = f.querySelector('.cu-jf-more'); if(mo3) mo3.open = true; }
      syncCat();
    }
    if(!edit && !prefill){
      var dr = null; try{ dr = JSON.parse(localStorage.getItem(DK) || 'null'); }catch(err){}
      if(dr && dr.at && Date.now() - dr.at < 7 * 86400000 && (!preset || preset === dr.cat)){
        var cb = f.querySelector('input[name=cat][value="' + dr.cat + '"]'); if(cb){ cb.checked = true; }
        var put2 = function(n, v){ var x = f.querySelector('[name="' + n + '"]'); if(x && v != null && v !== '') x.value = v; };
        put2('title', dr.title); put2('desc', dr.desc); put2('reward', dr.reward); put2('slots', dr.slots); put2('sys', dr.sys); put2('loc', dr.loc); put2('target', dr.target); put2('when', dr.when);
        if(dr.pirate){ pirate = true; f.classList.add('is-pirate'); f.querySelectorAll('.cu-jmode-f button').forEach(function(x){ x.classList.toggle('on', x.getAttribute('data-m') === '1'); }); }
        if(dr.voice){ voice = dr.voice; paintVoice(); }
        syncCat();
        if(Array.isArray(dr.ships) && dr.ships.length){ shipBox.innerHTML = ''; dr.ships.forEach(function(x){ var r = shipRow(); r.querySelector('.sn').value = x.name; r.querySelector('.ss').value = x.slots; }); syncShips(); }
        if(dr.desc){ var mo = f.querySelector('.cu-jf-more'); if(mo) mo.open = true; }
        var bar = f.querySelector('.cu-jf-draft'); bar.hidden = false;
        bar.innerHTML = '<span><i></i>' + esc(t.draftR) + '</span><button type="button" class="mk-link">' + esc(t.draftX) + '</button>';
        bar.querySelector('button').onclick = function(){ dropDraft(); openForm(preset); };
      }
    }
    /* parcours en étapes (CUFunnel.paginate) : une question par écran, l'aperçu en direct reste à côté */
    var catLbl = function(){ var c = f.querySelector('input[name=cat]:checked'); return c ? t.cat[c.value] + (pirate ? ' · ' + t.pirate : '') : ''; };
    if(myOrg) m.querySelector('.cu-jf').classList.add('has-org');   // une étape de plus : rail resserré
    var fn = window.CUFunnel ? window.CUFunnel.paginate(f, { lang:function(){ return window.CU.lang(); }, foot:f.querySelector('.cu-jf-foot'), rail:{ host:m.querySelector('.cu-jf'), before:m.querySelector('.cu-jf-wrap') },
      pre:!edit && window.CU.createStep ? Object.assign(window.CU.createStep(preset === 'event' ? 'event' : preset === 'mining' ? 'fleet' : 'job'), { go:function(){ closeModal(); window.CU.go('create'); } }) : null,
      groups:[
        { el:f.querySelector('.cu-jf-sec'), label:{ fr:'Type', en:'Type' }, q:{ fr:'Quel <span>type</span> de mission ?', en:'What <span>kind</span> of mission?' }, sum:catLbl },
        { el:f.querySelectorAll('.cu-jf-sec')[1], label:{ fr:'L\'essentiel', en:'Essentials' }, q:{ fr:'Les <span>infos</span> clés', en:'The <span>key</span> details' },
          check:function(){ var ok = checkTitle(true); if(!ok) try{ tIn.focus(); }catch(e){} return ok; }, sum:function(){ return tIn.value.trim().slice(0, 28); } },
        { el:f.querySelector('.cu-jfleet'), label:{ fr:'Équipage', en:'Crew' }, q:{ fr:'Ton <span>équipage</span> et l\'horaire', en:'Your <span>crew</span> and time' },
          skip:function(){ return !f.classList.contains('is-fleet'); }, sum:function(){ var n = shipBox.querySelectorAll('.cu-jshipr').length; return n ? n + ' ' + (n > 1 ? t.ships.toLowerCase() : t.fShip1) : ''; } },
        { el:f.querySelector('.cu-jf-more'), label:{ fr:'Détails', en:'Details' }, q:{ fr:'Les <span>détails</span>', en:'The <span>details</span>' } },
        { el:f.querySelector('.cu-jorg'), label:{ fr:TXT.fr.org.k, en:TXT.en.org.k }, q:{ fr:TXT.fr.org.q, en:TXT.en.org.q }, sum:function(){ var o = f.querySelector('input[name=org]:checked'); return !o ? '' : o.value === '1' ? myOrg.name : t.org.all; } }
      ] }) : null;
    if(fn){ f.querySelector('.cu-jmode-f').addEventListener('click', function(){ setTimeout(fn.repaint, 0); }); f.addEventListener('change', function(e){ if(e.target.name === 'cat') fn.repaint(); }); }
    f.addEventListener('input', function(){ renderPv(); saveDraft(); });
    f.addEventListener('change', function(){ renderPv(); saveDraft(); });
    f.addEventListener('click', function(e){ if(e.target.closest('[data-fs], .cu-jmode-f button, .cu-jvoice-f button')) setTimeout(function(){ renderPv(); saveDraft(); }, 0); });
    cnt(); renderPv();
    f.addEventListener('submit', async function(e){
      e.preventDefault();
      var fd = new FormData(f);
      var title = String(fd.get('title') || '').trim();
      if(!checkTitle(true)){ tIn.focus(); tIn.scrollIntoView({ behavior:'smooth', block:'center' }); return; }
      var cat = fd.get('cat');
      var row = {
        poster_id: me(), category: cat, is_pirate: pirate, title: title,
        description: String(fd.get('desc') || '').trim() || null,
        reward: Math.max(0, parseInt(String(fd.get('reward') || '0').replace(/[^\d]/g, ''), 10) || 0),
        slots: Math.min(20, Math.max(1, parseInt(fd.get('slots'), 10) || 1)),
        system: fd.get('sys') || 'Any', location: String(fd.get('loc') || '').trim() || null,
        target_handle: cat === 'bounty' ? (String(fd.get('target') || '').trim() || null) : null,
        proof_required: !!fd.get('proof'),
        voice_lang: voice
      };
      var toOrg = !!myOrg && fd.get('org') === '1';
      if(!edit && toOrg) row.org_id = myOrg.id;
      if(FLEET.indexOf(cat) !== -1){
        var ships = [].map.call(shipBox.querySelectorAll('.cu-jshipr'), function(r){ var o = { name:r.querySelector('.sn').value.trim(), slots:Math.min(50, Math.max(1, parseInt(r.querySelector('.ss').value, 10) || 1)) }; if(r.getAttribute('data-k')) o.k = r.getAttribute('data-k'); return o; })
          .filter(function(x){ return x.name; });
        var wv = String(fd.get('when') || '');
        if(cat === 'event' && !wv){ toast(t.fWhenReq, true); return; }
        if(cat === 'event' && !ships.length){ toast(t.fShipErr, true); return; }
        if(wv){ try{ row.starts_at = new Date(wv).toISOString(); }catch(err){} }
        if(ships.length){ row.ships = ships; row.slots = Math.min(200, ships.reduce(function(a, x){ return a + x.slots; }, 0)); }
      }
      var btn = f.querySelector('button[type=submit]'); btn.disabled = true;
      if(photo){
        if(window.CUImg) photo = await window.CUImg.shrink(photo, { max:1280, q:.8 });   // cu-img.js : WebP ~150 Ko (site et overlay)
        var ext = ((photo.name || 'png').split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
        var path = me() + '/jobs/cover-' + Date.now() + '.' + ext;
        var up = await sb.storage.from('marketplace-photos').upload(path, photo, { upsert:true, cacheControl:'31536000' });
        if(up.error){ btn.disabled = false; toast(t.errGeneric + errMsg(up.error), true); return; }
        row.photo_url = sb.storage.from('marketplace-photos').getPublicUrl(path).data.publicUrl;
      }
      if(edit){
        var ur = await sb.rpc('job_update', { p_job:edit.id, p_title:row.title, p_description:row.description, p_reward:row.reward, p_system:row.system, p_location:row.location,
          p_target:row.target_handle, p_pirate:row.is_pirate, p_proof:row.proof_required, p_starts_at:row.starts_at || null,
          p_photo_url:row.photo_url || keepPhoto || null, p_ships:row.ships || [] });
        btn.disabled = false;
        if(ur.error){ toast(t.errGeneric + (/job_update/.test(ur.error.message || '') ? t.errV5 : errMsg(ur.error)), true); return; }
        if(voice !== (edit.voice_lang || null)){ try{ await sb.rpc('job_set_voice', { p_job:edit.id, p_lang:voice }); }catch(err){} }
        // partage : public ou réservé à mon organisation (auteur uniquement)
        if(myOrg && toOrg !== orgOn){ var og = await sb.rpc('job_set_org', { p_job:edit.id, p_org:toOrg }); if(og && og.error) toast(t.errGeneric + errMsg(og.error), true); }
        // co-organisateur ajouté, changé ou retiré depuis le formulaire (auteur uniquement)
        var coNew = coGet();
        if(coNew !== undefined && (coNew || null) !== (edit.cohost_id || null)){
          var cr2 = await sb.rpc('job_set_cohost', { p_job:edit.id, p_user:coNew || null });
          if(cr2 && cr2.error){ toast(t.errGeneric + (/job_set_cohost/.test(cr2.error.message || '') ? t.errV7 : errMsg(cr2.error)), true); }
        }
        closeModal(); toast(t.okEdit);
        await loadAll(); openJob(edit.id);
        return;
      }
      var r = await sb.from('jobs').insert(row).select().single();
      // SQL « langue du vocal » pas encore lancé : on publie sans la langue
      if(r.error && (r.error.code === 'PGRST204' || /voice_lang/.test(r.error.message || ''))){ delete row.voice_lang; r = await sb.from('jobs').insert(row).select().single(); }
      var noCol = false;
      // base pas encore à jour (colonne photo_url absente) : on publie quand même, sans photo
      if(r.error && row.photo_url && (r.error.code === 'PGRST204' || /photo_url/.test(r.error.message || ''))){
        delete row.photo_url; noCol = true;
        r = await sb.from('jobs').insert(row).select().single();
      }
      btn.disabled = false;
      if(r.error && (row.ships || row.starts_at || cat === 'event') && (r.error.code === 'PGRST204' || r.error.code === '23514' || /ships|starts_at|category/.test(r.error.message || ''))){ toast(t.errV3, true); return; }
      if(r.error){ if(window.CUPts) await window.CUPts.fail(errMsg(r.error)); else toast(t.errGeneric + errMsg(r.error), true); return; }
      // l'organisateur prend sa place tout de suite
      var seat = row.ships ? String(fd.get('myseat') || '') : '';
      if(seat && r.data && r.data.id){ var sr = await sb.rpc('job_accept', { p_job:r.data.id, p_ship:seat }); if(sr && sr.error) toast(t.errGeneric + errMsg(sr.error), true); else if(row.is_pirate && window.CUSell) window.CUSell.pirateJob(row); }
      var co = (row.ships || cat === 'event') ? coGet() : null;
      if(co && r.data && r.data.id){ var cr = await sb.rpc('job_set_cohost', { p_job:r.data.id, p_user:co }); if(cr && cr.error) toast(t.errGeneric + errMsg(cr.error), true); }
      if(window.CUPts) window.CUPts.begin(btn);
      dropDraft(); closeModal(); if(noCol || !window.CUPts) toast(noCol ? t.errPhoto : t.okPost, noCol);
      if(window.CUPts) window.CUPts.end({ obj:'job', t:t.pubT, s:toOrg ? t.pubO : t.pubS, land:['[data-job="' + r.data.id + '"]', '.cu-job[data-id="' + r.data.id + '"]', '.sp-main .sp-jlist'] });
      S.tab = 'board'; S.cat = ''; S.sys = ''; S.mode = 'all'; S.q = ''; await loadAll(); try{ window.CUSp.render(); }catch(err){}   // le job tout juste publié, là où les autres le voient
    });
    if(!fn) setTimeout(function(){ var i = $('cuJfT'); if(i) i.focus(); }, 60);
  }

  async function rpc(name, args, okMsg, confirmMsg){
    if(confirmMsg && !(await (window.cuConfirm ? window.cuConfirm(confirmMsg) : Promise.resolve(window.confirm(confirmMsg))))) return false;
    var r = await sb.rpc(name, args);
    if(r.error){ toast(T().errGeneric + errMsg(r.error), true); return false; }
    if(window.CUKit && window.CUKit.jobStats) window.CUKit.jobStats.reset();   // les chiffres de jobs ont pu changer
    if(okMsg) toast(okMsg);
    await loadAll();
    return true;
  }
  async function submitProof(id, form){
    var t = T(), file = form.querySelector('input[name=f]').files[0], note = form.querySelector('input[name=n]').value.trim();
    var btn = form.querySelector('button[type=submit]'); btn.disabled = true;
    var url = '';
    if(file){
      if(window.CUImg) file = await window.CUImg.shrink(file, { max:1600, q:.82 });   // preuve : un peu plus de détail lisible
      var ext = ((file.name || 'png').split('.').pop() || 'png').toLowerCase().replace(/[^a-z0-9]/g, '') || 'png';
      var path = me() + '/jobs/' + id + '-' + Date.now() + '.' + ext;
      var up = await sb.storage.from('marketplace-photos').upload(path, file, { upsert:true, cacheControl:'31536000' });
      if(up.error){ btn.disabled = false; toast(t.errGeneric + errMsg(up.error), true); return; }
      url = sb.storage.from('marketplace-photos').getPublicUrl(path).data.publicUrl;
    }
    var ok = await rpc('job_submit', { p_job:id, p_url:url, p_note:note }, t.okProof);
    btn.disabled = false;
    if(ok){ closeModal(); openJob(id); }
  }

  /* ------------------------------------------------------------------ clics */
  async function onClick(e){
    var card = e.target.closest('.cu-job[data-id], .cu-jrow[data-id], .cu-mj-row[data-id]');
    var b = e.target.closest('[data-j]');
    if(!b && card){ openJob(card.getAttribute('data-id')); return; }
    if(!b) return;
    var a = b.getAttribute('data-j'), v = b.getAttribute('data-v'), id = b.getAttribute('data-id'), u = b.getAttribute('data-u'), t = T();
    if(a === 'x'){ closeModal(); return; }
    if(a === 'new'){ openForm(); return; }
    if(a === 'edit'){ var ej = S.jobs.find(function(x){ return x.id === id; }); if(ej) openForm(ej.category, ej); return; }
    if(a === 'login'){ try{ loginDiscord(); }catch(err){} return; }
    if(a === 'tab'){ if(window.CU.isGuest() && v !== 'board'){ try{ needLogin('generic'); }catch(err){} return; } S.tab = v; render(); window.CU.top(); try{ d.dispatchEvent(new Event('cu:nav')); }catch(err){} return; }
    if(a === 'mf'){ S.mf = v; S.mjAll = false; render(); return; }
    if(a === 'mjAll'){ S.mjAll = !S.mjAll; render(); return; }
    if(a === 'cat'){ S.cat = v; render(); return; }
    if(a === 'mode'){ S.mode = v; render(); return; }
    if(a === 'profile'){ closeModal(); try{ openPublicProfile(u); }catch(err){} return; }
    if(a === 'msg'){ closeModal(); try{ openMsgThreadWithUser(u); }catch(err){} return; }
    if(a === 'accept' && window.CURescue && window.CURescue.state()){ var rj = S.jobs.find(function(x){ return x.id === id; }); if(rj && rj.category === 'rescue'){ b.disabled = true; if(await window.CURescue.take(rj)) closeModal(); else { b.disabled = false; loadAll(); } return; } }
    if(a === 'accept'){ var shp = b.getAttribute('data-ship'); var args = shp ? { p_job:id, p_ship:shp } : { p_job:id }; if(await rpc('job_accept', args, t.okAccept)){ pirateMode(id); closeModal(); openJob(id); } return; }
    if(a === 'abandon'){ if(await rpc('job_abandon', { p_job:id }, t.okAbandon, t.confirmAbandon)) closeModal(); return; }
    if(a === 'ok'){ var gj = S.jobs.find(function(x){ return x.id === id; }); if(await rpc('job_review', { p_job:id, p_taker:u, p_ok:true }, isGroup(gj) ? t.okApprove : t.okValid)){ closeModal(); openJob(id); } return; }
    if(a === 'ko'){ if(await rpc('job_review', { p_job:id, p_taker:u, p_ok:false }, t.okReject)){ closeModal(); openJob(id); } return; }
    if(a === 'openAll'){ if(await rpc('job_set_org', { p_job:id, p_org:false }, t.org.okOpen, t.org.openQ)){ closeModal(); openJob(id); } return; }
    if(a === 'cancelJob'){ if(await rpc('job_set_status', { p_job:id, p_status:'cancelled' }, t.okCancel, t.confirmCancel)) closeModal(); return; }
    if(a === 'close'){ var cj = S.jobs.find(function(x){ return x.id === id; }), ev = cj && cj.category === 'event'; if(await rpc('job_set_status', { p_job:id, p_status:'completed' }, ev ? t.okCloseEv : t.okClose, ev ? t.confirmCloseEv : t.confirmClose)) closeModal(); return; }
  }

  /* ------------------------------------------------------------------ notifications + encadré du dashboard */
  async function dot(){
    if(!me() || S.missing) { window.CU.setDot('jobs', false); return; }
    var u = window.CU_UNREAD; if(u && Date.now() - u.at < 60000){ window.CU.setDot('jobs', (u.cnt.jobs || 0) > 0); return; }   // compteurs déjà chargés (cu-app.js)
    try{
      var r = await sb.from('notifications').select('id', { count:'exact', head:true }).eq('user_id', me()).eq('category', 'jobs').eq('read', false);
      window.CU.setDot('jobs', (r && r.count) > 0);
    }catch(e){}
  }
  async function markRead(){
    if(!me()) return;
    try{ await sb.from('notifications').update({ read:true }).eq('user_id', me()).eq('category', 'jobs').eq('read', false); }catch(e){}
    if(window.CU_UNREAD) window.CU_UNREAD.cnt.jobs = 0;
    window.CU.setDot('jobs', false);
  }
  function eventsBox(){
    var host = $('clientTabDeliveries'); if(!host || window.CU.isGuest()) return;
    var sec = $('cuD-events'), t = T();
    if(!sec){
      sec = d.createElement('section'); sec.id = 'cuD-events'; sec.className = 'cu-dsec cu-dsec-events';
      var fresh = $('cuD-fresh'); host.insertBefore(sec, fresh || null);
      sec.addEventListener('click', function(e){
        var c = e.target.closest('.cu-job[data-id]'); if(c){ openLink(c.getAttribute('data-id')); return; }
        if(e.target.closest('[data-de]')){ S.cat = 'event'; S.tab = 'board'; window.CU.go('jobs'); render(); }
      });
      sec.addEventListener('keydown', function(e){ var c = e.target.closest && e.target.closest('.cu-job[data-id]'); if(c && e.key === 'Enter') openLink(c.getAttribute('data-id')); });
    }
    var soon = Date.now() - 3 * 3600 * 1000;
    var list = S.jobs.filter(function(j){ return j.category === 'event' && (j.status === 'open' || j.status === 'full') && (!j.starts_at || new Date(j.starts_at).getTime() >= soon); })
      .sort(function(a, b){ return new Date(a.starts_at || 8.64e15) - new Date(b.starts_at || 8.64e15); });
    if(S.missing || !list.length){ sec.hidden = true; return; }
    sec.hidden = false;
    var html = '<header class="cu-sec-h"><span class="cu-sec-k"></span><div class="cu-sec-tt"><h2>' + esc(t.evT) + '</h2><p>' + esc(t.evS) + '</p></div><button type="button" class="mk-link" data-de="1">' + esc(t.evAll) + ' ›</button></header>' +
      '<div class="cu-jgrid cu-evgrid">' + list.slice(0, 4).map(cardHtml).join('') + '</div>';
    if(sec.__h !== html){ sec.innerHTML = html; sec.__h = html; }
  }
  function dashBox(){
    var host = $('clientTabDeliveries'); if(!host || window.CU.isGuest()) return;
    var sec = $('cuD-jobs'), t = T();
    if(!sec){
      sec = d.createElement('section'); sec.id = 'cuD-jobs'; sec.className = 'cu-dsec cu-dsec-jobs';
      var fresh = $('cuD-fresh'); host.insertBefore(sec, fresh || null);
      sec.addEventListener('click', function(e){
        var row = e.target.closest('.cu-jrow[data-id]'); if(row){ window.CU.go('jobs'); setTimeout(function(){ openJob(row.getAttribute('data-id')); }, 80); return; }
        if(e.target.closest('[data-dj]')) window.CU.go('jobs');
      });
    }
    if(S.missing){ sec.hidden = true; return; }
    sec.hidden = false;
    var s = S.stats || {};
    var mine = S.jobs.filter(function(j){ return j.poster_id === me() && (j.status === 'open' || j.status === 'full'); });
    var active = S.myTakeRows.filter(function(x){ var jj = S.jobs.find(function(y){ return y.id === x.job_id; }); return ['accepted','submitted','rejected','approved'].indexOf(x.status) !== -1 && (!jj || holds(jj, x)); });
    var head = '<header class="cu-sec-h"><span class="cu-sec-k"></span><div class="cu-sec-tt"><h2>' + esc(t.dashT) + '</h2><p>' + esc(t.dashS) + '</p></div><button type="button" class="mk-link" data-dj="1">' + esc(t.dashGo) + ' ›</button></header>';
    var body;
    if(!mine.length && !active.length){
      body = '<div class="cu-empty"><cu-pt class="cu-empty-ic" k="job" live></cu-pt><div><b>' + esc(t.dashNewT) + '</b><p>' + esc(t.dashNewS) + '</p></div><button type="button" class="btn-secondary" data-dj="1">' + esc(t.dashGo) + ' ›</button></div>';
    } else {
      var pend = Object.keys(S.pendingByJob || {}).reduce(function(a, k){ return a + S.pendingByJob[k]; }, 0);
      body = statStrip([[t.stM.active, fmtN(active.length)], [t.stP.active, fmtN(mine.length)], [t.pending.replace('{n}', '').replace(/\(s\)/g, pend > 1 ? 's' : '').trim(), fmtN(pend), pend ? 'pirate' : ''], [t.stM.earned, fmtN(s.earned || 0)]]) +
        '<div class="cu-jlist">' + active.slice(0, 3).map(function(x){ var j = S.jobs.find(function(y){ return y.id === x.job_id; }); return j ? rowHtml(j, '<span class="cu-jstatus s-t-' + x.status + '">' + esc(stName(j, x.status)) + '</span>') : ''; }).join('') +
        mine.slice(0, 3).map(function(j){ var p = S.pendingByJob && S.pendingByJob[j.id]; return rowHtml(j, p ? '<span class="cu-jstatus s-pend">' + esc(t.pending.replace('{n}', p).replace(/\(s\)/g, p > 1 ? 's' : '')) + '</span>' : slotsHtml(j)); }).join('') + '</div>';
    }
    var html = head + body;
    if(sec.__h !== html){ sec.innerHTML = html; sec.__h = html; }
  }

  /* ------------------------------------------------------------------ démarrage */
  ready(function(){
    window.CU.addScene('jobsLock', bountyScene);
    el = d.createElement('div'); el.id = 'cuJobsPage'; el.className = 'cu-page cu-jobs-page'; el.hidden = true;
    var anchor = $('view-client-dash'); if(!anchor) return;
    anchor.parentNode.insertBefore(el, anchor);
    el.addEventListener('click', onClick);
    el.addEventListener('keydown', function(e){ if(e.key === 'Enter' && e.target.classList && e.target.classList.contains('cu-job')) openJob(e.target.getAttribute('data-id')); });
    el.addEventListener('input', function(e){ if(e.target.id === 'cuJobQ'){ S.q = e.target.value; clearTimeout(el.__qt); el.__qt = setTimeout(render, 160); } });
    el.addEventListener('change', function(e){ if(e.target.id === 'cuJobSys'){ S.sys = e.target.value; render(); } });
    window.CU.register('jobs', {
      el:function(){ return el; },
      onShow:function(){ render(); loadAll(); markRead(); }
    });
    // le dashboard affiche un encadré « Jobs » ; on le met à jour quand il se recharge
    var orig = window.loadClientDashboard;
    if(typeof orig === 'function') window.loadClientDashboard = function(){ var r = orig.apply(this, arguments); setTimeout(function(){ if(Date.now() - lastAll > 30000) loadAll(); }, 50); return r; };   // le dashboard se recharge souvent : les jobs suivent au plus toutes les 30 s
    var origL = window.setLang;
    if(typeof origL === 'function') window.setLang = function(){ var r = origL.apply(this, arguments); render(); if(window.CURescue) window.CURescue.repaint(); var s = $('cuD-jobs'); if(s) s.__h = null; var ev = $('cuD-events'); if(ev) ev.__h = null; dashBox(); eventsBox(); return r; };
    // secourisme : même module que l'overlay (cu-rescue.js), nourri par les jobs déjà chargés ici
    if(window.CURescue) window.CURescue.init({ sb:sb, me:me, lang:function(){ return window.CU.lang(); }, host:function(){ return d.body; }, toast:toast,
      who:function(id){ return loadPeople([id]).then(function(){ return nameOf(id); }); }, online:function(){ var x = $('onlineCountLabel'); return x ? parseInt(x.textContent, 10) || 0 : 0; },
      alert:function(o){ if(window.CUNotify){ if(o.sound) window.CUNotify.play(o.sound); return window.CUNotify.show(o); } }, chat:function(id){ try{ openMsgThreadWithUser(id); }catch(e){} },
      play:function(k){ if(window.CUNotify) window.CUNotify.play(k); }, login:function(){ try{ needLogin('generic'); }catch(e){} }, changed:function(j, mine){ window.CUJobs.merge(j, mine); }, see:function(j){ openLink(j.id); }, muted:function(){ return window.cuOverlayMuted === true; } });
    setTimeout(loadAll, 600);
    var bgN = 0;   // page Jobs affichée : 90 s ; ailleurs (encadré du dashboard, pastille) : 3 min — chaque requête compte dans les logs Supabase
    setInterval(function(){ if(window.CU.quiet()) return; bgN++; if(!el.hidden) loadAll(); else if(bgN % 2) return; else if($('clientTabDeliveries') && !$('clientTabDeliveries').hidden) loadAll(); else dot(); }, 180000);   // les nouveaux jobs arrivent aussi en temps réel : 3 min suffisent en fond
    window.CU.onWake(function(){ if(!el.hidden) loadAll(); else dot(); });
    window.CUJobs = { state:function(){ return S; },
      // SOS reçu en temps réel : la liste suit sans relire la base
      merge:function(j, mine){ if(!j || !S.ready) return; var o = S.jobs.find(function(x){ return x.id === j.id; }); if(o) Object.assign(o, j); else S.jobs.unshift(j);
        loadPeople([j.poster_id]).then(function(){ render(); dashBox(); try{ d.dispatchEvent(new Event('cu:jobs')); }catch(e){} }); if(mine) loadAll(); },
      kind:function(j){ var t = T(); return { cat:t.cat[j.category] || t.cat.other, st:t.status[j.status] || j.status, icon:icon(j.category) }; },   // Gestion : jobs réservés d'une organisation
      cover:function(j, cls){ return coverHtml(j, cls); },
      canJoin:function(j){ return !!j && !window.CU.isGuest() && j.status === 'open' && j.poster_id !== me() && j.cohost_id !== me() && !holds(j, S.myTakes[j.id]); },
      needsShip:function(j){ return shipsOf(j).length > 0; },
      // rejoindre depuis la liste (bouton à maintenir) : même appel que le bouton « Accepter » de la fiche
      accept:async function(id){ var rj = S.jobs.find(function(x){ return x.id === id; }); if(rj && rj.category === 'rescue' && window.CURescue) return window.CURescue.take(rj); if(await rpc('job_accept', { p_job:id }, T().okAccept)){ pirateMode(id); try{ render(); }catch(e){} return true; } return false; }, mine:function(){ return S.ready ? myItems() : []; }, open:openJob, reload:loadAll, link:openLink, courier:openCourier, form:function(c, prefill){ if(window.CU.current() !== 'jobs') window.CU.go('jobs'); openForm(c, null, prefill); },
      tab:function(){ return S.tab; },
      setTab:function(t){ if(t === 'posted' || t === 'missions'){ S.mf = t === 'posted' ? 'host' : 'take'; t = 'mine'; } if(['board','mine','courier'].indexOf(t) === -1) t = 'board'; S.tab = t; render(); try{ d.dispatchEvent(new Event('cu:nav')); }catch(err){} } };
    msgHooks();
    // l'ancien écran coursier mène désormais à l'onglet Jobs > Livraisons coursier
    var oSAV = window.setAdminView;
    if(typeof oSAV === 'function') window.setAdminView = function(v){ if(v === 'courier'){ openCourier(); return; } return oSAV.apply(this, arguments); };
    var oRA = window.routeApp;
    if(typeof oRA === 'function') window.routeApp = function(){
      var r = oRA.apply(this, arguments);
      try{ if(currentView === 'courier'){ currentView = 'client'; openCourier(); } }catch(e){}
      return r;
    };
    setInterval(function(){ if(!window.CU.quiet() && !el.hidden && S.tab === 'courier' && isCourier()){ courierAt = Date.now(); try{ loadCourierData(); }catch(e){} } }, 30000);
    // lien direct vers un job (?job=<id>, par exemple depuis l'alerte Discord) : réservé aux joueurs connectés
    try{
      var jid = new URLSearchParams(location.search).get('job') || sessionStorage.getItem('cu_pending_job');
      if(jid && /^[0-9a-f-]{36}$/i.test(jid)){
        var tries = 0;
        (function wait(){
          if(!window.CU.isGuest()) return openLink(jid);
          if(++tries < 25) return setTimeout(wait, 250);   // la session Discord se charge
          openLink(jid);
        })();
      }
    }catch(e){}
  });

  /* ------------------------------------------------------------------ missions de coursier, dans l'onglet Jobs */
  // Le tableau coursier d'origine (#courierDash) est déplacé ici le temps de l'onglet : toute sa logique reste la même.
  function views(){ try{ return availableViews(); }catch(e){ return []; } }
  // rôle coursier réel (un admin a accès à tout, mais sans ce rôle il voit l'encart « Deviens coursier »)
  function hasCourierRole(){ try{ return !!(profile && profile.is_courier); }catch(e){ return false; } }
  function isCourier(){ return !window.CU.isGuest() && views().indexOf('courier') !== -1; }
  function courierDot(){ var x = $('dotTabPending'); return !!(x && x.classList.contains('show')); }
  var courierAt = 0;
  function mountCourier(){
    var slot = $('cuJCourier'), cd = $('courierDash'); if(!slot || !cd) return;
    if(cd.parentNode !== slot) slot.appendChild(cd);
    var blk = $('courierBlocked'); if(blk && blk.parentNode !== slot) slot.insertBefore(blk, cd);
    try{ var ap = $('courierAchPane'); if(ap && !ap.hidden) switchCourierTab('pending'); }catch(e){}
    if(Date.now() - courierAt > 15000){ courierAt = Date.now(); try{ loadCourierData(); }catch(e){} }
  }
  function unmountCourier(){
    var home = $('view-courier-dash'), cd = $('courierDash'), blk = $('courierBlocked');
    if(!home || !cd || cd.parentNode === home) return;
    if(blk) home.appendChild(blk);
    home.appendChild(cd);
  }
  function openCourier(){
    S.tab = 'courier'; courierAt = 0;
    window.CU.go('jobs');
    render();
    try{ d.dispatchEvent(new Event('cu:nav')); }catch(e){}
  }

  /* ------------------------------------------------------------------ ouvrir un job depuis un lien ou un message */
  async function openLink(id){
    if(window.CU.isGuest()){
      try{ sessionStorage.setItem('cu_pending_job', id); }catch(e){}
      try{ needLogin('generic'); }catch(e){}
      return;
    }
    try{ sessionStorage.removeItem('cu_pending_job'); }catch(e){}
    window.CU.go('jobs');
    for(var i = 0; i < 40 && (!S.ready || S.loading); i++) await new Promise(function(r){ setTimeout(r, 150); });
    if(!S.jobs.some(function(j){ return j.id === id; })){
      try{ var r = await sb.from('jobs').select('*').eq('id', id).maybeSingle(); if(r && r.data){ S.jobs.push(r.data); await loadPeople([r.data.poster_id]); } }catch(e){}
    }
    openJob(id);
  }

  /* ------------------------------------------------------------------ messagerie : carte « job accepté » */
  var JOB_MARK = '::job::';
  function parseJobMsg(c){ if(!c || c.indexOf(JOB_MARK) !== 0) return null; try{ return JSON.parse(c.slice(JOB_MARK.length)); }catch(e){ return null; } }
  var MT = {
    fr:{ recv:'Job accepté', recvS:'a accepté ton job', sent:'Tu as accepté ce job', see:'Voir le job', prev:'Job accepté',
      approve:'Approuver', validate:'Mission réussie', reject:'Refuser', sure:'Confirmer le refus',
      st:{ accepted:'En attente de ta réponse', submitted:'Preuve envoyée', approved:'Participation approuvée', validated:'Mission validée', rejected:'Participation refusée', abandoned:'A abandonné ce job' },
      okA:'Participation approuvée.', okV:'Mission validée.', okR:'Participation refusée.' },
    en:{ recv:'Job accepted', recvS:'accepted your job', sent:'You accepted this job', see:'View job', prev:'Job accepted',
      approve:'Approve', validate:'Mission complete', reject:'Decline', sure:'Confirm decline',
      st:{ accepted:'Waiting for your answer', submitted:'Proof sent', approved:'Participation approved', validated:'Mission validated', rejected:'Participation declined', abandoned:'Left this job' },
      okA:'Participation approved.', okV:'Mission validated.', okR:'Participation declined.' }
  };
  function jobBubble(j, isMine, sender){
    var m = MT[window.CU.lang()], t = T();
    // côté organisateur : approuver / refuser le joueur directement depuis le message
    var rv = !isMine && sender && j.id ? '<div class="cu-jmsg-rv" data-job="' + esc(j.id) + '" data-taker="' + esc(sender) + '" data-grp="' + (j.c === 'event' || j.s ? 1 : 0) + '"></div>' : '';
    return '<div class="cu-jmsg' + (j.p ? ' is-pirate' : '') + '"><div class="cu-jmsg-h"><span class="cu-jmsg-ic">' + icon(j.c) + '</span>' +
      '<div><b>' + esc(isMine ? m.sent : m.recv) + '</b><small>' + esc(t.cat[j.c] || '') + (isMine ? '' : ' · ' + esc(m.recvS)) + '</small></div></div>' +
      '<div class="cu-jmsg-t">' + esc(j.t || '') + (j.s ? ' <small>· ' + esc(j.s) + '</small>' : '') + '</div>' +
      '<div class="cu-jmsg-f"><span>' + fmtN(j.r || 0) + ' <small>aUEC</small></span><button type="button" class="mk-link" onclick="CUJobs.link(\'' + esc(j.id) + '\')">' + esc(m.see) + ' ›</button></div>' + rv + '</div>';
  }
  /* état de la participation + boutons, chargés après l'affichage de la conversation */
  var rvT = null;
  function rvLater(){ clearTimeout(rvT); rvT = setTimeout(fillReviews, 30); }
  function rvHtml(box, st){
    var m = MT[window.CU.lang()], grp = box.getAttribute('data-grp') === '1';
    if(!st) return '';
    if(st === 'accepted' || st === 'submitted'){
      return '<div class="cu-jmsg-rvst">' + esc(m.st[st]) + '</div><div class="cu-jmsg-rva">' +
        '<button type="button" class="btn-logout btn-sm" data-jrv="0">' + esc(m.reject) + '</button>' +
        '<button type="button" class="btn-primary btn-sm" data-jrv="1">' + esc(grp ? m.approve : m.validate) + '</button></div>';
    }
    return '<div class="cu-jmsg-rvst is-' + st + '">' + (st === 'approved' || st === 'validated' ? '✓ ' : '') + esc(m.st[st] || st) + '</div>';
  }
  async function fillReviews(){
    var boxes = [].slice.call(d.querySelectorAll('.cu-jmsg-rv:not([data-st])'));
    if(!boxes.length || !me()) return;
    var jobs = {}, takers = {};
    boxes.forEach(function(b){ jobs[b.getAttribute('data-job')] = 1; takers[b.getAttribute('data-taker')] = 1; b.setAttribute('data-st', '…'); });
    var r = null;
    try{ r = await sb.from('job_takers').select('job_id,taker_id,status').in('job_id', Object.keys(jobs)).in('taker_id', Object.keys(takers)); }catch(e){}
    var map = {}; ((r && r.data) || []).forEach(function(x){ map[x.job_id + ':' + x.taker_id] = x.status; });
    boxes.forEach(function(b){ var st = map[b.getAttribute('data-job') + ':' + b.getAttribute('data-taker')] || ''; b.setAttribute('data-st', st); b.innerHTML = rvHtml(b, st); });
  }
  d.addEventListener('click', async function(e){
    var btn = e.target.closest && e.target.closest('.cu-jmsg-rv [data-jrv]'); if(!btn) return;
    e.stopPropagation();
    var box = btn.closest('.cu-jmsg-rv'), ok = btn.getAttribute('data-jrv') === '1', m = MT[window.CU.lang()];
    if(!ok && !btn.classList.contains('is-sure')){ btn.classList.add('is-sure'); btn.textContent = m.sure; return; }   // refus : 2e clic pour confirmer
    [].forEach.call(box.querySelectorAll('button'), function(b){ b.disabled = true; });
    var r = null;
    try{ r = await sb.rpc('job_review', { p_job:box.getAttribute('data-job'), p_taker:box.getAttribute('data-taker'), p_ok:ok }); }catch(err){ r = { error:err }; }
    if(!r || r.error){ toast(errMsg(r && r.error), true); box.removeAttribute('data-st'); rvLater(); return; }
    var grp = box.getAttribute('data-grp') === '1', st = !ok ? 'rejected' : grp ? 'approved' : 'validated';
    // toutes les cartes de ce joueur pour ce job (site, tiroir mobile) passent au nouvel état
    [].forEach.call(d.querySelectorAll('.cu-jmsg-rv[data-job="' + box.getAttribute('data-job') + '"][data-taker="' + box.getAttribute('data-taker') + '"]'), function(b){ b.setAttribute('data-st', st); b.innerHTML = rvHtml(b, st); });
    toast(!ok ? m.okR : grp ? m.okA : m.okV);
    try{ loadAll(); }catch(err){}
  }, true);
  function msgHooks(){
    var ob = window.chatBubbleHtml;
    if(typeof ob === 'function') window.chatBubbleHtml = function(item, isMine){
      var j = item && parseJobMsg(item.content);
      if(!j) return ob.apply(this, arguments);
      var time = ''; try{ time = new Date(item.created_at).toLocaleTimeString(LANG === 'en' ? 'en-GB' : 'fr-FR', { hour:'2-digit', minute:'2-digit' }); }catch(e){}
      rvLater();
      return '<div class="chat-bubble-row ' + (isMine ? 'mine' : 'theirs') + '"><div class="chat-bubble cu-jmsg-b">' + jobBubble(j, isMine, item.sender_id) + '<div class="chat-bubble-time">' + esc(time) + '</div></div></div>';
    };
    var op = window.msgConvPreviewHtml;
    if(typeof op === 'function') window.msgConvPreviewHtml = function(latest){
      if(latest && (latest.__kind === 'chat_sent' || latest.__kind === 'chat_received') && parseJobMsg(latest.content)){
        return '<span class="cu-jmsg-prev">◎ ' + esc(MT[window.CU.lang()].prev) + ' · ' + esc(parseJobMsg(latest.content).t || '') + '</span>';
      }
      return op.apply(this, arguments);
    };
  }
})();
