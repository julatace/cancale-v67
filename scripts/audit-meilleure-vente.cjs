#!/usr/bin/env node
// ═══════════════════════════════════════════════════════════════════════════
// AUDIT — « MEILLEURE VENTE » = CE QU'IL A VENDU (30 déc., meilleure-vente)
// ═══════════════════════════════════════════════════════════════════════════
// Julien : « Je sais pas pourquoi ma meilleure vente n'est pas... Là j'ai vendu un article 150 €. Après c'est peut-être
// l'argent finalisé ». L'ancienne règle classait le BÉNÉFICE des ventes FINALISÉES au prix d'achat CONNU : une vente
// d'hier à 150 € (pas encore finalisée par Vinted, ou sans prix d'achat) n'était jamais « meilleure vente ».
// La règle (src/statsPlus.js `meilleuresVentesVendues`, appelée par `recordsDe`) lit le VENDU : les lignes de
// `ventesFaites` — ici son miroir serveur api/_lib/ventes-regle.js, identique au caractère près à celle d'App.jsx
// (audit-bilan-semaine). Exige :
//   1. la vente d'hier à 150 €, en cours, sans prix d'achat, est LA meilleure vente ;
//   2. une vente annulée (300 €) ou remboursée (250 €) ne l'est jamais ;
//   3. son titre vient de SA vente (identité), le bénéfice brut est dit seulement quand le relevé le connaît ;
//   4. trois états (undefined / null / valeur), « pas assez » sous 3 ventes, égalité ⇒ la plus récente ;
//   5. l'écran : MesRecords reçoit les ventes faites ET leurs titres, la valeur montrée est le PRIX (data-sp-record-v),
//      la carte des 10 classée au bénéfice s'appelle « les plus rentables » (deux notions, deux noms).
// Doit échouer sur le code d'avant : `AVANT=<dossier>` lit src/ de cet arbre-là.
// Mutation : `MUT=brut` (reclasser au bénéfice) ⇒ rouge.
const fs = require('fs'), path = require('path'), os = require('os');
const R = process.env.AVANT ? path.resolve(process.env.AVANT) : path.resolve(__dirname, '..');
const RICI = path.resolve(__dirname, '..');
const MUT = process.env.MUT || '';
let ok = 0, ko = 0;
const dit = (c, m, x) => { if (c) { ok += 1; console.log('  ✅ ' + m); } else { ko += 1; console.log('  ❌ ' + m + (x !== undefined ? ' — ' + JSON.stringify(x).slice(0, 300) : '')); } };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (t) => t.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const charger = async (texte, nom, dossier) => {
  const t = texte.replace(/from '(\.\.?\/[^']+)'/g, (m, f) => `from 'file://${path.join(R, dossier, f)}'`);
  const tmp = path.join(process.env.TMPDIR || os.tmpdir(), `${nom}-${process.pid}-${Math.random().toString(36).slice(2)}.mjs`);
  fs.writeFileSync(tmp, t);
  try { return await import('file://' + tmp); } finally { try { fs.unlinkSync(tmp); } catch (_) {} }
};

(async () => {
  let SP = lire('src/statsPlus.js');
  if (MUT === 'brut') {
    const a = 'ok.sort((a, b) => cents(b.eur) - cents(a.eur) ||';
    if (!SP.includes(a)) { console.log('❌ mutation impossible : motif absent'); process.exit(2); }
    SP = SP.replace(a, 'ok.sort((a, b) => (b.brut ?? -1e9) - (a.brut ?? -1e9) ||');
  } else if (MUT) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }
  const S = await charger(SP, 'stats-plus-mv', 'src');
  // Le miroir de `ventesFaites` vient TOUJOURS de l'arbre courant (la règle VENDU n'a pas changé) : il sert la vraie forme.
  const VR = await import('file://' + path.join(RICI, 'api/_lib/ventes-regle.js'));

  console.log('── 1. La vente d\'hier à 150 €, en cours, est la meilleure vente');
  const J = 86400000, now = Date.now();
  const iso = (t) => new Date(t).toISOString();
  const acc = { vinted_user_id: 11, login: 'compteA' };
  const vinted = [
    { transaction_id: 101, status: 'Commande finalisée - argent reçu', date: iso(now - 40 * J), price: { amount: '60.0', currency_code: 'EUR' }, title: 'Article A', _acc: acc },
    { transaction_id: 102, status: 'Commande finalisée - argent reçu', date: iso(now - 30 * J), price: { amount: '90.0', currency_code: 'EUR' }, title: 'Article B', _acc: acc },
    { transaction_id: 103, status: 'Commande finalisée - argent reçu', date: iso(now - 20 * J), price: { amount: '120.0', currency_code: 'EUR' }, title: 'Article C', _acc: acc },
    { transaction_id: 104, status: 'Le colis est en route', date: iso(now - 1 * J), price: { amount: '150.0', currency_code: 'EUR' }, title: 'Article D', _acc: acc },
    { transaction_id: 105, status: 'Commande annulée', date: iso(now - 2 * J), price: { amount: '300.0', currency_code: 'EUR' }, title: 'Article E', _acc: acc },
    { transaction_id: 106, status: 'Remboursement effectué', date: iso(now - 3 * J), price: { amount: '250.0', currency_code: 'EUR' }, title: 'Article F', _acc: acc },
  ];
  const V = VR.ventesFaites({ vinted, lbc: [], ebay: [], vestiaire: [] });
  dit(Array.isArray(V.lignes) && V.lignes.length === 4, 'la règle VENDU garde 4 ventes (annulée et remboursée hors)', V.lignes.map((l) => l.tx));
  // Le relevé (Ventes) : les FINALISÉES seulement, avec leur prix d'achat — C est la plus rentable (+100 €).
  const releve = [
    { plateforme: 'Vinted', id: '101', ts: now - 40 * J, eur: 60, achat: 20, titre: 'Article A' },
    { plateforme: 'Vinted', id: '102', ts: now - 30 * J, eur: 90, achat: 50, titre: 'Article B' },
    { plateforme: 'Vinted', id: '103', ts: now - 20 * J, eur: 120, achat: 20, titre: 'Article C' },
  ];
  const titres = typeof S.titresVendu === 'function' ? S.titresVendu({ vinted }) : {};
  const Rec = S.recordsDe({ vendu: V.lignes, releve, titres });
  const m = Rec && Rec.vente;
  dit(m && !m.pasAssez && m.eur === 150, 'meilleure vente : 150 € (la vente d\'hier, pas encore finalisée)', m);
  dit(m && m.titre === 'Article D', 'son titre vient de SA vente (transaction 104)', m && m.titre);
  dit(m && m.brut == null && m.finalisee === false, 'pas finalisée : aucun bénéfice inventé (dit « connu une fois la vente finalisée »)', m);
  const ph = typeof S.photosVendu === 'function' ? S.photosVendu({ vinted: [...vinted, { transaction_id: 104, title: 'Article D', photo: { url: 'https://images1.vinted.net/t/d.jpeg' } }].slice(3) }, (o) => (o.photo && o.photo.url) || null) : {};
  const mP = S.recordsDe({ vendu: V.lignes, releve, titres, photos: ph }).vente;
  dit(mP && mP.photo === 'https://images1.vinted.net/t/d.jpeg', 'la photo vient de SA vente (transaction 104), jamais d’une autre', mP && mP.photo);
  dit(S.recordsDe({ vendu: V.lignes, releve, titres, photos: { 'Vinted:103': 'https://x/c.jpeg' } }).vente.photo === '', 'la photo d’une AUTRE vente n’est jamais prise');
  dit(m && m.eur !== 300 && m.eur !== 250, 'une vente annulée ou remboursée n\'est jamais la meilleure vente', m && m.eur);

  console.log('── 2. Le bénéfice à côté, par identité ; trois états ; égalité');
  const sansD = V.lignes.filter((l) => l.tx !== '104');
  const m2 = S.recordsDe({ vendu: sansD, releve, titres }).vente;
  dit(m2 && m2.eur === 120 && m2.brut === 100 && m2.titre === 'Article C', 'sans elle : 120 € (C), bénéfice brut +100 € lu dans le relevé par SA transaction', m2);
  dit(S.recordsDe({ vendu: undefined, releve }).vente === undefined && S.recordsDe({ vendu: null, releve }).vente === null, 'trois états : en cours = undefined, pas su = null');
  dit(S.recordsDe({ vendu: V.lignes.slice(0, 2), releve, titres }).vente.pasAssez === true, 'moins de 3 ventes : pas de « record »');
  const eg = [{ plateforme: 'Vinted', tx: '1', ts: now - 9 * J, eur: 80 }, { plateforme: 'Vinted', tx: '2', ts: now - 2 * J, eur: 80 }, { plateforme: 'Leboncoin', tx: '9', ts: now - 5 * J, eur: 10 }];
  const m3 = S.recordsDe({ vendu: eg, releve: null }).vente;
  dit(m3 && m3.id === '2', 'égalité de prix : la plus récente', m3);
  const tl = typeof S.titresVendu === 'function' ? S.titresVendu({ lbc: [{ txId: 'L1', title: 'Annonce LBC' }], ebay: [{ orderId: 'E1', lineItems: [{ title: 'Annonce eBay' }] }] }) : {};
  const m4 = S.recordsDe({ vendu: [{ plateforme: 'Leboncoin', tx: 'L1', ts: now - J, eur: 200 }, { plateforme: 'eBay', tx: 'E1', ts: now - J, eur: 20 }, { plateforme: 'Vinted', tx: '7', ts: now, eur: 5 }], releve: null, titres: tl }).vente;
  dit(m4 && m4.eur === 200 && m4.titre === 'Annonce LBC', 'Leboncoin et eBay comptent (tous les sites), titre par identité', m4);

  console.log('── 3. L\'écran (lu dans le code, sans commentaires)');
  const ST = sansCommentaires(lire('src/ecrans/Stats.jsx') + '\n' + lire('src/natif/ecrans/MesRecords.jsx'));
  dit(/<MesRecords vendu=\{venduTout\} titres=\{titresTout\}/.test(ST), 'MesRecords reçoit les ventes faites et leurs titres');
  dit(/k: 'vente', lib: tr\('stats\.meilleureVente'\), icone: '[a-z]+', x: V, eur: V && !V\.pasAssez \? V\.eur : null/.test(ST) && /'data-sp-record-v': String\(Math\.round\(V\.eur \* 100\)\)/.test(ST), 'la valeur montrée est le PRIX de vente, pas le bénéfice');
  dit(/photo: V && !V\.pasAssez \? V\.photo : undefined/.test(ST) && /venduPhotos: photosVendu\(/.test(sansCommentaires(lire('src/App.jsx'))), 'la photo de la meilleure vente vient de SA vente (identité)');
  dit(/<MesRecords vendu=\{venduTout\} titres=\{titresTout\} photos=\{photosTout\}/.test(ST), 'MesRecords reçoit les photos par identité');
  dit(/carte\('sp-top', tr\('stats\.10PlusRentables'\)/.test(ST), 'la carte classée au bénéfice s\'appelle « les plus rentables »');
  const APP = sansCommentaires(lire('src/App.jsx'));
  dit(/venduTitres: titresVendu\(/.test(APP), 'la coque publie les titres des ventes faites (liveStats.venduTitres)');
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${lg}/stats.js`);
    dit(['stats.10PlusRentables', 'stats.mv.regle', 'stats.mv.pasFinalisee', 'stats.mv.pasAssez'].every((k) => t.includes(`"${k}"`)), `textes en ${lg}`);
  }
  console.log(`\n${ko ? '❌' : '✅'} meilleure-vente : ${ko} rouge(s), ${ok} vert(s)`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
