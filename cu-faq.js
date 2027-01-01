/* =====================================================================
   COURIERS UNITED · Page FAQ (menu « Plus », pied de page), refaite le 30/12/2026
   Peu de questions, des réponses de deux phrases : on choisit un sujet, on n'en voit que cinq ou six à la fois. La recherche fouille dans tout.
   Règle : 6 questions au plus par sujet. Une nouveauté remplace ou complète une réponse, elle n'en ajoute une que si le joueur ne peut pas deviner.
     window.CUFaq.open('overlay') : ouvre la page sur un sujet.
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document, el = null, S = { t:'start', q:'', open:-1 };
  // sujet : [clé, pictogramme en points, titre] ; question : [question, réponse, bouton facultatif [texte, action]]
  var TX = {
    fr:{ h:'Une question ?', ph:'Chercher : payer, SOS, bannière…', tour:'Revoir la visite guidée', none:'Rien là-dessus.', noneS:'Pose ta question sur notre Discord, on te répond vite.', ask:'Demander sur Discord', res:['1 réponse', '{n} réponses'], more:'Pas trouvé ? Demande sur Discord',
      t:[
        ['start', 'plan', 'Démarrer', [
          ['C\'est quoi Couriers United ?', 'Un site pour jouer ensemble à Star Citizen : des jobs entre joueurs, des équipages, des livraisons, un marché et des routes de commerce. Tout se paie en aUEC, dans le jeu.'],
          ['C\'est gratuit ? Officiel ?', 'Gratuit, oui. Officiel, non : c\'est un projet de joueurs, sans lien avec Cloud Imperium Games.'],
          ['Que voyez-vous de mon compte Discord ?', 'Ton pseudo, ton avatar et ton identifiant. Jamais ton mot de passe ni tes messages.'],
          ['Comment gagner un cadre animé ?', 'En montant de rang et avec certains succès. Ton dashboard montre toujours le prochain à ta portée.', ['Voir ma carrière', 'orders']],
          ['Comment changer le style du site ?', 'Clique sur ton nom, puis « Apparence » : quatre styles, plus celui de ton organisation si elle en a un.'],
          ['Je peux passer ma musique ?', 'Oui : « Radio », puis « Crée ta radio », avec 10 morceaux au plus. Un admin l\'écoute avant qu\'elle passe à l\'antenne.']
        ]],
        ['jobs', 'job', 'Jobs et SOS', [
          ['Comment marche un job ?', 'Un joueur le publie, tu l\'acceptes, vous jouez. Il valide ensuite ta participation et te paie en aUEC, dans le jeu.', ['Voir les jobs', 'jobs']],
          ['Comment publier un job ou une sortie ?', '« Créer », puis une question par écran. Les inscrits et les preuves à valider sont dans « Mes jobs ».', ['Créer', 'create']],
          ['Je suis à terre, qui vient ?', 'Appuie sur « SOS » : ton lieu, ta prime, et tous les pilotes en ligne sont prévenus. Accepte ensuite l\'invitation de groupe de ton secouriste, en jeu.'],
          ['Comment dire que je suis disponible ?', 'Avec « Ma dispo », en haut de Jobs : équipage, livraisons ou les deux, de 1 à 4 heures. Elle se coupe toute seule.'],
          ['Et si j\'abandonne une mission ?', 'Tu peux te retirer tant qu\'elle n\'est pas validée. Ça reste visible dans ton historique.']
        ]],
        ['trade', 'route', 'Trade et raffinerie', [
          ['Comment mes routes sont-elles choisies ?', 'On croise les prix et les stocks relevés par la communauté (UEX) avec ta soute, ton budget et ton lieu. Tu reçois trois routes au plus.', ['Chercher une route', 'trade']],
          ['Pourquoi pas les mêmes routes que UEX ?', 'Celles que tout le monde fait ont souvent un stock vide : on les fait passer après les autres. Et quand un joueur prend une route, son stock lui est réservé 90 minutes.'],
          ['Le prix est différent en jeu, c\'est normal ?', 'Oui, ce sont des relevés de joueurs, et les durées sont des estimations. Regarde le terminal avant d\'acheter.'],
          ['Ma cargaison est volée, où la vendre ?', 'Dans Trade, « Vente », active « Marchandises volées » : il ne reste que les terminaux qui ne posent pas de questions.'],
          ['Comment suivre une raffinerie ?', 'Note le minerai, le lieu et le temps restant. Une alerte te prévient quand c\'est prêt, sur le site et en jeu.', ['Lancer un compte à rebours', 'refinery']]
        ]],
        ['shop', 'tag', 'Acheter, vendre, livrer', [
          ['Comment acheter un objet ?', 'Ouvre l\'annonce, « Je suis intéressé », et le vendeur te répond en message. L\'échange et le paiement se font en jeu.', ['Voir le market', 'market']],
          ['Comment ouvrir ma boutique ?', '« Ma boutique », puis « Personnaliser » : un nom, une bannière, et tu es en ligne.', ['Ma boutique', 'company']],
          ['Comment me faire livrer ?', '« Créer », « Nouvelle commande » : tu choisis les objets et le lieu, un coursier fait le reste. Le prix des objets et sa commission s\'affichent avant de confirmer.'],
          ['Comment devenir coursier ?', 'Dans Jobs, « Livraisons coursier », « Postuler ». Il faut un message de motivation et accepter la charte, puis un admin te répond en message.'],
          ['Vendre ou acheter des lieux de la Map ?', 'C\'est un « data package », sur le Market : l\'acheteur voit les ressources, pas les positions. Il paie en jeu, le vendeur valide, et les lieux arrivent sur sa Map, pour lui et son organisation s\'il veut, sans revente.'],
          ['Comment éviter les arnaques ?', 'Regarde ses ventes, ses missions réussies et ses upvotes, et fais les gros échanges en plusieurs fois. Un problème ? Écris-nous sur Discord avec des captures.']
        ]],
        ['org', 'wing', 'Organisations', [
          ['Comment créer mon organisation ?', '« Organisation », puis « Créer mon organisation ». À la fin, tu reçois un lien : colle-le sur ton Discord, un clic et tes membres sont dedans.', ['Mon organisation', 'org']],
          ['Comment réserver une sortie à mes membres ?', 'Crée-la comme d\'habitude, et réponds « ton organisation » à la dernière question. Il manque du monde ? « Ouvrir à tous » sur sa fiche.'],
          ['Nos jobs peuvent-ils arriver sur notre Discord ?', 'Oui, onglet « Discord » : invite le bot et colle le lien du salon. Vos jobs réservés n\'arrivent que chez vous.'],
          ['Que peuvent faire les officiers ?', 'Inviter, accepter, exclure, écrire l\'ordre du jour et régler le Discord. Le chef garde le thème, les officiers et la suppression.']
        ]],
        ['map', 'outpost', 'Map', [
          ['À quoi sert la Map ?', 'À garder tes bons coins et à y retourner. Clique sur la planète, colle ton /showlocation ou des coordonnées de la starmap (-13.895°, 69.126°), note le lieu, et l\'overlay t\'y guide.', ['Ouvrir la Map', 'map']],
          ['C\'est quoi OM-3, sur la fiche d\'un lieu ?', 'Un des six repères orbitaux du jeu : saute dessus et tu finis au plus près. La distance qui reste est arrondie.'],
          ['Qui voit mes lieux ?', 'Toi seul, ou tous les membres de ton organisation : tu choisis en l\'enregistrant. Un lieu perso te suit, même si tu changes d\'organisation.'],
          ['Le relief est-il le vrai ?', 'Oui, partout où on peut se poser, sauf ArcCorp : CU le calcule à partir des données du jeu, à quelques mètres près. C\'est une carte de fans, pas un outil officiel.'],
          ['Ma position est-elle gardée ?', 'Non. Ton /showlocation est lu sur ton PC, et un lieu n\'est gardé que si tu choisis de le noter.']
        ]],
        ['overlay', 'station', 'Overlay en jeu', [
          ['C\'est quoi l\'overlay ?', 'Une petite app Windows gratuite qui pose le site par-dessus Star Citizen. Alt+F6 l\'ouvre et la range.', ['Voir l\'overlay', 'ingame']],
          ['Est-ce que ça touche au jeu ?', 'Non. C\'est une fenêtre à part, comme Discord : elle ne modifie rien et ne lit pas la mémoire du jeu.'],
          ['Je ne le vois pas en jeu', 'Passe Star Citizen en Fenêtré ou en Plein écran fenêtré, puis appuie sur Alt+F6.'],
          ['Comment voir mon état en direct ?', 'Bouton « Relier » dans l\'overlay. Dans le jeu, Options › Comms, FOIP, VR & Head Tracking, tout en bas : Game Telemetry sur Yes, puis copie la Passphrase. Rien n\'est envoyé ni gardé.'],
          ['Comment me faire guider vers un lieu ?', 'Ouvre-le dans la Map, « M\'y guider », puis tape /showlocation dans le chat du jeu. S\'il te dit de sauter quelque part, retape la commande après le saut : une route se dessine devant ton vaisseau.']
        ]]
      ] },
    en:{ h:'Got a question?', ph:'Search: payment, SOS, banner…', tour:'Replay the guided tour', none:'Nothing on that.', noneS:'Ask on our Discord, we answer fast.', ask:'Ask on Discord', res:['1 answer', '{n} answers'], more:'Can\'t find it? Ask on Discord',
      t:[
        ['start', 'plan', 'Getting started', [
          ['What is Couriers United?', 'A site to play Star Citizen together: jobs between players, crews, deliveries, a market and trade routes. Everything is paid in aUEC, in game.'],
          ['Is it free? Official?', 'Free, yes. Official, no: it\'s made by players and not affiliated with Cloud Imperium Games.'],
          ['What do you see of my Discord account?', 'Your name, your avatar and your ID. Never your password or your messages.'],
          ['How do I earn an animated frame?', 'By ranking up and with some achievements. Your dashboard always shows the next one within reach.', ['See my career', 'orders']],
          ['How do I change the site\'s style?', 'Click your name, then "Appearance": four styles, plus your organization\'s if it has one.'],
          ['Can I play my own music?', 'Yes: "Radio", then "Create your radio", with up to 10 tracks. An admin listens to it before it goes on air.']
        ]],
        ['jobs', 'job', 'Jobs and SOS', [
          ['How does a job work?', 'A player posts it, you accept it, you play. They then approve your part and pay you in aUEC, in game.', ['See jobs', 'jobs']],
          ['How do I post a job or an outing?', '"Create", then one question per screen. Sign-ups and proofs to approve are in "My jobs".', ['Create', 'create']],
          ['I\'m down, who comes?', 'Press "SOS": your place, your reward, and every pilot online is alerted. Then accept your rescuer\'s party invite, in game.'],
          ['How do I say I\'m available?', 'With "My availability", at the top of Jobs: crew, deliveries or both, for 1 to 4 hours. It turns itself off.'],
          ['What if I drop a mission?', 'You can withdraw until it\'s approved. It stays visible in your history.']
        ]],
        ['trade', 'route', 'Trade and refinery', [
          ['How are my routes chosen?', 'We cross prices and stocks reported by the community (UEX) with your hold, your budget and your location. You get three routes at most.', ['Find a route', 'trade']],
          ['Why not the same routes as UEX?', 'The ones everybody runs are often out of stock, so we rank them lower. And when a player takes a route, its stock is held for them for 90 minutes.'],
          ['The price differs in game, is that normal?', 'Yes, these are player reports, and trip times are estimates. Check the terminal before you buy.'],
          ['My cargo is stolen, where do I sell it?', 'In Trade, "Sell", turn on "Stolen goods": only the terminals that ask no questions remain.'],
          ['How do I track a refinery?', 'Note the ore, the place and the time left. An alert tells you when it\'s ready, on the site and in game.', ['Start a countdown', 'refinery']]
        ]],
        ['shop', 'tag', 'Buy, sell, deliver', [
          ['How do I buy an item?', 'Open the listing, "I\'m interested", and the seller replies in your messages. The trade and the payment happen in game.', ['See the market', 'market']],
          ['How do I open my shop?', '"My shop", then "Customize": a name, a banner, and you\'re live.', ['My shop', 'company']],
          ['How do I get something delivered?', '"Create", "New order": you pick the items and the place, a courier does the rest. The item price and their commission show before you confirm.'],
          ['How do I become a courier?', 'In Jobs, "Courier deliveries", "Apply". You need to write why and accept the charter, then an admin replies in your messages.'],
          ['Can I sell or buy Map places?', 'It\'s a "data package", on the Market: buyers see the resources, not the positions. They pay in game, the seller confirms, and the places land on their Map, for them and their organization if they like, with no resale.'],
          ['How do I avoid scams?', 'Look at their sales, completed missions and upvotes, and split big trades. A problem? Message us on Discord with screenshots.']
        ]],
        ['org', 'wing', 'Organizations', [
          ['How do I create my organization?', '"Organization", then "Create my organization". You end with a link: drop it on your Discord, one click and your members are in.', ['My organization', 'org']],
          ['How do I keep an outing for my members?', 'Create it as usual and answer "your organization" to the last question. Short on people? "Open to all" on its page.'],
          ['Can our jobs show up on our Discord?', 'Yes, "Discord" tab: invite the bot and paste the channel link. Your reserved jobs only go to your server.'],
          ['What can officers do?', 'Invite, accept, remove, write the order of the day and set up Discord. The leader keeps the theme, the officers and deletion.']
        ]],
        ['map', 'outpost', 'Map', [
          ['What is the Map for?', 'Keeping your good spots and getting back to them. Click the planet, paste your /showlocation or starmap coordinates (-13.895°, 69.126°), save the place, and the overlay guides you there.', ['Open the Map', 'map']],
          ['What is OM-3 on a place\'s page?', 'One of the game\'s six orbital markers: jump to it and you end up closest. The remaining distance is rounded.'],
          ['Who can see my places?', 'Only you, or every member of your organization: you choose when you save it. A personal place follows you, even if you change organization.'],
          ['Is the relief real?', 'Yes, everywhere you can land except ArcCorp: CU computes it from the game\'s data, to within a few meters. It\'s a fan-made map, not an official tool.'],
          ['Is my position kept?', 'No. Your /showlocation is read on your PC, and a place is kept only if you choose to save it.']
        ]],
        ['overlay', 'station', 'In-game overlay', [
          ['What is the overlay?', 'A small free Windows app that puts the site on top of Star Citizen. Alt+F6 opens it and puts it away.', ['See the overlay', 'ingame']],
          ['Does it touch the game?', 'No. It\'s a separate window, like Discord: it changes nothing and doesn\'t read the game\'s memory.'],
          ['I can\'t see it in game', 'Switch Star Citizen to Windowed or Borderless, then press Alt+F6.'],
          ['How do I see my live status?', '"Link" button in the overlay. In game, Options › Comms, FOIP, VR & Head Tracking, at the very bottom: Game Telemetry to Yes, then copy the Passphrase. Nothing is sent or kept.'],
          ['How do I get guided to a place?', 'Open it on the Map, "Guide me there", then type /showlocation in the game chat. If it tells you to jump somewhere, type it again after the jump: a road shows up in front of your ship.']
        ]]
      ] }
  };
  // le mot du joueur → les mots des réponses
  var SYN = { payer:['paie', 'paiement'], paye:['paie', 'paiement'], argent:['auec', 'paie'], prix:['prix'], bot:['discord'], logo:['banniere', 'boutique'], banniere:['banniere', 'cadre'], theme:['style'], couleur:['style'], guilde:['organisation'], orga:['organisation'], secours:['sos'], medic:['sos'], arnaque:['arnaque'], scam:['arnaque', 'scams'], livraison:['livr'], dispo:['disponible'], reputation:['upvote'], installer:['overlay'], telecharger:['overlay'], musique:['musique', 'radio'], groupe:['organisation'], crew:['equipage', 'crew'], pay:['paid', 'pay'], money:['auec', 'paid'], color:['style'], colour:['style'], guild:['organization'], install:['overlay'], download:['overlay'], music:['music', 'radio'], delivery:['deliver'] };
  function L(){ return w.CU.lang() === 'en' ? 'en' : 'fr'; }
  function norm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
  function row(q, i){ var e = w.CU.esc, on = S.open === i; return '<div class="fq-q' + (on ? ' on' : '') + '"><button type="button" aria-expanded="' + on + '" data-fq="q" data-v="' + i + '"><span>' + e(q[0]) + '</span><i aria-hidden="true"></i></button><div class="fq-a"><div><p>' + e(q[1]) + '</p>' + (q[2] ? '<button type="button" class="btn-secondary" data-fq="go" data-v="' + q[2][1] + '">' + e(q[2][0]) + '</button>' : '') + '</div></div></div>'; }
  function list(){
    var t = TX[L()], v = norm(S.q.trim()); if(!v) return t.t.filter(function(x){ return x[0] === S.t; })[0][3];
    var ws = v.split(/[^a-z0-9]+/).filter(function(k){ return k.length > 2; }).map(function(k){ var s = SYN[k] || []; return [k.length > 5 ? k.slice(0, k.length - 2) : k].concat(s); }); if(!ws.length) return []; return [].concat.apply([], t.t.map(function(x){ return x[3]; })).map(function(q){ var a = norm(q[0]), b = norm(q[1]), n = 0; ws.forEach(function(l){ var has = function(x){ return l.some(function(k){ return x.indexOf(k) >= 0; }); }; n += has(a) ? 3 : has(b) ? 1 : -50; }); return [n, q]; }).filter(function(x){ return x[0] > 0; }).sort(function(a, b){ return b[0] - a[0]; }).map(function(x){ return x[1]; }).slice(0, 6);
  }
  function paint(){
    var t = TX[L()], e = w.CU.esc, l = list(), s = !!S.q.trim(), box = el.querySelector('.fq-l'), cur = t.t.filter(function(x){ return x[0] === S.t; })[0];
    [].forEach.call(el.querySelectorAll('[data-fq="t"]'), function(b){ b.setAttribute('aria-selected', !s && b.getAttribute('data-v') === S.t); }); el.classList.toggle('is-q', s);
    box.innerHTML = '<h2>' + e(s ? t.res[l.length > 1 ? 1 : 0].replace('{n}', l.length) : cur[2]) + '</h2>' + (l.length ? l.map(row).join('') : '');
    if(!l.length) box.innerHTML = w.CUDots.empty({ k:'find', t:t.none, s:t.noneS, btn:'<button type="button" class="btn-primary" data-fq="dis">' + e(t.ask) + '</button>' });
  }
  function build(){
    var t = TX[L()], e = w.CU.esc; el.__lang = L(); S.q = '';
    el.innerHTML = '<div class="fq-h"><label class="fq-s"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.5 4a6.500 6.500 0 1 0 .01 0zM15.500 15.500 20.500 20.500"/></svg><input type="search" placeholder="' + e(t.ph) + '" aria-label="' + e(t.h) + '" autocomplete="off"></label></div>' +
      '<div class="fq-b"><nav class="fq-t" role="tablist">' + t.t.map(function(x){ return '<button type="button" role="tab" data-fq="t" data-v="' + x[0] + '"><cu-pt k="' + x[1] + '"></cu-pt><span>' + e(x[2]) + '</span></button>'; }).join('') + '</nav><div class="fq-l" aria-live="polite"></div></div>' +
      '<footer class="fq-f"><button type="button" class="mk-link" data-fq="dis">' + e(t.more) + '</button><button type="button" class="mk-link" data-fq="tour">' + e(t.tour) + '</button></footer>';
    el.querySelector('input').addEventListener('input', function(){ S.q = this.value; S.open = S.q.trim() ? 0 : -1; paint(); });
    paint();
  }
  function onClick(ev){
    var b = ev.target.closest('[data-fq]'); if(!b) return; var a = b.getAttribute('data-fq'), v = b.getAttribute('data-v');
    if(a === 't'){ S.t = v; S.open = -1; S.q = ''; el.querySelector('input').value = ''; paint(); }
    else if(a === 'q'){ var i = +v, was = S.open; S.open = was === i ? -1 : i; [].forEach.call(el.querySelectorAll('.fq-q'), function(q, n){ q.classList.toggle('on', n === S.open); q.firstChild.setAttribute('aria-expanded', n === S.open); }); }
    else if(a === 'go') w.CU.go(v);
    else if(a === 'dis'){ var l = d.querySelector('a[href*="discord.gg"], a[href*="discord.com/invite"]'); if(l) w.open(l.href, '_blank', 'noopener'); }
    else if(a === 'tour'){ var on = false; try{ on = !!(session && session.user); }catch(e){} if(!on){ try{ needLogin('generic'); }catch(e){} return; } w.CU.go('orders'); setTimeout(function(){ try{ w.CUTour.start(); }catch(e){} }, 250); }
  }
  function ready(fn){ if(w.CU) fn(); else setTimeout(function(){ ready(fn); }, 50); }
  ready(function(){
    var anchor = d.getElementById('view-client-dash'); if(!anchor) return;
    el = d.createElement('div'); el.id = 'cuFaqPage'; el.className = 'cu-page fq'; el.hidden = true; el.addEventListener('click', onClick); anchor.parentNode.insertBefore(el, anchor);
    w.CU.register('faq', { el:function(){ return el; }, onShow:function(){ if(el.__lang !== L() || !el.firstChild) build(); } });
    var orig = w.setLang; if(typeof orig === 'function') w.setLang = function(){ var r = orig.apply(this, arguments); if(!el.hidden) build(); else el.__lang = null; return r; };
  });
  w.CUFaq = { open:function(t){ S.t = t; S.open = -1; w.CU.go('faq'); if(el && el.firstChild){ el.querySelector('input').value = ''; S.q = ''; paint(); } } };
})();
