/* =====================================================================
   COURIERS UNITED · Dashboard : une scène, puis des lignes (prototype validé le 26/12/2026)
     1. la scène montre une chose à la fois : la mission en cours, sinon une proposition (hologramme : cu-scene.js) ;
     2. la frise donne les autres choix, « Autre chose » en propose d'autres ;
     3. dessous, des lignes sans cadre : ce qui attend le joueur, ses commandes, son organisation.
   Un joueur arrivé depuis moins de 14 jours a d'abord un départ guidé (pseudo, vaisseau, envies), sur la même scène.
   Mission, tâches et commandes viennent de cu-sp.js (api). Le reste est lu ici, au plus une fois toutes les 5 minutes.
   Rien ici ne vient du jeu (télémétrie) : la route part du lieu que le joueur a choisi lui-même dans Commerce.
     CUPont.mount(host, api) puis CUPont.render() ; CUPont.act(action) → true si l'action est à lui.
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document;
  var TX = {
    fr:{
      yMis:{ route:'Ta route en cours', job:'Ta mission en cours', courier:'Ta livraison en cours', order:'Ta commande en cours' }, now:'En cours', other:'Autre chose', in:'Dans {t}', by:'Pour {n}',
      job:{ y:'Un job part bientôt', yo:'Une sortie de ton organisation', yf:'Un job qui recrute', ys:'Un contrat à prendre seul', b:'Voir et rejoindre', seats:['Il reste 1 place.', 'Il reste {n} places.'], din:'Départ dans {t}.', any:'Tu pars quand tu veux.', when:'Quand tu veux', free:'Sans prime' },
      route:{ y:'La meilleure route pour ton {s}', b:'Lancer la route', b2:'Toutes les routes', w:'{q} SCU de {c}, {m} min de trajet.', wm:'{q} SCU, {m} min de trajet.', to:'{a} vers {b}', n:'Vers {b}', ok:'Route lancée. Elle reste affichée ici et dans l\'overlay.', min:'{m} min' },
      rset:{ y:'Achat-revente', h:'Trouve ta première route', v:'3 routes calculées', w:'Ton vaisseau, ton point de départ, et on cherche les meilleures marges.', b:'Chercher une route', l:'1 minute', n:'Une route' },
      sell:{ y:'{n} cherche ce que tu vends', v:'{p} aUEC', nego:'Prix à discuter', w:'Tu l\'as en vente : écris-lui.', b:'Lui écrire' },
      cour:{ y:'Une course de coursier', v:'+{p} aUEC', w:'À livrer à {l}.', b:'Voir la course', l:'À prendre', n:'Livraison' },
      crew:{ y:'En ligne, et disponibles', v:['1 joueur', '{n} joueurs'], w:'Ils cherchent un équipage en ce moment.', b:'Leur écrire', l:'Maintenant' },
      first:{ y:'Ta première annonce', h:'Mets un objet en vente', v:'Prêt en une minute', w:'Une photo, un prix, et les acheteurs t\'écrivent.', b:'Créer l\'annonce', l:'1 minute', n:'Vendre' },
      host:{ y:'Tu as une idée de sortie ?', h:'Monte ton équipage', v:'Ouvert à tous', w:'Minage, escorte ou balade : poste un job, les joueurs te rejoignent.', b:'Poster un job', l:'Quand tu veux', n:'Équipage' },
      ord:{ y:'Il te manque du matériel ?', h:'Fais-toi livrer', v:'Payé en jeu', w:'Tu choisis les objets et le lieu, un coursier s\'occupe du reste.', b:'Passer commande', l:'2 minutes', n:'Livraison' },
      load:'On cherche ce qu\'il y a pour toi…',
      q:[['Ton pseudo en jeu ?', 'Les autres joueurs s\'en servent pour t\'ajouter.', 'Pseudo'], ['Tu voles avec quoi ?', 'On calcule tes routes avec. Il s\'affiche aussi sur ton profil.', 'Vaisseau'], ['Qu\'est-ce qui te tente ?', '', 'Envies']], rsi:'Pseudo RSI', go:'Continuer', later:'Plus tard', of:'{n} sur 3', ship2:'Un autre vaisseau', shipPh:'Nom du vaisseau', none:'Aucun vaisseau à ce nom.',
      want:[['money', 'Gagner de l\'argent'], ['crew', 'Voler à plusieurs'], ['sell', 'Vendre mes objets'], ['any', 'Un peu de tout']],
      since:'Depuis ta dernière visite', todo:'À voir', all:'Voir tout ({n})', less:'Réduire', see:'Voir', rep:'Répondre', ready:'Prêt', orders:'Commandes en cours',
      inq:'{n} veut ton {o}', offr:'{n} a ce que tu cherches', bp:'{n} veut un craft', onsale:'{o} est en vente', onsaleS:'{p} aUEC, tu en cherchais un', up:['1 upvote sur ton shop', '{n} upvotes sur ton shop'], upS:'Ta réputation monte',
      o:{ q:'Tu joues avec une organisation ?', lead:'J\'en dirige une', find:'J\'en cherche une', mem:'Je suis membre', no:'Je joue seul', back:'Retour', leadT:'Donne-lui un QG', leadS:'Un lien à coller sur ton Discord, et tes membres sont dedans : vos sorties, vos jobs réservés, votre ordre du jour.', mk:'Créer mon organisation', findT:'Elles recrutent', join:'Rejoindre', ask:'Demander', dir:'Toutes les organisations', memT:'Fais-la venir', memS:'Si elle est déjà sur CU, retrouve-la dans l\'annuaire. Sinon, envoie ce message à ton chef : son QG est prêt en une minute.', copy:'Copier le message', mine:'Chercher la mienne', ok:'C\'est noté. Tu la retrouveras dans l\'onglet Organisation.', copied:'Message copié.', sent:'Demande envoyée à {n}', sentS:'La réponse arrivera ici et dans tes notifications.', mem1:['1 membre', '{n} membres'],
        msg:'Salut ! J\'ai trouvé un site pour notre orga sur Star Citizen : un QG avec nos sorties, nos jobs réservés et un bot pour notre Discord. Ça se crée en une minute, et c\'est gratuit : https://www.couriers-united.space' }
    },
    en:{
      yMis:{ route:'Your current route', job:'Your current mission', courier:'Your current delivery', order:'Your current order' }, now:'Ongoing', other:'Something else', in:'In {t}', by:'For {n}',
      job:{ y:'A job is leaving soon', yo:'An outing from your organization', yf:'A job is recruiting', ys:'A contract to take solo', b:'View and join', seats:['1 seat left.', '{n} seats left.'], din:'Leaves in {t}.', any:'Leave whenever you want.', when:'Whenever', free:'No reward' },
      route:{ y:'The best route for your {s}', b:'Start the route', b2:'All routes', w:'{q} SCU of {c}, {m} min trip.', wm:'{q} SCU, {m} min trip.', to:'{a} to {b}', n:'To {b}', ok:'Route started. It stays here and in the overlay.', min:'{m} min' },
      rset:{ y:'Trading', h:'Find your first route', v:'3 routes computed', w:'Your ship, your starting point, and we look for the best margins.', b:'Find a route', l:'1 minute', n:'A route' },
      sell:{ y:'{n} is looking for what you sell', v:'{p} aUEC', nego:'Price to discuss', w:'You have it for sale: message them.', b:'Message them' },
      cour:{ y:'A courier run', v:'+{p} aUEC', w:'Deliver to {l}.', b:'View the run', l:'Up for grabs', n:'Delivery' },
      crew:{ y:'Online, and available', v:['1 player', '{n} players'], w:'They are looking for a crew right now.', b:'Message them', l:'Right now' },
      first:{ y:'Your first listing', h:'Put an item up for sale', v:'Ready in a minute', w:'A photo, a price, and buyers message you.', b:'Create the listing', l:'1 minute', n:'Sell' },
      host:{ y:'Got an outing in mind?', h:'Build your crew', v:'Open to all', w:'Mining, escort or a joyride: post a job and players join you.', b:'Post a job', l:'Whenever', n:'Crew' },
      ord:{ y:'Missing some gear?', h:'Get it delivered', v:'Paid in game', w:'You pick the items and the place, a courier does the rest.', b:'Place an order', l:'2 minutes', n:'Delivery' },
      load:'Looking for what fits you…',
      q:[['Your in-game handle?', 'Other players use it to add you.', 'Handle'], ['What do you fly?', 'We compute your routes with it. It also shows on your profile.', 'Ship'], ['What sounds good?', '', 'Interests']], rsi:'RSI handle', go:'Continue', later:'Later', of:'{n} of 3', ship2:'Another ship', shipPh:'Ship name', none:'No ship with that name.',
      want:[['money', 'Making money'], ['crew', 'Flying with others'], ['sell', 'Selling my items'], ['any', 'A bit of everything']],
      since:'Since your last visit', todo:'To check', all:'See all ({n})', less:'Show less', see:'View', rep:'Reply', ready:'Ready', orders:'Orders in progress',
      inq:'{n} wants your {o}', offr:'{n} has what you want', bp:'{n} wants a craft', onsale:'{o} is up for sale', onsaleS:'{p} aUEC, you were looking for one', up:['1 upvote on your shop', '{n} upvotes on your shop'], upS:'Your reputation is growing',
      o:{ q:'Do you play with an organization?', lead:'I lead one', find:'I\'m looking for one', mem:'I\'m a member', no:'I play solo', back:'Back', leadT:'Give it an HQ', leadS:'One link to drop on your Discord and your members are in: your outings, your reserved jobs, your order of the day.', mk:'Create my organization', findT:'They\'re recruiting', join:'Join', ask:'Request', dir:'All organizations', memT:'Bring it here', memS:'If it is already on CU, find it in the directory. If not, send this message to your leader: the HQ is ready in a minute.', copy:'Copy the message', mine:'Find mine', ok:'Got it. You\'ll find it in the Organization tab.', copied:'Message copied.', sent:'Request sent to {n}', sentS:'The answer will show up here and in your notifications.', mem1:['1 member', '{n} members'],
        msg:'Hey! I found a site for our Star Citizen org: an HQ with our outings, our reserved jobs and a bot for our Discord. It takes a minute to set up, and it\'s free: https://www.couriers-united.space' }
    }
  };
  var A = null, host = null, holo = null, el = {};
  // sel : clé choisie dans la frise · pg : page de propositions · step : question du départ guidé (3 = fini) · org : réponse à la question
  var S = { sel:null, pg:0, step:null, find:false, org:'ask', all:false, D:null, at:0, uid:null, sent:'', key:'' };
  function T(){ return TX[A.L()]; }
  function esc(x){ return A.esc(x); }
  function fill(s, o){ return String(s).replace(/\{(\w+)\}/g, function(m, k){ return o[k] == null ? '' : o[k]; }); }
  function many(a, n){ return fill(a[n > 1 ? 1 : 0], { n:n }); }
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); }catch(e){ return null; } }
  function json(k){ try{ return JSON.parse(ls(k) || 'null'); }catch(e){ return null; } }
  function key(k){ return k + ':' + A.me(); }
  function toast(m){ try{ toastShow(m); }catch(e){} }
  function norm(x){ return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function ago(iso){
    var m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000)), en = A.L() === 'en';
    return m < 60 ? m + ' min' : m < 1440 ? Math.round(m / 60) + ' h' : m < 2880 ? (en ? '1 day' : 'Hier') : Math.round(m / 1440) + (en ? ' days' : ' j');
  }

  /* ------------------------------------------------------------------ données */
  // dernière visite : lue une fois par session, pour que la liste ne se vide pas au premier rechargement
  function lastVisit(){
    var k = key('cu-visit'), v = null; try{ v = sessionStorage.getItem(k); }catch(e){}
    if(!v){ v = ls(k) || String(Date.now() - 3 * 864e5); try{ sessionStorage.setItem(k, v); }catch(e){} }
    ls(k, String(Date.now()));
    return +v;
  }
  function rows(p){ return Promise.resolve(p).then(function(r){ return (r && r.data) || []; }, function(){ return []; }); }
  async function load(){
    var uid = A.me(); if(!uid || S.busy || (S.uid === uid && Date.now() - S.at < 300000)) return;
    if(S.D && w.CU && w.CU.quiet && w.CU.quiet()) return;
    if(S.uid !== uid){ S.D = null; S.sel = null; S.pg = 0; S.step = null; S.org = 'ask'; }
    S.uid = uid; S.busy = true; S.at = Date.now();
    var D = { news:[] }, seen = lastVisit(), p = A.prof() || {}, courier = p.is_courier || p.role === 'admin', open = ['pending', 'countered'];
    try{
      var r = await Promise.all([
        rows(sb.from('marketplace_listings').select('id,item_name').eq('seller_id', uid).eq('is_deleted', false).limit(100)),
        rows(sb.from('resource_requests').select('id,seller_id,item_name,price,created_at').eq('status', 'open').order('created_at', { ascending:false }).limit(60)),
        rows(sb.from('marketplace_inquiries').select('id,buyer_id,listing_id,snap_item_name,snap_price,offer_price,created_at').eq('seller_id', uid).in('status', open).order('created_at', { ascending:false }).limit(10)),
        rows(sb.from('resource_offers').select('id,seller_id,client_id,price,created_at').eq('client_id', uid).in('status', open).order('created_at', { ascending:false }).limit(10)),
        rows(sb.from('blueprint_requests').select('id,buyer_id,price,created_at').eq('seller_id', uid).in('status', open).order('created_at', { ascending:false }).limit(10)),
        rows(sb.from('shop_upvotes').select('id,created_at').eq('seller_id', uid).neq('client_id', uid).gt('created_at', new Date(seen).toISOString()).order('created_at', { ascending:false }).limit(50)),
        rows(sb.from('crew_lfg').select('user_id,as_courier').gt('expires_at', new Date().toISOString()).limit(20)),
        courier ? rows(sb.from('orders').select('id,items,commission,destination_system,exact_location,client_id').eq('status', 'pending').neq('client_id', uid).order('created_at', { ascending:true }).limit(3)) : []
      ]);
      var mine = r[0], reqs = r[1].filter(function(x){ return x.seller_id !== uid; }), my = r[1].filter(function(x){ return x.seller_id === uid; });
      D.listings = mine.length; D.cour = r[7][0] || null;
      D.match = reqs.map(function(x){ var n = norm(x.item_name), l = n.length > 2 && mine.find(function(y){ return norm(y.item_name) === n; }); return l ? { r:x, l:l } : null; }).filter(Boolean).slice(0, 2);
      var crew = r[6].filter(function(x){ return x.user_id !== uid && !x.as_courier; }).slice(0, 5);
      // ce que je cherche, mis en vente depuis ma dernière visite
      var sale = my.length ? (await rows(sb.from('marketplace_listings').select('id,item_name,price,seller_id,created_at').eq('is_deleted', false).neq('seller_id', uid).gt('created_at', new Date(seen).toISOString()).order('created_at', { ascending:false }).limit(100)))
        .filter(function(x){ var n = norm(x.item_name); return my.some(function(y){ return norm(y.item_name) === n; }); }).slice(0, 3) : [];
      var ids = {}; r[2].concat(r[4]).forEach(function(x){ ids[x.buyer_id] = 1; }); r[3].forEach(function(x){ ids[x.seller_id] = 1; }); D.match.forEach(function(x){ ids[x.r.seller_id] = 1; }); crew.forEach(function(x){ ids[x.user_id] = 1; });
      ids = Object.keys(ids).filter(function(x){ return x && x !== 'null'; });
      var nm = {}; if(ids.length) (await rows(sb.from('profiles').select('id,rsi_handle,discord_username').in('id', ids))).forEach(function(x){ nm[x.id] = x.rsi_handle || x.discord_username || '—'; });
      D.name = nm; D.crew = crew.filter(function(x){ return nm[x.user_id]; });
      r[2].forEach(function(x){ D.news.push({ k:'inq', at:x.created_at, who:nm[x.buyer_id] || '—', o:x.snap_item_name || (mine.find(function(y){ return y.id === x.listing_id; }) || {}).item_name || '…', p:x.offer_price || x.snap_price, act:'msg:' + x.buyer_id }); });
      r[3].forEach(function(x){ D.news.push({ k:'offr', at:x.created_at, who:nm[x.seller_id] || '—', p:x.price, act:'msg:' + x.seller_id }); });
      r[4].forEach(function(x){ D.news.push({ k:'bp', at:x.created_at, who:nm[x.buyer_id] || '—', p:x.price, act:'msg:' + x.buyer_id }); });
      sale.forEach(function(x){ D.news.push({ k:'onsale', at:x.created_at, o:x.item_name, p:x.price, act:'hz:item:' + x.id }); });
      if(r[5].length) D.news.push({ k:'up', at:r[5][0].created_at, n:r[5].length, act:'go:company' });
      D.news.sort(function(a, b){ return new Date(b.at) - new Date(a.at); });
    }catch(e){ console.warn('pont', e); }
    if(S.D) D.route = S.D.route;
    S.D = D; S.busy = false; render();
    // la route arrive après : elle dépend d'un service extérieur (UEX), rien ne l'attend
    try{ var rt = w.CUTrade && w.CUTrade.best ? await w.CUTrade.best() : null; if(S.D === D){ D.route = rt; render(); } }catch(e){}
    try{ if(w.CUOrg && w.CUOrg.ready() && !w.CUOrg.mine() && S.org === 'find'){ await w.CUOrg.list(); render(); } }catch(e){}
  }

  /* ------------------------------------------------------------------ propositions */
  // forme de l'hologramme selon le type de job
  var FORM = { mining:'rock', cargo:'crate', salvage:'crate', escort:'ship', taxi:'ship', bounty:'ship', crew:'crew', event:'crew', rescue:'helm' };
  function short(iso){ var ms = new Date(iso).getTime() - Date.now(), h = Math.floor(ms / 36e5), m = Math.max(1, Math.round(ms % 36e5 / 6e4)); return h > 47 ? Math.round(h / 24) + (A.L() === 'en' ? ' days' : ' jours') : h ? h + ' h' + (m && h < 6 ? ' ' + (m < 10 ? '0' : '') + m : '') : m + ' min'; }
  function jobIdea(j){
    var t = T().job, left = Math.max(1, (j.slots || 1) - (j.taken || 0)), solo = (j.slots || 1) === 1, at = j.starts_at ? new Date(j.starts_at).getTime() : 0, soon = at && at - Date.now() < 864e5, kin = w.CULook && w.CULook.kin && w.CULook.kin(j);
    return { id:'job:' + j.id, tag:solo ? 'solo' : 'crew', f:FORM[j.category] || 'gate', y:kin ? t.yo : solo ? t.ys : soon ? t.y : t.yf, h:j.title, v:j.reward > 0 ? A.num(j.reward) + ' aUEC' : t.free,
      w:(at ? fill(t.din, { t:short(j.starts_at) }) : t.any) + (solo ? '' : ' ' + many(t.seats, left)) , b:t.b, act:'job:' + j.id, l:at ? fill(T().in, { t:short(j.starts_at) }) : t.when, n:A.cat(j.category), kin:kin, rank:(kin ? 0 : soon ? 1 : 2) };
  }
  function ideas(){
    var t = T(), D = S.D || {}, js = A.jobs() || {}, now = Date.now(), out = [], uid = A.me(), en = A.L() === 'en';
    var list = (js.jobs || []).filter(function(j){ return j.status === 'open' && !j.is_pirate && j.category !== 'rescue' && w.CUJobs.canJoin(j) && (!j.starts_at || new Date(j.starts_at).getTime() > now); }).map(jobIdea).sort(function(a, b){ return a.rank - b.rank; });
    var r = D.route;
    if(r && r.info) out.push({ id:'route', tag:'money', f:'route', y:fill(t.route.y, { s:r.ship }), h:fill(t.route.to, { a:r.info.from, b:r.info.place }), v:'+' + A.num(r.info.total) + ' aUEC', w:fill(r.info.multi && /,/.test(r.info.commodity) ? t.route.wm : t.route.w, { q:A.num(r.info.qty), c:r.info.commodity, m:r.info.min }), b:t.route.b, act:'hz:route', b2:t.route.b2, act2:'go:trade', l:fill(t.route.min, { m:r.info.min }), n:fill(t.route.n, { b:r.info.place }) });
    else if(w.CUTrade) out.push(Object.assign({ id:'rset', tag:'money', f:'route', act:'go:trade' }, t.rset));
    (D.match || []).forEach(function(x){ var n = (D.name || {})[x.r.seller_id] || '—'; out.push({ id:'m:' + x.r.id, tag:'sell', f:'crate', y:fill(t.sell.y, { n:n }), h:x.r.item_name, v:x.r.price > 0 ? fill(t.sell.v, { p:A.num(x.r.price) }) : t.sell.nego, w:t.sell.w, b:t.sell.b, act:'msg:' + x.r.seller_id, l:fill(t.by, { n:n }), n:x.r.item_name }); });
    if(D.cour) out.push({ id:'cour', tag:'money', f:'crate', y:t.cour.y, h:A.items(D.cour), v:fill(t.cour.v, { p:A.num(D.cour.commission) }), w:fill(t.cour.w, { l:[D.cour.exact_location, D.cour.destination_system].filter(Boolean).join(', ') }), b:t.cour.b, act:'courier', l:t.cour.l, n:t.cour.n });
    var cr = D.crew || []; if(cr.length){ var ns = cr.map(function(x){ return D.name[x.user_id]; }), a = ns.slice(0, 3); out.push({ id:'crew', tag:'crew', f:'crew', y:t.crew.y, h:a.length > 1 ? a.slice(0, -1).join(', ') + (en ? ' and ' : ' et ') + a[a.length - 1] : a[0], v:many(t.crew.v, ns.length), w:t.crew.w, b:t.crew.b, act:cr.length === 1 ? 'msg:' + cr[0].user_id : 'online', l:t.crew.l, n:many(t.crew.v, ns.length) }); }
    // un job, puis le reste, puis les autres jobs : trois sujets différents sur la première page
    out = list.slice(0, 1).concat(out, list.slice(1, 5));
    if(D.listings === 0) out.push(Object.assign({ id:'first', tag:'sell', f:'crate', act:'sell' }, t.first));
    out.push(Object.assign({ id:'host', tag:'crew', f:'crew', act:'postJob' }, t.host));
    if(out.length < 6) out.push(Object.assign({ id:'ord', tag:'any', f:'crate', act:'order' }, t.ord));
    var want = ls(key('cu-want')); if(want && want !== 'any') out = out.filter(function(x){ return x.tag === want; }).concat(out.filter(function(x){ return x.tag !== want; }));
    return out;
  }
  function misIdea(m, nx){
    var t = T(), ix = 0; m.steps.forEach(function(x, i){ if(x[2] === 1) ix = i; }); var st = m.steps[ix], todo = nx && nx.w === 3 && nx.act === m.act;
    return { id:'mission', f:m.kind === 'route' ? 'route' : m.kind === 'job' ? FORM[m.cat] || 'gate' : 'crate', y:t.yMis[m.kind], kin:m.kin, h:m.a + (m.b ? ' → ' + m.b : ''), cd:m.eta || 0, up:m.up, cdl:m.cdl, v:m.eta ? '' : st[0], steps:m.steps, ix:ix,
      w:m.kind === 'job' ? [m.steps[1][1], m.steps[0][1] + ' ' + String(m.steps[0][0]).toLowerCase()].filter(Boolean).join(', ') + '.' : st[1] ? st[0] + (A.L() === 'en' ? ': ' : ' : ') + st[1] : '', b:todo ? nx.s : m.btn, act:m.act, b2:todo ? m.btn : m.btn2, act2:todo ? m.act : m.act2, l:t.now, n:m.kind === 'job' ? A.cat(m.cat) : m.b || m.a };
  }
  function deck(){
    var m = A.mission(), l = ideas(), per = m ? 2 : 3, pages = Math.max(1, Math.ceil(l.length / per));
    if(m) l = l.filter(function(x){ return x.act !== m.act && !(m.kind === 'route' && /^(route|rset)$/.test(x.id)); });
    if(S.pg >= pages) S.pg = 0;
    var p = l.slice(S.pg * per, S.pg * per + per); if(p.length < per && l.length >= per) p = l.slice(-per);
    return { m:m, list:(m ? [misIdea(m, A.next())] : []).concat(p), more:l.length > per };
  }

  /* ------------------------------------------------------------------ départ guidé */
  function stepNow(){
    if(S.step != null) return S.step;
    var p = A.prof(); if(!p) return 3;
    if(ls(key('cu-start')) || !(Date.now() - new Date(p.created_at).getTime() < 14 * 864e5)) return (S.step = 3);
    return (S.step = !p.rsi_handle ? 0 : !p.ship_class ? 1 : 2);
  }
  function endStart(){ ls(key('cu-start'), '1'); S.step = 3; S.at = 0; }
  function shipsHtml(q){
    var t = T(), L = w.CUTrade && w.CUTrade.ships ? w.CUTrade.ships(q) : [];
    return L.length ? L.map(function(x){ return '<button type="button" data-hz="ship" data-v="' + esc(x.n) + '" data-id="' + esc(x.id || '') + '">' + esc(x.n) + A.ARR + '</button>'; }).join('') : q ? '<p class="hz-sub">' + esc(t.none) + '</p>' : '';
  }
  async function save(o){ try{ var r = await sb.from('profiles').update(o).eq('id', A.me()); if(r && r.error) throw r.error; Object.assign(A.prof() || {}, o); return true; }catch(e){ toast((A.L() === 'en' ? 'Could not save: ' : 'Impossible d\'enregistrer : ') + (e.message || '')); return false; } }

  /* ------------------------------------------------------------------ rendu : chaque morceau ne se redessine que s'il change */
  function put(n, html){ if(n.__h !== html){ n.__h = html; n.innerHTML = html; return true; } return false; }
  function cdTxt(ms){ return A.cd(ms); }
  function stage(){
    var t = T(), q = stepNow(), h, f, k;
    el.st.classList.toggle('is-ask', q < 3);
    if(q < 3){
      var Q = t.q[q]; f = ['helm', 'ship', 'gate'][q]; k = 'q' + q + S.find;
      h = '<h1>' + esc(Q[0]) + '</h1>' + (Q[1] ? '<p class="hz-sub">' + esc(Q[1]) + '</p>' : '') +
        (q === 0 ? '<input type="text" data-hz-in="rsi" maxlength="60" autocomplete="off" spellcheck="false" aria-label="' + esc(t.rsi) + '" placeholder="' + esc(t.rsi) + '">'
          : q === 1 ? (S.find ? '<input type="text" data-hz-in="ship" maxlength="60" autocomplete="off" spellcheck="false" aria-label="' + esc(t.shipPh) + '" placeholder="' + esc(t.shipPh) + '"><div class="hz-pick" data-hz-ships></div>' : '<div class="hz-pick">' + shipsHtml('') + '<button type="button" data-hz="find">' + esc(t.ship2) + A.ARR + '</button></div>')
          : '<div class="hz-pick">' + t.want.map(function(x){ return '<button type="button" data-hz="want" data-v="' + x[0] + '">' + esc(x[1]) + A.ARR + '</button>'; }).join('') + '</div>') +
        '<div class="hz-do">' + (q === 0 ? '<button type="button" class="btn p" data-hz="rsi">' + esc(t.go) + ' ' + A.ARR + '</button>' : '') + '<button type="button" class="hz-lnk" data-hz="skip">' + esc(t.later) + '</button></div>';
      frise(t.q.map(function(x, i){ return { l:fill(t.of, { n:i + 1 }), n:x[2], ok:i < q }; }), q, false, true);
    } else {
      var D = deck(), L = D.list, i = Math.max(0, L.findIndex(function(x){ return x.id === S.sel; })), x = L[i];
      if(!S.D && !D.m){ f = 'gate'; k = 'load'; h = '<p class="hz-why">' + esc(t.load) + '</p>'; L = []; }
      else {
        S.sel = x.id; f = x.f; k = x.id;
        h = '<p class="hz-why">' + esc(x.y) + (x.kin ? x.kin.html : '') + '</p><h1' + (String(x.h).length > 26 ? ' class="is-l"' : '') + '>' + esc(x.h) + '</h1>' +
          '<div class="hz-v">' + (x.cd ? '<small>' + esc(x.cdl) + '</small><span data-hz-cd="' + x.cd + '"' + (x.up ? ' data-up' : '') + '></span>' : esc(x.v)) + '</div>' +
          (x.w ? '<p class="hz-sub">' + esc(x.w) + '</p>' : '') +
          '<div class="hz-do"><button type="button" class="btn p" data-act="' + esc(x.act) + '">' + esc(x.b) + ' ' + A.ARR + '</button>' + (x.b2 ? '<button type="button" class="hz-lnk" data-act="' + esc(x.act2) + '">' + esc(x.b2) + '</button>' : '') + '</div>';
      }
      frise(L, i, D.more && L.length, false);
    }
    if(put(el.tx, h)) tick();
    // le texte n'entre en scène que quand le sujet change, pas à chaque rafraîchissement
    if(S.key !== k){ S.key = k; el.tx.classList.remove('is-in'); void el.tx.offsetWidth; el.tx.classList.add('is-in'); }
    if(!holo && w.CUScene) holo = w.CUScene(el.cv);
    if(holo) holo.show(f);
  }
  function frise(L, cur, more, ask){
    var t = T();
    put(el.fr, L.map(function(x, i){ return '<button type="button" data-hz="' + (ask ? 'back' : 'sel') + '" data-v="' + esc(ask ? i : x.id) + '"' + (ask && i > cur ? ' tabindex="-1"' : '') + '><small>' + esc(x.l) + '</small><b>' + esc(x.n) + '</b></button>'; }).join('') +
      (more ? '<button type="button" class="hz-re" data-hz="other"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.5-3.5L3 10M3 4v6h6M4 13a8 8 0 0 0 14.5 3.5L21 14M21 20v-6h-6"/></svg>' + esc(t.other) + '</button>' : ''));
    [].forEach.call(el.fr.children, function(b, i){ if(b.classList.contains('hz-re')) return; b.setAttribute('aria-current', i === cur); b.classList.toggle('ok', !!(L[i] && L[i].ok)); });
  }
  function line(x){ return '<button type="button" class="hz-ln' + (x.kin ? ' is-org" style="' + x.kin.css : '') + '" data-act="' + esc(x.act) + '"><span class="hz-wh' + (x.hot ? ' is-hot' : '') + '">' + esc(x.wh) + '</span><span class="hz-t"><b>' + (x.kin ? '<i class="cu-od" aria-hidden="true"></i>' : '') + esc(x.b) + '</b>' + (x.s ? '<small>' + esc(x.s) + '</small>' : '') + '</span><span class="hz-go">' + esc(x.go) + '</span></button>'; }
  function list(){
    var t = T(), m = A.mission(), nx = A.next(), deps = A.departures().filter(function(x){ return !(m && x.act === m.act); }), work = !!m || deps.some(function(x){ return !/^msg/.test(x.act); });
    var L = deps.map(function(x){ return { wh:x.wh || '', hot:x.hot, b:x.t + (x.n > 1 ? ' (' + x.n + ')' : ''), s:x.s, go:/^msg/.test(x.act) ? t.rep : t.see, act:x.act, kin:x.kin }; });
    if(nx && nx.w === 3 && !(m && nx.act === m.act)) L = [{ wh:'!', hot:true, b:nx.s, s:nx.t, go:t.see, act:nx.act }].concat(L.filter(function(x){ return x.act !== nx.act; }));
    var talk = {}; deps.forEach(function(x){ if(/^msg:/.test(x.act)) talk[x.act] = 1; });
    ((S.D && S.D.news) || []).forEach(function(x){
      if(talk[x.act] && x.k !== 'inq') return;   // déjà dans la liste par son message
      var p = x.p > 0 ? A.num(x.p) + ' aUEC' : '';
      L.push({ wh:ago(x.at), b:x.k === 'up' ? many(t.up, x.n) : fill(t[x.k], { n:x.who, o:x.o }), s:x.k === 'up' ? t.upS : x.k === 'onsale' ? fill(t.onsaleS, { p:A.num(x.p) }) : p, go:x.k === 'up' || x.k === 'onsale' ? t.see : t.rep, act:x.act });
    });
    var cut = !S.all && L.length > 5;
    put(el.ls, L.length && stepNow() > 2 ? '<section class="hz-bl"><h2>' + esc(work ? t.todo : t.since) + '</h2>' + (cut ? L.slice(0, 4) : L).map(line).join('') + (L.length > 5 ? '<button type="button" class="hz-lnk" data-hz="all">' + esc(cut ? fill(t.all, { n:L.length }) : t.less) + '</button>' : '') + '</section>' : '');
    var has = A.orders().length > 0; el.or.hidden = !has; if(has) put(el.oh, esc(t.orders));
  }
  function orga(){
    var O = w.CUOrg, t = T().o, h = '';
    if(stepNow() < 3 || !O || !O.ready()) h = '';
    else if(O.mine()) h = O.brief() || '';
    else if(O.pending && O.pending()) h = box(fill(t.sent, { n:O.pending().name || '' }), '<p>' + esc(t.sentS) + '</p>');
    else if(ls(key('cu-org-ask')) !== 'no') h = {
      ask:function(){ return box(t.q, row(['lead', 'find', 'mem', 'no'].map(function(k){ return go(k, t[k]); }))); },
      lead:function(){ return box(t.leadT, '<p>' + esc(t.leadS) + '</p>' + row([act('hz:org:new', t.mk), go('ask', t.back)])); },
      mem:function(){ return box(t.memT, '<p>' + esc(t.memS) + '</p>' + row([act('hz:org:copy', t.copy), act('hz:org:all', t.mine), go('ask', t.back)])); },
      find:function(){
        var L = (O.dir() || []).filter(function(x){ return x.door !== 'invite'; }).slice(0, 3);
        return box(t.findT, L.map(function(x){ return '<div class="hz-ln is-o" style="' + (x.color ? w.CULook.tint(x.color) : '') + '">' + O.emblem(x, 'is-s') + '<button type="button" class="hz-t" data-act="hz:org:see:' + esc(x.id) + '"><b>' + esc(x.name) + '</b><small>' + esc([many(t.mem1, x.count || 1), (x.about || '').replace(/\s+/g, ' ')].filter(Boolean).join(' · ')) + '</small></button><button type="button" class="hz-go" data-act="hz:org:join:' + esc(x.id) + '">' + esc(x.door === 'open' ? t.join : t.ask) + '</button></div>'; }).join('') + row([act('hz:org:all', t.dir), go('ask', t.back)]));
      } }[S.org]();
    put(el.og, h);
    function box(a, b){ return '<section class="hz-bl hz-or"><h2>' + esc(a) + '</h2>' + b + '</section>'; }
    function row(a){ return '<div class="hz-row">' + a.join('') + '</div>'; }
    function go(k, x){ return '<button type="button" class="hz-lnk" data-hz="org" data-v="' + k + '">' + esc(x) + '</button>'; }
    function act(k, x){ return '<button type="button" class="hz-lnk" data-act="' + k + '">' + esc(x) + '</button>'; }
  }
  function render(){
    if(!host || host.hidden || !A.me()) return;
    load();
    stage(); list(); orga();
  }
  function tick(){ if(!host || host.hidden) return; [].forEach.call(host.querySelectorAll('[data-hz-cd]'), function(n){ var x = +n.getAttribute('data-hz-cd') - Date.now(), s = cdTxt(n.hasAttribute('data-up') ? -x : x); if(n.textContent !== s) n.textContent = s; }); }

  /* ------------------------------------------------------------------ gestes */
  function pick(i){ var L = deck().list, n = L.length; if(!n) return; var c = L.findIndex(function(x){ return x.id === S.sel; }); S.sel = L[(c + i + n) % n].id; stage(); }
  async function answer(k, b){
    if(k === 'rsi'){ var i = el.tx.querySelector('[data-hz-in="rsi"]'), v = i ? i.value.trim() : ''; if(!v){ if(i) i.focus(); return; } if(await save({ rsi_handle:v })){ try{ updateProfileChip(); }catch(e){} S.step = (A.prof() || {}).ship_class ? 2 : 1; } }
    if(k === 'ship'){ var n = b.getAttribute('data-v'), id = +b.getAttribute('data-id') || 0; if(id && w.CUTrade.setShip) w.CUTrade.setShip(id); if(await save({ ship_class:n })){ S.step = 2; S.find = false; } }
    if(k === 'want'){ ls(key('cu-want'), b.getAttribute('data-v')); endStart(); }
    render();
  }
  function onClick(e){
    var b = e.target.closest('[data-hz]'); if(!b) return; var k = b.getAttribute('data-hz'), v = b.getAttribute('data-v'); e.stopPropagation();
    if(k === 'sel'){ S.sel = v; stage(); }
    else if(k === 'other'){ S.pg++; var D = deck(); S.sel = (D.list[D.m ? 1 : 0] || {}).id; stage(); }
    else if(k === 'back'){ if(+v < S.step){ S.step = +v; S.find = false; stage(); } }
    else if(k === 'skip'){ endStart(); render(); }
    else if(k === 'find'){ S.find = true; stage(); var i = el.tx.querySelector('input'); if(i) i.focus(); }
    else if(k === 'all'){ S.all = !S.all; list(); }
    else if(k === 'org'){ if(v === 'no'){ ls(key('cu-org-ask'), 'no'); toast(T().o.ok); } else { S.org = v; if(v === 'find') Promise.resolve(w.CUOrg.list()).then(orga); } orga(); }
    else answer(k, b);
  }
  function act(a){
    if(a.indexOf('hz:') !== 0) return false;
    var p = a.split(':'), O = w.CUOrg, t = T();
    if(p[1] === 'route'){ var r = S.D && S.D.route; if(r && w.CUSell){ w.CUSell.setActive(Object.assign({}, r.info, { at:Date.now() })); S.sel = 'mission'; toast(t.route.ok); render(); } }
    else if(p[1] === 'item'){ try{ openListingById(p[2], 'listing'); }catch(e){} }
    else if(p[1] === 'org'){
      if(p[2] === 'new') O.create();
      else if(p[2] === 'all') O.open('all');
      else if(p[2] === 'see') O.see(p[3]);
      else if(p[2] === 'copy') navigator.clipboard.writeText(t.o.msg).then(function(){ toast(t.o.copied); }, function(){ w.prompt(t.o.copy, t.o.msg); });
      else if(p[2] === 'join') O.join(p[3]).then(orga);
    }
    return true;
  }
  function mount(h, api){
    if(host) return; host = h; A = api;
    h.innerHTML = '<section class="hz-st"><div class="hz-holo" aria-hidden="true"><canvas></canvas></div><div class="hz-tx"></div></section><div class="hz-fr"></div><div></div><section class="hz-bl hz-ord sp-legacy-orders" hidden><h2></h2><div data-sp-slot="orders"></div></section><div></div>';
    var c = h.children; el = { st:c[0], cv:c[0].querySelector('canvas'), tx:c[0].children[1], fr:c[1], ls:c[2], or:c[3], oh:c[3].children[0], og:c[4] };
    h.addEventListener('click', onClick);
    h.addEventListener('input', function(e){ if(e.target.getAttribute('data-hz-in') === 'ship'){ var o = h.querySelector('[data-hz-ships]'); if(o) o.innerHTML = e.target.value.trim() ? shipsHtml(e.target.value.trim()) : ''; } });
    h.addEventListener('keydown', function(e){
      if(e.key === 'Enter' && e.target.getAttribute('data-hz-in') === 'rsi'){ e.preventDefault(); answer('rsi'); }
      if(stepNow() > 2 && e.target.closest('.hz-fr') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')){ pick(e.key === 'ArrowRight' ? 1 : -1); var b = el.fr.querySelector('[aria-current="true"]'); if(b) b.focus(); }
    });
    // glisser la scène du doigt : le choix suivant ou précédent
    var x0 = null, y0 = 0;
    el.st.addEventListener('touchstart', function(e){ x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive:true });
    el.st.addEventListener('touchend', function(e){ if(x0 === null) return; var p = e.changedTouches[0], dx = p.clientX - x0; if(stepNow() > 2 && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(p.clientY - y0)) pick(dx < 0 ? 1 : -1); x0 = null; }, { passive:true });
    w.addEventListener('cu-look', function(){ if(holo) requestAnimationFrame(holo.paint); });
    w.addEventListener('cu-sell-route', render);
    setInterval(tick, 1000);
    // vaisseaux proposés au départ guidé : la liste de Commerce, demandée seulement s'il en a besoin
    if(stepNow() < 3 && w.CUTrade && w.CUTrade.loadShips) w.CUTrade.loadShips().then(render, function(){});
  }
  w.CUPont = { mount:mount, render:render, act:act, stale:function(){ S.at = 0; } };
})();
