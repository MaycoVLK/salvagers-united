/* =====================================================================
   COURIERS UNITED · Images envoyées par les joueurs (site et overlay)
   Toute image part réduite et ré-encodée avant l'envoi vers Supabase Storage :
   chaque Mo stocké est re-téléchargé par chaque visiteur (egress), donc on vise ~100-250 Ko.
     CUImg.shrink(file, { max:1600, q:.8, alpha:false })  -> Promise<File>
       max   : plus grand côté en px
       q     : qualité WebP/JPEG
       alpha : garder la transparence (logos) ; sinon fond sombre du site
     Sortie en WebP ; JPEG (ou PNG si alpha) quand le navigateur n'encode pas le WebP (Safari).
     Jamais bloquant : en cas d'échec, ou si le résultat est plus lourd, le fichier d'origine repart tel quel.
     Les GIF ne sont pas touchés (le canvas casserait l'animation) : voir CUImg.GIF_MAX.
   ===================================================================== */
(function(){
  'use strict';
  var GIF_MAX = 1024 * 1024;   // 1 Mo : au-delà, un GIF animé de logo est refusé (il serait re-téléchargé partout où le shop apparaît)

  function isGif(f){ return !!f && (f.type === 'image/gif' || /\.gif$/i.test(f.name || '')); }

  function decode(file){
    if(window.createImageBitmap) return createImageBitmap(file).catch(function(){ return viaImg(file); });
    return viaImg(file);
  }
  function viaImg(file){
    return new Promise(function(res, rej){
      var u = URL.createObjectURL(file), im = new Image();
      im.onload = function(){ URL.revokeObjectURL(u); res(im); };
      im.onerror = function(){ URL.revokeObjectURL(u); rej(new Error('decode')); };
      im.src = u;
    });
  }
  function blob(c, type, q){ return new Promise(function(r){ try{ c.toBlob(function(b){ r(b); }, type, q); }catch(e){ r(null); } }); }

  // encode un canvas : WebP si possible, sinon JPEG (ou PNG pour garder la transparence)
  async function encode(c, q, alpha){
    var b = await blob(c, 'image/webp', q);
    if(b && b.type === 'image/webp') return b;
    return alpha ? blob(c, 'image/png') : blob(c, 'image/jpeg', q);
  }
  function extOf(type){ return type === 'image/webp' ? 'webp' : type === 'image/png' ? 'png' : 'jpg'; }
  function rename(name, type){ return String(name || 'image').replace(/\.[^.]+$/, '') + '.' + extOf(type); }

  async function shrink(file, o){
    o = o || {};
    if(!file || isGif(file) || !/^image\//.test(file.type || 'image/')) return file;
    var max = o.max || 1600, q = o.q || .8, alpha = !!o.alpha;
    try{
      var im = await decode(file);
      var w0 = im.width || im.naturalWidth, h0 = im.height || im.naturalHeight;
      var k = Math.min(1, max / Math.max(w0, h0));
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w0 * k)); c.height = Math.max(1, Math.round(h0 * k));
      var g = c.getContext('2d');
      if(!alpha){ g.fillStyle = '#0d1210'; g.fillRect(0, 0, c.width, c.height); }
      g.imageSmoothingQuality = 'high';
      g.drawImage(im, 0, 0, c.width, c.height);
      if(im.close) try{ im.close(); }catch(e){}
      var b = await encode(c, q, alpha);
      if(!b || b.size >= file.size) return file;
      return new File([b], rename(file.name, b.type), { type:b.type });
    }catch(e){ return file; }
  }
  // canvas déjà prêt (recadrage) -> File
  async function fromCanvas(c, name, o){
    o = o || {};
    var b = await encode(c, o.q || .82, !!o.alpha);
    return b ? new File([b], rename(name, b.type), { type:b.type }) : null;
  }

  window.CUImg = { shrink:shrink, fromCanvas:fromCanvas, isGif:isGif, ext:extOf, GIF_MAX:GIF_MAX };
})();
