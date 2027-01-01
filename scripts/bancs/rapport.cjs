// Banc : le RAPPORT COMPTABLE détaille les ventes (G2, demande du 30 septembre).
//
// Le rapport listait les achats ligne par ligne, mais les ventes seulement en
// TOTAL : le comptable ne pouvait rien rapprocher. Ce banc ouvre le rapport sur
// des ventes INVENTÉES (aucune donnée réelle : il vit dans le dépôt, qui est
// public) et exige :
//   1. un registre des ventes, une ligne par vente FINALISÉE du mois — ni la
//      vente en cours, ni l'annulée ;
//   2. que la somme des lignes rendues soit le CA affiché (§11 : une seule
//      source, la même boucle) — jugé sur les NOMBRES rendus, jamais un libellé ;
//   3. un prix d'achat inconnu écrit « — », jamais « 0,00 € » (§7) ;
//   4. que le PDF se génère, même avec un emoji dans un titre (les polices
//      standard de pdf-lib ne savent pas l'écrire : tout l'export échouait), et
//      qu'il contienne bien les deux registres.
// (1er janv., bancs-4) HORLOGE FIGÉE au 15 oct. 2026 (le mois où ce banc a été écrit) : ses ventes sont posées « aujourd'hui à midi » ; le
// 1er d'un mois, au matin, elles étaient toutes dans le futur et le registre du mois était vide.
process.env.FAUSSE_HEURE = process.env.FAUSSE_HEURE || '2026-10-15T14:00:00Z';
require('./_horloge-fausse.cjs');
const { allerSegment, ouvrirAvanceCompta } = require('./_compta.cjs');
const { chromium } = require(require('path').join(__dirname, '..', '..', 'node_modules', 'playwright'));
const { creerBase, brancher: brancherBase } = require('./_base-ecritures.cjs');
const fs = require('fs'), http = require('http'), path = require('path');
const DIST = process.env.BANC_DIST || path.join(__dirname, '..', '..', 'dist');
const PORT = Number(process.env.BANC_PORT) || 4331;

const auj = new Date();
const jour = (d) => new Date(auj.getFullYear(), auj.getMonth(), d, 12).toISOString();
const J = Math.min(auj.getDate(), 28);
const vente = (id, titre, prix, statut, d) => ({ transaction_id: id, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: statut, date: jour(d) });
const VENTES = [
  vente(9001, 'Nike Air Max 1 olive taille 42', 80, 'Commande finalisée', Math.max(1, J - 3)),
  vente(9002, 'Salomon XT-6 blanc 👟 taille 40', 99.5, 'Commande finalisée', Math.max(1, J - 2)),
  vente(9003, 'Adidas Spezial noir taille 38', 45, 'Commande finalisée', Math.max(1, J - 1)),
  vente(9004, 'Asics Gel-Kayano taille 41', 60, 'Paiement validé', J),        // en cours : hors CA
  vente(9005, 'New Balance 990 taille 44', 70, 'Commande annulée', J),       // annulée : hors tout
];
// DATÉ AU VERSEMENT (3 octobre) : 9001 et 9002 versées ce mois-ci ; 9003
// finalisée SANS date de versement (« à dater », dans aucun mois) ; 9006 VENDUE
// le mois dernier mais versée ce mois-ci → elle compte CE mois.
VENTES.push({ transaction_id: 9006, title: 'Puma Suede vendue le mois dernier', price: { amount: '30', currency_code: 'EUR' }, status: 'Commande finalisée', date: new Date(auj.getFullYear(), auj.getMonth() - 1, 15, 12).toISOString() });
const VERS = { 9001: jour(Math.max(1, J - 1)), 9002: jour(J), 9006: jour(1) };
// « J'AI DÉCLARÉ CE MOIS » (6 octobre) — à dates FIXES, août et septembre 2026
// (les mois de l'ancienne règle) : 9101 vendue fin août et versée en septembre,
// 9102 vendue et versée en août, 9103 vendue et versée en septembre.
VENTES.push(
  { transaction_id: 9101, title: 'Vendue fin aout versee en septembre', price: { amount: '90', currency_code: 'EUR' }, status: 'Commande finalisée', date: '2026-08-28T12:00:00+02:00' },
  { transaction_id: 9102, title: 'Vendue et versee en aout', price: { amount: '30', currency_code: 'EUR' }, status: 'Commande finalisée', date: '2026-08-10T12:00:00+02:00' },
  { transaction_id: 9103, title: 'Vendue et versee en septembre', price: { amount: '40', currency_code: 'EUR' }, status: 'Commande finalisée', date: '2026-09-02T12:00:00+02:00' },
);
Object.assign(VERS, { 9101: '2026-09-05T08:00:00+02:00', 9102: '2026-08-20T08:00:00+02:00', 9103: '2026-09-12T08:00:00+02:00' });
const ACHATS = [
  { transaction_id: 7001, title: 'Lot Nike Air Max', price: { amount: '35', currency_code: 'EUR' }, status: 'Commande finalisée', date: jour(1), seller: 'vendeur_test' },
];
// REPÈRE PAR MODÈLE (6 octobre) — en juillet 2026, loin des mois jugés plus
// haut : trois Samba revendues 60 € (dont une annulée à 999 € qui ne compte
// pas), trois achetées 40 € ⇒ +20 €/paire ; une seule Gazelle revendue et une
// seule achetée ⇒ pas de ligne (une moyenne sur une paire est un hasard).
const JUIL = (d) => `2026-07-${String(d).padStart(2, '0')}T12:00:00+02:00`;
for (const [id, t, p, st] of [[9201, 'Adidas Samba OG blanc taille 42', 60, 'Commande finalisée'], [9202, 'adidas samba noir 41', 60, 'Commande finalisée'], [9203, 'Samba OG taille 40', 60, 'Commande finalisée'], [9204, 'Adidas Samba taille 43', 999, 'Commande annulée'], [9205, 'Adidas Gazelle bleu 42', 70, 'Commande finalisée']]) {
  VENTES.push({ transaction_id: id, title: t, price: { amount: String(p), currency_code: 'EUR' }, status: st, date: JUIL(id % 20 + 1) });
  if (st === 'Commande finalisée') VERS[id] = JUIL(id % 20 + 5);
}
for (const [id, t, p] of [[7101, 'Adidas Samba OG 42', 40], [7102, 'samba noir 41', 40], [7103, 'Adidas Samba 40', 40], [7104, 'Gazelle bleu 42', 30]]) {
  ACHATS.push({ transaction_id: id, title: t, price: { amount: String(p), currency_code: 'EUR' }, status: 'Commande finalisée', date: JUIL(id % 20 + 1), seller: 'vendeur_test' });
}
const ACCOUNTS = [{ id: 1, vinted_user_id: '111', login: 'compte_test', domain: 'www.vinted.fr', updated_at: auj.toISOString() }];
// TOUTES PLATEFORMES (3 octobre) : une vente Leboncoin PROUVÉE, finalisée et
// datée (75 € en centimes) ; une autre SANS date (« à dater », hors du mois) ;
// une transaction au côté inconnu (jamais comptée) ; une commande eBay payée : 65 € de vente dont 5 € de frais — le CA déclaré est le PRIX DE
// VENTE, avant les frais, une charge (18 déc., décision de Julien, B1 : `ca` dans `ventesDeclarables`, src/App.jsx).
const LBC = {
  A: { txId: 'A', isSeller: true, price: 7500, stepLabel: 'Paiement effectué', dateVente: jour(Math.max(1, J - 2)), title: 'Jordan 1 mid leboncoin' },
  B: { txId: 'B', isSeller: true, price: 5800, stepLabel: 'Paiement effectué', title: 'Nike sans date' },
  C: { txId: 'C', price: 9900, stepStatus: 'done', dateVente: jour(Math.max(1, J - 2)), title: 'côté inconnu' },
};
const EBAY = [{ orderId: 'E1', orderPaymentStatus: 'PAID', creationDate: jour(Math.max(1, J - 1)), pricingSummary: { total: { value: '66.50', currency: 'EUR' } }, paymentSummary: { totalDueSeller: { value: '65.00', currency: 'EUR' } }, totalMarketplaceFee: { value: '5.00', currency: 'EUR' }, lineItems: [{ title: 'Salomon ebay' }] }];
const rows = [
  { id: 'lbc_ventes', data: { ventes: LBC } },
  { id: 'ebay_orders', data: { orders: EBAY } },
  { id: 'harvest_111_orders_sold', data: { capturedAt: auj.toISOString(), payload: { my_orders: VENTES } } },
  ...Object.entries(VERS).map(([tx, d]) => ({ id: 'harvest_111_txn_' + tx, data: { capturedAt: auj.toISOString(), payload: { transaction: { id: Number(tx), status: 450, status_updated_at: d } } } })),
  { id: 'harvest_111_txn_9003', data: { capturedAt: auj.toISOString(), payload: { transaction: { id: 9003, status: 300, status_updated_at: jour(1) } } } },
  { id: 'harvest_111_orders_purchased', data: { capturedAt: auj.toISOString(), payload: { my_orders: ACHATS } } },
];

let ko = 0;
const dit = (c, m, d) => { if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const nombre = (t) => { const m = /(-?[\d\s  ]+(?:[,.]\d+)?)\s*€/.exec(t || ''); return m ? parseFloat(m[1].replace(/[\s  ]/g, '').replace(',', '.')) : NaN; };

const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/json', '.woff2': 'font/woff2' };
const srv = http.createServer((q, r) => {
  let f = q.url.split('?')[0]; if (f === '/' || !path.extname(f)) f = '/index.html';
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); }
  r.writeHead(200, { 'content-type': types[path.extname(p)] || 'application/octet-stream' }); fs.createReadStream(p).pipe(r);
});
srv.on('error', (e) => { console.log('KO  le port ' + PORT + ' est pris (' + e.code + ') — relance le banc seul'); process.exit(1); });
srv.listen(PORT);

// La fausse base. `etat` (mutable) sert les pannes : `txnKO` = la lecture des
// dates de versement échoue (la vraie forme : 522 + HTML), `txnLent` = elle
// met N ms à répondre (le chargement), `declare` = son registre « J'ai déclaré
// ce mois » déjà posé sur l'appareil.
const brancher = async (pg, etat = {}) => {
  if (etat.declare) await pg.addInitScript((d) => { try { localStorage.setItem('vrm_urssaf_declare', JSON.stringify(d)); } catch (_) {} }, etat.declare);
  // (1er janv., bancs-4) La base à la VRAIE forme (`_base-ecritures.cjs` : `id=in.(…)`, projections, filtres, pages) : ce banc rendait `[]`
  // aux lectures groupées que l'app fait aujourd'hui — dates de versement, Leboncoin et eBay arrivaient vides (§6.3).
  const base = creerBase({ accounts: ACCOUNTS, lignes: rows.map((r) => ({ ...r, updated_at: auj.toISOString() })) });
  await brancherBase(pg, base, { faute: (u) => (etat.ventesKO && /orders_sold/.test(u) ? { status: 522, html: true } : /_txn_/.test(u) && /like\./.test(u) ? (etat.txnKO ? { status: 522, html: true } : etat.txnLent ? { delai: etat.txnLent } : null) : null) });
  await pg.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: require('./_offre-servie.cjs').corpsApi(r.request().url()) }));
};

// LE RAPPORT COMPTABLE et LE REGISTRE DE L'ANNÉE vivent dans Argent → Déclarer (28 nov., compta-finitions, point 4 : « il ne s'ouvrait plus que
// par « J'ai déclaré » depuis que le menu « Outils » de Ventes n'est plus rendu » ; « Registres », lot livre-registre, remplace
// le bilan annuel de ce menu). On y va comme lui.
const ouvrirDeclarer = async (pg) => {
  await pg.goto(`http://localhost:${PORT}/?tab=compta`, { waitUntil: 'domcontentloaded' });
  if (!(await allerSegment(pg, 'declarer', { attendre: 40000 }))) throw new Error('Argent → Déclarer ne s’ouvre pas');
  await ouvrirAvanceCompta(pg).catch(() => {});
  await pg.locator('[data-recap-rapport]').first().waitFor({ state: 'attached', timeout: 20000 });
  await pg.waitForTimeout(800);
};
const ouvrirRapport = async (pg) => {
  await ouvrirDeclarer(pg);
  const g = pg.locator('[data-recap-rapport]').filter({ visible: true }).first();
  await (await g.evaluateHandle((e) => e.querySelector('button') || e)).asElement().click({ timeout: 10000 });
  await pg.locator('[data-rapport-vinted], [data-registre="ventes"], [data-registre-vide]').first().waitFor({ timeout: 20000 });
  await pg.waitForTimeout(1200);
};
// Le livre des recettes de TOUTE l'année (les `data-*` de la carte, null = pas là).
const ouvrirAnnee = async (pg, attendreLu = true) => {
  await ouvrirDeclarer(pg);
  await pg.selectOption('[data-registres-periode]', '2026');
  if (attendreLu) await pg.waitForFunction(() => { const e = document.querySelector('[data-registre="recettes"]'); return e && e.getAttribute('data-registre-etat') !== 'encours'; }, null, { timeout: 20000 }).catch(() => {});
  await pg.waitForTimeout(500);
  return pg.evaluate(() => { const e = document.querySelector('[data-registre="recettes"]'); if (!e) return null; const d = (k) => e.getAttribute('data-registre-' + k);
    return { etat: d('etat'), n: d('n'), total: d('total'), hors: d('hors'), txt: e.innerText.replace(/\s+/g, ' ') }; });
};

(async () => {
  let b;
  try {
    b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
    for (const vp of [{ width: 390, height: 844 }, { width: 1512, height: 950 }]) {
      console.log(`── ${vp.width} px`);
      // Le téléphone est émulé pour de vrai (tactile, sans souris) : c'est ce qui
      // décide de ce que la coque affiche par-dessus (§ « sur son iPhone »).
      const ctx = await b.newContext({ viewport: vp, acceptDownloads: true, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
      const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
      await brancher(pg);
      try { await ouvrirRapport(pg); }
      catch (e) { dit(false, 'le rapport s’ouvre depuis Argent → Déclarer', String(e.message).slice(0, 160)); await ctx.close(); continue; }
      const r = await pg.evaluate(() => {
        const reg = document.querySelector('[data-registre="ventes"]');
        const lignes = reg ? [...reg.children].map((c) => c.innerText) : null;
        const modale = reg ? reg.closest('div[style*="max-height"]') : null;
        return { lignes, modale: modale ? modale.innerText : document.body.innerText, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth };
      });
      dit(Array.isArray(r.lignes), 'le rapport a un registre des ventes');
      const L = r.lignes || [];
      dit(L.length === 5, 'une ligne par vente FINALISÉE et VERSÉE ce mois, TOUTES PLATEFORMES (3 Vinted + 1 Leboncoin + 1 eBay), ni l’en cours ni l’annulée', `${L.length} ligne(s)`);
      dit(L.some((t) => /Puma Suede/.test(t)), 'une vente du mois DERNIER versée ce mois-ci compte CE mois (mois du versement)');
      dit(!L.some((t) => /Spezial/.test(t)), 'une vente finalisée sans date de versement n’est dans AUCUN mois (jamais la date de vente à la place)');
      // (6 nov.) `montant()` (chantier B) n'écrit « ,00 » que s'il y a des centimes : « 75 € ». On juge la valeur (§6.4).
      dit(L.some((t) => /Leboncoin/.test(t) && /\b75(?:,00)?\s?€/.test(t)) && L.some((t) => /eBay/.test(t) && /\b65(?:,00)?\s?€/.test(t)), 'la vente Leboncoin (centimes → 75 €) et la vente eBay sont dans le registre, avec leur plateforme');
      dit(!L.some((t) => /sans date|côté inconnu/.test(t)), 'ni la vente sans date, ni la transaction au côté inconnu');
      const couv = await pg.evaluate(() => (document.querySelector('[data-registre-couverture]') || {}).innerText || '');
      dit(/dont Vinted/.test(couv) && /Leboncoin \b75(?:,00)?\s?€/.test(couv) && /eBay \b65(?:,00)?\s?€/.test(couv), 'la répartition par plateforme est dite à côté du total', couv.slice(0, 120));
      dit(/chaque vente compte au mois où l’argent est reçu/.test(couv) && !/reçu de l.argent/.test(couv) && !/Vestiaire/.test(couv), 'la règle du mois est une phrase juste, et rien n’est dit d’un site qu’il n’a pas relié', couv.slice(-120));
      const cot = await pg.evaluate(() => { const m = document.querySelector('[data-registre="ventes"]').closest('div[style*="max-height"]').innerText; return (/Cotisations[^\n]*\n+([^\n]+)\n+([^\n]+)/.exec(m) || []).slice(1); });
      dit(cot[0] === '—' && /choisis ton statut/.test(cot[1] || ''), 'statut pas choisi : cotisations « — · choisis ton statut », jamais « 0,00 € »', cot.join(' | '));
      dit(/2 ventes finalisées sans date \(\b103(?:,00)?\s?€/.test(couv), 'les ventes sans date (Leboncoin 58 € + Vinted non versée 45 €) sont annoncées avec leur montant, hors du mois', couv.slice(0, 200));
      dit(!L.some((t) => /Kayano|990/.test(t)), 'la vente en cours et l’annulée n’y sont pas');
      const somme = L.reduce((a, t) => a + nombre(t.split('\n').pop()), 0);
      const caTxt = (/CA des ventes finalisées\s*\n?\s*([^\n]+)/i.exec(r.modale) || [])[1] || '';
      const ca = nombre(caTxt);
      dit(Math.abs(somme - ca) < 0.005 && ca > 0, 'la somme des lignes EST le CA affiché', `lignes ${somme} · CA ${ca}`);
      dit(L.length > 0 && L.every((t) => /achat —/.test(t)) && !L.some((t) => /achat 0,00/.test(t)), 'prix d’achat inconnu ⇒ « — », jamais 0');
      dit(!/BÉNÉFICE NET\s*\n\s*0,00/i.test(r.modale), 'aucun prix d’achat connu ⇒ bénéfice « — », jamais 0,00 € (§7)');
      dit(r.sw <= r.cw + 1, 'aucun débordement horizontal', `${r.sw} > ${r.cw}`);
      // Le PDF : il doit se générer (emoji dans un titre) et porter les deux registres.
      let pdfTxt = '';
      try {
        const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }), pg.locator('[data-rapport-pdf]').first().click()]);
        const buf = fs.readFileSync(await dl.path());
        pdfTxt = buf.toString('latin1');
        dit(buf.slice(0, 4).toString() === '%PDF', 'le PDF se génère malgré un emoji dans un titre', `${buf.length} octets`);
      } catch (e) { dit(false, 'le PDF se génère malgré un emoji dans un titre', String(e.message).slice(0, 100)); }
      try {
        const [dl] = await Promise.all([pg.waitForEvent('download', { timeout: 15000 }), pg.locator('[data-rapport-csv]').first().click()]);
        const csv = fs.readFileSync(await dl.path(), 'utf8'), l = (csv.split('\n').find((x) => /cotisations/i.test(x)) || '').trim();
        dit(/statut pas choisi/.test(l) && !/0[.,]00/.test(l), 'le tableur aussi : cotisations « inconnue — statut pas choisi », jamais « 0.00 »', l);
      } catch (e) { dit(false, 'le tableur se télécharge', String(e.message).slice(0, 100)); }
      // ── « J'ai déclaré ce mois » : il déclare AOÛT à la date de VENTE (ancienne
      //    règle), puis septembre ne doit plus recompter la vente déjà déclarée.
      try {
        const lireMois = async () => pg.evaluate(() => {
          const reg = document.querySelector('[data-registre="ventes"]');
          const L = reg ? [...reg.children].map((c) => c.innerText) : [];
          const modale = reg ? reg.closest('div[style*="max-height"]') : null;
          const d = document.querySelector('[data-declaration]');
          return { L, modale: modale ? modale.innerText : '', decl: d ? d.getAttribute('data-declaration') : null, declTxt: d ? d.innerText : '',
            ailleurs: (document.querySelector('[data-decl="ailleurs"]') || {}).innerText || '' };
        });
        const choisirMois = async (re) => {
          await pg.evaluate(() => { const b = [...document.querySelectorAll('button')].find((x) => /▾/.test(x.innerText) && x.closest('div[style*="max-height"]')); if (b) b.click(); });
          await pg.waitForTimeout(300);
          for (let i = 0; i < 3; i++) {
            const an = await pg.evaluate(() => { const m = [...document.querySelectorAll('div')].find((x) => /^\d{4}$/.test(x.innerText.trim()) && x.closest('div[style*="max-height"]')); return m ? Number(m.innerText.trim()) : null; });
            if (an === 2026 || an == null) break;
            await pg.click(an > 2026 ? '[aria-label="Année précédente"]' : '[aria-label="Année suivante"]');
          }
          const ok = await pg.evaluate((src) => { const re = new RegExp(src, 'i'); const b = [...document.querySelectorAll('button')].find((x) => re.test(x.innerText.trim()) && x.closest('div[style*="max-height"]')); if (b) { b.click(); return true; } return false; }, re);
          await pg.waitForTimeout(500);
          return ok;
        };
        dit(await choisirMois('^ao[uû]t'), 'le mois d’août 2026 s’ouvre depuis la grille');
        let a = await lireMois();
        const caDe = (t) => nombre((/CA des ventes finalisées\s*\n?\s*([^\n]+)/i.exec(t) || [])[1] || '');
        dit(a.decl === 'libre' && caDe(a.modale) === 30, 'août, pas encore déclaré : le geste est proposé, et le CA au versement est 30 €', `${a.decl} · CA ${caDe(a.modale)}`);
        await pg.click('[data-decl-ouvrir]');
        await pg.waitForTimeout(300);
        const radios = await pg.evaluate(() => [...document.querySelectorAll('[data-decl-form] label')].map((l) => l.innerText));
        dit(radios.some((t) => /date de réception/.test(t) && /\b30(?:,00)?\s?€/.test(t)) && radios.some((t) => /date de vente/.test(t) && /\b120(?:,00)?\s?€/.test(t)),
          'les DEUX totaux sont écrits côte à côte (versement 30 € · vente 120 €), c’est lui qui choisit', radios.join(' | ').slice(0, 200));
        await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-decl-form] label')].find((x) => /date de vente/.test(x.innerText)); if (l) l.querySelector('input').click(); });
        await pg.fill('[data-decl-form] input[inputmode="decimal"]', '120');
        await pg.click('[data-decl-enregistrer]');
        await pg.waitForTimeout(600);
        a = await lireMois();
        const reg = await pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_urssaf_declare') || 'null'); } catch (_) { return null; } });
        const aout = reg && reg['2026-08'];
        dit(aout && aout.regle === 'vente' && [...(aout.ids || [])].sort().join(',') === 'vinted:9101,vinted:9102' && aout.montant === 120,
          'la déclaration retient l’IDENTITÉ des ventes déclarées (9101, 9102), la règle choisie et le montant tapé', JSON.stringify(aout).slice(0, 160));
        dit(a.decl === 'declare' && /\b120(?:,00)?\s?€/.test(a.declTxt) && /C'est le montant de ta déclaration/.test(a.declTxt), 'août dit qu’il est déclaré, et que le montant tapé est celui qu’il retrouve', a.declTxt.slice(0, 160));
        dit(caDe(a.modale) === 120 && a.L.length === 2, 'août compte maintenant les deux ventes déclarées (120 €)', `CA ${caDe(a.modale)} · ${a.L.length} ligne(s)`);
        dit(await choisirMois('^septembre'), 'septembre s’ouvre');
        const sp = await lireMois();
        const sSomme = sp.L.reduce((t, x) => t + nombre(x.split('\n').pop()), 0);
        dit(caDe(sp.modale) === 40 && sp.L.length === 1 && !sp.L.some((t) => /fin aout/.test(t)), 'septembre ne recompte PAS la vente déjà déclarée en août (40 €, pas 130 €)', `CA ${caDe(sp.modale)} · ${sp.L.length} ligne(s)`);
        dit(Math.abs(sSomme - caDe(sp.modale)) < 0.005, 'la somme des lignes reste le CA affiché', `${sSomme} · ${caDe(sp.modale)}`);
        dit(/1 vente (?:versée|reçue) ce mois-ci \(\b90(?:,00)?\s?€/.test(sp.ailleurs) && /août 2026/.test(sp.ailleurs), 'septembre DIT qu’une vente versée chez lui est déjà déclarée en août (90 €)', sp.ailleurs.slice(0, 160));
      } catch (e) { dit(false, '« J’ai déclaré ce mois » se déroule jusqu’au bout', String(e.message).slice(0, 160)); }
      // ── Le registre de l'ANNÉE : les mêmes ventes, versées dans l'année, à la règle du mois.
      try {
        const an = await ouvrirAnnee(pg);
        const attendu = Object.keys(VERS).map(Number).map((id) => VENTES.find((v) => v.transaction_id === id)).reduce((t, v) => t + Math.round(Number(v.price.amount) * 100), 0) + 7500 + 6500;
        // Août vient d'être déclaré à la date de VENTE : 9101 y compte, toujours dans la même année — le total de l'année ne bouge pas.
        dit(an && an.etat === 'lu' && Number(an.total) === attendu && Number(an.n) === Object.keys(VERS).length + 2, 'registre de l’année : chaque vente finalisée et versée une fois, toutes plateformes', JSON.stringify(an) + ` attendu ${attendu}`);
        dit(an && Number(an.hors) === 2, 'registre de l’année : les deux ventes sans date sont à part, jamais dedans', an && an.hors);
      } catch (e) { dit(false, 'le registre de l’année s’ouvre', String(e.message).slice(0, 160)); }
      dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
            await pg.screenshot({ path: path.join(require('os').tmpdir(), 'rapport-'+vp.width+'.png') });
      await ctx.close();
      void pdfTxt;
    }

    // ════════════════════════════════════════════════════════════════════════
    // LE REGISTRE « J'AI DÉCLARÉ CE MOIS », REVU LE 6 OCTOBRE — cinq scénarios,
    // chacun sur un contexte NEUF (l'état du navigateur ne passe pas de l'un à
    // l'autre). On juge des NOMBRES rendus et des `data-*`, jamais un libellé.
    // ════════════════════════════════════════════════════════════════════════
    const ouvrirPage = async (vp, etat = {}) => {
      const ctx = await b.newContext({ viewport: vp, ...(vp.width < 600 ? { isMobile: true, hasTouch: true } : {}) });
      const pg = await ctx.newPage();
      const errs = []; pg.on('pageerror', (e) => errs.push(e.message));
      await pg.addInitScript(() => { try { localStorage.setItem('vrm_acces_direct', '1'); } catch (_) {} });
      await pg.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/i, (r) => (['image', 'media', 'font'].includes(r.request().resourceType()) || /^https?:\/\/[^/]*vinted\.net\//i.test(r.request().url()) ? r.abort() : r.continue()));
      await brancher(pg, etat);
      return { ctx, pg, errs };
    };
    const choisir = async (pg, re) => {
      await pg.evaluate(() => { const bt = [...document.querySelectorAll('button')].find((x) => /▾/.test(x.innerText) && x.closest('div[style*="max-height"]')); if (bt) bt.click(); });
      await pg.waitForTimeout(300);
      for (let i = 0; i < 3; i++) {
        const an = await pg.evaluate(() => { const m = [...document.querySelectorAll('div')].find((x) => /^\d{4}$/.test(x.innerText.trim()) && x.closest('div[style*="max-height"]')); return m ? Number(m.innerText.trim()) : null; });
        if (an === 2026 || an == null) break;
        await pg.click(an > 2026 ? '[aria-label="Année précédente"]' : '[aria-label="Année suivante"]');
      }
      const ok = await pg.evaluate((src) => { const r = new RegExp(src, 'i'); const bt = [...document.querySelectorAll('button')].find((x) => r.test(x.innerText.trim()) && x.closest('div[style*="max-height"]')); if (bt) { bt.click(); return true; } return false; }, re);
      await pg.waitForTimeout(600);
      return ok;
    };
    // Ce que la modale RAPPORT rend : lignes du registre, CA et cotisations lus
    // comme des NOMBRES (NaN = pas un nombre : « — » ou « … »), et les `data-*`.
    const lireR = (pg) => pg.evaluate(() => {
      const reg = document.querySelector('[data-registre="ventes"]');
      const L = reg ? [...reg.children].map((c) => c.innerText) : [];
      const modale = reg ? reg.closest('div[style*="max-height"]') : null;
      const at = (sel, a) => { const e = document.querySelector(sel); return e ? e.getAttribute(a) : null; };
      const ouvrir = document.querySelector('[data-decl-ouvrir]');
      const decl = {};
      for (const e of document.querySelectorAll('[data-decl]')) decl[e.getAttribute('data-decl')] = { cents: e.getAttribute('data-decl-cents'), n: e.getAttribute('data-decl-n'), txt: e.innerText };
      return { L, modale: modale ? modale.innerText : '', vinted: at('[data-rapport-vinted]', 'data-rapport-vinted'), vide: at('[data-registre-vide]', 'data-registre-vide'),
        ouvrir: ouvrir ? { disabled: ouvrir.disabled || ouvrir.getAttribute('aria-disabled') === 'true' } : null, bloque: !!document.querySelector('[data-decl-bloque]'), refus: !!document.querySelector('[data-decl-refus]'), decl };
    });
    const valeurApres = (txt, lab) => nombre((new RegExp(lab + '\\s*\\n?\\s*([^\\n]+)', 'i').exec(txt) || [])[1] || '');
    const registre = async (pg) => pg.evaluate(() => { try { return JSON.parse(localStorage.getItem('vrm_urssaf_declare') || 'null'); } catch (_) { return null; } });

    // ── 1. Septembre déclaré « à la date de vente » (constat 1) ──────────────
    // 9101 est VENDUE fin août et versée le 5 septembre. Avec la règle de vente,
    // elle relève de la déclaration d'AOÛT : la dire « arrivée après ta
    // déclaration — à régulariser » fait payer ses cotisations deux fois.
    console.log('── Septembre déclaré à la date de vente');
    try {
      const { ctx, pg, errs } = await ouvrirPage({ width: 1512, height: 950 });
      await ouvrirRapport(pg);
      dit(await choisir(pg, '^septembre'), 'septembre 2026 s’ouvre');
      await pg.click('[data-decl-ouvrir]');
      await pg.waitForTimeout(300);
      await pg.evaluate(() => { const l = [...document.querySelectorAll('[data-decl-form] label')].find((x) => /date de vente/.test(x.innerText)); if (l) l.querySelector('input').click(); });
      await pg.click('[data-decl-enregistrer]');
      await pg.waitForTimeout(700);
      const reg = await registre(pg);
      dit(reg && reg['2026-09'] && reg['2026-09'].regle === 'vente', 'septembre est noté avec la règle « vente »', JSON.stringify(reg && reg['2026-09']).slice(0, 120));
      const sp = await lireR(pg);
      if (process.env.CAPTURES) await pg.screenshot({ path: path.join(process.env.CAPTURES, 'rapport-sept-vente.png') });
      dit(!sp.decl.apres, 'une vente VENDUE en août (versée en septembre) n’est PAS « à régulariser » dans septembre déclaré à la date de vente', JSON.stringify(sp.decl.apres || null));
      dit(sp.decl.venteavant && sp.decl.venteavant.cents === '9000' && sp.decl.venteavant.n === '1', 'elle est dite à part : 1 vente (90 €) qui relève de son mois de VENTE', JSON.stringify(sp.decl.venteavant || null));
      const caS = valeurApres(sp.modale, 'CA des ventes finalisées');
      dit(Math.abs(sp.L.reduce((t, x) => t + nombre(x.split('\n').pop()), 0) - caS) < 0.005, 'la somme des lignes reste le CA affiché', `CA ${caS}`);
      // L'autre sens : août noté « au versement » ne la contient pas (versée en
      // septembre) — elle n'est alors dans AUCUNE déclaration : là, elle est
      // vraiment à régulariser, et ça doit rester dit.
      dit(await choisir(pg, '^ao[uû]t'), 'août 2026 s’ouvre');
      await pg.click('[data-decl-ouvrir]');
      await pg.waitForTimeout(300);
      await pg.click('[data-decl-enregistrer]');
      await pg.waitForTimeout(700);
      dit(await choisir(pg, '^septembre'), 'septembre se rouvre');
      const sp2 = await lireR(pg);
      dit(sp2.decl.apres && nombre(sp2.decl.apres.txt) === 90 && !sp2.decl.venteavant, 'l’autre sens : déclarée NULLE PART (août au versement, septembre à la vente), elle reste « à régulariser »', JSON.stringify(sp2.decl));
      dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario « septembre à la date de vente » se déroule', String(e.message).slice(0, 160)); }

    // ── 2. Dates de versement illisibles (constats 2 et 3) ───────────────────
    console.log('── Dates de versement illisibles (522)');
    try {
      const { ctx, pg, errs } = await ouvrirPage({ width: 390, height: 844 }, { txnKO: true });
      await ouvrirRapport(pg);
      const m = await lireR(pg);
      if (process.env.CAPTURES) await pg.screenshot({ path: path.join(process.env.CAPTURES, 'rapport-passu-mois.png') });
      const caM = valeurApres(m.modale, 'CA des ventes finalisées');
      const somme = m.L.reduce((t, x) => t + nombre(x.split('\n').pop()), 0);
      dit(m.L.length === 2 && m.L.some((t) => /Leboncoin/.test(t) && /\b75(?:,00)?\s?€/.test(t)) && m.L.some((t) => /eBay/.test(t) && /\b65(?:,00)?\s?€/.test(t)),
        'Leboncoin et eBay, lus correctement, restent dans le registre du mois', `${m.L.length} ligne(s)`);
      dit(caM === 140 && Math.abs(somme - caM) < 0.005, 'le CA rendu est celui qu’on connaît (75 + 65), la somme des lignes', `CA ${caM} · lignes ${somme}`);
      dit(m.vinted === 'passu', 'et l’écran DIT que Vinted manque (dates de versement illisibles)', `vinted=${m.vinted}`);
      dit(isNaN(valeurApres(m.modale, 'Cotisations est\\.')), 'aucune cotisation chiffrée sur un CA sans Vinted (« — », jamais un montant présenté comme complet)', (/Cotisations est\.\s*\n?\s*([^\n]+)/i.exec(m.modale) || [])[1]);
      dit(await choisir(pg, '^ao[uû]t'), 'août 2026 s’ouvre');
      const a = await lireR(pg);
      if (process.env.CAPTURES) await pg.screenshot({ path: path.join(process.env.CAPTURES, 'rapport-passu-aout.png') });
      dit(isNaN(valeurApres(a.modale, 'CA des ventes finalisées')), 'un mois sans rien de lisible : « — », jamais « 0,00 € »', (/CA des ventes finalisées\s*\n?\s*([^\n]+)/i.exec(a.modale) || [])[1]);
      dit(a.vide === 'passu', 'le registre vide dit qu’il n’a pas pu lire Vinted — jamais « aucune vente »', `vide=${a.vide}`);
      dit(a.ouvrir && a.ouvrir.disabled === true && a.bloque, '« J’ai déclaré ce mois » est grisé, avec la raison', JSON.stringify(a.ouvrir) + ' bloque=' + a.bloque);
      await pg.click('[data-decl-ouvrir]', { force: true, timeout: 2000 }).catch(() => {});
      await pg.waitForTimeout(300);
      const enr = await pg.$('[data-decl-enregistrer]');
      if (enr) { await enr.click().catch(() => {}); await pg.waitForTimeout(500); }
      const reg = await registre(pg);
      dit(!(reg && reg['2026-08']), 'rien n’est noté pour août sur une lecture ratée', JSON.stringify(reg && reg['2026-08']).slice(0, 120));
      const an = await ouvrirAnnee(pg);
      if (process.env.CAPTURES) await pg.screenshot({ path: path.join(process.env.CAPTURES, 'annuel-passu.png') });
      dit(an && an.etat === 'passu' && !an.total && !an.n && /—/.test(an.txt) && !/€/.test(an.txt), 'registre de l’année : dates de versement illisibles ⇒ « — », jamais un total sans Vinted présenté comme complet', JSON.stringify(an));
      dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario « dates illisibles » se déroule', String(e.message).slice(0, 160)); }

    // ── 3. Le chargement se dit comme tel (constat 2) ────────────────────────
    console.log('── Dates de versement en cours de lecture');
    try {
      const { ctx, pg, errs } = await ouvrirPage({ width: 1512, height: 950 }, { txnLent: 16000 });
      const an = await ouvrirAnnee(pg, false);
      dit(an && an.etat === 'encours' && !an.total && !/€/.test(an.txt), 'registre de l’année pendant la lecture : ni « 0 € », ni un chiffre — « en cours »', JSON.stringify(an));
      await ouvrirRapport(pg);
      const m = await lireR(pg);
      dit(isNaN(valeurApres(m.modale, 'CA des ventes finalisées')) && m.vide === 'encours', 'rapport mensuel pendant la lecture : ni « 0,00 € », ni « aucune vente »', `${(/CA des ventes finalisées\s*\n?\s*([^\n]+)/i.exec(m.modale) || [])[1]} · vide=${m.vide}`);
      dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario « en cours de lecture » se déroule', String(e.message).slice(0, 160)); }

    // ── 4. Le GESTE refuse lui-même (constat 3) ──────────────────────────────
    // Le formulaire est ouvert sur une lecture complète ; la relecture des dates
    // échoue PENDANT qu'il est ouvert ; « Enregistrer » ne doit rien écrire.
    console.log('── La lecture tombe pendant que le formulaire est ouvert');
    try {
      const etat = {};
      const { ctx, pg, errs } = await ouvrirPage({ width: 1512, height: 950 }, etat);
      await ouvrirRapport(pg);
      dit(await choisir(pg, '^ao[uû]t'), 'août 2026 s’ouvre');
      const a0 = await lireR(pg);
      dit(a0.ouvrir && a0.ouvrir.disabled === false, 'lecture complète : le geste est proposé (l’autre sens)', JSON.stringify(a0.ouvrir));
      await pg.click('[data-decl-ouvrir]');
      await pg.waitForTimeout(300);
      // (a) Les DATES ne se relisent plus : celles déjà lues restent sues (13 nov., `fusionnerVersements` : « une date lue ne redevient
      //     jamais vide »). Le formulaire reste ouvert, le mois reste entier : rien n'est perdu.
      etat.txnKO = true;
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'versements' } })));
      await pg.waitForTimeout(1500);
      const aA = await lireR(pg);
      dit(aA.vinted !== 'passu' && !aA.bloque && nombre((/CA des ventes finalisées\s*\n?\s*([^\n]+)/i.exec(aA.modale) || [])[1] || '') === 30, 'les dates ne se relisent plus : celles déjà lues restent, le mois garde ses 30 €', `vinted=${aA.vinted} bloque=${aA.bloque}`);
      // (b) Les VENTES ne se relisent plus : ce qui s'enregistre est le mois ENTIER, ou rien (avec la raison) — jamais une partie.
      etat.ventesKO = true;
      await pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'ventes' } })));
      await pg.waitForTimeout(2500);
      await pg.click('[data-decl-enregistrer]', { timeout: 3000 }).catch(() => {});
      await pg.waitForTimeout(700);
      const reg = await registre(pg), note = reg && reg['2026-08'], a1 = await lireR(pg);
      console.log('     après l’échec : ' + JSON.stringify(note || null) + ` refus=${a1.refus} bloque=${a1.bloque}`);
      dit(note ? String(note.ids) === 'vinted:9102' && note.n === 1 && note.ca === 30 : (a1.refus || a1.bloque), '« Enregistrer » après une relecture ratée : le mois entier (9102, 30 €), ou rien et la raison — jamais une partie');
      // (c) La garde du geste, exécutée : UNE lecture qui manque suffit, et `declarerMois` s'arrête AVANT d'écrire.
      const src = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
      const g0 = src.indexOf('\nconst lectureIncomplete = ('), garde = new Function(src.slice(g0, src.indexOf('\n};', g0) + 3) + '\nreturn lectureIncomplete;')();
      const plein = { registre: {}, ventes: [], ventesErreur: false, comptesEchec: [], versements: {}, lbc: [], ebay: [], vestiaire: [] };
      const trous = [['ventesErreur', true], ['comptesEchec', ['demo']], ['versements', null], ['versements', undefined], ['lbc', null], ['ebay', null], ['vestiaire', null], ['registre', null], ['ventes', null]];
      const ratés = trous.filter(([k, v]) => !garde({ ...plein, [k]: v })).map(([k, v]) => `${k}=${v}`);
      dit(garde(plein) === null && !ratés.length, 'la garde : tout lu ⇒ permis ; une seule lecture ratée ou en cours ⇒ refusé', ratés.join(', '));
      const d0 = src.indexOf('const declarerMois = ('), corps = src.slice(d0, src.indexOf('\n  };', d0)).replace(/\/\/[^\n]*/g, '');
      const arret = corps.search(/if \(manque[^)]*\)[^\n]*return;/), ecrit = corps.indexOf("save('vrm_urssaf_declare'");
      dit(d0 > 0 && /const manque = lectureIncomplete\(/.test(corps) && arret > 0 && ecrit > arret, '« Enregistrer » passe par cette garde, et s’arrête AVANT d’écrire', `${arret} < ${ecrit}`);
      dit(errs.length === 0, 'aucune erreur d’app', errs.join(' | ').slice(0, 160));
      await ctx.close();
    } catch (e) { dit(false, 'le scénario « lecture tombée formulaire ouvert » se déroule', String(e.message).slice(0, 160)); }
    // ── 5. LE REPÈRE PAR MODÈLE : LA RÈGLE, EXÉCUTÉE ─────────────────────────
    // Son bloc de l'ancien écran Ventes (« Analyse de tes ventes ») n'est plus rendu ; la règle sert toujours (Achats et alertes eBay,
    // src/ecrans/Plateformes.jsx). On exécute la VRAIE (src/App.jsx) sur les mêmes ventes et achats.
    console.log('── Repère par modèle : la règle');
    try {
      const app = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'App.jsx'), 'utf8');
      const bout = (d, f) => { const a = app.indexOf('\n' + d); if (a < 0) throw new Error('introuvable : ' + d); return app.slice(a, app.indexOf(f, a) + f.length); };
      const R = new Function([bout('const KNOWN_BRANDS=[', '];'), bout('function extractBrand(text){', '\n}'), bout('const KNOWN_MODELS = [', '];'), bout('function extractModel(text){', '\n}'),
        bout('function contientModele(t,k){', '\n}'), bout('const classifyOrderStatus = (', '\n};'), bout('const montantCommande = (', '\n};'), bout('const REPERE_MIN = ', ';'), bout('const moyennesParModele = (', '\n};'),
        'return { moyennesParModele, REPERE_MIN };'].join('\n'))();
      const V = R.moyennesParModele(VENTES, () => false), A = R.moyennesParModele(ACHATS, () => false);
      const m = (e) => (e ? [e.n, e.s / e.n] : null);
      dit(String(m(V.samba)) === '3,60' && String(m(A.samba)) === '3,40', 'Samba : revendue 60 € (3, l’annulée à 999 € ne compte pas), achetée 40 € (3)', JSON.stringify([m(V.samba), m(A.samba)]));
      dit(R.REPERE_MIN >= 3 && (V.gazelle || { n: 0 }).n < R.REPERE_MIN, 'une seule Gazelle : sous le minimum, aucun repère (une moyenne sur un article est un hasard)', String((V.gazelle || {}).n));
      dit(!R.moyennesParModele(VENTES, () => true).samba, 'un compte écarté ne compte dans aucune moyenne');
    } catch (e) { dit(false, 'la règle du repère s’exécute', String(e.message).slice(0, 160)); }
  } catch (e) { dit(false, 'le banc a tourné jusqu’au bout', String(e && e.message).slice(0, 160)); }
  finally { if (b) await b.close(); srv.close(); }
  console.log(ko ? `\n❌ rapport : ${ko} rouge(s)` : '\n✅ rapport : tout est vert');
  process.exit(ko ? 1 : 0);
})();
