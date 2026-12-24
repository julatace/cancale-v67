#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  AUDIT — L'APERÇU DE L'APP COMPLÈTE DANS L'EXTENSION, À 9,99 € VINTED (24 déc. 2026)
//          node scripts/audit-apercu-app-extension.cjs [--racine=<arbre>] [--prouve]
// ════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//   O  QUI : `apercuApp` n'existe qu'à la portée 'extension' (`droits.app`, 9,99 € Vinted) ; complète, aperçu (Gratuit),
//      eBay, pas su ⇒ null.
//   N  NEUTRE : l'aperçu ne dépend QUE de la portée — deux vendeurs aux données différentes reçoivent EXACTEMENT le même
//      objet ; ses seuls nombres sont des constantes (version, 3 lignes vides, la courbe de décor, le prix de l'offre) ;
//      le module ne lit rien (ni base, ni réseau). Aucun calcul réservé à 19,99 € n'est envoyé.
//   F  FLOU ET INERTE déclarés, les trois tuiles (bénéfice, stock, statistiques), la cible 19,99 € (`pro`).
//   P  LE PRIX du bouton : `PRIX_PRO_CENTIMES` (api/_lib/plan-offres.js), « Passer à 19,99 € » en français.
//   T  LES TEXTES : cinq langues, tirés des fichiers de traduction de l'app (src/i18n/langues/*/finEssai.js).
//   R  LA ROUTE : `mode=abonnement` (api/compte.js) rend sa réponse par `avecApercuApp(...)`.
//   S  LA SPÉCIFICATION pour le train extension existe et nomme le champ et ses gardes.
// `--prouve` : chaque mutation doit rendre l'audit ROUGE. Données inventées.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const ARGS = process.argv.slice(2);
const RACINE = path.resolve((ARGS.find((a) => a.startsWith('--racine=')) || '').slice(9) || path.join(__dirname, '..'));
const sansCom = (s) => String(s || '').replace(/\/\*[\s\S]*?\*\//g, ' ').split('\n')
  .map((l) => (/^\s*\/\//.test(l) ? '' : l.replace(/(^|[^:'"`\\])\/\/\s.*$/, '$1'))).join('\n');
const LANGUES = ['fr', 'en', 'es', 'it', 'de'];
const SPEC = 'docs/passation/2026-12-24-fin-essai-apercu-extension.md';

async function verifier(racine, { muet = false, mutation = null } = {}) {
  let ko = 0;
  const dit = (bon, quoi, det) => { if (!bon) ko++; if (!muet || !bon) console.log(`${bon ? '✅' : '❌'} ${quoi}${!bon && det !== undefined ? ' — ' + JSON.stringify(det).slice(0, 300) : ''}`); };
  const lire = (p) => { let t = ''; try { t = fs.readFileSync(path.join(racine, p), 'utf8'); } catch (_) {} if (mutation && mutation.fichier === p) t = t.split(mutation.de).join(mutation.vers); return t; };
  const miroir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-apercu-app-'));
  for (const m of ['api/_lib/apercu-app.js', 'api/_lib/plan-offres.js', ...LANGUES.map((l) => `src/i18n/langues/${l}/finEssai.js`)]) { fs.mkdirSync(path.dirname(path.join(miroir, m)), { recursive: true }); fs.writeFileSync(path.join(miroir, m), lire(m)); }
  fs.writeFileSync(path.join(miroir, 'package.json'), '{"type":"module"}');
  let A = null, O = null;
  try { A = await import(pathToFileURL(path.join(miroir, 'api/_lib/apercu-app.js')).href + '?m=' + Math.random()); O = await import(pathToFileURL(path.join(miroir, 'api/_lib/plan-offres.js')).href + '?m=' + Math.random()); }
  catch (e) { dit(false, 'les modules se chargent', String(e.message)); }
  if (A && O) {
    for (const app of ['complete', 'apercu', 'ebay', undefined, null, 'EXTENSION']) dit(A.apercuAppDe({ droits: { app } }) === null, `O portée ${JSON.stringify(app)} : pas d’aperçu`);
    dit(A.apercuAppDe({}) === null && A.apercuAppDe(null) === null, 'O droits absents (pas su) : pas d’aperçu');
    const v1 = { droits: { app: 'extension' }, plan: 'extension', quotas: { a: 3 }, comptesVinted: [{ id: 1 }], benefice: 1234.5, stock: 87, statistiques: { ventes: [1, 2, 3] }, finEssai: '2026-12-27T10:00:00Z' };
    const v2 = { droits: { app: 'extension' }, plan: 'extension', quotas: { a: 0 }, comptesVinted: [], benefice: 9, stock: 2, statistiques: { ventes: [] } };
    const a1 = A.apercuAppDe(v1), a2 = A.apercuAppDe(v2);
    dit(!!a1 && JSON.stringify(a1) === JSON.stringify(a2), 'N deux vendeurs aux données différentes : le MÊME aperçu', [a1 && JSON.stringify(a1).slice(0, 120), a2 && JSON.stringify(a2).slice(0, 120)]);
    if (a1) {
      const nombres = []; const tour = (x, ch) => { if (typeof x === 'number') nombres.push([ch, x]); else if (x && typeof x === 'object') for (const [k, v] of Object.entries(x)) tour(v, ch + '.' + k); };
      tour(a1, '');
      const permis = (ch, x) => (ch === '.version' && x === 1) || (ch === '.prix.centimes' && x === O.PRIX_PRO_CENTIMES) || (/^\.tuiles\.\d+\.lignes$/.test(ch) && x === 3) || /^\.tuiles\.\d+\.points\.\d+$/.test(ch);
      const autres = nombres.filter(([ch, x]) => !permis(ch, x));
      dit(!autres.length, 'N ses seuls nombres sont des constantes (version, 3 lignes, courbe de décor, prix de l’offre)', autres);
      const courbe = (a1.tuiles.find((t) => t.forme === 'courbe') || {}).points;
      dit(JSON.stringify(courbe) === JSON.stringify(A.COURBE_DECOR), 'N la courbe est le décor fixe', courbe);
      dit(a1.flou === true && a1.inerte === true, 'F flou et inerte déclarés');
      dit(JSON.stringify(a1.tuiles.map((t) => t.cle)) === '["benefice","stock","statistiques"]', 'F trois tuiles : bénéfice, stock, statistiques', a1.tuiles.map((t) => t.cle));
      dit(a1.cible === 'pro' && O.PRIX_PRO_CENTIMES === 1999 && a1.prix.centimes === O.PRIX_PRO_CENTIMES && a1.prix.devise === 'EUR', 'P la cible et son prix : 19,99 € (`PRIX_PRO_CENTIMES`)', a1.prix);
      dit(String((a1.textes.fr || {}).passer).replace(/\s/g, ' ') === 'Passer à 19,99 €', 'P « Passer à 19,99 € »', a1.textes.fr);
      for (const l of LANGUES) {
        const t = a1.textes[l] || {};
        const vides = ['titre', 'benefice', 'stock', 'statistiques', 'passer', 'pourquoi'].filter((k) => !String(t[k] || '').trim() || /\{prix\}/.test(String(t[k])));
        dit(!vides.length && /19[,.]99/.test(String(t.passer)), `T ${l} : six textes, le prix posé`, { vides, passer: t.passer });
      }
    }
  }
  const src = sansCom(lire('api/_lib/apercu-app.js'));
  dit(!/fetch\(|supabase|lireTout|process\.env|regleDuVendeur|req\b/.test(src), 'N le module ne lit rien (ni base, ni réseau, ni requête)');
  dit(LANGUES.every((l) => new RegExp(`from '\\.\\./\\.\\./src/i18n/langues/${l}/finEssai\\.js'`).test(src)), 'T les textes viennent des fichiers de traduction de l’app');
  const compte = sansCom(lire('api/compte.js'));
  const iAbo = compte.indexOf('async function abonnement(');
  const corps = iAbo >= 0 ? compte.slice(iAbo, compte.indexOf('\nasync function ', iAbo + 10) > 0 ? compte.indexOf('\nasync function ', iAbo + 10) : undefined) : '';
  dit(/return repondre\(res, 200, avecApercuApp\(\{/.test(corps) && /import \{ avecApercuApp \} from '\.\/_lib\/apercu-app\.js'/.test(compte), 'R `mode=abonnement` rend sa réponse par `avecApercuApp`');
  const spec = lire(SPEC);
  dit(/apercuApp/.test(spec) && /droits\.app/.test(spec) && /inert/.test(spec) && /vinted-sync-extension/.test(spec), 'S la spécification du train extension nomme le champ, la portée, l’inertie', SPEC);
  fs.rmSync(miroir, { recursive: true, force: true });
  return ko;
}

const MUTATIONS = [
  { nom: 'l’aperçu pour toutes les portées', fichier: 'api/_lib/apercu-app.js', de: 'if (app !== PORTEE_APERCU_APP) return null;', vers: '' },
  { nom: 'une donnée du vendeur glissée dans l’aperçu', fichier: 'api/_lib/apercu-app.js', de: 'return Object.freeze({ version: 1,', vers: 'return Object.freeze({ benefice: corps.benefice, version: 1,' },
  { nom: 'la courbe tirée de ses ventes', fichier: 'api/_lib/apercu-app.js', de: "forme: 'courbe', points: COURBE_DECOR", vers: "forme: 'courbe', points: [0.1, 0.9]" },
  { nom: 'le prix de 9,99 € au bouton', fichier: 'api/_lib/apercu-app.js', de: 'centimes: PRIX_PRO_CENTIMES, devise', vers: 'centimes: 999, devise' },
  { nom: 'la route ne pose plus l’aperçu', fichier: 'api/compte.js', de: 'return repondre(res, 200, avecApercuApp({', vers: 'return repondre(res, 200, ({' },
  { nom: 'un texte allemand vide', fichier: 'src/i18n/langues/de/finEssai.js', de: '"apercuext.stock": "Bestand"', vers: '"apercuext.stock": ""' },
];

(async () => {
  if (ARGS.includes('--prouve')) {
    let rouges = 0;
    for (const m of MUTATIONS) { const k = await verifier(RACINE, { muet: true, mutation: m }); console.log(`${k > 0 ? '✅ rouge' : '❌ RESTÉ VERT'} — mutation : ${m.nom}`); if (k > 0) rouges++; }
    console.log(`\n${rouges}/${MUTATIONS.length} mutations rendent l’audit rouge`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const ko = await verifier(RACINE);
  console.log(ko ? `\n❌ ${ko} contrôle(s) rouge(s)` : '\n✅ l’aperçu de l’app complète est neutre, flouté, inerte, à 9,99 € Vinted seulement');
  process.exit(ko ? 1 : 0);
})();
