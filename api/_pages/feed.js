// Flux RSS publics (n'importe quel lecteur RSS, le bot Discord MonitoRSS, des agrégateurs… peuvent les suivre) :
//   /feeds/jobs.xml    → nouveaux jobs et events
//   /feeds/market.xml  → nouvelles annonces et blueprints du marché
const L = require('../_lib.js');
const { jobUrl } = require('./jobs.js');
const CAT = { event: 'Event', bounty: 'Bounty', crew: 'Crew', taxi: 'Taxi', escort: 'Escort', cargo: 'Supply run', mining: 'Mining', salvage: 'Salvage', other: 'Job' };
const x = s => L.esc(s).replace(/&#39;/g, "'");
const date = iso => new Date(iso || Date.now()).toUTCString();

function rss(title, link, desc, self, items) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${x(title)}</title><link>${x(link)}</link><description>${x(desc)}</description><language>en</language>
<atom:link href="${x(self)}" rel="self" type="application/rss+xml"/>
<image><url>${L.SITE}/cu-logo.png</url><title>${x(title)}</title><link>${x(link)}</link></image>
${items.map(i => `<item><title>${x(i.title)}</title><link>${x(i.link)}</link><guid isPermaLink="false">${x(i.guid)}</guid><pubDate>${date(i.at)}</pubDate><description>${x(i.desc)}</description>${i.img ? `<enclosure url="${x(i.img)}" type="image/png" length="0"/>` : ''}</item>`).join('\n')}
</channel></rss>`;
}

module.exports = async (req, res) => {
  const f = String(req.query.f || 'jobs').replace(/\.xml$/, '');
  let xml;
  if (f === 'market') {
    const [listings, bps, shops] = await Promise.all([
      L.q(`marketplace_listings?select=id,item_name,price,seller_id,created_at,description&is_deleted=eq.false&order=created_at.desc&limit=40`),
      L.q(`blueprints?select=id,item_name,price_turnkey,price_client_mats,seller_id,created_at,description&is_deleted=eq.false&order=created_at.desc&limit=40`),
      L.q('marketplace_shops?select=id,shop_name&limit=1000')
    ]);
    const by = {}; shops.forEach(s => { by[s.id] = s; });
    const items = [...listings.map(l => ({ ...l, bp: 0 })), ...bps.map(b => ({ ...b, bp: 1 }))]
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, 50)
      .map(it => {
        const shop = by[it.seller_id], price = it.bp ? (it.price_turnkey || it.price_client_mats) : it.price;
        return { title: `${it.bp ? 'Blueprint · ' : ''}${it.item_name}${price ? ' — ' + L.fmt(price) : ''}`, link: L.SITE + L.itemUrl(it.item_name), guid: (it.bp ? 'bp-' : 'l-') + it.id, at: it.created_at,
          desc: `${it.bp ? 'Crafted to order' : 'For sale'}${shop && shop.shop_name ? ' by ' + shop.shop_name : ''} on Couriers United.${it.description ? ' ' + String(it.description).slice(0, 200) : ''}` };
      });
    xml = rss('Couriers United — new on the marketplace', L.SITE + '/marketplace', 'New items and blueprints for sale by Star Citizen players.', L.SITE + '/feeds/market.xml', items);
  } else {
    const jobs = await L.q('jobs?select=id,category,is_pirate,title,description,reward,system,location,slots,taken,status,starts_at,created_at&status=in.(open,full)&order=created_at.desc&limit=50');
    const items = jobs.map(j => ({ title: `[${CAT[j.category] || 'Job'}${j.is_pirate ? ' · Pirate' : ''}] ${j.title}`, link: L.SITE + jobUrl(j), guid: 'job-' + j.id, at: j.created_at, img: `${L.SITE}/api/ogimg?job=${j.id}&v=2`,
      desc: [j.system && j.system !== 'Any' ? j.system : 'Any system', j.location, j.reward > 0 ? L.fmt(j.reward) + ' reward' : null, j.starts_at ? 'starts ' + new Date(j.starts_at).toUTCString() : null, `${+j.taken || 0}/${+j.slots || 1} slots`].filter(Boolean).join(' · ') + (j.description ? ' — ' + String(j.description).slice(0, 240) : '') }));
    xml = rss('Couriers United — jobs & events', L.SITE + '/jobs', 'New contracts and events posted by Star Citizen players: escorts, bounties, crews, mining, salvage.', L.SITE + '/feeds/jobs.xml', items);
  }
  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  res.status(200).send(xml);
};
