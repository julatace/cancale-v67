// ════════════════════════════════════════════════════════════════════════════
// BANC : LA VITESSE DE VENTE D'UN MODÈLE, SITE PAR SITE (15 déc., lot vitesse-par-site)
//        npm run build && node scripts/bancs/vitesse-sites.cjs
// ════════════════════════════════════════════════════════════════════════════
// Le VRAI dist/ sur des ventes INVENTÉES (le dépôt est public), servies à leur forme réelle par le mini PostgREST
// (projections `select=`, `meta->>`, `in.`, `like.`, `Range`) :
//   « Nike Dunk Low » : Vinted 5 ventes datées (2, 4, 6, 8, 10 j ⇒ 6 j) + 1 sans annonce lue (comptée, pas datée) ;
//                       Leboncoin 3 (10, 12, 14 j ⇒ 12 j) ; eBay 4 (20, 22, 24, 26 j ⇒ 23 j) ; Vestiaire 2 (⇒ « — ») ;
//   « Adidas Samba »  : Vinted 3 (1, 3, 5 j ⇒ 3 j), Leboncoin 1 (⇒ « — ») ;
//   « Air Force 1 »   : 1 vente Vinted (sous le seuil : absente du tableau d'Argent).
// Chaque médiane est CALCULÉE ICI À LA MAIN et comparée aux data-* rendus (jamais un libellé, §6.4) :
//   A. la fiche de l'article N°7 (« Nike Dunk Low Panda 43 », pas vendu) : « Délai de vente de ce modèle · sur 14 ventes »,
//      une case par site (médiane, échantillon, « — » sous 3 ventes datées), aucun prix, rien d'écrit ;
//   B. « Publier ailleurs » de la même fiche : le même bloc, les mêmes chiffres ;
//   C. Argent → Statistiques : « Délai de vente par site », Dunk et Samba (Air Force 1 absente), mêmes médianes ;
//   D. « pas su » : la lecture Leboncoin en panne ⇒ la case Leboncoin dit « pas lu », jamais « 0 » ni une médiane ;
//   Partout : rien ne déborde, cibles du « Pourquoi ? » ≥ 44 px, aucune couleur d'accent sur un délai, aucune
//   erreur de page, aucune écriture vers la base.
// 390 tactile et 1512, clair et sombre. Captures : $BANC_CAPTURES (défaut : <tmp>/banc-vitesse-sites).
require('./_garde-reseau.cjs');
const path = require('path'), fs = require('fs'), http = require('http'), os = require('os');
const { chromium } = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { servir } = require('./_minipgrest.cjs');
const sc = require('./_scenario-colis.cjs');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4783;
const CAP = process.env.BANC_CAPTURES || path.join(os.tmpdir(), 'banc-vitesse-sites');
fs.mkdirSync(CAP, { recursive: true });
const J = 86400e3, U = sc.UID[0], NOW = Math.floor(Date.now() / 1000) * 1000 - 3 * 3600e3, iso = (ms) => new Date(ms).toISOString();
const SESSION = { access_token: 'jeton-de-banc', refresh_token: 'r', expires_at: Date.now() + 3600e3, user: { id: '11111111-2222-3333-4444-555555555555', email: 'camille.martin@exemple.test' } };

// ── Les ventes INVENTÉES ─────────────────────────────────────────────────────
// Vinted : { tx, item, titre, vendueIlYa (jours), delai (jours entre mise en ligne et vente) | null (annonce pas lue) }
const VINTED = [
  ['9300001', '7710001', 'Nike Dunk Low Panda 42', 3, 2], ['9300002', '7710002', 'Nike Dunk Low noir 41', 10, 4],
  ['9300003', '7710003', 'Nike Dunk Low Retro 44', 20, 6], ['9300004', '7710004', 'Dunk Low Nike blanc 43', 30, 8],
  ['9300005', '7710005', 'Nike Dunk Low Panda 40', 40, 10], ['9300006', null, 'Nike Dunk Low gris 42', 12, null],
  ['9300011', '7720001', 'Adidas Samba OG noire 41', 5, 1], ['9300012', '7720002', 'Adidas Samba OG blanche 42', 9, 3],
  ['9300013', '7720003', 'Adidas Samba OG verte 43', 15, 5],
  ['9300021', '7730001', 'Nike Air Force 1 blanche 42', 6, 7],
];
const LBC = [['L501', 'A501', 'Nike Dunk Low gris 42', 4, 10], ['L502', 'A502', 'Nike Dunk Low Panda 41', 14, 12], ['L503', 'A503', 'Nike Dunk Low noir 44', 25, 14],
  ['L511', 'A511', 'Adidas Samba OG noire 42', 8, 2]];
const VC = [['V601', 'P601', 'Nike Dunk Low Panda 39', 7, 3], ['V602', 'P602', 'Nike Dunk Low Retro 42', 16, 5]];
const EBAY = [[0, 'Nike Dunk Low Panda 42', 6, 20], [1, 'Nike Dunk Low noir 43', 11, 22], [2, 'Nike Dunk Low Retro 41', 18, 24], [3, 'Nike Dunk Low blanc 44', 27, 26]];
const mediane = (l) => { const s = [...l].sort((a, b) => a - b); const n = s.length; return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2; };
const ATTENDU = {
  dunk: { Vinted: { n: 5, med: mediane([2, 4, 6, 8, 10]) }, Leboncoin: { n: 3, med: mediane([10, 12, 14]) }, eBay: { n: 4, med: mediane([20, 22, 24, 26]) }, Vestiaire: { n: 2, med: null } },
  samba: { Vinted: { n: 3, med: mediane([1, 3, 5]) }, Leboncoin: { n: 1, med: null } },
};
const totalDunk = 5 + 3 + 4 + 2;

// Le relevé de Ventes (`vrm_stats_ventes`) : [plateforme, compte, id, ts, vente €, achat €, frais €, titre, N°, versement]
const RELEVE = { v: 1, at: NOW, l: [
  ...VINTED.map(([tx, , titre, j]) => ['Vinted', 'boutique_nord', tx, NOW - j * J, 90, null, 0, titre, '', '']),
  ...LBC.map(([tx, , titre, j]) => ['Leboncoin', 'lbc_nord', 'lbc:' + tx, NOW - j * J, 85, null, 0, titre, '', '']),
  ...VC.map(([id, , titre, j]) => ['Vestiaire', 'vc_nord', 'vestiaire:' + id, NOW - j * J, 120, null, 0, titre, '', '']),
  ...EBAY.map(([i, titre, j]) => ['eBay', 'vendeur_fr', 'ebay:07-1' + String(i).padStart(4, '0') + '-00000', NOW - j * J, 95, null, 0, titre, '', '']),
] };

// Les annonces Vinted (les vendues fermées, l'article N°7 en ligne) ; `created_at_ts` en secondes.
const annonce = (id, titre, enLigneMs, ferme) => ({ ...sc.annonce({ id, titre, prix: 90 }), created_at_ts: Math.round(enLigneMs / 1000), is_closed: !!ferme });
const LISTINGS = [
  ...VINTED.filter((v) => v[1]).map(([, item, titre, j, d]) => annonce(item, titre, NOW - (j + d) * J, true)),
  annonce('7790007', 'Nike Dunk Low Panda 43', NOW - 3 * J, false),
];
const txn = (tx, item) => {
  const t = { id: Number(tx), user_side: 'seller', item_id: item, status: 450, status_title: 'Commande finalisée', status_updated_at: iso(NOW - J), buyer: { id: 1, country_code: 'FR' } };
  return { id: `harvest_${U}_txn_${tx}`, meta: { id: String(tx), item_id: item, status: '450', status_title: 'Commande finalisée', status_updated_at: t.status_updated_at }, data: { capturedAt: iso(NOW), payload: { code: 0, transaction: t } } };
};
const SOLD = VINTED.map(([tx, item, titre, j]) => sc.ordre({ tx, titre, prix: 90, statut: sc.STATUT_FINAL, dateMs: NOW - j * J, item: item || undefined }));
const COMMANDES = EBAY.map(([i, titre, j]) => ({ orderId: '07-1' + String(i).padStart(4, '0') + '-00000', orderPaymentStatus: 'PAID', creationDate: iso(NOW - j * J),
  lineItems: [{ legacyItemId: String(1100000000 + i), title: titre, quantity: 1 }], paymentSummary: { totalDueSeller: { value: '95.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '10.00', currency: 'EUR' } }));
const EBAY_ANN = EBAY.map(([i, titre, j, d]) => ({ itemId: String(1100000000 + i), title: titre, depuis: iso(NOW - (j + d) * J) }));
const FICHES = { 7790007: { numero: '7', title: 'Nike Dunk Low Panda 43' } };

const rows = (opts) => [
  ...sc.ligneMain({ vinted_dark: !!opts.sombre, vinted_annonce_numeros: FICHES, vrm_stats_ventes: RELEVE }),
  sc.ligneListings(U, LISTINGS), sc.ligneSold(U, SOLD), sc.lignePurch(U, []),
  sc.ligneListings(sc.UID[1], [annonce('7799001', 'Vans Old Skool 40', NOW - 30 * J, false)]), sc.ligneSold(sc.UID[1], []), sc.lignePurch(sc.UID[1], []),
  ...VINTED.filter((v) => v[1]).map(([tx, item]) => txn(tx, item)),
  { id: 'vinted_listing_dates', data: {} },
  { id: 'lbc_listings', data: { v: 1, capturedAt: iso(NOW), items: Object.fromEntries(LBC.map(([, ad, titre, j, d]) => [ad, { id: ad, titre, publieeLe: iso(NOW - (j + d) * J), statut: 'vendue' }])), lectures: {} } },
  { id: 'lbc_ventes', data: { ventes: Object.fromEntries(LBC.map(([tx, ad, titre, j]) => [tx, { txId: tx, itemId: ad, title: titre, isSeller: true, date: iso(NOW - j * J), prix: 85 }])) } },
  { id: 'vc_listings', data: { capturedAt: iso(NOW), items: Object.fromEntries(VC.map(([, pid, titre, j, d]) => [pid, { id: pid, titre, misEnLigne: iso(NOW - (j + d) * J) }])) } },
  { id: 'vc_ventes', data: { ventes: Object.fromEntries(VC.map(([id, pid, titre, j]) => [id, { productId: pid, titre, etat: 'Paiement envoyé', date: iso(NOW - j * J) }])) } },
  { id: 'ebay_comptes', data: { comptes: [{ principal: true, cle: 'aaaaaaaaaaaaaaaa', pseudo: 'vendeur_fr', type: 'particulier', site: 'FR' }] } },
  { id: 'ebay_orders', data: { orders: COMMANDES, capturedAt: iso(NOW) } },
  { id: 'ebay_listings', data: { items: EBAY_ANN, capturedAt: iso(NOW) } },
].map((r) => ({ meta: {}, ...r, owner: SESSION.user.id, updated_at: iso(NOW) }));

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => { let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html'; const p = path.join(DIST, f); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(fs.readFileSync(p)); });
srv.on('error', (e) => { console.log('❌ le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);
let ko = 0, ok = 0; const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + String(d).slice(0, 400))); };
const pas = (m) => { if (process.env.BANC_DEBUG) console.log('   · ' + m); };
// Un PLANTAGE du navigateur (« Target crashed » : processus GPU ou rendu tué par une machine chargée : le noyau tue un processus chrome, « Memory cgroup out of memory », mesuré le 15 déc.)
// n'est pas un verdict sur l'écran : la partie est rejouée (5 fois au plus), ses verdicts d'avant le plantage annulés.
// Toute autre erreur rougit tout de suite.
const essaie = async (nom, f) => {
  for (let essai = 1; ; essai++) {
    const ok0 = ok, ko0 = ko;
    try { await f(); return; } catch (e) {
      const m = String(e.message || e);
      if (/crashed|Target closed|has been closed/i.test(m) && essai < 6) { ok = ok0; ko = ko0; console.log(`  ↻ ${nom} : le navigateur a planté (${m.slice(0, 60)}) — partie rejouée, verdicts annulés`); continue; }
      dit(false, nom, m.slice(0, 300)); return;
    }
  }
};

async function ouvrir(_b, { W, sombre, lbcKO = false }) {
  const b = await navigateur();
  const tel = W < 600;
  const ctx = await b.newContext({ locale: 'fr-FR', viewport: tel ? { width: 390, height: 844 } : { width: 1512, height: 950 }, ...(tel ? { isMobile: true, hasTouch: true } : {}), colorScheme: sombre ? 'dark' : 'light' });
  const pg = await ctx.newPage();
  const errs = [], ecrits = [];
  const ROWS = rows({ sombre });
  pg.on('pageerror', (e) => errs.push(e.message));
  await pg.addInitScript(([s, sb, rel]) => { try { localStorage.setItem('vrm_session', JSON.stringify(s)); localStorage.setItem('vrm_local_owner', s.user.id); localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('vrm_visite_vue', '1'); localStorage.setItem('vrm_visite_bulles_vue', '1'); localStorage.setItem('vinted_dark', sb ? 'true' : 'false'); localStorage.setItem('vrm_stats_ventes', JSON.stringify(rel)); } catch (_) {} }, [SESSION, sombre, RELEVE]);
  await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
  if (process.env.BANC_SANS_VITESSE) await pg.route(/VitesseSites-[^/]*\.js/, (r) => r.abort());
  await pg.route('**/auth/v1/**', (r) => {
    const chemin = new URL(r.request().url()).pathname.replace(/^.*\/auth\/v1\//, '');
    const corps = chemin === 'user' ? { id: SESSION.user.id, email: SESSION.user.email, aud: 'authenticated' } : { ...SESSION, expires_in: 3600 };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(corps) });
  });
  await pg.route('**/rest/v1/**', (route) => {
    const req = route.request(), u = req.url();
    const j = (d, h = {}) => route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*', ...h }, body: JSON.stringify(d) });
    if (req.method() !== 'GET' && req.method() !== 'HEAD') { ecrits.push(req.method() + ' ' + decodeURIComponent(u).replace(/^.*\/rest\/v1\//, '').slice(0, 80) + ' ' + String(req.postData() || '').slice(0, 120)); return j([]); }
    if (/\/rest\/v1\/vinted_accounts/.test(u)) return j(sc.comptes().map((c) => ({ ...c, owner: SESSION.user.id })), { 'content-range': '0-1/2' });
    if (!/\/rest\/v1\/app_data/.test(u)) return j([]);
    const d = decodeURIComponent(u);
    if (lbcKO && /lbc_listings|lbc_ventes/.test(d)) return route.fulfill({ status: 503, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{"message":"panne"}' });
    const s = servir(ROWS, d.replace(/\+/g, ' ').replace(/#/g, '%23'), req.headers());
    return j(s.body, { 'content-range': s.range });
  });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: /mode=confidentialite/.test(r.request().url()) ? JSON.stringify({ ok: true, uid: SESSION.user.id }) : '{"pret":true,"devices":1}' }));
  return { ctx, pg, errs, ecrits, tel };
}

// Tout ce qu'un bloc dit, en data-* et en mesures.
const lireBloc = (pg, sel) => pg.evaluate((sel) => {
  const e = document.querySelector(sel); if (!e) return null;
  const sites = {};
  for (const x of e.querySelectorAll('[data-vit-site]')) {
    const r = x.getBoundingClientRect(); const v = x.querySelector('.vrm-vit-val, b');
    sites[x.getAttribute('data-vit-site')] = { su: x.getAttribute('data-vit-su'), assez: x.getAttribute('data-vit-assez'), n: x.getAttribute('data-vit-n'), med: x.getAttribute('data-vit-mediane'),
      val: v ? v.innerText.replace(/ /g, ' ').trim() : '', txt: x.innerText.replace(/\s+/g, ' ').replace(/ /g, ' '), h: Math.round(r.height), coul: v ? getComputedStyle(v).color : '' };
  }
  const r = e.getBoundingClientRect(); const p = e.querySelector('[data-vitesse-pourquoi]');
  const cible = p ? (p.querySelector('summary, button') || p) : null;
  const de = (x) => { const b = x.getBoundingClientRect(); return b.left < r.left - 1 || b.right > r.right + 1; };
  // Un texte coupé (« Lebon… », « sur 5 ve… ») : un élément sans enfant élément dont le texte dépasse sa boîte.
  const coupes = [...e.querySelectorAll('span, b, small, h2')].filter((x) => !x.children.length && x.getBoundingClientRect().width > 1 && x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent.trim());
  return { coupes, etat: e.getAttribute('data-vitesse-modele') || e.getAttribute('data-vitesse-carte'), n: e.getAttribute('data-vitesse-n'), cle: e.getAttribute('data-vitesse-cle'), sites,
    ech: (e.querySelector('[data-vitesse-echantillon]') || {}).innerText || '', titre: ((e.querySelector('.vrm-vit-titre, .vrm-sv-carte-titre') || {}).innerText || '').trim(),
    t: e.innerText.replace(/ /g, ' '), pourquoi: cible ? Math.round(cible.getBoundingClientRect().height) : null,
    deborde: [...e.querySelectorAll('*')].filter((x) => x.getBoundingClientRect().width > 0 && de(x)).length, encre: getComputedStyle(document.documentElement).getPropertyValue('--n-encre').trim() };
}, sel);
const PRIX = /€|prix conseill|conseill[eé]|recommand|devrais/i;
const BLEU_VIF = /rgb\(\s*(0|10|64), (104|113|132|156), (214|227|255)\)/;
const verifieDunk = (T, ou, x, attendu = ATTENDU.dunk) => {
  dit(x && x.etat === 'ok' && x.n === String(totalDunk) && /14/.test(x.ech), `${T} ${ou} : « sur ${totalDunk} ventes » (datées, tous sites)`, JSON.stringify(x && { etat: x.etat, n: x.n, ech: x.ech }));
  for (const [site, a] of Object.entries(attendu)) {
    const s = x && x.sites[site];
    const bon = !!s && s.su === '1' && s.n === String(a.n) && (a.med == null ? (s.assez === '0' && s.med === '' && s.val === '—') : (s.assez === '1' && Number(s.med) === a.med && s.val === `${a.med} j`));
    dit(bon, `${T} ${ou} · ${site} : ${a.med == null ? `« — » sous le seuil (${a.n} datée${a.n > 1 ? 's' : ''})` : `${a.med} j sur ${a.n}`}`, JSON.stringify(s));
  }
};

async function passe(b, W, th) {
  const T = `${W} ${th}`, sombre = th === 'sombre';
  console.log(`\n══ ${T}`);
  // ── A et B : la fiche N°7, puis « Publier ailleurs » ──
  await essaie(`A ${T}`, async () => {
    const o = await ouvrir(b, { W, sombre });
    try {
      await o.pg.goto(`http://localhost:${PORT}/?tab=dashboard`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-n-onglet], .vrm-main', { timeout: 30000 }).catch(() => {});
      await o.pg.waitForTimeout(2500);
      pas('journée chargée');
      await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:fiche-paire', { detail: '7' })));
      pas('fiche demandée');
      // La fiche (src/natif/ecrans/Fiche.jsx) : les infos de l'article sont sous « Tout voir » (`data-fd-tout-voir`).
      // Au téléphone (fiche v4), le même bloc est sous « + » → « Historique » → « Tout voir », comme « Où vendre ? ».
      await o.pg.waitForSelector(o.tel ? '[data-fiche-paire="7"] [data-fd-v4-plus]' : '[data-fiche-paire="7"] [data-fd-tout-voir]', { timeout: 45000 }).catch(() => {});
      pas('fiche ouverte : ' + await o.pg.locator('[data-fiche-paire="7"]').count());
      if (o.tel) {
        await o.pg.locator('[data-fiche-paire="7"] [data-fd-v4-plus]').first().tap().catch(() => {});
        await o.pg.locator('[data-fd-v4-histoire]').first().tap({ timeout: 10000 }).catch(() => {});
        await o.pg.waitForSelector('[data-fd-v4-feuille="histoire"] [data-fd-tout-voir]', { timeout: 10000 }).catch(() => {});
      }
      await o.pg.evaluate(() => { const x = document.querySelector('[data-fd-v4-feuille="histoire"] [data-fd-tout-voir]') || document.querySelector('[data-fiche-paire="7"] [data-fd-tout-voir]'); if (x && x.getAttribute('aria-expanded') !== 'true') x.click(); });
      pas('plus ouvert');
      await o.pg.waitForSelector('[data-vitesse-modele="ok"]', { timeout: 20000 }).catch(() => {});
      pas('bloc : ' + await o.pg.locator('[data-vitesse-modele]').count());
      const x = await lireBloc(o.pg, '[data-vitesse-modele]');
      dit(!!x, `${T} A · la fiche N°7 porte « Délai de vente de ce modèle »`, x ? '' : await o.pg.evaluate(() => (document.querySelector('[data-fiche-paire="7"]') || document.body).innerText.slice(0, 300)));
      if (x) {
        verifieDunk(T, 'A · fiche', x);
        dit(x.titre === 'Délai de vente de ce modèle', `${T} A · une phrase courte (≤ 8 mots)`, x.titre);
        dit(!PRIX.test(x.t), `${T} A · aucun prix, aucun conseil`, x.t.slice(0, 200));
        dit(x.deborde === 0 && x.pourquoi >= 44, `${T} A · rien ne sort du bloc ; « Pourquoi ? » ≥ 44 px`, JSON.stringify({ deborde: x.deborde, pourquoi: x.pourquoi }));
        dit(!x.coupes.length, `${T} A · aucun texte coupé`, JSON.stringify(x.coupes));
        dit(Object.values(x.sites).every((s) => !BLEU_VIF.test(s.coul)), `${T} A · aucun délai en couleur d'accent`, JSON.stringify(Object.values(x.sites).map((s) => s.coul)));
        const blocEl = await o.pg.$('[data-vitesse-modele]');
        await blocEl.scrollIntoViewIfNeeded().catch(() => {}); await o.pg.waitForTimeout(300);
        await blocEl.screenshot({ path: path.join(CAP, `vitesse-fiche-bloc-${W}-${th}.png`) }).catch(() => {});
        await o.pg.screenshot({ path: path.join(CAP, `vitesse-fiche-${W}-${th}.png`) }).catch(() => {});
      }
      dit(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${T} A · aucun défilement horizontal`);

      // B. « Publier ailleurs » depuis la fiche (le même article)
      await o.pg.evaluate(() => document.querySelectorAll('[data-vitesse-modele]').forEach((e) => e.setAttribute('data-banc-fiche', '')));
      if (o.tel) { await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(500); }
      // « Choisir une action » (`data-fd-actions-ouvrir`) ⇒ la rangée « Ailleurs » (`data-fiche-publier-ailleurs`).
      await o.pg.evaluate(() => { const b = document.querySelector('[data-fiche-paire="7"] [data-fd-actions-ouvrir]'); if (b) b.click(); });
      const ailleurs = o.pg.locator('[data-fd-tuile="publier"]').first();
      await ailleurs.waitFor({ timeout: 10000 }).catch(() => {});
      const pub = (await ailleurs.count()) > 0;
      if (pub) { if (o.tel) await ailleurs.tap(); else await ailleurs.click(); }
      dit(pub, `${T} B · la fiche propose « Publier ailleurs »`);
      if (pub) {
        await o.pg.waitForSelector('[data-pa-site] , .vrm-pa-avant, [data-pa-lecture]', { timeout: 20000 }).catch(() => {});
        await o.pg.waitForFunction(() => [...document.querySelectorAll('[data-vitesse-modele="ok"]')].some((e) => !e.hasAttribute('data-banc-fiche')), null, { timeout: 20000 }).catch(() => {});
        const y = await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-vitesse-modele]')].filter((e) => !e.hasAttribute('data-banc-fiche')); if (!l.length) return null; l[0].setAttribute('data-banc-pa', ''); return true; });
        const xb = y ? await lireBloc(o.pg, '[data-banc-pa]') : null;
        dit(!!xb, `${T} B · « Publier ailleurs » porte le même bloc`);
        if (!xb) await o.pg.screenshot({ path: path.join(CAP, `vitesse-publier-KO-${W}-${th}.png`) }).catch(() => {});
        if (xb) {
          verifieDunk(T, 'B · Publier ailleurs', xb);
          dit(xb.deborde === 0 && !PRIX.test(xb.t), `${T} B · rien ne déborde, aucun prix`);
          dit(!xb.coupes.length, `${T} B · aucun texte coupé`, JSON.stringify(xb.coupes));
          const el = await o.pg.$('[data-banc-pa]'); await el.scrollIntoViewIfNeeded().catch(() => {}); await o.pg.waitForTimeout(300);
          await o.pg.screenshot({ path: path.join(CAP, `vitesse-publier-${W}-${th}.png`) }).catch(() => {});
        }
        dit(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${T} B · aucun défilement horizontal`);
      }
      dit(o.ecrits.filter((e) => !/vrm_presence|presence|journal|lecture/i.test(e)).every((e) => !/vitesse|stats_ventes/i.test(e)), `${T} A·B · aucune écriture de la vitesse vers la base`, o.ecrits.join(' | '));
      dit(!o.errs.length, `${T} A·B · aucune erreur de page`, o.errs.join(' | '));
    } finally { await o.ctx.close().catch(() => {}); }
  });

  // ── C. Argent → Statistiques ──
  await essaie(`C ${T}`, async () => {
    const o = await ouvrir(b, { W, sombre });
    try {
      await o.pg.goto(`http://localhost:${PORT}/?tab=dashboard`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-stats-carte="vitesse-sites"]', { timeout: 40000 }).catch(() => {});
      await o.pg.waitForSelector('[data-stats-carte="vitesse-sites"][data-vitesse-carte="lu"]', { timeout: 20000 }).catch(() => {});
      const x = await lireBloc(o.pg, '[data-stats-carte="vitesse-sites"]');
      if (process.env.BANC_DEBUG) console.log(await o.pg.evaluate(() => { try { const r = JSON.parse(localStorage.getItem('vrm_stats_ventes') || 'null'); return r ? JSON.stringify(r.l.map((l) => [l[0], l[2], l[7]])) : 'null'; } catch (e) { return String(e); } }));
      dit(x && x.etat === 'lu', `${T} C · Argent → Statistiques : « Délai de vente par site », lu`, JSON.stringify(x && { etat: x.etat, t: x.t.slice(0, 200) }));
      if (x) {
        const lignes = await o.pg.evaluate(() => [...document.querySelectorAll('[data-stats-carte="vitesse-sites"] [data-vit-modele]')].map((l) => ({ m: l.getAttribute('data-vit-modele'), n: l.getAttribute('data-vitesse-n'),
          s: Object.fromEntries([...l.querySelectorAll('[data-vit-site]')].map((c) => [c.getAttribute('data-vit-site'), { n: c.getAttribute('data-vit-n'), med: c.getAttribute('data-vit-mediane'), assez: c.getAttribute('data-vit-assez'), v: c.querySelector('b').innerText.replace(/ /g, ' ') }])) })));
        const dunk = lignes.find((l) => /dunk/i.test(l.m)), samba = lignes.find((l) => /samba/i.test(l.m));
        dit(lignes.length === 2 && lignes[0] === dunk && !!samba && !lignes.some((l) => /force/i.test(l.m)), `${T} C · Dunk puis Samba ; Air Force 1 (1 vente) absente`, JSON.stringify(lignes.map((l) => l.m)));
        const conf = (l, att) => !!l && Object.entries(att).every(([site, a]) => { const s = l.s[site]; return s && s.n === String(a.n) && (a.med == null ? s.v === '—' && s.med === '' : Number(s.med) === a.med && s.v === `${a.med} j`); });
        dit(conf(dunk, ATTENDU.dunk) && dunk.n === String(totalDunk), `${T} C · Dunk : 6 j · 12 j · 23 j · — (mêmes chiffres que la fiche)`, JSON.stringify(dunk));
        dit(conf(samba, ATTENDU.samba) && samba.n === '4', `${T} C · Samba : 3 j sur Vinted, « — » sur Leboncoin (1 vente)`, JSON.stringify(samba));
        dit(!PRIX.test(x.t), `${T} C · aucun prix, aucun conseil`);
        dit(x.deborde === 0 && x.pourquoi >= 44, `${T} C · rien ne sort de la carte ; « Pourquoi ? » ≥ 44 px`, JSON.stringify({ deborde: x.deborde, pourquoi: x.pourquoi }));
        dit(!x.coupes.length, `${T} C · aucun texte coupé`, JSON.stringify(x.coupes));
        const el = await o.pg.$('[data-stats-carte="vitesse-sites"]'); await el.scrollIntoViewIfNeeded().catch(() => {}); await o.pg.waitForTimeout(400);
        await el.screenshot({ path: path.join(CAP, `vitesse-argent-carte-${W}-${th}.png`) }).catch(() => {});
        await o.pg.screenshot({ path: path.join(CAP, `vitesse-argent-${W}-${th}.png`) }).catch(() => {});
      }
      dit(await o.pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${T} C · aucun défilement horizontal`);
      dit(!o.errs.length, `${T} C · aucune erreur de page`, o.errs.join(' | '));
    } finally { await o.ctx.close().catch(() => {}); }
  });

  // ── D. « pas su » : Leboncoin illisible (une fois, 390 clair et 1512 sombre) ──
  if ((W < 600) === !sombre) await essaie(`D ${T}`, async () => {
    const o = await ouvrir(b, { W, sombre, lbcKO: true });
    try {
      await o.pg.goto(`http://localhost:${PORT}/?tab=dashboard`, { waitUntil: 'domcontentloaded' });
      await o.pg.waitForSelector('[data-stats-carte="vitesse-sites"][data-vitesse-carte="lu"]', { timeout: 40000 }).catch(() => {});
      const c = await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-stats-carte="vitesse-sites"] [data-vit-modele]')].find((x) => /dunk/i.test(x.getAttribute('data-vit-modele'))); const s = l && l.querySelector('[data-vit-site="Leboncoin"]');
        return s ? { su: s.getAttribute('data-vit-su'), n: s.getAttribute('data-vit-n'), med: s.getAttribute('data-vit-mediane'), t: s.innerText.replace(/\s+/g, ' ') } : null; });
      dit(c && c.su === '0' && c.n === '' && c.med === '' && /pas lu/.test(c.t) && !/\b0\b/.test(c.t), `${T} D · Leboncoin illisible : « — · pas lu », jamais 0 ni une médiane`, JSON.stringify(c));
      const p = await o.pg.evaluate(() => { const d = document.querySelector('[data-stats-carte="vitesse-sites"] [data-vitesse-pourquoi]'); return d ? d.textContent : ''; });
      dit(/Leboncoin/.test(p), `${T} D · « Pourquoi ? » nomme le site pas lu`, p.slice(0, 200));
      await o.pg.$('[data-stats-carte="vitesse-sites"]').then((el) => el && el.screenshot({ path: path.join(CAP, `vitesse-argent-passu-${W}-${th}.png`) })).catch(() => {});
      dit(!o.errs.length, `${T} D · aucune erreur de page`, o.errs.join(' | '));
    } finally { await o.ctx.close().catch(() => {}); }
  });
}

let NAV = null;
const lancer = () => chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', ...(process.env.BANC_SANS_GPU ? ['--disable-gpu'] : [])] });
async function navigateur() { if (!NAV || !NAV.isConnected()) { if (NAV) console.log('  ↻ navigateur relancé'); NAV = await lancer(); } return NAV; }
(async () => {
  let b;
  try {
    b = await navigateur();
    const VUES = process.env.VUES ? process.env.VUES.split(',') : null;
    for (const [W, th] of [[390, 'clair'], [390, 'sombre'], [1512, 'clair'], [1512, 'sombre']]) if (!VUES || VUES.includes(`${W}-${th}`)) await passe(b, W, th);
  } catch (e) {
    dit(false, 'le banc a tourné jusqu’au bout', e.message);
  } finally {
    if (NAV && NAV.isConnected()) await NAV.close().catch(() => {}); void b;
    srv.close();
    console.log(`\nCaptures : ${CAP}`);
    console.log(ko ? `❌ vitesse-sites : ${ko} rouge(s), ${ok} vert(s)` : `✅ vitesse-sites : ${ok} verts`);
    // Sortie explicite : un navigateur relancé après un plantage ou une connexion gardée ouverte par le serveur
    // ne doit pas tenir le banc vivant jusqu’à la coupure de la CI (mesuré : exit 124 après « 33 verts »).
    process.exit(ko ? 1 : 0);
  }
})();
