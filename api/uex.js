// « Où vendre ? » : relais vers l'API publique de UEX Corp (prix relevés par la communauté, distances entre terminaux).
//   /api/uex?q=commodities          → ressources vendables (allégé)
//   /api/uex?q=places               → lieux où le joueur peut se trouver (stations, villes, avant-postes) (allégé)
//   /api/uex?q=refineries           → les raffineries, avec le rendement (bonus / malus %) de chaque ressource (parcours « Raffinerie »)
//   /api/uex?q=vehicles             → vaisseaux avec une soute (nom, SCU, photo UEX) pour « Achat-revente »
//   /api/uex?q=sites                → stations, villes et avant-postes : plus grand hangar, autoload, amarrage, services (cu-arrive.js, overlay)
//   /api/uex?q=trade&from=75        → routes d'achat-revente au départ du lieu du joueur (UEX commodities_routes, allégé) ;
//        le client choisit la quantité (soute, budget, stock au départ, demande à l'arrivée) et classe les routes
//   /api/uex?q=multi&from=75        → routes multi-arrêts : tout ce qui s'achète dans l'orbite du joueur et les 2 orbites voisines,
//        avec les reventes du même système et les distances d'orbite à orbite (le client compose les 3 routes : cu-route.js)
//   /api/uex?q=far&from=75          → routes qui valent le voyage : par le portail, charger et vendre dans un système voisin (même forme, par système)
//   /api/uex?q=hop&from=75          → peu de choses à acheter ici ? les meilleurs lieux de départ autour (même planète / orbite),
//        avec le trajet pour y aller et leurs routes : aller là-bas → acheter → vendre ailleurs
//   /api/uex?q=plan&id=63&from=75   → 3 routes de vente depuis le lieu du joueur (&hot=1 : cargaison volée, terminaux « no questions asked » seulement) :
//        near  = la plus proche · ratio = le meilleur rapport gain / temps de trajet · bulk = celle qui reprend le plus, au meilleur prix
// Pourquoi passer par ici : les réponses brutes de UEX sont lourdes (~190 Ko par ressource) et le calcul des routes
// demande une distance par terminal ; on ne renvoie que l'essentiel et Vercel garde le résultat en cache pour tous les joueurs.
// Aucune clé : ces données de UEX sont publiques.
const { uex } = require('./_uex.js');
function send(res, code, body, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(JSON.stringify(body));
}

// --- lieux : un lieu = une station / ville / avant-poste, représenté par un de ses terminaux (pour les distances)
let termMemo = null;
async function terminals() {
  if (termMemo && Date.now() - termMemo.at < 6 * 3600e3) return termMemo.rows;
  const rows = await uex('terminals');
  termMemo = { at: Date.now(), rows };
  return rows;
}
function placeOf(t) {
  if (t.space_station_name) return { n: t.space_station_name, k: 'station' };
  if (t.city_name) return { n: t.city_name, k: 'city' };
  if (t.outpost_name) return { n: t.outpost_name, k: 'outpost' };
  return { n: t.name, k: 'other' };
}
function places(rows) {
  const by = {};
  rows.filter(t => +t.is_available_live && +t.is_visible && !+t.is_player_owned && t.star_system_name).forEach(t => {
    const p = placeOf(t), key = t.star_system_name + '|' + p.n;
    const pref = t.type === 'commodity' ? 2 : 1;   // un terminal de marchandises représente mieux le lieu
    if (!by[key] || pref > by[key].pref) by[key] = { id: +t.id, n: p.n, k: p.k, sys: t.star_system_name, ctx: [t.planet_name, t.moon_name].filter((v, i, a) => v && a.indexOf(v) === i && v !== p.n).join(' · '), pref };
  });
  return Object.values(by).map(({ pref, ...x }) => x).sort((a, b) => a.sys.localeCompare(b.sys) || a.n.localeCompare(b.n));
}

// --- temps de trajet estimé (minutes) : saut quantique + décollage / atterrissage (+ jump point entre systèmes)
const QT_GM_PER_MIN = 12;   // ~0,2 Gm/s en quantum
function atmo(k) { return k === 'city' || k === 'outpost'; }
function travelMin(gm, fromK, toK, sameSys, samePlace) {
  if (samePlace) return 2;                                  // vendre sur place : juste le temps de décharger
  let m = 3 + (atmo(fromK) ? 3 : 0) + (atmo(toK) ? 3 : 0);  // départ, approche, atterrissage
  if (gm > 0) m += gm / QT_GM_PER_MIN;
  else m += sameSys ? 6 : 0;                                // distance inconnue dans le système : estimation moyenne
  if (!sameSys) m += 18;                                    // trajet jusqu'au jump point + traversée
  return Math.round(m);
}

function sellRows(rows) {
  const now = Date.now() / 1000;
  return rows
    .filter(r => +r.price_sell > 0 && !+r.terminal_is_player_owned)
    .map(r => {
      const p = r.space_station_name ? { n: r.space_station_name, k: 'station' } : r.city_name ? { n: r.city_name, k: 'city' } : r.outpost_name ? { n: r.outpost_name, k: 'outpost' } : { n: r.terminal_name, k: 'other' };
      return {
        tid: +r.id_terminal, t: r.terminal_name, place: p.n, pk: p.k, sys: r.star_system_name || '',
        loc: [r.planet_name, r.moon_name].filter((v, i, a) => v && a.indexOf(v) === i && v !== p.n).join(' · '),
        p: +r.price_sell, avg: +r.price_sell_avg_week || +r.price_sell_avg || 0, st: +r.status_sell || 0,
        cs: r.container_sizes || '', at: +r.date_modified || 0, age: now - (+r.date_modified || 0)
      };
    });
}

const orbitMemo = new Map();
async function orbitRoutes(id) {
  const m = orbitMemo.get(id); if (m && Date.now() - m.at < 600e3) return m.rows;
  const rows = await uex('commodities_routes?id_orbit_origin=' + id, 12000);
  const list = Array.isArray(rows) ? rows : [];
  orbitMemo.set(id, { at: Date.now(), rows: list });
  return list;
}
// --- achat-revente : routes UEX au départ d'un terminal, réduites à l'essentiel (le client calcule la quantité et le classement)
// équipements d'un terminal d'après UEX : l = quai de chargement, e = monte-charge, d = port d'amarrage, c = centre de fret, r = ravitaillement
function fac(r, side) {
  return (+r['has_loading_dock_' + side] ? 'l' : '') + (+r['has_freight_elevator_' + side] ? 'e' : '') + (+r['has_docking_port_' + side] ? 'd' : '') +
    (+r['has_cargo_center_' + side] ? 'c' : '') + (+r['has_refuel_' + side] ? 'r' : '');
}
function tradeRows(rows, termById, from) {
  const o = termById[from], op = o ? placeOf(o) : { n: '', k: 'other' }, osys = o ? o.star_system_name || '' : '';
  const now = Date.now() / 1000;
  return rows
    .filter(r => +r.price_origin > 0 && +r.price_destination > +r.price_origin && !+r.destination_terminal_is_player_owned && !+r.origin_terminal_is_player_owned)
    .map(r => {
      const t = termById[+r.id_terminal_destination], dp = t ? placeOf(t) : { n: r.destination_terminal_name, k: +r.is_on_ground_destination ? 'city' : 'station' };
      const dsys = r.destination_star_system_name || '', same = dsys === osys, samePlace = same && dp.n === op.n;
      const gm = Math.round((+r.distance || 0) * 10) / 10;
      return {
        c: r.commodity_name, code: r.commodity_code, slug: r.commodity_slug,
        tid: +r.id_terminal_destination, t: r.destination_terminal_name, to: dp.n, sys: dsys,
        loc: t ? [t.planet_name, t.moon_name].filter((v, i, a) => v && a.indexOf(v) === i && v !== dp.n).join(' · ') : (r.destination_planet_name || ''),
        po: +r.price_origin, pd: +r.price_destination, so: +r.scu_origin || 0, sd: +r.scu_destination || 0,
        gm, min: travelMin(gm, op.k, dp.k, same, samePlace),
        ld: +r.has_loading_dock_destination ? 1 : 0, mon: (+r.is_monitored_origin && +r.is_monitored_destination) ? 1 : 0,
        // détails (« Voir les détails ») : terminal de départ, équipements des deux côtés, tailles de caisses, surveillance
        ft: r.origin_terminal_name || '',
        fo: fac(r, 'origin'), fd: fac(r, 'destination'),
        cso: r.container_sizes_origin || '', csd: r.container_sizes_destination || '',
        mo: +r.is_monitored_origin ? 1 : 0, md: +r.is_monitored_destination ? 1 : 0,
        at: +r.date_added || 0
      };
    })
    .filter(r => !r.at || now - r.at < 14 * 86400)
    .sort((a, b) => (b.pd - b.po) * Math.max(1, Math.min(b.so || 1, b.sd || 1)) - (a.pd - a.po) * Math.max(1, Math.min(a.so || 1, a.sd || 1)))
    .slice(0, 200);
}

// --- routes « Couriers United » : on croise nous-mêmes les prix d'achat et de revente de chaque ressource (UEX commodities_prices_all,
// tous les terminaux en un appel, mis à jour chaque heure), au lieu de reprendre les routes toutes faites que tout le monde suit.
//   · stock à l'achat : moyenne relevée plutôt que dernier relevé ; « vide » / « très bas » (status_buy 1-2) écartés, « bas » réduit ;
//   · revente : « pas de demande » (status_sell 7) écarté, « très haut » réduit ;
//   · relevé de plus de 7 jours écarté, de plus de 2 jours : stock réduit ;
//   · les routes en tête du classement UEX (celles que tout le monde fait) sont marquées « crowd » : le calcul les met après les autres.
// Une offre pour cu-route.js : [achat, revente, ressource, prix achat, prix vente, stock, demande, âge (h), crowd 0/1, stock moyen]
let priceMemo = null;
async function prices() {
  if (priceMemo && Date.now() - priceMemo.at < 25 * 60e3) return priceMemo;
  const rows = await uex('commodities_prices_all', 20000);
  const buy = {}, sell = {};
  (Array.isArray(rows) ? rows : []).forEach(r => {
    if (+r.price_buy > 0) (buy[+r.id_terminal] = buy[+r.id_terminal] || []).push(r);
    if (+r.price_sell > 0) (sell[+r.id_commodity] = sell[+r.id_commodity] || []).push(r);
  });
  priceMemo = { at: Date.now(), buy, sell };
  return priceMemo;
}
function crowdOf(rows) {   // les 30 routes UEX les mieux classées parmi celles qu'on a vues : ce que tout le monde fait
  const set = new Set();
  rows.slice().sort((a, b) => (+b.score || 0) - (+a.score || 0)).slice(0, 30)
    .forEach(r => set.add(+r.id_terminal_origin + ':' + +r.id_terminal_destination + ':' + r.commodity_name));
  return set;
}
function ownOffers(P, origins, destOk, crowd, coms, ci) {
  const now = Date.now() / 1000, out = [];
  origins.forEach(a => (P.buy[a] || []).forEach(b => {
    const ageB = now - (+b.date_modified || +b.date_added || 0); if (ageB > 7 * 86400) return;
    const st = +b.status_buy || 0; if (st === 1 || st === 2) return;
    const avg = +b.scu_buy_avg || 0, last = +b.scu_buy || 0;
    let so = avg > 0 ? Math.min(last || avg, avg) : last; if (!(so > 0)) return;
    if (st === 3) so *= 0.7; if (ageB > 2 * 86400) so *= 0.6;
    so = Math.max(1, Math.round(so));
    (P.sell[+b.id_commodity] || []).forEach(x => {
      const d = +x.id_terminal; if (d === a || !destOk(d)) return;
      const pb = +b.price_buy, ps = +x.price_sell, psa = +x.price_sell_avg || ps;
      if (!(ps > pb) || ps > psa * 2) return;   // prix aberrant (relevé isolé deux fois au-dessus de la moyenne)
      const ageS = now - (+x.date_modified || +x.date_added || 0); if (ageS > 7 * 86400) return;
      const ss = +x.status_sell || 0; if (ss === 7) return;
      let sd = +x.scu_sell_avg || +x.scu_sell || 0; if (ss === 6) sd *= 0.5;
      const name = b.commodity_name; if (!(name in ci)) { ci[name] = coms.length; coms.push([name, '']); }
      out.push([a, d, ci[name], pb, ps, so, Math.round(sd), Math.floor(Math.max(ageB, ageS) / 3600), crowd.has(a + ':' + d + ':' + name) ? 1 : 0, Math.round(avg)]);
    });
  }));
  return out;
}
// les meilleures offres seulement, pour rester léger : marge × quantité possible (les routes « crowd » comptent moins)
function bestOffers(offers, n) {
  const pot = x => (x[4] - x[3]) * Math.min(x[5] || 1, x[6] || 1, 1000) * (x[8] ? 0.6 : 1);
  return offers.slice().sort((x, y) => pot(y) - pot(x)).slice(0, n);
}
// soutes que UEX donne mal : la vraie capacité en jeu (par nom de vaisseau, en minuscules)
const SCU_FIX = { 'galaxy': 720 };
// appels UEX par petits paquets (leur API limite le débit) ; fail compte les échecs pour ne pas mettre en cache une réponse incomplète
async function pool(items, n, fn) { const out = []; for (let i = 0; i < items.length; i += n) out.push(...await Promise.all(items.slice(i, i + n).map(fn))); return out; }
const sysOfGw = n => { const m = /^(.+?) Gateway/i.exec(n || ''); return m ? m[1].trim() : ''; };   // « Pyro Gateway (Stanton system) » → Pyro

// --- lieux où l'on se pose. Trois réponses de UEX (stations, villes, avant-postes), complétées par les terminaux du lieu.
// UEX laisse des cases vides (hangars des stations de Lagrange, amarrage) : 0 veut dire « non renseigné », jamais « non ».
// La liste entière part à l'overlay, qui y cherche le lieu tout seul : on ne sait jamais où se trouve un joueur.
const PADS = ['XS', 'S', 'M', 'L', 'XL'];
function sitesOf(groups, terms) {
  const live = x => +x.is_available_live && !+x.is_decommissioned && x.name, by = {};
  groups.forEach(([k, rows]) => rows.filter(live).forEach(x => {
    const pads = String(x.pad_types || '').toUpperCase().split(/[^A-Z]+/).filter(p => PADS.includes(p)).sort((a, b) => PADS.indexOf(b) - PADS.indexOf(a));
    const f = n => +x['has_' + n] ? 1 : 0;
    by[k + x.id] = { n: x.name, nk: x.nickname || '', k, sys: x.star_system_name || '', pad: pads[0] || '', al: 0, dk: f('docking_port'), fe: f('freight_elevator'), rf: f('refuel'), rp: f('repair'), md: f('clinic'), ry: f('refinery'), cs: 0 };
  }));
  terms.forEach(t => {
    if (!+t.is_available_live || +t.is_player_owned) return;
    const s = by['station' + t.id_space_station] || by['city' + t.id_city] || by['outpost' + t.id_outpost]; if (!s) return;
    const or = (k, ...n) => { if (n.some(q => +t[q])) s[k] = 1; };
    or('al', 'is_auto_load'); or('dk', 'has_docking_port'); or('fe', 'has_freight_elevator'); or('rf', 'is_refuel'); or('rp', 'is_repair'); or('md', 'is_medical'); or('ry', 'is_refinery');
    if (t.type === 'commodity') s.cs = Math.max(s.cs, +t.max_container_size || 0);
  });
  return Object.values(by).sort((a, b) => a.sys.localeCompare(b.sys) || a.n.localeCompare(b.n));
}

module.exports = async (req, res) => {
  const q = String(req.query.q || '');
  try {
    if (q === 'vehicles') {
      const rows = await uex('vehicles');
      const list = rows
        .filter(v => +v.scu > 0 && +v.is_spaceship && !+v.is_concept && !+v.is_ground_vehicle)
        .map(v => ({ id: +v.id, n: v.name, m: v.company_name || '', scu: SCU_FIX[String(v.name || '').trim().toLowerCase()] || +v.scu, ph: v.url_photo || '', pad: v.pad_type || '' }))
        .sort((a, b) => a.scu - b.scu || a.n.localeCompare(b.n));
      return send(res, 200, { ok: true, data: list }, 'public, s-maxage=86400, stale-while-revalidate=604800');
    }
    if (q === 'sites') {
      const [st, ci, ou, terms] = await Promise.all([uex('space_stations'), uex('cities'), uex('outposts'), terminals()]);
      return send(res, 200, { ok: true, data: sitesOf([['station', st], ['city', ci], ['outpost', ou]], terms) }, 'public, s-maxage=86400, stale-while-revalidate=604800');
    }
    if (q === 'hop') {
      const from = parseInt(req.query.from, 10);
      if (!(from > 0)) return send(res, 400, { ok: false, error: 'bad_params' });
      const terms = await terminals(); const byId = {}; terms.forEach(t => { byId[+t.id] = t; });
      const o = byId[from]; if (!o) return send(res, 404, { ok: false, error: 'unknown_place' });
      const op = placeOf(o), osys = o.star_system_name || '';
      // lieux de départ voisins, du plus proche au plus loin, jusqu'à avoir de quoi proposer : la même orbite (planète, lunes, stations),
      // puis les autres orbites du système, puis les autres systèmes. Les routes d'une orbite sont gardées 10 min en mémoire.
      const orbitsOf = sys => { const c = {}; terms.forEach(t => { if (t.star_system_name === sys && t.type === 'commodity' && +t.is_available_live && !+t.is_player_owned && +t.id_orbit) c[+t.id_orbit] = (c[+t.id_orbit] || 0) + 1; });
        return Object.keys(c).map(Number).sort((x, y) => c[y] - c[x]); };
      const groups = {}; let tried = 0;
      const addOrbit = async id => { tried++; const rows = await orbitRoutes(id).catch(() => []);
        rows.forEach(r => { const tid = +r.id_terminal_origin, t = byId[tid]; if (!t || tid === from || placeOf(t).n === op.n || +t.is_player_owned) return; (groups[tid] = groups[tid] || []).push(r); }); };
      const enough = () => Object.keys(groups).length >= 3;
      if (+o.id_orbit) await addOrbit(+o.id_orbit);
      if (!enough()) await Promise.all(orbitsOf(osys).filter(id => id !== +o.id_orbit).slice(0, 10).map(addOrbit));
      if (!enough()) { const others = [...new Set(terms.map(t => t.star_system_name).filter(x => x && x !== osys))];
        await Promise.all(others.map(sys => orbitsOf(sys).slice(0, 3)).flat().slice(0, 9).map(addOrbit)); }
      // les 6 lieux les plus prometteurs (marge × quantité disponible), puis la distance depuis le joueur
      const best = Object.keys(groups).map(id => ({ id: +id, same: (byId[id].star_system_name || '') === osys ? 1 : 0, orb: +byId[id].id_orbit === +o.id_orbit ? 1 : 0,
          pot: Math.max.apply(null, groups[id].map(r => (+r.price_destination - +r.price_origin) * Math.min(+r.scu_origin || 0, +r.scu_destination || 0, 1000))) }))
        .filter(x => x.pot > 0).sort((a, b) => b.same - a.same || b.orb - a.orb || b.pot - a.pot).slice(0, 8);
      const dist = await Promise.all(best.map(x => uex('terminals_distances?id_terminal_origin=' + from + '&id_terminal_destination=' + x.id, 6000).then(d => +(Array.isArray(d) ? (d[0] || {}).distance : d.distance) || 0).catch(() => 0)));
      const hops = best.map((x, i) => {
        const t = byId[x.id], vp = placeOf(t), gm = Math.round(dist[i] * 10) / 10;
        return { id: x.id, via: vp.n, sys: t.star_system_name || '', loc: [t.planet_name, t.moon_name].filter((v, k, a) => v && a.indexOf(v) === k && v !== vp.n).join(' · '),
          gm, min: travelMin(gm, op.k, vp.k, (t.star_system_name || '') === osys, false), routes: tradeRows(groups[x.id], byId, x.id).slice(0, 40) };
      });
      return send(res, 200, { ok: true, from: { id: from, n: op.n, sys: osys }, hops, scanned: tried, fetched: Math.floor(Date.now() / 1000) }, 'public, s-maxage=600, stale-while-revalidate=1800');
    }
    if (q === 'multi') {
      const from = parseInt(req.query.from, 10);
      if (!(from > 0)) return send(res, 400, { ok: false, error: 'bad_params' });
      const terms = await terminals(); const byId = {}; terms.forEach(t => { byId[+t.id] = t; });
      const o = byId[from]; if (!o) return send(res, 404, { ok: false, error: 'unknown_place' });
      const osys = o.star_system_name || '', oOrb = +o.id_orbit;
      // 1) les routes de l'orbite du joueur : elles donnent aussi la distance (Gm, d'orbite à orbite) vers tout le système
      let fail = 0; const safe = id => orbitRoutes(id).catch(() => { fail++; return []; });
      const rows0 = oOrb ? await safe(oOrb) : [];
      const od = {}, oname = {};
      const note = r => {
        const a = +r.id_orbit_origin, b = +r.id_orbit_destination, g = +r.distance || 0;
        if (r.origin_orbit_name) oname[a] = r.origin_orbit_name; if (r.destination_orbit_name) oname[b] = r.destination_orbit_name;
        if (a && b && a !== b && g > 0) { const k = a < b ? a + '-' + b : b + '-' + a; if (!od[k] || g < od[k]) od[k] = g; }
      };
      rows0.forEach(note);
      // 2) les 2 orbites les plus proches (même système, où l'on peut acheter) : on y passe pour compléter la soute
      const near = Object.keys(od).map(k => k.split('-').map(Number)).filter(p => p.indexOf(oOrb) !== -1).map(p => ({ id: p[0] === oOrb ? p[1] : p[0], g: od[p[0] < p[1] ? p[0] + '-' + p[1] : p[1] + '-' + p[0]] }))
        .filter(x => terms.some(t => +t.id_orbit === x.id && t.star_system_name === osys && t.type === 'commodity' && +t.is_available_live && !+t.is_player_owned))
        .sort((a, b) => a.g - b.g).slice(0, 2);
      const more = await Promise.all(near.map(x => safe(x.id)));
      more.forEach(rs => rs.forEach(note));
      // 3) offres : achat dans ces orbites, revente dans le même système, d'après nos propres croisements de prix
      const P = await prices();
      const live = t => t && t.type === 'commodity' && +t.is_available_live && !+t.is_player_owned;
      const orbSet = new Set([oOrb].concat(near.map(x => x.id)));
      const origins = terms.filter(t => live(t) && t.star_system_name === osys && orbSet.has(+t.id_orbit)).map(t => +t.id);
      const coms = [], ci = {};
      const offers = ownOffers(P, origins, d => live(byId[d]) && byId[d].star_system_name === osys, crowdOf(rows0.concat(...more)), coms, ci);
      const keep = bestOffers(offers, 900);
      const tset = {}; keep.forEach(x => { tset[x[0]] = tset[x[1]] = 1; }); tset[from] = 1;
      const tout = {};
      Object.keys(tset).forEach(id => { const t = byId[id]; if (!t) return; const p = placeOf(t);
        tout[id] = { n: p.n, k: p.k, t: t.name || '', orb: +t.id_orbit || 0, pl: t.planet_name || '', mo: t.moon_name || '', ob: t.orbit_name || '',
          ld: +t.has_loading_dock ? 1 : 0, cs: t.container_sizes || '' };
        if (t.orbit_name) oname[+t.id_orbit] = t.orbit_name; });
      // les orbites du système (pour dessiner la carte), avec la distance depuis l'orbite du joueur
      const orbs = {}; terms.forEach(t => { if (t.star_system_name === osys && +t.id_orbit && (t.orbit_name || oname[+t.id_orbit])) orbs[+t.id_orbit] = t.orbit_name || oname[+t.id_orbit]; });
      return send(res, 200, { ok: true, from: { id: from, n: placeOf(o).n, sys: osys, orb: oOrb }, orbits: orbs, od, terms: tout, coms, offers: keep,
        fetched: Math.floor(Date.now() / 1000), partial: fail ? 1 : 0 }, fail ? 'no-store' : 'public, s-maxage=600, stale-while-revalidate=1800');
    }
    // routes « qui valent le voyage » : passer par le portail vers un système voisin, y charger, y vendre (comme la route multi-arrêts,
    // mais dans l'autre système). Pour chaque système relié par un portail : les 8 orbites où l'on achète le plus, leurs reventes
    // dans ce système, les distances d'orbite à orbite, et ce qui s'achète chez le joueur et se revend là-bas.
    if (q === 'far') {
      const from = parseInt(req.query.from, 10);
      if (!(from > 0)) return send(res, 400, { ok: false, error: 'bad_params' });
      const terms = await terminals(); const byId = {}; terms.forEach(t => { byId[+t.id] = t; });
      const o = byId[from]; if (!o) return send(res, 404, { ok: false, error: 'unknown_place' });
      const osys = o.star_system_name || '', oOrb = +o.id_orbit;
      const live = t => t && t.type === 'commodity' && +t.is_available_live && !+t.is_player_owned && +t.id_orbit;
      // portails du système du joueur → systèmes voisins
      const gws = {}; terms.forEach(t => { if (t.star_system_name === osys && +t.id_orbit && /Gateway/i.test(t.orbit_name || '')) { const to = sysOfGw(t.orbit_name); if (to && to !== osys) gws[to] = +t.id_orbit; } });
      let fail = 0; const safe = id => orbitRoutes(id).catch(() => { fail++; return []; });
      const rows0 = oOrb ? await safe(oOrb) : [];
      const now = Date.now() / 1000;
      const far = await pool(Object.keys(gws), 1, async T => {
        const gwT = (terms.find(t => t.star_system_name === T && /Gateway/i.test(t.orbit_name || '') && sysOfGw(t.orbit_name) === osys) || {}).id_orbit;
        const cnt = {}; terms.forEach(t => { if (t.star_system_name === T && live(t)) cnt[+t.id_orbit] = (cnt[+t.id_orbit] || 0) + 1; });
        const orbs = Object.keys(cnt).map(Number).sort((a, b) => cnt[b] - cnt[a]).slice(0, 7);
        const rows = (await pool(orbs, 4, safe)).flat();
        const od = {}, oname = {}, coms = [], ci = {}, offers = [];
        const note = r => { const a = +r.id_orbit_origin, b = +r.id_orbit_destination, g = +r.distance || 0;
          if (r.origin_orbit_name) oname[a] = r.origin_orbit_name; if (r.destination_orbit_name) oname[b] = r.destination_orbit_name;
          if (a && b && a !== b && g > 0) { const k = a < b ? a + '-' + b : b + '-' + a; if (!od[k] || g < od[k]) od[k] = g; } };
        rows.forEach(r => { if ((r.origin_star_system_name || '') === T && (r.destination_star_system_name || '') === T) note(r); });
        rows0.forEach(r => { if ((r.destination_star_system_name || '') === osys) note(r); });   // distances chez le joueur (jusqu'au portail)
        // nos propres croisements : acheter dans ces orbites, ou chez le joueur, et revendre dans ce système
        const P = await prices();
        const origins = terms.filter(t => live(t) && ((t.star_system_name === T && orbs.indexOf(+t.id_orbit) !== -1) || (t.star_system_name === osys && +t.id_orbit === oOrb))).map(t => +t.id);
        offers.push(...ownOffers(P, origins, d => live(byId[d]) && byId[d].star_system_name === T, crowdOf(rows.concat(rows0)), coms, ci));
        const keep = bestOffers(offers, 600);
        const tset = {}; keep.forEach(x => { tset[x[0]] = tset[x[1]] = 1; }); tset[from] = 1;
        const tout = {};
        Object.keys(tset).forEach(id => { const t = byId[id]; if (!t) return; const p = placeOf(t);
          tout[id] = { n: p.n, k: p.k, t: t.name || '', sys: t.star_system_name || '', orb: +t.id_orbit || 0, pl: t.planet_name || '', mo: t.moon_name || '' };
          if (t.orbit_name) oname[+t.id_orbit] = t.orbit_name; });
        const orbits = {}, osysOf = {};
        terms.forEach(t => { const s0 = t.star_system_name; if ((s0 === T || s0 === osys) && +t.id_orbit && (t.orbit_name || oname[+t.id_orbit])) { orbits[+t.id_orbit] = t.orbit_name || oname[+t.id_orbit]; osysOf[+t.id_orbit] = s0; } });
        return { sys: T, gwH: gws[T], gwT: +gwT || 0, orbits, osys: osysOf, od, terms: tout, coms, offers: keep };
      });
      return send(res, 200, { ok: true, from: { id: from, n: placeOf(o).n, sys: osys, orb: oOrb }, far: far.filter(f => f.offers.length), fetched: Math.floor(now), partial: fail ? 1 : 0 },
        fail ? 'no-store' : 'public, s-maxage=900, stale-while-revalidate=1800');
    }
    if (q === 'trade') {
      const from = parseInt(req.query.from, 10);
      if (!(from > 0)) return send(res, 400, { ok: false, error: 'bad_params' });
      const [rows, terms] = await Promise.all([uex('commodities_routes?id_terminal_origin=' + from, 12000), terminals()]);
      const byId = {}; terms.forEach(t => { byId[+t.id] = t; });
      if (!byId[from]) return send(res, 404, { ok: false, error: 'unknown_place' });
      const o = byId[from];
      return send(res, 200, { ok: true, from: { id: from, n: placeOf(o).n, sys: o.star_system_name || '' }, routes: tradeRows(Array.isArray(rows) ? rows : [], byId, from), fetched: Math.floor(Date.now() / 1000) }, 'public, s-maxage=300, stale-while-revalidate=900');
    }
    if (q === 'commodities') {
      const rows = await uex('commodities');
      const list = rows
        .filter(c => +c.is_sellable && +c.is_visible && +c.is_available_live && !+c.is_temporary)
        .map(c => ({ id: +c.id, n: c.name, c: c.code, s: c.slug, k: c.kind, raw: +c.is_raw ? 1 : 0, ref: +c.is_refined ? 1 : 0, min: +c.is_mineral ? 1 : 0, ill: +c.is_illegal ? 1 : 0 }))
        .sort((a, b) => a.n.localeCompare(b.n));
      return send(res, 200, { ok: true, data: list }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q === 'refineries') {
      // toutes les raffineries du jeu, avec le rendement (bonus / malus en %) de chaque ressource : UEX refineries_yields ;
      // complété par les terminaux de type raffinerie (au cas où une station n'aurait encore aucun rendement relevé)
      const base = n => String(n || '').replace(/\s*\((ore|raw)\)\s*$/i, '').trim();
      const by = {}, ores = {};
      const add = (n, sys, ctx) => { const key = sys + '|' + n; return by[key] || (by[key] = { n, sys, ctx, y: {} }); };
      let ys = [];
      try { ys = await uex('refineries_yields'); } catch (e) { ys = []; }
      (Array.isArray(ys) ? ys : []).forEach(r => {
        const n = r.space_station_name || r.city_name || r.outpost_name || r.terminal_name;
        if (!n || !r.star_system_name) return;
        const p = add(n, r.star_system_name, [r.planet_name, r.orbit_name].filter((v, i, a) => v && a.indexOf(v) === i && n.indexOf(v) === -1).join(' · '));
        const c = base(r.commodity_name); if (!c) return;
        p.y[c] = Math.round(+r.value || 0); ores[c] = 1;
      });
      try {
        (await terminals()).filter(t => (t.type === 'refinery' || +t.is_refinery) && +t.is_visible && !+t.is_player_owned && t.star_system_name).forEach(t => {
          const p = placeOf(t); add(p.n, t.star_system_name, [t.planet_name, t.orbit_name].filter((v, i, a) => v && a.indexOf(v) === i && v !== p.n).join(' · '));
        });
      } catch (e) {}
      const list = Object.values(by).sort((a, b) => a.sys.localeCompare(b.sys) || a.n.localeCompare(b.n));
      return send(res, 200, { ok: true, data: list, ores: Object.keys(ores).sort((a, b) => a.localeCompare(b)) }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q === 'places') {
      return send(res, 200, { ok: true, data: places(await terminals()) }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q === 'plan') {
      const id = parseInt(req.query.id, 10), from = parseInt(req.query.from, 10), hot = req.query.hot === '1';
      if (!(id > 0) || !(from > 0)) return send(res, 400, { ok: false, error: 'bad_params' });
      const [prices, terms] = await Promise.all([uex('commodities_prices?id_commodity=' + id), terminals()]);
      const o = terms.find(t => +t.id === from);
      if (!o) return send(res, 404, { ok: false, error: 'unknown_place' });
      const op = placeOf(o), osys = o.star_system_name || '';
      const c = prices[0] || {};
      // cargaison volée (hot=1) : seuls les terminaux « no questions asked » de UEX (is_nqa) la reprennent ;
      // ils sont rarement relevés, on accepte des prix plus anciens (60 jours au lieu de 14)
      const nqa = new Set(terms.filter(t => +t.is_nqa).map(t => +t.id));
      // terminaux retenus : relevé de moins de 14 jours, pas plein ; les meilleurs prix + les meilleurs de ton système
      let rows = sellRows(prices).filter(r => r.age < (hot ? 60 : 14) * 86400 && r.st !== 7 && (!hot || nqa.has(r.tid)));
      rows.forEach(r => { if (nqa.has(r.tid)) r.nqa = 1; });
      const byP = rows.slice().sort((a, b) => b.p - a.p);
      const pick = byP.slice(0, 12).concat(byP.filter(r => r.sys === osys).slice(0, 8));
      rows = pick.filter((r, i) => pick.findIndex(x => x.tid === r.tid) === i);
      // distances UEX (gigamètres), en parallèle ; si l'une ne répond pas, on garde une estimation
      const dist = await Promise.all(rows.map(r => r.tid === from ? Promise.resolve(0)
        : uex('terminals_distances?id_terminal_origin=' + from + '&id_terminal_destination=' + r.tid, 6000).then(d => +(Array.isArray(d) ? (d[0] || {}).distance : d.distance) || 0).catch(() => 0)));
      rows.forEach((r, i) => {
        const same = r.sys === osys, samePlace = same && r.place === op.n;
        r.gm = Math.round(dist[i] * 10) / 10;
        r.min = travelMin(r.gm, op.k, r.pk, same, samePlace);
        r.rate = r.p / Math.max(r.min, 2);   // aUEC par SCU et par minute de trajet (le classement ne dépend pas de la quantité)
        delete r.age;
      });
      // volé et aucun prix relevé : au moins les lieux qui acceptent le volé (ton système d'abord)
      const nqaPlaces = () => { const seen = {}; return terms.filter(t => nqa.has(+t.id) && +t.is_available_live && +t.is_visible).map(t => ({ n: placeOf(t).n, sys: t.star_system_name || '' }))
        .filter(p => !seen[p.sys + p.n] && (seen[p.sys + p.n] = 1)).sort((a, b) => (b.sys === osys) - (a.sys === osys) || a.sys.localeCompare(b.sys) || a.n.localeCompare(b.n)).slice(0, 12); };
      if (!rows.length) return send(res, 200, { ok: true, hot, nqa: hot ? nqaPlaces() : undefined, commodity: { id, n: c.commodity_name || '', c: c.commodity_code || '', s: c.commodity_slug || '' }, from: { id: from, n: op.n, sys: osys }, routes: {}, fetched: Math.floor(Date.now() / 1000) }, 'public, s-maxage=300, stale-while-revalidate=900');
      const used = new Set();
      const best = (list) => { const x = list.find(r => !used.has(r.tid)) || list[0]; used.add(x.tid); return x; };
      const near = best(rows.slice().sort((a, b) => a.min - b.min || b.p - a.p));
      // « la plus rentable » doit rapporter plus que la plus proche ; sinon c'est la plus proche qui est aussi la plus rentable
      const richer = rows.filter(r => r.tid !== near.tid && r.p > near.p).sort((a, b) => b.rate - a.rate);
      const ratio = richer.length ? best(richer) : null;
      if (!ratio) near.both = 1;
      // « reprend le plus » : le stock du terminal le plus bas (il peut racheter davantage), puis le meilleur prix
      const bulk = best(rows.slice().sort((a, b) => (a.st || 4) - (b.st || 4) || b.p - a.p));
      return send(res, 200, {
        ok: true, hot,
        commodity: { id, n: c.commodity_name || '', c: c.commodity_code || '', s: c.commodity_slug || '' },
        from: { id: from, n: op.n, sys: osys },
        routes: ratio ? { near, ratio, bulk } : { near, bulk },
        fetched: Math.floor(Date.now() / 1000)
      }, 'public, s-maxage=300, stale-while-revalidate=900');
    }
    return send(res, 400, { ok: false, error: 'bad_query' });
  } catch (e) {
    return send(res, 502, { ok: false, error: 'uex_unavailable', detail: String(e && (e.cause && e.cause.code || e.message) || e).slice(0, 120) }, 'public, s-maxage=30');
  }
};
