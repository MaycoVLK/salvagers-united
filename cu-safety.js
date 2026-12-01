/* =====================================================================
   COURIERS UNITED · Signaler / Bloquer un joueur (site + overlay)
   - un petit bouton « ⋯ » dans l'en-tête d'une conversation et sur le profil d'un joueur ;
   - Signaler : motif + détails facultatifs → arrive directement chez les admins (messagerie + Gestion) ;
   - Bloquer : plus aucun message dans un sens comme dans l'autre (garde-fou côté base de données).
   Utilisation : CUSafety.init({ sb, me, lang, toast, openProfile }) puis
                 CUSafety.menu(boutonAncre, idJoueur, { name, onClear, onChange })
   SQL requis : sql/2026-12-01-report-block.sql
   ===================================================================== */
(function(){
  'use strict';
  var d = document, C = {}, blocked = {}, loaded = false;
  var TX = {
    fr:{ more:'Plus d\'options', clear:'Effacer la conversation', report:'Signaler ce joueur', block:'Bloquer', unblock:'Débloquer',
      blockQ:'Bloquer {n} ?\nVous ne pourrez plus vous écrire, ni l\'un ni l\'autre. Il ne sera pas prévenu. Tu peux le débloquer à tout moment.', blockOk:'{n} est bloqué', unblockOk:'{n} est débloqué',
      repT:'Signaler {n}', repS:'Ton signalement part directement aux admins. Il reste confidentiel : le joueur ne sait pas qui l\'a signalé.',
      reasons:[['scam','Arnaque / vol'],['harass','Harcèlement / insultes'],['cheat','Triche / exploit'],['spam','Spam / pub'],['other','Autre']],
      details:'Ce qui s\'est passé (facultatif)', detailsPh:'Ex : il a pris le paiement et n\'a jamais livré, le 30/11 vers 21 h…', send:'Envoyer aux admins', cancel:'Annuler',
      sent:'Signalement envoyé aux admins. Merci.', tooMany:'Tu as déjà envoyé plusieurs signalements : réessaie dans une heure.', err:'Impossible pour l\'instant : ', sqlMissing:'Fonction pas encore activée (SQL à lancer).',
      noAdmin:'Impossible de bloquer un admin.', banner:'Tu as bloqué ce joueur : vous ne pouvez plus vous écrire.', blockedSend:'Message impossible : l\'un de vous deux a bloqué l\'autre.',
      card:'Signalement', cardMine:'Signalement envoyé aux admins', target:'Joueur signalé', profile:'Voir le profil', close:'Marquer comme traité', closed:'Traité', prev:'Signalement' },
    en:{ more:'More options', clear:'Clear conversation', report:'Report this player', block:'Block', unblock:'Unblock',
      blockQ:'Block {n}?\nNeither of you will be able to message the other. They won\'t be notified. You can unblock them anytime.', blockOk:'{n} is blocked', unblockOk:'{n} is unblocked',
      repT:'Report {n}', repS:'Your report goes straight to the admins. It stays confidential: the player won\'t know who reported them.',
      reasons:[['scam','Scam / theft'],['harass','Harassment / insults'],['cheat','Cheating / exploit'],['spam','Spam / ads'],['other','Other']],
      details:'What happened (optional)', detailsPh:'E.g. they took the payment and never delivered, on 11/30 around 9 pm…', send:'Send to admins', cancel:'Cancel',
      sent:'Report sent to the admins. Thank you.', tooMany:'You already sent several reports: try again in an hour.', err:'Not possible right now: ', sqlMissing:'Feature not enabled yet (SQL to run).',
      noAdmin:'Admins can\'t be blocked.', banner:'You blocked this player: you can\'t message each other anymore.', blockedSend:'Message not sent: one of you blocked the other.',
      card:'Report', cardMine:'Report sent to the admins', target:'Reported player', profile:'View profile', close:'Mark as handled', closed:'Handled', prev:'Report' }
  };
  function L(){ try{ return C.lang ? C.lang() : 'fr'; }catch(e){ return 'fr'; } }
  function tx(){ return TX[L() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function toast(m, bad){ try{ if(C.toast) return C.toast(m, bad); }catch(e){} if(window.cuAlert) window.cuAlert(m); }
  function me(){ try{ return C.me ? C.me() : null; }catch(e){ return null; } }
  function errText(e){ var m = (e && (e.message || e.details)) || ''; if(/too_many/.test(m)) return tx().tooMany; if(/cannot_block_admin/.test(m)) return tx().noAdmin; if(/function .* does not exist|PGRST202|404/.test(m + (e && e.code))) return tx().sqlMissing; return tx().err + m; }

  async function load(){
    if(!C.sb || !me()) return;
    try{ var r = await C.sb.from('user_blocks').select('blocked').eq('blocker', me()); blocked = {}; ((r && r.data) || []).forEach(function(x){ blocked[x.blocked] = 1; }); loaded = true; }catch(e){}
  }
  function isBlocked(id){ return !!blocked[id]; }

  /* ---------------- menu « ⋯ » ---------------- */
  var openMenu = null;
  function closeMenu(){ if(openMenu){ openMenu.remove(); openMenu = null; d.removeEventListener('click', outside, true); } }
  function outside(e){ if(openMenu && !openMenu.contains(e.target)) closeMenu(); }
  function menu(anchor, uid, o){
    o = o || {}; closeMenu(); if(!uid || uid === me()) return;
    var t = tx(), m = d.createElement('div'); m.className = 'cu-sfm'; m.setAttribute('role', 'menu');
    m.innerHTML = (o.onClear ? '<button type="button" role="menuitem" data-sf="clear"><i class="g-clear"></i>' + esc(t.clear) + '</button>' : '') +
      '<button type="button" role="menuitem" data-sf="report"><i class="g-flag"></i>' + esc(t.report) + '</button>' +
      '<button type="button" role="menuitem" data-sf="block" class="is-danger"><i class="g-block"></i>' + esc(isBlocked(uid) ? t.unblock : t.block) + '</button>';
    d.body.appendChild(m); openMenu = m;
    var r = anchor.getBoundingClientRect(), w = m.offsetWidth;
    m.style.top = Math.round(r.bottom + 6) + 'px'; m.style.left = Math.round(Math.max(8, Math.min(innerWidth - w - 8, r.right - w))) + 'px';
    requestAnimationFrame(function(){ m.classList.add('in'); var f = m.querySelector('button'); if(f) f.focus(); });
    m.addEventListener('click', function(e){
      var b = e.target.closest('[data-sf]'); if(!b) return; e.stopPropagation(); var a = b.getAttribute('data-sf'); closeMenu();
      if(a === 'clear') o.onClear();
      else if(a === 'report') reportDialog(uid, o.name, o.context);
      else if(a === 'block') toggleBlock(uid, o.name, o.onChange);
    });
    m.addEventListener('keydown', function(e){
      var it = [].slice.call(m.querySelectorAll('button')), i = it.indexOf(d.activeElement);
      if(e.key === 'Escape'){ e.preventDefault(); closeMenu(); try{ anchor.focus(); }catch(err){} }
      else if(e.key === 'ArrowDown'){ e.preventDefault(); it[(i + 1) % it.length].focus(); }
      else if(e.key === 'ArrowUp'){ e.preventDefault(); it[(i - 1 + it.length) % it.length].focus(); }
    });
    setTimeout(function(){ d.addEventListener('click', outside, true); }, 0);
  }

  async function toggleBlock(uid, name, onChange){
    var t = tx(), n = name || '?';
    if(isBlocked(uid)){
      var r0 = await C.sb.rpc('unblock_user', { p_user:uid });
      if(r0.error){ toast(errText(r0.error), true); return; }
      delete blocked[uid]; toast(t.unblockOk.replace('{n}', n));
    } else {
      if(!(await window.cuConfirm(t.blockQ.replace('{n}', n), { ok:t.block }))) return;
      var r = await C.sb.rpc('block_user', { p_user:uid });
      if(r.error){ toast(errText(r.error), true); return; }
      blocked[uid] = 1; toast(t.blockOk.replace('{n}', n));
    }
    if(onChange) try{ onChange(isBlocked(uid)); }catch(e){}
    try{ d.dispatchEvent(new CustomEvent('cu:block', { detail:{ id:uid, blocked:isBlocked(uid) } })); }catch(e){}
  }

  /* ---------------- fenêtre « Signaler » ---------------- */
  function reportDialog(uid, name, context){
    var t = tx(), n = name || '?', prev = d.activeElement;
    var m = d.createElement('div'); m.className = 'cu-dlg is-danger cu-rep';
    m.innerHTML = '<form class="cu-dlg-box" role="dialog" aria-modal="true" aria-labelledby="cuRepT">' +
      '<header><i aria-hidden="true"></i><h2 id="cuRepT">' + esc(t.repT.replace('{n}', n)) + '</h2></header>' +
      '<div class="cu-dlg-m"><p class="cu-rep-s">' + esc(t.repS) + '</p>' +
        '<div class="cu-rep-r" role="radiogroup">' + t.reasons.map(function(r, i){ return '<label><input type="radio" name="r" value="' + r[0] + '"' + (i ? '' : ' checked') + '><span>' + esc(r[1]) + '</span></label>'; }).join('') + '</div>' +
        '<label class="cu-rep-l" for="cuRepD">' + esc(t.details) + '</label><textarea id="cuRepD" maxlength="800" rows="3" placeholder="' + esc(t.detailsPh) + '"></textarea></div>' +
      '<footer><button type="button" class="btn-secondary" data-x>' + esc(t.cancel) + '</button><button type="submit" class="btn-primary is-danger">' + esc(t.send) + '</button></footer></form>';
    d.body.appendChild(m);
    requestAnimationFrame(function(){ m.classList.add('in'); var f = m.querySelector('input:checked'); if(f) f.focus(); });
    function done(){ d.removeEventListener('keydown', key, true); m.classList.remove('in'); setTimeout(function(){ m.remove(); }, 220); try{ if(prev && prev.focus) prev.focus(); }catch(e){} }
    function key(e){ if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); done(); } }
    d.addEventListener('keydown', key, true);
    m.addEventListener('click', function(e){ if(e.target === m || e.target.closest('[data-x]')) done(); });
    m.querySelector('form').addEventListener('submit', async function(e){
      e.preventDefault();
      var btn = m.querySelector('[type=submit]'); btn.disabled = true;
      var reason = (m.querySelector('input[name=r]:checked') || {}).value || 'other', det = m.querySelector('textarea').value;
      var r = await C.sb.rpc('report_user', { p_user:uid, p_reason:reason, p_details:det, p_context:context || null });
      btn.disabled = false;
      if(r.error){ toast(errText(r.error), true); return; }
      done(); toast(t.sent);
    });
  }

  /* ---------------- message « signalement » dans la messagerie ---------------- */
  var MARK = '::report::';
  function parse(c){ if(!c || String(c).indexOf(MARK) !== 0) return null; try{ return JSON.parse(String(c).slice(MARK.length)); }catch(e){ return null; } }
  function reasonLbl(k){ var r = tx().reasons.filter(function(x){ return x[0] === k; })[0]; return r ? r[1] : k; }
  function card(j, isMine){
    var t = tx();
    return '<div class="cu-jmsg cu-repc"><div class="cu-jmsg-h"><span class="cu-jmsg-ic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 21V4M5 4h11l-2 4 2 4H5"/></svg></span>' +
      '<div><b>' + esc(isMine ? t.cardMine : t.card) + '</b><small>' + esc(reasonLbl(j.r)) + '</small></div></div>' +
      '<div class="cu-repc-t"><span>' + esc(t.target) + '</span><b>' + esc(j.tn || '?') + '</b></div>' +
      (j.d ? '<div class="cu-capp-m">' + esc(j.d) + '</div>' : '') +
      (!isMine ? '<div class="cu-repc-a"><button type="button" class="btn-secondary btn-sm" data-rep="profile" data-v="' + esc(j.t) + '">' + esc(t.profile) + '</button><button type="button" class="btn-primary btn-sm" data-rep="close" data-v="' + esc(j.id) + '">' + esc(t.close) + '</button></div>' : '') +
      '</div>';
  }
  function preview(c){ return parse(c) ? '⚑ ' + tx().prev : null; }
  d.addEventListener('click', async function(e){
    var b = e.target.closest && e.target.closest('[data-rep]'); if(!b) return;
    e.stopPropagation(); e.preventDefault();
    var a = b.getAttribute('data-rep'), v = b.getAttribute('data-v');
    if(a === 'profile'){ try{ C.openProfile && C.openProfile(v); }catch(err){} return; }
    if(a === 'close'){ b.disabled = true; var r = await C.sb.rpc('admin_report_close', { p_id:v }); if(r.error){ b.disabled = false; toast(errText(r.error), true); return; } b.outerHTML = '<span class="cu-repc-done">✓ ' + esc(tx().closed) + '</span>'; try{ d.dispatchEvent(new Event('cu:reports')); }catch(err){} }
  }, true);
  // « ⋯ » posé sur un profil : data-safety="<id>" data-name="<nom>"
  d.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('[data-safety]'); if(!b) return;
    e.preventDefault(); e.stopPropagation();
    menu(b, b.getAttribute('data-safety'), { name:b.getAttribute('data-name'), context:'profile' });
  });

  window.CUSafety = {
    init:function(o){ C = o || {}; load(); },
    load:load, menu:menu, isBlocked:isBlocked, report:reportDialog, toggle:toggleBlock,
    bubble:function(item, isMine){ var j = item && parse(item.content); return j ? card(j, isMine) : null; },
    preview:preview, t:tx, blockedSend:function(){ return tx().blockedSend; }
  };
})();

/* ---------------- branchement sur le site (pas dans l'overlay) ---------------- */
(function boot(){
  'use strict';
  var d = document;
  if(!d.getElementById('messagesPanel') && !d.getElementById('msgThreadViewMobile')){ if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); return; }
  function ready(fn){ if(typeof sb !== 'undefined' && window.CUSafety && window.cuConfirm) fn(); else setTimeout(function(){ ready(fn); }, 80); }
  ready(function(){
    var S = window.CUSafety;
    S.init({ sb:sb, me:function(){ try{ return session ? session.user.id : null; }catch(e){ return null; } },
      lang:function(){ try{ return LANG; }catch(e){ return 'fr'; } }, toast:function(m, bad){ try{ toastShow(m, bad); }catch(e){ window.cuAlert(m); } },
      openProfile:function(id){ try{ closeMessagesPanel && closeMessagesPanel(); }catch(e){} try{ openPublicProfile(id); }catch(e){} } });
    function partner(){ try{ return currentMsgThreadPartnerId; }catch(e){ return null; } }
    function pname(){ var a = d.getElementById('msgThreadPartnerName'), b = d.getElementById('msgThreadPartnerNameMobile'); return ((a && a.textContent.trim()) || (b && b.textContent.trim()) || '?'); }
    // « ⋯ » à la place du bouton « Effacer » (qui passe dans le menu)
    [].forEach.call(d.querySelectorAll('.msg-thread-clear'), function(old){
      var b = d.createElement('button'); b.type = 'button'; b.className = 'cu-sf-btn'; b.setAttribute('aria-haspopup', 'menu');
      b.setAttribute('aria-label', S.t().more); b.title = S.t().more; b.innerHTML = '<span aria-hidden="true">⋯</span>';
      b.addEventListener('click', function(e){ e.stopPropagation(); var id = partner(); if(!id) return;
        S.menu(b, id, { name:pname(), context:'dm', onClear:function(){ clearMsgConversation(); }, onChange:function(){ paint(); } }); });
      old.parentNode.insertBefore(b, old); old.hidden = true; old.style.display = 'none';
    });
    // fil bloqué : bandeau + saisie désactivée
    function paint(){
      var id = partner(), bl = !!(id && S.isBlocked(id));
      ['msgThreadItems', 'msgThreadItemsMobile'].forEach(function(k){
        var box = d.getElementById(k); if(!box) return;
        var bn = box.parentNode.querySelector('.cu-sf-banner');
        if(bl && !bn){ bn = d.createElement('div'); bn.className = 'cu-sf-banner'; box.parentNode.insertBefore(bn, box); }
        if(bn){ if(bl){ bn.innerHTML = '<span>' + S.t().banner + '</span><button type="button" class="mk-link">' + S.t().unblock + '</button>'; bn.querySelector('button').onclick = function(){ S.toggle(id, pname(), paint); }; } else bn.remove(); }
      });
      ['msgComposeInput', 'msgComposeInputMobile'].forEach(function(k){ var i = d.getElementById(k); if(i){ i.disabled = bl; var f = i.closest('form'); if(f) f.classList.toggle('is-blocked', bl); } });
    }
    var oR = window.renderMsgThreadItems;
    if(typeof oR === 'function') window.renderMsgThreadItems = function(){ var r = oR.apply(this, arguments); try{ paint(); }catch(e){} return r; };
    d.addEventListener('cu:block', paint);
    // messages « signalement »
    var ob = window.chatBubbleHtml;
    if(typeof ob === 'function') window.chatBubbleHtml = function(item, isMine){
      var h = S.bubble(item, isMine); if(!h) return ob.apply(this, arguments);
      var time = ''; try{ time = new Date(item.created_at).toLocaleTimeString(LANG === 'en' ? 'en-GB' : 'fr-FR', { hour:'2-digit', minute:'2-digit' }); }catch(e){}
      return '<div class="chat-bubble-row ' + (isMine ? 'mine' : 'theirs') + '"><div class="chat-bubble cu-jmsg-b">' + h + '<div class="chat-bubble-time">' + time + '</div></div></div>';
    };
    var op = window.msgConvPreviewHtml;
    if(typeof op === 'function') window.msgConvPreviewHtml = function(latest){ var p = latest && S.preview(latest.content); return p ? '<span class="cu-jmsg-prev">' + p + '</span>' : op.apply(this, arguments); };
    // envoi refusé parce que bloqué : message clair
    var oA = window.alert;
    window.alert = function(m){ if(/blocked/.test(String(m || ''))) m = S.blockedSend(); return oA.call(window, m); };
    // Gestion : signalements ouverts dans « À traiter »
    var reps = [];
    var RT = { fr:{ t:'Signalements à traiter', s:'Les joueurs signalés par la communauté. Ouvre le profil, puis marque comme traité.', by:'par', n:'{n} signalement(s) au total' },
               en:{ t:'Reports to handle', s:'Players reported by the community. Open the profile, then mark as handled.', by:'by', n:'{n} report(s) in total' } };
    async function loadReps(){ try{ var r = await sb.rpc('admin_reports', { p_status:'open' }); reps = (r && !r.error && r.data) || []; }catch(e){ reps = []; } }
    var oLA = window.loadAdmin;
    if(typeof oLA === 'function') window.loadAdmin = async function(){ await loadReps(); return oLA.apply(this, arguments); };
    var oTodo = window.renderAdminTodo;
    if(typeof oTodo === 'function') window.renderAdminTodo = function(){
      var res = oTodo.apply(this, arguments), box = d.getElementById('axTodo'); if(!box || !reps.length) return res;
      var tt = RT[(function(){ try{ return LANG; }catch(e){ return 'fr'; } })() === 'en' ? 'en' : 'fr'], R = S.t();
      var ok = box.querySelector('.ax-todo-ok'); if(ok) ok.remove();
      var el = d.createElement('div'); el.className = 'ax-task ax-task-rep';
      el.innerHTML = '<div class="ax-task-n">' + reps.length + '</div><div class="ax-task-t"><b>' + tt.t + '</b><span>' + tt.s + '</span></div><div class="ax-apps">' +
        reps.slice(0, 8).map(function(r){
          var rl = (R.reasons.filter(function(x){ return x[0] === r.reason; })[0] || [0, r.reason])[1];
          return '<div class="ax-app ax-rep"><span class="ax-app-n">' + escHtml(r.target_name) + '<small>' + escHtml(rl) + ' · ' + tt.by + ' ' + escHtml(r.reporter_name) + ' · ' + admAgo(r.created_at) + (r.target_total > 1 ? ' · ' + tt.n.replace('{n}', r.target_total) : '') + '</small>' +
            (r.details ? '<em>« ' + escHtml(r.details) + ' »</em>' : '') + '</span>' +
            '<button type="button" class="ax-btn" data-rep="profile" data-v="' + r.target + '">' + R.profile + '</button>' +
            '<button type="button" class="ax-btn p" data-rep="close" data-v="' + r.id + '">' + R.close + '</button></div>';
        }).join('') + '</div>';
      box.insertBefore(el, box.firstChild);
      return res;
    };
    d.addEventListener('cu:reports', async function(){ await loadReps(); try{ renderAdminTodo(admLast); }catch(e){} });
    // à la connexion
    var tries = 0; (function wait(){ try{ if(session){ S.load(); return; } }catch(e){} if(tries++ < 100) setTimeout(wait, 300); })();
  });
})();
