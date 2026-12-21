#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  audit-lbc-vendeur-prouve (20 déc.) — « des ventes bizarres sur Leboncoin » (Julien) : côté APP.
//
//  Mesuré (lecture seule, sa base) : ses ACHATS Leboncoin portent `label.reference` et `label.trackingUrl` (le colis
//  qu'il reçoit), jamais `voucherUrl` ni `qrUrl` ; ses ventes portent `voucherUrl`. La règle du « colis vendeur »
//  (`colisLbcVendeur`, api/_lib/colis-sites.js) prenait n'importe quel `label.reference` pour une preuve de vendeur :
//  un achat au rôle pas su (la liste v3 ne dit pas vendeur ou acheteur) devenait un colis « à envoyer ».
//  Ici : 50 transactions qui ressemblent (achats, rôle pas su avec n° de suivi, annulées, sans rien) ⇒ AUCUNE n'est
//  un colis vendeur, ni une ligne de transporteur ; ses 3 vraies ventes (formes de SON cas, valeurs inventées) le sont.
//  Les écrans (Leboncoin, Plateformes) passent par LA règle. Aucune donnée réelle (le dépôt est public).
//  `--prouve` : chaque mutation réaffaiblit la règle dans une copie de l'arbre ⇒ l'audit doit y rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), cp = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['le n° de suivi redevient une preuve de vendeur', 'api/_lib/colis-sites.js', 'o.label && (o.label.voucherUrl || o.label.qrUrl));', 'o.label && (o.label.voucherUrl || o.label.qrUrl || o.label.reference));'],
    ['le rôle pas su compte comme vendeur', 'api/_lib/colis-sites.js', "o.isSeller !== false && (o.isSeller === true || aLabelLbc(o))", "o.isSeller !== false"],
    ['écran Leboncoin : sa propre règle (n° de suivi)', 'src/ecrans/Leboncoin.jsx', 'const estVendeur = colisLbcVendeur;', "const estVendeur = (o) => o.isSeller!==false && (o.isSeller===true || !!(o.label && o.label.reference));"],
    ['Plateformes : sa propre règle (n° de suivi)', 'src/ecrans/Plateformes.jsx', '(colisLbcVendeur(o) && !lbcFinalisee(o)', '((o.isSeller === true || (o.isSeller !== false && !!(o.label && o.label.reference))) && !lbcFinalisee(o)'],
    ['transporteurs : sa propre règle (n° de suivi)', 'src/statsTransporteurs.js', '  if (!colisLbcVendeur(o)) return null;', '  if (!(o.isSeller === true || (o.isSeller !== false && !!(o.label && o.label.reference)))) return null;'],
  ];
  let ratees = 0;
  for (const [nom, f, avant, apres] of MUT) {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lbc-vendeur-'));
    for (const d of ['api', 'src', 'scripts']) fs.cpSync(path.join(RACINE, d), path.join(tmp, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(tmp, 'package.json'));
    const p = path.join(tmp, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(avant)) { console.log('  ❌ mutation impossible (texte absent) : ' + nom); ratees++; fs.rmSync(tmp, { recursive: true, force: true }); continue; }
    fs.writeFileSync(p, s.replace(avant, apres));
    const r = cp.spawnSync(process.execPath, [path.join(tmp, 'scripts', 'audit-lbc-vendeur-prouve.cjs'), '--racine', tmp], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log(`  ${rouge ? '✅' : '❌'} mutation « ${nom} » ⇒ ${rouge ? 'rouge' : 'VERT (le contrôle ne la voit pas)'}`);
    if (!rouge) ratees++;
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  console.log(ratees ? `\n${ratees} mutation(s) non vue(s)` : '\nToutes les mutations rougissent.');
  process.exit(ratees ? 1 : 0);
}

let ko = 0;
const dit = (ok, quoi, detail) => { console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? ' — ' + detail : ''}`); if (!ok) ko++; };

// ── Les formes de SON cas (valeurs inventées) ──────────────────────────────
// Ses ventes : détail v2 lu (`isSeller: true`), bordereau du vendeur (`voucherUrl`), n° de suivi.
const vente = (i, extra = {}) => Object.assign({ txId: String(361000000 + i), itemId: String(3271000000 + i), isSeller: true, account: 'lbc-account:00000000-0000-4000-8000-00000000000a',
  title: 'Article vendu ' + i, price: 4500 + i, stepStatus: 'validation', label: { voucherUrl: 'https://exemple.invalid/v' + i + '.pdf', reference: 'REF' + i, trackingUrl: 'https://exemple.invalid/t' + i } }, extra);
// Ses achats : `isSeller: false`, n° de suivi du colis qu'il REÇOIT, aucun bordereau.
const achat = (i, extra = {}) => Object.assign({ txId: String(228000000 + i), itemId: String(2907000000 + i), isSeller: false, account: 'lbc-account:00000000-0000-4000-8000-00000000000a',
  title: 'Article acheté ' + i, price: 1000 + i, prixListe: 1477 + i, stepStatus: i % 2 ? 'done' : 'validation', label: { reference: 'ACH' + i, trackingUrl: 'https://exemple.invalid/a' + i } }, extra);
// Rôle pas su (la liste v3 seule) : le cas des « fausses ventes » — sans détail, parfois annulées.
const inconnue = (i, extra = {}) => Object.assign({ txId: String(163000000 + i), account: 'lbc-account:00000000-0000-4000-8000-00000000000a', title: 'Transaction ' + i, price: 927 + i,
  prixListe: 927 + i, stepStatus: i % 3 === 0 ? 'cancelled' : 'done', dateVente: '2024-07-10T15:31:08.936Z' }, extra);

const sosies = [];
for (let i = 0; i < 15; i++) sosies.push(achat(i));                                                                     // achats lus
for (let i = 0; i < 15; i++) sosies.push(inconnue(i, i % 2 ? { label: { reference: 'INC' + i, trackingUrl: 'https://exemple.invalid/i' + i } } : {}));   // rôle pas su ± n° de suivi
for (let i = 0; i < 10; i++) sosies.push(inconnue(100 + i, { label: { trackingUrl: 'https://exemple.invalid/x' + i } }));   // suivi seul
for (let i = 0; i < 5; i++) sosies.push(achat(200 + i, { label: { reference: 'R' + i, voucherUrl: '' } }));            // achat, bordereau vide
for (let i = 0; i < 5; i++) sosies.push(inconnue(300 + i, { isSeller: null, label: null }));                            // rien
const vraies = [vente(1), vente(2, { stepStatus: 'done' }), vente(3, { label: { qrUrl: 'https://exemple.invalid/qr3', reference: 'REF3' } })];

(async () => {
  const CS = await import(pathToFileURL(path.join(RACINE, 'api', '_lib', 'colis-sites.js')).href);
  dit(sosies.length === 50, '50 sosies posés', String(sosies.length));
  const faux = sosies.filter((o) => CS.colisLbcVendeur(o));
  dit(faux.length === 0, 'aucun achat, aucun rôle pas su (même avec un n° de suivi) n’est un colis vendeur', faux.map((o) => o.txId).join(', '));
  dit(vraies.every((o) => CS.colisLbcVendeur(o)), 'ses 3 vraies ventes (vendeur prouvé, bordereau du vendeur) le restent');
  dit(CS.colisLbcVendeur(inconnue(900, { label: { voucherUrl: 'https://exemple.invalid/b.pdf' } })) === true, 'un rôle pas su AVEC le bordereau du vendeur reste un colis vendeur (preuve par bordereau)');
  const aPoster = CS.colisLbcAPoster([...sosies, ...vraies], {});
  dit(Array.isArray(aPoster) && aPoster.length === 2 && aPoster.every((x) => vraies.some((v) => v.txId === x.txId)), '« À poster » : seules ses ventes en cours (2), aucun sosie', JSON.stringify(aPoster && aPoster.map((x) => x.txId)));

  // La ligne du transporteur (Stats) : la même règle.
  let ST = null; try { ST = await import(pathToFileURL(path.join(RACINE, 'src', 'statsTransporteurs.js')).href); } catch (e) { dit(false, 'src/statsTransporteurs.js se charge', String(e && e.message)); }
  if (ST && typeof ST.ligneVenteLbc === 'function') {
    const lignes = sosies.map((o) => ST.ligneVenteLbc(o)).filter(Boolean);
    dit(lignes.length === 0, 'transporteurs : aucun sosie n’y devient une vente', String(lignes.length));
    dit(vraies.filter((o) => ST.ligneVenteLbc(o)).length === 3, 'transporteurs : ses 3 ventes y sont');
  }

  // Les écrans passent par LA règle (code sans commentaires).
  const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:\\])\/\/.*$/gm, '$1');
  for (const f of ['src/ecrans/Leboncoin.jsx', 'src/ecrans/Plateformes.jsx', 'src/statsTransporteurs.js']) {
    const s = sansCom(fs.readFileSync(path.join(RACINE, f), 'utf8'));
    // Un vendeur jugé ici sur un n° de suivi (`label.reference` dans un test de rôle, hors la règle) est refusé.
    const propre = /colisLbcVendeur\(/.test(s) || /=\s*colisLbcVendeur\s*;/.test(s);
    const suiviCommePreuve = /isSeller[^;\n]{0,80}label\s*&&\s*o\.label\.reference|qrUrl\s*\|\|\s*o\.label\.reference/.test(s);
    dit(propre && !suiviCommePreuve, `${f} : le vendeur par LA règle, jamais par un n° de suivi`);
  }
  console.log(ko ? `\n${ko} contrôle(s) rouge(s)` : '\nTout est vert.');
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
