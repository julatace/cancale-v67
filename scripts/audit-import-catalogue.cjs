// ════════════════════════════════════════════════════════════════════════════
//  IMPORTER SON CATALOGUE DEPUIS LE CSV D'UN AUTRE OUTIL (22 déc., concurrents-vinted)
//  src/importStock.js EXÉCUTÉ sur un catalogue INVENTÉ (titre, description, prix de vente, état, catégorie, photos) :
//   · chaque fiche part EN BROUILLON (`brouillon: true`), rien de publié ;
//   · le prix de VENTE n'est JAMAIS un prix d'achat (ni `prix`, ni `couts`) ; « Prix » seul n'est lu comme aucun des deux ;
//   · titre + description : chacun sa colonne ; « Description » seule reste le titre (comme avant) ;
//   · photos : des adresses https seulement, 20 au plus ;
//   · deux lignes au même titre ne sont jamais rapprochées (deux fiches, deux N° neufs) ; la même annonce (lien) deux fois = conflit ;
//   · l'aperçu est calculé AVANT toute écriture (l'écran : « Importer N lignes »).
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'importStock.js');

async function juger(f) {
  const M = await import(pathToFileURL(f).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const ent = ['SKU', 'Titre', 'Description', 'Prix de vente', 'État', 'Catégorie', 'Photos', 'Lien'];
  const col = M.reconnaitreColonnes('stock', ent);
  ok(JSON.stringify(col) === JSON.stringify(['numero', 'titre', 'description', 'vente', 'etat', 'categorie', 'photos', 'lien']), 'colonnes du catalogue mal reconnues : ' + col.join(','));
  ok(M.reconnaitreColonnes('stock', ['N°', 'Description'])[1] === 'titre', '« Description » seule n’est plus le titre');
  ok(M.reconnaitreColonnes('stock', ['N°', 'Prix'])[1] === '', '« Prix » seul est lu comme un prix');
  ok(M.reconnaitreColonnes('stock', ['N°', 'Prix d achat', 'Prix de vente']).join(',') === 'numero,prix,vente', 'prix d’achat et de vente confondus');
  const rows = [ent,
    ['', 'Nike Air Max 90', 'Portées deux fois', '60,00', 'Très bon état', 'Baskets', 'https://ex.invalid/1.jpg; https://ex.invalid/2.jpg http://ex.invalid/3.jpg', ''],
    ['', 'Nike Air Max 90', 'Une autre paire', '55', 'Bon état', 'Baskets', '', ''],
    ['', 'Adidas Samba', '', '40', '', '', '', 'https://www.vinted.fr/items/1234567-samba'],
    ['', 'Adidas Samba', '', '40', '', '', '', 'https://www.vinted.fr/items/1234567-samba'],
  ];
  const L = M.apercu('stock', { rows, colonnes: col, numerosNeufs: true });
  ok(L[0].etat === 'ok' && L[1].etat === 'ok', 'deux lignes au même titre : l’une écartée (rapprochement par ressemblance)');
  ok(L[3].etat === 'conflit', 'la même annonce deux fois : pas de conflit');
  const r = L[0].rec || {};
  ok(r.brouillon === true && L[1].rec.brouillon === true, 'la fiche ne part pas en brouillon');
  ok(r.vente === '60,00' && r.prix === '', 'le prix de vente devient un prix d’achat');
  ok(r.description === 'Portées deux fois' && r.titre === 'Nike Air Max 90' && r.etat === 'Très bon état' && r.categorie === 'Baskets', 'champs du catalogue perdus');
  ok(Array.isArray(r.photos) && r.photos.length === 2 && r.photos.every((u) => u.startsWith('https://')), 'photos : une adresse non https gardée');
  ok(M.photosDe(Array.from({ length: 30 }, (_, i) => 'https://ex.invalid/' + i + '.jpg').join(',')).length === 20, 'photos : plus de 20');
  const w = M.ecritures('stock', L, { nouvelId: (() => { let i = 0; return () => 'id' + (++i); })(), importId: 'imp', depart: 100 });
  ok(Object.keys(w.couts).length === 0, 'un prix de vente posé comme coût d’achat');
  ok(w.items.length === 3 && new Set(w.items.map((x) => x.numero)).size === 3 && w.items.every((x) => x.brouillon === true), 'écritures : pas 3 fiches en brouillon aux N° distincts');
  return pb;
}

const MUTATIONS = [
  ['pas de brouillon', (t) => t.replace("photos: photos.length ? photos : '', brouillon: true };", "photos: photos.length ? photos : '' };")],
  ['vente = achat', (t) => t.replace("const p0 = I.prix >= 0 ? prixDuFichier(val(r, 'prix')) : { ok: true, prix: '' };", "const p0 = I.prix >= 0 ? prixDuFichier(val(r, 'prix')) : I.vente >= 0 ? prixDuFichier(val(r, 'vente')) : { ok: true, prix: '' };")],
  ['photos http', (t) => t.replace("return u.protocol === 'https:' && x.length <= 600;", "return /^https?:$/.test(u.protocol) && x.length <= 600;")],
  ['description = titre', (t) => t.replace("if (deux && DESCRIPTION_LONGUE.test(net(e))) c = 'description';", "if (false) c = 'description';")],
  ['prix seul = vente', (t) => t.replace("['vente', /^(prix de vente|", "['vente', /^(prix|prix de vente|")],
];

(async () => {
  let pb = await juger(SRC);
  if (process.argv.includes('--mutation')) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, f] of MUTATIONS) {
      const t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      // La copie garde ses imports relatifs : posée à côté de l'original, sous un autre nom, puis retirée.
      const fi = path.join(path.dirname(SRC), `.mut-catalogue-${process.pid}.js`);
      fs.writeFileSync(fi, t1);
      const r = await juger(fi).catch((e) => [String(e)]);
      fs.rmSync(fi, { force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-import-catalogue\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-import-catalogue : fiches en brouillon, prix de vente jamais prix d’achat, aucun rapprochement par titre');
})();
