// Image d'aperçu de lien (1200 × 630) : /api/ogimg?job=<id> → la carte du job ; sinon le visuel générique.
const L = require('./_lib.js');
const K = require('./_og/card.js');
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
    const kit = String(req.query.kit || '');
    if (!png && (kit === 'launch' || kit === 'launch-square')) png = await K.launch(kit === 'launch-square');   // annonce « refonte prête pour l'Alpha 5.0 »
    if (!png && (kit === 'wide' || kit === 'square')) png = await K.week(await weekCard(), kit === 'square');   // visuel hebdo du kit de diffusion
    if (!png) png = await K.cover();
    res.setHeader('Content-Type', 'image/png');
    res.setHeader('Cache-Control', 'public, max-age=600, s-maxage=600, stale-while-revalidate=86400');
    res.status(200).send(png);
  } catch (e) {
    res.writeHead(302, { Location: '/og-cover.png' }); res.end();
  }
};
