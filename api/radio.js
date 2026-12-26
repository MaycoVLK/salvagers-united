// /api/radio : radios créées par les joueurs. Les fichiers vont directement du navigateur vers Cloudflare R2 ;
// cette fonction ne fait que délivrer des liens d'envoi signés (taille et type imposés) et supprimer des fichiers.
// Elle n'a aucune clé Supabase privée : elle agit avec la session du joueur (règles RLS + fonctions SQL radio_*).
//   GET                         -> { ready, base }  (adresse publique de lecture des fichiers)
//   POST { action:'sign', files:[{ kind:'track'|'cover', size, type }] }  -> { files:[{ key, put }] }
//   POST { action:'delete', keys:[...] }   fichiers envoyés mais retirés de la radio (non référencés)
//   POST { action:'delete_radio' }         supprime sa radio et ses fichiers
//   POST { action:'admin_delete', id }     admin : supprime une radio et ses fichiers
//   POST { action:'admin_gc' }             admin : efface les fichiers orphelins de plus de 24 h
// Réglages Vercel : voir api/_r2.js. SQL : sql/2026-12-10-radios-joueurs.sql
const R2 = require('./_r2.js');
const L = require('./_lib.js');

const TRACK_MAX = 8 * 1024 * 1024, COVER_MAX = 600 * 1024;
const TOTAL_MAX = 9 * 1024 * 1024 * 1024;      // marge sous les 10 Go gratuits de R2
const MINE_MAX = 10 * TRACK_MAX + 4 * 1024 * 1024;
const TYPES = {
  track: { 'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/mp4': 'm4a', 'audio/x-m4a': 'm4a', 'audio/m4a': 'm4a', 'audio/aac': 'aac', 'audio/ogg': 'ogg' },
  cover: { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' }
};

const json = (res, code, o) => { res.setHeader('Cache-Control', 'no-store'); res.status(code).json(o); };
async function sb(path, token, body) {
  const r = await fetch(L.SB_URL + path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { apikey: L.SB_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const txt = await r.text(); let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) {}
  if (!r.ok) { const err = new Error((j && (j.message || j.msg)) || ('supabase ' + r.status)); err.status = r.status; throw err; }
  return j;
}
const keysOf = row => row ? [row.cover_key].concat((row.tracks || []).map(t => t && t.k)).filter(Boolean) : [];
const rnd = () => require('crypto').randomBytes(9).toString('hex');

// liste les objets du bucket (préfixe r/), pagination ListObjectsV2
async function listAll(prefix) {
  const e = R2.env(), host = `${e.account}.r2.cloudflarestorage.com`, path = `/${e.bucket}`, out = [];
  let token = '';
  for (let page = 0; page < 50; page++) {
    const q = { 'list-type': '2', prefix: prefix || 'r/', 'max-keys': '1000' }; if (token) q['continuation-token'] = token;
    const qs = Object.keys(q).sort().map(k => `${R2._enc(k)}=${R2._enc(q[k])}`).join('&');
    const r = await fetch(`https://${host}${path}?${qs}`, { headers: R2.signHeaders({ method: 'GET', host, path, qs, id: e.id, secret: e.secret }) });
    if (!r.ok) throw new Error('r2 list ' + r.status);
    const x = await r.text();
    x.replace(/<Contents>([\s\S]*?)<\/Contents>/g, (m, c) => {
      const g = n => ((c.match(new RegExp(`<${n}>([\\s\\S]*?)</${n}>`)) || [])[1] || '');
      out.push({ key: g('Key').replace(/&amp;/g, '&'), size: +g('Size') || 0, at: Date.parse(g('LastModified')) || 0 });
      return '';
    });
    const nt = (x.match(/<NextContinuationToken>([\s\S]*?)<\/NextContinuationToken>/) || [])[1];
    if (!nt || !/<IsTruncated>true<\/IsTruncated>/.test(x)) break;
    token = nt.replace(/&amp;/g, '&');
  }
  return out;
}

module.exports = async (req, res) => {
  if (req.method === 'GET') {
    res.setHeader('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=3600');
    res.status(200).json({ ready: R2.ready(), base: R2.ready() ? R2.env().pub : null });
    return;
  }
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'method' });
  if (!R2.ready()) return json(res, 503, { ok: false, error: 'storage_not_configured' });
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return json(res, 401, { ok: false, error: 'not_signed_in' });
  let user;
  try { user = await sb('/auth/v1/user', token); } catch (e) { return json(res, 401, { ok: false, error: 'not_signed_in' }); }
  const uid = user && user.id; if (!uid) return json(res, 401, { ok: false, error: 'not_signed_in' });
  const b = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (e) { return {}; } })() : (req.body || {});
  const pre = `r/${uid}/`;

  try {
    if (b.action === 'sign') {
      const files = Array.isArray(b.files) ? b.files.slice(0, 11) : [];
      if (!files.length) return json(res, 400, { ok: false, error: 'no_files' });
      if (files.filter(f => f && f.kind === 'track').length > 10 || files.filter(f => f && f.kind === 'cover').length > 1) return json(res, 400, { ok: false, error: 'too_many_files' });
      let sum = 0;
      for (const f of files) {
        const kind = f && f.kind === 'cover' ? 'cover' : 'track', size = Math.floor(+f.size || 0), type = String(f.type || '').toLowerCase();
        if (!TYPES[kind][type]) return json(res, 400, { ok: false, error: 'bad_type', type });
        if (size < 1 || size > (kind === 'cover' ? COVER_MAX : TRACK_MAX)) return json(res, 400, { ok: false, error: kind === 'cover' ? 'cover_too_big' : 'track_too_big' });
        sum += size;
      }
      const q = await sb('/rest/v1/rpc/radio_quota', token, {});
      const row = Array.isArray(q) ? q[0] : q;
      if ((+row.total_bytes || 0) + sum > TOTAL_MAX) return json(res, 507, { ok: false, error: 'storage_full' });
      if ((+row.mine_bytes || 0) + sum > MINE_MAX * 2) return json(res, 400, { ok: false, error: 'quota_mine' });
      // ce que le joueur a VRAIMENT dans le stockage (la base ne compte que les fichiers publiés) : ses fichiers
      // abandonnés depuis plus de 24 h sont effacés, et on refuse s'il en accumule trop.
      const [objs, mine] = await Promise.all([listAll(pre), sb(`/rest/v1/player_radios?select=cover_key,tracks&owner_id=eq.${uid}`, token)]);
      const used = new Set(); (mine || []).forEach(r => keysOf(r).forEach(k => used.add(k)));
      const stale = objs.filter(o => o.key.startsWith(pre) && !used.has(o.key) && o.at && o.at < Date.now() - 24 * 3600e3);
      await Promise.all(stale.slice(0, 60).map(o => R2.del(o.key)));
      const kept = objs.filter(o => stale.indexOf(o) < 0);
      if (kept.length + files.length > 60 || kept.reduce((a, o) => a + o.size, 0) + sum > MINE_MAX * 3) return json(res, 400, { ok: false, error: 'quota_mine' });
      const day = new Date().toISOString().slice(0, 10).replace(/-/g, '');
      const out = files.map(f => {
        const kind = f.kind === 'cover' ? 'cover' : 'track', type = String(f.type).toLowerCase();
        const key = `${pre}${day}-${rnd()}.${TYPES[kind][type]}`;
        return { key, put: R2.presignPut(key, Math.floor(+f.size), type, 900), type };
      });
      return json(res, 200, { ok: true, files: out, base: R2.env().pub });
    }

    if (b.action === 'delete') {
      const keys = (Array.isArray(b.keys) ? b.keys : []).slice(0, 30).map(String).filter(k => k.startsWith(pre) && /^[a-z0-9/_.-]+$/.test(k));
      const rows = await sb(`/rest/v1/player_radios?select=cover_key,tracks&owner_id=eq.${uid}`, token);
      const used = new Set(keysOf(rows && rows[0]));
      const gone = keys.filter(k => !used.has(k));
      await Promise.all(gone.map(k => R2.del(k)));
      return json(res, 200, { ok: true, deleted: gone.length });
    }

    if (b.action === 'delete_radio') {
      const keys = await sb('/rest/v1/rpc/radio_delete_mine', token, {});
      await Promise.all((keys || []).filter(k => String(k).startsWith(pre)).map(k => R2.del(k)));
      return json(res, 200, { ok: true });
    }

    if (b.action === 'admin_delete') {
      if (!/^[0-9a-f-]{36}$/i.test(String(b.id || ''))) return json(res, 400, { ok: false, error: 'bad_id' });
      const keys = await sb('/rest/v1/rpc/admin_radio_delete', token, { p_id: b.id });
      await Promise.all((keys || []).filter(k => /^r\/[0-9a-f-]{36}\//.test(k)).map(k => R2.del(k)));
      return json(res, 200, { ok: true });
    }

    if (b.action === 'admin_gc') {
      if (!(await sb('/rest/v1/rpc/cu_is_admin', token, {}))) return json(res, 403, { ok: false, error: 'not_allowed' });
      const [objs, rows] = await Promise.all([listAll(), sb('/rest/v1/player_radios?select=cover_key,tracks&limit=5000', token)]);
      const used = new Set(); (rows || []).forEach(r => keysOf(r).forEach(k => used.add(k)));
      const old = Date.now() - 24 * 3600e3;
      const gone = objs.filter(o => !used.has(o.key) && o.at && o.at < old);
      for (let i = 0; i < gone.length; i += 20) await Promise.all(gone.slice(i, i + 20).map(o => R2.del(o.key)));
      return json(res, 200, { ok: true, files: objs.length, bytes: objs.reduce((a, o) => a + o.size, 0), deleted: gone.length, freed: gone.reduce((a, o) => a + o.size, 0) });
    }

    return json(res, 400, { ok: false, error: 'bad_action' });
  } catch (e) {
    const m = String(e && e.message || e);
    return json(res, e && e.status === 401 ? 401 : 400, { ok: false, error: /not_allowed/.test(m) ? 'not_allowed' : m.slice(0, 160) });
  }
};
