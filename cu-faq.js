/* =====================================================================
   COURIERS UNITED · Page FAQ (onglet « FAQ » du menu)
   Module autonome : s'enregistre auprès du shell (window.CU) et ne touche
   à aucune donnée. Textes FR + EN.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  function ready(fn){ if(window.CU) fn(); else setTimeout(function(){ ready(fn); }, 50); }

  var TXT = {
    fr:{
      k:'Centre d\'aide · Couriers United', a:'Questions', b:'fréquentes',
      l:'Tout ce qu\'il faut savoir pour acheter, vendre, livrer et décrocher des jobs entre joueurs.',
      ph:'Rechercher une question…', none:'Aucune réponse ne correspond. Pose ta question sur Discord, on te répond vite.',
      cats:'Catégories', count:'{n} questions', cap:'Canal d\'assistance',
      sec:[
        { id:'gen', t:'Démarrer', s:'Le site en deux minutes.', q:[
          ['C\'est quoi Couriers United ?','Une place de marché et un réseau de livraison entre joueurs de Star Citizen. Tu peux acheter et vendre des objets et des blueprints, te faire livrer par un coursier, ou publier et accepter des jobs.'],
          ['C\'est gratuit ?','Oui, entièrement. Tu te connectes avec Discord et tu ne paies rien au site. Tous les échanges se règlent en aUEC, dans le jeu.'],
          ['Dois-je avoir un compte pour regarder ?','Non. Le marché, les blueprints, les objets recherchés et le tableau des jobs se consultent sans compte. La connexion n\'est demandée que pour agir (acheter, vendre, livrer, accepter un job).'],
          ['Qu\'est-ce que vous voyez de mon compte Discord ?','Seulement ton pseudo et ton avatar. Jamais ton mot de passe ni tes messages.'],
          ['C\'est un site officiel ?','Non. C\'est un projet communautaire, non affilié à Cloud Imperium Games. Star Citizen® est une marque de Cloud Imperium Rights LLC.']
        ]},
        { id:'buy', t:'Acheter', s:'Annonces, blueprints et objets recherchés.', q:[
          ['Comment acheter un objet ?','Ouvre l\'annonce, clique sur « Je suis intéressé » et envoie ta demande (quantité, et une offre si le prix est négociable). Le vendeur te répond dans la messagerie, puis vous vous retrouvez en jeu pour l\'échange.'],
          ['C\'est quoi un blueprint sur le marché ?','Un objet fabriqué à la demande par un joueur qui possède le plan. Selon l\'annonce, tu fournis les matériaux ou tu prends la version clé en main.'],
          ['Je ne trouve pas ce que je cherche.','Publie un « objet recherché » : les vendeurs qui l\'ont peuvent te faire une proposition directement.'],
          ['Comment payer ?','En aUEC, dans le jeu, au moment de la remise. Le site ne touche jamais à ton argent.']
        ]},
        { id:'deliv', t:'Livraison', s:'Se faire livrer par un coursier.', q:[
          ['Comment fonctionne une commande livrée ?','Tu choisis des objets vendus en boutique dans le jeu, un système et un lieu de livraison. Un coursier accepte, achète la marchandise, la transporte et te la remet sur place.'],
          ['Combien coûte une livraison ?','Le prix des objets plus la commission du coursier (déplacement et risque). Le total est affiché avant que tu confirmes.'],
          ['Comment suivre ma commande ?','Dans l\'onglet Commandes : en attente, acceptée, marchandise achetée, en transit, livrée. Tu peux écrire au coursier à tout moment.'],
          ['Puis-je annuler ?','Oui, tant que le coursier n\'a pas encore acheté la marchandise.']
        ]},
        { id:'sell', t:'Vendre', s:'Ton shop, tes annonces, ta vitrine.', q:[
          ['Comment ouvrir mon shop ?','Va dans « Mon shop » : nom, description, couleur, logo, et c\'est en ligne. C\'est gratuit et ça prend deux minutes.'],
          ['Que puis-je vendre ?','Des objets (avec prix, stock, négociable ou non) et des blueprints fabriqués à la demande. Tu peux aussi répondre aux objets recherchés.'],
          ['Comment me faire remarquer ?','Partage le lien de ton shop, personnalise-le (couleur, texture, widgets, cadres débloqués) et grimpe au classement de la semaine. Un shop est mis en avant chaque jour.'],
          ['C\'est quoi les rangs vendeur ?','Novice, Trader, Merchant puis Tycoon (à 5, 15 et 25 ventes). Chaque rang débloque des cadres animés pour ton shop.']
        ]},
        { id:'courier', t:'Coursier', s:'Livrer et progresser.', q:[
          ['Comment devenir coursier ?','Fais ta demande depuis l\'onglet Coursier. Un administrateur valide ton accès.'],
          ['Comment je gagne de l\'argent ?','Tu touches la commission de chaque livraison. Ta marge totale est affichée dans ton espace coursier.'],
          ['C\'est quoi « disponible pour livrer » ?','Un interrupteur qui indique aux clients que tu prends des commandes en ce moment.'],
          ['Les rangs coursier ?','Rookie, Junior, Senior puis Master (à 5, 15 et 25 livraisons). Les succès et les rangs débloquent des cadres pour ton shop.']
        ]},
        { id:'jobs', t:'Jobs', s:'Contrats entre joueurs : primes, équipages, taxis…', q:[
          ['C\'est quoi un job ?','Une mission publiée par un joueur (le jobber) que n\'importe quel joueur connecté peut accepter : prime sur une cible, recrutement d\'équipage, taxi, escorte, ravitaillement, minage, salvage…'],
          ['Légal ou pirate ?','Chaque job est marqué Légal ou Pirate. Tu peux filtrer le tableau selon ton style de jeu.'],
          ['Comment accepter un job ?','Ouvre le job et clique sur « Accepter ». S\'il a plusieurs places (un équipage par exemple), plusieurs joueurs peuvent l\'accepter jusqu\'à ce qu\'il soit complet.'],
          ['Et la preuve pour une prime ?','Quand le job demande une preuve, tu envoies une capture d\'écran une fois la mission faite. Le jobber la valide ou la refuse.'],
          ['Quand suis-je payé ?','Quand le jobber a validé ta mission, il te paie la récompense en aUEC, dans le jeu.'],
          ['Je publie un job, je fais quoi ensuite ?','Suis-le dans « Mes jobs » : qui l\'a accepté, les preuves à valider, et clôture-le quand c\'est fini.']
        ]},
        { id:'safe', t:'Sécurité', s:'Échanger en confiance.', q:[
          ['Comment éviter les arnaques ?','Regarde le profil, les ventes et les upvotes de la personne. Pour les gros montants, fais l\'échange en plusieurs fois ou passe par un coursier de confiance.'],
          ['À quoi servent les upvotes ?','À montrer qu\'un échange s\'est bien passé. Ils font monter les shops et les coursiers fiables.'],
          ['Un problème avec un joueur ?','Écris-nous sur le Discord de Couriers United avec les captures d\'écran. L\'équipe peut suspendre un compte.']
        ]}
      ]
    },
    en:{
      k:'Help center · Couriers United', a:'Frequently asked', b:'questions',
      l:'Everything you need to buy, sell, deliver and land jobs between players.',
      ph:'Search a question…', none:'No answer matches. Ask on Discord, we reply fast.',
      cats:'Categories', count:'{n} questions', cap:'Support channel',
      sec:[
        { id:'gen', t:'Getting started', s:'The site in two minutes.', q:[
          ['What is Couriers United?','A marketplace and delivery network between Star Citizen players. You can buy and sell items and blueprints, get things delivered by a courier, or post and accept jobs.'],
          ['Is it free?','Yes, completely. You sign in with Discord and pay nothing to the site. Every trade is settled in aUEC, in game.'],
          ['Do I need an account to browse?','No. The market, blueprints, wanted items and the job board are open to everyone. Signing in is only needed to act (buy, sell, deliver, accept a job).'],
          ['What do you see from my Discord account?','Only your username and avatar. Never your password or your messages.'],
          ['Is this an official site?','No. It\'s a community project, not affiliated with Cloud Imperium Games. Star Citizen® is a trademark of Cloud Imperium Rights LLC.']
        ]},
        { id:'buy', t:'Buying', s:'Listings, blueprints and wanted items.', q:[
          ['How do I buy an item?','Open the listing, click "I\'m interested" and send your request (quantity, and an offer if the price is negotiable). The seller replies in the messenger, then you meet in game for the trade.'],
          ['What is a blueprint on the market?','An item crafted to order by a player who owns the blueprint. Depending on the listing, you bring the materials or take the ready-made version.'],
          ['I can\'t find what I want.','Post a "wanted item": sellers who have it can make you an offer directly.'],
          ['How do I pay?','In aUEC, in game, on hand-over. The site never touches your money.']
        ]},
        { id:'deliv', t:'Delivery', s:'Get it delivered by a courier.', q:[
          ['How does a delivered order work?','You pick items sold in in-game shops, a system and a delivery spot. A courier accepts, buys the cargo, hauls it and hands it over on site.'],
          ['How much does delivery cost?','The item price plus the courier commission (travel and risk). The total is shown before you confirm.'],
          ['How do I track my order?','In the Orders tab: pending, accepted, cargo bought, in transit, delivered. You can message the courier any time.'],
          ['Can I cancel?','Yes, as long as the courier hasn\'t bought the cargo yet.']
        ]},
        { id:'sell', t:'Selling', s:'Your shop, your listings, your showcase.', q:[
          ['How do I open my shop?','Go to "My shop": name, description, color, logo, and you\'re live. It\'s free and takes two minutes.'],
          ['What can I sell?','Items (price, stock, negotiable or not) and blueprints crafted to order. You can also answer wanted items.'],
          ['How do I get noticed?','Share your shop link, customize it (color, texture, widgets, unlocked frames) and climb the weekly leaderboard. One shop is featured every day.'],
          ['What are seller ranks?','Novice, Trader, Merchant then Tycoon (at 5, 15 and 25 sales). Each rank unlocks animated frames for your shop.']
        ]},
        { id:'courier', t:'Courier', s:'Deliver and level up.', q:[
          ['How do I become a courier?','Apply from the Courier tab. An administrator approves your access.'],
          ['How do I earn money?','You keep the commission of every delivery. Your total margin is shown in your courier space.'],
          ['What is "available for delivery"?','A switch that tells clients you\'re taking orders right now.'],
          ['Courier ranks?','Rookie, Junior, Senior then Master (at 5, 15 and 25 deliveries). Achievements and ranks unlock frames for your shop.']
        ]},
        { id:'jobs', t:'Jobs', s:'Player contracts: bounties, crews, taxis…', q:[
          ['What is a job?','A mission posted by a player (the jobber) that any signed-in player can accept: bounty on a target, crew recruitment, taxi, escort, supply, mining, salvage…'],
          ['Lawful or pirate?','Every job is tagged Lawful or Pirate. You can filter the board to match your playstyle.'],
          ['How do I accept a job?','Open the job and click "Accept". If it has several slots (a crew for instance), several players can accept until it\'s full.'],
          ['What about proof for a bounty?','When the job requires proof, you upload a screenshot once the mission is done. The jobber approves or rejects it.'],
          ['When do I get paid?','Once the jobber approves your mission, they pay the reward in aUEC, in game.'],
          ['I posted a job, now what?','Follow it in "My jobs": who accepted, proofs to review, and close it when it\'s done.']
        ]},
        { id:'safe', t:'Safety', s:'Trade with confidence.', q:[
          ['How do I avoid scams?','Check the person\'s profile, sales and upvotes. For big amounts, split the trade or use a trusted courier.'],
          ['What are upvotes for?','They show a trade went well, and push reliable shops and couriers up.'],
          ['A problem with a player?','Message us on the Couriers United Discord with screenshots. The team can suspend an account.']
        ]}
      ]
    }
  };

  function scene(){
    // transmission : antenne, ondes, signal défilant
    var pts = []; for(var i = 0; i <= 60; i++){ pts.push((180 + i * 4.8).toFixed(1) + ',' + (104 + Math.sin(i * .55) * (14 + (i % 7))).toFixed(1)); }
    return '<defs><pattern id="cgF" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="cs-g"/></pattern></defs>' +
      '<rect width="480" height="200" fill="url(#cgF)"/>' +
      '<g class="cs-t"><text x="14" y="22">COMMS // HELP DESK</text><text x="466" y="22" text-anchor="end">CH 07</text></g>' +
      '<g class="cs-ant" transform="translate(96 150)"><path d="M0 0 L-20 30 M0 0 L20 30 M0 0 V-62" /><circle cy="-62" r="4" class="tip"/>' +
      '<circle cy="-62" r="16" class="wv"/><circle cy="-62" r="30" class="wv b"/><circle cy="-62" r="44" class="wv c"/></g>' +
      '<polyline class="cs-wave" points="' + pts.join(' ') + '"/>' +
      '<g class="cs-bars">' + Array.apply(null, Array(18)).map(function(_, i){ return '<rect x="' + (184 + i * 15.8) + '" y="160" width="9" height="22" style="--i:' + i + '"/>'; }).join('') + '</g>';
  }

  function build(el){
    var L = window.CU.lang(), t = TXT[L], esc = window.CU.esc;
    var total = 0; t.sec.forEach(function(s){ total += s.q.length; });
    var html =
      '<header class="cu-hero cu-faq-hero"><div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div>' +
      '<h1 class="cu-hero-t">' + esc(t.a) + ' <span>' + esc(t.b) + '</span></h1>' +
      '<p class="cu-hero-l">' + esc(t.l) + '</p>' +
      '<label class="cu-faq-search"><span class="cu-faq-lens" aria-hidden="true"></span><input type="search" id="cuFaqQ" placeholder="' + esc(t.ph) + '" autocomplete="off"></label>' +
      '</div>' + window.CU.sceneHtml('faqComms', t.cap) + '</header>' +
      '<div class="cu-faq-body"><nav class="cu-faq-nav" aria-label="' + esc(t.cats) + '"><div class="cu-faq-nav-h">' + esc(t.cats) + ' <em>' + esc(t.count.replace('{n}', total)) + '</em></div>' +
      t.sec.map(function(s, i){ return '<button type="button" data-go="' + s.id + '"><span>0' + (i + 1) + '</span>' + esc(s.t) + '<em>' + s.q.length + '</em></button>'; }).join('') +
      '</nav><div class="cu-faq-main">' +
      t.sec.map(function(s, i){
        return '<section class="cu-faq-sec" id="cuFaq-' + s.id + '">' +
          '<header class="cu-sec-h"><span class="cu-sec-k">0' + (i + 1) + '</span><div class="cu-sec-tt"><h2>' + esc(s.t) + '</h2><p>' + esc(s.s) + '</p></div></header>' +
          '<div class="cu-faq">' + s.q.map(function(q){ return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div></section>';
      }).join('') +
      '<p class="cu-faq-none" id="cuFaqNone" hidden>' + esc(t.none) + '</p></div></div>';
    el.innerHTML = html;
    el.__lang = L;
    var q = el.querySelector('#cuFaqQ');
    q.addEventListener('input', function(){
      var v = q.value.trim().toLowerCase(), any = false;
      el.querySelectorAll('.cu-faq-sec').forEach(function(sec){
        var n = 0;
        sec.querySelectorAll('details').forEach(function(dt){
          var hit = !v || dt.textContent.toLowerCase().indexOf(v) !== -1;
          dt.hidden = !hit; if(hit) n++;
          if(v && hit) dt.open = true; else if(!v) dt.open = false;
        });
        sec.hidden = !n; if(n) any = true;
      });
      el.querySelector('#cuFaqNone').hidden = any;
    });
    el.querySelector('.cu-faq-nav').addEventListener('click', function(e){
      var b = e.target.closest('button[data-go]'); if(!b) return;
      var target = el.querySelector('#cuFaq-' + b.getAttribute('data-go'));
      if(target){ var y = target.getBoundingClientRect().top + window.scrollY - 96; window.scrollTo({ top:y, behavior:'smooth' }); }
    });
  }

  ready(function(){
    window.CU.addScene('faqComms', scene);
    var el = d.createElement('div'); el.id = 'cuFaqPage'; el.className = 'cu-page cu-faq-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash');
    if(!anchor) return;
    anchor.parentNode.insertBefore(el, anchor);
    window.CU.register('faq', {
      el:function(){ return el; },
      onShow:function(){ if(el.__lang !== window.CU.lang() || !el.firstChild) build(el); }
    });
    // relangue si l'utilisateur change de langue pendant qu'il est sur la page
    var orig = window.setLang;
    if(typeof orig === 'function') window.setLang = function(){ var r = orig.apply(this, arguments); if(!el.hidden) build(el); else el.__lang = null; return r; };
  });
})();
