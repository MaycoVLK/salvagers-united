// Image d'aperçu de lien (1200 × 630) : /api/ogimg?job=<id> → la carte du job ; ?shop=<id> → la carte de la boutique ; sinon le visuel générique.
const L = require('./_lib.js');
const K = require('./_og/card.js');
const { logoOf } = require('./_og/logo.js');
const { weekCard } = require('./_pages/kit.js');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

module.exports = async (req, res) => {
  try {
    const id = String(req.query.job || '');
    let png = null;
    if (UUID.test(id)) {
      const rows = await L.q(`jobs?select=id,category,is_pirate,title,description,reward,system,location,slots,taken,status,starts_at,ships&id=eq.${id.toLowerCase()}`);
      if (rows[0]) png = await K.job(rows[0]);
    }
    const shop = String(req.query.shop || '').toLowerCase();
    if (!png && UUID.test(shop)) {
      const [s, a, b] = await Promise.all([L.q(`marketplace_shops?select=${L.SHOP_COLS}&id=eq.${shop}`),
        L.q(`marketplace_listings?select=id&seller_id=eq.${shop}&is_deleted=eq.false&limit=999`), L.q(`blueprints?select=id&seller_id=eq.${shop}&is_deleted=eq.false&limit=999`)]);
      if (s[0] && s[0].shop_name) png = await K.shop(Object.assign({}, s[0], { items: a.length, bps: b.length, logo: await logoOf(s[0].logo_url, L.SB_URL) }));
    }
    const kit = String(req.query.kit || '');
    if (!png && (kit === 'launch' || kit === 'launch-square')) png = await K.launch(kit === 'launch-square');   // annonce « refonte prête pour l'Alpha 5.0 »
    if (!png && (kit === 'wide' || kit === 'square')) png = await K.week(await weekCard(), kit === 'square');   // visuel hebdo du kit de diffusion
    if (!png) png = await K.cover();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=600, stale-while-revalidate=86400');
    res.status(200).send(png);
  } catch (e) {
    res.writeHead(302, { Location: '/og-cover.png?v=2' }); res.end();
  }
};
