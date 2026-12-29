
/* =====================================================================
   COURIERS UNITED · État en direct (overlay) : le personnage, ou le vaisseau quand le joueur est aux commandes
   Source : la télémétrie officielle du jeu, lue sur le PC par l'appli Windows (0.5.9+). Lecture seule.
   Ces valeurs sont seulement AFFICHÉES au joueur : jamais envoyées, enregistrées ni transmises au site (conditions développeur de CIG).

   CULive.init({ api, lang(), deck:élément (barre du haut), mini:élément (pastille en jeu), link(), store() })
   CULive.show('deck' | 'mini' | '') : ce qui est à l'écran, pour régler le rythme demandé à l'appli (0 = l'appli n'envoie plus rien)
   CULive.link(état)                 : off · wait · bad · on (cu-gamelink.js)      CULive.paint()
   Le HTML est posé une fois ; ensuite seuls les textes et les transformations changent.
   ===================================================================== */
(function(){
  'use strict';
  var C = null, H = null, st = 'off', loc = [], shown = '', quick = false, sig = '', hide = false, LOW = 25;
  try{ hide = localStorage.getItem('cuo-uec') === '0'; }catch(e){}
  var TX = {
    fr:{ hp:'Santé', o2:'Oxygène', hg:'Nourriture', th:'Eau', tc:'Temp.', hr:'Cœur', uec:'Solde', cs:'CrimeStat', hull:'Coque', sh:'Boucliers', h2:'Hydrogène', qf:'Quantum', spd:'Vitesse', alt:'Alt.',
      land:'Posé', gear:'Train sorti', eva:'En EVA', seat:'Assis', arm:'Zone d\'armistice', nav:'NAV', scm:'SCM', stl:'Furtif', q3:'Calibrage', q4:'En saut', q5:'Refroidissement', noname:'Ton personnage', noship:'Ton vaisseau', space:'Dans l\'espace',
      hideT:'Masquer ou afficher ton solde', face:['Avant', 'Arrière', 'Gauche', 'Droite'],
      off:['Relie Star Citizen', 'Ton personnage et ton vaisseau s\'afficheront ici, en direct.', 'Relier'], bad:['Ce code n\'est pas le bon', 'Recopie-le depuis les options du jeu.', 'Corriger'],
      wait:['En attente de Star Citizen', 'Lance le jeu : la liaison se fait toute seule.', 'Voir'], menu:['Relié à Star Citizen', 'Tes infos arrivent dès que tu es dans le \'verse.', ''], old:['Mets l\'appli à jour', 'La version 0.5.9 affiche ton personnage et ton vaisseau en direct.', 'Mettre à jour'], web:['Couriers United', 'Par-dessus ton jeu, avec l\'appli Windows.', ''] },
    en:{ hp:'Health', o2:'Oxygen', hg:'Food', th:'Water', tc:'Temp.', hr:'Heart', uec:'Balance', cs:'CrimeStat', hull:'Hull', sh:'Shields', h2:'Hydrogen', qf:'Quantum', spd:'Speed', alt:'Alt.',
      land:'Landed', gear:'Gear down', eva:'In EVA', seat:'Seated', arm:'Armistice zone', nav:'NAV', scm:'SCM', stl:'Stealth', q3:'Calibrating', q4:'In quantum', q5:'Cooling down', noname:'Your character', noship:'Your ship', space:'In space',
      hideT:'Hide or show your balance', face:['Front', 'Back', 'Left', 'Right'],
      off:['Link Star Citizen', 'Your character and your ship will show here, live.', 'Link'], bad:['That code isn\'t right', 'Copy it again from the game options.', 'Fix it'],
      wait:['Waiting for Star Citizen', 'Start the game: the link happens on its own.', 'View'], menu:['Linked to Star Citizen', 'Your info shows up as soon as you\'re in the \'verse.', ''], old:['Update the app', 'Version 0.5.9 shows your character and your ship live.', 'Update'], web:['Couriers United', 'On top of your game, with the Windows app.', ''] }
  };
  function T(){ return TX[C && C.lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function num(n){ return String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function svg(p, c){ return '<svg class="' + (c || 'lv-i') + '" viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>'; }
  var IC = {
    hp:'<path d="M12 20.5 4.2 12.6a5 5 0 0 1 7.1-7.1l.7.8.7-.8a5 5 0 0 1 7.1 7.1z"/>', o2:'<circle cx="9.5" cy="12" r="5.5"/><path d="M16.5 15.5c0-1 .7-1.7 1.7-1.7s1.7.6 1.7 1.6c0 1.6-3.4 2.4-3.4 4.1h3.6"/>',
    hg:'<path d="M7 3v7a2.5 2.5 0 0 0 5 0V3M9.5 12.5V21M17 21V3c-2.2 1.5-3 4-3 7v3h3"/>', th:'<path d="M12 3.5c3.6 4.3 5.5 7.3 5.5 10a5.5 5.5 0 0 1-11 0c0-2.7 1.9-5.7 5.5-10z"/>',
    hull:'<path d="M12 3l2.3 7 6.2 5v3l-6-1.5-1 3.5h-3l-1-3.5-6 1.5v-3l6.2-5z"/>', sh:'<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.1 7.5 9.5 4.4-1.4 7.5-5.1 7.5-9.5V6z"/>', h2:'<path d="M6 20V5h8v15M4.5 20h11M14 9h2.5l2 2v6a1.5 1.5 0 0 1-3 0v-3H14M8 8h4"/>', q:'<path d="M4 12h12M11 6l6 6-6 6M20 5v14"/>'
  };
  function old(){ return !!(C.api && !(C.api.tele && C.api.tele.hud)); }
  function mode(){ if(!C.api) return 'web'; if(old()) return 'old'; if(st !== 'on') return st; return H && H.v ? 'ship' : H && H.p ? 'pers' : 'menu'; }

  /* ---------------------------------------------------------------- gabarits (posés une seule fois par langue) */
  function g(k, t){ return '<div class="lv-g" data-g="' + k + '"><span>' + esc(t[k]) + '</span><b><em></em><i>%</i></b><u><s></s></u></div>'; }
  var ARC = ['M12.5 15.5A29 29 0 0 1 51.5 15.5', 'M12.5 48.5A29 29 0 0 0 51.5 48.5', 'M9 19.5A29 29 0 0 0 9 44.5', 'M55 19.5A29 29 0 0 1 55 44.5'];
  function deckHtml(t){
    return '<div class="lv-f lv-p"><div class="lv-id"><span class="lv-hd">' + svg('<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.8 3.8-7.2 8-7.2s7.4 2.4 8 7.2"/>') + '</span><div class="lv-n"><b data-t="name"></b><small data-t="loc"></small></div></div>' +
        '<div class="lv-gs">' + g('hp', t) + g('o2', t) + g('hg', t) + g('th', t) + '</div>' +
        '<div class="lv-vs"><div class="lv-v is-hr"><span>' + esc(t.hr) + '</span><b>' + svg(IC.hp, 'lv-beat') + '<em data-t="hr"></em><i>bpm</i></b></div><div class="lv-v" data-v="tc"><span>' + esc(t.tc) + '</span><b><em data-t="tc"></em><i>°C</i></b></div>' +
        '<button type="button" class="lv-v is-uec" data-lv="uec" title="' + esc(t.hideT) + '"><span>' + esc(t.uec) + '</span><b><em data-t="uec"></em><i>aUEC</i></b></button>' +
        '<div class="lv-v is-cs"><span>' + esc(t.cs) + '</span><b><u></u><u></u><u></u><u></u><u></u></b></div></div></div>' +
      '<div class="lv-f lv-s"><div class="lv-id"><svg class="lv-ring" viewBox="0 0 64 64" aria-hidden="true">' + ARC.map(function(a, i){ return '<path d="' + a + '" class="bg"/><path d="' + a + '" class="fc" data-f="' + i + '"/>'; }).join('') +
        '<path class="hl" d="M32 15l3.8 14 11.2 9.5v5L36.5 41 35 48h-6l-1.5-7L17 43.5v-5L28.2 29z"/></svg><div class="lv-n"><b data-t="ship"></b><small data-t="maker"></small></div></div>' +
        '<div class="lv-gs">' + g('hull', t) + g('sh', t) + g('h2', t) + g('qf', t) + '</div>' +
        '<div class="lv-vs"><div class="lv-v is-spd"><span>' + esc(t.spd) + '</span><b><em data-t="spd"></em><i>m/s</i></b></div><div class="lv-v is-md"><span data-t="alt"></span><b><q data-t="md"></q><q data-t="gear" class="s"></q></b></div>' +
        '<div class="lv-v is-q"><span data-t="qs"></span><b><em data-t="qd"></em><i data-t="qe"></i></b><u><s></s></u></div></div></div>' +
      '<div class="lv-f lv-c"><span class="lv-dot"></span><div class="lv-n"><b data-t="ct"></b><small data-t="cs"></small></div><button type="button" class="lv-go" data-lv="go"></button></div>';
  }
  function miniHtml(){
    function m(k, i){ return '<span class="lv-m" data-m="' + k + '">' + svg(IC[i || k]) + '<b></b></span>'; }
    return '<span class="lv-mf lv-p">' + m('hp') + m('o2') + m('hg') + m('th') + '</span><span class="lv-mf lv-s">' + m('hull') + m('sh') + m('h2') + m('qe', 'q') + '</span>';
  }
  function txt(root, k, v){ var e = root.querySelector('[data-t="' + k + '"]'); if(!e) return; v = v == null ? '' : String(v); if(e.__v !== v){ e.__v = v; e.textContent = v; e.hidden = !v; } }
  function gauge(root, k, v){
    var e = root.querySelector('[data-g="' + k + '"]'); if(!e || e.__v === v) return; e.__v = v;
    e.classList.toggle('is-na', v < 0); e.classList.toggle('is-low', v >= 0 && v <= LOW);
    e.querySelector('em').textContent = v < 0 ? '—' : v; e.querySelector('s').style.transform = 'scaleX(' + Math.max(0, v) / 100 + ')';
  }
  function mini(root, k, v, lowOnly, text){
    var e = root.querySelector('[data-m="' + k + '"]'), low = v >= 0 && v <= LOW, key = v + (text || ''); if(!e || e.__v === key) return; e.__v = key;
    e.hidden = v < 0 || (lowOnly && !low); e.classList.toggle('is-low', low && !text); e.querySelector('b').textContent = text || v;
  }
  function eta(s){ return s < 0 ? '' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function dist(m){ return m >= 10000 ? num(m / 1000) + ' km' : num(m) + ' m'; }
  function where(){ return loc.slice(-2).join(' › '); }

  /* ---------------------------------------------------------------- affichage */
  var painted = 0;
  function paint(){
    if(!C) return; painted = Date.now(); var t = T(), m = mode(), D = C.deck, M = C.mini, L = C.lang();
    if(D && D.__l !== L){ D.__l = L; D.innerHTML = deckHtml(t); }
    if(M && !M.firstChild) M.innerHTML = miniHtml();
    var face = m === 'pers' ? 'p' : m === 'ship' ? 's' : 'c';
    if(D){ if(D.getAttribute('data-f') !== face) D.setAttribute('data-f', face); D.setAttribute('data-st', m); }
    if(M){ M.hidden = face === 'c'; M.setAttribute('data-f', face); }
    if(face === 'c'){ if(D){ var c = t[m] || t.off; txt(D, 'ct', c[0]); txt(D, 'cs', c[1]); var b = D.querySelector('.lv-go'); b.textContent = c[2]; b.hidden = !c[2]; } return; }
    var p = H.p || {}, v = H.v;
    if(face === 'p'){
      if(D){
        txt(D, 'name', p.n || t.noname); txt(D, 'loc', [p.mv === 2 ? t.eva : '', where() || t.space, p.arm ? t.arm : '', window.CUArrive ? window.CUArrive.air() : ''].filter(Boolean).join(' · '));
        ['hp', 'o2', 'hg', 'th'].forEach(function(k){ gauge(D, k, p[k]); });
        txt(D, 'hr', p.hr || '—'); txt(D, 'tc', p.tc < 0 ? '—' : (p.tc / 10).toFixed(1).replace('.', L === 'en' ? '.' : ',')); D.querySelector('[data-v="tc"]').classList.toggle('is-low', p.tc >= 0 && (p.tc < 350 || p.tc > 390));
        txt(D, 'uec', hide ? '•••' : num(p.uec));
        var hb = D.querySelector('.lv-beat'), per = p.hr > 20 ? (60 / Math.round(p.hr / 5) / 5).toFixed(2) + 's' : '0s'; if(hb.__p !== per){ hb.__p = per; hb.style.animationDuration = per; }
        var cs = D.querySelector('.is-cs'); if(cs.__v !== p.cs){ cs.__v = p.cs; cs.classList.toggle('is-low', p.cs > 0); [].forEach.call(cs.querySelectorAll('u'), function(u, i){ u.classList.toggle('on', i < p.cs); }); }
      }
      if(M){ mini(M, 'hp', p.hp); mini(M, 'o2', p.o2); mini(M, 'hg', p.hg, true); mini(M, 'th', p.th, true); }
      return;
    }
    if(D){
      txt(D, 'ship', v.n || t.noship); txt(D, 'maker', v.m || where() || ' ');
      ['hull', 'sh', 'h2', 'qf'].forEach(function(k){ gauge(D, k, v[k]); });
      txt(D, 'spd', num(v.spd)); txt(D, 'alt', v.alt >= 0 && !v.land ? t.alt + ' ' + dist(v.alt) : 'Mode'); txt(D, 'md', { 1:t.nav, 2:t.scm, 3:t.stl }[v.mode] || '—'); txt(D, 'gear', v.land ? t.land : v.gear === 3 ? t.gear : '');
      var q = D.querySelector('.is-q'), qs = v.qs >= 3 && v.qs <= 5; q.classList.toggle('is-on', qs); txt(D, 'qs', t['q' + v.qs] || t.qf); txt(D, 'qd', v.qd || '—'); txt(D, 'qe', v.qs === 4 ? eta(v.qe) : v.qs === 3 && v.qc >= 0 ? v.qc + ' %' : '');
      q.querySelector('s').style.transform = 'scaleX(' + (v.qs === 3 ? Math.max(0, v.qc) / 100 : 1) + ')';
      var f = v.shf || [], hl = D.querySelector('.hl');
      [].forEach.call(D.querySelectorAll('.lv-ring .fc'), function(a, i){ var x = f.length ? (f[i] == null ? f[0] : f[i]) : v.sh; if(a.__v === x) return; a.__v = x; a.style.opacity = x <= 0 ? 0 : .25 + x / 133; a.classList.toggle('is-low', x > 0 && x <= LOW); });
      hl.classList.toggle('is-low', v.hull >= 0 && v.hull <= LOW);
    }
    if(M){ mini(M, 'hull', v.hull); mini(M, 'sh', v.sh); mini(M, 'h2', v.h2); mini(M, 'qe', v.qs === 4 ? 100 : -1, false, [v.qd, eta(v.qe)].filter(Boolean).join(' · ') || '…'); }
  }
  function rate(){ if(C && C.api && C.api.tele && C.api.tele.hud) try{ C.api.tele.hud(quick ? 50 : shown === 'deck' ? 250 : shown === 'mini' ? 1000 : 0); }catch(e){} }
  function onTele(m){
    if(!m) return;
    if(m.state){ st = m.state; if(st !== 'on'){ H = null; loc = []; } }
    if(m.loc) loc = m.loc;
    if(m.hud) H = m.hud;
    if(m.state || shown && (!quick || Date.now() - painted > 240)) paint();   // en guidage le cap arrive bien plus souvent : la barre, elle, garde son rythme
  }
  window.CULive = {
    init:function(o){
      C = o; if(C.api && C.api.tele){ C.api.on('cu:tele', onTele); }
      if(C.deck) C.deck.addEventListener('click', function(e){
        var b = e.target.closest('[data-lv]'); if(!b) return;
        if(b.getAttribute('data-lv') === 'uec'){ hide = !hide; try{ localStorage.setItem('cuo-uec', hide ? '0' : '1'); }catch(err){} paint(); } else if(mode() === 'old') C.store(); else C.link();
      });
      paint(); rate();
    },
    fast:function(v){ if(quick === v) return; quick = v; rate(); },   // guidage en cours (cu-guide.js) : le cap doit suivre
    show:function(v){ if(shown === v) return; shown = v; rate(); if(v) paint(); }, paint:paint, mode:function(){ return C ? mode() : 'web'; }
  };
})();
