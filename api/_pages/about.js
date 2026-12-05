// Page publique /about : présentation du site à partager (Spectrum, Reddit, Discord) et à référencer.
const L = require('../_lib.js');

module.exports = async (req, res) => {
  const [shops, jobs] = await Promise.all([
    L.q('marketplace_shops?select=id&limit=1000'),
    L.q('jobs?select=id&status=in.(open,full)&limit=500')
  ]);
  const feat = (t, d, href, cta) => `<div class="step"><b>${t}</b><span>${d}</span>${href ? `<br><a href="${href}">${cta} ▸</a>` : ''}</div>`;
  const body = `
  <p class="crumbs"><a href="/">Couriers United</a> › About</p>
  <h1>Couriers United: the Star Citizen player network</h1>
  <p class="lead">A free community hub where Star Citizen players trade, deliver, hire and fly together across Stanton, Pyro and Nyx. Shops, couriers, escorts, crews and events, all run by players, with prices in aUEC only.</p>
  <div class="stats"><div class="stat"><b>${shops.length}</b><span>player shops</span></div><div class="stat"><b>${jobs.length}</b><span>open jobs &amp; events</span></div><div class="stat"><b>3</b><span>systems covered</span></div></div>
  <div class="ctas"><a class="cta" href="/?utm_source=about&amp;utm_medium=hero">OPEN THE APP ▸</a><a class="cta ghost" href="/marketplace">BROWSE THE MARKET</a></div>
  <h2>What you can do</h2>
  <div class="steps">
    ${feat('Player marketplace', 'Open your own shop for free, list crafted gear, blueprints and rare items, and chat with buyers.', '/marketplace', 'Marketplace')}
    ${feat('Deliveries', 'Order from a shop or a player and get it delivered by a vetted courier, anywhere in the verse.', '/?utm_source=about&amp;utm_medium=deliveries', 'Order')}
    ${feat('Jobs &amp; events', 'Post or take escorts, bounties, crew seats, taxi, mining and salvage ops, and community events with ships to fill.', '/jobs', 'Job board')}
    ${feat('Where to sell?', 'Enter your commodity, your crates and where you are: get the closest, most profitable and biggest-buyer routes.', '/sell', 'Sell prices')}
    ${feat('In-game overlay', 'A Windows overlay that stays on top of the game: messages, jobs and your active sell route without alt-tabbing.', '/?utm_source=about&amp;utm_medium=overlay', 'Get the overlay')}
    ${feat('Discord alerts', 'New jobs and events are posted to Discord, with a weekly recap of the best new shops and items.', '', '')}
  </div>
  <h2>How it works</h2>
  <div class="steps">
    ${feat('1. Sign in with Discord', 'No password to create. Your in-game handle is shown to the players you deal with.', '', '')}
    ${feat('2. Find or post', 'Browse shops, jobs and events, or post your own in a minute.', '', '')}
    ${feat('3. Meet in game', 'Chat in the app, meet at the location, and confirm when it is done. Reputation and ranks build over time.', '', '')}
  </div>
  <h2>FAQ</h2>
  <div class="faq">
    <details><summary>Is it free?</summary><p>Yes. Shops, jobs, events and the overlay are free. Deliveries include a courier fee shown before you confirm.</p></details>
    <details><summary>Is real money involved?</summary><p>No. Everything is priced in aUEC, the in-game currency. Selling items for real money is against the Star Citizen terms and not allowed here.</p></details>
    <details><summary>Where do sell prices come from?</summary><p>From UEX Corp, where players report terminal prices. Couriers United adds travel time, stock and crate sizes to pick the best route.</p></details>
    <details><summary>Is this an official CIG site?</summary><p>No. Couriers United is an unofficial fan project, not affiliated with Cloud Imperium Games.</p></details>
  </div>
  <div class="band"><div><b>Join the network</b><span>Open a shop, take your first job, or just find where to sell your next load.</span></div><a class="cta" href="/?utm_source=about&amp;utm_medium=band">START ▸</a></div>`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'WebSite', name: 'Couriers United', url: L.SITE + '/', description: 'Star Citizen player marketplace, deliveries, jobs, crews and events.' },
    { '@context': 'https://schema.org', '@type': 'Organization', name: 'Couriers United', url: L.SITE + '/', logo: L.SITE + '/cu-logo.png' }];
  L.send(res, L.layout({ title: 'About Couriers United — Star Citizen player marketplace, deliveries, jobs & events', desc: 'Couriers United is a free Star Citizen community hub: player shops, deliveries by couriers, jobs and events, crews, sell-price routes and an in-game overlay. aUEC only.', path: '/about', body, jsonld }));
};
