/* =====================================================================
   COURIERS UNITED · Devenir coursier
   - encart animé dans Jobs (onglet « Livraisons coursier » + rappel sous le tableau) ;
   - candidature : message de motivation + charte du coursier (confiance, sanctions) ;
   - messagerie : la candidature arrive chez les admins avec « Accepter » / « Refuser »,
     la réponse arrive chez le joueur. (sql/2026-11-30-courier-apply.sql)
   API : window.CUCourier = { promo(el, compact), apply() }
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  var TX = {
    fr:{
      k:'Recrutement · Coursiers', t:'Deviens coursier', s:'Des joueurs attendent leurs commandes. Accepte une livraison près de toi, achète la marchandise, livre-la en main propre et touche ta commission.',
      pts:['Des commandes partout dans Stanton, Pyro et Nyx','Ta commission sur chaque livraison','Une carrière dédiée : rangs, succès et cadres'],
      cta:'Postuler', mini:'Tu veux livrer les autres joueurs ? Deviens coursier.', miniCta:'Postuler ›',
      pendT:'Candidature envoyée', pendS:'Un admin va lire ton message. Tu recevras la réponse dans ta messagerie.',
      rejT:'Candidature refusée', rejS:'Tu peux repostuler 24 h après ta dernière candidature, avec un message plus détaillé.',
      fT:'Candidature coursier', fMsg:'Pourquoi veux-tu devenir coursier ?', fPh:'Présente-toi : ton expérience du jeu, tes horaires, tes vaisseaux, pourquoi on peut te faire confiance…',
      fMin:'{n} caractères minimum', chT:'Charte du coursier',
      ch:['Un coursier est un pilier de Couriers United : les joueurs te confient leur argent et leurs commandes, ils doivent pouvoir te faire confiance.',
          'Tu livres ce qui a été commandé, au prix et à la commission annoncés, dans les délais promis.',
          'Tu préviens le client et rends la commande si tu ne peux pas la livrer.',
          'Tout abus mène à un bannissement : vol de marchandise (marketplace ou commande), vol ou rétention d\'aUEC, arnaque, revente d\'une commande, comportement toxique.'],
      chOk:'J\'ai lu la charte et je m\'engage à la respecter.', send:'Envoyer ma candidature', cancel:'Annuler',
      ok:'Candidature envoyée aux admins.', errShort:'Ton message est trop court.', errCh:'Coche la charte pour continuer.', errSoon:'Attends 24 h après un refus avant de repostuler.', errPend:'Ta candidature est déjà en attente.', err:'Erreur : ',
      bApp:'Candidature coursier', bAppS:'veut devenir coursier', bMine:'Ta candidature coursier', accept:'Accepter', reject:'Refuser', sure:'Confirmer le refus',
      stPend:'En attente de ta réponse', stOk:'Coursier accepté', stNo:'Candidature refusée', okA:'Coursier accepté.', okR:'Candidature refusée.',
      decOk:'Candidature acceptée', decOkS:'Bienvenue chez les coursiers ! Tu as maintenant accès aux livraisons dans Jobs › Livraisons coursier.', decNo:'Candidature refusée', decNoS:'Ta candidature n\'a pas été retenue cette fois. Tu pourras repostuler dans 24 h.',
      prevApp:'Candidature coursier', prevDec:'Réponse à ta candidature'
    },
    en:{
      k:'Recruiting · Couriers', t:'Become a courier', s:'Players are waiting for their orders. Accept a delivery near you, buy the cargo, hand it over in person and earn your commission.',
      pts:['Orders across Stanton, Pyro and Nyx','Your commission on every delivery','A dedicated career: ranks, achievements and frames'],
      cta:'Apply', mini:'Want to deliver for other players? Become a courier.', miniCta:'Apply ›',
      pendT:'Application sent', pendS:'An admin will read your message. You\'ll get the answer in your messages.',
      rejT:'Application declined', rejS:'You can apply again 24 h after your last application, with a more detailed message.',
      fT:'Courier application', fMsg:'Why do you want to become a courier?', fPh:'Introduce yourself: your game experience, your schedule, your ships, why players can trust you…',
      fMin:'{n} characters minimum', chT:'Courier charter',
      ch:['A courier is a pillar of Couriers United: players trust you with their money and their orders, so they must be able to rely on you.',
          'You deliver what was ordered, at the announced price and commission, within the promised time.',
          'You warn the customer and release the order if you can\'t deliver it.',
          'Any abuse leads to a ban: stealing goods (marketplace or order), stealing or withholding aUEC, scams, reselling an order, toxic behaviour.'],
      chOk:'I have read the charter and commit to respecting it.', send:'Send my application', cancel:'Cancel',
      ok:'Application sent to the admins.', errShort:'Your message is too short.', errCh:'Tick the charter to continue.', errSoon:'Wait 24 h after a decline before applying again.', errPend:'Your application is already pending.', err:'Error: ',
      bApp:'Courier application', bAppS:'wants to become a courier', bMine:'Your courier application', accept:'Accept', reject:'Decline', sure:'Confirm decline',
      stPend:'Waiting for your answer', stOk:'Courier accepted', stNo:'Application declined', okA:'Courier accepted.', okR:'Application declined.',
      decOk:'Application accepted', decOkS:'Welcome to the couriers! You now have access to deliveries in Jobs › Courier runs.', decNo:'Application declined', decNoS:'Your application wasn\'t accepted this time. You can apply again in 24 h.',
      prevApp:'Courier application', prevDec:'Answer to your application'
    }
  };
  var MIN = 40;
  function L(){ try{ return LANG === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function prof(){ try{ return profile || null; }catch(e){ return null; } }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function toast(m, bad){ try{ toastShow(m, bad); }catch(e){} }

  /* ------------------------------------------------------------------ encart animé */
  function scene(){
    var nodes = [[40, 120], [150, 60], [270, 98], [360, 40]];
    return '<svg class="cu-cp-scene" viewBox="0 0 400 160" aria-hidden="true">' +
      '<defs><pattern id="cuCpG" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" class="g"/></pattern></defs>' +
      '<rect width="400" height="160" fill="url(#cuCpG)"/>' +
      '<path id="cuCpR" d="M40 120 C 90 120, 110 60, 150 60 S 230 98, 270 98 S 330 40, 360 40" class="rb"/>' +
      '<path d="M40 120 C 90 120, 110 60, 150 60 S 230 98, 270 98 S 330 40, 360 40" class="r"/>' +
      nodes.map(function(n, i){ return '<g class="n' + (i === 3 ? ' end' : '') + '" transform="translate(' + n[0] + ' ' + n[1] + ')"><circle r="9" class="ring" style="--i:' + i + '"/><circle r="3.2" class="dot"/></g>'; }).join('') +
      '<g class="pk"><rect x="-7" y="-7" width="14" height="14"/><path d="M-7 -2h14M0 -7v14"/><animateMotion dur="5s" repeatCount="indefinite" rotate="0"><mpath href="#cuCpR"/></animateMotion></g>' +
      '<text x="360" y="22" text-anchor="middle" class="tx">DROP</text><text x="40" y="146" text-anchor="middle" class="tx">PICKUP</text>' +
      '</svg>';
  }
  function state(){ var p = prof(); if(!p) return 'guest'; if(p.is_courier) return 'courier'; /* un admin sans le rôle coursier voit aussi l'encart */ return p.courier_request === 'pending' ? 'pending' : p.courier_request === 'rejected' ? 'rejected' : 'none'; }
  function promo(el, compact){
    if(!el) return;
    var st = state(), t = T();
    if(st === 'courier' || st === 'guest'){ el.innerHTML = ''; el.hidden = true; return; }
    el.hidden = false;
    if(compact){
      if(st === 'pending'){ el.innerHTML = ''; el.hidden = true; return; }
      el.innerHTML = '<div class="cu-cp-mini"><span class="cu-cp-mini-ic"><i></i></span><span class="tx">' + esc(t.mini) + '</span><button type="button" class="mk-link" data-cp="apply">' + esc(t.miniCta) + '</button></div>';
      return;
    }
    var body;
    if(st === 'pending') body = '<div class="cu-cp-st is-pend"><b>' + esc(t.pendT) + '</b><span>' + esc(t.pendS) + '</span></div>';
    else body = (st === 'rejected' ? '<div class="cu-cp-st is-no"><b>' + esc(t.rejT) + '</b><span>' + esc(t.rejS) + '</span></div>' : '') +
      '<ul class="cu-cp-pts">' + t.pts.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>' +
      '<button type="button" class="btn-primary cu-cp-cta" data-cp="apply">' + esc(t.cta) + ' ›</button>';
    el.innerHTML = '<section class="cu-cp"><div class="cu-cp-copy"><div class="cu-kicker"><i></i>' + esc(t.k) + '</div><h2>' + esc(t.t) + '</h2><p>' + esc(t.s) + '</p>' + body + '</div>' +
      '<div class="cu-cp-art">' + scene() + '</div></section>';
  }

  /* ------------------------------------------------------------------ formulaire de candidature */
  function apply(){
    if(!me()){ try{ needLogin('generic'); }catch(e){} return; }
    var st = state(); if(st === 'courier'){ return; } if(st === 'pending'){ toast(T().errPend); return; }
    var t = T(), ov = d.createElement('div');
    ov.className = 'cu-cp-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<form class="cu-cp-f" novalidate><div class="cu-cp-fh"><span class="cu-kicker"><i></i>' + esc(t.k) + '</span><h2>' + esc(t.fT) + '</h2></div>' +
      '<label for="cuCpMsg">' + esc(t.fMsg) + '</label><textarea id="cuCpMsg" maxlength="1200" rows="6" placeholder="' + esc(t.fPh) + '"></textarea>' +
      '<div class="cu-cp-cnt"><span>' + esc(t.fMin.replace('{n}', MIN)) + '</span><b id="cuCpN">0</b></div>' +
      '<div class="cu-cp-ch"><div class="cu-cp-chh">' + esc(t.chT) + '</div><ol>' + t.ch.map(function(x, i){ return '<li' + (i === t.ch.length - 1 ? ' class="warn"' : '') + '>' + esc(x) + '</li>'; }).join('') + '</ol>' +
      '<label class="cu-cp-ok"><input type="checkbox" id="cuCpOk"><span>' + esc(t.chOk) + '</span></label></div>' +
      '<div class="cu-cp-ft"><button type="button" class="btn-secondary" data-cp="close">' + esc(t.cancel) + '</button><button type="submit" class="btn-primary" id="cuCpSend" disabled>' + esc(t.send) + '</button></div></form>';
    d.body.appendChild(ov); d.body.classList.add('cu-modal-open');
    var f = ov.querySelector('form'), ta = ov.querySelector('#cuCpMsg'), ok = ov.querySelector('#cuCpOk'), send = ov.querySelector('#cuCpSend'), n = ov.querySelector('#cuCpN');
    function upd(){ var len = ta.value.trim().length; n.textContent = len; n.classList.toggle('ok', len >= MIN); send.disabled = !(len >= MIN && ok.checked); }
    ta.addEventListener('input', upd); ok.addEventListener('change', upd);
    function close(){ ov.remove(); d.body.classList.remove('cu-modal-open'); d.removeEventListener('keydown', onKey); }
    function onKey(e){ if(e.key === 'Escape') close(); }
    d.addEventListener('keydown', onKey);
    ov.addEventListener('click', function(e){ if(e.target === ov || e.target.closest('[data-cp="close"]')) close(); });
    f.addEventListener('submit', async function(e){
      e.preventDefault();
      var msg = ta.value.trim();
      if(msg.length < MIN){ toast(t.errShort, true); return; }
      if(!ok.checked){ toast(t.errCh, true); return; }
      send.disabled = true;
      var r = null; try{ r = await sb.rpc('courier_apply', { p_msg:msg, p_charter:true }); }catch(err){ r = { error:err }; }
      if(r && r.error && /courier_apply|function|schema cache/i.test(r.error.message || '') && !/too_soon|already|charter|message_too/.test(r.error.message || '')){
        // SQL pas encore lancé : ancienne candidature (sans message)
        try{ await requestCourier(); r = null; }catch(err2){}
      }
      if(r && r.error){
        var m = r.error.message || '';
        toast(/too_soon/.test(m) ? t.errSoon : /already_pending/.test(m) ? t.errPend : /message_too_short/.test(m) ? t.errShort : t.err + m, true);
        send.disabled = false; return;
      }
      var p = prof(); if(p){ p.courier_request = 'pending'; }
      close(); toast(t.ok); refreshAll();
    });
    setTimeout(function(){ ta.focus(); }, 60);
  }
  function refreshAll(){
    [].forEach.call(d.querySelectorAll('[data-cp-slot]'), function(el){ promo(el, el.getAttribute('data-cp-slot') === 'mini'); });
    try{ renderCourierAd(); renderCourierRequestCard(); }catch(e){}
  }
  d.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-cp="apply"]'); if(!b) return; e.preventDefault(); apply(); });

  /* ------------------------------------------------------------------ messagerie : candidature + réponse */
  var APP = '::capp::', DEC = '::cdec::';
  function parse(c, mark){ if(!c || c.indexOf(mark) !== 0) return null; try{ return JSON.parse(c.slice(mark.length)); }catch(e){ return null; } }
  function appBubble(j, isMine, sender){
    var t = T();
    return '<div class="cu-jmsg cu-capp"><div class="cu-jmsg-h"><span class="cu-jmsg-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h11v9H3z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="17" cy="17.5" r="1.6"/></svg></span>' +
      '<div><b>' + esc(isMine ? t.bMine : t.bApp) + '</b><small>' + esc(isMine ? '' : t.bAppS) + '</small></div></div>' +
      '<div class="cu-capp-m">' + esc(j.m || '') + '</div>' +
      (!isMine && sender ? '<div class="cu-capp-rv" data-user="' + esc(sender) + '"></div>' : '') + '</div>';
  }
  function decBubble(j){
    var t = T();
    return '<div class="cu-jmsg cu-capp ' + (j.ok ? 'is-ok' : 'is-no') + '"><div class="cu-jmsg-h"><span class="cu-jmsg-ic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (j.ok ? '<path d="M5 12l4 4 10-10"/>' : '<path d="M6 6l12 12M18 6 6 18"/>') + '</svg></span>' +
      '<div><b>' + esc(j.ok ? t.decOk : t.decNo) + '</b></div></div><div class="cu-capp-m">' + esc(j.ok ? t.decOkS : t.decNoS) + '</div></div>';
  }
  function rvHtml(st){
    var t = T();
    if(st === 'pending') return '<div class="cu-jmsg-rvst">' + esc(t.stPend) + '</div><div class="cu-jmsg-rva"><button type="button" class="btn-logout btn-sm" data-crv="0">' + esc(t.reject) + '</button><button type="button" class="btn-primary btn-sm" data-crv="1">' + esc(t.accept) + '</button></div>';
    if(st === 'courier') return '<div class="cu-jmsg-rvst is-validated">✓ ' + esc(t.stOk) + '</div>';
    if(st === 'rejected') return '<div class="cu-jmsg-rvst is-rejected">' + esc(t.stNo) + '</div>';
    return '';
  }
  var fillT = null;
  function fillLater(){ clearTimeout(fillT); fillT = setTimeout(fill, 40); }
  async function fill(){
    var boxes = [].slice.call(d.querySelectorAll('.cu-capp-rv:not([data-st])')); if(!boxes.length) return;
    var ids = {}; boxes.forEach(function(b){ ids[b.getAttribute('data-user')] = 1; b.setAttribute('data-st', '…'); });
    var r = null; try{ r = await sb.from('profiles').select('id,is_courier,courier_request').in('id', Object.keys(ids)); }catch(e){}
    var map = {}; ((r && r.data) || []).forEach(function(p){ map[p.id] = p.is_courier ? 'courier' : (p.courier_request || ''); });
    boxes.forEach(function(b){ var st = map[b.getAttribute('data-user')] || ''; b.setAttribute('data-st', st); b.innerHTML = rvHtml(st); });
  }
  d.addEventListener('click', async function(e){
    var btn = e.target.closest && e.target.closest('.cu-capp-rv [data-crv]'); if(!btn) return;
    e.stopPropagation();
    var box = btn.closest('.cu-capp-rv'), okv = btn.getAttribute('data-crv') === '1', t = T();
    if(!okv && !btn.classList.contains('is-sure')){ btn.classList.add('is-sure'); btn.textContent = t.sure; return; }
    [].forEach.call(box.querySelectorAll('button'), function(b){ b.disabled = true; });
    var uid = box.getAttribute('data-user'), r = null;
    try{ r = await sb.rpc('courier_review', { p_user:uid, p_ok:okv }); }catch(err){ r = { error:err }; }
    if(r && r.error){ toast(t.err + (r.error.message || ''), true); box.removeAttribute('data-st'); fillLater(); return; }
    var st = okv ? 'courier' : 'rejected';
    [].forEach.call(d.querySelectorAll('.cu-capp-rv[data-user="' + uid + '"]'), function(b){ b.setAttribute('data-st', st); b.innerHTML = rvHtml(st); });
    toast(okv ? t.okA : t.okR);
    try{ loadCourierApplications(); }catch(err){}
  }, true);
  function hooks(){
    var ob = window.chatBubbleHtml;
    if(typeof ob === 'function') window.chatBubbleHtml = function(item, isMine){
      var a = item && parse(item.content, APP), c = !a && item && parse(item.content, DEC);
      if(!a && !c) return ob.apply(this, arguments);
      var time = ''; try{ time = new Date(item.created_at).toLocaleTimeString(L() === 'en' ? 'en-GB' : 'fr-FR', { hour:'2-digit', minute:'2-digit' }); }catch(e){}
      if(a) fillLater();
      return '<div class="chat-bubble-row ' + (isMine ? 'mine' : 'theirs') + '"><div class="chat-bubble cu-jmsg-b">' + (a ? appBubble(a, isMine, item.sender_id) : decBubble(c)) + '<div class="chat-bubble-time">' + esc(time) + '</div></div></div>';
    };
    var op = window.msgConvPreviewHtml;
    if(typeof op === 'function') window.msgConvPreviewHtml = function(latest){
      var c = latest && latest.content;
      if(c && c.indexOf(APP) === 0) return '<span class="cu-jmsg-prev">◎ ' + esc(T().prevApp) + '</span>';
      if(c && c.indexOf(DEC) === 0) return '<span class="cu-jmsg-prev">◎ ' + esc(T().prevDec) + '</span>';
      return op.apply(this, arguments);
    };
  }
  // l'admin accepte / refuse aussi depuis la page Gestion : on passe par la même fonction (réponse au joueur)
  function adminHooks(){
    window.acceptCourierApp = async function(id){ var r = await sb.rpc('courier_review', { p_user:id, p_ok:true }); if(r.error){ var u = await sb.from('profiles').update({ is_courier:true, courier_request:'accepted' }).eq('id', id); if(u.error){ toast(T().err + u.error.message, true); return; } } try{ sweep(); loadAdmin(); }catch(e){} };
    window.rejectCourierApp = async function(id){ var r = await sb.rpc('courier_review', { p_user:id, p_ok:false }); if(r.error){ var u = await sb.from('profiles').update({ courier_request:'rejected' }).eq('id', id); if(u.error){ toast(T().err + u.error.message, true); return; } } try{ sweep(); loadCourierApplications(); }catch(e){} };
  }
  function init(){ hooks(); adminHooks(); }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', init); else init();
  window.CUCourier = { promo:promo, apply:apply, refresh:refreshAll };
})();
