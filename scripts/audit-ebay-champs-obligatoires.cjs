// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « PRÊT » SUR eBAY = RIEN D'OBLIGATOIRE N'EST VIDE (1er janv. 2027, « Publier cet article »)
//   Exécute les VRAIES fonctions de src/ecrans/Ebay.jsx (`manquesEbayPour`, `preparerBrouillonPartout`) et de
//   src/enAttente/sites.js (`faitsFicheEbay`), avec une route eBay et une base en mémoire (tout est inventé, dépôt public).
//    A ce qu'eBay exige et qui est vide est NOMMÉ ; ce que la fiche dit (état, taille, couleur, rayon) n'est pas redemandé ;
//    B pas lu ⇒ null, jamais « rien ne manque » ;
//    C LA MÊME RÈGLE : ce que « Vérifier » dit prêt est un brouillon complet, ce qu'il dit incomplet ne l'est pas ;
//    D un brouillon déjà là et incomplet est complété, au prix qu'il voit ; déjà envoyé (identifiant d'envoi) ⇒ intact.
//   `--mutations` : réaffaiblir une règle doit faire rougir.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const fs = require('fs'), path = require('path'); const { pathToFileURL } = require('url');
const R = path.join(__dirname, '..'); const lire = (f) => fs.readFileSync(path.join(R, f), 'utf8');
const imp = (f) => import(pathToFileURL(path.join(R, f)).href);
// Une déclaration de premier niveau, de son début à la ligne qui la ferme.
const bloc = (src, debut, fin = '\n}\n') => { const i = src.indexOf(debut); if (i < 0) throw new Error('introuvable : ' + debut); const j = src.indexOf(fin, i); return src.slice(i, j + fin.length); };
const ligne = (src, debut) => bloc(src, debut, '\n');

const ATTR = (nom, requis, mode, valeurs, x = {}) => ({ nom, requis, mode, valeurs, recommande: false, multi: false, complete: true, ...x });
const CAT = [ATTR('Marque', true, 'FREE_TEXT', ['Nike', 'Adidas']), ATTR('Pointure EU', true, 'SELECTION_ONLY', ['41', '42', '43']), ATTR('Département', true, 'SELECTION_ONLY', ['Homme', 'Femme', 'Unisexe']),
  ATTR('Couleur', true, 'FREE_TEXT', ['Blanc', 'Noir']), ATTR('Style', true, 'FREE_TEXT', ['Montante', 'Basse']), ATTR('Matière', false, 'FREE_TEXT', [])];
const CONDS = [{ id: '1000', label: 'Neuf' }, { id: '3000', label: 'Occasion' }];
const FICHE = { id: 'e1', numero: '214', titre: 'Nike Air Max 90', marque: 'Nike', taille: '42', etat: 'Très bon état', couleurs: ['Blanc'], categorie: 'Hommes > Chaussures > Baskets', description: 'Portées deux fois.' };
const CHOIX = { id: '15709', nom: 'Baskets homme' };

async function monter(mut) {
  let E = lire('src/ecrans/Ebay.jsx'); const A = lire('src/App.jsx');
  if (mut) { if (E.split(mut[0]).length !== 2) throw new Error('mutation non appliquée : ' + mut[0].slice(0, 60)); E = E.replace(mut[0], () => mut[1]); }
  const [ju, po, asp, fi] = [await imp('src/ebay/justesse.js'), await imp('src/ebay/pointures.js'), await imp('src/ebay/aspectsPublication.js'), await imp('src/enAttente/sites.js')];
  const S = { route: () => ({ code: 200, j: { ok: true, aspectsLus: true, categorie: { categoryId: '15709' }, attributs: CAT, conditions: CONDS } }), items: {}, appels: 0, ecriture: true };
  const [ve, va] = [await imp('src/ebay/versEbay.js'), await imp('src/ebay/versEbayApp.js')];   // (1er janv. 2027) la vraie règle « Vinted → eBay »
  const dep = { load: () => null, completerAspects: ve.completerAspects, etatPourCategorie: ve.etatPourCategorie, memoireReponses: va.memoireReponses, proposerCategorieEbay: va.proposerCategorieEbay, siteFrEbay: () => true, tr: (k) => k, cleNum: (v) => String(v || '').trim().toUpperCase(), skuEbayDe: (n) => (n ? 'VRM-' + n : ''), etatEbayDeVinted: ju.etatEbayDeVinted, ...po, ...asp, vendCourant: () => 'sneakers', descriptionDeFaits: () => '', montantSaisi: (v) => Number(String(v).replace(',', '.')),
    valideRegleOffre: () => ({ ok: true }), texteRegleOffre: () => '', seuilTropBas: () => false, parametresServeur: () => null, gestePhotosVinted: () => '', withOwner: (x) => x, SUPABASE_URL: '', sbAuth: () => ({}), lireBaseRelue: async () => null,
    appelEbay: async () => { S.appels++; return S.route(); }, lireBrouillonsEbay: async () => JSON.parse(JSON.stringify(S.items)),
    modifierBrouillonsEbay: async (f) => { if (!S.ecriture) return { ok: false, raison: 'ecriture' }; const r = f({ ...S.items }); if (r !== false) S.items = r; return { ok: true }; } };
  // `itemDeBrouillon` : le verdict « complet » du vrai brouillon, jusqu'à l'état (la suite : offres et réglages, hors sujet ici).
  const idb = E.slice(E.indexOf('function itemDeBrouillon(d) {'), E.indexOf("  const numero = d.numero && skuEbayDe(d.numero) ? cleNum(d.numero) : '';", E.indexOf('function itemDeBrouillon(d) {'))) + '  return { item: {} };\n}\n';
  const code = [bloc(A, 'const SOUS_FAMILLES = [', '\n];\n'), ligne(A, 'const MARQUES_BASKETS'), bloc(A, 'function familleArticle(o) {'), 'const extractBrand = () => "", extractSize = () => "";',
    'let _catVintedApp = null, _catVintedAppAt = 0, _catVintedAppEnVol = null, _couleursVinted = null; const cheminVintedApp = async () => "";',
    bloc(E, 'async function couleurVintedApp(p) {'), bloc(E, 'async function faitsVintedApp(p) {'), ligne(E, 'const TYPE_EBAY = '), ligne(E, 'const DEPARTEMENT_EBAY = '), bloc(E, 'function autoRemplirAttributs('), ligne(E, 'const idBrouillonEbay = '), idb,
    bloc(E, 'function catDepuisPubinfoEbay('), bloc(E, 'async function calculerBrouillonEbay('), 'const _pubinfoMemo = new Map();', bloc(E, 'async function lirePubinfoGarde('), bloc(E, 'async function manquesEbayPour('), bloc(E, 'async function completerBrouillonDeja('), bloc(E, 'async function preparerBrouillonPartout('),
    'return { manquesEbayPour, preparerBrouillonPartout };'].join('\n');
  const F = new Function(...Object.keys(dep), code)(...Object.values(dep));
  return { S, F, faits: fi.faitsFicheEbay };
}

async function juger(mut, dit) {
  let m = await monter(mut); let { S, F, faits } = m;
  const p = (f = FICHE) => ({ ...faits(f), desc: 'Portées deux fois.', photos: ['https://i.exemple.test/1.jpg'] });
  const noms = (r) => (r ? r.manque.map((x) => x.nom || x.champ).join(',') : r);
  let r = await F.manquesEbayPour(p(), { categorie: CHOIX });
  dit(noms(r) === 'Style', 'A1 seul « Style » manque et il est NOMMÉ ; marque, taille, rayon, couleur et état viennent de la fiche', r && r.manque);
  dit(r && r.manque[0].valeurs.join() === 'Montante,Basse' && r.manque[0].libre === true, 'A2 la question porte les valeurs d’eBay (texte libre permis là où eBay l’accepte)', r && r.manque[0]);
  r = await F.manquesEbayPour(p({ ...FICHE, etat: '', couleurs: ['Blanc', 'Noir'], categorie: 'Baskets' }), { categorie: CHOIX });
  dit(noms(r) === 'Département,Couleur,Style,etat-ebay', 'A3 rayon pas su, deux couleurs, pas d’état ⇒ demandés, jamais devinés', noms(r));
  r = await F.manquesEbayPour(p({ ...FICHE, taille: '52' }), { categorie: CHOIX });
  dit(/Pointure EU/.test(noms(r)), 'A4 une taille hors de la liste fermée d’eBay n’est pas « prête »', noms(r));
  r = await F.manquesEbayPour(p(), { categorie: CHOIX, aspects: { Style: 'Basse' } });
  dit(r && !r.manque.length, 'A5 SA réponse ⇒ plus rien ne manque', r);
  m = await monter(mut); ({ S, F } = m); S.route = () => ({ code: 200, j: { ok: true, aspectsLus: false, categorie: { categoryId: '15709' }, attributs: [], conditions: [] } });
  dit((await F.manquesEbayPour(p(), { categorie: CHOIX })) === null, 'B1 caractéristiques pas lues chez eBay ⇒ null (« pas su »), jamais prêt');
  S.route = () => ({ code: 0, j: null }); dit((await F.manquesEbayPour(p(), { categorie: CHOIX })) === null, 'B2 eBay injoignable ⇒ null');
  dit((await F.manquesEbayPour(p(), {})) === null, 'B3 sans catégorie ⇒ null');
  for (const [nom, f, aspects] of [['incomplet', FICHE, null], ['complet', FICHE, { Style: 'Basse' }], ['sans état', { ...FICHE, etat: '' }, { Style: 'Basse' }]]) {
    m = await monter(mut); ({ S, F } = m);
    const v = await F.manquesEbayPour(p(f), { categorie: CHOIX, aspects }); const b = await F.preparerBrouillonPartout(p(f), { prix: 65, titre: f.titre, categorie: CHOIX, aspects });
    dit(!!v && b.accepte && (v.manque.length === 0) === b.complet && b.complet === (nom === 'complet'), `C « Vérifier » et le brouillon disent la même chose : ${nom}`, { v: noms(v), b });
  }
  m = await monter(mut); ({ S, F } = m);
  S.items = { b1: { id: 'b1', numero: '214', pairId: 'en-attente:e1', titre: 'Mon titre', prix: '80', etatBrouillon: 'brouillon', photos: ['https://i.exemple.test/1.jpg'], categorie: null, aspects: { Style: 'Montante' } } };
  let b = await F.preparerBrouillonPartout(p(), { prix: 65, titre: 'x', categorie: CHOIX }); let d = S.items.b1;
  dit(b.deja && b.complet && d.prix === '65' && d.etat === '3000' && d.categorie.id === '15709' && d.aspects.Style === 'Montante' && d.titre === 'Mon titre' && Object.keys(S.items).length === 1, 'D1 brouillon déjà là, incomplet ⇒ complété, au prix vu ; SA saisie gardée ; jamais un second', { b, d });
  const envoye = { ...S.items.b1, prix: '80', uuid: 'u-1' }; S.items = { b1: envoye }; await F.preparerBrouillonPartout(p(), { prix: 65, titre: 'x', categorie: CHOIX });
  dit(S.items.b1.prix === '80', 'D2 un envoi peut-être déjà reçu par eBay ne change pas', S.items.b1.prix);
  S.items = { b1: { ...envoye, uuid: null, prix: '80' } }; S.ecriture = false; b = await F.preparerBrouillonPartout(p(), { prix: 65, titre: 'x', categorie: CHOIX });
  dit(b.accepte === false, 'D3 pas écrit ⇒ refusé : rien ne part à l’ancien prix', b);
}
const MUT = {
  'obligatoire vide tu': ["const manque = validerAspects(c.cat.attributs, c.aspects).map(", 'const manque = [].map('],
  'état pas exigé': ["if (!c.etat) manque.push(", 'if (false) manque.push('],
  'pas lu = prêt': ['if (!c.cat || !c.lue) return null;', 'if (!c.cat) return { manque: [], verifier: [] };'],
  'ancien prix envoyé': ["fait = { ...b, prix: String(prix).replace('.', ','),", 'fait = { ...b,'],
  'envoi en cours modifié': ['&& !b.uuid && !(b.programme', '&& !(b.programme'],
  'écriture ratée ignorée': ['return !w.ok ? null : fait || d;', 'return fait || d;'],
  'sa saisie écrasée': ['{ ...c.aspects, ...rempli(b.aspects), ...rempli(choisis) }', "{ ...rempli(b.aspects), ...c.aspects, Style: 'Basse' }"],
};
(async () => {
  let ok = 0, ko = 0;
  await juger(null, (b, q, d) => { if (b) { ok++; console.log('✅ ' + q); } else { ko++; console.log('❌ ' + q + (d !== undefined ? ' — ' + JSON.stringify(d).slice(0, 400) : '')); } });
  if (process.argv.includes('--mutations')) for (const [n, m] of Object.entries(MUT)) { let r = 0; try { await juger(m, (b) => { if (!b) r++; }); } catch (e) { if (/non appliquée/.test(e.message)) { r = -1; } else r++; } if (r > 0) { ok++; console.log(`✅ mutation « ${n} » : ${r} rouge(s)`); } else { ko++; console.log(`❌ mutation « ${n} » non vue`); } }
  console.log(`\n${ok} verts, ${ko} rouges`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ ' + (e && e.stack || e)); process.exit(1); });
