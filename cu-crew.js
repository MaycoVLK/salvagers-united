/* =====================================================================
   COURIERS UNITED · « Dispo crew » (multicrew), commun au site et à l'overlay
   - un interrupteur « Dispo crew » + un petit formulaire (rôles, système, durée, note) ;
   - la liste des joueurs dispo, en direct (temps réel + vérification toutes les 60 s) ;
   - le statut expire tout seul côté serveur (sql/2026-11-30-crew-available.sql) :
     rappel 10 min avant, puis « Je joue encore » pour le remettre en un clic.
   Utilisation : var kit = CUCrewKit.create({ sb, me, lang, toast, openChat, compact }); kit.mount(el);
   Sur le site, window.CUCrew est créé automatiquement (panneau en tête de Jobs › Tableau).
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var ROLES = ['pilot','gunner','engineer','medic','fighter','fps','cargo','mining','salvage'];
  var TX = {
    fr:{ k:'En direct', title:'Joueurs dispo', sub:'Des joueurs prêts maintenant : crewmen pour embarquer, coursiers pour livrer. Écris-leur.',
      me:'Ma dispo', on:'Dispo', off:'Pas dispo', mCrew:'Crewman', mCourier:'Coursier', mBoth:'Crew + coursier', until:'jusqu\'à {t}', edit:'Modifier', stop:'Couper',
      none:'Personne pour le moment. Mets-toi dispo pour apparaître ici, dans la liste des joueurs en ligne et sur Discord.', noneG:'Personne pour le moment.',
      since:'depuis {t}', msg:'Message', you:'Toi', login:'Connecte-toi pour te mettre dispo.',
      fT:'Me mettre dispo', fAs:'Dispo en tant que', fAsHint:{ crew:'Tu rejoins l\'équipage des autres : pilote, tourelle, ingé…', courier:'Les clients peuvent te confier des livraisons.', both:'Crew et livraisons : tu prends ce qui vient.' }, fRoles:'Ce que tu peux faire à bord', fSys:'Où', fAny:'Partout', fDur:'Pendant', fNote:'Note (optionnel)', fNotePh:'ex : Carrack prête, il manque 2 tourelles',
      fHint:'Ton statut s\'affiche sur le site, dans l\'overlay et (crewman) sur Discord. Il se coupe tout seul à la fin : pas de fausse dispo.',
      fGo:'Me mettre dispo', fUpd:'Mettre à jour', fCancel:'Annuler',
      roles:{ pilot:'Pilote', gunner:'Tourelle', engineer:'Ingénieur', medic:'Médecin', fighter:'Chasseur', fps:'FPS', cargo:'Cargo', mining:'Minage', salvage:'Salvage' },
      okOn:'Tu es dispo jusqu\'à {t}.', okOff:'Dispo coupée.', err:'Impossible pour le moment, réessaie.',
      soon:'Ta dispo se coupe dans 10 min.', soonBtn:'Prolonger', expired:'Ta dispo a expiré.', resume:'Je joue encore', resumed:'Re-dispo pour {h} h.',
      setup:'Le statut « Dispo » arrive bientôt.',
      short0:'Dispo : personne', short:'dispo', lbl0:'Personne de dispo', lbl1:'joueur dispo (crew / coursier)', lblN:'joueurs dispo (crew / coursier)', open:'Voir les joueurs dispo', close:'Replier',
      testDm:'Tester le MP du bot', testOk:'MP envoyé : regarde tes messages privés Discord.', testNo:{ no_bot:'Aucun bot enregistré (cu_private.discord_bot).', no_discord:'Ton compte n\'est pas lié à Discord.', not_admin:'Réservé aux admins.', dm_channel:'Discord refuse d\'ouvrir le MP (bot absent du serveur ou MP fermés).', dm_send:'Discord refuse le message (MP fermés ?).', setup:'Lance d\'abord le SQL du test.' } },
    en:{ k:'Live', title:'Players available', sub:'Players ready right now: crewmen to board, couriers to deliver. Message them.',
      me:'My availability', on:'Available', off:'Not available', mCrew:'Crewman', mCourier:'Courier', mBoth:'Crew + courier', until:'until {t}', edit:'Edit', stop:'Turn off',
      none:'Nobody right now. Set yourself available to show up here, in the online players list and on Discord.', noneG:'Nobody right now.',
      since:'for {t}', msg:'Message', you:'You', login:'Sign in to set yourself available.',
      fT:'Set me available', fAs:'Available as', fAsHint:{ crew:'You join other players\' crews: pilot, gunner, engineer…', courier:'Customers can hand you deliveries.', both:'Crew and deliveries: you take what comes.' }, fRoles:'What you can do on board', fSys:'Where', fAny:'Anywhere', fDur:'For', fNote:'Note (optional)', fNotePh:'e.g. Carrack ready, need 2 gunners',
      fHint:'Your status shows on the website, in the overlay and (crewman) on Discord. It turns itself off at the end: no fake availability.',
      fGo:'Set me available', fUpd:'Update', fCancel:'Cancel',
      roles:{ pilot:'Pilot', gunner:'Gunner', engineer:'Engineer', medic:'Medic', fighter:'Fighter', fps:'FPS', cargo:'Cargo', mining:'Mining', salvage:'Salvage' },
      okOn:'You are available until {t}.', okOff:'Availability turned off.', err:'Not possible right now, try again.',
      soon:'Your availability turns off in 10 min.', soonBtn:'Extend', expired:'Your availability has expired.', resume:'Still playing', resumed:'Available again for {h} h.',
      setup:'“Available” is coming soon.',
      short0:'Nobody available', short:'available', lbl0:'Nobody available', lbl1:'player available (crew / courier)', lblN:'players available (crew / courier)', open:'See available players', close:'Collapse',
      testDm:'Test bot DM', testOk:'DM sent: check your Discord direct messages.', testNo:{ no_bot:'No bot saved (cu_private.discord_bot).', no_discord:'Your account is not linked to Discord.', not_admin:'Admins only.', dm_channel:'Discord refused to open the DM (bot not on the server or DMs closed).', dm_send:'Discord refused the message (DMs closed?).', setup:'Run the test SQL first.' } }
  };
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  var LS = 'cu-crew-last';
  function lastPrefs(){ try{ return JSON.parse(localStorage.getItem(LS) || 'null') || { hours:3, roles:[], system:'Any', note:'', mode:'crew' }; }catch(e){ return { hours:3, roles:[], system:'Any', note:'', mode:'crew' }; } }
  function savePrefs(p){ try{ localStorage.setItem(LS, JSON.stringify(p)); }catch(e){} }

  function create(o){
    var sb = o.sb, S = { list:[], people:{}, mine:null, ready:false, missing:false, busy:false }, hosts = [], chan = null, chanFor = null, soonT = null;
    function L(){ var l = o.lang ? o.lang() : 'fr'; return TX[l === 'en' ? 'en' : 'fr']; }
    function me(){ try{ return o.me(); }catch(e){ return null; } }
    function hhmm(iso){ try{ return new Date(iso).toLocaleTimeString(o.lang && o.lang() === 'en' ? 'en-GB' : 'fr-FR', { hour:'2-digit', minute:'2-digit' }); }catch(e){ return ''; } }
    function ago(iso){ var m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000)); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60 < 10 ? '0' : '') + (m % 60) : ''); }
    function toast(msg, bad){ try{ o.toast(msg, bad); }catch(e){} }
    function canCourier(){ try{ return !!(o.canCourier && o.canCourier()); }catch(e){ return false; } }
    // une ligne = crewman, coursier ou les deux (avant le SQL « dispo unifiée » : crewman seulement)
    function modeOf(x){ return x && x.as_courier ? 'courier' : 'crew'; }   // soit crewman, soit coursier (plus de « les deux »)
    function modeLbl(m){ var t = L(); return m === 'both' ? t.mBoth : m === 'courier' ? t.mCourier : t.mCrew; }
    function kindsHtml(x){ var m = modeOf(x), t = L(), h = '';
      if(m !== 'courier') h += '<span class="cu-crew-kind k-crew">' + esc(t.mCrew) + '</span>';
      if(m !== 'crew') h += '<span class="cu-crew-kind k-courier">' + esc(t.mCourier) + '</span>';
      return h; }

    async function load(){
      var r = null;
      try{ r = await sb.from('crew_lfg').select('*').gt('expires_at', new Date().toISOString()).order('started_at', { ascending:true }).limit(60); }catch(e){}
      if(r && r.error){ S.missing = /crew_lfg|relation|schema cache/i.test(r.error.message || ''); S.ready = true; render(); return; }
      S.missing = false; S.list = (r && r.data) || [];
      var uid = me(); S.mine = S.list.filter(function(x){ return x.user_id === uid; })[0] || null;
      var ids = S.list.map(function(x){ return x.user_id; }).filter(function(id){ return !S.people[id]; });
      if(ids.length){
        try{ var p = await sb.from('profiles').select('id,rsi_handle,discord_username,avatar_url').in('id', ids); ((p && p.data) || []).forEach(function(x){ S.people[x.id] = x; }); }catch(e){}
      }
      S.ready = true; render(); planSoon();
      if(o.onChange) try{ o.onChange(S); }catch(e){}
    }
    function subscribe(){
      if(chan || !sb.channel) return;
      chan = sb.channel('cu-crew-' + Math.random().toString(36).slice(2, 8))
        .on('postgres_changes', { event:'*', schema:'public', table:'crew_lfg' }, function(){ clearTimeout(subscribe.t); subscribe.t = setTimeout(load, 400); })
        .subscribe();
    }
    // rappel 10 min avant la fin, si la page est ouverte
    function planSoon(){
      clearTimeout(soonT); if(!S.mine) return;
      var left = new Date(S.mine.expires_at).getTime() - Date.now() - 10 * 60000;
      if(left < 0 || left > 5 * 3600000) return;
      soonT = setTimeout(function(){ if(!S.mine) return;
        if(o.notify) o.notify({ title:L().soon, btn:L().soonBtn, action:function(){ extend(); } }); else toast(L().soon);
      }, left);
    }

    /* ---------- rendu */
    function name(id){ var p = S.people[id]; return p ? (p.rsi_handle || p.discord_username || '—') : '—'; }
    function av(id){ var p = S.people[id], n = name(id); return '<span class="cu-crew-av">' + (p && p.avatar_url ? '<img loading="lazy" decoding="async" src="' + esc(p.avatar_url) + '" alt="">' : esc(n.charAt(0).toUpperCase())) + '</span>'; }
    function switchHtml(){
      var t = L(), on = !!S.mine;
      return '<button type="button" class="cu-duty' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" data-crew="toggle" aria-label="' + esc(t.me) + '">' +
        '<span class="cu-duty-led" aria-hidden="true"></span><span class="cu-duty-tx"><small>' + esc(t.me) + '</small><b>' + esc(on ? modeLbl(modeOf(S.mine)) : t.off) + '</b></span><span class="cu-duty-sw" aria-hidden="true"><i></i></span></button>';
    }
    function cardHtml(x){
      var t = L(), mine = x.user_id === me();
      return '<article class="cu-crew-card' + (mine ? ' is-me' : '') + '">' +
        '<div class="cu-crew-top">' + av(x.user_id) + '<div class="cu-crew-id"><b>' + esc(name(x.user_id)) + (mine ? ' <em>' + esc(t.you) + '</em>' : '') + '</b>' +
          '<small>' + esc(x.system === 'Any' ? L().fAny : x.system) + ' · ' + esc(t.since.replace('{t}', ago(x.started_at))) + '</small><span class="cu-crew-kinds">' + kindsHtml(x) + '</span></div>' +
          (mine || !me() ? '' : '<button type="button" class="btn-secondary btn-sm" data-crew="msg" data-id="' + esc(x.user_id) + '">' + esc(t.msg) + '</button>') + '</div>' +
        (x.roles && x.roles.length && modeOf(x) !== 'courier' ? '<div class="cu-crew-roles">' + x.roles.map(function(r){ return '<span>' + esc(t.roles[r] || r) + '</span>'; }).join('') + '</div>' : '') +
        (x.note ? '<p class="cu-crew-note">« ' + esc(x.note) + ' »</p>' : '') +
        '</article>';
    }
    var openK = 'cu-crew-open';
    S.open = (function(){ try{ return localStorage.getItem(openK) === '1'; }catch(e){ return false; } })();
    function stack(){
      var ids = S.list.map(function(x){ return x.user_id; }), more = ids.length - 3;
      return '<span class="cu-crew-stack" aria-hidden="true">' + ids.slice(0, 3).map(av).join('') + (more > 0 ? '<span class="cu-crew-av more">+' + more + '</span>' : '') + '</span>';
    }
    function barHtml(){
      var t = L(), n = S.list.length;
      var lbl = n === 0 ? '<span class="lg">' + esc(t.lbl0) + '</span><span class="sh">' + esc(t.short0) + '</span>'
        : '<b>' + n + '</b><span class="lg">' + esc(n === 1 ? t.lbl1 : t.lblN) + '</span><span class="sh">' + esc(t.short) + '</span>';
      var meBox = me() ? switchHtml() : '<button type="button" class="btn-secondary btn-sm" data-crew="login">' + esc(t.me) + '</button>';
      return '<div class="cu-crew-bar"><button type="button" class="cu-crew-sum' + (n ? ' has' : '') + '" data-crew="expand" aria-expanded="' + S.open + '" title="' + esc(S.open ? t.close : t.open) + '">' +
        '<i class="cu-crew-dot' + (n ? ' on' : '') + '"></i>' + (n ? stack() : '') + '<span class="cu-crew-lbl">' + lbl + '</span>' +
        '<svg class="cu-crew-chev" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5"/></svg></button>' + meBox + '</div>';
    }
    function dropHtml(){
      var t = L(), n = S.list.length;
      var mine = S.mine ? '<span class="cu-crew-mi">' + esc(t.until.replace('{t}', hhmm(S.mine.expires_at))) + ' · <button type="button" class="mk-link" data-crew="edit">' + esc(t.edit) + '</button></span>' : '';
      var admin = o.isAdmin && o.isAdmin() ? '<button type="button" class="mk-link cu-crew-test" data-crew="testdm">' + esc(t.testDm) + '</button>' : '';
      return '<div class="cu-crew-dh"><p>' + esc(t.sub) + '</p>' + mine + admin + '</div>' +
        (S.ready ? (n ? '<div class="cu-crew-list">' + S.list.map(cardHtml).join('') + '</div>' : '<div class="cu-crew-empty">' + esc(me() ? t.none : t.noneG) + '</div>') : '<div class="cu-crew-load"></div>');
    }
    function render(){
      hosts = hosts.filter(function(x){ return x.el.isConnected; });
      var t = L();
      if(S.missing){ var hm = '<div class="cu-crew-bar"><span class="cu-crew-sum"><i class="cu-crew-dot"></i><span class="cu-crew-lbl"><span>' + esc(t.setup) + '</span></span></span></div>';
        hosts.forEach(function(h){ if(h.el.__h !== hm){ h.el.innerHTML = hm; h.el.__h = hm; } if(h.drop){ h.drop.hidden = true; } }); return; }
      var bar = barHtml(), drop = dropHtml();
      hosts.forEach(function(h){
        if(h.drop){
          if(h.el.__h !== bar){ h.el.innerHTML = bar; h.el.__h = bar; }
          if(h.drop.__h !== drop){ h.drop.innerHTML = drop; h.drop.__h = drop; }
          h.drop.hidden = !S.open;
        } else {
          var all = bar + '<div class="cu-crew-drop"' + (S.open ? '' : ' hidden') + '>' + drop + '</div>';
          if(h.el.__h !== all){ h.el.innerHTML = all; h.el.__h = all; }
        }
        h.el.classList.toggle('is-on', !!S.mine); h.el.classList.toggle('is-open', S.open);
      });
    }
    function toggleOpen(){ S.open = !S.open; try{ localStorage.setItem(openK, S.open ? '1' : '0'); }catch(e){} render(); }
    async function testDm(){
      var t = L(), r = null;
      try{ r = await sb.rpc('crew_test_dm'); }catch(e){ r = { error:e }; }
      if(!r || r.error){ toast(/crew_test_dm|function/i.test((r && r.error && r.error.message) || '') ? t.testNo.setup : t.err, true); return; }
      var d0 = r.data || {};
      if(d0.ok) toast(t.testOk); else toast((t.testNo[d0.step] || d0.step || t.err) + (d0.status ? ' (' + d0.status + ')' : ''), true);
    }

    /* ---------- actions */
    async function setOn(p, quiet){
      if(S.busy) return; S.busy = true;
      var r = null;
      var m = p.mode === 'courier' && canCourier() ? 'courier' : 'crew';
      var args = { p_on:true, p_hours:p.hours, p_roles:p.roles, p_system:p.system, p_note:p.note || null, p_crew:m === 'crew', p_courier:m === 'courier' };
      try{ r = await sb.rpc('crew_set', args); }catch(e){ r = { error:e }; }
      // SQL « dispo unifiée » pas encore lancé : on retombe sur l'ancienne version (crewman seulement)
      if(r && r.error && m === 'crew' && /crew_set|function|schema cache/i.test(r.error.message || '')){ delete args.p_crew; delete args.p_courier; try{ r = await sb.rpc('crew_set', args); }catch(e){ r = { error:e }; } }
      S.busy = false;
      if(!r || r.error){ toast(L().err, true); return false; }
      if(o.onSet) try{ o.onSet(m); }catch(e){}
      savePrefs(p);
      var row = r.data && (Array.isArray(r.data) ? r.data[0] : r.data);
      if(!quiet && row) toast(L().okOn.replace('{t}', hhmm(row.expires_at)));
      await load(); fx(); return true;
    }
    async function setOff(){
      if(S.busy) return; S.busy = true;
      var r = null; try{ r = await sb.rpc('crew_set', { p_on:false }); }catch(e){ r = { error:e }; }
      S.busy = false;
      if(!r || r.error){ toast(L().err, true); return; }
      if(o.onSet) try{ o.onSet(null); }catch(e){}
      toast(L().okOff); await load(); fx();
    }
    function extend(){ var p = lastPrefs(); if(S.mine){ p.hours = S.mine.hours || p.hours; p.roles = S.mine.roles || p.roles; p.system = S.mine.system || p.system; p.note = S.mine.note || ''; p.mode = modeOf(S.mine); } return setOn(p); }
    async function resume(){ if(!me()) return; var p = lastPrefs(); if(await setOn(p, true)) toast(L().resumed.replace('{h}', p.hours)); }
    function fx(){ hosts.forEach(function(h){ var b = h.el.querySelector('.cu-duty'); if(!b) return; b.classList.remove('fx'); void b.offsetWidth; b.classList.add('fx'); setTimeout(function(){ b.classList.remove('fx'); }, 700); }); }

    /* ---------- formulaire */
    function openForm(){
      var t = L(), p = lastPrefs(), cur = S.mine;
      if(cur){ p = { hours:cur.hours, roles:cur.roles || [], system:cur.system, note:cur.note || '', mode:modeOf(cur) }; }
      var cc = canCourier(); if(!cc || ['crew','courier'].indexOf(p.mode) === -1) p.mode = 'crew';
      var ov = d.createElement('div'); ov.className = 'cu-crew-ov' + (o.compact ? ' is-compact' : ''); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', t.fT);
      ov.innerHTML = '<form class="cu-crew-f" autocomplete="off"><div class="cu-crew-fh"><h3>' + esc(t.fT) + '</h3><button type="button" class="modal-close" data-x aria-label="' + esc(t.fCancel) + '">✕</button></div>' +
        '<div class="cu-crew-fb">' + (cc ? '<label>' + esc(t.fAs) + '</label><div class="lb-seg cu-crew-as" data-seg="mode">' + ['crew','courier'].map(function(m){ return '<button type="button" class="' + (p.mode === m ? 'on' : '') + '" data-v="' + m + '">' + esc(modeLbl(m)) + '</button>'; }).join('') + '</div><p class="cu-crew-hint cu-crew-ash">' + esc(t.fAsHint[p.mode]) + '</p>' : '') +
        '<div class="cu-crew-rolesbox"' + (p.mode === 'courier' ? ' hidden' : '') + '><label>' + esc(t.fRoles) + '</label><div class="cu-crew-pick">' + ROLES.map(function(r){ var on = p.roles.indexOf(r) !== -1; return '<button type="button" class="cu-chip' + (on ? ' on' : '') + '" aria-pressed="' + on + '" data-r="' + r + '">' + esc(t.roles[r]) + '</button>'; }).join('') + '</div></div>' +
        '<div class="cu-crew-g2"><div><label>' + esc(t.fSys) + '</label><div class="lb-seg" data-seg="system">' + ['Any','Stanton','Pyro','Nyx'].map(function(s){ return '<button type="button" class="' + (p.system === s ? 'on' : '') + '" data-v="' + s + '">' + esc(s === 'Any' ? t.fAny : s) + '</button>'; }).join('') + '</div></div>' +
        '<div><label>' + esc(t.fDur) + '</label><div class="lb-seg" data-seg="hours">' + [1,2,3,4].map(function(h){ return '<button type="button" class="' + (p.hours === h ? 'on' : '') + '" data-v="' + h + '">' + h + ' h</button>'; }).join('') + '</div></div></div>' +
        '<label for="cuCrewNote">' + esc(t.fNote) + '</label><input id="cuCrewNote" maxlength="80" placeholder="' + esc(t.fNotePh) + '" value="' + esc(p.note || '') + '">' +
        '<p class="cu-crew-hint">' + esc(t.fHint) + '</p></div>' +
        '<div class="cu-crew-ft"><button type="button" class="btn-secondary" data-x>' + esc(t.fCancel) + '</button><button type="submit" class="btn-primary">' + esc(cur ? t.fUpd : t.fGo) + '</button></div></form>';
      var f = ov.querySelector('form');
      ov.addEventListener('click', function(e){
        if(e.target === ov || e.target.closest('[data-x]')){ close(); return; }
        var b = e.target.closest('[data-r]'); if(b){ var r = b.getAttribute('data-r'), i = p.roles.indexOf(r); if(i === -1){ if(p.roles.length < 6) p.roles.push(r); } else p.roles.splice(i, 1); b.classList.toggle('on', p.roles.indexOf(r) !== -1); b.setAttribute('aria-pressed', p.roles.indexOf(r) !== -1); return; }
        b = e.target.closest('[data-seg] button'); if(b){ var seg = b.parentNode.getAttribute('data-seg'); [].forEach.call(b.parentNode.children, function(x){ x.classList.toggle('on', x === b); }); p[seg] = seg === 'hours' ? +b.getAttribute('data-v') : b.getAttribute('data-v');
          if(seg === 'mode'){ var rb = ov.querySelector('.cu-crew-rolesbox'); if(rb) rb.hidden = p.mode === 'courier'; var ah = ov.querySelector('.cu-crew-ash'); if(ah) ah.textContent = t.fAsHint[p.mode]; } }
      });
      f.addEventListener('submit', async function(e){ e.preventDefault(); p.note = f.querySelector('#cuCrewNote').value.trim(); var btn = f.querySelector('[type=submit]'); btn.disabled = true; if(await setOn(p)) close(); else btn.disabled = false; });
      function onKey(e){ if(e.key === 'Escape') close(); }
      function close(){ ov.remove(); d.removeEventListener('keydown', onKey); }
      d.addEventListener('keydown', onKey);
      (o.root || d.body).appendChild(ov);
      setTimeout(function(){ var x = ov.querySelector('[data-r]'); if(x) x.focus(); }, 30);
    }

    function onClick(e){
      var b = e.target.closest('[data-crew]'); if(!b) return;
      e.stopPropagation();   // le bouton est redessiné : le clic ne doit pas être lu comme « en dehors » (overlay)
      var a = b.getAttribute('data-crew');
      if(a === 'toggle'){ if(S.mine) setOff(); else openForm(); }
      else if(a === 'expand') toggleOpen();
      else if(a === 'testdm') testDm();
      else if(a === 'edit') openForm();
      else if(a === 'msg'){ try{ o.openChat(b.getAttribute('data-id')); }catch(err){} }
      else if(a === 'login'){ if(o.login) o.login(); else toast(L().login); }
    }
    // mount(barre[, liste]) : sans 2e élément, la liste se déroule sous la barre, dans le même bloc
    function mount(el, drop){
      if(!el) return;
      var h = hosts.filter(function(x){ return x.el === el; })[0];
      if(!h){ h = { el:el, drop:drop || null }; hosts.push(h); el.addEventListener('click', onClick); if(drop) drop.addEventListener('click', onClick); }
      else if(drop && h.drop !== drop){ h.drop = drop; drop.addEventListener('click', onClick); }
      el.classList.add('cu-crew'); el.__h = null; if(h.drop){ h.drop.__h = null; h.drop.classList.add('cu-crew-drop'); } render();
      if(!S.ready && !S.loading){ S.loading = true; load().then(function(){ S.loading = false; }); }
      subscribe();
      var uid = me(); if(uid !== chanFor){ chanFor = uid; if(S.ready) load(); }
    }
    setInterval(function(){ if(window.CU && window.CU.quiet && window.CU.quiet()) return; if(hosts.some(function(x){ return x.el.isConnected; }) || S.mine) load(); }, 300000);   // filet de sécurité : la liste suit déjà en temps réel (crew_lfg)
    if(window.CU && window.CU.onWake) window.CU.onWake(function(){ if(hosts.some(function(x){ return x.el.isConnected; }) || S.mine) load(); });
    return { mount:mount, load:load, resume:resume, extend:extend, openForm:openForm, state:function(){ return S; }, text:L };
  }
  window.CUCrewKit = { create:create, TX:TX };

  /* ------------------------------------------------------------------ site : instance globale + liens ?crew */
  var onSite = (function(){ try{ return typeof sb !== 'undefined' && typeof session !== 'undefined' && !/^\/overlay/.test(location.pathname); }catch(e){ return false; } })();
  if(onSite){
    var site = function(){
      var kit = create({
        sb:sb,
        me:function(){ return session && session.user ? session.user.id : null; },
        lang:function(){ try{ return LANG; }catch(e){ return 'fr'; } },
        toast:function(m, bad){ try{ toastShow(m, bad); }catch(e){} },
        openChat:function(id){ try{ openMsgThreadWithUser(id); }catch(e){} },
        login:function(){ try{ needLogin('generic'); }catch(e){} },
        isAdmin:function(){ try{ return !!(profile && profile.role === 'admin'); }catch(e){ return false; } },
        onChange:function(){ try{ var op = d.getElementById('onlinePanel'); if(op && !op.hidden) renderOnlinePanelContent(); }catch(e){} },
        canCourier:function(){ try{ return !!(profile && (profile.is_courier || profile.role === 'admin')); }catch(e){ return false; } },
        onSet:function(m){ try{ if(profile) profile.available_for_delivery = !!m && m !== 'crew'; if(typeof refreshCouriersOnlineStat === 'function') refreshCouriersOnlineStat(); }catch(e){} },
        notify:function(n){ try{ window.CUNotify.show({ kind:'job', title:n.title, text:n.btn + ' ›', ms:120000, action:n.action }); }catch(e){} }
      });
      window.CUCrew = kit;
      var el0 = d.getElementById('cuCrew'); if(el0) kit.mount(el0, d.getElementById('cuCrewDrop'));   // Jobs déjà affiché avant ce script
      // liens Discord : /?crew (voir la liste) et /?crew=on (« je joue encore », depuis le MP d'expiration)
      try{
        var q = new URLSearchParams(location.search);
        if(q.has('crew')){
          var on = q.get('crew') === 'on', tries = 0;
          (function wait(){
            var logged = !!(session && session.user);
            if(!logged && ++tries < 30) return setTimeout(wait, 250);
            try{ window.CU.go('jobs'); if(window.CUJobs && window.CUJobs.setTab) window.CUJobs.setTab('board'); }catch(e){}
            setTimeout(function(){ var el = d.getElementById('cuCrew'); if(el) el.scrollIntoView({ block:'start', behavior:'smooth' }); }, 400);
            if(on && logged) kit.resume();
            try{ history.replaceState(null, '', location.pathname); }catch(e){}
          })();
        }
      }catch(e){}
    };
    if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', site); else site();
  }
})();
