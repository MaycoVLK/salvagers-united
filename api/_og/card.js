// Visuels d'aperçu de lien (Discord, X, WhatsApp…) : 1200 × 630, nouvelle direction artistique : fond sombre,
// l'hologramme du dashboard (holo-*.png, tracés de cu-points.js), du texte, aucun encadré.
// cover(): visuel générique · job(j): un job / event. Rendu : satori (HTML/flex → SVG) puis resvg (SVG → PNG).
const fs = require('fs');
const path = require('path');
const DIR = __dirname;
const font = f => fs.readFileSync(path.join(DIR, f + '.ttf'));
let FONTS = null;
function fonts() {
  if (!FONTS) FONTS = [
    { name: 'Ox', data: font('oxanium-latin-700-normal'), weight: 700, style: 'normal' },
    { name: 'Ox', data: font('oxanium-latin-600-normal'), weight: 600, style: 'normal' },
    { name: 'Ba', data: font('barlow-latin-500-normal'), weight: 500, style: 'normal' },
    { name: 'Ba', data: font('barlow-latin-600-normal'), weight: 600, style: 'normal' },
    { name: 'Mo', data: font('jetbrains-mono-latin-600-normal'), weight: 600, style: 'normal' }
  ];
  return FONTS;
}
let LOGO = null;
const logo = () => LOGO || (LOGO = 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(DIR, 'logo.svg')).toString('base64'));

let HOLO = {};
const holo = n => HOLO[n] || (HOLO[n] = 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, 'holo-' + n + '.png')).toString('base64'));

const C = { bg: '#0b0a09', line: '#2c2721', line2: '#2c2721', accent: '#ffa43a', text: '#f3ece1', muted: '#a3988a', mint: '#d8cdbd',
  ok: '#3ddc97', danger: '#ff5a4f', Stanton: '#5fb8ff', Pyro: '#ff6a45', Nyx: '#b48cff', Any: '#aef5e0' };

// petit « JSX » sans compilation : h('div', { style }, enfants…)
function h(type, style, ...children) {
  const kids = children.flat().filter(c => c !== null && c !== undefined && c !== false && c !== '');
  const props = { style: Object.assign({ display: 'flex' }, style || {}) };
  if (type === 'img') { props.src = style.src; props.width = style.width; props.height = style.height; delete props.style.src; delete props.style.display; }
  if (kids.length) props.children = kids.length === 1 ? kids[0] : kids;
  return { type, props };
}
const svgIcon = (inner, color, size) => h('img', { src: 'data:image/svg+xml;base64,' + Buffer.from(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="' + color + '" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + inner + '</svg>').toString('base64'), width: size, height: size });

// fond commun : sombre, une lueur derrière l'hologramme
function frame(children, glowX, W, H) {
  W = W || 1200; H = H || 630;
  return h('div', {
    width: W, height: H, position: 'relative', backgroundColor: C.bg, color: C.text, fontFamily: 'Ba',
    backgroundImage: `radial-gradient(circle at ${glowX || 78}% 52%, rgba(255,164,58,0.20) 0%, rgba(255,164,58,0.07) 30%, rgba(11,10,9,0) 60%)`
  }, children);
}
const kicker = (txt, color) => h('div', { fontSize: 24, fontWeight: 600, color: color || C.accent }, txt);
const brand = size => h('div', { alignItems: 'center' }, h('img', { src: logo(), width: Math.round(size * 2.95), height: Math.round(size * 1.754), marginLeft: -Math.round(size * 0.42) }),
  h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: size, marginLeft: Math.round(size * 0.1), color: C.text }, 'Couriers United'));

function cover() {
  return frame([
    h('img', { src: holo('ship'), width: 552, height: 552, position: 'absolute', right: 2, top: 44 }),
    h('div', { position: 'absolute', left: 68, top: 58, bottom: 62, width: 600, flexDirection: 'column' },
      brand(38),
      h('div', { flexGrow: 1 }),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 77, lineHeight: 1.04, letterSpacing: -1, color: '#ffffff' }, 'Star Citizen is'),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 77, lineHeight: 1.04, letterSpacing: -1, color: C.accent }, 'better together.'),
      h('div', { fontSize: 32, fontWeight: 500, lineHeight: 1.3, color: C.text, marginTop: 26 }, 'Crews, jobs, orgs, shops and deliveries. Free, made by a player.'))
  ], 74);
}

const CATN = { event: 'Event', bounty: 'Bounty', crew: 'Crew', taxi: 'Taxi', escort: 'Escort', cargo: 'Supply', mining: 'Mining', salvage: 'Salvage', rescue: 'Rescue', other: 'Job' };
const FORM = { event: 'gate', bounty: 'helm', crew: 'crew', taxi: 'route', escort: 'ship', cargo: 'crate', mining: 'rock', salvage: 'ship', rescue: 'helm', other: 'route' };
const IC = {
  event: '<rect x="4" y="5.5" width="16" height="14.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/><path d="m10 14.5 1.6 1.6 3-3"/>',
  bounty: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.2"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  crew: '<circle cx="8" cy="9" r="3"/><circle cx="16.5" cy="9.5" r="2.5"/><path d="M2.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><path d="M14 14.6c.8-.4 1.6-.6 2.5-.6 2.3 0 4.2 1.6 4.8 4.5"/>',
  taxi: '<path d="M12 3 19 20l-7-3.8L5 20z"/>',
  escort: '<path d="M12 3 4.5 6v5.5c0 4.4 3.1 8.1 7.5 9.5 4.4-1.4 7.5-5.1 7.5-9.5V6z"/><path d="m9 12 2.2 2.2L15.5 10"/>',
  cargo: '<path d="M4 8h16v12H4z"/><path d="M7 8V5h10v3"/><path d="M12 11v6M9 14h6"/>',
  mining: '<path d="M12 3 20 9 12 21 4 9z"/><path d="M4 9h16M9 9l3 12 3-12"/>',
  salvage: '<path d="M14.5 5.5a4 4 0 0 0-5.4 5l-5.6 5.6 2.4 2.4 5.6-5.6a4 4 0 0 0 5-5.4l-2.4 2.4-2-.4-.4-2z"/>',
  other: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>'
};
const num = n => String(Math.round(+n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function when(iso) {
  const d = new Date(iso); if (isNaN(d)) return '';
  const D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d.getUTCDay()], M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getUTCMonth()];
  const p = x => (x < 10 ? '0' : '') + x;
  return `${D} ${p(d.getUTCDate())} ${M}, ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}
function slotsOf(j) {
  if (Array.isArray(j.ships) && j.ships.length) { let a = 0, b = 0; j.ships.forEach(s => { a += +s.taken || 0; b += +s.slots || 0; }); return [a, b]; }
  return [+j.taken || 0, +j.slots || 1];
}
function job(j) {
  const cat = CATN[j.category] ? j.category : 'other';
  const st = { open: ['Open', C.ok], full: ['Full', C.accent], completed: ['Completed', C.muted], cancelled: ['Cancelled', C.danger] }[j.status] || ['Open', C.ok];
  const [tk, sl] = slotsOf(j);
  const title = String(j.title || '').trim(), long = title.length > 34;
  const where = [j.system && j.system !== 'Any' ? j.system : null, j.location ? String(j.location).slice(0, 34) : null].filter(Boolean).join(', ') || 'Any system';
  const fact = (value, label, color) => h('div', { flexDirection: 'column', marginRight: 44 },
    h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 40, lineHeight: 1.1, color: color || '#ffffff' }, value), h('div', { fontSize: 23, color: C.muted, marginTop: 6 }, label));
  return frame([
    h('img', { src: holo(FORM[cat]), width: 446, height: 446, position: 'absolute', right: 14, top: 108 }),
    h('div', { position: 'absolute', left: 68, top: 54, right: 68, justifyContent: 'space-between', alignItems: 'center' }, brand(32),
      h('div', { alignItems: 'center', fontSize: 26, fontWeight: 600, color: st[1] }, h('div', { width: 13, height: 13, borderRadius: 13, backgroundColor: st[1], marginRight: 12 }), st[0])),
    h('div', { position: 'absolute', left: 68, top: 150, bottom: 58, width: 690, flexDirection: 'column' },
      h('div', { flexGrow: 1 }),
      h('div', { fontSize: 28, fontWeight: 600 }, h('div', { color: C.accent }, CATN[cat]), j.is_pirate ? h('div', { color: C.danger, marginLeft: 18 }, 'Pirate') : null),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: long ? 50 : 60, lineHeight: 1.08, color: '#ffffff', marginTop: 10, maxHeight: long ? 170 : 148, overflow: 'hidden' }, title.length > 62 ? title.slice(0, 60).trim() + '…' : title),
      h('div', { fontSize: 29, color: C.text, marginTop: 16 }, where),
      h('div', { height: 2, width: 640, backgroundImage: `linear-gradient(90deg, ${C.accent}, rgba(255,164,58,0))`, marginTop: 34, marginBottom: 28 }),
      h('div', {},
        j.reward > 0 ? fact(num(j.reward), 'aUEC per player', C.accent) : null,
        fact(`${tk} of ${sl}`, 'seats taken'),
        j.starts_at ? fact(when(j.starts_at).split(', ')[0], when(j.starts_at).split(', ')[1]) : null))
  ], 78);
}

// Boutique : s = { shop_name, description, theme_color, location_system, location_name, items, bps, logo }, dans la couleur choisie par le joueur
const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
function readable(c) {   // une couleur trop sombre est éclaircie pour rester lisible sur le fond
  if (!/^#[0-9a-f]{6}$/i.test(c || '')) return C.accent;
  let [r, g, b] = rgb(c); for (let i = 0; i < 8 && 0.3 * r + 0.59 * g + 0.11 * b < 120; i++) [r, g, b] = [r, g, b].map(v => v + (255 - v) * 0.18);
  return '#' + [r, g, b].map(v => Math.round(v).toString(16).padStart(2, '0')).join('');
}
function shop(s) {
  const col = readable(s.theme_color), [r, g, b] = rgb(col), a = x => `rgba(${r},${g},${b},${x})`;
  const name = String(s.shop_name || '').trim(), desc = String(s.description || '').replace(/\s+/g, ' ').trim();
  const where = [s.location_system, s.location_name].filter(Boolean).join(', ').slice(0, 44);
  const fact = (n, l) => n > 0 ? h('div', { alignItems: 'baseline', marginRight: 40 }, h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 38, color: col }, String(n)), h('div', { fontSize: 25, color: C.muted, marginLeft: 11 }, l)) : null;
  return h('div', { width: 1200, height: 630, position: 'relative', backgroundColor: C.bg, color: C.text, fontFamily: 'Ba',
    backgroundImage: `radial-gradient(circle at 78% 52%, ${a(0.26)} 0%, ${a(0.08)} 32%, rgba(11,10,9,0) 62%)` },
    s.logo
      ? h('img', { src: s.logo, width: 372, height: 372, position: 'absolute', right: 72, top: 138, objectFit: 'cover', borderRadius: 26 })
      : h('div', { position: 'absolute', right: 72, top: 138, width: 372, height: 372, borderRadius: 26, backgroundColor: a(0.14), alignItems: 'center', justifyContent: 'center', fontFamily: 'Ox', fontWeight: 700, fontSize: 200, color: col }, (name.match(/[\p{L}\p{N}]/u) || ['C'])[0].toUpperCase()),
    h('div', { position: 'absolute', left: 68, top: 54 }, brand(32)),
    h('div', { position: 'absolute', left: 68, top: 140, bottom: 58, width: 640, flexDirection: 'column' },
      h('div', { flexGrow: 1 }),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: name.length > 26 ? 50 : name.length > 15 ? 62 : 76, lineHeight: 1.06, color: '#ffffff', maxHeight: 166, overflow: 'hidden' }, name.length > 44 ? name.slice(0, 42).trim() + '…' : name),
      desc ? h('div', { fontSize: 28, lineHeight: 1.35, color: C.text, marginTop: 18, maxHeight: 78, overflow: 'hidden' }, desc.length > 92 ? desc.slice(0, 90).trim() + '…' : desc) : null,
      where ? h('div', { fontSize: 26, color: C.muted, marginTop: 14 }, where) : null,
      h('div', { height: 2, width: 600, backgroundImage: `linear-gradient(90deg, ${col}, ${a(0)})`, marginTop: 30, marginBottom: 24 }),
      s.items > 0 || s.bps > 0 ? h('div', {}, fact(s.items, s.items === 1 ? 'item for sale' : 'items for sale'), fact(s.bps, s.bps === 1 ? 'blueprint' : 'blueprints')) : h('div', { fontSize: 26, color: C.muted }, 'Star Citizen player shop')));
}

// Visuel hebdo du kit de diffusion (Spectrum, Reddit, X) : 1200 × 630 (wide) ou 1080 × 1080 (square)
// w = { items, shops, jobs, events: [{ title, starts_at, system }], top: [{ name, n }], week }
function week(w, square) {
  const W = square ? 1080 : 1200, H = square ? 1080 : 630, pad = 72;
  const stat = (n, label, color) => h('div', { flexDirection: 'column', flexGrow: 1, flexBasis: 0, padding: '16px 20px', border: '1px solid ' + C.line2, backgroundColor: 'rgba(255,255,255,0.035)', marginRight: 14 },
    h('div', { fontFamily: 'Mo', fontSize: square ? 64 : 54, color: color || C.accent, lineHeight: 1 }, String(n)),
    h('div', { fontFamily: 'Mo', fontSize: 16, letterSpacing: 3, color: C.muted, marginTop: 10 }, label));
  const evs = (w.events || []).slice(0, square ? 3 : 2);
  const top = (w.top || []).slice(0, 3);
  const row = (left, right, color) => h('div', { justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px solid ' + C.line2 },
    h('div', { fontSize: 24, fontWeight: 600, color: C.text, maxWidth: W - pad * 2 - 300, overflow: 'hidden' }, left.length > 46 ? left.slice(0, 44) + '…' : left),
    h('div', { fontFamily: 'Mo', fontSize: 18, color: color || C.muted }, right));
  return frame([
    h('img', { src: logo(), width: square ? 620 : 520, height: square ? 369 : 309, position: 'absolute', right: -90, top: square ? 40 : 20, opacity: 0.09 }),
    h('div', { position: 'absolute', left: pad, top: pad, right: pad, bottom: pad, flexDirection: 'column' },
      h('div', { justifyContent: 'space-between', alignItems: 'center' }, kicker('Couriers United, weekly report'), h('div', { fontFamily: 'Mo', fontSize: 18, letterSpacing: 3, color: C.muted }, w.week || '')),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: square ? 84 : 64, lineHeight: 1, color: '#ffffff', marginTop: square ? 40 : 26 }, 'THIS WEEK'),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: square ? 84 : 64, lineHeight: 1, color: C.accent }, 'IN THE VERSE'),
      h('div', { marginTop: square ? 40 : 26 },
        stat(w.items, 'NEW ITEMS'), stat(w.jobs, 'OPEN JOBS', C.ok), stat(w.events_n != null ? w.events_n : evs.length, 'EVENTS', C.Nyx), square ? null : stat(w.shops, 'NEW SHOPS', C.Stanton)),
      evs.length || top.length ? h('div', { flexDirection: 'column', marginTop: square ? 36 : 22 },
        evs.length ? h('div', { fontFamily: 'Mo', fontSize: 16, letterSpacing: 3, color: C.Nyx, marginBottom: 4 }, 'UPCOMING EVENTS') : null,
        evs.map(e => row(e.title, `${e.when}${e.system && e.system !== 'Any' ? ' · ' + e.system.toUpperCase() : ''}`, C.Nyx)),
        square && top.length ? h('div', { fontFamily: 'Mo', fontSize: 16, letterSpacing: 3, color: C.accent, marginTop: 22, marginBottom: 4 }, 'MOST ACTIVE SHOPS') : null,
        square ? top.map(t => row(t.name, `+${t.n} ITEM${t.n === 1 ? '' : 'S'}`, C.accent)) : null) : null,
      h('div', { flexGrow: 1 }),
      square ? h('div', { fontSize: 28, fontWeight: 600, color: C.text, marginBottom: 8 }, 'Player shops · Deliveries · Jobs & crews · Events') : null,
      square ? h('div', { fontSize: 22, color: C.muted, marginBottom: 30 }, 'Free Star Citizen player hub, aUEC only. Join with Discord.') : null,
      h('div', { justifyContent: 'space-between', alignItems: 'center' },
        h('div', { alignItems: 'center' }, h('img', { src: logo(), width: 76, height: 45 }), h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 24, letterSpacing: 3, marginLeft: 14, color: C.text }, 'COURIERS UNITED')),
        h('div', { fontFamily: 'Mo', fontSize: 20, color: C.accent }, 'couriers-united.space')))
  ], 85, W, H);
}

// Visuel d'annonce « rebuilt for Alpha 5.0 » : les nouveautés de la refonte, sans chiffres
function launch(square) {
  const W = square ? 1080 : 1200, H = square ? 1080 : 630, pad = 72;
  const F = [['taxi', 'WHERE TO SELL?', '3 routes from where you are'], ['event', 'JOBS & EVENTS', 'Escorts, bounties, crews'], ['cargo', 'SHOPS & DELIVERIES', 'Player shops, vetted couriers'],
    ['escort', 'IN-GAME OVERLAY', 'On top of the game, no alt-tab'], ['crew', 'CREW FINDER', 'Get pinged for crews'], ['bounty', 'CAREERS & RANKS', 'Build your reputation']];
  const tw = Math.floor((square ? (W - pad * 2 - 16) / 2 : (W - pad * 2 - 32) / 3) - 34);   // largeur du contenu (sans padding ni bordure)
  const tile = ([ic, t, d], i) => h('div', { alignItems: square ? 'flex-start' : 'center', flexDirection: square ? 'column' : 'row', width: tw, padding: square ? '24px 16px' : '14px 16px', border: '1px solid ' + C.line2, backgroundColor: 'rgba(255,255,255,0.035)', marginRight: (square ? i % 2 === 0 : i % 3 !== 2) ? 16 : 0, marginBottom: 14 },
    h('div', { width: square ? 64 : 48, height: square ? 64 : 48, border: '2px solid ' + C.accent, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,164,58,0.1)', marginRight: 14, marginBottom: square ? 16 : 0, flexShrink: 0 }, svgIcon(IC[ic], C.accent, square ? 36 : 28)),
    h('div', { flexDirection: 'column' }, h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: square ? 26 : 20, letterSpacing: 1.5, color: C.text }, t), h('div', { fontSize: square ? 22 : 18, color: C.muted, marginTop: square ? 6 : 2 }, d)));
  return frame([
    h('img', { src: logo(), width: square ? 620 : 420, height: square ? 369 : 250, position: 'absolute', right: square ? -90 : -30, top: square ? 30 : 20, opacity: square ? 0.12 : 0.9 }),
    h('div', { position: 'absolute', left: pad, top: square ? pad : 60, right: pad, bottom: square ? pad : 54, flexDirection: 'column' },
      kicker('The Star Citizen player network'),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: square ? 92 : 60, lineHeight: 1, color: '#ffffff', marginTop: square ? 40 : 22 }, 'COURIERS UNITED'),
      h('div', { alignItems: 'center', marginTop: square ? 16 : 10 },
        h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: square ? 52 : 38, color: C.accent, letterSpacing: 1 }, 'FULLY REBUILT'),
        h('div', { fontFamily: 'Mo', fontSize: square ? 22 : 18, letterSpacing: 3, color: C.bg, backgroundColor: C.accent, padding: '6px 14px', marginLeft: 18 }, 'READY FOR ALPHA 5.0')),
      h('div', { flexWrap: 'wrap', width: W - pad * 2, marginTop: square ? 44 : 30 }, F.map(tile)),
      h('div', { flexGrow: 1 }),
      h('div', { justifyContent: 'space-between', alignItems: 'center' },
        h('div', { fontSize: square ? 24 : 20, color: C.muted }, 'Free · aUEC only · Sign in with Discord'),
        h('div', { fontFamily: 'Mo', fontSize: square ? 24 : 20, color: C.accent }, 'couriers-united.space')))
  ], 82, W, H);
}

async function png(tree, W, H) {
  W = W || 1200; H = H || 630;
  const sm = require('satori'); const satori = sm.default || sm;
  const { Resvg } = require('@resvg/resvg-js');
  const svg = await satori(tree, { width: W, height: H, fonts: fonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: W } }).render().asPng();
}
module.exports = { launch: square => square ? png(launch(true), 1080, 1080) : png(launch(false)), cover: () => png(cover()), job: j => png(job(j)), shop: s => png(shop(s)), week: (w, square) => square ? png(week(w, true), 1080, 1080) : png(week(w)) };
