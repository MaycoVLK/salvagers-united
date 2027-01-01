
/* =====================================================================
   COURIERS UNITED · OVERLAY EN JEU
   Affiché par l'app Windows « Couriers United Overlay » par-dessus Star Citizen.

   Le principe : une seule fenêtre, et dedans LE SITE lui-même (mêmes menus, mêmes pages, même messagerie), jamais une copie.
   Ce que l'overlay ajoute autour, et rien d'autre :
     - la barre du haut : le personnage ou le vaisseau en direct (cu-live.js), le SOS, le format, les réglages ;
     - en jeu, fenêtre repliée : la pastille, ce qui est en cours (route, raffinage, radio, SOS) et les alertes, avec réponse en un clic ;
     - le lien avec le jeu (cu-gamelink.js), le secourisme (cu-rescue.js) et la musique, qui continuent quand le site est déchargé.
   Deux formats : « grand » (le site sur ordinateur) et « compact » (le site sur téléphone, posé à droite, le jeu reste visible).
   Styles : cu-ov.css. Raccourcis : Alt+F6 ouvrir / fermer · Alt+M messages · Alt+J dernier job alerté · Échap retour au jeu.
   ===================================================================== */
(function(){
'use strict';
var SUPABASE_URL = 'https://hdstkdubotlmlndmuwnl.supabase.co';
var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhkc3RrZHVib3RsbWxuZG11d25sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0OTQ5ODAsImV4cCI6MjEwNjA3MDk4MH0.mcu8_sH5UEmVXROhf12DN2JKjFUG_WgCOeIbZMsDrRI';
// cu-achv.js (noms et icônes des succès) lit LANG comme sur le site
try{ Object.defineProperty(window, 'LANG', { get:function(){ return CFG.lang === 'en' ? 'en' : 'fr'; }, configurable:true }); }catch(e){}
// lock : la page de l'overlay ne prend pas le verrou de session du navigateur, pour ne jamais bloquer le site chargé dedans (même session)
var sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth:{ flowType:'implicit', persistSession:true, detectSessionInUrl:true, autoRefreshToken:true,
  lock:function(name, timeout, fn){ return fn(); } }, global:window.cuFetch ? { fetch:window.cuFetch } : {} });
var API = window.cuOverlay || null;
var d = document, root = d.documentElement, $ = function(id){ return d.getElementById(id); };
if(API) root.classList.add('app');
if(API && API.native) root.classList.add('native');
function since(v){ var a = String(API && API.version || '0').split('.'), b = v.split('.'); for(var i = 0; i < 3; i++){ var x = (+a[i] || 0) - (+b[i] || 0); if(x) return x > 0; } return true; }   // 0.5.10 vient après 0.5.9 : on compare des nombres, pas du texte
if(API && (!API.native || since('0.5.2'))) root.classList.add('glass');   // transparence : app native à partir de la 0.5.2

function lsGet(k, def){ try{ var v = localStorage.getItem(k); return v === null ? def : v; }catch(e){ return def; } }
function lsSet(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
var CFG = { lang:lsGet('su-lang', (navigator.language || 'en').slice(0, 2) === 'fr' ? 'fr' : 'en'), fmt:lsGet('cuo-fmt', 'large') === 'compact' ? 'compact' : 'large',
  op:(function(v){ return ['70', '85', '100'].indexOf(v) !== -1 ? v : '85'; })(lsGet('cuo-op', '85')), snd:lsGet('cuo-snd', '1') === '1', jobAlerts:lsGet('cuo-jobs', '1') === '1', mini:lsGet('cuo-mini', '1') === '1', arr:lsGet('cuo-arr', '1') === '1', gps:lsGet('cuo-gps', '0') === '1', road:lsGet('cuo-road', '1') === '1' };
function applyCfg(){ root.setAttribute('data-fmt', CFG.fmt); root.setAttribute('data-op', CFG.op); root.lang = CFG.lang; }
applyCfg();

/* ------------------------------------------------------------------ textes FR / EN */
var TX = {
  fr:{ sos:'Je suis à terre : appeler les secours', set:'Réglages', fmtB:'Passer en format compact', fmtS:'Passer en grand format', close:'Revenir au jeu', boot:'Connexion au terminal', bootSlow:'Le site met du temps à répondre.', retry:'Réessayer',
    nothing:'Rien en cours', signIn:'Se connecter', yes:'Oui', no:'Non', min:'min', h:'h', d:'j', started:'en cours', inT:'dans {t}', see:'Voir', take:'Prendre', perPlayer:'/ joueur', anywhere:'Partout', reply:'Répondre', sent:'Message envoyé',
    newJob:'Nouveau job', msgFrom:'Message de {n}', jobRecv:'Job accepté', upv:'t\'a envoyé un upvote ▲', craft:'Demande de craft', newVersion:'Overlay mis à jour', okAccept:'Job pris. L\'auteur est prévenu.', err:'Erreur',
    loginT:'Tes jobs, tes messages, <span>sans quitter le jeu</span>', loginX:'Connecte-toi avec le même compte Discord que sur le site. Une fenêtre s\'ouvre, tu valides, c\'est tout.', loginB:'Se connecter avec Discord',
    quick:['J\'arrive', '5 min', 'Je suis au hangar', 'Bien reçu o7'], inv:{ crew:'Invitation d\'équipage', chess:'Défi aux échecs', duel:'Ancien défi', capp:'Candidature coursier', ok:'Candidature coursier acceptée', ko:'Candidature coursier refusée' },
    chess:['Échecs', 'Du nouveau dans une partie', 'C\'est peut-être à toi de jouer.', 'Ouvrir la partie'],
    cat:{ event:'Event', bounty:'Prime', crew:'Équipage', taxi:'Taxi', escort:'Escorte', cargo:'Ravitaillement', mining:'Minage', salvage:'Salvage', rescue:'Secourisme', other:'Autre' },
    errs:{ own_job:'C\'est ton propre job.', job_not_open:'Ce job n\'est plus ouvert.', already_taken:'Tu as déjà pris ce job.', job_full:'Plus de place.' },
    upd:{ b:'Mise à jour', t:'Nouvelle version disponible : un clic l\'installe, tu restes sur le même écran', set:'Recharger l\'overlay' },
    s:{ look:'Style, sur le site et ici', fmt:'Format', fmts:[['large', 'Grand'], ['compact', 'Compact']], op:'Opacité', mini:'Mon état, en jeu', snd:'Sons', jobs:'Alerte nouveaux jobs', lang:'Langue', on:'Oui', off:'Non', logout:'Se déconnecter', test:'Tester une alerte', keys:'Raccourcis' },
    car:{ jobber:'Jobber', courier:'Coursier', seller:'Vendeur', explorer:'Explorateur', newAch:'Succès débloqué', newRank:'Nouveau rang', rk:{ freelancer:'Freelance', mercenary:'Mercenaire', veteran:'Vétéran', legend:'Légende', scout:'Éclaireur', pathfinder:'Pisteur', cartographer:'Cartographe', pioneer:'Pionnier', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', novice:'Novice', trader:'Trader', merchant:'Marchand', tycoon:'Magnat' } },
    elev:'Star Citizen tourne en administrateur : Windows bloque alors Alt+M et Alt+J pour l\'overlay. Alt+F6 marche toujours. Pour tout retrouver, lance le jeu normalement (sans les droits administrateur).',
    notif:{ data_pack:['Données reçues', 'Tes nouveaux lieux sont sur ta Map.'], org_request:['Organisation', 'Un joueur veut entrer dans ton organisation.'], org_in:['Bienvenue', 'Tu fais maintenant partie d\'une organisation.'], seller_marketplace:['Nouvelle demande d\'achat', 'Un joueur veut acheter un de tes objets.'], client_marketplace:['Réponse du vendeur', 'Ta demande d\'achat a avancé.'],
      client_resource_offer:['Nouvelle offre', 'Un vendeur propose ton objet recherché.'], seller_resource_offer:['Ton offre a évolué', 'Du nouveau sur un objet recherché.'],
      seller_blueprint_request:['Demande de craft', 'Un joueur veut un de tes blueprints.'], client_blueprint_request:['Ta demande de craft', 'Le crafteur t\'a répondu.'],
      client_orders:['Ta commande', 'Le statut de ta livraison a changé.'], courier_pending:['Nouvelle livraison', 'Une commande attend un coursier.'],
      jobs:['Jobs', 'Du nouveau sur un de tes jobs.'], client_order_removed:['Commande retirée', 'Un administrateur a retiré une de tes commandes.'], other:['Notification', 'Du nouveau sur Couriers United.'] },
    webnote:'Mode navigateur : cette page est faite pour l\'app Couriers United Overlay (Windows), affichée par-dessus Star Citizen.' },
  en:{ sos:'I\'m down: call for a rescue', set:'Settings', fmtB:'Switch to compact format', fmtS:'Switch to large format', close:'Back to the game', boot:'Connecting to the terminal', bootSlow:'The site is taking a while to answer.', retry:'Try again',
    nothing:'Nothing in progress', signIn:'Sign in', yes:'Yes', no:'No', min:'min', h:'h', d:'d', started:'live', inT:'in {t}', see:'View', take:'Take', perPlayer:'/ player', anywhere:'Anywhere', reply:'Reply', sent:'Message sent',
    newJob:'New job', msgFrom:'Message from {n}', jobRecv:'Job accepted', upv:'sent you an upvote ▲', craft:'Craft request', newVersion:'Overlay updated', okAccept:'Job taken. The poster has been notified.', err:'Error',
    loginT:'Your jobs, your messages, <span>without leaving the game</span>', loginX:'Sign in with the same Discord account as on the website. A window opens, you confirm, that\'s it.', loginB:'Sign in with Discord',
    quick:['On my way', '5 min', 'I\'m at the hangar', 'Copy that o7'], inv:{ crew:'Crew invite', chess:'Chess challenge', duel:'Old challenge', capp:'Courier application', ok:'Courier application accepted', ko:'Courier application declined' },
    chess:['Chess', 'News in one of your games', 'It may be your move.', 'Open the game'],
    cat:{ event:'Event', bounty:'Bounty', crew:'Crew', taxi:'Taxi', escort:'Escort', cargo:'Supply', mining:'Mining', salvage:'Salvage', rescue:'Rescue', other:'Other' },
    errs:{ own_job:'This is your own job.', job_not_open:'This job is no longer open.', already_taken:'You already took this job.', job_full:'No seat left.' },
    upd:{ b:'Update', t:'New version available: one click installs it, you stay on the same screen', set:'Reload the overlay' },
    s:{ look:'Style, on the site and here', fmt:'Format', fmts:[['large', 'Large'], ['compact', 'Compact']], op:'Opacity', mini:'My status, in game', snd:'Sounds', jobs:'New job alerts', lang:'Language', on:'On', off:'Off', logout:'Sign out', test:'Test an alert', keys:'Shortcuts' },
    car:{ jobber:'Jobber', courier:'Courier', seller:'Seller', explorer:'Explorer', newAch:'Achievement unlocked', newRank:'New rank', rk:{ freelancer:'Freelancer', mercenary:'Mercenary', veteran:'Veteran', legend:'Legend', scout:'Scout', pathfinder:'Pathfinder', cartographer:'Cartographer', pioneer:'Pioneer', rookie:'Rookie', junior:'Junior', senior:'Senior', master:'Master', novice:'Novice', trader:'Trader', merchant:'Merchant', tycoon:'Tycoon' } },
    elev:'Star Citizen is running as administrator: Windows blocks Alt+M and Alt+J for the overlay. Alt+F6 still works. To get everything back, start the game normally (without administrator rights).',
    notif:{ data_pack:['Data received', 'Your new places are on your Map.'], org_request:['Organization', 'A player wants to join your organization.'], org_in:['Welcome', 'You\'re now part of an organization.'], seller_marketplace:['New purchase request', 'A player wants to buy one of your items.'], client_marketplace:['Seller replied', 'Your purchase request moved forward.'],
      client_resource_offer:['New offer', 'A seller offers your wanted item.'], seller_resource_offer:['Your offer changed', 'News about a wanted item.'],
      seller_blueprint_request:['Craft request', 'A player wants one of your blueprints.'], client_blueprint_request:['Your craft request', 'The crafter answered you.'],
      client_orders:['Your order', 'Your delivery status changed.'], courier_pending:['New delivery', 'An order is waiting for a courier.'],
      jobs:['Jobs', 'News about one of your jobs.'], client_order_removed:['Order removed', 'An administrator removed one of your orders.'], other:['Notification', 'News on Couriers United.'] },
    webnote:'Browser mode: this page is made for the Couriers United Overlay app (Windows), shown on top of Star Citizen.' }
};
function t(){ return TX[CFG.lang] || TX.en; }

/* ------------------------------------------------------------------ utilitaires */
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
function num(n){ return new Intl.NumberFormat('fr-FR').format(Math.round(n || 0)).replace(/[  ]/g, ' '); }
function dur(ms){ var x = t(), m = Math.round(Math.abs(ms) / 60000); if(m < 60) return m + ' ' + x.min; var h = Math.floor(m / 60); if(h < 48) return h + x.h + (m % 60 ? ' ' + ('0' + m % 60).slice(-2) : ''); return Math.floor(h / 24) + ' ' + x.d; }
function until(ts){ var x = t(), ms = new Date(ts).getTime() - Date.now(); if(ms <= 0) return x.started; var s = Math.floor(ms / 1000); if(s < 3600) return 'T-' + ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2); return x.inT.replace('{t}', dur(ms)); }
function hhmm(ts){ var x = new Date(ts); return ('0' + x.getHours()).slice(-2) + ':' + ('0' + x.getMinutes()).slice(-2); }
function safe(p){ return Promise.resolve(p).then(function(r){ return r; }, function(e){ return { data:null, error:e }; }); }
function seg(a, cur, opts){ return '<div class="ov-seg" role="group">' + opts.map(function(o){ return '<button type="button" aria-pressed="' + (String(o[0]) === String(cur)) + '" data-a="' + a + '" data-v="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>'; }
var IC = {
  event:'<rect x="4" y="5.5" width="16" height="14.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="m10 14.5 1.6 1.6 3-3"/>',
  bounty:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  crew:'<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2.3 0 4.2 1.6 4.8 4.5"/>',
  taxi:'<path d="M12 3 19 20l-7-3.8L5 20z"/>',
  escort:'<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.1 7.5 9.5 4.4-1.4 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  cargo:'<path d="M4 8h16v12H4z"/><path d="M7 8V5h10v3"/><path d="M12 11v6M9 14h6"/>',
  mining:'<path d="M12 3 20 9 12 21 4 9z"/><path d="M4 9h16M9 9l3 12 3-12"/>',
  rescue:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  salvage:'<path d="M14.5 5.5a4 4 0 0 0-5.4 5l-5.6 5.6 2.4 2.4 5.6-5.6a4 4 0 0 0 5-5.4l-2.4 2.4-2-.4-.4-2z"/>',
  other:'<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
  events:'<rect x="4" y="5.5" width="16" height="14.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  comms:'<path d="M4 5h16v11H9l-5 4z"/>',
  ok:'<path d="M5 12l4 4 10-10"/>',
  alert:'<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18v.5"/>',
  order:'<path d="M3 7h13l5 5-5 5H3z"/>',
  trade:'<path d="M4 7h16M4 7l2 12h12l2-12M9 7V4h6v3"/>',
  courier:'<path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/>',
  trophy:'<path d="M7 4h10v4a5 5 0 0 1-10 0z"/><path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 13v4M8 20h8M9 17h6"/>',
  back:'<path d="M15 5l-7 7 7 7"/>'
};
function ic(k){ return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + (IC[k] || IC.other) + '</svg>'; }
function shipsOf(j){ return j && Array.isArray(j.ships) ? j.ships : []; }
function holds(j, tk){ return !!tk && tk.status !== 'abandoned' && !(tk.status === 'rejected' && !!j && (j.category === 'event' || shipsOf(j).length > 0)); }

/* ------------------------------------------------------------------ zones cliquables en jeu (envoyées à l'appli quand elles changent) */
var live = false, lastRects = '';
function pushRects(){
  if(!API || !API.rects) return; var out = [];
  [].forEach.call(d.querySelectorAll(live ? '#con, #swoosh .z, #ovTour .tcard, .cu-dlg-box' : '#dock, #ovRoute:not([hidden]), #ovStack .cu-mp-pill:not([hidden]), #cuGuide, #nts > .cu-nt, .cu-notice'), function(el){ var r = el.getBoundingClientRect(); if(r.width > 0 && r.height > 0) out.push([Math.floor(r.left), Math.floor(r.top), Math.ceil(r.width), Math.ceil(r.height)]); });
  if(!live && window.CUGuide) out = out.concat(window.CUGuide.zones());
  var sig = JSON.stringify(out); if(sig !== lastRects){ lastRects = sig; try{ API.rects(out); }catch(e){} }
}
if(API && API.rects) setInterval(pushRects, 150);

/* ------------------------------------------------------------------ sons (mêmes synthés que le site) */
var ac = null, master = null;
function audio(){ if(ac) return ac; var A = window.AudioContext || window.webkitAudioContext; if(!A) return null; try{ ac = new A(); master = ac.createGain(); master.gain.value = .6; master.connect(ac.destination); }catch(e){ ac = null; } return ac; }
function note(o){ var a = ac, t0 = a.currentTime + (o.at || 0), du = o.dur || .08, os = a.createOscillator(), g = a.createGain(), out = g;
  os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, t0); if(o.to) os.frequency.exponentialRampToValueAtTime(o.to, t0 + du);
  var pk = o.g || .3; g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(Math.max(pk, .0002), t0 + Math.min(.012, du / 3)); g.gain.exponentialRampToValueAtTime(.0001, t0 + du);
  os.connect(g); if(o.lp){ var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; } out.connect(master); os.start(t0); os.stop(t0 + du + .02); }
function tick(at, g){ var a = ac, n = Math.floor(a.sampleRate * .018), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
  for(var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
  var s = a.createBufferSource(), hp = a.createBiquadFilter(), gg = a.createGain(); s.buffer = b; hp.type = 'highpass'; hp.frequency.value = 3500; gg.gain.value = g || .12; s.connect(hp); hp.connect(gg); gg.connect(master); s.start(a.currentTime + (at || 0)); }
var SOUNDS = {
  comms:function(){ tick(0, .1); note({ type:'triangle', f:1480, dur:.06, g:.28 }); note({ type:'triangle', f:1975, at:.085, dur:.09, g:.24 }); },
  trade:function(){ note({ type:'sine', f:880, to:1320, dur:.09, g:.3 }); note({ type:'sine', f:1320, at:.1, dur:.12, g:.22 }); tick(.1, .06); },
  order:function(){ note({ type:'square', f:330, dur:.09, g:.16, lp:1400 }); note({ type:'square', f:495, at:.1, dur:.14, g:.14, lp:1400 }); },
  courier:function(){ note({ type:'sine', f:1046, to:784, dur:.38, g:.34 }); note({ type:'sine', f:1046, to:784, at:.42, dur:.38, g:.12 }); },
  job:function(){ [523, 784, 1046].forEach(function(f, i){ note({ type:'sawtooth', f:f, at:i * .075, dur:.1, g:.12, lp:2200 }); }); note({ type:'triangle', f:1568, at:.23, dur:.16, g:.12 }); },
  sos:function(){ [0, .2, .4].forEach(function(at){ note({ type:'triangle', f:740, to:988, at:at, dur:.13, g:.3 }); }); note({ type:'square', f:247, at:.62, dur:.22, g:.12, lp:900 }); },
  alert:function(){ note({ type:'square', f:196, dur:.12, g:.16, lp:900 }); note({ type:'square', f:196, at:.18, dur:.16, g:.16, lp:900 }); },
  arr:function(){ note({ type:'sine', f:196, to:392, dur:.7, g:.2, lp:900 }); note({ type:'triangle', f:784, at:.5, dur:.3, g:.12 }); note({ type:'triangle', f:1175, at:.62, dur:.45, g:.1 }); },
  ok:function(){ note({ type:'sine', f:1568, dur:.05, g:.12 }); },
  ach:function(){ [659, 784, 988, 1319].forEach(function(f, i){ note({ type:'triangle', f:f, dur:.16, g:.22, at:i * .09 }); }); note({ type:'sine', f:1568, dur:.5, g:.14, at:.38 }); }
};
/* souffle du changement de format : du bruit filtré qui monte (grand) ou descend (compact) */
function whoosh(up){
  if(!CFG.snd) return; var a = audio(); if(!a) return; var lk = window.CULook ? CULook.get().look : '';
  if(lk === 'retro'){ note({ type:'sine', f:up ? 220 : 1400, dur:.24, g:.12 }); note({ type:'sine', f:up ? 1400 : 220, dur:.2, g:.12, at:.56 }); return; }
  if(lk === 'bord'){ [[.3, 92, .5], [.36, 58, .42], [.72, 120, .34]].forEach(function(q){ note({ type:'triangle', f:q[1], dur:.12, g:q[2], at:q[0] }); }); }
  try{ if(a.state === 'suspended') a.resume(); var n = Math.floor(a.sampleRate * .55), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0), t0 = a.currentTime; for(var i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1;
    var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.Q.value = 1.1;
    f.frequency.setValueAtTime(up ? 260 : 1500, t0); f.frequency.exponentialRampToValueAtTime(up ? 1900 : 240, t0 + .45);
    g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(.2, t0 + .2); g.gain.exponentialRampToValueAtTime(.0001, t0 + .53);
    s.connect(f); f.connect(g); g.connect(master); s.start(t0); }catch(e){}
}
function play(kind){ if(!CFG.snd) return; var a = audio(); if(!a) return; try{ if(a.state === 'suspended') a.resume(); (SOUNDS[kind] || SOUNDS.comms)(); }catch(e){} }
var CATK = { direct_message:'comms', client_marketplace:'trade', data_pack:'trade', seller_marketplace:'trade', client_resource_offer:'trade', seller_resource_offer:'trade',
  client_blueprint_request:'trade', seller_blueprint_request:'trade', client_orders:'order', courier_pending:'courier', jobs:'job', client_order_removed:'alert', crew_expired:'job' };

/* ------------------------------------------------------------------ alertes (cartes .cu-nt du site) : en jeu, fenêtre repliée.
   Fenêtre ouverte, c'est le site affiché dedans qui prévient ; seules les cartes « inLive » passent par ici. */
function show(o){
  if(live && !o.inLive) return null;
  var box = $('nts'), el = d.createElement('div'), life = o.ms || 9000;
  if(live){ box = $('ovToasts') || box; }
  el.className = 'cu-nt k-' + (o.kind || 'comms') + (o.small ? ' is-small' : '');
    var kn = o.job && window.CULook && CULook.kin && CULook.kin(o.job); if(kn){ el.classList.add('is-org'); el.style.cssText = kn.css; }   // job de mon organisation : ses couleurs
  el.style.setProperty('--life', life + 'ms');
  el.innerHTML = '<span class="cu-nt-ic' + (o.medal ? ' is-md">' + o.medal : '">' + ic(o.icon || o.kind)) + '</span><div class="cu-nt-b">' + (o.small ? '' : '<div class="cu-nt-k">' + esc(o.k || '') + (kn ? kn.html : '') + '</div>') +
    (o.title ? '<div class="cu-nt-t">' + esc(o.title) + '</div>' : '') + (o.text ? '<div class="cu-nt-x">' + esc(o.text) + '</div>' : '') +
    (o.buttons && o.buttons.length ? '<div class="cu-nt-a">' + o.buttons.map(function(b, i){ return '<button type="button" class="' + (b.primary ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-i="' + i + '">' + esc(b.label) + '</button>'; }).join('') + '</div>' : '') +
    '</div><button type="button" class="cu-nt-close" aria-label="Fermer">✕</button><span class="cu-nt-life"></span>';
  var gone = false;
  function close(){ if(gone) return; gone = true; el.classList.add('out'); setTimeout(function(){ el.remove(); }, 220); }
  var t0 = Date.now(), timer = setTimeout(close, life);
  el.addEventListener('mouseenter', function(){ clearTimeout(timer); el.classList.add('hold'); });
  el.addEventListener('mouseleave', function(){ el.classList.remove('hold'); timer = setTimeout(close, Math.max(2500, life - (Date.now() - t0))); });
  el.addEventListener('click', function(e){
    e.stopPropagation();
    var b = e.target.closest('button');
    if(b && b.classList.contains('cu-nt-close')){ close(); return; }
    if(b && b.hasAttribute('data-i')){ var bt = o.buttons[+b.getAttribute('data-i')]; close(); if(bt && bt.fn) bt.fn(); return; }
    if(o.action){ close(); o.action(); }
  });
  box.insertBefore(el, box.firstChild);
  var all = box.querySelectorAll('.cu-nt:not(.out)'); for(var i = 3; i < all.length; i++) all[i].remove();
  if(!o.silent) play(o.sound || o.kind);
  return close;
}
function toast(text, bad){ show({ kind:bad ? 'alert' : 'ok', small:true, text:text, ms:3500, silent:!bad, inLive:true }); }

/* ------------------------------------------------------------------ état et données : juste de quoi remplir la pastille et les alertes */
var S = { me:null, prof:null, jobs:[], extra:[], takes:{}, runs:0, unread:0, people:{}, seen:null, lastJob:null, online:false };
var REQ_CATS = ['client_marketplace', 'seller_marketplace', 'client_resource_offer', 'seller_resource_offer', 'client_blueprint_request', 'seller_blueprint_request'];
function me(){ return S.me && S.me.id; }
function isCourier(){ return !!(S.prof && (S.prof.is_courier || S.prof.role === 'admin')); }
function setOnline(v){ S.online = v; }
async function people(ids){
  ids = ids.filter(function(id, i){ return id && !S.people[id] && ids.indexOf(id) === i; }); if(!ids.length) return;
  var r = await safe(sb.from('profiles').select('id,discord_username,rsi_handle,avatar_url').in('id', ids));
  (r.data || []).forEach(function(p){ S.people[p.id] = p; });
}
function nameOf(id){ var p = S.people[id]; return p ? (p.rsi_handle || p.discord_username || '—') : '—'; }
async function loadJobs(){
  var r = await safe(sb.from('jobs').select('*').in('status', ['open', 'full']).order('created_at', { ascending:false }).limit(150));
  if(r.error){ setOnline(false); return; }
  setOnline(true);
  S.jobs = (r.data || []).filter(function(j){ return !(window.CURescue && window.CURescue.stale(j)); });   // SOS resté sans réponse : plus proposé
  var tk = await safe(sb.from('job_takers').select('*').eq('taker_id', me()).order('updated_at', { ascending:false }).limit(100));
  S.takes = {}; (tk.data || []).forEach(function(x){ S.takes[x.job_id] = x; });
  var missing = Object.keys(S.takes).filter(function(id){ return !S.jobs.some(function(j){ return j.id === id; }); });
  S.extra = missing.length ? ((await safe(sb.from('jobs').select('*').in('id', missing))).data || []) : [];
  if(window.CURescue) window.CURescue.feed(S.jobs.concat(S.extra), S.takes);
  var fresh = [];
  if(S.seen){ S.jobs.forEach(function(j){ if(!S.seen[j.id] && j.poster_id !== me() && j.status === 'open' && j.category !== 'rescue' && Date.now() - new Date(j.created_at).getTime() < 15 * 60000) fresh.push(j); }); }
  S.seen = S.seen || {}; S.jobs.forEach(function(j){ S.seen[j.id] = 1; });
  if(CFG.jobAlerts) fresh.slice(0, 2).forEach(alertJob);
}
async function loadRuns(){
  if(!isCourier()){ S.runs = 0; return; }
  var r = await safe(sb.rpc('my_courier_orders'));
  S.runs = (r.data || []).filter(function(o){ return ['accepted', 'purchased', 'in_transit'].indexOf(o.status) !== -1; }).length;
}
async function loadUnread(){
  var r = await safe(sb.from('notifications').select('id', { count:'exact', head:true }).eq('user_id', me()).eq('read', false).in('category', ['direct_message'].concat(REQ_CATS)));
  if(typeof r.count === 'number') S.unread = r.count;
}
function findJob(id){ return S.jobs.find(function(j){ return j.id === id; }) || S.extra.find(function(j){ return j.id === id; }); }
function activeTakes(){ return Object.keys(S.takes).filter(function(id){ var j = findJob(id); return j && holds(j, S.takes[id]) && S.takes[id].status !== 'validated' && (j.status === 'open' || j.status === 'full'); }).length; }
function nextEvent(){
  var now = Date.now(), seen = {};
  return S.jobs.concat(S.extra).filter(function(j){ if(seen[j.id] || !j.starts_at || (j.status !== 'open' && j.status !== 'full')) return false; seen[j.id] = 1;
    return new Date(j.starts_at).getTime() > now - 3600000 && (holds(j, S.takes[j.id]) || j.poster_id === me() || j.cohost_id === me()); })
    .sort(function(a, b){ return new Date(a.starts_at) - new Date(b.starts_at); })[0];
}
/* texte lisible d'un message codé (job, invitation, candidature…) */
function parse(c, n){ try{ return JSON.parse(c.slice(n)); }catch(e){ return null; } }
function preview(c){
  c = String(c || ''); var x = t(), i = x.inv, r = window.CUSafety && window.CUSafety.preview(c); if(r) return r;
  if(c.indexOf('::crew::') === 0) return i.crew; if(c.indexOf('::chess::') === 0) return i.chess; if(/^::duel(ok)?::/.test(c)) return i.duel; if(c.indexOf('::capp::') === 0) return i.capp;
  if(c.indexOf('::cdec::') === 0) return (parse(c, 8) || {}).ok ? i.ok : i.ko;
  if(c.indexOf('::job::') === 0) return x.jobRecv + ' · ' + ((parse(c, 7) || {}).t || '');
  if(c.indexOf('::upvote::') === 0) return x.upv; if(c.indexOf('§BPREQ§') !== -1) return x.craft; return c;
}
async function sendMsg(pid, text){
  var r = await safe(sb.from('direct_messages').insert({ sender_id:me(), recipient_id:pid, content:text }).select().single());
  if(r.error || !r.data){ toast(r.error && /blocked/.test(r.error.message || '') && window.CUSafety ? window.CUSafety.blockedSend() : t().err, true); return false; }
  safe(sb.from('notifications').insert({ user_id:pid, category:'direct_message', ref_id:r.data.id })); return true;
}
async function takeJob(j){
  if(!j) return;
  if(j.category === 'rescue' && window.CURescue){ await window.CURescue.take(j); return; }
  if(shipsOf(j).length){ openJob(j.id); return; }   // plusieurs vaisseaux : on choisit sa place sur la fiche
  var r = await safe(sb.rpc('job_accept', { p_job:j.id }));
  if(r.error){ var m = String(r.error.message || ''), k = Object.keys(t().errs).find(function(x){ return m.indexOf(x) !== -1; }); toast(k ? t().errs[k] : t().err + ' : ' + m, true); return; }
  toast(t().okAccept); if(window.CUSell && window.CUSell.pirateJob) window.CUSell.pirateJob(j); await loadJobs(); renderDock();
}
function alertJob(j){
  S.lastJob = j; var x = t();
  show({ job:j, kind:'job', icon:j.category, k:x.newJob + ' · ' + (x.cat[j.category] || j.category), title:j.title,
    text:(j.reward ? num(j.reward) + ' aUEC' + (j.slots > 1 ? ' ' + x.perPlayer : '') + ' · ' : '') + (j.system && j.system !== 'Any' ? j.system : x.anywhere),
    ms:14000, action:function(){ openJob(j.id); },
    buttons:[{ label:(shipsOf(j).length ? x.see : x.take) + (API ? ' · Alt+J' : ''), primary:true, fn:function(){ takeJob(j); } }] });
}

/* ------------------------------------------------------------------ le site, dans la fenêtre */
var engine = $('engine'), ready = false, queue = [], idleT = 0, bootT = 0, page = lsGet('cuo-page', 'orders');
function ew(){ try{ return engine.contentWindow; }catch(e){ return null; } }
function loaded(){ var s = engine.getAttribute('src'); return !!s && s !== 'about:blank'; }
function load(){ if(loaded() || !me()) return; ready = false; boot(true); engine.src = location.origin + '/?overlay=1'; }
function keepPage(){ var w = ew(); if(ready && w) try{ var p = w.CU.current(); if(p && p !== 'landing'){ page = p; lsSet('cuo-page', p); } }catch(e){} }
function unload(){ if(!loaded()) return; if(window.CUGuide && window.CUGuide.waiting()){ idleT = setTimeout(unload, 120000); return; }   // le parcours « Noter un lieu » attend la position : il reste ouvert
  keepPage(); ready = false; queue = []; engine.src = 'about:blank'; }
function site(fn){ var w = ew(); if(ready && w){ try{ fn(w); }catch(e){ console.warn(e); } } else { queue.push(fn); load(); } }
function boot(on){
  var b = $('boot'); clearTimeout(bootT); b.classList.toggle('on', on); b.classList.remove('slow');
  if(on){ $('bootX').textContent = t().boot; bootT = setTimeout(function(){ $('bootX').textContent = t().bootSlow; $('bootR').textContent = t().retry; b.classList.add('slow'); }, 15000); }
}
var OPEN = '#cuJobModal, .modal-overlay, #messagesPanel, #settingsPanel, #onlinePanel, #loginSheet, #clientCreateMenu, #sellerCreateMenu, .cu-cm, .cu-crew-ov, .cu-mp-pop, .cu-dlg, .cu-sfm, .q-pal, .sp-dr .drawer, .sp-more .sheet, .ds-combo-list, .cu-arc-stage, body.msg-mobile-open #view-messages-mobile';
function siteBusy(w){ return [].some.call(w.document.querySelectorAll(OPEN), function(el){ if(el.hidden) return false; var cs = w.getComputedStyle(el); return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getClientRects().length > 0; }); }
engine.addEventListener('load', function(){
  var w = ew(); if(!w || !loaded()) return;
  try{
    w.cuOverlayMuted = !live;
    w.loginDiscord = login;
    w.open = function(u){ if(u) openExternal(new URL(u, w.location.href).href); return null; };
    // confirm / alert du navigateur bloqueraient la page : l'overlay les affiche lui-même ; « Oui » rejoue le clic (confirm renvoie alors vrai)
    var lastClick = null, okOnce = {};
    w.document.addEventListener('click', function(e){ lastClick = e.target; $('setp').hidden = true; }, true);
    w.alert = function(m){ dialog(String(m == null ? '' : m), null); };
    w.confirm = function(m){
      m = String(m == null ? '' : m); if(okOnce[m]){ delete okOnce[m]; return true; }
      var el = lastClick;
      dialog(m, function(){ okOnce[m] = true; try{ if(el && el.isConnected) el.click(); }catch(err){} setTimeout(function(){ delete okOnce[m]; }, 3000); });
      return false;
    };
    w.prompt = function(){ return null; };
    // Échap : ferme d'abord ce qui est ouvert dans le site, sinon retour au jeu
    w.addEventListener('keydown', function(e){ if(tourOn){ tourKey(e); return; } if(e.key === 'Escape' && !siteBusy(w)) release(); }, true);
  }catch(e){ console.warn(e); }
  var t0 = Date.now(), iv = setInterval(function(){
    if(ew() !== w || !loaded()){ clearInterval(iv); return; }
    var ok = false; try{ ok = w.CU && w.document.querySelector('.sp-me, .sp-mav') && w.document.body.classList.contains('sp-on'); }catch(e){}
    if(!ok && Date.now() - t0 < 9000) return;
    clearInterval(iv); ready = true;
    if(page && page !== 'orders') try{ w.CU.go(page); }catch(e){}
    var q = queue; queue = []; q.forEach(function(f){ try{ f(w); }catch(e){ console.warn(e); } });
    setTimeout(function(){ boot(false); }, 260);
  }, 120);
});
$('bootR').addEventListener('click', function(){ engine.src = 'about:blank'; setTimeout(load, 60); });
function dialog(msg, onYes){
  var x = t(), b = d.createElement('div'); b.className = 'ov-dlg';
  b.innerHTML = '<div role="alertdialog" aria-modal="true"><p>' + esc(msg) + '</p><div>' + (onYes ? '<button type="button" class="ov-btn" data-k="n">' + esc(x.no) + '</button><button type="button" class="ov-btn is-p" data-k="y">' + esc(x.yes) + '</button>' : '<button type="button" class="ov-btn is-p" data-k="n">OK</button>') + '</div></div>';
  b.addEventListener('click', function(e){ e.stopPropagation(); var k = e.target.closest('[data-k]'); if(!k && e.target !== b) return; b.remove(); if(k && k.getAttribute('data-k') === 'y' && onYes) onYes(); });
  $('stage').appendChild(b); b.querySelector('.is-p').focus();
}
/* aller quelque part : ouvre la fenêtre si besoin, puis la bonne page du site */
function go(k){ page = k; lsSet('cuo-page', k); openTerminal(); site(function(w){ if(w.CUMusic) w.CUMusic.panel(false); if(w.CU.current() !== k) w.CU.go(k); }); }
function openJob(id){ var j = findJob(id); if(j && window.CURescue && window.CURescue.owns(j)){ openTerminal(); window.CURescue.open(); return; } openTerminal(); site(function(w){ w.CUJobs.link(id); }); }
function openThread(pid){ openTerminal(); site(function(w){ w.openMsgThreadForNewRequest(pid); setTimeout(function(){ var i = w.document.querySelector('#messagesPanel:not([hidden]) #msgComposeInput, #msgComposeInputMobile'); if(i && i.offsetWidth) i.focus(); }, 700); }); }
function openMsgs(){ openTerminal(); site(function(w){ var p = w.document.getElementById('messagesPanel'), m = w.document.body.classList.contains('msg-mobile-open'); if((p && !p.hidden) || m) return; w.onMessagesBtnClick(); }); }
function openChess(id){ go('arcade'); site(function(w){ setTimeout(function(){ if(w.CUArcade && w.CUArcade.chess) w.CUArcade.chess(id); }, 400); }); }

/* ------------------------------------------------------------------ temps réel */
var chan = null;
function subscribe(){
  if(chan){ try{ sb.removeChannel(chan); }catch(e){} chan = null; }
  if(!me()) return;
  subGo();
  var c = chan = sb.channel('cu-overlay-' + me())
    .on('postgres_changes', { event:'INSERT', schema:'public', table:'notifications', filter:'user_id=eq.' + me() }, function(p){ if(p && p.new) onNotif(p.new); })
    .on('broadcast', { event:'go' }, function(m){   // « M'y emmener » cliqué sur le site : seul l'identifiant du lieu arrive
      var y = m && m.payload || {}, U = /^[0-9a-f-]{36}$/i, id = Array.isArray(y.ids) ? y.ids.filter(function(k){ return U.test(k); }).slice(0, 12) : U.test(y.id || '') ? y.id : null;
      if(c !== chan || !window.CUGuide || !id || !id.length) return;   // ids : les étapes d'un itinéraire
      try{ c.send({ type:'broadcast', event:'go-ok', payload:{} }); }catch(e){} window.CUGuide.start(id); })
    .subscribe(function(st){
      // un ancien canal qu'on vient de fermer nous-mêmes envoie « CLOSED » : l'ignorer, sinon on se réabonne en boucle
      // (et chaque réabonnement relançait syncMsgs : ~1 600 requêtes / heure pour un seul overlay)
      if(c !== chan) return;
      // le délai de réessai ne repart à zéro qu'après 60 s de connexion stable : un canal qui tombe juste après s'être
      // abonné (session expirée au réveil du PC…) se réabonnait toutes les 2 s, avec une synchro des messages à chaque fois
      if(st === 'SUBSCRIBED'){ setOnline(true); if(resubN && Date.now() - resubSync > 30000){ resubSync = Date.now(); loadUnread().then(renderDock); }
        clearTimeout(stableT); stableT = setTimeout(function(){ if(c === chan) resubN = 0; }, 60000); return; }
      if(st === 'CHANNEL_ERROR' || st === 'TIMED_OUT' || st === 'CLOSED'){ clearTimeout(stableT); setOnline(false); if(resubN >= 2 && Date.now() - lastTokRef > 600000){ lastTokRef = Date.now(); sb.auth.refreshSession().catch(function(){}); } resubLater(); }
    });
}
// un point cliqué sur la carte du site : canal privé, seul le joueur peut y écrire et le lire (sql/2026-12-30-guidage-prive.sql)
var goCh = null, goT = 0;
function subGo(){
  if(!window.CUGuide || !window.CUGuide.can() || (goCh && goCh.state === 'joined') || Date.now() - goT < 30000) return; goT = Date.now(); if(goCh) try{ sb.removeChannel(goCh); }catch(e){}
  var c = goCh = sb.channel('cu-go-' + me(), { config:{ private:true } });
  c.on('broadcast', { event:'go' }, function(m){
    var p = m && m.payload && m.payload.pt; if(c !== goCh || !p || !window.CUWorlds.get(String(p.w)) || ![p.la, p.lo, p.al].every(function(x){ return typeof x === 'number' && isFinite(x); }) || Math.abs(p.la) > 90 || Math.abs(p.lo) > 360 || Math.abs(p.al) > 1e5) return;
    try{ c.send({ type:'broadcast', event:'go-ok', payload:{} }); }catch(e){} window.CUGuide.start({ id:'pt', n:String(p.n || '').slice(0, 80), w:String(p.w), la:p.la, lo:p.lo, al:p.al, k:'land', a:{}, ph:[] }); })
  .subscribe(function(st){ if(c !== goCh || st === 'SUBSCRIBED') return; goCh = null; try{ sb.removeChannel(c); }catch(e){} setTimeout(function(){ if(me() && !goCh) subGo(); }, 300000); });   // un seul essai toutes les cinq minutes : jamais de boucle
}
var resubT = null, resubN = 0, stableT = null, resubSync = 0, lastTokRef = 0;   // lastTokRef : jeton rafraîchi au plus une fois par 10 min pendant une coupure   // resubSync : au plus une synchro des messages par 30 s pendant les réabonnements
function resubLater(){ if(resubT || !me()) return; resubN++; resubT = setTimeout(function(){ resubT = null; subscribe(); }, Math.min(60000, 2000 * resubN)); }
function ensureLive(){ if(!me()) return; if(!chan || chan.state !== 'joined'){ clearTimeout(resubT); resubT = null; resubN = resubN || 1; subscribe(); } if(!pres || pres.state !== 'joined') subscribePresence(); }
window.addEventListener('online', function(){ ensureLive(); });
async function onNotif(n){
  var cat = n.category, x = t(), kind = CATK[cat] || 'comms';
  if(cat === 'client_new_listing') return;
  if(cat === 'direct_message' || REQ_CATS.indexOf(cat) !== -1){ S.unread++; renderDock(); }
  if(cat === 'jobs' || cat === 'crew_expired') loadJobs().then(renderDock);
  if(cat === 'courier_pending' || cat === 'client_orders') loadRuns().then(renderDock);
  if(cat !== 'direct_message') setTimeout(loadCareer, 2500);   // mission validée, livraison, vente… : les succès suivent
  if(live) return;   // le site, affiché, prévient lui-même
  if(cat === 'direct_message'){
    var r = await safe(sb.from('direct_messages').select('sender_id,content').eq('id', n.ref_id).maybeSingle()), m = r.data; if(!m) return;
    var pid = m.sender_id, c = m.content || '', isJob = c.indexOf('::job::') === 0, coded = c.indexOf('::') === 0; await people([pid]);
    if(isJob && (parse(c, 7) || {}).c === 'rescue') return;   // l'alerte SOS suffit
    var txt = preview(c);
    show({ kind:isJob ? 'job' : 'comms', icon:isJob ? 'order' : 'comms', k:x.msgFrom.replace('{n}', nameOf(pid)), text:txt.length > 120 ? txt.slice(0, 117) + '…' : txt, ms:12000, action:function(){ openThread(pid); },
      buttons:coded ? [{ label:x.see, primary:true, fn:function(){ openThread(pid); } }]
        : x.quick.slice(0, 2).map(function(q){ return { label:q, fn:async function(){ if(await sendMsg(pid, q)) toast(x.sent); } }; }).concat([{ label:x.reply, primary:true, fn:function(){ openThread(pid); } }]) });
    return;
  }
  if(cat === 'chess'){ show({ kind:'job', k:x.chess[0], title:x.chess[1], text:x.chess[2], ms:15000, buttons:[{ label:x.chess[3], primary:true, fn:function(){ openChess(n.ref_id); } }] }); return; }
  if(cat === 'crew_expired' && crewKit()){ var ct = crew.text(); show({ kind:'job', k:'Crew', title:ct.expired, ms:600000, buttons:[{ label:ct.resume, primary:true, fn:function(){ crew.resume(); } }] }); return; }
  var tx = x.notif[cat] || x.notif.other, text = tx[1], act = null;
  if(cat === 'jobs'){
    var jr = await safe(sb.from('jobs').select('title,category').eq('id', n.ref_id).maybeSingle());
    if(jr.data && jr.data.category === 'rescue') return;   // cu-rescue.js prévient déjà, avec le bon message
    if(jr.data) text = jr.data.title; act = function(){ openJob(n.ref_id); };
  }
  else if(cat === 'org_request' || cat === 'org_in') act = function(){ go('org'); };
  else if(cat === 'data_pack') act = function(){ go('map'); };
  else if(cat === 'courier_pending') act = function(){ go('jobs'); };
  else if(REQ_CATS.indexOf(cat) !== -1) act = openMsgs;
  else act = function(){ go('orders'); };
  show({ kind:kind, k:tx[0], title:text, action:act });
}
/* « Équipage dispo » : seulement pour proposer de reprendre quand la disponibilité expire */
var crew = null;
function crewKit(){
  if(crew || !window.CUCrewKit) return crew;
  return crew = window.CUCrewKit.create({ sb:sb, me:me, lang:function(){ return CFG.lang; }, compact:true, root:$('stage'), canCourier:isCourier, onSet:function(){}, toast:toast, openChat:openThread, notify:function(){} });
}
/* présence : le joueur est connecté depuis l'overlay (le site, dans son navigateur, se tait alors) */
var pres = null, onlineIds = {};
function subscribePresence(){
  if(pres){ try{ sb.removeChannel(pres); }catch(e){} pres = null; }
  onlineIds = {}; if(!me()) return;
  var pc = pres = sb.channel('site-presence', { config:{ presence:{ key:me() } } });
  pres.on('presence', { event:'sync' }, function(){ if(pc !== pres) return; onlineIds = {}; Object.keys(pres.presenceState()).forEach(function(k){ onlineIds[k] = 1; }); })
    .subscribe(function(st){ if(pc === pres && st === 'SUBSCRIBED') pres.track({ online_at:new Date().toISOString(), via:'overlay', app:!!API }); });
}

/* ------------------------------------------------------------------ succès et rangs : annoncés même en jeu */
var ACH_LBL = { fr:{ courier:{jawas_food:"Jawa's food", first_delivery:"Première livraison", five_deliveries:"5 livraisons", veteran:"Coursier fiable", lightning:"Rapide comme l'éclair", this_is_the_way:"This is the way", trunk_contents:"What is that in your trunk, sir?", dangerous_deliveries:"Dangerous Deliveries", raising_army:"Are you raising an army?", paperwork:"Do you have the paperwork for that?", pyrolowda:"Pyrolowda", keegabelta:"Keegabelta", stantawalla:"Stantawalla", special_delivery:"Special Delivery"}, seller:{jawas_food:"Jawa's food", first_sale:"Première vente", first_courier_sale:"Première vente via coursier", five_sales:"5 ventes effectuées", pockets_full:"You had all that in your pockets?!", good_fences:"Good fences make good neighbors", crafter_confirmed:"Crafter confirmed", not_stolen:"It wasn't stolen, I swear !", couldnt_be_bothered:"I couldn't be bothered", your_wish:"Your wish is my command", crafterrrrr:"Crafterrrrr", made_with_love:"Made with love", better_than_wikelo:"Better than Wikelo", masta_thanks:"Masta Thanks"} }, en:{ courier:{jawas_food:"Jawa's food", first_delivery:"First delivery", five_deliveries:"5 deliveries", veteran:"Reliable courier", lightning:"Lightning fast", this_is_the_way:"This is the way", trunk_contents:"What is that in your trunk, sir?", dangerous_deliveries:"Dangerous Deliveries", raising_army:"Are you raising an army?", paperwork:"Do you have the paperwork for that?", pyrolowda:"Pyrolowda", keegabelta:"Keegabelta", stantawalla:"Stantawalla", special_delivery:"Special Delivery"}, seller:{jawas_food:"Jawa's food", first_sale:"First sale", first_courier_sale:"First sale via courier", five_sales:"5 sales made", pockets_full:"You had all that in your pockets?!", good_fences:"Good fences make good neighbors", crafter_confirmed:"Crafter confirmed", not_stolen:"It wasn't stolen, I swear !", couldnt_be_bothered:"I couldn't be bothered", your_wish:"Your wish is my command", crafterrrrr:"Crafterrrrr", made_with_love:"Made with love", better_than_wikelo:"Better than Wikelo", masta_thanks:"Masta Thanks"} } };
var RK = { jobber:['freelancer','mercenary','veteran','legend'], courier:['rookie','junior','senior','master'], seller:['novice','trader','merchant','tycoon'], explorer:['scout','pathfinder','cartographer','pioneer'] };
var carBusy = false;
function rankAt(n){ return n >= 25 ? 3 : n >= 15 ? 2 : n >= 5 ? 1 : 0; }
function achTxt(c, k, w){ if(c === 'jobber' || c === 'explorer'){ try{ return window.CUAch.careers[c][w](k); }catch(e){} } return w === 'name' ? (ACH_LBL[CFG.lang === 'en' ? 'en' : 'fr'][c] || {})[k] || k : ''; }
async function loadCareer(){
  var id = me(); if(!id || carBusy) return; carBusy = true;
  try{
    var q = await Promise.all([
      safe(window.CUKit && window.CUKit.jobStats ? window.CUKit.jobStats(id) : sb.rpc('job_stats', { p_user:id })),
      safe(sb.from('orders').select('id', { count:'exact', head:true }).eq('courier_id', id).eq('status', 'delivered')),
      safe(sb.from('orders').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('order_type', 'marketplace').eq('status', 'delivered')),
      safe(sb.from('marketplace_inquiries').select('id', { count:'exact', head:true }).eq('seller_id', id).eq('status', 'completed').is('order_id', null)),
      safe(sb.from('job_achievements').select('key').eq('user_id', id)), safe(sb.from('courier_achievements').select('key').eq('courier_id', id)), safe(sb.from('seller_achievements').select('key').eq('seller_id', id))]);
    if(q.some(function(r){ return !r || r.error; })) return;
    q.push(await safe(sb.from('explorer_achievements').select('key').eq('user_id', id)) || {}); var places = window.CUKit && window.CUKit.explorer ? await window.CUKit.explorer(id, true) : 0;
    var js = q[0].data || {}, n = { jobber:(js.validated || 0) + (js.completed || 0), courier:q[1].count || 0, seller:(q[2].count || 0) + (q[3].count || 0), explorer:places }, x = t().car, key = 'cuo-car:' + id, prev = null, cur = { a:[], r:{} };
    ['jobber', 'courier', 'seller', 'explorer'].forEach(function(c, i){ (q[4 + i].data || []).forEach(function(r){ cur.a.push(c + ':' + r.key); }); cur.r[c] = rankAt(n[c]); });
    try{ prev = JSON.parse(lsGet(key, 'null')); }catch(e){}
    lsSet(key, JSON.stringify(cur)); if(!prev) return;   // première fois sur cet appareil : on mémorise sans annoncer tout l'historique
    var say = cur.a.filter(function(k){ return prev.a.indexOf(k) === -1; }).slice(0, 4).map(function(ck){ var c = ck.split(':')[0], k = ck.split(':')[1]; return { medal:window.CUMedal ? CUMedal.svg(c, k) : '', k:x.newAch + ' · ' + x[c], title:achTxt(c, k, 'name'), text:achTxt(c, k, 'desc') }; });
    ['jobber', 'courier', 'seller', 'explorer'].forEach(function(c){ if(prev.r && cur.r[c] > (prev.r[c] || 0)) say.push({ k:x.newRank + ' · ' + x[c], title:x.rk[RK[c][cur.r[c]]] }); });
    say.forEach(function(o, i){ setTimeout(function(){ show(Object.assign({ kind:'ach', icon:'trophy', ms:14000, sound:'ach', action:function(){ go('company'); } }, o)); }, 400 + i * 1200); });
  }catch(e){ console.warn('career', e); }finally{ carBusy = false; }
}

/* ------------------------------------------------------------------ fenêtre : barre du haut, connexion, réglages */
function paintBar(){
  var x = t(), big = CFG.fmt === 'large';
  [['bSos', x.sos], ['bFmt', big ? x.fmtB : x.fmtS], ['bSet', x.set], ['bClose', x.close]].forEach(function(p){ $(p[0]).title = p[1]; $(p[0]).setAttribute('aria-label', p[1]); });
  $('bSos').hidden = !me(); $('bUpd').hidden = !updReady; $('bUpd').title = x.upd.t; $('bUpd').querySelector('b').textContent = x.upd.b;
  $('bSet').classList.toggle('on', !$('setp').hidden);
  if(window.CULive) window.CULive.paint();
}
function paintLogin(){
  var x = t(), el = $('login'); el.hidden = !!me(); if(me()) return;
  el.innerHTML = '<div class="ov-lg-logo">' + LOGO + '</div><h1>' + x.loginT + '</h1><p>' + esc(x.loginX) + '</p><button type="button" class="ov-btn is-p is-big" data-a="login">' + esc(x.loginB) + '</button>' + seg('lang', CFG.lang, [['fr', 'FR'], ['en', 'EN']]);
}
function paintSet(){
  var x = t(), s = x.s, yn = [[1, s.on], [0, s.off]];
  function line(l, ctl){ return '<div class="setl"><span>' + esc(l) + '</span>' + ctl + '</div>'; }
  $('setp').innerHTML = '<h2>' + esc(x.set) + '</h2>' + (API && window.CUGameLink ? window.CUGameLink.row() : '') + line(s.fmt, seg('fmt', CFG.fmt, s.fmts)) +
    (root.classList.contains('glass') ? line(s.op, seg('op', CFG.op, [['70', '70 %'], ['85', '85 %'], ['100', '100 %']])) : '') + (API ? line(s.mini, seg('mini', CFG.mini ? 1 : 0, yn)) : '') +
    line(s.snd, seg('snd', CFG.snd ? 1 : 0, yn)) + line(s.jobs, seg('jobs', CFG.jobAlerts ? 1 : 0, yn)) + (API && S.prof && S.prof.role === 'admin' ? line(CFG.lang === 'en' ? 'GPS figures' : 'Mesures du GPS', seg('gps', CFG.gps ? 1 : 0, yn)) : '') + (window.CUArrive && window.CUArrive.can() ? line(CFG.lang === 'en' ? 'Arrivals' : 'Arrivée sur un lieu', seg('arr', CFG.arr ? 1 : 0, yn)) : '') + (window.CUGuide && window.CUGuide.can() ? line('GPS', seg('road', CFG.road ? 1 : 0, CFG.lang === 'en' ? [[1, 'Road'], [0, 'Ribbon']] : [[1, 'Route'], [0, 'Ruban']])) : '') + line(s.lang, seg('lang', CFG.lang, [['fr', 'FR'], ['en', 'EN']])) +
    '<h3>' + esc(s.look) + '</h3><div id="ovLook">' + CULook.picker(CFG.lang) + '</div>' +
    '<h3>' + esc(s.keys) + '</h3><dl>' + tx().keys.map(function(k){ return '<div><dt>' + k[0].split('+').map(function(p){ return '<kbd>' + esc(p) + '</kbd>'; }).join('') + '</dt><dd>' + esc(k[1]) + '</dd></div>'; }).join('') + '</dl>' +
    '<div class="ov-acts"><button type="button" class="ov-btn" data-a="tour">' + esc(tx().replay) + '</button><button type="button" class="ov-btn" data-a="test">' + esc(s.test) + '</button><button type="button" class="ov-btn' + (updReady ? ' is-p' : '') + '" data-a="update">' + esc(updReady ? x.upd.b : x.upd.set) + '</button>' + (me() ? '<button type="button" class="ov-btn is-q" data-a="logout">' + esc(s.logout) + '</button>' : '') + '</div>';
}
function toggleSet(v){ var p = $('setp'); if(v === undefined) v = p.hidden; if(v) paintSet(); p.hidden = !v; $('bSet').classList.toggle('on', v); }
function paintAll(){ paintBar(); paintLogin(); if(!$('setp').hidden) paintSet(); renderDock(); }

/* ------------------------------------------------------------------ en jeu : la pastille et sa pile */
var LOGO = '', dockPrev = {};
function logo(){ return window.CUSell && window.CUSell.hot && window.CUSell.hot() ? '<img src="/cu-logo-pirate.webp?v=4" alt="">' : (window.CULook && CULook.brand && CULook.brand() || { html:LOGO }).html; }   // thème d'organisation : son logo
fetch('/cu-logo-2027-live.svg?v=1').then(function(r){ return r.ok ? r.text() : ''; }).then(function(tx){ LOGO = tx.replace('class="q-lg27"', 'class="q-lg27 ov-lg"'); $('bootL').innerHTML = logo(); paintLogin(); renderDock(); }).catch(function(){});
function renderRoute(){
  var el = $('ovRoute'), html = me() && window.CUSell ? window.CUSell.now(CFG.lang, true) : '';
  if(el.__h !== html){ el.__h = html; el.innerHTML = html; }
  el.hidden = !html;
}
function renderDock(){
  var x = t(), html = '', now = { act:0, u:0 }, tip = '';
  if(!me()) html = '<span class="dk">' + esc(x.signIn) + '</span>';
  else {
    var ev = nextEvent(), act = activeTakes() + S.runs, u = S.unread;
    if(ev){ html += '<span class="dk' + (new Date(ev.starts_at).getTime() - Date.now() < 15 * 60000 ? ' is-soon' : '') + '">' + ic('events') + '<b data-cd="' + esc(ev.starts_at) + '">' + esc(until(ev.starts_at)) + '</b></span>'; tip = ev.title; }
    if(act) html += '<span class="dk" data-k="act">' + ic('bounty') + '<b>' + act + '</b></span>';
    if(u) html += '<span class="dk is-msg" data-k="u">' + ic('comms') + '<b>' + (u > 99 ? '99+' : u) + '</b></span>';
    if(!ev && !act && !u && $('mini').hidden) html += '<span class="dk is-none">' + esc(x.nothing) + '</span>';
    now.act = act; now.u = u;
  }
  if($('dkLogo').__h !== logo()){ $('dkLogo').__h = logo(); $('dkLogo').innerHTML = logo(); }
  $('dkInfo').innerHTML = html + (API ? '<kbd>Alt F6</kbd>' : ''); $('dock').title = tip; renderRoute();
  // un chiffre qui monte s'allume une fois : on le remarque sans être dérangé
  ['act', 'u'].forEach(function(k){ var e = dockPrev[k] != null && now[k] > dockPrev[k] && d.querySelector('#dock [data-k="' + k + '"]'); if(e) e.classList.add('bump'); });
  dockPrev = now;
}
window.addEventListener('cu-sell-route', renderRoute);
window.addEventListener('cu-hot', renderDock);
window.addEventListener('cu-music', function(e){ var w = ew(); if(ready && w) try{ w.dispatchEvent(new w.CustomEvent('cu-music', { detail:e.detail })); }catch(err){} });   // le menu du site affiche « à l'antenne »
if(window.CUMusic) window.CUMusic.pill($('ovStack'), { lang:function(){ return CFG.lang; }, always:true, onOpen:function(){ openTerminal(); site(function(w){ w.CUMusic.panel(true, { lang:function(){ return CFG.lang; } }); }); } });
function liveShow(){ if(window.CULive) window.CULive.show(live ? 'deck' : CFG.mini && me() ? 'mini' : ''); $('dock').classList.toggle('no-mini', !CFG.mini); }

/* ------------------------------------------------------------------ ouvrir, replier */
function openTerminal(){ if(live) return; if(API) try{ API.mode(true); }catch(e){} else showTerminal(true); }
function release(){ var a = d.activeElement; try{ if(a && a.blur) a.blur(); }catch(e){} if(API) try{ API.mode(false); }catch(e){} else showTerminal(false); }
function showTerminal(v){
  if(live === v) return; live = v; root.classList.toggle('live', v); $('ov').hidden = !v; toggleSet(false); clearTimeout(idleT);
  var w = ew(); if(w && loaded()) try{ w.cuOverlayMuted = !v; }catch(e){}
  if(v){
    [].forEach.call(d.querySelectorAll('#nts .cu-nt'), function(n){ n.remove(); });
    checkUpd(); paintAll(); load(); ensureLive();
    if(w && ready) try{ w.refreshNotifBadges && w.refreshNotifBadges(); w.CUJobs && w.CUJobs.refresh && w.CUJobs.refresh(); }catch(e){}
    if(Date.now() - lastBg > 60000){ lastBg = Date.now(); refresh(); }   // replié longtemps : on rattrape tout à l'ouverture
    if(window.CURescue && window.CURescue.prompt()) window.CURescue.open();   // à terre et le joueur ouvre l'overlay : droit à l'appel de secours
    else tourMaybe();
  } else {
    keepPage(); if(window.CURescue) window.CURescue.close(); if(window.CUGameLink) window.CUGameLink.close(); tourStop(); renderDock();
    if(me()) Promise.all([loadUnread(), loadJobs(), loadRuns()]).then(renderDock);
    idleT = setTimeout(unload, 120000);   // performances : le site ne tourne pas en fond pendant le jeu
  }
  liveShow();
}
async function login(){
  var o = { provider:'discord', options:{ redirectTo:location.origin + location.pathname } };
  if(API && API.login){ o.options.skipBrowserRedirect = true; var r = await safe(sb.auth.signInWithOAuth(o)); if(r && r.data && r.data.url) API.login(r.data.url); return; }
  sb.auth.signInWithOAuth(o);
}
function openExternal(url){ if(API) API.open(url); else window.open(url, '_blank', 'noopener'); }

d.addEventListener('click', function(e){
  // clic à côté de la fenêtre : retour au jeu (un élément retiré de la page pendant le clic n'est pas « à côté »)
  if(live && root.contains(e.target) && !e.target.closest('#con, #ovTour, .cu-dlg')){ release(); return; }
  if(e.target.closest('#ovRoute')){ if(e.target.closest('[data-sell="done"]')) window.CUSell.clear(); else go('trade'); return; }
  if(CULook.click(e)) return;
  if(!e.target.closest('#setp, #bSet')) toggleSet(false);
  var b = e.target.closest('[data-a]'); if(!b) return;
  var a = b.getAttribute('data-a'), v = b.getAttribute('data-v');
  if(a === 'login') login();
  else if(a === 'unguide') window.CUGuide.stop();
  else if(a === 'sos') window.CURescue && window.CURescue.open();
  else if(a === 'gamelink'){ toggleSet(false); window.CUGameLink.open(); }
  else if(a === 'fmt') setFmt(v || (CFG.fmt === 'large' ? 'compact' : 'large'), !!v);
  else if(a === 'op'){ CFG.op = v; lsSet('cuo-op', v); applyCfg(); paintSet(); }
  else if(a === 'mini'){ CFG.mini = v === '1'; lsSet('cuo-mini', v); paintSet(); liveShow(); }
  else if(a === 'snd'){ CFG.snd = v === '1'; lsSet('cuo-snd', v); paintSet(); if(CFG.snd) play('ok'); }
  else if(a === 'jobs'){ CFG.jobAlerts = v === '1'; lsSet('cuo-jobs', v); paintSet(); }
  else if(a === 'gps'){ CFG.gps = v === '1'; lsSet('cuo-gps', v); paintSet(); }
  else if(a === 'road'){ CFG.road = v === '1'; lsSet('cuo-road', v); paintSet(); }
  else if(a === 'arr'){ CFG.arr = v === '1'; lsSet('cuo-arr', v); paintSet(); }
  else if(a === 'lang') setLang(v, true);
  else if(a === 'test'){ release(); setTimeout(function(){ var j = S.jobs.find(function(z){ return z.status === 'open' && z.category !== 'rescue'; }); if(j) alertJob(j); else show({ kind:'comms', k:'Couriers United', title:'Test', text:'OK' }); }, 400); }
  else if(a === 'tour') tourStart();
  else if(a === 'update') updateNow();
  else if(a === 'logout'){ toggleSet(false); sb.auth.signOut(); }
  else if(a === 'set') toggleSet();
  else if(a === 'close') release();
});
/* format : la messagerie du site n'est pas la même sur ordinateur et sur téléphone ; ouverte, elle est refermée puis rouverte au même endroit */
function setFmt(v, inSet){
  if(v === CFG.fmt) return; var w = ew(), pid = null, open = false;
  if(ready && w) try{ open = !w.document.getElementById('messagesPanel').hidden || w.document.body.classList.contains('msg-mobile-open'); if(open){ pid = w.eval('currentMsgThreadPartnerId'); w.closeMessagesPanel(); if(w.document.body.classList.contains('msg-mobile-open')) w.CU.go(w.CU.current()); } }catch(e){}
  CFG.fmt = v; lsSet('cuo-fmt', v);
  swoosh(function(){
    applyCfg(); paintBar(); if(inSet) paintSet();
    if(open) setTimeout(function(){ try{ if(pid) w.openMsgThreadWithUser(pid); else w.onMessagesBtnClick(); }catch(e){} }, 60);
  });
}
/* changement de format : la fenêtre se vide, file d'un cadre à l'autre avec sa traînée, puis un trait de lumière redessine le contenu.
   Le site change de mise en page (un gros calcul) pendant que rien ne bouge : le mouvement, lui, reste fluide. */
var SW = 0;
function swoosh(apply){
  var con = $('con'), seq = ++SW, old = $('swoosh'); if(old) old.remove(); con.style.opacity = '';
  if(!live || !con.animate || (API && !root.classList.contains('glass')) || matchMedia('(prefers-reduced-motion: reduce)').matches){ apply(); return; }
  var a = con.getBoundingClientRect(), box = d.createElement('div'), px = function(r){ return { left:r.left + 'px', top:r.top + 'px', width:r.width + 'px', height:r.height + 'px' }; };
  var lk = window.CULook ? CULook.get().look : ''; box.id = 'swoosh'; if(lk) box.className = 'is-' + lk; box.innerHTML = '<div class="z"></div><i class="t"></i><i class="t"></i><i class="t"></i><div class="g"><span>' + logo() + '</span></div><div class="l"></div>';
  var z = box.querySelector('.z'), g = box.querySelector('.g'), l = box.querySelector('.l'), ts = box.querySelectorAll('.t'), E = 'cubic-bezier(.72,0,.12,1)';
  [z, g].concat([].slice.call(ts)).forEach(function(e){ Object.assign(e.style, px(a)); }); d.body.appendChild(box);
  g.animate([{ opacity:0 }, { opacity:1 }], { duration:90, fill:'both' });
  setTimeout(function(){
    if(seq !== SW) return; if(lk) con.style.animation = 'none'; con.style.opacity = '0'; apply(); var b = con.getBoundingClientRect(), right = b.left + b.width / 2 > a.left + a.width / 2, grow = b.width > a.width;
    box.classList.toggle('is-grow', grow); Object.assign(z.style, px({ left:Math.min(a.left, b.left), top:Math.min(a.top, b.top), width:Math.max(a.right, b.right) - Math.min(a.left, b.left), height:Math.max(a.bottom, b.bottom) - Math.min(a.top, b.top) })); pushRects();
    if(lk){   // chaque style a son mouvement ; celui-ci est celui de Terminal
      requestAnimationFrame(function(){ requestAnimationFrame(function(){
        if(seq !== SW) return; whoosh(grow);
        CULook.morph({ box:box, g:g, con:con, a:a, b:b, grow:grow, right:right, logo:logo(), alive:function(){ return seq === SW; }, show:function(){ con.style.animation = 'none'; con.style.opacity = ''; }, end:function(){ box.remove(); pushRects(); } });
      }); });
      return;
    }
    var zr = z.getBoundingClientRect(), n = 9, k;
    for(k = 0; k < n; k++){   // traits de vitesse, dans le sens du mouvement
      var s = d.createElement('i'), w = 220 + (k * 137) % 340; s.className = 's'; s.style.cssText = 'left:' + zr.left + 'px;top:' + (zr.top + zr.height * (k + .5 + ((k * 7) % 5 - 2) * .12) / n) + 'px;width:' + w + 'px;height:' + (k % 3 ? 1 : 3) + 'px;' + (right ? '' : '--d:-90deg;'); box.insertBefore(s, g);
      s.animate([{ transform:'translateX(' + (right ? -w : zr.width) + 'px)', opacity:0 }, { opacity:.9, offset:.35 }, { transform:'translateX(' + (right ? zr.width : -w) + 'px)', opacity:0 }], { duration:430 + (k % 4) * 45, delay:50 + (k * 5 % n) * 14, easing:'cubic-bezier(.5,0,.3,1)', fill:'both' });
    }
    requestAnimationFrame(function(){ requestAnimationFrame(function(){
      if(seq !== SW) return; whoosh(grow);
      var move = g.animate([px(a), px(b)], { duration:460, easing:E, fill:'both' });
      [].forEach.call(ts, function(e, i){ e.animate([Object.assign({ opacity:.75 - i * .2 }, px(a)), Object.assign({ opacity:0 }, px(b))], { duration:460, delay:45 * (i + 1), easing:E, fill:'both' }); });
      g.firstChild.animate([{ transform:'none' }, { transform:'skewX(' + (right ? -16 : 16) + 'deg) scale(1.08)', offset:.45 }, { transform:'none' }], { duration:460, easing:'ease-in-out' });
      move.onfinish = function(){
        if(seq !== SW) return; con.style.opacity = '';
        // le trait de lumière repart du bord d'arrivée et découvre la page
        var o = { duration:380, easing:'cubic-bezier(.3,0,.2,1)', fill:'both' }, full = 'inset(0 0 0 0)';
        Object.assign(l.style, px({ left:b.left, top:b.top, width:3, height:b.height }));
        l.animate([{ transform:'translateX(' + (right ? b.width : 0) + 'px)', opacity:1 }, { opacity:1, offset:.8 }, { transform:'translateX(' + (right ? 0 : b.width) + 'px)', opacity:0 }], o);
        g.animate([{ clipPath:full }, { clipPath:right ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)' }], o).onfinish = function(){ if(seq === SW){ box.remove(); pushRects(); } };
      };
    }); });
  }, 100);
}
function setLang(v, push){
  if(CFG.lang === v) return; CFG.lang = v; if(push) lsSet('su-lang', v); applyCfg(); paintAll();
  if(window.CURescue) window.CURescue.repaint(); if(window.CUGameLink) window.CUGameLink.repaint(); if(tourOn) tourRender();
  var w = ew(); if(push && ready && w) try{ w.setLang(v); }catch(e){}
}
// langue et couleur changées depuis le site affiché dedans : l'overlay suit
window.addEventListener('storage', function(e){ if(e.key === 'su-lang' && e.newValue) setLang(e.newValue === 'fr' ? 'fr' : 'en'); });
window.addEventListener('cu-look', function(){ renderDock(); if(!$('setp').hidden) paintSet(); });
d.addEventListener('keydown', function(e){
  if(tourOn){ tourKey(e); return; }
  if(e.key === 'Escape'){ var g = d.querySelector('.ov-dlg'); if(g) g.remove(); else if(!$('setp').hidden) toggleSet(false); else release(); }
});
$('dock').addEventListener('click', function(){ openTerminal(); });
if(API){
  API.on('cu:open', function(){ showTerminal(true); });
  API.on('cu:close', function(){ showTerminal(false); });
  API.on('cu:msg', function(){ if(me()) setTimeout(openMsgs, 60); });
  API.on('cu:take', function(){ if(window.CURescue && window.CURescue.prompt()){ openTerminal(); window.CURescue.open(); return; } if(S.lastJob) takeJob(S.lastJob); });
  API.on('cu:elev', function(){ show({ kind:'alert', small:true, text:t().elev, ms:12000, inLive:true }); });   // Star Citizen tourne en administrateur : Windows bloque alors Alt+M et Alt+J
} else $('webnote').textContent = t().webnote;
setInterval(function(){ if(!live) [].forEach.call(d.querySelectorAll('#dock [data-cd]'), function(el){ var v = until(el.getAttribute('data-cd')); if(el.textContent !== v) el.textContent = v; }); }, 1000);

/* ------------------------------------------------------------------ visite guidée (1re ouverture, ou Réglages › Revoir la visite)
   Une étape : s = zone éclairée (« @ » = dans le site ; plusieurs = la première visible), go = page à ouvrir, tap = bouton « cliqué »
   par CUKit.tap avant d'y aller, k = clé citée par cu-news.js (colonne overlay). */
var TSTEPS = [
  {}, { s:['@.spx.sp-nav', '@.spx.sp-tabbar'], go:'orders' }, { s:['#deck'], k:'live' }, { s:['.cu-arr', '#deck'], k:'arrive' }, { s:['@.hz-st', '#stage'], go:'orders', k:'quick' },
  { s:['@.cu-orgp .og-duo', '@.cu-orgp .og-next', '@.cu-orgp', '#stage'], go:'org', tab:'qg', k:'org' },
  { s:['@.cu-orgp .og-br', '@.cu-orgp .og-next', '@.cu-orgp', '#stage'], go:'org', tab:'qg', k:'brief' },
  { s:['@#cuMapPage .pm-map', '#stage'], go:'map', k:'map' },
  { s:['@#cuMapPage .tr-hd', '@#cuMapPage .pm-map', '#stage'], go:'map', k:'maptools' }, { s:['@#cuMapPage .tr-bio', '@#cuMapPage .pm-map', '#stage'], go:'map', k:'biomes' }, { s:['@.sp-mk', '#stage'], go:'market', k:'data' },
  { s:['@.sp-cohost .cu-ph', '#stage'], go:'company', k:'profile' },
  { s:['@.cu-tc-g[data-g="explorer"]', '@.sp-ach', '#stage'], go:'company', cotab:'ach', k:'explorer' },
  { s:['@.sp-trade', '#stage'], go:'trade', k:'sell' }, { s:['@.spx.scr', '@#cuRefPage', '#stage'], go:'refinery', k:'refinery' },
  { s:['@.cu-mp-pop'], go:'radio', k:'music' }, { s:['@.cu-mp-pop .cu-mp-mk', '@.cu-mp-pop'], go:'radio', k:'myradio' },
  { s:['@#cuArcPage', '#stage'], go:'arcade', k:'chess' },
  { s:['@.messages-btn'], go:'orders' }, { s:['#bSos'], k:'sos' }, { s:['#bSet'], k:'link' }, { s:['#ovLook'], k:'look' }, { s:['#bFmt'], k:'fmt' }, { keys:true }, { s:['#bClose'] }
];
var TOUR = {
  fr:{ skip:'Passer', next:'Suivant', go:'C\'est parti', done:'Terminer', prev:'Précédent', replay:'Revoir la visite',
    nw:{ k:'Nouveauté', hey:'Hey', one:'Du nouveau dans l\'overlay', many:'{n} nouveautés dans l\'overlay', see:'Voir', long:'ça fait longtemps !', longS:'{n} nouveautés depuis ta dernière visite.', later:'Plus tard', more:'+ {n} autres' },
    steps:[
      ['Bienvenue à bord', 'Couriers United par-dessus Star Citizen, sans Alt+Tab. Le tour prend une minute.'],
      ['Le site, en entier', 'Même menu, mêmes pages, mêmes gestes. Si tu connais le site, tu connais l\'overlay.'],
      ['Toi, en direct', 'Santé, oxygène, faim, soif. Aux commandes, ton vaisseau prend la place : coque, boucliers, carburant. Rien ne quitte ton PC.'],
      ['Tu arrives quelque part', 'L\'air, la température, le plus grand hangar, l\'autoload : la carte s\'affiche en jeu, puis s\'en va. Il faut la dernière version de l\'appli.'],
      ['Ton dashboard', 'Ta mission en cours, ou la meilleure idée du moment. Dessous, ce qui t\'attend.'],
      ['Ton organisation', 'La prochaine sortie, les jobs réservés aux tiens, qui est en ligne. Le tout sans quitter le jeu.'],
      ['L\'ordre du jour', 'Ce que ton chef ou tes officiers ont prévu, en tête du QG et sur ton dashboard. Un titre, un mot, une photo.'],
      ['La Map', 'Nyx I, Pyro et Stanton en relief. Clique sur la planète, tape /showlocation dans le chat, ou colle des coordonnées de la starmap : le sol apparaît en 3D. Clique où aller, « M\'y guider », et suis la route.'],
      ['Mesurer et enchaîner', 'La règle donne la distance entre deux points. Ajoute des lieux à ton itinéraire : la route passe d\'une étape à l\'autre, et te dit d\'abord où sauter.'],
      ['Les biomes', 'L\'interrupteur colore la planète : désert, forêt, glace… Clique un biome pour n\'allumer que lui.'],
      ['Data packages', 'Sur le Market, les bons coins des joueurs. Le vendeur valide ton paiement, et les lieux arrivent sur ta Map.'],
      ['Ton profil', 'Ta bannière et son cadre animé, tes chiffres, tes annonces et tes succès. Les autres joueurs voient la même page.'],
      ['Explorateur', 'Les lieux que tu notes font monter ton rang. 14 succès à trouver : ceux marqués d\'un losange donnent un cadre animé.'],
      ['Commerce', 'Trois routes calculées depuis ta position. Celle que tu prends reste affichée en jeu, overlay replié.'],
      ['Raffinerie', 'Le minerai, le lieu, le temps restant. Le compte à rebours reste à l\'écran et une alerte te prévient.'],
      ['La radio de bord', 'Les stations créées par les joueurs. La musique continue quand tu retournes en jeu.'],
      ['Crée ta radio', 'Ta pochette et jusqu\'à 10 morceaux. Un admin l\'écoute, puis elle passe à l\'antenne.'],
      ['Échecs Drake', 'En 1 contre 1 et en différé : chacun joue à son rythme.'],
      ['Tes messages', 'Toutes tes conversations sont ici. En jeu, un message arrive en alerte et tu réponds en un clic.'],
      ['SOS', 'À terre ? Tu dis où tu es et combien tu offres. Le premier pilote qui accepte vient te relever.'],
      ['Relie Star Citizen', 'Dans les réglages, une seule fois. L\'overlay affiche alors ton état et te propose les secours quand tu tombes.'],
      ['Ton style', 'Terminal, Néon, Matériel de bord, Rétro, ou le thème de ton organisation si elle en a un. Le site prend le même.'],
      ['Grand ou compact', 'En compact, l\'overlay se range à droite, comme un téléphone. Le jeu reste visible.'],
      ['Les raccourcis', 'Garde les mains sur le HOTAS.'],
      ['Retour au jeu', 'Cette croix, Échap ou un clic à côté. Il ne reste que la pastille.']
    ],
    keys:[['Alt+F6', 'ouvrir ou fermer'], ['Alt+M', 'tes messages'], ['Alt+J', 'prendre le dernier job alerté'], ['Échap', 'retour au jeu']] },
  en:{ skip:'Skip', next:'Next', go:'Let\'s go', done:'Finish', prev:'Back', replay:'Replay the tour',
    nw:{ k:'What\'s new', hey:'Hey', one:'Something new in the overlay', many:'{n} new things in the overlay', see:'Show me', long:'long time no see!', longS:'{n} new things since your last visit.', later:'Later', more:'+ {n} more' },
    steps:[
      ['Welcome aboard', 'Couriers United on top of Star Citizen, no Alt+Tab. The tour takes a minute.'],
      ['The whole site', 'Same menu, same pages, same moves. If you know the site, you know the overlay.'],
      ['You, live', 'Health, oxygen, food, water. At the controls, your ship takes over: hull, shields, fuel. Nothing leaves your PC.'],
      ['Arriving somewhere', 'The air, the temperature, the largest hangar, autoload: the card shows in game, then leaves. It needs the latest version of the app.'],
      ['Your dashboard', 'Your current mission, or the best idea right now. Below, what\'s waiting for you.'],
      ['Your organization', 'The next outing, the jobs reserved for your own, who is online. All without leaving the game.'],
      ['The order of the day', 'What your leader or officers have planned, at the top of the HQ and on your dashboard. A title, a few words, a photo.'],
      ['The Map', 'Nyx I, Pyro and Stanton in relief. Click the planet, type /showlocation in the chat, or paste starmap coordinates: the ground appears in 3D. Click where to go, "Guide me there", and follow the road.'],
      ['Measure and chain', 'The ruler gives the distance between two points. Add places to your route: the road goes from stop to stop, and tells you where to jump first.'],
      ['Biomes', 'The switch colors the planet: desert, forest, ice… Click a biome to light up only that one.'],
      ['Data packages', 'On the Market, players\' best spots. The seller confirms your payment, and the places land on your Map.'],
      ['Your profile', 'Your banner and its animated frame, your numbers, your listings and achievements. Other players see the same page.'],
      ['Explorer', 'The places you save raise your rank. 14 achievements to find: the ones with a diamond unlock an animated frame.'],
      ['Trade', 'Three routes computed from your location. The one you take stays on screen in game, overlay folded.'],
      ['Refinery', 'The ore, the place, the time left. The countdown stays on screen and an alert tells you when it\'s ready.'],
      ['The onboard radio', 'Stations made by players. The music keeps playing when you go back to the game.'],
      ['Create your radio', 'Your cover and up to 10 tracks. An admin listens to it, then it goes on air.'],
      ['Drake chess', '1 vs 1 by correspondence: everyone plays at their own pace.'],
      ['Your messages', 'All your conversations are here. In game, a message comes as an alert and you answer in one click.'],
      ['SOS', 'Down? Say where you are and how much you offer. The first pilot to accept comes to get you.'],
      ['Link Star Citizen', 'In settings, only once. The overlay then shows your status and offers a rescue when you go down.'],
      ['Your style', 'Terminal, Neon, Ship hardware, Retro, or your organization\'s theme if it has one. The site takes the same one.'],
      ['Large or compact', 'In compact, the overlay tucks to the right, like a phone. The game stays visible.'],
      ['Shortcuts', 'Keep your hands on the HOTAS.'],
      ['Back to the game', 'This cross, Esc, or a click outside. Only the pill stays.']
    ],
    keys:[['Alt+F6', 'open or close'], ['Alt+M', 'your messages'], ['Alt+J', 'take the last alerted job'], ['Esc', 'back to the game']] }
};
var tourOn = false, tourI = 0, tourT = null, tourNews = null, tourL = [], tourSeq = 0, tourTap = null, tourDemo = false, tourArr = false;
function tx(){ return TOUR[CFG.lang] || TOUR.en; }
/* nouveautés pas encore vues dans l'overlay (mémoire propre : le site présente les siennes de son côté) */
function newsKey(){ return 'cuo-news-seen:' + (me() || '-'); }
function newsPending(all){ return (window.CU_NEWS_PENDING ? window.CU_NEWS_PENDING(all ? null : lsGet(newsKey(), '') || null) : []).filter(function(x){ return (x.overlay || []).length; }).slice(0, all ? 5 : 99); }
/* zone d'une étape, en coordonnées de l'overlay */
function zone(sels){
  for(var i = 0; i < (sels || []).length; i++){
    var s = sels[i], inSite = s.charAt(0) === '@', w = ew(), doc = inSite ? ready && w && w.document : d, o = inSite ? engine.getBoundingClientRect() : { left:0, top:0 }, z = inSite ? o.width / engine.offsetWidth || 1 : 1; if(!doc) continue;
    var els = doc.querySelectorAll(inSite ? s.slice(1) : s);
    for(var j = 0; j < els.length; j++){ var r = els[j].getBoundingClientRect(); if(r.width < 5 || r.height < 5) continue;
      var L = r.left * z + o.left, T2 = r.top * z + o.top, R = r.right * z + o.left, B = r.bottom * z + o.top;
      if(inSite){ L = Math.max(L, o.left); T2 = Math.max(T2, o.top); R = Math.min(R, o.right); B = Math.min(B, o.bottom); if(R - L < 5 || B - T2 < 5) continue; }
      return { left:L, top:T2, right:R, bottom:B, width:R - L, height:B - T2, el:els[j] }; }
  }
  return null;
}
function tourStart(news){
  if(!live || !me()) return; toggleSet(false); tourStop();
  tourNews = news && news.length ? news : null;
  var keys = []; if(tourNews) tourNews.slice().reverse().forEach(function(x){ (x.overlay || []).forEach(function(k){ if(keys.indexOf(k) < 0) keys.push(k); }); });
  tourL = tourNews ? [-1].concat(keys.map(function(k){ return TSTEPS.findIndex(function(s){ return s.k === k; }); }).filter(function(i){ return i >= 0; })) : TSTEPS.map(function(_, i){ return i; });
  if(!API) tourL = tourL.filter(function(i){ return i < 0 || ['live', 'link', 'arrive'].indexOf(TSTEPS[i].k) < 0; });
  var box = d.createElement('div'); box.id = 'ovTour'; box.innerHTML = '<div class="spot none"></div><div class="tcard" role="dialog" aria-modal="true" aria-live="polite"></div><canvas aria-hidden="true"></canvas>'; d.body.appendChild(box);
  box.addEventListener('click', function(e){ e.stopPropagation(); var b = e.target.closest('[data-t]'); if(!b) return; var a = b.getAttribute('data-t'); if(a === 'skip') tourEnd(); else tourGo(tourI + (a === 'prev' ? -1 : 1)); });
  tourPts(box);
  tourOn = true; site(function(){ if(tourOn) tourGo(0); });
  tourT = setInterval(function(){ if(tourOn) tourPlace(); }, 300);   // suit les panneaux s'ils bougent
}
function tourKey(e){ if(['Escape', 'ArrowRight', 'ArrowLeft'].indexOf(e.key) < 0) return; e.preventDefault(); e.stopImmediatePropagation(); if(e.key === 'Escape') tourEnd(); else tourGo(tourI + (e.key === 'ArrowRight' ? 1 : -1)); }
function tourGo(i){
  if(i >= tourL.length){ tourEnd(); return; } if(i < 0) return;
  tourI = i; var seq = ++tourSeq, st = TSTEPS[tourL[i]] || {}, w = ew(), at = ''; tourTap = null;
  try{ at = st.go === 'radio' ? (w.CUMusic.panelOpen() ? 'radio' : '') : w.CU.current(); }catch(e){}
  tourMedia(st);
  if(st.go && at !== st.go){
    // le bouton du menu est « cliqué » sous les yeux du joueur, puis la page s'ouvre
    tourTap = ['@.spx.sp-nav [data-go="' + st.go + '"]', '@.spx.sp-tabbar [data-go="' + st.go + '"]'];
    tourRender(); tourPlace(); var z = zone(tourTap), open = function(){
      if(seq !== tourSeq || !tourOn) return; tourTap = null;
      try{ if(st.go !== 'radio' && w.CUMusic) w.CUMusic.panel(false); if(st.go === 'radio') w.CUMusic.panel(true, { lang:function(){ return CFG.lang; } }); else w.CU.go(st.go); w.scrollTo(0, 0); }catch(e){}
      setTimeout(function(){ if(seq === tourSeq){ tourMedia(st); tourPlace(); tourTab(st, seq); } }, 350);
    };
    if(z && w.CUKit && w.CUKit.tap) setTimeout(function(){ if(seq === tourSeq && tourOn) w.CUKit.tap(z.el).then(open, open); }, 420); else open();
    return;
  }
  if(st.go !== 'radio') try{ w.CUMusic.panel(false); }catch(e){}
  if(tourTab(st, seq)) return;
  tourRender(); tourPlace();
}
/* l'onglet de l'organisation ou de la boutique est « cliqué » lui aussi (la page peut finir de se charger après) */
function tourTab(st, seq, n){
  var w = ew(), k = st.cotab || st.tab, q = st.cotab ? '[data-cotab="' + k + '"]' : '.cu-orgp [data-ogt="' + k + '"]', tab = k && ready && w && w.document.querySelector(q);
  if(k && !tab && (n || 0) < 6) setTimeout(function(){ if(seq === tourSeq && tourOn) tourTab(st, seq, (n || 0) + 1); }, 400);
  if(!tab || tab.getAttribute('aria-pressed') === 'true' || tab.getAttribute('aria-selected') === 'true') return false;
  tourTap = ['@' + q]; tourRender(); tourPlace();
  var open = function(){ if(seq !== tourSeq || !tourOn) return; tourTap = null; try{ (st.cotab ? w.CUSp.coTab : w.CUOrg.open)(k); }catch(e){} setTimeout(function(){ if(seq !== tourSeq) return; var x = st.cotab && w.document.querySelector('.cu-tc-g[data-g="explorer"]'); if(x) x.scrollIntoView({ block:'center' }); setTimeout(function(){ if(seq === tourSeq) tourPlace(); }, x ? 120 : 0); }, 380); };
  if(w.CUKit && w.CUKit.tap) setTimeout(function(){ if(seq === tourSeq && tourOn) w.CUKit.tap(tab).then(open, open); }, 420); else open();
  return true;
}
/* Commerce se joue tout seul et la radio fait entendre un extrait, le temps de leur étape */
function tourMedia(st){
  var w = ew(), sell = st.k === 'sell'; if(window.CUMusic) window.CUMusic.preview(st.k === 'music');
  if(tourDemo !== sell && ready && w && w.CUTrade && (!sell || w.CU.current() === 'trade')){ tourDemo = sell; try{ w.CUTrade.demo(sell); }catch(e){} }
  var arr = d.querySelector('.cu-arr'); if(st.k === 'arrive'){ if(!arr && window.CUArrive && window.CUArrive.can()) window.CUArrive.show({ b:'microtech', bn:'microTech', path:['Stanton', 'microTech'] }); } else if(arr && tourArr) arr.click(); tourArr = st.k === 'arrive';
  if(st.k === 'myradio' && w) try{ var b = w.document.querySelector('.cu-mp-pop [data-mp="back"]'); if(b) b.click(); var m = w.document.querySelector('.cu-mp-pop .cu-mp-mk'); if(m) m.scrollIntoView({ block:'nearest' }); }catch(e){}
}
/* le cadre, le fil et l'emblème en nuage de points, comme la visite du site (cu-points.js) */
var tourE = null, tourR = null, tourPk = '';
function tourPts(box){
  tourE = null; tourPk = ''; if(!window.CUPts) return;
  tourE = window.CUPts.engine(box.querySelector('canvas'), { zone:function(){ return { left:0, top:0, right:innerWidth, bottom:innerHeight, width:innerWidth, height:innerHeight }; } });
}
function tourAim(r){   // r : la cible, ou rien (accueil, raccourcis)
  tourR = r; if(!tourE) return; var k = tourI + (r ? 'g' : '') + (tourTap ? 't' : ''); if(k === tourPk){ tourE.kick(); return; } tourPk = k;
  var H = window.CUPts.shape, st = TSTEPS[tourL[tourI]] || {}, c = d.querySelector('#ovTour .tcard'); c.classList.toggle('has-em', !!r);
  if(!r){ tourE.go(H.none(), { dur:500 }); return; }
  tourE.go(H.guide(function(){ return tourR || [innerWidth / 2, innerHeight / 2, 0, 0]; }, function(){ var b = c.getBoundingClientRect(), h = (c.querySelector('h3') || c).getBoundingClientRect(); return [b.left, b.top, b.width, b.height, h.left - b.left + 36, h.top - b.top + h.height / 2, 19]; }, st.k === 'sos'), { dur:1000 });
}
function tourRender(){
  var x = tx(), n = tourL.length, k = tourL[tourI], c = d.querySelector('#ovTour .tcard'), off = tourNews ? 1 : 0, last = tourI === n - 1; if(!c) return;
  if(k < 0){
    var w = x.nw, L = CFG.lang === 'en' ? 'en' : 'fr', who = nameOf(me()), many = tourNews.length > 2, list = tourNews.slice(0, 5);
    c.innerHTML = '<div class="th"><span>' + esc(w.k) + '</span></div><h3>' + esc(w.hey) + ' <em>' + esc(who) + '</em>' + (many ? ', ' + esc(w.long) : '') + '</h3><p>' + esc((many ? w.longS : tourNews.length > 1 ? w.many : w.one).replace('{n}', tourNews.length)) + '</p>' +
      (many ? '<ul>' + list.map(function(y){ return '<li>' + esc((y[L] || y.fr).t) + '</li>'; }).join('') + (tourNews.length > 5 ? '<li>' + esc(w.more.replace('{n}', tourNews.length - 5)) + '</li>' : '') + '</ul>' : list.map(function(y){ var z = y[L] || y.fr; return '<div class="tnw"><b>' + esc(z.t) + '</b><span>' + esc(z.s) + '</span></div>'; }).join('')) +
      '<div class="tf"><button type="button" class="ov-btn is-q" data-t="skip">' + esc(w.later) + '</button><button type="button" class="ov-btn is-p" data-t="next">' + esc(w.see) + '</button></div>';
  } else {
    var st = x.steps[k];
    c.innerHTML = '<div class="th"><span>' + String(tourI + 1 - off).padStart(2, '0') + ' / ' + String(n - off).padStart(2, '0') + '</span><button type="button" data-t="skip">' + esc(x.skip) + '</button></div><h3>' + esc(st[0]) + '</h3><p>' + esc(st[1]) + '</p>' +
      (TSTEPS[k].keys ? '<dl>' + x.keys.map(function(q){ return '<div><dt>' + q[0].split('+').map(function(p){ return '<kbd>' + esc(p) + '</kbd>'; }).join('') + '</dt><dd>' + esc(q[1]) + '</dd></div>'; }).join('') + '</dl>' : '') +
      '<div class="tf"><u><s style="transform:scaleX(' + ((tourI + 1 - off) / (n - off)).toFixed(3) + ')"></s></u>' + (tourI > off ? '<button type="button" class="ov-btn is-ic" data-t="prev" aria-label="' + esc(x.prev) + '">' + ic('back') + '</button>' : '') +
      '<button type="button" class="ov-btn is-p" data-t="next">' + esc(tourI === 0 ? x.go : last ? x.done : x.next) + '</button></div>';
  }
  c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); try{ c.querySelector('.is-p').focus({ preventScroll:true }); }catch(e){}
}
function tourPlace(){
  var box = $('ovTour'); if(!box) return;
  var spot = box.querySelector('.spot'), c = box.querySelector('.tcard'), st = TSTEPS[tourL[tourI]] || {}, r = zone(tourTap || st.s), W = innerWidth, H = innerHeight, cw = c.offsetWidth, ch = c.offsetHeight, con = $('con').getBoundingClientRect(), x, y, P = 6, G = 16;
  spot.classList.toggle('none', !r); tourAim(r ? [Math.max(4, r.left - P), Math.max(4, r.top - P), Math.min(W - 4, r.right + P) - Math.max(4, r.left - P), Math.min(H - 4, r.bottom + P) - Math.max(4, r.top - P)] : null);
  if(!r){ x = con.left + (con.width - cw) / 2; y = con.top + (con.height - ch) / 2.2; }
  else {
    spot.style.transform = 'translate(' + (r.left - P) + 'px,' + (r.top - P) + 'px)'; spot.style.width = (r.width + P * 2) + 'px'; spot.style.height = (r.height + P * 2) + 'px';
    if(r.right + G + cw < W - 8){ x = r.right + G; y = r.top; } else if(r.bottom + G + ch < H - 8){ x = r.right - cw; y = r.bottom + G; }
    else if(r.left - G - cw > 8){ x = r.left - G - cw; y = r.top; } else if(r.top - G - ch > 8){ x = r.left + (r.width - cw) / 2; y = r.top - G - ch; } else { x = r.right - cw - 24; y = r.bottom - ch - 24; }
  }
  c.style.left = Math.round(Math.max(8, Math.min(W - cw - 8, x))) + 'px'; c.style.top = Math.round(Math.max(8, Math.min(H - ch - 8, y))) + 'px';
}
function tourStop(){ if(!tourOn) return; tourOn = false; clearInterval(tourT); tourSeq++; tourTap = null; tourMedia({}); if(tourE){ tourE.stop(); tourE = null; } var b = $('ovTour'); if(b) b.remove(); }
function tourEnd(){
  if(!tourNews) lsSet('cuo-tour', 'done'); var top = (window.CU_NEWS || [])[0]; if(top) lsSet(newsKey(), top.id);
  tourStop(); tourNews = null; site(function(w){ try{ w.CUMusic.panel(false); w.CU.go('orders'); }catch(e){} });
}
var tourLater = 0;
function tourMaybe(){
  setTimeout(function(){
    if(!live || !me() || tourOn || (window.CURescue && window.CURescue.isOpen())) return;
    var fw = ew(); if(fw && fw.CUStart && fw.CUStart.pending()){ clearTimeout(tourLater); tourLater = setTimeout(tourMaybe, 1200); return; }   // la première connexion (dans le site) passe d'abord
    if(lsGet('cuo-tour', '') !== 'done') tourStart(); else { var nw = newsPending(); if(nw.length) tourStart(nw); }   // ensuite, seulement les nouveautés pas encore vues
  }, 700);
}

/* ------------------------------------------------------------------ cycle de vie */
var busy = false;
async function refresh(){
  if(!me() || busy) return; busy = true;
  try{ await Promise.all([loadJobs(), loadRuns(), loadUnread(), loadCareer()]); renderDock(); }finally{ busy = false; }
}
async function start(session){
  S.me = session ? session.user : null;
  if(!S.me){
    [chan, pres].forEach(function(c){ if(c) try{ sb.removeChannel(c); }catch(e){} }); chan = pres = null; onlineIds = {}; S.seen = null; S.unread = S.runs = 0; S.jobs = []; S.takes = {};
    unload(); boot(false); paintAll(); liveShow(); return;
  }
  var p = await safe(sb.from('profiles').select('*').eq('id', S.me.id).maybeSingle());
  S.prof = p.data || null; if(S.prof) S.people[S.prof.id] = S.prof;
  if(API) safe(sb.rpc('overlay_ping'));   // statistiques de la console : joueurs qui utilisent l'overlay
  modules(); subscribe(); subscribePresence(); paintAll(); liveShow();
  if(live){ load(); tourMaybe(); }
  await refresh();
}
function modules(){
  if(modules.done) return; modules.done = true; var lang = function(){ return CFG.lang; }, host = function(){ return $('stage'); };
  if(window.CURescue) window.CURescue.init({ sb:sb, overlay:true, me:me, lang:lang, host:host, pillHost:$('ovStack'), hotkey:API ? 'Alt+J' : '',
    who:function(id){ return people([id]).then(function(){ return nameOf(id); }); }, online:function(){ return Object.keys(onlineIds).length; }, toast:toast,
    alert:function(o){ if(o.job) S.lastJob = o.job; return show(o); }, chat:openThread, see:function(j){ openJob(j.id); }, muted:function(){ return false; }, play:play,
    badge:function(v, ok){ $('bSos').classList.toggle('is-live', v); $('bSos').classList.toggle('is-ok', !!ok); }, folded:function(){ return !live; }, unfold:openTerminal,
    changed:function(j, mine){ var o = findJob(j.id); if(o) Object.assign(o, j); else if(j.status === 'open' || j.status === 'full') S.jobs.unshift(j); renderDock(); if(mine) loadJobs().then(renderDock); var w = ew(); if(ready && w) try{ w.CUJobs.merge(j, mine); }catch(e){} } });
  if(window.CUSafety) window.CUSafety.init({ sb:sb, me:me, lang:lang, toast:toast, openProfile:function(){} });
  if(window.CURadio) window.CURadio.init({ sb:sb, lang:lang, toast:toast, onCreate:function(){ openTerminal(); site(function(w){ w.CURadio.editor(); }); } });
}
if(window.CURefinery) window.CURefinery.init({ sb:sb, lang:function(){ return CFG.lang; }, toast:toast, pillHost:$('ovStack'), onReady:function(){ if(!live) play('ach'); }, onOpen:function(){ go('refinery'); } });
/* lien avec le jeu et état en direct : indépendants de la connexion au site */
var STORE = 'https://apps.microsoft.com/detail/9P38WKDVHFBH?mode=direct';
if(window.CULive) window.CULive.init({ api:API, lang:function(){ return CFG.lang; }, deck:$('deck'), mini:$('mini'), link:function(){ window.CUGameLink.open(); }, store:function(){ openExternal(STORE); } });
if(window.CUArrive) window.CUArrive.init({ api:API, lang:function(){ return CFG.lang; }, box:function(){ return live && $('ovToasts') || $('nts'); }, on:function(){ return CFG.arr; }, sound:function(){ play('arr'); }, changed:function(){ if(window.CULive) window.CULive.paint(); if(window.CUGameLink) window.CUGameLink.repaint(); } });
if(window.CUGuide) window.CUGuide.init({ api:API, sb:sb, mesure:function(){ return !!CFG.gps; }, route:function(){ return CFG.road; }, shape:pushRects, lang:function(){ return CFG.lang; }, box:d.body, fold:function(){ if(live) release(); }, unfold:openTerminal, toast:toast, sound:function(){ play('arr'); }, tick:function(){ play('comms'); },
  old:function(m){ show({ kind:'alert', k:t().upd.b, title:m, ms:15000, inLive:true, buttons:[{ label:'Microsoft Store', primary:true, fn:function(){ openExternal(STORE); } }] }); }, changed:function(){ paintGuide(); pushRects(); } });
function paintGuide(){ var b = $('bGd'), on = window.CUGuide && window.CUGuide.on(); b.hidden = !on; b.title = (CFG.lang === 'en' ? 'Stop guidance' : 'Arrêter le guidage') + (on ? ' : ' + window.CUGuide.name() : ''); b.setAttribute('aria-label', b.title); }
if(window.CUGameLink) window.CUGameLink.init({ api:API, lang:function(){ return CFG.lang; }, host:function(){ return $('stage'); }, open:openExternal, toast:toast,
  event:function(ev, loc){ if(me()) window.CURescue.game(ev, loc); }, place:function(loc){ if(modules.done) window.CURescue.place(loc); }, changed:function(){ if(!$('setp').hidden) paintSet(); renderDock(); } });
var started;
sb.auth.onAuthStateChange(function(ev, session){ var uid = session && session.user ? session.user.id : null; if(uid === started) return; started = uid; setTimeout(function(){ start(session); }, 0); });
/* requêtes de fond : chacune est une ligne de log Supabase et l'overlay tourne des heures à côté du jeu. Le temps réel fait le travail,
   ceci n'est qu'un filet : jobs toutes les 15 min replié (rattrapé à l'ouverture), toutes les 5 min ouvert (le site a les siennes) */
var lastBg = Date.now();
setInterval(function(){ if(!live) ensureLive(); if(Date.now() - lastBg > (live ? 300000 : 900000)){ lastBg = Date.now(); refresh(); } }, 60000);

/* nouvelle version en ligne : repliée et rien en cours, elle s'installe seule ; sinon bouton « Mise à jour » */
var sig0 = null, updReady = false, updAt = 0;
async function sigNow(){ try{ var r = await fetch(location.pathname + '?v=' + Date.now(), { cache:'no-store' }); if(!r.ok) return null; var tx = await r.text(), h = 0; for(var i = 0; i < tx.length; i++) h = (h * 31 + tx.charCodeAt(i)) | 0; return h; }catch(e){ return null; } }
sigNow().then(function(s){ sig0 = s; });
async function checkUpd(){
  if(updReady || Date.now() - updAt < 60000) return; updAt = Date.now();
  var s = await sigNow(); if(s === null || sig0 === null || s === sig0) return;
  if(!live && !(window.CUMusic && window.CUMusic.playing()) && !(window.CUGuide && (window.CUGuide.on() || window.CUGuide.waiting()))){ updateNow(); return; }
  updReady = true; paintBar(); if(!$('setp').hidden) paintSet();
}
setInterval(checkUpd, 5 * 60000);
/* on replie d'abord la fenêtre (l'appli Windows garde le même état que la page), puis on la rouvre au même endroit, et la radio reprend */
function updateNow(){
  lsSet('cuo-updated', '1'); keepPage(); if(live) lsSet('cuo-reopen', '1');
  if(window.CUMusic && window.CUMusic.playing()) lsSet('cuo-music-on', '1');
  if(API && live) try{ API.mode(false); }catch(e){}
  setTimeout(function(){ location.reload(); }, 200);
}
paintAll();
if(API && API.ready) try{ API.ready(); }catch(e){}
(function(){
  var ro = lsGet('cuo-reopen', ''), mo = lsGet('cuo-music-on', '') === '1', up = lsGet('cuo-updated', '') === '1'; ['cuo-reopen', 'cuo-music-on', 'cuo-updated'].forEach(function(k){ lsSet(k, ''); });
  if(up) setTimeout(function(){ show({ kind:'ok', small:true, text:t().newVersion, ms:4000, silent:true, inLive:true }); }, 1500);
  if(ro) setTimeout(openTerminal, 700);
  if(mo) setTimeout(function(){ if(window.CUMusic && !window.CUMusic.playing()) window.CUMusic.toggle(); }, 2500);
})();
window.CUOverlay = { loadCareer:loadCareer, tour:function(){ tourStart(); }, news:function(){ var n = newsPending(true); if(n.length) tourStart(n); } };
})();
