/* =====================================================================
   COURIERS UNITED · Radios des joueurs (site + overlay)
   - chaque joueur peut créer UNE radio : nom, genre, pochette, jusqu'à 10 morceaux (8 Mo chacun) ;
   - les fichiers partent directement du navigateur vers Cloudflare R2 (liens signés par /api/radio),
     Supabase ne garde que la fiche (sql/2026-12-10-radios-joueurs.sql) ;
   - un admin écoute et valide avant la mise à l'antenne ; toute modification repasse par la validation ;
   - les radios validées s'ajoutent au lecteur commun (CUMusic.addStations) sous « Radios des joueurs ».
   Utilisation : site = automatique ; overlay = CURadio.init({ sb, lang, toast, onCreate }).
   API : init(o) · load(force) · editor() · review() (admins) · pendingCount() (admins) · mine()
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, C = { site:true }, base = null, me = null, mineRow = null, loadT = 0, busy = false;
  var TRACK_MAX = 8 * 1024 * 1024, MAX_TRACKS = 10;
  var EXT = { mp3:'audio/mpeg', m4a:'audio/mp4', aac:'audio/aac', ogg:'audio/ogg' };
  var TX = {
    fr:{ title:'Ma radio', sub:'Ta station dans le lecteur de tous les joueurs. Un admin l\'écoute avant la mise à l\'antenne.',
      name:'Nom de la radio', namePh:'Ex : Hangar Beats FM', genre:'Genre', genrePh:'Ex : synthwave, lo-fi, metal…',
      cover:'Pochette', coverAdd:'Choisir une image', coverChg:'Changer', coverHint:'Carrée de préférence, compressée automatiquement.',
      tracks:'Morceaux', add:'Ajouter des morceaux', addHint:'MP3 ou M4A, 8 Mo maximum par morceau, 10 morceaux maximum.',
      tTitle:'Titre du morceau', up:'Monter', down:'Descendre', rm:'Retirer',
      rights:'Je possède les droits sur ces morceaux ou je les ai créés moi-même (Suno avec abonnement Pro/Premier, ma propre musique…). Aucun morceau d\'un autre artiste.',
      rightsSuno:'Avec la version gratuite de Suno, les morceaux appartiennent à Suno et restent à usage personnel, non commercial.',
      save:'Enregistrer le brouillon', submit:'Envoyer en validation', del:'Supprimer ma radio', cancel:'Fermer',
      delQ:'Supprimer ta radio et tous ses morceaux ?\nC\'est définitif.', delOk:'Radio supprimée.',
      saved:'Brouillon enregistré.', sent:'Radio envoyée : un admin va l\'écouter. Tu seras prévenu dès qu\'elle passe à l\'antenne.',
      st:{ draft:'Brouillon', pending:'En attente de validation', approved:'À l\'antenne', rejected:'Refusée' },
      stS:{ draft:'Pas encore envoyée en validation.', pending:'Un admin va l\'écouter.', approved:'Dans le lecteur de tous les joueurs.', rejected:'Motif : {r}' },
      editWarn:'Modifier ta radio la retire de l\'antenne jusqu\'à la nouvelle validation.',
      upl:'Envoi {i}/{n}…', saving:'Enregistrement…',
      e:{ bad_type:'Format non accepté (MP3 ou M4A).', track_too_big:'Un morceau dépasse 8 Mo.', cover_too_big:'Pochette trop lourde.', too_many:'10 morceaux maximum.',
        bad_name:'Donne un nom à ta radio (2 caractères minimum).', no_tracks:'Ajoute au moins un morceau.', rights_required:'Coche la case sur les droits des morceaux.',
        storage_full:'Le stockage des radios est plein pour l\'instant : préviens un admin.', quota_mine:'Trop de fichiers envoyés : enregistre ou supprime d\'abord.',
        storage_not_configured:'Les radios des joueurs arrivent bientôt : le stockage n\'est pas encore branché.', not_signed_in:'Connecte-toi pour créer ta radio.',
        upload:'L\'envoi d\'un fichier a échoué. Réessaie.', generic:'Impossible pour l\'instant : ' },
      rv:{ title:'Radios des joueurs', pend:'À valider', live:'À l\'antenne', none:'Aucune radio à valider.', noneLive:'Aucune radio à l\'antenne.',
        ok:'Valider', ko:'Refuser', pull:'Retirer de l\'antenne', del:'Supprimer', reasonQ:'Motif du refus (envoyé au joueur)', reasonPh:'Ex : morceau d\'un artiste connu (titre 3).',
        delQ:'Supprimer définitivement cette radio et ses fichiers ?', by:'par {n}', sent:'envoyée {d}', okDone:'Radio à l\'antenne.', koDone:'Radio refusée, le joueur est prévenu.',
        gc:'Nettoyer le stockage', gcDone:'{n} fichiers orphelins supprimés ({mb} Mo libérés). Stockage : {tot} Mo.', rights:'Droits certifiés par le joueur' } },
    en:{ title:'My radio', sub:'Your station in every player\'s radio. An admin listens to it before it goes on air.',
      name:'Radio name', namePh:'E.g. Hangar Beats FM', genre:'Genre', genrePh:'E.g. synthwave, lo-fi, metal…',
      cover:'Cover', coverAdd:'Pick an image', coverChg:'Change', coverHint:'Square works best, compressed automatically.',
      tracks:'Tracks', add:'Add tracks', addHint:'MP3 or M4A, 8 MB max per track, 10 tracks max.',
      tTitle:'Track title', up:'Move up', down:'Move down', rm:'Remove',
      rights:'I own the rights to these tracks or made them myself (Suno on a Pro/Premier plan, my own music…). No tracks by other artists.',
      rightsSuno:'On Suno\'s free plan, songs belong to Suno and are for personal, non-commercial use only.',
      save:'Save draft', submit:'Send for review', del:'Delete my radio', cancel:'Close',
      delQ:'Delete your radio and all its tracks?\nThis can\'t be undone.', delOk:'Radio deleted.',
      saved:'Draft saved.', sent:'Radio sent: an admin will listen to it. You\'ll be notified as soon as it\'s on air.',
      st:{ draft:'Draft', pending:'Awaiting review', approved:'On air', rejected:'Declined' },
      stS:{ draft:'Not sent for review yet.', pending:'An admin will listen to it.', approved:'In every player\'s radio.', rejected:'Reason: {r}' },
      editWarn:'Editing your radio takes it off air until it\'s reviewed again.',
      upl:'Uploading {i}/{n}…', saving:'Saving…',
      e:{ bad_type:'Format not supported (MP3 or M4A).', track_too_big:'A track is over 8 MB.', cover_too_big:'Cover too heavy.', too_many:'10 tracks max.',
        bad_name:'Give your radio a name (2 characters min).', no_tracks:'Add at least one track.', rights_required:'Tick the box about track rights.',
        storage_full:'Radio storage is full for now: tell an admin.', quota_mine:'Too many files uploaded: save or delete first.',
        storage_not_configured:'Player radios are coming soon: storage isn\'t connected yet.', not_signed_in:'Sign in to create your radio.',
        upload:'A file failed to upload. Try again.', generic:'Not possible right now: ' },
      rv:{ title:'Player radios', pend:'To review', live:'On air', none:'No radio to review.', noneLive:'No radio on air.',
        ok:'Approve', ko:'Decline', pull:'Take off air', del:'Delete', reasonQ:'Reason (sent to the player)', reasonPh:'E.g. track by a well-known artist (track 3).',
        delQ:'Permanently delete this radio and its files?', by:'by {n}', sent:'sent {d}', okDone:'Radio on air.', koDone:'Radio declined, the player is notified.',
        gc:'Clean up storage', gcDone:'{n} orphan files deleted ({mb} MB freed). Storage: {tot} MB.', rights:'Rights certified by the player' } }
  };
  function lang(){ try{ if(C.lang) return C.lang(); }catch(e){} try{ if(w.CU && w.CU.lang) return w.CU.lang(); }catch(e){} return 'fr'; }
  function tx(){ return TX[lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]; }); }
  function toast(m, bad){ try{ if(C.toast) return C.toast(m, bad); }catch(e){} try{ if(typeof toastShow === 'function') return toastShow(m, bad); }catch(e){} if(w.cuAlert) w.cuAlert(m); }
  function client(){ if(C.sb) return C.sb; try{ if(typeof sb !== 'undefined') return sb; }catch(e){} return null; }
  function errOf(e){ var m = String((e && (e.error || e.message || e.details)) || e || ''), t = tx();
    var k = Object.keys(t.e).filter(function(k){ return m.indexOf(k) >= 0; })[0]; return k ? t.e[k] : t.e.generic + m.slice(0, 120); }
  function mb(b){ return (b / 1048576).toLocaleString(lang() === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits:1 }); }
  function mmss(s){ s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  function url(k){ return base && k ? base + '/' + k : ''; }

  /* ---------------------------------------------------------------- configuration (/api/radio) */
  async function cfg(){
    if(base !== null) return base;
    try{ var c = JSON.parse(localStorage.getItem('cu-radio-cfg') || 'null'); if(c && Date.now() - c.at < 3600e3){ base = c.base || ''; return base; } }catch(e){}
    try{ var r = await fetch('/api/radio'); var j = await r.json(); base = j && j.ready && j.base ? j.base : ''; }catch(e){ base = ''; }
    try{ localStorage.setItem('cu-radio-cfg', JSON.stringify({ at:Date.now(), base:base })); }catch(e){}
    return base;
  }
  async function token(){ var c = client(); if(!c) return null; try{ var s = await c.auth.getSession(); return s && s.data && s.data.session ? s.data.session.access_token : null; }catch(e){ return null; } }
  async function api(body){
    var t = await token(); if(!t) throw new Error('not_signed_in');
    var r = await fetch('/api/radio', { method:'POST', headers:{ 'Content-Type':'application/json', Authorization:'Bearer ' + t }, body:JSON.stringify(body) });
    var j = null; try{ j = await r.json(); }catch(e){}
    if(!r.ok || !j || !j.ok) throw new Error((j && j.error) || ('http ' + r.status));
    return j;
  }

  /* ---------------------------------------------------------------- stations du lecteur */
  function toStation(r, names){
    var who = names[r.owner_id] || '—';
    return { id:'p-' + r.id, rid:r.id, owner:r.owner_id, mine:r.owner_id === me, abs:true, name:r.name, artist:who,
      g:{ fr:r.genre || 'Radio de joueur', en:r.genre || 'Player radio' }, cover:url(r.cover_key),
      tracks:(r.tracks || []).map(function(t){ return { f:url(t.k), t:t.t, d:t.d || 180 }; }) };
  }
  var lt = 0;
  function soon(ms){ clearTimeout(lt); lt = setTimeout(function(){ load(true); }, ms); }   // plusieurs signaux au démarrage : une seule lecture
  async function load(force){
    var c = client(); if(!c || !w.CUMusic) return;
    if(!force && Date.now() - loadT < 600e3) return; loadT = Date.now();
    await cfg();
    try{ var s = await c.auth.getSession(); me = s && s.data && s.data.session ? s.data.session.user.id : null; }catch(e){ me = null; }
    var list = [];
    if(base){
      var r = await c.from('player_radios').select('id,owner_id,name,genre,cover_key,tracks,reviewed_at').eq('status', 'approved').order('reviewed_at', { ascending:false }).limit(60);
      var rows = (r && r.data) || [], ids = rows.map(function(x){ return x.owner_id; }), names = {};
      if(ids.length && me){ var p = await c.from('profiles').select('id,rsi_handle,discord_username').in('id', ids); ((p && p.data) || []).forEach(function(x){ names[x.id] = x.rsi_handle || x.discord_username || '—'; }); }   // les noms sont réservés aux connectés : un visiteur recevait un refus
      list = rows.map(function(x){ return toStation(x, names); });
      if(me){ var m = await c.from('player_radios').select('*').eq('owner_id', me).maybeSingle(); mineRow = (m && m.data) || null; } else mineRow = null;
      // la décision (validée / refusée) est affichée sur la carte « Ma radio » : la notification correspondante est marquée lue une fois
      if(mineRow && mineRow.reviewed_at && /approved|rejected/.test(mineRow.status)){ var sk = 'cu-radio-seen'; var seen = ''; try{ seen = localStorage.getItem(sk) || ''; }catch(e){}
        if(seen !== mineRow.reviewed_at){ c.from('notifications').update({ read:true }).eq('user_id', me).in('category', ['radio_ok', 'radio_ko']).eq('read', false).then(function(){ try{ localStorage.setItem(sk, mineRow.reviewed_at); }catch(e){} }, function(){}); } }
    }
    w.CUMusic.addStations(list);
    hooks();
  }
  function hooks(){
    if(!w.CUMusic) return;
    w.CUMusic.hooks({
      create:base && me ? function(){ if(C.onCreate) C.onCreate(); else editor(); } : null,
      report:function(st, anchor){ if(w.CUSafety && st.owner) w.CUSafety.menu(anchor, st.owner, { name:st.artist, context:'radio:' + st.rid }); },
      mine:function(L2){ if(!mineRow) return null; var t = TX[L2 === 'en' ? 'en' : 'fr'];
        return { k:t.st[mineRow.status], s:mineRow.name + ' · ' + t.stS[mineRow.status].replace('{r}', mineRow.reject_reason || '—'), c:url(mineRow.cover_key), n:mineRow.name }; }
    });
  }

  /* ---------------------------------------------------------------- éditeur (site) */
  function typeOf(f){ var ext = String(f.name || '').split('.').pop().toLowerCase(); var t = String(f.type || '').toLowerCase();
    if(t === 'audio/mp3') t = 'audio/mpeg'; if(t === 'audio/x-m4a' || t === 'audio/m4a') t = 'audio/mp4';
    return /^(audio\/(mpeg|mp4|aac|ogg))$/.test(t) ? t : (EXT[ext] || ''); }
  function durationOf(file){ return new Promise(function(res){ var a = new Audio(), u = URL.createObjectURL(file), done = function(v){ URL.revokeObjectURL(u); res(v); };
    a.preload = 'metadata'; a.onloadedmetadata = function(){ done(isFinite(a.duration) ? a.duration : 0); }; a.onerror = function(){ done(0); }; setTimeout(function(){ done(0); }, 8000); a.src = u; }); }
  function put(f, file, onp){
    return new Promise(function(res, rej){
      var x = new XMLHttpRequest(); x.open('PUT', f.put); x.setRequestHeader('Content-Type', f.type);
      x.upload.onprogress = function(e){ if(e.lengthComputable && onp) onp(e.loaded / e.total); };
      x.onload = function(){ x.status >= 200 && x.status < 300 ? res() : rej(new Error('upload ' + x.status)); };
      x.onerror = function(){ rej(new Error('upload')); }; x.send(file);
    });
  }

  var E = null;   // état de l'éditeur ouvert
  async function editor(){
    var c = client(); if(!c) return;
    await cfg();
    var t = tx();
    if(!base){ toast(t.e.storage_not_configured, true); return; }
    try{ var s = await c.auth.getSession(); me = s && s.data && s.data.session ? s.data.session.user.id : null; }catch(e){}
    if(!me){ toast(t.e.not_signed_in, true); return; }
    var m = await c.from('player_radios').select('*').eq('owner_id', me).maybeSingle(); mineRow = (m && m.data) || null;
    c.from('notifications').update({ read:true }).eq('user_id', me).in('category', ['radio_ok', 'radio_ko']).eq('read', false).then(function(){}, function(){});
    var r = mineRow || { name:'', genre:'', cover_key:null, tracks:[], status:'draft' };
    E = { row:mineRow, name:r.name, genre:r.genre, cover:r.cover_key ? { key:r.cover_key } : null,
      tracks:(r.tracks || []).map(function(x){ return { key:x.k, t:x.t, d:x.d, b:x.b }; }), rights:false };
    var prev = d.activeElement;
    var dl = d.createElement('div'); dl.className = 'cu-dlg cu-rd';
    dl.innerHTML = '<form class="cu-dlg-box" role="dialog" aria-modal="true" aria-labelledby="cuRdT" novalidate>' +
      '<header><i aria-hidden="true"></i><h2 id="cuRdT">' + esc(t.title) + '</h2><span class="cu-rd-st"></span><button type="button" class="gear-btn cu-rd-x" data-rd="x" aria-label="✕">✕</button></header>' +
      '<div class="cu-dlg-m"><div class="cu-rd-note" hidden></div>' +
        '<div class="ds-fn-grp" data-step="id"><p class="cu-rd-sub">' + esc(t.sub) + '</p><div class="cu-rd-top"><button type="button" class="cu-rd-cv" data-rd="cover" aria-label="' + esc(t.cover) + '"></button>' +
          '<div class="cu-rd-f"><label class="cu-rep-l" for="cuRdN">' + esc(t.name) + '</label><input id="cuRdN" type="text" maxlength="40" autocomplete="off" placeholder="' + esc(t.namePh) + '">' +
          '<label class="cu-rep-l" for="cuRdG">' + esc(t.genre) + '</label><input id="cuRdG" type="text" maxlength="30" autocomplete="off" placeholder="' + esc(t.genrePh) + '">' +
          '<small class="cu-rd-hint">' + esc(t.coverHint) + '</small></div></div></div>' +
        '<div class="ds-fn-grp" data-step="tracks"><div class="cu-rd-th"><span class="cu-rep-l">' + esc(t.tracks) + ' <em class="cu-rd-n"></em></span><button type="button" class="btn-secondary btn-sm" data-rd="add">+ ' + esc(t.add) + '</button></div>' +
        '<ol class="cu-rd-list"></ol><small class="cu-rd-hint">' + esc(t.addHint) + '</small></div>' +
        '<div class="ds-fn-grp" data-step="send"><label class="cu-rd-rights"><input type="checkbox" data-rd="rights"><span>' + esc(t.rights) + '<small>' + esc(t.rightsSuno) + '</small></span></label></div>' +
        '<input type="file" accept="audio/mpeg,audio/mp4,audio/x-m4a,audio/aac,audio/ogg,.mp3,.m4a,.aac,.ogg" multiple hidden data-rd="files">' +
        '<input type="file" accept="image/*" hidden data-rd="img">' +
      '</div>' +
      '<footer><button type="button" class="btn-cancel cu-rd-del" data-rd="del"' + (mineRow ? '' : ' hidden') + '>' + esc(t.del) + '</button><span class="cu-rd-sp"></span>' +
        '<button type="button" class="btn-secondary" data-rd="save">' + esc(t.save) + '</button><button type="submit" class="btn-primary">' + esc(t.submit) + '</button></footer></form>';
    d.body.appendChild(dl); E.el = dl;
    dl.querySelector('#cuRdN').value = E.name; dl.querySelector('#cuRdG').value = E.genre;
    paintEd();
    // parcours en étapes (CUFunnel) : ta station → tes morceaux → droits et envoi ; sur le site, page pleine comme les autres créations
    if(w.CUFunnel){
      var fm = dl.querySelector('form');
      if(w.CU && w.CU.createStep) dl.classList.add('is-page');
      w.CUFunnel.paginate(fm, { lang:function(){ return lang(); }, foot:fm.querySelector('footer'), rail:{ host:fm, before:fm.querySelector('.cu-dlg-m') },
        pre:w.CU && w.CU.createStep ? Object.assign(w.CU.createStep('radio'), { go:function(){ close(); w.CU.go('create'); } }) : null,
        groups:[
          { el:fm.querySelector('[data-step="id"]'), label:{ fr:'Ta station', en:'Your station' }, q:{ fr:'Ta <span>station</span>', en:'Your <span>station</span>' },
            check:function(){ var ok = (E.name || '').trim().length >= 2; var i = fm.querySelector('#cuRdN'); if(!ok){ i.classList.add('is-err'); i.focus(); } return ok; }, sum:function(){ return (E.name || '').trim(); } },
          { el:fm.querySelector('[data-step="tracks"]'), label:{ fr:'Morceaux', en:'Tracks' }, q:{ fr:'Tes <span>morceaux</span>', en:'Your <span>tracks</span>' }, sum:function(){ return E.tracks.length ? E.tracks.length + '/' + MAX_TRACKS : ''; } },
          { el:fm.querySelector('[data-step="send"]'), label:{ fr:'Envoi', en:'Submit' }, q:{ fr:'Droits et <span>envoi</span>', en:'Rights and <span>submit</span>' } }
        ] });
    }
    requestAnimationFrame(function(){ dl.classList.add('in'); dl.querySelector('#cuRdN').focus(); });
    function close(){ if(busy) return; d.removeEventListener('keydown', key, true); dl.classList.remove('in'); setTimeout(function(){ dl.remove(); }, 220); E = null; try{ if(prev && prev.focus) prev.focus(); }catch(e){} }
    function key(e){ if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); } }
    d.addEventListener('keydown', key, true);
    // page pleine du site : changer de page dans le menu la ferme
    function navX(e){ if(!E){ d.removeEventListener('click', navX, true); return; } if(e.target.closest && e.target.closest('#cuNav .cu-nav-btn')){ d.removeEventListener('click', navX, true); close(); } }
    if(dl.classList.contains('is-page')) d.addEventListener('click', navX, true);
    dl.addEventListener('click', function(e){
      if(e.target === dl){ close(); return; }
      var b = e.target.closest('[data-rd]'); if(!b || busy) return;
      var k = b.getAttribute('data-rd'), i = +b.getAttribute('data-i');
      if(k === 'cover') dl.querySelector('[data-rd="img"]').click();
      else if(k === 'add') dl.querySelector('[data-rd="files"]').click();
      else if(k === 'up' && i > 0){ var a1 = E.tracks.splice(i, 1)[0]; E.tracks.splice(i - 1, 0, a1); paintEd(); }
      else if(k === 'down' && i < E.tracks.length - 1){ var a2 = E.tracks.splice(i, 1)[0]; E.tracks.splice(i + 1, 0, a2); paintEd(); }
      else if(k === 'rm'){ E.tracks.splice(i, 1); paintEd(); }
      else if(k === 'save') commit(false, close);
      else if(k === 'del') delMine(close);
      else if(k === 'x') close();
    });
    dl.addEventListener('input', function(e){
      var tg = e.target;
      if(tg.id === 'cuRdN') E.name = tg.value; else if(tg.id === 'cuRdG') E.genre = tg.value;
      else if(tg.getAttribute('data-rd') === 'title'){ var tr = E.tracks[+tg.getAttribute('data-i')]; if(tr) tr.t = tg.value; }
      else if(tg.getAttribute('data-rd') === 'rights') E.rights = tg.checked;
    });
    dl.addEventListener('change', async function(e){
      var tg = e.target, k = tg.getAttribute('data-rd');
      if(k === 'img' && tg.files[0]){
        var f = tg.files[0]; tg.value = '';
        if(w.CUImg) f = await w.CUImg.shrink(f, { max:640, q:.85 });
        if(f.size > 600 * 1024){ toast(t.e.cover_too_big, true); return; }
        E.cover = { file:f, preview:URL.createObjectURL(f) }; paintEd();
      }
      if(k === 'files'){
        var list = [].slice.call(tg.files); tg.value = '';
        for(var j = 0; j < list.length; j++){
          var fl = list[j], ty = typeOf(fl);
          if(E.tracks.length >= MAX_TRACKS){ toast(t.e.too_many, true); break; }
          if(!ty){ toast(t.e.bad_type + ' (' + fl.name + ')', true); continue; }
          if(fl.size > TRACK_MAX){ toast(t.e.track_too_big + ' (' + fl.name + ')', true); continue; }
          var tr2 = { file:fl, type:ty, t:fl.name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').slice(0, 80), b:fl.size, d:0 };
          E.tracks.push(tr2);
          durationOf(fl).then((function(o){ return function(v){ o.d = v; paintEd(); }; })(tr2));
        }
        paintEd();
      }
    });
    dl.querySelector('form').addEventListener('submit', function(e){ e.preventDefault(); if(!busy) commit(true, close); });
  }
  function paintEd(){
    if(!E) return; var t = tx(), el = E.el, st = E.row ? E.row.status : 'draft';
    var sp = el.querySelector('.cu-rd-st'); sp.textContent = E.row ? t.st[st] : ''; sp.className = 'cu-rd-st ds-tag is-' + st;
    var note = el.querySelector('.cu-rd-note');
    var nt = st === 'rejected' ? t.stS.rejected.replace('{r}', E.row.reject_reason || '—') : st === 'approved' || st === 'pending' ? t.editWarn : '';
    note.hidden = !nt; note.textContent = nt; note.classList.toggle('is-ko', st === 'rejected');
    var cv = el.querySelector('.cu-rd-cv'), src = E.cover ? (E.cover.preview || url(E.cover.key)) : '';
    cv.innerHTML = src ? '<img src="' + esc(src) + '" alt=""><span>' + esc(t.coverChg) + '</span>' : '<b>+</b><span>' + esc(t.coverAdd) + '</span>';
    el.querySelector('.cu-rd-n').textContent = E.tracks.length + '/' + MAX_TRACKS;
    el.querySelector('[data-rd="add"]').disabled = E.tracks.length >= MAX_TRACKS;
    var fo = d.activeElement && d.activeElement.getAttribute && d.activeElement.getAttribute('data-rd') === 'title' ? +d.activeElement.getAttribute('data-i') : -1;
    el.querySelector('.cu-rd-list').innerHTML = E.tracks.map(function(tr, i){
      return '<li class="cu-rd-tr' + (tr.file ? ' is-new' : '') + '"><span class="cu-rd-i">' + String(i + 1).padStart(2, '0') + '</span>' +
        '<input type="text" data-rd="title" data-i="' + i + '" maxlength="80" value="' + esc(tr.t) + '" aria-label="' + esc(t.tTitle) + '">' +
        '<span class="cu-rd-meta">' + (tr.d ? mmss(tr.d) : '…') + ' · ' + mb(tr.b || 0) + ' Mo</span>' +
        '<span class="cu-rd-acts"><button type="button" class="cu-mp-b" data-rd="up" data-i="' + i + '" aria-label="' + esc(t.up) + '"' + (i ? '' : ' disabled') + '>↑</button>' +
        '<button type="button" class="cu-mp-b" data-rd="down" data-i="' + i + '" aria-label="' + esc(t.down) + '"' + (i < E.tracks.length - 1 ? '' : ' disabled') + '>↓</button>' +
        '<button type="button" class="cu-mp-b" data-rd="rm" data-i="' + i + '" aria-label="' + esc(t.rm) + '">✕</button></span>' +
        '<i class="cu-rd-pg" style="--p:' + Math.round((tr.p || 0) * 100) + '%"' + (tr.file ? '' : ' hidden') + '></i></li>';
    }).join('');
    if(fo >= 0){ var fi = el.querySelector('[data-rd="title"][data-i="' + fo + '"]'); if(fi){ fi.focus(); var v = fi.value.length; try{ fi.setSelectionRange(v, v); }catch(e){} } }
  }
  function setBusy(on, label){
    busy = on; if(!E) return;
    [].forEach.call(E.el.querySelectorAll('button, input'), function(b){ b.disabled = on; });
    var sb2 = E.el.querySelector('[type=submit]'); if(on && label) sb2.textContent = label; else if(!on){ sb2.textContent = tx().submit; paintEd(); }
  }
  async function commit(submit, close){
    var t = tx(), c = client();
    if((E.name || '').trim().length < 2){ toast(t.e.bad_name, true); return; }
    if(submit && !E.tracks.length){ toast(t.e.no_tracks, true); return; }
    if(submit && !E.rights){ toast(t.e.rights_required, true); return; }
    var news = E.tracks.filter(function(x){ return x.file; }), cov = E.cover && E.cover.file ? E.cover : null;
    var before = E.row ? [E.row.cover_key].concat((E.row.tracks || []).map(function(x){ return x.k; })).filter(Boolean) : [];
    try{
      setBusy(true, t.saving);
      if(news.length || cov){
        var files = news.map(function(x){ return { kind:'track', size:x.file.size, type:x.type }; });
        if(cov) files.push({ kind:'cover', size:cov.file.size, type:cov.file.type });
        var sg = await api({ action:'sign', files:files });
        var all = news.concat(cov ? [cov] : []);
        for(var i = 0; i < all.length; i++){
          var it = all[i], f = sg.files[i];
          setBusy(true, t.upl.replace('{i}', i + 1).replace('{n}', all.length));
          await put(f, it.file, function(p){ it.p = p; var bar = E && E.el.querySelectorAll('.cu-rd-pg')[E.tracks.indexOf(it)]; if(bar) bar.style.setProperty('--p', Math.round(p * 100) + '%'); });
          it.key = f.key; delete it.file;
        }
      }
      setBusy(true, t.saving);
      var tracks = E.tracks.map(function(x){ return { k:x.key, t:(x.t || '').trim(), d:Math.round(x.d || 0), b:x.b || 0 }; });
      var r = await c.rpc('radio_save', { p_name:E.name.trim(), p_genre:(E.genre || '').trim(), p_cover_key:E.cover ? E.cover.key : null, p_tracks:tracks });
      if(r.error) throw r.error;
      E.row = r.data;
      var now = [E.row.cover_key].concat(tracks.map(function(x){ return x.k; })).filter(Boolean);
      var gone = before.filter(function(k){ return now.indexOf(k) < 0; });
      if(gone.length) api({ action:'delete', keys:gone }).catch(function(){});
      if(submit){ var s2 = await c.rpc('radio_submit', { p_rights:true }); if(s2.error) throw s2.error; E.row = s2.data; }
      mineRow = E.row; setBusy(false); toast(submit ? t.sent : t.saved);
      loadT = 0; load(true);
      if(submit) close(); else paintEd();
    }catch(e){
      setBusy(false); toast(/upload/.test(String(e && e.message)) ? t.e.upload : errOf(e), true);
    }
  }
  async function delMine(close){
    var t = tx(); if(!(await w.cuConfirm(t.delQ, { danger:true, ok:t.del }))) return;
    try{ setBusy(true); await api({ action:'delete_radio' }); mineRow = null; setBusy(false); close(); toast(t.delOk); loadT = 0; load(true); }
    catch(e){ setBusy(false); toast(errOf(e), true); }
  }

  /* ---------------------------------------------------------------- validation (admins) */
  async function pendingCount(){ var c = client(); if(!c) return 0; var r = await c.from('player_radios').select('id', { count:'exact', head:true }).eq('status', 'pending'); return (r && r.count) || 0; }
  async function review(){
    var c = client(); if(!c) return; await cfg();
    var t = tx(), rv = t.rv, prev = d.activeElement, tab = 'pending';
    var dl = d.createElement('div'); dl.className = 'cu-dlg cu-rd cu-rv';
    dl.innerHTML = '<div class="cu-dlg-box" role="dialog" aria-modal="true" aria-labelledby="cuRvT"><header><i aria-hidden="true"></i><h2 id="cuRvT">' + esc(rv.title) + '</h2></header>' +
      '<div class="cu-dlg-m"><div class="lb-seg" role="tablist"><button type="button" data-rv="tab" data-t="pending" class="on">' + esc(rv.pend) + '</button><button type="button" data-rv="tab" data-t="approved">' + esc(rv.live) + '</button></div><div class="cu-rv-list"></div></div>' +
      '<footer><button type="button" class="btn-secondary" data-rv="gc">' + esc(rv.gc) + '</button><span class="cu-rd-sp"></span><button type="button" class="btn-primary" data-rv="x">' + esc(t.cancel) + '</button></footer></div>';
    d.body.appendChild(dl); requestAnimationFrame(function(){ dl.classList.add('in'); });
    var rows = [], names = {};
    async function fetchRows(){
      var r = await c.from('player_radios').select('*').eq('status', tab).order(tab === 'pending' ? 'submitted_at' : 'reviewed_at', { ascending:tab === 'pending' }).limit(100);
      rows = (r && r.data) || [];
      var ids = rows.map(function(x){ return x.owner_id; }).filter(function(id){ return !names[id]; });
      if(ids.length){ var p = await c.from('profiles').select('id,rsi_handle,discord_username').in('id', ids); ((p && p.data) || []).forEach(function(x){ names[x.id] = x.rsi_handle || x.discord_username || '—'; }); }
      paint();
    }
    function paint(){
      [].forEach.call(dl.querySelectorAll('[data-rv="tab"]'), function(b){ b.classList.toggle("on", b.getAttribute("data-t") === tab); });
      var box = dl.querySelector('.cu-rv-list');
      if(!rows.length){ box.innerHTML = '<p class="cu-rd-hint">' + esc(tab === 'pending' ? rv.none : rv.noneLive) + '</p>'; return; }
      box.innerHTML = rows.map(function(r){
        var cvu = url(r.cover_key), when = new Date(r.submitted_at || r.updated_at).toLocaleString(lang() === 'en' ? 'en-GB' : 'fr-FR', { day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit' });
        return '<article class="cu-rv-it" data-id="' + r.id + '"><div class="cu-rv-h">' + (cvu ? '<img src="' + esc(cvu) + '" alt="" loading="lazy">' : '<span class="cu-rv-nocv">' + esc((r.name || '?')[0].toUpperCase()) + '</span>') +
          '<div><b>' + esc(r.name) + '</b><small>' + esc(rv.by.replace('{n}', names[r.owner_id] || '—')) + ' · ' + esc(r.genre || '—') + ' · ' + esc(rv.sent.replace('{d}', when)) + '</small>' +
          (r.rights_ok ? '<small class="cu-rv-ok">✓ ' + esc(rv.rights) + '</small>' : '') + '</div></div>' +
          '<ol class="cu-rv-tr">' + (r.tracks || []).map(function(x){ return '<li><span>' + esc(x.t) + '</span><audio controls preload="none" src="' + esc(url(x.k)) + '"></audio></li>'; }).join('') + '</ol>' +
          '<div class="cu-rv-a">' + (tab === 'pending' ? '<button type="button" class="btn-primary btn-sm" data-rv="ok" data-id="' + r.id + '">' + esc(rv.ok) + '</button>' : '') +
          '<button type="button" class="btn-secondary btn-sm" data-rv="ko" data-id="' + r.id + '">' + esc(tab === 'pending' ? rv.ko : rv.pull) + '</button>' +
          '<button type="button" class="btn-cancel btn-sm" data-rv="del" data-id="' + r.id + '">' + esc(rv.del) + '</button></div></article>';
      }).join('');
      // une seule écoute à la fois
      [].forEach.call(box.querySelectorAll('audio'), function(au){ au.addEventListener('play', function(){ [].forEach.call(box.querySelectorAll('audio'), function(o){ if(o !== au) o.pause(); }); if(w.CUMusic && w.CUMusic.playing()) w.CUMusic.toggle(); }); });
    }
    function close(){ d.removeEventListener('keydown', key, true); [].forEach.call(dl.querySelectorAll('audio'), function(a){ a.pause(); }); dl.classList.remove('in'); setTimeout(function(){ dl.remove(); }, 220); try{ if(prev && prev.focus) prev.focus(); }catch(e){} d.dispatchEvent(new Event('cu:radio-review')); }
    function key(e){ if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); close(); } }
    d.addEventListener('keydown', key, true);
    // page pleine du site : changer de page dans le menu la ferme
    function navX(e){ if(!E){ d.removeEventListener('click', navX, true); return; } if(e.target.closest && e.target.closest('#cuNav .cu-nav-btn')){ d.removeEventListener('click', navX, true); close(); } }
    if(dl.classList.contains('is-page')) d.addEventListener('click', navX, true);
    dl.addEventListener('click', async function(e){
      if(e.target === dl){ close(); return; }
      var b = e.target.closest('[data-rv]'); if(!b || b.disabled) return;
      var k = b.getAttribute('data-rv'), id = b.getAttribute('data-id');
      if(k === 'x'){ close(); return; }
      if(k === 'tab'){ tab = b.getAttribute('data-t'); fetchRows(); return; }
      b.disabled = true;
      try{
        if(k === 'ok'){ var r1 = await c.rpc('admin_radio_review', { p_id:id, p_ok:true }); if(r1.error) throw r1.error; toast(rv.okDone); }
        else if(k === 'ko'){ var why = await ask(rv.reasonQ, rv.reasonPh); if(!why){ b.disabled = false; return; } var r2 = await c.rpc('admin_radio_review', { p_id:id, p_ok:false, p_reason:why }); if(r2.error) throw r2.error; toast(rv.koDone); }
        else if(k === 'del'){ if(!(await w.cuConfirm(rv.delQ, { danger:true, ok:rv.del }))){ b.disabled = false; return; } await api({ action:'admin_delete', id:id }); }
        else if(k === 'gc'){ var g = await api({ action:'admin_gc' }); toast(rv.gcDone.replace('{n}', g.deleted).replace('{mb}', mb(g.freed || 0)).replace('{tot}', mb((g.bytes || 0) - (g.freed || 0)))); b.disabled = false; return; }
        loadT = 0; load(true); fetchRows();
      }catch(err){ b.disabled = false; toast(errOf(err), true); }
    });
    fetchRows();
  }
  // petite fenêtre de saisie (motif du refus) dans la DA
  function ask(q, ph){
    return new Promise(function(res){
      var m = d.createElement('div'); m.className = 'cu-dlg is-danger cu-rep';
      m.innerHTML = '<form class="cu-dlg-box" role="dialog" aria-modal="true"><header><i aria-hidden="true"></i><h2>' + esc(q) + '</h2></header>' +
        '<div class="cu-dlg-m"><textarea maxlength="300" rows="3" placeholder="' + esc(ph) + '"></textarea></div>' +
        '<footer><button type="button" class="btn-secondary" data-x>' + esc(tx().cancel) + '</button><button type="submit" class="btn-primary is-danger">' + esc(tx().rv.ko) + '</button></footer></form>';
      d.body.appendChild(m); requestAnimationFrame(function(){ m.classList.add('in'); m.querySelector('textarea').focus(); });
      function done(v){ m.classList.remove('in'); setTimeout(function(){ m.remove(); }, 220); res(v); }
      m.addEventListener('click', function(e){ if(e.target === m || e.target.closest('[data-x]')) done(null); });
      m.querySelector('form').addEventListener('submit', function(e){ e.preventDefault(); var v = m.querySelector('textarea').value.trim(); if(v.length >= 3) done(v); });
    });
  }

  /* ---------------------------------------------------------------- démarrage */
  function init(o){
    C = Object.assign({ site:false }, o || {});
    var c = client(); if(!c) return;
    c.auth.onAuthStateChange(function(ev, s){ var id = s && s.user ? s.user.id : null; if(id !== me || (ev === 'SIGNED_IN' && Date.now() - loadT > 600e3)){ me = id; soon(400); } });
    soon(600);
    // la liste se met à jour au plus toutes les 10 min, et seulement quand le lecteur est utilisé
    w.addEventListener('cu-music', function(){ if(Date.now() - loadT > 600e3) load(); });
  }
  // site : démarrage automatique dès que le client Supabase et le lecteur sont prêts (l'overlay appelle init lui-même)
  if(!w.CU_OVERLAY) (function ready(n){ var ok = false; try{ ok = typeof sb !== 'undefined' && !!w.CUMusic; }catch(e){} if(ok) init({ site:true }); else if(n < 200) setTimeout(function(){ ready(n + 1); }, 100); })(0);

  w.CURadio = { init:init, load:load, editor:editor, review:review, pendingCount:pendingCount, mine:function(){ return mineRow; } };
})();
