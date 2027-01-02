#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — CE QUE L'APP MONTRE ET COMPTE DES VENTES LEBONCOIN / EBAY / VESTIAIRE CONNUES PAR E-MAIL (10 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Exécute la règle PURE (src/ventesEmailSites.js) et la VRAIE règle VENDU (`ventesFaites`, recopiée de l'app dans
// api/_lib/ventes-regle.js par audit-bilan-semaine --recopie) sur des lignes INVENTÉES à la forme rangée par le serveur.
//   S  une vente sûre se montre, avec son site, son titre, son montant VENDU selon la règle du site ;
//   I  la capture du site portant la même identité (n° de commande, id d'annonce, productId) la fait sortir — jamais le titre ;
//      une capture « pas sue » ⇒ rien de ce site (on ne sait pas si c'est un double) ;
//   A  annulée / retournée ⇒ sortie ; « à confirmer » ⇒ montrée, HORS de VENDU ; une fin seule n'est pas une vente ;
//   V  VENDU : compte le montant VENDU (Vestiaire et eBay : net ; Leboncoin : prix) ; montant pas lu ⇒ NOMMÉE (« pas lu dans
//      l'e-mail »), jamais 0 € ; 200 ventes et un montant à 6 chiffres ; le même n° capturé ⇒ pas compté deux fois ;
//   G  le groupe : sûres encore à envoyer puis « à confirmer » ; lien vers SA page par le n° lu.
// Usage : node scripts/audit-ventes-email-sites.cjs [--prouve]
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['identité par le titre ignorée : la capture ne fait plus sortir', "if ((commande && ids.has(commande)) || (annonce && ids.has(annonce))) continue;", ''],
    ['capture pas sue traitée comme vide', 'if (!ids) continue;', "if (!ids) { /* muté */ }"],
    ['annulée montrée', 'if (ev.annulation || ev.retour) continue;', ''],
    ['« à confirmer » compté dans VENDU', ".filter((x) => x && x.issue === 'sure')", '.filter((x) => x)'],
    ['Leboncoin compté au net', "if (site === 'leboncoin') return montantEur(m.prix);", "if (site === 'leboncoin') return montantEur(m.net);"],
    ['une fin seule est une vente', 'if (!vrai(l.vente)) continue;', ''],
    ['autre devise comptée', "str(m.devise).toUpperCase() === 'EUR' && ", ''],
    ['Leboncoin « peut-être déjà » ignoré', "if (site === 'leboncoin' && peutEtreDejaLbc(x, lbc))", 'if (false)'],
    ['montant différent pris pour le même', 'if (!memeMontant) continue;', ''],
    ['jour différent pris pour le même', 'if (memeJour) return true;', 'return true;'],
    ['colis e-mail : une vente partie comptée', 'if (!x || x.parti ||', 'if (!x ||'],
  ];
  let attrapees = 0;
  for (const [nom, avant, apres] of MUT) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ves-mut-'));
    execFileSync('cp', ['-r', path.join(R, 'api'), path.join(R, 'src'), path.join(R, 'package.json'), dir]);
    const f = path.join(dir, 'api/_lib/ventes-email-sites.js');
    const t = fs.readFileSync(f, 'utf8');
    if (!t.includes(avant)) { console.log('⚠️  mutation introuvable : ' + nom); continue; }
    fs.writeFileSync(f, t.replace(avant, apres));
    let rouge = false;
    try { execFileSync(process.execPath, [__filename], { env: { ...process.env, VRM_RACINE: dir }, stdio: 'pipe', timeout: 60000 }); } catch (_) { rouge = true; }
    console.log((rouge ? '✅ attrapée : ' : '❌ PAS attrapée : ') + nom);
    if (rouge) attrapees++;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`\n${attrapees}/${MUT.length} mutations attrapées`);
  process.exit(attrapees === MUT.length ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, l, d = '') => { if (c) { ok++; console.log('✅ ' + l); } else { ko++; console.log('❌ ' + l + (d ? ' — ' + d : '')); } };

(async () => {
  let M = null, V = null;
  try { M = await import('file://' + path.join(R, 'api/_lib/ventes-email-sites.js')); } catch (e) { dit(false, 'module src/ventesEmailSites.js absent', String(e).slice(0, 120)); }
  try { V = await import('file://' + path.join(R, 'api/_lib/ventes-regle.js')); } catch (e) { dit(false, 'api/_lib/ventes-regle.js', String(e).slice(0, 160)); }
  if (!M || !V) { console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(1); }
  const NOW = Date.parse('2026-12-10T12:00:00Z');
  const L = (o) => ({ id: `vente_email_${o.site}_${o.cle}`, site: o.site, commande: o.commande || '', annonce: o.annonce || '', titre: o.titre || '', limite: o.limite || '', issue: o.issue || 'sure', vente: o.vente === undefined ? 'true' : o.vente, venduLe: o.venduLe || '2026-12-10T09:00:00.000Z', montant: o.montant || { net: null, prix: null, total: null }, ev: o.ev || { vente: '2026-12-10T09:00:00Z' } });
  const eur = (v) => ({ valeur: v, devise: 'EUR' });
  const vc1 = L({ site: 'vestiaire', cle: 'a40001234', annonce: '40001234', titre: 'Longchamp Le Pliage', montant: { net: eur(120), prix: eur(150), total: null }, limite: '2026-12-18T23:59:59+01:00' });
  const lb1 = L({ site: 'leboncoin', cle: 'c2600123456', commande: '2600123456', annonce: '2789012345', titre: 'New Balance 550', montant: { net: eur(63), prix: eur(65), total: null } });
  const eb1 = L({ site: 'ebay', cle: 'c12_34567_89012', commande: '12-34567-89012', annonce: '254433221100', titre: 'Nike Air Max 90', montant: { net: null, prix: eur(89), total: null } });
  const base = { vc: [], lbc: [], ebay: [], maintenant: NOW, sites: M.SITES_EMAIL };   // (les règles d'identité, les trois sites ; le DÉFAUT est jugé juste dessous)
  { // (2 janv. 2027, Julien : « la fausse vente eBay qui hante toute l'application ») une vente eBay ne vient que d'eBay
    const d = M.ventesEmailSites({ vc: [], lbc: [], ebay: [], maintenant: NOW, lignes: [vc1, lb1, eb1, L({ site: 'ebay', cle: 'a254433221199', annonce: '254433221199', sujet: 'Ta vente' })] });
    const tous = [...d.sures, ...d.aConfirmer, ...d.anciennes];
    dit(!tous.some((x) => x.site === 'ebay') && !M.aMontrer(d).some((x) => x.site === 'ebay') && (M.colisEmailAEnvoyer(d) || {}).ebay === 0, 'Z1 un e-mail eBay n’est JAMAIS une vente (ni sûre, ni à confirmer, ni à vérifier, ni un colis)', JSON.stringify(tous));
    dit(tous.some((x) => x.site === 'leboncoin') && tous.some((x) => x.site === 'vestiaire'), 'Z2 témoin : Leboncoin et Vestiaire gardent les leurs'); }

  // S
  let r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1] });
  dit(r.sures.length === 3 && r.aConfirmer.length === 0, 'S1 trois ventes sûres montrées', JSON.stringify(r).slice(0, 200));
  const parSite = Object.fromEntries(r.sures.map((x) => [x.site, x]));
  dit(parSite.vestiaire.eur === 120 && parSite.leboncoin.eur === 65 && parSite.ebay.eur === null, 'S2 montant VENDU selon le site : Vestiaire net 120, Leboncoin prix 65, eBay net pas lu ⇒ null');
  // I
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1], vc: [{ id: '40001234', productId: '40001234' }] });
  dit(!r.sures.some((x) => x.site === 'vestiaire'), 'I1 Vestiaire capturé (productId) ⇒ la ligne e-mail sort');
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1], lbc: [{ txId: '999', itemId: '2789012345' }] });
  dit(!r.sures.some((x) => x.site === 'leboncoin'), 'I2 Leboncoin capturé par l’ANNONCE (n° de transaction différent) ⇒ sort');
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1], ebay: [{ orderId: '12-34567-89012', lineItems: [] }] });
  dit(!r.sures.some((x) => x.site === 'ebay'), 'I3 eBay : l’API a la commande ⇒ l’API gagne');
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1], ebay: [{ orderId: '99-99999-99999', lineItems: [{ legacyItemId: '254433221100', title: 'Nike Air Max 90' }] }] });
  dit(!r.sures.some((x) => x.site === 'ebay'), 'I4 eBay : même n° d’objet ⇒ la même vente');
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1], lbc: [{ txId: '777', itemId: '111', title: 'New Balance 550' }], vc: [{ id: '1', productId: '1', titre: 'Longchamp Le Pliage' }] });
  dit(r.sures.length === 3, 'I5 même TITRE sous une autre identité ⇒ jamais la même vente (§5)');
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1], ebay: null, lbc: undefined });
  dit(r.sures.length === 1 && r.sures[0].site === 'vestiaire', 'I6 capture pas sue (eBay null, Leboncoin en lecture) ⇒ rien de ces sites');
  // A
  r = M.ventesEmailSites({ ...base, lignes: [L({ site: 'ebay', cle: 'c1', commande: '12-11111-11111', ev: { vente: 'x', annulation: 'y' } })] });
  dit(!r.sures.length && !r.aConfirmer.length, 'A1 annulée par un e-mail sûr ⇒ sortie');
  r = M.ventesEmailSites({ ...base, lignes: [L({ site: 'leboncoin', cle: 'c1', commande: '1234567', vente: 'false', ev: { recu: 'y' } })] });
  dit(!r.sures.length && !r.aConfirmer.length, 'A2 une fin seule n’est pas une vente');
  const pr = L({ site: 'ebay', cle: 'mabc123', issue: 'probable', montant: { net: eur(80), prix: null, total: null } });
  r = M.ventesEmailSites({ ...base, lignes: [pr] });
  dit(r.aConfirmer.length === 1 && !r.sures.length && M.pourVendu([...r.sures, ...r.aConfirmer]).length === 0, 'A3 « à confirmer » montrée, jamais dans VENDU');
  r = M.ventesEmailSites({ ...base, lignes: [L({ site: 'ebay', cle: 'c2', commande: '12-22222-22222', venduLe: '2026-08-01T10:00:00Z' })] });
  dit(!r.sures.length, 'A4 plus vieille que 60 jours ⇒ plus montrée');
  dit(M.ventesEmailSites({ ...base, lignes: null }).sures.length === 0 && M.ventesEmailSites({ ...base, lignes: [{ id: 'vente_email_vinted_c1', site: 'vinted', vente: 'true', venduLe: '2026-12-10T09:00:00Z' }] }).sures.length === 0, 'A5 lignes pas sues ⇒ rien ; un autre site ⇒ rien');
  // V — la VRAIE règle VENDU
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1] });
  const vf = V.ventesFaites({ vinted: [], lbc: [], ebay: [], vestiaire: [], importees: M.pourVendu(r.sures) });
  const somme = vf.lignes.reduce((s, l) => s + l.eur, 0);
  dit(vf.lignes.length === 2 && somme === 185 && vf.lignes.every((l) => l.email === true && !l.importee && l.heureLue === false), 'V1 VENDU : 120 + 65 comptés, au jour de l’e-mail, sans heure, marqués « e-mail »', JSON.stringify(vf.lignes));
  dit(vf.nonComptees.length === 1 && vf.nonComptees[0].plateforme === 'eBay' && /pas lu dans l.e-mail/.test(vf.nonComptees[0].raison), 'V2 eBay au net pas lu : NOMMÉE (« montant pas lu dans l’e-mail »), jamais 0 €', JSON.stringify(vf.nonComptees));
  const vf2 = V.ventesFaites({ vinted: [], lbc: [{ txId: '2600123456', isSeller: true, price: 6500, dateVente: '2026-12-10T09:00:00Z' }], ebay: [], vestiaire: [], importees: M.pourVendu(M.ventesEmailSites({ ...base, lignes: [lb1] }).sures) });
  dit(vf2.lignes.length === 1 && vf2.lignes[0].plateforme === 'Leboncoin', 'V3 Leboncoin capturé ET reçu par e-mail ⇒ compté UNE fois', JSON.stringify(vf2.lignes));
  const gros = [];
  for (let i = 0; i < 200; i++) gros.push(L({ site: 'leboncoin', cle: 'c' + (3000000 + i), commande: String(3000000 + i), montant: { net: null, prix: eur(i === 0 ? 123456 : 10), total: null } }));
  const r200 = M.ventesEmailSites({ ...base, lignes: gros });
  const vf3 = V.ventesFaites({ vinted: [], lbc: [], ebay: [], vestiaire: [], importees: M.pourVendu(r200.sures) });
  dit(r200.sures.length === 200 && vf3.lignes.length === 200 && vf3.lignes.reduce((s, l) => s + l.eur, 0) === 123456 + 199 * 10, 'V4 200 ventes, un montant à 6 chiffres : toutes comptées, somme exacte');
  const gbp = L({ site: 'vestiaire', cle: 'a1', annonce: '41110000', montant: { net: { valeur: 100, devise: 'GBP' }, prix: null, total: null } });
  dit(M.ventesEmailSites({ ...base, lignes: [gbp] }).sures[0].eur === null, 'V5 autre devise : jamais convertie, « pas lu »');
  // D — Leboncoin : même montant, même jour, aucune identité commune ⇒ « peut-être déjà », jamais compté deux fois
  const lbJour = L({ site: 'leboncoin', cle: 'c2600555555', commande: '2600555555', titre: 'Veja V-10', montant: { net: null, prix: eur(65), total: null }, venduLe: '2026-12-10T09:00:00.000Z' });
  const capte = { txId: '9988776655', itemId: '2700000001', isSeller: true, title: 'Autre titre', price: 6500, dateVente: '2026-12-10T08:30:00Z' };
  r = M.ventesEmailSites({ ...base, lignes: [lbJour], lbc: [capte] });
  dit(!r.sures.length && r.aConfirmer.length === 1 && r.aConfirmer[0].peutEtreDeja === true, 'D1 même montant, même jour, sans identité commune ⇒ « peut-être déjà dans tes ventes », à confirmer', JSON.stringify(r).slice(0, 200));
  const vfD = V.ventesFaites({ vinted: [], lbc: [capte], ebay: [], vestiaire: [], importees: M.pourVendu([...r.sures, ...r.aConfirmer]) });
  dit(vfD.lignes.length === 1 && vfD.lignes[0].eur === 65, 'D2 VENDU : 65 € compté UNE fois (la capture), jamais deux', JSON.stringify(vfD.lignes));
  r = M.ventesEmailSites({ ...base, lignes: [lbJour], lbc: [{ ...capte, price: 7000 }] });
  dit(r.sures.length === 1, 'D3 montant différent ⇒ deux ventes différentes, la vente e-mail est sûre');
  r = M.ventesEmailSites({ ...base, lignes: [lbJour], lbc: [{ ...capte, dateVente: '2026-12-08T10:00:00Z' }] });
  dit(r.sures.length === 1, 'D4 jour différent ⇒ sûre');
  r = M.ventesEmailSites({ ...base, lignes: [lbJour], lbc: [{ ...capte, dateVente: '', at: '2026-12-11T10:00:00Z' }] });
  dit(r.aConfirmer.length === 1 && r.aConfirmer[0].peutEtreDeja, 'D5 capture sans date de vente, lue le lendemain ⇒ pas su ⇒ « peut-être déjà »');
  r = M.ventesEmailSites({ ...base, lignes: [lbJour], lbc: [{ ...capte, title: 'Veja V-10' , price: 9900 }] });
  dit(r.sures.length === 1, 'D6 même TITRE, autre montant ⇒ jamais relié par le titre (sûre)');
  r = M.ventesEmailSites({ ...base, lignes: [L({ site: 'ebay', cle: 'c3', commande: '12-33333-33333', montant: { net: null, prix: eur(65), total: null } })], ebay: [{ orderId: '99-1', creationDate: '2026-12-10T08:00:00Z', lineItems: [] }] });
  dit(r.sures.length === 1, 'D7 eBay : le n° de commande est celui de l’API (format prouvé) ⇒ la règle « peut-être » ne s’y applique pas');
  // C — colis à envoyer (widget, rappels)
  const cE = M.colisEmailAEnvoyer({ sures: [{ site: 'leboncoin' }, { site: 'ebay' }, { site: 'ebay', parti: true }, { site: 'vestiaire' }], aConfirmer: [{ site: 'ebay' }] });
  dit(cE && cE.total === 2 && cE.leboncoin === 1 && cE.ebay === 1, 'C1 colis e-mail : sûres non parties, Vestiaire jamais (déjà dans vc_ventes), à confirmer jamais', JSON.stringify(cE));
  dit(M.colisEmailAEnvoyer(null) === null, 'C2 pas su ⇒ null (jamais 0)');
  // J — « Dernières ventes » d'Aujourd'hui : la vente reçue par e-mail y est, par SON identité, avec son titre lu
  let MO = null; try { MO = await import('file://' + path.join(R, 'src/aujourdhui/modele.js')); } catch (e) { dit(false, 'J src/aujourdhui/modele.js', String(e).slice(0, 120)); }
  if (MO) {
    const rJ = M.ventesEmailSites({ ...base, lignes: [vc1, lb1] });
    const vfJ = V.ventesFaites({ vinted: [], lbc: [], ebay: [], vestiaire: [], importees: M.pourVendu(rJ.sures) });
    const dv = MO.dernieresVentes(vfJ.lignes, 5) || [];
    dit(dv.length === 2 && dv.some((x) => x.plateforme === 'Leboncoin' && x.tx === '2600123456' && x.titre === 'New Balance 550' && x.email) && dv.some((x) => x.plateforme === 'Vestiaire' && x.tx === '40001234'), 'J1 « Dernières ventes » : la vente Leboncoin et la vente Vestiaire reçues par e-mail, par leur n°, titre lu', JSON.stringify(dv));
  }
  // E — l'état « e-mail reçu » du guide (src/guideVentesEmailEtat.js)
  let GE = null; try { GE = await import('file://' + path.join(R, 'src/guideVentesEmailEtat.js')); } catch (e) { dit(false, 'E module src/guideVentesEmailEtat.js', String(e).slice(0, 120)); }
  if (GE) {
    const lireAvec = (marque, journal) => async (q) => (q.startsWith('id=eq.email_sites_vus') ? marque : (typeof journal === 'function' ? journal(q) : journal));
    let et = await GE.etatSitesEmail(lireAvec([{ v: { premier: '2026-12-12T09:00:00Z' } }], []));
    dit(et.vestiaire === Date.parse('2026-12-12T09:00:00Z') && et.leboncoin === 0 && et.ebay === 0, 'E1 marque du serveur ⇒ « 1er e-mail reçu le 12 déc. » ; rien ailleurs ⇒ « aucun »', JSON.stringify(et));
    et = await GE.etatSitesEmail(lireAvec([], (q) => (/ebay/.test(q) ? [{ at: '2026-11-02T10:00:00Z' }] : [])));
    dit(et.ebay === Date.parse('2026-11-02T10:00:00Z') && et.vestiaire === 0, 'E2 sans marque : le plus ancien e-mail du journal de réception', JSON.stringify(et));
    et = await GE.etatSitesEmail(lireAvec(null, null));
    dit(et.vestiaire === null && et.leboncoin === null && et.ebay === null, 'E3 lectures ratées ⇒ « pas su » (jamais « aucun »)', JSON.stringify(et));
    et = await GE.etatSitesEmail(lireAvec(null, []));
    dit(et.vestiaire === null, 'E4 marque illisible et journal vide ⇒ pas su (le journal peut être purgé)', JSON.stringify(et));
  }
  // G
  r = M.ventesEmailSites({ ...base, lignes: [vc1, lb1, eb1] });
  const g = M.aMontrer({ sures: [{ ...r.sures[0], parti: true }, r.sures[1]], aConfirmer: [{ cle: 'x', site: 'ebay', issue: 'probable' }] });
  dit(g.length === 2 && g[1].issue === 'probable', 'G1 le groupe : les sûres encore à envoyer, puis « à confirmer »');
  dit(M.lienVenteSite({ site: 'ebay', commande: '12-34567-89012' }) === 'https://www.ebay.fr/mesh/ord/details?orderid=12-34567-89012' && M.lienVenteSite({ site: 'leboncoin', commande: '2600123456' }).endsWith('/transaction/2600123456') && M.lienVenteSite({ site: 'ebay', commande: 'abc' }) === 'https://www.ebay.fr/sh/ord', 'G2 le lien par le n° LU ; n° illisible ⇒ la page des ventes du site');

  console.log(`\n${ok} ✅ · ${ko} ❌`);
  process.exit(ko ? 1 : 0);
})();
