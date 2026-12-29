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
      l:'Tout ce qu\'il faut savoir pour décrocher des jobs, monter ton crew, livrer et progresser entre joueurs.',
      tour:'Relancer la visite guidée', tourS:'1 min · 8 étapes', ph:'Rechercher une question…', none:'Aucune réponse ne correspond. Pose ta question sur Discord, on te répond vite.',
      cats:'Catégories', count:'{n} questions', cap:'Canal d\'assistance',
      sec:[
        { id:'gen', t:'Démarrer', s:'Le site en deux minutes.', q:[
          ['C\'est quoi Couriers United ?','Un réseau de joueurs de Star Citizen pour jouer ensemble : des jobs entre joueurs (primes, escortes, taxi, events…), des équipages qui se montent en direct, des coursiers qui livrent dans tout le \'verse, et des carrières qui récompensent tout ça. Il y a aussi un marché pour acheter et vendre du matériel crafté.'],
          ['C\'est gratuit ?','Oui, entièrement. Tu te connectes avec Discord et tu ne paies rien au site. Les récompenses et les achats se règlent en aUEC, dans le jeu.'],
          ['Dois-je avoir un compte pour regarder ?','L\'accueil, le marché, les blueprints et les objets recherchés se consultent sans compte. Les jobs, la dispo crew, les livraisons et la messagerie demandent une connexion Discord (un clic).'],
          ['Qu\'est-ce que vous voyez de mon compte Discord ?','Seulement ton pseudo, ton avatar et ton identifiant Discord (pour le bot qui t\'envoie un rappel en message privé). Jamais ton mot de passe ni tes messages.'],
          ['À quoi sert le Dashboard ?','À te dire quoi faire maintenant. En haut, ta mission en cours si tu en as une, sinon une idée : la meilleure route pour ton vaisseau, un job qui part, une livraison à prendre, un joueur qui cherche ce que tu vends. Clique sur les choix juste dessous (ou glisse du doigt) pour en voir une autre, « Autre chose » pour en tirer de nouvelles. Plus bas, ce qui attend une réponse et ce qui a bougé depuis ta dernière visite.'],
          ['Je dirige une organisation : à quoi me sert CU ?','À remplir tes sorties sans courir après les réponses. Tu crées un event avec ses places et ses postes, chacun prend la sienne et tu vois qui manque. Tes jobs peuvent être réservés à tes membres, et le bot les annonce sur ton Discord. Menu « Organisation », puis « Créer ».'],
          ['Comment changer mon vaisseau principal ou son nom ?','À la première connexion, on te demande avec quoi tu voles et comment tu l\'appelles. Pour en changer : ton profil, « Vaisseau ». Il s\'affiche sur ta page, et Commerce calcule tes routes avec.'],
          ['Comment changer le style du site ?','Clique sur ton nom, puis « Apparence » : Terminal, Néon, Matériel de bord ou Rétro, chacun avec ses couleurs. Les pages et le menu ne bougent pas. Ton choix te suit sur tes appareils et dans l\'overlay, où il se change aussi depuis les réglages.'],
          ['C\'est un site officiel ?','Non. C\'est un projet communautaire, non affilié à Cloud Imperium Games. Star Citizen® est une marque de Cloud Imperium Rights LLC.']
        ]},
        { id:'jobs', t:'Jobs', s:'Contrats entre joueurs : primes, events, taxi, escortes…', q:[
          ['C\'est quoi un job ?','Une mission publiée par un joueur (l\'organisateur) que les autres joueurs connectés peuvent accepter : prime sur une cible, event ou recrutement d\'équipage, taxi, escorte, ravitaillement, minage, salvage…'],
          ['Légal ou pirate ?','Chaque job est marqué Légal ou Pirate. Tu peux filtrer le tableau selon ton style de jeu, et par système.'],
          ['Comment accepter un job ?','Ouvre le job et clique sur « Accepter ». S\'il a plusieurs places (un event avec des vaisseaux, par exemple), tu choisis ton poste et plusieurs joueurs peuvent rejoindre jusqu\'à ce qu\'il soit complet.'],
          ['Comment ma participation est validée ?','L\'organisateur reçoit un message avec ta demande et peut, directement depuis la messagerie : « Approuver » ta participation, marquer « Mission réussie » à la fin, ou « Refuser ». Seules les missions réussies comptent pour ta carrière.'],
          ['Et la preuve pour une prime ?','Quand le job demande une preuve, tu envoies une capture d\'écran une fois la mission faite. L\'organisateur la valide ou la refuse.'],
          ['Quand suis-je payé ?','Quand l\'organisateur a validé ta mission, il te paie la récompense en aUEC, dans le jeu.'],
          ['Je publie un job, je fais quoi ensuite ?','Suis-le dans « Mes jobs publiés » : qui l\'a accepté, les preuves à valider, ton co-organisateur éventuel, puis clôture-le quand c\'est fini.'],
          ['Je suis à terre, comment appeler les secours ?','Appuie sur « SOS » (en haut de Jobs, dans Créer, ou en haut de l\'overlay). Choisis où tu es, la prime que tu offres, puis maintiens le bouton. Tous les pilotes en ligne sont prévenus et le premier qui accepte a la mission. Accepte ensuite son invitation de groupe dans le jeu : c\'est comme ça qu\'il te retrouve.'],
          ['Et une fois debout ?','Maintiens « Je suis debout » : la mission compte pour ton secouriste, et tu lui paies la prime en aUEC, dans le jeu. Si personne ne vient, ton SOS se ferme tout seul au bout de 15 minutes et tu peux le relancer. Un seul SOS à la fois par joueur.'],
          ['Comment devenir secouriste ?','Rien à demander : reste connecté au site ou à l\'overlay. Quand un pilote tombe, une carte rouge s\'affiche avec le lieu et la prime. « J\'y vais » (Alt+J dans l\'overlay), puis invite-le dans ton groupe en jeu.'],
          ['Si j\'abandonne une mission ?','Tu peux te retirer tant qu\'elle n\'est pas validée, mais ça se voit dans ton historique et ça bloque le succès « Parole tenue ».'],
          ['Comment publier un job ou une annonce ?','Avec « Créer » : une page avec toutes les créations en tuiles (job, event, équipage, objet à vendre, blueprint, objet recherché, commande, ta radio). Choisis-en une, puis une question par écran (le type, l\'essentiel, l\'équipage, les détails…), « Continuer » pour passer à la suite, et l\'aperçu à côté te montre l\'annonce telle que les joueurs la verront. La barre d\'étapes en haut rappelle tes choix : un clic dessus pour revenir en arrière.']
        ]},
        { id:'org', t:'Organisations', s:'Ton groupe, vos sorties, votre Discord.', q:[
          ['Comment créer mon organisation ?','Menu « Organisation », puis « Créer mon organisation » : un nom, un emblème (ou ton logo), et qui peut entrer. À la fin tu reçois un lien : colle-le sur ton Discord, un clic et tes membres sont dedans.'],
          ['Qui peut entrer ?','Tu choisis : sur invitation (avec ton lien), sur demande (tu acceptes ou tu refuses), ou porte ouverte. Tu changes d\'avis quand tu veux avec « ⋯ ».'],
          ['Comment créer le thème de mon organisation ?','Réservé au chef : « ⋯ », puis « Thème ». Choisis un des quatre styles, puis ses couleurs (une pour Terminal et Rétro, trois pour Néon et Matériel de bord). Tout le site change en direct pendant que tu choisis. « Enregistrer » le donne à tes membres.'],
          ['Où trouver le thème de mon organisation ?','Dans ton profil, « Apparence » : il s\'ajoute aux quatre styles, avec le nom de ton organisation. L\'overlay suit. Lui seul remplace le logo de Couriers United par celui de ton organisation. Si tu la quittes, tu retrouves ton style d\'avant.'],
          ['Où voir toutes les organisations ?','Onglet « Annuaire » de ta page Organisation, ou directement sur cette page si tu n\'en as pas. Clique sur une organisation pour lire sa description.'],
          ['Comment écrire l\'ordre du jour ?','Onglet « QG » de ton organisation, réservé au chef et aux officiers : un titre, un message si tu veux, une photo de couverture si tu veux (glisse-la pour la cadrer). Il s\'affiche au QG et sur le dashboard de tous les membres, et il reste là jusqu\'à ce que l\'un de vous le change ou le retire. Personne d\'autre ne le voit.'],
          ['Comment retrouver un lieu quand il y en a beaucoup ?','La liste range les lieux par astre : clique un astre pour y aller. À partir de 7 lieux, une recherche apparaît : tape un nom, un type, un auteur ou une ressource, ou choisis un type avec les icônes.'],
          ['C\'est quoi la Map ?','L\'onglet « Map » de ta page Organisation : les lieux que ton organisation veut retrouver, sur chaque astre. Seuls ses membres les voient, et tous peuvent en ajouter.'],
          ['Comment noter un lieu sur la Map ?','Map, puis « Noter un lieu ». Envoie une capture vue du dessus : le contour se dessine tout seul, un clic le corrige. Pas de capture ? Un simple carré suffit. En jeu, tape /showlocation dans le chat : l\'overlay attrape la position, ou colle-la sur le site. Ajoute ensuite le type, les accès, les ressources, tes photos et un nom.'],
          ['Comment prendre une parcelle ?','Ouvre un lieu, « Ouvrir le plan », zoome et pose ton carré de 100, 200 ou 300 m, que tu peux découper. Une parcelle par joueur et par lieu.'],
          ['À quoi sert « La semaine » ?','Elle montre les sorties et les jobs réservés des sept prochains jours. Clique sur une sortie pour l\'ouvrir, ou sur un jour pour en organiser une à cette date.'],
          ['Comment réserver un job ou un event à mon organisation ?','Crée-le comme d\'habitude : la dernière étape demande « Pour qui ? ». Tout le monde, ou ton organisation. Un job réservé porte la couleur et l\'emblème de ton organisation, et personne d\'autre ne le voit, à part les admins de CU pour la modération. Il manque du monde ? « Ouvrir à tous » sur sa fiche.'],
          ['Un job réservé compte-t-il pour ma carrière ?','Oui, pour tes rangs et tes succès. Il ne compte pas dans le classement public, pour que celui-ci reste juste pour tous.'],
          ['Comment recevoir nos jobs sur notre propre Discord ?','Onglet « Discord » de ton organisation (chef et officiers) : invite le bot, puis colle le lien du salon où il doit annoncer. Rien de ce qui est réservé ne part sur le serveur de Couriers United.'],
          ['Le bot peut-il aussi annoncer les jobs publics chez nous ?','Oui : même onglet, active « Jobs et events publics ». Tout ce qui est ouvert à tous sur CU arrive alors dans votre salon, SOS compris, en une minute environ. Vos jobs réservés gardent votre couleur, les publics sont marqués « Public ».'],
          ['Et si un membre lance un SOS ?','Il est vu par tous les pilotes, comme avant. Mais chez les siens il porte la couleur de l\'organisation, et le bot l\'annonce tout de suite sur votre serveur si « Jobs de l\'organisation » est activé.'],
          ['Comment changer la couleur de mon organisation ?','Réservé au chef : « ⋯ », « Modifier », étape « Emblème ». Sans choix de ta part, elle suit la couleur principale de votre thème.'],
          ['Que peuvent faire les officiers ?','Inviter, accepter ou refuser une demande, exclure un membre, écrire l\'ordre du jour et régler le Discord. Seul le chef nomme les officiers, transmet ou supprime l\'organisation.'],
          ['Puis-je être dans deux organisations ?','Non, une seule à la fois. Quitte la première avec « ⋯ » avant de rejoindre l\'autre : tes places sur ses jobs réservés sont alors libérées.'],
          ['Que veut dire « Vérifiée » ?','L\'équipe de Couriers United a vérifié que l\'organisation existe bien sur le site RSI et que son chef est le bon. Demande-le-nous sur le Discord.']
        ]},
        { id:'crew', t:'Ma dispo', s:'Crewman, coursier ou les deux : dis que tu es prêt.', q:[
          ['C\'est quoi « Ma dispo » ?','Un seul bouton, en haut de Jobs (et dans l\'overlay), pour dire « je suis prêt à jouer maintenant ». Tu choisis : crewman (pour rejoindre l\'équipage d\'autres joueurs), coursier (pour prendre des livraisons, si tu as le rôle coursier), ou les deux.'],
          ['Où est-ce que j\'apparais ?','Dans la liste « Joueurs dispo » de Jobs, dans la liste des membres en ligne (avec un badge Crew / Coursier), dans l\'overlay en jeu et, si tu es crewman, dans le salon Discord « crew-available » dont le nom affiche le nombre de joueurs dispo.'],
          ['Combien de temps ça dure ?','De 1 à 4 h, au choix. 10 min avant la fin, tu reçois un rappel pour prolonger. À la fin, ta dispo se coupe toute seule : pas de fausse dispo.'],
          ['Ma dispo a expiré, je joue encore.','Tu reçois une notification sur le site et un message privé du bot Discord avec un lien : un clic sur « Je joue encore » te remet dispo avec les mêmes réglages.'],
          ['Comment je trouve un équipage ?','Déroule la liste « Joueurs dispo » : rôles (pilote, tourelle, ingénieur…), système et note de chaque joueur. Clique sur « Message » pour lui écrire, ou publie un job event pour réunir tout le monde.']
        ]},
        { id:'courier', t:'Livraisons', s:'Se faire livrer, ou livrer soi-même.', q:[
          ['Comment fonctionne une commande livrée ?','Tu choisis des objets vendus en boutique dans le jeu, un système et un lieu de livraison. Un coursier accepte, achète la marchandise, la transporte et te la remet sur place.'],
          ['Combien coûte une livraison ?','Le prix des objets plus la commission du coursier (déplacement et risque). Le total est affiché avant que tu confirmes.'],
          ['Comment suivre ma commande ?','Dans le Dashboard : en attente, acceptée, marchandise achetée, en transit, livrée. Tu peux écrire au coursier à tout moment, et l\'annuler tant qu\'il n\'a pas acheté la marchandise.'],
          ['Comment devenir coursier ?','Dans Jobs › Livraisons coursier, clique sur « Postuler » : écris pourquoi tu veux devenir coursier et accepte la charte. Les admins reçoivent ta candidature dans leur messagerie et te répondent au même endroit. Un coursier est un pilier de confiance : tout abus (vol de marchandise ou d\'aUEC, arnaque) mène au bannissement.'],
          ['Comment je montre que je livre en ce moment ?','Avec « Ma dispo » : choisis « Coursier » ou « Crew + coursier ». Les clients te voient disponible jusqu\'à la fin de ta dispo, puis ça se coupe tout seul.'],
          ['Comment je gagne de l\'argent ?','Tu touches la commission de chaque livraison. Ta marge totale est affichée dans ton espace coursier.']
        ]},
        { id:'sell', t:'Commerce', s:'Achat-revente et cargaison à écouler.', q:[
          ['C\'est quoi « Commerce » ?','Une page du menu (et le bouton « Commerce » des actions rapides, sur le site et dans l\'overlay). Tu choisis ton activité, puis tu réponds à une question par écran : Achat-revente (ton vaisseau, puis où tu es) ou Où vendre ma cargaison ? (ta ressource, où tu es, combien de SCU). On compare les terminaux et on te propose 3 routes au plus.'],
          ['Comment sont choisies les routes d\'achat-revente ?','Pour chaque route au départ de ton lieu, on calcule ce que tu peux vraiment charger : le plus petit entre ta soute, ton budget (facultatif, en haut des résultats), le stock du terminal de départ et ce que le terminal d\'arrivée rachète. On assemble ensuite des routes à plusieurs arrêts : jusqu\'à 3 terminaux pour charger (souvent sur la même lune ou la même planète) et 2 pour vendre, dans l\'ordre le plus court. Tu obtiens 3 routes : gain max, gros chargement (une seule ressource, un achat et une vente, revente en station de préférence, y compris dans un système voisin si ça rapporte plus : idéal pour les grosses soutes), et petit budget (ou la plus courte si ton budget limite déjà tout). On regarde aussi les systèmes voisins (par les portails) : si l\'un d\'eux rapporte nettement plus, la 3e route devient « Vaut le voyage » et t\'y emmène, portail compris. Pour limiter les risques là-bas : 3 arrêts au plus, au moins un achat ou une vente dans une station spatiale, et à Pyro chaque arrêt doit rapporter au moins 300 000 aUEC, sinon on ne s\'y arrête pas.'],
          ['Pourquoi vos routes ne sont pas celles de UEX ?','Parce que tout le monde fait les routes en tête de UEX, et les stocks sont vides quand on arrive. On croise nous-mêmes les prix d\'achat et de revente de chaque ressource dans chaque terminal (relevés UEX, mis à jour chaque heure) : ce sont des routes Couriers United. On se fie au stock moyen plutôt qu\'au dernier relevé, on écarte les stocks « vides » ou « très bas » et les terminaux qui ne rachètent plus, et une route que tout le monde fait passe après les autres. Quand un membre prend une route, ce qu\'il va acheter est retiré du stock pendant 90 minutes pour les autres membres : on ne vous envoie pas à deux vider le même terminal. « Terminer » libère ce stock.'],
          ['Comment lire la carte d\'une route ?','Clique une des 3 routes : elle s\'anime sur un schéma du système (planètes, lunes, points de Lagrange), arrêt par arrêt, et la feuille de route à côté détaille quoi acheter (en orange) et vendre (en vert), la quantité, le prix et le remplissage de la soute. Zoome à la molette ou en pinçant sur téléphone, glisse pour te déplacer, double-clic pour recadrer la route. Les distances viennent d\'UEX (d\'orbite à orbite) : la durée est une estimation.'],
          ['Rien à acheter là où je suis ?','Si ton lieu n\'a pas grand-chose à vendre (moins de 3 routes, ou pas de quoi remplir la moitié de ta soute), on cherche des lieux de départ autour de toi : d\'abord ta planète et ses stations, puis le reste de ton système, puis les autres systèmes s\'il le faut. Tu as donc toujours une option. La route passe alors en 2 trajets : tu vas charger là-bas, puis tu vends ailleurs. Le temps affiché compte les deux trajets.'],
          ['Que montre « Voir les détails » ?','L\'investissement (quantité × prix d\'achat), les prix d\'achat et de vente avec le stock au départ et la demande à l\'arrivée, les trajets, et pour chaque terminal ses équipements d\'après UEX (quai de chargement, monte-charge, centre de fret, port d\'amarrage), les tailles de caisses acceptées, l\'espace surveillé et l\'âge du prix relevé.'],
          ['Et pour « Où vendre ma cargaison ? » ?','Trois routes : la plus rentable (le meilleur gain par minute de trajet), la plus proche et celle qui reprend le plus (le terminal au stock le plus bas, au meilleur prix). Si personne ne paie mieux plus près, la plus proche est aussi la plus rentable.'],
          ['D\'où viennent les prix et les photos ?','De UEX Corp : des prix relevés par la communauté, rafraîchis toutes les 5 minutes, et les photos des vaisseaux (allégées avant affichage). On ne garde que les relevés de moins de 14 jours. Les trajets sont estimés (saut quantique, décollage, atterrissage) : prends-les comme une indication.'],
          ['Et une fois ma route choisie ?','« Partir » (ou « Vendre ici ») en fait ta route en cours : un bandeau rappelle la destination et le gain sur la page Commerce, le Dashboard et l\'overlay, même replié. « Terminer » l\'enlève ; sinon elle disparaît seule au bout de 4 h.'],
          ['Et si ma cargaison est volée ?','Une marchandise volée ne se vend pas dans les terminaux normaux. Dans « Où vendre ma cargaison ? », active l\'interrupteur « Marchandises volées » : on ne te propose que les terminaux qui ne posent pas de questions (repérés par UEX Corp, comme Devlin Scrap & Salvage). S\'ils n\'ont aucun prix relevé pour ta ressource, on te liste quand même ces lieux. Tant qu\'il est activé, le site et l\'overlay passent en rouge, en mode pirate ; la pastille « Marchandises volées » en bas de l\'écran le désactive. Le mode pirate s\'active aussi tout seul quand tu rejoins un job ou un event pirate.'],
          ['Je transporte une grosse cargaison, je peux me faire escorter ?','Oui : « Demander une escorte » ouvre un job d\'escorte pré-rempli (départ, destination, durée du trajet, récompense proposée). L\'annonce publique n\'affiche qu\'une fourchette de valeur, jamais le montant exact de ta cargaison.']
        ]},
        { id:'refinery', t:'Raffinerie', s:'Un compte à rebours par minerai déposé.', q:[
          ['À quoi sert « Raffinerie » ?','À ne plus oublier tes minerais. Quand tu déposes une cargaison à raffiner en jeu, note-la sur le site ou dans l\'overlay : le minerai (Construction Material compris), la raffinerie et le temps restant affiché au terminal. Un compte à rebours se lance pour chaque ressource.'],
          ['Où je l\'ouvre ?','Dans le menu, « Raffinerie », ou depuis le bouton Créer › Timer de raffinerie.'],
          ['Où je vois mes comptes à rebours ?','Dans la liste « À voir » du Dashboard (une ligne par ressource, avec le lieu et le temps restant), en tête de la page Raffinerie, et dans une petite pastille en bas à droite du site (en haut à droite en jeu, overlay replié).'],
          ['Et quand c\'est prêt ?','Une notification apparaît sur le site et dans l\'overlay et reste à l\'écran jusqu\'à ce que tu cliques dessus. Un clic la ferme partout (site, overlay, autres appareils) et marque la ressource comme récupérée.'],
          ['C\'est quoi le % à côté des raffineries ?','Le rendement de chaque raffinerie pour le minerai choisi (bonus en vert, malus en rouge), relevé par la communauté sur UEX Corp. Les raffineries sont classées de la meilleure à la moins bonne pour ce minerai, et le rendement est rappelé à côté de chaque timer.'],
          ['Je me suis trompé, je peux retirer un timer ?','Oui : sur la page Raffinerie, la croix à droite d\'une ressource en cours la retire.'],
          ['Faut-il être connecté ?','Non, mais sans compte tes timers restent sur cet appareil seulement. Connecté, ils te suivent sur l\'overlay et tes autres appareils (30 ressources en cours au maximum, 14 jours maximum chacune).']
        ]},
        { id:'radio', t:'Radio', s:'Les stations des joueurs, en jouant.', q:[
          ['C\'est quoi la radio ?','Un lecteur rangé dans le coin « Hors service » en bas de la barre latérale du site (menu Plus sur téléphone) comme de l\'overlay. Toutes les stations sont créées par les joueurs et validées par un admin. Le ▶ d\'une station la lance directement ; un clic sur la station ouvre son album : lecture, titre précédent ou suivant, position, volume, et la liste des titres (le suivant est marqué « À suivre »).'],
          ['Elle se lance toute seule ?','Jamais. Elle démarre quand tu appuies sur Lecture et enchaîne les titres de la station en boucle. Elle retient ta station, le titre et la position de chaque station, et le volume : changer de station puis revenir reprend là où tu en étais.'],
          ['Je peux fermer le lecteur sans couper la musique ?','Oui : ferme le lecteur, la musique continue et un mini lecteur te suit en bas à gauche de l\'écran (pochette, pause, titre suivant, ✕ pour arrêter). En jeu, overlay replié, il reste sous la pastille. Les touches multimédia de ton clavier marchent aussi.'],
          ['Ça ralentit le jeu ou le site ?','Non : de simples fichiers audio (environ 4 Mo par titre), téléchargés seulement quand tu lances la lecture. Aucune animation en continu dans l\'overlay.'],
          ['La musique joue dans deux onglets en même temps ?','Non : si tu lances la radio dans un autre onglet du site, celle du premier se met en pause.'],
          ['Je peux créer ma propre radio ?','Oui. Dans la radio, tout en bas des stations : « Crée ta radio ». Donne-lui un nom, un genre, une pochette (compressée automatiquement) et jusqu\'à 10 morceaux en MP3 ou M4A (8 Mo maximum chacun), dans l\'ordre que tu veux. Une radio par joueur. Tu peux aussi la créer depuis l\'overlay : l\'éditeur s\'ouvre dedans.'],
          ['Pourquoi ma radio n\'apparaît pas tout de suite ?','Chaque radio est écoutée par un admin avant d\'être à l\'antenne. Tu reçois une notification quand elle est validée, ou refusée avec le motif : corrige-la et renvoie-la. Toute modification d\'une radio déjà à l\'antenne la retire le temps d\'une nouvelle validation.'],
          ['Je peux mettre des morceaux faits avec Suno ?','Oui, si tu en as le droit. Avec un abonnement Suno Pro ou Premier, les morceaux créés pendant l\'abonnement sont à toi. Avec la version gratuite de Suno, ils appartiennent à Suno et restent à usage personnel, non commercial. Jamais de morceaux d\'autres artistes : ils seront refusés. Chaque radio de joueur a un bouton ⋯ pour la signaler aux admins.'],
          ['Où sont stockés mes morceaux ?','Sur un stockage dédié aux radios (Cloudflare R2), séparé du site. Supprimer ta radio efface ses fichiers.']
        ]},
        { id:'arcade', t:'Arcade', s:'Trois mini-jeux pour les trajets quantum, et des échecs en différé.', q:[
          ['Où est l\'arcade ?','Sur le site : dans le coin « Hors service », en bas de la barre latérale, sous la radio. En jeu : au même endroit dans l\'overlay, en grand format. Trois jeux : Soute, Embuscade dans Pyro et Assaut au sol. Elle se joue sur ordinateur (souris + clavier) ; sur téléphone, seul le classement est consultable.'],
          ['Comment marche Soute ?','Vu de dessus, un Drake Ironclad Assault toit de soute ouvert. Les caisses dérivent par le haut et le bas de l\'écran : maintiens le clic sur une caisse pour l\'attraper au faisceau tracteur, puis dépose-la (ou lance-la) dans la soute. Grosses caisses = plus de points, mais plus lourdes et le faisceau chauffe : en surchauffe, il se coupe un instant. Les débris rouges coûtent des points ; les livraisons rapprochées font monter le combo. 90 secondes.'],
          ['Comment défier un autre joueur ?','Sur la borne Soute, « Jouer » puis « Mode versus » : choisis ton adversaire, il reçoit le défi dans sa messagerie (ou dans l\'overlay, où tu peux le relever et jouer sans quitter Star Citizen). Dès qu\'il le relève (dans les 15 minutes), vous êtes tous les deux dans la salle de duel : vos deux Ironclad face à face sur le même écran, les mêmes caisses à vous disputer. Si vous attrapez la même caisse, les deux faisceaux tirent et chauffent plus vite : le premier en surchauffe la lâche à l\'autre. Le plus de SCU gagne. « Revanche » renvoie un défi.'],
          ['Et Embuscade dans Pyro ?','Des pirates arrachent un Ironclad Assault à son saut quantique. Aux commandes d\'un F7A Hornet Mk II, escorte-le le plus loin possible : la partie dure tant que l\'Ironclad tient (ton Hornet repart après 3 secondes s\'il est abattu). Plus tu avances, plus ça se corse. ZQSD/WASD ou flèches pour piloter, souris pour viser, clic ou espace pour tirer (deux canons).'],
          ['Quels sont les bonus de Pyro ?','Les épaves pirates lâchent parfois un bonus (passe dessus pour le prendre) : Bouclier capital (l\'Ironclad ne prend aucun dégât pendant 5 s), Escadrille (2 Hornets en renfort pendant 20 s), Missiles (missiles autoguidés pendant 10 s), Tir soutenu (quatre canons, projectiles plus gros pendant 20 s). Ils se cumulent, et l\'escadrille profite aussi des missiles et du tir soutenu.'],
          ['Comment marche Assaut au sol ?','Un char contre les Nine Tails sur une lune de Pyro : fantassins, lance-roquettes, buggys, bunkers et chars au sol, chasseurs, bombardiers et barges de débarquement dans le ciel. La partie est sans fin et de plus en plus dure. Seul, tu pilotes (A / D ou flèches), tu tires au canon (clic gauche) et à la flak anti-aérienne (clic droit). Touches 1, 2, 3 : l\'énergie va aux moteurs, aux armes ou aux boucliers. Les caisses lumineuses au sol sont des bonus (réparation, bouclier, frappe aérienne, obus explosifs) : roule dessus.'],
          ['Comment jouer à plusieurs dans le même char ?','« Jouer » puis « Mode équipage » sur la borne Assaut au sol : invite jusqu\'à 3 joueurs, ils reçoivent l\'invitation dans leur messagerie (site ou overlay) et montent à bord avec « Monter à bord », même en pleine partie. Chacun a son poste : pilote (conduite, canon, énergie), artilleur AA (flak ; clic droit pour marquer une cible au sol), puis à partir de 3 joueurs le char devient un Drake Bastion avec une tourelle lourde (mortier en cloche) et un AA arrière (missiles). Jouer ensemble rapporte : bonus d\'équipage ×1,3 à 2, ×1,6 à 3, ×2 à 4, combos partagés, « feu croisé » quand deux postes abattent une cible au sol et une en l\'air dans la seconde, et une cible marquée prend double dégâts de la tourelle lourde.'],
          ['Ça passe par où, une partie à plusieurs ?','Équipage comme duel : directement entre les ordinateurs des joueurs (connexion directe, comme un appel vidéo) : rien n\'est écrit en base pendant la partie. Si une box ou un pare-feu bloque la connexion directe, le jeu passe par le serveur, un peu moins fluide. Le classement est rangé par taille d\'équipage : solo, duo, à 3 et à 4.'],
          ['Comment marche le classement ?','Deux classements par jeu : la semaine (ton meilleur score du lundi au dimanche, remis à zéro le lundi) et tous les temps (ton meilleur score depuis l\'ouverture de l\'arcade). Il faut être connecté ; ton score n\'est envoyé que s\'il bat ton record de la semaine, et il compte aussi pour tous les temps. Site et overlay partagent les mêmes classements.'],
          ['Et le son ?','Chaque jeu a ses propres effets sonores (canon, flak, explosions, faisceau tracteur, réacteurs), placés à gauche ou à droite selon l\'endroit de l\'écran où ça se passe. Le bouton haut-parleur, dans la barre du jeu, les coupe ou les remet ; ton choix est gardé. Pendant Assaut au sol, la radio de bord passe en fond.'],
          ['Ça consomme beaucoup ?','Non : les jeux ne sont téléchargés que quand tu en lances un, et se mettent en pause dès que tu changes d\'onglet ou de page, ou que tu replies le terminal en jeu (sauf en duel, où la course continue).'],
          ['Comment jouer aux échecs ?','Sur ordinateur comme sur téléphone (menu Plus › Arcade) : dans l\'arcade, borne « Échecs » : « Nouvelle partie », choisis ton adversaire, et la partie démarre (couleurs tirées au sort). Il reçoit l\'invitation dans sa messagerie. Clique une pièce puis sa case, ou fais-la glisser. Deux vues : 3D (clic droit maintenu ou deux doigts pour tourner autour du plateau, molette ou pincer pour zoomer) et dessus. ← → pour revoir les coups, V pour changer de vue.'],
          ['Faut-il jouer en même temps ?','Non, c\'est une partie en différé : chacun joue quand il veut, la partie reste ouverte des heures ou des jours. À chaque coup, ton adversaire reçoit une notification (site et overlay) ; si vous êtes tous les deux sur l\'échiquier, le coup arrive en direct. Sans aucun coup pendant 30 jours, la partie est perdue au temps par celui qui devait jouer.'],
          ['Abandon, nulle, refus ?','Menu ⋯ de la partie : proposer la nulle (ton adversaire accepte ou continue à jouer) ou abandonner. Tant que tu n\'as pas joué ton premier coup, tu peux refuser une partie qu\'on t\'a proposée. Mat, pat, triple répétition, règle des 50 coups et matériel insuffisant sont détectés automatiquement.'],
        ]},
        { id:'career', t:'Carrières', s:'Rangs, succès et cadres à débloquer.', q:[
          ['Quelles carrières existent ?','Quatre : jobber (missions réussies), coursier (livraisons), vendeur (ventes) et explorateur (lieux notés sur la Map). Chacune a 4 rangs, débloqués à 5, 15 et 25.'],
          ['Les rangs jobber ?','Freelance, Mercenaire, Vétéran puis Légende, selon tes missions réussies sur des jobs organisés par d\'autres joueurs.'],
          ['C\'est quoi les succès jobber ?','14 succès (Premier contrat, Dead or Alive, Garde du corps, Tour du Verse, Mécène…). Ils se débloquent tout seuls, uniquement à partir des données du site (missions validées par l\'organisateur) : impossible de les déclarer à la main.'],
          ['Comment marche la carrière d\'explorateur ?','Éclaireur, Pisteur, Cartographe puis Pionnier : ton rang suit le nombre de lieux que tu as notés sur la Map de ton organisation. Plusieurs lieux au même endroit (à moins de 2 km environ) ne comptent qu\'une fois.'],
          ['C\'est quoi les succès explorateur ?','14 succès (Feu de camp, La flemme, Spéléologue, Perdre le nord, Bourgmestre…). Six d\'entre eux débloquent un cadre animé pour ta bannière. Les autres joueurs voient tes succès et ton rang, jamais tes lieux.'],
          ['À quoi servent les rangs et les succès ?','Ils s\'affichent sur ton profil (« Ma boutique ») : tes insignes de rang à côté de ton nom, le détail dans les onglets Carrière et Succès. Ils débloquent aussi des cadres animés (radar, réticule, convoi, pavillon noir, formation…) pour ta bannière et ton shop. Sur ordinateur, survole le pseudo d\'un joueur : tu vois son cadre, comment le gagner et combien de joueurs l\'ont. Quand tu gagnes un cadre, le site te propose de le porter tout de suite ; tu peux en changer quand tu veux en modifiant ton shop.']
        ]},
        { id:'overlay', t:'Overlay', s:'Couriers United sans quitter le jeu.', q:[
          ['C\'est quoi l\'overlay ?','Une petite app Windows (6,5 Mo) qui pose Couriers United par-dessus Star Citizen. Dedans, c\'est le site en entier : même menu, mêmes pages, même messagerie. En haut, ton personnage en direct, ou ton vaisseau quand tu es aux commandes.'],
          ['Je peux voir le jeu avec l\'overlay ouvert ?','Oui : le bouton de format, en haut à droite, passe en compact. L\'overlay prend la taille d\'un téléphone et se range à droite de l\'écran. L\'opacité se règle dans les réglages.'],
          ['Comment l\'installer ?','Depuis le Microsoft Store : page Overlay du menu › « Obtenir sur le Microsoft Store » (ou cherche « Couriers United Overlay » dans le Store). Lance-la depuis le menu Démarrer et connecte-toi avec le même compte Discord que sur le site. Sans accès au Store, un fichier .exe reste disponible sous le bouton : il n\'est pas signé, donc Windows peut afficher « Windows a protégé votre ordinateur » (Informations complémentaires › Exécuter quand même).'],
          ['Comment je mets l\'overlay à jour ?','Rien à réinstaller. Replié, l\'overlay se met à jour tout seul quand une nouvelle version sort (sauf si la radio joue ou si une visite est en cours). Ouvert, un bouton « Mise à jour » apparaît en haut : un clic, quelques secondes, et tu retrouves le même écran (la radio reprend). Tu peux aussi forcer la mise à jour depuis les réglages.'],
          ['Quels sont les raccourcis ?','Alt+F6 ouvre ou ferme l\'overlay, Alt+M la messagerie, Alt+J prend le dernier job alerté, Échap te ramène au jeu.'],
          ['Il faut les droits administrateur ?','Non : l\'overlay tourne avec les droits normaux de Windows. Seul cas particulier : si tu lances Star Citizen en administrateur, Windows empêche l\'overlay de lire Alt+M et Alt+J (Alt+F6 marche toujours, et l\'overlay te prévient). Lance le jeu normalement pour tout retrouver.'],
          ['Qu\'est-ce que ça apporte en plus du site ?','Des alertes en jeu (nouveau job, message, commande, mission validée), l\'annonce de tes succès et nouveaux rangs au moment où ils tombent, et tous les formulaires (job, event, annonce, commande) directement dans l\'overlay.'],
          ['Comment relier l\'overlay au jeu ?','Dans l\'overlay : le bouton « Relier » en haut à gauche, ou réglages › Lien avec le jeu. Dans Star Citizen, Options › Comms, FOIP, VR & Head Tracking, tout en bas : mets Game Telemetry sur Yes, clique sur la ligne Passphrase pour copier le code, puis colle-le dans l\'overlay. C\'est à faire une seule fois. Il faut la version 0.5.9 de l\'overlay (mise à jour par le Microsoft Store).'],
          ['Que voit l\'overlay une fois relié ?','Ton personnage (santé, oxygène, nourriture, eau, température, cœur, solde, CrimeStat, lieu) et ton vaisseau quand tu pilotes (coque, boucliers, carburant, vitesse, saut quantique). Il voit aussi quand tu tombes, pour te proposer un SOS. Tout est affiché pour toi seul, par le service officiel de Star Citizen, en lecture seule : rien n\'est envoyé ni conservé. Tu peux masquer ton solde d\'un clic, et couper le lien quand tu veux.'],
          ['Il touche au jeu ?','Non. C\'est une fenêtre Windows séparée, comme Discord ou un navigateur : elle n\'injecte rien et ne lit pas la mémoire du jeu. Tu restes responsable de son usage au regard des conditions de Cloud Imperium Games.'],
          ['Comment me faire guider jusqu\'à un lieu ?','Ouvre le lieu dans la Map, « M\'y emmener », puis tape /showlocation une fois dans le chat du jeu. Le ruban montre où tourner, avec la distance. Une seule commande par trajet, sauf si tu fais un saut quantique. À l\'arrivée, la photo du lieu s\'affiche, puis tout disparaît. Il faut la version 0.5.13 de l\'overlay, reliée au jeu.'],
          ['Le guidage marche à pied ou en véhicule au sol ?','En partie : le jeu ne donne alors ni ton cap ni ta vitesse. L\'overlay t\'indique la direction et la distance, et chaque /showlocation les remet à jour.'],
          ['C\'est quoi la carte qui s\'affiche quand j\'arrive quelque part ?','L\'air, la température, le plus grand hangar et l\'autoload du lieu où tu arrives (les lieux viennent d\'UEX). Elle part toute seule, et se coupe dans les réglages, « Arrivée sur un lieu ». Il faut la dernière version de l\'overlay, reliée au jeu.'],
          ['Je ne le vois pas en jeu.','Passe Star Citizen en Fenêtré ou Plein écran fenêtré (pas en plein écran exclusif), puis appuie sur Alt+F6.'],
          ['Les messages sont à jour ?','Oui : la messagerie, les notifications et la présence (pastille verte en ligne, grise hors ligne) se synchronisent en direct avec le site.']
        ]},
        { id:'buy', t:'Marché', s:'Acheter et vendre entre joueurs.', q:[
          ['Comment acheter un objet ?','Ouvre l\'annonce, clique sur « Je suis intéressé » et envoie ta demande (quantité, et une offre si le prix est négociable). Le vendeur te répond dans la messagerie, puis vous vous retrouvez en jeu pour l\'échange.'],
          ['C\'est quoi un blueprint sur le marché ?','Un objet fabriqué à la demande par un joueur qui possède le plan. Selon l\'annonce, tu fournis les matériaux ou tu prends la version clé en main.'],
          ['Je ne trouve pas ce que je cherche.','Publie un « objet recherché » : les vendeurs qui l\'ont peuvent te faire une proposition directement.'],
          ['Comment ouvrir mon shop ?','Dans « Ma boutique » › Personnaliser : nom, description, couleur, texture, cadre animé, logo, et c\'est en ligne. Ta page est la même pour toi et pour les autres joueurs. Partage son lien et grimpe au classement de la semaine.'],
          ['Comment payer ?','En aUEC, dans le jeu, au moment de la remise. Le site ne touche jamais à ton argent.']
        ]},
        { id:'safe', t:'Sécurité', s:'Jouer et échanger en confiance.', q:[
          ['Comment éviter les arnaques ?','Regarde le profil, les ventes, les missions réussies et les upvotes de la personne. Pour les gros montants, fais l\'échange en plusieurs fois ou passe par un coursier de confiance.'],
          ['À quoi servent les upvotes ?','À montrer qu\'un échange s\'est bien passé. Ils font monter les shops et les coursiers fiables.'],
          ['Un problème avec un joueur ?','Écris-nous sur le Discord de Couriers United avec les captures d\'écran. L\'équipe peut suspendre un compte.']
        ]}
      ]
    },
    en:{
      k:'Help center · Couriers United', a:'Frequently asked', b:'questions',
      l:'Everything you need to land jobs, build your crew, deliver and progress between players.',
      tour:'Replay the guided tour', tourS:'1 min · 8 steps', ph:'Search a question…', none:'No answer matches. Ask on Discord, we reply fast.',
      cats:'Categories', count:'{n} questions', cap:'Support channel',
      sec:[
        { id:'gen', t:'Getting started', s:'The site in two minutes.', q:[
          ['What is Couriers United?','A Star Citizen player network for playing together: player-run jobs (bounties, escorts, taxi, events…), crews that form live, couriers delivering across the \'verse, and careers that reward all of it. There is also a market to buy and sell crafted gear.'],
          ['Is it free?','Yes, completely. You sign in with Discord and pay nothing to the site. Rewards and purchases are settled in aUEC, in game.'],
          ['Do I need an account to browse?','The home page, market, blueprints and wanted items are open to everyone. Jobs, crew availability, deliveries and messages need a Discord sign-in (one click).'],
          ['What do you see from my Discord account?','Only your username, avatar and Discord ID (so the bot can send you a reminder by DM). Never your password or your messages.'],
          ['What is the Dashboard for?','Telling you what to do now. At the top, your current mission if you have one, otherwise an idea: the best route for your ship, a job about to leave, a delivery to take, a player looking for what you sell. Click the choices right below (or swipe) to see another one, "Something else" for new ones. Further down, what needs an answer and what changed since your last visit.'],
          ['I lead an organization: what does CU do for me?','It fills your outings without chasing replies. Create an event with its seats and stations, everyone takes one and you see who is missing. Your jobs can be reserved for your members, and the bot announces them on your Discord. "Organization" menu, then "Create".'],
          ['How do I change my main ship or its name?','On your first visit we ask what you fly and what you call it. To change it: your profile, "Ship". It shows on your page, and Trade computes your routes with it.'],
          ['How do I change the site style?','Click your name, then "Appearance": Terminal, Neon, Ship hardware or Retro, each with its own colours. Pages and menu stay where they are. Your choice follows you across your devices and in the overlay, where you can also change it from the settings.'],
          ['Is this an official site?','No. It\'s a community project, not affiliated with Cloud Imperium Games. Star Citizen® is a trademark of Cloud Imperium Rights LLC.']
        ]},
        { id:'jobs', t:'Jobs', s:'Player contracts: bounties, events, taxi, escorts…', q:[
          ['What is a job?','A mission posted by a player (the host) that other signed-in players can accept: bounty on a target, event or crew recruitment, taxi, escort, supply, mining, salvage…'],
          ['Lawful or pirate?','Every job is tagged Lawful or Pirate. You can filter the board to match your playstyle, and by system.'],
          ['How do I accept a job?','Open the job and click "Accept". If it has several seats (an event with ships, for instance), you pick your position and several players can join until it\'s full.'],
          ['How is my participation approved?','The host gets a message with your request and can, right from the messenger: "Approve" your participation, mark "Mission successful" at the end, or "Reject". Only successful missions count for your career.'],
          ['What about proof for a bounty?','When the job requires proof, you upload a screenshot once the mission is done. The host approves or rejects it.'],
          ['When do I get paid?','Once the host approves your mission, they pay the reward in aUEC, in game.'],
          ['I posted a job, now what?','Follow it in "My posted jobs": who accepted, proofs to review, your co-host if any, then close it when it\'s done.'],
          ['How do I post a job or a listing?','With "Create": a page with everything as tiles (job, event, crew, item for sale, blueprint, wanted item, order, your radio). Pick one, then one question per screen (type, essentials, crew, details…), "Continue" to move on, and the preview next to it shows the listing as players will see it. The step bar at the top recalls your choices: click it to go back.'],
          ['I\'m down, how do I call for a rescue?','Press "SOS" (at the top of Jobs, in Create, or at the top of the overlay). Pick where you are, the reward you offer, then hold the button. Every pilot online is alerted and the first to accept gets the mission. Then accept their party invite in game: that\'s how they find you.'],
          ['And once I\'m back up?','Hold "I\'m back up": the mission counts for your rescuer, and you pay them the reward in aUEC, in game. If nobody comes, your SOS closes on its own after 15 minutes and you can send it again. One SOS at a time per player.'],
          ['How do I become a rescuer?','Nothing to ask for: stay connected to the site or the overlay. When a pilot goes down, a red card shows the place and the reward. "I\'m going" (Alt+J in the overlay), then invite them to your party in game.'],
          ['What if I drop a mission?','You can withdraw as long as it isn\'t approved, but it shows in your history and blocks the "Word kept" achievement.']
        ]},
        { id:'org', t:'Organizations', s:'Your group, your outings, your Discord.', q:[
          ['How do I create my organization?','"Organization" in the menu, then "Create my organization": a name, an emblem (or your logo), and who can get in. At the end you get a link: paste it on your Discord, one click and your members are in.'],
          ['Who can get in?','Your choice: by invite (with your link), on request (you accept or decline), or open door. Change your mind any time with "⋯".'],
          ['How do I create my organization\'s theme?','Leader only: "⋯", then "Theme". Pick one of the four styles, then its colours (one for Terminal and Retro, three for Neon and Ship hardware). The whole site changes live as you choose. "Save" gives it to your members.'],
          ['Where do I find my organization\'s theme?','In your profile, "Appearance": it joins the four styles, under your organization\'s name. The overlay follows. It is the only one that replaces the Couriers United logo with your organization\'s. If you leave, you get your previous style back.'],
          ['Where can I see every organization?','"Directory" tab of your Organization page, or right on that page if you have none. Click an organization to read its description.'],
          ['How do I write the order of the day?','"HQ" tab of your organization, for the leader and officers: a title, a message if you like, a cover photo if you like (drag it to frame it). It shows at the HQ and on every member\'s dashboard, and it stays until one of you changes or removes it. Nobody else sees it.'],
          ['How do I find a place when there are many?','The list sorts places by world: click a world to go there. From 7 places on, a search box appears: type a name, a type, an author or a resource, or pick a type with the icons.'],
          ['What is the Map?','The "Map" tab of your Organization page: the places your organization wants to find again, on every planet and moon. Only its members see them, and all of them can add some.'],
          ['How do I save a place on the Map?','Map, then "Save a place". Send a screenshot taken from above: the outline draws itself, one click corrects it. No screenshot? A simple square will do. In game, type /showlocation in the chat: the overlay catches the position, or paste it on the site. Then add the type, the access, the resources, your photos and a name.'],
          ['How do I claim a plot?','Open a place, "Open the plan", zoom in and place your 100, 200 or 300 m square, which you can cut to shape. One plot per player and per place.'],
          ['What is "The week" for?','It shows the outings and reserved jobs of the next seven days. Click an outing to open it, or a day to plan one on that date.'],
          ['How do I reserve a job or event for my organization?','Create it as usual: the last step asks "Who is it for?". Everyone, or your organization. A reserved job wears your organization\'s colour and emblem, and nobody else sees it, except CU admins for moderation. Short of people? "Open to everyone" on its page.'],
          ['Does a reserved job count for my career?','Yes, for your ranks and achievements. It does not count in the public leaderboard, so that it stays fair for everyone.'],
          ['How do we get our jobs on our own Discord?','"Discord" tab of your organization (leader and officers): invite the bot, then paste the link of the channel where it should announce. Nothing reserved goes to the Couriers United server.'],
          ['Can the bot announce public jobs on our server too?','Yes: same tab, turn on "Public jobs and events". Everything open to all on CU then lands in your channel, SOS included, within about a minute. Your reserved jobs keep your colour, public ones are marked "Public".'],
          ['What if a member sends an SOS?','Every pilot sees it, as before. But for your own it wears the organization\'s colour, and the bot announces it right away on your server if "Organization jobs" is on.'],
          ['How do I change my organization\'s colour?','Leader only: "⋯", "Edit", "Emblem" step. If you do not pick one, it follows the main colour of your theme.'],
          ['What can officers do?','Invite, accept or decline a request, remove a member, write the order of the day and set up Discord. Only the leader appoints officers, hands over or deletes the organization.'],
          ['Can I be in two organizations?','No, one at a time. Leave the first with "⋯" before joining the other: your seats on its reserved jobs are then freed.'],
          ['What does "Verified" mean?','The Couriers United team checked that the organization exists on the RSI site and that its leader is the right person. Ask us on Discord.']
        ]},
        { id:'crew', t:'My availability', s:'Crewman, courier or both: say you\'re ready.', q:[
          ['What is "My availability"?','A single button, at the top of Jobs (and in the overlay), to say "I\'m ready to play now". You choose: crewman (to join other players\' crews), courier (to take deliveries, if you have the courier role), or both.'],
          ['Where do I show up?','In the "Players available" list in Jobs, in the online members list (with a Crew / Courier badge), in the in-game overlay and, as a crewman, in the Discord "crew-available" channel, whose name shows how many players are available.'],
          ['How long does it last?','1 to 4 h, your choice. 10 min before the end you get a reminder to extend. At the end it turns itself off: no fake availability.'],
          ['It expired but I\'m still playing.','You get a notification on the site and a DM from the Discord bot with a link: one click on "Still playing" turns it back on with the same settings.'],
          ['How do I find a crew?','Expand the "Players available" list: each player\'s roles (pilot, gunner, engineer…), system and note. Click "Message" to write to them, or post an event job to gather everyone.']
        ]},
        { id:'courier', t:'Deliveries', s:'Get it delivered, or deliver yourself.', q:[
          ['How does a delivered order work?','You pick items sold in in-game shops, a system and a delivery spot. A courier accepts, buys the cargo, hauls it and hands it over on site.'],
          ['How much does delivery cost?','The item price plus the courier commission (travel and risk). The total is shown before you confirm.'],
          ['How do I track my order?','In the Dashboard: pending, accepted, cargo bought, in transit, delivered. You can message the courier any time, and cancel as long as they haven\'t bought the cargo.'],
          ['How do I become a courier?','In Jobs › Courier runs, click "Apply": write why you want to become a courier and accept the charter. Admins get your application in their messages and answer you there. A courier is a pillar of trust: any abuse (stealing goods or aUEC, scams) leads to a ban.'],
          ['How do I show I\'m delivering right now?','With "My availability": pick "Courier" or "Crew + courier". Customers see you as available until it ends, then it turns itself off.'],
          ['How do I earn money?','You keep the commission of every delivery. Your total margin is shown in your courier space.']
        ]},
        { id:'sell', t:'Trade', s:'Trading and cargo to offload.', q:[
          ['What is "Trade"?','A page in the menu (and the "Trade" button in the quick actions, on the site and in the overlay). Pick your activity, then answer one question per screen: Trading (your ship, then where you are) or Where to sell my cargo? (your commodity, where you are, how many SCU). We compare terminals and suggest 3 routes at most.'],
          ['How are trading routes picked?','For every route from your location, we work out what you can really load: the smallest of your hold, your budget (optional, above the results), the stock at the departure terminal and what the arrival terminal buys. We then assemble multi-stop routes: up to 3 terminals to load up (often on the same moon or planet) and 2 to sell, in the shortest order. You get 3 routes: max profit, bulk haul (a single commodity, one buy and one sale, preferably sold at a station, including in a neighbouring system if it pays more: ideal for big holds), and small budget (or the shortest if your budget already limits everything). We also look at neighbouring systems (through the gateways): if one pays much more, the 3rd route becomes "Worth the trip" and takes you there, gateway included. To limit the risk out there: 3 stops at most, at least one buy or sale at a space station, and in Pyro every stop must bring at least 300,000 aUEC, otherwise we skip it.'],
          ['Why aren\'t your routes the UEX ones?','Because everyone runs the top UEX routes, and stocks are empty when you get there. We cross the buy and sell prices of every commodity at every terminal ourselves (UEX reports, updated hourly): these are Couriers United routes. We trust the average stock rather than the last report, skip "empty" or "very low" stocks and terminals that no longer buy, and a route everyone runs goes after the others. When a member takes a route, what they will buy is taken out of the stock for other members for 90 minutes: we don\'t send two of you to empty the same terminal. "Done" frees that stock.'],
          ['How do I read a route map?','Click one of the 3 routes: it animates on a diagram of the system (planets, moons, Lagrange points), stop by stop, and the route sheet next to it details what to buy (orange) and sell (green), quantity, price and how full your hold is. Zoom with the scroll wheel or pinch on phone, drag to move, double-click to reframe the route. Distances come from UEX (orbit to orbit): the time is an estimate.'],
          ['Nothing to buy where I am?','If your location has little to sell (fewer than 3 routes, or not enough to fill half your hold), we look for departure points around you: first your planet and its stations, then the rest of your system, then other systems if needed. So there is always an option. The route then takes 2 legs: you go load up there, then sell elsewhere. The time shown counts both legs.'],
          ['What does "See details" show?','The investment (quantity × buy price), buy and sell prices with the stock at departure and the demand at arrival, the trips, and for each terminal its equipment according to UEX (loading dock, freight elevator, cargo center, docking port), accepted crate sizes, monitored space and how old the reported price is.'],
          ['And for "Where to sell my cargo?"?','Three routes: the most profitable (best earnings per minute of travel), the closest and the one that takes the most (the terminal with the lowest stock, at the best price). If nobody pays more nearby, the closest is also the most profitable.'],
          ['Where do the prices and photos come from?','From UEX Corp: community-reported prices, refreshed every 5 minutes, and the ship photos (made lighter before display). Only reports under 14 days old are kept. Trips are estimated (quantum jump, takeoff, landing): treat them as guidance.'],
          ['What happens once I pick a route?','"Go" (or "Sell here") makes it your current route: a banner shows the destination and the earnings on the Trade page, the Dashboard and in the overlay, even folded. "Done" removes it; otherwise it clears itself after 4 h.'],
          ['What if my cargo is stolen?','Stolen goods can\'t be sold at regular terminals. In "Where to sell my cargo?", turn on the "Stolen goods" switch: we only suggest terminals that ask no questions (flagged by UEX Corp, like Devlin Scrap & Salvage). If none has a reported price for your commodity, we still list those places. While it\'s on, the site and the overlay turn red, pirate mode; the "Stolen goods" pill at the bottom of the screen turns it off. Pirate mode also turns on by itself when you join a pirate job or event.'],
          ['I\'m hauling a big load, can I get an escort?','Yes: "Request an escort" opens a pre-filled escort job (departure, destination, trip time, suggested reward). The public listing only shows a value range, never the exact value of your cargo.']
        ]},
        { id:'refinery', t:'Refinery', s:'A countdown for each ore you drop off.', q:[
          ['What is "Refinery" for?','So you never forget your ores. When you drop a load off for refining in game, note it on the site or in the overlay: the ore (Construction Material included), the refinery and the time remaining shown on the terminal. A countdown starts for each one.'],
          ['Where do I open it?','From the menu, "Refinery", or from the Create button › Refinery timer.'],
          ['Where do I see my countdowns?','In the "To check" list of the Dashboard (one line per ore, with the location and the time left), at the top of the Refinery page, and in a small pill at the bottom right of the site (top right in game, overlay folded).'],
          ['And when it\'s ready?','A notification shows on the site and in the overlay and stays on screen until you click it. One click dismisses it everywhere (site, overlay, other devices) and marks the ore as collected.'],
          ['What is the % next to the refineries?','Each refinery\'s yield for the chosen ore (bonus in green, penalty in red), reported by the community on UEX Corp. Refineries are sorted from best to worst for that ore, and the yield is shown next to each timer.'],
          ['I made a mistake, can I remove a timer?','Yes: on the Refinery page, the cross on the right of a running job removes it.'],
          ['Do I need to sign in?','No, but without an account your timers stay on this device only. Signed in, they follow you to the overlay and your other devices (30 running jobs at most, 14 days max each).']
        ]},
        { id:'radio', t:'Radio', s:'Player stations while you play.', q:[
          ['What is the radio?','A player tucked in the "Off duty" corner at the bottom of the site sidebar (More menu on phones) and of the overlay. Every station is created by players and checked by an admin. A station\'s ▶ starts it right away; clicking the station opens its album: play, previous or next track, position, volume, and the track list (the next one is marked "Up next").'],
          ['Does it start on its own?','Never. It starts when you press Play and loops through the station\'s tracks. It remembers your station, each station\'s track and position, and the volume: switch stations and come back, you pick up where you left off.'],
          ['Can I close the player and keep the music?','Yes: close the player, the music keeps going and a mini player follows you at the bottom left of the screen (cover, pause, next track, ✕ to stop). In game, with the overlay folded, it stays under the pill. Your keyboard media keys work too.'],
          ['Does it slow down the game or the site?','No: plain audio files (about 4 MB per track), only downloaded when you press Play. No looping animation in the overlay.'],
          ['Does music play in two tabs at once?','No: if you start the radio in another tab of the site, the first one pauses.'],
          ['Can I create my own radio?','Yes. In the radio, at the very bottom of the stations: "Create your radio". Give it a name, a genre, a cover (compressed automatically) and up to 10 tracks in MP3 or M4A (8 MB max each), in the order you want. One radio per player. You can also create it from the overlay: the editor opens right inside.'],
          ['Why isn\'t my radio showing up right away?','Every radio is checked by an admin before going on air. You get a notification when it is approved, or declined with a reason: fix it and send it again. Editing a radio that is already on air takes it off air until it is reviewed again.'],
          ['Can I use tracks made with Suno?','Yes, if you have the rights. With a Suno Pro or Premier plan, songs made while subscribed are yours. On Suno\'s free plan, they belong to Suno and are for personal, non-commercial use only. Never tracks by other artists: they will be declined. Every player radio has a ⋯ button to report it to the admins.'],
          ['Where are my tracks stored?','On storage dedicated to radios (Cloudflare R2), separate from the site. Deleting your radio deletes its files.']
        ]},
        { id:'arcade', t:'Arcade', s:'Three mini-games for quantum travel, plus correspondence chess.', q:[
          ['Where is the arcade?','On the website: in the "Off duty" corner at the bottom of the sidebar, under the radio. In game: same place in the overlay, in large format. Three games: Cargo Hold, Pyro Ambush and Ground Assault. It is played on a computer (mouse + keyboard); on phones you can only check the leaderboard.'],
          ['How does Cargo Hold work?','Seen from above, a Drake Ironclad Assault with its hold roof open. Crates drift in from the top and bottom of the screen: hold the click on a crate to grab it with the tractor beam, then drop (or throw) it into the hold. Big crates score more but are heavier and heat the beam: overheat and it cuts out for a moment. Red debris costs points; quick back-to-back deliveries build your combo. 90 seconds.'],
          ['How do I challenge another player?','On the Cargo Hold card, "Play" then "Versus mode": pick your opponent, they get the challenge in their messages (or in the overlay, where you can accept and play without leaving Star Citizen). As soon as they accept (within 15 minutes) you are both in the duel room: your two Ironclads face to face on the same screen, the same crates to fight over. Grab the same crate and both beams pull and heat faster: the first to overheat lets it go to the other. Most SCU wins. "Rematch" sends a new challenge.'],
          ['And Pyro Ambush?','Pirates rip an Ironclad Assault out of quantum. In an F7A Hornet Mk II, escort it as far as you can: the run lasts as long as the Ironclad holds (your Hornet comes back after 3 seconds if shot down). The further you go, the harder it gets. WASD or arrows to fly, mouse to aim, click or space to fire (twin cannons).'],
          ['What are the Pyro power-ups?','Pirate wrecks sometimes drop a power-up (fly over it): Capital Shield (the Ironclad takes no damage for 5 s), Squadron (2 Hornets join you for 20 s), Missiles (homing missiles for 10 s), Sustained fire (four cannons, bigger rounds for 20 s). They stack, and the squadron also gets missiles and sustained fire.'],
          ['How does Ground Assault work?','One tank against the Nine Tails on a Pyro moon: infantry, rocket troopers, buggies, bunkers and tanks on the ground, fighters, bombers and dropships in the sky. The run is endless and keeps getting harder. Solo, you drive (A / D or arrows), fire the cannon (left click) and the anti-air flak (right click). Keys 1, 2, 3 send power to engines, weapons or shields. Glowing crates on the ground are power-ups (repair, shield, air strike, explosive shells): drive over them.'],
          ['How do several players share one tank?','"Play" then "Crew mode" on the Ground Assault card: invite up to 3 players, they get the invite in their messages (website or overlay) and climb aboard with "Climb aboard", even mid-run. Everyone has a station: driver (drive, cannon, power), AA gunner (flak; right click marks a ground target), then from 3 players the tank becomes a Drake Bastion with a heavy turret (lobbed mortar) and a rear AA (missiles). Playing together pays: crew bonus ×1.3 for 2, ×1.6 for 3, ×2 for 4, shared combos, "crossfire" when two stations take down a ground and an air target within a second, and a marked target takes double damage from the heavy turret.'],
          ['How does a multiplayer run connect?','Crew or duel: directly between the players\' computers (a direct connection, like a video call): nothing is written to the database during the run. If a router or firewall blocks it, the game goes through the server, a bit less smooth. The leaderboard is split by crew size: solo, duo, 3 and 4 players.'],
          ['How does the leaderboard work?','Two leaderboards per game: this week (your best score Monday to Sunday, reset on Monday) and all time (your best score since the arcade opened). You need to be signed in; your score is only sent when it beats your weekly record, and it counts for all time too. The website and the overlay share the same leaderboards.'],
          ['What about sound?','Each game has its own sound effects (cannon, flak, explosions, tractor beam, engines), placed left or right depending on where things happen on screen. The speaker button in the game bar mutes or unmutes them; your choice is remembered. During Ground Assault, the onboard radio plays in the background.'],
          ['Does it use a lot of resources?','No: games are only downloaded when you start one, and pause as soon as you switch tabs or pages, or fold the terminal in game (except in a duel, where the race goes on).'],
          ['How do I play chess?','On a computer or a phone (More menu › Arcade): in the arcade, "Chess" cabinet: "New game", pick your opponent and the game starts (colours drawn at random). They get the invite in their messages. Click a piece then its square, or drag it. Two views: 3D (hold right click or use two fingers to orbit the board, wheel or pinch to zoom) and top. ← → to step through the moves, V to switch view.'],
          ['Do we have to play at the same time?','No, it is a correspondence game: each player moves whenever they like, and the game stays open for hours or days. On every move your opponent gets a notification (website and overlay); if you are both on the board, the move arrives live. With no move for 30 days, the player who had to move loses on time.'],
          ['Resign, draw, decline?','The game\'s ⋯ menu: offer a draw (your opponent accepts or keeps playing) or resign. Until you have played your first move, you can decline a game someone offered you. Checkmate, stalemate, threefold repetition, the 50-move rule and insufficient material are detected automatically.'],
        ]},
        { id:'career', t:'Careers', s:'Ranks, achievements and frames to unlock.', q:[
          ['Which careers are there?','Four: jobber (successful missions), courier (deliveries), seller (sales) and explorer (places saved on the Map). Each has 4 ranks, unlocked at 5, 15 and 25.'],
          ['Jobber ranks?','Freelancer, Mercenary, Veteran then Legend, based on your successful missions on jobs hosted by other players.'],
          ['What are jobber achievements?','14 achievements (First contract, Dead or Alive, Bodyguard, Verse tour, Patron…). They unlock on their own, only from the site\'s data (missions approved by the host): they can\'t be self-reported.'],
          ['How does the explorer career work?','Scout, Pathfinder, Cartographer then Pioneer: your rank follows the number of places you saved on your organization\'s Map. Several places in the same spot (within 2 km or so) only count once.'],
          ['What are explorer achievements?','14 achievements (Campfire, Pics or it didn\'t happen, Caver, Lost the north, Town founder…). Six of them unlock an animated frame for your banner. Other players see your achievements and your rank, never your places.'],
          ['What are ranks and achievements for?','They show on your profile ("My shop"): your rank badges next to your name, the details in the Career and Achievements tabs. They also unlock animated frames (radar, reticle, convoy, black flag, formation…) for your banner and shop. On a computer, hover over a player\'s name: you see their frame, how to earn it and how many players have it. When you earn a frame, the site offers to put it on right away; you can change it whenever you like by editing your shop.']
        ]},
        { id:'overlay', t:'Overlay', s:'Couriers United without leaving the game.', q:[
          ['What is the overlay?','A small Windows app (6.5 MB) that puts Couriers United on top of Star Citizen. Inside, it\'s the whole site: same menu, same pages, same messages. At the top, your character live, or your ship when you\'re at the controls.'],
          ['Can I still see the game with the overlay open?','Yes: the format button at the top right switches to compact, a phone-sized overlay tucked to the right of the screen. Opacity is in the settings.'],
          ['How do I install it?','From Microsoft Store: Overlay page in the menu › "Get it from Microsoft Store" (or search "Couriers United Overlay" in the Store). Launch it from the Start menu and sign in with the same Discord account as on the website. If you can\'t use the Store, an .exe file is still available below the button: it isn\'t signed, so Windows may show "Windows protected your PC" (More info › Run anyway).'],
          ['How do I update the overlay?','Nothing to reinstall. When folded, the overlay updates itself when a new version ships (unless the radio is playing or a tour is running). When open, an "Update" button shows up at the top: one click, a few seconds, and you are back on the same screen (the radio resumes). You can also force it from the settings.'],
          ['What are the shortcuts?','Alt+F6 opens or closes the overlay, Alt+M opens messages, Alt+J takes the last alerted job, Esc brings you back to the game.'],
          ['Does it need administrator rights?','No: the overlay runs with normal Windows rights. One special case: if you start Star Citizen as administrator, Windows prevents the overlay from reading Alt+M and Alt+J (Alt+F6 still works, and the overlay tells you). Start the game normally to get everything back.'],
          ['What does it add on top of the website?','In-game alerts (new job, message, order, approved mission), your achievements and new ranks announced the moment they drop, and every form (job, event, listing, order) right inside the overlay.'],
          ['How do I link the overlay to the game?','In the overlay: the "Link" button at the top left, or settings › Game link. In Star Citizen, Options › Comms, FOIP, VR & Head Tracking, at the very bottom: set Game Telemetry to Yes, click the Passphrase line to copy the code, then paste it in the overlay. You only do it once. It needs version 0.5.9 of the overlay (updated by Microsoft Store).'],
          ['What does the overlay see once linked?','Your character (health, oxygen, food, water, temperature, heart rate, balance, CrimeStat, place) and your ship when you fly (hull, shields, fuel, speed, quantum travel). It also sees when you go down, to offer an SOS. All of it is shown to you alone, through Star Citizen\'s official service, read-only: nothing is sent or stored. One click hides your balance, and you can unlink at any time.'],
          ['Does it touch the game?','No. It\'s a separate Windows window, like Discord or a browser: it injects nothing and doesn\'t read the game\'s memory. You remain responsible for using it within Cloud Imperium Games\' terms.'],
          ['How do I get guided to a place?','Open the place on the Map, "Take me there", then type /showlocation once in the game chat. The ribbon shows where to turn, with the distance. One command per trip, unless you make a quantum jump. On arrival the photo of the place shows, then everything disappears. It needs version 0.5.13 of the overlay, linked to the game.'],
          ['Does guidance work on foot or in a ground vehicle?','Partly: the game then shares neither your heading nor your speed. The overlay tells you the direction and the distance, and each /showlocation updates them.'],
          ['What is the card that shows when I arrive somewhere?','The air, the temperature, the largest hangar and autoload for the place you reach (places come from UEX). It leaves on its own, and you can turn it off in settings, "Arrivals". It needs the latest version of the overlay, linked to the game.'],
          ['I can\'t see it in game.','Switch Star Citizen to Windowed or Borderless (not exclusive fullscreen), then press Alt+F6.'],
          ['Are messages up to date?','Yes: messages, notifications and presence (green dot online, grey offline) sync live with the site.']
        ]},
        { id:'buy', t:'Market', s:'Buy and sell between players.', q:[
          ['How do I buy an item?','Open the listing, click "I\'m interested" and send your request (quantity, and an offer if the price is negotiable). The seller replies in the messenger, then you meet in game for the trade.'],
          ['What is a blueprint on the market?','An item crafted to order by a player who owns the blueprint. Depending on the listing, you bring the materials or take the ready-made version.'],
          ['I can\'t find what I want.','Post a "wanted item": sellers who have it can make you an offer directly.'],
          ['How do I open my shop?','In "My shop" › Customize: name, description, color, texture, animated frame, logo, and you\'re live. Your page is the same for you and for other players. Share its link and climb the weekly leaderboard.'],
          ['How do I pay?','In aUEC, in game, on hand-over. The site never touches your money.']
        ]},
        { id:'safe', t:'Safety', s:'Play and trade with confidence.', q:[
          ['How do I avoid scams?','Check the person\'s profile, sales, successful missions and upvotes. For big amounts, split the trade or use a trusted courier.'],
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
    var total = 0; t.sec.forEach(function(s){ total += s.q.filter(Boolean).length; });
    var html =
      '<header class="cu-hero cu-faq-hero"><div class="cu-hero-copy"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div>' +
      '<h1 class="cu-hero-t">' + esc(t.a) + ' <span>' + esc(t.b) + '</span></h1>' +
      '<p class="cu-hero-l">' + esc(t.l) + '</p>' +
      '<label class="cu-faq-search"><span class="cu-faq-lens" aria-hidden="true"></span><input type="search" id="cuFaqQ" placeholder="' + esc(t.ph) + '" autocomplete="off"></label>' +
      '<button type="button" class="btn-secondary cu-faq-tour" data-tour><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M10 8.5v7l6-3.5z"/></svg><span>' + esc(t.tour) + '</span><em>' + esc(t.tourS) + '</em></button>' +
      '</div>' + window.CU.sceneHtml('faqComms', t.cap) + '</header>' +
      '<div class="cu-faq-body"><nav class="cu-faq-nav" aria-label="' + esc(t.cats) + '"><div class="cu-faq-nav-h">' + esc(t.cats) + ' <em>' + esc(t.count.replace('{n}', total)) + '</em></div>' +
      t.sec.map(function(s, i){ return '<button type="button" data-go="' + s.id + '"><span>' + (i < 9 ? '0' : '') + (i + 1) + '</span>' + esc(s.t) + '<em>' + s.q.filter(Boolean).length + '</em></button>'; }).join('') +
      '</nav><div class="cu-faq-main">' +
      t.sec.map(function(s, i){
        return '<section class="cu-faq-sec" id="cuFaq-' + s.id + '">' +
          '<header class="cu-sec-h"><span class="cu-sec-k">' + (i < 9 ? '0' : '') + (i + 1) + '</span><div class="cu-sec-tt"><h2>' + esc(s.t) + '</h2><p>' + esc(s.s) + '</p></div></header>' +
          '<div class="cu-faq">' + s.q.filter(Boolean).map(function(q){ return '<details><summary>' + esc(q[0]) + '</summary><p>' + esc(q[1]) + '</p></details>'; }).join('') + '</div></section>';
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
    el.querySelector('[data-tour]').addEventListener('click', function(){
      var logged = false; try{ logged = !!(session && session.user); }catch(e){}
      if(!logged){ try{ needLogin('generic'); }catch(e){} return; }   // la visite montre l'espace membre
      try{ window.CU.go('orders'); }catch(e){}
      setTimeout(function(){ try{ window.CUTour.start(); }catch(e){} }, 250);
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
