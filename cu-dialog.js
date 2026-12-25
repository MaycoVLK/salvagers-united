/* =====================================================================
   COURIERS UNITED · Fenêtres de dialogue dans la DA (site + overlay)
   Remplace les fenêtres grises du navigateur :
     - cuConfirm(message, { ok, cancel, danger }) → Promise<boolean>  (à la place de confirm())
     - cuAlert(message)  → bandeau d'information non bloquant           (alert() est redirigé dessus)
   Clavier : Entrée = confirmer, Échap = annuler, Tab reste dans la fenêtre.
   ===================================================================== */
(function(){
  'use strict';
  var d = document;
  function lang(){ try{ if(window.CU && window.CU.lang) return window.CU.lang(); }catch(e){} try{ if(typeof LANG !== 'undefined') return LANG; }catch(e){} return (d.documentElement.lang || 'fr').slice(0, 2); }
  var TX = { fr:{ ok:'Confirmer', cancel:'Annuler', close:'Fermer', title:'Confirmation', info:'Information', err:'Erreur' },
             en:{ ok:'Confirm', cancel:'Cancel', close:'Close', title:'Confirmation', info:'Notice', err:'Error' } };
  function tx(){ return TX[lang() === 'en' ? 'en' : 'fr']; }
  function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, function(c){ return ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]; }); }
  function para(msg){ return esc(msg).split(/\n+/).map(function(p){ return '<p>' + p + '</p>'; }).join(''); }

  /* « maintenir pour confirmer » : la fenêtre se ferme doigt encore posé ; au relâché, le clic tomberait
     sur ce qu'il y a dessous (une autre annonce s'ouvrait). On l'avale. */
  var held = false;
  ['pointerup', 'pointercancel'].forEach(function(n){ d.addEventListener(n, function(){ held = false; }, true); });
  function swallow(){
    var stop = function(e){ e.preventDefault(); e.stopPropagation(); };
    d.addEventListener('click', stop, true);
    var off = function(){ d.removeEventListener('pointerup', off, true); d.removeEventListener('pointercancel', off, true); setTimeout(function(){ d.removeEventListener('click', stop, true); }, 350); };
    d.addEventListener('pointerup', off, true); d.addEventListener('pointercancel', off, true);
  }

  var open = null;
  function cuConfirm(msg, o){
    o = o || {};
    var t = tx(), danger = o.danger !== false;
    return new Promise(function(resolve){
      if(open) open.done(false);
      var prev = d.activeElement;
      var m = d.createElement('div'); m.className = 'cu-dlg' + (danger ? ' is-danger' : '');
      m.innerHTML = '<div class="cu-dlg-box" role="alertdialog" aria-modal="true" aria-labelledby="cuDlgT" aria-describedby="cuDlgM">' +
        '<header><i aria-hidden="true"></i><h2 id="cuDlgT">' + esc(o.title || t.title) + '</h2></header>' +
        '<div class="cu-dlg-m" id="cuDlgM">' + para(msg) + '</div>' +
        '<footer><button type="button" class="btn-secondary" data-dlg="0">' + esc(o.cancel || t.cancel) + '</button>' +
        '<button type="button" class="btn-primary' + (danger ? ' is-danger' : '') + '" data-dlg="1">' + esc(o.ok || t.ok) + '</button></footer></div>';
      d.body.appendChild(m);
      requestAnimationFrame(function(){ m.classList.add('in'); var b = m.querySelector('[data-dlg="1"]'); if(b) b.focus(); });
      function done(v){
        if(!m.parentNode) return;
        d.removeEventListener('keydown', key, true); open = null;
        if(held) swallow();
        m.classList.remove('in'); setTimeout(function(){ if(m.parentNode) m.remove(); }, 220);
        try{ if(prev && prev.focus) prev.focus(); }catch(e){}
        resolve(v);
      }
      function key(e){
        if(e.key === 'Escape'){ e.preventDefault(); e.stopPropagation(); done(false); }
        else if(e.key === 'Enter' && !(e.target && e.target.getAttribute && e.target.getAttribute('data-dlg') === '0')){ e.preventDefault(); e.stopPropagation(); done(true); }
        else if(e.key === 'Tab'){ var f = m.querySelectorAll('button'); if(e.shiftKey && d.activeElement === f[0]){ e.preventDefault(); f[f.length - 1].focus(); } else if(!e.shiftKey && d.activeElement === f[f.length - 1]){ e.preventDefault(); f[0].focus(); } }
      }
      d.addEventListener('keydown', key, true);
      m.addEventListener('pointerdown', function(){ held = true; }, true);
      m.addEventListener('click', function(e){ if(e.target === m){ done(false); return; } var b = e.target.closest('[data-dlg]'); if(b) done(b.getAttribute('data-dlg') === '1'); });
      open = { done:done };
    });
  }

  // bandeau d'information (remplace alert) : en bas, au-dessus de tout, se ferme seul
  var stack = null;
  function cuAlert(msg){
    var t = tx(), s = String(msg == null ? '' : msg);
    var bad = /erreur|error|impossible|failed|échec|refus/i.test(s);
    if(!stack){ stack = d.createElement('div'); stack.className = 'cu-notice-stack'; stack.setAttribute('aria-live', 'assertive'); d.body.appendChild(stack); }
    var n = d.createElement('div'); n.className = 'cu-notice' + (bad ? ' is-err' : ''); n.setAttribute('role', bad ? 'alert' : 'status');
    n.innerHTML = '<i aria-hidden="true">' + (bad ? '!' : 'i') + '</i><div><b>' + esc(bad ? t.err : t.info) + '</b>' + para(s.replace(/^(erreur|error)\s*:\s*/i, '')) + '</div><button type="button" aria-label="' + esc(t.close) + '">✕</button>';
    stack.appendChild(n);
    requestAnimationFrame(function(){ n.classList.add('in'); });
    var kill = function(){ n.classList.remove('in'); setTimeout(function(){ if(n.parentNode) n.remove(); }, 250); };
    n.querySelector('button').onclick = kill;
    setTimeout(kill, bad ? 7000 : 4500);
  }

  /* accessibilité : les éléments cliquables qui ne sont pas des boutons (div, li, span avec onclick)
     deviennent atteignables au clavier (Tab) et s'activent avec Entrée / Espace */
  var NATIVE = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|SUMMARY|OPTION|DETAILS|FORM|BODY|HTML)$/;
  function upgrade(root){
    var list = (root || d).querySelectorAll ? (root || d).querySelectorAll('[onclick]:not([data-a11y])') : [];
    for(var i = 0; i < list.length; i++){
      var el = list[i]; el.setAttribute('data-a11y', '1');
      if(NATIVE.test(el.tagName) || el.classList.contains('msg-overlay') || /overlay|backdrop/i.test(el.id || '')) continue;
      if(!el.hasAttribute('role')) el.setAttribute('role', 'button');
      if(!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '0');
    }
  }
  d.addEventListener('keydown', function(e){
    if(e.key !== 'Enter' && e.key !== ' ') return;
    var el = e.target; if(!el || !el.getAttribute || el.getAttribute('data-a11y') !== '1' || el.getAttribute('role') !== 'button') return;
    e.preventDefault(); el.click();
  });
  var pend = false;
  function later(){ if(pend) return; pend = true; (window.requestIdleCallback || function(f){ return setTimeout(f, 120); })(function(){ pend = false; upgrade(d); }); }
  if(d.readyState === 'loading') d.addEventListener('DOMContentLoaded', function(){ upgrade(d); }); else upgrade(d);
  try{ new MutationObserver(later).observe(d.documentElement, { childList:true, subtree:true }); }catch(e){}

  window.cuConfirm = cuConfirm;
  window.cuAlert = cuAlert;
  window.alert = cuAlert;   // les anciens alert() du site passent dans la DA
})();
