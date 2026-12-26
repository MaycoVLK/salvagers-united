// Logo d'une boutique pour les aperçus de lien (card.js). resvg ne lit pas le WebP, format de la plupart des logos (cu-img.js) :
// on le décode ici (libwebp en WebAssembly, dossier webp/) et on le rend en PNG. Renvoie une image « data: » ou null (→ initiale).
const zlib = require('zlib');
const MAX = 3 * 1024 * 1024;

const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) {
  const o = Buffer.alloc(12 + data.length); o.writeUInt32BE(data.length, 0); o.write(type, 4, 'latin1'); data.copy(o, 8);
  o.writeUInt32BE(crc(o.subarray(4, 8 + data.length)), 8 + data.length); return o;
}
// carré centré de S × S (moyenne de zone), puis PNG RVBA
function square(px, W, H, S) {
  const side = Math.min(W, H), x0 = (W - side) >> 1, y0 = (H - side) >> 1, raw = Buffer.alloc((S * 4 + 1) * S), k = side / S;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const xa = Math.floor(x * k), xb = Math.max(xa + 1, Math.floor((x + 1) * k)), ya = Math.floor(y * k), yb = Math.max(ya + 1, Math.floor((y + 1) * k));
    let r = 0, g = 0, b = 0, a = 0, n = 0;
    for (let v = ya; v < yb && v < side; v++) for (let u = xa; u < xb && u < side; u++) { const i = ((y0 + v) * W + x0 + u) * 4, q = px[i + 3]; r += px[i] * q; g += px[i + 1] * q; b += px[i + 2] * q; a += q; n++; }
    const o = y * (S * 4 + 1) + 1 + x * 4; if (a) { raw[o] = r / a; raw[o + 1] = g / a; raw[o + 2] = b / a; } raw[o + 3] = n ? a / n : 0;
  }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(S, 0); ih.writeUInt32BE(S, 4); ih[8] = 8; ih[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}
let dec = null;
async function fromWebp(buf) {
  if (!global.ImageData) global.ImageData = class { constructor(data, width, height) { this.data = data; this.width = width; this.height = height; } };
  dec = dec || require('./webp/webp_node_dec.js')({ wasmBinary: require('fs').readFileSync(require('path').join(__dirname, 'webp', 'webp_node_dec.wasm')) });
  const im = (await dec).decode(buf);
  return im && im.data && im.width ? square(im.data, im.width, im.height, 420) : null;
}

// seulement nos propres images : le serveur ne va jamais chercher une adresse choisie par un joueur
async function logoOf(url, origin) {
  try {
    const u = new URL(String(url || ''));
    if (u.origin !== origin || !u.pathname.startsWith('/storage/v1/object/public/')) return null;
    const r = await fetch(u.href, { redirect: 'error', signal: AbortSignal.timeout(4000) });
    if (!r.ok || +(r.headers.get('content-length') || 0) > MAX) return null;
    let b = Buffer.from(await r.arrayBuffer()); if (!b.length || b.length > MAX) return null;
    const head = b.toString('latin1', 0, 12);
    let type = b[0] === 0x89 ? 'png' : b[0] === 0xff && b[1] === 0xd8 ? 'jpeg' : head.startsWith('GIF8') ? 'gif' : null;
    if (head.startsWith('RIFF') && head.endsWith('WEBP')) { b = await fromWebp(b); type = 'png'; }
    return b && type ? `data:image/${type};base64,${b.toString('base64')}` : null;
  } catch (e) { return null; }
}
module.exports = { logoOf, fromWebp };
