// Pages publiques « Where to sell X in Star Citizen » (référencement) :
//   /sell          → toutes les ressources, avec le meilleur prix de vente du moment
//   /sell/<slug>   → les meilleurs terminaux où vendre une ressource, par système
// Données : API publique de UEX Corp (prix relevés par la communauté), mises en cache 1 h par Vercel.
const L = require('../_lib.js');
const { uex, commodities } = require('../_uex.js');

const STOCK = ['', 'Empty', 'Very low', 'Low', 'Medium', 'High', 'Very high', 'Full'];
const SYSTEMS = ['Stanton', 'Pyro', 'Nyx'];
function ago(sec) {
  const s = Math.max(0, Date.now() / 1000 - sec);
  if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' min ago';
  if (s < 86400) return Math.round(s / 3600) + ' h ago';
  return Math.round(s / 86400) + ' d ago';
}
function placeOf(r) {
  return r.space_station_name || r.city_name || r.outpost_name || r.terminal_name || '';
}
function rows(prices) {
  const now = Date.now() / 1000;
  return prices
    .filter(r => +r.price_sell > 0 && !+r.terminal_is_player_owned && now - (+r.date_modified || 0) < 30 * 86400)
    .map(r => ({ t: r.terminal_name, place: placeOf(r), sys: r.star_system_name || '', where: [r.planet_name, r.moon_name].filter((v, i, a) => v && a.indexOf(v) === i).join(' · '),
      p: +r.price_sell, avg: +r.price_sell_avg_week || 0, st: +r.status_sell || 0, at: +r.date_modified || 0 }))
    .sort((a, b) => b.p - a.p);
}
const sysTag = s => s ? `<span class="sys" style="--s:${L.SYS[s] || 'var(--mint)'}">${L.esc(s)}</span>` : '';
const appLink = (medium, extra) => `/?utm_source=seo&amp;utm_medium=${medium}${extra || ''}`;

async function page(req, res, slug) {
  const list = await commodities();
  const c = list.find(x => x.slug === slug);
  if (!c) { res.writeHead(302, { Location: '/sell' }); res.end(); return; }
  let r = [];
  try { r = rows(await uex('commodities_prices?id_commodity=' + c.id, 8000)); } catch (e) { r = []; }
  const best = r[0];
  const bySys = SYSTEMS.map(s => [s, r.filter(x => x.sys === s)[0]]).filter(x => x[1]);
  const kin = list.filter(x => x.kind === c.kind && x.id !== c.id).slice(0, 18);
  const name = c.name, code = c.code ? ` (${c.code})` : '';
  const title = `Where to sell ${name} in Star Citizen — best prices${best ? ' · ' + L.fmtNum(best.p) + ' aUEC/SCU' : ''} | Couriers United`;
  const desc = best
    ? `Best place to sell ${name} right now: ${best.place} (${best.sys}) at ${L.fmtNum(best.p)} aUEC per SCU. Top ${Math.min(r.length, 15)} terminals across ${bySys.map(x => x[0]).join(', ')}, with stock levels, updated hourly from UEX community data.`
    : `Where to sell ${name} in Star Citizen: terminals, prices per SCU and stock, from UEX community data.`;
  const table = r.slice(0, 15).map((x, i) => `<tr><td>${i + 1}</td><td><b>${L.esc(x.place)}</b><br><span class="muted">${L.esc(x.where || x.t)}</span></td><td>${sysTag(x.sys)}</td><td>${L.esc(STOCK[x.st] || '—')}</td><td class="muted">${ago(x.at)}</td><td class="p">${L.fmtNum(x.p)}</td></tr>`).join('');
  const body = `
  <p class="crumbs"><a href="/">Couriers United</a> › <a href="/sell">Where to sell</a> › ${L.esc(name)}</p>
  <h1>Where to sell ${L.esc(name)}${L.esc(code)}</h1>
  <p class="lead">${best ? `Right now the best price for ${L.esc(name)} is <b>${L.fmtNum(best.p)} aUEC per SCU</b> at <b>${L.esc(best.place)}</b> (${L.esc(best.sys)}). ` : ''}Prices are reported by players on UEX Corp and refreshed every hour on this page. Low terminal stock means the terminal can buy more of your cargo.</p>
  ${bySys.length ? `<div class="stats">${bySys.map(([s, x]) => `<div class="stat"><span>Best in ${L.esc(s)}</span><b>${L.fmtNum(x.p)}</b><span>${L.esc(x.place)}</span></div>`).join('')}</div>` : ''}
  <div class="band"><div><b>Plan your sale from where you are</b><span>Tell the app your commodity, your crates and your location: it gives you 3 routes, the closest, the most profitable per minute and the one that takes the most, with travel time and estimated earnings.</span></div><a class="cta" href="${appLink('sell', '&amp;sell=' + c.id)}">PLAN MY ROUTE ▸</a></div>
  ${r.length ? `<h2>Best terminals to sell ${L.esc(name)}</h2><p class="h2s">Price per SCU, highest first. Only terminals reported in the last 30 days.</p>
  <div style="overflow-x:auto"><table class="tbl"><thead><tr><th>#</th><th>Terminal</th><th>System</th><th>Stock</th><th>Reported</th><th style="text-align:right">aUEC / SCU</th></tr></thead><tbody>${table}</tbody></table></div>`
    : `<p class="lead">No recent sell price has been reported for ${L.esc(name)}. Check again later, or open the app to plan a route.</p>`}
  <h2>Selling ${L.esc(name)}: quick tips</h2>
  <div class="steps">
    <div class="step"><b>Check the stock</b><span>A terminal that is nearly full pays less and may refuse part of your cargo. "Empty" or "Very low" stock is ideal for big loads.</span></div>
    <div class="step"><b>Count your travel time</b><span>A slightly lower price next door often beats the best price two jumps away. The app ranks routes by earnings per minute.</span></div>
    <div class="step"><b>Watch your crate sizes</b><span>Some terminals only take small crates. The app warns you when a terminal does not accept the crate size you carry.</span></div>
    <div class="step"><b>Need cover?</b><span>Hauling a valuable load into Pyro or Nyx? Post an escort job and get players to fly with you.</span></div>
  </div>
  ${kin.length ? `<h2>Other ${L.esc(c.kind || 'commodities')}</h2><div class="chips">${kin.map(k => `<a class="chip" href="/sell/${L.esc(k.slug)}">${L.esc(k.name)}</a>`).join('')}</div>` : ''}
  <p class="h2s" style="margin-top:32px">Price data: <a href="https://uexcorp.space/commodities/info/name/${L.esc(c.slug)}" rel="noopener">UEX Corp</a>, reported by the community. In-game prices change all the time: treat them as guidance.</p>`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Couriers United', item: L.SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Where to sell', item: L.SITE + '/sell' },
    { '@type': 'ListItem', position: 3, name: name, item: L.SITE + '/sell/' + c.slug } ] }];
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  res.status(200).send(L.layout({ title, desc, path: '/sell/' + c.slug, body, jsonld, noindex: !r.length }));
}

async function index(req, res) {
  const list = await commodities();
  const kinds = {};
  list.forEach(c => { const k = c.kind || 'Other'; (kinds[k] = kinds[k] || []).push(c); });
  const order = Object.keys(kinds).sort((a, b) => kinds[b].length - kinds[a].length);
  const body = `
  <p class="crumbs"><a href="/">Couriers United</a> › Where to sell</p>
  <h1>Where to sell in Star Citizen</h1>
  <p class="lead">Pick your commodity to see the best terminals to sell it right now, in Stanton, Pyro and Nyx: price per SCU, terminal stock and how recent the report is. Data from UEX Corp, refreshed every hour.</p>
  <div class="band"><div><b>Already loaded up?</b><span>Open the app, enter your commodity, your crates and where you are: you get the closest, the most profitable and the biggest-buyer routes in one click.</span></div><a class="cta" href="${appLink('sell')}">PLAN MY ROUTE ▸</a></div>
  ${order.map(k => `<h2>${L.esc(k)}</h2><div class="chips">${kinds[k].map(c => `<a class="chip" href="/sell/${L.esc(c.slug)}">${L.esc(c.name)}${c.code ? ` <em>${L.esc(c.code)}</em>` : ''}</a>`).join('')}</div>`).join('')}
  <p class="h2s" style="margin-top:32px">Price data: <a href="https://uexcorp.space" rel="noopener">UEX Corp</a>, reported by the community.</p>`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Couriers United', item: L.SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Where to sell', item: L.SITE + '/sell' } ] }];
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
  res.status(200).send(L.layout({ title: 'Where to sell commodities in Star Citizen — best prices by terminal | Couriers United', desc: `Best places to sell ${list.length} Star Citizen commodities (Quantainium, RMC, Laranite, Gold…) in Stanton, Pyro and Nyx, with prices per SCU and stock, updated hourly from UEX community data.`, path: '/sell', body, jsonld }));
}

module.exports = async (req, res) => {
  try {
    const slug = String(req.query.slug || '').toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (slug) await page(req, res, slug); else await index(req, res);
  } catch (e) {
    res.setHeader('Cache-Control', 'public, s-maxage=60');
    res.status(503).send('<!doctype html><meta charset="utf-8"><title>Couriers United</title><p>Price data is temporarily unavailable. <a href="/">Open Couriers United</a></p>');
  }
};
