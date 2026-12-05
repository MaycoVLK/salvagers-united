// Appels à l'API publique de UEX Corp (prix relevés par la communauté), partagés par /api/uex et les pages /sell.
const HOSTS = ['https://api.uexcorp.uk/2.0/', 'https://uexcorp.space/api/2.0/'];   // adresse officielle de l'API, puis l'ancienne
let hostOk = 0;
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
async function uex(path, ms) {
  let last;
  for (let k = 0; k < HOSTS.length; k++) {
    const h = (hostOk + k) % HOSTS.length;
    try { const d = await uex1(HOSTS[h], path, ms); hostOk = h; return d; } catch (e) { last = e; }
  }
  throw last;
}
// ressources vendables, en mémoire 6 h (une instance de fonction sert plusieurs pages)
let comMemo = null;
async function commodities() {
  if (comMemo && Date.now() - comMemo.at < 6 * 3600e3) return comMemo.rows;
  const rows = (await uex('commodities')).filter(c => +c.is_sellable && +c.is_visible && +c.is_available_live && !+c.is_temporary && c.slug);
  comMemo = { at: Date.now(), rows };
  return rows;
}
module.exports = { uex, commodities };
