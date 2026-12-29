/* =====================================================================
   COURIERS UNITED · Overlay relié au jeu (télémétrie officielle de Star Citizen, 5.0 et +)
   L'appli Windows (0.5.8+ ; état en direct 0.5.9+, cu-live.js) lit le service local du jeu et transmet ici trois choses : l'état de la liaison, les événements
   « à terre / mort / réapparu », et le nom du lieu. Rien n'est enregistré ni envoyé depuis cette page : le lieu est montré au joueur.
   Le code du joueur part directement dans l'appli, qui le chiffre : la page ne le garde pas et ne peut pas le relire.

   CUGameLink.init({ api, lang(), host(), open(url), toast(), event(evt, lieu), place(lieu), changed() })
   CUGameLink.open() · close() · row() (ligne des réglages) · state()
   ===================================================================== */
(function(){
  'use strict';
  var d = document, C = null, root = null, st = 'off', loc = [], tried = false, STORE = 'https://apps.microsoft.com/detail/9P38WKDVHFBH?mode=direct';
  var TX = {
    fr:{ t:'Relie l\'overlay <span>au jeu</span>', t2:'Ton overlay est <span>relié</span>', s:'Ton personnage et ton vaisseau s\'affichent en direct, et l\'overlay te propose d\'appeler les secours quand tu tombes.', close:'Fermer', set:'Lien avec le jeu', open:'Relier', see:'Voir',
      s1:'Ouvre les options du jeu', s1p:'Options', s1q:'Comms, FOIP, VR & Head Tracking', s2:'Active la télémétrie, tout en bas', s3:'Copie ton code, colle-le ici', s3b:'Un clic sur la ligne « Passphrase » du jeu le copie.',
      ph:'Colle ton code', go:'Relier', yes:'Yes', st:{ off:'Pas encore relié', wait:'Code enregistré. En attente du jeu…', waitS:'Lance Star Citizen et vérifie que Game Telemetry est sur Yes.', bad:'Ce code n\'est pas le bon', badS:'Recopie-le depuis le jeu, puis colle-le à nouveau.', on:'Overlay relié au jeu', onS:'Tout est prêt. Si tu tombes, on s\'en occupe.' },
      here:'Tu es ici', again:'Revoir l\'arrivée', cut:'Couper le lien', cutOk:'Lien coupé. Le code est effacé de ton PC.', priv:'Lecture seule, et rien ne quitte ton PC. Ton code est chiffré par Windows. Projet de fans, ni approuvé ni soutenu par RSI ou Cloud Imperium Games.',
      old:'Mets l\'appli à jour', oldS:'Le lien avec le jeu demande la version 0.5.9 de l\'overlay. Le Microsoft Store l\'installe tout seul, ou tout de suite d\'ici.', store:'Ouvrir le Store', more:'Confidentialité et contact' },
    en:{ t:'Link the overlay <span>to the game</span>', t2:'Your overlay is <span>linked</span>', s:'Your character and your ship show up live, and the overlay offers to call for a rescue when you go down.', close:'Close', set:'Game link', open:'Link', see:'View',
      s1:'Open the game options', s1p:'Options', s1q:'Comms, FOIP, VR & Head Tracking', s2:'Turn on telemetry, at the very bottom', s3:'Copy your code, paste it here', s3b:'One click on the "Passphrase" line in the game copies it.',
      ph:'Paste your code', go:'Link', yes:'Yes', st:{ off:'Not linked yet', wait:'Code saved. Waiting for the game…', waitS:'Start Star Citizen and check that Game Telemetry is set to Yes.', bad:'That code isn\'t right', badS:'Copy it again from the game, then paste it here.', on:'Overlay linked to the game', onS:'All set. If you go down, we\'ve got you.' },
      here:'You are here', again:'Replay the arrival', cut:'Unlink', cutOk:'Unlinked. The code is erased from your PC.', priv:'Read-only, and nothing leaves your PC. Your code is encrypted by Windows. Fan project, neither endorsed nor supported by RSI or Cloud Imperium Games.',
      old:'Update the app', oldS:'The game link needs version 0.5.9 of the overlay. Microsoft Store installs it on its own, or right now from here.', store:'Open the Store', more:'Privacy and contact' }
  };
  function T(){ return TX[C && C.lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function can(){ return !!(C && C.api && C.api.tele); }

  function onTele(m){
    if(!m) return;
    if(m.state){ var was = st; st = m.state; if(st !== 'on') loc = []; if(m.loc) loc = m.loc; if(st === 'on' && was !== 'on' && tried){ tried = false; C.toast(T().st.on); } C.place(loc); C.changed(); paint(); return; }
    if(m.loc){ loc = m.loc; C.place(loc); paint(); }
    if(m.event) C.event(m.event, loc);
  }
  function row(){
    var t = T(), on = st === 'on';
    return '<div class="setl"><span>' + esc(t.set) + '</span><button type="button" class="cu-gl-chip is-' + st + '" data-a="gamelink"><i></i>' + esc(on ? t.see : t.open) + '</button></div>';
  }
  function status(t){
    var s = t.st, A = window.CUArrive;
    return '<div class="cu-gl-st is-' + st + '" role="status"><i></i><div><b>' + esc(s[st]) + '</b>' + (s[st + 'S'] ? '<small>' + esc(s[st + 'S']) + '</small>' : '') + '</div>' +
      (st === 'on' && loc.length ? '<p><small>' + esc(t.here) + '</small><span>' + loc.slice(-3).map(esc).join(' <em>›</em> ') + '</span>' + (A && A.air() ? '<span class="cu-gl-env">' + esc(A.air()) + '</span>' : '') + (A && A.can() && A.known() ? '<button type="button" class="cu-gl-a" data-gl="arr">' + esc(t.again) + '</button>' : '') + '</p>' : '') + '</div>';
  }
  function html(t){
    if(!can()) return '<h2 class="cu-rs-q">' + esc(t.old) + '</h2><p class="cu-rs-lead">' + esc(t.oldS) + '</p><div class="cu-rs-acts"><button type="button" class="cu-rs-btn is-p" data-gl="store">' + esc(t.store) + '</button></div>';
    var on = st === 'on';
    return '<h2 class="cu-rs-q">' + (on ? t.t2 : t.t) + '</h2><p class="cu-rs-lead">' + esc(t.s) + '</p>' +
      (on ? status(t) : '<ol class="cu-gl-steps">' +
        '<li><b>' + esc(t.s1) + '</b><div class="cu-gl-pic is-path"><span>' + esc(t.s1p) + '</span><em>›</em><span class="hl">' + esc(t.s1q) + '</span></div></li>' +
        '<li><b>' + esc(t.s2) + '</b><div class="cu-gl-pic is-opt"><span>Game Telemetry</span><u><i>No</i><i class="hl">' + t.yes + '</i></u></div></li>' +
        '<li><b>' + esc(t.s3) + '</b><small>' + esc(t.s3b) + '</small><form class="cu-gl-in"><input type="password" autocomplete="off" spellcheck="false" maxlength="128" placeholder="' + esc(t.ph) + '" aria-label="' + esc(t.ph) + '"><button type="submit" class="cu-rs-btn is-p">' + esc(t.go) + '</button></form></li></ol>' + status(t)) +
      '<p class="cu-rs-foot">' + esc(t.priv) + ' <button type="button" class="cu-gl-a" data-gl="priv">' + esc(t.more) + '</button></p>' +
      (st !== 'off' ? '<div class="cu-rs-acts"><button type="button" class="cu-rs-quiet" data-gl="cut">' + esc(t.cut) + '</button></div>' : '');
  }
  function paint(){
    if(!root) return; var box = root.querySelector('.cu-rs-body'), i = root.querySelector('.cu-gl-in input'), keep = i ? i.value : '', foc = i && d.activeElement === i, was = root.getAttribute('data-st');
    // code en cours de saisie : seul l'état change, le champ reste
    if(i && was !== 'on' && st !== 'on' && can()){ var o = root.querySelector('.cu-gl-st'), n = d.createElement('div'); n.innerHTML = status(T()); if(o && root.__l === C.lang()) o.replaceWith(n.firstChild); else { box.innerHTML = html(T()); } var j = root.querySelector('.cu-gl-in input'); if(j && j !== i){ j.value = keep; if(foc) j.focus(); }
      if((st === 'off') !== (was === 'off')){ box.innerHTML = html(T()); j = root.querySelector('.cu-gl-in input'); if(j) j.value = st === 'wait' ? '' : keep; } }
    else box.innerHTML = html(T());
    root.setAttribute('data-st', st); root.__l = C.lang(); root.classList.toggle('is-come', st === 'on');
  }
  function open(){
    if(!C || root) return;
    root = d.createElement('div'); root.className = 'cu-rs is-ov cu-gl'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('data-m', 'link'); root.setAttribute('aria-label', T().set); root.tabIndex = -1;
    root.innerHTML = '<div class="cu-rs-bg" aria-hidden="true"></div><header class="cu-rs-top"><span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 15l6-6M8 11l-2.5 2.5a3.5 3.5 0 0 0 5 5L13 16M16 13l2.5-2.5a3.5 3.5 0 0 0-5-5L11 8"/></svg>' + esc(T().set) + '</span><button type="button" class="cu-rs-x" data-gl="x" aria-label="' + esc(T().close) + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button></header><div class="cu-rs-body in"></div>';
    root.addEventListener('click', function(e){
      e.stopPropagation(); var b = e.target.closest('[data-gl]'); if(!b) return; var a = b.getAttribute('data-gl');
      if(a === 'x') close(); else if(a === 'arr') window.CUArrive.again(); else if(a === 'store') C.open(STORE); else if(a === 'priv') C.open(location.origin + '/privacy.html#telemetry' + (C.lang() === 'en' ? '' : '-fr'));
      else if(a === 'cut'){ C.api.tele.set(''); C.toast(T().cutOk); }
    });
    root.addEventListener('submit', function(e){ e.preventDefault(); e.stopPropagation(); var i = root.querySelector('.cu-gl-in input'), v = i.value.trim(); if(!v){ i.focus(); return; } i.value = ''; tried = true; C.api.tele.set(v); });
    d.addEventListener('keydown', key, true);
    C.host().appendChild(root); paint(); var i = root.querySelector('input'); try{ (i || root).focus({ preventScroll:true }); }catch(e){}
  }
  function close(){ if(!root) return; var r = root; root = null; d.removeEventListener('keydown', key, true); r.classList.add('out'); setTimeout(function(){ r.remove(); }, 200); }
  function key(e){ if(root && e.key === 'Escape'){ e.preventDefault(); e.stopImmediatePropagation(); close(); } }

  window.CUGameLink = { init:function(o){ C = o; if(can()){ C.api.on('cu:tele', onTele); C.api.tele.ask(); } }, open:open, close:close, row:row, state:function(){ return st; }, repaint:paint, can:can };
})();
