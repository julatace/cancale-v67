// ════════════════════════════════════════════════════════════════════════════
//  « MESSAGES AUX FAVORIS → VENTES OBTENUES » (21 nov., ext. 5.420) — la règle <favoris-ventes-regle>
//  EXÉCUTE la règle telle qu'elle est dans src/favorisVentes.js ET dans vinted-sync-extension/background.js :
//   V1. les deux copies sont identiques (`--recopie` la refait dans background.js) ;
//   V2. attribution PAR IDENTITÉ : 50 annonces au même titre, une seule vendue ⇒ seule l'annonce du message compte ;
//   V3. la fenêtre de 14 j (15 j ⇒ « sans contact ») et l'envoi APRÈS la vente ⇒ rien ;
//   V4. MÊME ACHETEUR, lu des deux côtés (28 déc.) : un autre acheteur ⇒ « sans contact » ; acheteur pas lu d'un côté ⇒
//       ni attribuée ni « sans contact » : `aVerifier` (le « au moins ») ;
//   V5. répartition : message seul · message + offre acceptée · offre de l'acheteur · sans contact ;
//   V6. date incertaine ⇒ dans aucune fenêtre, comptée à part (« au moins ») ;
//   V7. moins de 3 cas ⇒ délai, remise et taux `null` (« — ») ; 3 cas ⇒ valeurs exactes, le délai en MÉDIANE ;
//   V8. entonnoir par compte et par version, envois « auto » comptés ; bénéfice partiel dit.
//  `--prouve` : chaque mutation de la règle rend l'audit rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm');
const { execFileSync } = require('child_process');
const R = path.join(__dirname, '..');
const F_SRC = path.join(R, 'src', 'favorisVentes.js'), F_BG = path.join(R, 'vinted-sync-extension', 'background.js');
const DEB = '// <favoris-ventes-regle>', FIN = '// </favoris-ventes-regle>';
const bloc = (s) => { const a = s.indexOf(DEB), b = s.indexOf(FIN); return a >= 0 && b > a ? s.slice(a, b + FIN.length) : null; };
const args = process.argv.slice(2);
if (args.includes('--recopie')) {
  const b = bloc(fs.readFileSync(F_SRC, 'utf8'));
  let bg = fs.readFileSync(F_BG, 'utf8');
  if (bloc(bg)) bg = bg.replace(bloc(bg), b);
  else { const ancre = '// </favoris-perso-regle>'; if (!bg.includes(ancre)) { console.log('ancre absente'); process.exit(1); } bg = bg.replace(ancre, ancre + '\n// 5.420 (`favorisreponses`) : LA règle des ventes obtenues par les messages aux favoris — copie de src/favorisVentes.js.\n' + b); }
  fs.writeFileSync(F_BG, bg); console.log('✅ bloc <favoris-ventes-regle> recopié dans background.js'); process.exit(0);
}
const MUTATIONS = {
  identite: ["if (!e || String(e.i || '') !== item) continue;", 'if (!e) continue;'],
  fenetre: ['ts - t > FV_JOURS * 864e5', 'ts - t > 400 * 864e5'],
  apres: ['if (t == null || t > ts ||', 'if (t == null ||'],
  acheteur: ["if (fvId(e.a) !== ach) continue;", ''],
  acheteurRequis: ["if (!ach) return null;", ''],
  aVerifier: ["if (!e && fvAVerifier(v, E)) { aVerifier += 1; continue; }", ''],
  mediane: ['const dm = fvMediane(att.delais);', 'const dm = moyenne(att.delais);'],
  incertaine: ["if (ts == null || v.dateSure === false) { if (contactees.has(String(v.item))) incertaines += 1; continue; }", 'if (ts == null) continue;'],
  troisCas: ['(l.length >= FV_MIN_CAS ?', '(l.length >= 1 ?'],
  offre: ["e.oa ? 'message_offre' : e.ob ? 'offre_acheteur'", "e.ob ? 'offre_acheteur' : e.oa ? 'message_offre'"],
  // 29 déc. (revue favoris) : un taux sur deux populations (vente d'un envoi d'avant la fenêtre) ; une vente sans annonce jetée sans trace.
  populations: ["if (dans(fvNum(e.t))) { for (const g of groupes(e)) ajouter(g, 'ventes'); } else anterieures += 1;", "for (const g of groupes(e)) ajouter(g, 'ventes');"],
  offresRelues: ["if ((e.o === 1 || e.o === true) && (fvNum(e.r) > 0 || fvNum(e.l) > 0)) ajouter(g, 'offresRelues');", "if (e.o === 1 || e.o === true) ajouter(g, 'offresRelues');"],
  nonJugees: ['auMoins: aVerifier > 0 || incertaines > 0 || nonJugees > 0,', 'auMoins: aVerifier > 0 || incertaines > 0,'],
};
if (args.includes('--prouve')) {
  let rates = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouge = false;
    try { execFileSync(process.execPath, [__filename, `--mutation=${m}`], { stdio: 'pipe', timeout: 60000 }); } catch (e) { rouge = e.status === 1; }
    console.log(`${rouge ? '✅' : '❌'} mutation ${m} ⇒ ${rouge ? 'rouge' : 'RESTE VERT'}`);
    if (!rouge) rates++;
  }
  process.exit(rates ? 1 : 0);
}
let ok = 0, ko = 0;
const dit = (b, quoi, d) => { if (b) { ok++; console.log('  ✅ ' + quoi); } else { ko++; console.log('  ❌ ' + quoi + (d ? ' — ' + String(d).slice(0, 300) : '')); } };
const src = fs.readFileSync(F_SRC, 'utf8'), bg = fs.readFileSync(F_BG, 'utf8');
dit(bloc(src) && bloc(bg) && bloc(src) === bloc(bg), 'V1 le bloc est le même dans src/favorisVentes.js et background.js (--recopie)');
let B = bloc(src) || '';
const mut = (args.find((a) => a.startsWith('--mutation=')) || '').slice(11);
if (mut) { const [x, y] = MUTATIONS[mut]; if (!B.includes(x)) { console.log('mutation introuvable ' + mut); process.exit(2); } B = B.replace(x, y); }
const ctx = {}; vm.createContext(ctx); vm.runInContext(B + '\n;globalThis.__f = { attribuerVentesFavoris };', ctx);
const { attribuerVentesFavoris: A } = ctx.__f;
const J = 864e5, T0 = Date.UTC(2026, 10, 1), de = T0 - 30 * J, a = T0 + 30 * J;
// V2 : 50 annonces identiques (le titre n'est jamais lu), un message sur l'annonce 1007, la vente de 1007 et de 1008.
{
  const envois = [{ t: T0, k: 'u1', i: '1007', a: '501', compte: 'c1' }];
  const ventes = Array.from({ length: 50 }, (_, n) => ({ item: String(1000 + n), titre: 'Nike Air Max 90 T42', acheteur: '501', ts: n === 7 || n === 8 ? T0 + 2 * J : null, dateSure: n === 7 || n === 8 })).filter((v) => v.ts);
  const r = A({ envois, ventes, de, a });
  dit(r.attribuees.n === 1 && r.repartition.message_seul === 1 && r.repartition.sans_contact === 1, 'V2 seule la vente de l’annonce du message est attribuée (identité, jamais le titre)', JSON.stringify(r.repartition));
}
// V3 : 14 j oui, 15 j non ; envoi après la vente ⇒ rien.
{
  const r = A({ envois: [{ t: T0, i: '1', a: '9', compte: 'c' }, { t: T0, i: '2', a: '9', compte: 'c' }, { t: T0 + 3 * J, i: '3', a: '9', compte: 'c' }], ventes: [{ item: '1', acheteur: '9', ts: T0 + 14 * J - 1000 }, { item: '2', acheteur: '9', ts: T0 + 15 * J }, { item: '3', acheteur: '9', ts: T0 + 2 * J }], de, a });
  dit(r.repartition.message_seul === 1 && r.repartition.sans_contact === 2, 'V3 fenêtre de 14 jours, et un message parti APRÈS la vente n’en est pas la cause', JSON.stringify(r.repartition));
}
// V4 : MÊME acheteur, lu des deux côtés — 1 vendu à 77 (le destinataire) ⇒ attribuée ; 2 vendu à 88 ⇒ « sans contact » ;
// 3 (envoi sans destinataire lu), 4 (vente sans acheteur lu) et 5 (ni l'un ni l'autre : deux « pas lu » ne font pas un « même ») ⇒ « à vérifier », ni attribuées ni « sans contact ».
{
  const r = A({ envois: [{ t: T0, i: '1', a: '77' }, { t: T0, i: '2', a: '77' }, { t: T0, i: '3' }, { t: T0, i: '4', a: '77' }, { t: T0, i: '5' }], ventes: [{ item: '1', ts: T0 + J, acheteur: '77' }, { item: '2', ts: T0 + J, acheteur: '88' }, { item: '3', ts: T0 + J, acheteur: '88' }, { item: '4', ts: T0 + J }, { item: '5', ts: T0 + J }], de, a });
  dit(r.attribuees.n === 1 && r.repartition.sans_contact === 1 && r.aVerifier === 3 && r.attribuees.auMoins === true, 'V4 même article ET même acheteur : un AUTRE acheteur ⇒ sans contact ; acheteur pas lu d’un côté ⇒ « à vérifier » (au moins), jamais attribuée', JSON.stringify({ n: r.attribuees.n, p: r.repartition, v: r.aVerifier }));
}
// V5 : les catégories.
{
  const r = A({ envois: [{ t: T0, i: '1', a: '5' }, { t: T0, i: '2', a: '5', oa: 1, ob: 1 }, { t: T0, i: '3', a: '5', ob: 1 }], ventes: [{ item: '1', acheteur: '5', ts: T0 + J }, { item: '2', acheteur: '5', ts: T0 + J }, { item: '3', acheteur: '5', ts: T0 + J }, { item: '4', acheteur: '5', ts: T0 + J }], de, a });
  const p = r.repartition;
  dit(p.message_seul === 1 && p.message_offre === 1 && p.offre_acheteur === 1 && p.sans_contact === 1, 'V5 message seul · message + offre acceptée · offre de l’acheteur · sans contact', JSON.stringify(p));
}
// V6 : date incertaine.
{
  const r = A({ envois: [{ t: T0, i: '1', a: '5' }], ventes: [{ item: '1', acheteur: '5', ts: T0 + J, dateSure: false }, { item: '9', ts: null }], de, a });
  dit(r.incertaines === 1 && r.attribuees.n === 0 && r.repartition.sans_contact === 0, 'V6 une vente sans date sûre n’entre dans aucune fenêtre, comptée à part si l’annonce a été contactée', JSON.stringify(r));
}
// V7 : 2 cas ⇒ null ; 3 cas ⇒ délai MÉDIAN (2, 4, 9 j ⇒ 4 j ; la moyenne dirait 5) et remise exacts.
{
  const E = [{ t: T0, i: '1', a: '5' }, { t: T0, i: '2', a: '5' }, { t: T0, i: '3', a: '5' }];
  const V2 = [{ item: '1', acheteur: '5', ts: T0 + 2 * J, montant: 45, prixAnnonce: 50 }, { item: '2', acheteur: '5', ts: T0 + 4 * J, montant: 40, prixAnnonce: 50 }];
  const r2 = A({ envois: E, ventes: V2, de, a });
  dit(r2.attribuees.delaiMedianJours === null && r2.attribuees.remiseMoyennePct === null && r2.tauxVente === 67 && A({ envois: E.slice(0, 2), ventes: V2, de, a }).tauxVente === null, 'V7 moins de 3 cas ⇒ délai, remise et taux « — » (le taux sur 3 contacts existe : 67 %)', JSON.stringify(r2.attribuees));
  const r3 = A({ envois: E, ventes: V2.concat([{ item: '3', acheteur: '5', ts: T0 + 9 * J, montant: 50, prixAnnonce: 50 }]), de, a });
  dit(r3.attribuees.delaiMedianJours === 4 && r3.attribuees.delaiN === 3 && r3.attribuees.remiseMoyennePct === 10 && r3.tauxVente === 100 && r3.attribuees.ca === 135, 'V7 3 cas ⇒ délai MÉDIAN 4 j (sur 3), remise moyenne 10 %, CA 135 €', JSON.stringify(r3.attribuees));
}
// V8 : entonnoir par compte et par version, auto, bénéfice partiel.
{
  const envois = [{ t: T0, i: '1', a: '5', k: 'u1', compte: 'A', r: T0 + 1000, l: T0 + 2000, au: 1 }, { t: T0, i: '2', a: '5', k: 'u2', compte: 'B', l: T0 + 1000 }, { t: T0, i: '3', a: '5', k: 'u1', compte: 'A', oa: 1, o: 1, r: T0 + 5 }, { t: T0 - 60 * J, i: '4', a: '5', k: 'u1', compte: 'A' }];
  const r = A({ envois, ventes: [{ item: '1', acheteur: '5', ts: T0 + J, compte: 'A', montant: 30, benefice: 10 }, { item: '3', acheteur: '5', ts: T0 + J, compte: 'A', montant: 30, benefice: null }], de, a });
  dit(r.total.contactes === 3 && r.parCompte.A.contactes === 2 && r.parCompte.B.contactes === 1 && r.parVersion.u1.ventes === 2 && r.parVersion.u2.ventes === 0, 'V8 entonnoir par compte et par version (un envoi hors fenêtre ne compte pas)', JSON.stringify(r.parVersion));
  dit(r.total.reponses === 2 && r.total.relues === 3 && r.total.offresAcceptees === 1 && r.total.auto === 1 && r.attribuees.auto === 1 && r.total.offres === 1, 'V8 réponses sur les fils relus, offres envoyées et acceptées, envois automatiques comptés', JSON.stringify(r.total));
  dit(r.attribuees.benefice === 10 && r.attribuees.beneficePartiel === true && r.attribuees.beneficeN === 1, 'V8 bénéfice des ventes attribuées : « au moins », sur 1 des 2', JSON.stringify(r.attribuees));
  const sans = A({ envois, ventes: null, de, a });
  dit(sans.attribuees === null && sans.repartition === null && sans.total.contactes === 3, 'V8 ventes pas lues ⇒ « pas su » (null), jamais 0');
}
// V9 (29 déc., revue favoris) : 10 messages partis il y a 10 j (hors fenêtre de 7 j) donnent 5 ventes cette semaine, 3 messages
// de la semaine n'en donnent aucune ⇒ le taux ne mêle jamais les deux populations (jamais 167 %) ; les 5 ventes restent
// « obtenues », comptées à part (`anterieures`), et aucune clé d'entonnoir n'a de ventes sans contacts.
{
  const d7 = T0 - 7 * J, a7 = T0;
  const vieux = Array.from({ length: 10 }, (_, n) => ({ t: T0 - 10 * J, i: String(100 + n), a: String(500 + n), k: 'u0', compte: 'c' }));
  const neufs = Array.from({ length: 3 }, (_, n) => ({ t: T0 - 2 * J, i: String(200 + n), a: String(600 + n), k: 'u1', compte: 'c' }));
  const ventes = Array.from({ length: 5 }, (_, n) => ({ item: String(100 + n), acheteur: String(500 + n), ts: T0 - J }));
  const r = A({ envois: vieux.concat(neufs), ventes, de: d7, a: a7 });
  const fausses = Object.values(r.parVersion).filter((o) => o.ventes > o.contactes).length;
  dit(r.total.contactes === 3 && r.total.ventes === 0 && (r.tauxVente == null || r.tauxVente <= 100) && r.attribuees.n === 5 && r.anterieures === 5 && fausses === 0,
    'V9 taux de vente : ventes et contacts de la MÊME population (les ventes d’envois plus anciens comptées à part, jamais un taux > 100 %)', JSON.stringify({ t: r.total, taux: r.tauxVente, n: r.attribuees.n, ant: r.anterieures }));
}
// V11 (29 déc.) : les offres acceptées ne sont sues que sur un fil relu ⇒ `offresRelues` (2 offres, 1 fil relu).
{
  const r = A({ envois: [{ t: T0, i: '1', a: '5', o: 1, l: T0 + 5, oa: 1 }, { t: T0, i: '2', a: '5', o: 1 }], ventes: [], de, a });
  dit(r.total.offres === 2 && r.total.offresRelues === 1 && r.total.offresAcceptees === 1, 'V11 offres acceptées : couverture = offres dont le fil est relu (1 sur 2)', JSON.stringify(r.total));
}
// V10 (29 déc.) : une vente de la fenêtre dont l'annonce n'est pas lue n'est plus jetée sans trace ⇒ comptée (`nonJugees`) et « au moins ».
{
  const r = A({ envois: [{ t: T0, i: '1', a: '5' }], ventes: [{ item: '1', acheteur: '5', ts: T0 + J }, { item: null, acheteur: '5', ts: T0 + J }], de, a });
  dit(r.attribuees.n === 1 && r.nonJugees === 1 && r.attribuees.auMoins === true, 'V10 une vente sans annonce lue ⇒ « N pas reliées », « au moins »', JSON.stringify({ n: r.attribuees.n, nj: r.nonJugees, am: r.attribuees.auMoins }));
}
console.log(`\n${ko ? '❌' : '✅'} audit-favoris-ventes : ${ok} vert(s), ${ko} rouge(s)`);
process.exit(ko ? 1 : 0);
