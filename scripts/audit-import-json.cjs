// ═══════════════════════════════════════════════════════════════════════════
// AUDIT : IMPORT D'UN FICHIER JSON EXPORTÉ D'UN AUTRE OUTIL (22 déc., lot bilan-vacances)
//         node scripts/audit-import-json.cjs   [--mutation=plat|liste|titre|numero|annuler]   [--prouve]
// ═══════════════════════════════════════════════════════════════════════════
// On EXÉCUTE la vraie lecture (src/importAchats.js `lireFichierAchats` → `lireJson`) puis la vraie règle d'import
// (src/importStock.js : colonnes, aperçu, écritures, annulation) sur un fichier INVENTÉ. On exige :
//   • un .json (tableau d'objets, ou objet qui en porte un) devient les mêmes lignes qu'un tableur, un objet imbriqué
//     s'écrit « parent.clé » ; un JSON qui n'est pas une liste d'objets ⇒ une erreur dite, aucune ligne ;
//   • les colonnes se reconnaissent (correspondance réglable ensuite, comme un tableur) ;
//   • rien n'est relié par ressemblance : deux objets au même titre et deux liens différents = deux articles ;
//     la même annonce deux fois = conflit ; une annonce déjà dans VRM = « déjà là » ;
//   • un N° déjà servi n'est JAMAIS réattribué (conflit) ; les N° neufs partent du plus haut, sans trou ;
//   • l'import est réversible (« Annuler cet import » retire ce qu'il a posé, rien d'autre).
// `--prouve` : chaque mutation doit rendre l'audit rouge.
'use strict';
const fs = require('fs'), path = require('path'), os = require('os'), { spawnSync } = require('child_process');
const { pathToFileURL } = require('url');
const R = process.env.VRM_RACINE || path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
const MUTATIONS = ['plat', 'liste', 'titre', 'numero', 'annuler'];
if (process.argv.includes('--prouve')) {
  let rates = 0;
  for (const m of MUTATIONS) {
    const r = spawnSync(process.execPath, [__filename, '--mutation=' + m], { encoding: 'utf8', env: process.env });
    const rouge = r.status !== 0;
    console.log(`${rouge ? '✅' : '❌'} mutation « ${m} » ${rouge ? 'rougit l’audit' : 'NE rougit PAS l’audit'}`);
    if (!rouge) rates++;
  }
  console.log(rates ? `\n❌ ${rates} mutation(s) passent inaperçues` : '\n✅ toutes les mutations rougissent');
  process.exit(rates ? 1 : 0);
}
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '  ✅ ' : '  ❌ ') + m + (d && !c ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); };
const lire = (f) => { try { return fs.readFileSync(path.join(R, f), 'utf8'); } catch (_) { return ''; } };
const src = { 'src/importAchats.js': lire('src/importAchats.js'), 'src/importStock.js': lire('src/importStock.js') };
const muter = (f, a, b) => { if (!src[f].includes(a)) { console.log('❌ mutation impossible : ' + a.slice(0, 80)); process.exit(2); } src[f] = src[f].replace(a, b); };
if (MUT === 'plat') muter('src/importAchats.js', "p[k + '.' + k2] = c;", 'p[k2] = c;');
else if (MUT === 'liste') muter('src/importAchats.js', "if (!L) for (const v of Object.values(d)) if (objets(v)) { L = v; break; }", '');
else if (MUT === 'titre') muter('src/importStock.js', 'export function identitesLigne({ annonce = \'\', lien = \'\' } = {}) {', 'export function identitesLigne({ annonce = \'\', lien = \'\' } = {}) { return []; }\nfunction _ancien({ annonce = \'\', lien = \'\' } = {}) {');
else if (MUT === 'numero') muter('src/importStock.js', 'export function creerApercu(mode, { rows, colonnes, numeroDe = null, numeroPris = null,', 'export function creerApercu(mode, { rows, colonnes, numeroDe = null, numeroPris: _np = null,');
else if (MUT === 'annuler') muter('src/importStock.js', 'export function annulerImport(imp, { stock = [], ventes = [], couts = {}, imports = [] } = {}) {', 'export function annulerImport(imp, { stock: _s = [], ventes = [], couts = {}, imports = [] } = {}) { const stock = []; ');
else if (MUT) { console.log('❌ mutation inconnue : ' + MUT); process.exit(2); }

(async () => {
  console.log('AUDIT import JSON d’un autre outil');
  if (!/export function lireJson/.test(src['src/importAchats.js'])) { dit(false, 'src/importAchats.js sait lire un .json (`lireJson`)'); return fin(); }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'import-json-'));
  try {
    // les deux modules et ce qu'ils importent (copiés tels quels, sauf la mutation)
    const copier = (rel, txt) => { const d = path.join(tmp, rel); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.writeFileSync(d, txt); };
    const suivre = (rel) => {
      const d = path.join(tmp, rel); if (fs.existsSync(d)) return;
      const txt = src[rel] != null ? src[rel] : lire(rel); copier(rel, txt);
      for (const m of txt.matchAll(/from '(\.{1,2}\/[^']+)'/g)) suivre(path.normalize(path.join(path.dirname(rel), m[1])));
    };
    suivre('src/importAchats.js'); suivre('src/importStock.js');
    fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
    const A = await import(pathToFileURL(path.join(tmp, 'src/importAchats.js')).href);
    const M = await import(pathToFileURL(path.join(tmp, 'src/importStock.js')).href);
    const octets = (o) => new Uint8Array(Buffer.from(typeof o === 'string' ? o : JSON.stringify(o), 'utf8'));

    // Un export INVENTÉ d'un autre outil : un objet qui porte sa liste, un prix imbriqué.
    const exportOutil = { version: 3, exporte: '2026-12-20', annonces: [
      { sku: '', title: 'Nike Air Max 90 42', brand: 'Nike', size: '42', url: 'https://www.vinted.fr/items/1111111111-a', cost: { amount: '20' } },   // déjà dans VRM
      { sku: '', title: 'Nike Air Max 90 42', brand: 'Nike', size: '42', url: 'https://www.vinted.fr/items/2222222222-b', cost: { amount: '21' } },   // même titre, autre annonce
      { sku: '', title: 'Nike Air Max 90 42', brand: 'Nike', size: '42', url: 'https://vinted.fr/items/2222222222', cost: { amount: '22' } },         // même annonce ⇒ conflit
      { sku: '57', title: 'Asics Gel 41', brand: 'Asics', size: '41', url: '', cost: { amount: '12' } },                                              // N° déjà servi ⇒ conflit
      { sku: '', title: 'Adidas Samba 40', brand: 'Adidas', size: '40', tags: ['b', 'c'], cost: { amount: '15' } },                                   // sans lien ⇒ N° neuf
    ] };
    const r = await A.lireFichierAchats({ nom: 'export.json', octets: octets(exportOutil) });
    const rows = r.rows || [];
    dit(!r.erreur && rows.length === 6, 'le .json devient 1 ligne d’en-têtes + 5 lignes', r.erreur || rows.length);
    dit(rows[0].includes('cost.amount') && rows[0].includes('tags'), 'objet imbriqué ⇒ « parent.clé » ; liste de valeurs gardée', rows[0]);
    dit(rows[5][rows[0].indexOf('tags')] === 'b, c', 'une liste de valeurs ⇒ « b, c »', rows[5]);
    const rTab = await A.lireFichierAchats({ nom: 'x.txt', octets: octets([{ a: 1 }, { a: 2, b: null }]) });
    dit(rTab.rows && rTab.rows.length === 3 && rTab.rows[2][1] === '', 'un tableau d’objets (même sans « .json ») ; null ⇒ cellule vide', rTab);
    const rCle = await A.lireFichierAchats({ nom: 'x.json', octets: octets({ meta: { n: 2 }, mesPaires: [{ titre: 'A' }, { titre: 'B' }] }) });
    dit(rCle.rows && rCle.rows.length === 3 && rCle.rows[0][0] === 'titre', 'la liste sous une clé quelconque est trouvée (le premier tableau d’objets)', rCle);
    const rBad = await A.lireFichierAchats({ nom: 'x.json', octets: octets({ a: 1 }) });
    const rBad2 = await A.lireFichierAchats({ nom: 'x.json', octets: octets('{oups') });
    dit(!!rBad.erreur && !rBad.rows && !!rBad2.erreur && !rBad2.rows, 'pas une liste d’objets, ou JSON cassé ⇒ erreur dite, aucune ligne');

    // La correspondance des colonnes (comme un tableur) : on règle « sku » sur N° et « cost.amount » sur le prix.
    let cols = M.reconnaitreColonnes('stock', rows[0]);
    dit(cols[rows[0].indexOf('title')] === 'titre' && cols[rows[0].indexOf('brand')] === 'marque' && cols[rows[0].indexOf('url')] === 'lien' && cols[rows[0].indexOf('sku')] === 'numero', 'colonnes reconnues : titre, marque, lien, N° (sku)', cols);
    cols = M.changerColonne(cols, rows[0].indexOf('cost.amount'), 'prix');
    dit(cols[rows[0].indexOf('cost.amount')] === 'prix', 'une colonne se règle à la main (« cost.amount » ⇒ prix d’achat)');
    const prises = new Map([['vinted:1111111111', 'annonce Vinted en ligne'], ['id:1111111111', 'annonce Vinted en ligne']]);
    const numeroPris = (n) => (n === '57' ? 'déjà servi (carton 57)' : '');
    const L = M.apercu('stock', { rows, colonnes: cols, numeroDe: (b) => b, numeroPris, identitesPrises: prises, numerosNeufs: true });
    const et = L.map((l) => l.etat + (l.neuf ? '+neuf' : '')).join(',');
    dit(et === 'double,ok+neuf,conflit,conflit,ok+neuf', 'déjà là · même titre autre annonce importée · même annonce deux fois · N° déjà servi · N° neuf', et);
    let k = 0;
    const w = M.ecritures('stock', L, { nouvelId: () => 'j' + (k++), importId: 'imp_json', nom: 'export.json', depart: 58 });
    dit(w.items.map((x) => x.numero).join() === '58,59', 'N° neufs à la suite du plus haut (58, 59), aucun N° servi redonné', w.items.map((x) => x.numero));
    dit(w.items[0].prix === '21,00', 'le prix d’achat imbriqué est lu (21,00)', w.items[0]);
    const avant = [{ id: 'ancien', numero: '12', source: 'importe', importId: 'imp_vieux' }];
    const An = M.annulerImport(w.journal, { stock: [...avant, ...w.items], imports: [w.journal] });
    dit(An.retires === 2 && An.stock.length === 1 && An.stock[0].id === 'ancien', 'annuler : ce que CET import a posé est retiré, rien d’autre', An);
  } finally { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} }
  dit(/accept="[^"]*\.json/.test(lire('src/composants/ImportStock.jsx')), 'l’écran Importer accepte un .json');
  fin();
})().catch((e) => { dit(false, 'exécution', e && e.stack); fin(); });
function fin() { console.log(`\n${ko ? '❌' : '✅'} ${ok} vert(s), ${ko} rouge(s)`); process.exit(ko ? 1 : 0); }
