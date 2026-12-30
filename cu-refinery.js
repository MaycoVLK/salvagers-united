/* =====================================================================
   COURIERS UNITED · Raffinerie (site + overlay)
   Le joueur note ce qu'il vient de déposer à la raffinerie en jeu : où, quel minerai, temps restant.
   - un parcours CUFunnel (même modèle que Commerce) : Lieu → Minerai → Temps restant → Lancé ;
   - un compte à rebours par ressource dans « Priorités » (dashboard du site et de l'overlay) ;
   - une notification persistante quand c'est prêt : elle ne disparaît qu'au clic, partout (ack_at en base) ;
   - un petit compte à rebours discret (pastille) tant qu'une ressource raffine.
   Données : table refinery_jobs (sql/2026-12-11-raffinerie.sql), propriétaire uniquement. Sans compte (ou avant le SQL),
   tout reste sur l'appareil. Site et overlay se tiennent à jour entre eux par le localStorage (même domaine).
   API : CURefinery.init({ sb, lang, toast, onReady, onOpen, pillHost }) (overlay ; le site démarre seul)
         .mount(el, { lang, onDone }) → parcours · .list() · .prio(lang) · .cd(job) / .bar(job) (HTML mis à jour chaque seconde)
         .open() · .ack(id) · .remove(id) · .load()
   Styles : cu-ds.css, section « RAFFINERIE ».
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{ s:{ where:'Lieu', mat:'Minerai', time:'Temps', done:'Lancé' },
      where:'Où <span>raffines-tu</span> ?', wherePh:'Station, ex. ARC-L1, Checkmate…', mat:'Quel <span>minerai</span> ?', matPh:'Quantanium, Gold, Laranite…',
      time:'Temps <span>restant</span> ?', timeL:'Lis-le au terminal de la raffinerie, puis lance le compte à rebours.', h:'h', m:'min',
      readyAt:'Prêt vers {t}', readyAtT:'Prêt demain vers {t}', readyAtD:'Prêt {d} vers {t}', start:'Lancer le compte à rebours', use:'Utiliser « {q} »', useS:'Pas dans la liste',
      recent:'Récents', all:'Raffineries', allY:'Raffineries · rendement {m}', yieldN:'Rendement de cette raffinerie pour ce minerai (UEX)', ores:'Minerais', none:'Rien trouvé.',
      doneQ:'C\'est <span>lancé</span>', doneL:'Tu seras prévenu ici et dans l\'overlay dès que c\'est prêt. La notification reste jusqu\'à ce que tu cliques dessus.',
      again:'+ Un autre minerai ici', fin:'Terminé', board:'En raffinage', ready:'Prêt', readyS:'à récupérer', got:'Récupéré', ackT:'Clique une fois récupéré en jeu', del:'Retirer',
      nTitle:'Raffinerie · prêt', nText:'{m} est prêt à {l}.', nHint:'Clique pour fermer', pill:'Raffinerie', more:'+{n}',
      err:'Impossible d\'enregistrer pour le moment, réessaie.', limit:'30 ressources en cours au maximum.', long:'14 jours au maximum.', local:'Connecte-toi pour retrouver tes timers sur l\'overlay et tes autres appareils.' },
    en:{ s:{ where:'Location', mat:'Material', time:'Time', done:'Started' },
      where:'Where are you <span>refining</span>?', wherePh:'Station, e.g. ARC-L1, Checkmate…', mat:'Which <span>material</span>?', matPh:'Quantanium, Gold, Laranite…',
      time:'Time <span>remaining</span>?', timeL:'Read it on the refinery terminal, then start the countdown.', h:'h', m:'min',
      readyAt:'Ready around {t}', readyAtT:'Ready tomorrow around {t}', readyAtD:'Ready {d} around {t}', start:'Start the countdown', use:'Use “{q}”', useS:'Not in the list',
      recent:'Recent', all:'Refineries', allY:'Refineries · {m} yield', yieldN:'This refinery\'s yield for this ore (UEX)', ores:'Ores', none:'Nothing found.',
      doneQ:'It\'s <span>running</span>', doneL:'You\'ll be notified here and in the overlay as soon as it\'s ready. The notification stays until you click it.',
      again:'+ Another material here', fin:'Done', board:'Refining', ready:'Ready', readyS:'to collect', got:'Collected', ackT:'Click once collected in game', del:'Remove',
      nTitle:'Refinery · ready', nText:'{m} is ready at {l}.', nHint:'Click to dismiss', pill:'Refinery', more:'+{n}',
      err:'Couldn\'t save right now, try again.', limit:'30 running jobs at most.', long:'14 days at most.', local:'Sign in to see your timers in the overlay and on your other devices.' }
  };
  // si UEX ne répond pas : les stations de raffinage connues (la saisie libre reste possible)
  var FALLBACK = [
    ['ARC-L1 Wide Forest Station','Stanton','ArcCorp'], ['ARC-L2 Lively Pathway Station','Stanton','ArcCorp'], ['ARC-L4 Faint Glen Station','Stanton','ArcCorp'],
    ['CRU-L1 Ambitious Dream Station','Stanton','Crusader'], ['HUR-L1 Green Glade Station','Stanton','Hurston'], ['HUR-L2 Faithful Dream Station','Stanton','Hurston'],
    ['MIC-L1 Shallow Frontier Station','Stanton','microTech'], ['MIC-L2 Long Forest Station','Stanton','microTech'], ['MIC-L5 Modern Icarus Station','Stanton','microTech'],
    ['Pyro Gateway (Stanton)','Stanton',''], ['Nyx Gateway (Stanton)','Stanton',''], ['Terra Gateway (Stanton)','Stanton',''],
    ['Checkmate','Pyro',''], ['Orbituary','Pyro',''], ['Ruin Station','Pyro',''], ['Stanton Gateway (Pyro)','Pyro',''], ['Nyx Gateway (Pyro)','Pyro',''],
    ['Levski','Nyx','Delamar'], ['Stanton Gateway (Nyx)','Nyx',''], ['Pyro Gateway (Nyx)','Nyx','']
  ].map(function(r){ return { n:r[0], sys:r[1], ctx:r[2] }; });
  var ORES = ['Agricium','Aluminum','Beryl','Bexalite','Borase','Construction Material Rubble','Construction Material Salvage','Copper','Corundum','Gold','Hephaestanite','Ice','Iron','Laranite','Lindinium','Quantainium','Quartz','Savrilium','Silicon','Taranite','Tin','Titanium','Torite','Tungsten'];
  var SYS_COL = { Stanton:'var(--sys-stanton, #52b6ff)', Pyro:'var(--sys-pyro, #ff7448)', Nyx:'var(--sys-nyx, #b08cff)' };
  var ICON = '<path d="M5 21V10l4 3V9l4 3V7l6 4v10z"/><path d="M15 4c0-1.2 1-2 2-2M19 5c0-1 .6-1.6 1.4-1.8"/><path d="M8 17h2M13 17h2"/>';

  var C = { lang:function(){ return 'fr'; } }, SB = null, me = null, dbOk = true, jobs = [], loadedAt = 0, started = false;
  var inFrame = (function(){ try{ return w.self !== w.top; }catch(e){ return true; } })();   // le site affiché dans l'overlay : l'overlay notifie lui-même
  function L(){ return TX[C.lang && C.lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function ls(k, v){ try{ if(arguments.length === 1) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); }catch(e){ return null; } }
  function key(){ return 'cu-rf:' + (me || 'local'); }
  function cached(){ var v = ls(key()); return Array.isArray(v) ? v.filter(function(j){ return j && j.id && j.ends_at; }) : []; }
  function F(){ return w.CUFunnel; }
  function ms(j){ return new Date(j.ends_at).getTime() - Date.now(); }
  function isReady(j){ return ms(j) <= 0; }
  function sorted(){ return jobs.filter(function(j){ return !j.ack_at; }).sort(function(a, b){ return new Date(a.ends_at) - new Date(b.ends_at); }); }
  function emit(){ try{ w.dispatchEvent(new CustomEvent('cu-refinery')); }catch(e){} }
  function save(){ ls(key(), jobs); emit(); tick(); }

  /* ---------------------------------------------------------------- temps */
  function clock(t){ var l = C.lang && C.lang() === 'en' ? 'en-GB' : 'fr-FR'; try{ return new Intl.DateTimeFormat(l, { hour:'2-digit', minute:'2-digit' }).format(t); }catch(e){ return ''; } }
  function left(x){
    if(x <= 0) return '00:00:00';
    var s = Math.ceil(x / 1000), dd = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60;
    function p(v){ return (v < 10 ? '0' : '') + v; }
    return (dd ? dd + (C.lang && C.lang() === 'en' ? 'd ' : 'j ') : '') + p(h) + ':' + p(m) + ':' + p(ss);
  }
  function pct(j){ var s = new Date(j.created_at || j.ends_at).getTime(), e = new Date(j.ends_at).getTime(); if(e <= s) return 1; return Math.max(0, Math.min(1, (Date.now() - s) / (e - s))); }
  // morceaux mis à jour chaque seconde (le texte entre <!--cd--> est ignoré par le dashboard pour décider d'un nouveau rendu)
  function cd(j){ return '<span class="cu-rf-cd" data-rf-cd="' + esc(j.ends_at) + '"><!--cd-->' + esc(isReady(j) ? L().ready : left(ms(j))) + '<!--/cd--></span>'; }
  function bar(j){ return '<span class="cu-rf-bar' + (isReady(j) ? ' is-ready' : '') + '" data-rf-s="' + esc(j.created_at || '') + '" data-rf-e="' + esc(j.ends_at) + '" style="--p:' + pct(j).toFixed(4) + '"><i></i></span>'; }
  function paint(root){
    [].forEach.call((root || d).querySelectorAll('[data-rf-cd]'), function(el){ var x = new Date(el.getAttribute('data-rf-cd')).getTime() - Date.now(); el.innerHTML = '<!--cd-->' + esc(x <= 0 ? L().ready : left(x)) + '<!--/cd-->'; });
    [].forEach.call((root || d).querySelectorAll('[data-rf-e]'), function(el){ var j = { created_at:el.getAttribute('data-rf-s'), ends_at:el.getAttribute('data-rf-e') }; el.style.setProperty('--p', pct(j).toFixed(4)); el.classList.toggle('is-ready', isReady(j)); });
  }

  /* ---------------------------------------------------------------- données */
  function client(){ if(SB) return SB; try{ /* global sb */ if(typeof sb !== 'undefined' && sb && sb.from) return sb; }catch(e){} return null; }
  function errCode(e){ var m = (e && (e.message || '')) + ''; if(/refinery_limit/.test(m)) return 'limit'; if(/refinery_too_long/.test(m)) return 'long'; return 'err'; }
  function noTable(e){ return !!e && (e.code === '42P01' || e.code === 'PGRST205' || /refinery_jobs/.test(e.message || '') && /does not exist|schema cache/.test(e.message || '')); }
  function load(){
    var c = client();
    if(!me || !c || !dbOk){ jobs = cached(); loadedAt = Date.now(); save(); return Promise.resolve(sorted()); }
    loadedAt = Date.now();
    return c.from('refinery_jobs').select('id,location,material,scu,ends_at,ack_at,created_at').is('ack_at', null).order('ends_at', { ascending:true }).then(function(r){
      if(r.error){ if(noTable(r.error)){ dbOk = false; return load(); } throw r.error; }
      jobs = Array.isArray(r.data) ? r.data : []; save(); return migrate().then(sorted);
    }).catch(function(){ var c0 = cached(); if(c0.length) jobs = c0; save(); return sorted(); });
  }
  // ressources notées sans compte sur cet appareil : envoyées dans le compte à la connexion
  function migrate(){
    var loc = (ls('cu-rf:local') || []).filter(function(j){ return !j.ack_at && ms(j) > -86400e3; }), c = client();
    if(!loc.length || !me || !dbOk || !c) return Promise.resolve();
    return c.from('refinery_jobs').insert(loc.map(function(j){ return { location:j.location, material:j.material, ends_at:j.ends_at }; })).select('id,location,material,scu,ends_at,ack_at,created_at').then(function(r){
      if(!r.error){ ls('cu-rf:local', []); jobs = jobs.concat(Array.isArray(r.data) ? r.data : []); save(); }
    });
  }
  function add(o){
    var c = client(), row = { location:o.location, material:o.material, ends_at:new Date(Date.now() + o.mins * 60000).toISOString() };
    if(me && c && dbOk){
      return c.from('refinery_jobs').insert(row).select('id,location,material,scu,ends_at,ack_at,created_at').single().then(function(r){
        if(r.error){ if(noTable(r.error)){ dbOk = false; return add(o); } throw r.error; }
        var row = Array.isArray(r.data) ? r.data[0] : r.data; if(!row || !row.id) throw new Error('no_row');
        jobs.push(row); save(); return row;
      });
    }
    if(sorted().length >= 30) return Promise.reject(new Error('refinery_limit'));
    row.id = 'l' + Date.now().toString(36); row.created_at = new Date().toISOString(); jobs.push(row); save();
    return Promise.resolve(row);
  }
  function patchLocal(id, fn){ jobs = jobs.filter(function(j){ return j.id !== id || fn(j); }); save(); }
  function ack(id){
    patchLocal(id, function(j){ j.ack_at = new Date().toISOString(); return false; });
    unnotify(id);
    var c = client(); if(me && c && dbOk && String(id).charAt(0) !== 'l') c.from('refinery_jobs').update({ ack_at:new Date().toISOString() }).eq('id', id).then(function(){}, function(){});
  }
  function remove(id){
    patchLocal(id, function(){ return false; });
    unnotify(id);
    var c = client(); if(me && c && dbOk && String(id).charAt(0) !== 'l') c.from('refinery_jobs').delete().eq('id', id).then(function(){}, function(){});
  }

  /* ---------------------------------------------------------------- notifications persistantes + pastille */
  var stack = null, notes = {}, fired = ls('cu-rf-fired') || {}, pill = null;
  // téléphone : pas de notification par-dessus le site ; la ressource prête se retire depuis « Priorités » du dashboard
  function phone(){ try{ return !C.pillHost && w.matchMedia('(max-width: 899.98px)').matches; }catch(e){ return false; } }
  function notify(j){
    if(inFrame || notes[j.id] || phone()) return;
    if(!stack){ stack = d.createElement('div'); stack.className = 'cu-rf-stack'; stack.setAttribute('aria-live', 'assertive'); d.body.appendChild(stack); }
    var t = L(), n = d.createElement('div');
    n.className = 'cu-notice cu-rf-note'; n.setAttribute('role', 'alert'); n.setAttribute('tabindex', '0'); n.title = t.nHint;
    n.innerHTML = '<i><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON + '</svg></i><div><b>' + esc(t.nTitle) + '</b><p>' + esc(t.nText.replace('{m}', j.material).replace('{l}', j.location)) + '</p><small>' + esc(t.nHint) + '</small></div>' +
      '<button type="button" aria-label="' + esc(t.nHint) + '">✕</button>';
    n.addEventListener('click', function(){ ack(j.id); });
    n.addEventListener('keydown', function(e){ if(e.key === 'Enter' || e.key === ' '){ e.preventDefault(); ack(j.id); } });
    stack.appendChild(n); notes[j.id] = n;
    requestAnimationFrame(function(){ n.classList.add('in'); });
    // première fois seulement (pas à chaque rechargement de page) : son / alerte de l'hôte
    if(!fired[j.id]){ fired[j.id] = Date.now(); ls('cu-rf-fired', fired); if(C.onReady) try{ C.onReady(j); }catch(e){} }
  }
  function unnotify(id){ var n = notes[id]; if(!n) return; delete notes[id]; n.classList.remove('in'); setTimeout(function(){ n.remove(); }, 260); }
  function paintPill(list){
    if(inFrame) return;
    var host = C.pillHost || d.body, run = list.filter(function(j){ return !isReady(j); });
    var hide = !run.length || (w.CU && w.CU.current && w.CU.current() === 'refinery') || (C.pillHide && C.pillHide());
    if(hide){ if(pill) pill.hidden = true; return; }
    if(!pill){
      pill = d.createElement('button'); pill.type = 'button'; pill.className = 'cu-rf-pill' + (C.pillHost ? ' cu-mp-pill' : '');   // overlay : rangée avec la radio (zone cliquable en jeu)
      pill.addEventListener('click', function(){ open(); });
    }
    if(pill.parentNode !== host) host.appendChild(pill);
    var j = run[0], t = L();
    pill.hidden = false; pill.title = t.pill + ' · ' + j.material + ' · ' + j.location;
    var sig = j.id + '|' + run.length + '|' + t.pill;
    if(pill.__sig !== sig){
      pill.__sig = sig;
      pill.innerHTML = '<span class="cu-rf-pi"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON + '</svg></span><span class="cu-rf-pt"><small>' + esc(t.pill) + (run.length > 1 ? ' · ' + esc(t.more.replace('{n}', run.length - 1)) : '') + '</small><b>' + esc(j.material) + '</b></span>' + cd(j) + bar(j);
    }
  }
  var wasReady = {};
  function tick(){
    var list = sorted(), change = false;
    list.forEach(function(j){ var r = isReady(j); if(r){ notify(j); if(!wasReady[j.id]){ wasReady[j.id] = 1; change = true; } } });
    Object.keys(notes).forEach(function(id){ if(!list.some(function(j){ return j.id === id; })) unnotify(id); });
    paintPill(list);
    paint(d);
    if(change) emit();
  }

  /* ---------------------------------------------------------------- dashboard : « Priorités » */
  function prio(lang){
    var t = TX[lang === 'en' ? 'en' : 'fr'];
    return sorted().map(function(j){
      var r = isReady(j);
      return { id:j.id, ready:r, hot:r, w:r ? 4 : 1, t:j.material, loc:j.location, job:j };
    });
  }

  /* ---------------------------------------------------------------- listes (lieux, minerais) */
  var places = null, ores = null, apiOres = null;
  function getJSON(u){ return fetch(u).then(function(r){ if(!r.ok) throw new Error(r.status); return r.json(); }); }
  function loadPlaces(){
    if(places) return Promise.resolve(places);
    return getJSON('/api/uex?q=refineries').then(function(j){
      places = j && j.data && j.data.length ? j.data : FALLBACK;
      if(j && j.ores && j.ores.length) apiOres = j.ores;   // exactement ce que les raffineries acceptent (minerais, Construction Material…)
      return places;
    }, function(){ places = FALLBACK; return places; });
  }
  function loadOres(){
    if(ores) return Promise.resolve(ores);
    if(apiOres){ ores = apiOres.map(function(n){ return { n:n, c:'' }; }); return Promise.resolve(ores); }
    var base = function(n){ return String(n).replace(/\s*\((ore|raw)\)\s*$/i, '').trim(); };
    var p = w.CUSell && w.CUSell.loadList ? w.CUSell.loadList() : Promise.reject();
    return p.then(function(list){
      var seen = {}, out = [];
      (list || []).filter(function(c){ return c.raw; }).forEach(function(c){ var n = base(c.n); if(!seen[n.toLowerCase()]){ seen[n.toLowerCase()] = 1; out.push({ n:n, c:c.c || '' }); } });
      ORES.forEach(function(n){ if(!seen[n.toLowerCase()]){ seen[n.toLowerCase()] = 1; out.push({ n:n, c:'' }); } });   // + ce que la liste UEX des marchandises n'a pas (Construction Material…)
      out.sort(function(a, b){ return a.n.localeCompare(b.n); });
      ores = out; return ores;
    }, function(){ ores = ORES.map(function(n){ return { n:n, c:'' }; }); return ores; });
  }
  function yieldOf(loc, mat){
    var p = (places || []).filter(function(x){ return x.n === loc; })[0]; if(!p || !p.y || !mat) return null;
    var ks = Object.keys(p.y); if(!ks.length) return null;   // raffinerie sans aucun relevé : on ne sait pas
    // UEX ne liste que les ressources avec un bonus ou un malus : une ressource absente = rendement normal (±0 %)
    var k = ks.filter(function(c){ return norm(c) === norm(mat); })[0];
    return k == null ? 0 : p.y[k];
  }
  function pctTxt(v){ return (v > 0 ? '+' : v < 0 ? '−' : '±') + Math.abs(v) + ' %'; }
  function norm(s){ return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function filter(list, q, k, max){ if(w.CUKit && w.CUKit.combo && w.CUKit.combo.filter) return w.CUKit.combo.filter(list, q, k, max); q = norm(q); return list.filter(function(x){ return norm(k(x)).indexOf(q) !== -1; }).slice(0, max); }

  /* ---------------------------------------------------------------- parcours */
  var PREF = 'cu-rf-pref';
  function mount(el, o){
    o = o || {};
    var lang = function(){ return o.lang && o.lang() === 'en' ? 'en' : 'fr'; }, T = function(){ return TX[lang()]; };
    var pr = ls(PREF) || {}, S = { where:'', mat:'', h:'', m:'', q:'', rWhere:pr.rWhere || [], rMat:pr.rMat || [], busy:false };
    var f = null;
    el.classList.add('cu-rf');
    el.innerHTML = '<div class="cu-rf-board" hidden></div><div class="cu-rf-fn"></div>';
    var boardEl = el.querySelector('.cu-rf-board'), host = el.querySelector('.cu-rf-fn');
    function steps(){ return ['mat', 'where', 'time', 'done'].map(function(k){ return { key:k, label:{ fr:TX.fr.s[k], en:TX.en.s[k] } }; }); }
    function mins(){ return (Math.max(0, +S.h || 0) * 60) + Math.max(0, +S.m || 0); }
    function fmtMins(n){ var h = Math.floor(n / 60), m = n % 60; return (h ? h + ' h ' : '') + (m || !h ? m + ' min' : '').trim(); }
    function sums(){ f.sum.where = S.where; f.sum.mat = S.mat; f.sum.time = mins() ? fmtMins(mins()) : ''; }
    function bump(list, v){ return [v].concat(list.filter(function(x){ return x !== v; })).slice(0, 5); }

    function board(){
      var list = sorted(), t = T();
      boardEl.hidden = !list.length;
      if(!list.length){ boardEl.innerHTML = ''; return; }
      boardEl.innerHTML = '<h3 class="ds-h">' + esc(t.board) + ' <em>' + list.length + '</em></h3><ol class="cu-rf-list">' + list.map(function(j, i){
        var r = isReady(j);
        return '<li class="cu-rf-it' + (r ? ' is-ready' : '') + '" style="--i:' + i + '"><span class="cu-rf-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICON + '</svg></span>' +
          '<span class="cu-rf-tx"><b title="' + esc(j.material) + '">' + esc(j.material) + '</b><small title="' + esc(j.location) + '">' + esc(j.location) + yTag(j) + '</small></span>' + cd(j) +
          (r ? '<button type="button" class="btn-primary btn-sm" data-rf-ack="' + esc(j.id) + '">✓ ' + esc(t.got) + '</button>' : '<button type="button" class="cu-rf-x" data-rf-del="' + esc(j.id) + '" aria-label="' + esc(t.del) + '" title="' + esc(t.del) + '">✕</button>') +
          bar(j) + '</li>';
      }).join('') + '</ol>';
    }

    function yTag(j){ var y = yieldOf(j.location, j.material); return y == null ? '' : ' <i class="cu-rf-y' + (y > 0 ? ' is-up' : y < 0 ? ' is-down' : '') + '" title="' + esc(T().yieldN) + '">' + esc(pctTxt(y)) + '</i>'; }
    function render(k, body, fn){
      f = fn; sums();
      var t = T(), n = f.list.map(function(s){ return s.key; }).indexOf(k) + 1;
      if(k === 'where' || k === 'mat'){
        body.innerHTML = F().head(n, k === 'where' ? t.where : t.mat) + F().search(k === 'where' ? t.wherePh : t.matPh, '') + '<div data-list></div>';
        S.q = ''; paintList(body, k);
        if(!('ontouchstart' in w)) setTimeout(function(){ var i = body.querySelector('[data-fn-q]'); if(i) try{ i.focus({ preventScroll:true }); }catch(e){} }, 250);
      }
      else if(k === 'time'){
        body.innerHTML = F().head(n, t.time) + '<p class="ds-fn-lead">' + esc(t.timeL) + '</p>' +
          '<div class="cu-rf-time"><label class="ds-fn-qty"><input type="number" min="0" max="336" inputmode="numeric" data-rf-h value="' + esc(S.h) + '" placeholder="0" aria-label="' + esc(t.h) + '"><em>' + esc(t.h) + '</em></label>' +
          '<label class="ds-fn-qty"><input type="number" min="0" max="59" inputmode="numeric" data-rf-m value="' + esc(S.m) + '" placeholder="00" aria-label="' + esc(t.m) + '"><em>' + esc(t.m) + '</em></label></div>' +
          '<div class="ds-fn-chips">' + [30, 60, 120, 240, 480, 720, 1440].map(function(v){ return '<button type="button" data-rf-chip="' + v + '"' + (mins() === v ? ' class="on"' : '') + '>' + fmtMins(v) + '</button>'; }).join('') + '</div>' +
          '<p class="cu-rf-at" data-rf-at></p>' +
          '<button type="button" class="btn-primary cu-rf-go" data-rf-go>' + esc(t.start) + ' ›</button>';
        timeUi(body);
        if(!('ontouchstart' in w)) setTimeout(function(){ var i = body.querySelector('[data-rf-h]'); if(i) try{ i.focus({ preventScroll:true }); }catch(e){} }, 250);
      }
      else if(k === 'done'){
        var j = S.last || sorted()[0];
        body.innerHTML = F().head(n, t.doneQ) +
          (j ? '<div class="cu-rf-big"><small>' + esc(j.material) + ' · ' + esc(j.location) + yTag(j) + '</small>' + cd(j) + bar(j) + '</div>' : '') +
          '<p class="ds-fn-lead">' + esc(t.doneL) + '</p>' + (!me ? '<p class="cu-rf-note2">' + esc(t.local) + '</p>' : '') +
          '<div class="cu-rf-acts"><button type="button" class="btn-secondary" data-rf-again>' + esc(t.again) + '</button><button type="button" class="btn-primary" data-rf-fin>' + esc(t.fin) + '</button></div>';
      }
    }
    function timeUi(body){
      var t = T(), at = body.querySelector('[data-rf-at]'), go = body.querySelector('[data-rf-go]'), n = mins();
      [].forEach.call(body.querySelectorAll('[data-rf-chip]'), function(b){ b.classList.toggle('on', +b.getAttribute('data-rf-chip') === n); });
      go.disabled = !n || S.busy;
      if(!n){ at.innerHTML = '&nbsp;'; return; }
      var end = new Date(Date.now() + n * 60000), sameDay = end.toDateString() === new Date().toDateString(), day = '';
      if(!sameDay){ try{ day = new Intl.DateTimeFormat(lang() === 'en' ? 'en-GB' : 'fr-FR', { weekday:'long' }).format(end); }catch(e){} }
      var tmw = new Date(); tmw.setDate(tmw.getDate() + 1);
      at.textContent = sameDay ? t.readyAt.replace('{t}', clock(end)) : end.toDateString() === tmw.toDateString() ? t.readyAtT.replace('{t}', clock(end)) : t.readyAtD.replace('{d}', day).replace('{t}', clock(end));
    }
    function paintList(body, k){
      var t = T(), box = body.querySelector('[data-list]'), q = S.q.trim(), recentKey = k === 'where' ? 'rWhere' : 'rMat';
      var src = k === 'where' ? places || FALLBACK : ores || [], cur = k === 'where' ? S.where : S.mat;
      var row = k === 'where'
        ? function(p){ var y = yieldOf(p.n, S.mat); return { k:p.n, t:p.n, s:[p.sys, p.ctx].filter(Boolean).join(' · '), dot:SYS_COL[p.sys], on:p.n === cur, side:y == null ? '' : pctTxt(y), tone:y == null ? '' : y > 0 ? 'up' : y < 0 ? 'down' : 'flat' }; }
        : function(c){ return { k:c.n, t:c.n, s:c.c || '', on:c.n === cur }; };
      var by = function(name){ return src.filter(function(x){ return x.n === name; })[0] || (k === 'where' ? { n:name, sys:'', ctx:'' } : { n:name, c:'' }); };
      var html = '';
      if(q){
        var m = filter(src, q, function(x){ return x.n + ' ' + (x.sys || '') + ' ' + (x.ctx || x.c || ''); }, 8);
        var exact = m.some(function(x){ return norm(x.n) === norm(q); });
        html = (m.length ? F().rows(m.map(row)) : '') + (!exact ? F().rows([{ k:'=' + q, t:t.use.replace('{q}', q), s:t.useS }]) : '');
      } else {
        var rec = S[recentKey].map(by), rest = src.filter(function(x){ return S[recentKey].indexOf(x.n) === -1; });
        // raffineries : la meilleure pour ce minerai en tête (rendement connu), puis par système
        if(k === 'where' && S.mat) rest = rest.map(function(x, i){ return { x:x, y:yieldOf(x.n, S.mat), i:i }; }).sort(function(a, b){ return (b.y == null ? -1e9 : b.y) - (a.y == null ? -1e9 : a.y) || a.i - b.i; }).map(function(o){ return o.x; });
        html = (rec.length ? F().rows(rec.map(row), t.recent) : '') + F().rows(rest.slice(0, 30).map(row), k === 'where' ? (S.mat ? t.allY.replace('{m}', S.mat) : t.all) : t.ores);
      }
      box.innerHTML = html || '<p class="ds-fn-empty">' + esc(t.none) + '</p>';
    }
    function pick(k, v){
      if(v.charAt(0) === '=') v = v.slice(1).trim().slice(0, k === 'where' ? 80 : 60);
      if(!v) return;
      if(k === 'where'){ S.where = v; S.rWhere = bump(S.rWhere, v); } else { S.mat = v; S.rMat = bump(S.rMat, v); }
      ls(PREF, { rWhere:S.rWhere, rMat:S.rMat });
      var b = host.querySelector('[data-fn-pick="' + (w.CSS && CSS.escape ? CSS.escape(v) : v) + '"]'); if(b) b.classList.add('is-on');
      // « + Un autre minerai ici » : la raffinerie est déjà connue, on passe directement au temps
      setTimeout(function(){ f.go(k === 'mat' && !(S.keep && S.where) ? 'where' : 'time'); S.keep = false; }, 160);
    }
    function launch(){
      var n = mins(), t = T(); if(!n || S.busy || !S.where || !S.mat){ if(!S.mat) f.go('mat'); else if(!S.where) f.go('where'); return; }
      S.busy = true;
      var go = host.querySelector('[data-rf-go]'), fx = w.CUPts; if(go) go.disabled = true;
      if(fx) fx.begin(go);
      add({ location:S.where, material:S.mat, mins:n }).then(function(j){
        S.busy = false; S.last = j; board();
        if(!fx){ f.go('done'); return; }
        var en = lang() === 'en'; fx.end({ obj:'rock', obj2:'ingot', t:en ? 'Refining started' : 'Raffinage lancé', s:(en ? 'Ready in ' : 'Prêt dans ') + fmtMins(n).trim() + (en ? ', we will let you know' : ', on te prévient'), land:['#cuRefPage .ds-fn-rail .ds-fn-seg:last-child', '.ds-fn-rail .ds-fn-seg:last-child'] }).then(function(){ f.go('done'); });
      }, function(e){
        S.busy = false; if(go) go.disabled = false;
        var m = t[errCode(e)] || t.err; if(fx) fx.fail(m); else if(o.toast) o.toast(m, true); else if(C.toast) C.toast(m, true); else if(w.cuAlert) w.cuAlert(m);
      });
    }
    host.addEventListener('click', function(e){
      var b = e.target.closest('[data-fn-pick]'); if(b && f){ pick(f.at(), b.getAttribute('data-fn-pick')); return; }
      b = e.target.closest('[data-rf-chip]'); if(b){ var v = +b.getAttribute('data-rf-chip'); S.h = String(Math.floor(v / 60)); S.m = String(v % 60); var st = host.querySelector('.ds-fn-step'); st.querySelector('[data-rf-h]').value = S.h; st.querySelector('[data-rf-m]').value = S.m === '0' ? '' : S.m; sums(); f.set('time', fmtMins(v)); timeUi(st); return; }
      if(e.target.closest('[data-rf-go]')){ launch(); return; }
      if(e.target.closest('[data-rf-again]')){ S.mat = ''; S.h = ''; S.m = ''; S.last = null; S.keep = true; f.go('mat'); return; }
      if(e.target.closest('[data-rf-fin]')){ S.mat = ''; S.h = ''; S.m = ''; S.last = null; if(o.onDone) o.onDone(); else f.go('where'); }
    });
    host.addEventListener('input', function(e){
      var tg = e.target;
      if(tg.hasAttribute('data-fn-q')){ S.q = tg.value; paintList(host.querySelector('.ds-fn-step'), f.at()); return; }
      if(tg.hasAttribute('data-rf-h') || tg.hasAttribute('data-rf-m')){
        var st = host.querySelector('.ds-fn-step');
        S.h = st.querySelector('[data-rf-h]').value; S.m = st.querySelector('[data-rf-m]').value;
        if(+S.m > 59){ S.m = '59'; st.querySelector('[data-rf-m]').value = '59'; }
        sums(); f.set('time', mins() ? fmtMins(mins()) : ''); timeUi(st);
      }
    });
    host.addEventListener('keydown', function(e){
      if(e.key !== 'Enter') return;
      if(e.target.hasAttribute('data-fn-q')){ e.preventDefault(); var first = host.querySelector('.ds-fn-step [data-fn-pick]'); if(first) pick(f.at(), first.getAttribute('data-fn-pick')); }
      else if(e.target.hasAttribute('data-rf-h') || e.target.hasAttribute('data-rf-m')){ e.preventDefault(); launch(); }
    });
    boardEl.addEventListener('click', function(e){
      var b = e.target.closest('[data-rf-ack]'); if(b){ ack(b.getAttribute('data-rf-ack')); return; }
      b = e.target.closest('[data-rf-del]'); if(b){ var li = b.closest('.cu-rf-it'); if(li) li.classList.add('is-out'); var id = b.getAttribute('data-rf-del'); setTimeout(function(){ remove(id); }, 220); }
    });
    var onChange = function(){ if(el.isConnected) board(); };
    w.addEventListener('cu-refinery', onChange);

    host.innerHTML = F().scan('');
    loadPlaces().then(loadOres).then(function(){
      f = F().create(host, { lang:lang, steps:steps(), render:render, pts:{ mat:'rock', where:'station', time:'ingot' } });
      board();
    });
    return { destroy:function(){ w.removeEventListener('cu-refinery', onChange); el.innerHTML = ''; }, go:function(k){ if(f) f.go(k); } };
  }

  /* ---------------------------------------------------------------- page « Raffinerie » du site */
  function open(){ if(C.onOpen) return C.onOpen(); if(w.CU && w.CU.go) w.CU.go('refinery'); }
  function page(n){
    if(!w.CU || !w.CU.register || !d.getElementById('view-client-dash')){ if((n || 0) < 150) setTimeout(function(){ page((n || 0) + 1); }, 80); return; }
    var el = d.createElement('div'); el.id = 'cuRefPage'; el.className = 'cu-page cu-rf-page'; el.hidden = true;
    var anchor = d.getElementById('view-client-dash'); anchor.parentNode.insertBefore(el, anchor);
    var ui = null, lang = null;
    function build(){
      if(ui) ui.destroy();
      lang = w.CU.lang();
      var sec = d.createElement('section'); sec.className = 'ds-fn-page'; sec.setAttribute('data-fn-fr', 'Raffinerie'); sec.setAttribute('data-fn-en', 'Refinery');
      el.innerHTML = ''; el.appendChild(sec);
      ui = mount(sec, { lang:function(){ return w.CU.lang(); }, onDone:function(){ ui.go('where'); w.CU.go('orders'); } });
    }
    w.CU.register('refinery', { el:function(){ return el; }, onShow:function(){ if(!ui || lang !== w.CU.lang()) build(); tick(); } });
  }

  /* ---------------------------------------------------------------- démarrage */
  function who(){
    var c = client(); if(!c || !c.auth) return Promise.resolve(null);
    return c.auth.getSession().then(function(s){ return s && s.data && s.data.session ? s.data.session.user.id : null; }, function(){ return null; });
  }
  function start(){
    if(started) return; started = true;
    var c = client();
    who().then(function(id){ me = id; load(); });
    if(c && c.auth) c.auth.onAuthStateChange(function(ev, s){ var id = s && s.user ? s.user.id : null; if(id !== me){ me = id; Object.keys(notes).forEach(unnotify); load(); } });
    setInterval(tick, 1000);
    // autre fenêtre (site ↔ overlay, autre onglet) : mêmes données tout de suite
    w.addEventListener('storage', function(e){ if(e.key === key()){ jobs = cached(); emit(); tick(); } });
    // filet de sécurité (ajouts depuis un autre appareil) : au retour sur la page, et toutes les 10 min s'il y a des ressources en cours
    function maybe(force){ if(force || Date.now() - loadedAt > 60000) load(); }
    d.addEventListener('visibilitychange', function(){ if(!d.hidden) maybe(); });
    setInterval(function(){ if(sorted().length && !d.hidden) maybe(true); }, 600000);
  }
  function init(o){ C = Object.assign(C, o || {}); if(o && o.sb) SB = o.sb; start(); }

  w.CURefinery = { init:init, mount:mount, list:sorted, prio:prio, cd:cd, bar:bar, paint:paint, open:open, ack:ack, remove:remove, load:load, icon:ICON, text:function(l){ return TX[l === 'en' ? 'en' : 'fr']; } };
  if(!w.CU_OVERLAY && !/overlay/.test(location.pathname)){   // l'overlay appelle init lui-même
    page(0);
    (function ready(n){ var ok = false; try{ ok = typeof sb !== 'undefined' && !!sb; }catch(e){} if(ok) init({ lang:function(){ return w.CU && w.CU.lang ? w.CU.lang() : 'fr'; } }); else if(n < 200) setTimeout(function(){ ready(n + 1); }, 100); })(0);
  }
})();
