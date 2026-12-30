/* =====================================================================
   COURIERS UNITED · Échecs du bord (window.CUArcade) — page « Échecs » du coin « Hors service », site et overlay
   Les jeux d'action (Soute, Embuscade dans Pyro, Assaut au sol) ont été retirés le 30/12/2026 : il ne reste que les échecs en différé.
   Ici : la page, l'invitation, la bulle de messagerie et les liens ?chess=<id>. L'échiquier est dans cu-chess.js, chargé à la demande.
   La clé de la page reste « arcade » (adresses et overlay déjà en place).
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window, V = '13', page = null, chessP = null;
  var TX = {
    fr:{ who:'Qui veux-tu défier ?', whoPh:'Pseudo RSI ou Discord…', cancel:'Annuler', noOne:'Aucun joueur trouvé.', needLogin:'Connecte-toi pour défier un joueur.', err:'Ça n\'a pas marché. Réessaie dans un instant.',
      invT:'Défier aux échecs', invS:'Vous jouez chacun à votre rythme, même sur plusieurs jours. Ton adversaire reçoit l\'invitation dans sa messagerie. Couleurs tirées au sort.', send:'Lancer la partie',
      msgIn:'{n} te défie aux échecs', msgOut:'Tu as défié {n} aux échecs', msgS:'Échecs Drake Interplanetary · en différé', open:'Ouvrir la partie', prev:'Défi aux échecs', gone:'Ce jeu n\'est plus sur Couriers United', prevGone:'Ancien défi',
      inT:'Une partie d\'échecs entre deux sauts ?', inS:'Connecte-toi pour défier un joueur. Chacun joue son coup quand il veut.', login:'Se connecter avec Discord' },
    en:{ who:'Who do you want to challenge?', whoPh:'RSI or Discord name…', cancel:'Cancel', noOne:'No player found.', needLogin:'Sign in to challenge a player.', err:'That didn\'t work. Try again in a moment.',
      invT:'Challenge to chess', invS:'You each play at your own pace, even over several days. Your opponent gets the invite in their messages. Colours are drawn at random.', send:'Start the game',
      msgIn:'{n} challenges you to chess', msgOut:'You challenged {n} to chess', msgS:'Drake Interplanetary chess · correspondence', open:'Open the game', prev:'Chess challenge', gone:'This game is no longer on Couriers United', prevGone:'Old challenge',
      inT:'A game of chess between two jumps?', inS:'Sign in to challenge a player. You each play your move whenever you like.', login:'Sign in with Discord' }
  };
  function L(){ try{ return w.CU && w.CU.lang() === 'en' ? 'en' : 'fr'; }catch(e){ return 'fr'; } }
  function T(){ return TX[L()]; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return { '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]; }); }
  function client(){ try{ return typeof sb !== 'undefined' ? sb : null; }catch(e){ return null; } }
  function me(){ try{ return session && session.user ? session.user.id : null; }catch(e){ return null; } }
  function prof(){ try{ return profile || null; }catch(e){ return null; } }
  function toast(msg, bad){ try{ if(typeof toastShow === 'function') return toastShow(msg, !!bad); }catch(e){} }
  var KN_IC = '<svg class="cu-arc-sw cu-arc-kn" viewBox="0 0 100 100" aria-hidden="true"><path d="M30 72c1-10 6-16 12-21 3-3 4-6 3-9-5 3-11 5-16 8-5 1-9-2-9-7 0-4 3-7 6-10 6-8 13-15 19-19l1-8 6 5c15 2 25 14 26 30 1 13-2 23-5 31zM19 82h62l3 8H16z"/></svg>';

  /* ---------- la page : tout de suite les parties ---------- */
  function loadChess(){
    if(w.CUChess && w.CUChessRules) return Promise.resolve();
    function one(src){ return new Promise(function(res, rej){ var s = d.createElement('script'); s.src = src + '?v=' + V; s.onload = res; s.onerror = rej; d.head.appendChild(s); }); }
    return chessP || (chessP = one('/cu-chess-engine.js').then(function(){ return one('/cu-chess.js'); }).catch(function(e){ chessP = null; throw e; }));
  }
  function makePage(){
    if(page) return page;
    page = d.createElement('div'); page.id = 'cuArcPage'; page.className = 'cu-page cu-arc';
    page.addEventListener('click', function(e){ if(e.target.closest('[data-arc="login"]')) try{ needLogin('generic'); }catch(er){} });
    return page;
  }
  function shown(){ return !!(page && page.isConnected && !page.hidden && page.offsetParent); }
  function showPage(){ if(w.CU && w.CU.go && page && page.hidden) w.CU.go('arcade'); }
  function lobby(){
    if(!page) return; var t = T(); page.__lang = L(); page.__me = me();
    if(!me()){ page.innerHTML = w.CUDots ? w.CUDots.empty({ svg:KN_IC, t:t.inT, s:t.inS, btn:'<button type="button" class="btn-primary" data-arc="login">' + esc(t.login) + '</button>' }) : '<p class="cu-arc-empty">' + esc(t.inS) + '</p>'; return; }
    if(!page.querySelector('.cu-chs')) page.innerHTML = w.CUDots ? w.CUDots.scan() : '';
    loadChess().then(function(){ if(me()) w.CUChess.hub(page); }, function(){ toast(T().err, true); });
  }
  // une partie précise (notification, message, lien) ; sans identifiant : la liste
  function openChess(id){
    makePage(); var was = shown(); showPage(); page.__lang = L(); page.__me = me(); closeInvite();
    return loadChess().then(function(){ setTimeout(function(){ w.CUChess.page(page); if(id) w.CUChess.open(id); else w.CUChess.hub(page); try{ w.scrollTo({ top:0 }); }catch(e){} }, was ? 0 : 120); }).catch(function(){ toast(T().err, true); });
  }

  /* ---------- défier : petite fenêtre avec recherche de joueur (CUKit.combo) ---------- */
  function openInvite(){
    var t = T();
    if(!me()){ toast(t.needLogin, true); return; }
    var old = d.querySelector('.cu-arc-invite'); if(old) old.remove();
    // fenêtre du design system (même composant que cuConfirm, cu-dialog.js) : en-tête, message, champ de recherche, pied Annuler / Envoyer
    var dlg = d.createElement('div'); dlg.className = 'cu-dlg cu-arc-invite';
    dlg.innerHTML = '<div class="cu-dlg-box" role="dialog" aria-modal="true" aria-labelledby="cuArcInvT" aria-describedby="cuArcInvM"><header><i aria-hidden="true"></i><h2 id="cuArcInvT">' + esc(t.invT) + '</h2></header>' +
      '<div class="cu-dlg-m"><p id="cuArcInvM">' + esc(t.invS) + '</p><label class="cu-arc-who"><span>' + esc(t.who) + '</span><input type="text" autocomplete="off" spellcheck="false" placeholder="' + esc(t.whoPh) + '"></label></div>' +
      '<footer><button type="button" class="btn-secondary" data-dl="x">' + esc(t.cancel) + '</button><button type="button" class="btn-primary" data-dl="send" disabled>' + KN_IC + ' ' + esc(t.send) + '</button></footer></div>';
    d.body.appendChild(dlg); requestAnimationFrame(function(){ dlg.classList.add('in'); });
    var inp = dlg.querySelector('input'), sendB = dlg.querySelector('[data-dl="send"]'), picked = null, last = [], lastQ = null;
    function setPick(p){ picked = p; sendB.disabled = !p; if(p) inp.value = p.name; }
    async function search(q){
      var cl = client(); if(!cl) return [];
      var qq = String(q || '').replace(/[%,()]/g, '').trim();
      var req = cl.from('profiles').select('id,rsi_handle,discord_username,avatar_url').neq('id', me()).limit(8);
      if(qq) req = req.or('rsi_handle.ilike.%' + qq + '%,discord_username.ilike.%' + qq + '%');
      var r = null; try{ r = await req; }catch(e){}
      return ((r && r.data) || []).map(function(p){ return { id:p.id, name:p.rsi_handle || p.discord_username || '?', sub:p.rsi_handle && p.discord_username ? '@' + p.discord_username : '' }; });
    }
    if(w.CUKit && w.CUKit.combo){
      var qT = null;
      w.CUKit.combo(inp, {
        items:function(q){
          if(q !== lastQ){ lastQ = q; clearTimeout(qT); qT = setTimeout(function(){ search(q).then(function(list){ if(q !== lastQ) return; last = list; if(d.activeElement === inp) inp.dispatchEvent(new Event('focus')); }); }, 180); }
          return last.filter(function(p){ return !q || (p.name + ' ' + p.sub).toLowerCase().indexOf(String(q).toLowerCase()) >= 0; }).map(function(p){ return { v:p.name, label:p.name, sub:p.sub, value:p }; }); },
        onPick:function(it){ setPick(it.value || it); },
        empty:t.noOne
      });
    }
    inp.addEventListener('input', function(){ if(picked && inp.value !== picked.name) setPick(null); });
    search('').then(function(list){ last = list; lastQ = ''; if(d.activeElement === inp) inp.dispatchEvent(new Event('focus')); });
    dlg.addEventListener('click', async function(e){
      if(e.target === dlg || e.target.closest('[data-dl="x"]')){ closeInvite(); return; }
      if(e.target.closest('[data-dl="send"]') && picked){ sendB.disabled = true; var p = picked, ok = false; try{ await loadChess(); ok = await w.CUChess.challenge(p.id, p.name); }catch(er){ toast(T().err, true); } if(ok !== false) closeInvite(); else sendB.disabled = false; }
    });
    // Échap : ferme d'abord la liste de suggestions, puis la fenêtre (comme cuConfirm)
    function key(e){ if(!dlg.isConnected){ d.removeEventListener('keydown', key, true); return; } if(e.key !== 'Escape' || dlg.querySelector('.ds-combo-list:not([hidden])')) return; e.preventDefault(); e.stopPropagation(); d.removeEventListener('keydown', key, true); closeInvite(); }
    d.addEventListener('keydown', key, true);
    setTimeout(function(){ inp.focus(); }, 30);
  }
  function closeInvite(){ var x = d.querySelector('.cu-arc-invite'); if(!x) return; x.classList.remove('in'); x.classList.add('is-out'); setTimeout(function(){ x.remove(); }, 220); }

  /* ---------- messagerie : bulle du défi aux échecs ; les anciens défis des jeux retirés deviennent une simple ligne ---------- */
  var CHESS = '::chess::', OLD = /^::(duel|duelok|crew)::/;
  function parse(c){ try{ return JSON.parse(c.slice(CHESS.length)); }catch(e){ return null; } }
  function nameOf(){ try{ var el = d.getElementById(w.innerWidth < 900 ? 'msgThreadPartnerNameMobile' : 'msgThreadPartnerName') || d.getElementById('msgThreadPartnerName'), n = el && el.textContent.trim(); return n && n !== '—' ? n : '?'; }catch(e){ return '?'; } }
  function bubble(c, isMine){
    var t = T(), old = OLD.test(c), j = old ? null : parse(c); if(!old && !j) return null;
    return '<div class="cu-jmsg cu-duel is-chess"><div class="cu-jmsg-h"><span class="cu-jmsg-ic">' + KN_IC + '</span><div><b class="cu-duel-t">' + esc(old ? t.prevGone : (isMine ? t.msgOut : t.msgIn).replace('{n}', function(){ return nameOf(); })) + '</b><small>' + esc(old ? t.gone : t.msgS) + '</small></div></div>' +
      (old ? '' : '<div class="cu-jmsg-rva"><button type="button" class="btn-primary btn-sm" data-chess-g="' + esc(j.id) + '">' + KN_IC + ' ' + esc(t.open) + '</button></div>') + '</div>';
  }
  d.addEventListener('click', function(e){ var b = e.target.closest && e.target.closest('[data-chess-g]'); if(b){ e.stopPropagation(); openChess(b.getAttribute('data-chess-g')); } }, true);
  function hooks(){
    var ob = w.chatBubbleHtml, op = w.msgConvPreviewHtml, is = function(c){ return typeof c === 'string' && (c.indexOf(CHESS) === 0 || OLD.test(c)); };
    if(typeof ob === 'function' && !ob.__arc){ w.chatBubbleHtml = function(item, isMine){
      var h = item && is(item.content) ? bubble(item.content, isMine) : null; if(!h) return ob.apply(this, arguments);
      var time = ''; try{ time = new Date(item.created_at).toLocaleTimeString(L() === 'en' ? 'en-GB' : 'fr-FR', { hour:'2-digit', minute:'2-digit' }); }catch(e){}
      return '<div class="chat-bubble-row ' + (isMine ? 'mine' : 'theirs') + '"><div class="chat-bubble cu-jmsg-b">' + h + '<div class="chat-bubble-time">' + esc(time) + '</div></div></div>';
    }; w.chatBubbleHtml.__arc = 1; }
    if(typeof op === 'function' && !op.__arc){ w.msgConvPreviewHtml = function(latest){ var c = latest && latest.content; return is(c) ? '<span class="cu-jmsg-prev">◎ ' + esc(OLD.test(c) ? T().prevGone : T().prev) + '</span>' : op.apply(this, arguments); }; w.msgConvPreviewHtml.__arc = 1; }
  }
  // lien direct « ?chess=<id> », dès que la session est là
  function deepLink(n){
    var id = null; try{ id = new URLSearchParams(w.location.search).get('chess'); }catch(e){} if(!id || n > 30) return;
    if(!client() || !me()){ setTimeout(function(){ deepLink(n + 1); }, 1000); return; }
    try{ var u = new URL(w.location.href); u.searchParams.delete('chess'); w.history.replaceState(w.history.state, '', u.pathname + u.search + u.hash); }catch(e){} openChess(id);
  }

  function ready(fn){ if(w.CU && w.CU.register) fn(); else setTimeout(function(){ ready(fn); }, 120); }
  if(d.getElementById('view-client-dash')) ready(function(){
    hooks(); setTimeout(hooks, 1500);   // après cu-courier.js, qui enveloppe aussi les bulles
    deepLink(0); var anchor = d.getElementById('view-client-dash'); makePage(); page.hidden = true; anchor.parentNode.insertBefore(page, anchor);
    try{ new MutationObserver(function(){ if(page.hidden && w.CUChess) try{ w.CUChess.pause(); }catch(e){} }).observe(page, { attributes:true, attributeFilter:['hidden'] }); }catch(e){}
    w.CU.register('arcade', { el:function(){ return page; }, onShow:function(){ if(page.__lang === L() && page.__me === me() && page.querySelector('.cu-chs')) try{ w.CUChess.resume(); }catch(e){} else lobby(); } });
    var orig = w.setLang; if(typeof orig === 'function') w.setLang = function(){ var r = orig.apply(this, arguments); page.__lang = null; if(!page.hidden) lobby(); return r; };
    try{ if(/[?&]tab=(arcade|chess)\b/.test(location.search) || /^#(arcade|chess)$/.test(location.hash)) setTimeout(function(){ w.CU.go('arcade'); }, 600); }catch(e){}
  });
  w.CUArcade = { chess:openChess, lobby:lobby, invite:openInvite, page:makePage, busy:function(){ return !!(w.CUChess && w.CUChess.busy()); },
    ctx:function(){ return { lang:L, client:client, me:me, name:function(){ var p = prof(); return p && (p.rsi_handle || p.discord_username) || ''; }, toast:toast, show:showPage, admin:function(){ var p = prof(); return !!(p && p.role === 'admin'); } }; } };
})();
