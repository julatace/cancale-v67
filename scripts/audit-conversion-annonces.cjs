// ════════════════════════════════════════════════════════════════════════════
//  VUES → FAVORIS → VENTE (22 déc., concurrents-vinted) — src/conversionAnnonces.js EXÉCUTÉ sur des annonces inventées :
//  taux par annonce seulement à partir de CONV_MIN_VUES vues ; vues « pas sues » hors de tout taux ; vente par IDENTITÉ
//  (transaction → item), jamais par titre (deux annonces au même titre, une seule vendue) ; modèle : taux à partir de 3 annonces ;
//  conseil comparé à SA moyenne (photo · offre · visibilité) ; pas lu ⇒ null ; compte exclu écarté. Et le câblage dans
//  Statistiques (téléphone et ordinateur), les textes en 5 langues, aucun prix conseillé.
//  --mutation : chaque garde affaiblie sur une COPIE doit rendre ce contrôle rouge.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const RACINE = path.join(__dirname, '..');
const SRC = path.join(RACINE, 'src', 'conversionAnnonces.js');
const lire = (r) => fs.readFileSync(path.join(RACINE, r), 'utf8');
const J = 86400000, T0 = Date.UTC(2026, 11, 22);

async function juger(fichier) {
  const M = await import(pathToFileURL(fichier).href + '?t=' + Math.random());
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  ok(M.conversionAnnonces({ items: null }) === null, 'pas lu : une liste au lieu de null');
  const items = {
    1: { id: 1, uid: 7, title: 'Air Max 90 blanche 42', brand: 'Nike', views: 200, favourites: 2, createdTs: T0 - 20 * J },     // peu de favoris ⇒ photo
    2: { id: 2, uid: 7, title: 'Air Max 90 blanche 42', brand: 'Nike', views: 100, favourites: 12, createdTs: T0 - 20 * J },    // même titre, VENDUE
    3: { id: 3, uid: 7, title: 'Air Max 90 noire 43', brand: 'Nike', views: 100, favourites: 10, createdTs: T0 - 20 * J },      // favoris sans vente ⇒ offre
    4: { id: 4, uid: 7, title: 'Gazelle bleue', brand: 'Adidas', views: 10, favourites: 1, createdTs: T0 - 30 * J },            // peu vue, vieille ⇒ visibilité
    5: { id: 5, uid: 7, title: 'Gazelle verte', brand: 'Adidas', views: 10, favourites: 1, createdTs: T0 - 2 * J },             // peu vue, neuve ⇒ rien
    6: { id: 6, uid: 7, title: 'Samba', brand: 'Adidas', views: null, favourites: 5, createdTs: T0 - 30 * J },                  // vues pas sues
    7: { id: 7, uid: 9, title: 'Exclue', brand: 'Nike', views: 900, favourites: 90, createdTs: T0 - 30 * J },                   // compte exclu
  };
  const vendus = M.annoncesVendues([{ transaction_id: 'T2' }, { transaction_id: 'T9', status: 'annulee' }], { T2: { item: 2 }, T9: { item: 3 } }, { estAnnulee: (o) => o.status === 'annulee' });
  ok(vendus && vendus.has('2') && !vendus.has('3') && !vendus.has('1'), 'vente : pas par identité (titre ou annulée comptée)');
  ok(M.annoncesVendues(null, {}) === null, 'ventes pas lues : un Set au lieu de null');
  const modeleDe = (it) => (/air max 90/i.test(it.title) ? 'Air Max 90' : /gazelle/i.test(it.title) ? 'Gazelle' : '');
  const r = M.conversionAnnonces({ items, vendus, modeleDe, ecarte: (u) => u === '9', maintenant: T0 });
  const a = (id) => r.annonces.find((x) => x.id === String(id));
  ok(!a(7), 'compte exclu compté');
  ok(!a(6), 'vues pas sues comptées dans un taux');
  ok(a(1) && a(1).tauxFav === 1, `taux annonce 1 : ${a(1) && a(1).tauxFav} au lieu de 1`);
  ok(a(4) && a(4).tauxFav === null, 'taux posé sous le minimum de vues');
  ok(a(2).vendue && !a(1).vendue, 'vendue : le titre identique a désigné l’autre annonce');
  ok(r.moyenne === 6, `moyenne : ${r.moyenne} au lieu de 6 (24 favoris / 400 vues)`);
  ok(a(1).conseil === 'photo', `conseil 1 : ${a(1).conseil} au lieu de photo`);
  ok(a(3).conseil === 'offre', `conseil 3 : ${a(3).conseil} au lieu de offre`);
  ok(a(2).conseil === 'vendue', `conseil 2 : ${a(2).conseil}`);
  ok(a(4).conseil === 'visibilite', `conseil 4 : ${a(4).conseil} au lieu de visibilite`);
  // (22 déc., banc concurrents-vinted) `modeleSur` rend { cle, nom } : le NOM s'affiche, jamais « [object Object] ».
  const rO = M.conversionAnnonces({ items, vendus, modeleDe: (it) => (/air max 90/i.test(it.title) ? { cle: 'nike|air max 90', nom: 'Nike Air Max 90' } : null), maintenant: T0 });
  ok(rO && rO.modeles.every((m) => typeof m.modele === 'string' && !/object/i.test(m.modele)) && rO.modeles.some((m) => m.modele === 'Nike Air Max 90'), 'modèle objet : « [object Object] » affiché');
  ok(a(5).conseil === '', `conseil 5 (annonce neuve) : ${a(5).conseil}`);
  const m = (k) => r.modeles.find((x) => x.modele === k);
  ok(m('Air Max 90') && m('Air Max 90').tauxVente === 33 && m('Air Max 90').tauxFav === 6, 'modèle Air Max 90 : taux faux');
  ok(m('Gazelle') && m('Gazelle').tauxVente === null && m('Gazelle').tauxFav === null, 'modèle à 2 annonces : un taux est dit');
  ok(r.phrase && ['photo', 'offre', 'visibilite'].includes(r.phrase.conseil), 'aucune phrase ne dit quoi faire');
  // Moins de 3 annonces assez vues : pas de moyenne, pas de conseil « photo ».
  const r2 = M.conversionAnnonces({ items: { 1: items[1] }, vendus: new Set(), maintenant: T0 });
  ok(r2.moyenne === null && r2.annonces[0].conseil !== 'photo', 'moyenne posée sur une seule annonce');
  return pb;
}

function cablage() {
  const pb = []; const ok = (c, m) => { if (!c) pb.push(m); };
  const st = lire('src/ecrans/Stats.jsx');
  ok((st.match(/<ConversionAnnonces res=\{conversion\}\/>/g) || []).length === 2, 'Statistiques : la carte n’est pas au téléphone ET à l’ordinateur');
  ok(/annoncesVendues\(ventesCoque, extras\.txn/.test(st), 'Statistiques : les ventes ne sont pas prouvées par la transaction');
  const reg = fs.readFileSync(SRC, 'utf8').replace(/\/\/.*$/gm, '');
  ok(!/prix|price/i.test(reg), 'la règle parle de prix (aucun prix conseillé)');
  for (const l of ['fr', 'en', 'es', 'it', 'de']) {
    const t = lire(`src/i18n/langues/${l}/concurrents.js`);
    for (const k of ['conv.titre', 'conv.conseil.photo.sur', 'conv.conseil.offre.sur', 'conv.conseil.visibilite.sur', 'conv.rien']) ok(t.includes(`"${k}"`), `${l} : clé ${k} absente`);
  }
  return pb;
}

const MUTATIONS = [
  ['modèle objet affiché tel quel', (t) => t.replace("a.modele = typeof m === 'string' ? m : m && typeof m.nom === 'string' ? m.nom : '';", 'a.modele = String(m || \'\');')],
  ['taux sans minimum de vues', (t) => t.replace('vues >= CONV_MIN_VUES ? pct1(favoris, vues) : null', 'true ? pct1(favoris, vues) : null')],
  ['vues 0 comptées', (t) => t.replace("if (vues == null || !(vues > 0)) continue;", 'if (false) continue;')],
  ['compte exclu gardé', (t) => t.replace('if (it.uid != null && ecarte(String(it.uid))) continue;', '')],
  ['modèle sans minimum', (t) => t.replace('const assez = m.annonces >= CONV_MIN_ANNONCES;', 'const assez = true;')],
  ['pas lu = liste', (t) => t.replace("if (!items || typeof items !== 'object') return null;", "if (!items || typeof items !== 'object') items = {};")],
  ['annulée comptée', (t) => t.replace('if (!o || estAnnulee(o) || ecarte(o)) continue;', 'if (!o) continue;')],
];

(async () => {
  let pb = [...await juger(SRC), ...cablage()];
  if (process.argv.includes('--mutation')) {
    const t0 = fs.readFileSync(SRC, 'utf8');
    for (const [nom, f] of MUTATIONS) {
      const t1 = f(t0);
      if (t1 === t0) { pb.push(`mutation « ${nom} » : rien n’a changé`); continue; }
      const d = fs.mkdtempSync(path.join(os.tmpdir(), 'conv-')), fi = path.join(d, 'conversionAnnonces.js');
      fs.writeFileSync(fi, t1);
      const r = await juger(fi).catch((e) => [String(e)]);
      fs.rmSync(d, { recursive: true, force: true });
      if (!r.length) pb.push(`mutation « ${nom} » : le contrôle reste vert`); else console.log(`  mutation « ${nom} » : rouge (${r[0]})`);
    }
  }
  if (pb.length) { console.error('✗ audit-conversion-annonces\n  - ' + pb.join('\n  - ')); process.exit(1); }
  console.log('✓ audit-conversion-annonces : taux sur assez de vues, vente par identité, conseil comparé à sa moyenne');
})();
