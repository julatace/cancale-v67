// ════════════════════════════════════════════════════════════════════════════
//  TITRE FAIT POUR LA RECHERCHE + NOTE DE QUALITÉ D'UNE ANNONCE eBAY (23 déc. 2026, lot ebay-innov, chantiers 9-10)
//        node scripts/audit-ebay-titre-qualite.cjs [--mutation=invente|requis|ordre|couverture|gate]
//  Les VRAIS modules (src/ebay/titreRecherche.js, src/ebay/qualiteAnnonce.js) nourris par la VRAIE lecture des
//  caractéristiques d'eBay (`lireAspects`, api/_lib/ebay-parametres.js) sur une réponse à la forme de la doc officielle
//  Taxonomy `get_item_aspects_for_category` (aspectConstraint.aspectRequired / aspectUsage RECOMMENDED). Données inventées.
//  Ce qui doit rester vrai :
//   · le titre ne contient QUE des mots des faits donnés (500 annonces tirées au hasard, tout type d'article) ;
//   · 80 caractères au plus ; marque, type et taille gardés tant qu'ils tiennent ; on lâche d'abord les mots de catégorie ;
//   · « mots attendus de la catégorie » = les VALEURS remplies des caractéristiques obligatoires puis conseillées ;
//   · un mot d'un titre d'IA qu'aucun fait ne porte est SIGNALÉ (contrôle après l'IA) ;
//   · la note nomme chaque caractéristique obligatoire vide ; un point pas lu ne compte ni pour ni contre (couverture dite) ;
//   · les aides sont branchées derrière la porte de l'IA (19,99 €) dans le formulaire.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path'), fs = require('fs'), os = require('os');
let RACINE = path.join(__dirname, '..');
const MUT = (process.argv.find((a) => a.startsWith('--mutation=')) || '').split('=')[1] || '';
if (MUT) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'etq-mut-'));
  fs.cpSync(path.join(RACINE, 'api'), path.join(tmp, 'api'), { recursive: true });
  fs.cpSync(path.join(RACINE, 'src'), path.join(tmp, 'src'), { recursive: true });
  fs.writeFileSync(path.join(tmp, 'package.json'), '{"type":"module"}');
  const remplace = (f, a, b) => { const p = path.join(tmp, f); const s = fs.readFileSync(p, 'utf8'); if (!s.includes(a)) { console.log('mutation introuvable : ' + a); process.exit(2); } fs.writeFileSync(p, s.replace(a, b)); };
  if (MUT === 'invente') remplace('src/ebay/titreRecherche.js', "let titre = composer();", "let titre = (composer() + ' TOP').trim();");
  if (MUT === 'requis') remplace('src/ebay/qualiteAnnonce.js', "const vides = tous.filter((a) => !rempli(valeurDe(a))).map((a) => String(a.nom));", 'const vides = [];');
  if (MUT === 'ordre') remplace('src/ebay/titreRecherche.js', "for (const k of ['cat', 'matiere', 'etat', 'couleur']) {", "for (const k of ['marque', 'cat', 'matiere', 'etat', 'couleur']) { if (k === 'marque' && composer().length > max) { parts.marque = ''; continue; }");
  if (MUT === 'couverture') remplace('src/ebay/qualiteAnnonce.js', "if (!L) { points.push({ cle, etat: null, part: 0, manque: [], geste: cle }); continue; }", "if (!L) { points.push({ cle, etat: 'ok', part: 1, manque: [], geste: cle }); continue; }");
  if (MUT === 'gate') remplace('src/ecrans/Ebay.jsx', 'horsOffre={iaHorsOffre()}', 'horsOffre={false}');
  RACINE = tmp; process.on('exit', () => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (_) {} });   // (23 déc.) disque serré : la copie s'efface
}
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? '✅ ' : '❌ ') + m + (c || !d ? '' : ' — ' + d)); };

(async () => {
  const T = await import('file://' + path.join(RACINE, 'src/ebay/titreRecherche.js'));
  const Q = await import('file://' + path.join(RACINE, 'src/ebay/qualiteAnnonce.js'));
  const P = await import('file://' + path.join(RACINE, 'api/_lib/ebay-parametres.js'));

  // ── La réponse Taxonomy à la forme de la doc (get_item_aspects_for_category), catégorie « Sacs et sacs à main ».
  const taxo = { aspects: [
    { localizedAspectName: 'Marque', aspectConstraint: { aspectRequired: true, aspectMode: 'FREE_TEXT', aspectUsage: 'RECOMMENDED', itemToAspectCardinality: 'SINGLE' }, aspectValues: [{ localizedValue: 'Marque inventée' }] },
    { localizedAspectName: 'Type', aspectConstraint: { aspectRequired: true, aspectMode: 'SELECTION_ONLY', aspectUsage: 'RECOMMENDED' }, aspectValues: [{ localizedValue: 'Sac à main' }, { localizedValue: 'Sac à dos' }] },
    { localizedAspectName: 'Département', aspectConstraint: { aspectRequired: true, aspectMode: 'SELECTION_ONLY', aspectUsage: 'RECOMMENDED' }, aspectValues: [{ localizedValue: 'Femme' }] },
    { localizedAspectName: 'Couleur', aspectConstraint: { aspectRequired: false, aspectMode: 'FREE_TEXT', aspectUsage: 'RECOMMENDED' } },
    { localizedAspectName: 'Matière extérieure', aspectConstraint: { aspectRequired: false, aspectMode: 'FREE_TEXT', aspectUsage: 'RECOMMENDED' } },
    { localizedAspectName: 'Style', aspectConstraint: { aspectRequired: false, aspectMode: 'FREE_TEXT', aspectUsage: 'RECOMMENDED' } },
    { localizedAspectName: 'Fermeture', aspectConstraint: { aspectRequired: false, aspectMode: 'FREE_TEXT', aspectUsage: 'OPTIONAL' } },
  ] };
  const attributs = P.lireAspects(taxo);
  dit(attributs.length === 7 && attributs[0].requis && attributs[3].recommande && !attributs[6].recommande, 'la vraie lecture d’eBay donne obligatoires / conseillées / facultatives', JSON.stringify(attributs.map((a) => [a.nom, a.requis, a.recommande])));

  // ── A. Le titre : seulement des faits.
  const valeurs = { Marque: 'Marque inventée', Type: 'Sac à main', 'Département': 'Femme', Couleur: 'Noir', 'Matière extérieure': 'Cuir', Style: 'Bandoulière', Fermeture: 'Zip' };
  const mc = T.motsCategorie(attributs, valeurs);
  dit(JSON.stringify(mc) === JSON.stringify(['Femme', 'Bandoulière']), 'mots attendus de la catégorie = valeurs remplies (obligatoires puis conseillées), sans marque/type/couleur/matière déjà placés ni la facultative', JSON.stringify(mc));
  const r = T.titreRecherche({ marque: 'Marque inventée', modele: 'Modèle Alpha petit format', type: 'Sac à main', coloris: 'Noir', matiere: 'Cuir', taille: '', etat: 'Très bon état', motsCategorie: mc });
  dit(r.titre === 'Marque inventée Modèle Alpha petit format Sac à main Noir Cuir Très bon état' && r.laisses.includes('categorie'), 'un sac : 80 dépassés ⇒ les mots de catégorie lâchés d’abord, le reste dans l’ordre', r.titre + ' (' + r.longueur + ')');
  const court = T.titreRecherche({ marque: 'Marque inventée', modele: 'Alpha', type: 'Sac à main', coloris: 'Noir', matiere: 'Cuir', motsCategorie: mc });
  dit(court.titre === 'Marque inventée Alpha Sac à main Noir Cuir Femme Bandoulière', 'la place reste : les mots attendus de la catégorie complètent le titre', court.titre);
  const faitsR = ['Marque inventée', 'Modèle Alpha petit format', 'Sac à main', 'Noir', 'Cuir', 'Très bon état', ...mc];
  dit(T.motsDuTitre(r.titre, faitsR).etrangers.length === 0, 'aucun mot hors des faits', JSON.stringify(T.motsDuTitre(r.titre, faitsR)));
  const montre = T.titreRecherche({ marque: 'Horloger inventé', modele: 'Chrono 42', type: 'Montre', taille: '42 mm', etat: 'Occasion' });
  dit(/^Horloger inventé Chrono 42 Montre 42 mm Occasion$/.test(montre.titre), 'une montre : rien de propre aux chaussures', montre.titre);
  const vide = T.titreRecherche({ marque: '', modele: 'Robe longue', taille: 'M' });
  dit(vide.titre === 'Robe longue M' && !/undefined|null|  /.test(vide.titre), 'un champ inconnu est omis (ni « undefined », ni double espace)', JSON.stringify(vide.titre));
  // Trop long : on lâche d'abord les mots de catégorie, puis matière, état, couleur ; marque, type, taille restent.
  const long = T.titreRecherche({ marque: 'Marque inventée', modele: 'Modèle Alpha édition spéciale très longue série numérotée', type: 'Sac à main', coloris: 'Noir profond', matiere: 'Cuir grainé', taille: 'Grand', etat: 'Très bon état', motsCategorie: ['Femme', 'Bandoulière', 'Soirée'] });
  dit(long.longueur <= 80 && /^Marque inventée/.test(long.titre) && /Sac à main/.test(long.titre) && /Grand/.test(long.titre) && long.laisses[0] === 'categorie', 'trop long : mots de catégorie lâchés d’abord ; marque, type, taille gardés', JSON.stringify(long));
  // 500 annonces tirées au hasard (graine fixe) : jamais un mot inventé, jamais plus de 80.
  let graine = 7; const hasard = () => { graine = (graine * 1103515245 + 12345) % 2147483648; return graine / 2147483648; };
  const MOTS = ['Alpha', 'Bravo', 'robe', 'veste', 'sac', 'montre', 'jean', 'pull', 'laine', 'cuir', 'noir', 'rouge', 'S', 'M', 'XL', '38', '42,5', 'édition', 'vintage', 'Femme', 'Homme', 'Été'];
  const tire = (n) => Array.from({ length: n }, () => MOTS[Math.floor(hasard() * MOTS.length)]).join(' ');
  let pire = null;
  for (let i = 0; i < 500; i++) {
    const f = { marque: tire(1 + Math.floor(hasard() * 3)), modele: tire(Math.floor(hasard() * 12)), type: tire(Math.floor(hasard() * 3)), coloris: tire(Math.floor(hasard() * 2)), matiere: tire(Math.floor(hasard() * 2)), taille: tire(Math.floor(hasard() * 2)), etat: tire(Math.floor(hasard() * 3)), motsCategorie: [tire(1), tire(2), tire(1)] };
    const x = T.titreRecherche(f);
    const e = T.motsDuTitre(x.titre, [f.marque, f.modele, f.type, f.coloris, f.matiere, f.taille, f.etat, ...f.motsCategorie]).etrangers;
    if (x.longueur > 80 || e.length || (f.marque && f.marque.length < 30 && !x.titre.startsWith(f.marque.trim()))) { pire = { f, x, e }; break; }
  }
  dit(!pire, '500 annonces au hasard : ≤ 80, aucun mot inventé, la marque en tête', JSON.stringify(pire).slice(0, 400));
  // Le contrôle après l'IA.
  const ia = T.motsDuTitre('Marque inventée Sac à main Noir RARE authentique Cuir', faitsR);
  dit(JSON.stringify(ia.etrangers) === JSON.stringify(['rare', 'authentique']), 'un titre d’IA : « RARE », « authentique » signalés (aucun fait ne les porte)', JSON.stringify(ia));

  // ── B. La note de qualité.
  const parfait = Q.noteQualite({ titre: r.titre.padEnd(62, ' x').slice(0, 70), aspects: attributs, valeurs, photos: 8, description: 'Un sac inventé pour le banc, porté deux fois.' });
  dit(parfait.note === 100 && parfait.lus === 5, 'tout rempli, 8 photos, 70 caractères ⇒ 100/100, 5 points lus', JSON.stringify(parfait));
  const manque = Q.noteQualite({ titre: 'Sac noir', aspects: attributs, valeurs: { Marque: 'Marque inventée' }, photos: 2, description: '' });
  const pr = manque.points.find((p) => p.cle === 'requis');
  const pc = manque.points.find((p) => p.cle === 'recommandes');
  dit(pr.etat === 'faible' && JSON.stringify(pr.manque) === JSON.stringify(['Type', 'Département']), 'les obligatoires vides sont NOMMÉS (Type, Département)', JSON.stringify(pr));
  dit(pc.manque.join('|') === 'Couleur|Matière extérieure|Style' && !pc.manque.includes('Fermeture'), 'les conseillées vides nommées ; une facultative n’est pas reprochée', JSON.stringify(pc));
  const pt = manque.points.find((p) => p.cle === 'titre');
  dit(pt.etat === 'faible' && pt.restants === 72 && pt.geste === 'titre', 'titre de 8 caractères : 72 libres, son geste', JSON.stringify(pt));
  dit(manque.points.find((p) => p.cle === 'photos').manquent === 4 && manque.note < 50, '2 photos : « ajoute-en 4 », note basse', String(manque.note));
  const sansCat = Q.noteQualite({ titre: 'x'.repeat(70), aspects: null, photos: 6, description: 'Une description assez longue.' });
  dit(sansCat.lus === 3 && sansCat.note === 100 && sansCat.points.filter((p) => p.etat === null).map((p) => p.cle).join(',') === 'requis,recommandes', 'catégorie pas encore choisie : caractéristiques « pas su », ni pour ni contre, couverture 3/5', JSON.stringify(sansCat));
  dit(Q.noteQualite({ titre: 'x'.repeat(81), aspects: [], photos: 6, description: 'Une description assez longue.' }).points[0].manque[0] === 'trop-long', 'un titre de 81 caractères : « trop long »');

  // ── C. Le branchement : derrière la porte de l'IA, la correction en un toucher.
  const app = fs.readFileSync(path.join(RACINE, 'src/ecrans/Ebay.jsx'), 'utf8').replace(/\/\/[^\n]*|\{\/\*[\s\S]*?\*\/\}/g, '');
  dit(/<QualiteFormulaire[\s\S]{0,900}horsOffre=\{iaHorsOffre\(\)\}/.test(app), 'le bloc du formulaire est éteint hors de l’offre qui ouvre l’IA (iaHorsOffre)');
  dit(/surAspects=\{[\s\S]{0,300}aspectsDepuisFiche\(/.test(app) && /if \(!String\(n\[k\] \|\| ''\)\.trim\(\)\) n\[k\] = x/.test(app), 'remplir en un toucher : depuis la fiche, jamais par-dessus une valeur déjà posée');

  console.log(`\n${ok} ✅ · ${ko} ❌${MUT ? '  (mutation : ' + MUT + ')' : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.log('❌ a levé : ' + (e && e.stack || e)); process.exit(1); });
