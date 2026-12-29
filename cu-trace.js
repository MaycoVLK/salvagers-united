/* =====================================================================
   COURIERS UNITED · Du screenshot au contour (cu-zone.js) : une vue du dessus → la terre et ses lacs
   Tout se passe dans le navigateur, sur l'image que le joueur choisit. Aucune donnée du jeu, aucun service extérieur.
   Les couleurs sont regroupées en familles ; celles qui longent le bord de l'image sont l'eau (ou le vide), les autres la terre.
   Un clic du joueur dit « ici c'est de la terre » ou « ici c'est de l'eau » : sa famille change de camp.
     CUTrace.read(image) → T · CUTrace.cut(T, clics) → { land:[[u, v]…], lakes:[[[u, v]…]…] } ou null · CUTrace.at(T, u, v) → 1 terre, 0 eau
     u, v : fractions de la LARGEUR de l'image (u de 0 à 1, v de 0 à hauteur / largeur) · clics : [{ u, v, land }]
   ===================================================================== */
(function(){
'use strict';
var N = 560, K = 14;
function lab(r, g, b){ function f(c){ c /= 255; return c > .04045 ? Math.pow((c + .055) / 1.055, 2.4) : c / 12.92; } r = f(r); g = f(g); b = f(b); function h(t){ return t > .008856 ? Math.cbrt(t) : 7.787 * t + .1379; } var x = h((r * .4124 + g * .3576 + b * .1805) / .9505), y = h(r * .2126 + g * .7152 + b * .0722), z = h((r * .0193 + g * .1192 + b * .9505) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)]; }
function blur(a, W, H, r){ var t = new Float32Array(a.length), x, y, s, i, k = 2 * r + 1; for(y = 0; y < H; y++){ s = 0; for(i = -r; i <= r; i++) s += a[y * W + Math.max(0, Math.min(W - 1, i))]; for(x = 0; x < W; x++){ t[y * W + x] = s / k; s += a[y * W + Math.min(W - 1, x + r + 1)] - a[y * W + Math.max(0, x - r)]; } } for(x = 0; x < W; x++){ s = 0; for(i = -r; i <= r; i++) s += t[Math.max(0, Math.min(H - 1, i)) * W + x]; for(y = 0; y < H; y++){ a[y * W + x] = s / k; s += t[Math.min(H - 1, y + r + 1) * W + x] - t[Math.max(0, y - r) * W + x]; } } return a; }
function read(im){
  var W = N, H = Math.max(40, Math.round(N * im.naturalHeight / im.naturalWidth)), c = document.createElement('canvas'), g, d, n, L, A, B, i; c.width = W; c.height = H; g = c.getContext('2d', { willReadFrequently:true }); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, W, H); d = g.getImageData(0, 0, W, H).data; n = W * H; L = new Float32Array(n); A = new Float32Array(n); B = new Float32Array(n);
  for(i = 0; i < n; i++){ var q = lab(d[i * 4], d[i * 4 + 1], d[i * 4 + 2]); L[i] = q[0]; A[i] = q[1]; B[i] = q[2]; } [L, A, B].forEach(function(a){ blur(a, W, H, 1); });
  // familles de couleurs : la teinte compte plus que la lumière (les ombres du relief restent de la terre)
  for(i = 0; i < n; i++){ L[i] *= .62; A[i] *= 1.5; B[i] *= 1.5; } var C = [], s, j, k; C.push([L[n >> 1], A[n >> 1], B[n >> 1]]); var pts = []; for(i = 0; i < n; i += 23) pts.push(i);
  while(C.length < K){ var bd = -1, bi = 0; for(s = 0; s < pts.length; s++){ i = pts[s]; var m = 1e9; for(k = 0; k < C.length; k++) m = Math.min(m, dist(i, C[k])); m *= .5 + .5 * ((s * 7919) % 101) / 101; if(m > bd){ bd = m; bi = i; } } C.push([L[bi], A[bi], B[bi]]); }
  function dist(i, c){ var a = L[i] - c[0], b = A[i] - c[1], e = B[i] - c[2]; return a * a + b * b + e * e; }
  for(j = 0; j < 14; j++){ var S = C.map(function(){ return [0, 0, 0, 0]; }); for(s = 0; s < pts.length; s++){ i = pts[s]; var b0 = 0, m0 = 1e9; for(k = 0; k < K; k++){ var v = dist(i, C[k]); if(v < m0){ m0 = v; b0 = k; } } var o = S[b0]; o[0] += L[i]; o[1] += A[i]; o[2] += B[i]; o[3]++; } S.forEach(function(o, k){ if(o[3]) C[k] = [o[0] / o[3], o[1] / o[3], o[2] / o[3]]; }); }
  var F = new Uint8Array(n), all = new Float32Array(K), edge = new Float32Array(K), ne = 0, e = Math.round(W * .035); for(i = 0; i < n; i++){ var b1 = 0, m1 = 1e9; for(k = 0; k < K; k++){ var v1 = dist(i, C[k]); if(v1 < m1){ m1 = v1; b1 = k; } } F[i] = b1; all[b1]++; var x = i % W, y = (i - x) / W; if(x < e || y < e || x >= W - e || y >= H - e){ edge[b1]++; ne++; } }
  // au bord : l'eau. Les familles proches d'une couleur de bord le sont aussi
  var land = [], ref = C.map(function(c, k){ return { c:c, w:edge[k] / ne }; }).filter(function(q){ return q.w > .06; }); for(k = 0; k < K; k++){ var dm = Math.min.apply(0, ref.map(function(q){ return Math.sqrt((C[k][0] - q.c[0]) * (C[k][0] - q.c[0]) + (C[k][1] - q.c[1]) * (C[k][1] - q.c[1]) + (C[k][2] - q.c[2]) * (C[k][2] - q.c[2])); })); land[k] = edge[k] / Math.max(1, all[k]) > .22 || dm < 5 ? 0 : 1; }
  return { W:W, H:H, F:F, base:land, land:land.slice(), M:null };
}
function px(T, u, v){ var x = Math.max(0, Math.min(T.W - 1, Math.round(u * T.W))), y = Math.max(0, Math.min(T.H - 1, Math.round(v * T.W))); return y * T.W + x; }
function at(T, u, v){ return T.M ? T.M[px(T, u, v)] : 0; }
// composantes d'un seul tenant
function parts(M, W, H, val){ var id = new Int32Array(W * H), out = [], st = [], i; for(i = 0; i < W * H; i++) if(M[i] === val && !id[i]){ var n = out.length + 1, c = { n:n, a:0, edge:false }; id[i] = n; st.push(i); while(st.length){ var p = st.pop(), x = p % W, y = (p - x) / W; c.a++; if(!x || !y || x === W - 1 || y === H - 1) c.edge = true; if(x && M[p - 1] === val && !id[p - 1]){ id[p - 1] = n; st.push(p - 1); } if(x < W - 1 && M[p + 1] === val && !id[p + 1]){ id[p + 1] = n; st.push(p + 1); } if(y && M[p - W] === val && !id[p - W]){ id[p - W] = n; st.push(p - W); } if(y < H - 1 && M[p + W] === val && !id[p + W]){ id[p + W] = n; st.push(p + W); } } out.push(c); } return { id:id, l:out }; }
// tour d'une forme, en marchant sur les arêtes des pixels
function walk(id, n, W, H){ var s = -1, i; for(i = 0; i < W * H; i++) if(id[i] === n){ s = i; break; } if(s < 0) return []; function on(x, y){ return x >= 0 && y >= 0 && x < W && y < H && id[y * W + x] === n; } var x0 = s % W, y0 = (s - x0) / W, x = x0, y = y0, dx = 1, dy = 0, p = [], g = 0; do{ p.push([x, y]); x += dx; y += dy; var l, r; if(dx === 1){ l = on(x, y - 1); r = on(x, y); } else if(dx === -1){ l = on(x - 1, y); r = on(x - 1, y - 1); } else if(dy === 1){ l = on(x, y); r = on(x - 1, y); } else { l = on(x - 1, y - 1); r = on(x, y - 1); } var t; if(l){ t = dx; dx = dy; dy = -t; } else if(!r){ t = dx; dx = -dy; dy = t; } }while((x !== x0 || y !== y0) && ++g < 60000); return p; }
// on lisse, puis on ne garde que les points qui comptent (les plus petits triangles partent d'abord)
function lean(p, max){ var n = p.length, i, k; if(n < 8) return p; for(k = 0; k < 3; k++) p = p.map(function(q, i){ var a = p[(i + n - 1) % n], b = p[(i + 1) % n]; return [(a[0] + q[0] * 2 + b[0]) / 4, (a[1] + q[1] * 2 + b[1]) / 4]; }); if(n > 900){ var s = n / 900, o = []; for(i = 0; i < 900; i++) o.push(p[Math.floor(i * s)]); p = o; }
  function tri(i){ var m = p.length, a = p[(i + m - 1) % m], b = p[i], c = p[(i + 1) % m]; return Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); } while(p.length > 6){ var bi = 0, bv = 1e9; for(i = 0; i < p.length; i++){ var v = tri(i); if(v < bv){ bv = v; bi = i; } } if(p.length <= max && bv > 5) break; p.splice(bi, 1); } return p; }
// un contour simplifié peut se croiser : on retire le point fautif
function untie(p){ function o(a, b, c){ return (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); } for(var g = 0; g < 40; g++){ var bad = -1, n = p.length; for(var i = 0; i < n && bad < 0; i++) for(var j = i + 2; j < n; j++){ if(!i && j === n - 1) continue; var a = p[i], b = p[i + 1], c = p[j], e = p[(j + 1) % n]; if(o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0){ bad = i + 1; break; } } if(bad < 0 || n < 5) return p; p.splice(bad, 1); } return p; }
function cut(T, fix){
  var W = T.W, H = T.H, n = W * H, i, M = new Uint8Array(n); T.land = T.base.slice(); (fix || []).forEach(function(f){ var c = px(T, f.u, f.v), x = c % W, y = (c - x) / W, h = {}; for(var a = -3; a <= 3; a++) for(var b = -3; b <= 3; b++){ var X = x + a, Y = y + b; if(X >= 0 && Y >= 0 && X < W && Y < H){ var k = T.F[Y * W + X]; h[k] = (h[k] || 0) + 1; } } Object.keys(h).forEach(function(k){ if(h[k] >= 14) T.land[k] = f.land ? 1 : 0; }); });
  // majorité dans le voisinage : les cailloux et les reflets isolés disparaissent
  var S = new Float32Array(n); for(i = 0; i < n; i++) S[i] = T.land[T.F[i]]; blur(S, W, H, 2); blur(S, W, H, 2); for(i = 0; i < n; i++) M[i] = S[i] > .5 ? 1 : 0;
  var P = parts(M, W, H, 1), last = (fix || []).filter(function(f){ return f.land; }).pop(), pick = null; if(last) pick = P.l.filter(function(c){ return c.n === P.id[px(T, last.u, last.v)]; })[0]; if(!pick || pick.a < n * .002) pick = P.l.sort(function(a, b){ return b.a - a.a; })[0]; if(!pick || pick.a < n * .004){ T.M = M; return null; }
  // les trous de cette terre : des lacs s'ils sont assez grands, sinon on les rebouche
  var R = new Uint8Array(n); for(i = 0; i < n; i++) R[i] = P.id[i] === pick.n ? 1 : 0; var Q = parts(R, W, H, 0), lk = Q.l.filter(function(c){ return !c.edge && c.a > Math.max(40, pick.a * .0025); }).sort(function(a, b){ return b.a - a.a; }).slice(0, 12), keep = {}; lk.forEach(function(c){ keep[c.n] = 1; }); Q.l.forEach(function(c){ if(c.edge) keep[c.n] = 1; });
  var I = new Int32Array(n); for(i = 0; i < n; i++) if(!R[i] && !keep[Q.id[i]]) R[i] = 1; var E = {}; Q.l.forEach(function(c){ if(c.edge) E[c.n] = 1; }); for(i = 0; i < n; i++) I[i] = Q.id[i] && E[Q.id[i]] ? 0 : 1; T.M = R;
  function uv(p){ return p.map(function(q){ return [q[0] / W, q[1] / W]; }); } return { land:uv(untie(lean(walk(I, 1, W, H), 64))), lakes:lk.map(function(c){ return uv(untie(lean(walk(Q.id, c.n, W, H), 20))); }).filter(function(p){ return p.length > 3; }) };
}
window.CUTrace = { read:read, cut:cut, at:at };
})();
