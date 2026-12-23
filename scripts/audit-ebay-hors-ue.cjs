// ════════════════════════════════════════════════════════════════════════════
//  L'ENVOI HORS UNION EUROPÉENNE, EXPLIQUÉ SUR LA VENTE (23 déc. 2026, lot ebay-innov, chantier 12)
//        node scripts/audit-ebay-hors-ue.cjs [--mutation=seuil|numero|programme|nom]
//  La VRAIE règle (src/ebay/horsUE.js) derrière la VRAIE liste des colis (`colisEbay`, api/_lib/ebay-a-expedier.js) sur
//  des commandes à la forme de l'API Fulfillment (fulfillmentStartInstructions, finalDestinationAddress,
//  pricingSummary.priceSubtotal, lineItems[].ebayCollectAndRemitTaxes[].ebayReference). Données inventées.
//  Ce qui doit rester vrai : programme d'eBay ⇒ aucun papier ; UE ⇒ pas de douane ; hors UE en direct ⇒ CN22 jusqu'à
//  425 €, CN23 au-delà, facture, contenu/valeur ; le numéro de taxe d'eBay seulement s'il est SUR la commande ; une valeur
//  dans une autre devise ne tranche pas le seuil (rien converti) ; aucun délai chiffré ; jamais le nom ni la ville.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ehue-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'seuil') remplace('src/ebay/horsUE.js', "if (v && v.devise === 'EUR') etapes.push", "if (v) etapes.push");
  if (MUT === 'numero') remplace('src/ebay/horsUE.js', "if (taxes.length) etapes.push({ cle: 'douane.numeroEbay', vars: { numeros: taxes } });", "if (true) etapes.push({ cle: 'douane.numeroEbay', vars: { numeros: taxes.length ? taxes : [{ nom: 'IOSS', valeur: 'IM0000000000' }] } });");
  if (MUT === 'programme') remplace('src/ebay/horsUE.js', "if (d.programme === 'international') return", "if (false) return");
  if (MUT === 'nom') remplace('src/ebay/horsUE.js', "return { cas: 'douane', pays: d.pays, etapes,", "return { cas: 'douane', acheteur: o && o.fulfillmentStartInstructions && o.fulfillmentStartInstructions[0].shippingStep.shipTo, pays: d.pays, etapes,");
  RACINE = tmp; process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });   // (23 déc.) disque serré : la copie s'efface
}
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };
(async () => {
  const A = await import('file://' + path.join(RACINE, 'api/_lib/ebay-a-expedier.js'));
  const H = await import('file://' + path.join(RACINE, 'src/ebay/horsUE.js'));
  const T0 = Date.parse('2026-12-23T10:00:00Z');
  const cmd = (id, { pays, prog = false, final = null, valeur = '120.00', devise = 'EUR', taxes = null, auth = false }) => ({
    orderId: id, creationDate: '2026-12-22T10:00:00.000Z', orderFulfillmentStatus: 'NOT_STARTED', orderPaymentStatus: 'PAID', cancelStatus: { cancelState: 'NONE_REQUESTED' },
    pricingSummary: { priceSubtotal: { value: valeur, currency: devise } },
    fulfillmentStartInstructions: [{ fulfillmentInstructionsType: 'SHIP_TO', ebaySupportedFulfillment: prog, ...(final ? { finalDestinationAddress: { countryCode: final, city: 'Ville inventée' } } : {}),
      shippingStep: { shipTo: { fullName: 'Acheteur Inventé', contactAddress: { city: 'Londres', countryCode: pays } } } }],
    lineItems: [{ legacyItemId: '120000000001', sku: 'VRM-41', title: 'Article inventé', lineItemFulfillmentInstructions: { shipByDate: '2026-12-26T22:59:59.000Z' },
      ...(auth ? { program: { authenticityVerification: { status: 'PENDING' } } } : {}),
      ...(taxes ? { ebayCollectAndRemitTaxes: taxes } : {}) }],
  });
  const commandes = [
    cmd('01-uk-direct', { pays: 'GB', taxes: [{ taxType: 'VAT', amount: { value: '20.00', currency: 'EUR' }, collectionMethod: 'NET', ebayReference: { name: 'UK_VAT', value: 'GB365926262' } }] }),
    cmd('02-us-cher', { pays: 'US', valeur: '520.00' }),
    cmd('03-ch-gbp', { pays: 'CH', valeur: '90.00', devise: 'GBP' }),
    cmd('04-programme', { pays: 'FR', prog: true, final: 'AU' }),
    cmd('05-allemagne', { pays: 'DE' }),
    cmd('06-france', { pays: 'FR' }),
    cmd('07-auth', { pays: 'FR', prog: true, auth: true }),
  ];
  const c = A.colisEbay(commandes, T0);
  const E = Object.fromEntries(c.aPoster.map((x) => [x.orderId, x.envoi]));
  const cles = (e) => (e ? e.etapes.map((x) => x.cle).join(',') : 'null');
  dit(c.aPoster.length === 7, 'les 7 commandes sont à poster', String(c.aPoster.length));
  const uk = E['01-uk-direct'];
  dit(uk && uk.cas === 'douane' && uk.pays === 'GB' && cles(uk) === 'douane.cn22,douane.facture,douane.contenu,douane.numeroEbay,douane.delai,douane.gb', 'Royaume-Uni en direct, 120 € : CN22, facture, contenu, numéro de taxe d’eBay, délai, règle britannique', cles(uk));
  const num = uk && uk.etapes.find((x) => x.cle === 'douane.numeroEbay');
  dit(num && num.vars.numeros[0].nom === 'UK_VAT' && num.vars.numeros[0].valeur === 'GB365926262', 'le numéro est celui LU sur la commande (ebayReference)', JSON.stringify(num));
  dit(uk && uk.sources.join(',') === 'laposte,douane,uk,ebay', 'sources officielles : La Poste, douane, GOV.UK, eBay', uk && uk.sources.join(','));
  const us = E['02-us-cher'];
  dit(us && cles(us) === 'douane.cn23,douane.facture,douane.contenu,douane.droits,douane.delai,douane.us' && us.sources.includes('us'), 'États-Unis, 520 € : CN23 (au-delà de 425 €), droits à l’acheteur (eBay n’a rien encaissé), mise en garde 2025', cles(us));
  dit(H.envoiHorsUE({ pays: 'GB', international: true, douane: true, programme: null }, cmd('x', { pays: 'GB', valeur: '425.00' })).etapes[0].cle === 'douane.cn22'
    && H.envoiHorsUE({ pays: 'GB', international: true, douane: true, programme: null }, cmd('x', { pays: 'GB', valeur: '425.01' })).etapes[0].cle === 'douane.cn23', 'la limite : 425,00 € ⇒ CN22 ; 425,01 € ⇒ CN23');
  const ch = E['03-ch-gbp'];
  dit(ch && ch.etapes[0].cle === 'douane.cn-valeur' && ch.valeur.devise === 'GBP', 'Suisse, valeur en livres : le seuil n’est pas tranché (rien converti), « vérifie la valeur »', cles(ch));
  dit(cles(E['04-programme']) === 'programme.adresse,programme.douane,programme.delai' && E['04-programme'].pays === 'AU', 'programme international d’eBay (Australie) : poster à l’adresse d’eBay, aucun papier de douane', cles(E['04-programme']));
  dit(cles(E['05-allemagne']) === 'ue.rien', 'Allemagne : Union européenne, pas de douane', cles(E['05-allemagne']));
  dit(E['06-france'] === null && E['07-auth'] === null, 'France et authentification : rien à dire');
  const tout = JSON.stringify(c.aPoster.map((x) => x.envoi));
  dit(!/Inventé|Londres|Ville inventée/.test(tout), 'jamais le nom ni la ville de l’acheteur dans l’explication', tout.slice(0, 200));
  dit(!/\d+\s*(jours?|days?|h\b)/i.test(JSON.stringify(H)), 'aucun délai chiffré dans la règle');
  const t = (l) => require('fs').readFileSync(path.join(RACINE, 'src/i18n/langues', l, 'ebayInnov.js'), 'utf8');
  dit(['fr', 'en', 'es', 'it', 'de'].every((l) => /ebi\.hue\.douane\.cn23/.test(t(l)) && !/\d+\s*(jours|days|días|giorni|Tage)\b/.test(t(l).split('\n').filter((x) => x.includes('ebi.hue')).join('\n'))), 'les 5 langues disent les étapes, sans délai chiffré');
  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? '  (mutation : ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
