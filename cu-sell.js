/* =====================================================================
   COURIERS UNITED · « Où vendre ? »  (composant partagé site + overlay)
   Le joueur choisit sa ressource et sa quantité : on classe les terminaux qui l'achètent,
   du plus cher au moins cher, avec le total, le stock du terminal et l'âge du relevé.
   Données : UEX Corp (relevés de la communauté), via /api/uex (cache serveur 5 min).
     CUSell.mount(el, { lang:function(){ return 'fr'|'en'; }, onEscort:function(info){} })
   Styles : cu-ds.css (section « OÙ VENDRE »).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var TX = {
    fr:{ sys:'Système', res:'Ressource', resPh:'RMC, Quantainium, Laranite…', qty:'Quantité', all:'Tous', quick:'Accès rapide', recent:'Récents',
      fam:{ salvage:'Salvage', mining:'Minage' }, raw:'brut',
      pick:'Choisis une ressource pour voir où la vendre au meilleur prix.', loading:'Recherche des meilleurs prix…', none:'Aucun terminal n\'achète cette ressource dans ce système.',
      err:'Les prix UEX ne répondent pas pour le moment. Réessaie dans un instant.', retry:'Réessayer',
      perScu:'/ SCU', total:'Total', avg:'moy. 7 j', stock:'Stock du terminal', stockHint:'Plus le stock du terminal est bas, plus il peut racheter.',
      lv:['', 'Vide', 'Très bas', 'Bas', 'Moyen', 'Élevé', 'Très élevé', 'Plein'],
      ago:{ now:'à l\'instant', m:'il y a {n} min', h:'il y a {n} h', d:'il y a {n} j' }, old:'relevé ancien', boxes:'Conteneurs',
      escort:'Demander une escorte', uex:'Voir sur UEX', best:'Meilleur prix',
      src:'Données UEX Corp · prix relevés par la communauté, à titre indicatif.', n:'{n} terminaux', more:'Voir {n} de plus' },
    en:{ sys:'System', res:'Commodity', resPh:'RMC, Quantainium, Laranite…', qty:'Quantity', all:'All', quick:'Quick picks', recent:'Recent',
      fam:{ salvage:'Salvage', mining:'Mining' }, raw:'raw',
      pick:'Pick a commodity to see where it sells for the most.', loading:'Looking for the best prices…', none:'No terminal buys this commodity in this system.',
      err:'UEX prices are not responding right now. Try again in a moment.', retry:'Retry',
      perScu:'/ SCU', total:'Total', avg:'7-day avg', stock:'Terminal stock', stockHint:'The lower the terminal stock, the more it can buy.',
      lv:['', 'Empty', 'Very low', 'Low', 'Medium', 'High', 'Very high', 'Full'],
      ago:{ now:'just now', m:'{n} min ago', h:'{n} h ago', d:'{n} d ago' }, old:'old report', boxes:'Containers',
      escort:'Request an escort', uex:'View on UEX', best:'Best price',
      src:'UEX Corp data · prices reported by the community, for guidance only.', n:'{n} terminals', more:'Show {n} more' }
  };
  var QUICK = { salvage:['RMC', 'CMAT'], mining:['QUAN', 'TARA', 'BEXA', 'LARA', 'AGRI', 'GOLD', 'HEPH', 'BORA'] };
  var SYS = ['Stanton', 'Pyro', 'Nyx'], SYS_TONE = { Stanton:'sys-stanton', Pyro:'sys-pyro', Nyx:'sys-nyx' };
  var STALE = 72 * 3600;   // au-delà de 3 jours, un relevé est signalé comme ancien et classé après les récents
  var list = null, listP = null, cache = {};

  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function num(n){ try{ return Math.round(n).toLocaleString('fr-FR').replace(/ /g, ' '); }catch(e){ return String(Math.round(n)); } }
  function lsGet(){ try{ return JSON.parse(localStorage.getItem('cu-sell') || '{}') || {}; }catch(e){ return {}; } }
  function lsSet(o){ try{ localStorage.setItem('cu-sell', JSON.stringify(o)); }catch(e){} }
  function tag(label, tone){ return window.CUKit ? window.CUKit.tag(label, tone) : '<span class="ds-tag">' + label + '</span>'; }

  function loadList(){
    if(list) return Promise.resolve(list);
    if(!listP) listP = fetch('/api/uex?q=commodities').then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); list = j.data; return list; })
      .catch(function(e){ listP = null; throw e; });
    return listP;
  }
  function loadSell(id){
    var c = cache[id];
    if(c && Date.now() - c.at < 240000) return Promise.resolve(c.j);
    return fetch('/api/uex?q=sell&id=' + id).then(function(r){ return r.json(); }).then(function(j){ if(!j || !j.ok) throw new Error('uex'); cache[id] = { at:Date.now(), j:j }; return j; });
  }
  function byCode(code){ return (list || []).filter(function(c){ return c.c === code && !c.raw; })[0] || (list || []).filter(function(c){ return c.c === code; })[0]; }
  function byId(id){ return (list || []).filter(function(c){ return c.id === +id; })[0]; }
  function label(c){ return c.n; }

  function mount(el, opts){
    opts = opts || {};
    el.classList.add('cu-sell-wrap');   // les règles « étroit » suivent la largeur du conteneur (site, téléphone, overlay)
    var L = function(){ var l = opts.lang ? opts.lang() : 'fr'; return TX[l === 'en' ? 'en' : 'fr']; };
    var st = lsGet();
    var S = { id:st.id || 0, qty:st.qty > 0 ? st.qty : 32, sys:st.sys || '', recent:Array.isArray(st.recent) ? st.recent.slice(0, 4) : [], data:null, err:false, busy:false, showAll:false };
    function save(){ lsSet({ id:S.id, qty:S.qty, sys:S.sys, recent:S.recent }); }

    function chips(){
      var t = L(), out = '';
      var ch = function(c){ return c ? '<button type="button" class="cu-sell-chip' + (c.id === S.id ? ' on' : '') + '" data-sell="pick" data-id="' + c.id + '" title="' + esc(c.n) + '">' + esc(c.c || c.n) + (c.raw ? ' <small>' + esc(t.raw) + '</small>' : '') + '</button>' : ''; };
      var rec = S.recent.map(byId).filter(Boolean);
      if(rec.length) out += '<div class="cu-sell-chips"><span>' + esc(t.recent) + '</span>' + rec.map(ch).join('') + '</div>';
      out += '<div class="cu-sell-chips"><span>' + esc(t.fam.salvage) + '</span>' + QUICK.salvage.map(function(k){ return ch(byCode(k)); }).join('') + '</div>';
      out += '<div class="cu-sell-chips"><span>' + esc(t.fam.mining) + '</span>' + QUICK.mining.map(function(k){ return ch(byCode(k)); }).join('') + '</div>';
      return out;
    }
    function shell(){
      var t = L(), cur = byId(S.id);
      el.innerHTML = '<div class="cu-sell">' +
        '<div class="cu-sell-form">' +
          '<label class="cu-sell-f"><span>' + esc(t.res) + '</span><input type="search" list="cuSellList" class="cu-sell-in" placeholder="' + esc(t.resPh) + '" value="' + esc(cur ? label(cur) : '') + '" autocomplete="off" spellcheck="false"></label>' +
          '<datalist id="cuSellList">' + (list || []).map(function(c){ return '<option value="' + esc(label(c)) + '">' + esc(c.c + ' · ' + c.k) + '</option>'; }).join('') + '</datalist>' +
          '<label class="cu-sell-f cu-sell-q"><span>' + esc(t.qty) + '</span><span class="cu-sell-unit"><input type="number" min="1" max="100000" step="1" inputmode="numeric" class="cu-sell-qty" value="' + S.qty + '"><em>SCU</em></span></label>' +
          '<div class="cu-sell-f"><span>' + esc(t.sys) + '</span><div class="lb-seg cu-sell-sys">' + [''].concat(SYS).map(function(s){ return '<button type="button" data-sell="sys" data-v="' + s + '" class="' + (S.sys === s ? 'on' : '') + '">' + esc(s || t.all) + '</button>'; }).join('') + '</div></div>' +
        '</div>' +
        '<div class="cu-sell-quick">' + chips() + '</div>' +
        '<div class="cu-sell-out" aria-live="polite"></div>' +
        '<p class="cu-sell-src">' + esc(t.src) + ' <a href="https://uexcorp.space" target="_blank" rel="noopener">uexcorp.space ↗</a></p>' +
      '</div>';
      paint();
    }
    function ago(s){ var t = L().ago, x = Date.now() / 1000 - s; if(x < 90) return t.now; if(x < 3600) return t.m.replace('{n}', Math.round(x / 60)); if(x < 86400) return t.h.replace('{n}', Math.round(x / 3600)); return t.d.replace('{n}', Math.round(x / 86400)); }
    function gauge(lv){
      var t = L(), tone = lv <= 3 ? 'ok' : lv <= 5 ? 'warn' : 'danger';
      if(!lv) return '';
      return '<span class="cu-sell-gauge tone-' + tone + '" title="' + esc(t.stockHint) + '"><span class="cu-sell-gl">' + esc(t.stock) + '</span><span class="cu-sell-bars" aria-hidden="true">' +
        [1, 2, 3, 4, 5, 6, 7].map(function(i){ return '<i' + (i <= lv ? ' class="on"' : '') + '></i>'; }).join('') + '</span><b>' + esc(t.lv[lv] || '') + '</b></span>';
    }
    function rows(){
      var j = S.data, now = Date.now() / 1000;
      var r = j.data.filter(function(x){ return !S.sys || x.sys === S.sys; });
      var fresh = r.filter(function(x){ return now - x.at <= STALE; }), old = r.filter(function(x){ return now - x.at > STALE; });
      return fresh.concat(old);
    }
    function paint(){
      var t = L(), out = el.querySelector('.cu-sell-out'); if(!out) return;
      if(!S.id){ out.innerHTML = '<p class="cu-sell-msg">' + esc(t.pick) + '</p>'; return; }
      if(S.err){ out.innerHTML = '<p class="cu-sell-msg is-err">' + esc(t.err) + ' <button type="button" class="mk-link" data-sell="retry">' + esc(t.retry) + '</button></p>'; return; }
      if(!S.data || S.data.commodity.id !== S.id){ out.innerHTML = '<p class="cu-sell-msg"><i class="cu-sell-spin" aria-hidden="true"></i>' + esc(t.loading) + '</p>'; return; }
      var r = rows(), now = Date.now() / 1000, c = S.data.commodity;
      if(!r.length){ out.innerHTML = '<p class="cu-sell-msg">' + esc(t.none) + '</p>'; return; }
      var shown = S.showAll ? r : r.slice(0, 8), bestP = r[0].p;
      out.innerHTML = '<div class="cu-sell-head"><b>' + esc(c.n) + '</b><span>' + esc(t.n.replace('{n}', r.length)) + ' · ' + num(S.qty) + ' SCU</span></div>' +
        '<ol class="cu-sell-list">' + shown.map(function(x, i){
          var stale = now - x.at > STALE, total = x.p * S.qty;
          var link = 'https://uexcorp.space/commodities/info/name/' + encodeURIComponent(c.s) + '/tab/locations_buying/id_terminal/' + x.tid + '/highlight/price_last/';
          return '<li class="cu-sell-row' + (stale ? ' is-stale' : '') + (i === 0 && !stale && x.p === bestP ? ' is-best' : '') + '" style="--i:' + i + '">' +
            '<span class="cu-sell-rk">' + (i + 1) + '</span>' +
            '<div class="cu-sell-where"><b title="' + esc(x.t) + '">' + esc(x.t) + '</b><span>' + (x.sys && SYS_TONE[x.sys] ? tag(esc(x.sys), SYS_TONE[x.sys]) : '') + esc(x.loc) + '</span>' +
              '<span class="cu-sell-meta"><time title="' + esc(new Date(x.at * 1000).toLocaleString()) + '">' + esc(ago(x.at)) + (stale ? ' · ' + esc(t.old) : '') + '</time>' + gauge(x.st) + '</span></div>' +
            '<div class="cu-sell-price"><div class="ds-price"><b>' + num(x.p) + '</b><small>aUEC ' + esc(t.perScu) + '</small>' + (x.avg ? '<em>' + esc(t.avg) + ' ' + num(x.avg) + '</em>' : '') + '</div>' +
              '<div class="cu-sell-total"><span>' + esc(t.total) + '</span><b>' + num(total) + '</b><small>aUEC</small></div></div>' +
            '<div class="cu-sell-acts">' + (opts.onEscort ? '<button type="button" class="btn-secondary btn-sm" data-sell="escort" data-i="' + i + '">' + esc(t.escort) + '</button>' : '') +
              '<a class="mk-link" href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(t.uex) + ' ↗</a></div>' +
          '</li>';
        }).join('') + '</ol>' +
        (!S.showAll && r.length > shown.length ? '<button type="button" class="btn-secondary cu-sell-more" data-sell="all">' + esc(t.more.replace('{n}', r.length - shown.length)) + '</button>' : '');
      S.shown = shown;
    }
    function choose(id){
      var c = byId(id); if(!c) return;
      S.id = c.id; S.showAll = false; S.err = false;
      S.recent = [c.id].concat(S.recent.filter(function(x){ return x !== c.id; })).slice(0, 4);
      save();
      var inp = el.querySelector('.cu-sell-in'); if(inp && inp.value !== label(c)) inp.value = label(c);
      el.querySelector('.cu-sell-quick').innerHTML = chips();
      fetchSell();
    }
    function fetchSell(){
      var id = S.id; paint();
      loadSell(id).then(function(j){ if(S.id !== id) return; S.data = j; S.err = false; paint(); })
        .catch(function(){ if(S.id !== id) return; S.err = true; paint(); });
    }
    el.addEventListener('click', function(e){
      var b = e.target.closest('[data-sell]'); if(!b || !el.contains(b)) return;
      var a = b.getAttribute('data-sell');
      if(a === 'pick') choose(+b.getAttribute('data-id'));
      else if(a === 'sys'){ S.sys = b.getAttribute('data-v'); save(); el.querySelectorAll('.cu-sell-sys button').forEach(function(x){ x.classList.toggle('on', x === b); }); S.showAll = false; paint(); }
      else if(a === 'retry'){ S.err = false; fetchSell(); }
      else if(a === 'all'){ S.showAll = true; paint(); }
      else if(a === 'escort'){
        var x = S.shown && S.shown[+b.getAttribute('data-i')]; if(!x || !S.data) return;
        opts.onEscort({ commodity:S.data.commodity.n, code:S.data.commodity.c, qty:S.qty, terminal:x.t, sys:x.sys, loc:x.loc, price:x.p, total:x.p * S.qty });
      }
    });
    el.addEventListener('change', function(e){
      if(e.target.classList.contains('cu-sell-in')){
        var v = e.target.value.trim().toLowerCase(); if(!v) return;
        var c = (list || []).filter(function(x){ return x.n.toLowerCase() === v || (x.c || '').toLowerCase() === v; })[0] || (list || []).filter(function(x){ return x.n.toLowerCase().indexOf(v) === 0; })[0];
        if(c) choose(c.id);
      }
    });
    el.addEventListener('input', function(e){
      if(e.target.classList.contains('cu-sell-qty')){ var n = Math.max(1, Math.min(100000, parseInt(e.target.value, 10) || 0)); if(n){ S.qty = n; save(); if(S.data) paint(); } }
      else if(e.target.classList.contains('cu-sell-in')){
        var v = e.target.value.trim().toLowerCase();
        var c = (list || []).filter(function(x){ return x.n.toLowerCase() === v; })[0];
        if(c && c.id !== S.id) choose(c.id);
      }
    });
    el.innerHTML = '<p class="cu-sell-msg"><i class="cu-sell-spin" aria-hidden="true"></i>' + esc(L().loading) + '</p>';
    loadList().then(function(){ shell(); if(S.id && byId(S.id)) fetchSell(); else { S.id = 0; paint(); } })
      .catch(function(){ el.innerHTML = '<p class="cu-sell-msg is-err">' + esc(L().err) + '</p>'; });
    return { refresh:function(){ if(list) shell(); }, pick:choose };
  }

  // fourchette de valeur pour une annonce publique (on n'affiche pas le montant exact d'une cargaison)
  function range(v, lang){
    var M = 1e6, en = lang === 'en';
    if(v < M) return en ? 'under 1M aUEC' : 'moins d\'1 M aUEC';
    var steps = [1, 5, 10, 25, 50, 100];
    for(var i = 0; i < steps.length - 1; i++) if(v < steps[i + 1] * M) return steps[i] + '–' + steps[i + 1] + ' M aUEC';
    return en ? 'over 100M aUEC' : 'plus de 100 M aUEC';
  }

  window.CUSell = { mount:mount, range:range };
})();
