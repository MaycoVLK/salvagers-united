/* =====================================================================
   COURIERS UNITED · Gestion (page « admin »)
   Quatre écrans : À traiter, Membres, Organisations, Chiffres. Même construction partout :
   une liste, et la fiche de l'élément choisi. Ordinateur : côte à côte. Téléphone : la fiche
   s'ouvre en plein écran, ses boutons restent en bas, le Retour du navigateur la referme.
   Données : rpc admin_dashboard, admin_members, admin_overlay_stats, admin_heavy_photos, admin_reports, admin_orgs, admin_org_jobs.
   API : CUAdmin.state() / set(state) (cu-history.js) · loadAdmin() · loadCourierApplications() (rafraîchir les demandes).
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, root = null;
  var TX = {
    fr:{ tabs:{ todo:'À traiter', mem:'Membres', org:'Orgas', num:'Chiffres' }, refresh:'Actualiser', back:'Retour', more:'Plus d\'actions', all:'Afficher plus',
      ok:'Tout est traité.', okS:'Les prochaines demandes arriveront ici.', okN:['visiteurs', 'inscrits', 'sur l\'overlay'], week:'7 derniers jours',
      rep:'Signalement', repBy:'Signalé par', repN:'Signalements', repDone:'Marquer comme traité', repOk:'Signalement traité.', noDet:'Aucun détail donné.',
      app:'Candidature coursier', appS:'Veut être coursier', yes:'Accepter', no:'Refuser', appOk:'{n} est coursier.', appKo:'Candidature refusée.', noMsg:'Aucun message.',
      radio:'Radios', radioT:['1 radio à écouter', '{n} radios à écouter'], radioS:'Écoute les morceaux avant la mise à l\'antenne.', radioB:'Écouter', radioL:'Radios à l\'antenne',
      ord:'Commandes', ordT:['1 commande sans coursier', '{n} commandes sans coursier'], ordS:'Personne ne les a encore prises.', ordB:'Voir les commandes',
      ph:'Photos', phT:['1 photo trop lourde', '{n} photos trop lourdes'], phS:'{mb} Mo rechargés à chaque visite. L\'allègement garde le cadrage.', phG:'{n} logo(s) animé(s) laissé(s) tels quels ({mb} Mo).', phB:'Alléger les photos', phR:'Photo {i} sur {n}', phD:'{n} photo(s) allégée(s), {mb} Mo gagnés.',
      profile:'Voir le profil', shop:'Voir la boutique', write:'Écrire', find:'Pseudo ou boutique', findO:'Organisation ou membre', none:'Aucun résultat.',
      f:{ all:'Tous', new:'Nouveaux', active:'Vendent', courier:'Coursiers', admin:'Admins', off:'Suspendus' }, s:{ recent:'Inscription récente', seen:'Dernière visite', listings:'Nombre d\'annonces', name:'Nom, de A à Z' },
      joined:'Inscrit', seen:'Vu', lists:'Annonces', shopL:'Boutique', on:'En ligne', tag:{ admin:'Admin', courier:'Coursier', off:'Suspendu', ask:'Candidat' },
      sw:{ courier:['Coursier', 'Peut prendre des livraisons'], seller:['Vente', 'Peut publier des annonces'], admin:['Admin', 'Accès complet à la gestion'] },
      q:{ courier:'Retirer le rôle de coursier à {n} ?', seller:'Suspendre les ventes de {n} ? Ses annonces ne seront plus modifiables.', adminOn:'Donner à {n} l\'accès complet à la gestion ?', adminOff:'Retirer l\'accès admin à {n} ?', reset:'Effacer la progression de {n} ? Commandes, ventes et succès seront supprimés. C\'est définitif.' },
      saved:'Enregistré.', reset:'Remettre la progression à zéro', resetOk:'Progression effacée.', err:'Impossible : ',
      mem:['1 membre', '{n} membres'], boss:'Chef', noBoss:'Sans chef', ver:['Vérifiée', 'Confirme que c\'est la vraie organisation'], dis:'Discord relié', disL:'Discord', yesW:'Relié', noW:'Non', role:{ owner:'Chef', officer:'Officier', member:'Membre' }, add:'Ajouter un joueur', addOk:'{n} ajouté à {o}.', move:'{n} est déjà dans une autre organisation. Le déplacer vers {o} ?', out:'Retirer de l\'organisation', outQ:'Retirer {n} de {o} ?', del:'Supprimer l\'organisation', delQ:'Supprimer {n} ? C\'est définitif.', orgNo:'Aucune organisation.',
      th:'Thème', thNo:'Pas de thème', thB:{ '':'Terminal', neon:'Néon', bord:'Matériel de bord', retro:'Rétro' }, thOn:'Essayer', thOff:'Arrêter l\'essai', thS:'Aperçu pour toi seul', oj:'Jobs réservés', ojL:['1 job en cours', '{n} jobs en cours'], ojNo:'Aucun job ou event réservé pour l\'instant.', ojErr:'Jobs indisponibles pour le moment.', jf:{ pay:'Récompense', loc:'Lieu', at:'Départ', seats:'Places', by:'Créé par', crew:'Participants' },
      p:{ 7:'7 jours', 30:'30 jours' }, vis:'Visiteurs', sig:'Inscrits', ov:'Overlay', ovS:'{a} actifs, {d} téléchargements', tot:'{n} membres au total', prev:'{n} par rapport aux {p} jours d\'avant', same:'Autant que les {p} jours d\'avant', visS:'personnes différentes',
      today:'Aujourd\'hui', path:'Parcours', steps:['Visitent le site', 'Cliquent sur Connexion', 'Se connectent'], loss:'{p} % s\'arrêtent ici', src:'Provenance', direct:'Accès direct', link:'Lien', market:'Activité', mk:{ shops:'boutiques actives', lists:'annonces', bps:'blueprints', orders:'commandes en cours', cour:'coursiers' }, noNum:'Statistiques indisponibles.', noDat:'Pas encore de données.', now:'à l\'instant', m:'il y a {n} min', h:'il y a {n} h', j:'il y a {n} j', mo:'il y a {n} mois' },
    en:{ tabs:{ todo:'To do', mem:'Members', org:'Orgs', num:'Numbers' }, refresh:'Refresh', back:'Back', more:'More actions', all:'Show more',
      ok:'All caught up.', okS:'New requests will show up here.', okN:['visitors', 'sign-ups', 'on the overlay'], week:'Last 7 days',
      rep:'Report', repBy:'Reported by', repN:'Reports', repDone:'Mark as handled', repOk:'Report handled.', noDet:'No details given.',
      app:'Courier application', appS:'Wants to be a courier', yes:'Accept', no:'Decline', appOk:'{n} is now a courier.', appKo:'Application declined.', noMsg:'No message.',
      radio:'Radios', radioT:['1 radio to review', '{n} radios to review'], radioS:'Listen to the tracks before it goes on air.', radioB:'Listen', radioL:'Radios on air',
      ord:'Orders', ordT:['1 order without a courier', '{n} orders without a courier'], ordS:'Nobody has taken them yet.', ordB:'See the orders',
      ph:'Photos', phT:['1 heavy photo', '{n} heavy photos'], phS:'{mb} MB reloaded on every visit. Slimming keeps the framing.', phG:'{n} animated logo(s) left as they are ({mb} MB).', phB:'Slim the photos', phR:'Photo {i} of {n}', phD:'{n} photo(s) slimmed, {mb} MB saved.',
      profile:'View profile', shop:'View shop', write:'Message', find:'Handle or shop', findO:'Organization or member', none:'No results.',
      f:{ all:'All', new:'New', active:'Selling', courier:'Couriers', admin:'Admins', off:'Suspended' }, s:{ recent:'Newest first', seen:'Last visit', listings:'Number of listings', name:'Name, A to Z' },
      joined:'Joined', seen:'Seen', lists:'Listings', shopL:'Shop', on:'Online', tag:{ admin:'Admin', courier:'Courier', off:'Suspended', ask:'Applicant' },
      sw:{ courier:['Courier', 'Can take deliveries'], seller:['Selling', 'Can post listings'], admin:['Admin', 'Full access to management'] },
      q:{ courier:'Remove the courier role from {n}?', seller:'Suspend {n}\'s sales? They won\'t be able to edit their listings.', adminOn:'Give {n} full access to management?', adminOff:'Remove admin access from {n}?', reset:'Erase {n}\'s progress? Orders, sales and achievements will be deleted. This can\'t be undone.' },
      saved:'Saved.', reset:'Reset progress', resetOk:'Progress erased.', err:'Not possible: ',
      mem:['1 member', '{n} members'], boss:'Leader', noBoss:'No leader', ver:['Verified', 'Confirms this is the real organization'], dis:'Discord linked', disL:'Discord', yesW:'Linked', noW:'No', role:{ owner:'Leader', officer:'Officer', member:'Member' }, add:'Add a player', addOk:'{n} added to {o}.', move:'{n} is already in another organization. Move them to {o}?', out:'Remove from the organization', outQ:'Remove {n} from {o}?', del:'Delete the organization', delQ:'Delete {n}? This can\'t be undone.', orgNo:'No organization yet.',
      th:'Theme', thNo:'No theme', thB:{ '':'Terminal', neon:'Neon', bord:'Ship hardware', retro:'Retro' }, thOn:'Try it', thOff:'Stop the preview', thS:'Only you can see it', oj:'Reserved jobs', ojL:['1 job in progress', '{n} jobs in progress'], ojNo:'No reserved job or event yet.', ojErr:'Jobs unavailable right now.', jf:{ pay:'Reward', loc:'Location', at:'Starts', seats:'Seats', by:'Created by', crew:'Participants' },
      p:{ 7:'7 days', 30:'30 days' }, vis:'Visitors', sig:'Sign-ups', ov:'Overlay', ovS:'{a} active, {d} downloads', tot:'{n} members in total', prev:'{n} versus the previous {p} days', same:'Same as the previous {p} days', visS:'different people',
      today:'Today', path:'Journey', steps:['Visit the site', 'Click Log in', 'Log in'], loss:'{p}% stop here', src:'Where from', direct:'Direct access', link:'Link', market:'Activity', mk:{ shops:'active shops', lists:'listings', bps:'blueprints', orders:'orders in progress', cour:'couriers' }, noNum:'Statistics unavailable.', noDat:'No data yet.', now:'just now', m:'{n} min ago', h:'{n} h ago', j:'{n} d ago', mo:'{n} mo ago' }
  };
  var IC = {
    rep:'M5 21V4h12l-2 4 2 4H5', app:'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9', radio:'M4 9h16v11H4zM7 9l9-5M8 15h.01M13 13h4M13 16h4', ord:'M5 7h14l-1 14H6zM9 7V5a3 3 0 0 1 6 0v2', ph:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15 9h.01',
    back:'M15 5l-7 7 7 7', go:'M9 5l7 7-7 7', dots:'M5 12h.01M12 12h.01M19 12h.01', find:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5', sort:'M7 4v16M3 16l4 4 4-4M13 6h8M13 12h6M13 18h3', ref:'M20 5v5h-5M4 19v-5h5M19 10a7.5 7.5 0 0 0-13-3M5 14a7.5 7.5 0 0 0 13 3', check:'M4 12.5l5 5L20 6.5', plus:'M12 5v14M5 12h14'
  };
  var PH_MIN = 300 * 1024;
  var S = { tab:'todo', sel:{ todo:null, mem:null, org:null }, open:false, q:{ mem:'', org:'' }, f:'all', sort:'recent', shown:30, days:7, m:'visitors', day:null,
    mem:null, full:false, apps:[], reps:[], radio:{ pending:0, live:0 }, heavy:[], num:null, numErr:false, orgs:null, oj:{}, job:null, ojAll:false, tr:null, busy:0, ph:null, at:0 };

  /* ------------------------------------------------------------------ petits outils */
  function T(){ return TX[lang()]; }
  function lang(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function loc(){ return lang() === 'en' ? 'en-GB' : 'fr-FR'; }
  function $(id){ return d.getElementById(id); }
  function esc(s){ return escHtml(s == null ? '' : s); }
  function fill(s, o){ return String(s).replace(/\{(\w+)\}/g, function(m, k){ return o[k] == null ? '' : o[k]; }); }
  function pl(a, n){ return n === 1 ? a[0] : fill(a[1], { n:num(n) }); }
  function num(n){ return n == null ? '—' : Number(n).toLocaleString(loc()); }
  function mb(b){ return (b / 1048576).toLocaleString(loc(), { maximumFractionDigits:1 }); }
  function svg(p){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + p + '"/></svg>'; }
  function ago(iso){
    if(!iso) return '—'; var s = (Date.now() - new Date(iso).getTime()) / 1000, t = T();
    return s < 90 ? t.now : s < 3600 ? fill(t.m, { n:Math.round(s / 60) }) : s < 86400 ? fill(t.h, { n:Math.round(s / 3600) }) : s < 3888000 ? fill(t.j, { n:Math.round(s / 86400) }) : fill(t.mo, { n:Math.round(s / 2592000) });
  }
  function name(p){ return p.rsi_handle || p.discord_username || '—'; }
  function handle(p){ return p.rsi_handle && p.discord_username ? '@' + p.discord_username : ''; }
  function online(p){ return p.last_sign_in_at && Date.now() - new Date(p.last_sign_in_at).getTime() < 9e5; }
  function face(n, img, on, big){ return '<span class="ad-av' + (big ? ' is-big' : '') + '">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy">' : esc(String(n || '?').charAt(0).toUpperCase())) + (on ? '<i title="' + esc(T().on) + '"></i>' : '') + '</span>'; }
  function icon(k, hot){ return '<span class="ad-av is-ic' + (hot ? ' is-hot' : '') + '">' + svg(IC[k]) + '</span>'; }
  function tag(x, c){ return '<span class="ad-tag' + (c ? ' ' + c : '') + '">' + esc(x) + '</span>'; }
  function facts(l){ return '<dl class="ad-facts">' + l.filter(Boolean).map(function(x){ return '<div><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>'; }
  function sw(k, on, tx){ return '<button type="button" class="ad-sw" role="switch" aria-checked="' + !!on + '" data-ad="sw" data-k="' + k + '"><span><b>' + esc(tx[0]) + '</b><small>' + esc(tx[1]) + '</small></span><i></i></button>'; }
  function btn(a, label, main, x){ return '<button type="button" class="btn ' + (main ? 'p' : 's') + '" data-ad="' + a + '"' + (x || '') + '>' + esc(label) + '</button>'; }
  function phone(){ return w.matchMedia('(max-width:1000px)').matches; }
  function isAdmin(){ try{ return !!(profile && profile.role === 'admin'); }catch(e){ return false; } }
  function shown(){ var v = $('view-admin-dash'); return !!(v && !v.hidden); }
  function say(m, bad){ toastShow(m, bad); }
  function fail(e){ alert(T().err + ((e && e.message) || e)); }
  async function rpc(f, a){ try{ return await sb.rpc(f, a) || {}; }catch(e){ return { error:e }; } }
  function member(id){ return (S.mem || []).filter(function(p){ return p.id === id; })[0] || null; }

  /* ------------------------------------------------------------------ données */
  async function loadMembers(){
    var r = await rpc('admin_members'); S.full = !r.error && Array.isArray(r.data);
    if(!S.full){ r = await sb.from('profiles').select('*').order('discord_username'); if(r.error) return; }
    S.mem = r.data || [];
  }
  async function loadApps(){
    var r = await sb.from('profiles').select('*').eq('courier_request', 'pending'); if(r.error) return;
    S.apps = r.data || [];
    // la pastille du menu s'éteint : les candidatures sont sous les yeux de l'admin
    try{ if(session){ await sb.from('notifications').update({ read:true }).eq('user_id', session.user.id).eq('category', 'admin_courier_app').eq('read', false); refreshNotifBadges(); } }catch(e){}
  }
  async function loadReps(){ var r = await rpc('admin_reports', { p_status:'open' }); S.reps = Array.isArray(r.data) ? r.data : []; }
  async function loadRadio(){
    var c = await Promise.all(['pending', 'approved'].map(function(st){ return sb.from('player_radios').select('id', { count:'exact', head:true }).eq('status', st).then(function(r){ return (r && r.count) || 0; }, function(){ return 0; }); }));
    S.radio = { pending:c[0], live:c[1] };
  }
  async function loadHeavy(){ var r = await rpc('admin_heavy_photos', { p_min:PH_MIN }); S.heavy = Array.isArray(r.data) ? r.data : []; }
  var numRun = 0;
  async function loadNum(){
    var run = ++numRun, p = { p_days:S.days }, r = await Promise.all([rpc('admin_dashboard', p), rpc('admin_overlay_stats', p)]);
    if(run !== numRun) return;
    S.numErr = !!(r[0].error || !r[0].data || Array.isArray(r[0].data)); if(!S.numErr){ S.num = r[0].data; S.num.overlay = r[1].data && !Array.isArray(r[1].data) ? r[1].data : null; }
  }
  async function loadOrgs(){ var r = await rpc('admin_orgs'); S.orgs = Array.isArray(r.data) ? r.data : []; }
  // jobs et events réservés d'une organisation : lus à l'ouverture de sa fiche
  async function loadOJ(id){ if(S.oj[id]) return; S.oj[id] = 'wait'; var r = await rpc('admin_org_jobs', { p_org:id }); S.oj[id] = r.error || !Array.isArray(r.data) ? 'err' : r.data; if(S.sel.org === id) paint(); }
  async function load(){
    if(!isAdmin()) return; mount(); S.oj = {}; paint(true); S.busy++; mark();
    await Promise.all([loadMembers(), loadApps(), loadReps(), loadRadio(), loadHeavy(), loadNum(), loadOrgs()].map(function(p){ return p.catch(function(e){ console.warn('gestion', e); }); }));
    S.busy--; S.ok = true; mark(); paint();
  }
  function mark(){ var b = root && root.querySelector('[data-ad="refresh"]'); if(b) b.classList.toggle('is-busy', S.busy > 0); }

  /* ------------------------------------------------------------------ la file « À traiter » */
  function photos(){ var g = S.heavy.filter(function(r){ return /gif/i.test(r.mime || '') || /\.gif(\?|$)/i.test(r.url); }); return { gif:g, todo:S.heavy.filter(function(r){ return g.indexOf(r) < 0; }) }; }
  function bytes(l){ return l.reduce(function(a, r){ return a + (+r.bytes || 0); }, 0); }
  function reason(k){ var l = (w.CUSafety && w.CUSafety.reasons) ? w.CUSafety.reasons() : []; return (l.filter(function(x){ return x[0] === k; })[0] || [0, k])[1]; }
  function queue(){
    var t = T(), q = [], o = S.num && S.num.orders, ph = photos().todo;
    S.reps.forEach(function(r){ q.push({ id:'rep:' + r.id, k:'rep', hot:true, t:r.target_name, s:reason(r.reason), at:r.created_at, r:r }); });
    S.apps.forEach(function(p){ q.push({ id:'app:' + p.id, k:'app', t:name(p), s:t.appS, at:p.courier_app_at, r:p }); });
    if(S.radio.pending) q.push({ id:'radio', k:'radio', t:pl(t.radioT, S.radio.pending), s:t.radio });
    if(o && o.pending) q.push({ id:'ord', k:'ord', t:pl(t.ordT, o.pending), s:t.ord });
    if(ph.length) q.push({ id:'ph', k:'ph', t:pl(t.phT, ph.length), s:t.ph });
    return q;
  }

  /* ------------------------------------------------------------------ listes */
  var FILT = { all:function(){ return true; }, new:function(p){ return p.created_at && Date.now() - new Date(p.created_at).getTime() < 6048e5; }, active:function(p){ return (p.listings || 0) > 0; }, courier:function(p){ return !!p.is_courier; }, admin:function(p){ return p.role === 'admin'; }, off:function(p){ return p.is_seller === false; } };
  function norm(s){ return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function people(){
    var q = norm(S.q.mem).trim(), ti = function(v){ return v ? new Date(v).getTime() : 0; };
    var by = { recent:function(a, b){ return ti(b.created_at) - ti(a.created_at); }, seen:function(a, b){ return ti(b.last_sign_in_at) - ti(a.last_sign_in_at); }, listings:function(a, b){ return (b.listings || 0) - (a.listings || 0); }, name:function(a, b){ return norm(name(a)).localeCompare(norm(name(b))); } };
    return (S.mem || []).filter(FILT[S.f]).filter(function(p){ return !q || norm([p.rsi_handle, p.discord_username, p.shop_name].join(' ')).indexOf(q) !== -1; }).sort(by[S.sort]);
  }
  function orgs(){ var q = norm(S.q.org).trim(); return (S.orgs || []).filter(function(o){ return !q || norm(o.name + ' ' + o.members.map(function(m){ return m.name; }).join(' ')).indexOf(q) !== -1; }); }
  function chief(o){ return o.members.filter(function(m){ return m.role === 'owner'; })[0]; }
  function row(id, pic, b, small, end){ return '<button type="button" class="ad-row" data-ad="pick" data-id="' + esc(id) + '" aria-current="' + (S.sel[S.tab] === id) + '">' + pic + '<span class="ad-n"><b>' + esc(b) + '</b><small>' + esc(small) + '</small></span>' + (end || '') + '<span class="ad-go">' + svg(IC.go) + '</span></button>'; }
  function tags(p){ var t = T().tag; return (p.role === 'admin' ? tag(t.admin, 'a') : '') + (p.is_courier ? tag(t.courier) : '') + (p.courier_request === 'pending' ? tag(t.ask, 'a') : '') + (p.is_seller === false ? tag(t.off, 'r') : ''); }
  function skel(){ return '<div class="ad-sk"><i></i><i></i><i></i><i></i></div>'; }
  function listHtml(){
    var t = T(), l;
    if(S.tab === 'todo'){ if(!S.ok && !queue().length) return skel(); return queue().map(function(x){ return row(x.id, x.k === 'app' ? face(x.t, x.r.avatar_url) : icon(x.k, x.hot), x.t, x.s + (x.at ? ' · ' + ago(x.at) : '')); }).join(''); }
    if(S.tab === 'mem'){
      if(!S.mem) return skel(); l = people(); if(!l.length) return '<p class="ad-none">' + esc(t.none) + '</p>';
      return l.slice(0, S.shown).map(function(p){ return row(p.id, face(name(p), p.avatar_url, online(p)), name(p), S.sort === 'listings' ? (p.listings || 0) + ' ' + t.mk.lists : S.sort === 'recent' ? t.joined + ' ' + ago(p.created_at) : t.seen + ' ' + ago(p.last_sign_in_at), '<span class="ad-tags">' + tags(p) + '</span>'); }).join('') + (l.length > S.shown ? '<button type="button" class="ad-more" data-ad="more">' + esc(t.all) + ' <span>' + num(l.length - S.shown) + '</span></button>' : '');
    }
    if(!S.orgs) return skel(); l = orgs(); if(!l.length) return '<p class="ad-none">' + esc(S.orgs.length ? t.none : t.orgNo) + '</p>';
    return l.map(function(o){ return row(o.id, w.CUOrg.emblem(o, 'is-s'), o.name, pl(t.mem, o.members.length) + (o.jobs_open ? ' · ' + pl(t.ojL, o.jobs_open) : ''), o.verified ? '<span class="ad-tags">' + tag(t.ver[0], 'a') + '</span>' : ''); }).join('');
  }

  /* ------------------------------------------------------------------ fiches */
  function sheet(kick, pic, title, sub, body, foot, menu){
    var t = T();
    return '<header class="ad-bar"><button type="button" class="ad-ib" data-ad="close" aria-label="' + esc(t.back) + '">' + svg(IC.back) + '</button><span class="k">' + esc(kick) + '</span></header>' +
      '<div class="ad-body"><div class="ad-id">' + pic + '<div><span class="k ad-kick">' + esc(kick) + '</span><h2 class="cd">' + esc(title) + '</h2>' + (sub ? '<div class="ad-sub">' + sub + '</div>' : '') + '</div>' + (menu ? '<button type="button" class="ad-ib ad-dots" data-ad="menu" aria-haspopup="menu" aria-label="' + esc(t.more) + '">' + svg(IC.dots) + '</button>' : '') + '</div>' + body + '</div>' +
      (foot ? '<footer class="ad-foot">' + foot + '</footer>' : '');
  }
  function todoPane(){
    var t = T(), x = queue().filter(function(q){ return q.id === S.sel.todo; })[0], r = x && x.r, p, n; if(!x) return '';
    if(x.k === 'rep') return sheet(t.rep, icon('rep', true), r.target_name, tag(reason(r.reason), 'r'), '<blockquote class="ad-q">' + esc(r.details || t.noDet) + '</blockquote>' + facts([[t.repBy, r.reporter_name], [t.repN, num(r.target_total || 1)], [t.seen, r.created_at ? ago(r.created_at) : '—']].slice(0, 2)),
      btn('repDone', t.repDone, true) + btn('profile', t.profile, false, ' data-u="' + esc(r.target) + '"') + btn('write', t.write, false, ' data-u="' + esc(r.target) + '"'));
    if(x.k === 'app'){ p = Object.assign({}, r, member(r.id) || {}); return sheet(t.app, face(name(p), p.avatar_url, online(p), true), name(p), handle(p) ? '<span>' + esc(handle(p)) + '</span>' : '', '<blockquote class="ad-q">' + esc(r.courier_app_msg || t.noMsg) + '</blockquote>' + facts([[t.joined, ago(p.created_at)], [t.seen, ago(p.last_sign_in_at)], [t.lists, num(p.listings || 0)]]),
      btn('appYes', t.yes, true) + btn('appNo', t.no) + btn('profile', t.profile, false, ' data-u="' + esc(p.id) + '"')); }
    if(x.k === 'radio') return sheet(t.radio, icon('radio'), x.t, '', '<p class="ad-p">' + esc(t.radioS) + '</p>', btn('radio', t.radioB, true));
    if(x.k === 'ord') return sheet(t.ord, icon('ord'), x.t, '', '<p class="ad-p">' + esc(t.ordS) + '</p>', btn('orders', t.ordB, true));
    n = photos();
    return sheet(t.ph, icon('ph'), x.t, '', '<p class="ad-p">' + esc(fill(t.phS, { mb:mb(bytes(n.todo)) })) + '</p>' + (n.gif.length ? '<p class="ad-p is-m">' + esc(fill(t.phG, { n:n.gif.length, mb:mb(bytes(n.gif)) })) + '</p>' : '') + (S.ph ? '<div class="ad-prog"><i style="width:' + Math.round(S.ph.i / S.ph.n * 100) + '%"></i></div>' : ''),
      S.ph ? '<button type="button" class="btn p" disabled>' + esc(fill(t.phR, S.ph)) + '</button>' : btn('photos', t.phB, true));
  }
  function memPane(){
    var t = T(), p = member(S.sel.mem); if(!p) return '';
    return sheet(t.tabs.mem, face(name(p), p.avatar_url, online(p), true), name(p), (handle(p) ? '<span>' + esc(handle(p)) + '</span>' : '') + tags(p),
      facts([[t.joined, ago(p.created_at)], [t.seen, ago(p.last_sign_in_at)], S.full && [t.lists, num(p.listings || 0)], S.full && [t.shopL, p.shop_name || '—']]) +
      '<div class="ad-sws">' + sw('courier', p.is_courier, t.sw.courier) + sw('seller', p.is_seller !== false, t.sw.seller) + sw('admin', p.role === 'admin', t.sw.admin) + '</div>',
      btn('profile', t.profile, false, ' data-u="' + esc(p.id) + '"') + (p.shop_name ? btn('shop', t.shop, false, ' data-u="' + esc(p.id) + '"') : '') + (session && p.id === session.user.id ? '' : btn('write', t.write, false, ' data-u="' + esc(p.id) + '"')), true);
  }
  function orgPane(){
    var t = T(), o = theOrg(), b; if(!o) return ''; b = chief(o);
    return sheet(t.tabs.org, w.CUOrg.emblem(o), o.name, '<span>' + esc(pl(t.mem, o.members.length)) + '</span>', facts([[t.boss, b ? b.name : t.noBoss], [t.disL, o.discord ? t.yesW : t.noW]]) +
      themeHtml(o) + jobsHtml(o) + '<div class="ad-sws">' + sw('ver', o.verified, t.ver) + '</div>' +
      '<label class="ad-find is-add">' + svg(IC.plus) + '<input type="text" name="add" placeholder="' + esc(t.add) + '" aria-label="' + esc(t.add) + '" autocomplete="off" spellcheck="false"></label>' +
      '<div class="ad-ml">' + o.members.map(function(m){ var own = m.role === 'owner'; return '<' + (own ? 'div' : 'button type="button" data-ad="role" data-u="' + esc(m.id) + '" aria-haspopup="menu"') + ' class="ad-row">' + face(m.name, m.avatar) + '<span class="ad-n"><b>' + esc(m.name) + '</b></span>' + tag(t.role[m.role] || m.role, own ? 'a' : '') + '<span class="ad-go">' + (own ? '' : svg(IC.dots)) + '</span></' + (own ? 'div' : 'button') + '>'; }).join('') + '</div>', '', true);
  }
  // thème de l'organisation : réservé à ses membres partout ailleurs, l'admin peut l'essayer d'ici seulement (rien n'est enregistré)
  function themeOf(o){ var h = o && o.theme, K = w.CULook, a = h && K && K.ask[h.b]; return a && Array.isArray(h.c) && h.c.length === a.length && h.c.every(function(c){ return /^#[0-9a-f]{6}$/.test(c); }) ? { id:o.id, n:o.name, l:o.logo || '', p:w.CUOrg.glyph(o), b:h.b, c:h.c } : null; }
  function themeHtml(o){
    if(!('theme' in o)) return ''; var t = T(), h = themeOf(o), on = S.tr === o.id;
    return '<div class="ad-th">' + (h ? w.CULook.swatch(h) : '') + '<span class="ad-n"><small>' + esc(t.th) + '</small><b>' + esc(h ? t.thB[h.b] : t.thNo) + '</b></span>' + (h ? '<button type="button" class="btn s" data-ad="try" aria-pressed="' + on + '" title="' + esc(t.thS) + '">' + esc(on ? t.thOff : t.thOn) + '</button>' : '') + '</div>';
  }
  function tryOn(o){ var h = o && themeOf(o); if(!h && !S.tr) return; S.tr = h ? o.id : null; w.CULook.preview(h); paint(); }
  function when(iso){ return iso ? new Intl.DateTimeFormat(loc(), { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' }).format(new Date(iso)) : ''; }
  function jobsHtml(o){
    if(!('jobs' in o)) return ''; var t = T(), l = S.oj[o.id], K = w.CUJobs, f = t.jf, h;
    if(!Array.isArray(l)) h = l === 'err' ? '<p class="ad-none">' + esc(t.ojErr) + '</p>' : o.jobs ? '<div class="ad-sk"><i></i></div>' : '<p class="ad-none">' + esc(t.ojNo) + '</p>';
    else if(!l.length) h = '<p class="ad-none">' + esc(t.ojNo) + '</p>';
    else h = l.slice(0, S.ojAll ? 60 : 4).map(function(j){
      var on = S.job === j.id, live = j.status === 'open' || j.status === 'full', c = K && K.kind ? K.kind(j) : { cat:j.category, st:j.status, icon:'' };
      return '<div class="ad-j"><button type="button" class="ad-row' + (live ? '' : ' is-old') + '" data-ad="job" data-id="' + esc(j.id) + '" aria-expanded="' + on + '"><span class="ad-av is-ic">' + c.icon + '</span><span class="ad-n"><b>' + esc(j.title) + '</b><small>' + esc(c.cat + ' · ' + (j.starts_at ? when(j.starts_at) : ago(j.created_at))) + '</small></span>' + tag(c.st, live ? 'a' : '') + '<span class="ad-go">' + svg(IC.go) + '</span></button>' +
        (on ? '<div class="ad-jd">' + (j.description ? '<p>' + esc(j.description) + '</p>' : '') + facts([[f.by, j.by], j.reward > 0 && [f.pay, num(j.reward) + ' aUEC'], (j.system || j.location) && [f.loc, [j.location, j.system].filter(Boolean).join(', ')], j.starts_at && [f.at, when(j.starts_at)], j.slots && [f.seats, (j.taken || 0) + ' / ' + j.slots], (j.crew || []).length && [f.crew, j.crew.join(', ')]]) + '</div>' : '') + '</div>';
    }).join('') + (l.length > 4 && !S.ojAll ? '<button type="button" class="ad-more" data-ad="jobs">' + esc(t.all) + ' <span>' + (l.length - 4) + '</span></button>' : '');
    return '<section class="ad-js"><h3>' + esc(t.oj) + (o.jobs ? ' <span>' + num(o.jobs) + '</span>' : '') + '</h3><div>' + h + '</div></section>';
  }
  function theOrg(){ return (S.orgs || []).filter(function(o){ return o.id === S.sel.org; })[0] || null; }

  /* ------------------------------------------------------------------ Chiffres */
  var SRC = { 'discord.com':'Discord', 'discordapp.com':'Discord', 'ptb.discord.com':'Discord', 't.co':'X', 'x.com':'X', 'twitter.com':'X', 'robertsspaceindustries.com':'RSI', 'www.google.com':'Google', 'google.com':'Google', 'www.bing.com':'Bing', 'www.youtube.com':'YouTube', 'youtube.com':'YouTube', 'www.reddit.com':'Reddit', 'old.reddit.com':'Reddit', 'uexcorp.space':'UEX', 'www.twitch.tv':'Twitch', 'www.tiktok.com':'TikTok', 'tiktok.com':'TikTok', 'instagram.com':'Instagram', 'www.instagram.com':'Instagram', 'l.instagram.com':'Instagram' };
  function srcName(r){ var t = T(); if(r.origin === '(direct)') return r.utm ? t.link + ' « ' + r.utm + ' »' : t.direct; return SRC[r.origin] || String(r.origin).replace(/^www\./, ''); }
  function dayName(iso, long){ return new Intl.DateTimeFormat(loc(), long ? { weekday:'long', day:'numeric', month:'long' } : { day:'numeric', month:'short' }).format(new Date(iso + 'T12:00:00')); }
  function visits(x){ var f = (x.funnel || []).filter(function(r){ return r.event === 'visit'; })[0]; return f ? f.people : 0; }
  function numHtml(){
    var t = T(), x = S.num; if(S.numErr) return '<div class="plate ad-blank"><b class="cd">' + esc(t.noNum) + '</b></div>'; if(!x) return skel();
    var m = x.members || {}, k = x.market || {}, o = x.orders || {}, ov = x.overlay, by = {}, diff = (m.new || 0) - (m.new_prev || 0);
    (x.funnel || []).forEach(function(f){ by[f.event] = f.people; });
    var kpi = function(key, l, v, s){ return '<' + (key ? 'button type="button" data-ad="metric" data-k="' + key + '" aria-pressed="' + (S.m === key) + '"' : 'div') + ' class="ad-kpi"><span class="k">' + esc(l) + '</span><b class="cd" data-v="' + (+v || 0) + '">' + esc(num(v)) + '</b><small>' + esc(s) + '</small></' + (key ? 'button' : 'div') + '>'; };
    var st = [by.visit || 0, by.login_click || 0, by.signed_in || 0], keep = [1, st[0] ? st[1] / st[0] : 0, st[1] ? st[2] / st[1] : 0], bad = keep[1] <= keep[2] ? 1 : 2;
    var src = x.sources || [], tot = src.reduce(function(a, r){ return a + r.visitors; }, 0) || 1, top = Math.max.apply(null, [1].concat(src.map(function(r){ return r.visitors; })));
    var bar = function(l, v, wd, end, cls, pc){ return '<li class="' + (cls || '') + '"><span>' + esc(l) + '</span><b class="mono">' + esc(num(v)) + (pc ? '<em>' + esc(pc) + '</em>' : '') + '</b><i><u style="width:' + Math.max(1, Math.round(wd * 100)) + '%"></u></i>' + (end ? '<small>' + esc(end) + '</small>' : '') + '</li>'; };
    var cell = function(v, l, of){ return '<div><b class="cd">' + esc(num(v)) + (of != null ? '<small>/' + esc(num(of)) + '</small>' : '') + '</b><span>' + esc(l) + '</span></div>'; };
    return '<section class="plate ad-main"><div class="ad-kpis">' + kpi('visitors', t.vis, visits(x), t.visS) + kpi('signups', t.sig, m.new || 0, fill(diff ? t.prev : t.same, { n:(diff > 0 ? '+' : '') + diff, p:x.days || S.days })) + kpi('', t.ov, ov ? ov.users : null, ov ? fill(t.ovS, { a:num(ov.active), d:num(ov.downloads) }) : '') + '</div>' + chart(x) + '</section>' +
      '<section class="plate ad-card"><h2 class="cd">' + esc(t.path) + '</h2><ol class="ad-bars">' + st.map(function(v, i){ return bar(t.steps[i], v, st[0] ? v / st[0] : 0, i && st[0] ? fill(t.loss, { p:Math.round((1 - keep[i]) * 100) }) : '', i === bad && st[0] ? 'is-bad' : ''); }).join('') + '</ol></section>' +
      '<section class="plate ad-card"><h2 class="cd">' + esc(t.src) + '</h2>' + (src.length ? '<ol class="ad-bars">' + src.slice(0, 6).map(function(r){ return bar(srcName(r), r.visitors, r.visitors / top, '', '', Math.round(r.visitors / tot * 100) + ' %'); }).join('') + '</ol>' : '<p class="ad-p is-m">' + esc(t.noDat) + '</p>') + '</section>' +
      '<section class="plate ad-card is-wide"><h2 class="cd">' + esc(t.market) + '</h2><div class="ad-cells">' + cell(k.shops_active, t.mk.shops, k.shops) + cell(k.listings, t.mk.lists) + cell(k.blueprints, t.mk.bps) + cell((o.pending || 0) + (o.in_progress || 0), t.mk.orders) + cell(m.couriers, t.mk.cour) + '</div></section>';
  }
  function chart(x){
    var t = T(), l = x.daily || [], max = Math.max.apply(null, [1].concat(l.map(function(r){ return r[S.m] || 0; }))); if(!l.length) return '<p class="ad-p is-m">' + esc(t.noDat) + '</p>';
    return '<div class="ad-read" aria-live="polite">' + readout(l, l.length - 1) + '</div><div class="ad-chart" role="img" aria-label="' + esc((S.m === 'visitors' ? t.vis : t.sig) + ' : ' + l.map(function(r){ return dayName(r.day) + ' ' + (r[S.m] || 0); }).join(', ')) + '">' +
      l.map(function(r, i){ return '<i class="' + (i >= l.length - S.days ? 'in' : '') + (i === l.length - 1 ? ' on' : '') + '" style="--h:' + ((r[S.m] || 0) / max).toFixed(3) + ';--i:' + i + '"></i>'; }).join('') + '</div><div class="ad-ax mono"><span>' + esc(dayName(l[0].day)) + '</span><span>' + esc(t.today) + '</span></div>';
  }
  function readout(l, i){ var r = l[i]; return '<b class="mono">' + num(r[S.m] || 0) + '</b><span>' + esc(i === l.length - 1 ? T().today : dayName(r.day, true)) + '</span>'; }
  function scrub(e){
    var c = e.target.closest && e.target.closest('.ad-chart'); if(!c || !S.num) return; var l = S.num.daily || [], r = c.getBoundingClientRect(), i = Math.max(0, Math.min(l.length - 1, Math.floor((e.clientX - r.left) / r.width * l.length)));
    if(c.__i === i) return; c.__i = i; [].forEach.call(c.children, function(b, n){ b.classList.toggle('on', n === i); }); root.querySelector('.ad-read').innerHTML = readout(l, i);
  }

  /* ------------------------------------------------------------------ rendu */
  function tools(){
    var t = T(); if(S.tab === 'num') return '<div class="seg" role="group"><span class="pill"></span>' + [7, 30].map(function(n){ return '<button type="button" aria-pressed="' + (S.days === n) + '" data-ad="days" data-k="' + n + '">' + esc(t.p[n]) + '</button>'; }).join('') + '</div>';
    if(S.tab === 'todo') return '';
    return '<label class="ad-find">' + svg(IC.find) + '<input type="search" name="q" value="' + esc(S.q[S.tab]) + '" placeholder="' + esc(S.tab === 'mem' ? t.find : t.findO) + '" aria-label="' + esc(S.tab === 'mem' ? t.find : t.findO) + '" autocomplete="off" spellcheck="false"></label>' +
      (S.tab === 'mem' ? '<button type="button" class="ad-ib" data-ad="sort" aria-haspopup="menu" aria-label="' + esc(t.s[S.sort]) + '" title="' + esc(t.s[S.sort]) + '">' + svg(IC.sort) + '</button><div class="ad-chips" role="group">' + Object.keys(FILT).filter(function(k){ return (S.full || k !== 'active') && (k === 'all' || k === S.f || (S.mem || []).some(FILT[k])); }).map(function(k){ return '<button type="button" aria-pressed="' + (S.f === k) + '" data-ad="filter" data-k="' + k + '">' + esc(t.f[k]) + ' <span>' + num((S.mem || []).filter(FILT[k]).length) + '</span></button>'; }).join('') + '</div>' : '');
  }
  function emptyHtml(){
    var t = T(), x = S.num, v = x ? [visits(x), (x.members || {}).new || 0, x.overlay ? x.overlay.users : null] : null;
    return '<section class="plate ad-blank"><span class="ad-okc">' + svg(IC.check) + '</span><b class="cd">' + esc(t.ok) + '</b><p>' + esc(t.okS) + '</p>' + (v ? '<button type="button" class="ad-mini" data-ad="tab" data-k="num">' + v.map(function(n, i){ return '<span><b class="cd">' + num(n) + '</b>' + esc(t.okN[i]) + '</span>'; }).join('') + '</button>' : '') + (S.radio.live ? '<button type="button" class="ad-lnk" data-ad="radio">' + esc(t.radioL) + ' <span>' + num(S.radio.live) + '</span></button>' : '') + '</section>';
  }
  var last = {};
  function put(k, el, h, anim){ if(!el || last[k] === h) return; last[k] = h; el.innerHTML = h; if(anim){ el.classList.remove('is-in'); void el.offsetWidth; el.classList.add('is-in'); } }
  function paint(){
    if(!root) return; var t = T(), q = queue(), tab = S.tab;
    put('tabs', root.querySelector('.ad-tabs'), '<span class="pill"></span>' + ['todo', 'mem', 'org', 'num'].map(function(k){ return '<button type="button" aria-pressed="' + (tab === k) + '" data-ad="tab" data-k="' + k + '">' + esc(t.tabs[k]) + (k === 'todo' && q.length ? '<em>' + q.length + '</em>' : '') + '</button>'; }).join(''));
    if(last.tab !== tab + lang()){ last = { tabs:last.tabs, tab:tab + lang() }; root.querySelector('.ad-view').innerHTML = tab === 'num' ? '<div class="ad-tools"></div><div class="ad-num"></div>' : '<div class="ad-l"><div class="ad-tools"></div><div class="ad-list plate"></div></div><aside class="ad-p plate"></aside>'; root.querySelector('.ad-view').className = 'ad-view is-' + tab; }
    var tl = root.querySelector('.ad-tools'), typing = d.activeElement && d.activeElement.name === 'q' && tl.contains(d.activeElement);
    if(!typing) put('tools', tl, tools()); tl.hidden = tab === 'todo';
    if(tab === 'num') put('num', root.querySelector('.ad-num'), numHtml());
    else{
      var none = tab === 'todo' && S.ok && !q.length, l = root.querySelector('.ad-list'), p = root.querySelector('.ad-p');
      root.querySelector('.ad-view').classList.toggle('is-none', none);
      // ordinateur : une fiche est toujours ouverte ; téléphone : seulement celle qu'on touche
      if(tab === 'todo' && !q.some(function(x){ return x.id === S.sel.todo; })) { var nx = q[Math.min(S.at, q.length - 1)]; S.sel.todo = nx ? nx.id : null; if(S.ok) S.open = false; }
      if(tab === 'todo') S.at = Math.max(0, q.map(function(x){ return x.id; }).indexOf(S.sel.todo));   // un élément traité : on enchaîne sur celui qui prend sa place
      if(tab === 'mem' && !S.open){ var pp = people(); if(!pp.some(function(x){ return x.id === S.sel.mem; }) && (pp.length || !member(S.sel.mem))) S.sel.mem = (pp[0] || {}).id || null; }
      if(tab === 'org' && !S.open){ var oo = orgs(); if(oo.indexOf(theOrg()) < 0 && (oo.length || !theOrg())) S.sel.org = (oo[0] || {}).id || null; }
      put('list', l, none ? emptyHtml() : listHtml()); l.classList.toggle('plate', !none);
      if(!(d.activeElement && d.activeElement.name === 'add' && d.activeElement.value)) { var id = S.sel[tab], h = none ? '' : tab === 'todo' ? todoPane() : tab === 'mem' ? memPane() : orgPane(); put('pane', p, h, last.pid !== id); if(last.pid !== id){ last.pid = id; var bd = p.querySelector('.ad-body'); if(bd) bd.scrollTop = 0; } p.hidden = !h; if(tab === 'org' && theOrg() && theOrg().jobs) loadOJ(S.sel.org); combo(p.querySelector('input[name="add"]')); }
    }
    layer(); if(w.CUSp && w.CUSp.pills) w.CUSp.pills(root); root.querySelectorAll('.seg .pill').forEach(function(x){ x.hidden = false; });
  }
  function layer(){
    var on = S.open && phone() && S.tab !== 'num' && shown(), p = root.querySelector('.ad-p');
    root.classList.toggle('is-open', on); d.documentElement.classList.toggle('ad-lock', on); if(p){ if(on){ p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'true'); } else { p.removeAttribute('role'); p.removeAttribute('aria-modal'); } }
  }
  function nav(){ d.dispatchEvent(new Event('cu:nav')); }
  function pick(id){ if(S.sel[S.tab] !== id){ S.job = null; S.ojAll = false; tryOn(null); } S.sel[S.tab] = id; S.open = true; paint(); [].forEach.call(root.querySelectorAll('.ad-list > .ad-row'), function(b){ b.setAttribute('aria-current', b.getAttribute('data-id') === id); }); last.list = null; if(phone()){ nav(); var x = root.querySelector('.ad-bar button'); if(x) x.focus({ preventScroll:true }); } }
  function back(){ var h = history.state && history.state.cu; if(!phone() || !h || h.t !== 'admin' || !h.id) return false; history.back(); return true; }   // la fiche a son entrée dans l'historique : la refermer, c'est revenir en arrière
  function shut(){ S.open = false; tryOn(null); layer(); if(!back()) nav(); }
  function go(tab){ if(!TX.fr.tabs[tab] || S.tab === tab) return; tryOn(null); S.tab = tab; S.open = false; S.shown = 30; paint(); nav(); }

  /* ------------------------------------------------------------------ actions */
  async function setMember(p, patch){
    var r = await sb.from('profiles').update(patch).eq('id', p.id); if(r.error){ fail(r.error); return false; }
    Object.assign(p, patch); try{ sweep(); if(session && p.id === session.user.id) await loadProfile(); }catch(e){} say(T().saved); return true;
  }
  async function toggle(k, on){
    var t = T(), p, o, n;
    if(k === 'ver'){ o = theOrg(); var r = await rpc('admin_org_verify', { p_org:o.id, p_ok:on }); if(r.error) return fail(r.error); o.verified = on; say(t.saved); return paint(); }
    p = member(S.sel.mem); n = name(p);
    var ask = k === 'admin' ? (on ? t.q.adminOn : t.q.adminOff) : on ? '' : t.q[k];
    if(ask && !await cuConfirm(fill(ask, { n:n }), { danger:k !== 'admin' || !on })) return;
    await setMember(p, k === 'courier' ? (on ? { is_courier:true, courier_request:'accepted' } : { is_courier:false }) : k === 'seller' ? (on ? { is_seller:true, seller_request:null } : { is_seller:false, seller_request:'revoked' }) : { role:on ? 'admin' : 'client' });
    if(k === 'courier') S.apps = S.apps.filter(function(a){ return a.id !== p.id; }); paint();
  }
  // l'élément traité quitte la file, le suivant prend sa place
  function done(msg){ var p = root.querySelector('.ad-row[aria-current="true"]'); say(msg); if(p) p.classList.add('is-out'); setTimeout(function(){ var o = S.open; paint(); if(o && !S.open) back(); }, p && !phone() ? 220 : 0); }
  async function review(ok){
    var id = S.sel.todo.slice(4), a = S.apps.filter(function(p){ return p.id === id; })[0]; if(!a) return;
    var r = await rpc('courier_review', { p_user:id, p_ok:ok }); if(r.error) return fail(r.error);
    S.apps = S.apps.filter(function(p){ return p.id !== id; }); var m = member(id); if(m) Object.assign(m, ok ? { is_courier:true, courier_request:'accepted' } : { courier_request:'rejected' });
    done(ok ? fill(T().appOk, { n:name(a) }) : T().appKo);
  }
  async function reportDone(){ var id = S.sel.todo.slice(4), r = await rpc('admin_report_close', { p_id:id }); if(r.error) return fail(r.error); S.reps = S.reps.filter(function(x){ return x.id !== id; }); done(T().repOk); }
  /* Photos trop lourdes : recompressées dans le navigateur de l'admin, envoyées dans son dossier (<admin>/opt/…),
     puis admin_swap_photo remplace l'adresse dans l'annonce, le blueprint ou la boutique. */
  async function slim(){
    if(S.ph || !w.CUImg) return; var l = photos().todo, ok = 0, won = 0;
    for(var i = 0; i < l.length; i++){
      var r = l[i]; S.ph = { i:i + 1, n:l.length }; paint();
      try{
        var res = await fetch(r.url, { cache:'no-store' }); if(!res.ok) continue; var src = await res.blob();
        var f = await w.CUImg.shrink(new File([src], 'p.' + w.CUImg.ext(src.type), { type:src.type }), r.kind === 'shop' ? { max:512, q:.9, alpha:true } : { max:1280, q:.82 }); if(f.size > src.size * .8) continue;
        var path = session.user.id + '/opt/' + r.kind + '-' + r.row_id + '-' + Date.now() + '.' + w.CUImg.ext(f.type), up = await sb.storage.from('marketplace-photos').upload(path, f, { contentType:f.type, cacheControl:'31536000' }); if(up.error) continue;
        var s = await sb.rpc('admin_swap_photo', { p_kind:r.kind, p_id:r.row_id, p_old:r.url, p_new:sb.storage.from('marketplace-photos').getPublicUrl(path).data.publicUrl }); if(!s.error && s.data){ ok++; won += src.size - f.size; }
      }catch(e){ console.warn('photo', r.url, e); }
    }
    S.ph = null; say(fill(T().phD, { n:ok, mb:mb(won) })); await loadHeavy(); paint();
  }
  async function reset(){ var p = member(S.sel.mem), t = T(); if(!p || !await cuConfirm(fill(t.q.reset, { n:name(p) }), { danger:true })) return; var r = await rpc('admin_reset_member_progression', { target_id:p.id }); if(r.error) return fail(r.error); say(t.resetOk); load(); }
  async function orgDo(f, a, ok){ var r = await rpc(f, a); if(r.error) return fail(r.error); if(ok) say(ok); await loadOrgs(); paint(); if(w.CUOrg) w.CUOrg.load(); }
  async function addTo(o, id, n, role){
    var t = T(), a = { p_org:o.id, p_user:id, p_role:role }, r = await rpc('admin_org_add', a);
    if(r.error && /already_in_org/.test(r.error.message || '')){ if(!await cuConfirm(fill(t.move, { n:n, o:o.name }))) return; r = await rpc('admin_org_add', Object.assign(a, { p_move:true })); }
    if(r.error) return fail(r.error); say(role === 'member' ? fill(t.addOk, { n:n, o:o.name }) : t.saved); await loadOrgs(); paint(); if(w.CUOrg) w.CUOrg.load();
  }
  function combo(i){
    if(!i || i.__c) return; i.__c = true; var o = theOrg();
    w.CUKit.combo(i, { items:function(q){ return w.CUKit.combo.filter((S.mem || []).filter(function(p){ return !o.members.some(function(m){ return m.id === p.id; }); }).map(function(p){ return { v:name(p), label:name(p), sub:handle(p), id:p.id }; }), q, function(x){ return x.label + ' ' + x.sub; }, 8); }, onPick:function(x){ i.value = ''; i.blur(); addTo(o, x.id, x.label, 'member'); } });
  }
  function roleMenu(b){
    var t = T(), o = theOrg(), m = o.members.filter(function(x){ return x.id === b.getAttribute('data-u'); })[0];
    w.CUKit.menu(b, ['member', 'officer', 'owner'].filter(function(r){ return r !== m.role; }).map(function(r){ return { k:r, label:t.role[r] }; }).concat({ k:'out', label:t.out, danger:true }), { label:m.name, onPick:async function(k){
      if(k !== 'out') return addTo(o, m.id, m.name, k); if(await cuConfirm(fill(t.outQ, { n:m.name, o:o.name }), { danger:true })) orgDo('admin_org_remove', { p_org:o.id, p_user:m.id }, t.saved); } });
  }
  function act(b){
    var a = b.getAttribute('data-ad'), k = b.getAttribute('data-k'), u = b.getAttribute('data-u'), t = T();
    if(a === 'tab') return go(k); if(a === 'pick') return pick(b.getAttribute('data-id')); if(a === 'close') return shut(); if(a === 'refresh') return load();
    if(a === 'more'){ S.shown += 30; return paint(); } if(a === 'filter'){ S.f = k; S.shown = 30; return paint(); }
    if(a === 'days'){ S.days = +k; paint(); return loadNum().then(paint); } if(a === 'metric'){ S.m = k; return paint(); }
    if(a === 'sort') return w.CUKit.menu(b, Object.keys(t.s).map(function(x){ return { k:x, label:t.s[x], icon:x === S.sort ? svg(IC.check) : ' ' }; }), { onPick:function(x){ S.sort = x; S.shown = 30; paint(); } });
    if(a === 'menu') return w.CUKit.menu(b, [{ k:'x', label:S.tab === 'mem' ? t.reset : t.del, danger:true }], { onPick:async function(){ if(S.tab === 'mem') return reset(); var o = theOrg(); if(await cuConfirm(fill(t.delQ, { n:o.name }), { danger:true })){ S.open = false; orgDo('admin_org_delete', { p_org:o.id }, t.saved); } } });
    if(a === 'role') return roleMenu(b); if(a === 'try') return tryOn(S.tr ? null : theOrg()); if(a === 'jobs'){ S.ojAll = true; return paint(); }
    if(a === 'job'){ var ji = b.getAttribute('data-id'); S.job = S.job === ji ? null : ji; paint(); b = root.querySelector('[data-ad="job"][data-id="' + ji + '"]'); if(b) b.focus({ preventScroll:true }); return; }
    if(a === 'profile') return leave(function(){ openPublicProfile(u); }); if(a === 'shop') return leave(function(){ openSellerShop(u); }); if(a === 'write') return leave(function(){ openMsgThreadWithUser(u); }); if(a === 'orders') return leave(function(){ setAdminView('courier'); });
    if(a === 'radio'){ if(w.CURadio) w.CURadio.review(); return; } if(a === 'photos') return slim();
    var job = a === 'sw' ? function(){ return toggle(k, b.getAttribute('aria-checked') !== 'true'); } : a === 'repDone' ? reportDone : a === 'appYes' ? function(){ return review(true); } : a === 'appNo' ? function(){ return review(false); } : null;
    if(job && !b.disabled){ b.disabled = true; b.classList.add('is-busy'); Promise.resolve(job()).catch(fail).then(function(){ b.disabled = false; b.classList.remove('is-busy'); }); }
  }
  function leave(f){ d.documentElement.classList.remove('ad-lock'); f(); }

  /* ------------------------------------------------------------------ branchement */
  function mount(){
    if(root) return; var v = $('view-admin-dash'); if(!v) return;
    root = d.createElement('div'); root.className = 'spx cu-adm'; root.innerHTML = '<div class="ad-top"><div class="seg ad-tabs" role="group"></div><button type="button" class="ad-ib" data-ad="refresh">' + svg(IC.ref) + '</button></div><div class="ad-view"></div>'; v.appendChild(root); label();
    root.addEventListener('click', function(e){ var b = e.target.closest('[data-ad]'); if(b && root.contains(b)) act(b); });
    root.addEventListener('input', function(e){ if(e.target.name !== 'q') return; S.q[S.tab] = e.target.value; S.shown = 30; paint(); });
    root.addEventListener('pointermove', scrub); root.addEventListener('pointerdown', scrub);
    root.addEventListener('pointerleave', function(){ var c = root.querySelector('.ad-chart'), l = S.num && S.num.daily; if(c && l && l.length){ c.__i = -1; [].forEach.call(c.children, function(b, n){ b.classList.toggle('on', n === l.length - 1); }); root.querySelector('.ad-read').innerHTML = readout(l, l.length - 1); } });
    d.addEventListener('keydown', function(e){ if(e.key === 'Escape' && root.classList.contains('is-open') && !d.querySelector('.cu-sfm, .cu-dlg')) shut(); });
    if(w.ResizeObserver) new ResizeObserver(function(){ if(shown()){ layer(); if(w.CUSp && w.CUSp.pills) w.CUSp.pills(root); } }).observe(root);
    if(w.MutationObserver) new MutationObserver(function(){ if(v.hidden){ S.open = false; tryOn(null); layer(); } }).observe(v, { attributes:true, attributeFilter:['hidden'] });
  }
  function label(){ var b = root && root.querySelector('[data-ad="refresh"]'); if(b){ b.title = T().refresh; b.setAttribute('aria-label', T().refresh); } }
  w.loadAdmin = load;
  w.loadCourierApplications = async function(){ if(!isAdmin()) return; await loadApps(); paint(); };
  w.CUAdmin = {
    state:function(){ var s = { t:'admin', tab:S.tab }; if(S.open && phone() && S.tab !== 'num') s.id = S.sel[S.tab]; return s; },
    set:function(s){ if(!root) return; if(s.tab && TX.fr.tabs[s.tab]) S.tab = s.tab; S.open = !!s.id; if(s.id) S.sel[S.tab] = s.id; if(S.tr && !(S.open && S.tab === 'org' && s.id === S.tr)) tryOn(null); last.list = null; paint(); }
  };
  d.addEventListener('cu:reports', function(){ if(isAdmin()) loadReps().then(paint); });
  d.addEventListener('cu:radio-review', function(){ if(isAdmin()) loadRadio().then(paint); });
  var sl = w.setLang; if(typeof sl === 'function') w.setLang = function(){ var r = sl.apply(this, arguments); if(root){ label(); paint(); } return r; };
  w.addEventListener('cu-look', function(){ 
    var o = S.tr && (S.orgs || []).filter(function(x){ return x.id === S.tr; })[0]; if(S.tr && (!o || w.CULook.get().sig !== o.theme.b + o.theme.c.join(''))) S.tr = null;   // essai arrêté ailleurs
    if(root && shown()) setTimeout(paint, 60); });
})();
