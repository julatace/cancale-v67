// AUDIT : « Bien démarrer sur eBay » en 3 étapes et « eBay à jour » (23 déc., lot ebay-bases) — src/ebay/demarrage.js (le vrai module).
//   node scripts/audit-ebay-demarrage.cjs            (le dépôt)
//   node scripts/audit-ebay-demarrage.cjs --prouve   (chaque mutation doit rougir)
// On exige :
//   D1 pas relié ⇒ étape 1 à faire, 2 et 3 en attente ; relié ⇒ fait ;
//   D2 règles de vente : lues et complètes ⇒ fait ; retour manquant ⇒ à faire (« retour ») ; pas su ⇒ « passu », jamais fait ;
//   D3 importer : PLUSIEURS comptes — fait seulement quand CHAQUE compte a ses annonces ET ses ventes finies ; un compte en pause ⇒ pause ;
//   D4 « depuis le » = la borne la plus RÉCENTE des comptes (un total ne remonte pas plus loin que le moins couvert) ; une borne inconnue ⇒ null ;
//   D5 prochain appel : annonces avant ventes, compte par compte ; un compte en pause n'est pas relancé seul ;
//   D6 lignes `import_ebay*` : l'historique et l'import d'annonces ne se confondent pas (compteDeLigne) ;
//   D7 « eBay à jour » : la lecture la plus ANCIENNE des comptes ; un compte jamais lu ⇒ null (pas su) ;
//   D8 registre : comptes déconnectés exclus, principal sous-entendu ; lecture ratée ⇒ null ; en cours ⇒ undefined ;
//   D9 import fini mais liste qui a bougé ⇒ `incomplet` dit.
const path = require('path'), fs = require('fs'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const F = 'src/ebay/demarrage.js';

async function verifier(fichier) {
  const out = []; let ko = 0;
  const dit = (c, m, d) => { out.push((c ? 'OK  ' : 'KO  ') + m + (c || d === undefined ? '' : '  → ' + String(d).slice(0, 240))); if (!c) ko++; };
  let M; try { M = await import(pathToFileURL(fichier).href + '?t=' + Math.random()); } catch (e) { dit(false, 'le module se charge', e.message); return { ko, out }; }
  const pol = { retour: [{ id: 1 }], expedition: [{ id: 2 }], activees: true };
  const K = 'bbbbbbbbbbbbbbbb';
  const A = (id, o) => ({ id, ...o }), V = (id, o) => ({ id, ...o });
  const imp = (rA, rV, comptes = ['principal', K]) => M.importsParCompte(comptes, rA, rV);
  const etape = (args, cle) => M.etapesDemarrage(args).find((x) => x.cle === cle);

  let e = M.etapesDemarrage({ relie: false });
  dit(e[0].etat === 'afaire' && e[1].etat === 'attente' && e[2].etat === 'attente', 'D1. pas relié ⇒ 1 à faire, 2 et 3 en attente', JSON.stringify(e));
  dit(etape({ relie: true, politiques: pol, imports: undefined }, 'relier').etat === 'fait', 'D1b. relié ⇒ étape 1 faite');
  dit(etape({ relie: null }, 'relier').etat === 'passu', 'D1c. registre pas su ⇒ « passu », jamais « à faire »');

  dit(etape({ relie: true, politiques: pol }, 'politiques').etat === 'fait', 'D2. règles lues et complètes ⇒ faites');
  const p2 = etape({ relie: true, politiques: { retour: [], expedition: [{}], activees: true } }, 'politiques');
  dit(p2.etat === 'afaire' && p2.manque[0] === 'retour', 'D2b. retour manquant ⇒ à faire (« retour »)', JSON.stringify(p2));
  dit(etape({ relie: true, politiques: null }, 'politiques').etat === 'passu', 'D2c. règles pas lues ⇒ « passu »');

  const finiA = { fini: 'true', complet: 'true', lues: '1200', total: '1200' }, finiV = (borne) => ({ fini: 'true', lus: '450', borne, raisonFin: 'ebay' });
  let i = imp([A('import_ebay_annonces', finiA), A('import_ebay_annonces_' + K, { ...finiA, lues: '30', total: '30' })], [V('import_ebay', finiV('2024-01-01T00:00:00.000Z'))]);
  dit(etape({ relie: true, politiques: pol, imports: i }, 'importer').etat !== 'fait', 'D3. un compte sans ventes importées ⇒ « importer » PAS fait', JSON.stringify(etape({ relie: true, politiques: pol, imports: i }, 'importer')));
  i = imp([A('import_ebay_annonces', finiA), A('import_ebay_annonces_' + K, { ...finiA, lues: '30', total: '30' })], [V('import_ebay', finiV('2024-01-01T00:00:00.000Z')), V('import_ebay_' + K, finiV('2025-06-01T00:00:00.000Z'))]);
  const d3 = etape({ relie: true, politiques: pol, imports: i }, 'importer');
  dit(d3.etat === 'fait' && d3.annonces === 1230 && d3.comptes === 2, 'D3b. chaque compte fini ⇒ fait, 1 230 annonces sur 2 comptes', JSON.stringify(d3));
  dit(M.demarrageFini(M.etapesDemarrage({ relie: true, politiques: pol, imports: i })), 'D3c. les trois faites ⇒ la carte se retire');
  const ip = imp([A('import_ebay_annonces', { ...finiA, fini: 'false', cause: 'ebay-freine' })], [], ['principal']);
  dit(etape({ relie: true, politiques: pol, imports: ip }, 'importer').etat === 'pause', 'D3d. eBay freine ⇒ « pause » (son geste : Réessayer)');

  dit(d3.depuis === '2025-06-01T00:00:00.000Z', 'D4. « depuis le » = la borne la plus récente des deux comptes', d3.depuis);
  const i4 = imp([A('import_ebay_annonces', finiA)], [V('import_ebay', { fini: 'true', lus: '0', borne: null })], ['principal']);
  dit(etape({ relie: true, politiques: pol, imports: i4 }, 'importer').depuis === null, 'D4b. borne inconnue ⇒ aucune date inventée');

  const i5 = imp([], [], ['principal', K]);
  dit(JSON.stringify(M.prochainAppel(i5)) === JSON.stringify({ compte: 'principal', action: 'importannonces' }), 'D5. rien commencé ⇒ annonces du principal d’abord', JSON.stringify(M.prochainAppel(i5)));
  const i5b = imp([A('import_ebay_annonces', finiA)], [], ['principal', K]);
  dit(JSON.stringify(M.prochainAppel(i5b)) === JSON.stringify({ compte: 'principal', action: 'historique' }), 'D5b. annonces finies ⇒ ses ventes ensuite', JSON.stringify(M.prochainAppel(i5b)));
  const i5c = imp([A('import_ebay_annonces', { fini: 'false', cause: 'base' })], [], ['principal', K]);
  dit(JSON.stringify(M.prochainAppel(i5c)) === JSON.stringify({ compte: K, action: 'importannonces' }), 'D5c. compte en pause sauté ⇒ le suivant', JSON.stringify(M.prochainAppel(i5c)));
  dit(M.prochainAppel(i) === null, 'D5d. tout fini ⇒ aucun appel');

  dit(M.compteDeLigne('import_ebay_annonces', 'import_ebay') === null && M.compteDeLigne('import_ebay_' + K, 'import_ebay') === K && M.compteDeLigne('import_ebay_annonces_' + K, 'import_ebay') === null, 'D6. l’historique et l’import d’annonces ne se confondent pas');

  const L = [{ id: 'ebay_listings', at: String(1000000) }, { id: 'ebay_listings_' + K, at: '2026-12-23T10:00:00.000Z' }];
  dit(M.fraicheurEbay(L, ['principal', K]) === 1000000, 'D7. « à jour » = la lecture la plus ancienne des comptes', M.fraicheurEbay(L, ['principal', K]));
  dit(M.fraicheurEbay([L[1]], ['principal', K]) === null, 'D7b. un compte jamais lu ⇒ pas su (null)');
  dit(M.minutesDepuis(Date.now() - 125000) === 2 && M.minutesDepuis(null) === null, 'D7c. il y a 2 min ; pas su ⇒ null');

  dit(JSON.stringify(M.comptesDuRegistre([{ c: [{ principal: true }, { cle: K }, { cle: 'cccccccccccccccc', deconnecteLe: 5 }] }])) === JSON.stringify(['principal', K]), 'D8. registre : déconnecté exclu');
  dit(M.comptesDuRegistre(null) === null && M.comptesDuRegistre(undefined) === undefined && JSON.stringify(M.comptesDuRegistre([])) === '["principal"]', 'D8b. pas su ⇒ null ; en cours ⇒ undefined ; vide ⇒ principal sous-entendu');
  dit(M.importsParCompte(['principal'], null, []) === null && M.importsParCompte(['principal'], undefined, []) === undefined, 'D8c. une lecture ratée ⇒ pas su, jamais « rien à importer »');

  const i9 = imp([A('import_ebay_annonces', { ...finiA, complet: 'false' })], [V('import_ebay', finiV('2024-01-01T00:00:00.000Z'))], ['principal']);
  dit(etape({ relie: true, politiques: pol, imports: i9 }, 'importer').incomplet === true, 'D9. liste qui a bougé pendant l’import ⇒ « incomplet » dit');
  return { ko, out };
}
const MUTATIONS = {
  'un-compte-suffit': ['if (etats.every((x) => x === \'fait\'))', 'if (etats.some((x) => x === \'fait\'))'],
  'borne-la-plus-ancienne': ['.sort().slice(-1)[0]', '.sort()[0]'],
  'pause-relancee': ["if (etatImportCompte(x) === 'pause') continue;", ''],
  'ventes-avant': ["if (!x.annonces || !x.annonces.fini) return { compte: x.compte, action: 'importannonces' };", ''],
  'passu-fait': ["out.push(e('politiques', 'passu'));", "out.push(e('politiques', 'fait'));"],
  'fraiche-plus-recente': ['min = min == null ? t : Math.min(min, t);', 'min = min == null ? t : Math.max(min, t);'],
  'jamais-lu-ok': ['if (!Number.isFinite(t)) return null;', 'if (!Number.isFinite(t)) continue;'],
  'deconnecte-garde': ['if (!objet(x) || x.deconnecteLe) continue;', 'if (!objet(x)) continue;'],
  'lecture-ko-vide': ['if (!Array.isArray(comptes) || !Array.isArray(rowsAnnonces) || !Array.isArray(rowsVentes)) return null;', 'if (!Array.isArray(comptes)) return null; rowsAnnonces = rowsAnnonces || []; rowsVentes = rowsVentes || [];'],
};
(async () => {
  const src = path.join(RACINE, F);
  if (!process.argv.includes('--prouve')) {
    const { ko, out } = await verifier(src); out.forEach((l) => console.log(l)); console.log(`\n${out.length - ko} contrôle(s) OK, ${ko} en échec`); process.exit(ko ? 1 : 0);
  }
  const t = fs.readFileSync(src, 'utf8'); let vertes = 0;
  for (const [m, [a, b]] of Object.entries(MUTATIONS)) {
    if (!t.includes(a)) { console.log(`KO  ${m} : ancre absente`); vertes++; continue; }
    const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ebd-')); const f = path.join(d, 'demarrage.mjs'); fs.writeFileSync(f, t.replace(a, b));
    const { ko } = await verifier(f); fs.rmSync(d, { recursive: true, force: true });
    console.log(`${ko ? 'OK ' : 'KO '} mutation « ${m} » : ${ko} rouge(s)`); if (!ko) vertes++;
  }
  console.log(`\n${Object.keys(MUTATIONS).length - vertes}/${Object.keys(MUTATIONS).length} mutations rougies`); process.exit(vertes ? 1 : 0);
})();
