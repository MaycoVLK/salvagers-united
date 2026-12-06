/* =====================================================================
   COURIERS UNITED · Succès (vitrine commune aux 3 carrières) + succès JOBBER
   - Les succès vendeur et coursier existent déjà (index.html) : on les relit tels quels.
   - Les succès jobber sont calculés côté serveur (sql/2026-11-30-jobber-achievements.sql) :
     ce fichier se contente de les afficher, de prévenir quand un nouveau tombe,
     et d'ajouter leurs récompenses (cadres animés pour la page entreprise).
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
  var S = function(r){ return '<svg viewBox="0 0 16 16" shape-rendering="crispEdges"><g fill="currentColor">' + r + '</g></svg>'; };
  var HOLE = ' fill="var(--panel)"';
  var JOB_ICONS = {
    j_first: S('<rect x="3" y="1" width="8" height="1"/><rect x="3" y="14" width="10" height="1"/><rect x="3" y="1" width="1" height="14"/><rect x="12" y="4" width="1" height="11"/><rect x="11" y="2" width="1" height="2"/><rect x="5" y="4" width="5" height="1"/><rect x="5" y="9" width="2" height="2"/><rect x="7" y="10" width="2" height="2"/><rect x="9" y="7" width="2" height="3"/>'),
    j_five: S('<rect x="1" y="2" width="14" height="1"/><rect x="1" y="13" width="14" height="1"/><rect x="1" y="2" width="1" height="12"/><rect x="14" y="2" width="1" height="12"/><rect x="3" y="4" width="4" height="3"/><rect x="9" y="4" width="4" height="3"/><rect x="3" y="9" width="4" height="3"/><rect x="9" y="9" width="4" height="3"/>'),
    j_twenty: S('<rect x="5" y="1" width="2" height="4"/><rect x="9" y="1" width="2" height="4"/><rect x="5" y="5" width="6" height="2"/><rect x="4" y="7" width="8" height="6"/><rect x="5" y="13" width="6" height="1"/><rect x="7" y="8" width="2" height="4"' + HOLE + '/><rect x="6" y="9" width="4" height="2"' + HOLE + '/>'),
    j_bounty: S('<rect x="7" y="1" width="2" height="4"/><rect x="7" y="11" width="2" height="4"/><rect x="1" y="7" width="4" height="2"/><rect x="11" y="7" width="4" height="2"/><rect x="4" y="3" width="8" height="1"/><rect x="4" y="12" width="8" height="1"/><rect x="3" y="4" width="1" height="8"/><rect x="12" y="4" width="1" height="8"/><rect x="7" y="7" width="2" height="2"/>'),
    j_escort: S('<rect x="2" y="2" width="12" height="2"/><rect x="2" y="4" width="2" height="5"/><rect x="12" y="4" width="2" height="5"/><rect x="3" y="9" width="2" height="2"/><rect x="11" y="9" width="2" height="2"/><rect x="5" y="11" width="2" height="2"/><rect x="9" y="11" width="2" height="2"/><rect x="7" y="13" width="2" height="2"/><rect x="6" y="5" width="4" height="5"/>'),
    j_crew: S('<rect x="2" y="3" width="3" height="3"/><rect x="7" y="1" width="2" height="3"/><rect x="6" y="2" width="4" height="1"/><rect x="11" y="3" width="3" height="3"/><rect x="1" y="7" width="5" height="6"/><rect x="6" y="5" width="4" height="9"/><rect x="10" y="7" width="5" height="6"/>'),
    j_verse: S('<rect x="1" y="7" width="14" height="1"/><rect x="2" y="5" width="3" height="5"/><rect x="1" y="6" width="5" height="3"/><rect x="7" y="4" width="3" height="7"/><rect x="6" y="5" width="5" height="5"/><rect x="12" y="6" width="3" height="3"/>'),
    j_payday: S('<rect x="3" y="11" width="10" height="3"/><rect x="4" y="8" width="8" height="3"/><rect x="3" y="5" width="10" height="3"/><rect x="4" y="2" width="8" height="3"/><rect x="6" y="3" width="4" height="1"' + HOLE + '/><rect x="6" y="12" width="4" height="1"' + HOLE + '/>'),
    j_allround: S('<rect x="2" y="7" width="12" height="3"/><rect x="3" y="6" width="10" height="1"/><rect x="3" y="10" width="10" height="1"/><rect x="10" y="3" width="2" height="3"/><rect x="11" y="2" width="2" height="1"/><rect x="4" y="11" width="2" height="3"/><rect x="7" y="8" width="2" height="1"' + HOLE + '/>'),
    j_pirate: S('<rect x="4" y="2" width="8" height="2"/><rect x="3" y="4" width="10" height="5"/><rect x="5" y="5" width="2" height="2"' + HOLE + '/><rect x="9" y="5" width="2" height="2"' + HOLE + '/><rect x="5" y="9" width="6" height="2"/><rect x="6" y="10" width="1" height="1"' + HOLE + '/><rect x="9" y="10" width="1" height="1"' + HOLE + '/><rect x="2" y="12" width="2" height="2"/><rect x="12" y="12" width="2" height="2"/><rect x="4" y="13" width="8" height="1"/>'),
    j_clean: S('<rect x="5" y="1" width="6" height="1"/><rect x="3" y="2" width="2" height="1"/><rect x="11" y="2" width="2" height="1"/><rect x="2" y="3" width="1" height="2"/><rect x="13" y="3" width="1" height="2"/><rect x="1" y="5" width="1" height="6"/><rect x="14" y="5" width="1" height="6"/><rect x="2" y="11" width="1" height="2"/><rect x="13" y="11" width="1" height="2"/><rect x="3" y="13" width="2" height="1"/><rect x="11" y="13" width="2" height="1"/><rect x="5" y="14" width="6" height="1"/><rect x="4" y="8" width="2" height="2"/><rect x="6" y="9" width="2" height="2"/><rect x="8" y="7" width="2" height="2"/><rect x="10" y="5" width="2" height="2"/>'),
    j_host: S('<rect x="1" y="6" width="3" height="4"/><rect x="4" y="5" width="2" height="6"/><rect x="6" y="4" width="2" height="8"/><rect x="8" y="3" width="2" height="10"/><rect x="11" y="4" width="1" height="1"/><rect x="12" y="7" width="3" height="2"/><rect x="11" y="11" width="1" height="1"/><rect x="3" y="10" width="2" height="4"/>'),
    j_admiral: S('<rect x="2" y="2" width="2" height="2"/><rect x="4" y="4" width="2" height="2"/><rect x="6" y="6" width="4" height="2"/><rect x="10" y="4" width="2" height="2"/><rect x="12" y="2" width="2" height="2"/><rect x="2" y="7" width="2" height="2"/><rect x="4" y="9" width="2" height="2"/><rect x="6" y="11" width="4" height="2"/><rect x="10" y="9" width="2" height="2"/><rect x="12" y="7" width="2" height="2"/>'),
    j_patron: S('<rect x="6" y="1" width="4" height="2"/><rect x="5" y="3" width="6" height="1"/><rect x="4" y="4" width="8" height="2"/><rect x="3" y="6" width="10" height="7"/><rect x="4" y="13" width="8" height="1"/><rect x="7" y="7" width="2" height="5"' + HOLE + '/><rect x="6" y="8" width="4" height="1"' + HOLE + '/><rect x="6" y="10" width="4" height="1"' + HOLE + '/>')
  };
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
  var UI = {
    fr:{ title:'Succès', sub:'Débloqués en vendant, livrant et réussissant des missions sur le site.', seller:'Vendeur', courier:'Coursier', jobber:'Jobber', all:'Tous',
      unlocked:'Débloqué', locked:'À débloquer', reward:'Récompense', frame:'Cadre', details:'Tout voir', close:'Fermer', filterAll:'Tous statuts', filterOn:'Débloqués', filterOff:'À débloquer',
      last:'Derniers débloqués', none:'Aucun succès pour l\'instant.', jRank:'Rang jobber : ', jAch:'Succès jobber : ', of:'sur',
      frameReticle:'Viseur', frameConvoy:'Convoi', frameFormation:'Escadrille', frameBlackflag:'Pavillon noir', frameRadar:'Radar' },
    en:{ title:'Achievements', sub:'Unlocked by selling, delivering and completing missions on the site.', seller:'Seller', courier:'Courier', jobber:'Jobber', all:'All',
      unlocked:'Unlocked', locked:'Locked', reward:'Reward', frame:'Frame', details:'See all', close:'Close', filterAll:'Any status', filterOn:'Unlocked', filterOff:'Locked',
      last:'Latest unlocked', none:'No achievement yet.', jRank:'Jobber rank: ', jAch:'Jobber achievement: ', of:'of',
      frameReticle:'Reticle', frameConvoy:'Convoy', frameFormation:'Squadron', frameBlackflag:'Black flag', frameRadar:'Radar' }
  };
  function U(){ return UI[lang()]; }
  // les noms de cadres passent par T (le sélecteur de cadres d'index.html lit d[f.nameKey])
  function installTexts(){
    try{ ['fr','en'].forEach(function(l){ var u = UI[l]; Object.assign(T[l], { frameReticle:u.frameReticle, frameConvoy:u.frameConvoy, frameFormation:u.frameFormation, frameBlackflag:u.frameBlackflag, frameRadar:u.frameRadar, unlockJAch:u.jAch, unlockJRank:u.jRank }); }); }catch(e){}
  }

  /* ------------------------------------------------------------------ les 3 carrières, une seule description */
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
      reward:function(k){ return frames(function(u){ return u.jach === k; }); } }
  };
  function frames(test){ try{ return SHOP_FRAMES.filter(function(f){ return f.unlock && test(f.unlock); }); }catch(e){ return []; } }
  function frameName(f){ var t = TT(); return t[f.nameKey] || f.key; }

  /* ------------------------------------------------------------------ données */
  var cache = {};
  function load(uid, force){
    if(!uid) return Promise.resolve({ seller:new Set(), courier:new Set(), jobber:new Set(), at:{} });
    var c = cache[uid];
    if(c && !force && Date.now() - c.t < 60000) return c.p;
    var p = Promise.all([
      safe(sb.from('seller_achievements').select('key').eq('seller_id', uid)),
      safe(sb.from('courier_achievements').select('key').eq('courier_id', uid)),
      safe(sb.from('job_achievements').select('key,unlocked_at').eq('user_id', uid))
    ]).then(function(r){
      var out = { seller:new Set(), courier:new Set(), jobber:new Set(), at:{} };
      ((r[0] && r[0].data) || []).forEach(function(x){ out.seller.add(x.key); });
      ((r[1] && r[1].data) || []).forEach(function(x){ out.courier.add(x.key); });
      ((r[2] && r[2].data) || []).forEach(function(x){ out.jobber.add(x.key); out.at['jobber:' + x.key] = x.unlocked_at; });
      return out;
    });
    cache[uid] = { t:Date.now(), p:p };
    return p;
  }

  /* ------------------------------------------------------------------ mes succès jobber : récompenses + annonce des nouveaux */
  var JA = new Set(), jobsDone = 0, mineReady = false;
  function seenKey(uid){ return 'cu-jach-seen-' + uid; }
  async function refreshMine(sync){
    var uid = me(); if(!uid){ JA = new Set(); jobsDone = 0; return; }
    if(sync) await safe(sb.rpc('job_ach_sync'));   // filet de sécurité : les triggers font déjà le travail
    var r = await Promise.all([ load(uid, true), safe((window.CUKit && window.CUKit.jobStats ? window.CUKit.jobStats(uid) : sb.rpc('job_stats', { p_user:uid }))) ]);
    JA = r[0].jobber;
    var js = (r[1] && r[1].data) || {}; jobsDone = (js.validated || 0) + (js.completed || 0);
    mineReady = true;
    announce(uid, r[0]);
  }
  function announce(uid, sets){
    var seen = null; try{ seen = JSON.parse(localStorage.getItem(seenKey(uid)) || 'null'); }catch(e){}
    var keys = Array.from(sets.jobber);
    if(seen){
      keys.filter(function(k){ return seen.indexOf(k) === -1; }).forEach(function(k, i){
        setTimeout(function(){
          try{ toastShow('🏆 ' + (TT().achvUnlocked || '') + ' ' + careers.jobber.name(k)); }catch(e){}
          try{ var el = d.querySelector('.cu-tc-tile[data-c="jobber"][data-k="' + k + '"]'); pixelBurst(el || d.body, 20); }catch(e){}
        }, 500 + i * 900);
      });
    }
    try{ localStorage.setItem(seenKey(uid), JSON.stringify(keys)); }catch(e){}
  }

  /* ------------------------------------------------------------------ cadres-récompenses jobber */
  var NEW_FRAMES = [
    { key:'radar', nameKey:'frameRadar', unlock:{ jrank:'mercenary', jobs:5 } },
    { key:'reticle', nameKey:'frameReticle', unlock:{ jach:'j_bounty' } },
    { key:'convoy', nameKey:'frameConvoy', unlock:{ jach:'j_escort' } },
    { key:'blackflag', nameKey:'frameBlackflag', unlock:{ jach:'j_pirate' } },
    { key:'formation', nameKey:'frameFormation', unlock:{ jach:'j_admiral' } }
  ];
  var JOB_FRAME_KEYS = NEW_FRAMES.map(function(f){ return f.key; });
  function installFrames(){
    try{ NEW_FRAMES.forEach(function(f){ if(!SHOP_FRAMES.some(function(x){ return x.key === f.key; })) SHOP_FRAMES.push(f); }); }catch(e){ return; }
    var oMet = window.unlockRuleMet, oTxt = window.unlockRuleText, oApply = window.applyShopFrame, oFor = window.framesForReward;
    if(typeof oMet === 'function') window.unlockRuleMet = function(rule){
      if(rule && (rule.jach || rule.jrank)){
        try{ if(shopUnlockCtx && shopUnlockCtx.admin) return true; }catch(e){}
        if(rule.jach) return JA.has(rule.jach);
        return jobsDone >= (rule.jobs || 0);
      }
      return oMet.apply(this, arguments);
    };
    if(typeof oTxt === 'function') window.unlockRuleText = function(rule){
      if(rule && rule.jach) return U().jAch + careers.jobber.name(rule.jach);
      if(rule && rule.jrank) return U().jRank + (window.CURanks ? window.CURanks.label(rule.jrank) : rule.jrank);
      return oTxt.apply(this, arguments);
    };
    if(typeof oFor === 'function') window.framesForReward = function(kind, key){
      if(kind === 'jach') return frames(function(u){ return u.jach === key; });
      return oFor.apply(this, arguments);
    };
    if(typeof oApply === 'function') window.applyShopFrame = function(host, key){
      if(JOB_FRAME_KEYS.indexOf(key) === -1) return oApply.apply(this, arguments);
      return buildFrame(host, key, oApply);
    };
  }

  /* scènes animées (canvas) : une seule boucle pour toutes, en pause hors écran et onglet caché */
  var scenes = new Set(), raf = null, last = 0;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  var io = window.IntersectionObserver ? new IntersectionObserver(function(es){ es.forEach(function(e){ var s = e.target.__cuScene; if(s) s.vis = e.isIntersecting; }); kick(); }) : null;
  function buildFrame(host, key, oApply){
    if(!host) return;
    var layer = host.querySelector(':scope > .shop-frame-layer');
    if(layer && layer.className === 'shop-frame-layer frame-' + key && layer.dataset.built) return;
    oApply(host, 'none');                        // nettoie l'éventuel cadre précédent
    layer = d.createElement('div'); layer.className = 'shop-frame-layer frame-' + key; layer.dataset.built = '1'; host.appendChild(layer);
    var back = d.createElement('div'); back.className = 'shop-frame-extra shop-frame-back';
    host.insertBefore(back, layer); if(getComputedStyle(host).isolation !== 'isolate') host.style.isolation = 'isolate';
    var cv = d.createElement('canvas'); cv.style.cssText = 'position:absolute; inset:0; width:100%; height:100%;'; back.appendChild(cv);
    var sc = { key:key, cv:cv, host:host, layer:layer, ctx:cv.getContext('2d'), W:0, H:0, t:Math.random() * 10, vis:true, st:{}, col:'#ffa43a', colAge:99 };
    cv.__cuScene = sc; scenes.add(sc); if(io) io.observe(cv);
    sizeScene(sc); draw(sc, 0);
    kick();
  }
  function sizeScene(sc){
    var r = sc.host.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    var W = Math.max(60, Math.round(r.width)), H = Math.max(40, Math.round(r.height));
    if(W === sc.W && H === sc.H) return;
    sc.W = W; sc.H = H; sc.cv.width = Math.round(W * dpr); sc.cv.height = Math.round(H * dpr);
    sc.ctx.setTransform(dpr, 0, 0, dpr, 0, 0); sc.st = {};
  }
  function kick(){ if(!raf && !reduce && scenes.size){ last = performance.now(); raf = requestAnimationFrame(tick); } }
  function tick(now){
    raf = null;
    var dt = Math.min(.05, (now - last) / 1000); last = now;
    var any = false;
    scenes.forEach(function(sc){
      if(!sc.cv.isConnected){ scenes.delete(sc); if(io) io.unobserve(sc.cv); return; }
      if(!sc.vis || d.hidden) return;
      any = true; sizeScene(sc); sc.t += dt; draw(sc, dt);
    });
    if(any && scenes.size) raf = requestAnimationFrame(tick);
  }
  d.addEventListener('visibilitychange', function(){ if(!d.hidden) kick(); });
  function rnd(a, b){ return a + Math.random() * (b - a); }

  // pixel art : '#' = plein, '+' = clair, '-' = sombre
  var BMP = {
    fighter:['..##....','.####...','########','.####...','..##....'],
    hauler:['....######....','..##########..','##############','##############','..##########..','....######....'],
    skull:['..######..','.########.','##..##..##','##..##..##','##########','.###..###.','..######..','..#.##.#..'],
    bones:['##......##','.##....##.','...####...','.##....##.','##......##']
  };
  function bmp(ctx, rows, x, y, p, flip){
    var w = rows[0].length, h = rows.length;
    for(var j = 0; j < h; j++) for(var i = 0; i < w; i++){
      var ch = rows[j][flip ? w - 1 - i : i]; if(ch === '.') continue;
      ctx.fillRect(Math.round(x + (i - w / 2) * p), Math.round(y + (j - h / 2) * p), p, p);
    }
  }
  function draw(sc, dt){
    var c = sc.ctx, W = sc.W, H = sc.H, t = sc.t, st = sc.st;
    if(++sc.colAge > 60){ sc.col = (getComputedStyle(sc.host).getPropertyValue('--accent') || '#ffa43a').trim() || '#ffa43a'; sc.colAge = 0; }
    var col = sc.col, p = Math.max(2, Math.round(Math.min(W, H) / 70));
    c.clearRect(0, 0, W, H); c.fillStyle = col; c.strokeStyle = col; c.globalAlpha = 1; c.shadowBlur = 0; c.shadowColor = col;

    if(sc.key === 'radar'){
      // radar dans le coin bas-droit : anneaux, balayage avec traînée, échos qui s'allument au passage
      var R = Math.min(W * .42, H * .9), cx = W - p * 6, cy = H - p * 4;
      if(!st.blips){ st.blips = []; for(var i = 0; i < 7; i++) st.blips.push({ a:rnd(Math.PI, 1.5 * Math.PI), r:rnd(.25, .95), lit:0 }); }
      c.lineWidth = 1; c.globalAlpha = .22;
      for(var k = 1; k <= 4; k++){ c.beginPath(); c.arc(cx, cy, R * k / 4, Math.PI, 1.5 * Math.PI); c.stroke(); }
      c.beginPath(); c.moveTo(cx - R, cy); c.lineTo(cx, cy); c.lineTo(cx, cy - R); c.stroke();
      var a = Math.PI + ((t * .9) % (Math.PI / 2 + .6));   // balayage du quart de cercle, avec une pause
      if(a <= 1.5 * Math.PI){
        for(var s = 0; s < 18; s++){ var aa = a - s * .03; if(aa < Math.PI) break; c.globalAlpha = .28 * (1 - s / 18); c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, R, aa - .03, aa); c.closePath(); c.fill(); }
        c.globalAlpha = .75; c.lineWidth = Math.max(1, p * .6); c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); c.stroke();
      }
      st.blips.forEach(function(b){
        if(a <= 1.5 * Math.PI && Math.abs(a - b.a) < .05) b.lit = 1;
        b.lit = Math.max(0, b.lit - dt * .45);
        if(b.lit <= 0 && Math.random() < dt * .05){ b.a = rnd(Math.PI, 1.5 * Math.PI); b.r = rnd(.25, .95); }
        if(b.lit > 0){ c.globalAlpha = .9 * b.lit; c.shadowBlur = 8; c.fillRect(Math.round(cx + Math.cos(b.a) * R * b.r - p), Math.round(cy + Math.sin(b.a) * R * b.r - p), p * 2, p * 2); c.shadowBlur = 0; }
      });
    }

    else if(sc.key === 'reticle'){
      // un viseur glisse d'une cible à l'autre, se verrouille, la cible clignote puis disparaît
      var rr = Math.max(14, Math.min(W, H) * .16), mg = rr * 1.5 + p * 2;
      var pick = function(){ st.tx = rnd(Math.max(mg, W * .5), Math.max(mg + 1, W - mg)); st.ty = rnd(Math.min(mg, H / 2), Math.max(Math.min(mg, H / 2) + 1, H - mg)); };
      if(!st.ph){ st.x = W * .7; st.y = H * .5; st.ph = 'move'; st.k = 0; pick(); }
      st.k += dt;
      if(st.ph === 'move'){ var e = Math.min(1, st.k / 1.6); var ease = e < .5 ? 2 * e * e : 1 - Math.pow(-2 * e + 2, 2) / 2;
        st.cx = st.x + (st.tx - st.x) * ease; st.cy = st.y + (st.ty - st.y) * ease; if(e >= 1){ st.ph = 'lock'; st.k = 0; st.x = st.tx; st.y = st.ty; } }
      else if(st.ph === 'lock'){ st.cx = st.x; st.cy = st.y; if(st.k > 1.4){ st.ph = 'move'; st.k = 0; pick(); } }
      var lockK = st.ph === 'lock' ? Math.min(1, st.k / .25) : 0;
      // cible
      var blink = st.ph === 'lock' ? (Math.floor(st.k * 8) % 2 ? .9 : .3) : .45;
      c.globalAlpha = st.ph === 'lock' && st.k > 1.1 ? 0 : blink; c.fillRect(Math.round((st.ph === 'move' ? st.tx : st.x) - p), Math.round((st.ph === 'move' ? st.ty : st.y) - p), p * 2, p * 2);
      // viseur
      var X = st.cx, Y = st.cy; c.globalAlpha = .6; c.lineWidth = Math.max(1, p * .5);
      c.beginPath(); c.arc(X, Y, rr * .55, 0, 6.283); c.stroke();
      c.fillRect(Math.round(X - rr), Math.round(Y), Math.round(rr * .35), Math.max(1, p * .5)); c.fillRect(Math.round(X + rr * .65), Math.round(Y), Math.round(rr * .35), Math.max(1, p * .5));
      c.fillRect(Math.round(X), Math.round(Y - rr), Math.max(1, p * .5), Math.round(rr * .35)); c.fillRect(Math.round(X), Math.round(Y + rr * .65), Math.max(1, p * .5), Math.round(rr * .35));
      // crochets d'angle qui se resserrent au verrouillage
      var bx = rr * (1.35 - .45 * lockK), bl = rr * .4; c.globalAlpha = .45 + .5 * lockK; if(lockK) { c.shadowBlur = 10 * lockK; }
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){ var x0 = X + q[0] * bx, y0 = Y + q[1] * bx;
        c.fillRect(Math.round(Math.min(x0, x0 - q[0] * bl)), Math.round(y0 - (q[1] > 0 ? p : 0)), Math.round(bl), p);
        c.fillRect(Math.round(x0 - (q[0] > 0 ? p : 0)), Math.round(Math.min(y0, y0 - q[1] * bl)), p, Math.round(bl)); });
      c.shadowBlur = 0;
      if(lockK >= 1){ c.globalAlpha = .7; c.font = '600 ' + Math.max(9, p * 4) + 'px "CU Mono", monospace'; c.fillText('LOCK', Math.round(X + bx + p * 2), Math.round(Y - bx + p * 4)); }
    }

    else if(sc.key === 'convoy'){
      // un cargo traverse lentement, escorté par deux chasseurs qui tissent autour de lui
      var per = 14, u = (t % per) / per, hx = -W * .15 + u * W * 1.3, hy = H * .58 + Math.sin(t * .6) * p * 2;
      if(!st.trail) st.trail = [];
      var es = [[-1, 0], [1, 2.1]].map(function(o){ return { x:hx + Math.cos(t * 1.3 + o[1]) * p * 14, y:hy + o[0] * p * 9 + Math.sin(t * 2.1 + o[1]) * p * 3 }; });
      if(Math.random() < .9){ st.trail.push({ x:hx - p * 7, y:hy + rnd(-p, p), a:.5, s:p }); es.forEach(function(f){ st.trail.push({ x:f.x - p * 4, y:f.y, a:.45, s:Math.max(1, p * .7) }); }); }
      st.trail = st.trail.filter(function(q){ q.a -= dt * .55; q.x -= dt * p * 6; return q.a > 0; });
      st.trail.forEach(function(q){ c.globalAlpha = q.a * .6; c.fillRect(Math.round(q.x), Math.round(q.y), q.s, q.s); });
      c.globalAlpha = .55; bmp(c, BMP.hauler, hx, hy, p);
      c.globalAlpha = .8; es.forEach(function(f){ bmp(c, BMP.fighter, f.x, f.y, Math.max(1, Math.round(p * .75))); });
    }

    else if(sc.key === 'formation'){
      // escadrille en V qui traverse en diagonale, toutes les quelques secondes
      if(!st.waves) st.waves = [];
      st.next = (st.next == null ? .2 : st.next) - dt;
      if(st.next <= 0){ st.waves.push({ k:0, y0:rnd(H * .45, H * .95), sp:rnd(.11, .15) }); st.next = rnd(4.5, 7); }
      st.waves = st.waves.filter(function(w){ w.k += dt * w.sp; return w.k < 1.25; });
      var q = Math.max(1, Math.round(p * .8));
      st.waves.forEach(function(w){
        var lx = -W * .1 + w.k * W * 1.2, ly = w.y0 - w.k * H * .55;
        [[0,0],[-1,1],[1,1],[-2,2],[2,2]].forEach(function(o){
          var x = lx - Math.abs(o[1]) * q * 11, y = ly + o[0] * q * 8;
          c.globalAlpha = .18; for(var i = 1; i < 6; i++) c.fillRect(Math.round(x - i * q * 4), Math.round(y + i * q * 1.8), q, q);
          c.globalAlpha = .75; bmp(c, BMP.fighter, x, y, q);
        });
      });
    }

    else if(sc.key === 'blackflag'){
      // drapeau pirate qui flotte à droite, braises qui montent
      var fw = Math.min(W * .22, H * 1.1), fh = fw * .62, px = W - fw - p * 8, py = H * .5 - fh / 2;
      c.globalAlpha = .6; c.fillRect(Math.round(px - p), Math.round(py - p * 2), p, Math.round(H - py + p * 2));
      var cols = 24, cw = fw / cols, wave = function(i){ return Math.sin(t * 3 - i * .45) * (i / cols) * p * 2.2; };
      c.globalAlpha = .38; c.beginPath(); c.moveTo(px, py);
      for(var i2 = 1; i2 <= cols; i2++) c.lineTo(px + i2 * cw, py + wave(i2));
      for(var i3 = cols; i3 >= 0; i3--) c.lineTo(px + i3 * cw, py + fh + wave(i3));
      c.closePath(); c.fill();
      c.globalAlpha = .12; for(var i4 = 2; i4 < cols; i4 += 4){ var sh = Math.cos(t * 3 - i4 * .45); if(sh > 0) c.fillRect(Math.round(px + i4 * cw), Math.round(py + wave(i4)), Math.ceil(cw * 2), Math.round(fh)); }
      var sp = Math.max(1, Math.round(fw / 26)), mx = px + fw * .5, wob = Math.sin(t * 3 - 12 * .45) * .5 * p * 2.2;
      c.globalAlpha = .95; c.save(); c.globalCompositeOperation = 'destination-out'; bmp(c, BMP.skull, mx, py + fh * .4 + wob, sp); bmp(c, BMP.bones, mx, py + fh * .4 + wob + sp * 8, sp); c.restore();
      if(!st.emb) st.emb = [];
      if(Math.random() < dt * 6) st.emb.push({ x:rnd(W * .35, W), y:H + 4, v:rnd(10, 26), a:rnd(.3, .7) });
      st.emb = st.emb.filter(function(m){ m.y -= m.v * dt; m.x += Math.sin(t * 2 + m.y * .05) * dt * 6; m.a -= dt * .12; return m.a > 0 && m.y > -4; });
      st.emb.forEach(function(m){ c.globalAlpha = m.a; c.fillRect(Math.round(m.x), Math.round(m.y), Math.max(1, p * .6), Math.max(1, p * .6)); });
    }
    c.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------ vitrine de succès (page entreprise) */
  var ORDER = ['seller','courier','jobber'];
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
      '<button type="button" class="cu-btn cu-tc-all" data-tc-all>' + esc(u.details) + ' ›</button>';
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
  }
  window.CUAch = { careers:careers, load:load, trophyHtml:trophyHtml, openDetail:openDetail, refreshMine:refreshMine, JOB_KEYS:JOB_KEYS };
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
})();
