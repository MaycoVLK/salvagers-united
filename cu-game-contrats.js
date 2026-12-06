/* Arcade · « Contrats » (tournée de livraison dans Stanton) — chargé à la demande par cu-arcade.js
   Jeu au tour par tour en HTML (lisible sur téléphone, aucun rendu en continu) :
   choisis des contrats, voyage d'une station à l'autre, gère carburant, soute et horaires. 06:00 → 22:00.
   Score = aUEC gagnés sur la journée (pénalités comprises). GrimHEX paie mieux… mais les pirates rôdent. */
(function(){
  'use strict';
  var TX = {
    fr:{ money:'aUEC', hour:'Heure', fuel:'Carburant', hold:'Soute', here:'Tu es à', offers:'Contrats disponibles ici', manifest:'À bord', empty:'Soute vide. Accepte un contrat pour charger.',
      accept:'Accepter', full:'Soute pleine', to:'vers', due:'avant', late:'en retard', pay:'paie', risk:'Risque pirate', express:'Express', go:'Destinations', goS:'Clique une station sur la carte ou ici.',
      travel:'Voyager', fuelS:'carbu.', noFuel:'Pas assez de carburant', refuel:'Faire le plein', refuelS:'{c} aUEC', tankFull:'Réservoir plein', endDay:'Finir la journée', ship:'C1 Spirit · 32 SCU',
      deliv:'Livré', delivLate:'Livré en retard (moitié du prix)', pirates:'Interdiction pirate ! Une cargaison à risque a été saisie.', arrive:'Arrivée à', noOffers:'Plus aucun contrat ici. Bouge !',
      day:'Fin de journée', earned:'Gains nets', delivered:'Contrats livrés', lateN:'Retards', unf:'Non livrés (caution perdue)', dist:'Distance parcourue', drop:'Abandonner', dropS:'caution {c}',
      hint:'Accepte 1 à 3 contrats, puis choisis ta destination sur la carte.', unit:'h' },
    en:{ money:'aUEC', hour:'Time', fuel:'Fuel', hold:'Hold', here:'You are at', offers:'Contracts available here', manifest:'On board', empty:'Empty hold. Accept a contract to load cargo.',
      accept:'Accept', full:'Hold full', to:'to', due:'by', late:'late', pay:'pays', risk:'Pirate risk', express:'Express', go:'Destinations', goS:'Click a station on the map or here.',
      travel:'Travel', fuelS:'fuel', noFuel:'Not enough fuel', refuel:'Refuel', refuelS:'{c} aUEC', tankFull:'Tank full', endDay:'End the day', ship:'C1 Spirit · 32 SCU',
      deliv:'Delivered', delivLate:'Delivered late (half pay)', pirates:'Pirate interdiction! A risky cargo was seized.', arrive:'Arrived at', noOffers:'No contracts left here. Move on!',
      day:'End of day', earned:'Net earnings', delivered:'Contracts delivered', lateN:'Late', unf:'Undelivered (deposit lost)', dist:'Distance flown', drop:'Drop', dropS:'deposit {c}',
      hint:'Accept 1 to 3 contracts, then pick your destination on the map.', unit:'h' }
  };
  // carte stylisée de Stanton (coordonnées 0..1000 × 0..600, soleil au centre)
  var NODES = [
    { id:'lor', n:'Lorville', p:'Hurston', x:395, y:345 }, { id:'eve', n:'Everus Harbor', p:'Hurston', x:350, y:300 },
    { id:'a18', n:'Area18', p:'ArcCorp', x:255, y:165 }, { id:'bai', n:'Baijini Point', p:'ArcCorp', x:205, y:120 },
    { id:'ori', n:'Orison', p:'Crusader', x:640, y:175 }, { id:'ser', n:'Seraphim Station', p:'Crusader', x:690, y:130 },
    { id:'gri', n:'GrimHEX', p:'Yela', x:735, y:225, risky:true },
    { id:'nbb', n:'New Babbage', p:'microTech', x:860, y:465 }, { id:'tre', n:'Port Tressler', p:'microTech', x:905, y:420 }
  ];
  var ORB = [{ r:[120, 70] }, { r:[205, 128] }, { r:[300, 175] }, { r:[410, 215] }];
  var START = 6, END = 22, CAP = 32, CASH = 5000, FUEL_PRICE = 30;
  function node(id){ for(var i = 0; i < NODES.length; i++) if(NODES[i].id === id) return NODES[i]; }
  function dist(a, b){ return Math.hypot(a.x - b.x, a.y - b.y); }
  function hrs(a, b){ return Math.round((.6 + dist(a, b) / 115) * 4) / 4; }
  function fuelOf(a, b){ return Math.max(3, Math.round(dist(a, b) / 11)); }
  function hm(h){ var H = Math.floor(h), M = Math.round((h - H) * 60); if(M === 60){ H++; M = 0; } return String(H).padStart(2, '0') + ':' + String(M).padStart(2, '0'); }

  (window.CUGames = window.CUGames || {}).contrats = function(api){
    var t = TX[api.lang] || TX.fr, root = api.layer, uid = 0;
    var S = { at:'lor', time:START, fuel:100, money:CASH, cargo:[], offers:{}, log:[], n:0, late:0, unf:0, km:0, trip:null, over:false, fresh:true };

    function makeOffers(here){
      var a = node(here), out = [], others = NODES.filter(function(n){ return n.id !== here; });
      for(var i = 0; i < 4; i++){
        var b = others[Math.floor(Math.random() * others.length)], scu = [2, 4, 4, 8, 8, 16][Math.floor(Math.random() * 6)];
        var risky = !!(a.risky || b.risky), exp = !risky && Math.random() < .25;
        var base = (900 + dist(a, b) * 9) * (scu / 4) * (.85 + Math.random() * .4) * (risky ? 1.7 : 1) * (exp ? 1.45 : 1);
        var due = S.time + hrs(a, b) * (exp ? 1.15 : 1.6) + (exp ? .5 : 1 + Math.random() * 4);
        out.push({ id:++uid, from:here, to:b.id, scu:scu, pay:Math.round(base / 50) * 50, due:Math.min(END, Math.round(due * 4) / 4), risky:risky, exp:exp });
      }
      return out;
    }
    function load(){ return S.cargo.reduce(function(s, c){ return s + c.scu; }, 0); }
    function say(txt, tone){ S.log.unshift({ t:txt, tone:tone || '' }); S.log = S.log.slice(0, 4); }

    function render(){
      var here = node(S.at), offers = S.offers[S.at] || [], used = load();
      var dests = NODES.filter(function(n){ return n.id !== S.at; });
      var mapH = '<div class="cg-map" role="group" aria-label="Stanton">' +
        '<svg viewBox="0 0 1000 600" aria-hidden="true" preserveAspectRatio="xMidYMid meet">' +
          ORB.map(function(o){ return '<ellipse cx="500" cy="300" rx="' + o.r[0] * 1.15 + '" ry="' + o.r[1] * 1.15 + '" class="cg-orb"/>'; }).join('') +
          '<circle cx="500" cy="300" r="10" class="cg-sun"/><circle cx="500" cy="300" r="26" class="cg-sun-h"/>' +
          S.cargo.map(function(c){ var b = node(c.to); return '<line x1="' + here.x + '" y1="' + here.y + '" x2="' + b.x + '" y2="' + b.y + '" class="cg-ln' + (c.risky ? ' is-risk' : '') + '"/>'; }).join('') +
        '</svg>' +
        NODES.map(function(n){
          var cnt = S.cargo.filter(function(c){ return c.to === n.id; }).length, isHere = n.id === S.at, f = fuelOf(here, n), h = hrs(here, n);
          var dis = !isHere && (f > S.fuel || S.time + h > END + .01);
          return '<button type="button" class="cg-node' + (n.x > 780 ? ' is-left' : '') + (isHere ? ' is-here' : '') + (n.risky ? ' is-risk' : '') + (cnt ? ' is-dest' : '') + '" data-cg="go" data-v="' + n.id + '" style="left:' + n.x / 10 + '%;top:' + n.y / 6 + '%"' + (isHere || dis || S.trip ? ' disabled' : '') +
            ' aria-label="' + n.n + (isHere ? '' : ' · ' + h + ' ' + t.unit + ' · ' + f + '% ' + t.fuelS) + '"><i></i><span>' + n.n + (cnt ? ' <b>' + cnt + '</b>' : '') + '</span></button>';
        }).join('') +
        '<i class="cg-ship" style="left:' + here.x / 10 + '%;top:' + here.y / 6 + '%"></i></div>';
      var offersH = offers.length ? offers.map(function(o){
          var b = node(o.to), fits = used + o.scu <= CAP;
          return '<li class="cg-of' + (o.risky ? ' is-risk' : '') + '"><div class="cg-of-m"><b>' + o.scu + ' SCU</b> ' + t.to + ' <strong>' + b.n + '</strong>' +
            '<small>' + t.due + ' ' + hm(o.due) + ' · ' + hrs(here, b) + ' ' + t.unit + (o.risky ? ' · <em class="r">' + t.risk + '</em>' : '') + (o.exp ? ' · <em class="x">' + t.express + '</em>' : '') + '</small></div>' +
            '<span class="cg-pay">' + fmt(o.pay) + '</span><button type="button" class="btn-secondary btn-sm" data-cg="take" data-v="' + o.id + '"' + (fits && !S.trip ? '' : ' disabled') + '>' + (fits ? t.accept : t.full) + '</button></li>';
        }).join('') : '<li class="cg-none">' + t.noOffers + '</li>';
      var manH = S.cargo.length ? S.cargo.map(function(c){ var b = node(c.to), late = S.time > c.due;
          return '<li class="cg-mf' + (late ? ' is-late' : '') + '"><span><b>' + c.scu + '</b> → ' + b.n + '</span><small>' + t.due + ' ' + hm(c.due) + (late ? ' · ' + t.late : '') + '</small><span class="cg-pay">' + fmt(c.pay) + '</span>' +
            '<button type="button" class="cg-x" data-cg="drop" data-v="' + c.id + '" title="' + t.drop + ' · ' + t.dropS.replace('{c}', fmt(Math.round(c.pay * .25))) + '" aria-label="' + t.drop + '">×</button></li>'; }).join('') : '<li class="cg-none">' + t.empty + '</li>';
      var refuelCost = Math.round((100 - S.fuel) * FUEL_PRICE);
      var goH = dests.map(function(n){ var f = fuelOf(here, n), h = hrs(here, n), cnt = S.cargo.filter(function(c){ return c.to === n.id; }).length, dis = f > S.fuel || S.time + h > END + .01;
        return '<button type="button" class="cg-go' + (cnt ? ' is-dest' : '') + (n.risky ? ' is-risk' : '') + '" data-cg="go" data-v="' + n.id + '"' + (dis || S.trip ? ' disabled' : '') + '><span>' + n.n + (cnt ? ' <b>' + cnt + '</b>' : '') + '</span><small>' + h + ' ' + t.unit + ' · ' + f + '%</small></button>'; }).join('');
      root.innerHTML = '<div class="cg">' +
        '<div class="cg-l">' + mapH + '<div class="cg-log" aria-live="polite">' + (S.log.length ? S.log.map(function(l){ return '<p class="' + l.tone + '">' + l.t + '</p>'; }).join('') : '<p class="muted">' + t.hint + '</p>') + '</div></div>' +
        '<div class="cg-r">' +
          '<div class="cg-here"><small>' + t.here + '</small><b>' + here.n + '</b><span>' + here.p + ' · ' + t.ship + '</span></div>' +
          '<div class="cg-bars"><div><small>' + t.fuel + '</small><i style="--p:' + S.fuel + '%" class="' + (S.fuel < 25 ? 'is-low' : '') + '"></i></div><div><small>' + t.hold + ' ' + used + '/' + CAP + '</small><i style="--p:' + used / CAP * 100 + '%"></i></div></div>' +
          '<section><h3>' + t.offers + '</h3><ul class="cg-list">' + offersH + '</ul></section>' +
          '<section><h3>' + t.manifest + '</h3><ul class="cg-list">' + manH + '</ul></section>' +
          '<section class="cg-dest"><h3>' + t.go + '</h3><p>' + t.goS + '</p><div class="cg-gos">' + goH + '</div></section>' +
          '<div class="cg-acts"><button type="button" class="btn-secondary btn-sm" data-cg="fuel"' + (S.fuel >= 100 || S.money < refuelCost || S.trip ? ' disabled' : '') + '>' + (S.fuel >= 100 ? t.tankFull : t.refuel + ' · ' + t.refuelS.replace('{c}', fmt(refuelCost))) + '</button>' +
            '<button type="button" class="btn-cancel btn-sm" data-cg="end"' + (S.trip ? ' disabled' : '') + '>' + t.endDay + '</button></div>' +
        '</div></div>';
      hud();
    }
    function hud(){
      var net = S.money - CASH;
      api.hud([{ k:t.money, v:(net >= 0 ? '+' : '−') + fmt(Math.abs(net)), tone:net > 0 ? 'ok' : net < 0 ? 'bad' : '' }, { k:t.hour, v:hm(S.time), tone:S.time > END - 2 ? 'bad' : '' },
        { k:t.fuel, v:Math.round(S.fuel) + ' %', tone:S.fuel < 25 ? 'bad' : '' }, { k:t.hold, v:load() + '/' + CAP }]);
    }
    function travel(to){
      var a = node(S.at), b = node(to); if(!b || S.trip || to === S.at) return;
      var f = fuelOf(a, b), h = hrs(a, b); if(f > S.fuel || S.time + h > END + .01) return;
      S.trip = { from:a, to:b, k:0, h:h, f:f }; api.sfx('jump');
      root.querySelectorAll('button').forEach(function(x){ x.disabled = true; });
      var sh = root.querySelector('.cg-ship'); if(sh) sh.classList.add('is-moving');
    }
    function arrive(){
      var tr = S.trip; S.trip = null;
      S.at = tr.to.id; S.time += tr.h; S.fuel -= tr.f; S.km += dist(tr.from, tr.to);
      S.log = []; say(t.arrive + ' <b>' + tr.to.n + '</b> · ' + hm(S.time));
      // interdiction sur une route à risque
      if((tr.from.risky || tr.to.risky) && Math.random() < .3){
        var risky = S.cargo.filter(function(c){ return c.risky; });
        if(risky.length){ var lost = risky[Math.floor(Math.random() * risky.length)]; S.cargo = S.cargo.filter(function(c){ return c !== lost; }); S.unf++; S.money -= Math.round(lost.pay * .25); say(t.pirates, 'bad'); api.sfx('hurt'); }
      }
      // livraisons
      S.cargo = S.cargo.filter(function(c){
        if(c.to !== S.at) return true;
        var late = S.time > c.due + .001, gain = late ? Math.round(c.pay / 2) : c.pay; S.money += gain; S.n++; if(late) S.late++;
        say((late ? t.delivLate : t.deliv) + ' · <b>+' + fmt(gain) + '</b> aUEC', late ? 'warn' : 'ok'); api.sfx(late ? 'drop' : 'score');
        return false;
      });
      if(!S.offers[S.at]) S.offers[S.at] = makeOffers(S.at);
      else S.offers[S.at] = S.offers[S.at].filter(function(o){ return o.due > S.time + hrs(node(S.at), node(o.to)) * .9; }).concat(makeOffers(S.at).slice(0, 2)).slice(0, 4);
      render();
      if(S.time >= END - .25) finish();
    }
    function finish(){
      if(S.over) return; S.over = true;
      S.cargo.forEach(function(c){ S.unf++; S.money -= Math.round(c.pay * .25); });
      var net = S.money - CASH;
      api.end(Math.max(0, net), [[t.earned, (net >= 0 ? '+' : '−') + fmt(Math.abs(net)) + ' aUEC'], [t.delivered, S.n], [t.lateN, S.late], [t.unf, S.unf]]);
    }
    function onClick(e){
      var b = e.target.closest('[data-cg]'); if(!b || b.disabled || S.over) return;
      var a = b.getAttribute('data-cg'), v = b.getAttribute('data-v');
      if(a === 'go'){ travel(v); return; }
      if(a === 'take'){ var list = S.offers[S.at] || [], o = list.filter(function(x){ return String(x.id) === v; })[0]; if(!o || load() + o.scu > CAP) return;
        S.offers[S.at] = list.filter(function(x){ return x !== o; }); S.cargo.push(o); api.sfx('buy'); render(); return; }
      if(a === 'drop'){ var c = S.cargo.filter(function(x){ return String(x.id) === v; })[0]; if(!c) return; S.cargo = S.cargo.filter(function(x){ return x !== c; }); S.money -= Math.round(c.pay * .25); S.unf++; api.sfx('drop'); render(); return; }
      if(a === 'fuel'){ var cost = Math.round((100 - S.fuel) * FUEL_PRICE); if(S.money < cost) return; S.money -= cost; S.fuel = 100; S.time += .25; api.sfx('tick'); render(); if(S.time >= END) finish(); return; }
      if(a === 'end'){ finish(); return; }
    }
    root.addEventListener('click', onClick);
    S.offers[S.at] = makeOffers(S.at);

    function update(dt){
      if(!S.trip) return;
      var tr = S.trip; tr.k = Math.min(1, tr.k + dt / (api.reduced ? .2 : Math.min(1.6, .6 + tr.h * .25)));
      var e = tr.k < .5 ? 2 * tr.k * tr.k : 1 - Math.pow(-2 * tr.k + 2, 2) / 2;
      var sh = root.querySelector('.cg-ship');
      if(sh){ sh.style.left = (tr.from.x + (tr.to.x - tr.from.x) * e) / 10 + '%'; sh.style.top = (tr.from.y + (tr.to.y - tr.from.y) * e) / 6 + '%'; }
      var hh = S.time + tr.h * e; api.hud([{ k:t.money, v:(S.money - CASH >= 0 ? '+' : '−') + fmt(Math.abs(S.money - CASH)) }, { k:t.hour, v:hm(hh) }, { k:t.fuel, v:Math.round(S.fuel - tr.f * e) + ' %' }, { k:t.hold, v:load() + '/' + CAP }]);
      if(tr.k >= 1) arrive();
    }
    function fmt(n){ return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
    return { dom:true, fps:30, start:render, update:update, draw:function(){}, destroy:function(){ root.removeEventListener('click', onClick); root.innerHTML = ''; } };
  };
})();
