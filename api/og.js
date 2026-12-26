// Lien partagé vers un job (/?job=<id>, rewrite vercel.json) : même page que le site, mais avec un aperçu
// (titre, description, image) propre à ce job pour Discord, X, WhatsApp… Les joueurs reçoivent la page normale.
const L = require('./_lib.js');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CAT = { event: 'Event', bounty: 'Bounty', crew: 'Crew', taxi: 'Taxi', escort: 'Escort', cargo: 'Supply', mining: 'Mining', salvage: 'Salvage', rescue: 'Rescue', other: 'Job' };
const num = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

function setMeta(html, attr, key, value) {
  const re = new RegExp(`<meta ${attr}="${key.replace(/[:.]/g, '\\$&')}" content="[^"]*">`);
  const tag = `<meta ${attr}="${key}" content="${L.esc(value)}">`;
  // fonction et non texte : un titre contenant « $' » ou « $` » recopierait sinon des morceaux de page (injection)
  return re.test(html) ? html.replace(re, () => tag) : html.replace('</head>', () => tag + '\n</head>');
}

module.exports = async (req, res) => {
  const id = String(req.query.job || '').toLowerCase();
  let html;
  try {
    const r = await fetch(`https://${req.headers.host}/index.html`, { cache: 'no-store' });
    if (!r.ok) throw new Error('index ' + r.status);   // ne jamais mettre en cache une page d'erreur
    html = await r.text();
  } catch (e) { res.writeHead(302, { Location: '/' }); res.end(); return; }
  try {
    const rows = UUID.test(id) ? await L.q(`jobs?select=id,category,is_pirate,title,description,reward,system,location,slots,taken,status,starts_at,ships&id=eq.${id}`) : [];
    const j = rows[0];
    if (j) {
      let tk = +j.taken || 0, sl = +j.slots || 1;
      if (Array.isArray(j.ships) && j.ships.length) { tk = 0; sl = 0; j.ships.forEach(s => { tk += +s.taken || 0; sl += +s.slots || 0; }); }
      const bits = [CAT[j.category] || 'Job', j.system && j.system !== 'Any' ? j.system : null, j.location || null].filter(Boolean).join(' · ');
      const reward = j.reward > 0 ? `${num(j.reward)} aUEC reward` : null;
      const state = j.status === 'open' ? `${tk}/${sl} slots taken` : j.status === 'full' ? 'Full' : j.status === 'completed' ? 'Completed' : 'Closed';
      const desc = [bits, [reward, state].filter(Boolean).join(' · ')].join(' — ') + (j.description ? '. ' + String(j.description).replace(/\s+/g, ' ').slice(0, 140) : '') + ' · Couriers United, the Star Citizen player network.';
      const title = `${j.is_pirate ? '☠ ' : ''}${j.title} · ${CAT[j.category] || 'Job'} on Couriers United`;
      const url = `${L.SITE}/?job=${j.id}`, img = `${L.SITE}/api/ogimg?job=${j.id}&v=2${encodeURIComponent(String(j.status) + tk)}`;
      html = setMeta(html, 'property', 'og:title', title);
      html = setMeta(html, 'property', 'og:description', desc);
      html = setMeta(html, 'property', 'og:url', url);
      html = setMeta(html, 'property', 'og:image', img);
      html = setMeta(html, 'property', 'og:image:alt', title);
      html = setMeta(html, 'name', 'twitter:title', title);
      html = setMeta(html, 'name', 'twitter:description', desc);
      html = setMeta(html, 'name', 'twitter:image', img);
      html = html.replace(/<meta name="theme-color" content="[^"]*">/, '<meta name="theme-color" content="#ffa43a">');
    }
  } catch (e) { /* aperçu générique */ }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
  res.status(200).send(html);
};
