// Le relief d'un astre, calculé pour un coin de sol (voir api/relief.js et cu-terre.js).
// La carte générale donne une altitude tous les 1,5 km ; 16 paysages répétés (4,2 km de côté) y ajoutent le détail.
//   Jusqu'à 23,6° de latitude les paysages sont posés à plat (1 496 tours d'équateur), au-delà de 30° en projection
//   stéréographique vue du pôle (K = 415,14), et fondus entre les deux (sinus de la latitude de 0,4 à 0,5).
//   Chaque case tire son décalage d'un octet : 4 bits vers l'est, 4 bits vers le sud. Fondu entre cases : 6t^5 - 15t^4 + 10t^3.
//   Vérifié sur 1 400 emplacements connus : 0,6 m d'erreur médiane au-delà de 31,5°, 2 m près de l'équateur.
// Le paquet de données est privé (stockage R2, jamais dans le dépôt) ; on n'en lit que les morceaux utiles.
const W = 4096, H = 2048, F0 = 4096 / 1496, K = 415.14, TAU = Math.PI * 2, D = Math.PI / 180;
const s5 = t => t * t * t * (t * (6 * t - 15) + 10), cl = (x, a, b) => x < a ? a : x > b ? b : x;

// lire(début, longueur) → Promise<Buffer>
function create(lire) {
  let head = null; const tiles = new Map(), rows = new Map();
  const u16 = b => new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
  async function entete() { if (!head) { const b = await lire(0, 4096); if (b.toString('latin1', 0, 4) !== 'CUR1') throw new Error('relief_pack'); head = JSON.parse(b.toString('utf8', 4)); } return head; }
  async function bande(j0, j1) {
    const k = j0 + '-' + j1; if (rows.has(k)) return rows.get(k); const h = await entete(), n = (j1 - j0 + 1) * W;
    const [e, s, o] = await Promise.all([lire(h.elev + j0 * W * 2, n * 2), lire(h.splat + j0 * W, n), lire(h.off + j0 * W, n)]);
    const r = { j0, e: u16(e), s, o }; if (rows.size > 12) rows.delete(rows.keys().next().value); rows.set(k, r); return r;
  }
  function motif(i) { if (!tiles.has(i)) { const p = entete().then(h => lire(h.tiles + i * h.T * h.T * 2, h.T * h.T * 2)).then(u16); p.catch(() => tiles.delete(i)); tiles.set(i, p); } return tiles.get(i); }

  // altitudes d'un carré : centre (la, lo), demi-côté m, n points par côté, nord en haut
  async function carre(la, lo, m, n, R) {
    const a = la * D, l = lo * D, sa = Math.sin(a), ca = Math.cos(a), sl = Math.sin(l), cl_ = Math.cos(l), N = n * n, U = new Float64Array(N), V = new Float64Array(N); let v0 = 1, v1 = 0;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      const x = (i / (n - 1) * 2 - 1) * m, y = (1 - j / (n - 1) * 2) * m, d = Math.hypot(x, y) / R, c = Math.cos(d), s = d > 1e-9 ? Math.sin(d) / d / R : 1 / R;
      const X = c * ca * cl_ - s * x * sl - s * y * sa * cl_, Y = c * ca * sl + s * x * cl_ - s * y * sa * sl, Z = c * sa + s * y * ca;
      let u = Math.atan2(Y, X) / TAU; if (u < 0) u += 1; const v = .5 - Math.asin(cl(Z, -1, 1)) / Math.PI; U[k] = u; V[k] = v; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const j0 = cl(Math.floor(v0 * H) - 1, 0, H - 1), j1 = cl(Math.floor(v1 * H) + 2, 0, H - 1), b = await bande(j0, j1), vu = new Set();
    for (let k = 0; k < N; k++) { const i = Math.floor(U[k] * W), j = Math.floor(V[k] * H); for (let q = 0; q < 4; q++) vu.add(b.s[(cl(j + (q >> 1), j0, j1) - j0) * W + (i + (q & 1)) % W]); }
    const h = await entete(), T = h.T, M = []; await Promise.all([...vu].map(async i => { M[i] = await motif(i); }));
    const bil = (t, x, y) => { x = (x - Math.floor(x)) * T - .5; y = (y - Math.floor(y)) * T - .5; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, q = T - 1, a0 = ((j + T) & q) * T, a1 = ((j + 1) & q) * T, i0 = (i + T) & q, i1 = (i + 1) & q; return (t[a0 + i0] * (1 - f) + t[a0 + i1] * f) * (1 - g) + (t[a1 + i0] * (1 - f) + t[a1 + i1] * f) * g; };
    const out = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      const u = U[k], v = V[k], x = u * W, y = v * H, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, wx = s5(f), wy = s5(g), lat = (.5 - v) * Math.PI, po = cl((Math.abs(Math.sin(lat)) - .4) / .1, 0, 1);
      const r = K * Math.tan((Math.PI / 2 - Math.abs(lat)) / 2), px = K + r * Math.cos(TAU * u), py = K + r * Math.sin(TAU * u), ex = x / F0, ey = y / F0; let mac = 0, det = 0;
      for (let q = 0; q < 4; q++) {
        const c = q & 1, d = q >> 1, z = (cl(j + d, j0, j1) - j0) * W + (i + c) % W, o = b.o[z], ox = (o & 15) / 16, oy = (o >> 4) / 16, t = M[b.s[z]], w = (c ? wx : 1 - wx) * (d ? wy : 1 - wy);
        mac += (c ? f : 1 - f) * (d ? g : 1 - g) * b.e[z]; if (w > 1e-6) det += w * ((po > 0 ? po * bil(t, px + ox, py + oy) : 0) + (po < 1 ? (1 - po) * bil(t, ex + ox, ey + oy) : 0));
      }
      out[k] = mac / 65535 * 12000 - 6000 + det / 65535 * 2000 - 1000;
    }
    return out;
  }

  // la terre la plus proche du point : l'île entière, ou un morceau de continent
  async function zone(la, lo, R) {
    const n = 220, m = 13000, h = await carre(la, lo, m, n, R), pas = 2 * m / (n - 1), c = (n - 1) / 2; let best = -1, bd = 1e9;
    for (let k = 0; k < h.length; k++) if (h[k] > 0) { const d = Math.hypot(k % n - c, Math.floor(k / n) - c); if (d < bd) { bd = d; best = k; } }
    if (best < 0 || bd * pas > 9000) return { la, lo, h: 5000, land: 0 };
    const vu = new Uint8Array(n * n), F = [best]; vu[best] = 1; let x0 = n, x1 = 0, y0 = n, y1 = 0;
    for (let a = 0; a < F.length; a++) { const k = F[a], i = k % n, j = (k - i) / n; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; for (const q of [i ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (q >= 0 && q < n * n && !vu[q] && h[q] > 0) { vu[q] = 1; F.push(q); } }
    const pt = (x, y) => { const d = Math.hypot(x, y) / R, b = Math.atan2(x, y), p = la * D, q = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b)), l = Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(q)); return { la: q / D, lo: ((lo + l / D + 540) % 360) - 180 }; };
    if (!x0 || !y0 || x1 === n - 1 || y1 === n - 1) { const e = bd * pas > 1500 ? pt((best % n - c) * pas, (c - Math.floor(best / n)) * pas) : { la, lo }; return { ...e, h: 5000, land: 2 }; }
    const e = pt(((x0 + x1) / 2 - c) * pas, (c - (y0 + y1) / 2) * pas); return { ...e, h: cl(Math.max(x1 - x0, y1 - y0) * pas * .5 * 1.32 + 120, 700, 12500), land: 1 };
  }
  return { carre, zone };
}

// altitudes → octets : base + pas de 1/8 m (1/4 m si le coin monte de plus de 4 km), différence avec le voisin de gauche (se compresse trois fois mieux)
function pack(h, n) { let a = 1e9, z = -1e9; for (let k = 0; k < h.length; k++) { if (h[k] < a) a = h[k]; if (h[k] > z) z = h[k]; } const b = Math.floor(Math.max(a, -90)), u = z - b > 4000 ? 4 : 8, o = new Int16Array(h.length); for (let j = 0, k = 0; j < n; j++) { let p = 0; for (let i = 0; i < n; i++, k++) { const v = Math.round((Math.max(h[k], b) - b) * u); o[k] = v - p; p = v; } } return { b, u, d: Buffer.from(o.buffer) }; }
module.exports = { create, pack };
