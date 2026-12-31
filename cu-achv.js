/* =====================================================================
   COURIERS UNITED · Succès (vitrine commune aux 4 carrières) + succès JOBBER et EXPLORATEUR
   - Les succès vendeur et coursier existent déjà (index.html) : on les relit tels quels.
   - Les succès jobber sont calculés côté serveur (sql/2026-11-30-jobber-achievements.sql) :
     ce fichier se contente de les afficher, de prévenir quand un nouveau tombe,
     et d'ajouter leurs récompenses (cadres animés pour la page entreprise).
   - Les succès explorateur aussi (sql/2026-12-29-explorateur.sql), à partir de la Map des organisations.
   - Les scènes des cadres jobber et explorateur sont dans cu-scenes.js, chargé au premier cadre affiché.
   API : window.CUAch = { careers, load(uid), mine(), trophyHtml(sets, opts), openDetail(sets, career, key) }
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  function lang(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function TT(){ try{ return T[lang()] || {}; }catch(e){ return {}; } }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function safe(p){ try{ return Promise.resolve(p).then(function(r){ return r; }, function(){ return null; }); }catch(e){ return Promise.resolve(null); } }

  /* ------------------------------------------------------------------ succès jobber */
  var JOB_ICONS = window.CUMedal ? CUMedal.icons('jobber') : {};   // médailles : cu-medal.js
  var JOB_KEYS = ['j_first','j_five','j_twenty','j_bounty','j_escort','j_crew','j_verse','j_payday','j_allround','j_pirate','j_clean','j_host','j_admiral','j_patron'];
  var JOB_TXT = {
    fr:{
      j_first:['Premier contrat', 'Réussir ta première mission (validée par l\'organisateur).'],
      j_five:['Habitué du tableau', 'Réussir 5 missions.'],
      j_twenty:['Contractuel de carrière', 'Réussir 20 missions.'],
      j_bounty:['Dead or Alive', 'Réussir 3 contrats de prime.'],
      j_escort:['Garde du corps', 'Réussir 3 missions d\'escorte.'],
      j_crew:['Tous à bord', 'Participer à une opération de groupe réussie (event ou mission avec vaisseaux).'],
      j_verse:['Tour du Verse', 'Réussir des missions dans Stanton, Pyro et Nyx.'],
      j_payday:['Jour de paie', 'Réussir une mission payée au moins 500 000 aUEC.'],
      j_allround:['Couteau suisse', 'Réussir des missions dans 5 catégories différentes.'],
      j_pirate:['Pavillon noir', 'Réussir un contrat pirate.'],
      j_clean:['Parole tenue', 'Réussir 10 missions sans jamais en abandonner une.'],
      j_host:['Donneur d\'ordres', 'Voir un de tes jobs réussi par un autre joueur.'],
      j_admiral:['Amiral', 'Terminer une opération de groupe que tu organises, avec au moins 5 participants validés.'],
      j_patron:['Mécène', 'Verser au total 1 000 000 aUEC de récompenses via tes jobs.']
    },
    en:{
      j_first:['First contract', 'Complete your first mission (validated by the host).'],
      j_five:['Board regular', 'Complete 5 missions.'],
      j_twenty:['Career contractor', 'Complete 20 missions.'],
      j_bounty:['Dead or Alive', 'Complete 3 bounty contracts.'],
      j_escort:['Bodyguard', 'Complete 3 escort missions.'],
      j_crew:['All hands on deck', 'Take part in a successful group operation (event or mission with ships).'],
      j_verse:['Verse tour', 'Complete missions in Stanton, Pyro and Nyx.'],
      j_payday:['Payday', 'Complete a mission paying at least 500,000 aUEC.'],
      j_allround:['Jack of all trades', 'Complete missions in 5 different categories.'],
      j_pirate:['Black flag', 'Complete a pirate contract.'],
      j_clean:['Word kept', 'Complete 10 missions without ever abandoning one.'],
      j_host:['Contract giver', 'Have one of your jobs completed by another player.'],
      j_admiral:['Admiral', 'Finish a group operation you host, with at least 5 validated participants.'],
      j_patron:['Patron', 'Pay out a total of 1,000,000 aUEC in rewards through your jobs.']
    }
  };
  /* ------------------------------------------------------------------ succès explorateur */
  var EXP_ICONS = window.CUMedal ? CUMedal.icons('explorer') : {};
  var EXP_KEYS = ['e_first','e_camp','e_lazy','e_photo','e_full','e_ten','e_worlds','e_suns','e_cave','e_wreck','e_pole','e_tox','e_home','e_town'];
  var EXP_TXT = {
    fr:{
      e_first:['Premiers pas', 'Noter ton premier lieu sur la Map de ton organisation.'],
      e_camp:['Feu de camp', 'Marquer ton premier campement.'],
      e_lazy:['La flemme', 'Noter un lieu sans la moindre photo. On te croit sur parole.'],
      e_photo:['Paparazzi', 'Mettre 5 photos sur un même lieu.'],
      e_full:['Rien ne t\'échappe', 'Répondre à toutes les questions sur un lieu : air, météo, sol, ressources…'],
      e_ten:['Hors des sentiers battus', 'Noter 10 lieux différents.'],
      e_worlds:['Globe-trotteur', 'Noter des lieux sur 5 astres différents.'],
      e_suns:['Trois soleils', 'Noter un lieu dans Stanton, dans Pyro et dans Nyx.'],
      e_cave:['Spéléologue', 'Noter 3 grottes.'],
      e_wreck:['Pilleur d\'épaves', 'Noter ta première épave.'],
      e_pole:['Perdre le nord', 'Noter un lieu tout près d\'un pôle (75° de latitude ou plus).'],
      e_tox:['Retiens ton souffle', 'Noter un lieu où l\'air est toxique.'],
      e_home:['Chez moi', 'Prendre ta première parcelle.'],
      e_town:['Bourgmestre', 'Voir 3 autres joueurs s\'installer sur un lieu que tu as noté.']
    },
    en:{
      e_first:['First steps', 'Save your first place on your organization\'s Map.'],
      e_camp:['Campfire', 'Mark your first camp.'],
      e_lazy:['Pics or it didn\'t happen', 'Save a place without a single photo. We\'ll take your word for it.'],
      e_photo:['Paparazzi', 'Put 5 photos on a single place.'],
      e_full:['Nothing gets past you', 'Answer every question about a place: air, weather, ground, resources…'],
      e_ten:['Off the beaten track', 'Save 10 different places.'],
      e_worlds:['Globetrotter', 'Save places on 5 different worlds.'],
      e_suns:['Three suns', 'Save a place in Stanton, in Pyro and in Nyx.'],
      e_cave:['Caver', 'Save 3 caves.'],
      e_wreck:['Wreck raider', 'Save your first wreck.'],
      e_pole:['Lost the north', 'Save a place right next to a pole (75° of latitude or more).'],
      e_tox:['Hold your breath', 'Save a place where the air is toxic.'],
      e_home:['Home sweet home', 'Claim your first plot.'],
      e_town:['Town founder', 'See 3 other players settle on a place you saved.']
    }
  };
  var UI = {
    fr:{ title:'Succès', sub:'Débloqués en vendant, livrant, réussissant des missions et explorant.', seller:'Vendeur', courier:'Coursier', jobber:'Jobber', explorer:'Explorateur', all:'Tous',
      unlocked:'Débloqué', locked:'À débloquer', reward:'Récompense', frame:'Cadre', details:'Tout voir', close:'Fermer', filterAll:'Tous statuts', filterOn:'Débloqués', filterOff:'À débloquer',
      last:'Derniers débloqués', none:'Aucun succès pour l\'instant.', jRank:'Rang jobber : ', jAch:'Succès jobber : ', eAch:'Succès explorateur : ', of:'sur',
      frameReticle:'Viseur', frameConvoy:'Convoi', frameFormation:'Escadrille', frameBlackflag:'Pavillon noir', frameRadar:'Radar', frameCamp:'Bivouac', frameAurora:'Aurore', frameGrotto:'Lac souterrain', frameDerelict:'Épave', frameOutpost:'Avant-poste', frameIsland:'Trois soleils' },
    en:{ title:'Achievements', sub:'Unlocked by selling, delivering, completing missions and exploring.', seller:'Seller', courier:'Courier', jobber:'Jobber', explorer:'Explorer', all:'All',
      unlocked:'Unlocked', locked:'Locked', reward:'Reward', frame:'Frame', details:'See all', close:'Close', filterAll:'Any status', filterOn:'Unlocked', filterOff:'Locked',
      last:'Latest unlocked', none:'No achievement yet.', jRank:'Jobber rank: ', jAch:'Jobber achievement: ', eAch:'Explorer achievement: ', of:'of',
      frameReticle:'Reticle', frameConvoy:'Convoy', frameFormation:'Squadron', frameBlackflag:'Black flag', frameRadar:'Radar', frameCamp:'Bivouac', frameAurora:'Aurora', frameGrotto:'Underground lake', frameDerelict:'Derelict', frameOutpost:'Outpost', frameIsland:'Three suns' }
  };
  function U(){ return UI[lang()]; }
  // les noms de cadres passent par T (le sélecteur de cadres d'index.html lit d[f.nameKey])
  function installTexts(){
    try{ ['fr','en'].forEach(function(l){ var u = UI[l]; NEW_FRAMES.forEach(function(f){ T[l][f.nameKey] = u[f.nameKey]; }); Object.assign(T[l], { unlockJAch:u.jAch, unlockJRank:u.jRank }); }); }catch(e){}
  }

  /* ------------------------------------------------------------------ les 4 carrières, une seule description */
  var careers = {
    seller:{ keys:function(){ try{ return SELLER_ACHIEVEMENTS.map(function(a){ return a.key; }); }catch(e){ return []; } },
      icon:function(k){ try{ return SELLER_ACHV_ICONS[k] || ''; }catch(e){ return ''; } },
      name:function(k){ var t = TT(); return (t.sellerAchvLabels || {})[k] || k; },
      desc:function(k){ var t = TT(); return (t.sellerAchvDesc || {})[k] || ''; },
      reward:function(k){ return frames(function(u){ return u.ach === k; }); } },
    courier:{ keys:function(){ try{ return ACHIEVEMENTS.map(function(a){ return a.key; }); }catch(e){ return []; } },
      icon:function(k){ try{ return ACHV_ICONS[k] || ''; }catch(e){ return ''; } },
      name:function(k){ var t = TT(); return (t.achvLabels || {})[k] || k; },
      desc:function(k){ var t = TT(); return (t.achvDesc || {})[k] || ''; },
      reward:function(k){ return frames(function(u){ return u.cach === k || (u.both && u.ach === k); }); } },
    jobber:{ keys:function(){ return JOB_KEYS.slice(); },
      icon:function(k){ return JOB_ICONS[k] || ''; },
      name:function(k){ return (JOB_TXT[lang()][k] || [k])[0]; },
      desc:function(k){ return (JOB_TXT[lang()][k] || ['', ''])[1]; },
      reward:function(k){ return frames(function(u){ return u.jach === k; }); } },
    explorer:{ keys:function(){ return EXP_KEYS.slice(); },
      icon:function(k){ return EXP_ICONS[k] || ''; },
      name:function(k){ return (EXP_TXT[lang()][k] || [k])[0]; },
      desc:function(k){ return (EXP_TXT[lang()][k] || ['', ''])[1]; },
      reward:function(k){ return frames(function(u){ return u.each === k; }); } }
  };
  function frames(test){ try{ return SHOP_FRAMES.filter(function(f){ return f.unlock && test(f.unlock); }); }catch(e){ return []; } }
  function frameName(f){ var t = TT(); return t[f.nameKey] || f.key; }

  /* ------------------------------------------------------------------ données */
  var cache = {};
  function load(uid, force){
    if(!uid) return Promise.resolve({ seller:new Set(), courier:new Set(), jobber:new Set(), explorer:new Set(), at:{} });
    var c = cache[uid];
    if(c && !force && Date.now() - c.t < 60000) return c.p;
    var p = Promise.all([
      safe(sb.from('seller_achievements').select('key').eq('seller_id', uid)),
      safe(sb.from('courier_achievements').select('key').eq('courier_id', uid)),
      safe(sb.from('job_achievements').select('key,unlocked_at').eq('user_id', uid)),
      safe(sb.from('explorer_achievements').select('key').eq('user_id', uid))
    ]).then(function(r){
      var out = { seller:new Set(), courier:new Set(), jobber:new Set(), explorer:new Set(), at:{} };
      ((r[0] && r[0].data) || []).forEach(function(x){ out.seller.add(x.key); });
      ((r[1] && r[1].data) || []).forEach(function(x){ out.courier.add(x.key); });
      ((r[2] && r[2].data) || []).forEach(function(x){ out.jobber.add(x.key); out.at['jobber:' + x.key] = x.unlocked_at; });
      ((r[3] && r[3].data) || []).forEach(function(x){ out.explorer.add(x.key); });
      return out;
    });
    cache[uid] = { t:Date.now(), p:p };
    return p;
  }

  /* ------------------------------------------------------------------ mes succès jobber et explorateur : récompenses + annonce des nouveaux */
  var JA = new Set(), EA = new Set(), jobsDone = 0, mineReady = false;
  function seenKey(uid){ return 'cu-jach-seen-' + uid; }
  async function refreshMine(sync){
    var uid = me(); if(!uid){ JA = new Set(); EA = new Set(); jobsDone = 0; return; }
    var s = sync ? await safe(sb.rpc('job_ach_sync')) : null;   // filet de sécurité : les triggers font déjà le travail
    var r = await Promise.all([ load(uid, !sync || !!(s && s.data && s.data.length)), safe((window.CUKit && window.CUKit.jobStats ? window.CUKit.jobStats(uid) : sb.rpc('job_stats', { p_user:uid }))) ]);
    JA = r[0].jobber; EA = r[0].explorer;
    var js = (r[1] && r[1].data) || {}; jobsDone = (js.validated || 0) + (js.completed || 0);
    mineReady = true;
    announce(uid, r[0]);
  }
  function announce(uid, sets){
    var seen = null, i = 0; try{ seen = JSON.parse(localStorage.getItem(seenKey(uid)) || 'null'); }catch(e){}
    var keys = Array.from(sets.jobber).concat(Array.from(sets.explorer));
    if(seen) keys.filter(function(k){ return seen.indexOf(k) === -1; }).forEach(function(k){ var c = k[0] === 'e' ? 'explorer' : 'jobber';
      setTimeout(function(){
        try{ toastAch(c, k, careers[c].name(k)); }catch(e){}
        try{ var el = d.querySelector('.cu-tc-tile[data-c="' + c + '"][data-k="' + k + '"]'); pixelBurst(el || d.body, 20); }catch(e){}
      }, 500 + i++ * 900);
    });
    try{ localStorage.setItem(seenKey(uid), JSON.stringify(keys)); }catch(e){}
  }

  /* ------------------------------------------------------------------ cadres-récompenses jobber et explorateur (scènes : cu-scenes.js) */
  var NEW_FRAMES = [
    { key:'radar', nameKey:'frameRadar', unlock:{ jrank:'mercenary', jobs:5 } },
    { key:'reticle', nameKey:'frameReticle', unlock:{ jach:'j_bounty' } },
    { key:'convoy', nameKey:'frameConvoy', unlock:{ jach:'j_escort' } },
    { key:'blackflag', nameKey:'frameBlackflag', unlock:{ jach:'j_pirate' } },
    { key:'formation', nameKey:'frameFormation', unlock:{ jach:'j_admiral' } },
    { key:'camp', nameKey:'frameCamp', unlock:{ each:'e_camp' } },
    { key:'derelict', nameKey:'frameDerelict', unlock:{ each:'e_wreck' } },
    { key:'aurora', nameKey:'frameAurora', unlock:{ each:'e_pole' } },
    { key:'grotto', nameKey:'frameGrotto', unlock:{ each:'e_cave' } },
    { key:'island', nameKey:'frameIsland', unlock:{ each:'e_suns' } },
    { key:'outpost', nameKey:'frameOutpost', unlock:{ each:'e_town' } }
  ];
  var SCENE_KEYS = NEW_FRAMES.map(function(f){ return f.key; }).concat('fifteen', 'hearts', 'ammo', 'coins', 'shield', 'trail', 'crates');   // les sept derniers : déclarés et débloqués dans cu-app.js
  function installFrames(){
    try{ NEW_FRAMES.forEach(function(f){ if(!SHOP_FRAMES.some(function(x){ return x.key === f.key; })) SHOP_FRAMES.push(f); }); }catch(e){ return; }
    var oMet = window.unlockRuleMet, oTxt = window.unlockRuleText, oApply = window.applyShopFrame, oFor = window.framesForReward;
    if(typeof oMet === 'function') window.unlockRuleMet = function(rule){
      if(rule && (rule.jach || rule.jrank || rule.each)){
        try{ if(shopUnlockCtx && shopUnlockCtx.admin) return true; }catch(e){}
        if(rule.jach) return JA.has(rule.jach);
        if(rule.each) return EA.has(rule.each);
        return jobsDone >= (rule.jobs || 0);
      }
      return oMet.apply(this, arguments);
    };
    if(typeof oTxt === 'function') window.unlockRuleText = function(rule){
      if(rule && rule.jach) return U().jAch + careers.jobber.name(rule.jach);
      if(rule && rule.each) return U().eAch + careers.explorer.name(rule.each);
      if(rule && rule.jrank) return U().jRank + (window.CURanks ? window.CURanks.label(rule.jrank) : rule.jrank);
      return oTxt.apply(this, arguments);
    };
    if(typeof oFor === 'function') window.framesForReward = function(kind, key){
      if(kind === 'jach' || kind === 'each') return frames(function(u){ return u[kind] === key; });
      return oFor.apply(this, arguments);
    };
    if(typeof oApply === 'function') window.applyShopFrame = function(host, key){
      if(SCENE_KEYS.indexOf(key) === -1) return oApply.apply(this, arguments);
      return buildFrame(host, key, oApply);
    };
  }

  /* scènes animées (canvas) : une seule boucle pour toutes, 40 images par seconde au plus, en pause hors écran et onglet caché. Les décors viennent de cu-scenes.js, chargé une fois, à la demande. */
  var SCENES_V = 2, scenes = new Set(), raf = null, last = 0, asked = false;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var io = window.IntersectionObserver ? new IntersectionObserver(function(es){ es.forEach(function(e){ var s = e.target.__cuScene; if(s) s.vis = e.isIntersecting; }); if(reduce) still(); kick(); }) : null;
  function still(){ if(window.CUScenes) scenes.forEach(function(s){ if(s.vis && !s.bg && sizeScene(s) !== false) window.CUScenes.draw(s, 0); }); }   // mouvement réduit : le décor, immobile
  function need(){ if(window.CUScenes){ if(reduce) still(); kick(); return; } if(asked) return; asked = true; var s = d.createElement('script'); s.src = '/cu-scenes.js?v=' + SCENES_V; s.onload = function(){ if(reduce) still(); kick(); }; s.onerror = function(){ asked = false; s.remove(); }; d.head.appendChild(s); }
  function buildFrame(host, key, oApply){
    if(!host) return;
    var layer = host.querySelector(':scope > .shop-frame-layer');
    if(layer && layer.className === 'shop-frame-layer is-scene frame-' + key && layer.dataset.built) return;
    oApply(host, 'none');                        // nettoie l'éventuel cadre précédent
    layer = d.createElement('div'); layer.className = 'shop-frame-layer is-scene frame-' + key; layer.dataset.built = '1'; host.appendChild(layer);
    var back = d.createElement('div'); back.className = 'shop-frame-extra shop-frame-back';
    host.insertBefore(back, layer); if(getComputedStyle(host).isolation !== 'isolate') host.style.isolation = 'isolate';
    var cv = d.createElement('canvas'); cv.style.cssText = 'position:absolute; inset:0; width:100%; height:100%;'; back.appendChild(cv);
    var sc = { key:key, cv:cv, host:host, ctx:cv.getContext('2d'), W:0, H:0, t:Math.random() * 10, vis:!io, col:'#ffa43a', colAge:99 };
    cv.__cuScene = sc; scenes.add(sc); if(io) io.observe(cv); need();
  }
  function sizeScene(sc){
    var W = sc.host.clientWidth, H = sc.host.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1); if(W < 8 || H < 8) return false;   // écran masqué : on attend
    if(++sc.colAge > 40){ sc.colAge = 0; sc.col = (getComputedStyle(sc.host).getPropertyValue('--accent') || '').trim() || '#ffa43a'; }
    if(W === sc.W && H === sc.H && dpr === sc.dpr) return;
    sc.W = W; sc.H = H; sc.dpr = dpr; sc.cv.width = Math.round(W * dpr); sc.cv.height = Math.round(H * dpr); sc.bg = null;
  }
  function kick(){ if(!raf && !reduce && scenes.size && window.CUScenes){ last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now){
    raf = null; var dt = (now - last) / 1000; if(dt < .021){ raf = requestAnimationFrame(tick); return; } last = now; dt = Math.min(.05, dt);
    var any = false, fresh = 0;
    scenes.forEach(function(sc){
      if(!sc.cv.isConnected){ scenes.delete(sc); if(io) io.unobserve(sc.cv); return; }
      if(!sc.vis || d.hidden) return; any = true; if(sizeScene(sc) === false || !sc.bg && fresh++ > 1) return;   // deux décors peints au plus par image : une page pleine de cadres s'ouvre sans à-coup
      sc.t += dt; window.CUScenes.draw(sc, dt);
    });
    if(any && scenes.size) raf = requestAnimationFrame(tick);
  }
  d.addEventListener('visibilitychange', function(){ if(!d.hidden) kick(); });

  /* ------------------------------------------------------------------ vitrine de succès (page entreprise) */
  var ORDER = ['seller','courier','jobber','explorer'];
  function count(sets, k){ var keys = careers[k].keys(); return { n:keys.filter(function(x){ return sets[k].has(x); }).length, of:keys.length }; }
  function tile(career, k, on){
    var c = careers[career], rw = c.reward(k).length;
    return '<button type="button" class="cu-tc-tile' + (on ? ' on' : '') + '" data-c="' + career + '" data-k="' + esc(k) + '" aria-label="' + esc(c.name(k) + ' · ' + (on ? U().unlocked : U().locked)) + '">' +
      '<span class="cu-tc-ic">' + c.icon(k) + '</span>' + (rw ? '<i class="cu-tc-rw" aria-hidden="true"></i>' : '') + '</button>';
  }
  // opts : { career:'all'|'seller'|..., careers:[...] }
  function trophyHtml(sets, opts){
    opts = opts || {}; var u = U(), list = opts.careers || ORDER, cur = opts.career || 'all';
    var tot = 0, totOf = 0; list.forEach(function(k){ var x = count(sets, k); tot += x.n; totOf += x.of; });
    var seg = '<div class="cu-tc-seg" role="tablist">' + ['all'].concat(list).map(function(k){
      var x = k === 'all' ? { n:tot, of:totOf } : count(sets, k);
      return '<button type="button" role="tab" aria-selected="' + (cur === k) + '" class="' + (cur === k ? 'on' : '') + '" data-tc="' + k + '">' + esc(k === 'all' ? u.all : u[k]) + '<span>' + x.n + '/' + x.of + '</span></button>';
    }).join('') + '</div>';
    var groups = (cur === 'all' ? list : [cur]).map(function(k){
      var keys = careers[k].keys(), x = count(sets, k);
      // débloqués d'abord, puis le reste : la progression se lit d'un coup d'œil
      var sorted = keys.filter(function(z){ return sets[k].has(z); }).concat(keys.filter(function(z){ return !sets[k].has(z); }));
      return '<div class="cu-tc-g" data-g="' + k + '"><div class="cu-tc-gh"><b>' + esc(u[k]) + '</b><span class="cu-tc-bar"><i style="width:' + (x.of ? Math.round(x.n / x.of * 100) : 0) + '%"></i></span><em>' + x.n + '/' + x.of + '</em></div>' +
        '<div class="cu-tc-grid">' + sorted.map(function(z){ return tile(k, z, sets[k].has(z)); }).join('') + '</div></div>';
    }).join('');
    return '<header class="cu-tc-h"><div><h2>' + esc(u.title) + '</h2><p>' + esc(u.sub) + '</p></div>' +
      '<div class="cu-tc-score" aria-label="' + tot + ' ' + esc(u.of) + ' ' + totOf + '"><b>' + tot + '</b><span>/' + totOf + '</span></div></header>' +
      '<div class="cu-tc-total"><i style="width:' + (totOf ? Math.round(tot / totOf * 100) : 0) + '%"></i></div>' + seg + '<div class="cu-tc-body">' + groups + '</div>' +
      '<button type="button" class="btn s cu-btn cu-tc-all" data-tc-all>' + esc(u.details) + ' ›</button>';
  }

  /* info-bulle au survol / focus d'une tuile */
  var tip = null;
  function showTip(el){
    hideTip(); var c = careers[el.getAttribute('data-c')], k = el.getAttribute('data-k'); if(!c) return;
    var on = el.classList.contains('on'), rw = c.reward(k), u = U();
    tip = d.createElement('div'); tip.className = 'cu-tc-tip';
    tip.innerHTML = '<div class="cu-tc-tip-h"><b>' + esc(c.name(k)) + '</b><span class="' + (on ? 'on' : '') + '">' + esc(on ? u.unlocked : u.locked) + '</span></div><p>' + esc(c.desc(k)) + '</p>' +
      (rw.length ? '<div class="cu-tc-tip-rw">' + esc(u.reward) + ' · ' + esc(u.frame) + ' « ' + esc(rw.map(frameName).join(' », « ')) + ' »</div>' : '');
    var acc = (getComputedStyle(el).getPropertyValue('--accent') || '').trim(); if(acc) tip.style.setProperty('--accent', acc);
    d.body.appendChild(tip);
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)), top = r.top - h - 10;
    if(top < 8) top = r.bottom + 10;
    tip.style.left = left + 'px'; tip.style.top = top + 'px';
  }
  function hideTip(){ if(tip){ tip.remove(); tip = null; } }
  d.addEventListener('mouseover', function(e){ var el = e.target.closest && e.target.closest('.cu-tc-tile'); if(el) showTip(el); else if(tip && !(e.target.closest && e.target.closest('.cu-tc-tip'))) hideTip(); });
  d.addEventListener('focusin', function(e){ var el = e.target.closest && e.target.closest('.cu-tc-tile'); if(el) showTip(el); });
  d.addEventListener('focusout', hideTip);
  d.addEventListener('scroll', hideTip, true);

  /* fenêtre de détail : liste lisible, filtres, récompenses (aperçu du cadre au survol) */
  function openDetail(sets, career, focusKey){
    hideTip();
    var u = U(), state = { c:career && career !== 'all' ? career : 'all', f:'all' };
    var ov = d.createElement('div'); ov.className = 'cu-tc-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', u.title);
    var host = d.querySelector('.cu-prof-host') || d.body, acc = (getComputedStyle(host).getPropertyValue('--accent') || '').trim(); if(acc) ov.style.setProperty('--accent', acc);
    function rows(){
      var list = state.c === 'all' ? ORDER : [state.c];
      return list.map(function(k){
        var c = careers[k], keys = c.keys().filter(function(z){ var on = sets[k].has(z); return state.f === 'all' || (state.f === 'on' ? on : !on); });
        if(!keys.length) return '';
        return '<h4>' + esc(u[k]) + ' <span>' + count(sets, k).n + '/' + count(sets, k).of + '</span></h4>' + keys.map(function(z){
          var on = sets[k].has(z), rw = c.reward(z);
          return '<div class="cu-tc-row' + (on ? ' on' : '') + '" data-c="' + k + '" data-k="' + esc(z) + '"><span class="cu-tc-ic">' + c.icon(z) + '</span>' +
            '<div class="cu-tc-row-t"><b>' + esc(c.name(z)) + '</b><p>' + esc(c.desc(z)) + '</p>' +
            (rw.length ? rw.map(function(f){ return '<span class="cu-tc-chip" data-frame="' + esc(f.key) + '">' + esc(u.frame) + ' · ' + esc(frameName(f)) + '</span>'; }).join('') : '') + '</div>' +
            '<span class="cu-tc-st">' + esc(on ? u.unlocked : u.locked) + '</span></div>';
        }).join('');
      }).join('') || '<p class="cu-tc-empty">' + esc(u.none) + '</p>';
    }
    function render(){
      ov.innerHTML = '<div class="cu-tc-p"><header><h3>' + esc(u.title) + '</h3><button type="button" class="modal-close" data-x aria-label="' + esc(u.close) + '">✕</button></header>' +
        '<div class="cu-tc-tools"><div class="cu-tc-seg">' + ['all'].concat(ORDER).map(function(k){ return '<button type="button" class="' + (state.c === k ? 'on' : '') + '" data-dc="' + k + '">' + esc(k === 'all' ? u.all : u[k]) + '</button>'; }).join('') + '</div>' +
        '<div class="cu-tc-seg">' + [['all', u.filterAll], ['on', u.filterOn], ['off', u.filterOff]].map(function(x){ return '<button type="button" class="' + (state.f === x[0] ? 'on' : '') + '" data-df="' + x[0] + '">' + esc(x[1]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="cu-tc-list">' + rows() + '</div></div>';
    }
    render();
    ov.addEventListener('click', function(e){
      if(e.target === ov || e.target.closest('[data-x]')){ close(); return; }
      var b = e.target.closest('[data-dc]'); if(b){ state.c = b.getAttribute('data-dc'); render(); return; }
      b = e.target.closest('[data-df]'); if(b){ state.f = b.getAttribute('data-df'); render(); return; }
    });
    ov.addEventListener('mouseover', function(e){
      var ch = e.target.closest && e.target.closest('.cu-tc-chip[data-frame]');
      if(ch){ try{ var f = SHOP_FRAMES.filter(function(x){ return x.key === ch.getAttribute('data-frame'); }); showFramePreview(ch, f); }catch(err){} }
      else { try{ hideFramePreview(); }catch(err){} }
    });
    function onKey(e){ if(e.key === 'Escape') close(); }
    function close(){ try{ hideFramePreview(); }catch(e){} ov.remove(); d.removeEventListener('keydown', onKey); d.body.classList.remove('cu-tc-open'); if(prev && prev.focus) prev.focus(); }
    var prev = d.activeElement;
    d.addEventListener('keydown', onKey);
    d.body.appendChild(ov); d.body.classList.add('cu-tc-open');
    var x = ov.querySelector('[data-x]'); if(x) x.focus();
    if(focusKey){ var row = ov.querySelector('.cu-tc-row[data-k="' + focusKey + '"]'); if(row){ row.classList.add('hl'); row.scrollIntoView({ block:'center' }); } }
  }

  /* ------------------------------------------------------------------ branchements */
  var lastUid = null;
  function init(){
    installTexts(); installFrames();
    setInterval(function(){ var u = me(); if(u !== lastUid){ lastUid = u; refreshMine(true); } }, 1500);
    // nouvelle notification « jobs » (validation, fin d'event…) : on relit ses succès
    var oSnd = window.playNotifSound;
    if(typeof oSnd === 'function') window.playNotifSound = function(cat){ var r = oSnd.apply(this, arguments); if(cat === 'jobs') setTimeout(function(){ refreshMine(false); }, 1500); return r; };
    d.addEventListener('cu:places', function(){ setTimeout(function(){ refreshMine(false); }, 1200); });   // un lieu ou une parcelle vient d'être enregistré
  }
  window.CUAch = { careers:careers, load:load, trophyHtml:trophyHtml, openDetail:openDetail, refreshMine:refreshMine, JOB_KEYS:JOB_KEYS, SCENE_KEYS:SCENE_KEYS };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
