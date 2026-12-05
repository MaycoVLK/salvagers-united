// Kit de diffusion hebdo : textes prêts à coller sur Spectrum, Reddit et Discord / X, générés avec les chiffres de la semaine.
// Spectrum et Reddit interdisent la publication par robot : on prépare, un humain publie. Page non indexée.
const L = require('../_lib.js');
const { jobUrl } = require('./jobs.js');
const CAT = { event: 'Event', bounty: 'Bounty', crew: 'Crew', taxi: 'Taxi', escort: 'Escort', cargo: 'Supply run', mining: 'Mining', salvage: 'Salvage', other: 'Job' };

async function weekData() {
  const since = new Date(Date.now() - 7 * 86400000).toISOString();
  const [listings, bps, shops, newShops, jobs] = await Promise.all([
    L.q(`marketplace_listings?select=item_name,seller_id&is_deleted=eq.false&created_at=gte.${since}&limit=500`),
    L.q(`blueprints?select=item_name,seller_id&is_deleted=eq.false&created_at=gte.${since}&limit=500`),
    L.q('marketplace_shops?select=id,shop_name&limit=1000'),
    L.q(`marketplace_shops?select=id,shop_name&created_at=gte.${since}&limit=50`),
    L.q('jobs?select=id,category,title,reward,system,starts_at,status,slots,taken&status=eq.open&order=created_at.desc&limit=60')
  ]);
  const by = {}; shops.forEach(s => { by[s.id] = s; });
  const per = {}; [...listings, ...bps].forEach(x => { per[x.seller_id] = (per[x.seller_id] || 0) + 1; });
  const topShops = Object.entries(per).sort((a, b) => b[1] - a[1]).map(([id, n]) => by[id] && by[id].shop_name ? [by[id], n] : null).filter(Boolean).slice(0, 3);
  const now = Date.now();
  const events = jobs.filter(j => j.category === 'event' && j.starts_at && new Date(j.starts_at).getTime() > now).sort((a, b) => a.starts_at.localeCompare(b.starts_at)).slice(0, 3);
  const open = jobs.filter(j => j.category !== 'event').slice(0, 4);
  return { listings, bps, newShops, topShops, jobs, events, open };
}
// étiquette « WEEK 49 · 2026 » (semaine ISO)
function weekLabel() {
  const d = new Date(); const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day);
  const w = Math.ceil(((t - new Date(Date.UTC(t.getUTCFullYear(), 0, 1))) / 864e5 + 1) / 7);
  return `WEEK ${w} · ${t.getUTCFullYear()}`;
}
// données du visuel hebdo (api/ogimg.js?kit=wide|square)
async function weekCard() {
  const w = await weekData();
  const when = iso => { const d = new Date(iso); return d.toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', timeZone: 'UTC' }).toUpperCase() + ' ' + d.toISOString().slice(11, 16) + ' UTC'; };
  return { week: weekLabel(), items: w.listings.length + w.bps.length, shops: w.newShops.length, jobs: w.jobs.length,
    events_n: w.jobs.filter(j => j.category === 'event').length,
    events: w.events.map(e => ({ title: e.title, when: when(e.starts_at), system: e.system })),
    top: w.topShops.map(([s, n]) => ({ name: s.shop_name, n })) };
}

module.exports = async (req, res) => {
  const { listings, bps, newShops, topShops, jobs, events, open } = await weekData();
  const U = (p, src) => `${L.SITE}${p}${p.includes('?') ? '&' : '?'}utm_source=${src}&utm_medium=weekly`;
  const d = j => j.starts_at ? new Date(j.starts_at).toUTCString().slice(0, 22) + ' UTC' : '';
  const items = listings.length + bps.length;

  const lines = (src) => [
    `**This week on Couriers United** (free Star Citizen player hub, aUEC only)`,
    ``,
    `- ${items} new items & blueprints in player shops${newShops.length ? `, ${newShops.length} new shop${newShops.length > 1 ? 's' : ''}` : ''}`,
    ...(topShops.length ? [`- Most active shops: ${topShops.map(([s, n]) => `[${s.shop_name}](${U(L.shopUrl(s), src)}) (${n})`).join(', ')}`] : []),
    `- ${jobs.length} open jobs & events right now`,
    ...(events.length ? [``, `**Upcoming events**`, ...events.map(j => `- [${j.title}](${U(jobUrl(j), src)}) — ${d(j)}${j.system && j.system !== 'Any' ? ', ' + j.system : ''} (${j.taken || 0}/${j.slots || 1} seats)`)] : []),
    ...(open.length ? [``, `**Open jobs**`, ...open.map(j => `- [${CAT[j.category] || 'Job'}] [${j.title}](${U(jobUrl(j), src)})${j.reward > 0 ? ' — ' + L.fmt(j.reward) : ''}`)] : []),
    ``,
    `Loaded up and not sure where to sell? Best terminals for every commodity, updated hourly: ${U('/sell', src)}`,
    `Shops, deliveries, jobs, crews and an in-game overlay: ${U('/about', src)}`
  ].join('\n');
  const spectrum = lines('spectrum');
  const reddit = lines('reddit');
  const short = `Couriers United this week: ${items} new items in player shops, ${jobs.length} open jobs & events${events.length ? ` (next: ${events[0].title})` : ''}. Free Star Citizen player hub, aUEC only → ${U('/jobs', 'social')}`;
  const titleR = `Couriers United weekly: ${items} new items, ${jobs.length} open jobs & events${events.length ? ', ' + events.length + ' upcoming event' + (events.length > 1 ? 's' : '') : ''}`;
  const box = (id, label, text, help) => `<section style="margin-top:28px"><h2 style="margin-top:0">${label}</h2><p class="h2s">${help}</p>
    <textarea id="${id}" readonly style="width:100%;min-height:${Math.min(560, 70 + text.split('\n').length * 34)}px;background:#020303;color:var(--text);border:1px solid var(--line);padding:12px;font:13px/1.5 ui-monospace,monospace">${L.esc(text)}</textarea>
    <button class="cta" type="button" onclick="var t=document.getElementById('${id}');t.select();navigator.clipboard&&navigator.clipboard.writeText(t.value);this.textContent='COPIÉ ✓'">COPIER</button></section>`;
  // ANNONCE DE LANCEMENT : la refonte du site, prête pour l'Alpha 5.0 (à poster tant que les chiffres hebdo sont modestes)
  const launch = (src) => [
    `**Couriers United has been fully rebuilt, just in time for Alpha 5.0**`,
    ``,
    `Couriers United is a free, player-run hub for Star Citizen: trade, deliver, hire and fly together across Stanton, Pyro and Nyx. aUEC only, sign in with Discord.`,
    ``,
    `We spent the last weeks rebuilding everything from scratch, and the players who tested it have been giving great feedback. Here is what is new:`,
    ``,
    `- **Where to sell?** Enter your commodity, your crates and where you are: get the closest, the most profitable and the biggest-buyer terminals, with travel time and earnings. Prices for every commodity: ${U('/sell', src)}`,
    `- **Jobs & events**: post or take escorts, bounties, crew seats, mining and salvage ops, or full events with ships and seats to fill. Shared on Discord automatically: ${U('/jobs', src)}`,
    `- **In-game overlay** (Windows): messages, jobs, market and your active sell route on top of the game, no alt-tab.`,
    `- **Player shops & deliveries**: open your shop for free, sell gear and blueprints, and get orders delivered by vetted couriers: ${U('/marketplace', src)}`,
    `- **Crew finder, careers and ranks**: show you are available, get pinged for crews, and build your reputation.`,
    `- **A brand new interface**, with a guided tour to get started in a minute.`,
    ``,
    `It is ready for the 5.0 rush. If you try it, tell us what you think, we read everything.`,
    ``,
    `${U('/about', src)}`
  ].join('\n');
  const launchSpec = launch('spectrum'), launchRed = launch('reddit');
  const launchTitle = 'Couriers United: our Star Citizen player hub is fully rebuilt and ready for Alpha 5.0 (shops, deliveries, jobs & events, where to sell, in-game overlay)';
  const launchShort = `Couriers United is fully rebuilt for Alpha 5.0: where-to-sell routes, jobs & events, player shops, deliveries and an in-game overlay. Free, aUEC only → ${U('/about', 'social')}`;
  const stamp = new Date().toISOString().slice(0, 13);   // l'image change au plus une fois par heure (cache)
  const body = `
  <p class="crumbs"><a href="/">Couriers United</a> › Kit de diffusion</p>
  <h1>Kit de diffusion</h1>
  <p class="lead">Textes et visuels prêts à coller. Spectrum et Reddit interdisent la publication par robot : c'est à toi de les poster. Les liens sont tracés (utm) pour voir d'où viennent les visites.</p>
  <h2>Annonce : la refonte, prête pour l'Alpha 5.0</h2>
  <p class="h2s">À utiliser maintenant : on met en avant les nouveautés plutôt que des chiffres encore modestes. Si tu cites des retours de joueurs, utilise de vraies phrases, avec leur accord.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;align-items:start"><figure style="margin:0"><img src="/api/ogimg?kit=launch" alt="Rebuilt for Alpha 5.0, wide" width="1200" height="630" style="width:100%;height:auto;border:1px solid var(--line)"><figcaption class="ctas" style="margin-top:8px"><a class="cta" href="/api/ogimg?kit=launch" download="couriers-united-5-0-wide.png">TÉLÉCHARGER · 1200×630</a></figcaption></figure><figure style="margin:0"><img src="/api/ogimg?kit=launch-square" alt="Rebuilt for Alpha 5.0, square" width="1080" height="1080" style="width:100%;height:auto;border:1px solid var(--line)"><figcaption class="ctas" style="margin-top:8px"><a class="cta" href="/api/ogimg?kit=launch-square" download="couriers-united-5-0-square.png">TÉLÉCHARGER · 1080×1080</a></figcaption></figure></div>
  ${box('lSpec', 'Spectrum', launchSpec, 'À poster dans le canal de ton org et dans les forums communautaires adaptés. Spectrum accepte ce format (gras, listes, liens).')}
  ${box('lRedT', 'Reddit · titre', launchTitle, 'Sur r/starcitizen, l\'autopromotion est limitée : poste-le comme outil communautaire (flair adapté), une seule fois, et réponds aux commentaires. Pour le marché, r/Starcitizen_trades.')}
  ${box('lRed', 'Reddit · texte', launchRed, 'Colle-le en mode Markdown.')}
  ${box('lShort', 'Discord / X · court', launchShort, 'Pour une annonce rapide dans d\'autres serveurs Discord (avec l\'accord des admins) ou sur X.')}
  <details style="margin-top:48px;border-top:1px solid var(--line);padding-top:16px"><summary style="cursor:pointer;font-family:var(--f-legacy);font-size:28px;color:var(--text)">Récap hebdo (avec les chiffres, pour plus tard)</summary>
  <p class="h2s" style="margin-top:12px">Généré avec les chiffres des 7 derniers jours. À utiliser quand l'activité donnera envie.</p>
  <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:16px;align-items:start"><figure style="margin:0"><img loading="lazy" src="/api/ogimg?kit=wide&amp;v=${stamp}" alt="Weekly report, wide" width="1200" height="630" style="width:100%;height:auto;border:1px solid var(--line)"><figcaption class="ctas" style="margin-top:8px"><a class="cta" href="/api/ogimg?kit=wide&amp;v=${stamp}" download="couriers-united-weekly-wide.png">TÉLÉCHARGER · 1200×630</a></figcaption></figure><figure style="margin:0"><img loading="lazy" src="/api/ogimg?kit=square&amp;v=${stamp}" alt="Weekly report, square" width="1080" height="1080" style="width:100%;height:auto;border:1px solid var(--line)"><figcaption class="ctas" style="margin-top:8px"><a class="cta" href="/api/ogimg?kit=square&amp;v=${stamp}" download="couriers-united-weekly-square.png">TÉLÉCHARGER · 1080×1080</a></figcaption></figure><figure style="margin:0"><img loading="lazy" src="/og-cover.png" alt="Couriers United" width="1200" height="630" style="width:100%;height:auto;border:1px solid var(--line)"><figcaption class="ctas" style="margin-top:8px"><a class="cta ghost" href="/og-cover.png" download="couriers-united.png">VISUEL GÉNÉRAL</a></figcaption></figure></div>
  ${box('kSpec', 'Spectrum', spectrum, 'À poster dans le canal de ton org ou dans les forums communautaires adaptés.')}
  ${box('kRedT', 'Reddit · titre', titleR, 'Pour le marché, r/Starcitizen_trades.')}
  ${box('kRed', 'Reddit · texte', reddit, 'Colle-le en mode Markdown.')}
  ${box('kShort', 'Discord / X · court', short, 'Annonce rapide.')}
  </details>`;
  let html = L.layout({ title: 'Kit de diffusion · Couriers United', desc: 'Textes et visuels prêts à coller.', path: '/kit', body, noindex: true });
  html = html.replace('<html lang="en">', '<html lang="fr">');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).send(html);
};

module.exports.weekCard = weekCard;
