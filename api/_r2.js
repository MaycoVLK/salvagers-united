// Cloudflare R2 (stockage compatible S3) sans dépendance : signature AWS SigV4 « à la main ».
// Réglages Vercel (Settings > Environment Variables), jamais dans le code :
//   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL (adresse publique de lecture du bucket)
const crypto = require('crypto');

const env = () => ({
  account: process.env.R2_ACCOUNT_ID || '', id: process.env.R2_ACCESS_KEY_ID || '', secret: process.env.R2_SECRET_ACCESS_KEY || '',
  bucket: process.env.R2_BUCKET || '', pub: String(process.env.R2_PUBLIC_URL || '').replace(/\/+$/, '')
});
const ready = () => { const e = env(); return !!(e.account && e.id && e.secret && e.bucket && e.pub); };

const hmac = (k, s) => crypto.createHmac('sha256', k).update(s, 'utf8').digest();
const sha = s => crypto.createHash('sha256').update(s, 'utf8').digest('hex');
// encodage URI au sens S3 (RFC 3986, « / » gardé dans le chemin)
function enc(s, keepSlash) { const r = encodeURIComponent(s).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase()); return keepSlash ? r.replace(/%2F/g, '/') : r; }
function stamp(now) { const iso = new Date(now || Date.now()).toISOString().replace(/[:-]|\.\d{3}/g, ''); return { amz: iso, day: iso.slice(0, 8) }; }
function sigKey(secret, day, region) { return hmac(hmac(hmac(hmac('AWS4' + secret, day), region || 'auto'), 's3'), 'aws4_request'); }

// présignature SigV4 générique (testée contre l'exemple officiel AWS, voir tests) : en-têtes signés = host + `headers`
function presignRaw(o) {
  const t = stamp(o.now), region = o.region || 'auto', scope = `${t.day}/${region}/s3/aws4_request`;
  const hs = Object.assign({ host: o.host }, o.headers || {}), names = Object.keys(hs).map(k => k.toLowerCase()).sort();
  const q = Object.assign({
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': `${o.id}/${scope}`, 'X-Amz-Date': t.amz,
    'X-Amz-Expires': String(o.ttl || 900), 'X-Amz-SignedHeaders': names.join(';')
  }, o.query || {});
  const qs = Object.keys(q).sort().map(k => `${enc(k)}=${enc(q[k])}`).join('&');
  const low = {}; Object.keys(hs).forEach(k => { low[k.toLowerCase()] = String(hs[k]).trim(); });
  const canon = [o.method, o.path, qs, names.map(n => `${n}:${low[n]}\n`).join(''), names.join(';'), 'UNSIGNED-PAYLOAD'].join('\n');
  const sts = ['AWS4-HMAC-SHA256', t.amz, scope, sha(canon)].join('\n');
  const sig = crypto.createHmac('sha256', sigKey(o.secret, t.day, region)).update(sts, 'utf8').digest('hex');
  return `https://${o.host}${o.path}?${qs}&X-Amz-Signature=${sig}`;
}

// lien d'envoi direct navigateur -> R2 (PUT), valable `ttl` s ; taille et type imposés par la signature
function presignPut(key, size, type, ttl, now) {
  const e = env();
  return presignRaw({ method: 'PUT', host: `${e.account}.r2.cloudflarestorage.com`, path: `/${e.bucket}/${enc(key, true)}`, id: e.id, secret: e.secret,
    headers: { 'content-length': size, 'content-type': type }, query: { 'X-Amz-Content-Sha256': 'UNSIGNED-PAYLOAD' }, ttl, now });
}

// en-tête Authorization SigV4 (requêtes faites par le serveur) ; testée contre l'exemple officiel AWS
function signHeaders(o) {
  const t = stamp(o.now), region = o.region || 'auto', scope = `${t.day}/${region}/s3/aws4_request`, ph = o.payloadHash || sha('');
  const hs = Object.assign({ host: o.host, 'x-amz-content-sha256': ph, 'x-amz-date': t.amz }, o.headers || {});
  const low = {}; Object.keys(hs).forEach(k => { low[k.toLowerCase()] = String(hs[k]).trim(); });
  const names = Object.keys(low).sort();
  const canon = [o.method, o.path, o.qs || '', names.map(n => `${n}:${low[n]}\n`).join(''), names.join(';'), ph].join('\n');
  const sts = ['AWS4-HMAC-SHA256', t.amz, scope, sha(canon)].join('\n');
  const sig = crypto.createHmac('sha256', sigKey(o.secret, t.day, region)).update(sts, 'utf8').digest('hex');
  const out = {}; Object.keys(hs).forEach(k => { if (k !== 'host') out[k] = hs[k]; });
  out.Authorization = `AWS4-HMAC-SHA256 Credential=${o.id}/${scope},SignedHeaders=${names.join(';')},Signature=${sig}`;
  return out;
}

// suppression d'un objet du bucket (absent = déjà supprimé)
async function del(key) {
  const e = env(), host = `${e.account}.r2.cloudflarestorage.com`, path = `/${e.bucket}/${enc(key, true)}`;
  const r = await fetch(`https://${host}${path}`, { method: 'DELETE', headers: signHeaders({ method: 'DELETE', host, path, id: e.id, secret: e.secret }) });
  return r.ok || r.status === 404;
}

module.exports = { env, ready, presignPut, presignRaw, signHeaders, del, _enc: enc };
