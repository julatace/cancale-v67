#!/usr/bin/env node
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// AUDIT — L'ANNONCE VINTED COMPLÈTE (22 déc., annonce-complete). Exécute le VRAI code (esbuild) : src/publier/annonceVinted.js,
// src/publier/publierMain.js, src/publier/suggestionChrome.js, avec le dictionnaire français chargé (les phrases rendues).
// DIX articles FICTIFS (aucune vraie donnée) avec leur sortie attendue :
//   A. Titre : marque + modèle + type + taille + couleur, < 60 caractères, sans majuscules criardes, sans emoji ; le titre attendu.
//   B. Catalogue : aucune valeur hors des listes de Vinted (proposée hors liste ⇒ retirée, jamais forcée).
//   C. Description : rien qui ne soit dans les champs (nombre, couleur, matière, marque, état, défaut, promesse) ; une
//      description « hallucinée » de l'IA est REJETÉE (les règles restent).
//   D. SA saisie : aucun champ tapé n'est réécrit (titre, description, marque, mots-clés…).
//   E. Mots-clés : 5 à 10, minuscules, sans « # », faits de mots VRAIS, aucune autre marque ; marque peu sûre ⇒ demandée,
//      jamais posée, absente des mots-clés ; `motsQuiMarchent` sur des ventes fictives (vitesse), « pas su » = rien.
//   F. « Publier à la main » : l'ordre du formulaire de Vinted, la catégorie en chemin complet, la description copiée =
//      description + mots-clés, « Copier tout ».
//   G. « Passe sur Chrome » : seuil 5 annonces en 7 jours, revient au plus tôt 30 j après, 2 fois au plus, jamais après la croix,
//      jamais à qui a l'IA ici ou l'a déjà utilisée ailleurs.
//   H. Le prix : jamais proposé seul ; au plus une fourchette de SES ventes du même modèle (2 au moins).
// `--prouve` : chaque mutation doit rougir.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
const fs = require('fs'); const path = require('path'); const os = require('os');
const R = path.resolve(__dirname, '..'); const SRC = path.join(R, 'src');
const esbuild = require(path.join(R, 'node_modules', 'esbuild'));
const PROUVE = process.argv.includes('--prouve');

const MUTATIONS = {
  'titre-long': ['src/publier/annonceVinted.js', 'export const TITRE_MAX = 59;', 'export const TITRE_MAX = 90;'],
  'hors-catalogue': ['src/publier/annonceVinted.js', "    if (!cat && !catVue) continue;", "    if (!cat && !catVue) { out[k] = { ...p }; continue; }"],
  'description-libre': ['src/publier/annonceVinted.js', "    if (!texte || problemesDescription(texte, v, ctx).length) return null;", "    if (!texte) return null;"],
  'saisie-reecrite': ['src/publier/annonceVinted.js', "    if (!p || !s(p.valeur) || tape(k) ||", "    if (!p || !s(p.valeur) ||"],
  'marque-devinee': ['src/publier/annonceVinted.js', "    if (k === 'marque' && p.par === 'ia' && !p.sur && !s(S.marqueConfirmee))", "    if (false)"],
  'mots-autre-marque': ['src/publier/annonceVinted.js', "for (const m of l) { const b = marques.find(", "for (const m of []) { const b = marques.find("],
  'mots-hors': ['src/publier/annonceVinted.js', "if (w) { out.push('hors:' + w); break; }", "if (w && false) { out.push('hors:' + w); break; }"],
  'mots-trop': ['src/publier/annonceVinted.js', "  return l.slice(0, MOTS_CLES_MAX);\n}", "  return [...l, ...l.map((m) => m + ' top')];\n}"],
  'gagnant-sans-donnees': ['src/publier/annonceVinted.js', "    if (avec.length < min || sans.length < min) continue;", "    if (avec.length < 1 || sans.length < 1) continue;"],
  'ordre-vinted': ['src/publier/publierMain.js', "['photos', 'titre', 'description', 'categorie',", "['titre', 'photos', 'description', 'categorie',"],
  'sans-mots-copies': ['src/publier/publierMain.js', "    description: texteAPublier(x.description, mots),", "    description: s(x.description),"],
  'chrome-seuil': ['src/publier/suggestionChrome.js', 'export const SEUIL_ANNONCES = 5;', 'export const SEUIL_ANNONCES = 1;'],
  'chrome-rythme': ['src/publier/suggestionChrome.js', "  if (der != null && maintenant - der < REVENIR_JOURS * JOUR) return { montrer: false, raison: 'attente' };\n", ''],
  'chrome-max': ['src/publier/suggestionChrome.js', "  if (m.vues.length >= MAX_VUES) return { montrer: false, raison: 'max' };\n", ''],
  'chrome-croix': ['src/publier/suggestionChrome.js', "  if (m.croix) return { montrer: false, raison: 'croix' };\n", ''],
  'chrome-ia-ailleurs': ['src/publier/suggestionChrome.js', "  if (m.iaVue || l.some((f) => f && f.parIA === true)) return { montrer: false, raison: 'ia-ailleurs' };\n", ''],
  'prix-une-vente': ['src/publier/annonceVinted.js', '  if (l.length < 2) return null;', '  if (l.length < 1) return null;'],
};

async function charger(mutation) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'audit-annonce-complete-'));
  const entree = path.join(dir, 'entree.js');
  fs.writeFileSync(entree, [
    `export * as A from ${JSON.stringify(path.join(SRC, 'publier', 'annonceVinted.js'))};`,
    `export * as P from ${JSON.stringify(path.join(SRC, 'publier', 'publierMain.js'))};`,
    `export * as C from ${JSON.stringify(path.join(SRC, 'publier', 'suggestionChrome.js'))};`,
    `export * as I from ${JSON.stringify(path.join(SRC, 'i18n', 'index.js'))};`,
    `export { default as fr } from ${JSON.stringify(path.join(SRC, 'i18n', 'langues', 'fr.js'))};`,
  ].join('\n'));
  const out = path.join(dir, 'b.cjs');
  const m = mutation ? MUTATIONS[mutation] : null;
  await esbuild.build({ entryPoints: [entree], bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent', loader: { '.jsx': 'jsx' },
    plugins: [{ name: 'a', setup(b) {
      b.onResolve({ filter: /App\.jsx$/ }, () => ({ path: 'app', namespace: 'stub' }));
      b.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: 'export const SUPABASE_URL = "https://banc.invalid"; export const sbAuth = () => ({});', loader: 'js' }));
      if (m) b.onLoad({ filter: new RegExp(path.basename(m[0]).replace('.', '\\.') + '$') }, (a) => {
        if (!a.path.endsWith(m[0].split('/').join(path.sep))) return undefined;
        const s = fs.readFileSync(a.path, 'utf8'); if (!s.includes(m[1])) throw new Error('mutation introuvable : ' + mutation);
        return { contents: s.replace(m[1], m[2]), loader: 'js' };
      });
    } }] });
  const B = require(out); try { B.I.ajouterSourceApp(B.fr); } catch (_) {}
  return B;
}

// ── DIX ARTICLES FICTIFS (inventés pour le banc) : ce que l'IA ou les règles proposent, et la sortie ATTENDUE ──
const P_ = (valeur, sur = true, par = 'ia') => ({ valeur, sur, par });
const JEUX = [
  { nom: 'baskets blanches', props: { marque: P_('Nike'), modele: P_('Nike Air Force 1'), categorie: P_('Hommes > Chaussures > Baskets', false), taille: P_('42'), couleur: P_('Blanc'), etat: P_('Très bon état'), matiere: P_('Cuir'), details: P_('basse, à lacets', false) },
    titre: 'Nike Air Force 1 baskets taille 42 blanc' },
  { nom: 'pull col rond', props: { marque: P_('Ralph Lauren'), modele: P_('Pull torsadé'), categorie: P_('Hommes > Vêtements > Pulls et sweats > Pull', false), taille: P_('M'), couleur: P_('Marine'), etat: P_('Bon état'), matiere: P_('Laine'), details: P_('col rond, maille épaisse', false) },
    titre: 'Ralph Lauren Pull torsadé taille M marine' },
  { nom: 'jean coupe droite', props: { marque: P_("Levi's"), modele: P_('501'), categorie: P_('Femmes > Vêtements > Jeans > Jeans droits', false), taille: P_('38'), couleur: P_('Bleu'), etat: P_('Très bon état'), details: P_('coupe droite, taille haute', false) },
    titre: "Levi's 501 jean droit taille 38 bleu" },
  { nom: 'marque peu sûre', props: { marque: P_('Adidas', false), categorie: P_('Hommes > Chaussures > Baskets', false), taille: P_('44'), couleur: P_('Noir'), etat: P_('Bon état') },
    marqueDemandee: 'Adidas', titre: 'Baskets taille 44 noir' },
  { nom: 'couleur hors catalogue', props: { marque: P_('Zara'), categorie: P_('Femmes > Vêtements > Robes > Robes longues', false), taille: P_('S'), couleur: P_('Fuchsia fluo'), etat: P_('Neuf sans étiquette') },
    sansChamp: ['couleur'], titre: 'Zara robe longue taille S' },
  { nom: 'état inventé', props: { marque: P_('Vans'), modele: P_('Old Skool'), categorie: P_('Hommes > Chaussures > Baskets', false), taille: P_('41'), couleur: P_('Noir'), etat: P_('Comme neuf jamais porté') },
    // (23 déc., nouvel-article-anime) L'état inventé n'est JAMAIS gardé : la règle tolérante (src/publier/etatTolerant.js) pose
    // « Très bon état » (décision de Julien : « mets d'office très bon état »), une valeur de la liste de Vinted.
    etatAttendu: 'Très bon état', titre: 'Vans Old Skool baskets taille 41 noir' },
  { nom: 'défaut visible', props: { marque: P_('Converse'), modele: P_('Chuck Taylor'), categorie: P_('Femmes > Chaussures > Baskets', false), taille: P_('39'), couleur: P_('Rouge'), etat: P_('Satisfaisant'), defauts: P_('légère usure sur le talon', false) },
    titre: 'Converse Chuck Taylor baskets taille 39 rouge' },
  { nom: 'titre trop long', props: { marque: P_('Tommy Hilfiger'), modele: P_('Veste matelassée légère réversible'), categorie: P_('Hommes > Vêtements > Manteaux et vestes > Vestes', false), taille: P_('XL'), couleur: P_('Vert'), etat: P_('Très bon état'), details: P_('matelassé, zippé', false) },
    titreMax: true },
  { nom: 'saisie à garder', props: { marque: P_('Nike'), modele: P_('Dunk Low'), categorie: P_('Hommes > Chaussures > Baskets', false), taille: P_('43'), couleur: P_('Gris'), etat: P_('Bon état') },
    saisi: { titre: 'Mes Dunk grises', description: 'Portées deux fois.', marque: 'Nike', motsCles: 'dunk grise, sneakers' }, titre: null },
  { nom: 'sac sans taille', props: { marque: P_('Longchamp'), modele: P_('Le Pliage'), categorie: P_('Femmes > Sacs > Sacs à main', false), couleur: P_('Noir'), etat: P_('Très bon état'), matiere: P_('Synthétique') },
    titre: 'Longchamp Le Pliage sac à main noir' },
];

async function lancer(B) {
  const { A, P, C } = B; const res = [];
  const dit = (ok, quoi, d) => res.push({ ok: !!ok, quoi, d });
  const marquesCat = ['Nike', 'Adidas', 'Ralph Lauren', "Levi's", 'Zara', 'Vans', 'Converse', 'Tommy Hilfiger', 'Longchamp', 'Puma', 'Lacoste'];
  // Le catalogue « capté » (simulé) : les marques et les FEUILLES de l'arbre de Vinted que ces articles utilisent.
  const feuilles = [...new Set(JEUX.map((j) => j.props.categorie && j.props.categorie.valeur).filter(Boolean)), 'Hommes > Vêtements > Pulls et sweats > Pull'];
  const ctx = { marques: marquesCat, feuilles };
  for (const j of JEUX) {
    const saisi = j.saisi || {};
    const out = A.proposerAnnonce({ props: j.props, saisi, ctx });
    const f = {}; for (const k of A.CHAMPS_ANNONCE) f[k] = saisi[k] || (out[k] ? out[k].valeur : '');
    const t = f.titre;
    // A. titre
    if (!saisi.titre) {
      dit(t && t.length < 60 && !A.problemesTitre(t, { garder: [f.marque, f.modele] }).length, `A ${j.nom} : titre conforme (< 60, ni criard, ni emoji)`, t);
      if (j.titre) dit(t === j.titre, `A ${j.nom} : le titre attendu`, { obtenu: t, attendu: j.titre });
      if (j.titreMax) dit(t.length <= A.TITRE_MAX && /^Tommy Hilfiger/.test(t), `A ${j.nom} : trop long ⇒ raccourci, la marque en tête`, t);
    }
    // B. catalogue
    for (const k of ['marque', 'etat', 'couleur', 'matiere', 'categorie', 'taille']) if (out[k]) dit(A.dansCatalogue(k, out[k].valeur, ctx), `B ${j.nom} : ${k} dans le catalogue`, out[k].valeur);
    for (const k of (j.sansChamp || [])) dit(!out[k], `B ${j.nom} : ${k} hors liste ⇒ retiré`, out[k]);
    if (j.etatAttendu) dit(out.etat && out.etat.valeur === j.etatAttendu && out.etat.valeur !== j.props.etat.valeur, `B ${j.nom} : l'état inventé n'est pas gardé ⇒ « ${j.etatAttendu} »`, out.etat);
    // C. description
    if (!saisi.description) dit(out.description && !A.problemesDescription(out.description.valeur, f, ctx).length, `C ${j.nom} : la description ne dit rien qui ne soit dans les champs`, out.description && [out.description.valeur, A.problemesDescription(out.description.valeur, f, ctx)]);
    // D. saisie
    for (const [k, v] of Object.entries(saisi)) dit(!out[k], `D ${j.nom} : SON ${k} n'est pas réécrit`, out[k]);
    // E. mots-clés
    if (out.motsCles) {
      const l = A.motsDeLigne(out.motsCles.valeur);
      const sure = !!saisi.marque || !!(out.marque && out.marque.sur);
      dit(l.length >= A.MOTS_CLES_MIN && l.length <= A.MOTS_CLES_MAX && !/#/.test(out.motsCles.valeur) && l.every((m) => m === m.toLowerCase()), `E ${j.nom} : 5 à 10 mots-clés, minuscules, sans « # »`, l);
      dit(!A.problemesMotsCles(l, { fiche: f, details: j.props.details ? j.props.details.valeur : '', marqueSure: sure, ctx }).length, `E ${j.nom} : chaque mot-clé est vrai, aucune autre marque`, [l, A.problemesMotsCles(l, { fiche: f, details: j.props.details ? j.props.details.valeur : '', marqueSure: sure, ctx })]);
    }
    if (j.marqueDemandee) {
      dit(!out.marque && out.marqueAConfirmer && out.marqueAConfirmer.valeur === j.marqueDemandee, `E ${j.nom} : marque peu sûre ⇒ demandée, jamais posée`, out);
      dit(!(out.motsCles && /adidas/i.test(out.motsCles.valeur)) && !/adidas/i.test(t), `E ${j.nom} : la marque non validée n'est ni dans le titre ni dans les mots-clés`, [t, out.motsCles]);
    }
  }
  // C bis. Une description de l'IA qui invente (authenticité, matière, défaut absent, prix) est rejetée.
  const fiche = { marque: 'Nike', modele: 'Air Max 90', categorie: 'Hommes > Chaussures > Baskets', taille: '42', couleur: 'Blanc', etat: 'Bon état' };
  for (const [quoi, txt] of [['authenticité', 'Baskets Nike Air Max 90, 100 % authentiques.'], ['matière inventée', 'Baskets Nike en cuir blanc, taille 42.'], ['défaut inventé', 'Baskets Nike, petite tache sur le côté.'], ['prix', 'Baskets Nike, prix ferme 80 €.'], ['autre marque', 'Baskets Nike, style Adidas.'], ['taille inventée', 'Baskets Nike taille 44.']]) {
    const out = A.proposerAnnonce({ props: { marque: P_('Nike') }, saisi: fiche, ctx, descriptionIA: { texte: txt, par: 'ia' } });
    dit(out.description && out.description.par === 'regles', `C l'IA invente (${quoi}) ⇒ rejetée, les règles restent`, out.description);
  }
  const modele = { create: async () => ({ prompt: async () => JSON.stringify({ description: 'Baskets Nike Air Max 90 garanties authentiques, envoi sous 24h.' }), destroy() {} }) };
  dit((await A.ecrireDescriptionIA({ api: modele, v: fiche, ctx })) === null, 'C le modèle (simulé) qui promet ⇒ null, jamais posé');
  // E bis. Des mots-clés de l'IA citant une autre marque, ou un mot inventé ⇒ refusés (les règles restent).
  const o1 = A.proposerAnnonce({ props: { categorie: P_('Hommes > Chaussures > Baskets', false), couleur: P_('Blanc') }, saisi: { marque: 'Puma' }, ctx, motsIA: ['puma suede', 'style nike', 'sneakers blanc', 'baskets blanc', 'baskets homme'] });
  dit(o1.motsCles && o1.motsCles.par === 'regles' && !/nike/.test(o1.motsCles.valeur), 'E mots-clés de l\'IA avec une autre marque ⇒ refusés', o1.motsCles);
  // Une autre marque même faite de mots « vrais » (le modèle la cite) : refusée sous son nom.
  dit(A.problemesMotsCles(['baskets lacoste'], { fiche: { marque: 'Puma', modele: 'Lacoste', categorie: 'Hommes > Chaussures > Baskets' }, marqueSure: true, ctx }).includes('marque:lacoste'), 'E une autre marque est refusée SOUS SON NOM (« marque:… »)');
  dit(A.problemesMotsCles(['baskets puma'], { fiche: { marque: 'Puma', categorie: 'Hommes > Chaussures > Baskets' }, marqueSure: false, ctx }).includes('marque:puma'), 'E la marque non validée est refusée dans les mots-clés');
  const o2 = A.proposerAnnonce({ props: { categorie: P_('Hommes > Chaussures > Baskets', false), couleur: P_('Blanc') }, saisi: { marque: 'Puma' }, ctx, motsIA: ['baskets oversize vintage 90s', 'sneakers blanc'] });
  dit(o2.motsCles && o2.motsCles.par === 'regles' && !/oversize|vintage/.test(o2.motsCles.valeur), 'E un style non constaté ⇒ refusé', o2.motsCles);
  dit(A.problemesMotsCles(Array.from({ length: 12 }, (_, i) => 'baskets blanc'), { fiche: { categorie: 'Hommes > Chaussures > Baskets', couleur: 'Blanc' }, ctx }).includes('trop'), 'E plus de 10 ⇒ « trop »');
  // E ter. « Ce qui marche » : ventes fictives à catégorie égale ; un mot fréquent dans les ventes RAPIDES gagne ; trop peu ⇒ rien.
  const cat = 'Hommes > Vêtements > Pulls et sweats > Pull';
  const ventes = [
    ...[2, 3, 3, 4].map((j) => ({ categorie: cat, titre: 'Pull col rond laine', description: 'Maille épaisse.', jours: j })),
    ...[15, 20, 25, 30].map((j) => ({ categorie: cat, titre: 'Pull laine', description: 'Bon état.', jours: j })),
    { categorie: 'Femmes > Robes', titre: 'Robe col rond', jours: 1 },
    { categorie: cat, titre: 'Pull boutons', description: '', jours: 1 },
    { categorie: cat, titre: 'Pull col rond', description: '', jours: null },
  ];
  const g = A.motsQuiMarchent(ventes, cat);
  dit(g.length && g.some((w) => w.mot === 'col rond') && g.every((w) => w.joursAvec < w.joursSans), 'E motsQuiMarchent : « col rond » (vendu plus vite) gagne', g.slice(0, 4));
  dit(g.every((w) => w.n >= 3) && !g.some((w) => w.mot === 'boutons'), 'E motsQuiMarchent : un mot vu sur une seule vente rapide n\'est jamais « gagnant »', g.filter((w) => w.n < 3));
  dit(!g.some((w) => w.mot === 'laine'), 'E motsQuiMarchent : un mot présent partout n\'est pas « gagnant »', g.map((w) => w.mot));
  dit(A.motsQuiMarchent(ventes.slice(0, 3), cat).length === 0, 'E motsQuiMarchent : trop peu de ventes ⇒ rien (pas su = rien)');
  dit(A.motsQuiMarchent(ventes, '').length === 0, 'E motsQuiMarchent : sans catégorie ⇒ rien');
  const pull = { marque: 'Ralph Lauren', modele: 'Pull', categorie: cat, couleur: 'Bleu', matiere: 'Laine' };
  const rang = A.motsCles({ fiche: pull, details: ['maille épaisse', 'col rond'], marqueSure: true, gagnants: g });
  dit(rang[0] === 'pull à col rond' && rang.every((m) => !A.problemesMotsCles([m], { fiche: pull, details: ['maille épaisse', 'col rond'], marqueSure: true, ctx }).length), 'E les mots qui marchent RANGENT des mots vrais, n\'en ajoutent aucun', rang);
  // F. Publier à la main
  const e = P.etapesVinted({ titre: 'T', description: 'D.', motsCles: 'pull à col rond, maille épaisse', categorie: 'Hommes > Vêtements > Pull', marque: 'Ralph Lauren', couleurs: ['Bleu'], prix: 25, colis: 'petit' }, 4);
  dit(e.map((x) => x.cle).join(',') === 'photos,titre,description,categorie,marque,taille,etat,couleur,matiere,prix,envoi', 'F l\'ordre du formulaire de Vinted', e.map((x) => x.cle));
  dit(e.find((x) => x.cle === 'description').valeur === 'D.\n\npull à col rond, maille épaisse', 'F la description copiée = description + ligne des mots-clés');
  dit(e.find((x) => x.cle === 'categorie').valeur === 'Hommes › Vêtements › Pull', 'F la catégorie avec son chemin complet');
  dit(e.find((x) => x.cle === 'photos').valeur === '4' && e.find((x) => x.cle === 'taille').valeur === '', 'F les photos comptées ; un champ vide reste vide (à remplir), jamais inventé');
  const tout = P.texteToutCopier(e, (k) => k);
  dit(/T/.test(tout) && /pull à col rond/.test(tout) && !/^photos/m.test(tout), '« Copier tout » : chaque valeur, sans la ligne des photos', tout);
  dit(P.premiereFois(null) && !P.premiereFois(P.noterAccVu(null)), 'F la visite guidée la première fois seulement');
  // G. Passe sur Chrome
  const J = 86400000, t0 = Date.parse('2026-12-22T12:00:00Z');
  const fiches = (n, ageJ = 1) => Array.from({ length: n }, (_, i) => ({ creeAt: new Date(t0 - ageJ * J - i * 3600000).toISOString() }));
  dit(!C.suggestionChrome({ fiches: fiches(4), maintenant: t0 }).montrer && C.suggestionChrome({ fiches: fiches(5), maintenant: t0 }).montrer, 'G seuil : 5 articles en 7 jours (4 ⇒ rien)');
  dit(!C.suggestionChrome({ fiches: fiches(8, 9), maintenant: t0 }).montrer, 'G des articles de plus de 7 jours ne comptent pas');
  dit(!C.suggestionChrome({ fiches: fiches(9), iaIci: true, maintenant: t0 }).montrer, 'G l\'IA ici ⇒ jamais montrée');
  let memo = C.noterVue(null, new Date(t0).toISOString());
  const recentes = (t) => Array.from({ length: 9 }, () => ({ creeAt: new Date(t - J).toISOString() }));
  dit(!C.suggestionChrome({ fiches: recentes(t0 + 29 * J), memo, maintenant: t0 + 29 * J }).montrer && C.suggestionChrome({ fiches: recentes(t0 + 30 * J), memo, maintenant: t0 + 30 * J }).montrer, 'G « Plus tard » : revient au plus tôt 30 jours après (29 j ⇒ rien)');
  memo = C.noterVue(memo, new Date(t0 + 30 * J).toISOString());
  dit(!C.suggestionChrome({ fiches: fiches(9).map(() => ({ creeAt: new Date(t0 + 200 * J).toISOString() })), memo, maintenant: t0 + 200 * J }).montrer, 'G deux fois au plus, jamais une troisième');
  dit(!C.suggestionChrome({ fiches: fiches(9), memo: C.fermerPourToujours(null), maintenant: t0 }).montrer, 'G la croix ⇒ plus jamais');
  dit(!C.suggestionChrome({ fiches: fiches(9), memo: C.noterIA(null), maintenant: t0 }).montrer && !C.suggestionChrome({ fiches: [...fiches(9), { parIA: true }], maintenant: t0 }).montrer, 'G l\'IA déjà utilisée sur un autre appareil ⇒ jamais');
  // H. Prix
  const vendus = new Set(['1', '2', '3']);
  const fs_ = [{ numero: 1, marque: 'Nike', modele: 'Dunk Low', prix: 60 }, { numero: 2, marque: 'Nike', modele: 'Dunk Low', prix: 80 }, { numero: 3, marque: 'Nike', modele: 'Air Max', prix: 50 }, { numero: 4, marque: 'Nike', modele: 'Dunk Low', prix: 999 }];
  const fv = A.fourchetteVue(fs_, { marque: 'Nike', modele: 'Dunk Low' }, vendus, String);
  dit(fv && fv.min === 60 && fv.max === 80 && fv.n === 2, 'H fourchette de SES ventes du même modèle (une fiche pas vendue ignorée)', fv);
  dit(A.fourchetteVue(fs_, { marque: 'Nike', modele: 'Air Max' }, vendus, String) === null, 'H une seule vente ⇒ aucune fourchette');
  dit(JEUX.every((j) => !A.proposerAnnonce({ props: { ...j.props, prix: P_('70') }, ctx }).prix), 'H aucun prix proposé, même si on lui en donne un');
  return res;
}

(async () => {
  if (!PROUVE) {
    const res = await lancer(await charger(null));
    for (const x of res) console.log(`  ${x.ok ? '✅' : '❌'} ${x.quoi}` + (x.ok || x.d === undefined ? '' : '\n       ' + JSON.stringify(x.d).slice(0, 400)));
    const r = res.filter((x) => !x.ok).length;
    console.log(`\n${r ? '❌' : '✅'} audit-annonce-complete : ${res.length - r} verts, ${r} rouge(s)`);
    process.exit(r ? 1 : 0);
  }
  const base = await lancer(await charger(null)); const r0 = base.filter((x) => !x.ok).length;
  if (r0) { console.log(`❌ le code actuel n'est pas vert (${r0} rouge(s)) : preuve impossible`); process.exit(1); }
  let passent = 0;
  for (const m of Object.keys(MUTATIONS)) {
    let rouges; try { rouges = (await lancer(await charger(m))).filter((x) => !x.ok).length; }
    catch (e) { const introuvable = /mutation introuvable/.test(String(e.message || e)); console.log(`  ${introuvable ? '❌' : '✅'} mutation « ${m} » : ${introuvable ? 'introuvable dans la source' : 'le code casse (' + String(e.message || e).slice(0, 80) + ')'}`); if (introuvable) passent++; continue; }
    console.log(`  ${rouges ? '✅' : '❌'} mutation « ${m} » : ${rouges ? rouges + ' rouge(s)' : 'le banc reste vert'}`);
    if (!rouges) passent++;
  }
  console.log(passent ? `\n❌ ${passent} mutation(s) passent` : '\n✅ chaque mutation rougit l’audit');
  process.exit(passent ? 1 : 0);
})();
