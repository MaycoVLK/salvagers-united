/* =====================================================================
   COURIERS UNITED · Organisations
   Un joueur = une organisation. Trois rôles : chef (owner), officier (officer), membre (member).
   Écrans (page « org ») : accueil sans organisation · parcours de création (CUFunnel) · carte d'invitation (/o/nom-code)
     · QG (prochaine sortie, jobs réservés, activité, en ligne) · Membres · Discord. Et l'encart « Organisations » de Gestion.
   Données : sql/2026-12-23-organisations.sql. Les tables sont fermées, tout passe par des fonctions (RPC org_*, admin_org_*).
     Tant que le SQL n'est pas lancé, l'onglet n'apparaît pas et rien d'autre ne change.
   Un job réservé porte jobs.org_id ; la base ne le montre qu'aux membres. Le formulaire et la fiche d'un job (cu-jobs.js)
     utilisent CUOrg.mine(), CUOrg.lock(job) et CUOrg.tag().
   API : CUOrg.ready() · .mine() → { id, name, role… } ou null · .tag(nom) · .lock(job) → étiquette HTML · .emblem(org) · .load()
   Styles : cu-org.css (tout sous .cu-orgp / .cu-orga).
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{
      h1a:'Vole avec', h1b:'les tiens.', create:'Créer mon organisation', createS:'Prête en une minute.', inv:'J\'ai une invitation', invS:'Colle le lien que tu as reçu.', invPh:'couriers-united.space/o/…', invGo:'Ouvrir',
      open:'Elles recrutent', ask:'Demander à entrer', join:'Rejoindre', asked:'Demande envoyée à {n}.', askedS:'Un officier doit te répondre.', cancelAsk:'Annuler ma demande', mem:'{n} membre(s)', on:'en ligne', ver:'Vérifiée', verT:'Vérifiée par l\'équipe de Couriers United',
      s:{ name:'Nom', glyph:'Emblème', door:'Entrée' }, qName:'Quel est son <span>nom</span> ?', nameL:'Nom de l\'organisation', next:'Continuer', qGlyph:'Choisis son <span>emblème</span>', logo:'Importer mon logo', logoX:'Retirer le logo', qDoor:'Qui peut <span>entrer</span> ?', save:'Enregistré.',
      door:{ invite:['Sur invitation', 'Avec ton lien, et rien d\'autre.'], request:['Sur demande', 'Tu acceptes ou tu refuses.'], open:['Porte ouverte', 'Tout le monde peut entrer.'] },
      done:'est en ligne.', doneS:'Colle ce lien sur ton Discord : un clic, et ils sont dedans.', copy:'Copier', copied:'Lien d\'invitation copié.', enter:'Entrer', invite:'Inviter', more:'Options de l\'organisation',
      tabs:{ qg:'QG', mem:'Membres', dis:'Discord' },
      next1:'Prochaine sortie', none:'Rien de prévu', noneS:'Lance la première sortie : seuls tes membres la verront.', plan:'Organiser une sortie', post:'+ Poster un job', come:'Je viens', seat:'Choisir ma place', inIt:'Tu en es', manage:'Gérer', see:'Voir', full:'Complet', jobs:'Jobs réservés', feed:'Dans l\'organisation', online:'En ligne', noOnline:'Personne pour l\'instant.',
      fJob:'a posté {t}', fJoin:'a rejoint l\'organisation', now:'à l\'instant', m:'min', h:'h', j:'j', today:'Aujourd\'hui', tomorrow:'Demain', anyw:'Partout',
      role:{ owner:'Chef', officer:'Officier', member:'Membre' }, wants:'veut entrer', wantsS:'{n} mission(s) terminée(s) sur CU', yes:'Accepter', no:'Refuser', roleH:'Clique sur un rôle pour le changer.', you:'toi',
      mOfficer:'Nommer officier', mMember:'Repasser membre', mOwner:'Transmettre l\'organisation', mKick:'Exclure', kickQ:'Exclure {n} ? Ses places sur les jobs réservés sont libérées, et ses propres jobs réservés sont annulés.', ownerQ:'Faire de {n} le chef ? Tu deviens officier.',
      mEdit:'Modifier', mCode:'Nouveau lien d\'invitation', codeQ:'Créer un nouveau lien ? L\'ancien ne marchera plus.', codeOk:'Nouveau lien copié. L\'ancien ne marche plus.', mLeave:'Quitter', leaveQ:'Quitter {n} ? Tes places sur ses jobs sont libérées, et tes jobs réservés sont annulés.', mDel:'Supprimer', delQ:'Supprimer {n} ? Tous les membres en sortent et ses jobs en cours sont annulés. C\'est définitif.',
      left:'Tu as quitté l\'organisation.', gone:'Organisation supprimée.', kicked:'{n} ne fait plus partie de l\'organisation.', welcome:'Bienvenue chez {n}.', okIn:'{n} est des vôtres.', okNo:'Demande refusée.', okRole:'Rôle changé.',
      cardK:'Invitation', cardIn:'Rejoindre avec Discord', cardJoin:'Rejoindre', cardAsk:'Demander à entrer', cardHave:'Tu es déjà dans {n}. Quitte-la d\'abord pour rejoindre celle-ci.', cardMine:'C\'est déjà ton organisation.', cardBad:'Ce lien ne marche plus.', cardBadS:'Demande un nouveau lien à celui qui t\'a invité.', back:'Retour',
      dT:'Le bot, <span>chez vous.</span>', dS:'Vos jobs et vos events arrivent dans votre propre serveur Discord. Rien ne part sur celui de CU.', d1:'Inviter le bot', d1S:'Il faut pouvoir gérer le serveur.', d2:'Colle le lien du salon', d2S:'Dans Discord : clic droit sur le salon, puis « Copier le lien ».', d2Ph:'https://discord.com/channels/…', dGo:'Relier', dWait:'Vérification…', dOk:'Salon relié. Un message d\'essai vient d\'y arriver.',
      dT2:'Ce qu\'il <span>annonce</span>', dJobs:'Jobs de l\'organisation', dEvents:'Events et sorties', dMove:'Changer de salon', dOff:'Délier', dOffQ:'Ne plus rien annoncer sur ce serveur ?', dPrev:'Aperçu', dNone:'Rien pour l\'instant.', dErr:'Le bot n\'a plus accès au salon. Réinvite-le, ou choisis-en un autre.', dEx1:'Op minage', dEx2:'Sortie en équipage', dSeats:'places',
      why:{ bad_link:'Ce lien n\'est pas celui d\'un salon texte.', no_access:'Le bot ne voit pas ce salon. Invite-le d\'abord, et laisse-le voir le salon.', not_manager:'Tu dois être administrateur de ce serveur, ou pouvoir le gérer.', cannot_send:'Le bot voit le salon, mais n\'a pas le droit d\'y écrire.', bot_down:'Discord ne répond pas. Réessaie dans une minute.', bot_private:'Le bot n\'est pas encore ouvert aux autres serveurs. L\'équipe de CU s\'en occupe.' },
      err:{ org_name_taken:'Ce nom est déjà pris.', org_bad_name:'Entre 3 et 28 caractères.', already_in_org:'Déjà dans une organisation.', org_not_found:'Ce lien ne marche plus.', org_full:'Cette organisation est complète.', org_owner_leave:'Le chef doit d\'abord transmettre l\'organisation à quelqu\'un.', org_not_allowed:'Tu n\'as pas les droits pour ça.', org_limit:'Trop d\'organisations créées aujourd\'hui. Réessaie demain.', org_no_request:'Cette demande n\'existe plus.', org_needs_owner:'Nomme d\'abord un autre chef.', org_not_member:'Ce joueur n\'est plus membre.', not_signed_in:'Connecte-toi d\'abord.' }, errG:'Impossible pour le moment, réessaie.',
      aT:'Organisations', aNone:'Aucune organisation pour l\'instant.', aAdd:'Ajouter un joueur', aPh:'Pseudo RSI ou Discord…', aBtn:'Ajouter', aPick:'Choisis un joueur dans la liste.', aAdded:'{n} ajouté à {o}.', aMoveQ:'{n} est déjà dans une autre organisation. Le déplacer vers {o} ?', aRm:'Retirer', aRmQ:'Retirer {n} de {o} ?', aVer:'Vérifiée', aVerS:'Le badge confirme que c\'est la vraie organisation.', aDel:'Supprimer l\'organisation', aBoss:'Chef : {n}', aNoBoss:'Sans chef', aDis:'Discord relié', aPh2:'Chercher une organisation…'
    },
    en:{
      h1a:'Fly with', h1b:'your own.', create:'Create my organization', createS:'Ready in a minute.', inv:'I have an invite', invS:'Paste the link you were sent.', invPh:'couriers-united.space/o/…', invGo:'Open',
      open:'Recruiting now', ask:'Ask to join', join:'Join', asked:'Request sent to {n}.', askedS:'An officer has to answer you.', cancelAsk:'Cancel my request', mem:'{n} member(s)', on:'online', ver:'Verified', verT:'Verified by the Couriers United team',
      s:{ name:'Name', glyph:'Emblem', door:'Entry' }, qName:'What\'s its <span>name</span>?', nameL:'Organization name', next:'Continue', qGlyph:'Pick its <span>emblem</span>', logo:'Upload my logo', logoX:'Remove the logo', qDoor:'Who can <span>get in</span>?', save:'Saved.',
      door:{ invite:['By invite', 'With your link, nothing else.'], request:['On request', 'You accept or decline.'], open:['Open door', 'Anyone can get in.'] },
      done:'is online.', doneS:'Drop this link in your Discord: one click and they\'re in.', copy:'Copy', copied:'Invite link copied.', enter:'Enter', invite:'Invite', more:'Organization options',
      tabs:{ qg:'HQ', mem:'Members', dis:'Discord' },
      next1:'Next outing', none:'Nothing planned', noneS:'Set up the first outing: only your members will see it.', plan:'Plan an outing', post:'+ Post a job', come:'I\'m in', seat:'Pick my seat', inIt:'You\'re in', manage:'Manage', see:'View', full:'Full', jobs:'Reserved jobs', feed:'In the organization', online:'Online', noOnline:'Nobody right now.',
      fJob:'posted {t}', fJoin:'joined the organization', now:'just now', m:'min', h:'h', j:'d', today:'Today', tomorrow:'Tomorrow', anyw:'Anywhere',
      role:{ owner:'Leader', officer:'Officer', member:'Member' }, wants:'wants to join', wantsS:'{n} mission(s) completed on CU', yes:'Accept', no:'Decline', roleH:'Click a role to change it.', you:'you',
      mOfficer:'Make officer', mMember:'Back to member', mOwner:'Hand over the organization', mKick:'Remove', kickQ:'Remove {n}? Their seats on reserved jobs are freed, and their own reserved jobs are cancelled.', ownerQ:'Make {n} the leader? You become an officer.',
      mEdit:'Edit', mCode:'New invite link', codeQ:'Create a new link? The old one will stop working.', codeOk:'New link copied. The old one no longer works.', mLeave:'Leave', leaveQ:'Leave {n}? Your seats on its jobs are freed, and your reserved jobs are cancelled.', mDel:'Delete', delQ:'Delete {n}? Every member is removed and its running jobs are cancelled. This can\'t be undone.',
      left:'You left the organization.', gone:'Organization deleted.', kicked:'{n} is no longer in the organization.', welcome:'Welcome to {n}.', okIn:'{n} is one of yours.', okNo:'Request declined.', okRole:'Role changed.',
      cardK:'Invite', cardIn:'Join with Discord', cardJoin:'Join', cardAsk:'Ask to join', cardHave:'You\'re already in {n}. Leave it first to join this one.', cardMine:'This is already your organization.', cardBad:'This link no longer works.', cardBadS:'Ask whoever invited you for a new one.', back:'Back',
      dT:'The bot, <span>at your place.</span>', dS:'Your jobs and events land in your own Discord server. Nothing goes to the CU one.', d1:'Invite the bot', d1S:'You need to be able to manage the server.', d2:'Paste the channel link', d2S:'In Discord: right-click the channel, then "Copy Link".', d2Ph:'https://discord.com/channels/…', dGo:'Link', dWait:'Checking…', dOk:'Channel linked. A test message just landed there.',
      dT2:'What it <span>announces</span>', dJobs:'Organization jobs', dEvents:'Events and outings', dMove:'Change channel', dOff:'Unlink', dOffQ:'Stop announcing anything on this server?', dPrev:'Preview', dNone:'Nothing yet.', dErr:'The bot can no longer reach the channel. Invite it again, or pick another one.', dEx1:'Mining op', dEx2:'Crew outing', dSeats:'seats',
      why:{ bad_link:'That isn\'t a text channel link.', no_access:'The bot can\'t see this channel. Invite it first, and let it view the channel.', not_manager:'You need to be an administrator of this server, or able to manage it.', cannot_send:'The bot sees the channel but isn\'t allowed to write there.', bot_down:'Discord isn\'t answering. Try again in a minute.', bot_private:'The bot isn\'t open to other servers yet. The CU team is on it.' },
      err:{ org_name_taken:'That name is taken.', org_bad_name:'Between 3 and 28 characters.', already_in_org:'Already in an organization.', org_not_found:'This link no longer works.', org_full:'This organization is full.', org_owner_leave:'The leader has to hand the organization over first.', org_not_allowed:'You\'re not allowed to do that.', org_limit:'Too many organizations created today. Try again tomorrow.', org_no_request:'This request no longer exists.', org_needs_owner:'Name another leader first.', org_not_member:'This player is no longer a member.', not_signed_in:'Sign in first.' }, errG:'Not possible right now, try again.',
      aT:'Organizations', aNone:'No organization yet.', aAdd:'Add a player', aPh:'RSI or Discord handle…', aBtn:'Add', aPick:'Pick a player from the list.', aAdded:'{n} added to {o}.', aMoveQ:'{n} is already in another organization. Move them to {o}?', aRm:'Remove', aRmQ:'Remove {n} from {o}?', aVer:'Verified', aVerS:'The badge confirms this is the real organization.', aDel:'Delete the organization', aBoss:'Leader: {n}', aNoBoss:'No leader', aDis:'Discord linked', aPh2:'Search an organization…'
    }
  };
  var G = {
    wing:'M2 8l10 5 10-5-4 9-6-2-6 2zM12 13v8', star:'M12 2l2.6 7.4L22 12l-7.4 2.600L12 22l-2.600-7.400L2 12l7.400-2.600z', peak:'M2 20L9 7l4 7 3-4 6 10zM7 11l2 2 2-2',
    shield:'M12 3l8 4v6c0 4-3.5 6.8-8 8-4.5-1.2-8-4-8-8V7zM8 12l4 3 4-3', comet:'M15 9a4.5 4.5 0 1 1-.1 0zM11 10L3 3M13 7.5L7 2M9.5 13L2 8', hook:'M12 7v14M12 7a2.5 2.5 0 1 1 .1 0M5 13c0 5 3 8 7 8s7-3 7-8M9 11h6',
    hexa:'M12 2l9 5v10l-9 5-9-5V7zM12 8l4 2v4l-4 2-4-2v-4z', bolt:'M13 2L5 14h6l-1 8 9-13h-6z'
  };
  var IC = {
    lock:'M5 11h14v9H5zM8 11V7a4 4 0 0 1 8 0v4', ask:'M4 5h16v11h-9l-5 4v-4H4zM8 10h8', door:'M4 21V3h11v18M15 6h5v15M2 21h20M11 12v1', plus:'M12 3l8 4v6c0 4-3.5 6.8-8 8-4.5-1.2-8-4-8-8V7zM12 8.5v7M8.5 12h7',
    enter:'M13 4h7v16h-7M3 12h12M11 8l4 4-4 4', check:'M4 12.5l5 5L20 6.5', job:'M4 8h16v12H4zM9 8V4h6v4', dots:'M5 12h.01M12 12h.01M19 12h.01', user:'M12 11a3.5 3.5 0 1 0-.1 0M5 20c.8-4 3.600-6 7-6s6.200 2 7 6'
  };
  function L(){ try{ return w.CU && w.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function fill(s, o){ return String(s).replace(/\{(\w+)\}/g, function(m, k){ return o[k] == null ? '' : o[k]; }); }
  function pl(s, n){ return String(s).replace('{n}', n).replace(/\(s\)/g, n > 1 ? 's' : ''); }
  function svg(p, c){ return '<svg viewBox="0 0 24 24" class="og-g' + (c ? ' ' + c : '') + '" aria-hidden="true"><path d="' + p + '"/></svg>'; }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function guest(){ return !me(); }
  function toast(m, bad){ try{ toastShow(m, bad); }catch(e){} }
  function ask(q, o){ return w.cuConfirm ? w.cuConfirm(q, o) : Promise.resolve(w.confirm(q)); }
  function online(){ try{ return onlineUserIds; }catch(e){ return new Set(); } }
  function errMsg(e){ var m = (e && (e.message || e.details)) || '', t = T().err, k = Object.keys(t).filter(function(x){ return m.indexOf(x) !== -1; })[0]; return k ? t[k] : T().errG; }
  function norm(s){ return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function tagOf(n){ var p = norm(n).split(/\s+/).filter(Boolean); return (p.length > 1 ? p.map(function(x){ return x.slice(0, 2); }).join('') : norm(n)).replace(/[^A-Za-z0-9]/g, '').slice(0, 5).toUpperCase() || 'ORG'; }
  function link(o){ return 'https://www.couriers-united.space/o/' + (norm(o.name).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'org') + '-' + o.code; }
  function emblem(o, c){ return '<span class="og-emb' + (c ? ' ' + c : '') + '">' + (o.logo ? '<img src="' + esc(o.logo) + '" alt="" loading="lazy" decoding="async">' : svg(G[o.glyph] || G.wing)) + '</span>'; }
  function av(p){ return '<span class="og-av" aria-hidden="true">' + (p.avatar ? '<img src="' + esc(p.avatar) + '" alt="" loading="lazy">' : esc(String(p.name || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?')) + '</span>'; }
  function badge(o){ return o.verified ? '<span class="og-tag" title="' + esc(T().verT) + '">' + svg(IC.check) + esc(T().ver) + '</span>' : ''; }

  /* ------------------------------------------------------------------ données */
  // miss : le SQL n'est pas encore lancé · D : réponse de org_me()
  var S = { ok:false, miss:false, D:null, scr:'home', tab:'qg', list:null, card:null, code:null, draft:null, edit:false, bot:null, move:false, uid:null, at:0 };
  function rpc(n, a){ return Promise.resolve(sb.rpc(n, a || {})).then(function(r){ return r || {}; }, function(e){ return { error:e }; }); }
  function org(){ return S.D && S.D.org || null; }
  function staff(){ var o = org(); return !!o && o.role !== 'member'; }
  function nm(id){ var m = S.D && (S.D.members || []).filter(function(x){ return x.id === id; })[0]; return m ? m.name : ''; }
  var loading = null;
  function load(){
    if(guest()){ S.D = null; S.ok = false; S.uid = null; return Promise.resolve(); }
    if(loading) return loading;
    return loading = rpc('org_me').then(function(r){
      loading = null;
      if(r.error){ if(/PGRST202|42883/.test(r.error.code || '') || /Could not find the function/i.test(r.error.message || '')) S.miss = true; return; }
      if(!r.data || Array.isArray(r.data)){ S.miss = true; return; }
      var had = org() && org().id;
      S.miss = false; S.ok = true; S.D = r.data; S.uid = me(); S.at = Date.now();
      if(had !== (org() && org().id)){ try{ d.dispatchEvent(new Event('cu:org')); }catch(e){} }
      dot(); paint();
    });
  }
  function dot(){ try{ w.CU.setDot('org', staff() && (S.D.requests || []).length > 0); w.CU.sync(); d.dispatchEvent(new Event('cu:nav')); }catch(e){} }
  function jobs(){ var js = w.CUJobs && w.CUJobs.state(), o = org(); return o && js ? (js.jobs || []).filter(function(j){ return j.org_id === o.id; }) : []; }
  function aboard(j){ var js = w.CUJobs && w.CUJobs.state(), t = js && js.myTakes && js.myTakes[j.id]; return !!t && t.status !== 'abandoned' && t.status !== 'rejected'; }
  function ago(iso){ var t = T(), m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000); return m < 1 ? t.now : m < 60 ? m + ' ' + t.m : m < 1440 ? Math.floor(m / 60) + ' ' + t.h : Math.floor(m / 1440) + ' ' + t.j; }
  function when(iso){
    var x = new Date(iso), n = new Date(), loc = L() === 'en' ? 'en-GB' : 'fr-FR', h = x.toLocaleTimeString(loc, { hour:'2-digit', minute:'2-digit' });
    var dd = Math.round((new Date(x.getFullYear(), x.getMonth(), x.getDate()) - new Date(n.getFullYear(), n.getMonth(), n.getDate())) / 864e5);
    return (dd === 0 ? T().today : dd === 1 ? T().tomorrow : x.toLocaleDateString(loc, { weekday:'short', day:'numeric', month:'short' })) + ' ' + h;
  }
  function where(j){ return (j.system && j.system !== 'Any' ? j.system : T().anyw) + (j.location ? ' · ' + j.location : ''); }

  /* ------------------------------------------------------------------ écrans */
  var el = null, last = '', fn = null;
  function homeHtml(){
    var t = T(), p = S.D && S.D.pending, ls = S.list || [];
    return '<section class="og-scr og-home"><h1 class="og-big">' + esc(t.h1a) + '<br><em>' + esc(t.h1b) + '</em></h1>' +
      (p ? '<div class="plate og-ask"><div><b class="cd">' + esc(fill(t.asked, { n:p.name })) + '</b><p>' + esc(t.askedS) + '</p></div><button type="button" class="btn s" data-og="unask">' + esc(t.cancelAsk) + '</button></div>' : '') +
      '<div class="og-duo"><button type="button" class="og-cho" data-og="create">' + svg(IC.plus) + '<b class="cd">' + esc(t.create) + '</b><span>' + esc(t.createS) + '</span></button>' +
      '<div class="og-cho og-paste">' + svg(IC.enter) + '<b class="cd">' + esc(t.inv) + '</b><form data-ogf="code"><label class="og-fld"><input name="c" aria-label="' + esc(t.invS) + '" placeholder="' + esc(t.invPh) + '" autocomplete="off" spellcheck="false"></label><button type="submit" class="btn s">' + esc(t.invGo) + '</button></form></div></div>' +
      (ls.length ? '<div class="plate og-list"><div class="og-hd"><b class="cd">' + esc(t.open) + '</b><span class="mono">' + ls.length + '</span></div>' + ls.map(function(o){
        return '<div class="og-row">' + emblem(o, 'is-s') + '<span class="og-n"><b>' + esc(o.name) + '</b><small>' + esc(pl(t.mem, o.count)) + '</small></span>' + badge(o) +
          (p && p.id === o.id ? '' : '<button type="button" class="btn s sm" data-og="join" data-id="' + esc(o.id) + '">' + esc(o.door === 'open' ? t.join : t.ask) + '</button>') + '</div>';
      }).join('') + '</div>' : '') + '</section>';
  }
  function cardHtml(){
    var t = T(), c = S.card, o = org();
    if(!c) return '<section class="og-scr og-card"><h1 class="og-big">' + esc(t.cardBad) + '</h1><p class="og-lead">' + esc(t.cardBadS) + '</p><button type="button" class="btn s" data-og="uncard">' + esc(t.back) + '</button></section>';
    var act = guest() ? '<button type="button" class="btn p" data-og="login">' + esc(t.cardIn) + '</button>'
      : o && o.id === c.id ? '<p class="og-lead">' + esc(t.cardMine) + '</p><button type="button" class="btn p" data-og="uncard">' + esc(t.enter) + '</button>'
      : o ? '<p class="og-lead">' + esc(fill(t.cardHave, { n:o.name })) + '</p><button type="button" class="btn s" data-og="uncard">' + esc(t.back) + '</button>'
      : '<button type="button" class="btn p" data-og="accept">' + esc(c.door === 'request' ? t.cardAsk : t.cardJoin) + '</button>';
    return '<section class="og-scr og-card">' + emblem(c, 'is-xl') + '<span class="k">' + esc(t.cardK) + '</span><h1 class="og-big"><em>' + esc(c.name) + '</em></h1><div class="og-meta"><span>' + esc(pl(t.mem, c.count)) + '</span>' + badge(c) + '</div>' + act + '</section>';
  }
  function doneHtml(){
    var t = T(), o = org(); if(!o) return '';
    return '<section class="og-scr og-card is-done"><span class="og-stamp"><i></i>' + emblem(o, 'is-xl') + '</span><h1 class="og-big"><em>' + esc(o.name) + '</em><br>' + esc(t.done) + '</h1><p class="og-lead">' + esc(t.doneS) + '</p>' +
      '<div class="plate og-link"><span class="mono">' + esc(link(o).replace('https://www.', '')) + '</span><button type="button" class="btn p sm" data-og="copy">' + esc(t.copy) + '</button></div><button type="button" class="btn s" data-og="enter">' + esc(t.enter) + '</button></section>';
  }
  function headHtml(){
    var t = T(), o = org(), ids = online(), n = S.D.members.filter(function(m){ return ids.has(m.id) || m.id === me(); }).length;
    return '<header class="og-h">' + emblem(o) + '<div class="og-ht"><h1 class="cd">' + esc(o.name) + '</h1><div class="og-meta"><span>' + esc(pl(t.mem, S.D.members.length)) + '</span><span><i class="og-on"></i>' + n + ' ' + esc(t.on) + '</span>' + badge(o) + '</div></div>' +
      '<div class="og-ha">' + (staff() ? '<button type="button" class="btn s" data-og="copy">' + esc(t.invite) + '</button>' : '') + '<button type="button" class="btn s og-more" data-og="menu" aria-haspopup="menu" aria-label="' + esc(t.more) + '">' + svg(IC.dots) + '</button></div></header>' +
      '<div class="seg og-tabs" role="group"><span class="pill"></span>' + ['qg', 'mem'].concat(staff() ? ['dis'] : []).map(function(k){ var c = k === 'mem' && staff() ? S.D.requests.length : 0;
        return '<button type="button" aria-pressed="' + (S.tab === k) + '" data-ogt="' + k + '">' + esc(t.tabs[k]) + (c ? '<em>' + c + '</em>' : '') + '</button>'; }).join('') + '</div>';
  }
  function cta(j, big){
    var t = T(), c = 'btn ' + (big ? 'p' : 's sm');
    if(j.poster_id === me() || j.cohost_id === me()) return '<button type="button" class="' + (big ? 'btn s' : 'btn s sm') + '" data-job="' + esc(j.id) + '">' + esc(t.manage) + '</button>';
    if(aboard(j)) return '<button type="button" class="' + (big ? 'btn s' : 'btn s sm') + ' is-in" data-job="' + esc(j.id) + '">' + svg(IC.check) + esc(t.inIt) + '</button>';
    if(j.status === 'full') return '<button type="button" class="' + (big ? 'btn s' : 'btn s sm') + '" data-job="' + esc(j.id) + '">' + esc(t.full) + '</button>';
    if(big && !(j.ships && j.ships.length)) return '<button type="button" class="' + c + '" data-og="come" data-id="' + esc(j.id) + '">' + esc(t.come) + '</button>';
    return '<button type="button" class="' + c + '" data-job="' + esc(j.id) + '">' + esc(big ? t.seat : t.see) + '</button>';
  }
  function seats(j){ var n = j.slots || 1, k = j.taken || 0; if(n > 12) return '<span class="mono">' + k + '/' + n + '</span>'; var h = ''; for(var i = 0; i < n; i++) h += '<i' + (i < k ? ' class="f"' : '') + '></i>'; return '<span class="og-seats" aria-hidden="true">' + h + '</span><span class="mono">' + k + '/' + n + '</span>'; }
  function qgHtml(){
    var t = T(), all = jobs(), open = all.filter(function(j){ return j.status === 'open' || j.status === 'full'; }), now = Date.now() - 36e5;
    open.sort(function(a, b){ return new Date(a.starts_at || 8.64e15) - new Date(b.starts_at || 8.64e15) || new Date(b.created_at) - new Date(a.created_at); });
    var nx = open.filter(function(j){ return j.starts_at && new Date(j.starts_at).getTime() > now; })[0], rest = open.filter(function(j){ return j !== nx; });
    var ids = online(), on = S.D.members.filter(function(m){ return ids.has(m.id) || m.id === me(); });
    var feed = all.map(function(j){ return { at:j.created_at, ic:IC.job, w:nm(j.poster_id), t:fill(t.fJob, { t:j.title }), job:j.id }; }).filter(function(x){ return x.w; })
      .concat(S.D.members.filter(function(m){ return m.role !== 'owner'; }).map(function(m){ return { at:m.at, ic:IC.user, w:m.name, t:t.fJoin }; })).sort(function(a, b){ return new Date(b.at) - new Date(a.at); }).slice(0, 5);
    return '<div class="og-qg"><div class="og-col">' +
      '<section class="plate hot og-next"><span class="k">' + esc(t.next1) + '</span>' + (nx ?
        '<h2 class="cd">' + esc(nx.title) + '</h2><div class="og-nl"><span class="mono og-when">' + esc(when(nx.starts_at)) + '</span><span class="og-where">' + esc(where(nx)) + '</span><span class="og-sw">' + seats(nx) + '</span></div><div>' + cta(nx, true) + '</div>'
        : '<h2 class="cd">' + esc(t.none) + '</h2><p class="og-lead">' + esc(t.noneS) + '</p><div><button type="button" class="btn p" data-og="plan">' + esc(t.plan) + '</button></div>') + '</section>' +
      '<section class="plate"><div class="og-hd"><b class="cd">' + esc(t.jobs) + '</b><button type="button" class="btn s sm" data-og="post">' + esc(t.post) + '</button></div>' +
        rest.slice(0, 12).map(function(j){ return '<div class="og-row"><span class="og-n"><b>' + esc(j.title) + '</b><small>' + esc((j.starts_at ? when(j.starts_at) + ' · ' : '') + where(j)) + '</small></span><span class="og-sw">' + seats(j) + '</span>' + cta(j) + '</div>'; }).join('') + '</section>' +
      (feed.length ? '<section class="plate"><div class="og-hd"><b class="cd">' + esc(t.feed) + '</b></div>' + feed.map(function(f){
        var in1 = svg(f.ic) + '<span class="og-n"><span><b>' + esc(f.w) + '</b> ' + esc(f.t) + '</span></span><small class="mono">' + esc(ago(f.at)) + '</small>';
        return f.job ? '<button type="button" class="og-row" data-job="' + esc(f.job) + '">' + in1 + '</button>' : '<div class="og-row">' + in1 + '</div>'; }).join('') + '</section>' : '') +
      '</div><section class="plate og-side"><div class="og-hd"><b class="cd">' + esc(t.online) + '</b><span class="mono">' + on.length + '</span></div>' +
        on.slice(0, 20).map(function(m){ return '<div class="og-row">' + av(m) + '<span class="og-n"><b>' + esc(m.name) + '</b></span><i class="og-on"></i></div>'; }).join('') + '</section></div>';
  }
  function canEdit(m){ var o = org(); return m.id !== me() && (o.role === 'owner' || (o.role === 'officer' && m.role === 'member')); }
  function memHtml(){
    var t = T(), any = S.D.members.some(canEdit), ids = online();
    return '<div class="og-col">' + (S.D.requests || []).map(function(r){
      return '<section class="plate og-req">' + av(r) + '<div class="og-n"><b class="cd">' + esc(r.name) + ' ' + esc(t.wants) + '</b><small>' + esc(pl(t.wantsS, r.missions || 0)) + '</small></div><button type="button" class="btn p" data-og="yes" data-id="' + esc(r.id) + '">' + esc(t.yes) + '</button><button type="button" class="btn s" data-og="no" data-id="' + esc(r.id) + '">' + esc(t.no) + '</button></section>'; }).join('') +
      '<section class="plate"><div class="og-hd"><b class="cd">' + esc(t.tabs.mem) + '</b><span class="mono">' + S.D.members.length + '</span></div>' + S.D.members.map(function(m){
        return '<div class="og-row">' + av(m) + '<button type="button" class="og-n og-prof" data-og="prof" data-id="' + esc(m.id) + '"><b>' + esc(m.name) + '</b>' + (m.id === me() ? '<small>' + esc(t.you) + '</small>' : '') + '</button>' + (ids.has(m.id) || m.id === me() ? '<i class="og-on"></i>' : '') +
          (canEdit(m) ? '<button type="button" class="og-tag is-b" data-og="role" data-id="' + esc(m.id) + '" aria-haspopup="menu">' + esc(t.role[m.role]) + ' ▾</button>' : '<span class="og-tag' + (m.role === 'owner' ? ' a' : '') + '">' + esc(t.role[m.role]) + '</span>') + '</div>'; }).join('') + '</section>' +
      (any ? '<p class="og-hint">' + esc(t.roleH) + '</p>' : '') + '</div>';
  }
  function disHtml(){
    var t = T(), x = S.D.discord, o = org(), left, ch = x ? x.channel : '…';
    if(x && !S.move) left = '<h2 class="ds-fn-q">' + t.dT2 + '</h2>' + (x.error ? '<p class="og-warn">' + esc(t.dErr) + '</p>' : '') +
      '<p class="og-lead">' + esc(x.guild || '') + ' · <span class="mono"># ' + esc(ch) + '</span></p>' +
      [['jobs', t.dJobs], ['events', t.dEvents]].map(function(r){ return '<button type="button" class="tog og-tog" role="switch" aria-checked="' + !!x[r[0]] + '" data-og="tog" data-id="' + r[0] + '"><span>' + esc(r[1]) + '</span><span class="sw"><i></i></span></button>'; }).join('') +
      '<div class="og-acts"><button type="button" class="btn s" data-og="move">' + esc(t.dMove) + '</button><button type="button" class="btn s" data-og="unlink">' + esc(t.dOff) + '</button></div>';
    else {
      var bot = S.bot, off = bot && !bot.ok;
      left = '<h2 class="ds-fn-q">' + t.dT + '</h2><p class="og-lead">' + esc(t.dS) + '</p>' +
        '<ol class="og-steps"><li><b class="cd">' + esc(t.d1) + '</b><small>' + esc(off ? t.why[bot.why] || t.errG : t.d1S) + '</small>' + (off ? '' : '<a class="btn p' + (bot ? '' : ' is-off') + '"' + (bot ? ' href="' + esc(bot.url) + '"' : ' aria-disabled="true"') + ' target="_blank" rel="noopener noreferrer">' + esc(t.d1) + '</a>') + '</li>' +
        '<li><b class="cd">' + esc(t.d2) + '</b><small>' + esc(t.d2S) + '</small><form data-ogf="chan"><label class="og-fld"><input name="c" aria-label="' + esc(t.d2) + '" placeholder="' + esc(t.d2Ph) + '" autocomplete="off" spellcheck="false"></label><button type="submit" class="btn s">' + esc(t.dGo) + '</button></form></li></ol>' +
        (S.move ? '<div class="og-acts"><button type="button" class="btn s" data-og="unmove">' + esc(t.back) + '</button></div>' : '');
    }
    var ex = [!x || x.events ? ['Event · ' + tagOf(o.name), t.dEx2, '21:00 · 4/6 ' + t.dSeats] : null, !x || x.jobs ? ['Job · ' + tagOf(o.name), t.dEx1, '1/4 ' + t.dSeats] : null].filter(Boolean);
    return '<div class="og-qg"><section class="plate og-dis">' + left + '</section><section class="plate og-side"><div class="og-hd"><span class="mono"># ' + esc(ch) + '</span><span class="k">' + esc(t.dPrev) + '</span></div><div class="og-prev">' +
      (ex.length ? ex.map(function(m){ return '<div class="og-msg"><span class="og-av a">CU</span><div><b>Couriers United</b><div class="og-emd"><span class="k">' + esc(m[0]) + '</span><b class="cd">' + esc(m[1]) + '</b><small>' + esc(m[2]) + '</small></div></div></div>'; }).join('') : '<p class="og-lead">' + esc(t.dNone) + '</p>') + '</div></section></div>';
  }

  /* création et modification : le même parcours (CUFunnel) */
  function funnel(){
    var t = T(), host = d.createElement('div'); el.innerHTML = ''; el.appendChild(host); last = 'fn';
    var D = S.draft;
    fn = w.CUFunnel.create(host, { lang:L, cls:'og-fn', steps:['name', 'glyph', 'door'].map(function(k){ return { key:k, label:{ fr:TX.fr.s[k], en:TX.en.s[k] } }; }),
      render:function(k, body, f){
        if(k === 'name'){
          body.innerHTML = w.CUFunnel.head(1, t.qName) + '<form data-ogf="name"><label class="og-fld is-big"><input name="n" aria-label="' + esc(t.nameL) + '" maxlength="28" autocomplete="off" value="' + esc(D.name) + '"><span class="og-tag a">' + esc(tagOf(D.name)) + '</span></label><p class="og-err" role="alert" hidden></p><button type="submit" class="btn p">' + esc(t.next) + '</button></form>';
          var i = body.querySelector('input'), tg = body.querySelector('.og-tag');
          i.addEventListener('input', function(){ D.name = i.value; tg.textContent = tagOf(i.value); body.querySelector('.og-err').hidden = true; });
          setTimeout(function(){ try{ i.focus({ preventScroll:true }); }catch(e){} }, 60);
        } else if(k === 'glyph'){
          body.innerHTML = w.CUFunnel.head(2, t.qGlyph) + '<div class="og-pick"><div class="og-pv">' + emblem(D, 'is-xl') + '</div><div><div class="og-gls">' + Object.keys(G).map(function(g){ return '<button type="button" class="og-gl" aria-pressed="' + (!D.logo && D.glyph === g) + '" aria-label="' + g + '" data-og="glyph" data-id="' + g + '">' + svg(G[g]) + '</button>'; }).join('') + '</div>' +
            '<div class="og-acts"><button type="button" class="btn p" data-og="fnext">' + esc(t.next) + '</button><label class="btn s og-file">' + esc(t.logo) + '<input type="file" accept="image/*" hidden></label>' + (D.logo ? '<button type="button" class="btn s" data-og="nologo">' + esc(t.logoX) + '</button>' : '') + '</div></div></div>';
          body.querySelector('input[type=file]').addEventListener('change', function(e){ logo(e.target.files && e.target.files[0], f); });
        } else {
          body.innerHTML = w.CUFunnel.head(3, t.qDoor) + '<div class="og-tri">' + [['invite', IC.lock], ['request', IC.ask], ['open', IC.door]].map(function(x){ return '<button type="button" class="og-cho' + (S.edit && D.door === x[0] ? ' on' : '') + '" data-og="door" data-id="' + x[0] + '">' + svg(x[1]) + '<b class="cd">' + esc(t.door[x[0]][0]) + '</b><span>' + esc(t.door[x[0]][1]) + '</span></button>'; }).join('') + '</div>';
        }
      } });
    if(S.edit) fn.set('name', D.name);
  }
  async function logo(file, f){
    if(!file) return;
    try{
      if(w.CUImg) file = await w.CUImg.shrink(file, { max:512, q:.85, alpha:true });
      var ext = ((file.name || 'webp').split('.').pop() || 'webp').toLowerCase().replace(/[^a-z0-9]/g, '') || 'webp', path = me() + '/orgs/logo-' + Date.now() + '.' + ext;
      var up = await sb.storage.from('marketplace-photos').upload(path, file, { upsert:true, cacheControl:'31536000' });
      if(up.error) throw up.error;
      S.draft.logo = sb.storage.from('marketplace-photos').getPublicUrl(path).data.publicUrl; f.repaint();
    }catch(e){ console.warn('org logo', e); toast(T().errG, true); }
  }
  var saving = false;
  async function finish(door){
    if(saving) return; saving = true;
    var D = S.draft, r = S.edit ? await rpc('org_update', { p_name:D.name, p_glyph:D.glyph, p_door:door, p_logo:D.logo || '' }) : await rpc('org_create', { p_name:D.name, p_glyph:D.glyph, p_door:door, p_logo:D.logo || null });
    saving = false;
    if(r.error){ toast(errMsg(r.error), true); if(/org_(name_taken|bad_name)/.test(r.error.message || '') && fn) fn.go('name'); return; }
    fn = null;
    if(S.edit){ S.scr = 'home'; toast(T().save); } else S.scr = 'done';
    S.edit = false; S.draft = null; last = '';
    await load(); paint(); top();
  }
  function top(){ try{ w.scrollTo({ top:0, behavior:'auto' }); }catch(e){} }

  /* ------------------------------------------------------------------ rendu */
  function shown(){ return !!(el && !el.hidden && el.isConnected); }
  var RO = null;   // la pastille des onglets suit leur taille (page affichée après coup, langue, police)
  function paint(){
    if(!shown()) return;
    if(S.scr === 'make'){ if(last !== 'fn') funnel(); return; }
    var h = S.scr === 'card' ? cardHtml() : guest() || !S.ok ? '' : S.scr === 'done' && org() ? doneHtml()
      : org() ? '<section class="og-scr">' + headHtml() + (S.tab === 'mem' ? memHtml() : S.tab === 'dis' && staff() ? disHtml() : qgHtml()) + '</section>' : homeHtml();
    if(h === last) return;
    // une mise à jour en arrière-plan ne vide pas un champ en cours de saisie
    var a = d.activeElement; if(a && a.tagName === 'INPUT' && el.contains(a) && a.value && last) return;
    var still = !!last && S.pk === key(); S.pk = key(); last = h;
    el.innerHTML = h; if(still){ var s = el.firstElementChild; if(s) s.classList.add('is-still'); }
    if(w.CUSp && w.CUSp.pills) { w.CUSp.pills(el); var sg = el.querySelector('.og-tabs'); if(RO) RO.disconnect(); if(sg && w.ResizeObserver){ RO = RO || new w.ResizeObserver(function(){ w.CUSp.pills(el); }); RO.observe(sg); } }
    if(w.CU) d.dispatchEvent(new Event('cu:nav'));
  }
  function key(){ return S.scr + ':' + S.tab + ':' + (org() ? org().id : ''); }
  function show(){
    if(guest() && S.scr !== 'card'){ try{ needLogin('generic'); }catch(e){} return; }
    last = ''; fn = null;
    // on revient sur un parcours laissé en plan : il reprend là où il en était
    paint(); load().then(function(){ if(!org() && S.scr === 'home') loadList(); });
    if(w.CUJobs && w.CUJobs.state() && !w.CUJobs.state().ready) setTimeout(paint, 1500);
    read();
  }
  function loadList(){ rpc('org_list').then(function(r){ S.list = Array.isArray(r.data) ? r.data : []; paint(); }); }
  function read(){ var u = me(); if(!u) return; try{ sb.from('notifications').update({ read:true }).eq('user_id', u).in('category', ['org_request', 'org_in']).eq('read', false).then(function(){ try{ refreshNotifBadges(); }catch(e){} }, function(){}); }catch(e){} }
  var botAt = 0;
  function loadBot(){ if((S.bot && S.bot.ok) || !staff() || Date.now() - botAt < 5000) return; botAt = Date.now(); rpc('org_discord_invite').then(function(r){ S.bot = r.data && !r.error ? r.data : { ok:false, why:'bot_down' }; paint(); }); }

  /* ------------------------------------------------------------------ invitation */
  function codeOf(s){ var m = String(s || '').trim().toLowerCase().replace(/[?#].*$/, '').replace(/\/+$/, '').match(/([a-f0-9]{10})$/); return m ? m[1] : null; }
  function openCard(code){
    S.code = code; S.scr = 'card'; S.card = null;
    return rpc('org_peek', { p_code:code || 'x' }).then(function(r){ S.card = r.data && r.data.name ? r.data : null; w.CU.go('org'); });
  }
  function keep(c){ try{ if(c) localStorage.setItem('cu-org-inv', JSON.stringify({ c:c, at:Date.now() })); else localStorage.removeItem('cu-org-inv'); }catch(e){} }
  function kept(){ try{ var o = JSON.parse(localStorage.getItem('cu-org-inv') || 'null'); return o && Date.now() - o.at < 36e5 ? o.c : null; }catch(e){ return null; } }
  async function enter(args, name){
    var r = await rpc('org_join', args);
    if(r.error){ toast(errMsg(r.error), true); return; }
    keep(null); S.scr = 'home'; S.tab = 'qg'; S.card = null; last = '';
    await load();
    if(r.data === 'in'){ toast(fill(T().welcome, { n:org() ? org().name : name })); if(w.CUJobs && w.CUJobs.reload) w.CUJobs.reload(); }
    paint(); top();
  }
  function copy(url, msg){ var ok = function(){ toast(msg || T().copied); }; try{ navigator.clipboard.writeText(url).then(ok, function(){ w.prompt(T().copy, url); }); }catch(e){ w.prompt(T().copy, url); } }

  /* ------------------------------------------------------------------ gestes */
  function menu(b, items, pick){ w.CUKit.menu(b, items, { align:'right', onPick:pick }); }
  async function act(b){
    var t = T(), a = b.getAttribute('data-og'), id = b.getAttribute('data-id'), o = org(), r;
    if(a === 'create'){ S.draft = { name:'', glyph:'wing', logo:null, door:'invite' }; S.edit = false; S.scr = 'make'; last = ''; paint(); top(); return; }
    if(a === 'glyph'){ S.draft.glyph = id; S.draft.logo = null; fn.repaint(); return; }
    if(a === 'nologo'){ S.draft.logo = null; fn.repaint(); return; }
    if(a === 'fnext'){ fn.next(); return; }
    if(a === 'door'){ finish(id); return; }
    if(a === 'copy'){ copy(link(o)); return; }
    if(a === 'enter'){ S.scr = 'home'; S.tab = 'qg'; paint(); top(); return; }
    if(a === 'login'){ keep(S.code); try{ loginDiscord(); }catch(e){} return; }
    if(a === 'uncard'){ keep(null); S.scr = 'home'; S.card = null; last = ''; if(guest()) w.CU.go('home'); else show(); return; }
    if(a === 'accept'){ b.disabled = true; await enter({ p_code:S.code }, S.card.name); b.disabled = false; return; }
    if(a === 'join'){ b.disabled = true; await enter({ p_org:id }, ''); b.disabled = false; return; }
    if(a === 'unask'){ await rpc('org_cancel_request'); await load(); return; }
    if(a === 'come'){ if(await w.CUJobs.accept(id)) setTimeout(paint, 400); return; }
    if(a === 'plan'){ w.CUJobs.form('event', { org:true }); return; }
    if(a === 'post'){ w.CUJobs.form(undefined, { org:true }); return; }
    if(a === 'prof'){ try{ openPublicProfile(id); }catch(e){} return; }
    if(a === 'yes' || a === 'no'){
      b.disabled = true; var rq = S.D.requests.filter(function(x){ return x.id === id; })[0]; r = await rpc('org_answer', { p_user:id, p_ok:a === 'yes' });
      if(r.error) toast(errMsg(r.error), true); else toast(a === 'yes' ? fill(t.okIn, { n:rq.name }) : t.okNo); await load(); return;
    }
    if(a === 'role'){
      var m = S.D.members.filter(function(x){ return x.id === id; })[0]; if(!m) return;
      menu(b, (o.role === 'owner' ? [m.role === 'member' ? { k:'officer', label:t.mOfficer } : { k:'member', label:t.mMember }, { k:'owner', label:t.mOwner }] : []).concat([{ k:'kick', label:t.mKick, danger:true }]), async function(k){
        k = k && k.k || k;
        if(k === 'kick'){ if(!await ask(fill(t.kickQ, { n:m.name }), { danger:true })) return; r = await rpc('org_kick', { p_user:id }); if(!r.error) toast(fill(t.kicked, { n:m.name })); }
        else { if(k === 'owner' && !await ask(fill(t.ownerQ, { n:m.name }), { danger:true })) return; r = await rpc('org_set_role', { p_user:id, p_role:k }); if(!r.error) toast(t.okRole); }
        if(r.error) toast(errMsg(r.error), true); await load();
      }); return;
    }
    if(a === 'menu'){
      var it = []; if(o.role === 'owner') it.push({ k:'edit', label:t.mEdit }); if(staff()) it.push({ k:'code', label:t.mCode });
      if(o.role !== 'owner' || S.D.members.length === 1) it.push({ k:'leave', label:t.mLeave, danger:true }); if(o.role === 'owner' && S.D.members.length > 1) it.push({ k:'del', label:t.mDel, danger:true });
      menu(b, it, async function(k){
        k = k && k.k || k;
        if(k === 'edit'){ S.draft = { name:o.name, glyph:o.glyph, logo:o.logo, door:o.door }; S.edit = true; S.scr = 'make'; last = ''; paint(); top(); return; }
        if(k === 'code'){ if(!await ask(t.codeQ)) return; r = await rpc('org_new_code'); if(r.error){ toast(errMsg(r.error), true); return; } await load(); copy(link(org()), t.codeOk); return; }
        if(!await ask(fill(k === 'del' || o.role === 'owner' ? t.delQ : t.leaveQ, { n:o.name }), { danger:true })) return;
        r = await rpc(k === 'del' ? 'org_delete' : 'org_leave'); if(r.error){ toast(errMsg(r.error), true); return; }
        toast(k === 'del' || r.data === 'closed' ? t.gone : t.left); S.scr = 'home'; S.tab = 'qg'; last = ''; await load(); loadList(); if(w.CUJobs && w.CUJobs.reload) w.CUJobs.reload();
      }); return;
    }
    if(a === 'tog'){ var x = S.D.discord; x[id] = !x[id]; paint(); r = await rpc('org_discord_set', { p_jobs:x.jobs, p_events:x.events }); if(r.error){ x[id] = !x[id]; paint(); toast(errMsg(r.error), true); } return; }
    if(a === 'move'){ S.move = true; paint(); loadBot(); return; }
    if(a === 'unmove'){ S.move = false; paint(); return; }
    if(a === 'unlink'){ if(!await ask(t.dOffQ, { danger:true })) return; r = await rpc('org_discord_set', { p_jobs:null, p_events:null, p_off:true }); if(r.error) toast(errMsg(r.error), true); S.move = false; await load(); loadBot(); return; }
  }
  async function submit(f){
    var t = T(), k = f.getAttribute('data-ogf'), i = f.querySelector('input'), v = i.value.trim();
    if(k === 'name'){
      var n = v.replace(/\s+/g, ' '), er = f.querySelector('.og-err');
      if(n.length < 3 || n.length > 28){ er.textContent = t.err.org_bad_name; er.hidden = false; i.focus(); return; }
      S.draft.name = n; fn.set('name', n); fn.next(); return;
    }
    if(k === 'code'){ var c = codeOf(v); i.blur(); if(!c){ toast(t.err.org_not_found, true); return; } openCard(c); return; }
    if(k === 'chan'){
      var b = f.querySelector('button'); if(b.disabled || !v) return; b.disabled = true; b.textContent = t.dWait;
      var r = await rpc('org_discord_link', { p_link:v }); b.disabled = false; b.textContent = t.dGo;
      if(r.error || !r.data || !r.data.ok){ toast(r.data && t.why[r.data.why] || errMsg(r.error), true); return; }
      i.value = ''; i.blur(); S.move = false; toast(t.dOk); await load(); paint(); return;
    }
  }

  /* ------------------------------------------------------------------ Gestion (admins du site) */
  var A = { box:null, list:null, open:null, q:'', shown:12 };
  function admPaint(){
    var t = T(); if(!A.box) return;
    var q = norm(A.q).toLowerCase(), l = (A.list || []).filter(function(o){ return !q || norm(o.name + ' ' + o.members.map(function(m){ return m.name; }).join(' ')).toLowerCase().indexOf(q) !== -1; });
    A.box.querySelector('h3').innerHTML = esc(t.aT) + ' <span class="ax-count">(' + (A.list || []).length + ')</span>';
    A.box.querySelector('input[type=search]').placeholder = t.aPh2;
    A.box.querySelector('.ax-mlist').innerHTML = !l.length ? '<p class="ax-empty" style="padding:18px 4px">' + esc(t.aNone) + '</p>' : l.slice(0, A.shown).map(function(o){
      var boss = o.members.filter(function(m){ return m.role === 'owner'; })[0], op = A.open === o.id;
      return '<div class="ax-m' + (op ? ' open' : '') + '"><div class="ax-m-row og-am" data-oga="open" data-id="' + esc(o.id) + '">' + emblem(o, 'is-s') + '<div class="ax-m-id"><div class="ax-m-n">' + esc(o.name) + '</div></div><div class="ax-badges">' + (o.verified ? '<span class="ax-b adm">' + esc(t.aVer) + '</span>' : '') + (o.discord ? '<span class="ax-b">' + esc(t.aDis) + '</span>' : '') + '</div>' +
        '<div class="ax-m-shop"><b>' + esc(pl(t.mem, o.members.length)) + '</b>' + esc(boss ? fill(t.aBoss, { n:boss.name }) : t.aNoBoss) + '</div><div class="ax-m-act"><button type="button" class="ax-chev" aria-expanded="' + op + '" aria-label="' + esc(o.name) + '">▾</button></div></div>' +
        (op ? '<div class="ax-panel og-ap"><form class="og-aadd" data-id="' + esc(o.id) + '"><label class="og-aw"><span>' + esc(t.aAdd) + '</span><input type="text" name="u" placeholder="' + esc(t.aPh) + '" autocomplete="off" spellcheck="false"></label><select name="r" aria-label="' + esc(t.role.member) + '">' + ['member', 'officer', 'owner'].map(function(r){ return '<option value="' + r + '">' + esc(t.role[r]) + '</option>'; }).join('') + '</select><button type="submit" class="ax-btn">' + esc(t.aBtn) + '</button></form>' +
          '<div class="og-aml">' + o.members.map(function(m){ return '<div class="og-amr">' + av(m) + '<b>' + esc(m.name) + '</b><select data-oga="role" data-id="' + esc(o.id) + '" data-u="' + esc(m.id) + '" aria-label="' + esc(m.name) + '"' + (m.role === 'owner' ? ' disabled' : '') + '>' + ['member', 'officer', 'owner'].map(function(r){ return '<option value="' + r + '"' + (r === m.role ? ' selected' : '') + '>' + esc(t.role[r]) + '</option>'; }).join('') + '</select>' +
            (m.role === 'owner' ? '<span></span>' : '<button type="button" class="ax-btn" data-oga="rm" data-id="' + esc(o.id) + '" data-u="' + esc(m.id) + '">' + esc(t.aRm) + '</button>') + '</div>'; }).join('') + '</div>' +
          '<button type="button" role="switch" aria-checked="' + !!o.verified + '" class="ax-sw" data-oga="ver" data-id="' + esc(o.id) + '"><span class="ax-tg"></span><span class="ax-sw-t"><b>' + esc(t.aVer) + '</b><span>' + esc(t.aVerS) + '</span></span></button>' +
          '<div class="ax-panel-f"><div class="l"></div><button type="button" class="ax-btn d" data-oga="del" data-id="' + esc(o.id) + '">' + esc(t.aDel) + '</button></div></div>' : '') + '</div>';
    }).join('') + (l.length > A.shown ? '<div class="ax-more"><button type="button" class="ax-btn" data-oga="more">+ ' + (l.length - A.shown) + '</button></div>' : '');
    var u = A.box.querySelector('.og-aadd input'); if(u) picker(u);
  }
  function picker(u){
    var T0 = 0, box = d.createElement('div'); box.className = 'og-asug'; box.hidden = true; u.parentNode.appendChild(box);
    u.addEventListener('input', function(){
      u.removeAttribute('data-u'); clearTimeout(T0); var q = u.value.trim().replace(/[%,()*\\]/g, ''); if(q.length < 2){ box.hidden = true; return; }
      T0 = setTimeout(async function(){
        var r = null; try{ r = await sb.from('profiles').select('id,rsi_handle,discord_username').or('rsi_handle.ilike.%' + q + '%,discord_username.ilike.%' + q + '%').limit(8); }catch(e){}
        var l = (r && r.data) || []; box.hidden = !l.length;
        box.innerHTML = l.map(function(p){ var n = p.rsi_handle || p.discord_username || '?'; return '<button type="button" data-u="' + esc(p.id) + '" data-n="' + esc(n) + '"><b>' + esc(n) + '</b>' + (p.rsi_handle && p.discord_username ? '<small>@' + esc(p.discord_username) + '</small>' : '') + '</button>'; }).join('');
      }, 220);
    });
    box.addEventListener('click', function(e){ var b = e.target.closest('[data-u]'); if(!b) return; u.value = b.getAttribute('data-n'); u.setAttribute('data-u', b.getAttribute('data-u')); box.hidden = true; });
  }
  async function admLoad(){ var r = await rpc('admin_orgs'); if(r.error || !Array.isArray(r.data)){ if(A.box) A.box.hidden = true; return; } A.list = r.data; if(A.box) A.box.hidden = false; admPaint(); }
  function aOrg(id){ return (A.list || []).filter(function(o){ return o.id === id; })[0] || { name:'', members:[] }; }
  async function admAdd(id, uid, name, role){
    var t = T(), o = aOrg(id), r = await rpc('admin_org_add', { p_org:id, p_user:uid, p_role:role });
    if(r.error && /already_in_org/.test(r.error.message || '')){ if(!await ask(fill(t.aMoveQ, { n:name, o:o.name }))) return; r = await rpc('admin_org_add', { p_org:id, p_user:uid, p_role:role, p_move:true }); }
    if(r.error) toast(errMsg(r.error), true); else toast(fill(t.aAdded, { n:name, o:o.name }));
    await admLoad(); load();
  }
  function admMount(){
    var host = $('axMembersCard'); if(!host || A.box) return;
    A.box = d.createElement('article'); A.box.className = 'ax-card cu-orga'; A.box.id = 'axOrgsCard'; A.box.hidden = true;
    A.box.innerHTML = '<header class="ax-ch ax-ch-mem"><h3></h3></header><div class="ax-tools"><label class="ax-search"><input type="search"></label></div><div class="ax-mlist"></div>';
    host.parentNode.insertBefore(A.box, host.nextSibling);
    A.box.querySelector('input[type=search]').addEventListener('input', function(e){ A.q = e.target.value; admPaint(); });
    A.box.addEventListener('submit', function(e){
      e.preventDefault(); var f = e.target.closest('.og-aadd'); if(!f) return; var u = f.querySelector('input'), id = u.getAttribute('data-u'); if(!id){ toast(T().aPick, true); u.focus(); return; }
      admAdd(f.getAttribute('data-id'), id, u.value, f.querySelector('select').value);
    });
    A.box.addEventListener('change', function(e){ var s = e.target.closest('select[data-oga="role"]'); if(s) admAdd(s.getAttribute('data-id'), s.getAttribute('data-u'), s.getAttribute('aria-label'), s.value); });
    A.box.addEventListener('click', async function(e){
      var b = e.target.closest('[data-oga]'); if(!b || b.tagName === 'SELECT') return; var t = T(), a = b.getAttribute('data-oga'), id = b.getAttribute('data-id'), o = aOrg(id), r = {};
      if(a === 'open'){ A.open = A.open === id ? null : id; admPaint(); return; }
      if(a === 'more'){ A.shown += 24; admPaint(); return; }
      if(a === 'rm'){ var m = o.members.filter(function(x){ return x.id === b.getAttribute('data-u'); })[0]; if(!await ask(fill(t.aRmQ, { n:m.name, o:o.name }), { danger:true })) return; r = await rpc('admin_org_remove', { p_org:id, p_user:m.id }); }
      if(a === 'ver') r = await rpc('admin_org_verify', { p_org:id, p_ok:!o.verified });
      if(a === 'del'){ if(!await ask(fill(t.delQ, { n:o.name }), { danger:true })) return; r = await rpc('admin_org_delete', { p_org:id }); }
      if(r.error) toast(errMsg(r.error), true); await admLoad(); load();
    });
  }
  function $(id){ return d.getElementById(id); }

  /* ------------------------------------------------------------------ branchement */
  w.CUOrg = {
    ready:function(){ return S.ok && !S.miss && !guest(); }, mine:org, tag:tagOf, emblem:emblem, load:load, glyph:function(o){ return G[o && o.glyph] || G.wing; }, lockIcon:IC.lock,
    // étiquette d'un job réservé (cartes, fiche) : cadenas + sigle ; celui d'une ancienne organisation garde un cadenas seul
    lock:function(j){ if(!j || !j.org_id) return ''; var o = org(), mine = o && o.id === j.org_id; return '<span class="cu-olock" title="' + esc(mine ? o.name : 'Organisation') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC.lock + '"/></svg>' + esc(mine ? tagOf(o.name) : 'ORG') + '</span>'; },
    open:function(tab){ if(tab) S.tab = tab; S.scr = 'home'; w.CU.go('org'); }, admin:function(){ admMount(); admLoad(); }
  };
  function ready(f){ if(w.CU && typeof sb !== 'undefined' && w.CUFunnel && w.CUKit) f(); else setTimeout(function(){ ready(f); }, 80); }
  ready(function(){
    var anchor = $('view-client-dash'); if(!anchor) return;
    el = d.createElement('div'); el.id = 'cuOrgPage'; el.className = 'cu-page cu-orgp spx'; el.hidden = true; anchor.parentNode.insertBefore(el, anchor);
    el.addEventListener('click', function(e){
      var j = e.target.closest('[data-job]'); if(j){ var id = j.getAttribute('data-job'); w.CU.go('jobs'); setTimeout(function(){ w.CUJobs.open(id); }, 60); return; }
      var tb = e.target.closest('[data-ogt]'); if(tb){ S.tab = tb.getAttribute('data-ogt'); S.move = false; paint(); if(S.tab === 'dis' && !(S.D.discord)) loadBot(); return; }
      var b = e.target.closest('[data-og]'); if(b) act(b);
    });
    el.addEventListener('submit', function(e){ e.preventDefault(); var f = e.target.closest('[data-ogf]'); if(f) submit(f); });
    w.CU.register('org', { el:function(){ return el; }, onShow:show });
    d.addEventListener('cu:jobs', paint);
    setInterval(function(){ if(!w.CU.quiet()) paint(); }, 20000);   // présence et « il y a 5 min » : aucun appel réseau
    w.CU.onWake(function(){ if(shown() || Date.now() - S.at > 6e5) load(); });
    var sl = w.setLang; if(typeof sl === 'function') w.setLang = function(){ var r = sl.apply(this, arguments); last = ''; fn = null; paint(); admPaint(); return r; };
    var sv = w.setAdminView; if(typeof sv === 'function') w.setAdminView = function(v){ var r = sv.apply(this, arguments); if(v === 'admin') w.CUOrg.admin(); return r; };
    // session prête : on charge l'organisation ; puis l'invitation, si on arrive par un lien
    var m = location.pathname.match(/^\/o\/([^\/?#]+)/), code = m ? codeOf(decodeURIComponent(m[1])) : null, inv = m ? code || 'x' : kept(), n = 0;
    if(m) try{ history.replaceState(null, '', '/' + location.search); }catch(e){}
    (function wait(){
      if(guest() && ++n < 14) return setTimeout(wait, 250);
      load().then(function(){ if(inv && !S.miss){ if(!m) keep(null); openCard(inv); } });
    })();
    var uid = me(); setInterval(function(){ if(me() !== uid){ uid = me(); S.scr = S.scr === 'card' ? 'card' : 'home'; S.bot = null; S.list = null; A.list = null; if(uid) load(); else { S.D = null; S.ok = false; dot(); } } }, 1500);
  });
})();
