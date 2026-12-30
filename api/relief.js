// /api/relief?w=nyxi&la=-70.84&lo=72.02 : le relief autour d'un point d'un astre, pour la Map (cu-terre.js).
// Réponse : « CUZ1 », longueur de l'en-tête (uint32), en-tête JSON { la, lo, h (demi-côté, m), n, land : 0 mer, 1 île entière, 2 continent, sec : 1 sur un astre sans eau }, puis n × n différences d'altitude (int16) : altitude = b + somme / u.
// Avec &l=1 : la suite du paysage en plus léger, jusqu'à l'horizon (15 km autour au moins). L'en-tête gagne loin : { h, n, b, u } et les n × n différences suivent les premières.
// Rien n'est enregistré. La page n'envoie jamais la position d'un joueur en jeu : seulement un lieu de la Map, ou un point qu'il colle ou clique lui-même pour le voir, arrondi à 350 m.
// Données : deux fichiers privés du bucket R2, au nom imprévisible, « nyxi-… » et « stanton-pyro-… », à la racine ou dans « relief/ » (jamais dans le dépôt). Réglages : ceux de api/_r2.js.
const zlib = require('zlib');
const R2 = require('./_r2.js');
const M = require('./_relief.js');

const ASTRES = Object.fromEntries('hurston arial aberdeen magda ita cellin daymar yela lyria wala microtech calliope clio euterpe pyroi monox bloom pyroiv ignis vatra adir fairo fuego vuur terminus'.split(' ').map(k => [k, 'stanton-pyro']).concat([['nyxi', 'nyxi']])), N = 768, NL = 384, paquets = {}, moteurs = {};
async function r2(path, qs, range) {
  const e = R2.env(), host = `${e.account}.r2.cloudflarestorage.com`, p = `/${e.bucket}${path}`;
  const r = await fetch(`https://${host}${p}${qs ? '?' + qs : ''}`, { headers: { ...R2.signHeaders({ method: 'GET', host, path: p, qs, id: e.id, secret: e.secret }), ...(range ? { Range: range } : {}) } });
  if (!r.ok) throw new Error('r2 ' + r.status); return Buffer.from(await r.arrayBuffer());
}
async function source(w) {
  if (process.env.RELIEF_DIR) { const fs = require('fs').promises, d = process.env.RELIEF_DIR, f = await fs.open(d + '/' + (await fs.readdir(d)).find(n => n.startsWith(w + '-'))); return async (a, n) => { const b = Buffer.alloc(n); await f.read(b, 0, n, a); return b; }; }   // essais sur un PC
  let k = '';   // dans « relief/ », ou simplement à la racine du bucket
  for (const p of ['relief/' + w + '-', w + '-']) if (!k) k = ((await r2('', `list-type=2&max-keys=20&prefix=${R2._enc(p)}`)).toString('utf8').match(/<Key>([^<]+)<\/Key>/) || [])[1] || '';
  if (!k) throw new Error('relief_missing');
  return (a, n) => r2('/' + R2._enc(k, true), '', `bytes=${a}-${a + n - 1}`).then(b => { if (b.length !== n) throw new Error('relief_range'); return b; });
}
function paquet(k) { if (!paquets[k]) { paquets[k] = source(k).then(M.paquet); paquets[k].catch(() => { delete paquets[k]; }); } return paquets[k]; }
async function moteur(w) { const p = await paquet(ASTRES[w]), a = p.astre(w); if (!a) throw new Error('relief_missing'); return moteurs[w] || (moteurs[w] = M.create(p, a)); }

module.exports = async (req, res) => {
  const q = req.query || {}, w = String(q.w || ''), la = Math.round(+q.la * 50) / 50, lo = Math.round(+q.lo * 50) / 50, no = (c, e) => { res.setHeader('Cache-Control', 'no-store'); res.status(c).json({ ok: false, error: e }); };
  if (req.method !== 'GET') return no(405, 'method');
  if (!Object.prototype.hasOwnProperty.call(ASTRES, w) || !isFinite(la) || !isFinite(lo) || Math.abs(la) > 89 || Math.abs(lo) > 360) return no(400, 'bad_point');
  const site = req.headers['sec-fetch-site']; if (site && site !== 'same-origin') return no(403, 'origin');
  if (!process.env.RELIEF_DIR && !R2.ready()) return no(503, 'storage_not_configured');
  try {
    const m = await moteur(w), z = await m.zone(la, lo), h = await m.carre(z.la, z.lo, z.h, N);
    let far = null; if (q.l === '1') { const H = Math.max(15000, z.h * 1.8), f = M.pack(await m.carre(z.la, z.lo, H, NL), NL, z.sec); far = { d: f.d, e: { h: H, n: NL, b: f.b, u: f.u } }; }
    const k = M.pack(h, N, z.sec), t = Buffer.from(JSON.stringify({ la: +z.la.toFixed(5), lo: +z.lo.toFixed(5), h: Math.round(z.h * 10) / 10, n: N, land: z.land, ...(z.sec ? { sec: 1 } : {}), b: k.b, u: k.u, ...(far ? { loin: far.e } : {}) })), pad = Buffer.alloc((4 - t.length % 4) % 4, 32), l = Buffer.alloc(4); l.writeUInt32LE(t.length + pad.length);
    const b = zlib.gzipSync(Buffer.concat([Buffer.from('CUZ1'), l, t, pad, k.d, ...(far ? [far.d] : [])]), { level: 7 });
    res.setHeader('Content-Type', 'application/octet-stream'); res.setHeader('Content-Encoding', 'gzip'); res.setHeader('Cache-Control', 'public, max-age=86400, s-maxage=31536000, immutable'); res.status(200).send(b);
  } catch (e) { console.error('relief', e && e.message); no(502, e && e.message === 'relief_missing' ? 'relief_missing' : 'relief'); }
};
