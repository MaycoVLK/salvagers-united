// Pages publiques regroupées dans UNE fonction Vercel (le plan gratuit limite le nombre de fonctions) :
//   /sell, /sell/<slug> · /jobs, /job/<slug> · /feeds/<f>.xml · /about · /kit   (rewrites dans vercel.json)
const PAGES = {
  sell: require('./_pages/sell.js'),
  jobs: require('./_pages/jobs.js'),
  feed: require('./_pages/feed.js'),
  about: require('./_pages/about.js'),
  kit: require('./_pages/kit.js')
};
module.exports = async (req, res) => {
  const page = PAGES[String(req.query.p || '')];
  if (!page) { res.writeHead(302, { Location: '/' }); res.end(); return; }
  return page(req, res);
};
