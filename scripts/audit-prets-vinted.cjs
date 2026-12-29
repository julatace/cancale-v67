// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — « PRÊTS, D'APRÈS VINTED » (26 déc. 2026) — Julien : « dans les achats, on voit jamais les à retirer ».
//  EXÉCUTE src/colis/pretsVinted.js, src/achats/ongletsAchats.js et api/_lib/retrait-colis.js (`retirerPublie`, le widget) sur des cas
//  INVENTÉS (50 articles identiques), et lit le branchement de `pickupUnion` (une seule règle : Achats, Aujourd'hui, widget).
//  `--mutation` : chaque règle affaiblie ⇒ rouge. `--racine <dossier>` : sur le code d'avant ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'); const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine'), RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const REGLE = 'src/colis/pretsVinted.js', ONG = 'src/achats/ongletsAchats.js', RET = 'api/_lib/retrait-colis.js';
const J = 86400000, NOW = Date.UTC(2026, 11, 26, 11);
const charger = async (rel, muter = null) => { let s = lire(rel); if (!s) return null;
  if (muter) { if (s.split(muter[0]).length !== 2) throw new Error('ancre de mutation introuvable : ' + muter[0]); s = s.replace(muter[0], () => muter[1]); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-prets-')); fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, 'm.js'), s.replace(/from '(\.[^']+)'/g, (m, p) => `from '${pathToFileURL(path.resolve(path.dirname(path.join(RACINE, rel)), p)).href}'`));
  return import(pathToFileURL(path.join(dir, 'm.js')).href); };
async function controles(mut = {}) {
  const ko = []; const ok = (c, m) => { if (!c) ko.push(m); };
  const M = await charger(REGLE, mut[REGLE]); if (!M) return ['A0 src/colis/pretsVinted.js absent : un achat que Vinted dit prêt, sans n°, n’est montré ni compté nulle part'];
  const a = (i, o = {}) => ({ tx: String(9000 + i), uid: i % 2 ? 'B' : 'A', achatMs: NOW - (5 + i / 100) * J, arriveeMs: null, borneMs: null, luMs: NOW - 3600000, ...o });
  const L50 = Array.from({ length: 50 }, (_, i) => a(i));
  let r = M.pretsVinted({ achats: [...L50, ...L50.slice(0, 5)], maintenant: NOW });
  ok(r.n === 50 && new Set(r.prets.map((x) => x.tx)).size === 50, `A1 50 achats identiques, 5 lus deux fois : ${r.n} comptés, attendu 50 (par n° de transaction)`);
  r = M.pretsVinted({ achats: L50, montres: new Set(['9000', '9001']), finis: new Set(['9002', '9003', '9004']), maintenant: NOW });
  ok(r.n === 45 && !r.prets.some((x) => ['9000', '9001'].includes(x.tx)), `A2 déjà une vraie carte ⇒ absent ; retiré prouvé ⇒ absent : ${r.n}, attendu 45`);
  ok(!r.prets.concat(r.vieux).some((x) => ['9002', '9003', '9004'].includes(x.tx)), 'A2 un retiré prouvé ne revient pas');
  r = M.pretsVinted({ achats: L50, orphelins: ['A', 'A', ''], maintenant: NOW });
  ok(r.n === 47 && r.doubles === 3 && r.prets.length === 50, `A3 trois colis comptés sans achat relié : ${r.n} comptés + ${r.doubles} « peut-être déjà au-dessus », attendu 47 + 3`);
  ok(r.prets.filter((x) => !x.compte && x.uid === 'A').length >= 2, 'A3 le doute reste dans le compte du colis');
  r = M.pretsVinted({ achats: [a(1)], orphelins: ['A', 'A'], maintenant: NOW }); ok(r.n === 1, 'A3 un colis d’un AUTRE compte n’enlève rien');
  r = M.pretsVinted({ achats: [a(0, { arriveeMs: NOW - 21 * J }), a(1, { arriveeMs: NOW - 19 * J }), a(2, { borneMs: NOW - 22 * J }), a(3, { achatMs: NOW - 31 * J }), a(4, { achatMs: NOW - 25 * J }), a(5, { achatMs: null })], maintenant: NOW });
  ok(r.vieux.map((x) => x.tx).join() === '9000,9002,9003' && r.n === 3, `A4 plus de 20 jours après l’arrivée ⇒ à vérifier, hors compte : ${r.vieux.map((x) => x.tx).join()}`);
  { const L3 = [a(0, { lieu: 'Tabac, 2 rue du Banc, 35000 Rennes', nom: 'Pull' }), a(2, { lieu: 'Autre, 9 quai du Test, 35000 Rennes', nom: 'Pull' }), a(4, { lieu: 'Autre, 9 quai du Test', nom: 'Veste Exemple' })];
    let q = M.pretsVinted({ achats: L3, orphelins: [{ uid: 'A', lieu: 'TABAC, 2 RUE DU BANC, 35000 RENNES', nom: '' }], maintenant: NOW });
    ok(q.n === 2 && q.prets.find((x) => x.tx === '9000').compte === false && q.prets.find((x) => x.tx === '9000').dejaVu === true, 'A6 un colis sans achat relié, à la même rue : c’est l’achat de cette rue qui n’est pas compté deux fois');
    q = M.pretsVinted({ achats: L3, orphelins: [{ uid: 'A', lieu: 'Agence, 1 rue Ailleurs', nom: 'Veste Exemple' }], maintenant: NOW });
    ok(q.n === 2 && q.prets.find((x) => x.tx === '9004').compte === false, 'A7 l’e-mail de CE n° nomme l’article : lui d’abord');
    q = M.pretsVinted({ achats: L3, orphelins: [{ uid: 'A', lieu: '', nom: 'Pull' }], maintenant: NOW });
    ok(q.n === 2 && !q.prets.some((x) => x.dejaVu), 'A8 deux achats du même nom : aucun n’est désigné'); }
  ok(M.ageLecture(NOW - 3 * J, NOW) === 3 && M.ageLecture(NOW - 5 * 3600000, NOW) == null && M.ageLecture(null, NOW) == null, 'A5 lecture de plus de 24 h ⇒ son âge ; moins, ou pas su ⇒ rien');
  // L'onglet d'Achats : le même nombre, chaque achat une fois.
  const O = await charger(ONG, mut[ONG]);
  const t = (i, compte) => ({ cle: String(i), cat: 'confirmer', t: NOW - 5 * J, ligne: { statut: 'retirer', etape: { step: 3 }, pretVinted: compte == null ? null : { compte } } });
  const P = { cours: [...Array.from({ length: 50 }, (_, i) => t(i, i < 47)), t(60, null), { cle: '61', cat: 'autre', t: NOW, ligne: { statut: 'paye', etape: { step: 1, aVerifier: true } } }], finalises: [], annules: [], retours: [], retirer: [{ compte: true }, { compte: true }], verif: [] };
  const o = O.partagerOnglets(P, NOW);
  ok(o.n.retirer === 49 && o.n.aVerifier === 2 && o.n.route === 0, `B1 onglet « À retirer » : ${o.n.retirer} (2 cartes + 47), à vérifier ${o.n.aVerifier}, en route ${o.n.route} — attendu 49, 2, 0`);
  ok(o.total === 52, `B2 la somme : ${o.total}, attendu 52 : les 52 achats, chacun une fois (27 déc. : les 2 cartes sans achat relié SONT deux des « peut-être en double », avant comptées deux fois)`);
  ok((o.prets || []).length === 50, 'B3 les 50 se voient');
  // Le widget (la publication de l'app) : le même nombre ; passé son dernier jour, à vérifier ; sorti s'il est retiré depuis.
  const W = await charger(RET, mut[RET]);
  const tup = (i, fin) => ['', 0, '', 'v:A:' + i, 0, '', '', 'Article', fin];
  const w = W.retirerPublie({ total: 4, colis: [tup(1, NOW + J), tup(2, NOW + 9 * J), tup(3, NOW - 1), tup(4, NOW + J)], aVerifier: 0, at: NOW }, NOW, '2026-12-26', (id) => id === 'v:A:4');
  ok(w && w.n === 2 && w.aVerifier === 1 && w.sortis === 1, `C1 widget : ${w && w.n} à retirer, ${w && w.aVerifier} à vérifier, ${w && w.sortis} sorti — attendu 2, 1, 1`);
  const C = sansCom(mut.compta ? lire('src/ecrans/Comptabilite.jsx').replace(mut.compta[0], mut.compta[1]) : lire('src/ecrans/Comptabilite.jsx'));
  ok(/total:\s*emailList\.length \+ extra\.length \+ prets21\.n/.test(C), 'D1 `pickupUnion.total` (Aujourd’hui, onglet, badge, publication) compte les prêts');
  ok(/pickupUnion\.extra\.map\(tupleVinted\), pickupUnion\.pretsVinted\.prets\.filter\(\(x\) => x\.compte\)/.test(C), 'D2 la liste publiée (widget) les porte, comptés seulement');
  ok(/montres: montres21/.test(C) && /finis: finis21/.test(C) && /orphelins: (?:\[\.\.\.)?emailList/.test(C) && /achats: vintedToPickup\.map/.test(C) && /convDe21\.get\(String\(o\.conversation_id/.test(C), 'D3 règle nourrie par les identités : cartes montrées, fins, colis non reliés, au point d’après Vinted');
  const V3 = sansCom(lire('src/natif/ecrans/AchatsV3.jsx')); ok(!/data-av-propose|atel\.cestLui|apt-propose/.test(V3) && /const gauche = photo \?/.test(V3), 'Q1 (Julien : « ne demande pas si c’est l’achat ») aucune photo proposée, aucune question : la photo d’un achat prouvé, ou rien');
  ok(/conversationVinted\(mail\) \|\| \(prevLigne/.test(lire('api/email-inbound.js')), 'Q2 l’e-mail qui porte le n° ET la conversation prouve l’achat');
  const S = lire('api/_lib/statuts-regle.js'); const f = /const isAtRelayStatus = (.*?);\n/.exec(S); const at = f ? eval(f[1]) : () => false;   // eslint-disable-line no-eval
  ok(at('Le colis est prêt à être retiré au point relais') && !at('Commande livrée !') && !at('Commande finalisée'), 'D4 « prêt à être retiré » oui ; « Commande livrée ! » n’est pas à retirer');
  return ko;
}
(async () => {
  const ko = await controles();
  for (const k of ko) console.log('  ❌ ' + k); console.log(ko.length ? `❌ audit-prets-vinted : ${ko.length} écart(s)` : '✅ audit-prets-vinted : même nombre partout, une fois chacun');
  let rates = 0;
  if (process.argv.includes('--mutation')) for (const [nom, m] of Object.entries({
    'doublon de transaction': { [REGLE]: ["if (!tx || vus.has(tx)) continue;", 'if (!tx) continue;'] }, 'retiré revient': { [REGLE]: ['(finis && finis.has(tx)) || ', ''] }, 'carte et ligne': { [REGLE]: [' || (montres && montres.has(tx))', ''] },
    'double compté': { [REGLE]: [' retirer(o.uid ?', ' (() => {})(o.uid ?'], }, 'même rue ignorée': { [REGLE]: ['ici.length ? ici[ici.length - 1] : ', ''] }, '20 jours': { [REGLE]: ['if (fin != null && maintenant > fin)', 'if (false)'] }, 'onglet sans les prêts': { [ONG]: ['comptes.length + pretsComptes', 'comptes.length'] },
    'douteux en route': { [ONG]: ['&& !douteux(t));', ');'] }, 'widget sans fin': { [RET]: ['if (Number(c[8]) > 0 && maintenant > Number(c[8]))', 'if (false)'] }, 'total sans les prêts': { compta: ['+ prets21.n }', '}'] } })) {
    const k = await controles(m); if (!k.length) rates++; console.log((k.length ? '  ✅ rouge : ' : '  ❌ PASSE : ') + nom); }
  process.exit(ko.length || rates ? 1 : 0);
})();
