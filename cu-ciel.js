/* =====================================================================
   COURIERS UNITED · Changer de planète sur la Map (prototype validé le 30/12/2026)
   On recule, tout le 'verse apparaît, on fonce vers un autre astre. Rangement : un système par ligne, dans l'ordre des portails (Nyx, Pyro, Stanton) ;
   les planètes de l'étoile vers l'extérieur ; les lunes sous leur planète. ArcCorp, Crusader et Pyro V servent de repères : on ne s'y pose pas.
   Une seule caméra du début à la fin ; à l'arrivée, la main passe au globe de cu-terre.js, posé exactement au même endroit.
     CUCiel.create({ terre, ov, L(), n(id) → nombre de lieux, ok(id) → on peut y aller ?, depart(id) : l'astre change, fini(id), etat(ouvert) }) → null sans WebGL 2
       .el (à poser dans .pm-st) · .open(id, clavier) · .close() · .go(id) · .vers(id) → Promise : glisse d'un astre à l'autre · .on() · .busy() · .paint()
   Images : relief/<astre>.webp (de près) et relief/atlas.webp (toutes les vignettes), tirées du même calcul que les îles.
   ===================================================================== */
(function(){
'use strict';
var w = window, d = document, PI = Math.PI, D = PI / 180, F = 1 / Math.tan(19 * D);
var RM = matchMedia('(prefers-reduced-motion: reduce)').matches, petit = Math.min(innerWidth, innerHeight) < 600;
function mix(a, b, t){ return a + (b - a) * t; } function cl(x, a, b){ return Math.min(b, Math.max(a, x)); } function ez(t){ return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; } function sm(a, b, x){ x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;' }[c]; }); }
var SYS = [['Nyx', [['nyxi']]], ['Pyro', [['pyroi'], ['monox'], ['bloom'], ['pyrov', 'ignis', 'vatra', 'adir', 'pyroiv', 'fairo', 'fuego', 'vuur'], ['terminus']]], ['Stanton', [['hurston', 'arial', 'aberdeen', 'magda', 'ita'], ['crusader', 'cellin', 'daymar', 'yela'], ['arccorp', 'lyria', 'wala'], ['microtech', 'calliope', 'clio', 'euterpe']]]];
var GAZ = { crusader:1, pyrov:1 }, VILLE = { arccorp:1 };
// l'ordre des vignettes dans relief/atlas.webp : 4 par ligne, 256 × 128 chacune
var ATLAS = ['nyxi', 'pyroi', 'monox', 'bloom', 'pyroiv', 'ignis', 'vatra', 'adir', 'fairo', 'fuego', 'vuur', 'terminus', 'hurston', 'arial', 'aberdeen', 'magda', 'ita', 'cellin', 'daymar', 'yela', 'lyria', 'wala', 'microtech', 'calliope', 'clio', 'euterpe'], AL = Math.ceil(ATLAS.length / 4);
var TX = { fr:{ q:'Où <span>vas-tu</span> ?', x:'Fermer', n:'{n} lieu(x)' }, en:{ q:'Where <span>to</span>?', x:'Close', n:'{n} place(s)' } };
var PIN = '<svg viewBox="0 0 24 24" class="og-g" aria-hidden="true"><path d="M12 21s7-6.500 7-12a7 7 0 1 0-14 0c0 5.500 7 12 7 12z"/></svg>';
function parent(id){ var r = null; SYS.forEach(function(s){ s[1].forEach(function(f){ if(f.indexOf(id) > 0) r = f[0]; }); }); return r; }

function create(o){
  var cv = d.createElement('canvas'), gl = cv.getContext('webgl2', { antialias:true, alpha:false, powerPreference:o.ov ? 'low-power' : 'high-performance' }); if(!gl) return null;
  var B = [], by = {}, el = d.createElement('div'); el.className = 'tr-ciel off'; el.innerHTML = '<div class="tc-sc"><div class="tc-in"></div></div><b class="cd tc-q"></b><button type="button" class="btn s tr-b tc-x"><svg viewBox="0 0 24 24" class="og-g" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>'; el.insertBefore(cv, el.firstChild); cv.setAttribute('aria-hidden', 'true');
  var box = el.querySelector('.tc-sc'), dans = box.firstChild, bx = el.querySelector('.tc-x');
  SYS.forEach(function(s){ s[1].forEach(function(f){ f.forEach(function(id, k){ var a = w.CUWorlds.get(id); if(!a) return; var b = { id:id, n:a.n, s:s[0], k:k, R:a.r, seed:a.seed * 7.31 % 50, lo:a.seed * 73 % 360, la:k ? 8 : 12, at:ATLAS.indexOf(id), x:0, y:0, r:10, h:0 }; B.push(b); by[id] = b; }); }); });

  /* ---------- dessin ---------- */
  function prog(v, f){ var p = gl.createProgram(), u = {}; [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]].forEach(function(q){ var s = gl.createShader(q[0]); gl.shaderSource(s, '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n' + q[1]); gl.compileShader(s); if(!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }); gl.linkProgram(p); for(var i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++){ var n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); } return { p:p, u:u }; }
  var FS = 'in float o;in vec3 c;out vec4 f;uniform vec4 te;void main(){vec3 k=mix(c,te.rgb*(c.r*.35+c.g*.5+c.b*.15)*1.15,te.a);f=vec4(k,o*smoothstep(.5,.32,length(gl_PointCoord-.5)));}';
  // un astre : points de Fibonacci calculés sur place, mêmes tailles et même lumière que le globe de cu-terre.js ; sans image, un relief tiré d'un bruit propre à chacun
  var pA = prog('uniform float n,R,Rp,d,seed,gaz,ville,img,al,dpr,gros,vif;uniform vec2 ce,V;uniform vec4 re;uniform vec3 X,Y,Z,ac;uniform sampler2D G;out float o;out vec3 c;\n' +
    'float ha(vec3 p){p=fract(p*.3183099+vec3(.71,.113,.419));p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}\n' +
    'float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ha(i),ha(i+vec3(1,0,0)),f.x),mix(ha(i+vec3(0,1,0)),ha(i+vec3(1,1,0)),f.x),f.y),mix(mix(ha(i+vec3(0,0,1)),ha(i+vec3(1,0,1)),f.x),mix(ha(i+vec3(0,1,1)),ha(i+vec3(1,1,1)),f.x),f.y),f.z);}\n' +
    'void main(){uint i=uint(gl_VertexID);float z=1.-2.*(float(i)+.5)/n,s=sqrt(max(0.,1.-z*z)),u=float(i*1640531527u)/4294967296.,a=u*6.2831853;vec3 q=vec3(cos(a)*s,sin(a)*s,z);float h;\n' +
    'if(img>.5){h=textureLod(G,re.xy+re.zw*vec2(clamp(u,.002,.998),clamp(.5-asin(z)/3.14159265,.004,.996)),0.).r;}\n' +
    'else if(gaz>.5){float b=z*9.+vn(q*2.6+seed)*1.5;h=clamp(.5+.32*sin(b*2.)+.2*sin(b*5.+seed)+.12*(vn(vec3(q.xy*7.,z*30.)+seed)-.5),.17,1.);}\n' +
    'else{vec3 k=q+seed;k+=(vec3(vn(k*2.1+7.),vn(k*2.1+31.),vn(k*2.1+53.))-.5)*.85;float b=vn(k*1.6)*.6+vn(k*3.4+4.)*.4,r=1.-abs(2.*vn(k*5.3+4.)-1.),e=1.-abs(2.*vn(k*11.+9.)-1.);h=b*.95+r*r*r*.3+e*e*.2+vn(k*23.)*.16-.4;if(ville>.5)h=mix(.24,1.,step(.62,vn(k*11.))*step(.4,vn(k*3.)));h=clamp(h,.0,1.)*.83+.17;}\n' +
    'bool ter=h>.155;if(!ter&&(i&3u)!=0u){gl_Position=vec4(9.);return;}\n' +
    'vec3 v=vec3(dot(q,X),dot(q,Y),dot(q,Z))*(1.+max(h-.15,0.)*.035);float zz=dot(q,Z);if(zz<1./d-.03){gl_Position=vec4(9.);return;}\n' +
    'vec2 px=ce+v.xy*vec2(1.,-1.)*R*sqrt(d*d-1.)/(d-v.z);gl_Position=vec4(px/V*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);float di=distance(vec3(0.,0.,d),v),pas=R*sqrt(12.566/n);\n' +
    'gl_PointSize=gros>0.?clamp((ter?2.5+h*1.6:1.3)*dpr*gros*2.1/pow(di,.75),1.,9.*dpr*gros)*R/Rp:max(1.1,(ter?pas*(.78+h*.5):pas*.42)*dpr);\n' +
    'float jour=smoothstep(-.5,.9,dot(vec3(dot(q,X),dot(q,Y),zz),normalize(vec3(-.8,.4,.5))));c=ter?mix(vec3(.62,.6,.57),vec3(1.,.97,.92),smoothstep(.3,1.,h))*(.3+.95*jour):vec3(.36,.42,.5)*(.4+.6*jour);c=mix(c,ac*(.35+.9*jour),vif);\n' +
    'o=(ter?.95:.42)*al*smoothstep(-.02,.25,dot(q,normalize(d*Z-q)));}', FS);
  var pP = prog('layout(location=0)in vec4 a;layout(location=1)in vec2 b;uniform vec2 V,c0,m;uniform float z,al,dpr,t,sy;uniform vec3 k;out float o;out vec3 c;void main(){vec2 p=(a.xy-vec2(0.,sy*b.y)-c0)*mix(1.,z,b.y)+m;gl_Position=vec4(p/V*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);gl_PointSize=a.z*dpr*mix(1.,min(z,3.),b.y);o=al*b.x*(.72+.28*sin(t*1.7+a.w*40.));c=k;}', FS);
  function nuee(l, v){ v = v || { a:gl.createVertexArray(), b:gl.createBuffer() }; gl.bindVertexArray(v.a); gl.bindBuffer(gl.ARRAY_BUFFER, v.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l.length ? l : [0, 0, 0, 0, 0, 0]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16); v.n = l.length / 6; return v; }
  function image0(src, net){ var t = gl.createTexture(), r = { t:t, ok:false }, i = new Image(); i.onload = function(){ gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, i); [[gl.TEXTURE_MIN_FILTER, net], [gl.TEXTURE_MAG_FILTER, net], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(function(q){ gl.texParameteri(gl.TEXTURE_2D, q[0], q[1]); }); r.ok = true; }; i.src = src; return r; }
  var vide = gl.createVertexArray(), atlas = null, grand = {}, gris = null, or = null, fond = null, rond = nuee(Array.from({ length:40 }, function(_, i){ var a = i / 40 * 2 * PI; return [Math.cos(a), Math.sin(a), 2.6, i / 40, 1, 1]; }).flat());
  function pres(id){ var b = by[id]; if(b.at < 0 || grand[id]) return; var k = Object.keys(grand); if(k.length > 5){ gl.deleteTexture(grand[k[0]].t); delete grand[k[0]]; } grand[id] = image0('/relief/' + id + '.webp', gl.NEAREST); }

  /* ---------- rangement ---------- */
  var W = 1, H = 1, dpr = 1, haut = 0, lang = '';
  function hasard(){ var s = 7; return function(){ return (s = s * 16807 % 2147483647) / 2147483647; }; }
  function nom(b, x, y, l, h, c){ var n = o.n(b.id), ok = o.ok(b.id), t = TX[lang]; return '<' + (ok ? 'button type="button" data-a="' + b.id + '"' : 'span') + ' class="tc-a ' + (b.k ? 'is-lu' : 'is-pl') + c + '" style="left:' + x.toFixed(1) + 'px;top:' + y.toFixed(1) + 'px;width:' + l.toFixed(1) + 'px;height:' + h.toFixed(1) + 'px"><span>' + esc(b.n) + (n ? '<em title="' + esc(t.n.replace('{n}', n).replace(/\((s|x)\)/g, n > 1 ? '$1' : '')) + '">' + PIN + n + '</em>' : '') + '</span></' + (ok ? 'button' : 'span') + '>'; }
  function range(){
    W = el.clientWidth || 1; H = el.clientHeight || 1; dpr = Math.min(devicePixelRatio || 1, o.ov ? 1 : petit ? 2 : 1.75, Math.max(o.ov ? .7 : 1, Math.sqrt((o.ov ? 1.6e6 : 3.6e6) / (W * H)))); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); lang = o.L(); el.querySelector('.tc-q').innerHTML = TX[lang].q; bx.setAttribute('aria-label', TX[lang].x);
    var g = [], a = [], tel = W < 760, rnd = hasard(), h = '', e = [], y;
    function ray(b, k){ return b.r = (b.k ? .62 : 1) * k * 42 * Math.pow(b.R / 7.6e6, .24); }
    function cercle(l, cx, cy, r, n, s, al, q0, q1){ for(var i = 0; i < n; i++){ var u = mix(q0, q1, i / n) * 2 * PI; l.push(cx + Math.cos(u) * r, cy + Math.sin(u) * r, s, i / n, al, 1); } }
    function soleil(x, y, r, n){ for(var i = 0; i < n; i++){ var u = rnd() * 2 * PI, q = Math.sqrt(rnd()) * r; a.push(x + Math.cos(u) * q, y + Math.sin(u) * q, 2.2, rnd(), .9 * (1 - q / r * .7), 1); } }
    if(!tel){
      var t0 = cl(H * .13, 78, 124), LH = (H - t0 - 14) / 3, k = cl(Math.min(LH / 212, W / 1060), .66, 2.1), tk = cl(k, 1, 1.5), x0 = cl(W * .17, 170, 300), x1 = W - cl(W * .03, 20, 60); el.style.setProperty('--tk', tk.toFixed(2));
      SYS.forEach(function(s, j){
        var y0 = t0 + j * LH, cy = y0 + LH * .34, mw = Math.max(58, 64 * k), fs = s[1], ws = fs.map(function(f){ return Math.max(124 * k, (f.length - 1) * mw); }), som = ws.reduce(function(p, q){ return p + q; }, 0), dispo = x1 - x0, z = Math.min(1, dispo / som), gap = Math.max(0, Math.min(230 * k, (dispo - som * z) / Math.max(1, fs.length - 1))), x = x0, sx = cl(W * .02, 14, 40) + 34 * k;
        soleil(sx, cy, 21 * k, 260); cercle(a, sx, cy, 27 * k, 44, 2.4, .7, 0, 1); if(j < 2) for(y = cy + 36 * k; y < cy + LH - 36 * k; y += 7) a.push(sx, y, 2.6, (y % 60) / 60, .6, 1); h += '<h3 class="cd" style="left:' + (sx + 38 * k).toFixed(0) + 'px;top:' + cy.toFixed(0) + 'px">' + s[0] + '</h3>';
        fs.forEach(function(f, i){ var l = ws[i] * z, cx = x + l / 2, b = by[f[0]], ro = cx - sx, am = Math.asin(Math.min(1, LH * .5 / ro)), bw = Math.max(112 * k, 2 * b.r + 16), m2 = mw * z; ray(b, k); b.x = cx; b.y = cy; cercle(g, sx, cy, ro, Math.round(2 * am * ro / 8), 2.2, .42, -am / 2 / PI, am / 2 / PI); h += nom(b, cx - bw / 2, cy - b.r - 8, bw, 2 * b.r + 14 + 26 * tk, '');
          f.slice(1).forEach(function(id, q, t){ var c = by[id]; ray(c, k); c.x = cx + (q - (t.length - 1) / 2) * m2; c.y = Math.min(cy + 42 * k + 34 * tk + 16 * k, y0 + LH - 14 - 20 * tk); h += nom(c, c.x - m2 / 2, c.y - 20 * tk, m2, 20 * tk + c.r + 8 + 18 * tk, ''); }); x += l + gap; });
      }); haut = H;
    } else {
      y = 84; SYS.forEach(function(s, j){ var sx = 34, y0 = y + 22, q; soleil(sx, y0, 13, 170); h += '<h3 class="cd" style="left:64px;top:' + y0 + 'px">' + s[0] + '</h3>'; y += 58;
        s[1].forEach(function(f){ var b = by[f[0]], n = f.length - 1, cw = (W - 124) / 2; ray(b, .95); b.x = 62; b.y = y + 34; h += nom(b, 8, y, W - 16, 68, ' is-te'); f.slice(1).forEach(function(id, i){ var c = by[id]; ray(c, .95); c.x = 128 + (i % 2) * cw; c.y = y + 88 + (i >> 1) * 46; h += nom(c, c.x - 20, c.y - 23, cw, 46, ' is-te'); }); y += 62 + Math.ceil(n / 2) * 46 + (n ? 22 : 14); });
        if(j < 2) for(q = y0 + 22; q < y; q += 7) a.push(sx - 22, q, 2.2, (q % 60) / 60, .4, 1); y += 18; }); haut = y + 24;
    }
    for(var i = 0; i < (petit || o.ov ? 160 : 420); i++) e.push(rnd() * W, rnd() * H, 1 + rnd() * 1.3, rnd(), .15 + rnd() * .5, 0);
    gris = nuee(g, gris); or = nuee(a, or); fond = nuee(e, fond); dans.style.height = haut + 'px'; dans.innerHTML = h; marque();
  }
  function marque(){ [].forEach.call(dans.querySelectorAll('[data-a]'), function(x){ if(x.getAttribute('data-a') === ici) x.setAttribute('aria-current', 'true'); else x.removeAttribute('aria-current'); }); }

  /* ---------- caméra : m = 0 vue des systèmes, 1 sur l'astre ---------- */
  var m = 1, ici = 'nyxi', ouvert = false, anim = null, vu = 0, actif = false, raf = 0, der = 0, ton = null, R0 = [1, 3.3, 0, 0];
  function etat(n){
    var off = box.scrollTop, C = [W / 2, H / 2], P0 = [R0[2], R0[3]], zf = function(id){ return R0[0] / by[id].r; }, sl = function(id){ return [by[id].x, by[id].y - off]; }, k, e, z, a, b;
    if(anim){ k = cl((n - anim.t) / anim.ms, 0, 1); if(anim.v){ a = sl(anim.de); b = sl(ici); e = ez(k); var la = Math.log(zf(anim.de)), lb = Math.log(zf(ici)); z = Math.exp(mix(la, lb, e) - Math.max(0, Math.min(la, lb) * .72) * Math.pow(Math.sin(PI * k), 1.5)); m = 1; a = [mix(a[0], b[0], e), mix(a[1], b[1], e)]; if(k >= 1) fini0(); return { c:a, z:z, m:P0 }; } m = mix(anim.a, anim.b, ez(k)); if(k >= 1) fini0(); }
    var s = sl(ici); z = Math.exp(Math.log(zf(ici)) * m); var mm = [mix(C[0], P0[0], m), mix(C[1], P0[1], m)]; return { c:[s[0] - (1 - m) * (s[0] - C[0]) / z, s[1] - (1 - m) * (s[1] - C[1]) / z], z:z, m:mm };
  }
  function fini0(){ var f = anim && anim.f; anim = null; if(f) f(); }
  function va(b, ms, f){ anim = { a:m, b:b, ms:RM ? 1 : ms, t:performance.now(), f:f }; }
  function astre(b, n, c, R, al, big){
    if(al < .01 || c[0] < -R * 1.2 || c[0] > W + R * 1.2 || c[1] < -R * 1.2 || c[1] > H + R * 1.2) return; var u = pA.u, a = Math.cos(b.la * D), s = Math.sin(b.la * D), x = Math.cos(b.lo * D), y = Math.sin(b.lo * D), g = grand[b.id], t = big && g && g.ok ? g : atlas && atlas.ok && b.at >= 0 ? atlas : null;
    gl.uniform1f(u.n, n); gl.uniform1f(u.R, R); gl.uniform1f(u.Rp, R0[0]); gl.uniform1f(u.d, R0[1]); gl.uniform1f(u.seed, b.seed); gl.uniform1f(u.gaz, GAZ[b.id] ? 1 : 0); gl.uniform1f(u.ville, VILLE[b.id] ? 1 : 0); gl.uniform1f(u.img, t ? 1 : 0); gl.uniform1f(u.al, al * (o.ok(b.id) ? 1 : .62)); gl.uniform1f(u.gros, big ? (petit || o.ov ? 1.35 : 1) * Math.min(1.3, H / 760) : 0); gl.uniform1f(u.vif, b.h * .9); gl.uniform2f(u.ce, c[0], c[1]);
    if(t){ gl.bindTexture(gl.TEXTURE_2D, t.t); if(t === atlas) gl.uniform4f(u.re, (b.at % 4) / 4, Math.floor(b.at / 4) / AL, 1 / 4, 1 / AL); else gl.uniform4f(u.re, 0, 0, 1, 1); }
    gl.uniform3f(u.Z, a * x, a * y, s); gl.uniform3f(u.X, -y, x, 0); gl.uniform3f(u.Y, -s * x, -s * y, a); gl.drawArrays(gl.POINTS, 0, n);
  }
  function points(v, k, al, c, z, mm, sy, q, T){ var u = pP.u; gl.useProgram(pP.p); gl.uniform4fv(u.te, ton.TE); gl.uniform2f(u.V, W, H); gl.uniform2f(u.c0, c[0], c[1]); gl.uniform2f(u.m, mm[0], mm[1]); gl.uniform1f(u.z, z); gl.uniform1f(u.al, al); gl.uniform1f(u.dpr, dpr * (q || 1)); gl.uniform1f(u.t, T); gl.uniform1f(u.sy, sy); gl.uniform3fv(u.k, k); gl.bindVertexArray(v.a); gl.drawArrays(gl.POINTS, 0, v.n); }
  function image(n){
    raf = 0; if(!actif || !cv.isConnected || gl.isContextLost()) return; raf = requestAnimationFrame(image); if(d.hidden || o.ov && n - der < (anim ? 31 : 80)) return; var dt = Math.min(100, n - der), T = RM ? 0 : n / 1000, E, sy = box.scrollTop; der = n;
    if(el.clientWidth !== W || el.clientHeight !== H){ if(!el.clientWidth) return; range(); } R0 = o.terre.rayon(anim || ouvert ? 3.3 : 0); E = etat(n); if(!actif) return;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(ton.FT[0], ton.FT[1], ton.FT[2], 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    points(fond, [.75, .78, .85], .8, [W / 2, H / 2], E.z, [W / 2, H / 2], sy, 1, T); var la = 1 - sm(1.6, 5, E.z); points(gris, [.62, .64, .68], la, E.c, E.z, E.m, sy, 1, T); points(or, ton.AC, la, E.c, E.z, E.m, sy, 1, T);
    gl.useProgram(pA.p); gl.uniform4fv(pA.u.te, ton.TE); gl.uniform3fv(pA.u.ac, ton.AC); gl.uniform2f(pA.u.V, W, H); gl.uniform1f(pA.u.dpr, dpr); gl.activeTexture(gl.TEXTURE0); gl.uniform1i(pA.u.G, 0); gl.bindVertexArray(vide);
    B.forEach(function(b){ b.h += ((b.id === vu && ouvert && !anim ? 1 : 0) - b.h) * Math.min(1, dt * .012); if(!RM) b.lo -= dt * (ouvert || anim ? .006 : .0021); var R = b.r * E.z * (1 + b.h * .13), c = [(b.x - E.c[0]) * E.z + E.m[0], (b.y - sy - E.c[1]) * E.z + E.m[1]], g = sm(95, 210, R); astre(b, Math.round(12.566 * b.r * b.r / (o.ov ? 7 : 4.6)), c, R, 1 - g, false); if(g > 0) astre(b, petit || o.ov ? 70000 : 150000, c, R, g, true); });
    if(la > .01 && !(anim && anim.v)){ var q = by[ici]; points(rond, ton.AC, la, [0, 0], q.r * E.z + 9, [(q.x - E.c[0]) * E.z + E.m[0], (q.y - sy - E.c[1]) * E.z + E.m[1]], 0, .42, T); }
  }
  // de la carte au ciel : même astre, même angle, même taille ; puis le ciel s'efface et la carte reprend
  function entre(id){ var t = o.terre._.gc; ton = o.terre.tons(); if(!atlas) atlas = image0('/relief/atlas.webp', gl.LINEAR); ici = id; pres(id); by[id].lo = t.lo; by[id].la = t.la; el.classList.remove('off'); actif = true; range(); m = 1; box.scrollTop = haut > H ? cl(by[id].y - H / 2, 0, haut - H) : 0; der = performance.now(); if(!raf) raf = requestAnimationFrame(image); o.terre.nuit = true; }
  function sort(f){
    var b = by[ici], t0 = performance.now(), me = ici; o.terre.pose(b.lo, b.la);
    (function att(){ if(ici !== me || ouvert || anim) return; if(!o.terre.pret && performance.now() - t0 < 4000){ o.terre.pose(b.lo, b.la); setTimeout(att, 60); return; } o.terre.nuit = false; o.terre.pose(b.lo, b.la); o.terre.kick(); el.classList.add('is-fond'); setTimeout(function(){ if(ici === me && !ouvert && !anim){ el.classList.add('off'); actif = false; } el.classList.remove('is-fond'); }, RM ? 0 : 320); if(f) f(); })();
  }
  function open(id, clav){ if(ouvert || anim) return; if(!actif) entre(id); ouvert = true; o.etat(true); va(0, 1500); setTimeout(function(){ if(!ouvert) return; el.classList.add('is-on'); var x = dans.querySelector('[aria-current]'); if(x && clav) x.focus({ preventScroll:true }); }, RM ? 0 : 900); }
  function go(id){ if(!ouvert || anim && anim.b) return; vu = 0; el.classList.remove('is-on'); ouvert = false; if(id !== ici){ ici = id; pres(id); by[id].la = by[id].k ? 8 : 12; o.depart(id); } marque(); va(1, 1500, function(){ sort(function(){ o.etat(false); o.fini(id); }); }); }
  function vers(id){ return new Promise(function(ok){ if(ouvert || anim){ ok(false); return; } var de = o.ici(); if(de === id){ ok(true); return; } if(!actif) entre(de); box.scrollTop = 0; ici = id; pres(id); o.depart(id); o.etat(true, true); anim = { v:1, de:de, t:performance.now(), ms:RM ? 1 : 1500, f:function(){ m = 1; sort(function(){ o.etat(false); ok(true); }); } }; }); }

  /* ---------- gestes ---------- */
  d.addEventListener('keydown', function(e){ if(e.key === 'Escape' && ouvert && el.isConnected && el.offsetParent){ e.stopPropagation(); e.preventDefault(); go(ici); } }, true);   // Échap, où que soit le focus
  el.addEventListener('wheel', function(e){ if(!ouvert || haut <= H) e.preventDefault(); }, { passive:false });   // la page ne défile pas pendant le voyage
  bx.addEventListener('click', function(e){ e.stopPropagation(); go(ici); });
  box.addEventListener('click', function(e){ var b = e.target.closest('[data-a]'); e.stopPropagation(); if(b) go(b.getAttribute('data-a')); });
  ['pointerover', 'focusin', 'pointerout'].forEach(function(t){ box.addEventListener(t, function(e){ var b = e.target.closest('[data-a]'); vu = t !== 'pointerout' && b ? b.getAttribute('data-a') : 0; }); });
  el.addEventListener('keydown', function(e){
    if(!ouvert) return; var v = { ArrowLeft:[-1, 0], ArrowRight:[1, 0], ArrowUp:[0, -1], ArrowDown:[0, 1] }[e.key]; if(!v) return; e.preventDefault(); e.stopPropagation();
    var c = by[(e.target.getAttribute && e.target.getAttribute('data-a')) || ici], q = null, k = 1e9; B.forEach(function(b){ if(b === c || !o.ok(b.id)) return; var x = b.x - c.x, y = b.y - c.y, a = x * v[0] + y * v[1], p = Math.abs(x * v[1]) + Math.abs(y * v[0]); if(a > 4 && a + p * 2.2 < k){ k = a + p * 2.2; q = b; } }); if(q){ var x = dans.querySelector('[data-a="' + q.id + '"]'); if(x) x.focus(); }
  });
  return { el:el, open:open, go:go, close:function(){ if(ouvert) go(ici); }, vers:vers, on:function(){ return ouvert; }, busy:function(){ return !!anim || ouvert; }, paint:function(){ ton = o.terre.tons(); if(actif) range(); }, _:function(){ return { m:m, ici:ici, actif:actif }; } };
}
w.CUCiel = { create:create, parent:parent, atlas:ATLAS };
})();
