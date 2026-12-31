/* =====================================================================
   COURIERS UNITED · Sons et notifications dans la DA « Terminal »
   - Sons synthétisés en direct (Web Audio) : un son par type d'événement
     (message, échange, commande, livraison à prendre, job, alerte). Plus de fichiers mp3.
     Le réglage existant (on/off + volume) est conservé.
   - Notifications à l'écran : quand une notification arrive (message, demande d'achat,
     job, livraison…), une carte HUD apparaît en haut à droite avec son contenu ; un clic
     ouvre directement le bon écran (la conversation, le job, la livraison…).
   - Les petits messages de confirmation (toastShow) utilisent la même pile de cartes.
   - Le nombre de notifications non lues s'affiche dans le titre de l'onglet : « (3) Couriers United ».
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var $ = function(id){ return d.getElementById(id); };
  function L(){ return window.CU ? window.CU.lang() : 'fr'; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------ sons (Web Audio) */
  var ac = null, master = null;
  function audio(){
    if(ac) return ac;
    var A = window.AudioContext || window.webkitAudioContext; if(!A) return null;
    try{ ac = new A(); master = ac.createGain(); master.connect(ac.destination); }catch(e){ ac = null; }
    return ac;
  }
  // les navigateurs n'autorisent le son qu'après une première interaction : on prépare le contexte à ce moment-là
  ['pointerdown','keydown'].forEach(function(ev){ d.addEventListener(ev, function(){ var a = audio(); if(a && a.state === 'suspended') a.resume(); }, { passive:true }); });
  function vol(){ var v = 60; try{ v = notifVolume; }catch(e){} return Math.max(0, Math.min(100, v)) / 100; }
  // une note : forme d'onde, fréquence (avec glissé optionnel), début, durée, volume, filtre
  function note(o){
    var a = ac, t0 = a.currentTime + (o.at || 0), du = o.dur || .08;
    var os = a.createOscillator(), g = a.createGain(), out = g;
    os.type = o.type || 'sine';
    os.frequency.setValueAtTime(o.f, t0);
    if(o.to) os.frequency.exponentialRampToValueAtTime(o.to, t0 + du);
    var pk = (o.g || .3) * vol();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(pk, .0002), t0 + Math.min(.012, du / 3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + du);
    os.connect(g);
    if(o.lp){ var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; g.connect(f); out = f; }
    out.connect(master);
    os.start(t0); os.stop(t0 + du + .02);
  }
  function tick(at, g){
    var a = ac, n = Math.floor(a.sampleRate * .018), b = a.createBuffer(1, n, a.sampleRate), ch = b.getChannelData(0);
    for(var i = 0; i < n; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = a.createBufferSource(), hp = a.createBiquadFilter(), gg = a.createGain();
    s.buffer = b; hp.type = 'highpass'; hp.frequency.value = 3500; gg.gain.value = (g || .12) * vol();
    s.connect(hp); hp.connect(gg); gg.connect(master); s.start(a.currentTime + (at || 0));
  }
  var SOUNDS = {
    // message : deux bips de transmission
    comms:function(){ tick(0, .1); note({ type:'triangle', f:1480, dur:.06, g:.28 }); note({ type:'triangle', f:1975, at:.085, dur:.09, g:.24 }); },
    // échange (achat, offre, blueprint) : glissé montant + confirmation
    trade:function(){ note({ type:'sine', f:880, to:1320, dur:.09, g:.3 }); note({ type:'sine', f:1320, at:.1, dur:.12, g:.22 }); tick(.1, .06); },
    // commande / livraison : deux notes « cargo »
    order:function(){ note({ type:'square', f:330, dur:.09, g:.16, lp:1400 }); note({ type:'square', f:495, at:.1, dur:.14, g:.14, lp:1400 }); },
    // nouvelle course pour coursier : ping radar + écho
    courier:function(){ note({ type:'sine', f:1046, to:784, dur:.38, g:.34 }); note({ type:'sine', f:1046, to:784, at:.42, dur:.38, g:.12 }); },
    // job / event : arpège « mission »
    job:function(){ [523, 784, 1046].forEach(function(f, i){ note({ type:'sawtooth', f:f, at:i * .075, dur:.1, g:.12, lp:2200 }); }); note({ type:'triangle', f:1568, at:.23, dur:.16, g:.12 }); },
    // alerte : double bourdonnement grave
    // pilote à terre : trois appels montants, puis une réponse grave
    sos:function(){ [0, .2, .4].forEach(function(at){ note({ type:'triangle', f:740, to:988, at:at, dur:.13, g:.3 }); }); note({ type:'square', f:247, at:.62, dur:.22, g:.12, lp:900 }); },
    alert:function(){ note({ type:'square', f:196, dur:.12, g:.16, lp:900 }); note({ type:'square', f:196, at:.18, dur:.16, g:.16, lp:900 }); },
    // confirmation discrète (interface)
    ok:function(){ note({ type:'sine', f:1568, dur:.05, g:.12 }); }
  };
  var CAT = {
    direct_message:'comms', client_marketplace:'trade', data_pack:'trade', seller_marketplace:'trade', client_resource_offer:'trade', seller_resource_offer:'trade',
    client_blueprint_request:'trade', seller_blueprint_request:'trade', client_orders:'order', courier_pending:'courier', jobs:'job',
    client_order_removed:'alert', chess:'courier', radio_ok:'courier', radio_ko:'alert', radio_pending:'job', org_request:'job', org_in:'courier'
  };
  // Plusieurs onglets du site ouverts : un seul joue le son (le premier visible), pas tous en même temps.
  function claim(kind){
    try{
      var k = 'cu-snd-' + kind, now = Date.now(), last = +localStorage.getItem(k) || 0;
      if(now - last < 2500) return false;
      localStorage.setItem(k, String(now)); return true;
    }catch(e){ return true; }
  }
  function play(kind, force){
    if(window.cuOverlayMuted && !force) return;   // site affiché dans l'overlay en jeu, fenêtre fermée : l'overlay gère les alertes
    if(window.cuOverlayActive && !force && !d.documentElement.classList.contains('cu-ovengine')) return;   // l'overlay tourne sur le PC de ce joueur : c'est lui qui sonne, pas le site
    var on = true; try{ on = notifSoundEnabled; }catch(e){}
    if(!on && !force) return;
    if(!force){
      // un onglet caché laisse une petite avance aux onglets visibles
      if(d.hidden){ setTimeout(function(){ if(claim(kind)) play(kind, 'ok'); }, 250); return; }
      if(!claim(kind)) return;
    }
    var a = audio(); if(!a || !SOUNDS[kind]) return;
    try{ if(a.state === 'suspended') a.resume(); master.gain.value = 1; SOUNDS[kind](); }catch(e){ console.warn('son', e); }
  }

  /* ------------------------------------------------------------------ cartes de notification */
  var IC = {
    comms:'<path d="M4 5h16v11H9l-5 4z"/><path d="M8 10h8M8 13h5"/>',
    trade:'<path d="M3.5 12.2V3.5h8.7l8.3 8.3-8.7 8.7z"/><path d="M8 8h.01"/>',
    order:'<path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="m3.5 7.5 8.5 4.5 8.5-4.5M12 12v9"/>',
    courier:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/><path d="M12 12 17.5 6.5"/>',
    job:'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
    alert:'<path d="M12 3 22 20H2z"/><path d="M12 10v4M12 17v.01"/>',
    ok:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    sos:'<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
    err:'<path d="M6 6l12 12M18 6 6 18"/>'
  };
  var KICK = {
    fr:{ comms:'Transmission entrante', trade:'Marché', order:'Commande', courier:'Contrat coursier', job:'Jobs', alert:'Alerte', ok:'Confirmé', err:'Erreur' },
    en:{ comms:'Incoming transmission', trade:'Market', order:'Order', courier:'Courier contract', job:'Jobs', alert:'Alert', ok:'Confirmed', err:'Error' }
  };
  var stack = null;
  function ensureStack(){
    if(stack && stack.isConnected) return stack;
    stack = d.createElement('div'); stack.id = 'cuNotifs'; stack.className = 'cu-notifs'; stack.setAttribute('aria-live', 'polite');
    d.body.appendChild(stack);
    return stack;
  }
  function show(o){
    var st = ensureStack(), kind = o.kind || 'comms', ms = o.ms || 6500;
    var el = d.createElement('div');
    el.className = 'cu-nt k-' + kind + (o.action ? ' is-link' : '') + (o.small ? ' is-small' : '');
    var kn = o.job && window.CULook && CULook.kin && CULook.kin(o.job); if(kn){ el.classList.add('is-org'); el.style.cssText = kn.css; }   // job de mon organisation : ses couleurs
    el.setAttribute('role', o.kind === 'err' ? 'alert' : 'status');
    el.style.setProperty('--life', ms + 'ms');
    el.innerHTML = '<span class="cu-nt-ic' + (o.medal ? ' is-md">' + o.medal : '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="square">' + (IC[kind] || IC.comms) + '</svg>') + '</span>' +
      '<div class="cu-nt-b">' + (o.small ? '' : '<div class="cu-nt-k">' + esc(o.kicker || o.k || KICK[L()][kind] || '') + (kn ? kn.html : '') + '</div>') +
      (o.title ? '<div class="cu-nt-t">' + esc(o.title) + '</div>' : '') + (o.text ? '<div class="cu-nt-x">' + esc(o.text) + '</div>' : '') +
      (o.buttons && o.buttons.length ? '<div class="cu-nt-a">' + o.buttons.map(function(b, i){ return '<button type="button" class="' + (b.primary ? 'btn-primary' : 'btn-secondary') + ' btn-sm" data-i="' + i + '">' + esc(b.label) + '</button>'; }).join('') + '</div>' : '') + '</div>' +
      '<button type="button" class="cu-nt-close" aria-label="' + (L() === 'en' ? 'Close' : 'Fermer') + '">✕</button><i class="cu-nt-life"></i>';
    var gone = false, timer = null, left = ms, startAt = 0;
    var close = function(){ if(gone) return; gone = true; clearTimeout(timer); el.classList.add('out'); setTimeout(function(){ el.remove(); }, reduced ? 0 : 220); };
    var run = function(){ startAt = Date.now(); timer = setTimeout(close, left); };
    el.addEventListener('mouseenter', function(){ clearTimeout(timer); left -= Date.now() - startAt; el.classList.add('hold'); });
    el.addEventListener('mouseleave', function(){ el.classList.remove('hold'); run(); });
    el.addEventListener('click', function(e){
      if(e.target.closest('.cu-nt-close')){ close(); return; }
      var bi = e.target.closest('[data-i]'); if(bi){ var bt = o.buttons[+bi.getAttribute('data-i')]; close(); if(bt && bt.fn) bt.fn(); return; }
      if(o.action){ close(); try{ o.action(); }catch(err){ console.error(err); } }
    });
    st.insertBefore(el, st.firstChild);
    // 4 cartes maximum à l'écran
    var all = st.querySelectorAll('.cu-nt:not(.out)');
    for(var i = 4; i < all.length; i++) all[i].remove();
    run();
    return close;
  }

  /* ------------------------------------------------------------------ que dit une notification ? */
  var TXT = {
    fr:{
      msgFrom:'Message de {n}', jobAcc:'a accepté ton job', upv:'t\'a envoyé un upvote ▲', see:'Ouvrir',
      seller_marketplace:['Nouvelle demande d\'achat', 'Un joueur veut acheter un de tes objets.'],
      client_marketplace:['Réponse du vendeur', 'Ta demande d\'achat a avancé.'],
      data_pack:['Données reçues', 'Tes nouveaux lieux arrivent sur ta Map.'],
      client_resource_offer:['Nouvelle offre', 'Un vendeur propose ton objet recherché.'],
      seller_resource_offer:['Ton offre a évolué', 'Du nouveau sur un objet recherché.'],
      seller_blueprint_request:['Demande de craft', 'Un joueur veut un de tes blueprints.'],
      client_blueprint_request:['Ta demande de craft', 'Le crafteur t\'a répondu.'],
      client_orders:['Ta commande', 'Le statut de ta livraison a changé.'],
      courier_pending:['Nouvelle livraison', 'Une commande attend un coursier.'],
      jobs:['Jobs', 'Du nouveau sur un de tes jobs.'],
      chess:['Échecs', 'Du nouveau dans une partie : c\'est peut-être à toi de jouer.'],
      client_order_removed:['Commande retirée', 'Un administrateur a retiré une de tes commandes.'],
      crew_expired:['Ta dispo a expiré', 'Tu joues encore ? Clique ici pour te remettre dispo.'],
      radio_ok:['Ta radio est à l\'antenne', 'Elle est dans la liste des stations de tous les joueurs.'],
      radio_ko:['Ta radio a été refusée', 'Ouvre « Ma radio » pour voir le motif et la corriger.'],
      radio_pending:['Radio à valider', 'Un joueur a envoyé sa radio : écoute-la dans la console de gestion.'],
      org_request:['Organisation', 'Un joueur veut entrer dans ton organisation.'],
      org_in:['Bienvenue', 'Tu fais maintenant partie d\'une organisation.'],
      other:['Notification', 'Du nouveau sur Couriers United.']
    },
    en:{
      msgFrom:'Message from {n}', jobAcc:'accepted your job', upv:'sent you an upvote ▲', see:'Open',
      seller_marketplace:['New purchase request', 'A player wants to buy one of your items.'],
      client_marketplace:['Seller replied', 'Your purchase request moved forward.'],
      data_pack:['Data received', 'Your new places are landing on your Map.'],
      client_resource_offer:['New offer', 'A seller offers your wanted item.'],
      seller_resource_offer:['Your offer changed', 'News about a wanted item.'],
      seller_blueprint_request:['Craft request', 'A player wants one of your blueprints.'],
      client_blueprint_request:['Your craft request', 'The crafter answered you.'],
      client_orders:['Your order', 'Your delivery status changed.'],
      courier_pending:['New delivery', 'An order is waiting for a courier.'],
      jobs:['Jobs', 'News about one of your jobs.'],
      chess:['Chess', 'News in one of your games: it may be your move.'],
      client_order_removed:['Order removed', 'An administrator removed one of your orders.'],
      crew_expired:['Your availability expired', 'Still playing? Click here to be available again.'],
      radio_ok:['Your radio is on air', 'It\'s in every player\'s station list.'],
      radio_ko:['Your radio was declined', 'Open "My radio" to see the reason and fix it.'],
      radio_pending:['Radio to review', 'A player sent their radio: listen to it in the admin console.'],
      org_request:['Organization', 'A player wants to join your organization.'],
      org_in:['Welcome', 'You\'re now part of an organization.'],
      other:['Notification', 'News on Couriers United.']
    }
  };
  function chatOpenWith(id){
    try{
      if(currentMsgThreadPartnerId !== id) return false;
      var p = $('messagesPanel'), mm = $('view-messages-mobile');
      return !!((p && !p.hidden) || (mm && !mm.hidden));
    }catch(e){ return false; }
  }
  async function onNotif(n){
    if(window.cuOverlayMuted) return;
    var cat = n.category, t = TXT[L()];
    if(cat === 'client_new_listing') return;            // trop fréquent : la pastille suffit
    var kind = CAT[cat] || 'comms';
    if(cat === 'direct_message'){
      var m = null, who = '';
      try{ var r = await sb.from('direct_messages').select('sender_id,content').eq('id', n.ref_id).maybeSingle(); m = r && r.data; }catch(e){}
      if(!m) return show({ kind:kind, title:t.other[0], text:t.other[1], action:function(){ try{ openMessagesPanel(); }catch(e){} } });
      if(chatOpenWith(m.sender_id)) return;                // la conversation est déjà sous les yeux
      try{ var p = await sb.from('profiles').select('rsi_handle,discord_username').eq('id', m.sender_id).maybeSingle(); who = p && p.data ? (p.data.rsi_handle || p.data.discord_username) : ''; }catch(e){}
      var c = m.content || '', text = c;
      if(c.indexOf('::job::') === 0){ try{ var j = JSON.parse(c.slice(7)); if(j.c === 'rescue') return; text = t.jobAcc + ' : ' + (j.t || ''); kind = 'job'; }catch(e){} }
      else { try{ if(parseUpvoteContent(c)) text = t.upv; }catch(e){} try{ if(parseBpRequestContent(c)) text = t.seller_blueprint_request[1]; }catch(e){} }
      return show({ kind:kind, title:t.msgFrom.replace('{n}', who || '—'), text:text.length > 110 ? text.slice(0, 107) + '…' : text,
        action:function(){ try{ openMsgThreadWithUser(m.sender_id); }catch(e){} } });
    }
    var tx = t[cat] || t.other, title = tx[0], text = tx[1], action = null;
    if(cat === 'jobs'){
      try{ var jr = await sb.from('jobs').select('title,category').eq('id', n.ref_id).maybeSingle(); if(jr && jr.data && jr.data.category === 'rescue') return; if(jr && jr.data) text = jr.data.title; }catch(e){}
      action = function(){ if(window.CUJobs) window.CUJobs.link(n.ref_id); };
    }
    else if(cat === 'chess'){
      // partie ouverte sous les yeux : elle se met à jour toute seule, pas de carte
      if(window.CUChess && window.CUChess.watching(n.ref_id)){ window.CUChess.ping(n.ref_id); return; }
      if(window.CUChess) window.CUChess.ping(n.ref_id);
      kind = 'job'; action = function(){ if(window.CUArcade && window.CUArcade.chess) window.CUArcade.chess(n.ref_id); };
    }
    else if(cat === 'crew_expired'){ kind = 'job'; action = function(){ if(window.CUCrew) window.CUCrew.resume(); }; return show({ kind:kind, title:title, text:text, action:action, ms:300000 }); }
    else if(cat === 'radio_ok' || cat === 'radio_ko'){ action = function(){ if(window.CURadio) window.CURadio.editor(); }; }
    else if(cat === 'radio_pending') action = function(){ if(window.CURadio) window.CURadio.review(); };
    else if(cat === 'org_request' || cat === 'org_in'){ if(window.CUOrg) window.CUOrg.load(); action = function(){ if(window.CUOrg) window.CUOrg.open(cat === 'org_request' ? 'mem' : 'qg'); }; }
    else if(cat === 'data_pack'){ action = function(){ if(window.CUPack) window.CUPack.arrive(true); }; try{ msgRefreshAfterAction(); }catch(e){} if(window.CUPack && window.CUPack.arrive()) return; }   // page libre : la scène parle d'elle-même
    else if(cat === 'courier_pending') action = function(){ if(window.CUJobs) window.CUJobs.courier(); };
    else if(cat === 'client_orders' || cat === 'client_order_removed') action = function(){ window.CU.go('orders'); };
    else if(/marketplace|resource_offer|blueprint_request/.test(cat)) action = function(){ try{ if(isMobileMsgUI()) openMobileMessages(); else openMessagesPanel(); }catch(e){} };
    show({ kind:kind, title:title, text:text, action:action });
  }

  var chan = null, chanFor = null;
  function subscribe(){
    var uid = me();
    if(uid === chanFor) return;
    if(chan){ try{ sb.removeChannel(chan); }catch(e){} chan = null; }
    chanFor = uid;
    if(!uid || typeof sb === 'undefined') return;
    try{
      chan = sb.channel('cu-notify-' + uid)
        .on('postgres_changes', { event:'INSERT', schema:'public', table:'notifications', filter:'user_id=eq.' + uid }, function(p){ if(p && p.new) onNotif(p.new); titleSoon(); })
        .subscribe();
    }catch(e){ console.warn('notify', e); }
  }

  /* ------------------------------------------------------------------ titre de l'onglet : (3) Couriers United */
  var baseTitle = d.title, tt = 0;
  function titleSoon(){ clearTimeout(tt); tt = setTimeout(titleCount, 500); }
  function titleSet(n){ d.title = (n ? '(' + (n > 99 ? '99+' : n) + ') ' : '') + baseTitle; }
  // compteurs déjà chargés par refreshNotifBadges (window.CU_UNREAD) : on s'en sert au lieu d'une requête de plus
  function titleFromCache(){
    var u = window.CU_UNREAD; if(!u || Date.now() - u.at > 5000) return false;
    var n = 0; Object.keys(u.cnt).forEach(function(k){ if(k !== 'client_new_listing') n += u.cnt[k]; }); titleSet(n); return true;
  }
  async function titleCount(){
    var uid = me();
    if(!uid){ d.title = baseTitle; return; }
    if(titleFromCache()) return;
    try{
      var r = await sb.from('notifications').select('id', { count:'exact', head:true }).eq('user_id', uid).eq('read', false).neq('category', 'client_new_listing');
      var n = (r && typeof r.count === 'number') ? r.count : 0;
      d.title = (n ? '(' + (n > 99 ? '99+' : n) + ') ' : '') + baseTitle;
    }catch(e){}
  }

  /* ------------------------------------------------------------------ réglages : tester chaque son */
  var TEST = { fr:{ comms:'Message', trade:'Échange', order:'Commande', courier:'Livraison', job:'Job', alert:'Alerte', lbl:'Écouter les sons' },
               en:{ comms:'Message', trade:'Trade', order:'Order', courier:'Delivery', job:'Job', alert:'Alert', lbl:'Listen to the sounds' } };
  function settingsTests(){
    var pv = $('panelSoundPreviewBtn'); if(!pv) return;
    var box = $('cuSndTests');
    if(!box){
      box = d.createElement('div'); box.id = 'cuSndTests'; box.className = 'cu-snd-tests';
      pv.parentNode.insertBefore(box, pv.nextSibling);
      box.addEventListener('click', function(e){ var b = e.target.closest('[data-snd]'); if(b){ e.stopPropagation(); play(b.getAttribute('data-snd'), true); } });
      pv.hidden = true;
    }
    var t = TEST[L()];
    var html = '<div class="row-label">' + esc(t.lbl) + '</div><div class="cu-snd-grid">' + ['comms','trade','order','courier','job','alert'].map(function(k){
      return '<button type="button" class="cu-snd" data-snd="' + k + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7">' + IC[k] + '</svg>' + esc(t[k]) + '</button>';
    }).join('') + '</div>';
    if(box.__h !== html){ box.innerHTML = html; box.__h = html; }
  }

  /* ------------------------------------------------------------------ nouvelle version du site : proposer de recharger */
  // Un onglet resté ouvert garde l'ancienne version (anciens sons, anciens écrans) : on le signale.
  var VTXT = { fr:['Nouvelle version du site', 'Recharge la page pour profiter des dernières nouveautés.'], en:['New version of the site', 'Reload the page to get the latest changes.'] };
  function assetSig(html){ return (html.match(/\/cu-[a-z]+\.(?:js|css)\?v=\d+/g) || []).sort().join('|'); }
  // signature de la page CHARGÉE : calculée une fois le HTML entièrement lu (sinon les scripts placés après
  // ce fichier manquaient, la page se croyait toujours périmée et se rechargeait au hasard)
  var mySig = null, warned = false, pending = false, pendingAt = 0, hiddenAt = 0;
  // Une nouvelle version est appliquée sans déranger : rechargement silencieux seulement quand l'onglet
  // est en arrière-plan. Sinon, la carte « Recharge » apparaît au bout de 30 minutes.
  function busyNow(){
    var a = d.activeElement;
    if(a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable)) return true;
    return !!d.querySelector('#cuJobModal, .cu-crew-ov, .cu-tour, .modal-overlay:not([hidden]), #view-create:not([hidden]), [id^="view-seller-create"]:not([hidden]), #messagesPanel:not([hidden])');
  }
  function applyNow(){ if(pending && !busyNow()){ try{ sessionStorage.setItem('cu-upd-scroll', String(window.scrollY)); }catch(e){} location.reload(); return true; } return false; }
  async function checkVersion(){
    if(warned || pending) return;
    if(!mySig){ if(d.readyState === 'loading') return; mySig = assetSig(d.documentElement.innerHTML); }
    if(d.documentElement.classList.contains('cu-ovengine')) return;   // dans l'overlay, c'est l'overlay qui gère ses mises à jour
    try{
      var r = await fetch('/?cuv=' + Date.now(), { cache:'no-store' }); if(!r.ok) return;
      var sig = assetSig(await r.text());
      if(sig && mySig && sig !== mySig){ pending = true; pendingAt = Date.now(); if(d.hidden) hiddenAt = hiddenAt || Date.now(); }
    }catch(e){}
  }
  setInterval(function(){
    if(!pending || warned) return;
    if(d.hidden && hiddenAt && Date.now() - hiddenAt > 30000){ applyNow(); return; }   // onglet en arrière-plan : on recharge sans rien dire
    if(Date.now() - pendingAt > 30 * 60000){ warned = true; show({ kind:'alert', kicker:'Update', title:VTXT[L()][0], text:VTXT[L()][1], ms:600000, action:function(){ location.reload(); } }); }
  }, 10000);
  d.addEventListener('visibilitychange', function(){ hiddenAt = d.hidden ? Date.now() : 0; });
  // changement de page dans le site : moment idéal pour passer à la nouvelle version
  try{ var gk = sessionStorage.getItem('cu-upd-go'); if(gk){ sessionStorage.removeItem('cu-upd-go'); (function back(n){ if(window.CU && window.CU.go && d.getElementById('cuNav')){ setTimeout(function(){ try{ window.CU.go(gk); }catch(e){} }, 300); } else if(n < 60) setTimeout(function(){ back(n + 1); }, 200); })(0); } }catch(e){}
  try{ var sy = sessionStorage.getItem('cu-upd-scroll'); if(sy !== null){ sessionStorage.removeItem('cu-upd-scroll'); window.addEventListener('load', function(){ setTimeout(function(){ window.scrollTo(0, +sy || 0); }, 400); }); } }catch(e){}

  /* ------------------------------------------------------------------ branchements */
  function init(){
    // sons : remplace les mp3 par les sons synthétisés
    window.playNotifSound = function(category){ var k = category === 'msg' ? 'comms' : CAT[category]; if(category === 'client_new_listing') return;
      if(category === 'chess' && window.CUChess && window.CUChess.watching()) return;   // l'échiquier ouvert a son propre son
      play(k || 'comms'); };
    window.previewNotifSound = function(){ play('comms', true); };
    // messages de confirmation / d'erreur : même pile de cartes
    window.cuAch = function(career, key, name){ var t = {}; try{ t = T[L()] || {}; }catch(e){} show({ kind:'ach', medal:window.CUMedal ? CUMedal.svg(career, key) : '', kicker:String(t.achvUnlocked || '').replace(/ ?:$/, ''), title:name, ms:9000, action:function(){ try{ CU.go('company'); }catch(e){} } }); };
    window.toastShow = function(msg, danger){ show({ kind:danger ? 'err' : 'ok', text:String(msg || ''), small:true, ms:danger ? 4200 : 2800 }); };
    var oRB = window.refreshNotifBadges;
    if(typeof oRB === 'function') window.refreshNotifBadges = function(){ var r = oRB.apply(this, arguments); Promise.resolve(r).then(function(){ if(!titleFromCache()) titleSoon(); }, titleSoon); return r; };
    var oTS = window.toggleSettings;
    if(typeof oTS === 'function') window.toggleSettings = function(){ var r = oTS.apply(this, arguments); try{ settingsTests(); }catch(e){} return r; };
    var oSL = window.setLang;
    if(typeof oSL === 'function') window.setLang = function(){ var r = oSL.apply(this, arguments); try{ settingsTests(); }catch(e){} return r; };
    // abonnement temps réel dès qu'une session existe (et à chaque changement de compte)
    subscribe(); titleCount();
    setInterval(function(){ subscribe(); }, 4000);
    // compteur de l'onglet : les nouvelles notifications arrivent déjà en temps réel ; ce contrôle ne sert qu'à suivre
    // celles lues ailleurs (autre onglet, overlay) : toutes les 3 min, et jamais en fond d'overlay
    setInterval(function(){ if(window.cuOverlayMuted === true) return; titleCount(); }, 180000);
    setInterval(checkVersion, 5 * 60000);
    d.addEventListener('visibilitychange', function(){ if(!d.hidden) checkVersion(); });
    try{ settingsTests(); }catch(e){}
  }
  window.CUNotify = { show:show, play:play };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
