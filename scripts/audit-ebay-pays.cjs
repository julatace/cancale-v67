// ════════════════════════════════════════════════════════════════════════════
//  LES VENTES eBAY PAR PAYS (23 déc. 2026, décision D de Julien) — un CONSTAT, pour eBay seulement
//  EXÉCUTE src/ebay/paysVentes.js (et la vraie règle de destination api/_lib/ebay-a-expedier.js).
//    1 le pays : destination finale (programme international), envoi direct, authentification ⇒ adresse fiscale, rien ⇒ null
//    2 une vente : payée, pas annulée ni remboursée en entier ; une commande comptée une fois
//    3 l'argent : jamais converti ; inconnu ⇒ « sur N » ; « pas su » toujours en dernier ; non lu ⇒ null
//    4 l'écran : l'onglet eBay seul (jamais Vinted), aucun mot de conseil (« mieux », « vise », « conseil »…) dans ses textes
//  `--src chemin` · `--mutation=<nom>|toutes` ⇒ doit être ROUGE.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const iSrc = process.argv.indexOf('--src');
const RACINE = iSrc > 0 ? path.resolve(process.argv[iSrc + 1]) : path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').slice(11);
const PV = 'src/ebay/paysVentes.js';
const MUTATIONS = {
  authPasFiscal: [PV, "  if (d && d.programme === 'authentification') return fiscal;\n", ''],
  annuleeComptee: [PV, "  return e !== 'annulees';", "  return true;"],
  impayeeComptee: [PV, "  if (String((o && o.orderPaymentStatus) || '').toUpperCase() !== 'PAID') return false;\n", ''],
  doublon: [PV, "    if (vus.has(cle) || !vendue(o)) continue;", "    if (!vendue(o)) continue;"],
  pasSuFrance: [PV, "  return (d && code(d.pays)) || fiscal;", "  return (d && code(d.pays)) || fiscal || 'FR';"],
  pasSuPasDernier: [PV, "(a.pays == null) - (b.pays == null) || ", ''],
};
if (MUT) {
  const noms = MUT === 'toutes' ? Object.keys(MUTATIONS) : MUT.split(',');
  let rouges = 0;
  for (const nom of noms) {
    const [f, avant, apres] = MUTATIONS[nom] || [];
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mut-ebaypays-'));
    fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
    fs.mkdirSync(path.join(tmp, 'api'), { recursive: true }); fs.cpSync(path.join(RACINE, 'api', '_lib'), path.join(tmp, 'api', '_lib'), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
    const cible = path.join(tmp, f); const t = fs.readFileSync(cible, 'utf8');
    if (!t.includes(avant)) { console.log(`❓ ${nom} : texte introuvable`); continue; }
    fs.writeFileSync(cible, t.replace(avant, apres));
    const r = spawnSync(process.execPath, [__filename, '--src', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0; if (rouge) rouges++;
    console.log(`${rouge ? '✅' : '❌'} mutation ${nom} ⇒ ${rouge ? 'ROUGE' : 'reste vert'}`);
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(`${rouges}/${noms.length} mutations rouges`);
  process.exit(rouges === noms.length ? 0 : 1);
}
let ko = 0, n = 0;
const dit = (ok, nom, det) => { n++; if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${nom}${ok || det == null ? '' : ' — ' + JSON.stringify(det).slice(0, 300)}`); };
(async () => {
  let P;
  try { P = await import(path.join(RACINE, PV)); } catch (e) { dit(false, 'src/ebay/paysVentes.js se charge', e.message); console.log(`\n❌ audit-ebay-pays : ${ko} rouge(s)`); process.exit(1); }
  const cmd = (id, o = {}) => ({ orderId: id, orderPaymentStatus: 'PAID', orderFulfillmentStatus: 'FULFILLED', cancelStatus: { cancelState: 'NONE_REQUESTED' }, ...o });
  const direct = (c) => ({ fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', shippingStep: { shipTo: { contactAddress: { countryCode: c } } } }] });
  const inter = (c) => ({ fulfillmentStartInstructions: [{ ebaySupportedFulfillment: true, finalDestinationAddress: { countryCode: c }, shippingStep: { shipTo: { contactAddress: { countryCode: 'FR' } } } }] });
  const auth = (fisc) => ({ lineItems: [{ program: { authenticityVerification: { status: 'PENDING' } } }], buyer: fisc ? { taxAddressDetails: { countryCode: fisc } } : {},
    fulfillmentStartInstructions: [{ ebaySupportedFulfillment: true, shippingStep: { shipTo: { contactAddress: { countryCode: 'FR' } } } }] });
  dit(P.paysCommandeEbay(cmd('a', direct('DE'))) === 'DE' && P.paysCommandeEbay(cmd('b', inter('US'))) === 'US' && P.paysCommandeEbay(cmd('c', auth('IT'))) === 'IT'
    && P.paysCommandeEbay(cmd('d', auth(null))) === null && P.paysCommandeEbay(cmd('e', { _historique: true })) === null && P.paysCommandeEbay(cmd('f', { buyer: { taxAddressDetails: { countryCode: 'es' } } })) === 'ES',
    '1 pays : envoi direct (DE), programme international ⇒ destination finale (US, pas le centre en France), authentification ⇒ adresse fiscale (IT) sinon pas su, historique sans adresse ⇒ pas su',
    ['a', 'b', 'c', 'd', 'e'].map((x) => x));
  const recu = (o) => (o._recu === undefined ? null : o._recu);
  const lst = [
    cmd('1', { ...direct('DE'), _recu: 40 }), cmd('2', { ...direct('DE'), _recu: 25.5 }), cmd('2', { ...direct('DE'), _recu: 25.5 }),
    cmd('3', { ...direct('IT'), _recu: null }), cmd('4', { ...inter('US'), _recu: 80 }), cmd('5', { _recu: 10 }),
    cmd('6', { ...direct('ES'), orderPaymentStatus: 'PENDING', _recu: 99 }), cmd('7', { ...direct('ES'), orderPaymentStatus: 'FULLY_REFUNDED', _recu: 99 }),
    cmd('8', { ...direct('ES'), cancelStatus: { cancelState: 'CANCELED' }, _recu: 99 }),
    cmd('9', { ...direct('DE'), _compte: 'second', _recu: 12 }),
  ];
  const r = P.ventesParPaysEbay(lst, recu);
  const L = Object.fromEntries((r ? r.lignes : []).map((l) => [l.pays || '?', l]));
  dit(r && r.ventes === 6 && L.DE && L.DE.ventes === 3 && !L.ES, '2 six ventes : la commande 2 une fois, la 9 (autre compte) comptée, impayée / remboursée / annulée écartées (aucune vente en Espagne)', r);
  dit(r && L.DE.argent === 77.5 && L.IT && L.IT.argent === null && L.IT.argentSur === 0 && r.argent === 167.5 && r.argentSur === 5,
    '3 l’argent : DE 77,50 € ; IT inconnu ⇒ « — » (jamais 0) ; total sur 5 des 6 ventes', r && { DE: L.DE, IT: L.IT, argent: r.argent, sur: r.argentSur });
  dit(r && r.lignes[0].pays === 'DE' && r.lignes[r.lignes.length - 1].pays === null && r.pasSu === 1, '3 rangement : la plus grande part d’abord, « pays pas su » en dernier', r && r.lignes.map((l) => l.pays));
  dit(P.ventesParPaysEbay(null, recu) === null && P.ventesParPaysEbay(undefined, recu) === null && P.ventesParPaysEbay([], recu).ventes === 0, '3 non lu ⇒ null (pas su ≠ aucune)');
  // 4 l'écran
  const src = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
  const tous = [];
  (function marcher(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) marcher(p); else if (/\.(jsx?|cjs)$/.test(e.name)) tous.push(p); } })(path.join(RACINE, 'src'));
  const qui = tous.filter((p) => /paysVentes\.js['"]/.test(fs.readFileSync(p, 'utf8'))).map((p) => path.relative(RACINE, p));
  dit(qui.length === 1 && qui[0] === path.join('src', 'ecrans', 'Ebay.jsx') && /<VentesParPaysEbay commandes=\{ords\}/.test(src('src/ecrans/Ebay.jsx')), '4 la répartition ne vit que dans l’onglet eBay (aucun écran Vinted ne l’importe)', qui);
  const textes = ['fr', 'en', 'es', 'it', 'de'].map((l) => (src(`src/i18n/langues/${l}/ebayConnexion.js`).match(/"ecx\.pays\.[^"]+":\s*"[^"]*"/g) || []).join('\n')).join('\n');
  dit(textes.split('\n').length >= 30 && !/\b(mieux|meilleur\w*|conseil\w*|vise[rz]?|cible|best|better|target|mejor|miglior\w*|besser|Ziel|essaie)\b/i.test(textes) && !/paire/i.test(textes),
    '4 les textes (5 langues) : un constat — aucun mot de conseil ni « paire »', textes.split('\n').length);

  console.log(`\n${ko ? '❌' : '✅'} audit-ebay-pays : ${n - ko} vert(s), ${ko} rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
