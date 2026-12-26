// ═══════════════════════════════════════════════════════════════════════════
// Banc : LE MÊME NOMBRE, LA MÊME VALEUR, SUR TOUS SES ÉCRANS (6 nov., audit des chiffres)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (6 nov.) : « Plus de fiabilité stp, j'ai pas 20 colis à déposer par exemple, audite tout
// le site. » Mesuré sur sa base le même jour : « à imprimer » valait 5 sur Ma journée (les
// bordereaux PRÊTS, imprimés compris, e-mails seuls) et 4 sur Colis ; le récapitulatif de Colis
// disait 11 colis à envoyer sous une carte à 12 (Vestiaire oublié) ; la Tournée comptait « à
// déposer » une vente qui attend encore son bordereau ; le widget comptait 15 colis à retirer
// quand l'app en comptait 12 (trois e-mails Vinted sans n° de suivi, comptés chacun comme un colis).
//
// Données INVENTÉES (dépôt public), de la VRAIE forme (`orders_sold` + `transaction_user_status`,
// `email_bord_{tx}` avec PDF, `vinted_bords_printed`, `vinted_ship_done`, `vc_ventes`,
// `email_track_*` lus en `meta->>`) :
//   compte_a (111) : 3 ventes « Bordereau envoyé au vendeur » (2 déjà imprimées), 1 « Le paiement a été
//     validé » (sans bordereau), 2 « Commande expédiée » avec leur VIEUX bordereau (jamais touchées
//     « Déposé » : l'état lu de Vinted gagne), 1 litige « colis déposé » en `needs_action`, 1 annulée
//     avec son bordereau, 1 finalisée ;
//   compte_b (222) : 1 « Bordereau envoyé » pas imprimé, 1 cochée « Colis fait » ;
//   compte RETIRÉ (999, absent des comptes liés) : 2 « Bordereau envoyé » — jamais comptées ;
//   Vestiaire : 1 vente à expédier sans bordereau ; un colis Mondial Relay à retirer (e-mail, n° de
//   suivi) et, APRÈS la photo publiée par l'app, un e-mail Vinted « Commande mise à jour » SANS n°.
// Recalcul INDÉPENDANT (ce fichier, sans le code de l'app) :
//   à envoyer = 5 Vinted + 1 Vestiaire = 6 · à imprimer = 2 · à déposer (Tournée) = 4, 2 attendent
//   leur bordereau · à retirer (widget) ≤ la photo de l'app, jamais un colis sans identité en plus.
// On exige, à 390 tactile et 1512 :
//   E. « à envoyer » : Ma journée (case), Colis (carte, onglet, récapitulatif), la barre (badge) et
//      le widget (`api/widget.js` EXÉCUTÉ sur les mêmes lignes) disent 6 ;
//   I. « à imprimer » : Ma journée et la case de Colis disent 2, Ma journée sans « au moins » (elle lit
//      les bordereaux captés) ; le récapitulatif lu dit 2 ;
//   D. la Tournée de dépôt : « 4 colis à déposer · 2 attendent leur bordereau » ;
//   R. le widget, à retirer : jamais plus que la photo de l'app quand le seul « nouveau » colis
//      n'a pas d'identité (dit « au moins ») ;
//   M. chaque chiffre de carte (`data-carte-chiffre` + période) a la MÊME valeur sur tous les écrans
//      qui le montrent (Ma journée, Ventes, Colis, Statistiques) ;
//   Z. aucune erreur de page.
// Juge les data-* et les nombres rendus (§6.4). Lancer : construire dist/, puis
//   node scripts/bancs/chiffres-coherents.cjs     (BANC_PORT 9071, SHOTS=dossier)
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const RACINE = path.join(__dirname, '..', '..');
const DIST = process.env.BANC_DIST || path.join(RACINE, 'dist');
const PORT = Number(process.env.BANC_PORT || 9071);
const SHOTS = process.env.SHOTS || '';
const maintenant = new Date('2026-11-06T17:00:00+01:00');
const MS = maintenant.getTime(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j) => iso(MS - j * J);
const jj = (n) => String(n).padStart(2, '0');
const jourFr = (j) => { const d = new Date(MS + j * J); return `${jj(d.getDate())}/${jj(d.getMonth() + 1)}/${d.getFullYear()}`; };
const jourIso = (j) => { const d = new Date(MS + j * J); return `${d.getFullYear()}-${jj(d.getMonth() + 1)}-${jj(d.getDate())}`; };

const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'compte_a', domain: 'www.vinted.fr', updated_at: iso(MS) },
  { id: 2, vinted_user_id: '222', login: 'compte_b', domain: 'www.vinted.fr', updated_at: iso(MS) },
];
const ENV = 'Bordereau envoyé au vendeur';
const PAYE = 'Le paiement a été validé';
const EXP = "Commande expédiée et en cours d'acheminement ! ";
const DEPOSE = "La livraison n'a pas encore eu lieu - colis déposé en bureau de Poste ou point relais";
// uid, tx, titre, statut, champ machine, âge (j), bordereau PDF, imprimé, coché « Colis fait »
const V = [
  ['111', 9401, 'Spezial bleue 40', ENV, 'needs_action', 2, true, true],
  ['111', 9402, 'Spezial bleue 40', ENV, 'needs_action', 2, true, true],
  ['111', 9403, 'Samba noire 41', ENV, 'needs_action', 1, true, false],
  ['111', 9404, 'Gazelle verte 39', PAYE, 'needs_action', 0.5, false, false],
  ['111', 9405, 'Air Max 90 42', EXP, 'waiting', 5, true, false],
  ['111', 9406, 'Air Max 1 43', EXP, 'waiting', 4, true, true],
  ['111', 9407, 'XT-6 grise 38', DEPOSE, 'needs_action', 9, false, false],
  ['111', 9408, 'Club C 44', 'La commande a été annulée', 'failed', 4, true, false],
  ['111', 9409, 'Forum Low 43', "Commande finalisée - l'acheteur a validé la commande", 'completed', 3, false, false],
  ['222', 9501, 'Handball noire 38', ENV, 'needs_action', 1.5, true, false],
  ['222', 9502, 'Handball noire 38', ENV, 'needs_action', 2.5, true, false, true],
  ['999', 9901, 'Old Skool 41', ENV, 'needs_action', 3, true, false],
  ['999', 9902, 'Old Skool 42', ENV, 'needs_action', 3, true, false],
].map(([uid, tx, titre, status, tus, age, pdf, imprime, fait]) => ({ uid, tx, titre, status, tus, age, pdf, imprime, fait: !!fait }));
// LE RECALCUL INDÉPENDANT (aucune règle de l'app : les cas posés ci-dessus, jugés à la main).
const LIES = new Set(ACCOUNTS.map((a) => a.vinted_user_id));
const aEnvoyerV = V.filter((v) => LIES.has(v.uid) && (v.status === ENV || v.status === PAYE) && !v.fait);
const ATT = { envoyer: aEnvoyerV.length + 1, imprimer: aEnvoyerV.filter((v) => v.pdf && !v.imprime).length,
  deposer: aEnvoyerV.filter((v) => v.pdf).length, attente: aEnvoyerV.filter((v) => !v.pdf).length + 1 };

const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const PHOTO_AT = MS - 3 * 3600e3;   // la photo « à retirer » publiée par l'app, il y a 3 h
const LIGNES = [
  { id: 'main', data: {
    vrm_widget_token: 'jeton-banc',
    vinted_ship_done: Object.fromEntries(V.filter((v) => v.fait).map((v) => [String(v.tx), MS - 20 * 3600e3])),
    vinted_bords_printed: Object.fromEntries(V.filter((v) => v.imprime).map((v) => [String(v.tx), iso(MS - 30 * 3600e3)])),
    vinted_annonce_numeros: Object.fromEntries(V.map((v, i) => [`i${v.tx}`, { numero: String(40 + i), title: v.titre, auto: false, numberedAt: ilYa(40) }])),
    vinted_used_numeros: V.map((_, i) => 40 + i),
    // La photo publiée par l'app (forme du 23 oct.) : 1 colis Mondial Relay à retirer.
    vrm_colis_retirer: { at: PHOTO_AT, total: 1, vus: ['81000001'], vusTx: [], urgents: 0, prets: 1, verif: 0, aVerifier: 0, enVerification: 0, sansCode: 0, finis: [],
      colis: [[jourIso(8), PHOTO_AT - 3600e3, 'mondialrelay', 'e:81000001', 1, '', '']] },
  } },
  ...['111', '222', '999'].map((uid) => ({ id: `harvest_${uid}_orders_sold`, data: { uid, type: 'orders', capturedAt: iso(MS - 3600e3), payload: { my_orders: V.filter((v) => v.uid === uid).map((v) => ({
    transaction_id: v.tx, conversation_id: String(v.tx + 7), title: v.titre, price: { amount: '50.0', currency_code: 'EUR' }, status: v.status, transaction_user_status: v.tus, date: ilYa(v.age), photo: null })) } } })),
  ...['111', '222'].map((uid) => ({ id: `harvest_${uid}_orders_purchased`, data: { uid, type: 'orders', capturedAt: iso(MS - 3600e3), payload: { my_orders: [] } } })),
  ...V.map((v) => ({ id: `harvest_${v.uid}_txn_${v.tx}`, data: { capturedAt: ilYa(0.5), payload: { transaction: { id: v.tx, item_id: `i${v.tx}` } } } })),
  ...V.filter((v) => v.pdf).map((v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: v.uid, filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre,
    receivedAt: ilYa(Math.max(0.2, v.age - 0.2)), pdfB64: PDF_B64, suivi: '4' + String(v.tx).padStart(7, '0'), dateLimite: `${jourFr(5)} à 10:00` } })),
  { id: 'vc_ventes', data: { capturedAt: ilYa(1), ventes: { 7001: { ref: '', date: ilYa(1).slice(0, 19).replace('T', ' '), etat: 'ACTION_NEEDED', aExpedier: true, vuAt: ilYa(1), photo: '', suivi: '', compte: '',
    limite: `${jourIso(3)}T23:59:59+01:00`, montant: { cle: 'sellerEarning', devise: 'EUR', valeur: 120 }, sources: ['ventes', 'a-expedier'], statutVc: 'ship' } } } },
  { id: 'email_track_mondialrelay_81000001', data: { type: 'suivi', carrier: 'mondialrelay', suivi: '81000001', status: 'available', statusLabel: 'Arrivé au point de retrait',
    subject: 'Votre colis 81000001 est disponible dans votre Point Relais', receivedAt: iso(PHOTO_AT - 3600e3), emailAt: iso(PHOTO_AT - 3600e3), arriveLe: iso(PHOTO_AT - 3600e3),
    code: '100001', lieu: 'MAISON DU QUAI, 40 RUE DU QUAI, 35990 CANCALE', limite: jourIso(8), consigne: false, account: 'compte_a', recuSur: ['boite@exemple.fr'] } },
  // Reçu APRÈS la photo : un e-mail Vinted « Commande mise à jour », une conversation, AUCUN n° de suivi.
  { id: 'email_track_autre_conv-0000-banc', data: { type: 'suivi', carrier: 'autre', suivi: '', status: 'available', statusLabel: 'Arrivé au point relais (Vinted)',
    subject: 'Commande mise à jour pour Paire du banc', receivedAt: iso(MS - 3600e3), emailAt: iso(MS - 3600e3), arriveLe: iso(MS - 3600e3), code: null,
    lieu: 'MAISON DU QUAI, 40 RUE DU QUAI, 35990 CANCALE', limite: null, consigne: false, account: '', source: 'vinted-commande', artTitle: 'Paire du banc', conv: 'conv-0000-banc' } },
  { id: 'panel_colis_relais', data: {} },
];

// ── Un PostgREST minimal : id eq/like/in, filtres data->>k (is.null, eq, neq, in, gte, lte), select projeté, Range.
const lire = (o, chemin) => { let v = o; for (const s of chemin) v = v == null ? undefined : v[s]; return v; };
const chemin = (src) => src.replace(/^data(->>|->)/, '').split(/->>|->/).map((x) => x.replace(/^"(.*)"$/, '$1'));
function projette(row, sel) {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'owner') { out[alias] = row.owner || null; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = (row.data && row.data.capturedAt) || iso(MS); continue; }
    const v = lire(row.data, chemin(src));
    out[alias] = v === undefined ? null : (/->>/.test(src) && v != null && typeof v === 'object' ? JSON.stringify(v) : (/->>/.test(src) && v != null ? String(v) : v));
  }
  return out;
}
const reLike = (pat) => require('../_like.cjs').likeRegex(pat);
function teste(val, expr) {
  if (expr === 'is.null') return val == null || val === '';
  if (expr === 'not.is.null') return !(val == null || val === '');
  const sv = val == null ? null : (typeof val === 'object' ? JSON.stringify(val) : String(val));
  let m;
  if ((m = /^eq\.(.*)$/.exec(expr))) return sv === m[1];
  if ((m = /^neq\.(.*)$/.exec(expr))) return sv !== m[1];
  if ((m = /^gte\.(.*)$/.exec(expr))) return sv != null && sv >= m[1];
  if ((m = /^lte\.(.*)$/.exec(expr))) return sv != null && sv <= m[1];
  if ((m = /^gt\.(.*)$/.exec(expr))) return sv != null && sv > m[1];
  if ((m = /^lt\.(.*)$/.exec(expr))) return sv != null && sv < m[1];
  if ((m = /^in\.\((.*)\)$/.exec(expr))) return sv != null && m[1].split(',').map((x) => x.replace(/^"|"$/g, '')).includes(sv);
  if ((m = /^not\.in\.\((.*)\)$/.exec(expr))) return !(sv != null && m[1].split(',').map((x) => x.replace(/^"|"$/g, '')).includes(sv));
  if ((m = /^like\.(.*)$/.exec(expr)) || (m = /^ilike\.(.*)$/.exec(expr))) return sv != null && reLike(m[1]).test(sv);
  return true;
}
function repondre(url, range) {
  const u = metaVersData(decodeURIComponent(url));
  if (/\/rest\/v1\/vinted_accounts/.test(u)) return { status: 200, body: ACCOUNTS };
  if (!/\/rest\/v1\/app_data/.test(u)) return { status: 200, body: [] };
  const q = u.split('?')[1] || '';
  const params = q.split('&').filter(Boolean).map((kv) => { const i = kv.indexOf('='); return [kv.slice(0, i), kv.slice(i + 1)]; });
  if (params.some(([k, v]) => k === 'select' && /^owner/.test(v) && !/vrm_widget_token/.test(v))) return { status: 400, body: { message: 'column app_data.owner does not exist' } };
  let L = LIGNES.slice(); let sel = null, limit = null;
  for (const [k, v] of params) {
    if (k === 'select') sel = v;
    else if (k === 'limit') limit = Number(v);
    else if (k === 'id') L = L.filter((r) => teste(r.id, v));
    else if (/^data(->|->>)/.test(k)) L = L.filter((r) => teste(lire(r.data, chemin(k)), v));
  }
  const total = L.length; let from = 0, to = Math.min(total, 1000) - 1;
  const mr = /^(\d+)-(\d+)$/.exec(range || '');
  if (mr) { from = Number(mr[1]); to = Math.min(Number(mr[2]), from + 999, total - 1); }
  let page = L.slice(from, to + 1); if (limit != null) page = page.slice(0, limit);
  return { status: 200, body: page.map((r) => projette(r, sel)), headers: { 'content-range': `${from}-${from + page.length - 1}/${total}` } };
}

let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });

async function ouvrir(b, vp, tab, natif = false) {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', JSON.stringify(true)); } catch (_) {} });
  // (24 nov., main-vert) `natif` : le design que voit Julien (VRM natif) — sans ce choix, la garde réseau des bancs (chargée par la CI)
  // sert le DOM d'avant le 17 nov. (échafaudage) ; Ma journée y est jugée là où le vendeur la voit.
  if (natif) await pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => {
    const u = r.request().url();
    if (/\/rest\/v1\//.test(u)) return r.fallback();
    return ['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' });
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(); const h = { 'access-control-allow-origin': '*' };
    if (req.method() !== 'GET' && req.method() !== 'HEAD') return route.fulfill({ status: 201, contentType: 'application/json', headers: h, body: '[]' });
    const x = repondre(req.url(), req.headers()['range']);
    return route.fulfill({ status: x.status, contentType: 'application/json', headers: { ...h, ...(x.headers || {}) }, body: JSON.stringify(x.body) });
  });
  await pg.route(/localhost:\d+\/api\//, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await pg.goto(`http://localhost:${PORT}/?tab=${tab}`, { waitUntil: 'domcontentloaded' });
  return { ctx, pg, errs, tel };
}
const attendre = (pg, f, arg, ms = 30000) => pg.waitForFunction(f, arg, { timeout: ms }).then(() => true).catch(() => false);
const attr = (pg, sel, a) => pg.evaluate(([s, x]) => { const e = document.querySelector(s); return e ? e.getAttribute(x) : null; }, [sel, a]);
const cartes = (pg) => pg.evaluate(() => [...document.querySelectorAll('[data-carte-chiffre]')].map((e) => ({ id: e.getAttribute('data-carte-chiffre'), p: e.getAttribute('data-carte-p') || '', v: e.getAttribute('data-carte-valeur'), page: e.getAttribute('data-carte-page') || '' })));
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }).catch(() => {}); };

// ── Le widget, EXÉCUTÉ (§4.10) sur les mêmes lignes.
async function widget() {
  process.env.VAPID_PRIVATE_KEY = 'banc';
  // (8 nov.) Une clé de service FICTIVE (jamais la vraie : fetch est simulé) : depuis le 7 nov., sans clé
  // de service le widget répond 503 « configuration incomplète » (api/_lib/cle-service.js), comme il le doit.
  process.env.SUPABASE_SERVICE_KEY = 'banc-cle-service';
  const vrai = global.fetch, vraiNow = Date.now;
  global.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (!u.includes('/rest/v1/')) return new Response('{}', { status: 404 });
    if ((opts.method || 'GET') !== 'GET') return new Response('', { status: 201 });
    const hs = opts.headers || {}; const x = repondre(u, hs.Range || hs.range || null);
    return new Response(JSON.stringify(x.body), { status: x.status, headers: { 'content-type': 'application/json', ...(x.headers || {}) } });
  };
  Date.now = () => MS;
  try {
    const w = (await import('file://' + path.join(RACINE, 'api', 'widget.js'))).default;
    const r = { code: null, corps: null, status(n) { this.code = n; return this; }, json(o) { this.corps = o; return this; }, setHeader() {}, end() { return this; } };
    await w({ method: 'GET', headers: {}, query: { k: 'jeton-banc' } }, r);
    return r;
  } finally { global.fetch = vrai; Date.now = vraiNow; }
}

(async () => {
  console.log(`Recalcul indépendant : à envoyer ${ATT.envoyer} · à imprimer ${ATT.imprimer} · à déposer ${ATT.deposer} (+${ATT.attente} sans bordereau)`);
  console.log('── Le widget (api/widget.js exécuté)');
  try {
    const w = await widget();
    const s = (w.corps && w.corps.ship) || {};
    dit(w.code === 200 && s.total === ATT.envoyer, `E widget : ${ATT.envoyer} colis à envoyer (ni le compte retiré, ni le coché « Colis fait », ni les ventes « expédiée » au vieux bordereau, ni l'annulée)`, `HTTP ${w.code} · ${s.total}`);
    dit(w.corps && w.corps.pickup === 1 && w.corps.pickupAuMoins === true, 'R widget : un e-mail sans n° de suivi reçu après la photo n’ajoute AUCUN colis à retirer (1, « au moins »)', `pickup=${w.corps && w.corps.pickup} auMoins=${w.corps && w.corps.pickupAuMoins}`);
  } catch (e) { dit(false, 'le widget s’exécute', String(e && e.message || e).slice(0, 200)); }

  srv.listen(PORT);
  const b = await chromium.launch({ executablePath: fs.existsSync('/opt/pw-browsers/chromium') ? '/opt/pw-browsers/chromium' : undefined, args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  const vues = [{ width: 390, height: 844 }, { width: 1512, height: 982 }];
  try {
    for (const vp of vues) {
      const T = vp.width;
      console.log(`── ${T} px`);
      const toutes = [];
      // Ma journée
      { const { ctx, pg, errs } = await ouvrir(b, vp, 'journee', true);
        // (24 nov., main-vert) Ma journée NATIVE (src/natif/ecrans/Aujourdhui.jsx) : « Imprimer N » est LE plein de la carte Colis
        // (`data-v2-principal` = les bordereaux reçus pas encore imprimés, `data-v2-principal-exact`) ; l'ancienne case
        // `data-journee-a-imprimer` n'est plus rendue. Même règle : N exact, jamais les prêts déjà imprimés.
        const AI = '[data-journee-a-imprimer], [data-v2-principal]';
        // « À envoyer » : la case de la carte Colis (`data-v2-cj-ligne="envoyer"`, `data-v2-cj-n`) — l'ancienne tuile `data-tuile`.
        const ENV = '[data-tuile="envoyer"], [data-v2-cj-ligne="envoyer"]';
        const nEnv = (pg) => pg.evaluate((ENV) => { const e = [...document.querySelectorAll(ENV)].find((x) => x.getClientRects().length) || document.querySelector(ENV); return e ? (e.getAttribute('data-n') || e.getAttribute('data-v2-cj-n') || null) : null; }, ENV);
        // (8 déc., maquette v3 de Julien) Au téléphone, Aujourd'hui = alerte · Porte-monnaie · Chiffres · Dernières ventes, RIEN d'autre :
        // ni « Ce matin » (à envoyer) ni « Imprimer N » n'y sont plus — ils vivent dans Ventes (onglet « À envoyer N », « Imprimer N
        // bordereaux »), où E et I sont jugés plus bas avec les MÊMES nombres (6 et 2), et dans la pastille de Ventes de la barre.
        // On juge donc qu'Aujourd'hui ne les montre PAS au téléphone ; à l'ordinateur, tout est jugé comme avant.
        // (14 déc., ordi-sobre — Julien : « pareil que l'iPhone ») À l'ordinateur aussi, Aujourd'hui est la v4 (maquette 50) : c'est
        // l'ÉCRAN qui décide (`data-v4-journee`), plus la largeur ; un build d'avant (ancienne grille) garde ses contrôles.
        if (T >= 760) await attendre(pg, ([ENV]) => !!(document.querySelector('[data-v4-journee]') || document.querySelector(ENV)), [ENV], 40000);
        const journeeV4 = T < 760 || await pg.evaluate(() => !!document.querySelector('[data-v4-journee]'));
        if (journeeV4) {
          await attendre(pg, () => !!document.querySelector('[data-v3-journee] [data-v2-bloc="chiffres"]'), null, 40000);
          // (9 déc., maquette v4 01) Aujourd'hui v4 porte de nouveau LE bouton blanc « Imprimer N bordereaux » : N = les reçus pas
          // encore imprimés, exact, le MÊME que Ventes (I) ; « à envoyer » n'y est toujours pas (il est dans Ventes, jugé plus bas).
          const v4 = T >= 760 || await pg.evaluate(() => !!document.querySelector('[data-v4-rond]'));
          // (11 déc., CI de la PR #1934 : {"n":"2","ex":"0"} sous charge) « exact » arrive avec les bordereaux LUS : on attend l'état
          // RÉEL (§6.5), comme à 1512 — resté « 0 » au bout du délai, le contrôle ci-dessous reste rouge.
          if (v4) await attendre(pg, () => { const a = [...document.querySelectorAll('[data-v2-principal]')].find((x) => x.getClientRects().length); return !!a && a.getAttribute('data-v2-principal-exact') === '1'; }, null, 40000);
          const vu = await pg.evaluate(([AI, ENV]) => { const vis = (x) => x.getClientRects().length > 0; const a = [...document.querySelectorAll(AI)].filter(vis);
            return { ai: a.length, n: a[0] ? a[0].getAttribute('data-v2-principal') : null, ex: a[0] ? a[0].getAttribute('data-v2-principal-exact') : null, env: [...document.querySelectorAll(ENV)].filter(vis).length }; }, [AI, ENV]);
          if (v4) dit(vu.ai === 1 && vu.n === String(ATT.imprimer) && vu.ex === '1' && vu.env === 0, `${T} I Ma journée (téléphone, maquette v4) : « Imprimer ${ATT.imprimer} » exact, une fois ; « à envoyer » dit dans Ventes`, JSON.stringify(vu));
          else dit(vu.ai + vu.env === 0, `${T} E/I Ma journée (téléphone, maquette v3) : ni « à envoyer » ni « à imprimer » — dits dans Ventes`, vu);
        } else {
        await attendre(pg, ([AI, ENV]) => { const e = [...document.querySelectorAll(ENV)].find((x) => x.getClientRects().length) || document.querySelector(ENV); const a = [...document.querySelectorAll(AI)].find((x) => x.getClientRects().length); return e && (e.getAttribute('data-n') || e.getAttribute('data-v2-cj-n')) && a && (a.getAttribute('data-exact') === '1' || a.getAttribute('data-v2-principal-exact') === '1'); }, [AI, ENV], 40000);
        const n = await nEnv(pg);
        dit(n === String(ATT.envoyer), `${T} E Ma journée : ${ATT.envoyer} colis à envoyer`, n);
        const { ai, ex } = await pg.evaluate((AI) => { const a = [...document.querySelectorAll(AI)].find((x) => x.getClientRects().length); return a ? { ai: a.getAttribute('data-journee-a-imprimer') || a.getAttribute('data-v2-principal'), ex: a.getAttribute('data-exact') || a.getAttribute('data-v2-principal-exact') } : { ai: null, ex: null }; }, AI);
        dit(ai === String(ATT.imprimer) && ex === '1', `${T} I Ma journée : ${ATT.imprimer} à imprimer (pas encore imprimés), exact — jamais les prêts déjà imprimés`, `${ai} exact=${ex}`);
        }
        toutes.push(...(await cartes(pg)).map((c) => ({ ...c, ecran: 'journee' })));
        await shot(pg, `chiffres-journee-${T}`);
        dit(!errs.length, `${T} Z Ma journée sans erreur`, errs.slice(0, 2).join(' | '));
        await ctx.close(); }
      // Colis
      { const { ctx, pg, errs } = await ouvrir(b, vp, 'cat_bord');
        // (intégration g1) DJ3 : `cat_bord` ouvre Ventes · À expédier ; la grande carte de Colis n'y est plus redite
        // (Ventes porte SA carte, « à envoyer » = `aposter`), ses autres cases sont la ligne `data-colis-resume`.
        await attendre(pg, () => { const e = document.querySelector('[data-fu-colis-envoyer]') || document.querySelector('[data-carte-chiffre="aposter"]'); return !!e && !!document.querySelector('[data-colis-onglet-choix="envoyer"]'); }, null, 40000);
        await pg.click('[data-colis-onglet-choix="envoyer"]').catch(() => {});
        await attendre(pg, () => !!document.querySelector('[data-colis-recap]'), null, 20000);
        // (27 nov., CI de la PR #1451 : « onglet [vide] » à 1512 sous charge) Le nombre de l'onglet arrive avec les ventes LUES
        // (`nEnvP` : null tant qu'il n'est pas su ⇒ attribut vide). On attend l'état RÉEL (§6.5), jamais un délai fixe ; resté
        // vide après 20 s, le contrôle le dit rouge comme avant.
        await attendre(pg, () => { const o = document.querySelector('[data-colis-onglet-choix="envoyer"]'); return !!o && (o.getAttribute('data-colis-onglet-n') || '') !== ''; }, null, 20000);
        // (10 déc., quatre cases) le nombre « À envoyer » (en-tête de la liste / choix sous En cours) arrive avec la publication des colis.
        await attendre(pg, () => { const o = document.querySelector('[data-vq-envoyer-n]'); return !o || (o.getAttribute('data-vq-envoyer-n') || '') !== ''; }, null, 20000);
        await pg.waitForTimeout(800);
        const carte = (await attr(pg, '[data-fu-colis-envoyer]', 'data-fu-colis-envoyer')) ?? (await attr(pg, '[data-carte-chiffre="aposter"]', 'data-carte-valeur'));
        // (10 déc. après-midi, quatre cases) « En cours » compte à envoyer + en route + autres (une autre notion, un autre nom) : le
        // nombre « À envoyer » est l'en-tête de sa liste (téléphone) ou le choix « À envoyer » sous En cours (ordinateur), `data-vq-envoyer-n`.
        const ong = (await attr(pg, '[data-vq-envoyer-n]', 'data-vq-envoyer-n')) ?? (await attr(pg, '[data-colis-onglet-choix="envoyer"]', 'data-colis-onglet-n'));
        const rec = await attr(pg, '[data-colis-recap]', 'data-colis-recap');
        // (24 nov., main-vert) La barre NATIVE (BarreOnglets, colonne latérale) porte le nombre en pastille (`.n-pastille`) sur
        // l'entrée de Ventes (`data-nav-entree="ventes"`) ; l'ancienne barre le portait en `data-badge-n`.
        const badge = await pg.evaluate(() => [...[...document.querySelectorAll('[data-badge-n]')].map((x) => x.getAttribute('data-badge-n')),
          ...[...document.querySelectorAll('[data-nav-entree="ventes"] .n-pastille')].filter((x) => x.getClientRects().length).map((x) => (x.textContent || '').replace(/\D/g, ''))]);
        dit(carte === String(ATT.envoyer) && ong === String(ATT.envoyer) && rec === String(ATT.envoyer), `${T} E Colis : carte, onglet et récapitulatif disent ${ATT.envoyer}`, `carte ${carte} · onglet ${ong} · récap ${rec}`);
        // (9 déc., maquette v4) Au téléphone v4, la barre du bas n'a AUCUNE pastille (le nombre est dans l'écran : l'onglet
        // « À envoyer N » de Ventes, jugé juste au-dessus) : alors aucune pastille visible ; ailleurs, la pastille dit le nombre.
        // ⚠️ (24 déc., nav « comme Boursorama ») « Ventes » n'est plus une entrée du NIVEAU 1 (barre = Aujourd'hui · sites · Stock · Argent) :
        // la barre ne porte donc plus le nombre « à envoyer ». Dans un espace, l'onglet « Ventes » ne porte qu'une pastille de nouveauté
        // (`DiodeEspace`, sans chiffre), jamais ce nombre. Le nombre vit dans l'écran (carte, onglet, récapitulatif, jugés au-dessus = 6) :
        // à 1512 comme au téléphone, on vérifie qu'AUCUN nombre « à envoyer » ne traîne dans la barre et que l'onglet « À envoyer » dit 6.
        // `badge` ne retient qu'un nombre ÉGAL à « à envoyer » (une pastille de nouveauté d'une autre valeur n'est pas ce nombre).
        const sansPastille = T < 760 ? await pg.evaluate(() => !!document.querySelector('[data-v4-rond]')) : true;
        if (sansPastille) dit(!badge.includes(String(ATT.envoyer)) && ong === String(ATT.envoyer), `${T} E la barre ne porte pas le nombre « à envoyer » (Ventes n'est plus un onglet du niveau 1) ; l'onglet « À envoyer » dit ${ATT.envoyer}`, JSON.stringify({ badge, ong }));
        else dit(badge.includes(String(ATT.envoyer)), `${T} E la barre (badge de Colis) dit ${ATT.envoyer}`, JSON.stringify(badge));
        const imp = await pg.evaluate(() => { const e = document.querySelector('[data-carte-chiffre="imprimer"]'); if (e) return e.getAttribute('data-carte-valeur'); const r = document.querySelector('[data-colis-resume="ventes"] [data-colis-resume-case="imprimer"]'); if (r) return r.getAttribute('data-n'); const b = document.querySelector('[data-colis-barre-btn="imprimer"][data-imprimer-prets]'); return b ? b.getAttribute('data-imprimer-prets') : null; });
        dit(imp === String(ATT.imprimer), `${T} I Colis : la case « À imprimer » dit ${ATT.imprimer}`, imp);
        const recTxt = await pg.evaluate(() => { const e = document.querySelector('[data-colis-recap-texte]'); return e ? e.textContent : ''; });
        const mImp = /(\d+)\s+bordereaux?\s+à imprimer/.exec(recTxt);
        dit(!!mImp && Number(mImp[1]) === ATT.imprimer, `${T} I le récapitulatif lu dit ${ATT.imprimer} à imprimer`, recTxt.replace(/\s+/g, ' ').slice(0, 140));
        toutes.push(...(await cartes(pg)).map((c) => ({ ...c, ecran: 'cat_bord' })));
        // (24 nov., main-vert) Décision « 4 oui » de Julien (20 nov., docs/passation/2026-11-20-chasse-bugs-2.md) : la tournée de
        // dépôt et « Je dépose » sont RETIRÉS (garde : audit-depose-retire). Le nombre « à déposer » n'a donc plus d'écran : la règle
        // portée est qu'aucun écran ne montre un « N colis à déposer » qu'il ne peut plus tenir (un chiffre sans source est faux).
        const dep = await pg.evaluate(() => ({ bouton: !!document.querySelector('[data-tournee-ouvrir]'), texte: (/\d+\s+colis à déposer/.exec(document.body.innerText) || [''])[0] }));
        dit(!dep.bouton && !dep.texte, `${T} D aucune « tournée » ni « N colis à déposer » (retirés le 20 nov.)`, JSON.stringify(dep));
        await shot(pg, `chiffres-tournee-${T}`);
        dit(!errs.length, `${T} Z Colis sans erreur`, errs.slice(0, 2).join(' | '));
        await ctx.close(); }
      // Ventes et Statistiques : leurs cartes (pour la règle M)
      for (const tab of ['ventes', 'dashboard']) {
        const { ctx, pg, errs } = await ouvrir(b, vp, tab);
        await attendre(pg, () => document.querySelectorAll('[data-carte-chiffre]').length > 0, null, 30000);
        // (27 nov., rouge en CI chargée : « 0 chiffre(s) montré(s) sur plusieurs écrans ») La carte s'annonce à l'écran
        // (src/AttenteEcran.jsx, essentiel `carte`) : tant qu'elle prépare ses chiffres, l'écran est derrière son attente
        // (`data-attente` ≠ `pret`) et ses cases n'ont pas encore leur valeur — lues après 2,5 s fixes sous charge, elles étaient
        // vides et M n'avait rien à comparer. On attend que l'écran dise ses données TOUTES là (`pret`, 30 s au plus).
        await attendre(pg, (tab) => { const h = [...document.querySelectorAll('.vrm-attente')].find((x) => x.getAttribute('data-attente-ecran') === tab);
          return !h || h.getAttribute('data-attente') === 'pret'; }, tab, 30000);
        await pg.waitForTimeout(2500);
        toutes.push(...(await cartes(pg)).map((c) => ({ ...c, ecran: tab })));
        dit(!errs.length, `${T} Z ${tab} sans erreur`, errs.slice(0, 2).join(' | '));
        await ctx.close();
      }
      if (process.env.BANC_DEBUG) console.log(JSON.stringify(toutes));
      // M — le même chiffre (id + période) a la même valeur partout.
      const par = new Map();
      for (const c of toutes) { if (c.v == null || c.v === '') continue; const k = c.id + '|' + c.p; if (!par.has(k)) par.set(k, []); par.get(k).push(c); }
      const ecarts = [...par.entries()].filter(([, l]) => new Set(l.map((c) => c.v)).size > 1);
      const communs = [...par.entries()].filter(([, l]) => new Set(l.map((c) => c.ecran)).size > 1).length;
      dit(communs > 0 && !ecarts.length, `${T} M chaque chiffre de carte a la même valeur sur tous ses écrans (${communs} chiffre(s) montré(s) sur plusieurs écrans)`,
        ecarts.map(([k, l]) => `${k}: ${l.map((c) => c.ecran + '=' + c.v).join(' ')}`).join(' ; '));
    }
  } finally { await b.close(); srv.close(); }
  console.log(`\n${ko ? '❌' : '✅'} chiffres-coherents : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
