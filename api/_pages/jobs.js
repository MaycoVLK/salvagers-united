// Pages publiques des jobs et events (référencement + partage) :
//   /jobs               → tableau des jobs ouverts et des events à venir
//   /job/<titre>--<id>  → la fiche d'un job / event (aperçu de lien = /api/ogimg?job=<id>)
// Les jobs sont déjà publics dans le site (lecture anonyme) ; on n'affiche pas qui les a publiés.
const L = require('../_lib.js');

const COLS = 'id,category,is_pirate,title,description,reward,system,location,slots,taken,status,starts_at,ships,created_at,updated_at';
const CAT = { event: 'Event', bounty: 'Bounty', crew: 'Crew', taxi: 'Taxi', escort: 'Escort', cargo: 'Supply run', mining: 'Mining', salvage: 'Salvage', other: 'Job' };
const UUID = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;
const jobUrl = j => `/job/${L.slugify(j.title) || 'job'}--${j.id}`;
function slots(j) {
  if (Array.isArray(j.ships) && j.ships.length) { let a = 0, b = 0; j.ships.forEach(s => { a += +s.taken || 0; b += +s.slots || 0; }); return [a, b]; }
  return [+j.taken || 0, +j.slots || 1];
}
function when(iso) {
  const d = new Date(iso); if (isNaN(d)) return '';
  return d.toLocaleString('en-GB', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }) + ' UTC';
}
const sysTag = s => s && s !== 'Any' ? `<span class="sys" style="--s:${L.SYS[s] || 'var(--mint)'}">${L.esc(s)}</span>` : '<span class="sys">Any system</span>';
const STATUS = { open: 'Open', full: 'Full', completed: 'Completed', cancelled: 'Cancelled' };

function card(j) {
  const [tk, sl] = slots(j);
  return `<a class="shop" href="${jobUrl(j)}" style="--c:${j.is_pirate ? '#ff5a4f' : '#ff8c1a'}">
    <span>${L.esc(CAT[j.category] || 'Job')}${j.is_pirate ? ' · Pirate' : ''} · ${L.esc(STATUS[j.status] || '')}</span>
    <b>${L.esc(j.title)}</b>
    <span>${j.reward > 0 ? L.esc(L.fmt(j.reward)) + ' · ' : ''}${j.starts_at ? L.esc(when(j.starts_at)) + ' · ' : ''}${tk}/${sl} slots${j.system && j.system !== 'Any' ? ' · ' + L.esc(j.system) : ''}</span>
  </a>`;
}

async function board(req, res) {
  const since = new Date(Date.now() - 45 * 86400000).toISOString();
  const rows = await L.q(`jobs?select=${COLS}&status=in.(open,full)&created_at=gte.${since}&order=created_at.desc&limit=200`);
  const now = Date.now();
  const events = rows.filter(j => j.category === 'event' && (!j.starts_at || new Date(j.starts_at).getTime() > now - 3 * 3600e3)).sort((a, b) => String(a.starts_at || '9').localeCompare(String(b.starts_at || '9')));
  const jobs = rows.filter(j => j.category !== 'event' && j.status === 'open');
  const cats = {}; jobs.forEach(j => { (cats[j.category] = cats[j.category] || []).push(j); });
  const body = `
  <p class="crumbs"><a href="/">Couriers United</a> › Jobs &amp; events</p>
  <h1>Star Citizen jobs &amp; events board</h1>
  <p class="lead">Contracts posted by players: escorts, bounties, crew seats, taxi, supply runs, mining and salvage ops, plus community events with ships and seats to fill. Free to join with your Discord account.</p>
  <div class="stats"><div class="stat"><b>${jobs.length}</b><span>open job${jobs.length === 1 ? '' : 's'}</span></div><div class="stat"><b>${events.length}</b><span>upcoming event${events.length === 1 ? '' : 's'}</span></div></div>
  <div class="band"><div><b>Post your own job or event</b><span>Need an escort, a crew for your Carrack or gunners for a bounty? Post it in the app: it is shared on Discord and players apply in one click.</span></div><a class="cta" href="/?utm_source=seo&amp;utm_medium=jobs">OPEN THE JOB BOARD ▸</a></div>
  ${events.length ? `<h2>Upcoming events</h2><div class="shops">${events.map(card).join('')}</div>` : ''}
  ${Object.keys(cats).map(k => `<h2>${L.esc(CAT[k] || 'Jobs')}</h2><div class="shops">${cats[k].map(card).join('')}</div>`).join('')}
  ${!events.length && !jobs.length ? '<p class="lead">No open job right now. Open the app to post the first one.</p>' : ''}`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Couriers United', item: L.SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Jobs & events', item: L.SITE + '/jobs' } ] }];
  L.send(res, L.layout({ title: `Star Citizen jobs & events — ${jobs.length} open contract${jobs.length === 1 ? '' : 's'}, ${events.length} event${events.length === 1 ? '' : 's'} | Couriers United`, desc: `Player-posted Star Citizen contracts and events: escorts, bounties, crew seats, mining and salvage ops across Stanton, Pyro and Nyx. ${jobs.length} open jobs and ${events.length} upcoming events right now.`, path: '/jobs', body, jsonld }));
}

async function detail(req, res, raw) {
  const m = raw.match(UUID); if (!m) { res.writeHead(302, { Location: '/jobs' }); res.end(); return; }
  const j = (await L.q(`jobs?select=${COLS}&id=eq.${m[1].toLowerCase()}`))[0];
  if (!j) { res.writeHead(302, { Location: '/jobs' }); res.end(); return; }
  const canon = jobUrl(j);
  if ('/job/' + raw !== canon) { res.writeHead(301, { Location: canon }); res.end(); return; }
  const [tk, sl] = slots(j);
  const cat = CAT[j.category] || 'Job';
  const img = `${L.SITE}/api/ogimg?job=${j.id}&v=2${encodeURIComponent(j.status + tk)}`;
  const desc = `${cat}${j.system && j.system !== 'Any' ? ' in ' + j.system : ''}${j.location ? ', ' + j.location : ''}${j.reward > 0 ? ' — ' + L.fmt(j.reward) + ' reward' : ''}. ${j.description ? String(j.description).replace(/\s+/g, ' ').slice(0, 120) : 'A Star Citizen ' + cat.toLowerCase() + ' posted on Couriers United.'}`;
  const ships = Array.isArray(j.ships) && j.ships.length ? `<h2>Ships &amp; seats</h2><table class="tbl"><tbody>${j.ships.map(s => `<tr><td>${L.esc(s.name || 'Ship')}</td><td style="text-align:right">${+s.taken || 0} / ${+s.slots || 0} seats</td></tr>`).join('')}</tbody></table>` : '';
  const open = j.status === 'open';
  const body = `
  <p class="crumbs"><a href="/">Couriers United</a> › <a href="/jobs">Jobs &amp; events</a> › ${L.esc(cat)}</p>
  <p class="h2s" style="margin:18px 0 0">${L.esc(cat.toUpperCase())}${j.is_pirate ? ' · PIRATE' : ''} · ${L.esc((STATUS[j.status] || '').toUpperCase())}</p>
  <h1>${L.esc(j.title)}</h1>
  <div class="stats">
    <div class="stat"><span>Reward</span><b>${j.reward > 0 ? L.fmtNum(j.reward) : '—'}</b><span>${j.reward > 0 ? 'aUEC' : (j.category === 'event' ? 'open event' : 'to discuss')}</span></div>
    <div class="stat"><span>Where</span><b style="font-size:24px">${L.esc(j.system && j.system !== 'Any' ? j.system : 'Any system')}</b><span>${L.esc(j.location || '')}</span></div>
    <div class="stat"><span>Slots</span><b>${tk} / ${sl}</b><span>${open ? 'seats left: ' + Math.max(0, sl - tk) : L.esc(STATUS[j.status] || '')}</span></div>
    ${j.starts_at ? `<div class="stat"><span>Starts</span><b style="font-size:24px"><time datetime="${L.esc(j.starts_at)}">${L.esc(when(j.starts_at))}</time></b></div>` : ''}
  </div>
  ${j.description ? `<p class="lead" style="white-space:pre-line">${L.esc(j.description)}</p>` : ''}
  ${ships}
  <div class="band"><div><b>${open ? 'Take this ' + (j.category === 'event' ? 'event seat' : 'job') : 'This ' + cat.toLowerCase() + ' is ' + (STATUS[j.status] || 'closed').toLowerCase()}</b><span>${open ? 'Sign in with Discord in the app to apply, chat with the host and get your reward when the job is validated.' : 'Browse the other open jobs and events, or post your own.'}</span></div><a class="cta" href="${open ? `/?job=${j.id}&amp;utm_source=seo&amp;utm_medium=job` : '/jobs'}">${open ? 'OPEN IN THE APP ▸' : 'SEE OPEN JOBS ▸'}</a></div>`;
  const jsonld = [{ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Couriers United', item: L.SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Jobs & events', item: L.SITE + '/jobs' },
    { '@type': 'ListItem', position: 3, name: j.title, item: L.SITE + canon } ] }];
  if (j.category === 'event' && j.starts_at) jsonld.push({
    '@context': 'https://schema.org', '@type': 'Event', name: j.title, startDate: j.starts_at,
    eventAttendanceMode: 'https://schema.org/OnlineEventAttendanceMode',
    eventStatus: j.status === 'cancelled' ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled',
    location: { '@type': 'VirtualLocation', url: L.SITE + canon },
    image: [img], description: desc,
    organizer: { '@type': 'Organization', name: 'Couriers United', url: L.SITE + '/' },
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', availability: open ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut', url: L.SITE + canon, validFrom: j.created_at }
  });
  L.send(res, L.layout({ title: `${j.title} — Star Citizen ${cat.toLowerCase()}${j.system && j.system !== 'Any' ? ' in ' + j.system : ''} | Couriers United`, desc, path: canon, body, jsonld, image: img, noindex: j.status === 'cancelled' }));
}

module.exports = async (req, res) => {
  const raw = String(req.query.slug || '');
  if (raw) await detail(req, res, raw); else await board(req, res);
};
module.exports.jobUrl = jobUrl;
