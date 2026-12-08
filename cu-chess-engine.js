/* =====================================================================
   COURIERS UNITED · Échecs · règles (window.CUChessRules) — chargé à la demande par cu-chess.js
   Règles complètes : roque, prise en passant, promotion, échec, mat, pat, triple répétition, 50 coups, matériel insuffisant.
   Une partie = la liste de ses coups en notation UCI (« e2e4 », « e7e8q ») : c'est tout ce qui est stocké en base.
   Chaque client rejoue la liste depuis le début et vérifie que chaque coup est légal.
   Cases : 0 = a1 … 7 = h1, 8 = a2 … 63 = h8. Pièces : P N B R Q K (blancs), p n b r q k (noirs).
   ===================================================================== */
(function(){
  'use strict';
  var FILES = 'abcdefgh';
  var N8 = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  var K8 = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  var DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  function sqName(s){ return FILES[s & 7] + ((s >> 3) + 1); }
  function sqOf(n){ var f = FILES.indexOf(n[0]), r = +n[1] - 1; return f < 0 || r < 0 || r > 7 ? -1 : r * 8 + f; }
  function white(p){ return p && p === p.toUpperCase(); }
  function side(p){ return p ? (white(p) ? 'w' : 'b') : null; }
  function up(p){ return p ? p.toUpperCase() : null; }

  function Pos(){
    this.b = new Array(64).fill(null);
    var back = 'RNBQKBNR';
    for(var f = 0; f < 8; f++){ this.b[f] = back[f]; this.b[8 + f] = 'P'; this.b[48 + f] = 'p'; this.b[56 + f] = back[f].toLowerCase(); }
    this.turn = 'w'; this.cast = { K:1, Q:1, k:1, q:1 }; this.ep = -1; this.half = 0; this.full = 1;
    this.hist = []; this.reps = {}; this.reps[this.key()] = 1;
  }
  Pos.prototype.clone = function(){ var p = Object.create(Pos.prototype); p.b = this.b.slice(); p.turn = this.turn; p.cast = { K:this.cast.K, Q:this.cast.Q, k:this.cast.k, q:this.cast.q }; p.ep = this.ep; p.half = this.half; p.full = this.full; p.hist = this.hist.slice(); p.reps = Object.assign({}, this.reps); return p; };
  // clé de position (répétition) : pièces, trait, roques, prise en passant possible
  Pos.prototype.key = function(){ return this.fen().split(' ').slice(0, 4).join(' '); };
  Pos.prototype.fen = function(){
    var rows = [];
    for(var r = 7; r >= 0; r--){ var s = '', e = 0; for(var f = 0; f < 8; f++){ var p = this.b[r * 8 + f]; if(!p){ e++; continue; } if(e){ s += e; e = 0; } s += p; } if(e) s += e; rows.push(s); }
    var c = (this.cast.K ? 'K' : '') + (this.cast.Q ? 'Q' : '') + (this.cast.k ? 'k' : '') + (this.cast.q ? 'q' : '');
    // la case en passant n'est notée que si une prise est réellement possible (répétitions exactes)
    var ep = '-';
    if(this.ep >= 0){ var pw = this.turn === 'w' ? 'P' : 'p', dr = this.turn === 'w' ? -8 : 8, f0 = this.ep & 7;
      if((f0 > 0 && this.b[this.ep + dr - 1] === pw) || (f0 < 7 && this.b[this.ep + dr + 1] === pw)) ep = sqName(this.ep); }
    return rows.join('/') + ' ' + this.turn + ' ' + (c || '-') + ' ' + ep + ' ' + this.half + ' ' + this.full;
  };
  Pos.fromFen = function(fen){
    var p = new Pos(), a = fen.trim().split(/\s+/), rows = a[0].split('/');
    p.b.fill(null);
    for(var i = 0; i < 8; i++){ var r = 7 - i, f = 0; for(var k = 0; k < rows[i].length; k++){ var ch = rows[i][k]; if(/\d/.test(ch)) f += +ch; else { p.b[r * 8 + f] = ch; f++; } } }
    p.turn = a[1] || 'w'; var c = a[2] || '-'; p.cast = { K:c.indexOf('K') >= 0 ? 1 : 0, Q:c.indexOf('Q') >= 0 ? 1 : 0, k:c.indexOf('k') >= 0 ? 1 : 0, q:c.indexOf('q') >= 0 ? 1 : 0 };
    p.ep = a[3] && a[3] !== '-' ? sqOf(a[3]) : -1; p.half = +(a[4] || 0); p.full = +(a[5] || 1);
    p.hist = []; p.reps = {}; p.reps[p.key()] = 1; return p;
  };
  // la case s est-elle attaquée par le camp by ?
  Pos.prototype.attacked = function(s, by){
    var b = this.b, f = s & 7, r = s >> 3, W = by === 'w', i, d, ff, rr, p;
    var pr = W ? r - 1 : r + 1, pawn = W ? 'P' : 'p';
    if(pr >= 0 && pr < 8){ if(f > 0 && b[pr * 8 + f - 1] === pawn) return true; if(f < 7 && b[pr * 8 + f + 1] === pawn) return true; }
    for(i = 0; i < 8; i++){ ff = f + N8[i][0]; rr = r + N8[i][1]; if(ff >= 0 && ff < 8 && rr >= 0 && rr < 8){ p = b[rr * 8 + ff]; if(p && up(p) === 'N' && side(p) === by) return true; } }
    for(i = 0; i < 8; i++){ ff = f + K8[i][0]; rr = r + K8[i][1]; if(ff >= 0 && ff < 8 && rr >= 0 && rr < 8){ p = b[rr * 8 + ff]; if(p && up(p) === 'K' && side(p) === by) return true; } }
    for(i = 0; i < 4; i++){ d = DIAG[i]; ff = f + d[0]; rr = r + d[1];
      while(ff >= 0 && ff < 8 && rr >= 0 && rr < 8){ p = b[rr * 8 + ff]; if(p){ if(side(p) === by && (up(p) === 'B' || up(p) === 'Q')) return true; break; } ff += d[0]; rr += d[1]; } }
    for(i = 0; i < 4; i++){ d = ORTH[i]; ff = f + d[0]; rr = r + d[1];
      while(ff >= 0 && ff < 8 && rr >= 0 && rr < 8){ p = b[rr * 8 + ff]; if(p){ if(side(p) === by && (up(p) === 'R' || up(p) === 'Q')) return true; break; } ff += d[0]; rr += d[1]; } }
    return false;
  };
  Pos.prototype.king = function(c){ var k = c === 'w' ? 'K' : 'k'; for(var i = 0; i < 64; i++) if(this.b[i] === k) return i; return -1; };
  Pos.prototype.inCheck = function(c){ c = c || this.turn; var k = this.king(c); return k >= 0 && this.attacked(k, c === 'w' ? 'b' : 'w'); };
  // coups pseudo-légaux du camp au trait
  Pos.prototype.pseudo = function(){
    var b = this.b, me = this.turn, opp = me === 'w' ? 'b' : 'w', out = [], s, p, f, r, i, d, ff, rr, t, q;
    function add(from, to, flag){ var pc = b[from], cap = flag === 'ep' ? (me === 'w' ? 'p' : 'P') : b[to];
      if(up(pc) === 'P' && (to >> 3 === 7 || to >> 3 === 0)){ ['q', 'r', 'b', 'n'].forEach(function(pr){ out.push({ from:from, to:to, piece:pc, cap:cap, promo:pr, flag:flag }); }); }
      else out.push({ from:from, to:to, piece:pc, cap:cap, flag:flag }); }
    for(s = 0; s < 64; s++){
      p = b[s]; if(!p || side(p) !== me) continue;
      f = s & 7; r = s >> 3;
      switch(up(p)){
        case 'P':
          var dir = me === 'w' ? 1 : -1, start = me === 'w' ? 1 : 6, r1 = r + dir;
          if(r1 >= 0 && r1 < 8 && !b[r1 * 8 + f]){ add(s, r1 * 8 + f); if(r === start && !b[(r + 2 * dir) * 8 + f]) add(s, (r + 2 * dir) * 8 + f, 'dbl'); }
          for(i = -1; i <= 1; i += 2){ ff = f + i; if(ff < 0 || ff > 7 || r1 < 0 || r1 > 7) continue; t = r1 * 8 + ff;
            if(b[t] && side(b[t]) === opp) add(s, t); else if(t === this.ep) add(s, t, 'ep'); }
          break;
        case 'N': for(i = 0; i < 8; i++){ ff = f + N8[i][0]; rr = r + N8[i][1]; if(ff < 0 || ff > 7 || rr < 0 || rr > 7) continue; t = rr * 8 + ff; if(!b[t] || side(b[t]) === opp) add(s, t); } break;
        case 'K':
          for(i = 0; i < 8; i++){ ff = f + K8[i][0]; rr = r + K8[i][1]; if(ff < 0 || ff > 7 || rr < 0 || rr > 7) continue; t = rr * 8 + ff; if(!b[t] || side(b[t]) === opp) add(s, t); }
          var home = me === 'w' ? 4 : 60, K = me === 'w' ? 'K' : 'k', Q = me === 'w' ? 'Q' : 'q', R = me === 'w' ? 'R' : 'r';
          if(s === home && !this.attacked(home, opp)){
            if(this.cast[K] && b[home + 3] === R && !b[home + 1] && !b[home + 2] && !this.attacked(home + 1, opp) && !this.attacked(home + 2, opp)) add(s, home + 2, 'k');
            if(this.cast[Q] && b[home - 4] === R && !b[home - 1] && !b[home - 2] && !b[home - 3] && !this.attacked(home - 1, opp) && !this.attacked(home - 2, opp)) add(s, home - 2, 'q');
          }
          break;
        default:
          var dirs = up(p) === 'B' ? DIAG : up(p) === 'R' ? ORTH : DIAG.concat(ORTH);
          for(i = 0; i < dirs.length; i++){ d = dirs[i]; ff = f + d[0]; rr = r + d[1];
            while(ff >= 0 && ff < 8 && rr >= 0 && rr < 8){ t = rr * 8 + ff; q = b[t]; if(!q) add(s, t); else { if(side(q) === opp) add(s, t); break; } ff += d[0]; rr += d[1]; } }
      }
    }
    return out;
  };
  // applique un coup sans contrôle (interne)
  Pos.prototype._do = function(m){
    var b = this.b, me = this.turn, pc = b[m.from];
    b[m.to] = m.promo ? (me === 'w' ? m.promo.toUpperCase() : m.promo) : pc; b[m.from] = null;
    if(m.flag === 'ep') b[m.to + (me === 'w' ? -8 : 8)] = null;
    if(m.flag === 'k'){ b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = null; }
    if(m.flag === 'q'){ b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = null; }
    if(up(pc) === 'K'){ if(me === 'w'){ this.cast.K = 0; this.cast.Q = 0; } else { this.cast.k = 0; this.cast.q = 0; } }
    [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']].forEach(function(x){ if(m.from === x[0] || m.to === x[0]) this.cast[x[1]] = 0; }, this);
    this.ep = m.flag === 'dbl' ? (m.from + m.to) / 2 : -1;
    this.half = up(pc) === 'P' || m.cap ? 0 : this.half + 1;
    if(me === 'b') this.full++;
    this.turn = me === 'w' ? 'b' : 'w';
  };
  Pos.prototype.legal = function(){
    var me = this.turn, out = [], ps = this.pseudo();
    for(var i = 0; i < ps.length; i++){ var c = this.clone(); c._do(ps[i]); if(!c.inCheck(me)) out.push(ps[i]); }
    return out;
  };
  Pos.prototype.uci = function(m){ return sqName(m.from) + sqName(m.to) + (m.promo || ''); };
  Pos.prototype.find = function(uci){ var l = this.legal(); for(var i = 0; i < l.length; i++) if(this.uci(l[i]) === uci) return l[i]; return null; };
  // notation algébrique (Nf3, exd5, O-O, e8=Q+, Qxf7#) — à calculer AVANT de jouer le coup
  Pos.prototype.san = function(m){
    var pc = up(m.piece), s;
    if(m.flag === 'k') s = 'O-O'; else if(m.flag === 'q') s = 'O-O-O';
    else if(pc === 'P'){ s = (m.cap ? FILES[m.from & 7] + 'x' : '') + sqName(m.to) + (m.promo ? '=' + m.promo.toUpperCase() : ''); }
    else {
      var amb = this.legal().filter(function(o){ return o.to === m.to && o.from !== m.from && up(o.piece) === pc; }), dis = '';
      if(amb.length){ var sf = amb.some(function(o){ return (o.from & 7) === (m.from & 7); }), sr = amb.some(function(o){ return (o.from >> 3) === (m.from >> 3); });
        dis = !sf ? FILES[m.from & 7] : !sr ? String((m.from >> 3) + 1) : sqName(m.from); }
      s = pc + dis + (m.cap ? 'x' : '') + sqName(m.to);
    }
    var c = this.clone(); c._do(m);
    if(c.inCheck()) s += c.legal().length ? '+' : '#';
    return s;
  };
  // joue un coup légal ; renvoie l'objet coup enrichi (san) ou null
  Pos.prototype.play = function(m){
    if(typeof m === 'string') m = this.find(m); if(!m) return null;
    m.san = this.san(m); m.uci = this.uci(m); m.color = this.turn;
    this._do(m); this.hist.push(m);
    var k = this.key(); this.reps[k] = (this.reps[k] || 0) + 1;
    return m;
  };
  Pos.prototype.material = function(){ // matériel insuffisant pour mater
    var mins = [], others = 0;
    for(var s = 0; s < 64; s++){ var p = this.b[s]; if(!p || up(p) === 'K') continue; if(up(p) === 'B' || up(p) === 'N') mins.push({ p:up(p), c:((s & 7) + (s >> 3)) % 2 }); else others++; }
    if(others) return false;
    if(mins.length <= 1) return true;
    return mins.every(function(x){ return x.p === 'B' && x.c === mins[0].c; });   // que des fous de la même couleur de case
  };
  // fin de partie automatique : { result:'1-0' | '0-1' | '1/2', reason } ou null
  Pos.prototype.status = function(){
    var l = this.legal();
    if(!l.length) return this.inCheck() ? { result:this.turn === 'w' ? '0-1' : '1-0', reason:'mate' } : { result:'1/2', reason:'stalemate' };
    if(this.material()) return { result:'1/2', reason:'material' };
    if(this.reps[this.key()] >= 3) return { result:'1/2', reason:'repetition' };
    if(this.half >= 100) return { result:'1/2', reason:'fifty' };
    return null;
  };
  // rejoue une liste de coups UCI ; s'arrête au premier coup illégal (bad = son numéro)
  function replay(list){
    var p = new Pos(), bad = -1;
    for(var i = 0; i < list.length; i++){ if(!p.play(list[i])){ bad = i; break; } }
    return { pos:p, bad:bad };
  }
  function perft(p, d){ if(!d) return 1; var l = p.legal(), n = 0; if(d === 1) return l.length; for(var i = 0; i < l.length; i++){ var c = p.clone(); c._do(l[i]); n += perft(c, d - 1); } return n; }
  var api = { Pos:Pos, replay:replay, sqName:sqName, sqOf:sqOf, side:side, up:up, perft:perft, FILES:FILES };
  if(typeof module !== 'undefined' && module.exports) module.exports = api; else window.CUChessRules = api;
})();
