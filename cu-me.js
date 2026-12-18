/* =====================================================================
   COURIERS UNITED · Menu du joueur (avatar en haut à droite)
   Carte d'identité + raccourcis (Profil, Mon entreprise), puis des lignes de réglages qui ouvrent des sous-menus
   (Apparence : style du site Quantum / Terminal, couleur, mode ; Sons) avec une transition latérale ; Aide (visite, nouveautés, FAQ, overlay) ; Déconnexion.
   Le panneau (#settingsPanel) est dans index.html ; cu-app.js continue de remplir ses id historiques
   (chipName, chipRoleLabel, panel-lang-*, panelSound*, themePicker) et d'ouvrir / fermer le panneau.
   Clavier : Échap revient au menu principal, puis ferme. Styles : cu-ds.css, section « MENU DU JOUEUR ».
   ===================================================================== */
(function(){
  'use strict';
  var d = document, w = window;
  var TX = {
    fr:{ profile:'Profil et réglages', company:'Mon entreprise', kPrefs:'Réglages', kHelp:'Aide', lang:'Langue', theme:'Apparence', sound:'Sons',
      news:'Nouveautés', faq:'FAQ', overlay:'Overlay en jeu', kColor:'Couleur du terminal', kDa:'Style du site', das:{ quantum:'Quantum', terminal:'Terminal' }, kPal:'Couleurs du style', pals:{ '':'Origine', cobalt:'Cobalt', radar:'Radar', braise:'Braise' }, skins:{ spatioport:['Spatioport', 'Le quai sombre, ciel étoilé'], terminal:['Terminal', 'La console ambrée du site historique'] }, kMode:'Mode', volume:'Volume',
      on:'Activés', off:'Coupés', sndT:'Sons de notification', sndS:'Messages, échanges, livraisons, jobs.',
      hot:'Marchandises volées', hotS:'Mode pirate : « Où vendre » ne garde que les terminaux sans questions.', hotOn:'Activé', hotOff:'Désactivé',
      colors:{ orange:'Orange', vert:'Vert', bleu:'Bleu', violet:'Violet', blanc:'Blanc', jaune:'Jaune' }, pirate:'Pirate' },
    en:{ profile:'Profile & settings', company:'My company', kPrefs:'Settings', kHelp:'Help', lang:'Language', theme:'Appearance', sound:'Sounds',
      news:'What\'s new', faq:'FAQ', overlay:'In-game overlay', kColor:'Terminal colour', kDa:'Site style', das:{ quantum:'Quantum', terminal:'Terminal' }, kPal:'Style colours', pals:{ '':'Original', cobalt:'Cobalt', radar:'Radar', braise:'Ember' }, skins:{ spatioport:['Spatioport', 'The dark dock, starry sky'], terminal:['Terminal', 'The amber console of the classic site'] }, kMode:'Mode', volume:'Volume',
      on:'On', off:'Off', sndT:'Notification sounds', sndS:'Messages, trades, deliveries, jobs.',
      hot:'Stolen goods', hotS:'Pirate mode: "Where to sell" keeps only no-questions-asked terminals.', hotOn:'On', hotOff:'Off',
      colors:{ orange:'Orange', vert:'Green', bleu:'Blue', violet:'Purple', blanc:'White', jaune:'Yellow' }, pirate:'Pirate' }
  };
  var SW = { orange:'#ffa43a', vert:'#3cf08c', bleu:'#4fc8ff', violet:'#c07bff', blanc:'#f2f2f2', jaune:'#ffd447' };
  var IC = {
    profile:'<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c.9-4 3.8-6 7.5-6s6.6 2 7.5 6"/>',
    company:'<path d="M4 20V9l8-5 8 5v11"/><path d="M9 20v-6h6v6"/>',
    lang:'<circle cx="12" cy="12" r="8"/><path d="M4 12h16M12 4c2.4 2.2 3.4 5 3.4 8s-1 5.8-3.4 8c-2.4-2.2-3.4-5-3.4-8s1-5.8 3.4-8z"/>',
    theme:'<path d="M12 4a8 8 0 1 0 0 16c1.4 0 1.8-1 1.2-2-.7-1.1 0-2.5 1.3-2.5H17a3 3 0 0 0 3-3c0-4.7-3.6-8.5-8-8.5z"/><circle cx="8" cy="11" r="1"/><circle cx="11" cy="7.5" r="1"/><circle cx="15.5" cy="8.5" r="1"/>',
    sound:'<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    tour:'<circle cx="12" cy="12" r="8"/><path d="m10 8.5 5.5 3.5-5.5 3.5z"/>',
    news:'<path d="M12 3.5 14 9l5.5.5-4.2 3.6 1.3 5.4L12 15.6l-4.6 2.9 1.3-5.4L4.5 9.5 10 9z"/>',
    faq:'<circle cx="12" cy="12" r="8"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.6M12 16.6v.4"/>',
    overlay:'<rect x="3" y="4.5" width="18" height="12"/><path d="M8.5 20h7M12 16.5V20"/><path d="M6 7.5h5v3.5H6z"/>',
    out:'<path d="M14 4.5H5v15h9"/><path d="M10 12h10M16.5 8.5 20 12l-3.5 3.5"/>'
  };
  function L(){ var l = 'fr'; try{ l = w.CU && w.CU.lang ? w.CU.lang() : (LANG || 'fr'); }catch(e){} return TX[l === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function $(id){ return d.getElementById(id); }
  function panel(){ return $('settingsPanel'); }
  function close(){ var p = panel(); if(p) p.hidden = true; }
  function color(){ return d.documentElement.getAttribute('data-color') || 'orange'; }
  function soundOn(){ try{ return localStorage.getItem('su-sound') !== 'off'; }catch(e){ return true; } }
  function vol(){ var s = $('panelSoundVolumeSlider'); return s ? +s.value : 60; }
  function hot(){ return !!(w.CUSell && w.CUSell.hot && w.CUSell.hot()); }
  function sw(on, label, val, attr){   // interrupteur du design system (.cu-duty), aussi utilisé par « Ma dispo »
    return '<button type="button" class="cu-duty cu-me-swt' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" ' + attr + '>' +
      '<span class="cu-duty-led" aria-hidden="true"></span><span class="cu-duty-tx"><small>' + esc(label) + '</small><b>' + esc(val) + '</b></span><span class="cu-duty-sw" aria-hidden="true"><i></i></span></button>';
  }

  /* ---------- rendu : textes, icônes, valeurs, sous-menus ---------- */
  function paint(){
    var p = panel(); if(!p) return; var t = L();
    [].forEach.call(p.querySelectorAll('[data-t]'), function(el){ var v = t[el.getAttribute('data-t')]; if(v != null && el.textContent !== v) el.textContent = v; });
    [].forEach.call(p.querySelectorAll('[data-ic]'), function(el){ if(!el.firstChild) el.innerHTML = '<svg viewBox="0 0 24 24">' + (IC[el.getAttribute('data-ic')] || '') + '</svg>'; });
    var c = color(), tv = p.querySelector('[data-v="theme"]');
    if(tv) tv.innerHTML = '<i class="cu-me-dot" style="--c:' + (hot() ? '#ff3a30' : 'var(--accent)') + '"></i>' + esc(hot() ? t.pirate : (t.skins[w.CUQ && w.CUQ.skin ? w.CUQ.skin() : 'spatioport'] || t.skins.spatioport)[0] + (w.CUQ && w.CUQ.pal && w.CUQ.pal() ? ' · ' + t.pals[w.CUQ.pal()] : ''));
    var sv = p.querySelector('[data-v="sound"]'); if(sv) sv.textContent = soundOn() ? t.on + ' · ' + vol() + ' %' : t.off;
    var box = $('cuMeSw');
    if(box) box.innerHTML = Object.keys(SW).map(function(k, i){
      return '<button type="button" class="cu-me-c' + (k === c ? ' on' : '') + '" data-col="' + k + '" style="--c:' + SW[k] + ';--i:' + i + '" aria-pressed="' + (k === c) + '">' +
        '<i aria-hidden="true"></i><span>' + esc(t.colors[k]) + '</span></button>'; }).join('');
    // style du site : design system 2 « Quantum » ou « Terminal » (cu-q.js)
    // styles globaux (skins) : remplacent l'ancien choix « Quantum / Terminal » et la couleur du terminal (cu-q.js, cu-skin.css)
    var db = $('cuMeDa'), sk = w.CUQ && w.CUQ.skin ? w.CUQ.skin() : 'spatioport', onQ = !w.CUQ || w.CUQ.da() === 'quantum';
    if(db){
      db.className = 'cu-me-skins';
      db.innerHTML = ['spatioport', 'terminal'].map(function(k){ var on = onQ && k === sk;
        return '<button type="button" class="cu-me-skin' + (on ? ' on' : '') + '" data-skinpick="' + k + '" aria-pressed="' + on + '"><span class="pv sk-' + k + '" aria-hidden="true"><i></i><i></i><i></i><i></i></span><b>' + esc(t.skins[k][0]) + '</b><small>' + esc(t.skins[k][1]) + '</small></button>'; }).join('');
    }
    // couleurs du style : l'origine (ambre) ou une des palettes, mémorisée pour chaque style ; à la place de l'ancienne couleur du terminal
    var kc = p.querySelector('[data-t="kColor"]'); if(kc){ kc.hidden = false; kc.textContent = t.kPal; kc.setAttribute('data-t', 'kPal'); }
    var kp = p.querySelector('[data-t="kPal"]'); if(kp){ kp.hidden = false; kp.textContent = t.kPal; }
    var pb = $('cuMeSw'), pc = w.CUQ && w.CUQ.pal ? w.CUQ.pal() : '';
    if(pb){
      pb.hidden = false;
      var PC = { '':'#ffa43a', cobalt:'#4d8dff', radar:'#b8f24a', braise:'#ff8a3d' };
      pb.innerHTML = ['', 'cobalt', 'radar', 'braise'].map(function(k, i){ var on = k === pc;
        return '<button type="button" class="cu-me-c' + (on ? ' on' : '') + '" data-palpick="' + k + '" style="--c:' + PC[k] + ';--i:' + i + '" aria-pressed="' + on + '"><i aria-hidden="true"></i><span>' + esc(t.pals[k]) + '</span></button>'; }).join('');
    }
    var hb = $('cuMeHot'); if(hb) hb.innerHTML = sw(hot(), t.hot, hot() ? t.hotOn : t.hotOff, 'data-hot') + '<p class="cu-me-hint">' + esc(t.hotS) + '</p>';
    var sb = $('cuMeSnd'); if(sb) sb.innerHTML = sw(soundOn(), t.sndT, soundOn() ? t.on : t.off, 'data-snd-on') + '<p class="cu-me-hint">' + esc(t.sndS) + '</p>';
    var vl = p.querySelector('.cu-me-vol'); if(vl) vl.classList.toggle('is-off', !soundOn());
    avatar();
  }
  // grande vignette de la carte d'identité : même image que le bouton du haut
  function avatar(){
    var src = $('chipAvatarImg'), im = $('cuMeAvImg'), tx = $('cuMeAvTx'), fb = $('chipAvatarFallback'); if(!im || !src) return;
    var has = !src.hidden && src.getAttribute('src');
    im.hidden = !has; if(has && im.getAttribute('src') !== src.getAttribute('src')) im.setAttribute('src', src.getAttribute('src'));
    tx.hidden = !!has; tx.textContent = fb ? fb.textContent : '?';
  }

  /* ---------- sous-menus ---------- */
  function view(k, back){
    var p = panel(); if(!p) return;
    [].forEach.call(p.querySelectorAll('.cu-me-view'), function(v){
      var on = v.getAttribute('data-view') === k;
      v.hidden = !on; v.classList.toggle('is-on', on); v.classList.remove('is-in', 'is-back');
      if(on){ void v.offsetWidth; v.classList.add(back ? 'is-back' : 'is-in'); }
    });
    p.setAttribute('data-at', k);
    var f = p.querySelector('.cu-me-view.is-on ' + (k === 'main' ? '[data-sub="' + (back || '') + '"]' : '[data-back]'));
    if(f) try{ f.focus({ preventScroll:true }); }catch(e){}
  }

  function onClick(e){
    var p = panel(), b;
    // tout clic qui redessine le panneau reste dans le panneau (sinon cu-app.js le prendrait pour un clic à côté)
    if(e.target.closest('[data-sub], [data-back], [data-col], [data-hot], [data-snd-on], [data-dapick], [data-skinpick], [data-palpick]')) e.stopPropagation();
    if((b = e.target.closest('[data-sub]'))){ view(b.getAttribute('data-sub')); return; }
    if(e.target.closest('[data-back]')){ view('main', p.getAttribute('data-at')); return; }
    if((b = e.target.closest('[data-col]'))){ try{ applyColor(b.getAttribute('data-col')); }catch(err){} if(hot() && w.CUSell) w.CUSell.setHot(false); paint(); return; }
    if((b = e.target.closest('[data-palpick]'))){ if(w.CUQ && w.CUQ.pal) w.CUQ.pal(b.getAttribute('data-palpick')); paint(); return; }
    if((b = e.target.closest('[data-skinpick]'))){ if(w.CUQ && w.CUQ.skin) w.CUQ.skin(b.getAttribute('data-skinpick')); paint(); return; }
    if((b = e.target.closest('[data-dapick]'))){ if(w.CUQ) w.CUQ.set(b.getAttribute('data-dapick')); paint(); return; }
    if(e.target.closest('[data-hot]')){ if(w.CUSell) w.CUSell.setHot(!hot()); paint(); return; }
    if(e.target.closest('[data-snd-on]')){ try{ toggleNotifSound(); }catch(err){} paint(); return; }
    if((b = e.target.closest('[data-me]'))){
      var k = b.getAttribute('data-me'); close();
      try{
        // profil : pseudo RSI, lieu par défaut, compte… (onglet « Réglages » de la page profil)
        if(k === 'profile'){ if(w.CU && w.CU.current() !== 'company') w.CU.go('company'); setTimeout(function(){ try{ if(w.CUProfile && w.CUProfile.settings) w.CUProfile.settings(); }catch(er){ console.error(er); } }, 80); }
        else if(k === 'company') w.CU.go('company');
        else if(k === 'tour'){ if(w.CUTour) w.CUTour.start(); }
        else if(k === 'news'){ if(w.CUTour) w.CUTour.news(true); }
        else if(k === 'faq') w.CU.go('faq');
        else if(k === 'overlay') w.CU.go('ingame');
      }catch(err){ console.error(err); }
    }
  }
  function onKey(e){
    var p = panel(); if(!p || p.hidden || e.key !== 'Escape') return;
    e.preventDefault();
    if(p.getAttribute('data-at') && p.getAttribute('data-at') !== 'main') view('main', p.getAttribute('data-at'));
    else { close(); var a = d.querySelector('.avatar-gear-btn'); if(a) try{ a.focus(); }catch(err){} }
  }

  function boot(){
    var p = panel(); if(!p || p.__me) return; p.__me = 1;
    p.addEventListener('click', onClick);
    d.addEventListener('keydown', onKey);
    // ouverture : toujours sur le menu principal, valeurs à jour ; le bouton du haut garde l'état « ouvert »
    var oTS = w.toggleSettings;
    if(typeof oTS === 'function') w.toggleSettings = function(){ var r = oTS.apply(this, arguments); if(!p.hidden){ view('main'); paint(); } return r; };
    new MutationObserver(function(){ var a = d.querySelector('.avatar-gear-btn'); if(a){ a.classList.toggle('is-open', !p.hidden); a.setAttribute('aria-expanded', String(!p.hidden)); } }).observe(p, { attributes:true, attributeFilter:['hidden'] });
    var oSL = w.setLang;
    if(typeof oSL === 'function') w.setLang = function(){ var r = oSL.apply(this, arguments); paint(); return r; };
    w.addEventListener('cu-hot', paint);
    var src = $('chipAvatarImg'); if(src) new MutationObserver(avatar).observe(src, { attributes:true, attributeFilter:['src', 'hidden'] });
    paint();
  }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
  w.CUMe = { paint:paint, view:view };
})();
