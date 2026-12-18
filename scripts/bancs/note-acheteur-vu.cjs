// ════════════════════════════════════════════════════════════════════════════
//  BANC « NOTE DE L'ACHETEUR VU » (17 déc., capte-tout, ext. 5.692.0)
//  La fiche d'une vente (Ventes) montre la note d'un membre ouvert sur vinted.fr : l'identifiant de l'acheteur vient de
//  la conversation de la vente (`harvest_{uid}_conv_{conv}`, opposite_user.id), la note de `harvest_{uid}_membres.notes`
//  (projetées, jamais select=data). Jamais vu par son identifiant ⇒ rien du tout (un pseudo posé comme clé est un piège).
//  Le « monde » est celui de ventes-verre.cjs (recopié : données INVENTÉES, dépôt public). 390 et 1512, clair et sombre.
//  Lancer : construire dist/, puis node scripts/bancs/note-acheteur-vu.cjs   (BANC_PORT, SHOTS=dossier, BANC_SEUL=390c,1512s…)
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const path = require('path');
let chromium;
try { ({ chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'))); }
catch (_) { ({ chromium } = require('playwright')); }
const { metaVersData } = require('./_meta.cjs');
const fs = require('fs'), http = require('http');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT || 9187);
const BASE = process.env.BANC_URL || `http://localhost:${PORT}`;
const SHOTS = process.env.SHOTS || '';
const SEUL = process.env.BANC_SEUL ? process.env.BANC_SEUL.split(',') : null;
const maintenant = new Date(2026, 10, 15, 14, 15, 0);
const MS = maintenant.getTime(), J = 864e5;
const iso = (t) => new Date(t).toISOString();
const ilYa = (j) => iso(MS - j * J);
const ACCOUNTS = [
  { id: 1, vinted_user_id: '111', login: 'shop_nord', domain: 'www.vinted.fr', updated_at: iso(MS) },
  { id: 2, vinted_user_id: '222', login: 'kicks_sud', domain: 'www.vinted.fr', updated_at: iso(MS) },
];
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="80" height="80"><rect width="80" height="80" fill="#e8eef5"/><path d="M10 52 Q30 30 50 44 L72 46 L72 58 L10 58Z" fill="#c62828"/></svg>');
// tx, titre, compte, N°, prix, âge (j), suivi (sa forme dit le transporteur), limite lue (jj/mm/aaaa à hh:mm), taille, acheteur
const V = [
  { tx: 9103, titre: 'Nike Cortez', uid: '111', num: '103', prix: '60.0', age: 2, suivi: 'XW103456789TS', limite: '17/11/2026 à 12:00', taille: '38', ach: 'paul_r', conv: 77103 },
  { tx: 9110, titre: 'Nike Cortez', uid: '222', num: '110', prix: '65.0', age: 1, suivi: '41103456', limite: '18/11/2026 à 12:00', taille: '41', ach: 'lea.b' },
  // (16 nov., relier-fiable) la vente écrit sa couleur : l'achat n'est proposé que « très probable » (taille ET couleur).
  { tx: 9119, titre: 'Nike Terminator Low rose', uid: '111', num: '119', prix: '110.0', age: 0.2, suivi: '42119456', limite: '19/11/2026 à 12:00', taille: '36', ach: 'nina.k', conv: 77119 },
];
const PARTIS = [
  { tx: 9146, titre: 'Adidas Samba OG', uid: '111', num: '146', prix: '80.0', age: 4, status: 'Colis en transit', tus: 'waiting' },
  { tx: 9172, titre: 'Nike Air Max 90', uid: '222', num: '172', prix: '85.0', age: 6, status: 'Colis livré', tus: 'waiting' },
  { tx: 9181, titre: 'New Balance 574', uid: '111', num: '181', prix: '70.0', age: 9, status: 'Commande finalisée', tus: 'completed' },
];
const ATTENDU_OU = { 103: 'Étagère A|1|3', 110: 'Étagère A|3|2', 119: 'Étagère A|5|3' };
const PDF_B64 = fs.readFileSync(path.join(__dirname, 'bordereau-test.b64'), 'utf8').trim();
const MEUBLES = [{ id: 'mA', name: 'Étagère A', cols: 3, rows: 5 }];
const SLOTS = { 103: { m: 'mA', i: 2 }, 110: { m: 'mA', i: 7 }, 119: { m: 'mA', i: 14 } };
const commande = (v, partie) => ({ transaction_id: v.tx, title: v.titre, price: { amount: v.prix, currency_code: 'EUR' }, status: partie ? v.status : 'Le paiement a été validé',
  transaction_user_status: partie ? v.tus : 'needs_action', date: ilYa(v.age), size_title: v.taille || undefined, user_login: v.ach || 'acheteur_x', photo: { url: PHOTO }, ...(v.conv ? { conversation_id: v.conv } : {}) });
const lignes = (sombre) => [
  { id: 'main', data: { vinted_dark: sombre, vinted_used_numeros: [...V, ...PARTIS].map((v) => Number(v.num)), vrm_meubles: MEUBLES, vrm_slots: SLOTS,
    vinted_annonce_numeros: Object.fromEntries([...V, ...PARTIS].map((v) => [`i${v.tx}`, { numero: v.num, title: v.titre, auto: false, numberedAt: ilYa(30), ...(v.taille ? { size: v.taille } : {}) }])) } },
  ...['111', '222'].map((u) => ({ id: `harvest_${u}_orders_sold`, data: { capturedAt: iso(MS - 600e3), payload: { my_orders: [
    ...V.filter((v) => v.uid === u).map((v) => commande(v, false)), ...PARTIS.filter((v) => v.uid === u).map((v) => commande(v, true)) ] } } })),
  // Un achat INVENTÉ qui ressemble à la vente N°119 (même marque, mots du modèle, taille, acheté avant la mise en ligne) :
  // la règle de liaison (src/liaisonAchat.js) le PROPOSE sur la fiche de la vente ; rien n'est relié sans son toucher.
  { id: 'harvest_111_orders_purchased', data: { capturedAt: iso(MS - 600e3), payload: { my_orders: [{ transaction_id: 7001, title: 'Nike Terminator Low rose 36', price: { amount: '70.0', currency_code: 'EUR' }, status: 'Commande finalisée', transaction_user_status: 'completed', date: ilYa(40), photo: { url: PHOTO } }] } } },
  { id: 'harvest_222_orders_purchased', data: { capturedAt: iso(MS - 600e3), payload: { my_orders: [] } } },
  // (17 déc., capte-tout) La NOTE de l'acheteur vu sur vinted.fr : la conversation de la vente porte SON identifiant ;
  // `harvest_111_membres.notes` a la note de nina.k (5551119) ; le PSEUDO de paul_r posé comme clé est un piège (un nom
  // n'est jamais une identité) : sa vente ne montre rien.
  { id: 'harvest_111_conv_77119', data: { capturedAt: ilYa(0.2), payload: { conversation: { id: 77119, opposite_user: { id: 5551119, login: 'nina.k' }, transaction: { id: 9119 } } } } },
  { id: 'harvest_111_conv_77103', data: { capturedAt: ilYa(2), payload: { conversation: { id: 77103, opposite_user: { id: 5551103, login: 'paul_r' }, transaction: { id: 9103 } } } } },
  { id: 'harvest_111_membres', data: { capturedAt: ilYa(0.1), nItems: 2, payload: { m: {}, notes: { 5551119: { rep: 0.98, n: 120, at: ilYa(0.1) }, paul_r: { rep: 1, n: 5, at: ilYa(0.1) } } } } },
  ...[...V, ...PARTIS].map((v) => ({ id: `harvest_${v.uid}_txn_${v.tx}`, data: { capturedAt: ilYa(0.1), payload: { transaction: { id: v.tx, item_id: `i${v.tx}`, ...(v.tus === 'completed' ? { status: 450 } : {}) } } } })),
  ...V.map((v) => ({ id: 'email_bord_' + v.tx, data: { transaction: String(v.tx), uid: v.uid, filename: `bordereau-${v.tx}.pdf`, modele: v.titre, article: v.titre, receivedAt: ilYa(Math.max(0.1, v.age - 0.1)), pdfB64: PDF_B64, suivi: v.suivi, dateLimite: v.limite } })),
  { id: 'email_track_mondialrelay_81000001', data: { type: 'suivi', carrier: 'mondialrelay', suivi: '81000001', status: 'available', statusLabel: 'Arrivé au point de retrait', subject: 'Votre colis 81000001 est disponible dans votre Point Relais', receivedAt: ilYa(0.3), emailAt: ilYa(0.3), arriveLe: ilYa(0.3), code: 'K48291', lieu: 'TABAC DE LA GARE, 12 RUE EXEMPLE, 35000 RENNES', limite: '2026-11-19', consigne: false, account: 'shop_nord', recuSur: ['boite@exemple.fr'] } },
  { id: 'panel_colis_relais', data: {} },
];
let ko = 0, ok = 0;
const rouges = [];
const dit = (c, m, d) => { if (c) ok++; else { ko++; rouges.push(m); } console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2', '.mjs': 'text/javascript', '.webp': 'image/webp' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance avec BANC_PORT=…'); process.exit(1); });
const projette = (row, sel) => {
  if (!sel || sel === '*') return row;
  const out = {};
  for (const part of sel.split(',')) {
    const m = /^(?:([^:]+):)?(.+)$/.exec(part.trim()); if (!m) continue;
    const src = m[2], alias = m[1] || src.split(/->>|->/).pop();
    if (src === 'id') { out[alias] = row.id; continue; }
    if (src === 'data') { out[alias] = row.data; continue; }
    if (src === 'updated_at') { out[alias] = iso(MS); continue; }
    let v = row.data; for (const seg of src.replace(/^data(->>|->)/, '').split(/->>|->/)) v = v == null ? null : v[seg];
    out[alias] = v == null ? null : (/->>/.test(src) && typeof v !== 'string' && typeof v !== 'object' ? String(v) : v);
  }
  return out;
};

async function ouvrir(b, vp, sombre, ou = '?tab=ventes') {
  const tel = vp.width < 600;
  const ctx = await b.newContext({ viewport: vp, colorScheme: sombre ? 'dark' : 'light', ...(tel ? { isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : {}) });
  const pg = await ctx.newPage();
  const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
  const LIGNES = lignes(sombre);
  const mainData = LIGNES[0].data;
  await pg.clock.install({ time: maintenant });
  await pg.addInitScript(({ s, m }) => {
    try {
      localStorage.setItem('vrm_acces_direct', '1'); localStorage.setItem('vrm_visite_vue', JSON.stringify(true)); localStorage.setItem('vinted_dark', JSON.stringify(s));
      if (!sessionStorage.getItem('banc_init')) {
        sessionStorage.setItem('banc_init', '1');
        for (const k of ['vinted_annonce_numeros', 'vinted_used_numeros', 'vrm_meubles', 'vrm_slots']) localStorage.setItem(k, JSON.stringify(m[k]));
      }
    } catch (_) {}
  }, { s: sombre, m: mainData });
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font', 'script'].includes(r.request().resourceType()) ? r.abort() : r.continue()));
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request();
    const u = decodeURIComponent(metaVersData(req.url()));
    const h = { 'access-control-allow-origin': '*' };
    const j = (d) => route.fulfill({ status: 200, contentType: 'application/json', headers: h, body: JSON.stringify(d) });
    if (req.method() !== 'GET') return route.fulfill({ status: 201, contentType: 'application/json', headers: h, body: '[]' });
    if (/select=owner/.test(u)) return route.fulfill({ status: 400, contentType: 'application/json', headers: h, body: '{"m":1}' });
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(ACCOUNTS);
    const sel = (/[?&]select=([^&]*)/.exec(u) || [])[1] || null;
    const forme = (r) => (sel && sel !== 'data,updated_at,cap:data->>capturedAt' && !/^id,data/.test(sel)) ? projette(r, sel) : ({ ...r, updated_at: r.data.capturedAt || iso(MS), cap: r.data.capturedAt });
    const filtres = [...u.matchAll(/[?&]data->>([a-zA-Z]+)=(not\.)?is\.null/g)].map((m) => ({ k: m[1], non: !!m[2] }));
    const passe = (r) => filtres.every((f) => (f.non ? r.data[f.k] != null : r.data[f.k] == null));
    const inn = /id=in\.\(([^)]*)\)/.exec(u);
    if (inn) { const ids = inn[1].split(','); return j(LIGNES.filter((r) => ids.includes(r.id) && passe(r)).map(forme)); }
    const eq = /id=eq\.([^&]*)/.exec(u);
    if (eq) return j(LIGNES.filter((r) => r.id === eq[1] && passe(r)).map(forme));
    const lk = /id=like\.([^&]*)/.exec(u);
    if (lk) { const re = new RegExp('^' + lk[1].replace(/[.]/g, '\\.').replace(/[*%]/g, '.*') + '$'); return j(LIGNES.filter((r) => re.test(r.id) && passe(r)).map(forme)); }
    return j([]);
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"pret":true}' }));
  ctx.on('page', (p) => { if (p !== pg) p.close().catch(() => {}); });
  await pg.goto(`${BASE}/${ou}`, { waitUntil: 'domcontentloaded' });
  await pg.waitForFunction(() => /Nike Terminator/.test(document.body.innerText || ''), null, { timeout: 45000 }).catch(() => {});
  await pg.waitForTimeout(1200);
  return { ctx, pg, errs, tel };
}
const shot = async (pg, nom) => { if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, nom + '.png') }); };
// Ouvre la fiche de la vente dont la rangée porte ce titre (la rangée entière se touche).
const FICHE = '[data-vn-v4-faits], [data-vv-fiche-vente], [data-vn-detail], .n-faits';
// La rangée par l'IDENTITÉ de la vente (son n° de transaction dans `data-vn-rang`), jamais par son titre.
const ouvrirFiche = async (pg, tx) => {
  const r = pg.locator(`[data-vn-rang*="${tx}"]`).filter({ visible: true }).first();
  await r.scrollIntoViewIfNeeded().catch(() => {});
  await r.click().catch(() => {});
  await pg.waitForSelector(FICHE, { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(400);
};
// La note vue, visible, dans la fiche ouverte (jamais compter une note cachée derrière la liste).
const noteVisible = (pg) => pg.evaluate(() => { const vus = [...document.querySelectorAll('[data-note-membre]')].filter((z) => { const q = z.getBoundingClientRect(); return q.width > 0 && q.height > 0; });
  const fiche = !!document.querySelector('[data-vn-v4-faits], [data-vv-fiche-vente], .n-faits');
  if (!vus.length) return { fiche, n: 0 };
  const z = vus[0]; const e = z.querySelector('[data-note-etoiles]'); const q = z.getBoundingClientRect();
  return { fiche, n: vus.length, et: e ? e.getAttribute('data-note-etoiles') : '', chiffres: (z.innerText.match(/\d+/g) || []).map(Number), dedans: q.left >= -0.5 && q.right <= window.innerWidth + 0.5,
    rangee: !!z.closest('[role="listitem"]') }; });
(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  if (!process.env.BANC_URL) await new Promise((r) => srv.listen(PORT, r));
  const b = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const [nom, vp, sombre] of [['390-clair', { width: 390, height: 844 }, false], ['390-sombre', { width: 390, height: 844 }, true], ['1512-clair', { width: 1512, height: 982 }, false], ['1512-sombre', { width: 1512, height: 982 }, true]]) {
      if (SEUL && !SEUL.includes(nom.replace('-clair', 'c').replace('-sombre', 's'))) continue;
      console.log(`\n── ${nom}`);
      const { ctx, pg, errs } = await ouvrir(b, vp, sombre);
      await shot(pg, `note-acheteur-vu-${nom}-liste`);
      try {
        await ouvrirFiche(pg, '9119');
        await pg.waitForSelector('[data-note-membre]', { timeout: 6000 }).catch(() => {});
        const nt = await noteVisible(pg);
        await shot(pg, `note-acheteur-vu-${nom}-oui`);
        dit(nt.fiche && nt.n >= 1 && nt.et === '4.9' && nt.chiffres.includes(120) && nt.dedans && nt.rangee, `${nom} : la fiche de la vente montre la note de l’acheteur vu (★ 4,9 · 120), par l’identifiant de SA conversation`, JSON.stringify(nt));
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600);
        await ouvrirFiche(pg, '9103');
        await pg.waitForTimeout(1500);
        const rien = await noteVisible(pg);
        rien.creux = await pg.evaluate(() => [...document.querySelectorAll('.n-v3-ligne-sous, .n-fait-detail')].filter((x) => !x.textContent.trim() && x.getBoundingClientRect().height > 0).length);
        await shot(pg, `note-acheteur-vu-${nom}-rien`);
        dit(rien.fiche && rien.n === 0 && rien.creux === 0, `${nom} : acheteur jamais vu par son identifiant (seul son PSEUDO est une clé) ⇒ rien du tout`, JSON.stringify(rien));
        dit(!errs.length, `${nom} : aucune erreur d’app`, errs.slice(0, 2).join(' | '));
      } catch (e) { dit(false, `${nom} : le scénario va au bout`, String(e && e.message || e)); }
      await ctx.close().catch(() => {});
    }
  } catch (e) { dit(false, 'le banc s’exécute', String(e && e.message || e)); }
  await b.close().catch(() => {});
  srv.close();
  console.log(`\n${ko ? '❌' : '✅'} note-acheteur-vu : ${ok} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
