/* =====================================================================
   COURIERS UNITED · Arrivée quelque part (overlay) : planète, lune, station, ville ou avant-poste, en nuage de points
   Le nom du lieu et l'air viennent de la télémétrie officielle du jeu, lue sur le PC par l'appli Windows (0.5.10+).
   Tout se passe ici : la liste entière des lieux (/api/uex?q=sites) est chargée d'avance et cherchée sur le PC.
   Le lieu du joueur n'est jamais envoyé, ni enregistré (conditions développeur de CIG).

   CUArrive.init({ api, lang(), box() → où poser la carte, on() → réglage, sound() })
   CUArrive.again() : rejoue la carte du lieu actuel · CUArrive.env() : { air, t, v } ou null · CUArrive.air() : une phrase, ou ''

   ASTRES : température de surface mini / maxi (°C) et air. 1 respirable, 0 non, 2 pas longtemps ; rien = inconnu, on ne le dit pas.
   Relevé sur starcitizen.tools et le Galactapedia le 29/12/2026 : à revoir quand CIG change un astre.
   La carte dit l'air de l'astre (ce tableau) ; l'indicateur du jeu dit l'air autour du joueur, donc parfois celui de sa cabine :
   il ne remplit la carte que si le tableau ne sait pas, et s'affiche en direct dans la barre de l'overlay.
   ===================================================================== */
(function(){
  'use strict';
  var d = document, C = null, SITES = null, asked = 0, loc = [], ids = [], env = null, cur = null, prev = null, first = true, tm = 0, seen = {}, card = null, HOLD = 2200, AGAIN = 6e5;
  var A = {   // nom : [lune ?, air, mini, maxi]
    hurston:[0, 1, 0, 34], arial:[1, 0, 78, 171], aberdeen:[1, 0, 170, 237], magda:[1, 0, -80, 5], ita:[1, 0, -22, -10],
    crusader:[0], cellin:[1, 0, -41, 0], daymar:[1, 0, -40, 78], yela:[1, null, -43, 0],
    arccorp:[0, 1, 0, 17], lyria:[1, 0, -20, -4], wala:[1, 0, -19, -2],
    microtech:[0, 1, -84, 10], calliope:[1, null, -124, -72], clio:[1, null, -77, -32], euterpe:[1, 0, -118, -84],
    pyroi:[0, 0], monox:[0, 2], bloom:[0, 1], pyroiv:[1, 0], pyrov:[0], ignis:[1, 0], vatra:[1, 0], adir:[1, 0], fairo:[1, 0], fuego:[1, 0], vuur:[1, 0], terminus:[0, 2], delamar:[1]
  };
  var ALIAS = { pyro1:'pyroi', pyroii:'monox', pyro2:'monox', pyroiii:'bloom', pyro3:'bloom', pyro4:'pyroiv', pyro5:'pyrov', pyrovi:'terminus', pyro6:'terminus', stantoni:'hurston', stantonii:'crusader', stantoniii:'arccorp', stantoniv:'microtech' };
  var TX = {
    fr:{ hi:'Arrivée', air:'Air', t:'Température', pad:'Hangar max', al:'Autoload', dk:'Amarrage', cs:'Caisses max', yes:'Oui', a:{ 1:'Respirable', 0:'Irrespirable', 2:'Pas longtemps' }, to:'à', close:'Fermer', sv:{ rf:'Ravitaillement', rp:'Réparation', md:'Clinique', ry:'Raffinerie', fe:'Monte-charge' }, now:{ 1:'Air respirable', 0:'Air irrespirable' } },
    en:{ hi:'Arrival', air:'Air', t:'Temperature', pad:'Largest hangar', al:'Autoload', dk:'Docking', cs:'Largest box', yes:'Yes', a:{ 1:'Breathable', 0:'Not breathable', 2:'Not for long' }, to:'to', close:'Close', sv:{ rf:'Refuel', rp:'Repair', md:'Clinic', ry:'Refinery', fe:'Freight elevator' }, now:{ 1:'Breathable air', 0:'Air not breathable' } }
  };
  function T(){ return TX[C && C.lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function norm(s){ s = String(s || '').replace(/\([^)]*\)/g, ' ').toLowerCase(); try{ s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }catch(e){} return s.replace(/\b(system|systeme|planet|planete|moon|lune)\b/g, ' ').replace(/[^a-z0-9]+/g, ''); }

  /* ---------- où est-on ? ---------- */
  function bodyOf(name, id){
    var k = norm(name); k = ALIAS[k] || k; if(A[k]) return k;
    k = norm(id); return Object.keys(A).filter(function(b){ return b.length > 3 && b.indexOf('pyro') !== 0 && k.indexOf(b) !== -1; })[0] || null;   // nom traduit : l'identifiant du jeu garde le nom d'origine
  }
  function siteOf(name, id, sys){
    if(!SITES) return null; var k = norm(name), i = norm(id), S = norm(sys), best = null, pts = 0; if(k.length < 3) return null;
    SITES.forEach(function(s){
      var a = s.__n || (s.__n = [norm(s.n), norm(s.nk)]), p = 0;
      if(a[0] === k || a[1] === k) p = 4; else if(a[0].length > 4 && k.length > 4 && (a[0].indexOf(k) === 0 || k.indexOf(a[0]) === 0)) p = 2; else if(a[0].length > 5 && i.indexOf(a[0]) !== -1) p = 1;
      if(!p) return; if(S && norm(s.sys) && S === norm(s.sys)) p += .5;   // « Pyro Gateway » existe des deux côtés
      if(p > pts){ pts = p; best = s; }
    });
    return best;
  }
  function read(l, id){
    var o = { b:null, bn:'', s:null, sn:'', path:l };
    l.forEach(function(n, i){ if(!i) return; var b = bodyOf(n, id[i]); if(b){ o.b = b; o.bn = n; o.s = null; o.sn = ''; return; } if(norm(n) === norm(l[0])) return; var s = siteOf(n, id[i], l[0]); if(s){ o.s = s; o.sn = n; } });
    if(!o.b && l.length === 1 && bodyOf(l[0], id[0])){ o.b = bodyOf(l[0], id[0]); o.bn = l[0]; }
    return o;
  }
  function has(o, k){ return !!o && (k === 'b' ? o.b : o.s && o.s.n); }
  function moved(){
    var o = read(loc, ids); prev = cur; cur = o; if(first){ first = false; return; }   // au branchement, on y est déjà : ce n'est pas une arrivée
    var key = o.s && (!has(prev, 's') || prev.s !== o.s) ? 's' + o.s.n + o.s.sys : o.b && o.b !== (prev && prev.b) ? 'b' + o.b : '';
    if(!key || (seen[key] && Date.now() - seen[key] < AGAIN)) return;
    seen[key] = Date.now(); if(C.on()) show(key.charAt(0) === 's' ? o : { b:o.b, bn:o.bn, path:o.path });
  }

  /* ---------- la carte ---------- */
  function outside(){ return env && !env.v ? env : null; }
  function facts(o){
    var t = T(), b = o.b ? A[o.b] : null, s = o.s, out = [], live = !s || s.k !== 'station' ? outside() : null;
    if(s){ if(s.pad) out.push([t.pad, s.pad, '']); if(s.al) out.push([t.al, t.yes, '']); if(s.dk) out.push([t.dk, t.yes, '']); if(s.cs) out.push([t.cs, s.cs + ' SCU', '']);   // UEX ne distingue pas « non » de « pas renseigné » : on ne dit que ce qui est sûr
      if(s.k === 'station') return out; }
    var air = airOf(o); if(air != null) out.push([t.air, t.a[air], air === 1 ? '' : 'is-bad']);
    if(b && b[2] != null) out.push([t.t, b[2] + ' ' + t.to + ' ' + b[3] + ' °C', '']); else if(live) out.push([t.t, live.t + ' °C', '']);
    return out;
  }
  function airOf(o){ var b = o.b ? A[o.b] : null, live = outside(); if(o.s && o.s.k === 'station') return null; if(b && b[1] != null) return b[1]; return live ? (live.air ? 1 : 0) : null; }
  function show(o){
    if(!C || !(o.s || o.b)) return; if(card) card.end(true);
    var t = T(), s = o.s, name = s ? o.sn || s.n : o.bn, kind = s ? s.k : A[o.b][0] ? 'moon' : 'planet', f = facts(o), air = airOf(o), ms = 12000,
      up = o.path.filter(function(n){ return n !== name; }).slice(-3).join(' › '), sv = s ? ['rf', 'rp', 'md', 'ry', 'fe'].filter(function(k){ return s[k]; }).map(function(k){ return t.sv[k]; }).join(' · ') : '';
    var el = d.createElement('div'); el.className = 'cu-nt cu-arr'; el.setAttribute('role', 'status'); el.style.setProperty('--life', ms + 'ms');
    el.innerHTML = '<div class="cu-arr-v"><canvas aria-hidden="true"></canvas></div><button type="button" class="cu-nt-close" aria-label="' + esc(t.close) + '">✕</button>' +
      '<div class="cu-arr-b"><small>' + esc(up || t.hi) + '</small><b>' + esc(name) + '</b>' +
      (f.length ? '<dl>' + f.map(function(x, i){ return '<div class="' + x[2] + '" style="--i:' + i + '"><dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>' : '') + (sv ? '<p>' + esc(sv) + '</p>' : '') + '</div><span class="cu-nt-life"></span>';
    var host = C.box(); host.insertBefore(el, host.firstChild); C.sound();
    var E = window.CUPts ? window.CUPts.engine(el.querySelector('canvas')) : null, H = window.CUPts && window.CUPts.shape, gone = false, timer = setTimeout(end, ms), mid = 0;
    if(E){ E.blank(); var goal = H.arrive(kind, s ? s.n : o.b, air === 2 ? 0 : air);
      // une station se découvre depuis son astre : d'abord la planète, puis les mêmes points deviennent la station
      if(s && o.b && !window.CUPts.reduced){ E.go(H.arrive(A[o.b][0] ? 'moon' : 'planet', o.b, null), { dur:900 }); mid = setTimeout(function(){ if(!gone) E.go(goal, { dur:1000 }); }, 1500); } else E.go(goal, { dur:1100 }); }
    function end(now){ if(gone) return; gone = true; clearTimeout(timer); clearTimeout(mid); if(card && card.el === el) card = null; if(E && now !== true) E.go(H.puff(), { dur:350 }); el.classList.add('out'); setTimeout(function(){ if(E) E.stop(); el.remove(); }, now === true ? 0 : 220); }
    el.addEventListener('mouseenter', function(){ clearTimeout(timer); el.classList.add('hold'); }); el.addEventListener('mouseleave', function(){ el.classList.remove('hold'); clearTimeout(timer); timer = setTimeout(end, 3000); });
    el.addEventListener('click', function(e){ e.stopPropagation(); end(); });
    card = { el:el, end:end };
  }

  /* ---------- la liste des lieux, gardée une journée ---------- */
  function sites(){
    if(SITES || Date.now() - asked < 6e4) return; asked = Date.now();
    try{ var k = JSON.parse(localStorage.getItem('cuo-sites') || 'null'); if(k && k.d && k.d.length && Date.now() - k.at < 864e5){ SITES = k.d; return; } }catch(e){}
    fetch('/api/uex?q=sites').then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok || !j.data.length) return; try{ localStorage.setItem('cuo-sites', JSON.stringify({ at:Date.now(), d:j.data })); }catch(e){} SITES = j.data; cur = read(loc, ids); }).catch(function(){});
  }
  function onTele(m){
    if(!m) return;
    if(m.state === 'on') sites(); else if(m.state){ clearTimeout(tm); loc = []; ids = []; env = null; cur = prev = null; first = true; }
    if(m.env){ env = m.env; if(C.changed) C.changed(); }
    if(m.loc && m.loc.length){ sites(); loc = m.loc; ids = m.ids || []; clearTimeout(tm); tm = setTimeout(moved, first ? 0 : HOLD); }   // le lieu hésite en vol : on attend qu'il se pose
  }
  window.CUArrive = {
    init:function(o){ C = o; if(C.api && C.api.tele && C.api.tele.env) C.api.on('cu:tele', onTele); },
    can:function(){ return !!(C && C.api && C.api.tele && C.api.tele.env); }, again:function(){ if(loc.length){ cur = read(loc, ids); show(cur); } }, known:function(){ var o = loc.length ? read(loc, ids) : null; return !!(o && (o.b || o.s)); },
    env:function(){ return env; }, air:function(){ return env ? T().now[env.air ? 1 : 0] + ' · ' + env.t + ' °C' : ''; }, show:show, read:read
  };
})();
