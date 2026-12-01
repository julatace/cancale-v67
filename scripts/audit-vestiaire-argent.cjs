// ⚠️⚠️ L'ARGENT D'UNE VENTE VESTIAIRE — UNE RÈGLE POUR LE REÇU, L'ARGENT À VENIR ET LE BÉNÉFICE (1er déc. 2026)
//
// Julien : « Vestiaire Collective, il faut que ce soit parfait, nickel : vrais bénéfices, total des ventes, argent à
// venir ». Mesuré sur SA base (1er déc., lecture seule, formes seulement) : une vente Vestiaire porte le mot de la liste
// « Mes ventes » (`etat` : IN_PROGRESS · CANCELLED · COMPLETED) ET la frise du vendeur (`etapesVc.sellerPayment` :
// upcoming · done), lues par deux pages différentes ; la frise écrit ses dates EN TOUTES LETTRES (« 23 novembre 2026 »,
// `contents/timeline/seller`, `header.date` et `steps.*.displayDate`).
//
// Deux trous trouvés sur le code d'avant :
//   T1  une vente payée selon la FRISE (sellerPayment « done ») mais dont la liste n'avait pas été relue (mot encore
//       IN_PROGRESS) sortait de « l'argent à venir » (qui lit la frise) SANS entrer dans le reçu ni dans « à dater », et
//       restait « en cours » dans le bénéfice : de l'argent qui disparaissait des totaux (§5 « total partiel »).
//   T2  une date de versement écrite comme Vestiaire l'écrit (« 23 novembre 2026 ») n'était pas lue (`Date.parse`) :
//       la vente restait « à dater » pour toujours, même une fois la date captée.
//
// Ce contrôle EXÉCUTE les vraies règles : api/_lib/vestiaire-regle.js (le propriétaire), api/_lib/ventes-regle.js (le
// miroir d'App.jsx, jugé identique au jeton près par audit-bilan-semaine.cjs), src/argentAVenir.js (avec les règles que
// l'app lui passe, `REGLES_A_VENIR`), et `ventesAutresBenefice` extrait tel quel du code de l'app. Aucune donnée
// réelle : ventes INVENTÉES, à la forme mesurée.
//
//   node scripts/audit-vestiaire-argent.cjs            → le contrôle
//   node scripts/audit-vestiaire-argent.cjs --prouve   → chaque règle réaffaiblie dans une copie : rouge exigé (§6.1)
'use strict';
const path = require('path');
const vm = require('vm');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const { prouver, extraire } = require('./_mutations-gardien.cjs');

if (process.argv.includes('--prouve')) {
  const MUT = [
    ['« versée » par le mot de la liste seulement', 'api/_lib/vestiaire-regle.js',
      "  || String((objet(v.etapesVc) || {}).sellerPayment || '').trim().toLowerCase() === 'done' || dateVersementVc(v) > 0);", '  || dateVersementVc(v) > 0);'],
    ['date écrite en toutes lettres plus lue', 'api/_lib/vestiaire-regle.js',
      'export const dateVersementVc = (v) => dateEcriteVc(v && v.verseLe);', "export const dateVersementVc = (v) => { const t = Date.parse((v && v.verseLe) || ''); return Number.isFinite(t) && t > 0 ? t : 0; };"],
    ['« jui 2026 » lu comme une date', 'api/_lib/vestiaire-regle.js',
      "  if (!/^\\d{4}-\\d{2}-\\d{2}/.test(brut)) return 0;", ''],
    ['reçu : « à dater » par le mot seulement (miroir de l’app)', 'api/_lib/ventes-regle.js',
      'if (!t) { if (vcArgentVerse(v)) {', "if (!t) { if (['versee', 'terminee'].includes(etapeMotVc(v))) {"],
    ['bénéfice finalisé par le mot seulement', 'src/ecrans/Comptabilite.jsx',
      "if (!v || !v.id || vcVenteAnnulee(v) || !vcArgentVerse(v) || vus.has('vestiaire:' + v.id)) continue;", "if (!v || !v.id || vcVenteAnnulee(v) || !['versee', 'terminee'].includes(etapeMotVc(v)) || vus.has('vestiaire:' + v.id)) continue;"],
    ['bénéfice en cours garde une vente versée', 'src/ecrans/Comptabilite.jsx',
      "if (!v || !v.id || vcVenteAnnulee(v) || vcArgentVerse(v) || vus.has('vestiaire:' + v.id)) continue;", "if (!v || !v.id || vcVenteAnnulee(v) || ['versee', 'terminee'].includes(etapeMotVc(v)) || vus.has('vestiaire:' + v.id)) continue;"],
    ['résumé : finalisée par le mot seulement', 'src/resumeVentesVc.js', '    if (vcArgentVerse(v)) {', "    if (['COMPLETED'].includes(String(v.etat))) {"],
    ['résumé : bénéfice sans achat compté 0', 'src/resumeVentesVc.js', 'if (cVerse != null && a != null && Number.isFinite(Number(a)))', 'if (cVerse != null)'],
    ['annulée comptée versée', 'api/_lib/vestiaire-regle.js',
      'export const vcArgentVerse = (v) => !!v && !vcVenteAnnulee(v) && (', 'export const vcArgentVerse = (v) => !!v && ('],
  ];
  process.exit(prouver(__filename, MUT, R) ? 0 : 1);
}

let rouges = 0;
const dit = (ok, quoi, detail = '') => { console.log(`${ok ? '✅' : '❌'} ${quoi}${!ok && detail ? ` — ${detail}` : ''}`); if (!ok) rouges++; };

(async () => {
  const imp = async (f) => { try { return await import('file://' + path.join(R, f)); } catch (e) { dit(false, `${f} se charge`, e.message); return null; } };
  const VCm = await imp('api/_lib/vestiaire-regle.js'); const VC = VCm ? { ...VCm } : null;
  const VR = await imp('api/_lib/ventes-regle.js');
  const AV = await imp('src/argentAVenir.js');
  if (!VC || !VR || !AV) { console.log(`\n${rouges} rouge(s)`); process.exit(1); }
  // Un banc ne meurt pas, il rapporte (§6.4) : sur un code sans ces règles, on juge par ce qui existe.
  if (typeof VC.dateEcriteVc !== 'function') { dit(false, 'dateEcriteVc existe (la date écrite par Vestiaire)'); VC.dateEcriteVc = (t) => VC.dateVersementVc({ verseLe: t }); }
  if (typeof VC.vcArgentVerse !== 'function') { dit(false, 'vcArgentVerse existe (« versée » : liste OU frise)'); VC.vcArgentVerse = (v) => !VC.vcVenteAnnulee(v) && ['versee', 'terminee'].includes(VC.etapeMotVc(v)); }

  // ── Les ventes, à la forme MESURÉE de `vc_ventes.ventes` (valeurs inventées) ──
  const eur = (valeur, cle) => ({ cle, devise: 'EUR', valeur });
  const base = (id, o) => ({ productId: id, compte: '900001', titre: 'Article ' + id, date: '2026-11-03T10:00:00+01:00', dateDe: 'ventes',
    prixVente: eur(200, 'sellerPrice'), montant: eur(170, 'sellerEarning'), sources: ['ventes'], aExpedier: false, ...o });
  const brut = {
    // A : finalisée, versée, date de versement ÉCRITE comme Vestiaire l'écrit
    a1: base('a1', { etat: 'COMPLETED', statutVc: 'paymentComplete', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'done', sellerPayment: 'done' }, verseLe: '12 novembre 2026' }),
    // A2 : la même, date ISO
    a2: base('a2', { etat: 'COMPLETED', etapesVc: { sellerPayment: 'done' }, verseLe: '2026-11-14', montant: eur(80, 'sellerEarning'), prixVente: eur(100, 'sellerPrice') }),
    // B : la FRISE dit payée, la liste dit encore IN_PROGRESS, pas de date de versement
    b1: base('b1', { etat: 'IN_PROGRESS', statutVc: 'paymentComplete', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'done', sellerPayment: 'done' }, paiementEstime: '20 novembre 2026', montant: eur(60, 'sellerEarning'), prixVente: eur(75, 'sellerPrice') }),
    // C : en cours, paiement à venir, estimé
    c1: base('c1', { etat: 'IN_PROGRESS', statutVc: 'conformityInProgress', etapesVc: { sellerSale: 'done', sellerShipment: 'done', sellerDelivery: 'done', sellerConformity: 'ongoing', sellerPayment: 'upcoming' }, paiementEstime: '5 décembre 2026', montant: eur(120, 'sellerEarning'), prixVente: eur(150, 'sellerPrice') }),
    // D : annulée (mesuré : CANCELLED, sellerShipment « cancelled »)
    d1: base('d1', { etat: 'CANCELLED', statutVc: 'shipmentComplete', etapesVc: { sellerSale: 'done', sellerShipment: 'cancelled' }, paiementEstime: '30 novembre 2026', montant: eur(999, 'sellerEarning'), prixVente: eur(1200, 'sellerPrice') }),
    // D2 : remboursée APRÈS le paiement (mot « REFUNDED », frise « paiement fait ») ⇒ annulée, jamais de l'argent
    d2: base('d2', { etat: 'REFUNDED', etapesVc: { sellerSale: 'done', sellerPayment: 'done' }, verseLe: '10 novembre 2026', montant: eur(500, 'sellerEarning'), prixVente: eur(600, 'sellerPrice') }),
    // E : finalisée, versée, date « jui 2026 » (ambiguë) ⇒ à dater, jamais le 1er janvier
    e1: base('e1', { etat: 'COMPLETED', etapesVc: { sellerPayment: 'done' }, verseLe: 'jui 2026', montant: eur(40, 'sellerEarning'), prixVente: eur(50, 'sellerPrice') }),
  };
  const ventes = VC.ventesVcDe({ ventes: brut, liens: { a1: '11', a2: '12', b1: '13', c1: '14', d1: '15', e1: '16', d2: '17' } });
  dit(Array.isArray(ventes) && ventes.length === 7, 'les 7 ventes rangées (ventesVcDe)');

  console.log('\n── 1. Les dates de versement, telles que Vestiaire les écrit');
  const jour = (t) => (t ? new Date(t).toISOString().slice(0, 10) : '');
  dit(jour(VC.dateEcriteVc('12 novembre 2026')) === '2026-11-12', '« 12 novembre 2026 » ⇒ 12/11/2026', jour(VC.dateEcriteVc('12 novembre 2026')));
  dit(jour(VC.dateEcriteVc('1er déc. 2026')) === '2026-12-01', '« 1er déc. 2026 » ⇒ 01/12/2026');
  dit(jour(VC.dateEcriteVc('5 Décembre 2026')) === '2026-12-05', '« 5 Décembre 2026 » ⇒ 05/12/2026');
  dit(jour(VC.dateEcriteVc('2026-11-14')) === '2026-11-14', 'ISO lu comme avant');
  dit(VC.dateEcriteVc('jui 2026') === 0 && VC.dateEcriteVc('3 jui 2026') === 0, '« jui » (juin ou juillet) ⇒ pas su');
  dit(VC.dateEcriteVc('31 novembre 2026') === 0, '« 31 novembre » ⇒ pas su');
  dit(VC.dateEcriteVc('') === 0 && VC.dateEcriteVc(null) === 0 && VC.dateEcriteVc('bientôt') === 0, 'vide / mot ⇒ pas su');

  console.log('\n── 2. « Versée » : la liste OU la frise, jamais une annulée');
  const par = Object.fromEntries(ventes.map((v) => [v.id, v]));
  dit(VC.vcArgentVerse(par.a1) && VC.vcArgentVerse(par.a2), 'finalisées (COMPLETED) ⇒ versées');
  dit(VC.vcArgentVerse(par.b1), 'frise « paiement fait », liste pas relue ⇒ versée');
  dit(!VC.vcArgentVerse(par.c1), 'paiement à venir ⇒ pas versée');
  dit(!VC.vcArgentVerse(par.d1), 'annulée ⇒ jamais versée');
  dit(!VC.vcArgentVerse(par.d2), 'remboursée après paiement (frise « payée ») ⇒ jamais versée');

  console.log('\n── 3. Le REÇU (CA déclaré, daté au versement) — ventesDeclarables');
  const decl = VR.ventesDeclarables({ vinted: [], lbc: [], ebay: [], vestiaire: ventes, importees: [], main: [] });
  const ligne = (id) => decl.lignes.find((l) => l.id === 'vestiaire:' + id);
  const aDater = (id) => decl.aDater.some((l) => l.id === 'vestiaire:' + id);
  dit(ligne('a1') && ligne('a1').ym === '2026-11' && ligne('a1').eur === 170, 'A (« 12 novembre 2026 ») compte en novembre, 170 € reçus', JSON.stringify(ligne('a1') || (aDater('a1') ? 'à dater' : 'absente')));
  dit(ligne('a2') && ligne('a2').ym === '2026-11' && ligne('a2').eur === 80, 'A2 (ISO) compte en novembre, 80 €');
  dit(!ligne('b1') && aDater('b1'), 'B (payée selon la frise, sans date) ⇒ « à dater », NOMMÉE', ligne('b1') ? 'dans un mois' : 'absente de tout');
  dit(!ligne('c1') && !aDater('c1'), 'C (pas encore payée) ⇒ pas reçue');
  dit(!ligne('d1') && !aDater('d1') && !decl.ecartees.some((l) => l.id === 'vestiaire:d1'), 'D (annulée) ⇒ nulle part');
  dit(!ligne('d2') && !aDater('d2'), 'D2 (remboursée après paiement) ⇒ nulle part');
  dit(!ligne('e1') && aDater('e1'), 'E (« jui 2026 ») ⇒ « à dater », jamais en janvier');

  console.log('\n── 4. L’ARGENT À VENIR — argentAVenir (règles de l’app)');
  const RA = { classer: () => 'autre', montantVinted: () => null, lbcAnnulee: () => false, lbcFinalisee: () => false, commandeEbayEngagee: () => true, montantRecuEbay: () => ({ eur: null }),
    etapeVc: (v) => VC.etapeMotVc(v), vcAnnulee: (v) => VC.vcVenteAnnulee(v), montantRecuVc: (v) => VC.montantRecuVc(v), dateVersementVc: (v) => VC.dateVersementVc(v), etapeVinted: () => 'autre', parcoursVc: null };
  const av = AV.argentAVenir({ vinted: [], lbc: [], ebay: [], vestiaire: ventes, versements: [], R: RA });
  const lignesAV = JSON.stringify(av);
  const dansAV = (id) => lignesAV.includes('"vestiaire:' + id + '"');
  dit(dansAV('c1'), 'C (paiement à venir) ⇒ à venir');
  const lc1 = (av.lignes || []).find((l) => l.id === 'vestiaire:c1');
  dit(lc1 && lc1.eur === 120 && jour(lc1.prevu) === '2026-12-05', 'C : 120 € attendus vers le 5 décembre (date estimée par Vestiaire)', JSON.stringify(lc1 || null));
  dit(av.total === 120, 'total à venir = 120 € (rien d’autre)', String(av.total));
  dit(!dansAV('a1') && !dansAV('a2') && !dansAV('b1') && !dansAV('e1'), 'versées (liste ou frise) ⇒ plus à venir');
  dit(!dansAV('d1'), 'annulée ⇒ jamais à venir');
  // Aucune vente vivante ne se perd : chacune est reçue, à dater ou à venir — une seule fois.
  for (const v of ventes) {
    if (VC.vcVenteAnnulee(v)) continue;
    const n = (ligne(v.id) ? 1 : 0) + (aDater(v.id) ? 1 : 0) + (dansAV(v.id) ? 1 : 0);
    dit(n === 1, `vente ${v.id} : dans UN seul de reçu / à dater / à venir`, `${n} fois`);
  }

  console.log('\n── 5. Le BÉNÉFICE (vente − achat − frais) — ventesAutresBenefice, code de l’app');
  const { sourceApp } = require(path.join(R, 'scripts', '_source-app.cjs'));
  const APP = sourceApp(R);
  const ctx = { Date, Math, Number, String, Object, Array, JSON, Set, Map, isFinite, RegExp, ...VC };
  vm.createContext(ctx);
  for (const n of ['cleNum', 'ficheUniqueDuNumero', 'lbcAnnulee', 'lbcFinalisee', 'commandeEbayEngagee', 'montantRecuEbay', 'ventesAutresBenefice']) {
    const t = extraire(APP, n);
    if (!t) { dit(false, `${n} trouvé dans l’app`); continue; }
    try { vm.runInContext(t.replace(/^const /, 'var ') + `\n;this.${n} = ${n};`, ctx); } catch (e) { dit(false, `${n} se charge`, e.message); }
  }
  if (typeof ctx.ventesAutresBenefice === 'function') {
    const fiches = { 11: { prix: 90 }, 12: { prix: 30 }, 13: { prix: 20 }, 14: { prix: 50 }, 15: { prix: 10 }, 16: { prix: 5 } };
    const numeros = Object.fromEntries(Object.entries(fiches).map(([k, f]) => ['fiche' + k, { ...f, numero: k }]));
    const args = { vestiaire: ventes, lbc: [], ebay: [], numeros, achat: (f) => f.prix, frais: () => 0, numLbc: () => '', numEbayLigne: () => '', excluAutre: null, main: [] };
    let fin = [], cours = [];
    try { fin = ctx.ventesAutresBenefice(args); cours = ctx.ventesAutresBenefice({ ...args, enCours: true }); } catch (e) { dit(false, 'ventesAutresBenefice s’exécute', e.message); }
    const f = (id) => fin.find((l) => l.id === 'vestiaire:' + id), c = (id) => cours.find((l) => l.id === 'vestiaire:' + id);
    dit(f('a1') && f('a1').eur === 170 && f('a1').achat === 90, 'A finalisée : 170 € reçus (commission déjà retirée), achat 90 € de SA fiche (par N°) ⇒ 80 € de bénéfice', JSON.stringify(f('a1') || null));
    dit(f('b1') && !c('b1'), 'B (payée selon la frise) ⇒ finalisée, plus « en cours »', `fin:${!!f('b1')} cours:${!!c('b1')}`);
    dit(c('c1') && !f('c1'), 'C ⇒ en cours seulement');
    dit(!f('d1') && !c('d1'), 'D annulée ⇒ hors bénéfice');
    for (const v of ventes) if (!VC.vcVenteAnnulee(v)) dit(((f(v.id) ? 1 : 0) + (c(v.id) ? 1 : 0)) === 1, `vente ${v.id} : une seule fois dans le bénéfice`);
  }

  console.log('\n── 6. Les FRAIS lus (prix affiché − versé), jamais devinés');
  const fr = VC.fraisVc(par.a1);
  dit(fr.lu && fr.frais === 30 && fr.pct === 15, 'A : 200 − 170 = 30 € (15 %)', JSON.stringify(fr));
  const sansPrix = VC.fraisVc({ ...par.a1, prixVente: null });
  dit(!sansPrix.lu && sansPrix.raison, 'prix pas lu ⇒ « frais pas lus », jamais 0');

  console.log('\n── 7. Le RÉSUMÉ de « Tes ventes Vestiaire » (src/resumeVentesVc.js) — les mêmes règles');
  let RS = null; try { RS = await import('file://' + path.join(R, 'src', 'resumeVentesVc.js')); } catch (_) {}
  dit(!!(RS && RS.resumeVentesVc), 'src/resumeVentesVc.js existe (le tout des ventes Vestiaire)');
  if (RS && RS.resumeVentesVc) {
    const achats = { 11: 90, 12: 30, 13: 20, 14: 50 };   // 16 (e1) : prix d'achat pas saisi
    const r = RS.resumeVentesVc(ventes, { achat: (n) => (achats[n] != null ? achats[n] : null) });
    dit(r.annulees === 2 && r.enCours === 1 && r.finalisees === 4, '2 annulées · 1 en cours · 4 finalisées (frise comprise)', JSON.stringify({ a: r.annulees, c: r.enCours, f: r.finalisees }));
    dit(r.vendu.eur === 170 + 80 + 60 + 120 + 40 && r.vendu.manque === 0, 'vendu = 470 € versés, annulées exclues', String(r.vendu.eur));
    dit(r.benefice.eur === (170 - 90) + (80 - 30) + (60 - 20) && r.benefice.n === 3 && r.benefice.sur === 4, 'bénéfice des finalisées = 170 € sur 3 des 4 (achat manquant dit, jamais 0)', JSON.stringify(r.benefice));
    dit(r.aVenir.eur === 120 && jour(r.aVenir.prevu) === '2026-12-05', 'à venir = 120 € vers le 5 décembre — le même que argentAVenir', JSON.stringify(r.aVenir));
    dit(r.aVenir.eur === av.total, 'résumé et argent à venir : le même nombre');
    const pasSur = RS.resumeVentesVc([{ ...par.c1, montant: { cle: 'total', devise: 'EUR', valeur: 99 } }]);
    dit(pasSur.vendu.manque === 1 && pasSur.vendu.eur === 0 && pasSur.aVenir.manque === 1, 'montant pas sûr ⇒ compté à part (« au moins »), jamais additionné');
    const sansDate = RS.resumeVentesVc([par.c1, { ...par.c1, id: 'x', paiementEstime: '' }]);
    dit(sansDate.aVenir.prevu === null, 'une vente à venir sans date ⇒ pas de date pour le tout');
  }

  console.log(`\n${rouges ? `❌ ${rouges} rouge(s)` : '✅ tout est vert'}`);
  process.exit(rouges ? 1 : 0);
})();
