// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : ARGENT · VENTES ET BÉNÉFICE PAR SITE (10 déc. 2026, lot argent-benefice)
//         node scripts/audit-argent-par-site.cjs            → contrôle
//         node scripts/audit-argent-par-site.cjs --prouve   → chaque mutation doit faire rougir
// ═══════════════════════════════════════════════════════════════════════════
// Julien (10 déc.) : « Je veux que tu mettes le bénéfice ici, l'argent généré au total et par plateforme. »
// Des ventes INVENTÉES (le dépôt est public) passent par les VRAIES règles, extraites d'App.jsx et de l'écran Ventes
// (src/ecrans/Comptabilite.jsx) et exécutées dans un vm : `joursBenefice` (src/ventesJours.js, la fabrication de
// `vrm_benefice_jours`), `ajouterVenteBenefice`, `jourBeneficeEnTableau`, `beneficeDesJours`, `beneficePeriode` →
// `beneficeParSite`, puis les rangées de l'écran (`lignesParSite`, src/natif/ecrans/ArgentParSite.jsx, rendues par React).
// Les cas : quatre sites, des prix d'achat manquants, un compte exclu, une vente annulée, un bénéfice négatif, des frais
// eBay pas lus, un jour publié AVANT (16 champs) qui porte une vente Leboncoin, une seule plateforme.
// (11 déc., lot confiance-argent) + « PAR COMPTE » : la même publication porte, par mois, une case par compte (`comptes`) ;
// `beneficePeriode` → `parCompte` (même règle que chaque site) ; l'écran `lignesParCompte` (comptes NOMMÉS seulement).
'use strict';
process.env.TZ = 'Europe/Paris';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const os = require('os');
const { prouver, sansCommentaires, extraire } = require('./_mutations-gardien.cjs');

const R = process.env.VRM_RACINE || path.join(__dirname, '..');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['les euros de chaque site oubliés à la vente', 'src/ecrans/Comptabilite.jsx', "    plus('ca', v);\n", ''],
    ['la publication coupe toujours à 16 champs', 'src/ecrans/Comptabilite.jsx', 'return [8, 10, 12, 14].some((i) => t[i] > 0) ? t : t.slice(0, 16); };', 'return t.slice(0, 16); };'],
    ['un jour publié avant rangé chez Vinted', 'src/App.jsx', "  if (Array.isArray(b) && b.length < BENEF_CHAMPS.length && [8, 10, 12, 14].some((i) => Number(b[i]) > 0)) acc.parInconnu = (acc.parInconnu || 0) + 1;\n", ''],
    ['le bénéfice d’un site sans son URSSAF', 'src/App.jsx', 'e.caCouvert - e.cout - e.fraisCouverts - cotis)', 'e.caCouvert - e.cout - e.fraisCouverts)'],
    ['un site sans aucun prix d’achat à 0 € au lieu de « — »', 'src/App.jsx', 'const net = e && P.nCout > 0 && !(e.fraisInconnus > 0)', 'const net = e && !(e.fraisInconnus > 0)'],
    ['frais eBay pas lus comptés à 0', 'src/App.jsx', 'const net = e && P.nCout > 0 && !(e.fraisInconnus > 0) && cotis != null', 'const net = e && P.nCout > 0 && cotis != null'],
    ['une seule plateforme montrée (le total écrit deux fois)', 'src/natif/ecrans/ArgentParSite.jsx', 'if (L.length < 2) return [];', 'if (L.length < 1) return [];'],
    ['la porte de la saisie retirée', 'src/natif/ecrans/ArgentParSite.jsx', "const porte = manque > 0 && R && typeof R.saisirPrix === 'function';", 'const porte = false;'],
    ['Année ne reçoit pas les sites', 'src/ecrans/Compta.jsx', "fraisInconnus: BA.fraisInconnus || 0, parSite: BA.parSite || [],", 'fraisInconnus: BA.fraisInconnus || 0, parSite: [],'],
    ['Mois ne reçoit pas les sites', 'src/ecrans/Compta.jsx', "fraisInconnus: Bn.fraisInconnus || 0, parSite: Bn.parSite || [],", 'fraisInconnus: Bn.fraisInconnus || 0, parSite: [],'],
    ['publication pas refaite (v: 2 gardé)', 'src/ecrans/Comptabilite.jsx', 'if (!(avant && Number(avant.v) === 3 && ', 'if (!(avant && '],
    ['Leboncoin « — » sans sa raison', 'src/natif/ecrans/ArgentParSite.jsx', "{raisons.map((t) => ' ' + t).join('')}", ''],
    ['Année sans « avant tes dépenses »', 'src/ecrans/Compta.jsx', "avantDepenses: !!(BA && BA.depenses === 'jamais' && isCloudReady()),", ''],
    ['« ≥ » remis devant le reçu du mois', 'src/natif/ecrans/ArgentMois.jsx', "valeur={!lu ? undefined : valeur == null ? null : nb(valeur)} unite=", "valeur={!lu ? undefined : valeur == null ? null : (partiel ? '≥ ' : '') + nb(valeur)} unite="],
    ['le reçu partiel de l’année sans sa couverture', 'src/natif/ecrans/ArgentV4.jsx', "sous={lu && A.recu != null && A.partiel ? <LigneCouverture texte={A.couverture || tr('v4ns.partiel')}/> : ''}", "sous=''"],
    ['Achats partiels sans « prix connu k/n »', 'src/natif/ecrans/ArgentMois.jsx', "    if (R && R.n > 0 && R.nCout > 0 && R.nCout < R.n) lignes[1] = couvrir(", "    if (false) lignes[1] = couvrir("],
    ['la part comptée sur le premier site seulement', 'src/natif/ecrans/ArgentParSite.jsx', 'const total = tous ? L.reduce((t, x) => t + Number(x.ca), 0) : 0;', 'const total = tous ? Number(L[0].ca) : 0;'],
    ['la marge sur toutes les ventes (pas celles au prix connu)', 'src/natif/ecrans/ArgentParSite.jsx', 'const base = x.caCouv != null ? Number(x.caCouv) : null;', 'const base = x.ca != null ? Number(x.ca) : null;'],
    ['une perte remplit le trait', 'src/natif/ecrans/ArgentParSite.jsx', 'const rempli = marge != null && marge > 0 ? Math.min(1, marge) : 0;', 'const rempli = marge != null ? Math.min(1, Math.abs(marge)) : 0;'],
    ['un « ≥ » posé sur le bénéfice des ventes connues', 'src/natif/ecrans/ArgentV4.jsx', "<span className=\"n-v4a-benef\">{principal == null ? '—' : principal}", "<span className=\"n-v4a-benef\">{principal == null ? '—' : '≥ ' + principal}"],
    ['Année : le bénéfice écrit deux fois (sous le reçu)', 'src/natif/ecrans/ArgentV4.jsx', '        sous={lu && A.recu != null && A.partiel ? <LigneCouverture', "        sous={B != null ? tr('v4.benefice', { m: montant(Math.abs(B)) }) : lu && A.recu != null && A.partiel ? <LigneCouverture"],
    ['Par compte : le bénéfice sans son URSSAF', 'src/App.jsx', 'Math.round((r.net - cot) * 100) / 100', 'Math.round(r.net * 100) / 100'],
    ['Par compte : un compte sans prix d’achat à 0 € (partiel présenté comme complet)', 'src/App.jsx', 'const net = r.nCout > 0 && r.net != null && cot != null', 'const net = r.net != null && cot != null'],
    ['Par compte : toutes les ventes Vinted rangées sous un seul compte', 'src/ventesJours.js', "caseCompte(k, 'Vinted|' + String(compte(o) || ''))", "caseCompte(k, 'Vinted|')"],
    ['Par compte : Année ne reçoit pas les comptes', 'src/ecrans/Compta.jsx', 'parCompte: BA.parCompte || null,', 'parCompte: null,'],
    ['Par compte : les groupes sans compte (redisent leur site) montrés', 'src/natif/ecrans/ArgentParSite.jsx', 'R.parCompte.filter((x) => x && x.compte)', 'R.parCompte.filter(Boolean)'],
    ['Par compte : un seul compte montré (redit la rangée Vinted)', 'src/natif/ecrans/ArgentParSite.jsx', '  const L = comptesNommes(R);\n  if (L.length < 2) return [];', '  const L = comptesNommes(R);\n  if (L.length < 1) return [];'],
    ['Par compte : publication pas refaite quand les comptes changent', 'src/ecrans/Comptabilite.jsx', ' && JSON.stringify(avant.comptes || null) === JSON.stringify(pubJ.comptes || null)', ''],
  ];
  process.exit(prouver(__filename, MUT, R) ? 0 : 1);
}

let ok = 0, ko = 0;
const dit = (c, nom, det = '') => { if (c) { ok++; console.log('  ✅ ' + nom); } else { ko++; console.log('  ❌ ' + nom + (det ? ' — ' + det : '')); } };

(async () => {
  const { sourceApp } = require('./_source-app.cjs');
  const APP = sourceApp(R);
  const imp = async (f) => { try { return await import('file://' + path.join(R, f)); } catch (e) { return null; } };
  const VJ = await imp('src/ventesJours.js');
  const ctx = { localeCourante: () => 'fr-FR', tr: (k, v) => (k === 'rvr.semDu' ? 'sem. du ' + (v && v.d) : k), Date, Math, Number, String, Object, Array, JSON, Set, Map, isFinite, parseFloat, isNaN, tauxUrssaf: () => 12.4, console };
  vm.createContext(ctx);
  const NOMS = ['BENEF_CHAMPS', 'beneficeVide', 'ajouterVenteBenefice', 'jourBeneficeEnTableau', 'cumulerBenefice', 'resumeBenefice', 'jourClef', 'beneficeDesJours',
    'ymCourant', 'debutPeriode', 'decalerPeriode', 'MOIS_COMPTA', 'libellePeriodeCa', 'echeancesAbonnement', 'chargeAbonnement', 'comptaChargesMois', 'comptaChargesAnnee',
    'comptaDepensesJour', 'caVintedDuMois', 'caBeneficeDuMois', 'aPayerUrssaf', 'depensesEtat', 'beneficeParSite', 'beneficePeriode'];
  const absents = [];
  for (const n of NOMS) { const t = extraire(APP, n); if (!t) { absents.push(n); continue; } try { vm.runInContext(t.replace(/^const /, 'var ') + `\n;this.${n} = ${n};`, ctx); } catch (e) { absents.push(n + ' (' + e.message + ')'); } }
  dit(!absents.length && VJ && VJ.joursBenefice, 'les règles du bénéfice se lisent (App.jsx, écran Ventes, src/ventesJours.js)', absents.join(', '));
  if (absents.length || !VJ) { console.log(`\n❌ argent-par-site : ${ko} rouge(s)`); process.exit(1); }
  const C = ctx;

  // ── Les ventes inventées (le 10 décembre 2026, midi à Paris) ──────────────
  const MAINTENANT = new Date(2026, 11, 10, 12).getTime();
  const iso = (m, j) => new Date(2026, m, j, 12).toISOString();
  const ts = (m, j) => new Date(2026, m, j, 12).getTime();
  // Vinted : [tx, compte, état, date, €, achat, frais]
  const VINTED = [
    ['v1', 'A', 'completed', iso(11, 2), 100, 40, 2],
    ['v2', 'A', 'completed', iso(11, 3), 60, null, 0],        // prix d'achat pas saisi
    ['v3', 'A', 'cancelled', iso(11, 4), 500, 10, 0],          // annulée : nulle part
    ['v4', 'X', 'completed', iso(11, 5), 999, 1, 0],           // compte EXCLU : nulle part
    ['v5', 'B', 'completed', iso(2, 10), 200, 50, 0],          // mars : l'année seulement
  ].map(([transaction_id, compte, st, date, eur, achat, frais]) => ({ transaction_id, _compte: compte, _st: st, date, _eur: eur, _achat: achat, _frais: frais }));
  // Les autres sites (déjà reliés à leur paire par identité par `ventesAutresBenefice`) — eBay au montant REÇU (`montantRecuEbay`).
  const AUTRES = [
    { id: 'ebay:e1', plateforme: 'eBay', ts: ts(11, 6), eur: 80, achat: 30, frais: 0 },
    { id: 'ebay:e2', plateforme: 'eBay', ts: ts(1, 14), eur: 50, achat: 25, frais: null },     // février, frais eBay pas lus
    { id: 'lbc:l1', plateforme: 'Leboncoin', ts: ts(11, 8), eur: 40, achat: null, frais: 0 },   // aucun prix d'achat
    { id: 'vc:c1', plateforme: 'Vestiaire', ts: ts(11, 9), eur: 70, achat: 90, frais: 0 },      // vendue à perte
  ];
  const publier = (vinted, autres) => VJ.joursBenefice({ vinted, autres, autresEnCours: [], horsTotaux: (o) => o._compte === 'X', statut: (o) => o._st,
    montant: (o) => o._eur, achat: (o) => o._achat, frais: (o) => o._frais, ajouter: C.ajouterVenteBenefice, vide: C.beneficeVide, enTableau: C.jourBeneficeEnTableau, compte: (o) => o._compte, maintenant: MAINTENANT });
  const pub = publier(VINTED, AUTRES);
  const J = JSON.parse(JSON.stringify(pub.jours));   // relue comme du JSON (la ligne `main`)
  const CPT = JSON.parse(JSON.stringify(pub.comptes || null));
  const periode = (p, jours = J, urssaf = true, comptes = CPT) => C.beneficePeriode({ jours, comptes, compta: {}, ligneUrssaf: { mois: [] }, taux: 12.4, periode: p, maintenant: MAINTENANT, toutes: true, urssaf });
  const site = (B, s) => (B.parSite || []).find((x) => x.site === s) || null;
  const c = (x) => (x == null ? null : Math.round(x * 100));

  // ── La publication ────────────────────────────────────────────────────────
  dit(J['2026-12-02'] && J['2026-12-02'].length === 16, 'un jour Vinted seul garde ses 16 champs (la ligne `main` ne grossit pas)', J['2026-12-02'] && J['2026-12-02'].length);
  dit(J['2026-12-06'] && J['2026-12-06'].length === C.BENEF_CHAMPS.length, 'un jour avec une vente eBay porte ses euros par site', J['2026-12-06'] && J['2026-12-06'].length);
  dit(!J['2026-12-04'] && !J['2026-12-05'], 'la vente annulée et celle du compte exclu ne sont dans aucun jour');

  // ── Le mois ──────────────────────────────────────────────────────────────
  const M = periode('mois');
  const sitesM = (M.parSite || []).map((x) => x.site).join(',');
  dit(sitesM === 'Vinted,Leboncoin,eBay,Vestiaire', 'Mois : les quatre sites, dans l’ordre fixe', sitesM);
  dit(c(M.ca) === 35000, 'Mois : « Ventes » = 350 € (annulée et compte exclu hors)', M.ca);
  const sommeCa = (B) => (B.parSite || []).reduce((t, x) => t + (x.ca == null ? NaN : c(x.ca)), 0);
  dit(sommeCa(M) === c(M.ca), 'Mois : la somme des sites = « Ventes » (rien de perdu, rien de compté deux fois)', `${sommeCa(M)} ≠ ${c(M.ca)}`);
  const vM = site(M, 'Vinted'), eM = site(M, 'eBay'), lM = site(M, 'Leboncoin'), cM = site(M, 'Vestiaire');
  dit(vM && c(vM.ca) === 16000 && vM.n === 2 && vM.nCout === 1 && vM.complet === false, 'Mois · Vinted : 160 €, 1 sur 2 au prix connu', JSON.stringify(vM));
  dit(vM && c(vM.net) === 4560, 'Mois · Vinted : bénéfice des ventes connues 45,60 € (100 − 40 − 2 − 12,40 d’URSSAF)', vM && vM.net);
  dit(eM && c(eM.ca) === 8000 && c(eM.net) === 4008 && eM.complet, 'Mois · eBay : 80 € reçus, bénéfice 40,08 €', JSON.stringify(eM));
  dit(lM && c(lM.ca) === 4000 && lM.net === null, 'Mois · Leboncoin : 40 €, bénéfice « — » (aucun prix d’achat, jamais 0)', JSON.stringify(lM));
  dit(cM && c(cM.net) === -2868, 'Mois · Vestiaire : bénéfice négatif réel −28,68 € (vendue à perte)', JSON.stringify(cM));
  const MsansU = periode('mois', J, false);
  dit(c(site(MsansU, 'Vinted').net) === 5800, 'statut sans URSSAF : le bénéfice d’un site n’en retire aucune', site(MsansU, 'Vinted').net);

  // ── L'année ──────────────────────────────────────────────────────────────
  const A = periode('annee');
  dit(c(A.ca) === 60000 && sommeCa(A) === c(A.ca), 'Année : « Ventes » = 600 € = la somme des sites', `${A.ca} / ${sommeCa(A)}`);
  const vA = site(A, 'Vinted'), eA = site(A, 'eBay');
  dit(vA && c(vA.ca) === 36000 && c(vA.net) === 17080 && vA.nCout === 2 && vA.n === 3, 'Année · Vinted : 360 €, bénéfice 170,80 € sur 2 des 3', JSON.stringify(vA));
  dit(eA && c(eA.ca) === 13000 && eA.net === null, 'Année · eBay : 130 €, bénéfice « — » (frais eBay pas lus d’une commande)', JSON.stringify(eA));

  // ── Une publication d'AVANT (16 champs) qui porte une vente Leboncoin ──────
  const Javant = { ...J, '2026-12-08': J['2026-12-08'].slice(0, 16) };
  const Mav = periode('mois', Javant);
  dit(Mav.parEur === false && (Mav.parSite || []).every((x) => x.ca === null && x.net === null), 'jour publié avant : les sites se taisent (« — »), rien rangé chez Vinted',
    JSON.stringify((Mav.parSite || []).map((x) => [x.site, x.ca])));
  dit(c(Mav.ca) === 35000 && Mav.parSite.length === 4, 'jour publié avant : le total et les comptes de ventes restent justes');

  // ── Une seule plateforme ─────────────────────────────────────────────────
  const Jun = JSON.parse(JSON.stringify(publier(VINTED, []).jours));
  const Mun = periode('mois', Jun);
  dit((Mun.parSite || []).length === 1, 'une seule plateforme : un seul site dans la règle', (Mun.parSite || []).length);

  // ── L'écran : les rangées (`lignesParSite`, rendues par React) ─────────────
  let lignesParSite = null, rendre = null, raisonsPasSu = null, ParSite = null;
  try {
    const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
    let src = fs.readFileSync(path.join(R, 'src/natif/ecrans/ArgentParSite.jsx'), 'utf8');
    src = src.replace(/^import .*$/gm, '');
    const fr = { ...(await import('file://' + path.join(R, 'src/i18n/langues/fr/ongletsV3.js'))).default, ...(await import('file://' + path.join(R, 'src/i18n/langues/fr/argentParSite.js'))).default };   // (10 déc. après-midi) + « N ventes » (v4.ventes)
    const out = esbuild.transformSync(src, { loader: 'jsx', format: 'cjs' }).code;
    const React = require(path.join(R, 'node_modules', 'react'));
    const tr = (k, v = {}) => String(fr[k] == null ? k : typeof fr[k] === 'object' ? fr[k][Number(v.n) === 1 ? 'one' : 'other'] : fr[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] == null ? '' : String(v[x])));
    const mod = { exports: {} };
    new Function('module', 'exports', 'React', 'tr', 'Lab', 'ListeChiffres', 'Pourquoi', 'LogoSite', out)(mod, mod.exports, React, tr, () => null, () => null, (p) => React.createElement('div', null, p.children), () => null);
    ParSite = mod.exports.default;
    lignesParSite = mod.exports.lignesParSite; raisonsPasSu = mod.exports.raisonsPasSu;
    const RDS = require(path.join(R, 'node_modules', 'react-dom', 'server'));
    rendre = (el) => RDS.renderToStaticMarkup(el).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  } catch (e) { dit(false, 'src/natif/ecrans/ArgentParSite.jsx se charge', e.message); }
  if (lignesParSite) {
    const eur = (x) => x.toFixed(2).replace('.', ',') + ' €';
    const saisir = () => {};
    const L = lignesParSite({ parSite: M.parSite, parEur: M.parEur, saisirPrix: saisir }, eur);
    const t = Object.fromEntries(L.map((l) => [l.cle, { texte: rendre(l.valeur), clic: l.onClick }]));
    dit(L.length === 4, 'écran : quatre rangées', L.length);
    dit(t.Vinted && t.Vinted.texte === 'Vinted 46 % 160,00 € 2 ventes · bénéfice 45,60 € · marge 46 % prix connu 1/2', 'écran · Vinted : part 46 %, 160 €, bénéfice 45,60 €, marge sur les ventes au prix connu (45,60 ÷ 100), « prix connu 1/2 » — jamais « ≥ »', t.Vinted && t.Vinted.texte);
    dit(t.Vinted && t.Vinted.clic === saisir, 'écran · Vinted : la rangée ouvre la saisie des prix (le chiffre faux est la porte)');
    dit(t.eBay && t.eBay.texte === 'eBay 23 % 80,00 € 1 vente · bénéfice 40,08 € · marge 50 %' && !t.eBay.clic, 'écran · eBay : complet, sans couverture, pas une porte', t.eBay && t.eBay.texte);
    dit(t.Leboncoin && t.Leboncoin.texte === 'Leboncoin 11 % 40,00 € 1 vente · bénéfice — prix connu 0/1' && t.Leboncoin.clic === saisir, 'écran · Leboncoin : « bénéfice — » (jamais 0), sa couverture, porte de la saisie', t.Leboncoin && t.Leboncoin.texte);
    dit(t.Vestiaire && t.Vestiaire.texte === 'Vestiaire 20 % 70,00 € 1 vente · perte 28,68 €', 'écran · Vestiaire : la perte écrite en mots', t.Vestiaire && t.Vestiaire.texte);
    // Le visuel : les parts font 100 %, le trait de marge = la marge (bornée à 100 %), une perte ne remplit rien.
    const sp = L.reduce((x, l) => x + Number(l.part), 0);
    dit(Math.abs(sp - 1) < 1e-9 && L.map((l) => Math.round(l.part * 1000)).join(',') === '457,114,229,200', 'visuel · les parts de la barre empilée = ventes ÷ total (350 €), 100 % en tout', L.map((l) => l.part).join(','));
    const rp = Object.fromEntries(L.map((l) => [l.cle, l.rempli]));
    dit(Math.abs(rp.Vinted - 0.456) < 1e-9 && Math.abs(rp.eBay - 0.501) < 1e-9 && rp.Vestiaire === 0 && rp.Leboncoin === 0, 'visuel · le trait de marge : 45,6 % Vinted, 50,1 % eBay, rien pour une perte ni pour « — »', JSON.stringify(rp));
    dit(L.map((l) => l.rang).join(',') === '1,2,3,4', 'visuel · le gris suit le SITE (ordre fixe), jamais son rang de vente', L.map((l) => l.rang).join(','));
    const Lav = lignesParSite({ parSite: Mav.parSite, parEur: false }, eur);
    dit(Lav.length === 4 && Lav.every((l) => /^\S+ — \d+ ventes? · bénéfice —( prix connu \d\/\d)?$/.test(rendre(l.valeur)) && l.part == null), 'écran · publication d’avant : « — » partout', Lav.map((l) => rendre(l.valeur)).join(' | '));
    dit(lignesParSite({ parSite: Mun.parSite }, eur).length === 0, 'écran · une seule plateforme : aucune rangée (ses chiffres seraient ceux de « Ventes »)');
    // « bénéfice — » dit POURQUOI sous « Pourquoi ? » (la même source que la rangée), site par site.
    const rM = raisonsPasSu ? raisonsPasSu({ parSite: M.parSite }) : [];
    dit(rM.length === 1 && /^Leboncoin : bénéfice — \(aucun prix d’achat connu/.test(rM[0]), 'Pourquoi · Mois : Leboncoin « — » parce qu’aucun prix d’achat n’est connu', rM.join(' | '));
    const rA = raisonsPasSu ? raisonsPasSu({ parSite: A.parSite }) : [];
    dit(rA.some((x) => /^eBay : bénéfice — \(frais de vente pas encore récupérés\)/.test(x)), 'Pourquoi · Année : eBay « — » parce que des frais ne sont pas lus', rA.join(' | '));
    const rAv = raisonsPasSu ? raisonsPasSu({ parSite: Mav.parSite }) : [];
    dit(rAv.length > 0 && rAv.every((x) => /montants par site pas encore calculés|aucun prix/.test(x)), 'Pourquoi · publication d’avant : « pas encore calculés » (jamais « frais »)', rAv.join(' | '));
    const React = require(path.join(R, 'node_modules', 'react'));
    const pq = ParSite ? rendre(React.createElement(ParSite, { R: { parSite: M.parSite, parEur: true }, montant: eur })) : '';
    dit(/Leboncoin : bénéfice — \(aucun prix d’achat connu/.test(pq), '« Pourquoi ? » rendu dit la raison du « — » de Leboncoin', pq.slice(-160));
    const gros = lignesParSite({ parSite: [{ site: 'Vinted', n: 900, nCout: 900, ca: 123456.7, net: 45678.9, complet: true }, { site: 'eBay', n: 1, nCout: 0, ca: 0.5, net: null, complet: false }] }, (x) => Math.round(x).toLocaleString('fr-FR') + ' €');
    dit(gros.length === 2 && !/(^|\s)(100|0) %/.test(rendre(gros[0].valeur) + ' ' + rendre(gros[1].valeur)) && /99,9\s%/.test(rendre(gros[0].valeur)), 'visuel · une part presque totale ou minuscule ne s’écrit ni « 100 % » ni « 0 % »', rendre(gros[0].valeur) + ' | ' + rendre(gros[1].valeur));
    dit(gros.length === 2 && /123\s457 €/.test(rendre(gros[0].valeur)), 'écran · six chiffres : le montant entier, jamais coupé par la règle', rendre(gros[0].valeur));
  }


  // ── Par compte (11 déc.) ─────────────────────────────────────────────────
  {
    const cpt = (B, k) => (B.parCompte || []).find((x) => x.cle === k) || null;
    const cles = (B) => (B.parCompte || []).map((x) => x.cle).sort().join(',');
    dit(cles(M) === 'Leboncoin|,Vestiaire|,Vinted|A,eBay|', 'Par compte · Mois : le compte A et un groupe par autre site ; compte exclu X nulle part', cles(M));
    const sc = (B) => (B.parCompte || []).reduce((t, x) => t + c(x.ca), 0);
    dit(sc(M) === c(M.ca) && sc(A) === c(A.ca), 'Par compte : la somme des comptes = « Ventes » (Mois et Année)', `${sc(M)}/${c(M.ca)} · ${sc(A)}/${c(A.ca)}`);
    const aM = cpt(M, 'Vinted|A');
    dit(aM && c(aM.ca) === c(vM.ca) && c(aM.net) === c(vM.net) && aM.nCout === 1 && aM.n === 2, 'Par compte · Mois : A = la rangée Vinted (un seul compte ce mois-ci), même bénéfice, même couverture', JSON.stringify(aM));
    const aA = cpt(A, 'Vinted|A'), bA = cpt(A, 'Vinted|B');
    dit(aA && bA && c(aA.ca) + c(bA.ca) === c(vA.ca) && c(aA.net) + c(bA.net) === c(vA.net) && c(bA.net) === 12520, 'Par compte · Année : A + B = la rangée Vinted (ventes ET bénéfice) ; B = 200 − 50 − 24,80 d’URSSAF', `${JSON.stringify(aA)} ${JSON.stringify(bA)}`);
    dit(cpt(M, 'Leboncoin|') && cpt(M, 'Leboncoin|').net === null, 'Par compte : sans aucun prix d’achat ⇒ « — » (jamais 0, jamais complet)', JSON.stringify(cpt(M, 'Leboncoin|')));
    dit(cpt(A, 'eBay|') && cpt(A, 'eBay|').net === null, 'Par compte : des frais pas lus ⇒ « — »', JSON.stringify(cpt(A, 'eBay|')));
    const sansC = periode('mois', J, true, null);
    dit(sansC.parCompte === null, 'Par compte : une publication d’avant (sans `comptes`) ⇒ rien (jamais une répartition devinée)', JSON.stringify(sansC.parCompte));
    dit(C.beneficePeriode({ jours: J, comptes: CPT, compta: {}, ligneUrssaf: { mois: [] }, taux: 12.4, periode: 'semaine', maintenant: MAINTENANT, toutes: true }).parCompte === null, 'Par compte : à la semaine ⇒ rien (la case est au mois)');
    if (lignesParSite) {
      const eur = (x) => x.toFixed(2).replace('.', ',') + ' €';
      let mod = null;
      try { mod = await (async () => { const esbuild = require(path.join(R, 'node_modules', 'esbuild')); const React = require(path.join(R, 'node_modules', 'react'));
        let src = fs.readFileSync(path.join(R, 'src/natif/ecrans/ArgentParSite.jsx'), 'utf8').replace(/^import .*$/gm, '');
        const fr = { ...(await import('file://' + path.join(R, 'src/i18n/langues/fr/ongletsV3.js'))).default, ...(await import('file://' + path.join(R, 'src/i18n/langues/fr/argentParSite.js'))).default };
        const tr = (k, v = {}) => String(fr[k] == null ? k : typeof fr[k] === 'object' ? fr[k][Number(v.n) === 1 ? 'one' : 'other'] : fr[k]).replace(/\{(\w+)\}/g, (_, x) => (v[x] == null ? '' : String(v[x])));
        const m = { exports: {} }; new Function('module', 'exports', 'React', 'tr', 'Lab', 'ListeChiffres', 'Pourquoi', 'LogoSite', esbuild.transformSync(src, { loader: 'jsx', format: 'cjs' }).code)(m, m.exports, React, tr, () => null, () => null, (p) => React.createElement('div', null, p.children), () => null); return m.exports; })(); } catch (e) { dit(false, 'lignesParCompte se charge', e.message); }
      if (mod && mod.lignesParCompte) {
        dit(mod.lignesParCompte({ parCompte: M.parCompte }, eur).length === 0, 'écran · Par compte · Mois : un seul compte nommé ⇒ rien (il redirait la rangée Vinted ; les groupes sans compte restent dans « Par site »)');
        const LA = mod.lignesParCompte({ parCompte: A.parCompte, saisirPrix: () => {} }, eur);
        const txt = LA.map((l) => rendre(l.valeur));
        dit(LA.map((l) => l.cle).join(',') === 'Vinted|B,Vinted|A' && txt[0] === 'B 56 % 200,00 € 1 vente · bénéfice 125,20 € · marge 63 %' && /^A 44 % 160,00 € 2 ventes · bénéfice 45,60 € · marge 46 % prix connu 1\/2$/.test(txt[1]), 'écran · Par compte · Année : B puis A, part, bénéfice, marge, « prix connu 1/2 » (jamais « ≥ »)', txt.join(' | '));
        dit(LA[1] && typeof LA[1].onClick === 'function' && !LA[0].onClick, 'écran · Par compte : un compte aux prix manquants est la porte de la saisie');
      }
    }
  }
  // ── Le code : qui passe quoi (commentaires retirés) ───────────────────────
  const lire = (f) => { try { return sansCommentaires(fs.readFileSync(path.join(R, f), 'utf8')); } catch (_) { return ''; } };
  const COMPTA = lire('src/ecrans/Compta.jsx'), VENTES = lire('src/ecrans/Comptabilite.jsx'), V4 = lire('src/natif/ecrans/ArgentV4.jsx'), MOIS = lire('src/natif/ecrans/ArgentMois.jsx');
  dit(/fraisInconnus: Bn\.fraisInconnus \|\| 0, parSite: Bn\.parSite \|\| \[\]/.test(COMPTA), 'Mois reçoit les sites de SA règle (`Bn.parSite`)');
  dit(/fraisInconnus: BA\.fraisInconnus \|\| 0, parSite: BA\.parSite \|\| \[\]/.test(COMPTA), 'Année reçoit les sites de SA règle (`BA.parSite`)');
  dit(/parSite: BA\.parSite \|\| \[\], parCompte: BA\.parCompte \|\| null/.test(COMPTA) && /parSite: Bn\.parSite \|\| \[\], parCompte: Bn\.parCompte \|\| null/.test(COMPTA), 'Mois et Année reçoivent les comptes de LEUR règle (`parCompte`)');
  dit(/JSON\.stringify\(avant\.comptes \|\| null\) === JSON\.stringify\(pubJ\.comptes \|\| null\)/.test(VENTES) && /comptes: pubJ\.comptes,/.test(VENTES), 'la publication se refait quand les comptes changent (et les porte)');
  dit(/Number\(avant\.v\) === 4/.test(VENTES) && /save\('vrm_benefice_jours', \{ v: 4,/.test(VENTES), 'la publication passe en v: 4 et se refait une fois (les euros par site, puis `versees` au 14 déc.)');
  const anneeV4 = (V4.match(/export function AnneeV4[\s\S]*?\n}\n/) || [''])[0];
  dit(anneeV4 && !/tr\('v4\.benefice'/.test(anneeV4), 'Année : le bénéfice n’est plus écrit deux fois (sous le reçu ET dans la liste)');
  // (10 déc. après-midi) « Par site » vient avec la vue d'Argent (chargé à part, il arrivait après et poussait « Ce qui sort ») :
  // il reste hors du démarrage tant que la vue d'Argent l'est (App.jsx n'importe ni l'un ni l'autre en statique).
  const APP_SRC = fs.readFileSync(path.join(R, 'src/App.jsx'), 'utf8');
  dit(/^import ParSiteMorceau from '\.\/ArgentParSite\.jsx'/m.test(V4) && !/^import[^\n]*(ArgentParSite|ArgentV4)\.jsx/m.test(APP_SRC), '« Par site » vient avec la vue d’Argent, rien au démarrage (App.jsx n’importe ni l’un ni l’autre)');
  const valB = (V4.match(/export const valeurBenefice[\s\S]*?\n(?=export )/) || [''])[0];
  dit(valB && !/≥|journee\.moins|auMoins/.test(valB) && /data-arg-prix-ligne/.test(valB) && /netAvantDepenses/.test(valB), 'la rangée Bénéfice : montant, puis « N prix manquants » et « avant tes dépenses » chacun sur sa ligne, jamais « ≥ » ajouté');
  dit(/valeurBenefice\(/.test(anneeV4) && /valeurBenefice\(/.test(MOIS), 'Mois et Année : la MÊME rangée Bénéfice (`valeurBenefice`)');
  dit(/avantDepenses: !!\(BA && BA\.depenses === 'jamais'/.test(COMPTA) && /A\.avantDepenses/.test(anneeV4), 'Année dit « avant tes dépenses » comme Mois (même condition)');
  // (10 déc., décision de Julien : « fais pas le inférieur ou égal ») AUCUN « ≥ » sur Argent — et la couverture TOUJOURS dite à la place.
  const VIS = lire('src/natif/ecrans/ArgentVisuel.jsx'), PS = lire('src/natif/ecrans/ArgentParSite.jsx');
  const avecGe = [['ArgentMois.jsx', MOIS], ['ArgentV4.jsx', V4], ['ArgentVisuel.jsx', VIS], ['ArgentParSite.jsx', PS]].filter(([, t]) => /≥/.test(t)).map(([f]) => f);
  dit(avecGe.length === 0, 'Argent n’écrit plus jamais « ≥ » (Mois, Année, Déclarer, seuils, objectif, par site)', avecGe.join(', '));
  dit(/sous=\{lu && valeur != null && partiel \? <LigneCouverture texte=\{couvertureRecu \|\| tr\('v4ns\.partiel'\)\}/.test(MOIS), 'Mois : un reçu partiel dit sa couverture sous le grand chiffre (la note de SA règle)');
  dit(/A\.partiel \? <LigneCouverture texte=\{A\.couverture \|\| tr\('v4ns\.partiel'\)\}/.test(V4) && /couverture: partiel \? \[/.test(COMPTA), 'Année : un reçu partiel dit sa couverture (ventes à dater, mois pas lus)');
  dit([MOIS, anneeV4].every((t) => /R\.nCout < R\.n\) lignes\[1\] = couvrir\(lignes\[1\], tr\('v4ns\.prixConnus'/.test(t) && /lignes\[2\] = couvrir\(lignes\[2\], tr\('v4ns\.fraisPasLus'/.test(t)), 'Mois et Année : Achats et Frais partiels disent « prix connu k/n », « N frais pas lus » (Achats ouvre la saisie)');
  // (24 déc., train app 7) Déclarer est le GUIDE en cinq étapes (urssaf-accompagne, src/natif/ecrans/DeclarerGuide.jsx) : le CA
  // partiel dit sa couverture sous le montant, le manque nommé à l'étape 2.
  { const G = lire('src/natif/ecrans/DeclarerGuide.jsx');
    dit(/D\.partiel \? <LigneCouverture/.test(V4) || (/D\.couverture \? <p className="n-dg-couv" data-arg-couverture=\{D\.couverture\}/.test(G) && /const couverture = ca != null && P\.partiel \?/.test(COMPTA)), 'Déclarer : un CA partiel dit sa couverture (ventes à dater)'); }
  dit(/o\.partiel \? <span data-arg-couverture/.test(VIS), 'Objectif : un pourcentage partiel dit « une partie pas encore lue »');
  dit(!/encaiss/i.test(fs.readFileSync(path.join(R, 'src/i18n/langues/fr/argentParSite.js'), 'utf8')), 'jamais « encaissé »');

  console.log(ko ? `\n❌ argent-par-site : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ argent-par-site : ${ok} vert(s), 0 rouge(s)`);
  process.exit(ko ? 1 : 0);
})();
