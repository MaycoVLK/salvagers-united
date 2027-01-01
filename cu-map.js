/* =====================================================================
   COURIERS UNITED · La Map : les lieux d'un joueur et ceux de son organisation (page à part depuis le 30/12/2026, CU.go('map'))
   Un lieu est partagé avec l'organisation (vis 'org') ou perso (vis 'me', sans logo dans la liste) ; un joueur sans organisation n'a que des lieux perso.
   Tout ce qui bouge passe par UNE seule scène de points (CUPts.engine) :
   le globe, le pictogramme du type, la photo, le nom, puis de nouveau le globe avec le nouveau repère.
     CUMap.load(org, fini) → lit les lieux (org_places) ; CUMap.on(org) → l'onglet est-il ouvert à cette organisation ?
     CUMap.mount(hôte, org) → pose l'écran (la scène est gardée d'un rendu à l'autre)
     CUMap.latest(n) → derniers lieux, pour le QG · CUMap.open(id) → un lieu précis
   Un lieu = son dessin (cu-zone.js, première étape du parcours) + ses caractéristiques. Un seul parcours, « Noter un lieu », pour tous les membres.
   La fiche d'un lieu est le tiroir des annonces (CUSp.sheet). Positions et astres : cu-worlds.js. Guidage en jeu : cu-guide.js (overlay).
   Le relief des globes est dessiné, pas copié du jeu. Rien ne vient du jeu tout seul : le joueur tape /showlocation et choisit d'enregistrer.
   SQL : sql/2026-12-29-lieux-organisation.sql, puis -zones-parcelles, -zones-image, -lieux-fusion, -map-pour-tous et 2026-12-30-lieux-perso
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document;
var G = w.CUWorlds, OV = d.documentElement.classList.contains('cu-ovengine');
var RM = matchMedia('(prefers-reduced-motion:reduce)').matches, D2 = Math.PI / 180;

/* ------------------------------------------------------------------ textes */
var TX = {
  fr:{ editN:'Modifier {n}', em1:'Rien sur {n}', em1S:'Tes autres lieux sont sur leur planète.', allB:'Tous les biomes', whatPh:'Quantainium, Hadanite…', whatA:'Ajouter', rmT:'Retirer {n}', from:'Acheté à {n}', neuf:'Nouveau', share:'Partager avec {n}', shareD:'{n} est partagé avec ton organisation', sell:'Vendre ces données', arr:'{n} nouveau(x) lieu(x) sur ta Map', chgW:'Changer de planète', moon:'Lune de {n}', regs:'Lieux enregistrés', cmpC:'Comparer les {n} camps', pickC:'Choisir notre camp', shared:'Partagé avec {n}', vO:'Tous les membres le voient', vM:'Personne d\'autre ne le voit', em0:'Rien d\'enregistré', emS:'Clique sur la planète, choisis ton point, puis « Noter ce lieu ».', ph0:'Colle une position', ph1:'Colle un /showlocation ou -13.895°, 69.126°', diveH:'Plonger ici', moveP:'Clique ailleurs pour déplacer le point', sea:'Que de l\'eau par ici. Zoome avec la molette et vise une terre.', noR:'Pas encore de relief sur {n}.', dive:'Plonger', q0:'Où <span>es-tu</span> ?', cap:'En jeu, sur place, tape la commande dans le chat, puis colle ici tout de suite. Ou colle les coordonnées de la starmap du jeu, ou clique l\'endroit sur la planète.', capO:'En jeu, sur place, tape la commande dans le chat. L\'overlay attrape ta position tout seul. Ou colle ici des coordonnées de la starmap.', cmdOk:'Commande copiée', globeB:'Planète', m3:'Relief', m2:'Plan', sf:'Surface', ct:'Côte', tp:'Sommet', tapI:'Clique sur l\'île', tapG:'Clique où tu veux aller', gd:'M\'y guider', card:'Fiche', plts:'Parcelles', keep:'Noter ce lieu', me1:'Toi', altK:'d\'altitude', fromT:'depuis le sommet', fromC:'depuis la côte', stopF:'Arrêter', there:'Arrivé', wet:'C\'est de l\'eau. Clique sur la terre.', rock:'Un simple rocher. Choisis une terre plus grande.', noPos:'Je ne lis pas de position. Colle ton /showlocation, ou des coordonnées de la starmap comme -13.895°, 69.126°.', inSp:'Tu es dans l\'espace. Pose-toi, puis refais /showlocation.', noRel:'Le relief ne répond pas. Réessaie dans un instant.', soon:'Pas encore de relief sur {n} : on passe par une photo ou un carré.', near0:'Tu y es déjà.', spotN:'Point sur la Map', dirs:['N','NE','E','SE','S','SO','O','NO'], view:'Vue', plan:'Ouvrir le plan', planN:'Ouvrir le plan · {n} parcelle(s)', planS:'Dessiné', psz:'Taille d\'une parcelle', delK:'Supprimer {n} et {k} parcelle(s) ?', add:'Noter un lieu', find:'Chercher un lieu', nofind:'Aucun lieu ne correspond.', camp:'Notre camp', n:'{n} lieu(x)', back:'Tous les lieux', by:'Noté par {n}', go:'M\'y guider', scout:'Organiser un repérage', scoutT:'Repérage : {n}', scoutD:'On va voir {n} ensemble. Position : {c}', copy:'Copier', copied:'Position copiée', more:'Plus d\'actions', edit:'Modifier', del:'Supprimer', close:'Fermer', fresh:'Derniers lieux notés', facts:'Sur place', posH:'Position', critH:'Comme camp', approx:'Position à 2 km près : refais-la depuis l\'overlay, sur place.', dayIn:'Jour dans {t}', nightIn:'Nuit dans {t}', err:{ zone_shape:'Ce contour n\'est pas valable. Redessine-le.', zone_plots:'Une parcelle sort de ce nouveau contour.', plot_out:'Ta parcelle dépasse de la zone.', plot_over:'Quelqu\'un vient de prendre cette place. Décale ta parcelle.', plot_big:'Ta parcelle est trop grande.', map_full:'La map est pleine : 300 lieux au maximum.', map_mine_full:'100 lieux perso au maximum.', map_slow:'Doucement : 30 lieux par heure au maximum.', map_name:'Donne-lui un nom d\'au moins 3 lettres', map_photo:'Une photo n\'est pas passée. Retire-la et réessaie.', org_not_allowed:'Tu ne peux pas modifier ce lieu.' }, errG:'Ça n\'est pas passé. Rien n\'est perdu, réessaie.', sending:'Envoi…', retry:'Réessayer', sent:'C\'est dans ton overlay. Retourne en jeu.', noOv:'Ton overlay n\'est pas ouvert', noOvS:'Le guidage s\'affiche par-dessus le jeu. Lance l\'overlay, puis reclique ici.', getOv:'Voir l\'overlay', stopG:'Arrêter le guidage', calling:'On prévient ton overlay…', delQ:'Supprimer {n} de la map ?', deleted:'{n} n\'est plus sur la map', priv:'Toi seul', none:'Aucun lieu ici pour l\'instant.', prevW:'Monde précédent', nextW:'Monde suivant', globe:'Globe de {n}. Glisse pour le faire tourner.', photo:'Photo {n}', prevP:'Photo précédente', nextP:'Photo suivante',
    day:'Jour', night:'Nuit', vote:'Voter', voted:'Voté', voteB:'Voter pour ce camp', votedB:'Tu as voté pour ce camp', votes:'{n} vote(s)', crit:['Terrain','Ressources','Défense','Accès','Vue'],
    s:{ plan:'Plan', kind:'Type', out:'Conditions', land:'Accès', res:'Ressources', camp:'Camp', pics:'Photos', name:'Nom' },
    q:{ kind:'Qu\'as-tu <span>trouvé</span> ?', out:'Comment c\'est, <span>dehors</span> ?', land:'Comment on <span>s\'y pose</span> ?', res:'Qu\'est-ce qu\'on y <span>trouve</span> ?', camp:'Ça ferait un bon <span>camp</span> ?', pics:'Montre-<span>nous</span>', name:'Son <span>nom</span> ?' },
         next:'Continuer', skip:'Passer', quit:'Quitter', quitQ:'Quitter sans enregistrer ce lieu ?', save:'Enregistrer le lieu', saveE:'Enregistrer', saved:'{n} est sur la map', savedE:'{n} est à jour',
    drop:'Dépose tes photos ici', dropS:'ou clique pour les choisir. 5 au maximum.', left:'encore {n}', cover:'Couverture', mkCover:'Mettre en couverture', rm:'Retirer', wt:'{a} au lieu de {b}', full:'5 photos maximum', full3:'3 photos maximum', zip:'On l\'allège…',
    nameL:'Nom du lieu', namePh:'Plateau d\'Ambre', noteL:'Ce qu\'il faut savoir', notePh:'Par où arriver, quoi éviter, quoi emporter…', who:'Qui le voit ?', wMe:'Moi seulement', need:'Donne-lui un nom d\'au moins 3 lettres', det:'{n} détails sur {m}', near:'Le plus proche à côté', nearPh:'Station, avant-poste, ville…' },
  en:{ editN:'Edit {n}', em1:'Nothing on {n}', em1S:'Your other places are on their own planet.', allB:'All biomes', whatPh:'Quantainium, Hadanite…', whatA:'Add', rmT:'Remove {n}', from:'Bought from {n}', neuf:'New', share:'Share with {n}', shareD:'{n} is shared with your organization', sell:'Sell this data', arr:'{n} new place(s) on your Map', chgW:'Change planet', moon:'Moon of {n}', regs:'Saved places', cmpC:'Compare the {n} camps', pickC:'Choose our camp', shared:'Shared with {n}', vO:'Every member can see it', vM:'Nobody else can see it', em0:'Nothing saved yet', emS:'Click the planet, pick your spot, then "Save this place".', ph0:'Paste a position', ph1:'Paste a /showlocation or -13.895°, 69.126°', diveH:'Dive here', moveP:'Click elsewhere to move the point', sea:'Only water around here. Zoom in with the wheel and aim for land.', noR:'No relief on {n} yet.', dive:'Dive in', q0:'Where <span>are you</span>?', cap:'In game, on site, type the command in the chat, then paste here right away. Or paste the coordinates from the game\'s starmap, or click the spot on the planet.', capO:'In game, on site, type the command in the chat. The overlay catches your position by itself. Or paste coordinates from the starmap here.', cmdOk:'Command copied', globeB:'Planet', m3:'Relief', m2:'Map', sf:'Area', ct:'Coast', tp:'Summit', tapI:'Click the island', tapG:'Click where you want to go', gd:'Guide me there', card:'Details', plts:'Plots', keep:'Save this place', me1:'You', altK:'elevation', fromT:'from the summit', fromC:'from the coast', stopF:'Stop', there:'Arrived', wet:'That\'s water. Click on the land.', rock:'Just a rock. Pick a bigger piece of land.', noPos:'I can\'t read a position. Paste your /showlocation, or starmap coordinates like -13.895°, 69.126°.', inSp:'You\'re in space. Land first, then type /showlocation again.', noRel:'The relief isn\'t answering. Try again in a moment.', soon:'No relief on {n} yet: a photo or a square will do.', near0:'You\'re already there.', spotN:'Point on the Map', dirs:['N','NE','E','SE','S','SW','W','NW'], view:'View', plan:'Open the plan', planN:'Open the plan · {n} plot(s)', planS:'Drawn', psz:'Plot size', delK:'Remove {n} and {k} plot(s)?', add:'Save a place', find:'Find a place', nofind:'No place matches.', camp:'Our camp', n:'{n} place(s)', back:'All places', by:'Saved by {n}', go:'Guide me there', scout:'Plan a scouting trip', scoutT:'Scouting: {n}', scoutD:'Let\'s check out {n} together. Position: {c}', copy:'Copy', copied:'Position copied', more:'More actions', edit:'Edit', del:'Delete', close:'Close', fresh:'Latest places', facts:'On site', posH:'Position', critH:'As a camp', approx:'Position within 2 km: redo it from the overlay, on site.', dayIn:'Day in {t}', nightIn:'Night in {t}', err:{ zone_shape:'This outline isn\'t valid. Draw it again.', zone_plots:'A plot falls outside this new outline.', plot_out:'Your plot goes outside the zone.', plot_over:'Someone just took this spot. Move your plot.', plot_big:'Your plot is too big.', map_full:'The map is full: 300 places at most.', map_mine_full:'100 personal places at most.', map_slow:'Easy: 30 places an hour at most.', map_name:'Give it a name of 3 letters or more', map_photo:'A photo did not go through. Remove it and try again.', org_not_allowed:'You can\'t change this place.' }, errG:'It did not go through. Nothing is lost, try again.', sending:'Sending…', retry:'Try again', sent:'It\'s in your overlay. Back to the game.', noOv:'Your overlay isn\'t open', noOvS:'Guidance shows on top of the game. Start the overlay, then click here again.', getOv:'See the overlay', stopG:'Stop guidance', calling:'Calling your overlay…', delQ:'Remove {n} from the map?', deleted:'{n} is off the map', priv:'Only you', none:'No places here yet.', prevW:'Previous world', nextW:'Next world', globe:'Globe of {n}. Drag to spin it.', photo:'Photo {n}', prevP:'Previous photo', nextP:'Next photo',
    day:'Day', night:'Night', vote:'Vote', voted:'Voted', voteB:'Vote for this camp', votedB:'You voted for this camp', votes:'{n} vote(s)', crit:['Terrain','Resources','Defence','Access','View'],
    s:{ plan:'Plan', kind:'Type', out:'Conditions', land:'Access', res:'Resources', camp:'Camp', pics:'Photos', name:'Name' },
    q:{ kind:'What did you <span>find</span>?', out:'What\'s it like <span>outside</span>?', land:'How do you <span>land</span>?', res:'What can you <span>find</span> there?', camp:'Would it make a good <span>camp</span>?', pics:'Show <span>us</span>', name:'What\'s its <span>name</span>?' },
         next:'Continue', skip:'Skip', quit:'Quit', quitQ:'Quit without saving this place?', save:'Save this place', saveE:'Save', saved:'{n} is on the map', savedE:'{n} is up to date',
    drop:'Drop your photos here', dropS:'or click to pick them. 5 at most.', left:'{n} left', cover:'Cover', mkCover:'Use as cover', rm:'Remove', wt:'{a} instead of {b}', full:'5 photos at most', full3:'3 photos at most', zip:'Making it lighter…',
    nameL:'Place name', namePh:'Amber Plateau', noteL:'Good to know', notePh:'Which way in, what to avoid, what to bring…', who:'Who can see it?', wMe:'Only me', need:'Give it a name of 3 letters or more', det:'{n} of {m} details', near:'Closest place nearby', nearPh:'Station, outpost, city…' }
};
function L(){ try{ return w.CU && w.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
function T(){ return TX[L()]; }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
function fill(s, o){ return String(s).replace(/\{(\w+)\}/g, function(m, k){ return o[k] == null ? '' : o[k]; }); }
function pl(s, n){ return String(s).replace('{n}', n).replace(/\((s|x)\)/g, n > 1 ? '$1' : ''); }
function svg(p, c){ return '<svg viewBox="0 0 24 24" class="og-g' + (c ? ' ' + c : '') + '" aria-hidden="true"><path d="' + p + '"/></svg>'; }
function toast(m, bad){ try{ toastShow(m, bad); }catch(e){} }
function ask(q, o){ return w.cuConfirm ? w.cuConfirm(q, o) : Promise.resolve(true); }
function num(n, k){ return n.toLocaleString(L() === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits:k || 0, minimumFractionDigits:k || 0 }); }
function kb(n){ return n < 1048576 ? num(Math.max(1, n / 1024)) + (L() === 'en' ? ' KB' : ' Ko') : num(n / 1048576, 1) + (L() === 'en' ? ' MB' : ' Mo'); }

/* ------------------------------------------------------------------ mots du lieu */
var IC = { pen:'M4 20h4L20 8l-4-4L4 16zM13.500 6.500l4 4', find:'M10.500 4a6.500 6.500 0 1 1-.1 0M15.500 15.500L21 21', plus:'M12 4v16M4 12h16', sun:'M12 7.5a4.5 4.5 0 1 1-.1 0M12 1.5V4M12 20v2.500M1.500 12H4M20 12h2.500M4.500 4.500l1.800 1.800M17.700 17.700l1.800 1.800M19.500 4.500l-1.800 1.800M4.500 19.500l1.800-1.800', moon:'M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z', copy:'M8 8h12v12H8zM16 8V4H4v12h4', prev:'M15 4l-8 8 8 8', down:'M4 9l8 7 8-7', next:'M9 4l8 8-8 8', x:'M5 5l14 14M19 5L5 19', dots:'M5 12h.01M12 12h.01M19 12h.01', star:'M12 3l2.700 5.900 6.300.8-4.700 4.300 1.300 6.300L12 17.100 6.400 20.300l1.300-6.300L3 9.700l6.300-.8z', pic:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.500 9h.01', go:'M12 2l6 19-6-4-6 4z', pin:'M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12zM12 6.500a2.500 2.500 0 1 1-.1 0', lock:'M5 11h14v9H5zM8 11V7a4 4 0 0 1 8 0v4', flag:'M5 21V4h13l-3 4 3 4H5' };
var K = G.kinds;
// questions : clé, icône, libellé, réponses [clé, fr, en] ; m = plusieurs réponses
var Q = {
  out:[ { k:'biome', p:'M12 21V11M12 11c-5 0-7-3-7-7 5 0 7 3 7 7zM12 14c4 0 6-2 6-6-4 0-6 2-6 6zM4 21h16', fr:'Le biome', en:'Biome', o:[['desert','Désert','Desert'],['prairie','Prairie','Prairie'],['mount','Montagnes','Mountains'],['forest','Forêt','Forest'],['swamp','Marais','Swamp'],['alpine','Alpin','Alpine'],['beach','Plage','Beach'],['arctic','Arctique','Arctic'],['volcan','Volcanique','Volcanic']] },
    { k:'air', p:'M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7a2.500 2.500 0 1 1-2.500 2.500', fr:'L\'air', en:'Air', o:[['ok','Respirable','Breathable'],['helm','Casque obligatoire','Helmet needed'],['tox','Toxique','Toxic']] },
    { k:'temp', p:'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0zM12 9v8', fr:'Température', en:'Temperature', o:[['ice','Glacial','Freezing'],['cold','Froid','Cold'],['mild','Doux','Mild'],['hot','Chaud','Hot'],['burn','Brûlant','Scorching']] },
    { k:'sky', p:'M7 17a4.500 4.500 0 1 1 1-8.900A5.500 5.500 0 0 1 18.500 10 3.600 3.600 0 0 1 18 17zM9 20.500h.01M13 20.500h.01M17 20.500h.01', fr:'Météo', en:'Weather', o:[['calm','Calme','Calm'],['wind','Vent','Windy'],['fog','Brume','Foggy'],['storm','Tempêtes','Stormy']] },
    { k:'risk', p:'M12 3l8 4v6c0 4-3.500 6.800-8 8-4.500-1.200-8-4-8-8V7zM12 8v5M12 16.500v.1', fr:'On y croise', en:'You\'ll meet', o:[['none','Personne','Nobody'],['fauna','Des créatures','Creatures'],['npc','Des hostiles','Hostiles'],['pvp','Des joueurs','Players']], m:1 } ],
  land:[ { k:'ground', p:'M2 19h20M3 15l5-5 4 3 4-6 5 8', fr:'Le sol', en:'Ground', o:[['flat','Plat','Flat'],['slope','En pente','Sloped'],['rough','Accidenté','Rough']] },
    { k:'ship', p:'M12 2l3 9 7 5v2l-7-1-1 4h-4l-1-4-7 1v-2l7-5z', fr:'Plus gros vaisseau', en:'Largest ship', o:[['s','Petit','Small'],['m','Moyen','Medium'],['l','Grand','Large'],['xl','Capital','Capital']] },
    { k:'car', p:'M3 16v-4l3-5h11l4 5v4zM7 16a2 2 0 1 0 .1 0M17 16a2 2 0 1 0 .1 0', fr:'En véhicule', en:'By vehicle', o:[['yes','Ça passe','Works'],['hard','Difficile','Tricky'],['no','À pied seulement','On foot only']] },
    { k:'cover', p:'M12 3a5 5 0 0 0-5 5c0 5 5 12 5 12s5-7 5-12a5 5 0 0 0-5-5zM4 21L20 5', fr:'Vu du ciel', en:'From the sky', o:[['open','À découvert','In the open'],['some','Un peu d\'abri','Some cover'],['hid','Bien caché','Well hidden']] } ],
  res:[ { k:'loot', p:'M12 3l6 6-6 12L6 9zM6 9h12', fr:'À ramasser', en:'To collect', m:1, o:[['hand','Minerai à la main','Hand mining'],['roc','Minerai au ROC','ROC mining'],['ship','Minerai au vaisseau','Ship mining'],['gas','Gaz','Gas'],['plant','Plantes','Plants'],['box','Caisses','Crates'],['scrap','Ferraille','Scrap']] },
    { k:'what', p:'M4 9l4-5h8l4 5-8 12zM4 9h16M9 9l3 12 3-12', fr:'Lesquelles', en:'Which ones', tags:8 },
    { k:'water', p:'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z', fr:'De l\'eau', en:'Water', o:[['yes','Sur place','On site'],['near','Pas loin','Nearby'],['no','Non','None']] },
    { k:'near', p:'M4 21V10l8-6 8 6v11M2 21h20', fr:'near', en:'near', txt:1 } ]
};
// ressources proposées à la saisie ; le joueur peut en écrire une autre
var RES = ['Agricium','Aluminum','Aphorite','Beradom','Beryl','Bexalite','Borase','Carinite','Copper','Corundum','Dolivine','Feynmaline','Glacosite','Gold','Hadanite','Hephaestanite','Ice','Iron','Jaclium','Janalite','Laranite','Lindinium','Quantainium','Quartz','Riccite','Saldynium','Savrilium','Silicon','Stileron','Taranite','Tin','Titanium','Torite','Tungsten'];
var ALLQ = [].concat(Q.out, Q.land, Q.res), BIO = Q.out[0];
function word(q, v){ var i = L() === 'en' ? 2 : 1; return q.txt ? v : q.tags ? [].concat(v).join(', ') : [].concat(v).map(function(x){ var o = q.o.filter(function(y){ return y[0] === x; })[0]; return o ? o[i] : ''; }).filter(Boolean).join(', '); }
function has(v){ return Array.isArray(v) ? v.length > 0 : !!v; }

/* ------------------------------------------------------------------ astres et lieux */
var W = G.list, P = [], loadT = 0, loadId = null;
function world(id){ return G.get(id) || G.get('nyxi'); }
function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
function rpc(n, a){ return Promise.resolve(sb.rpc(n, a || {})).then(function(r){ return r || {}; }, function(e){ return { error:e }; }); }
function errMsg(e){ var m = (e && e.message) || '', t = T(), k = Object.keys(t.err).filter(function(x){ return m.indexOf(x) !== -1; })[0]; return k ? t.err[k] : t.errG; }
// o : l'organisation du joueur, ou null. Sans organisation, on ne lit la base que si la page est ouverte.
function load(o, cb, force){
  if(!me() || (!o && !shown() && !force)){ if(loadId){ loadId = null; P = []; load.sig = ''; load.ok = false; loadT = 0; } org = o || null; return Promise.resolve(); }
  org = o || null; loadT = Date.now(); var t0 = Date.now();
  return Promise.all([rpc('org_places'), rpc('org_zones')]).then(function(rr){ var r = rr[0], zs = !rr[1].error && Array.isArray(rr[1].data) ? rr[1].data : null;
    load.ok = !r.error || load.ok; if(r.error || !r.data){ if(r.error && !/PGRST202|42883/.test(r.error.code || '')) console.warn('org places', r.error); if(shown() && S.v !== 'add') panel(false); return; }
    var was = loadId, d1 = r.data; loadId = o ? o.id : 'me'; if(d1.now) G.skew(Math.round(d1.now - (t0 + Date.now()) / 2), Date.now() - t0); S.my = d1.my || 0; var sig = JSON.stringify([d1.places, zs]); if(sig === load.sig && was === loadId) return; load.sig = sig;
    P = (d1.places || []).filter(function(p){ return K[p.k] && G.get(p.w); }); var by = {}; (zs || []).forEach(function(z){ by[z.pid] = z; }); P.forEach(function(p){ p.zone = by[p.id] || null; if(p.zone) p.zone.n = p.n; }); if(cb) cb();
    if(zon) zone().refresh((P.filter(function(p){ return p.zone && p.zone.id === zone().id(); })[0] || {}).zone);
    if(!shown()) return; if(S.v === 'ile'){ ileSync(); panel(false); tete(); return; } if(S.v !== 'add' && !busy){ sync(); panel(false); head(); if(S.sel) get(S.sel) ? sheet(S.sel, true) : closeSheet(); }
  });
}
// les images d'un lieu : ses photos du sol, puis la vue du dessus
function shots(p){ return (p.ph || []).concat(p.zone && p.zone.img ? [p.zone.img] : []); }
function src(x){ return typeof x === 'string' ? x : x.url; }
function small(x){ return String(x).replace(/\.(webp|jpg|png)$/, '-s.$1'); }   // vignette envoyée à côté de chaque photo
function vec(la, lo){ var a = la * D2, b = lo * D2; return [Math.sin(b) * Math.cos(a), -Math.sin(a), Math.cos(b) * Math.cos(a)]; }
// écrit comme dans la starmap du jeu ; copié, le nom de l'astre vient devant : collé dans la Map, le point se retrouve quelle que soit la planète affichée
function posTxt(p){ return G.label(p, true); }
function hour(p){ return G.hour(p); } function isDay(p){ return G.sun(p).day; }
function hourTxt(p){ var h = hour(p); return ('0' + Math.floor(h)).slice(-2) + ':' + ('0' + Math.floor(h % 1 * 60)).slice(-2); }
function sunTxt(p){ var s = G.sun(p), t = T(); if(s.m == null) return ''; return fill(s.day ? t.nightIn : t.dayIn, { t:s.m > 59 ? Math.floor(s.m / 60) + ' h ' + ('0' + s.m % 60).slice(-2) : s.m + ' min' }); }
/* ------------------------------------------------------------------ formes en points */
var NG = 9200, NR = 300, NM = 11200, NF = 5900, g0 = Math.PI * (3 - Math.sqrt(5)), QZ = Array.from({ length:NM }, function(_, i){ var x = Math.sin(i * 127.1) * 43758.5453; return x - Math.floor(x); });
var RZ = QZ.map(function(q, i){ var u = QZ[(i * 7 + 13) % NM] * 2 - 1, a = q * 6.283, s = Math.sqrt(1 - u * u); return [s * Math.cos(a), u, s * Math.sin(a)]; });
// relief : bosses larges, puis crêtes ; les crêtes sont plus claires et plus hautes
var ORD = (function(){ var a = Array.from({ length:NG }, function(_, i){ return i; }); for(var i = NG - 1; i > 0; i--){ var j = Math.floor(QZ[i] * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; })();
// relief : bruit en plusieurs tailles, crêtes et quelques cratères ; les crêtes sont plus claires et plus hautes
function hash(x, y, z, s){ var n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7 + s * 53.3) * 43758.5453; return n - Math.floor(n); }
function vn(x, y, z, s){ var a = Math.floor(x), b = Math.floor(y), c = Math.floor(z), u = x - a, v = y - b, k = z - c; u *= u * (3 - 2 * u); v *= v * (3 - 2 * v); k *= k * (3 - 2 * k); var m = function(p, q, t){ return p + (q - p) * t; }, h = function(i, j, l){ return hash(a + i, b + j, c + l, s); }; return m(m(m(h(0,0,0), h(1,0,0), u), m(h(0,1,0), h(1,1,0), u), v), m(m(h(0,0,1), h(1,0,1), u), m(h(0,1,1), h(1,1,1), u), v), k); }
function ground(o){ if(o.g) return o.g; var s = o.seed, sea = ((s * 13) % 1) * .2 - .1, cr = Array.from({ length:16 }, function(_, i){ var r = RZ[Math.floor(i * 331 + s * 97) % NM]; return [r[0], r[1], r[2], .07 + .15 * Math.pow(QZ[(i * 57 + Math.floor(s * 31)) % NM], 2)]; });
  function f(x, y, z){ var c = vn(x * 1.7 + 9, y * 1.7, z * 1.7, s), r = 1 - Math.abs(2 * vn(x * 3.1, y * 3.1 + 5, z * 3.1, s) - 1), q = 1 - Math.abs(2 * vn(x * 6.7, y * 6.7, z * 6.7 + 3, s) - 1), t = vn(x * 13, y * 13, z * 13, s), h = c * .55 + r * r * .5 + q * q * .22 + t * .14 - .42;
    cr.forEach(function(k){ var e = Math.hypot(x - k[0], y - k[1], z - k[2]) / k[3]; if(e < 1.35) h += e < .82 ? -.34 * (1 - e * e) : .62 * Math.exp(-Math.pow((e - 1) / .11, 2)); }); return h; }
  return o.g = Array.from({ length:NG }, function(_, k){ var i = ORD[k], y = 1 - 2 * (i + .5) / NG, r = Math.sqrt(1 - y * y), t = i * g0, x = Math.cos(t) * r, z = -Math.sin(t) * r, h = Math.max(0, Math.min(1, f(x, y, z) + sea)); return [x, y, z, h, Math.pow(h, 1.5)]; }); }
var GR = 1.0, C = { mas:1, lens:1, pit:0, ry:.3, rx:-.15, ty:null, tx:0, z:1, tz:1, w:G.get('nyxi'), list:[], sel:0, hov:0, neu:null, wave:null, spin:1, hold:false, grow:{} };
function rot(p){ var a = p[0] * C.cy + p[2] * C.sy, z = -p[0] * C.sy + p[2] * C.cy; return [a, p[1] * C.cx - z * C.sx, p[1] * C.sx + z * C.cx]; }
// seul le repère CHOISI se dresse, et en douceur : au survol il change de couleur sans bouger, sinon son étiquette fuit sous la souris
var UP = {}; function lift(id, dt){ var u = UP[id] || 0, a = id === C.sel ? 1 : 0; u += (a - u) * (RM ? 1 : Math.min(1, dt * 7)); return UP[id] = Math.abs(a - u) < .004 ? a : u; }
// les points se partagent entre les repères : 170 pour ceux qu'on regarde, le reste à parts égales. À cent lieux sur un astre, chacun garde un losange.
var MT = NM - NG - NR, IX = new Int16Array(MT), dealt = '';
function deal(){ var on = C.mk.filter(function(m){ return m.on; }).length, off = C.mk.length - on, k = C.mk.length + '|' + C.mk.map(function(m, i){ return m.on ? i : ''; }).join(''), big = Math.min(170, on ? Math.floor(MT / on) : 170), low = off ? Math.min(170, Math.floor((MT - on * big) / off)) : 0, at = 0; C.mk.forEach(function(m){ m.o = at; m.n = m.on ? big : low; at += m.n; }); if(k === dealt) return; dealt = k; IX.fill(-1); C.mk.forEach(function(m, i){ IX.fill(i, m.o, m.o + m.n); }); }
C.tick = function(t, dt, now){
  var k = 1 - Math.exp(-dt * 4.5); if(RM) k = 1;
  if(C.ty != null){ C.ry += (C.ty - C.ry) * k; C.rx += (C.tx - C.rx) * k; C.sv = 0; } else { C.sv = (C.sv || 0) + ((C.hold || C.calm || !C.spin || RM ? 0 : .05) - (C.sv || 0)) * Math.min(1, dt * 5); C.ry += dt * C.sv; } C.z += (C.tz - C.z) * k;
  C.cy = Math.cos(C.ry); C.sy = Math.sin(C.ry); C.cx = Math.cos(C.rx); C.sx = Math.sin(C.rx); C.sun = vec(6, G.noon(C.w, G.now())); C.gd = ground(C.w); C.R = GR * C.z * (C.bord ? .86 : 1);
  C.mk = C.list.map(function(p){ var b = vec(p.la, p.lo), v = rot(b), g = C.grow[p.id]; g = g == null ? 1 : Math.max(0, Math.min(1, (now - g) / 700)); return { p:p, b:b, v:v, on:p.id === C.sel || p.id === C.hov, up:lift(p.id, dt), g:1 - Math.pow(1 - g, 3) }; });
  if(C.neu) C.mk.push({ p:C.neu, b:vec(C.neu.la, C.neu.lo), v:rot(vec(C.neu.la, C.neu.lo)), on:true, up:1, g:1, neu:1 });
  deal();
  if(C.wave){ C.wt = (now - C.wave.t) / 1000; if(C.wt > 3.4) C.wave = null; else C.wv = vec(C.wave.la, C.wave.lo); }
  place();
};
C.dyn = function(i, o, t){
  o[4] = 0; var R = C.R;
  if(i < NG){
    var p = C.gd[i], v = rot(p), h = p[3], hh = p[4], e = R * (1 + h * .045), li = p[0] * C.sun[0] + p[1] * C.sun[1] + p[2] * C.sun[2], k = Math.max(0, Math.min(1, (li + .1) * 5)), a = (.5 + .5 * k) * (.27 + hh * 1.2), b = 0;
    if(C.wave){ var c = p[0] * C.wv[0] + p[1] * C.wv[1] + p[2] * C.wv[2], q = Math.acos(c > 1 ? 1 : c < -1 ? -1 : c), f = q - C.wt * 1.25; b = f > .0 ? 0 : Math.exp(-f * f * 60) * Math.exp(-C.wt * .7); e *= 1 + b * .14; a += b; }
    o[0] = v[0] * e; o[1] = v[1] * e; o[2] = -v[2] * e; o[3] = v[2] > -.04 ? Math.min(1, a) * Math.min(1, (v[2] + .04) * 5) : k * .05; o[4] = b > .3 || (h > .8 && k > .4) ? 1 : 0; o[5] = (.0058 + hh * .0098) + b * .006; return;
  }
  i -= NG;
  if(i < NR){ var u = i / NR * 6.2832; o[0] = Math.cos(u) * R * 1.095; o[1] = Math.sin(u) * R * 1.095; o[2] = 0; o[3] = i % 13 === 0 ? .8 : .22; o[5] = i % 13 === 0 ? .013 : .008; return; }
  i -= NR; var m = C.mk[IX[i]]; if(!m){ o[3] = 0; return; }
  // un repère : sa tige plantée dans le sol, son losange, et l'onde de celui qui est choisi
  var j = i - m.o, H = (.13 + .11 * m.up) * m.g, vv = m.v, S = m.n > 149 ? 26 : Math.max(1, Math.round(m.n * .16)), Q0 = Math.max(1, Math.min(12, Math.floor(Math.sqrt(m.n - S)))), top = R * (1.02 + H), vis = vv[2] > .02 ? Math.min(1, vv[2] * 6) : 0; o[4] = m.on ? 1 : 0;
  if(j < S){ var l = R * (1.01 + H * j / S); o[0] = vv[0] * l; o[1] = vv[1] * l; o[2] = -vv[2] * l; o[3] = vis * (.35 + .65 * j / S); o[5] = .010; return; }
  j -= S; var DN = Q0 * Q0, hq = (Q0 - 1) / 2 || 1;
  if(j < DN){ var s = (m.on ? .054 + .018 * m.up : .044) * m.g, a1 = Q0 > 1 ? (j % Q0) / hq - 1 : 0, a2 = Q0 > 1 ? Math.floor(j / Q0) / hq - 1 : 0, x = (a1 + a2) / 2, y = (a1 - a2) / 2, core = Math.max(Math.abs(a1), Math.abs(a2)); if(m.on && Q0 === 12 && core > .5 && core < .9){ o[3] = 0; return; } o[0] = vv[0] * top + x * s; o[1] = vv[1] * top + y * s * 1.25; o[2] = -vv[2] * top; o[3] = vis; o[5] = m.on ? .0135 : Math.min(.034, .0095 * Math.pow(12 / Q0, .9)); return; }
  j -= DN; if(!m.on || !vis){ o[3] = 0; return; }
  var ph = ((t * .55 + (j % 2) * .5) % 1), an = QZ[j + 40] * 6.2832, rr = .03 + ph * (m.neu ? .26 : .17), b0 = m.b, ax = Math.hypot(b0[0], b0[2]) || 1, e1 = [b0[2] / ax, 0, -b0[0] / ax], e2 = [b0[1] * e1[2], b0[2] * e1[0] - b0[0] * e1[2], -b0[1] * e1[0]], cs = Math.cos(an) * rr, sn = Math.sin(an) * rr, wv = rot([b0[0] + e1[0] * cs + e2[0] * sn, b0[1] + e1[1] * cs + e2[1] * sn, b0[2] + e1[2] * cs + e2[2] * sn]);
  o[0] = wv[0] * R * 1.03; o[1] = wv[1] * R * 1.03; o[2] = -wv[2] * R * 1.03; o[3] = (1 - ph) * vis; o[5] = .011;
};
function aim(p, z){ if(tr()){ TR.aim(p.la, p.lo, 2.6); return; } var b = -p.lo * D2; while(b - C.ry > Math.PI) b -= 2 * Math.PI; while(b - C.ry < -Math.PI) b += 2 * Math.PI; C.ty = b; C.tx = Math.max(-1.1, Math.min(1.1, -p.la * D2 * .86)); C.tz = z || 1; }
function free(){ if(TR){ TR.free(); return; } C.ty = null; C.tz = 1; }

/* un dessin à plat (pictogramme, photo, nom), et autour l'anneau des détails remplis */
function flat(o, z, ring){ return { mas:1, lens:1, flat:1, still:1, pit:0, pal:o && !o.mono && o.pal || [], dyn:function(i, p, t){
  var B = this.bord ? .8 : 1, NL = ring ? 4700 : NF; p[2] = 0; if(i >= NF){ p[0] = RZ[i][0] * .3; p[1] = RZ[i][1] * .3; p[3] = 0; return; }
  if(i < NL){ if(!o){ p[3] = 0; return; } var l = o.L[i % o.L.length]; p[0] = l[0] * z * B; p[1] = l[1] * z * B; p[4] = o.mono ? o.mono - 1 : l[2]; p[3] = o.bg === 'photo' ? l[3] : l[3] === 1 ? 1 : l[3] * .9; p[5] = o.q * z * B * (o.bg === 'photo' ? .95 : .8); return; }
  i -= NL; var n = ring[1], k = i % n, u = Math.floor(i / n) / Math.floor((NF - NL) / n); if(u >= 1){ p[3] = 0; return; }
  var a = (k + .1 + u * .8) / n * 6.2832 - 1.5708, on = k < ring[0], r = (1.36 + (i % 3) * .018) * B; p[0] = Math.cos(a) * r; p[1] = Math.sin(a) * r; p[4] = on ? 1 : 0; p[3] = on ? 1 : .2; p[5] = .013;
} }; }
var seed = { mas:1, lens:1, flat:1, still:1, dyn:function(i, o, t){ var r = RZ[i], k = .05 + .05 * QZ[i]; o[0] = r[0] * k; o[1] = r[1] * k; o[2] = 0; o[3] = .9; o[4] = i & 1; o[5] = .016; } };
function paper(W0, H0, f){ var c = d.createElement('canvas'); c.width = W0; c.height = H0; f(c.getContext('2d')); return c; }
var memo = {};
function glyph(k, mono){ var id = k + (mono || 1); return memo[id] || (memo[id] = Object.assign(w.CUPts.shape.cloud(paper(420, 420, function(g){ g.scale(17.5, 17.5); g.lineWidth = 1.7; g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.stroke(new Path2D(K[k].p)); })), { mono:mono || 1, pal:[] })); }
function lettering(s){ s = String(s || '').trim().toUpperCase(); if(!s) return null; var f = getComputedStyle(el.querySelector('.ds-fn-q') || el).fontFamily, ws = s.split(/\s+/), ls = [''], M = Math.max(9, Math.ceil(s.length / 3) + 1); ws.forEach(function(x){ var a = ls[ls.length - 1]; if(a && (a + ' ' + x).length > M && ls.length < 3) ls.push(x); else ls[ls.length - 1] = a ? a + ' ' + x : x; });
  var o = w.CUPts.shape.cloud(paper(900, 900, function(g){ g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 100px ' + f; var m = Math.max.apply(0, ls.map(function(l){ return g.measureText(l).width; })), z = Math.min(230, 100 * 860 / m, 760 / ls.length); g.font = '800 ' + z + 'px ' + f; ls.forEach(function(l, i){ g.fillText(l, 450, 450 + (i - (ls.length - 1) / 2) * z * 1.02); }); })); return o && Object.assign(o, { mono:2, pal:[] }); }
function loadPic(u){ return new Promise(function(ok, no){ var i = new Image(); if(!/^(blob|data):/.test(u)){ i.crossOrigin = 'anonymous'; u += (u.indexOf('?') === -1 ? '?' : '&') + 'pts=1'; } i.onload = function(){ ok(i); }; i.onerror = no; i.src = u; }); }

/* ------------------------------------------------------------------ écran */
var S = { v:'list', f:'all', q:'', w:'nyxi', all:null, sel:0, my:0, ph:0, D:null, at:null, edit:0 }, el = null, host = null, cv = null, E = null, fn = null, org = null, tags = {}, busy = false;
function vis0(){ return org ? 'org' : 'me'; }
function staff(){ return org && org.role !== 'member'; }
function can(p){ return p.uid === me() || staff(); }
function plain(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
// ce que montrent la recherche et les filtres, tous astres confondus ; on cherche dans le nom, la note, le type, l'auteur, l'astre et ce qu'on y trouve
function found(){ var q = S.f === 'camp' ? [] : plain(S.q).split(/\s+/).filter(Boolean); return P.filter(function(p){ if(S.f !== 'camp' && p.w !== S.w) return false; if(S.b && S.f !== 'camp' && (p.a || {}).biome !== S.b) return false; if(S.f === 'camp') return p.k === 'camp' && p.vis === 'org'; if(!q.length) return true; var o = world(p.w), h = plain([p.n, p.note, K[p.k].fr, K[p.k].en, p.by, o.n, o.s].concat(ALLQ.map(function(x){ return p.a && has(p.a[x.k]) ? word(x, p.a[x.k]) : ''; })).join(' ')); return q.every(function(x){ return h.indexOf(x) !== -1; }); }); }
function here(){ return found().filter(function(p){ return p.w === S.w && !(OU && OU.cache(p.id)); }); }
function get(id){ return P.filter(function(p){ return p.id === id; })[0]; }
function thumb(p){ var u = shots(p)[0]; return u ? '<span class="pm-th"><img src="' + esc(small(u)) + '" data-o="' + esc(u) + '" alt="" loading="lazy" decoding="async"></span>' : '<span class="pm-th">' + svg(K[p.k].p) + '</span>'; }
function pips(n, big){ var h = ''; for(var i = 1; i < 6; i++) h += '<i' + (i <= n ? ' class="f"' : '') + '></i>'; return '<span class="pm-pips' + (big ? ' is-b' : '') + '">' + h + '</span>'; }
function clock(p){ var y = isDay(p); return '<span class="pm-hr mono' + (y ? '' : ' n') + '" title="' + esc(y ? T().day : T().night) + '">' + svg(y ? IC.sun : IC.moon) + hourTxt(p) + '</span>'; }

// le logo de l'organisation à côté de ses lieux ; un lieu perso n'en a pas
function emb(p){ var o = p.vis === 'org' && org; return o ? '<span class="pm-emb" title="' + esc(fill(T().shared, { n:o.name })) + '">' + w.CUOrg.emblem(o, 'is-s') + '</span>' : ''; }
function dit(p, w0){ var a = p.a || {}, l = [has(a.biome) ? word(BIO, a.biome) : ''].concat(a.what || [], has(a.loot) ? word(Q.res[0], a.loot) : '').filter(Boolean).slice(0, 3).join(' · '); return w0 ? world(p.w).n : l || fill(T().by, { n:p.sby || p.by }); }
// une ligne : le lieu, et le crayon qui ouvre sa modification sans quitter la planète
function row(p, i, w0){ return '<div class="pm-li" style="--i:' + Math.min(i, 8) + '"><button type="button" class="pm-row" data-pm="open:' + p.id + '" data-hov="' + p.id + '">' + thumb(p) + '<span class="og-n"><b>' + esc(p.n) + '</b><small>' + esc(dit(p, w0)) + '</small></span>' + (NEUF[p.id] ? '<em class="pm-neuf">' + esc(T().neuf) + '</em>' : '') + emb(p) + '</button>' + crayon(p, 'pm-ed') + '</div>'; }
function crayon(p, c){ if(!can(p)) return ''; var t = fill(T().editN, { n:p.n }); return '<button type="button" class="' + c + '" data-pm="edit:' + p.id + '" title="' + esc(T().edit) + '" aria-label="' + esc(t) + '">' + svg(IC.pen) + '</button>'; }
/* les lieux de la planète affichée, rangés par type. Un type s'ouvre et se referme, et reste comme le joueur l'a laissé ; seul type de la planète, il est ouvert. */
var OP = null; function ouverts(){ if(!OP){ try{ OP = JSON.parse(localStorage.getItem('cu-map-types') || '{}'); }catch(e){} if(!OP || typeof OP !== 'object') OP = {}; } return OP; }
function types(l, all){
  var g = Object.keys(K).map(function(k){ return [k, l.filter(function(p){ return p.k === k; })]; }).filter(function(x){ return x[1].length; });
  return g.map(function(x){ var k = x[0], o = ouverts()[k], on = all || (o == null ? g.length === 1 : o); return '<section class="pm-gr' + (on ? ' on' : '') + '"><button type="button" class="pm-gh" data-pm="t:' + k + '" aria-expanded="' + !!on + '">' + svg(K[k].p) + '<b>' + esc(K[k][L()]) + '</b><em class="mono">' + x[1].length + '</em>' + svg(IC.down, 'pm-ch') + '</button><div class="pm-gb"' + (on ? '' : ' inert') + '><div>' + x[1].map(function(p, i){ return row(p, i); }).join('') + '</div></div></section>'; }).join('');
}
function plie(s, on){ s.classList.toggle('on', on); s.querySelector('.pm-gh').setAttribute('aria-expanded', String(on)); s.querySelector('.pm-gb').inert = !on; }
// les biomes notés, pour filtrer la liste (à partir de deux)
function bioHtml(){ var u = {}; P.forEach(function(p){ if(p.w !== S.w) return; var b = (p.a || {}).biome; if(b) u[b] = 1; }); if(!u[S.b]) S.b = ''; var l = BIO.o.filter(function(o){ return u[o[0]]; }); return l.length < 2 ? '' : '<div class="pm-bio" role="group" aria-label="' + esc(BIO[L()]) + '">' + [['', T().allB, T().allB]].concat(l).map(function(o){ return '<button type="button" class="pm-o" aria-pressed="' + (S.b === o[0]) + '" data-pm="bio:' + o[0] + '">' + esc(o[L() === 'en' ? 2 : 1]) + '</button>'; }).join('') + '</div>'; }
/* « Lieux enregistrés » : notre camp (le plus voté) en tête, puis tous les lieux, du plus récent au plus ancien. La recherche n'apparaît qu'à partir de 7 lieux. */
function camps(){ return P.filter(function(p){ return p.k === 'camp' && p.vis === 'org'; }).sort(function(a, b){ return b.v - a.v || (a.at < b.at ? -1 : 1); }); }
function campHtml(p){ var u = shots(p)[0], t = T(); return '<button type="button" class="pm-top" data-pm="open:' + p.id + '" data-hov="' + p.id + '">' + (u ? '<img src="' + esc(u) + '" alt="" decoding="async">' : svg(K.camp.p, 'pm-big')) + '<span class="pm-topt"><small>' + svg(IC.star) + esc(t.camp + ' · ' + pl(t.votes, p.v)) + '</small><b class="cd">' + esc(p.n) + '</b></span>' + emb(p) + '</button>'; }
function ici0(){ return P.filter(function(p){ return p.w === S.w; }).length; }
function listHtml(){
  var t = T(), many = ici0() > 6, h; if(!many) S.q = '';
  h = S.f === 'camp' ? '<button type="button" class="pm-bk" data-pm="f:all">' + svg(IC.prev) + esc(t.back) + '</button>' : (tr() ? '' : '<h3 class="cd pm-h3">' + esc(t.regs) + '</h3>') + (many ? '<label class="og-fld pm-find">' + svg(IC.find) + '<input type="search" data-pmq autocomplete="off" spellcheck="false" maxlength="40" placeholder="' + esc(t.find) + '" aria-label="' + esc(t.find) + '" value="' + esc(S.q) + '"></label>' : '') + bioHtml();
  return (h ? '<div class="pm-hd">' + h + '</div>' : '') + '<div class="pm-sc">' + rowsHtml() + '</div><div class="pm-ft"><button type="button" class="btn p" data-pm="add">' + svg(IC.plus) + esc(t.add) + '</button></div>';
}
function rowsHtml(){
  var t = T(), l = found(), c = camps(), q = S.q.trim(), top = !q && c[0] && c[0].v && c[0].w === S.w ? c[0] : null, ca = c.some(function(p){ return p.w === S.w; });
  if(S.f === 'camp'){
    var tp = c.slice(0, 3), max = Math.max.apply(0, tp.map(function(p){ return p.v; }).concat(0));
    return (tp.length ? '<div class="pm-cmp" style="--n:' + tp.length + '"><span></span>' + tp.map(function(p){ return '<button type="button" class="pm-cd" data-pm="open:' + p.id + '" data-hov="' + p.id + '">' + thumb(p) + '<b>' + esc(p.n) + '</b><small>' + esc(world(p.w).n) + '</small><span class="cd' + (p.v === max ? ' a' : '') + '">' + p.v + '</span></button>'; }).join('') +
        t.crit.map(function(x, i){ return '<small>' + esc(x) + '</small>' + tp.map(function(p){ return pips(p.c ? p.c[i] : 0); }).join(''); }).join('') +
        '<span></span>' + tp.map(function(p){ return '<button type="button" class="btn ' + (S.my === p.id ? 'p' : 's') + ' sm" data-pm="vote:' + p.id + '">' + esc(S.my === p.id ? t.voted : t.vote) + '</button>'; }).join('') + '</div>' : '<p class="pm-no">' + esc(t.none) + '</p>') + c.slice(3).map(function(p, i){ return row(p, i, true); }).join('');
  }
  if(!P.length) return load.ok ? '<div class="pm-vide"><cu-pt k="plan" live></cu-pt><b class="cd">' + esc(t.em0) + '</b><p>' + esc(t.emS) + '</p></div>' : '<div class="pm-vide"><cu-pt k="scan" class="pt-scan"></cu-pt></div>';
  if(!ici0()) return (OU ? OU.liste() : '') + '<div class="pm-vide"><cu-pt k="astre:' + esc(world(S.w).n) + '"></cu-pt><b class="cd">' + esc(fill(t.em1, { n:world(S.w).n })) + '</b><p>' + esc(t.em1S) + '</p>' + (CI ? '<button type="button" class="btn s sm" data-pm="ciel">' + esc(t.chgW) + '</button>' : '') + '</div>';
  if(!l.length) return '<p class="pm-no">' + esc(t.nofind) + '</p>';
  if(S.b) top = null;
  var nv = l.filter(function(p){ return NEUF[p.id]; }); l = l.filter(function(p){ return !NEUF[p.id]; });
  return nv.map(function(p, i){ return row(p, i); }).join('') + (!q && !S.b && OU ? OU.liste() : '') + (top && !NEUF[top.id] ? campHtml(top) : '') + (!q && !S.b && ca && (c.length > 1 || !top) ? '<button type="button" class="pm-cmpb" data-pm="f:camp">' + esc(c[0] && c[0].v ? fill(t.cmpC, { n:c.length }) : t.pickC) + svg(IC.next) + '</button>' : '') + types(l.filter(function(p){ return p !== top; }), !!q || !!S.b);
}
// la frappe ne redessine que les lignes : le champ garde le curseur
function refind(){ var b = el.querySelector('.pm-sc'); if(!b) return; b.innerHTML = rowsHtml(); b.scrollTop = 0; C.hov = 0; sync(); C.calm = true; }
/* la fiche : le tiroir des annonces et des jobs, sur le côté de l'écran */
function sheet(id, still){
  var p = get(id); if(!p || !w.CUSp || !w.CUSp.sheet) return; var t = T(), ph = shots(p), np = p.zone ? p.zone.plots.length : 0;
  function sec(k, h){ return '<section class="sp-dk-sec"><h4 class="sp-dk-k">' + esc(k) + '</h4>' + h + '</section>'; }
  var facts = ALLQ.filter(function(q){ return p.a && has(p.a[q.k]); }).map(function(q){ return '<li>' + svg(q.p) + '<span><small>' + esc(q.txt ? t.near : q[L()]) + '</small><b>' + esc(word(q, p.a[q.k])) + '</b></span></li>'; }).join('');
  var h = '<div class="sp-dk-vis pm-vis' + (ph.length ? ' has-img' : '') + '">' + (ph.length ? '<div class="pm-car" tabindex="0">' + ph.map(function(x, i){ return '<img src="' + esc(x) + '" alt="' + esc(p.n + ', ' + pl(t.photo, i + 1)) + '" draggable="false">'; }).join('') + '</div>' + (ph.length > 1 ? '<button type="button" class="pm-ar" data-pm="ph:-1" aria-label="' + esc(t.prevP) + '">' + svg(IC.prev) + '</button><button type="button" class="pm-ar is-n" data-pm="ph:1" aria-label="' + esc(t.nextP) + '">' + svg(IC.next) + '</button><span class="pm-dot">' + ph.map(function(x, i){ return '<i' + (i ? '' : ' class="on"') + '></i>'; }).join('') + '</span>' : '') : p.zone ? w.CUZone.fig(p.zone.poly) : svg(K[p.k].p, 'pm-big')) +
      '<button type="button" class="ib sp-drx" aria-label="' + esc(t.close) + '" data-act="drClose">✕</button></div>' +
    '<div class="scroll sp-dk-body"><header class="sp-dk-head"><div class="sp-dk-tags"><span class="sp-dk-tag">' + svg(K[p.k].p) + esc(K[p.k][L()]) + '</span><span class="sp-dk-tag">' + esc(world(p.w).n) + '</span>' + (p.vis === 'me' ? '<span class="sp-dk-tag">' + svg(IC.lock) + esc(t.priv) + '</span>' : '') + (p.sby ? '<span class="sp-dk-tag">' + esc(fill(t.from, { n:p.sby })) + '</span>' : '') + '</div>' +
      '<h2 class="cd">' + esc(p.n) + '</h2><p class="pm-by"><span>' + esc(fill(t.by, { n:p.sby || p.by })) + '</span>' + clock(p) + '<small>' + esc(sunTxt(p)) + '</small></p></header>' +
      (p.note ? '<p class="sp-dk-desc">' + esc(p.note) + '</p>' : '') +
      sec(t.posH, '<button type="button" class="pm-co mono" data-pm="copy" title="' + esc(t.copy) + '"><span>' + esc(G.label(p)) + '</span>' + svg(IC.copy) + '</button>' + (p.a && p.a.approx ? '<p class="pm-ap">' + esc(t.approx) + '</p>' : '')) +
      (OU ? sec(OU.titre(), OU.sheet(p)) : '') + (facts ? sec(t.facts, '<ul class="pm-fa">' + facts + '</ul>') : '') +
      (p.k === 'camp' ? sec(t.critH, (p.c ? '<div class="pm-cr">' + t.crit.map(function(c, i){ return p.c[i] ? '<small>' + esc(c) + '</small>' + pips(p.c[i]) : ''; }).join('') + '</div>' : '') + (p.vis === 'me' ? '' : '<button type="button" class="btn s pm-vo' + (S.my === p.id ? ' is-in' : '') + '" data-pm="vote:' + p.id + '">' + esc(S.my === p.id ? t.votedB : t.voteB) + '<em class="mono">' + (p.v || 0) + '</em></button>')) : '') +
      '<div class="pm-own">' + (OU ? OU.etape(p) : '') + (p.vis === 'me' && org && p.uid === me() ? '<button type="button" class="btn s sm" data-pm="share">' + esc(fill(t.share, { n:org.name })) + '</button>' : '') + (p.uid === me() && !p.src && w.CUPack ? '<button type="button" class="btn s sm" data-pm="sell">' + esc(t.sell) + '</button>' : '') + (p.vis === 'org' ? '<button type="button" class="btn s sm" data-pm="scout">' + svg(IC.flag) + esc(t.scout) + '</button>' : '') + (can(p) ? '<button type="button" class="btn s sm" data-pm="edit">' + esc(t.edit) + '</button><button type="button" class="btn s sm sp-del" data-pm="del">' + esc(t.del) + '</button>' : '') + '</div>' + '</div>' +
    '<div class="sp-drfoot sp-dk-foot pm-foot">' + (gd0() && gd0().on() === p.id ? '<button type="button" class="btn p" data-pm="unguide">' + esc(t.stopG) + '</button>' : '<button type="button" class="btn p" data-pm="guide">' + svg(IC.go) + esc(t.go) + '</button>') + (p.zone && !zon ? '<button type="button" class="btn s" data-pm="plan">' + svg(K.zone.p) + esc(np ? pl(t.planN, np) : t.plan) + '</button>' : '') + '</div>';
  var box = w.CUSp.sheet(h, { cls:'pm pm-dk', label:p.n, still:still, click:click, close:function(){ if(zon) S.sel = 0; if(S.v === 'add' || S.v === 'ile') return; S.sel = C.sel = 0; free(); } });
  var c = box.querySelector('.pm-car'); if(c) c.addEventListener('scroll', function(){ var k = Math.round(c.scrollLeft / c.clientWidth); [].forEach.call(box.querySelectorAll('.pm-dot i'), function(x, i){ x.className = i === k ? 'on' : ''; }); }, { passive:true });
}
function closeSheet(){ if(w.CUSp && w.CUSp.sheet) w.CUSp.sheet(null); }
function mapHtml(){
  var t = T(), o = world(S.w); if(tr()) return trHtml();
  return '<div class="pm-map"><div class="pm-st plate"><div class="pm-cv"></div><div class="pm-tags"></div>' +
    '<div class="pm-w"><div><h2 class="cd">' + esc(o.n) + '</h2><small>' + esc(o.s) + ' · ' + esc(pl(t.n, P.filter(function(p){ return p.w === S.w; }).length)) + '</small></div>' + (worlds().length < 2 ? '' : '<button type="button" class="pm-wb" data-pm="w:-1" aria-label="' + esc(t.prevW) + '">' + svg(IC.prev) + '</button><button type="button" class="pm-wb" data-pm="w:1" aria-label="' + esc(t.nextW) + '">' + svg(IC.next) + '</button>') + '</div></div>' +
    '<aside class="pm-pa plate">' + '</aside></div>';
}
function panel(anim){ var a = el.querySelector('.pm-pa'); if(!a) return; var sc = a.querySelector('.pm-sc'), y = sc ? sc.scrollTop : 0, fo = a.contains(d.activeElement) && d.activeElement.hasAttribute('data-pmq'); a.innerHTML = listHtml(); if(anim === false){ a.querySelector('.pm-sc').scrollTop = y; if(fo){ var qi = a.querySelector('[data-pmq]'); if(qi){ qi.focus(); qi.setSelectionRange(99, 99); } } } a.classList.toggle('is-in', anim !== false); if(anim !== false){ a.style.animation = 'none'; void a.offsetWidth; a.style.animation = ''; }
  mark(); }
function mark(){ [].forEach.call(el.querySelectorAll('.pm-pa [data-pm^="open:"]'), function(b){ var on = !!S.sel && b.getAttribute('data-hov') === String(S.sel); b.classList.toggle('is-sel', on); if(on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); var g = on && b.closest('.pm-gr'); if(g) plie(g, true); }); }
function sync(){ C.w = world(S.w); C.list = S.v === 'add' ? [] : here(); C.sel = S.sel; C.spin = 1; C.neu = null; drawTags(); if(TR && S.v !== 'add'){ TR.globe(C.w, RELIEF[S.w] ? null : ground(C.w)); if(BM) BM.world(S.w); TR.pins(C.list); tete(); } }
/* étiquettes des repères : de vrais boutons, posés sur le globe à chaque image */
function head(){ var h = el && el.querySelector('.pm-w'); if(!h) return; var o = world(S.w); h.querySelector('h2').textContent = o.n; h.querySelector('small').textContent = sous(o); }
function drawTags(){ var b = el && el.querySelector('.pm-tags'); tags = {}; if(!b) return; b.innerHTML = C.list.map(function(p){ return '<span class="pm-tag" data-hov="' + p.id + '"><button type="button" class="pm-tb" data-pm="open:' + p.id + '">' + svg(K[p.k].p) + '<b>' + esc(p.n) + '</b></button>' + crayon(p, 'pm-te') + '</span>'; }).join(''); [].forEach.call(b.children, function(x){ tags[x.getAttribute('data-hov')] = { e:x, w:x.offsetWidth }; }); }
function place(){ if(TR) return;
  if(!E || S.v === 'add') return; var v = E.view, st = cv.offsetWidth, ht = cv.offsetHeight, bx = [], ready = performance.now() > (C.show || 0), MAX = 10;
  // d'abord celui qu'on regarde, puis celles déjà affichées, puis les plus proches de nous : une étiquette ne clignote pas
  C.mk.slice().sort(function(a, b){ var p = tags[a.p.id], q = tags[b.p.id]; return b.on - a.on || !!(q && q.ok) - !!(p && p.ok) || b.v[2] - a.v[2]; }).forEach(function(m){
    var H = (.13 + .11 * m.up) * m.g, r = C.R * (1.02 + H), z = -m.v[2] * r, pp = 3.6 / Math.max(.9, 3.6 + z), x = m.x = v.x + m.v[0] * r * v.s * pp, y = m.y = v.y + m.v[1] * r * v.s * pp, g = tags[m.p.id]; if(!g) return; if(!g.w) g.w = g.e.offsetWidth;
    var gap = 20 + 14 * m.up, L0 = x - gap - g.w > 4, R0 = x + gap + g.w < st - 4; if(g.left == null || (g.left ? !L0 || (m.v[0] > .3 && R0 && !m.on) : !R0 || (m.v[0] < -.45 && L0 && !m.on))) g.left = !R0 || (m.v[0] < -.2 && L0);
    var X = g.left ? x - gap - g.w : x + gap, Y = y - 16, ok = ready && m.v[2] > (g.ok ? .04 : .16) && m.g > .6 && X > 4 && X + g.w < st - 4 && Y > 74 && Y < ht - 20 && bx.length < MAX && (m.on || !bx.some(function(b){ return b[0] < X + g.w + 6 && b[0] + b[2] + 6 > X && Math.abs(b[1] - Y) < 34; }));
    if(ok) bx.push([X, Y, g.w]); g.e.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)'; if(g.ok !== ok){ g.ok = ok; g.e.classList.toggle('on', ok); } if(g.s !== m.on){ g.s = m.on; g.e.classList.toggle('is-sel', m.on); }
  });
}
// le losange sous la souris (ou sous le doigt)
function pickAt(e, R){ if(S.v === 'add' || !C.mk) return null; var b = cv.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top, best = null, k = R; C.mk.forEach(function(m){ if(m.v[2] < .02) return; var q = Math.hypot(m.x - x, m.y - y); if(q < k){ k = q; best = m; } }); return best && best.p.id; }
function scene(){ if(cv) return; cv = d.createElement('canvas'); cv.setAttribute('aria-hidden', 'true'); E = w.CUPts.engine(cv, { n:NM }); E.blank(); w.addEventListener('cu-look', function(){ requestAnimationFrame(function(){ if(cv.isConnected){ E.paint(); measure(); } }); });
  var dr = null, mv = 0;
  cv.addEventListener('pointerdown', function(e){ dr = [e.clientX, e.clientY]; mv = 0; C.hold = true; C.ty = null; try{ cv.setPointerCapture(e.pointerId); }catch(x){} });
  cv.addEventListener('pointermove', function(e){ if(!dr){ if(e.pointerType === 'touch' || S.v === 'add' || S.sel) return; var id = pickAt(e, 22) || 0; if(id !== C.hov) C.hov = id; cv.classList.toggle('is-on', !!id); return; } var a = e.clientX - dr[0], b = e.clientY - dr[1]; mv += Math.abs(a) + Math.abs(b); C.ry += a * .0055 / C.z; C.rx = Math.max(-1.3, Math.min(1.3, C.rx - b * .0055 / C.z)); dr = [e.clientX, e.clientY]; });
  ['pointerup', 'pointercancel'].forEach(function(n){ cv.addEventListener(n, function(e){ var tap = dr && mv < 6 && n === 'pointerup' && pickAt(e, e.pointerType === 'touch' ? 30 : 22); dr = null; C.hold = false; if(tap) open(tap); }); });
}
function measure(){ Object.keys(tags).forEach(function(k){ tags[k].w = tags[k].e.offsetWidth; }); }
function showMap(dur){ S.v = S.v === 'add' ? 'list' : S.v; el.classList.remove('is-fun'); host.closest('.og-scr').classList.remove('is-fun'); fn = null; el.innerHTML = mapHtml(); if(tr()){ trShow(); return; } el.querySelector('.pm-cv').appendChild(cv); cv.setAttribute('role', 'img'); cv.setAttribute('aria-label', fill(T().globe, { n:world(S.w).n })); cv.classList.add('is-grab'); sync(); panel(); C.show = performance.now() + (dur || 900); if(w.CUSp && w.CUSp.pills) w.CUSp.pills(el); }
/* zones et parcelles (cu-zone.js) : la même scène, un autre plan */
var ZN = null, zon = false;
function zone(){ return ZN || (ZN = w.CUZone({ esc:esc, svg:svg, IC:IC, L:L, G:G, toast:toast, ask:ask, copy:copy, rpc:rpc, errMsg:errMsg, cv:cv, me:me, staff:staff, name:name0, take:take, send:send, wipe:wipe, catcher:catcher, unlisten:unlisten, unguide:function(){ gd0().stop(); },
  E:function(){ return E; }, el:function(){ return el; }, world:function(){ return S.w; }, guide:function(p, b){ guide(p || zon, b); }, guiding:function(){ return gd0() && gd0().on(); }, say:function(m, bad){ var g = catcher(); if(g) g.say(m, bad); else toast(m, bad); },
  world:function(){ return S.w; }, places:function(){ return P.filter(function(p){ return p.w === S.w && !(p.a && p.a.approx); }).slice(0, 12); }, pasted:function(){ return G.now() - 1000 * Math.min(90, pasteLag()); }, quit:quit, drawn:drawn, editing:function(){ return !!S.edit; }, info:function(id){ S.sel = id; sheet(id); }, reload:function(){ load(org); },
  back:function(){ zon = false; S.v = 'list'; showMap(); E.go(C, { dur:1200 }); if(TR && S.back){ var b = get(S.back); S.back = 0; if(b) open(b.id); } }, contour:contour,
  saved:function(z){ var q = get(z.pid); if(q) q.zone = z; load.sig = ''; } })); }
// le plan d'un lieu : zon = ce lieu tant que le plan est ouvert
function enter(p){ closeSheet(); if(S.v === 'ile' && TR && p.zone){ p.zone._rel = TR.photo(p.zone.la, p.zone.lo); S.back = p.id; } if(p.w !== S.w) S.w = p.w; zon = p; S.v = 'add'; S.sel = 0; tags = {}; zone().open(JSON.parse(JSON.stringify(p.zone))); }
function out(){ if(!zon) return; zone().leave(); zon = false; S.v = 'list'; }
function open(id){ delete NEUF[id]; var p = get(id); if(!p || S.v === 'add') return; if(tr() && RELIEF[p.w]){ closeSheet(); if(p.w !== S.w){ if(!large()){ S.all = false; tete(); } autre(p.w, function(){ open(id); }); return; } plonge(p.la, p.lo, { p:p }); return; } if(p.w !== S.w || S.v === 'ile'){ if(tr()){ closeSheet(); if(!large()){ S.all = false; tete(); } autre(p.w, function(){ open(id); }); return; } goWorld(p.w); } S.sel = C.sel = id; C.hov = 0; aim(p, 1.07); sheet(id); mark(); }
// les flèches font le tour des astres où il y a un lieu (Nyx I toujours)
function worlds(){ var u = {}; u.nyxi = 1; u[S.w] = 1; P.forEach(function(p){ u[p.w] = 1; }); return W.filter(function(o){ return u[o.id]; }).map(function(o){ return o.id; }); }
function goWorld(id){ if(OU && id !== S.w) OU.quitte(); var mb = el.querySelector('.is-born'); if(mb) mb.classList.remove('is-born'); S.w = id; free(); sync(); C.show = performance.now() + 650; if(TR){ head(); panel(); return; } if(!E.view.s) return; E.redo(760); head(); panel(); }

/* ------------------------------------------------------------------ funnel « Noter un lieu » */
// un point quantum est dans le vide : ni météo, ni accès, ni ressources à raconter
function steps(){ var ks = ['plan', 'kind'].concat(S.D.k === 'qt' ? [] : ['out', 'land', 'res'], S.D.k === 'camp' ? ['camp'] : [], 'pics', 'name'); return ks.map(function(k){ return { key:k, label:{ fr:TX.fr.s[k], en:TX.en.s[k] } }; }); }
function idx(k){ return steps().map(function(s){ return s.key; }).indexOf(k) + 1; }
function done(){ return ALLQ.filter(function(q){ return has(S.D.a[q.k]); }).length; }
function add(p, pre){
  if(!p) S.du = false; if(!p && !pre && tr()){ if(S.v === 'ile'){ garder(); return; } capter(true); return; }
  if(p && p.zone && TR && TR.zone && S.v === 'ile') p.zone._rel = TR.photo(p.zone.la, p.zone.lo); S.cap = false;
  out(); S.edit = p ? p.id : 0; S.D = pre ? pre : p ? { w:p.w, la:p.la, lo:p.lo, al:p.al, k:p.k, a:JSON.parse(JSON.stringify(p.a || {})), c:(p.c || [0,0,0,0,0]).slice(), ph:p.ph.map(function(x){ return { url:x, a:0, b:0 }; }), n:p.n, note:p.note, vis:p.vis, z:zone().draft(p.zone && JSON.parse(JSON.stringify(p.zone)), p.zone && p.zone._rel) } : { z:zone().draft(), a:{}, c:[0,0,0,0,0], ph:[], n:'', note:'', vis:vis0() };
  if(OU) OU.quitte(); closeSheet(); S.v = 'add'; S.sel = 0; C.list = []; C.sel = C.hov = 0; C.neu = null; free(); tags = {};
  host.closest('.og-scr').classList.add('is-fun'); el.classList.add('is-fun'); el.innerHTML = '<div class="pm-fn"></div>'; cv.classList.remove('is-grab'); cv.removeAttribute('role');
  var box = el.firstChild, side = d.createElement('div'); side.className = 'pm-side'; bare(side);
  fn = null; fn = w.CUFunnel.create(box, { lang:L, cls:'og-fn', steps:steps(), render:function(k, body, f){ fn = f; if(side.parentNode !== box) box.appendChild(side); step(k, body); } }); E.paint();
  if(p){ ['plan', 'kind', 'out', 'land', 'res', 'camp', 'pics'].forEach(sum); fn.go('name'); }
  if(pre && pre.go){ var pg = pre.go; delete pre.go; if(pg !== 'plan'){ sum('plan'); fn.go(pg); } }
  try{ w.scrollTo({ top:0 }); }catch(e){}
}
// la scène du parcours (type, photo, nom), à la place du plan quand on quitte la première étape
function bare(side){ side.innerHTML = '<div class="pm-cv"></div><div class="pm-real" aria-hidden="true"></div><p class="pm-cap"></p>'; side.firstChild.appendChild(cv); }
// le plan est fini : on retient où est le lieu, et on passe aux caractéristiques
function drawn(now){ var D = S.D, a = zone().where(D.z); if(a){ D.w = a.w; D.la = a.la; D.lo = a.lo; D.al = a.al; if(a.approx) D.a.approx = 1; else delete D.a.approx; } sum('plan'); if(!now){ fn.next(); return; } fn.go('name'); save(el.querySelector('[data-pm=save]')); }
function cap(h){ var c = el.querySelector('.pm-cap'); if(c) c.innerHTML = h || ''; }
function real(url){ var r = el.querySelector('.pm-real'); if(!r) return; clearTimeout(real.t); r.classList.remove('on'); cv.classList.remove('is-off'); if(url) real.t = setTimeout(function(){ r.style.backgroundImage = 'url("' + url + '")'; r.classList.add('on'); cv.classList.add('is-off'); }, RM ? 0 : 1500); }
// ce que la scène montre à chaque étape
function show(k, o){
  var D = S.D; real(null); o = o || {};
  if(k === 'kind') E.go(flat(glyph(o.k || D.k || 'camp'), 1.55), { dur:o.dur || 850 });
  else if(k === 'out' || k === 'land' || k === 'res' || k === 'camp'){ E.go(flat(glyph(D.k), 1.35, [done(), ALLQ.length]), { dur:o.dur || 850 }); cap('<b class="mono">' + fill(T().det, { n:'<i>' + done() + '</i>', m:ALLQ.length }) + '</b>'); }
  else if(k === 'pics'){ cap(''); var x = D.ph[o.i || 0]; if(!x) E.go(flat(glyph(D.k), 1.35, D.k === 'qt' ? 0 : [done(), ALLQ.length]), { dur:700 }); else photo(x); }
  else if(k === 'name'){ cap(''); var z = lettering(D.n); if(z) E.go(flat(z, 2.75), { dur:o.dur || 900, from:o.from }); else E.go(flat(glyph(D.k), 1.55), { dur:800 }); }
}
function photo(x){ loadPic(x.url).then(function(im){ if(S.v !== 'add' || fn.at() !== 'pics') return; var c = w.CUPts.shape.cloud(paper(640, 360, function(g){ var k = Math.max(640 / im.naturalWidth, 360 / im.naturalHeight), a = im.naturalWidth * k, b = im.naturalHeight * k; g.drawImage(im, (640 - a) / 2, (360 - b) / 2, a, b); })); if(c){ E.go(flat(c, 2.9), { dur:1000 }); real(x.url); } }, function(){}); }
function acts(first, lab){ var t = T(); return '<div class="og-acts og-go"><button type="button" class="btn p" data-pm="next"' + (first ? ' disabled' : '') + '>' + esc(lab || t.next) + '</button>' + (S.edit && lab !== t.saveE ? '<button type="button" class="btn s" data-pm="save">' + esc(t.saveE) + '</button>' : '') + '<button type="button" class="btn s pm-q" data-pm="quit">' + esc(t.quit) + '</button></div>'; }
function sum(k){ var D = S.D, t = T(), v = ''; if(k === 'plan') v = D.z.ok ? T().planS : ''; if(k === 'kind') v = D.k ? K[D.k][L()] : ''; if(Q[k]) v = Q[k].filter(function(q){ return has(D.a[q.k]); }).map(function(q){ return word(q, D.a[q.k]); })[0] || ''; if(k === 'camp') v = D.c.some(Boolean) ? num(D.c.reduce(function(a, b){ return a + b; }, 0) / D.c.filter(Boolean).length, 1) + ' / 5' : ''; if(k === 'pics') v = D.ph.length ? D.ph.length + ' / 5' : ''; if(k === 'name') v = D.n; fn.set(k, v); }
// dans l'overlay (0.5.11+), l'appli attrape la position au moment où le jeu la copie, avec l'heure exacte
function catcher(){ try{ var g = OV && w.parent !== w && w.parent.CUGuide; return g && g.can() ? g : null; }catch(e){ return null; } }
function unlisten(){ var g = catcher(); if(g) g.listen(null); }
// sur le site, on ne connaît que l'heure du collage : le joueur a tapé la commande juste avant de revenir sur la page
var back0 = 0; w.addEventListener('focus', function(){ back0 = Date.now(); });
function pasteLag(){ var s = (Date.now() - back0) / 1000; return back0 && s < 90 ? s + 2 : 3; }
function step(k, body){
  var t = T(), D = S.D, H = w.CUFunnel.head, side = el.querySelector('.pm-side');
  if(k !== 'plan' && !side.querySelector('.pm-real')){ zone().hide(); bare(side); E.paint(); }
  if(k === 'plan'){ G.sync(function(){ return rpc('cu_now').then(function(r){ return +r.data; }); }); real(null); clearTimeout(real.t); zone().draw(D.z, side, body);
  } else if(k === 'kind'){
    body.innerHTML = H(2, t.q.kind) + '<div class="pm-ks">' + Object.keys(K).filter(function(x){ return x !== 'zone'; }).map(function(x, i){ return '<button type="button" class="og-cho pm-k' + (D.k === x ? ' on' : '') + '" style="--i:' + i + '" data-pm="kind:' + x + '" data-k="' + x + '">' + svg(K[x].p) + '<b class="cd">' + esc(K[x][L()]) + '</b></button>'; }).join('') + '</div>' + (D.k ? acts() : '<div class="og-acts"><button type="button" class="btn s pm-q" data-pm="quit">' + esc(t.quit) + '</button></div>');
    var last = D.k || 'camp', tm; [].forEach.call(body.querySelectorAll('[data-k]'), function(b){ ['pointerenter', 'focus'].forEach(function(n){ b.addEventListener(n, function(){ clearTimeout(tm); var x = b.getAttribute('data-k'); tm = setTimeout(function(){ if(x !== last && fn.at() === 'kind'){ last = x; show('kind', { k:x, dur:620 }); } }, 90); }); }); });
    show('kind');
  } else if(Q[k]){
    body.innerHTML = H(idx(k), t.q[k]) + '<div class="pm-qs">' + Q[k].map(function(q, i){ return q.tags ? '<div class="pm-qr" style="--i:' + i + '"><span class="pm-ql">' + svg(q.p) + esc(q[L()]) + '</span><div class="pm-tg"></div></div>' : q.txt ? '<div class="pm-qr" style="--i:' + i + '"><span class="pm-ql">' + svg(q.p) + esc(t.near) + '</span><label class="og-fld"><input name="near" maxlength="40" autocomplete="off" aria-label="' + esc(t.near) + '" placeholder="' + esc(t.nearPh) + '" value="' + esc(D.a.near || '') + '"></label></div>'
      : '<div class="pm-qr" style="--i:' + i + '" role="group" aria-label="' + esc(q[L()]) + '"><span class="pm-ql">' + svg(q.p) + esc(q[L()]) + '</span><div class="pm-os">' + q.o.map(function(o){ var on = q.m ? (D.a[q.k] || []).indexOf(o[0]) !== -1 : D.a[q.k] === o[0]; return '<button type="button" class="pm-o" aria-pressed="' + on + '" data-pm="a:' + q.k + ':' + o[0] + '">' + esc(o[L() === 'en' ? 2 : 1]) + '</button>'; }).join('') + '</div></div>'; }).join('') + '</div>' + acts(false, any(k) ? t.next : t.skip);
    // le biome, lu sur la carte des biomes : déjà coché, une seule fois, et le joueur le corrige
    if(k === 'out' && w.CUBiomes && !S.edit && !D.bv && !D.a.biome && D.w){ D.bv = 1; w.CUBiomes.at(D.w, D.la, D.lo).then(function(z){ if(!z || S.D !== D || D.a.biome || !body.isConnected) return; var b = body.querySelector('[data-pm="a:biome:' + z + '"]'); if(b) b.click(); }); }
    var tg = body.querySelector('.pm-tg'); if(tg) tagIn(tg, D.a);
    var ne = body.querySelector('[name=near]'); if(ne) ne.addEventListener('input', function(){ D.a.near = ne.value.trim(); ring(); });
    show(k);
  } else if(k === 'camp'){
    body.innerHTML = H(idx(k), t.q.camp) + '<div class="pm-qs">' + t.crit.map(function(c, i){ return '<div class="pm-qr" style="--i:' + i + '" role="group" aria-label="' + esc(c) + '"><span class="pm-ql">' + esc(c) + '</span><div class="pm-rate">' + [1,2,3,4,5].map(function(n){ return '<button type="button" aria-label="' + esc(c) + ' ' + n + ' / 5" class="' + (n <= D.c[i] ? 'f' : '') + '" data-pm="c:' + i + ':' + n + '"><i></i></button>'; }).join('') + '</div></div>'; }).join('') + '</div>' + acts(false, D.c.some(Boolean) ? t.next : t.skip);
    show(k);
  } else if(k === 'pics'){ body.innerHTML = H(idx(k), t.q.pics) + '<div class="pm-pics"></div>' + acts(false, D.ph.length ? t.next : t.skip); pics(); show(k);
    body.addEventListener('dragover', function(e){ e.preventDefault(); body.classList.add('is-over'); }); body.addEventListener('dragleave', function(){ body.classList.remove('is-over'); }); body.addEventListener('drop', function(e){ e.preventDefault(); body.classList.remove('is-over'); take(e.dataTransfer.files); });
  } else if(k === 'name'){
    body.innerHTML = H(idx(k), t.q.name) + '<label class="og-fld is-big"><input name="n" maxlength="28" autocomplete="off" aria-label="' + esc(t.nameL) + '" placeholder="' + esc(t.namePh) + '" value="' + esc(D.n) + '"></label><p class="og-err" role="alert" hidden></p>' +
      '<label class="og-fld is-area"><textarea name="a" rows="3" maxlength="300" aria-label="' + esc(t.noteL) + '" placeholder="' + esc(t.notePh) + '">' + esc(D.note) + '</textarea><span class="mono"></span></label>' +
      (org && (!S.edit || (get(S.edit) || {}).uid === me()) ? '<div class="pm-wh" role="group" aria-label="' + esc(t.who) + '"><span class="pm-ql">' + esc(t.who) + '</span><div>' + [['org', w.CUOrg.emblem(org, 'is-s'), org.name, t.vO], ['me', '<span class="pm-lk">' + svg(IC.lock) + '</span>', t.wMe, t.vM]].map(function(x){ return '<button type="button" class="og-cho" aria-pressed="' + (D.vis === x[0]) + '" data-pm="vis:' + x[0] + '">' + x[1] + '<span><b>' + esc(x[2]) + '</b><small>' + esc(x[3]) + '</small></span></button>'; }).join('') + '</div></div>' : '') +
      '<div class="pm-who" role="group" aria-label="' + esc(t.psz) + '"><span class="pm-ql">' + esc(t.psz) + '</span><div class="pm-os">' + [100, 200, 300].map(function(n){ return '<button type="button" class="pm-o" aria-pressed="' + (D.z.size === n) + '" data-pm="psz:' + n + '">' + n + ' × ' + n + ' m</button>'; }).join('') + '</div></div>' +
      '<div class="og-acts og-go"><button type="button" class="btn p" data-pm="save">' + esc(S.edit ? t.saveE : t.save) + '</button><button type="button" class="btn s pm-q" data-pm="quit">' + esc(t.quit) + '</button></div>';
    var ni = body.querySelector('input'), ta = body.querySelector('textarea'), ct = body.querySelector('.is-area .mono'), tn; (ta.oninput = function(){ D.note = ta.value; ct.textContent = 300 - ta.value.length; })();
    ni.addEventListener('input', function(){ D.n = ni.value; body.querySelector('.og-err').hidden = true; clearTimeout(tn); tn = setTimeout(function(){ if(S.v === 'add' && fn.at() === 'name') show('name', { dur:620 }); }, 260); });
    ni.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); ta.focus(); } }); setTimeout(function(){ try{ ni.focus({ preventScroll:true }); }catch(e){} }, 80); show('name');
  }
}
// des noms libres, un par un : Entrée, virgule ou un choix de la liste. 8 au plus.
function tagIn(b, A){
  var t = T();
  function put(s, back){ s = String(s || '').replace(/[,;]/g, ' ').trim().replace(/\s+/g, ' ').slice(0, 24); var l = A.what || []; if(s.length > 1 && l.length < 8 && !l.some(function(x){ return plain(x) === plain(s); })){ s = RES.filter(function(r){ return plain(r) === plain(s); })[0] || s; A.what = l.concat(s); } paint(back); if(fn) ring(); }
  function paint(foc){
    var l = A.what || []; b.innerHTML = l.map(function(x, i){ return '<button type="button" class="pm-o" aria-pressed="true" data-tg="' + i + '" aria-label="' + esc(fill(t.rmT, { n:x })) + '">' + esc(x) + svg(IC.x) + '</button>'; }).join('') + (l.length < 8 ? '<label class="og-fld"><input name="what" list="pmRes" maxlength="24" autocomplete="off" aria-label="' + esc(t.whatA) + '" placeholder="' + esc(l.length ? t.whatA : t.whatPh) + '"></label><datalist id="pmRes">' + RES.filter(function(r){ return l.indexOf(r) === -1; }).map(function(r){ return '<option value="' + r + '">'; }).join('') + '</datalist>' : '');
    var i = b.querySelector('input'); if(!i) return; if(foc) i.focus({ preventScroll:true });
    i.addEventListener('input', function(){ if(/[,;]$/.test(i.value) || RES.indexOf(i.value) !== -1) put(i.value, true); }); i.addEventListener('keydown', function(e){ if(e.key === 'Enter' && i.value.trim()){ e.preventDefault(); put(i.value, true); } }); i.addEventListener('blur', function(){ if(i.value.trim() && i.isConnected) setTimeout(function(){ if(i.isConnected && i.value.trim()) put(i.value); }, 120); });
  }
  b.onclick = function(e){ var x = e.target.closest('[data-tg]'); if(!x) return; A.what.splice(+x.getAttribute('data-tg'), 1); if(!A.what.length) delete A.what; paint(true); if(fn) ring(); }; paint();
}
function any(k){ return Q[k].some(function(q){ return has(S.D.a[q.k]); }); }
function ring(){ var k = fn.at(); show(k, { dur:520 }); var b = el.querySelector('.og-go [data-pm=next]'); if(b) b.textContent = (k === 'camp' ? S.D.c.some(Boolean) : any(k)) ? T().next : T().skip; }
/* photos : réduites et passées en WebP avant l'envoi (cu-img.js), le poids affiché est le vrai */
function pics(){
  var t = T(), D = S.D, b = el.querySelector('.pm-pics'); if(!b) return; var n = D.ph.length, A = 0, B = 0; D.ph.forEach(function(x){ A += x.a; B += x.b; });
  b.innerHTML = (n < 5 ? '<label class="og-drop pm-drop' + (n ? ' is-s' : '') + '">' + svg(IC.pic) + '<b class="cd">' + esc(n ? pl(t.left, 5 - n) : t.drop) + '</b>' + (n ? '' : '<small>' + esc(t.dropS) + '</small>') + '<input type="file" accept="image/*" multiple></label>' : '') +
    D.ph.map(function(x, i){ var nw = !x.seen; x.seen = 1; return '<figure class="pm-f' + (nw ? ' is-new' : '') + (x.busy ? ' is-busy' : '') + (i ? '' : ' is-cv') + '" style="--i:' + i + '"><button type="button" class="pm-fi" data-pm="look:' + i + '" aria-label="' + esc(pl(t.photo, i + 1)) + '"><img src="' + esc(x.url) + '" alt=""></button>' + (i ? '<button type="button" class="pm-fb" data-pm="cover:' + i + '" title="' + esc(t.mkCover) + '" aria-label="' + esc(t.mkCover) + '">' + svg(IC.star) + '</button>' : '<span class="pm-fc">' + esc(t.cover) + '</span>') + '<button type="button" class="pm-fb is-x" data-pm="rm:' + i + '" title="' + esc(t.rm) + '" aria-label="' + esc(t.rm) + '">' + svg(IC.x) + '</button><figcaption class="mono">' + (x.busy ? esc(t.zip) : x.b ? '<s>' + kb(x.a) + '</s> ' + kb(x.b) : '') + '</figcaption></figure>'; }).join('') +
    (B && !D.ph.some(function(x){ return x.busy; }) ? '<p class="pm-wt">' + fill(esc(t.wt), { a:'<b>' + kb(B) + '</b>', b:kb(A) }) + '</p>' : '');
  var f = b.querySelector('input'); if(f) f.addEventListener('change', function(){ take(f.files); }); var nx = el.querySelector('.og-go [data-pm=next]'); if(nx) nx.textContent = n ? t.next : t.skip; sum('pics');
}
async function take(files, list, max, done){
  var D = list ? { ph:list } : S.D, l = [].filter.call(files || [], function(f){ return /^image\//.test(f.type || ''); }), r = (max || 5) - D.ph.length; if(l.length > r) toast(max ? T().full3 : T().full, true); l = l.slice(0, r); if(!l.length) return;
  var x = l.map(function(f){ return { url:URL.createObjectURL(f), a:f.size, b:0, busy:true, f:f }; }), i0 = D.ph.length; [].push.apply(D.ph, x); if(done) done(); else { pics(); show('pics', { i:i0 }); }
  for(var i = 0; i < x.length; i++){
    try{
      var im = await loadPic(x[i].url), full = await fit(im, 1600, .8), th = await fit(im, 240, .7); if(!full || !th) throw 0;
      x[i].file = full; x[i].th = th; x[i].b = full.size + th.size; (function(u){ setTimeout(function(){ URL.revokeObjectURL(u); }, 8000); })(x[i].url); x[i].url = URL.createObjectURL(full);
    }catch(e){ var k = D.ph.indexOf(x[i]); if(k !== -1) D.ph.splice(k, 1); toast(T().err.map_photo, true); }
    x[i].busy = false; x[i].f = null; if(done) done(); else if(S.v === 'add' && fn.at() === 'pics') pics();
  }
}
// toujours ré-encodée (WebP), même un petit fichier : les données cachées d'une photo (lieu, appareil) ne partent pas
function fit(im, max, q){ var a = im.naturalWidth, b = im.naturalHeight, k = Math.min(1, max / Math.max(a, b)), W1 = Math.max(1, Math.round(a * k)), H1 = Math.max(1, Math.round(b * k)); return w.CUImg.fromCanvas(paper(W1, H1, function(g){ g.fillStyle = '#0d1210'; g.fillRect(0, 0, W1, H1); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W1, H1); }), 'lieu', { q:q }); }
async function send(x){
  if(!x.file) return x.url; var ext = x.file.name.split('.').pop(), base = me() + '/places/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8), B = sb.storage.from('marketplace-photos'), o = { cacheControl:'31536000' };
  var r = await Promise.all([B.upload(base + '.' + ext, x.file, o), B.upload(base + '-s.' + ext, x.th, o)]), e = r[0].error || r[1].error; if(e) throw e;
  x.sent = B.getPublicUrl(base + '.' + ext).data.publicUrl; x.file = x.th = null; return x.url = x.sent;
}
function wipe(urls){ var l = []; urls.forEach(function(u){ var m = String(u).match(/\/marketplace-photos\/([^?]+)$/); if(m && m[1].indexOf(me() + '/places/') === 0) l.push(m[1], small(m[1])); }); if(l.length) try{ sb.storage.from('marketplace-photos').remove(l).then(function(){}, function(){}); }catch(e){} }
/* enregistrement : le nom se ramasse en un grain, le grain devient le globe, et le repère sort du sol */
async function save(btn){
  var D = S.D, t = T(), n = String(D.n || '').trim().replace(/\s+/g, ' ');
  if(busy) return; if(!D.w || !D.z.ok || !D.k){ fn.go(!D.w || !D.z.ok ? 'plan' : 'kind'); return; }
  if(n.length < 3){ if(fn.at() !== 'name') fn.go('name'); var er = el.querySelector('.og-err'); er.textContent = t.need; er.hidden = false; el.querySelector('[name=n]').focus(); return; }
  if(D.ph.some(function(x){ return x.busy; })){ toast(t.zip); return; }
  // les points se ramassent pendant l'envoi ; ils n'éclatent en globe que si c'est vraiment enregistré
  var ed = S.edit, was = ed && get(ed), t0 = performance.now(), lab = btn ? btn.textContent : ''; busy = true; if(btn){ btn.disabled = true; btn.textContent = t.sending; } real(null); cap(''); E.go(seed, { dur:900 });
  var o = { w:D.w, k:D.k, n:n, la:D.la, lo:D.lo, al:D.al, note:D.note.trim(), a:D.k === 'qt' ? {} : D.a, c:D.k === 'camp' && D.c.some(Boolean) ? D.c.slice() : null, vis:D.vis }, r, oz = was && was.zone && was.zone.img, z;
  try{ o.ph = []; for(var i = 0; i < D.ph.length; i++) o.ph.push(await send(D.ph[i])); z = await zone().data(D.z); r = await rpc('org_spot_save', { p_place:o, p_zone:z, p_id:ed || null }); if(r.error) throw r.error; }
  catch(x){ busy = false; console.warn('org place', x); toast(errMsg(x), true); if(btn && btn.isConnected){ btn.disabled = false; btn.textContent = lab; } if(S.v === 'add') show(fn.at()); return; }
  var id = r.data; if(was && !was.pk) wipe((was.ph || []).filter(function(u){ return o.ph.indexOf(u) === -1; })); if(oz && !was.pk && 'img' in z && z.img !== oz) wipe([oz]); load.sig = ''; await load(org);
  if(!get(id)) P.unshift(Object.assign(o, { id:id, uid:me(), by:name0(), at:new Date().toISOString(), v:0, zone:null })); load.sig = '';   // relu en base ; à défaut, ce qu'on vient d'envoyer
  await new Promise(function(q){ setTimeout(q, Math.max(0, 900 - (performance.now() - t0))); }); busy = false; o = get(id);
  if(S.v !== 'add' || !el.isConnected){ S.v = 'list'; S.D = null; S.edit = 0; toast(fill(t.saved, { n:n })); return; }
  el.querySelector('.pm-fn').classList.add('is-out');
  if(tr()){ setTimeout(function(){ S.D = null; S.edit = 0; S.v = 'list'; S.sel = 0; S.f = 'all'; S.w = o.w; showMap(); try{ w.scrollTo({ top:0 }); d.dispatchEvent(new Event('cu:places')); }catch(e){} toast(fill(ed ? t.savedE : t.saved, { n:n })); if(S.du){ S.du = false; TR.aim(o.la, o.lo, 2.9); setTimeout(function(){ if(TR && S.v === 'list') TR.free(); }, 6000); } else setTimeout(function(){ if(S.v === 'list') open(id); }, RM ? 0 : 500); }, RM ? 0 : 300); return; }
  setTimeout(function(){
    S.D = null; S.edit = 0; S.v = 'list'; S.sel = 0; S.f = 'all'; S.w = o.w; showMap(1900); el.querySelector('.pm-map').classList.add('is-born'); C.sel = id; C.ry = -o.lo * D2 - 1.1; C.rx = -.1; C.z = .9; aim(o, 1.07); C.grow[id] = performance.now() + 1250;
    try{ w.scrollTo({ top:0 }); }catch(e){}
    setTimeout(function(){ if(S.v !== 'add') E.go(C, { dur:1250 }); }, RM ? 0 : 120); setTimeout(function(){ C.wave = { la:o.la, lo:o.lo, t:performance.now() }; toast(fill(ed ? t.savedE : t.saved, { n:n })); try{ d.dispatchEvent(new Event('cu:places')); }catch(e){} }, RM ? 0 : 1350);
    setTimeout(function(){ var mb = el.querySelector('.is-born'); if(mb) mb.classList.remove('is-born'); }, 3200); setTimeout(function(){ if(C.sel === id && !S.sel){ C.sel = 0; } }, 9000);
  }, RM ? 0 : 300);
}
function name0(){ try{ return profile.rsi_handle || profile.discord_username || ''; }catch(e){ return ''; } }
async function quit(){ var D = S.D, tk = S.D && S.D.w; if(busy || (D.w || D.k || D.z.im) && !await ask(T().quitQ, { danger:true })) return; var id = S.edit; zone().hide(); unlisten(); zone().drop(D.z); wipe(D.ph.filter(function(x){ return x.sent; }).map(function(x){ return x.sent; })); S.D = null; S.edit = 0; S.v = 'list'; showMap(); real.t && clearTimeout(real.t); cv.classList.remove('is-off'); E.go(C, { dur:1000 }); var du = S.du; S.du = false; if(id && !du) open(id); }

/* ------------------------------------------------------------------ gestes */
function vote(id){
  var a = get(S.my), p = get(id), was = S.my, on = was !== id; if(!p) return; if(a) a.v--; S.my = on ? id : 0; if(on){ p.v++; C.wave = { la:p.la, lo:p.lo, t:performance.now() }; } panel(false); if(S.sel) sheet(S.sel, true); load.sig = '';
  rpc('org_place_vote', { p_id:on ? id : null }).then(function(r){ if(!r.error) return; toast(errMsg(r.error), true); load(org); });
}
async function remove(p){
  var np = p.zone ? p.zone.plots.length : 0; if(!await ask(np ? fill(pl(T().delK.replace('{n}', '{m}').replace('{k}', '{n}'), np), { m:p.n }) : fill(T().delQ, { n:p.n }), { danger:true })) return; var r = await rpc('org_place_del', { p_id:p.id }); if(r.error){ toast(errMsg(r.error), true); return; }
  if(!p.pk) wipe(shots(p)); P = P.filter(function(x){ return x.id !== p.id; }); if(S.v === 'ile'){ S.sel = 0; closeSheet(); sortir(); } if(zon){ closeSheet(); out(); showMap(); E.go(C, { dur:1000 }); } if(S.my === p.id) S.my = 0; load.sig = ''; toast(fill(T().deleted, { n:p.n })); closeSheet(); sync(); head(); panel(false); if(E && !TR) E.redo(500); try{ d.dispatchEvent(new Event('cu:places')); }catch(e){}
}
function click(e){
  var b = e.target.closest('[data-pm]'); if(!b){ if(ZN) zone().click(e); return; } var q = b.getAttribute('data-pm').split(':'), a = q[0], t = T(), D = S.D, p = get(S.sel);
  if(a === 'mes' && !OU) return; if(OU){ if(a === 'open' && OU.actif()){ var pm = get(q[1]); if(pm && pm.w === S.w) OU.prend(pm.la, pm.lo); return; } if(OU.click(a, q[1], b)){ if(a === 'rt') sheet(S.sel, true); return; } }
  if(TR && trClick(a, q[1], b)) return;
  if(a === 'edit'){ S.du = !!TR && S.v === 'list'; if(S.du) TR.hov = 0; add(q[1] ? get(q[1]) : p); } else if(a === 't'){ var gr = b.closest('.pm-gr'), go = !gr.classList.contains('on'); plie(gr, go); ouverts()[q[1]] = go; try{ localStorage.setItem('cu-map-types', JSON.stringify(OP)); }catch(e2){} } else if(a === 'del') remove(p); else if(a === 'plan') enter(p);
  else if(a === 'f'){ S.f = q[1]; S.q = ''; if(S.v === 'list') sync(); panel(); if(TR) return; if(S.f === 'camp' && C.list[0]){ C.ty = -.08; C.tx = -.25; C.tz = 1; } else free(); }
  else if(a === 'bio'){ S.b = q[1]; if(S.v === 'list') sync(); panel(false); } else if(a === 'share') partage(p, b); else if(a === 'sell'){ closeSheet(); w.CUPack.form(null, [p.id]); }
  else if(a === 'open') open(q[1]); else if(a === 'add') add(); else if(a === 'vote') vote(q[1]);
  else if(a === 'w'){ var ws = worlds(); goWorld(ws[(ws.indexOf(S.w) + +q[1] + ws.length) % ws.length]); }
  else if(a === 'ph'){ var c = b.parentNode.querySelector('.pm-car'); var cn = c.children.length; c.scrollTo({ left:(Math.round(c.scrollLeft / c.clientWidth) + +q[1] + cn) % cn * c.clientWidth, behavior:RM ? 'auto' : 'smooth' }); }
  else if(a === 'copy') copy(posTxt(p), t.copied);
  else if(a === 'guide') guide(p, b); else if(a === 'unguide'){ gd0().stop(); sheet(S.sel, true); } else if(a === 'getov'){ closeSheet(); w.CU.go('overlay'); }
  else if(a === 'scout'){ closeSheet(); if(zon){ out(); showMap(); } w.CUJobs.form('event', { org:true, title:fill(t.scoutT, { n:p.n }), sys:world(p.w).s, loc:world(p.w).n + ' · ' + p.n, desc:fill(t.scoutD, { n:p.n, c:posTxt(p) }) }); }
  else if(a === 'next'){ sum(fn.at()); fn.next(); } else if(a === 'quit') quit(); else if(a === 'save') save(b);
  else if(a === 'kind'){ var ch = D.k !== q[1]; D.k = q[1]; if(ch) fn.steps(steps()); [].forEach.call(el.querySelectorAll('.pm-k'), function(y){ y.classList.toggle('on', y === b); }); sum('kind'); setTimeout(function(){ if(fn && fn.at() === 'kind') fn.next(); }, RM ? 0 : 240); }
  else if(a === 'a'){ var qu = ALLQ.filter(function(y){ return y.k === q[1]; })[0], on; if(qu.m){ var l = D.a[q[1]] || (D.a[q[1]] = []), j = l.indexOf(q[2]); on = j < 0; if(on){ if(q[1] === 'risk') l = D.a.risk = q[2] === 'none' ? [] : l.filter(function(y){ return y !== 'none'; }); l.push(q[2]); } else l.splice(j, 1); [].forEach.call(b.parentNode.children, function(y){ y.setAttribute('aria-pressed', String(l.indexOf(y.getAttribute('data-pm').split(':')[2]) !== -1)); }); } else { on = D.a[q[1]] !== q[2]; D.a[q[1]] = on ? q[2] : ''; [].forEach.call(b.parentNode.children, function(y){ y.setAttribute('aria-pressed', String(on && y === b)); }); } ring(); sum(fn.at()); }
  else if(a === 'c'){ D.c[+q[1]] = D.c[+q[1]] === +q[2] ? 0 : +q[2]; [].forEach.call(b.parentNode.children, function(y, n){ y.className = n < D.c[+q[1]] ? 'f' : ''; }); ring(); sum('camp'); }
  else if(a === 'look') show('pics', { i:+q[1] }); else if(a === 'cover'){ D.ph.unshift(D.ph.splice(+q[1], 1)[0]); pics(); show('pics'); } else if(a === 'rm'){ var gone = D.ph.splice(+q[1], 1)[0]; if(gone.sent) wipe([gone.sent]); pics(); show('pics'); }
  else if(a === 'psz'){ D.z.size = +q[1]; [].forEach.call(b.parentNode.children, function(y){ y.setAttribute('aria-pressed', String(y === b)); }); }
  else if(a === 'vis'){ D.vis = q[1]; [].forEach.call(b.parentNode.children, function(y){ y.setAttribute('aria-pressed', String(y === b)); }); }
}
// un lieu à moi (acheté ou non) passe à l'organisation, tel quel ; « Modifier » permet de le retoucher avant
async function partage(p, b){
  if(!org || b.disabled) return; b.disabled = true; var r = await rpc('org_spot_save', { p_place:{ w:p.w, k:p.k, n:p.n, la:p.la, lo:p.lo, al:p.al, note:p.note || '', a:p.a || {}, c:p.c || null, ph:p.ph || [], vis:'org' }, p_zone:{}, p_id:p.id });
  if(r.error){ b.disabled = false; toast(errMsg(r.error), true); return; } p.vis = 'org'; load.sig = ''; toast(fill(T().shareD, { n:p.n })); sheet(p.id, true); panel(false); await load(org); try{ d.dispatchEvent(new Event('cu:places')); }catch(e){}
}
function copy(s, m){ try{ navigator.clipboard.writeText(s).then(function(){ toast(m); }, function(){ toast(s); }); }catch(e){ toast(s); } }
// survol : le globe s'arrête tant que la souris est sur la Map ; il ne tourne vers une ligne de la liste que si on s'y attarde et que son repère est caché
var ht = 0, lt = 0, qt = 0;
function hover(e){
  if(zon){ zone().over(e); return; } clearTimeout(ht); clearTimeout(lt); if(S.v === 'add') return;
  if(e.type === 'pointerleave'){ if(TR){ TR.calm = false; TR.hov = 0; return; } C.hov = 0; cv.classList.remove('is-on'); lt = setTimeout(function(){ C.calm = false; if(!S.sel && S.v === 'list' && S.f === 'all') free(); }, 900); return; }
  if(TR){ survol(e); return; }
  if(e.pointerType !== 'touch') C.calm = true; if(S.sel) return; var b = e.target.closest && e.target.closest('[data-hov]'), id = b ? b.getAttribute('data-hov') : 0; if(id === C.hov) return; C.hov = id;
  var p = b && b.closest('.pm-pa') && get(id); if(!p || p.w !== S.w) return; ht = setTimeout(function(){ var m = C.mk.filter(function(x){ return x.p.id === id; })[0]; if(m && C.hov === id && (m.v[2] < .3 || !(tags[id] || {}).ok)) aim(p, 1); }, 130);
}

/* ------------------------------------------------------------------ « M'y emmener » : l'overlay s'en charge (cu-guide.js)
   Depuis l'overlay : tout de suite. Depuis le site : on fait signe à l'overlay du même joueur (il reçoit l'identifiant du lieu, ou le point cliqué sur la carte ; jamais la position du joueur). */
function gd0(){ try{ return OV && w.parent !== w && w.parent.CUGuide || null; }catch(e){ return null; } }
function guide(p, btn){
  var t = T(), g = gd0();
  var rt = Array.isArray(p) ? p : null, nu = function(k, v){ return k === '_rel' ? undefined : v; };
  if(g){ closeSheet(); g.start(JSON.parse(JSON.stringify(rt || Object.assign({ hop:G.hop(p, P) }, p), nu))); return; }
  if(btn.disabled) return; btn.disabled = true; var h = btn.innerHTML; btn.textContent = t.calling; var done = false, c, pt = p.id === 'pt', go = rt ? { ids:rt.map(function(q){ return q.id; }) } : pt ? { pt:{ n:p.n, w:p.w, la:p.la, lo:p.lo, al:p.al } } : { id:p.id };
  // un point choisi passe par un canal privé : seul le joueur peut le lire (sql/2026-12-30-guidage-prive.sql). Rien n'est enregistré.
  c = pt ? sb.channel('cu-go-' + me(), { config:{ private:true } }) : sb.channel('cu-overlay-' + me());
  function end(ok){ if(done) return; done = true; clearTimeout(tm); try{ sb.removeChannel(c); }catch(e){} if(btn.isConnected){ btn.disabled = false; btn.innerHTML = h; } if(ok){ toast(t.sent); return; } var f = btn.closest('.pm-foot'); if(!f) toast(t.noOv, true); else if(!f.querySelector('.pm-nov')) f.insertAdjacentHTML('afterbegin', '<div class="pm-nov" role="status"><b>' + esc(t.noOv) + '</b><span>' + esc(t.noOvS) + '</span><button type="button" class="btn s sm" data-pm="getov">' + esc(t.getOv) + '</button></div>'); }
  var tm = setTimeout(function(){ end(false); }, 4500);
  c.on('broadcast', { event:'go-ok' }, function(){ end(true); }).subscribe(function(st){ if(st === 'SUBSCRIBED') c.send({ type:'broadcast', event:'go', payload:go }); else if(st === 'CHANNEL_ERROR'){ console.warn('guidage', st); end(false); } });
}

/* ------------------------------------------------------------------ branchement */
function mount(h, o){
  org = o; host = h; scene();
  if(!el){ el = d.createElement('div'); el.className = 'pm'; el.addEventListener('click', click); el.addEventListener('input', function(e){ if(!e.target.hasAttribute('data-pmq')) return; S.q = e.target.value; clearTimeout(qt); qt = setTimeout(refind, 90); }); el.addEventListener('keydown', function(e){ if(ZN) zone().key(e); }); el.addEventListener('pointerover', hover); el.addEventListener('focusin', hover); el.addEventListener('pointerleave', hover); }
  h.appendChild(el); if(zon && el.firstChild){ if(S.lang !== L()){ S.lang = L(); zone().repaint(); } E.kick(); return; } if(S.v === 'add' && S.D && el.firstChild && S.lang === L()){ h.closest('.og-scr').classList.add('is-fun'); E.kick(); return; }
  if(S.v === 'ile' && TR && el.firstChild && S.lang === L()){ TR.kick(); return; } if(S.v === 'ile') S.v = 'list';
  var first = !E.view.s; if(Date.now() - loadT > 20000 || !load.ok) load(o); if(S.v === 'add'){ var at = fn && fn.at(); add0(at); S.lang = L(); return; }
  S.lang = L(); showMap(first ? 1500 : 400); E.go(C, { dur:first ? 1500 : 500 });
}
function add0(at){ var D = S.D, id = S.edit; add(); S.D = D; S.edit = id; fn.steps(steps()); steps().forEach(function(s){ sum(s.key); }); fn.go(at || 'plan'); }
/* ------------------------------------------------------------------ la Map en relief (cu-terre.js, prototype validé le 30/12/2026)
   Globe → plongeon → île en relief, détourée toute seule → survol. Un seul canvas, trois habillages posés dessus.
   Sans WebGL 2, tout ce qui précède (globe en points, plan en photo) reste en place.
   /showlocation est lu et converti ici ; au serveur, on ne demande que le relief d'un coin (arrondi à 350 m), pour un lieu de la Map ou un point que le joueur colle lui-même pour le voir. */
var TR = null, tcv = null, dead = false, VOL = { arccorp:1, crusader:1, pyrov:1 }, RELIEF = w.CUWorlds.list.reduce(function(o, a){ if(!VOL[a.id]) o[a.id] = 1; return o; }, {}), CI = null, ici = null, trn = 0;
function tr(){ if(TR) return true; if(dead || !w.CUTerre || !w.CUTerre.ok()) return false; tcv = d.createElement('canvas'); tcv.tabIndex = 0; tcv.className = 'is-tr';
  try{ TR = w.CUTerre.create(tcv, { ov:OV, frame:function(R){ image(R); if(OU) OU.frame(R); }, pin:function(id){ if(OU && OU.actif()){ var p = get(id); OU.prend(p.la, p.lo); } else open(id); }, recul:function(){ if(CI && S.v === 'list' && !S.cap) CI.open(S.w); }, sol:creuse, tap:tape, lost:function(){ dead = true; TR = null; if(S.v !== 'add' && el && el.isConnected){ closeSheet(); S.v = 'list'; showMap(); E.go(C, { dur:600 }); } } }); }catch(e){ console.warn('relief', e); }
  if(!TR){ dead = true; return false; } if(w.CUBiomes) BM = w.CUBiomes.create({ TR:TR, L:L, esc:esc }); outils(); ciel(); w.addEventListener('cu-look', function(){ requestAnimationFrame(function(){ if(TR) TR.paint(); if(CI) CI.paint(); if(BM) BM.paint(); }); }); return true; }
// mesurer, itinéraire, arrivée de lieux achetés (cu-map-outils.js)
var OU = null, BM = null, NEUF = {};
function outils(){ if(OU || !w.CUMapOutils) return; OU = w.CUMapOutils({ G:G, S:S, L:L, esc:esc, svg:svg, IC:IC, num:num, toast:toast, el:function(){ return el; }, TR:function(){ return TR; }, get:get, places:function(){ return P; }, refresh:function(){ if(S.v === 'list') sync(); if(S.v !== 'add') panel(false); }, guide:function(l, b){ guide(l, b); }, me:me }); }
// changer de planète (cu-ciel.js) : la vue des systèmes se pose par-dessus la carte
function ciel(){ if(CI || !TR || !w.CUCiel) return; try{ CI = w.CUCiel.create({ terre:TR, ov:OV, L:L, ici:function(){ return S.w; }, n:function(id){ return P.filter(function(p){ return p.w === id; }).length; }, ok:function(id){ return !VOL[id] || P.some(function(p){ return p.w === id; }); },
  etat:function(on, gl){ var m = $q('.pm-map'); if(!m) return; m.classList.toggle('is-ciel', on && !gl); m.classList.toggle('is-gliss', on && !!gl); if(on) closeSheet(); }, depart:function(id){ TR.hov = 0; goWorld(id); }, fini:function(){ var b = $q('.tr-tt'); if(b && d.activeElement === d.body) b.focus({ preventScroll:true }); } }); }catch(e){ console.warn('ciel', e); } }
// aller sur un autre astre, puis faire la suite ; depuis une île, on remonte d'abord
function autre(id, f){ if(!CI){ goWorld(id); f(); return; } var n = trn; if(S.v === 'ile'){ sortir(); n = trn; } (function att(){ if(n !== trn || !el.isConnected) return; if(TR.view() !== 'globe' || CI.busy()){ setTimeout(att, 80); return; } CI.vers(id).then(function(ok){ if(ok && n === trn && S.v === 'list') f(); }); })(); }
function trHtml(){
  var t = T();
  return '<div class="pm-map is-tr"><div class="pm-st plate"><div class="pm-cv"></div><div class="pm-tags"></div>' +
    '<div class="pm-w">' + trHead() + '</div>' +
    '<div class="tr-cmd"><div class="tr-ask" hidden><b class="cd">' + t.q0 + '</b><p></p><button type="button" class="pm-cmd mono" data-pm="cmd">/showlocation' + svg(IC.copy) + '</button></div>' +
      '<form class="tr-f"><input autocomplete="off" spellcheck="false" maxlength="200" aria-label="' + esc(t.ph0) + '" placeholder="' + esc(w.innerWidth < 700 ? t.ph0 : t.ph1) + '"><button class="btn p">' + esc(t.dive) + '</button></form></div>' +
    '<div class="tr-hd">' + (OU ? OU.btn() : '') + '<button type="button" class="btn s tr-b tr-add" data-pm="add" aria-label="' + esc(t.add) + '">' + svg(IC.plus) + '<span>' + esc(t.add) + '</span></button><button type="button" class="btn s tr-b tr-list" data-pm="all" aria-label="' + esc(t.regs) + '" aria-controls="pmList" aria-expanded="false">' + svg(IC.pin) + '<span class="tr-lb">' + esc(t.regs) + '</span><em class="mono"></em></button></div>' +
    '<div class="tr-top off"><button type="button" class="btn s tr-b" data-pm="globe">' + svg(IC.prev) + esc(t.globeB) + '</button><div class="tr-md" role="group" aria-label="' + esc(t.view) + '"><button type="button" data-pm="tm:3d" aria-pressed="true">' + esc(t.m3) + '</button><button type="button" data-pm="tm:plan" aria-pressed="false">' + esc(t.m2) + '</button></div></div>' +
    '<div class="tr-nom off"><h2 class="cd"></h2><dl class="nu"><div><dt>' + esc(t.sf) + '</dt><dd></dd></div><div><dt>' + esc(t.ct) + '</dt><dd></dd></div><div><dt>' + esc(t.tp) + '</dt><dd></dd></div></dl></div>' +
    '<div class="tr-mire" aria-hidden="true"><i></i><b><em></em>' + esc(t.diveH) + '</b></div><div class="tr-pins" aria-hidden="true"></div><div class="tr-bas off" aria-live="polite"></div>' +
    '<div class="tr-vol off"><canvas class="tr-rub"></canvas><b class="cd tr-d"></b><button type="button" class="btn s tr-b" data-pm="stopf">' + esc(t.stopF) + '</button></div><b class="cd tr-ok off">' + esc(t.there) + '</b>' +
    '</div><aside class="pm-pa plate" id="pmList" aria-label="' + esc(t.regs) + '"></aside></div>';
}
function sous(o){ var p = CI && w.CUCiel.parent(o.id), n = P.filter(function(x){ return x.w === o.id; }).length; return [p ? fill(T().moon, { n:world(p).n }) : '', o.s, n ? pl(T().n, n) : ''].filter(Boolean).join(' · '); }
function trHead(){ var t = T(), o = world(S.w); return '<div>' + (CI ? '<button type="button" class="tr-tt" data-pm="ciel" aria-label="' + esc(t.chgW) + '"><h2 class="cd">' + esc(o.n) + '</h2>' + svg(IC.down) + '</button>' : '<h2 class="cd">' + esc(o.n) + '</h2>') + '<small>' + esc(sous(o)) + '</small>' + (BM ? BM.html() : '') + '</div>' + (CI || worlds().length < 2 ? '' : '<button type="button" class="pm-wb" data-pm="w:-1" aria-label="' + esc(t.prevW) + '">' + svg(IC.prev) + '</button><button type="button" class="pm-wb" data-pm="w:1" aria-label="' + esc(t.nextW) + '">' + svg(IC.next) + '</button>'); }
function $q(c){ return el && el.querySelector(c); }
function vis(c, on){ var x = $q(c); if(x) x.classList.toggle('off', !on); }
function trShow(){
  host.closest('.og-scr').classList.add('is-relief');
  $q('.pm-cv').appendChild(tcv); if(CI) $q('.pm-st').insertBefore(CI.el, $q('.pm-tags').nextSibling); tcv.setAttribute('aria-label', fill(T().globe, { n:world(S.w).n })); TR.paint(); if(OU) OU.bar(); sync(); panel(); S.lang = L(); var f = $q('.tr-f'), i = f.querySelector('input');
  f.addEventListener('submit', function(e){ e.preventDefault(); if(!i.value.trim()){ capter(true); return; } colle(i.value); });
  i.addEventListener('paste', function(){ setTimeout(function(){ if(G.read(i.value) || G.coord(i.value, S.w)) colle(i.value); }, 200); });
  if(TR.view() !== 'globe') TR.rise(); TR.kick(); if(S.cap) capter(true);
}
// le bouton « Lieux enregistrés » ouvre et range la liste ; sur un grand écran elle reste là où le joueur l'a laissée, et la planète se recentre à côté
function large(){ return !!el && el.clientWidth >= 860; }
function tete(){
  var m = $q('.pm-map.is-tr'), b = $q('.tr-list'); if(!m || !b) return; if(S.all == null && el.clientWidth){ S.all = large(); try{ if(large() && localStorage.getItem('cu-map-list') === '0') S.all = false; }catch(e){} }
  var on = S.all && !m.classList.contains('is-vol'); m.classList.toggle('is-list', on); b.setAttribute('aria-expanded', String(on)); b.querySelector('em').textContent = ici0() || ''; $q('.pm-pa').inert = !on; TR.cote(on && large() ? $q('.pm-pa').offsetWidth + 14 : 0);
}
// « Noter un lieu » : on demande d'abord où. Dans l'overlay, l'appli attrape la position ; sur le site, on la colle.
function capter(on){ S.cap = on; var a = $q('.tr-ask'); if(!a) return; var g = on && catcher(); a.hidden = !on; a.querySelector('p').textContent = g ? T().capO : T().cap; $q('.pm-map').classList.toggle('is-cap', on); if(g) g.listen(function(x){ vers(x.v, x.t + G.skew(), false); }); else if(!on) unlisten(); if(on && !g){ G.sync(function(){ return rpc('cu_now').then(function(r){ return +r.data; }); }); var i = $q('.tr-f input'); try{ i.focus({ preventScroll:true }); }catch(e){} } }
function colle(s){
  var v = G.read(s), c = v ? null : G.coord(s, S.w); if(c){ pointe(c); return; } if(!v){ toast(T().noPos, true); return; } vers(v, G.now() - 1000 * Math.min(90, pasteLag()), true);
}
// des coordonnées de la starmap du jeu : le point est exact, sans commande et sans l'heure. Il devient la destination, comme un clic sur la planète
function pointe(c){
  var i = $q('.tr-f input'); if(i){ i.value = ''; i.blur(); } unlisten(); closeSheet();
  if(!RELIEF[c.w]){ var at = G.now(); toast(fill(T().soon, { n:world(c.w).n })); classique(G.where({ w:c.w, la:c.la, lo:c.lo, al:0 }, at), at, false); return; }
  var go = function(){ plonge(c.la, c.lo, { pt:1, add:S.cap }); }; if(c.w !== S.w) autre(c.w, go); else go();
}
function vers(v, at, approx){
  var t = T(), p = G.locate(v, at); if(p.space){ toast(t.inSp, true); return; } p.al = Math.round(p.al); p.approx = approx ? 1 : 0; var i = $q('.tr-f input'); if(i){ i.value = ''; i.blur(); } unlisten();
  if(!RELIEF[p.w]){ toast(fill(t.soon, { n:world(p.w).n })); classique(v, at, approx); return; }
  closeSheet(); var go = function(){ plonge(p.la, p.lo, { me:p, add:S.cap }); }; if(p.w !== S.w) autre(p.w, go); else go();
}
// un astre sans relief : l'ancien parcours, photo vue du dessus ou carré
function classique(v, at, approx){ add(null, { z:zone().draft(), a:{}, c:[0,0,0,0,0], ph:[], n:'', note:'', vis:vis0() }); setTimeout(function(){ if(S.v === 'add') zone().give(v, at, approx); }, 60); }
// un clic sur la planète : on plonge à cet endroit, sans commande. Le point choisi devient la destination, à affiner sur le relief.
function creuse(g){ if(S.v !== 'list') return; if(OU && OU.prend(g.la, g.lo)) return; if(!RELIEF[S.w]){ toast(fill(T().noR, { n:world(S.w).n })); return; } closeSheet(); plonge(g.la, g.lo, { pt:1, add:S.cap }); }
async function plonge(la, lo, o){
  var n = ++trn, t = T(); if(!TR) return; if(!$q('.is-tr')) showMap(); S.v = 'ile'; if(!large()) S.all = false; $q('.pm-map').classList.remove('is-cap'); $q('.pm-map').classList.add('is-ile'); capter(false); pinsHtml(); ['.tr-top', '.tr-nom', '.tr-bas'].forEach(function(c){ vis(c, false); }); S.sel = o.p ? o.p.id : 0; C.hov = 0; ici = { me:o.me || null, p:o.p || null, add:o.add }; tete(); mark();
  var z; try{ z = await TR.dive(w.CUTerre.zone(S.w, la, lo, !OV).then(function(q){ if(o.pt && !q.land){ var e = new Error('mer'); e.mer = 1; throw e; } return q; }), la, lo, { me:o.me && function(){ return TR.loc(la, lo); } }); }
  catch(e){ if(!e.mer) console.warn('relief', e); if(n !== trn) return; ici = null; S.v = 'list'; $q('.pm-map').classList.remove('is-ile'); sync(); TR.free(); toast(e.mer ? t.sea : t.noRel, true); if(o.p) sheet(o.p.id); return; }
  if(!z || n !== trn || S.v !== 'ile' || !el.isConnected) return; vis('.tr-top', true); modes(); var q = TR.loc(la, lo), s = z.land === 2 ? null : TR.sec(q.x, q.y); ileSync(true);
  if(s && !z.so) await cote(s.x, s.y, n); else { nom(); $q('.tr-nom dl').hidden = true; vis('.tr-nom', true); bas(); }
  if(o.pt && z.land === 2) s = TR.sec(q.x, q.y); if(o.pt && s && n === trn && S.v === 'ile' && ici && !ici.p && !TR.to && (TR.iso || z.land === 2) && Math.hypot(s.x - q.x, s.y - q.y) < 1500) tape({ x:s.x, y:s.y, z:TR.alt(s.x, s.y) - z.so });
}
// l'île se détoure depuis un point : la lumière court jusqu'à la côte, puis les chiffres montent
async function cote(x, y, n){
  var z = TR.trace(x, y); if(!z) return; if(z.km2 < .004){ TR.clear(); toast(T().rock, true); return; } TR.to = null; vis('.tr-bas', false); var dl = $q('.tr-nom dl'); dl.hidden = false; dl.classList.add('nu'); var o = qui(); ici.p = o; S.sel = o ? o.id : 0; nom(); mark(); vis('.tr-nom', true); ileSync(true);
  await new Promise(function(q){ setTimeout(q, RM ? 0 : 1200); }); if(n && n !== trn || !TR || TR.iso !== z || S.v !== 'ile' || !el.isConnected) return; dl.classList.remove('nu'); var t0 = performance.now(), dd = dl.querySelectorAll('dd'), v = [[z.km2, z.km2 < 1 ? 2 : 1, 'km²'], [z.km, 1, 'km'], [z.top, 0, 'm']];
  (function f(){ if(!dl.isConnected || TR && TR.iso !== z) return; var k = RM ? 1 : Math.min(1, (performance.now() - t0) / 1100), e = 1 - Math.pow(1 - k, 3); v.forEach(function(q, i){ dd[i].innerHTML = num(q[0] * e, q[1]) + '<small>' + q[2] + '</small>'; }); if(k < 1) requestAnimationFrame(f); })(); bas();
}
// quel lieu de la Map est sur cette terre ? celui qu'on a ouvert d'abord, puis le plus proche
function qui(){ var z = TR.iso, l = P.filter(function(p){ if(p.w !== S.w) return false; var q = TR.loc(p.la, p.lo), h = TR.zone.h; if(Math.abs(q.x) > h || Math.abs(q.y) > h) return false; var s = TR.sec(q.x, q.y); return s && Math.hypot(s.x - q.x, s.y - q.y) < 1500 && (!z || z.has(s.x, s.y)); }); return ici.p && l.indexOf(ici.p) !== -1 ? ici.p : l[0] || null; }
function nom(){ var h = $q('.tr-nom h2'); if(h) h.textContent = ici.p ? ici.p.n : world(S.w).n; }
function modes(m){ [].forEach.call(el.querySelectorAll('.tr-md button'), function(b){ b.setAttribute('aria-pressed', String(b.getAttribute('data-pm') === 'tm:' + (m || '3d'))); }); }
// parcelles du lieu, en mètres de la zone
function lots(p){ if(!p || !p.zone) return []; var z = p.zone, R = G.get(z.w).r; return z.plots.map(function(q){ return { id:q.id, n:q.n, by:q.uid === me() ? T().me1 : q.by, c:w.CUZone.color(q), poly:q.poly.map(function(a){ var k = TR.loc(z.la + a[1] / R / D2, z.lo + a[0] / R / D2 / Math.cos(z.la * D2)); return [k.x, k.y]; }) }; }); }
function ileSync(){ if(!ici || !TR || !TR.zone) return; if(ici.p){ ici.p = get(ici.p.id) || null; S.sel = ici.p ? ici.p.id : 0; nom(); } ici.lots = lots(ici.p); TR.plots(ici.lots); pinsHtml(); if($q('.tr-bas') && !$q('.tr-bas').classList.contains('off')) bas(); }
function pinsHtml(){ var b = $q('.tr-pins'); if(!b) return; b.innerHTML = '<span class="tr-pin is-me" data-k="me">' + esc(T().me1) + '</span><span class="tr-pin is-to" data-k="to"></span>' + (ici && ici.lots || []).map(function(q){ return '<span class="tr-pin is-lot" data-k="' + q.id + '" style="--c:' + q.c + '">' + esc(q.n) + '</span>'; }).join(''); }
function dd0(m){ return m >= 1000 ? num(m / 1000, 1) + ' km' : num(Math.round(m / 10) * 10) + ' m'; }
// d'où part le survol : toi, sinon le sommet, sinon le bout de la côte
function start0(B){ var z = TR.iso, A = TR.me; if(A) return { a:A, k:'' }; if(z && Math.hypot(z.px - B.x, z.py - B.y) > 700) return { a:{ x:z.px, y:z.py }, k:T().fromT }; var r = z && z.r[0], b = null, m = 0; (r || []).forEach(function(q){ var e = Math.hypot(q[0] - B.x, q[1] - B.y); if(e > m){ m = e; b = q; } }); return b ? { a:{ x:b[0], y:b[1] }, k:T().fromC } : { a:{ x:B.x - 1500, y:B.y - 900 }, k:'' }; }
function lotAt(q){ return (ici.lots || []).filter(function(l){ var c = false, p = l.poly; for(var i = 0, j = p.length - 1; i < p.length; j = i++) if((p[i][1] > q.y) !== (p[j][1] > q.y) && q.x < (p[j][0] - p[i][0]) * (q.y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; })[0]; }
function bas(){
  var b = $q('.tr-bas'), t = T(), q = TR.to, p = ici.p, h = '', c = 0; if(!b) return;
  if(q){ var s = start0(q); h += '<span class="tr-dit">' + (ici.lot ? '<b>' + esc(ici.lot.n) + '</b> ' + esc(ici.lot.by) + ' · ' : '') + esc(TR.me || s.k ? dd0(Math.hypot(q.x - s.a.x, q.y - s.a.y)) + (s.k ? ' ' + s.k : '') : t.moveP) + '</span>'; }
  else h += '<span class="tr-dit">' + esc(TR.iso || TR.zone.land === 2 ? t.tapG : t.tapI) + '</span>';
  if(q || p) h += '<button type="button" class="btn p tr-b" data-pm="gd">' + svg(IC.go) + esc(t.gd) + '</button>';
  if(p) h += '<button type="button" class="btn s tr-b" data-pm="fiche">' + esc(t.card) + '</button>' + (p.zone ? '<button type="button" class="btn s tr-b" data-pm="lots">' + esc(t.plts + (p.zone.plots.length ? ' · ' + p.zone.plots.length : '')) + '</button>' : '');
  else if(TR.iso || TR.zone.land === 2) h += '<button type="button" class="btn ' + (q ? 's' : 'p') + ' tr-b" data-pm="keep">' + svg(IC.plus) + esc(t.keep) + '</button>';
  b.innerHTML = h; vis('.tr-bas', true);
}
function tape(q){
  if(S.v !== 'ile' || !ici) return; if(OU && OU.actif()){ var gm = TR.geo(q.x, q.y); OU.prend(gm.la, gm.lo); return; } closeSheet(); if(q.eau || q.z <= 0 && !TR.zone.so){ if(!TR.iso) toast(T().wet); return; }
  if(TR.zone.land !== 2 && TR.loin(q)){ var g = TR.geo(q.x, q.y); plonge(g.la, g.lo, { pt:1, add:ici.add }); return; }   // une île voisine : on y va
  if(TR.zone.land !== 2 && (!TR.iso || !TR.iso.has(q.x, q.y))){ cote(q.x, q.y); return; } ici.lot = lotAt(q) || null; TR.hot = ici.lot ? ici.lots.indexOf(ici.lot) + 1 : 0; TR.to = q; var a = el.querySelector('.tr-pin.is-to'); if(a) a.innerHTML = '<b>' + num(TR.alt(q.x, q.y)) + ' m</b>' + esc(T().altK); bas();
}
function sortir(){ trn++; ici = null; S.v = 'list'; S.sel = 0; TR.to = null; $q('.pm-map').classList.remove('is-ile', 'is-vol'); ['.tr-top', '.tr-nom', '.tr-bas', '.tr-vol', '.tr-ok'].forEach(function(c){ vis(c, false); }); TR.rise(); pinsHtml(); sync(); head(); panel(); }
// « M'y guider » : l'overlay prend la main s'il est ouvert, et la carte montre la route en la survolant
function emmene(){
  var q = TR.to, p = ici.p, B, o; if(q){ var g = TR.geo(q.x, q.y); B = q; o = ici.lot ? { id:ici.lot.id } : { id:'pt', n:p ? p.n : T().spotN, w:S.w, la:+g.la.toFixed(5), lo:+g.lo.toFixed(5), al:Math.round(TR.alt(q.x, q.y)), k:'land', a:{}, ph:[] }; } else { var s = TR.loc(p.la, p.lo); s = TR.sec(s.x, s.y) || s; B = { x:s.x, y:s.y, z:Math.max(0, TR.alt(s.x, s.y) - TR.zone.so) }; o = p; }
  var G0 = gd0(); if(G0){ G0.start(o.id === 'pt' ? o : ici.lot ? ici.lot.id : JSON.parse(JSON.stringify(p, function(k, v){ return k === '_rel' ? undefined : v; }))); return; }
  guide(o, d.createElement('button'));
  var A = start0(B).a; if(!TR.fly({ x:A.x, y:A.y }, B, atterri)){ toast(T().near0); return; } $q('.pm-map').classList.add('is-vol'); tete(); ['.tr-top', '.tr-nom', '.tr-bas'].forEach(function(c){ vis(c, false); }); vis('.tr-vol', true);
}
function atterri(ok){ var n = trn; vis('.tr-vol', false); $q('.pm-map').classList.remove('is-vol'); tete(); if(ok){ vis('.tr-ok', true); } setTimeout(function(){ if(n !== trn || S.v !== 'ile' || !el.isConnected) return; vis('.tr-ok', false); if(ok){ TR.to = null; ici.lot = null; TR.hot = 0; } modes('3d'); TR.recule(); vis('.tr-top', true); vis('.tr-nom', true); bas(); }, ok && !RM ? 3000 : 0); }
/* noter la terre qu'on regarde : le contour et les lacs partent du relief, plus de capture à faire */
function loin(R, c0, k0, a){ var g = TR.geo(a[0], a[1]), dl = ((g.lo - c0.lo + 540) % 360) - 180; return [dl * D2 * R * Math.cos(c0.la * D2), (g.la - c0.la) * D2 * R]; }
function contour(o){ var z = TR && TR.iso; if(!z || !TR.zone) return null; var R = G.get(o.w).r, f = function(l){ return l.map(function(a){ return loin(R, o, 0, a); }); }, l = f(TR.poly(76)); if(l.length < 3 || l.some(function(a){ return Math.abs(a[0]) > 9900 || Math.abs(a[1]) > 9900; })) return null; return { land:l, lakes:z.r.slice(1).filter(function(r){ return r.l !== 0 && r.length > 11; }).slice(0, 8).map(function(r){ return f(TR.poly(24, r)); }).filter(function(r){ return r.length > 2; }) }; }
function garder(){
  // un point pris dans le paysage autour : on s'y recentre d'abord, le plan se dessine toujours sur la partie nette
  if(TR.to && TR.loin(TR.to)){ var g0 = TR.geo(TR.to.x, TR.to.y); plonge(g0.la, g0.lo, { pt:1, add:ici.add }).then(function(){ if(S.v === 'ile' && ici && TR.to && !TR.loin(TR.to)) garder(); }); return; }
  var m = ici.me, z = TR.zone, c = TR.geo(0, 0), o = { w:S.w, la:c.la, lo:c.lo, al:0 }, at = m ? { w:m.w, la:m.la, lo:m.lo, al:m.al, approx:m.approx } : null, k = TR.iso && contour(o), D = { an:[], size:300, rel:1, o:o, at:at, lk:[], ok:true };
  if(k){ D.m = 'fix'; D.pts = k.land; D.lk = k.lakes; } else { var q = TR.to || (m ? TR.loc(m.la, m.lo) : { x:0, y:0 }), h = 250; D.m = 'sq'; D.c = loin(G.get(o.w).r, o, 0, [q.x, q.y]); D.rad = h; D.pts = [[-h, -h], [h, -h], [h, h], [-h, h]].map(function(a){ return [D.c[0] + a[0], D.c[1] + a[1]]; }); }
  if(!at && TR.to){ var g = TR.geo(TR.to.x, TR.to.y); D.at = { w:o.w, la:g.la, lo:g.lo, al:Math.round(TR.alt(TR.to.x, TR.to.y)), approx:0 }; } D._rel = TR.photo(o.la, o.lo); var pre = { z:D, a:{}, c:[0,0,0,0,0], ph:[], n:'', note:'', vis:vis0(), go:k ? 'kind' : 'plan' }, a = zone().where(D); if(a){ pre.w = a.w; pre.la = a.la; pre.lo = a.lo; pre.al = a.al; if(a.approx) pre.a.approx = 1; }
  trn++; ici = null; add(null, pre);
}
function trClick(a, x, b){
  if(a === 'bm') BM.click(x); else if(a === 'ciel') CI.open(S.w, !!b && b.matches(':focus-visible')); else if(a === 'globe') sortir(); else if(a === 'tm'){ modes(x); TR.mode(x); } else if(a === 'gd') emmene(); else if(a === 'fiche') sheet(ici.p.id); else if(a === 'lots') enter(ici.p); else if(a === 'keep') garder(); else if(a === 'stopf') TR.stop();
  else if(a === 'cmd') copy('/showlocation', T().cmdOk); else if(a === 'all'){ S.all = !S.all; if(large()) try{ localStorage.setItem('cu-map-list', S.all ? '1' : '0'); }catch(e){} tete(); } else return false; return true;
}
function survol(e){ if(S.v !== 'list'){ C.hov = 0; return; } if(e.pointerType !== 'touch') TR.calm = !!(e.target.closest && e.target.closest('.pm-pa, .tr-hd, .tr-cmd, .tr-bio, .pm-tag')); var b = e.target.closest && e.target.closest('[data-hov]'), id = b ? b.getAttribute('data-hov') : 0; if(b || e.target !== tcv) TR.hov = id; if(!b || b.classList.contains('pm-tag')) return; var p = get(id); if(p && p.w === S.w) ht = setTimeout(function(){ var n = TR && TR.nail(p.la, p.lo); if(S.v === 'list' && n && n.v < .35) TR.aim(p.la, p.lo, 3); }, 240); }
/* à chaque image : étiquettes du globe, repères de l'île, ruban du survol */
function image(R){
  if(!el || !el.isConnected) return; var sz = R.size(), v = R.view(), bx = [];
  // la légende des biomes est ouverte : aucune étiquette dessous
  var lg = BM && BM.ouvert(), lw = lg ? $q('.pm-w') : null, lx = lw ? lw.offsetLeft + lw.offsetWidth : 0, ly = lw ? lw.offsetTop + lw.offsetHeight : 0;
  if(v === 'globe') C.list.map(function(p){ return { p:p, n:R.nail(p.la, p.lo), g:tags[p.id], on:p.id === R.hov }; }).sort(function(a, b){ return b.on - a.on || !!(b.g && b.g.ok) - !!(a.g && a.g.ok); }).forEach(function(m){ var g = m.g, n = m.n; if(!g || !n) return; if(!g.w) g.w = g.e.offsetWidth; var left = n.x + g.w + 20 > sz[0]; if(g.l !== left){ g.l = left; g.e.classList.toggle('is-l', left); } var X = left ? n.x - g.w - 14 : n.x + 14, Y = n.y - 16, ok = n.v > .12 && X > 4 && !(X < lx && Y < ly) && Y > 70 && Y < sz[1] - 190 && bx.length < 10 && (m.on || !bx.some(function(b){ return b[0] < X + g.w + 6 && b[0] + b[2] + 6 > X && Math.abs(b[1] - Y) < 34; })); if(ok) bx.push([X, Y, g.w]); g.e.style.transform = 'translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)'; if(g.ok !== ok){ g.ok = ok; g.e.classList.toggle('on', ok); } if(g.s !== m.on){ g.s = m.on; g.e.classList.toggle('is-sel', m.on); } });
  else Object.keys(tags).forEach(function(k){ var g = tags[k]; if(g.ok){ g.ok = false; g.e.classList.remove('on'); } });
  var bn = BM ? BM.frame() : '', mi = $q('.tr-mire'), m0 = v === 'globe' && S.v === 'list' && RELIEF[S.w] && R.mire; if(mi){ mi.classList.toggle('on', !!m0); if(mi.__b !== bn){ mi.__b = bn; mi.querySelector('em').textContent = bn; } if(m0){ mi.style.transform = 'translate(' + m0[0].toFixed(1) + 'px,' + m0[1].toFixed(1) + 'px)'; mi.classList.toggle('is-l', m0[0] > sz[0] - 170); } }
  var b = $q('.tr-pins'), okk = $q('.tr-ok'), fini = !okk || okk.classList.contains('off'); if(b && ici) [].forEach.call(b.children, function(x){ var k = x.getAttribute('data-k'), q = null, up = 0; if(v === 'ile' && R.ready > .6 && fini){ if(k === 'me' && R.me){ q = [R.me.x, R.me.y, R.me.z, R.me.up || 0]; up = 22; } else if(k === 'to' && R.to){ q = [R.to.x, R.to.y, R.to.z, R.to.up || 0]; up = 22; } else { var l = (ici.lots || []).filter(function(y){ return y.id === k; })[0]; if(l){ if(!l.m){ var s0 = [0, 0]; l.poly.forEach(function(a){ s0[0] += a[0] / l.poly.length; s0[1] += a[1] / l.poly.length; }); l.m = [s0[0], s0[1], Math.max(0, R.alt(s0[0], s0[1]) - R.zone.so), 40]; } q = l.m; } } } var s = q && R.at(q), on = !!s && s[2] > 0; if(x.__on !== on){ x.__on = on; x.classList.toggle('on', on); } if(on) x.style.transform = 'translate(' + s[0].toFixed(1) + 'px,' + (s[1] - 6 - (up && R._.ic.pit > 1.35 ? up : 0)).toFixed(1) + 'px) translate(-50%,-100%)'; });
  var tp = R.trip; if(tp) ruban(tp);
}
function ruban(v){ var c = $q('.tr-rub'); if(!c) return; var W0 = c.clientWidth, H0 = 74, r = Math.min(w.devicePixelRatio || 1, 2), x = c.getContext('2d'), cs = getComputedStyle(c), f = ruban.f || (ruban.f = getComputedStyle($q('.tr-d')).fontFamily), dir = T().dirs, cap = v.cap, px = W0 / 110; if(c.width !== Math.round(W0 * r)){ c.width = W0 * r; c.height = H0 * r; } x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, W0, H0); x.textAlign = 'center'; x.fillStyle = cs.color;
  for(var g = Math.ceil((cap - 55) / 5) * 5; g <= cap + 55; g += 5){ var X = W0 / 2 + (g - cap) * px, q = ((g % 360) + 360) % 360, G9 = q % 45 === 0; x.globalAlpha = Math.max(0, 1 - Math.pow(Math.abs(g - cap) / 55, 2)); x.fillRect(X - .75, G9 ? 30 : 36, 1.5, G9 ? 18 : q % 15 === 0 ? 12 : 6); if(q % 15 === 0){ x.font = (G9 ? '700 25px ' : '600 16px ') + f; x.fillText(G9 ? dir[q / 45] : q, X, G9 ? 24 : 26); } }
  var dx = Math.max(-52, Math.min(52, ((v.brg - cap + 540) % 360) - 180)), Y = W0 / 2 + dx * px; x.globalAlpha = 1; x.fillStyle = cs.getPropertyValue('--a').trim() || '#ffa43a'; x.beginPath(); x.moveTo(Y, 50); x.lineTo(Y - 9, 66); x.lineTo(Y + 9, 66); x.fill(); $q('.tr-d').innerHTML = v.m >= 1000 ? num(v.m / 1000, 2) + ' <small>km</small>' : num(Math.round(v.m / 5) * 5) + ' <small>m</small>'; }

/* ------------------------------------------------------------------ la page « Map » du menu */
var page = null;
function shown(){ return !!(page && !page.hidden && page.isConnected && el && el.isConnected); }
function mine(){ return w.CUOrg && w.CUOrg.mine ? w.CUOrg.mine() : null; }
function show0(){ if(!me()){ try{ needLogin('generic'); }catch(e){} return; } mount(page.firstChild, mine()); }
(function ready(){
  var a = d.getElementById('view-client-dash'); if(!w.CU || !w.CU.register || !w.CUOrg || !a || typeof sb === 'undefined'){ setTimeout(ready, 80); return; }
  page = d.createElement('div'); page.id = 'cuMapPage'; page.className = 'cu-page cu-orgp cu-mapp spx'; page.hidden = true; page.innerHTML = '<div class="og-scr is-still"></div>'; a.parentNode.insertBefore(page, a);
  w.CU.register('map', { el:function(){ return page; }, onShow:show0 });
  d.addEventListener('cu:org', function(){ if(shown()) load(mine()); });   // on entre dans une organisation, ou on en sort
  new w.ResizeObserver(function(){ if(shown() && TR) tete(); }).observe(page);
  var sl = w.setLang; if(typeof sl === 'function') w.setLang = function(){ var r = sl.apply(this, arguments); if(shown()) show0(); return r; };
})();

/* des lieux viennent d'arriver (data package acheté, cu-pack.js) : la Map s'ouvre sur leur astre, les points tombent, chaque repère sort du sol */
function arrivee(ids){
  var n = 0; S.f = 'all'; S.q = S.b = ''; ids.forEach(function(id){ NEUF[id] = 1; }); w.CU.go('map'); load.sig = ''; var ld = load(mine());
  (function go(){ if(!(el && el.isConnected && (TR || E && E.view.s) && S.v !== 'add' && ids.some(get))){ if(++n < 120) setTimeout(go, 90); return; }
    var l = ids.map(get).filter(Boolean), ws = l.map(function(p){ return p.w; }).filter(function(x, i, a){ return a.indexOf(x) === i; }); if(S.v === 'ile') sortir(); closeSheet(); if(OU) l.forEach(function(p){ OU.cache(p.id, 1); }); if(large()){ S.all = true; if(TR) tete(); } sync(); panel(false);
    (function astre(i){ if(i >= ws.length){ toast(pl(T().arr.replace(/\(x\)/, l.length > 1 ? 'x' : ''), l.length)); if(l.length === 1) setTimeout(function(){ if(S.v === 'list' && !S.sel) open(l[0].id); }, 700); return; }
      var here = l.filter(function(p){ return p.w === ws[i]; }), fait = function(){
        var v = [0, 0, 0]; here.forEach(function(p){ var q = vec(p.la, p.lo); v[0] += q[0]; v[1] += q[1]; v[2] += q[2]; }); var c = { la:Math.atan2(-v[1], Math.hypot(v[0], v[2])) / D2, lo:Math.atan2(v[0], v[2]) / D2 }; if(TR) TR.aim(c.la, c.lo, here.length > 1 ? 3.1 : 2.6); else { here.forEach(function(p, k){ C.grow[p.id] = performance.now() + 500 + k * 400; }); aim(c, 1.05); C.wave = { la:c.la, lo:c.lo, t:performance.now() + 500 }; }
        setTimeout(function(){ if(OU) OU.pluie(here, null, function(){ setTimeout(function(){ astre(i + 1); }, ws.length > 1 ? 900 : 0); }); else setTimeout(function(){ astre(i + 1); }, 2200); }, TR ? 900 : 0); };
      if(ws[i] === S.w) fait(); else if(TR) autre(ws[i], function(){ setTimeout(fait, 300); }); else { goWorld(ws[i]); setTimeout(fait, 800); } })(0);
  })();
}
w.CUMap = { arrivee:arrivee, places:function(){ return P; }, ready:function(){ return load.ok && P.length ? Promise.resolve() : load(mine(), null, true); }, reload:function(){ load.sig = ''; return load(mine(), null, true); }, thumb:thumb,
  mot:function(k, v){ var q = { biome:BIO, loot:Q.res[0] }[k]; return k === 'kind' ? (K[v] ? K[v][L()] : '') : k === 'world' ? (G.get(v) || { n:'' }).n : q ? word(q, v) : String(v); }, ico:function(k){ return svg(K[k] ? K[k].p : BIO.p); }, loots:Q.res[0].o.map(function(o){ return o[0]; }),
  on:function(o){ return !!o && loadId === o.id; }, load:load, mount:mount, busy:function(){ return S.v === 'add'; },
  open:function(id){ w.CU.go('map'); var n = 0; (function go(){ if(el && el.isConnected && (TR || E.view.s) && get(id)) open(id); else if(++n < 40) setTimeout(go, 60); })(); },
  latest:function(n){ var t = T(), l = P.filter(function(p){ return p.vis === 'org'; }).slice(0, n || 3); return l.length ? { t:t.fresh, html:l.map(function(p){ return '<button type="button" class="pm-lt" data-place="' + p.id + '">' + thumb(p) + '<span class="og-n"><b>' + esc(p.n) + '</b><small>' + esc(K[p.k][L()] + ' · ' + world(p.w).n) + '</small></span></button>'; }).join('') } : null; }
};
// vignette absente : la photo entière prend sa place
d.addEventListener('error', function(e){ var x = e.target; if(x && x.tagName === 'IMG' && x.hasAttribute && x.hasAttribute('data-o')){ var u = x.getAttribute('data-o'); x.removeAttribute('data-o'); x.src = u; } }, true);
})();
