/* =====================================================================
   COURIERS UNITED · Funnel  (brique du design system, site + overlay)
   Un parcours en étapes : une question par écran, une barre d'étapes qui se remplit et rappelle les choix,
   des transitions animées (coupées si « animations réduites »). Styles : cu-ds.css, section « FUNNEL ».

   1) Parcours construit en JS
     var f = CUFunnel.create(el, { lang:function(){ return 'fr'|'en'; }, steps:[{ key, label:{ fr, en } }, …],
                                   render:function(key, body, f){ … }, cls:'…', pts:{ étape:'rock' } });   pts : l'objet en points affiché à droite, étape par étape
     f.go(i | key) · f.next() · f.back() · f.set(key, résumé) (texte sous l'étape dans la barre) · f.steps(liste) (change la suite)
     f.at() → clé de l'étape affichée · f.el · f.destroy()
   2) Formulaire existant découpé en étapes (aperçu en direct conservé à côté)
     CUFunnel.paginate(form, { lang, groups:[{ el, label:{ fr, en }, check:function(){ return true|false } }], foot:élémentDuBoutonFinal })
   Morceaux de contenu (chaînes HTML), tous dans la DA :
     CUFunnel.head(n, titre)           → numéro + question (.ds-fn-k / .ds-fn-q)
     CUFunnel.search(ph, valeur)       → champ de recherche (.ds-fn-search)
     CUFunnel.choices([{ k, ic, t, s }]) → grandes cartes de choix (.ds-fn-choice)
     CUFunnel.media([{ k, img, t, s, on }]) → cartes photo (.ds-fn-mc), image allégée via CUFunnel.img(url, largeur)
     CUFunnel.rows([{ k, t, s, dot, side, tone:'up'|'down', on }]) → liste (.ds-fn-row ; tone colore le chiffre de droite)
     CUFunnel.scan(texte)              → radar d'attente en points (.ds-fn-scan, <cu-pt k="scan">)
     CUFunnel.count(el)                → fait défiler les nombres [data-fn-n] jusqu'à leur valeur
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function txt(v, l){ return v && typeof v === 'object' ? (v[l] || v.fr || '') : (v || ''); }
  function reduced(){ try{ return window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){ return false; } }
  function num(n){ try{ return Math.round(n).toLocaleString('fr-FR').replace(/[  ]/g, ' '); }catch(e){ return String(Math.round(n)); } }
  var T = { fr:{ next:'Continuer', back:'Retour', step:'Étape' }, en:{ next:'Continue', back:'Back', step:'Step' } };

  /* image allégée : Vercel la redimensionne et la convertit en WebP (cache CDN, rien dans la base) ; ailleurs, l'image d'origine */
  var OPT = /couriers-united|vercel\.app$/.test(location.hostname);
  function img(url, w){ if(!url) return ''; return OPT ? '/_vercel/image?url=' + encodeURIComponent(url) + '&w=' + (w || 640) + '&q=60' : url; }

  /* ---------- morceaux de contenu ---------- */
  function head(n, title){ return '<p class="ds-fn-k">' + (n < 10 ? '0' : '') + n + '</p><h2 class="ds-fn-q">' + title + '</h2>'; }
  function search(ph, v){ return '<label class="ds-fn-search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/></svg><input type="search" data-fn-q placeholder="' + esc(ph) + '" value="' + esc(v || '') + '" autocomplete="off" spellcheck="false" aria-label="' + esc(ph) + '"></label>'; }
  function choices(list, cls){
    return '<div class="ds-fn-choices' + (cls ? ' ' + cls : '') + '">' + list.map(function(c, i){
      return '<button type="button" class="ds-fn-choice" data-fn-pick="' + esc(c.k) + '" style="--i:' + i + '">' +
        '<span class="ds-fn-choice-ic">' + (window.CUDots ? CUDots.icon(c.ic || 'crate') : '<svg viewBox="0 0 24 24" aria-hidden="true">' + (c.ic || '') + '</svg>') + '</span>' +
        '<b>' + esc(c.t) + '</b><span>' + esc(c.s || '') + '</span><i class="ds-fn-go" aria-hidden="true">→</i></button>';
    }).join('') + '</div>';
  }
  function media(list){
    if(!list.length) return '';
    return '<div class="ds-fn-media">' + list.map(function(c, i){
      var src = img(c.img, 640);
      return '<button type="button" class="ds-fn-mc' + (c.on ? ' is-on' : '') + '" data-fn-pick="' + esc(c.k) + '" style="--i:' + i + '" aria-pressed="' + !!c.on + '">' +
        (src ? '<img src="' + esc(src) + '" data-src0="' + esc(c.img) + '" alt="" loading="lazy" decoding="async">' : '') +
        '<span class="ds-fn-mc-tx"><b title="' + esc(c.t) + '">' + esc(c.t) + '</b><span>' + c.s + '</span></span><i class="ds-fn-check" aria-hidden="true"></i></button>';
    }).join('') + '</div>';
  }
  function rows(list, head){
    if(!list.length) return '';
    return (head ? '<p class="ds-fn-rh">' + esc(head) + '</p>' : '') + '<div class="ds-fn-rows">' + list.map(function(r, i){
      return '<button type="button" class="ds-fn-row' + (r.on ? ' is-on' : '') + '" data-fn-pick="' + esc(r.k) + '" style="--i:' + i + (r.dot ? ';--dot:' + r.dot : '') + '">' +
        '<i class="ds-fn-dot" aria-hidden="true"></i><b>' + esc(r.t) + '</b><span>' + esc(r.s || '') + '</span>' + (r.side ? '<em' + (r.tone ? ' class="is-' + esc(r.tone) + '"' : '') + '>' + esc(r.side) + '</em>' : '') + '<i class="ds-fn-go" aria-hidden="true">›</i></button>';
    }).join('') + '</div>';
  }
  function scan(t){ return '<div class="ds-fn-scan" role="status"><cu-pt k="scan" class="pt-scan"></cu-pt><p>' + t + '</p></div>'; }
  /* nombres qui défilent jusqu'à leur valeur (data-fn-n) */
  function count(root){
    var els = [].slice.call(root.querySelectorAll('[data-fn-n]')); if(!els.length) return;
    if(reduced()){ els.forEach(function(e){ e.textContent = num(+e.getAttribute('data-fn-n')); }); return; }
    var t0 = 0, dur = 1100;
    function step(now){
      if(!t0) t0 = now; var p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 3);
      els.forEach(function(e){ e.textContent = num(+e.getAttribute('data-fn-n') * k); });
      if(p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  /* image allégée introuvable : on reprend l'originale */
  d.addEventListener('error', function(e){
    var t = e.target; if(!t || t.tagName !== 'IMG' || !t.closest || !t.closest('.ds-fn')) return;
    var o = t.getAttribute('data-src0');
    if(o && t.src.indexOf('/_vercel/image') !== -1) t.src = o; else t.remove();
  }, true);

  /* ---------- parcours ---------- */
  function rail(f){
    var l = f.L();
    return f.list.map(function(s, i){
      var st = i < f.i ? 'is-done' : i === f.i ? 'is-on' : 'is-todo', can = i < f.i;
      return '<button type="button" class="ds-fn-seg ' + st + '"' + (can ? ' data-fn-go="' + i + '"' : ' tabindex="-1"') + ' aria-current="' + (i === f.i ? 'step' : 'false') + '">' +
        '<i aria-hidden="true"></i><span>' + esc(txt(s.label, l)) + '</span><b>' + esc(f.sum[s.key] || '') + '</b></button>';
    }).join('');
  }
  function create(el, o){
    var f = { el:el, o:o, list:o.steps.slice(), i:0, sum:{}, dir:1, L:function(){ return o.lang && o.lang() === 'en' ? 'en' : 'fr'; } };
    el.classList.add('ds-fn'); if(o.cls) el.classList.add(o.cls);
    el.innerHTML = '<nav class="ds-fn-rail" aria-label="' + esc(T[f.L()].step) + '"></nav><div class="ds-fn-stage"></div>';
    var railEl = el.querySelector('.ds-fn-rail'), stage = el.querySelector('.ds-fn-stage');
    function paintRail(){ railEl.style.setProperty('--n', f.list.length); railEl.innerHTML = rail(f); }
    function show(){
      paintRail();
      var s = f.list[f.i], body = d.createElement('section');
      body.className = 'ds-fn-step ' + (f.dir < 0 ? 'is-back' : 'is-fwd'); body.setAttribute('data-step', s.key);
      stage.innerHTML = ''; stage.appendChild(body);
      o.render(s.key, body, f);
      if(o.pts && window.CUDots) CUDots.side(el, o.pts[s.key] || '');   // le compagnon en points, dans la place libre à droite
      // étape suivante hors de l'écran (téléphone, longue liste) : on remonte en haut du parcours
      if(f.shown){ var r = el.getBoundingClientRect(); if(r.top < 0) try{ el.scrollIntoView({ behavior:reduced() ? 'auto' : 'smooth', block:'start' }); }catch(e){} }
      f.shown = true;
    }
    f.go = function(k){ var i = typeof k === 'number' ? k : f.list.map(function(s){ return s.key; }).indexOf(k); if(i < 0 || i >= f.list.length) return; f.dir = i >= f.i ? 1 : -1; f.i = i; show(); };
    f.next = function(){ f.go(Math.min(f.list.length - 1, f.i + 1)); };
    f.back = function(){ if(f.i > 0) f.go(f.i - 1); };
    f.at = function(){ return f.list[f.i].key; };
    f.set = function(k, v){ f.sum[k] = v; paintRail(); };
    f.steps = function(list){ f.list = list.slice(); paintRail(); };
    f.repaint = show;
    f.destroy = function(){ el.innerHTML = ''; el.classList.remove('ds-fn'); };
    railEl.addEventListener('click', function(e){ var b = e.target.closest('[data-fn-go]'); if(b) f.go(+b.getAttribute('data-fn-go')); });
    show();
    return f;
  }

  /* ---------- formulaire existant en étapes ----------
     groups : [{ el, label:{ fr, en }, q:{ fr, en } (question, mot clé en <span>), check(), skip(), sum() }]
     foot   : bloc du bouton final (affiché à la dernière étape) · onStep(i) : appelé à chaque étape
     rail   : { host, before } → la barre d'étapes en tête de la page (page pleine, comme Commerce)
     pre    : { label, sum(), go() } → segment déjà fait en tête de barre (ex. « Créer · Annonce »), un clic appelle go() */
  function paginate(form, o){
    if(!form) return null;
    if(form.__fn) return form.__fn;
    var L = function(){ return o.lang && o.lang() === 'en' ? 'en' : 'fr'; };
    var all = o.groups.filter(function(g){ return g.el; }), i = 0;
    form.classList.add('ds-fn', 'ds-fn-form');
    // barre d'étapes : en tête du formulaire, ou en tête de la page (o.rail = { host, before }) pour couvrir aussi l'aperçu
    var railEl = d.createElement('nav'); railEl.className = 'ds-fn-rail';
    if(o.rail && o.rail.host){ o.rail.host.insertBefore(railEl, o.rail.before || o.rail.host.firstChild); o.rail.host.classList.add('ds-fn-page'); }
    else form.insertBefore(railEl, form.firstChild);
    var nav = d.createElement('div'); nav.className = 'ds-fn-nav';
    nav.innerHTML = '<button type="button" class="btn-secondary" data-fn="back"></button><button type="button" class="btn-primary" data-fn="next"></button>';
    var foot = o.foot; if(foot && foot.parentNode) foot.parentNode.insertBefore(nav, foot); else form.appendChild(nav);
    all.forEach(function(g){
      g.el.classList.add('ds-fn-part');
      if(g.el.tagName === 'DETAILS') g.el.open = true;
      if(g.q){ g.head = d.createElement('div'); g.head.className = 'ds-fn-head'; g.el.insertBefore(g.head, g.el.firstChild); }
    });
    function list(){ return all.filter(function(g){ return !(g.skip && g.skip()); }); }
    function paint(dir){
      var l = L(), gs = list();
      if(i >= gs.length) i = gs.length - 1;
      railEl.style.setProperty('--n', gs.length + (o.pre ? 1 : 0));
      railEl.innerHTML = (o.pre ? '<button type="button" class="ds-fn-seg is-done has-v" data-fn-pre><i aria-hidden="true"></i><span>' + esc(txt(o.pre.label, l)) + '</span><b>' + esc(o.pre.sum ? o.pre.sum() || '' : '') + '</b></button>' : '') + gs.map(function(g, k){
        var st = k < i ? 'is-done' : k === i ? 'is-on' : 'is-todo';
        return '<button type="button" class="ds-fn-seg ' + st + (g.sum && g.sum() ? ' has-v' : '') + '" data-fn-go="' + k + '" aria-current="' + (k === i ? 'step' : 'false') + '"><i aria-hidden="true"></i><span>' + esc(txt(g.label, l)) + '</span><b>' + esc(g.sum ? g.sum() || '' : '') + '</b></button>';
      }).join('');
      all.forEach(function(g){ var k = gs.indexOf(g), on = k === i; g.el.hidden = !on;
        if(g.head) g.head.innerHTML = head(k + 1 + (o.pre ? 1 : 0), txt(g.q, l));
        if(on && dir){ g.el.classList.remove('is-fwd', 'is-back'); void g.el.offsetWidth; g.el.classList.add(dir < 0 ? 'is-back' : 'is-fwd'); }
      });
      var last = i === gs.length - 1;
      var bk = nav.querySelector('[data-fn="back"]'), nx = nav.querySelector('[data-fn="next"]');
      bk.textContent = '‹ ' + T[l].back; bk.hidden = i === 0;
      // dernière étape : « Retour » rejoint le bouton final (une seule ligne d'actions)
      if(last && foot){ if(bk.parentNode !== foot) foot.insertBefore(bk, foot.firstChild); bk.classList.add('ds-fn-back'); }
      else if(bk.parentNode !== nav){ nav.insertBefore(bk, nx); bk.classList.remove('ds-fn-back'); }
      nx.textContent = T[l].next + ' ›'; nx.hidden = last;
      nav.hidden = last && !!foot;
      if(foot) foot.classList.toggle('ds-fn-off', !last);
      form.setAttribute('data-fn-step', i);
      if(o.onStep) try{ o.onStep(i, gs[i]); }catch(e){}
    }
    function go(k){
      var gs = list(); k = Math.max(0, Math.min(gs.length - 1, k));
      if(k > i){ for(var j = i; j < k; j++){ if(gs[j].check && !gs[j].check()){ k = j; break; } } }
      if(k === i) return paint(0);
      var dir = k > i ? 1 : -1; i = k; paint(dir);
      var top = railEl.getBoundingClientRect().top; if(top < 0) try{ railEl.scrollIntoView({ behavior:reduced() ? 'auto' : 'smooth', block:'start' }); }catch(e){}
      var f0 = gs[i].el.querySelector('input:not([type=hidden]):not([type=radio]):not([type=checkbox]):not([type=file]), textarea'); if(f0 && dir > 0 && !('ontouchstart' in window)) setTimeout(function(){ try{ f0.focus({ preventScroll:true }); }catch(e){} }, 250);
    }
    nav.addEventListener('click', function(e){ var b = e.target.closest('[data-fn]'); if(!b) return; go(i + (b.getAttribute('data-fn') === 'next' ? 1 : -1)); });
    railEl.addEventListener('click', function(e){ if(e.target.closest('[data-fn-pre]') && o.pre && o.pre.go){ o.pre.go(); return; } var b = e.target.closest('[data-fn-go]'); if(b) go(+b.getAttribute('data-fn-go')); });
    // Entrée dans un champ simple : étape suivante (pas de publication par erreur avant la dernière étape)
    form.addEventListener('keydown', function(e){ if(e.key === 'Enter' && e.target.tagName === 'INPUT' && i < list().length - 1 && !d.querySelector('.ds-combo-list:not([hidden])')){ e.preventDefault(); go(i + 1); } });
    function sums(){ var b = railEl.querySelectorAll('.ds-fn-seg:not([data-fn-pre]) b'); list().forEach(function(g, k){ if(g.sum && b[k]){ b[k].textContent = g.sum() || ''; b[k].parentNode.classList.toggle('has-v', !!b[k].textContent); } }); }
    form.addEventListener('input', function(e){ if(e.target.classList && e.target.classList.contains('is-err')) e.target.classList.remove('is-err'); sums(); });
    form.addEventListener('change', function(e){ if(e.target.classList && e.target.classList.contains('is-err')) e.target.classList.remove('is-err'); sums(); });
    var api = { go:go, next:function(){ go(i + 1); }, reset:function(){ i = 0; paint(1); }, at:function(){ return i; }, repaint:function(){ paint(0); } };
    form.__fn = api; paint(1);
    return api;
  }

  window.CUFunnel = { create:create, paginate:paginate, head:head, search:search, choices:choices, media:media, rows:rows, scan:scan, count:count, img:img, esc:esc, num:num, reduced:reduced };
})();
