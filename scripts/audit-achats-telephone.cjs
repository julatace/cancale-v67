// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — ACHATS AU TÉLÉPHONE (26 déc. 2026) — Julien : « les achats retirés, je veux bien les voir aussi », « tu mets le point relais
//  d'arrivée », « pourquoi tu mets "détail pas encore lu" à chaque fois […] tu m'enlèves ça ».
//  EXÉCUTE src/achats/arriveeAchat.js (point de CETTE transaction, frise, groupes) et src/achats/achatsRetires.js (preuve, mois), sur 50
//  achats identiques INVENTÉS ; lit les textes des 5 langues et l'écran. `--mutation` ⇒ rouge ; `--racine <dossier>` : code d'avant ⇒ rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'); const { pathToFileURL } = require('url');
const iR = process.argv.indexOf('--racine'), RACINE = iR > 0 ? path.resolve(process.argv[iR + 1]) : path.join(__dirname, '..');
const lire = (r) => { try { return fs.readFileSync(path.join(RACINE, r), 'utf8'); } catch (_) { return ''; } };
const sansCom = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/[^\n]*/g, '$1');
const ARR = 'src/achats/arriveeAchat.js', RET = 'src/achats/achatsRetires.js', ONG = 'src/achats/ongletsAchats.js', V3 = 'src/natif/ecrans/AchatsV3.jsx', TEL = 'src/natif/ecrans/AchatsTel.jsx';
const charger = async (rel, muter) => { let s = lire(rel); if (!s) return null;
  if (muter) { if (s.split(muter[0]).length !== 2) throw new Error('ancre introuvable : ' + muter[0]); s = s.replace(muter[0], () => muter[1]); }
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-achtel-')); fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
  fs.writeFileSync(path.join(dir, 'm.js'), s.replace(/from '(\.[^']+)'/g, (m, p) => `from '${pathToFileURL(path.resolve(path.dirname(path.join(RACINE, rel)), p)).href}'`));
  return import(pathToFileURL(path.join(dir, 'm.js')).href); };
const NOW = Date.UTC(2026, 11, 26, 11), J = 86400000;
async function controles(mut = {}) {
  const ko = []; const ok = (c, m) => { if (!c) ko.push(m); };
  for (const lg of ['fr', 'en', 'es', 'it', 'de']) ok(!/av\.dest\.pas(Lu|Dit)/.test(sansCom(lire(`src/i18n/langues/${lg}/tableau.js`))), `T1 ${lg} : « Détail pas encore lu » / « Point pas encore dit » existe encore`);
  const E = sansCom(lire(V3)) + sansCom(lire(TEL));
  ok(!/raisonCourte|dest\.pas(Lu|Dit)|pointPasConnuCourt|'— · ' \+ ou/.test(E), 'T2 une rangée d’achat écrit encore qu’elle ne connaît pas son point');
  ok(/<Couverture c=\{couverturePoints\(/.test(E), 'T3 « connu pour N sur T » se dit une fois, en tête');
  const A = await charger(ARR, mut[ARR]), R = await charger(RET, mut[RET]), O = await charger(ONG, mut[ONG]);
  if (!A || !R) { ko.push('A0 src/achats/arriveeAchat.js ou achatsRetires.js absent'); return ko; }
  const PT = [{ nom: 'TABAC DU BANC', rue: '1 rue A', cp: '35000', ville: 'Rennes' }, { nom: 'SUPER EXEMPLE', rue: '2 rue B', cp: '35000', ville: 'Rennes' }, { nom: 'SUPER EXEMPLE', rue: '9 quai C', cp: '22100', ville: 'Dinan' }];
  const L = Array.from({ length: 50 }, (_, i) => { const p = i % 4 < 3 ? PT[i % 4] : null; return { cle: String(5000 + i), titre: 'Nike Dunk Low 42', prix: '30,00 €', t: NOW - i * J / 10, cat: 'route',
    ligne: { etape: { step: 2 }, destination: p ? { connu: true, sorte: 'relais', ...p, adresse: `${p.rue}, ${p.cp} ${p.ville}` } : { connu: false, raison: 'pas-lu' } } }; });
  ok(L.every((t, i) => { const x = A.lieuDArrivee(t.ligne), p = i % 4 < 3 ? PT[i % 4] : null; return p ? x && x.rue === p.rue && x.cp === p.cp : x === null; }), 'A1 50 achats identiques : chacun SON point, et rien pour celui dont rien n’est lu');
  const G = A.parPointDArrivee(L), gr = G.filter((g) => g.groupe);
  ok(gr.length === 3 && gr.every((g) => new Set(g.l.map((t) => t.ligne.destination.rue)).size === 1), `A2 trois points (deux « SUPER EXEMPLE » à deux adresses) : ${gr.length} groupes, attendu 3`);
  ok(G.reduce((n, g) => n + g.l.length, 0) === 50 && new Set(G.flatMap((g) => g.l.map((t) => t.cle))).size === 50, 'A3 aucun achat perdu ni redit par le groupement');
  ok(G.filter((g) => !g.groupe).every((g) => !g.lieu), 'A3 un achat au point pas lu n’est rangé sous aucun point');
  const cv = A.couverturePoints(L); ok(cv.connus === 38 && cv.total === 50 && cv.dire, `A4 couverture ${cv.connus}/${cv.total}, attendu 38/50`);
  ok(A.couperGroupes(G, 30).reduce((n, g) => n + g.l.length, 0) === 30, 'A5 « Voir plus » : 30 montrés');
  ok(A.friseAchat({ etape: { step: 1 } }).courant === 'paye' && A.friseAchat({ etape: { step: 2 } }).courant === 'route' && A.friseAchat({ etape: { step: 3 } }).courant === 'point' && A.friseAchat({ etape: { step: 4 } }).courant === 'retire' && !A.friseAchat({ etape: { step: 0 } }) && !A.friseAchat({ etape: { step: 1, retour: true } }), 'A6 la frise suit l’étape prouvée');
  const dom = { etape: { step: 2 }, destination: { connu: true, sorte: 'domicile' } }; ok(A.lieuDArrivee(dom).sorte === 'domicile' && A.itineraireArrivee(A.lieuDArrivee(dom)) === '' && !A.friseAchat(dom).cles.includes('retire'), 'A7 à domicile : ni point, ni itinéraire, ni « Retiré »');
  // Les retirés
  const tr = new Map([['N1', { etat: 'retire', etatAt: '2026-12-20T10:00:00Z' }], ['N2', { etat: 'disponible', etatAt: '2026-12-21T10:00:00Z' }]]);
  ok(R.preuveDuRetrait({ suivis: ['N1'], transp: tr }).source === 'transporteur', 'R1 le transporteur, par SON n°');
  ok(R.preuveDuRetrait({ suivis: ['N2'], transp: tr }) === null && R.preuveDuRetrait({}) === null, 'R2 rien sans preuve');
  ok(R.preuveDuRetrait({ suivis: ['N1'], transp: tr, livraison: 'domicile' }) === null, 'R3 livré à domicile n’est pas « retiré »');
  ok(R.preuveDuRetrait({ clic: '2026-12-22T10:00:00Z' }).source === 'clic' && R.preuveDuRetrait({ suivis: ['N3'], fins: new Map([['N3', { retire: true }]]) }).ms === null, 'R4 SON toucher ; une fin sans date lue n’invente pas la date');
  const fin = L.map((t, i) => ({ ...t, ligne: { ...t.ligne, etape: { step: 4, valide: i % 2 === 0 }, retrait: i < 40 ? { ms: i < 38 ? NOW - i * J : null, source: 'transporteur' } : null } }));
  const P = { cours: [{ cle: '7000', cat: 'confirmer', t: NOW, ligne: { statut: 'retirer', etape: { step: 3 }, retrait: { ms: NOW, source: 'clic' } } }], finalises: [...fin, fin[0]], annules: [{ cle: '8000', ligne: { retrait: { ms: NOW } } }], retours: [], retirer: [], verif: [] };
  const o = O.partagerOnglets({ ...P, finalises: fin }, NOW), rs = O.achatsRetires(P);
  ok(rs.length === 41 && new Set(rs.map((t) => t.cle)).size === 41 && !rs.some((t) => t.cle === '8000'), `R5 41 retirés, chacun une fois, aucun annulé : ${rs.length}`);
  { const tous = [...o.confirmer, ...o.termines, ...o.probables, ...o.annules, ...o.route, ...o.auPoint]; ok(o.retires === undefined && o.total === 52 && fin.every((t) => tous.filter((x) => x.cle === t.cle).length === 1), `R6 (30 déc.) plus de case « Retirés » : chaque retiré est À valider, Vente finalisée ou Sûrement finalisé, une fois ; le total reste ${o.total}, attendu 52`); }
  ok(o.auPoint.length === 0 && o.confirmer.some((t) => t.cle === '7000'), 'R7 retiré par SON toucher, Vinted pas relu : À confirmer, plus « au point »');
  const m = R.retiresParMois(rs); ok(m[0].mois === '2026-12' && m[1].mois === '2026-11' && m[m.length - 1].mois === '' && m.reduce((n, x) => n + x.l.length, 0) === 41, 'R8 par mois, le plus récent d’abord, sans date à la fin');
  ok(/ONGLETS_TELEPHONE/.test(E) && !O.ONGLETS_TELEPHONE.includes('retires') && !O.ONGLETS_ACHATS.includes('retires') && !O.ONGLETS_ACHATS.includes('tous'), 'R9 (30 déc., Julien : « il y a pas de retiré juste ») ni « Retirés » ni « Tous », au téléphone ET à l’ordinateur');
  return ko;
}
(async () => {
  const ko = await controles();
  for (const k of ko) console.log('  ❌ ' + k); console.log(ko.length ? `❌ audit-achats-telephone : ${ko.length} écart(s)` : '✅ audit-achats-telephone');
  let rates = 0;
  if (process.argv.includes('--mutation')) for (const [nom, m] of Object.entries({
    'point du voisin': { [ARR]: ['  if (!b) return null;', "  if (!b) return { sorte: 'relais', nom: 'Point habituel', brut: 'Point habituel', rue: '1 rue A', cp: '35000', ville: 'Rennes', lieu: '', adresse: '1 rue A, 35000 Rennes' };"] },
    'groupe par nom seul': { [ARR]: ['adresse: x.adresse, pointId: x.pointId, sorte: x.sorte, transporteur', "adresse: '35000 Rennes', pointId: '', sorte: x.sorte, transporteur"] },
    'disponible = retiré': { [RET]: ["(t.etat === 'retire' || t.etat === 'livre')", '(t.etat)'] }, 'domicile = retiré': { [RET]: ["if (livraison === 'domicile') return null;", ''] },
    'redit deux fois': { [ONG]: [' || vus.has(String(t.cle))) continue;', ') continue;'] }, 'compté en plus': { [ONG]: ['n.termines + n.probables +', 'n.termines + n.retires + n.probables +'] }, 'deux cases': { [ONG]: ['!attendValidation(t) && !retire(t)', '!attendValidation(t)'] } })) {
    const k = await controles(m); if (!k.length) rates++; console.log((k.length ? '  ✅ rouge : ' : '  ❌ PASSE : ') + nom); }
  process.exit(ko.length || rates ? 1 : 0);
})();
