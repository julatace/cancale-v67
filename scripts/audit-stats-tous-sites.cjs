// ═══════════════════════════════════════════════════════════════════════════
//  AUDIT — LES STATISTIQUES COMPTENT TOUS LES SITES (17 déc. 2026, lot stats-tous-sites)
//         node scripts/audit-stats-tous-sites.cjs [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// Julien, 17 déc. : « Sur le chiffre d'affaires, prends bien en compte eBay, Vinted, Vestiaire Collective et Leboncoin.
// Si tu isoles une application, ça ne marchera jamais. Pour toutes les statistiques, pour les annonces, les impressions,
// tu prends absolument tous les sites. »
// Récit et inventaire : docs/passation/2026-12-17-stats-tous-sites.md.
//
// Données INVENTÉES (le dépôt est public), quatre sites, aucun réseau. Les VRAIES règles sont EXÉCUTÉES :
//   I · inventaire : chaque appel de `ventesFaites` / `ventesDeclarables` d'un écran « tous les sites » (Aujourd'hui et
//       la coque, Argent, Compta, bilan de la semaine) passe Leboncoin, eBay ET Vestiaire — jamais un site oublié ;
//   V · VENDU (date de vente) et REÇU (date de l'argent reçu) recalculés ICI À LA MAIN sur les quatre sites, comparés
//       à `ventesFaites` / `ventesDeclarables` (api/_lib/ventes-regle.js = App.jsx, `audit-bilan-semaine --recopie`) :
//       annulée et remboursée (PAS_UNE_VENTE) hors, autre devise et frais eBay inconnus écartés ET nommés, sans date
//       d'argent reçu « à dater », compte exclu hors, 0 vente ⇒ 0 et rien de nommé, la somme par site = le total ;
//   E · « Annonces en ligne » sur TOUS les sites (src/enLigneSites.js, carte des chiffres, widget) : Vinted de la
//       coque + les autres sites de l'écran Annonces ; un site pas lu NOMMÉ (« au moins »), un site prouvé absent pas
//       manquant, une publication de plus de 24 h ne compte pas, aucun site su ⇒ « — » ;
//   F · vues et favoris PAR SITE (src/vuesFavoris.js) : Σ par site = le total, Vestiaire « pas fourni » (= PARITE.vues) ;
//   C · « Tes comptes » : les comptes Leboncoin, eBay et Vestiaire ont leur ligne, leurs offres « pas fournies » ;
//   W · le widget : « en ligne » = la règle de tous les sites ; le repli sur les e-mails (Vinted seul) dit « au moins ».
//   M · `--prouve` (aussi par défaut) : chaque règle réaffaiblie dans une COPIE de l'arbre ⇒ l'audit rougit.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const { execFileSync } = require('child_process');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const PROUVE = !process.env.VRM_RACINE && !process.argv.includes('--sans-preuve');

globalThis.localStorage = globalThis.localStorage || (() => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; })();
globalThis.window = globalThis.window || { dispatchEvent: () => true };

let ok = 0, ko = 0;
const muet = !!process.env.AUDIT_MUET;
const dit = (c, m, d) => { if (c) ok++; else ko++; if (!muet) console.log((c ? '  ✅ ' : '  ❌ ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 300) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const imp = (f) => import(pathToFileURL(path.join(R, f)).href + '?v=' + Math.random());
const c = (x) => Math.round(Number(x) * 100);

// ── I · INVENTAIRE ─────────────────────────────────────────────────────────
// Le texte complet d'un appel (parenthèses équilibrées), à partir de l'index de la parenthèse ouvrante.
function appel(src, i) {
  let p = 0;
  for (let k = i; k < src.length; k++) { if (src[k] === '(') p++; else if (src[k] === ')') { p--; if (!p) return src.slice(i, k + 1); } }
  return src.slice(i);
}
function inventaire() {
  console.log('I · inventaire des appels « tous les sites »');
  // Écrans voulus PAR SITE (un seul site, par conception) : l'espace eBay.
  const PAR_SITE = new Set(['src/ebay/ChiffresEbay.jsx']);
  const fichiers = ['src/App.jsx', 'src/ecrans/Compta.jsx', 'src/ecrans/Comptabilite.jsx', 'api/_lib/bilan-semaine.js', 'src/ebay/ChiffresEbay.jsx'];
  let n = 0;
  for (const f of fichiers) {
    const src = lire(f);
    const re = /\b(ventesFaites|ventesDeclarables)\(\{/g; let m;
    while ((m = re.exec(src))) {
      // une DÉFINITION (`const ventesFaites = (`) n'est pas un appel
      const avant = src.slice(Math.max(0, m.index - 30), m.index);
      if (/(const|function)\s+$/.test(avant)) continue;
      const a = appel(src, m.index + m[1].length);
      // `caUrssafParMois` (App.jsx) : le point d'entrée de scripts/audit-urssaf.cjs (Vinted seul, une règle de statut) —
      // AUCUN écran ne l'appelle ; s'il en appelait un, il oublierait trois sites.
      if (/const caUrssafParMois = \([^)]*\) => caDeclarableParMois\($/.test(src.slice(Math.max(0, m.index - 120), m.index))) {
        const usages = (src.match(/caUrssafParMois\(/g) || []).length;
        dit(usages === 0, 'caUrssafParMois (Vinted seul) : aucun écran ne l’appelle', usages + ' appel(s)');
        continue;
      }
      if (PAR_SITE.has(f)) { dit(/\bebay\b/.test(a), `${f} : écran eBay, compte eBay`); continue; }
      n++;
      // (24 déc., report dans le train) Les clés du PREMIER niveau seulement : `main: ventesAilleursDe(x, { lbc, ebay, vestiaire })`
      // (train, 22 déc.) portait les trois noms un niveau plus bas et cachait un appel qui oubliait Vestiaire.
      let prof = 0, haut = '';
      for (const ch of a) { if (ch === '{' || ch === '(' || ch === '[') prof++; if (prof <= 2) haut += ch; if (ch === '}' || ch === ')' || ch === ']') prof--; }
      const manque = ['lbc', 'ebay', 'vestiaire'].filter((k) => !new RegExp('\\b' + k + '\\b\\s*[:,}]').test(haut));
      const ligne = src.slice(0, m.index).split('\n').length;
      dit(!manque.length, `${f}:${ligne} ${m[1]} passe Leboncoin, eBay et Vestiaire`, 'manque ' + manque.join(', '));
    }
  }
  dit(n >= 8, `au moins 8 appels « tous les sites » trouvés (${n})`);
}

// ── V · VENDU ET REÇU SUR LES QUATRE SITES ──────────────────────────────────
const D = (j, h = 12) => new Date(Date.UTC(2026, 11, j, h - 1)).toISOString();   // décembre 2026, heure de Paris
const acc = (uid, login) => ({ vinted_user_id: uid, login });
const FIN = 'Commande finalisée';
const vinted = [
  { transaction_id: 1, status: FIN, date: D(2), price: { amount: '100', currency_code: 'EUR' }, _acc: acc('11', 'atelier') },          // vendu + reçu le 5
  { transaction_id: 2, status: 'Le paiement a été validé', date: D(9), price: { amount: '50', currency_code: 'EUR' }, _acc: acc('11', 'atelier') },   // vendu, pas reçu
  { transaction_id: 3, status: 'Commande annulée', date: D(3), price: { amount: '70', currency_code: 'EUR' }, _acc: acc('11', 'atelier') },   // PAS_UNE_VENTE
  { transaction_id: 4, status: 'Remboursement effectué', date: D(4), price: { amount: '30', currency_code: 'EUR' }, _acc: acc('11', 'atelier') },   // PAS_UNE_VENTE
  { transaction_id: 5, status: FIN, date: D(6), price: { amount: '40', currency_code: 'EUR' }, _acc: acc('22', 'perso') },             // compte exclu
  { transaction_id: 6, status: FIN, date: D(7), price: { amount: '20', currency_code: 'GBP' }, _acc: acc('11', 'atelier') },           // autre devise
  { transaction_id: 7, status: FIN, date: D(8), price: { amount: '60', currency_code: 'EUR' }, _acc: acc('11', 'atelier') },           // finalisée, argent reçu pas daté
];
const versements = { 1: D(5), 5: D(8), 6: D(9) };
const lbc = [
  { txId: 'L1', isSeller: true, price: 4000, dateVente: D(4), parcelColor: 'finished', account: 'lbc_pro', title: 'Samba' },        // vendu + reçu (date de vente)
  { txId: 'L2', isSeller: true, price: 2500, parcelColor: 'finished', account: 'lbc_pro' },                                         // sans date
  { txId: 'L3', isSeller: true, price: 3000, dateVente: D(5), stepStatus: 'cancelled', account: 'lbc_pro' },                        // annulée
];
const eur = (v) => ({ value: String(v), currency: 'EUR' });
const ebay = [
  { orderId: 'E1', orderPaymentStatus: 'PAID', creationDate: D(6), paymentSummary: { totalDueSeller: eur(120) }, totalMarketplaceFee: eur(15), _pseudo: 'kicks_eu' },   // 105
  { orderId: 'E2', orderPaymentStatus: 'PAID', creationDate: D(7), paymentSummary: { totalDueSeller: { value: '90', currency: 'USD' } }, totalMarketplaceFee: { value: '9', currency: 'USD' }, _pseudo: 'kicks_eu' },   // devise USD
  { orderId: 'E3', orderPaymentStatus: 'PAID', creationDate: D(8), paymentSummary: { totalDueSeller: eur(80) }, _pseudo: 'kicks_eu' },   // frais inconnus
  { orderId: 'E4', orderPaymentStatus: 'FULLY_REFUNDED', creationDate: D(3), paymentSummary: { totalDueSeller: eur(60) }, totalMarketplaceFee: eur(6), _pseudo: 'kicks_eu' },   // remboursée
];
const vc = [
  { id: 'V1', compte: 'vc_maison', date: '2026-12-01T10:00:00Z', etat: 'Payout done', verseLe: '2026-12-10', montant: { valeur: 150, cle: 'sellerEarning', devise: 'EUR' }, prixVente: { valeur: 150, cle: 'sellerPrice', devise: 'EUR' } },   // vendu le 1er, reçu le 10
  { id: 'V2', compte: 'vc_maison', date: '2026-12-11T10:00:00Z', etat: 'Shipped', montant: { valeur: 90, cle: 'sellerEarning', devise: 'EUR' }, prixVente: { valeur: 90, cle: 'sellerPrice', devise: 'EUR' } },                           // vendue, pas reçue
  { id: 'V3', compte: 'vc_maison', date: '2026-12-02T10:00:00Z', etat: 'Cancelled', montant: { valeur: 70, cle: 'sellerEarning', devise: 'EUR' }, prixVente: { valeur: 70, cle: 'sellerPrice', devise: 'EUR' } },                         // annulée
  { id: 'V4', compte: 'vc_maison', date: '2026-12-03T10:00:00Z', etat: 'Completed', montant: { valeur: 65, cle: 'sellerEarning', devise: 'EUR' }, prixVente: { valeur: 65, cle: 'sellerPrice', devise: 'EUR' } },                         // finalisée sans date ⇒ à dater
];
// À LA MAIN : VENDU de décembre (date de vente), par site.
const ATTENDU_VENDU = { Vinted: 100 + 50 + 60, Leboncoin: 40, eBay: 105, Vestiaire: 150 + 90 + 65 };
// REÇU de décembre (date de l'argent reçu), par site.
const ATTENDU_RECU = { Vinted: 100, Leboncoin: 40, eBay: 105, Vestiaire: 150 };

async function argent(VR) {
  console.log('V · vendu et reçu sur les quatre sites (règle exécutée, total refait à la main)');
  const cachee = (o) => String(o && o._acc && o._acc.vinted_user_id) === '22';
  const vf = VR.ventesFaites({ vinted, lbc, ebay, vestiaire: vc, cachee, versements });
  const parSite = {}; for (const l of vf.lignes) parSite[l.plateforme] = (parSite[l.plateforme] || 0) + c(l.eur);
  for (const s of Object.keys(ATTENDU_VENDU)) dit(parSite[s] === c(ATTENDU_VENDU[s]), `VENDU ${s} = ${ATTENDU_VENDU[s]} €`, `${(parSite[s] || 0) / 100}`);
  const total = vf.lignes.reduce((t, l) => t + c(l.eur), 0), attendu = Object.values(ATTENDU_VENDU).reduce((t, v) => t + c(v), 0);
  dit(total === attendu, `VENDU tous sites = ${attendu / 100} € = Σ par site`, total / 100);
  const nc = vf.nonComptees.map((x) => x.plateforme + '|' + x.raison).sort();
  dit(nc.includes('Vinted|prix pas lu') && nc.includes('eBay|devise USD') && nc.includes('eBay|frais eBay inconnus'), 'autre devise (Vinted £, eBay $) et frais eBay inconnus : écartés ET nommés', nc);
  dit(vf.sansDate === 1, 'Leboncoin sans date de vente : comptée « sans date », dans aucun jour', vf.sansDate);
  dit(!vf.lignes.some((l) => /^(3|4|5)$/.test(l.tx) || l.tx === 'E4' || l.tx === 'V3' || l.tx === 'L3'), 'annulées, remboursées et compte exclu : hors du vendu');

  const vd = VR.ventesDeclarables({ vinted, lbc, ebay, vestiaire: vc, exclu: cachee, versements });
  const recu = {}; for (const l of vd.lignes) if (l.ym === '2026-12') recu[l.plateforme] = (recu[l.plateforme] || 0) + c(l.eur);
  for (const s of Object.keys(ATTENDU_RECU)) dit(recu[s] === c(ATTENDU_RECU[s]), `REÇU ${s} = ${ATTENDU_RECU[s]} €`, `${(recu[s] || 0) / 100}`);
  const aDater = vd.aDater.map((l) => l.plateforme + ':' + l.id).sort();
  dit(aDater.includes('Vinted:vinted:7') && aDater.includes('Vestiaire:vestiaire:V4') && aDater.includes('Leboncoin:lbc:L2'), 'sans date d’argent reçu : « à dater » (Vinted, Vestiaire, Leboncoin), dans aucun mois', aDater);
  dit(vd.exclues === 1, 'compte exclu : compté à part, dans aucun total', vd.exclues);
  const ec = vd.ecartees.map((x) => x.plateforme + '|' + x.raison).sort();
  dit(ec.includes('eBay|devise USD') && ec.includes('eBay|frais eBay inconnus') && ec.includes('Vinted|prix pas lu'), 'reçu : autre devise et frais inconnus écartés et nommés', ec);
  // Vendu ≠ reçu : une vente en cours est vendue, jamais reçue.
  dit(vf.lignes.some((l) => l.tx === '2') && !vd.lignes.some((l) => l.id === 'vinted:2'), 'vente en cours : vendue, pas reçue');
  // 0 vente : 0, rien de nommé.
  const zero = VR.ventesFaites({ vinted: [], lbc: [], ebay: [], vestiaire: [] });
  dit(zero.lignes.length === 0 && zero.nonComptees.length === 0 && zero.sansDate === 0, '0 vente : aucune ligne, rien de nommé');
}

// ── E · ANNONCES EN LIGNE, TOUS LES SITES ──────────────────────────────────
async function enLigne(EL, CC) {
  console.log('E · annonces en ligne sur tous les sites');
  const T = Date.UTC(2026, 11, 17, 11);
  const pub = { nAnnonces: 31, parSite: { vinted: { n: 20 }, leboncoin: { n: 6 }, ebay: { n: 4 }, vestiaire: { n: 1 } }, manqueSites: [], at: T - 3600e3 };
  const a = EL.enLigneTousSites({ vinted: 18, pub, sitesRelies: { leboncoin: true, ebay: true, vestiaire: true }, maintenant: T });
  dit(a.valeur === 18 + 6 + 4 + 1 && !a.partiel, 'tous les sites : Vinted (coque) 18 + Leboncoin 6 + eBay 4 + Vestiaire 1 = 29', a);
  const b = EL.enLigneTousSites({ vinted: 18, pub: { ...pub, parSite: { vinted: { n: 20 }, ebay: { n: 4 }, vestiaire: { n: 1 } }, manqueSites: ['leboncoin'] }, maintenant: T });
  dit(b.valeur === 23 && b.partiel && b.manque.join() === 'Leboncoin', 'Leboncoin pas lu : « au moins 23 », Leboncoin nommé', b);
  const d = EL.enLigneTousSites({ vinted: 18, pub: { ...pub, at: T - 30 * 3600e3 }, sitesRelies: { leboncoin: true, ebay: false, vestiaire: false }, maintenant: T });
  dit(d.valeur === 18 && d.partiel && d.manque.join() === 'Leboncoin', 'publication de plus de 24 h : ne compte pas ; site prouvé absent pas manquant', d);
  const e = EL.enLigneTousSites({ vinted: 18, pub: null, sitesRelies: { leboncoin: false, ebay: false, vestiaire: false }, maintenant: T });
  dit(e.valeur === 18 && !e.partiel, 'vendeur Vinted seul (sites prouvés absents) : complet, rien ne change pour lui', e);
  const f = EL.enLigneTousSites({ vinted: null, pub: null, sitesRelies: null, maintenant: T });
  dit(f.valeur === null && f.manque.length === 4, 'rien su : « — » (null), jamais 0, les quatre sites nommés', f);
  // La carte des chiffres : « Annonces en ligne » sur « Tous les sites » et par site.
  const S = { live: { online: 18, annEnLigne: { 11: 18 }, sitesRelies: { leboncoin: true, ebay: true, vestiaire: true } }, annoncesSites: pub };
  const v = (site) => CC.valeurChiffre('enligne', { id: 'enligne' }, S, { site, compte: null, periode: null }, {}, T);
  dit(v('toutes').valeur === 29 && !v('toutes').partiel, 'carte : « Annonces en ligne · Tous les sites » = 29 (plus Vinted seul)', v('toutes'));
  dit(v('leboncoin').valeur === 6 && v('ebay').valeur === 4 && v('vestiaire').valeur === 1 && v('vinted').valeur === 18, 'carte : chaque site a sa part (Leboncoin, eBay, Vestiaire, Vinted)', [v('leboncoin'), v('ebay'), v('vestiaire'), v('vinted')].map((x) => x.valeur));
  dit((CC.CHIFFRES.enligne.sites || []).length === 5 && !CC.CHIFFRES.enligne.vinted, 'le catalogue propose « Annonces en ligne » sur les cinq sélections (plus « Vinted seul »)');
  // L'écoulement 30 j de Ma journée lit la même case.
  const br = lire('src/aujourdhui/Branche.jsx');
  dit(/const EL = v\('enligne'\)/.test(br) && /V30\.valeur \/ EL\.valeur/.test(br), 'écoulement 30 j = ventes de tous les sites ÷ annonces en ligne de tous les sites (la même case)');
}

// ── F · VUES ET FAVORIS PAR SITE ────────────────────────────────────────────
async function vues(VF, MOD) {
  console.log('F · vues et favoris par site');
  const an = (site, id, vues, favoris) => ({ site, id, etat: 'enligne', vues, favoris });
  const articles = [{ annonces: [an('vinted', 1, 120, 4), an('leboncoin', 9, 30, 2)] }, { annonces: [an('ebay', 5, 15, 1), an('vestiaire', 7, null, 3)] }, { annonces: [an('vinted', 2, 80, 6), { site: 'vinted', id: 3, etat: 'vendue', vues: 999 }] }];
  const r = VF.vuesFavorisEnLigne(articles, null, { manqueSites: [] });
  const somme = Object.values(r.parSite).reduce((t, x) => t + x.n, 0);
  dit(somme === r.nAnnonces && r.nAnnonces === 5, 'Σ annonces par site = le total (5, la vendue hors)', r.parSite);
  // (24 déc.) eBay : aucune vue lue (PARITE.vues.ebay = 'non', 22 déc.) — « — », jamais ses 15 recopiés.
  dit(r.parSite.vinted.vues.total === 200 && r.parSite.leboncoin.vues.total === 30 && r.parSite.ebay.vues.total === null, 'vues par site : Vinted 200, Leboncoin 30, eBay « — » (pas fournies)', r.parSite);
  dit(r.parSite.vestiaire.vuesFournies === false && r.parSite.vestiaire.vues.total === null, 'Vestiaire : vues « pas fournies », jamais 0', r.parSite.vestiaire);
  dit(r.vues.total === 245 && r.favoris.total === 16, 'totaux : vues 245, favoris 16 (Vestiaire compte ses favoris)', [r.vues.total, r.favoris.total]);
  const p = VF.vuesFavorisEnLigne(articles, null, { manqueSites: ['ebay'] });
  dit(p.manque === true && p.manqueSites.join() === 'ebay' && !p.parSite.ebay, 'eBay pas lu : nommé, aucune ligne (pas 0)', p);
  const paritee = Object.fromEntries(Object.entries(MOD.PARITE.vues).map(([s, v]) => [s, v !== 'non']));
  dit(JSON.stringify(paritee) === JSON.stringify({ ...VF.VUES_FOURNIES }), 'VUES_FOURNIES = PARITE.vues (une vérité)', [paritee, VF.VUES_FOURNIES]);
  const aj = lire('src/natif/ecrans/Aujourdhui.jsx');
  dit(/data-v2-vues-sites/.test(aj) && /sts\.pasFourni/.test(aj), 'Aujourd’hui : la carte Vues dit chaque site, « pas fourni par … »');
  const eg = lire('src/ecrans/AnnoncesEgalite.jsx');
  dit(/const manqueSitesP = \[\.\.\.\(Array\.isArray\(lu\.manque\) \? lu\.manque : \[\]\)/.test(eg) && /manqueSites: manqueSitesP/.test(eg), 'Annonces publie les sites pas lus (nommés)');
}

// ── C · TES COMPTES, TOUS LES SITES ─────────────────────────────────────────
async function comptes(CV) {
  console.log('C · « Tes comptes » sur tous les sites');
  const T = Date.UTC(2026, 11, 17, 11);
  const l = (plateforme, compte, uid, j, e) => ({ plateforme, compte, uid, ts: Date.UTC(2026, 11, j, 11), eur: e });
  const vendu = [l('Vinted', 'atelier', '11', 3, 50), l('Vinted', 'atelier', '11', 4, 60), l('Leboncoin', 'lbc_pro', '', 5, 40), l('eBay', 'kicks_eu', '', 6, 105), l('Vestiaire', 'vc_maison', '', 7, 150)];
  const t = CV.tableauComptesVinted({ comptes: [{ uid: '11', nom: 'atelier' }], vendu, manque: [], releve: [], offres: null, de: Date.UTC(2026, 11, 1), a: T, maintenant: T });
  const parNom = Object.fromEntries(t.lignes.map((x) => [x.site + ':' + x.nom, x]));
  dit(!!parNom['Vinted:atelier'] && parNom['Vinted:atelier'].n === 2, 'Vinted : 2 ventes', parNom['Vinted:atelier']);
  dit(!!parNom['Leboncoin:lbc_pro'] && !!parNom['eBay:kicks_eu'] && !!parNom['Vestiaire:vc_maison'], 'Leboncoin, eBay et Vestiaire ont chacun leur ligne', Object.keys(parNom));
  dit(parNom['eBay:kicks_eu'] && parNom['eBay:kicks_eu'].offresRaison === 'nonfourni', 'offres d’un compte eBay : « pas fournies » (lues sur Vinted seulement), jamais 0');
  const t2 = CV.tableauComptesVinted({ comptes: [{ uid: '11', nom: 'atelier' }], vendu: vendu.filter((x) => x.plateforme !== 'Leboncoin'), manque: ['Leboncoin'], releve: [], offres: null, de: Date.UTC(2026, 11, 1), a: T, maintenant: T });
  const lb = t2.lignes.find((x) => x.site === 'Leboncoin');
  dit(!!lb && lb.pasLu === true && lb.n === null, 'Leboncoin pas lu : une ligne « pas lu » (—), jamais absente ni 0', lb);
}

// ── B · LA MARQUE LUE, TOUS SITES (champ structuré, jamais le titre) ────────
async function marques(ML, MA, CQ) {
  console.log('B · la marque lue, tous sites');
  dit(ML.marqueDesSpecifics({ Brand: 'Nike', Modèle: 'Dunk' }) === 'Nike' && ML.marqueDesSpecifics({ Marque: ' Asics ' }) === 'Asics', 'eBay : la caractéristique « Marque »/« Brand » de l’annonce');
  dit(ML.marqueDesSpecifics({ Marque: 'Sans marque' }) === '' && ML.marqueDesSpecifics(null) === '', 'eBay : « Sans marque » ou rien ⇒ pas de marque');
  const m1 = ML.fusionMarquesEbay({ '110000000001': 'Nike' }, [{ itemId: '110000000002', detail: { specifics: { Brand: 'Adidas' } } }, { itemId: '110000000003', title: 'Nike Air Max' }]);
  dit(m1['110000000001'] === 'Nike' && m1['110000000002'] === 'Adidas' && !m1['110000000003'], 'eBay : la carte garde la marque d’une annonce vendue, n’en devine aucune d’un titre', m1);
  dit(Object.keys(ML.fusionMarquesEbay({ '110000000001': 'A', '110000000002': 'B' }, [], 1)).join() === '110000000002', 'eBay : carte bornée aux plus récentes');
  const cmd = { orderId: 'O1', lineItems: [{ legacyItemId: '110000000002', title: 'Nike Dunk Low' }] };
  dit(ML.marqueCommandeEbay(cmd, m1) === 'Adidas', 'eBay : la marque d’une vente = celle de SON annonce (n° d’annonce), pas « Nike » du titre');
  dit(ML.marqueCommandeEbay({ orderId: 'O3', lineItems: [{ legacyItemId: '110000000003', title: 'Nike Air Max' }] }, m1) === '', 'eBay : annonce sans marque lue ⇒ pas de marque (jamais « Nike » du titre)');
  dit(ML.marqueCommandeEbay({ orderId: 'O2', lineItems: [{ legacyItemId: '110000000002' }, { legacyItemId: '110000000001' }] }, m1) === '', 'eBay : deux marques dans une commande ⇒ pas de marque');
  const rel = CQ.releveVentes({ vinted: [], an0: 2025, autres: [{ plateforme: 'eBay', id: 'ebay:O1', ts: Date.UTC(2026, 11, 3), eur: 100, achat: null, frais: null }, { plateforme: 'Leboncoin', id: 'lbc:9', ts: Date.UTC(2026, 11, 4), eur: 40, achat: null, frais: null }],
    titreDe: { 'ebay:O1': 'Nike Dunk Low', 'lbc:9': 'Nike Air Force 1' }, marqueDe: { 'ebay:O1': 'Adidas' } });
  dit(rel[0][13] === 'Adidas' && rel[1].length < 14, 'relevé : [13] = la marque lue, absente quand rien n’est lu', rel);
  dit(MA.marqueLueReleve(rel[0], null) === 'Adidas' && MA.marqueLueReleve(rel[1], null) === '' && MA.marqueLueReleve(rel[1], { brand: 'Puma' }) === 'Puma', 'ligne : la marque lue (Vinted : l’annonce ; autres : [13]), jamais le titre');
  const L = [{ plateforme: 'Vinted', marqueLue: 'Nike' }, { plateforme: 'eBay', marqueLue: 'Adidas' }, { plateforme: 'eBay', marqueLue: '' }, { plateforme: 'Leboncoin', marqueLue: '' }, { plateforme: 'Vestiaire', marqueLue: '' }];
  dit(MA.marquesNonFournies(L).join() === 'Leboncoin,Vestiaire', '« marque non fournie par Leboncoin, Vestiaire » ; eBay partiel compte dans « sans marque lue »', MA.marquesNonFournies(L));
  const lr = lire('src/lignesReleve.js'), le = lire('src/aujourdhui/lectures.js'), mo = lire('src/aujourdhui/modele.js'), au = lire('src/natif/ecrans/Aujourdhui.jsx'), co = lire('src/ecrans/Comptabilite.jsx'), eb = lire('api/ebay.js');
  dit(/marque: mq, marqueLue: mq/.test(lr) && /marque: mq2, marqueLue: mq2/.test(lr) && /marqueLue: mq, modele: modeleSur\(mq/.test(le), 'Statistiques et Aujourd’hui : la marque = la marque lue (plus de repli sur le titre)');
  dit(/nonFournie: marquesNonFournies\(L\)/.test(mo) && /sts\.marqueNonFournie/.test(au), 'Aujourd’hui : « Marque non fournie par … » sous les marques');
  dit(/marqueCommandeEbay\(o, marquesE\)/.test(co) && /titreDe, marqueDe,/.test(co), 'Ventes : la marque eBay posée par n° d’annonce, rangée au relevé');
  dit(/marqueDe\['lbc:' \+ v\.txId\] = lbcMarques\[String\(v\.itemId\)\]/.test(co) && /marqueDe\['vestiaire:' \+ v\.id\] = v\.marque\.trim\(\)/.test(co) && /select=m:data->marques/.test(co), 'Ventes : Leboncoin (attribut `brand` de SON annonce) et Vestiaire (`brandName`) rangés au relevé, carte lue seule');
  const ps = lire('src/natif/ecrans/ArgentParSite.jsx'), av = lire('src/i18n/langues/fr/avenir.js'), sf = lire('src/i18n/langues/fr/statsSites.js');
  dit(/k === 'eBay' \|\| k === 'Vestiaire'/.test(ps) && /data-arg-par-site-net=/.test(ps) && /"sts\.netDeFrais": "\{sites\} : net de frais"/.test(sf), 'Argent par site : « eBay, Vestiaire : net de frais », une fois sous le groupe');
  dit(/"avenir\.court\.envoyer": "argent de \{n\} ventes à envoyer"/.test(av), 'À venir : le compte d’argent est nommé (« argent de N ventes à envoyer »), distinct des colis « À envoyer »');
  dit((eb.match(/await rangerMarquesEbay\(ctx, /g) || []).length === 2, 'synchro eBay : la carte des marques rangée par les deux synchros');
}

// ── D · LES DEUX TROUS DE L'AUDIT DES DONNÉES (D1 Argent « CA par période », D2 la fiche d'un article) ──
async function trous(FP) {
  console.log('D · Argent par période et fiche d’article : tous les sites');
  const co = lire('src/ecrans/Compta.jsx');
  // (24 déc., report dans le train) Le train lit la MÊME entrée par `importeesVendu(ventesEmailSitesCa)` (12 déc., chiffres-alignes).
  dit(/importees: importeesVendu\(ventesEmailSitesCa\), main: ventesAilleursDe\(ventesVendu \|\| ventes/.test(co), 'D1 : Argent « CA par période » compte les ventes Leboncoin/eBay/Vestiaire connues par e-mail (comme Ma journée et Ventes)');
  dit(/Array\.isArray\(ventesVc\) && !!ventesEmailSitesCa && !\(ko/.test(co), 'D1 : le total n’est déposé « complet » qu’une fois les e-mails lus');
  const rn = { etat: 'ok', cle: '12', annonces: [{ id: 'a1', etat: 'vendue' }], manques: [], bordereaux: [],
    ventes: { vinted: [], lbc: [], ebay: [], vc: [{ id: 'v1', num: '12', titre: 'Nike Dunk', etat: 'Versé', date: '2026-12-05T10:00:00Z', montant: { valeur: 150, cle: 'sellerEarning', devise: 'EUR' } }] } };
  const p = FP.parcoursPaire(rn, { fiches: { a1: { buyPrice: '80', numero: '12' } }, saleOv: {}, buyByNum: {} }, {});
  const vente = p && p.etapes.find((e) => e.cle === 'vente');
  dit(!!p && p.resume.vente === 15000 && p.resume.benefice != null, 'D2 : une vente Vestiaire a son argent (150 € versés) et son bénéfice dans la fiche', p && p.resume);
  dit(!!vente && /Vestiaire/.test(vente.titre), 'D2 : « Vendue sur Vestiaire »', vente);
  const p2 = FP.parcoursPaire({ ...rn, ventes: { ...rn.ventes, vc: [{ ...rn.ventes.vc[0], montant: { valeur: 150, cle: 'sellerPrice', devise: 'EUR' } }] } }, { fiches: { a1: { buyPrice: '80', numero: '12' } }, saleOv: {}, buyByNum: {} }, {});
  dit(!!p2 && p2.resume.vente === null && p2.resume.benefice === null && !!p2.resume.raisonBenef, 'D2 : montant pas sûr (prix, pas versé) ⇒ « — » et la raison, jamais deviné', p2 && p2.resume);
}

// ── G · LA PETITE COURBE DES TUILES ET « 12 MOIS » (design du 17 déc.) ───────
async function graphique(SP, SV) {
  console.log('G · la courbe de la tuile « Vendu » et la fenêtre « 12 mois »');
  const J = 86400000, now = new Date(2026, 11, 17, 15, 0).getTime();
  const L = [];
  ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire'].forEach((site, k) => { for (let d = 0; d < 400; d += 3 + k) L.push({ plateforme: site, ts: now - d * J - 3600e3, eur: 10 + k * 7.35 + (d % 5) }); });
  L.push({ plateforme: 'eBay', ts: now - 2 * J, eur: null });   // un montant pas lu : la tuile le compte 0 (règle `valide`), la courbe aussi
  for (const [type, grain, nMin] of [['j30', 'jour', 30], ['j90', 'semaine', 13], ['j365', 'mois', 12], ['annee', 'mois', 12], ['mois', 'jour', 17]]) {
    const b = SV.bornesPeriode(type, now);
    const S = SP.serieTuile(L, b, now), V = SV.venduPeriode(L, b);
    const somme = S ? S.valeurs.reduce((t, x) => t + Math.round(x * 100), 0) : null;
    dit(!!S && S.grain === grain && S.valeurs.length >= nMin, `${type} : pas « ${grain} » (${S ? S.valeurs.length : '—'} pas)`, S && { grain: S.grain, n: S.valeurs.length });
    dit(!!S && somme === Math.round(V.eur * 100), `${type} : la somme des pas = la tuile « Vendu » (${V && V.eur} €, quatre sites)`, { somme, tuile: V && V.eur });
    dit(!!S && S.pas.every((p) => p.de <= now), `${type} : aucun pas après aujourd’hui (jamais des zéros inventés)`, S && S.pas.slice(-2));
  }
  dit(SP.serieTuile(null, SV.bornesPeriode('j30', now), now) === null && SP.serieTuile(undefined, SV.bornesPeriode('j30', now), now) === null, 'ventes pas lues ⇒ pas de courbe (null), jamais une courbe plate');
  dit(SP.serieTuile(L, SV.bornesPeriode('mois', new Date(2026, 11, 2, 9).getTime()), new Date(2026, 11, 2, 9).getTime()) === null, 'moins de trois pas (le 2 du mois) ⇒ pas de courbe');
  const bA = SV.bornesPeriode('j365', now);
  dit(bA.jours === 365 && bA.type === 'j365' && bA.prevA === bA.de && bA.de - bA.prevDe > 360 * J, '« 12 mois » : 365 jours glissants, comparés aux 365 d’avant', bA);
  const sv = lire('src/ecrans/Stats.jsx');
  dit(/courbeVendu && !partielVendu \? <div className="vrm-sv-tuile-courbe"/.test(sv), 'un total partiel (site pas lu) ne dessine pas de courbe (fausse forme)');
  dit(/aria-label=\{tr\('sts\.courbe\.' \+ courbeVendu\.grain/.test(sv), 'la courbe se dit au lecteur d’écran (pas à pas, combien de pas)');
  dit(/FENETRES = \['7', '30', '90', '365'\]/.test(lire('src/aujourdhui/pilotage.js')) && /const FENETRES = \['7', '30', '90', '365'\]/.test(sv), '« 12 mois » est offert (Aperçu et Statistiques, la même liste)');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/journeeStats.js`), u = lire(`src/i18n/langues/${l}/statsSites.js`);
    dit(/"v2\.ps\.court\.365"/.test(t) && /"v2\.ps\.fenetre\.365"/.test(t) && ['jour', 'semaine', 'mois'].every((g) => u.includes(`"sts.courbe.${g}"`)), `${l} : « 12 mois » et la courbe traduits`);
  }
}

// ── K · LES COULEURS DES GRAPHIQUES À ≥ 3:1, CLAIR ET SOMBRE (audit du mode clair du 17 déc., S2-1 à S2-3) ──
function contrastes() {
  console.log('K · graphiques lisibles en clair et en sombre (≥ 3:1), « pas su » = un trou');
  const lum = (h) => { const x = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(x.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((t, v, i) => t + v * [0.2126, 0.7152, 0.0722][i], 0); };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const CLAIR = ['#FFFFFF', '#F2F2F4'], SOMBRE = ['#17171A', '#2A2A2F', '#0B0B0D'];
  const pano = lire('src/natif/ecrans/stats-panorama.css'), anc = lire('src/natif/anciens-ecrans.css');
  const m1 = /\.vrm-pano \{ --pano-vendu: (#[0-9A-F]{6}); --pano-recu: (#[0-9A-F]{6}); \}/i.exec(pano);
  const m2 = /:root\[data-theme="dark"\] \.vrm-pano \{ --pano-vendu: (#[0-9A-F]{6}); --pano-recu: (#[0-9A-F]{6}); \}/i.exec(pano);
  const ok3 = (c, fonds) => !!c && fonds.every((f) => ratio(c, f) >= 3);
  dit(!!m1 && ok3(m1[1], CLAIR) && ok3(m1[2], CLAIR), 'Évolution, clair : vendu et reçu ≥ 3:1 sur la carte et la page', m1 && [m1[1], m1[2]].map((c) => CLAIR.map((f) => ratio(c, f).toFixed(2))));
  dit(!!m2 && ok3(m2[1], SOMBRE) && ok3(m2[2], SOMBRE), 'Évolution, sombre : vendu et reçu ≥ 3:1 sur chaque fond sombre', m2 && [m2[1], m2[2]].map((c) => SOMBRE.map((f) => ratio(c, f).toFixed(2))));
  dit(!!m1 && !!m2 && ratio(m1[1], m1[2]) >= 2 && ratio(m2[1], m2[2]) >= 2, 'Évolution : vendu et reçu se distinguent entre eux (≥ 2:1), la légende les nomme');
  dit(/\.vrm-pano-b\.is-vendu \{[^}]*background: var\(--pano-vendu\)/.test(pano) && /\.vrm-pano-b\.is-recu \{[^}]*background: var\(--pano-recu\)/.test(pano), 'les barres portent ces deux couleurs (plus le repli #BDBDBD)');
  const pj = lire('src/natif/ecrans/StatsPanorama.jsx');
  dit(/is-recu is-passu" data-pano-passu="" style=\{\{ bottom: `\$\{zero\}%`, height: 0 \}\}/.test(pj) && !/is-passu[^\n]*height: `\$\{100 - zero\}%`/.test(pj), 'Évolution : un reçu « pas su » n’a AUCUNE hauteur (jamais « 2 000 € reçus »)');
  const b1 = /html body \.sj-journee \.vrm-jv2-barre \{ background: (#[0-9A-F]{6}) !important; \}/i.exec(anc), b2 = /html\[data-theme="dark"\] body \.sj-journee \.vrm-jv2-barre \{ background: (#[0-9A-F]{6}) !important; \}/i.exec(anc);
  dit(!!b1 && ok3(b1[1], CLAIR), 'semaine d’Aujourd’hui, clair : barres ≥ 3:1', b1 && CLAIR.map((f) => ratio(b1[1], f).toFixed(2)));
  dit(!!b2 && ok3(b2[1], SOMBRE), 'semaine d’Aujourd’hui, sombre : barres ≥ 3:1', b2 && SOMBRE.map((f) => ratio(b2[1], f).toFixed(2)));
  dit(/\.vg-carte:is\(\[role="button"\], button\):not\([^{]*\{ background-color: var\(--sv-verre, var\(--n-carte\)\) !important; \}/.test(lire('src/natif/finitions.css')), 'Argent : la tuile-bouton « Reçu » garde sa carte (comme « Bénéfice »)');
}

// ── L · LE TABLEAU DE BORD LISIBLE (revue du coordinateur, 17 déc.) ─────────────
// Les fonctions d'étiquette sont EXTRAITES du composant et exécutées (nombre = fr-FR) : on juge ce qu'elles écrivent.
// (24 déc., train app 7) Ce tableau de bord (lot du 17 déc., arrivé par une vieille PR) n'a PAS été pris : le train a gardé ses
// écrans Statistiques, plus récents (merge de vieilles-pr-b). Absent ⇒ la section est dite REPORTÉE, jamais comptée verte.
const L_PRIS = () => /className="n-sa-bref"/.test(lire('src/natif/ecrans/StatsApercu.jsx') || '');
function lisible() {
  if (!L_PRIS()) { console.log('⏸ L · le tableau de bord du 17 déc. n’est pas dans le train (écrans Statistiques du train gardés) : reporté'); return; }
  console.log('L · euros ronds sur les axes et les barres, marge lisible, même tableau de bord au téléphone');
  const sa = lire('src/natif/ecrans/StatsApercu.jsx');
  const nombre = (x) => Number(x).toLocaleString('fr-FR');
  const fn = (nom) => { const m = new RegExp('const ' + nom + ' = (\\(v\\) => [^\\n]+);').exec(sa); try { return m ? new Function('nombre', 'montant', 'return ' + m[1])(nombre, (x) => Number(x).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €') : null; } catch (_) { return null; } };
  const axe = fn('montantAxe');
  dit(!!axe && [300, 150, 0, 1250.4, -20].every((v) => !/,\d\d\s*€/.test(axe(v))) && /^300\s€$/.test(axe(300).replace(/[\u202f\u00a0]/g, ' ')), 'axes : « 300 € », jamais « 300,00 € »', axe && [axe(300), axe(1250.4)]);
  const le = (sa.match(/const etiq = \(p\) => [^\n]+/) || [''])[0];
  dit(le.includes("p.v === 0 ? ''") && le.includes("nombre(Math.round(Math.abs(p.v))) + ' €'") && !le.includes('montantCourt') && !/vus\.length > 6 \?/.test(le), 'barres : un mois à 0 n’écrit rien, les autres en euros ronds (6 mois comme 12)', le.slice(0, 160));
  dit(/nombre\(Math\.round\(Mg\.pct\)\) \+ ' %'/.test(sa) && /tr\('sa\.marge\.base'/.test(sa) && /<Pourquoi attrs=\{\{ 'data-sa-marge-pourquoi': '' \}\}>\{detailMarge\(Mg, C\)\}<\/Pourquoi>/.test(sa), 'marge : « 57 % · sur 5 ventes au prix d’achat connu », l’écart sous « Pourquoi ? »');
  dit((sa.match(/className=\{[^}]*'n-sa-paire'/g) || []).length === 2 && /\.n-colonne\.n-sa-paire > \.n-carte \{ flex: 1 1 auto; display: flex; flex-direction: column; \}/.test(lire('src/natif/ecrans/stats.css')) && /\.n-colonne\.n-sa-paire > \.n-carte > \.n-carte-corps \{ flex: 1 1 auto; \}/.test(lire('src/natif/ecrans/stats.css')), 'Chiffre d’affaires et Bénéfice côte à côte : même hauteur de carte');
  const cssS = lire('src/natif/ecrans/stats.css'), vit = lire('src/stats-vitrine.css'), sob = lire('src/natif/ordi-sobre.css');
  dit(/\.vrm-sv-rangee-3 \{ grid-template-columns: repeat\(auto-fit, minmax\(min\(100%, 300px\), 1fr\)\); \}/.test(vit) && /\.vrm-sv-rangee-2 > :only-child \{ grid-column: 1 \/ -1; \}/.test(vit), 'deux cartes ⇒ deux pistes (plus de trou à droite ni de carte écrasée)');
  // (17 déc., 2e revue) 390 px : un rail qui DÉFILE, 15 px et leur air, cible de 44 px entière ; plus de 12 px serrés.
  const railTel = /@media \(max-width: 759px\) \{\s*html:root:root:root body \.n-ps-barre :is\(\.n-segmente\[data-v3-forme="capsule"\]\[data-n-seg-n\]:not\(\.vrm-cp-regles\)\) \{([^}]*)\}[\s\S]{0,400}?> \.n-segmente-choix\) \{([^}]*)\}/.exec(sob);
  dit(!!railTel && /overflow-x: auto !important/.test(railTel[1]) && /grid-auto-columns: max-content !important/.test(railTel[1]) && /height: 44px !important/.test(railTel[1]) && /font-size: 15px !important/.test(railTel[2]) && !/font-size: 1[0-4]px/.test(railTel[2]) && !/font-size: 12px/.test(sob.split('.n-ps-barre').slice(1).join('')),
    '390 px : les cinq rubriques sur un rail qui défile, 15 px, boîte de 44 px (dans la couche vrm-v3)', railTel && [railTel[1].slice(0, 120), railTel[2]]);
  const sp = lire('src/natif/ecrans/StatsPilotage.jsx');
  dit(/ref=\{barreRef\}/.test(sp) && /scrollLeft/.test(sp), 'la rubrique choisie vient dans la vue du rail');
  dit(!/n-ps-fenetre/.test(sp) && !/n-ps-fenetre/.test(cssS) && /<label className="n-ps-mois-lib n-ps-periode"[\s\S]{0,400}<select className="n-ps-periode-choix"[\s\S]{0,200}data-ps-fenetre-choix=/.test(sp) && /\.n-ps-periode-choix \{[^}]*opacity: 0;[^}]*font-size: 16px;/.test(cssS) && /\.n-ps-periode \{[^}]*min-height: 44px;/.test(cssS) && !/\.n-ps-periode[^{]*\{[^}]*border:\s*1/.test(cssS),
    'la période est le libellé du chiffre (« … ⌄ », menu natif dessus), plus de boîte bordée « 30 j »');
  dit(!/Etincelle/.test(sp) && !/n-ps-mois-courbe/.test(sp + cssS), 'plus de petite courbe sous le chiffre (la tendance est le graphique du dessous)');
  dit(/\.n-sg-colonne\[data-courant\] \.n-sg-barre \{ opacity: \.45; box-shadow: none; \}/.test(cssS) && !/\.n-sg-colonne\[data-courant\] \.n-sg-barre \{[^}]*(inset|outline|border:)/.test(cssS), 'le mois en cours : rempli à 45 %, aucun contour');
  dit(/const lib = p\.v == null \|\| \(p !== plusHaut && !p\.courant\) \? '' : etiquette\(p\);/.test(lire('src/natif/ecrans/StatsGraphes.jsx')), 'un mois pas su : ni barre ni tiret au-dessus');
  const blocB = (sa.match(/<Carte titre=\{tr\('sg\.benef\.titre'\)\}[\s\S]*?<\/Carte>/) || [''])[0];
  dit(!!blocB && !/sousEtiquette=/.test(blocB) && /<Pourquoi attrs=\{\{ 'data-sa-benef-pourquoi': '' \}\}>[\s\S]{0,300}data-sa-benef-couv-mois=\{p\.cle\} data-sa-benef-couv=/.test(blocB), 'bénéfice : plus de rangée « 0/1 — 1/1 » sous les mois, la couverture par mois sous « Pourquoi ? »');
  dit(/<Faits colonnes=\{3\} className="n-sa-bref">/.test(sa) && /@media \(max-width: 759px\) \{\s*\.n-faits\.n-sa-bref \{ display: flex; flex-direction: column;/.test(cssS) && /\.n-sa-bref > \.n-fait > \.n-fait-valeur \{[^}]*text-align: end;/.test(cssS), 'En bref : trois rangées au téléphone (valeur à droite), trois colonnes à l’ordinateur');
  // (17 déc., 3e revue) Sous 4 mois au montant : une liste ; dès 4, des colonnes sans grille ni graduation, le montant sur la plus haute et le mois en cours.
  const sg = lire('src/natif/ecrans/StatsGraphes.jsx');
  dit(/export const MOIS_POUR_GRAPHIQUE = 4;/.test(sg) && /export const moisAvecMontant = \(points\) => points\.filter\(\(p\) => p\.v != null && p\.v !== 0\);/.test(sg)
    && (sa.match(/moisAvecMontant\((?:vus|ptsB)\)\.length < MOIS_POUR_GRAPHIQUE/g) || []).length === 2, 'moins de 4 mois au montant ⇒ une liste (chiffre d’affaires et bénéfice)');
  dit(!/G\.reperes\.map/.test(sg.split('export function ColonnesMois')[1].split('export function ListeMois')[0]) && /const lib = p\.v == null \|\| \(p !== plusHaut && !p\.courant\) \? '' : etiquette\(p\);/.test(sg) && /\.n-sg-col \{ --n-sg-axe: 0px; \}/.test(cssS),
    'colonnes : ni grille ni graduation, le montant sur la plus haute et sur le mois en cours seulement');
  dit(/html:root:root:root body \.n-ps :is\(\.n-carte, \.n-carte-corps, \.n-ps-barre, \.n-ps-barre \.n-segmente\) \{ border-color: transparent !important; box-shadow: none !important; outline: 0 !important; \}/.test(sob), 'Statistiques : aucun filet sur le rail ni sur les cartes (couche vrm-v3)');
  const ap = lire('src/App.jsx');
  dit(/\{seg !== 'resume' && !sansComptes \? <BoutonComptesArgent/.test(ap) && /sansComptes=\{!premierJour\}/.test(ap) && /const comptesLien = large && onNav \? <BoutonComptesArgent/.test(ap) && /\{comptesLien\}/.test(sp), 'ordinateur : « Comptes · N › » sur la ligne de la période, plus seul en haut de Statistiques');
  dit(/data-sg-dense=\{N > 8 \? '1' : undefined\}/.test(lire('src/natif/ecrans/StatsGraphes.jsx')) && /\.n-sg-col\[data-sg-dense\] :is\(\.n-sg-mois, \.n-sg-sous\) \{ font-size: 10\.5px;/.test(cssS) && /@media \(min-width: 1024px\) \{ \.n-sg-col \{ padding-right: 32px; \} \}/.test(cssS), 'douze mois : les mois ne se touchent pas, « en cours » reste dans la carte');
  const st = lire('src/ecrans/Stats.jsx');
  // (24 déc., report dans le train) Le téléphone de #2167 (le tableau de bord de l'ordinateur empilé) est DÉPASSÉ : depuis le 18 déc.
  // (décision de Julien, stats-comme-journee) Statistiques au téléphone = StatsQuestions. On vérifie qu'il reste, et que l'ordinateur
  // garde le tableau de bord au-dessus de la vitrine.
  dit(/<StatsQuestions S=\{/.test(st) && /\{pilotage && !telSt \? <div className="vrm-stats-pilotage"/.test(st), 'téléphone : Statistiques « comme Ma journée » (18 déc.) ; ordinateur : le tableau de bord en tête');
  // (24 déc.) « ni deuxième période sous le tableau de bord » : sans objet, StatsV4 n'existe plus (StatsQuestions).
  const br = lire('src/aujourdhui/StatsBranche.jsx');
  dit(!/courbe/.test(br.replace(/\/\/[^\n]*|\/\*[\s\S]*?\*\//g, '')), 'Vendu : la branche ne fabrique plus de courbe pour le chiffre (retirée)');
}

// ── W · LE WIDGET ───────────────────────────────────────────────────────────
function widget() {
  console.log('W · le widget');
  const app = lire('src/App.jsx');
  const sv = lire('src/ecrans/Stats.jsx');
  dit(/const E = enLigneTousSites\(\{ vinted, pub, sitesRelies: liveStats\.sitesRelies \|\| null \}\);/.test(sv) && /const ELs = texteEnLigneSites\(liveStats, annoncesSitesSv\);/.test(sv), 'Statistiques : la tuile « En ligne » = la règle de tous les sites (plus Vinted seul)');
  dit(/enLigneTousSites\(\{ vinted: base0\.online, pub: annoncesSitesW, sitesRelies: liveStatsVus\.sitesRelies \}\)/.test(app), 'widget : « en ligne » = la règle de tous les sites (src/enLigneSites.js)');
  dit(/if \(E\.valeur != null && !E\.partiel\) base0\.online = E\.valeur;\s*else \{ base0\.online = null;/.test(app), 'widget : un site pas su ⇒ aucun nombre (« — »), jamais Vinted seul');
  const w = lire('api/widget.js');
  dit(/moneyAuMoins: moneyNonComptees > 0 \|\| moneySource === 'emails'/.test(w) && /moneyManque: moneySource === 'emails' \? \['Leboncoin', 'eBay', 'Vestiaire'\]/.test(w), 'widget : le repli e-mails (Vinted seul) dit « au moins » et nomme les autres sites');
}

async function main() {
  console.log(`Audit stats-tous-sites — racine ${R}`);
  inventaire();
  // Un module absent (l'arbre d'avant ce lot) : la section rougit, l'audit continue.
  const section = async (nom, fn, fichiers) => {
    let mods; try { mods = await Promise.all(fichiers.map(imp)); } catch (e) { dit(false, `${nom} : module introuvable`, e.message.split('\n')[0]); return; }
    try { await fn(...mods); } catch (e) { dit(false, `${nom} : la règle a levé une erreur`, e.message.split('\n')[0]); }
  };
  await section('V', argent, ['api/_lib/ventes-regle.js']);
  await section('E', enLigne, ['src/enLigneSites.js', 'src/design/carteChiffres.js']);
  await section('F', vues, ['src/vuesFavoris.js', 'src/articles/modele.js']);
  await section('C', comptes, ['src/comptesVinted.js']);
  await section('D', trous, ['src/fichePaire.js']);
  await section('B', marques, ['api/_lib/marque-lue.js', 'src/marqueLue.js', 'src/ceQuiRapporte.js']);
  await section('G', graphique, ['src/statsPanorama.js', 'src/statsVentes.js']);
  contrastes();
  lisible();
  widget();
  console.log(`\n${ok} verts, ${ko} rouges`);
  if (PROUVE) prouver();
  process.exit(ko ? 1 : 0);
}

// ── M · MUTATIONS ───────────────────────────────────────────────────────────
function prouver() {
  console.log('\nM · mutations (chacune doit rougir)');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'stats-sites-'));
  for (const d of ['src', 'api']) fs.cpSync(path.join(R, d), path.join(tmp, d), { recursive: true });
  const MUTS = [
    ['un appel oublie Vestiaire', 'src/ecrans/Compta.jsx', /(const vf = ventesFaites\(\{ vinted: ventesVendu \|\| ventes, lbc, ebay), vestiaire,/, '$1,'],
    ['la règle du vendu oublie Vestiaire', 'api/_lib/ventes-regle.js', 'for (const v of (vestiaire || [])) {\n    if (!v || !v.id || vcVenteAnnulee(v) || (excluAutre', 'for (const v of ([])) {\n    if (!v || !v.id || vcVenteAnnulee(v) || (excluAutre'],
    ['la règle du reçu oublie eBay', 'api/_lib/ventes-regle.js', "    if (!commandeEbayEngagee(e)) continue;\n    const id = 'ebay:' + e.orderId;\n    const recu = montantRecuEbay(e);", "    continue;\n    const id = 'ebay:' + e.orderId;\n    const recu = montantRecuEbay(e);"],
    ['en ligne = Vinted seul', 'src/enLigneSites.js', 'const valeur = sus.reduce((t, s) => t + parSite[s], 0);', 'const valeur = parSite.vinted || 0;'],
    ['un site pas lu compté 0', 'src/enLigneSites.js', '    parSite[s] = null;\n  }', '    parSite[s] = 0;\n  }'],
    ['publication vieille acceptée', 'src/enLigneSites.js', 'maintenant - at < PUB_ANNONCES_MAX_MS', 'true'],
    ['la carte revient au dressing Vinted', 'src/design/carteChiffres.js', "      if (E.valeur == null || (ko.length && !(E.valeur > 0))) return vide('pasSu', { manque: [...ko, ...E.manque] });", "      if (Number.isFinite(L.online)) return { valeur: L.online, partiel: false, manque: [], hors: '', p: null, raison: '' };\n      if (E.valeur == null || (ko.length && !(E.valeur > 0))) return vide('pasSu', { manque: [...ko, ...E.manque] });"],
    ['vues sans part par site', 'src/vuesFavoris.js', "      if (ps) { ps.n += 1;", "      if (false) { ps.n += 1;"],
    ['Vestiaire « fournit » des vues', 'src/vuesFavoris.js', 'vestiaire: false });', 'vestiaire: true });'],
    ['Tes comptes : Vinted seul', 'src/comptesVinted.js', "    if (!SITES_AUTRES.includes(l.plateforme)) continue;", "    continue;"],
    ['eBay : marque du titre', 'api/_lib/marque-lue.js', "    if (!v) return '';\n    if (b &&", "    if (!v) return String((li && li.title) || '').split(' ')[0];\n    if (b &&"],
    ['la carte eBay oublie les vendues', 'api/_lib/marque-lue.js', "  const m = new Map();\n  if (avant", "  const m = new Map();\n  if (false && avant"],
    ['relevé sans [13]', 'src/ceQuiRapporte.js', "    if (mq) { while (l.length < 13) l.push(null); l.push(mq); }", ''],
    ['« non fournie » muet', 'src/marqueLue.js', "return Object.keys(n).filter((s) => !lues[s])", "return Object.keys(n).filter(() => false)"],
    ['D1 : Argent par période sans les e-mails', 'src/ecrans/Compta.jsx', "importees: importeesVendu(ventesEmailSitesCa), main: ventesAilleursDe(ventesVendu || ventes", "importees: lireVentesImportees(), main: ventesAilleursDe(ventesVendu || ventes"],
    ['D2 : la fiche oublie Vestiaire', 'src/fichePaire.js', "  const { vinted = [], lbc = [], ebay = [], vc = [] } = rn.ventes || {};", "  const { vinted = [], lbc = [], ebay = [] } = rn.ventes || {}; const vc = [];"],
    ['Argent par site : « net de frais » muet', 'src/natif/ecrans/ArgentParSite.jsx', "filter((k) => k === 'eBay' || k === 'Vestiaire')", "filter(() => false)"],
    ['Ventes : Vestiaire sans marque', 'src/ecrans/Comptabilite.jsx', "marqueDe['vestiaire:' + v.id] = v.marque.trim();", "void 0;"],
    ['Statistiques : En ligne = Vinted seul', 'src/ecrans/Stats.jsx', '  const ELs = texteEnLigneSites(liveStats, annoncesSitesSv);', '  const ELs = { txt: texteEnLigne(liveStats), n: liveStats && liveStats.online };'],
    ['courbe : des pas après aujourd’hui', 'src/statsPanorama.js', 'const fin = Math.min(b.a, maintenant + 1);', 'const fin = b.a;'],
    ['courbe : un site oublié', 'src/statsPanorama.js', "    if (!l || !Number.isFinite(ts)", "    if (!l || l.plateforme === 'Vestiaire' || !Number.isFinite(ts)"],
    ['courbe dessinée sur un total partiel', 'src/ecrans/Stats.jsx', 'courbeVendu && !partielVendu ? <div className="vrm-sv-tuile-courbe"', 'courbeVendu ? <div className="vrm-sv-tuile-courbe"'],
    ['« 12 mois » sans bornes', 'src/statsVentes.js', '/^j(7|30|90|365)$/', '/^j(7|30|90)$/'],
    ['Évolution : reçu pas su en pleine hauteur', 'src/natif/ecrans/StatsPanorama.jsx', 'data-pano-passu="" style={{ bottom: `${zero}%`, height: 0 }}', 'data-pano-passu="" style={{ bottom: `${zero}%`, height: `${100 - zero}%` }}'],
    ['Évolution : reçu gris pâle en clair', 'src/natif/ecrans/stats-panorama.css', '--pano-recu: #86868B;', '--pano-recu: #BDBDBD;'],
    ['semaine : barres #D1D1D6', 'src/natif/anciens-ecrans.css', 'vrm-jv2-barre { background: #86868B !important; }', 'vrm-jv2-barre { background: #D1D1D6 !important; }'],
    ['Argent : tuile Reçu sans carte', 'src/natif/finitions.css', '{ background-color: var(--sv-verre, var(--n-carte)) !important; }', '{ }'],
    ['12 mois : « 0,00 € » sur chaque barre', 'src/natif/ecrans/StatsApercu.jsx', "const etiq = (p) => (p.v === 0 ? '' : (vus.length", 'const etiq = (p) => ((vus.length'],
    ['6 mois : barres en centimes', 'src/natif/ecrans/StatsApercu.jsx', "(vus.length <= 6 && p.partiel ? tr('journee.moins') + ' ' : '') + (Math.abs", "(vus.length <= 6 && p.partiel ? tr('journee.moins') + ' ' : '') + montantCourt(p.v) + (Math.abs"],
    ['rangée de deux cartes sur trois pistes', 'src/stats-vitrine.css', 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', 'minmax(0, 1.42fr) minmax(0, 1fr) minmax(0, 1fr)'],
    ['390 : rubriques à 12 px', 'src/natif/ordi-sobre.css', 'padding: 0 16px !important; font-size: 15px !important;', 'padding: 0 1px !important; font-size: 12px !important;'],
    ['390 : rail qui ne défile pas', 'src/natif/ordi-sobre.css', 'grid-auto-columns: max-content !important; overflow-x: auto !important;', 'grid-auto-columns: minmax(0, 1fr) !important; overflow-x: visible !important;'],
    ['390 : cible du rail rognée à 38 px', 'src/natif/ordi-sobre.css', 'height: 44px !important; padding: 6px 3px !important;', 'height: 38px !important; padding: 3px !important;'],
    ['rubrique choisie hors de la vue', 'src/natif/ecrans/StatsPilotage.jsx', 'ref={barreRef}', ''],
    ['période en boîte bordée', 'src/natif/ecrans/stats.css', '.n-ps-periode { position: relative;', '.n-ps-periode { border: 1px solid var(--n-bord); position: relative;'],
    ['mois en cours en contour', 'src/natif/ecrans/stats.css', '.n-sg-colonne[data-courant] .n-sg-barre { opacity: .45; box-shadow: none; }', '.n-sg-colonne[data-courant] .n-sg-barre { background: transparent; box-shadow: inset 0 0 0 1.5px currentColor; }'],
    ['mois pas su : un tiret', 'src/natif/ecrans/StatsGraphes.jsx', "const lib = p.v == null || (p !== plusHaut && !p.courant) ? '' : etiquette(p);", "const lib = p.v == null ? '—' : (p !== plusHaut && !p.courant) ? '' : etiquette(p);"],
    ['bénéfice : rangée de couverture', 'src/natif/ecrans/StatsApercu.jsx', "nomSerie={tr('sg.benef.titre')} attrs={{ 'data-sa-benef': '', 'data-sa-forme': 'colonnes' }}/>", "nomSerie={tr('sg.benef.titre')} sousEtiquette={(p) => p.n} attrs={{ 'data-sa-benef': '', 'data-sa-forme': 'colonnes' }}/>"],
    ['En bref en grille au téléphone', 'src/natif/ecrans/StatsApercu.jsx', '<Faits colonnes={3} className="n-sa-bref">', '<Faits colonnes={3}>'],
    ['Comptes seul en haut de Statistiques', 'src/App.jsx', "{seg !== 'resume' && !sansComptes ? <BoutonComptesArgent", "{seg !== 'resume' ? <BoutonComptesArgent"],
    ['douze mois serrés', 'src/natif/ecrans/StatsGraphes.jsx', "data-sg-dense={N > 8 ? '1' : undefined}", ''],
    ['cartes côte à côte : la boîte ne s’étire pas', 'src/natif/ecrans/stats.css', '.n-colonne.n-sa-paire > .n-carte > .n-carte-corps { flex: 1 1 auto; }', ''],
    ['axe en centimes', 'src/natif/ecrans/StatsApercu.jsx', "const montantAxe = (v) => (v < 0 ? '\\u2212' : '') + nombre(Math.round(Math.abs(v))) + ' €';", 'const montantAxe = (v) => montant(Math.round(v));'],
    ['marge à une décimale', 'src/natif/ecrans/StatsApercu.jsx', "nombre(Math.round(Mg.pct)) + ' %'", "nombre(Mg.pct) + ' %'"],
    // (24 déc.) « téléphone : deux tuiles et des liens » retirée : le téléphone est StatsQuestions (18 déc.) ; on mute son rendu.
    ['téléphone : StatsQuestions retiré', 'src/ecrans/Stats.jsx', '<StatsQuestions S={{', '<StatsVitrine S={{'],
    ['liste dès 2 mois seulement', 'src/natif/ecrans/StatsGraphes.jsx', 'export const MOIS_POUR_GRAPHIQUE = 4;', 'export const MOIS_POUR_GRAPHIQUE = 2;'],
    ['chiffre d’affaires toujours en colonnes', 'src/natif/ecrans/StatsApercu.jsx', '{moisAvecMontant(vus).length < MOIS_POUR_GRAPHIQUE', '{false'],
    ['montant sur chaque colonne', 'src/natif/ecrans/StatsGraphes.jsx', "const lib = p.v == null || (p !== plusHaut && !p.courant) ? '' : etiquette(p);", "const lib = p.v == null ? '' : etiquette(p);"],
    ['grille remise', 'src/natif/ecrans/StatsGraphes.jsx', '<div className="n-sg-repere" data-zero="1" style={{ top: base + \'%\' }} aria-hidden="true"/>', '{G.reperes.map((r) => <div key={r} className="n-sg-repere" style={{ top: y(r) + \'%\' }}/>)}'],
    ['filet sur les cartes de Statistiques', 'src/natif/ordi-sobre.css', 'body .n-ps :is(.n-carte, .n-carte-corps, .n-ps-barre, .n-ps-barre .n-segmente) { border-color: transparent !important; box-shadow: none !important; outline: 0 !important; }', 'body .n-ps .n-aucun { }'],
    ['petite courbe remise', 'src/natif/ecrans/StatsPilotage.jsx', "import { FENETRES, SEGMENTS_STATS }", "import Etincelle from '../Etincelle.jsx';\nimport { FENETRES, SEGMENTS_STATS }"],
    ['widget : repli e-mails complet', 'api/widget.js', "moneyAuMoins: moneyNonComptees > 0 || moneySource === 'emails'", 'moneyAuMoins: moneyNonComptees > 0'],
  ];
  let rouges = 0;
  for (const [nom, f, avant, apres] of MUTS) {
    const p = path.join(tmp, f), orig = fs.readFileSync(p, 'utf8');
    const mute = typeof avant === 'string' ? orig.replace(avant, apres) : orig.replace(avant, apres);
    if (!L_PRIS() && /src\/natif\/ecrans\/Stats|src\/natif\/ecrans\/stats\.css|src\/natif\/ordi-sobre\.css|src\/ecrans\/Stats\.jsx|src\/App\.jsx|src\/stats-vitrine\.css/.test(String(f || ""))) { console.log(`  ⏸ mutation de la section L reportée (écran pas dans le train) : ${nom}`); continue; }
    if (mute === orig) { console.log(`  ❌ mutation impossible (motif absent) : ${nom}`); ko++; continue; }
    fs.writeFileSync(p, mute);
    let rouge = false;
    try { execFileSync(process.execPath, [__filename], { env: { ...process.env, VRM_RACINE: tmp, AUDIT_MUET: '1' }, stdio: 'pipe' }); } catch (_) { rouge = true; }
    fs.writeFileSync(p, orig);
    if (rouge) rouges++;
    dit(rouge, `mutation « ${nom} » ⇒ rouge`);
  }
  console.log(`  ${rouges}/${MUTS.length} mutations rouges`);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`\n${ok} verts, ${ko} rouges (mutations comprises)`);
}

main().catch((e) => { console.error(e); process.exit(2); });
