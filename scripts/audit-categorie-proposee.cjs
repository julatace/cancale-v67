#!/usr/bin/env node
// Audit : « LA CATÉGORIE PROPOSÉE SUR CHAQUE SITE, JUSQU'À LA FEUILLE » (22 déc., ia-categories — Julien : « c'est elle [l'IA
// gratuite de Google] qui doit aussi faire toutes les catégories »). Règle : src/publier/categoriePropose.js ; écran :
// src/publier/PropositionCategorie.jsx (FeuilleSite de chaque site, ligne « Catégorie » de Vinted dans l'atelier).
// EXÉCUTE la règle (arbres de forme réelle bâtis par src/publier/arbres.js, noms inventés ; faux modèle du navigateur) :
//   A  SANS IA (règles) : les 4 sites ⇒ une FEUILLE, chemin complet ; genre lu ⇒ le bon rayon ; sans genre ⇒ au plus 3
//      candidates À ÉGALITÉ (jamais une moins bonne) ; rien de lisible ⇒ rien ; api absente ⇒ par « regles » ;
//   B  AVEC IA : descente cran par cran, enum = les enfants + « aucune » (responseConstraint), feuille ⇒ par « ia » ; une réponse
//      hors liste, « aucune », une panne, une session refusée ⇒ retour aux règles ; jamais une branche rendue ; aucun fetch ;
//   C  marque / taille / état dans les valeurs DU SITE : SA valeur jamais réécrite, deux tailles lues ⇒ rien, un état sans
//      équivalent exact ⇒ rien, texte libre seulement là où le site l'accepte ;
//   D  l'écran : rien n'est posé en silence (les crochets ne choisissent jamais), le choix passe par SON toucher (choisirCat /
//      choisirVinted), « IA de Chrome » n'apparaît que sous « Pourquoi ? », jamais sur un téléphone (iaProposable), aucune clé,
//      aucun serveur IA.
// `--mutation` : réaffaiblit chaque règle dans une copie et vérifie que l'audit rougit.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const R = process.env.AUDIT_RACINE || path.join(__dirname, '..');
const sansCommentaires = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '').replace(/^\s*\/\/.*$/gm, '').replace(/([^:'"`])\/\/.*$/gm, '$1');
const lire = (r, f) => { try { return fs.readFileSync(path.join(r, f), 'utf8'); } catch (_) { return ''; } };

async function verifier(racine) {
  const ko = []; let ok = 0;
  const t = (cond, nom) => { if (cond) ok++; else ko.push(nom); };
  let P, A;
  try {
    P = await import(pathToFileURL(path.join(racine, 'src/publier/categoriePropose.js')).href + '?t=' + Date.now() + Math.random());
    A = await import(pathToFileURL(path.join(racine, 'src/publier/arbres.js')).href + '?t=' + Date.now() + Math.random());
  } catch (e) { return { ok, ko: ['module absent : ' + String(e && e.message || e).slice(0, 120)] }; }
  if (typeof P.proposerParRegles !== 'function' || typeof P.proposerCategorie !== 'function') return { ok, ko: ['fonctions absentes'] };

  // ── Arbres de forme RÉELLE (celle que chaque site sert), noms inventés ─────────────────────────────────────────
  const vinted = A.arbreVinted({ catalogs: [
    { id: 1904, title: 'Femmes', catalogs: [{ id: 16, title: 'Chaussures', catalogs: [{ id: 2632, title: 'Baskets' }, { id: 2633, title: 'Bottes' }] }, { id: 4, title: 'Vêtements', catalogs: [{ id: 221, title: 'T-shirts' }, { id: 10, title: 'Robes', catalogs: [{ id: 178, title: 'Robes courtes' }] }] }] },
    { id: 5, title: 'Hommes', catalogs: [{ id: 1231, title: 'Chaussures', catalogs: [{ id: 1242, title: 'Baskets' }, { id: 1243, title: 'Autres chaussures' }] }, { id: 2050, title: 'Vêtements', catalogs: [{ id: 79, title: 'Sweats et pulls', catalogs: [{ id: 267, title: 'Sweats à capuche' }] }] }] },
    { id: 1193, title: 'Enfants', catalogs: [{ id: 1196, title: 'Chaussures garçons', catalogs: [{ id: 1257, title: 'Baskets' }] }] }] });
  const lbc = A.arbreLeboncoin({ categories: [{ id: 0, label: 'Toutes catégories', subcategories: [
    { id: 70, label: 'Mode', subcategories: [{ id: 22, label: 'Vêtements' }, { id: 53, label: 'Chaussures' }, { id: 47, label: 'Montres & Bijoux' }] },
    { id: 8, label: 'Maison', subcategories: [{ id: 19, label: 'Ameublement' }] }] }] });
  const vc = A.arbreVestiaire({ data: [
    { id: 'u1', title: 'Homme', categories: [{ id: 'c1', title: 'Chaussures', subCategories: [{ id: 's1', title: 'Baskets' }, { id: 's2', title: 'Mocassins' }] }] },
    { id: 'u2', title: 'Femme', categories: [{ id: 'c2', title: 'Chaussures', subCategories: [{ id: 's3', title: 'Baskets' }, { id: 's4', title: 'Escarpins' }] }] }] });
  const ebay = A.arbreEbay({ racine: '0', noeuds: [
    ['11450', 'Vêtements, accessoires', '0', 0], ['1059', 'Homme', '11450', 0], ['93427', 'Chaussures', '1059', 0], ['15709', 'Baskets', '93427', 1],
    ['260010', 'Femme', '11450', 0], ['3034', 'Chaussures', '260010', 0], ['95672', 'Baskets', '3034', 1], ['281', 'Bijoux, montres', '0', 0], ['31387', 'Montres', '281', 1]] });
  t(vinted && lbc && vc && ebay, 'A0 arbres bâtis');
  const estFeuille = (arbre, id) => { const ch = A.cheminDe(arbre, id); return !!ch && !ch[ch.length - 1].e; };

  // ── A. LES RÈGLES ────────────────────────────────────────────────────────────────────────────────────────────
  const r1 = P.proposerParRegles(vinted, 'Nike Air Max 90 sneakers homme taille 42');
  t(r1.length === 1 && r1[0].id === '1242' && r1[0].ids.join('/') === '5/1231/1242', 'A1 Vinted « sneakers homme » ⇒ Hommes › Chaussures › Baskets');
  const r2 = P.proposerParRegles(vinted, 'Nike Air Max 90 baskets');
  t(r2.length >= 2 && r2.length <= 3 && r2.every((x) => estFeuille(vinted, x.id) && /Baskets/.test(x.noms[x.noms.length - 1])) && new Set(r2.map((x) => x.score)).size === 1, 'A2 sans genre : ≤ 3 feuilles « Baskets » à égalité');
  t(!r2.some((x) => x.id === '1243'), 'A2b « Autres chaussures » jamais à côté d’une feuille nommée');
  const r3 = P.proposerParRegles(vinted, 'Hoodie Carhartt noir');
  t(r3.length === 1 && r3[0].id === '267', 'A3 synonyme : hoodie ⇒ Sweats à capuche');
  const r4 = P.proposerParRegles(vinted, 'tee-shirt femme blanc');
  t(r4.length === 1 && r4[0].id === '221', 'A4 « tee-shirt femme » ⇒ Femmes › Vêtements › T-shirts');
  t(P.proposerParRegles(vinted, 'objet mystère très bon état').length === 0, 'A5 rien de lisible ⇒ rien');
  t(P.proposerParRegles(vinted, '').length === 0 && P.proposerParRegles(null, 'baskets').length === 0, 'A6 texte vide / arbre pas lu ⇒ rien');
  const r6 = P.proposerParRegles(vinted, 'Sneakers kids Nike');
  t(r6.length === 1 && r6[0].id === '1257', 'A6b genre lu par un synonyme (kids) ⇒ le rayon Enfants seul');
  const r7 = P.proposerParRegles(lbc, 'Paire de chaussures Adidas');
  t(r7.length === 1 && r7[0].ids.join('/') === '70/53', 'A7 Leboncoin ⇒ Mode › Chaussures');
  const r8 = P.proposerParRegles(vc, 'Baskets femme Veja');
  t(r8.length === 1 && r8[0].ids.join('/') === 'u2/c2/s3', 'A8 Vestiaire ⇒ Femme › Chaussures › Baskets');
  const r9 = P.proposerParRegles(ebay, 'Montre automatique');
  t(r9.length === 1 && r9[0].ids.join('/') === '281/31387', 'A9 eBay ⇒ Bijoux, montres › Montres');
  const r10 = P.proposerParRegles(ebay, 'Baskets homme');
  t(r10.length === 1 && r10[0].id === '15709', 'A10 eBay « baskets homme » ⇒ feuille Homme');
  const p0 = await P.proposerCategorie({ site: 'vinted', arbre: vinted, at: 'x', article: { titre: 'Sneakers homme Nike' } });
  t(p0.par === 'regles' && p0.candidates.length === 1 && p0.candidates[0].id === '1242' && p0.candidates[0].noms.length === 3 && p0.candidates[0].at === 'x', 'A11 sans modèle ⇒ règles, choix complet (forme de choixFeuille)');

  // ── B. AVEC L'IA DU NAVIGATEUR (faux modèle) ────────────────────────────────────────────────────────────────────
  let appelsFetch = 0; const fetch0 = global.fetch; global.fetch = async () => { appelsFetch++; throw new Error('réseau interdit'); };
  const enums = [];
  const faux = (choisir, { refuse = false, panne = false } = {}) => ({ create: async () => { if (refuse) throw new Error('non'); return {
    prompt: async (entree, opts) => { if (panne) throw new Error('panne'); const e = opts && opts.responseConstraint && opts.responseConstraint.properties.choix.enum; enums.push(e); return JSON.stringify({ choix: choisir(e || [], entree) }); },
    destroy() {} }; } });
  const parMot = (mots) => (e) => e.find((x) => mots.some((m) => x.toLowerCase().includes(m))) || 'aucune';
  const b1 = await P.proposerCategorie({ site: 'vinted', arbre: vinted, article: { titre: 'Baskets' }, api: faux(parMot(['hommes', 'chaussures', 'baskets'])) });
  t(b1.par === 'ia' && b1.candidates.length === 1 && b1.candidates[0].ids.join('/') === '5/1231/1242', 'B1 IA : descente jusqu’à la feuille');
  t(enums.length === 3 && enums[0].includes('aucune') && enums[0].length === vinted.racines.length + 1 && enums[1].join() === ['Chaussures', 'Vêtements', 'aucune'].join(), 'B2 chaque cran : enum = les enfants + « aucune »');
  const b3 = await P.proposerCategorie({ site: 'vinted', arbre: vinted, article: { titre: 'Sneakers homme' }, api: faux(() => 'Chaussures de sport inventées') });
  t(b3.par === 'regles' && b3.candidates[0] && b3.candidates[0].id === '1242', 'B3 réponse hors liste ⇒ règles');
  const b4 = await P.proposerCategorie({ site: 'vinted', arbre: vinted, article: { titre: 'Sneakers homme' }, api: faux(() => 'aucune') });
  t(b4.par === 'regles', 'B4 « aucune » ⇒ règles');
  const b5 = await P.proposerCategorie({ site: 'leboncoin', arbre: lbc, article: { titre: 'chaussures' }, api: faux(parMot(['mode', 'chaussures']), { panne: true }) });
  t(b5.par === 'regles' && b5.candidates[0].id === '53', 'B5 panne du modèle ⇒ règles');
  const b6 = await P.proposerCategorie({ site: 'ebay', arbre: ebay, article: { titre: 'Montre' }, api: faux(parMot(['bijoux', 'montres']), { refuse: true }) });
  t(b6.par === 'regles' && b6.candidates[0].id === '31387', 'B6 session refusée ⇒ règles');
  // Un modèle qui s'arrête sur une BRANCHE (« aucune » au 2e cran) : jamais une branche rendue.
  let n = 0;
  const b7 = await P.proposerCategorie({ site: 'vinted', arbre: vinted, article: { titre: 'zzz' }, api: faux((e) => (n++ === 0 ? 'Femmes' : 'aucune')) });
  t(!b7.candidates.some((c) => !estFeuille(vinted, c.id)), 'B7 jamais une branche proposée');
  const b8 = await P.proposerCategorie({ site: 'vestiaire', arbre: vc, article: { titre: 'Baskets' }, api: faux(parMot(['femme', 'chaussures', 'baskets'])) });
  t(b8.par === 'ia' && b8.candidates[0].ids.join('/') === 'u2/c2/s3', 'B8 Vestiaire par l’IA');
  t(appelsFetch === 0, 'B9 aucun appel réseau');
  global.fetch = fetch0;

  // ── C. MARQUE, TAILLE, ÉTAT ───────────────────────────────────────────────────────────────────────────────────────
  const champs = [{ cle: 'brand', nom: 'Marque', valeurs: ['Nike', 'Adidas', 'Nike Air'], mode: 'SELECTION_ONLY' },
    { cle: 'shoe_size', nom: 'Pointure', valeurs: ['41', '42', '42,5', '43'], mode: 'SELECTION_ONLY' },
    { cle: 'condition', nom: 'État', valeurs: ['État neuf', 'Très bon état', 'Bon état', 'État satisfaisant'], mode: 'SELECTION_ONLY' },
    { cle: 'color', nom: 'Couleur', valeurs: ['Noir', 'Blanc'], mode: 'SELECTION_ONLY' }];
  const c1 = P.proposerAttributsRegles(champs, { titre: 'Nike Air Max 90 pointure 42', etat: 'Très bon état' });
  t(c1.brand === 'Nike Air' && c1.shoe_size === '42' && c1.condition === 'Très bon état' && !('color' in c1), 'C1 marque/taille/état dans la liste du site (et rien d’autre)');
  const c2 = P.proposerAttributsRegles(champs, { titre: 'Nike pointure 42 ou pointure 43', taille: '42 / 43' });
  t(!c2.shoe_size, 'C2 deux tailles lues ⇒ rien');
  const c3 = P.proposerAttributsRegles(champs, { titre: 'Nike pointure 42', etat: 'Très bon état' }, { brand: 'Adidas', shoe_size: '43' });
  t(!c3.brand && !c3.shoe_size && c3.condition === 'Très bon état', 'C3 SA valeur jamais réécrite');
  const c4 = P.proposerAttributsRegles([{ cle: 'c', nom: 'Condition', valeurs: ['New', 'Used'], mode: 'SELECTION_ONLY' }], { etat: 'Très bon état' });
  t(!c4.c, 'C4 état sans équivalent exact ⇒ rien');
  const c5 = P.proposerAttributsRegles([{ cle: 'US Shoe Size', nom: 'US Shoe Size', valeurs: [], mode: 'FREE_TEXT' }, { cle: 'x', nom: 'Pointure', valeurs: ['40'], mode: 'SELECTION_ONLY' }], { taille: '44' });
  t(c5['US Shoe Size'] === '44' && !c5.x, 'C5 texte libre seulement là où le site l’accepte');
  const c6 = await P.proposerAttributsIA({ api: faux(() => 'Inventée'), site: 'ebay', champs, article: { titre: 'Nike' } });
  t(Object.keys(c6).length === 0, 'C6 IA hors liste ⇒ rien');
  const c7 = await P.proposerAttributsIA({ api: faux((e) => (e.includes('Bon état') ? 'Bon état' : 'aucune')), site: 'ebay', champs, article: { titre: 'Nike' }, dejaPoses: { brand: 'Nike' } });
  t(c7.condition === 'Bon état' && !c7.brand && !c7.color, 'C7 IA : seulement marque/taille/état encore vides, dans la liste');

  // ── D. L'ÉCRAN ──────────────────────────────────────────────────────────────────────────────────────────────────
  const reg = sansCommentaires(lire(racine, 'src/publier/categoriePropose.js'));
  const comp = sansCommentaires(lire(racine, 'src/publier/PropositionCategorie.jsx'));
  const fsx = sansCommentaires(lire(racine, 'src/publier/FicheSites.jsx'));
  const atl = sansCommentaires(lire(racine, 'src/atelier/Atelier.jsx'));
  t(reg && !/fetch\s*\(|\/api\/|apiKey|api_key|sk-ant|anthropic|openai/i.test(reg), 'D1 règle : aucun réseau, aucune clé');
  t(comp && !/\/api\/ai|apiKey|sk-ant|anthropic|openai/i.test(comp) && /moteurIA\(\{\s*sorte:\s*'categorie'/.test(comp) && /m\.api && !m\.telecharger/.test(comp) && !/appareilMobile/.test(comp), 'D2 (22 déc., revue) la porte unique moteurIA : Chrome PRÊT ou l’IA en ligne de son abonnement (téléphone compris), jamais un téléchargement sans geste, aucune clé');
  const hooks = (comp.match(/export function use[\s\S]*?\n}\n/g) || []).join('\n');
  t(hooks && !/onChoisir|onChanger|onValider/.test(hooks), 'D3 les crochets ne choisissent jamais rien (aucun choix posé en silence)');
  t(/fs\.propose\.parIa/.test(comp) && /function Pourquoi[\s\S]*fs\.propose\.parIa/.test(comp), 'D4 « IA de Chrome » seulement sous « Pourquoi ? »');
  const fr = lire(racine, 'src/i18n/langues/fr/atelierVente.js');
  // (22 déc. soir, Julien : « ça fait pas très vendeur ») AUCUN texte visible ne nomme le moteur qui a travaillé.
  const lignesIA = fr.split('\n').filter((l) => /IA de Chrome|IA en ligne/.test(l) && /"fs\.propose\./.test(l));
  t(!lignesIA.length && /fs\.propose\.parIa/.test(fr), 'D5 la clé « Pourquoi » ne nomme plus le moteur (ni « IA de Chrome » ni « IA en ligne »)', lignesIA);
  t(/<PropositionCategorie[^>]*onChoisir=\{\(c\)\s*=>\s*choisirCat\(c\.id\)\}/.test(fsx) && /!cat\s*\?\s*<PropositionCategorie/.test(fsx), 'D6 FeuilleSite : proposée tant qu’il n’a rien choisi, prise par SON toucher');
  t(/AttributsProposes[^>]*onValider=\{validerAttributs\}/.test(fsx) && /!String\(a\[c\.cle\][^)]*\)\.trim\(\)\)\s*a\[c\.cle\]\s*=/.test(fsx), 'D7 attributs : un toucher, SES valeurs jamais réécrites');
  t(/catEtat === 'vide' \? <PropositionCategorie site="vinted"[^>]*onChoisir=\{\(c\)\s*=>\s*choisirVinted\(c\.id\)\}/.test(atl), 'D8 Vinted (atelier) : proposée seulement catégorie vide, prise par SON toucher');
  return { ok, ko };
}

const MUTATIONS = [
  ['src/publier/categoriePropose.js', 'if (!nd.e) return nd.id;', 'return nd.id;', 'branche rendue comme feuille'],
  ['src/publier/categoriePropose.js', 'return lib.indexOf(o.choix);', 'return Math.max(0, lib.indexOf(o.choix));', 'réponse hors liste acceptée'],
  ['src/publier/categoriePropose.js', 'return notes.filter((n) => n.score === meilleur).slice(0, Math.max(1, max));', 'return notes.slice(0, Math.max(1, max));', 'candidates moins bonnes proposées'],
  ['src/publier/categoriePropose.js', 'if (rayons.some((g) => g === genre)) score += 2; else if (rayons.length) score -= 2;', '', 'genre ignoré'],
  ['src/publier/categoriePropose.js', "if (nombres.length !== 1) return '';", "if (!nombres.length) return '';", 'deux tailles ⇒ une choisie'],
  ['src/publier/categoriePropose.js', 'if (!c || court(dejaPoses && dejaPoses[c.cle], 80)) continue;', 'if (!c) continue;', 'SA valeur réécrite'],
  ['src/publier/categoriePropose.js', "    return '';                                   // l'état lu", "    return (champ.valeurs || [])[0] || '';  // l'état lu", 'état deviné'],
  ['src/publier/categoriePropose.js', "const c = id ? choixFeuille(arbre, id, at) : null;", "const c = id ? { id, ids: [id], noms: ['?'], at } : null;", 'choix IA non revérifié'],
  ['src/publier/PropositionCategorie.jsx', "if ((await f.etatIA()) !== 'disponible') return null;", '', 'modèle lancé sans être prêt'],
  ['src/publier/FicheSites.jsx', "{!cat ? <PropositionCategorie", "{true ? <PropositionCategorie", 'proposée par-dessus SON choix'],
];

(async () => {
  if (process.argv.includes('--mutation')) {
    let rouges = 0;
    for (const [f, a, b, nom] of MUTATIONS) {
      const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cat-prop-'));
      for (const g of ['src/publier/categoriePropose.js', 'src/publier/arbres.js', 'src/publier/PropositionCategorie.jsx', 'src/publier/FicheSites.jsx', 'src/atelier/Atelier.jsx', 'src/i18n/langues/fr/atelierVente.js']) {
        fs.mkdirSync(path.dirname(path.join(dir, g)), { recursive: true }); fs.copyFileSync(path.join(R, g), path.join(dir, g));
      }
      fs.writeFileSync(path.join(dir, 'package.json'), '{"type":"module"}');
      const s = fs.readFileSync(path.join(dir, f), 'utf8');
      if (!s.includes(a)) { console.log('  ✗ mutation introuvable : ' + nom); continue; }
      fs.writeFileSync(path.join(dir, f), s.replace(a, b));
      const r = await verifier(dir);
      if (r.ko.length) { rouges++; console.log('  ✓ rougit : ' + nom + ' (' + r.ko[0] + ')'); } else console.log('  ✗ reste vert : ' + nom);
      fs.rmSync(dir, { recursive: true, force: true });
    }
    console.log(`${rouges}/${MUTATIONS.length} mutations rougissent`);
    process.exit(rouges === MUTATIONS.length ? 0 : 1);
  }
  const r = await verifier(R);
  for (const k of r.ko) console.log('  ✗ ' + k);
  console.log(`audit-categorie-proposee : ${r.ok} verts, ${r.ko.length} rouges`);
  process.exit(r.ko.length ? 1 : 0);
})();
