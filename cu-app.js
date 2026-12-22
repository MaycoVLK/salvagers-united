/* Couriers United · logique principale du site (sortie de index.html pour être mise en cache) */

// Fix Safari/iOS : après le retour de la redirection OAuth Discord, Safari restaure parfois
// la page depuis son cache mémoire (bfcache) au lieu de charger la page fraîchement redirigée
// contenant le jeton de session (#access_token=...) dans l'URL. On force un rechargement complet
// dans ce cas précis pour que Supabase puisse bien récupérer la session.
// On ne recharge QUE si on revient réellement d'une connexion (jeton/code dans l'URL) : sinon, au retour d'un
// sélecteur de photo/appareil photo sur mobile, la page était rechargée et le créateur d'annonce se fermait.
window.addEventListener('pageshow', (event) => {
  if (event.persisted && (/access_token=|[?&]code=/.test(window.location.hash + window.location.search))) {
    window.location.reload();
  }
});
// Webhook Discord désactivé (URL retirée du code)
const DISCORD_WEBHOOK_URL = ""; // désactivé : ne jamais mettre un webhook dans ce fichier public
// Frais minimum garanti au coursier : sous ce seuil, frais fixes à ce montant ;
// à partir de ce seuil, le coursier touche ce montant fixe EN PLUS des 15% habituels.
const MIN_COMMISSION = 50000;
function computeCommission(gross){
  if(!gross || gross <= 0) return 0;
  return gross < MIN_COMMISSION ? MIN_COMMISSION : MIN_COMMISSION + gross * 0.15;
}
// Liste fermée des lieux de livraison valides (stations, avant-postes, villes) — source : uexcorp.space
const UEX_LOCATIONS = [
  'ARC-L1 Wide Forest Station',
  'ARC-L2 Lively Pathway Station',
  'ARC-L3 Modern Express Station',
  'ARC-L4 Faint Glen Station',
  'ARC-L5 Yellow Core Station',
  'ArcCorp Mining Area 045',
  'ArcCorp Mining Area 048',
  'ArcCorp Mining Area 056',
  'ArcCorp Mining Area 061',
  'ArcCorp Mining Area 141',
  'ArcCorp Mining Area 157',
  'Area 18',
  'Arid Reach',
  'Ashland',
  'Astor\'s Clearing',
  'Baijini Point',
  'Benson Mining Outpost',
  'Blackrock Exchange',
  'Bloodshot Ridge',
  'Bountiful Harvest Hydroponics',
  'Brio\'s Breaker Yard',
  'Bud\'s Growery',
  'Bueno Ravine',
  'Bullock\'s Reach',
  'Canard View',
  'Carver\'s Ridge',
  'Chawla\'s Beach',
  'Checkmate Station',
  'CRU-L1 Ambitious Dream Station',
  'CRU-L4 Shallow Fields Station',
  'CRU-L5 Beautiful Glen Station',
  'Cutter\'s Rig',
  'Deakins Research',
  'Devlin Scrap & Salvage',
  'Dinger\'s Depot',
  'Dudley & Daughters',
  'Dunboro',
  'Endgame',
  'Everus Harbor',
  'Fallow Field',
  'Feo Canyon Depot',
  'Finn\'s Folly',
  'Frigid Knot',
  'Frostbite',
  'Gallete Family Farms',
  'Gaslight',
  'Ghost Hollow',
  'Goner\'s Deal',
  'Gray Gardens Depot',
  'Green Imperial Housing Exchange',
  'Harper\'s Point',
  'HDMS-Anderson',
  'HDMS-Bezdek',
  'HDMS-Edmond',
  'HDMS-Hadley',
  'HDMS-Hahn',
  'HDMS-Lathan',
  'HDMS-Norgaard',
  'HDMS-Oparei',
  'HDMS-Perlman',
  'HDMS-Pinewood',
  'HDMS-Ryder',
  'HDMS-Stanhope',
  'HDMS-Thedus',
  'HDMS-Woodruff',
  'Hickes Research',
  'Humboldt Mines',
  'HUR-L1 Green Glade Station',
  'HUR-L2 Faithful Dream Station',
  'HUR-L3 Thundering Express Station',
  'HUR-L4 Melodic Fields Station',
  'HUR-L5 High Course Station',
  'INS Jericho',
  'Jackson\'s Swap',
  'Jumptown',
  'Kabir\'s Post',
  'Kinder Plots',
  'Kudre Ore',
  'Last Ditch',
  'Last Landings',
  'Levski',
  'Lorville',
  'Loveridge Mineral Reserve',
  'Ludlow',
  'Maker\'s Point',
  'Megumi Refueling',
  'MIC-L1 Shallow Frontier Station',
  'MIC-L2 Long Forest Station',
  'MIC-L3 Endless Odyssey Station',
  'MIC-L4 Red Crossroads Station',
  'MIC-L5 Modern Icarus Station',
  'Moreland Hills',
  'Narena\'s Rest',
  'New Babbage',
  'NT-999-XX',
  'NT-999-XXII',
  'Nuen Waste Management',
  'Nyx Gateway (Pyro)',
  'Nyx Gateway (Stanton)',
  'Orbituary',
  'Orison',
  'Ostler\'s Claim',
  'Outpost 54',
  'Paradise Cove',
  'Patch City',
  'People\'s Service Station Alpha',
  'People\'s Service Station Delta',
  'People\'s Service Station Lambda',
  'People\'s Service Station Theta',
  'Picker\'s Field',
  'Port Olisar',
  'Port Tressler',
  'Private Property',
  'Prophet\'s Peak',
  'Prospect Depot',
  'PYAM-FARSTAT-1-2',
  'PYAM-FARSTAT-1-3',
  'PYAM-FARSTAT-1-5',
  'PYAM-FARSTAT-2-3',
  'PYAM-FARSTAT-3-5',
  'PYAM-FARSTAT-5-1',
  'PYAM-FARSTAT-5-3',
  'PYAM-FARSTAT-6-2',
  'PYAM-SUPVISR-3-4',
  'PYAM-SUPVISR-3-5',
  'Pyro Gateway (Nyx)',
  'Pyro Gateway (Stanton)',
  'Pyro VI Lagrange Point 4',
  'Rappel',
  'Rat\'s Nest',
  'Raven\'s Roost',
  'Rayari Anvik Research Outpost',
  'Rayari Cantwell Research Outpost',
  'Rayari Deltana Research Outpost',
  'Rayari Kaltag Research Outpost',
  'Rayari McGrath Research Outpost',
  'Razor\'s Edge',
  'Reclamation & Disposal Orinth',
  'Rod\'s Fuel \'N Supplies',
  'Rough Landing',
  'Ruin Station',
  'Rustville',
  'Sacren\'s Plot',
  'Sakura Sun Magnolia Workcenter',
  'Samson & Son\'s Salvage Center',
  'Scarper\'s Turn',
  'Seer\'s Canyon',
  'Seraphim Station',
  'Shadowfall',
  'Shady Glen',
  'Shepherd\'s Rest',
  'Shubin Mining Facility SAL-2',
  'Shubin Mining Facility SAL-5',
  'Shubin Mining Facility SCD-1',
  'Shubin Mining Facility SM0-10',
  'Shubin Mining Facility SM0-13',
  'Shubin Mining Facility SM0-18',
  'Shubin Mining Facility SM0-22',
  'Shubin Mining Facility SMCa-6',
  'Shubin Mining Facility SMCa-8',
  'Slowburn Depot',
  'Stag\'s Rut',
  'Stanton Gateway (Nyx)',
  'Stanton Gateway (Pyro)',
  'Starlight Service Station',
  'Stonetree',
  'Sunset Mesa',
  'Terra Gateway (Stanton)',
  'Terra Mills HydroFarm',
  'The Golden Riviera',
  'The Necropolis',
  'The Orphanage',
  'The Yard',
  'Tram & Myers Mining',
  'Watcher\'s Depot',
  'Weeping Cove',
  'Wikelo Emporium Dasi Station',
  'Wikelo Emporium Kinga Station',
  'Wikelo Emporium Selo Station',
  'Windfall',
  'Yang\'s Place',
  'Zephyr'
];
const UEX_LOCATIONS_LOWER = new Set(UEX_LOCATIONS.map(n => n.toLowerCase()));
function isValidUexLocation(name){
  return UEX_LOCATIONS_LOWER.has((name||'').trim().toLowerCase());
}
// Suggestions dans la DA (CUKit.combo, design system) : <input data-combo="lieu|vehicle|item">, branchées au premier focus
(function(C){
  const F = (list, q, max) => (q.trim() && window.CUKit) ? CUKit.combo.filter(list, q, n => n, max || 8).map(n => ({ v:n })) : [];
  const t = () => (T[LANG] || {}).comboNone || '';
  C.lieu = { items:q => F(UEX_LOCATIONS, q), get empty(){ return t(); } };
  C.vehicle = { items:q => F(uexVehicles, q) };
  C.item = { items:q => q.trim().length < 2 ? [] : F([...new Set([...uexCommodities.map(c => c.name), ...uexItems.map(i => i.name)])], q) };
})(window.CU_COMBOS = window.CU_COMBOS || {});
// UEX est derrière Cloudflare : les appels depuis un serveur (Vercel) sont bloqués par un défi anti-bot,
// l'appel se fait donc depuis le navigateur. Aucune clé n'est envoyée : les endpoints utilisés
// (commodities, items, prix, vehicles) sont publics. Ne jamais remettre de clé UEX ici (lisible par tous).
const UEX_API = "https://uexcorp.space/api/2.0/";
function uexFetch(pathAndQuery){ return fetch(UEX_API + pathAndQuery); }
let uexCommodities = [];
let uexItems = [];
const uexItemPriceCache = {};
const UEX_ITEM_CATEGORIES = [
  1,2,3,4,5,7,8,9,10,11,12,13,14,16,17,18,24, // armes/armures/vêtements personnels (24 = sous-vêtements/undersuits)
  19,21,22,23,81,84,103, // Systèmes de vaisseau (coolers, power plants, quantum drives, boucliers, batteries...)
  32,33,34,35,70,79,80,90, // Armes de vaisseau
  25,26,27,28,29,30,31,67,109,110, // Utilitaires de vaisseau (tractor beams, mining, salvage...)
  82,83, // Avionique
  86, // Propulsion (jump modules)
  75, // Décorations
  62,63,65 // Boissons, nourriture, contenants
];
// Catégories dont on ne garde que certains objets (le reste ne se commande pas chez un coursier)
const UEX_ITEM_PICK = { 74:/^MPUV-1[CPT] Module$/i };   // Modules : les modules MPUV (cargo 1C, passagers 1P, 1T)
let uexCatalogReady = false;

// --- CATÉGORIES D'OBJETS (alignées sur les catégories d'items UEX ; l'id UEX est stocké dans category_id) ---
const ITEM_CATEGORY_GROUPS = [
  { key:'weapons',    fr:'Armes personnelles',     en:'Personal Weapons',      cats:[[18,'Personal Weapons'],[17,'Attachments']] },
  { key:'armor',      fr:'Armures',                en:'Armor',                 cats:[[7,'Full Set'],[3,'Helmets'],[5,'Torso'],[1,'Arms'],[4,'Legs'],[2,'Backpacks']] },
  { key:'undersuits', fr:'Undersuits',             en:'Undersuits',            cats:[[24,'Undersuits']] },
  { key:'clothing',   fr:'Vêtements',              en:'Clothing',              cats:[[8,'Footwear'],[9,'Gloves'],[10,'Hats'],[11,'Jackets'],[12,'Jumpsuits'],[13,'Legwear'],[14,'Shirts']] },
  { key:'vweapons',   fr:'Armes de vaisseau',      en:'Ship Weapons',          cats:[[32,'Guns'],[35,'Turrets'],[34,'Missiles'],[33,'Missile Racks'],[80,'Torpedo Tubes'],[79,'Point Defense Cannon'],[70,'Bombs'],[90,'Bomb Racks']] },
  { key:'systems',    fr:'Systèmes de vaisseau',   en:'Ship Systems',          cats:[[21,'Power Plants'],[19,'Coolers'],[23,'Shield Generators'],[22,'Quantum Drives'],[81,'Batteries'],[84,'Gravity Generators'],[103,'Life Support Generators']] },
  { key:'utility',    fr:'Utilitaires de vaisseau',en:'Ship Utility',          cats:[[29,'Mining Laser Heads'],[30,'Mining Modules'],[110,'Salvage Beams'],[31,'Scraper Beams'],[67,'Tractor Beams'],[109,'Fabricators'],[74,'Modules'],[25,'Docking Collars'],[26,'External Fuel Tanks'],[27,'Fuel Nozzles'],[28,'Gadgets']] },
  { key:'avionics',   fr:'Avionique & propulsion', en:'Avionics & Propulsion', cats:[[83,'Radar'],[82,'Flight Blades'],[86,'Jump Modules']] },
  { key:'misc',       fr:'Divers',                 en:'Miscellaneous',         cats:[[16,'Consumables'],[62,'Drinks'],[63,'Foods'],[65,'Containers'],[75,'Decorations'],[36,'Commodities'],[38,'Other']] }
];
const ITEM_CATEGORY_BY_ID = {};
ITEM_CATEGORY_GROUPS.forEach(g => g.cats.forEach(([id, name]) => { ITEM_CATEGORY_BY_ID[id] = { id, name, group: g }; }));
function categoryGroupLabel(g){ return LANG === 'fr' ? g.fr : g.en; }
function fillCategorySelect(selId, selected){
  const el = $(selId); if(!el) return;
  const d = T[LANG];
  const sel = (selected === undefined || selected === null || selected === '') ? '' : String(selected);
  el.innerHTML = `<option value="">${d.categoryPh}</option>` + ITEM_CATEGORY_GROUPS.map(g =>
    `<optgroup label="${categoryGroupLabel(g)}">${g.cats.map(([id, name]) => `<option value="${id}">${name}</option>`).join('')}</optgroup>`
  ).join('');
  el.value = sel;
}
function refreshCategorySelects(){
  ['listingCategory','blueprintCategory'].forEach(id => { const el = $(id); fillCategorySelect(id, el ? el.value : ''); });
}
// Pré-sélectionne la catégorie quand le nom tapé correspond à un objet (ou une marchandise) du catalogue UEX,
// uniquement si le vendeur n'en a pas encore choisi une.
function autoPickCategory(inputId, selId){
  const sel = $(selId), inp = $(inputId);
  if(!sel || !inp || sel.value) return;
  const name = inp.value.trim();
  if(!name) return;
  const it = findUexItem(name);
  if(it && it.cat && ITEM_CATEGORY_BY_ID[it.cat]){ sel.value = String(it.cat); return; }
  if(findUexCommodityPrice(name) !== null) sel.value = '36';
}
// Filtre catégorie côté client (marketplace = 'mkt', catalogue blueprints = 'bp')
const catFilterState = { mkt:{ type:'all', value:null }, bp:{ type:'all', value:null } };
function catFilterIds(kind){
  const s = catFilterState[kind];
  if(s.type === 'cat') return [s.value];
  if(s.type === 'group'){ const g = ITEM_CATEGORY_GROUPS.find(x => x.key === s.value); return g ? g.cats.map(c => c[0]) : []; }
  return null;
}
function buildCatMenu(kind){
  const menu = $(kind + 'CatMenu'); if(!menu) return;
  const d = T[LANG]; const s = catFilterState[kind];
  let h = `<button type="button" class="cat-group${s.type==='all'?' active':''}" onclick="setCatFilter('${kind}','all')">${d.categoryAll}</button>`;
  ITEM_CATEGORY_GROUPS.forEach(g => {
    h += `<button type="button" class="cat-group${s.type==='group'&&s.value===g.key?' active':''}" onclick="setCatFilter('${kind}','group','${g.key}')">${categoryGroupLabel(g)}</button>`;
    g.cats.forEach(([id, name]) => {
      h += `<button type="button" class="cat-sub${s.type==='cat'&&s.value===id?' active':''}" onclick="setCatFilter('${kind}','cat',${id})">${name}</button>`;
    });
  });
  menu.innerHTML = h;
}
function toggleCatMenu(kind){
  const menu = $(kind + 'CatMenu'); if(!menu) return;
  const willOpen = menu.hidden;
  document.querySelectorAll('.mkt-cat-menu, .mkt-filter-menu').forEach(m => { m.hidden = true; });
  if(willOpen){ buildCatMenu(kind); menu.hidden = false; }
}
function updateCatBtn(kind){
  const btn = $(kind + 'CatBtn'), lbl = $(kind + 'CatLabel'); if(!btn || !lbl) return;
  const s = catFilterState[kind]; const d = T[LANG];
  let text = d.categoryBtn;
  if(s.type === 'group'){ const g = ITEM_CATEGORY_GROUPS.find(x => x.key === s.value); if(g) text = categoryGroupLabel(g); }
  else if(s.type === 'cat'){ const c = ITEM_CATEGORY_BY_ID[s.value]; if(c) text = c.name; }
  lbl.textContent = text;
  btn.classList.toggle('has-selection', s.type !== 'all');
}
function setCatFilter(kind, type, value){
  catFilterState[kind] = { type, value: (type === 'all') ? null : value };
  const menu = $(kind + 'CatMenu'); if(menu) menu.hidden = true;
  updateCatBtn(kind);
  if(kind === 'mkt') applyMarketplaceFilters(); else applyBlueprintsFilter();
}
document.addEventListener('click', (e) => {
  ['mkt','bp'].forEach(kind => {
    const menu = $(kind + 'CatMenu');
    if(!menu || menu.hidden) return;
    if(!menu.contains(e.target) && !e.target.closest('#' + kind + 'CatBtn')) menu.hidden = true;
  });
});

const SUPABASE_URL = "https://hdstkdubotlmlndmuwnl.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhkc3RrZHVib3RsbWxuZG11d25sIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA0OTQ5ODAsImV4cCI6MjEwNjA3MDk4MH0.mcu8_sH5UEmVXROhf12DN2JKjFUG_WgCOeIbZMsDrRI";
const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: { flowType: 'implicit', persistSession: true, detectSessionInUrl: true, autoRefreshToken: true }
});

const $ = id => document.getElementById(id);
const fmtNum = n => new Intl.NumberFormat('fr-FR').format(Math.round(n)).replace(/[\u202F\u00A0]/g, ' ');
const fmt = n => fmtNum(n) + " aUEC";
let itemCount = 0;
let session = null;
let profile = null;
// Un membre peut cumuler plusieurs casquettes (client + coursier + vendeur) : currentView retient
// l'onglet actuellement affiché parmi celles disponibles pour ce compte. 'client' reste le point de départ par défaut.
let currentView = 'client'; // 'client' | 'courier' | 'seller' | 'admin'
// État du portail "pseudo RSI obligatoire" (première connexion) : 'idle' tant qu'il n'est pas requis,
// 'booting' pendant l'écran de chargement BIOS, 'shown' une fois le portail affiché. Remis à 'idle' à la
// déconnexion (voir onAuthStateChange) pour qu'un autre compte rejoue l'animation si besoin.
let rsiGateState = 'idle'; // 'idle' | 'booting' | 'shown'
const ALL_VIEWS = ['view-client-dash','view-create','view-courier-dash','view-admin-dash','view-profile','view-public-profile','view-seller-shop','view-seller-shop-edit','view-seller-create-listing','view-seller-create-blueprint','view-seller-create-resource','view-shop-all-listings','view-shop-all-blueprints','view-shop-all-resources','view-listing-detail','view-messages-mobile','view-shops-directory'];
// Quitte aussi le mode "page messagerie mobile plein écran" (voir openMobileMessages()) à chaque
// changement de vue, quel que soit le chemin emprunté pour naviguer ailleurs : on ne veut pas que la
// barre du haut reste masquée si on quitte la messagerie autrement qu'avec son propre bouton RETOUR.
function hideAllViews(){ if(!window.__keepFormState) { try{ localStorage.removeItem('su-form-state'); }catch(e){} } ALL_VIEWS.forEach(v => { const el = $(v); if(el) el.hidden = true; }); const _pt = $('pageTitle'); if(_pt) _pt.hidden = false; document.body.classList.remove('msg-mobile-open'); }
let clientTab = 'deliveries'; // 'deliveries' | 'marketplace' | 'resources' | 'blueprints'
function setClientTab(tab){
  clientTab = tab;
  try{ updatePageTitle(); }catch(e){}
  $('tabBtnDeliveries').classList.toggle('active', tab === 'deliveries');
  $('tabBtnMarketplace').classList.toggle('active', tab === 'marketplace');
  $('tabBtnResources').classList.toggle('active', tab === 'resources');
  $('tabBtnBlueprints').classList.toggle('active', tab === 'blueprints');
  $('clientTabDeliveries').hidden = tab !== 'deliveries';
  $('clientTabMarketplace').hidden = tab !== 'marketplace';
  $('clientTabResources').hidden = tab !== 'resources';
  $('clientTabBlueprints').hidden = tab !== 'blueprints';
  if(tab === 'deliveries'){ loadClientDashboard(); markCategoryRead('client_orders'); }
  else if(tab === 'marketplace'){ loadMarketplaceFeed(); }
  else if(tab === 'blueprints'){ loadBlueprintsFeed(); }
  else { loadMyDesiredItems(); loadResourceRequestsFeed(); }
}
// Commerce (cu-trade.js, page Commerce et overlay) : « Demander une escorte » ouvre un job Escorte pré-rempli
function requestEscort(x){
  if(!session){ try{ needLogin('generic'); }catch(e){} return; }
  const en = LANG === 'en', range = window.CUSell.range(x.total, LANG);
  const title = `${en ? 'Escort:' : 'Escorte :'} ${x.qty} SCU ${x.code || x.commodity} → ${x.place || x.terminal}`.slice(0, 80);
  const desc = en
    ? `Cargo: ${x.qty} SCU of ${x.commodity}\nValue on board: ${range}\nFrom: ${x.from || '(where)'}\nSelling at: ${x.terminal}${x.loc ? ' (' + x.loc + ')' : ''}${x.sys ? ' · ' + x.sys : ''}\nEstimated trip: ~${x.min} min\nDeparture: (when)`
    : `Cargaison : ${x.qty} SCU de ${x.commodity}\nValeur à bord : ${range}\nDépart : ${x.from || '(où)'}\nVente prévue : ${x.terminal}${x.loc ? ' (' + x.loc + ')' : ''}${x.sys ? ' · ' + x.sys : ''}\nTrajet estimé : ~${x.min} min\nHeure de départ : (quand)`;
  const reward = Math.max(5000, Math.round(x.total * 0.05 / 1000) * 1000);
  if(window.CUJobs && window.CUJobs.form) window.CUJobs.form('escort', { title, desc, sys:x.sys || 'Any', loc:x.terminal, reward });
}
let hasBooted = false;
let trackedShipPct = {}; // orderId -> pourcentage précédemment affiché (pour l'animation)

const STATUS_STEPS = ['pending','accepted','purchased','in_transit','delivered'];

const ICON_CLOSE = `<svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">
  <rect x="2" y="2" width="2" height="2"/><rect x="4" y="4" width="2" height="2"/><rect x="6" y="6" width="2" height="2"/>
  <rect x="8" y="8" width="2" height="2"/><rect x="10" y="10" width="2" height="2"/><rect x="12" y="12" width="2" height="2"/>
  <rect x="12" y="2" width="2" height="2"/><rect x="10" y="4" width="2" height="2"/><rect x="8" y="6" width="2" height="2"/>
  <rect x="6" y="8" width="2" height="2"/><rect x="4" y="10" width="2" height="2"/><rect x="2" y="12" width="2" height="2"/>
</g></svg>`;
const SHIP_SVG = `<svg class="ship-icon" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 L20 20 L12 16 L4 20 Z"/></svg>`;

const T = {
  fr: {
    tagline:"Livraisons inter-système · Stanton · Nyx · Pyro", logout:"DÉCONNEXION",
    loginTitle:"Accès Terminal", loginSub:"Connecte-toi avec Discord pour accéder à ton espace.", loginBtn:"SE CONNECTER AVEC DISCORD",
    languageLabel:"Langue", themeLabel:"Thème", adminViewLabel:"Vue", navAdmin:"GESTION", navClient:"CLIENT", navCourier:"COURSIER", navSeller:"VENDEUR",
    dashClient:"Mes commandes", dashCourier:"Espace Coursier", dashAdmin:"Gestion", dashSeller:"Espace Vendeur",
    createOrder:"CRÉER", back:"< RETOUR", newOrder:"Nouvelle commande",
    lblSystem:"Système de livraison souhaité", lblLieu:"Lieu exact de livraison", comboNone:"Aucun lieu connu ne correspond", phLieu:"ex: People's Service Station Theta, Orison...", invalidLocationAlert:"Merci de choisir un lieu de livraison valide dans la liste (station, avant-poste ou ville).", noItemsAlert:"Ajoute au moins un objet à la commande avant de l'envoyer.",
    saveDefaultLoc:"Enregistrer comme lieu par défaut", savedDefaultLoc:"LIEU PAR DÉFAUT ENREGISTRÉ !",
    rsiRequiredNote:"Merci de renseigner ton pseudo RSI ci-dessous avant d'accéder au reste du site.",
    lblItems:"Objets souhaités", uexHint:"Astuce : tape le nom d'une marchandise, arme, armure ou pièce/composant de vaisseau pour voir le prix UEX (le plus bas trouvé) se remplir automatiquement (modifiable ensuite).",
    addItem:"AJOUTER UN OBJET", itemNamePh:"Nom de l'objet", itemPricePh:"Prix unit.",
    brutLbl:"Prix brut total", commLbl:"Commission (déplacement + risque, 15% + 50 000 aUEC garantis)", totalLbl:"TOTAL À PAYER",
    sendBtn:"ENVOYER LA COMMANDE", historyLabel:"Historique", noCurrentOrders:"Aucune commande en cours.", noHistory:"Aucune commande livrée pour l'instant.",
    cancelBtn:"ANNULER", confirmCancel:"Es-tu sûr de vouloir annuler cette commande ?",
    cancelLockedNote:"Annulation impossible : le coursier a déjà acheté la marchandise.",
    releaseOrderBtn:"REMETTRE EN ATTENTE", confirmReleaseOrder:"Remettre cette commande dans le pool ? Un autre coursier pourra la prendre.",
    notCourier:"Ton compte n'a pas encore le rôle coursier. Contacte l'administrateur pour être ajouté.",
    notSeller:"Ton accès vendeur a été suspendu par un admin. Contacte l'équipe sur Discord si tu penses que c'est une erreur.",
    tabPending:"À TRAITER", tabMine:"ATTRIBUÉES", noAvailable:"Aucune commande disponible pour le moment.", noDeliveries:"Aucune livraison en cours.",
    accept:"ACCEPTER", markPurchased:"MARCHANDISE ACHETÉE", markTransit:"MARQUER EN TRANSIT", markDelivered:"MARQUER LIVRÉE",
    members:"Membres", uexCredit:"Données d'items par", uexDisclaimer:"projet de fans non officiel, prix indicatifs", footer:"Couriers United · Risques inclus dans la commission · Paiement à la remise",
    legalNote:"Projet communautaire non officiel, non affilié à CIG. Star Citizen® et Cloud Imperium® sont des marques de Cloud Imperium Rights LLC.",
    discordCtaText:"Rejoins la communauté sur Discord", discordCtaBtn:"REJOINS-NOUS SUR DISCORD",
    msgClearBtn:"EFFACER", confirmClearConversation:"Vider cette conversation ? Les éléments encore en attente d'une réponse resteront affichés.", msgThreadCleared:"Conversation vidée. Les nouveaux échanges apparaîtront ici.",
    clearMsgModalTitle:"Vider cette conversation ?", clearMsgModalWarning:"Tous les messages de cette conversation vont disparaître définitivement de ton affichage, y compris ceux encore en attente d'une réponse. Cette action est irréversible.", confirmClearBtn:"VIDER",
    dangerZoneTitle:"Zone dangereuse", resetProgressionBtn:"RESET PROGRESSION",
    resetProgressionNote:"Réinitialise pour TOUS les membres : statistiques, rangs, succès débloqués et historique des livraisons/ventes. Action irréversible.",
    confirmResetProgression:"Es-tu sûr(e) ? Ceci va effacer TOUTES les statistiques, rangs, succès et historiques de livraisons/ventes de TOUS les membres, définitivement.",
    confirmResetProgression2:"Dernière confirmation : cette action est irréversible. Continuer ?",
    progressionReset:"Progression réinitialisée.",
    confirmResetMember:"Réinitialiser toute la progression de {name} ? Statistiques, rangs, succès débloqués et historique des livraisons/ventes seront effacés définitivement.",
    toastSent:"COMMANDE ENVOYÉE !", toastUpdated:"MIS À JOUR !",
    bootTitle:"Traitement en cours", bootError:"ERREUR", bootCloseBtn:"FERMER",
    bootLinesListing:["Connexion au relais marché...", "Validation de l'annonce...", "Envoi des données au serveur...", "Publication du listing..."],
    bootLinesBlueprint:["Connexion au catalogue de craft...", "Validation du blueprint...", "Envoi des données...", "Publication du blueprint..."],
    bootLinesResource:["Connexion au réseau d'approvisionnement...", "Validation de la demande...", "Envoi de l'annonce...", "Publication de l'objet recherché..."],
    bootLinesOrder:["Connexion au réseau de livraison...", "Vérification de la disponibilité en boutique...", "Calcul de l'itinéraire...", "Envoi de la commande...", "Notification des coursiers disponibles..."],
    bootLinesFirstLogin:["Connexion au réseau Couriers United...", "Chargement du profil pilote...", "Synchronisation des données..."],
    orderUnbuyableError:"Commande impossible : introuvable en boutique en jeu, donc non livrable —",
    navProfile:"PROFIL", profileTitle:"Profil", defaultLocTitle:"Lieu de livraison par défaut", saveDefaultLoc2:"ENREGISTRER",
    becomeCourierBtn:"DEMANDER À DEVENIR COURSIER", courierPending:"Ta candidature est en attente de validation par l'administrateur.",
    courierRejectedNote:"Ta précédente candidature n'a pas été retenue. Tu peux retenter ta chance.",
    alreadyRoleNote:"Tu fais déjà partie de l'équipage !",
    crewStatusCourier:"Tu fais déjà partie de l'équipage coursier !", crewStatusSeller:"Tu fais déjà partie de l'équipage vendeur !", crewStatusBoth:"Tu fais déjà partie de l'équipage coursier et vendeur !",
    courierAccepted:"🎉 Ta demande pour devenir coursier a été acceptée !", courierRejected:"Ta demande pour devenir coursier a été refusée.",
    courierApplications:"Candidatures Coursier", noApplications:"Aucune candidature en attente.", acceptApp:"ACCEPTER", rejectApp:"REFUSER",
    achvTitle:"Succès", achvUnlocked:"Nouveau succès débloqué :",
    achvLabels:{jawas_food:"Jawa's food", first_delivery:"Première livraison", five_deliveries:"5 livraisons", veteran:"Coursier fiable", lightning:"Rapide comme l'éclair", this_is_the_way:"This is the way", trunk_contents:"What is that in your trunk, sir?", dangerous_deliveries:"Dangerous Deliveries", raising_army:"Are you raising an army?", paperwork:"Do you have the paperwork for that?", pyrolowda:"Pyrolowda", keegabelta:"Keegabelta", stantawalla:"Stantawalla", special_delivery:"Special Delivery"},
    achvDesc:{jawas_food:"Transporte des fuses, des Cambio SRT Canister ou des Cambio-lite SRT Canister. Se valide aussi automatiquement côté vendeur.", first_delivery:"Termine ta première commande.", five_deliveries:"Termine 5 commandes.", veteran:"Termine 20 commandes.", lightning:"Marque une commande comme achetée dans les 10 minutes après l'avoir acceptée.", this_is_the_way:"Termine une commande dont l'itinéraire d'achat suggéré traverse les 3 systèmes stellaires (lieu de livraison inclus).", trunk_contents:"Transporte une Colossus Bomb ou une torpille de taille 5 ou plus.", dangerous_deliveries:"Livre une commande à Pyro.", raising_army:"Transporte 100 chargeurs ou plus (toutes armes combinées) dans une même commande.", paperwork:"Transporte plus de 2 000 000 aUEC de marchandise dans une même commande.", pyrolowda:"Termine une commande dont l'itinéraire passe par Pyro à un moment donné.", keegabelta:"Termine une commande dont l'itinéraire passe par Nyx à un moment donné.", stantawalla:"Termine une commande dont l'itinéraire passe par Stanton à un moment donné.", special_delivery:"Termine la livraison d'une vente marketplace."},
    statusLabels:{pending:"En attente d'un coursier",accepted:"Acceptée",purchased:"Marchandise achetée",in_transit:"En transit",delivered:"Livrée",cancelled:"Annulée"},
    statusShort:{pending:"Attente",accepted:"Acceptée",purchased:"Achetée",in_transit:"Transit",delivered:"Livrée"},
    orderSystem:"Système : ", orderLieu:"Lieu : ", orderTotal:"Total : ", orderCourier:"Coursier : ", orderClient:"Client : ", orderShip:"Vaisseau : ",
    clearHistory:"VIDER L'HISTORIQUE", confirmClearHistory:"Es-tu sûr de vouloir supprimer définitivement tout ton historique de commandes ?",
    shipInfoTitle:"Vaisseau livreur par défaut", lblShipClass:"Classe de transporteur (modèle)", phShipClass:"ex: Freelancer MAX, Caterpillar, Constellation Taurus",
    lblShipName:"Nom du vaisseau", phShipName:"ex: L'Étoile Vagabonde", savedShipInfo:"VAISSEAU ENREGISTRÉ !",
    craftOnlyNote:"Objet non vendu en boutique — prix à négocier directement avec un crafteur/looter.",
    craftOnlyNotice:"Cet objet n'est pas disponible en boutique. Rapproche-toi d'un crafteur ou d'un looter, le prix sera à définir avec lui.",
    courierAdTitle:"Envie de rejoindre les coursiers Couriers United ?", courierAdSub:"Livre des commandes, gagne des aUEC et débloque des succès.", courierAdBtn:"JE VEUX ME LANCER DANS LA LIVRAISON",
    sellerAdTitle:"Envie d'ouvrir ta propre boutique sur Couriers United ?", sellerAdSub:"Vends tes objets, gère ton stock et débloque des succès de vendeur.", sellerAdBtn:"JE VEUX OUVRIR MA BOUTIQUE", sellerPending:"Ta candidature est en attente de validation par l'administrateur.",
    rsiTitle:"Pseudo RSI (Handle)", rsiHint:"Permet aux autres membres de t'ajouter facilement en jeu.", phRsiHandle:"ex: Mayco_SC", savedRsi:"PSEUDO RSI ENREGISTRÉ !",
    rsiGateTitle:"IDENTIFICATION PILOTE", rsiGateHint:"Renseigne ton pseudo RSI pour accéder au site. Ça permet aux autres membres de t'ajouter facilement en jeu pour échanger et livrer.", rsiGateBtn:"VALIDER ET ACCÉDER AU SITE",
    soundNotifTitle:"Sons de notification", soundNotifHint:"Joue un petit son quand tu reçois un message ou une nouvelle course (coursiers).", soundOn:"🔊 ACTIVÉS", soundOff:"🔇 COUPÉS", soundPreviewBtn:"▶ TESTER LE SON",
    presOn:"En ligne", presOff:"Hors ligne", onlineMembersTitle:"Membres en ligne", onlineCouriersAvailTitle:"Dispo maintenant", onlineCrewAv:"Crew available", onlineCourierAv:"Courier available", onlineKCrew:"Crew", onlineKCourier:"Coursier", onlineYou:"toi", onlineIdle:"En ligne", onlineUntil:"jusqu'à {t}", onlineAlone:"Personne d'autre en ligne pour l'instant.", onlineMyAvail:"Ma dispo", onlineMsg:"Message", onlineAllMembersTitle:"En ligne", onlineNoneYet:"Personne pour le moment",
    availForDeliveryTitle:"Disponible pour livrer", availForDeliveryHint:"Affiche-toi comme disponible auprès des clients quand tu es prêt à prendre des courses.", availForDeliveryOn:"DISPONIBLE", availForDeliveryOff:"DEVENIR DISPONIBLE", dutyK:"Livraisons", dutyOn:"Disponible", dutyOff:"Indisponible", dutyHintOn:"Les clients te voient disponible. Coupe-le quand tu arrêtes de livrer.",
    rankLabels:{rookie:"Rookie", junior:"Junior", senior:"Senior", master:"Master"}, rankDeliveries:"livraisons",
    rankToNext:"Encore {n} livraison(s) avant {rank}", rankMaxed:"Rang maximum atteint !",
    lblDeadline:"Date et heure de livraison souhaitée (optionnel)", orderDeadline:"Deadline : ",
    viewMoreItems:"Voir {n} de plus", viewLessItems:"Voir moins",
    viewProfileBtn:"VOIR PROFIL", viewShopBtn:"VOIR LA BOUTIQUE", marketplaceTitle:"Marketplace personnelle", marketplaceWip:"Bientôt disponible — chaque coursier/crafteur pourra proposer ici ses objets à la vente.",
    memberSearchPh:"Rechercher un membre...", noMembersFound:"Aucun membre ne correspond à cette recherche.",
    noAchvClient:"Pas de succès coursier pour ce membre (rôle client).",
    adminActionsTitle:"Actions admin", resetAchvBtn:"RÉINITIALISER LES SUCCÈS", resetRoleBtn:"RÉINITIALISER LE RÔLE",
    confirmResetAchv:"Es-tu sûr de vouloir réinitialiser tous les succès de ce membre ?", confirmResetRole:"Es-tu sûr de vouloir remettre ce membre au rôle client (perte du rôle coursier/admin) ?",
    courierMarginLbl:"Ta marge (commission)",
    purchaseRouteTitle:"Itinéraire d'achat conseillé", routeLoading:"Calcul de l'itinéraire...", routeDeliveryStop:"LIVRAISON", routeUnresolvedNote:"Objet(s) introuvable(s) dans le catalogue UEX (à récupérer par un autre moyen) :", otherDeliveriesTitle:"Tes livraisons en cours",
    careerStatsTitle:"Statistiques de carrière", careerTotalEarned:"aUEC gagnés au total", careerTopItem:"Objet le plus transporté", careerDeliveries:"Livraisons effectuées", careerAvgMargin:"Marge moyenne / commande", careerNoData:"Pas encore de statistiques — effectue ta première livraison !",
    shipPhotoTitle:"Photo du vaisseau livreur", shipPhotoHint:"Ajoute une photo de ton vaisseau pour l'immersion — visible sur ton profil public. Format conseillé : image large en paysage, 1600 × 500 px (environ 3:1), avec ton vaisseau au centre : elle est recadrée selon l'écran (JPG, PNG ou GIF).", uploadShipPhoto:"CHOISIR UNE PHOTO", uploadingPhoto:"ENVOI EN COURS...", shipPhotoSaved:"PHOTO ENREGISTRÉE !", shipPhotoError:"Erreur lors de l'envoi de la photo.",
    emptyCtaText:"Besoin de quelque chose ? Commande maintenant !", emptyCtaBtn:"CRÉER UNE COMMANDE",
    dtClear:"EFFACER", dtConfirm:"VALIDER", dtPlaceholder:"Choisir une date et une heure",
    dtMonths:["Janvier","Février","Mars","Avril","Mai","Juin","Juillet","Août","Septembre","Octobre","Novembre","Décembre"],
    dtWeekdays:["Lun","Mar","Mer","Jeu","Ven","Sam","Dim"],
    tabDeliveries:"Accueil", tabMarketplace:"Marketplace",
    marketplaceFeedTitle:"Derniers objets en vente", marketplaceEmpty:"Aucun objet en vente pour le moment.",
    leaderboardTitle:"Boutiques de la semaine", lbWeeklySalesLbl:"Ventes cette semaine", lbWeeklyUpvotesLbl:"Upvotes cette semaine", lbMostExpensiveLbl:"Objet le plus cher vendu", lbNoDataYet:"Pas encore de données", lbSalesWord:"ventes", lbUpvotesWord:"upvotes", lbTabThis:"CETTE SEMAINE", lbTabThisS:"CETTE SEM.", lbTabLast:"SEMAINE DERNIÈRE", lbTabLastS:"DERNIÈRE", lbWkNow:"EN COURS", lbWkEnded:"TERMINÉE", lbEndsIn:"se termine dans", lbEndsInS:"FIN DANS", lbDayU:"j", lbFinal:"FINAL", lbLblSales:"Ventes", lbLblUpvotes:"Upvotes", lbLblPrice:"Objet le plus cher vendu", lbThisWeekSuf:" cette semaine", lbEmptyT:"PERSONNE ENCORE", lbEmptyOldT:"AUCUNE DONNÉE", lbEmptySales:"Sois le premier à vendre cette semaine.", lbEmptyUps:"Un upvote suffit pour ouvrir la course.", lbEmptyPrice:"Le record de la semaine est à battre.", sotdTag1:"★ SHOP", sotdTag2:"DU JOUR", sotdChange:"CHANGE DANS", sotdVisit:"VISITER LE SHOP ▸", sotdItems:"objets en vente", sotdItemsS:"objets", sotdSales:"ventes", sotdSince:"en ligne depuis", sotdBadge:"★ SHOP DU JOUR", sotdYou:"★ Ton shop est le shop du jour !",
    mktSearchPh:"Rechercher un objet…", filterBtn:"FILTRER", categoryBtn:"CATÉGORIE", categoryAll:"Toutes les catégories", categoryLbl:"Catégorie", categoryPh:"— Choisir une catégorie —", categoryRequired:"Erreur : choisis une catégorie pour cet objet.", sortNewest:"Plus récent", sortOldest:"Plus ancien", sortPriceAsc:"Prix croissant", sortPriceDesc:"Prix décroissant", mktNoResults:"Aucun objet ne correspond à ta recherche.",
    mktByLbl:"Vendu par", visitShopBtn:"VOIR LA MARKETPLACE",
    roleWords:{client:"client", courier:"coursier", admin:"admin", seller:"vendeur"},
    becomeSellerBtn:"DEMANDER À DEVENIR VENDEUR", sellerPending:"Ta candidature vendeur est en attente de validation par l'administrateur.",
    sellerRejectedNote:"Ta précédente candidature vendeur n'a pas été retenue. Tu peux retenter ta chance.",
    sellerApplications:"Candidatures Vendeur", noSellerApplications:"Aucune candidature vendeur en attente.",
    sellerAccepted:"🎉 Ta demande pour devenir vendeur a été acceptée !", sellerRejected:"Ta demande pour devenir vendeur a été refusée.",
    shopSettingsTitle:"Ma boutique", shopNameLbl:"Nom de la marketplace", phShopName:"ex: Le Comptoir de Mayco", shopThemeLbl:"Couleur de la boutique", shopCustomColorLbl:"Couleur personnalisée", shopLogoLbl:"Logo de la boutique (optionnel, GIF accepté)", uploadShopLogo:"CHOISIR UN LOGO", saveShopBtn:"ENREGISTRER LA BOUTIQUE", shopSaved:"BOUTIQUE ENREGISTRÉE !",
    shopColorNames:{solarOrange:"Solar Orange", voidTeal:"Void Teal", plasmaViolet:"Plasma Violet", nyxGreen:"Nyx Green", pyroRed:"Pyro Red", stantonBlue:"Stanton Blue", quantumWhite:"Quantum White", cometMagenta:"Comet Magenta"},
    shopSectionIdentity:"Identité", shopSectionAppearance:"Apparence", shopSectionLocation:"Localisation",
    shopLocSystemLbl:"Système", shopLocNameLbl:"Lieu (optionnel)", phShopLoc:"ex: Lorville, Area18, Theta Station...",
    shopLogoDropText:"Glisse une image ici, ou clique pour choisir un logo", shopLogoDropHint:"PNG, JPG ou GIF",
    shopPreviewTitle:"Aperçu en direct — à quoi ressemblera ta page boutique", shopPreviewNoName:"Nom de ta boutique", shopPreviewNoDesc:"La description apparaîtra ici…",
    statusPopTitle:"TON STATUT", statusPh:"ex : En vacances jusqu'au 20/10", statusHint:"Texte libre · Entrée pour enregistrer", statusClear:"EFFACER", statusSave:"ENREGISTRER", statusSet:"+ Ajouter un statut", statusSaved:"Statut mis à jour", statusErr:"Impossible d'enregistrer le statut",
    shopsDirTitle:"Tous les shops", shopsDirSearchPh:"Rechercher un shop, un vendeur, un lieu…", shopsDirEntryTxt:"Cherche, trie, trouve ton prochain vendeur.", shopsDirViewAll:"VOIR TOUS LES SHOPS ▸", shopsDirSortNewest:"LES PLUS RÉCENTS", shopsDirSortSales:"PLUS DE VENTES", shopsDirSortBp:"PLUS DE BLUEPRINTS", shopsDirSortListings:"PLUS D'ANNONCES", shopsDirSortName:"A → Z", shopsDirCount:"{n} SHOPS", shopsDirNone:"Aucun shop ne correspond.", shopsDirSales:"{n} ventes", shopsDirListings:"{n} annonces", shopsDirBp:"{n} BP",
    homeNewOrder:"+ NOUVELLE COMMANDE", unlockSales:"{n} ventes", frameLbl:"Cadre", frameNone:"Aucun", frameDrops:"Pixels qui tombent", frameOrbit:"Coins orbitaux", frameSkyline:"Vue sur la ville", frameCliff:"Falaise glacée", frameCockpit:"Poste de pilotage", frameGodray:"Lumière divine", frameCavern:"Caverne luminescente", unlockCRank:"Rang coursier : ", frameNeon:"Néon pulsé", frameShield:"Bombardement", frameNyx:"Nyx", framePyro:"Pyro", frameStanton:"Stanton", frameTrail:"Manœuvre", frameCoins:"Poignée de main", frameCrates:"Largage", frameBolts:"Éclairs", frameAmmo:"Armée", frameRoute:"Vitesse lumière", frameFlash:"Flashs", frameForge:"Forge", frameHearts:"Cœurs", frameFifteen:"Poches pleines", frameGlitch:"Glitch", frameShatter:"Éclats", unlockRank:"Rang vendeur : ", unlockCAch:"Succès coursier : ", companyTitle:"ENTREPRISE DE LIVRAISON", companyCustomize:"PERSONNALISER", companyCreate:"CRÉER MON ENTREPRISE", companyNoShop:"Donne un nom, un logo et un style à ton entreprise : ils sont partagés avec ton shop.", unlockUpvotes:"{n} upvotes", unlockAch:"Succès : ", lockedTip:"Pour débloquer : ", unlockedTip:"Condition : ", shopLinkCopied:"Lien de la boutique copié !", shopShareTitle:"Copier le lien de la boutique", loginShopHint:"Connecte-toi pour accéder à la boutique partagée.", offerCancelBtn:"ANNULER", offerCancelConfirm:"Annuler ce desired item ? L'autre joueur sera prévenu.", offerCancelConfirmCourier:"Annuler ? La course sera retirée et le coursier qui l'a prise sera prévenu.", offerCancelled:"Annulé.", cancelledDeliveryTitle:"Livraison annulée", cancelledDeliveryIntro:"Une livraison que tu avais prise a finalement été annulée :", cancelledDeliveryMsg:"Le joueur a annulé cette livraison (desired item). Elle a été retirée de ta liste.", newDesiredBtn:"+ DESIRED ITEM", createMenuOrder:"Nouvelle commande (objets en boutique)", createMenuDesired:"Poster un desired item (introuvable en boutique)",
    classicOrderNote:"COMMANDE CLASSIQUE : uniquement des objets achetables dans une boutique en jeu — le coursier les achète puis te les livre. Un objet introuvable en boutique (loot, craft, rare…) ? Poste plutôt un desired item.", classicOrderLink:"POSTER UN DESIRED ITEM ▸",
    commodityQualityNote:"Commodities : seules des commodities de qualité 500 peuvent être livrées par commande. Pour une qualité supérieure, passe par la marketplace ou poste un desired item.", commodityQualityShort:"Commodity : qualité 500 uniquement.",
    desiredIntroNote:"DESIRED ITEM : un objet que tu cherches et qui n'est PAS achetable en boutique (loot, craft, qualité supérieure…). N'importe quel joueur peut te proposer de te le fournir ; tu choisis l'offre, puis vous pouvez demander un coursier pour la livraison.", myDesiredTitle:"MES DESIRED ITEMS", noMyDesired:"Tu n'as posté aucun desired item.", postDesiredBtn:"+ POSTER", marketplaceTag:"MARKETPLACE", desiredBadge:"DESIRED ITEM", desiredDeliveryBadge:"LIVRAISON DESIRED ITEM",
    offerMarkDeliveredBtn:"MARK AS DELIVERED", offerRequestCourierBtn:"DEMANDER UN COURIER", offerCourierPending:"Coursier demandé — en attente d'un coursier.", offerCourierAssigned:"Coursier assigné :", offerDeliveredDone:"Marqué comme livré.", offerNeedLocation:"Renseigne un lieu de livraison valide (liste de lieux).", offerDeliveryFeeNote:"Frais coursier (min 50 000 aUEC) ajoutés à la commande.",
 adminRemoveBtn:"RETIRER", adminRemoveTitle:"Retirer cette commande ?", adminRemoveIntro:"La commande sera supprimée et le client verra ce message dans une fenêtre à sa prochaine connexion.", adminRemoveReasonLbl:"Message au client", adminRemoveDefaultReason:"Ta commande a été retirée car elle contient des objets qui ne sont pas achetables en boutique en jeu, ce qui ne respecte pas les conditions d'utilisation du service. Tu peux en passer une nouvelle avec des objets disponibles en boutique.", adminRemoveConfirm:"RETIRER LA COMMANDE", adminRemoveDone:"Commande retirée, le client sera prévenu.", removedOrderTitle:"Commande retirée", removedOrderIntro:"Une de tes commandes a été retirée par un administrateur :", removedOrderMsgLbl:"MESSAGE", removedOrderOk:"COMPRIS", pAccTitle:"Mon compte", pAccRole:"Rôle", pTabOverview:"APERÇU", pTabSettings:"RÉGLAGES", pTabAccount:"COMPTE", newsTag:"BETA 05", newsTxt:"Nouveau : l'overlay en jeu. Jobs, dispo crew, messagerie et carrière, sans quitter Star Citizen.", newsGo:"Découvrir l'overlay ›", newsDismiss:"MASQUER ✕", homeHello:"Salut, {name}", homeFresh:"NOUVEAUTÉS SUR LA MARKETPLACE", homeSeeAll:"TOUT VOIR ▸", homeInProgress:"En cours", homeStatOrders:"COMMANDES", homeStatDelivered:"LIVRÉES", homeStatSpent:"DÉPENSÉ (aUEC)", homeStatActive:"EN COURS", homeMore:"+{n} DE PLUS ▾", homeLess:"MOINS ▴", homeCargo:"CARGAISON",
    hmOrdersIn:"COMMANDES EN COURS ({n})", hmMostAdv:"LES PLUS AVANCÉES D'ABORD", hmViewAll:"VOIR TOUTES LES COMMANDES ▸", hmShowLess:"VOIR MOINS ▴", hmNeedElse:"Besoin d'autre chose ?", hmCtaTitle:"Besoin de quelque chose ? Commande maintenant !", hmCtaSub:"Choisis tes objets et une destination à Stanton, Nyx ou Pyro. Un coursier s'occupe du reste.", hmHow:"COMMENT ÇA MARCHE", hm1t:"Tu commandes", hm1x:"Objets et destination. Le prix est affiché avant de confirmer.", hm2t:"Un coursier achète", hm2x:"Il reçoit un itinéraire d'achat suggéré et livre ta cargaison.", hm3t:"Tu suis", hm3x:"Acheté, en transit, livré. Discute avec ton coursier à tout moment.", hmAgain:"COMMANDER À NOUVEAU", hmFullHist:"HISTORIQUE COMPLET ({n}) ▸", hmReorder:"RECOMMANDER", hmDelivered:"LIVRÉE", hmMessage:"MESSAGE", hmWaiting:"EN ATTENTE D'UN COURSIER", hmCargo:"LISTE DE LA CARGAISON", hmStDel:"LIVRÉES", hmStAct:"EN COURS", hmStDes:"OBJETS RECHERCHÉS", hmStCour:"COURSIERS EN LIGNE", hmNewOrderBtn:"CRÉER UNE COMMANDE", titleOrders:"Mes commandes", titleMkt:"Marché", titleDesired:"Objets recherchés", titleBp:"Blueprints", titleCourier:"Coursier", titleSeller:"Mon shop",
    sdTitle:"Shops", sdSub:"Tous les shops ouverts sur Couriers United. Trouve un vendeur, parcours ses annonces et ses blueprints.", sdSearchPh:"Chercher un shop par nom ou spécialité...", sdSortLbl:"TRIER", sdSortedBy:"TRIÉ PAR {x}", sdCount:"{n} SHOPS", sdNone:"Aucun shop ne correspond à ta recherche.", sdSales:"ventes", sdListings:"annonces", sdBp:"bp", sdVisit:"VISITER ▸", sdSinceWeek:"Ouvert cette semaine", sdSinceDays:"Ouvert depuis {n} jours", sdS_newest:"LES PLUS RÉCENTS", sdS_sales:"PLUS DE VENTES (TOTAL)", sdS_blueprints:"PLUS DE BLUEPRINTS", sdS_listings:"PLUS D'ANNONCES", sdS_name:"NOM DE A À Z",
    shStSales:"VENTES (TOTAL)", shStListings:"ANNONCES", shStBp:"BLUEPRINTS", shStUp:"UPVOTES",
    cTabAvail:"Commandes disponibles", cTabMine:"Mes livraisons", cTabAch:"Succès", cStDel:"LIVRÉES", cStProg:"EN COURS", cStMargin:"MARGE TOTALE", cStOpen:"COMMANDES OUVERTES", cActive:"LIVRAISON ACTIVE", cMsgClient:"MESSAGE AU CLIENT", cClient:"Client :", cDeadline:"Échéance :", cCargo:"CARGAISON", cOrderTotal:"Total de la commande", cYourMargin:"Ta marge", cRoute:"ITINÉRAIRE D'ACHAT SUGGÉRÉ", cRelease:"RELÂCHER CETTE COMMANDE", cOthers:"MES AUTRES LIVRAISONS ({n})", cClickRow:"CLIQUE SUR UNE LIGNE POUR L'ACTIVER", cAvailFor:"DISPONIBLE POUR LIVRER", cNextTransit:"MARQUER EN TRANSIT ▸", cNextPurchased:"MARQUER ACHETÉE ▸", cNextDelivered:"MARQUER LIVRÉE ▸", cWaiting:"EN ATTENTE D'UN COURSIER",
    shopTextureLbl:"Texture de fond", shopTextureNone:"Aucune", shopTextureDots:"Points", shopTextureScan:"Scanlines", shopTextureGrid:"Grille", shopTextureDiag:"Diagonales", shopTextureNoise:"Grain", shopTextureGlow:"Lueur", shopTextureStars:"Étoiles", shopTextureRays:"Faisceaux",
    viewMyShopBtn:"VOIR MA BOUTIQUE", seeMoreBtn:"VOIR PLUS →", shopOwnerLbl:"Tenue par ", shopListingsTitle:"Objets en vente",
    upvoteBtn:"UPVOTE", upvoteLoginNote:"Connecte-toi pour upvote cette boutique.", upvoteCta:"UPVOTER", cardBtnTitle:"Carte de visite", cardTitle:"CARTE DE VISITE", cardHint:"Partage ce lien : dans un salon Discord, il affiche cette carte et ouvre directement le shop.", cardCopyLink:"COPIER LE LIEN", cardDownload:"TÉLÉCHARGER L'IMAGE", cardCopyImg:"COPIER L'IMAGE", cardShare:"PARTAGER", cardImgCopied:"Image copiée !", cardNeedShop:"Crée d'abord ton shop ou ton entreprise pour avoir une carte de visite.", cardOpen:"OUVRIR LE SHOP ▸", cardClose:"FERMER", rewardFrame:"RÉCOMPENSE · CADRE", rewardFrames:"RÉCOMPENSES · CADRES", upvoteBpHint:"Craft terminé ! Un upvote met en avant le travail du vendeur :", upvMsgBp:"pour un blueprint", upvMsgRecv:"{n} a upvoté ton travail", upvMsgSent:"Tu as envoyé un upvote", upvMsgShop:"depuis ta page", upvMsgOrder:"pour une livraison", upvMsgSale:"pour une vente", upvMsgValid:"VALIDÉ", upvMsgPrev:"▲ Upvote", upvoteSellerWho:"vendeur", upvotedLbl:"UPVOTÉ", upvoteCourierTip:"Upvote ton coursier pour mettre en avant son travail", upvoteSellerHint:"Vente terminée ! Un upvote met en avant le travail du vendeur et du coursier :", upvoteDoneToast:"Livraison terminée ! Pense à upvoter ton coursier (Commander à nouveau / Historique).", pubMoreTitle:"STATS & SUCCÈS", pubNoCompany:"Ce joueur n'a ni entreprise de livraison ni shop pour le moment.", viewShopBtn:"VOIR LA BOUTIQUE →", kickerBoth:"SHOP · ENTREPRISE DE LIVRAISON",
    shopStatsTitle:"Statistiques de la boutique", shopTotalEarned:"aUEC gagnés au total", shopSalesCount:"Ventes conclues", shopItemsSold:"Objets vendus", shopCraftDelivered:"Crafts livrés", shopMostExpensive:"Objet le plus cher vendu", shopUpvotesLbl:"Upvotes reçus", shopStatsNoData:"Pas encore de ventes — ta première vente apparaîtra ici !",
    sellerAchvTitle:"Succès vendeur", viewAllAchvBtn:"VOIR TOUT", viewLessAchvBtn:"RÉDUIRE",
    sellerAchvLabels:{jawas_food:"Jawa's food", first_sale:"Première vente", first_courier_sale:"Première vente via coursier", five_sales:"5 ventes effectuées", pockets_full:"You had all that in your pockets?!", good_fences:"Good fences make good neighbors", crafter_confirmed:"Crafter confirmed", not_stolen:"It wasn't stolen, I swear !", couldnt_be_bothered:"I couldn't be bothered", your_wish:"Your wish is my command", crafterrrrr:"Crafterrrrr", made_with_love:"Made with love", better_than_wikelo:"Better than Wikelo", masta_thanks:"Masta Thanks"},
    sellerAchvDesc:{jawas_food:"Vends des fuses, des Cambio SRT Canister ou des Cambio-lite SRT Canister. Se valide aussi automatiquement côté coursier.", first_sale:"Conclus ta première vente.", first_courier_sale:"Fais livrer une vente par un coursier.", five_sales:"Conclus 5 ventes.", pockets_full:"Mets en ligne 15 annonces ou plus.", good_fences:"Valide une vente de plus de 2 000 000 aUEC en une seule fois.", crafter_confirmed:"Mets en vente un item crafté de qualité 800 ou plus.", not_stolen:"Valide la vente d'une bombe Colossus.", couldnt_be_bothered:"Mets en ligne une annonce sans photo.", your_wish:"Valide la proposition d'un client sur un de tes desired items.", crafterrrrr:"Ajoute 5 blueprints sur ta page de boutique.", made_with_love:"Ajoute 10 blueprints sur ta page de boutique.", better_than_wikelo:"Vends un item crafté de qualité 800 ou plus.", masta_thanks:"Termine la vente de 5 blueprints (craft livré au client)."},
    sellerRankLabels:{novice:"Novice", trader:"Négociant", merchant:"Marchand", tycoon:"Magnat"}, rankSales:"ventes",
    rankToNextSales:"Encore {n} vente(s) avant {rank}",
    newListingTitle:"Ajouter un objet en vente", editListingTitle:"Modifier l'annonce", listingItemLbl:"Objet", phListingItem:"ex: Laranite brute", listingDescriptionLbl:"Description détaillée (optionnel)", phListingDescription:"ex: État, provenance, détails utiles à l'acheteur...", listingPriceLbl:"Prix de vente (aUEC)", listingQtyLbl:"Quantité", listingPhotoLbl:"Photo (optionnel)", uploadListingPhoto:"CHOISIR UNE PHOTO", addListingBtn:"METTRE EN VENTE", saveListingBtn:"ENREGISTRER LES MODIFICATIONS", listingSaved:"OBJET MIS EN VENTE !", listingUpdated:"ANNONCE MISE À JOUR !", listingPhotoKeepNote:"Photo actuelle conservée si tu n'en choisis pas une nouvelle.",
    detailDescriptionLbl:"Description", detailNoDescription:"Aucune description fournie pour cette annonce.", detailEyebrowMarketplace:"ANNONCE MARKETPLACE", detailEyebrowBlueprint:"BLUEPRINT",
    deliveryAdTitle:"Besoin d'un coursier ?", deliveryAdText:"Cet objet peut t'être livré où tu veux dans l'univers via Couriers United, pour {price} de commission.",
    livePreviewTitle:"Aperçu pour les clients", livePreviewBadge:"Aperçu", livePreviewEmptyHint:"Remplis le formulaire pour voir l'aperçu…",
    tabBlueprints:"Blueprints", blueprintsCatalogTitle:"Catalogue de blueprints", blueprintsCatalogSub:"Des objets craftés sur commande par les vendeurs qui possèdent le blueprint correspondant.", blueprintsEmpty:"Aucun blueprint publié pour le moment.",
    newBlueprintTitle:"Ajouter un blueprint", editBlueprintTitle:"Modifier le blueprint", bpItemLbl:"Objet craftable", phBpItem:"ex: Casque d'armure lourde", bpDescriptionLbl:"Description (optionnel)", phBpDescription:"ex: Finition mate, craft sur mesure selon tes specs...", bpMaterialsLbl:"Ressources nécessaires", phBpMaterials:"ex: 50 Laranite, 20 Titanium, 1h de craft", bpPriceTurnkeyLbl:"Prix clé en main (aUEC)", bpPriceClientMatsLbl:"Prix si tu fournis les ressources (aUEC)", bpPriceHint:"Renseigne au moins un des deux prix. Laisse l'autre vide si tu ne proposes pas cette option.", bpPhotoLbl:"Photo (optionnel)", addBlueprintBtn:"AJOUTER AU CATALOGUE", saveBlueprintBtn:"ENREGISTRER LES MODIFICATIONS", blueprintSaved:"BLUEPRINT AJOUTÉ !", blueprintUpdated:"BLUEPRINT MIS À JOUR !", confirmDeleteBlueprint:"Supprimer ce blueprint du catalogue ?",
    shopBlueprintsTitle:"Blueprints disponibles au craft", noBlueprintsOwn:"Tu n'as encore ajouté aucun blueprint.",
    bpTurnkeyLbl:"clé en main", bpClientMatsLbl:"avec tes ressources", bpContactTurnkeyBtn:"COMMANDER CLÉ EN MAIN", bpContactMatsBtn:"COMMANDER (MES RESSOURCES)", bpContactBtn:"CONTACTER LE CRAFTER",
    bpContactPrefillTurnkey:"Salut ! Je suis intéressé par ton blueprint \"{item}\", en clé en main.", bpContactPrefillMats:"Salut ! Je suis intéressé par ton blueprint \"{item}\", je peux fournir les ressources.",
    phBpContactMsg:"ex: Salut ! Je suis intéressé par ton blueprint.", bpMsgSent:"MESSAGE ENVOYÉ !", bpRequestRecapTitle:"Demande de craft (blueprint)",
    listingStockModeLbl:"Vendre par unité (gérer un stock)", listingStockModeHint:"Le prix sera compté à l'unité et l'acheteur choisira la quantité qu'il veut. Le stock diminue automatiquement à chaque vente.", listingPriceUnitLbl:"Prix unitaire (aUEC)", listingStockLbl:"Stock disponible", perUnitSuffix:" / unité", stockLbl:"Stock :", yourQtyLbl:"Quantité souhaitée :", stockAvailableLbl:"Disponible :", stockTooLowAlert:"Erreur : il n'y a plus assez de stock disponible pour cette quantité.", invalidQtyAlert:"Erreur : quantité invalide.", qtyRequestedLbl:"Quantité :", listingModeSingleTab:"VENTE UNIQUE", listingModeStockTab:"VENTE PAR QUANTITÉ",
    listingTagsLbl:"Tags (optionnel)", tagCrafted:"CRAFTÉ", tagQ700:"700+", tagQ800:"800+", tagQ900:"900+", tagNegotiable:"NÉGOCIABLE", editListingBtn:"MODIFIER",
    requestResourcesTitle:"Poster un objet recherché", requestResourcesBtn:"OBJET RECHERCHÉ", resourceNameLbl:"Objet recherché", phResourceName:"ex: Laranite brute, casque d'armure lourde...", resourceQtyLbl:"Quantité souhaitée", resourcePriceLbl:"Prix proposé (aUEC, optionnel)", resourceNoteLbl:"Note (optionnel)", phResourceNote:"ex: Livraison sur Nyx, quantité négociable...", submitResourceRequestBtn:"PUBLIER L'ANNONCE", resourceRequestSaved:"ANNONCE PUBLIÉE !", resourcePriceNone:"Prix à négocier",
    myResourceRequestsTitle:"Objets recherchés", noResourceRequests:"Tu n'as posté aucune annonce d'objet recherché pour le moment.",
    tabResources:"Desired items", requestedResourcesTitle:"Objets recherchés par les joueurs", noOpenResourceRequests:"Aucune annonce en cours.", resourceRequestedBy:"Demandé par ",
    proposeResourceBtn:"PROPOSER DE FOURNIR", resourceOfferMsgLbl:"Message au vendeur", phResourceOfferMsg:"ex: J'en ai 50 unités disponibles, je peux livrer sur Stanton.", resourceOfferPriceLbl:"Ton prix (aUEC, optionnel)", submitResourceOfferBtn:"ENVOYER LA PROPOSITION", resourceOfferSent:"PROPOSITION ENVOYÉE !",
    myResourceOffersTitle:"Mes propositions", noResourceOffers:"Tu n'as envoyé aucune proposition pour le moment.", resourceOfferLabel:"Objet recherché :",
    shopDescLbl:"Description de la boutique (optionnel)", phShopDesc:"ex: Spécialiste minerais rares, livraison rapide sur Stanton.", shopDescMaxHint:"260 caractères max, pour garder un bel alignement avec ta photo de boutique.",
    legalTerms:"Conditions d'utilisation", legalPrivacy:"Confidentialité", legalContact:"Contact", admColMember:"Membre", admColRoles:"Rôles", admColShop:"Shop", admColSeen:"Vu", admKO:"Joueurs sur l'overlay", admKOf:"{a} actifs sur la période · {d} téléchargements depuis le site (comptés depuis le 1er déc.)", admKOsql:"lance le SQL 2026-12-01-overlay-stats.sql", admTitle:"Tableau de bord", admP7:"7 JOURS", admP30:"30 JOURS", admRefresh:"ACTUALISER", admSqlTitle:"STATISTIQUES INDISPONIBLES", admSqlTxt:"lance le fichier SQL 2026-10-16-shops-pour-tous-admin-dashboard.sql dans Supabase pour activer le tableau de bord.", admDaily:"VISITEURS PAR JOUR · 30 JOURS", admFunnel:"ENTONNOIR", admSources:"D'OÙ VIENNENT LES VISITEURS", admRecent:"DERNIERS INSCRITS", admOnP:"sur {n} j", admKMembers:"Membres", admKVisitors:"Visiteurs", admKVisitorsS:"uniques", admKLogins:"Connexions", admKLoginsS:"joueurs connectés", admKShops:"Shops", admKShopsS:"avec au moins 1 annonce", admKListings:"Annonces en ligne", admKBlueprints:"Blueprints en ligne", admKSales:"Ventes conclues", admKReq:"demandes", admKOrders:"Commandes passées", admKPending:"en attente", admKInProg:"en cours", admKDelivered:"Livraisons", admKCouriers:"Coursiers", admKCandid:"candidature(s)", admNoData:"Pas encore de données.", admVis:"visiteurs", admSign:"inscrits", admToday:"aujourd'hui", admSum30:"{v} visiteurs et {s} inscriptions sur 30 jours", admNoFunnel:"Pas encore de données : la mesure démarre dès que la nouvelle version est en ligne.", admF_visit:"Visite", admF_login_click:"Clic connexion", admF_signed_in:"Connecté", admF_listing_created:"Annonce publiée", admF_blueprint_created:"Blueprint publié", admF_inquiry_sent:"Demande envoyée", admF_order_created:"Commande passée", admFunnelHint:"Nombre de personnes différentes à chaque étape, et part des visiteurs qui l'ont atteinte.", admNoSources:"Aucune visite enregistrée sur la période.", admDirect:"Accès direct / lien inconnu", admSrcHint:"Astuce : ajoute ?utm_source=discord (ou x, spectrum…) à tes liens pour savoir quel canal ramène des joueurs.", admAgoMin:"il y a {n} min", admAgoH:"il y a {n} h", admAgoD:"il y a {n} j", admMF_all:"TOUS", admMF_new:"NOUVEAUX 7 J", admMF_shop:"AVEC SHOP", admMF_active:"ANNONCES EN LIGNE", admMF_couriers:"COURSIERS", admMF_candid:"CANDIDATS COURSIER", admMF_admins:"ADMINS", admMF_revoked:"VENTE SUSPENDUE", admJoined:"inscrit", admLastLogin:"connecté", admListingsShort:"annonces", admCandidCourier:"▲ veut devenir coursier", admRCourier:"COURSIER", admRSeller:"VENDEUR", admRSellerOff:"VENTE SUSPENDUE", admRAdmin:"ADMIN", admMore:"Plus d'actions", admCourierTip:"Donner ou retirer le rôle coursier", admSellerTip:"Suspendre ou rétablir le droit de vendre", admSeeShop:"Voir son shop", admMoreRes:"+ {n} autres membres : affine la recherche.", admConfirmCourierOff:"Retirer le rôle coursier à {n} ?", admConfirmSellerOff:"Suspendre le droit de vendre de {n} ? Ses annonces restent visibles mais il ne pourra plus en publier.", admConfirmAdminOn:"Donner les droits ADMIN à {n} ? Il aura accès à tout, y compris ce tableau de bord.", admConfirmAdminOff:"Retirer les droits admin à {n} ?", admToastCourierOn:"{n} est maintenant coursier", admToastCourierOff:"{n} n'est plus coursier", admToastSellerOn:"{n} peut de nouveau vendre", admToastSellerOff:"Vente suspendue pour {n}", admToastAdminOn:"{n} est maintenant admin", admToastAdminOff:"{n} n'est plus admin", admUpdated:"Mis à jour à {t}", admLast7:"7 derniers jours", admLast30:"30 derniers jours", admTodoApps:"Candidatures coursier à traiter", admTodoAppsS:"Ces joueurs attendent ta réponse pour livrer.", admTodoOrders:"Commandes sans coursier", admTodoOrdersS:"Des clients attendent qu'un coursier accepte leur commande.", admTodoOrdersBtn:"VOIR LES COMMANDES", admTodoNone:"Rien à traiter pour le moment.", admVsPrev:"vs avant", admK1:"Visiteurs", admK1f:"personnes différentes venues sur le site", admK2:"Nouveaux membres", admK2f:"{n} membres au total", admK3:"Ventes conclues", admK3f:"{v} échangés · {r} demandes reçues", admK4:"Livraisons terminées", admK4f:"{v} livrés · {n} commandes passées", admInsDrop:"OÙ ÇA BLOQUE", admInsDropClick:"{p} des visiteurs repartent sans cliquer sur « Se connecter ». C'est l'étape à améliorer en premier.", admInsDropLogin:"{p} de ceux qui cliquent sur « Se connecter » n'arrivent pas au bout de la connexion Discord.", admInsSrc:"MEILLEURE SOURCE", admInsSrcT:"{s} t'amène {p} des visiteurs identifiés sur la période.", admInsShops:"SHOPS ENDORMIS", admInsShopsT:"{n} shops sur {t} n'ont aucune annonce en ligne : la pub « Reprends ton shop » les relance.", admDailyT:"Visiteurs par jour", admDailyS:"30 derniers jours", admHealthT:"Santé de la marketplace", admFunnelT:"Parcours des visiteurs", admSourcesT:"D'où ils viennent", admVis30:"visiteurs sur 30 jours", admSign30:"inscriptions", admBest:"Record :", admOnPeriod:"sur la période", admNoneNew:"aucune nouvelle sur la période", admHShops:"Shops actifs", admHShopsS:"{p} % des shops ont au moins une annonce en ligne", admHListings:"Annonces en ligne", admHBlueprints:"Blueprints en ligne", admHOrders:"Commandes ouvertes", admHOrdersS:"{p} sans coursier · {c} en cours de livraison", admHCouriers:"Coursiers", admHLogins:"{n} joueurs se sont connectés sur la période", admContinue:"continuent", admStVisit:"Visitent le site", admStVisitS:"point de départ", admStClick:"Cliquent sur Connexion", admStLogged:"Se connectent", admStPct:"{p} % des visiteurs", admActListings:"annonces", admActBlueprints:"blueprints", admActInquiries:"demandes envoyées", admActOrders:"commandes", admFunnelHint2:"Nombre de personnes différentes. En rouge : l'étape où l'on perd le plus de monde.", admSrcUtm:"Lien", admSrcHint2:"Ajoute <code>?utm_source=discord</code> (ou x, spectrum…) à tes liens pour savoir quel canal ramène vraiment des joueurs.", admSearchPh:"Nom, pseudo RSI ou shop…", admSortLbl:"Trier", admSortRecent:"Inscription récente", admSortSeen:"Dernière connexion", admSortListings:"Nombre d'annonces", admSortName:"Nom (A → Z)", admMT_all:"Tous", admMT_candid:"Candidats coursier", admMT_new:"Nouveaux", admMT_active:"Vendent", admMT_shop:"Ont un shop", admMT_couriers:"Coursiers", admMT_admins:"Admins", admMT_revoked:"Vente suspendue", admBAdmin:"ADMIN", admBCourier:"COURSIER", admBPending:"VEUT ÊTRE COURSIER", admBSuspended:"VENTE SUSPENDUE", admListingsN:"{n} annonce(s) en ligne", admNoShop:"Pas de shop", admManage:"Gérer ce membre", admSwCourier:"Coursier", admSwCourierD:"Peut accepter et livrer des commandes.", admSwCourierPend:"A demandé à devenir coursier : active pour accepter.", admSwSeller:"Peut vendre", admSwSellerD:"Désactive pour suspendre ses annonces futures (abus, arnaque).", admSwAdmin:"Admin", admSwAdminD:"Accès total, dont ce tableau de bord.", admShowMore:"AFFICHER {n} DE PLUS ({t} RESTANTS)", admAgoNow:"à l'instant", admAgoMo:"il y a {n} mois", ttH1Member:"Sur le marché aujourd'hui", ttLeadMember:"Les dernières annonces des shops de joueurs. Vends un objet en deux minutes ou dis à tout le monde ce que tu cherches.", ttCtaSell:"Vendre un objet", ttCtaWant:"Poster un objet recherché", ldBackMkt:"Marketplace", ldBackBp:"Blueprints", ldOnSale:"En vente", ldCrafted:"Craft sur commande", ldShare:"PARTAGER CETTE ANNONCE", ldShareCopied:"Lien copié, colle-le sur Discord, Spectrum ou X.", ldStock:"{n} en stock, achète la quantité que tu veux", ldLot:"Lot de {n}", ldSingle:"Pièce unique", ldOwn:"C'est ton annonce. Tu la modifies depuis ton shop.", ldOwnBp:"C'est ton blueprint. Tu le modifies depuis ton shop.", ldDeliv:"Pas envie de te déplacer ? Un coursier peut te l'apporter dans Stanton, Pyro ou Nyx pour environ {c} de commission.", ldBasedIn:"Shop basé dans {s}", ldSoldBy:"Vendu par", ldSeeShop:"Voir le shop ›", ldDescT:"Description", ldHowT:"Comment se passe l'achat", ldHowBpT:"Comment se passe la commande", ldStep1:"<b>Tu envoies ta demande</b> : quantité, prix proposé si tu veux négocier.", ldStep2:"<b>Le vendeur accepte</b> et vous discutez directement dans la messagerie.", ldStep3:"<b>Rendez-vous en jeu</b> pour l'échange, ou livraison par un coursier.", ldStepBp1:"<b>Tu choisis l'option</b> : clé en main, ou avec tes propres ressources.", ldStepBp2:"<b>Le vendeur crafte l'objet</b> et te tient au courant dans la messagerie.", ldStepBp3:"<b>Rendez-vous en jeu</b> pour récupérer l'objet et payer.", ldOptReady:"Clé en main", ldOptReadyS:"Le vendeur fournit tout", ldOptMats:"Avec tes ressources", ldOptMatsS:"Tu apportes les matériaux", ldMatsT:"Ressources nécessaires", ldMoreFrom:"Aussi chez {s}", ldMoreBpFrom:"Autres blueprints de {s}", guestLoginBtn:"Se connecter", lsLater:"Continuer à regarder", lsFine:"Gratuit. On ne voit ni ton mot de passe ni tes messages Discord, seulement ton pseudo et ton avatar.", lsT_buy:"Connecte-toi pour contacter le vendeur", lsS_buy:"Un clic avec Discord et tu peux envoyer ta demande, discuter avec le vendeur et te faire livrer. Tu reviens ensuite exactement ici.", lsT_sell:"Connecte-toi pour ouvrir ton shop", lsS_sell:"Ton shop est gratuit et prêt en deux minutes. Connecte-toi avec Discord, choisis un nom, poste ta première annonce.", lsT_offer:"Connecte-toi pour proposer cet objet", lsS_offer:"Ce joueur cherche cet objet. Connecte-toi avec Discord pour lui faire une offre.", lsT_generic:"Connecte-toi avec Discord", lsS_generic:"Pour acheter, vendre, commander une livraison et discuter avec les autres joueurs. Tu reviens ensuite exactement ici.", ttH1:"Le marché des joueurs du 'verse", ttLead:"Armures craftées, blueprints, pièces de vaisseau : achète directement à d'autres joueurs, puis retrouve-les en jeu ou fais-toi livrer dans Stanton, Pyro et Nyx.", ttCtaLogin:"Se connecter avec Discord", ttCtaShop:"Ouvrir mon shop gratuitement", ttBoardT:"Arrivées sur le marché", ttLive:"en direct", ttColItem:"Objet", ttColShop:"Shop", ttColPrice:"Prix aUEC", ttFactItems:"annonces en ligne", ttFactShops:"shops actifs", ttFactSystems:"systèmes livrés", ttItem:"Objet", ttPerUnit:"/ unité", ttReady:"clé en main", ttYourMats:"avec tes ressources", ttCrafted:"Craft sur commande", ttMats:"Ressources :", ttWanted:"Recherché", ttWantedLocked:"Les objets recherchés par les joueurs sont visibles une fois connecté.", ttWantedQty:"demandé(s)", ttOffered:"proposé", ttHaveIt:"J'ai cet objet", ttBy:"Par ", loginBrowse:"VOIR LA MARKETPLACE SANS CONNEXION ▸", loginH1:"Marketplace et livraisons entre joueurs Star Citizen", loginPt1T:"Achète", loginPt1:"armures, armes, composants et objets craftés vendus par d'autres joueurs.", loginPt2T:"Vends", loginPt2:"ouvre ton shop gratuitement et propose tes blueprints sur commande.", loginPt3T:"Fais-toi livrer", loginPt3:"par un coursier n'importe où dans Stanton, Pyro et Nyx.", qHeroK:"Livraisons entre joueurs · Stanton · Pyro · Nyx", qHeroA:"Tu commandes.", qHeroB:"On saute.", shNewK:"BIENVENUE DANS TON SHOP", shNewT:"Donne-lui un nom et une couleur", shNewS:"Ton shop est déjà ouvert. Personnalise-le (nom, logo, couleur, lieu), puis poste ta première annonce : elle apparaîtra tout de suite sur la marketplace.", shNewCta:"PERSONNALISER ▸", shAdClose:"Masquer", shAdOpenK:"OUVERT À TOUS · GRATUIT", shAdOpenT:"Ouvre ton shop sur Couriers United", shAdOpenS:"Vends tes objets craftés, tes blueprints et tes surplus à toute la communauté. Ton shop est prêt en deux minutes, sans demande à faire.", shAdOpenCta:"OUVRIR MON SHOP ▸", shAdResumeK:"TON SHOP T'ATTEND", shAdResumeT:"{shop} est vide pour l'instant", shAdResumeS:"Les joueurs passent devant sans rien trouver. Une annonce suffit pour revenir dans le fil des nouveautés et dans le classement de la semaine.", shAdResumeCta:"POSTER UNE ANNONCE ▸", shNudgeK:"RAPPEL VENDEUR", shNudgeT:"Ça fait {n} jours sans nouvelle annonce", shNudgeS:"Ta dernière annonce date du {date}. Une nouveauté te remet en haut du fil et te redonne une chance dans le classement de la semaine.", shNudgeEmptyK:"SHOP VIDE", shNudgeEmptyT:"Ton shop n'a aucune annonce en ligne", shNudgeEmptyS:"Les visiteurs ne voient rien à acheter. Ajoute une annonce ou un blueprint pour réapparaître sur la marketplace.", shNudgeCta:"NOUVELLE ANNONCE ▸", photoTip:"Les annonces avec photo sont affichées en premier et se vendent mieux.", cropModalTitle:"Recadrer la photo", cropZoomLbl:"Zoom", cropDragHint:"Fais glisser l'image pour la repositionner.", cropConfirmBtn:"VALIDER LE RECADRAGE", photoReady:"Photo prête ✓", gifTooBig:"GIF trop lourd (1 Mo maximum) : réduis sa taille ou le nombre d'images, ou choisis une image fixe.", admPhT:"Photos trop lourdes", admPhS:"{n} photos en ligne pèsent {mb} Mo et sont retéléchargées par chaque visiteur. Optimiser les ramène à ~200 Ko chacune, sans changer leur cadrage.", admPhBtn:"OPTIMISER", admRdT:"Radios à valider", admRdS:"Écoute les morceaux, vérifie la pochette et le nom, puis valide ou refuse avec un motif (le joueur est prévenu).", admRdBtn:"ÉCOUTER", admRdLive:"Radios des joueurs à l'antenne : {n} · gérer", admPhRun:"OPTIMISATION {i}/{n}…", admPhDone:"{n} photos optimisées · {mb} Mo économisés", admPhGif:"Logos GIF animés laissés tels quels : {n} ({mb} Mo). Seul leur propriétaire peut les remplacer.",
    myListingsTitle:"Mes annonces", noListings:"Tu n'as encore aucune annonce.", deleteListingBtn:"SUPPRIMER", confirmDeleteListing:"Supprimer cette annonce définitivement ?",
    requestDeliveryBtn:"DEMANDER UNE LIVRAISON", requestDeliveryTitle:"Demander une livraison coursier", buyerHandleLbl:"Pseudo RSI de l'acheteur (optionnel)", phBuyerHandle:"ex: Mayco_SC", deliveryRequested:"LIVRAISON DEMANDÉE !", cancelRequest:"ANNULER", confirmDeliveryBtn:"CONFIRMER LA DEMANDE",
    marketplaceDeliveryBadge:"LIVRAISON MARKETPLACE", marketplaceDeliveryNote:"Livraison Marketplace : l'objet part de chez un VENDEUR pour être livré à un client, contrairement aux commandes classiques (client → coursier).",
    sellerFrom:"Vendeur : ", buyerTo:"Acheteur : ", shopPageEmpty:"Cette boutique ne propose aucun objet pour le moment.", noShopYet:"Ce vendeur n'a pas encore configuré sa boutique.", noShopYetOwner:"Tu n'as pas encore configuré ta boutique. Clique sur l'icône d'édition pour commencer.",
    imInterested:"JE SUIS INTÉRESSÉ(E)", inquiryMsgLbl:"Message au vendeur (prix ok, contre-offre, etc.)", phInquiryMsg:"ex: Ok pour le prix, je peux passer ce soir vers 20h.",
    deliveryMethodLbl:"Mode de livraison souhaité", deliveryMethodCourier:"Livraison par un coursier", deliveryMethodPickup:"Je viens le chercher sur place",
    sendInquiryBtn:"ENVOYER LA DEMANDE", inquirySent:"DEMANDE ENVOYÉE !",
    myInquiriesTitle:"Mes demandes", noInquiries:"Tu n'as envoyé aucune demande pour le moment.",
    receivedInquiriesTitle:"Propositions reçues", noReceivedInquiries:"Aucune proposition reçue pour le moment.",
    sellerMktHistoryLabel:"Historique des ventes", sellerMktHistoryEmpty:"Aucune vente terminée pour le moment.",
    messagesTitle:"Messagerie", msgNoConversations:"Aucun message pour le moment.",
    msgNewConversation:"Nouvelle conversation. Écris le premier message !", msgComposePh:"Écris un message…", msgSendBtn:"Envoyer", msgYouPrefix:"Toi : ",
    sendMessageBtn:"ENVOYER UN MESSAGE",
    msgKindInqReceived:"Offre marketplace reçue", msgKindInqSent:"Demande marketplace envoyée",
    msgKindOfferReceived:"Offre reçue sur ton objet recherché", msgKindOfferSent:"Proposition envoyée pour un objet recherché",
    msgKindBpReqReceived:"Demande de craft reçue", msgKindBpReqSent:"Demande de craft envoyée",
    markCraftCompletedBtn:"MARQUER LE CRAFT TERMINÉ",
    inquiryStatus:{pending:"En attente", accepted:"Acceptée", rejected:"Refusée", completed:"Terminée", countered:"Contre-offre", cancelled:"Annulée"},
    confirmCancelInquiry:"Annuler cette demande ? Le vendeur en sera informé.",
    orderAlreadyTaken:"Trop tard, un autre coursier vient de prendre cette commande.",
    orderAccepted:"Commande acceptée !",
    acceptInquiryBtn:"ACCEPTER", rejectInquiryBtn:"REFUSER",
    yourOfferLbl:"Ta proposition (aUEC, optionnel) :", listingPriceLbl:"Prix :", offerFrom:"→ proposition de l'acheteur :", counterFrom:"→ contre-offre du vendeur :",
    counterBtn:"CONTRE-OFFRE", sendCounterBtn:"ENVOYER", counterPricePh:"Nouveau prix",
    acceptCounterBtn:"ACCEPTER LA CONTRE-OFFRE", rejectCounterBtn:"REFUSER", waitingBuyerResponse:"En attente de la réponse de l'acheteur à ta contre-offre.",
    mktHistoryLabel:"Historique des achats", mktHistoryEmpty:"Aucun achat terminé pour le moment.",
    offerModalTotalLbl:"Total estimé :", courierSurchargeNote:"Une livraison par coursier ajoute 15% au prix (au moins 50 000 aUEC garantis au coursier).",
    pickupByDefaultNote:"La remise en main propre est proposée par défaut. Si besoin, le vendeur pourra ensuite faire appel à un coursier directement dans la conversation (des frais de livraison s'ajoutent alors au prix).",
    markPickedUpBtn:"MARQUER COMME RÉCUPÉRÉ", handToCourierBtn:"REMETTRE À UN COURSIER",
    inquiryAcceptedNotif:"🎉 Le vendeur a accepté ta demande !", inquiryRejectedNotif:"Le vendeur a refusé ta demande.",
    inquiryFrom:"De la part de : ", inquiryDeliveryVia:"Via : ", pickupDoneNote:"Objet récupéré en main propre.",
    waitingCourierHandoff:"En attente que le vendeur remette l'objet à un coursier.",
    assignedCourierLbl:"Coursier assigné :",
    buyerRequestDeliveryBtn:"DEMANDER UNE LIVRAISON PAR COURSIER", buyerDeliveryRequestedNote:"Livraison par coursier demandée — en attente de la réponse du vendeur.", sellerDeliveryWantedNote:"🚚 Le client souhaite une livraison par coursier.",
    bootLogin:["COURIERS UNITED — AUTHENTIFICATION","VÉRIFICATION IDENTITÉ DISCORD.......OK","CHARGEMENT DU PROFIL................OK"],
    bootClient:["CHARGEMENT MODULE CLIENT.SYS.........OK","SYNCHRONISATION DES COMMANDES........OK"],
    bootCourier:["CHARGEMENT MODULE COURSIER.SYS.......OK","VÉRIFICATION BADGE D'ACCÈS...........OK"],
    bootAdmin:["CHARGEMENT MODULE ADMIN.SYS...........OK","ACCÈS PRIVILÈGES ADMINISTRATEUR.......OK"]
  },
  en: {
    tagline:"Inter-system deliveries · Stanton · Nyx · Pyro", logout:"LOG OUT",
    loginTitle:"Terminal Access", loginSub:"Sign in with Discord to reach your dashboard.", loginBtn:"SIGN IN WITH DISCORD",
    languageLabel:"Language", themeLabel:"Theme", adminViewLabel:"View", navAdmin:"MANAGE", navClient:"CLIENT", navCourier:"COURIER", navSeller:"SELLER",
    dashClient:"My orders", dashCourier:"Courier Area", dashAdmin:"Manage", dashSeller:"Seller Area",
    createOrder:"CREATE", back:"< BACK", newOrder:"New order",
    lblSystem:"Delivery system", lblLieu:"Exact delivery location", comboNone:"No known location matches", phLieu:"e.g. People's Service Station Theta, Orison...", invalidLocationAlert:"Please choose a valid delivery location from the list (station, outpost or city).", noItemsAlert:"Add at least one item to the order before sending it.",
    saveDefaultLoc:"Save as default location", savedDefaultLoc:"DEFAULT LOCATION SAVED!",
    rsiRequiredNote:"Please fill in your RSI handle below before accessing the rest of the site.",
    lblItems:"Requested items", uexHint:"Tip: type a commodity, weapon, armor or ship component name to auto-fill its lowest UEX price (still editable).",
    addItem:"ADD AN ITEM", itemNamePh:"Item name", itemPricePh:"Unit price",
    brutLbl:"Gross total price", commLbl:"Commission (travel + risk premium, 15% + 50,000 aUEC guaranteed)", totalLbl:"TOTAL DUE",
    sendBtn:"SEND ORDER", historyLabel:"History", noCurrentOrders:"No orders in progress.", noHistory:"No delivered orders yet.",
    cancelBtn:"CANCEL", confirmCancel:"Are you sure you want to cancel this order?",
    cancelLockedNote:"Cancellation unavailable: the courier already purchased the items.",
    releaseOrderBtn:"RELEASE TO POOL", confirmReleaseOrder:"Put this order back in the pending pool? Another courier will be able to take it.",
    notCourier:"Your account doesn't have courier access yet. Contact the admin to be added.",
    notSeller:"Your seller access was suspended by an admin. Reach out to the team on Discord if you think this is a mistake.",
    tabPending:"PENDING", tabMine:"ASSIGNED", noAvailable:"No orders available right now.", noDeliveries:"No deliveries in progress.",
    accept:"ACCEPT", markPurchased:"MARK PURCHASED", markTransit:"MARK IN TRANSIT", markDelivered:"MARK DELIVERED",
    members:"Members", uexCredit:"Item data by", uexDisclaimer:"unofficial fan project, indicative prices", footer:"Couriers United · Risk included in the commission · Payment on delivery",
    legalNote:"Unofficial community project, not affiliated with CIG. Star Citizen® and Cloud Imperium® are trademarks of Cloud Imperium Rights LLC.",
    discordCtaText:"Join our community on Discord", discordCtaBtn:"JOIN US ON DISCORD",
    msgClearBtn:"CLEAR", confirmClearConversation:"Clear this conversation? Items still awaiting a response will stay visible.", msgThreadCleared:"Conversation cleared. New exchanges will show up here.",
    clearMsgModalTitle:"Clear this conversation?", clearMsgModalWarning:"Every message in this conversation will permanently disappear from your view, including anything still awaiting a response. This cannot be undone.", confirmClearBtn:"CLEAR",
    dangerZoneTitle:"Danger zone", resetProgressionBtn:"RESET PROGRESSION",
    resetProgressionNote:"Resets, for ALL members: stats, ranks, unlocked achievements and delivery/sales history. Irreversible action.",
    confirmResetProgression:"Are you sure? This will permanently erase ALL stats, ranks, achievements and delivery/sales history for ALL members.",
    confirmResetProgression2:"Final confirmation: this action cannot be undone. Continue?",
    progressionReset:"Progression reset.",
    confirmResetMember:"Reset all progression for {name}? Stats, ranks, unlocked achievements and delivery/sales history will be permanently erased.",
    toastSent:"ORDER SENT!", toastUpdated:"UPDATED!",
    bootTitle:"Processing request", bootError:"ERROR", bootCloseBtn:"CLOSE",
    bootLinesListing:["Connecting to market relay...", "Validating listing...", "Sending data to server...", "Publishing listing..."],
    bootLinesBlueprint:["Connecting to crafting catalog...", "Validating blueprint...", "Sending data...", "Publishing blueprint..."],
    bootLinesResource:["Connecting to supply network...", "Validating request...", "Sending listing...", "Publishing desired item..."],
    bootLinesOrder:["Connecting to delivery network...", "Checking shop availability...", "Calculating route...", "Sending order...", "Notifying available couriers..."],
    bootLinesFirstLogin:["Connecting to the Couriers United network...", "Loading pilot profile...", "Syncing data..."],
    orderUnbuyableError:"Order blocked: not found in any in-game shop, so it can't be delivered —",
    navProfile:"PROFILE", profileTitle:"Profile", defaultLocTitle:"Default delivery location", saveDefaultLoc2:"SAVE",
    becomeCourierBtn:"REQUEST TO BECOME A COURIER", courierPending:"Your application is pending admin review.",
    courierRejectedNote:"Your previous application wasn't accepted. You can try again.",
    alreadyRoleNote:"You're already part of the crew!",
    crewStatusCourier:"You're already part of the courier crew!", crewStatusSeller:"You're already part of the seller crew!", crewStatusBoth:"You're already part of the courier and seller crew!",
    courierAccepted:"🎉 Your courier application was accepted!", courierRejected:"Your courier application was rejected.",
    courierApplications:"Courier Applications", noApplications:"No pending applications.", acceptApp:"ACCEPT", rejectApp:"REJECT",
    achvTitle:"Achievements", achvUnlocked:"New achievement unlocked:",
    achvLabels:{jawas_food:"Jawa's food", first_delivery:"First delivery", five_deliveries:"5 deliveries", veteran:"Reliable courier", lightning:"Lightning fast", this_is_the_way:"This is the way", trunk_contents:"What is that in your trunk, sir?", dangerous_deliveries:"Dangerous Deliveries", raising_army:"Are you raising an army?", paperwork:"Do you have the paperwork for that?", pyrolowda:"Pyrolowda", keegabelta:"Keegabelta", stantawalla:"Stantawalla", special_delivery:"Special Delivery"},
    achvDesc:{jawas_food:"Carry fuses, Cambio SRT Canisters or Cambio-lite SRT Canisters. Also unlocks automatically on the seller side.", first_delivery:"Complete your first order.", five_deliveries:"Complete 5 orders.", veteran:"Complete 20 orders.", lightning:"Mark an order as purchased within 10 minutes of accepting it.", this_is_the_way:"Complete an order whose suggested shopping route passes through all 3 star systems (delivery location included).", trunk_contents:"Carry a Colossus Bomb or a size 5+ torpedo.", dangerous_deliveries:"Deliver an order to Pyro.", raising_army:"Carry 100+ magazines (any weapons combined) in a single order.", paperwork:"Carry over 2,000,000 aUEC worth of goods in a single order.", pyrolowda:"Complete an order whose route passes through Pyro at any point.", keegabelta:"Complete an order whose route passes through Nyx at any point.", stantawalla:"Complete an order whose route passes through Stanton at any point.", special_delivery:"Complete the delivery of a marketplace sale."},
    statusLabels:{pending:"Waiting for a courier",accepted:"Accepted",purchased:"Purchased",in_transit:"In transit",delivered:"Delivered",cancelled:"Cancelled"},
    statusShort:{pending:"Waiting",accepted:"Accepted",purchased:"Purchased",in_transit:"Transit",delivered:"Delivered"},
    orderSystem:"System: ", orderLieu:"Location: ", orderTotal:"Total: ", orderCourier:"Courier: ", orderClient:"Client: ", orderShip:"Ship: ",
    clearHistory:"CLEAR HISTORY", confirmClearHistory:"Are you sure you want to permanently delete your entire order history?",
    shipInfoTitle:"Default delivery ship", lblShipClass:"Transporter class (model)", phShipClass:"e.g. Freelancer MAX, Caterpillar, Constellation Taurus",
    lblShipName:"Ship name", phShipName:"e.g. The Wandering Star", savedShipInfo:"SHIP SAVED!",
    craftOnlyNote:"Not sold in shops — price to negotiate directly with a crafter/looter.",
    craftOnlyNotice:"This item isn't available in shops. Reach out to a crafter or a looter — the price will need to be set with them directly.",
    courierAdTitle:"Want to join the Couriers United couriers?", courierAdSub:"Deliver orders, earn aUEC and unlock achievements.", courierAdBtn:"I WANT TO START DELIVERING",
    sellerAdTitle:"Want to open your own shop on Couriers United?", sellerAdSub:"Sell your items, manage your stock and unlock seller achievements.", sellerAdBtn:"I WANT TO OPEN MY SHOP", sellerPending:"Your application is pending admin review.",
    rsiTitle:"RSI Handle", rsiHint:"Lets other members add you easily in-game.", phRsiHandle:"e.g. Mayco_SC", savedRsi:"RSI HANDLE SAVED!",
    rsiGateTitle:"PILOT IDENTIFICATION", rsiGateHint:"Enter your RSI handle to access the site. It lets other members add you easily in-game for trading and deliveries.", rsiGateBtn:"CONFIRM AND ENTER THE SITE",
    soundNotifTitle:"Notification sounds", soundNotifHint:"Plays a short sound when you get a message or a new order (couriers).", soundOn:"🔊 ON", soundOff:"🔇 OFF", soundPreviewBtn:"▶ TEST SOUND",
    presOn:"Online", presOff:"Offline", onlineMembersTitle:"Online members", onlineCouriersAvailTitle:"Available now", onlineCrewAv:"Crew available", onlineCourierAv:"Courier available", onlineKCrew:"Crew", onlineKCourier:"Courier", onlineYou:"you", onlineIdle:"Online", onlineUntil:"until {t}", onlineAlone:"Nobody else online right now.", onlineMyAvail:"My availability", onlineMsg:"Message", onlineAllMembersTitle:"Online", onlineNoneYet:"No one right now",
    availForDeliveryTitle:"Available for delivery", availForDeliveryHint:"Show clients you're ready to take on deliveries right now.", availForDeliveryOn:"AVAILABLE", availForDeliveryOff:"BECOME AVAILABLE", dutyK:"Deliveries", dutyOn:"Available", dutyOff:"Unavailable", dutyHintOn:"Customers see you as available. Switch it off when you stop delivering.",
    rankLabels:{rookie:"Rookie", junior:"Junior", senior:"Senior", master:"Master"}, rankDeliveries:"deliveries",
    rankToNext:"{n} more deliveries to reach {rank}", rankMaxed:"Maximum rank reached!",
    lblDeadline:"Desired delivery date & time (optional)", orderDeadline:"Deadline: ",
    viewMoreItems:"View {n} more", viewLessItems:"View less",
    viewProfileBtn:"VIEW PROFILE", viewShopBtn:"VIEW SHOP", marketplaceTitle:"Personal marketplace", marketplaceWip:"Coming soon — every courier/crafter will be able to list their own items for sale here.",
    memberSearchPh:"Search for a member...", noMembersFound:"No member matches this search.",
    noAchvClient:"No courier achievements for this member (client role).",
    adminActionsTitle:"Admin actions", resetAchvBtn:"RESET ACHIEVEMENTS", resetRoleBtn:"RESET ROLE",
    confirmResetAchv:"Are you sure you want to reset all of this member's achievements?", confirmResetRole:"Are you sure you want to set this member back to the client role (removing courier/admin access)?",
    courierMarginLbl:"Your margin (commission)",
    purchaseRouteTitle:"Suggested shopping route", routeLoading:"Computing route...", routeDeliveryStop:"DELIVERY", routeUnresolvedNote:"Item(s) not found in the UEX catalog (source another way):", otherDeliveriesTitle:"Your ongoing deliveries",
    careerStatsTitle:"Career stats", careerTotalEarned:"Total aUEC earned", careerTopItem:"Most transported item", careerDeliveries:"Deliveries completed", careerAvgMargin:"Avg margin / delivery", careerNoData:"No stats yet — complete your first delivery!",
    shipPhotoTitle:"Delivery ship photo", shipPhotoHint:"Add a photo of your ship for immersion — visible on your public profile. Recommended: a wide landscape image, 1600 × 500 px (about 3:1), with your ship centered: it is cropped to fit the screen (JPG, PNG or GIF).", uploadShipPhoto:"CHOOSE A PHOTO", uploadingPhoto:"UPLOADING...", shipPhotoSaved:"PHOTO SAVED!", shipPhotoError:"Error uploading photo.",
    emptyCtaText:"Need something? Order now!", emptyCtaBtn:"CREATE AN ORDER",
    dtClear:"CLEAR", dtConfirm:"CONFIRM", dtPlaceholder:"Choose a date & time",
    dtMonths:["January","February","March","April","May","June","July","August","September","October","November","December"],
    dtWeekdays:["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],
    tabDeliveries:"Home", tabMarketplace:"Marketplace",
    marketplaceFeedTitle:"Latest items for sale", marketplaceEmpty:"No items for sale right now.",
    leaderboardTitle:"Shops of the week", lbWeeklySalesLbl:"Sales this week", lbWeeklyUpvotesLbl:"Upvotes this week", lbMostExpensiveLbl:"Most expensive item sold", lbNoDataYet:"No data yet", lbSalesWord:"sales", lbUpvotesWord:"upvotes", lbTabThis:"THIS WEEK", lbTabThisS:"THIS WEEK", lbTabLast:"LAST WEEK", lbTabLastS:"LAST WEEK", lbWkNow:"LIVE", lbWkEnded:"ENDED", lbEndsIn:"ends in", lbEndsInS:"ENDS IN", lbDayU:"d", lbFinal:"FINAL", lbLblSales:"Sales", lbLblUpvotes:"Upvotes", lbLblPrice:"Most expensive item sold", lbThisWeekSuf:" this week", lbEmptyT:"NOBODY YET", lbEmptyOldT:"NO DATA", lbEmptySales:"Be the first to sell this week.", lbEmptyUps:"One upvote is enough to start the race.", lbEmptyPrice:"This week's record is up for grabs.", sotdTag1:"★ SHOP", sotdTag2:"OF THE DAY", sotdChange:"CHANGES IN", sotdVisit:"VISIT THE SHOP ▸", sotdItems:"items for sale", sotdItemsS:"items", sotdSales:"sales", sotdSince:"online since", sotdBadge:"★ SHOP OF THE DAY", sotdYou:"★ Your shop is the shop of the day!",
    mktSearchPh:"Search for an item…", filterBtn:"FILTER", categoryBtn:"CATEGORY", categoryAll:"All categories", categoryLbl:"Category", categoryPh:"— Choose a category —", categoryRequired:"Error: please choose a category for this item.", sortNewest:"Newest first", sortOldest:"Oldest first", sortPriceAsc:"Price: low to high", sortPriceDesc:"Price: high to low", mktNoResults:"No items match your search.",
    mktByLbl:"Sold by", visitShopBtn:"VIEW MARKETPLACE",
    roleWords:{client:"client", courier:"courier", admin:"admin", seller:"seller"},
    becomeSellerBtn:"REQUEST TO BECOME A SELLER", sellerPending:"Your seller application is pending admin review.",
    sellerRejectedNote:"Your previous seller application wasn't accepted. You can try again.",
    sellerApplications:"Seller Applications", noSellerApplications:"No pending seller applications.",
    sellerAccepted:"🎉 Your seller application was accepted!", sellerRejected:"Your seller application was rejected.",
    shopSettingsTitle:"My shop", shopNameLbl:"Marketplace name", phShopName:"e.g. Mayco's Trading Post", shopThemeLbl:"Shop color", shopCustomColorLbl:"Custom color", shopLogoLbl:"Shop logo (optional, GIF accepted)", uploadShopLogo:"CHOOSE A LOGO", saveShopBtn:"SAVE SHOP", shopSaved:"SHOP SAVED!",
    shopColorNames:{solarOrange:"Solar Orange", voidTeal:"Void Teal", plasmaViolet:"Plasma Violet", nyxGreen:"Nyx Green", pyroRed:"Pyro Red", stantonBlue:"Stanton Blue", quantumWhite:"Quantum White", cometMagenta:"Comet Magenta"},
    shopSectionIdentity:"Identity", shopSectionAppearance:"Appearance", shopSectionLocation:"Location",
    shopLocSystemLbl:"System", shopLocNameLbl:"Location (optional)", phShopLoc:"e.g. Lorville, Area18, Theta Station...",
    shopLogoDropText:"Drop an image here, or click to choose a logo", shopLogoDropHint:"PNG, JPG or GIF",
    shopPreviewTitle:"Live preview — what your shop page will look like", shopPreviewNoName:"Your shop name", shopPreviewNoDesc:"Your description will show up here…",
    statusPopTitle:"YOUR STATUS", statusPh:"e.g. On vacation until Oct 20", statusHint:"Free text · Enter to save", statusClear:"CLEAR", statusSave:"SAVE", statusSet:"+ Set a status", statusSaved:"Status updated", statusErr:"Could not save the status",
    shopsDirTitle:"All shops", shopsDirSearchPh:"Search a shop, a seller, a location…", shopsDirEntryTxt:"Search them, sort them, find your next seller.", shopsDirViewAll:"VIEW ALL SHOPS ▸", shopsDirSortNewest:"NEWEST", shopsDirSortSales:"MOST SALES", shopsDirSortBp:"MOST BLUEPRINTS", shopsDirSortListings:"MOST LISTINGS", shopsDirSortName:"A → Z", shopsDirCount:"{n} SHOPS", shopsDirNone:"No shop matches.", shopsDirSales:"{n} sales", shopsDirListings:"{n} listings", shopsDirBp:"{n} BP",
    homeNewOrder:"+ NEW ORDER", unlockSales:"{n} sales", frameLbl:"Frame", frameNone:"None", frameDrops:"Falling pixels", frameOrbit:"Orbiting corners", frameSkyline:"City window", frameCliff:"Frozen cliff", frameCockpit:"Cockpit view", frameGodray:"Heaven's light", frameCavern:"Glowing cavern", unlockCRank:"Courier rank: ", frameNeon:"Pulsing neon", frameShield:"Bombardment", frameNyx:"Nyx", framePyro:"Pyro", frameStanton:"Stanton", frameTrail:"Maneuver", frameCoins:"Handshake", frameCrates:"Airdrop", frameBolts:"Lightning", frameAmmo:"Army", frameRoute:"Lightspeed", frameFlash:"Flashes", frameForge:"Forge", frameHearts:"Hearts", frameFifteen:"Full pockets", frameGlitch:"Glitch", frameShatter:"Shattered", unlockRank:"Seller rank: ", unlockCAch:"Courier achievement: ", companyTitle:"DELIVERY COMPANY", companyCustomize:"CUSTOMIZE", companyCreate:"CREATE MY COMPANY", companyNoShop:"Give your company a name, a logo and a style: they are shared with your shop.", unlockUpvotes:"{n} upvotes", unlockAch:"Achievement: ", lockedTip:"To unlock: ", unlockedTip:"Requirement: ", shopLinkCopied:"Shop link copied!", shopShareTitle:"Copy shop link", loginShopHint:"Sign in to open the shared shop.", offerCancelBtn:"CANCEL", offerCancelConfirm:"Cancel this desired item? The other player will be notified.", offerCancelConfirmCourier:"Cancel? The delivery will be removed and the courier who took it will be notified.", offerCancelled:"Cancelled.", cancelledDeliveryTitle:"Delivery cancelled", cancelledDeliveryIntro:"A delivery you had taken was finally cancelled:", cancelledDeliveryMsg:"The player cancelled this delivery (desired item). It has been removed from your list.", newDesiredBtn:"+ DESIRED ITEM", createMenuOrder:"New order (shop items)", createMenuDesired:"Post a desired item (not sold in shops)",
    classicOrderNote:"CLASSIC ORDER: only items you can buy in an in-game shop — the courier buys them and delivers them to you. Item not sold in shops (loot, crafted, rare…)? Post a desired item instead.", classicOrderLink:"POST A DESIRED ITEM ▸",
    commodityQualityNote:"Commodities: only quality 500 commodities can be delivered through an order. For a higher quality, use the marketplace or post a desired item.", commodityQualityShort:"Commodity: quality 500 only.",
    desiredIntroNote:"DESIRED ITEM: something you're looking for that is NOT sold in shops (loot, crafted, higher quality…). Any player can offer to supply it; you pick an offer, then you can request a courier for the delivery.", myDesiredTitle:"MY DESIRED ITEMS", noMyDesired:"You haven't posted any desired item.", postDesiredBtn:"+ POST", marketplaceTag:"MARKETPLACE", desiredBadge:"DESIRED ITEM", desiredDeliveryBadge:"DESIRED ITEM DELIVERY",
    offerMarkDeliveredBtn:"MARK AS DELIVERED", offerRequestCourierBtn:"REQUEST A COURIER", offerCourierPending:"Courier requested — waiting for a courier.", offerCourierAssigned:"Courier assigned:", offerDeliveredDone:"Marked as delivered.", offerNeedLocation:"Enter a valid delivery location (from the list).", offerDeliveryFeeNote:"Courier fee (min 50,000 aUEC) added to the order.",
 adminRemoveBtn:"REMOVE", adminRemoveTitle:"Remove this order?", adminRemoveIntro:"The order will be deleted and the client will see this message in a pop-up the next time they log in.", adminRemoveReasonLbl:"Message to the client", adminRemoveDefaultReason:"Your order was removed because it contains items that can't be bought in in-game shops, which doesn't comply with the service's terms of use. You can place a new one with items available in shops.", adminRemoveConfirm:"REMOVE ORDER", adminRemoveDone:"Order removed, the client will be notified.", removedOrderTitle:"Order removed", removedOrderIntro:"One of your orders was removed by an administrator:", removedOrderMsgLbl:"MESSAGE", removedOrderOk:"GOT IT", pAccTitle:"My account", pAccRole:"Role", pTabOverview:"OVERVIEW", pTabSettings:"SETTINGS", pTabAccount:"ACCOUNT", newsTag:"BETA 05", newsTxt:"New: the in-game overlay. Jobs, crew availability, messages and career, without leaving Star Citizen.", newsGo:"Discover the overlay ›", newsDismiss:"DISMISS ✕", homeHello:"Hello, {name}", homeFresh:"FRESH ON THE MARKETPLACE", homeSeeAll:"SEE ALL ▸", homeInProgress:"In progress", homeStatOrders:"ORDERS", homeStatDelivered:"DELIVERED", homeStatSpent:"SPENT (aUEC)", homeStatActive:"IN PROGRESS", homeMore:"+{n} MORE ▾", homeLess:"LESS ▴", homeCargo:"CARGO",
    hmOrdersIn:"ORDERS IN PROGRESS ({n})", hmMostAdv:"MOST ADVANCED FIRST", hmViewAll:"VIEW ALL ORDERS ▸", hmShowLess:"SHOW LESS ▴", hmNeedElse:"Need something else?", hmCtaTitle:"Need something? Order now!", hmCtaSub:"Pick your items, choose a destination in Stanton, Nyx or Pyro. A courier takes it from there.", hmHow:"HOW IT WORKS", hm1t:"You order", hm1x:"Items and destination. The price is shown before you confirm.", hm2t:"A courier buys", hm2x:"He gets a suggested shopping route and ships your cargo.", hm3t:"You track it", hm3x:"Bought, in transit, delivered. Chat with your courier any time.", hmAgain:"ORDER AGAIN", hmFullHist:"FULL HISTORY ({n}) ▸", hmReorder:"REORDER", hmDelivered:"DELIVERED", hmMessage:"MESSAGE", hmWaiting:"WAITING FOR A COURIER", hmCargo:"FULL CARGO LIST", hmStDel:"DELIVERED", hmStAct:"IN PROGRESS", hmStDes:"DESIRED ITEMS", hmStCour:"COURIERS ONLINE", hmNewOrderBtn:"CREATE AN ORDER", titleOrders:"My orders", titleMkt:"Market", titleDesired:"Desired items", titleBp:"Blueprints", titleCourier:"Courier", titleSeller:"My shop",
    sdTitle:"Shops", sdSub:"Every shop open on Couriers United. Find a seller, browse their listings and blueprints.", sdSearchPh:"Search a shop by name or specialty...", sdSortLbl:"SORT", sdSortedBy:"SORTED BY {x}", sdCount:"{n} SHOPS", sdNone:"No shop matches your search.", sdSales:"sales", sdListings:"listings", sdBp:"bp", sdVisit:"VISIT ▸", sdSinceWeek:"Opened this week", sdSinceDays:"Open for {n} days", sdS_newest:"NEWEST", sdS_sales:"MOST SALES (ALL TIME)", sdS_blueprints:"MOST BLUEPRINTS", sdS_listings:"MOST LISTINGS", sdS_name:"NAME A TO Z",
    shStSales:"SALES (ALL TIME)", shStListings:"LISTINGS", shStBp:"BLUEPRINTS", shStUp:"UPVOTES",
    cTabAvail:"Available orders", cTabMine:"My deliveries", cTabAch:"Achievements", cStDel:"DELIVERED", cStProg:"IN PROGRESS", cStMargin:"TOTAL MARGIN", cStOpen:"OPEN ORDERS", cActive:"ACTIVE DELIVERY", cMsgClient:"MESSAGE CLIENT", cClient:"Client:", cDeadline:"Deadline:", cCargo:"CARGO", cOrderTotal:"Order total", cYourMargin:"Your margin", cRoute:"SUGGESTED SHOPPING ROUTE", cRelease:"RELEASE THIS ORDER", cOthers:"MY OTHER DELIVERIES ({n})", cClickRow:"CLICK A ROW TO MAKE IT ACTIVE", cAvailFor:"AVAILABLE FOR DELIVERY", cNextTransit:"MARK AS IN TRANSIT ▸", cNextPurchased:"MARK AS PURCHASED ▸", cNextDelivered:"MARK AS DELIVERED ▸", cWaiting:"WAITING FOR A COURIER",
    shopTextureLbl:"Background texture", shopTextureNone:"None", shopTextureDots:"Dots", shopTextureScan:"Scanlines", shopTextureGrid:"Grid", shopTextureDiag:"Diagonal", shopTextureNoise:"Grain", shopTextureGlow:"Glow", shopTextureStars:"Stars", shopTextureRays:"Rays",
    viewMyShopBtn:"VIEW MY SHOP", seeMoreBtn:"SEE MORE →", shopOwnerLbl:"Run by ", shopListingsTitle:"Items for sale",
    upvoteBtn:"UPVOTE", upvoteLoginNote:"Log in to upvote this shop.", upvoteCta:"UPVOTE", cardBtnTitle:"Business card", cardTitle:"BUSINESS CARD", cardHint:"Share this link: in a Discord channel it shows this card and opens the shop directly.", cardCopyLink:"COPY LINK", cardDownload:"DOWNLOAD IMAGE", cardCopyImg:"COPY IMAGE", cardShare:"SHARE", cardImgCopied:"Image copied!", cardNeedShop:"Create your shop or company first to get a business card.", cardOpen:"OPEN SHOP ▸", cardClose:"CLOSE", rewardFrame:"REWARD · FRAME", rewardFrames:"REWARDS · FRAMES", upvoteBpHint:"Craft complete! An upvote highlights the seller's work:", upvMsgBp:"for a blueprint", upvMsgRecv:"{n} upvoted your work", upvMsgSent:"You sent an upvote", upvMsgShop:"from your page", upvMsgOrder:"for a delivery", upvMsgSale:"for a sale", upvMsgValid:"VALIDATED", upvMsgPrev:"▲ Upvote", upvoteSellerWho:"seller", upvotedLbl:"UPVOTED", upvoteCourierTip:"Upvote your courier to highlight their work", upvoteSellerHint:"Sale complete! An upvote highlights the seller's and courier's work:", upvoteDoneToast:"Delivery complete! Remember to upvote your courier (Order again / History).", pubMoreTitle:"STATS & ACHIEVEMENTS", pubNoCompany:"This player has no delivery company or shop yet.", viewShopBtn:"VIEW THE SHOP →", kickerBoth:"SHOP · DELIVERY COMPANY",
    shopStatsTitle:"Shop stats", shopTotalEarned:"Total aUEC earned", shopSalesCount:"Sales closed", shopItemsSold:"Items sold", shopCraftDelivered:"Crafts delivered", shopMostExpensive:"Most expensive item sold", shopUpvotesLbl:"Upvotes received", shopStatsNoData:"No sales yet — your first sale will show up here!",
    sellerAchvTitle:"Seller achievements", viewAllAchvBtn:"VIEW ALL", viewLessAchvBtn:"COLLAPSE",
    sellerAchvLabels:{jawas_food:"Jawa's food", first_sale:"First sale", first_courier_sale:"First sale via courier", five_sales:"5 sales made", pockets_full:"You had all that in your pockets?!", good_fences:"Good fences make good neighbors", crafter_confirmed:"Crafter confirmed", not_stolen:"It wasn't stolen, I swear !", couldnt_be_bothered:"I couldn't be bothered", your_wish:"Your wish is my command", crafterrrrr:"Crafterrrrr", made_with_love:"Made with love", better_than_wikelo:"Better than Wikelo", masta_thanks:"Masta Thanks"},
    sellerAchvDesc:{jawas_food:"Sell fuses, Cambio SRT Canisters or Cambio-lite SRT Canisters. Also unlocks automatically on the courier side.", first_sale:"Close your first sale.", first_courier_sale:"Have a sale delivered by a courier.", five_sales:"Close 5 sales.", pockets_full:"List 15 or more items for sale.", good_fences:"Close a single sale worth more than 2,000,000 aUEC.", crafter_confirmed:"List a crafted item with quality 800 or higher.", not_stolen:"Complete the sale of a Colossus bomb.", couldnt_be_bothered:"List an item with no photo.", your_wish:"Accept a client's offer on one of your desired items.", crafterrrrr:"Add 5 blueprints to your shop page.", made_with_love:"Add 10 blueprints to your shop page.", better_than_wikelo:"Sell a crafted item with quality 800 or higher.", masta_thanks:"Complete the sale of 5 blueprints (craft delivered to the client)."},
    sellerRankLabels:{novice:"Novice", trader:"Trader", merchant:"Merchant", tycoon:"Tycoon"}, rankSales:"sales",
    rankToNextSales:"{n} more sale(s) to reach {rank}",
    newListingTitle:"List an item for sale", editListingTitle:"Edit listing", listingItemLbl:"Item", phListingItem:"e.g. Raw Laranite", listingDescriptionLbl:"Detailed description (optional)", phListingDescription:"e.g. Condition, origin, useful details for the buyer...", listingPriceLbl:"Sale price (aUEC)", listingQtyLbl:"Quantity", listingPhotoLbl:"Photo (optional)", uploadListingPhoto:"CHOOSE A PHOTO", addListingBtn:"LIST FOR SALE", saveListingBtn:"SAVE CHANGES", listingSaved:"ITEM LISTED!", listingUpdated:"LISTING UPDATED!", listingPhotoKeepNote:"Current photo kept unless you choose a new one.",
    detailDescriptionLbl:"Description", detailNoDescription:"No description provided for this listing.", detailEyebrowMarketplace:"MARKETPLACE LISTING", detailEyebrowBlueprint:"BLUEPRINT",
    deliveryAdTitle:"Need a courier?", deliveryAdText:"This item can be delivered anywhere in the verse via Couriers United, for {price} commission.",
    livePreviewTitle:"Preview for clients", livePreviewBadge:"Preview", livePreviewEmptyHint:"Fill in the form to see the preview…",
    tabBlueprints:"Blueprints", blueprintsCatalogTitle:"Blueprints catalog", blueprintsCatalogSub:"Items crafted to order by sellers who own the matching blueprint.", blueprintsEmpty:"No blueprints published yet.",
    newBlueprintTitle:"Add a blueprint", editBlueprintTitle:"Edit blueprint", bpItemLbl:"Craftable item", phBpItem:"e.g. Heavy armor helmet", bpDescriptionLbl:"Description (optional)", phBpDescription:"e.g. Matte finish, custom craft to your specs...", bpMaterialsLbl:"Required materials", phBpMaterials:"e.g. 50 Laranite, 20 Titanium, 1h craft time", bpPriceTurnkeyLbl:"Ready-made price (aUEC)", bpPriceClientMatsLbl:"Price if you supply the materials (aUEC)", bpPriceHint:"Fill in at least one of the two prices. Leave the other blank if you don't offer that option.", bpPhotoLbl:"Photo (optional)", addBlueprintBtn:"ADD TO CATALOG", saveBlueprintBtn:"SAVE CHANGES", blueprintSaved:"BLUEPRINT ADDED!", blueprintUpdated:"BLUEPRINT UPDATED!", confirmDeleteBlueprint:"Remove this blueprint from the catalog?",
    shopBlueprintsTitle:"Blueprints available to craft", noBlueprintsOwn:"You haven't added any blueprint yet.",
    bpTurnkeyLbl:"ready-made", bpClientMatsLbl:"with your materials", bpContactTurnkeyBtn:"ORDER READY-MADE", bpContactMatsBtn:"ORDER (MY MATERIALS)", bpContactBtn:"CONTACT CRAFTER",
    bpContactPrefillTurnkey:"Hey! I'm interested in your \"{item}\" blueprint, ready-made.", bpContactPrefillMats:"Hey! I'm interested in your \"{item}\" blueprint, I can supply the materials.",
    phBpContactMsg:"e.g. Hey! I'm interested in your blueprint.", bpMsgSent:"MESSAGE SENT!", bpRequestRecapTitle:"Craft request (blueprint)",
    listingStockModeLbl:"Sell by unit (manage a stock)", listingStockModeHint:"The price is counted per unit and the buyer picks how many they want. Stock goes down automatically with each sale.", listingPriceUnitLbl:"Unit price (aUEC)", listingStockLbl:"Stock available", perUnitSuffix:" / unit", stockLbl:"Stock:", yourQtyLbl:"Quantity wanted:", stockAvailableLbl:"Available:", stockTooLowAlert:"Error: there isn't enough stock left for that quantity.", invalidQtyAlert:"Error: invalid quantity.", qtyRequestedLbl:"Quantity:", listingModeSingleTab:"SINGLE SALE", listingModeStockTab:"SELL BY QUANTITY",
    listingTagsLbl:"Tags (optional)", tagCrafted:"CRAFTED", tagQ700:"700+", tagQ800:"800+", tagQ900:"900+", tagNegotiable:"NEGOTIABLE", editListingBtn:"EDIT",
    requestResourcesTitle:"Post a desired item", requestResourcesBtn:"DESIRED ITEM", resourceNameLbl:"Item wanted", phResourceName:"e.g. Raw Laranite, heavy armor helmet...", resourceQtyLbl:"Quantity wanted", resourcePriceLbl:"Price offered (aUEC, optional)", resourceNoteLbl:"Note (optional)", phResourceNote:"e.g. Delivery to Nyx, quantity negotiable...", submitResourceRequestBtn:"POST AD", resourceRequestSaved:"AD POSTED!", resourcePriceNone:"Price to negotiate",
    myResourceRequestsTitle:"Desired items", noResourceRequests:"You haven't posted any desired item ad yet.",
    tabResources:"Desired items", requestedResourcesTitle:"Items players are looking for", noOpenResourceRequests:"No open desired item ads right now.", resourceRequestedBy:"Requested by ",
    proposeResourceBtn:"PROPOSE TO SUPPLY", resourceOfferMsgLbl:"Message to the seller", phResourceOfferMsg:"e.g. I have 50 units available, I can deliver to Stanton.", resourceOfferPriceLbl:"Your price (aUEC, optional)", submitResourceOfferBtn:"SEND PROPOSAL", resourceOfferSent:"PROPOSAL SENT!",
    myResourceOffersTitle:"My proposals", noResourceOffers:"You haven't sent any proposal yet.", resourceOfferLabel:"Desired item:",
    shopDescLbl:"Shop description (optional)", phShopDesc:"e.g. Rare ore specialist, fast delivery on Stanton.", shopDescMaxHint:"260 characters max, to keep a clean alignment with your shop photo.",
    legalTerms:"Terms of use", legalPrivacy:"Privacy", legalContact:"Contact", admColMember:"Member", admColRoles:"Roles", admColShop:"Shop", admColSeen:"Seen", admKO:"Overlay players", admKOf:"{a} active in the period · {d} downloads from the site (counted since Dec 1)", admKOsql:"run the SQL 2026-12-01-overlay-stats.sql", admTitle:"Dashboard", admP7:"7 DAYS", admP30:"30 DAYS", admRefresh:"REFRESH", admSqlTitle:"STATS UNAVAILABLE", admSqlTxt:"run the SQL file 2026-10-16-shops-pour-tous-admin-dashboard.sql in Supabase to enable the dashboard.", admDaily:"VISITORS PER DAY · 30 DAYS", admFunnel:"FUNNEL", admSources:"WHERE VISITORS COME FROM", admRecent:"LATEST SIGN-UPS", admOnP:"over {n} d", admKMembers:"Members", admKVisitors:"Visitors", admKVisitorsS:"unique", admKLogins:"Logins", admKLoginsS:"players logged in", admKShops:"Shops", admKShopsS:"with at least 1 listing", admKListings:"Live listings", admKBlueprints:"Live blueprints", admKSales:"Completed sales", admKReq:"requests", admKOrders:"Orders placed", admKPending:"pending", admKInProg:"in progress", admKDelivered:"Deliveries", admKCouriers:"Couriers", admKCandid:"application(s)", admNoData:"No data yet.", admVis:"visitors", admSign:"sign-ups", admToday:"today", admSum30:"{v} visitors and {s} sign-ups over 30 days", admNoFunnel:"No data yet: tracking starts as soon as the new version is live.", admF_visit:"Visit", admF_login_click:"Login click", admF_signed_in:"Logged in", admF_listing_created:"Listing posted", admF_blueprint_created:"Blueprint posted", admF_inquiry_sent:"Request sent", admF_order_created:"Order placed", admFunnelHint:"Distinct people at each step, and the share of visitors who reached it.", admNoSources:"No visits recorded over this period.", admDirect:"Direct / unknown link", admSrcHint:"Tip: add ?utm_source=discord (or x, spectrum…) to your links to see which channel brings players.", admAgoMin:"{n} min ago", admAgoH:"{n} h ago", admAgoD:"{n} d ago", admMF_all:"ALL", admMF_new:"NEW 7 D", admMF_shop:"WITH SHOP", admMF_active:"LIVE LISTINGS", admMF_couriers:"COURIERS", admMF_candid:"COURIER APPLICANTS", admMF_admins:"ADMINS", admMF_revoked:"SELLING SUSPENDED", admJoined:"joined", admLastLogin:"logged in", admListingsShort:"listings", admCandidCourier:"▲ wants to be a courier", admRCourier:"COURIER", admRSeller:"SELLER", admRSellerOff:"SELLING SUSPENDED", admRAdmin:"ADMIN", admMore:"More actions", admCourierTip:"Grant or remove the courier role", admSellerTip:"Suspend or restore selling rights", admSeeShop:"View their shop", admMoreRes:"+ {n} more members: refine your search.", admConfirmCourierOff:"Remove the courier role from {n}?", admConfirmSellerOff:"Suspend selling for {n}? Their listings stay visible but they can't post new ones.", admConfirmAdminOn:"Give ADMIN rights to {n}? They'll have access to everything, including this dashboard.", admConfirmAdminOff:"Remove admin rights from {n}?", admToastCourierOn:"{n} is now a courier", admToastCourierOff:"{n} is no longer a courier", admToastSellerOn:"{n} can sell again", admToastSellerOff:"Selling suspended for {n}", admToastAdminOn:"{n} is now an admin", admToastAdminOff:"{n} is no longer an admin", admUpdated:"Updated at {t}", admLast7:"Last 7 days", admLast30:"Last 30 days", admTodoApps:"Courier applications to review", admTodoAppsS:"These players are waiting for your answer to start delivering.", admTodoOrders:"Orders without a courier", admTodoOrdersS:"Clients are waiting for a courier to accept their order.", admTodoOrdersBtn:"SEE ORDERS", admTodoNone:"Nothing to handle right now.", admVsPrev:"vs before", admK1:"Visitors", admK1f:"different people who came to the site", admK2:"New members", admK2f:"{n} members in total", admK3:"Completed sales", admK3f:"{v} traded · {r} requests received", admK4:"Completed deliveries", admK4f:"{v} delivered · {n} orders placed", admInsDrop:"WHERE PEOPLE DROP", admInsDropClick:"{p} of visitors leave without clicking “Sign in”. That's the step to improve first.", admInsDropLogin:"{p} of people who click “Sign in” don't finish the Discord login.", admInsSrc:"TOP SOURCE", admInsSrcT:"{s} brings {p} of identified visitors over this period.", admInsShops:"SLEEPING SHOPS", admInsShopsT:"{n} out of {t} shops have no live listing: the “Your shop is waiting” ad nudges them.", admDailyT:"Visitors per day", admDailyS:"Last 30 days", admHealthT:"Marketplace health", admFunnelT:"Visitor journey", admSourcesT:"Where they come from", admVis30:"visitors over 30 days", admSign30:"sign-ups", admBest:"Best day:", admOnPeriod:"over the period", admNoneNew:"none new over the period", admHShops:"Active shops", admHShopsS:"{p}% of shops have at least one live listing", admHListings:"Live listings", admHBlueprints:"Live blueprints", admHOrders:"Open orders", admHOrdersS:"{p} without a courier · {c} being delivered", admHCouriers:"Couriers", admHLogins:"{n} players logged in over the period", admContinue:"continue", admStVisit:"Visit the site", admStVisitS:"starting point", admStClick:"Click Sign in", admStLogged:"Log in", admStPct:"{p}% of visitors", admActListings:"listings", admActBlueprints:"blueprints", admActInquiries:"requests sent", admActOrders:"orders", admFunnelHint2:"Distinct people. In red: the step where the most people drop.", admSrcUtm:"Link", admSrcHint2:"Add <code>?utm_source=discord</code> (or x, spectrum…) to your links to see which channel really brings players.", admSearchPh:"Name, RSI handle or shop…", admSortLbl:"Sort", admSortRecent:"Newest", admSortSeen:"Last login", admSortListings:"Listings", admSortName:"Name (A → Z)", admMT_all:"All", admMT_candid:"Courier applicants", admMT_new:"New", admMT_active:"Selling", admMT_shop:"Have a shop", admMT_couriers:"Couriers", admMT_admins:"Admins", admMT_revoked:"Selling suspended", admBAdmin:"ADMIN", admBCourier:"COURIER", admBPending:"WANTS TO BE A COURIER", admBSuspended:"SELLING SUSPENDED", admListingsN:"{n} live listing(s)", admNoShop:"No shop", admManage:"Manage this member", admSwCourier:"Courier", admSwCourierD:"Can accept and deliver orders.", admSwCourierPend:"Applied to become a courier: switch on to accept.", admSwSeller:"Can sell", admSwSellerD:"Switch off to block new listings (abuse, scam).", admSwAdmin:"Admin", admSwAdminD:"Full access, including this dashboard.", admShowMore:"SHOW {n} MORE ({t} LEFT)", admAgoNow:"just now", admAgoMo:"{n} mo ago", ttH1Member:"On the market today", ttLeadMember:"The latest listings from player shops. Sell an item in two minutes or tell everyone what you're looking for.", ttCtaSell:"Sell an item", ttCtaWant:"Post a wanted item", ldBackMkt:"Marketplace", ldBackBp:"Blueprints", ldOnSale:"For sale", ldCrafted:"Crafted to order", ldShare:"SHARE THIS LISTING", ldShareCopied:"Link copied: paste it on Discord, Spectrum or X.", ldStock:"{n} in stock, buy the quantity you need", ldLot:"Lot of {n}", ldSingle:"Single item", ldOwn:"This is your listing. Edit it from your shop.", ldOwnBp:"This is your blueprint. Edit it from your shop.", ldDeliv:"Don't want to travel? A courier can bring it to you in Stanton, Pyro or Nyx for about {c} in commission.", ldBasedIn:"Shop based in {s}", ldSoldBy:"Sold by", ldSeeShop:"See the shop ›", ldDescT:"Description", ldHowT:"How buying works", ldHowBpT:"How ordering works", ldStep1:"<b>Send your request</b>: quantity, and an offer if you want to negotiate.", ldStep2:"<b>The seller accepts</b> and you chat directly in messages.", ldStep3:"<b>Meet in game</b> for the trade, or get it delivered by a courier.", ldStepBp1:"<b>Pick an option</b>: ready-made, or with your own materials.", ldStepBp2:"<b>The seller crafts it</b> and keeps you posted in messages.", ldStepBp3:"<b>Meet in game</b> to collect the item and pay.", ldOptReady:"Ready-made", ldOptReadyS:"The seller provides everything", ldOptMats:"With your materials", ldOptMatsS:"You bring the materials", ldMatsT:"Materials needed", ldMoreFrom:"More from {s}", ldMoreBpFrom:"More blueprints from {s}", guestLoginBtn:"Sign in", lsLater:"Keep browsing", lsFine:"Free. We never see your password or Discord messages, only your username and avatar.", lsT_buy:"Sign in to contact the seller", lsS_buy:"One click with Discord and you can send your request, chat with the seller and get it delivered. You'll land right back here.", lsT_sell:"Sign in to open your shop", lsS_sell:"Your shop is free and ready in two minutes. Sign in with Discord, pick a name, post your first listing.", lsT_offer:"Sign in to offer this item", lsS_offer:"This player is looking for this item. Sign in with Discord to make them an offer.", lsT_generic:"Sign in with Discord", lsS_generic:"To buy, sell, order a delivery and chat with other players. You'll land right back here.", ttH1:"The players' market of the 'verse", ttLead:"Crafted armor, blueprints, ship components: buy straight from other players, then meet in game or get it delivered across Stanton, Pyro and Nyx.", ttCtaLogin:"Sign in with Discord", ttCtaShop:"Open my shop for free", ttBoardT:"Just landed on the market", ttLive:"live", ttColItem:"Item", ttColShop:"Shop", ttColPrice:"Price aUEC", ttFactItems:"live listings", ttFactShops:"active shops", ttFactSystems:"systems delivered", ttItem:"Item", ttPerUnit:"/ unit", ttReady:"ready-made", ttYourMats:"with your materials", ttCrafted:"Crafted to order", ttMats:"Materials:", ttWanted:"Wanted", ttWantedLocked:"Items wanted by players are visible once you sign in.", ttWantedQty:"wanted", ttOffered:"offered", ttHaveIt:"I have this item", ttBy:"By ", loginBrowse:"BROWSE THE MARKETPLACE WITHOUT SIGNING IN ▸", loginH1:"Star Citizen player marketplace & deliveries", loginPt1T:"Buy", loginPt1:"armor, weapons, ship components and crafted items sold by other players.", loginPt2T:"Sell", loginPt2:"open your shop for free and offer your blueprints crafted to order.", loginPt3T:"Get it delivered", loginPt3:"by a courier anywhere in Stanton, Pyro and Nyx.", qHeroK:"Player deliveries · Stanton · Pyro · Nyx", qHeroA:"You order.", qHeroB:"We jump.", shNewK:"WELCOME TO YOUR SHOP", shNewT:"Give it a name and a colour", shNewS:"Your shop is already open. Customise it (name, logo, colour, location), then post your first listing: it shows up on the marketplace right away.", shNewCta:"CUSTOMISE ▸", shAdClose:"Hide", shAdOpenK:"OPEN TO EVERYONE · FREE", shAdOpenT:"Open your shop on Couriers United", shAdOpenS:"Sell your crafted items, blueprints and spare gear to the whole community. Your shop is ready in two minutes, no application needed.", shAdOpenCta:"OPEN MY SHOP ▸", shAdResumeK:"YOUR SHOP IS WAITING", shAdResumeT:"{shop} is empty for now", shAdResumeS:"Players walk past without finding anything. One listing is enough to get back into the latest-items feed and this week's leaderboard.", shAdResumeCta:"POST A LISTING ▸", shNudgeK:"SELLER REMINDER", shNudgeT:"{n} days without a new listing", shNudgeS:"Your latest listing dates from {date}. Something new puts you back at the top of the feed and in this week's leaderboard.", shNudgeEmptyK:"EMPTY SHOP", shNudgeEmptyT:"Your shop has no live listings", shNudgeEmptyS:"Visitors have nothing to buy. Add a listing or a blueprint to show up on the marketplace again.", shNudgeCta:"NEW LISTING ▸", photoTip:"Listings with a photo are shown first and sell better.", cropModalTitle:"Crop the photo", cropZoomLbl:"Zoom", cropDragHint:"Drag the image to reposition it.", cropConfirmBtn:"CONFIRM CROP", photoReady:"Photo ready ✓", gifTooBig:"GIF too heavy (1 MB max): shrink it, cut frames, or pick a still image.", admPhT:"Photos too heavy", admPhS:"{n} live photos weigh {mb} MB and every visitor downloads them again. Optimising brings each one down to ~200 KB, same framing.", admPhBtn:"OPTIMISE", admRdT:"Radios to review", admRdS:"Listen to the tracks, check the cover and name, then approve or decline with a reason (the player is notified).", admRdBtn:"LISTEN", admRdLive:"Player radios on air: {n} · manage", admPhRun:"OPTIMISING {i}/{n}…", admPhDone:"{n} photos optimised · {mb} MB saved", admPhGif:"Animated GIF logos left as they are: {n} ({mb} MB). Only their owner can replace them.",
    myListingsTitle:"My listings", noListings:"You have no listings yet.", deleteListingBtn:"DELETE", confirmDeleteListing:"Permanently delete this listing?",
    requestDeliveryBtn:"REQUEST A DELIVERY", requestDeliveryTitle:"Request a courier delivery", buyerHandleLbl:"Buyer's RSI handle (optional)", phBuyerHandle:"e.g. Mayco_SC", deliveryRequested:"DELIVERY REQUESTED!", cancelRequest:"CANCEL", confirmDeliveryBtn:"CONFIRM REQUEST",
    marketplaceDeliveryBadge:"MARKETPLACE DELIVERY", marketplaceDeliveryNote:"Marketplace delivery: the item ships from a SELLER to a client, unlike classic orders (client → courier).",
    sellerFrom:"Seller: ", buyerTo:"Buyer: ", shopPageEmpty:"This shop has no items for sale right now.", noShopYet:"This seller hasn't set up their shop yet.", noShopYetOwner:"You haven't set up your shop yet. Click the edit icon to get started.",
    imInterested:"I'M INTERESTED", inquiryMsgLbl:"Message to the seller (price ok, counter-offer, etc.)", phInquiryMsg:"e.g. Price works for me, I can drop by around 8pm.",
    deliveryMethodLbl:"Preferred delivery method", deliveryMethodCourier:"Courier delivery", deliveryMethodPickup:"I'll pick it up myself",
    sendInquiryBtn:"SEND REQUEST", inquirySent:"REQUEST SENT!",
    myInquiriesTitle:"My requests", noInquiries:"You haven't sent any requests yet.",
    receivedInquiriesTitle:"Received offers", noReceivedInquiries:"No offers received yet.",
    sellerMktHistoryLabel:"Sales history", sellerMktHistoryEmpty:"No completed sales yet.",
    messagesTitle:"Messages", msgNoConversations:"No messages yet.",
    msgNewConversation:"New conversation. Write the first message!", msgComposePh:"Write a message…", msgSendBtn:"Send", msgYouPrefix:"You: ",
    sendMessageBtn:"SEND A MESSAGE",
    msgKindInqReceived:"Marketplace offer received", msgKindInqSent:"Marketplace request sent",
    msgKindOfferReceived:"Offer received on your desired item", msgKindOfferSent:"Proposal sent for a desired item",
    msgKindBpReqReceived:"Craft request received", msgKindBpReqSent:"Craft request sent",
    markCraftCompletedBtn:"MARK CRAFT COMPLETED",
    inquiryStatus:{pending:"Pending", accepted:"Accepted", rejected:"Rejected", completed:"Completed", countered:"Countered", cancelled:"Cancelled"},
    confirmCancelInquiry:"Cancel this request? The seller will be notified.",
    orderAlreadyTaken:"Too late, another courier just took this order.",
    orderAccepted:"Order accepted!",
    acceptInquiryBtn:"ACCEPT", rejectInquiryBtn:"REJECT",
    yourOfferLbl:"Your offer (aUEC, optional):", listingPriceLbl:"Price:", offerFrom:"→ buyer's offer:", counterFrom:"→ seller's counter-offer:",
    counterBtn:"COUNTER-OFFER", sendCounterBtn:"SEND", counterPricePh:"New price",
    acceptCounterBtn:"ACCEPT COUNTER-OFFER", rejectCounterBtn:"REJECT", waitingBuyerResponse:"Waiting for the buyer's response to your counter-offer.",
    mktHistoryLabel:"Purchase history", mktHistoryEmpty:"No completed purchases yet.",
    offerModalTotalLbl:"Estimated total:", courierSurchargeNote:"A courier delivery adds 15% to the price (at least 50,000 aUEC guaranteed to the courier).",
    pickupByDefaultNote:"In-person pickup is used by default. If needed, the seller can then request a courier directly from the conversation (delivery fees are added to the price at that point).",
    markPickedUpBtn:"MARK AS PICKED UP", handToCourierBtn:"HAND TO A COURIER",
    inquiryAcceptedNotif:"🎉 The seller accepted your request!", inquiryRejectedNotif:"The seller rejected your request.",
    inquiryFrom:"From: ", inquiryDeliveryVia:"Via: ", pickupDoneNote:"Item picked up in person.",
    waitingCourierHandoff:"Waiting for the seller to hand the item to a courier.",
    assignedCourierLbl:"Assigned courier:",
    buyerRequestDeliveryBtn:"REQUEST A COURIER DELIVERY", buyerDeliveryRequestedNote:"Courier delivery requested — waiting on the seller's response.", sellerDeliveryWantedNote:"🚚 The buyer would like a courier delivery.",
    bootLogin:["COURIERS UNITED — AUTHENTICATION","CHECKING DISCORD IDENTITY...........OK","LOADING PROFILE.....................OK"],
    bootClient:["LOADING MODULE CLIENT.SYS............OK","SYNCING ORDERS.......................OK"],
    bootCourier:["LOADING MODULE COURIER.SYS...........OK","CHECKING ACCESS BADGE................OK"],
    bootAdmin:["LOADING MODULE ADMIN.SYS.............OK","ADMIN PRIVILEGES GRANTED.............OK"]
  }
};
let LANG = 'en';

function applyLang(){
  const d = T[LANG];
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = d[el.dataset.i18n]; });
  document.querySelectorAll('[data-i18n-ph]').forEach(el => { el.placeholder = d[el.dataset.i18nPh]; });
  document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = d[el.dataset.i18nTitle]; });
  document.querySelectorAll('.item-row').forEach(row => {
    row.querySelector('.name input').placeholder = d.itemNamePh;
    row.querySelector('.prix input').placeholder = d.itemPricePh;
    const note = row.querySelector('.craft-note'); if(note) note.textContent = d.craftOnlyNote;
  });
  ['lang-fr','lang-en','panel-lang-fr','panel-lang-en'].forEach(id => {
    const el = $(id); if(!el) return;
    const isFr = id.endsWith('fr');
    el.classList.toggle('active', LANG === (isFr ? 'fr' : 'en'));
  });
  document.documentElement.lang = LANG;
  if(session) updatePageTitle();
  syncDiscordCtaWidth();
  updateSoundToggleBtn();
  refreshCategorySelects(); updateCatBtn('mkt'); updateCatBtn('bp');
}
function setLang(l){ LANG = l; try{ localStorage.setItem('su-lang', l); }catch(e){} applyLang(); try{ renderCourierAvailToggle(); }catch(e){} }
// Aligne la largeur de l'encart Discord sur celle du texte du footer (qui change de longueur selon
// la langue et se recentre naturellement grâce à son display:table). Recalculé aussi au redimensionnement.
function syncDiscordCtaWidth(){
  requestAnimationFrame(() => {
    const footer = document.querySelector('footer');
    const cta = document.querySelector('.discord-cta');
    if(!footer || !cta) return;
    const w = footer.getBoundingClientRect().width;
    if(w > 0) cta.style.width = w + 'px';
  });
}
window.addEventListener('resize', () => { clearTimeout(window.__discordCtaResizeT); window.__discordCtaResizeT = setTimeout(syncDiscordCtaWidth, 150); });

// --- NOTIFICATIONS (pastilles) ---
async function pushNotification(userId, category, refId){
  if(!userId) return;
  try{ await sb.from('notifications').insert({ user_id:userId, category, ref_id: refId||null }); }catch(e){}
}
async function notifyAllCouriers(refId){
  try{
    const { data: couriers } = await sb.from('profiles').select('id').eq('is_courier', true);
    if(couriers && couriers.length){
      await sb.from('notifications').insert(couriers.map(c => ({ user_id:c.id, category:'courier_pending', ref_id: refId||null })));
    }
  }catch(e){}
}
async function notifyAllAdmins(category, refId){
  try{
    const { data: admins } = await sb.from('profiles').select('id').eq('role', 'admin');
    if(admins && admins.length){
      await sb.from('notifications').insert(admins.map(a => ({ user_id:a.id, category, ref_id: refId||null })));
    }
  }catch(e){}
}
async function notifyAllUsersOfResourceRequest(refId, excludeUserId){
  try{
    const { data: users } = await sb.from('profiles').select('id');
    const targets = (users||[]).filter(u => u.id !== excludeUserId);
    if(targets.length){
      await sb.from('notifications').insert(targets.map(u => ({ user_id:u.id, category:'client_resources', ref_id: refId||null })));
    }
  }catch(e){}
}
async function notifyAllUsersOfNewListing(refId, excludeUserId){
  try{
    const { data: users } = await sb.from('profiles').select('id');
    const targets = (users||[]).filter(u => u.id !== excludeUserId);
    if(targets.length){
      await sb.from('notifications').insert(targets.map(u => ({ user_id:u.id, category:'client_new_listing', ref_id: refId||null })));
    }
  }catch(e){}
}
async function getUnreadCount(category){
  if(!session) return 0;
  const { count } = await sb.from('notifications').select('id',{count:'exact',head:true}).eq('user_id',session.user.id).eq('category',category).eq('read',false);
  return count||0;
}
async function markCategoryRead(category){
  if(!session) return;
  await sb.from('notifications').update({read:true}).eq('user_id',session.user.id).eq('category',category).eq('read',false);
  refreshNotifBadges();
}
function toggleDot(id, show){ const el = $(id); if(el) el.classList.toggle('show', !!show); }
// --- MESSAGERIE : pastilles par message (mêmes principes que markListingSeen, mais génériques à toute catégorie) ---
// rempli par refreshNotifBadges : une entrée par catégorie qui s'affiche dans la messagerie
const MSG_CATS = ['direct_message','client_marketplace','seller_marketplace','client_resource_offer','seller_resource_offer','client_blueprint_request','seller_blueprint_request'];
const msgUnreadSets = {}; MSG_CATS.forEach(c => { msgUnreadSets[c] = new Set(); });
// Notifications de messagerie dont le message ou la demande n'existe plus (supprimé, bloqué…) : plus rien à ouvrir,
// donc la pastille resterait allumée pour toujours. On les marque lues, sauf les toutes récentes (le message peut encore arriver).
async function cleanupStaleMsgNotifs(knownIds){
  try{
    const limit = new Date(Date.now() - 5*60000).toISOString();
    const { data, error } = await sb.from('notifications').select('id,ref_id').eq('user_id',session.user.id).in('category',MSG_CATS).eq('read',false).lt('created_at',limit);
    if(error) return;
    const stale = (data||[]).filter(n => !n.ref_id || !knownIds.has(n.ref_id)).map(n => n.id);
    if(!stale.length) return;
    await sb.from('notifications').update({read:true}).in('id', stale);
    refreshNotifBadges();
  }catch(e){}
}
async function loadMsgUnreadSet(category){
  if(!session) return new Set();
  const { data } = await sb.from('notifications').select('ref_id').eq('user_id',session.user.id).eq('category',category).eq('read',false).not('ref_id','is',null);
  return new Set((data||[]).map(n=>n.ref_id));
}
// Toutes les pastilles de la messagerie en UNE requête (avant : une requête + son preflight OPTIONS par catégorie,
// soit 14 appels à chaque rafraîchissement de la messagerie — gros poste des logs Supabase)
async function loadMsgUnreadSets(categories){
  if(!session) return new Set();
  const { data } = await sb.from('notifications').select('ref_id').eq('user_id',session.user.id).in('category',categories).eq('read',false).not('ref_id','is',null);
  return new Set((data||[]).map(n=>n.ref_id));
}
async function markMsgSeen(category, refId, cardEl){
  const dot = cardEl.querySelector('.new-order-dot');
  if(dot) dot.remove();
  if(msgUnreadSets[category]) msgUnreadSets[category].delete(refId);
  try{ await sb.from('notifications').update({read:true}).eq('user_id',session.user.id).eq('category',category).eq('ref_id',refId).eq('read',false); }catch(e){}
  refreshNotifBadges();
}
async function refreshNotifBadges(){
  if(!session || !profile) return;
  const isSeller = profile.is_seller || profile.role==='admin';
  const isAdmin = profile.role==='admin';
  // Avant : 11 requêtes séparées (une par catégorie via getUnreadCount), chacune avec son propre preflight
  // OPTIONS — jusqu'à 22 appels HTTP à CHAQUE notification reçue en temps réel (déclenché pour tout le monde
  // de façon répétée, ça fait gonfler énormément le volume de logs côté Supabase). Remplacé par UNE seule
  // requête qui récupère toutes les notifications non lues de l'utilisateur, et on compte par catégorie
  // localement en JS (gratuit, pas de requête réseau en plus).
  const { data: unreadRows, error: unreadErr } = await sb.from('notifications').select('category,ref_id').eq('user_id',session.user.id).eq('read',false);
  if(unreadErr) return;   // coupure réseau : on garde les pastilles telles quelles au lieu de tout éteindre
  const cnt = {}, fresh = { client_new_listing:new Set(), client_resources:new Set() };
  MSG_CATS.forEach(c => msgUnreadSets[c].clear());
  (unreadRows||[]).forEach(r => {
    cnt[r.category] = (cnt[r.category]||0) + 1;
    if(r.ref_id && msgUnreadSets[r.category]) msgUnreadSets[r.category].add(r.ref_id);
    if(r.ref_id && fresh[r.category]) fresh[r.category].add(r.ref_id);
  });
  // partagé avec le titre de l'onglet (cu-notify.js) et la pastille Jobs (cu-jobs.js) : pas de requête en plus
  window.CU_UNREAD = { at:Date.now(), cnt, fresh };
  const sellerCnt = isSeller ? (cnt['seller_marketplace']||0) : 0;
  // Pas de garde-fou "isSeller" ici (contrairement à seller_marketplace ci-dessus) : la pastille par
  // conversation dans la messagerie (loadMsgUnreadSet) ne filtre déjà pas selon ce flag, donc si on le
  // fait ici la pastille principale peut rester éteinte alors que celle de la conversation s'allume —
  // c'était exactement le bug rapporté (notif visible dans la conversation, absente sur la bulle).
  const resOfferCnt = cnt['seller_resource_offer']||0;
  const bpReqSellerCnt = cnt['seller_blueprint_request']||0;
  const mktCnt = cnt['client_marketplace']||0;
  const clientResOfferCnt = cnt['client_resource_offer']||0;
  const bpReqClientCnt = cnt['client_blueprint_request']||0;
  const newListingCnt = cnt['client_new_listing']||0;
  const ordCnt = cnt['client_orders']||0;
  const courierCnt = (profile.is_courier || profile.role==='admin') ? (cnt['courier_pending']||0) : 0;
  const resCnt = cnt['client_resources']||0;
  const courierAppCnt = isAdmin ? (cnt['admin_courier_app']||0) : 0;
  const sellerAppCnt = isAdmin ? (cnt['admin_seller_app']||0) : 0;
  const dmCnt = cnt['direct_message']||0;
  const sellerTotal = sellerCnt + resOfferCnt + bpReqSellerCnt;
  const clientMsgTotal = mktCnt + clientResOfferCnt + bpReqClientCnt;
  const adminAppTotal = courierAppCnt + sellerAppCnt;
  toggleDot('dotNavSeller', sellerTotal>0);
  toggleDot('dotNavClient', (clientMsgTotal+newListingCnt+ordCnt+resCnt)>0);
  toggleDot('dotNavAdmin', adminAppTotal>0);
  toggleDot('dotTabMarketplace', newListingCnt>0);
  toggleDot('dotTabDeliveries', ordCnt>0);
  toggleDot('dotTabPending', courierCnt>0);
  toggleDot('dotTabResources', resCnt>0);
  toggleDot('dotMessagesMain', (clientMsgTotal+sellerTotal+dmCnt)>0);
}

const COLORS = ['orange','vert','bleu','violet','blanc','jaune'];
function applyColor(c){
  document.documentElement.setAttribute('data-color', c);
  document.querySelectorAll('.swatch').forEach(s => s.classList.toggle('active', s.dataset.c === c));
  try{ localStorage.setItem('su-color', c); }catch(e){}
}
(function initTheme(){
  const picker = $('themePicker');
  COLORS.forEach(c => {
    const b = document.createElement('button'); b.className='swatch'; b.dataset.c=c; b.title=c; b.type='button';
    b.addEventListener('click', () => applyColor(c)); picker.appendChild(b);
  });
  let saved='orange'; try{ saved = localStorage.getItem('su-color')||'orange'; }catch(e){}
  applyColor(saved);
  let savedLang='en'; try{ savedLang = localStorage.getItem('su-lang')||'en'; }catch(e){}
  LANG = savedLang;
})();

function toggleSettings(){ $('settingsPanel').hidden = !$('settingsPanel').hidden; updateSoundToggleBtn(); }
document.addEventListener('click', (e) => {
  const panel = $('settingsPanel');
  if(panel.hidden) return;
  if(!panel.contains(e.target) && !e.target.closest('.avatar-gear-btn')) panel.hidden = true;
});

// Bouton "CRÉER" du vendeur (topbar) : petit menu avec les deux sous-actions.
function toggleSellerCreateMenu(){ $('sellerCreateMenu').hidden = !$('sellerCreateMenu').hidden; }
// bouton « Créer » : la page « Créer » (cu-shell.js) liste toutes les créations en tuiles, puis ouvre le parcours choisi
function toggleClientCreateMenu(){ closeClientCreateMenu(); if(window.CU) window.CU.go('create'); }
function closeClientCreateMenu(){ const m = $('clientCreateMenu'); if(m) m.hidden = true; }
document.addEventListener('click', (e) => {
  const menu = $('clientCreateMenu');
  if(!menu || menu.hidden) return;
  if(!menu.contains(e.target) && !e.target.closest('#createOrderBtn')) menu.hidden = true;
});
document.addEventListener('click', (e) => {
  const menu = $('sellerCreateMenu');
  if(!menu || menu.hidden) return;
  if(!menu.contains(e.target) && !e.target.closest('#sellerCreateWrap > button')) menu.hidden = true;
});
function openSellerCreateOption(kind){
  $('sellerCreateMenu').hidden = true;
  closeClientCreateMenu();
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  if(kind === 'listing'){
    const d = T[LANG];
    editingListingId = null;
    resetListingForm();
    const titleEl = $('listingFormTitle');
    if(titleEl){ titleEl.dataset.i18n = 'newListingTitle'; titleEl.textContent = d.newListingTitle; }
    const btnEl = $('listingSubmitLabel');
    if(btnEl){ btnEl.dataset.i18n = 'addListingBtn'; btnEl.textContent = d.addListingBtn; }
    $('view-seller-create-listing').hidden = false;
    sellerFunnel('listing');
    { const b = $('listingLivePreview'); if(b) b.dataset.had = ''; }
    ensurePreviewShopName();
    updateListingLivePreview();
  } else if(kind === 'blueprint'){
    const d = T[LANG];
    editingBlueprintId = null;
    resetBlueprintForm();
    const titleEl = $('blueprintFormTitle');
    if(titleEl){ titleEl.dataset.i18n = 'newBlueprintTitle'; titleEl.textContent = d.newBlueprintTitle; }
    const btnEl = $('blueprintSubmitLabel');
    if(btnEl){ btnEl.dataset.i18n = 'addBlueprintBtn'; btnEl.textContent = d.addBlueprintBtn; }
    $('view-seller-create-blueprint').hidden = false;
    sellerFunnel('blueprint');
    ensurePreviewShopName();
    { const b = $('blueprintLivePreview'); if(b) b.dataset.had = ''; }
    updateBlueprintLivePreview();
  } else {
    $('view-seller-create-resource').hidden = false;
    sellerFunnel('resource');
    ensurePreviewShopName();
    { const b = $('resourceLivePreview'); if(b) b.dataset.had = ''; }
    updateResourceLivePreview();
  }
}
/* créations d'annonces en étapes (CUFunnel.paginate, cu-funnel.js) : une question par écran, l'aperçu en direct reste à côté */
function fnFilled(id, ok){
  const el = $(id); if(!el) return true;
  if(ok === undefined) ok = !!String(el.value || '').trim();
  el.classList.toggle('is-err', !ok);
  if(!ok) try{ el.focus(); }catch(e){}
  return ok;
}
function fnMoney(id){ const v = parseFloat(($(id) || {}).value) || 0; return v > 0 ? Number(v).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g, ' ') + ' aUEC' : ''; }
const SELLER_FN = {
  listing:{ form:'listingForm', key:'sell', title:() => editingListingId ? { fr:'Modifier l\'annonce', en:'Edit listing' } : { fr:'Vendre un objet', en:'Sell an item' }, steps:[
    ['item', { fr:'L\'objet', en:'Item' }, { fr:'Que <span>vends</span>-tu ?', en:'What are you <span>selling</span>?' },
      () => fnFilled('listingItem') && fnFilled('listingCategory', !!ITEM_CATEGORY_BY_ID[parseInt($('listingCategory').value, 10)]), () => $('listingItem').value.trim()],
    ['price', { fr:'Prix', en:'Price' }, { fr:'À quel <span>prix</span> ?', en:'At what <span>price</span>?' }, () => fnFilled('listingPrice', (parseFloat($('listingPrice').value) || 0) > 0), () => fnMoney('listingPrice')],
    ['photo', { fr:'Photo', en:'Photo' }, { fr:'Une <span>photo</span> ?', en:'A <span>photo</span>?' }]
  ]},
  blueprint:{ form:'blueprintForm', key:'bp', title:() => editingBlueprintId ? { fr:'Modifier le blueprint', en:'Edit blueprint' } : { fr:'Proposer un blueprint', en:'Offer a blueprint' }, steps:[
    ['item', { fr:'L\'objet', en:'Item' }, { fr:'Que <span>craftes</span>-tu ?', en:'What do you <span>craft</span>?' },
      () => fnFilled('blueprintItem') && fnFilled('blueprintCategory', !!ITEM_CATEGORY_BY_ID[parseInt($('blueprintCategory').value, 10)]), () => $('blueprintItem').value.trim()],
    ['craft', { fr:'Prix', en:'Price' }, { fr:'Ressources et <span>prix</span>', en:'Materials and <span>price</span>' },
      () => fnFilled('blueprintPriceTurnkey', (parseFloat($('blueprintPriceTurnkey').value) || 0) > 0 || (parseFloat($('blueprintPriceClientMats').value) || 0) > 0), () => fnMoney('blueprintPriceTurnkey') || fnMoney('blueprintPriceClientMats')],
    ['photo', { fr:'Photo', en:'Photo' }, { fr:'Une <span>photo</span> ?', en:'A <span>photo</span>?' }]
  ]},
  order:{ form:'orderForm', key:'order', title:() => ({ fr:'Nouvelle commande', en:'New order' }), steps:[
    ['where', { fr:'Livraison', en:'Delivery' }, { fr:'Où te <span>livrer</span> ?', en:'Where should we <span>deliver</span>?' }, () => fnFilled('lieu'), () => [$('arrivee').value, $('lieu').value.trim()].filter(Boolean).join(' · ')],
    ['items', { fr:'Objets', en:'Items' }, { fr:'Que veux-tu <span>recevoir</span> ?', en:'What do you <span>want</span>?' }, null, () => { const t = $('total'); return t && !/^0\b/.test(t.textContent) ? t.textContent : ''; }]
  ]},
  resource:{ form:'resourceForm', key:'want', title:() => ({ fr:'Objet recherché', en:'Wanted item' }), steps:[
    ['what', { fr:'L\'objet', en:'Item' }, { fr:'Que <span>cherches</span>-tu ?', en:'What are you <span>looking for</span>?' }, () => fnFilled('resourceName'), () => $('resourceName').value.trim()],
    ['offer', { fr:'Ton offre', en:'Your offer' }, { fr:'Ton <span>offre</span>', en:'Your <span>offer</span>' }, null, () => fnMoney('resourcePrice')]
  ]}
};
function sellerFunnel(kind){
  const c = SELLER_FN[kind], form = $(c && c.form); if(!form || !window.CUFunnel) return;
  const page = form.closest('section');   // page pleine : la barre d'étapes couvre le formulaire et l'aperçu (comme Commerce)
  if(page && c.title){ const tt = c.title(); page.setAttribute('data-fn-fr', tt.fr); page.setAttribute('data-fn-en', tt.en); }   // titre de la barre du haut (cu-shell.js)
  const fn = window.CUFunnel.paginate(form, { lang:() => LANG, foot:form.querySelector('.ds-fn-end'), rail:page ? { host:page, before:page.querySelector('.shop-edit-layout') || form } : null,
    pre:window.CU && window.CU.createStep ? window.CU.createStep(c.key) : null,
    groups:c.steps.map(st => ({ el:form.querySelector('.ds-fn-grp[data-step="' + st[0] + '"]'), label:st[1], q:st[2], check:st[3] || null, sum:st[4] || null })) });
  if(fn){ form.querySelectorAll('.is-err').forEach(x => x.classList.remove('is-err')); fn.reset(); }
}
// aperçu en direct d'un objet recherché : la même carte que dans le marché
function updateResourceLivePreview(){
  const box = $('resourceLivePreview'); if(!box || !session) return;
  const d = T[LANG], name = $('resourceName').value.trim();
  if(!name){ box.innerHTML = `<div class="mkt-live-preview-empty">${d.livePreviewEmptyHint}</div>`; box.dataset.had = ''; return; }
  const had = box.dataset.had === '1'; box.dataset.had = '1';
  const r = { id:'preview', seller_id:session.user.id, item_name:name, quantity:parseInt($('resourceQty').value, 10) || 1,
    price:parseFloat($('resourcePrice').value) || null, note:$('resourceNote').value.trim() };
  const who = (previewSellerMap() || {})[session.user.id] || {};
  box.innerHTML = wantedCardHtml(r, { by:cardByHtml(session.user.id, who, d.ttBy) });
  disablePreviewCardInteractions(box);
  if(had) previewTick(box); else previewFx(box, true);
}

// --- MODE INVITÉ : on peut tout parcourir sans compte, la connexion n'est demandée qu'au moment d'agir ---
const LOGIN_GATED = ['openOfferModal','openResourceOfferModal','toggleShopUpvote','upvoteTarget','openMsgThreadWithUser','sendBlueprintContactMsg',
  'openCreateOrder','toggleClientCreateMenu','openSellerCreateOption','openPublicProfile','openProfile','reorderFrom','onMessagesBtnClick','toggleSettings'];
function installLoginGates(){
  LOGIN_GATED.forEach(name => {
    const fn = window[name];
    if(typeof fn !== 'function' || fn.__gated) return;
    const g = function(){ if(!session) return needLogin(name === 'openSellerCreateOption' ? 'sell' : (name.includes('Offer') || name.includes('Contact') || name.includes('Msg')) ? 'buy' : 'generic'); return fn.apply(this, arguments); };
    g.__gated = true; window[name] = g;
  });
}
function enterGuest(){
  installLoginGates();
  document.body.classList.add('is-guest');
  $('view-login').hidden = true;
  $('app').hidden = false;
  hideAllViews();
  currentView = 'client';
  if(clientTab === 'deliveries') clientTab = 'marketplace';
  ['adminViewBar','createOrderBtn','sellerCreateWrap'].forEach(id => { const e = $(id); if(e) e.hidden = true; });
  const pending = getPendingShop();
  if(pending){
    try{ sessionStorage.removeItem('cu_pending_shop'); }catch(e){}
    openSellerShop(pending);
    return;
  }
  $('view-client-dash').hidden = false;
  setClientTab(clientTab);
  const pt = $('pageTitle'); if(pt) pt.hidden = true;
}
function needLogin(kind){
  const d = T[LANG];
  const k = ['buy','sell','offer'].includes(kind) ? kind : 'generic';
  $('lsTitle').textContent = d['lsT_' + k];
  $('lsSub').textContent = d['lsS_' + k];
  // on retient où était le visiteur pour l'y ramener après la connexion Discord
  try{
    if(shopViewingSellerId && !$('view-seller-shop').hidden) sessionStorage.setItem('cu_pending_shop', shopViewingSellerId);
    sessionStorage.setItem('cu_return_tab', clientTab || 'marketplace');
    if(k === 'sell') sessionStorage.setItem('cu_return_view', 'seller');
  }catch(e){}
  trackEvent('login_prompt');
  $('loginSheet').hidden = false;
  const go = document.querySelector('#loginSheet .ls-go'); if(go) go.focus();
}
function closeLoginSheet(){ $('loginSheet').hidden = true; }
document.addEventListener('keydown', e => { if(e.key === 'Escape' && $('loginSheet') && !$('loginSheet').hidden) closeLoginSheet(); });
function restoreGuestReturn(){
  try{
    const v = sessionStorage.getItem('cu_return_view'), t = sessionStorage.getItem('cu_return_tab');
    sessionStorage.removeItem('cu_return_view'); sessionStorage.removeItem('cu_return_tab');
    if(getPendingShop()) return;
    if(v === 'seller' && availableViews().includes('seller')){ setAdminView('seller'); return; }
    if(t && t !== 'deliveries' && currentView === 'client'){ setClientTab(t); }
  }catch(e){}
}
function renderGuestHero(){
  const hero = $('guestHero'); if(!hero) return;
  const d = T[LANG];
  hero.hidden = false;
  hero.classList.toggle('member', !!session);
  if(session){
    $('ttH1').textContent = d.ttH1Member;
    $('ttLead').textContent = d.ttLeadMember;
    $('ttCta').innerHTML = `<button type="button" class="tt-btn" onclick="openSellerCreateOption('listing')">${d.ttCtaSell}</button><button type="button" class="tt-btn ghost" onclick="openSellerCreateOption('resource')">${d.ttCtaWant}</button>`;
  } else {
    $('ttH1').textContent = d.ttH1;
    $('ttLead').textContent = d.ttLead;
    $('ttCta').innerHTML = `<button type="button" class="tt-btn" onclick="needLogin('generic')">${d.ttCtaLogin}</button><button type="button" class="tt-btn ghost" onclick="needLogin('sell')">${d.ttCtaShop}</button>`;
  }
  const rows = (marketplaceFeedCache || []).slice(0, 7);
  const box = $('ttBoardRows');
  if(box){
    const first = !box.dataset.done; box.dataset.done = '1';
    box.innerHTML = rows.length ? rows.map((l, i) => {
      const s = marketplaceSellerMapCache[l.seller_id];
      return `<button type="button" class="tt-row${first ? ' flap' : ''}" style="--d:${(i * 0.09).toFixed(2)}s" onclick="openListingDetail('${l.id}')"><span>${escHtml(l.item_name)}</span><span class="s">${escHtml((s && s.shop_name) || '—')}</span><span class="p">${fmtNum(l.price)}</span></button>`;
    }).join('') : `<p class="tt-lead" style="margin:10px 0">${d.marketplaceEmpty}</p>`;
    if(first) setTimeout(() => box.querySelectorAll('.tt-row.flap').forEach(r => r.classList.remove('flap')), 1600);
  }
  const shops = new Set((marketplaceFeedCache || []).map(l => l.seller_id)).size;
  const f = $('ttFacts');
  if(f) f.innerHTML = `<li><b>${fmtNum((marketplaceFeedCache || []).length)}</b>${d.ttFactItems}</li><li><b>${fmtNum(shops)}</b>${d.ttFactShops}</li><li><b>3</b>${d.ttFactSystems}</li>`;
}
// --- MESURE D'AUDIENCE (entonnoir : visite -> connexion -> 1re action) -------------------------------------------
// Sans cookie ni donnée personnelle : un identifiant aléatoire local, et le nom du site d'où vient le visiteur.
// Respecte "Ne pas me suivre" (DNT). Échoue en silence si la table funnel_events n'existe pas encore.
function trackEvent(name, once){
  try{
    if(navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
    if(once){ const k = 'cuEv_'+name; if(sessionStorage.getItem(k)) return; sessionStorage.setItem(k, '1'); }
    let aid = null; try{ aid = localStorage.getItem('cuAid'); if(!aid){ aid = Math.random().toString(36).slice(2,12) + Date.now().toString(36); localStorage.setItem('cuAid', aid); } }catch(e){}
    let ref = null; try{ if(document.referrer){ const h = new URL(document.referrer).hostname; if(h && h !== location.hostname) ref = h.slice(0,80); } }catch(e){}
    let src = null; try{ src = new URLSearchParams(location.search).get('utm_source'); if(src) src = src.slice(0,40); }catch(e){}
    sb.from('funnel_events').insert({ event: name, anon_id: aid, user_id: (session && session.user) ? session.user.id : null, ref, src, lang: (typeof LANG !== 'undefined' ? LANG : null) }).then(() => {}, () => {});
  }catch(e){}
}
function loginDiscord(){
  trackEvent('login_click');
  const cleanRedirect = window.location.origin + window.location.pathname;
  sb.auth.signInWithOAuth({ provider:'discord', options:{ redirectTo: cleanRedirect } });
}
function doLogout(){ try{ localStorage.removeItem('su-form-state'); }catch(e){} $('settingsPanel').hidden = true; sb.auth.signOut(); }

function sweep(){ const s=$('sweep'); s.classList.remove('run'); void s.offsetWidth; s.classList.add('run'); }

// --- ROUTAGE PRINCIPAL ---
// Onglets accessibles pour ce compte : 'client' toujours, + 'courier'/'seller' selon les casquettes
// obtenues, + les 4 pour un admin (accès de test complet, quelles que soient ses propres casquettes).
function availableViews(){
  if(!profile) return ['client'];
  if(profile.role === 'admin') return ['client','courier','seller','admin'];
  const views = ['client'];
  if(profile.is_courier) views.push('courier');
  if(profile.is_seller) views.push('seller');
  return views;
}
function effectiveView(){
  if(!profile) return null;
  const views = availableViews();
  if(!views.includes(currentView)) currentView = views[0];
  return currentView;
}

function updatePageTitle(){
  if(!session){ const p0 = $('pageTitle'); if(p0) p0.hidden = true; return; }
  const v = effectiveView();
  const d = T[LANG];
  const pt = $('pageTitle');
  const ct = ({deliveries:d.titleOrders, marketplace:d.titleMkt, resources:d.titleDesired, blueprints:d.titleBp})[clientTab] || d.titleOrders;
  pt.textContent = v==='client' ? ct : v==='courier' ? d.titleCourier : v==='seller' ? d.titleSeller : d.dashAdmin;
  pt.hidden = false;
}

function routeApp(){
  trackEvent('visit', true);
  if(!session){
    removedOrdersChecked = false;
    enterGuest();
    return;
  }
  document.body.classList.remove('is-guest');
  $('view-login').hidden = true;
  $('app').hidden = false;
  hideAllViews();
  updateProfileChip();

  // Pseudo RSI obligatoire avant d'accéder à quoi que ce soit d'autre, quel que soit le rôle : plutôt que
  // de renvoyer vers la page profil, on joue l'écran de chargement façon BIOS (même famille que les envois
  // d'annonces) puis on affiche un portail dédié qui bloque tout le reste tant que le pseudo n'est pas
  // enregistré (voir runFirstLoginGateBoot / saveRsiHandleGate). rsiGateState évite de relancer l'animation
  // à chaque appel de routeApp() pendant que le portail est déjà affiché ou en cours de chargement.
  if(profile && !(profile.rsi_handle || '').trim()){
    $('adminViewBar').hidden = true;
    $('createOrderBtn').hidden = true;
    updatePageTitle();
    if(rsiGateState === 'idle'){
      rsiGateState = 'booting';
      runFirstLoginGateBoot();
    }
    return;
  }
  if(rsiGateState !== 'idle'){ rsiGateState = 'idle'; $('rsiGateOverlay').hidden = true; }
  $('profileBackBtn').hidden = false;

  const views = availableViews();
  const v = effectiveView();
  $('adminViewBar').hidden = views.length <= 1;
  document.querySelectorAll('.admin-view-btn').forEach(btn => {
    btn.hidden = !views.includes(btn.dataset.view);
    btn.classList.toggle('active', btn.dataset.view === v);
  });
  $('createOrderBtn').hidden = !(v === 'client');
  $('sellerCreateWrap').hidden = !(v === 'seller');
  updatePageTitle();

  if(v === 'client'){ $('view-client-dash').hidden = false; setClientTab(clientTab); }
  else if(v === 'courier'){ $('view-courier-dash').hidden = false; loadCourierData(); }
  else if(v === 'seller'){ openOwnSellerShop(); }
  else if(v === 'admin'){ $('view-admin-dash').hidden = false; loadAdmin(); }
  refreshNotifBadges();
  checkOrderRemovals();
}

function setAdminView(v){ currentView = v; $('settingsPanel').hidden = true; routeApp(); }

function goHome(){
  $('settingsPanel').hidden = true;
  viewingProfileId = null;
  clientTab = 'deliveries';
  currentView = 'client';
  routeApp();
}

// --- MESSAGERIE UNIFIÉE : popup sur PC, page dédiée plein écran sur mobile ---
// Les deux UI partagent les mêmes fonctions de rendu (openMsgList, openMsgThread, renderMsgThreadItems,
// submitChatMessage...), qui ciblent leurs éléments via msgEl('xxx') plutôt que $('xxx') en dur : msgScope
// vaut '' pour le popup desktop (éléments msgListView, msgThreadItems, etc.) et 'Mobile' pour la page
// dédiée (msgListViewMobile, msgThreadItemsMobile, etc.), et est mis à jour par openMessagesPanel() /
// openMobileMessages() selon lequel des deux vient d'être ouvert.
let msgScope = '';
function msgEl(base){ return $(base + msgScope); }
function isMobileMsgUI(){ return window.matchMedia('(max-width:720px)').matches; }
function onMessagesBtnClick(){
  if(isMobileMsgUI()) openMobileMessages(); else toggleMessagesPanel();
}
function openMessagesPanel(){
  msgScope = '';
  const panel = $('messagesPanel');
  $('settingsPanel').hidden = true;
  $('sellerCreateMenu') && ($('sellerCreateMenu').hidden = true);
  panel.hidden = false;
  panel.classList.remove('msg-panel-anim'); void panel.offsetWidth; panel.classList.add('msg-panel-anim');
  // Overlay (visible uniquement sur mobile via CSS) derrière la messagerie, avec sa propre petite animation.
  const overlay = $('msgOverlay');
  if(overlay){
    overlay.hidden = false;
    overlay.classList.remove('msg-overlay-anim'); void overlay.offsetWidth; overlay.classList.add('msg-overlay-anim');
  }
  openMsgList();
}
function closeMessagesPanel(){
  $('messagesPanel').hidden = true;
  const overlay = $('msgOverlay');
  if(overlay) overlay.hidden = true;
}
function toggleMessagesPanel(){
  if($('messagesPanel').hidden) openMessagesPanel(); else closeMessagesPanel();
}
document.addEventListener('click', (e) => {
  const panel = $('messagesPanel');
  if(!panel || panel.hidden) return;
  if(!panel.contains(e.target) && !e.target.closest('.messages-btn, .cu-dlg, .cu-sfm, .cu-notice')) closeMessagesPanel();
});
// Page dédiée plein écran (mobile) : remplace le popup, façon vraie app de messagerie. Masque la barre du
// haut (via la classe msg-mobile-open sur <body>, voir CSS) tant qu'on est dedans ; hideAllViews() retire
// systématiquement cette classe, donc le bouton RETOUR (comme n'importe quelle autre navigation) la fait
// toujours réapparaître proprement.
function openMobileMessages(){
  msgScope = 'Mobile';
  $('settingsPanel').hidden = true;
  $('sellerCreateMenu') && ($('sellerCreateMenu').hidden = true);
  hideAllViews();
  document.body.classList.add('msg-mobile-open');
  const page = $('view-messages-mobile');
  page.hidden = false;
  // Petite entrée "pixel steps" (voir CSS) à chaque ouverture ; on repart toujours d'un état propre (sans
  // classe de sortie résiduelle d'une fermeture précédente) pour que l'anim se rejoue à l'identique.
  page.classList.remove('msg-mobile-anim-out', 'msg-mobile-anim-in');
  void page.offsetWidth;
  page.classList.add('msg-mobile-anim-in');
  openMsgList();
}
// Quitte la page messagerie mobile vers le reste de l'appli : on laisse d'abord l'anim de sortie se jouer
// (même esprit "pixel steps" que l'entrée), puis seulement ensuite on route réellement ailleurs — sinon
// hideAllViews() masquerait la page instantanément et l'anim ne se verrait jamais.
function closeMobileMessages(){
  const page = $('view-messages-mobile');
  page.classList.remove('msg-mobile-anim-in');
  void page.offsetWidth;
  page.classList.add('msg-mobile-anim-out');
  setTimeout(routeApp, 170);
}
function openMsgList(){
  msgEl('msgListView').hidden = false;
  msgEl('msgThreadView').hidden = true;
  currentMsgThreadPartnerId = null;
  loadMsgConversations();
}
// Retour de la conversation ouverte à la liste. Sur mobile, le fil glisse hors écran avant de laisser
// place à la liste (openMsgList) ; le popup desktop (msgScope === '') garde son comportement instantané.
function closeMsgThread(){
  if(msgScope === 'Mobile'){
    const thread = $('msgThreadViewMobile');
    thread.classList.remove('msg-mobile-thread-anim-in');
    thread.classList.add('msg-mobile-thread-anim-out');
    setTimeout(() => { openMsgList(); thread.classList.remove('msg-mobile-thread-anim-out'); }, 150);
  } else {
    openMsgList();
  }
}
// Démarre (ou rouvre) un chat libre avec n'importe quel joueur, même sans demande/offre en cours —
// typiquement depuis le bouton "Envoyer un message" d'une fiche profil. Si une conversation existe déjà
// (demande, offre, ou messages précédents), on l'ouvre telle quelle ; sinon on crée un groupe vide dans le
// cache pour que le fil (et son champ de saisie) s'affiche immédiatement, prêt à recevoir le 1er message.
async function openMsgThreadWithUser(counterpartId){
  if(!counterpartId || !session) return;
  if(counterpartId === session.user.id) return;
  if(!msgConversationsCache[counterpartId]){
    msgConversationsCache[counterpartId] = { id: counterpartId, items: [], lastAt: new Date().toISOString(), unread:false };
  }
  if(isMobileMsgUI()) openMobileMessages(); else openMessagesPanel();
  await openMsgThread(counterpartId);
}
// Après l'envoi de N'IMPORTE QUELLE demande sur le site (proposition d'achat marketplace, offre de
// fourniture sur un desired item, demande de craft blueprint...), on ouvre directement la messagerie sur
// le fil concerné plutôt que de laisser l'utilisateur sans aucun retour visuel. On recharge d'abord les
// conversations depuis la base (sinon le nouvel élément qu'on vient de créer — inquiry/offer/message —
// n'est pas encore dans msgConversationsCache et le fil s'ouvrirait vide) puis on ouvre le fil.
async function openMsgThreadForNewRequest(counterpartId){
  if(!counterpartId || !session) return;
  await loadMsgConversations();
  await openMsgThreadWithUser(counterpartId);
}
async function submitChatMessage(ev){
  ev.preventDefault();
  const input = msgEl('msgComposeInput');
  const text = input ? input.value.trim() : '';
  if(!text || !currentMsgThreadPartnerId) return false;
  input.value = '';
  await sendChatMessage(currentMsgThreadPartnerId, text);
  return false;
}
async function sendChatMessage(counterpartId, text){
  if(!session || !counterpartId || !text) return;
  const { data, error } = await sb.from('direct_messages')
    .insert({ sender_id: session.user.id, recipient_id: counterpartId, content: text })
    .select().single();
  if(error){ alert('Erreur : '+error.message); return; }
  pushNotification(counterpartId, 'direct_message', data.id);
  // Affichage optimiste : on ajoute directement le message au groupe en cache et on ré-affiche le fil,
  // sans attendre un rechargement complet (loadMsgConversations) qui re-fait plusieurs requêtes réseau.
  let g = msgConversationsCache[counterpartId];
  if(!g){ g = { id: counterpartId, items: [], lastAt: data.created_at, unread:false }; msgConversationsCache[counterpartId] = g; }
  g.items.push({ ...data, __kind:'chat_sent' });
  g.lastAt = data.created_at;
  if(currentMsgThreadPartnerId === counterpartId){
    await renderMsgThreadItems(g);
    scrollMsgThreadToBottom();
  }
}
// "Clear" une conversation : vide l'AFFICHAGE de son contenu (stocké localement dans ce navigateur, par
// joueur) sans jamais supprimer les demandes/offres réelles ni faire disparaître la conversation de la
// liste de messagerie. Les éléments encore en attente d'une réponse restent visibles (voir renderMsgThreadItems).
function getMsgClearedMap(){
  if(!session) return {};
  try{ return JSON.parse(localStorage.getItem('su-msg-cleared-'+session.user.id) || '{}'); }
  catch(e){ return {}; }
}
function setMsgCleared(counterpartId, ts){
  if(!session) return;
  const map = getMsgClearedMap();
  map[counterpartId] = ts;
  try{ localStorage.setItem('su-msg-cleared-'+session.user.id, JSON.stringify(map)); }catch(e){}
}
function clearMsgConversation(){
  if(!currentMsgThreadPartnerId) return;
  $('clearMsgModalOverlay').hidden = false;
}
function closeClearMsgModal(){
  $('clearMsgModalOverlay').hidden = true;
}
function confirmClearMsgConversation(){
  if(!currentMsgThreadPartnerId){ closeClearMsgModal(); return; }
  const g = msgConversationsCache[currentMsgThreadPartnerId];
  // Vide RÉELLEMENT l'intérieur de CE fil (plus aucune exception pour les éléments en attente) sans faire
  // disparaître la conversation de la liste de messagerie, et sans rien supprimer en base : on reste sur le
  // fil, juste réaffiché. Tout ce qui a été créé avant cet instant est masqué pour de bon côté affichage.
  setMsgCleared(currentMsgThreadPartnerId, new Date().toISOString());
  closeClearMsgModal();
  if(g) renderMsgThreadItems(g);
}
// Rafraîchit la liste des conversations et, si un fil est ouvert, le fil en cours (appelé après toute action
// qui change l'état d'une demande/offre : accepter, refuser, contre-offre, annuler, marquer récupéré...).
async function msgRefreshAfterAction(){
  const msgUiOpen = ($('messagesPanel') && !$('messagesPanel').hidden) || ($('view-messages-mobile') && !$('view-messages-mobile').hidden);
  if(msgUiOpen){
    const threadOpen = !msgEl('msgThreadView').hidden && currentMsgThreadPartnerId;
    const partnerId = currentMsgThreadPartnerId;
    // Recharge les conversations depuis la base (msgConversationsCache était sinon obsolète : rouvrir
    // le fil avec l'ancien cache ne montrait pas le changement tant qu'on ne refermait/rouvrait pas
    // complètement la messagerie). Puis, si un fil est ouvert, on ré-affiche juste ses éléments à jour
    // sans relancer tout le marquage "lu" (déjà fait à l'ouverture du fil).
    await loadMsgConversations();
    if(threadOpen){
      const g = msgConversationsCache[partnerId];
      if(g){ await renderMsgThreadItems(g); scrollMsgThreadToBottom(); }
      else openMsgList(); // la conversation n'a plus aucun élément (ex: offre annulée) : on revient à la liste
    }
  }
  refreshNotifBadges();
}
function msgKindLabel(kind){
  const d = T[LANG];
  return { inq_received:d.msgKindInqReceived, inq_sent:d.msgKindInqSent, offer_received:d.msgKindOfferReceived, offer_sent:d.msgKindOfferSent, bpreq_received:d.msgKindBpReqReceived, bpreq_sent:d.msgKindBpReqSent }[kind] || '';
}
// Échappe le texte libre saisi par les joueurs (chat) avant de l'insérer en HTML, pour éviter toute
// injection via innerHTML — contrairement aux autres champs du site (noms d'items, etc.) qui sont semi-
// structurés, le chat est un champ 100% libre écrit par n'importe quel joueur envers n'importe quel autre.
function escapeHtml(s){
  const div = document.createElement('div');
  div.textContent = s == null ? '' : String(s);
  return div.innerHTML;
}
function msgConvPreviewHtml(latest, uid){
  const d = T[LANG];
  if(!latest) return `<span class="muted">${d.msgNewConversation}</span>`;
  if(latest.__kind === 'chat_sent' || latest.__kind === 'chat_received'){
    const prefix = latest.__kind === 'chat_sent' ? d.msgYouPrefix : '';
    const bpReq = parseBpRequestContent(latest.content);
    const snippet = parseUpvoteContent(latest.content) ? d.upvMsgPrev : bpReq ? d.bpRequestRecapTitle : escapeHtml((latest.content||'').slice(0,60));
    return `${prefix}${snippet}`;
  }
  return `${msgKindLabel(latest.__kind)} — ${inquiryStatusBadge(latest.status)}`;
}
let msgConversationsCache = {};
let currentMsgThreadPartnerId = null;
async function loadMsgConversations(){
  const box = msgEl('msgConversationsList'); if(!box || !session) return;
  const d = T[LANG];
  const uid = session.user.id;
  const [inqRes, offRes, bpReqRes, dmRes, unreadIds] = await Promise.all([
    sb.from('marketplace_inquiries').select('*').or(`buyer_id.eq.${uid},seller_id.eq.${uid}`).order('created_at',{ascending:false}),
    sb.from('resource_offers').select('*').or(`client_id.eq.${uid},seller_id.eq.${uid}`).order('created_at',{ascending:false}),
    sb.from('blueprint_requests').select('*').or(`buyer_id.eq.${uid},seller_id.eq.${uid}`).order('created_at',{ascending:false}),
    sb.from('direct_messages').select('*').or(`sender_id.eq.${uid},recipient_id.eq.${uid}`).order('created_at',{ascending:false}).limit(500),
    loadMsgUnreadSets(['client_marketplace','seller_marketplace','seller_resource_offer','client_resource_offer','seller_blueprint_request','client_blueprint_request','direct_message'])
  ]);
  const groups = {};
  function addItem(item, kind, counterpartId){
    if(!counterpartId) return;
    if(!groups[counterpartId]) groups[counterpartId] = { id:counterpartId, items:[], lastAt:item.created_at, unread:false };
    const g = groups[counterpartId];
    g.items.push({ ...item, __kind:kind });
    if(new Date(item.created_at) > new Date(g.lastAt)) g.lastAt = item.created_at;
    if(unreadIds.has(item.id)) g.unread = true;
  }
  (inqRes.data||[]).forEach(r => {
    const iAmSeller = r.seller_id === uid;
    addItem(r, iAmSeller ? 'inq_received' : 'inq_sent', iAmSeller ? r.buyer_id : r.seller_id);
  });
  (offRes.data||[]).forEach(r => {
    const iAmSeller = r.seller_id === uid; // seller_id = celui qui a posté l'objet recherché (destinataire de l'offre)
    addItem(r, iAmSeller ? 'offer_received' : 'offer_sent', iAmSeller ? r.client_id : r.seller_id);
  });
  (bpReqRes.data||[]).forEach(r => {
    const iAmSeller = r.seller_id === uid; // seller_id = le crafter qui a posté le blueprint (destinataire de la demande)
    addItem(r, iAmSeller ? 'bpreq_received' : 'bpreq_sent', iAmSeller ? r.buyer_id : r.seller_id);
  });
  (dmRes.data||[]).forEach(r => {
    const iAmSender = r.sender_id === uid;
    addItem(r, iAmSender ? 'chat_sent' : 'chat_received', iAmSender ? r.recipient_id : r.sender_id);
  });
  // Un chat libre démarré depuis une fiche profil (sans aucune demande/offre) peut avoir été ouvert dans
  // msgConversationsCache (groupe vide) par openMsgThreadWithUser avant même le premier message envoyé :
  // on le préserve ici pour ne pas le faire disparaître tant qu'il n'a pas d'item.
  Object.keys(msgConversationsCache).forEach(id => {
    const old = msgConversationsCache[id];
    if(old && old.items.length === 0 && !groups[id]) groups[id] = old;
  });
  msgConversationsCache = groups;
  if(![inqRes, offRes, bpReqRes, dmRes].some(r => !r || r.error)){
    const known = new Set(); Object.keys(groups).forEach(id => groups[id].items.forEach(it => known.add(it.id)));
    if(Array.from(unreadIds).some(id => !known.has(id))) cleanupStaleMsgNotifs(known);
  }
  const counterpartIds = Object.keys(groups);
  if(!counterpartIds.length){ box.innerHTML = `<p class="muted">${d.msgNoConversations}</p>`; return; }
  const { data: people } = await sb.from('profiles').select('id,discord_username,rsi_handle,avatar_url').in('id', counterpartIds);
  const pMap = {}; (people||[]).forEach(p=>pMap[p.id]=p);
  const sorted = counterpartIds.map(id=>groups[id]).sort((a,b)=> new Date(b.lastAt) - new Date(a.lastAt));
  box.innerHTML = sorted.map(g => {
    const p = pMap[g.id];
    const name = p ? displayName(p) : '—';
    const latest = g.items.slice().sort((a,b)=> new Date(b.created_at)-new Date(a.created_at))[0];
    const avatarHtml = p && p.avatar_url ? `<img loading="lazy" decoding="async" src="${p.avatar_url}" alt="">` : `<div class="msg-conv-avatar-fb">${(name||'?').charAt(0).toUpperCase()}</div>`;
    return `
      <div class="msg-conv-row${g.unread?' unread':''}" data-uid="${g.id}" onclick="openMsgThread('${g.id}')">
        <div class="msg-conv-avatar-w"><div class="msg-conv-avatar">${avatarHtml}</div><i class="cu-pres${onlineUserIds.has(g.id) ? ' on' : ''}" aria-hidden="true"></i></div>
        <div class="msg-conv-info">
          <div class="msg-conv-name"><span class="nm">${escHtml(name)}</span>${g.unread ? '<span class="new-order-dot"></span>' : ''}</div>
          <div class="msg-conv-preview">${msgConvPreviewHtml(latest, uid)}</div>
        </div>
      </div>`;
  }).join('');
}
function scrollMsgThreadToBottom(){
  // Fait défiler la messagerie jusqu'au dernier message du fil ouvert (au lieu de rester en haut).
  // On attend une frame pour être sûr que le nouveau contenu (et ses images) a bien été mis en page.
  requestAnimationFrame(() => {
    const items = msgEl('msgThreadItems');
    if(items) items.scrollTop = items.scrollHeight;
  });
}
async function openMsgThread(counterpartId){
  const g = msgConversationsCache[counterpartId];
  if(!g) return;
  currentMsgThreadPartnerId = counterpartId;
  msgEl('msgListView').hidden = true;
  msgEl('msgThreadView').hidden = false;
  if(msgScope === 'Mobile'){
    // Le fil glisse depuis la droite, même esprit "pixel steps" que le reste de la messagerie mobile.
    const thread = $('msgThreadViewMobile');
    thread.classList.remove('msg-mobile-thread-anim-out', 'msg-mobile-thread-anim-in');
    void thread.offsetWidth;
    thread.classList.add('msg-mobile-thread-anim-in');
  }
  const { data: p } = await sb.from('profiles').select('id,discord_username,rsi_handle').eq('id', counterpartId).maybeSingle();
  msgEl('msgThreadPartnerName').textContent = p ? displayName(p) : '—';
  renderMsgPresence();
  await renderMsgThreadItems(g);
  scrollMsgThreadToBottom();
  // Marque comme lus tous les messages non lus de ce fil. On interroge directement la base pour
  // récupérer les notifications non lues dont le ref_id correspond à un élément de cette conversation
  // (peu importe la catégorie), puis on les marque lues par leur id de notification. On ne dépend plus
  // d'un cache local (msgUnreadSets) qui n'était en réalité jamais rempli par loadMsgConversations —
  // c'était la vraie cause du bug : le test restait toujours faux et aucune écriture n'était jamais faite.
  const itemIds = g.items.map(it => it.id);
  if(itemIds.length && session){
    // Note : le filtre .eq('ref_id', itemIds) suffit à cibler uniquement les notifs de CE fil, donc on
    // ne filtre pas non plus par catégorie ici (peu importe qu'on en ajoute de nouvelles plus tard).
    const { data: unreadNotifs, error: fetchErr } = await sb.from('notifications')
      .select('id,category,ref_id')
      .eq('user_id', session.user.id)
      .eq('read', false)
      .in('ref_id', itemIds);
    if(fetchErr) console.error('Erreur lecture notifications non lues:', fetchErr);
    if(unreadNotifs && unreadNotifs.length){
      const notifIds = unreadNotifs.map(n => n.id);
      const { error: updErr } = await sb.from('notifications').update({read:true}).in('id', notifIds);
      if(updErr) console.error('Erreur marquage notifications comme lues:', updErr);
      unreadNotifs.forEach(n => { if(msgUnreadSets[n.category]) msgUnreadSets[n.category].delete(n.ref_id); });
    }
  }
  g.unread = false;
  document.querySelectorAll('.msg-conv-row').forEach(r => { if(r.dataset.uid !== String(counterpartId)) return; r.classList.remove('unread'); const dt = r.querySelector('.new-order-dot'); if(dt) dt.remove(); });
  refreshNotifBadges();
}
async function renderMsgThreadItems(g){
  const box = msgEl('msgThreadItems'); if(!box || !session) return;
  const uid = session.user.id;
  const inqItems = g.items.filter(it => it.__kind === 'inq_received' || it.__kind === 'inq_sent');
  const offItems = g.items.filter(it => it.__kind === 'offer_received' || it.__kind === 'offer_sent');
  const bpReqItems = g.items.filter(it => it.__kind === 'bpreq_received' || it.__kind === 'bpreq_sent');
  const listingIds = [...new Set(inqItems.map(r=>r.listing_id).filter(Boolean))];
  const requestIds = [...new Set(offItems.map(r=>r.request_id).filter(Boolean))];
  const orderIds = [...new Set([...inqItems, ...offItems].map(r=>r.order_id).filter(Boolean))];
  const blueprintIds = [...new Set(bpReqItems.map(r=>r.blueprint_id).filter(Boolean))];
  const [listings, requests, orders, blueprints] = await Promise.all([
    listingIds.length ? sb.from('marketplace_listings').select('*').in('id', listingIds).then(r=>r.data||[]) : Promise.resolve([]),
    requestIds.length ? sb.from('resource_requests').select('id,item_name,quantity,price').in('id', requestIds).then(r=>r.data||[]) : Promise.resolve([]),
    orderIds.length ? sb.from('orders').select('id,status,courier_id').in('id', orderIds).then(r=>r.data||[]) : Promise.resolve([]),
    blueprintIds.length ? sb.from('blueprints').select('id,item_name').in('id', blueprintIds).then(r=>r.data||[]) : Promise.resolve([])
  ]);
  const lMap={}; listings.forEach(l=>lMap[l.id]=l);
  const rMap={}; requests.forEach(r=>rMap[r.id]=r);
  const orderMap={}; orders.forEach(o=>orderMap[o.id]=o);
  const bpMap={}; blueprints.forEach(b=>bpMap[b.id]=b);
  const courierIds = [...new Set(orders.map(o=>o.courier_id).filter(Boolean))];
  const couriers = courierIds.length ? await sb.from('profiles').select('id,discord_username,rsi_handle').in('id', courierIds).then(r=>r.data||[]) : [];
  const courierMap={}; couriers.forEach(c=>courierMap[c.id]=c);
  // "Clear" (voir clearMsgConversation) vide RÉELLEMENT l'intérieur de CETTE conversation, sans jamais la
  // faire disparaître de la liste de messagerie : on ne filtre que l'affichage des éléments (on ne les
  // supprime jamais en base). Tout élément créé avant l'instant du clear reste masqué pour de bon, même s'il
  // est encore en attente d'une réponse — c'est un choix explicite de la personne qui a cliqué "Vider".
  const clearedAt = getMsgClearedMap()[g.id];
  const visibleItems = g.items.filter(it => !clearedAt || new Date(it.created_at) > new Date(clearedAt));
  const sorted = visibleItems.slice().sort((a,b)=> new Date(a.created_at)-new Date(b.created_at));
  const d = T[LANG];
  const emptyMsg = g.items.length ? d.msgThreadCleared : d.msgNewConversation;
  box.innerHTML = sorted.length ? sorted.map(it => {
    if(it.__kind === 'inq_received' || it.__kind === 'inq_sent') return inquiryThreadItemHtml(it, it.__kind === 'inq_received', lMap[it.listing_id], orderMap[it.order_id], courierMap);
    if(it.__kind === 'offer_received' || it.__kind === 'offer_sent') return offerThreadItemHtml(it, it.__kind === 'offer_received', rMap[it.request_id], orderMap[it.order_id], courierMap);
    if(it.__kind === 'bpreq_received' || it.__kind === 'bpreq_sent') return blueprintRequestThreadItemHtml(it, it.__kind === 'bpreq_received', bpMap[it.blueprint_id]);
    return chatBubbleHtml(it, it.__kind === 'chat_sent');
  }).join('') : `<p class="muted">${emptyMsg}</p>`;
  animateShipTracks(box); hydrateUpvotes(box);
}
// ===== Message automatique "tu as été upvoté" =====
const UPV_MSG_MARK = '::upvote::';
async function sendUpvoteMessage(targetId, ctx){
  if(!session || !targetId) return;
  if(ctx === 'shop'){
    // L'upvote gratuit est retirable : on n'envoie qu'un seul message "shop" par client et par destinataire.
    try{
      const { data: ex } = await sb.from('direct_messages').select('id').eq('sender_id', session.user.id).eq('recipient_id', targetId).like('content', UPV_MSG_MARK + '{"c":"shop"%').limit(1);
      if(ex && ex.length) return;
    }catch(e){}
  }
  const n = profile ? displayName(profile) : '';
  const content = UPV_MSG_MARK + JSON.stringify({ c: ctx, n });
  const { data, error } = await sb.from('direct_messages').insert({ sender_id: session.user.id, recipient_id: targetId, content }).select().single();
  if(error || !data) return;
  pushNotification(targetId, 'direct_message', data.id);
  const g = msgConversationsCache[targetId];
  if(g){ g.items.push({ ...data, __kind:'chat_sent' }); g.lastAt = data.created_at;
    if(currentMsgThreadPartnerId === targetId){ await renderMsgThreadItems(g); scrollMsgThreadToBottom(); } }
}
function parseUpvoteContent(content){
  if(!content || !content.startsWith(UPV_MSG_MARK)) return null;
  try{ return JSON.parse(content.slice(UPV_MSG_MARK.length)); }catch(e){ return null; }
}
function upvoteBubbleHtml(u, isMine){
  const d = T[LANG];
  const where = u.c === 'shop' ? d.upvMsgShop : (u.c === 'sale' ? d.upvMsgSale : u.c === 'blueprint' ? d.upvMsgBp : d.upvMsgOrder);
  const title = isMine ? d.upvMsgSent : d.upvMsgRecv.replace('{n}', escapeHtml(u.n || '—'));
  const sparks = [8,22,38,54,70,86].map((x,i) => `<i class="upv-spark" style="left:${x}%; animation-delay:${(1.05 + i*0.07).toFixed(2)}s"></i>`).join('');
  return `<div class="upv-msg">
    <div class="upv-msg-head"><span class="upv-msg-arrow">▲</span> ${title}</div>
    <div class="upv-msg-sub">${where}</div>
    <div class="upv-msg-track"><i class="upv-msg-fill"></i>${sparks}</div>
    <div class="upv-msg-ok">✓ ${d.upvMsgValid}</div>
  </div>`;
}
function chatBubbleHtml(item, isMine){
  const time = new Date(item.created_at).toLocaleTimeString(LANG==='fr'?'fr-FR':'en-US', { hour:'2-digit', minute:'2-digit' });
  const bpReq = parseBpRequestContent(item.content);
  const upv = parseUpvoteContent(item.content);
  const textHtml = upv ? upvoteBubbleHtml(upv, isMine) : bpReq
    ? bpRequestRecapHtml(bpReq.recap) + (bpReq.rest ? `<div class="chat-bubble-text bp-request-note">${escapeHtml(bpReq.rest)}</div>` : '')
    : `<div class="chat-bubble-text">${escapeHtml(item.content)}</div>`;
  return `
    <div class="chat-bubble-row ${isMine?'mine':'theirs'}">
      <div class="chat-bubble${upv ? ' upv' : ''}">
        ${textHtml}
        <div class="chat-bubble-time">${time}</div>
      </div>
    </div>`;
}
function inquiryThreadItemHtml(r, iAmSeller, listing, order, courierMap){
  const d = T[LANG];
  const assignedCourier = (order && order.courier_id && courierMap) ? courierMap[order.courier_id] : null;
  const courierHandoffLine = assignedCourier
    ? `<div class="inquiry-meta inquiry-courier-assigned">${d.assignedCourierLbl} <strong>${assignedCourier.rsi_handle || assignedCourier.discord_username || '—'}</strong></div>`
    : `<div class="inquiry-meta">${d.waitingCourierHandoff}</div>`;
  let priceLine = '';
  const isTerminal = ['completed','rejected','cancelled'].includes(r.status);
  if(isTerminal){
    const finalPrice = inquiryFinalPrice(r, listing);
    if(finalPrice != null) priceLine = `<div class="inquiry-price-line">${d.listingPriceLbl} <strong>${fmt(finalPrice)}</strong></div>`;
  } else if(r.requested_qty != null){
    const unit = listing ? Number(listing.price) : (r.snap_price != null ? Number(r.snap_price) : 0);
    priceLine = `<div class="inquiry-price-line">${d.qtyRequestedLbl} ${r.requested_qty} × ${fmt(unit)} = <strong>${fmt(unit * r.requested_qty)}</strong></div>`;
  } else if(listing){
    if(r.status === 'countered'){
      priceLine = `<div class="inquiry-price-line">${d.listingPriceLbl} <span class="orig">${fmt(listing.price)}</span> ${d.counterFrom} <strong>${fmt(r.counter_price)}</strong></div>`;
    } else if(r.offer_price != null && Number(r.offer_price) !== Number(listing.price)){
      priceLine = `<div class="inquiry-price-line">${d.listingPriceLbl} <span class="orig">${fmt(listing.price)}</span> ${d.offerFrom} <strong>${fmt(r.offer_price)}</strong></div>`;
    } else {
      priceLine = `<div class="inquiry-price-line">${d.listingPriceLbl} <strong>${fmt(listing.price)}</strong></div>`;
    }
  }
  let actions = '';
  if(iAmSeller){
    if(r.status === 'pending'){
      actions = `${r.wants_courier ? `<div class="inquiry-meta courier-wanted-note">${d.sellerDeliveryWantedNote}</div>` : ''}
      <div class="inquiry-actions">
        <button class="btn-secondary" onclick="acceptInquiry('${r.id}')">${d.acceptInquiryBtn}</button>
        <button class="btn-secondary" onclick="toggleCounterForm('${r.id}')">${d.counterBtn}</button>
        <button class="btn-logout" onclick="rejectInquiry('${r.id}')">${d.rejectInquiryBtn}</button>
      </div>
      <div class="mkt-counter-form" id="cform-${r.id}" hidden>
        <input type="number" id="cprice-${r.id}" step="0.01" min="0" placeholder="${listing ? fmtNum(listing.price) : ''}">
        <button type="button" class="btn-primary" onclick="sendCounter('${r.id}')">${d.sendCounterBtn}</button>
      </div>`;
    } else if(r.status === 'countered'){
      actions = `<div class="inquiry-meta">${d.waitingBuyerResponse}</div>`;
    } else if(r.status === 'accepted'){
      if(r.order_id){
        actions = courierHandoffLine;
      } else {
        actions = `<div class="inquiry-actions">
          <button class="btn-secondary" onclick="markPickedUp('${r.id}')">${d.markPickedUpBtn}</button>
          <button class="btn-secondary" onclick="toggleInquiryDeliveryForm('${r.id}')">${d.requestDeliveryBtn}</button>
        </div>
        <div class="delivery-request-form" id="idform-${r.id}" hidden>
          <select id="idsys-${r.id}">
            <option value="Stanton">Stanton</option><option value="Nyx">Nyx</option><option value="Pyro">Pyro</option>
          </select>
          <input type="text" id="idloc-${r.id}" data-i18n-ph="phLieu" placeholder="${d.phLieu}" data-combo="lieu">
          <input type="text" id="idbuyer-${r.id}" placeholder="${d.phBuyerHandle}">
          <button class="btn-primary" onclick="requestInquiryDelivery('${r.id}')">${d.confirmDeliveryBtn}</button>
        </div>`;
      }
    }
  } else {
    if(r.status === 'pending'){
      actions = r.wants_courier
        ? `<div class="inquiry-meta">${d.buyerDeliveryRequestedNote}</div>`
        : `<div class="inquiry-actions"><button class="btn-secondary" onclick="buyerRequestDelivery('${r.id}')">${d.buyerRequestDeliveryBtn}</button></div>`;
    } else if(r.status === 'countered'){
      actions = `<div class="inquiry-actions">
        <button class="btn-secondary" onclick="buyerAcceptCounter('${r.id}', ${Number(r.counter_price)})">${d.acceptCounterBtn}</button>
        <button class="btn-logout" onclick="buyerRejectCounter('${r.id}')">${d.rejectCounterBtn}</button>
      </div>`;
    } else if(r.status === 'accepted' && r.order_id){
      actions = courierHandoffLine;
    } else if(r.status === 'accepted'){
      actions = `<div class="inquiry-actions"><button class="btn-secondary" onclick="markPickedUp('${r.id}')">${d.markPickedUpBtn}</button></div>`;
    }
    // Contrairement aux commandes classiques, le coursier n'achète jamais l'objet sur une vente marketplace
    // (il ne fait que la transporter) : l'acheteur peut donc annuler à tout moment tant que la vente n'a pas
    // été clôturée (récupérée en main propre par le vendeur, ou livrée par le coursier — les deux amènent
    // l'inquiry au statut 'completed'), même si un coursier a déjà été sollicité (order_id présent).
    if(r.status === 'completed' && r.seller_id) {
      const cName = assignedCourier ? (assignedCourier.rsi_handle || assignedCourier.discord_username || '') : '';
      actions = `<div class="inquiry-meta">${d.upvoteSellerHint}</div><div class="inquiry-actions">${upvoteCtaHtml(r.seller_id, d.upvoteSellerHint, r.id, d.upvoteSellerWho, 'sale')}${assignedCourier && order ? upvoteCtaHtml(order.courier_id, d.upvoteCourierTip, order.id, cName, 'order') : ''}</div>`;
    }
    const canCancel = ['pending','countered','accepted'].includes(r.status);
    if(canCancel) actions += `<button class="btn-cancel" onclick="cancelInquiry('${r.id}')">${ICON_CLOSE}<span>${d.cancelBtn}</span></button>`;
  }
  return `
    <div class="inquiry-row">
      <span class="msg-kind-label">${msgKindLabel(iAmSeller ? 'inq_received' : 'inq_sent')}</span>
      <div class="inquiry-head">
        <div class="inquiry-item">${listing ? listing.item_name : (r.snap_item_name || '—')}</div>
        ${inquiryStatusBadge(r.status)}
      </div>
      <div class="inquiry-meta">${d.inquiryDeliveryVia}${r.order_id ? d.deliveryMethodCourier : d.deliveryMethodPickup}</div>
      ${priceLine}
      ${r.message ? `<div class="inquiry-msg">${r.message}</div>` : ''}
      ${actions}
    </div>`;
}
function offerThreadItemHtml(r, iAmSeller, req, order, courierMap){
  const d = T[LANG];
  // Rappel : sur une offre, "seller_id" = celui qui a posté le desired item (l'acheteur),
  // "client_id" = le joueur qui propose de le fournir.
  const iAmSupplier = !iAmSeller;
  let actions = '';
  if(iAmSeller && r.status === 'pending'){
    actions = `<div class="inquiry-actions">
      <button class="btn-secondary" onclick="acceptResourceOffer('${r.id}')">${d.acceptInquiryBtn}</button>
      <button class="btn-logout" onclick="rejectResourceOffer('${r.id}')">${d.rejectInquiryBtn}</button>
    </div>`;
  } else if(iAmSupplier && r.status === 'pending'){
    actions = `<button class="btn-cancel" style="width:100%; margin-top:8px;" onclick="cancelResourceOffer('${r.id}')">${ICON_CLOSE}<span>${d.cancelBtn}</span></button>`;
  } else if(r.status === 'accepted'){
    if(r.order_id){
      const courier = (order && order.courier_id && courierMap) ? courierMap[order.courier_id] : null;
      actions = courier
        ? `<div class="inquiry-meta inquiry-courier-assigned">${d.offerCourierAssigned} <strong>${escHtml(courier.rsi_handle || courier.discord_username || '—')}</strong></div>`
        : `<div class="inquiry-meta">${d.offerCourierPending}</div>`;
    } else {
      actions = `<div class="inquiry-actions">
        <button class="btn-secondary" onclick="markOfferDelivered('${r.id}')">${d.offerMarkDeliveredBtn}</button>
        ${iAmSupplier ? `<button class="btn-secondary" onclick="toggleOfferDeliveryForm('${r.id}')">${d.offerRequestCourierBtn}</button>` : ''}
      </div>
      ${iAmSupplier ? `<div class="delivery-request-form" id="odform-${r.id}" hidden>
        <select id="odsys-${r.id}"><option value="Stanton">Stanton</option><option value="Nyx">Nyx</option><option value="Pyro">Pyro</option></select>
        <div style="position:relative;"><input type="text" id="odloc-${r.id}" placeholder="${d.phLieu}" autocomplete="off" style="width:100%;" data-combo="lieu"></div>
        <input type="text" id="odbuyer-${r.id}" placeholder="${d.phBuyerHandle}">
        <div class="inquiry-meta">${d.offerDeliveryFeeNote}</div>
        <button class="btn-primary" onclick="requestOfferDelivery('${r.id}')">${d.confirmDeliveryBtn}</button>
      </div>` : ''}`;
    }
  }
  if(r.status === 'accepted') actions += `<button class="btn-cancel" style="width:100%; margin-top:8px;" onclick="cancelAcceptedOffer('${r.id}', ${r.order_id ? 'true' : 'false'})">${ICON_CLOSE}<span>${d.offerCancelBtn}</span></button>`;
  return `
    <div class="inquiry-row">
      <span class="msg-kind-label">${msgKindLabel(iAmSeller ? 'offer_received' : 'offer_sent')}</span>
      <div class="inquiry-head">
        <div class="inquiry-item">${d.resourceOfferLabel} ${req ? req.item_name : '—'}<span class="desired-tag">${d.desiredBadge}</span></div>
        ${inquiryStatusBadge(r.status)}
      </div>
      ${r.price ? `<div class="inquiry-price-line">${d.listingPriceLbl} <strong>${fmt(r.price)}</strong></div>` : ''}
      ${r.message ? `<div class="inquiry-msg">${r.message}</div>` : ''}
      ${actions}
    </div>`;
}
async function cancelAcceptedOffer(id, hasOrder){
  const d = T[LANG];
  if(!await cuConfirm(hasOrder ? d.offerCancelConfirmCourier : d.offerCancelConfirm)) return;
  const { data: o } = await sb.from('resource_offers').select('seller_id,client_id').eq('id', id).maybeSingle();
  const { error } = await sb.rpc('cancel_resource_offer', { p_offer_id: id });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  if(o){
    const other = o.seller_id === session.user.id ? o.client_id : o.seller_id;
    pushNotification(other, other === o.client_id ? 'client_resource_offer' : 'seller_resource_offer', id);
  }
  toastShow(d.offerCancelled);
  sweep();
  msgRefreshAfterAction();
}
function toggleOfferDeliveryForm(id){ const f = $('odform-'+id); if(!f) return; f.hidden = !f.hidden; if(!f.hidden) setTimeout(() => f.scrollIntoView({ behavior:'smooth', block:'end' }), 60); }
async function markOfferDelivered(id){
  const d = T[LANG];
  const { error } = await sb.rpc('complete_resource_offer', { p_offer_id: id });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  const { data: o } = await sb.from('resource_offers').select('seller_id,client_id').eq('id', id).maybeSingle();
  if(o){
    const other = o.seller_id === session.user.id ? o.client_id : o.seller_id;
    pushNotification(other, other === o.client_id ? 'client_resource_offer' : 'seller_resource_offer', id);
  }
  toastShow(d.offerDeliveredDone);
  msgRefreshAfterAction();
  fetchSellerShopStats(session.user.id).then(stats => {
    if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden) renderShopStats($('shopStatsCard'), stats);
  });
}
async function requestOfferDelivery(id){
  const d = T[LANG];
  const sysEl = $('odsys-'+id), locEl = $('odloc-'+id), buyerEl = $('odbuyer-'+id);
  const location = locEl ? locEl.value.trim() : '';
  if(!isValidUexLocation(location)){ alert(d.invalidLocationAlert); if(locEl) locEl.focus(); return; }
  const { data: orderId, error } = await sb.rpc('request_desired_item_delivery', {
    p_offer_id: id, p_system: sysEl ? sysEl.value : 'Stanton', p_location: location, p_buyer_handle: buyerEl ? buyerEl.value.trim() : ''
  });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  if(orderId) notifyAllCouriers(orderId);
  const { data: o } = await sb.from('resource_offers').select('seller_id').eq('id', id).maybeSingle();
  if(o) pushNotification(o.seller_id, 'seller_resource_offer', id);
  sweep();
  toastShow(d.deliveryRequested);
  msgRefreshAfterAction();
}
// Demande de craft blueprint reçue/envoyée dans le fil de messagerie — même esprit que inquiryThreadItemHtml/
// offerThreadItemHtml : le vendeur peut Accepter/Refuser tant que c'est "pending", puis marquer le craft
// terminé une fois "accepted" (ce qui compte la vente dans ses stats + l'achievement "Masta Thanks").
// L'acheteur peut annuler tant que c'est encore "pending".
function blueprintRequestThreadItemHtml(r, iAmSeller, bp){
  const d = T[LANG];
  const modeLabel = r.mode === 'turnkey' ? d.bpTurnkeyLbl : d.bpClientMatsLbl;
  let actions = '';
  if(iAmSeller){
    if(r.status === 'pending'){
      actions = `<div class="inquiry-actions">
        <button class="btn-secondary" onclick="acceptBlueprintRequest('${r.id}')">${d.acceptInquiryBtn}</button>
        <button class="btn-logout" onclick="rejectBlueprintRequest('${r.id}')">${d.rejectInquiryBtn}</button>
      </div>`;
    } else if(r.status === 'accepted'){
      actions = `<div class="inquiry-actions">
        <button class="btn-secondary" onclick="completeBlueprintRequest('${r.id}')">${d.markCraftCompletedBtn}</button>
      </div>`;
    }
  } else if(r.status === 'pending'){
    actions = `<button class="btn-cancel" style="width:100%; margin-top:8px;" onclick="cancelBlueprintRequest('${r.id}')">${ICON_CLOSE}<span>${d.cancelBtn}</span></button>`;
  } else if(r.status === 'completed' && r.seller_id){
    actions = `<div class="inquiry-meta">${d.upvoteBpHint}</div><div class="inquiry-actions">${upvoteCtaHtml(r.seller_id, d.upvoteBpHint, r.id, d.upvoteSellerWho, 'blueprint')}</div>`;
  }
  return `
    <div class="inquiry-row">
      <span class="msg-kind-label">${msgKindLabel(iAmSeller ? 'bpreq_received' : 'bpreq_sent')}</span>
      <div class="inquiry-head">
        <div class="inquiry-item">${bp ? bp.item_name : '—'}</div>
        ${inquiryStatusBadge(r.status)}
      </div>
      <div class="inquiry-price-line">${modeLabel}${r.price ? ` — <strong>${fmt(r.price)}</strong>` : ''}</div>
      ${r.message ? `<div class="inquiry-msg">${escapeHtml(r.message)}</div>` : ''}
      ${actions}
    </div>`;
}
async function acceptBlueprintRequest(id){
  const { data, error } = await sb.from('blueprint_requests').update({ status:'accepted', updated_at: new Date().toISOString() }).eq('id', id).eq('status','pending').select('buyer_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.buyer_id, 'client_blueprint_request', id);
  msgRefreshAfterAction();
}
async function rejectBlueprintRequest(id){
  const { data, error } = await sb.from('blueprint_requests').update({ status:'rejected', updated_at: new Date().toISOString() }).eq('id', id).eq('status','pending').select('buyer_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.buyer_id, 'client_blueprint_request', id);
  msgRefreshAfterAction();
}
async function completeBlueprintRequest(id){
  const { data, error } = await sb.from('blueprint_requests').update({ status:'completed', updated_at: new Date().toISOString() }).eq('id', id).eq('status','accepted').select('buyer_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.buyer_id, 'client_blueprint_request', id);
  msgRefreshAfterAction();
  // Même rafraîchissement des stats/achievements que markPickedUp() côté marketplace, pour que
  // "Masta Thanks" (5 blueprints vendus) se débloque immédiatement si le seuil est atteint.
  if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden){
    checkAndRenderSellerAchievements('shopAchvCard');
  }
  fetchSellerShopStats(session.user.id).then(stats => {
    if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden) renderShopStats($('shopStatsCard'), stats);
    if($('shopStatsProfileCard')) renderShopStats($('shopStatsProfileCard'), stats);
  });
}
async function cancelBlueprintRequest(id){
  if(!await cuConfirm(T[LANG].confirmCancel)) return;
  const { error } = await sb.from('blueprint_requests').delete().eq('id', id).eq('status','pending');
  if(error){ alert('Erreur : '+error.message); return; }
  msgRefreshAfterAction();
}

function openCreateOrder(){
  hideAllViews();
  const view = $('view-create');
  view.hidden = false;
  view.classList.remove('view-pixel-enter');
  void view.offsetWidth; // force le navigateur à relire l'état avant de rejouer l'animation
  view.classList.add('view-pixel-enter');
  if(profile?.default_system) $('arrivee').value = profile.default_system;
  if(profile?.default_location) $('lieu').value = profile.default_location;
  resetDeadlinePicker();
  loadUexCatalog();
  sellerFunnel('order');
}
// Affiche une deadline stockée (UTC) dans le fuseau horaire du navigateur de la personne qui regarde, toujours en format AM/PM.
function formatDeadline(iso){
  if(!iso) return '';
  try{ return new Date(iso).toLocaleString(undefined, { dateStyle:'medium', timeStyle:'short', hour12:true }); }
  catch(e){ return iso; }
}

// --- SÉLECTEUR DE DATE/HEURE PERSONNALISÉ (deadline de commande) ---
let deadlineIso = null;
let dpState = null; // {y, m (0-11), d, hh (0-23), mm}
let dpViewY, dpViewM;
function dpPad(n){ return String(n).padStart(2,'0'); }
function dpTodayStripped(){ const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); }
function openDeadlinePicker(){
  const now = new Date();
  const base = dpState || { y: now.getFullYear(), m: now.getMonth(), d: now.getDate(), hh: 12, mm: 0 };
  dpViewY = base.y; dpViewM = base.m;
  populateDpTimeSelects();
  dpRenderCalendar();
  $('deadlinePopup').hidden = false;
  document.removeEventListener('click', dpOutsideClick);
  setTimeout(() => document.addEventListener('click', dpOutsideClick), 0);
}
function dpOutsideClick(e){
  const popup = $('deadlinePopup'), field = $('deadlineField');
  // Use composedPath() (captured at dispatch time) instead of e.target: selecting a day
  // rebuilds the grid's innerHTML, detaching the clicked cell, which made popup.contains(e.target)
  // wrongly return false and close the calendar right after picking a date.
  const path = typeof e.composedPath === 'function' ? e.composedPath() : [e.target];
  if(popup && field && !path.includes(popup) && !path.includes(field)){
    closeDeadlinePicker();
  }
}
function closeDeadlinePicker(){
  $('deadlinePopup').hidden = true;
  document.removeEventListener('click', dpOutsideClick);
}
function dpChangeMonth(delta){
  dpViewM += delta;
  if(dpViewM < 0){ dpViewM = 11; dpViewY--; }
  else if(dpViewM > 11){ dpViewM = 0; dpViewY++; }
  dpRenderCalendar();
}
function dpRenderCalendar(){
  const d = T[LANG];
  $('dpMonthYear').textContent = `${d.dtMonths[dpViewM]} ${dpViewY}`;
  $('dpWeekdays').innerHTML = d.dtWeekdays.map(w=>`<span>${w}</span>`).join('');
  const firstOfMonth = new Date(dpViewY, dpViewM, 1);
  let startOffset = firstOfMonth.getDay() - 1; // lundi = 0
  if(startOffset < 0) startOffset = 6;
  const daysInMonth = new Date(dpViewY, dpViewM+1, 0).getDate();
  const today = dpTodayStripped();
  let cells = '';
  for(let i=0; i<startOffset; i++) cells += `<div class="dt-day empty"></div>`;
  for(let day=1; day<=daysInMonth; day++){
    const cellDate = new Date(dpViewY, dpViewM, day);
    const isPast = cellDate < today;
    const isToday = cellDate.getTime() === today.getTime();
    const isSelected = dpState && dpState.y===dpViewY && dpState.m===dpViewM && dpState.d===day;
    const cls = ['dt-day', isPast?'disabled':'', isToday?'today':'', isSelected?'selected':''].filter(Boolean).join(' ');
    cells += `<div class="${cls}" ${isPast?'':`onclick="dpSelectDay(${dpViewY},${dpViewM},${day})"`}>${day}</div>`;
  }
  $('dpGrid').innerHTML = cells;
}
function dpSelectDay(y,m,day){
  if(!dpState) dpState = { y, m, d: day, hh: 12, mm: 0 };
  else { dpState.y = y; dpState.m = m; dpState.d = day; }
  dpRenderCalendar();
}
function populateDpTimeSelects(){
  const base = dpState || { hh: 12, mm: 0 };
  let h24 = base.hh, mm = base.mm;
  let h12 = h24 % 12; if(h12 === 0) h12 = 12;
  const ampm = h24 < 12 ? 'AM' : 'PM';
  const hourSel = $('dpHour'), minSel = $('dpMinute');
  hourSel.innerHTML = Array.from({length:12},(_,i)=>i+1).map(h=>`<option value="${h}" ${h===h12?'selected':''}>${dpPad(h)}</option>`).join('');
  minSel.innerHTML = [0,15,30,45].map(m=>`<option value="${m}" ${m===mm?'selected':''}>${dpPad(m)}</option>`).join('');
  hourSel.onchange = dpTimeChanged; minSel.onchange = dpTimeChanged;
  $('dpAM').classList.toggle('active', ampm==='AM');
  $('dpPM').classList.toggle('active', ampm==='PM');
}
function dpEnsureState(){
  if(!dpState){ const now = new Date(); dpState = { y: dpViewY, m: dpViewM, d: now.getDate(), hh: 12, mm: 0 }; }
}
function dpTimeChanged(){
  dpEnsureState();
  const h12 = parseInt($('dpHour').value,10);
  const mm = parseInt($('dpMinute').value,10);
  const isPM = $('dpPM').classList.contains('active');
  let h24 = h12 % 12; if(isPM) h24 += 12;
  dpState.hh = h24; dpState.mm = mm;
}
function dpSetAmpm(which){
  dpEnsureState();
  $('dpAM').classList.toggle('active', which==='AM');
  $('dpPM').classList.toggle('active', which==='PM');
  dpTimeChanged();
}
function dpConfirm(){
  if(!dpState || dpState.d === undefined){ closeDeadlinePicker(); return; }
  dpTimeChanged();
  const jsDate = new Date(dpState.y, dpState.m, dpState.d, dpState.hh, dpState.mm, 0);
  deadlineIso = jsDate.toISOString();
  $('deadlineDisplay').textContent = formatDeadline(deadlineIso);
  $('deadlineDisplay').classList.remove('placeholder');
  closeDeadlinePicker();
}
function dpClear(){
  dpState = null;
  deadlineIso = null;
  $('deadlineDisplay').textContent = T[LANG].dtPlaceholder;
  $('deadlineDisplay').classList.add('placeholder');
  closeDeadlinePicker();
}
function resetDeadlinePicker(){
  dpState = null;
  deadlineIso = null;
  const disp = $('deadlineDisplay');
  if(disp){ disp.textContent = T[LANG].dtPlaceholder; disp.classList.add('placeholder'); }
}

async function saveDefaultLocation(){
  if(!session) return;
  const { error } = await sb.from('profiles').update({
    default_system: $('arrivee').value,
    default_location: $('lieu').value.trim()
  }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadProfile();
  sweep();
  const t=$('toast'); t.textContent = T[LANG].savedDefaultLoc; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'),1800);
}

// --- BOOT ---
function playBoot(view, done){
  const boot = $('boot'); boot.hidden = false; boot.textContent = '';
  const d = T[LANG];
  const lines = [...d.bootLogin, ...(view==='client'?d.bootClient : view==='courier'?d.bootCourier : d.bootAdmin)];
  let i = 0;
  function next(){
    if(i < lines.length){ boot.textContent += lines[i] + "\n"; i++; setTimeout(next, 220); }
    else{
      const cur = document.createElement('span'); cur.className='cursor'; boot.appendChild(cur);
      setTimeout(() => { boot.hidden = true; done(); }, 350);
    }
  }
  next();
}

function enterAppRoute(){
  const snap = loadFormSnapshot();
  window.__keepFormState = true;
  routeApp();
  window.__keepFormState = false;
  const hadPending = !!getPendingShop();
  openPendingShop();
  if(!hadPending) restoreGuestReturn();
  if(snap && !hadPending) restoreFormState(snap);
}
function enterApp(){
  const v = effectiveView();
  if(!hasBooted && v){
    hasBooted = true;
    playBoot(v, () => { enterAppRoute(); });
  } else {
    enterAppRoute();
  }
}
// --- LIEN DE PARTAGE D'UNE BOUTIQUE : https://couriers-united.space/?shop=<id> ---
// L'identifiant est mis de côté (sessionStorage) dès l'arrivée sur le site, pour survivre à la redirection
// de connexion Discord, puis la boutique s'ouvre une fois la personne connectée.
function capturePendingShopFromUrl(){
  try{
    const id = new URLSearchParams(window.location.search).get('shop');
    if(id && /^[0-9a-f-]{36}$/i.test(id)){
      sessionStorage.setItem('cu_pending_shop', id);
      history.replaceState(null, '', window.location.pathname + window.location.hash);
    }
  }catch(e){}
}
function getPendingShop(){ try{ return sessionStorage.getItem('cu_pending_shop'); }catch(e){ return null; } }
function openPendingShop(){
  const id = getPendingShop();
  if(!id || !session || !profile || !(profile.rsi_handle || '').trim()) return;
  try{ sessionStorage.removeItem('cu_pending_shop'); }catch(e){}
  openSellerShop(id);
}
async function copyShopLink(){
  if(!shopViewingSellerId) return;
  const url = window.location.origin + window.location.pathname + '?shop=' + shopViewingSellerId;
  try{ await navigator.clipboard.writeText(url); }
  catch(e){ const ta = document.createElement('textarea'); ta.value = url; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(_){} ta.remove(); }
  toastShow(T[LANG].shopLinkCopied);
}

// --- UEX CORP : catalogue (identique à avant) ---
let uexLoading = null;
async function loadUexCatalog(){
  if(uexLoading) return uexLoading;
  uexLoading = (async () => {
    try{
      const commoRes = await uexFetch("commodities");
      const commoData = await commoRes.json();
      if(commoData && commoData.data){
        uexCommodities = commoData.data.filter(c => c.is_buyable && c.price_buy > 0).map(c => ({ id: c.id, name: c.name, price_buy: c.price_buy }));
      }
    }catch(e){}
    try{
      const itemResults = await Promise.all(UEX_ITEM_CATEGORIES.concat(Object.keys(UEX_ITEM_PICK).map(Number)).map(async id => {
        try{
          const res = await uexFetch(`items?id_category=${id}`);
          const data = await res.json();
          return ((data && data.data) ? data.data : []).filter(it => !UEX_ITEM_PICK[id] || UEX_ITEM_PICK[id].test(it.name || '')).map(it => ({ ...it, _cat: id }));
        }catch(e){ return []; }
      }));
      const seen = new Set();
      itemResults.flat().forEach(it => { if(!seen.has(it.id)){ seen.add(it.id); uexItems.push({ id: it.id, name: it.name, cat: it._cat }); } });
    }catch(e){}
    uexCatalogReady = true;
  })();
  return uexLoading;
}
function findUexCommodityPrice(name){
  const n = name.trim().toLowerCase();
  const match = uexCommodities.find(c => c.name.toLowerCase() === n);
  return match ? match.price_buy : null;
}
function findUexItem(name){
  const n = name.trim().toLowerCase();
  return uexItems.find(i => i.name.toLowerCase() === n) || null;
}
// --- Vérification "achetable en boutique" avant d'autoriser une commande client ---
// Une commodité est achetable si elle est dans uexCommodities (déjà filtré is_buyable && price_buy>0).
// Un item (équipement, etc.) est achetable seulement s'il a au moins un lieu de vente avec price_buy>0.
async function isItemPurchasable(name){
  const n = (name||'').trim().toLowerCase();
  if(!n) return false;
  if(uexCommodities.some(c => c.name.toLowerCase() === n)) return true;
  const it = findUexItem(name);
  if(!it) return false;
  const rows = await fetchUexItemLocations(it.id);
  return rows.length > 0;
}
// Retourne la liste des noms d'objets de la commande qui ne sont pas trouvables en boutique.
// Si le catalogue UEX est totalement vide (ex: API indisponible), on ne bloque rien (fail-open)
// pour éviter de rendre toute commande impossible à cause d'un souci réseau externe.
async function findUnbuyableItems(items){
  await loadUexCatalog();
  if(!uexCommodities.length && !uexItems.length) return [];
  const bad = [];
  for(const it of items){
    const ok = await isItemPurchasable(it.name);
    if(!ok) bad.push(it.name);
  }
  return bad;
}
async function fetchUexItemMinPrice(itemId){
  if(uexItemPriceCache[itemId] !== undefined) return uexItemPriceCache[itemId];
  try{
    const res = await uexFetch(`items_prices?id_item=${itemId}`);
    const data = await res.json();
    let min = null;
    (data?.data || []).forEach(row => { if(row.price_buy && (min === null || row.price_buy < min)) min = row.price_buy; });
    uexItemPriceCache[itemId] = min;
    return min;
  }catch(e){ uexItemPriceCache[itemId] = null; return null; }
}

// --- UEX CORP : lieux d'achat par item (pour l'itinéraire d'achat coursier) ---
const uexItemLocationsCache = {};
async function fetchUexItemLocations(itemId){
  if(uexItemLocationsCache[itemId] !== undefined) return uexItemLocationsCache[itemId];
  try{
    const res = await uexFetch(`items_prices?id_item=${itemId}`);
    const data = await res.json();
    const rows = (data?.data || []).filter(row => row.price_buy && row.price_buy > 0).sort((a,b) => a.price_buy - b.price_buy);
    uexItemLocationsCache[itemId] = rows;
    return rows;
  }catch(e){ uexItemLocationsCache[itemId] = []; return []; }
}
// --- UEX CORP : lieux d'achat par commodity (terminaux qui la VENDENT : price_buy > 0) ---
const uexCommodityLocationsCache = {};
async function fetchUexCommodityLocations(commodityId){
  if(uexCommodityLocationsCache[commodityId] !== undefined) return uexCommodityLocationsCache[commodityId];
  try{
    const res = await uexFetch(`commodities_prices?id_commodity=${commodityId}`);
    const data = await res.json();
    const rows = (data?.data || []).filter(row => row.price_buy && row.price_buy > 0).sort((a,b) => a.price_buy - b.price_buy);
    uexCommodityLocationsCache[commodityId] = rows;
    return rows;
  }catch(e){ uexCommodityLocationsCache[commodityId] = []; return []; }
}
function findUexCommodity(name){
  const n = String(name||'').trim().toLowerCase();
  return uexCommodities.find(c => c.name.toLowerCase() === n) || null;
}
// Identifiant du lieu le plus précis disponible sur une ligne de prix UEX (pour regrouper les objets par lieu commun).
function placeKeyFor(row){
  if(row.id_city) return 'city:'+row.id_city;
  if(row.id_outpost) return 'outpost:'+row.id_outpost;
  if(row.id_terminal && row.space_station_name) return 'station:'+row.id_terminal;
  if(row.id_moon) return 'moon:'+row.id_moon;
  if(row.id_planet) return 'planet:'+row.id_planet;
  if(row.id_orbit) return 'orbit:'+row.id_orbit;
  return 'system:'+row.id_star_system;
}
// Libellé lisible du lieu le plus précis disponible sur une ligne de prix UEX.
function placeLabelFor(row){
  return row.city_name || row.outpost_name || row.space_station_name || row.moon_name || row.planet_name || row.orbit_name || row.star_system_name || '?';
}
// Construit un itinéraire d'achat optimisé pour un coursier, en minimisant les trajets : on privilégie
// toujours un achat au plus près du lieu de livraison plutôt que le prix le plus bas tout seul.
// Priorité stricte, objet par objet : 1) même station/ville/avant-poste que la livraison (zéro trajet en
// plus), 2) même système que la livraison (pas de saut inter-système), 3) ailleurs, seulement si l'objet
// n'est disponible nulle part dans le système de livraison. Au sein d'un même niveau de priorité, on garde
// l'algorithme glouton de couverture maximale (regrouper un max d'objets par lieu, le moins cher en cas
// d'égalité). L'itinéraire final part des détours inter-système (s'il y en a), termine par les achats du
// système de livraison, puis le lieu de livraison lui-même — pour ne plus jamais quitter ce système une
// fois qu'on y est arrivé.
async function buildPurchaseRoute(order){
  await loadUexCatalog();
  const items = order.items || [];
  const destSystem = String(order.destination_system||'').trim().toLowerCase();
  const destPlace = String(order.exact_location||'').trim().toLowerCase();
  const pool = []; // { name, qty, candidates: [rows] }
  let hasCommodity = false;
  const unresolved = [];
  for(const it of items){
    const uexItem = findUexItem(it.name);
    const uexCommo = uexItem ? null : findUexCommodity(it.name);
    if(!uexItem && !uexCommo){ unresolved.push(it.name); continue; }
    const rows = uexCommo ? await fetchUexCommodityLocations(uexCommo.id) : await fetchUexItemLocations(uexItem.id);
    if(!rows.length){ unresolved.push(it.name); continue; }
    if(uexCommo) hasCommodity = true;
    pool.push({ name: it.name, qty: it.qty, candidates: rows });
  }
  // Niveau de proximité d'une ligne de prix UEX par rapport au lieu de livraison : 0 = exactement la même
  // station/ville/avant-poste, 1 = même système (autre lieu), 2 = autre système.
  function proximityTier(row){
    const label = placeLabelFor(row).trim().toLowerCase();
    const sys = String(row.star_system_name||'').trim().toLowerCase();
    if(destPlace && label === destPlace) return 0;
    if(destSystem && sys === destSystem) return 1;
    return 2;
  }
  // Glouton de couverture maximale (inchangé dans son principe), mais restreint aux lignes qui passent
  // filterFn — ce qui permet d'épuiser d'abord les options "proches de la livraison" avant d'envisager
  // un saut inter-système.
  function greedyCover(indices, filterFn){
    const remaining = new Set(indices);
    const stops = [];
    while(remaining.size){
      const coverage = new Map(); // placeKey -> { count, price, label, systemName, items: [{idx,row}] }
      remaining.forEach(idx => {
        const p = pool[idx];
        const seenKeys = new Set();
        p.candidates.forEach(row => {
          if(filterFn && !filterFn(row)) return;
          const key = placeKeyFor(row);
          if(seenKeys.has(key)) return; // ne compter qu'une fois par objet et par lieu (garder le moins cher déjà trié)
          seenKeys.add(key);
          if(!coverage.has(key)) coverage.set(key, { count:0, price:0, label: placeLabelFor(row), systemName: row.star_system_name || '', items: [] });
          const c = coverage.get(key);
          c.count += 1;
          c.price += row.price_buy;
          c.items.push({ idx, row });
        });
      });
      if(!coverage.size) break;
      // Choisit le lieu qui couvre le plus d'objets restants ; en cas d'égalité, le moins cher au total.
      let bestKey = null, best = null;
      coverage.forEach((c, key) => {
        if(!best || c.count > best.count || (c.count === best.count && c.price < best.price)){ best = c; bestKey = key; }
      });
      best.items.forEach(({idx}) => remaining.delete(idx));
      stops.push({
        place: best.label,
        system: best.systemName,
        items: best.items.map(({idx, row}) => ({ name: pool[idx].name, qty: pool[idx].qty, price: row.price_buy, terminal: row.terminal_name || '' }))
      });
    }
    return { stops, remaining };
  }
  let remainingIdx = new Set(pool.map((_,idx) => idx));
  // Phase 1 : tout ce qui s'achète exactement au lieu de livraison (niveau 0) — aucun trajet en plus.
  const phase1 = destPlace ? greedyCover(remainingIdx, row => proximityTier(row) === 0) : { stops: [], remaining: remainingIdx };
  remainingIdx = phase1.remaining;
  // Phase 2 : le reste, mais seulement si trouvable quelque part dans le système de livraison (niveau ≤1).
  const phase2 = destSystem ? greedyCover(remainingIdx, row => proximityTier(row) <= 1) : { stops: [], remaining: remainingIdx };
  remainingIdx = phase2.remaining;
  // Phase 3 : ce qui reste, où que ce soit — seulement si vraiment introuvable dans le système de livraison.
  const phase3 = greedyCover(remainingIdx, null);
  // Ordre final : détours inter-système d'abord, puis le système de livraison, puis le lieu de livraison —
  // pour ne plus jamais ressortir du système de livraison une fois qu'on y est entré.
  const ordered = [...phase3.stops, ...phase2.stops, ...phase1.stops];
  // Regroupe les étapes consécutives appartenant au même système (au cas où l'ordre ci-dessus en laisse d'adjacentes).
  const bySystem = [];
  ordered.forEach(s => {
    const last = bySystem[bySystem.length-1];
    if(last && last.length && last[0].system === s.system) last.push(s);
    else bySystem.push([s]);
  });
  // Fusionne : si un même système apparaît plusieurs fois de façon non consécutive, on les rapproche quand même.
  const grouped = [];
  const used = new Set();
  bySystem.forEach((grp, i) => {
    if(used.has(i)) return;
    const merged = [...grp];
    bySystem.forEach((grp2, j) => {
      if(j <= i || used.has(j)) return;
      if(grp2[0].system === grp[0].system){ merged.push(...grp2); used.add(j); }
    });
    grouped.push(...merged);
  });
  const systems = [...new Set(grouped.map(s => s.system).filter(Boolean))];
  return { stops: grouped, unresolved, systems, hasCommodity };
}
// Rend le schéma HTML de l'itinéraire d'achat pour une commande acceptée.
function renderPurchaseRouteHtml(order, route){
  const d = T[LANG];
  if(!route.stops.length && !route.unresolved.length) return '';
  const stopsHtml = route.stops.map((s, i) => `
    <div class="route-stop">
      <div class="route-stop-num">${i+1}</div>
      <div class="route-stop-body">
        <div class="route-stop-place">${s.place}${s.system ? ' — '+s.system : ''}</div>
        <ul class="route-stop-items">${s.items.map(it => `<li>${it.name} x${it.qty} — ${fmt(it.price)}${it.terminal ? ' <span class="route-stop-terminal">('+it.terminal+')</span>' : ''}</li>`).join('')}</ul>
      </div>
    </div>
    <div class="route-arrow">↓</div>
  `).join('');
  const dest = order.exact_location ? `${order.exact_location}, ${order.destination_system}` : (order.destination_system || '-');
  const deliveryHtml = `
    <div class="route-stop route-stop-delivery">
      <div class="route-stop-num">${route.stops.length+1}</div>
      <div class="route-stop-body">
        <div class="route-stop-place">${d.routeDeliveryStop} — ${dest}</div>
      </div>
    </div>`;
  const unresolvedHtml = (route.hasCommodity ? `<div class="route-unresolved">${d.commodityQualityShort}</div>` : '') + (route.unresolved.length ? `<div class="route-unresolved">${d.routeUnresolvedNote} ${route.unresolved.join(', ')}</div>` : '');
  return `
    <div class="purchase-route collapsed">
      <div class="purchase-route-title" onclick="togglePurchaseRoute(this)">${d.purchaseRouteTitle}<span class="purchase-route-toggle">▸</span></div>
      <div class="purchase-route-body">
        ${stopsHtml}
        ${deliveryHtml}
        ${unresolvedHtml}
      </div>
    </div>`;
}
function togglePurchaseRoute(titleEl){
  const wrap = titleEl.closest('.purchase-route');
  if(wrap) wrap.classList.toggle('collapsed');
}
// Cache des itinéraires d'achat déjà calculés, par id de commande (pré-calculé pour toutes les commandes
// acceptées afin qu'un changement de commande principale soit instantané).
const purchaseRouteCache = {};

// --- UEX CORP : catalogue vaisseaux (pour le "vaisseau livreur par défaut" en profil) ---
let uexVehicles = [];
let uexVehiclesLoading = null;
async function loadUexVehicles(){
  if(uexVehiclesLoading) return uexVehiclesLoading;
  uexVehiclesLoading = (async () => {
    try{
      const res = await uexFetch("vehicles");
      const data = await res.json();
      if(data && data.data){
        const seen = new Set();
        uexVehicles = data.data
          .map(v => v.name_full || v.name)
          .filter(n => n && !seen.has(n) && seen.add(n))
          .sort((a,b) => a.localeCompare(b));
      }
    }catch(e){}
  })();
  return uexVehiclesLoading;
}

// --- ITEMS (formulaire de commande) ---
function addItem(){
  itemCount++;
  const id = 'item-'+itemCount;
  const div = document.createElement('div');
  div.className='item-row item-enter'; div.id=id;
  const d = T[LANG];
  div.innerHTML = `
    <div class="name" style="position:relative;">
      <input type="text" autocomplete="off" placeholder="${d.itemNamePh}" data-combo="item" oninput="onItemNameInput(this)" onblur="onItemNameBlur(this)">
      <div class="craft-note" hidden>${d.craftOnlyNote}</div>
    </div>
    <div class="prix"><input type="number" min="0" step="1" placeholder="${d.itemPricePh}" oninput="calc()"></div>
    <div class="qte"><input type="number" min="1" step="1" value="1" oninput="calc()"></div>
    <button type="button" onclick="document.getElementById('${id}').remove(); calc();">${ICON_CLOSE}</button>
  `;
  $('items').appendChild(div); sweep(); calc();
}
function flashPriceField(priceInput){
  priceInput.style.borderColor = 'var(--accent)';
  setTimeout(() => { priceInput.style.borderColor = ''; }, 700);
}

function onItemNameBlur(nameInput){
  checkCraftOnly(nameInput);
}
async function onItemNameInput(nameInput){
  const row = nameInput.closest('.item-row');
  const note = row.querySelector('.craft-note');
  if(note) note.hidden = true;
  row.classList.remove('craft-item');
  await lookupAndFillPrice(nameInput);
}
async function lookupAndFillPrice(nameInput){
  const row = nameInput.closest('.item-row');
  const priceInput = row.querySelector('.prix input');
  const commoPrice = findUexCommodityPrice(nameInput.value);
  if(commoPrice !== null){ priceInput.value = commoPrice; flashPriceField(priceInput); calc(); return; }
  const item = findUexItem(nameInput.value);
  if(item){
    const min = await fetchUexItemMinPrice(item.id);
    if(min !== null && nameInput.value.trim().toLowerCase() === item.name.toLowerCase()){
      priceInput.value = min; flashPriceField(priceInput); calc();
    }
  }
}
// Vérifie, une fois le champ quitté, si l'objet tapé existe bien dans le catalogue UEX avec un prix.
// Si non, c'est un objet non vendu en boutique (loot/craft) : on prévient le client qu'il faudra passer par un crafteur/looter.
async function checkCraftOnly(nameInput){
  const row = nameInput.closest('.item-row');
  const note = row.querySelector('.craft-note');
  const val = nameInput.value.trim();
  if(!val || !uexCatalogReady){ if(note) note.hidden = true; row.classList.remove('craft-item'); return; }
  const commoPrice = findUexCommodityPrice(val);
  if(commoPrice !== null){ if(note) note.hidden = true; row.classList.remove('craft-item'); return; }
  const item = findUexItem(val);
  let available = false;
  if(item){
    const min = await fetchUexItemMinPrice(item.id);
    if(min !== null) available = true;
  }
  if(nameInput.value.trim() !== val) return; // la valeur a changé pendant l'appel réseau
  if(available){ if(note) note.hidden = true; row.classList.remove('craft-item'); return; }
  if(note) note.hidden = false;
  row.classList.add('craft-item');
  if(nameInput.dataset.lastNotified !== val){
    nameInput.dataset.lastNotified = val;
    toastShow(T[LANG].craftOnlyNotice, true);
  }
}
function updateCommodityNotice(){
  const box = $('commodityQualityBox'); if(!box) return;
  let any = false;
  document.querySelectorAll('#items .item-row .name input').forEach(i => { if(findUexCommodity(i.value)) any = true; });
  box.hidden = !any;
}
function calc(){
  let brut=0;
  updateCommodityNotice();
  document.querySelectorAll('#items .item-row').forEach(row=>{
    const prix=parseFloat(row.querySelector('.prix input').value)||0;
    const qte=parseFloat(row.querySelector('.qte input').value)||0;
    brut += prix*qte;
  });
  const comm = computeCommission(brut), total = brut+comm;
  $('brut').textContent=fmt(brut); $('comm').textContent=fmt(comm); $('total').textContent=fmt(total);
  return {brut,comm,total};
}
function collectItems(){
  const items=[];
  document.querySelectorAll('#items .item-row').forEach(row=>{
    const name=row.querySelector('.name input').value.trim();
    const price=parseFloat(row.querySelector('.prix input').value)||0;
    const qty=parseFloat(row.querySelector('.qte input').value)||0;
    if(name) items.push({name,price,qty});
  });
  return items;
}

$('sendBtn').addEventListener('click', async ()=>{
  if(!session) return;
  const lieuVal = $('lieu').value.trim();
  if(!isValidUexLocation(lieuVal)){
    alert(T[LANG].invalidLocationAlert);
    $('lieu').focus();
    return;
  }
  const {brut,comm,total} = calc();
  const items = collectItems();
  if(!items.length){
    alert(T[LANG].noItemsAlert);
    return;
  }
  const payload = {
    client_id: session.user.id,
    destination_system: $('arrivee').value,
    exact_location: lieuVal,
    deadline: deadlineIso,
    items: items,
    gross_price: brut, commission: comm, total_price: total,
    status: 'pending'
  };
  $('sendBtn').disabled = true;
  bootOverlayStart(T[LANG].bootLinesOrder);
  // Bloque la commande si un des objets demandés n'est pas achetable en boutique en jeu (donc non livrable).
  const badItems = await findUnbuyableItems(items);
  if(badItems.length){
    $('sendBtn').disabled = false;
    await bootOverlayFinish(T[LANG].orderUnbuyableError+' '+badItems.join(', '), true);
    return;
  }
  const { data: newOrder, error } = await sb.from('orders').insert(payload).select().single();
  $('sendBtn').disabled = false;
  if(error){ await bootOverlayFinish(T[LANG].bootError+': '+error.message, true); return; }
  trackEvent('order_created');
  notifyAllCouriers(newOrder && newOrder.id);
  sweep();
  pixelBurst($('sendBtn'));
  await bootOverlayFinish(T[LANG].toastSent);
  $('items').innerHTML=''; itemCount=0; addItem(); calc(); resetDeadlinePicker();
  routeApp();
});

// --- SHIP TRACK (animation de progression) ---
const STATUS_STEPS_MKT = ['pending','accepted','in_transit','delivered']; // livraison marketplace : pas d'étape "achat" (le vendeur possède déjà l'objet)
function stepsFor(order){ return order.order_type === 'marketplace' ? STATUS_STEPS_MKT : STATUS_STEPS; }
function stagePercent(status, steps){
  steps = steps || STATUS_STEPS;
  const idx = steps.indexOf(status);
  return (idx / (steps.length-1)) * 100;
}
function shipTrackHtml(order){
  const d = T[LANG];
  const steps = stepsFor(order);
  const curIdx = steps.indexOf(order.status);
  const stops = steps.map((s,i) => {
    const doneClass = i <= curIdx ? 'done' : '';
    const curClass = i === curIdx ? 'current' : '';
    const leftPct = stagePercent(s, steps);
    return `<div class="stage ${doneClass} ${curClass}" style="left:${leftPct}%"></div><div class="stage-label ${doneClass} ${curClass ? 'cur' : ''}" style="left:${leftPct}%">${d.statusShort[s]}</div>`;
  }).join('');
  const pct = stagePercent(order.status, steps);
  return `<div class="ship-track" data-order="${order.id}"><div class="rail"></div><div class="rail-fill" style="width:${pct}%"></div>${stops}
    <svg class="ship-icon" viewBox="0 0 24 24" style="left:${pct}%"><path fill="currentColor" d="M12 2 L20 20 L12 16 L4 20 Z"/></svg>
  </div>`;
}
function animateShipTracks(container){
  container.querySelectorAll('.ship-track').forEach(track => {
    const id = track.dataset.order;
    const ship = track.querySelector('.ship-icon');
    const targetLeft = ship.style.left;
    const prevPct = trackedShipPct[id];
    if(prevPct !== undefined && prevPct !== targetLeft){
      ship.style.left = prevPct;
      ship.classList.add('warping');
      requestAnimationFrame(() => requestAnimationFrame(() => { ship.style.left = targetLeft; }));
      setTimeout(() => ship.classList.remove('warping'), 1000);
    }
    trackedShipPct[id] = targetLeft;
  });
}


let homeFreshGroup = null, clientOrdersShowAll = false, clientOrdersCache = [], clientCouriersCache = {};
const HOME_MAX_ROWS = 4;
const HOME_CHIP_KEYS = ['weapons','armor','undersuits','systems','utility'];
function toggleOrderCargo(btn){
  const row = btn.closest('.mk-order'); const ul = row && row.querySelector('.mk-order-cargo'); if(!ul) return;
  ul.hidden = !ul.hidden;
  const d = T[LANG];
  btn.textContent = ul.hidden ? d.homeMore.replace('{n}', btn.dataset.n) : d.homeLess;
}
function setHomeFreshGroup(k){ homeFreshGroup = (homeFreshGroup === k) ? null : k; loadClientHomeFresh(); }
const NEWS_KEY = 'cu_news_beta05';
function renderNews(){
  const n = $('clientNews'); if(!n) return;
  let off = false; try{ off = localStorage.getItem(NEWS_KEY) === '1'; }catch(e){}
  n.hidden = off;
}
function dismissNews(){ try{ localStorage.setItem(NEWS_KEY,'1'); }catch(e){} renderNews(); }
async function loadClientHomeFresh(){
  renderNews();
  const wrap = $('clientHomeFreshWrap'), box = $('clientHomeFresh'), chips = $('clientHomeChips'); if(!wrap || !box) return;
  if(chips) chips.innerHTML = HOME_CHIP_KEYS.map(k => { const g = ITEM_CATEGORY_GROUPS.find(x => x.key === k); return g ? `<button type="button" class="mk-chip${homeFreshGroup===k?' on':''}" onclick="setHomeFreshGroup('${k}')">${categoryGroupLabel(g)}</button>` : ''; }).join('');
  let q = sb.from('marketplace_listings').select('*').eq('is_deleted', false).order('created_at',{ascending:false}).limit(6);
  if(homeFreshGroup){ const g = ITEM_CATEGORY_GROUPS.find(x => x.key === homeFreshGroup); if(g) q = q.in('category_id', g.cats.map(c => c[0])); }
  const { data: listings } = await q;
  if(!listings || !listings.length){ if(!homeFreshGroup){ wrap.hidden = true; } else { box.innerHTML = ''; } return; }
  const ids = [...new Set(listings.map(l => l.seller_id))];
  const { data: shops } = await sb.from('marketplace_shops').select('id,shop_name').in('id', ids);
  const map = {}; (shops||[]).forEach(sh => { map[sh.id] = { shop_name: sh.shop_name }; });
  box.innerHTML = listings.map(l => mktCardHtml(l, map)).join('');
  wrap.hidden = false;
}
function reorderFrom(id){
  const o = clientOrdersCache.find(x => x.id === id); if(!o) return;
  openCreateOrder();
  const list = $('items'); if(list) list.innerHTML = '';
  (o.items || []).forEach(it => {
    addItem();
    const rows = document.querySelectorAll('#items .item-row'); const row = rows[rows.length-1]; if(!row) return;
    row.querySelector('.name input').value = it.name;
    row.querySelector('.prix input').value = it.price;
    row.querySelector('.qte input').value = it.qty;
  });
  try{ if(o.destination_system) $('arrivee').value = o.destination_system; if(o.exact_location) $('lieu').value = o.exact_location; calc(); }catch(e){}
}
function showAllClientOrders(){ clientOrdersShowAll = !clientOrdersShowAll; loadClientDashboard(); }
function openFullHistory(){
  const l = $('clientHistoryList'); if(l && l.hidden) toggleHistory();
  const w = $('clientHistoryWrap'); if(w) w.scrollIntoView({behavior:'smooth', block:'start'});
}

// --- DASHBOARD CLIENT ---
async function loadClientDashboard(){
  if(!session) return;
  renderCourierAd();
  renderSellerAd();
  loadClientHomeFresh();
  const d = T[LANG];
  const [ordersRes, desiredRes, couriersRes] = await Promise.all([
    sb.from('orders').select('*').eq('client_id', session.user.id).order('created_at',{ascending:false}),
    sb.from('resource_requests').select('id',{count:'exact',head:true}).eq('status','open').eq('seller_id', session.user.id),
    couriersOnlineCountQuery()
  ]);
  const { data, error } = ordersRes;
  if(error){ $('clientCurrentOrders').textContent = error.message; return; }
  const orders = (data || []).filter(o => o.order_type !== 'marketplace');
  { const prevIds = new Set((clientOrdersCache||[]).filter(o => o.status !== 'delivered').map(o => o.id));
    if(prevIds.size && orders.some(o => o.status === 'delivered' && o.courier_id && prevIds.has(o.id))) toastShow(d.upvoteDoneToast); }
  clientOrdersCache = orders;
  const current = orders.filter(o => !['delivered','cancelled'].includes(o.status))
    .sort((a,b) => stepsFor(b).indexOf(b.status) - stepsFor(a).indexOf(a.status) || new Date(b.created_at) - new Date(a.created_at));
  const history = orders.filter(o => ['delivered','cancelled'].includes(o.status));
  const delivered = orders.filter(o => o.status === 'delivered');

  const courierIds = [...new Set(orders.filter(o=>o.courier_id).map(o=>o.courier_id))];
  let couriers = {};
  if(courierIds.length){
    const { data: profs } = await sb.from('profiles').select('id,discord_username,rsi_handle,avatar_url,ship_class,ship_name').in('id', courierIds);
    (profs||[]).forEach(p => couriers[p.id]=p);
  }
  clientCouriersCache = couriers;
  const courierLinkHtml = c => c
    ? `<a href="javascript:void(0)" onclick="event.stopPropagation(); openPublicProfile('${c.id}')" style="color:var(--accent); text-decoration:underline; cursor:pointer;">${escHtml(displayName(c))}</a>`
    : '';

  // Bande de stats (// labels, sans encadrés)
  $('clientHomeStats').innerHTML = [
    [d.hmStDel, delivered.length, 'accent'], [d.hmStAct, current.length, ''], [d.hmStDes, desiredRes.count || 0, ''], [d.hmStCour, couriersRes.count || 0, 'green']
  ].map(([l,v,c]) => `<div class="mk-stat"><span class="mk-stat-l"><span class="sl">//</span> ${l}</span><span class="mk-stat-v ${c}">${v}</span></div>`).join('');

  const rowHtml = o => {
    const c = couriers[o.courier_id];
    const items = o.items || [];
    const MAXI = 2;
    const shown = items.slice(0, MAXI).map(it => `${escHtml(it.name)} ×${it.qty}`).join(', ');
    const more = items.length - MAXI;
    const moreBtn = more > 0 ? `<button type="button" class="mk-more" data-n="${more}" onclick="toggleOrderCargo(this)">${d.homeMore.replace('{n}', more)}</button>` : '';
    const cargo = more > 0 ? `<div class="mk-order-cargo" hidden><span class="mk-lbl" style="margin-bottom:6px;"><span class="sl">//</span> ${d.hmCargo}</span>${items.map(it => `<div class="li"><span>${escHtml(it.name)} ×${it.qty}</span><span>${fmt(it.price*it.qty)}</span></div>`).join('')}</div>` : '';
    const deadline = o.deadline ? ` · ${d.orderDeadline}${formatDeadline(o.deadline)}` : '';
    const canCancel = !['purchased','in_transit'].includes(o.status);
    const cancelBtn = canCancel ? `<button type="button" class="mk-btn mute sm" onclick="cancelOrder('${o.id}','${o.status}')">${d.cancelBtn}</button>` : '';
    const stColor = o.status === 'pending' ? 'var(--muted)' : 'var(--text)';
    const right = c
      ? `<span class="mk-avatar">${c.avatar_url ? `<img loading="lazy" decoding="async" src="${escHtml(c.avatar_url)}" alt="">` : escHtml((displayName(c)[0]||'?').toUpperCase())}</span><span class="mk-cname" onclick="openPublicProfile('${c.id}')">${escHtml(displayName(c))}</span><button type="button" class="mk-btn ghost sm" onclick="openMsgThreadWithUser('${c.id}')">${d.hmMessage}</button>${cancelBtn}`
      : `<span class="mk-m12">${d.hmWaiting}</span>${cancelBtn}`;
    return `<div class="mk-order"><div class="mk-order-in">
      <div class="mk-order-l"><div class="mk-order-items"><span class="it">${shown}</span>${moreBtn}</div><span class="mk-order-sub">${escHtml(o.exact_location||o.destination_system||'-')}, ${escHtml(o.destination_system||'')} · ${fmt(o.total_price)}${deadline}</span></div>
      <div class="mk-order-m">${shipTrackHtml(o)}</div>
      <div class="mk-order-r">${right}</div>
    </div>${cargo}</div>`;
  };
  const curBox = $('clientCurrentOrders');
  if(current.length){
    const rows = clientOrdersShowAll ? current : current.slice(0, HOME_MAX_ROWS);
    const overflow = current.length > HOME_MAX_ROWS;
    curBox.innerHTML = `
      <div class="mk-gap">
        <div class="mk-lbl-row"><span class="mk-lbl"><span class="sl">//</span> ${d.hmOrdersIn.replace('{n}', current.length)}</span>${current.length>1?`<span class="mk-m12">${d.hmMostAdv}</span>`:''}</div>
        <div class="mk-box mk-orders">${rows.map(rowHtml).join('')}</div>
        ${overflow ? `<span class="mk-m12"><button type="button" class="mk-link" onclick="showAllClientOrders()">${clientOrdersShowAll ? d.hmShowLess : d.hmViewAll}</button></span>` : ''}
      </div>
      <div class="mk-cta-slim"><span class="t">${d.hmNeedElse}</span><button type="button" class="mk-btn" onclick="openCreateOrder()" onmouseenter="pixelSwoosh(this)">${d.hmNewOrderBtn}</button></div>`;
  } else {
    curBox.innerHTML = `
      <div class="mk-cta-big">
        <div class="mk-box mk-cta-card"><span class="t">${d.hmCtaTitle}</span><span class="p">${d.hmCtaSub}</span><button type="button" class="mk-btn" style="padding:14px 34px;" onclick="openCreateOrder()" onmouseenter="pixelSwoosh(this)">${d.hmNewOrderBtn}</button></div>
        <div class="mk-how"><span class="mk-lbl"><span class="sl">//</span> ${d.hmHow}</span><div class="mk-how-steps">
          ${[['01',d.hm1t,d.hm1x],['02',d.hm2t,d.hm2x],['03',d.hm3t,d.hm3x]].map(([n,t,x]) => `<div class="mk-how-step"><span class="n">${n}</span><span class="h">${t}</span><span class="x">${x}</span></div>`).join('')}
        </div></div>
      </div>`;
  }
  animateShipTracks(curBox);

  // Commander à nouveau (3 dernières livrées)
  const again = $('clientOrderAgain');
  if(delivered.length){
    again.hidden = false;
    again.innerHTML = `<div class="mk-lbl-row" style="margin-bottom:6px;"><span class="mk-lbl"><span class="sl">//</span> ${d.hmAgain}</span><button type="button" class="mk-link" onclick="openFullHistory()">${d.hmFullHist.replace('{n}', history.length)}</button></div>` +
      delivered.slice(0,3).map(o => {
        const its = (o.items||[]); const txt = its.slice(0,2).map(it => `${escHtml(it.name)} ×${it.qty}`).join(', ') + (its.length>2 ? ` +${its.length-2}` : '');
        return `<div class="mk-again-row"><span class="it">${txt}</span><span class="wh">${escHtml(o.exact_location||'-')} · ${escHtml(o.destination_system||'')}</span><span class="stt">${d.hmDelivered}</span><span class="pr">${fmt(o.total_price)}</span>${o.courier_id ? upvoteCtaHtml(o.courier_id, null, o.id) : ''}<button type="button" class="mk-btn ghost sm" onclick="reorderFrom('${o.id}')">${d.hmReorder}</button></div>`;
      }).join('');
  } else { again.hidden = true; again.innerHTML = ''; }

  const histWrap = $('clientHistoryWrap'); if(histWrap) histWrap.hidden = !history.length;
  const histBox = $('clientHistoryList');
  const clearBtn = history.length ? `<button class="btn-secondary" style="width:100%; margin-bottom:8px;" onclick="clearHistory()"><span data-i18n="clearHistory">${d.clearHistory}</span></button>` : '';
  histBox.innerHTML = clearBtn + history.map(o => {
    const c = couriers[o.courier_id];
    const shipLine = c && (c.ship_class || c.ship_name)
      ? `<div class="meta">${d.orderShip}${c.ship_name ? '“'+escHtml(c.ship_name)+'”' : ''}${c.ship_class ? (c.ship_name ? ' — ' : '') + escHtml(c.ship_class) : ''}</div>`
      : '';
    return `
    <div class="order-card history ${o.status==='cancelled'?'cancelled':''}" onclick="toggleHistoryDetail('${o.id}')">
      <div class="hist-row">
        <div class="hist-main">
          <span>${escHtml(o.destination_system)} — ${escHtml(o.exact_location||'-')}</span>
          <span class="muted">${o.status==='cancelled' ? d.statusLabels.cancelled : new Date(o.created_at).toLocaleDateString()}</span>
        </div>
        <span class="hist-total">${fmt(o.total_price)}</span>
        <span class="hist-chevron" id="hist-chevron-${o.id}">▾</span>
      </div>
      <div class="hist-detail" id="hist-detail-${o.id}" hidden>
        <div class="meta">${d.orderSystem}${escHtml(o.destination_system)} — ${d.orderLieu}${escHtml(o.exact_location||'-')}</div>
        ${c ? `<div class="meta">${d.orderCourier}${courierLinkHtml(c)}</div>` : ''}
        ${(c && o.status==='delivered') ? `<div class="meta">${upvoteCtaHtml(c.id, null, o.id)}</div>` : ''}
        ${shipLine}
        ${o.deadline ? `<div class="meta deadline-meta">${d.orderDeadline}${formatDeadline(o.deadline)}</div>` : ''}
        <ul>${(o.items||[]).map(it=>`<li>${escHtml(it.name)} x${it.qty} — ${fmt(it.price*it.qty)}</li>`).join('')}</ul>
        <div class="line total"><span>${d.orderTotal}</span><span>${fmt(o.total_price)}</span></div>
      </div>
    </div>`;
  }).join('');
  $('historyCount').textContent = history.length;
  hydrateUpvotes($('clientOrderAgain')); hydrateUpvotes(histBox);
}
function toggleHistoryDetail(id){
  const box = $('hist-detail-'+id);
  const chevron = $('hist-chevron-'+id);
  if(!box) return;
  box.hidden = !box.hidden;
  if(chevron) chevron.textContent = box.hidden ? '▾' : '▴';
}

async function cancelOrder(id, currentStatus){
  if(['purchased','in_transit'].includes(currentStatus)){
    alert(T[LANG].cancelLockedNote);
    return;
  }
  if(!await cuConfirm(T[LANG].confirmCancel)) return;
  let error;
  if(currentStatus === 'pending'){
    ({ error } = await sb.from('orders').delete().eq('id', id).eq('status','pending'));
  } else {
    ({ error } = await sb.from('orders').update({ status:'cancelled', updated_at: new Date().toISOString() }).eq('id', id));
  }
  if(error){ alert('Erreur : '+error.message); return; }
  sweep();
  loadClientDashboard();
}
async function clearHistory(){
  if(!session) return;
  if(!await cuConfirm(T[LANG].confirmClearHistory)) return;
  const { error } = await sb.from('orders').delete().eq('client_id', session.user.id).in('status',['delivered','cancelled']);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep();
  loadClientDashboard();
}
function toggleHistory(){
  const box = $('clientHistoryList');
  box.hidden = !box.hidden;
  $('historyToggleIcon').textContent = box.hidden ? '▾' : '▴';
}
function toggleItemsList(btn){
  const ul = btn.previousElementSibling;
  const extras = ul.querySelectorAll('.extra-item');
  if(!extras.length) return;
  const isCurrentlyHidden = extras[0].hidden;
  extras.forEach(li => { li.hidden = !isCurrentlyHidden; });
  btn.textContent = isCurrentlyHidden ? T[LANG].viewLessItems : btn.dataset.moreLabel;
}

// --- MARKETPLACE (onglet client : parcourir les annonces) ---
const MKT_PHOTO_PLACEHOLDER = `<svg class="mkt-photo-placeholder" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">
  <rect x="2" y="9" width="12" height="4"/><rect x="4" y="4" width="8" height="5"/><rect x="6" y="2" width="4" height="2"/>
</g></svg>`;
// Placeholder des annonces sans photo : pictogramme pixel selon le groupe de catégorie + nom du groupe.
const MKT_PH_ICONS = {
  weapons:[
    "................",
    "................",
    "................",
    "...........#....",
    "....##########..",
    ".###############",
    ".##+###+########",
    ".#..+#+..##.....",
    "....+#...##.....",
    ".....#...#......",
    ".....#..........",
    "................",
    "................",
    "................",
    "................",
    "................"],
  armor:[
    "................",
    "..###......###..",
    ".####++++++####.",
    ".###+######+###.",
    ".###+######+###.",
    ".##++######++##.",
    ".##+++####+++##.",
    ".##++++##++++##.",
    ".##+++####+++##.",
    "..#++######++#..",
    "...+########+...",
    "....########....",
    "....###..###....",
    "................",
    "................",
    "................"],
  undersuits:[
    "................",
    ".......####.....",
    "......######....",
    "......#+##+#....",
    ".#########+###..",
    "###+#######+###.",
    "###+#######+###.",
    "##..+#####+..##.",
    "##..+#+##+#..##.",
    "....+######.....",
    "....###..###....",
    "....###..###....",
    "....###..###....",
    "...####..####...",
    "................",
    "................"],
  clothing:[
    "................",
    "................",
    "..###......###..",
    ".####++##++####.",
    "######+##+######",
    "######+##+######",
    "####+##++##+####",
    "##..+#++++#+..##",
    "##..+######+..##",
    "##..+######+..##",
    "....+######+....",
    "....+######+....",
    ".....######.....",
    "................",
    "................",
    "................"],
  vweapons:[
    "................",
    ".......##.......",
    "......####......",
    "......####......",
    ".....#+##+#.....",
    ".....#+##+#.....",
    ".....#+##+#.....",
    ".....#+##+#.....",
    "....##+##+##....",
    "...###+##+###...",
    "..####+##+####..",
    "..##..####..##..",
    "......####......",
    ".......##.......",
    "......#..#......",
    "................"],
  systems:[
    "................",
    "....#..##..#....",
    "....#..##..#....",
    "..############..",
    "..#++++++++++#..",
    "#.#+########+#.#",
    "#.#+#++##++#+#.#",
    "#.#+#+####+#+#.#",
    "#.#+#+####+#+#.#",
    "#.#+#++##++#+#.#",
    "..#+########+#..",
    "..#++++++++++#..",
    "..############..",
    "....#..##..#....",
    "....#..##..#....",
    "................"],
  utility:[
    "................",
    "....########....",
    "..############..",
    ".####+++++++###.",
    ".###........###.",
    ".##....##....##.",
    ".#....##......#.",
    "......##........",
    "......##........",
    "......##........",
    "......##........",
    "......##........",
    "......##........",
    "................",
    "................",
    "................"],
  avionics:[
    "................",
    ".....##..##.....",
    "....#.....##....",
    "...#..####..#...",
    "..#..#+++##..#..",
    "..#.#+####+#.#..",
    "..#.#+#++#+#.#..",
    "..#.#+####+#.#..",
    "..#..#+++##..#..",
    "...#..####..#...",
    "....#.....##....",
    ".....######.....",
    ".......##.......",
    "......####......",
    ".....######.....",
    "................"],
  misc:[
    "................",
    "................",
    "..############..",
    ".##++++++++++##.",
    "##############..",
    "#+..........+#..",
    "#+..######..+#..",
    "#+..#++++#..+#..",
    "#+..######..+#..",
    "#+..........+#..",
    "#+..........+#..",
    "##############..",
    "................",
    "................",
    "................",
    "................"]
};
const mktPhCache = {};
// Pictogramme pixel-art 16x16 : '#' = plein, '+' = teinte atténuée, '.' = vide (fusionné en rectangles par ligne).
function mktPhSvg(key){
  if(mktPhCache[key]) return mktPhCache[key];
  const g = MKT_PH_ICONS[key] || MKT_PH_ICONS.misc;
  let r = '';
  g.forEach((row, y) => {
    const re = /#+|\++/g; let m;
    while((m = re.exec(row))) r += `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1"${m[0][0]==='+' ? ' fill-opacity=".45"' : ''}/>`;
  });
  return (mktPhCache[key] = `<svg class="mkt-photo-placeholder" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">${r}</g></svg>`);
}
function mktPlaceholderHtml(catId){
  const c = ITEM_CATEGORY_BY_ID[catId];
  if(!c) return MKT_PHOTO_PLACEHOLDER;
  return `<div class="mkt-ph">${mktPhSvg(c.group.key)}<span class="mkt-ph-cat">${escapeHtml(categoryGroupLabel(c.group))}</span></div>`;
}
// Bouton "JE SUIS INTÉRESSÉ(E)" d'une annonce marketplace — extrait dans sa propre fonction pour être
// réutilisé à l'identique sur la carte ET sur la page détail (evite d'avoir deux fois la même logique).
function mktInterestBtnHtml(listing, stopProp){
  const d = T[LANG];
  if(!session) return `<button type="button" class="tt-guest-btn" onclick="event.stopPropagation(); needLogin('buy')">${d.imInterested}</button>`;
  const canBuy = session.user.id !== listing.seller_id;
  if(!canBuy) return '';
  return `<button type="button" class="mkt-interest-btn" data-listing-id="${listing.id}" data-item-name="${listing.item_name}" data-price="${listing.price}" data-is-stock="${listing.is_stock ? '1' : '0'}" data-stock="${listing.quantity}" onclick="${stopProp ? 'event.stopPropagation(); ' : ''}pixelSwoosh(this); openOfferModal(this)">
    <svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">
      <rect x="1" y="2" width="14" height="2"/><rect x="1" y="9" width="14" height="2"/><rect x="1" y="2" width="2" height="9"/><rect x="13" y="2" width="2" height="9"/>
      <rect x="4" y="5" width="2" height="2"/><rect x="7" y="5" width="2" height="2"/><rect x="10" y="5" width="2" height="2"/>
    </g></svg>
    ${d.imInterested}
  </button>`;
}
// Index global {id -> {type, data, seller}} alimenté à chaque rendu de card marketplace/blueprint, pour
// que la page détail (openListingDetail) puisse retrouver l'annonce cliquée quel que soit l'écran d'où
// elle vient (feed client, boutique d'un vendeur, catalogue de blueprints...) sans refaire de requête.
const listingDetailIndex = {};
// --- CARTES (annonces, blueprints, objets recherchés) : composant du design system CUKit.card / CUKit.tag ---
const TT_SYS = { Stanton:'sys-stanton', Pyro:'sys-pyro', Nyx:'sys-nyx' };
// nature de la carte (en-tête) : icône de la catégorie + libellé
function cardKind(catId, label){
  const c = ITEM_CATEGORY_BY_ID[catId];
  return { kind: escHtml(label || (c ? categoryGroupLabel(c.group) : T[LANG].ttItem)),
           kindIcon: c ? mktPhSvg(c.group.key).replace('class="mkt-photo-placeholder"', 'aria-hidden="true"') : '' };
}
// étiquette du système d'un shop (Stanton / Pyro / Nyx)
function sysTagHtml(sys){ return sys && TT_SYS[sys] ? CUKit.tag(escHtml(sys), TT_SYS[sys]) : ''; }
// lien vers le shop du vendeur (pied de carte)
function cardByHtml(sellerId, seller, prefix){
  const name = (seller && seller.shop_name) || (seller ? displayName(seller) : '—');
  const color = seller && /^#[0-9a-f]{6}$/i.test(seller.theme_color || '') ? seller.theme_color : '';
  return `<button type="button" class="ds-card-by"${color ? ` style="--c:${color}"` : ''} onclick="event.stopPropagation(); openSellerShop('${sellerId}')" title="${T[LANG].viewShopBtn}"><i></i><span>${prefix || ''}${escHtml(name)}</span></button>`;
}
// prix : montant + unité + précision à droite (stock, « proposé »…)
function cardPriceHtml(amount, sub, right){
  return `<div class="ds-price"><b>${fmtNum(amount)}</b><small>aUEC${sub ? ' ' + sub : ''}</small>${right ? `<em>${right}</em>` : ''}</div>`;
}
function cardNegoHtml(){ return `<div class="ds-price tbd"><b>${T[LANG].resourcePriceNone}</b></div>`; }
function cardPhoto(url, catId){ return url ? `<img src="${url}" alt="" loading="lazy" decoding="async">` : mktPlaceholderHtml(catId); }
function cardNewDot(isNew){ return isNew ? `<span class="new-order-dot" aria-hidden="true"></span>` : ''; }
function mktCardHtml(listing, sellerMap, unreadSet){
  const d = T[LANG];
  const seller = sellerMap[listing.seller_id];
  if(listing.id !== 'preview') listingDetailIndex[listing.id] = { type:'listing', data:listing, seller };
  const isNew = !!(unreadSet && unreadSet.has(listing.id));
  const price = listing.is_stock
    ? cardPriceHtml(listing.price, d.ttPerUnit, `${d.stockLbl} ${listing.quantity}`)
    : cardPriceHtml(listing.price, '', listing.quantity > 1 ? '×' + listing.quantity : '');
  return CUKit.card({ ...cardKind(listing.category_id), cls:'is-link',
    attrs:` tabindex="0" onclick="openListingDetail('${listing.id}')"${isNew ? ` onmouseenter="markListingSeen('${listing.id}', this)"` : ''}`,
    side: cardNewDot(isNew) + sysTagHtml(seller && seller.location_system),
    media: cardPhoto(listing.photo_url, listing.category_id), tags: listingTagList(listing.tags),
    title: listing.item_name, body: price, by: cardByHtml(listing.seller_id, seller) });
}
let offerModalListingId = null;
let offerModalListingPrice = 0;
let offerModalIsStock = false;
let offerModalStock = 1;
function openOfferModal(btn){
  if(!session) return;
  const d = T[LANG];
  offerModalListingId = btn.dataset.listingId;
  offerModalListingPrice = Number(btn.dataset.price) || 0;
  offerModalIsStock = btn.dataset.isStock === '1';
  offerModalStock = Number(btn.dataset.stock) || 1;
  $('offerModalTitle').textContent = btn.dataset.itemName;
  $('offerModalBasePrice').textContent = offerModalIsStock ? fmt(offerModalListingPrice) + d.perUnitSuffix : fmt(offerModalListingPrice);
  $('offerModalMsg').value = '';
  $('offerModalPrice').value = '';
  $('offerModalPrice').placeholder = fmtNum(offerModalListingPrice);
  $('offerModalQtyRow').hidden = !offerModalIsStock;
  $('offerModalNegotiateRow').hidden = offerModalIsStock;
  if(offerModalIsStock){
    $('offerModalQty').value = 1;
    $('offerModalQty').max = offerModalStock;
    $('offerModalStockNote').textContent = d.stockAvailableLbl + ' ' + offerModalStock;
  }
  updateOfferModalTotal();
  $('offerModalOverlay').hidden = false;
}
function closeOfferModal(){
  $('offerModalOverlay').hidden = true;
  offerModalListingId = null;
}
function updateOfferModalTotal(){
  let base;
  if(offerModalIsStock){
    let qty = parseInt($('offerModalQty').value, 10);
    if(isNaN(qty) || qty < 1) qty = 1;
    if(qty > offerModalStock) qty = offerModalStock;
    base = offerModalListingPrice * qty;
  } else {
    const offerVal = parseFloat($('offerModalPrice').value);
    base = (!isNaN(offerVal) && offerVal > 0) ? offerVal : offerModalListingPrice;
  }
  $('offerModalTotal').textContent = fmt(base);
}
async function submitOfferModal(){
  if(!session || !offerModalListingId) return;
  const d = T[LANG];
  const message = $('offerModalMsg').value.trim();
  const delivery_method = 'pickup';
  const { data: listing, error: lErr } = await sb.from('marketplace_listings').select('seller_id,is_stock,quantity').eq('id', offerModalListingId).single();
  if(lErr || !listing){ alert('Erreur : objet introuvable.'); return; }
  let offer_price = null;
  let requested_qty = null;
  if(listing.is_stock){
    requested_qty = parseInt($('offerModalQty').value, 10);
    if(isNaN(requested_qty) || requested_qty < 1){ alert(d.invalidQtyAlert); return; }
    if(requested_qty > listing.quantity){ alert(d.stockTooLowAlert); return; }
  } else {
    const offerVal = parseFloat($('offerModalPrice').value);
    offer_price = (!isNaN(offerVal) && offerVal > 0) ? offerVal : null;
  }
  const { data: newInquiry, error } = await sb.from('marketplace_inquiries').insert({
    listing_id: offerModalListingId, seller_id: listing.seller_id, buyer_id: session.user.id,
    message, delivery_method, status: 'pending', offer_price, requested_qty
  }).select('id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  trackEvent('inquiry_sent');
  pushNotification(listing.seller_id, 'seller_marketplace', newInquiry ? newInquiry.id : null);
  pixelBurst($('offerModalSendBtn'));
  toastShow(d.inquirySent);
  closeOfferModal();
  openMsgThreadForNewRequest(listing.seller_id);
}
let marketplaceFeedCache = [];
let marketplaceSellerMapCache = {};
let marketplaceUnreadSet = new Set();
let marketplaceSortMode = 'newest';
async function loadMarketplaceFeed(){
  const box = $('marketplaceFeed'); if(!box) return;
  const d = T[LANG];
  box.innerHTML = `<p class="muted">…</p>`;
  loadShopLeaderboard();
  loadShopOfTheDay();
  renderSellerAd('mktShopAdCard');
  const { data, error } = await sb.from('marketplace_listings').select('*').eq('is_deleted', false).order('created_at',{ascending:false}).limit(200);
  if(error){ box.textContent = error.message; return; }
  marketplaceFeedCache = data || [];
  if(!marketplaceFeedCache.length){ box.innerHTML = `<p class="muted">${d.marketplaceEmpty}</p>`; renderGuestHero(); return; }
  const currentIds = new Set(marketplaceFeedCache.map(l=>l.id));
  const sellerIds = [...new Set(marketplaceFeedCache.map(l=>l.seller_id))];
  const [{ data: sellers }, { data: shops }, unreadRows] = await Promise.all([
    sb.from('profiles').select('id,discord_username,rsi_handle').in('id', sellerIds),
    sb.from('marketplace_shops').select('id,shop_name,theme_color,location_system').in('id', sellerIds),
    session ? sb.from('notifications').select('id,ref_id').eq('user_id',session.user.id).eq('category','client_new_listing').eq('read',false).then(r=>r.data||[]) : Promise.resolve([])
  ]);
  const shopNameMap = {}; (shops||[]).forEach(s=>shopNameMap[s.id]=s.shop_name);
  const sellerMap = {}; (sellers||[]).forEach(s=>sellerMap[s.id]={ ...s, shop_name: shopNameMap[s.id] || null });
  (shops||[]).forEach(sh=>{ sellerMap[sh.id] = { id:sh.id, ...(sellerMap[sh.id]||{}), shop_name: sh.shop_name, theme_color: sh.theme_color, location_system: sh.location_system }; });
  marketplaceSellerMapCache = sellerMap;
  renderGuestHero();
  if(session){
    // Nettoie les notifs "nouvelle annonce" orphelines (annonce supprimée depuis) pour que la pastille
    // de l'onglet ne reste pas bloquée sur une carte qui n'existe plus.
    const staleNotifIds = unreadRows.filter(n => !n.ref_id || !currentIds.has(n.ref_id)).map(n=>n.id);
    if(staleNotifIds.length){
      await sb.from('notifications').update({read:true}).in('id', staleNotifIds);
      refreshNotifBadges();
    }
    marketplaceUnreadSet = new Set(unreadRows.filter(n => currentIds.has(n.ref_id)).map(n=>n.ref_id));
  } else {
    marketplaceUnreadSet = new Set();
  }
  applyMarketplaceFilters();
}

// --- CATALOGUE DE BLUEPRINTS (onglet client) : tous les blueprints publiés, toutes boutiques confondues ---
function sortPhotosFirst(list){
  // Les annonces avec photo passent devant ; tri stable : l'ordre actuel est gardé à l'intérieur de chaque groupe.
  return list.map((x,i)=>[x,i]).sort((a,b)=>((b[0].photo_url?1:0)-(a[0].photo_url?1:0)) || (a[1]-b[1])).map(x=>x[0]);
}
let blueprintsFeedCache = [];
let blueprintsSellerMapCache = {};
async function loadBlueprintsFeed(){
  const box = $('blueprintsFeed'); if(!box) return;
  const d = T[LANG];
  box.innerHTML = `<p class="muted">…</p>`;
  const { data, error } = await sb.from('blueprints').select('*').eq('is_deleted', false).order('created_at',{ascending:false}).limit(200);
  if(error){ box.textContent = error.message; return; }
  blueprintsFeedCache = data || [];
  if(!blueprintsFeedCache.length){ box.innerHTML = `<p class="muted">${d.blueprintsEmpty}</p>`; return; }
  const sellerIds = [...new Set(blueprintsFeedCache.map(bp=>bp.seller_id))];
  const [{ data: sellers }, { data: shops }] = await Promise.all([
    sb.from('profiles').select('id,discord_username,rsi_handle').in('id', sellerIds),
    sb.from('marketplace_shops').select('id,shop_name,theme_color,location_system').in('id', sellerIds)
  ]);
  const shopNameMap = {}; (shops||[]).forEach(s=>shopNameMap[s.id]=s.shop_name);
  blueprintsSellerMapCache = {}; (sellers||[]).forEach(s=>blueprintsSellerMapCache[s.id]={ ...s, shop_name: shopNameMap[s.id] || null });
  (shops||[]).forEach(sh=>{ blueprintsSellerMapCache[sh.id] = { id:sh.id, ...(blueprintsSellerMapCache[sh.id]||{}), shop_name: sh.shop_name, theme_color: sh.theme_color, location_system: sh.location_system }; });
  applyBlueprintsFilter();
}
let blueprintsSearchDebounceTimer = null;
function onBlueprintsSearchInput(){
  clearTimeout(blueprintsSearchDebounceTimer);
  blueprintsSearchDebounceTimer = setTimeout(applyBlueprintsFilter, 200);
}
function applyBlueprintsFilter(){
  const box = $('blueprintsFeed'); if(!box) return;
  const d = T[LANG];
  const searchInput = $('blueprintsSearchInput');
  const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const catIds = catFilterIds('bp');
  let list = blueprintsFeedCache;
  if(q) list = list.filter(bp => (bp.item_name||'').toLowerCase().includes(q));
  if(catIds) list = list.filter(bp => catIds.includes(bp.category_id));
  if(!list.length){ box.innerHTML = `<p class="muted">${(q || catIds) ? d.mktNoResults : d.blueprintsEmpty}</p>`; return; }
  list = sortPhotosFirst(list);
  // false : même dans le catalogue, les boutons "modifier/supprimer" n'ont de sens que sur la propre page
  // boutique du vendeur (comme pour les annonces marketplace) — ici on reste en vue "client".
  box.innerHTML = list.map(bp => blueprintCardHtml(bp, blueprintsSellerMapCache, false)).join('');
}


// ===== Annuaire des shops =====
let shopsDirData = null, shopsDirSort = 'newest';
const SHOPS_DIR_SORTS = [['newest','shopsDirSortNewest'],['sales','shopsDirSortSales'],['blueprints','shopsDirSortBp'],['listings','shopsDirSortListings'],['name','shopsDirSortName']];
function closeShopsDirectory(){ routeApp(); setTimeout(() => { try{ setClientTab('marketplace'); }catch(e){} }, 0); }
// L'annuaire des shops vit maintenant dans la page « Classement » (cu-rank.js) : on y emmène le joueur.
async function openShopsDirectory(){
  if(window.CU && window.CU.go && window.CURank){ window.CU.go('rank'); setTimeout(function(){ try{ window.CURank.scrollTo('dir'); }catch(e){} }, 250); return; }
  hideAllViews();
  $('pageTitle').hidden = true;
  $('createOrderBtn').hidden = false;
  $('view-shops-directory').hidden = false;
  window.scrollTo(0,0);
  return loadShopsDirData();
}
async function loadShopsDirData(){
  renderShopsDirSorts();
  $('shopsDirGrid').innerHTML = '<p class="muted">…</p>';
  const [shopsRes, salesRes, listRes, bpRes] = await Promise.all([
    sb.from('marketplace_shops').select('*'),
    sb.from('marketplace_inquiries').select('seller_id').eq('status','completed'),
    sb.from('marketplace_listings').select('seller_id').eq('is_deleted', false),
    sb.from('blueprints').select('seller_id').eq('is_deleted', false)
  ]);
  const count = rows => { const m = {}; (rows||[]).forEach(r => { m[r.seller_id] = (m[r.seller_id]||0)+1; }); return m; };
  const sales = count(salesRes.data), lists = count(listRes.data), bps = count(bpRes.data);
  const shops = (shopsRes.data || []).filter(sh => sh.shop_name);
  const ids = shops.map(sh => sh.id);
  let profs = {};
  if(ids.length){
    const { data } = await sb.from('profiles').select('id,discord_username,rsi_handle,status_text,status_color').in('id', ids);
    (data||[]).forEach(p => { profs[p.id] = p; });
  }
  shopsDirData = shops.map(sh => ({ shop: sh, prof: profs[sh.id] || {}, sales: sales[sh.id]||0, listings: lists[sh.id]||0, bps: bps[sh.id]||0 }));
  await getSotdId();
  renderShopsDirectory();
}
function renderShopsDirSorts(){
  const d = T[LANG]; const menu = $('shopsDirMenu'); if(!menu) return;
  menu.innerHTML = SHOPS_DIR_SORTS.map(([k]) => `<button type="button" class="${k===shopsDirSort?'on':''}" onclick="setShopsDirSort('${k}')">${k===shopsDirSort?'▸':'&nbsp;'} ${d['sdS_'+k]}</button>`).join('');
  const lbl = $('shopsDirSortLabel'); if(lbl) lbl.textContent = d['sdS_'+shopsDirSort];
}
function toggleShopsDirMenu(ev){
  if(ev) ev.stopPropagation();
  const m = $('shopsDirMenu'); m.hidden = !m.hidden;
  $('shopsDirSortBtn').classList.toggle('open', !m.hidden);
}
document.addEventListener('click', e => { const m = $('shopsDirMenu'); if(m && !m.hidden && !e.target.closest('#shopsDirMenu') && !e.target.closest('#shopsDirSortBtn')){ m.hidden = true; $('shopsDirSortBtn').classList.remove('open'); } });
function setShopsDirSort(k){ shopsDirSort = k; const m = $('shopsDirMenu'); if(m) m.hidden = true; const b = $('shopsDirSortBtn'); if(b) b.classList.remove('open'); renderShopsDirSorts(); renderShopsDirectory(); }
function escHtml(v){ return String(v==null?'':v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function renderShopsDirectory(){
  const grid = $('shopsDirGrid'); if(!grid || !shopsDirData) return;
  const d = T[LANG];
  const q = ($('shopsDirSearch').value || '').trim().toLowerCase();
  let list = shopsDirData.filter(r => {
    if(!q) return true;
    const hay = [r.shop.shop_name, r.shop.description, r.shop.location_name, r.shop.location_system, r.prof.rsi_handle, r.prof.discord_username].join(' ').toLowerCase();
    return hay.includes(q);
  });
  const dateOf = r => r.shop.created_at || r.shop.updated_at || '';
  const by = {
    newest: (a,b) => String(dateOf(b)).localeCompare(String(dateOf(a))),
    sales: (a,b) => b.sales - a.sales || a.shop.shop_name.localeCompare(b.shop.shop_name),
    blueprints: (a,b) => b.bps - a.bps || a.shop.shop_name.localeCompare(b.shop.shop_name),
    listings: (a,b) => b.listings - a.listings || a.shop.shop_name.localeCompare(b.shop.shop_name),
    name: (a,b) => a.shop.shop_name.localeCompare(b.shop.shop_name, undefined, {sensitivity:'base'})
  };
  list.sort(by[shopsDirSort] || by.name);
  $('shopsDirCount').innerHTML = `` + d.sdCount.replace('{n}', list.length);
  $('shopsDirSortedBy').textContent = d.sdSortedBy.replace('{x}', d['sdS_'+shopsDirSort]);
  const empty = $('shopsDirEmpty'); empty.hidden = list.length > 0; empty.innerHTML = `${d.sdNone}`;
  grid.innerHTML = list.map(r => {
    const sh = r.shop, col = normalizeShopColor(sh.theme_color);
    const logo = sh.logo_url ? `<img loading="lazy" decoding="async" src="${escHtml(sh.logo_url)}" alt="">` : escHtml((sh.shop_name[0]||'?').toUpperCase());
    const st = (r.prof.status_text || '').trim(), sc = validStatusColor(r.prof.status_color);
    const stHtml = st ? `<span class="sd-status" style="--st:${sc || 'var(--muted)'}">${sc ? '<span class="dot"></span>' : ''}<span class="t">${escHtml(st)}</span></span>` : '';
    let since = '';
    const ds = sh.created_at ? Math.floor((Date.now() - new Date(sh.created_at).getTime()) / 86400000) : null;
    if(ds !== null && !isNaN(ds)) since = ds < 7 ? d.sdSinceWeek : d.sdSinceDays.replace('{n}', ds);
    return `<div class="sd-card" data-frame="${escHtml(sh.frame || '')}" style="--sc:${col}; --sc-dim:${col}88;" onclick="openSellerShop('${sh.id}')">
      ${sotdCache.id && sotdCache.id===sh.id ? `<span class="sotd-badge">${d.sotdBadge}</span>` : ''}
      <div class="sd-banner shop-texture-host"><div class="shop-texture-layer ${(SHOP_TEXTURE_PRESETS.find(t => t.key === (sh.texture || DEFAULT_SHOP_TEXTURE)) || SHOP_TEXTURE_PRESETS[1]).cls}"></div></div>
      <div class="sd-body">
        <div class="sd-logo">${logo}</div>
        <div style="display:flex; flex-direction:column; gap:4px;"><span class="sd-name">${escHtml(sh.shop_name)}</span><span class="sd-tag">${escHtml(sh.description || '')}</span>${stHtml}</div>
        <div class="sd-stats"><span><b class="o">${r.sales}</b> ${d.sdSales}</span><span><b>${r.listings}</b> ${d.sdListings}</span><span><b>${r.bps}</b> ${d.sdBp}</span></div>
        <div class="sd-foot"><span class="since">${since}</span><span class="visit mk-btn">${d.sdVisit}</span></div>
      </div>
    </div>`;
  }).join('');
  grid.querySelectorAll('.sd-card[data-frame]').forEach(card => {
    const fk = card.dataset.frame; if(!fk) return;
    applyShopFrame(card.querySelector('.sd-banner'), fk);
  });
}
// --- LEADERBOARD DES BOUTIQUES : semaine calendaire du lundi 00:00 au dimanche 23:59 (heure de Paris), top 3 par catégorie ---
const LB_TZ = 'Europe/Paris';
function lbParts(ms){
  const o = {};
  new Intl.DateTimeFormat('en-GB', { timeZone:LB_TZ, hourCycle:'h23', year:'numeric', month:'numeric', day:'numeric', hour:'numeric', minute:'numeric', second:'numeric' }).formatToParts(new Date(ms)).forEach(x=>{ o[x.type] = x.value; });
  return { y:+o.year, m:+o.month, d:+o.day, h:+o.hour, mi:+o.minute, s:+o.second };
}
// minuit (heure de Paris) du jour calendaire y-m-d, en ms UTC ; gère les changements d'heure
function lbMidnight(y, m, d){
  let t = Date.UTC(y, m-1, d);
  for(let i=0;i<3;i++){ const q = lbParts(t); t -= (Date.UTC(q.y, q.m-1, q.d, q.h, q.mi, q.s) - Date.UTC(y, m-1, d)); }
  return t;
}
// semaine décalée de `off` semaines (0 = en cours, -1 = dernière) : bornes en ms UTC + dates calendaires du lundi / dimanche
function lbWeek(off, now){
  const q = lbParts(now || Date.now());
  const dow = new Date(Date.UTC(q.y, q.m-1, q.d)).getUTCDay();
  const mon = new Date(Date.UTC(q.y, q.m-1, q.d - ((dow+6)%7) + 7*off));
  const nextMon = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate()+7));
  const sun = new Date(Date.UTC(mon.getUTCFullYear(), mon.getUTCMonth(), mon.getUTCDate()+6));
  return {
    start: lbMidnight(mon.getUTCFullYear(), mon.getUTCMonth()+1, mon.getUTCDate()),
    end: lbMidnight(nextMon.getUTCFullYear(), nextMon.getUTCMonth()+1, nextMon.getUTCDate()),
    mon, sun
  };
}
function lbDayKey(){ const q = lbParts(Date.now()); return q.y+'-'+String(q.m).padStart(2,'0')+'-'+String(q.d).padStart(2,'0'); }
let lbWeekOff = 0, lbToken = 0; const lbCache = {};
async function lbFetch(off){
  const c = lbCache[off]; if(c && Date.now() - c.at < 60000) return c.data;
  const wk = lbWeek(off), a = new Date(wk.start).toISOString(), z = new Date(wk.end).toISOString();
  const [sRes, uRes, eRes] = await Promise.all([
    sb.from(session ? 'marketplace_inquiries' : 'public_completed_sales').select('seller_id,updated_at').eq('status','completed').gte('updated_at', a).lt('updated_at', z),
    sb.from('shop_upvotes').select('seller_id,created_at').gte('created_at', a).lt('created_at', z),
    sb.from(session ? 'marketplace_inquiries' : 'public_completed_sales').select('seller_id,snap_item_name,snap_price').eq('status','completed').not('snap_price','is',null).gte('updated_at', a).lt('updated_at', z).order('snap_price',{ascending:false}).limit(300)
  ]);
  // classement par nombre ; à égalité, celui qui a atteint son score le premier passe devant
  const rank = (rows, col) => {
    const m = {};
    (rows || []).forEach(r=>{ const e = m[r.seller_id] || (m[r.seller_id] = { id:r.seller_id, n:0, last:0 }); e.n++; e.last = Math.max(e.last, new Date(r[col]).getTime() || 0); });
    return Object.values(m).sort((x,y)=> y.n-x.n || x.last-y.last).slice(0,3);
  };
  const best = {};
  (eRes.data || []).forEach(r=>{ if(!best[r.seller_id] || r.snap_price > best[r.seller_id].price) best[r.seller_id] = { id:r.seller_id, price:r.snap_price||0, item:r.snap_item_name||'' }; });
  const exp = Object.values(best).sort((x,y)=> y.price-x.price).slice(0,3);
  const ids = [...new Set([...rank(sRes.data,'updated_at'), ...rank(uRes.data,'created_at'), ...exp].map(x=>x.id))];
  let shopById = {}, profById = {};
  if(ids.length){
    const [{ data: profs }, { data: shops }] = await Promise.all([
      sb.from('profiles').select('id,discord_username,rsi_handle').in('id', ids),
      sb.from('marketplace_shops').select('id,shop_name,logo_url,theme_color').in('id', ids)
    ]);
    (profs||[]).forEach(x=>{ profById[x.id] = x; }); (shops||[]).forEach(x=>{ shopById[x.id] = x; });
  }
  const data = { sales: rank(sRes.data,'updated_at'), ups: rank(uRes.data,'created_at'), exp, shopById, profById };
  lbCache[off] = { at: Date.now(), data };
  return data;
}
function lbWeekTexts(off){
  const d = T[LANG], wk = lbWeek(off), loc = LANG==='fr' ? 'fr-FR' : 'en-GB';
  const f = (dt,o) => new Intl.DateTimeFormat(loc, Object.assign({ timeZone:'UTC' }, o)).format(dt);
  const diffM = wk.mon.getUTCMonth() !== wk.sun.getUTCMonth();
  const s1 = f(wk.mon, Object.assign({ weekday:'long', day:'numeric' }, diffM ? { month:'long' } : {}));
  const s2 = f(wk.sun, { weekday:'long', day:'numeric', month:'long' });
  const long = LANG==='fr' ? `du ${s1} au ${s2}` : `${s1} to ${s2}`;
  const mon = f(wk.sun, { month:'short' }).replace('.','').toUpperCase();
  const short = `${f(wk.mon, Object.assign({ day:'numeric' }, diffM ? { month:'short' } : {})).replace('.','').toUpperCase()} → ${f(wk.sun,{day:'numeric'})} ${mon}`;
  let left = '', leftS = '';
  if(off===0){ const ms = Math.max(0, wk.end - Date.now()), dd = Math.floor(ms/864e5), hh = Math.floor(ms%864e5/36e5); left = `${dd} ${d.lbDayU} ${hh} h`; }
  return { long, short, left };
}
function lbRenderHead(off){
  const d = T[LANG], seg = $('lbSeg'), wk = $('lbWk'); if(!seg || !wk) return;
  seg.innerHTML = `<button type="button" class="${off===0?'on':''}" onclick="setLbWeek(0)"><span class="lb-s-d">${d.lbTabThis}</span><span class="lb-s-m">${d.lbTabThisS}</span></button><button type="button" class="${off===-1?'on':''}" onclick="setLbWeek(-1)"><span class="lb-s-d">${d.lbTabLast}</span><span class="lb-s-m">${d.lbTabLastS}</span></button>`;
  const t = lbWeekTexts(off);
  wk.className = 'lb-wk' + (off===0 ? '' : ' end');
  wk.innerHTML = off===0
    ? `<i></i><span class="d"><b>${d.lbWkNow}</b> ${t.long} · ${d.lbEndsIn} ${t.left}</span><span class="m"><b>${t.short}</b> · ${d.lbEndsInS} ${t.left.toUpperCase()}</span>`
    : `<i></i><span class="d"><b>${d.lbWkEnded}</b> ${t.long}</span><span class="m"><b>${t.short}</b> · ${d.lbWkEnded}</span>`;
}
function setLbWeek(off){ lbWeekOff = off; loadShopLeaderboard(); }
async function loadShopLeaderboard(){
  const grid = $('shopLeaderboardGrid'); if(!grid) return;
  const d = T[LANG], off = lbWeekOff, my = ++lbToken;
  lbRenderHead(off);
  if(!grid.children.length) grid.innerHTML = `<p class="muted" style="grid-column:1/-1;">…</p>`;
  let data;
  try{ data = await lbFetch(off); }catch(e){ console.error(e); return; }
  if(my !== lbToken) return;
  const info = id => {
    const sh = data.shopById[id], pr = data.profById[id];
    const name = (sh && sh.shop_name) || (pr && (pr.rsi_handle || pr.discord_username)) || '—';
    return { name, col: normalizeShopColor(sh && sh.theme_color), logo: sh && sh.logo_url, letter: (name[0]||'?').toUpperCase() };
  };
  const slot = (label, suf, list, valHtml, itemHtml, emptyMsg) => {
    if(!list.length) return `<div class="lb-empty"><b>${off===0 ? d.lbEmptyT : d.lbEmptyOldT}</b>${off===0 ? emptyMsg : d.lbNoDataYet}</div>`;
    const w = list[0], i = info(w.id);
    const logo = i.logo ? `<img loading="lazy" decoding="async" src="${escHtml(i.logo)}" alt="">` : i.letter;
    const tag = off===0 ? `<span class="lb-suf">${suf}</span>` : `<span class="lb-fin">${d.lbFinal}</span>`;
    return `<div class="lb-slot" style="--c:${i.col}">
      <div class="lb-lbl">${label}${tag}</div>
      <div class="lb-top"><button type="button" class="lb-logo" onclick="openSellerShop('${w.id}')" aria-label="${escHtml(i.name)}">${logo}</button><div class="lb-mid"><div class="lb-name">${escHtml(i.name)}</div><div class="lb-val">${valHtml(w)}</div><div class="lb-item">${itemHtml ? itemHtml(w) : ''}</div></div></div>
      <div class="lb-rks">${[1,2].map(k=>{ const r = list[k]; if(!r) return `<div class="lb-rk ph"><i>${k+1}</i><span class="lb-logo s">·</span><span class="n">—</span></div>`; const j = info(r.id); return `<div class="lb-rk" onclick="openSellerShop('${r.id}')"><i>${k+1}</i><span class="lb-logo s" style="--c:${j.col}">${j.letter}</span><span class="n">${escHtml(j.name)}</span><b>${valHtml(r, true)}</b></div>`; }).join('')}</div>
    </div>`;
  };
  grid.innerHTML = [
    slot(d.lbLblSales, d.lbThisWeekSuf, data.sales, (r,mini)=> mini ? r.n : `${r.n} <small>${d.lbSalesWord}</small>`, null, d.lbEmptySales),
    slot(d.lbLblUpvotes, d.lbThisWeekSuf, data.ups, (r,mini)=> mini ? r.n : `${r.n} <small>${d.lbUpvotesWord}</small>`, null, d.lbEmptyUps),
    slot(d.lbLblPrice, d.lbThisWeekSuf, data.exp, (r)=> fmtNum(r.price), r=> escHtml(r.item), d.lbEmptyPrice)
  ].join('');
  grid.scrollLeft = 0;
  const dots = $('lbDots'), n = grid.querySelectorAll('.lb-slot, .lb-empty').length;
  if(dots){ dots.innerHTML = Array.from({length:n}, (_,k)=>`<i class="${k===0?'on':''}"></i>`).join(''); }
  if(!grid.__lbScroll){
    grid.__lbScroll = true;
    grid.addEventListener('scroll', ()=>{ const f = grid.firstElementChild; if(!f) return; const step = f.offsetWidth + 10, k = Math.round(grid.scrollLeft / step); const dd = $('lbDots'); if(dd) [...dd.children].forEach((x,j)=> x.classList.toggle('on', j===k)); }, { passive:true });
  }
}
// --- SHOP DU JOUR : tiré au sort une fois par jour (RPC get_shop_of_the_day, mémorisé en base pour que ce soit le même pour tout le monde) ---
let sotdCache = { day:'', id:null, promise:null }, sotdTimer = 0;
function getSotdId(){
  const day = lbDayKey();
  if(sotdCache.day === day && sotdCache.promise) return sotdCache.promise;
  const pr = (async()=>{
    try{
      const { data, error } = await sb.rpc('get_shop_of_the_day');
      if(error || !data){ if(error) console.warn('shop of the day:', error.message); sotdCache.promise = null; return null; }
      sotdCache.id = data; return data;
    }catch(e){ sotdCache.promise = null; return null; }
  })();
  sotdCache = { day, id:null, promise:pr };
  return pr;
}
function sotdTimeLeft(){
  const q = lbParts(Date.now()), nx = new Date(Date.UTC(q.y, q.m-1, q.d+1));
  const ms = Math.max(0, lbMidnight(nx.getUTCFullYear(), nx.getUTCMonth()+1, nx.getUTCDate()) - Date.now());
  return `${Math.floor(ms/36e5)} H ${String(Math.floor(ms%36e5/6e4)).padStart(2,'0')}`;
}
async function loadShopOfTheDay(){
  const strip = $('shopOfDayStrip'); if(!strip) return;
  const d = T[LANG];
  const id = await getSotdId();
  if(!id){ strip.hidden = true; return; }
  const [{ data: shop }, { data: lst }, { data: sales }] = await Promise.all([
    sb.from('marketplace_shops').select('id,shop_name,logo_url,theme_color,description,location_system,location_name,created_at').eq('id', id).maybeSingle(),
    sb.from('marketplace_listings').select('id,item_name,price,photo_url').eq('seller_id', id).eq('is_deleted', false).order('created_at',{ascending:false}).limit(60),
    sb.from('marketplace_inquiries').select('id').eq('seller_id', id).eq('status','completed')
  ]);
  if(!shop){ strip.hidden = true; return; }
  const items = lst || [], nSales = (sales || []).length, nItems = items.length;
  const col = normalizeShopColor(shop.theme_color), name = shop.shop_name || '—';
  const logo = shop.logo_url ? `<img loading="lazy" decoding="async" src="${escHtml(shop.logo_url)}" alt="">` : escHtml((name[0]||'?').toUpperCase());
  const loc = [shop.location_system, shop.location_name].filter(Boolean).join(' · ');
  const desc = [shop.description, loc].filter(Boolean).join(' · ');
  const sub = [shop.description, shop.location_name, nItems + ' ' + d.sotdItemsS].filter(Boolean).join(' · ');
  let since = '';
  if(shop.created_at){ const dt = new Date(shop.created_at); if(!isNaN(dt)) since = `<span>${d.sotdSince} ${escHtml(new Intl.DateTimeFormat(LANG==='fr'?'fr-FR':'en-GB',{month:'short',year:'numeric'}).format(dt).replace('.','').toUpperCase())}</span>`; }
  const thumbs = items.slice(0,3).map(l=>`<div class="sotd-it"><div class="sotd-im${l.photo_url?'':' ph'}">${l.photo_url?`<img src="${escHtml(l.photo_url)}" alt="" loading="lazy">`:''}</div><div class="sotd-itn">${escHtml(l.item_name||'')}</div><div class="sotd-itp">${fmtNum(l.price||0)}</div></div>`).join('');
  strip.style.setProperty('--c', col);
  strip.innerHTML = `<div class="sotd-l"><span class="sotd-tag"><span>${d.sotdTag1}</span><span>${d.sotdTag2}</span></span><div class="sotd-t" id="sotdTimer">${d.sotdChange} ${sotdTimeLeft()}</div></div>
    <div class="lb-logo b">${logo}</div>
    <div class="sotd-m"><div class="sotd-name">${escHtml(name)}</div><div class="sotd-desc">${escHtml(desc)}</div><div class="sotd-sub-m">${escHtml(sub)}</div>
      <div class="sotd-st"><span>${nItems} ${d.sotdItems}</span><span>${nSales} ${d.sotdSales}</span>${since}</div></div>
    <div class="sotd-items">${thumbs}</div>
    <button type="button" class="sotd-btn" aria-label="${escHtml(d.sotdVisit)}"><span class="t">${d.sotdVisit}</span><span class="a">▸</span></button>`;
  strip.onclick = () => openSellerShop(id);
  strip.hidden = false;
  clearInterval(sotdTimer);
  sotdTimer = setInterval(()=>{ const t = $('sotdTimer'); if(!t || strip.hidden){ clearInterval(sotdTimer); return; } t.textContent = d.sotdChange + ' ' + sotdTimeLeft(); }, 30000);
  // le vendeur tiré au sort est prévenu une fois dans la journée
  try{
    if(session && session.user && session.user.id === id){
      const k = 'sotdSeen', day = lbDayKey();
      if(localStorage.getItem(k) !== day){ localStorage.setItem(k, day); toastShow(d.sotdYou); }
    }
  }catch(e){}
}
// badge ★ SHOP DU JOUR sur la page d'un shop
function sotdBadgeUpdate(shopId){
  const b = $('shopSotdBadge'); if(!b) return;
  b.hidden = true;
  if(!shopId) return;
  getSotdId().then(id=>{ if(id && id===shopId){ b.textContent = T[LANG].sotdBadge; b.hidden = false; } });
}
// Tri + recherche. Sans recherche : on trie le feed déjà chargé (200 dernières annonces).
// Avec une recherche : on interroge toute la base (pas seulement les 200 dernières) pour ne rater aucun objet.
let marketplaceSearchDebounceTimer = null;
function onMarketplaceSearchInput(){
  clearTimeout(marketplaceSearchDebounceTimer);
  marketplaceSearchDebounceTimer = setTimeout(applyMarketplaceFilters, 250);
}
async function applyMarketplaceFilters(){
  const box = $('marketplaceFeed'); if(!box) return;
  const d = T[LANG];
  const searchInput = $('marketplaceSearchInput');
  const q = searchInput ? searchInput.value.trim() : '';
  const catIds = catFilterIds('mkt');
  let list, sellerMap;
  // Avec une recherche OU une catégorie choisie : on interroge toute la base (le feed en cache ne contient que les 200 dernières annonces).
  if(q || catIds){
    box.innerHTML = `<p class="muted">…</p>`;
    let query = sb.from('marketplace_listings').select('*').eq('is_deleted', false);
    if(q) query = query.ilike('item_name', `%${q}%`);
    if(catIds) query = query.in('category_id', catIds);
    const { data, error } = await query.order('created_at',{ascending:false}).limit(q ? 60 : 100);
    if(error){ box.textContent = error.message; return; }
    list = data || [];
    const sellerIds = [...new Set(list.map(l=>l.seller_id))];
    const missingIds = sellerIds.filter(id => !marketplaceSellerMapCache[id]);
    if(missingIds.length){
      const [{ data: sellers }, { data: shops }] = await Promise.all([
        sb.from('profiles').select('id,discord_username,rsi_handle').in('id', missingIds),
        sb.from('marketplace_shops').select('id,shop_name').in('id', missingIds)
      ]);
      const shopNameMap = {}; (shops||[]).forEach(s=>shopNameMap[s.id]=s.shop_name);
      (sellers||[]).forEach(s=>{ marketplaceSellerMapCache[s.id] = { ...s, shop_name: shopNameMap[s.id] || null }; });
      (shops||[]).forEach(sh=>{ marketplaceSellerMapCache[sh.id] = { id:sh.id, ...(marketplaceSellerMapCache[sh.id]||{}), shop_name: sh.shop_name, theme_color: sh.theme_color, location_system: sh.location_system }; });
    }
    sellerMap = marketplaceSellerMapCache;
  } else {
    if(!marketplaceFeedCache.length){ box.innerHTML = `<p class="muted">${d.marketplaceEmpty}</p>`; return; }
    list = marketplaceFeedCache.slice();
    sellerMap = marketplaceSellerMapCache;
  }
  list.sort((a,b) => {
    if(marketplaceSortMode === 'price_asc') return (a.price||0) - (b.price||0);
    if(marketplaceSortMode === 'price_desc') return (b.price||0) - (a.price||0);
    if(marketplaceSortMode === 'oldest') return new Date(a.created_at) - new Date(b.created_at);
    return new Date(b.created_at) - new Date(a.created_at); // newest (défaut)
  });
  if(!list.length){ box.innerHTML = `<p class="muted">${d.mktNoResults}</p>`; return; }
  if(marketplaceSortMode === 'newest' || marketplaceSortMode === 'oldest') list = sortPhotosFirst(list);
  box.innerHTML = list.map(l => mktCardHtml(l, sellerMap, (q || catIds) ? new Set() : marketplaceUnreadSet)).join('');
}
function toggleMktFilterMenu(){ const c = $('mktCatMenu'); if(c) c.hidden = true; $('mktFilterMenu').hidden = !$('mktFilterMenu').hidden; }
document.addEventListener('click', (e) => {
  const menu = $('mktFilterMenu');
  if(!menu || menu.hidden) return;
  if(!menu.contains(e.target) && !e.target.closest('#mktFilterBtn')) menu.hidden = true;
});
function setMarketplaceSort(mode){
  marketplaceSortMode = mode;
  document.querySelectorAll('#mktFilterMenu button').forEach(b => b.classList.toggle('active', b.dataset.sort === mode));
  $('mktFilterMenu').hidden = true;
  applyMarketplaceFilters();
}
// --- FEED "RESSOURCES DEMANDÉES" (coté client) : ce que les vendeurs cherchent à acheter ---
let resourceRequestsFeedCache = [];
let resourceRequestsSellerMapCache = {};
let resourceRequestsShopMapCache = {};
let resourceRequestsUnreadSetCache = new Set();
// carte « objet recherché » : même composant, sans visuel ni étiquette de système
function wantedCardHtml(r, o){
  const d = T[LANG];
  o = o || {};
  const body = `<div class="ds-qty"><b>×${r.quantity || 1}</b><span>${d.ttWantedQty}</span></div>` +
    (r.price ? cardPriceHtml(r.price, '', d.ttOffered) : cardNegoHtml()) +
    (r.note ? `<p class="ds-card-note">${escHtml(r.note)}</p>` : '');
  return CUKit.card({ ...cardKind(r.category_id, d.ttWanted), cls:'is-wanted', attrs:o.attrs || '', side:o.side || '',
    title: r.item_name, body, by:o.by || '', acts:o.acts || '' });
}
function wantedProposeBtn(r){
  const d = T[LANG];
  if(!session) return `<button type="button" class="btn-secondary" onclick="needLogin('offer')">${d.ttHaveIt}</button>`;
  if(session.user.id === r.seller_id) return '';
  return `<button type="button" class="btn-primary" onclick="openResourceOfferModal(this)" data-request-id="${r.id}" data-item-name="${escHtml(r.item_name)}" data-qty="${r.quantity}" data-seller-id="${r.seller_id}">${d.ttHaveIt}</button>`;
}
function resourceRequestCardHtml(r){
  const d = T[LANG];
  const who = { ...(resourceRequestsSellerMapCache[r.seller_id] || {}), ...(resourceRequestsShopMapCache[r.seller_id] || {}) };
  const isNew = resourceRequestsUnreadSetCache.has(r.id);
  return wantedCardHtml(r, { attrs: isNew ? ` onmouseenter="markResourceRequestSeen('${r.id}', this)"` : '', side: cardNewDot(isNew),
    by: cardByHtml(r.seller_id, who, d.ttBy), acts: wantedProposeBtn(r) });
}
async function loadResourceRequestsFeed(){
  const box = $('resourceRequestsFeed'); if(!box) return;
  const d = T[LANG];
  box.innerHTML = `<p class="muted">…</p>`;
  const { data, error } = await sb.from('resource_requests').select('*').eq('status','open').order('created_at',{ascending:false}).limit(50);
  if(error){
    if(!session){ box.innerHTML = `<div class="tt-lock"><p>${d.ttWantedLocked}</p><button type="button" class="tt-btn" onclick="needLogin('offer')">${d.ttCtaLogin}</button></div>`; return; }
    box.textContent = error.message; return;
  }
  const rows = (data || []).filter(r => !session || r.seller_id !== session.user.id);
  resourceRequestsFeedCache = rows;
  const currentIds = new Set(rows.map(r=>r.id));
  if(session){
    // Nettoie les notifications "ressource demandée" orphelines (requête close/supprimée depuis) pour
    // que la pastille de l'onglet ne reste pas bloquée sur une carte qui n'existe plus.
    const { data: unreadRowsAll } = await sb.from('notifications').select('id,ref_id').eq('user_id',session.user.id).eq('category','client_resources').eq('read',false);
    const staleNotifIds = (unreadRowsAll||[]).filter(n => !n.ref_id || !currentIds.has(n.ref_id)).map(n=>n.id);
    if(staleNotifIds.length){
      await sb.from('notifications').update({read:true}).in('id', staleNotifIds);
      refreshNotifBadges();
    }
  }
  if(!rows.length){ box.innerHTML = `<p class="muted">${d.noOpenResourceRequests}</p>`; return; }
  const sellerIds = [...new Set(rows.map(r=>r.seller_id))];
  const [{ data: sellers }, { data: shops }, unreadRows] = await Promise.all([
    sb.from('profiles').select('id,discord_username,rsi_handle').in('id', sellerIds),
    sb.from('marketplace_shops').select('id,shop_name,theme_color,location_system').in('id', sellerIds),
    session ? sb.from('notifications').select('ref_id').eq('user_id',session.user.id).eq('category','client_resources').eq('read',false).then(r=>r.data||[]) : []
  ]);
  resourceRequestsSellerMapCache = {}; (sellers||[]).forEach(s=>resourceRequestsSellerMapCache[s.id]=s);
  resourceRequestsShopMapCache = {}; (shops||[]).forEach(s=>resourceRequestsShopMapCache[s.id]=s);
  resourceRequestsUnreadSetCache = new Set(unreadRows.map(n=>n.ref_id));
  box.className = 'resource-request-grid';
  applyResourceRequestsFilter();
}
let resourceRequestsSearchDebounceTimer = null;
function onResourceRequestsSearchInput(){
  clearTimeout(resourceRequestsSearchDebounceTimer);
  resourceRequestsSearchDebounceTimer = setTimeout(applyResourceRequestsFilter, 200);
}
function applyResourceRequestsFilter(){
  const box = $('resourceRequestsFeed'); if(!box) return;
  const d = T[LANG];
  const searchInput = $('resourceRequestsSearchInput');
  const q = searchInput ? searchInput.value.trim().toLowerCase() : '';
  const list = q ? resourceRequestsFeedCache.filter(r => (r.item_name||'').toLowerCase().includes(q)) : resourceRequestsFeedCache;
  if(!list.length){ box.innerHTML = `<p class="muted">${q ? d.mktNoResults : d.noOpenResourceRequests}</p>`; return; }
  box.innerHTML = list.map(resourceRequestCardHtml).join('');
}
async function markResourceRequestSeen(reqId, cardEl){
  const dot = cardEl.querySelector('.new-order-dot');
  if(!dot) return;
  dot.remove();
  cardEl.onmouseenter = null;
  if(!session) return;
  await sb.from('notifications').update({read:true}).eq('user_id',session.user.id).eq('category','client_resources').eq('ref_id', reqId).eq('read',false);
  refreshNotifBadges();
}
async function markListingSeen(listingId, cardEl){
  const dot = cardEl.querySelector('.new-order-dot');
  if(!dot) return;
  dot.remove();
  cardEl.onmouseenter = null;
  marketplaceUnreadSet.delete(listingId);
  if(!session) return;
  await sb.from('notifications').update({read:true}).eq('user_id',session.user.id).eq('category','client_new_listing').eq('ref_id', listingId).eq('read',false);
  refreshNotifBadges();
}
// --- PROPOSITION DE FOURNITURE (un client répond à une "ressource demandée" d'un vendeur) ---
let resourceOfferModalRequestId = null;
let resourceOfferModalSellerId = null;
function openResourceOfferModal(btn){
  if(!session) return;
  resourceOfferModalRequestId = btn.dataset.requestId;
  resourceOfferModalSellerId = btn.dataset.sellerId;
  $('resourceOfferModalTitle').textContent = `${btn.dataset.itemName} x${btn.dataset.qty}`;
  $('resourceOfferModalMsg').value = '';
  $('resourceOfferModalPrice').value = '';
  $('resourceOfferModalOverlay').hidden = false;
}
function closeResourceOfferModal(){
  $('resourceOfferModalOverlay').hidden = true;
  resourceOfferModalRequestId = null;
  resourceOfferModalSellerId = null;
}
async function submitResourceOfferModal(){
  if(!session || !resourceOfferModalRequestId) return;
  const d = T[LANG];
  const message = $('resourceOfferModalMsg').value.trim();
  const priceVal = parseFloat($('resourceOfferModalPrice').value);
  const price = (!isNaN(priceVal) && priceVal > 0) ? priceVal : null;
  const { data: newOffer, error } = await sb.from('resource_offers').insert({
    request_id: resourceOfferModalRequestId, seller_id: resourceOfferModalSellerId, client_id: session.user.id,
    message: message || null, price, status: 'pending'
  }).select('id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  pushNotification(resourceOfferModalSellerId, 'seller_resource_offer', newOffer ? newOffer.id : null);
  toastShow(d.resourceOfferSent);
  closeResourceOfferModal();
  openMsgThreadForNewRequest(resourceOfferModalSellerId);
}
async function cancelResourceOffer(id){
  if(!await cuConfirm(T[LANG].confirmCancel)) return;
  const { error } = await sb.from('resource_offers').delete().eq('id', id).eq('status','pending');
  if(error){ alert('Erreur : '+error.message); return; }
  msgRefreshAfterAction();
}
// Le vendeur (celui qui a posté l'objet recherché) accepte/refuse une offre de fourniture reçue.
// Il n'existait jusqu'ici AUCUN moyen de le faire nulle part dans le site : ni bouton, ni fonction.
async function acceptResourceOffer(id){
  const { data, error } = await sb.from('resource_offers').update({ status:'accepted' }).eq('id', id).eq('status','pending').select('client_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.client_id, 'client_resource_offer', id);
  msgRefreshAfterAction();
}
async function rejectResourceOffer(id){
  const { data, error } = await sb.from('resource_offers').update({ status:'rejected' }).eq('id', id).eq('status','pending').select('client_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.client_id, 'client_resource_offer', id);
  msgRefreshAfterAction();
}
function inquiryStatusBadge(status){
  const d = T[LANG];
  return `<span class="inquiry-status ${status}">${(d.inquiryStatus && d.inquiryStatus[status]) || status}</span>`;
}
function inquiryItemName(r, listing){ return listing ? listing.item_name : (r.snap_item_name || '—'); }
function inquiryFinalPrice(r, listing){
  if(r.snap_price != null) return Number(r.snap_price);
  if(r.offer_price != null) return Number(r.offer_price);
  return listing ? Number(listing.price) : null;
}
async function buyerRequestDelivery(id){
  const { data, error } = await sb.from('marketplace_inquiries').update({ wants_courier:true, updated_at: new Date().toISOString() }).eq('id', id).select('seller_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.seller_id, 'seller_marketplace', id);
  sweep(); msgRefreshAfterAction();
}
async function cancelInquiry(id){
  if(!await cuConfirm(T[LANG].confirmCancelInquiry)) return;
  const { data: inquiry, error: iErr } = await sb.from('marketplace_inquiries').select('order_id').eq('id', id).maybeSingle();
  if(iErr){ alert('Erreur : '+iErr.message); return; }
  const { data, error } = await sb.from('marketplace_inquiries').update({ status:'cancelled', updated_at: new Date().toISOString() }).eq('id', id).select('seller_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  // Si un coursier avait déjà été sollicité pour cette vente, on annule aussi la course et on le prévient
  // (le coursier n'a rien acheté sur une vente marketplace, il n'est donc pas pénalisé par cette annulation).
  if(inquiry && inquiry.order_id){
    const { data: orderRow } = await sb.from('orders').update({ status:'cancelled', updated_at: new Date().toISOString() }).eq('id', inquiry.order_id).select('courier_id').maybeSingle();
    if(orderRow && orderRow.courier_id) pushNotification(orderRow.courier_id, 'client_orders');
  }
  if(data) pushNotification(data.seller_id, 'seller_marketplace', id);
  sweep(); msgRefreshAfterAction();
}
async function buyerAcceptCounter(id, counterPrice){
  const { data, error } = await sb.from('marketplace_inquiries').update({ status:'accepted', offer_price: counterPrice, updated_at: new Date().toISOString() }).eq('id', id).select('seller_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.seller_id, 'seller_marketplace', id);
  sweep(); msgRefreshAfterAction();
}
async function buyerRejectCounter(id){
  const { data, error } = await sb.from('marketplace_inquiries').update({ status:'rejected', updated_at: new Date().toISOString() }).eq('id', id).select('seller_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.seller_id, 'seller_marketplace', id);
  sweep(); msgRefreshAfterAction();
}

// --- DASHBOARD VENDEUR ---
// Couleur de boutique : hexa libre (roue + code), indépendante du thème du site.
// Les anciennes boutiques stockaient un nom de préréglage ('orange','vert',...) ; on les convertit à la volée.
const SHOP_COLOR_PRESETS = [
  { hex:'#ff8c1a', key:'solarOrange' },
  { hex:'#2fd9c4', key:'voidTeal' },
  { hex:'#c07bff', key:'plasmaViolet' },
  { hex:'#39ff6a', key:'nyxGreen' },
  { hex:'#ff5050', key:'pyroRed' },
  { hex:'#4fc8ff', key:'stantonBlue' },
  { hex:'#f2f2f2', key:'quantumWhite' },
  { hex:'#ff4fc3', key:'cometMagenta' },
];
const LEGACY_SHOP_COLOR_MAP = { orange:'#ff8c1a', vert:'#39ff6a', bleu:'#4fc8ff', violet:'#c07bff', blanc:'#f2f2f2', jaune:'#ffcf40' };
const DEFAULT_SHOP_COLOR = '#ff8c1a';
// Petite icône "pin" pixel-art (pas d'emoji) réutilisée pour le tag de localisation de boutique.
const SHOP_LOC_PIN_ICON = `<svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">
  <rect x="6" y="2" width="4" height="2"/><rect x="4" y="4" width="8" height="5"/><rect x="6" y="9" width="4" height="2"/><rect x="7" y="11" width="2" height="3"/>
</g></svg>`;
// --- THÈMES DÉBLOQUABLES : certaines couleurs/textures se gagnent par succès, nombre de ventes ou upvotes ---
// Les valeurs déjà enregistrées sur une boutique existante restent utilisables (rien n'est retiré à personne).
// Tout ce qui existait avant est libre pour tout le monde. Les NOUVEAUX thèmes/textures/cadres verrouillés se déclarent ici.
const SHOP_COLOR_UNLOCKS = {};
const SHOP_TEXTURE_UNLOCKS = {};
const SHOP_CUSTOM_COLOR_UNLOCK = null;
// Retour en arrière : mettre true pour retrouver l'ancienne animation d'un cadre (les anciennes versions sont toujours dans le code).
const FRAME_LEGACY = { trail:false, shield:false, ammo:false, route:false, crates:false, coins:false, forge:false };
const FRAME_NEW_KIND = { trail:'fly', shield:'alien', ammo:'army', route:'warp', crates:'dropoff', coins:'handshake', forge:'forge2' };
const SHOP_FRAMES = [
  // du plus simple au plus détaillé ; pyro / stanton / nyx restent toujours côte à côte
  { key:'none', nameKey:'frameNone' },
  { key:'drops', nameKey:'frameDrops', unlock:{ sales:5 } },
  { key:'orbit', nameKey:'frameOrbit', unlock:{ upvotes:2 } },
  { key:'neon', nameKey:'frameNeon', unlock:{ upvotes:5 } },
  { key:'flash', nameKey:'frameFlash', unlock:{ ach:'couldnt_be_bothered' } },
  { key:'bolts', nameKey:'frameBolts', unlock:{ cach:'lightning' } },
  { key:'glitch', nameKey:'frameGlitch', unlock:{ ach:'jawas_food', both:true } },
  { key:'fifteen', nameKey:'frameFifteen', unlock:{ ach:'pockets_full' } },
  { key:'hearts', nameKey:'frameHearts', unlock:{ ach:'made_with_love' } },
  { key:'shatter', nameKey:'frameShatter', unlock:{ ach:'your_wish' } },
  { key:'route', nameKey:'frameRoute', unlock:{ cach:'this_is_the_way' } },
  { key:'ammo', nameKey:'frameAmmo', unlock:{ cach:'raising_army' } },
  { key:'coins', nameKey:'frameCoins', unlock:{ ach:'first_sale' } },
  { key:'shield', nameKey:'frameShield', unlock:{ ach:'better_than_wikelo' } },
  { key:'pyro', nameKey:'framePyro', unlock:{ cach:'pyrolowda' } },
  { key:'stanton', nameKey:'frameStanton', unlock:{ cach:'stantawalla' } },
  { key:'nyx', nameKey:'frameNyx', unlock:{ cach:'keegabelta' } },
  { key:'forge', nameKey:'frameForge', unlock:{ ach:'crafter_confirmed' } },
  { key:'crates', nameKey:'frameCrates', unlock:{ cach:'first_delivery' } },
  { key:'trail', nameKey:'frameTrail', unlock:{ rank:'trader', sales:5 } },
  { key:'skyline', nameKey:'frameSkyline', unlock:{ upvotes:10 } },
  { key:'cliff', nameKey:'frameCliff', unlock:{ upvotes:8 } },
  { key:'cockpit', nameKey:'frameCockpit', unlock:{ crank:'junior' } },
  { key:'godray', nameKey:'frameGodray', unlock:{ cach:'dangerous_deliveries' } },
  { key:'cavern', nameKey:'frameCavern', unlock:{ rank:'merchant', sales:15 } },
];
let selectedShopFrame = 'none', shopSavedFrame = null, shopHasFrameColumn = false;
let shopUnlockCtx = { sales:0, upvotes:0, ach:new Set(), cach:new Set(), admin:false };
let shopSavedColor = null, shopSavedTexture = null;
function unlockRuleMet(rule){
  if(!rule || shopUnlockCtx.admin) return true;
  if(rule.rank || rule.sales) return shopUnlockCtx.sales >= rule.sales;
  if(rule.upvotes) return shopUnlockCtx.upvotes >= rule.upvotes;
  if(rule.ach) return shopUnlockCtx.ach.has(rule.ach) || (!!rule.both && shopUnlockCtx.cach.has(rule.ach));
  if(rule.cach) return shopUnlockCtx.cach.has(rule.cach);
  if(rule.crank) return shopUnlockCtx.cach.has('five_deliveries') || shopUnlockCtx.cach.has('veteran'); // rang Junior = 5 livraisons terminées
  return true;
}
function unlockRuleText(rule){
  const d = T[LANG];
  if(!rule) return '';
  if(rule.rank) return d.unlockRank + ((d.sellerRankLabels && d.sellerRankLabels[rule.rank]) || rule.rank);
  if(rule.crank) return d.unlockCRank + ((d.rankLabels && d.rankLabels[rule.crank]) || rule.crank);
  if(rule.cach) return d.unlockCAch + ((d.achvLabels && d.achvLabels[rule.cach]) || rule.cach);
  if(rule.sales) return d.unlockSales.replace('{n}', rule.sales);
  if(rule.upvotes) return d.unlockUpvotes.replace('{n}', rule.upvotes);
  if(rule.ach) return d.unlockAch + ((d.sellerAchvLabels && d.sellerAchvLabels[rule.ach]) || rule.ach);
  return '';
}
function presetColorKey(hex){ const c = SHOP_COLOR_PRESETS.find(x => x.hex === hex); return c ? c.key : null; }
function colorAllowed(hex){
  hex = (hex||'').toLowerCase();
  if(hex === shopSavedColor) return true;
  const key = presetColorKey(hex);
  if(key) return unlockRuleMet(SHOP_COLOR_UNLOCKS[key]);
  return unlockRuleMet(SHOP_CUSTOM_COLOR_UNLOCK);
}
function frameDef(key){ return SHOP_FRAMES.find(f => f.key === key); }
function frameAllowed(key){ const f = frameDef(key); return !f || key === 'none' || key === shopSavedFrame || unlockRuleMet(f.unlock); }
function textureAllowed(key){ return key === shopSavedTexture || unlockRuleMet(SHOP_TEXTURE_UNLOCKS[key]); }
async function loadShopUnlockCtx(){
  const ctx = { sales:0, upvotes:0, ach:new Set(), cach:new Set(), admin: !!(profile && profile.role === 'admin') };
  try{
    const [stats, ach, cRes] = await Promise.all([fetchSellerShopStats(session.user.id), fetchUnlockedSellerAchievements(session.user.id), sb.from('courier_achievements').select('key').eq('courier_id', session.user.id)]);
    ctx.cach = new Set(((cRes && cRes.data) || []).map(r => r.key));
    if(stats){ ctx.sales = stats.salesCount || 0; ctx.upvotes = stats.upvoteCount || 0; }
    ctx.ach = ach instanceof Set ? ach : new Set(ach || []);
  }catch(e){}
  shopUnlockCtx = ctx;
}
// Pose (ou retire) la couche de cadre décorative sur une carte ou un logo.
// --- Vaisseau + traînée : un seul moteur d'animation partagé (une boucle pour toutes les cartes affichées) ---
const shipTrailInstances = new Set(); let shipTrailRaf = null, shipTrailLast = 0;
const shipTrailIO = (typeof IntersectionObserver !== 'undefined') ? new IntersectionObserver(entries => entries.forEach(en => { const i = en.target.__shipInst; if(i) i.visible = en.isIntersecting; })) : null;
function observeShipInst(inst, el){ if(!shipTrailIO || !el) return; el.__shipInst = inst; shipTrailIO.observe(el); }
function shipTrailTick(ts){
  const dt = Math.min(.05, Math.max(0, (ts - shipTrailLast) / 1000) || .016) * (window.__ts || 1); shipTrailLast = ts;
  shipTrailInstances.forEach(inst => { if(!inst.canvas.isConnected){ shipTrailInstances.delete(inst); if(shipTrailIO && inst.obsEl) shipTrailIO.unobserve(inst.obsEl); return; } if(inst.visible === false) return; inst.step(dt, ts); });
  shipTrailRaf = (shipTrailInstances.size && !document.hidden) ? requestAnimationFrame(shipTrailTick) : null;
}
document.addEventListener('visibilitychange', () => { if(!document.hidden && shipTrailInstances.size && !shipTrailRaf){ shipTrailLast = performance.now(); shipTrailRaf = requestAnimationFrame(shipTrailTick); } });
function startShipTrail(layer){
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute; inset:0; width:100%; height:100%;'; layer.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const inst = { canvas, W:0, H:0, pts:[], x:0, y:0, ang:Math.random()*6.283, tx:0, ty:0, nextPick:0, color:'#fff', colorAge:99, ready:false };
  const pickTarget = (now) => { inst.tx = inst.W*(.06+Math.random()*.88); inst.ty = inst.H*(.1+Math.random()*.8); inst.nextPick = now + 1800 + Math.random()*2600; };
  inst.step = (dt, now) => {
    const w = layer.clientWidth, h = layer.clientHeight;
    if(!w || !h) return; // vue masquée : on attend
    const dpr = window.devicePixelRatio || 1;
    if(w !== inst.W || h !== inst.H){ inst.W = w; inst.H = h; canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); if(!inst.ready){ inst.x = w*(.15+Math.random()*.7); inst.y = h*(.2+Math.random()*.6); inst.ready = true; pickTarget(now); } }
    if(++inst.colorAge > 90){ inst.color = (getComputedStyle(layer).getPropertyValue('--accent') || '#fff').trim() || '#fff'; inst.colorAge = 0; }
    const speed = Math.max(70, Math.min(210, (inst.W + inst.H) * .18));
    const m = Math.max(6, Math.min(13, Math.min(inst.W, inst.H)/10));
    // trajectoire droite, façon écran de veille DVD : le vaisseau rebondit sur les bords et repart dans une nouvelle direction
    if(!inst.dvd){ inst.dvd = true; inst.ang = Math.PI/4 + Math.floor(Math.random()*4)*Math.PI/2 + (Math.random()-.5)*.5; }
    let vx = Math.cos(inst.ang), vy = Math.sin(inst.ang);
    inst.x += vx*speed*dt; inst.y += vy*speed*dt;
    let bounced = false;
    if(inst.x < m){ inst.x = m; vx = Math.abs(vx); bounced = true; } else if(inst.x > inst.W-m){ inst.x = inst.W-m; vx = -Math.abs(vx); bounced = true; }
    if(inst.y < m){ inst.y = m; vy = Math.abs(vy); bounced = true; } else if(inst.y > inst.H-m){ inst.y = inst.H-m; vy = -Math.abs(vy); bounced = true; }
    if(bounced){
      let a = Math.atan2(vy, vx) + (Math.random()-.5)*.7; vx = Math.cos(a); vy = Math.sin(a);
      if(inst.x <= m+1) vx = Math.abs(vx); if(inst.x >= inst.W-m-1) vx = -Math.abs(vx); if(inst.y <= m+1) vy = Math.abs(vy); if(inst.y >= inst.H-m-1) vy = -Math.abs(vy);
      if(Math.abs(vy) < .3) vy = (vy < 0 ? -1 : 1)*.3; if(Math.abs(vx) < .3) vx = (vx < 0 ? -1 : 1)*.3;
      inst.ang = Math.atan2(vy, vx);
    }
    inst.pts.push({ x:inst.x, y:inst.y, t:now });
    const life = 1300; while(inst.pts.length && now - inst.pts[0].t > life) inst.pts.shift();
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,inst.W,inst.H);
    ctx.strokeStyle = inst.color; ctx.fillStyle = inst.color; ctx.lineCap = 'round'; ctx.shadowColor = inst.color;
    const sz = Math.max(6, Math.min(13, Math.min(inst.W, inst.H) / 10));
    for(let i=1;i<inst.pts.length;i++){
      const a = inst.pts[i-1], b = inst.pts[i], age = (now - b.t) / life, k = Math.max(0, 1-age);
      ctx.globalAlpha = Math.pow(k, 1.4) * .95; ctx.lineWidth = .8 + k * sz * .32; ctx.shadowBlur = 8*k;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.globalAlpha = 1; ctx.shadowBlur = 10;
    ctx.save(); ctx.translate(inst.x, inst.y); ctx.rotate(inst.ang);
    ctx.beginPath(); ctx.moveTo(sz, 0); ctx.lineTo(-sz*.7, -sz*.62); ctx.lineTo(-sz*.7, sz*.62); ctx.closePath(); ctx.fill();
    ctx.restore();
  };
  inst.obsEl = layer; observeShipInst(inst, layer);
  shipTrailInstances.add(inst);
  if(!shipTrailRaf){ shipTrailLast = performance.now(); shipTrailRaf = requestAnimationFrame(shipTrailTick); }
}
// --- Scènes pixel-art (pièces, caisses, éclairs, munitions, itinéraire) : même moteur partagé que le vaisseau ---
const PX_BMP = {
  coin:  ['..####..','.#....#.','#..##..#','#.####.#','#.####.#','#..##..#','.#....#.','..####..'],
  crate: ['########','##....##','#.#..#.#','#..##..#','#..##..#','#.#..#.#','##....##','########'],
  heart: ['.##.##.','#######','#######','.#####.','..###..','...#...'],
  anvil: ['############..','.############.','...########...','....######....','....######....','..##########..'],
  d1: ['.#.','##.','.#.','.#.','###'], d5: ['###','#..','###','..#','###'],
  bullet:['.#.','###','###','###','###','...','###','###','###']
};
let SHIP_MESH = null;
const buildShipMesh = () => {
  const V = { sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], cross:(a,b)=>[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2] };
  const F = [];
  const add = (v, k, ds, c) => { c = c || [0,0,0]; const fc = [0,1,2].map(i => v.reduce((a,q) => a + q[i], 0)/v.length); let n = V.cross(V.sub(v[1], v[0]), V.sub(v[2], v[0])); const l = Math.hypot(n[0],n[1],n[2]) || 1; n = [n[0]/l, n[1]/l, n[2]/l];
    if(!ds && V.dot(n, V.sub(fc, c)) < 0) n = [-n[0], -n[1], -n[2]]; F.push({ v, k, ds:!!ds, n, cm:fc }); };
  const st = [[2.7,.08,-.06,.12],[1.7,.3,-.28,.42],[.4,.45,-.42,.68],[-2.1,.45,-.42,.7]];
  for(let i=0;i<3;i++){ const [x0,t0,b0,w0] = st[i], [x1,t1,b1,w1] = st[i+1];
    add([[x0,t0,-w0],[x1,t1,-w1],[x1,t1,w1],[x0,t0,w0]], 'h'); add([[x0,b0,-w0],[x1,b1,-w1],[x1,b1,w1],[x0,b0,w0]], 'b');
    add([[x0,t0,w0],[x1,t1,w1],[x1,b1,w1],[x0,b0,w0]], 'h'); add([[x0,t0,-w0],[x1,t1,-w1],[x1,b1,-w1],[x0,b0,-w0]], 'h'); }
  add([[2.7,.08,-.12],[2.7,.08,.12],[2.7,-.06,.12],[2.7,-.06,-.12]], 'h');
  add([[1.6,.327,-.2],[1.0,.396,-.3],[1.0,.396,.3],[1.6,.327,.2]], 'g');                                    // verrière
  add([[-2.1,.38,-.7],[-2.1,.38,.7],[-2.1,.45,.7],[-2.1,.45,-.7]], 'h'); add([[-2.1,-.42,-.7],[-2.1,-.42,.7],[-2.1,-.3,.7],[-2.1,-.3,-.7]], 'h');   // cadre de la soute
  add([[-2.1,-.3,-.7],[-2.1,-.3,-.5],[-2.1,.38,-.5],[-2.1,.38,-.7]], 'h'); add([[-2.1,-.3,.5],[-2.1,-.3,.7],[-2.1,.38,.7],[-2.1,.38,.5]], 'h');
  add([[-2.1,-.3,-.5],[-.5,-.3,-.5],[-.5,-.3,.5],[-2.1,-.3,.5]], 'in', true); add([[-2.1,.38,-.5],[-.5,.38,-.5],[-.5,.38,.5],[-2.1,.38,.5]], 'in', true);   // intérieur de la soute
  add([[-2.1,-.3,-.5],[-.5,-.3,-.5],[-.5,.38,-.5],[-2.1,.38,-.5]], 'in', true); add([[-2.1,-.3,.5],[-.5,-.3,.5],[-.5,.38,.5],[-2.1,.38,.5]], 'in', true); add([[-.5,-.3,-.5],[-.5,-.3,.5],[-.5,.38,.5],[-.5,.38,-.5]], 'in', true);
  add([[-1.9,.375,-.12],[-.8,.375,-.12],[-.8,.375,.12],[-1.9,.375,.12]], 'lt', true);
  [-1,1].forEach(sd => {
    add([[.2,-.05,sd*.7],[-1.6,-.05,sd*.7],[-2.2,.1,sd*2.3],[-1.3,.1,sd*2.3]], 'h', true);                                                  // aile
    const x0 = -2.5, x1 = -1.4, y0 = -.2, y1 = .3, z0 = sd > 0 ? 1.0 : -1.45, z1 = sd > 0 ? 1.45 : -1.0, c = [(x0+x1)/2, (y0+y1)/2, (z0+z1)/2];   // nacelle
    add([[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]], 'h', false, c); add([[x0,y0,z0],[x1,y0,z0],[x1,y0,z1],[x0,y0,z1]], 'b', false, c);
    add([[x0,y0,z0],[x1,y0,z0],[x1,y1,z0],[x0,y1,z0]], 'h', false, c); add([[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]], 'h', false, c);
    add([[x1,y0,z0],[x1,y1,z0],[x1,y1,z1],[x1,y0,z1]], 'h', false, c); add([[x0,y0,z0],[x0,y1,z0],[x0,y1,z1],[x0,y0,z1]], 'n', false, c); });
  add([[-1.1,.45,0],[-2.1,.45,0],[-2.3,1.4,0],[-1.6,1.4,0]], 'h', true);                                                                          // dérive
  return F;
};
// --- aplats de couleur : teinte du shop → ton (0 = presque noir … 1 = presque blanc), contours remplis en « evenodd » ---
const vecRgb = hex => { const h = String(hex).replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map(x => x + x).join('') : h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const vecTone = (c, t) => { const mix = (a, b, k) => 'rgb(' + Math.round(a[0] + (b[0] - a[0])*k) + ',' + Math.round(a[1] + (b[1] - a[1])*k) + ',' + Math.round(a[2] + (b[2] - a[2])*k) + ')', dk = [8, 8, 13], md = [c[0]*.42, c[1]*.42, c[2]*.42], hi = [Math.min(255, c[0]*.72 + 22), Math.min(255, c[1]*.72 + 22), Math.min(255, c[2]*.72 + 22)];
  return t < .85 ? mix(dk, md, Math.pow(t/.85, 1.35)) : mix(md, hi, (t - .85)/.15); };
const vecRing = (g, p, k) => { const n = p.length/2, ex = (v, m) => v <= 2 ? -80 : v*k >= m - 3 ? m + 80 : v*k; for(let i = 0; i < n; i++){ const x = ex(p[i*2], 1920), y = ex(p[i*2 + 1], 1080); i ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); };
const vecStroke = (g, polys, k) => { g.beginPath(); polys.forEach(p => vecRing(g, p, k)); g.stroke(); };
const vecPaint = (g, polys, k) => { g.beginPath(); polys.forEach(p => vecRing(g, p, k)); g.fill('evenodd'); };
const flatCloud = (g, x, y, w, h, col, a, t, ph) => { const b = Math.sin(t*.45 + ph)*h*.05, P = [[-.5,0],[-.46,-.3],[-.32,-.48],[-.14,-.55 + b/h],[-.04,-.86],[.12,-.92],[.24,-.62 - b/h],[.4,-.42],[.47,-.2],[.5,0]].map(q => [x + q[0]*w, y + q[1]*h]);
  g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.fillStyle = col; g.globalAlpha = a; g.fill();
  g.beginPath(); g.moveTo(x - w*.5, y); g.lineTo(x + w*.5, y); g.lineTo(x + w*.34, y - h*.22); g.lineTo(x - w*.36, y - h*.2); g.closePath(); g.fillStyle = '#fff'; g.globalAlpha = a*.35; g.fill();
  g.beginPath(); P.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = a*2.4; g.stroke(); };
const vecFlat = (c, t) => { const hi = c.map(v => v*.35 + 95), dk = [16, 13, 26], q = Math.pow(t, 1.05)*.95; return 'rgb(' + dk.map((d, i) => Math.round(d + (hi[i] - d)*q)).join(',') + ')'; };
function startPixelScene(layer, kind){
  const canvas = document.createElement('canvas'); canvas.style.cssText = 'position:absolute; inset:0; width:100%; height:100%;';
  let mount = layer;
  if(['stanton','nyx','pyro','fly','alien','army','warp','dropoff','handshake','forge2','skyline','cliff','cockpit','godray','cavern'].includes(kind)){
    // Décor placé DERRIÈRE le contenu de la carte (z-index négatif dans l'hôte isolé) : le texte passe devant.
    const host = layer.parentElement; const back = document.createElement('div'); back.className = 'shop-frame-extra shop-frame-back';
    host.insertBefore(back, layer); if(getComputedStyle(host).isolation !== 'isolate') host.style.isolation = 'isolate'; mount = back;
  }
  mount.appendChild(canvas);
  const ctx = canvas.getContext('2d');
  const rnd = (a,b) => a + Math.random()*(b-a);
  const inst = { canvas, W:0, H:0, p:2, items:[], parts:[], spawnT:0, color:'#fff', colorAge:99, ready:false, S:{} };
  const burst = (x, y, n, sp, life, type) => { for(let i=0;i<n;i++){ const a = rnd(0, 6.283), v = rnd(.35,1)*sp; inst.parts.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, age:0, life:rnd(.6,1)*life, s:Math.random()<.35 ? inst.p*1.5 : inst.p, type:type||'px' }); } };
  const star4 = (x, y, r) => { ctx.beginPath(); ctx.moveTo(x, y-r); ctx.quadraticCurveTo(x, y, x+r, y); ctx.quadraticCurveTo(x, y, x, y+r); ctx.quadraticCurveTo(x, y, x-r, y); ctx.quadraticCurveTo(x, y, x, y-r); ctx.fill(); };
  const drawBmp = (bmp, cx, cy, p, sx, sc, rot) => {
    ctx.save(); ctx.translate(Math.round(cx), Math.round(cy)); if(rot) ctx.rotate(rot); ctx.scale(sx*sc, sc);
    const w = bmp[0].length, h = bmp.length;
    for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(bmp[y][x] === '#') ctx.fillRect((x-w/2)*p, (y-h/2)*p, p, p);
    ctx.restore();
  };
  const easeBack = t => { const c = 1.9; return 1 + (c+1)*Math.pow(t-1,3) + c*Math.pow(t-1,2); };
  const reset = () => {
    const { W, H, p } = inst; inst.items = []; inst.parts = []; inst.spawnT = 0; inst.S = {};
    if(kind === 'route') newRoute();
    if(kind === 'skyline'){
      // composition calquée sur la photo (2000x837) : tout est dessiné en coordonnées « image » puis cadré (cover) dans la carte
      const IW = 2000, IH = 837, sc = Math.max(W/IW, H/IH), vw = W/sc, vh = H/sc;
      const cxI = Math.max(vw/2, Math.min(IW - vw/2, 800)), cyI = Math.max(vh/2, Math.min(IH - vh/2, 440));
      inst.S = { t:0, s:sc, cxI, cyI, vl:cxI - vw/2, vr:cxI + vw/2, col:null, c:null, ships:[], shipT:rnd(.5, 1.5), bigT:rnd(7, 11), dots:[], dotT:0, smoke:[], smokeT:0, lookX:900, glitch:[], glitchT:0,
        clouds:Array.from({length:6}, () => ({ x:rnd(300, 1600), y:rnd(30, 250), w:rnd(120, 260), v:rnd(3, 8) })),
        blink:Array.from({length:60}, () => ({ x:rnd(480, 1520), y:rnd(250, 700), ph:rnd(0, 6.28), sp:rnd(.6, 2.2) })) };
      const S = inst.S;
      S.render = () => {
        const dpr = window.devicePixelRatio || 1, col = inst.color;
        const mk = () => { const cv = document.createElement('canvas'); cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); const g = cv.getContext('2d'); g.setTransform(dpr*sc, 0, 0, dpr*sc, dpr*(W/2 - cxI*sc), dpr*(H/2 - cyI*sc)); g.fillStyle = col; g.strokeStyle = col; return { cv, g }; };
        let seed = 5; const rs = () => (seed = (seed*16807) % 2147483647)/2147483647;
        // tour en perspective : face avant + face latérale dans l'ombre, étages, ailerons, fenêtres, néons, balcons
        const tw = (g, b) => { const base = 770, sw = b.sw === undefined ? Math.min(34, b.w*.2) : b.sw, a = b.a, tl = b.top, tr = b.tr === undefined ? b.top : b.tr;
          g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.moveTo(b.x, tl); g.lineTo(b.x + b.w, tr); g.lineTo(b.x + b.w, base); g.lineTo(b.x, base); g.closePath(); g.fill();
          g.fillStyle = '#000'; g.globalAlpha = .4; g.beginPath(); g.moveTo(b.x + b.w, tr); g.lineTo(b.x + b.w + sw, tr + sw*.3); g.lineTo(b.x + b.w + sw, base); g.lineTo(b.x + b.w, base); g.closePath(); g.fill();
          g.fillStyle = col; g.globalAlpha = a*.6; g.beginPath(); g.moveTo(b.x + b.w, tr); g.lineTo(b.x + b.w + sw, tr + sw*.3); g.lineTo(b.x + b.w + sw, base); g.lineTo(b.x + b.w, base); g.closePath(); g.fill();
          g.globalAlpha = Math.min(.9, a*2.6); g.fillRect(b.x + b.w - 1, tr, 2, base - tr); g.fillRect(b.x, Math.min(tl, tr), 1.5, base - Math.min(tl, tr)); g.beginPath(); g.moveTo(b.x, tl); g.lineTo(b.x + b.w, tr); g.lineTo(b.x + b.w + sw, tr + sw*.3); g.lineWidth = 1.6; g.stroke();
          if(b.fl !== 0){ g.globalAlpha = Math.min(.5, a*1.2); for(let y = Math.max(tl, tr) + 24; y < base; y += (b.fl || 22)) g.fillRect(b.x, y, b.w + sw, 1.2);
            g.globalAlpha = Math.min(.45, a*1.0); for(let x = b.x + b.w/5; x < b.x + b.w - 4; x += b.w/5) g.fillRect(x, Math.max(tl, tr), 1.5, base - Math.max(tl, tr)); }
          if(b.win){ g.globalAlpha = Math.min(.7, a*3); g.beginPath(); for(let y = Math.max(tl, tr) + 30; y < base - 20; y += (b.fl || 22)) for(let x = b.x + 8; x < b.x + b.w - 10; x += 16) if(rs() < b.win) g.rect(x, y, 7, 5); g.fill(); }
          (b.neon || []).forEach(y => { g.globalAlpha = .8; g.fillRect(b.x + 3, y, b.w - 6, 3); g.globalAlpha = .18; g.fillRect(b.x, y - 5, b.w + sw, 13); });
          (b.ledge || []).forEach(y => { g.globalAlpha = Math.min(.8, a*3.2); g.fillRect(b.x - 10, y, b.w + sw + 20, 6); g.globalAlpha = Math.min(.5, a*2); for(let x = b.x - 8; x < b.x + b.w + sw + 12; x += 12) g.fillRect(x, y + 6, 1.5, 14); });
          if(b.ladder){ g.globalAlpha = .6; g.fillRect(b.ladder, b.ladderTop, 1.5, 150); g.fillRect(b.ladder + 22, b.ladderTop, 1.5, 150); for(let y = b.ladderTop; y < b.ladderTop + 150; y += 10) g.fillRect(b.ladder, y, 22, 1); }
          if(b.ant){ g.globalAlpha = .55; g.fillRect(b.x + b.w*.6, Math.min(tl, tr) - b.ant, 2, b.ant); } };
        // fenêtre : lueur du ciel
        const far = mk(), mid = mk(), near = mk();
        far.g.globalAlpha = .045; far.g.beginPath(); far.g.moveTo(592, 58); far.g.lineTo(1180, 14); far.g.lineTo(2000, 14); far.g.lineTo(2000, 740); far.g.lineTo(980, 716); far.g.lineTo(330, 632); far.g.closePath(); far.g.fill();
        [[330,70,230],[400,60,140],[445,90,265],[540,70,195],[600,60,300],[1010,50,310],[1355,40,150],[1410,50,215],[1465,60,120],[1500,40,200],[760,60,330],[930,60,340]].forEach(b => tw(far.g, { x:b[0], w:b[1], top:b[2], a:.07, fl:30, sw:12 }));
        // plan moyen
        tw(mid.g, { x:490, w:165, top:185, a:.13, win:.22, ant:50, sw:26 });
        tw(mid.g, { x:655, w:185, top:38, a:.16, win:.12, fl:26, sw:28, ledge:[300] });
        tw(mid.g, { x:850, w:150, top:395, a:.12, win:.2, sw:22, neon:[470] });
        tw(mid.g, { x:1000, w:140, top:28, a:.16, win:.1, fl:24, sw:26, ladder:1004, ladderTop:110 });
        tw(mid.g, { x:1190, w:140, top:60, tr:150, a:.17, win:.1, fl:26, sw:30, ledge:[420, 600] });
        tw(mid.g, { x:1140, w:285, top:335, a:.14, win:.16, fl:20, sw:30 });
        tw(mid.g, { x:1425, w:125, top:250, a:.15, win:.14, fl:22, sw:20, ledge:[380, 520] });
        // plan proche
        tw(near.g, { x:1550, w:300, top:95, a:.22, win:.07, fl:28, sw:60, ledge:[210, 330, 450, 570, 690] });
        tw(near.g, { x:335, w:150, top:505, a:.2, win:.12, fl:22, sw:24 });
        tw(near.g, { x:985, w:170, top:490, a:.2, win:.18, fl:20, sw:22, neon:[505] });
        tw(near.g, { x:1090, w:210, top:478, a:.2, win:.14, fl:20, sw:26 });
        near.g.fillStyle = col; near.g.globalAlpha = .75; near.g.fillRect(1030, 378, 110, 3); near.g.fillRect(990, 442, 150, 3); near.g.globalAlpha = .18; near.g.fillRect(1030, 372, 110, 14); near.g.fillRect(990, 436, 150, 14);
        S.c = { far:far.cv, mid:mid.cv, near:near.cv }; S.col = col;
      };
    }
    if(kind === 'cliff'){
      // composition calquée sur la capture (1920x1080) : décor dessiné en coordonnées « image », cadré (cover) dans la carte
      const IW = 1920, IH = 1080, sc = Math.max(W/IW, H/IH), vw = W/sc, vh = H/sc;
      const cxI = Math.max(vw/2, Math.min(IW - vw/2, 1180)), cyI = Math.max(vh/2, Math.min(IH - vh/2, 520));
      const MT = [[0,0],[330,42],[540,150],[760,270],[1000,375],[1095,420],[1085,525],[860,500],[760,515],[560,540],[440,410],[0,455]];
      const SL = [[1078,348],[1115,330],[1235,352],[1305,335],[1445,342],[1518,430],[1540,478],[1522,592],[1455,700],[1345,742],[1195,752],[1070,730],[1062,640],[1100,500]];
      const inPoly = (P, x, y) => { let c = false; for(let i=0,j=P.length-1;i<P.length;j=i++){ if(((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0])*(y - P[i][1])/(P[j][1] - P[i][1]) + P[i][0])) c = !c; } return c; };
      const glints = []; for(let n=0;n<2000 && glints.length < 34;n++){ const pl = Math.random() < .55 ? SL : MT, x = rnd(0, 1540), y = rnd(30, 740); if(inPoly(pl, x, y)) glints.push({ x, y, ph:rnd(0, 6.28), sp:rnd(.5, 1.6), r:rnd(5, 11) }); }
      inst.S = { t:0, s:sc, cxI, cyI, vl:cxI - vw/2, vr:cxI + vw/2, col:null, c:null, MT, SL, glints, flakes:[], fAcc:0, bands:[], gA:0, gT:rnd(1.2, 2.4), gAge:0, gDur:0, gStr:0,
        stars:Array.from({length:60}, () => ({ x:rnd(700, 1920), y:rnd(0, 330), ph:rnd(0, 6.28), sp:rnd(.5, 2.2), r:rnd(1, 2.2) })) };
      const S = inst.S;
      S.render = () => {
        const dpr = window.devicePixelRatio || 1, col = inst.color;
        const cv = document.createElement('canvas'); cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); const g = cv.getContext('2d');
        g.setTransform(dpr*sc, 0, 0, dpr*sc, dpr*(W/2 - cxI*sc), dpr*(H/2 - cyI*sc)); g.lineJoin = 'round'; g.lineCap = 'round';
        let seed = 11; const rs = () => (seed = (seed*16807) % 2147483647)/2147483647;
        const poly = P => { g.beginPath(); P.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.closePath(); };
        const lin = (x0, y0, x1, y1, c0, c1) => { const gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); return gr; };
        // ciel : teinte du shop, halo clair vers l'horizon, ombre en haut à droite
        g.fillStyle = col; g.globalAlpha = .14; g.fillRect(0, 0, IW, IH);
        g.globalAlpha = 1; g.fillStyle = lin(1920, 0, 900, 520, 'rgba(0,0,0,.55)', 'rgba(0,0,0,0)'); g.fillRect(0, 0, IW, 600);
        { const hg = g.createRadialGradient(900, 470, 10, 900, 470, 560); hg.addColorStop(0, 'rgba(255,255,255,.12)'); hg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hg; g.fillRect(0, 0, IW, 700); }
        // planète à anneau qui dépasse derrière la montagne
        g.save(); g.beginPath(); g.rect(0, 0, IW, IH); MT.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); g.clip('evenodd'); g.translate(850, 300); g.fillStyle = col; g.globalAlpha = .4; g.beginPath(); g.arc(0, 0, 56, 0, 6.283); g.fill();
        g.fillStyle = '#fff'; g.globalAlpha = .12; g.beginPath(); g.arc(-12, -14, 40, 0, 6.283); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 3; g.globalAlpha = .4; g.beginPath(); g.ellipse(0, -4, 94, 16, -.08, 0, 6.283); g.stroke(); g.restore();
        // montagne enneigée (haut gauche)
        g.save(); poly(MT); g.clip();
        g.globalAlpha = 1; g.fillStyle = lin(0, 0, 1000, 480, 'rgba(255,255,255,.62)', 'rgba(255,255,255,.2)'); g.fillRect(0, 0, 1100, 560);
        g.fillStyle = col; g.globalAlpha = .12; g.fillRect(0, 0, 1100, 560);
        g.lineWidth = 1.5; for(let i=0;i<230;i++){ const x = rs()*1100, y = rs()*560, l = 20 + rs()*70, a = rs() < .45; g.strokeStyle = a ? '#000' : '#fff'; g.globalAlpha = a ? .14 + rs()*.14 : .1 + rs()*.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l*.9, y + l*.45); g.stroke(); }
        g.fillStyle = '#000'; for(let i=0;i<26;i++){ const x = 40 + rs()*820, y = 60 + rs()*340; g.globalAlpha = .1 + rs()*.12; g.beginPath(); g.ellipse(x, y, 8 + rs()*22, 4 + rs()*9, .45, 0, 6.283); g.fill(); }
        g.restore();
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = .5; g.beginPath(); g.moveTo(0, 6); g.lineTo(330, 44); g.lineTo(540, 152); g.lineTo(760, 272); g.lineTo(1000, 377); g.stroke();
        // roche sombre au premier plan
        const D = [[0,455],[440,410],[560,545],[760,515],[860,500],[1085,525],[1065,740],[1190,750],[1340,742],[1450,700],[1540,590],[1545,470],[1640,432],[1760,415],[1920,395],[1920,1080],[0,1080]];
        g.globalAlpha = .93; g.fillStyle = '#000'; poly(D); g.fill();
        g.save(); poly(D); g.clip(); g.fillStyle = col; g.globalAlpha = .07; g.fillRect(0, 380, IW, 700);
        g.fillStyle = lin(0, 450, 0, 1080, 'rgba(255,255,255,.1)', 'rgba(255,255,255,0)'); g.globalAlpha = 1; g.fillRect(0, 380, IW, 700);
        g.lineWidth = 1.6; for(let i=0;i<340;i++){ const x = rs()*1920, y = 430 + rs()*650, l = 18 + rs()*80, a = rs() < .5, an = -1.25 + rs()*.9; g.strokeStyle = a ? '#fff' : col; g.globalAlpha = a ? .04 + rs()*.09 : .08 + rs()*.12; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(an)*l, y + Math.sin(an)*l); g.stroke(); }
        g.fillStyle = '#fff'; for(let i=0;i<70;i++){ g.globalAlpha = .05 + rs()*.1; g.fillRect(rs()*1920, 520 + rs()*540, 2 + rs()*4, 1.5); }
        g.restore();
        // gros névé à gauche + corniches le long de la crête
        const DR = [[0,455],[200,430],[330,412],[440,405],[520,470],[585,548],[520,562],[425,525],[380,605],[335,690],[235,780],[180,742],[120,655],[60,625],[0,635]];
        g.fillStyle = lin(0, 400, 0, 790, 'rgba(255,255,255,.62)', 'rgba(255,255,255,.28)'); g.globalAlpha = 1; poly(DR); g.fill(); g.fillStyle = col; g.globalAlpha = .1; g.fill();
        g.save(); poly(DR); g.clip(); g.strokeStyle = '#fff'; g.lineWidth = 2; for(let i=0;i<90;i++){ const x = rs()*600, y = 400 + rs()*400, l = 14 + rs()*40; g.globalAlpha = .1 + rs()*.16; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y + l*.35); g.stroke(); }
        g.fillStyle = '#000'; for(let i=0;i<22;i++){ g.globalAlpha = .1 + rs()*.1; g.beginPath(); g.ellipse(rs()*500, 420 + rs()*350, 10 + rs()*24, 4 + rs()*8, .3, 0, 6.283); g.fill(); } g.restore();
        g.strokeStyle = '#fff'; g.lineWidth = 2; g.globalAlpha = .55; g.beginPath(); g.moveTo(0, 455); g.lineTo(200, 430); g.lineTo(330, 412); g.lineTo(440, 405); g.lineTo(520, 470); g.lineTo(585, 548); g.stroke();
        [[[560,545],[640,530],[760,512],[860,492],[1000,474],[1090,502]], [[1090,502],[1075,540],[860,520],[760,534],[640,548],[585,556]]].forEach((P, k) => { if(k === 0){ g.strokeStyle = '#fff'; g.lineWidth = 3; g.globalAlpha = .6; g.beginPath(); P.forEach((a, i) => i ? g.lineTo(a[0], a[1]) : g.moveTo(a[0], a[1])); g.stroke(); } });
        g.fillStyle = '#fff'; g.globalAlpha = .32; g.beginPath(); g.moveTo(560, 545); g.lineTo(760, 512); g.lineTo(860, 492); g.lineTo(1000, 474); g.lineTo(1090, 502); g.lineTo(1085, 525); g.lineTo(860, 506); g.lineTo(760, 522); g.lineTo(585, 560); g.closePath(); g.fill();
        // montagne sombre à droite : plaques de neige
        g.fillStyle = '#fff'; g.globalAlpha = .26; poly([[1640,440],[1800,418],[1912,402],[1905,560],[1810,705],[1745,642],[1705,520]]); g.fill();
        g.save(); poly([[1640,440],[1800,418],[1912,402],[1905,560],[1810,705],[1745,642],[1705,520]]); g.clip(); g.fillStyle = '#000'; for(let i=0;i<24;i++){ g.globalAlpha = .12 + rs()*.12; g.beginPath(); g.ellipse(1650 + rs()*270, 430 + rs()*270, 6 + rs()*18, 3 + rs()*10, .6, 0, 6.283); g.fill(); } g.restore();
        g.fillStyle = '#fff'; g.globalAlpha = .3; poly([[1555,690],[1610,668],[1608,712],[1562,728]]); g.fill();
        // gros bloc rocheux enneigé qui porte le vaisseau
        g.fillStyle = '#000'; g.globalAlpha = .6; poly(SL); g.fill();
        g.fillStyle = lin(1100, 340, 1450, 740, 'rgba(255,255,255,.72)', 'rgba(255,255,255,.34)'); g.globalAlpha = 1; poly(SL); g.fill();
        g.fillStyle = col; g.globalAlpha = .1; g.fill();
        g.save(); poly(SL); g.clip();
        g.fillStyle = '#000'; g.globalAlpha = .55; poly([[1255,478],[1330,470],[1405,498],[1395,545],[1330,550],[1290,520]]); g.fill();
        g.fillStyle = lin(0, 640, 0, 760, 'rgba(0,0,0,0)', 'rgba(0,0,0,.6)'); g.globalAlpha = 1; g.fillRect(1050, 620, 520, 150);
        for(let i=0;i<150;i++){ const x = 1070 + rs()*470, y = 335 + rs()*420, a = rs() < .55; g.fillStyle = a ? '#000' : '#fff'; g.globalAlpha = a ? .1 + rs()*.16 : .1 + rs()*.2; g.beginPath(); g.ellipse(x, y, 2 + rs()*7, 1.5 + rs()*4, rs()*3, 0, 6.283); g.fill(); }
        g.restore();
        g.strokeStyle = col; g.lineWidth = 2.5; g.globalAlpha = .75; poly(SL); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.globalAlpha = .4; g.beginPath(); g.moveTo(1078, 348); g.lineTo(1115, 330); g.lineTo(1235, 352); g.lineTo(1305, 335); g.lineTo(1445, 342); g.lineTo(1518, 430); g.stroke();
        // coulée de neige sous le bloc
        g.fillStyle = '#fff'; g.globalAlpha = .4; poly([[1415,660],[1442,654],[1470,830],[1486,942],[1446,952],[1422,820]]); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.globalAlpha = .2; g.beginPath(); g.moveTo(1432, 680); g.lineTo(1452, 880); g.moveTo(1450, 670); g.lineTo(1470, 900); g.stroke();
        // vignette
        g.globalAlpha = 1; const vg = g.createRadialGradient(960, 520, 420, 960, 520, 1250); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = vg; g.fillRect(0, 0, IW, IH);
        S.c = cv; S.col = col;
      };
    }
    if(kind === 'cockpit'){
      // vue du cockpit (1920x1080) : habitacle + pilote tracés en aplats d'après la capture, ciel qui défile en boucle
      const IW = 1920, IH = 1080, sc = Math.max(W/IW, H/IH), vw = W/sc, vh = H/sc;
      const cxI = Math.max(vw/2, Math.min(IW - vw/2, 1360)), cyI = Math.max(vh/2, Math.min(IH - vh/2, 560));
      const LIFE = 13, mkP = (age) => { const right = Math.random() < .22; return { a: right ? rnd(-.5, .35) : rnd(2.35, 3.55), age: age === undefined ? 0 : age, seed: rnd(0, 6.28), w: rnd(.7, 1.4), da: rnd(-.05, .05) }; };
      inst.S = { t:0, s:sc, cxI, cyI, vl:cxI - vw/2, vr:cxI + vw/2, col:null, c:null, fg:null, LIFE, puffs:Array.from({length:30}, () => mkP(rnd(0, LIFE))), mkP, bump:0, bumpT:rnd(3, 6), lines:Array.from({length:18}, () => ({ a:rnd(2.55, 3.6), ph:rnd(0, 1), w:rnd(.8, 1.8) })), dust:Array.from({length:22}, () => ({ x:rnd(0, 1920), y:rnd(0, 1080), v:rnd(30, 90), r:rnd(2, 4), ph:rnd(0, 6.28) })) };
      const S = inst.S;
      S.render = () => {
        const dpr = window.devicePixelRatio || 1, col = inst.color;
        const cv = document.createElement('canvas'); cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); const g = cv.getContext('2d');
        g.setTransform(dpr*sc, 0, 0, dpr*sc, dpr*(W/2 - cxI*sc), dpr*(H/2 - cyI*sc)); g.lineJoin = 'round'; g.lineCap = 'round';
        const R = pts => pts.map(q => [q[0]*2, q[1]*2]);
        const path = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
        const solid = (pts, a, sa, glow) => { path(R(pts)); g.globalAlpha = .97; g.fillStyle = '#07070d'; g.fill(); g.globalAlpha = a; g.fillStyle = col; g.fill(); g.strokeStyle = col; g.globalAlpha = sa; g.lineWidth = 2.2; g.shadowColor = col; g.shadowBlur = glow ? 10 : 0; g.stroke(); g.shadowBlur = 0; };
        const line = (a, b, al, w, c) => { g.strokeStyle = c || '#fff'; g.globalAlpha = al; g.lineWidth = w || 1.6; g.beginPath(); g.moveTo(a[0]*2, a[1]*2); g.lineTo(b[0]*2, b[1]*2); g.stroke(); };
        const screw = (x, y, r) => { r = (r || 2)*2; g.beginPath(); g.arc(x*2, y*2, r, 0, 6.283); g.fillStyle = '#07070d'; g.globalAlpha = .9; g.fill(); g.strokeStyle = '#fff'; g.globalAlpha = .5; g.lineWidth = 1.2; g.stroke(); g.beginPath(); g.moveTo(x*2 - r*.6, y*2 - r*.4); g.lineTo(x*2 + r*.6, y*2 + r*.4); g.globalAlpha = .45; g.stroke(); };
        const tube = (pts, w) => { const f = () => { g.beginPath(); g.moveTo(pts[0][0]*2, pts[0][1]*2); g.bezierCurveTo(pts[1][0]*2, pts[1][1]*2, pts[2][0]*2, pts[2][1]*2, pts[3][0]*2, pts[3][1]*2); };
          f(); g.strokeStyle = '#07070d'; g.globalAlpha = .95; g.lineWidth = w + 4; g.stroke(); f(); g.strokeStyle = col; g.globalAlpha = .4; g.lineWidth = w; g.stroke(); f(); g.strokeStyle = '#fff'; g.globalAlpha = .28; g.lineWidth = 1.6; g.setLineDash([]); g.stroke();
          for(let k = 1; k < 5; k++){ const u = k/5, v = 1 - u, x = v*v*v*pts[0][0] + 3*v*v*u*pts[1][0] + 3*v*u*u*pts[2][0] + u*u*u*pts[3][0], y = v*v*v*pts[0][1] + 3*v*v*u*pts[1][1] + 3*v*u*u*pts[2][1] + u*u*u*pts[3][1]; g.beginPath(); g.arc(x*2, y*2, w*.62, 0, 6.283); g.strokeStyle = '#fff'; g.globalAlpha = .4; g.lineWidth = 1.4; g.stroke(); } };
        // traverse de verrière (droite) et montant (gauche)
        solid([[640,276],[800,216],[836,206],[842,217],[650,288]], .12, .65, true); line([640,278], [836,207], .4, 1.6);
        for(let k = 0; k < 6; k++) screw(668 + k*28, 266 - k*10.2, 1.5);
        solid([[403,-4],[463,-4],[491,274],[470,284]], .12, .7, true); line([463,0], [491,274], .45, 1.6);
        [40,100,160,225].forEach(y => screw(436 + (y/274)*27, y, 1.8));
        solid([[478,208],[498,212],[502,228],[486,226]], .2, .7, false);
        // carénage gauche : grand flanc sombre + rail strié + conduits
        solid([[108,544],[224,468],[304,396],[328,386],[434,340],[440,372],[420,420],[380,508],[340,544]], .09, .6, true);
        solid([[332,384],[436,338],[442,352],[338,398]], .2, .8, true);
        for(let k = 0; k < 14; k++){ const u = k/14, x = 336 + u*98, y = 392 - u*52; line([x, y], [x + 2, y - 11], .4, 1.2); }
        solid([[440,340],[454,362],[436,470],[406,544],[380,544],[420,420],[440,372]], .13, .55, false);
        tube([[330,400],[300,440],[250,470],[190,500]], 7); tube([[350,420],[330,470],[300,500],[270,540]], 6);
        [[300,446],[360,420],[250,500]].forEach(q => screw(q[0], q[1], 2));
        // planche de bord (capot, évidement central, flanc droit)
        solid([[432,334],[480,282],[556,276],[632,270],[636,280],[716,280],[720,296],[760,312],[780,336],[786,364],[756,416],[560,416],[474,418],[440,382]], .1, .6, true);
        solid([[556,274],[640,272],[646,346],[556,346]], .04, .35, false);
        solid([[756,416],[838,470],[884,544],[800,544],[744,470]], .1, .5, false);
        for(let k = 0; k < 5; k++) line([782 + k*10, 428 + k*12], [800 + k*10, 420 + k*12], .4, 1.4);
        solid([[560,416],[760,416],[838,470],[862,544],[520,544],[498,470]], .1, .5, false);
        solid([[404,544],[420,420],[474,418],[500,470],[520,544]], .09, .45, false);
        for(let k = 0; k < 6; k++) line([540 + k*14, 440], [534 + k*14, 470], .25, 1.4);
        // boîtiers d'écrans + vis + voyants + interrupteurs
        solid([[470,292],[562,292],[562,416],[470,416]], .15, .75, true); solid([[650,294],[744,294],[760,312],[760,416],[650,416]], .15, .75, true);
        [[474,296],[558,296],[474,412],[558,412],[654,298],[740,298],[654,412],[754,412]].forEach(q => screw(q[0], q[1], 1.6));
        [[484,406],[494,406]].forEach(q => { g.beginPath(); g.arc(q[0]*2, q[1]*2, 6, 0, 6.283); g.fillStyle = '#fff'; g.globalAlpha = .45; g.fill(); g.strokeStyle = col; g.globalAlpha = .9; g.lineWidth = 1.6; g.stroke(); });
        [[674,408],[686,408],[698,408],[710,408],[728,408],[740,408]].forEach(q => { g.beginPath(); g.arc(q[0]*2, q[1]*2, 5, 0, 6.283); g.fillStyle = '#fff'; g.globalAlpha = .35; g.fill(); g.strokeStyle = col; g.globalAlpha = .9; g.lineWidth = 1.5; g.stroke(); });
        [[756,320],[756,332],[756,344],[756,356]].forEach(q => { g.fillStyle = col; g.globalAlpha = .7; g.fillRect(q[0]*2 - 4, q[1]*2 - 3, 8, 6); });
        [[780,340],[790,340],[780,352],[790,352],[770,366],[780,366]].forEach(q => { g.beginPath(); g.arc(q[0]*2, q[1]*2, 4, 0, 6.283); g.strokeStyle = col; g.globalAlpha = .8; g.lineWidth = 1.5; g.stroke(); });
        // rangées de boutons du dessus
        g.fillStyle = col; [[482,283,68],[658,283,60]].forEach(r => { for(let i = 0; i < 5; i++){ g.globalAlpha = .38; g.fillRect(r[0]*2 + i*r[2]*2/5, r[1]*2, r[2]*2/5 - 6, 14); g.strokeStyle = '#fff'; g.globalAlpha = .25; g.lineWidth = 1; g.strokeRect(r[0]*2 + i*r[2]*2/5, r[1]*2, r[2]*2/5 - 6, 14); } });
        // soucoupe centrale + pavé de boutons + écran de HUD flottant
        g.beginPath(); g.ellipse(1176, 676, 46, 17, 0, 0, 6.283); g.globalAlpha = .98; g.fillStyle = '#07070d'; g.fill(); g.globalAlpha = .22; g.fillStyle = col; g.fill(); g.strokeStyle = col; g.globalAlpha = .85; g.lineWidth = 2.4; g.shadowColor = col; g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0;
        solid([[582,358],[618,358],[618,392],[582,392]], .14, .6, false);
        for(let i = 0; i < 3; i++) for(let j = 0; j < 3; j++){ g.fillStyle = col; g.globalAlpha = .5; g.fillRect((587 + i*10)*2, (363 + j*10)*2, 12, 12); }
        g.strokeStyle = col; g.globalAlpha = .45; g.lineWidth = 1.6; [[1150,370,24,60],[1130,420,18,42]].forEach(r => g.strokeRect(r[0], r[1], r[2], r[3]));
        // volet gauche : siège / manette des gaz
        solid([[452,470],[480,452],[500,470],[500,544],[452,544]], .1, .5, false);
        tube([[586,392],[600,440],[640,470],[700,520]], 6);
        screw(600, 500, 2); screw(700, 516, 2); screw(470, 500, 2);
        // manche à balai + main droite (tube hydraulique le long du bras)
        g.fillStyle = '#07070d'; g.globalAlpha = .95; g.fillRect(1216, 740, 56, 54); g.strokeStyle = col; g.globalAlpha = .85; g.lineWidth = 2.2; g.strokeRect(1216, 740, 56, 54); g.fillStyle = col; g.globalAlpha = .45; g.fillRect(1222, 746, 18, 14); g.fillStyle = '#ff3a2a'; g.globalAlpha = .8; g.fillRect(1250, 752, 10, 10);
        g.strokeStyle = col; g.globalAlpha = .9; g.lineWidth = 14; g.beginPath(); g.moveTo(1246, 796); g.lineTo(1250, 850); g.stroke();
        solid([[614,414],[652,402],[672,424],[660,452],[626,448]], .24, .8, true); line([626,450], [662,452], .8, 2.4);
        // main gauche (gantée) + poignet + avant-bras
        solid([[466,226+224],[494,222+224],[520,236+224],[516,266+224],[474,264+224]], .26, .85, true);
        solid([[474,488],[516,490],[528,544],[462,544]], .14, .6, false); line([472,490], [518,492], .85, 3);
        g.globalAlpha = 1; g.shadowBlur = 0; S.fg = cv; S.col = col; S.c = true;
      };
    }
    if(kind === 'godray'){
      // « lumière divine » (1920x1080) : montagnes, nuages et faisceaux tracés en aplats d'après la capture, vaisseau de dos qui s'éloigne
      const IW = 1920, IH = 1080, sc = Math.max(W/IW, H/IH), vw = W/sc, vh = H/sc;
      const cxI = Math.max(vw/2, Math.min(IW - vw/2, 960)), cyI = Math.max(vh/2, Math.min(IH - vh/2, 560));
      const pl = (n, y0, y1, w0, w1, v0, v1, a0, a1) => Array.from({length:n}, () => ({ x:rnd(-300, 2200), y:rnd(y0, y1), w:rnd(w0, w1), h:rnd(.07, .15), v:rnd(v0, v1), a:rnd(a0, a1) }));
      inst.S = { t:0, s:sc, cxI, cyI, vl:cxI - vw/2, vr:cxI + vw/2, col:null, c:null, bg:null, T:11.5, trail:[],
        dark:pl(9, 20, 420, 380, 760, 5, 14, .1, .2), lite:pl(7, 60, 440, 260, 520, 3, 9, .06, .12),
        motes:Array.from({length:40}, () => ({ x:rnd(300, 1650), y:rnd(560, 1070), v:rnd(8, 24), r:rnd(2, 4), ph:rnd(0, 6.28) })) };
      const S = inst.S;
      S.render = () => { S.col = inst.color; S.c = true; };
    }
    if(kind === 'cavern'){
      // « caverne luminescente » (1920x1080) : faille de lumière, champignons phosphorescents, mineur en armure dont le laser taille un filon
      const IW = 1920, IH = 1080, sc = Math.max(W/IW, H/IH), vw = W/sc, vh = H/sc;
      const cxI = Math.max(vw/2, Math.min(IW - vw/2, 960)), cyI = Math.max(vh/2, Math.min(IH - vh/2, 640));
      inst.S = { t:0, s:sc, cxI, cyI, vl:cxI - vw/2, vr:cxI + vw/2, col:null, c:null, bg:null, T:10, sparks:[], chunks:[], lastPh:0,
        spores:Array.from({length:55}, () => ({ x:rnd(880, 1920), y:rnd(260, 1080), v:rnd(10, 30), r:rnd(1.5, 3.5), ph:rnd(0, 6.28) })),
        motes:Array.from({length:45}, () => ({ u:rnd(0, 1), w:rnd(.1, .9), v:rnd(.01, .03), r:rnd(1.5, 3), ph:rnd(0, 6.28) })) };
      const S = inst.S;
      S.render = () => {
        const dpr = window.devicePixelRatio || 1, col = inst.color;
        const cv = document.createElement('canvas'); cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr); const g = cv.getContext('2d');
        g.setTransform(dpr*sc, 0, 0, dpr*sc, dpr*(W/2 - cxI*sc), dpr*(H/2 - cyI*sc)); g.lineJoin = 'round'; g.lineCap = 'round';
        const path = pts => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
        const mass = (pts, a, sa) => { path(pts); g.globalAlpha = 1; g.fillStyle = '#04080c'; g.fill(); g.globalAlpha = a; g.fillStyle = col; g.fill(); g.strokeStyle = col; g.globalAlpha = sa; g.lineWidth = 2; g.stroke(); };
        g.fillStyle = '#02060a'; g.globalAlpha = 1; g.fillRect(-300, -300, 2600, 1800);
        // ----- relief de la caverne : fond, parois à facettes éclairées côté faille, blocs, éboulis -----
        const grd = (x, y, r, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.globalAlpha = a; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fill(); };
        const fac = (pts, a, sa) => { path(pts); g.globalAlpha = 1; g.fillStyle = '#02060a'; g.fill(); g.globalAlpha = Math.min(.32, a*1.6); g.fillStyle = col; g.fill(); if(sa){ g.strokeStyle = col; g.globalAlpha = sa; g.lineWidth = 1.6; g.stroke(); } };
        const poly = (pts, c, al, w, glow) => { g.beginPath(); pts.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.strokeStyle = c; g.globalAlpha = al; g.lineWidth = w; g.shadowColor = col; g.shadowBlur = glow || 0; g.stroke(); g.shadowBlur = 0; };
        grd(1150, 700, 900, .2); grd(1500, 450, 700, .1); grd(850, 300, 600, .07);
        // paroi du fond à droite de la faille
        fac([[1035,62],[1980,-60],[1980,300],[1860,330],[1760,440],[1620,540],[1500,620],[1390,700],[1330,745],[1250,785],[1212,622],[1046,350],[1062,270]], .06, .3);
        [[[[1062,270],[1200,200],[1300,330],[1212,622],[1046,350]],.09],[[[1200,200],[1500,120],[1620,300],[1300,330]],.05],[[[1300,330],[1620,300],[1760,440],[1390,700],[1212,622]],.12],[[[1500,120],[1980,-60],[1980,300],[1860,330],[1620,300]],.04],[[[1390,700],[1760,440],[1620,540],[1500,620]],.14]].forEach(f => fac(f[0], f[1], .25));
        poly([[1240,430],[1262,470],[1250,520],[1274,560]], '#fff', .2, 1.4); poly([[1300,380],[1330,420],[1322,470]], '#fff', .16, 1.2); poly([[1180,260],[1215,300],[1205,350]], '#fff', .16, 1.2);
        // masse noire de gauche
        fac([[-60,-60],[210,-60],[250,200],[330,420],[300,560],[260,700],[300,860],[380,1140],[-60,1140]], .015, 0);
        poly([[210,-60],[250,200],[330,420],[300,560],[260,700],[300,860],[380,1140]], col, .5, 2, 8); poly([[250,200],[330,420],[300,560]], '#fff', .2, 1.4);
        // paroi gauche de la faille, facettes de plus en plus éclairées
        [[[[210,-60],[545,30],[560,140],[610,200],[520,260],[400,200],[250,200]],.07],[[[250,200],[400,200],[520,260],[640,300],[500,380],[330,420]],.1],[[[330,420],[500,380],[640,300],[700,420],[560,520],[300,560]],.14],[[[300,560],[560,520],[700,420],[820,560],[700,660],[260,700]],.11],[[[260,700],[700,660],[820,560],[900,700],[960,830],[960,1140],[380,1140],[300,860]],.07]].forEach(f => fac(f[0], f[1], .3));
        poly([[545,30],[560,140],[610,200],[640,300],[700,420],[820,560],[900,700],[960,830]], '#fff', .5, 2.4, 12);
        poly([[400,200],[520,260],[500,380],[560,520],[700,660]], col, .3, 1.4); poly([[330,420],[500,380]], col, .3, 1.4); poly([[430,350],[460,420],[430,500]], '#fff', .12, 1.2);
        poly([[548,30],[575,70],[560,110],[592,150]], '#fff', .6, 2);
        // formation lointaine au pied de la faille
        fac([[820,700],[870,620],[930,640],[975,740],[960,900],[820,900]], .1, .3); poly([[870,620],[930,640],[975,740]], '#fff', .3, 1.6, 6);
        // blocs étagés à droite de la faille (éclairés par le haut)
        [[[[1230,790],[1300,770],[1380,790],[1400,860],[1260,900],[1228,830]],.14],[[[1300,770],[1400,740],[1500,760],[1520,840],[1400,860],[1380,790]],.1],[[[1400,860],[1520,840],[1560,930],[1440,960],[1290,930],[1260,900]],.11],[[[1500,760],[1640,720],[1760,780],[1740,880],[1560,930],[1520,840]],.09]].forEach(f => fac(f[0], f[1], .4));
        poly([[1230,790],[1300,770],[1400,740],[1500,760],[1640,720]], '#fff', .5, 2, 8); poly([[1260,900],[1400,860],[1520,840]], col, .4, 1.4);
        // talus de droite, couvert de champignons
        fac([[1250,790],[1228,800],[1240,880],[1300,960],[1440,1140],[1980,1140],[1980,230],[1860,330],[1760,440],[1620,540],[1500,620],[1390,700],[1330,745]], .08, .55);
        [[[[1500,620],[1760,440],[1860,560],[1700,700]],.12],[[[1760,440],[1980,230],[1980,420],[1860,560]],.07],[[[1700,700],[1860,560],[1980,640],[1900,860],[1700,820]],.09],[[[1330,745],[1500,620],[1700,700],[1560,800],[1400,820]],.1]].forEach(f => fac(f[0], f[1], .3));
        poly([[1330,745],[1500,620],[1620,540],[1760,440],[1860,330],[1980,230]], '#fff', .45, 2.2, 10);
        poly([[1330,745],[1420,830],[1560,900],[1700,1000]], col, .3, 1.4); poly([[1500,620],[1560,720],[1700,800],[1860,860]], col, .3, 1.4); poly([[1760,440],[1800,560],[1900,640]], col, .3, 1.4);
        // éboulis du sol
        for(let i = 0; i < 70; i++){ const x = 380 + (i*131) % 900, y = 960 + (i*57) % 110, w = 20 + (i*13) % 46, h = 10 + (i*7) % 22; fac([[x, y], [x + w*.5, y - h], [x + w, y + h*.2], [x + w*.6, y + h*.8]], .06 + (i % 5)*.02, .22); if(i % 3 == 0) poly([[x, y], [x + w*.5, y - h], [x + w, y + h*.2]], '#fff', .25, 1.2); }
        // petites pousses luminescentes
        for(let i = 0; i < 90; i++){ const x = 1300 + (i*83) % 610, ye = 790 - (x - 1250)*.836, y = Math.min(1070, ye + 24 + (i*37) % 280), r = 4 + (i % 4)*2; g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fillStyle = '#021014'; g.globalAlpha = .9; g.fill(); g.fillStyle = col; g.globalAlpha = .55; g.fill(); g.strokeStyle = '#fff'; g.globalAlpha = .45; g.lineWidth = 1.2; g.shadowColor = col; g.shadowBlur = 10; g.stroke(); g.shadowBlur = 0; }
        // champignons
        const mush = (x, y, s, tilt) => { g.save(); g.translate(x, y); g.rotate(tilt || 0);
          g.beginPath(); g.moveTo(-3*s, 0); g.lineTo(-5*s, -28*s); g.lineTo(5*s, -28*s); g.lineTo(3*s, 0); g.closePath(); g.fillStyle = '#03171c'; g.globalAlpha = .95; g.fill(); g.fillStyle = col; g.globalAlpha = .4; g.fill();
          const cap = () => { g.beginPath(); g.moveTo(-32*s, -28*s); g.bezierCurveTo(-34*s, -58*s, 34*s, -58*s, 32*s, -28*s); g.bezierCurveTo(16*s, -20*s, -16*s, -20*s, -32*s, -28*s); g.closePath(); };
          cap(); g.fillStyle = '#03171c'; g.globalAlpha = .96; g.fill(); g.fillStyle = col; g.globalAlpha = .62; g.fill(); g.fillStyle = '#fff'; g.globalAlpha = .16; g.fill();
          g.strokeStyle = col; g.globalAlpha = 1; g.lineWidth = 2.2; g.shadowColor = col; g.shadowBlur = 18; g.stroke(); g.shadowBlur = 0;
          g.strokeStyle = '#fff'; g.globalAlpha = .7; g.lineWidth = 2; g.beginPath(); g.moveTo(-22*s, -40*s); g.quadraticCurveTo(-8*s, -52*s, 10*s, -48*s); g.stroke();
          g.globalAlpha = .35; g.lineWidth = 1.2; g.beginPath(); g.moveTo(-26*s, -27*s); g.quadraticCurveTo(0, -22*s, 26*s, -27*s); g.stroke(); g.restore(); };
        [[1090,850,1.3,-.06],[1010,930,1.2,.05],[1185,1010,1.5,.04],[1265,875,1.1,-.1],[1060,985,1,.08],[960,1010,.9,-.05],[1130,925,.8,.1],[1235,960,.9,-.08],[900,1000,.7,.06],[1000,880,.7,-.04],[1300,1050,.8,.05],
         [1790,330,1,.1],[1830,395,.9,.05],[1700,385,.8,-.08],[1760,455,1.1,.06],[1600,470,.9,-.05],[1480,540,1,.12],[1560,520,.8,-.06],[1710,560,1,.04],[1650,640,.8,-.1],[1790,650,1,.08],[1830,720,.9,-.05],[1740,790,.8,.1],[1500,610,.7,-.12],[1420,670,.7,.05],[1870,510,.8,.1],[1895,270,.7,-.05],[1610,590,.7,.06],[1880,620,.7,-.08]].forEach(q => mush(q[0], q[1], q[2]*1.35, q[3]));
        g.globalAlpha = 1; g.shadowBlur = 0; S.bg = cv; S.col = col; S.c = true;
      };
    }
    if(kind === 'stanton'){
      const sc = Math.max(.7, Math.min(1.4, H/260));
      // 3 plans : GRANDS bâtiments au fond (lents), MOYENS au milieu, PETITS au premier plan (rapides)
      const mk = (v, a, hmin, hmax, wmin, wmax, kinds, win, gap) => ({ v:v*Math.max(.6, W/420), a, hmin, hmax, wmin, wmax, kinds, win, gap, items:[], left:0 });
      inst.S = { t:0, shipT:rnd(.8,2), ships:[], sc, layers:[
        mk(8,  .075, .55, .92, .09, .17, [0,1,3,7,8,9,10], true,  [1,6]),
        mk(19, .12,  .30, .52, .06, .11, [0,2,4,5,6,8,9],  true,  [3,14]),
        mk(36, .2, .1, .3, .04, .09, [1,2,4,5,6,7],    false, [6,30])
      ] };
      const build = (L, x) => { let w = Math.max(10, Math.round(rnd(L.wmin, L.wmax)*W)), h = rnd(L.hmin, L.hmax)*H*.8;
        const k = L.kinds[Math.floor(Math.random()*L.kinds.length)];
        if(k === 5){ w = Math.max(7, Math.round(w*.4)); h *= 1.05; } if(k === 6){ w = Math.round(w*1.5); h *= .55; } if(k === 4){ h *= .7; } if(k === 10){ w = Math.max(9, Math.round(w*.5)); } if(k === 7){ w = Math.round(w*1.2); }
        const cols = Math.max(0, Math.floor((w-4)/5)), rows = Math.max(0, Math.floor((h-8)/8));
        return { x, w, h, kind:k, seed:Math.floor(Math.random()*1000), cols, rows, neon:Math.random() < .45, sign:Math.random() < .25, lit:Array.from({length:cols*rows}, () => Math.random() < .28) }; };
      inst.S.build = build;
      inst.S.layers.forEach(L => { let cur = W + 50; while(cur > -80){ const b = build(L, 0); b.x = cur - b.w; L.items.push(b); cur = b.x - rnd(L.gap[0], L.gap[1]); L.left = b.x; } });
    }
    if(kind === 'nyx'){
      // placement fixe : étoile à droite, orbites qui s'étalent vers la gauche (les infos de la carte restent devant)
      const sx = W*.8, sy = H*.5, R = Math.min(W*.78, H*1.1), flat = Math.min(.46, (H*.44)/R), star = Math.max(8, Math.min(20, Math.min(W,H)/7));
      const nr = Math.max(26, Math.min(70, Math.round(W/7)));
      const rock = () => { const n = 5 + Math.floor(Math.random()*3); return Array.from({length:n}, (_, i) => [i/n*6.283 + rnd(-.3,.3), rnd(.6,1.1)]); };
      inst.S = { sx, sy, flat, star, t:0, R,
        planets:[{ r:R*.3, sz:.6, sp:.55, ph:.6, kind:'rock' }, { r:R*.62, sz:1.0, sp:.32, ph:3.4, kind:'gas', ring:true }, { r:R*.93, sz:.8, sp:.2, ph:5.2, kind:'ice', moon:true }],
        rocks:Array.from({length:nr}, (_, i) => ({ r:R*(.42 + rnd(0,.08)), ph:i*(6.283/nr) + rnd(-.1,.1), sz:Math.random() < .15 ? rnd(3,5) : rnd(1.3,2.8), sp:rnd(.85,1.15), shape:rock(), rot:rnd(0,6.283), rs:rnd(-1.5,1.5) })),
        stars:Array.from({length:Math.max(30, Math.min(90, Math.round(W*H/2500)))}, () => ({ x:rnd(0,W), y:rnd(0,H), a:rnd(.15,.5), ph:rnd(0,6.283), s:Math.random() < .12 ? 2 : 1 })),
        craters:[[.3,-.2,.22],[-.35,.25,.18],[.1,.4,.14],[-.1,-.45,.12]],
        gwPh:2.2, dlPh:4.1, ice:Array.from({length:48}, (_, i) => ({ ph:i/48*6.283 + rnd(-.05,.05), r:R*(1.07 + rnd(-.035,.035)), sz:rnd(1.6,3.4), rot:rnd(0,6.283), rs:rnd(-1,1) })),
        cam:{ x:W/2, y:H/2, z:1 }, ph:'wide', timer:1.2, cur:-1 };
    }
    if(kind === 'pyro'){
      const R = Math.max(14, Math.min(54, Math.min(W,H)*.15));
      inst.S = { sx:W*.8, sy:H*.46, R, t:0, next:4.2, wave:-1, boost:0, arcs:[], arcT:0,
        rocks:Array.from({length:9}, (_, i) => ({ a:i*.7 + .3, r:R*(1.5 + (i%4)*.55), sz:R*(.2 + (i%3)*.12), rot:i, vr:(i%2 ? 1 : -1)*(.3 + (i%3)*.2), drift:.04 + (i%3)*.015, seed:i })) };
    }
    if(kind === 'fly'){ inst.S = { t:0, K:Math.max(8, Math.min(W*.04, H*.06)), cx:W*.56, cy:H*.28, cam:{ tx:-.5, ty:0, yaw:.35, pitch:.3, d:10 }, spd:0, last:null, trL:[], trR:[], vis:true,
      stars:Array.from({length:Math.max(26, Math.min(110, Math.round(W*H/2600)))}, () => { const z = rnd(-48,-10); return { p:[rnd(-1,1)*((W*1.3 + 300)/Math.max(8, Math.min(W*.04, H*.06)))*(10 - z)/10, rnd(-20,20), z], a:rnd(.2,.6), q:null }; }),
      dust:Array.from({length:Math.max(8, Math.min(22, Math.round(W*H/9000)))}, () => ({ p:[rnd(-16,16), rnd(-9,9), rnd(1,6)], q:null })) }; }
    if(kind === 'alien'){ inst.S = { ax:W*.8, ay:H*.58, size:Math.max(34, Math.min(H*.5, W*.34)), t:0, ship:null, shots:[], shake:0, hit:0, next:1, sz:Math.max(9, Math.min(22, H*.055)), sc:Math.max(.7, Math.min(1.6, H/300)) }; }
    if(kind === 'army'){ const u = Math.max(1.6, Math.min(3, Math.min(W,H)/90)); inst.S = { u, sc:Math.max(.7, W/420), plat:[], veh:[], nextP:0, nextV:rnd(.8,2), t:0, lanes:(H < 160 ? [H*.14, H*.4] : [H*.1, H*.26, H*.42, H*.58]), roadY:H*.86 }; }
    if(kind === 'warp'){ inst.S = { cx:W*.55, cy:H*.45, ph:'idle', t:0, w:.05, flash:0, R:Math.hypot(W,H)*.55, stars:Array.from({length:Math.max(40, Math.min(110, Math.round(W*H/2500)))}, () => ({ a:rnd(0,6.283), r:rnd(.02,1), sp:rnd(.6,1.4) })) }; }
    if(kind === 'dropoff'){
      const mkCloud = (zr, yr, wr, a, v) => ({ p:[rnd(-45,45), rnd(yr[0], yr[1]), rnd(zr[0], zr[1])], a, v, puffs:Array.from({length:6}, (_, i) => [(i - 2.5)*rnd(.5,.9)*wr, rnd(-.15,.25)*wr, rnd(.3,.55)*wr]) });
      const clouds = []; for(let i=0;i<9;i++) clouds.push(mkCloud([-50,-35], [-6,10], 4, .06, .25)); for(let i=0;i<8;i++) clouds.push(mkCloud([-22,-12], [-8,8], 2.4, .08, .5)); for(let i=0;i<9;i++) clouds.push(mkCloud([-7,-5], [-11,-8.5], 3.5, .13, .35));
      const near = []; for(let i=0;i<4;i++) near.push(mkCloud([3,7], [-5,6], 1.2, .04, 1.4));
      inst.S = { t:0, lastT:0, K:Math.max(8, Math.min(W*.04, H*.06)), cx:W*.7, cy:H*.26, cam:{ tx:0, ty:0, yaw:.35, pitch:.2, d:10 }, crates:[], dropped:[0,0,0], clouds, near,
        birds:Array.from({length:3}, (_, i) => ({ p:[rnd(-30,30), rnd(-2,7), rnd(-18,-7)], v:rnd(1.2,2.2), n:5 + (i % 2)*2, ph:rnd(0,6) })),
        stars:Array.from({length:Math.max(40, Math.min(90, Math.round(W*H/2200)))}, () => ({ p:[rnd(-70,70), rnd(-8,38), -95], a:rnd(.2,.6), ph:rnd(0,6.283) })) };
    }
    if(kind === 'handshake'){ inst.S = { q:Math.max(3, Math.min(4.6, H*.022)), midX:W*.84, wide:(H >= 150 && W/H > 2.4), ground:Math.round(H*((H >= 150 && W/H > 2.4) ? .4 : .8)), t:0, cyc:13.2 }; }
    if(kind === 'glitch'){ inst.S = { t:0, next:rnd(.6,1.4), burst:0, seg:[], hold:0 }; }
    if(kind === 'forge'){ const u = p, aw = 14*u, right = true; const cx = right ? W - 6 - 19*u : 6 + 7*u; inst.S = { cx, top: H - 6*u - 5, u, t:rnd(0,1), struck:false }; }
    if(kind === 'forge2'){ const u = Math.max(3, Math.min(11, W*.02)); inst.S = { u, ax:W*.8, ay:H*.5, t:0, sparks:[], emb:[], hits:0, heat:1, ring:0, flash:0, last:-1, smoke:[], swing:0 }; }
    if(kind === 'fifteen'){ inst.S = { x:rnd(.2,.7)*W, y:rnd(.2,.7)*H, ang:rnd(0,6.283), state:'live', t:0, pop:0 }; }
  };
  const newBullet = (anywhere) => {
    const { W, H, p } = inst; const sp = Math.max(40, Math.min(90, Math.min(W,H)*.22)), a = rnd(0, 6.283);
    return { x:rnd(.1,.9)*W, y:rnd(.1,.9)*H, vx:Math.cos(a)*sp*rnd(.7,1.2), vy:Math.sin(a)*sp*rnd(.7,1.2), r:4*p, age:0, life:rnd(5,8), hits:0, pop:0 };
  };
  const newRoute = () => {
    const { W, H } = inst; const flip = Math.random() < .5, mir = Math.random() < .5;
    let nodes = [{x:rnd(.08,.16)*W, y:rnd(.7,.88)*H}, {x:rnd(.42,.58)*W, y:rnd(.12,.3)*H}, {x:rnd(.84,.92)*W, y:rnd(.65,.88)*H}];
    if(mir) nodes = nodes.map(n => ({ x:n.x, y:H-n.y })); if(flip) nodes = nodes.map(n => ({ x:W-n.x, y:n.y }));
    const pts = []; const cum = [0]; let total = 0; const nodeAt = [0];
    for(let s=0;s<2;s++){
      const a = nodes[s], b = nodes[s+1], mx = (a.x+b.x)/2, my = (a.y+b.y)/2, dx = b.x-a.x, dy = b.y-a.y, k = rnd(-.25,.25);
      const cx = mx - dy*k, cy = my + dx*k;
      for(let i=(s?1:0); i<=40; i++){ const t = i/40, u = 1-t; const x = u*u*a.x + 2*u*t*cx + t*t*b.x, y = u*u*a.y + 2*u*t*cy + t*t*b.y; if(pts.length){ const q = pts[pts.length-1]; total += Math.hypot(x-q.x, y-q.y); } pts.push({x, y, d:total}); }
      nodeAt.push(total);
    }
    inst.S = { nodes, pts, total, nodeAt, t:0, tDraw:4.4, tHold:1.5, tFade:.7 };
  };
  // vaisseau vu de côté (nez à droite), plus détaillé ; o = { ang, roll, fl (flamme), gear (train 0..1) }
  const drawShipSide = (x, y, sz, o) => {
    o = o || {}; const a = ctx.globalAlpha, fl = o.fl || 0;
    ctx.save(); ctx.translate(x, y); if(o.ang) ctx.rotate(o.ang); if(o.roll) ctx.scale(1, Math.cos(o.roll) || .05);
    const P = pts => { ctx.beginPath(); pts.forEach((q,i) => i ? ctx.lineTo(q[0]*sz, q[1]*sz) : ctx.moveTo(q[0]*sz, q[1]*sz)); ctx.closePath(); ctx.fill(); };
    if(fl > 0){ ctx.globalAlpha = a*.8; P([[-2.2,-.1],[-2.2-1.9*fl,.08],[-2.2,.26]]); ctx.fillStyle = '#fff'; ctx.globalAlpha = a*.7; P([[-2.2,0],[-2.2-.9*fl,.08],[-2.2,.17]]); ctx.fillStyle = inst.color; ctx.globalAlpha = a; }
    if(o.gear > 0){ const g = o.gear; ctx.strokeStyle = inst.color; ctx.lineWidth = Math.max(1.5, sz*.1); ctx.globalAlpha = a*.8; ctx.beginPath(); ctx.moveTo(1.1*sz, .38*sz); ctx.lineTo(1.15*sz, (.38 + .6*g)*sz); ctx.moveTo(-1.2*sz, .42*sz); ctx.lineTo(-1.25*sz, (.42 + .56*g)*sz); ctx.stroke(); ctx.fillRect(.95*sz, (.38 + .6*g)*sz, .45*sz, 2); ctx.fillRect(-1.45*sz, (.42 + .56*g)*sz, .45*sz, 2); ctx.globalAlpha = a; }
    P([[-1.1,-.4],[-1.8,-1.15],[-2.15,-1.15],[-1.95,-.35]]);                                                                              // dérive dorsale
    P([[2.5,.08],[1.7,-.26],[.7,-.42],[-.9,-.42],[-1.7,-.32],[-2.05,-.12],[-2.05,.3],[-1.0,.42],[.9,.36],[1.8,.22]]);                       // fuselage
    ctx.globalAlpha = a*.92; P([[.5,.12],[-1.3,.18],[-2.0,1.0],[-1.2,1.0],[.2,.4]]);                                                        // aile
    ctx.fillStyle = '#000'; ctx.globalAlpha = a*.3; P([[1.8,.22],[.9,.36],[-1.0,.42],[-2.05,.3],[-2.05,.12],[-.5,.14],[1.2,.12]]); P([[.3,.2],[-1.0,.24],[-1.7,1.0],[-1.3,1.0]]);   // ombres
    ctx.globalAlpha = a*.45; ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(-.3*sz, -.4*sz); ctx.lineTo(-.4*sz, .38*sz); ctx.moveTo(-1.3*sz, -.36*sz); ctx.lineTo(-1.4*sz, .36*sz); ctx.moveTo(1.1*sz, -.3*sz); ctx.lineTo(1.0*sz, .3*sz); ctx.stroke();   // panneaux
    ctx.fillStyle = inst.color; ctx.globalAlpha = a; P([[-1.6,-.16],[-2.3,-.1],[-2.3,.3],[-1.6,.34]]);                                      // nacelle moteur
    ctx.fillStyle = '#000'; ctx.globalAlpha = a*.6; ctx.fillRect(-2.3*sz, -.06*sz, .12*sz, .28*sz);
    ctx.fillStyle = '#fff'; ctx.globalAlpha = a*.8; P([[1.9,-.12],[1.2,-.36],[.7,-.36],[.95,-.06]]);                                         // cockpit
    ctx.restore();
  };
  const drawFlyShip = (x, y, sz, fl) => drawShipSide(x, y, sz*.9, { fl });
  // grosse explosion : flash, boules de feu, ondes de choc, éclats, étincelles
  const boom = (x, y, sc) => {
    const P = inst.parts, p = inst.p;
    P.push({ x, y, vx:0, vy:0, age:0, life:.22, s:0, r:26*sc, type:'flash' });
    for(let i=0;i<8;i++){ const a = rnd(0, 6.283), d = rnd(0, 14)*sc; P.push({ x:x+Math.cos(a)*d, y:y+Math.sin(a)*d, vx:Math.cos(a)*rnd(8,40)*sc, vy:Math.sin(a)*rnd(8,40)*sc - 10, age:0, life:rnd(.5,1.0), s:0, r:rnd(9,19)*sc, type:'fire' }); }
    P.push({ x, y, vx:0, vy:0, age:0, life:.55, s:0, r:85*sc, type:'bring' }); P.push({ x, y, vx:0, vy:0, age:0, life:.35, s:0, r:50*sc, type:'bring' });
    for(let i=0;i<28;i++){ const a = rnd(0, 6.283), v = rnd(.3,1)*260*sc; P.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, age:0, life:rnd(.6,1.2), s:Math.random() < .4 ? p*1.6 : p, type:'px' }); }
    for(let i=0;i<12;i++){ const a = rnd(0, 6.283), v = rnd(.5,1)*320*sc; P.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, age:0, life:rnd(.35,.7), s:p, type:'ember' }); }
    for(let i=0;i<5;i++){ const a = rnd(0, 6.283), v = rnd(.3,.8)*130*sc; P.push({ x, y, vx:Math.cos(a)*v, vy:Math.sin(a)*v, age:0, life:rnd(.5,.9), s:p*1.3, type:'star' }); }
  };
  // un bâtiment de la ville industrielle futuriste (11 silhouettes)
  const drawBld = (b, L, li, t) => {
    const H = Math.round(inst.H*.8), x = Math.round(b.x), w = b.w, h = b.h, top = H - h, k = b.kind, cx = x + w/2, a = L.a;
    ctx.globalAlpha = a; ctx.fillStyle = inst.color; ctx.shadowBlur = 0;
    const poly = pts => { ctx.beginPath(); pts.forEach((q,i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
    if(k === 0){ ctx.fillRect(x, top + h*.18, w, h*.82); ctx.fillRect(x + w*.15, top + h*.06, w*.7, h*.14); ctx.fillRect(x + w*.32, top, w*.36, h*.08); ctx.fillRect(cx - 1, top - h*.1, 2, h*.1); }
    else if(k === 1){ ctx.fillRect(x, top + h*.12, w, h*.88); ctx.fillRect(cx - 1, top - h*.1, 2, h*.24); if(Math.sin(t*3 + b.seed) > .5){ ctx.globalAlpha = .6; ctx.fillRect(cx - 1.5, top - h*.1 - 3, 3, 3); ctx.globalAlpha = a; } }
    else if(k === 2){ poly([[x, H],[x, top + w*.55],[x + w, top],[x + w, H]]); }
    else if(k === 3){ poly([[x + w*.05, H],[x + w*.3, top + h*.55],[x + w*.2, top],[x + w*.8, top],[x + w*.7, top + h*.55],[x + w*.95, H]]);
      for(let j=0;j<3;j++){ const u = (t*.25 + j/3 + b.seed*.013) % 1, r = 2 + u*w*.25; ctx.globalAlpha = a*1.4*(1-u); ctx.fillRect(cx - r/2 + Math.sin(t + j + b.seed)*3, top - u*h*.25 - r, r, r); } }
    else if(k === 4){ ctx.fillRect(x, top + w*.45, w, h - w*.45); ctx.beginPath(); ctx.ellipse(cx, top + w*.45, w/2, w*.45, 0, Math.PI, 0); ctx.fill(); ctx.globalAlpha = Math.min(.5, a*1.8); ctx.fillRect(x, top + h*.55, w, 1); }
    else if(k === 5){ ctx.fillRect(x + w*.15, top, w*.7, h); ctx.globalAlpha = Math.min(.5, a*1.8); ctx.fillRect(x + w*.15, top + h*.15, w*.7, 1); ctx.fillRect(x + w*.15, top + h*.4, w*.7, 1);
      if(li > 0){ const f = .65 + .35*Math.sin(t*9 + b.seed); ctx.shadowBlur = 8; ctx.shadowColor = inst.color; ctx.globalAlpha = .5*f; poly([[cx - w*.3, top],[cx, top - w*1.2*f - 3],[cx + w*.3, top]]); ctx.shadowBlur = 0; } }
    else if(k === 6){ ctx.fillRect(x, top + h*.35, w, h*.65); const n = Math.max(2, Math.round(w/14)); for(let i=0;i<n;i++){ const sx = x + i*w/n; poly([[sx, top + h*.35],[sx, top],[sx + w/n, top + h*.35]]); } ctx.fillRect(x + w*.85, top - h*.45, Math.max(2, w*.07), h*.5); }
    else if(k === 7){ ctx.fillRect(x + w*.1, top, Math.max(2, w*.12), h); ctx.fillRect(x + w*.1, top + h*.08, w*.9, Math.max(2, h*.05)); ctx.fillRect(x, H - h*.16, w*.5, h*.16); ctx.globalAlpha = Math.min(.5, a*1.6); ctx.fillRect(x + w*.9, top + h*.08, 1, h*.3); ctx.fillRect(x + w*.84, top + h*.38, w*.12, Math.max(2, h*.05)); }
    else if(k === 8){ const cw = w*.3; ctx.fillRect(x, top, cw, h); ctx.fillRect(x + w - cw, top + h*.1, cw, h*.9); ctx.fillRect(x + cw, top + h*.45, w - 2*cw, Math.max(2, h*.05)); ctx.globalAlpha = Math.min(.5, a*1.6); ctx.fillRect(x + cw, top + h*.45 + 3, w - 2*cw, 1); }
    else if(k === 9){ poly([[x, H],[x + w*.12, top + h*.5],[x + w*.28, top + h*.5],[x + w*.34, top],[x + w*.66, top],[x + w*.72, top + h*.5],[x + w*.88, top + h*.5],[x + w, H]]); }
    else { ctx.fillRect(cx - 1.5, top + h*.12, 3, h*.88); ctx.fillRect(x + w*.3, H - h*.12, w*.4, h*.12); ctx.lineWidth = 2; ctx.globalAlpha = Math.min(.55, a*1.8); ctx.beginPath(); ctx.ellipse(cx, top + h*.1, w*.6, w*.18, 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = a; ctx.fillRect(cx - 3, top + h*.06, 6, 5); }
    if(k <= 2){
      ctx.globalAlpha = Math.min(.5, a*2.2); ctx.fillRect(x, top + (k === 0 ? h*.18 : k === 1 ? h*.12 : w*.5), 1, h);
      if(L.win){ ctx.globalAlpha = Math.min(.45, a*2.4); const y0 = top + (k === 0 ? h*.2 : h*.14) + 6;
        for(let j=0;j<b.rows;j++) for(let i=0;i<b.cols;i++){ const wy = y0 + j*8; if(wy > H - 4) continue; if(k === 2 && wy < top + w*.55*(1 - (i*5 + 3)/w) + 4) continue; if(b.lit[j*b.cols + i]) ctx.fillRect(x + 3 + i*5, wy, 2, 3); } }
    }
    if(b.neon && li > 0 && k !== 3 && k !== 5){ ctx.shadowBlur = 8; ctx.shadowColor = inst.color; ctx.globalAlpha = .4 + .12*Math.sin(t*2 + b.seed); ctx.fillRect(x + w - 2, top + h*.2, 2, h*.4); ctx.shadowBlur = 0; }
    if(b.sign && li === 0 && (k === 0 || k === 1 || k === 8 || k === 9)){ ctx.shadowBlur = 10; ctx.shadowColor = inst.color; ctx.globalAlpha = .3 + .15*Math.sin(t*3 + b.seed); ctx.fillRect(x + w*.2, top + h*.3, w*.6, Math.max(4, h*.04)); ctx.shadowBlur = 0; }
  };
  // vue 3/4 arrière du cargo : soute ouverte, rampe, caisses déposées (point de vue à gauche de l'axe du vaisseau)
  const drawRear = (S, aM) => {
    const W = inst.W, R = S.R, cx = S.rcx, cy = S.rcy, gy = cy + .9*R, top = cy - .95*R, bot = cy + .5*R, hw = R, ct = S.ph === 2 ? S.t : (S.ph >= 3 ? 99 : -1);
    const e3 = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3);
    const P = pts => { ctx.beginPath(); pts.forEach((q,i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fill(); };
    ctx.save(); ctx.translate(cx, cy + .2*R); ctx.scale(S.zr, S.zr); ctx.translate(-cx, -(cy + .2*R)); ctx.shadowColor = inst.color; ctx.shadowBlur = 6; ctx.fillStyle = inst.color; ctx.strokeStyle = inst.color;
    // sol en perspective
    ctx.globalAlpha = .13*aM; ctx.fillRect(0, gy, W, 1); ctx.fillRect(0, gy + R*.16, W, 1); ctx.fillRect(0, gy + R*.4, W, 1);
    ctx.globalAlpha = .07*aM; ctx.lineWidth = 1; ctx.beginPath(); for(let i=0;i<4;i++){ ctx.moveTo(cx - 4*R, cy + .3*R); ctx.lineTo(W, gy + i*R*.4); } ctx.stroke();
    // flanc gauche (fuit vers la gauche)
    ctx.globalAlpha = .38*aM; P([[cx-hw, top],[cx-1.9*R, top + .3*R],[cx-1.9*R, bot - .2*R],[cx-hw, bot]]);
    ctx.fillStyle = '#000'; ctx.globalAlpha = .28*aM; P([[cx-hw, top],[cx-1.9*R, top + .3*R],[cx-1.9*R, bot - .2*R],[cx-hw, bot]]); ctx.fillStyle = inst.color;
    ctx.globalAlpha = .55*aM; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx-hw, cy - .3*R); ctx.lineTo(cx-1.9*R, cy - .2*R); ctx.moveTo(cx-hw, cy + .1*R); ctx.lineTo(cx-1.9*R, cy + .05*R); ctx.stroke();
    // dérive + face arrière
    ctx.globalAlpha = .5*aM; P([[cx - .2*R, top],[cx - .1*R, top - .42*R],[cx + .1*R, top - .42*R],[cx + .2*R, top]]);
    ctx.globalAlpha = .62*aM; P([[cx-hw, top + .2*R],[cx-hw + .2*R, top],[cx+hw - .2*R, top],[cx+hw, top + .2*R],[cx+hw, bot],[cx-hw, bot]]);
    // jambes du train
    ctx.lineWidth = Math.max(2.5, R*.07); ctx.globalAlpha = .7*aM; ctx.beginPath(); ctx.moveTo(cx - hw + .12*R, bot); ctx.lineTo(cx - hw - .05*R, gy); ctx.moveTo(cx + hw - .12*R, bot); ctx.lineTo(cx + hw + .05*R, gy); ctx.stroke();
    ctx.fillRect(cx - hw - .2*R, gy, .3*R, 2); ctx.fillRect(cx + hw - .1*R, gy, .3*R, 2);
    // moteurs
    const fk = .8 + .2*Math.sin(S.t*14);
    [-1,1].forEach(sd => { const ex = cx + sd*.78*R, ey = cy - .62*R; ctx.globalAlpha = .85*aM; ctx.beginPath(); ctx.arc(ex, ey, .17*R, 0, 6.283); ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .65*aM; ctx.beginPath(); ctx.arc(ex, ey, .11*R, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = .35*aM*fk; ctx.beginPath(); ctx.arc(ex, ey, .06*R, 0, 6.283); ctx.fill(); ctx.fillStyle = inst.color; });
    // ouverture de la soute
    const ox0 = cx - .62*R, ox1 = cx + .62*R, oy0 = cy - .4*R, oy1 = cy + .42*R, ix0 = ox0 - .38*R, ix1 = ox1 - .38*R, iy0 = oy0 + .12*R, iy1 = oy1 - .1*R;
    ctx.fillStyle = '#000'; ctx.globalAlpha = .7*aM; ctx.fillRect(ox0, oy0, ox1 - ox0, oy1 - oy0); ctx.fillStyle = inst.color;
    ctx.globalAlpha = .2*aM; P([[ox0, oy0],[ox1, oy0],[ix1, iy0],[ix0, iy0]]); P([[ox0, oy1],[ox1, oy1],[ix1, iy1],[ix0, iy1]]); P([[ox0, oy0],[ix0, iy0],[ix0, iy1],[ox0, oy1]]);
    ctx.globalAlpha = .55*aM; ctx.lineWidth = 1; ctx.beginPath(); for(let j=1;j<=3;j++){ const f = j/4, x = ox0 + (ix0 - ox0)*f; ctx.moveTo(x, oy0 + (iy0 - oy0)*f); ctx.lineTo(x, oy1 + (iy1 - oy1)*f); } ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.globalAlpha = .35*aM; ctx.fillRect(ox0 + 2, oy0 + 3, ox1 - ox0 - 4, 2); ctx.fillStyle = inst.color;
    ctx.globalAlpha = .85*aM; ctx.lineWidth = 2; ctx.strokeRect(ox0, oy0, ox1 - ox0, oy1 - oy0);
    // rampe
    const rp = S.ramp; if(rp > 0.01){ const yE = oy1 + (gy - oy1)*rp, wE = .62*R + .25*R*rp; ctx.globalAlpha = .5*aM; P([[ox0, oy1],[ox1, oy1],[cx + wE, yE],[cx - wE, yE]]);
      ctx.globalAlpha = .38*aM; ctx.lineWidth = 1; ctx.beginPath(); for(let j=1;j<5;j++){ const f = j/5, y = oy1 + (yE - oy1)*f, hwj = .62*R + (wE - .62*R)*f; ctx.moveTo(cx - hwj, y); ctx.lineTo(cx + hwj, y); } ctx.stroke(); }
    // caisses
    const cs = .42*R, spots = [[cx + 1.3*R, gy + .12*R],[cx + 1.74*R, gy + .12*R],[cx + 1.52*R, gy + .12*R - cs*.95]];
    const cube = (x, y, c, al) => { ctx.globalAlpha = al*.78; ctx.fillRect(x - c/2, y - c/2, c, c);
      ctx.fillStyle = '#fff'; ctx.globalAlpha = al*.3; P([[x - c/2, y - c/2],[x + c/2, y - c/2],[x + c/2 - c*.3, y - c/2 - c*.25],[x - c/2 - c*.3, y - c/2 - c*.25]]);
      ctx.fillStyle = '#000'; ctx.globalAlpha = al*.38; P([[x - c/2, y - c/2],[x - c/2 - c*.3, y - c/2 - c*.25],[x - c/2 - c*.3, y + c/2 - c*.25],[x - c/2, y + c/2]]); ctx.fillStyle = inst.color;
      ctx.globalAlpha = al*.9; ctx.lineWidth = 1; ctx.strokeRect(x - c/2, y - c/2, c, c); ctx.beginPath(); ctx.moveTo(x - c/2, y - c/2); ctx.lineTo(x + c/2, y + c/2); ctx.moveTo(x + c/2, y - c/2); ctx.lineTo(x - c/2, y + c/2); ctx.stroke(); };
    for(let i=0;i<3;i++){ const u = (ct - (.9 + i*1.15))/1.5; if(u < 0) continue;
      const xs = spots[i][0], ys = spots[i][1] - cs/2, xb = cx + .05*R, yb = gy - cs*.5, x0 = cx - .15*R, y0 = oy1 - cs*.45; let x, y, c;
      if(u < .55){ const f = u/.55; x = x0 + (xb - x0)*f; y = y0 + (yb - y0)*Math.pow(f, 1.4); c = cs*(.62 + .38*f); }
      else { const g = Math.min(1, (u - .55)/.45), eg = e3(g); x = xb + (xs - xb)*eg; y = yb + (ys - yb)*eg - Math.sin(Math.PI*g)*.3*R; c = cs;
        if(g >= 1 && !S.land[i]){ S.land[i] = 1; burst(xs, ys + cs/2, 9, 55, .6, "dot"); } }
      cube(x, y, c, aM*S.cfade); }
    ctx.restore();
  };
  // ---------- mini moteur 3D : le même vaisseau sert à « Manœuvre » et « Livraison » ----------
  const v3 = { sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], dot:(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], cross:(a,b)=>[a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]], norm:a=>{ const l = Math.hypot(a[0],a[1],a[2]) || 1; return [a[0]/l, a[1]/l, a[2]/l]; } };
  const rotShip = (v, roll, pitch, yaw) => { let x = v[0], y = v[1], z = v[2], c = Math.cos(roll), s = Math.sin(roll), t;
    t = y*c - z*s; z = y*s + z*c; y = t; c = Math.cos(pitch); s = Math.sin(pitch); t = x*c - y*s; y = x*s + y*c; x = t; c = Math.cos(yaw); s = Math.sin(yaw); t = x*c + z*s; z = -x*s + z*c; x = t; return [x, y, z]; };
  const mkCam = (cm, cx, cy, K) => {
    const cp = Math.cos(cm.pitch), sp = Math.sin(cm.pitch), tgt = [cm.tx, cm.ty, cm.tz || 0];
    const pos = [tgt[0] + cm.d*Math.sin(cm.yaw)*cp, tgt[1] + cm.d*sp, tgt[2] + cm.d*Math.cos(cm.yaw)*cp];
    const f = v3.norm(v3.sub(tgt, pos)), r = v3.norm(v3.cross(f, [0,1,0])), u = v3.cross(r, f);
    return { pos, proj:p => { const rel = v3.sub(p, pos), dz = v3.dot(rel, f); if(dz < .8) return null; const sc = K*10/dz; return [cx + v3.dot(rel, r)*sc, cy - v3.dot(rel, u)*sc, dz, sc]; } };
  };
  const LGT = v3.norm([-.45,.8,.4]);
  const polyPath = q => { ctx.beginPath(); q.forEach((a,i) => i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1])); ctx.closePath(); };
  const projAll = (cm, ws) => { const out = []; for(let i=0;i<ws.length;i++){ const q = cm.proj(ws[i]); if(!q) return null; out.push(q); } return out; };
  const addCube = (list, cm, c, sz, A) => {
    const h = sz/2, X = [-1,1];
    const faces = [[[0,1,0],[[-h,h,-h],[h,h,-h],[h,h,h],[-h,h,h]]],[[1,0,0],[[h,-h,-h],[h,h,-h],[h,h,h],[h,-h,h]]],[[-1,0,0],[[-h,-h,-h],[-h,h,-h],[-h,h,h],[-h,-h,h]]],[[0,0,1],[[-h,-h,h],[h,-h,h],[h,h,h],[-h,h,h]]],[[0,0,-1],[[-h,-h,-h],[h,-h,-h],[h,h,-h],[-h,h,-h]]]];
    faces.forEach(fc => { const fcw = v3.add(c, [fc[0][0]*h, fc[0][1]*h, fc[0][2]*h]); if(v3.dot(fc[0], v3.sub(cm.pos, fcw)) <= 0) return; const q = projAll(cm, fc[1].map(v => v3.add(c, v))); if(!q) return;
      const sh = Math.max(0, v3.dot(fc[0], LGT)), d = q.reduce((a,b) => a + b[2], 0)/q.length;
      list.push({ d, f:() => { polyPath(q); ctx.fillStyle = inst.color; ctx.globalAlpha = (.3 + .5*sh)*A; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = (1 - sh)*.3*A; ctx.fill(); ctx.globalAlpha = .9*A; ctx.stroke(); ctx.fillStyle = inst.color;
        if(fc[0][2] === 1 || fc[0][0] === 1){ ctx.globalAlpha = .55*A; ctx.beginPath(); ctx.moveTo(q[0][0], q[0][1]); ctx.lineTo(q[2][0], q[2][1]); ctx.moveTo(q[1][0], q[1][1]); ctx.lineTo(q[3][0], q[3][1]); ctx.stroke(); } } }); });
  };
  // boîte quelconque (hangars, tour, conteneurs) avec fenêtres éclairées optionnelles
  const addBox = (list, cm, c, d, A, o) => {
    o = o || {}; const hx = d[0]/2, hy = d[1]/2, hz = d[2]/2;
    const faces = [[[0,1,0],[[-1,1,-1],[1,1,-1],[1,1,1],[-1,1,1]]],[[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],[[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],[[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],[[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]]];
    faces.forEach(fc => { const n = fc[0], fcw = [c[0] + n[0]*hx, c[1] + n[1]*hy, c[2] + n[2]*hz]; if(v3.dot(n, v3.sub(cm.pos, fcw)) <= 0) return;
      const q = projAll(cm, fc[1].map(v => [c[0] + v[0]*hx, c[1] + v[1]*hy, c[2] + v[2]*hz])); if(!q) return;
      const sh = Math.max(0, v3.dot(n, LGT)), dp = q.reduce((a, b) => a + b[2], 0)/q.length, side = n[1] === 0, wd = n[0] ? d[2] : d[0];
      list.push({ d:dp, f:() => { polyPath(q); ctx.fillStyle = inst.color; ctx.globalAlpha = (.26 + .5*sh)*A; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = (1 - sh)*.34*A; ctx.fill(); ctx.globalAlpha = .6*A; ctx.stroke();
        if(o.win && side){ const cols = Math.max(2, Math.round(wd*1.3)), rows = Math.max(2, Math.round(d[1]*1.1)); ctx.fillStyle = '#fff';
          for(let i=0;i<cols;i++) for(let j=0;j<rows;j++){ const hsh = Math.sin((i*12.9 + j*78.2 + c[0]*3.1 + c[2])*43758.5); if(hsh - Math.floor(hsh) > .45*o.win + .25) continue; const u0 = (i + .25)/cols, u1 = (i + .7)/cols, v0 = (j + .3)/rows, v1 = (j + .65)/rows, P = (u, v) => [q[0][0] + (q[1][0] - q[0][0])*u + (q[3][0] - q[0][0])*v, q[0][1] + (q[1][1] - q[0][1])*u + (q[3][1] - q[0][1])*v];
            const a1 = P(u0, v0), a2 = P(u1, v0), a3 = P(u1, v1), a4 = P(u0, v1); ctx.globalAlpha = .45*A; ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(a2[0], a2[1]); ctx.lineTo(a3[0], a3[1]); ctx.lineTo(a4[0], a4[1]); ctx.closePath(); ctx.fill(); }
          ctx.fillStyle = inst.color; } } }); });
  };
  const addPrism = (list, cm, c, r, h, n, A) => {
    for(let i=0;i<n;i++){ const a0 = i/n*6.283, a1 = (i + 1)/n*6.283, am = (a0 + a1)/2, nm = [Math.cos(am), 0, Math.sin(am)], fcw = [c[0] + nm[0]*r, c[1], c[2] + nm[2]*r]; if(v3.dot(nm, v3.sub(cm.pos, fcw)) <= 0) continue;
      const q = projAll(cm, [[c[0] + Math.cos(a0)*r, c[1] - h/2, c[2] + Math.sin(a0)*r],[c[0] + Math.cos(a1)*r, c[1] - h/2, c[2] + Math.sin(a1)*r],[c[0] + Math.cos(a1)*r, c[1] + h/2, c[2] + Math.sin(a1)*r],[c[0] + Math.cos(a0)*r, c[1] + h/2, c[2] + Math.sin(a0)*r]]); if(!q) continue;
      const sh = Math.max(0, v3.dot(nm, LGT)), dp = q.reduce((a, b) => a + b[2], 0)/4; list.push({ d:dp, f:() => { polyPath(q); ctx.fillStyle = inst.color; ctx.globalAlpha = (.26 + .5*sh)*A; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = (1 - sh)*.34*A; ctx.fill(); ctx.globalAlpha = .55*A; ctx.stroke(); ctx.fillStyle = inst.color; } }); }
    const tq = projAll(cm, Array.from({length:n}, (_, i) => [c[0] + Math.cos(i/n*6.283)*r, c[1] + h/2, c[2] + Math.sin(i/n*6.283)*r]));
    if(tq) list.push({ d:tq.reduce((a, b) => a + b[2], 0)/n - .01, f:() => { polyPath(tq); ctx.fillStyle = inst.color; ctx.globalAlpha = .4*A; ctx.fill(); ctx.globalAlpha = .6*A; ctx.stroke(); } });
  };
  const ship3 = (list, cm, T, o) => {
    SHIP_MESH = SHIP_MESH || buildShipMesh();
    const A = o.A === undefined ? 1 : o.A, pos = T.pos, rr = T.roll || 0, pp = T.pitch || 0, yy = T.yaw || 0;
    const sc3 = o.scale || 1, W3 = v => v3.add(rotShip([v[0]*sc3, v[1]*sc3, v[2]*sc3], rr, pp, yy), pos);
    SHIP_MESH.forEach(fc => {
      const nw = rotShip(fc.n, rr, pp, yy), cw = W3(fc.cm), vis = v3.dot(nw, v3.sub(cm.pos, cw));
      if(!fc.ds && vis <= 0) return;
      const q = projAll(cm, fc.v.map(W3)); if(!q) return;
      const sh = fc.ds ? Math.abs(v3.dot(nw, LGT)) : Math.max(0, v3.dot(nw, LGT)), k = fc.k, d = q.reduce((a,b) => a + b[2], 0)/q.length + (k === 'in' || k === 'lt' ? 100 : 0);
      list.push({ d, f:() => { polyPath(q);
        if(k === 'in'){ ctx.fillStyle = '#000'; ctx.globalAlpha = .6*A; ctx.fill(); ctx.fillStyle = inst.color; ctx.globalAlpha = (.05 + .1*sh)*A; ctx.fill(); ctx.globalAlpha = .28*A; ctx.stroke(); }
        else if(k === 'lt'){ ctx.fillStyle = '#fff'; ctx.globalAlpha = .45*A; ctx.fill(); ctx.fillStyle = inst.color; }
        else if(k === 'g'){ ctx.fillStyle = '#fff'; ctx.globalAlpha = (.35 + .4*sh)*A; ctx.fill(); ctx.fillStyle = inst.color; ctx.globalAlpha = .6*A; ctx.stroke(); }
        else if(k === 'n'){ ctx.fillStyle = '#000'; ctx.globalAlpha = .75*A; ctx.fill(); ctx.globalAlpha = .6*A; ctx.stroke(); ctx.fillStyle = inst.color; }
        else { ctx.fillStyle = inst.color; ctx.globalAlpha = (.36 + .6*sh)*(k === 'b' ? .75 : 1)*A; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = (1 - sh)*.3*A; ctx.fill(); ctx.globalAlpha = .75*A; ctx.stroke(); ctx.fillStyle = inst.color; } } });
    });
    // porte / rampe de soute
    const door = o.door || 0, th = door*2.06, L = .73 + door*.45, dr = [-Math.sin(th), Math.cos(th), 0], h0 = [-2.1, -.3, -.5], h1 = [-2.1, -.3, .5];
    { const far = a => v3.add(a, [dr[0]*L, dr[1]*L, 0]), q = projAll(cm, [h0, h1, far(h1), far(h0)].map(W3));
      if(q){ const nw = rotShip([Math.cos(th), Math.sin(th), 0], rr, pp, yy), sh = Math.abs(v3.dot(nw, LGT)), d = q.reduce((a,b) => a + b[2], 0)/q.length - .05;
        list.push({ d, f:() => { polyPath(q); ctx.fillStyle = inst.color; ctx.globalAlpha = (.3 + .45*sh)*A; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = (1 - sh)*.3*A; ctx.fill(); ctx.globalAlpha = .8*A; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.lineWidth = 1; ctx.globalAlpha = .4*A; ctx.beginPath(); for(let j=1;j<6;j++){ const f = j/6, a = [h0[0] + dr[0]*L*f, h0[1] + dr[1]*L*f, h0[2]], b = [h1[0] + dr[0]*L*f, h1[1] + dr[1]*L*f, h1[2]], qa = cm.proj(W3(a)), qb = cm.proj(W3(b)); if(qa && qb){ ctx.moveTo(qa[0], qa[1]); ctx.lineTo(qb[0], qb[1]); } } ctx.stroke(); ctx.fillStyle = inst.color; } }); } }
    // train d'atterrissage
    const g = o.gear || 0;
    if(g > .02) [[1.0,-.38,.35,.4],[1.0,-.38,-.35,.4],[-1.2,-.42,.62,.45],[-1.2,-.42,-.62,.45]].forEach(gr => { const a = W3([gr[0], gr[1], gr[2]]), b = W3([gr[0], gr[1] - gr[3]*g, gr[2]]), b2 = W3([gr[0] + .16, gr[1] - gr[3]*g, gr[2]]), b3 = W3([gr[0] - .16, gr[1] - gr[3]*g, gr[2]]), qa = cm.proj(a), qb = cm.proj(b), q2 = cm.proj(b2), q3 = cm.proj(b3);
      if(qa && qb && q2 && q3) list.push({ d:(qa[2] + qb[2])/2, f:() => { ctx.globalAlpha = .75*A; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(qa[0], qa[1]); ctx.lineTo(qb[0], qb[1]); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.stroke(); ctx.lineWidth = 1; } }); });
    // flammes des deux réacteurs
    const fl = o.fl || 0;
    if(fl > .02) [-1,1].forEach(sd => { const z = sd*1.225, tip = [-2.5 - 2.4*fl, .05, z], q = projAll(cm, [[-2.5,-.12,z],[-2.5,.22,z],tip].map(W3)), q2 = projAll(cm, [[-2.5,.05,z - .17],[-2.5,.05,z + .17],tip].map(W3)), c = projAll(cm, [[-2.5,-.02,z],[-2.5,.12,z],[-2.5 - 1.2*fl,.05,z]].map(W3));
      if(q && q2 && c) list.push({ d:(q[2][2] + q[0][2])/2, f:() => { ctx.shadowColor = inst.color; ctx.shadowBlur = 12; ctx.globalAlpha = .75*A; polyPath(q); ctx.fill(); polyPath(q2); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.globalAlpha = .7*A; polyPath(c); ctx.fill(); ctx.fillStyle = inst.color; } }); });
  };
  const flush = list => { ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = inst.color; ctx.lineJoin = 'round'; list.sort((a,b) => b.d - a.d); list.forEach(it => it.f()); ctx.restore(); list.length = 0; };
  // interpolation d'Hermite sur des images clés (mouvements continus, sans à-coups)
  const hm = (keys, t) => { const n = keys.length; if(t <= keys[0][0]) return keys[0][1]; if(t >= keys[n-1][0]) return keys[n-1][1];
    let i = 0; while(t > keys[i+1][0]) i++; const t0 = keys[i][0], v0 = keys[i][1], t1 = keys[i+1][0], v1 = keys[i+1][1], h = t1 - t0, u = (t - t0)/h;
    const m0 = i > 0 ? (v1 - keys[i-1][1])/(t1 - keys[i-1][0]) : (v1 - v0)/h, m1 = i + 2 < n ? (keys[i+2][1] - v0)/(keys[i+2][0] - t0) : (v1 - v0)/h, u2 = u*u, u3 = u2*u;
    return (2*u3 - 3*u2 + 1)*v0 + (u3 - 2*u2 + u)*h*m0 + (-2*u3 + 3*u2)*v1 + (u3 - u2)*h*m1; };
  // caméra 2D (zoom / déplacement) : tout ce qui suit, particules comprises, est dessiné dans le repère de la caméra
  const camApply = (cx, cy, z, rot, shk) => {
    const W = inst.W, H = inst.H; z = Math.max(1, z); const hw = W/(2*z), hh = H/(2*z);
    cx = Math.max(hw, Math.min(W - hw, cx)); cy = Math.max(hh, Math.min(H - hh, cy)); const rk = Math.max(0, Math.min(1, (z - 1)/.25));
    ctx.save(); ctx.translate(W/2 + (shk ? rnd(-shk, shk) : 0), H/2 + (shk ? rnd(-shk, shk) : 0)); if(rot) ctx.rotate(rot*rk); ctx.scale(z, z); ctx.translate(-cx, -cy); inst.camOn = true;
  };
  const sm3 = k => { k = Math.min(1, Math.max(0, k)); return k*k*(3 - 2*k); };
  inst.step = (dt, now) => {
    const w = layer.clientWidth, h = layer.clientHeight;
    if(!w || !h) return;
    const dpr = window.devicePixelRatio || 1;
    if(w !== inst.W || h !== inst.H){ inst.W = w; inst.H = h; canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr); inst.p = Math.max(2, Math.min(4, Math.round(Math.min(w,h)/70))); reset(); }
    if(++inst.colorAge > 90){ inst.color = (getComputedStyle(layer).getPropertyValue('--accent') || '#fff').trim() || '#fff'; inst.colorAge = 0; }
    const { W, H, p } = inst;
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
    ctx.fillStyle = inst.color; ctx.strokeStyle = inst.color; ctx.shadowColor = inst.color; ctx.shadowBlur = 0; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    if(kind === 'coins' || kind === 'crates'){
      const max = Math.max(3, Math.min(7, Math.round(W*H/16000))), R = Math.max(7, Math.min(15, Math.min(W,H)/12));
      if((inst.spawnT -= dt) <= 0 && inst.items.length < max){ inst.spawnT = rnd(.4,1); inst.items.push({ x:rnd(.07,.93)*W, y:rnd(.12,.88)*H, age:0, life:rnd(3,5), ph:rnd(0,6.283), spd:rnd(1.6,3), bob:rnd(0,6.283), tw:rnd(.6,1.6) }); }
      for(let i=inst.items.length-1;i>=0;i--){
        const it = inst.items[i]; it.age += dt;
        if(it.age >= it.life){ burst(it.x, it.y, 9, 85, .8, 'star'); burst(it.x, it.y, 7, 60, .9, 'dot'); inst.items.splice(i,1); continue; }
        const left = it.life - it.age; const sc = it.age < .35 ? Math.max(0, easeBack(it.age/.35)) : (left < .25 ? left/.25 : 1);
        const cy = it.y + Math.sin(it.bob + it.age*1.7)*R*.35, ang = it.ph + it.age*it.spd;
        if(it.age > it.tw && !it.twd){ it.twd = true; burst(it.x + rnd(-R,R), cy + rnd(-R,R), 1, 8, .7, 'star'); }
        ctx.save(); ctx.translate(it.x, cy); ctx.shadowColor = inst.color; ctx.shadowBlur = 14;
        if(kind === 'coins'){
          const sx = Math.cos(ang), ax = Math.max(.1, Math.abs(sx)), r = R*sc, th = r*.2*(1-ax)*(sx < 0 ? -1 : 1);
          ctx.globalAlpha = .55; ctx.beginPath(); ctx.ellipse(th, 0, r*ax, r, 0, 0, 6.283); ctx.fill();
          ctx.globalAlpha = .92; ctx.beginPath(); ctx.ellipse(0, 0, r*ax, r, 0, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
          ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, r*ax, r, 0, 0, 6.283); ctx.clip();
          ctx.fillStyle = '#000'; ctx.globalAlpha = .24; ctx.beginPath(); ctx.ellipse(0, 0, r*.72*ax, r*.72, 0, 0, 6.283); ctx.fill();
          ctx.strokeStyle = '#fff'; ctx.globalAlpha = .5; ctx.lineWidth = 1; ctx.stroke();
          ctx.fillStyle = '#fff'; ctx.globalAlpha = .75; ctx.save(); ctx.scale(ax, 1); star4(0, 0, r*.42); ctx.restore();
          const sh = (((it.age*.8) % 1.6) - .3) * 2.4 - 1.2; ctx.globalAlpha = .32; ctx.rotate(.5); ctx.fillRect(sh*r - r*.1, -r*1.6, r*.3, r*3.2);
          ctx.restore();
        } else {
          // caisse : cube 3D filaire/ombré qui tourne, éclairé par le dessus
          const S = R*.62*sc, T = -.5, cT = Math.cos(T), sT = Math.sin(T), cA = Math.cos(ang), sA = Math.sin(ang);
          const tr = (x,y,z) => { const x1 = x*cA + z*sA, z1 = -x*sA + z*cA, y1 = y*cT - z1*sT, z2 = y*sT + z1*cT; return [x1*S, y1*S, z2]; };
          const faces = [
            { n:[0,0,1],  v:[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]] }, { n:[0,0,-1], v:[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]] },
            { n:[1,0,0],  v:[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]] }, { n:[-1,0,0], v:[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]] },
            { n:[0,-1,0], v:[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]] }, { n:[0,1,0], v:[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]] }
          ];
          faces.map(f => ({ f, nz:tr(f.n[0], f.n[1], f.n[2])[2]/S })).filter(o => o.nz > .02).sort((a,b) => a.nz - b.nz).forEach(o => {
            const pts = o.f.v.map(q => tr(q[0], q[1], q[2])), light = Math.max(0, (o.f.n[1] === -1 ? .95 : .35) * (.6 + .4*o.nz));
            ctx.beginPath(); pts.forEach((q,k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath();
            ctx.globalAlpha = .42 + .3*light; ctx.fill(); ctx.shadowBlur = 0;
            ctx.fillStyle = '#fff'; ctx.globalAlpha = .26*light; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .26*(1-light); ctx.fill(); ctx.fillStyle = inst.color;
            ctx.strokeStyle = inst.color; ctx.globalAlpha = .95; ctx.lineWidth = 1.2; ctx.stroke();
            // planches : cadre intérieur + croix
            const P = (u,v) => [ (pts[0][0]*(1-u)+pts[1][0]*u)*(1-v) + (pts[3][0]*(1-u)+pts[2][0]*u)*v, (pts[0][1]*(1-u)+pts[1][1]*u)*(1-v) + (pts[3][1]*(1-u)+pts[2][1]*u)*v ];
            ctx.globalAlpha = .45; ctx.lineWidth = 1; ctx.beginPath(); [[.18,.18],[.82,.18],[.82,.82],[.18,.82],[.18,.18]].forEach((uv,k) => { const q = P(uv[0], uv[1]); k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.stroke();
            ctx.beginPath(); let q0 = P(.18,.18), q1 = P(.82,.82), q2 = P(.82,.18), q3 = P(.18,.82); ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.moveTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.stroke();
          });
        }
        ctx.restore();
      }
    } else if(kind === 'bolts'){
      const act = inst.items.length;
      if((inst.spawnT -= dt) <= 0 && act < 6){
        inst.spawnT = rnd(.7,1.7); const x0 = rnd(.06,.94)*W, n = 1 + Math.floor(Math.random()*3);
        for(let c=0;c<n;c++){
          let x = x0 + rnd(-.07,.07)*W*c, y = 0; const pts = [[x,0]]; const seg = Math.max(8, H/14);
          while(y < H){ y = Math.min(H, y + rnd(.6,1.2)*seg); x = Math.max(2, Math.min(W-2, x + rnd(-1,1)*seg*.9)); pts.push([Math.round(x/p)*p, Math.round(y/p)*p]); }
          const br = []; for(let b=0;b<2;b++){ const k = 1 + Math.floor(Math.random()*(pts.length-3)); if(pts[k]){ const q = [pts[k]]; let bx = pts[k][0], by = pts[k][1]; const dir = Math.random()<.5 ? -1 : 1; for(let j=0;j<3;j++){ bx += dir*rnd(.3,.9)*seg; by += rnd(.5,1)*seg; q.push([Math.round(bx/p)*p, Math.round(by/p)*p]); } br.push(q); } }
          inst.items.push({ pts, br, age:-c*.07, grow:rnd(.16,.26), hold:rnd(.12,.25), fade:.45, H });
        }
      }
      for(let i=inst.items.length-1;i>=0;i--){
        const b = inst.items[i]; b.age += dt; if(b.age < 0) continue;
        const total = b.grow + b.hold + b.fade; if(b.age > total){ inst.items.splice(i,1); continue; }
        const prog = Math.min(1, b.age / b.grow); const lim = prog * H;
        let al = b.age < b.grow + b.hold ? 1 : 1 - (b.age - b.grow - b.hold)/b.fade; if(Math.random() < .18) al *= .55;
        const path = (pts) => { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for(let k=1;k<pts.length;k++){ const a = pts[k-1], q = pts[k]; if(q[1] <= lim){ ctx.lineTo(q[0], q[1]); } else { const t = Math.max(0, (lim - a[1]) / Math.max(1, q[1]-a[1])); ctx.lineTo(a[0] + (q[0]-a[0])*t, lim); break; } } ctx.stroke(); };
        ctx.shadowBlur = 10;
        ctx.globalAlpha = .16*al; ctx.lineWidth = p*2.2; path(b.pts);
        ctx.globalAlpha = .6*al; ctx.lineWidth = p; path(b.pts);
        ctx.shadowBlur = 0; ctx.globalAlpha = .6*al; ctx.lineWidth = Math.max(1, p*.6);
        b.br.forEach(q => { if(q[0][1] <= lim) path(q); });
      }
    } else if(kind === 'ammo'){
      const its = inst.items, len = 9*p;
      if((inst.spawnT -= dt) <= 0 && its.length < 4){
        inst.spawnT = rnd(.5,1.5); let y = 0, ok = false;
        for(let k=0;k<8 && !ok;k++){ y = rnd(.08,.92)*H; ok = its.every(b => Math.abs(b.y - y) > p*5 || b.x > W*.35); }
        if(ok) its.push({ x:-len, y, v:rnd(.5,1.2)*Math.max(110, W*.42), trail:[] });
      }
      for(let i=its.length-1;i>=0;i--){
        const b = its[i]; b.x += b.v*dt; b.trail.push(b.x); if(b.trail.length > 6) b.trail.shift();
        if(b.x >= W - 3){ burst(W-3, b.y, 20, 120, .85); burst(W-3, b.y, 7, 55, .5); inst.parts.push({ x:W-3, y:b.y, vx:0, vy:0, age:0, life:.35, s:0, type:'ring' }); its.splice(i,1); continue; }
        ctx.shadowBlur = 6;
        b.trail.forEach((tx, k) => { ctx.globalAlpha = (k/b.trail.length)*.35; ctx.fillRect(Math.round(tx - len/2 - (b.trail.length-k)*p*1.2), Math.round(b.y - p/2), p*2, p); });
        ctx.globalAlpha = .88; drawBmp(PX_BMP.bullet, b.x, b.y, p, 1, 1, Math.PI/2);
      }
    } else if(kind === 'route'){
      const S = inst.S; S.t += dt; const cyc = S.tDraw + S.tHold + S.tFade;
      if(S.t > cyc){ newRoute(); }
      const R = Math.max(5, Math.min(10, Math.min(W,H)/14));
      const prog = Math.min(1, S.t / S.tDraw), dist = prog * S.total;
      const fade = S.t > S.tDraw + S.tHold ? Math.max(0, 1 - (S.t - S.tDraw - S.tHold)/S.tFade) : 1;
      // pointillé qui se complète
      const step = Math.max(7, p*3); let last = null;
      for(let s=0; s<=dist; s+=step){
        let k = 0; while(k < S.pts.length-1 && S.pts[k+1].d < s) k++;
        const a = S.pts[k], b = S.pts[Math.min(k+1, S.pts.length-1)], t = b.d > a.d ? (s-a.d)/(b.d-a.d) : 0;
        const x = a.x + (b.x-a.x)*t, y = a.y + (b.y-a.y)*t; last = [x,y];
        ctx.globalAlpha = .8*fade; ctx.shadowBlur = 4; ctx.fillRect(Math.round(x/p)*p - p/2, Math.round(y/p)*p - p/2, p, p);
      }
      if(last && prog < 1){ ctx.globalAlpha = fade; ctx.shadowBlur = 10; ctx.fillRect(last[0]-p, last[1]-p, p*2, p*2); }
      // les 3 cercles (systèmes) : creux tant que non atteints, pleins + onde quand atteints
      S.nodes.forEach((n, i) => {
        const reachedAt = S.nodeAt[i] / S.total * S.tDraw; const since = S.t - reachedAt, reached = since >= 0;
        ctx.shadowBlur = reached ? 8 : 0; ctx.lineWidth = p;
        ctx.globalAlpha = (reached ? .95 : .3)*fade; ctx.beginPath(); ctx.arc(n.x, n.y, R, 0, 6.283); ctx.stroke();
        if(reached){ ctx.globalAlpha = .6*fade; ctx.beginPath(); ctx.arc(n.x, n.y, R*.45, 0, 6.283); ctx.fill();
          if(since < .6){ ctx.globalAlpha = (1 - since/.6)*.7*fade; ctx.lineWidth = Math.max(1, p*.6); ctx.beginPath(); ctx.arc(n.x, n.y, R + since*30, 0, 6.283); ctx.stroke(); } }
      });
    } else if(kind === 'flash'){
      if((inst.spawnT -= dt) <= 0 && inst.items.length < 3){ inst.spawnT = rnd(.5,1.2); inst.items.push({ x:rnd(.05,.95)*W, y:rnd(.08,.92)*H, age:0, life:rnd(.6,1), sz:p*(Math.random() < .3 ? 5 : rnd(2,3.5)) }); }
      for(let i=inst.items.length-1;i>=0;i--){
        const f = inst.items[i]; f.age += dt; const k = f.age / f.life; if(k >= 1){ inst.items.splice(i,1); continue; }
        const a = k < .35 ? k/.35 : 1 - (k-.35)/.65; // montée et descente douces, jamais de clignotement brusque
        ctx.globalAlpha = .5*a; ctx.shadowBlur = 10; const x = Math.round(f.x/p)*p, y = Math.round(f.y/p)*p;
        ctx.fillRect(x - f.sz, y - p/2, f.sz*2, p); ctx.fillRect(x - p/2, y - f.sz, p, f.sz*2); ctx.fillRect(x - p, y - p, p*2, p*2);
      }
    } else if(kind === 'forge'){
      const S = inst.S, u = S.u; S.t = (S.t + dt) % 1.5; const t = S.t;
      const px = S.cx + 16*u, py = S.top - 12*u, tx = S.cx, ty = S.top - 3.5*u, L = Math.hypot(tx-px, ty-py), as = Math.atan2(ty-py, tx-px), up = 1.1;
      let a; if(t < 1) { const e = t*t*(3-2*t); a = as + up*e; } else if(t < 1.12){ const q = (t-1)/.12; a = as + up*(1 - q*q); } else a = as;
      if(t >= 1.12 && !S.struck){ S.struck = true; burst(S.cx + rnd(-3,3)*u, S.top, 9, 110, .55); S.flash = .18; } if(t < 1) S.struck = false;
      ctx.globalAlpha = .9; ctx.shadowBlur = 5;
      const bw = PX_BMP.anvil[0].length, bh = PX_BMP.anvil.length;
      for(let y=0;y<bh;y++) for(let x=0;x<bw;x++) if(PX_BMP.anvil[y][x] === '#') ctx.fillRect(Math.round(S.cx + (x-bw/2)*u), Math.round(S.top + y*u), u, u);
      ctx.save(); ctx.translate(px, py); ctx.rotate(a); ctx.fillRect(0, -u*.7, L, u*1.4); ctx.fillRect(L - 2*u, -3.5*u, 4*u, 7*u); ctx.restore();
      if(S.flash > 0){ S.flash -= dt; ctx.globalAlpha = Math.max(0, S.flash/.18)*.6; ctx.fillRect(S.cx - 2*u, S.top - 2*u, 4*u, 2*u); }
    } else if(kind === 'forge2'){
      const S = inst.S, u = S.u, ax = S.ax, ay0 = S.ay, col = inst.color; S.t = (S.t + dt) % 6.6; const t = S.t, tt = performance.now()/1000;
      const e3 = k => 1 - Math.pow(1 - Math.min(1, Math.max(0, k)), 3), ei3 = k => Math.pow(Math.min(1, Math.max(0, k)), 3);
      const hitsAt = [1.7, 2.6, 3.5, 4.4];
      // ---- hammer : levée -> temps d'arrêt -> descente rapide -> impact -> rebond ----
      let lam = .2, hitNow = -1, down = 0;
      for(let i=0;i<4;i++){ const d = t - hitsAt[i];
        if(d >= -.65 && d < -.2) lam = Math.max(lam, .2 + .8*e3((d + .65)/.45));
        else if(d >= -.2 && d < -.1) lam = Math.max(lam, 1 + .02*Math.sin(tt*60));
        else if(d >= -.1 && d < 0){ lam = Math.max(lam, 1 - ei3((d + .1)/.1)); down = 1; }
        else if(d >= 0 && d < .24) lam = Math.max(lam, .2*Math.sin(d/.24*Math.PI));
        if(S.last < hitsAt[i] && t >= hitsAt[i]) hitNow = i; }
      if(S.last > t) { S.hits = 0; }
      S.last = t;
      const hitsDone = hitsAt.filter(h => t >= h).length;
      // ---- caméra : plan large -> approche sur l'enclume pendant les coups -> recul ; coup de zoom + secousse à chaque impact ----
      const tz = (t > .6 && t < 5.0) ? 1.6 : 1; S.cz = S.cz === undefined ? 1 : S.cz; S.cz += (tz - S.cz)*(1 - Math.exp(-2.2*dt)); S.pz = (S.pz || 0)*Math.exp(-6*dt);
      if(hitNow >= 0) S.pz = .1;
      const zf = Math.min(1, (S.cz - 1)/.6);
      camApply(W/2 + (ax - u*3 - W/2)*zf + Math.sin(tt*.5)*u*.8, H/2 + (ay0 - u*3 - H/2)*zf, S.cz + S.pz + .015*Math.sin(tt*.9), .012*Math.sin(tt*.4), S.pz*20);
      const glow = (x, y, r, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.fillStyle = col; };
      ctx.shadowBlur = 0; ctx.lineWidth = 1;
      // ----- ATELIER EN FOND -----
      const fy = H*.78;
      ctx.globalAlpha = .08; ctx.fillRect(0, fy, W, 1); for(let i=1;i<5;i++) ctx.fillRect(0, fy + i*i*u*.35, W, 1);                                  // sol en planches
      ctx.globalAlpha = .1; ctx.fillRect(0, 0, W, u*.9); ctx.fillRect(0, H*.1, W, u*.6); ctx.beginPath(); ctx.moveTo(0, H*.1); ctx.lineTo(W*.16, 0); ctx.moveTo(W, H*.1); ctx.lineTo(W*.84, 0); ctx.moveTo(W*.5, H*.1); ctx.lineTo(W*.4, 0); ctx.moveTo(W*.5, H*.1); ctx.lineTo(W*.6, 0); ctx.stroke();   // charpente
      ctx.globalAlpha = .1; ctx.fillRect(W*.02, 0, u*.9, fy); ctx.fillRect(W*.97 - u*.9, 0, u*.9, fy);                                                     // poteaux
      // forge (four en briques + cheminée + gueule incandescente)
      const fx = W*.05, fw = W*.2, ft = H*.34, fh = fy - ft;
      ctx.globalAlpha = .12; ctx.fillRect(fx, ft, fw, fh); ctx.fillRect(fx + fw*.3, 0, fw*.4, ft);
      ctx.globalAlpha = .07; for(let y = ft + u*2; y < fy; y += u*2){ ctx.fillRect(fx, y, fw, 1); for(let x = fx + ((Math.round((y - ft)/(u*2)) % 2) ? u*2 : u*4); x < fx + fw; x += u*4) ctx.fillRect(x, y - u*2, 1, u*2); }
      const mx = fx + fw*.5, my = fy - fh*.28, mr = Math.min(fw*.3, fh*.2), fk = .75 + .25*Math.sin(tt*11) + .1*Math.sin(tt*23);
      glow(mx, my, mr*4.2, .22*fk);
      ctx.globalAlpha = .3; ctx.beginPath(); ctx.moveTo(mx - mr, fy - 1); ctx.lineTo(mx - mr, my); ctx.arc(mx, my, mr, Math.PI, 0); ctx.lineTo(mx + mr, fy - 1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#000'; ctx.globalAlpha = .45; ctx.fillRect(mx - mr*.8, my, mr*1.6, fy - my - 1); ctx.fillStyle = col;
      ctx.globalAlpha = .6*fk; for(let k=0;k<5;k++){ const bx = mx + (k - 2)*mr*.38, hh = mr*(.6 + .5*Math.sin(tt*9 + k*1.7)); ctx.beginPath(); ctx.moveTo(bx - mr*.2, fy - 2); ctx.lineTo(bx + Math.sin(tt*7 + k)*mr*.1, fy - 2 - hh); ctx.lineTo(bx + mr*.2, fy - 2); ctx.fill(); }
      if(Math.random() < dt*10) S.emb.push({ x:mx + rnd(-mr, mr), y:my, vx:rnd(-8,8), vy:rnd(-40,-90), a:0, life:rnd(.8,1.6) });
      for(let i=S.emb.length-1;i>=0;i--){ const e = S.emb[i]; e.a += dt; if(e.a > e.life){ S.emb.splice(i,1); continue; } e.x += e.vx*dt + Math.sin(e.a*6)*.3; e.y += e.vy*dt; ctx.globalAlpha = (1 - e.a/e.life)*.6; ctx.fillRect(e.x, e.y, 1.5, 1.5); }
      // soufflet
      ctx.globalAlpha = .13; const bp = Math.sin(tt*2.2)*u*.4; ctx.beginPath(); ctx.moveTo(fx + fw, fy - u*4); ctx.lineTo(fx + fw + u*5, fy - u*5 - bp); ctx.lineTo(fx + fw + u*5, fy - u*2 + bp); ctx.lineTo(fx + fw, fy - u*3); ctx.closePath(); ctx.fill();
      // outils suspendus (tenailles, scie, marteau) + établi
      ctx.globalAlpha = .13; ctx.lineWidth = Math.max(1, u*.3); ctx.beginPath(); const tx0 = W*.31, ty0 = H*.2;
      ctx.moveTo(tx0, ty0); ctx.lineTo(tx0 - u*.7, ty0 + u*6); ctx.moveTo(tx0 + u, ty0); ctx.lineTo(tx0 + u*1.7, ty0 + u*6); ctx.moveTo(tx0, ty0); ctx.lineTo(tx0 + u, ty0);                         // tenailles
      ctx.moveTo(tx0 + u*5, ty0); ctx.lineTo(tx0 + u*5, ty0 + u*6.5); ctx.stroke(); ctx.fillRect(tx0 + u*3.8, ty0 + u*.2, u*2.4, u*1.6);                                                           // marteau
      ctx.beginPath(); ctx.moveTo(tx0 + u*9, ty0); ctx.lineTo(tx0 + u*13, ty0 + u*.6); ctx.lineTo(tx0 + u*13, ty0 + u*2); ctx.lineTo(tx0 + u*9, ty0 + u*1.4); ctx.closePath(); ctx.fill(); ctx.lineWidth = 1;                                 // scie
      const bx0 = W*.3, bw = W*.22, by0 = fy - u*7; ctx.globalAlpha = .12; ctx.fillRect(bx0, by0, bw, u*.8); ctx.fillRect(bx0 + u, by0, u*.8, fy - by0); ctx.fillRect(bx0 + bw - u*1.8, by0, u*.8, fy - by0); ctx.fillRect(bx0 + u*3, by0 - u*2, u*3, u*2); ctx.fillRect(bx0 + u*8, by0 - u*1.2, u*2, u*1.2);   // établi + étau + pièces
      // lanterne qui se balance
      const lx = W*.62 + Math.sin(tt*1.1)*u*.7, ly = H*.2; ctx.globalAlpha = .14; ctx.beginPath(); ctx.moveTo(W*.62, 0); ctx.lineTo(lx, ly); ctx.stroke(); ctx.fillRect(lx - u*.8, ly, u*1.6, u*2); glow(lx, ly + u, u*7, .12*fk);
      // meule qui tourne
      const gx = W*.9, gy = fy - u*3.2, gr = u*2.8, ga = tt*1.4; ctx.globalAlpha = .13; ctx.beginPath(); ctx.arc(gx, gy, gr, 0, 6.283); ctx.fill(); ctx.globalAlpha = .1; ctx.fillRect(gx - u*.4, gy, u*.8, fy - gy);
      ctx.fillStyle = '#000'; ctx.globalAlpha = .3; ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx + Math.cos(ga)*gr*.9, gy + Math.sin(ga)*gr*.9); ctx.stroke(); ctx.fillStyle = col;

      // ----- PREMIER PLAN : enclume sur souche, bras et marteau articulés -----
      if(hitNow >= 0){ S.flash = 1; S.ring = 1; S.rc = 1; S.bar = hitNow + 1;
        for(let k=0;k<26;k++){ const a2 = -Math.PI/2 + rnd(-1.6, 1.6), v = rnd(60, 260)*u/4; S.sparks.push({ x:ax + rnd(-2.5,2.5)*u, y:ay0 - u*1.2, vx:Math.cos(a2)*v, vy:Math.sin(a2)*v - 40, a:0, life:rnd(.5,1.2), big:Math.random() < .2 }); }
        for(let k=0;k<5;k++) S.emb.push({ x:ax + rnd(-2,2)*u, y:ay0 - u*1.5, vx:rnd(-30,30), vy:rnd(-30,-80), a:0, life:rnd(.6,1.2) }); }
      S.flash = Math.max(0, (S.flash || 0) - dt*4.5); S.ring = Math.max(0, (S.ring || 0) - dt*2.2); S.rc = Math.max(0, (S.rc || 0) - dt*7);
      S.heat = hitsDone === 0 ? 1 : Math.max(.3, 1 - .17*hitsDone) + (t > 5.2 ? (t - 5.2)*.4 : 0); if(t < .6) S.heat = Math.min(1, .5 + t);
      const ay = ay0 + S.rc*u*.35;
      // lumière de la forge qui réagit à l'impact
      if(S.flash > 0) glow(ax, ay - u, u*22, S.flash*.22);
      // souche
      ctx.globalAlpha = .2; ctx.fillRect(ax - u*3.4, ay + u*6, u*8, u*7); ctx.globalAlpha = .12; ctx.fillStyle = '#000'; ctx.fillRect(ax - u*3.4, ay + u*6, u*8, u*7); ctx.fillStyle = col; ctx.globalAlpha = .3; for(let k=1;k<4;k++) ctx.fillRect(ax - u*3.4 + k*u*2, ay + u*6, 1, u*7); ctx.fillRect(ax - u*3.6, ay + u*6, u*8.4, u*.6);
      const A = (x, y) => [ax + x*u, ay + y*u], poly = pts => { ctx.beginPath(); pts.forEach((q, i) => { const a2 = A(q[0], q[1]); i ? ctx.lineTo(a2[0], a2[1]) : ctx.moveTo(a2[0], a2[1]); }); ctx.closePath(); };
      const body = [[-9.5,.1],[-6,-.1],[-2.8,-.5],[5.2,-.5],[5.2,.9],[3.6,.9],[2.6,2.3],[2.8,4.4],[4.6,4.6],[5.2,6],[-4.6,6],[-4,4.6],[-2.6,4.4],[-2.4,2.3],[-5.5,1.6],[-9,.8]];
      ctx.shadowColor = col; ctx.shadowBlur = 6; poly(body); ctx.globalAlpha = .62; ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#000'; ctx.globalAlpha = .3; poly([[-2.4,2.3],[2.6,2.3],[2.8,4.4],[4.6,4.6],[5.2,6],[-4.6,6],[-4,4.6],[-2.6,4.4]]); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = .28; poly([[-9.5,.1],[-6,-.1],[-2.8,-.5],[5.2,-.5],[5.2,.1],[-2.8,.1],[-6,.3],[-9,.5]]); ctx.fill(); ctx.fillStyle = col;
      ctx.globalAlpha = .8; ctx.lineWidth = 1.2; poly(body); ctx.stroke(); ctx.fillStyle = '#000'; ctx.globalAlpha = .55; ctx.fillRect(ax + u*3.2, ay - u*.5, u*.9, u*.7); ctx.fillStyle = col;
      // barre de métal : s'aplatit et s'allonge à chaque coup, rougeoie
      const hot = S.heat, bh = u*(.95 - .09*hitsDone), bl = u*(5.4 + .5*hitsDone); ctx.shadowColor = col; ctx.shadowBlur = 14*hot; ctx.fillStyle = hot > .65 ? '#fff' : col; ctx.globalAlpha = .55 + .4*hot; ctx.fillRect(ax - u*2.8, ay - u*.5 - bh, bl, bh); ctx.shadowBlur = 0; ctx.fillStyle = col;
      if(S.ring > 0){ ctx.globalAlpha = S.ring*.5; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(ax, ay - u*.4, u*(2 + (1 - S.ring)*9), u*(.5 + (1 - S.ring)*1.2), 0, 0, 6.283); ctx.stroke(); }
      if(S.flash > 0){ glow(ax, ay - u*.8, u*9, S.flash*.55); ctx.fillStyle = '#fff'; ctx.globalAlpha = S.flash*.7; ctx.beginPath(); ctx.arc(ax, ay - u*.8, u*1.6*S.flash + 1, 0, 6.283); ctx.fill(); ctx.fillStyle = col; }
      // bras (épaule -> coude -> poignet) + marteau ; le poignet suit un arc, le marteau pivote autour de lui
      const Wr = lam => [ax + u*(9.5 + 1.2*lam), ay - u*(9 + 4.8*lam)], th = lam => 2.46 + (4.38 - 2.46)*lam;
      const drawHammer = (lam2, al) => { const w = Wr(lam2), tt2 = th(lam2); ctx.save(); ctx.translate(w[0], w[1]); ctx.rotate(tt2);
        ctx.globalAlpha = .6*al; ctx.fillRect(-u*1.4, -u*.5, u*10.2, u*1.0); ctx.globalAlpha = .45*al; ctx.fillRect(u*3.5, -u*.35, u*6.5, u*.7);                                   // manche (renflé à la poignée)
        ctx.globalAlpha = .8*al; ctx.beginPath(); ctx.moveTo(u*10.2, -u*2.2); ctx.lineTo(u*13.4, -u*2.2); ctx.lineTo(u*13.9, -u*1.5); ctx.lineTo(u*13.9, u*1.5); ctx.lineTo(u*13.4, u*2.2); ctx.lineTo(u*10.2, u*2.2); ctx.closePath(); ctx.fill();   // tête
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .25*al; ctx.fillRect(u*10.2, -u*2.2, u*3.2, u*.8); ctx.fillStyle = '#000'; ctx.globalAlpha = .3*al; ctx.fillRect(u*10.2, u*1.2, u*3.7, u*1); ctx.fillStyle = col;
        ctx.globalAlpha = .65*al; ctx.beginPath(); ctx.moveTo(u*10.2, -u*1.7); ctx.lineTo(u*8, -u*.7); ctx.lineTo(u*8, u*.7); ctx.lineTo(u*10.2, u*1.7); ctx.closePath(); ctx.fill();                                            // panne
        ctx.restore(); return w; };
      if(down){ for(let g=1; g<=3; g++) drawHammer(Math.min(1, lam + g*.16), .13); }
      ctx.shadowColor = col; ctx.shadowBlur = 5; const wr = drawHammer(lam, 1); ctx.shadowBlur = 0;
      // avant-bras / bras : cinématique inverse à 2 segments depuis l'épaule hors cadre
      { const sh = [ax + u*21, ay - u*17], l1 = u*11.5, l2 = u*9.5; let dx = wr[0] - sh[0], dy = wr[1] - sh[1], d = Math.hypot(dx, dy), dm = Math.min(d, l1 + l2 - .5), aa = (l1*l1 - l2*l2 + dm*dm)/(2*dm), hh = Math.sqrt(Math.max(0, l1*l1 - aa*aa)), ux = dx/d, uy = dy/d;
        const e1 = [sh[0] + ux*aa - uy*hh, sh[1] + uy*aa + ux*hh], e2 = [sh[0] + ux*aa + uy*hh, sh[1] + uy*aa - ux*hh], el = e1[1] < e2[1] ? e1 : e2;
        ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.globalAlpha = .38; ctx.lineWidth = u*2.6; ctx.beginPath(); ctx.moveTo(sh[0], sh[1]); ctx.lineTo(el[0], el[1]); ctx.stroke(); ctx.globalAlpha = .55; ctx.lineWidth = u*2.1; ctx.beginPath(); ctx.moveTo(el[0], el[1]); ctx.lineTo(wr[0], wr[1]); ctx.stroke(); ctx.lineCap = 'butt';
        ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(wr[0], wr[1], u*1.5, 0, 6.283); ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .25; ctx.fillRect(wr[0] - u*1.5, wr[1] + u*.3, u*3, u*1); ctx.fillStyle = col; ctx.lineWidth = 1; }
      // étincelles (gravité, rebonds sur la table) + braises
      for(let i=S.sparks.length-1;i>=0;i--){ const q = S.sparks[i]; q.a += dt; if(q.a > q.life){ S.sparks.splice(i,1); continue; } q.vy += dt*520*u/5; q.x += q.vx*dt; q.y += q.vy*dt; if(q.y > ay - u*.5 && q.x > ax - u*3 && q.x < ax + u*5 && q.vy > 0){ q.y = ay - u*.5; q.vy *= -.4; q.vx *= .7; }
        const k = q.a/q.life; ctx.globalAlpha = (1 - k)*.95; ctx.lineWidth = q.big ? 2.2 : 1.4; ctx.strokeStyle = k < .35 ? '#fff' : col; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx*.03, q.y - q.vy*.03); ctx.stroke(); }
      ctx.strokeStyle = col; ctx.globalAlpha = 1;
    } else if(kind === 'hearts'){
      const max = Math.max(3, Math.min(6, Math.round(W*H/20000)));
      if((inst.spawnT -= dt) <= 0 && inst.items.length < max){ inst.spawnT = rnd(.5,1.1); const life = rnd(3.6,5.4); inst.items.push({ x:rnd(.08,.92)*W, y:rnd(.12,.88)*H, age:0, life, ph:rnd(0,6.283), pierce:life*rnd(.42,.55), ang:rnd(-.5,.2) }); }
      for(let i=inst.items.length-1;i>=0;i--){
        const h = inst.items[i]; h.age += dt;
        if(h.age >= h.life){ burst(h.x, h.y, 10, 70, .7); inst.items.splice(i,1); continue; }
        const left = h.life - h.age; const sc = h.age < .3 ? Math.max(0, easeBack(h.age/.3)) : (left < .22 ? left/.22 : 1);
        const by = h.y + Math.sin(h.ph + h.age*1.6)*p*1.5;
        ctx.globalAlpha = .88; ctx.shadowBlur = 6; drawBmp(PX_BMP.heart, h.x, by, p, 1, sc, 0);
        if(h.age > h.pierce){
          const q = Math.min(1, (h.age - h.pierce)/.25), e = 1-Math.pow(1-q,3), len = p*13, off = (1-e)*p*22;
          if(q >= 1 && !h.hit){ h.hit = true; burst(h.x, by, 5, 45, .35); }
          ctx.save(); ctx.translate(h.x, by); ctx.rotate(h.ang); ctx.translate(-off, 0); ctx.globalAlpha = (left < .22 ? left/.22 : 1)*Math.min(1,q*2);
          ctx.fillRect(-len/2, -p/2, len, p); ctx.beginPath(); ctx.moveTo(len/2 + p*1.5, 0); ctx.lineTo(len/2 - p, -p*1.8); ctx.lineTo(len/2 - p, p*1.8); ctx.closePath(); ctx.fill();
          ctx.fillRect(-len/2 - p, -p*1.6, p, p*1.2); ctx.fillRect(-len/2 - p, p*.4, p, p*1.2); ctx.fillRect(-len/2 + p, -p*1.6, p, p*1.2); ctx.fillRect(-len/2 + p, p*.4, p, p*1.2);
          ctx.restore();
        }
      }
    } else if(kind === 'skyline'){
      const S = inst.S, t = (S.t += dt), KI = 60;
      if(!S.c || S.col !== inst.color) S.render();
      const setI = () => ctx.setTransform(dpr*S.s, 0, 0, dpr*S.s, dpr*(W/2 - S.cxI*S.s), dpr*(H/2 - S.cyI*S.s)), setS = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const col = inst.color, blk = a => { ctx.fillStyle = '#000'; ctx.globalAlpha = a; }, tint = a => { ctx.fillStyle = col; ctx.globalAlpha = a; }, wht = a => { ctx.fillStyle = '#fff'; ctx.globalAlpha = a; };
      ctx.shadowBlur = 0; ctx.lineJoin = 'round';
      // ----- ciel : nuages qui dérivent dans les trouées -----
      setI(); S.clouds.forEach(c => { c.x += c.v*dt; if(c.x - c.w > 2100) c.x = -c.w; tint(.07); for(let i=0;i<4;i++){ ctx.beginPath(); ctx.ellipse(c.x + (i - 1.5)*c.w*.3, c.y + Math.sin(i*2)*c.w*.05, c.w*.3, c.w*.11, 0, 0, 6.283); ctx.fill(); } });
      // ----- trafic aérien lointain (points lumineux) -----
      S.dotT -= dt; if(S.dotT <= 0){ S.dotT = rnd(.25, .65); const dir = Math.random() < .5 ? 1 : -1, ly = [150, 225, 320, 420][Math.floor(Math.random()*4)] + rnd(-6, 6); S.dots.push({ x:dir > 0 ? S.vl - 80 : S.vr + 80, y:ly, v:dir*rnd(180, 420), tr:[] }); }
      S.dots = S.dots.filter(d => { d.x += d.v*dt; d.tr.push(d.x); if(d.tr.length > 10) d.tr.shift(); ctx.shadowColor = col; ctx.shadowBlur = 5; d.tr.forEach((x, i) => { tint((i/d.tr.length)*.55); ctx.fillRect(x, d.y, 5, 3); }); ctx.shadowBlur = 0; return d.x > S.vl - 120 && d.x < S.vr + 120; });
      setS(); ctx.globalAlpha = 1; ctx.drawImage(S.c.far, 0, 0, W, H);
      // ----- vaisseaux (même modèle 3D que « Manœuvre ») : 3 profondeurs -----
      S.shipT -= dt; if(S.shipT <= 0){ S.shipT = rnd(2.5, 5.5); const dir = Math.random() < .5 ? 1 : -1, far = Math.random() < .5; S.ships.push({ dir, layer:far ? 0 : 1, x:dir > 0 ? S.vl - 160 : S.vr + 160, y:rnd(110, 480), v:dir*rnd(110, 200)*(far ? .7 : 1), sc:far ? rnd(.14, .22) : rnd(.28, .42), A:far ? .45 : .65 }); }
      S.bigT -= dt; if(S.bigT <= 0){ S.bigT = rnd(10, 16); const dir = Math.random() < .5 ? 1 : -1; S.ships.push({ dir, layer:2, x:dir > 0 ? S.vl - 380 : S.vr + 380, y:rnd(150, 330), v:dir*rnd(260, 360), sc:rnd(.8, 1.0), A:.9 }); }
      const cm = mkCam({ tx:0, ty:0, yaw:.3, pitch:.12, d:10 }, 1000, 420, KI);
      S.ships = S.ships.filter(sh => { sh.x += sh.v*dt; return sh.dir > 0 ? sh.x < S.vr + 420 : sh.x > S.vl - 420; });
      const drawShips = layer => { const list = []; setI(); S.ships.forEach(sh => { if(sh.layer !== layer) return; ctx.shadowColor = col; ctx.shadowBlur = 6; for(let k=1;k<=7;k++){ tint(.3*(1 - k/8)); ctx.fillRect(sh.x - sh.dir*(sh.sc*95 + k*sh.sc*22), sh.y - 1.5, sh.sc*20, 3); } ctx.shadowBlur = 0;
          ship3(list, cm, { pos:[(sh.x - 1000)/(KI*.955), (420 - sh.y)/KI, 0], roll:.05*Math.sin(t*.8 + sh.y), pitch:.02, yaw:sh.dir > 0 ? 0 : Math.PI }, { fl:1.3, scale:sh.sc, A:sh.A }); }); flush(list); };
      drawShips(0);
      setS(); ctx.globalAlpha = 1; ctx.drawImage(S.c.mid, 0, 0, W, H);
      drawShips(1);
      // ----- enseignes et hologrammes (coordonnées image) -----
      setI();
      S.blink.forEach(b => { const a = Math.sin(t*b.sp + b.ph); if(a > .6){ tint((a - .55)*1.2); ctx.fillRect(b.x, b.y, 6, 5); } });
      { const fl = .8 + .2*Math.sin(t*3.1) + (Math.random() < .03 ? -.4 : 0), hx = 890, hy = 340, hw = 115, hh = 200;
        tint(.14*fl); ctx.fillRect(hx - hw/2, hy - hh/2, hw, hh); ctx.beginPath(); ctx.ellipse(hx, hy - hh/2, hw/2, 14, 0, 0, 6.283); ctx.fill(); ctx.beginPath(); ctx.ellipse(hx, hy + hh/2, hw/2, 14, 0, 0, 6.283); ctx.fill();
        tint(.55*fl); ctx.fillRect(hx - hw/2, hy - hh/2, 2, hh); ctx.fillRect(hx + hw/2 - 2, hy - hh/2, 2, hh); ctx.fillRect(hx - hw/2, hy - hh/2 - 2, hw, 2);
        for(let k=0;k<14;k++){ tint(.2*fl); ctx.fillRect(hx - hw/2, hy - hh/2 + ((k/14 + t*.1) % 1)*hh, hw, 2); }
        // enseigne magenta qui grésille, sous le cylindre
        S.glitchT -= dt; if(S.glitchT <= 0){ S.glitchT = .12; S.glitch = Array.from({length:24}, () => Math.random() < .55); }
        const gx = 785, gy = 535, gw = 190, gh = 58, off = Math.random() < .06 ? rnd(-5, 5) : 0; tint(.1); ctx.fillRect(gx + off, gy, gw, gh);
        S.glitch.forEach((on, i) => { if(on){ tint(.65*fl); ctx.fillRect(gx + off + 8 + (i % 8)*gw/8.4, gy + 7 + Math.floor(i/8)*gh/3.3, gw/11, gh/6); } });
        // grande enseigne dorée sur l'immeuble du fond (aucun texte : barres lumineuses)
        const bx = 1148, by = 288, bw = 168, bh = 36; tint(.16); ctx.fillRect(bx, by, bw, bh); tint(.65); ctx.lineWidth = 2; ctx.strokeRect(bx, by, bw, bh);
        for(let k=0;k<8;k++){ tint(.35 + .3*Math.sin(t*2 + k*1.3)); ctx.fillRect(bx + 8 + k*(bw - 16)/8, by + 9, (bw - 16)/11, 18); }
        // panneau « Astro » à gauche
        tint(.12); ctx.fillRect(488, 372, 125, 85); wht(.28 + .15*Math.sin(t*1.3)); for(let k=0;k<5;k++) ctx.fillRect(500 + ((t*30 + k*37) % 90), 385 + k*14, 25 + k*6, 3); tint(.55); ctx.lineWidth = 1.5; ctx.strokeRect(488, 372, 125, 85);
        // néon rouge vertical sur la tour
        tint((.4 + .25*Math.sin(t*5))*(Math.random() < .02 ? .2 : 1)); ctx.fillRect(738, 55, 6, 200); tint(.12); ctx.fillRect(728, 55, 26, 200);
        // enseigne en haut à droite + œil holographique
        tint(.14); ctx.fillRect(1520, 18, 120, 74); tint(.5 + .2*Math.sin(t*2.2)); ctx.strokeRect(1520, 18, 120, 74); for(let k=0;k<3;k++){ tint(.4 + .25*Math.sin(t*3 + k*2)); ctx.fillRect(1534, 34 + k*20, 92 - k*14, 8); }
        tint(.35 + .2*Math.sin(t*1.5)); ctx.beginPath(); ctx.ellipse(1475, 266, 14, 8, 0, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.arc(1475, 266, 3.5, 0, 6.283); ctx.fill();
      }
      // fumées des cheminées
      S.smokeT -= dt; if(S.smokeT <= 0){ S.smokeT = .3; [1186, 1138].forEach(x => S.smoke.push({ x:x + rnd(-2, 2), y:262, a:0, life:rnd(3.5, 5.5), v:rnd(10, 18), dx:rnd(3, 10), r:6 })); }
      S.smoke = S.smoke.filter(q => { q.a += dt; if(q.a > q.life) return false; q.y -= q.v*dt; q.x += q.dx*dt; const k = q.a/q.life; tint(.2*(1 - k)); ctx.beginPath(); ctx.arc(q.x, q.y, q.r*(1 + k*3.2), 0, 6.283); ctx.fill(); return true; });
      setS(); ctx.globalAlpha = 1; ctx.drawImage(S.c.near, 0, 0, W, H);
      drawShips(2);
      // ----- premier plan (coordonnées image) -----
      setI();
      let look = null, ld = 1e9; S.ships.forEach(sh => { const d = Math.abs(sh.x - 900)/(sh.layer === 2 ? 3 : 1); if(sh.x > S.vl && sh.x < S.vr && d < ld){ ld = d; look = sh.x; } });
      S.lookX += (((look === null) ? 1000 : look) - S.lookX)*(1 - Math.exp(-1.4*dt));
      // reflet de la vitre
      wht(.035); const gxs = 700 + 150*Math.sin(t*.15); ctx.beginPath(); ctx.moveTo(gxs, 30); ctx.lineTo(gxs + 150, 30); ctx.lineTo(gxs - 20, 700); ctx.lineTo(gxs - 170, 700); ctx.closePath(); ctx.fill();
      // cadre : grand pan incliné à gauche, bandeau haut, rebord
      blk(.78); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(600, 0); ctx.lineTo(592, 58); ctx.lineTo(330, 632); ctx.lineTo(190, 712); ctx.lineTo(0, 712); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(592, 0); ctx.lineTo(2000, 0); ctx.lineTo(2000, 14); ctx.lineTo(1180, 12); ctx.lineTo(592, 58); ctx.closePath(); ctx.fill();
      tint(.1); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(600, 0); ctx.lineTo(592, 58); ctx.lineTo(330, 632); ctx.lineTo(190, 712); ctx.lineTo(0, 712); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 3; tint(.65); ctx.beginPath(); ctx.moveTo(592, 58); ctx.lineTo(330, 632); ctx.lineTo(980, 716); ctx.stroke(); ctx.moveTo(592, 58); ctx.lineTo(1180, 12); ctx.stroke();
      ctx.lineWidth = 1.5; tint(.35); ctx.beginPath(); ctx.moveTo(560, 70); ctx.lineTo(300, 640); ctx.stroke();
      blk(.82); ctx.beginPath(); ctx.moveTo(190, 712); ctx.lineTo(980, 716); ctx.lineTo(1780, 742); ctx.lineTo(2000, 742); ctx.lineTo(2000, 837); ctx.lineTo(0, 837); ctx.lineTo(0, 712); ctx.closePath(); ctx.fill(); tint(.09); ctx.fill(); tint(.55); ctx.fillRect(980, 714, 1020, 3);
      // lampe cube lumineuse
      { const pulse = .85 + .1*Math.sin(t*1.7); ctx.shadowColor = col; ctx.shadowBlur = 40; wht(.7*pulse); ctx.fillRect(1188, 652, 86, 138); ctx.shadowBlur = 0; tint(.5); ctx.lineWidth = 2; ctx.strokeStyle = col; ctx.strokeRect(1188, 652, 86, 138); wht(.25); ctx.fillRect(1196, 660, 70, 14); }
      // plante en pot (pot noir à bandes blanches, grandes feuilles)
      { [[1390,230,58],[1300,335,52],[1345,262,46],[1535,300,56],[1500,420,50],[1455,350,48],[1292,470,42],[1522,505,40]].forEach((l, i) => { const bx = 1398 + (i - 3.5)*5, by = 650, ex = l[0] + Math.sin(t*.8 + i)*5, ey = l[1], mx = (bx + ex)/2, my = (by + ey)/2, dx = ey - by, dy = bx - ex, nl = Math.hypot(dx, dy) || 1, nx = dx/nl*l[2], ny = dy/nl*l[2];
          blk(.86); ctx.beginPath(); ctx.moveTo(bx, by); ctx.quadraticCurveTo(mx + nx, my + ny, ex, ey); ctx.quadraticCurveTo(mx - nx, my - ny, bx, by); ctx.fill(); tint(.2); ctx.fill(); ctx.strokeStyle = col; tint(.6); ctx.lineWidth = 1.6; ctx.stroke(); tint(.45); ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(ex, ey); ctx.stroke(); });
        blk(.9); ctx.beginPath(); ctx.moveTo(1330, 645); ctx.lineTo(1465, 645); ctx.lineTo(1450, 810); ctx.lineTo(1345, 810); ctx.closePath(); ctx.fill(); wht(.7); ctx.fillRect(1330, 645, 135, 14); ctx.fillRect(1346, 770, 103, 14); tint(.5); ctx.strokeRect(1330, 645, 135, 165); }
      // ----- détails de l'intérieur du bâtiment -----
      { ctx.strokeStyle = col;
        // pan gauche : joints de panneaux, rivets, grille d'aération, câbles
        tint(.28); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 140); ctx.lineTo(560, 140); ctx.moveTo(0, 330); ctx.lineTo(430, 330); ctx.moveTo(0, 520); ctx.lineTo(300, 520); ctx.moveTo(150, 0); ctx.lineTo(150, 712); ctx.moveTo(330, 0); ctx.lineTo(330, 330); ctx.stroke();
        tint(.5); for(let y = 30; y < 700; y += 55){ ctx.fillRect(10, y, 4, 4); ctx.fillRect(138, y, 4, 4); } for(let y = 30; y < 320; y += 55) ctx.fillRect(318, y, 4, 4);
        blk(.55); ctx.fillRect(170, 170, 140, 90); tint(.4); ctx.lineWidth = 1.5; ctx.strokeRect(170, 170, 140, 90); for(let y = 182; y < 255; y += 12){ tint(.38); ctx.fillRect(178, y, 124, 3); }
        // écran mural : barres lumineuses qui défilent (aucun texte)
        blk(.7); ctx.fillRect(20, 360, 120, 90); tint(.12); ctx.fillRect(20, 360, 120, 90); tint(.6); ctx.lineWidth = 2; ctx.strokeRect(20, 360, 120, 90);
        for(let k=0;k<5;k++){ tint(.35 + .25*Math.sin(t*1.6 + k*1.4)); ctx.fillRect(30, 372 + k*15, 20 + ((t*18 + k*23) % 70), 5); }
        tint(.7); ctx.beginPath(); ctx.arc(130, 440, 3, 0, 6.283); ctx.fill();
        // voyants d'état le long du bord de la vitre
        for(let i=0;i<6;i++){ const f = i/6, lx = 592 - f*262 - 18, ly = 58 + f*574, on = Math.sin(t*2 + i*1.7) > -.2; wht(on ? .85 : .25); ctx.fillRect(lx, ly, 7, 7); }
        // câbles qui pendent et conduits au plafond
        tint(.5); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(620, 58); ctx.quadraticCurveTo(700, 110 + Math.sin(t*.8)*4, 780, 62); ctx.moveTo(820, 52); ctx.quadraticCurveTo(900, 96 + Math.sin(t*.9 + 1)*4, 1010, 44); ctx.stroke();
        ctx.lineWidth = 7; tint(.2); ctx.beginPath(); ctx.moveTo(600, 30); ctx.lineTo(1180, 6); ctx.stroke(); ctx.lineWidth = 1.5; tint(.5); ctx.beginPath(); ctx.moveTo(600, 26); ctx.lineTo(1180, 2); ctx.stroke();
        // bandeau lumineux au plafond
        ctx.shadowColor = col; ctx.shadowBlur = 24; wht(.5 + .08*Math.sin(t*1.3)); ctx.fillRect(1250, 3, 420, 4); ctx.shadowBlur = 0; wht(.05); ctx.beginPath(); ctx.moveTo(1250, 7); ctx.lineTo(1670, 7); ctx.lineTo(1760, 140); ctx.lineTo(1160, 140); ctx.closePath(); ctx.fill();
        // rebord : joints, grilles, plaque, câble au sol
        tint(.3); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(0, 768); ctx.lineTo(2000, 768); ctx.moveTo(430, 740); ctx.lineTo(430, 837); ctx.moveTo(1040, 726); ctx.lineTo(1040, 837); ctx.moveTo(1640, 744); ctx.lineTo(1640, 837); ctx.stroke();
        for(let i=0;i<7;i++){ tint(.35); ctx.fillRect(1700 + i*0, 782 + i*7, 120, 2); }
        tint(.5); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 810); ctx.bezierCurveTo(300, 790, 600, 826, 900, 806); ctx.stroke(); ctx.lineWidth = 1.5; wht(.2); ctx.stroke();
        // tablette de données qui brille
        blk(.8); ctx.beginPath(); ctx.moveTo(520, 790); ctx.lineTo(650, 782); ctx.lineTo(668, 822); ctx.lineTo(536, 832); ctx.closePath(); ctx.fill(); tint(.18); ctx.fill(); tint(.65); ctx.lineWidth = 2; ctx.stroke();
        for(let k=0;k<3;k++){ tint(.35 + .25*Math.sin(t*2 + k)); ctx.fillRect(540 + k*6, 796 + k*8, 80 - k*14, 4); }
        // tasse fumante
        blk(.9); ctx.fillRect(760, 740, 54, 52); tint(.25); ctx.fillRect(760, 740, 54, 52); tint(.7); ctx.strokeRect(760, 740, 54, 52); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(818, 764, 13, -1.4, 1.4); ctx.stroke(); wht(.4); ctx.fillRect(766, 744, 42, 4);
        for(let k=0;k<3;k++){ const ph = (t*.45 + k*.33) % 1; wht(.22*(1 - ph)); ctx.beginPath(); ctx.arc(787 + Math.sin(t*1.6 + k*2)*8*ph + (k - 1)*7, 732 - ph*70, 5 + ph*9, 0, 6.283); ctx.fill(); }
        // poussières en suspension dans la lumière
        if(!S.motes){ S.motes = Array.from({length:34}, () => ({ x:rnd(560, 1900), y:rnd(60, 700), v:rnd(2, 8), ph:rnd(0, 6.28), r:rnd(1, 2.4) })); }
        S.motes.forEach(m => { m.y -= m.v*dt; m.x += Math.sin(t*.6 + m.ph)*10*dt; if(m.y < 40){ m.y = 700; m.x = rnd(560, 1900); } wht(.2 + .18*Math.sin(t*1.4 + m.ph)); ctx.fillRect(m.x, m.y, m.r, m.r); });
      }
      setS(); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.lineJoin = 'miter';
    } else if(kind === 'cliff'){
      const S = inst.S, t = (S.t += dt);
      if(!S.c || S.col !== inst.color) S.render();
      const setI = () => ctx.setTransform(dpr*S.s, 0, 0, dpr*S.s, dpr*(W/2 - S.cxI*S.s), dpr*(H/2 - S.cyI*S.s)), setS = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const col = inst.color, tint = a => { ctx.fillStyle = col; ctx.globalAlpha = a; }, wht = a => { ctx.fillStyle = '#fff'; ctx.globalAlpha = a; };
      ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      // ----- vent : brise constante + bourrasques qui montent et retombent -----
      S.gT -= dt;
      if(S.gT <= 0 && S.gDur <= 0){ S.gDur = rnd(1.8, 3.2); S.gAge = 0; S.gStr = rnd(.65, 1); S.gT = rnd(3.2, 6.5);
        for(let i=0;i<5;i++) S.bands.push({ x:S.vl - rnd(200, 900), y:rnd(240, 760), len:rnd(320, 760), v:rnd(1500, 2400), h:rnd(8, 26), a:rnd(.05, .11) }); }
      if(S.gDur > 0){ S.gAge += dt; const u = S.gAge/S.gDur; S.gA = u >= 1 ? 0 : S.gStr*Math.pow(Math.sin(Math.PI*u), 2); if(u >= 1) S.gDur = 0; } else S.gA = 0;
      const gA = S.gA, wind = 85 + gA*900;
      setI();
      // ----- ciel : étoiles qui scintillent -----
      S.stars.forEach(s => { const a = .25 + .5*Math.max(0, Math.sin(t*s.sp + s.ph)); wht(a); ctx.fillRect(s.x, s.y, s.r, s.r); });
      setS(); ctx.globalAlpha = .8; ctx.drawImage(S.c, 0, 0, W, H);
      setI();
      // ----- lumière rasante qui balaie la neige + éclats -----
      { const sx = ((t*.1) % 1.5 - .25)*2300; ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const clipPoly = P => { ctx.beginPath(); P.forEach((a, i) => i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1])); ctx.closePath(); };
        clipPoly(S.MT); clipPoly(S.SL);
        ctx.beginPath(); S.MT.forEach((a, i) => i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1])); ctx.closePath(); S.SL.forEach((a, i) => i ? ctx.lineTo(a[0], a[1]) : ctx.moveTo(a[0], a[1])); ctx.closePath(); ctx.clip();
        ctx.translate(sx, 0); ctx.transform(1, 0, -.26, 1, 0, 0); const gr = ctx.createLinearGradient(-170, 0, 170, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.5, 'rgba(255,255,255,.17)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gr; ctx.globalAlpha = 1; ctx.fillRect(-170, -100, 340, 1300);
        ctx.restore();
        S.glints.forEach(g => { const a = Math.sin(t*g.sp + g.ph); if(a > .78){ const k = (a - .78)/.22; wht(.85*k); ctx.beginPath(); ctx.moveTo(g.x, g.y - g.r*k); ctx.lineTo(g.x + 1.4, g.y - 1.4); ctx.lineTo(g.x + g.r*k, g.y); ctx.lineTo(g.x + 1.4, g.y + 1.4); ctx.lineTo(g.x, g.y + g.r*k); ctx.lineTo(g.x - 1.4, g.y + 1.4); ctx.lineTo(g.x - g.r*k, g.y); ctx.lineTo(g.x - 1.4, g.y - 1.4); ctx.closePath(); ctx.fill(); } }); }
      // ----- le vaisseau (même modèle 3D que « Manœuvre ») posé sur le bloc -----
      { const cam = mkCam({ tx:0, ty:0, yaw:S.cy === undefined ? -1.85 : S.cy, pitch:S.cp === undefined ? .55 : S.cp, d:10 }, 1383, 408, 78);
        const pose = { pos:[0, 0, 0], roll:.03, pitch:.08, yaw:0 };
        const shiver = gA*.012*Math.sin(t*38);
        // ombre portée sur la neige
        ctx.save(); ctx.beginPath(); S.SL.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.clip(); ctx.fillStyle = '#000';
        ctx.translate(1372, 576); ctx.rotate(-.04); ctx.scale(1, .2); ctx.globalAlpha = .38; ctx.beginPath(); ctx.arc(0, 0, 215, 0, 6.283); ctx.fill();
        ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(-10, 0, 150, 0, 6.283); ctx.fill(); ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(-14, 0, 95, 0, 6.283); ctx.fill(); ctx.restore();
        // halo des tuyères sur la roche (pulse lent)
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; const pu = .7 + .3*Math.sin(t*2.4); const rg = ctx.createRadialGradient(1440, 478, 4, 1440, 478, 150); rg.addColorStop(0, 'rgba(255,170,90,' + (.28*pu) + ')'); rg.addColorStop(1, 'rgba(255,170,90,0)'); ctx.fillStyle = rg; ctx.globalAlpha = 1; ctx.fillRect(1280, 320, 340, 320); ctx.restore();
        const list = []; ship3(list, cam, { pos:pose.pos, roll:pose.roll + shiver, pitch:pose.pitch, yaw:pose.yaw }, { fl:.1 + .06*Math.sin(t*11) + gA*.04, gear:1, scale:1, A:1 }); flush(list);
        const P3 = v => { const r = rotShip(v, pose.roll, pose.pitch, pose.yaw); return cam.proj(r); };
        // feux de navigation (rouge à gauche, vert à droite) + strobe blanc + lueur des tuyères
        const nav = (p, c, a, r) => { if(!p) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = c; ctx.shadowBlur = 22; ctx.fillStyle = c; ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#fff'; ctx.globalAlpha = a*.8; ctx.beginPath(); ctx.arc(p[0], p[1], r*.4, 0, 6.283); ctx.fill(); ctx.restore(); };
        const blink = (t % 1.4) < .55 ? 1 : .12;
        nav(P3([-1.75, .14, -2.3]), '#ff2a2a', .95*blink, 5); nav(P3([-1.75, .14, 2.3]), '#22ff66', .95*blink, 5);
        const st = t % 2.2, sa = (st < .08 || (st > .26 && st < .34)) ? 1 : 0; if(sa) nav(P3([-1.9, .5, 0]), '#ffffff', 1, 7);
        [-1, 1].forEach(sd => { const p = P3([-2.55, .05, sd*1.225]); if(!p) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; const rr = 26 + 6*Math.sin(t*9 + sd), gg = ctx.createRadialGradient(p[0], p[1], 1, p[0], p[1], rr); gg.addColorStop(0, 'rgba(255,200,130,.85)'); gg.addColorStop(.4, 'rgba(255,120,40,.35)'); gg.addColorStop(1, 'rgba(255,100,30,0)'); ctx.fillStyle = gg; ctx.globalAlpha = .55 + .25*Math.sin(t*7 + sd*2); ctx.beginPath(); ctx.arc(p[0], p[1], rr, 0, 6.283); ctx.fill(); ctx.restore(); });
        // reflet qui court sur la verrière et le nez + éclat de lumière sur l'aile
        const gl = (t*.42) % 1.6; if(gl < 1){ const k = Math.sin(Math.PI*gl), p1 = P3([1.3, .4, 0]), p2 = P3([2.4, .1, 0]); [p1, p2].forEach((p, i) => { if(!p) return; const q = k*(i ? .8 : 1); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff'; ctx.globalAlpha = .9*q; const r = 14*q; ctx.beginPath(); ctx.moveTo(p[0], p[1] - r); ctx.lineTo(p[0] + 2, p[1] - 2); ctx.lineTo(p[0] + r, p[1]); ctx.lineTo(p[0] + 2, p[1] + 2); ctx.lineTo(p[0], p[1] + r); ctx.lineTo(p[0] - 2, p[1] + 2); ctx.lineTo(p[0] - r, p[1]); ctx.lineTo(p[0] - 2, p[1] - 2); ctx.closePath(); ctx.fill(); ctx.restore(); }); }
        // liseré de lumière qui parcourt le bord de l'aile gauche
        { const f = (t*.55) % 1.3, a = P3([-1.3, .1, -2.3 + 0]), b = P3([-1.3, .1, -.7]); if(a && b && f < 1){ const x = a[0] + (b[0] - a[0])*f, y = a[1] + (b[1] - a[1])*f; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.fillStyle = col; ctx.globalAlpha = .9*Math.sin(Math.PI*f); ctx.beginPath(); ctx.arc(x, y, 3.5, 0, 6.283); ctx.fill(); ctx.restore(); } }
      }
      // ----- rafales : bandes de neige soufflée -----
      S.bands = S.bands.filter(b => { b.x += b.v*dt*(.4 + gA); if(b.x - b.len > S.vr + 100) return false; wht(b.a*Math.min(1, .2 + gA*1.4)); ctx.beginPath(); ctx.ellipse(b.x, b.y, b.len/2, b.h/2, -.04, 0, 6.283); ctx.fill(); return true; });
      // ----- neige emportée -----
      S.fAcc += (16 + gA*140)*dt; const SRC = [[0,455],[200,430],[330,412],[440,405],[520,470],[585,548],[760,512],[860,492],[1000,474],[1090,502]], SLT = [[1090,348],[1235,352],[1305,335],[1445,342],[1518,430]];
      while(S.fAcc >= 1 && S.flakes.length < 340){ S.fAcc -= 1; const r = Math.random(); let x, y;
        if(r < .5){ const i = Math.floor(Math.random()*(SRC.length - 1)), f = Math.random(); x = SRC[i][0] + (SRC[i+1][0] - SRC[i][0])*f; y = SRC[i][1] + (SRC[i+1][1] - SRC[i][1])*f - rnd(0, 8); }
        else if(r < .78){ const i = Math.floor(Math.random()*(SLT.length - 1)), f = Math.random(); x = SLT[i][0] + (SLT[i+1][0] - SLT[i][0])*f; y = SLT[i][1] + (SLT[i+1][1] - SLT[i][1])*f - rnd(0, 6); }
        else { x = rnd(S.vl - 60, 1080); y = rnd(Math.max(0, x*.38 - 20), 460); }
        S.flakes.push({ x, y, vx:wind*rnd(.3, .8), vy:-rnd(10, 60), s:rnd(1.2, 3.6), age:0, life:rnd(1.6, 3.4), ph:rnd(0, 6.28) }); }
      ctx.strokeStyle = '#fff'; S.flakes = S.flakes.filter(f => {
        f.age += dt; if(f.age >= f.life) return false;
        f.vx += (wind*(.75 + .35*Math.sin(f.ph + t*1.3)) - f.vx)*Math.min(1, dt*1.8); f.vy += ((-35 - gA*170 + Math.sin(t*2.3 + f.ph + f.x*.004)*55) - f.vy)*Math.min(1, dt*1.5);
        f.x += f.vx*dt; f.y += f.vy*dt; if(f.x > S.vr + 80 || f.y < -40) return false;
        ctx.globalAlpha = Math.min(1, f.age*4)*(1 - f.age/f.life)*(.45 + .4*Math.min(1, gA*1.5)); ctx.lineWidth = f.s;
        ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx*.022, f.y - f.vy*.022); ctx.stroke(); return true; });
      setS(); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    } else if(kind === 'cockpit'){
      const S = inst.S, t = (S.t += dt);
      if(!S.c || S.col !== inst.color) S.render();
      const setI = () => ctx.setTransform(dpr*S.s, 0, 0, dpr*S.s, dpr*(W/2 - S.cxI*S.s), dpr*(H/2 - S.cyI*S.s)), setS = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const col = inst.color, tint = a => { ctx.fillStyle = col; ctx.globalAlpha = a; }, wht = a => { ctx.fillStyle = '#fff'; ctx.globalAlpha = a; }, blk = a => { ctx.fillStyle = '#000'; ctx.globalAlpha = a; };
      ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      const VX = 1010, VY = 350, disc = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); };
      setI();
      // ----- ciel : on traverse des nuages (cercles translucides), soleil au loin -----
      tint(.05); ctx.fillRect(0, 0, 1920, 1080); wht(.015); ctx.fillRect(0, 0, 1920, 360);
      const blob = (x, y, r, a, k) => { ctx.beginPath(); for(let i=0;i<6;i++){ const ox = [-1.15,-.5,.15,.8,-.2,.45][i]*r, oy = [.1,-.25,.12,-.18,.3,.28][i]*r, rr = r*[.62,.8,.95,.66,.55,.5][i]; ctx.moveTo(x + ox + rr, y + oy); ctx.arc(x + ox, y + oy, rr, 0, 6.283); } tint(a); ctx.fill(); wht(a*.22); ctx.save(); ctx.translate(0, -r*.14); ctx.fill(); ctx.restore(); };
      // grand banc de nuages à gauche qui dérive doucement
      [[170,380,150,.1],[420,300,120,.08],[640,420,170,.1],[260,620,190,.09],[560,640,150,.08],[800,520,130,.07],[90,160,120,.06],[520,120,110,.05],[780,260,90,.05]].forEach((q, i) => blob(q[0] + Math.sin(t*.35 + i)*14, q[1] + Math.sin(t*.5 + i*2)*6, q[2], q[3]));
      // horizon : sol lointain très sombre
      blk(.7); ctx.beginPath(); ctx.moveTo(-40, 860); ctx.lineTo(520, 740); ctx.lineTo(940, 650); ctx.lineTo(940, 760); ctx.lineTo(-40, 1100); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.globalAlpha = .5; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.beginPath(); ctx.moveTo(-40, 860); ctx.lineTo(520, 740); ctx.lineTo(940, 650); ctx.stroke(); ctx.shadowBlur = 0;
      // lignes de vitesse fines
      ctx.strokeStyle = '#fff'; S.lines.forEach(k => { const u = (t*.2*k.w + k.ph) % 1, r0 = 160 + u*u*1700, r1 = r0 + 30 + u*260; ctx.globalAlpha = .16*Math.sin(Math.PI*u); ctx.lineWidth = 1 + u*2; ctx.beginPath(); ctx.moveTo(VX + Math.cos(k.a)*r0*1.4, VY + 90 - Math.sin(k.a)*r0*.5); ctx.lineTo(VX + Math.cos(k.a)*r1*1.4, VY + 90 - Math.sin(k.a)*r1*.5); ctx.stroke(); });
      // nuages traversés : amas de cercles qui grossissent en filant vers nous
      S.puffs.forEach(p => { p.age += dt; if(p.age >= S.LIFE) Object.assign(p, S.mkP(0));
        const u = p.age/S.LIFE, r = 30*Math.exp(Math.log(60)*u), ang = p.a + p.da*u, sz = 14 + r*.32*p.w, x = VX + Math.cos(ang)*r*1.5, y = VY + 70 + Math.sin(ang)*r*.55 + r*.55, al = Math.min(1, u*7)*Math.min(1, (1 - u)*6);
        blob(x, y, sz, al*.11); });
      // soleil : cœur blanc, halo et anneaux fins
      { const sx = 1065, sy = 245, pu = Math.sin(t*1.3)*4;
        tint(.05); disc(sx, sy, 250 + pu*2); tint(.07); disc(sx, sy, 150 + pu);
        ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.lineWidth = 2; [[190, .22],[110, .4]].forEach((q, i) => { ctx.globalAlpha = q[1]; ctx.beginPath(); ctx.arc(sx, sy, q[0] + pu*(1 + i), 0, 6.283); ctx.stroke(); }); ctx.shadowBlur = 0;
        ctx.save(); ctx.translate(sx, sy); ctx.rotate(t*.03); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; for(let i=0;i<10;i++){ ctx.rotate(.628); ctx.globalAlpha = .06 + .06*Math.sin(t*.8 + i*1.4); ctx.beginPath(); ctx.moveTo(100, 0); ctx.lineTo(1400, 0); ctx.stroke(); } ctx.restore();
        ctx.shadowColor = col; ctx.shadowBlur = 36; wht(1); disc(sx, sy, 38); ctx.shadowBlur = 0; }
      // ----- habitacle -----
      S.bumpT -= dt; if(S.bumpT <= 0){ S.bump = rnd(3, 7); S.bumpT = rnd(3.5, 7); } S.bump *= Math.pow(.25, dt);
      const sx = Math.sin(t*1.7)*1.3 + Math.sin(t*5.1)*.6 + S.bump*Math.sin(t*23)*.5, sy = Math.sin(t*1.3 + 1)*1.4 + Math.sin(t*4.3)*.7 + S.bump*Math.cos(t*19)*.6;
      ctx.globalAlpha = 1; setS(); ctx.drawImage(S.fg, 0, 0, W, H, sx*S.s - 10, sy*S.s - 10, W + 20, H + 20);
      setI(); ctx.translate(sx, sy);
      // ----- pilote casqué : on voit le côté du casque, la visière vers l'avant (gauche) -----
      { const hx = Math.sin(t*.9)*3 + S.bump*.3, hy = Math.sin(t*1.4 + 2)*2, P = (pts, a, sa, f) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.globalAlpha = .97; ctx.fillStyle = '#07070d'; ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = f || col; ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = sa; ctx.lineWidth = 2.2; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0; };
        // bras droit qui tient le manche + épaule
        P([[1930,1100],[1500,1100],[1470,990],[1390,920],[1310,890],[1290,846],[1340,826],[1430,856],[1560,900],[1700,940],[1930,930]], .13, .6);
        ctx.strokeStyle = '#fff'; ctx.globalAlpha = .35; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1330, 880); ctx.lineTo(1360, 842); ctx.moveTo(1560, 900); ctx.lineTo(1480, 1000); ctx.stroke();
        P([[1650,860],[1760,820],[1930,810],[1930,960],[1700,940]], .15, .6);
        ctx.save(); ctx.translate(hx, hy);
        // coque du casque
        ctx.beginPath(); ctx.moveTo(1930, 300); ctx.bezierCurveTo(1780, 300, 1650, 380, 1620, 520); ctx.bezierCurveTo(1596, 650, 1640, 760, 1740, 800); ctx.lineTo(1930, 820); ctx.closePath();
        ctx.globalAlpha = .97; ctx.fillStyle = '#07070d'; ctx.fill(); ctx.globalAlpha = .17; ctx.fillStyle = col; ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = .85; ctx.lineWidth = 2.6; ctx.shadowColor = col; ctx.shadowBlur = 12; ctx.stroke(); ctx.shadowBlur = 0;
        // reflet sur le dôme + arête centrale
        ctx.strokeStyle = '#fff'; ctx.globalAlpha = .4; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(1900, 330); ctx.bezierCurveTo(1790, 335, 1700, 390, 1668, 480); ctx.stroke();
        ctx.strokeStyle = col; ctx.globalAlpha = .5; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(1930, 410); ctx.bezierCurveTo(1820, 420, 1750, 470, 1730, 560); ctx.stroke();
        // visière : côté de la visière vers l'avant
        P([[1604,520],[1626,452],[1690,408],[1752,418],[1766,486],[1738,572],[1670,622],[1614,590]], .34, .95, '#6fc7ff'.length ? col : col);
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .12; ctx.beginPath(); ctx.moveTo(1640, 470); ctx.lineTo(1700, 430); ctx.lineTo(1736, 436); ctx.lineTo(1676, 560); ctx.lineTo(1632, 540); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#fff'; ctx.globalAlpha = .7; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(1650, 476); ctx.lineTo(1706, 440); ctx.stroke(); ctx.globalAlpha = .35; ctx.beginPath(); ctx.moveTo(1624, 540); ctx.lineTo(1650, 580); ctx.stroke();
        // joint de visière, vis, pièce buccale et prise d'air
        ctx.strokeStyle = col; ctx.globalAlpha = .9; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(1752, 418); ctx.lineTo(1768, 490); ctx.lineTo(1740, 576); ctx.stroke();
        P([[1612,596],[1672,626],[1744,580],[1770,660],[1710,720],[1640,690]], .2, .75);
        for(let k=0;k<4;k++){ ctx.strokeStyle = '#fff'; ctx.globalAlpha = .3; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(1650 + k*12, 646 + k*4); ctx.lineTo(1642 + k*12, 676 + k*4); ctx.stroke(); }
        [[1764,440],[1778,504],[1752,568]].forEach(q => { ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, 6.283); ctx.fillStyle = '#07070d'; ctx.globalAlpha = .9; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .55; ctx.lineWidth = 1.4; ctx.stroke(); });
        // oreillette + câble de com
        ctx.beginPath(); ctx.arc(1830, 620, 52, 0, 6.283); ctx.fillStyle = '#07070d'; ctx.globalAlpha = .95; ctx.fill(); ctx.fillStyle = col; ctx.globalAlpha = .2; ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = .9; ctx.lineWidth = 2.6; ctx.stroke();
        ctx.beginPath(); ctx.arc(1830, 620, 28, 0, 6.283); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .4; ctx.lineWidth = 1.6; ctx.stroke(); ctx.beginPath(); ctx.arc(1830, 620, 8, 0, 6.283); ctx.fillStyle = '#fff'; ctx.globalAlpha = .55; ctx.fill();
        ctx.strokeStyle = col; ctx.globalAlpha = .6; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(1790, 660); ctx.bezierCurveTo(1760, 740, 1730, 800, 1700, 850); ctx.stroke();
        ctx.restore();
        // collier de combinaison
        ctx.strokeStyle = '#fff'; ctx.globalAlpha = .45; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(1690, 800); ctx.quadraticCurveTo(1820, 860, 1930, 840); ctx.stroke(); ctx.strokeStyle = col; ctx.globalAlpha = .8; ctx.beginPath(); ctx.moveTo(1700, 820); ctx.quadraticCurveTo(1820, 880, 1930, 862); ctx.stroke(); }
      // ----- écrans animés (rectangles qui affichent des infos) -----
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
      { const X = 956, Y = 596, w = 158, h = 186; ctx.save(); ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.clip();
        for(let k=0;k<4;k++){ wht(.3 + .25*Math.max(0, Math.sin(t*2 + k*1.4))); ctx.fillRect(X + 8 + k*36, Y + 8, 30, 6); }
        const cx0 = X + 44, cy0 = Y + 66, a = t*1.5; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(cx0, cy0, 32, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .22; ctx.beginPath(); ctx.arc(cx0, cy0, 16, 0, 6.283); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .16; ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.arc(cx0, cy0, 32, a - .7, a); ctx.closePath(); ctx.fill(); ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + Math.cos(a)*32, cy0 + Math.sin(a)*32); ctx.stroke();
        ctx.globalAlpha = .8; ctx.beginPath(); ctx.moveTo(cx0, cy0 - 9); ctx.lineTo(cx0 + 7, cy0 + 8); ctx.lineTo(cx0 - 7, cy0 + 8); ctx.closePath(); ctx.fill();
        for(let k=0;k<4;k++){ wht(.28); ctx.fillRect(X + 92, Y + 34 + k*16, 56, 3); wht(.75); ctx.fillRect(X + 92, Y + 34 + k*16, 14 + 42*(.5 + .5*Math.sin(t*(1 + k*.4) + k*2)), 3); }
        ctx.strokeStyle = '#fff'; ctx.globalAlpha = .3; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(X + 6, Y + 112); ctx.lineTo(X + w - 6, Y + 112); ctx.stroke();
        ctx.beginPath(); for(let i=0;i<=34;i++){ const gx = X + 8 + i*4.2, gy = Y + 144 + Math.sin(i*.5 - t*3)*14*Math.sin(t*.6 + i*.08) + Math.sin(i*1.3 + t*2)*4; i ? ctx.lineTo(gx, gy) : ctx.moveTo(gx, gy); } ctx.globalAlpha = .9; ctx.lineWidth = 2.4; ctx.stroke();
        wht(.18); ctx.fillRect(X + 8, Y + 118 + ((t*28) % 56), w - 16, 2);
        wht(.3); ctx.fillRect(X + 8, Y + 174, w - 16, 4); wht(.85); ctx.fillRect(X + 8, Y + 174, (w - 16)*((t*.12) % 1), 4);
        ctx.restore(); }
      { const X = 1314, Y = 596, w = 164, h = 186; ctx.save(); ctx.beginPath(); ctx.rect(X, Y, w, h); ctx.clip();
        wht(.3); ctx.fillRect(X + 8, Y + 10, w - 16, 5); wht(.85); ctx.fillRect(X + 8, Y + 10, (w - 16)*((t*.18) % 1), 5);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.globalAlpha = .6; ctx.strokeRect(X + 10, Y + 28, w - 20, 74); ctx.globalAlpha = .4; ctx.beginPath(); ctx.moveTo(X + 10, Y + 28); ctx.lineTo(X + w - 10, Y + 102); ctx.moveTo(X + w - 10, Y + 28); ctx.lineTo(X + 10, Y + 102); ctx.stroke();
        wht(.5 + .4*Math.sin(t*3)); ctx.beginPath(); ctx.arc(X + w/2 + Math.sin(t*.9)*34, Y + 65 + Math.cos(t*1.3)*20, 4, 0, 6.283); ctx.fill();
        wht(.14); ctx.fillRect(X + 10, Y + 28 + ((t*26) % 74), w - 20, 2);
        const cx0 = X + 42, cy0 = Y + 144; ctx.globalAlpha = .55; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx0, cy0, 26, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .9; ctx.beginPath(); for(let k=0;k<8;k++){ const aa = t*.8 + k*.785; ctx.moveTo(cx0 + Math.cos(aa)*20, cy0 + Math.sin(aa)*20); ctx.lineTo(cx0 + Math.cos(aa)*26, cy0 + Math.sin(aa)*26); } ctx.stroke();
        ctx.globalAlpha = .9; ctx.beginPath(); ctx.moveTo(cx0, cy0 - 12); ctx.lineTo(cx0 + 5, cy0 + 4); ctx.lineTo(cx0 - 5, cy0 + 4); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
        for(let k=0;k<4;k++){ wht(.28); ctx.fillRect(X + 84, Y + 122 + k*14, 66, 3); wht(.8); ctx.fillRect(X + 84, Y + 122 + k*14, 10 + 56*(.5 + .5*Math.sin(t*(1.3 + k*.3) + k*1.7)), 3); }
        ctx.restore(); }
      { const cx0 = 1176, cy0 = 676, a = t*1.1; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.globalAlpha = .5; ctx.beginPath(); ctx.ellipse(cx0, cy0, 32, 11, 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .25; ctx.beginPath(); ctx.ellipse(cx0, cy0, 17, 6, 0, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .85; ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(cx0 + Math.cos(a)*32, cy0 + Math.sin(a)*11); ctx.stroke(); }
      ctx.fillStyle = '#fff'; for(let i=0;i<6;i++){ ctx.globalAlpha = .1 + .5*Math.max(0, Math.sin(t*2 + i*1.3)); ctx.fillRect(970 + i*(140/6), 572, 140/6 - 6, 12); ctx.globalAlpha = .1 + .5*Math.max(0, Math.sin(t*1.7 + i*1.9)); ctx.fillRect(1310 + i*20, 572, 14, 12); }
      ctx.restore();
      ctx.fillStyle = '#ff3a2a'; [[1062,806],[1074,806],[1086,806]].forEach((q, i) => { ctx.globalAlpha = (Math.sin(t*3 + i*2.1) > .1) ? .9 : .15; ctx.fillRect(q[0], q[1], 8, 10); });
      // éblouissement du soleil sur la verrière (disque plat qui pulse)
      setI(); ctx.save(); ctx.globalCompositeOperation = 'lighter'; wht(.02 + .012*Math.sin(t*1.1)); disc(1065, 245, 320); ctx.restore();
      S.dust.forEach(d => { d.x -= d.v*dt; d.y += d.v*.25*dt; if(d.x < -10 || d.y > 1090){ d.x = rnd(1200, 1930); d.y = rnd(0, 700); } wht(.14 + .12*Math.sin(t*1.4 + d.ph)); ctx.fillRect(d.x, d.y, d.r, d.r); });
      setS(); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    } else if(kind === 'godray'){
      const S = inst.S, t = (S.t += dt);
      if(!S.c || S.col !== inst.color) S.render();
      const setI = () => ctx.setTransform(dpr*S.s, 0, 0, dpr*S.s, dpr*(W/2 - S.cxI*S.s), dpr*(H/2 - S.cyI*S.s)), setS = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const col = inst.color, tint = a => { ctx.fillStyle = col; ctx.globalAlpha = a; }, wht = a => { ctx.fillStyle = '#fff'; ctx.globalAlpha = a; }, blk = a => { ctx.fillStyle = '#000'; ctx.globalAlpha = a; };
      ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      setI();
      const SX = 1015, SY = 540;
      const blob = (x, y, r, a) => { ctx.beginPath(); for(let i=0;i<6;i++){ const ox = [-1.15,-.5,.15,.8,-.2,.45][i]*r, oy = [.1,-.25,.12,-.18,.3,.28][i]*r, rr = r*[.62,.8,.95,.66,.55,.5][i]; ctx.moveTo(x + ox + rr, y + oy); ctx.arc(x + ox, y + oy, rr, 0, 6.283); } tint(a); ctx.fill(); wht(a*.22); ctx.save(); ctx.translate(0, -r*.14); ctx.fill(); ctx.restore(); };
      const land = (pts, a, sa, rimA) => { ctx.beginPath(); ctx.moveTo(-60, 1140); pts.forEach(q => ctx.lineTo(q[0], q[1])); ctx.lineTo(1980, 1140); ctx.closePath(); ctx.globalAlpha = .93; ctx.fillStyle = '#07070d'; ctx.fill(); tint(a); ctx.fill();
        ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.strokeStyle = rimA ? '#fff' : col; ctx.globalAlpha = sa; ctx.lineWidth = rimA ? 2 : 1.8; ctx.shadowColor = col; ctx.shadowBlur = 9; ctx.stroke(); ctx.shadowBlur = 0; };
      // ----- ciel : lueur d'horizon, nuages en amas de cercles translucides -----
      tint(.045); ctx.fillRect(-60, -60, 2040, 1200);
      for(let k=0;k<6;k++){ tint(.03); ctx.beginPath(); ctx.ellipse(SX, 520, 1500 - k*210, 150 - k*20, 0, 0, 6.283); ctx.fill(); }
      wht(.025 + .012*Math.sin(t*.9)); ctx.beginPath(); ctx.ellipse(SX, 505, 900, 70, 0, 0, 6.283); ctx.fill();
      [[1380,230,190,.11],[1150,300,150,.09],[1620,330,170,.1],[1850,230,150,.08],[760,360,140,.07],[380,230,170,.06],[130,100,150,.05],[640,120,130,.05],[1020,100,150,.05],[1500,100,120,.06],[1700,500,150,.09],[1880,440,130,.07],[200,470,130,.05]].forEach((q, i) => blob(q[0] + Math.sin(t*.22 + i*1.7)*22, q[1] + Math.sin(t*.4 + i)*5, q[2], q[3] + .012*Math.sin(t*.7 + i*2.3)));
      // ----- montagnes : couches translucides, arêtes qui brillent -----
      land([[0,545],[300,540],[620,548],[780,545],[825,528],[858,527],[900,552],[945,535],[985,520],[1015,495],[1045,520],[1075,538],[1120,505],[1150,530],[1190,560],[1260,552],[1300,535],[1345,562],[1420,575],[1500,578],[1600,574],[1690,592],[1790,598],[1920,600]], .1, .5, true);
      // lacs lointains à gauche
      [[200,590,160,9],[520,577,110,7],[330,574,70,5]].forEach(q => { ctx.beginPath(); ctx.ellipse(q[0], q[1], q[2], q[3], 0, 0, 6.283); wht(.06); ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = .4; ctx.lineWidth = 1.4; ctx.stroke(); });
      land([[0,640],[300,615],[560,625],[700,598],[810,538],[850,533],[880,560],[930,545],[1015,500],[1090,548],[1130,528],[1180,556],[1250,640],[1350,690],[1500,682],[1650,722],[1920,760]], .1, .55, true);
      // face éclairée de l'arête centrale
      ctx.beginPath(); ctx.moveTo(1015, 500); ctx.lineTo(1090, 548); ctx.lineTo(1040, 610); ctx.lineTo(985, 560); ctx.closePath(); wht(.07); ctx.fill();
      ctx.beginPath(); ctx.moveTo(850, 533); ctx.lineTo(930, 545); ctx.lineTo(880, 600); ctx.lineTo(820, 570); ctx.closePath(); wht(.05); ctx.fill();
      // facettes et arêtes secondaires qui descendent des sommets
      [[[1015,500],[1060,600],[1130,720],[1000,770],[960,600]],[[850,533],[800,620],[700,730],[860,740],[900,620]],[[1120,528],[1170,620],[1300,740],[1180,790],[1110,640]]].forEach((f, i) => { ctx.beginPath(); f.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); if(i % 2) wht(.04); else tint(.09); ctx.fill(); });
      ctx.strokeStyle = col; ctx.lineWidth = 1.5; ctx.globalAlpha = .4; [[[1015,500],[960,600],[900,700],[820,820]],[[1015,500],[1060,600],[1130,720],[1180,850]],[[850,533],[800,620],[700,720],[580,850]],[[1120,528],[1170,620],[1300,740],[1420,880]],[[930,545],[900,640],[850,760]],[[1250,640],[1330,760],[1450,900]]].forEach(l => { ctx.beginPath(); l.forEach((q, k) => k ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); });
      land([[0,780],[260,740],[560,790],[860,745],[1100,695],[1230,705],[1500,810],[1720,840],[1920,890]], .11, .5, false);
      // ombres des rayons : grands triangles sombres qui descendent vers nous
      blk(.5); ctx.beginPath(); ctx.moveTo(858, 535); ctx.lineTo(470, 1090); ctx.lineTo(660, 1090); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(1015, 505); ctx.lineTo(1080, 1090); ctx.lineTo(1230, 1090); ctx.closePath(); ctx.fill();
      blk(.3); ctx.beginPath(); ctx.moveTo(1120, 510); ctx.lineTo(1420, 1090); ctx.lineTo(1560, 1090); ctx.closePath(); ctx.fill();
      land([[0,930],[400,900],[800,960],[1200,920],[1600,975],[1920,940]], .13, .5, false);
      // ----- faisceaux : la lumière jaillit de derrière les pics, vers le ciel puis vers nous -----
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff';
      for(let k=0;k<14;k++){ const d = k - 6.5, a = d*.105 + Math.sin(t*.25 + k)*.006, w = .05 + .014*Math.sin(k*2.1), pu = Math.max(0, Math.sin(t*1.05 - Math.abs(d)*.55)); ctx.globalAlpha = .03 + .07*pu; ctx.beginPath(); ctx.moveTo(SX + Math.sin(a)*30, SY); ctx.lineTo(SX + Math.sin(a - w)*1500, SY + Math.cos(a - w)*1500); ctx.lineTo(SX + Math.sin(a + w)*1500, SY + Math.cos(a + w)*1500); ctx.closePath(); ctx.fill(); }
      for(let k=0;k<9;k++){ const d = k - 4, a = Math.PI + d*.22 + Math.sin(t*.2 + k*1.3)*.01, w = .045; ctx.globalAlpha = .03 + .05*Math.max(0, Math.sin(t*.8 + k*1.7)); ctx.beginPath(); ctx.moveTo(SX, SY - 40); ctx.lineTo(SX + Math.sin(a - w)*1300, SY - 40 + Math.cos(a - w)*1300); ctx.lineTo(SX + Math.sin(a + w)*1300, SY - 40 + Math.cos(a + w)*1300); ctx.closePath(); ctx.fill(); }
      // halo de l'horizon qui pulse (disques plats)
      ctx.globalAlpha = .025 + .02*Math.sin(t*.9); ctx.beginPath(); ctx.ellipse(SX, SY - 20, 900, 80, 0, 0, 6.283); ctx.fill();
      ctx.restore();
      // poussières dorées qui montent dans les faisceaux
      S.motes.forEach(m => { m.y -= m.v*dt; m.x += Math.sin(t*.5 + m.ph)*8*dt; if(m.y < 560){ m.y = 1080; m.x = rnd(300, 1650); } ctx.save(); ctx.globalCompositeOperation = 'lighter'; wht(.16 + .16*Math.sin(t*1.5 + m.ph)); ctx.fillRect(m.x, m.y, m.r, m.r); ctx.restore(); });
      // ----- le vaisseau (vu de dos, comme sur la capture) s'éloigne vers la lumière ; un autre arrive ensuite -----
      { const u = (t % S.T)/S.T, vis = Math.min(1, Math.max(0, (u - .02)/.06))*Math.min(1, Math.max(0, (.94 - u)/.08)), e = Math.pow(u, .9), s = .09 + 2.7*Math.pow(1 - e, 1.8), ox = 1015 - 50*s + Math.sin(t*.6)*7*(1 - u), oy = 520 + 243*s, roll = Math.sin(t*.8)*.045 + Math.sin(t*2.1)*.012;
        if(vis > .01){
          S.trail.push({ x:ox, y:oy + 35*s, s, age:0 });
          ctx.save(); ctx.globalAlpha = vis; ctx.translate(ox, oy); ctx.rotate(roll); ctx.scale(.25*s, .25*s); ctx.translate(-580, -410);
          const P = (pts, fill, a) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.fillStyle = fill; ctx.globalAlpha = a*vis; ctx.fill(); };
          const hull = [[580,158],[620,185],[645,205],[690,240],[770,330],[860,415],[950,470],[992,462],[918,548],[270,548],[172,468],[214,478],[330,362],[425,292],[490,226],[522,200],[540,185]];
          P(hull, '#000', .9); P(hull, col, .34);
          ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.lineWidth = 6/Math.max(.25, s*.25); ctx.globalAlpha = .95*vis; ctx.beginPath(); hull.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.stroke(); ctx.shadowBlur = 0;
          P([[214,478],[330,362],[430,300],[452,470],[282,548]], col, .26); P([[950,470],[860,415],[730,305],[708,470],[900,548]], col, .26);
          P([[490,235],[552,230],[556,262],[494,268]], col, .5); P([[612,230],[672,235],[674,264],[616,264]], col, .5);
          P([[552,262],[612,262],[606,522],[558,522]], '#000', .6);
          P([[445,325],[515,332],[500,435],[432,440]], col, .36); P([[660,332],[730,325],[742,440],[676,435]], col, .36);
          ctx.fillStyle = '#000'; ctx.globalAlpha = .95*vis; ctx.beginPath(); ctx.ellipse(580, 205, 38, 42, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = col; ctx.globalAlpha = .38*vis; ctx.fill();
          ctx.fillStyle = '#fff'; ctx.globalAlpha = .9*vis; ctx.beginPath(); ctx.ellipse(580, 180, 14, 10, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = .55*vis; ctx.fillRect(566, 205, 28, 12);
          // tuyères : deux foyers blancs qui vibrent, lueur sous le fuselage, feux de bout d'aile qui clignotent
          const fk = .82 + .18*Math.sin(t*19);
          [[432,440],[740,440]].forEach(q => { ctx.fillStyle = '#fff'; ctx.globalAlpha = .28*vis; ctx.beginPath(); ctx.ellipse(q[0], q[1], 26*fk, 38*fk, 0, 0, 6.283); ctx.fill(); ctx.globalAlpha = .95*vis; ctx.beginPath(); ctx.ellipse(q[0], q[1], 14, 22, 0, 0, 6.283); ctx.fill(); });
          ctx.fillStyle = col; ctx.globalAlpha = .6*vis; ctx.beginPath(); ctx.ellipse(585, 522, 64, 13, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#fff'; ctx.globalAlpha = .9*vis; ctx.fillRect(580, 536, 10, 8);
          const bl = (t % 1.3) < .6 ? 1 : .3; ctx.strokeStyle = '#fff'; ctx.lineWidth = 9; ctx.lineCap = 'butt'; ctx.globalAlpha = .95*bl*vis; ctx.beginPath(); ctx.moveTo(172, 468); ctx.lineTo(264, 545); ctx.moveTo(992, 465); ctx.lineTo(918, 545); ctx.stroke();
          ctx.restore();
        }
        if(u < .03) S.trail.length = 0;
        // sillage plat qui s'éteint derrière lui
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; S.trail = S.trail.filter(q => { q.age += dt; if(q.age > 1.5) return false; const k = 1 - q.age/1.5; wht(.07*k*vis); ctx.beginPath(); ctx.arc(q.x - (q.x - 1015)*q.age*.1, q.y + q.age*14*q.s, 3 + q.s*9*k, 0, 6.283); ctx.fill(); return true; }); ctx.restore(); }
      setS(); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    } else if(kind === 'cavern'){
      const S = inst.S, T = S.T; S.t += dt; const t = S.t, ph = t % T;
      if(!S.c || S.col !== inst.color) S.render();
      const setI = () => ctx.setTransform(dpr*S.s, 0, 0, dpr*S.s, dpr*(W/2 - S.cxI*S.s), dpr*(H/2 - S.cyI*S.s)), setS = () => ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const col = inst.color, tint = a => { ctx.fillStyle = col; ctx.globalAlpha = a; }, wht = a => { ctx.fillStyle = '#fff'; ctx.globalAlpha = a; };
      ctx.shadowBlur = 0; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      setS(); ctx.globalAlpha = 1; ctx.drawImage(S.bg, 0, 0, W, H);
      setI();
      // ----- faille de lumière : faisceau diagonal qui miroite, poussières dedans -----
      const SH = [[548,30],[1035,62],[1062,270],[1046,350],[1212,622],[1250,782],[1190,792],[1000,748],[880,650],[740,470],[640,310],[596,170]];
      ctx.save(); ctx.beginPath(); SH.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.clip();
      { const gr = ctx.createLinearGradient(0, 30, 0, 790); gr.addColorStop(0, '#fff'); gr.addColorStop(.55, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.globalAlpha = .32 + .04*Math.sin(t*.8); ctx.fillRect(500, 0, 800, 800); }
      ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = '#fff';
      for(let k = 0; k < 6; k++){ const off = ((t*14 + k*150) % 900) - 150, w = 40 + (k % 3)*28; ctx.globalAlpha = .035 + .02*Math.sin(t*.9 + k*1.7); ctx.beginPath(); ctx.moveTo(480 + off, 0); ctx.lineTo(480 + off + w, 0); ctx.lineTo(480 + off + w + 560, 800); ctx.lineTo(480 + off + 560, 800); ctx.closePath(); ctx.fill(); }
      S.motes.forEach(m => { m.u += m.v*dt; if(m.u > 1){ m.u = 0; m.w = rnd(.1, .9); } const y = 40 + m.u*730, xl = 548 + (y - 30)*.45 + (y > 350 ? (y - 350)*.3 : 0), xr = 1040 + (y - 60)*.2 + (y > 350 ? (y - 350)*.2 : 0), x = xl + (xr - xl)*m.w + Math.sin(t*.7 + m.ph)*10; wht((.2 + .3*Math.sin(t*1.6 + m.ph))*Math.sin(Math.PI*m.u)); ctx.fillRect(x, y, m.r, m.r); });
      ctx.restore();
      ctx.strokeStyle = col; ctx.globalAlpha = .45; ctx.lineWidth = 1.6; ctx.beginPath(); SH.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke();
      // brume au sol qui respire
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; [[1100,960,420,.035],[1000,880,300,.03],[1500,900,380,.025]].forEach((q, i) => { tint(q[3]*(1 + .35*Math.sin(t*.6 + i*2))); ctx.beginPath(); ctx.ellipse(q[0] + Math.sin(t*.2 + i)*20, q[1], q[2], q[2]*.2, 0, 0, 6.283); ctx.fill(); }); ctx.restore();
      // lueur des champignons qui pulse
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; [[1130,930,230],[1700,500,320],[1560,700,240],[1800,320,150]].forEach((q, i) => { const gr = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], q[2]); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = gr; ctx.globalAlpha = .12 + .07*Math.sin(t*1.2 + i*1.9); ctx.beginPath(); ctx.arc(q[0], q[1], q[2], 0, 6.283); ctx.fill(); }); ctx.restore();
      // spores qui montent
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; S.spores.forEach(s2 => { s2.y -= s2.v*dt; s2.x += Math.sin(t*.6 + s2.ph)*6*dt; if(s2.y < 220){ s2.y = rnd(700, 1080); s2.x = rnd(880, 1920); } wht(.15 + .45*Math.max(0, Math.sin(t*1.8 + s2.ph))); ctx.fillRect(s2.x, s2.y, s2.r, s2.r); }); ctx.restore();
      // ----- filon à miner + cycle : minage, éclatement, repousse -----
      const NX = 1016, NY = 790, mining = ph > .8 && ph < 6.6, grow = ph >= 8 ? Math.min(1, (ph - 8)/2) : ph < .8 ? 1 : 0, shr = ph < .8 ? 1 : ph < 6.6 ? 1 - .6*(ph - .8)/5.8 : 0, sc2 = ph >= 8 ? .4*grow + .6*grow*grow*0 + 0 : shr;
      if(ph < S.lastPh){ S.chunks = []; } S.lastPh = ph;
      if(ph >= 6.6 && !S.burst){ S.burst = 1; for(let i=0;i<14;i++){ const a = rnd(-2.6, -.5), v = rnd(120, 380); S.chunks.push({ x:NX, y:NY - 40, vx:Math.cos(a)*v, vy:Math.sin(a)*v, r:rnd(5, 11), rot:rnd(0, 6), vr:rnd(-5, 5), age:0 }); } for(let i=0;i<40;i++){ const a = rnd(0, 6.283), v = rnd(80, 420); S.sparks.push({ x:NX, y:NY - 40, vx:Math.cos(a)*v, vy:Math.sin(a)*v - 80, age:0, life:rnd(.4, 1) }); } }
      if(ph < 6.6) S.burst = 0;
      const vis = ph >= 8 ? Math.max(.3, grow) : shr;
      if(vis > .02){ const sN = vis, flick = mining ? .6 + .4*Math.sin(t*40) : 1;
        ctx.save(); ctx.translate(NX, NY); ctx.scale(sN, sN);
        ctx.beginPath(); ctx.moveTo(-70, 10); ctx.lineTo(-44, -34); ctx.lineTo(8, -44); ctx.lineTo(56, -26); ctx.lineTo(72, 10); ctx.closePath(); ctx.fillStyle = '#04090d'; ctx.globalAlpha = 1; ctx.fill(); tint(.12); ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = .6; ctx.lineWidth = 2; ctx.stroke();
        [[-30,-30,-52,-96,-12,-34],[0,-40,10,-120,26,-38],[30,-30,66,-86,50,-28]].forEach((c, i) => { ctx.beginPath(); ctx.moveTo(c[0], c[1]); ctx.lineTo(c[2], c[3]); ctx.lineTo(c[4], c[5]); ctx.closePath(); ctx.fillStyle = '#04090d'; ctx.globalAlpha = 1; ctx.fill(); tint(.5*flick + (mining ? .2 : .1*Math.sin(t*2 + i))); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .75; ctx.lineWidth = 1.8; ctx.shadowColor = col; ctx.shadowBlur = mining ? 24 : 14; ctx.stroke(); ctx.shadowBlur = 0; });
        ctx.restore(); }
      // éclats d'extraction qui s'envolent
      S.chunks = S.chunks.filter(c => { c.age += dt; c.vy += 520*dt; c.x += c.vx*dt; c.y += c.vy*dt; c.rot += c.vr*dt; if(c.age > 2.2 || c.y > 1100) return false; const a = Math.min(1, (2.2 - c.age)*1.5); ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.rot); ctx.beginPath(); ctx.moveTo(0, -c.r*1.3); ctx.lineTo(c.r, 0); ctx.lineTo(0, c.r*1.1); ctx.lineTo(-c.r, 0); ctx.closePath(); ctx.fillStyle = '#04090d'; ctx.globalAlpha = a; ctx.fill(); tint(.55*a); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .8*a; ctx.lineWidth = 1.5; ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0; ctx.restore(); return true; });
      // ----- mineur en armure (repris de la capture : sac rond, casque, bras tendu, pistolet) -----
      const br = Math.sin(t*1.4)*2, rec = mining ? Math.sin(t*38)*1.1 : 0;
      { ctx.save(); ctx.translate(0, br);
        const P = (pts, a, sa, f) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.closePath(); ctx.globalAlpha = 1; ctx.fillStyle = '#03070b'; ctx.fill(); ctx.globalAlpha = a; ctx.fillStyle = f || col; ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = sa; ctx.lineWidth = 2; ctx.shadowColor = col; ctx.shadowBlur = 7; ctx.stroke(); ctx.shadowBlur = 0; };
        const L = (pts, al, w, c) => { ctx.beginPath(); pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.strokeStyle = c || '#fff'; ctx.globalAlpha = al; ctx.lineWidth = w || 1.6; ctx.stroke(); };
        P([[455,800],[560,790],[600,830],[610,900],[620,950],[605,1000],[560,1040],[500,1090],[380,1090],[385,1000],[430,960],[420,880]], .1, .6);
        P([[528,915],[610,905],[625,945],[540,965]], .2, .7); P([[380,985],[440,975],[470,1030],[440,1090],[380,1090]], .16, .6); P([[455,830],[520,825],[545,890],[495,880],[460,860]], .14, .55);
        L([[610,900],[620,950],[605,1000]], .35, 1.8);
        P([[430,640],[500,610],[560,620],[600,650],[585,720],[560,760],[545,800],[470,815],[420,790],[400,720]], .12, .65); L([[600,650],[585,720],[560,760],[545,800]], .4, 1.8);
        P([[332,625],[355,565],[410,525],[470,511],[500,522],[530,545],[540,575],[515,645],[470,690],[405,715],[345,715]], .13, .75); L([[365,575],[410,540],[470,520],[530,560]], .5, 2.2, col); L([[345,690],[405,700],[470,672]], .3, 1.6);
        P([[537,530],[560,520],[600,527],[630,545],[647,575],[640,610],[625,635],[605,642],[585,625],[575,595],[560,575],[540,555]], .2, .9);
        P([[567,575],[600,577],[627,592],[625,630],[605,640],[585,622],[575,597]], .5, 1); L([[580,584],[610,584],[622,596]], .7, 2); L([[630,545],[647,575],[640,610]], .55, 2);
        P([[505,620],[560,612],[600,645],[605,680],[560,715],[515,690]], .16, .75); L([[560,612],[600,645],[605,680]], .45, 2);
        ctx.save(); ctx.translate(0, rec*.6);
        P([[575,690],[640,662],[690,642],[715,640],[722,665],[705,700],[665,727],[620,732],[580,730]], .14, .75); L([[640,662],[690,642],[715,640]], .5, 2);
        P([[697,622 + rec],[720,614 + rec],[780,621 + rec],[800,645 + rec],[795,665 + rec],[770,675 + rec],[730,690 + rec],[700,670 + rec],[695,640 + rec]], .3, .95); L([[720,614 + rec],[780,621 + rec],[800,645 + rec]], .7, 2);
        ctx.restore();
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .6 + .4*Math.max(0, Math.sin(t*2.2)); ctx.shadowColor = '#fff'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(628, 566, 4.5, 0, 6.283); ctx.fill();
        ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.globalAlpha = .65 + .35*Math.sin(t*2.6); ctx.fillRect(528, 777, 14, 32); ctx.shadowBlur = 0;
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .55; [[472,910],[495,955],[520,990],[432,935],[560,1000],[610,925]].forEach(q => { ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 6.283); ctx.fill(); });
        ctx.restore(); }
      // ----- rayon laser : du pistolet au filon, avec étincelles à l'impact -----
      if(mining){ const MX = 800, MY = 650 + br + rec*1.7, k = Math.min(1, (ph - .8)/.35), tx = MX + (NX - MX)*k, ty = MY + (NY - 50 - MY)*k, wob = Math.sin(t*50)*1.2;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
        ctx.strokeStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.globalAlpha = .45; ctx.lineWidth = 12 + wob*2; ctx.beginPath(); ctx.moveTo(MX, MY); ctx.lineTo(tx, ty); ctx.stroke();
        ctx.strokeStyle = '#fff'; ctx.shadowBlur = 8; ctx.globalAlpha = .95; ctx.lineWidth = 3.2 + wob*.4; ctx.stroke();
        ctx.setLineDash([26, 60]); ctx.lineDashOffset = -t*700; ctx.globalAlpha = .9; ctx.lineWidth = 6; ctx.stroke(); ctx.setLineDash([]); ctx.shadowBlur = 0;
        const fg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 70); fg.addColorStop(0, '#fff'); fg.addColorStop(.3, col); fg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = fg; ctx.globalAlpha = .55 + .3*Math.sin(t*45); ctx.beginPath(); ctx.arc(tx, ty, 70, 0, 6.283); ctx.fill();
        const mg = ctx.createRadialGradient(MX, MY, 0, MX, MY, 30); mg.addColorStop(0, '#fff'); mg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = mg; ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(MX, MY, 30, 0, 6.283); ctx.fill();
        ctx.restore();
        if(k >= 1) for(let i=0;i<2;i++){ const a = rnd(-3.0, -.15), v = rnd(60, 280); S.sparks.push({ x:tx, y:ty, vx:Math.cos(a)*v, vy:Math.sin(a)*v, age:0, life:rnd(.3, .8) }); } }
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; S.sparks = S.sparks.filter(p => { p.age += dt; if(p.age > p.life) return false; p.vy += 600*dt; p.x += p.vx*dt; p.y += p.vy*dt; const a = 1 - p.age/p.life; ctx.fillStyle = (p.age*10 | 0) % 2 ? '#fff' : col; ctx.globalAlpha = a; ctx.fillRect(p.x, p.y, 3, 3); return true; }); ctx.restore();
      setS(); ctx.globalAlpha = 1; ctx.fillStyle = col; ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.lineJoin = 'miter'; ctx.lineCap = 'butt';
    } else if(kind === 'stanton'){
      const S = inst.S; S.t += dt; ctx.shadowBlur = 0;
      S.layers.forEach((L, li) => {
        L.items.forEach(b => b.x += L.v*dt); L.left += L.v*dt;
        while(L.left > -6){ const b = S.build(L, 0); b.x = L.left - rnd(L.gap[0], L.gap[1]) - b.w; L.items.push(b); L.left = b.x; }
        L.items = L.items.filter(b => b.x < W + 60);
        L.items.forEach(b => drawBld(b, L, li, S.t));
      });
      // vaisseaux qui passent de temps en temps
      if((S.shipT -= dt) <= 0){ S.shipT = rnd(2.5, 6); const big = Math.random() < .25, dir = Math.random() < .5 ? 1 : -1; S.ships.push({ dir, x: dir > 0 ? -40 : W + 40, y: rnd(.1, big ? .35 : .55)*H, v:(big ? rnd(35,60) : rnd(90,170))*Math.max(.7, W/420), s:(big ? rnd(14,20) : rnd(4,8))*S.sc, big, tr:[] }); }
      S.ships = S.ships.filter(sh => { sh.x += sh.dir*sh.v*dt; sh.tr.push([sh.x, sh.y]); if(sh.tr.length > 14) sh.tr.shift(); return sh.dir > 0 ? sh.x < W + 50 : sh.x > -50; });
      S.ships.forEach(sh => {
        ctx.shadowColor = inst.color; ctx.shadowBlur = 8;
        sh.tr.forEach((q, k) => { ctx.globalAlpha = (k/sh.tr.length)*.35; ctx.fillRect(Math.round(q[0] - sh.dir*sh.s*.9), Math.round(q[1] - 1), Math.max(2, sh.s*.5), 2); });
        ctx.save(); ctx.translate(sh.x, sh.y); ctx.scale(sh.dir, 1); ctx.globalAlpha = sh.big ? .6 : .9; const s2 = sh.s;
        ctx.beginPath(); ctx.moveTo(s2, 0); ctx.lineTo(-s2*.2, -s2*.32); ctx.lineTo(-s2*.9, -s2*.18); ctx.lineTo(-s2*.9, s2*.18); ctx.lineTo(-s2*.2, s2*.32); ctx.closePath(); ctx.fill();
        if(sh.big){ ctx.globalAlpha = .35; ctx.fillRect(-s2*.5, -s2*.5, s2*.5, s2*.14); ctx.fillRect(-s2*.5, s2*.36, s2*.5, s2*.14); }
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .85; ctx.fillRect(-s2*.95, -1, Math.max(2, s2*.18), 2); ctx.fillStyle = inst.color;
        ctx.restore(); ctx.shadowBlur = 0;
      });
      ctx.globalAlpha = 1;
    } else if(kind === 'nyx'){
      const S = inst.S; S.t += dt; const sx = S.sx, sy = S.sy, fl = S.flat, st = S.star, col = inst.color, cam = S.cam;
      const lw = v => v/Math.max(1, Math.sqrt(cam.z));
      const orb = (r, ph, sp) => { const a = ph + S.t*sp; return [sx + Math.cos(a)*r, sy + Math.sin(a)*r*fl, Math.sin(a) >= 0]; };
      const PL = S.planets.map(pl => { const o = orb(pl.r, pl.ph, pl.sp*.6); return { pl, x:o[0], y:o[1], f:o[2], r:Math.max(4, st*.5*pl.sz*2.1) }; });
      const GW = orb(S.R*.78, S.gwPh, .05), DL = orb(S.R*.5, S.dlPh, .45), gr = Math.max(5, st*.5);
      const ICE = S.ice.map(ic => { const o = orb(ic.r, ic.ph, .1); return { ic, x:o[0], y:o[1], f:o[2] }; });
      // ---- caméra : zoome / dézoome au hasard sur les points d'intérêt (aucun texte) ----
      const POI = [{ x:sx, y:sy, z:2.5 }, { x:PL[0].x, y:PL[0].y, z:3.4 }, { x:PL[1].x, y:PL[1].y, z:3.0 }, { x:PL[2].x, y:PL[2].y, z:2.9 }, { x:DL[0], y:DL[1], z:4.4 }, { x:ICE[0].x, y:ICE[0].y, z:2.6 }, { x:GW[0] + gr*1.6, y:GW[1] - gr*.3, z:3.2 }];
      if((S.timer -= dt) <= 0){ if(S.ph === 'focus' && Math.random() < .4){ S.ph = 'wide'; S.timer = rnd(.9, 1.5); } else { S.ph = 'focus'; let n; do { n = Math.floor(Math.random()*POI.length); } while(n === S.cur); S.cur = n; S.timer = rnd(2.8, 4.2); } }
      const gl = S.ph === 'wide' ? { x:W/2, y:H/2, z:1 } : POI[S.cur], kf = 1 - Math.exp(-1.5*dt), kz = 1 - Math.exp(-1.1*dt);
      cam.x += (gl.x - cam.x)*kf; cam.y += (gl.y - cam.y)*kf; cam.z += (gl.z - cam.z)*kz;
      camApply(cam.x, cam.y, cam.z, 0, 0);
      const glow = (x, y, r, a) => { const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.globalAlpha = a; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.fillStyle = col; };
      ctx.shadowBlur = 0; ctx.lineWidth = lw(1);
      glow(W*.35, H*.3, W*.5, .05); glow(W*.9, H*.85, W*.4, .05); glow(sx, sy, W*.6, .06);
      S.stars.forEach(q => { ctx.globalAlpha = q.a*(.6 + .4*Math.sin(S.t*1.6 + q.ph)); ctx.fillRect(q.x, q.y, q.s, q.s); });
      ctx.setLineDash([2, 5]); S.planets.forEach(pl => { ctx.globalAlpha = .26; ctx.beginPath(); ctx.ellipse(sx, sy, pl.r, pl.r*fl, 0, 0, 6.283); ctx.stroke(); }); ctx.setLineDash([]);
      const poly = (pts, x, y, r, rot) => { ctx.beginPath(); pts.forEach((v, i) => { const px = x + Math.cos(v[0] + rot)*v[1]*r, py = y + Math.sin(v[0] + rot)*v[1]*r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
      const rockAt = (a, front) => { const ang = a.ph + S.t*.45*a.sp*(S.R*.5/a.r), sn = Math.sin(ang); if((sn >= 0) !== front) return; a.rot += a.rs*.016; poly(a.shape, sx + Math.cos(ang)*a.r, sy + sn*a.r*fl, a.sz*Math.max(.8, p*.55), a.rot); ctx.globalAlpha = .45; ctx.fill(); ctx.globalAlpha = .75; ctx.lineWidth = lw(1); ctx.stroke(); };
      const iceAt = (o, front) => { if(o.f !== front) return; o.ic.rot += o.ic.rs*.01; const r = o.ic.sz; ctx.beginPath(); ctx.moveTo(o.x, o.y - r*1.4); ctx.lineTo(o.x + r*.8, o.y); ctx.lineTo(o.x, o.y + r*1.4); ctx.lineTo(o.x - r*.8, o.y); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.globalAlpha = .3 + .25*Math.sin(S.t*2 + o.ic.rot*5); ctx.fill(); ctx.fillStyle = col; ctx.globalAlpha = .7; ctx.lineWidth = lw(1); ctx.stroke(); };
      const planetAt = (o, front) => { if(o.f !== front) return; const pl = o.pl, x = o.x, y = o.y, r = o.r;
        if(pl.ring){ ctx.save(); ctx.translate(x, y); ctx.rotate(-.35); ctx.lineWidth = lw(1.2); [[1.7,.5,.3],[2.0,.58,.22],[2.3,.66,.14]].forEach(rg => { ctx.globalAlpha = rg[2]*1.8; ctx.beginPath(); ctx.ellipse(0, 0, r*rg[0], r*rg[1], 0, Math.PI, 6.283); ctx.stroke(); }); ctx.restore(); }
        ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.globalAlpha = .95; ctx.lineWidth = lw(1.5); ctx.stroke();
        ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.clip(); ctx.lineWidth = lw(1); ctx.globalAlpha = .28;
        if(pl.kind === 'gas'){ for(let k=-3;k<=3;k++){ ctx.beginPath(); ctx.ellipse(x, y + k*r*.27, r*1.1, r*.06, -.1, 0, 6.283); ctx.stroke(); } }
        if(pl.kind === 'rock'){ S.craters.forEach(c => { ctx.beginPath(); ctx.arc(x + c[0]*r, y + c[1]*r, c[2]*r, 0, 6.283); ctx.stroke(); }); }
        if(pl.kind === 'ice'){ ctx.beginPath(); ctx.ellipse(x, y - r*.85, r*.55, r*.22, 0, 0, 6.283); ctx.stroke(); ctx.beginPath(); ctx.ellipse(x, y + r*.4, r*.9, r*.2, .2, 0, 6.283); ctx.stroke(); }
        ctx.restore();
        if(pl.ring){ ctx.save(); ctx.translate(x, y); ctx.rotate(-.35); ctx.lineWidth = lw(1.2); [[1.7,.5,.3],[2.0,.58,.22],[2.3,.66,.14]].forEach(rg => { ctx.globalAlpha = rg[2]*2.4; ctx.beginPath(); ctx.ellipse(0, 0, r*rg[0], r*rg[1], 0, 0, Math.PI); ctx.stroke(); }); ctx.restore(); }
        if(pl.moon){ const ma = S.t*1.6, mx = x + Math.cos(ma)*r*2.1, my = y + Math.sin(ma)*r*.9, mr = Math.max(1.8, r*.3); ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(mx, my, mr, 0, 6.283); ctx.fill(); ctx.globalAlpha = .9; ctx.lineWidth = lw(1); ctx.stroke(); } };
      // astéroïde Delamar (petit rocher habité : lumières de ville)
      const delamar = front => { if(DL[2] !== front) return; const x = DL[0], y = DL[1], r = Math.max(5, st*.42); S.dlShape = S.dlShape || Array.from({length:9}, (_, i) => [i/9*6.283, .75 + ((i*7)%5)/10]); S.dlRot = (S.dlRot || 0) + .004;
        poly(S.dlShape, x, y, r, S.dlRot); ctx.globalAlpha = .55; ctx.fill(); ctx.globalAlpha = .95; ctx.lineWidth = lw(1.4); ctx.stroke(); ctx.fillStyle = '#fff'; for(let k=0;k<6;k++){ ctx.globalAlpha = .5 + .4*Math.sin(S.t*3 + k*2); ctx.fillRect(x + Math.cos(k*1.7 + S.dlRot)*r*.4, y + Math.sin(k*2.3 + S.dlRot)*r*.4, Math.max(1, r*.1), Math.max(1, r*.1)); } ctx.fillStyle = col; };
      // station Stanton Gateway + point de saut (portail)
      const gateway = front => { if(GW[2] !== front) return; const x = GW[0], y = GW[1], a = S.t*.4;
        ctx.lineWidth = lw(1.5); ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(x, y, gr, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .5; ctx.beginPath(); ctx.arc(x, y, gr*.35, 0, 6.283); ctx.fill();
        ctx.lineWidth = lw(1); ctx.globalAlpha = .6; ctx.beginPath(); for(let k=0;k<4;k++){ ctx.moveTo(x + Math.cos(a + k*1.571)*gr*.35, y + Math.sin(a + k*1.571)*gr*.35); ctx.lineTo(x + Math.cos(a + k*1.571)*gr, y + Math.sin(a + k*1.571)*gr); } ctx.stroke();
        ctx.globalAlpha = .45; ctx.fillRect(x - gr*1.7, y - gr*.12, gr*.6, gr*.24); ctx.fillRect(x + gr*1.1, y - gr*.12, gr*.6, gr*.24); ctx.fillRect(x - gr*1.1, y - gr*.04, gr*.1, gr*.08);
        if(Math.sin(S.t*4) > .3){ ctx.fillStyle = '#fff'; ctx.globalAlpha = .9; ctx.fillRect(x - gr*1.7, y - gr*.2, 2, 2); ctx.fillStyle = col; }
        const jx = x + gr*3.4, jy = y - gr*.7; for(let k=0;k<3;k++){ ctx.setLineDash([gr*.3, gr*.25]); ctx.lineDashOffset = -S.t*gr*(k % 2 ? -1 : 1)*(.8 + k*.3); ctx.globalAlpha = .75 - k*.15; ctx.lineWidth = lw(1.3); ctx.beginPath(); ctx.ellipse(jx, jy, gr*(1.15 - k*.3), gr*(1.15 - k*.3)*.45, .4, 0, 6.283); ctx.stroke(); } ctx.setLineDash([]);
        glow(jx, jy, gr*1.6, .3 + .1*Math.sin(S.t*3)); };
      S.rocks.forEach(a => rockAt(a, false)); PL.forEach(o => planetAt(o, false)); ICE.forEach(o => iceAt(o, false)); delamar(false); gateway(false);
      glow(sx, sy, st*5, .3); glow(sx, sy, st*2.4, .5);
      ctx.shadowColor = col; ctx.shadowBlur = 22; ctx.globalAlpha = .95; ctx.beginPath(); ctx.arc(sx, sy, st, 0, 6.283); ctx.fill(); ctx.shadowBlur = 0;
      ctx.fillStyle = '#fff'; ctx.globalAlpha = .55; ctx.beginPath(); ctx.arc(sx, sy, st*.72, 0, 6.283); ctx.fill(); ctx.fillStyle = col;
      ctx.lineWidth = lw(1.5); for(let k=0;k<3;k++){ const a = S.t*.18 + k*2.1, e = .5 + .5*Math.sin(S.t*.8 + k*2); ctx.globalAlpha = .35*e; ctx.beginPath(); ctx.arc(sx + Math.cos(a)*st*.95, sy + Math.sin(a)*st*.95, st*(.5 + .3*e), a - 1.6, a + 1.6); ctx.stroke(); }
      ctx.globalAlpha = .12; ctx.lineWidth = lw(1); ctx.beginPath(); for(let k=0;k<14;k++){ const a = k*.449 + S.t*.05; ctx.moveTo(sx + Math.cos(a)*st*1.3, sy + Math.sin(a)*st*1.3); ctx.lineTo(sx + Math.cos(a)*st*(2.2 + (k%3)*.6), sy + Math.sin(a)*st*(2.2 + (k%3)*.6)); } ctx.stroke();
      S.rocks.forEach(a => rockAt(a, true)); PL.forEach(o => planetAt(o, true)); ICE.forEach(o => iceAt(o, true)); delamar(true); gateway(true);
      ctx.globalAlpha = 1;
    } else if(kind === 'pyro'){
      const S = inst.S, R = S.R, sx = S.sx, sy = S.sy, c = Math.max(3, p + 1); S.t += dt;
      { // caméra : zoom lent vers l'étoile, coup de zoom + secousses à chaque éruption, léger roulis, rocs qui passent au premier plan
        const f = .5 + .5*Math.sin(S.t*.33 - 1), pre0 = Math.max(0, 1 - (S.next - S.t)/1.6), z = 1 + .5*f*f + .32*S.boost + .04*Math.sin(S.t*1.3), k = Math.min(1, (z - 1)/.7);
        camApply(W/2 + (sx - W/2)*k + Math.sin(S.t*.4)*W*.02, H/2 + (sy - H/2)*k, z, .02*Math.sin(S.t*.5), S.boost*3.2 + pre0*1.4);
        S.fg = S.fg || []; S.fgT = (S.fgT === undefined ? 2.5 : S.fgT) - dt;
        if(S.fgT <= 0){ S.fgT = rnd(3, 5.5); S.fg.push({ x:W + 40, y:rnd(.1,.9)*H, v:-rnd(240,400)*Math.max(.8, W/420), r:rnd(5,12)*Math.max(.8, H/260), rot:rnd(0,6.283), vr:rnd(-3,3), seed:Math.floor(rnd(0,99)) }); }
      }
      if(S.t >= S.next){ S.next = S.t + rnd(5,6.5); S.wave = 0; S.boost = 1; burst(sx, sy, 18, 120, 1.1); for(let k=0;k<4;k++) S.arcs.push(null); }
      if(S.boost > 0) S.boost = Math.max(0, S.boost - dt*.7);
      const pre = Math.max(0, 1 - (S.next - S.t)/1.6);                     // instabilité avant l'éruption
      const pulse = 1 + .08*Math.sin(S.t*5) + .05*Math.sin(S.t*13) + S.boost*.45 + pre*.1*Math.sin(S.t*31);
      ctx.shadowBlur = 0;
      // croissant de planète derrière l'étoile
      ctx.globalAlpha = .4; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(sx - R*2.4, sy - R*.9, R*1.4, 3.6, 5.3); ctx.stroke();
      // fumées : grands disques translucides
      ctx.fillStyle = inst.color; ctx.globalAlpha = .05 + S.boost*.04; ctx.beginPath(); ctx.arc(sx, sy, R*(3.6 + .25*Math.sin(S.t*1.3)), 0, 6.283); ctx.fill();
      ctx.globalAlpha = .06 + S.boost*.05; ctx.beginPath(); ctx.arc(sx - R*.6, sy + R*.3, R*2.4, 0, 6.283); ctx.fill();
      // cœur : disque pixélisé dégradé
      const rad = R*pulse*1.9, x0 = Math.round((sx - rad)/c)*c, y0 = Math.round((sy - rad)/c)*c;
      for(let y = y0; y < sy + rad; y += c) for(let x = x0; x < sx + rad; x += c){
        const d = Math.hypot(x + c/2 - sx, y + c/2 - sy)/rad; if(d >= 1) continue;
        const flick = 1 - .25*Math.random()*(.3 + pre + S.boost);
        ctx.globalAlpha = Math.min(.95, Math.pow(1-d, 1.3)*1.05)*flick; ctx.fillRect(x, y, c, c);
      }
      // noyau clair
      ctx.fillStyle = '#fff'; ctx.globalAlpha = .45 + S.boost*.3; ctx.beginPath(); ctx.arc(sx, sy, R*.42*pulse, 0, 6.283); ctx.fill(); ctx.fillStyle = inst.color;
      // onde de choc en points
      if(S.wave >= 0){ S.wave += dt; const k = S.wave/1.5; if(k >= 1) S.wave = -1; else { const rr = R*(1.6 + k*4.6), n = Math.round(rr/c*2.2); ctx.globalAlpha = (1-k)*.8; for(let i=0;i<n;i++){ const a = i/n*6.283; ctx.fillRect(Math.round((sx + Math.cos(a)*rr)/c)*c, Math.round((sy + Math.sin(a)*rr)/c)*c, c, c); } } }
      // éclairs : arcs jaillissant du cœur
      S.arcT -= dt; const want = S.boost > 0 ? 5 : 3;
      if(S.arcT <= 0 && S.arcs.filter(Boolean).length < want){ S.arcT = rnd(.08,.25) / (1 + S.boost*2); const a = rnd(0, 6.283), len = R*rnd(2.4, 4.8), n = 6 + Math.floor(Math.random()*4), pts = [[sx + Math.cos(a)*R*.5, sy + Math.sin(a)*R*.5]];
        let ang = a; for(let i=1;i<=n;i++){ ang += rnd(-.6,.6); const q = pts[i-1], st = len/n; pts.push([q[0] + Math.cos(ang)*st, q[1] + Math.sin(ang)*st]); }
        S.arcs = S.arcs.filter(Boolean); S.arcs.push({ pts, age:0, life:rnd(.22,.4) }); }
      S.arcs = S.arcs.filter(Boolean).filter(ar => (ar.age += dt) < ar.life);
      ctx.lineJoin = 'round'; ctx.shadowBlur = 8;
      S.arcs.forEach(ar => { ctx.globalAlpha = (1 - ar.age/ar.life)*.9; ctx.lineWidth = Math.max(1, p*.5); ctx.beginPath(); ar.pts.forEach((q,i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); });
      ctx.shadowBlur = 0;
      // blocs de roche arrachés : sombres, liseré clair côté étoile
      S.rocks.forEach(rk => {
        rk.rot += rk.vr*dt; rk.r += R*rk.drift*dt*(1 + S.boost*3); if(rk.r > R*5.2) rk.r = R*1.5;
        const x = sx + Math.cos(rk.a + S.t*.05*(rk.seed%2 ? 1 : -1))*rk.r, y = sy + Math.sin(rk.a + S.t*.05*(rk.seed%2 ? 1 : -1))*rk.r*.8, n = 6;
        ctx.save(); ctx.translate(x, y); ctx.rotate(rk.rot); ctx.beginPath();
        for(let i=0;i<n;i++){ const a = i/n*6.283, rr = rk.sz*(.7 + ((rk.seed*7 + i*13) % 10)/16); i ? ctx.lineTo(Math.cos(a)*rr, Math.sin(a)*rr) : ctx.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); }
        ctx.closePath(); ctx.globalAlpha = .55; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .5; ctx.fill(); ctx.fillStyle = inst.color; ctx.globalAlpha = .75; ctx.lineWidth = 1; ctx.stroke(); ctx.restore();
      });
      S.fg = S.fg.filter(g => g.x > -60);
      S.fg.forEach(g => { g.x += g.v*dt; g.rot += g.vr*dt; ctx.globalAlpha = .18; ctx.fillRect(g.x, g.y - 1, -g.v*.09, 2);
        ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.rot); ctx.beginPath(); for(let i=0;i<7;i++){ const a = i/7*6.283, rr = g.r*(.7 + ((g.seed*7 + i*13) % 10)/16); i ? ctx.lineTo(Math.cos(a)*rr, Math.sin(a)*rr) : ctx.moveTo(Math.cos(a)*rr, Math.sin(a)*rr); } ctx.closePath();
        ctx.globalAlpha = .5; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .45; ctx.fill(); ctx.fillStyle = inst.color; ctx.globalAlpha = .8; ctx.lineWidth = 1.3; ctx.stroke(); ctx.restore(); });
      ctx.globalAlpha = 1;
    } else if(kind === 'fly'){
      const S = inst.S, T = 11.2; S.t = (S.t + dt) % T; const t = S.t, K = S.K, far = (W*1.2 + 250)/K + 14; if(!S.msl){ S.msl = []; S.fired = [0,0]; S.lt = 0; } if(t < S.lt){ S.fired = [0,0]; } S.lt = t;
      const K1 = { x:[[0,-far],[1.5,-3],[3.0,-.5],[3.8,.2],[4.5,4.8],[5.3,far]], y:[[0,-.6],[1.5,-.1],[3.0,.12],[3.8,0],[4.5,.9],[5.3,4.2]], z:[[0,2],[1.5,.4],[3.0,0],[5.3,0]], pitch:[[0,.1],[1.5,.03],[3.0,.02],[3.7,-.02],[4.3,.34],[5.3,.46]], roll:[[0,0],[3.4,.0],[4.2,-.35],[5.3,-.1]], yaw:[[0,0],[5.3,0]], fl:[[0,2.0],[1.2,1.6],[2.2,.4],[3.5,.35],[3.9,2.2],[5.3,2.5]] };
      const PI = Math.PI, K2 = { x:[[6.0,-far],[7.0,-5],[7.8,-1.9],[9.6,.4],[10.2,1.2],[10.8,6],[11.2,far]], y:[[6.0,-1.2],[7.0,-.3],[8.0,.3],[9.5,.2],[10.8,.8],[11.2,2]], z:[[6.0,3],[7.5,1.2],[9.0,0],[11.2,0]],
        pitch:[[6.0,.25],[7.4,.05],[10.0,0],[10.8,.3],[11.2,.4]], roll:[[6.0,0],[7.4,0],[8.5,-2*PI],[8.9,-2*PI],[10.0,0],[11.2,0]], yaw:[[6.0,.25],[7.4,.1],[11.2,0]], fl:[[6.0,2.2],[7.4,1.4],[8.0,.8],[9.0,.8],[9.9,1.0],[10.4,1.8],[11.2,2.4]] };
      const seg = t < 5.4 ? K1 : t >= 6.0 ? K2 : null, vis = !!seg;
      let pos = [0,0,0], pose = null;
      if(seg){ pos = [hm(seg.x, t), hm(seg.y, t), hm(seg.z, t)]; pose = { pos, roll:hm(seg.roll, t), pitch:hm(seg.pitch, t), yaw:hm(seg.yaw, t) }; }
      const fl = seg ? hm(seg.fl, t) : 0;
      // vitesse (pour le « punch » de caméra) et suivi caméra avec inertie
      if(vis && S.last && S.vis){ const sp = Math.hypot(pos[0] - S.last[0], pos[1] - S.last[1])/Math.max(dt, .001); S.spd += (sp - S.spd)*Math.min(1, dt*6); } else S.spd += (0 - S.spd)*Math.min(1, dt*3);
      S.last = vis ? pos.slice() : null; S.vis = vis;
      const goalX = vis ? Math.max(-4, Math.min(6, pos[0]*.55)) : -.5, goalY = vis ? Math.max(-2, Math.min(2.5, pos[1]*.45)) : 0, c = S.cam, ks = vis ? 2.4 : 1.5, kf = 1 - Math.exp(-ks*dt);
      const ox = c.tx; c.tx += (goalX - c.tx)*kf; c.ty += (goalY - c.ty)*kf; const camV = (c.tx - ox)/Math.max(dt, .001);
      const punch = Math.min(1, S.spd/22); c.d += ((10 - 3.4*punch) - c.d)*(1 - Math.exp(-3*dt)); c.yaw = .38 + .08*Math.sin(t*.45) - .004*camV; c.pitch = .3 + .03*Math.sin(t*.6);
      const shk = Math.max(0, fl - 1.1)*.9, jx = shk ? rnd(-shk, shk) : 0, jy = shk ? rnd(-shk, shk) : 0;
      const cm = mkCam(c, S.cx + jx, S.cy + jy, K), list = [];
      ctx.shadowBlur = 0;
      // étoiles lointaines et poussières proches : parallaxe réelle + traînées de mouvement
      S.stars.forEach(st => { const q = cm.proj(st.p); if(!q){ st.q = null; return; } ctx.globalAlpha = st.a; if(st.q && Math.abs(st.q[0] - q[0]) < 160) { ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(st.q[0], st.q[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } else ctx.fillRect(q[0], q[1], 1.2, 1.2); st.q = q; });
      S.dust.forEach(d => { const q = cm.proj(d.p); if(!q){ d.q = null; return; } ctx.globalAlpha = .16; if(d.q && Math.abs(d.q[0] - q[0]) < 220){ ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(d.q[0], d.q[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } d.q = q; });
      const lim = z => ((W*1.3 + 300)/K)*(10 - z)/10 + 6; if(!S.ast){ S.ast = Array.from({length:9}, () => { const z = rnd(-28,-6), L = lim(z); return ({ p:[rnd(-L, L), rnd(-10,10), z], r:rnd(.7,2.4), rot:rnd(0,6.28), rs:rnd(-.6,.6), shape:Array.from({length:7}, (_, i) => [i/7*6.283 + rnd(-.3,.3), rnd(.65,1.1)]) }); }); S.bgs = [{ x:-lim(-16), y:3.5, z:-16, v:5 }, { x:lim(-22)*.2, y:-3.2, z:-22, v:3.5 }]; S.exh = []; S.lines = []; }
      { const q = cm.proj([17, 5.5, -75]); if(q){ const r = 15*q[3]; ctx.globalAlpha = .1; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.283); ctx.fill(); ctx.globalAlpha = .4; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = .3; ctx.beginPath(); ctx.ellipse(q[0], q[1], r*1.7, r*.42, -.3, 0, 6.283); ctx.stroke(); const m = cm.proj([5, 8, -60]); if(m){ ctx.globalAlpha = .3; ctx.beginPath(); ctx.arc(m[0], m[1], 3*m[3], 0, 6.283); ctx.fill(); } } }
      { const q = cm.proj([-13, 6.5, -50]); if(q){ const r = 9*q[3]; ctx.globalAlpha = .28; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.ellipse(q[0], q[1], r, r*.3, .15, 0, 6.283); ctx.stroke(); ctx.globalAlpha = .35; ctx.fillRect(q[0] - r*.12, q[1] - r*.5, r*.24, r); ctx.fillRect(q[0] - r*.25, q[1] - r*.08, r*.5, r*.16); if(Math.sin(t*3) > .4){ ctx.fillStyle = '#fff'; ctx.globalAlpha = .8; ctx.fillRect(q[0] - 1, q[1] - r*.5 - 3, 2, 2); ctx.fillStyle = inst.color; } } }
      S.ast.forEach(a => { a.p[0] -= .35*dt; const L = lim(a.p[2]); if(a.p[0] < -L) a.p[0] = L; a.rot += a.rs*dt; const q = cm.proj(a.p); if(!q) return; const r = a.r*q[3]; ctx.beginPath(); a.shape.forEach((v, i) => { const x = q[0] + Math.cos(v[0] + a.rot)*v[1]*r, y = q[1] + Math.sin(v[0] + a.rot)*v[1]*r; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }); ctx.closePath(); ctx.globalAlpha = .28; ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .3; ctx.fill(); ctx.fillStyle = inst.color; ctx.globalAlpha = .6; ctx.lineWidth = 1; ctx.stroke(); });
      { const sp = Math.min(1, S.spd/14); if(sp > .12 && S.lines){ for(let i=0, n=Math.ceil(sp*5); i<n; i++) S.lines.push({ x:W + 20 + rnd(0, 80), y:rnd(0, H), l:rnd(40, 160)*(.5 + sp), v:rnd(1400, 2600)*(.5 + sp), a:rnd(.15, .45) }); }
        if(S.lines){ ctx.lineWidth = 1; for(let i=S.lines.length-1;i>=0;i--){ const ln = S.lines[i]; ln.x -= ln.v*dt; if(ln.x + ln.l < -10){ S.lines.splice(i,1); continue; } ctx.globalAlpha = ln.a; ctx.beginPath(); ctx.moveTo(ln.x, ln.y); ctx.lineTo(ln.x + ln.l, ln.y); ctx.stroke(); } } }
      if(vis){
        // traînées de bouts d'aile (le sillage souligne les trajectoires)
        const tipL = v3.add(rotShip([-2.2,.1,-2.3], pose.roll, pose.pitch, pose.yaw), pos), tipR = v3.add(rotShip([-2.2,.1,2.3], pose.roll, pose.pitch, pose.yaw), pos);
        S.trL.push(tipL); S.trR.push(tipR); if(S.trL.length > 30){ S.trL.shift(); S.trR.shift(); }
      } else { S.trL.length = 0; S.trR.length = 0; }
      [S.trL, S.trR].forEach(tr => { for(let i=1;i<tr.length;i++){ const a = cm.proj(tr[i-1]), b = cm.proj(tr[i]); if(!a || !b) continue; ctx.globalAlpha = (i/tr.length)*.38; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } });
      if(vis && t > 6){ [[7.55,-1],[9.1,1]].forEach((m, i) => { if(t >= m[0] && !S.fired[i]){ S.fired[i] = 1; const o = v3.add(rotShip([-.2, -.12, m[1]*2.0], pose.roll, pose.pitch, pose.yaw), pos), dir = rotShip([1,0,0], pose.roll, pose.pitch, pose.yaw); S.msl.push({ p:o, v:[dir[0]*10 + 3, dir[1]*10, dir[2]*10 - m[1]*1.5], a:0, tr:[], fl:1 }); } }); }
      if(vis) ship3(list, cm, pose, { fl, door:0, gear:0, A:.95 });
      S.bgs.forEach(b => { b.x += b.v*dt; const L = lim(b.z); if(b.x > L) b.x = -L; ship3(list, cm, { pos:[b.x, b.y, b.z], roll:0, pitch:.02, yaw:0 }, { fl:1.1, scale:.3, A:.6 }); });
      if(vis && fl > .3){ const back = rotShip([-1, 0, 0], pose.roll, pose.pitch, pose.yaw); [-1,1].forEach(sd => { const nz = v3.add(rotShip([-2.5, .05, sd*1.225], pose.roll, pose.pitch, pose.yaw), pos); for(let k=0;k<2;k++) S.exh.push({ p:nz.slice(), v:[back[0]*rnd(2,6)*(1 + S.spd/6) + rnd(-.3,.3), back[1]*rnd(2,6)*(1 + S.spd/6) + rnd(-.3,.3), back[2]*rnd(2,6)*(1 + S.spd/6) + rnd(-.3,.3)], a:0, life:rnd(.5,.9) }); }); }
      for(let i=S.exh.length-1;i>=0;i--){ const e = S.exh[i]; e.a += dt; if(e.a > e.life){ S.exh.splice(i,1); continue; } e.p = v3.add(e.p, [e.v[0]*dt, e.v[1]*dt, e.v[2]*dt]); const q = cm.proj(e.p); if(q){ const k = e.a/e.life, sz = Math.max(1.2, q[3]*.14*(1 - k)); list.push({ d:q[2], f:() => { ctx.globalAlpha = (1 - k)*.7; ctx.fillRect(q[0] - sz/2, q[1] - sz/2, sz, sz); } }); } }
      flush(list);
      for(let i=S.msl.length-1;i>=0;i--){ const m = S.msl[i]; m.a += dt; m.fl = Math.max(0, m.fl - dt*3); if(m.a > 3){ S.msl.splice(i,1); continue; } m.v[0] += 16*dt*Math.min(1, m.a); m.p = v3.add(m.p, [m.v[0]*dt, m.v[1]*dt, m.v[2]*dt]); m.tr.push(m.p.slice()); if(m.tr.length > 18) m.tr.shift();
        for(let k=1;k<m.tr.length;k++){ const a1 = cm.proj(m.tr[k-1]), b1 = cm.proj(m.tr[k]); if(!a1 || !b1) continue; ctx.globalAlpha = (k/m.tr.length)*.55; ctx.lineWidth = 1 + 2.2*(k/m.tr.length); ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke(); }
        const h = cm.proj(m.p), tl = cm.proj(m.tr[Math.max(0, m.tr.length - 3)]), o0 = cm.proj(m.tr[0]); if(h && tl){ ctx.globalAlpha = .95; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(tl[0], tl[1]); ctx.lineTo(h[0], h[1]); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(h[0], h[1], 1.7, 0, 6.283); ctx.fill(); ctx.fillStyle = inst.color; if(m.fl > 0 && o0){ ctx.globalAlpha = m.fl*.7; ctx.beginPath(); ctx.arc(o0[0], o0[1], 7*m.fl + 2, 0, 6.283); ctx.fill(); } } }
      ctx.globalAlpha = 1;
    } else if(kind === 'alien'){
      const S = inst.S; S.t += dt; S.shake = Math.max(0, S.shake - dt); S.hit = Math.max(0, S.hit - dt*2.2);
      const Z = S.size, ox = (S.shake > 0 ? rnd(-1,1)*S.shake*10 : 0), flick = S.shake > 0 ? .55 + .3*Math.random() : .88 + .06*Math.sin(S.t*9);
      const seg = [[.1,-.88,.3,-.62,.34,-.36],[.37,-.2,.27,-.08,.13,.02],[.12,.1,.12,.16,.13,.2],[.32,.24,.56,.3,.64,.46],[.67,.5,.68,.5,.68,.52]];
      const pts0 = [[0,-1]].concat(seg.map(q => [q[4], q[5]]));
      const outline = () => { ctx.beginPath(); ctx.moveTo(0, -Z); seg.forEach(q => ctx.bezierCurveTo(q[0]*Z, q[1]*Z, q[2]*Z, q[3]*Z, q[4]*Z, q[5]*Z)); ctx.lineTo(-.68*Z, .52*Z);
        for(let i=seg.length-1;i>=0;i--){ const q = seg[i], p0 = pts0[i]; ctx.bezierCurveTo(-q[2]*Z, q[3]*Z, -q[0]*Z, q[1]*Z, -p0[0]*Z, p0[1]*Z); } ctx.closePath(); };
      ctx.save(); ctx.translate(S.ax + ox, S.ay); ctx.lineJoin = 'round';
      // double anneau néon (le deuxième tourne en pointillés)
      ctx.shadowColor = inst.color; ctx.shadowBlur = 14; ctx.lineWidth = Math.max(2, Z*.035);
      ctx.globalAlpha = .45*flick; ctx.beginPath(); ctx.ellipse(0, -Z*.05, Z*.8, Z*.88, 0, 0, 6.283); ctx.stroke();
      ctx.globalAlpha = .34*flick; ctx.lineWidth = Math.max(1.5, Z*.022); ctx.setLineDash([Z*.05, Z*.06]); ctx.lineDashOffset = -S.t*Z*.25; ctx.beginPath(); ctx.ellipse(0, -Z*.05, Z*.62, Z*.7, 0, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
      ctx.shadowBlur = 8;
      // corps + volume
      outline(); ctx.globalAlpha = .26*flick; ctx.fill();
      ctx.save(); outline(); ctx.clip(); ctx.shadowBlur = 0;
      ctx.globalAlpha = .13*flick; ctx.fillRect(-Z, -Z, Z*2, Z*.7);                                                                       // dessus plus lumineux
      ctx.globalAlpha = .12*flick; for(let y = -Z; y < Z*.55; y += Z*.045) ctx.fillRect(-Z, y + ((S.t*Z*.05) % (Z*.045)), Z*2, 1);        // trames holographiques
      const by = ((S.t*.3) % 1.4 - .2)*Z*1.5 - Z; ctx.globalAlpha = .2*flick; ctx.fillRect(-Z, by, Z*2, Z*.07);                           // balayage
      ctx.globalAlpha = .38*flick; ctx.lineWidth = 1; ctx.beginPath();
      ctx.moveTo(0, -.97*Z); ctx.lineTo(0, -.6*Z);                                                                                         // arête du front
      [[-1,.5],[1,.5]].forEach(sd => { ctx.moveTo(sd[0]*.04*Z, -.9*Z); ctx.quadraticCurveTo(sd[0]*.2*Z, -.72*Z, sd[0]*.3*Z, -.44*Z); });  // plis du crâne
      [[-1],[1]].forEach(sd => { ctx.moveTo(sd[0]*.3*Z, -.3*Z); ctx.quadraticCurveTo(sd[0]*.22*Z, -.12*Z, sd[0]*.1*Z, -.02*Z); });         // pommettes
      ctx.moveTo(-.11*Z, .12*Z); ctx.lineTo(-.11*Z, .24*Z); ctx.moveTo(.11*Z, .12*Z); ctx.lineTo(.11*Z, .24*Z);                           // cou
      ctx.moveTo(-.46*Z, .34*Z); ctx.lineTo(-.1*Z, .26*Z); ctx.moveTo(.46*Z, .34*Z); ctx.lineTo(.1*Z, .26*Z); ctx.stroke();               // clavicules
      ctx.restore();
      ctx.shadowBlur = 10; outline(); ctx.globalAlpha = .88*flick; ctx.lineWidth = Math.max(1.3, Z*.014); ctx.stroke();                     // contour
      // grands yeux en amande (sans bouche)
      ctx.shadowBlur = 12; ctx.globalAlpha = .95*flick;
      [-1,1].forEach(sd => { ctx.beginPath(); ctx.moveTo(sd*.3*Z, -.54*Z); ctx.quadraticCurveTo(sd*.16*Z, -.47*Z, sd*.045*Z, -.31*Z); ctx.quadraticCurveTo(sd*.19*Z, -.33*Z, sd*.3*Z, -.54*Z); ctx.fill(); });
      ctx.fillStyle = '#fff'; ctx.globalAlpha = .9*flick; [-1,1].forEach(sd => { ctx.beginPath(); ctx.ellipse(sd*.15*Z, -.41*Z, Z*.03, Z*.012, sd*.5, 0, 6.283); ctx.fill(); }); ctx.fillStyle = inst.color;
      ctx.globalAlpha = .5*flick; ctx.shadowBlur = 0; ctx.fillRect(-.03*Z, -.17*Z, 2, 2); ctx.fillRect(.03*Z - 2, -.17*Z, 2, 2);                // narines
      if(S.hit > 0){ outline(); ctx.fillStyle = '#fff'; ctx.globalAlpha = S.hit*.45; ctx.fill(); ctx.fillStyle = inst.color; }                 // flash d'impact
      ctx.restore();
      // vaisseau de bombardement (plus gros, il s'incline en piqué quand il tire)
      const sz = S.sz;
      if(!S.ship){ if((S.next -= dt) <= 0){ S.ship = { x:-sz*3, y:H*.14, v:Math.max(80, W*.22), fire:.5, burst:0, miss:Math.random() < .75, mdone:false, bank:0 }; } }
      else {
        const sh = S.ship; sh.x += sh.v*dt; sh.fire -= dt;
        const inRange = sh.x > W*.1 && sh.x < W*.62;
        sh.bank += ((inRange ? .12 : 0) - sh.bank)*Math.min(1, dt*4);
        if(sh.fire <= 0 && inRange){ sh.fire = .14; sh.burst++; if(sh.burst % 4 === 3) sh.fire = .55;
          const tx = S.ax + rnd(-.25,.25)*Z, ty = S.ay + rnd(-.6,.15)*Z, d = Math.hypot(tx-sh.x, ty-sh.y) || 1; S.shots.push({ x:sh.x + sz*2, y:sh.y + sz*.2, vx:(tx-sh.x)/d*380, vy:(ty-sh.y)/d*380, tx, ty, m:false }); }
        if(sh.miss && !sh.mdone && sh.x > W*.38){ sh.mdone = true; const tx = S.ax, ty = S.ay - Z*.2, d = Math.hypot(tx-sh.x, ty-sh.y) || 1; S.shots.push({ x:sh.x + sz, y:sh.y + sz*.6, vx:(tx-sh.x)/d*120, vy:(ty-sh.y)/d*120, tx, ty, m:true, acc:300 }); }
        if(sh.x > W + sz*4){ S.ship = null; S.next = rnd(1.5,3); }
        else { ctx.shadowColor = inst.color; ctx.shadowBlur = 8; ctx.globalAlpha = .88; drawShipSide(sh.x, sh.y + Math.sin(S.t*2)*sz*.1, sz, { ang:sh.bank, fl:1 }); ctx.shadowBlur = 0; }
      }
      for(let i=S.shots.length-1;i>=0;i--){
        const b = S.shots[i];
        if(b.m){ const d = Math.hypot(b.vx, b.vy) || 1; b.vx += b.vx/d*b.acc*dt; b.vy += b.vy/d*b.acc*dt; if(Math.random() < .7) inst.parts.push({ x:b.x, y:b.y, vx:rnd(-12,12), vy:rnd(-12,12), age:0, life:.55, s:inst.p, type:'dot' }); }
        b.x += b.vx*dt; b.y += b.vy*dt;
        if(Math.hypot(b.tx-b.x, b.ty-b.y) < (b.m ? 14 : 9) || b.x > W + 10){
          if(b.m){ boom(b.tx, b.ty, S.sc*1.35); S.shake = .7; S.hit = 1; } else { burst(b.tx, b.ty, 12, 100, .6); burst(b.tx, b.ty, 4, 60, .7, 'star'); inst.parts.push({ x:b.tx, y:b.ty, vx:0, vy:0, age:0, life:.4, s:0, r:34*S.sc, type:'bring' }); inst.parts.push({ x:b.tx, y:b.ty, vx:0, vy:0, age:0, life:.18, s:0, r:12*S.sc, type:'flash' }); for(let f=0;f<3;f++) inst.parts.push({ x:b.tx + rnd(-6,6), y:b.ty + rnd(-6,6), vx:rnd(-20,20), vy:rnd(-20,20), age:0, life:.45, s:0, r:rnd(5,10)*S.sc, type:'fire' }); S.shake = .35; S.hit = .6; }
          S.shots.splice(i,1); continue; }
        const d = Math.hypot(b.vx, b.vy) || 1; ctx.shadowColor = inst.color; ctx.shadowBlur = 10; ctx.globalAlpha = .95;
        if(b.m){ ctx.fillRect(b.x - 5, b.y - 1.5, 10, 3); ctx.fillStyle = '#fff'; ctx.fillRect(b.x + 1, b.y - 1, 4, 2); ctx.fillStyle = inst.color; }
        else { ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - b.vx/d*16, b.y - b.vy/d*16); ctx.stroke(); }
        ctx.shadowBlur = 0;
      }
      ctx.globalAlpha = 1;
    } else if(kind === 'army'){
      const S = inst.S, u = S.u; S.t += dt; ctx.shadowBlur = 0;
      const rd = S.roadY, rw = u*9;
      ctx.globalAlpha = .12; ctx.fillRect(0, rd - rw, W, 1); ctx.fillRect(0, rd + rw, W, 1);
      for(let x = -((S.t*30) % 26); x < W; x += 26) ctx.fillRect(x, rd, 11, 1);
      // pelotons : plus nombreux, dans les deux sens selon la voie
      if((S.nextP -= dt) <= 0){ S.nextP = rnd(.45,1.3); const lane = Math.floor(Math.random()*S.lanes.length), dir = lane % 2 ? -1 : 1, cols = 3, rows = 5 + Math.floor(Math.random()*5), sp = u*4.4;
        const x0 = dir > 0 ? -4 : W + 4;
        if(S.plat.every(pl => pl.lane !== lane || Math.abs(pl.x - x0) > pl.rows*pl.sp + 12)) S.plat.push({ lane, dir, x:x0, cols, rows, sp, v:rnd(24,36)*S.sc }); }
      S.plat = S.plat.filter(pl => pl.dir > 0 ? pl.x - pl.rows*pl.sp < W + 10 : pl.x + pl.rows*pl.sp > -10);
      S.plat.forEach(pl => {
        pl.x += pl.dir*pl.v*dt;
        for(let r=0;r<pl.rows;r++){ const sx = pl.x - pl.dir*r*pl.sp; if(sx < -6 || sx > W + 6) continue;
          for(let c=0;c<pl.cols;c++){ const sy = S.lanes[pl.lane] + (c - (pl.cols-1)/2)*pl.sp*1.1 + Math.sin(S.t*7 + r*1.3 + c)*.7;
            ctx.globalAlpha = .5; ctx.fillRect(Math.round(sx), Math.round(sy), u*1.6, u*1.6); ctx.globalAlpha = .4; ctx.fillRect(Math.round(pl.dir > 0 ? sx + u*1.6 : sx - u*1.5), Math.round(sy + u*.5), u*1.5, Math.max(1, u*.5)); } }
      });
      // véhicules sur la route (2 voies, 3 types), jamais sur les soldats
      if((S.nextV -= dt) <= 0){ S.nextV = rnd(1.6,3.6); const lane = Math.random() < .5 ? 0 : 1, dir = lane ? -1 : 1, x0 = dir > 0 ? -u*14 : W + u*14, type = ['tank','truck','jeep','tank'][Math.floor(Math.random()*4)];
        if(S.veh.every(v => v.lane !== lane || Math.abs(v.x - x0) > u*26)) S.veh.push({ x:x0, lane, dir, type, v:rnd(40,62)*S.sc }); }
      S.veh = S.veh.filter(v => v.dir > 0 ? v.x < W + u*16 : v.x > -u*16);
      S.veh.forEach(v => { v.x += v.dir*v.v*dt; const k = u*4.2, y = rd + (v.lane ? 1 : -1)*rw*.5;
        ctx.save(); ctx.translate(v.x, y); ctx.scale(v.dir, 1); ctx.shadowBlur = 5; ctx.shadowColor = inst.color;
        if(v.type === 'tank'){ ctx.globalAlpha = .5; ctx.fillRect(-k*1.3, -k*.35, k*2.6, k*.7); ctx.fillStyle = '#000'; ctx.globalAlpha = .35; ctx.fillRect(-k*1.3, -k*.35, k*2.6, k*.16); ctx.fillRect(-k*1.3, k*.19, k*2.6, k*.16); ctx.fillStyle = inst.color;
          ctx.globalAlpha = .75; ctx.beginPath(); ctx.arc(-k*.1, 0, k*.32, 0, 6.283); ctx.fill(); ctx.fillRect(0, -1, k*1.5, 2); }
        else if(v.type === 'truck'){ ctx.globalAlpha = .5; ctx.fillRect(-k*1.6, -k*.38, k*2.4, k*.76); ctx.globalAlpha = .72; ctx.fillRect(k*.8, -k*.34, k*.7, k*.68); ctx.fillStyle = '#000'; ctx.globalAlpha = .3; ctx.fillRect(-k*1.5, -k*.15, k*2.1, 1); ctx.fillStyle = inst.color; }
        else { ctx.globalAlpha = .55; ctx.fillRect(-k*.8, -k*.26, k*1.6, k*.52); ctx.globalAlpha = .75; ctx.fillRect(-k*.1, -k*.4, k*.6, k*.2); ctx.fillRect(k*.4, -k*.5, 1.5, k*.3); }
        ctx.restore(); ctx.shadowBlur = 0; });
      ctx.globalAlpha = 1;
    } else if(kind === 'warp'){
      const S = inst.S; S.t += dt; ctx.shadowBlur = 0;
      if(S.ph === 'idle'){ S.w = .05; if(S.t > 2.4){ S.ph = 'charge'; S.t = 0; } }
      else if(S.ph === 'charge'){ const k = Math.min(1, S.t/1.6); S.w = .05 + .95*k*k*k; if(k >= 1){ S.ph = 'hold'; S.t = 0; S.flash = 1; } }
      else if(S.ph === 'hold'){ S.w = 1; if(S.t > 1.8){ S.ph = 'exit'; S.t = 0; S.flash = .7; } }
      else { const k = Math.min(1, S.t/1.1); S.w = 1 - .95*k; if(k >= 1){ S.ph = 'idle'; S.t = 0; } }
      const w = S.w, R = S.R;
      S.stars.forEach(st => {
        st.r += dt*(.03 + w*w*1.6)*st.sp; if(st.r > 1){ st.r = rnd(.02,.15); st.a = rnd(0, 6.283); }
        const dx = Math.cos(st.a), dy = Math.sin(st.a), d = st.r*R, x = S.cx + dx*d, y = S.cy + dy*d, len = 1.5 + w*w*R*.2*st.r;
        ctx.globalAlpha = Math.min(.9, (.28 + .6*st.r)*(.65 + .35*w)); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dx*len, y - dy*len); ctx.stroke();
        if(w < .3){ ctx.fillRect(x, y, 1.5, 1.5); }
      });
      if(w > .5){ ctx.lineWidth = 1; for(let k=0;k<3;k++){ const rr = ((S.t*.9 + k/3) % 1)*R*.9; ctx.globalAlpha = (1 - rr/(R*.9))*.12*w; ctx.beginPath(); ctx.arc(S.cx, S.cy, rr, 0, 6.283); ctx.stroke(); } }
      if(S.flash > 0){ ctx.globalAlpha = S.flash*.2; ctx.fillRect(0, 0, W, H); S.flash = Math.max(0, S.flash - dt*2.2); }
      ctx.globalAlpha = 1;
    } else if(kind === 'dropoff'){
      // largage aérien : le vaisseau de « Manœuvre » survole un ciel de nuages, d'oiseaux et d'étoiles et largue des caisses sous parachute
      const S = inst.S, T = 13.8; S.t = (S.t + dt) % T; const t = S.t, K = S.K, sm = sm3;
      if(t < S.lastT){ S.crates = []; S.dropped = [0,0,0]; } S.lastT = t;
      const kx = [[0,-16],[3,-.5],[4.5,.8],[9,5.5],[9.8,7],[11.2,20],[12.4,40]], kf = [[0,1.6],[2.6,1.0],[3.2,.4],[9,.4],[9.8,2.0],[12.4,2.4]], kp = [[0,0],[9,.02],[10,.12],[11.5,.3],[12.4,.3]];
      const pos = [hm(kx, t), .15*Math.sin(t*.9) + (t > 9.5 ? (t - 9.5)*.5 : 0), 0], vx = (hm(kx, t) - hm(kx, t - .05))/.05;
      const pose = { pos, roll:.08*Math.sin(t*.7), pitch:hm(kp, t) + .03*Math.sin(t*1.1), yaw:0 };
      const door = t < 8 ? sm((t - 3.3)/.9) : 1 - sm((t - 8)/.9), fl = hm(kf, t), show = t < 12.5;
      // largage des caisses
      [4.4, 5.6, 6.8].forEach((rt, i) => { if(t >= rt && !S.dropped[i]){ S.dropped[i] = 1; const o = v3.add(rotShip([-2.3, -.25, (i - 1)*.18], pose.roll, pose.pitch, 0), pos); S.crates.push({ p:o, v:[vx, -.3, 0], age:0, chute:0, ph:rnd(0,6), sw:rnd(.6,1.2) }); } });
      S.crates.forEach(c => { c.age += dt; if(c.age < .8) c.v[1] -= 6*dt; else { c.chute = Math.min(1, (c.age - .8)/.6); const k = 1 - Math.exp(-2.4*dt); c.v[1] += (-1.7 - c.v[1])*k; c.v[0] += (.35 - c.v[0])*(1 - Math.exp(-1.6*dt)); }
        c.p[0] += (c.v[0] + Math.sin(c.age*1.6 + c.ph)*.35*c.chute*c.sw)*dt; c.p[1] += c.v[1]*dt; c.p[2] += Math.sin(c.age*1.1 + c.ph)*.1*dt; });
      S.crates = S.crates.filter(c => c.p[1] > -9.5);
      // caméra : suit le vaisseau avec inertie, puis plonge pour regarder les parachutes descendre
      const lookDown = t > 7.2 && t < 11.4 ? 1 : 0, g = { yaw:.35 + .05*Math.sin(t*.35), pitch:.2 + .1*lookDown, d:10, tx:Math.max(-4, Math.min(8, pos[0]*.8)), ty:(lookDown ? -2.6 : pos[1]*.6) };
      const c = S.cam, kk = 1 - Math.exp(-2.1*dt); ['yaw','pitch','d','tx','ty'].forEach(k2 => c[k2] += (g[k2] - c[k2])*kk);
      const cm = mkCam(c, S.cx, S.cy, K), list = [];
      ctx.shadowBlur = 0;
      // ----- ciel : étoiles, lune, nuages lointains, oiseaux -----
      S.stars.forEach(st => { const q = cm.proj(st.p); if(!q) return; ctx.globalAlpha = st.a*(.55 + .45*Math.sin(t*1.8 + st.ph)); ctx.fillRect(q[0], q[1], 1.3, 1.3); });
      { const q = cm.proj([-24, 14, -95]); if(q){ const r = 4.5*q[3]; ctx.globalAlpha = .45; ctx.beginPath(); ctx.arc(q[0], q[1], r, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(q[0] + r*.4, q[1] - r*.1, r*.9, 0, 6.283); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; } }
      const cloud = (cl, mul) => { const q0 = cm.proj(cl.p); if(!q0) return; ctx.globalAlpha = cl.a*mul; cl.puffs.forEach(pf => { const q = cm.proj([cl.p[0] + pf[0], cl.p[1] + pf[1], cl.p[2]]); if(!q) return; ctx.beginPath(); ctx.arc(q[0], q[1], pf[2]*q[3], 0, 6.283); ctx.fill(); }); ctx.fillStyle = '#fff'; ctx.globalAlpha = cl.a*mul*.25; const q = cm.proj([cl.p[0], cl.p[1] + cl.puffs[2][1] + .2, cl.p[2]]); if(q){ ctx.beginPath(); ctx.arc(q[0], q[1], cl.puffs[2][2]*q[3]*.7, 0, 6.283); ctx.fill(); } ctx.fillStyle = inst.color; };
      S.clouds.forEach(cl => { cl.p[0] -= cl.v*dt; if(cl.p[0] < -46) cl.p[0] = 46; cloud(cl, 1); });
      S.birds.forEach(b => { b.p[0] += b.v*dt; if(b.p[0] > 36) b.p[0] = -36; for(let i=0;i<b.n;i++){ const side = i % 2 ? 1 : -1, rank = Math.ceil(i/2), wp = [b.p[0] - rank*.7, b.p[1] + side*rank*.28, b.p[2]], q = cm.proj(wp); if(!q) continue;
        const w = .32*q[3], fp = Math.sin(t*9 + b.ph + i*.7), h = w*(.2 + .5*fp); ctx.globalAlpha = .55; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(q[0] - w, q[1] - h); ctx.quadraticCurveTo(q[0] - w*.45, q[1] - h*.1 - w*.2, q[0], q[1]); ctx.quadraticCurveTo(q[0] + w*.45, q[1] - h*.1 - w*.2, q[0] + w, q[1] - h); ctx.stroke(); } });
      // ----- caisses et parachutes + vaisseau -----
      S.crates.forEach(cr => { const al = Math.max(0, Math.min(1, (cr.p[1] + 8.8)/2.2)); if(al <= 0) return; addBox(list, cm, cr.p, [.46, .46, .46], .95*al);
        if(cr.chute > 0){ const k = cr.chute, top = cm.proj([cr.p[0], cr.p[1] + 1.9*k, cr.p[2]]), b = cm.proj([cr.p[0], cr.p[1] + .23, cr.p[2]]); if(!top || !b) return;
          const r = 1.0*top[3]*(.35 + .65*k), h = r*.7*(.5 + .5*k), x0 = top[0], y0 = top[1], sw = Math.sin(cr.age*1.6 + cr.ph)*r*.06;
          list.push({ d:top[2] - .3, f:() => { ctx.globalAlpha = .5*al; ctx.beginPath(); ctx.moveTo(x0 - r, y0); ctx.bezierCurveTo(x0 - r + sw, y0 - h*1.5, x0 + r + sw, y0 - h*1.5, x0 + r, y0); for(let i=0;i<4;i++) ctx.quadraticCurveTo(x0 + r - (i + .5)*r/2, y0 + r*.14, x0 + r - (i + 1)*r/2, y0); ctx.closePath(); ctx.fill();
            ctx.fillStyle = '#000'; ctx.globalAlpha = .22*al; ctx.beginPath(); ctx.moveTo(x0, y0 - h*1.1); ctx.bezierCurveTo(x0 + r*.45, y0 - h*.9, x0 + r*.8, y0 - h*.3, x0 + r, y0); ctx.lineTo(x0, y0); ctx.closePath(); ctx.fill(); ctx.fillStyle = inst.color;
            ctx.globalAlpha = .85*al; ctx.lineWidth = 1.2; ctx.stroke(); ctx.globalAlpha = .45*al; ctx.lineWidth = 1; ctx.beginPath(); for(let i=0;i<=4;i++){ const px = x0 - r + i*r/2; ctx.moveTo(x0 + sw, y0 - h*1.1); ctx.lineTo(px, y0); ctx.moveTo(px, y0); ctx.lineTo(b[0] + (i - 2)*b[3]*.09, b[1]); } ctx.stroke(); } }); } });
      if(show) ship3(list, cm, pose, { fl, door, gear:0, A:.95 });
      flush(list);
      // nuages proches qui filent devant la caméra + banc de nuages au premier plan bas
      S.near.forEach(cl => { cl.p[0] -= cl.v*dt; if(cl.p[0] < -22) cl.p[0] = 22; cloud(cl, 1); });
      ctx.globalAlpha = 1;
    } else if(kind === 'handshake'){
      const S = inst.S, q = S.q; S.t = (S.t + dt) % S.cyc; const t = S.t, sm = k => { k = Math.min(1, Math.max(0, k)); return k*k*(3-2*k); };
      const mx = S.midX, gy = S.ground, my0 = gy - 9.3*q, G = 5.6, dL = (mx + 7*q)/q, dR = (W - mx + 7*q)/q;
      // chronologie : marche 0-4.2 · zoom 4.2-5.2 · poignée 5.2-8.2 · dézoom 8.2-9.2 · ils repartent 9.2-13.2
      let gL = G, gR = G, walking = false;
      if(t < 4.2){ const k = t/4.2; gL = G + (dL - G)*(1 - k); gR = G + (dR - G)*(1 - k); walking = true; }
      else if(t >= 9.2){ const k = (t - 9.2)/4; gL = G + (dL - G)*k; gR = G + (dR - G)*k; walking = true; }
      const ZM = S.wide ? .2 : .55, z = 1 + ZM*(t < 8.2 ? sm((t - 4.2)/1) : 1 - sm((t - 8.2)/1));
      const shaking = t > 5.2 && t < 8.2, pump = shaking ? Math.sin((t - 5.2)*Math.PI*2*1.4)*Math.min(1, (8.2 - t)/.5, (t - 5.2)/.3) : 0, my = my0 + pump*q*.8;
      const extL = Math.min(1, Math.max(0, (G + 6 - gL)/6)), extR = Math.min(1, Math.max(0, (G + 6 - gR)/6)), clasp = extL > .97 && extR > .97;
      const pf = (z - 1)/ZM;
      ctx.save(); ctx.translate(mx + (W*.74 - mx)*pf, my0 + ((S.wide ? my0 : H*.56) - my0)*pf); ctx.scale(z, z); ctx.translate(-mx, -my0);
      ctx.shadowColor = inst.color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const seg = (a, b, w, al) => { ctx.globalAlpha = al; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
      const ik = (S0, T, l1, l2) => { const dx = T[0] - S0[0], dy = T[1] - S0[1], d = Math.hypot(dx, dy) || 1, dm = Math.min(d, l1 + l2 - .01), aa = (l1*l1 - l2*l2 + dm*dm)/(2*dm), hh = Math.sqrt(Math.max(0, l1*l1 - aa*aa)), ux = dx/d, uy = dy/d;
        const e1 = [S0[0] + ux*aa - uy*hh, S0[1] + uy*aa + ux*hh], e2 = [S0[0] + ux*aa + uy*hh, S0[1] + uy*aa - ux*hh]; return [e1[1] > e2[1] ? e1 : e2, [S0[0] + ux*dm, S0[1] + uy*dm]]; };
      const pilot = (x, dir, ph, ext, v) => {
        const wk = walking ? 1 : 0, bob = wk ? Math.abs(Math.sin(ph))*.35*q : 0, hip = [x, gy - 7.4*q - bob], sho = [x + dir*.35*q, hip[1] - 5*q], hd = [sho[0] + dir*.3*q, sho[1] - 2.9*q];
        const leg = (p2, al) => { const aT = .55*Math.sin(p2)*wk, bend = wk ? .1 + .7*Math.max(0, Math.cos(p2)) : .04, aS = aT - bend,
            kn = [hip[0] + dir*Math.sin(aT)*3.7*q, hip[1] + Math.cos(aT)*3.7*q], ft = [kn[0] + dir*Math.sin(aS)*3.8*q, kn[1] + Math.cos(aS)*3.8*q];
          seg(hip, kn, 1.8*q, al); seg(kn, ft, 1.45*q, al); ctx.globalAlpha = al*1.1; ctx.fillRect(Math.min(ft[0], ft[0] + dir*1.7*q) - .1*q, ft[1] - .5*q, 1.9*q, .9*q);        // cuisse, tibia, botte
          ctx.fillStyle = '#000'; ctx.globalAlpha = .28; ctx.beginPath(); ctx.arc(kn[0], kn[1], .75*q, 0, 6.283); ctx.fill(); ctx.fillStyle = inst.color; };                        // genouillère
        const swing = Math.sin(ph + Math.PI)*.5*wk;
        // bras arrière (libre)
        { const rest = [sho[0] + dir*Math.sin(swing)*5.6*q*-1, sho[1] + Math.cos(swing)*5.6*q], r = ik(sho, rest, 3*q, 3*q); seg(sho, r[0], 1.5*q, .34); seg(r[0], r[1], 1.25*q, .34); }
        leg(ph + Math.PI, .4);
        // sac de survie dans le dos
        ctx.globalAlpha = .5; ctx.fillRect(dir > 0 ? sho[0] - 3.4*q : sho[0] + 1.4*q, sho[1] - .4*q, 2*q, 5.2*q); ctx.globalAlpha = .75; ctx.fillRect(dir > 0 ? sho[0] - 3.4*q : sho[0] + 1.4*q, sho[1] + 3.6*q, 2*q, .5*q);
        ctx.strokeStyle = '#fff'; ctx.globalAlpha = .5; ctx.lineWidth = 1; ctx.beginPath(); const bx0 = dir > 0 ? sho[0] - 2.4*q : sho[0] + 2.4*q; ctx.moveTo(bx0, sho[1] - .4*q); ctx.lineTo(bx0 + dir*-.3*q, sho[1] - 2*q); ctx.stroke(); ctx.strokeStyle = inst.color;     // antenne
        // torse (combinaison pressurisée) + ceinture + panneau thoracique
        const lean = wk*.25*q*dir; ctx.globalAlpha = .62; ctx.beginPath(); ctx.moveTo(hip[0] - 1.5*q, hip[1]); ctx.lineTo(hip[0] + 1.5*q, hip[1]); ctx.lineTo(sho[0] + 1.8*q + lean, sho[1]); ctx.lineTo(sho[0] - 1.8*q + lean, sho[1]); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#000'; ctx.globalAlpha = .26; ctx.fillRect(hip[0] - 1.5*q, hip[1] - 1.6*q, 3*q, 1.6*q); ctx.globalAlpha = .6; ctx.fillRect(hip[0] - 1.6*q, hip[1] - .5*q, 3.2*q, .5*q); ctx.fillStyle = inst.color;
        ctx.globalAlpha = .9; ctx.lineWidth = 1; ctx.strokeStyle = '#fff'; ctx.globalAlpha = .4; ctx.strokeRect(sho[0] + dir*.2*q - .9*q + lean, sho[1] + .9*q, 1.8*q, 1.5*q); ctx.strokeStyle = inst.color;
        ctx.fillStyle = Math.sin(t*5 + v*2) > 0 ? '#fff' : inst.color; ctx.globalAlpha = .85; ctx.fillRect(sho[0] + dir*.2*q - .3*q + lean, sho[1] + 1.3*q, .6*q, .6*q); ctx.fillStyle = inst.color;
        ctx.globalAlpha = .5; ctx.fillRect(sho[0] - 1.9*q + lean, sho[1] + .1*q, 3.8*q, .5*q);                                                                                    // bandes de la combinaison
        if(v === 1){ ctx.globalAlpha = .45; ctx.fillRect(sho[0] - 1.8*q + lean, sho[1] + 3.2*q, 3.6*q, .5*q); }
        leg(ph, .62);
        // épaulière + col
        ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(sho[0] + lean, sho[1] + .15*q, 1.2*q, 0, 6.283); ctx.fill(); ctx.globalAlpha = .55; ctx.fillRect(sho[0] - .9*q + lean, sho[1] - .8*q, 1.8*q, .9*q);
        // casque : coque, visière dorée, reflet, crête
        ctx.globalAlpha = .78; ctx.beginPath(); ctx.arc(hd[0], hd[1], 2.6*q, 0, 6.283); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.globalAlpha = .25; ctx.lineWidth = 1; ctx.stroke(); ctx.strokeStyle = inst.color;
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .52; ctx.beginPath(); ctx.ellipse(hd[0] + dir*1.1*q, hd[1] + .05*q, 1.45*q, 1.55*q, 0, 0, 6.283); ctx.fill(); ctx.fillStyle = '#000'; ctx.globalAlpha = .28; ctx.beginPath(); ctx.ellipse(hd[0] + dir*1.3*q, hd[1] + .5*q, 1.1*q, .9*q, 0, 0, 6.283); ctx.fill();
        ctx.fillStyle = '#fff'; ctx.globalAlpha = .75; ctx.beginPath(); ctx.ellipse(hd[0] + dir*.7*q, hd[1] - .7*q, .4*q, .22*q, -.6*dir, 0, 6.283); ctx.fill(); ctx.fillStyle = inst.color;
        if(v === 1){ ctx.globalAlpha = .7; ctx.fillRect(hd[0] - dir*.2*q - .3*q, hd[1] - 3.3*q, .6*q, 1*q); }
        // bras avant : tendu vers la poignée de main (cinématique inverse), gant
        { const rest = [sho[0] + dir*Math.sin(-swing)*5.6*q*-1, sho[1] + Math.cos(swing)*5.6*q], T = [mx - dir*.35*q, my], hnd = [rest[0] + (T[0] - rest[0])*ext, rest[1] + (T[1] - rest[1])*ext], r = ik(sho, hnd, 3*q, 3*q);
          seg(sho, r[0], 1.55*q, .66); seg(r[0], r[1], 1.3*q, .66); ctx.globalAlpha = .9; ctx.beginPath(); ctx.arc(r[1][0], r[1][1], .95*q, 0, 6.283); ctx.fill(); }
      };
      const go = t >= 9.2, phL = go ? (gL - G)*1.15 : (dL - gL)*1.15, phR = go ? (gR - G)*1.15 : (dR - gR)*1.15; pilot(mx - gL*q, go ? -1 : 1, phL, extL, 0); pilot(mx + gR*q, go ? 1 : -1, phR, extR, 1);
      if(clasp){ ctx.shadowBlur = 10; ctx.fillStyle = '#fff'; ctx.globalAlpha = .85; ctx.fillRect(mx - .5*q, my - .5*q, 1*q, 1*q); ctx.fillStyle = inst.color; ctx.shadowBlur = 0;
        if(Math.abs(pump) > .95 && !S.spk){ S.spk = true; burst(mx, my0 - q, 3, 30, .7, 'star'); } if(Math.abs(pump) < .5) S.spk = false; }
      ctx.shadowBlur = 0; ctx.lineCap = 'butt'; ctx.globalAlpha = .14; ctx.fillRect(-W, gy + 1, W*3, 1); ctx.restore(); ctx.globalAlpha = 1;
    } else if(kind === 'glitch'){
      const S = inst.S; S.t += dt; S.hold -= dt;
      ctx.shadowBlur = 0; ctx.globalAlpha = .55; ctx.fillRect(0, 0, W, 1); ctx.fillRect(0, H-1, W, 1); ctx.fillRect(0, 0, 1, H); ctx.fillRect(W-1, 0, 1, H);
      if(S.burst <= 0 && S.t >= S.next){ S.burst = rnd(.25,.5); S.next = S.t + S.burst + rnd(1.1,2.8); S.hold = 0; }
      if(S.burst > 0){
        S.burst -= dt;
        if(S.hold <= 0){ // on ne ré-aléatoirise que ~12 fois par seconde : pas de stroboscope
          S.hold = .08; S.seg = [];
          const n = 5 + Math.floor(Math.random()*5);
          for(let i=0;i<n;i++){
            const edge = Math.floor(Math.random()*4), th = Math.max(2, Math.round(rnd(1,3))*p/2), off = rnd(-1,1) * Math.max(8, W*.03);
            if(edge < 2){ const len = rnd(.08,.3)*W, x = rnd(0, W-len); S.seg.push({ x, y: edge ? H - th - rnd(0,6) : rnd(0,6), w:len, h:th, dx:off }); }
            else { const len = rnd(.08,.25)*H, y = rnd(0, H-len); S.seg.push({ x: edge === 2 ? rnd(0,6) : W - th - rnd(0,6), y, w:th, h:len, dx:off*.5, dy:off*.4 }); }
          }
          S.px = Array.from({length:6}, () => ({ x:Math.round(rnd(0,W)/p)*p, y: Math.random() < .5 ? rnd(0,10) : H - rnd(0,10), s:p*rnd(1,2.5) }));
        }
        S.seg.forEach(g => {
          ctx.globalAlpha = .5; ctx.fillRect(Math.round(g.x + g.dx), Math.round(g.y + (g.dy||0)), g.w, g.h);   // segment décalé
          ctx.globalAlpha = .22; ctx.fillStyle = '#fff'; ctx.fillRect(Math.round(g.x - g.dx*.5), Math.round(g.y), g.w, g.h); ctx.fillStyle = inst.color; // fantôme clair (aberration)
        });
        ctx.globalAlpha = .5; S.px.forEach(q => ctx.fillRect(q.x, q.y, q.s, q.s));
      }
    } else if(kind === 'fifteen'){
      const S = inst.S, q = Math.max(2, p + 1), bw = 7*q, bh = 5*q;
      const cells = []; PX_BMP.d1.forEach((r,y) => [...r].forEach((c,x) => { if(c === '#') cells.push([x,y]); })); PX_BMP.d5.forEach((r,y) => [...r].forEach((c,x) => { if(c === '#') cells.push([x+4,y]); }));
      if(S.state === 'live'){
        S.pop = Math.min(1, S.pop + dt*3); S.ang += rnd(-1,1)*dt*2.4; const sp = Math.max(45, Math.min(120, Math.min(W,H)*.32));
        S.x += Math.cos(S.ang)*sp*dt; S.y += Math.sin(S.ang)*sp*dt;
        if(S.x - bw/2 <= 1 || S.x + bw/2 >= W-1 || S.y - bh/2 <= 1 || S.y + bh/2 >= H-1){
          cells.forEach(([cx,cy]) => { const px = S.x + (cx-3.5+.5)*q, py = S.y + (cy-2.5+.5)*q, a = Math.atan2(py-S.y, px-S.x) + rnd(-.6,.6), v = rnd(50,130); inst.parts.push({ x:px, y:py, vx:Math.cos(a)*v, vy:Math.sin(a)*v, age:0, life:rnd(.6,1), s:Math.random()<.5 ? q : p }); });
          S.state = 'gone'; S.t = rnd(.9,1.6);
        } else {
          const sc = Math.max(0, easeBack(S.pop)); ctx.globalAlpha = .9; ctx.shadowBlur = 7;
          ctx.save(); ctx.translate(Math.round(S.x), Math.round(S.y)); ctx.scale(sc, sc); cells.forEach(([cx,cy]) => ctx.fillRect((cx-3.5)*q, (cy-2.5)*q, q, q)); ctx.restore();
        }
      } else if((S.t -= dt) <= 0){ S.state = 'live'; S.pop = 0; S.x = rnd(.25,.75)*W; S.y = rnd(.3,.7)*H; S.ang = rnd(0,6.283); }
    }
    // particules (éclats de pixels)
    ctx.shadowBlur = 0;
    for(let i=inst.parts.length-1;i>=0;i--){ const q = inst.parts[i]; q.age += dt; if(q.age >= q.life){ inst.parts.splice(i,1); continue; } q.x += q.vx*dt; q.y += q.vy*dt; q.vx *= .97; q.vy *= .97; ctx.globalAlpha = (1 - q.age/q.life)*.9; const k = q.age/q.life;
      if(q.type === 'star'){ ctx.shadowBlur = 6; star4(q.x, q.y, q.s*(1.6-k)*1.2); ctx.shadowBlur = 0; }
      else if(q.type === 'dot'){ ctx.beginPath(); ctx.arc(q.x, q.y, q.s*.6*(1-k*.5), 0, 6.283); ctx.fill(); }
      else if(q.type === 'ring'){ ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.x, q.y, k*inst.p*9, 0, 6.283); ctx.stroke(); }
      else if(q.type === 'fire'){ ctx.shadowBlur = 14; ctx.globalAlpha = (1-k)*.7; ctx.beginPath(); ctx.arc(q.x, q.y, q.r*(.45 + k*.85), 0, 6.283); ctx.fill(); ctx.shadowBlur = 0; }
      else if(q.type === 'flash'){ ctx.fillStyle = '#fff'; ctx.shadowBlur = 20; ctx.shadowColor = inst.color; ctx.globalAlpha = Math.pow(1-k, 2)*.9; ctx.beginPath(); ctx.arc(q.x, q.y, q.r*(1 + k*.6), 0, 6.283); ctx.fill(); ctx.fillStyle = inst.color; ctx.shadowBlur = 0; }
      else if(q.type === 'bring'){ ctx.lineWidth = 1 + 3*(1-k); ctx.globalAlpha = (1-k)*.85; ctx.beginPath(); ctx.arc(q.x, q.y, q.r*(1 - Math.pow(1-k, 2)), 0, 6.283); ctx.stroke(); }
      else if(q.type === 'ember'){ ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x - q.vx*.04, q.y - q.vy*.04); ctx.stroke(); }
      else ctx.fillRect(Math.round(q.x/inst.p)*inst.p, Math.round(q.y/inst.p)*inst.p, q.s, q.s); }
    ctx.globalAlpha = 1;
    if(inst.camOn){ ctx.restore(); inst.camOn = false; }
  };
  inst.obsEl = layer; observeShipInst(inst, layer);
  shipTrailInstances.add(inst);
  if(!shipTrailRaf){ shipTrailLast = performance.now(); shipTrailRaf = requestAnimationFrame(shipTrailTick); }
}
function applyShopFrame(host, key){
  if(!host) return;
  let layer = host.querySelector(':scope > .shop-frame-layer');
  const clearExtras = () => host.querySelectorAll(':scope > .shop-frame-extra').forEach(e => e.remove());
  if(!key || key === 'none'){ if(layer) layer.remove(); clearExtras(); return; }
  const cls = 'shop-frame-layer frame-' + key;
  if(layer && layer.className === cls && layer.dataset.built) return; // déjà en place : on ne relance pas les animations
  clearExtras();
  if(!layer){ layer = document.createElement('div'); host.appendChild(layer); }
  layer.getAnimations && layer.getAnimations().forEach(a => a.cancel());
  layer.className = cls;
  layer.innerHTML = '';
  layer.removeAttribute('style');
  layer.dataset.built = '1';
  const W = Math.max(60, host.clientWidth || host.offsetWidth || 120), H = Math.max(40, host.clientHeight || host.offsetHeight || 80);
  const rnd = (a,b) => a + Math.random()*(b-a);
  const mk = (cl, st, parent) => { const e = document.createElement('span'); e.className = cl; Object.entries(st||{}).forEach(([k,v]) => e.style.setProperty(k, v)); (parent||layer).appendChild(e); return e; };
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const f = Math.max(.32, Math.min(1, H/240));
  const count = (div, lo, hi) => Math.max(lo, Math.min(hi, Math.round(W*H/div)));
  if(key === 'neon'){
    // ligne en tirets "lumières de piste" qui défile le long de la bordure, juste à l'intérieur du néon
    const inset = 8, svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class','frm-dash'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio','none');
    const rc = document.createElementNS(svgNS, 'rect'); rc.setAttribute('x', inset); rc.setAttribute('y', inset); rc.setAttribute('width', W-2*inset); rc.setAttribute('height', H-2*inset);
    svg.appendChild(rc); layer.appendChild(svg);
  } else if(key === 'orbit'){
    [{s:8,dur:4.2,ease:'linear',rev:false},{s:6,dur:6.8,ease:'ease-in-out',rev:true},{s:5,dur:9.5,ease:'linear',rev:false},{s:7,dur:5.4,ease:'ease-in-out',rev:false}].forEach((o,i) => {
      const e = mk('frm-orb', { '--s': o.s+'px', '--dur': o.dur+'s', '--ease': o.ease, '--del': (-rnd(0,o.dur)).toFixed(1)+'s' });
      if(o.rev) e.style.animationDirection = 'reverse';
    });
  } else if(key === 'shield' && !FRAME_LEGACY.shield){
    if(!reduce) startPixelScene(layer, 'alien');
  } else if(key === 'shield'){
    const n = count(7000, 4, 14);
    for(let i=0;i<n;i++){ const e = mk('frm-shield', { left: rnd(2,92)+'%', top: rnd(4,88)+'%', '--dur': rnd(4,8).toFixed(1)+'s', '--del': (-rnd(0,8)).toFixed(1)+'s' }); const sc = rnd(.8,1.3)*f; e.style.width = (18*sc)+'px'; e.style.height = (21*sc)+'px'; }
  } else if(key === 'nyx'){
    if(!reduce) startPixelScene(layer, 'nyx'); // système solaire en arrière-plan
  } else if(key === 'pyro'){
    if(!reduce) startPixelScene(layer, 'pyro'); // étoile mourante en arrière-plan
  } else if(key === 'shatter'){
    const n = count(26000, 2, 5);
    for(let i=0;i<n;i++){
      // point de départ sur le bord, la fissure s'enfonce en zigzag vers l'intérieur
      const side = Math.floor(Math.random()*4);
      let x0, y0, dirx, diry;
      if(side===0){ x0 = rnd(.1,.9)*W; y0 = 0; dirx = rnd(-.5,.5); diry = 1; }
      else if(side===1){ x0 = W; y0 = rnd(.1,.9)*H; dirx = -1; diry = rnd(-.5,.5); }
      else if(side===2){ x0 = rnd(.1,.9)*W; y0 = H; dirx = rnd(-.5,.5); diry = -1; }
      else { x0 = 0; y0 = rnd(.1,.9)*H; dirx = 1; diry = rnd(-.5,.5); }
      const len = Math.min(W,H) * rnd(.22,.4), steps = 5 + Math.floor(Math.random()*3);
      const pts = [[x0,y0]]; let x = x0, y = y0;
      for(let k=1;k<=steps;k++){ x += (dirx*len/steps) + rnd(-7,7)*f2(f); y += (diry*len/steps) + rnd(-7,7)*f2(f); pts.push([x,y]); }
      const dur = rnd(5.5,8.5), del = -rnd(0,8);
      const svgNS = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class','frm-crack'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio','none');
      svg.style.setProperty('--dur', dur.toFixed(1)+'s'); svg.style.setProperty('--del', del.toFixed(1)+'s');
      const pl = document.createElementNS(svgNS, 'polyline'); pl.setAttribute('points', pts.map(q => q[0].toFixed(0)+','+q[1].toFixed(0)).join(' ')); svg.appendChild(pl);
      // branche secondaire
      const mid = pts[Math.min(2, pts.length-1)]; const pl2 = document.createElementNS(svgNS, 'polyline');
      pl2.setAttribute('points', `${mid[0].toFixed(0)},${mid[1].toFixed(0)} ${(mid[0]+rnd(-18,18)).toFixed(0)},${(mid[1]+rnd(-18,18)).toFixed(0)} ${(mid[0]+rnd(-30,30)).toFixed(0)},${(mid[1]+rnd(-30,30)).toFixed(0)}`); svg.appendChild(pl2);
      layer.appendChild(svg);
      for(let k=0;k<7;k++){
        const px = pts[Math.min(pts.length-1, Math.floor(rnd(0,3)))], sz = rnd(2,5)*Math.max(.7,f2(f));
        const e = mk('frm-shard', { left: px[0]+'px', top: px[1]+'px', '--dx': rnd(-30,30).toFixed(0)+'px', '--dy': rnd(-30,30).toFixed(0)+'px', '--rot': rnd(-200,200).toFixed(0)+'deg', '--dur': dur.toFixed(1)+'s', '--del': del.toFixed(1)+'s' });
        e.style.width = sz+'px'; e.style.height = sz+'px';
      }
    }
  } else if(key === 'cavern'){
    if(!reduce) startPixelScene(layer, 'cavern'); // caverne phosphorescente, mineur et rayon laser
  } else if(key === 'godray'){
    if(!reduce) startPixelScene(layer, 'godray'); // rayons de lumière derrière les montagnes, vaisseau qui s'éloigne
  } else if(key === 'cockpit'){
    if(!reduce) startPixelScene(layer, 'cockpit'); // cockpit vu par-dessus l'épaule du pilote, ciel qui défile
  } else if(key === 'cliff'){
    if(!reduce) startPixelScene(layer, 'cliff'); // falaise enneigée, vent et neige en rafales, vaisseau posé
  } else if(key === 'skyline'){
    if(!reduce) startPixelScene(layer, 'skyline'); // ville vue à travers une fenêtre, vaisseaux qui passent
  } else if(key === 'stanton'){
    if(!reduce) startPixelScene(layer, 'stanton'); // ville futuriste qui défile derrière les infos, vaisseaux qui passent
  } else if(key === 'trail' && !reduce){
    if(FRAME_LEGACY.trail) startShipTrail(layer); else startPixelScene(layer, 'fly');
  } else if(['coins','crates','bolts','ammo','route','flash','forge','hearts','fifteen','glitch'].includes(key) && !reduce){
    startPixelScene(layer, (FRAME_NEW_KIND[key] && !FRAME_LEGACY[key]) ? FRAME_NEW_KIND[key] : key);
  }
}
function f2(f){ return Math.max(.5, f); }
function initShopFramePicker(){
  const picker = $('shopFramePicker'); if(!picker) return;
  const d = T[LANG];
  picker.innerHTML = '';
  SHOP_FRAMES.forEach(f => {
    const item = document.createElement('button'); item.type='button'; item.className='shop-frame-item'; item.dataset.frame = f.key;
    const name = d[f.nameKey] || f.key;
    const sw = document.createElement('div'); sw.className='shop-frame-swatch'; applyShopFrame(sw, f.key);
    const lbl = document.createElement('span'); lbl.className='shop-texture-lbl'; lbl.textContent = name;
    item.appendChild(sw); item.appendChild(lbl);
    if(!frameAllowed(f.key)){
      const req = unlockRuleText(f.unlock);
      item.classList.add('locked'); item.dataset.tip = d.lockedTip + req;
      const r = document.createElement('span'); r.className='shop-lock-req'; r.textContent = req; item.appendChild(r);
    } else if(f.unlock){ item.title = ''; item.dataset.tip = d.unlockedTip + unlockRuleText(f.unlock); }
    item.addEventListener('click', () => {
      if(!frameAllowed(f.key)){ toastShow(d.lockedTip + unlockRuleText(f.unlock), true); return; }
      selectedShopFrame = f.key; syncShopFramePicker(); updateShopLivePreview();
    });
    picker.appendChild(item);
  });
  syncShopFramePicker();
}
function syncShopFramePicker(){
  document.querySelectorAll('#shopFramePicker .shop-frame-item').forEach(el => el.classList.toggle('active', el.dataset.frame === selectedShopFrame));
}
const SHOP_TEXTURE_PRESETS = [
  { key:'none', cls:'tex-none', nameKey:'shopTextureNone' },
  { key:'dots', cls:'tex-dots', nameKey:'shopTextureDots' },
  { key:'scan', cls:'tex-scan', nameKey:'shopTextureScan' },
  { key:'grid', cls:'tex-grid', nameKey:'shopTextureGrid' },
  { key:'diag', cls:'tex-diag', nameKey:'shopTextureDiag' },
  { key:'noise', cls:'tex-noise', nameKey:'shopTextureNoise' },
  { key:'glow', cls:'tex-glow', nameKey:'shopTextureGlow' },
  { key:'stars', cls:'tex-stars', nameKey:'shopTextureStars' },
  { key:'rays', cls:'tex-rays', nameKey:'shopTextureRays' },
];
// Anciennes textures remplacées : les boutiques qui les avaient gardent un équivalent discret.
const SHOP_TEXTURE_ALIAS = { circuit:'glow', skull:'stars', waves:'rays' };
const normTex = k => SHOP_TEXTURE_ALIAS[k] || k;
const SHOP_TEXTURE_CLASSES = SHOP_TEXTURE_PRESETS.map(t => t.cls);
const DEFAULT_SHOP_TEXTURE = 'dots';
let selectedShopTexture = DEFAULT_SHOP_TEXTURE;
function setShopTextureLayerClass(layerEl, textureKey){
  if(!layerEl) return;
  layerEl.classList.remove(...SHOP_TEXTURE_CLASSES);
  const preset = SHOP_TEXTURE_PRESETS.find(t => t.key === normTex(textureKey)) || SHOP_TEXTURE_PRESETS[1];
  layerEl.classList.add(preset.cls);
}
function initShopTexturePicker(){
  const picker = $('shopTexturePicker'); if(!picker) return;
  const d = T[LANG];
  picker.innerHTML = '';
  SHOP_TEXTURE_PRESETS.forEach(t => {
    const item = document.createElement('button'); item.type='button'; item.className='shop-texture-item'; item.dataset.tex = t.key;
    const name = d[t.nameKey] || t.key;
    item.title = name;
    const swatch = document.createElement('div'); swatch.className='shop-texture-swatch';
    const layer = document.createElement('div'); layer.className='shop-texture-layer';
    setShopTextureLayerClass(layer, t.key);
    swatch.appendChild(layer);
    const lbl = document.createElement('span'); lbl.className='shop-texture-lbl'; lbl.textContent = name;
    item.appendChild(swatch); item.appendChild(lbl);
    if(!textureAllowed(t.key)){
      const req = unlockRuleText(SHOP_TEXTURE_UNLOCKS[t.key]);
      item.classList.add('locked'); item.dataset.tip = d.lockedTip + req;
      const r = document.createElement('span'); r.className='shop-lock-req'; r.textContent = req; item.appendChild(r);
    } else if(SHOP_TEXTURE_UNLOCKS[t.key]){ item.title = ''; item.dataset.tip = d.unlockedTip + unlockRuleText(SHOP_TEXTURE_UNLOCKS[t.key]); }
    item.addEventListener('click', () => {
      if(!textureAllowed(t.key)){ toastShow(d.lockedTip + unlockRuleText(SHOP_TEXTURE_UNLOCKS[t.key]), true); return; }
      setShopTexture(t.key);
    });
    picker.appendChild(item);
  });
  syncShopTexturePicker();
}
function setShopTexture(key){
  selectedShopTexture = key;
  syncShopTexturePicker();
  updateShopLivePreview();
}
function syncShopTexturePicker(){
  document.querySelectorAll('#shopTexturePicker .shop-texture-item').forEach(el => el.classList.toggle('active', el.dataset.tex === selectedShopTexture));
}
function isValidHexColor(v){ return /^#[0-9a-fA-F]{6}$/.test(v||''); }
function normalizeShopColor(v){
  if(!v) return DEFAULT_SHOP_COLOR;
  if(LEGACY_SHOP_COLOR_MAP[v]) return LEGACY_SHOP_COLOR_MAP[v];
  return isValidHexColor(v) ? v.toLowerCase() : DEFAULT_SHOP_COLOR;
}
let selectedShopColor = DEFAULT_SHOP_COLOR;
function initShopThemePicker(){
  const picker = $('shopThemePicker'); if(!picker) return;
  const d = T[LANG];
  // Reconstruit à chaque appel (et pas seulement une fois) pour que les noms de couleur suivent la langue
  // active si l'utilisateur change FR/EN pendant qu'il est sur cet écran.
  picker.innerHTML = '';
  SHOP_COLOR_PRESETS.forEach(c => {
    const item = document.createElement('button'); item.type='button'; item.className='shop-swatch-item'; item.dataset.c=c.hex;
    const name = (d.shopColorNames && d.shopColorNames[c.key]) || c.key;
    item.title = name;
    const dot = document.createElement('span'); dot.className='swatch'; dot.style.background = c.hex;
    const lbl = document.createElement('span'); lbl.className='shop-swatch-lbl'; lbl.textContent = name;
    item.appendChild(dot); item.appendChild(lbl);
    if(!colorAllowed(c.hex)){
      const req = unlockRuleText(SHOP_COLOR_UNLOCKS[c.key]);
      item.classList.add('locked'); item.dataset.tip = d.lockedTip + req;
      const r = document.createElement('span'); r.className='shop-lock-req'; r.textContent = req; item.appendChild(r);
    } else if(SHOP_COLOR_UNLOCKS[c.key]){ item.title = ''; item.dataset.tip = d.unlockedTip + unlockRuleText(SHOP_COLOR_UNLOCKS[c.key]); }
    item.addEventListener('click', () => {
      if(!colorAllowed(c.hex)){ toastShow(d.lockedTip + unlockRuleText(SHOP_COLOR_UNLOCKS[c.key]), true); return; }
      setShopColor(c.hex, true);
    });
    picker.appendChild(item);
  });
  picker.dataset.built = '1';
  syncShopColorPicker();
}
// updateHexField=false quand on tape dans le champ hexa lui-même (pour ne pas s'auto-écraser pendant la frappe)
function setShopColor(hex, updateHexField){
  if(!isValidHexColor(hex)) return;
  selectedShopColor = hex.toLowerCase();
  syncShopColorPicker(updateHexField);
  updateShopLivePreview();
}
// Nettoie une saisie hexa tolérante : espaces/retours à la ligne (copier-coller), sans #, ou raccourci 3 chiffres (ex: "7ed" -> "77eedd").
function cleanHexInput(v){
  let hex = (v||'').replace(/\s/g,'');
  if(hex && hex[0] !== '#') hex = '#'+hex;
  if(/^#[0-9a-fA-F]{3}$/.test(hex)){
    hex = '#' + hex.slice(1).split('').map(ch => ch+ch).join('');
  }
  return hex;
}
function customColorBlocked(hex){
  if(colorAllowed(hex)) return false;
  toastShow(T[LANG].lockedTip + unlockRuleText(SHOP_CUSTOM_COLOR_UNLOCK), true);
  syncShopColorPicker(true);
  return true;
}
function onShopCustomWheel(v){ if(customColorBlocked(v)) return; setShopColor(v, true); }
function onShopColorHexInput(v){
  const hex = cleanHexInput(v);
  if(isValidHexColor(hex) && !customColorBlocked(hex)) setShopColor(hex, false);
}
// Au blur, si le champ ne contient pas un hexa valide, on le rétablit proprement sur la couleur active.
function onShopColorHexBlur(v){
  const hex = cleanHexInput(v);
  if(isValidHexColor(hex) && colorAllowed(hex)) setShopColor(hex, true);
  else syncShopColorPicker(true);
}
function syncShopColorPicker(updateHexField){
  const wheel = $('shopColorWheel'); if(wheel) wheel.value = selectedShopColor;
  const hexInput = $('shopColorHex'); if(hexInput && updateHexField !== false) hexInput.value = selectedShopColor.toUpperCase();
  document.querySelectorAll('#shopThemePicker .shop-swatch-item').forEach(s => s.classList.toggle('active', s.dataset.c === selectedShopColor));
}
async function saveShopSettings(){
  if(!session) return;
  const d = T[LANG];
  const shop_name = $('shopNameInput').value.trim();
  const description = $('shopDescInput').value.trim();
  const location_system = $('shopLocSystem') ? $('shopLocSystem').value : null;
  const location_name = $('shopLocName') ? $('shopLocName').value.trim() : '';
  if(!colorAllowed(selectedShopColor)) selectedShopColor = shopSavedColor || DEFAULT_SHOP_COLOR;
  if(!textureAllowed(selectedShopTexture)) selectedShopTexture = shopSavedTexture || DEFAULT_SHOP_TEXTURE;
  if(!frameAllowed(selectedShopFrame)) selectedShopFrame = shopSavedFrame || 'none';
  const payload = { id: session.user.id, shop_name, theme_color: selectedShopColor, texture: selectedShopTexture, description: description || null, location_system, location_name: location_name || null };
  if(shopHasFrameColumn || selectedShopFrame !== 'none') payload.frame = selectedShopFrame;
  if(pendingShopLogoFile){
    const ext = (pendingShopLogoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${session.user.id}/logo.${ext}`;
    const { error: upErr } = await sb.storage.from('marketplace-photos').upload(path, pendingShopLogoFile, { upsert:true, cacheControl:'31536000' });
    if(!upErr){
      const { data: urlData } = sb.storage.from('marketplace-photos').getPublicUrl(path);
      payload.logo_url = urlData.publicUrl + '?t=' + Date.now();
    }
  }
  const { error } = await sb.from('marketplace_shops').upsert(payload);
  if(error){ alert('Erreur : '+error.message); return; }
  pendingShopLogoFile = null;
  toastShow(d.shopSaved);
  refreshShopCardImage();
  routeApp();
}
async function openSellerShopEdit(){
  if(!session) return;
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-seller-shop-edit').hidden = false;
  const { data: shop } = await sb.from('marketplace_shops').select('*').eq('id', session.user.id).maybeSingle();
  $('shopNameInput').value = shop?.shop_name || '';
  $('shopDescInput').value = shop?.description || '';
  selectedShopColor = normalizeShopColor(shop?.theme_color);
  selectedShopTexture = normTex((shop && shop.texture) || DEFAULT_SHOP_TEXTURE);
  shopSavedColor = shop && shop.theme_color ? selectedShopColor : null;
  shopSavedTexture = shop && shop.texture ? selectedShopTexture : null;
  shopHasFrameColumn = !!(shop && Object.prototype.hasOwnProperty.call(shop, 'frame'));
  selectedShopFrame = (shop && shop.frame) || 'none';
  shopSavedFrame = shop && shop.frame ? shop.frame : null;
  await loadShopUnlockCtx();
  { const n = $('customColorLockNote'); if(n){ const locked = !unlockRuleMet(SHOP_CUSTOM_COLOR_UNLOCK); n.hidden = !locked; n.textContent = locked ? unlockRuleText(SHOP_CUSTOM_COLOR_UNLOCK) : ''; } }
  pendingShopLogoFile = null;
  $('shopLogoPreviewName').textContent = '';
  const logoPreview = $('shopLogoPreviewImg');
  if(shop?.logo_url){ logoPreview.src = shop.logo_url; logoPreview.hidden = false; } else { logoPreview.hidden = true; logoPreview.removeAttribute('src'); }
  syncShopLogoDropzoneUI();
  if($('shopLocSystem')) $('shopLocSystem').value = shop?.location_system || 'Stanton';
  if($('shopLocName')) $('shopLocName').value = shop?.location_name || '';
  initShopThemePicker();
  initShopTexturePicker();
  initShopFramePicker();
  window.__shopPvBuilt = false;
  updateShopLivePreview();
  previewFx($('shopLivePreview'), true, '.shop-banner-logo, .shop-banner-kicker, .shop-banner-title-row, .shop-banner-meta, .shop-description');
  setTimeout(() => { window.__shopPvBuilt = true; }, 1200);
}
// Aperçu en direct de la boutique (nom, couleur, logo, localisation, description) pendant la saisie.
function updateShopLivePreview(){
  const preview = $('shopLivePreview'); if(!preview) return;
  const d = T[LANG];
  preview.style.setProperty('--accent', selectedShopColor);
  preview.style.setProperty('--accent-dim', selectedShopColor + '55');
  setShopTextureLayerClass(preview.querySelector('.shop-texture-layer'), selectedShopTexture);
  const texPicker = $('shopTexturePicker');
  if(texPicker) texPicker.style.setProperty('--accent', selectedShopColor);
  const name = ($('shopNameInput') ? $('shopNameInput').value.trim() : '') || d.shopPreviewNoName;
  $('shopLivePreviewName').textContent = name;
  const desc = ($('shopDescInput') ? $('shopDescInput').value.trim() : '') || d.shopPreviewNoDesc;
  $('shopLivePreviewDesc').textContent = desc;
  const logoBox = $('shopLivePreviewLogo');
  const logoImgSrc = $('shopLogoPreviewImg') && !$('shopLogoPreviewImg').hidden ? $('shopLogoPreviewImg').src : '';
  if(logoImgSrc){
    logoBox.innerHTML = `<img loading="lazy" decoding="async" class="shop-hero-logo-img" src="${logoImgSrc}" alt="">`;
  } else {
    logoBox.innerHTML = roleAnimSvg('seller', 100);
  }
  applyShopFrame(preview, selectedShopFrame);
  const locName = $('shopLocName') ? $('shopLocName').value.trim() : '';
  const locSystem = $('shopLocSystem') ? $('shopLocSystem').value : '';
  const locTag = $('shopLivePreviewLoc');
  if(locSystem){
    locTag.innerHTML = SHOP_LOC_PIN_ICON + (locName ? `${locName} · ${locSystem}` : locSystem);
    locTag.hidden = false;
  } else {
    locTag.hidden = true;
  }
  const ownerEl = $('shopLivePreviewOwner');
  if(ownerEl) ownerEl.textContent = d.shopOwnerLbl + (profile ? displayName(profile) : '—');
  if(window.__shopPvBuilt) previewTick(preview);
}
// Le dashboard vendeur EST la page boutique (plus de page de gestion séparée) : vu par le propriétaire,
// openSellerShop() affiche en plus les actions d'édition/gestion (gear d'édition, cartes d'annonces avec
// modifier/supprimer, boutons "+ ajouter"). Cette fonction gère juste le cas où le rôle vendeur manque
// (normalement seuls les admins peuvent atteindre l'onglet VENDEUR sans être vendeur).
function openOwnSellerShop(){
  if(!session) return;
  if(!profile || !(profile.is_seller || profile.role === 'admin')){
    hideAllViews();
    $('view-seller-shop').hidden = false;
    $('sellerBlocked').hidden = false;
    $('shopMainContent').hidden = true;
    const backBtn = $('shopBackBtn'); if(backBtn) backBtn.hidden = true;
    return;
  }
  $('sellerBlocked').hidden = true;
  $('shopMainContent').hidden = false;
  openSellerShop(session.user.id);
  renderSellerNudge();
}
let pendingListingPhotoFile = null;
let editingListingId = null;
let listingTagsState = { crafted:false, q700:false, q800:false, q900:false, negotiable:false };
function toggleListingTag(tag){
  if(tag === 'negotiable'){
    listingTagsState.negotiable = !listingTagsState.negotiable;
  } else if(tag === 'crafted'){
    listingTagsState.crafted = !listingTagsState.crafted;
  } else {
    // 700+/800+/900+ : un seul niveau à la fois, mais indépendant du tag CRAFTÉ.
    const key = 'q'+tag;
    const turningOn = !listingTagsState[key];
    listingTagsState.q700 = listingTagsState.q800 = listingTagsState.q900 = false;
    if(turningOn) listingTagsState[key] = true;
  }
  renderListingTagButtons();
  updateListingLivePreview();
}
function renderListingTagButtons(){
  const cB = $('tagBtn-crafted'); if(cB) cB.classList.toggle('active', listingTagsState.crafted);
  const b7 = $('tagBtn-700'); if(b7) b7.classList.toggle('active', listingTagsState.q700);
  const b8 = $('tagBtn-800'); if(b8) b8.classList.toggle('active', listingTagsState.q800);
  const b9 = $('tagBtn-900'); if(b9) b9.classList.toggle('active', listingTagsState.q900);
  const bN = $('tagBtn-negotiable'); if(bN) bN.classList.toggle('active', listingTagsState.negotiable);
}
function listingTagsArray(){
  const tags = [];
  if(listingTagsState.crafted) tags.push('crafted');
  if(listingTagsState.q700) tags.push('700');
  if(listingTagsState.q800) tags.push('800');
  if(listingTagsState.q900) tags.push('900');
  if(listingTagsState.negotiable) tags.push('negotiable');
  return tags;
}
function setListingTagsFromArray(tags){
  const t = tags || [];
  listingTagsState = { crafted: t.includes('crafted'), q700: t.includes('700'), q800: t.includes('800'), q900: t.includes('900'), negotiable: t.includes('negotiable') };
  renderListingTagButtons();
}
// étiquettes d'une annonce (craft, qualité, négociable) : étiquettes du design system
const LISTING_TAG_TONE = { crafted:'accent', '700':'#8fd3ff', '800':'#b9a3ff', '900':'#ffd166', negotiable:'ok' };
function listingTagList(tags){
  if(!tags || !tags.length) return '';
  const d = T[LANG];
  const labelMap = { crafted:d.tagCrafted, '700':d.tagQ700, '800':d.tagQ800, '900':d.tagQ900, negotiable:d.tagNegotiable };
  return tags.map(t => CUKit.tag(escHtml(labelMap[t] || t), LISTING_TAG_TONE[t] || '')).join('');
}
function listingTagsHtml(tags){ const h = listingTagList(tags); return h ? `<div class="ds-card-tags">${h}</div>` : ''; }
function onListingStockModeChange(){
  const d = T[LANG];
  const isStock = $('listingStockMode').checked;
  const priceLbl = $('listingPriceLblEl'); const qtyLbl = $('listingQtyLblEl');
  if(priceLbl){ priceLbl.dataset.i18n = isStock ? 'listingPriceUnitLbl' : 'listingPriceLbl'; priceLbl.textContent = isStock ? d.listingPriceUnitLbl : d.listingPriceLbl; }
  if(qtyLbl){ qtyLbl.dataset.i18n = isStock ? 'listingStockLbl' : 'listingQtyLbl'; qtyLbl.textContent = isStock ? d.listingStockLbl : d.listingQtyLbl; }
  const hint = $('listingStockModeHint'); if(hint) hint.hidden = !isStock;
}
// Applique le mode (vente unique / vente par quantité) sans animation — utilisé au chargement/reset/édition.
function applyListingMode(isStock){
  $('listingStockMode').checked = isStock;
  const tabSingle = $('listingModeTabSingle'); const tabStock = $('listingModeTabStock');
  if(tabSingle) tabSingle.classList.toggle('active', !isStock);
  if(tabStock) tabStock.classList.toggle('active', isStock);
  onListingStockModeChange();
}
// Appelé au clic sur un onglet : change de mode + déclenche l'animation "swoosh" pixel.
function setListingMode(isStock, btnEl){
  if($('listingStockMode').checked === isStock) return;
  applyListingMode(isStock);
  pixelSwoosh(btnEl || (isStock ? $('listingModeTabStock') : $('listingModeTabSingle')));
  const fields = $('listingModeFields');
  if(fields){ fields.classList.remove('mode-swoosh'); void fields.offsetWidth; fields.classList.add('mode-swoosh'); }
  updateListingLivePreview();
}
function resetListingForm(){
  $('listingItem').value=''; $('listingCategory').value=''; $('listingDescription').value=''; $('listingPrice').value=''; $('listingQty').value='1'; $('listingPhotoInput').value=''; $('listingPhotoPreviewName').textContent=''; pendingListingPhotoFile = null;
  applyListingMode(true);
  listingTagsState = { crafted:false, q700:false, q800:false, q900:false, negotiable:false };
  renderListingTagButtons();
}
function openEditListing(id){
  const l = myListingsCache.find(x => x.id === id);
  if(!l) return;
  const d = T[LANG];
  editingListingId = id;
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-seller-create-listing').hidden = false;
  sellerFunnel('listing');
  $('listingItem').value = l.item_name;
  $('listingCategory').value = l.category_id ? String(l.category_id) : '';
  $('listingDescription').value = l.description || '';
  $('listingPrice').value = l.price;
  $('listingQty').value = l.quantity;
  applyListingMode(true); // plus de vente unique : tout est vendu à l'unité
  pendingListingPhotoFile = null;
  $('listingPhotoInput').value = '';
  $('listingPhotoPreviewName').textContent = l.photo_url ? d.listingPhotoKeepNote : '';
  setListingTagsFromArray(l.tags);
  const titleEl = $('listingFormTitle');
  if(titleEl){ titleEl.dataset.i18n = 'editListingTitle'; titleEl.textContent = d.editListingTitle; }
  const btnEl = $('listingSubmitLabel');
  if(btnEl){ btnEl.dataset.i18n = 'saveListingBtn'; btnEl.textContent = d.saveListingBtn; }
  { const b = $('listingLivePreview'); if(b) b.dataset.had = ''; }
  ensurePreviewShopName();
  updateListingLivePreview();
}
function onListingPhotoSelected(inputEl){
  const file = (inputEl.files && inputEl.files[0]) || null;
  inputEl.value = '';
  if(!file) return;
  openCropModal(file, 'listing');
}
function onBlueprintPhotoSelected(inputEl){
  const file = (inputEl.files && inputEl.files[0]) || null;
  inputEl.value = '';
  if(!file) return;
  openCropModal(file, 'blueprint');
}
let pendingShopLogoFile = null;
function onShopLogoSelected(inputEl){
  const file = (inputEl.files && inputEl.files[0]) || null;
  inputEl.value = '';
  handleShopLogoFile(file);
}
// Logique commune bouton "parcourir" + glisser-déposer sur la zone de dépôt du logo.
function handleShopLogoFile(file){
  if(!file) return;
  // Les GIF ne passent pas par le recadrage (le canvas casserait l'animation) : on les upload tels quels.
  if(file.type === 'image/gif' || /\.gif$/i.test(file.name)){
    if(file.size > window.CUImg.GIF_MAX){ toastShow(T[LANG].gifTooBig, true); return; }
    pendingShopLogoFile = file;
    $('shopLogoPreviewName').textContent = T[LANG].photoReady;
    const preview = $('shopLogoPreviewImg');
    if(preview){ preview.src = URL.createObjectURL(file); preview.hidden = false; }
    syncShopLogoDropzoneUI();
    updateShopLivePreview();
    return;
  }
  openCropModal(file, 'shopLogo');
}
// Affiche l'aperçu (photo) ou le message "glisse une image ici" selon qu'un logo est déjà choisi.
function syncShopLogoDropzoneUI(){
  const preview = $('shopLogoPreviewImg'); const empty = $('shopLogoDropEmpty');
  if(!preview || !empty) return;
  empty.hidden = !preview.hidden;
}
function onShopLogoDragOver(ev){ ev.preventDefault(); ev.currentTarget.classList.add('dragover'); }
function onShopLogoDragLeave(ev){ ev.currentTarget.classList.remove('dragover'); }
function onShopLogoDrop(ev){
  ev.preventDefault();
  ev.currentTarget.classList.remove('dragover');
  const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
  if(file) handleShopLogoFile(file);
}

// --- RECADRAGE PHOTO (annonce marketplace : 4/3, logo boutique : carré 1/1) ---
const cropState = { file:null, kind:'listing', naturalW:0, naturalH:0, baseScale:1, zoom:1, offsetX:0, offsetY:0, dragging:false, startX:0, startY:0, startOffsetX:0, startOffsetY:0 };
function openCropModal(file, kind){
  cropState.file = file;
  cropState.kind = kind || 'listing';
  $('cropStage').style.aspectRatio = cropState.kind === 'shopLogo' ? '1 / 1' : '4 / 3';
  const reader = new FileReader();
  reader.onload = e => {
    const img = $('cropImage');
    img.onload = () => {
      cropState.naturalW = img.naturalWidth;
      cropState.naturalH = img.naturalHeight;
      $('cropZoomSlider').value = 1;
      cropState.zoom = 1;
      $('cropModalOverlay').hidden = false;
      const rect = $('cropStage').getBoundingClientRect();
      cropState.baseScale = Math.max(rect.width / cropState.naturalW, rect.height / cropState.naturalH);
      applyCropTransform(true);
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}
function applyCropTransform(recenter){
  const stage = $('cropStage'); const img = $('cropImage');
  const rect = stage.getBoundingClientRect();
  const scale = cropState.baseScale * cropState.zoom;
  const imgW = cropState.naturalW * scale;
  const imgH = cropState.naturalH * scale;
  if(recenter){
    cropState.offsetX = (rect.width - imgW) / 2;
    cropState.offsetY = (rect.height - imgH) / 2;
  } else {
    cropState.offsetX = Math.min(0, Math.max(rect.width - imgW, cropState.offsetX));
    cropState.offsetY = Math.min(0, Math.max(rect.height - imgH, cropState.offsetY));
  }
  img.style.width = imgW + 'px';
  img.style.height = imgH + 'px';
  img.style.transform = `translate(${cropState.offsetX}px, ${cropState.offsetY}px)`;
}
function onCropZoomChange(val){
  cropState.zoom = parseFloat(val) || 1;
  applyCropTransform(false);
}
function cropPointerDown(e){
  cropState.dragging = true;
  $('cropStage').classList.add('dragging');
  const p = e.touches ? e.touches[0] : e;
  cropState.startX = p.clientX; cropState.startY = p.clientY;
  cropState.startOffsetX = cropState.offsetX; cropState.startOffsetY = cropState.offsetY;
  if(e.cancelable) e.preventDefault();
}
function cropPointerMove(e){
  if(!cropState.dragging) return;
  const p = e.touches ? e.touches[0] : e;
  const dx = p.clientX - cropState.startX; const dy = p.clientY - cropState.startY;
  cropState.offsetX = cropState.startOffsetX + dx;
  cropState.offsetY = cropState.startOffsetY + dy;
  applyCropTransform(false);
  if(e.cancelable) e.preventDefault();
}
function cropPointerUp(){
  cropState.dragging = false;
  $('cropStage').classList.remove('dragging');
}
function closeCropModal(){
  $('cropModalOverlay').hidden = true;
  cropState.file = null;
}
function confirmCrop(){
  const stage = $('cropStage'); const img = $('cropImage');
  const isLogo = cropState.kind === 'shopLogo';
  const rect = stage.getBoundingClientRect();
  const scale = cropState.baseScale * cropState.zoom;
  const sx = -cropState.offsetX / scale;
  const sy = -cropState.offsetY / scale;
  const sw = rect.width / scale;
  const sh = rect.height / scale;
  const canvas = document.createElement('canvas');
  if(isLogo){ canvas.width = 500; canvas.height = 500; } else { canvas.width = 1000; canvas.height = 750; }
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  // Encodage commun (cu-img.js) : WebP (~60-150 Ko) ; logos avec transparence conservée, photos sur fond sombre.
  if(!isLogo){ ctx.globalCompositeOperation = 'destination-over'; ctx.fillStyle = '#0d1210'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.globalCompositeOperation = 'source-over'; }
  window.CUImg.fromCanvas(canvas, cropState.file.name, isLogo ? { q:.9, alpha:true } : { q:.82 }).then(file => {
    if(!file) return;
    if(isLogo){
      pendingShopLogoFile = file;
      $('shopLogoPreviewName').textContent = T[LANG].photoReady;
      const preview = $('shopLogoPreviewImg');
      if(preview){ preview.src = URL.createObjectURL(pendingShopLogoFile); preview.hidden = false; }
      syncShopLogoDropzoneUI();
      updateShopLivePreview();
    } else if(cropState.kind === 'blueprint'){
      pendingBlueprintPhotoFile = file;
      $('blueprintPhotoPreviewName').textContent = T[LANG].photoReady;
      updateBlueprintLivePreview();
    } else {
      pendingListingPhotoFile = file;
      $('listingPhotoPreviewName').textContent = T[LANG].photoReady;
      updateListingLivePreview();
    }
    closeCropModal();
  });
}
(function initCropDrag(){
  const stage = $('cropStage');
  if(!stage) return;
  stage.addEventListener('pointerdown', cropPointerDown);
  window.addEventListener('pointermove', cropPointerMove);
  window.addEventListener('pointerup', cropPointerUp);
})();
async function createListing(){
  if(!session) return;
  const d = T[LANG];
  const item_name = $('listingItem').value.trim();
  const description = $('listingDescription').value.trim();
  const price = parseFloat($('listingPrice').value) || 0;
  const quantity = parseInt($('listingQty').value,10) || 1;
  const is_stock = true; // vente à l'unité uniquement
  if(!item_name || price <= 0){ alert('Erreur : renseigne un objet et un prix valide.'); return; }
  const category_id = parseInt($('listingCategory').value, 10) || null;
  if(!category_id || !ITEM_CATEGORY_BY_ID[category_id]){ alert(d.categoryRequired); $('listingCategory').focus(); return; }
  const tags = listingTagsArray();
  bootOverlayStart(d.bootLinesListing);
  if(editingListingId){
    const id = editingListingId;
    const { error } = await sb.from('marketplace_listings').update({ item_name, description, price, quantity, tags, is_stock, category_id }).eq('id', id);
    if(error){ await bootOverlayFinish(d.bootError+': '+error.message, true); return; }
    if(pendingListingPhotoFile){
      const ext = (pendingListingPhotoFile.name.split('.').pop() || 'jpg').toLowerCase();
      const path = `${session.user.id}/${id}.${ext}`;
      const { error: upErr } = await sb.storage.from('marketplace-photos').upload(path, pendingListingPhotoFile, { upsert:true, cacheControl:'31536000' });
      if(!upErr){
        const { data: urlData } = sb.storage.from('marketplace-photos').getPublicUrl(path);
        await sb.from('marketplace_listings').update({ photo_url: urlData.publicUrl + '?t=' + Date.now() }).eq('id', id);
      }
    }
    editingListingId = null;
    resetListingForm();
    await bootOverlayFinish(d.listingUpdated);
    routeApp();
    return;
  }
  const { data, error } = await sb.from('marketplace_listings').insert({ seller_id: session.user.id, item_name, description, price, quantity, tags, is_stock, category_id }).select().single();
  if(error){ await bootOverlayFinish(d.bootError+': '+error.message, true); return; }
  if(pendingListingPhotoFile){
    const ext = (pendingListingPhotoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${session.user.id}/${data.id}.${ext}`;
    const { error: upErr } = await sb.storage.from('marketplace-photos').upload(path, pendingListingPhotoFile, { upsert:true, cacheControl:'31536000' });
    if(!upErr){
      const { data: urlData } = sb.storage.from('marketplace-photos').getPublicUrl(path);
      await sb.from('marketplace_listings').update({ photo_url: urlData.publicUrl + '?t=' + Date.now() }).eq('id', data.id);
    }
  }
  notifyAllUsersOfNewListing(data.id, session.user.id);
  resetListingForm();
  trackEvent('listing_created'); myShopStateCache = null;
  await bootOverlayFinish(d.listingSaved);
  routeApp();
}
async function deleteListing(id){
  if(!await cuConfirm(T[LANG].confirmDeleteListing)) return;
  // Suppression "douce" : on marque l'annonce comme supprimée au lieu de la delete() en base, pour ne jamais
  // casser la contrainte de clé étrangère orders_listing_id_fkey quand une commande (même passée/terminée)
  // référence encore cette annonce. L'annonce disparaît de la marketplace mais reste consultable en historique.
  const { error } = await sb.from('marketplace_listings').update({ is_deleted: true }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadMyListings();
  refreshShopAllListingsFullIfOpen();
}

// --- APERÇU EN DIRECT (annonce marketplace / blueprint) ---------------------------------------------------
// Le nom de boutique n'est pas dans `profile` (il vit dans marketplace_shops) : on le récupère une fois par
// session et on le met en cache, pour que l'aperçu affiche "Vendu par <nom de la boutique>" exactement comme
// la vraie carte, au lieu du pseudo Discord du vendeur.
let previewShopName = null;
async function ensurePreviewShopName(){
  if(previewShopName !== null || !session) return;
  const { data } = await sb.from('marketplace_shops').select('shop_name').eq('id', session.user.id).maybeSingle();
  previewShopName = (data && data.shop_name) || '';
  updateListingLivePreview();
  updateBlueprintLivePreview();
}
function previewSellerMap(){
  return { [session.user.id]: { ...profile, shop_name: previewShopName || null } };
}
// Désactive tous les éléments cliquables de la carte d'aperçu (bouton "intéressé", lien vers la boutique...) :
// ce n'est pas une vraie annonce, un clic dessus planterait ou ouvrirait une page qui n'a pas de sens ici.
function disablePreviewCardInteractions(box){
  box.querySelectorAll('[onclick]').forEach(el => el.removeAttribute('onclick'));
}
// ===== Preview instantané : la card se construit en direct =====
// full = construction complète (ouverture du formulaire, premier objet saisi) ; sinon simple passage de scanner.
function previewFx(host, full, selector){
  if(!host) return;
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  host.classList.remove('pv-build','pv-tick');
  host.querySelectorAll(':scope > .pv-scan, :scope > .pv-outline').forEach(e => e.remove());
  host.querySelectorAll('.pv-el').forEach(e => e.classList.remove('pv-el'));
  if(reduce) return;
  clearTimeout(host.__pvT);
  void host.offsetWidth;
  host.classList.add('pv-fx', full ? 'pv-build' : 'pv-tick');
  if(full){
    const els = selector ? [...host.querySelectorAll(selector)] : (() => {
      const card = host.firstElementChild; if(!card) return [];
      return [...card.children].flatMap(c => [c, ...c.children]);
    })();
    els.forEach((el, i) => { el.style.setProperty('--pvi', i); el.classList.add('pv-el'); });
  }
  const sc = document.createElement('i'); sc.className = 'pv-scan'; host.appendChild(sc);
  const ou = document.createElement('i'); ou.className = 'pv-outline'; host.appendChild(ou);
  host.__pvT = setTimeout(() => {
    host.classList.remove('pv-build','pv-tick');
    host.querySelectorAll(':scope > .pv-scan, :scope > .pv-outline').forEach(e => e.remove());
    host.querySelectorAll('.pv-el').forEach(e => e.classList.remove('pv-el'));
  }, full ? 2600 : 900);
}
// Réaction à une saisie : pas plus d'un passage de scanner toutes les 700 ms pour rester discret.
function previewTick(host){
  if(!host) return;
  const now = performance.now();
  if(host.__pvLast && now - host.__pvLast < 700) return;
  host.__pvLast = now;
  if(host.classList.contains('pv-build')) return;
  previewFx(host, false);
}
function updateListingLivePreview(){
  const box = $('listingLivePreview'); if(!box || !session) return;
  const itemName = $('listingItem').value.trim();
  if(!itemName){ box.innerHTML = `<div class="mkt-live-preview-empty">${T[LANG].livePreviewEmptyHint}</div>`; box.dataset.had = ''; return; }
  const hadCard = box.dataset.had === '1'; box.dataset.had = '1';
  let photoUrl = null;
  if(pendingListingPhotoFile) photoUrl = URL.createObjectURL(pendingListingPhotoFile);
  else if(editingListingId){ const l = myListingsCache.find(x=>x.id===editingListingId); if(l) photoUrl = l.photo_url; }
  const fakeListing = {
    id:'preview', seller_id: session.user.id,
    item_name: itemName,
    description: $('listingDescription').value.trim(),
    price: parseFloat($('listingPrice').value) || 0,
    quantity: parseInt($('listingQty').value,10) || 1,
    is_stock: true,
    tags: listingTagsArray(),
    photo_url: photoUrl
  };
  box.innerHTML = mktCardHtml(fakeListing, previewSellerMap(), null);
  disablePreviewCardInteractions(box);
  if(hadCard) previewTick(box); else previewFx(box, true);
}
// --- BLUEPRINTS (catalogue de craft des vendeurs) ----------------------------------------------------------
// Bouton "JE SUIS INTÉRESSÉ(E)" d'un blueprint — extrait pour être réutilisé à l'identique sur la carte ET
// sur la page détail.
function blueprintContactBtnHtml(bp, canOrder, stopProp){
  const d = T[LANG];
  if(!session) return `<button type="button" class="tt-guest-btn" onclick="event.stopPropagation(); needLogin('buy')">${d.imInterested}</button>`;
  if(!canOrder) return '';
  return `<button type="button" class="mkt-interest-btn" data-blueprint-id="${bp.id}" data-seller-id="${bp.seller_id}" data-item-name="${encodeURIComponent(bp.item_name)}" data-price-turnkey="${bp.price_turnkey||''}" data-price-mats="${bp.price_client_mats||''}" onclick="${stopProp ? 'event.stopPropagation(); ' : ''}pixelSwoosh(this); openBlueprintContactModal(this)">
    <svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">
      <rect x="1" y="2" width="14" height="2"/><rect x="1" y="9" width="14" height="2"/><rect x="1" y="2" width="2" height="9"/><rect x="13" y="2" width="2" height="9"/>
      <rect x="4" y="5" width="2" height="2"/><rect x="7" y="5" width="2" height="2"/><rect x="10" y="5" width="2" height="2"/>
    </g></svg>
    ${d.imInterested}
  </button>`;
}
function blueprintCardHtml(bp, sellerMap, isOwner){
  const d = T[LANG];
  const seller = sellerMap ? sellerMap[bp.seller_id] : null;
  if(bp.id !== 'preview') listingDetailIndex[bp.id] = { type:'blueprint', data:bp, seller, isOwner };
  const acts = isOwner ? `<button type="button" class="btn-secondary" onclick="event.stopPropagation(); openEditBlueprint('${bp.id}')">${d.editListingBtn}</button>` +
    `<button type="button" class="btn-secondary is-danger" onclick="event.stopPropagation(); deleteBlueprint('${bp.id}')">${d.deleteListingBtn}</button>` : '';
  const prices = (bp.price_turnkey ? cardPriceHtml(bp.price_turnkey, '', d.ttReady) : '') + (bp.price_client_mats ? cardPriceHtml(bp.price_client_mats, '', d.ttYourMats) : '');
  return CUKit.card({ ...cardKind(bp.category_id, d.ttCrafted), cls:'is-link', attrs:` tabindex="0" onclick="openListingDetail('${bp.id}')"`,
    media: cardPhoto(bp.photo_url, bp.category_id), title: bp.item_name,
    body: prices + (bp.materials ? `<p class="ds-card-meta">${d.ttMats} ${escHtml(bp.materials)}</p>` : ''),
    by: seller && !isOwner ? cardByHtml(bp.seller_id, seller) : '', acts });
}

// --- PAGE DÉTAIL D'ANNONCE (marketplace / blueprint) --------------------------------------------------------
function sellerBoxHtml(sellerId, seller){
  const d = T[LANG];
  if(!sellerId) return '';
  const name = (seller && seller.shop_name) || (seller ? displayName(seller) : '—');
  return `<div class="courier-box" onclick="openSellerShop('${sellerId}')" title="${d.viewShopBtn}"><div class="courier-box-name">${d.mktByLbl} ${name}</div></div>`;
}
function openListingDetail(id){
  const entry = listingDetailIndex[id];
  if(!entry || id === 'preview') return;
  if(entry.type === 'blueprint') renderBlueprintDetailView(entry);
  else renderListingDetailView(entry);
}
function closeListingDetail(){ routeApp(); }
// ouvre la fiche d'une annonce / d'un blueprint même s'il n'est pas affiché sur la page (liens de l'overlay, notifications)
async function openListingById(id, type){
  if(!id) return;
  if(!listingDetailIndex[id]){
    const bp = type === 'blueprint';
    const { data } = await sb.from(bp ? 'blueprints' : 'marketplace_listings').select('*').eq('id', id).maybeSingle();
    if(!data) return;
    const [{ data: prof }, { data: shop }] = await Promise.all([
      sb.from('profiles').select('id,discord_username,rsi_handle').eq('id', data.seller_id).maybeSingle(),
      sb.from('marketplace_shops').select('id,shop_name,theme_color,location_system').eq('id', data.seller_id).maybeSingle()
    ]);
    const seller = { id:data.seller_id, ...(prof || {}), ...(shop || {}) };
    listingDetailIndex[id] = { type: bp ? 'blueprint' : 'listing', data, seller, isOwner: !!(session && session.user.id === data.seller_id) };
  }
  openListingDetail(id);
}
// Pub "livraison par coursier" sur la page détail d'une annonce marketplace : même style graphique
// (discret) que les encarts "devenir coursier/vendeur" du dashboard client (icône + titre + sous-titre),
// mais le contenu est propre à CETTE annonce — prix de commission calculé dynamiquement à partir du prix
// affiché. N'a pas de sens pour un blueprint (fabriqué à la commande, pas acheté en boutique), donc
// uniquement appelée depuis renderListingDetailView().
// Applique la couleur d'accent + la texture de la boutique du vendeur sur l'encadré qui entoure la photo
// de la page détail (mêmes réglages que sur sa page boutique). Un jeton (listingDetailTextureToken) évite
// qu'une réponse réseau en retard n'écrase l'encadré si le client a déjà ouvert une autre annonce entre-temps.
let listingDetailTextureToken = 0;
async function applyListingDetailShopTexture(sellerId){
  const myToken = ++listingDetailTextureToken;
  const frame = $('listingDetailPhotoFrame');
  if(!frame) return;
  const layer = frame.querySelector('.shop-texture-layer');
  frame.style.removeProperty('--accent');
  frame.style.removeProperty('--accent-dim');
  if(layer) setShopTextureLayerClass(layer, DEFAULT_SHOP_TEXTURE);
  if(!sellerId) return;
  const { data: shop } = await sb.from('marketplace_shops').select('theme_color,texture').eq('id', sellerId).maybeSingle();
  if(myToken !== listingDetailTextureToken) return; // une autre annonce a été ouverte entre-temps
  if(!shop) return;
  const hex = normalizeShopColor(shop.theme_color);
  frame.style.setProperty('--accent', hex);
  frame.style.setProperty('--accent-dim', hex + '55');
  if(layer) setShopTextureLayerClass(layer, shop.texture || DEFAULT_SHOP_TEXTURE);
}
function renderListingDetailDeliveryAd(l){
  const box = $('listingDetailDeliveryAd'); if(!box) return;
  const d = T[LANG];
  box.hidden = false;
  const gross = (l.price || 0) * (l.quantity || 1);
  const commission = computeCommission(gross);
  const adLogo = `
    <div class="logo-icon-wrap">
      <svg class="logo-anim-hero" viewBox="0 0 1260 750" role="img" aria-label="Couriers United"><use href="#cuLogoStatic"/></svg>
      <svg class="logo-star s1" viewBox="0 0 7 7" shape-rendering="crispEdges"><use href="#cuStar"/></svg>
      <svg class="logo-star s2" viewBox="0 0 7 7" shape-rendering="crispEdges"><use href="#cuStar"/></svg>
      <svg class="logo-star s3" viewBox="0 0 7 7" shape-rendering="crispEdges"><use href="#cuStar"/></svg>
    </div>`;
  box.innerHTML = `
    <div class="courier-ad-icon">${adLogo}</div>
    <div class="courier-ad-text"><strong>${d.deliveryAdTitle}</strong><p>${d.deliveryAdText.replace('{price}', fmt(commission))}</p></div>
  `;
}
// Fiche détail d'une annonce ou d'un blueprint : photo à gauche, achat à droite, puis description, déroulé
// d'un échange et autres annonces du même shop. Couleur du shop sur le bloc d'achat et la carte vendeur.
const LD_DELIV_ICON = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><g fill="currentColor"><rect x="1" y="4" width="9" height="7"/><rect x="10" y="6" width="3" height="5"/><rect x="13" y="8" width="2" height="3"/><rect x="3" y="11" width="2" height="2"/><rect x="11" y="11" width="2" height="2"/></g></svg>`;
function ldShell(entry, kind){
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-listing-detail').hidden = false;
  const pt = $('pageTitle'); if(pt) pt.hidden = true;
  window.scrollTo(0,0);
}
function ldBackLabel(kind){ const d = T[LANG]; return kind === 'bp' ? d.ldBackBp : d.ldBackMkt; }
function ldBack(kind){
  if(session){ currentView = 'client'; }
  clientTab = kind === 'bp' ? 'blueprints' : 'marketplace';
  routeApp();
}
function ldSellerHtml(sellerId, seller){
  const d = T[LANG];
  if(!sellerId) return '';
  const name = (seller && seller.shop_name) || (seller ? displayName(seller) : '—');
  const color = seller && /^#[0-9a-f]{6}$/i.test(seller.theme_color || '') ? seller.theme_color : '';
  const where = seller && seller.location_system ? d.ldBasedIn.replace('{s}', escHtml(seller.location_system)) : d.ldSoldBy;
  return `<button type="button" class="ld-seller"${color ? ` style="--c:${color}"` : ''} onclick="openSellerShop('${sellerId}')">
    <span class="ld-seller-logo" id="ldSellerLogo">${escHtml((name[0] || '?').toUpperCase())}</span>
    <span class="ld-seller-t"><small>${where}</small><b>${escHtml(name)}</b></span>
    <span class="ld-seller-go">${d.ldSeeShop}</span></button>`;
}
async function ldLoadSellerLogo(sellerId){
  const { data } = await sb.from('marketplace_shops').select('logo_url').eq('id', sellerId).maybeSingle();
  const el = $('ldSellerLogo');
  if(el && data && data.logo_url) el.innerHTML = `<img loading="lazy" decoding="async" src="${escHtml(data.logo_url)}" alt="">`;
}
function ldMoreHtml(items, render, title){
  if(!items.length) return '';
  return `<section class="ld-more"><h2>${title}</h2><div class="marketplace-grid">${items.map(render).join('')}</div></section>`;
}
function ldStepsHtml(kind){
  const d = T[LANG];
  const steps = kind === 'bp' ? [d.ldStepBp1, d.ldStepBp2, d.ldStepBp3] : [d.ldStep1, d.ldStep2, d.ldStep3];
  return `<ol class="ld-steps">${steps.map((t, i) => `<li><i>${i + 1}</i><span>${t}</span></li>`).join('')}</ol>`;
}
const LD_SHARE_ICON = '<svg viewBox="0 0 16 16" width="14" height="14" shape-rendering="crispEdges" aria-hidden="true"><g fill="currentColor"><rect x="11" y="1" width="4" height="4"/><rect x="1" y="6" width="4" height="4"/><rect x="11" y="11" width="4" height="4"/><rect x="5" y="5" width="2" height="2"/><rect x="7" y="4" width="2" height="2"/><rect x="9" y="3" width="2" height="2"/><rect x="5" y="9" width="2" height="2"/><rect x="7" y="10" width="2" height="2"/><rect x="9" y="11" width="2" height="2"/></g></svg>';
function ldSlug(n){ return String(n||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,80); }
async function ldShare(id){
  const e = listingDetailIndex[id]; if(!e) return;
  const d = T[LANG], x = e.data;
  const url = 'https://www.couriers-united.space/item/' + ldSlug(x.item_name) + '?utm_source=share&utm_medium=' + (e.type === 'blueprint' ? 'blueprint' : 'listing');
  const price = e.type === 'blueprint' ? (x.price_turnkey || x.price_client_mats) : x.price;
  const text = x.item_name + (price ? ' — ' + fmtNum(price) + ' aUEC' : '') + ' · Couriers United';
  trackEvent('share');
  if(navigator.share){ try{ await navigator.share({ title:x.item_name, text, url }); return; }catch(err){ if(err && err.name === 'AbortError') return; } }
  await bizCopyText(text + '\n' + url); toastShow(d.ldShareCopied);
}
function renderListingDetailView(entry){
  const d = T[LANG];
  const l = entry.data, seller = entry.seller;
  ldShell(entry, 'listing');
  const c = ITEM_CATEGORY_BY_ID[l.category_id];
  const color = seller && /^#[0-9a-f]{6}$/i.test(seller.theme_color || '') ? seller.theme_color : '';
  const sys = sysTagHtml(seller && seller.location_system);
  const photo = l.photo_url ? `<img loading="lazy" decoding="async" src="${l.photo_url}" alt="${escHtml(l.item_name)}">` : mktPlaceholderHtml(l.category_id);
  const own = session && session.user.id === l.seller_id;
  const qtyLine = l.is_stock ? d.ldStock.replace('{n}', l.quantity) : (l.quantity > 1 ? d.ldLot.replace('{n}', l.quantity) : d.ldSingle);
  const commission = computeCommission((l.price || 0) * (l.quantity || 1));
  const others = (marketplaceFeedCache || []).filter(x => x.seller_id === l.seller_id && x.id !== l.id).slice(0, 4);
  $('ldRoot').innerHTML = `
    <nav class="ld-crumbs"><button type="button" class="back" onclick="ldBack('listing')">‹ ${ldBackLabel('listing')}</button>${c ? `<span>${escHtml(categoryGroupLabel(c.group))}</span><span>›</span><span>${escHtml(c.name)}</span>` : ''}</nav>
    <div class="ld-main">
      <div class="ld-photo"><div class="ld-img">${photo}${listingTagsHtml(l.tags)}</div></div>
      <div class="ld-side">
        <div class="ld-kicker"><span>${d.ldOnSale}</span>${sys}</div>
        <h1 class="ld-title">${escHtml(l.item_name)}</h1>
        <div class="ld-buy"${color ? ` style="--c:${color}"` : ''}>
          <div><div class="ld-price"><b>${fmtNum(l.price)}</b><small>aUEC${l.is_stock ? ' ' + d.ttPerUnit : ''}</small></div><div class="ld-price-sub">${qtyLine}</div></div>
          ${own ? `<div class="ld-self">${d.ldOwn}</div>` : mktInterestBtnHtml(l, false)}
          <div class="ld-deliv">${LD_DELIV_ICON}<span>${d.ldDeliv.replace('{c}', `<b>${fmt(commission)}</b>`)}</span></div>
          <button type="button" class="ld-share" onclick="ldShare('${l.id}')">${LD_SHARE_ICON}<span>${d.ldShare}</span></button>
        </div>
        ${ldSellerHtml(l.seller_id, seller)}
      </div>
    </div>
    <div class="ld-info">
      <section class="ld-block"><h2>${d.ldDescT}</h2><div class="ld-desc${l.description ? '' : ' muted'}">${l.description ? escHtml(l.description) : d.detailNoDescription}</div></section>
      <section class="ld-block"><h2>${d.ldHowT}</h2>${ldStepsHtml('listing')}</section>
    </div>
    ${ldMoreHtml(others, x => mktCardHtml(x, marketplaceSellerMapCache || {}, null), d.ldMoreFrom.replace('{s}', escHtml((seller && seller.shop_name) || '')))}`;
  ldLoadSellerLogo(l.seller_id);
}
function renderBlueprintDetailView(entry){
  const d = T[LANG];
  const bp = entry.data, seller = entry.seller;
  ldShell(entry, 'bp');
  const c = ITEM_CATEGORY_BY_ID[bp.category_id];
  const color = seller && /^#[0-9a-f]{6}$/i.test(seller.theme_color || '') ? seller.theme_color : '';
  const sys = sysTagHtml(seller && seller.location_system);
  const photo = bp.photo_url ? `<img loading="lazy" decoding="async" src="${bp.photo_url}" alt="${escHtml(bp.item_name)}">` : mktPlaceholderHtml(bp.category_id);
  const own = session && session.user.id === bp.seller_id;
  const canOrder = !!(session && session.user.id !== bp.seller_id);
  const opts = [];
  if(bp.price_turnkey) opts.push(`<div class="ld-opt"><span><b>${d.ldOptReady}</b>${d.ldOptReadyS}</span><strong>${fmtNum(bp.price_turnkey)}</strong></div>`);
  if(bp.price_client_mats) opts.push(`<div class="ld-opt"><span><b>${d.ldOptMats}</b>${d.ldOptMatsS}</span><strong>${fmtNum(bp.price_client_mats)}</strong></div>`);
  const mats = (bp.materials || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);
  const others = (blueprintsFeedCache || []).filter(x => x.seller_id === bp.seller_id && x.id !== bp.id).slice(0, 4);
  $('ldRoot').innerHTML = `
    <nav class="ld-crumbs"><button type="button" class="back" onclick="ldBack('bp')">‹ ${ldBackLabel('bp')}</button>${c ? `<span>${escHtml(categoryGroupLabel(c.group))}</span><span>›</span><span>${escHtml(c.name)}</span>` : ''}</nav>
    <div class="ld-main">
      <div class="ld-photo bp"><div class="ld-img">${photo}</div></div>
      <div class="ld-side">
        <div class="ld-kicker"><span>${d.ldCrafted}</span>${sys}</div>
        <h1 class="ld-title">${escHtml(bp.item_name)}</h1>
        <div class="ld-buy"${color ? ` style="--c:${color}"` : ''}>
          <div class="ld-opts">${opts.join('') || `<div class="ld-opt"><span>${d.resourcePriceNone}</span></div>`}</div>
          ${own ? `<div class="ld-self">${d.ldOwnBp}</div>` : blueprintContactBtnHtml(bp, canOrder, false)}
          <button type="button" class="ld-share" onclick="ldShare('${bp.id}')">${LD_SHARE_ICON}<span>${d.ldShare}</span></button>
        </div>
        ${ldSellerHtml(bp.seller_id, seller)}
      </div>
    </div>
    <div class="ld-info">
      <section class="ld-block">
        ${mats.length ? `<h2>${d.ldMatsT}</h2><div class="ld-mats">${mats.map(m => `<span>${escHtml(m)}</span>`).join('')}</div><div style="height:22px"></div>` : ''}
        <h2>${d.ldDescT}</h2><div class="ld-desc${bp.description ? '' : ' muted'}">${bp.description ? escHtml(bp.description) : d.detailNoDescription}</div>
      </section>
      <section class="ld-block"><h2>${d.ldHowBpT}</h2>${ldStepsHtml('bp')}</section>
    </div>
    ${ldMoreHtml(others, x => blueprintCardHtml(x, blueprintsSellerMapCache || {}, false), d.ldMoreBpFrom.replace('{s}', escHtml((seller && seller.shop_name) || '')))}`;
  ldLoadSellerLogo(bp.seller_id);
}

function updateBlueprintLivePreview(){
  const box = $('blueprintLivePreview'); if(!box || !session) return;
  const itemName = $('blueprintItem').value.trim();
  if(!itemName){ box.innerHTML = `<div class="mkt-live-preview-empty">${T[LANG].livePreviewEmptyHint}</div>`; box.dataset.had = ''; return; }
  const hadCard = box.dataset.had === '1'; box.dataset.had = '1';
  let photoUrl = null;
  if(pendingBlueprintPhotoFile) photoUrl = URL.createObjectURL(pendingBlueprintPhotoFile);
  else if(editingBlueprintId){ const bp = myBlueprintsCache.find(x=>x.id===editingBlueprintId); if(bp) photoUrl = bp.photo_url; }
  const fakeBp = {
    id:'preview', seller_id: session.user.id,
    item_name: itemName,
    description: $('blueprintDescription').value.trim(),
    materials: $('blueprintMaterials').value.trim(),
    price_turnkey: parseFloat($('blueprintPriceTurnkey').value) || 0,
    price_client_mats: parseFloat($('blueprintPriceClientMats').value) || 0,
    photo_url: photoUrl
  };
  box.innerHTML = blueprintCardHtml(fakeBp, previewSellerMap(), false);
  disablePreviewCardInteractions(box);
  if(hadCard) previewTick(box); else previewFx(box, true);
}
let pendingBlueprintPhotoFile = null;
let editingBlueprintId = null;
let myBlueprintsCache = [];
function resetBlueprintForm(){
  $('blueprintItem').value=''; $('blueprintCategory').value=''; $('blueprintDescription').value=''; $('blueprintMaterials').value=''; $('blueprintPriceTurnkey').value=''; $('blueprintPriceClientMats').value='';
  $('blueprintPhotoInput').value=''; $('blueprintPhotoPreviewName').textContent='';
  pendingBlueprintPhotoFile = null;
}
function openEditBlueprint(id){
  const bp = myBlueprintsCache.find(x => x.id === id);
  if(!bp) return;
  const d = T[LANG];
  editingBlueprintId = id;
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-seller-create-blueprint').hidden = false;
  sellerFunnel('blueprint');
  $('blueprintItem').value = bp.item_name;
  $('blueprintCategory').value = bp.category_id ? String(bp.category_id) : '';
  $('blueprintDescription').value = bp.description || '';
  $('blueprintMaterials').value = bp.materials || '';
  $('blueprintPriceTurnkey').value = bp.price_turnkey || '';
  $('blueprintPriceClientMats').value = bp.price_client_mats || '';
  pendingBlueprintPhotoFile = null;
  $('blueprintPhotoInput').value = '';
  $('blueprintPhotoPreviewName').textContent = bp.photo_url ? d.listingPhotoKeepNote : '';
  const titleEl = $('blueprintFormTitle');
  if(titleEl){ titleEl.dataset.i18n = 'editBlueprintTitle'; titleEl.textContent = d.editBlueprintTitle; }
  const btnEl = $('blueprintSubmitLabel');
  if(btnEl){ btnEl.dataset.i18n = 'saveBlueprintBtn'; btnEl.textContent = d.saveBlueprintBtn; }
  ensurePreviewShopName();
  { const b = $('blueprintLivePreview'); if(b) b.dataset.had = ''; }
  updateBlueprintLivePreview();
}
async function createBlueprint(){
  if(!session) return;
  const d = T[LANG];
  const item_name = $('blueprintItem').value.trim();
  const description = $('blueprintDescription').value.trim();
  const materials = $('blueprintMaterials').value.trim();
  const price_turnkey = parseFloat($('blueprintPriceTurnkey').value) || 0;
  const price_client_mats = parseFloat($('blueprintPriceClientMats').value) || 0;
  if(!item_name || !materials || (price_turnkey <= 0 && price_client_mats <= 0)){
    alert('Erreur : renseigne un objet, les ressources nécessaires et au moins un prix.');
    return;
  }
  const category_id = parseInt($('blueprintCategory').value, 10) || null;
  if(!category_id || !ITEM_CATEGORY_BY_ID[category_id]){ alert(d.categoryRequired); $('blueprintCategory').focus(); return; }
  const payload = { item_name, category_id, description: description || null, materials, price_turnkey: price_turnkey || null, price_client_mats: price_client_mats || null };
  bootOverlayStart(d.bootLinesBlueprint);
  if(editingBlueprintId){
    const id = editingBlueprintId;
    const { error } = await sb.from('blueprints').update(payload).eq('id', id);
    if(error){ await bootOverlayFinish(d.bootError+': '+error.message, true); return; }
    if(pendingBlueprintPhotoFile){
      const ext = (pendingBlueprintPhotoFile.name.split('.').pop() || 'jpg').toLowerCase();
      // Le dossier de 1er niveau doit rester l'id du vendeur (pas "blueprints/...") pour matcher la policy
      // RLS du bucket "marketplace-photos", qui vérifie (storage.foldername(name))[1] = auth.uid().
      const path = `${session.user.id}/blueprints/${id}.${ext}`;
      const { error: upErr } = await sb.storage.from('marketplace-photos').upload(path, pendingBlueprintPhotoFile, { upsert:true, cacheControl:'31536000' });
      if(!upErr){
        const { data: urlData } = sb.storage.from('marketplace-photos').getPublicUrl(path);
        await sb.from('blueprints').update({ photo_url: urlData.publicUrl + '?t=' + Date.now() }).eq('id', id);
      }
    }
    editingBlueprintId = null;
    resetBlueprintForm();
    await bootOverlayFinish(d.blueprintUpdated);
    routeApp();
    return;
  }
  const { data, error } = await sb.from('blueprints').insert({ seller_id: session.user.id, ...payload }).select().single();
  if(error){ await bootOverlayFinish(d.bootError+': '+error.message, true); return; }
  if(pendingBlueprintPhotoFile){
    const ext = (pendingBlueprintPhotoFile.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${session.user.id}/blueprints/${data.id}.${ext}`;
    const { error: upErr } = await sb.storage.from('marketplace-photos').upload(path, pendingBlueprintPhotoFile, { upsert:true, cacheControl:'31536000' });
    if(!upErr){
      const { data: urlData } = sb.storage.from('marketplace-photos').getPublicUrl(path);
      await sb.from('blueprints').update({ photo_url: urlData.publicUrl + '?t=' + Date.now() }).eq('id', data.id);
    }
  }
  resetBlueprintForm();
  trackEvent('blueprint_created'); myShopStateCache = null;
  await bootOverlayFinish(d.blueprintSaved);
  routeApp();
}
async function deleteBlueprint(id){
  if(!await cuConfirm(T[LANG].confirmDeleteBlueprint)) return;
  const { error } = await sb.from('blueprints').update({ is_deleted: true }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  // Même logique que deleteListing : on recharge la page boutique courante (déjà sur la sienne puisque seul
  // le propriétaire voit ce bouton), ce qui rafraîchit la grille "Blueprints" avec les données à jour.
  if(session) openSellerShop(session.user.id);
}
// Contacter un crafter pour commander un blueprint : un seul bouton "Je suis intéressé(e)" ouvre une
// modale avec un message éditable, et les deux boutons de mode DANS la modale créent une VRAIE demande
// structurée (table blueprint_requests), exactement comme une inquiry marketplace ou une offre sur un
// objet recherché — avec un statut (pending/accepted/rejected/completed) que le vendeur peut faire
// évoluer via des boutons Accepter/Refuser/Marquer terminé dans le fil de messagerie
// (voir blueprintRequestThreadItemHtml). Avant cette version, le "message" n'était qu'un texte de chat
// normal encodant un récap invisible (marqueur BP_REQ_MARK) : rien n'était stocké de façon exploitable,
// d'où l'absence totale de bouton Accepter/Refuser signalée par le vendeur. BP_REQ_MARK/
// parseBpRequestContent/bpRequestRecapHtml sont conservés uniquement pour continuer à afficher
// correctement les anciens messages envoyés avant cette migration.
let bpContactModalSellerId = null;
let bpContactModalBlueprintId = null;
let bpContactModalItemName = '';
let bpContactModalPriceTurnkey = 0;
let bpContactModalPriceMats = 0;
const BP_REQ_MARK = '§BPREQ§';
function openBlueprintContactModal(btn){
  if(!session) return;
  const d = T[LANG];
  bpContactModalSellerId = btn.dataset.sellerId;
  bpContactModalBlueprintId = btn.dataset.blueprintId;
  bpContactModalItemName = decodeURIComponent(btn.dataset.itemName);
  bpContactModalPriceTurnkey = parseFloat(btn.dataset.priceTurnkey) || 0;
  bpContactModalPriceMats = parseFloat(btn.dataset.priceMats) || 0;
  $('bpContactModalTitle').textContent = bpContactModalItemName;
  $('bpContactModalMsg').value = '';
  const turnkeyBtn = $('bpContactModalTurnkeyBtn');
  turnkeyBtn.textContent = d.bpContactTurnkeyBtn;
  turnkeyBtn.hidden = !bpContactModalPriceTurnkey;
  const matsBtn = $('bpContactModalMatsBtn');
  matsBtn.textContent = d.bpContactMatsBtn;
  matsBtn.hidden = !bpContactModalPriceMats;
  $('bpContactModalOverlay').hidden = false;
}
function closeBlueprintContactModal(){
  $('bpContactModalOverlay').hidden = true;
  bpContactModalSellerId = null;
  bpContactModalBlueprintId = null;
}
async function sendBlueprintContactMsg(mode){
  if(!session || !bpContactModalSellerId || !bpContactModalBlueprintId) return;
  const d = T[LANG];
  const template = mode === 'turnkey' ? d.bpContactPrefillTurnkey : d.bpContactPrefillMats;
  const typed = $('bpContactModalMsg').value.trim();
  const message = typed || template.replace('{item}', bpContactModalItemName);
  const price = mode === 'turnkey' ? bpContactModalPriceTurnkey : bpContactModalPriceMats;
  const sellerId = bpContactModalSellerId;
  const { data: newReq, error } = await sb.from('blueprint_requests').insert({
    blueprint_id: bpContactModalBlueprintId, seller_id: sellerId, buyer_id: session.user.id,
    mode, price: price || null, message: message || null, status: 'pending'
  }).select('id').single();
  closeBlueprintContactModal();
  if(error){ alert('Erreur : '+error.message); return; }
  pushNotification(sellerId, 'seller_blueprint_request', newReq ? newReq.id : null);
  toastShow(d.bpMsgSent);
  openMsgThreadForNewRequest(sellerId);
}
// Détecte le marqueur BP_REQ_MARK en tête d'un ANCIEN message de chat (avant la migration vers la table
// blueprint_requests) et en extrait le récap structuré {item, mode, price} ainsi que le texte libre qui le
// suit, pour chatBubbleHtml. Retourne null si le message est un message de chat normal.
function parseBpRequestContent(content){
  if(!content || !content.startsWith(BP_REQ_MARK)) return null;
  const closeIdx = content.indexOf(BP_REQ_MARK, BP_REQ_MARK.length);
  if(closeIdx === -1) return null;
  try{
    const recap = JSON.parse(content.slice(BP_REQ_MARK.length, closeIdx));
    const rest = content.slice(closeIdx + BP_REQ_MARK.length).replace(/^\n/, '');
    return { recap, rest };
  }catch(e){ return null; }
}
function bpRequestRecapHtml(recap){
  const d = T[LANG];
  const modeLabel = recap.mode === 'turnkey' ? d.bpTurnkeyLbl : d.bpClientMatsLbl;
  return `
    <div class="bp-request-recap">
      <div class="bp-request-recap-title">${d.bpRequestRecapTitle}</div>
      <div class="bp-request-recap-item">${escapeHtml(recap.item)}</div>
      <div class="bp-request-recap-row"><span>${modeLabel}</span>${recap.price ? `<strong>${fmt(recap.price)}</strong>` : ''}</div>
    </div>`;
}
let myListingsCache = [];
let myListingsOrderMap = {};
// Rafraîchit les données ET la grille "Objets en vente" de la page boutique quand c'est la sienne (qui
// sert à la fois de vitrine publique et de dashboard de gestion — il n'y a plus de page séparée).
async function loadMyListings(){
  if(!session) return;
  const { data, error } = await sb.from('marketplace_listings').select('*').eq('seller_id', session.user.id).eq('is_deleted', false).order('created_at',{ascending:false});
  if(error) return;
  myListingsCache = data || [];
  myListingsOrderMap = {};
  const listingIds = myListingsCache.map(l=>l.id);
  if(listingIds.length){
    const { data: activeOrders } = await sb.from('orders').select('*').eq('order_type','marketplace').eq('seller_id', session.user.id).in('listing_id', listingIds);
    (activeOrders||[]).filter(o => !['delivered','cancelled'].includes(o.status)).forEach(o => { myListingsOrderMap[o.listing_id] = o; });
  }
  if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden){
    const d = T[LANG];
    const box = $('shopListingsGrid');
    const cap = shopGridCap('listings');
    if(box) box.innerHTML = myListingsCache.length ? myListingsCache.slice(0,cap).map(l => myListingCardHtml(l)).join('') : `<p class="muted">${d.shopPageEmpty}</p>`;
    const moreBtn = $('shopListingsViewMoreBtn');
    if(moreBtn) moreBtn.hidden = myListingsCache.length <= cap;
  }
}
function refreshShopAllListingsFullIfOpen(){
  const fullBox = $('shopListingsGridFull');
  if(fullBox && !$('view-shop-all-listings').hidden){
    const d = T[LANG];
    fullBox.innerHTML = myListingsCache.length ? myListingsCache.map(l => myListingCardHtml(l)).join('') : `<p class="muted">${d.shopPageEmpty}</p>`;
  }
}
// Carte "annonce" pour la grille de gestion du vendeur (même look que la grille marketplace publique,
// mais avec les actions de gestion : demander une livraison, supprimer, ou annuler la livraison en cours.
function myListingCardHtml(l){
  const d = T[LANG];
  const o = myListingsOrderMap[l.id];
  const st = o && d.statusLabels && d.statusLabels[o.status] ? CUKit.tag(escHtml(d.statusLabels[o.status]), o.status === 'delivered' ? 'ok' : 'warn') : '';
  const acts = o
    ? `<button type="button" class="btn-cancel" onclick="sellerCancelDelivery('${o.id}','${o.status}')">${ICON_CLOSE}<span>${d.cancelBtn}</span></button>`
    : `<button type="button" class="btn-secondary" onclick="openEditListing('${l.id}')">${d.editListingBtn}</button><button type="button" class="btn-secondary is-danger" onclick="deleteListing('${l.id}')">${d.deleteListingBtn}</button>`;
  const price = l.is_stock ? cardPriceHtml(l.price, d.ttPerUnit, `${d.stockLbl} ${l.quantity}`) : cardPriceHtml(l.price, '', l.quantity > 1 ? '×' + l.quantity : '');
  return CUKit.card({ ...cardKind(l.category_id), el:'div', attrs:` data-listing="${l.id}"`, side: st,
    media: cardPhoto(l.photo_url, l.category_id), tags: listingTagList(l.tags), title: l.item_name, body: price, acts });
}
async function sellerCancelDelivery(orderId, currentStatus){
  if(!await cuConfirm(T[LANG].confirmCancel)) return;
  let error;
  if(currentStatus === 'pending'){
    ({ error } = await sb.from('orders').delete().eq('id', orderId).eq('status','pending'));
  } else {
    ({ error } = await sb.from('orders').update({ status:'cancelled', updated_at: new Date().toISOString() }).eq('id', orderId));
  }
  if(error){ alert('Erreur : '+error.message); return; }
  sweep();
  await loadMyListings();
  refreshShopAllListingsFullIfOpen();
}

function toggleInquiryDeliveryForm(id){
  const form = $('idform-'+id); if(!form) return;
  form.hidden = !form.hidden;
  if(!form.hidden) setTimeout(() => form.scrollIntoView({ behavior:'smooth', block:'end' }), 60);
}
function toggleCounterForm(id){
  const f = $('cform-'+id); if(!f) return;
  f.hidden = !f.hidden;
}
async function sendCounter(id){
  const input = $('cprice-'+id);
  const val = parseFloat(input.value);
  if(isNaN(val) || val <= 0){ alert('Erreur : prix invalide.'); return; }
  await counterInquiry(id, val);
}
async function acceptInquiry(id){
  const { data: inquiry, error: iErr } = await sb.from('marketplace_inquiries').select('*').eq('id', id).single();
  if(iErr || !inquiry){ alert('Erreur : demande introuvable.'); return; }
  const updates = { status:'accepted', updated_at: new Date().toISOString() };
  if(inquiry.requested_qty != null){
    const { data: listing } = await sb.from('marketplace_listings').select('*').eq('id', inquiry.listing_id).maybeSingle();
    if(!listing){ alert(T[LANG].stockTooLowAlert); return; }
    if(inquiry.requested_qty > listing.quantity){ alert(T[LANG].stockTooLowAlert); return; }
    updates.snap_item_name = listing.item_name;
    updates.snap_price = listing.price;
    updates.snap_qty = inquiry.requested_qty;
    const newQty = listing.quantity - inquiry.requested_qty;
    if(newQty > 0){
      await sb.from('marketplace_listings').update({ quantity: newQty }).eq('id', listing.id);
    } else {
      // Stock épuisé : on refuse les autres demandes encore en attente sur cette annonce, puis on la retire.
      await sb.from('marketplace_inquiries').update({ status:'rejected', updated_at: new Date().toISOString() })
        .eq('listing_id', listing.id).neq('id', id).in('status', ['pending','countered']);
      await sb.from('marketplace_listings').update({ is_deleted: true }).eq('id', listing.id);
    }
  }
  const { data, error } = await sb.from('marketplace_inquiries').update(updates).eq('id', id).select('buyer_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.buyer_id, 'client_marketplace', id);
  sweep(); msgRefreshAfterAction(); loadMyListings();
}
async function rejectInquiry(id){
  const { data, error } = await sb.from('marketplace_inquiries').update({ status:'rejected', updated_at: new Date().toISOString() }).eq('id', id).select('buyer_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.buyer_id, 'client_marketplace', id);
  sweep(); msgRefreshAfterAction();
}
async function counterInquiry(id, price){
  const { data, error } = await sb.from('marketplace_inquiries').update({ status:'countered', counter_price: price, updated_at: new Date().toISOString() }).eq('id', id).select('buyer_id').single();
  if(error){ alert('Erreur : '+error.message); return; }
  if(data) pushNotification(data.buyer_id, 'client_marketplace', id);
  sweep(); msgRefreshAfterAction();
}
async function markPickedUp(id){
  const { data: inquiry, error: iErr } = await sb.from('marketplace_inquiries').select('*').eq('id', id).single();
  if(iErr || !inquiry){ alert('Erreur : demande introuvable.'); return; }
  const { error } = await sb.rpc('complete_marketplace_inquiry', { p_inquiry_id: id });
  if(error){ alert('Erreur : '+error.message); return; }
  const other = session.user.id === inquiry.seller_id ? inquiry.buyer_id : inquiry.seller_id;
  if(other) pushNotification(other, 'client_marketplace', id);
  sweep(); msgRefreshAfterAction(); loadMyListings();
  if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden){
    checkAndRenderSellerAchievements('shopAchvCard');
  }
  fetchSellerShopStats(session.user.id).then(stats => {
    if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden) renderShopStats($('shopStatsCard'), stats);
    if($('shopStatsProfileCard')) renderShopStats($('shopStatsProfileCard'), stats);
  });
}
async function requestInquiryDelivery(id){
  if(!session) return;
  const d = T[LANG];
  const { data: inquiry, error: iErr } = await sb.from('marketplace_inquiries').select('*').eq('id', id).single();
  if(iErr || !inquiry){ alert('Erreur : demande introuvable.'); return; }
  const { data: listing } = await sb.from('marketplace_listings').select('*').eq('id', inquiry.listing_id).maybeSingle();
  // Pour une vente au stock, l'annonce peut déjà avoir été retirée (stock épuisé) au moment de l'acceptation :
  // on retombe alors sur les infos figées (snap_*) enregistrées sur la demande à ce moment-là.
  const itemName = listing ? listing.item_name : inquiry.snap_item_name;
  const qty = inquiry.requested_qty != null ? inquiry.requested_qty : (listing ? listing.quantity : (inquiry.snap_qty || 1));
  if(!itemName){ alert('Erreur : objet introuvable.'); return; }
  const sysEl = $('idsys-'+id), locEl = $('idloc-'+id), buyerEl = $('idbuyer-'+id);
  const system = sysEl ? sysEl.value : 'Stanton';
  const location = locEl ? locEl.value.trim() : '';
  const buyerHandleInput = buyerEl ? buyerEl.value.trim() : '';
  const unitPrice = inquiry.snap_price != null ? Number(inquiry.snap_price) : (inquiry.offer_price != null ? Number(inquiry.offer_price) : (listing ? Number(listing.price) : 0));
  const gross = unitPrice * qty;
  const commission = computeCommission(gross);
  const total = gross + commission;
  const payload = {
    order_type: 'marketplace',
    client_id: inquiry.buyer_id,
    seller_id: session.user.id,
    listing_id: listing ? listing.id : null,
    buyer_handle: buyerHandleInput || null,
    destination_system: system,
    exact_location: location,
    items: [{ name: itemName, price: unitPrice, qty: qty }],
    gross_price: gross, commission, total_price: total,
    status: 'pending'
  };
  const { data: order, error } = await sb.from('orders').insert(payload).select().single();
  if(error){ alert('Erreur : '+error.message); return; }
  await sb.from('marketplace_inquiries').update({
    order_id: order.id, updated_at: new Date().toISOString(), delivery_method: 'courier',
    snap_item_name: itemName, snap_price: unitPrice, snap_qty: qty
  }).eq('id', id);
  notifyAllCouriers(order.id);
  sweep();
  toastShow(d.deliveryRequested);
  msgRefreshAfterAction();
}

// --- BOUTIQUE PUBLIQUE D'UN VENDEUR ---
function visitorResourceRequestCardHtml(r){ return wantedCardHtml(r, { acts: wantedProposeBtn(r) }); }
let shopListingsCache = [];
let shopBlueprintsCache = [];
// Nombre de cards affichées dans les encadrés "aperçu" de la boutique (objets en vente / blueprints), pour
// que ça tienne toujours sur une seule ligne : 2 colonnes en mobile (cf. breakpoint 640px du .marketplace-grid),
// jusqu'à 4 en desktop. Le surplus est accessible via le bouton "VOIR PLUS →".
function shopGridCap(kind){ return swCap(kind || 'listings'); }
let shopResourceRequestsCache = [];
let shopSellerMapCache = {};
async function openSellerShop(sellerId){
  { const nb = $('sellerNudgeCard'); if(nb && (!session || sellerId !== session.user.id)) nb.hidden = true; }
  if(!sellerId) return;
  memoReset();
  shopViewingSellerId = sellerId;
  const isOwner = !!(session && session.user.id === sellerId);
  hideAllViews();
  { const _pt = $('pageTitle'); if(isOwner){ _pt.textContent = T[LANG].titleSeller; _pt.hidden = false; } else _pt.hidden = true; }
  // hideAllViews() ne touche pas aux boutons CRÉER de la topbar (ce ne sont pas des "vues") : sans ça, le
  // bouton CRÉER du client (visible sur l'onglet client) restait affiché en plus de celui du vendeur quand
  // on ouvrait sa propre boutique depuis le leaderboard/une carte marketplace sans repasser par routeApp().
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = !isOwner;
  $('view-seller-shop').hidden = false;
  $('sellerBlocked').hidden = true;
  $('shopMainContent').hidden = false;
  const d = T[LANG];
  const shopEl = $('view-seller-shop');
  $('shopHeroIcon').innerHTML = roleAnimSvg('seller', 100);
  $('shopStatsCard').innerHTML = '';
  $('shopAchvCard').hidden = true;
  // Le bouton RETOUR n'a aucun sens sur sa propre boutique : routeApp() le ramène simplement sur le même
  // onglet "vendeur", donc sur la même page. On ne le garde que pour visiter la boutique d'un autre joueur.
  const backBtn = $('shopBackBtn'); if(backBtn) backBtn.hidden = isOwner;
  const editBtn = $('shopEditGearBtn'); if(editBtn) editBtn.hidden = !isOwner;
  const addResourceBtn = $('shopAddResourceBtn'); if(addResourceBtn) addResourceBtn.hidden = !isOwner;
  const descEl = $('shopDescription');
  if(descEl) descEl.hidden = true;
  // Propriétaire : on récupère TOUTES ses annonces/demandes (y compris fermées) pour qu'il puisse les gérer ;
  // visiteur : seulement ce qui est publiquement à vendre/recherché.
  const listingsQuery = sb.from('marketplace_listings').select('*').eq('seller_id', sellerId).eq('is_deleted', false).order('created_at',{ascending:false});
  const resourceQuery = isOwner
    ? sb.from('resource_requests').select('*').eq('seller_id', sellerId).order('created_at',{ascending:false})
    : sb.from('resource_requests').select('*').eq('seller_id', sellerId).eq('status','open').order('created_at',{ascending:false});
  const blueprintQuery = sb.from('blueprints').select('*').eq('seller_id', sellerId).eq('is_deleted', false).order('created_at',{ascending:false});
  const [{ data: shop }, { data: p }, { data: listings }, { data: resourceRequests }, { data: blueprints }] = await Promise.all([
    sb.from('marketplace_shops').select('*').eq('id', sellerId).maybeSingle(),
    sb.from('profiles').select('*').eq('id', sellerId).single(),
    listingsQuery,
    resourceQuery,
    blueprintQuery
  ]);
  let activeOrdersByListing = {};
  if(isOwner && (listings||[]).length){
    const { data: activeOrders } = await sb.from('orders').select('*').eq('order_type','marketplace').eq('seller_id', sellerId).in('listing_id', (listings||[]).map(l=>l.id));
    (activeOrders||[]).filter(o => !['delivered','cancelled'].includes(o.status)).forEach(o => { activeOrdersByListing[o.listing_id] = o; });
  }
  myListingsOrderMap = activeOrdersByListing;
  shopLayoutInit(shop, isOwner);
  sotdBadgeUpdate(shop && shop.id);
  if(shop?.logo_url) $('shopHeroIcon').innerHTML = `<img loading="lazy" decoding="async" class="shop-hero-logo-img" src="${shop.logo_url}" alt="">`;
  const shopColorHex = normalizeShopColor(shop && shop.theme_color);
  shopEl.style.setProperty('--accent', shopColorHex);
  shopEl.style.setProperty('--accent-dim', shopColorHex + '55');
  applyShopFrame($('shopHeaderCard'), shop && shop.frame);
  const headerTexLayer = document.querySelector('#shopHeaderCard .shop-texture-layer');
  setShopTextureLayerClass(headerTexLayer, (shop && shop.texture) || DEFAULT_SHOP_TEXTURE);
  $('shopPageTitle').textContent = (shop && shop.shop_name) || (p ? displayName(p) : '—');
  const locTag = $('shopLocTag');
  if(locTag){
    if(shop && shop.location_system){
      locTag.innerHTML = SHOP_LOC_PIN_ICON + (shop.location_name ? `${shop.location_name} · ${shop.location_system}` : shop.location_system);
      locTag.hidden = false;
    } else {
      locTag.hidden = true;
    }
  }
  $('shopOwnerName').textContent = '▸ ' + (p ? displayName(p) : '—');
  renderShopStatus(p, isOwner);
  if(descEl && shop?.description){ descEl.textContent = shop.description; descEl.hidden = false; }
  const grid = $('shopListingsGrid');
  const resGrid = $('shopResourceRequestsGrid');
  const listingsMoreBtn = $('shopListingsViewMoreBtn');
  const resMoreBtn = $('shopResourcesViewMoreBtn');
  const bpSection = $('shopBlueprintsSection');
  if(!shop){
    grid.innerHTML = `<p class="muted">${isOwner ? d.noShopYetOwner : d.noShopYet}</p>`;
    resGrid.innerHTML = '';
    if(listingsMoreBtn) listingsMoreBtn.hidden = true;
    if(resMoreBtn) resMoreBtn.hidden = true;
    if(bpSection) bpSection.hidden = true;
    shopStatsCtx = null;
    renderShopStrip(0, 0, 0);
    loadShopUpvotes(sellerId, isOwner);
    return;
  }
  const [stats, unlockedSet] = await Promise.all([fetchSellerShopStats(sellerId), fetchUnlockedSellerAchievements(sellerId)]);
  renderShopStats($('shopStatsCard'), stats);
  renderSellerAchievements(unlockedSet, stats, 'shopAchvCard');
  if(isOwner) checkAndRenderSellerAchievements('shopAchvCard');

  const listingCardFn = isOwner ? myListingCardHtml : (l => mktCardHtml(l, shopSellerMapCache));
  if(isOwner) myListingsCache = listings || []; else shopListingsCache = listings || [];
  shopSellerMapCache = { [sellerId]: { ...p, shop_name: (shop && shop.shop_name) || null } };
  const listingsForGrid = isOwner ? myListingsCache : shopListingsCache;
  const gridCap = shopGridCap('listings'), bpCap = shopGridCap('blueprints'), rqCap = shopGridCap('requests');
  if(!listingsForGrid.length){ grid.innerHTML = `<p class="muted">${d.shopPageEmpty}</p>`; }
  else grid.innerHTML = listingsForGrid.slice(0,gridCap).map(listingCardFn).join('');
  if(listingsMoreBtn) listingsMoreBtn.hidden = listingsForGrid.length <= gridCap;

  shopResourceRequestsCache = resourceRequests || [];
  if(isOwner) myResourceRequestsCache = shopResourceRequestsCache;
  const resCardFn = isOwner ? ownResourceRequestCardHtml : visitorResourceRequestCardHtml;
  if(!shopResourceRequestsCache.length){ resGrid.innerHTML = `<p class="muted">${d.noResourceRequests}</p>`; }
  else resGrid.innerHTML = shopResourceRequestsCache.slice(0,rqCap).map(r => resCardFn(r)).join('');
  if(resMoreBtn) resMoreBtn.hidden = shopResourceRequestsCache.length <= rqCap;

  // Section "Blueprints disponibles au craft" : visible dès que le vendeur en a publié au moins un, ou
  // tout le temps pour le propriétaire (pour qu'il voie le bouton "+ Ajouter" même quand c'est encore vide).
  const bpGrid = $('shopBlueprintsGrid');
  const bpMoreBtn = $('shopBlueprintsViewMoreBtn');
  if(isOwner) myBlueprintsCache = blueprints || []; else shopBlueprintsCache = blueprints || [];
  const bpList = isOwner ? myBlueprintsCache : shopBlueprintsCache;
  if(bpSection) bpSection.hidden = !isOwner && bpList.length === 0;
  if(bpGrid){
    bpGrid.innerHTML = bpList.length
      ? bpList.slice(0,bpCap).map(bp => blueprintCardHtml(bp, shopSellerMapCache, isOwner)).join('')
      : `<p class="muted">${d.noBlueprintsOwn}</p>`;
  }
  if(bpMoreBtn) bpMoreBtn.hidden = bpList.length <= bpCap;
  renderShopGrids();
  shopStatsCtx = { stats, listings: listingsForGrid, bps: bpList, requests: shopResourceRequestsCache, unlocked: unlockedSet, shop };
  renderShopStrip((stats && stats.salesCount) || 0, listingsForGrid.length, bpList.length);

  loadShopUpvotes(sellerId, isOwner, stats ? stats.upvoteCount : undefined);
}

// ===== Statut joueur =====
const STATUS_COLORS = ['#3dff7a','#ffb020','#ff4d4d','#4da3ff','#a56bff','#ffffff'];
let statusDraftColor = '';
let statusViewingIsOwner = false;
function validStatusColor(c){ return (typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c)) ? c : ''; }
function renderShopStatus(p, isOwner){
  const wrap = $('shopStatusWrap'), pill = $('shopStatusPill'); if(!wrap || !pill) return;
  const d = T[LANG];
  statusViewingIsOwner = !!isOwner;
  const txt = ((p && p.status_text) || '').trim();
  const col = validStatusColor(p && p.status_color);
  closeStatusEditor();
  if(!txt && !isOwner){ wrap.hidden = true; return; }
  wrap.hidden = false;
  pill.className = 'status-pill' + (isOwner ? ' editable' : '') + (txt ? '' : ' empty');
  pill.style.setProperty('--st-col', col || 'var(--border)');
  pill.disabled = false; pill.style.pointerEvents = isOwner ? '' : 'none';
  pill.textContent = '';
  if(txt){
    const dot = document.createElement('span'); dot.className = 'status-dot' + (col ? '' : ' none'); pill.appendChild(dot);
    const t = document.createElement('span'); t.className = 'status-txt'; t.textContent = txt; pill.appendChild(t);
    if(isOwner){ const pen = document.createElement('span'); pen.className = 'status-pen'; pen.textContent = '✎'; pill.appendChild(pen); }
  } else {
    pill.textContent = d.statusSet;
  }
  pill.dataset.txt = txt; pill.dataset.col = col;
}
function renderStatusSwatches(){
  const box = $('statusSwatches'); if(!box) return;
  box.innerHTML = '';
  const none = document.createElement('button'); none.type = 'button'; none.className = 'status-swatch none' + (!statusDraftColor ? ' sel' : ''); none.textContent = '∅';
  none.onclick = () => { statusDraftColor = ''; onStatusInput(); renderStatusSwatches(); };
  box.appendChild(none);
  STATUS_COLORS.forEach(c => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'status-swatch' + (statusDraftColor.toLowerCase() === c ? ' sel' : ''); b.style.setProperty('--sw', c);
    b.onclick = () => { statusDraftColor = c; onStatusInput(); renderStatusSwatches(); };
    box.appendChild(b);
  });
  const cust = document.createElement('label'); cust.className = 'status-swatch custom' + (statusDraftColor && !STATUS_COLORS.includes(statusDraftColor.toLowerCase()) ? ' sel' : '');
  const inp = document.createElement('input'); inp.type = 'color'; inp.value = statusDraftColor || '#ffb020';
  inp.oninput = () => { statusDraftColor = inp.value; onStatusInput(); };
  inp.onchange = () => renderStatusSwatches();
  cust.appendChild(inp); box.appendChild(cust);
}
function onStatusInput(){
  const inp = $('statusInput'); if(!inp) return;
  $('statusCount').textContent = inp.value.length + '/40';
  const row = $('statusInputRow'), dot = $('statusInputDot');
  row.style.setProperty('--st-col', statusDraftColor || 'var(--muted)');
  dot.classList.toggle('none', !statusDraftColor);
}
function toggleStatusEditor(ev){
  if(ev) ev.stopPropagation();
  if(!statusViewingIsOwner) return;
  const pop = $('statusPop');
  if(!pop.hidden){ closeStatusEditor(); return; }
  const pill = $('shopStatusPill');
  $('statusInput').value = pill.dataset.txt || '';
  statusDraftColor = pill.dataset.col || '';
  renderStatusSwatches(); onStatusInput();
  if(window.innerWidth <= 600){ pop.classList.add('sheet'); document.body.appendChild(pop); }
  pop.hidden = false;
  setTimeout(() => { const i = $('statusInput'); if(i) i.focus(); }, 30);
}
function closeStatusEditor(){
  const pop = $('statusPop'); if(!pop) return;
  pop.hidden = true;
  const wrap = $('shopStatusWrap');
  if(pop.classList.contains('sheet') && wrap){ pop.classList.remove('sheet'); wrap.appendChild(pop); }
}
document.addEventListener('click', e => {
  const pop = $('statusPop'); if(!pop || pop.hidden) return;
  if(!e.target.closest('#shopStatusWrap') && !e.target.closest('#statusPop')) closeStatusEditor();
});
async function persistStatus(text, color){
  if(!session) return;
  const { error } = await sb.from('profiles').update({ status_text: text || null, status_color: text ? (color || null) : null }).eq('id', session.user.id);
  if(error){ toastShow(T[LANG].statusErr + ' : ' + error.message, true); return; }
  if(profile){ profile.status_text = text || null; profile.status_color = text ? (color || null) : null; }
  renderShopStatus({ status_text: text, status_color: color }, true);
  toastShow(T[LANG].statusSaved);
}
function saveStatus(){
  const text = ($('statusInput').value || '').trim().slice(0,40);
  persistStatus(text, validStatusColor(statusDraftColor));
}
function clearStatus(){ persistStatus('', ''); }
let shopStatsCtx = null;
function shopStatTiles(sales, listings, bps){
  const d = T[LANG], c = shopStatsCtx || {}, st = c.stats || null;
  const L = c.listings || [], R = c.requests || [], dash = '—';
  const num = x => (x==null || isNaN(x)) ? dash : Math.round(x).toLocaleString(LANG==='fr'?'fr-FR':'en-US').replace(/\u202f/g,' ');
  const prices = L.map(l=>Number(l.price)).filter(x=>x>0);
  const stock = L.reduce((a,l)=> a + (Number(l.quantity)||0), 0);
  const top = L.filter(l=>Number(l.price)>0).sort((a,b)=>b.price-a.price)[0], low = L.filter(l=>Number(l.price)>0).sort((a,b)=>a.price-b.price)[0];
  const rq = R.map(r=>Number(r.price)).filter(x=>x>0);
  const salesN = (st && st.salesCount) || sales || 0;
  const rk = getSellerRank(salesN), ri = SELLER_RANKS.findIndex(x=>x.key===rk.key), nx = SELLER_RANKS[ri+1];
  const rkLabel = (d.sellerRankLabels && d.sellerRankLabels[rk.key]) || rk.key;
  const rkSub = nx ? d.rankToNextSales.replace('{n}', Math.max(0, nx.min - salesN)).replace('{rank}', d.sellerRankLabels[nx.key]) : d.rankMaxed;
  const prevUp = $('shopStripUpvotes') ? $('shopStripUpvotes').textContent : (st ? String(st.upvoteCount||0) : '0');
  const sh = c.shop || {};
  let since = dash; try{ if(sh.created_at) since = new Date(sh.created_at).toLocaleDateString(LANG==='fr'?'fr-FR':'en-GB', { month:'short', year:'numeric' }); }catch(e){}
  const unl = c.unlocked ? c.unlocked.size : null;
  const T_ = (l, v, sub, o) => Object.assign({ l, v, sub: sub||'', cls:'', sm:false }, o||{});
  return {
    sales: T_(d.shStSales, salesN, '', { cls:'green' }),
    listings: T_(d.shStListings, listings!=null ? listings : L.length),
    bps: T_(d.shStBp, bps!=null ? bps : (c.bps||[]).length),
    upv: T_(d.shStUp, prevUp, '', { cls:'accent', vid:'shopStripUpvotes' }),
    sold: T_(d.sxSold, st ? st.itemsSold : dash),
    earned: T_(d.sxEarned, st ? num(st.totalEarned) : dash, 'aUEC', { cls:'green' }),
    avg: T_(d.sxAvg, st && salesN ? num(st.totalEarned/salesN) : dash, 'aUEC'),
    top: T_(d.sxTop, st && st.mostExpensive ? num(st.mostExpensive.price) : dash, st && st.mostExpensive ? st.mostExpensive.name : ''),
    courier: T_(d.sxCourier, st ? (st.courierSalesCount||0) : dash),
    hand: T_(d.sxHand, st ? Math.max(0, salesN - (st.courierSalesCount||0)) : dash),
    stock: T_(d.sxStock, stock, d.sxUnits),
    avgp: T_(d.sxAvgP, prices.length ? num(prices.reduce((a,b)=>a+b,0)/prices.length) : dash, 'aUEC'),
    maxp: T_(d.sxMaxP, top ? num(top.price) : dash, top ? top.item_name : ''),
    minp: T_(d.sxMinP, low ? num(low.price) : dash, low ? low.item_name : ''),
    craft: T_(d.sxCraft, st ? (st.completedBlueprintSalesCount||0) : dash),
    wanted: T_(d.sxWanted, R.length),
    wantedQty: T_(d.sxWantedQty, R.reduce((a,r)=> a + (Number(r.quantity)||0), 0)),
    wantedMax: T_(d.sxWantedMax, rq.length ? num(Math.max(...rq)) : dash, 'aUEC'),
    rank: T_(d.sxRank, rkLabel, rkSub, { sm:true, cls:'accent' }),
    ach: T_(d.sxAch, unl==null ? dash : unl+' / '+SELLER_ACHIEVEMENTS.length),
    since: T_(d.sxSince, since, '', { sm:true }),
    loc: T_(d.sxLoc, sh.location_system || dash, sh.location_name || '', { sm:true })
  };
}
function renderShopStrip(sales, listings, bps){
  const box = $('shopStatsStrip'); if(!box) return;
  const SL = (swPC || swLayout) ? swEff() : null;
  const preset = (SL && SL.items.stats && SL.items.stats.sp) || 'basic';
  const ids = SX_PRESETS[preset==='auto' ? 'complete' : preset] || SX_PRESETS.basic;
  const tiles = shopStatTiles(sales, listings, bps);
  box.innerHTML = '<div class="sx-grid">' + ids.map(id=>{
    const t = tiles[id]; const v = String(t.v);
    const sm = t.sm || v.length > 8;
    return `<div class="sx-t"><span class="sx-l"><span class="sl">//</span> ${escHtml(t.l)}</span><span class="sx-v ${t.cls}${sm?' sm':''}"${t.vid?` id="${t.vid}"`:''} title="${escHtml(v)}">${escHtml(v)}</span><span class="sx-s" title="${escHtml(t.sub)}">${escHtml(t.sub)}</span></div>`;
  }).join('') + '</div>';
  swFitSoon();
}
let shopUpvoted = false;
async function loadShopUpvotes(sellerId, isOwner, knownCount){
  const btn = $('shopUpvoteBtn');
  if(!btn) return;
  // Le bouton upvote (avec son compteur) reste maintenant visible pour tout le monde, y compris le
  // propriétaire : c'est le seul endroit où le nombre d'upvotes est affiché sur la page boutique.
  btn.hidden = false;
  btn.classList.remove('upvoted');
  { const hc = $('shopHeaderCard'); if(hc) hc.classList.remove('upv-lit'); }
  shopUpvoted = false;
  // Le nombre d'upvotes est déjà calculé avec les stats de la boutique : on le réutilise au lieu de le redemander.
  let count = knownCount;
  if(typeof count !== 'number'){
    const r = await sb.from('shop_upvotes').select('*', { count:'exact', head:true }).eq('seller_id', sellerId);
    count = r.count;
  }
  const countEl = $('shopUpvoteCount');
  if(countEl) countEl.textContent = count || 0;
  const stripUp = $('shopStripUpvotes'); if(stripUp) stripUp.textContent = count || 0;
  if(session){
    const { data } = await sb.from('shop_upvotes').select('id').eq('seller_id', sellerId).eq('client_id', session.user.id).is('ref_id', null).maybeSingle();
    shopUpvoted = !!data;
    btn.classList.toggle('upvoted', shopUpvoted);
    const hc0 = $('shopHeaderCard'); if(hc0) hc0.classList.toggle('upv-lit', shopUpvoted);
  }
}
async function toggleShopUpvote(){
  const sellerId = shopViewingSellerId;
  if(!sellerId) return;
  if(!session){ toastShow(T[LANG].upvoteLoginNote); return; }
  // Un vendeur peut techniquement upvoter sa propre boutique — on laisse faire (pas bien grave, et ça
  // permet de tester les animations du bouton sur sa propre page).
  const btn = $('shopUpvoteBtn');
  if(btn && btn.classList.contains('upv-busy')) return;
  const countEl = $('shopUpvoteCount');
  if(shopUpvoted){
    const { error } = await sb.from('shop_upvotes').delete().eq('seller_id', sellerId).eq('client_id', session.user.id).is('ref_id', null);
    if(error){ alert('Erreur : '+error.message); return; }
    shopUpvoted = false;
    if(countEl) countEl.textContent = Math.max(0, (parseInt(countEl.textContent,10)||0) - 1);
    // Retrait : pas d'animation inverse, le bouton revient simplement à son état de repos (fondu doux).
    if(btn) btn.classList.remove('upvoted');
    const hc = $('shopHeaderCard'); if(hc) hc.classList.remove('upv-lit');
  } else {
    const { error } = await sb.from('shop_upvotes').insert({ seller_id: sellerId, client_id: session.user.id });
    if(error){ alert('Erreur : '+error.message); return; }
    shopUpvoted = true;
    sendUpvoteMessage(sellerId, 'shop').catch(()=>{});
    if(countEl) countEl.textContent = (parseInt(countEl.textContent,10)||0) + 1;
    if(btn){ btn.classList.add('upv-busy'); await (btn.classList.contains('upv-cta') ? upvoteBarFx(btn) : upvoteChargeFx(btn)).catch(()=>{}); btn.classList.remove('upv-busy'); btn.classList.add('upvoted'); const hc = $('shopHeaderCard'); if(hc) hc.classList.add('upv-lit'); }
  }
}

// ===== Bannière entreprise / shop réutilisable + upvote générique =====
function upvoteCtaHtml(targetId, tip, refId, who, ctx){
  const d = T[LANG];
  return `<button type="button" class="mk-btn ghost sm upv-cta" data-up="${escHtml(targetId)}"${refId ? ` data-ref="${escHtml(refId)}"` : ''}${ctx ? ` data-ctx="${ctx}"` : ''} title="${escHtml(tip || d.upvoteCourierTip)}" onclick="event.stopPropagation(); upvoteTarget(this)">▲ <span class="upv-lbl">${d.upvoteCta}</span>${who ? ` <span class="upv-who">· ${escHtml(who)}</span>` : ''}</button>`;
}
// Deux types d'upvote : "gratuit" (page du shop, 1 par joueur, retirable, ref_id vide) et "de fin de commande"
// (1 par livraison/vente, définitif, ref_id = id de la commande/demande). Le compteur affiché = nombre total de lignes.
async function upvoteTarget(btn){
  if(!btn) return;
  const id = btn.dataset.up; if(!id) return;
  const ref = btn.dataset.ref || '';
  const d = T[LANG];
  if(!session){ toastShow(d.upvoteLoginNote); return; }
  if(btn.classList.contains('upv-busy')) return;
  const was = btn.classList.contains('upvoted');
  if(ref && was) return;
  let err = null;
  if(ref){ ({ error: err } = await sb.from('shop_upvotes').insert({ seller_id: id, client_id: session.user.id, ref_id: ref })); }
  else if(was){ ({ error: err } = await sb.from('shop_upvotes').delete().eq('seller_id', id).eq('client_id', session.user.id).is('ref_id', null)); }
  else { ({ error: err } = await sb.from('shop_upvotes').insert({ seller_id: id, client_id: session.user.id })); }
  if(err){ alert('Erreur : ' + err.message); return; }
  const delta = was ? -1 : 1;
  if(!was) sendUpvoteMessage(id, ref ? (btn.dataset.ctx || 'order') : 'shop').catch(()=>{});
  if(!was){ btn.classList.add('upv-busy'); await (btn.classList.contains('upv-cta') ? upvoteBarFx(btn) : upvoteChargeFx(btn)).catch(()=>{}); btn.classList.remove('upv-busy'); }
  document.querySelectorAll('[data-up]').forEach(b => {
    if(b.dataset.up !== id) return;
    const c = b.querySelector('.shop-upvote-count'); if(c) c.textContent = Math.max(0, (parseInt(c.textContent,10)||0) + delta);
    if((b.dataset.ref || '') !== ref) return;
    b.classList.toggle('upvoted', !was);
    const l = b.querySelector('.upv-lbl'); if(l) l.textContent = was ? d.upvoteCta : d.upvotedLbl;
    const card = b.closest('.shop-banner-card'); if(card && !ref) card.classList.toggle('upv-lit', !was);
  });
}
// Animation douce pour les boutons de liste/messagerie : une barre de progression se remplit, puis le bouton se valide.
function upvoteBarFx(btn){
  return new Promise(res => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    if(reduce){ res(); return; }
    const bar = document.createElement('span');
    bar.className = 'upv-bar';
    btn.appendChild(bar);
    requestAnimationFrame(() => requestAnimationFrame(() => bar.classList.add('go')));
    setTimeout(() => { bar.classList.add('done'); setTimeout(() => { bar.remove(); res(); }, 160); }, 760);
  });
}
async function hydrateUpvotes(root){
  if(!root) return;
  const btns = [...root.querySelectorAll('[data-up]')];
  if(!btns.length) return;
  const d = T[LANG];
  const ids = [...new Set(btns.map(b => b.dataset.up))];
  const mine = new Set();
  if(session){
    try{ const { data } = await sb.from('shop_upvotes').select('seller_id,ref_id').eq('client_id', session.user.id).in('seller_id', ids);
      (data||[]).forEach(r => mine.add(r.seller_id + '|' + (r.ref_id || ''))); }catch(e){}
  }
  const counts = {};
  await Promise.all(ids.filter(id => btns.some(b => b.dataset.up === id && b.querySelector('.shop-upvote-count'))).map(async id => {
    try{ const r = await sb.from('shop_upvotes').select('*', { count:'exact', head:true }).eq('seller_id', id); counts[id] = r.count || 0; }catch(e){}
  }));
  btns.forEach(b => {
    const on = mine.has(b.dataset.up + '|' + (b.dataset.ref || ''));
    b.classList.toggle('upvoted', on);
    const l = b.querySelector('.upv-lbl'); if(l) l.textContent = on ? d.upvotedLbl : d.upvoteCta;
    const c = b.querySelector('.shop-upvote-count'); if(c && counts[b.dataset.up] != null) c.textContent = counts[b.dataset.up];
    const card = b.closest('.shop-banner-card'); if(card && on && !b.dataset.ref) card.classList.add('upv-lit');
  });
}
// Même bannière que la page boutique (grand logo, titre, description, rang) mais sans IDs fixes.
// o = { kind:'courier'|'seller'|'both', shop, p, targetId, isOwner, rankHtml, showShopBtn }
function companyBannerHtml(o){
  const d = T[LANG];
  const shop = o.shop || null, p = o.p || null;
  const name = (shop && shop.shop_name) || (p ? displayName(p) : '—');
  const logo = shop && shop.logo_url ? `<img loading="lazy" decoding="async" class="shop-hero-logo-img" src="${escHtml(shop.logo_url)}" alt="">` : roleAnimSvg(o.kind === 'seller' ? 'seller' : 'courier', 100);
  const kicker = o.kind === 'both' ? d.kickerBoth : (o.kind === 'seller' ? 'SHOP' : d.companyTitle);
  const loc = shop && shop.location_system
    ? `<div class="shop-loc-tag">${SHOP_LOC_PIN_ICON}${escHtml(shop.location_name ? shop.location_name + ' · ' + shop.location_system : shop.location_system)}</div>` : '';
  const owner = p ? `<div class="courier-box shop-owner-box" onclick="openPublicProfile('${p.id}')"><div class="courier-box-name">▸ ${escHtml(displayName(p))}</div></div>` : '';
  const desc = shop && shop.description ? shop.description : (!shop && o.isOwner ? d.companyNoShop : '');
  const gear = o.isOwner ? `<button type="button" class="gear-btn" onclick="openSellerShopEdit()" aria-label="${escHtml(shop ? d.companyCustomize : d.companyCreate)}" title="${escHtml(shop ? d.companyCustomize : d.companyCreate)}">
      <svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="9" y="1" width="2" height="2"/><rect x="7" y="3" width="2" height="2"/><rect x="5" y="5" width="2" height="2"/><rect x="3" y="7" width="2" height="2"/><rect x="1" y="9" width="2" height="2"/><rect x="1" y="11" width="2" height="2"/><rect x="1" y="13" width="4" height="2"/><rect x="11" y="3" width="2" height="2"/></g></svg></button>` : '';
  const cardBtn = (o.isOwner && shop) ? `<button type="button" class="gear-btn" onclick="openShopCard('${o.targetId}')" aria-label="${escHtml(d.cardBtnTitle)}" title="${escHtml(d.cardBtnTitle)}"><svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="11" y="1" width="3" height="3"/><rect x="2" y="6" width="3" height="3"/><rect x="11" y="12" width="3" height="3"/><rect x="5" y="6" width="2" height="2"/><rect x="7" y="5" width="2" height="2"/><rect x="9" y="3" width="2" height="2"/><rect x="5" y="8" width="2" height="2"/><rect x="7" y="9" width="2" height="2"/><rect x="9" y="11" width="2" height="2"/></g></svg></button>` : '';
  const viewBtn = o.showShopBtn ? `<button type="button" class="btn-secondary cbn-view-btn" onclick="openSellerShop('${o.targetId}')">${d.viewShopBtn}</button>` : '';
  const upv = o.targetId ? `<button type="button" class="shop-upvote-btn" data-up="${escHtml(o.targetId)}" onclick="upvoteTarget(this)">
      <svg class="icon" viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="7" y="2" width="2" height="2"/><rect x="5" y="4" width="6" height="2"/><rect x="3" y="6" width="10" height="2"/><rect x="7" y="8" width="2" height="6"/></g></svg>
      <span class="shop-upvote-label">${d.upvoteBtn}</span><span class="shop-upvote-count">0</span></button>` : '';
  return `<div class="shop-banner-card shop-texture-host">
    <div class="shop-texture-layer"></div>
    <div class="shop-banner-row">
      <div class="shop-banner-logo">${logo}</div>
      <div class="shop-banner-id">
        <div class="shop-banner-top">
          <div class="shop-banner-text">
            <div class="shop-banner-kicker"><span class="sl">//</span> ${kicker}</div>
            <div class="shop-banner-title-row"><h1>${escHtml(name)}</h1></div>
            <div class="shop-banner-meta">${loc}${owner}</div>
          </div>
          <div class="shop-banner-actions">${viewBtn}${cardBtn}${gear}${upv}</div>
        </div>
        ${desc ? `<div class="shop-description">${escHtml(desc)}</div>` : ''}
        ${o.rankHtml ? `<div class="shop-rank-strip">${o.rankHtml}</div>` : ''}
      </div>
    </div>
  </div>`;
}
function styleCompanyBanner(card, shop){
  if(!card) return;
  const col = normalizeShopColor(shop && shop.theme_color);
  card.style.setProperty('--accent', col);
  card.style.setProperty('--accent-dim', col + '55');
  setShopTextureLayerClass(card.querySelector('.shop-texture-layer'), (shop && shop.texture) || DEFAULT_SHOP_TEXTURE);
  applyShopFrame(card, shop && shop.frame);
}
// ===== Aperçu des cadres (récompenses) au survol d'un succès ou d'un rang =====
function framesForReward(kind, key){
  // kind : 'sach' (succès vendeur), 'cach' (succès coursier), 'srank' (rang vendeur), 'crank' (rang coursier)
  return SHOP_FRAMES.filter(f => {
    const u = f.unlock; if(!u) return false;
    if(kind === 'sach') return u.ach === key;
    if(kind === 'cach') return u.cach === key || (u.both && u.ach === key);
    if(kind === 'srank') return u.rank === key;
    if(kind === 'crank') return u.crank === key;
    return false;
  });
}
let framePrevEl = null, framePrevFor = null;
function hideFramePreview(){
  if(framePrevEl){ framePrevEl.remove(); framePrevEl = null; }
  framePrevFor = null;
}
function showFramePreview(target, frames){
  if(framePrevFor === target) return;
  hideFramePreview();
  if(!frames.length) return;
  framePrevFor = target;
  const d = T[LANG];
  const pop = document.createElement('div');
  pop.className = 'frame-prev-pop';
  pop.innerHTML = `<div class="fpp-title"><span class="sl">//</span> ${frames.length > 1 ? d.rewardFrames : d.rewardFrame}</div>` +
    frames.map(f => `<div class="fpp-item"><div class="fpp-swatch shop-texture-host"><div class="shop-texture-layer"></div></div><div class="fpp-name">${escHtml(d[f.nameKey] || f.key)}</div></div>`).join('');
  document.body.appendChild(pop);
  framePrevEl = pop;
  const tgtRect = target.getBoundingClientRect();
  const pw = pop.offsetWidth, ph = pop.offsetHeight;
  let left = tgtRect.left + tgtRect.width/2 - pw/2;
  left = Math.max(8, Math.min(window.innerWidth - pw - 8, left));
  let top = tgtRect.bottom + 10;
  if(top + ph > window.innerHeight - 8) top = Math.max(8, tgtRect.top - ph - 10);
  pop.style.left = left + 'px'; pop.style.top = top + 'px';
  const accent = (getComputedStyle(target).getPropertyValue('--accent') || '').trim();
  if(accent) pop.style.setProperty('--accent', accent);
  pop.querySelectorAll('.fpp-swatch').forEach((sw, i) => {
    setShopTextureLayerClass(sw.querySelector('.shop-texture-layer'), DEFAULT_SHOP_TEXTURE);
    applyShopFrame(sw, frames[i].key);
  });
}
function rewardTargetFrames(el){
  const sk = el.dataset.skey, ck = el.dataset.key, rk = el.dataset.rk;
  if(rk){ const [k, key] = rk.split(':'); return framesForReward(k === 'seller' ? 'srank' : 'crank', key); }
  if(sk) return framesForReward('sach', sk);
  if(ck) return framesForReward('cach', ck);
  return [];
}
document.addEventListener('mouseover', e => {
  const t = e.target.closest && e.target.closest('.achv-badge[data-skey], .achv-badge[data-key], .rk-ico[data-rk]');
  if(!t){ if(framePrevEl && !(e.target.closest && e.target.closest('.frame-prev-pop'))) hideFramePreview(); return; }
  showFramePreview(t, rewardTargetFrames(t));
});
document.addEventListener('scroll', hideFramePreview, true);
// ===== Carte de visite partageable (shop / entreprise de livraison) =====
function bizCardUrl(id){ return window.location.origin + '/s/' + id; }
async function bizCopyText(txt){
  try{ await navigator.clipboard.writeText(txt); }
  catch(e){ const ta = document.createElement('textarea'); ta.value = txt; document.body.appendChild(ta); ta.select(); try{ document.execCommand('copy'); }catch(_){} ta.remove(); }
}
function bizLoadImage(src){
  return new Promise(res => { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
}
async function renderBizCardCanvas(c, withLogo){
  try{ await Promise.all([document.fonts.load('700 72px "CU Head"'), document.fonts.load('500 26px "CU Sans"')]); }catch(e){}
  const W = 1050, H = 600, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const g = cv.getContext('2d'), acc = c.color;
  const bg = g.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#0f1412'); bg.addColorStop(1, '#050606');
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.fillStyle = acc; g.globalAlpha = .13;
  for(let y = 20; y < H; y += 24) for(let x = 20; x < W; x += 24) g.fillRect(x, y, 3, 3);
  g.globalAlpha = 1;
  const glow = g.createRadialGradient(W*.25, H*.4, 10, W*.25, H*.4, 420); glow.addColorStop(0, acc + '33'); glow.addColorStop(1, 'transparent');
  g.fillStyle = glow; g.fillRect(0, 0, W, H);
  g.strokeStyle = acc; g.lineWidth = 6; g.strokeRect(3, 3, W - 6, H - 6);
  // logo
  const L = { x: 56, y: 70, s: 300 };
  g.fillStyle = '#080b0a'; g.fillRect(L.x, L.y, L.s, L.s);
  const img = withLogo && c.logo ? await bizLoadImage(c.logo) : null;
  if(img){
    g.save(); g.beginPath(); g.rect(L.x, L.y, L.s, L.s); g.clip();
    const r = Math.max(L.s / img.width, L.s / img.height), w = img.width * r, h = img.height * r;
    g.drawImage(img, L.x + (L.s - w) / 2, L.y + (L.s - h) / 2, w, h); g.restore();
  } else {
    g.fillStyle = acc; const u = 18, ox = L.x + 66, oy = L.y + 78;
    g.fillRect(ox, oy, u * 9, u * 2); g.fillRect(ox + u, oy + u * 2, u * 7, u * 6); g.fillStyle = '#080b0a'; g.fillRect(ox + u * 3.5, oy + u * 4, u * 2, u * 4);
  }
  g.strokeStyle = acc; g.lineWidth = 5; g.strokeRect(L.x, L.y, L.s, L.s);
  // texte
  const X = 416, maxW = W - X - 56;
  g.textBaseline = 'alphabetic';
  g.fillStyle = '#7d8c85'; g.font = '24px "CU Sans", sans-serif';
  g.fillText('// ' + c.kicker.toUpperCase(), X, 98);
  let size = 104; g.font = '700 ' + Math.round(size * .72) + 'px "CU Head", sans-serif';
  const words = String(c.name).split(/\s+/); let lines = [];
  const wrap = () => { lines = []; let cur = ''; words.forEach(w => { const t = cur ? cur + ' ' + w : w; if(g.measureText(t).width > maxW && cur){ lines.push(cur); cur = w; } else cur = t; }); if(cur) lines.push(cur); };
  wrap(); while((lines.length > 2 || lines.some(l => g.measureText(l).width > maxW)) && size > 52){ size -= 6; g.font = '700 ' + Math.round(size * .72) + 'px "CU Head", sans-serif'; wrap(); }
  if(lines.length > 2){ lines = lines.slice(0, 2); lines[1] = lines[1].replace(/.{0,2}$/, '…'); }
  g.fillStyle = '#e8fff4'; let y = 170;
  lines.forEach(l => { g.fillText(l, X, y); y += size * .92; });
  y += 10;
  g.fillStyle = acc; g.font = '30px "CU Sans", sans-serif';
  if(c.owner){ g.fillText('▸ ' + c.owner, X, y); y += 46; }
  if(c.loc){ g.fillStyle = '#7d8c85'; g.font = '24px "CU Sans", sans-serif'; g.fillText('⌖ ' + c.loc, X, y); }
  // pied : lien
  g.fillStyle = acc; g.fillRect(56, H - 96, W - 112, 3);
  g.font = '28px "CU Sans", sans-serif'; g.fillStyle = '#e8fff4';
  g.fillText('couriers-united.space', 56, H - 40);
  const open = c.openLbl; const ow = g.measureText(open).width + 44;
  g.fillStyle = acc; g.fillRect(W - 56 - ow, H - 82, ow, 54);
  g.fillStyle = '#050606'; g.fillText(open, W - 56 - ow + 22, H - 44);
  return cv;
}
function bizCanvasBlob(cv){ return new Promise(res => { try{ cv.toBlob(b => res(b), 'image/png'); }catch(e){ res(null); } }); }
async function bizCardBlob(c){
  let cv = await renderBizCardCanvas(c, true);
  let b = await bizCanvasBlob(cv);
  if(!b){ cv = await renderBizCardCanvas(c, false); b = await bizCanvasBlob(cv); }
  return b;
}
function closeShopCard(){ const o = $('bizCardOv'); if(o) o.remove(); }
function bizBuildData(shop, p){
  const d = T[LANG];
  const isC = !!(p && (p.is_courier || p.role === 'admin')), isS = !!(p && (p.is_seller || p.role === 'admin'));
  const kicker = (isC && isS) ? d.kickerBoth : (isC && !isS ? d.companyTitle : 'SHOP');
  return { color: normalizeShopColor(shop.theme_color), name: shop.shop_name || (p ? displayName(p) : '—'), owner: p ? displayName(p) : '', logo: shop.logo_url || '', kicker,
    loc: shop.location_system ? (shop.location_name ? shop.location_name + ' · ' + shop.location_system : shop.location_system) : '', openLbl: d.cardOpen, seller: isS };
}
// L'image de la carte est stockée publiquement : c'est elle qu'affiche Discord quand le lien est collé dans un salon.
async function bizUploadCard(c, shopId){
  try{
    const b = await bizCardBlob(c); if(!b) return;
    await sb.storage.from('marketplace-photos').upload(`${shopId}/card.png`, b, { upsert:true, contentType:'image/png', cacheControl:'60' });
  }catch(e){}
}
async function refreshShopCardImage(){
  if(!session) return;
  try{
    const [{ data: shop }, { data: p }] = await Promise.all([sb.from('marketplace_shops').select('*').eq('id', session.user.id).maybeSingle(), sb.from('profiles').select('*').eq('id', session.user.id).maybeSingle()]);
    if(shop) await bizUploadCard(bizBuildData(shop, p), session.user.id);
  }catch(e){}
}
async function openShopCard(shopId){
  if(!shopId) shopId = session ? session.user.id : null;
  if(!shopId) return;
  const d = T[LANG];
  const [{ data: shop }, { data: p }] = await Promise.all([sb.from('marketplace_shops').select('*').eq('id', shopId).maybeSingle(), sb.from('profiles').select('*').eq('id', shopId).maybeSingle()]);
  if(!shop){ toastShow(d.cardNeedShop); return; }
  closeShopCard();
  const url = bizCardUrl(shopId);
  const c = bizBuildData(shop, p), color = c.color, kicker = c.kicker;
  const logo = c.logo ? `<img loading="lazy" decoding="async" src="${escHtml(c.logo)}" alt="">` : roleAnimSvg(c.seller ? 'seller' : 'courier', 100);
  if(session && session.user.id === shopId) bizUploadCard(c, shopId);
  const ov = document.createElement('div'); ov.id = 'bizCardOv'; ov.className = 'biz-ov';
  ov.innerHTML = `<div class="biz-box" role="dialog" aria-modal="true">
    <div class="biz-head"><span><span class="sl">//</span> ${d.cardTitle}</span><button type="button" class="biz-x" onclick="closeShopCard()" aria-label="${d.cardClose}">✕</button></div>
    <a class="biz-card shop-texture-host" href="${escHtml(url)}" target="_blank" rel="noopener" style="--accent:${color}; --accent-dim:${color}55;">
      <div class="shop-texture-layer"></div>
      <div class="biz-logo">${logo}</div>
      <div class="biz-info">
        <div class="biz-kicker"><span class="sl">//</span> ${escHtml(kicker)}</div>
        <div class="biz-name">${escHtml(c.name)}</div>
        ${c.owner ? `<div class="biz-owner">▸ ${escHtml(c.owner)}</div>` : ''}
        ${c.loc ? `<div class="biz-loc">${SHOP_LOC_PIN_ICON}${escHtml(c.loc)}</div>` : ''}
      </div>
      <div class="biz-foot"><span>couriers-united.space</span><b>${d.cardOpen}</b></div>
    </a>
    <p class="biz-hint">${d.cardHint}</p>
    <div class="biz-link-row"><input type="text" readonly value="${escHtml(url)}" onfocus="this.select()"><button type="button" class="btn-secondary" id="bizCopyLink">${d.cardCopyLink}</button></div>
    <div class="biz-actions">
      <button type="button" class="btn-primary" id="bizDl">${d.cardDownload}</button>
      <button type="button" class="btn-secondary" id="bizCopyImg" hidden>${d.cardCopyImg}</button>
      <button type="button" class="btn-secondary" id="bizShare" hidden>${d.cardShare}</button>
    </div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click', e => { if(e.target === ov) closeShopCard(); });
  const card = ov.querySelector('.biz-card');
  setShopTextureLayerClass(card.querySelector('.shop-texture-layer'), shop.texture || DEFAULT_SHOP_TEXTURE);
  applyShopFrame(card, shop.frame);
  $('bizCopyLink').onclick = async () => { await bizCopyText(url); toastShow(d.shopLinkCopied); };
  $('bizDl').onclick = async () => {
    const b = await bizCardBlob(c); if(!b) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(b);
    a.download = 'couriers-united-' + (c.name || 'card').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') + '.png';
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  };
  if(navigator.clipboard && window.ClipboardItem){
    const bt = $('bizCopyImg'); bt.hidden = false;
    bt.onclick = async () => { try{ const b = await bizCardBlob(c); await navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); toastShow(d.cardImgCopied); }catch(e){ toastShow('—'); } };
  }
  if(navigator.share){
    const bt = $('bizShare'); bt.hidden = false;
    bt.onclick = async () => {
      try{
        const b = await bizCardBlob(c); const f = b ? new File([b], 'card.png', { type:'image/png' }) : null;
        if(f && navigator.canShare && navigator.canShare({ files:[f] })) await navigator.share({ files:[f], title: c.name, text: c.name + ' — Couriers United', url });
        else await navigator.share({ title: c.name, text: c.name + ' — Couriers United', url });
      }catch(e){}
    };
  }
}
document.addEventListener('keydown', e => { if(e.key === 'Escape') closeShopCard(); });
function shadeColor(hex, percent){
  hex = (hex||'#ff8c1a').trim().replace('#','');
  if(hex.length === 3) hex = hex.split('').map(c=>c+c).join('');
  const num = parseInt(hex,16) || 0xff8c1a;
  let r=(num>>16)&255, g=(num>>8)&255, b=num&255;
  const t = percent < 0 ? 0 : 255, p = Math.abs(percent);
  r = Math.round((t-r)*p)+r; g = Math.round((t-g)*p)+g; b = Math.round((t-b)*p)+b;
  return `rgb(${r},${g},${b})`;
}
function pixelFlameBurst(el){
  if(!el) return;
  const accent = (getComputedStyle(el).getPropertyValue('--accent') || '#ff8c1a').trim();
  const colors = [accent, shadeColor(accent, 0.55), shadeColor(accent, -0.35), shadeColor(accent, 0.85)];
  const rect = el.getBoundingClientRect();
  const n = 18;
  for(let i=0;i<n;i++){
    const p = document.createElement('div');
    p.className = 'pixel-flame-particle';
    const originX = rect.left + rect.width * (0.15 + Math.random()*0.7);
    const originY = rect.top + rect.height * 0.55;
    p.style.left = originX+'px'; p.style.top = originY+'px';
    p.style.background = colors[Math.floor(Math.random()*colors.length)];
    const dx = (Math.random()-0.5) * 40;
    const dy = -(28 + Math.random()*48);
    p.style.setProperty('--dx', dx+'px');
    p.style.setProperty('--dy', dy+'px');
    p.style.animationDelay = (Math.random()*90)+'ms';
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }
}
// Lit la texture actuellement affichée sur la bannière de la boutique ouverte (classe tex-* posée sur
// le calque de texture réel), pour que l'animation du bouton upvote fasse écho au décor choisi par le
// vendeur plutôt que d'avoir toujours le même effet.
function currentShopTextureKey(){
  const layer = document.querySelector('#shopHeaderCard .shop-texture-layer');
  if(!layer) return 'none';
  const found = SHOP_TEXTURE_PRESETS.find(t => layer.classList.contains(t.cls));
  return found ? found.key : 'none';
}
const SHOP_UPVOTE_FX_CONFIG = {
  dots:    { cls:'shop-upvote-fx-dot',  count:14, spawn:'radial',   distMin:30, distMax:68 },
  scan:    { cls:'shop-upvote-fx-scan', count:9,  spawn:'horizontal', distMin:60, distMax:130 },
  grid:    { cls:'shop-upvote-fx-grid', count:10, spawn:'radial8',  distMin:30, distMax:60 },
  diag:    { cls:'shop-upvote-fx-diag', count:12, spawn:'diagonal', distMin:38, distMax:76 },
  glow:    { cls:'shop-upvote-fx-node', count:8,  spawn:'radial8',  distMin:26, distMax:56 },
  noise:   { cls:'shop-upvote-fx-noise', count:18, spawn:'random',  distMin:14, distMax:44 },
};
// Animation du bouton upvote sur la page boutique : par défaut (pas de texture choisie) on garde la
// flamme 8-bit existante ; sinon, un effet différent par texture.

// Animation "charge" du bouton upvote : une couche accent se remplit dans le bouton (comme la barre de
// progression des commandes), avec un rythme/motif propre à la texture de la boutique. Pas de popup.
const UPV_FX_TIMING = {
  none:{dur:'1.1s'}, dots:{dur:'1.15s'}, scan:{dur:'1s'}, grid:{dur:'1.1s'}, diag:{dur:'1.1s'},
  glow:{dur:'1.2s'}, noise:{dur:'1s'}, stars:{dur:'1.15s'}, rays:{dur:'1.2s'}
};
const UPV_EASE = 'cubic-bezier(.4,0,.2,1)';
function upvoteChargeFx(btn){
  return new Promise(resolve => {
    if(!btn){ resolve(); return; }
    const texKey = currentShopTextureKey();
    const t = UPV_FX_TIMING[texKey] || UPV_FX_TIMING.none;
    const card = $('shopHeaderCard');
    const ov = document.createElement('span');
    ov.className = 'upv-ov';
    ov.setAttribute('data-tex', texKey);
    ov.style.setProperty('--dur', t.dur); ov.style.setProperty('--ease', UPV_EASE);
    ov.innerHTML = btn.innerHTML;
    ov.querySelectorAll('[id]').forEach(e => e.removeAttribute('id'));
    const pat = document.createElement('span'); pat.className = 'upv-pat'; ov.appendChild(pat);
    btn.appendChild(ov);
    const head = document.createElement('span'); head.className = 'upv-head';
    head.style.setProperty('--dur', t.dur); head.style.setProperty('--ease', UPV_EASE);
    btn.appendChild(head);
    let ring = null;
    if(card){
      ring = document.createElement('span'); ring.className = 'upv-ring';
      ring.style.setProperty('--dur', t.dur);
      card.appendChild(ring);
    }
    let done = false;
    const finish = () => { if(done) return; done = true; ov.remove(); head.remove(); if(ring) ring.remove(); resolve(); };
    ov.addEventListener('animationend', finish);
    setTimeout(finish, 1700);
  });
}
function shopUpvoteBurst(el){
  if(!el) return;
  const texKey = currentShopTextureKey();
  const cfg = SHOP_UPVOTE_FX_CONFIG[texKey];
  if(!cfg){ pixelFlameBurst(el); return; }
  const accent = (getComputedStyle(el).getPropertyValue('--accent') || '#ff8c1a').trim();
  const colors = [accent, shadeColor(accent, 0.55), shadeColor(accent, 0.9), shadeColor(accent, -0.3)];
  const rect = el.getBoundingClientRect();
  const originX = rect.left + rect.width/2;
  const originY = rect.top + rect.height/2;
  for(let i=0;i<cfg.count;i++){
    const p = document.createElement('div');
    p.className = 'shop-upvote-fx ' + cfg.cls;
    let dx, dy;
    if(cfg.spawn === 'radial'){
      const angle = (Math.PI*2*i/cfg.count) + (Math.random()-0.5)*0.4;
      const dist = cfg.distMin + Math.random()*(cfg.distMax-cfg.distMin);
      dx = Math.cos(angle)*dist; dy = Math.sin(angle)*dist;
    } else if(cfg.spawn === 'radial8'){
      const angle = (Math.PI*2*(i % 8)/8);
      const dist = cfg.distMin + Math.random()*(cfg.distMax-cfg.distMin);
      dx = Math.cos(angle)*dist; dy = Math.sin(angle)*dist;
    } else if(cfg.spawn === 'horizontal'){
      const dir = i % 2 === 0 ? 1 : -1;
      dx = dir * (cfg.distMin + Math.random()*(cfg.distMax-cfg.distMin));
      dy = (Math.random()-0.5)*14;
    } else if(cfg.spawn === 'diagonal'){
      const dir = (i % 4 < 2) ? 1 : -1;
      const updown = (i % 2 === 0) ? 1 : -1;
      const dist = (cfg.distMin + Math.random()*(cfg.distMax-cfg.distMin)) / Math.SQRT2;
      dx = dir*dist; dy = updown*dist;
    } else {
      const angle = Math.random()*Math.PI*2;
      const dist = cfg.distMin + Math.random()*(cfg.distMax-cfg.distMin);
      dx = Math.cos(angle)*dist; dy = Math.sin(angle)*dist;
    }
    p.style.left = originX+'px'; p.style.top = originY+'px';
    const color = colors[Math.floor(Math.random()*colors.length)];
    if(texKey === 'grid'){ p.style.borderColor = color; } else { p.style.background = color; }
    p.style.setProperty('--dx', dx+'px');
    p.style.setProperty('--dy', dy+'px');
    p.style.animationDelay = (Math.random()*(texKey==='noise' ? 40 : 80))+'ms';
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }
}
function openShopAllListings(){
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-shop-all-listings').hidden = false;
  const d = T[LANG];
  const isOwner = session && session.user.id === shopViewingSellerId;
  const box = $('shopListingsGridFull');
  if(isOwner){
    box.innerHTML = myListingsCache.length ? myListingsCache.map(l => myListingCardHtml(l)).join('') : `<p class="muted">${d.shopPageEmpty}</p>`;
  } else {
    box.innerHTML = shopListingsCache.length ? shopListingsCache.map(l => mktCardHtml(l, shopSellerMapCache)).join('') : `<p class="muted">${d.shopPageEmpty}</p>`;
  }
}
function openShopAllBlueprints(){
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-shop-all-blueprints').hidden = false;
  const d = T[LANG];
  const isOwner = session && session.user.id === shopViewingSellerId;
  const bpList = isOwner ? myBlueprintsCache : shopBlueprintsCache;
  const box = $('shopBlueprintsGridFull');
  box.innerHTML = bpList.length
    ? bpList.map(bp => blueprintCardHtml(bp, shopSellerMapCache, isOwner)).join('')
    : `<p class="muted">${d.noBlueprintsOwn}</p>`;
}
function openShopAllResources(){
  hideAllViews();
  $('createOrderBtn').hidden = true;
  $('sellerCreateWrap').hidden = true;
  $('view-shop-all-resources').hidden = false;
  const d = T[LANG];
  const isOwner = session && session.user.id === shopViewingSellerId;
  const resCardFn = isOwner ? ownResourceRequestCardHtml : visitorResourceRequestCardHtml;
  const box = $('shopResourceRequestsGridFull');
  box.innerHTML = shopResourceRequestsCache.length ? shopResourceRequestsCache.map(r => resCardFn(r)).join('') : `<p class="muted">${d.noResourceRequests}</p>`;
}

// ===== WIDGETS DE BOUTIQUE (v3 : lignes > colonnes > widgets empilés) =====
Object.assign(T.fr, {layoutBtn:"ÉDITER LES WIDGETS", layoutSave:"ENREGISTRER", layoutCancel:"ANNULER", layoutReset:"RÉINITIALISER", layoutAddNote:"+ NOTE", layoutAddShape:"+ FORME", layoutEditing:"Glisse un widget par sa barre : sur le bord d'un autre pour le mettre à côté, au-dessus ou en dessous. Tire les poignées ⇔ et ═ pour redimensionner. Clique sur un widget pour le régler.", layoutSaved:"Disposition enregistrée.", layoutErr:"Impossible d'enregistrer la disposition (la colonne « layout » existe-t-elle dans Supabase ?).", layoutHiddenLbl:"MASQUÉS :", wStats:"Statistiques", wAch:"Succès & rang", wListings:"Objets en vente", wBlueprints:"Blueprints", wRequests:"Objets recherchés", wNote:"Note", wShape:"Forme", rowLbl:"LIGNE", rowEq:"MÊME HAUTEUR", rowEqW:"LARGEURS ÉGALES", gapHint:"＋ NOUVELLE LIGNE ICI", spacerHint:"Espace vide — dépose un widget ici", swiTitle:"Réglages", swiContent:"Contenu", swiSize:"Taille", swiWidth:"Largeur de la colonne", swiHeight:"Hauteur minimale", swiAuto:"AUTO", swiCards:"Cartes affichées", swiFrame:"Encadré", swiTheme:"Thème", swiColor:"Couleur", swiTexture:"Texture", swiFrames:"Frame", swiImage:"Image", swiPick:"CHOISIR UNE IMAGE", swiRemove:"RETIRER", swiFill:"REMPLIR", swiContain:"CONTENIR", swiAlign:"Alignement du texte", swiTitleLbl:"TITRE", swiTextLbl:"TEXTE", swiHide:"MASQUER", swiDelete:"SUPPRIMER", swiClose:"FERMER", swiUp:"Envoi de l'image…", swiUpErr:"Envoi de l'image impossible.", swiNone:"Aucune", swiOn:"OUI", swiOff:"NON", swiShopCol:"Couleur de la boutique", swiLeft:"GAUCHE", swiCenter:"CENTRE", swiRight:"DROITE", swiWNote:"Un widget seul sur sa ligne peut être réduit : un espace vide est créé à côté, où tu pourras déposer un autre widget. Tailles : ¼, ½, ¾ ou 1/1.", swiMax:"Maximum atteint (6).", thDefault:"Simple", thNeon:"Néon", thTerminal:"Terminal", thPaper:"Teinté", thCorners:"Coins", thScan:"Scanlines", thGrid:"Grille", thDouble:"Double", thHazard:"Hazard", thNone:"Aucun", swiStyle:"Style du widget", swiDivStyle:"Style du trait", wDiv:"Séparateur", layoutAddDiv:"+ SÉPARATEUR", dsLine:"Ligne", dsThick:"Épaisse", dsDashed:"Tirets", dsDots:"Points", dsDouble:"Double", dsPixel:"Pixel", dsHazard:"Hazard", dsFade:"Dégradé", swiHTip:"hauteur min.", swiStatsPreset:"Statistiques affichées", swiStatsNote:"BASIQUE = les stats de base. MARCHÉ, CATALOGUE, PROFIL, COMPLET = plus d'infos. AUTO affiche plus de stats quand le widget est grand. Si le widget est trop petit, les dernières stats sont masquées.", spAuto:"AUTO", spBasic:"BASIQUE", spMarket:"MARCHÉ", spCatalog:"CATALOGUE", spProfile:"PROFIL", spComplete:"COMPLET", sxSold:"ARTICLES VENDUS", sxEarned:"TOTAL GAGNÉ", sxAvg:"VENTE MOYENNE", sxTop:"PLUS GROSSE VENTE", sxCourier:"VENTES VIA COURSIER", sxHand:"EN MAIN PROPRE", sxStock:"STOCK TOTAL", sxUnits:"unités", sxAvgP:"PRIX MOYEN", sxMaxP:"ANNONCE LA + CHÈRE", sxMinP:"ANNONCE LA - CHÈRE", sxCraft:"CRAFTS LIVRÉS", sxWanted:"OBJETS RECHERCHÉS", sxWantedQty:"QUANTITÉ RECHERCHÉE", sxWantedMax:"OFFRE MAX RECHERCHÉE", sxRank:"RANG VENDEUR", sxAch:"SUCCÈS", sxSince:"EN LIGNE DEPUIS", sxLoc:"BASE", swiFontSize:"Taille du texte", swiCardsNote:"AUTO : le nombre de cartes s'adapte à la taille du widget.", layoutTabPc:"PC", layoutTabM:"MOBILE", stAuto:"AUTO", stAutoTxt:"suit ta disposition PC", stCustom:"PERSONNALISÉE", stCustomTxt:"mobile uniquement", resetAuto:"REVENIR À L'AUTO", resetAutoAsk:"Revenir à la disposition mobile automatique ? Ta disposition mobile personnalisée sera perdue (la version PC n'est pas touchée).", prevW:"LARGEUR", mHint:"Maintiens un widget puis déplace-le. Touche-le pour régler ses options.", mHintDesk:"Aperçu téléphone : glisse les widgets avec la souris, clique sur un widget pour ses réglages. Ta disposition PC n'est pas modifiée.", mAdd:"+ AJOUTER", mSet:"RÉGLAGES DE LA DISPOSITION MOBILE", swiHideM:"MASQUER SUR MOBILE", swiMNote:"Ces réglages ne concernent que la disposition mobile.", swiWNoteM:"Sur mobile : pleine largeur, ou ½ pour mettre deux widgets côte à côte."});
Object.assign(T.en, {layoutBtn:"EDIT WIDGETS", layoutSave:"SAVE", layoutCancel:"CANCEL", layoutReset:"RESET", layoutAddNote:"+ NOTE", layoutAddShape:"+ SHAPE", layoutEditing:"Drag a widget by its bar: onto another one's edge to put it beside, above or below. Pull the ⇔ and ═ handles to resize. Click a widget to adjust it.", layoutSaved:"Layout saved.", layoutErr:"Could not save the layout (does the “layout” column exist in Supabase?).", layoutHiddenLbl:"HIDDEN:", wStats:"Statistics", wAch:"Achievements & rank", wListings:"Items for sale", wBlueprints:"Blueprints", wRequests:"Wanted items", wNote:"Note", wShape:"Shape", rowLbl:"ROW", rowEq:"SAME HEIGHT", rowEqW:"EQUAL WIDTHS", gapHint:"＋ NEW ROW HERE", spacerHint:"Empty space — drop a widget here", swiTitle:"Settings", swiContent:"Content", swiSize:"Size", swiWidth:"Column width", swiHeight:"Minimum height", swiAuto:"AUTO", swiCards:"Cards shown", swiFrame:"Frame", swiTheme:"Theme", swiColor:"Color", swiTexture:"Texture", swiFrames:"Frame", swiImage:"Image", swiPick:"CHOOSE AN IMAGE", swiRemove:"REMOVE", swiFill:"FILL", swiContain:"FIT", swiAlign:"Text alignment", swiTitleLbl:"TITLE", swiTextLbl:"TEXT", swiHide:"HIDE", swiDelete:"DELETE", swiClose:"CLOSE", swiUp:"Uploading image…", swiUpErr:"Could not upload the image.", swiNone:"None", swiOn:"ON", swiOff:"OFF", swiShopCol:"Shop color", swiLeft:"LEFT", swiCenter:"CENTER", swiRight:"RIGHT", swiWNote:"A widget alone on its row can be narrowed: an empty space is created beside it, where you can drop another widget. Sizes: ¼, ½, ¾ or 1/1.", swiMax:"Maximum reached (6).", thDefault:"Simple", thNeon:"Neon", thTerminal:"Terminal", thPaper:"Tinted", thCorners:"Corners", thScan:"Scanlines", thGrid:"Grid", thDouble:"Double", thHazard:"Hazard", thNone:"None", swiStyle:"Widget style", swiDivStyle:"Line style", wDiv:"Divider", layoutAddDiv:"+ DIVIDER", dsLine:"Line", dsThick:"Thick", dsDashed:"Dashed", dsDots:"Dots", dsDouble:"Double", dsPixel:"Pixel", dsHazard:"Hazard", dsFade:"Fade", swiHTip:"min height", swiStatsPreset:"Statistics shown", swiStatsNote:"BASIC = the base stats. MARKET, CATALOG, PROFILE, COMPLETE = more info. AUTO shows more stats when the widget is big. If the widget is too small, the last stats are hidden.", spAuto:"AUTO", spBasic:"BASIC", spMarket:"MARKET", spCatalog:"CATALOG", spProfile:"PROFILE", spComplete:"COMPLETE", sxSold:"ITEMS SOLD", sxEarned:"TOTAL EARNED", sxAvg:"AVERAGE SALE", sxTop:"BIGGEST SALE", sxCourier:"SALES VIA COURIER", sxHand:"HAND-TO-HAND", sxStock:"TOTAL STOCK", sxUnits:"units", sxAvgP:"AVERAGE PRICE", sxMaxP:"PRICIEST LISTING", sxMinP:"CHEAPEST LISTING", sxCraft:"CRAFTS DELIVERED", sxWanted:"WANTED ITEMS", sxWantedQty:"QUANTITY WANTED", sxWantedMax:"TOP WANTED OFFER", sxRank:"SELLER RANK", sxAch:"ACHIEVEMENTS", sxSince:"ONLINE SINCE", sxLoc:"BASE", swiFontSize:"Text size", swiCardsNote:"AUTO: the number of cards adapts to the widget size.", layoutTabPc:"DESKTOP", layoutTabM:"MOBILE", stAuto:"AUTO", stAutoTxt:"follows your desktop layout", stCustom:"CUSTOM", stCustomTxt:"mobile only", resetAuto:"RESET TO AUTO", resetAutoAsk:"Go back to the automatic mobile layout? Your custom mobile layout will be lost (your desktop layout is not affected).", prevW:"WIDTH", mHint:"Press and hold a widget, then move it. Tap it to adjust its settings.", mHintDesk:"Phone preview: drag widgets with the mouse, click a widget for its settings. Your desktop layout is not changed.", mAdd:"+ ADD", mSet:"MOBILE LAYOUT SETTINGS", swiHideM:"HIDE ON MOBILE", swiMNote:"These settings apply to the mobile layout only.", swiWNoteM:"On mobile: full width, or ½ to put two widgets side by side."});
const SW_BUILTIN = ['stats','ach','listings','blueprints','requests'];
const SW_CARDS = ['listings','blueprints','requests'];
const SW_TITLE = {stats:'wStats', ach:'wAch', listings:'wListings', blueprints:'wBlueprints', requests:'wRequests'};
const SW_PRESET_W = [[3,'¼'],[6,'½'],[9,'¾'],[12,'1/1']];
const SW_PRESET_H = [[0,'AUTO'],[240,'S'],[400,'M'],[580,'L'],[800,'XL']];
const SW_HVALS = [240,400,580,800];
const SW_TS_T = [1.0,1.3,1.8,2.6,3.6], SW_TS_X = [.8,.95,1.3,1.9,2.8];
const SW_LIST = { listings:{grid:'shopListingsGrid', more:'shopListingsViewMoreBtn'}, blueprints:{grid:'shopBlueprintsGrid', more:'shopBlueprintsViewMoreBtn'}, requests:{grid:'shopResourceRequestsGrid', more:'shopResourcesViewMoreBtn'}, ach:{grid:null, more:null}, stats:{grid:null, more:null} };
const SX_NAMES = ['auto','basic','market','catalog','profile','complete'];
const SX_PRESETS = {
  basic:['sales','listings','bps','upv'],
  market:['sales','sold','earned','avg','top','courier','hand','upv'],
  catalog:['listings','stock','avgp','maxp','minp','bps','craft','wanted'],
  profile:['rank','ach','since','loc','sales','upv','wanted','bps'],
  complete:['sales','listings','bps','upv','sold','earned','avg','top','stock','avgp','maxp','minp','craft','wanted','wantedQty','wantedMax','courier','hand','rank','ach','since','loc']
};
const SW_COUNTS = [0,1,2,3,4,6,8,12];
const SW_THEMES = ['default','neon','terminal','paper','corners','scan','grid','double','hazard'];
const SW_DS = ['line','thick','dashed','dots','double','pixel','hazard','fade'];
const SW_COLORS = ['', '#ffb020', '#4da3ff', '#3dff7a', '#ff4d6d', '#a56bff', '#4dd9c0'];
const SW_MAXCOLS = 4, SW_MINW = 3, SW_MAXCUSTOM = 6;
let swLayout = null, swSaved = null, swEditing = false, swOwner = false, swShop = null, swSel = null, swRO = null, swRAF = 0, swDrag = null, swScrollTimer = null, swMobileCache = null, swPC = null, swMC = null, swES = null, swPW = 390, swTouch = null;
const swCustom = {};
const swMQ = window.matchMedia ? window.matchMedia('(max-width:720px)') : { matches:false, addEventListener(){} };
function swMobile(){ return !!swMQ.matches; }
// Nombre maximal de colonnes de la disposition affichée / éditée : 2 sur mobile, 4 sur PC
function swMaxColsNow(){ return (swEditing && swES && swES.target==='m') ? 2 : 4; }
// La vue affichée est-elle celle du téléphone ? (vrai téléphone, ou aperçu mobile pendant l'édition sur PC)
function swIsMView(){ return swEditing && swES ? swES.target==='m' : swMobile(); }
const swIsNote = id => /^n\d{1,3}$/.test(id);
const swIsShape = id => /^s\d{1,3}$/.test(id);
const swIsDiv = id => /^d\d{1,3}$/.test(id);
const swIsCustom = id => swIsNote(id) || swIsShape(id) || swIsDiv(id);
function swProp0(){ return { box:0, theme:'default', color:'', mh:0 }; }
function swDefault(){ const items = {}; SW_BUILTIN.forEach(k=>{ items[k] = swProp0(); }); return { v:2, rows: SW_BUILTIN.map(k=>({ eq:0, cols:[{ w:12, ids:[k] }] })), items, off:[] }; }
function swClone(o){ return JSON.parse(JSON.stringify(o)); }
function swSnapH(h){ if(!h || h<=0) return 0; return SW_HVALS.reduce((a,b)=> Math.abs(b-h)<Math.abs(a-h)?b:a); }
function swCleanProps(id, p){
  p = p || {};
  const o = { box: p.box?1:0, theme: SW_THEMES.includes(p.theme)?p.theme:'default', color: /^#[0-9a-fA-F]{6}$/.test(p.color||'')?p.color:'', mh: swSnapH(parseInt(p.mh)||0) };
  if(SW_CARDS.includes(id) && p.n) o.n = Math.min(24, Math.max(1, parseInt(p.n)||4));
  if(id==='stats') o.sp = SX_NAMES.includes(p.sp) ? p.sp : 'basic';
  if(swIsNote(id) || swIsShape(id) || swIsDiv(id)){ o.title = String(p.title||'').slice(0,60); o.text = String(p.text||'').slice(0,1200); o.fs = Math.min(5, Math.max(1, parseInt(p.fs)||2)); }
  if(swIsDiv(id)){
    o.box = 0; o.mh = 0; o.title = String(p.title||'').slice(0,60); o.text = ''; o.fs = Math.min(5, Math.max(1, parseInt(p.fs)||2));
    o.ds = SW_DS.includes(p.ds) ? p.ds : 'line'; o.align = ['left','right'].includes(p.align) ? p.align : 'center';
  }
  if(swIsShape(id)){
    o.img = (typeof p.img==='string' && /^https?:\/\//i.test(p.img) && p.img.length<600) ? p.img : '';
    o.tex = (p.tex && SHOP_TEXTURE_PRESETS.some(t=>t.key===p.tex)) ? p.tex : '';
    o.frame = (p.frame && SHOP_FRAMES.some(f=>f.key===p.frame)) ? p.frame : '';
    o.fit = p.fit==='contain' ? 'contain' : 'cover';
    o.align = ['left','right'].includes(p.align) ? p.align : 'center';
  }
  return o;
}
function swNormW(cols, mob){
  const n = cols.length;
  if(n===1){ cols[0].w = 12; return; }
  if(mob){ cols.forEach(c=>{ c.w = 6; }); return; }
  let q = cols.map(c=> Math.max(1, Math.round((parseInt(c.w)||0)/3)));
  if(cols.some(c=>!(parseInt(c.w)>0))) q = cols.map((_,k)=> Math.floor(4/n) + (k<4%n?1:0));
  let tot = q.reduce((a,b)=>a+b,0), guard = 20;
  while(tot!==4 && guard--){
    const i = q.indexOf(Math.max(...q));
    if(tot>4){ if(q[i]>1){ q[i]--; tot--; } else break; } else { q[i]++; tot++; }
  }
  cols.forEach((c,k)=>{ c.w = q[k]*3; });
}
function swCleanup(L, mob){
  if(mob===undefined) mob = swMaxColsNow()===2;
  const max = mob ? 2 : SW_MAXCOLS;
  L.rows.forEach(r=>{ r.cols = r.cols.filter(c=> c.ids.length || c.sp); if(!r.cols.some(c=>c.ids.length)) r.cols = []; });
  L.rows = L.rows.filter(r=>r.cols.length);
  L.rows.forEach(r=>{ r.cols = r.cols.slice(0,max); swNormW(r.cols, mob); r.cols.forEach(c=>{ if(c.ids.length) delete c.sp; }); });
}
// Disposition mobile AUTOMATIQUE, déduite de celle du PC : lecture ligne par ligne, de gauche à droite puis de haut en bas ;
// les widgets étroits (≤ ½) d'une même ligne PC se mettent deux par deux, tout le reste (et les séparateurs) en pleine largeur.
function swAutoFrom(pc){
  const m = { v:2, rows:[], items:{}, off:pc.off.slice() };
  Object.keys(pc.items).forEach(id=>{ const q = Object.assign({}, pc.items[id]); if(!swIsShape(id)) q.mh = 0; delete q.n; m.items[id] = q; });
  const full = id => m.rows.push({ eq:0, cols:[{ w:12, ids:[id] }] });
  pc.rows.forEach(row=>{
    let buf = null;
    row.cols.forEach(col=> col.ids.forEach(id=>{
      const narrow = col.w<=6 && !swIsDiv(id);
      if(narrow){ if(buf){ m.rows.push({ eq:0, cols:[{ w:6, ids:[buf] }, { w:6, ids:[id] }] }); buf = null; } else buf = id; }
      else { if(buf){ full(buf); buf = null; } full(id); }
    }));
    if(buf) full(buf);
  });
  swCleanup(m, true);
  return m;
}
function swFromV1(L){
  const byRow = {}, off = [], items = {};
  L.items.forEach(it=>{
    if(!it || typeof it.id!=='string') return;
    items[it.id] = { box:it.box, theme:it.theme, color:it.color, mh:0, n:it.n, title:it.title, text:it.text };
    if(it.off){ off.push(it.id); return; }
    (byRow[it.r] = byRow[it.r] || []).push(it);
  });
  const rows = Object.keys(byRow).map(Number).sort((a,b)=>a-b).map(k=>({ eq:0, cols: byRow[k].sort((a,b)=>a.c-b.c).slice(0,SW_MAXCOLS).map(it=>({ w:it.w, ids:[it.id] })) }));
  return { v:2, rows, items, off };
}
function swSanitize(L, mob){
  if(!L || typeof L!=='object') return swDefault();
  if(L.v!==2 && Array.isArray(L.items)) L = swFromV1(L);
  if(!Array.isArray(L.rows)) return swDefault();
  const out = { v:2, rows:[], items:{}, off:[] }, seen = new Set();
  const src = (L.items && typeof L.items==='object' && !Array.isArray(L.items)) ? L.items : {};
  const okId = id => typeof id==='string' && (SW_BUILTIN.includes(id) || swIsCustom(id));
  const take = id => { seen.add(id); out.items[id] = swCleanProps(id, src[id]); };
  L.rows.forEach(r=>{
    if(!r || !Array.isArray(r.cols)) return;
    const cols = [];
    r.cols.slice(0,mob?2:SW_MAXCOLS).forEach(c=>{
      if(!c || !Array.isArray(c.ids)) return;
      const ids = c.ids.filter(id=>okId(id) && !seen.has(id));
      ids.forEach(take);
      if(ids.length || c.sp) cols.push({ w:parseInt(c.w)||0, ids, ...(ids.length?{}:{sp:1}) });
    });
    if(cols.some(c=>c.ids.length)) out.rows.push({ eq:r.eq?1:0, cols });
  });
  (Array.isArray(L.off)?L.off:[]).forEach(id=>{ if(okId(id) && !seen.has(id)){ take(id); out.off.push(id); } });
  SW_BUILTIN.forEach(k=>{ if(!seen.has(k)){ take(k); out.rows.push({ eq:0, cols:[{ w:12, ids:[k] }] }); } });
  swCleanup(out, !!mob);
  return out;
}
function swFind(L, id){ for(const row of L.rows) for(const col of row.cols){ const i = col.ids.indexOf(id); if(i>=0) return { row, col, i }; } return null; }
function swTitleOf(id){ const d = T[LANG]; if(SW_TITLE[id]) return d[SW_TITLE[id]]; const p = swLayout.items[id] || {}; return p.title || (swIsShape(id) ? d.wShape : swIsDiv(id) ? d.wDiv : d.wNote); }
function swEff(){
  if(swEditing && swES) return swLayout;
  if(swMobile()){ if(!swMobileCache) swMobileCache = swMC || swAutoFrom(swPC || swDefault()); return swMobileCache; }
  return swPC || swLayout;
}
// Nombre de cartes affichées pour une section (réglable par widget ; sur mobile : ancien comportement)
function swCap(kind){
  const L = (swPC || swLayout) ? swEff() : null;
  const p = L ? L.items[kind] : null;
  if(p && p.n) return p.n;
  if(p && p.mh>0) return 24;      // hauteur fixe : on rend tout, l'ajustement masque ce qui ne tient pas
  if(kind==='requests') return 3;
  return swIsMView() ? 2 : 4;
}
function swEl(id){
  if(SW_BUILTIN.includes(id)) return document.getElementById('sw-'+id);
  let el = swCustom[id];
  if(!el){
    el = document.createElement('div'); el.className = 'sw'; el.id = 'sw-'+id; el.dataset.w = id; el.dataset.kind = swIsShape(id) ? 'shape' : swIsDiv(id) ? 'div' : 'note';
    el.innerHTML = '<div class="sw-in"></div>';
    swCustom[id] = el;
  }
  return el;
}
function swFillCustom(el, id, p){
  const inn = el.querySelector('.sw-in');
  const fsi = (p.fs||2)-1;
  el.style.setProperty('--tt', SW_TS_T[fsi]+'rem'); el.style.setProperty('--tx', SW_TS_X[fsi]+'rem');
  if(swIsDiv(id)){
    inn.innerHTML = `<div class="sw-div${p.title?'':' nt'}" data-ds="${p.ds}" data-al="${p.align}"><span class="ln l"></span><span class="t">${escHtml(p.title)}</span><span class="ln r"></span></div>`;
    return;
  }
  const head = p.title ? `<h3 class="sw-note-title">${escHtml(p.title)}</h3>` : '';
  const body = p.text ? `<div class="sw-note-text">${escHtml(p.text)}</div>` : '';
  if(swIsNote(id)){ inn.innerHTML = head + (body || ''); return; }
  let host = inn.querySelector('.sw-shape');
  if(!host){
    host = document.createElement('div'); host.className = 'sw-shape shop-texture-host';
    host.innerHTML = '<img loading="lazy" decoding="async" class="sw-shape-img" alt=""><div class="shop-texture-layer"></div><div class="sw-shape-txt"></div>';
    inn.innerHTML = ''; inn.appendChild(host);
  }
  const img = host.querySelector('.sw-shape-img');
  if(p.img){ if(img.getAttribute('src')!==p.img) img.src = p.img; img.style.display = 'block'; img.style.objectFit = p.fit; } else { img.removeAttribute('src'); img.style.display = 'none'; }
  setShopTextureLayerClass(host.querySelector('.shop-texture-layer'), p.tex || 'none');
  const tx = host.querySelector('.sw-shape-txt'); tx.style.textAlign = p.align; tx.innerHTML = head + body;
  host.style.justifyContent = 'center';
  applyShopFrame(host, p.frame || 'none');
}
function swStyleEl(el, id, p, editing){
  el.dataset.wbox = p.box ? '1' : '0';
  el.dataset.wtheme = p.theme;
  if(p.color){ el.style.setProperty('--accent', p.color); el.style.setProperty('--accent-dim', p.color+'66'); }
  else { el.style.removeProperty('--accent'); el.style.removeProperty('--accent-dim'); }
  el.style.minHeight = p.mh ? p.mh+'px' : '';
  el.dataset.fixed = (p.mh>0) ? '1' : '0';
  if(swIsCustom(id)) swFillCustom(el, id, p);
  el.classList.toggle('sel', editing && swSel===id);
  el.querySelectorAll(':scope > .sw-bar, :scope > .sw-hres').forEach(x=>x.remove());
  if(editing){
    const d = T[LANG];
    const bar = document.createElement('div'); bar.className = 'sw-bar';
    bar.innerHTML = `<span class="g">⠿</span><span class="t">${escHtml(swTitleOf(id))}</span><button type="button" class="sw-gear">⚙ ${d.swiTitle.toUpperCase()}</button>`;
    const gear = bar.querySelector('.sw-gear');
    gear.addEventListener('pointerdown', e=> e.stopPropagation());
    gear.addEventListener('click', e=>{ e.stopPropagation(); swInspect(id); });
    bar.addEventListener('pointerdown', e=> swDragStart(e, id));
    el.appendChild(bar);
    if(!el.__tw){ el.__tw = 1; el.addEventListener('touchstart', swTouchStart, { passive:true }); }
    const hr = document.createElement('div'); hr.className = 'sw-hres'; hr.title = d.swiHeight; hr.innerHTML = '<i></i>';
    hr.addEventListener('pointerdown', e=> swResizeH(e, id));
    hr.addEventListener('dblclick', ()=>{ swLayout.items[id].mh = 0; swRender(); swRefreshInspector(); });
    el.appendChild(hr);
  }
}
function swRender(){
  const grid = $('shopWidgetGrid'), hold = $('swHold'); if(!grid || !hold || !swLayout) return;
  const d = T[LANG];
  const L = swEff();
  const editing = !!(swEditing && swOwner && swES);
  // 1re modification dans l'onglet mobile : la disposition passe d'AUTO à PERSONNALISÉE
  if(editing && swES.target==='m' && !swES.mCustom && JSON.stringify(swLayout)!==swES.mBase) swES.mCustom = true;
  grid.querySelectorAll('.sw').forEach(e=> hold.appendChild(e));
  Object.keys(swCustom).forEach(id=>{ if(!L.items[id]){ swCustom[id].remove(); delete swCustom[id]; } });
  grid.innerHTML = '';
  const addGap = idx => { if(!editing) return; const g = document.createElement('div'); g.className = 'swgap'; g.dataset.idx = idx; g.textContent = d.gapHint; grid.appendChild(g); };
  addGap(0);
  L.rows.forEach((row, ri)=>{
    const wrap = document.createElement('div'); wrap.className = 'rowwrap';
    const re = document.createElement('div'); re.className = 'rowx'; re.dataset.eq = row.eq ? '1' : '0';
    row.cols.forEach((col, ci)=>{
      const ce = document.createElement('div'); ce.className = 'colx' + (col.ids.length ? '' : ' spacer'); ce.style.flex = col.w+' 1 0%';
      if(!col.ids.length) ce.innerHTML = `<span>${d.spacerHint}</span>`;
      col.ids.forEach(id=>{
        const el = swEl(id); if(!el) return;
        swStyleEl(el, id, L.items[id] || swProp0(), editing);
        ce.appendChild(el);
      });
      if(editing && ci < row.cols.length-1){
        const sp = document.createElement('div'); sp.className = 'colsplit'; sp.innerHTML = '<i>⇔</i>';
        sp.addEventListener('pointerdown', e=> swSplitStart(e, ri, ci));
        ce.appendChild(sp);
      }
      re.appendChild(ce);
    });
    wrap.appendChild(re); grid.appendChild(wrap);
    addGap(ri+1);
  });
  // widgets masqués / non placés : en réserve, avec leur style à jour
  L.off.forEach(id=>{ const el = swEl(id); if(el) swStyleEl(el, id, L.items[id] || swProp0(), false); });
  grid.classList.toggle('editing', editing);
  const prev = editing && swES.target==='m' && !swMobile();
  grid.classList.toggle('mprev', prev);
  if(prev) grid.style.setProperty('--pw', (swPW-28)+'px'); else grid.style.removeProperty('--pw');
  document.body.classList.toggle('sw-medit', !!(editing && swMobile()));
  if(swRO){ swRO.observe(grid); grid.querySelectorAll('.sw').forEach(e=> swRO.observe(e)); }
  swRenderBar();
  swFit();
}
function swFitSoon(){ if(swRAF) return; swRAF = requestAnimationFrame(()=>{ swRAF = 0; swFit(); }); }
// Colonnes de cartes d'après la largeur réelle ; nombre de cartes d'après la hauteur ; colonnes vides masquées ; frames des formes recalées
function swBestCols(maxC, n){
  let best = 1, bw = 1e9;
  for(let c=Math.min(maxC,n); c>=1; c--){ const w = (c - n%c)%c; if(w <= 2) return c; if(w < bw){ bw = w; best = c; } }
  return best;
}
function swFitStats(sw, p){
  const g = sw.querySelector('.sx-grid'); if(!g) return;
  const items = [...g.children]; items.forEach(c=>{ c.style.display = ''; });
  g.classList.remove('sx-list','sx-cmp'); g.style.height=''; g.style.alignContent=''; g.style.gridTemplateRows='';
  if(!items.length) return;
  const inn = sw.querySelector('.sw-in'), cs = getComputedStyle(inn);
  const W = inn.clientWidth - (parseFloat(cs.paddingLeft)||0) - (parseFloat(cs.paddingRight)||0);
  const fixed = !!(p && p.mh>0);
  let want = items.length;
  if(p && p.sp==='auto' && !fixed) want = Math.min(items.length, W<260 ? 6 : W<560 ? 4 : W<900 ? 8 : 12);
  let avail = 0, gap = 0;
  const measure = (mode, maxC)=>{
    g.classList.remove('sx-list','sx-cmp'); if(mode) g.classList.add('sx-'+mode);
    const sc = mode==='list' ? 1 : swBestCols(maxC, want);
    g.style.setProperty('--sc', mode==='list' ? 1 : maxC);
    if(!fixed) return { mode, sc: mode==='list' ? 1 : swBestCols(maxC, want), vis: want, rows: Math.ceil(want/(mode==='list'?1:swBestCols(maxC,want))) };
    const top = g.getBoundingClientRect().top - inn.getBoundingClientRect().top;
    avail = p.mh - top - (parseFloat(cs.paddingBottom)||0) - (p.box?2:0);
    gap = parseFloat(getComputedStyle(g).rowGap)||0;
    const h1 = Math.max.apply(null, items.slice(0,6).map(c=>c.getBoundingClientRect().height)) || 1;
    const rows = Math.max(1, Math.floor((avail+gap)/(h1+gap)));
    const cols = mode==='list' ? 1 : maxC;
    const vis = Math.min(want, cols*rows);
    return { mode, sc: vis===want && mode!=='list' ? swBestCols(maxC, want) : cols, vis, rows: Math.min(rows, Math.ceil(vis/(vis===want && mode!=='list' ? swBestCols(maxC,want) : cols))) };
  };
  let best;
  if(W < 260) best = measure('list', 1);
  else {
    const n = measure('', Math.max(1, Math.min(6, Math.floor(W/170))));
    best = n;
    if(fixed && n.vis < want){
      const c = measure('cmp', Math.max(1, Math.min(5, Math.floor(W/175))));
      const l = measure('list', 1);
      [c,l].forEach(m=>{ if(m.vis > best.vis) best = m; });
    }
  }
  g.classList.remove('sx-list','sx-cmp'); if(best.mode) g.classList.add('sx-'+best.mode);
  g.style.setProperty('--sc', best.sc);
  items.forEach((c,i)=>{ c.style.display = i<best.vis ? '' : 'none'; });
  if(fixed && avail > 0){
    g.style.height = Math.floor(avail)+'px';
    if(best.mode==='list') g.style.gridTemplateRows = `repeat(${Math.ceil(best.vis/1)},minmax(0,1fr))`;
    else g.style.alignContent = 'space-evenly';
  }
  g.querySelectorAll('.sx-v').forEach(v=>{
    v.style.fontSize=''; const base = parseFloat(getComputedStyle(v).fontSize)||44; let f = base;
    while(v.scrollWidth > v.clientWidth+1 && f > 14){ f -= 2; v.style.fontSize = f+'px'; }
  });
}
function swFitAch(sw, p){
  const g = sw.querySelector('#shopAchvCard .achv-grid'); if(!g) return;
  const fixed = !!(p && p.mh>0);
  const items = [...g.children];
  const vb = sw.querySelector('#shopAchvViewAllBtn');
  if(!fixed){ g.style.gridTemplateColumns = ''; g.style.gridTemplateRows = ''; g.style.removeProperty('--bs'); if(vb) vb.style.visibility=''; return; }
  if(vb){ vb.hidden = false; vb.style.visibility = 'hidden'; }
  items.forEach(c=>{ c.style.display = ''; });
  const W = g.clientWidth, H = g.clientHeight, N = items.length, gap = 10, MIN = 64;
  if(!W || !H || !N) return;
  let best = null;
  for(let c=1; c<=N; c++){
    let r = Math.ceil(N/c);
    let th = (H-(r-1)*gap)/r;
    if(th < MIN){ r = Math.max(1, Math.floor((H+gap)/(MIN+gap))); th = (H-(r-1)*gap)/r; }
    const tw = (W-(c-1)*gap)/c, vis = Math.min(N, c*r), size = Math.min(tw, th);
    if(tw < MIN && c>1) continue;
    if(!best || vis>best.vis || (vis===best.vis && size>best.size)) best = { c, r, vis, size };
  }
  g.style.gridTemplateColumns = `repeat(${best.c}, minmax(0,1fr))`;
  g.style.gridTemplateRows = `repeat(${best.r}, minmax(0,1fr))`;
  g.style.setProperty('--bs', Math.round(best.size));
  items.forEach((c,i)=>{ c.style.display = i<best.vis ? '' : 'none'; });
  if(vb) vb.style.visibility = best.vis < N ? 'visible' : 'hidden';
}
function swFitItems(sw, id, p){
  if(id==='stats') return swFitStats(sw, p);
  if(id==='ach') return swFitAch(sw, p);
  const info = SW_LIST[id]; if(!info) return;
  const g = id==='ach' ? sw.querySelector('#shopAchvCard .achv-grid') : document.getElementById(info.grid); if(!g) return;
  const items = [...g.children].filter(c=> c.tagName!=='P' && !c.classList.contains('muted'));
  items.forEach(c=>{ c.style.display = ''; });
  if(!items.length) return;
  const fixed = !!(p && p.mh>0);
  let vis = items.length;
  if(fixed){
    const inn = sw.querySelector('.sw-in'), cs = getComputedStyle(inn), gs = getComputedStyle(g);
    const top = g.getBoundingClientRect().top - inn.getBoundingClientRect().top;
    const avail = p.mh - top - (parseFloat(cs.paddingBottom)||0) - (p.box?2:0);
    const gap = parseFloat(gs.rowGap) || 0;
    const colsN = (gs.gridTemplateColumns||'').split(' ').filter(Boolean).length || 1;
    const h1 = items[0].getBoundingClientRect().height || 1;
    const rows = Math.max(1, Math.floor((avail+gap)/(h1+gap)));
    vis = Math.min(items.length, colsN*rows);
  }
  if(p && p.n) vis = Math.min(vis, p.n);
  items.forEach((c,i)=>{ c.style.display = i<vis ? '' : 'none'; });
  if(info.more){ const m = document.getElementById(info.more); if(m){ const total = +g.dataset.total || items.length; m.hidden = total <= vis; } }
}
function swFit(){
  const grid = $('shopWidgetGrid'); if(!grid) return;
  const L = swEff();
  grid.querySelectorAll('.colx').forEach(c=>{
    const sws = [...c.querySelectorAll(':scope > .sw')];
    c.style.display = (sws.length && sws.every(s=> getComputedStyle(s).display==='none')) ? 'none' : '';
  });
  grid.querySelectorAll('.sw').forEach(sw=>{
    const inn = sw.querySelector('.sw-in'); if(!inn || sw.offsetParent===null) return;
    const id = sw.dataset.w, p = L.items[id];
    const cs = getComputedStyle(inn);
    const W = inn.clientWidth - parseFloat(cs.paddingLeft||0) - parseFloat(cs.paddingRight||0);
    if(W>0){
      const gap = 12, min = 150, ideal = 210;
      const cols = Math.max(1, Math.min(Math.floor((W+gap)/(min+gap)), Math.round(W/ideal)));
      sw.querySelectorAll('.marketplace-grid, .resource-request-grid').forEach(g=>{ g.style.setProperty('--cols', cols); });
    }
    if(SW_LIST[id]) swFitItems(sw, id, p);
    const host = sw.querySelector('.sw-shape');
    if(host){
      const w = host.clientWidth, h = host.clientHeight, fp = L.items[id];
      if(fp && fp.frame && (Math.abs(w-(+host.dataset.fw||0))>12 || Math.abs(h-(+host.dataset.fh||0))>12)){
        host.dataset.fw = w; host.dataset.fh = h;
        clearTimeout(host.__ft); host.__ft = setTimeout(()=>{ const l = host.querySelector(':scope > .shop-frame-layer'); if(l) delete l.dataset.built; applyShopFrame(host, fp.frame); }, 220);
      }
    }
  });
}
function swRenderBar(){
  const bar = $('shopLayoutBar'); if(!bar) return;
  const d = T[LANG], ph = swMobile();
  swRenderBottom();
  if(!swOwner){ bar.hidden = true; bar.innerHTML = ''; return; }
  bar.hidden = false;
  if(!swEditing || !swES){ bar.innerHTML = `<button type="button" class="lb-btn" onclick="swStartEdit()">▦ ${d.layoutBtn}</button>`; return; }
  const es = swES, m = es.target==='m';
  const state = m ? (es.mCustom
    ? `<span class="lb-state cu"><i></i><span><b>${d.stCustom}</b> · ${d.stCustomTxt}</span></span>`
    : `<span class="lb-state au"><i></i><span><b>${d.stAuto}</b> · ${d.stAutoTxt}</span></span>`) : '';
  if(ph){
    bar.innerHTML = `${state}${es.mCustom?`<button type="button" class="lb-btn" onclick="swResetAuto()">${d.resetAuto}</button>`:''}<span class="lb-lbl">${d.mHint}</span>`;
    return;
  }
  const hid = swLayout.off.map(id=>`<button type="button" class="lb-btn lb-chip" onclick="swRestore('${id}')">+ ${escHtml(swTitleOf(id))}</button>`).join('');
  const tabs = `<span class="lb-tabs"><button type="button" class="${m?'':'on'}" onclick="swSetTarget('pc')">${d.layoutTabPc}</button><button type="button" class="${m?'on':''}" onclick="swSetTarget('m')">${d.layoutTabM}</button></span>`;
  const pw = m ? `<span class="lb-pw"><span>${d.prevW}</span>${[360,390,430].map(n=>`<button type="button" class="${swPW===n?'on':''}" onclick="swSetPW(${n})">${n}</button>`).join('')}</span>` : '';
  const reset = m ? (es.mCustom ? `<button type="button" class="lb-btn" onclick="swResetAuto()">${d.resetAuto}</button>` : '') : `<button type="button" class="lb-btn" onclick="swReset()">${d.layoutReset}</button>`;
  bar.innerHTML = `${tabs}${state}${pw}<span class="lb-sp"></span>${hid?`<span class="lb-lbl" style="margin:0;flex:0 0 auto">${d.layoutHiddenLbl}</span>${hid}`:''}
    <button type="button" class="lb-btn" onclick="swAddCustom('n')">${d.layoutAddNote}</button>
    <button type="button" class="lb-btn" onclick="swAddCustom('s')">${d.layoutAddShape}</button>
    <button type="button" class="lb-btn" onclick="swAddCustom('d')">${d.layoutAddDiv}</button>
    ${reset}
    <button type="button" class="lb-btn" onclick="swCancel()">${d.layoutCancel}</button>
    <button type="button" class="lb-btn primary" onclick="swSave()">${d.layoutSave}</button>
    <span class="lb-lbl lb-hint">${m ? d.mHintDesk : d.layoutEditing}</span>`;
}
// Barre fixe en bas (téléphone, pendant l'édition) : ANNULER / + AJOUTER / ENREGISTRER
function swRenderBottom(){
  let b = document.getElementById('swBottom'), pop = document.getElementById('swAddPop');
  const on = !!(swEditing && swES && swOwner && swMobile());
  if(!on){ if(b) b.hidden = true; if(pop) pop.hidden = true; return; }
  const d = T[LANG];
  if(!b){ b = document.createElement('div'); b.id = 'swBottom'; document.body.appendChild(b); }
  if(!pop){ pop = document.createElement('div'); pop.id = 'swAddPop'; pop.hidden = true; document.body.appendChild(pop); }
  { const cs = getComputedStyle($('view-seller-shop')); const ac = cs.getPropertyValue('--accent').trim(), ad = cs.getPropertyValue('--accent-dim').trim(); if(ac) [b,pop].forEach(x=>{ x.style.setProperty('--accent', ac); x.style.setProperty('--accent-dim', ad || ac+'66'); }); }
  b.hidden = false;
  b.innerHTML = `<button type="button" onclick="swCancel()">${d.layoutCancel}</button><button type="button" onclick="swTogglePop()">${d.mAdd}</button><button type="button" class="p" onclick="swSave()">${d.layoutSave}</button>`;
  const hid = swLayout.off.map(id=>`<button type="button" onclick="swRestore('${id}');swTogglePop(false)">+ ${escHtml(swTitleOf(id))}</button>`).join('');
  pop.innerHTML = `<button type="button" onclick="swAddCustom('n');swTogglePop(false)">${d.layoutAddNote}</button><button type="button" onclick="swAddCustom('s');swTogglePop(false)">${d.layoutAddShape}</button><button type="button" onclick="swAddCustom('d');swTogglePop(false)">${d.layoutAddDiv}</button>${hid?`<div class="h">${d.layoutHiddenLbl}</div>${hid}`:''}`;
}
function swTogglePop(v){ const pop = document.getElementById('swAddPop'); if(!pop) return; pop.hidden = (v===undefined) ? !pop.hidden : !v; }
async function swStartEdit(){
  if(!swOwner) return;
  swEditing = true;
  swES = { target: swMobile() ? 'm' : 'pc', pc: swClone(swPC), m: swMC ? swClone(swMC) : null, mCustom: !!swMC, mBase: '' };
  swSetTarget(swES.target);
  try{ await loadShopUnlockCtx(); }catch(e){}
}
// Bascule entre l'édition de la disposition PC et celle du mobile (aperçu téléphone sur PC)
function swSetTarget(t){
  const es = swES; if(!es) return;
  swCloseInspector(); swTogglePop(false);
  es.target = t;
  if(t==='m'){
    if(!es.mCustom || !es.m){ es.mCustom = false; es.m = swAutoFrom(es.pc); es.mBase = JSON.stringify(es.m); }
    swLayout = es.m;
  } else swLayout = es.pc;
  swSel = null; swRender(); renderShopGrids(); renderShopStrip();
}
function swSetPW(n){ swPW = n; swRender(); }
function swEndEdit(){
  swCloseInspector(); swTogglePop(false);
  swEditing = false; swES = null; swSel = null; swLayout = swPC; swMobileCache = null;
  document.body.classList.remove('sw-grabbing');
}
function swCancel(){ swEndEdit(); swRender(); renderShopGrids(); renderShopStrip(); }
// PC : remet la disposition par défaut
function swReset(){ if(!swES) return; swCloseInspector(); swES.pc = swLayout = swDefault(); swRender(); renderShopGrids(); }
// Mobile : revient à la disposition automatique (déduite du PC)
async function swResetAuto(){
  const es = swES; if(!es || es.target!=='m') return;
  if(!await cuConfirm(T[LANG].resetAutoAsk)) return;
  swCloseInspector();
  es.mCustom = false; es.m = swAutoFrom(es.pc); es.mBase = JSON.stringify(es.m); swLayout = es.m;
  swRender(); renderShopGrids(); renderShopStrip();
}
function swDetach(L, id){
  const f = swFind(L, id);
  if(f){
    f.col.ids.splice(f.i, 1);
    if(!f.col.ids.length){
      const ci = f.row.cols.indexOf(f.col); f.row.cols.splice(ci, 1);
      if(f.row.cols.length){ const nb = f.row.cols[ci-1] || f.row.cols[ci]; nb.w += f.col.w; }
      else L.rows.splice(L.rows.indexOf(f.row), 1);
    }
  }
  L.off = L.off.filter(x=>x!==id);
}
function swHide(id){ swDetach(swLayout, id); swLayout.off.push(id); swCleanup(swLayout); if(swSel===id) swCloseInspector(); swRender(); }
function swRestore(id){ swLayout.off = swLayout.off.filter(x=>x!==id); swLayout.rows.push({ eq:0, cols:[{ w:12, ids:[id] }] }); swCleanup(swLayout); swRender(); const el = swEl(id); if(el) el.scrollIntoView({ block:'center', behavior:'smooth' }); }
function swAddCustom(kind){
  const d = T[LANG];
  const ids = Object.keys(swLayout.items).filter(i=> kind==='n' ? swIsNote(i) : kind==='d' ? swIsDiv(i) : swIsShape(i));
  if(ids.length >= SW_MAXCUSTOM){ toastShow(d.swiMax); return; }
  let k = 1; while(swLayout.items[kind+k]) k++;
  const id = kind+k;
  swLayout.items[id] = kind==='n'
    ? swCleanProps(id, { box:1, title:d.wNote, text:'' })
    : kind==='d' ? swCleanProps(id, { title:d.wDiv, ds:'line', align:'center' })
    : swCleanProps(id, { box:1, mh:200, title:'', text:'', tex:'grid', align:'center' });
  swLayout.rows.push({ eq:0, cols:[{ w:12, ids:[id] }] });
  swSel = id; swRender();
  const el = swEl(id); if(el) el.scrollIntoView({ block:'center', behavior:'smooth' });
  swInspect(id);
}
// ---- changement d'une propriété
function swSetStyle(id, t){ const p = swLayout.items[id]; if(!p) return; if(t==='none') p.box = 0; else { p.box = 1; p.theme = t; } swRender(); swInspect(id); }
function swSet(id, key, val, keep){
  const p = swLayout.items[id]; if(!p) return;
  p[key] = val;
  swRender();
  if(key==='n' || key==='mh') renderShopGrids();
  if(key==='sp') renderShopStrip();
  if(!keep) swInspect(id);
}
function swSetWM(id, w){
  const L = swLayout, f = swFind(L, id); if(!f) return;
  const row = f.row;
  if(w>=12){
    const crowded = row.cols.some(c=>c!==f.col && c.ids.length) || f.col.ids.length>1;
    if(crowded){ swDetach(L, id); L.rows.splice(L.rows.indexOf(row)+1, 0, { eq:0, cols:[{ w:12, ids:[id] }] }); }
    else { row.cols = [f.col]; f.col.w = 12; }
  } else if(row.cols.length===1){ f.col.w = 6; row.cols.push({ w:6, ids:[], sp:1 }); }
  swCleanup(L); swRender(); swInspect(id);
}
function swSetW(id, w){
  if(swMaxColsNow()===2) return swSetWM(id, w);
  const L = swLayout, f = swFind(L, id); if(!f) return;
  const row = f.row;
  if(w>=12){ row.cols = row.cols.filter(c=> !c.sp || c===f.col); }
  if(row.cols.length===1){ if(w<12){ f.col.w = w; row.cols.push({ w:12-w, ids:[], sp:1 }); } else f.col.w = 12; }
  else {
    const ci = row.cols.indexOf(f.col);
    const target = Math.max(SW_MINW, Math.min(12 - SW_MINW*(row.cols.length-1), w));
    let delta = target - f.col.w;
    const order = row.cols.map((_,k)=>k).filter(k=>k!==ci).sort((a,b)=> Math.abs(a-ci)-Math.abs(b-ci));
    for(const k of order){
      if(!delta) break;
      const c = row.cols[k];
      const take = delta>0 ? Math.min(delta, c.w-SW_MINW) : delta;
      c.w -= take; delta -= take;
    }
    f.col.w = target - delta;
  }
  swCleanup(L); swRender(); swInspect(id);
}
// ---- redimensionnement : séparateur entre colonnes
function swSplitStart(e, ri, ci){
  e.preventDefault(); e.stopPropagation();
  const row = swLayout.rows[ri]; if(!row) return;
  const a = row.cols[ci], b = row.cols[ci+1]; if(!a || !b) return;
  const sp = e.currentTarget, rowEl = sp.closest('.rowx'), cols = rowEl.querySelectorAll(':scope > .colx');
  const ca = cols[ci], cb = cols[ci+1];
  const unit = rowEl.getBoundingClientRect().width / 4, w1 = a.w, w2 = b.w, x0 = e.clientX;
  const tip = document.createElement('span'); tip.className = 'tip'; sp.appendChild(tip);
  try{ sp.setPointerCapture(e.pointerId); }catch(_){}
  document.body.classList.add('sw-grabbing');
  const mv = ev=>{
    const du = Math.round((ev.clientX - x0) / unit) * 3;
    const n1 = Math.max(SW_MINW, Math.min(w1+w2-SW_MINW, w1+du));
    a.w = n1; b.w = w1+w2-n1;
    ca.style.flex = a.w+' 1 0%'; cb.style.flex = b.w+' 1 0%';
    tip.textContent = a.w+'/12 · '+b.w+'/12'; swFitSoon();
  };
  const up = ()=>{ window.removeEventListener('pointermove', mv); document.body.classList.remove('sw-grabbing'); swRender(); swRefreshInspector(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up, { once:true }); window.addEventListener('pointercancel', up, { once:true });
}
// ---- redimensionnement : hauteur minimale (poignée en bas du widget)
function swResizeH(e, id){
  e.preventDefault(); e.stopPropagation();
  const el = swEl(id), p = swLayout.items[id]; if(!el || !p) return;
  const hr = e.currentTarget, h0 = el.getBoundingClientRect().height, y0 = e.clientY, d = T[LANG];
  const tip = document.createElement('span'); tip.className = 'tip'; hr.appendChild(tip);
  try{ hr.setPointerCapture(e.pointerId); }catch(_){}
  document.body.classList.add('sw-grabbing');
  const mv = ev=>{
    const h = swSnapH(h0 + ev.clientY - y0 + 1) || SW_HVALS[0];
    p.mh = h; el.style.minHeight = h+'px'; tip.textContent = d.swiHTip+' '+h+' px'; swFitSoon();
  };
  const up = ()=>{ window.removeEventListener('pointermove', mv); document.body.classList.remove('sw-grabbing'); swRender(); renderShopGrids(); swRefreshInspector(); };
  window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up, { once:true }); window.addEventListener('pointercancel', up, { once:true });
}
// ---- glisser-déposer : on attrape la barre du haut d'un widget ; un simple clic ouvre ses réglages
function swDragStart(e, id){
  if(e.pointerType==='touch') return;      // au doigt : appui long sur le widget (swTouchStart)
  if(e.button!==undefined && e.button!==0) return;
  if(e.target.closest('.sw-gear')) return;
  e.preventDefault();
  swDrag = { id, el:swEl(id), x0:e.clientX, y0:e.clientY, x:e.clientX, y:e.clientY, moved:false, target:null, drop:null };
  try{ e.currentTarget.setPointerCapture(e.pointerId); }catch(_){}
  window.addEventListener('pointermove', swDragMove);
  window.addEventListener('pointerup', swDragEnd, { once:true }); window.addEventListener('pointercancel', swDragEnd, { once:true });
}
function swDragMove(e){
  const D = swDrag; if(!D) return;
  D.x = e.clientX; D.y = e.clientY;
  if(!D.moved){
    if(Math.hypot(D.x-D.x0, D.y-D.y0) < 6) return;
    swDragActivate(D);
  }
  swDragUpdate();
}
function swDragActivate(D){
  D.moved = true;
  const grid = $('shopWidgetGrid');
  D.el.classList.add('dragging'); document.body.classList.add('sw-grabbing'); grid.classList.add('dragmode');
  D.drop = grid.querySelector(':scope > .sw-drop') || (()=>{ const x = document.createElement('div'); x.className = 'sw-drop'; grid.appendChild(x); return x; })();
  if(D.touch){
    let g = document.getElementById('swGhost'); if(!g){ g = document.createElement('div'); g.id = 'swGhost'; document.body.appendChild(g); }
    g.textContent = '⠿ ' + swTitleOf(D.id); g.style.display = 'block';
  }
  swScrollTimer = setInterval(()=>{
    const D2 = swDrag; if(!D2) return; const vh = window.innerHeight, top = 90, bot = D2.touch ? 150 : 80;
    if(D2.y<top) window.scrollBy(0, -(D2.touch?14:20)); else if(D2.y>vh-bot) window.scrollBy(0, D2.touch?14:20); else return;
    swDragUpdate();
  }, 30);
}
// ---- appui long au doigt (téléphone) : on maintient un widget pour le « saisir », puis on le déplace
function swTouchStart(e){
  if(!swEditing || !swOwner || swDrag || (e.touches && e.touches.length!==1)) return;
  if(e.target.closest && e.target.closest('.sw-gear, .sw-hres, .colsplit')) return;
  const t = e.touches[0], id = this.dataset.w; if(!id) return;
  const T0 = { id, x:t.clientX, y:t.clientY, x0:t.clientX, y0:t.clientY, timer:0 };
  swTouch = T0;
  T0.timer = setTimeout(()=>{
    if(swTouch!==T0) return;
    swTouch = null;
    const el = swEl(id); if(!el) return;
    swDrag = { id, el, x0:T0.x, y0:T0.y, x:T0.x, y:T0.y, moved:false, target:null, drop:null, touch:true };
    swDragActivate(swDrag); swDragUpdate();
    try{ if(navigator.vibrate) navigator.vibrate(18); }catch(_){}
  }, 380);
}
document.addEventListener('touchmove', e=>{
  const t = e.touches && e.touches[0]; if(!t) return;
  if(swDrag && swDrag.touch){ e.preventDefault(); swDrag.x = t.clientX; swDrag.y = t.clientY; swDragUpdate(); swMoveGhost(); return; }
  if(swTouch){ swTouch.x = t.clientX; swTouch.y = t.clientY; if(Math.hypot(t.clientX-swTouch.x0, t.clientY-swTouch.y0) > 10){ clearTimeout(swTouch.timer); swTouch = null; } }
}, { passive:false });
function swMoveGhost(){ const g = document.getElementById('swGhost'); if(g && swDrag) g.style.transform = `translate(${Math.round(swDrag.x)}px,${Math.round(swDrag.y)-58}px) translateX(-50%)`; }
function swTouchEnd(){
  const T0 = swTouch; swTouch = null;
  if(T0){ clearTimeout(T0.timer); if(Math.hypot(T0.x-T0.x0, T0.y-T0.y0) <= 10) swInspect(T0.id); return; }   // simple appui : réglages
  if(swDrag && swDrag.touch) swDragEnd();
}
document.addEventListener('touchend', swTouchEnd);
document.addEventListener('touchcancel', ()=>{ if(swTouch){ clearTimeout(swTouch.timer); swTouch = null; } if(swDrag && swDrag.touch){ swDrag.target = null; swDragEnd(); } });
function swHit(D){
  const grid = $('shopWidgetGrid'), x = D.x, y = D.y, me = 'sw-'+D.id;
  for(const g of grid.querySelectorAll(':scope > .swgap')){
    const r = g.getBoundingClientRect();
    if(y>=r.top-8 && y<=r.bottom+8 && x>=r.left && x<=r.right) return { type:'row', idx:+g.dataset.idx, rect:r };
  }
  for(const s of grid.querySelectorAll('.sw')){
    if(s.id===me || s.offsetParent===null) continue;
    const r = s.getBoundingClientRect();
    if(x>=r.left && x<=r.right && y>=r.top && y<=r.bottom){
      const u = (x-r.left)/r.width, v = (y-r.top)/r.height;
      const rowEl = s.closest('.rowx'), ncols = rowEl.querySelectorAll(':scope > .colx:not(.spacer)').length + rowEl.querySelectorAll(':scope > .colx.spacer').length;
      let side = null;
      if(ncols < swMaxColsNow()){ if(u<0.22) side = 'left'; else if(u>0.78) side = 'right'; }
      if(side) return { type:'side', ref:s.dataset.w, side };
      return { type: v<0.5 ? 'above' : 'below', ref:s.dataset.w };
    }
  }
  for(const c of grid.querySelectorAll('.colx')){
    const r = c.getBoundingClientRect();
    if(x>=r.left && x<=r.right && y>=r.top && y<=r.bottom){
      if(c.classList.contains('spacer')){
        const rows = c.closest('.rowx'), ri = [...grid.querySelectorAll('.rowx')].indexOf(rows), ci = [...rows.querySelectorAll(':scope > .colx')].indexOf(c);
        const col = swLayout.rows[ri] && swLayout.rows[ri].cols[ci];
        if(col) return { type:'into', col, rect:r };
      }
      const last = [...c.querySelectorAll(':scope > .sw')].filter(s=>s.id!==me).pop();
      if(last) return { type:'below', ref:last.dataset.w };
    }
  }
  return null;
}
function swShowDrop(D, t){
  const dr = D.drop; if(!dr) return;
  if(!t){ dr.style.display = 'none'; return; }
  const grid = $('shopWidgetGrid'), gr = grid.getBoundingClientRect(); let r;
  if(t.type==='row' || t.type==='into') r = { left:t.rect.left, top:t.rect.top, width:t.rect.width, height:t.rect.height };
  else {
    const s = swEl(t.ref), sr = s.getBoundingClientRect();
    if(t.type==='above') r = { left:sr.left, top:sr.top-9, width:sr.width, height:6 };
    else if(t.type==='below') r = { left:sr.left, top:sr.bottom+3, width:sr.width, height:6 };
    else { const cr = s.closest('.colx').getBoundingClientRect(), rr = s.closest('.rowx').getBoundingClientRect(); r = { left: t.side==='left' ? cr.left-12 : cr.right+6, top:rr.top, width:6, height:rr.height }; }
  }
  dr.style.cssText = `display:block;left:${r.left-gr.left-grid.clientLeft}px;top:${r.top-gr.top-grid.clientTop}px;width:${r.width}px;height:${r.height}px`;
}
function swDragUpdate(){ const D = swDrag; if(!D || !D.moved) return; D.target = swHit(D); swShowDrop(D, D.target); }
function swDragEnd(){
  window.removeEventListener('pointermove', swDragMove);
  clearInterval(swScrollTimer); swScrollTimer = null;
  const D = swDrag; swDrag = null; if(!D) return;
  { const g = document.getElementById('swGhost'); if(g) g.style.display = 'none'; }
  document.body.classList.remove('sw-grabbing');
  const grid = $('shopWidgetGrid'); if(grid) grid.classList.remove('dragmode');
  D.el.classList.remove('dragging'); if(D.drop) D.drop.style.display = 'none';
  if(!D.moved){ swInspect(D.id); return; }
  if(D.target) swMove(D.id, D.target);
  swRender(); swRefreshInspector();
}
function swMove(id, t){
  const L = swLayout, loc = swFind(L, id);
  if(t.ref===id) return;
  const origIdx = loc ? L.rows.indexOf(loc.row) : -1, origRow = loc ? loc.row : null;
  swDetach(L, id);
  if(t.type==='row'){
    let idx = t.idx;
    if(origRow && origIdx < idx && !L.rows.includes(origRow)) idx--;
    L.rows.splice(Math.max(0, Math.min(idx, L.rows.length)), 0, { eq:0, cols:[{ w:12, ids:[id] }] });
  } else if(t.type==='into'){
    if(L.rows.some(r=>r.cols.includes(t.col))){ t.col.ids.push(id); delete t.col.sp; }
    else L.rows.push({ eq:0, cols:[{ w:12, ids:[id] }] });
  } else {
    const f = swFind(L, t.ref);
    if(!f){ L.rows.push({ eq:0, cols:[{ w:12, ids:[id] }] }); }
    else if(t.type==='above') f.col.ids.splice(f.i, 0, id);
    else if(t.type==='below') f.col.ids.splice(f.i+1, 0, id);
    else {
      const row = f.row, ci = row.cols.indexOf(f.col), nc = { w:3, ids:[id] };
      const at = t.side==='left' ? ci : ci+1;
      let donor = f.col.w >= 6 ? f.col : row.cols.filter(c=>c.w>=6).sort((x,y)=>y.w-x.w)[0];
      if(f.col.w >= 9) nc.w = f.col.w >= 12 ? 6 : 3;
      else if(f.col.w === 6) nc.w = 3;
      if(f.col.w >= 12) { f.col.w -= 6; }
      else if(donor){ donor.w -= nc.w; }
      row.cols.splice(at, 0, nc);
    }
  }
  swCleanup(L);
}
// ---- panneau de réglages (grand, à droite)
function swInspEl(){
  let a = document.getElementById('swInspector');
  if(!a){ a = document.createElement('aside'); a.id = 'swInspector'; a.innerHTML = '<div class="swi-head"></div><div class="swi-body"></div><div class="swi-foot"></div>'; document.body.appendChild(a); }
  return a;
}
function swCloseInspector(){ const a = document.getElementById('swInspector'); if(a) a.classList.remove('open'); swSel = null; document.querySelectorAll('.sw.sel').forEach(e=>e.classList.remove('sel')); }
function swRefreshInspector(){ const a = document.getElementById('swInspector'); if(a && a.classList.contains('open') && swSel && swLayout.items[swSel]) swInspect(swSel, true); }
function swInspect(id, quiet){
  const p = swLayout.items[id]; if(!p) return;
  const d = T[LANG], a = swInspEl(), body = a.querySelector('.swi-body'), st = body.scrollTop;
  { const cs = getComputedStyle($('view-seller-shop')); const ac = cs.getPropertyValue('--accent').trim(), ad = cs.getPropertyValue('--accent-dim').trim(); if(ac){ a.style.setProperty('--accent', ac); a.style.setProperty('--accent-dim', ad || ac+'66'); } }
  swSel = id;
  document.querySelectorAll('.sw.sel').forEach(e=>e.classList.remove('sel'));
  const el = swEl(id); if(el) el.classList.add('sel');
  const f = swFind(swLayout, id), colW = f ? f.col.w : 12, mob = swMaxColsNow()===2;
  const PW = mob ? [[6,'½'],[12,'1/1']] : SW_PRESET_W;
  const opt = (on, js, label)=>`<button type="button" class="swi-opt ${on?'on':''}" onclick="${js}">${label}</button>`;
  const custom = swIsCustom(id), shape = swIsShape(id), cards = SW_CARDS.includes(id);
  const FS = ['S','M','L','XL','XXL'];
  let h = '';
  const div = swIsDiv(id);
  if(custom){
    h += `<div class="swi-sec"><div class="swi-h">${d.swiContent}</div>
      <label class="swi-field"><span>${d.swiTitleLbl}</span><input type="text" maxlength="60" value="${escHtml(p.title)}" oninput="swSet('${id}','title',this.value,true)"></label>
      ${div?'':`<label class="swi-field"><span>${d.swiTextLbl}</span><textarea maxlength="1200" oninput="swSet('${id}','text',this.value,true)">${escHtml(p.text)}</textarea></label>`}
      <div class="swi-h" style="margin-top:6px">${d.swiFontSize}</div><div class="swi-row">${FS.map((l,i)=>opt((p.fs||2)===i+1,`swSet('${id}','fs',${i+1})`,l)).join('')}</div>
      ${(shape||div)?`<div class="swi-h" style="margin-top:16px">${d.swiAlign}</div><div class="swi-row">${opt(p.align==='left',`swSet('${id}','align','left')`,d.swiLeft)}${opt(p.align==='center',`swSet('${id}','align','center')`,d.swiCenter)}${opt(p.align==='right',`swSet('${id}','align','right')`,d.swiRight)}</div>`:''}
    </div>`;
  }
  if(div) h += `<div class="swi-sec"><div class="swi-h">${d.swiDivStyle}</div><div class="swi-tiles">${SW_DS.map(k=>`<button type="button" class="swi-tile ${p.ds===k?'on':''}" onclick="swSet('${id}','ds','${k}')"><div class="swi-dsp"><div class="sw-div" data-ds="${k}" data-al="center"><span class="ln l"></span><span class="t">AA</span><span class="ln r"></span></div></div><span class="nm">${d['ds'+k.charAt(0).toUpperCase()+k.slice(1)]}</span></button>`).join('')}</div></div>`;
  if(id==='stats') h += `<div class="swi-sec"><div class="swi-h">${d.swiStatsPreset}</div><div class="swi-row">${SX_NAMES.map(n=>opt((p.sp||'basic')===n, `swSet('${id}','sp','${n}')`, d['sp'+n.charAt(0).toUpperCase()+n.slice(1)])).join('')}</div><p class="swi-note" style="margin-top:10px">${d.swiStatsNote}</p></div>`;
  h += `<div class="swi-sec"><div class="swi-h">${d.swiSize}</div>
    <div class="swi-h" style="font-size:.7rem;margin-bottom:8px;letter-spacing:2px">${d.swiWidth}</div>
    <div class="swi-row">${PW.map(([w,l])=>opt(colW===w, `swSetW('${id}',${w})`, l)).join('')}</div>
    <p class="swi-note" style="margin-top:10px">${mob?d.swiWNoteM:d.swiWNote}</p>
    ${div?'':`<div class="swi-h" style="font-size:.7rem;margin:14px 0 8px;letter-spacing:2px">${d.swiHeight}</div>
    <div class="swi-row">${SW_PRESET_H.map(([v,l])=>opt(p.mh===v, `swSet('${id}','mh',${v})`, v?l:d.swiAuto)).join('')}</div>`}
  </div>`;
  if(cards) h += `<div class="swi-sec"><div class="swi-h">${d.swiCards}</div><div class="swi-row">${SW_COUNTS.map(n=>opt((p.n||0)===n, `swSet('${id}','n',${n})`, n?n:d.swiAuto)).join('')}</div><p class="swi-note" style="margin-top:10px">${d.swiCardsNote}</p></div>`;
  if(!div) h += `<div class="swi-sec"><div class="swi-h">${d.swiStyle}</div><div class="swi-tiles">
    <button type="button" class="swi-tile ${!p.box?'on':''}" onclick="swSetStyle('${id}','none')"><div class="swi-none">∅</div><span class="nm">${d.thNone}</span></button>
    ${SW_THEMES.map(t=>`<button type="button" class="swi-tile ${p.box&&p.theme===t?'on':''}" onclick="swSetStyle('${id}','${t}')"><div class="swi-theme"><div class="sw" data-wbox="1" data-wtheme="${t}" ${p.color?`style="--accent:${p.color};--accent-dim:${p.color}66"`:''}><div class="sw-in">Aa</div></div></div><span class="nm">${d['th'+t.charAt(0).toUpperCase()+t.slice(1)]}</span></button>`).join('')}</div></div>`;
  h += `<div class="swi-sec"><div class="swi-h">${d.swiColor}</div><div class="swi-colors">${SW_COLORS.map(c=>`<button type="button" class="swi-sw ${p.color===c?'on':''}" style="background:${c||'var(--accent)'}" title="${c||d.swiShopCol}" onclick="swSet('${id}','color','${c}')">${c?'':'◎'}</button>`).join('')}<input type="color" value="${p.color||'#ffb020'}" title="${d.swiColor}" onchange="swSet('${id}','color',this.value)"></div></div>`;
  if(shape){
    h += `<div class="swi-sec"><div class="swi-h">${d.swiImage}</div><div class="swi-img"><div class="th" style="${p.img?`background-image:url('${escHtml(p.img)}')`:''}"></div><div class="swi-row" style="flex:1"><button type="button" class="swi-opt" onclick="document.getElementById('swiFile').click()">${d.swiPick}</button>${p.img?`<button type="button" class="swi-opt" onclick="swSet('${id}','img','')">${d.swiRemove}</button>`:''}</div></div>
      <input type="file" id="swiFile" accept="image/*" hidden onchange="swUploadImg('${id}',this)">
      ${p.img?`<div class="swi-row" style="margin-top:10px">${opt(p.fit==='cover',`swSet('${id}','fit','cover')`,d.swiFill)}${opt(p.fit==='contain',`swSet('${id}','fit','contain')`,d.swiContain)}</div>`:''}</div>
      <div class="swi-sec"><div class="swi-h">${d.swiTexture}</div><div class="swi-pick" id="swiTex"></div></div>
      <div class="swi-sec"><div class="swi-h">${d.swiFrames}</div><div class="swi-pick" id="swiFrm"></div></div>`;
  }
  a.querySelector('.swi-head').innerHTML = `<h3>${escHtml(swTitleOf(id))}</h3><button type="button" class="swi-x" onclick="swCloseInspector()" aria-label="${d.swiClose}">×</button>`;
  if(mob) h = `<div class="swi-mtag">${d.mSet}</div>` + h + `<p class="swi-note" style="margin:14px 0 0;text-align:center">${d.swiMNote}</p>`;
  body.innerHTML = h;
  a.querySelector('.swi-foot').innerHTML = `<button type="button" class="swi-opt" onclick="swHide('${id}')">${mob?d.swiHideM:d.swiHide}</button>${custom?`<button type="button" class="swi-opt danger" onclick="swDeleteCustom('${id}')">${d.swiDelete}</button>`:''}<button type="button" class="swi-opt on" onclick="swCloseInspector()">${d.swiClose}</button>`;
  if(shape){
    // mêmes composants que le sélecteur de la boutique : aperçus identiques (frames construites avant l'insertion, comme là-bas)
    const tw = body.querySelector('#swiTex');
    SHOP_TEXTURE_PRESETS.forEach(t=>{
      const ok = textureAllowed(t.key), on = (p.tex||'none')===t.key;
      const item = document.createElement('button'); item.type = 'button'; item.className = 'shop-texture-item'+(on?' active':'')+(ok?'':' locked');
      const swatch = document.createElement('div'); swatch.className = 'shop-texture-swatch';
      const layer = document.createElement('div'); layer.className = 'shop-texture-layer'; setShopTextureLayerClass(layer, t.key); swatch.appendChild(layer);
      const lbl = document.createElement('span'); lbl.className = 'shop-texture-lbl'; lbl.textContent = d[t.nameKey] || t.key;
      item.appendChild(swatch); item.appendChild(lbl);
      if(!ok){ const r = document.createElement('span'); r.className = 'shop-lock-req'; r.textContent = unlockRuleText(SHOP_TEXTURE_UNLOCKS[t.key]); item.appendChild(r); }
      item.addEventListener('click', ()=>{ if(!ok){ toastShow(d.lockedTip + unlockRuleText(SHOP_TEXTURE_UNLOCKS[t.key]), true); return; } swSet(id, 'tex', t.key==='none'?'':t.key); });
      tw.appendChild(item);
    });
    const fw = body.querySelector('#swiFrm');
    SHOP_FRAMES.forEach(fr=>{
      const ok = frameAllowed(fr.key), on = (p.frame||'none')===fr.key;
      const item = document.createElement('button'); item.type = 'button'; item.className = 'shop-frame-item'+(on?' active':'')+(ok?'':' locked');
      const sw = document.createElement('div'); sw.className = 'shop-frame-swatch'; applyShopFrame(sw, fr.key);
      const lbl = document.createElement('span'); lbl.className = 'shop-texture-lbl'; lbl.textContent = d[fr.nameKey] || fr.key;
      item.appendChild(sw); item.appendChild(lbl);
      if(!ok){ const r = document.createElement('span'); r.className = 'shop-lock-req'; r.textContent = unlockRuleText(fr.unlock); item.appendChild(r); }
      item.addEventListener('click', ()=>{ if(!ok){ toastShow(d.lockedTip + unlockRuleText(fr.unlock), true); return; } swSet(id, 'frame', fr.key==='none'?'':fr.key); });
      fw.appendChild(item);
    });
  }
  if(swMobile() && el){ requestAnimationFrame(()=>{ const r = el.getBoundingClientRect(); if(r.top > window.innerHeight*0.34 || r.top < 70) window.scrollBy({ top: r.top-90, behavior:'smooth' }); }); }
  requestAnimationFrame(()=>{ a.classList.add('open'); body.scrollTop = quiet ? st : (a.dataset.last===id ? st : 0); a.dataset.last = id; });
}
function swDeleteCustom(id){
  swDetach(swLayout, id); delete swLayout.items[id]; swCleanup(swLayout);
  if(swCustom[id]){ swCustom[id].remove(); delete swCustom[id]; }
  swCloseInspector(); swRender();
}
function swCompress(file){ return window.CUImg.shrink(file, { max:1400, q:.86 }); }
async function swUploadImg(id, input){
  const d = T[LANG], file = input.files && input.files[0]; if(!file) return;
  toastShow(d.swiUp);
  try{
    const blob = await swCompress(file);
    const ext = window.CUImg.ext(blob.type);
    const path = `${session.user.id}/w-${Date.now()}.${ext}`;
    const { error } = await sb.storage.from('marketplace-photos').upload(path, blob, { upsert:true, contentType:blob.type, cacheControl:'31536000' });
    if(error) throw error;
    const { data } = sb.storage.from('marketplace-photos').getPublicUrl(path);
    swSet(id, 'img', data.publicUrl);
  }catch(e){ console.error(e); toastShow(d.swiUpErr, true); }
  input.value = '';
}
async function swSave(){
  const d = T[LANG], es = swES; if(!es) return;
  swCloseInspector();
  const out = swClone(es.pc); swCleanup(out, false);
  if(es.mCustom && es.m){ const m = swClone(es.m); swCleanup(m, true); out.m = m; }
  const { error } = await sb.from('marketplace_shops').update({ layout: out }).eq('id', session.user.id);
  if(error){ console.error(error); toastShow(d.layoutErr); return; }
  swPC = swSanitize(out); swMC = out.m ? swSanitize(out.m, true) : null;
  if(swShop) swShop.layout = out;
  swEndEdit(); swLayout = swPC;
  swRender(); renderShopGrids(); renderShopStrip(); toastShow(d.layoutSaved);
}
// Redessine les 3 grilles de cartes depuis les caches (changement du nombre de cartes / du mode mobile)
function renderShopGrids(){
  if(!shopViewingSellerId || $('view-seller-shop').hidden) return;
  const d = T[LANG], isOwner = swOwner;
  const lcap = shopGridCap('listings'), bcap = shopGridCap('blueprints'), rcap = shopGridCap('requests');
  const L = isOwner ? myListingsCache : shopListingsCache;
  const lcard = isOwner ? myListingCardHtml : (l => mktCardHtml(l, shopSellerMapCache));
  const g1 = $('shopListingsGrid'); if(g1){ g1.innerHTML = L.length ? L.slice(0,lcap).map(lcard).join('') : `<p class="muted">${d.shopPageEmpty}</p>`; g1.dataset.total = L.length; }
  const m1 = $('shopListingsViewMoreBtn'); if(m1) m1.hidden = L.length <= lcap;
  const B = isOwner ? myBlueprintsCache : shopBlueprintsCache;
  const g2 = $('shopBlueprintsGrid'); if(g2){ g2.innerHTML = B.length ? B.slice(0,bcap).map(bp => blueprintCardHtml(bp, shopSellerMapCache, isOwner)).join('') : `<p class="muted">${d.noBlueprintsOwn}</p>`; g2.dataset.total = B.length; }
  const m2 = $('shopBlueprintsViewMoreBtn'); if(m2) m2.hidden = B.length <= bcap;
  const R = shopResourceRequestsCache || [];
  const rcard = isOwner ? ownResourceRequestCardHtml : visitorResourceRequestCardHtml;
  const g3 = $('shopResourceRequestsGrid'); if(g3){ g3.innerHTML = R.length ? R.slice(0,rcap).map(r => rcard(r)).join('') : `<p class="muted">${d.noResourceRequests}</p>`; g3.dataset.total = R.length; }
  const m3 = $('shopResourcesViewMoreBtn'); if(m3) m3.hidden = R.length <= rcap;
  swFit();
}
function shopLayoutInit(shop, isOwner){
  swCloseInspector(); swEditing = false; swES = null; swOwner = !!isOwner; swShop = shop || null; swDrag = null; swTouch = null; swMobileCache = null;
  document.body.classList.remove('sw-grabbing');
  { const raw = shop && shop.layout; swPC = swSanitize(raw); swMC = (raw && typeof raw==='object' && raw.m && typeof raw.m==='object') ? swSanitize(raw.m, true) : null; }
  swLayout = swPC;
  if(!swRO && window.ResizeObserver) swRO = new ResizeObserver(()=> swFitSoon());
  swRender();
}
let swLastMob = swMobile();
if(swMQ.addEventListener) swMQ.addEventListener('change', ()=>{ if(!swPC || swMobile()===swLastMob) return; swLastMob = swMobile(); if(swEditing) swEndEdit(); swMobileCache = null; swRender(); renderShopGrids(); renderShopStrip(); });
window.addEventListener('resize', swFitSoon);
function closeSellerShop(){ routeApp(); }

// --- CANDIDATURES VENDEUR (admin) ---
// Nettoie les notifications d'application admin (courier/seller) devenues orphelines : une demande déjà
// traitée par un autre admin ne disparaît de la base pour PERSONNE d'autre que celui qui l'a traitée — les
// autres admins gardaient donc une pastille bloquée à vie sur l'onglet "Manage" pour une candidature qui
// n'existe plus. On marque ici comme lue toute notif non lue de cette catégorie dont la candidature n'est
// plus dans la liste actuelle des demandes en attente.
async function cleanupStaleAdminAppNotifs(category, currentIds){
  if(!session) return;
  const { data: unreadRowsAll } = await sb.from('notifications').select('id,ref_id').eq('user_id',session.user.id).eq('category',category).eq('read',false);
  const staleIds = (unreadRowsAll||[]).filter(n => !n.ref_id || !currentIds.has(n.ref_id)).map(n=>n.id);
  if(staleIds.length){
    await sb.from('notifications').update({read:true}).in('id', staleIds);
    refreshNotifBadges();
  }
}
async function loadSellerApplications(){
  const box = $('sellerAppsList'); if(!box) return;
  const d = T[LANG];
  const [{ data, error }, unreadSet] = await Promise.all([
    sb.from('profiles').select('*').eq('seller_request', 'pending'),
    loadMsgUnreadSet('admin_seller_app')
  ]);
  if(error){ box.textContent = error.message; return; }
  cleanupStaleAdminAppNotifs('admin_seller_app', new Set((data||[]).map(p=>p.id)));
  if(!data || !data.length){ box.innerHTML = `<p class="muted">${d.noSellerApplications}</p>`; return; }
  box.innerHTML = data.map(p => {
    const isNew = unreadSet.has(p.id);
    const newDot = isNew ? `<span class="new-order-dot"></span>` : '';
    const hoverAttr = isNew ? ` onmouseenter="markAdminAppSeen('admin_seller_app','${p.id}', this)"` : '';
    return `
    <div class="order-card app-list-row"${hoverAttr}>
      ${newDot}
      <div style="flex:1; min-width:140px;">${displayName(p)}</div>
      <button class="btn-secondary" onclick="acceptSellerApp('${p.id}')">${d.acceptApp}</button>
      <button class="btn-logout" onclick="rejectSellerApp('${p.id}')">${d.rejectApp}</button>
    </div>
  `;
  }).join('');
}
async function acceptSellerApp(id){
  const { error } = await sb.from('profiles').update({ is_seller:true, seller_request:'accepted' }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep(); loadSellerApplications(); loadAdmin();
}
async function rejectSellerApp(id){
  const { error } = await sb.from('profiles').update({ seller_request:'rejected' }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep(); loadSellerApplications();
}

// --- RESET PROGRESSION (admin, par membre) ---
async function resetMemberProgression(id, name){
  const d = T[LANG];
  if(!await cuConfirm(d.confirmResetMember.replace('{name}', name))) return;
  const { error } = await sb.rpc('admin_reset_member_progression', { target_id: id });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  toastShow(d.progressionReset);
  loadAdmin();
}

// --- DASHBOARD COURSIER ---
function switchCourierTab(tab){
  $('tab-pending').classList.toggle('active', tab==='pending');
  $('tab-mine').classList.toggle('active', tab==='mine');
  $('tab-ach').classList.toggle('active', tab==='ach');
  $('courierPendingPane').hidden = tab!=='pending';
  $('courierMinePane').hidden = tab!=='mine';
  $('courierAchPane').hidden = tab!=='ach';
}
// Pastille numérique sur "Propositions reçues" = nombre de propositions en attente d'une décision.
function updateInquiriesBadge(rows){
  const badge = $('inquiriesCountBadge'); if(!badge) return;
  const pendingCount = (rows||[]).filter(r => r.status === 'pending').length;
  badge.textContent = pendingCount;
  badge.hidden = pendingCount === 0;
}
// --- DEMANDES DE RESSOURCES (seller demande à la communauté un item qu'il cherche à acheter) ---
async function createResourceRequest(){
  if(!session) return;
  const d = T[LANG];
  const item_name = $('resourceName').value.trim();
  const quantity = parseInt($('resourceQty').value,10) || 1;
  const priceRaw = $('resourcePrice').value;
  const price = priceRaw ? (parseFloat(priceRaw) || null) : null;
  const note = $('resourceNote').value.trim();
  if(!item_name){ alert('Erreur : renseigne une ressource recherchée.'); return; }
  bootOverlayStart(d.bootLinesResource);
  const { data, error } = await sb.from('resource_requests').insert({ seller_id: session.user.id, item_name, quantity, price, note: note || null, status: 'open' }).select().single();
  if(error){ await bootOverlayFinish(d.bootError+': '+error.message, true); return; }
  $('resourceName').value=''; $('resourceQty').value='1'; $('resourcePrice').value=''; $('resourceNote').value='';
  if(data) notifyAllUsersOfResourceRequest(data.id, session.user.id);
  await bootOverlayFinish(d.resourceRequestSaved);
  if(typeof effectiveView === 'function' && effectiveView() === 'client') clientTab = 'resources';
  routeApp();
}
let myResourceRequestsCache = [];
async function loadMyDesiredItems(){
  const box = $('myDesiredList'); if(!box || !session) return;
  const d = T[LANG];
  const { data, error } = await sb.from('resource_requests').select('*').eq('seller_id', session.user.id).order('created_at',{ascending:false});
  if(error){ box.textContent = error.message; return; }
  myResourceRequestsCache = data || [];
  box.innerHTML = myResourceRequestsCache.length ? myResourceRequestsCache.map(r => ownResourceRequestCardHtml(r)).join('') : `<p class="muted">${d.noMyDesired}</p>`;
}
function ownResourceRequestCardHtml(r){
  return wantedCardHtml(r, { attrs:` data-request="${r.id}"`, acts:`<button type="button" class="btn-secondary is-danger" onclick="deleteResourceRequest('${r.id}')">${T[LANG].deleteListingBtn}</button>` });
}
// Comme loadMyListings() : rafraîchit les données, et la grille "Objets recherchés" de la page boutique
// seulement quand c'est la sienne (page boutique = dashboard de gestion pour le propriétaire).
async function loadMyResourceRequests(){
  if(!session) return;
  const { data, error } = await sb.from('resource_requests').select('*').eq('seller_id', session.user.id).order('created_at',{ascending:false});
  if(error) return;
  myResourceRequestsCache = data || [];
  if(shopViewingSellerId === session.user.id && !$('view-seller-shop').hidden){
    shopResourceRequestsCache = myResourceRequestsCache;
    const d = T[LANG];
    const box = $('shopResourceRequestsGrid');
    if(box) box.innerHTML = myResourceRequestsCache.length ? myResourceRequestsCache.slice(0,3).map(r => ownResourceRequestCardHtml(r)).join('') : `<p class="muted">${d.noResourceRequests}</p>`;
    const moreBtn = $('shopResourcesViewMoreBtn');
    if(moreBtn) moreBtn.hidden = myResourceRequestsCache.length <= 3;
  }
}
function refreshShopAllResourcesFullIfOpen(){
  const fullBox = $('shopResourceRequestsGridFull');
  if(fullBox && !$('view-shop-all-resources').hidden){
    const d = T[LANG];
    fullBox.innerHTML = myResourceRequestsCache.length ? myResourceRequestsCache.map(r => ownResourceRequestCardHtml(r)).join('') : `<p class="muted">${d.noResourceRequests}</p>`;
  }
}
async function deleteResourceRequest(id){
  if(!await cuConfirm(T[LANG].confirmDeleteListing)) return;
  const { error } = await sb.from('resource_requests').delete().eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadMyResourceRequests();
  refreshShopAllResourcesFullIfOpen();
  if($('myDesiredList') && !$('view-client-dash').hidden) loadMyDesiredItems();
}
async function loadCourierData(){
  if(!session) return;
  if(window.__deliverySeq) return; // la séquence "livrée" recharge elle-même à la fin
  memoReset();
  if(!profile || !(profile.is_courier || profile.role === 'admin')){
    $('courierBlocked').hidden = false; $('courierDash').hidden = true; return;
  }
  $('courierBlocked').hidden = true; $('courierDash').hidden = false;
  renderCourierAvailToggle();
  renderCourierCompany();
  const { data: pending } = await sb.from('orders').select('*').eq('status','pending').order('created_at',{ascending:true});
  const { data: mine, error: mineErr } = await sb.rpc('my_courier_orders');
  if(mineErr) console.error('my_courier_orders:', mineErr);
  await renderAvailable(pending || []);
  await renderMyDeliveries(mine || []);
  renderCourierStats(pending || [], mine || []);
  checkAndRenderAchievements();
}
// Le shop du joueur est aussi son entreprise de livraison : mêmes nom, logo, couleur, texture et cadre
// sur sa page coursier. Les stats/succès/carrière coursier et vendeur restent complètement séparés.
async function renderCourierCompany(){
  const box = $('courierCompanyCard'); if(!box || !session) return;
  const d = T[LANG];
  const dash = $('view-courier-dash');
  let shop = null;
  try{ const r = await memoOnce('shopself:'+session.user.id, () => sb.from('marketplace_shops').select('*').eq('id', session.user.id).maybeSingle()); shop = r && r.data; }catch(e){}
  const col = normalizeShopColor(shop && shop.theme_color);
  if(dash){ dash.style.setProperty('--accent', col); dash.style.setProperty('--accent-dim', col + '55'); }
  box.innerHTML = companyBannerHtml({ kind:'courier', shop, p: profile ? { ...profile, id: session.user.id } : null, targetId: session.user.id, isOwner:true, rankHtml: `<div id="courierRankBar">${window.__lastCourierStats ? rankProgressHtml(window.__lastCourierStats.rankCount) : ''}</div>` });
  styleCompanyBanner(box.querySelector('.shop-banner-card'), shop);
  hydrateUpvotes(box);
}
async function renderCourierStats(pending, mine){
  const box = $('courierStats'); if(!box) return;
  const d = T[LANG];
  let delivered = 0, margin = 0;
  try{
    const data = await fetchCourierDeliveredRows(session.user.id);
    (data||[]).forEach(o => { delivered++; margin += Number(o.commission)||0; });
  }catch(e){}
  // Si la requête ne renvoie rien (RLS), on retombe sur ce que renvoie my_courier_orders.
  if(!delivered){ (mine||[]).filter(o=>o.status==='delivered').forEach(o=>{ delivered++; margin += Number(o.commission)||0; }); }
  const prog = (mine||[]).filter(o=>o.status!=='delivered' && o.status!=='cancelled').length;
  let rankCount = delivered;
  try{ const cs = await fetchCourierStats(); if(cs && typeof cs.deliveredCount === 'number') rankCount = cs.deliveredCount; }catch(e){}
  const prev = window.__lastCourierStats;
  const rb = $('courierRankBar'); if(rb) rb.innerHTML = rankProgressHtml(rankCount, prev ? prev.rankCount : undefined);
  // même bandeau que le Tableau des jobs (composant partagé CUKit.stripItems)
  if(!window.CUKit) return;
  box.innerHTML = window.CUKit.stripItems([[d.cStDel, delivered], [d.cStProg, prog], [d.cStMargin, fmtNum(margin), 'ok'], [d.cStOpen, (pending||[]).length]]);
  // Une livraison vient d'être validée : les compteurs montent en direct au lieu de sauter à la nouvelle valeur.
  if(prev && (delivered > prev.delivered || margin > prev.margin)){
    const vals = box.querySelectorAll('dt');
    if(vals[0] && delivered > prev.delivered) countUpTo(vals[0], prev.delivered, delivered, v => String(v));
    if(vals[2] && margin > prev.margin) countUpTo(vals[2], prev.margin, margin, v => fmtNum(v));
  }
  window.__lastCourierStats = { delivered, margin, rankCount };
}
function countUpTo(el, from, to, format){
  if(!el) return;
  el.classList.remove('stat-bump'); void el.offsetWidth; el.classList.add('stat-bump');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce){ el.textContent = format(to); return; }
  const t0 = performance.now(), dur = 900;
  el.textContent = format(from);
  const tick = now => {
    const k = Math.min(1, (now - t0)/dur);
    const e = 1 - Math.pow(1 - k, 3);
    el.textContent = format(Math.round(from + (to - from)*e));
    if(k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
async function renderAvailable(orders){
  adminAvailableOrdersCache = orders || [];
  const d=T[LANG]; const box=$('courierPendingPane');
  const currentIds = new Set(orders.map(o=>o.id));
  if(session){
    // Nettoie les notifications "commande en attente" orphelines (ex: anciennes notifs sans référence,
    // ou commandes déjà prises entre-temps) pour que la pastille de l'onglet ne reste pas bloquée.
    const { data: unreadRowsAll } = await sb.from('notifications').select('id,ref_id').eq('user_id',session.user.id).eq('category','courier_pending').eq('read',false);
    const staleNotifIds = (unreadRowsAll||[]).filter(n => !n.ref_id || !currentIds.has(n.ref_id)).map(n=>n.id);
    if(staleNotifIds.length){
      await sb.from('notifications').update({read:true}).in('id', staleNotifIds);
      refreshNotifBadges();
    }
  }
  if(!orders.length){ box.innerHTML = `<p class="muted" style="padding:20px 0">${d.noAvailable}</p>`; return; }
  const clientIds=[...new Set(orders.filter(o=>o.order_type!=='marketplace').map(o=>o.client_id))];
  const sellerIds=[...new Set(orders.filter(o=>o.order_type==='marketplace').map(o=>o.seller_id))];
  const [profs, sellerProfs, unreadRows] = await Promise.all([
    clientIds.length ? sb.from('profiles').select('id,discord_username,rsi_handle').in('id', clientIds).then(r=>r.data||[]) : [],
    sellerIds.length ? sb.from('profiles').select('id,discord_username,rsi_handle').in('id', sellerIds).then(r=>r.data||[]) : [],
    session ? sb.from('notifications').select('ref_id').eq('user_id',session.user.id).eq('category','courier_pending').eq('read',false).then(r=>r.data||[]) : []
  ]);
  const clients = {}; profs.forEach(p=>clients[p.id]=p);
  const sellers = {}; sellerProfs.forEach(p=>sellers[p.id]=p);
  const unreadSet = new Set(unreadRows.map(n=>n.ref_id));
  box.innerHTML = orders.map(o => {
    const isMkt = o.order_type === 'marketplace';
    const who = isMkt
      ? `${d.sellerFrom}<b>${displayName(sellers[o.seller_id])}</b>${o.buyer_handle ? ' → '+d.buyerTo+'<b>'+o.buyer_handle+'</b>' : ''}`
      : `${d.cClient} <b>${displayName(clients[o.client_id])}</b>`;
    const where = `${o.destination_system||'-'} · ${o.exact_location||'-'}`;
    const isNew = unreadSet.has(o.id);
    const newDot = isNew ? `<span class="new-order-dot"></span>` : '';
    const hoverAttr = isNew ? ` onmouseenter="markOrderNotifSeen('${o.id}', this)"` : '';
    const title = (o.items||[]).map(it=>`${escHtml(it.name)}`).slice(0,2).join(', ') + ((o.items||[]).length>2 ? ' +'+((o.items||[]).length-2) : '');
    return `
    <div class="mk-avl"${hoverAttr}>
      ${newDot}
      <div class="top">
        <div style="display:flex; flex-direction:column; gap:6px; min-width:0;">
          <span class="st">${title || '—'}${orderTagHtml(o)}</span>
          <span class="meta mk-del-sub">${who} · ${where}</span>
          ${o.deadline ? `<span class="meta">${d.cDeadline} ${formatDeadline(o.deadline)}</span>` : ''}
        </div>
        <div style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
          ${(profile && profile.role === 'admin' && !isMkt) ? `<button class="mk-btn ghost sm" style="border-color:var(--danger); color:var(--danger);" onclick="openAdminRemove('${o.id}')">${d.adminRemoveBtn}</button>` : ''}
          <button class="mk-btn" onclick="acceptOrder('${o.id}')">${d.accept}</button>
        </div>
      </div>
      <div class="mk-lines">
        ${(o.items||[]).map(it=>`<div class="li"><span>${escHtml(it.name)} ×${it.qty}</span><span>${it.price!=null ? fmt(it.price*it.qty) : ''}</span></div>`).join('')}
        <div class="mk-tot"><span>${d.cOrderTotal}</span><span>${fmt(o.total_price)}</span></div>
        <div class="mk-mar"><span>${d.cYourMargin}</span><span>${fmt(o.commission)}</span></div>
      </div>
    </div>
  `;
  }).join('');
}
async function markOrderNotifSeen(orderId, cardEl){
  const dot = cardEl.querySelector('.new-order-dot');
  if(!dot) return;
  dot.remove();
  cardEl.onmouseenter = null;
  if(!session) return;
  await sb.from('notifications').update({read:true}).eq('user_id',session.user.id).eq('category','courier_pending').eq('ref_id', orderId).eq('read',false);
  refreshNotifBadges();
}

// Systèmes traversés par l'itinéraire d'achat suggéré, par commande. On les garde AUSSI en mémoire (en plus
// de la colonne route_systems en base) : si l'écriture en base échoue en silence (droits d'accès, réseau,
// UEX indisponible au moment du calcul…), les succès basés sur l'itinéraire (Pyrolowda, This is the way)
// peuvent quand même être calculés au moment de la livraison.
const routeSystemsByOrder = {};
function saveRouteSystems(orderId, systems){
  routeSystemsByOrder[orderId] = systems.slice();
  sb.from('orders').update({ route_systems: systems }).eq('id', orderId).select('id').then(({ data, error }) => {
    if(error) console.error('[route_systems]', error);
    else if(!data || !data.length) console.warn('[route_systems] aucune ligne mise à jour (droits ?) pour', orderId);
  });
}
// S'assure que les systèmes de l'itinéraire d'une commande sont connus AVANT de la marquer livrée.
async function ensureRouteSystems(orderId){
  try{
    if(routeSystemsByOrder[orderId]) return;
    const cached = purchaseRouteCache[orderId];
    if(cached && cached.route && cached.route.systems && cached.route.systems.length){ saveRouteSystems(orderId, cached.route.systems); return; }
    const o = (courierMineOrdersCache || []).find(x => x.id === orderId);
    if(!o || o.order_type === 'marketplace') return;
    const route = await buildPurchaseRoute(o);
    if(route.systems && route.systems.length) saveRouteSystems(orderId, route.systems);
  }catch(e){ console.error('[ensureRouteSystems]', e); }
}

// --- ADMIN : retirer une commande en attente non conforme (+ message au client) ---
let adminRemoveOrderId = null;
let adminAvailableOrdersCache = [];
function openAdminRemove(orderId){
  if(!profile || profile.role !== 'admin') return;
  const d = T[LANG];
  adminRemoveOrderId = orderId;
  const o = (adminAvailableOrdersCache || []).find(x => x.id === orderId);
  $('adminRemoveTitle').textContent = d.adminRemoveTitle;
  $('adminRemoveIntro').textContent = d.adminRemoveIntro;
  $('adminRemoveReasonLbl').textContent = d.adminRemoveReasonLbl;
  $('adminRemoveConfirmBtn').textContent = d.adminRemoveConfirm;
  $('adminRemoveReason').value = d.adminRemoveDefaultReason;
  $('adminRemoveSummary').textContent = o ? (o.items||[]).map(it => `${it.name} ×${it.qty}`).join(', ') : '';
  $('adminRemoveOverlay').hidden = false;
}
function closeAdminRemove(){ $('adminRemoveOverlay').hidden = true; adminRemoveOrderId = null; }
async function confirmAdminRemove(){
  if(!adminRemoveOrderId || !profile || profile.role !== 'admin') return;
  const reason = ($('adminRemoveReason').value || '').trim();
  const btn = $('adminRemoveConfirmBtn'); btn.disabled = true;
  const { error } = await sb.rpc('admin_remove_order', { p_order_id: adminRemoveOrderId, p_reason: reason });
  btn.disabled = false;
  if(error){ alert('Erreur : ' + fullErrText(error)); return; }
  closeAdminRemove();
  toastShow(T[LANG].adminRemoveDone);
  loadCourierData();
}
// --- CLIENT : popup à la connexion quand un admin a retiré une de ses commandes ---
let removedOrdersChecked = false, removedOrdersPending = [];
// Charge les retraits non lus du client et affiche (ou met à jour) la fenêtre. Appelé à la connexion ET en
// temps réel quand un admin retire une commande pendant que le client est sur le site.
async function loadRemovedOrders(){
  if(!session) return;
  try{
    const { data, error } = await sb.from('order_removals').select('*').eq('client_id', session.user.id).eq('seen', false).order('created_at', { ascending:true });
    if(error || !data || !data.length) return;
    removedOrdersPending = data;
    const d = T[LANG];
    const allCancelled = data.every(r => r.kind === 'cancelled');
    $('removedOrderTitle').textContent = allCancelled ? d.cancelledDeliveryTitle : d.removedOrderTitle;
    $('removedOrderIntro').textContent = allCancelled ? d.cancelledDeliveryIntro : d.removedOrderIntro;
    $('removedOrderOk').textContent = d.removedOrderOk;
    $('removedOrderList').innerHTML = data.map(r => `
      <div class="mk-box" style="padding:12px 14px;">
        <div class="mk-del-title" style="font-size:22px;">${(r.items||[]).map(it => escHtml(it.name) + ' ×' + (it.qty||1)).join(', ') || '—'}</div>
        ${r.destination ? `<div class="mk-del-sub">${escHtml(r.destination)}</div>` : ''}
        <div class="mk-lbl" style="margin-top:8px;"><span class="sl">//</span> ${d.removedOrderMsgLbl}</div>
        <div style="margin-top:4px; white-space:pre-wrap;">${escHtml(r.kind === 'cancelled' ? d.cancelledDeliveryMsg : (r.reason || ''))}</div>
      </div>`).join('');
    $('removedOrderOverlay').hidden = false;
  }catch(e){ console.error('[order_removals]', e); }
}
async function checkOrderRemovals(){
  if(removedOrdersChecked || !session) return;
  removedOrdersChecked = true;
  await loadRemovedOrders();
}
async function dismissRemovedOrders(){
  $('removedOrderOverlay').hidden = true;
  const ids = removedOrdersPending.map(r => r.id); removedOrdersPending = [];
  if(ids.length){ try{ await sb.from('order_removals').update({ seen:true }).in('id', ids); }catch(e){} }
  try{ if(session) await sb.from('notifications').update({ read:true }).eq('user_id', session.user.id).eq('category','client_order_removed').eq('read', false); }catch(e){}
}
let justAcceptedOrderId = null;
// Commande actuellement affichée "en grand" dans l'onglet ATTRIBUÉES, les autres restant en petite liste cliquable.
let activeDeliveryId = null;
let courierMineOrdersCache = [];
let courierMineClientsCache = {};
async function renderMyDeliveries(orders){
  const d=T[LANG]; const box=$('courierMinePane');
  courierMineOrdersCache = orders;
  if(!orders.length){ box.innerHTML = `<p class="muted" style="padding:20px 0">${d.noDeliveries}</p>`; activeDeliveryId = null; return; }
  const clientIds=[...new Set(orders.filter(o=>o.order_type!=='marketplace').map(o=>o.client_id))];
  const profs = clientIds.length ? await sb.from('profiles').select('id,discord_username,rsi_handle').in('id', clientIds).then(r=>r.data||[]) : [];
  const clients = {}; profs.forEach(p=>clients[p.id]=p);
  courierMineClientsCache = clients;
  // La commande qui vient d'être acceptée devient la commande principale ; sinon on garde celle déjà affichée
  // si elle existe toujours, sinon on retombe sur la première de la liste.
  if(justAcceptedOrderId && orders.find(o=>o.id===justAcceptedOrderId)){
    activeDeliveryId = justAcceptedOrderId;
  } else if(!orders.find(o=>o.id===activeDeliveryId)){
    activeDeliveryId = orders[0].id;
  }
  renderMyDeliveriesView();
  justAcceptedOrderId = null;
  // Pré-calcule l'itinéraire d'achat de TOUTES les commandes acceptées (pas seulement celle affichée en grand),
  // en tâche de fond, pour qu'un changement de commande principale soit instantané.
  // Élargi à accepted/purchased/in_transit (pas seulement "accepted") : certaines commandes changent de statut
  // avant que ce calcul en tâche de fond ait eu le temps de tourner une première fois, ce qui laissait
  // route_systems vide pour toujours une fois la commande livrée (et donc les achievements liés à un
  // système jamais débloqués). Plusieurs passages possibles tant que la commande est encore active.
  orders.filter(o => o.order_type !== 'marketplace' && ['accepted','purchased','in_transit'].includes(o.status) && !purchaseRouteCache[o.id]).forEach(async o => {
    try{
      const route = await buildPurchaseRoute(o);
      purchaseRouteCache[o.id] = { order: o, route };
      // Sauvegarde les systèmes de l'itinéraire suggéré sur la commande : sert à l'achievement
      // "This is the way" (itinéraire + lieu de livraison couvrant les 3 systèmes).
      if(route.systems && route.systems.length){ saveRouteSystems(o.id, route.systems); }
      if(o.id === activeDeliveryId) renderMyDeliveriesView();
    }catch(e){ console.error('[buildPurchaseRoute] exception:', e); }
  });
}
// Change la commande affichée "en grand" (appelé au clic sur une ligne de la petite liste).
function setActiveDelivery(id){
  activeDeliveryId = id;
  renderMyDeliveriesView();
}
function renderMyDeliveriesView(){
  const d=T[LANG]; const box=$('courierMinePane');
  const orders = courierMineOrdersCache, clients = courierMineClientsCache;
  const active = orders.find(o=>o.id===activeDeliveryId) || orders[0];
  if(!active){ box.innerHTML = `<p class="muted" style="padding:20px 0">${d.noDeliveries}</p>`; return; }
  const others = orders.filter(o=>o.id!==active.id);
  const othersHtml = others.length ? `
    <div class="mk-others">
      <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:6px; flex-wrap:wrap; gap:6px;">
        <span class="mk-lbl"><span class="sl">//</span> ${d.cOthers.replace('{n}', others.length)}</span>
        <span style="font-size:12px; letter-spacing:1px; color:var(--muted);">${d.cClickRow}</span>
      </div>
      ${others.map(o => deliveryMiniRowHtml(o, clients, false)).join('')}
    </div>` : '';
  box.innerHTML = `<div style="display:flex; flex-direction:column; gap:36px;">
    <div style="display:flex; flex-direction:column; gap:12px;">
      <span class="mk-lbl"><span class="sl">//</span> ${d.cActive}</span>
      <div class="delivery-main-wrap" id="deliveryMainWrap">${deliveryMainCardHtml(active, clients)}</div>
    </div>${othersHtml}</div>`;
  const mainWrap = document.getElementById('deliveryMainWrap');
  if(mainWrap){
    mainWrap.classList.remove('delivery-main-enter');
    void mainWrap.offsetWidth;
    mainWrap.classList.add('delivery-main-enter');
  }
  animateShipTracks(box);
}
function mkRouteHtml(o, cached){
  const d=T[LANG];
  const dest = o.exact_location ? `${o.exact_location}, ${o.destination_system}` : (o.destination_system || '-');
  let body;
  if(!cached){
    body = `<div class="route-loading-note">${d.routeLoading}</div>`;
  } else {
    const route = cached.route;
    if(!route.stops.length && !route.unresolved.length) return '';
    const stops = route.stops.map((st, i) => `
      <div class="mk-rstop">
        <div class="mk-rnum">${i+1}</div>
        <div class="mk-rbody">
          <span class="mk-rplace">${escHtml(st.place)}${st.system ? ' — '+escHtml(st.system) : ''}</span>
          ${st.items.map(it => `<span class="mk-ritem">${escHtml(it.name)} x${it.qty} — ${fmt(it.price)}${it.terminal ? ' ('+escHtml(it.terminal)+')' : ''}</span>`).join('')}
        </div>
      </div>
      <div class="mk-rarrow">↓</div>`).join('');
    body = `${stops}
      <div class="mk-rstop dest">
        <div class="mk-rnum">${route.stops.length+1}</div>
        <div class="mk-rbody"><span class="mk-rplace">${d.routeDeliveryStop} — ${escHtml(dest)}</span></div>
      </div>
      ${route.hasCommodity ? `<div class="route-unresolved">${d.commodityQualityShort}</div>` : ''}
      ${route.unresolved.length ? `<div class="route-unresolved">${d.routeUnresolvedNote} ${route.unresolved.map(escHtml).join(', ')}</div>` : ''}`;
  }
  return `<div class="mk-del-col" style="gap:12px;">
    <div class="mk-route-h"><span>${d.cRoute}</span></div>
    ${body}
  </div>`;
}
function orderTagHtml(o){
  const d=T[LANG];
  if(!o || o.order_type !== 'marketplace') return '';
  return isDesiredOrder(o) ? `<span class="desired-tag">${d.desiredBadge}</span>` : `<span class="desired-tag mkt-tag">${d.marketplaceTag}</span>`;
}
function isDesiredOrder(o){ return !!(o && o.items && o.items[0] && o.items[0].desired); }
function deliveryMainCardHtml(o, clients){
  const d=T[LANG];
  const isMkt = o.order_type === 'marketplace';
  let btn = '';
  if(o.status==='accepted' && !isMkt) btn = `<button class="mk-btn" onclick="advanceOrder('${o.id}','purchased')">${d.cNextPurchased}</button>`;
  else if(o.status==='accepted' && isMkt) btn = `<button class="mk-btn" onclick="advanceOrder('${o.id}','in_transit')">${d.cNextTransit}</button>`;
  else if(o.status==='purchased') btn = `<button class="mk-btn" onclick="advanceOrder('${o.id}','in_transit')">${d.cNextTransit}</button>`;
  else if(o.status==='in_transit') btn = `<button class="mk-btn" onclick="advanceOrder('${o.id}','delivered')">${d.cNextDelivered}</button>`;
  const clientId = isMkt ? null : o.client_id;
  const msgBtn = clientId ? `<button class="mk-btn ghost sm" onclick="openMsgThreadWithUser('${clientId}')">${d.cMsgClient}</button>` : '';
  const who = isMkt ? (o.buyer_handle ? `${d.buyerTo}<b>${escHtml(o.buyer_handle)}</b>` : '') : `${d.cClient} <b>${displayName(clients[o.client_id])}</b>`;
  const where = `${o.destination_system||'-'} · ${o.exact_location||'-'}`;
  const title = (o.items||[]).map(it=>escHtml(it.name)).slice(0,2).join(', ') + ((o.items||[]).length>2 ? ' +'+((o.items||[]).length-2) : '');
  const justAccepted = o.id === justAcceptedOrderId ? ' just-accepted' : '';
  const showRoute = !isMkt && ['accepted'].includes(o.status);
  const routeHtml = showRoute ? mkRouteHtml(o, purchaseRouteCache[o.id]) : '';
  return `
    <div class="mk-box mk-del${justAccepted}">
      <div class="mk-del-head">
        <div style="display:flex; flex-direction:column; gap:6px; min-width:0;">
          <span class="mk-del-title">${title || '—'}${orderTagHtml(o)}</span>
          <span class="mk-del-sub">${who}${who ? ' · ' : ''}${where}</span>
          ${o.deadline ? `<span class="mk-del-sub"><span style="color:var(--accent)">//</span> ${d.cDeadline.replace('// ','')} ${formatDeadline(o.deadline)}</span>` : ''}
        </div>
        <div class="mk-del-actions">${msgBtn}${btn}</div>
      </div>
      ${shipTrackHtml(o)}
      <div class="mk-del-cols">
        <div class="mk-del-col">
          <span class="mk-lbl"><span class="sl">//</span> ${d.cCargo}</span>
          <div class="mk-lines">
            ${(o.items||[]).map(it=>`<div class="li"><span>${escHtml(it.name)} ×${it.qty}</span><span>${it.price!=null ? fmt(it.price*it.qty) : ''}</span></div>`).join('')}
            ${o.total_price!=null ? `<div class="mk-tot"><span>${d.cOrderTotal}</span><span>${fmt(o.total_price)}</span></div>` : ''}
            <div class="mk-mar"><span>${d.cYourMargin}</span><span>${fmt(o.commission)}</span></div>
          </div>
        </div>
        ${routeHtml}
      </div>
      <div class="mk-release"><button class="mk-btn mute sm" style="border:none; padding:6px 0;" onclick="releaseOrder('${o.id}')">${d.cRelease}</button></div>
    </div>`;
}
function deliveryMiniRowHtml(o, clients, isActive){
  const d=T[LANG];
  const isMkt = o.order_type === 'marketplace';
  const name = isMkt ? (o.buyer_handle || '—') : displayName(clients[o.client_id]);
  const dest = `${o.destination_system||'-'} · ${o.exact_location||'-'}`;
  const moving = o.status==='in_transit' || o.status==='purchased';
  return `
    <div class="mk-orow" onclick="setActiveDelivery('${o.id}')">
      <span class="s" style="color:${moving ? 'var(--text)' : 'var(--muted)'}">${moving ? '▸' : '·'} ${d.statusLabels[o.status]}</span>
      <span class="n">${name}</span>
      <span class="d">${dest}</span>
      <span class="m">${fmt(o.commission)}</span>
    </div>`;
}
function fullErrText(error){
  return [error.message, error.details, error.hint, error.code ? ('code: '+error.code) : ''].filter(Boolean).join('\n');
}
async function acceptOrder(id){
  const { data, error } = await sb.rpc('accept_order', { order_id: id });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  const row = data && data[0];
  if(!row){ toastShow(T[LANG].orderAlreadyTaken); sweep(); loadCourierData(); return; }
  pushNotification(row.client_id, 'client_orders');
  justAcceptedOrderId = id;
  switchCourierTab('mine');
  toastShow(T[LANG].orderAccepted);
  sweep(); loadCourierData();
}

// Séquence de validation d'une livraison (côté coursier), jouée AVANT le rechargement du tableau de bord.
function deliveredSequenceFx(orderId, commission){
  return new Promise(resolve => {
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
    const card = document.querySelector('#deliveryMainWrap .mk-del');
    if(!card || reduce){ resolve(); return; }
    const d = T[LANG];
    const btn = card.querySelector('.mk-del-actions .mk-btn:not(.ghost)');
    // 1) le bouton se charge (couche qui se remplit, comme l'upvote) puis passe au vert
    if(btn){
      btn.classList.add('fx-busy');
      const ov = document.createElement('span');
      ov.className = 'upv-ov'; ov.setAttribute('data-tex','none');
      ov.style.setProperty('--dur','.75s'); ov.style.setProperty('--ease','cubic-bezier(.4,0,.2,1)');
      ov.style.justifyContent = 'center';
      ov.innerHTML = btn.innerHTML;
      const pat = document.createElement('span'); pat.className = 'upv-pat'; ov.appendChild(pat);
      btn.appendChild(ov);
      const head = document.createElement('span'); head.className = 'upv-head';
      head.style.setProperty('--dur','.75s'); head.style.setProperty('--ease','cubic-bezier(.4,0,.2,1)');
      btn.appendChild(head);
      setTimeout(() => { ov.remove(); head.remove(); btn.classList.add('fx-done'); btn.textContent = '✓ ' + String((d.statusShort && d.statusShort.delivered) || 'Delivered').toUpperCase(); }, 780);
    }
    // 2) la barre de progression va jusqu'au bout, le vaisseau arrive
    const track = card.querySelector('.ship-track');
    if(track){
      const fill = track.querySelector('.rail-fill'); if(fill) fill.style.width = '100%';
      const ship = track.querySelector('.ship-icon'); if(ship) ship.style.left = '100%';
      track.querySelectorAll('.stage').forEach(st => st.classList.add('done'));
      track.querySelectorAll('.stage-label').forEach(st => st.classList.add('done'));
    }
    // 3) la carte passe au vert, un contour vert fait le tour du cadre
    setTimeout(() => {
      card.classList.add('del-done');
      const ring = document.createElement('span'); ring.className = 'upv-ring';
      ring.style.setProperty('--accent','#3dff7a'); ring.style.setProperty('--dur','1.2s'); ring.style.borderRadius = '6px';
      card.appendChild(ring);
      setTimeout(() => ring.remove(), 1300);
    }, 600);
    // 4) la marge gagnée est mise en avant et monte au-dessus de la ligne
    setTimeout(() => {
      const mar = card.querySelector('.mk-mar');
      if(mar){
        mar.classList.add('del-pop');
        const cr = card.getBoundingClientRect(), mr = mar.getBoundingClientRect();
        const fl = document.createElement('div'); fl.className = 'del-float';
        fl.textContent = '+' + fmtNum(Number(commission) || 0) + ' aUEC';
        fl.style.left = (mr.right - cr.left - 4) + 'px'; fl.style.top = (mr.top - cr.top - 6) + 'px';
        card.appendChild(fl); setTimeout(() => fl.remove(), 1800);
        pixelBurst(mar, 16);
      } else { pixelBurst(card, 16); }
    }, 900);
    setTimeout(resolve, 2500);
  });
}
async function advanceOrder(id, next){
  // Avant de marquer livrée : on s'assure de connaître les systèmes de l'itinéraire (en parallèle du reste).
  const routeReady = next === 'delivered' ? ensureRouteSystems(id) : null;
  const { data, error } = await sb.rpc('advance_order', { order_id: id, new_status: next });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  const row = data && data[0];
  if(row) pushNotification(row.client_id, 'client_orders');
  if(row && next === 'purchased') notifyDiscordPurchased(row);
  if(row && row.order_type === 'marketplace' && next === 'delivered'){
    const { data: inq } = await sb.from('marketplace_inquiries').select('requested_qty').eq('order_id', id).maybeSingle();
    await sb.from('marketplace_inquiries').update({ status:'completed', updated_at: new Date().toISOString() }).eq('order_id', id);
    // Vente au stock : le stock a déjà été décrémenté (ou l'annonce déjà retirée) au moment de l'acceptation, on n'y retouche pas ici.
    const isStockSale = inq && inq.requested_qty != null;
    if(!isStockSale && row.listing_id) await sb.from('marketplace_listings').update({ is_deleted: true }).eq('id', row.listing_id);
  }
  if(next === 'delivered'){
    const cached = (courierMineOrdersCache || []).find(o => o.id === id);
    window.__deliverySeq = true;
    try{ await deliveredSequenceFx(id, (row && row.commission != null) ? row.commission : (cached && cached.commission)); }catch(e){}
    window.__deliverySeq = false;
  }
  if(routeReady){ try{ await routeReady; }catch(e){} }
  sweep(); loadCourierData();
}
async function releaseOrder(id){
  if(!await cuConfirm(T[LANG].confirmReleaseOrder)) return;
  const { data, error } = await sb.rpc('release_order', { order_id: id });
  if(error){ alert('Erreur : '+fullErrText(error)); return; }
  const row = data && data[0];
  if(row) pushNotification(row.client_id, 'client_orders');
  sweep(); loadCourierData();
}

// --- ACHIEVEMENTS COURSIER ---
const ACHV_ICONS = {
  first_delivery: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="5" y="2" width="6" height="2"/><rect x="4" y="4" width="8" height="4"/><rect x="6" y="8" width="4" height="2"/><rect x="5" y="10" width="6" height="2"/><rect x="3" y="12" width="10" height="2"/></g></svg>`,
  five_deliveries: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="7" y="1" width="2" height="2"/><rect x="7" y="13" width="2" height="2"/><rect x="1" y="7" width="2" height="2"/><rect x="13" y="7" width="2" height="2"/><rect x="5" y="5" width="6" height="6"/></g></svg>`,
  veteran: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="4" y="2" width="8" height="2"/><rect x="3" y="4" width="10" height="6"/><rect x="4" y="10" width="8" height="2"/><rect x="6" y="12" width="4" height="2"/></g></svg>`,
  lightning: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="8" y="1" width="3" height="3"/><rect x="6" y="4" width="3" height="3"/><rect x="4" y="7" width="4" height="2"/><rect x="7" y="9" width="3" height="3"/><rect x="5" y="12" width="3" height="3"/></g></svg>`,
  this_is_the_way: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="5" y="2" width="6" height="2"/><rect x="4" y="4" width="8" height="4"/><rect x="4" y="8" width="2" height="2"/><rect x="10" y="8" width="2" height="2"/><rect x="6" y="8" width="4" height="2"/><rect x="5" y="10" width="6" height="2"/></g></svg>`,
  trunk_contents: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="9" y="1" width="2" height="2"/><rect x="7" y="3" width="2" height="2"/><rect x="4" y="6" width="8" height="2"/><rect x="3" y="8" width="10" height="4"/><rect x="4" y="12" width="8" height="1"/></g></svg>`,
  dangerous_deliveries: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="7" y="1" width="2" height="2"/><rect x="6" y="3" width="4" height="2"/><rect x="5" y="5" width="2" height="2"/><rect x="9" y="5" width="2" height="2"/><rect x="4" y="7" width="2" height="2"/><rect x="10" y="7" width="2" height="2"/><rect x="3" y="9" width="2" height="2"/><rect x="11" y="9" width="2" height="2"/><rect x="2" y="11" width="12" height="2"/><rect x="7" y="8" width="2" height="2"/></g></svg>`,
  raising_army: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="2" width="2" height="11"/><rect x="11" y="2" width="2" height="11"/><rect x="6" y="2" width="4" height="2"/><rect x="6" y="5" width="4" height="8"/></g></svg>`,
  paperwork: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="2" width="10" height="1"/><rect x="3" y="13" width="10" height="1"/><rect x="3" y="2" width="1" height="12"/><rect x="12" y="2" width="1" height="12"/><rect x="5" y="5" width="6" height="1"/><rect x="5" y="7" width="6" height="1"/><rect x="5" y="9" width="4" height="1"/></g></svg>`,
  pyrolowda: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="5" y="4" width="6" height="6"/><rect x="4" y="6" width="1" height="2"/><rect x="11" y="6" width="1" height="2"/><rect x="6" y="2" width="4" height="2"/><rect x="6" y="10" width="1" height="2"/><rect x="9" y="10" width="1" height="2"/><rect x="5" y="12" width="1" height="2"/><rect x="10" y="12" width="1" height="2"/></g></svg>`,
  keegabelta: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="6" y="6" width="4" height="4"/><rect x="1" y="7" width="4" height="2"/><rect x="11" y="7" width="4" height="2"/><rect x="7" y="1" width="2" height="4"/><rect x="7" y="11" width="2" height="4"/></g></svg>`,
  stantawalla: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="5" y="5" width="6" height="6"/><rect x="1" y="9" width="14" height="1"/><rect x="2" y="11" width="12" height="1"/></g></svg>`,
  jawas_food: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="6" y="1" width="4" height="2"/><rect x="5" y="3" width="6" height="2"/><rect x="4" y="5" width="8" height="9"/><rect x="6" y="7" width="4" height="1" fill="var(--panel)"/><rect x="6" y="10" width="4" height="1" fill="var(--panel)"/></g></svg>`,
  special_delivery: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="5" width="10" height="8"/><rect x="2" y="4" width="12" height="2"/><rect x="7" y="7" width="2" height="4"/><rect x="11" y="2" width="2" height="2"/><rect x="10" y="3" width="4" height="1"/><rect x="11" y="4" width="2" height="1"/></g></svg>`
};
const ACHIEVEMENTS = [
  { key:'first_delivery', check: s => s.deliveredCount >= 1 },
  { key:'five_deliveries', check: s => s.deliveredCount >= 5 },
  { key:'veteran', check: s => s.deliveredCount >= 20 },
  { key:'lightning', check: s => s.hasFastDelivery },
  { key:'this_is_the_way', check: s => s.hasAllSystemsOrder },
  { key:'trunk_contents', check: s => s.hasBigItem },
  { key:'dangerous_deliveries', check: s => s.hasPyroDelivery },
  { key:'raising_army', check: s => s.hasArmyOrder },
  { key:'paperwork', check: s => s.hasExpensiveOrder },
  { key:'pyrolowda', check: s => s.hasPyroRoute },
  { key:'keegabelta', check: s => s.hasNyxRoute },
  { key:'stantawalla', check: s => s.hasStantonRoute },
  { key:'special_delivery', check: s => s.hasMarketplaceDelivery },
  { key:'jawas_food', check: s => s.hasJawaFood }
];
function isBigOrdnanceItem(name){
  const n = (name||'').toLowerCase();
  if(n.includes('colossus') && n.includes('bomb')) return true;
  if(n.includes('torpedo')){
    const m = n.match(/(?:size|s)\s*-?\s*(\d{1,2})\b/);
    if(m && parseInt(m[1],10) >= 5) return true;
  }
  return false;
}
// "Jawa's food" : fuses, Cambio SRT Canister et Cambio-lite SRT Canister (transportés OU vendus).
function isJawaFoodItem(name){
  const n = (name||'').toLowerCase();
  return /\bfuses?\b/.test(n) || (n.includes('cambio') && n.includes('srt'));
}
// Le succès existe côté coursier ET côté vendeur, mais il se valide pour les deux dès qu'un des deux est rempli.
function fetchJawaFoodAny(uid){
  return memoOnce('jawa:'+uid, async () => {
    const [rows, soldRes, inqRes] = await Promise.all([
      fetchCourierDeliveredRows(uid),
      sb.from('orders').select('items').eq('seller_id', uid).eq('order_type','marketplace').eq('status','delivered'),
      sb.from('marketplace_inquiries').select('snap_item_name').eq('seller_id', uid).eq('status','completed')
    ]);
    const courier = (rows||[]).some(o => (o.items||[]).some(it => isJawaFoodItem(it.name)));
    const seller = (soldRes.data||[]).some(o => (o.items||[]).some(it => isJawaFoodItem(it.name))) || (inqRes.data||[]).some(r => isJawaFoodItem(r.snap_item_name));
    return courier || seller;
  });
}
function isMagazineItem(name){
  const n = (name||'').toLowerCase();
  return n.includes('magazine') || n.includes('chargeur');
}
function orderSystemsSet(o){
  const local = (o && o.id && typeof routeSystemsByOrder !== 'undefined' && routeSystemsByOrder[o.id]) || [];
  return new Set([...(o.route_systems||[]), ...local, o.destination_system].filter(Boolean).map(s=>String(s).toLowerCase()));
}
// UNE seule requête (toutes les colonnes utiles) pour les commandes livrées d'un coursier : elle alimente
// les stats de rang/succès, les stats de carrière et la bande de stats du tableau de bord coursier, qui
// faisaient avant chacune leur propre requête identique.
function fetchCourierDeliveredRows(courierId){
  return memoOnce('cdel:'+courierId, async () => {
    const { data } = await sb.from('orders').select('id,accepted_at,purchased_at,updated_at,status,items,gross_price,commission,destination_system,route_systems,order_type').eq('courier_id', courierId).eq('status','delivered');
    return data || [];
  });
}
async function fetchCourierStats(){
  if(!session) return null;
  const rows = await fetchCourierDeliveredRows(session.user.id);
  const deliveredCount = rows.length;
  const hasMarketplaceDelivery = rows.some(o => o.order_type === 'marketplace');
  const hasFastDelivery = rows.some(o => o.accepted_at && o.purchased_at && (new Date(o.purchased_at) - new Date(o.accepted_at)) <= 10*60*1000);
  const hasAllSystemsOrder = rows.some(o => orderSystemsSet(o).size >= 3);
  const hasBigItem = rows.some(o => (o.items||[]).some(it => isBigOrdnanceItem(it.name)));
  const hasPyroDelivery = rows.some(o => String(o.destination_system||'').toLowerCase() === 'pyro');
  const hasArmyOrder = rows.some(o => {
    const total = (o.items||[]).filter(it => isMagazineItem(it.name)).reduce((sum,it) => sum + (parseFloat(it.qty)||0), 0);
    return total >= 100;
  });
  const hasExpensiveOrder = rows.some(o => (parseFloat(o.gross_price)||0) > 2000000);
  const hasPyroRoute = rows.some(o => orderSystemsSet(o).has('pyro'));
  const hasNyxRoute = rows.some(o => orderSystemsSet(o).has('nyx'));
  const hasStantonRoute = rows.some(o => orderSystemsSet(o).has('stanton'));
  const hasJawaFood = await fetchJawaFoodAny(session.user.id);
  return { hasJawaFood, deliveredCount, hasFastDelivery, hasAllSystemsOrder, hasBigItem, hasPyroDelivery, hasArmyOrder, hasExpensiveOrder, hasPyroRoute, hasNyxRoute, hasStantonRoute, hasMarketplaceDelivery };
}
async function loadUnlockedAchievements(){
  if(!session) return new Set();
  const keys = await memoOnce('cach:'+session.user.id, async () => {
    const { data } = await sb.from('courier_achievements').select('key').eq('courier_id', session.user.id);
    return (data||[]).map(r=>r.key);
  });
  return new Set(keys);
}
function renderAchievements(unlockedSet, deliveredCount, boxId){
  const box = $(boxId || 'courierAchievementsCard'); if(!box) return;
  box.hidden = false;
  const d = T[LANG];
  box.innerHTML = `
    <h3 style="margin:0 0 4px;" data-i18n="achvTitle">${d.achvTitle}</h3>
    ${rankProgressHtml(deliveredCount)}
    <div class="achv-grid">
      ${ACHIEVEMENTS.map(a => `
        <div class="achv-badge ${unlockedSet.has(a.key)?'unlocked':'locked'}" data-key="${a.key}" data-tip="${d.achvDesc[a.key]}">
          ${ACHV_ICONS[a.key]}
          <span>${d.achvLabels[a.key]}</span>
        </div>
      `).join('')}
    </div>
  `;
}
function announceAchievement(key){
  const d = T[LANG];
  toastShow('🏆 ' + d.achvUnlocked + ' ' + d.achvLabels[key]);
  const badgeEl = document.querySelector(`.achv-badge[data-key="${key}"]`);
  pixelBurst(badgeEl || $('courierAchievementsCard'), 20);
}
async function checkAndRenderAchievements(){
  if(!profile || !(profile.is_courier || profile.role === 'admin') || !session) return;
  const stats = await fetchCourierStats();
  if(!stats) return;
  const unlocked = await loadUnlockedAchievements();
  const newlyUnlocked = [];
  for(const a of ACHIEVEMENTS){
    if(!unlocked.has(a.key) && a.check(stats)){
      const { error, data } = await sb.from('courier_achievements').insert({ courier_id: session.user.id, key: a.key }).select();
      if(error) console.error('Achievement coursier non débloqué ('+a.key+') :', error);
      if(!error && data && data.length){ unlocked.add(a.key); newlyUnlocked.push(a.key); memoReset(); }
    }
  }
  renderAchievements(unlocked, stats.deliveredCount);
  newlyUnlocked.forEach(key => setTimeout(() => announceAchievement(key), 400));
}

// --- PIXEL BURST ---
function pixelBurst(el, count){
  if(!el) return;
  const rect = el.getBoundingClientRect();
  const originX = rect.left + rect.width/2;
  const originY = rect.top + rect.height/2;
  const n = count || 14;
  for(let i=0;i<n;i++){
    const p = document.createElement('div');
    p.className = 'pixel-particle';
    const angle = (Math.PI*2*i/n) + (Math.random()*0.5);
    const dist = 35 + Math.random()*55;
    p.style.left = originX+'px'; p.style.top = originY+'px';
    p.style.setProperty('--dx', (Math.cos(angle)*dist)+'px');
    p.style.setProperty('--dy', (Math.sin(angle)*dist)+'px');
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }
}
let pixelSwooshLastRun = 0;
function pixelSwoosh(el){
  if(!el) return;
  const now = Date.now();
  if(now - pixelSwooshLastRun < 400) return; // évite le spam si la souris entre/sort plusieurs fois vite
  pixelSwooshLastRun = now;
  const rect = el.getBoundingClientRect();
  const n = 12;
  for(let i=0;i<n;i++){
    const p = document.createElement('div');
    p.className = 'pixel-swoosh-particle';
    const y = rect.top + 4 + Math.random()*(rect.height-8);
    const x = rect.left + 2;
    p.style.left = x+'px'; p.style.top = y+'px';
    const dx = rect.width * 0.6 + Math.random()*(rect.width*0.7);
    p.style.setProperty('--dx', dx+'px');
    p.style.animationDelay = (i*25)+'ms';
    document.body.appendChild(p);
    p.addEventListener('animationend', () => p.remove());
  }
}

// --- TOAST ---
function toastShow(msg, danger){
  const t = $('toast');
  t.textContent = msg;
  t.classList.toggle('danger', !!danger);
  t.classList.add('show');
  setTimeout(() => { t.classList.remove('show'); t.classList.remove('danger'); }, 2600);
}

// --- ÉCRAN DE CHARGEMENT "BIOS" (annonce marketplace/blueprint/desired item/commande) -----------------------
// bootOverlayStart() ouvre l'écran et lance le log + la barre de progression ; bootOverlayFinish() est
// appelée une fois qu'on connaît le résultat réel de l'envoi (succès ou erreur) — elle complète la barre à
// 100%, affiche le message de confirmation adapté à l'action, PUIS referme. La durée totale visible est
// toujours d'au moins BOOT_MIN_DURATION ms (2s par défaut), même si l'envoi réel a été quasi instantané :
// bootOverlayFinish attend le temps restant avant de conclure, pour garder un effet de chargement cohérent
// plutôt qu'un flash. Si l'envoi réel est anormalement lent, l'écran reste affiché jusqu'à son retour (pas
// de timeout artificiel qui masquerait un vrai problème réseau).
const BOOT_MIN_DURATION = 2000;
let bootStartedAt = 0;
let bootPercentRAF = null;
const BOOT_ICON_OK = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="12" y="2" width="2" height="2"/><rect x="10" y="4" width="2" height="2"/><rect x="8" y="6" width="2" height="2"/><rect x="6" y="8" width="2" height="2"/><rect x="4" y="10" width="2" height="2"/><rect x="2" y="8" width="2" height="2"/></g></svg>`;
const BOOT_ICON_ERR = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="3" width="2" height="2"/><rect x="5" y="5" width="2" height="2"/><rect x="7" y="7" width="2" height="2"/><rect x="9" y="9" width="2" height="2"/><rect x="11" y="11" width="2" height="2"/><rect x="11" y="3" width="2" height="2"/><rect x="9" y="5" width="2" height="2"/><rect x="5" y="9" width="2" height="2"/><rect x="3" y="11" width="2" height="2"/></g></svg>`;
function animateBootPercent(target, duration){
  cancelAnimationFrame(bootPercentRAF);
  const el = $('bootProgressPct');
  const start = parseFloat(el.textContent) || 0;
  const t0 = performance.now();
  function step(t){
    const p = Math.min(1, (t - t0) / duration);
    el.textContent = Math.round(start + (target - start) * p);
    if(p < 1) bootPercentRAF = requestAnimationFrame(step);
  }
  bootPercentRAF = requestAnimationFrame(step);
}
function bootOverlayStart(lines){
  const d = T[LANG];
  bootStartedAt = performance.now();
  $('bootTitle').textContent = d.bootTitle;
  const overlay = $('bootOverlay');
  overlay.hidden = false;
  const confirmBox = $('bootConfirm');
  confirmBox.hidden = true;
  confirmBox.classList.remove('boot-confirm-error');
  $('bootConfirmCloseBtn').hidden = true;
  bootCloseResolver = null;
  const logBox = $('bootLogLines');
  logBox.innerHTML = '';
  const fill = $('bootProgressFill');
  fill.style.transition = 'none';
  fill.style.width = '0%';
  $('bootProgressPct').textContent = '0';
  void fill.offsetWidth; // force reflow avant d'activer la transition
  const fillDuration = BOOT_MIN_DURATION - 150;
  fill.style.transition = `width ${fillDuration}ms linear`;
  requestAnimationFrame(() => { fill.style.width = '92%'; });
  animateBootPercent(92, fillDuration);
  const spacing = Math.max(260, Math.floor((BOOT_MIN_DURATION - 300) / Math.max(1, lines.length)));
  (lines||[]).forEach((line, i) => {
    setTimeout(() => {
      if(overlay.hidden) return;
      const row = document.createElement('div');
      row.className = 'boot-log-line';
      row.textContent = line;
      logBox.appendChild(row);
      // Marque la ligne précédente comme "OK" dès que la suivante apparaît, pour l'effet BIOS classique.
      const prev = row.previousElementSibling;
      if(prev) prev.classList.add('done');
    }, 150 + i * spacing);
  });
}
let bootCloseResolver = null;
async function bootOverlayFinish(confirmText, isError){
  const elapsed = performance.now() - bootStartedAt;
  const remaining = Math.max(0, BOOT_MIN_DURATION - elapsed);
  if(remaining > 0) await new Promise(r => setTimeout(r, remaining));
  const lastLine = $('bootLogLines').lastElementChild;
  if(lastLine && !isError) lastLine.classList.add('done');
  const fill = $('bootProgressFill');
  fill.style.transition = 'width 180ms ease-out';
  fill.style.width = '100%';
  animateBootPercent(100, 180);
  await new Promise(r => setTimeout(r, 230));
  const confirmBox = $('bootConfirm');
  confirmBox.hidden = false;
  confirmBox.classList.toggle('boot-confirm-error', !!isError);
  $('bootConfirmIcon').innerHTML = isError ? BOOT_ICON_ERR : BOOT_ICON_OK;
  $('bootConfirmText').textContent = confirmText;
  if(isError){
    // En cas d'échec, on laisse l'écran affiché (temps de lire le message) tant que la personne n'a pas
    // cliqué sur "FERMER" elle-même, plutôt que de le refermer tout seul après un délai fixe.
    $('bootConfirmCloseBtn').hidden = false;
    await new Promise(resolve => { bootCloseResolver = resolve; });
  }else{
    await new Promise(r => setTimeout(r, 750));
    $('bootOverlay').hidden = true;
  }
}
function bootOverlayClose(){
  $('bootConfirmCloseBtn').hidden = true;
  $('bootOverlay').hidden = true;
  if(bootCloseResolver){ const r = bootCloseResolver; bootCloseResolver = null; r(); }
}

// --- PORTAIL "PSEUDO RSI OBLIGATOIRE" (première connexion) ---------------------------------------------
// runFirstLoginGateBoot() réutilise l'écran de chargement BIOS (bootOverlayStart, même animation que pour
// l'envoi d'une annonce) mais sans son message de confirmation habituel : une fois la barre à 100%, l'écran
// se referme directement sur le portail qui demande le pseudo RSI (#rsiGateOverlay), à la place de l'ancien
// renvoi vers la page profil.
async function runFirstLoginGateBoot(){
  const d = T[LANG];
  bootOverlayStart(d.bootLinesFirstLogin);
  const elapsed = performance.now() - bootStartedAt;
  const remaining = Math.max(0, BOOT_MIN_DURATION - elapsed);
  if(remaining > 0) await new Promise(r => setTimeout(r, remaining));
  const lastLine = $('bootLogLines').lastElementChild;
  if(lastLine) lastLine.classList.add('done');
  const fill = $('bootProgressFill');
  fill.style.transition = 'width 180ms ease-out';
  fill.style.width = '100%';
  animateBootPercent(100, 180);
  await new Promise(r => setTimeout(r, 280));
  $('bootOverlay').hidden = true;
  if(rsiGateState !== 'booting') return; // la personne s'est déconnectée ou le pseudo a été enregistré entre-temps
  rsiGateState = 'shown';
  $('rsiGateOverlay').hidden = false;
  $('rsiGateHandleInput').value = '';
  $('rsiGateHandleInput').focus();
}
async function saveRsiHandleGate(){
  if(!session) return;
  const val = $('rsiGateHandleInput').value.trim();
  if(!val){ alert(T[LANG].rsiRequiredNote); return; }
  const { error } = await sb.from('profiles').update({ rsi_handle: val }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadProfile();
  updateProfileChip();
  toastShow(T[LANG].savedRsi);
  rsiGateState = 'idle';
  $('rsiGateOverlay').hidden = true;
  routeApp();
}

// --- PROFIL / AVATAR / RÔLE ---
function roleAnimSvg(role, size){
  size = size || 18;
  if(role === 'courier'){
    return `<svg class="role-anim courier" viewBox="0 0 24 24" width="${size}" height="${size}"><path fill="currentColor" d="M12 2 L20 20 L12 16 L4 20 Z"/></svg>`;
  }
  if(role === 'admin'){
    return `<svg class="role-anim admin" viewBox="0 0 16 16" width="${size}" height="${size}"><ellipse cx="8" cy="8" rx="7" ry="4" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8" cy="8" r="2" fill="currentColor"/></svg>`;
  }
  if(role === 'seller'){
    return `<svg class="role-anim seller" viewBox="0 0 16 16" width="${size}" height="${size}" shape-rendering="crispEdges"><g fill="currentColor"><rect x="2" y="6" width="12" height="8"/><rect x="1" y="4" width="14" height="2"/><rect x="6" y="9" width="4" height="5" fill="var(--panel)"/></g></svg>`;
  }
  return `<svg class="role-anim client" viewBox="0 0 16 16" width="${size}" height="${size}"><circle cx="8" cy="8" r="6" fill="currentColor"/></svg>`;
}
function roleWord(role){ return (T[LANG].roleWords && T[LANG].roleWords[role]) || role || '?'; }
function discordAvatarUrl(){
  const meta = session?.user?.user_metadata || {};
  return meta.avatar_url || meta.picture || null;
}
function discordDisplayName(){
  const meta = session?.user?.user_metadata || {};
  return (profile && (profile.rsi_handle || profile.discord_username)) || meta.full_name || meta.name || meta.custom_claims?.global_name || 'user';
}
// Nom affiché pour un AUTRE profil (courier/client vu depuis une commande, une liste, etc.) : privilégie le pseudo RSI.
function displayName(p){
  if(!p) return '?';
  return p.rsi_handle || p.discord_username || '?';
}
async function saveRsiHandle(){
  if(!session) return;
  const val = $('profileRsiHandle').value.trim();
  const { error } = await sb.from('profiles').update({ rsi_handle: val }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadProfile();
  updateProfileChip();
  sweep();
  toastShow(T[LANG].savedRsi);
}
// Synchronise l'avatar Discord (visible uniquement pour soi-même via la session) dans la table profiles,
// pour qu'il puisse être affiché aux autres (profil public, etc.).
async function syncAvatarToProfile(){
  if(!session) return;
  const url = discordAvatarUrl();
  if(url && profile && profile.avatar_url !== url){
    await sb.from('profiles').update({ avatar_url: url }).eq('id', session.user.id);
    await loadProfile();
  }
}

// --- RANGS COURSIER (indépendants des succès) ---
const COURIER_RANKS = [
  { key:'rookie', min:0, max:4 },
  { key:'junior', min:5, max:14 },
  { key:'senior', min:15, max:24 },
  { key:'master', min:25, max:Infinity }
];
// Caisse de fret pixel-art (planches suggérées par des bandes en creux couleur --panel), avec 0/1/2/3 étoiles et ailes pour Master.
const RANK_CRATE = `<rect x="3" y="9" width="14" height="9"/><rect x="2" y="7" width="16" height="2"/><rect x="9" y="9" width="2" height="9" fill="var(--panel)"/><rect x="3" y="12" width="14" height="2" fill="var(--panel)"/>`;
const RANK_STAR_C = `<rect x="9" y="0" width="2" height="2"/><rect x="7" y="2" width="2" height="2"/><rect x="9" y="2" width="2" height="2"/><rect x="11" y="2" width="2" height="2"/><rect x="9" y="4" width="2" height="2"/>`;
const RANK_STAR_L = `<rect x="4" y="1" width="2" height="2"/><rect x="2" y="3" width="2" height="2"/><rect x="4" y="3" width="2" height="2"/><rect x="6" y="3" width="2" height="2"/><rect x="4" y="5" width="2" height="2"/>`;
const RANK_STAR_R = `<rect x="14" y="1" width="2" height="2"/><rect x="12" y="3" width="2" height="2"/><rect x="14" y="3" width="2" height="2"/><rect x="16" y="3" width="2" height="2"/><rect x="14" y="5" width="2" height="2"/>`;
const RANK_ICONS = {
  rookie: `<svg viewBox="0 0 20 20" shape-rendering="crispEdges"><g fill="currentColor">${RANK_CRATE}</g></svg>`,
  junior: `<svg viewBox="0 0 20 20" shape-rendering="crispEdges"><g fill="currentColor">${RANK_CRATE}${RANK_STAR_C}</g></svg>`,
  senior: `<svg viewBox="0 0 20 20" shape-rendering="crispEdges"><g fill="currentColor">${RANK_CRATE}${RANK_STAR_L}${RANK_STAR_R}</g></svg>`,
  master: `<svg viewBox="-4 -2 28 22" shape-rendering="crispEdges"><g fill="currentColor">
    ${RANK_CRATE}${RANK_STAR_C}${RANK_STAR_L}${RANK_STAR_R}
    <rect x="-4" y="10" width="4" height="2"/><rect x="-3" y="12" width="3" height="2"/><rect x="-2" y="14" width="2" height="2"/>
    <rect x="20" y="10" width="4" height="2"/><rect x="19" y="12" width="3" height="2"/><rect x="18" y="14" width="2" height="2"/>
  </g></svg>`
};
function getRank(deliveredCount){
  return COURIER_RANKS.find(r => deliveredCount >= r.min && deliveredCount <= r.max) || COURIER_RANKS[0];
}
function rankBadgeHtml(deliveredCount, size){
  const r = getRank(deliveredCount || 0);
  const label = (T[LANG].rankLabels && T[LANG].rankLabels[r.key]) || r.key;
  const cls = size === 'md' ? 'rank-badge md' : 'rank-badge';
  return `<span class="${cls}" title="${label}">${RANK_ICONS[r.key]}<span class="rank-label">${label}</span></span>`;
}
// Barre de progression animée (même style visuel que le rail des commandes) vers le rang suivant.
// Barre de rang commune (coursier + vendeur) : segments façon jauge, remplissage animé, reflet qui balaye.
window.__rkSeen = window.__rkSeen || {};
function rankBarHtml(o){
  const pct = o.pct;
  const seenKey = (o.kind || '') + ':' + (o.curKey || o.curLabel);
  const still = window.__rkSeen[seenKey] === pct; window.__rkSeen[seenKey] = pct;
  const adv = (typeof o.fromPct === 'number' && o.fromPct < pct);
  return `
    <div class="rk${o.isMax ? ' maxed' : ''}${adv ? ' adv' : ''}${still && !adv ? ' still' : ''}" style="--p:${pct}%${adv ? `; --p0:${o.fromPct}%` : ''}">
      <div class="rk-ico cur" title="${o.curLabel}"${o.kind ? ` data-rk="${o.kind}:${o.curKey}"` : ''}>${o.curIcon}</div>
      <div class="rk-mid">
        <div class="rk-top"><span class="rk-cur">${o.curLabel}</span><span class="rk-pct">${o.isMax ? 'MAX' : pct + '%'}</span><span class="rk-next">${o.nextLabel}</span></div>
        <div class="rk-bar"><div class="rk-fill"><i class="rk-head"></i></div><div class="rk-ticks"></div></div>
        <div class="rk-bot">${o.midText}</div>
      </div>
      <div class="rk-ico nxt" title="${o.nextLabel}"${o.kind ? ` data-rk="${o.kind}:${o.nextKey}"` : ''}>${o.nextIcon}</div>
    </div>`;
}
function rankProgressHtml(deliveredCount, prevCount){
  const d = T[LANG];
  const count = deliveredCount || 0;
  const r = getRank(count);
  const idx = COURIER_RANKS.findIndex(x => x.key === r.key);
  const isMax = idx === COURIER_RANKS.length - 1;
  const next = isMax ? r : COURIER_RANKS[idx+1];
  const span = isMax ? 1 : Math.max(1, next.min - r.min);
  const progressed = isMax ? span : (count - r.min);
  const pct = Math.min(100, Math.max(0, Math.round((progressed/span)*100)));
  const remaining = isMax ? 0 : Math.max(0, next.min - count);
  const curLabel = d.rankLabels[r.key];
  const nextLabel = isMax ? curLabel : d.rankLabels[next.key];
  const midText = isMax ? d.rankMaxed : d.rankToNext.replace('{n}', remaining).replace('{rank}', nextLabel);
  // Si une livraison vient d'être ajoutée dans le même rang, la barre repart de l'ancienne progression
  // (au lieu de repartir de 0) pour qu'on la voie avancer.
  let fromPct;
  if(typeof prevCount === 'number' && prevCount < count && !isMax && getRank(prevCount).key === r.key){
    fromPct = Math.min(100, Math.max(0, Math.round(((prevCount - r.min)/span)*100)));
  }
  return rankBarHtml({ pct, isMax, curLabel, nextLabel, midText, curIcon: RANK_ICONS[r.key], nextIcon: RANK_ICONS[next.key], fromPct, kind:'courier', curKey:r.key, nextKey:next.key });
}
// Grosse mise en avant du rang (page de profil, profil public) : à la manière d'une médaille.
function rankShowcaseHtml(deliveredCount){
  const r = getRank(deliveredCount || 0);
  const label = (T[LANG].rankLabels && T[LANG].rankLabels[r.key]) || r.key;
  const d = T[LANG];
  return `<div class="rank-showcase">${RANK_ICONS[r.key]}<div class="rank-name">${label}</div><div class="rank-sub">${deliveredCount||0} ${d.rankDeliveries}</div></div>`;
}
async function fetchDeliveredCount(courierId){
  if(!courierId) return 0;
  const { count } = await sb.from('orders').select('id', { count:'exact', head:true }).eq('courier_id', courierId).eq('status','delivered');
  return count || 0;
}
function fillAvatar(imgEl, fallbackEl){
  if(!imgEl || !fallbackEl) return;
  const url = discordAvatarUrl();
  const name = discordDisplayName();
  if(url){ imgEl.src = url; imgEl.hidden = false; fallbackEl.hidden = true; }
  else{ imgEl.hidden = true; fallbackEl.hidden = false; fallbackEl.textContent = (name[0] || '?').toUpperCase(); }
}
// Libellé de rôle combiné : un membre peut être client + coursier + vendeur en même temps.
function memberRoleLabel(p){
  if(p.role === 'admin') return roleWord('admin');
  const parts = [];
  if(p.is_courier) parts.push(roleWord('courier'));
  if(!parts.length) return roleWord('client');
  return parts.join(' & ');
}
function updateProfileChip(){
  try{ renderDutyTop(); }catch(e){}
  if(!profile || !session) return;
  fillAvatar($('chipAvatarImg'), $('chipAvatarFallback'));
  $('chipName').textContent = discordDisplayName();
  const v = effectiveView() || profile.role;
  const wrap = $('chipRoleAnimWrap'); if(wrap) wrap.innerHTML = roleAnimSvg(v, 18);
  $('chipRoleLabel').textContent = discordDisplayName() + '_' + roleWord(v);
}
function switchProfileTab(t){
  ['overview','settings','account'].forEach(k => {
    const b = $('ptab-'+k), pn = $('ppane-'+k);
    if(b) b.classList.toggle('active', k===t);
    if(pn) pn.hidden = (k!==t);
  });
}
function openProfile(){
  memoReset();
  $('settingsPanel').hidden = true;
  hideAllViews();
  $('pageTitle').hidden = true;
  $('view-profile').hidden = false;
  renderProfileView();
  if(profile && (profile.is_courier || profile.role === 'admin')) loadUexVehicles();
}
function renderHeroNames(rsiEl, discordEl, p){
  const rsi = (p.rsi_handle || '').trim();
  const discordName = p.discord_username || '';
  const roleTxt = memberRoleLabel(p);
  if(rsi){
    rsiEl.textContent = rsi;
    discordEl.textContent = discordName ? `@${discordName} — ${roleTxt}` : roleTxt;
    discordEl.hidden = false;
  } else {
    rsiEl.textContent = discordName || '—';
    discordEl.textContent = roleTxt;
    discordEl.hidden = false;
  }
}
function renderProfileView(){
  if(!profile) return;
  updateSoundToggleBtn();
  fillAvatar($('profileAvatarImg'), $('profileAvatarFallback'));
  renderHeroNames($('profileHeroRsi'), $('profileHeroDiscord'), profile);
  $('profileRsiHandle').value = profile.rsi_handle || '';
  $('profileSystem').value = profile.default_system || 'Stanton';
  $('profileLocation').value = profile.default_location || '';
  const showShip = profile.is_courier || profile.role === 'admin';
  const showSeller = profile.is_seller || profile.role === 'admin';
  $('shipInfoCard').hidden = !showShip;
  $('careerStatsCard').hidden = !showShip;
  $('profileAchvCard').hidden = !showShip;
  $('shopStatsProfileCard').hidden = !showSeller;
  $('sellerAchvCard').hidden = !showSeller;
  if(showShip){
    $('profileShipClass').value = profile.ship_class || '';
    $('profileShipName').value = profile.ship_name || '';
    setHeroPhoto('profile', profile);
    fetchCourierCareerStats(session.user.id).then(stats => renderCareerStats($('careerStatsCard'), stats));
    Promise.all([loadUnlockedAchievements(), fetchCourierStats()]).then(([unlockedSet, stats]) => {
      renderAchievements(unlockedSet, stats ? stats.deliveredCount : 0, 'profileAchvCard');
    });
  } else {
    setHeroPhoto('profile', null);
  }
  if(showSeller){
    fetchSellerShopStats(session.user.id).then(stats => renderShopStats($('shopStatsProfileCard'), stats));
    checkAndRenderSellerAchievements('sellerAchvCard');
  }
  renderAccountInfoCard();
  renderCrewStatusCard();
  renderCourierRequestCard();
  renderSellerRequestCard();
  // L'onglet APERÇU n'a de contenu que pour les coursiers/vendeurs ; sinon on ouvre directement RÉGLAGES.
  const hasOverview = showShip || showSeller;
  $('ptab-overview').hidden = !hasOverview;
  const cur = ['overview','settings','account'].find(k => $('ptab-'+k).classList.contains('active') && !$('ptab-'+k).hidden);
  switchProfileTab(cur || (hasOverview ? 'overview' : 'settings'));
}
async function saveShipInfo(){
  if(!session) return;
  const { error } = await sb.from('profiles').update({
    ship_class: $('profileShipClass').value.trim(),
    ship_name: $('profileShipName').value.trim()
  }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadProfile();
  sweep();
  toastShow(T[LANG].savedShipInfo);
}
// La photo du vaisseau livreur a été retirée (fonction gardée vide : encore appelée par d'anciens écrans).
function setHeroPhoto(){}
async function fetchCourierCareerStats(courierId){
  if(!courierId) return null;
  const rows = await fetchCourierDeliveredRows(courierId);
  if(!rows.length) return null;
  let totalEarned = 0;
  const itemCounts = {};
  rows.forEach(o => {
    totalEarned += Number(o.commission) || 0;
    (o.items||[]).forEach(it => {
      const key = it.name;
      itemCounts[key] = (itemCounts[key]||0) + (Number(it.qty)||0);
    });
  });
  let topItem = null, topQty = 0;
  Object.entries(itemCounts).forEach(([name, qty]) => { if(qty > topQty){ topQty = qty; topItem = name; } });
  return {
    deliveries: rows.length,
    totalEarned,
    avgMargin: totalEarned / rows.length,
    topItem, topQty
  };
}
function renderCareerStats(box, stats){
  if(!box) return;
  const d = T[LANG];
  if(!stats){
    box.innerHTML = `<h3 data-i18n="careerStatsTitle">${d.careerStatsTitle}</h3><p class="muted">${d.careerNoData}</p>`;
    return;
  }
  box.innerHTML = `
    <h3 data-i18n="careerStatsTitle">${d.careerStatsTitle}</h3>
    <div class="career-stats-grid">
      <div class="career-stat"><div class="val">${fmt(stats.totalEarned)}</div><div class="lbl">${d.careerTotalEarned}</div></div>
      <div class="career-stat"><div class="val">${stats.deliveries}</div><div class="lbl">${d.careerDeliveries}</div></div>
      <div class="career-stat"><div class="val">${fmt(Math.round(stats.avgMargin))}</div><div class="lbl">${d.careerAvgMargin}</div></div>
      <div class="career-stat"><div class="val" style="font-size:1.1rem;">${stats.topItem ? stats.topItem + ' ×' + stats.topQty : '—'}</div><div class="lbl">${d.careerTopItem}</div></div>
    </div>
  `;
}

// --- RANGS VENDEUR (même système que les coursiers, icône marteau) ---
const SELLER_RANKS = [
  { key:'novice', min:0, max:4 },
  { key:'trader', min:5, max:14 },
  { key:'merchant', min:15, max:24 },
  { key:'tycoon', min:25, max:Infinity }
];
const RANK_HAMMER = `<rect x="9" y="8" width="2" height="10"/><rect x="4" y="2" width="12" height="5"/>`;
const SELLER_RANK_ICONS = {
  novice: `<svg viewBox="0 0 20 20" shape-rendering="crispEdges"><g fill="currentColor">${RANK_HAMMER}</g></svg>`,
  trader: `<svg viewBox="0 0 20 20" shape-rendering="crispEdges"><g fill="currentColor">${RANK_HAMMER}${RANK_STAR_C}</g></svg>`,
  merchant: `<svg viewBox="0 0 20 20" shape-rendering="crispEdges"><g fill="currentColor">${RANK_HAMMER}${RANK_STAR_L}${RANK_STAR_R}</g></svg>`,
  tycoon: `<svg viewBox="-4 -2 28 22" shape-rendering="crispEdges"><g fill="currentColor">
    ${RANK_HAMMER}${RANK_STAR_C}${RANK_STAR_L}${RANK_STAR_R}
    <rect x="-4" y="10" width="4" height="2"/><rect x="-3" y="12" width="3" height="2"/><rect x="-2" y="14" width="2" height="2"/>
    <rect x="20" y="10" width="4" height="2"/><rect x="19" y="12" width="3" height="2"/><rect x="18" y="14" width="2" height="2"/>
  </g></svg>`
};
function getSellerRank(salesCount){
  return SELLER_RANKS.find(r => salesCount >= r.min && salesCount <= r.max) || SELLER_RANKS[0];
}
function sellerRankBadgeHtml(salesCount, size){
  const r = getSellerRank(salesCount || 0);
  const label = (T[LANG].sellerRankLabels && T[LANG].sellerRankLabels[r.key]) || r.key;
  const cls = size === 'md' ? 'rank-badge md' : 'rank-badge';
  return `<span class="${cls}" title="${label}">${SELLER_RANK_ICONS[r.key]}<span class="rank-label">${label}</span></span>`;
}
function sellerRankProgressHtml(salesCount){
  const d = T[LANG];
  const count = salesCount || 0;
  const r = getSellerRank(count);
  const idx = SELLER_RANKS.findIndex(x => x.key === r.key);
  const isMax = idx === SELLER_RANKS.length - 1;
  const next = isMax ? r : SELLER_RANKS[idx+1];
  const span = isMax ? 1 : Math.max(1, next.min - r.min);
  const progressed = isMax ? span : (count - r.min);
  const pct = Math.min(100, Math.max(0, Math.round((progressed/span)*100)));
  const remaining = isMax ? 0 : Math.max(0, next.min - count);
  const curLabel = d.sellerRankLabels[r.key];
  const nextLabel = isMax ? curLabel : d.sellerRankLabels[next.key];
  const midText = isMax ? d.rankMaxed : d.rankToNextSales.replace('{n}', remaining).replace('{rank}', nextLabel);
  return rankBarHtml({ pct, isMax, curLabel, nextLabel, midText, curIcon: SELLER_RANK_ICONS[r.key], nextIcon: SELLER_RANK_ICONS[next.key], kind:'seller', curKey:r.key, nextKey:next.key });
}
function sellerRankShowcaseHtml(salesCount){
  const r = getSellerRank(salesCount || 0);
  const label = (T[LANG].sellerRankLabels && T[LANG].sellerRankLabels[r.key]) || r.key;
  const d = T[LANG];
  return `<div class="rank-showcase">${SELLER_RANK_ICONS[r.key]}<div class="rank-name">${label}</div><div class="rank-sub">${salesCount||0} ${d.rankSales}</div></div>`;
}

// --- STATISTIQUES & SUCCÈS DE BOUTIQUE (vendeur) ---
function fetchSellerShopStats(sellerId){
  if(!sellerId) return Promise.resolve(null);
  return memoOnce('sstats:'+sellerId, () => fetchSellerShopStatsRaw(sellerId));
}
async function fetchSellerShopStatsRaw(sellerId){
  const [ordersRes, inquiriesRes, upvotesRes, listingsRes, acceptedOffersRes, blueprintsRes, completedBpReqRes] = await Promise.all([
    sb.from('orders').select('items,gross_price,status,listing_id').eq('seller_id', sellerId).eq('order_type','marketplace').eq('status','delivered'),
    // On se base sur order_id IS NULL (et non sur la colonne delivery_method, qui peut être absente/périmée
    // sur d'anciennes lignes et faisait passer des ventes "remise en main propre" bien réelles à la trappe)
    // pour ne compter ici que les ventes SANS coursier : celles avec coursier sont déjà comptées via la
    // requête 'orders' juste au-dessus, on éviterait sinon de les compter en double.
    sb.from('marketplace_inquiries').select('snap_item_name,snap_price,snap_qty,status,order_id,listing_id').eq('seller_id', sellerId).eq('status','completed').is('order_id', null),
    sb.from('shop_upvotes').select('*', { count:'exact', head:true }).eq('seller_id', sellerId),
    sb.from('marketplace_listings').select('tags,photo_url').eq('seller_id', sellerId),
    sb.from('resource_offers').select('id', { count:'exact', head:true }).eq('seller_id', sellerId).in('status',['accepted','completed']),
    sb.from('blueprints').select('id', { count:'exact', head:true }).eq('seller_id', sellerId).eq('is_deleted', false),
    // Demandes de craft blueprint menées à terme (voir completeBlueprintRequest) — sert à l'achievement
    // "Masta Thanks" (5 blueprints vendus), distinct de blueprintsCount qui ne compte que les ANNONCES
    // actuellement publiées, pas les ventes réellement conclues.
    // On récupère le prix (pas juste un count) pour pouvoir ajouter ces ventes au total aUEC gagné.
    sb.from('blueprint_requests').select('price').eq('seller_id', sellerId).eq('status','completed')
  ]);
  const orderRows = ordersRes.data || [];
  const inquiryRows = inquiriesRes.data || [];
  const upvoteCount = upvotesRes.count || 0;
  const listingRows = listingsRes.data || [];
  const blueprintsCount = blueprintsRes.count || 0;
  const completedBpReqRows = completedBpReqRes.data || [];
  const completedBlueprintSalesCount = completedBpReqRows.length;
  let itemsSold = 0, totalEarned = 0, mostExpensive = null, hasBigSale = false, hasSoldColossusBomb = false;
  orderRows.forEach(o => {
    const grossPrice = Number(o.gross_price) || 0;
    totalEarned += grossPrice;
    if(grossPrice > 2000000) hasBigSale = true;
    (o.items||[]).forEach(it => {
      itemsSold += Number(it.qty) || 0;
      if(!mostExpensive || Number(it.price) > mostExpensive.price) mostExpensive = { name: it.name, price: Number(it.price) };
      if(isColossusBomb(it.name)) hasSoldColossusBomb = true;
    });
  });
  inquiryRows.forEach(r => {
    if(r.snap_price == null) return;
    const qty = Number(r.snap_qty) || 1;
    itemsSold += qty;
    const lineTotal = Number(r.snap_price) * qty;
    totalEarned += lineTotal;
    if(lineTotal > 2000000) hasBigSale = true;
    if(!mostExpensive || Number(r.snap_price) > mostExpensive.price) mostExpensive = { name: r.snap_item_name, price: Number(r.snap_price) };
    if(isColossusBomb(r.snap_item_name)) hasSoldColossusBomb = true;
  });
  completedBpReqRows.forEach(r => {
    const price = Number(r.price) || 0;
    totalEarned += price;
    if(price > 2000000) hasBigSale = true;
  });
  const salesCount = orderRows.length + inquiryRows.length;
  const listingsCount = listingRows.length;
  const hasHighQualityCrafted = listingRows.some(l => (l.tags||[]).includes('crafted') && ((l.tags||[]).includes('800') || (l.tags||[]).includes('900')));
  const hasListingNoPhoto = listingRows.some(l => !l.photo_url);
  const hasAcceptedDesiredItemOffer = (acceptedOffersRes.count || 0) > 0;
  // "Better than Wikelo" : contrairement à crafter_confirmed (qui regarde les annonces ACTUELLES du
  // vendeur), ici on ne regarde que les articles réellement VENDUS (commandes livrées + demandes
  // complétées), en remontant jusqu'à l'annonce d'origine via listing_id pour vérifier ses tags qualité.
  const soldListingIds = [...new Set([...orderRows, ...inquiryRows].map(r => r.listing_id).filter(Boolean))];
  let hasSoldHighQualityCrafted = false;
  if(soldListingIds.length){
    const { data: soldListings } = await sb.from('marketplace_listings').select('id,tags').in('id', soldListingIds);
    hasSoldHighQualityCrafted = (soldListings||[]).some(l => (l.tags||[]).includes('crafted') && ((l.tags||[]).includes('800') || (l.tags||[]).includes('900')));
  }
  const hasJawaFood = (session && sellerId === session.user.id) ? await fetchJawaFoodAny(sellerId) : false;
  return { hasJawaFood, salesCount, courierSalesCount: orderRows.length, itemsSold, totalEarned, mostExpensive, upvoteCount, listingsCount, hasBigSale, hasHighQualityCrafted, hasSoldColossusBomb, hasListingNoPhoto, hasAcceptedDesiredItemOffer, blueprintsCount, hasSoldHighQualityCrafted, completedBlueprintSalesCount };
}
function renderShopStats(box, stats){
  if(!box) return;
  const d = T[LANG];
  // Sur la page boutique, le nombre d'upvotes est maintenant affiché directement sur le bouton upvote
  // de la bannière (visible propriétaire comme visiteur) : on ne le duplique plus ici. Le profil public
  // (autre box) garde cette tuile telle quelle.
  const isShopPage = box.id === 'shopStatsCard';
  // Sur desktop/tablette (les deux cartes côte à côte), la carte succès a une barre de progression de
  // rang au-dessus de ses badges, que la carte stats n'a pas : sans compensation, la grille de stats
  // démarre plus haut que la rangée de badges. Cet espaceur invisible reprend exactement les mêmes
  // classes que la vraie barre de rang (donc exactement la même hauteur, sans valeur devinée à la main)
  // pour que les deux rangées de tuiles démarrent à la même hauteur. Masqué sur mobile (cartes empilées).
  const rankSpacerHtml = isShopPage ? `
    <div class="shop-stats-rank-spacer" aria-hidden="true">
      <div class="rank-track">
        <div class="rank-track-icon start">·</div>
        <div class="rank-track-bar"><div class="rank-track-rail"></div></div>
        <div class="rank-track-icon end">·</div>
      </div>
      <div class="rank-track-label"><span>&nbsp;</span><span>&nbsp;</span><span>&nbsp;</span></div>
    </div>` : '';
  // Même reset de marge que le titre "Succès vendeur" (margin:0, l'espacement est géré par la carte),
  // uniquement sur la page boutique — le profil public garde l'espacement par défaut inchangé.
  const h3Style = isShopPage ? ' style="margin:0;"' : '';
  const upvoteStatHtml = `<div class="career-stat"><div class="val" id="${box.id}-upvoteVal">${stats ? (stats.upvoteCount||0) : 0}</div><div class="lbl">${d.shopUpvotesLbl}</div></div>`;
  if(!stats || !stats.salesCount){
    const emptyGrid = isShopPage ? '' : `<div class="career-stats-grid">${upvoteStatHtml}</div>`;
    box.innerHTML = `<h3${h3Style} data-i18n="shopStatsTitle">${d.shopStatsTitle}</h3>${rankSpacerHtml}${emptyGrid}<p class="muted">${d.shopStatsNoData}</p>`;
    return;
  }
  box.innerHTML = `
    <h3${h3Style} data-i18n="shopStatsTitle">${d.shopStatsTitle}</h3>
    ${rankSpacerHtml}
    <div class="career-stats-grid">
      <div class="career-stat"><div class="val">${fmt(stats.totalEarned)}</div><div class="lbl">${d.shopTotalEarned}</div></div>
      <div class="career-stat"><div class="val">${stats.salesCount}</div><div class="lbl">${d.shopSalesCount}</div></div>
      <div class="career-stat"><div class="val">${stats.itemsSold}</div><div class="lbl">${d.shopItemsSold}</div></div>
      <div class="career-stat"><div class="val">${stats.completedBlueprintSalesCount||0}</div><div class="lbl">${d.shopCraftDelivered}</div></div>
      <div class="career-stat career-stat-expensive"><div class="val val-sm">${stats.mostExpensive ? stats.mostExpensive.name + ' ('+fmt(stats.mostExpensive.price)+')' : '—'}</div><div class="lbl">${d.shopMostExpensive}</div></div>
      ${isShopPage ? '' : upvoteStatHtml}
    </div>
  `;
}
const SELLER_ACHV_ICONS = {
  jawas_food: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="6" y="1" width="4" height="2"/><rect x="5" y="3" width="6" height="2"/><rect x="4" y="5" width="8" height="9"/><rect x="6" y="7" width="4" height="1" fill="var(--panel)"/><rect x="6" y="10" width="4" height="1" fill="var(--panel)"/></g></svg>`,
  first_sale: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="6" width="10" height="8"/><rect x="5" y="3" width="6" height="3"/><rect x="6" y="1" width="4" height="2"/><rect x="6" y="9" width="4" height="2" fill="var(--panel)"/></g></svg>`,
  first_courier_sale: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="1" y="7" width="6" height="6"/><rect x="0" y="5" width="8" height="2"/><rect x="9" y="9" width="2" height="2"/><rect x="11" y="7" width="2" height="2"/><rect x="13" y="5" width="2" height="2"/></g></svg>`,
  five_sales: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="2" y="10" width="12" height="3"/><rect x="3" y="7" width="10" height="3"/><rect x="4" y="4" width="8" height="3"/></g></svg>`,
  pockets_full: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="6" y="2" width="4" height="2"/><rect x="4" y="4" width="8" height="1"/><rect x="3" y="5" width="10" height="8"/><rect x="4" y="13" width="8" height="1"/></g></svg>`,
  good_fences: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="2" y="6" width="2" height="8"/><rect x="7" y="4" width="2" height="10"/><rect x="12" y="6" width="2" height="8"/><rect x="1" y="8" width="14" height="2"/></g></svg>`,
  crafter_confirmed: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="9" y="2" width="5" height="4"/><rect x="7" y="6" width="3" height="2"/><rect x="5" y="8" width="2" height="2"/><rect x="3" y="10" width="2" height="2"/><rect x="1" y="12" width="2" height="2"/></g></svg>`,
  not_stolen: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="10" y="1" width="2" height="2"/><rect x="9" y="3" width="2" height="2"/><rect x="5" y="5" width="6" height="2"/><rect x="4" y="7" width="8" height="4"/><rect x="5" y="11" width="6" height="2"/></g></svg>`,
  couldnt_be_bothered: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="5" width="10" height="7"/><rect x="6" y="3" width="4" height="2"/><rect x="6" y="7" width="4" height="3" fill="var(--panel)"/><rect x="2" y="13" width="2" height="2"/><rect x="4" y="11" width="2" height="2"/><rect x="6" y="9" width="2" height="2"/><rect x="8" y="7" width="2" height="2"/><rect x="10" y="5" width="2" height="2"/><rect x="12" y="3" width="2" height="2"/></g></svg>`,
  your_wish: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="2" y="9" width="8" height="2"/><rect x="3" y="11" width="6" height="2"/><rect x="9" y="8" width="3" height="1"/><rect x="12" y="6" width="2" height="2"/><rect x="1" y="7" width="2" height="1"/><rect x="6" y="3" width="2" height="2"/></g></svg>`,
  crafterrrrr: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="2" width="10" height="2"/><rect x="4" y="4" width="2" height="7"/><rect x="7" y="4" width="2" height="9"/><rect x="10" y="4" width="2" height="5"/><rect x="2" y="13" width="12" height="2"/></g></svg>`,
  made_with_love: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="3" y="3" width="4" height="4"/><rect x="9" y="3" width="4" height="4"/><rect x="2" y="7" width="12" height="2"/><rect x="4" y="9" width="8" height="2"/><rect x="6" y="11" width="4" height="2"/></g></svg>`,
  better_than_wikelo: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="6" y="1" width="4" height="2"/><rect x="4" y="3" width="8" height="3"/><rect x="3" y="6" width="10" height="5"/><rect x="5" y="11" width="6" height="2"/><rect x="7" y="13" width="2" height="2"/></g></svg>`,
  masta_thanks: `<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor"><rect x="2" y="2" width="12" height="8"/><rect x="4" y="10" width="2" height="2"/><rect x="3" y="12" width="2" height="2"/><rect x="4" y="5" width="2" height="2" fill="var(--panel)"/><rect x="7" y="4" width="2" height="4" fill="var(--panel)"/><rect x="10" y="5" width="2" height="2" fill="var(--panel)"/></g></svg>`
};
const SELLER_ACHIEVEMENTS = [
  { key:'first_sale', check: s => s.salesCount >= 1 },
  { key:'first_courier_sale', check: s => s.courierSalesCount >= 1 },
  { key:'five_sales', check: s => s.salesCount >= 5 },
  { key:'pockets_full', check: s => s.listingsCount >= 15 },
  { key:'good_fences', check: s => s.hasBigSale },
  { key:'crafter_confirmed', check: s => s.hasHighQualityCrafted },
  { key:'not_stolen', check: s => s.hasSoldColossusBomb },
  { key:'couldnt_be_bothered', check: s => s.hasListingNoPhoto },
  { key:'your_wish', check: s => s.hasAcceptedDesiredItemOffer },
  { key:'crafterrrrr', check: s => s.blueprintsCount >= 5 },
  { key:'made_with_love', check: s => s.blueprintsCount >= 10 },
  { key:'better_than_wikelo', check: s => s.hasSoldHighQualityCrafted },
  { key:'masta_thanks', check: s => s.completedBlueprintSalesCount >= 5 },
  { key:'jawas_food', check: s => s.hasJawaFood }
];
function isColossusBomb(name){
  const n = (name||'').toLowerCase();
  return n.includes('colossus') && n.includes('bomb');
}
async function fetchUnlockedSellerAchievements(sellerId){
  if(!sellerId) return new Set();
  const keys = await memoOnce('sach:'+sellerId, async () => {
    const { data } = await sb.from('seller_achievements').select('key').eq('seller_id', sellerId);
    return (data||[]).map(r=>r.key);
  });
  return new Set(keys);
}
function renderSellerAchievements(unlockedSet, stats, boxId){
  const box = $(boxId); if(!box) return;
  box.hidden = false;
  const d = T[LANG];
  const salesCount = stats ? stats.salesCount : 0;
  // Sur la page boutique (desormais à côté des stats, colonne plus étroite), on ajoute un bouton
  // "voir tout" qui n'apparaît que si les badges ne tiennent pas tous sur une seule ligne — le profil
  // public (autre boxId) garde l'affichage existant, inchangé.
  const isShopPage = boxId === 'shopAchvCard';
  box.innerHTML = `
    <div class="shop-achv-head">
      <h3 style="margin:0;" data-i18n="sellerAchvTitle">${d.sellerAchvTitle}</h3>
      ${isShopPage ? `<button type="button" class="btn-secondary shop-achv-viewall" id="shopAchvViewAllBtn" onclick="toggleShopAchvExpanded()" hidden>${d.viewAllAchvBtn}</button>` : ''}
    </div>
    ${isShopPage ? '' : sellerRankProgressHtml(salesCount)}
    <div class="achv-grid${isShopPage ? ' achv-grid-collapsible' : ''}">
      ${SELLER_ACHIEVEMENTS.map(a => `
        <div class="achv-badge ${unlockedSet.has(a.key)?'unlocked':'locked'}" data-skey="${a.key}" data-tip="${d.sellerAchvDesc[a.key]}">
          ${SELLER_ACHV_ICONS[a.key]}
          <span>${d.sellerAchvLabels[a.key]}</span>
        </div>
      `).join('')}
    </div>
  `;
  if(isShopPage){
    const rs = $('shopRankStrip'); if(rs){ rs.innerHTML = sellerRankProgressHtml(salesCount); rs.hidden = false; }
    shopAchvExpanded = false;
    const card = $('shopAchvCard'); if(card) card.classList.remove('achv-expanded');
    requestAnimationFrame(updateShopAchvViewAllVisibility);
  }
}
let shopAchvExpanded = false;
let shopAchvHasOverflow = false;
// Sur mobile, les succès défilent horizontalement (overflow-x), donc pas besoin du bouton "voir tout" :
// on affiche juste tous les badges et on laisse l'utilisateur glisser. Sur desktop, la ligne est coupée
// (overflow:hidden) : on mesure précisément combien de badges COMPLETS tiennent dans la largeur dispo et
// on masque le reste, plutôt que de laisser le dernier badge visible coupé à moitié par le clip CSS.
function updateShopAchvViewAllVisibility(){
  const grid = document.querySelector('#shopAchvCard .achv-grid-collapsible');
  const btn = $('shopAchvViewAllBtn');
  if(!grid || !btn) return;
  const badges = Array.from(grid.querySelectorAll('.achv-badge'));
  { const swx = grid.closest('.sw'); if(swx && swx.dataset.fixed==='1'){ return; } }
  const isMobile = false;   // plus de comportement mobile spécifique : la disposition mobile est gérée par les widgets
  if(isMobile){
    badges.forEach(b => { b.style.display = ''; });
    shopAchvHasOverflow = false;
    btn.hidden = true;
    return;
  }
  if(shopAchvExpanded){
    badges.forEach(b => { b.style.display = ''; });
    btn.hidden = !shopAchvHasOverflow;
    return;
  }
  badges.forEach(b => { b.style.display = ''; });
  const containerWidth = grid.clientWidth;
  const gap = parseFloat(getComputedStyle(grid).columnGap) || 0;
  let used = 0, fitCount = 0;
  for(let i=0;i<badges.length;i++){
    const w = badges[i].offsetWidth;
    const next = used + (fitCount>0 ? gap : 0) + w;
    if(next <= containerWidth + 0.5){ used = next; fitCount++; } else break;
  }
  shopAchvHasOverflow = fitCount < badges.length;
  badges.forEach((b,i) => { b.style.display = i < fitCount ? '' : 'none'; });
  btn.hidden = !shopAchvHasOverflow;
}
function openAchvOverlay(){
  const d = T[LANG], src = document.querySelectorAll('#shopAchvCard .achv-badge');
  const ov = document.createElement('div'); ov.className = 'achv-ov';
  const un = [...src].filter(b=>b.classList.contains('unlocked')).length;
  ov.innerHTML = `<div class="achv-ov-p"><div class="achv-ov-h"><h3>${d.sellerAchvTitle} · ${un}/${src.length}</h3><button type="button" class="btn-secondary" style="width:auto;padding:6px 12px;">✕</button></div><div class="achv-ov-g"></div></div>`;
  const g = ov.querySelector('.achv-ov-g');
  src.forEach(b=>{ const c = b.cloneNode(true); c.style.display=''; g.appendChild(c); });
  const close = ()=>{ ov.remove(); document.removeEventListener('keydown', esc); };
  const esc = e=>{ if(e.key==='Escape') close(); };
  ov.addEventListener('click', e=>{ if(e.target===ov || e.target.closest('button')) close(); });
  document.addEventListener('keydown', esc);
  const host = $('view-seller-shop'); if(host){ const a = getComputedStyle(host).getPropertyValue('--accent'); if(a) ov.style.setProperty('--accent', a.trim()); }
  document.body.appendChild(ov);
}
function toggleShopAchvExpanded(){
  { const sw = document.querySelector('.sw[data-w="ach"]'); if(sw && sw.dataset.fixed==='1'){ openAchvOverlay(); return; } }
  shopAchvExpanded = !shopAchvExpanded;
  const card = $('shopAchvCard');
  if(card) card.classList.toggle('achv-expanded', shopAchvExpanded);
  const btn = $('shopAchvViewAllBtn');
  if(btn) btn.textContent = shopAchvExpanded ? T[LANG].viewLessAchvBtn : T[LANG].viewAllAchvBtn;
  updateShopAchvViewAllVisibility();
}
let shopAchvResizeTimer = null;
window.addEventListener('resize', () => {
  clearTimeout(shopAchvResizeTimer);
  shopAchvResizeTimer = setTimeout(() => {
    if($('shopAchvCard') && !$('shopAchvCard').hidden) updateShopAchvViewAllVisibility();
  }, 200);
});
function announceSellerAchievement(key){
  const d = T[LANG];
  toastShow('🏆 ' + d.achvUnlocked + ' ' + d.sellerAchvLabels[key]);
  const badgeEl = document.querySelector(`.achv-badge[data-skey="${key}"]`);
  pixelBurst(badgeEl || $('sellerAchvCard'), 20);
}
async function checkAndRenderSellerAchievements(boxId){
  if(!profile || !(profile.is_seller || profile.role === 'admin') || !session) return;
  const stats = await fetchSellerShopStats(session.user.id);
  if(!stats) return;
  const unlocked = await fetchUnlockedSellerAchievements(session.user.id);
  const newlyUnlocked = [];
  for(const a of SELLER_ACHIEVEMENTS){
    if(!unlocked.has(a.key) && a.check(stats)){
      const { error, data } = await sb.from('seller_achievements').insert({ seller_id: session.user.id, key: a.key }).select();
      if(error) console.error('Achievement vendeur non débloqué ('+a.key+') :', error);
      if(!error && data && data.length){ unlocked.add(a.key); newlyUnlocked.push(a.key); memoReset(); }
    }
  }
  if(boxId) renderSellerAchievements(unlocked, stats, boxId);
  newlyUnlocked.forEach(key => setTimeout(() => announceSellerAchievement(key), 400));
}

async function saveProfileDefaults(){
  if(!session) return;
  const { error } = await sb.from('profiles').update({
    default_system: $('profileSystem').value,
    default_location: $('profileLocation').value.trim()
  }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  await loadProfile();
  sweep();
  toastShow(T[LANG].savedDefaultLoc);
}
// Message unique récapitulant les équipages déjà rejoints (coursier et/ou vendeur), au lieu de
// répéter le même "tu fais déjà partie de l'équipage" dans chaque encadré de demande de rôle.
function renderAccountInfoCard(){
  const box = $('accountInfoCard'); if(!box || !profile) return;
  const d = T[LANG];
  const row = (l, v) => `<div class="li" style="display:flex; justify-content:space-between; gap:12px; padding:11px 0; border-top:1px solid var(--border); font-size:14px;"><span style="color:var(--muted);">${l}</span><span>${escHtml(v)}</span></div>`;
  box.innerHTML = `<h3>${d.pAccTitle}</h3>
    ${row('Discord', profile.discord_username ? '@'+profile.discord_username : '—')}
    ${row('RSI', profile.rsi_handle || '—')}
    ${row(d.pAccRole, memberRoleLabel(profile))}
    <div style="display:flex; justify-content:flex-end; padding-top:16px; border-top:1px solid var(--border);"><button type="button" class="mk-btn mute sm" onclick="doLogout()">${d.logout}</button></div>`;
}
function renderCrewStatusCard(){
  const box = $('crewStatusCard'); if(!box || !profile) return;
  const d = T[LANG];
  if(profile.role !== 'admin' && profile.is_courier){
    box.hidden = false;
    box.innerHTML = `<p class="muted">${d.crewStatusCourier}</p>`;
  } else {
    box.hidden = true;
    box.innerHTML = '';
  }
}
function renderCourierRequestCard(){
  const box = $('courierRequestCard'); if(!box || !profile) return;
  const d = T[LANG];
  if(profile.role === 'admin' || profile.is_courier){
    box.hidden = true; box.innerHTML = '';
    return;
  }
  box.hidden = false;
  if(profile.courier_request === 'pending'){
    box.innerHTML = `<p>${d.courierPending}</p>`;
  } else if(profile.courier_request === 'rejected'){
    box.innerHTML = `<p class="muted">${d.courierRejectedNote}</p><button class="btn-secondary" style="width:100%" onclick="requestCourier()">${d.becomeCourierBtn}</button>`;
  } else {
    box.innerHTML = `<button class="btn-secondary" style="width:100%" onclick="requestCourier()">${d.becomeCourierBtn}</button>`;
  }
}
function renderSellerRequestCard(){
  const box = $('sellerRequestCard'); if(!box) return;
  box.hidden = true; box.innerHTML = '';
}
async function requestSeller(){
  if(!session) return;
  const { error } = await sb.from('profiles').update({ seller_request: 'pending' }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  notifyAllAdmins('admin_seller_app', session.user.id);
  await loadProfile();
  renderSellerAd();
  sweep();
}
async function requestCourier(){
  if(!session) return;
  const { error } = await sb.from('profiles').update({ courier_request: 'pending' }).eq('id', session.user.id);
  if(error){ alert('Erreur : '+error.message); return; }
  notifyAllAdmins('admin_courier_app', session.user.id);
  await loadProfile();
  renderCourierRequestCard();
  renderCourierAd();
  sweep();
}
// --- PUB "DEVENIR COURSIER" (bannière sur le dashboard client) ---
function renderCourierAd(boxId){
  const box = $(boxId || 'courierAdCard'); if(!box || !profile) return;
  if(profile.role === 'admin' || profile.is_courier){ box.hidden = true; return; }
  const d = T[LANG];
  box.hidden = false;
  const courierAdLogo = `
    <div class="logo-icon-wrap">
      <svg class="logo-anim-hero" viewBox="0 0 1260 750" role="img" aria-label="Couriers United"><use href="#cuLogoStatic"/></svg>
      <svg class="logo-star s1" viewBox="0 0 7 7" shape-rendering="crispEdges"><use href="#cuStar"/></svg>
      <svg class="logo-star s2" viewBox="0 0 7 7" shape-rendering="crispEdges"><use href="#cuStar"/></svg>
      <svg class="logo-star s3" viewBox="0 0 7 7" shape-rendering="crispEdges"><use href="#cuStar"/></svg>
    </div>`;
  if(profile.courier_request === 'pending'){
    box.innerHTML = `
      <div class="courier-ad-icon">${courierAdLogo}</div>
      <div class="courier-ad-text"><strong>${d.courierAdTitle}</strong><p>${d.courierPending}</p></div>
    `;
  } else {
    box.innerHTML = `
      <div class="courier-ad-icon">${courierAdLogo}</div>
      <div class="courier-ad-text"><strong>${d.courierAdTitle}</strong><p>${d.courierAdSub}</p></div>
      <button class="btn-secondary" onclick="requestCourier()">${d.courierAdBtn}</button>
    `;
  }
}
// --- PUB "OUVRE / REPRENDS TON SHOP" (côté client) + RAPPEL VENDEUR (sur son propre shop) ---
// Tout le monde peut ouvrir un shop. La pub apparaît quand le joueur n'a aucune annonce ni blueprint en ligne :
//   - pas de shop  -> "Ouvre ton shop"      - shop vide -> "Reprends ton shop"
// Le rappel vendeur apparaît sur son shop quand sa dernière annonce date de plus de SHOP_STALE_DAYS jours.
const SHOP_STALE_DAYS = 14;
let myShopStateCache = null, myShopStateAt = 0;
async function getMyShopState(force){
  if(!session) return null;
  if(!force && myShopStateCache && Date.now() - myShopStateAt < 60000) return myShopStateCache;
  const uid = session.user.id;
  const [shop, lst, bps] = await Promise.all([
    sb.from('marketplace_shops').select('id,shop_name').eq('id', uid).maybeSingle(),
    sb.from('marketplace_listings').select('created_at', { count:'exact' }).eq('seller_id', uid).eq('is_deleted', false).order('created_at', { ascending:false }).limit(1),
    sb.from('blueprints').select('created_at', { count:'exact' }).eq('seller_id', uid).eq('is_deleted', false).order('created_at', { ascending:false }).limit(1)
  ]);
  if(shop.error || lst.error || bps.error) return null;
  const last = [lst.data && lst.data[0] && lst.data[0].created_at, bps.data && bps.data[0] && bps.data[0].created_at].filter(Boolean).sort().pop() || null;
  myShopStateCache = { shopName: shop.data ? shop.data.shop_name : null, items: (lst.count || 0) + (bps.count || 0), last };
  myShopStateAt = Date.now();
  return myShopStateCache;
}
function shopAdDismissed(key, days){
  try{ const t = +localStorage.getItem('cuAdX_' + key); return t && (Date.now() - t) < days * 86400000; }catch(e){ return false; }
}
function dismissShopAd(key, boxId){
  try{ localStorage.setItem('cuAdX_' + key, String(Date.now())); }catch(e){}
  const box = $(boxId); if(box) box.hidden = true;
  if(key === 'client') ['sellerAdCard','mktShopAdCard'].forEach(id => { const b = $(id); if(b) b.hidden = true; });
}
const SHOP_AD_ICON = `<svg viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true"><g fill="currentColor"><rect x="1" y="2" width="14" height="2"/><rect x="1" y="4" width="2" height="3"/><rect x="5" y="4" width="2" height="3"/><rect x="9" y="4" width="2" height="3"/><rect x="13" y="4" width="2" height="3"/><rect x="2" y="7" width="12" height="1"/><rect x="2" y="8" width="1" height="7"/><rect x="13" y="8" width="1" height="7"/><rect x="2" y="14" width="12" height="1"/><rect x="4" y="9" width="3" height="5"/><rect x="9" y="9" width="3" height="3"/></g></svg>`;
function shopAdHtml(o){
  return `<div class="shop-ad-ic">${SHOP_AD_ICON}</div>
    <div class="shop-ad-tx"><span class="shop-ad-k">${o.k}</span><div class="shop-ad-t">${o.t}</div><div class="shop-ad-s">${o.s}</div></div>
    <button type="button" class="shop-ad-cta" onclick="${o.go}">${o.cta}</button>
    <button type="button" class="shop-ad-x" onclick="dismissShopAd('${o.key}','${o.box}')" aria-label="${T[LANG].shAdClose}">✕</button>`;
}
async function renderSellerAd(boxId){
  const ids = boxId ? [boxId] : ['sellerAdCard', 'mktShopAdCard'];
  const boxes = ids.map(id => $(id)).filter(Boolean);
  if(!boxes.length) return;
  const hide = () => boxes.forEach(b => { b.hidden = true; });
  if(!profile || !session || profile.role === 'admin' || !profile.is_seller || shopAdDismissed('client', 3)) return hide();
  const st = await getMyShopState();
  if(!st || st.items > 0) return hide();
  const d = T[LANG];
  boxes.forEach(box => {
    const o = st.shopName
      ? { k:d.shAdResumeK, t:d.shAdResumeT.replace('{shop}', escHtml(st.shopName)), s:d.shAdResumeS, cta:d.shAdResumeCta, go:"openSellerCreateOption('listing')" }
      : { k:d.shAdOpenK, t:d.shAdOpenT, s:d.shAdOpenS, cta:d.shAdOpenCta, go:"setAdminView('seller')" };
    box.innerHTML = shopAdHtml({ ...o, key:'client', box:box.id });
    box.hidden = false;
  });
}
async function renderSellerNudge(){
  const box = $('sellerNudgeCard'); if(!box) return;
  box.hidden = true;
  if(!session || shopAdDismissed('nudge', 7)) return;
  const st = await getMyShopState(true);
  if(!st) return;
  const d = T[LANG];
  if(!st.shopName){
    box.innerHTML = shopAdHtml({ k:d.shNewK, t:d.shNewT, s:d.shNewS, cta:d.shNewCta, go:"openSellerShopEdit()", key:'nudge', box:'sellerNudgeCard' });
    box.hidden = false;
    return;
  }
  let o = null;
  if(st.items === 0){
    o = { k:d.shNudgeEmptyK, t:d.shNudgeEmptyT, s:d.shNudgeEmptyS };
  } else if(st.last){
    const days = Math.floor((Date.now() - new Date(st.last).getTime()) / 86400000);
    if(days >= SHOP_STALE_DAYS){
      const date = new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-FR' : 'en-GB', { day:'numeric', month:'long' }).format(new Date(st.last));
      o = { k:d.shNudgeK, t:d.shNudgeT.replace('{n}', days), s:d.shNudgeS.replace('{date}', date) };
    }
  }
  if(!o) return;
  box.innerHTML = shopAdHtml({ ...o, cta:d.shNudgeCta, go:"openSellerCreateOption('listing')", key:'nudge', box:'sellerNudgeCard' });
  box.hidden = false;
}

// --- NOTIFICATIONS TEMPS RÉEL (candidature coursier) ---
let profileChannel = null;
let notifChannel = null;
// --- DONNÉES TEMPS RÉEL (orders / marketplace_listings / marketplace_inquiries) ---
// Le canal "orders" complet (toute la table, non filtré) n'est ouvert QUE pour les coursiers/admin : ce sont
// les seuls qui ont besoin de voir apparaître/disparaître en direct les commandes en attente de n'importe
// quel client. Les clients et vendeurs reçoivent à la place des canaux filtrés côté Postgres (client_id /
// seller_id = mon id) : ça évite qu'un simple client ou vendeur reçoive (et fasse gonfler les logs/egress
// Realtime pour rien) chaque commande créée par tout le monde sur le site alors que ça ne le concerne pas.
// marketplace-realtime reste large : un client qui parcourt la marketplace doit voir toutes les annonces de
// tous les vendeurs, donc rien à filtrer par utilisateur là-dessus.
// Regroupe les rafales d'événements temps réel : si plusieurs changements arrivent coup sur coup (ex. plusieurs
// annonces modifiées), on ne recharge la liste qu'une seule fois après un court délai, au lieu d'une fois par
// événement et par visiteur connecté (ce qui multiplie les requêtes/logs quand beaucoup de monde est en ligne).
const __debounceTimers = {};
function runDebounced(key, fn, ms){
  clearTimeout(__debounceTimers[key]);
  __debounceTimers[key] = setTimeout(fn, ms || 1200);
}
// Mémo de très courte durée (3 s) : quand plusieurs blocs d'une même page demandent exactement la même
// donnée au même moment (ex. le profil qui recalcule 2-3 fois les stats de livraisons), on ne fait qu'UNE
// requête et on partage le résultat. memoReset() vide tout (appelé à l'ouverture des pages et sur les
// événements temps réel) pour ne jamais afficher une donnée périmée.
const __memo = new Map();
function memoOnce(key, fn){
  const hit = __memo.get(key);
  if(hit) return hit;
  const pr = Promise.resolve().then(fn);
  __memo.set(key, pr);
  pr.catch(() => { if(__memo.get(key) === pr) __memo.delete(key); });
  setTimeout(() => { if(__memo.get(key) === pr) __memo.delete(key); }, 3000);
  return pr;
}
function memoReset(){ __memo.clear(); }
let ordersChannel = null, ordersClientChannel = null, ordersSellerChannel = null, marketplaceChannel = null, inquiriesChannel = null, blueprintRequestsChannel = null;
function subscribeDataChannels(){
  if(!session || !profile) return;
  const isCourierOrAdmin = profile.is_courier || profile.role === 'admin';
  const isSellerOrAdmin = profile.is_seller || profile.role === 'admin';
  if(isCourierOrAdmin && !ordersChannel) ordersChannel = sb.channel('orders-realtime')
    .on('postgres_changes', { event:'*', schema:'public', table:'orders' }, () => {
      memoReset();
      const v = effectiveView();
      if(v === 'courier' && !$('view-courier-dash').hidden) runDebounced('courierData', loadCourierData);
      if(v === 'admin' && !$('view-seller-shop').hidden && shopViewingSellerId === session.user.id){ checkAndRenderSellerAchievements('shopAchvCard'); fetchSellerShopStats(session.user.id).then(stats => renderShopStats($('shopStatsCard'), stats)); }
    })
    .subscribe();
  if(!ordersClientChannel) ordersClientChannel = sb.channel('orders-client-'+session.user.id)
    .on('postgres_changes', { event:'*', schema:'public', table:'orders', filter:`client_id=eq.${session.user.id}` }, () => {
      memoReset();
      if(effectiveView() === 'client' && !$('view-client-dash').hidden && clientTab === 'deliveries') runDebounced('clientDash', loadClientDashboard);
    })
    .subscribe();
  if(isSellerOrAdmin && !ordersSellerChannel) ordersSellerChannel = sb.channel('orders-seller-'+session.user.id)
    .on('postgres_changes', { event:'*', schema:'public', table:'orders', filter:`seller_id=eq.${session.user.id}` }, () => {
      memoReset();
      if(effectiveView() === 'seller' && !$('view-seller-shop').hidden && shopViewingSellerId === session.user.id){ checkAndRenderSellerAchievements('shopAchvCard'); fetchSellerShopStats(session.user.id).then(stats => renderShopStats($('shopStatsCard'), stats)); }
    })
    .subscribe();
  if(!marketplaceChannel) marketplaceChannel = sb.channel('marketplace-realtime')
    .on('postgres_changes', { event:'*', schema:'public', table:'marketplace_listings' }, () => {
      const v = effectiveView();
      if(v === 'client' && !$('view-client-dash').hidden && clientTab === 'marketplace') runDebounced('mktFeed', loadMarketplaceFeed, 2000);
      if(v === 'seller' && !$('view-seller-shop').hidden && shopViewingSellerId === session.user.id) loadMyListings();
    })
    .subscribe();
  if(!inquiriesChannel) inquiriesChannel = sb.channel('inquiries-realtime')
    .on('postgres_changes', { event:'*', schema:'public', table:'marketplace_inquiries' }, () => {
      runDebounced('msgRefresh', msgRefreshAfterAction, 600);
    })
    .subscribe();
  // Même principe que inquiriesChannel ci-dessus, pour les demandes de craft blueprint (table
  // blueprint_requests) : sans ça, le vendeur ne voyait une nouvelle demande (et le client un
  // accepter/refuser) qu'au prochain rechargement complet de la messagerie.
  if(!blueprintRequestsChannel) blueprintRequestsChannel = sb.channel('blueprint-requests-realtime')
    .on('postgres_changes', { event:'*', schema:'public', table:'blueprint_requests' }, () => {
      runDebounced('msgRefresh', msgRefreshAfterAction, 600);
    })
    .subscribe();
}
function unsubscribeDataChannels(){
  if(ordersChannel){ sb.removeChannel(ordersChannel); ordersChannel = null; }
  if(ordersClientChannel){ sb.removeChannel(ordersClientChannel); ordersClientChannel = null; }
  if(ordersSellerChannel){ sb.removeChannel(ordersSellerChannel); ordersSellerChannel = null; }
  if(marketplaceChannel){ sb.removeChannel(marketplaceChannel); marketplaceChannel = null; }
  if(inquiriesChannel){ sb.removeChannel(inquiriesChannel); inquiriesChannel = null; }
  if(blueprintRequestsChannel){ sb.removeChannel(blueprintRequestsChannel); blueprintRequestsChannel = null; }
}

// --- PRÉSENCE TEMPS RÉEL (membres en ligne + coursiers disponibles) ---
let presenceChannel = null;
let onlineUserIds = new Set();
function subscribePresenceChannel(){
  if(presenceChannel || !session) return;
  presenceChannel = sb.channel('site-presence', { config: { presence: { key: session.user.id } } });
  presenceChannel
    .on('presence', { event: 'sync' }, () => {
      const state = presenceChannel.presenceState();
      onlineUserIds = new Set(Object.keys(state));
      // l'app overlay du même joueur est lancée sur son PC → le site se tait (l'overlay joue déjà les sons)
      try{ window.cuOverlayActive = ((state[session.user.id] || []).some(m => m && m.via === 'overlay' && m.app)); }catch(e){}
      renderOnlineBadge();
      renderMsgPresence();
      const panel = $('onlinePanel');
      if(panel && !panel.hidden) renderOnlinePanelContent();
    })
    .subscribe(async (status) => {
      if(status === 'SUBSCRIBED') await presenceChannel.track({ online_at: new Date().toISOString() });
    });
}
function unsubscribePresenceChannel(){
  if(presenceChannel){ sb.removeChannel(presenceChannel); presenceChannel = null; }
  onlineUserIds = new Set();
  renderOnlineBadge();
}
// Pastille de présence de la messagerie : verte si la personne est connectée en ce moment (site ou overlay),
// grise sinon. Avant, la pastille du fil était toujours verte (purement décorative) : trompeur.
function renderMsgPresence(){
  const d = T[LANG];
  document.querySelectorAll('.msg-conv-row[data-uid]').forEach(r => {
    const on = onlineUserIds.has(r.dataset.uid);
    const dot = r.querySelector('.cu-pres'); if(dot) dot.classList.toggle('on', on);
  });
  const pid = currentMsgThreadPartnerId, on = !!(pid && onlineUserIds.has(pid));
  ['msgThreadView', 'msgThreadViewMobile'].forEach(id => {
    const v = $(id); if(!v) return;
    v.classList.toggle('partner-online', on);
    let tag = v.querySelector('.msg-pres-tag');
    const head = v.querySelector('.msg-thread-header, .msg-mobile-header');
    if(!tag && head){ tag = document.createElement('span'); tag.className = 'msg-pres-tag'; const clr = head.querySelector('.msg-thread-clear'); head.insertBefore(tag, clr); }
    if(tag){ tag.textContent = on ? d.presOn : d.presOff; tag.classList.toggle('on', on); }
  });
}
function renderOnlineBadge(){
  const el = $('onlineCountLabel'); if(el) el.textContent = String(onlineUserIds.size);
  refreshCouriersOnlineStat();
}
// « Coursiers en ligne » = coursiers marqués disponibles ET réellement connectés en ce moment (présence temps réel),
// et non plus tous les coursiers disponibles (même déconnectés).
function couriersOnlineCountQuery(){
  const ids = Array.from(onlineUserIds || []);
  if(!ids.length) return Promise.resolve({ count:0 });
  return sb.from('profiles').select('id',{count:'exact',head:true}).eq('available_for_delivery', true).in('id', ids);
}
let couriersOnlineStatT = null;
function refreshCouriersOnlineStat(){
  clearTimeout(couriersOnlineStatT);
  couriersOnlineStatT = setTimeout(async () => {
    const box = $('clientHomeStats'); if(!box || !box.children.length) return;
    const { count } = await couriersOnlineCountQuery();
    const v = box.children[3] && box.children[3].querySelector('.mk-stat-v');
    if(v && typeof count === 'number') v.textContent = count;
  }, 400);
}
function toggleOnlinePanel(){
  const panel = $('onlinePanel');
  if(!panel) return;
  if(panel.hidden){
    $('settingsPanel') && ($('settingsPanel').hidden = true);
    closeMessagesPanel();
    panel.hidden = false;
    panel.classList.remove('msg-panel-anim'); void panel.offsetWidth; panel.classList.add('msg-panel-anim');
    renderOnlinePanelContent();
  } else {
    panel.hidden = true;
  }
}
document.addEventListener('click', (e) => {
  const panel = $('onlinePanel');
  if(!panel || panel.hidden) return;
  if(!panel.contains(e.target) && !e.target.closest('.online-badge-btn')) panel.hidden = true;
});
// Liste des joueurs en ligne : une ligne = pastille, pseudo (+ « admin » en petit), bouton message à droite.
// Trois groupes sans doublon : Crew available, Courier available, puis En ligne.
function olEsc(v){ return String(v == null ? '' : v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]); }
function onlineMemberRowHtml(p){
  const d = T[LANG];
  const name = (p && (p.rsi_handle || p.discord_username)) || '—';
  const meId = session && session.user ? session.user.id : null, isMe = p.id === meId;
  const nameHtml = p.id
    ? `<span class="online-member-name-link" onclick="event.stopPropagation(); openPublicProfile('${p.id}'); $('onlinePanel').hidden = true;">${olEsc(name)}</span>`
    : `<span>${olEsc(name)}</span>`;
  const adm = p.role === 'admin' ? `<em class="ol-adm">admin</em>` : '';
  const msg = p.id && !isMe && session
    ? `<button type="button" class="ol-msg" title="${d.onlineMsg}" aria-label="${d.onlineMsg} · ${olEsc(name)}" onclick="event.stopPropagation(); $('onlinePanel').hidden = true; openMsgThreadWithUser('${p.id}');"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 5h16v11H9l-5 4z"/></svg></button>`
    : '';
  return `<div class="online-member-row ol-row${isMe ? ' is-me' : ''}"><i class="ol-dot"></i><div class="ol-n">${nameHtml}${adm}</div>${msg}</div>`;
}
async function renderOnlinePanelContent(){
  const d = T[LANG];
  const ids = Array.from(onlineUserIds);
  const body = $('olBody'); if(!body) return;
  const setN = (id, n) => { const el = $(id); if(el) el.textContent = n; };
  setN('olTotal', ids.length);
  if(!ids.length){ body.innerHTML = `<div class="online-empty">${d.onlineNoneYet}</div>`; return; }
  const { data } = await sb.from('profiles').select('id,discord_username,rsi_handle,is_courier,available_for_delivery,role').in('id', ids);
  const byId = {};
  (data || []).forEach(p => { byId[p.id] = p; });
  const meId = session && session.user ? session.user.id : null;
  const members = ids.map(id => byId[id] || { id });
  members.sort((a, b) => (a.id === meId ? -1 : b.id === meId ? 1 : 0) || (a.rsi_handle || a.discord_username || '').localeCompare(b.rsi_handle || b.discord_username || ''));
  // dispo (bouton « Ma dispo ») : soit crewman, soit coursier
  const mode = {};
  try{
    const r = await sb.from('crew_lfg').select('*').in('user_id', ids).gt('expires_at', new Date().toISOString());
    ((r && r.data) || []).forEach(x => { mode[x.user_id] = x.as_courier ? 'courier' : 'crew'; });
  }catch(e){}
  members.forEach(p => { if(!mode[p.id] && p.is_courier && p.available_for_delivery) mode[p.id] = 'courier'; });
  const crew = members.filter(p => mode[p.id] === 'crew'), cour = members.filter(p => mode[p.id] === 'courier'), rest = members.filter(p => !mode[p.id]);
  const sec = (cls, title, list, extra) => list.length || extra ? `<div class="ol-sec ${cls}"><div class="ol-sec-h"><i></i><span>${title}</span><em>${list.length}</em></div><div class="online-list">${list.map(onlineMemberRowHtml).join('')}${extra || ''}</div></div>` : '';
  const alone = members.length === 1 && members[0].id === meId ? `<div class="online-empty">${d.onlineAlone}</div>` : '';
  body.innerHTML = sec('ol-sec-crew', d.onlineCrewAv, crew) + sec('ol-sec-cour', d.onlineCourierAv, cour) + sec('ol-sec-on', d.onlineAllMembersTitle, rest, alone);
}

// --- DISPONIBILITÉ COURSIER (« disponible pour livrer ») ---
// Un seul interrupteur d'état (.cu-duty, style dans cu-ui.css), rendu à deux endroits :
// la barre du haut (visible partout pour un coursier) et le bandeau en tête de Jobs › Courier runs.
// L'overlay en jeu écrit la même colonne : le canal temps réel du profil remet tout à jour.
function dutyCanUse(){ return !!(session && profile && (profile.is_courier || profile.role === 'admin')); }
function dutyBtnHtml(on, withKicker){
  const d = T[LANG];
  return `<button type="button" class="cu-duty${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-duty title="${d.availForDeliveryTitle}" aria-label="${d.availForDeliveryTitle}">
    <span class="cu-duty-led" aria-hidden="true"></span>
    <span class="cu-duty-tx">${withKicker ? `<small>${d.dutyK}</small>` : ''}<b>${on ? d.dutyOn : d.dutyOff}</b></span>
    <span class="cu-duty-sw" aria-hidden="true"><i></i></span></button>`;
}
// Plus de bouton coursier à part : la dispo coursier se règle dans « Ma dispo » (cu-crew.js : crewman, coursier ou les deux).
function renderDutyTop(){ const slot = $('cuDutyTop'); if(slot) slot.remove(); }
function renderCourierAvailToggle(){
  renderDutyTop();
  const box = $('courierAvailCard'); if(!box) return;
  box.hidden = true; box.style.display = "none"; box.innerHTML = "";   // « Ma dispo » est déjà dans la barre des Jobs, au-dessus de tous les onglets
}
function dutyFx(){
  document.querySelectorAll('.cu-duty[data-duty]').forEach(el => { el.classList.remove('fx'); void el.offsetWidth; el.classList.add('fx'); setTimeout(() => el.classList.remove('fx'), 700); });
}
let dutyBusy = false;
async function toggleAvailForDelivery(){
  if(!session || !profile || dutyBusy) return;
  dutyBusy = true;
  const newVal = !profile.available_for_delivery;
  profile.available_for_delivery = newVal;               // retour immédiat, annulé en cas d'erreur
  renderCourierAvailToggle(); dutyFx();
  document.querySelectorAll('.cu-duty[data-duty]').forEach(el => el.setAttribute('aria-busy', 'true'));
  const { error } = await sb.from('profiles').update({ available_for_delivery: newVal }).eq('id', session.user.id);
  dutyBusy = false;
  if(error){ profile.available_for_delivery = !newVal; renderCourierAvailToggle(); alert('Erreur : ' + error.message); return; }
  renderCourierAvailToggle();
  try{ if(typeof refreshCouriersOnlineStat === 'function') refreshCouriersOnlineStat(); }catch(e){}
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.cu-duty[data-duty]'); if(!b) return;
  e.preventDefault(); e.stopPropagation(); toggleAvailForDelivery();
});
// retour sur l'onglet : relit l'état (il a pu changer depuis l'overlay en jeu)
document.addEventListener('visibilitychange', async () => {
  if(document.hidden || !dutyCanUse()) return;
  const { data } = await sb.from('profiles').select('available_for_delivery').eq('id', session.user.id).maybeSingle();
  if(data && !!data.available_for_delivery !== !!profile.available_for_delivery){ profile.available_for_delivery = data.available_for_delivery; renderCourierAvailToggle(); }
});

// --- SONS DE NOTIFICATION (messagerie + nouvelles courses coursier) ---
const SND_MSG_B64 = ""; // ancien son mp3 retiré : les sons sont générés par cu-notify.js
const SND_ORDER_B64 = "";
let notifSoundEnabled = true;
try{ notifSoundEnabled = (localStorage.getItem('su-sound') !== 'off'); }catch(e){}
// Volume des sons de notif (0-100, slider dans le panneau réglages) : un seul réglage global pour les deux
// sons (message + nouvelle course), par souci de simplicité pour la personne qui règle ça une fois.
let notifVolume = 60;
try{ const v = parseInt(localStorage.getItem('su-sound-volume'), 10); if(!isNaN(v)) notifVolume = Math.min(100, Math.max(0, v)); }catch(e){}
let sndMsgEl = null, sndOrderEl = null;
let notifAudioUnlocked = false;
function initNotifSounds(){
  return; // plus de fichiers audio : voir cu-notify.js (sons synthétisés)
  try{
    sndMsgEl = new Audio('data:audio/mpeg;base64,' + SND_MSG_B64);
    sndOrderEl = new Audio('data:audio/mpeg;base64,' + SND_ORDER_B64);
    sndMsgEl.volume = notifVolume / 100; sndOrderEl.volume = notifVolume / 100;
    sndMsgEl.preload = 'auto'; sndOrderEl.preload = 'auto';
  }catch(e){}
  // Les navigateurs bloquent souvent la lecture audio déclenchée par un événement realtime
  // (pas un vrai clic). On "débloque" donc la lecture dès la toute première interaction de
  // la personne sur la page (clic, touche, tap), en jouant puis coupant aussitôt chaque son.
  const unlock = () => {
    if(notifAudioUnlocked) return;
    notifAudioUnlocked = true;
    [sndMsgEl, sndOrderEl].forEach(el => {
      if(!el) return;
      try{
        const p = el.play();
        if(p && p.catch) p.catch(()=>{});
        el.pause(); el.currentTime = 0;
      }catch(e){}
    });
    ['pointerdown','keydown'].forEach(ev => document.removeEventListener(ev, unlock));
  };
  ['pointerdown','keydown'].forEach(ev => document.addEventListener(ev, unlock, { once:false, passive:true }));
}
function playNotifSound(category){
  if(!notifSoundEnabled) return;
  if(category === 'client_new_listing') return;
  if(window.CUNotify){ window.CUNotify.play(category === 'msg' ? 'comms' : ({direct_message:'comms',courier_pending:'courier',client_orders:'order',jobs:'job',client_order_removed:'alert'})[category] || (/marketplace|resource_offer|blueprint_request/.test(category) ? 'trade' : 'comms')); return; }
  return;
  // Pas de son pour les nouvelles annonces marketplace (la pastille rouge suffit) : on garde le son
  // uniquement pour les nouveaux messages (chat) et les nouvelles livraisons à traiter (coursiers).
  if(category === 'client_new_listing') return;
  const el = category === 'courier_pending' ? sndOrderEl : sndMsgEl;
  if(!el) return;
  try{
    const clone = el.cloneNode(true);
    clone.volume = el.volume;
    const p = clone.play();
    if(p && p.catch) p.catch(err => console.warn('Son de notif bloqué par le navigateur :', err));
  }catch(e){ console.warn('Son de notif erreur :', e); }
}
function updateSoundToggleBtn(){
  const btn = $('panelSoundToggleBtn'); if(!btn) return;
  const d = T[LANG];
  btn.textContent = notifSoundEnabled ? d.soundOn : d.soundOff;
  btn.classList.toggle('active', notifSoundEnabled);
  updateSoundVolumeUI();
}
function toggleNotifSound(){
  notifSoundEnabled = !notifSoundEnabled;
  try{ localStorage.setItem('su-sound', notifSoundEnabled ? 'on' : 'off'); }catch(e){}
  updateSoundToggleBtn();
  if(notifSoundEnabled) playNotifSound('msg');
}
// Reflète notifVolume dans le slider + le pourcentage affiché (appelé à l'ouverture du panneau réglages,
// et après tout changement de volume).
function updateSoundVolumeUI(){
  const slider = $('panelSoundVolumeSlider');
  if(slider) slider.value = notifVolume;
  const val = $('panelSoundVolumeVal');
  if(val) val.textContent = notifVolume + '%';
}
function onSoundVolumeInput(v){
  notifVolume = Math.min(100, Math.max(0, parseInt(v, 10) || 0));
  try{ localStorage.setItem('su-sound-volume', String(notifVolume)); }catch(e){}
  if(sndMsgEl) sndMsgEl.volume = notifVolume / 100;
  if(sndOrderEl) sndOrderEl.volume = notifVolume / 100;
  const val = $('panelSoundVolumeVal');
  if(val) val.textContent = notifVolume + '%';
}
// Aperçu audio du réglage en cours : joue le son de message au volume actuel du slider, même si les sons
// de notif sont désactivés (sinon impossible de prévisualiser/régler le volume avant de les réactiver).
function previewNotifSound(){
  if(window.CUNotify){ window.CUNotify.play('comms', true); return; }
  if(!sndMsgEl) return;
  try{
    const clone = sndMsgEl.cloneNode(true);
    clone.volume = notifVolume / 100;
    const p = clone.play();
    if(p && p.catch) p.catch(err => console.warn('Aperçu son bloqué par le navigateur :', err));
  }catch(e){ console.warn('Aperçu son erreur :', e); }
}

function subscribeNotifChannel(){
  if(notifChannel || !session) return;
  notifChannel = sb.channel('notifications-self-'+session.user.id)
    .on('postgres_changes', { event:'*', schema:'public', table:'notifications', filter:`user_id=eq.${session.user.id}` }, (payload) => {
      refreshNotifBadges();
      if(payload && payload.eventType === 'INSERT' && payload.new && payload.new.category === 'client_order_removed'){
        // Un admin vient de retirer une commande de ce client : popup tout de suite + rafraîchissement du tableau de bord.
        loadRemovedOrders();
        try{ if(effectiveView() === 'client' && !$('view-client-dash').hidden) loadClientDashboard(); }catch(e){}
        try{ if(effectiveView() === 'courier' && !$('view-courier-dash').hidden) loadCourierData(); }catch(e){}
        return;
      }
      if(payload && payload.eventType === 'INSERT' && payload.new){ playNotifSound(payload.new.category); }
      if(payload && payload.eventType === 'INSERT' && payload.new && payload.new.category === 'direct_message'){
        // Message reçu en live : on met à jour la liste des conversations, et le fil en cours s'il est ouvert.
        msgRefreshAfterAction();
      }
      if(profile && profile.role === 'admin' && !$('view-admin-dash').hidden){ loadCourierApplications(); loadSellerApplications(); }
    })
    .subscribe();
}
function unsubscribeNotifChannel(){
  if(notifChannel){ sb.removeChannel(notifChannel); notifChannel = null; }
}
function subscribeProfileChannel(){
  if(profileChannel || !session) return;
  profileChannel = sb.channel('profile-self-'+session.user.id)
    .on('postgres_changes', { event:'UPDATE', schema:'public', table:'profiles', filter:`id=eq.${session.user.id}` }, (payload) => {
      const wasCourierOrAdmin = profile && (profile.is_courier || profile.role === 'admin');
      const wasSellerOrAdmin = profile && (profile.is_seller || profile.role === 'admin');
      profile = payload.new; lookSync();
      // Si le rôle vient de changer (ex: candidature coursier/vendeur acceptée), on réabonne les canaux
      // "orders" scopés par rôle (voir subscribeDataChannels) pour que le nouveau coursier/vendeur reçoive
      // désormais le flux qui le concerne, sans attendre un rechargement complet de la page.
      const isCourierOrAdmin = profile.is_courier || profile.role === 'admin';
      const isSellerOrAdmin = profile.is_seller || profile.role === 'admin';
      if(isCourierOrAdmin !== wasCourierOrAdmin || isSellerOrAdmin !== wasSellerOrAdmin){ unsubscribeDataChannels(); subscribeDataChannels(); }
      checkCourierNotification();
      updateProfileChip();
      if(!$('view-profile').hidden) renderProfileView();
      if(!$('view-client-dash').hidden){ renderCourierAd(); renderSellerAd(); }
      renderCourierAvailToggle();
      if(profile && profile.role === 'admin' && !$('view-admin-dash').hidden){ loadAdmin(); }
    })
    .subscribe();
}
function unsubscribeProfileChannel(){
  if(profileChannel){ sb.removeChannel(profileChannel); profileChannel = null; }
}
async function checkCourierNotification(){
  if(!profile || !session) return;
  const d = T[LANG];
  if(profile.courier_request === 'accepted'){
    toastShow(d.courierAccepted, false);
    await sb.from('profiles').update({ courier_request: null }).eq('id', session.user.id);
    await loadProfile();
    updateProfileChip();
  } else if(profile.courier_request === 'rejected'){
    toastShow(d.courierRejected, true);
    await sb.from('profiles').update({ courier_request: null }).eq('id', session.user.id);
    await loadProfile();
    updateProfileChip();
  }
}

// --- ADMIN : dashboard (stats via la fonction SQL admin_dashboard) + gestion des membres ---
let allMembersCache = [];
let admPeriod = 7, admMemFilter = 'all', admMembersFull = false, admSort = 'recent', admOpenId = null, admShown = 12, admLast = null, admApps = [];
function admNum(n){ return (n === null || n === undefined) ? '—' : fmtNum(n); }
function admCompact(n){
  if(n === null || n === undefined) return '—';
  const a = Math.abs(n), loc = LANG === 'fr' ? 'fr-FR' : 'en-GB';
  if(a >= 1e6) return new Intl.NumberFormat(loc, { maximumFractionDigits: a >= 1e7 ? 0 : 2 }).format(n / 1e6) + ' M';
  if(a >= 1e4) return new Intl.NumberFormat(loc, { maximumFractionDigits: 0 }).format(n / 1e3) + ' k';
  return fmtNum(n);
}
function admAgo(iso){
  if(!iso) return '—';
  const s = (Date.now() - new Date(iso).getTime()) / 1000, d = T[LANG];
  if(s < 90) return d.admAgoNow;
  if(s < 3600) return d.admAgoMin.replace('{n}', Math.round(s/60));
  if(s < 86400) return d.admAgoH.replace('{n}', Math.round(s/3600));
  if(s < 86400*45) return d.admAgoD.replace('{n}', Math.round(s/86400));
  return d.admAgoMo.replace('{n}', Math.round(s/86400/30));
}
function setAdmPeriod(n){
  admPeriod = n;
  document.querySelectorAll('#admPeriod button').forEach(b => { const on = +b.dataset.d === n; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
  loadAdminStats();
}
async function loadAdmin(){
  if(!profile || profile.role !== 'admin') return;
  const r = $('axRefresh'); if(r) r.classList.add('spin');
  await Promise.all([loadCourierApplications(), loadAdminStats(), loadAdminMembers()]);
  if(r) r.classList.remove('spin');
}
async function loadAdminStats(){
  const d = T[LANG];
  const note = $('admSqlNote');
  const [{ data, error }, ov, hv] = await Promise.all([sb.rpc('admin_dashboard', { p_days: admPeriod }), sb.rpc('admin_overlay_stats', { p_days: admPeriod }).then(r => r, () => ({})),
    sb.rpc('admin_heavy_photos', { p_min: ADM_PH_MIN }).then(r => r, () => ({}))]);
  admHeavy = (hv && hv.data) || [];
  // radios des joueurs (cu-radio.js) : à valider / à l'antenne
  const [rp, rl] = await Promise.all(['pending', 'approved'].map(st => sb.from('player_radios').select('id', { count:'exact', head:true }).eq('status', st).then(r => r, () => ({}))));
  admRadio = { pending:(rp && rp.count) || 0, live:(rl && rl.count) || 0, ok:!!(rp && !rp.error) };
  if(data && ov && ov.data) data.overlay = ov.data;
  if(error || !data){
    if(note){ note.hidden = false; note.innerHTML = `<b>${d.admSqlTitle}</b> · ${d.admSqlTxt}`; }
    $('admKpis').innerHTML = ''; $('axInsights').hidden = true;
    ['admDaily','admFunnel','admSources','axHealth'].forEach(id => { $(id).innerHTML = `<p class="ax-empty">—</p>`; });
    renderAdminTodo(null);
    return;
  }
  if(note) note.hidden = true;
  admLast = data;
  const upd = $('axUpdated'); if(upd) upd.textContent = d.admUpdated.replace('{t}', new Intl.DateTimeFormat(LANG === 'fr' ? 'fr-FR' : 'en-GB', { hour:'2-digit', minute:'2-digit' }).format(new Date()));
  const pd = admPeriod === 7 ? d.admLast7 : d.admLast30;
  ['axHealthPd','admFunnelPd','axSrcPd'].forEach(id => { const e = $(id); if(e) e.textContent = pd; });
  renderAdminTodo(data); renderAdminKpis(data); renderAdminInsights(data); renderAdminDaily(data.daily || []);
  renderAdminHealth(data); renderAdminFunnel(data.funnel || []); renderAdminSources(data.sources || []);
}
function axSpark(vals){
  if(!vals || vals.length < 2) return '';
  const max = Math.max(1, ...vals), w = 100, h = 28;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1) * w).toFixed(1)},${(h - 2 - v / max * (h - 4)).toFixed(1)}`).join(' ');
  return `<div class="ax-spark"><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--accent)" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg></div>`;
}
/* Photos trop lourdes (SQL 2026-12-09-photos-legeres.sql) : l'admin les recompresse depuis son navigateur.
   La version légère part dans son dossier (<admin>/opt/…, autorisé par les règles du stockage),
   puis admin_swap_photo remplace l'adresse dans l'annonce, le blueprint ou le shop. L'original n'est plus servi. */
const ADM_PH_MIN = 300 * 1024;
let admHeavy = [], admPhBusy = false, admRadio = { pending:0, live:0, ok:false };
function openRadioReview(){ if(window.CURadio) window.CURadio.review(); }
function admPhSplit(){ const gif = admHeavy.filter(r => /gif/i.test(r.mime || '') || /\.gif(\?|$)/i.test(r.url)); return { gif, todo: admHeavy.filter(r => gif.indexOf(r) < 0) }; }
const admMb = b => (b / 1048576).toLocaleString(LANG === 'fr' ? 'fr-FR' : 'en-GB', { maximumFractionDigits:1 });
async function optimizeHeavyPhotos(btn){
  if(admPhBusy || !window.CUImg) return;
  const d = T[LANG], me = session.user.id, { todo } = admPhSplit();
  admPhBusy = true; btn.disabled = true;
  let done = 0, saved = 0;
  for(let i = 0; i < todo.length; i++){
    const r = todo[i]; btn.textContent = d.admPhRun.replace('{i}', i + 1).replace('{n}', todo.length);
    try{
      const res = await fetch(r.url, { cache:'no-store' }); if(!res.ok) continue;
      const src = await res.blob();
      const logo = r.kind === 'shop';
      const f = await window.CUImg.shrink(new File([src], 'p.' + window.CUImg.ext(src.type), { type:src.type }), logo ? { max:512, q:.9, alpha:true } : { max:1280, q:.82 });
      if(f.size > src.size * .8) continue;   // gain trop faible : on laisse l'original
      const path = `${me}/opt/${r.kind}-${r.row_id}-${Date.now()}.${window.CUImg.ext(f.type)}`;
      const up = await sb.storage.from('marketplace-photos').upload(path, f, { contentType:f.type, cacheControl:'31536000' });
      if(up.error) continue;
      const url = sb.storage.from('marketplace-photos').getPublicUrl(path).data.publicUrl;
      const sw = await sb.rpc('admin_swap_photo', { p_kind:r.kind, p_id:r.row_id, p_old:r.url, p_new:url });
      if(!sw.error && sw.data){ done++; saved += src.size - f.size; }
    }catch(e){ console.warn('optimise', r.url, e); }
  }
  admPhBusy = false;
  toastShow(d.admPhDone.replace('{n}', done).replace('{mb}', admMb(saved)));
  loadAdminStats();
}
function renderAdminTodo(x){
  const d = T[LANG], box = $('axTodo'); if(!box) return;
  const items = [];
  const ph = admPhSplit();
  if(ph.todo.length){
    const mb = admMb(ph.todo.reduce((a, r) => a + (+r.bytes || 0), 0));
    const gif = ph.gif.length ? `<span>${d.admPhGif.replace('{n}', ph.gif.length).replace('{mb}', admMb(ph.gif.reduce((a, r) => a + (+r.bytes || 0), 0)))}</span>` : '';
    items.push(`<div class="ax-task"><div class="ax-task-n">${ph.todo.length}</div><div class="ax-task-t"><b>${d.admPhT}</b><span>${d.admPhS.replace('{n}', ph.todo.length).replace('{mb}', mb)}</span>${gif}</div><button type="button" class="ax-btn p" onclick="optimizeHeavyPhotos(this)">${d.admPhBtn}</button></div>`);
  }
  if(admApps.length){
    items.push(`<div class="ax-task"><div class="ax-task-n">${admApps.length}</div><div class="ax-task-t"><b>${d.admTodoApps}</b><span>${d.admTodoAppsS}</span></div>
      <div class="ax-apps">${admApps.map(p => `<div class="ax-app">${p.isNew ? '<span class="new-order-dot"></span>' : ''}<span class="ax-app-n">${escHtml(displayName(p))}${p.discord_username && p.rsi_handle ? `<small>@${escHtml(p.discord_username)}</small>` : ''}</span>${p.courier_app_msg ? `<p class="ax-app-msg">${escHtml(p.courier_app_msg)}</p>` : ''}
        <button type="button" class="ax-btn" onclick="openPublicProfile('${p.id}')">${d.viewProfileBtn}</button>
        <button type="button" class="ax-btn d" onclick="rejectCourierApp('${p.id}')">${d.rejectApp}</button>
        <button type="button" class="ax-btn p" onclick="acceptCourierApp('${p.id}')">${d.acceptApp}</button></div>`).join('')}</div></div>`);
  }
  if(admRadio.pending){
    items.push(`<div class="ax-task"><div class="ax-task-n">${admRadio.pending}</div><div class="ax-task-t"><b>${d.admRdT}</b><span>${d.admRdS}</span></div><button type="button" class="ax-btn p" onclick="openRadioReview()">${d.admRdBtn}</button></div>`);
  }
  const o = x && x.orders;
  if(o && o.pending){
    items.push(`<div class="ax-task"><div class="ax-task-n">${o.pending}</div><div class="ax-task-t"><b>${d.admTodoOrders}</b><span>${d.admTodoOrdersS}</span></div><button type="button" class="ax-btn" onclick="setAdminView('courier')">${d.admTodoOrdersBtn}</button></div>`);
  }
  box.innerHTML = (items.length ? items.join('') : `<div class="ax-todo-ok"><i></i>${d.admTodoNone}</div>`) +
    (admRadio.ok && admRadio.live ? `<div class="ax-todo-more"><button type="button" class="mk-link" onclick="openRadioReview()">${d.admRdLive.replace('{n}', admRadio.live)}</button></div>` : '');
}
function renderAdminKpis(x){
  const d = T[LANG], m = x.members || {}, k = x.market || {}, o = x.orders || {};
  const visits = (x.funnel || []).find(f => f.event === 'visit');
  const daily = x.daily || [];
  const sl = daily.slice(-x.days);
  let delta = '';
  if(m.new_prev !== null && m.new_prev !== undefined){
    const diff = (m.new || 0) - m.new_prev;
    delta = diff === 0 ? `<span class="ax-delta">= ${d.admVsPrev}</span>` : `<span class="ax-delta ${diff > 0 ? 'up' : 'down'}">${diff > 0 ? '▲ +' : '▼ '}${diff} ${d.admVsPrev}</span>`;
  }
  const tiles = [
    { l:d.admK1, v:admNum(visits ? visits.people : 0), f:d.admK1f, spark:axSpark(sl.map(r => r.visitors)), hi:true },
    { l:d.admK2, v:'+' + admNum(m.new), extra:delta, f:d.admK2f.replace('{n}', `<b>${admNum(m.total)}</b>`), spark:axSpark(sl.map(r => r.signups)) },
    (x.overlay ? { l:d.admKO, v:admNum(x.overlay.users), extra:x.overlay.users_new ? `<span class="ax-delta up">▲ +${admNum(x.overlay.users_new)} ${d.admOnPeriod}</span>` : '', f:d.admKOf.replace('{d}', `<b>${admNum(x.overlay.downloads)}</b>`).replace('{a}', `<b>${admNum(x.overlay.active)}</b>`), ov:true }
      : { l:d.admKO, v:'—', f:d.admKOsql, ov:true }),
    // (« Ventes conclues » et « Livraisons terminées » retirées à la demande : remplacées par l'overlay)
    //{ l:d.admK4, v:admNum(o.delivered), f:d.admK4f.replace('{v}', `<b>${admCompact(o.volume)} aUEC</b>`).replace('{n}', `<b>${admNum(o.new)}</b>`) }
  ];
  $('admKpis').innerHTML = tiles.map(t => `<div class="ax-kpi${t.hi ? ' hi' : ''}${t.ov ? ' ov' : ''}"><div class="ax-kpi-l">${t.l}</div><div class="ax-kpi-row"><span class="ax-kpi-v">${t.v}</span>${t.extra || ''}</div><div class="ax-kpi-f">${t.f}</div>${t.spark || ''}</div>`).join('');
}
const ADM_SRC_NAMES = { 'discord.com':'Discord', 'discordapp.com':'Discord', 'ptb.discord.com':'Discord', 't.co':'X (Twitter)', 'x.com':'X (Twitter)', 'twitter.com':'X (Twitter)', 'robertsspaceindustries.com':'RSI · Spectrum', 'www.google.com':'Google', 'google.com':'Google', 'www.bing.com':'Bing', 'www.youtube.com':'YouTube', 'youtube.com':'YouTube', 'www.reddit.com':'Reddit', 'old.reddit.com':'Reddit', 'uexcorp.space':'UEX Corp', 'www.twitch.tv':'Twitch' };
function admSrcName(r){
  const d = T[LANG];
  if(r.origin === '(direct)') return r.utm ? (d.admSrcUtm + ' « ' + r.utm + ' »') : d.admDirect;
  return ADM_SRC_NAMES[r.origin] || r.origin.replace(/^www\./, '');
}
function renderAdminInsights(x){
  const d = T[LANG], box = $('axInsights'); if(!box) return;
  const by = {}; (x.funnel || []).forEach(f => by[f.event] = f.people);
  const out = [];
  const v = by.visit || 0, c = by.login_click || 0, s = by.signed_in || 0;
  if(v >= 5){
    const lossClick = Math.round((1 - c / v) * 100), lossLogin = c ? Math.round((1 - s / c) * 100) : 0;
    if(lossClick >= lossLogin) out.push(['warn', d.admInsDrop, d.admInsDropClick.replace('{p}', `<b>${lossClick} %</b>`)]);
    else out.push(['warn', d.admInsDrop, d.admInsDropLogin.replace('{p}', `<b>${lossLogin} %</b>`)]);
  }
  const src = (x.sources || []).filter(r => r.origin !== '(direct)' || r.utm);
  const totSrc = (x.sources || []).reduce((a, r) => a + r.visitors, 0);
  if(src.length && totSrc) out.push(['good', d.admInsSrc, d.admInsSrcT.replace('{s}', `<b>${escHtml(admSrcName(src[0]))}</b>`).replace('{p}', `<b>${Math.round(src[0].visitors / totSrc * 100)} %</b>`)]);
  const k = x.market || {};
  if(k.shops){
    const idle = Math.max(0, (k.shops || 0) - (k.shops_active || 0));
    if(idle > 0) out.push(['', d.admInsShops, d.admInsShopsT.replace('{n}', `<b>${idle}</b>`).replace('{t}', k.shops)]);
  }
  box.hidden = !out.length;
  box.innerHTML = out.slice(0, 3).map(([cls, kk, t]) => `<div class="ax-ins ${cls}"><div><span class="ax-ins-k">${kk}</span>${t}</div></div>`).join('');
}
function renderAdminDaily(rows){
  const d = T[LANG], box = $('admDaily'); if(!box) return;
  if(!rows.length){ box.innerHTML = `<p class="ax-empty">${d.admNoData}</p>`; return; }
  const raw = Math.max(1, ...rows.map(r => r.visitors));
  const step = raw <= 4 ? 1 : raw <= 10 ? 2 : raw <= 40 ? 10 : raw <= 100 ? 25 : raw <= 400 ? 100 : 250;
  const max = Math.ceil(raw / step) * step || 1;
  const loc = LANG === 'fr' ? 'fr-FR' : 'en-GB';
  const lbl = iso => new Intl.DateTimeFormat(loc, { weekday:'short', day:'numeric', month:'short' }).format(new Date(iso + 'T12:00:00'));
  const sh = iso => new Intl.DateTimeFormat(loc, { day:'numeric', month:'short' }).format(new Date(iso + 'T12:00:00'));
  const totV = rows.reduce((a, r) => a + r.visitors, 0), totS = rows.reduce((a, r) => a + r.signups, 0);
  const best = rows.reduce((a, r) => r.visitors > a.visitors ? r : a, rows[0]);
  box.innerHTML = `
    <div class="ax-chart">
      <div class="ax-yax"><span>${max}</span><span>${Math.round(max / 2)}</span><span>0</span></div>
      <div class="ax-plot" role="img" aria-label="${d.admDailyT}">
        <div class="ax-grid-l" style="top:0"></div><div class="ax-grid-l" style="top:50%"></div>
        <div class="ax-bars">${rows.map((r, i) => `<div class="ax-bar${i === rows.length - 1 ? ' today' : ''}" tabindex="0"><i style="height:${Math.max(1, Math.round(r.visitors / max * 100))}%"></i><span class="ax-tip">${lbl(r.day)}<br><b>${r.visitors}</b> ${d.admVis} · <b>${r.signups}</b> ${d.admSign}</span></div>`).join('')}</div>
      </div>
      <div class="ax-xax"><span>${sh(rows[0].day)}</span><span>${sh(rows[Math.floor(rows.length / 2)].day)}</span><span>${d.admToday}</span></div>
    </div>
    <div class="ax-legend"><span><b>${fmtNum(totV)}</b> ${d.admVis30}</span><span><b>${fmtNum(totS)}</b> ${d.admSign30}</span>${best.visitors ? `<span>${d.admBest} <b>${sh(best.day)}</b> (${best.visitors})</span>` : ''}</div>`;
}
function renderAdminHealth(x){
  const d = T[LANG], box = $('axHealth'); if(!box) return;
  const k = x.market || {}, o = x.orders || {}, m = x.members || {};
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const nw = n => n ? `<b>+${admNum(n)}</b> ${d.admOnPeriod}` : d.admNoneNew;
  box.innerHTML = `<div class="ax-hl">
    <div class="ax-hr"><span class="ax-hr-l">${d.admHShops}</span><span class="ax-hr-v">${admNum(k.shops_active)}<small style="font-size:.9rem;color:var(--muted)"> / ${admNum(k.shops)}</small></span>
      <div class="ax-meter"><i style="width:${pct(k.shops_active, k.shops)}%"></i></div><span class="ax-hr-s">${d.admHShopsS.replace('{p}', pct(k.shops_active, k.shops))}</span></div>
    <div class="ax-hr"><span class="ax-hr-l">${d.admHListings}</span><span class="ax-hr-v">${admNum(k.listings)}</span><span class="ax-hr-s">${nw(k.listings_new)}</span></div>
    <div class="ax-hr"><span class="ax-hr-l">${d.admHBlueprints}</span><span class="ax-hr-v">${admNum(k.blueprints)}</span><span class="ax-hr-s">${nw(k.blueprints_new)}</span></div>
    <div class="ax-hr"><span class="ax-hr-l">${d.admHOrders}</span><span class="ax-hr-v">${admNum((o.pending || 0) + (o.in_progress || 0))}</span><span class="ax-hr-s">${d.admHOrdersS.replace('{p}', admNum(o.pending)).replace('{c}', admNum(o.in_progress))}</span></div>
    <div class="ax-hr"><span class="ax-hr-l">${d.admHCouriers}</span><span class="ax-hr-v">${admNum(m.couriers)}</span><span class="ax-hr-s">${d.admHLogins.replace('{n}', admNum(m.logins))}</span></div>
  </div>`;
}
function renderAdminFunnel(rows){
  const d = T[LANG], box = $('admFunnel'); if(!box) return;
  const by = {}; rows.forEach(r => by[r.event] = r.people);
  const v = by.visit || 0, c = by.login_click || 0, s = by.signed_in || 0;
  if(!v && !rows.length){ box.innerHTML = `<p class="ax-empty">${d.admNoFunnel}</p>`; return; }
  const rate = (a, b) => b ? Math.round(a / b * 100) : 0;
  const r1 = rate(c, v), r2 = rate(s, c);
  const worst = r1 <= r2 ? 1 : 2;
  const step = (l, n, p) => `<div class="ax-step"><div class="ax-step-l">${l}</div><div class="ax-step-v">${fmtNum(n)}</div><div class="ax-step-p">${p}</div></div>`;
  const arrow = (r, w) => `<div class="ax-arrow${w ? ' worst' : ''}"><b>${r} %</b>${d.admContinue}<span>▸</span></div>`;
  const acts = [['listing_created', d.admActListings], ['blueprint_created', d.admActBlueprints], ['inquiry_sent', d.admActInquiries], ['order_created', d.admActOrders]];
  box.innerHTML = `<div class="ax-steps">
      ${step(d.admStVisit, v, d.admStVisitS)}${arrow(r1, worst === 1)}
      ${step(d.admStClick, c, d.admStPct.replace('{p}', rate(c, v)))}${arrow(r2, worst === 2)}
      ${step(d.admStLogged, s, d.admStPct.replace('{p}', rate(s, v)))}
    </div>
    <div class="ax-acts">${acts.map(([e, l]) => `<span class="ax-act"><b>${fmtNum(by[e] || 0)}</b>${l}</span>`).join('')}</div>
    <p class="ax-hint">${d.admFunnelHint2}</p>`;
}
function renderAdminSources(rows){
  const d = T[LANG], box = $('admSources'); if(!box) return;
  if(!rows.length){ box.innerHTML = `<p class="ax-empty">${d.admNoSources}</p><p class="ax-hint">${d.admSrcHint2}</p>`; return; }
  const tot = rows.reduce((a, r) => a + r.visitors, 0) || 1;
  box.innerHTML = `<div class="ax-src">${rows.map(r => {
    const p = Math.round(r.visitors / tot * 100);
    return `<div class="ax-src-r"><span class="ax-src-n">${escHtml(admSrcName(r))}${r.origin !== '(direct)' && r.utm ? `<small>${escHtml(r.utm)}</small>` : ''}</span><span class="ax-src-v"><b>${fmtNum(r.visitors)}</b>${p} %</span><div class="ax-src-b"><i style="width:${p}%"></i></div></div>`;
  }).join('')}</div><p class="ax-hint">${d.admSrcHint2}</p>`;
}
async function loadAdminMembers(){
  let { data, error } = await sb.rpc('admin_members');
  admMembersFull = !error && Array.isArray(data);
  if(!admMembersFull){
    const r = await sb.from('profiles').select('*').order('discord_username');
    if(r.error){ $('membersList').textContent = r.error.message; return; }
    data = r.data;
  }
  allMembersCache = data || [];
  renderAdmMemChips();
  renderMembersList(filterMembersList($('memberSearchInput') ? $('memberSearchInput').value : ''));
}
const ADM_MEM_FILTERS = [
  ['all', p => true],
  ['candid', p => p.courier_request === 'pending'],
  ['new', p => p.created_at && (Date.now() - new Date(p.created_at).getTime()) < 7*86400000],
  ['active', p => (p.listings || 0) > 0],
  ['shop', p => !!p.shop_name],
  ['couriers', p => !!p.is_courier],
  ['admins', p => p.role === 'admin'],
  ['revoked', p => p.is_seller === false]
];
function renderAdmMemChips(){
  const d = T[LANG], box = $('admMemChips'); if(!box) return;
  box.innerHTML = ADM_MEM_FILTERS.filter(([k]) => admMembersFull || !['new','shop','active'].includes(k)).map(([k, fn]) => {
    const n = allMembersCache.filter(fn).length;
    if(n === 0 && k !== 'all' && k !== admMemFilter && ['candid','revoked'].includes(k)) return '';
    const alert = k === 'candid' && n > 0;
    return `<button type="button" role="tab" aria-selected="${admMemFilter === k}" class="ax-tab${admMemFilter === k ? ' on' : ''}${alert ? ' alert' : ''}" onclick="setAdmMemFilter('${k}')">${d['admMT_' + k]}<em>${n}</em></button>`;
  }).join('');
  const cnt = $('admMemCount'); if(cnt) cnt.textContent = `(${allMembersCache.length})`;
}
function setAdmMemFilter(k){ admMemFilter = k; admShown = 12; renderAdmMemChips(); renderMembersList(filterMembersList($('memberSearchInput').value)); }
function setAdmSort(v){ admSort = v; renderMembersList(filterMembersList($('memberSearchInput').value)); }
function filterMembersList(query){
  const q = (query || '').trim().toLowerCase();
  const f = (ADM_MEM_FILTERS.find(x => x[0] === admMemFilter) || ADM_MEM_FILTERS[0])[1];
  const list = allMembersCache.filter(f).filter(p => !q || ((p.discord_username||'') + ' ' + (p.rsi_handle||'') + ' ' + (p.shop_name||'')).toLowerCase().includes(q));
  const t = v => v ? new Date(v).getTime() : 0;
  const nm = p => (p.rsi_handle || p.discord_username || '').toLowerCase();
  const sorters = { recent:(a,b) => t(b.created_at) - t(a.created_at), seen:(a,b) => t(b.last_sign_in_at) - t(a.last_sign_in_at), listings:(a,b) => (b.listings||0) - (a.listings||0), name:(a,b) => nm(a).localeCompare(nm(b)) };
  return list.slice().sort(sorters[admSort] || sorters.recent);
}
function filterMembers(query){ admShown = 12; renderMembersList(filterMembersList(query)); }
function admMoreMembers(){ admShown += 24; renderMembersList(filterMembersList($('memberSearchInput').value)); }
function admToggleMember(id){ admOpenId = admOpenId === id ? null : id; renderMembersList(filterMembersList($('memberSearchInput').value)); }
function renderMembersList(list){
  const d = T[LANG];
  const box = $('membersList');
  if(!list.length){ box.innerHTML = `<p class="ax-empty" style="padding:18px 4px;">${d.noMembersFound}</p>`; return; }
  const shown = list.slice(0, admShown);
  const colH = `<div class="ax-m-head" aria-hidden="true"><span></span><span>${d.admColMember}</span><span>${d.admColRoles}</span><span>${d.admColShop}</span><span>${d.admColSeen}</span><span></span></div>`;
  box.innerHTML = colH + shown.map(p => {
    const name = escHtml(p.rsi_handle || p.discord_username || p.id);
    const handle = p.rsi_handle && p.discord_username ? '@' + escHtml(p.discord_username) : '';
    const av = p.avatar_url ? `<img src="${escHtml(p.avatar_url)}" alt="" loading="lazy">` : escHtml((p.rsi_handle || p.discord_username || '?')[0].toUpperCase());
    const dates = [];
    if(p.created_at) dates.push(`${d.admJoined} ${admAgo(p.created_at)}`);
    if(p.last_sign_in_at) dates.push(`${d.admLastLogin} ${admAgo(p.last_sign_in_at)}`);
    const badges = [];
    if(p.role === 'admin') badges.push(`<span class="ax-b adm">${d.admBAdmin}</span>`);
    if(p.is_courier) badges.push(`<span class="ax-b cour">${d.admBCourier}</span>`);
    if(p.courier_request === 'pending') badges.push(`<span class="ax-b pend">${d.admBPending}</span>`);
    if(p.is_seller === false) badges.push(`<span class="ax-b off">${d.admBSuspended}</span>`);
    const open = admOpenId === p.id;
    const label = JSON.stringify(p.rsi_handle || p.discord_username || p.id).replace(/"/g, '&quot;');
    const shop = p.shop_name ? `<b>${escHtml(p.shop_name)}</b>${d.admListingsN.replace('{n}', p.listings || 0)}` : (admMembersFull ? `<span>${d.admNoShop}</span>` : '');
    const sw = (on, title, desc, fn, danger) => `<button type="button" role="switch" aria-checked="${on}" class="ax-sw${danger ? ' danger' : ''}" onclick="${fn}"><span class="ax-tg"></span><span class="ax-sw-t"><b>${title}</b><span>${desc}</span></span></button>`;
    const panel = open ? `<div class="ax-panel">
        ${sw(!!p.is_courier, d.admSwCourier, p.courier_request === 'pending' ? d.admSwCourierPend : d.admSwCourierD, `admSetCourier('${p.id}', ${!p.is_courier}, ${label})`)}
        ${sw(p.is_seller !== false, d.admSwSeller, d.admSwSellerD, `admSetSeller('${p.id}', ${p.is_seller === false}, ${label})`, true)}
        ${sw(p.role === 'admin', d.admSwAdmin, d.admSwAdminD, `admSetAdmin('${p.id}', ${p.role !== 'admin'}, ${label})`)}
        <div class="ax-panel-f"><div class="l">
          <button type="button" class="ax-btn" onclick="openPublicProfile('${p.id}')">${d.viewProfileBtn}</button>
          ${p.shop_name ? `<button type="button" class="ax-btn" onclick="openSellerShop('${p.id}')">${d.admSeeShop}</button>` : ''}
        </div><button type="button" class="ax-btn d" onclick="resetMemberProgression('${p.id}', ${label})">${d.resetProgressionBtn}</button></div>
      </div>` : '';
    const seen = p.last_sign_in_at ? admAgo(p.last_sign_in_at) : '—';
    const online = p.last_sign_in_at && (Date.now() - new Date(p.last_sign_in_at).getTime()) < 15 * 60000;
    return `<div class="ax-m${open ? ' open' : ''}">
      <div class="ax-m-row" onclick="admToggleMember('${p.id}')" title="${escHtml(dates.join(' · '))}">
        <div class="ax-av">${av}${online ? '<i class="on"></i>' : ''}</div>
        <div class="ax-m-id"><div class="ax-m-n">${name}${handle ? ` <small>${handle}</small>` : ''}</div></div>
        <div class="ax-badges">${badges.join('')}</div>
        <div class="ax-m-shop">${shop}</div>
        <div class="ax-m-seen">${escHtml(seen)}</div>
        <div class="ax-m-act"><button type="button" class="ax-chev" aria-expanded="${open}" aria-label="${d.admManage}" onclick="event.stopPropagation(); admToggleMember('${p.id}')">▾</button></div>
      </div>${panel}
    </div>`;
  }).join('') + (list.length > shown.length ? `<div class="ax-more"><button type="button" class="ax-btn" onclick="admMoreMembers()">${d.admShowMore.replace('{n}', Math.min(24, list.length - shown.length)).replace('{t}', list.length - shown.length)}</button></div>` : '');
}
async function admUpdateMember(id, patch){
  const { error } = await sb.from('profiles').update(patch).eq('id', id);
  if(error){ alert('Erreur : ' + error.message); return false; }
  const m = allMembersCache.find(x => x.id === id); if(m) Object.assign(m, patch);
  sweep();
  if(id === session?.user?.id) await loadProfile();
  renderAdmMemChips();
  renderMembersList(filterMembersList($('memberSearchInput').value));
  return true;
}
async function admSetCourier(id, on, name){
  const d = T[LANG];
  if(!on && !await cuConfirm(d.admConfirmCourierOff.replace('{n}', name))) return;
  const ok = await admUpdateMember(id, on ? { is_courier:true, courier_request:'accepted' } : { is_courier:false });
  if(ok){ toastShow(on ? d.admToastCourierOn.replace('{n}', name) : d.admToastCourierOff.replace('{n}', name)); loadCourierApplications(); }
}
async function admSetSeller(id, on, name){
  const d = T[LANG];
  if(!on && !await cuConfirm(d.admConfirmSellerOff.replace('{n}', name))) return;
  const ok = await admUpdateMember(id, on ? { is_seller:true, seller_request:null } : { is_seller:false, seller_request:'revoked' });
  if(ok) toastShow(on ? d.admToastSellerOn.replace('{n}', name) : d.admToastSellerOff.replace('{n}', name), !on);
}
async function admSetAdmin(id, on, name){
  const d = T[LANG];
  if(!await cuConfirm((on ? d.admConfirmAdminOn : d.admConfirmAdminOff).replace('{n}', name), { danger:!on })) return;
  const ok = await admUpdateMember(id, { role: on ? 'admin' : 'client' });
  if(ok) toastShow((on ? d.admToastAdminOn : d.admToastAdminOff).replace('{n}', name));
}
async function loadCourierApplications(){
  const [{ data, error }, unreadSet] = await Promise.all([
    sb.from('profiles').select('*').eq('courier_request', 'pending'),
    loadMsgUnreadSet('admin_courier_app')
  ]);
  if(error) return;
  cleanupStaleAdminAppNotifs('admin_courier_app', new Set((data||[]).map(p=>p.id)));
  admApps = (data || []).map(p => ({ ...p, isNew: unreadSet.has(p.id) }));
  if(admApps.some(p => p.isNew) && session){
    sb.from('notifications').update({ read:true }).eq('user_id', session.user.id).eq('category', 'admin_courier_app').eq('read', false).then(() => refreshNotifBadges());
  }
  renderAdminTodo(admLast);
}
async function markAdminAppSeen(category, refId, cardEl){
  const dot = cardEl.querySelector('.new-order-dot');
  if(!dot) return;
  dot.remove();
  cardEl.onmouseenter = null;
  if(!session) return;
  await sb.from('notifications').update({read:true}).eq('user_id',session.user.id).eq('category',category).eq('ref_id', refId).eq('read',false);
  refreshNotifBadges();
}
async function acceptCourierApp(id){
  const { error } = await sb.from('profiles').update({ is_courier:true, courier_request:'accepted' }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep(); loadAdmin();
}
async function rejectCourierApp(id){
  const { error } = await sb.from('profiles').update({ courier_request:'rejected' }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep(); loadCourierApplications();
}

// --- PROFIL PUBLIC (consulté depuis une commande ou par l'admin) ---
let viewingProfileId = null;
let shopViewingSellerId = null;
async function openPublicProfile(id){
  if(!id) return;
  viewingProfileId = id;
  hideAllViews();
  $('pageTitle').hidden = true;
  $('view-public-profile').hidden = false;
  const { data: p, error } = await sb.from('profiles').select('*').eq('id', id).single();
  if(error || !p) return;
  const d = T[LANG];
  const name = displayName(p);
  const img = $('pubAvatarImg'), fb = $('pubAvatarFallback');
  if(p.avatar_url){ img.src = p.avatar_url; img.hidden = false; fb.hidden = true; }
  else{ img.hidden = true; fb.hidden = false; fb.textContent = (name[0]||'?').toUpperCase(); }
  renderHeroNames($('pubHeroRsi'), $('pubHeroDiscord'), p);
  const sendMsgBtn = $('pubSendMsgBtn');
  if(sendMsgBtn) sendMsgBtn.hidden = !session || id === session.user.id;
  $('pubCareerStatsCard').hidden = true;
  $('pubAchvCard').hidden = true;
  $('pubShopCard').hidden = true;
  $('pubSellerStatsCard').hidden = true;
  $('pubSellerAchvCard').hidden = true;
  const achvGrid = $('pubAchvGrid');
  const isCourierLike = (p.is_courier || p.role === 'admin');
  if(isCourierLike){
    $('pubAchvCard').hidden = false;
    const [unlockedRows, stats] = await Promise.all([
      sb.from('courier_achievements').select('key').eq('courier_id', id).then(r => r.data || []),
      fetchCourierCareerStats(p.id)
    ]);
    const unlockedSet = new Set(unlockedRows.map(r=>r.key));
    achvGrid.innerHTML = `
      ${rankProgressHtml(stats ? stats.deliveries : 0)}
      <div class="achv-grid">${ACHIEVEMENTS.map(a => `
      <div class="achv-badge ${unlockedSet.has(a.key)?'unlocked':'locked'}" data-key="${a.key}" data-tip="${d.achvDesc[a.key]}">${ACHV_ICONS[a.key]}<span>${d.achvLabels[a.key]}</span></div>
    `).join('')}</div>`;
    setHeroPhoto('pub', p);
    renderCareerStats($('pubCareerStatsCard'), stats);
    $('pubCareerStatsCard').hidden = false;
  } else {
    setHeroPhoto('pub', null);
    achvGrid.innerHTML = `<p class="muted">${d.noAchvClient}</p>`;
  }
  // Le bouton boutique se base sur l'EXISTENCE d'une boutique (pas seulement la casquette) : un admin qui teste
  // la vue vendeur avec son propre compte a une boutique alors qu'il n'a pas forcément is_seller=true.
  const { data: shop } = await sb.from('marketplace_shops').select('*').eq('id', id).maybeSingle();
  const isSellerLike = !!(shop && (p.is_seller || p.role === 'admin'));
  const companyBox = $('pubCompanyBox');
  companyBox.innerHTML = '';
  let sellerStats = null, unlockedSellerSet = null;
  if(isSellerLike){
    $('pubShopName').textContent = shop.shop_name || d.shopSettingsTitle;
    $('pubShopCard').hidden = false;
    const { data: previewListings } = await sb.from('marketplace_listings').select('*').eq('seller_id', id).eq('is_deleted', false).order('created_at',{ascending:false}).limit(3);
    const previewGrid = $('pubShopPreviewGrid');
    if(previewListings && previewListings.length){
      previewGrid.innerHTML = previewListings.map(l => shopPreviewCardHtml(l)).join('');
    } else {
      previewGrid.innerHTML = `<p class="muted" style="grid-column:1/-1;">${d.shopPageEmpty}</p>`;
    }
    // La progression/les succès vendeur n'étaient affichés que sur la page boutique (openSellerShop), jamais
    // sur la fiche profil — d'où l'impression qu'une vente complétée "ne donnait rien" alors que le succès
    // était en réalité bien débloqué en base. On réutilise ici exactement la même logique que la boutique.
    [sellerStats, unlockedSellerSet] = await Promise.all([fetchSellerShopStats(id), fetchUnlockedSellerAchievements(id)]);
    renderShopStats($('pubSellerStatsCard'), sellerStats);
    $('pubSellerStatsCard').hidden = false;
    renderSellerAchievements(unlockedSellerSet, sellerStats, 'pubSellerAchvCard');
    if(session && session.user.id === id) checkAndRenderSellerAchievements('pubSellerAchvCard');
  }
  // Bannière principale : l'entreprise de livraison et/ou le shop du joueur (même carte que la page boutique).
  if(isCourierLike || isSellerLike){
    const kind = (isCourierLike && isSellerLike) ? 'both' : (isSellerLike ? 'seller' : 'courier');
    const ranks = [];
    if(isCourierLike){ try{ const cs = await fetchCourierCareerStats(p.id); ranks.push(rankProgressHtml(cs ? cs.deliveries : 0)); }catch(e){} }
    if(isSellerLike){ ranks.push(sellerRankProgressHtml((sellerStats && sellerStats.salesCount) || 0)); }
    companyBox.innerHTML = companyBannerHtml({ kind, shop, p, targetId: id, isOwner: !!(session && session.user.id === id), showShopBtn: isSellerLike,
      rankHtml: ranks.length > 1 ? `<div class="cbn-rank-multi">${ranks.join('')}</div>` : (ranks[0] || '') });
    styleCompanyBanner(companyBox.querySelector('.shop-banner-card'), shop);
    hydrateUpvotes(companyBox);
  } else {
    companyBox.innerHTML = `<p class="muted">${d.pubNoCompany}</p>`;
  }
  $('pubAdminActions').hidden = !(profile && profile.role === 'admin');
}
function shopPreviewCardHtml(listing){
  const photo = listing.photo_url ? `<img src="${listing.photo_url}" alt="" loading="lazy" decoding="async">` : MKT_PHOTO_PLACEHOLDER;
  return `
    <div class="shop-preview-card" onclick="openSellerShop(viewingProfileId)">
      <div class="shop-preview-photo">${photo}</div>
      <div class="shop-preview-name">${listing.item_name}</div>
      <div class="shop-preview-price">${fmt(listing.price)}</div>
    </div>`;
}
function closePublicProfile(){
  viewingProfileId = null;
  routeApp();
}
async function adminResetAchievements(){
  if(!viewingProfileId || !profile || profile.role !== 'admin') return;
  if(!await cuConfirm(T[LANG].confirmResetAchv)) return;
  const { error: e1 } = await sb.from('courier_achievements').delete().eq('courier_id', viewingProfileId);
  const { error: e2 } = await sb.from('seller_achievements').delete().eq('seller_id', viewingProfileId);
  if(e1 && e2){ alert('Erreur : '+e1.message); return; }
  sweep();
  toastShow(T[LANG].toastUpdated);
  openPublicProfile(viewingProfileId);
}
async function adminResetRole(){
  if(!viewingProfileId || !profile || profile.role !== 'admin') return;
  if(!await cuConfirm(T[LANG].confirmResetRole)) return;
  const { error } = await sb.from('profiles').update({ role:'client', is_courier:false, is_seller:false, courier_request:null, seller_request:null }).eq('id', viewingProfileId);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep();
  toastShow(T[LANG].toastUpdated);
  openPublicProfile(viewingProfileId);
  loadAdmin();
}
async function updateRole(id, role){
  const { error } = await sb.from('profiles').update({ role }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep();
  if(id === session?.user?.id) await loadProfile();
}
async function toggleMemberFlag(id, field, value){
  const { error } = await sb.from('profiles').update({ [field]: value }).eq('id', id);
  if(error){ alert('Erreur : '+error.message); return; }
  sweep();
  if(id === session?.user?.id) await loadProfile();
}

// --- DISCORD WEBHOOK ---
async function notifyDiscord(order){
  if(!DISCORD_WEBHOOK_URL) return;
  const lines = (order.items||[]).map(it => `• ${it.name} x${it.qty} — ${fmt(it.price*it.qty)}`).join('\n') || '-';
  const content = [
    `📦 **Nouvelle commande** — ${order.destination_system}${order.exact_location ? ' ('+order.exact_location+')' : ''}`,
    lines, `Total : ${fmt(order.total_price)}`
  ].join('\n');
  try{
    await fetch(DISCORD_WEBHOOK_URL, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ content }) });
  }catch(e){}
}
async function notifyDiscordPurchased(order){
  if(!DISCORD_WEBHOOK_URL){ console.warn('[notifyDiscordPurchased] DISCORD_WEBHOOK_URL empty'); return; }
  try{
    const { data: clientProfile, error: profErr } = await sb.from('profiles').select('discord_id').eq('id', order.client_id).maybeSingle();
    if(profErr) console.error('[notifyDiscordPurchased] error reading client profile:', profErr);
    const mention = clientProfile && clientProfile.discord_id ? `<@${clientProfile.discord_id}>` : '';
    const dest = order.exact_location ? `${order.exact_location}, ${order.destination_system}` : (order.destination_system || 'N/A');
    const courierName = (profile && (profile.discord_username || profile.rsi_handle)) || 'the courier';
    const courierMention = (profile && profile.discord_id) ? `<@${profile.discord_id}>` : `**${courierName}**`;
    const items = order.items || [];
    const itemLines = items.length ? items.map(it => `• ${it.name} x${it.qty}`).join('\n') : '-';
    const embed = {
      title: 'Oye kopeng!',
      description: `${mention}, your courier ${courierMention} has secured your cargo.`,
      color: 16750362,
      fields: [
        { name: '📦 Cargo', value: itemLines, inline: true },
        { name: 'Destination', value: dest, inline: true },
        { name: '​', value: `Contact ${courierMention} on Discord to arrange the handoff.\n\n🛰️ Safe haul, beratna.`, inline: false }
      ],
      footer: { text: 'Couriers United • Delivery Bot' }
    };
    const resp = await fetch(DISCORD_WEBHOOK_URL, { method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ username: 'Couriers United', embeds: [embed] }) });
    if(!resp.ok){ const t = await resp.text(); console.error('[notifyDiscordPurchased] Discord refused the request, status', resp.status, t); }
    else console.log('[notifyDiscordPurchased] message sent successfully');
  }catch(e){ console.error('[notifyDiscordPurchased] exception:', e); }
}

// --- AUTH BOOTSTRAP ---
// style choisi par le joueur (cu-look.js) : le même sur tous ses appareils et dans l'overlay
function lookSync(){ if(window.CULook) CULook.sync(profile, v => { if(session) sb.from('profiles').update({ ui_look: v }).eq('id', session.user.id).then(() => {}, () => {}); }); }
async function loadProfile(){
  if(!session) { profile = null; return; }
  const { data } = await sb.from('profiles').select('*').eq('id', session.user.id).single();
  profile = data; lookSync();
}

async function initAuth(){
  capturePendingShopFromUrl();
  { const h = $('loginShopHint'); if(h) h.hidden = !getPendingShop(); }
  const { data: { session: s } } = await sb.auth.getSession();
  session = s;
  await loadProfile();
  if(session){
    subscribeProfileChannel();
    subscribeNotifChannel();
    subscribePresenceChannel();
    subscribeDataChannels();
    await checkCourierNotification();
    await syncAvatarToProfile();
    updateProfileChip();
    enterApp();
  } else {
    routeApp();
  }

  sb.auth.onAuthStateChange(async (event, s2) => {
    const wasLoggedIn = !!session;
    const prevUserId = session && session.user ? session.user.id : null;
    session = s2;
    await loadProfile();
    if(event === 'SIGNED_OUT'){ window.__keepFormState = true; setTimeout(() => { window.__keepFormState = false; }, 0); hasBooted = false; rsiGateState = 'idle'; $('bootOverlay').hidden = true; $('rsiGateOverlay').hidden = true; unsubscribeProfileChannel(); unsubscribeNotifChannel(); unsubscribePresenceChannel(); unsubscribeDataChannels(); routeApp(); return; }
    if(event === 'SIGNED_IN' && !wasLoggedIn){
      trackEvent('signed_in', true);
      subscribeProfileChannel();
      subscribeNotifChannel();
      subscribePresenceChannel();
      subscribeDataChannels();
      await checkCourierNotification();
      await syncAvatarToProfile();
      updateProfileChip();
      enterApp();
      return;
    }
    updateProfileChip();
    // Même utilisateur déjà connecté (rafraîchissement du jeton, retour sur l'onglet après une photo/appareil
    // photo, etc.) : on ne ré-aiguille PAS la page, sinon le formulaire en cours se ferme et se vide.
    if(prevUserId && s2 && s2.user && s2.user.id === prevUserId && event !== 'USER_UPDATED') return;
    { const snap = captureFormState(); window.__keepFormState = true; routeApp(); window.__keepFormState = false; if(snap) restoreFormState(snap); }
  });
}

// ===== Sauvegarde des formulaires (annonce, blueprint, desired item, shop) =====
// Si le navigateur recharge la page ou relance la session quand on change d'onglet/d'application, on revient
// sur le formulaire en cours, avec ce qui était déjà saisi (hors photo à recadrer, qui ne peut pas être gardée).
const FORM_VIEWS = { 'view-seller-create-listing':'listing', 'view-seller-create-blueprint':'blueprint', 'view-seller-create-resource':'resource', 'view-seller-shop-edit':'shop-edit' };
function captureFormState(){
  if(!session) return null;
  let sec = null, kind = null;
  for(const id in FORM_VIEWS){ const el = $(id); if(el && !el.hidden){ sec = el; kind = FORM_VIEWS[id]; break; } }
  if(!sec) return null;
  const f = {};
  sec.querySelectorAll('input, textarea, select').forEach(el => {
    if(!el.id || el.type === 'file') return;
    f[el.id] = (el.type === 'checkbox' || el.type === 'radio') ? !!el.checked : el.value;
  });
  const st = { uid: session.user.id, ts: Date.now(), k: kind, f };
  if(kind === 'listing'){ st.edit = editingListingId || null; st.tags = listingTagsState; }
  if(kind === 'blueprint'){ st.edit = editingBlueprintId || null; }
  if(kind === 'shop-edit'){ st.color = selectedShopColor; st.tex = selectedShopTexture; st.frame = selectedShopFrame; }
  return st;
}
function saveFormState(){
  try{ const st = captureFormState(); if(st) localStorage.setItem('su-form-state', JSON.stringify(st)); }catch(e){}
}
function loadFormSnapshot(){
  try{
    const raw = localStorage.getItem('su-form-state'); if(!raw) return null;
    const st = JSON.parse(raw);
    if(!st || !session || st.uid !== session.user.id || Date.now() - st.ts > 12*3600*1000){ localStorage.removeItem('su-form-state'); return null; }
    return st;
  }catch(e){ return null; }
}
function applyFormFields(st){
  Object.entries(st.f || {}).forEach(([id, v]) => {
    const el = $(id); if(!el || el.type === 'file') return;
    if(el.type === 'checkbox' || el.type === 'radio') el.checked = !!v; else el.value = v;
  });
}
async function restoreFormState(st){
  if(!st || !session) return;
  try{
    if(st.k === 'listing'){
      if(st.edit){
        if(!myListingsCache.find(x => x.id === st.edit)){ const { data } = await sb.from('marketplace_listings').select('*').eq('id', st.edit).maybeSingle(); if(!data) return; myListingsCache = [data, ...myListingsCache]; }
        openEditListing(st.edit);
      } else openSellerCreateOption('listing');
      applyFormFields(st);
      if(st.tags){ listingTagsState = { ...listingTagsState, ...st.tags }; renderListingTagButtons(); }
      if(typeof onListingStockModeChange === 'function') applyListingMode(true);
      updateListingLivePreview();
    } else if(st.k === 'blueprint'){
      if(st.edit){
        if(!myBlueprintsCache.find(x => x.id === st.edit)){ const { data } = await sb.from('blueprints').select('*').eq('id', st.edit).maybeSingle(); if(!data) return; myBlueprintsCache = [data, ...myBlueprintsCache]; }
        openEditBlueprint(st.edit);
      } else openSellerCreateOption('blueprint');
      applyFormFields(st);
      updateBlueprintLivePreview();
    } else if(st.k === 'resource'){
      openSellerCreateOption('resource');
      applyFormFields(st);
    } else if(st.k === 'shop-edit'){
      await openSellerShopEdit();
      applyFormFields(st);
      if(st.color) selectedShopColor = st.color;
      if(st.tex) selectedShopTexture = st.tex;
      if(st.frame && frameAllowed(st.frame)) selectedShopFrame = st.frame;
      initShopThemePicker(); initShopTexturePicker(); initShopFramePicker(); updateShopLivePreview();
    }
  }catch(e){ console.warn('restoreFormState', e); }
}
{
  let t = null;
  document.addEventListener('input', () => { clearTimeout(t); t = setTimeout(saveFormState, 350); }, true);
  document.addEventListener('change', () => { clearTimeout(t); t = setTimeout(saveFormState, 350); }, true);
  document.addEventListener('visibilitychange', () => { if(document.hidden) saveFormState(); });
  window.addEventListener('pagehide', saveFormState);
}
addItem();
applyLang();
initNotifSounds();
initAuth();
