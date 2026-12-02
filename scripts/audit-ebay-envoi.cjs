// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : L'ENVOI eBAY « COMME VINTED » (1er déc., lot `ebay-envoi`)
//         node scripts/audit-ebay-envoi.cjs            (règles + vraie relecture + mutations)
//         node scripts/audit-ebay-envoi.cjs --sans-mutations
// ═══════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « gérer les livraisons parfaitement, absolument tout » ; « les
// étiquettes doivent arriver dans Imprimer, dans les ventes ». §2.8 : l'ACHETEUR paie
// le bordereau, eBay fournit l'étiquette prépayée ; VRM n'en achète JAMAIS.
// Tout est INVENTÉ ici (commandes, réponses d'eBay, PDF) ; aucun réseau.
//   G. « Livrée » DITE PAR eBAY (`GetOrders` → `ActualDeliveryTime`), jamais par un délai ;
//      la VRAIE relecture (api/_lib/ebay-relecture.js) range la date par n° de commande ;
//      eBay muet ⇒ rien n'est écrit ; une date prouvée ne s'efface jamais.
//   H. L'étiquette prise sur eBay, DÉPOSÉE sur la vente : pas un PDF, l'étiquette d'une
//      AUTRE commande, un n° de suivi déjà ailleurs, une étiquette déjà rangée ⇒ refusés ;
//      50 commandes au même titre ⇒ chacune SON étiquette ; imprimée ⇒ plus cochée d'office.
// Mutations (copie de l'arbre mutée, l'audit relancé DEPUIS elle, doit être ROUGE) :
//   delai        : « livrée » déduite de 7 jours écoulés depuis l'expédition
//   autre        : le n° de commande lu dans le PDF n'est plus comparé
//   efface       : une nouvelle lecture sans date efface une livraison prouvée
//   recoche      : une étiquette eBay imprimée est recochée d'office
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
require(require('path').join(__dirname, '_horloge-notif.cjs'));
const path = require('path'), fs = require('fs'), os = require('os');
const { execFileSync } = require('child_process');
const RACINE = process.env.RACINE || path.join(__dirname, '..');
let ko = 0, n = 0;
const dit = (c, m, d) => { n++; if (!c) ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (d ? ' — ' + d : '')); };
const essaie = async (nom, f) => { try { await f(); } catch (e) { dit(false, nom + ' — exécuté', String(e && e.stack || e).split('\n').slice(0, 3).join(' | ').slice(0, 300)); } };
const imp = (rel) => import('file://' + path.join(RACINE, rel));
const J = 86400000;
const iso = (dj) => new Date(Date.now() + dj * J).toISOString();
const octets = (t) => new Uint8Array(Buffer.from(t, 'latin1'));
const PDF = (corps = '') => octets('%PDF-1.4\n' + corps + '\ntrailer<<>>\n%%EOF\n');

const commande = (id, o = {}) => ({
  orderId: id, creationDate: o.cree || iso(-3), orderPaymentStatus: 'PAID', orderFulfillmentStatus: o.st || 'FULFILLED',
  fulfillmentHrefs: ['https://api.ebay.com/sell/fulfillment/v1/order/' + id + '/shipping_fulfillment/F1'],
  lineItems: [{ lineItemId: 'L' + id, title: 'Nike Air Max 1 bleu 44', sku: 'VRM-41', legacyItemId: '1100', quantity: 1 }],
  ...(o.x || {}),
});
const reponseGetOrders = (lignes, ack = 'Success') => `<?xml version="1.0" encoding="UTF-8"?><GetOrdersResponse xmlns="urn:ebay:apis:eBLBaseComponents"><Ack>${ack}</Ack><OrderArray>${
  lignes.map(([id, dates]) => `<Order><OrderID>${id}</OrderID><TransactionArray>${dates.map((d) => `<Transaction><ShippingServiceSelected><ShippingPackageInfo><EstimatedDeliveryTimeMax>2026-11-20T10:00:00.000Z</EstimatedDeliveryTimeMax>${d ? `<ActualDeliveryTime>${d}</ActualDeliveryTime>` : ''}</ShippingPackageInfo></ShippingServiceSelected></Transaction>`).join('')}</TransactionArray></Order>`).join('')}</OrderArray></GetOrdersResponse>`;

// ── G. « LIVRÉE » DITE PAR eBAY ─────────────────────────────────────────────
async function sectionG() {
  const lv = await imp('api/_lib/ebay-livraison.js');
  const L = lv.livraisonsDeGetOrders(reponseGetOrders([['12-34567-89012', ['2026-11-29T09:00:00.000Z']], ['12-34567-89013', [null]], ['12-34567-89014', ['2026-11-28T09:00:00.000Z', null]]]));
  dit(L && L['12-34567-89012'] && L['12-34567-89012'].livreLe === '2026-11-29T09:00:00.000Z' && L['12-34567-89013'] && L['12-34567-89013'].livreLe === null && L['12-34567-89014'].livreLe === null,
    'G1 `ActualDeliveryTime` lu par n° de commande ; la date ESTIMÉE ne vaut rien ; une ligne sans date ⇒ pas livrée', JSON.stringify(L));
  dit(lv.livraisonsDeGetOrders(reponseGetOrders([], 'Failure')) === null && lv.livraisonsDeGetOrders('<html>erreur</html>') === null && lv.livraisonsDeGetOrders('') === null,
    'G2 eBay en échec ou réponse illisible ⇒ null (« pas su »), jamais {}');
  const xml = lv.xmlGetOrdersLivraison(['12-34567-89012', '<x>', '12-34567-89013']);
  dit(/<OrderID>12-34567-89012<\/OrderID><OrderID>12-34567-89013<\/OrderID>/.test(xml) && !/<x>/.test(xml) && /<OrderRole>Seller<\/OrderRole>/.test(xml), 'G3 la requête ne porte que des n° de commande (aucune adresse, rien d\'injecté)', xml.slice(0, 160));
  const vieille = commande('12-34567-89012', { cree: iso(-30) });
  const e1 = lv.etatEnvoiEbay(vieille, [{ numero: '12345678', transporteur: 'MONDIAL_RELAY', expedieLe: iso(-29) }], () => null);
  dit(e1 && e1.etat === 'route' && !e1.livree, 'G4 expédiée il y a 29 jours, rien de dit ⇒ toujours « En route » (jamais « livrée » par un délai)', JSON.stringify(e1));
  const e2 = lv.etatEnvoiEbay({ ...vieille, _livreEbay: '2026-11-29T09:00:00.000Z' }, [], () => null);
  dit(e2 && e2.etat === 'livree' && e2.livree && e2.parEbay, 'G5 eBay dit livrée (`_livreEbay`) ⇒ « Livrée », même sans n° de suivi lu', JSON.stringify(e2));
  dit(lv.etatEnvoiEbay({ ...commande('x', { st: 'NOT_STARTED' }), _livreEbay: '2026-11-29T09:00:00.000Z' }, []) === null, 'G6 une commande pas partie n\'est jamais « livrée »');
  const sel = lv.commandesALivrer([commande('A-1'), commande('A-2', { cree: iso(-60) }), commande('A-3', { st: 'NOT_STARTED' }), commande('A-4'), commande('A-5')],
    { 'A-4': { livreLe: '2026-11-29T09:00:00.000Z' }, 'A-5': { livLusAt: iso(-0.01) } });
  dit(sel.map((o) => o.orderId).join(',') === 'A-1', 'G7 à interroger : parties, ≤ 45 j, pas déjà livrées, pas relues dans l\'heure', sel.map((o) => o.orderId).join(','));

  const fz = lv.fusionLivraisons({ parCommande: { 'A-1': { suivis: [{ numero: '12345678' }], livreLe: '2026-11-29T09:00:00.000Z' } } }, { 'A-1': { livreLe: null }, 'A-2': { livreLe: null } }, ['A-1', 'A-2'], Date.parse('2026-12-01T10:00:00Z'));
  dit(fz && fz.parCommande['A-1'].livreLe === '2026-11-29T09:00:00.000Z' && fz.parCommande['A-1'].suivis.length === 1 && fz.parCommande['A-2'].livreLe === undefined && fz.parCommande['A-2'].livLusAt,
    'G7b la fusion : une date prouvée reste, le n° de suivi reste, une commande pas livrée est seulement datée « relue »', JSON.stringify(fz && fz.parCommande));
  dit(lv.fusionLivraisons({ parCommande: {} }, null, ['A-1']) === undefined, 'G7c lecture ratée ⇒ aucune écriture');
  // La VRAIE relecture : faux eBay + fausse base (50 commandes au même titre).
  const { fauxInbound, A } = require(path.join(__dirname, '_faux-inbound.cjs'));
  const F = fauxInbound(RACINE); F.vider();
  const ids = Array.from({ length: 20 }, (_, i) => `12-34567-${String(89100 + i)}`);
  const livrees = new Map([[ids[7], '2026-11-29T09:00:00.000Z']]);
  let enPanne = false, appels = 0, appelsLogistics = 0;
  const fauxEbay = async (url, opts = {}) => {
    const u = String(url);
    if (/\/sell\/logistics\//.test(u)) { appelsLogistics++; return new Response('{}', { status: 201 }); }
    if (/shipping_fulfillment/.test(u)) return enPanne ? new Response('', { status: 503 }) : new Response(JSON.stringify({ fulfillments: [] }), { status: 200 });
    if (/\/ws\/api\.dll/.test(u)) {
      appels++;
      if (enPanne) return new Response('', { status: 503 });
      const asked = [...String(opts.body || '').matchAll(/<OrderID>([^<]+)<\/OrderID>/g)].map((m) => m[1]);
      return new Response(reponseGetOrders(asked.map((i) => [i, [livrees.get(i) || null]])), { status: 200 });
    }
    return F.fauxFetch(url, opts);
  };
  global.fetch = fauxEbay;
  const rl = await imp('api/_lib/ebay-relecture.js');
  global.fetch = fauxEbay;
  const orders = ids.map((i) => commande(i));
  const r1 = await rl.relireSuivisCompte({ owner: A, suffixe: '', token: 'AT', orders });
  const pc = (F.base.get(`${A}|ebay_suivis`) || {}).parCommande || {};
  const avecDate = Object.entries(pc).filter(([, v]) => v && v.livreLe).map(([k]) => k);
  dit(r1.ok && appels === 1 && avecDate.length === 1 && avecDate[0] === ids[7], 'G8 vraie relecture, 20 commandes au même titre : UN GetOrders, la date rangée sur LA commande dont eBay l\'a dite, aucune autre', JSON.stringify({ r1, appels, avecDate }));
  dit(appelsLogistics === 0, 'G9 aucun appel à l\'API Logistics (achat d\'étiquette) pendant la relecture');
  // Une heure plus tard : eBay ne redit plus la date (réponse sans ActualDeliveryTime) ⇒ la livraison prouvée reste.
  livrees.clear();
  const r2 = await rl.relireSuivisCompte({ owner: A, suffixe: '', token: 'AT', orders, maintenant: Date.now() + 2 * 3600000 });
  const pc2 = (F.base.get(`${A}|ebay_suivis`) || {}).parCommande || {};
  dit(r2.ok && pc2[ids[7]] && pc2[ids[7]].livreLe === '2026-11-29T09:00:00.000Z', 'G10 une livraison prouvée ne s\'efface jamais (une lecture suivante sans date n\'y touche pas)', JSON.stringify(pc2[ids[7]]));
  // eBay muet : rien n'est écrit.
  F.vider(); enPanne = true; appels = 0;
  const r3 = await rl.relireSuivisCompte({ owner: A, suffixe: '', token: 'AT', orders });
  dit(!r3.ok && !F.base.get(`${A}|ebay_suivis`), 'G11 eBay muet ⇒ rien n\'est écrit (ni date, ni liste vide)', JSON.stringify(r3));
  enPanne = false;
  // L'écriture rate : la relecture le dit (jamais « ok »).
  F.vider(); livrees.set(ids[3], '2026-11-30T09:00:00.000Z'); F.panne((id) => /ebay_suivis/.test(id));
  const r4 = await rl.relireSuivisCompte({ owner: A, suffixe: '', token: 'AT', orders });
  dit(!r4.ok && r4.reason, 'G12 écriture ratée ⇒ la relecture le dit (jamais « ok »)', JSON.stringify(r4));
  F.panne(null);
}

// ── H. L'ÉTIQUETTE DÉPOSÉE SUR LA VENTE ─────────────────────────────────────
async function sectionH() {
  const lv = await imp('api/_lib/ebay-livraison.js');
  const dep = await imp('api/_lib/ebay-etiquette-deposee.js');
  dit(String(dep.NUMERO_COMMANDE_DEPOSEE) === String(lv.NUMERO_COMMANDE_EBAY), 'H0 la forme du n° de commande est la même que celle de l\'e-mail (une règle)');
  const V = (o) => dep.verdictEtiquetteDeposee({ orderId: '12-34567-89012', octets: PDF('1 0 obj<<>>endobj'), texte: '', autres: [], ...o });
  dit(V({ octets: octets('<html>pas un pdf</html>') }).raison === 'pasPdf' && V({ octets: new Uint8Array(0) }).raison === 'vide' && V({ octets: new Uint8Array(3_000_001).fill(37) }).raison === 'tropLourd',
    'H1 pas un PDF, vide, trop lourd ⇒ refusé (rien n\'est rangé)');
  const autre = V({ texte: 'Mondial Relay — Commande 12-34567-89099 — 87654321' });
  dit(!autre.ok && autre.raison === 'autreCommande', 'H2 le PDF porte le n° d\'une AUTRE commande ⇒ refusé (jamais sur la mauvaise paire)', JSON.stringify(autre));
  const sienne = V({ texte: 'Commande 12-34567-89012' });
  dit(sienne.ok && sienne.verifiee, 'H3 le PDF porte SON n° ⇒ rangé « vérifié »', JSON.stringify(sienne));
  const muet = V({ texte: null });
  dit(muet.ok && !muet.verifiee, 'H4 texte illisible ⇒ son toucher relie (pas « vérifié »)', JSON.stringify(muet));
  const doublon = V({ suiviPdf: '8765 4321', autres: [{ orderId: '12-34567-89099', suivi: '87654321' }] });
  dit(!doublon.ok && doublon.raison === 'suiviAilleurs', 'H5 le n° de suivi lu est celui de l\'étiquette d\'une autre commande ⇒ refusé', JSON.stringify(doublon));
  dit(V({ deja: true }).raison === 'deja' && V({ orderId: '' }).raison === 'sansCommande', 'H6 une étiquette déjà rangée n\'est jamais écrasée ; sans n° de commande, rien');
  // 50 commandes au même titre : chacune SON étiquette, sous SON n° de commande.
  const ids = Array.from({ length: 50 }, (_, i) => `12-34567-${String(89200 + i)}`);
  const cles = new Set(ids.map((i) => lv.idEtiquetteEbay(i)));
  const croises = ids.filter((i, k) => V({ orderId: i, texte: 'Nike Air Max 1 bleu 44 · Commande ' + ids[(k + 1) % 50] }).ok);
  dit(cles.size === 50 && croises.length === 0, 'H7 50 commandes au même titre : 50 lignes distinctes ; l\'étiquette d\'une voisine est refusée sur chacune', `${cles.size} clés, ${croises.length} croisées`);

  // Le lot : une étiquette eBay imprimée n'est plus cochée d'office ; une autre l'est.
  const ls = await imp('src/lotSelection.js');
  const x = (id, et) => ({ __autre: 'eb', key: 'e:principal:' + id, x: { orderId: id, titre: 'Nike Air Max 1 bleu 44' }, trNom: 'Mondial Relay', etiquette: et });
  const l1 = ls.ligneLotAutre(x('12-34567-89012', true), 0, { imprimesEb: { '12-34567-89012': '2026-12-01T08:00:00.000Z' } });
  const l2 = ls.ligneLotAutre(x('12-34567-89013', true), 1, { imprimesEb: { '12-34567-89012': '2026-12-01T08:00:00.000Z' } });
  const l3 = ls.ligneLotAutre(x('12-34567-89014', false), 2, {});
  const c = ls.cochesParDefaut([l1, l2, l3]);
  dit(l1.imprime && !c.has(l1.cle) && c.has(l2.cle) && !c.has(l3.cle) && l1.cochable && !l3.cochable, 'H8 Imprimer N bordereaux : l\'étiquette eBay imprimée n\'est plus cochée d\'office (choisissable), la neuve l\'est, sans étiquette reste grisée', JSON.stringify([...c]));
  const r = ls.resumeLot([l1, l2, l3]);
  dit(r.partent === 1 && r.dejaImprimes === 1 && r.ebay === 1, 'H9 le nombre du bouton : 1 part, 1 déjà imprimée, 1 eBay sans étiquette', JSON.stringify({ partent: r.partent, deja: r.dejaImprimes, ebay: r.ebay }));

  // Câblage de l'app (le chemin, pas l'orthographe) : la ligne écrite est celle de la commande, jamais écrasée,
  // après une lecture réussie ; le geste existe sur la rangée et dans le détail.
  const src = fs.readFileSync(path.join(RACINE, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8');
  // (2 déc.) Le dépôt vit dans src/ebayEtiquetteDepot.js, chargé au geste (budget de démarrage) ; l'app l'appelle.
  const f = fs.readFileSync(path.join(RACINE, 'src', 'ebayEtiquetteDepot.js'), 'utf8');
  dit(/const depotEbay = \(\) => import\('\.\.\/ebayEtiquetteDepot\.js'\);/.test(src) && /depotEbay\(\)\.then\(\(m\) => m\.deposerEtiquette\(/.test(src), 'H10a l\'app charge le dépôt au geste (rien au démarrage)');
  dit(/verdictEtiquetteDeposee\(/.test(f) && /withOwner\(\{ id: idEtiquetteEbay\(id\)/.test(f) && /ignore-duplicates/.test(f) && /if \(!Array\.isArray\(deja\) \|\| !autres\)[^\n]*return;/.test(f),
    'H10 l\'app : verdict d\'abord, ligne `email_bordebay_{n° de commande}`, jamais écrasée, lecture ratée ⇒ rien écrit');
  const ve = fs.readFileSync(path.join(RACINE, 'src', 'natif', 'ecrans', 'Ventes.jsx'), 'utf8');
  dit(/r\.gestes\.deposerEtiquette \?/.test(ve) && /G\.deposerEtiquette \?/.test(ve), 'H11 « Ajouter l\'étiquette » sur la rangée À expédier et dans le détail de la vente');
}

// ── MUTATIONS ──────────────────────────────────────────────────────────────
function copieArbre() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ebay-env-'));
  for (const sous of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, sous), path.join(d, sous), { recursive: true, filter: (s) => !/node_modules|\/fx\//.test(s) });
  for (const f of ['package.json']) if (fs.existsSync(path.join(RACINE, f))) fs.copyFileSync(path.join(RACINE, f), path.join(d, f));
  try { fs.symlinkSync(path.join(RACINE, 'node_modules'), path.join(d, 'node_modules')); } catch (_) {}
  return d;
}
const remplace = (d, rel, avant, apres) => { const f = path.join(d, rel); const t = fs.readFileSync(f, 'utf8'); if (!t.includes(avant)) throw new Error('mutation sans prise : ' + rel); fs.writeFileSync(f, t.replace(avant, apres)); };
const MUTATIONS = {
  delai: (d) => remplace(d, 'api/_lib/ebay-livraison.js', "if (!L.length) return { etat: 'expediee', suivi: '', livree: false };",
    "if (Date.now() - Date.parse((L[0] && L[0].expedieLe) || o.creationDate || '') > 7 * 86400000) return { etat: 'livree', suivi: L[0] ? L[0].numero : '', livree: true };\n  if (!L.length) return { etat: 'expediee', suivi: '', livree: false };"),
  autre: (d) => remplace(d, 'api/_lib/ebay-etiquette-deposee.js', "if (ns.length && !ns.includes(id)) return { ok: false, raison: 'autreCommande', lu: ns[0] };", ''),
  efface: (d) => remplace(d, 'api/_lib/ebay-livraison.js', "    if (x.livreLe) continue;\n    p[k] = { ...x, ...(lus[k].livreLe ? { livreLe: lus[k].livreLe } : {}), livLusAt", "    p[k] = { ...x, livreLe: lus[k].livreLe, livLusAt"),
  recoche: (d) => remplace(d, 'src/lotSelection.js', 'imprime: pdf ? imp : null,', 'imprime: null,'),
};

(async () => {
  for (const [nom, f] of [['G', sectionG], ['H', sectionH]]) await essaie('section ' + nom, f);
  if (!process.env.RACINE && !process.argv.includes('--sans-mutations')) {
    for (const nom of Object.keys(MUTATIONS)) {
      const d = copieArbre();
      try {
        MUTATIONS[nom](d);
        let rouge = false, sortie = '';
        try { sortie = execFileSync(process.execPath, [path.join(d, 'scripts', 'audit-ebay-envoi.cjs'), '--sans-mutations'], { env: { ...process.env, RACINE: d }, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 180000 }); }
        catch (e) { rouge = true; sortie = String(e.stdout || ''); }
        const kos = (sortie.match(/^KO /gm) || []).length;
        dit(rouge && kos > 0, `M mutation « ${nom} » ⇒ ROUGE`, `${kos} contrôle(s) rouge(s)`);
      } finally { try { fs.rmSync(d, { recursive: true, force: true }); } catch (_) {} }
    }
  }
  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-envoi : ${n - ko}/${n} verts`);
  process.exit(ko ? 1 : 0);
})();
