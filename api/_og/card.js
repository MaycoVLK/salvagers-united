// Visuels d'aperçu de lien (Discord, X, WhatsApp…) : 1200 × 630, direction artistique « Terminal » du site.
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
const logo = () => LOGO || (LOGO = 'data:image/png;base64,' + fs.readFileSync(path.join(DIR, 'cu-logo.png')).toString('base64'));

const C = { bg: '#050606', hull: '#0a1110', line: '#1c2925', line2: '#2a3d36', accent: '#ff8c1a', text: '#d9f5e6', muted: '#7d9a8c', mint: '#aef5e0',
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

// cadre commun : fond, grille, halo, cadre HUD et coins
function frame(children, glowX, W, H) {
  W = W || 1200; H = H || 630;
  const corner = (pos) => h('div', Object.assign({ position: 'absolute', width: 40, height: 40, borderColor: C.accent, borderStyle: 'solid', borderWidth: 0 }, pos));
  return h('div', {
    width: W, height: H, position: 'relative', backgroundColor: C.bg, color: C.text, fontFamily: 'Ba',
    backgroundImage: `radial-gradient(circle at ${glowX || 78}% 46%, rgba(255,140,26,0.22) 0%, rgba(255,140,26,0.06) 32%, rgba(5,6,6,0) 58%), linear-gradient(rgba(174,245,224,0.045) 1px, rgba(0,0,0,0) 1px), linear-gradient(90deg, rgba(174,245,224,0.045) 1px, rgba(0,0,0,0) 1px)`,
    backgroundSize: `${W}px ${H}px, 48px 48px, 48px 48px`
  },
    h('div', { position: 'absolute', left: 28, top: 28, right: 28, bottom: 28, border: '1px solid ' + C.line2 }),
    corner({ left: 20, top: 20, borderLeftWidth: 3, borderTopWidth: 3 }),
    corner({ right: 20, top: 20, borderRightWidth: 3, borderTopWidth: 3 }),
    corner({ left: 20, bottom: 20, borderLeftWidth: 3, borderBottomWidth: 3 }),
    corner({ right: 20, bottom: 20, borderRightWidth: 3, borderBottomWidth: 3 }),
    h('div', { position: 'absolute', left: 0, top: 0, width: W, height: 4, backgroundImage: `linear-gradient(90deg, ${C.accent}, rgba(255,140,26,0.15) 60%, rgba(255,140,26,0))` }),
    children);
}
const kicker = (txt, color) => h('div', { alignItems: 'center', fontFamily: 'Mo', fontSize: 20, letterSpacing: 4, color: color || C.accent },
  h('div', { width: 12, height: 12, backgroundColor: color || C.accent, marginRight: 14 }), txt);
const sysTag = (s, size) => h('div', { fontFamily: 'Mo', fontSize: size || 20, letterSpacing: 3, color: C[s] || C.mint, border: '2px solid ' + (C[s] || C.mint), padding: '6px 14px', marginRight: 12 }, String(s).toUpperCase());

function cover() {
  return frame([
    h('img', { src: logo(), width: 540, height: 321, position: 'absolute', right: -30, top: 150, opacity: 0.96 }),
    h('div', { position: 'absolute', left: 72, top: 72, right: 72, justifyContent: 'space-between', alignItems: 'center' },
      kicker('STAR CITIZEN // PLAYER NETWORK'),
      h('div', { alignItems: 'center', fontFamily: 'Mo', fontSize: 18, letterSpacing: 3, color: C.ok }, h('div', { width: 10, height: 10, borderRadius: 10, backgroundColor: C.ok, marginRight: 10 }), 'ONLINE')),
    h('div', { position: 'absolute', left: 72, top: 128, flexDirection: 'column' },
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 100, lineHeight: 0.95, letterSpacing: 2, color: '#ffffff' }, 'COURIERS'),
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 100, lineHeight: 0.95, letterSpacing: 2, color: C.accent }, 'UNITED'),
      h('div', { width: 120, height: 3, backgroundColor: C.accent, marginTop: 22, marginBottom: 22 }),
      h('div', { fontSize: 32, fontWeight: 600, color: C.text }, 'Player marketplace · Deliveries · Jobs & crews'),
      h('div', { fontSize: 24, fontWeight: 500, color: C.muted, marginTop: 8 }, 'Shops, couriers, escorts and events, run by players.'),
      h('div', { marginTop: 26, alignItems: 'center' }, sysTag('Stanton', 18), sysTag('Pyro', 18), sysTag('Nyx', 18),
        h('div', { fontFamily: 'Mo', fontSize: 20, color: C.muted, marginLeft: 14, letterSpacing: 1 }, 'couriers-united.space')))
  ]);
}

const CAT = { event: 'EVENT', bounty: 'BOUNTY', crew: 'CREW', taxi: 'TAXI', escort: 'ESCORT', cargo: 'SUPPLY', mining: 'MINING', salvage: 'SALVAGE', other: 'JOB' };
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
  const D = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'][d.getUTCDay()], M = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'][d.getUTCMonth()];
  const p = x => (x < 10 ? '0' : '') + x;
  return `${D} ${p(d.getUTCDate())} ${M} · ${p(d.getUTCHours())}:${p(d.getUTCMinutes())} UTC`;
}
function slotsOf(j) {
  if (Array.isArray(j.ships) && j.ships.length) { let a = 0, b = 0; j.ships.forEach(s => { a += +s.taken || 0; b += +s.slots || 0; }); return [a, b]; }
  return [+j.taken || 0, +j.slots || 1];
}
function job(j) {
  const cat = CAT[j.category] ? j.category : 'other';
  const st = { open: ['OPEN', C.ok], full: ['FULL', C.accent], completed: ['COMPLETED', C.muted], cancelled: ['CANCELLED', C.danger] }[j.status] || ['OPEN', C.ok];
  const [tk, sl] = slotsOf(j);
  const title = String(j.title || '').trim();
  const desc = String(j.description || '').replace(/\s+/g, ' ').trim();
  const cell = (label, value, extra) => h('div', { flexDirection: 'column', flexGrow: 1, flexBasis: 0, height: 136, padding: '16px 22px', border: '1px solid ' + C.line2, backgroundColor: 'rgba(10,17,16,0.85)', marginRight: extra ? 0 : 14 },
    h('div', { fontFamily: 'Mo', fontSize: 16, letterSpacing: 3, color: C.muted, marginBottom: 10 }, label), value);
  const cells = [];
  cells.push(cell('REWARD', j.reward > 0
    ? h('div', { alignItems: 'baseline', fontFamily: 'Mo', color: C.accent }, h('div', { fontSize: 42 }, num(j.reward)), h('div', { fontSize: 20, marginLeft: 10, color: C.muted }, 'aUEC'))
    : h('div', { fontFamily: 'Mo', fontSize: 34, color: C.text }, cat === 'event' ? 'OPEN EVENT' : 'TO DISCUSS')));
  cells.push(cell('WHERE', h('div', { flexDirection: 'column' },
    h('div', {}, j.system && j.system !== 'Any' ? sysTag(j.system, 20) : h('div', { fontFamily: 'Mo', fontSize: 26 }, 'ANY SYSTEM')),
    j.location ? h('div', { fontSize: 22, color: C.text, marginTop: 10 }, String(j.location).slice(0, 30)) : null)));
  cells.push(cell(j.starts_at ? 'STARTS' : 'SLOTS', j.starts_at
    ? h('div', { flexDirection: 'column', fontFamily: 'Mo' }, h('div', { fontSize: 22, color: C.text }, when(j.starts_at)), h('div', { fontSize: 20, color: C.muted, marginTop: 8 }, `${tk} / ${sl} SLOTS`))
    : h('div', { alignItems: 'baseline', fontFamily: 'Mo', color: C.text }, h('div', { fontSize: 44 }, `${tk}`), h('div', { fontSize: 26, color: C.muted, marginLeft: 6 }, `/ ${sl}`)), true));
  return frame([
    h('img', { src: logo(), width: 560, height: 333, position: 'absolute', right: -70, top: 30, opacity: 0.1 }),
    h('div', { position: 'absolute', left: 72, top: 70, right: 72, justifyContent: 'space-between', alignItems: 'center' },
      h('div', { alignItems: 'center' },
        h('div', { width: 64, height: 64, border: '2px solid ' + C.accent, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,140,26,0.1)', marginRight: 20 }, svgIcon(IC[cat], C.accent, 38)),
        h('div', { flexDirection: 'column' },
          h('div', { fontFamily: 'Mo', fontSize: 18, letterSpacing: 4, color: C.muted }, 'COURIERS UNITED // JOB BOARD'),
          h('div', { alignItems: 'center', marginTop: 6 },
            h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 30, letterSpacing: 3, color: C.accent }, CAT[cat]),
            j.is_pirate ? h('div', { fontFamily: 'Mo', fontSize: 16, letterSpacing: 3, color: C.danger, border: '2px solid ' + C.danger, padding: '3px 10px', marginLeft: 14 }, 'PIRATE') : null))),
      h('div', { alignItems: 'center', fontFamily: 'Mo', fontSize: 20, letterSpacing: 3, color: st[1], border: '2px solid ' + st[1], padding: '8px 16px' },
        h('div', { width: 10, height: 10, borderRadius: 10, backgroundColor: st[1], marginRight: 10 }), st[0])),
    // titre (1 ou 2 lignes), une ligne de description s'il reste la place, puis les 3 cases collées en bas
    h('div', { position: 'absolute', left: 72, top: 168, right: 72, bottom: 120, flexDirection: 'column' },
      h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: title.length > 30 ? 52 : 64, lineHeight: 1.08, color: '#ffffff', maxHeight: title.length > 30 ? 114 : 72, overflow: 'hidden' }, title.length > 72 ? title.slice(0, 70) + '…' : title),
      desc && title.length <= 36 ? h('div', { fontSize: 24, color: C.muted, marginTop: 12, maxHeight: 32, overflow: 'hidden' }, desc.length > 88 ? desc.slice(0, 86) + '…' : desc) : null,
      h('div', { flexGrow: 1 }),
      h('div', {}, cells)),
    h('div', { position: 'absolute', left: 72, right: 72, bottom: 58, justifyContent: 'space-between', alignItems: 'center' },
      h('div', { alignItems: 'center' }, h('img', { src: logo(), width: 76, height: 45 }), h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: 24, letterSpacing: 3, marginLeft: 14, color: C.text }, 'COURIERS UNITED')),
      h('div', { alignItems: 'center', fontFamily: 'Mo', fontSize: 20, color: C.accent, letterSpacing: 1 }, j.status === 'open' ? 'TAKE THIS JOB  >  couriers-united.space' : 'couriers-united.space'))
  ], 82);
}

// Visuel hebdo du kit de diffusion (Spectrum, Reddit, X) : 1200 × 630 (wide) ou 1080 × 1080 (square)
// w = { items, shops, jobs, events: [{ title, starts_at, system }], top: [{ name, n }], week }
function week(w, square) {
  const W = square ? 1080 : 1200, H = square ? 1080 : 630, pad = 72;
  const stat = (n, label, color) => h('div', { flexDirection: 'column', flexGrow: 1, flexBasis: 0, padding: '16px 20px', border: '1px solid ' + C.line2, backgroundColor: 'rgba(10,17,16,0.85)', marginRight: 14 },
    h('div', { fontFamily: 'Mo', fontSize: square ? 64 : 54, color: color || C.accent, lineHeight: 1 }, String(n)),
    h('div', { fontFamily: 'Mo', fontSize: 16, letterSpacing: 3, color: C.muted, marginTop: 10 }, label));
  const evs = (w.events || []).slice(0, square ? 3 : 2);
  const top = (w.top || []).slice(0, 3);
  const row = (left, right, color) => h('div', { justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderTop: '1px dashed ' + C.line2 },
    h('div', { fontSize: 24, fontWeight: 600, color: C.text, maxWidth: W - pad * 2 - 300, overflow: 'hidden' }, left.length > 46 ? left.slice(0, 44) + '…' : left),
    h('div', { fontFamily: 'Mo', fontSize: 18, color: color || C.muted }, right));
  return frame([
    h('img', { src: logo(), width: square ? 620 : 520, height: square ? 369 : 309, position: 'absolute', right: -90, top: square ? 40 : 20, opacity: 0.09 }),
    h('div', { position: 'absolute', left: pad, top: pad, right: pad, bottom: pad, flexDirection: 'column' },
      h('div', { justifyContent: 'space-between', alignItems: 'center' }, kicker('COURIERS UNITED // WEEKLY REPORT'), h('div', { fontFamily: 'Mo', fontSize: 18, letterSpacing: 3, color: C.muted }, w.week || '')),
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
  const tile = ([ic, t, d], i) => h('div', { alignItems: square ? 'flex-start' : 'center', flexDirection: square ? 'column' : 'row', width: tw, padding: square ? '24px 16px' : '14px 16px', border: '1px solid ' + C.line2, backgroundColor: 'rgba(10,17,16,0.88)', marginRight: (square ? i % 2 === 0 : i % 3 !== 2) ? 16 : 0, marginBottom: 14 },
    h('div', { width: square ? 64 : 48, height: square ? 64 : 48, border: '2px solid ' + C.accent, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,140,26,0.1)', marginRight: 14, marginBottom: square ? 16 : 0, flexShrink: 0 }, svgIcon(IC[ic], C.accent, square ? 36 : 28)),
    h('div', { flexDirection: 'column' }, h('div', { fontFamily: 'Ox', fontWeight: 700, fontSize: square ? 26 : 20, letterSpacing: 1.5, color: C.text }, t), h('div', { fontSize: square ? 22 : 18, color: C.muted, marginTop: square ? 6 : 2 }, d)));
  return frame([
    h('img', { src: logo(), width: square ? 620 : 420, height: square ? 369 : 250, position: 'absolute', right: square ? -90 : -30, top: square ? 30 : 20, opacity: square ? 0.12 : 0.9 }),
    h('div', { position: 'absolute', left: pad, top: square ? pad : 60, right: pad, bottom: square ? pad : 54, flexDirection: 'column' },
      kicker('STAR CITIZEN // PLAYER NETWORK'),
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
module.exports = { launch: square => square ? png(launch(true), 1080, 1080) : png(launch(false)), cover: () => png(cover()), job: j => png(job(j)), week: (w, square) => square ? png(week(w, true), 1080, 1080) : png(week(w)) };
