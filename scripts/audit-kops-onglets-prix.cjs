#!/usr/bin/env node
// audit-kops-onglets-prix — la photo de Julien (27 déc.) : « 50 prix pas lus », « 14 lus sur 19 », « 1 listes pas lues jusqu'au bout » (ext. 5.817)
// Mesuré chez lui (lecture seule, formes et nombres) : `price_amount` a QUATRE décimales (« 9.0000 ») ⇒ aucun des 110 achats n'avait de prix ;
// la liste sans onglet n'a pas les annulées ; une première page redemandée faisait dire « partielle ». Le VRAI tiers-forme.js, une page inventée.
//   P  « 9.0000 » ⇒ 900 centimes ; la protection à part ; `total_amount_without_tax` (sans port) n'est JAMAIS le total ; « 9.0050 » ⇒ pas lu
//   O  les onglets non vides de `counts` sont lus sans qu'il les ouvre (les annulées), un onglet vide jamais ; GET seulement
//   D  il est sur Kops, pas dans Achats : la liste est demandée seule ; hors de l'espace d'achats, rien ne part
//   B  sa page redemande la première page ⇒ « complète », jamais « boucle » ; un onglet refusé (404) n'arrête rien, un 403 arrête tout
// `--mutations` : chaque règle réaffaiblie ⇒ ROUGE.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const F = path.join(__dirname, '..', 'vinted-sync-extension', 'tiers-forme.js');
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
const cmd = (n, tab, x = {}) => ({ transaction_id: 9200000000 + n, conversation_id: 7200000000 + n, account_vinted_user_id: '61000001', account_name: 'compte_banc', title: 'Article ' + n, status_group: tab, ordered_at: '2026-12-10T10:00:00Z',
  price_amount: '9.0000', price_currency: 'EUR', service_fee_amount: '1.1500', total_amount_without_tax: '10.1500', items: [{ vinted_item_id: 8200000000 + n, title: 'Article ' + n, price_amount: '9.0000', price_currency: 'EUR' }], ...x });
function page(src, { refus = {}, chemin = '/purchases' } = {}) {
  const VIVES = [cmd(1, 'done'), cmd(2, 'in_delivery'), cmd(3, 'done', { price_amount: '13.4300' }), cmd(4, 'done', { price_amount: '9.0050', items: [] }), cmd(5, 'done', { price_amount: '10.1500' })], ANN = [cmd(6, 'cancelled'), cmd(7, 'cancelled')];
  const counts = { all: 5, preparation: 0, in_delivery: 1, done: 4, cancelled: 2 };
  const demandes = [], posts = [];
  const rep = (u, init) => {
    demandes.push({ u: u.pathname + u.search, m: (init && init.method) || 'GET', auth: !!(init && init.headers && init.headers.Authorization) });
    const tab = u.searchParams.get('tab') || '', c = Number(u.searchParams.get('cursor') || 0);
    if (refus[tab || 'tous']) return { ok: false, status: refus[tab || 'tous'], headers: { get: () => 'application/json' }, text: async () => '{}', clone() { return this; } };
    let d = { accounts: [] };
    if (/\/orders\/scroll$/.test(u.pathname)) { const l = tab === 'cancelled' ? ANN : tab ? VIVES.filter((x) => x.status_group === tab) : VIVES, fin = c + 3 >= l.length; d = { items: l.slice(c, c + 3), has_more: !fin, ...(fin ? {} : { next_cursor: String(c + 3) }), ...(c ? {} : { total: l.length, counts, accounts: [] }) }; }
    const t = JSON.stringify(d), o = { ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => t }; o.clone = () => ({ ...o }); return o;
  };
  const win = { location: new URL('https://kops.gg' + chemin), fetch: async (a, init) => rep(new URL(String(a)), init), postMessage: (d) => posts.push(JSON.parse(JSON.stringify(d))), addEventListener() {} };
  win.window = win; win.self = win;
  vm.runInContext(src, vm.createContext(Object.assign(win, { URL, JSON, Object, Array, Set, Map, Math, Number, String, Promise, Date, RegExp, setTimeout: (f, ms) => setTimeout(f, ms >= 60000 ? 2147483647 : ms > 5000 ? 25 : 0), clearTimeout, btoa, console: { log() {} } })));
  const lire = (a) => win.fetch('https://api.kops.gg' + a, { headers: { Authorization: 'x' } });
  const achats = () => { const m = new Map(); for (const p of posts) for (const v of Object.values(p)) if (Array.isArray(v)) for (const x of v) if (x && x.tx && x.cle) m.set(x.tx, x); return m; };
  const calme = async () => { for (let i = 0, n = -1, s = 0; i < 400 && s < 12; i++) { await attendre(5); if (demandes.length === n) s++; else { s = 0; n = demandes.length; } } };
  return { win, demandes, posts, lire, achats, calme, listes: () => win.__vrmTiersLecture().listes };
}
async function juger(src) {
  const ko = [], ok = (c, m) => { if (!c) ko.push(m); };
  {
    const P = page(src); await P.lire('/api/buying/orders/scroll?limit=50'); await P.calme();
    const a = P.achats(), g = (n) => a.get(String(9200000000 + n)) || {};
    ok(g(1).prixC === 900 && g(1).protectionC === 115 && g(1).totalC == null && !g(1).montantIncertain, 'P · « 9.0000 » : ' + JSON.stringify([g(1).prixC, g(1).protectionC, g(1).totalC]));
    ok(g(3).prixC === 900 && g(3).totalC === 1343, 'P · le prix payé en entier (13.4300) : ' + JSON.stringify([g(3).prixC, g(3).totalC]));
    ok(g(5).prixC === 900 && g(5).totalC == null, 'P · un prix protection comprise passe pour l’article ou le total : ' + JSON.stringify([g(5).prixC, g(5).totalC]));
    ok(g(4).tx && g(4).prixC == null, 'P · « 9.0050 » arrondi au lieu d’être laissé vide : ' + g(4).prixC);
    ok(g(6).tx && g(7).tx, 'O · les annulées ne sont pas lues');
    ok(P.demandes.some((d) => /tab=cancelled/.test(d.u)) && !P.demandes.some((d) => /tab=(preparation|all)/.test(d.u)), 'O · onglets demandés : ' + P.demandes.map((d) => d.u).join(' '));
    ok(P.demandes.every((d) => d.m === 'GET' && d.auth), 'O · une demande sans la session de la page, ou pas un GET');
    ok(new Set(P.demandes.map((d) => d.u)).size === P.demandes.length, 'O · la même page demandée deux fois');
    const n = P.demandes.length; await P.lire('/api/buying/orders/scroll?limit=50'); await P.calme();
    ok(P.demandes.length === n + 1 && P.listes().every((l) => l.etat === 'complete'), 'B · première page redemandée : ' + JSON.stringify(P.listes()));
  }
  {
    const P = page(src, { chemin: '/home' }); await P.lire('/api/buying/inbox/stats'); await P.calme();
    ok(P.achats().size === 7, 'D · sur Kops hors de la page Achats, ' + P.achats().size + ' achats lus sur 7');
    const Q = page(src, { chemin: '/shop' }); await Q.lire('/api/shop/accounts'); await Q.calme();
    // (27 déc. soir, Julien : « que la capture parte quelle que soit la page où il est ») toute lecture à l'API de Kops donne la session ; VRM ne demande QUE les listes mesurées (30 déc. : + comptes et conversations, `kopstout2`).
    ok(Q.achats().size === 7, 'D · sur une autre page de Kops, ' + Q.achats().size + ' achats lus sur 7');
    ok(Q.demandes.slice(1).every((d) => /^\/api\/buying\/(?:orders\/scroll\?|accounts$|inbox\/scroll\?)/.test(d.u) && d.m === 'GET' && d.auth) && new Set(Q.demandes.map((d) => d.u)).size === Q.demandes.length, 'D · autre chose que la liste mesurée : ' + Q.demandes.map((d) => d.u).join(' '));
    const Z = page(src, { chemin: '/shop' }); await Z.win.fetch('https://cdn.autre-banc.net/api/x.json'); await Z.calme();
    ok(Z.demandes.length === 1, 'D · une lecture d’un autre domaine a déclenché une demande : ' + Z.demandes.map((d) => d.u).join(' '));
    const Y = page(src, { chemin: '/shop', refus: { tous: 404 } }); await Y.lire('/api/shop/accounts'); await Y.calme();
    ok(!Y.win.__vrmTiersLecture().arret, 'D · la liste absente (404) hors de l’espace d’achats a tout arrêté : ' + Y.win.__vrmTiersLecture().arret);
  }
  {
    const P = page(src, { refus: { in_delivery: 404 } }); await P.lire('/api/buying/orders/scroll?limit=50'); await P.calme();
    ok(P.achats().size === 7, 'B · un onglet inconnu (404) a arrêté la lecture');
    const Q = page(src, { refus: { in_delivery: 403 } }); await Q.lire('/api/buying/orders/scroll?limit=50'); await Q.calme();
    ok(Q.win.__vrmTiersLecture().arret === 'refus-403' && !Q.demandes.some((d) => /tab=cancelled/.test(d.u)), 'B · un refus (403) n’arrête pas tout');
  }
  return ko;
}
const MUT = [
  ['deux décimales seulement', "t = t.replace(/^(\\d+\\.\\d{2})0+$/, '$1');", ''],
  ['quatre décimales arrondies', '(\\.\\d{1,2})?$/.test(t)) return null;\n    const c', '(\\.\\d{1,4})?$/.test(t)) return null;\n    const c'],
  ['le montant sans port n’éclaire plus le prix', 'if (prix && hors && protH', 'if (false && prix && hors && protH'],
  ['les autres onglets jamais demandés', '      suivreOnglets(u, d);\n', ''],
  ['un onglet vide demandé', '|| n <= 0 || ongletsLus', '|| ongletsLus'],
  ['la liste jamais demandée seule', 'dernierEspace = { hote: u.origin, faire }; preparerDepart();', 'dernierEspace = { hote: u.origin, faire };'],
  ['seulement depuis la page Achats', '&& !LM.espace.test(u.pathname) && !dernierEspace) {', '&& false) {'],
  ['un 404 hors Achats arrête tout', '!!dernierEspace.doux', 'false'],
  ['la première page redemandée = boucle', '&& !suite && chaines.has(adr)', '&& false'],
  ['un onglet inconnu arrête tout', 'if (t.doux && rep', 'if (false && rep'],
  ['un 403 n’arrête plus', "(rep.status === 400 || rep.status === 404", "(rep.status === 403 || rep.status === 400 || rep.status === 404"],
];
(async () => {
  const src = fs.readFileSync(process.env.AUDIT_EXT ? path.join(process.env.AUDIT_EXT, 'tiers-forme.js') : F, 'utf8');
  const ko = await juger(src); for (const m of ko) console.log('✗ ' + m);
  let faibles = 0;
  if (process.argv.includes('--mutations')) for (const [nom, a, b] of MUT) { if (!src.includes(a)) { console.log('✗ mutation introuvable : ' + nom); faibles++; continue; } const k = await juger(src.replace(a, b)); console.log((k.length ? '✓ rouge : ' : '✗ reste vert : ') + nom); if (!k.length) faibles++; }
  if (ko.length || faibles) process.exit(1);
  console.log('✓ audit-kops-onglets-prix : prix à quatre décimales, annulées lues sans ouvrir leur onglet, Kops lu depuis n’importe quelle page, première page redemandée jamais « partielle »');
  process.exit(0);
})();
