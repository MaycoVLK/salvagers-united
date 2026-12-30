// Le relief d'un astre, calculé pour un coin de sol (voir api/relief.js et cu-terre.js).
// Une carte générale (bilinéaire, un point tous les 1,5 à 6 km) et 16 paysages répétés, qui y ajoutent le détail.
//   N = nombre de paysages sur un tour d'équateur. Jusqu'à 23,6° de latitude ils sont posés à plat, au-delà de 30° en projection
//   stéréographique vue du pôle (échelle K), et fondus entre les deux (sinus de la latitude de 0,4 à 0,5).
//   Chaque case tire son décalage d'un octet : 4 bits vers l'est, 4 bits vers le sud (microTech, « un » : le même octet dans les deux sens). Fondu entre cases : 6t^5 - 15t^4 + 10t^3.
//   Vérifié sur 10 000 emplacements connus de 26 astres : 0,3 à 1,5 m d'erreur médiane (Pyro I et microTech : 3 m).
// Les paquets de données sont privés (stockage R2, jamais dans le dépôt) ; on n'en lit que les morceaux utiles.
const zlib = require('zlib');
const TAU = Math.PI * 2, D = Math.PI / 180;
const s5 = t => t * t * t * (t * (6 * t - 15) + 10), cl = (x, a, b) => x < a ? a : x > b ? b : x;

// Un paquet = { astre(id) → A, motif(numéro) → Uint16Array T×T }. A = { R, W, H (cases), E, F (carte générale), h, b (altitude = valeur × h + b), N, K, un, mer (altitude de l'eau, ou null), t (numéros des 16 paysages), cases(j0, j1), elev(j0, j1) → lignes demandées }
const u16 = b => new Uint16Array(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
function garde(max) { const m = new Map(); return (k, f) => { let p = m.get(k); if (p) { m.delete(k); m.set(k, p); return p; } p = f(); m.set(k, p); p.catch(() => m.delete(k)); if (m.size > max) m.delete(m.keys().next().value); return p; }; }

// lire(début, longueur) → Promise<Buffer>
async function paquet(lire) {
  const t = (await lire(0, 4096)), v = t.toString('latin1', 0, 4), g = garde(40);
  if (v === 'CUR1') {   // Nyx I : un seul astre, brut
    const h = JSON.parse(t.toString('utf8', 4)), W = h.W, bande = garde(12);
    const A = { R: 1e6, W, H: h.H, E: W, F: h.H, h: 12000, b: -6000, N: 1496, K: 415.14, un: 0, mer: 0, t: [...Array(16).keys()],
      cases: (j0, j1) => bande('c' + j0 + '-' + j1, async () => { const n = (j1 - j0 + 1) * W, [s, o] = await Promise.all([lire(h.splat + j0 * W, n), lire(h.off + j0 * W, n)]); return { j0, s, o }; }),
      elev: (j0, j1) => bande('e' + j0 + '-' + j1, async () => ({ j0, e: u16(await lire(h.elev + j0 * W * 2, (j1 - j0 + 1) * W * 2)) })) };
    return { T: h.T, astre: id => id === h.w ? A : null, motif: i => g(i, async () => u16(await lire(h.tiles + i * h.T * h.T * 2, h.T * h.T * 2))) };
  }
  if (v !== 'CUR2') throw new Error('relief_pack');
  const h = JSON.parse((await lire(0, 32768)).toString('utf8', 4)), T = h.T, plans = garde(4), pret = {};
  const z8 = async z => zlib.inflateSync(await lire(z[0], z[1]));
  const z16 = async (z, w) => { const b = await z8(z), n = b.length / 2, o = new Uint16Array(n); for (let k = 0; k < n;) { let p = 0; for (let i = 0; i < w; i++, k++) o[k] = p = (p + b[k] + (b[k + n] << 8)) & 65535; } return o; };
  const tout = (id, a) => plans(id, async () => { const [e, s, o] = await Promise.all([z16(a.elev, a.E), z8(a.eco), a.off ? z8(a.off) : Buffer.alloc(a.W * a.H)]); return { j0: 0, e, s, o }; });
  return { T, motif: i => g(i, () => z16(h.tuiles[i], T)), astre: id => { const a = Object.prototype.hasOwnProperty.call(h.astres, id) && h.astres[id]; if (!a) return null; return pret[id] || (pret[id] = { ...a, F: a.E, cases: () => tout(id, a), elev: () => tout(id, a) }); } };
}

function create(P, A) {
  const { W, H, E, F, K, N: NT, R } = A, T = P.T, sec = A.mer == null, mer = A.mer || 0;

  // altitudes d'un carré : centre (la, lo), demi-côté m, n points par côté, nord en haut
  async function carre(la, lo, m, n) {
    const a = la * D, l = lo * D, sa = Math.sin(a), ca = Math.cos(a), sl = Math.sin(l), cl_ = Math.cos(l), N = n * n, U = new Float64Array(N), V = new Float64Array(N); let v0 = 1, v1 = 0;
    for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
      const x = (i / (n - 1) * 2 - 1) * m, y = (1 - j / (n - 1) * 2) * m, d = Math.hypot(x, y) / R, c = Math.cos(d), s = d > 1e-9 ? Math.sin(d) / d / R : 1 / R;
      const X = c * ca * cl_ - s * x * sl - s * y * sa * cl_, Y = c * ca * sl + s * x * cl_ - s * y * sa * sl, Z = c * sa + s * y * ca;
      let u = Math.atan2(Y, X) / TAU; if (u < 0) u += 1; const v = .5 - Math.asin(cl(Z, -1, 1)) / Math.PI; U[k] = u; V[k] = v; if (v < v0) v0 = v; if (v > v1) v1 = v;
    }
    const j0 = cl(Math.floor(v0 * H) - 1, 0, H - 1), j1 = cl(Math.floor(v1 * H) + 2, 0, H - 1), e0 = cl(Math.floor(v0 * F) - 1, 0, F - 1), e1 = cl(Math.floor(v1 * F) + 2, 0, F - 1), [b, be] = await Promise.all([A.cases(j0, j1), A.elev(e0, e1)]), vu = new Set();
    for (let k = 0; k < N; k++) { const i = Math.floor(U[k] * W), j = Math.floor(V[k] * H); for (let q = 0; q < 4; q++) vu.add(b.s[(cl(j + (q >> 1), j0, j1) - b.j0) * W + (i + (q & 1)) % W]); }
    const M = []; await Promise.all([...vu].map(async i => { M[i] = await P.motif(A.t[i]); }));
    const bil = (t, x, y) => { x = (x - Math.floor(x)) * T - .5; y = (y - Math.floor(y)) * T - .5; const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, q = T - 1, a0 = ((j + T) & q) * T, a1 = ((j + 1) & q) * T, i0 = (i + T) & q, i1 = (i + 1) & q; return (t[a0 + i0] * (1 - f) + t[a0 + i1] * f) * (1 - g) + (t[a1 + i0] * (1 - f) + t[a1 + i1] * f) * g; };
    const out = new Float32Array(N);
    for (let k = 0; k < N; k++) {
      const u = U[k], v = V[k], x = u * W, y = v * H, i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, wx = s5(f), wy = s5(g), lat = (.5 - v) * Math.PI, po = cl((Math.abs(Math.sin(lat)) - .4) / .1, 0, 1);
      const r = K * Math.tan((Math.PI / 2 - Math.abs(lat)) / 2), px = K + r * Math.cos(TAU * u), py = K + r * Math.sin(TAU * u), ex = u * NT, ey = v * NT / 2, X = u * E, Y = v * F, I = Math.floor(X), J = Math.floor(Y), fx = X - I, fy = Y - J, l0 = (cl(J, e0, e1) - be.j0) * E, l1 = (cl(J + 1, e0, e1) - be.j0) * E, i0 = I % E, i1 = (I + 1) % E; let det = 0;
      const mac = (be.e[l0 + i0] * (1 - fx) + be.e[l0 + i1] * fx) * (1 - fy) + (be.e[l1 + i0] * (1 - fx) + be.e[l1 + i1] * fx) * fy;
      for (let q = 0; q < 4; q++) {
        const c = q & 1, d = q >> 1, z = (cl(j + d, j0, j1) - b.j0) * W + (i + c) % W, o = b.o[z], ox = A.un ? o / 256 : (o & 15) / 16, oy = A.un ? ox : (o >> 4) / 16, t = M[b.s[z]], w = (c ? wx : 1 - wx) * (d ? wy : 1 - wy);
        if (w > 1e-6) det += w * ((po > 0 ? po * bil(t, px + ox, py + oy) : 0) + (po < 1 ? (1 - po) * bil(t, ex + ox, ey + oy) : 0));
      }
      out[k] = mac / 65535 * A.h + A.b + det / 65535 * 2000 - 1000 - mer;
    }
    return out;
  }

  // la terre la plus proche du point : l'île entière, ou un morceau de continent
  async function zone(la, lo) {
    if (sec) return { la, lo, h: 5000, land: 2, sec: 1 };   // pas d'eau sur cet astre
    const n = 220, m = 13000, h = await carre(la, lo, m, n), pas = 2 * m / (n - 1), c = (n - 1) / 2; let best = -1, bd = 1e9;
    for (let k = 0; k < h.length; k++) if (h[k] > 0) { const d = Math.hypot(k % n - c, Math.floor(k / n) - c); if (d < bd) { bd = d; best = k; } }
    if (best < 0 || bd * pas > 9000) return { la, lo, h: 5000, land: 0 };
    const vu = new Uint8Array(n * n), F = [best]; vu[best] = 1; let x0 = n, x1 = 0, y0 = n, y1 = 0;
    for (let a = 0; a < F.length; a++) { const k = F[a], i = k % n, j = (k - i) / n; if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j; for (const q of [i ? k - 1 : -1, i < n - 1 ? k + 1 : -1, k - n, k + n]) if (q >= 0 && q < n * n && !vu[q] && h[q] > 0) { vu[q] = 1; F.push(q); } }
    const pt = (x, y) => { const d = Math.hypot(x, y) / R, b = Math.atan2(x, y), p = la * D, q = Math.asin(Math.sin(p) * Math.cos(d) + Math.cos(p) * Math.sin(d) * Math.cos(b)), l = Math.atan2(Math.sin(b) * Math.sin(d) * Math.cos(p), Math.cos(d) - Math.sin(p) * Math.sin(q)); return { la: q / D, lo: ((lo + l / D + 540) % 360) - 180 }; };
    if (!x0 || !y0 || x1 === n - 1 || y1 === n - 1) { const e = bd * pas > 1500 ? pt((best % n - c) * pas, (c - Math.floor(best / n)) * pas) : { la, lo }; return { ...e, h: 5000, land: 2 }; }
    const e = pt(((x0 + x1) / 2 - c) * pas, (c - (y0 + y1) / 2) * pas); return { ...e, h: cl(Math.max(x1 - x0, y1 - y0) * pas * .5 * 1.32 + 120, 700, 12500), land: 1 };
  }
  return { carre, zone, R };
}

// altitudes → octets : base + pas de 1/8 m (1/4 m si le coin monte de plus de 4 km), différence avec le voisin de gauche (se compresse trois fois mieux)
function pack(h, n, sec) { let a = 1e9, z = -1e9; for (let k = 0; k < h.length; k++) { if (h[k] < a) a = h[k]; if (h[k] > z) z = h[k]; } const b = Math.floor(sec ? a : Math.max(a, -90)), u = z - b > 4000 ? 4 : 8, o = new Int16Array(h.length); for (let j = 0, k = 0; j < n; j++) { let p = 0; for (let i = 0; i < n; i++, k++) { const v = Math.round((Math.max(h[k], b) - b) * u); o[k] = v - p; p = v; } } return { b, u, d: Buffer.from(o.buffer) }; }
module.exports = { paquet, create, pack };
