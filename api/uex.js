// « Où vendre ? » : relais vers l'API publique de UEX Corp (prix relevés par la communauté).
//   /api/uex?q=commodities     → liste des ressources vendables (allégée)
//   /api/uex?q=sell&id=63      → terminaux qui achètent cette ressource, du plus cher au moins cher (allégé)
// Pourquoi passer par ici : la réponse brute de UEX pèse ~190 Ko par ressource (1 Mo pour toutes) ;
// on ne renvoie que les champs utiles (quelques Ko) et Vercel la garde en cache quelques minutes
// pour tous les joueurs, ce qui reste très loin de la limite de UEX (120 requêtes / minute).
// Aucune clé : ces données de UEX sont publiques.
const UEX = 'https://uexcorp.space/api/2.0/';

async function uex(path) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 9000);
  try {
    const r = await fetch(UEX + path, { signal: ctrl.signal, headers: { 'User-Agent': 'CouriersUnited/1.0 (+https://www.couriers-united.space)' } });
    if (!r.ok) throw new Error('uex ' + r.status);
    const j = await r.json();
    if (!j || j.status !== 'ok' || !Array.isArray(j.data)) throw new Error('uex payload');
    return j.data;
  } finally { clearTimeout(timer); }
}

function send(res, code, body, cache) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', cache || 'no-store');
  res.end(JSON.stringify(body));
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
      // la liste bouge peu : 6 h en cache, puis rafraîchie en arrière-plan
      return send(res, 200, { ok: true, data: list }, 'public, s-maxage=21600, stale-while-revalidate=86400');
    }
    if (q === 'sell') {
      const id = parseInt(req.query.id, 10);
      if (!(id > 0)) return send(res, 400, { ok: false, error: 'bad_id' });
      const rows = await uex('commodities_prices?id_commodity=' + id);
      const data = rows
        .filter(r => +r.price_sell > 0 && !+r.terminal_is_player_owned)
        .map(r => ({
          tid: +r.id_terminal, t: r.terminal_name, ts: r.terminal_slug,
          sys: r.star_system_name || '',
          loc: [r.planet_name, r.moon_name, r.space_station_name || r.city_name || r.outpost_name || r.poi_name].filter((v, i, a) => v && a.indexOf(v) === i && v !== r.terminal_name).join(' · '),
          p: +r.price_sell, avg: +r.price_sell_avg_week || +r.price_sell_avg || 0,
          st: +r.status_sell || 0, cs: r.container_sizes || '', at: +r.date_modified || 0, v: r.game_version || ''
        }))
        .sort((a, b) => b.p - a.p);
      const c = rows[0] || {};
      // les prix bougent : 5 min en cache (la vraie fraîcheur dépend des relevés des joueurs, affichée terminal par terminal)
      return send(res, 200, { ok: true, commodity: { id, n: c.commodity_name || '', c: c.commodity_code || '', s: c.commodity_slug || '' }, data, fetched: Math.floor(Date.now() / 1000) },
        'public, s-maxage=300, stale-while-revalidate=900');
    }
    return send(res, 400, { ok: false, error: 'bad_query' });
  } catch (e) {
    return send(res, 502, { ok: false, error: 'uex_unavailable' }, 'public, s-maxage=30');
  }
};
