#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════
//  AUDIT — « ANNULÉS ET RETOURS » (8 déc. 2026, Achats v3). Julien : « mets aussi les annulés avec ceux qui n'ont pas été
//  récupérés et qui sont retournés au vendeur, comme ça c'est plus carré ».
//  EXÉCUTE src/annulesRetours.js sur des achats INVENTÉS aux formes mesurées (statut Vinted, `_rembourse` posé par la règle du coût,
//  lignes de `suiviRetourAchat`) :
//    A1 un retour (pas remboursé) et un annulé sont dans le bloc, chacun une fois, par SON n° ; le retour d'abord ;
//    A2 un achat ordinaire (finalisé) n'y est jamais — même titre qu'un annulé (aucune ressemblance) ;
//    A3 « à revenir » = la somme des retours pas remboursés seulement (un annulé, déjà remboursé, ne s'y ajoute pas) ;
//    A4 un prix pas lu ⇒ « au moins » (pasSu ≥ 1), jamais 0 ; retours pas sus (null) ⇒ dit, jamais « 0 » ;
//    A5 remboursé depuis plus de 30 jours ⇒ « plus ancien » ; en attente ⇒ toujours récent ;
//    A6 un achat à la fois retour ET annulé n'apparaît qu'une fois (le retour prime).
//    B  le branchement : Achats pose le bloc à la place de la carte et du lien ; ses n° sortent d'« À retirer » et d'« En route ».
//  `node scripts/audit-annules-retours.cjs [--racine <arbre>]` · `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine');
const RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d = '') => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 500) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(RACINE, f), 'utf8'); } catch (_) { return ''; } };
const J = 86400000;
const NOW = Date.parse('2026-12-08T12:00:00Z');

async function main() {
  let M; try { M = await import(pathToFileURL(path.join(RACINE, 'src/annulesRetours.js')).href); } catch (e) { dit(false, 'le module se charge', e.message); return; }
  const AR = await import(pathToFileURL(path.join(RACINE, 'src/argentARevenir.js')).href);
  const iso = (j) => new Date(NOW - j * J).toISOString();
  const achat = (tx, status, j, prix, x = {}) => ({ transaction_id: tx, title: 'Paire banc', status, date: iso(j), price: prix == null ? null : { amount: String(prix), currency_code: 'EUR' }, ...x });
  const paye = (o) => (o.price && Number.isFinite(Number(o.price.amount)) ? Number(o.price.amount) : null);
  const NR = "Commande non réclamée - Retournée à l'expéditeur.rice";
  const o1 = achat(101, NR, 12, 31);                       // reparti, pas remboursé
  const o2 = achat(102, NR, 15, null);                     // reparti, prix pas lu
  const o3 = achat(103, 'Commande annulée', 3, 24);        // annulé récent
  const o4 = achat(104, 'Remboursement effectué', 60, 18, { _statutLu: 'Commande annulée', _rembourse: { montant: 17.5, raison: 'annule' } });   // annulé ancien (remboursé lu : 17,50 € sur 18 payés)
  const o5 = achat(105, "Transaction finalisée - L'acheteur a validé la commande", 2, 40);   // ordinaire, même titre
  const achats = [o1, o2, o3, o4, o5];
  const retours = [o1, o2].map((o) => ({ ...AR.suiviRetourAchat(o, { paye: paye(o) }), o })).filter((x) => x.tx);
  dit(retours.length === 2, 'les deux colis repartis sont des retours (LA règle `etatColisNonRetire`)', retours);
  const d = M.annulesEtRetours({ retours, achats, paye, maintenant: NOW });
  const txs = d.lignes.map((l) => l.tx);
  dit(txs.includes('101') && txs.includes('103') && new Set(txs).size === txs.length, 'A1 un retour et un annulé dans le bloc, chacun une fois', txs);
  dit(d.lignes.find((l) => l.tx === '101').sorte === 'retour' && d.lignes.find((l) => l.tx === '103').sorte === 'annule', 'A1 chacun sa sorte (retour · annulé)', d.lignes.map((l) => [l.tx, l.sorte]));
  dit(d.lignes[0].etat !== 'rembourse' && d.lignes.findIndex((l) => l.etat === 'rembourse') > d.lignes.findIndex((l) => l.etat !== 'rembourse'), 'A1 ce qui attend son argent d’abord', txs);
  dit(!txs.includes('105'), 'A2 un achat finalisé (même titre) n’y est jamais', txs);
  dit(d.total.eurC === 3100 && d.total.n === 2, 'A3 « à revenir » = les retours pas remboursés seulement (31 €, l’annulé n’y est pas)', d.total);
  dit(d.total.pasSu === 1, 'A4 le prix pas lu est dit (« au moins »)', d.total);
  const d0 = M.annulesEtRetours({ retours: null, achats, paye, maintenant: NOW });
  dit(d0 && d0.retoursPasSus === true && d0.total == null, 'A4 retours pas sus ⇒ dit « pas su », jamais 0', d0 && { p: d0.retoursPasSus, t: d0.total });
  dit(M.annulesEtRetours({ retours: undefined, achats, paye }) === undefined, 'A4 en lecture ⇒ rien (undefined)');
  const l4 = d.lignes.find((l) => l.tx === '104'), l3 = d.lignes.find((l) => l.tx === '103'), l2 = d.lignes.find((l) => l.tx === '102');
  dit(l4 && !l4.recent && l3 && l3.recent && l2 && l2.recent, 'A5 remboursé il y a 60 j ⇒ plus ancien ; récent et en attente ⇒ visibles', d.lignes.map((l) => [l.tx, l.recent]));
  dit(l4 && l4.montantC === 1750 && l3.montantC === 2400 && l2.montantC == null, 'A5 montants : remboursé lu, sinon payé ; pas su ⇒ null', d.lignes.map((l) => [l.tx, l.montantC]));
  const o6 = achat(106, NR, 5, 20); const r6 = { ...AR.suiviRetourAchat({ ...o6, _rembourse: { montant: 20 } }, { paye: 20 }), o: o6 };
  const d6 = M.annulesEtRetours({ retours: [r6], achats: [{ ...o6, status: 'Remboursement effectué', _statutLu: NR }], paye, maintenant: NOW });
  dit(d6.lignes.length === 1 && d6.lignes[0].sorte === 'retour', 'A6 retour ET remboursé : une fois, le retour prime', d6.lignes);

  // ── B. Le branchement ──
  const C = lire('src/ecrans/Comptabilite.jsx'), V = lire('src/natif/ecrans/AchatsVitrine.jsx');
  dit(/<AnnulesRetours d=\{baseKO \? undefined : annulesRetoursD\}/.test(C) && !/<ArgentARevenirCourt/.test(C) && !/<RetoursAnciensLien/.test(C), 'B1 Achats pose « Annulés et retours » à la place de la carte et du lien');
  dit(/txHors=\{/.test(C) && /filter\(\(c\) => c && !hors\(c\.tx\)\)/.test(V) && /annulesTx: txHors, retoursTx: txRetours \}/.test(V), 'B2 ses n° sortent d’« À retirer » et d’« En cours » (10 déc. : les cases « Annulés » et « Retours et litiges », src/achats/troisEtats.js)');
}

function prouver() {
  const MUT = [
    ['src/annulesRetours.js', "if (vus.has(tx) || !achatAnnule(o)) continue;", 'if (vus.has(tx)) continue;'],
    ['src/annulesRetours.js', "lignes.sort((a, b) => (a.etat === 'rembourse') - (b.etat === 'rembourse') || ", 'lignes.sort((a, b) => '],
    ['src/annulesRetours.js', 'l.recent = l.etat !== \'rembourse\' || (l.at != null && l.at >= depuis)', 'l.recent = true'],
    ['src/annulesRetours.js', 'montantC: lu ?? payeC', 'montantC: payeC'],
    ['src/natif/ecrans/AchatsVitrine.jsx', 'annulesTx: txHors }', 'annulesTx: null }'],
  ];
  let bon = 0;
  for (const [f, a, b] of MUT) {
    const t = fs.mkdtempSync(path.join(os.tmpdir(), 'ar-'));
    for (const d of ['src', 'api']) fs.cpSync(path.join(RACINE, d), path.join(t, d), { recursive: true });
    fs.copyFileSync(path.join(RACINE, 'package.json'), path.join(t, 'package.json'));
    const p = path.join(t, f), s = fs.readFileSync(p, 'utf8');
    if (!s.includes(a)) { console.log('❌ mutation introuvable : ' + a); continue; }
    fs.writeFileSync(p, s.replace(a, b));
    const r = spawnSync(process.execPath, [__filename, '--racine', t], { encoding: 'utf8' });
    const rouge = r.status !== 0;
    console.log((rouge ? '✅ rougit : ' : '❌ reste vert : ') + a.slice(0, 70));
    if (rouge) bon++;
    fs.rmSync(t, { recursive: true, force: true });
  }
  console.log(bon === MUT.length ? `\n✅ ${bon}/${MUT.length} mutations rougissent` : `\n❌ ${bon}/${MUT.length} mutations rougissent`);
  process.exit(bon === MUT.length ? 0 : 1);
}

if (process.argv.includes('--prouve')) prouver();
else main().then(() => { console.log(`\n${ko ? '❌' : '✅'} annulés et retours : ${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0); });
