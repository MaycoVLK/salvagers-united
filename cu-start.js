/* =====================================================================
   COURIERS UNITED · Première connexion, et vaisseau principal (prototype « CU en points », validé le 27/12/2026)
   Un écran par question, sur la page dans l'ombre, le nuage de points en face :
     nouveau joueur : pseudo RSI (obligatoire) → vaisseau → son nom → envies → organisation → visite guidée ;
       organisation : j'en dirige une (ce que CU fait pour elle, puis la créer), j'en fais partie ou j'en cherche une (l'annuaire), je joue solo ;
     joueur déjà inscrit, une seule fois : vaisseau (le sien est déjà proposé s'il en a un) → son nom → envies.
   Les vaisseaux sont ceux de Commerce (CUTrade.loadShips, /api/uex?q=vehicles) ; un nom absent de la liste peut être écrit à la main.
   Enregistré à chaque réponse : profiles.rsi_handle, ship_class, ship_name ; envies dans ce navigateur (cu-want, lu par cu-pont.js).
   Déjà fait : profiles.start_done_at (sql/2026-12-28-premiere-connexion.sql), et en secours dans ce navigateur.
     CUStart.edit() : changer de vaisseau depuis son profil (cu-company.js)
     CUStart.open() · CUStart.due() → vrai tant qu'il reste à le faire (la visite guidée attend)
   ===================================================================== */
(function(){
  'use strict';
  var w = window, d = document;
  var TX = {
    fr:{ hello:'Couriers United', helloS:'Des joueurs qui livrent, escortent et se secourent', back:'Content de te revoir, {n}', step:'Étape {i} sur {n}', next:'Continuer', prev:'Retour', later:'Plus tard', quit:'Annuler',
      rsi:'Ton pseudo en jeu ?', rsiS:'Ton pseudo RSI. Les autres joueurs s\'en servent pour t\'ajouter.', rsiPh:'ex. Mayco_SC',
      ship:'Tu voles avec quoi ?', shipS:'Ton vaisseau principal. On calcule tes routes avec, et il s\'affiche sur ton profil.', find:'Chercher un vaisseau', mine:'Le tien', use:'Garder « {q} »', none:'Pas dans la liste.', load:'On ouvre le hangar…', err:'La liste ne répond pas. Écris le nom de ton vaisseau.',
      name:'Il a un nom ?', nameS:'Il apparaîtra sous ses couleurs, sur ton profil.', namePh:'ex. La Rouille', noName:'Sans nom',
      want:'Qu\'est-ce qui te tente ?', wants:[['money', 'Gagner de l\'argent', 'coins'], ['crew', 'Voler à plusieurs', 'crew'], ['sell', 'Vendre mes objets', 'tag'], ['any', 'Un peu de tout', 'route']],
      org:'Tu joues avec une organisation ?', orgs:[['lead', 'J\'en dirige une', 'wing'], ['mem', 'J\'en fais partie', 'crew'], ['find', 'J\'en cherche une', 'find'], ['no', 'Je joue solo', 'helm']],
      lead:'Tes sorties, sans courir après les réponses', beats:[['crew', 'Un event, une place par casque', 'Date, vaisseaux, postes. Chacun prend sa place, et tu vois qui manque.'], ['job', 'Tes jobs, pour les tiens', 'Prime, minage, escorte : réservés à tes membres, ou ouverts à tous pour recruter.'], ['bubble', 'Annoncés sur ton Discord', 'Le bot poste chaque sortie dans ton salon. Un lien suffit pour faire entrer tes membres.']], mk:'Créer mon organisation',
      memT:'La tienne est déjà là ?', memS:'Trouve-la et entre. Sinon, envoie un message à ton chef : son QG est prêt en une minute.', findT:'Elles recrutent', findS:'Entre tout de suite, ou envoie une demande.', findO:'Chercher une organisation', mems:['1 membre', '{n} membres'], join:'Entrer', ask:'Demander', inv:'Sur invitation', copy:'Copier le message pour mon chef', copied:'Message copié.', noOrg:'Aucune à ce nom.', noList:'Aucune pour l\'instant.', loadO:'On consulte l\'annuaire…', cont:'Continuer', inOrg:'Tu fais partie de {o}.', askOrg:'Demande envoyée à {o}.',
      end:'Bienvenue, {n}', endS:'On te fait faire le tour ? Une minute.', tour:'Lancer la visite', bad:'Impossible d\'enregistrer : ' },
    en:{ hello:'Couriers United', helloS:'Players who deliver, escort and rescue each other', back:'Good to see you, {n}', step:'Step {i} of {n}', next:'Continue', prev:'Back', later:'Later', quit:'Cancel',
      rsi:'Your in-game handle?', rsiS:'Your RSI handle. Other players use it to add you.', rsiPh:'e.g. Mayco_SC',
      ship:'What do you fly?', shipS:'Your main ship. We compute your routes with it, and it shows on your profile.', find:'Search for a ship', mine:'Yours', use:'Keep "{q}"', none:'Not in the list.', load:'Opening the hangar…', err:'The list is not responding. Type the name of your ship.',
      name:'Does it have a name?', nameS:'It will show on your profile.', namePh:'e.g. Rust Bucket', noName:'No name',
      want:'What sounds good?', wants:[['money', 'Making money', 'coins'], ['crew', 'Flying with others', 'crew'], ['sell', 'Selling my items', 'tag'], ['any', 'A bit of everything', 'route']],
      org:'Do you play with an organization?', orgs:[['lead', 'I lead one', 'wing'], ['mem', 'I\'m in one', 'crew'], ['find', 'I\'m looking for one', 'find'], ['no', 'I play solo', 'helm']],
      lead:'Your outings, without chasing replies', beats:[['crew', 'An event, one seat per helmet', 'Date, ships, stations. Everyone takes their seat, and you see who is missing.'], ['job', 'Your jobs, for your own', 'Bounty, mining, escort: reserved for your members, or open to all to recruit.'], ['bubble', 'Announced on your Discord', 'The bot posts every outing in your channel. One link is enough to bring your members in.']], mk:'Create my organization',
      memT:'Is yours already here?', memS:'Find it and get in. If not, send your leader a message: the HQ is ready in a minute.', findT:'They\'re recruiting', findS:'Get in right away, or send a request.', findO:'Search for an organization', mems:['1 member', '{n} members'], join:'Join', ask:'Request', inv:'Invite only', copy:'Copy the message for my leader', copied:'Message copied.', noOrg:'None with that name.', noList:'None yet.', loadO:'Checking the directory…', cont:'Continue', inOrg:'You are in {o}.', askOrg:'Request sent to {o}.',
      end:'Welcome, {n}', endS:'Want a quick tour? It takes a minute.', tour:'Start the tour', bad:'Could not save: ' }
  };
  function L(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function fill(s, o){ return s.replace(/\{(\w+)\}/g, function(m, k){ return o[k] == null ? '' : o[k]; }); }
  function uid(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile && profile.id === uid() ? profile : null; }catch(e){ return null; } }
  function ls(k, v){ try{ if(v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); }catch(e){} return null; }
  function key(k){ return k + ':' + uid(); }
  function norm(x){ return String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); }
  function clean(v, n){ return String(v || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }

  /* ---------- à faire ? ---------- */
  function noRsi(p){ return !(p.rsi_handle || '').trim(); }
  function fresh(p){ return Date.now() - new Date(p.created_at || 0).getTime() < 14 * 864e5 && !(p.ship_class || '').trim(); }   // inscrit depuis peu et sans vaisseau : la question ne se passe pas
  function due(){
    var p = prof(); if(!p) return false;
    if(noRsi(p)) return true;
    if(p.start_done_at || ls(key('cu-start2'))) return false;
    return !(+ls(key('cu-start-later')) > Date.now());
  }
  function markDone(){
    ls(key('cu-start2'), '1'); var p = prof(), at = new Date().toISOString(); if(!p || !('start_done_at' in p)) return;   // colonne absente tant que le SQL n'est pas lancé : ce navigateur s'en souvient
    p.start_done_at = at; sb.from('profiles').update({ start_done_at:at }).eq('id', p.id).then(function(){}, function(){});
  }

  /* ---------- l'écran ---------- */
  var P = null, box = null, S = null, shape = null, shipsP = null, tick = 0;
  function steps(){ return S.edit ? ['ship', 'name'] : (S.isNew ? ['rsi'] : []).concat(['ship', 'name', 'want'], S.young && askOrg() ? ['org'] : []); }
  // la question de l'organisation : joueurs arrivés depuis moins de 14 jours, sans organisation, sans demande en cours et pas venus par une invitation
  function askOrg(){ var O = w.CUOrg; return !!O && !O.mine() && !O.pending() && !O.invited(); }
  var SUB = { lead:1, mem:1, find:1 }; function top(k){ return SUB[k] ? 'org' : k; }
  function tall(){ return innerWidth < 900; }
  function open(edit){
    if(P || !w.CUPts || !uid() || !prof()) return;
    var p = prof(), H = w.CUPts.shape;
    S = { young:Date.now() - new Date(p.created_at || 0).getTime() < 14 * 864e5, edit:edit === true && !noRsi(p), isNew:noRsi(p), must:edit !== true && (noRsi(p) || fresh(p)), rsi:(p.rsi_handle || '').trim(), ship:(p.ship_class || '').trim(), was:(p.ship_class || '').trim(), name:(p.ship_name || '').trim(), want:ls(key('cu-want')) || '', at:'', q:'', id:uid() };
    P = w.CUPts.layer(S.edit ? 'is-start' : 'is-start is-intro'); d.documentElement.classList.add('cu-start-on');
    P.r.setAttribute('role', 'dialog'); P.r.setAttribute('aria-modal', 'true'); P.r.setAttribute('aria-label', T().hello);
    box = d.createElement('div'); box.className = 'cu-st'; box.hidden = true; P.r.appendChild(box);
    box.addEventListener('click', onClick); box.addEventListener('input', onInput); box.addEventListener('keydown', onKey); box.addEventListener('pointerover', onOver);
    loadShips(); if(S.edit){ go('ship'); return; }
    var t = T(), me = P, m = d.createElement('div'); m.className = 'cu-pl-m'; m.setAttribute('role', 'status'); m.innerHTML = '<b>' + esc(S.isNew ? t.hello : fill(t.back, { n:S.rsi })) + '</b><span>' + esc(S.isNew ? t.helloS : '') + '</span>'; P.r.appendChild(m);
    P.E.go(H.dust(), { dur:1 });
    setTimeout(function(){ if(P !== me) return; P.E.go(H.mascot({ free:0 }), { dur:1300 }); }, 60);
    setTimeout(function(){ if(P === me) m.classList.add('on'); }, 800);
    setTimeout(function(){ if(P !== me) return; m.classList.remove('on'); setTimeout(function(){ m.remove(); }, 400); setTimeout(function(){ if(P !== me) return; P.r.classList.remove('is-intro'); go(steps()[0]); }, 280); }, S.isNew ? 2500 : 1900);
  }
  function close(){ if(!P) return; var x = P; P = box = shape = null; clearInterval(beatT); clearInterval(seatT); d.documentElement.classList.remove('cu-start-on'); x.r.classList.add('bye'); setTimeout(x.off, 420); }
  function loadShips(){
    if(!w.CUTrade || !w.CUTrade.loadShips){ S.ships = []; return; }
    shipsP = w.CUTrade.loadShips().then(function(l){ if(S){ S.ships = (l || []).slice().sort(function(a, b){ return a.n.localeCompare(b.n); }); if(S.at === 'ship') list(); } }, function(){ if(S){ S.ships = []; S.bad = true; if(S.at === 'ship') list(); } });
  }
  function bar(){ var l = steps(), i = l.indexOf(top(S.at)); return '<div class="cu-st-bar" role="img" aria-label="' + esc(fill(T().step, { i:i + 1, n:l.length })) + '">' + l.map(function(_, k){ return '<i class="' + (k <= i ? 'on' : '') + '"></i>'; }).join('') + '</div>'; }
  function backBtn(){ return steps().indexOf(top(S.at)) > 0 && S.at !== 'ship' ? '<button type="button" class="cu-st-q" data-st="prev">' + esc(T().prev) + '</button>' : ''; }
  function laterBtn(){ return S.must ? '' : '<button type="button" class="cu-st-q" data-st="later">' + esc(S.edit ? T().quit : T().later) + '</button>'; }
  function go(k){
    var t = T(), H = w.CUPts.shape, h = ''; if(!P) return; clearInterval(beatT); S.at = k; P.r.setAttribute('data-at', k);
    if(k === 'rsi'){
      shape = H.mascot({ name:S.rsi }); h = bar() + '<h2>' + esc(t.rsi) + '</h2><p>' + esc(t.rsiS) + '</p><input type="text" data-in="rsi" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="' + esc(t.rsiPh) + '" aria-label="' + esc(t.rsi) + '" value="' + esc(S.rsi) + '"><div class="cu-st-row"><button type="button" class="btn-primary" data-st="rsi">' + esc(t.next) + '</button></div>';
    } else if(k === 'ship'){
      shape = H.hull(); h = bar() + '<h2>' + esc(t.ship) + '</h2><p>' + esc(t.shipS) + '</p><input type="search" data-in="ship" maxlength="60" autocomplete="off" spellcheck="false" placeholder="' + esc(t.find) + '" aria-label="' + esc(t.find) + '" value="' + esc(S.q) + '"><div class="cu-st-list" data-list></div><div class="cu-st-row">' + laterBtn() + '</div>';
    } else if(k === 'name'){
      shape = H.hull({ name:S.name }); h = bar() + '<h2>' + esc(t.name) + '</h2><p><b>' + esc(S.ship) + '</b>. ' + esc(t.nameS) + '</p><input type="text" data-in="name" maxlength="30" autocomplete="off" spellcheck="false" placeholder="' + esc(t.namePh) + '" aria-label="' + esc(t.name) + '" value="' + esc(S.name) + '"><div class="cu-st-row"><button type="button" class="btn-primary" data-st="name">' + esc(S.name ? t.next : t.noName) + '</button>' + backBtn() + '</div>';
    } else if(k === 'want'){
      S.hot = ''; h = bar() + '<h2>' + esc(t.want) + '</h2><div class="cu-st-list is-w">' + t.wants.map(function(x){ return '<button type="button" data-st="want" data-v="' + x[0] + '" aria-pressed="' + (S.want === x[0]) + '"><b>' + esc(x[1]) + '</b></button>'; }).join('') + '</div><div class="cu-st-row">' + backBtn() + '</div>'; shape = wantShape(S.want || 'money');
    } else if(k === 'org'){
      S.hot = ''; h = bar() + '<h2>' + esc(t.org) + '</h2><div class="cu-st-list is-w">' + t.orgs.map(function(x){ return '<button type="button" data-st="org" data-v="' + x[0] + '" aria-pressed="' + (S.org === x[0]) + '"><b>' + esc(x[1]) + '</b></button>'; }).join('') + '</div><div class="cu-st-row">' + backBtn() + '</div>'; shape = orgShape(S.org || 'lead');
    } else if(k === 'lead'){
      h = bar() + '<h2>' + esc(t.lead) + '</h2><div class="cu-st-beats">' + t.beats.map(function(x, n){ return '<button type="button" data-st="beat" data-v="' + n + '" aria-pressed="' + !n + '"><b>' + esc(x[1]) + '</b><span>' + esc(x[2]) + '</span></button>'; }).join('') + '</div><div class="cu-st-row"><button type="button" class="btn-primary" data-st="mk">' + esc(t.mk) + '</button><button type="button" class="cu-st-q" data-st="end">' + esc(t.later) + '</button>' + backBtn() + '</div>'; S.beat = 0; shape = beatShape(0);
    } else if(k === 'mem' || k === 'find'){
      S.q = ''; shape = orgShape(k); h = bar() + '<h2>' + esc(t[k + 'T']) + '</h2><p>' + esc(t[k + 'S']) + '</p><input type="search" data-in="org" maxlength="60" autocomplete="off" spellcheck="false" placeholder="' + esc(t.findO) + '" aria-label="' + esc(t.findO) + '"><div class="cu-st-list is-o" data-orgs></div><div class="cu-st-row">' + (k === 'mem' ? '<button type="button" class="cu-st-q" data-st="copy">' + esc(t.copy) + '</button>' : '') + '<button type="button" class="cu-st-q" data-st="end">' + esc(t.cont) + '</button>' + backBtn() + '</div>';
    } else {
      var O = w.CUOrg, mine = O && O.mine(), pend = O && O.pending(), say = mine ? fill(t.inOrg, { o:mine.name }) + ' ' : pend ? fill(t.askOrg, { o:pend.name || '' }) + ' ' : '';
      shape = H.mascot({ name:S.rsi }); h = '<h2>' + esc(fill(t.end, { n:S.rsi })) + '</h2><p>' + esc(say + t.endS) + '</p><div class="cu-st-row"><button type="button" class="btn-primary" data-st="tour">' + esc(t.tour) + '</button><button type="button" class="cu-st-q" data-st="quit">' + esc(t.later) + '</button></div>';
    }
    box.hidden = false; box.innerHTML = h; P.E.go(shape, { dur:1100 }); if(k === 'ship') list(); if(SUB[k] && k !== 'lead') orgList(); if(k === 'lead' && !w.CUPts.reduced) beatT = setInterval(function(){ if(P && S && S.at === 'lead') beat((S.beat + 1) % 3); }, 4200);
    var i = box.querySelector('input'); if(i && w.matchMedia('(hover:hover)').matches){ i.focus({ preventScroll:true }); } else if(!i){ var b = box.querySelector('[aria-pressed="true"], button'); if(b && w.matchMedia('(hover:hover)').matches) b.focus({ preventScroll:true }); }
  }
  function wantShape(k){ var H = w.CUPts.shape, x = T().wants.filter(function(y){ return y[0] === k; })[0]; if(!x) return H.trio(); if(x[2] === 'crew') return H.trio(); var s = H.solo(x[2]); s.base = 1; return s; }
  /* ---------- organisation ---------- */
  var beatT = 0, seatT = 0;
  function orgShape(k){ var H = w.CUPts.shape, x = T().orgs.filter(function(y){ return y[0] === k; })[0], s; if(x[2] === 'crew') return H.trio(); s = H.solo(x[2]); s.base = 1; return s; }
  // l'intérêt pour un chef, montré plutôt qu'expliqué : l'équipage d'un event qui se remplit, un job, l'annonce
  function beatShape(n){
    var H = w.CUPts.shape, k = T().beats[n][0], s; clearInterval(seatT); if(k !== 'crew'){ s = H.solo(k); s.base = 1; return s; }
    s = Object.assign(H.crewed(12, w.CUPts.reduced ? 9 : 2, -1, 1), { fw:.86, fh:.7 });
    seatT = setInterval(function(){ if(!P || S.at !== 'lead' || shape !== s || s.taken >= 11){ clearInterval(seatT); return; } s.add(s.taken); P.E.kick(); }, 340); return s;
  }
  function beat(n, own){ if(own) clearInterval(beatT); if(S.beat === n) return; S.beat = n; [].forEach.call(box.querySelectorAll('[data-st="beat"]'), function(x, i){ x.setAttribute('aria-pressed', i === n); }); shape = beatShape(n); P.E.go(shape, { dur:850 }); }
  function doOrg(b){
    var v = b.getAttribute('data-v'), me = P; S.org = v; ls(key('cu-org-ask'), v); [].forEach.call(box.querySelectorAll('[data-v]'), function(x){ x.setAttribute('aria-pressed', x === b); }); hover(v);
    if(v !== 'lead' && w.CUOrg && v !== 'no') w.CUOrg.list();
    setTimeout(function(){ if(P !== me || S.at !== 'org') return; if(v === 'no') finish(); else go(v); }, 600);
  }
  function orgList(){
    var o = box && box.querySelector('[data-orgs]'), t = T(), O = w.CUOrg, k = S.at, q = norm(S.q); if(!o || !O) return; var l = O.dir();
    if(!l){ o.innerHTML = '<p>' + esc(t.loadO) + '</p>'; if(!S.ol){ S.ol = 1; var me = P; Promise.resolve(O.list()).then(function(){ if(P === me && S.at === k) orgList(); }, function(){}); } return; }
    var hit = l.filter(function(x){ return (k === 'mem' || x.door !== 'invite') && (!q || norm(x.name).indexOf(q) !== -1); });
    o.innerHTML = hit.map(function(x){
      var c = x.count || 1, tx = O.emblem(x, 'is-s') + '<span class="cu-st-ot"><b>' + esc(x.name) + '</b><span>' + esc(fill(t.mems[c > 1 ? 1 : 0], { n:c })) + '</span></span>';
      return x.door === 'invite' ? '<div class="cu-st-or">' + tx + '<span>' + esc(t.inv) + '</span></div>' : '<button type="button" class="cu-st-or" data-st="join" data-v="' + esc(x.id) + '">' + tx + '<em>' + esc(x.door === 'open' ? t.join : t.ask) + '</em></button>';
    }).join('') || '<p>' + esc(q ? t.noOrg : t.noList) + '</p>';
  }
  async function doJoin(b){ if(S.busy) return; S.busy = true; b.setAttribute('aria-pressed', 'true'); var me = P; try{ await w.CUOrg.join(b.getAttribute('data-v')); }catch(e){ console.warn('org', e); } if(P !== me) return; S.busy = false; if(w.CUOrg.mine() || w.CUOrg.pending()) finish(); else b.setAttribute('aria-pressed', 'false'); }
  function finish(){ markDone(); refresh(); if(S.isNew || S.young) go('end'); else land(); }
  function list(){
    var o = box && box.querySelector('[data-list]'), t = T(), q = norm(S.q), l = S.ships; if(!o) return;
    if(!l){ o.innerHTML = '<p>' + esc(t.load) + '</p>'; return; }
    var hit = !q ? l : l.filter(function(x){ var n = norm(x.n + ' ' + x.m), m = norm(x.m + ' ' + x.n); return n.indexOf(q) !== -1 || m.indexOf(q) !== -1 || q.split(' ').every(function(z){ return n.indexOf(z) !== -1; }); });
    if(q) hit = hit.slice().sort(function(a, b){ return (norm(b.n).indexOf(q) === 0) - (norm(a.n).indexOf(q) === 0); });
    var row = function(n, id, side, on){ return '<button type="button" data-st="ship" data-v="' + esc(n) + '" data-id="' + esc(id || '') + '" aria-pressed="' + !!on + '"><b>' + esc(n) + '</b><span>' + esc(side) + '</span></button>'; }, h = '', mine = norm(S.ship);
    if(!q && S.ship){ var k = l.filter(function(x){ return norm(x.n) === mine || norm(x.m + ' ' + x.n) === mine; })[0]; h += row(S.ship, k ? k.id : '', t.mine, true); hit = hit.filter(function(x){ return x !== k; }); }
    h += hit.map(function(x){ return row(x.n, x.id, x.m + (x.scu ? ' · ' + x.scu + ' SCU' : ''), false); }).join('');
    var exact = l.some(function(x){ return norm(x.n) === q; });
    if(q && !exact && clean(S.q, 60).length > 1) h += (hit.length ? '' : '<p>' + esc(S.bad || !l.length ? '' : t.none) + '</p>') + row(clean(S.q, 60), '', '', false).replace('<b>' + esc(clean(S.q, 60)) + '</b>', '<b>' + esc(fill(t.use, { q:clean(S.q, 60) })) + '</b>');
    if(!l.length && !q) h += '<p>' + esc(t.err) + '</p>';
    o.innerHTML = h; o.scrollTop = 0;
  }
  async function save(o){
    if(S.busy) return false; S.busy = true;
    try{ var r = await sb.from('profiles').update(o).eq('id', S.id); if(r && r.error) throw r.error; if(!P || uid() !== S.id) return false; var p = prof(); if(p) Object.assign(p, o); return true; }
    catch(e){ console.warn('start', e); try{ toastShow(T().bad + (e.message || ''), true); }catch(x){} return false; }
    finally{ if(S) S.busy = false; }
  }
  async function doRsi(){
    var i = box.querySelector('[data-in="rsi"]'), v = clean(i.value, 60); if(!v){ i.focus(); i.classList.add('is-err'); return; }
    if(!await save({ rsi_handle:v })) return; S.rsi = v;
    try{ updateProfileChip(); routeApp(); }catch(e){}   // le site s'installe derrière, dans l'ombre
    go('ship');
  }
  async function pickShip(b){
    var v = clean(b.getAttribute('data-v'), 60), id = +b.getAttribute('data-id') || 0; if(!v) return;
    b.setAttribute('aria-pressed', 'true');
    if(norm(v) !== norm(S.was)) S.name = norm(v) === norm(S.ship) ? S.name : '';   // autre vaisseau : l'ancien nom ne le suit pas
    if(v !== S.was || !S.was){ if(!await save(norm(v) !== norm(S.was) ? { ship_class:v, ship_name:null } : { ship_class:v })) return; S.was = v; }
    if(id && w.CUTrade && w.CUTrade.setShip) w.CUTrade.setShip(id);
    S.ship = v; go('name');
  }
  async function doName(){ var v = clean(box.querySelector('[data-in="name"]').value, 30); if(v !== ((prof() || {}).ship_name || '')) if(!await save({ ship_name:v || null })) return; S.name = v; if(S.edit) out(); else go('want'); }
  function doWant(b){
    S.want = b.getAttribute('data-v'); ls(key('cu-want'), S.want); [].forEach.call(box.querySelectorAll('[data-v]'), function(x){ x.setAttribute('aria-pressed', x === b); });
    var me = P; hover(S.want);
    setTimeout(function(){
      if(P !== me) return; if(w.CUOrg && w.CUOrg.invited()){ markDone(); refresh(); land(function(){ w.CU.go('org'); }); return; }   // venu par le lien d'une organisation : on l'y ramène
      if(steps().indexOf('org') > 0) go('org'); else finish();
    }, 650);
  }
  function out(){ try{ if(w.CUProfile) w.CUProfile.render(); }catch(e){} refresh(); land(function(){}); }
  function refresh(){ try{ if(w.CUPont){ w.CUPont.stale(); w.CUPont.render(); } }catch(e){} }
  // fin : le voile se lève et les points deviennent l'hologramme du dashboard
  function land(then){
    var me = P, H = w.CUPts.shape; if(!me) return; box.hidden = true; try{ if(w.CU && w.CU.current && w.CU.current() !== 'orders' && (S.isNew || S.young)) w.CU.go('orders'); }catch(e){}
    me.r.classList.add('is-out'); setTimeout(function(){ if(P !== me) return; var e = w.CUPts.vis('.sp-main .hz-holo'); if(e && !then && !w.CUPts.reduced){ me.E.zone(e); me.E.go(w.CUPts.scene(), { dur:1000 }); setTimeout(close, 1000); } else { me.E.go(H.puff(), { dur:500 }); setTimeout(close, 350); } if(then) then(); }, 80);
  }
  function hover(k){ if(S.hot === k) return; S.hot = k; shape = S.at === 'org' ? orgShape(k) : wantShape(k); P.E.go(shape, { dur:700 }); }
  function onOver(e){ var b = e.target.closest('[data-st="want"], [data-st="org"], [data-st="beat"]'); if(!b || e.pointerType === 'touch' || (S.xy && Math.abs(S.xy[0] - e.clientX) + Math.abs(S.xy[1] - e.clientY) < 4)) return;   // la souris n'a pas bougé : c'est l'écran qui a changé dessous
    S.xy = null; var v = b.getAttribute('data-v'); if(b.getAttribute('data-st') === 'beat') beat(+v, true); else hover(v); }
  function onInput(e){
    var k = e.target.getAttribute('data-in'), v = e.target.value; e.target.classList.remove('is-err');
    if(k === 'ship'){ S.q = v; list(); return; } if(k === 'org'){ S.q = v; orgList(); return; }
    if(k === 'name'){ var b = box.querySelector('[data-st="name"]'); b.textContent = clean(v, 30) ? T().next : T().noName; }
    clearTimeout(tick); tick = setTimeout(function(){ if(P && shape && shape.setTag && S.at === k){ shape.setTag(clean(v, 30)); P.E.redo(520); } }, 90);   // les lettres se forment en points
  }
  function onKey(e){
    if(e.key === 'Enter' && e.target.hasAttribute('data-in')){ e.preventDefault(); var k = e.target.getAttribute('data-in'); if(k === 'rsi') doRsi(); else if(k === 'name') doName(); else if(k === 'ship'){ var f = box.querySelector(S.q.trim() ? '[data-st="ship"]' : '[data-st="ship"][aria-pressed="true"]'); if(f) pickShip(f); } }
    if((e.key === 'ArrowDown' || e.key === 'ArrowUp') && e.target.closest('.cu-st-list, [data-in="ship"], [data-in="org"]')){
      var l = [].slice.call(box.querySelectorAll('.cu-st-list button')), i = l.indexOf(d.activeElement) + (e.key === 'ArrowDown' ? 1 : -1); e.preventDefault(); if(i < 0){ var s = box.querySelector('input'); if(s) s.focus(); } else if(l[i]){ l[i].focus(); if(S.at === 'want' || S.at === 'org') hover(l[i].getAttribute('data-v')); } }
    if(e.key === 'Escape' && !S.must && !S.isNew && S.at === 'ship'){ e.preventDefault(); if(S.edit) out(); else { ls(key('cu-start-later'), String(Date.now() + 3 * 864e5)); land(function(){}); } }
    if(e.key === 'Tab'){ var a = [].filter.call(box.querySelectorAll('input, button'), function(x){ return !x.disabled; }), z = e.shiftKey ? a[0] : a[a.length - 1]; if(d.activeElement === z){ e.preventDefault(); (e.shiftKey ? a[a.length - 1] : a[0]).focus(); } }
  }
  function onClick(e){
    var b = e.target.closest('[data-st]'), k = b && b.getAttribute('data-st'); if(!k || S.busy) return; S.xy = e.detail ? [e.clientX, e.clientY] : null;
    if(k === 'rsi') doRsi(); else if(k === 'ship') pickShip(b); else if(k === 'name') doName(); else if(k === 'want') doWant(b);
    else if(k === 'org') doOrg(b); else if(k === 'beat') beat(+b.getAttribute('data-v'), true); else if(k === 'join') doJoin(b); else if(k === 'end') finish();
    else if(k === 'mk'){ markDone(); refresh(); land(function(){ w.CUOrg.create(); }); }
    else if(k === 'copy') navigator.clipboard.writeText(w.CUPont ? w.CUPont.orgMsg() : '').then(function(){ b.textContent = T().copied; }, function(){ w.prompt(T().copy, w.CUPont.orgMsg()); });
    else if(k === 'prev'){ if(SUB[S.at]) go('org'); else { var l = steps(); go(l[l.indexOf(S.at) - 1]); } }
    else if(k === 'later' && S.edit) out();
    else if(k === 'later'){ ls(key('cu-start-later'), String(Date.now() + 3 * 864e5)); land(function(){}); }
    else if(k === 'tour') land(function(){ if(w.CUTour) setTimeout(w.CUTour.start, 200); });
    else if(k === 'quit'){ if(w.CUTour && w.CUTour.seen) w.CUTour.seen(); land(); }
  }

  /* ---------- lancement : tout de suite si le pseudo manque ; sinon une fois la page posée et rien par-dessus ---------- */
  var since = 0;
  function calm(){
    if(d.hidden || d.documentElement.classList.contains('cu-tour-on') || d.body.classList.contains('cu-tv-on') || (w.CUPts && w.CUPts.busy())) return false;
    try{ if(w.parent !== w && w.parent.document.getElementById('ovTour')) return false; }catch(e){}   // visite de l'overlay en cours
    if(!d.querySelector('.spx.sp-nav .navs, .spx.sp-tabbar .tab')) return false;
    if(d.querySelector('.cu-crew-ov, .cu-jmodal, .modal-overlay:not([hidden]), .cu-rs, .cu-dlg')) return false;
    try{ return w.CU.current() === 'orders'; }catch(e){ return false; }   // jamais par-dessus un lien partagé, un formulaire ou une conversation : seulement sur le dashboard
  }
  setInterval(function(){
    if(P){ if(!uid() || uid() !== S.id) close(); return; }
    var p = prof(); if(!p || !w.CUPts || !due()){ since = 0; return; }
    if(noRsi(p)){ open(); return; }
    if(calm()){ if(!since) since = Date.now(); else if(Date.now() - since > 900) open(); } else since = 0;
  }, 300);
  w.CUStart = { pending:function(){ return !!uid() && (!prof() || !!P || due()); }, open:function(){ open(); }, edit:function(){ open(true); }, due:due, isOpen:function(){ return !!P; } };
})();
