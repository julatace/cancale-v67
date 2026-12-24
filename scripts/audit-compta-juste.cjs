// ═══════════════════════════════════════════════════════════════════════════
// AUDIT « COMPTA JUSTE » (24 déc. 2026) — propositions 152, 153, 155, 156, 158 validées par Julien.
// ═══════════════════════════════════════════════════════════════════════════
//  A. ACRE et taux daté (src/acre.js) : les DEUX exemples officiels de durée (guide Urssaf : 15 janv. 2024 ⇒
//     31 déc. 2024 ; service-public F11677 : début juillet ⇒ 30 juin suivant), la bascule du décret 2026-69 (avant /
//     depuis le 1er juillet 2026), l'ACRE seulement DITE (jamais déduite), le taux qui remonte seul après la fin, un
//     mois passé qui garde son taux, un taux posé à la main jamais remplacé, aucune écriture dans la règle.
//  B. Câblage : l'app (`tauxUrssaf(jour)`), la période URSSAF (`montantPeriodeUrssaf` accepte la règle datée), le
//     serveur (rappel et bilan : le taux de la PÉRIODE, les clés lues), la date de début écrite par SON geste seul.
//  C. Prorata de la première année (src/microEntreprise.js) : l'exemple officiel du BOFiP (12 juin, 203 jours,
//     65 000 € ⇒ 116 872 €), le plafond CGI 50-0 au prorata, la TVA ramenée à 365 jours, le jour manquant ⇒ rien,
//     les alertes (src/alertesSeuils.js) sur la même règle, le seuil majoré jamais proratisé.
//  D. Ventes à distance dans l'UE (src/ventesDistanceUE.js) : seulement les AUTRES pays de l'UE, 10 000,00 € pile
//     reste dessous, pays inconnu ⇒ « au moins » (jamais « sous »), l'an dernier compte, statut jamais deviné, marge.
//  `--prouve` : chaque mutation de la règle doit rendre l'audit ROUGE.
// Racine : `CJ_RACINE` (défaut : le dépôt) — c'est ce qui permet de rejouer l'audit sur l'arbre d'avant.
// ═══════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.CJ_RACINE || path.join(__dirname, '..');
const SRC = process.env.CJ_SRC || path.join(R, 'src');
let ok = 0, ko = 0;
const verif = (c, m) => { if (c) { ok++; } else { ko++; console.log('  ❌ ' + m); } };
const lire = (p) => { try { return fs.readFileSync(path.join(R, p), 'utf8'); } catch (_) { return ''; } };
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

async function charger(nom) {
  const p = path.join(SRC, nom);
  if (!fs.existsSync(p)) return null;
  try { return await import(pathToFileURL(p).href + '?t=' + Date.now()); } catch (e) { console.log('  ❌ ' + nom + ' ne se charge pas : ' + e.message); return null; }
}

(async () => {
  // ── A. ACRE ──────────────────────────────────────────────────────────────
  console.log('A. ACRE et taux daté');
  const A = await charger('acre.js');
  verif(!!A, 'src/acre.js absent');
  if (A) {
    verif(A.finAcre('2024-01-15') === '2024-12-31', 'guide Urssaf : 15 janv. 2024 ⇒ 31 déc. 2024 (rend ' + A.finAcre('2024-01-15') + ')');
    verif(A.finAcre('2026-07-01') === '2027-06-30', 'F11677 : début juillet ⇒ 30 juin suivant (rend ' + A.finAcre('2026-07-01') + ')');
    verif(A.finAcre('2026-06-30') === '2027-03-31', 'fin de trimestre : 30 juin 2026 ⇒ 31 mars 2027');
    verif(A.finAcre('2026-12') === '2027-09-30', 'le mois suffit (déc. 2026 ⇒ 30 sept. 2027)');
    verif(A.finAcre('2026-13-01') === null && A.finAcre('') === null && A.finAcre(null) === null, 'date illisible ⇒ null (jamais devinée)');
    verif(A.varianteAcre('2026-06-30') === 'avant' && A.varianteAcre('2026-07-01') === 'apres', 'décret 2026-69 : bascule au 1er juillet 2026');
    const ctx = { tauxBrut: '6,3', options: { acre: 'avant', liberatoire: 'non' }, debut: '2026-03-10' };
    verif(A.tauxEnVigueur({ ...ctx, jour: '2026-12-31' }).taux === 6.3, 'ACRE en cours (≤ 31 déc. 2026) ⇒ 6,3 %');
    const apres = A.tauxEnVigueur({ ...ctx, jour: '2027-01-01' });
    verif(apres.taux === 12.4 && apres.source === 'apresAcre', 'ACRE finie (1er janv. 2027) ⇒ le taux remonte SEUL à 12,4 % (rend ' + apres.taux + ')');
    verif(A.tauxDuMois(ctx, '2026-11') === 6.3 && A.tauxDuMois(ctx, '2027-02') === 12.4, 'un mois passé garde le taux de son époque, le mois suivant prend le plein');
    verif(A.tauxEnVigueur({ ...ctx, options: { acre: false }, jour: '2026-05-01' }).source === 'enregistre', 'ACRE pas dite ⇒ le taux enregistré (jamais déduite de la date)');
    verif(A.tauxEnVigueur({ tauxBrut: '6,3', options: { acre: 'avant' }, debut: null, jour: '2030-01-01' }).taux === 6.3, 'ACRE dite sans date de début ⇒ rien ne change');
    verif(A.tauxEnVigueur({ ...ctx, tauxBrut: '11', jour: '2027-06-01' }).taux === 11, 'un taux posé à la main n’est jamais remplacé');
    const apres2026 = { tauxBrut: '9,3', options: { acre: 'apres' }, debut: '2026-09-15' };
    verif(A.tauxEnVigueur({ ...apres2026, jour: '2027-06-30' }).taux === 9.3 && A.tauxEnVigueur({ ...apres2026, jour: '2027-07-01' }).taux === 12.4, 'début sept. 2026 (75 %) ⇒ 9,3 % jusqu’au 30 juin 2027, puis 12,4 %');
    verif(A.tauxEnVigueur({ tauxBrut: '9,3', options: { acre: 'avant' }, debut: '2026-09-15', jour: '2026-10-01' }).taux === 9.3, 'la date décide la variante (début sept. 2026 ⇒ 25 %, même si « avant » est coché)');
    verif(A.tauxEnVigueur({ tauxBrut: '7,3', options: { acre: 'avant', liberatoire: 'oui' }, debut: '2026-01-05', jour: '2027-01-02' }).taux === 13.4, 'versement libératoire gardé quand le taux remonte (13,4 %)');
    const corps = sansCommentaires(fs.readFileSync(path.join(SRC, 'acre.js'), 'utf8'));
    verif(!/\bsave\(|localStorage|fetch\(/.test(corps), 'la règle n’écrit rien (aucun save, localStorage, fetch)');
  }

  // ── B. Câblage ───────────────────────────────────────────────────────────
  console.log('B. Câblage');
  const app = sansCommentaires(lire('src/App.jsx'));
  verif(/const tauxUrssaf = \(jour\) => \{[\s\S]{0,400}tauxEnVigueur\(\{ tauxBrut: brut, options: load\('vrm_micro_options', null\), debut: load\('vrm_debut_activite', null\)/.test(app), 'App.jsx : `tauxUrssaf(jour)` passe par `tauxEnVigueur` (ACRE, date de début)');
  verif(/const t = typeof taux === 'function' \? taux\(yms\[0\]\) : taux;/.test(app), 'App.jsx : la période URSSAF prend le taux de SON premier mois');
  verif(/taux = tauxUrssaf, precompte = null/.test(app), 'App.jsx : le rappel URSSAF reçoit la règle datée par défaut');
  const regle = lire('api/_lib/urssaf-regle.js');
  verif(/typeof taux === 'function' \? taux\(yms\[0\]\) : taux/.test(regle), 'api/_lib/urssaf-regle.js refabriqué (le miroir porte la règle datée)');
  // Le miroir serveur EXÉCUTÉ : le rappel de janvier 2027 (décembre 2026, encore sous ACRE) au taux réduit ; celui de février
  // (janvier 2027, ACRE finie) au taux plein — jamais le taux du jour appliqué à une période passée.
  try {
    const U = await import(pathToFileURL(path.join(R, 'api', '_lib', 'urssaf-regle.js')).href + '?t=' + Date.now());
    if (A && typeof U.rappelUrssaf === 'function') {
      const ctx = { tauxBrut: '6,3', options: { acre: 'avant', liberatoire: 'non' }, debut: '2026-03-10' };
      const ligne = { at: Date.parse('2027-02-01T10:00:00Z'), sources: {}, mois: [{ ym: '2026-12', ca: 1000, n: 3 }, { ym: '2027-01', ca: 1000, n: 3 }] };
      const r1 = U.rappelUrssaf({ freq: 'mensuel', now: new Date(2027, 0, 2, 12), declare: {}, ligne: { ...ligne, at: Date.parse('2027-01-01T10:00:00Z') }, taux: (ym) => A.tauxDuMois(ctx, ym) });
      const r2 = U.rappelUrssaf({ freq: 'mensuel', now: new Date(2027, 1, 2, 12), declare: {}, ligne, taux: (ym) => A.tauxDuMois(ctx, ym) });
      verif(r1 && /63,00/.test(String(r1.sub || '')), 'serveur : décembre 2026 (sous ACRE) déclaré en janvier ⇒ 6,3 % (63,00 €) — rend « ' + (r1 && r1.sub) + ' »');
      verif(r2 && /124,00/.test(String(r2.sub || '')), 'serveur : janvier 2027 (ACRE finie) ⇒ 12,4 % (124,00 €) — rend « ' + (r2 && r2.sub) + ' »');
    }
  } catch (e) { verif(false, 'urssaf-regle.js ne s’exécute pas : ' + e.message); }
  const ru = sansCommentaires(lire('api/_lib/rappel-urssaf.js'));
  verif(/import \{ tauxDuMois \} from '\.\.\/\.\.\/src\/acre\.js'/.test(ru) && /taux: tauxDate\(mm\), precompte/.test(ru) && !/taux: tauxDe\(mm\.vinted_urssaf_taux\)/.test(ru), 'serveur : le rappel URSSAF prend le taux de la période (src/acre.js)');
  verif(/'vrm_micro_options', 'vrm_debut_activite'\]/.test(ru), 'serveur : le rappel lit l’ACRE et la date de début');
  const ap = sansCommentaires(lire('api/_lib/argent-passes.js'));
  verif(/tauxDuMois\(\{ tauxBrut: objet\(main\)\.vinted_urssaf_taux/.test(ap) && /'vrm_debut_activite'\]/.test(ap), 'serveur : le bilan du mois prend le taux de CE mois');
  verif(/debut: objet\(main\)\.vrm_debut_activite/.test(ap), 'serveur : les alertes de seuils reçoivent la date de début');
  const compta = sansCommentaires(lire('src/ecrans/Compta.jsx'));
  const saves = compta.match(/save\(CLE_DEBUT/g) || [];
  verif(saves.length === 1 && /const poserDebut = \(v\) => \{ const d = lireDebut\(v\); save\(CLE_DEBUT/.test(compta) && /onChange=\{\(e\) => poserDebut\(e\.target\.value\)\}/.test(compta), 'la date de début n’est écrite que par SON geste (le champ)');
  verif(/data-acre-fin=/.test(compta) && /tr\('compta\.acreSansDebut'\)/.test(compta), 'Compta dit la fin de l’ACRE, ou « — » sans date de début');
  verif(/jaugeSeuils\(\{ ligne, now, activite, debut: debutBrut \}\)/.test(compta), 'la jauge des seuils reçoit la date de début');
  const cal = lire('src/calendrierFiscal.js');
  verif(/const RE_YM = \/\^\\d\{4\}-\(0\[1-9\]\|1\[0-2\]\)\(-/.test(cal), 'le calendrier fiscal (CFE) lit aussi la date complète');

  // ── C. Prorata de la première année ──────────────────────────────────────
  console.log('C. Prorata (CGI 50-0, 293 B, BOFiP)');
  const M = await charger('microEntreprise.js');
  if (M && typeof M.joursActiviteAnnee === 'function') {
    verif(M.joursActiviteAnnee('2026-06-12', 2026).jours === 203, 'BOFiP : 12 juin ⇒ 203 jours');
    verif(Math.round(M.caRameneAnnee(65000, 203)) === 116872, 'BOFiP : 65 000 € sur 203 jours ⇒ 116 872 €');
    verif(M.joursActiviteAnnee('2025-03-01', 2026) === null, 'commencée avant ⇒ année entière');
    verif(M.joursActiviteAnnee('2026-06', 2026).manque === 'jour', 'mois seul ⇒ pas de prorata, dit');
    const ligne = (ca) => ({ at: Date.parse('2026-12-20T12:00:00Z'), sources: {}, mois: [{ ym: '2026-11', ca, n: 10 }] });
    const now = new Date(2026, 11, 20, 12);
    const J0 = M.jaugeSeuils({ ligne: ligne(40000), now });
    const J1 = M.jaugeSeuils({ ligne: ligne(40000), now, debut: '2026-09-01' });
    verif(J0.plafond.seuil === 203100 && J0.tva.etat === 'ok', 'sans date de début : rien ne change (plafond plein, TVA ok)');
    verif(J1.plafond.seuil === Math.round(203100 * 122 / 365), 'début 1er sept. ⇒ plafond × 122/365 (rend ' + J1.plafond.seuil + ')');
    verif(J1.tva.etat === 'ramene_depasse' && J1.tva.ramene === Math.round(40000 * 365 / 122 * 100) / 100, 'début 1er sept., 40 000 € ⇒ ramené à l’année au-dessus de 85 000 € : TVA au 1er janvier');
    const J2 = M.jaugeSeuils({ ligne: ligne(20000), now, debut: '2026-09-01' });
    verif(J2.tva.etat === 'ok' && J2.tva.ramene != null, 'ramené sous le seuil ⇒ « ok », le ramené dit');
    const J3 = M.jaugeSeuils({ ligne: ligne(95000), now, debut: '2026-09-01' });
    verif(J3.tva.etat === 'majore_depasse', 'le seuil majoré n’est jamais proratisé (l’année N se juge sans ajustement)');
    const J4 = M.jaugeSeuils({ ligne: ligne(40000), now, debut: '2026-09' });
    verif(J4.plafond.seuil === 203100 && J4.plafond.prorataManque === true, 'mois seul ⇒ plafond plein, « le jour manque »');
    const lignePrec = { at: Date.parse('2026-03-20T12:00:00Z'), sources: {}, mois: [{ ym: '2025-11', ca: 40000, n: 10 }, { ym: '2026-02', ca: 1000, n: 1 }] };
    const J5 = M.jaugeSeuils({ ligne: lignePrec, now: new Date(2026, 2, 20, 12), debut: '2025-09-01' });
    const J6 = M.jaugeSeuils({ ligne: lignePrec, now: new Date(2026, 2, 20, 12) });
    verif(J6.tva.etat !== 'due_depuis_janvier', 'sans date de début, 40 000 € l’an dernier ne rend pas la TVA due');
    verif(J5.tva.etat === 'due_depuis_janvier', 'l’année d’après : CA de création ramené > 85 000 € ⇒ TVA depuis janvier');
  } else verif(false, 'microEntreprise.js : `joursActiviteAnnee` absente (pas de prorata)');
  const AS = await charger('alertesSeuils.js');
  if (AS) {
    const ligne = { at: Date.parse('2026-12-20T12:00:00Z'), sources: {}, mois: [{ ym: '2026-11', ca: 80000, n: 10 }] };
    const al = AS.alertesSeuils({ ligne, now: new Date(2026, 11, 20, 12), regime: 'micro', debut: '2026-09-01' });
    const micro = al.find((a) => a.seuil === 'micro'), tva = al.find((a) => a.seuil === 'tva'), maj = al.find((a) => a.seuil === 'tvaMajore');
    verif(micro && micro.palier === 100 && micro.montant === Math.round(203100 * 122 / 365), 'alerte : plafond micro au prorata (dépassé à 80 000 € pour 122 jours)');
    verif(tva && tva.palier === 100, 'alerte : seuil de TVA au prorata');
    verif(maj && maj.montant === 93500, 'alerte : le seuil majoré reste plein');
    verif(!AS.alertesSeuils({ ligne, now: new Date(2026, 11, 20, 12), regime: 'micro' }).some((a) => a.seuil === 'micro'), 'alerte : sans date de début, rien ne change');
  }

  // ── D. Ventes à distance UE ──────────────────────────────────────────────
  console.log('D. Ventes à distance UE (10 000 €)');
  const V = await charger('ventesDistanceUE.js');
  verif(!!V, 'src/ventesDistanceUE.js absent');
  if (V) {
    const ts = (s) => new Date(s + 'T12:00:00').getTime();
    const vente = (tx, eur, cc, d = '2026-05-01') => ({ plateforme: 'Vinted', tx, eur, ts: ts(d) });
    const pays = { 1: { cc: 'IT' }, 2: { cc: 'DE' }, 3: 'FR', 4: { cc: 'US' }, 5: { cc: 'GB' } };
    const now = new Date(2026, 11, 20);
    const base = [vente(1, 6000), vente(2, 4000), vente(3, 50000), vente(4, 9000), vente(5, 9000)];
    const r = V.ventesDistanceUE({ lignes: base, paysVinted: pays, regime: 'micro', now });
    verif(r.etat === 'lu' && r.cur.c === 1000000 && r.cur.n === 2, 'seuls les AUTRES pays de l’UE comptent (IT + DE ; ni FR, ni US, ni GB)');
    verif(r.cur.verdict === 'proche', '10 000,00 € pile ne dépasse pas');
    const r2 = V.ventesDistanceUE({ lignes: [...base, vente(1, 0.01)], paysVinted: pays, regime: 'micro', now });
    verif(r2.cur.verdict === 'depasse', '10 000,01 € dépasse');
    const r3 = V.ventesDistanceUE({ lignes: [vente(1, 100), vente(9, 50)], paysVinted: pays, regime: 'micro', now });
    verif(r3.cur.verdict === null && r3.cur.inconnus.n === 1, 'pays inconnu ⇒ « au moins », jamais « sous »');
    const r4 = V.ventesDistanceUE({ lignes: [vente(1, 100)], paysVinted: pays, regime: 'micro', now });
    verif(r4.cur.verdict === 'sous', 'tout connu et sous le seuil ⇒ « sous »');
    const r5 = V.ventesDistanceUE({ lignes: [vente(1, 10500, 'IT', '2025-04-01')], paysVinted: pays, regime: 'micro', now });
    verif(r5.prec.verdict === 'depasse' && r5.depasse, 'dépassé l’an dernier ⇒ dit cette année');
    verif(V.ventesDistanceUE({ lignes: base, paysVinted: pays, regime: null, now }).etat === 'horsPro' && V.ventesDistanceUE({ lignes: base, paysVinted: pays, regime: 'particulier', now }).etat === 'horsPro', 'statut pas choisi ou particulier ⇒ rien de calculé');
    verif(V.ventesDistanceUE({ lignes: base, paysVinted: pays, regime: undefined, now }).etat === 'encours', 'statut pas encore lu ⇒ en cours');
    verif(V.ventesDistanceUE({ lignes: base, paysVinted: pays, regime: 'marge', now }).marge === true, 'régime de la marge ⇒ « à faire vérifier »');
    const ebay = [{ orderId: 'E1', fulfillmentStartInstructions: [{ shippingStep: { shipTo: { contactAddress: { countryCode: 'ES', city: 'Madrid' } } } }] }];
    const r6 = V.ventesDistanceUE({ lignes: [{ plateforme: 'eBay', tx: 'ebay:E1', eur: 300, ts: ts('2026-06-01') }], paysVinted: pays, ebay, regime: 'micro', now });
    verif(r6.cur.c === 30000 && r6.cur.par.ES, 'eBay : le pays de l’adresse de livraison');
  }

  // ── E. 161 : prix d'achat suspect ; 167 : écart de l'inventaire tournant en euros ──
  console.log('E. Prix d’achat suspect (161) · écart de l’inventaire tournant (167)');
  const P = await charger('prixAchatSuspect.js');
  verif(!!P, 'src/prixAchatSuspect.js absent');
  if (P) {
    verif(P.prixAchatSuspect(4500, { vente: 45 }) && P.prixAchatSuspect(4500, { vente: 45 }).raison === 'virgule', '4 500 € pour une vente à 45 € ⇒ « virgule oubliée ? »');
    verif(P.prixAchatSuspect(200, { vente: 60 }) && P.prixAchatSuspect(200, { vente: 60 }).raison === 'vente', '200 € pour 60 € vendus (> 3 fois) ⇒ question');
    verif(P.prixAchatSuspect(180, { vente: 60 }) === null, '180 € pour 60 € (3 fois pile) ⇒ aucune question');
    verif(P.prixAchatSuspect(50, { vente: 60, recu: 45 }) && P.prixAchatSuspect(50, { vente: 60, recu: 45 }).raison === 'recu', 'plus haut que le reçu ⇒ question');
    verif(P.prixAchatSuspect(500, {}) === null, 'rien à comparer ⇒ aucune question (jamais devinée)');
  }
  const sr = sansCommentaires(lire('src/SaisieRapide.jsx'));
  verif(/if \(q && suspects\[v\.tx\] !== m\) neufs\[v\.tx\]/.test(sr) && /for \(const \[v, m\] of ok\) onEnregistrer && onEnregistrer\(v, m\);/.test(sr), 'la question est posée UNE fois, puis le montant TAPÉ est enregistré tel quel');
  const IT = await charger('inventaireTournant.js');
  if (IT && typeof IT.valeurEcarts === 'function') {
    const prix = { 12: 60, 13: 154, 14: null };
    const e = IT.valeurEcarts(['a', 'b', 'c'], { numDe: (c) => ({ a: 12, b: 13, c: 14 })[c], prixDe: (n) => prix[n] });
    verif(e.n === 3 && e.centimes === 21400 && e.sansPrix === 1, '« 3 à chercher = 214 €, 1 sans prix »');
    verif(IT.valeurEcarts(['c'], { numDe: () => 14, prixDe: () => null }).centimes === null, 'aucun prix connu ⇒ « — », jamais 0');
  } else verif(false, 'inventaireTournant.js : `valeurEcarts` absente');
  verif(/prixDe=\{achatDuNumeroLu\}/.test(lire('src/ecrans/Stock.jsx')), 'le Stock passe le prix d’achat SAISI (`achatDuNumeroLu`)');

  console.log(`\n${ko ? '❌' : '✅'} audit-compta-juste : ${ok} ✓, ${ko} ✗`);
  if (process.argv.includes('--prouve') && !process.env.CJ_SRC) await prouver();
  process.exit(ko ? 1 : 0);
})();

// ── Les mutations : chacune doit rendre l'audit ROUGE ─────────────────────
async function prouver() {
  const FICHIERS = ['prixAchatSuspect.js', 'inventaireTournant.js', 'acre.js', 'profilFiscal.js', 'microEntreprise.js', 'sommeConnue.js', 'alertesSeuils.js', 'seuilsAnnee.js', 'ventesDistanceUE.js', 'lieuxVentes.js', 'lieuxTables.js'];
  const MUT = [
    ['acre.js', 'const qFin = q + 3;', 'const qFin = q + 4;', 'ACRE un trimestre trop long'],
    ['acre.js', "'avant' : 'apres'", "'apres' : 'avant'", 'bascule du décret inversée'],
    ['acre.js', 'acre: e.active ? e.variante : false', 'acre: e.variante', 'le taux ne remonte plus'],
    ['acre.js', "if (!e.dite || e.active == null || !tauxEstOfficiel(tauxBrut))", "if (!e.dite || e.active == null)", 'un taux à la main remplacé'],
    ['acre.js', "o.acre === true || o.acre === 'avant' || o.acre === 'apres'", "true", 'ACRE déduite sans qu’il l’ait dite'],
    ['microEntreprise.js', 'export const JOURS_PRORATA = 365;', 'export const JOURS_PRORATA = 366;', 'prorata sur 366'],
    ['microEntreprise.js', 'const plafondAn = crea && crea.jours ? seuilProratise(s.plafondVente, crea.jours) : s.plafondVente;', 'const plafondAn = s.plafondVente;', 'plafond plus proratisé'],
    ['alertesSeuils.js', "['tvaMajore', s.tvaMajore]", "['tvaMajore', pro(s.tvaMajore)]", 'seuil majoré proratisé'],
    ['ventesDistanceUE.js', 'out.c > SEUIL_VAD_UE_CENTIMES ?', 'out.c >= SEUIL_VAD_UE_CENTIMES ?', '10 000 € pile compté dépassé'],
    ['ventesDistanceUE.js', ": manque ? null : 'sous'", ": 'sous'", '« sous » affirmé sur un minimum'],
    ['ventesDistanceUE.js', "if (!REGIMES_PRO.includes(regime)) return { etat: 'horsPro' };", '', 'statut deviné'],
    ['prixAchatSuspect.js', 'if (v != null && m > v * FOIS_VENTE)', 'if (v != null && m > v * 30)', 'seuil de 3 fois affaibli'],
    ['inventaireTournant.js', 'return { n, centimes: connus ? centimes : null, sansPrix };', 'return { n, centimes, sansPrix };', '« pas su » rendu 0'],
  ];
  let rouges = 0;
  for (const [f, de, vers, nom] of MUT) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cj-'));
    for (const x of FICHIERS) fs.copyFileSync(path.join(SRC, x), path.join(dir, x));
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    if (!t.includes(de)) { console.log(`  ⚠️ mutation introuvable : ${nom}`); continue; }
    fs.writeFileSync(path.join(dir, f), t.replace(de, vers));
    const r = spawnSync(process.execPath, [__filename], { env: { ...process.env, CJ_SRC: dir }, encoding: 'utf8' });
    const rouge = r.status !== 0;
    if (rouge) rouges++;
    console.log(`  ${rouge ? '🔴' : '🟢 (NE ROUGIT PAS)'} ${nom}`);
    fs.rmSync(dir, { recursive: true, force: true });
  }
  console.log(`--prouve : ${rouges}/${MUT.length} mutations rouges`);
  if (rouges !== MUT.length) { ko++; }
}
