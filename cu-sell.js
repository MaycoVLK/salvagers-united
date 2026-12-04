/* =====================================================================
   COURIERS UNITED · « Où vendre ? »  (composant partagé site + overlay)
   Le joueur indique sa ressource, sa quantité et où il se trouve : on lui propose 3 routes de vente
     · la plus proche · le meilleur rapport gain / temps de trajet · celle qui reprend le plus, au meilleur prix
   Il choisit sa route : elle reste affichée (site, overlay ouvert et overlay réduit) jusqu'à ce qu'il la termine.
   Données : UEX Corp (prix relevés par la communauté, distances entre terminaux), via /api/uex (cache serveur).
     CUSell.mount(el, { lang:function(){ return 'fr'|'en'; }, onEscort:function(info){} })
     CUSell.active()  → route choisie (ou null) · CUSell.clear() · évènement window « cu-sell-route »
     CUSell.demo(true|false) → affiche un exemple (visites guidées), sans réseau ni enregistrement
     Saisie : CUKit.combo (suggestions dans la DA, récents + les plus vendues au focus)
   Styles : cu-ds.css (section « OÙ VENDRE »).
   ===================================================================== */
(function(){
  'use strict';
  var TX = {
    fr:{ res:'Ressource', resPh:'RMC, Quantainium, Laranite…', qty:'Cargaison', crates:'Caisses', flat:'SCU total', nCrates:'Nombre de caisses', size:'Taille des caisses', addLine:'+ Autre taille', rmLine:'Retirer', of:'caisses de', where:'Où es-tu ?', wherePh:'Station, ville ou avant-poste…',
      recent:'Récents', popular:'Les plus vendues', noMatch:'Aucun résultat',
      pick:'Indique ta ressource, où tu te trouves et ta cargaison : on te propose 3 routes de vente.', noCs:'Pas de caisses de {s} SCU ici', noCsT:'D\'après UEX, ce terminal n\'accepte pas ces tailles de caisses.', loading:'Calcul des routes…',
      none:'Aucun terminal n\'achète cette ressource en ce moment (relevés de moins de 14 jours).', err:'Les données UEX ne répondent pas pour le moment.', retry:'Réessayer',
      badPlace:'Choisis ton lieu dans la liste.', kinds:{ near:'La plus proche', ratio:'La plus rentable', bulk:'Reprend le plus' }, both:'La plus proche et la plus rentable', bothWhy:'Personne ne paie mieux plus près',
      why:{ near:'Le moins de trajet', ratio:'Meilleur gain par minute de trajet', bulk:'Stock du terminal le plus bas, au meilleur prix' },
      here:'Sur place', min:'min', perScu:'aUEC / SCU', perMin:'aUEC / min', total:'Gain estimé', stock:'Stock', stockHint:'Stock du terminal : plus il est bas, plus le terminal peut racheter.',
      lv:['', 'vide', 'très bas', 'bas', 'moyen', 'élevé', 'très élevé', 'plein'], ago:{ now:'relevé à l\'instant', m:'relevé il y a {n} min', h:'relevé il y a {n} h', d:'relevé il y a {n} j' },
      take:'Prendre cette route', taken:'Route active', escort:'Escorte', escortT:'Demander une escorte', uex:'UEX', eta:'Trajet estimé, à titre indicatif',
      demo:'Exemple : 12 caisses de 8 SCU de RMC (96 SCU) depuis Port Tressler. Tes vraies routes s\'afficheront ici.', now:'Route en cours', done:'Terminer', src:'Données UEX Corp · prix relevés par la communauté et trajets estimés, à titre indicatif.' },
    en:{ res:'Commodity', resPh:'RMC, Quantainium, Laranite…', qty:'Cargo', crates:'Crates', flat:'Total SCU', nCrates:'Number of crates', size:'Crate size', addLine:'+ Another size', rmLine:'Remove', of:'crates of', where:'Where are you?', wherePh:'Station, city or outpost…',
      recent:'Recent', popular:'Most sold', noMatch:'No match',
      pick:'Enter your commodity, where you are and your cargo: we suggest 3 selling routes.', noCs:'No {s} SCU crates here', noCsT:'According to UEX, this terminal doesn\'t take these crate sizes.', loading:'Planning routes…',
      none:'No terminal buys this commodity right now (reports under 14 days old).', err:'UEX data is not responding right now.', retry:'Retry',
      badPlace:'Pick your location from the list.', kinds:{ near:'Closest', ratio:'Most profitable', bulk:'Takes the most' }, both:'Closest and most profitable', bothWhy:'Nobody pays more nearby',
      why:{ near:'Shortest trip', ratio:'Best earnings per minute of travel', bulk:'Lowest terminal stock, at the best price' },
      here:'Right here', min:'min', perScu:'aUEC / SCU', perMin:'aUEC / min', total:'Estimated earnings', stock:'Stock', stockHint:'Terminal stock: the lower it is, the more the terminal can buy.',
      lv:['', 'empty', 'very low', 'low', 'medium', 'high', 'very high', 'full'], ago:{ now:'reported just now', m:'reported {n} min ago', h:'reported {n} h ago', d:'reported {n} d ago' },
      take:'Take this route', taken:'Active route', escort:'Escort', escortT:'Request an escort', uex:'UEX', eta:'Estimated trip, for guidance only',
      demo:'Example: 12 crates of 8 SCU of RMC (96 SCU) from Port Tressler. Your real routes will show here.', now:'Current route', done:'Done', src:'UEX Corp data · community-reported prices and estimated trips, for guidance only.' }
  };
  var SIZES = [1, 2, 4, 8, 16, 24, 32];   // tailles de caisses (SCU) du jeu
  var POPULAR = ['RMC', 'CMAT', 'QUAN', 'LARA', 'TARA', 'BEXA', 'AGRI', 'GOLD'];   // suggérées au focus, sous les récentes
  var SYS_TONE = { Stanton:'sys-stanton', Pyro:'sys-pyro', Nyx:'sys-nyx' };
  var KIND_TONE = { near:'var(--accent)', ratio:'var(--ok)', bulk:'#8fd3ff' };
  var IC = {
    near:'<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>',
    ratio:'<path d="M4 17l5-5 4 4 7-8"/><path d="M15 8h5v5"/>',
    bulk:'<path d="M4 8l8-4 8 4-8 4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>'
  };
  var ROUTE_KEY = 'cu-sell-route', ROUTE_TTL = 4 * 3600e3;
  var list = null, listP = null, places = null, placesP = null, plans = {};
  // EXEMPLE (visites guidées du site et de l'overlay) : un trajet type, sans appel réseau ni rien d'enregistré
  var demoOn = false, insts = [];
  function demoPlan(){
    var now = Date.now() / 1000;
    var r = function(o){ o.at = now - o.ago * 60; o.rate = o.p / Math.max(o.min, 2); return o; };
    return { demo:1, commodity:{ id:-1, n:'Recycled Material Composite', c:'RMC', s:'recycled-material-composite' }, from:{ id:-1, n:'Port Tressler', sys:'Stanton' },
      routes:{
        near:r({ tid:0, t:'Admin - Port Tressler', place:'Port Tressler', pk:'station', sys:'Stanton', loc:'microTech', p:10450, st:4, min:2, gm:0, ago:35 }),
        ratio:r({ tid:0, t:'Admin - Baijini Point', place:'Baijini Point', pk:'station', sys:'Stanton', loc:'ArcCorp', p:11900, st:2, min:11, gm:62, ago:80 }),
        bulk:r({ tid:0, t:'TDD - Area 18', place:'Area18', pk:'city', sys:'Stanton', loc:'ArcCorp', p:11300, st:1, min:16, gm:62, ago:120 })
      } };
  }
  function demo(on){ demoOn = !!on; insts.forEach(function(f){ f(demoOn); }); }

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function num(n){ try{ return Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' '); }catch(e){ return String(Math.round(n)); } }
  function ls(k, v){ try{ if(v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); if(v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); }catch(e){ return null; } }
  function tag(label, tone){ return window.CUKit ? window.CUKit.tag(label, tone) : '<span class="ds-tag">' + label + '</span>'; }
  function getJSON(u){ return fetch(u).then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); return j; }); }
  function loadList(){ if(list) return Promise.resolve(list); return listP || (listP = getJSON('/api/uex?q=commodities').then(function(j){ return (list = j.data); }).catch(function(e){ listP = null; throw e; })); }
  function loadPlaces(){ if(places) return Promise.resolve(places); return placesP || (placesP = getJSON('/api/uex?q=places').then(function(j){ return (places = j.data); }).catch(function(e){ placesP = null; throw e; })); }
  function loadPlan(id, from){
    var k = id + ':' + from, c = plans[k];
    if(c && Date.now() - c.at < 240000) return Promise.resolve(c.j);
    return getJSON('/api/uex?q=plan&id=' + id + '&from=' + from).then(function(j){ plans[k] = { at:Date.now(), j:j }; return j; });
  }
  function byCode(code){ return (list || []).filter(function(c){ return c.c === code && !c.raw; })[0]; }
  function byId(id){ return (list || []).filter(function(c){ return c.id === +id; })[0]; }
  function placeLabel(p){ return p.n + ' · ' + p.sys; }
  function plById(id){ return (places || []).filter(function(p){ return p.id === +id; })[0]; }

  // route choisie : partagée par tous les écrans (site, overlay, overlay réduit)
  function active(){ var r = ls(ROUTE_KEY); if(r && r.at && Date.now() - r.at < ROUTE_TTL) return r; if(r) ls(ROUTE_KEY, null); return null; }
  function setActive(r){ ls(ROUTE_KEY, r); try{ window.dispatchEvent(new CustomEvent('cu-sell-route', { detail:r })); }catch(e){} }
  window.addEventListener('storage', function(e){ if(e.key === ROUTE_KEY) try{ window.dispatchEvent(new CustomEvent('cu-sell-route', { detail:active() })); }catch(err){} });

  function mount(el, opts){
    opts = opts || {};
    el.classList.add('cu-sell-wrap');   // les règles « étroit » suivent la largeur du conteneur (site, téléphone, overlay)
    var L = function(){ var l = opts.lang ? opts.lang() : 'fr'; return TX[l === 'en' ? 'en' : 'fr']; };
    var st = ls('cu-sell') || {};
    // cargaison : en caisses (lignes « nombre × taille ») ou en SCU total ; S.qty = total en SCU
    var lines0 = Array.isArray(st.lines) && st.lines.length ? st.lines.slice(0, 4).map(function(x){ return { n:Math.max(0, +x.n || 0), s:SIZES.indexOf(+x.s) >= 0 ? +x.s : 8 }; }) : [{ n:0, s:8 }];
    var S = { id:st.id || 0, qm:st.qm === 'scu' ? 'scu' : 'crates', lines:lines0, scu:st.scu > 0 ? st.scu : (st.qty > 0 ? st.qty : 32), qty:0, from:st.from || 0, recent:Array.isArray(st.recent) ? st.recent.slice(0, 4) : [], recentPl:Array.isArray(st.recentPl) ? st.recentPl.slice(0, 3) : [], plan:null, err:false, warn:'' };
    function total(){ return S.qm === 'scu' ? S.scu : S.lines.reduce(function(a, x){ return a + x.n * x.s; }, 0); }
    S.qty = total();
    function save(){ if(S.demo) return; ls('cu-sell', { id:S.id, qm:S.qm, lines:S.lines, scu:S.scu, from:S.from, recent:S.recent, recentPl:S.recentPl }); }
    function ready(){ return S.id && S.from && S.qty > 0; }

    // suggestions des deux champs (CUKit.combo : liste dans la DA, pas la liste native du navigateur)
    function resItems(q){
      var t = L(), opt = function(c){ return { v:c.n, label:c.n, sub:(c.c ? c.c + ' · ' : '') + c.k, id:c.id }; };
      if(q.trim()) return window.CUKit.combo.filter(list, q, function(c){ return c.n + ' ' + (c.c || ''); }, 8).map(opt);
      var rec = S.recent.map(byId).filter(Boolean), pop = POPULAR.map(byCode).filter(function(c){ return c && rec.indexOf(c) < 0; });
      return (rec.length ? [{ head:t.recent }].concat(rec.map(opt)) : []).concat(pop.length ? [{ head:t.popular }].concat(pop.map(opt)) : []);
    }
    function plItems(q){
      var t = L(), opt = function(p){ return { v:placeLabel(p), label:p.n, sub:p.ctx || '', side:tag(esc(p.sys), SYS_TONE[p.sys]), id:p.id }; };
      if(q.trim()) return window.CUKit.combo.filter(places, q, function(p){ return p.n + ' ' + p.sys + ' ' + p.ctx; }, 8).map(opt);
      var rec = S.recentPl.map(plById).filter(Boolean);
      return rec.length ? [{ head:t.recent }].concat(rec.map(opt)) : [];
    }
    // bloc cargaison : lignes « [nombre] × [taille] » (+ autre taille) et total, ou un seul champ en SCU
    function cargoHtml(){
      var t = L();
      if(S.qm === 'scu') return '<span class="cu-sell-unit"><input type="number" min="1" max="100000" step="1" inputmode="numeric" class="cu-sell-qty" value="' + S.scu + '" aria-label="' + esc(t.flat) + '"><em>SCU</em></span>';
      return '<div class="cu-sell-lines">' + S.lines.map(function(x, li){
          return '<div class="cu-sell-line" data-l="' + li + '"><span class="cu-sell-unit cu-sell-n"><input type="number" min="0" max="10000" step="1" inputmode="numeric" class="cu-sell-cn" value="' + (x.n || '') + '" placeholder="0" aria-label="' + esc(t.nCrates) + '"></span>' +
            '<span class="cu-sell-x" aria-hidden="true">×</span>' +
            '<span class="cu-sell-sizes" role="radiogroup" aria-label="' + esc(t.size) + '">' + SIZES.map(function(z){ return '<button type="button" role="radio" aria-checked="' + (z === x.s) + '" class="cu-sell-sz' + (z === x.s ? ' on' : '') + '" data-sell="size" data-s="' + z + '">' + z + '</button>'; }).join('') + '<em>SCU</em></span>' +
            (S.lines.length > 1 ? '<button type="button" class="cu-sell-rm" data-sell="rmline" title="' + esc(t.rmLine) + '" aria-label="' + esc(t.rmLine) + '">✕</button>' : '') + '</div>';
        }).join('') + '</div>' +
        '<div class="cu-sell-tot">' + (S.lines.length < 4 ? '<button type="button" class="mk-link" data-sell="addline">' + esc(t.addLine) + '</button>' : '<span></span>') + '<span class="cu-sell-sum">= <b>' + num(total()) + '</b> SCU</span></div>';
    }
    function paintCargo(focus){
      var b = el.querySelector('.cu-sell-cb'); if(!b) return;
      b.innerHTML = cargoHtml();
      el.querySelectorAll('.cu-sell-mode button').forEach(function(x){ var on = x.getAttribute('data-m') === S.qm; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      if(S.demo) b.querySelectorAll('input').forEach(function(i){ i.readOnly = true; i.tabIndex = -1; });
      if(focus){ var f = b.querySelector(focus); if(f) try{ f.focus(); f.select && f.select(); }catch(e){} }
    }
    function cargoChanged(){
      var was = S.qty; S.qty = total(); save();
      var sum = el.querySelector('.cu-sell-sum b'); if(sum) sum.textContent = num(S.qty);
      if(S.qty === was) return;
      if(S.plan && was > 0 && S.qty > 0) paint(); else plan();
    }
    function shell(){
      var t = L(), cur = S.demo ? S.plan.commodity : byId(S.id), pl = S.demo ? S.plan.from : (places || []).filter(function(p){ return p.id === S.from; })[0];
      el.innerHTML = '<div class="cu-sell' + (S.demo ? ' is-demo' : '') + '">' +
        '<div class="cu-sell-now" hidden></div>' +
        '<div class="cu-sell-form">' +
          '<label class="cu-sell-f cu-sell-fr"><span><i>1</i>' + esc(t.res) + '</span><input type="text" class="cu-sell-in" placeholder="' + esc(t.resPh) + '" value="' + esc(cur ? cur.n : '') + '" autocomplete="off" spellcheck="false"></label>' +
          '<label class="cu-sell-f cu-sell-fp"><span><i>2</i>' + esc(t.where) + '</span><input type="text" class="cu-sell-pl" placeholder="' + esc(t.wherePh) + '" value="' + esc(pl ? placeLabel(pl) : '') + '" autocomplete="off" spellcheck="false"></label>' +
          '<div class="cu-sell-f cu-sell-cargo"><span><i>3</i>' + esc(t.qty) +
            '<span class="lb-seg cu-sell-mode" role="group" aria-label="' + esc(t.qty) + '"><button type="button" data-sell="mode" data-m="crates" class="' + (S.qm === 'crates' ? 'on' : '') + '" aria-pressed="' + (S.qm === 'crates') + '">' + esc(t.crates) + '</button>' +
            '<button type="button" data-sell="mode" data-m="scu" class="' + (S.qm === 'scu' ? 'on' : '') + '" aria-pressed="' + (S.qm === 'scu') + '">' + esc(t.flat) + '</button></span></span>' +
            '<div class="cu-sell-cb">' + cargoHtml() + '</div></div>' +
        '</div>' +
        '<div class="cu-sell-out" aria-live="polite"></div>' +
        '<p class="cu-sell-src">' + esc(t.src) + ' <a href="https://uexcorp.space" target="_blank" rel="noopener">uexcorp.space ↗</a></p>' +
      '</div>';
      if(S.demo) el.querySelectorAll('input').forEach(function(i){ i.readOnly = true; i.tabIndex = -1; });
      else if(window.CUKit && window.CUKit.combo){
        window.CUKit.combo(el.querySelector('.cu-sell-in'), { items:resItems, empty:L().noMatch, onPick:function(r){ choose(r.id); } });
        window.CUKit.combo(el.querySelector('.cu-sell-pl'), { items:plItems, empty:L().noMatch, onPick:function(r){ setPlace(plById(r.id)); } });
      }
      paintNow(); paint();
    }
    function ago(s){ var t = L().ago, x = Date.now() / 1000 - s; if(x < 90) return t.now; if(x < 3600) return t.m.replace('{n}', Math.round(x / 60)); if(x < 86400) return t.h.replace('{n}', Math.round(x / 3600)); return t.d.replace('{n}', Math.round(x / 86400)); }
    function gauge(lv){
      var t = L(), tone = lv <= 3 ? 'ok' : lv <= 5 ? 'warn' : 'danger';
      if(!lv) return '';
      return '<span class="cu-sell-gauge tone-' + tone + '" title="' + esc(t.stockHint) + '"><span class="cu-sell-bars" aria-hidden="true">' +
        [1, 2, 3, 4, 5, 6, 7].map(function(i){ return '<i' + (i <= lv ? ' class="on"' : '') + '></i>'; }).join('') + '</span>' + esc(t.stock) + ' <b>' + esc(t.lv[lv] || '') + '</b></span>';
    }
    function routeCard(kind, r, i){
      var t = L(), c = S.plan.commodity, act = active(), on = !!(act && act.tid === r.tid && act.code === c.c);
      var link = 'https://uexcorp.space/commodities/info/name/' + encodeURIComponent(c.s) + '/tab/locations_buying/id_terminal/' + r.tid + '/highlight/price_last/';
      var here = r.min <= 2 && !r.gm;
      // tailles de caisses refusées par ce terminal (UEX : container_sizes) — seulement si le joueur compte en caisses
      var cs = (String(r.cs || '').match(/\d+/g) || []).map(Number), bad = [];
      if(cs.length && S.qm === 'crates') S.lines.forEach(function(x){ if(x.n > 0 && cs.indexOf(x.s) < 0 && bad.indexOf(x.s) < 0) bad.push(x.s); });
      var warnCs = bad.length ? '<p class="cu-route-warn" title="' + esc(t.noCsT) + '">' + esc(t.noCs.replace('{s}', bad.join(' / '))) + '</p>' : '';
      return '<article class="cu-route k-' + kind + (on ? ' is-on' : '') + '" style="--i:' + i + ';--tone:' + KIND_TONE[kind] + '">' +
        '<header class="cu-route-k"><span class="cu-route-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + IC[kind] + '</svg></span><span><b>' + esc(r.both ? t.both : t.kinds[kind]) + '</b><small>' + esc(r.both ? t.bothWhy : t.why[kind]) + '</small></span></header>' +
        '<div class="cu-route-map" title="' + esc(t.eta) + '"><i class="a"></i><span class="cu-route-line"><em>' + (here ? esc(t.here) : '≈ ' + r.min + ' ' + esc(t.min) + (r.gm ? ' · ' + r.gm + ' Gm' : '')) + '</em></span><i class="b"></i></div>' +
        '<div class="cu-route-to"><b title="' + esc(r.t) + '">' + esc(r.place) + '</b><span>' + (SYS_TONE[r.sys] ? tag(esc(r.sys), SYS_TONE[r.sys]) : '') + '<span>' + esc(r.loc || r.t) + '</span></span></div>' +
        '<div class="cu-route-gain"><span>' + esc(t.total) + '</span><b>' + num(r.p * S.qty) + '<small>aUEC</small></b></div>' +
        '<dl class="cu-route-facts"><div><dt>' + esc(t.perScu) + '</dt><dd>' + num(r.p) + '</dd></div><div><dt>' + esc(t.perMin) + '</dt><dd>' + num(r.p * S.qty / Math.max(r.min, 2)) + '</dd></div></dl>' +
        warnCs +
        '<div class="cu-route-meta">' + gauge(r.st) + '<time>' + esc(ago(r.at)) + '</time><a class="mk-link" href="' + esc(link) + '" target="_blank" rel="noopener" title="UEX Corp">' + esc(t.uex) + ' ↗</a></div>' +
        '<div class="cu-route-acts"><button type="button" class="' + (on ? 'btn-secondary is-on' : 'btn-primary') + '" data-sell="take" data-k="' + kind + '" aria-pressed="' + on + '">' + esc(on ? '✓ ' + t.taken : t.take) + '</button>' +
          (opts.onEscort ? '<button type="button" class="btn-secondary" data-sell="escort" data-k="' + kind + '" title="' + esc(t.escortT) + '">' + esc(t.escort) + '</button>' : '') + '</div>' +
      '</article>';
    }
    function paint(){
      var t = L(), out = el.querySelector('.cu-sell-out'); if(!out) return;
      if(S.warn){ out.innerHTML = '<p class="cu-sell-msg is-err">' + esc(S.warn) + '</p>'; return; }
      if(S.demo){ out.innerHTML = '<p class="ds-note cu-sell-demo" style="--tone:var(--accent)">' + esc(t.demo) + '</p><div class="cu-routes">' + ['near', 'ratio', 'bulk'].map(function(k, i){ return routeCard(k, S.plan.routes[k], i); }).join('') + '</div>'; return; }
      if(!ready()){ out.innerHTML = '<p class="cu-sell-msg">' + esc(t.pick) + '</p>'; return; }
      if(S.err){ out.innerHTML = '<p class="cu-sell-msg is-err">' + esc(t.err) + ' <button type="button" class="mk-link" data-sell="retry">' + esc(t.retry) + '</button></p>'; return; }
      if(!S.plan || S.plan.commodity.id !== S.id || S.plan.from.id !== S.from){ out.innerHTML = '<div class="cu-sell-wait"><i class="cu-sell-spin" aria-hidden="true"></i>' + esc(t.loading) + '</div>'; return; }
      var R = S.plan.routes;
      if(!R || !R.near){ out.innerHTML = '<p class="cu-sell-msg">' + esc(t.none) + '</p>'; return; }
      out.innerHTML = '<div class="cu-routes">' + ['near', 'ratio', 'bulk'].map(function(k, i){ return R[k] ? routeCard(k, R[k], i) : ''; }).join('') + '</div>';
    }
    function paintNow(){
      var box = el.querySelector('.cu-sell-now'), r = active(); if(!box) return;
      box.hidden = !r;
      box.innerHTML = r ? nowHtml(r, L(), true) : '';
    }
    function plan(){
      S.err = false; S.warn = '';
      if(!ready()){ paint(); return; }
      var id = S.id, from = S.from; paint();
      loadPlan(id, from).then(function(j){ if(S.id !== id || S.from !== from) return; S.plan = j; paint(); })
        .catch(function(){ if(S.id !== id || S.from !== from) return; S.err = true; paint(); });
    }
    function choose(id){
      var c = byId(id); if(!c || c.id === S.id) return;
      S.id = c.id; S.recent = [c.id].concat(S.recent.filter(function(x){ return x !== c.id; })).slice(0, 4); save();
      var inp = el.querySelector('.cu-sell-in'); if(inp && inp.value !== c.n) inp.value = c.n;
      plan();
    }
    function routeInfo(k){
      var r = S.plan && S.plan.routes[k]; if(!r) return null;
      return { kind:k, tid:r.tid, terminal:r.t, place:r.place, loc:r.loc, sys:r.sys, min:r.min, gm:r.gm, price:r.p, qty:S.qty, total:r.p * S.qty, crates:S.qm === 'crates' ? S.lines.filter(function(x){ return x.n > 0; }) : null,
        commodity:S.plan.commodity.n, code:S.plan.commodity.c, from:S.plan.from.n, at:Date.now() };
    }
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-sell]'); if(!b || !el.contains(b) || S.demo) return;
      var a = b.getAttribute('data-sell');
      if(a === 'retry') plan();
      else if(a === 'mode'){ var m = b.getAttribute('data-m'); if(m !== S.qm){ S.qm = m; paintCargo(m === 'scu' ? '.cu-sell-qty' : '.cu-sell-cn'); cargoChanged(); } }
      else if(a === 'size'){ var ln = b.closest('.cu-sell-line'), li = +ln.getAttribute('data-l'); S.lines[li].s = +b.getAttribute('data-s'); paintCargo(); cargoChanged(); var nb = el.querySelector('.cu-sell-line[data-l="' + li + '"] .cu-sell-sz.on'); if(nb) try{ nb.focus(); }catch(e){} }
      else if(a === 'addline'){ var used = S.lines.map(function(x){ return x.s; }), z = SIZES.filter(function(x){ return used.indexOf(x) < 0; }).reverse()[0] || 8; S.lines.push({ n:0, s:z }); paintCargo('.cu-sell-line:last-child .cu-sell-cn'); cargoChanged(); }
      else if(a === 'rmline'){ var li2 = +b.closest('.cu-sell-line').getAttribute('data-l'); S.lines.splice(li2, 1); paintCargo(); cargoChanged(); }
      else if(a === 'take'){ var info = routeInfo(b.getAttribute('data-k')); if(!info) return; var cur = active(); setActive(cur && cur.tid === info.tid && cur.code === info.code ? null : info); }
      else if(a === 'done') setActive(null);
      else if(a === 'escort'){ var x = routeInfo(b.getAttribute('data-k')); if(x && opts.onEscort) opts.onEscort(x); }
    });
    function onRes(v, strict){
      v = v.trim().toLowerCase(); if(!v) return;
      var c = (list || []).filter(function(x){ return x.n.toLowerCase() === v || (!strict && (x.c || '').toLowerCase() === v); })[0] || (!strict && (list || []).filter(function(x){ return x.n.toLowerCase().indexOf(v) === 0; })[0]);
      if(c && c.id !== S.id) choose(c.id);
    }
    function onPlace(v, strict){
      v = v.trim().toLowerCase(); if(!v) return;
      var p = (places || []).filter(function(x){ return placeLabel(x).toLowerCase() === v || x.n.toLowerCase() === v; })[0] || (!strict && (places || []).filter(function(x){ return x.n.toLowerCase().indexOf(v) === 0; })[0]);
      // (ne rien redessiner si rien ne change : ce « change » arrive au moment où l'on clique ailleurs, un bouton redessiné perdrait le clic)
      if(p) setPlace(p);
      else if(!strict && S.warn !== L().badPlace){ S.warn = L().badPlace; paint(); }
    }
    function setPlace(p){
      if(!p) return;
      var had = !!S.warn; S.warn = '';
      if(p.id !== S.from){
        S.from = p.id; S.recentPl = [p.id].concat(S.recentPl.filter(function(x){ return x !== p.id; })).slice(0, 3); save();
        var i = el.querySelector('.cu-sell-pl'); if(i && i.value !== placeLabel(p)) i.value = placeLabel(p);
        plan();
      } else if(had) paint();
    }
    el.addEventListener('change', function(e){
      if(e.target.classList.contains('cu-sell-in')) onRes(e.target.value, false);
      else if(e.target.classList.contains('cu-sell-pl')) onPlace(e.target.value, false);
    });
    el.addEventListener('input', function(e){
      if(S.demo) return;
      if(e.target.classList.contains('cu-sell-qty')){
        var n = Math.max(0, Math.min(100000, parseInt(e.target.value, 10) || 0));
        if(n){ S.scu = n; cargoChanged(); }
      }
      else if(e.target.classList.contains('cu-sell-cn')){
        var ln = e.target.closest('.cu-sell-line'); S.lines[+ln.getAttribute('data-l')].n = Math.max(0, Math.min(10000, parseInt(e.target.value, 10) || 0)); cargoChanged();
      }
      else if(e.target.classList.contains('cu-sell-in')) onRes(e.target.value, true);
      else if(e.target.classList.contains('cu-sell-pl')) onPlace(e.target.value, true);
    });
    var onRoute = function(){ paintNow(); if(S.plan) paint(); };
    window.addEventListener('cu-sell-route', onRoute);
    el.innerHTML = '<div class="cu-sell-wait"><i class="cu-sell-spin" aria-hidden="true"></i>' + esc(L().loading) + '</div>';
    Promise.all([loadList(), loadPlaces()]).then(function(){
      if(S.id && !byId(S.id)) S.id = 0;
      if(S.from && !(places || []).some(function(p){ return p.id === S.from; })) S.from = 0;
      loaded = true;
      if(demoOn) setDemo(true); else { shell(); if(ready()) plan(); }
    }).catch(function(){ if(demoOn) setDemo(true); else el.innerHTML = '<p class="cu-sell-msg is-err">' + esc(L().err) + '</p>'; });
    var loaded = false, real = null;
    function setDemo(on){
      if(on && !real){ real = S; S = { demo:1, id:-1, qm:'crates', lines:[{ n:12, s:8 }], scu:96, qty:96, from:-1, recent:[], recentPl:[], plan:demoPlan(), err:false, warn:'' }; shell(); }
      else if(!on && real){ S = real; real = null; if(loaded){ shell(); if(ready()) plan(); } else el.innerHTML = '<div class="cu-sell-wait"><i class="cu-sell-spin" aria-hidden="true"></i>' + esc(L().loading) + '</div>'; }
    }
    insts.push(setDemo);
    return { destroy:function(){ window.removeEventListener('cu-sell-route', onRoute); insts = insts.filter(function(f){ return f !== setDemo; }); } };
  }

  /* bandeau « route en cours » : même élément dans l'outil, sur le dashboard et dans l'overlay réduit
     withDone : bouton « Terminer » (data-sell="done", géré par l'outil ou par CUSell.bindDone) */
  function nowHtml(r, t, withDone){
    return '<span class="cu-sell-now-k"><i class="ds-live"></i>' + esc(t.now) + '</span>' +
      '<b class="cu-sell-now-to" title="' + esc(r.terminal) + '">→ ' + esc(r.place) + '</b>' +
      '<span class="cu-sell-now-s">' + (SYS_TONE[r.sys] ? tag(esc(r.sys), SYS_TONE[r.sys]) : '') + esc((r.crates && r.crates.length ? r.crates.map(function(x){ return x.n + ' × ' + x.s; }).join(' + ') : r.qty) + ' SCU ' + r.code) + ' · ≈ ' + r.min + ' ' + esc(t.min) + '</span>' +
      '<span class="cu-sell-now-g">+' + num(r.total) + ' <small>aUEC</small></span>' +
      (withDone ? '<button type="button" class="mk-link" data-sell="done">' + esc(t.done) + '</button>' : '');
  }
  function now(lang, withDone){ var r = active(); return r ? nowHtml(r, TX[lang === 'en' ? 'en' : 'fr'], withDone) : ''; }

  // fourchette de valeur pour une annonce publique (on n'affiche pas le montant exact d'une cargaison)
  function range(v, lang){
    var M = 1e6, en = lang === 'en';
    if(v < M) return en ? 'under 1M aUEC' : 'moins d\'1 M aUEC';
    var steps = [1, 5, 10, 25, 50, 100];
    for(var i = 0; i < steps.length - 1; i++) if(v < steps[i + 1] * M) return steps[i] + '–' + steps[i + 1] + ' M aUEC';
    return en ? 'over 100M aUEC' : 'plus de 100 M aUEC';
  }

  window.CUSell = { mount:mount, range:range, active:active, clear:function(){ setActive(null); }, now:now, demo:demo };
})();
