// « Où vendre ? » : relais vers l'API publique de UEX Corp (prix relevés par la communauté, distances entre terminaux).
//   /api/uex?q=commodities          → ressources vendables (allégé)
//   /api/uex?q=places               → lieux où le joueur peut se trouver (stations, villes, avant-postes) (allégé)
//   /api/uex?q=plan&id=63&from=75   → 3 routes de vente depuis le lieu du joueur :
//        near  = la plus proche · ratio = le meilleur rapport gain / temps de trajet · bulk = celle qui reprend le plus, au meilleur prix
// Pourquoi passer par ici : les réponses brutes de UEX sont lourdes (~190 Ko par ressource) et le calcul des routes
// demande une distance par terminal ; on ne renvoie que l'essentiel et Vercel garde le résultat en cache pour tous les joueurs.
// Aucune clé : ces données de UEX sont publiques.
const HOSTS = ['https://api.uexcorp.uk/2.0/', 'https://uexcorp.space/api/2.0/'];   // adresse officielle de l'API, puis l'ancienne
let hostOk = 0;

async function uex(path, ms) {
  let last;
  for (let k = 0; k < HOSTS.length; k++) {
    const h = (hostOk + k) % HOSTS.length;
    try { const d = await uex1(HOSTS[h], path, ms); hostOk = h; return d; } catch (e) { last = e; }
  }
  throw last;
}
async function uex1(base, path, ms) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms || 9000);
  try {
    const r = await fetch(base + path, { signal: ctrl.signal, headers: { 'Accept': 'application/json', 'User-Agent': 'CouriersUnited/1.0 (+https://www.couriers-united.space)' } });
    if (!r.ok) throw new Error('uex http ' + r.status);
    const j = await r.json();
    if (!j || j.status !== 'ok' || j.data == null) throw new Error('uex payload');
    return j.data;
  } finally { clearTimeout(timer); }
}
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

module.exports = async (req, res) => {
  const q = String(req.query.q || '');
  try {
    if (q === 'commodities') {
      const rows = await uex('commodities');
      const list = rows
        .filter(c => +c.is_sellable && +c.is_visible && +c.is_available_live && !+c.is_temporary)
        .map(c => ({ id: +c.id, n: c.name, c: c.code, s: c.slug, k: c.kind, raw: +c.is_raw ? 1 : 0, ref: +c.is_refined ? 1 : 0, min: +c.is_mineral ? 1 : 0, ill: +c.is_illegal ? 1 : 0 }))
        .sort((a, b) => a.n.localeCompare(b.n));
      return send(res, 200, { ok: true, data: list }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q === 'places') {
      return send(res, 200, { ok: true, data: places(await terminals()) }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q === 'plan') {
      const id = parseInt(req.query.id, 10), from = parseInt(req.query.from, 10);
      if (!(id > 0) || !(from > 0)) return send(res, 400, { ok: false, error: 'bad_params' });
      const [prices, terms] = await Promise.all([uex('commodities_prices?id_commodity=' + id), terminals()]);
      const o = terms.find(t => +t.id === from);
      if (!o) return send(res, 404, { ok: false, error: 'unknown_place' });
      const op = placeOf(o), osys = o.star_system_name || '';
      const c = prices[0] || {};
      // terminaux retenus : relevé de moins de 14 jours, pas plein ; les meilleurs prix + les meilleurs de ton système
      let rows = sellRows(prices).filter(r => r.age < 14 * 86400 && r.st !== 7);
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
      if (!rows.length) return send(res, 200, { ok: true, commodity: { id, n: c.commodity_name || '', c: c.commodity_code || '', s: c.commodity_slug || '' }, from: { id: from, n: op.n, sys: osys }, routes: {}, fetched: Math.floor(Date.now() / 1000) }, 'public, s-maxage=300, stale-while-revalidate=900');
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
        ok: true,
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
