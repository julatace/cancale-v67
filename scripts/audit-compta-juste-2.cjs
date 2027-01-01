// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « COMPTA JUSTE (2) » (24 déc. 2026) — propositions 151, 154, 157, 160, 162, 163, 164, 165 validées par Julien.
// ═══════════════════════════════════════════════════════════════════════════
// Chaque règle est EXÉCUTÉE (modules purs de src/, miroir serveur api/_lib/ventes-regle.js), puis son câblage lu :
//  A. 151 sortie sans vente (src/sortieSansVente.js) : refus d'un article vendu ou « pas su », perte au prix SAISI, sans prix
//     ⇒ « au moins », l'inventaire et la valeur du stock sans les sortis, aucune écriture dans la règle.
//  B. 154 tarifs datés (src/tarifsAbonnements.js) : un mois passé garde l'ancien tarif, sans tarifs ⇒ le tarif actuel.
//  C. 157 charges face aux 71 % (src/abattementCharges.js) : rapport, « au moins », « pas su » sur un minimum sous 71 %.
//  D. 160 journal du prix d'achat (src/journalPrixAchat.js) : append-only, « tapé » / « du reçu », avant illisible ⇒ rien,
//     « Revenir » = SON geste, noté par `save`.
//  E. 162 coût des retours (src/coutRetours.js) : non revenu au prix d'achat, sans prix ⇒ « au moins », frais pas lus ⇒ « — ».
//  F. 163 moyen de paiement (src/moyenPaiementAchat.js) : les trois formes MESURÉES, somme juste au centime, porte-monnaie
//     hors relevé (src/banque/rapprochement.js), règlement du registre.
//  G. 164 douane (src/douaneAchat.js) : ajoutée seulement si saisie, illisible ⇒ « pas su ».
//  H. 165 affaire personnelle (src/ventePersonnelle.js + `ventesDeclarables`, le miroir serveur EXÉCUTÉ) : hors CA, rendue à part.
//  I. Textes : chaque clé `cj2.*` dans les cinq langues ; aucune « paire » visible.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE. Racine : `CJ_RACINE` (défaut : le dépôt) — l'arbre d'avant.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.CJ_RACINE || path.join(__dirname, '..');
const SRC = process.env.CJ_SRC || path.join(R, 'src');
const REGLE = process.env.CJ_REGLE || path.join(R, 'api', '_lib', 'ventes-regle.js');
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) { ok++; } else { ko++; console.log('  ❌ ' + m); } };
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
async function charger(nom) {
  const p = path.join(SRC, nom);
  if (!fs.existsSync(p)) return null;
  try { return await import(pathToFileURL(p).href + '?t=' + Date.now()); } catch (e) { console.log('  ❌ ' + nom + ' ne se charge pas : ' + e.message); return null; }
}
const pur = (nom) => { const t = sansCommentaires(fs.existsSync(path.join(SRC, nom)) ? fs.readFileSync(path.join(SRC, nom), 'utf8') : ''); return !!t && !/\bsave\(|localStorage|fetch\(|\bload\(/.test(t); };

(async () => {
  const app = sansCommentaires(lire('src/App.jsx'));
  const compta = sansCommentaires(lire('src/ecrans/Compta.jsx'));
  const comptab = sansCommentaires(lire('src/ecrans/Comptabilite.jsx'));
  const sync = (app.match(/const SYNC_KEYS = \[[\s\S]*?\n\];/) || [''])[0];

  // ── A. 151 ──
  console.log('A. Sortie de stock sans vente (151)');
  const S = await charger('sortieSansVente.js');
  verif(!!S, 'src/sortieSansVente.js absent');
  if (S) {
    const op = S.opSortie({ carte: {}, num: 'n°012', motif: 'perdu', vendu: false, maintenant: '2026-12-24T10:00:00Z' });
    verif(op && op.id === '12' && op.apres.motif === 'perdu' && op.k === 'vrm_sorties_sans_vente' && op.type === 'cle', 'sortie posée par SON N° (« n°012 » = 12), clé dédiée');
    verif(S.opSortie({ carte: {}, num: '12', motif: 'perdu', vendu: true }) === null, 'un article VENDU ne sort jamais ainsi');
    verif(S.opSortie({ carte: {}, num: '12', motif: 'perdu', vendu: null }) === null, 'vente « pas su » ⇒ rien n’est écrit');
    verif(S.opSortie({ carte: undefined, num: '12', motif: 'perdu', vendu: false }) === null, 'carte pas lue ⇒ rien n’est écrit');
    verif(S.opSortie({ carte: {}, num: '12', motif: 'vendu', vendu: false }) === null, 'motif inconnu ⇒ refusé');
    const carte = { 12: { motif: 'perdu', at: '2026-12-01T10:00:00Z', num: '12' }, 13: { motif: 'garde', at: '2026-12-02T10:00:00Z', num: '13' }, B7: { motif: 'vole', at: '2025-03-01T10:00:00Z', num: 'B7' } };
    const prix = { 12: '60', 13: null, B7: '40,50' };
    const p = S.pertesSorties(carte, { prixDe: (n) => prix[n], dans: (at) => String(at).startsWith('2026') });
    verif(p && p.n === 2 && p.centimes === 6000 && p.sansPrix === 1 && p.auMoins === true, 'pertes 2026 : 60,00 € connus, 1 sans prix ⇒ « au moins » (rend ' + JSON.stringify(p && { n: p.n, c: p.centimes, s: p.sansPrix }) + ')');
    verif(S.pertesSorties(null) === null, 'carte pas lue ⇒ « pas su »');
    const r = S.retirerSortis([{ numero: '12' }, { numero: '14' }, { numero: '' }], carte);
    verif(r.lignes.length === 2 && r.sortis.length === 1 && r.sortis[0].sortie.motif === 'perdu', 'l’inventaire perd les sortis, les nomme à part');
    verif(S.retirerSortis([{ numero: '12' }], null).lignes.length === 1, 'carte pas lue ⇒ rien n’est retiré');
    verif(S.opAnnulerSortie({ carte, num: '012' }).apres === undefined, '« Annuler la sortie » retire la sortie');
    verif(pur('sortieSansVente.js'), 'la règle n’écrit rien');
  }
  verif(/valeurStock\((?:unArticleUneFois\()?annoncesPresentesHorsSorties\(annoncesPresentes, numeros\)/.test(comptab) && /listeInventaire\((?:unArticleUneFois\()?annoncesPresentesHorsSorties\(annoncesPresentes, numeros\)/.test(comptab), 'la valeur du stock et l’inventaire au 31 décembre sans les sortis');
  verif(/'vrm_sorties_sans_vente'/.test(sync) && /'vrm_prix_achat_journal'/.test(sync) && /'vrm_ventes_perso'/.test(sync), 'les trois clés dans SYNC_KEYS');
  verif(/<ComptaArticle numero=\{p\.num\} idFiche=\{p\.idFiche \|\| ''\} d=\{DEPS_COMPTA_ART\}\/>/.test(app), 'la fiche de l’article porte « Compta de l’article »');
  verif(/vendu: \(n\) => \{ const v = load\('vrm_stock_vendus', null\); if \(!v \|\| !Array\.isArray\(v\.nums\)\) return null;/.test(app), '« vendu » par la preuve publiée ; pas publiée ⇒ null');

  // ── B. 154 ──
  console.log('B. Tarifs datés des abonnements (154)');
  const T = await charger('tarifsAbonnements.js');
  verif(!!T, 'src/tarifsAbonnements.js absent');
  if (T) {
    const a = { id: 'x', libelle: 'VRM', montant: 12.99, periode: 'mois', debut: '2026-01-05', fin: '' };
    verif(T.montantDuMois(a, '2026-03') === 12.99 && !T.historiqueConnu(a), 'sans tarifs : le tarif actuel (historique pas connu)');
    const b = T.avecNouveauTarif(a, { depuis: '2026-07', montant: '16,99' });
    verif(b && b.montant === 16.99 && T.montantDuMois(b, '2026-06') === 12.99 && T.montantDuMois(b, '2026-07') === 16.99, 'nouveau prix en juillet : juin garde 12,99 €, juillet 16,99 €');
    verif(T.chargeDesEcheances(b, ['2026-05', '2026-06', '2026-07', '2026-08']) === 59.96, '4 échéances = 12,99 × 2 + 16,99 × 2 = 59,96 €');
    verif(T.avecNouveauTarif(a, { depuis: '2025-12', montant: '10' }) === null && T.avecNouveauTarif(a, { depuis: '2026-13', montant: '10' }) === null && T.avecNouveauTarif(a, { depuis: '2026-07', montant: 'dix' }) === null, 'mois avant le début, mois illisible, prix illisible ⇒ rien n’est changé');
    const c = T.avecNouveauTarif(b, { depuis: '2026-07', montant: '15' });
    verif(c && c.tarifs.length === 2 && T.montantDuMois(c, '2026-07') === 15, 'le même mois redit : remplacé, pas doublé');
    verif(pur('tarifsAbonnements.js'), 'la règle n’écrit rien');
  }
  verif(/const chargeAbonnement = \(a, filtre, jusqua\) => chargeDesEcheances\(a, echeancesAbonnement\(a, jusqua\)\.filter\(filtre\)\);/.test(app), 'App.jsx : `chargeAbonnement` compte chaque échéance à SON tarif');
  verif(/total: chargeDesEcheances\(a, ech\)/.test(app), 'App.jsx : `comptaChargesAnnee` aussi');
  verif(/avecNouveauTarif\(x, \{ depuis: String\(depuis\)\.trim\(\), montant: String\(m\)\.trim\(\) \}\)/.test(compta) && /data-abo-prix=""/.test(compta), 'Comptabilité : « Nouveau prix » sur SON geste');

  // ── C. 157 ──
  console.log('C. Charges face aux 71 % (157)');
  const A = await charger('abattementCharges.js');
  verif(!!A, 'src/abattementCharges.js absent');
  if (A) {
    verif(A.ABATTEMENT_VENTE === 71, 'abattement ventes de marchandises : 71 % (CGI art. 50-0)');
    // [plateforme, compte, id, ts, vente, achat, frais, titre, num, versement, …]
    const L = (id, vente, achat, frais, vers) => ['Vinted', 'c', id, Date.parse(vers + 'T12:00:00Z'), vente, achat, frais, 't', '1', vers, null, [0, 0, 0, 0], 'c'];
    const rel = [L('1', 100, 70, 5, '2026-03-10'), L('2', 100, 80, 3, '2026-04-10'), L('3', 100, 10, 0, '2025-04-10')];
    const r = A.chargesFaceAbattement(rel, { annee: 2026, chargesAnnee: 6 });
    verif(r && r.ca === 20000 && r.charges === 16400 && r.pct === 82 && r.verdict === 'depasse' && !r.partiel, '« tes achats et frais = 82 % de ton CA » ⇒ dépasse (rend ' + (r && r.pct) + ' %)');
    const r2 = A.chargesFaceAbattement([L('1', 100, 30, 0, '2026-03-10'), L('2', 100, null, 0, '2026-03-11')], { annee: 2026, chargesAnnee: 0 });
    verif(r2 && r2.partiel && r2.sansAchat === 1 && r2.pct === 15 && r2.verdict === 'passu', 'une vente sans prix d’achat, 15 % connus ⇒ « au moins », on ne conclut pas');
    const r3 = A.chargesFaceAbattement([L('1', 100, 150, 0, '2026-03-10'), L('2', 100, null, 0, '2026-03-11')], { annee: 2026, chargesAnnee: 0 });
    verif(r3 && r3.partiel && r3.pct === 75 && r3.verdict === 'depasse', 'au moins 75 % sur un minimum ⇒ « dépasse » est sûr');
    const r4 = A.chargesFaceAbattement([L('1', 100, 30, 0, '2026-03-10')], { annee: 2026, chargesAnnee: 0 });
    verif(r4 && r4.verdict === 'sous' && !r4.partiel, 'tout connu, 30 % ⇒ « sous »');
    verif(A.chargesFaceAbattement([L('1', 100, 30, 0, '2026-03-10')], { annee: 2026, chargesAnnee: null }).verdict === 'passu', 'dépenses pas lues ⇒ partiel');
    verif(A.chargesFaceAbattement(null, { annee: 2026 }) === null && A.chargesFaceAbattement([], { annee: 2026 }) === null, 'relevé pas lu ou vide ⇒ rien');
    verif(pur('abattementCharges.js'), 'la règle n’écrit rien');
  }
  verif(/chargesFaceAbattement\(releveAb\.l, \{ annee: D\.annee, chargesAnnee: charges \}\)/.test(compta) && /regime !== 'micro'/.test(compta), 'Déclarer : la carte, micro-entreprise seulement, sur le relevé et les charges de l’année');

  // ── D. 160 ──
  console.log('D. Journal du prix d’achat (160)');
  const J = await charger('journalPrixAchat.js');
  verif(!!J, 'src/journalPrixAchat.js absent');
  if (J) {
    const at = '2026-12-24T10:00:00Z';
    const l1 = J.evenementsPrixAchat('vinted_annonce_numeros', { a: { numero: '12', buyPrice: '40' } }, { a: { numero: '12', buyPrice: '45' } }, { maintenant: at, appareil: 'iPhone' });
    verif(l1.length === 1 && l1[0].de === '40' && l1[0].vers === '45' && l1[0].src === 'tape' && l1[0].num === '12' && l1[0].ap === 'iPhone', 'fiche 40 → 45, « tapé », N°, appareil');
    verif(J.evenementsPrixAchat('vinted_annonce_numeros', { a: { buyPrice: '45' } }, { a: { buyPrice: '45,00' } }).length === 0, '« 45 » = « 45,00 » : rien à noter');
    verif(J.evenementsPrixAchat('vinted_annonce_numeros', null, { a: { buyPrice: '45' } }).length === 0, 'avant illisible ⇒ aucune ligne');
    const l2 = J.evenementsPrixAchat('vinted_annonce_numeros', { a: { buyPrice: '' } }, { a: { buyPrice: '41,50', buyPriceSource: 'recu', buyPriceRecuTx: '123456' } }, { maintenant: at });
    verif(l2.length === 1 && l2[0].src === 'recu', 'posé depuis le reçu ⇒ « du reçu »');
    const l3 = J.evenementsPrixAchat('vinted_annonce_numeros', { a: { buyPrice: '41,50', buyPriceSource: 'recu', buyPriceRecuTx: '123456' } }, { a: { buyPrice: '50', buyPriceSource: 'recu', buyPriceRecuTx: '123456' } }, { maintenant: at });
    verif(l3.length === 1 && l3[0].src === 'tape', 'tapé par-dessus un prix du reçu ⇒ « tapé »');
    verif(J.evenementsPrixAchat('vinted_buyprice_by_num', { 12: '40' }, { 12: '45' }).length === 1 && J.evenementsPrixAchat('autre_cle', { a: 1 }, { a: 2 }).length === 0, 'la table par N° aussi ; une autre clé jamais');
    const j1 = J.ajouterAuJournalPrix([l1[0]], [l1[0], l2[0]]);
    verif(j1.length === 2 && j1[0] === l1[0], 'append-only : une ligne déjà là ne bouge pas, une identique n’est pas doublée');
    const ops = J.opsRevenir(l1[0], { fiches: { a: { numero: '12', buyPrice: '45', buyPriceSource: 'recu' } }, ventes: {}, parNum: { 12: '45' } });
    verif(ops && ops[0].apres.buyPrice === '40' && ops[0].apres.buyPriceSource === undefined && ops[1].k === 'vinted_buyprice_by_num' && ops[1].apres === '40', '« Revenir à 40 » repose l’ancien prix comme une saisie (fiche et N°)');
    verif(J.opsRevenir(l1[0], { fiches: { a: { buyPrice: '40' } } }) === null && J.opsRevenir({ ...l1[0], de: '' }, { fiches: { a: { buyPrice: '45' } } }) === null, 'déjà l’ancien, ou ancien vide ⇒ rien');
    const h = J.historiquePrix([l1[0], { ...l2[0], id: 'zz', num: '' }], { ids: ['a'], num: '12' });
    verif(h.length === 1, 'l’histoire d’un article : SES fiches ou SON N°, jamais un autre');
    verif(pur('journalPrixAchat.js'), 'la règle n’écrit rien');
  }
  verif(/if \(CLES_PRIX_JOURNAL\.includes\(k\) && !r\.conflit\) noterJournalPrixAchat\(k, _lireJson\(avantTxt\), r\.v\);/.test(app), '`save` note chaque changement de prix d’achat, au moment de l’écriture');

  // ── E. 162 ──
  console.log('E. Coût des retours en euros (162)');
  const C = await charger('coutRetours.js');
  verif(!!C, 'src/coutRetours.js absent');
  if (C) {
    const retours = { etat: 'lu', lignes: [
      { cle: '1', plateforme: 'vinted', etape: 'rembourse', recu: false, ancien: true, num: '12', retourLe: '2026-12-03T10:00:00Z', vente: { p: 7000 } },
      { cle: '2', plateforme: 'vinted', etape: 'rembourse', recu: false, ancien: true, num: '', retourLe: '2026-12-04T10:00:00Z', vente: { p: 5000 } },
      { cle: '3', plateforme: 'vinted', etape: 'en-route', recu: false, ancien: false, num: '14', retourLe: '2026-12-05T10:00:00Z' },
      { cle: '4', plateforme: 'vinted', etape: 'rembourse', recu: false, ancien: true, num: '15', retourLe: '2026-11-05T10:00:00Z', vente: { p: 1 } },
    ], remises: [{ cle: '5', plateforme: 'vinted', etape: 'rembourse', recu: true, num: '16', remis: { at: '2026-12-06T10:00:00Z' }, vente: { p: 9000 } }] };
    const r = C.coutRetoursMois(retours, { ym: '2026-12', prixAchatDe: (n) => ({ 12: '35,50', 16: '20' })[n] || null, montantVente: (l) => (l.vente ? l.vente.p : null) });
    verif(r && r.nonRevenus.n === 2 && r.nonRevenus.centimes === 3550 && r.nonRevenus.sansPrix === 1 && r.auMoins, 'non revenus : 35,50 € au prix d’achat, 1 sans N° ⇒ « au moins »');
    verif(r && r.remis.n === 1 && r.perte === 3550, 'revenu et remis en stock : aucune perte d’article');
    verif(r && r.rembourse.n === 3 && r.rembourse.centimes === 21000, 'rendu aux acheteurs : les prix de vente lus (dits à part)');
    verif(r && r.enCours.n === 1 && r.fraisLus === false, 'en route ⇒ en cours ; frais de retour pas lus ⇒ « — »');
    verif(C.coutRetoursMois(undefined, { ym: '2026-12' }) === undefined && C.coutRetoursMois(null, { ym: '2026-12' }) === null, 'en cours ⇒ undefined ; pas su ⇒ null');
    verif(pur('coutRetours.js'), 'la règle n’écrit rien');
  }
  verif(/coutRetoursMois\(retoursPourSite\(retoursSuivis, siteLitiges \|\| null\)/.test(comptab) && /fraisRetour: \(\) => null/.test(comptab), 'Retours et litiges : la carte sur les mêmes lignes, aucun frais inventé');

  // ── F. 163 ──
  console.log('F. Moyen de paiement des achats (163)');
  const M = await charger('moyenPaiementAchat.js');
  verif(!!M, 'src/moyenPaiementAchat.js absent');
  if (M) {
    const pm = M.moyenPaiementRecu('Montant payé* 6,20 €\n*Mode de paiement* le porte-monnaie Vinted (6,20 €) \n*Date du paiement* 25/11/2026', { paye: 620 });
    verif(pm && pm.juste && pm.porteMonnaie === 620 && pm.banque === 0 && M.reglementDe(pm) === 'porteMonnaie', 'forme mesurée : tout au porte-monnaie');
    const cb = M.moyenPaiementRecu('*Mode de paiement* MasterCard, **********0275 (20,90 €) \n*Date du paiement* x', { paye: 2090 });
    verif(cb && cb.juste && cb.banque === 2090 && cb.porteMonnaie === 0 && M.reglementDe(cb) === 'carte', 'forme mesurée : carte');
    const mx = M.moyenPaiementRecu('*Mode de paiement* Porte-monnaie Vinted (2,77 €) MasterCard, **********4203 \n(20,35 €) \n*Date du paiement* 1', { paye: 2312 });
    verif(mx && mx.juste && mx.porteMonnaie === 277 && mx.banque === 2035 && M.reglementDe(mx) === 'mixte', 'forme mesurée : mixte (2,77 € + 20,35 € = 23,12 €)');
    verif(M.moyenPaiementRecu('*Mode de paiement* Visa, ****9640 (13,66 €)', { paye: 1400 }).juste === false, 'somme fausse ⇒ « pas su »');
    verif(M.moyenPaiementRecu('*Mode de paiement* Visa, ****9640 (13,66 €)', { paye: null }).banque === null, 'montant payé pas lu ⇒ « pas su »');
    verif(M.moyenPaiementRecu('Montant payé 12 €', { paye: 1200 }) === null, 'pas de bloc ⇒ null');
    verif(M.typeMoyen('PayPal') === 'autre', 'un moyen inconnu n’est jamais deviné en carte');
    verif(!/0275|4203/.test(JSON.stringify([cb, mx])), 'le numéro de carte n’est pas gardé (ni ses 4 derniers chiffres)');
  }
  const B = await charger('banque/rapprochement.js');
  if (B) {
    const reg = { lignes: [
      { id: 'vinted:1', ts: Date.parse('2026-12-01T12:00:00Z'), montant: 6.2, moyen: { porteMonnaie: 620, banque: 0, autre: 0 } },
      { id: 'vinted:2', ts: Date.parse('2026-12-02T12:00:00Z'), montant: 23.12, moyen: { porteMonnaie: 277, banque: 2035, autre: 0 } },
      { id: 'vinted:3', ts: Date.parse('2026-12-03T12:00:00Z'), montant: 15 },
    ] };
    const ach = B.achatsConnusDe(reg);
    verif(ach.find((a) => a.id === 'vinted:1').horsBanque === true && ach.find((a) => a.id === 'vinted:2').centimes === 2035 && ach.find((a) => a.id === 'vinted:3').centimes === 1500, 'achats connus : porte-monnaie hors relevé, mixte = la part carte, moyen pas lu = le total');
    const releve = { lignes: [{ id: 'b1', date: '2026-12-01', centimes: -620, libelle: 'CB VINTED' }, { id: 'b2', date: '2026-12-02', centimes: -2035, libelle: 'CB VINTED' }], liens: {} };
    const rr = B.rapprocher({ releve, versements: [], achats: ach });
    verif(!rr.depenses.proposes.some((p) => p.achat.id === 'vinted:1') && rr.depenses.horsBanque.length === 1, 'un achat payé au porte-monnaie n’est jamais proposé en face d’un débit');
    verif(rr.depenses.proposes.some((p) => p.ligne.id === 'b2' && p.achat.id === 'vinted:2'), 'un achat mixte est proposé sur SA part carte (20,35 €)');
  } else verif(false, 'src/banque/rapprochement.js ne se charge pas');
  const rg = sansCommentaires(lire('src/registres.js'));
  // Le registre garde SA copie de `reglementDe` (sans import) : les deux doivent dire la même chose, sur les trois formes mesurées.
  const corpsRM = (/const reglementMoyen = (\(m\) => \{[\s\S]*?\});/.exec(rg) || [])[1];
  if (M && corpsRM) {
    const rm = eval(corpsRM);
    const formes = [M.moyenPaiementRecu('*Mode de paiement* le porte-monnaie Vinted (6,20 €)', { paye: 620 }), M.moyenPaiementRecu('*Mode de paiement* Visa, **9640 (13,66 €)', { paye: 1366 }), M.moyenPaiementRecu('*Mode de paiement* Porte-monnaie Vinted (2,77 €) MasterCard, **4203 (20,35 €)', { paye: 2312 }), null];
    verif(formes.every((m) => rm(m) === M.reglementDe(m)), 'registre : sa copie du type de règlement = `reglementDe`');
  } else verif(false, 'src/registres.js : `reglementMoyen` introuvable');
  verif(/reglement: REGLEMENT_VINTED\[reglementMoyen\(moyenV\)\] \|\| 'Paiement Vinted'/.test(rg) && /moyenDe: \(tx, vent\) => \{ const r = tx \? index\.get\(String\(tx\)\) : null; return r \? moyenPaiementRecu\(r\.texte, \{ paye:/.test(compta), 'registre et livre de police : le règlement LU sur le reçu de CET achat (par SON n°)');

  // ── G. 164 ──
  console.log('G. Douane à l’achat (164)');
  const D = await charger('douaneAchat.js');
  verif(!!D, 'src/douaneAchat.js absent');
  if (D) {
    verif(D.avecDouane({}, 100) === 100, 'rien de saisi ⇒ le prix d’achat seul (aucun pourcentage deviné)');
    verif(D.avecDouane({ douaneDroits: '12,30', douaneTva: '22' }, 100) === 134.3, 'saisis ⇒ 100 + 12,30 + 22 = 134,30 €');
    verif(D.avecDouane({ douaneDroits: 'douze' }, 100) === null, 'illisible ⇒ coût « pas su »');
    verif(D.avecDouane({ douaneDroits: '5' }, null) === null, 'sans prix d’achat ⇒ null (la douane seule n’est pas un coût d’achat)');
    verif(D.patchDouane({ droits: 'x' }) === null && D.patchDouane({ droits: '5.5', tva: '' }).douaneDroits === '5,5' && D.patchDouane({ droits: '5.5', tva: '' }).douaneTva === undefined, 'un montant illisible n’est jamais écrit ; vide ⇒ retiré');
    verif(pur('douaneAchat.js'), 'la règle n’écrit rien');
  }
  verif(/avecDouane\(e, coutFicheNet\(e, b\)\)/.test(comptab), 'Ventes : le coût de revient du relevé et du bénéfice inclut la douane SAISIE');

  // ── H. 165 ──
  console.log('H. Vente « affaire personnelle » (165)');
  const V = await charger('ventePersonnelle.js');
  verif(!!V, 'src/ventePersonnelle.js absent');
  if (V) {
    verif(V.identiteVente('vinted', '123456') === 'vinted:123456' && V.identiteVente('leboncoin', 'abc') === 'lbc:abc' && V.identiteVente('vinted', '') === '', 'identité = site + n° de transaction');
    verif(V.estPersoDe(null) === null && V.estPersoDe({}) === null, 'carte pas lue ou vide ⇒ rien n’est sorti');
    const op = V.opVentePerso({ carte: {}, id: 'vinted:1', perso: true, maintenant: 'x' });
    verif(op && op.apres.at === 'x' && V.opVentePerso({ carte: undefined, id: 'vinted:1', perso: true }) === null && V.opVentePerso({ carte: {}, id: 'Air Max 90', perso: true }) === null, 'posée par SON toucher, par identité ; jamais par un titre ; carte pas lue ⇒ rien');
  }
  try {
    const U = await import(pathToFileURL(REGLE).href + '?t=' + Date.now());
    const vinted = [1, 2].map((i) => ({ transaction_id: 1000 + i, id: 1000 + i, status: 'Commande finalisée', price: { amount: '50.00', currency_code: 'EUR' }, date: '2026-12-01T10:00:00Z', title: 't' + i }));
    const versements = { 1001: '2026-12-05T10:00:00Z', 1002: '2026-12-06T10:00:00Z' };
    const sans = U.ventesDeclarables({ vinted, versements });
    const avec = U.ventesDeclarables({ vinted, versements, perso: V ? V.estPersoDe({ 'vinted:1002': { at: 'x' } }) : (id) => id === 'vinted:1002' });
    verif(sans.lignes.length === 2 && avec.lignes.length === 1 && avec.lignes[0].id === 'vinted:1001', 'miroir serveur EXÉCUTÉ : la vente personnelle sort du CA déclaré');
    verif(Array.isArray(avec.personnelles) && avec.personnelles.length === 1 && avec.personnelles[0].id === 'vinted:1002', '… et elle est rendue à part, pour être DITE');
    const sansDate = U.ventesDeclarables({ vinted, versements: {}, perso: (id) => id === 'vinted:1001' });
    verif(sansDate.aDater.length === 1 && sansDate.personnelles.length === 1, 'une vente « à dater » personnelle sort aussi des « à dater »');
  } catch (e) { verif(false, 'api/_lib/ventes-regle.js ne s’exécute pas : ' + e.message); }
  verif(/const ventesDeclarables = \(\{[^)]*\bperso \} = \{\}\) => \{/.test(app) && /if \(typeof perso === 'function'\) \{/.test(app), 'App.jsx : `ventesDeclarables` reçoit `perso`');
  verif((compta.match(/perso: ventesPersoLues\(\)/g) || []).length === 2 && (comptab.match(/perso: ventesPersoLues\(\)/g) || []).length === 3, 'les cinq lectures du CA déclaré passent les ventes personnelles');
  verif(/<VentePerso depuis=\{depuis\} d=\{DEPS_COMPTA_ART\}\/>/.test(app) && /<NoteVentesPerso d=\{DEPS_CJ2\}\/>/.test(compta), 'le geste dans la fiche de la vente, et Déclarer le DIT');

  // ── I. Textes ──
  console.log('I. Textes');
  const ui = lire('src/comptaJuste/ComptaJuste.jsx') + compta + comptab + lire('src/banque/BanqueCarte.jsx');
  const utilisees = [...new Set([...ui.matchAll(/tr\('(cj2\.[a-zA-Z0-9.]+)'/g)].map((m) => m[1]).filter((k) => !k.endsWith('.')))];
  // Les clés composées à l'exécution (`'cj2.motif.' + m`, `'cj2.ab.' + verdict`) : chacune nommée.
  utilisees.push(...['perdu', 'vole', 'garde', 'donne', 'jete'].map((m) => 'cj2.motif.' + m), ...['depasse', 'sous', 'passu'].map((v) => 'cj2.ab.' + v));
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const f = lire(`src/i18n/langues/${l}/compta.js`);
    const manque = utilisees.filter((k) => !f.includes(`"${k}"`));
    verif(utilisees.length > 30 && !manque.length, `${l} : toutes les clés cj2 (${manque.slice(0, 4).join(', ')})`);
  }
  const fr = lire('src/i18n/langues/fr/compta.js').split('\n').filter((x) => x.includes('"cj2.'));
  verif(fr.length > 50 && !fr.some((x) => /\bpaires?\b/i.test(x)), '« article », jamais « paire » dans un texte visible');

  console.log(`\n${ko ? '❌' : '✅'} audit-compta-juste-2 : ${ok} ✓, ${ko} ✗`);
  if (process.argv.includes('--prouve') && !process.env.CJ_SRC && !process.env.CJ_REGLE) await prouver();
  process.exit(ko ? 1 : 0);
})();

// ── Les mutations : chacune doit rendre l'audit ROUGE ─────────────────────
// Le dossier de mutation : un lien vers chaque entrée de src/, le fichier muté seul copié (ses imports résolus vers src/).
async function prouver() {
  const MUT = [
    ['sortieSansVente.js', "if (!k || !MOTIFS_SORTIE.includes(motif) || vendu === true || vendu == null) return null;", "if (!k || !MOTIFS_SORTIE.includes(motif)) return null;", 'un article vendu (ou pas su) sort sans vente'],
    ['sortieSansVente.js', 'if (c == null) { sansPrix += 1; g.sansPrix += 1; } else', 'if (c == null) { total += 0; } else', '« sans prix » tu (rendu 0)'],
    ['tarifsAbonnements.js', 'for (const t of T) if (t.depuis <= ym) m = t.montant;', 'm = T[T.length - 1].montant;', 'le passé au tarif actuel'],
    ['tarifsAbonnements.js', 'depuis < deb ||', '', 'un tarif avant le début accepté'],
    ['abattementCharges.js', "const verdict = pct >= ABATTEMENT_VENTE ? 'depasse' : partiel ? 'passu' : 'sous';", "const verdict = pct >= ABATTEMENT_VENTE ? 'depasse' : 'sous';", '« sous » affirmé sur un minimum'],
    ['abattementCharges.js', 'export const ABATTEMENT_VENTE = 71;', 'export const ABATTEMENT_VENTE = 50;', 'abattement faux'],
    ['journalPrixAchat.js', "if (!CLES_PRIX_JOURNAL.includes(k) || !estObjet(avant) || !estObjet(apres)) return [];", "if (!CLES_PRIX_JOURNAL.includes(k) || !estObjet(apres)) return [];\n  avant = avant || {};", 'avant illisible noté comme un changement'],
    ['journalPrixAchat.js', "const recu = !!(f && f.buyPriceSource === 'recu' && (a0.buyPriceSource !== 'recu' || str(a0.buyPriceRecuTx) !== str(f.buyPriceRecuTx)));", "const recu = !!(f && f.buyPriceSource === 'recu');", 'un prix tapé dit « du reçu »'],
    ['journalPrixAchat.js', 'for (const l of (Array.isArray(lignes) ? lignes : [])) { const s = JSON.stringify(l); if (!vus.has(s)) { vus.add(s); base.push(l); } }', 'for (const l of (Array.isArray(lignes) ? lignes : [])) base.unshift(l);', 'journal réécrit (plus append-only)'],
    ['coutRetours.js', "if (c == null) R.nonRevenus.sansPrix += 1; else R.nonRevenus.centimes += c;", "if (c != null) R.nonRevenus.centimes += c;", 'non revenu sans prix tu'],
    ['coutRetours.js', 'if (remise) { R.remis.n += 1; return; }', '', 'un article revenu compté en perte'],
    ['moyenPaiementAchat.js', "const juste = Number.isSafeInteger(paye) ? total === paye : false;", "const juste = true;", 'somme du moyen de paiement jamais vérifiée'],
    ['moyenPaiementAchat.js', "return 'autre';\n};", "return 'carte';\n};", 'moyen inconnu deviné en carte'],
    ['banque/rapprochement.js', "achats.filter((a) => a && a.horsBanque !== true).filter(valide)", "achats.filter(valide)", 'porte-monnaie proposé en face d’un débit'],
    ['douaneAchat.js', 'if (!d.valide) return null;', '', 'douane illisible lue 0'],
    ['douaneAchat.js', 'if (!d.saisie) return achat;', 'if (!d.saisie) return Math.round(Number(achat) * 120) / 100;', 'douane devinée (20 %)'],
    ['ventePersonnelle.js', "return ids.size ? (id) => ids.has(String(id)) : null;", "return (id) => true;", 'toutes les ventes sorties sans son choix'],
    ['REGLE', "if (l && perso(l.id)) { personnelles.push(l); return false; } return true;", "return true;", 'la vente personnelle reste dans le CA'],
  ];
  let rouges = 0;
  for (const [f, de, vers, nom] of MUT) {
    let env = {}, nettoyer = () => {};
    if (f === 'REGLE') {
      const t = fs.readFileSync(REGLE, 'utf8');
      if (!t.includes(de)) { console.log(`  ⚠️ mutation introuvable : ${nom}`); continue; }
      const tmp = path.join(path.dirname(REGLE), `.mut-${process.pid}-ventes-regle.js`);
      fs.writeFileSync(tmp, t.replace(de, vers));
      env = { CJ_REGLE: tmp }; nettoyer = () => fs.rmSync(tmp, { force: true });
    } else {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cj2-'));
      const parties = f.split('/');
      const monter = (base, rel) => {
        for (const e of fs.readdirSync(path.join(SRC, rel))) {
          const cible = path.join(SRC, rel, e), ici = path.join(base, rel, e);
          if (parties.length > 1 && rel === '' && e === parties[0]) { fs.mkdirSync(ici); monter(base, parties[0]); continue; }
          fs.symlinkSync(cible, ici);
        }
      };
      monter(dir, '');
      const ici = path.join(dir, f);
      const t = fs.readFileSync(path.join(SRC, f), 'utf8');
      fs.rmSync(ici, { force: true });
      if (!t.includes(de)) { console.log(`  ⚠️ mutation introuvable : ${nom}`); fs.rmSync(dir, { recursive: true, force: true }); continue; }
      fs.writeFileSync(ici, t.replace(de, vers));
      env = { CJ_SRC: dir }; nettoyer = () => fs.rmSync(dir, { recursive: true, force: true });
    }
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, ...env }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    const pourquoi = ((r.stdout || '').split('\n').find((x) => x.includes('❌')) || '').trim().slice(0, 110);
    console.log(`  ${rouge ? '🔴' : '🟢 (NE ROUGIT PAS)'} ${nom}${pourquoi ? ' — ' + pourquoi : ''}`);
    nettoyer();
  }
  console.log(`--prouve : ${rouges}/${MUT.length} mutations rouges`);
  if (rouges !== MUT.length) { ko++; process.exitCode = 1; }
}
