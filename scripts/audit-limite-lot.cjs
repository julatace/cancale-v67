// ════════════════════════════════════════════════════════════════════════════
//  AUDIT — LA DATE LIMITE DANS « CHOISIR CE QUI PART » (12 déc., lot colis)
//  Mesuré au banc tout-imprimer (données inventées) : la feuille du lot disait « dans 6 j » sur une date ESTIMÉE
//  (vente + 7 j, aucun e-mail de bordereau) — Ventes disait « vers le 18 déc. » pour la même vente — et aurait dit
//  « en retard » une estimation dépassée (§5 : une estimation n'est qu'un plancher, jamais un retard). La limite LUE
//  d'une vente Vestiaire n'y était pas dite du tout.
//  Ce que l'audit EXÉCUTE (`limiteLigneLot`, src/lotSelection.js, avec les VRAIES limites de api/_lib/limite-envoi.js) :
//   L1 estimée à venir ⇒ « vers le {jour} », jamais « dans N j » ;
//   L2 estimée dépassée ⇒ « date estimée dépassée », jamais « en retard », jamais urgente ;
//   L3 lue dépassée ⇒ « en retard », urgente ; lue aujourd'hui avec heure ⇒ « avant {heure} » ; demain ; dans N j ;
//   L4 Vestiaire (instant lu, `limiteDepuisInstant`) ⇒ une limite LUE ;
//   L5 rien de lisible ⇒ null (rien n'est dit, jamais « dans NaN j ») ;
//   L6 la feuille du lot appelle LA règle (plus de « dans ${j} j » ni « en retard » écrits à la main) ;
//   L7 chaque clé existe dans les 5 langues.
//  `--prouve` : la règle réaffaiblie (l'estimée traitée comme lue) doit rougir.
// ════════════════════════════════════════════════════════════════════════════
const fs = require('fs'), path = require('path'), os = require('os'), { pathToFileURL } = require('url');
const R = path.join(__dirname, '..');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d ? ' — ' + d : '')); };

async function juger(srcLot) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-limlot-'));
  const f = path.join(tmp, 'lotSelection.mjs'); fs.writeFileSync(f, srcLot);
  const { limiteLigneLot } = await import(pathToFileURL(f).href);
  const L = await import(pathToFileURL(path.join(R, 'api', '_lib', 'limite-envoi.js')).href);
  const res = { ko: 0 };
  const d = (c, m, x) => { if (!c) res.ko++; if (res.log) dit(c, m, x); };
  res.log = srcLot === SRC;
  const H = 3600e3, J = 24 * H;
  const now = Date.parse('2026-12-12T10:00:00Z');
  // L1 — vente d'il y a 1 jour, aucun e-mail : estimée, à venir.
  const e1 = L.limiteExpedition({ date: new Date(now - 1 * J).toISOString() }, null, now);
  const x1 = limiteLigneLot(e1);
  d(e1.limite === 'estimee' && x1 && x1.cle === 'impr.lim.versLe' && /^\d{4}-\d{2}-\d{2}$/.test(x1.jour) && !x1.urgent, 'L1 estimée à venir ⇒ « vers le {jour} »', JSON.stringify(x1));
  // L2 — vente d'il y a 10 jours, aucun e-mail : estimée dépassée.
  const e2 = L.limiteExpedition({ date: new Date(now - 10 * J).toISOString() }, null, now);
  const x2 = limiteLigneLot(e2);
  d(x2 && x2.cle === 'impr.lim.estimeeDepassee' && x2.urgent === false, 'L2 estimée dépassée ⇒ « date estimée dépassée », jamais « en retard »', JSON.stringify(x2));
  // L3 — limites LUES dans l'e-mail du bordereau.
  const lue = (dl) => limiteLigneLot(L.limiteExpedition({ date: new Date(now - 2 * J).toISOString() }, { dateLimite: dl }, now));
  const x3a = lue('10/12/2026');
  d(x3a && x3a.cle === 'impr.lim.retard' && x3a.urgent === true, 'L3 lue dépassée ⇒ « en retard », urgente', JSON.stringify(x3a));
  const x3b = lue('12/12/2026 à 18:00');
  d(x3b && (x3b.cle === 'impr.lim.avant' || x3b.cle === 'impr.lim.aujourdhui') && x3b.urgent, 'L3 lue aujourd’hui ⇒ « avant {heure} » / « aujourd’hui »', JSON.stringify(x3b));
  const x3c = lue('13/12/2026'); d(x3c && x3c.cle === 'impr.lim.demain', 'L3 lue demain ⇒ « demain »', JSON.stringify(x3c));
  const x3d = lue('16/12/2026'); d(x3d && x3d.cle === 'impr.lim.dans' && x3d.n === 4, 'L3 lue dans 4 j ⇒ « dans 4 j »', JSON.stringify(x3d));
  // L4 — Vestiaire : un instant lu.
  const x4 = limiteLigneLot(L.limiteDepuisInstant(new Date(now + 3 * J).toISOString(), now));
  d(x4 && x4.cle === 'impr.lim.dans' && x4.n === 3, 'L4 Vestiaire (limite lue) ⇒ « dans 3 j »', JSON.stringify(x4));
  const x4b = limiteLigneLot(L.limiteDepuisInstant(new Date(now - 2 * J).toISOString(), now));
  d(x4b && x4b.cle === 'impr.lim.retard', 'L4 Vestiaire dépassée (lue) ⇒ « en retard »', JSON.stringify(x4b));
  // L5 — rien de lisible.
  d(limiteLigneLot(null) === null && limiteLigneLot({ daysLeft: null, shipBy: null }) === null && limiteLigneLot(L.limiteExpedition({ date: 'pas une date' }, null, now)) === null, 'L5 rien de lisible ⇒ rien n’est dit');
  return res.ko;
}

const SRC = fs.readFileSync(path.join(R, 'src', 'lotSelection.js'), 'utf8');
(async () => {
  console.log('── La règle exécutée');
  if (!/export function limiteLigneLot/.test(SRC)) { dit(false, 'src/lotSelection.js exporte limiteLigneLot'); }
  else await juger(SRC);
  console.log('── La feuille du lot appelle la règle');
  const C = fs.readFileSync(path.join(R, 'src', 'ecrans', 'Comptabilite.jsx'), 'utf8').replace(/\/\/[^\n]*/g, '');
  const i = C.indexOf("titre={tr('impr.choisirTitre')}");
  const bloc = i > 0 ? C.slice(Math.max(0, i - 12000), i) : '';
  dit(/const limite = \(l\) =>[^\n]*limiteLigneLot\(/.test(C) || /limiteLigneLot\(lim\)/.test(bloc), 'L6 « Choisir ce qui part » passe par limiteLigneLot');
  dit(!/t: `dans \$\{j\} j`/.test(bloc) && !/t: 'en retard'/.test(bloc), 'L6 plus de « dans ${j} j » ni « en retard » écrits à la main dans la feuille');
  dit(/limiteDepuisInstant\(l\.v\.limite\)/.test(bloc), 'L6 la limite LUE de Vestiaire est dite');
  console.log('── Les cinq langues');
  const cles = ['versLe', 'estimeeDepassee', 'retard', 'avant', 'aujourdhui', 'demain', 'dans'].map((k) => 'impr.lim.' + k);
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = fs.readFileSync(path.join(R, 'src', 'i18n', 'langues', l, 'impression.js'), 'utf8');
    const manque = cles.filter((k) => !t.includes(`"${k}"`));
    dit(!manque.length, `L7 ${l} : les 7 clés`, manque.join(', '));
  }
  if (process.argv.includes('--prouve')) {
    console.log('── Mutation : l’estimée traitée comme lue');
    const mute = SRC.replace("if (lim.limite === 'estimee') {", "if (false) {");
    const n = mute === SRC ? -1 : await juger(mute);
    dit(n > 0, 'la règle réaffaiblie rougit', n < 0 ? 'motif absent' : `${n} rouge(s)`);
  }
  console.log(ko ? `\n❌ audit-limite-lot : ${ko} rouge(s), ${ok} vert(s)` : `\n✅ audit-limite-lot : ${ok} verts`);
  process.exit(ko ? 1 : 0);
})();
