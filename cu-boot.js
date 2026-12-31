/* =====================================================================
   COURIERS UNITED · Démarrage en un seul appel (site et overlay)
   Ouvrir CU faisait environ 35 lectures Supabase, chacune doublée d'une demande d'autorisation du navigateur. cu_boot() (sql/2026-12-31-demarrage.sql)
   renvoie tout d'un coup ; ce fichier, posé sous supabase-js (global.fetch), rend à chaque écran la réponse qu'il attend. Les écrans n'en savent rien.
   Règles :
   - une réponse sert une fois, dans les 9 premières secondes ; ensuite, ou au moindre doute, la vraie lecture part ;
   - une écriture sur une table jette sa réponse ; un autre joueur connecté jette tout ;
   - si cu_boot() n'existe pas ou échoue, tout passe comme avant.
   Une nouvelle lecture au démarrage : l'ajouter dans cu_boot() et dans KEYS, jamais une requête de plus.
   ===================================================================== */
(function(){
  'use strict';
  var w = window, raw = w.fetch.bind(w), OV = /overlay\.html/.test(w.location.pathname) || !!w.CU_BOOT_OV, MAX = 9000, B = null, at = 0, used = {}, dirty = {}, off = false;
  try{ off = +sessionStorage.getItem('cu-boot-off') > Date.now() - 6e5; }catch(e){}
  function sub(h){ try{ return JSON.parse(atob(h.replace(/^Bearer /, '').split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || null; }catch(e){ return null; } }
  function start(base, hd){
    at = Date.now(); var h = { apikey:hd.get('apikey') || '', Authorization:hd.get('Authorization'), 'Content-Type':'application/json' }, ctl = new AbortController(), t = setTimeout(function(){ ctl.abort(); }, 6000);
    return raw(base + '/rest/v1/rpc/cu_boot', { method:'POST', headers:h, body:JSON.stringify({ p_ov:OV }), signal:ctl.signal }).then(function(r){ if(!r.ok) throw r.status; return r.json(); })
      .then(function(j){ clearTimeout(t); return j && j.uid ? j : null; }).catch(function(e){ clearTimeout(t); if(typeof e === 'number') try{ sessionStorage.setItem('cu-boot-off', String(Date.now())); }catch(x){} return null; });
  }
  function pick(rows, sel){ if(!rows || sel === '*') return rows; var c = sel.split(','); if(rows.length && c.some(function(k){ return !(k in rows[0]); })) return null; return rows.map(function(r){ var o = {}; c.forEach(function(k){ o[k] = r[k]; }); return o; }); }
  // table → liste de [paramètres attendus (sans select), réponse]. « $me » = le joueur, « > » = une date libre
  function rows(k, one){ return function(b, q){ return { rows:pick(b[k], q.select || '*'), one:one }; }; }
  function after(k){ return function(b, q){ var t = Date.parse(q.created_at.slice(3)); if(!(t > 0) || (b[k].length >= 50)) return null; return { rows:pick(b[k].filter(function(x){ return Date.parse(x.created_at) > t; }), q.select) }; }; }
  function live(n){ return function(b, q){ var l = b.crew_lfg.filter(function(x){ return Date.parse(x.expires_at) > Date.now(); }); return { rows:pick(l.slice(0, n), q.select || '*') }; }; }
  function count(k){ return function(b){ return k in b ? { n:b[k] } : null; }; }
  function unread(f){ return function(b, q){ return b.notifications.length >= 1000 ? null : { n:b.notifications.filter(function(x){ return f(x.category, q); }).length }; }; }
  function people(b, q){ var m = q.id.match(/^in\.\((.+)\)$/); if(!m || !b.people) return null; var ids = m[1].replace(/"/g, '').split(','), l = b.people.filter(function(p){ return ids.indexOf(p.id) >= 0; }); if(l.length !== ids.filter(function(x, i){ return ids.indexOf(x) === i; }).length || q.select === '*') return null; return { rows:pick(l, q.select) }; }
  var KEYS = {
    'GET profiles':[['id=eq.$me', function(b, q){ return q.select === '*' && b.profile ? { rows:[b.profile] } : null; }], ['id=in', people]],
    'GET user_blocks':[['blocker=eq.$me', rows('user_blocks')]],
    'GET refinery_jobs':[['ack_at=is.null&order=ends_at.asc', rows('refinery_jobs')]],
    'GET marketplace_listings':[['is_deleted=eq.false&limit=100&seller_id=eq.$me', rows('my_listings')]],
    'GET resource_requests':[['limit=60&order=created_at.desc&status=eq.open', rows('resource_requests')]],
    'GET marketplace_inquiries':[['limit=10&order=created_at.desc&seller_id=eq.$me&status=in.(pending,countered)', rows('marketplace_inquiries')]],
    'GET resource_offers':[['client_id=eq.$me&limit=10&order=created_at.desc&status=in.(pending,countered)', rows('resource_offers')]],
    'GET blueprint_requests':[['limit=10&order=created_at.desc&seller_id=eq.$me&status=in.(pending,countered)', rows('blueprint_requests')]],
    'GET shop_upvotes':[['client_id=neq.$me&created_at=gt&limit=50&order=created_at.desc&seller_id=eq.$me', after('shop_upvotes')]],
    'GET crew_lfg':[['expires_at=gt&limit=20', live(20)], ['expires_at=gt&limit=60&order=started_at.asc', live(60)]],
    'GET seller_achievements':[['seller_id=eq.$me', rows('seller_achievements')]],
    'GET courier_achievements':[['courier_id=eq.$me', rows('courier_achievements')]],
    'GET job_achievements':[['user_id=eq.$me', rows('job_achievements')]],
    'GET explorer_achievements':[['user_id=eq.$me', rows('explorer_achievements')]],
    'GET marketplace_shops':[['id=eq.$me', function(b, q){ return q.select === '*' ? null : { rows:pick(b.my_shop, q.select) }; }]],
    'GET orders':[['client_id=eq.$me&order=created_at.desc', rows('orders')]],
    'GET order_removals':[['client_id=eq.$me&order=created_at.asc&seen=eq.false', rows('order_removals')]],
    'GET notifications':[['read=eq.false&user_id=eq.$me', function(b, q){ return b.notifications.length >= 1000 ? null : { rows:pick(b.notifications, q.select) }; }]],
    'GET jobs':[['limit=300&order=created_at.desc&status=neq.cancelled', rows('jobs')], ['limit=150&order=created_at.desc&status=in.(open,full)', function(b){ return b.jobs.length >= 300 ? null : { rows:b.jobs.filter(function(j){ return j.status === 'open' || j.status === 'full'; }).slice(0, 150) }; }]],
    'GET job_takers':[['order=updated_at.desc&taker_id=eq.$me', rows('job_takers')], ['limit=100&order=updated_at.desc&taker_id=eq.$me', function(b){ return { rows:b.job_takers.slice(0, 100) }; }]],
    'GET player_radios':[['limit=60&order=reviewed_at.desc&status=eq.approved', rows('player_radios')], ['owner_id=eq.$me', rows('my_radio')]],
    'HEAD notifications':[['category=neq.client_new_listing&read=eq.false&user_id=eq.$me', unread(function(c){ return c !== 'client_new_listing'; })], ['category=in&read=eq.false&user_id=eq.$me', unread(function(c, q){ return q.category.slice(4, -1).split(',').indexOf(c) >= 0; })]],
    'HEAD orders':[['courier_id=eq.$me&status=eq.delivered', count('n_courier')], ['order_type=eq.marketplace&seller_id=eq.$me&status=eq.delivered', count('n_seller')]],
    'HEAD marketplace_inquiries':[['order_id=is.null&seller_id=eq.$me&status=eq.completed', count('n_deals')]]
  };
  var RPC = { org_me:0, org_brief:0, org_places:0, org_zones:0, frame_base:0, public_activity:0, job_stats:1, explorer_stats:1 }, READ = /^(org_me|org_brief|org_places|org_zones|frame_base|public_activity|job_stats|explorer_stats|get_|overlay_ping|leaderboard|cu_)/;
  function same(want, q, me){
    var a = want.replace(/\$me/g, me).split('&'), ks = Object.keys(q).filter(function(k){ return k !== 'select'; });
    return a.length === ks.length && a.every(function(x){ var i = x.indexOf('='), k = x.slice(0, i), v = x.slice(i + 1); return k in q && (v === 'gt' || v === 'in' ? q[k].indexOf(v + '.') === 0 : q[k] === v); });
  }
  function json(v, st, h){ return new Response(v === undefined ? null : JSON.stringify(v), { status:st || 200, headers:Object.assign({ 'Content-Type':'application/json' }, h || {}) }); }
  // que répondrait la base ? null = on ne sait pas, la vraie requête part
  function answer(b, me, m, name, q, hd, body){
    if(m === 'RPC'){ if(!(name in RPC) || b[name] === undefined) return null; var a = {}; try{ a = JSON.parse(body || '{}'); }catch(e){ return null; } if(RPC[name] ? a.p_user !== me : Object.keys(a).length) return null; return json(b[name]); }
    if(m === 'PATCH'){   // « tout marquer lu » alors que rien n'est à lire : pas la peine de le demander
      if(name !== 'notifications' || dirty.notifications || b.notifications.length >= 1000 || !/^\{"read":true\}$/.test(body || '') || !/^eq\./.test(q.category || '') || !same('category=' + q.category + '&read=eq.false&user_id=eq.$me', q, me) || b.notifications.some(function(x){ return x.category === q.category.slice(3); })) return null;
      return new Response(null, { status:204 });
    }
    if(dirty[name]) return null; var l = KEYS[m + ' ' + name] || [], r = null; for(var i = 0; i < l.length && !r; i++) if(same(l[i][0], q, me)) r = l[i][1](b, q); if(!r) return null;
    if(m === 'HEAD') return r.n === undefined ? null : new Response(null, { status:200, headers:{ 'Content-Range':'*/' + r.n } });
    if(!r.rows) return null; if(/pgrst\.object/.test(hd.get('Accept') || '')) return r.rows.length === 1 ? json(r.rows[0]) : null;
    return /count=/.test(hd.get('Prefer') || '') ? null : json(r.rows);
  }
  w.cuFetch = function(url, init){
    init = init || {}; var u = typeof url === 'string' ? url : url && url.url, i = u ? u.indexOf('/rest/v1/') : -1;
    if(off || i < 0 || typeof url !== 'string' || (at && Date.now() - at > MAX)) return raw(url, init);
    var m = (init.method || 'GET').toUpperCase(), p = u.slice(i + 9).split('?'), name = p[0], q = {}, hd = new Headers(init.headers), body = typeof init.body === 'string' ? init.body : '', me = sub(hd.get('Authorization') || '');
    new URLSearchParams(p[1] || '').forEach(function(v, k){ q[k] = k in q ? NaN : v; });   // deux filtres sur la même colonne : inconnu
    if(Object.keys(q).some(function(k){ return typeof q[k] !== 'string'; })) return raw(url, init);
    if(name.indexOf('rpc/') === 0){ name = name.slice(4); if(m !== 'POST') return raw(url, init); if(!READ.test(name)){ if(name !== 'job_ach_sync') at = at && 1; return raw(url, init); } m = 'RPC'; }   // une action du joueur : plus rien de préparé n'est sûr
    if(!me) return raw(url, init);
    var known = m === 'RPC' ? name in RPC : m === 'PATCH' ? name === 'notifications' : !!KEYS[m + ' ' + name];
    if(!known){ if(m !== 'GET' && m !== 'HEAD' && m !== 'RPC') dirty[name] = 1; return raw(url, init); }
    if(!B) B = start(u.slice(0, i), hd);
    return B.then(function(b){
      var k = m + name + '?' + p[1] + body, r = null; if(b && b.uid === me && Date.now() - at < (/^(notifications|refinery_jobs)$/.test(name) ? 3500 : MAX) && !used[k]) try{ r = answer(b, me, m, name, q, hd, body); }catch(e){}
      if(r){ if(!/^(notifications|refinery_jobs)$/.test(name)) used[k] = 1; return r; }   // ces deux-là sont lues par plusieurs écrans à la fois
      if(m === 'PATCH') dirty[name] = 1; return raw(url, init);
    });
  };
})();
