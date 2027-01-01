#!/usr/bin/env node
// ═══ TOUTE CATÉGORIE VINTED VA SUR eBAY (1er janv. 2027, lot v22-vers-ebay) ═══
// Julien : « on doit pouvoir bien publier un article de Vinted à eBay, même si les catégories ne sont pas exactement les mêmes. »
// Le vrai code (src/ebay/versEbay.js, planVersEbay.js, arbreVinted.js) sur CHAQUE feuille de l'arbre public de Vinted.
//   A. chaque feuille : une recherche, une famille ; les blocages AVANT (table de 23) et APRÈS ; une catégorie neuve de Vinted
//   B. dix articles variés : catégorie, genre, caractéristiques, état
//   C. accord / même famille / familles différentes / eBay muet · SA réponse retenue
//   D. jamais inventé : marque, taille, liste fermée · « Sans marque » · état jamais meilleur
//   E. l'écran et le serveur branchés · F. mutations rouges
// ⚠️ eBay est SIMULÉ : une petite taxonomie écrite ici, aux identifiants FICTIFS (900001…), une recherche par mots. Ce que le vrai eBay
//    répond pour chacune des 2 519 recherches n'est PAS mesuré. Aucune base, aucun réseau.
const fs = require('fs'), path = require('path'), os = require('os');
const { pathToFileURL } = require('url');
const ROOT = path.join(__dirname, '..');
let ok = 0, ko = 0, muet = false; const rates = [];
const dit = (c, n, d = '') => { if (c) ok++; else { ko++; rates.push(n); } if (!muet) console.log((c ? '✅ ' : '❌ ') + n + (c || !d ? '' : ' — ' + d)); };
const lire = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');

const MODE = 'Vêtements, accessoires';
const NOMS = `
${MODE} > Femmes > Vêtements|Robes;Jeans;T-shirts;Chemisiers, blouses;Pulls, gilets;Sweats, vestes à capuche;Manteaux, vestes;Pantalons;Jupes;Shorts;Combinaisons, combishorts;Ensembles;Maillots de bain;Lingerie, nuit;Chaussettes;Collants, bas;Vêtements de sport;Leggings;Tailleurs, blazers;Grossesse, maternité
${MODE} > Femmes > Chaussures|Baskets;Bottes, bottines;Sandales;Escarpins;Ballerines;Mocassins;Chaussons;Mules;Espadrilles
${MODE} > Femmes > Sacs, sacs à main|Sacs à main;Sacs à dos;Pochettes;Porte-monnaie, portefeuilles;Trousses
${MODE} > Femmes > Accessoires|Ceintures;Écharpes, foulards;Chapeaux, bonnets;Gants;Lunettes de soleil;Accessoires cheveux;Parapluies
${MODE} > Hommes > Vêtements|Jeans;T-shirts;Chemises;Pulls, gilets;Sweats, vestes à capuche;Manteaux, vestes;Pantalons;Shorts;Costumes;Maillots de bain;Sous-vêtements;Chaussettes;Vêtements de sport;Pyjamas
${MODE} > Hommes > Chaussures|Baskets;Bottes;Sandales;Chaussures habillées;Mocassins;Chaussons;Espadrilles
${MODE} > Hommes > Accessoires|Ceintures;Écharpes;Chapeaux, casquettes;Gants;Lunettes de soleil;Cravates;Portefeuilles;Sacs
${MODE} > Enfants > Vêtements filles|Robes;Jeans;T-shirts;Pulls;Manteaux, vestes;Pantalons;Jupes;Pyjamas;Ensembles;Maillots de bain;Chaussettes;Sous-vêtements
${MODE} > Enfants > Vêtements garçons|Jeans;T-shirts;Chemises;Pulls;Manteaux, vestes;Pantalons;Pyjamas;Ensembles;Maillots de bain;Chaussettes;Sous-vêtements
${MODE} > Enfants > Chaussures filles|Baskets;Bottes;Sandales
${MODE} > Enfants > Chaussures garçons|Baskets;Bottes;Sandales
Bébé, puériculture > Vêtements bébé|Bodies bébé;Pyjamas, grenouillères bébé;Ensembles bébé;Combinaisons bébé;Chaussures bébé
Bébé, puériculture > Matériel|Poussettes;Sièges auto;Porte-bébés;Lits bébé;Repas bébé;Biberons;Bain bébé;Change, couches;Sécurité bébé;Décoration chambre bébé;Allaitement
Bijoux, montres > Bijoux|Boucles d'oreilles;Colliers, pendentifs;Bracelets;Bagues;Broches;Parures;Bijoux homme
Bijoux, montres > Montres|Montres classiques;Montres enfant;Montres connectées
Jouets et jeux > Jouets|Peluches;Jeux de construction LEGO;Poupées;Figurines;Véhicules miniatures;Jeux d'éveil;Jouets électroniques;Puzzles;Jeux de société;Jeux d'extérieur;Déguisements
Livres, BD, revues > Livres|Romans;Livres jeunesse;BD, mangas;Livres pratiques;Livres scolaires;Magazines, revues
Musique, CD, vinyles > Musique|CD;Vinyles;Cassettes
DVD, cinéma > Films|DVD;Blu-ray;VHS
Jeux vidéo, consoles > Jeux|Jeux vidéo;Consoles;Manettes, accessoires jeux vidéo
Maison > Cuisine, arts de la table|Assiettes;Bols;Services de table;Verres;Tasses, mugs;Couverts;Carafes;Théières, cafetières;Casseroles, poêles;Ustensiles de cuisine;Moules à pâtisserie;Plats
Maison > Linge, décoration|Housses de couette;Draps;Couvertures, plaids;Coussins;Rideaux;Tapis;Serviettes;Nappes;Bougies;Cadres;Vases;Miroirs;Horloges;Luminaires;Rangement;Décoration de Noël;Meubles
Maison > Électroménager|Petit électroménager cuisine;Cafetières;Aspirateurs;Fers à repasser
Jardin, terrasse > Jardin|Outils de jardin;Plantes, graines;Pots de fleurs;Mobilier de jardin;Barbecues;Arrosage;Décoration de jardin
Bricolage > Outils|Outils électriques;Outils à main;Quincaillerie;Peinture;Plomberie;Électricité;Visserie;Sécurité, protection
Image, son > Audio|Casques audio;Enceintes;Hi-Fi;Radios;Téléviseurs;Home cinéma;Projecteurs
Photo, caméscopes > Photo|Appareils photo;Objectifs;Trépieds;Flashs;Caméscopes;Accessoires photo;Films photo
Informatique, réseaux > Informatique|Ordinateurs portables;Ordinateurs de bureau;Écrans;Claviers, souris;Imprimantes;Composants PC;Disques durs, stockage;Câbles informatiques;Tablettes;Réseau, wifi
Téléphonie, mobilité > Téléphones|Téléphones mobiles;Coques, étuis;Chargeurs;Accessoires téléphone;Téléphones fixes
Beauté, bien-être > Beauté|Parfums;Maquillage;Soins visage;Soins corps;Soins cheveux;Manucure;Rasage, épilation;Sèche-cheveux, lisseurs
Sports, vacances > Sports|Vélos;Pièces vélo;Casques vélo;Fitness, musculation;Course à pied;Yoga;Camping, randonnée;Pêche;Escalade;Natation;Plongée;Surf;Football;Basketball;Rugby;Handball;Volleyball;Baseball;Hockey;Tennis;Badminton;Tennis de table;Squash;Padel;Golf;Équitation;Skateboard;Trottinettes;Boxe, arts martiaux;Ski;Snowboard;Patinage;Billard;Fléchettes;Roller;Cricket;Canoë, kayak;Voile
Instruments de musique > Instruments|Guitares;Basses;Batteries, percussions;Claviers, pianos;Violons;Instruments à vent;Amplis;Sonorisation, micros;Accessoires guitare;Partitions;Équipement DJ
Animalerie > Animaux|Chiens;Chats;Oiseaux;Poissons, aquariums;Rongeurs;Reptiles;Chevaux
Loisirs créatifs > Loisirs|Couture, mercerie;Tissus;Tricot, crochet;Laine, fils;Perles, création de bijoux;Scrapbooking;Peinture, dessin;Broderie;Papier;Moulage, modelage;Autocollants
Collections > Collection|Cartes à collectionner;Timbres;Monnaies, billets;Cartes postales;Objets publicitaires;Porte-clés;Rangement de collection;Jeux de plateau miniatures
Équipements bureau, école > Bureau|Stylos, crayons;Cahiers, carnets;Classeurs, rangement de bureau;Agendas;Papeterie;Fournitures scolaires;Chaises de bureau;Calculatrices;Cartables;Cartes de vœux, fêtes
`;
const TAXO = []; { let n = 900000; for (const l of NOMS.trim().split('\n')) { const [ch, noms] = l.split('|'); for (const nom of noms.split(';')) TAXO.push({ id: String(++n), nom, chemin: ch + ' > ' + nom }); } }
const idDe = (fin) => (TAXO.find((c) => c.chemin.endsWith(fin)) || {}).id;

async function controler(dir) {
  const imp = (f) => import(pathToFileURL(path.join(dir, f)).href + '?v=' + Math.random());
  const V = await imp('src/ebay/versEbay.js'), A = await imp('src/ebay/arbreVinted.js'), P = await imp('src/ebay/planVersEbay.js'), C = await imp('src/correspondances.js');
  // La recherche simulée : les mots (racines) de la recherche, dans le nom puis le chemin ; six au plus. `null` : eBay muet.
  const mots = TAXO.map((c) => ({ c, nom: V.motsDe(c.nom), ch: V.motsDe(c.chemin) }));
  const memoQ = new Map(); let demandes = 0;
  const chercher = async (q) => { demandes++; if (memoQ.has(q)) return memoQ.get(q); const m = [...new Set(V.motsDe(q))];
    const l = mots.map((x, i) => ({ c: x.c, i, n: m.reduce((s, w) => s + (x.nom.includes(w) ? 3 : x.ch.includes(w) ? 1 : 0), 0), nom: m.some((w) => x.nom.includes(w)) })).filter((x) => x.nom || x.n >= 2).sort((a, b) => b.n - a.n || a.i - b.i).slice(0, 6).map((x) => x.c);
    memoQ.set(q, l); return l; };
  const feuilles = A.feuillesArbreVinted();

  // ── A. CHAQUE FEUILLE ──
  const connues = feuilles.filter((f) => C.TABLE_VINTED[f.id]).length;
  const sansReq = feuilles.filter((f) => !V.requetesEbay({ catalogId: f.id, chemin: f.chemin }).requetes.length);
  const sansFam = feuilles.filter((f) => !V.requetesEbay({ catalogId: f.id, chemin: f.chemin }).famille);
  const etats = {}, sansChoix = [], mauvaisGenre = []; let trop = 0;
  for (const f of feuilles) { demandes = 0; const r = await V.trouverCategorieEbay({ catalogId: f.id, chemin: f.chemin, titre: '', chercher });
    etats[r.etat] = (etats[r.etat] || 0) + 1; if (!r.choix) sansChoix.push(f); if (demandes > 5) trop++;
    const g = V.genreDuChemin(f.chemin); if (r.choix && ['exact', 'proche'].includes(r.etat) && V.accordGenre(g, r.choix) === 'non') mauvaisGenre.push(f.chemin + ' → ' + r.choix.chemin); }
  const planDe = (f) => P.planEbay({ cle: 'x', numero: '12', conflits: {}, sources: [], champs: { titre: { v: 'T', s: 'x' }, prix: { v: '20', s: 'x' }, photos: { v: ['p'], s: 'x' }, etat: { v: 'Bon état' } } }, null, {}, { catalogId: f.id, chemin: f.chemin }, { facultatif: true });
  const bloques = feuilles.filter((f) => planDe(f).questions.some((q) => q.bloque && /categorie/.test(q.champ)));
  if (!muet) console.log(`   ${feuilles.length} feuilles · AVANT : ${connues} connues, ${feuilles.length - connues} bloquées · APRÈS : ${bloques.length} bloquées à la main · catégorie proposée (eBay simulé) : ${feuilles.length - sansChoix.length} · ${JSON.stringify(etats)}`);
  if (!muet && sansChoix.length) console.log('   sans proposition dans la petite taxonomie simulée (recherche libre à l’écran) : ' + sansChoix.slice(0, 6).map((f) => f.chemin).join(' · '));
  dit(feuilles.length === 2519 && connues === 23, 'A1 l’arbre entier : 2519 feuilles, 23 connues avant', feuilles.length + '/' + connues);
  dit(!sansReq.length, 'A2 chaque feuille donne une recherche eBay', sansReq.slice(0, 3).map((f) => f.chemin).join(' · '));
  dit(!sansFam.length, 'A3 chaque feuille a sa famille', sansFam.slice(0, 3).map((f) => f.chemin).join(' · '));
  dit(!bloques.length, 'A4 à la main, plus aucune feuille ne bloque eBay', String(bloques.length));
  dit(sansChoix.length <= feuilles.length * 0.02, 'A5 une catégorie est proposée (98 % au moins, eBay simulé)', String(sansChoix.length));
  dit(!mauvaisGenre.length, 'A6 jamais un autre genre pris comme sûr', mauvaisGenre.slice(0, 3).join(' · '));
  dit(!trop, 'A7 au plus 5 recherches par article', String(trop));
  const neuve = V.requetesEbay({ catalogId: '999999', chemin: 'Femmes > Vêtements > Robes > Robes portefeuille' });
  dit(neuve.requetes.length > 0 && /robe/i.test(neuve.requetes[0]) && neuve.genre === 'femme', 'A8 une catégorie neuve de Vinted : les mots de son chemin', JSON.stringify(neuve.requetes));
  const muetE = planDe({ id: '1056', chemin: 'x' }); dit(muetE.catalogId === '1056' && muetE.etat === 'pret', 'A9 le plan eBay n’exige plus la table de VRM', muetE.etat);

  // ── B. DIX ARTICLES ──
  const asp = (nom, valeurs = [], requis = true, mode = valeurs.length ? 'SELECTION_ONLY' : 'FREE_TEXT') => ({ nom, valeurs, requis, mode });
  const COUL = ['Beige', 'Blanc', 'Bleu', 'Gris', 'Jaune', 'Marron', 'Multicolore', 'Noir', 'Or', 'Rose', 'Rouge', 'Vert'];
  const DEP = ['Femme', 'Fille', 'Garçon', 'Homme', 'Unisexe enfant'];
  const CAS = [
    ['robe', '1056', 'Robe midi fleurie', 'Femmes > Vêtements > Robes', { marque: 'Marque A', taille: 'M / 38 / 10', couleur: 'Bordeaux' }, [asp('Marque'), asp('Taille', ['S', 'M', 'L']), asp('Couleur', COUL), asp('Département', DEP)], { Marque: 'Marque A', Taille: 'M', Couleur: 'Rouge', Département: 'Femme' }],
    ['jean', '1818', 'Jean slim brut', 'Hommes > Vêtements > Jeans', { marque: 'Marque B', taille: 'W32 L34', couleur: 'Bleu', matiere: 'Denim' }, [asp('Marque'), asp('Couleur', COUL), asp('Département', DEP), asp('Matière', ['Coton', 'Lin'])], { Couleur: 'Bleu', Département: 'Homme', Matière: 'Coton' }],
    ['sac', '156', 'Sac à main cuir', 'Femmes > Sacs, sacs à main > Sacs à main', { marque: 'Sans marque', couleur: 'Camel', matiere: 'Cuir' }, [asp('Marque', ['Marque X', 'Sans marque'], true, 'FREE_TEXT'), asp('Couleur', COUL)], { Marque: 'Sans marque', Couleur: 'Beige' }],
    ['bijou', '164', 'Collier doré', 'Bijoux > Colliers, pendentifs', { couleur: 'Doré', marque: 'Marque C' }, [asp('Couleur', COUL), asp('Type', ['Bague', 'Bracelet', 'Collier'])], { Couleur: 'Or', Type: 'Collier' }],
    ['montre', '97', 'Montre homme acier', 'Montres > Montres classiques', { marque: 'Marque D', couleur: 'Noir' }, [asp('Marque'), asp('Département', DEP)], { Marque: 'Marque D', Département: 'Homme' }],
    ['jouet', '1767', 'Boîte de construction', 'Jouets > Jeux de construction LEGO', { marque: 'Marque E' }, [asp('Marque')], { Marque: 'Marque E' }],
    ['livre', '5425', 'Manga tome 1', 'Livres > BD, mangas', {}, [asp('Auteur')], {}],
    ['vaisselle', '1960', 'Lot assiettes plates', 'Cuisine, arts de la table > Assiettes', { couleur: 'Crème', matiere: 'Porcelaine' }, [asp('Couleur', COUL), asp('Matière', ['Grès', 'Porcelaine'])], { Couleur: 'Beige', Matière: 'Porcelaine' }],
    ['bébé', '1643', 'Body bébé rayé', 'Vêtements bébé > Bodies bébé', { taille: '6 mois / 68 cm', couleur: 'Menthe' }, [asp('Taille', ['3 mois', '6 mois', '9 mois']), asp('Couleur', COUL)], { Taille: '6 mois', Couleur: 'Vert' }],
    ['chaussure', '1242', 'Baskets blanches', 'Hommes > Chaussures > Baskets', { marque: 'Marque F', taille: '43', couleur: 'Blanc' }, [asp('Pointure EU', ['42', '43', '44']), asp('Couleur', COUL), asp('Département', DEP)], { 'Pointure EU': '43', Couleur: 'Blanc', Département: 'Homme' }],
  ];
  for (const [nom, id, titre, fin, faits, attributs, attendu] of CAS) {
    const chemin = A.cheminArbreVinted(id);
    const r = await V.trouverCategorieEbay({ catalogId: id, chemin, titre, chercher });
    dit(!!r.choix && r.choix.id === idDe(fin), `B ${nom} : « ${chemin} » → « ${fin} »`, JSON.stringify(r.choix) + ' ' + r.etat);
    const a = V.completerAspects(attributs, { faits, chemin, categorie: '900001' });
    dit(Object.entries(attendu).every(([k, v]) => a.aspects[k] === v), `B ${nom} : caractéristiques obligatoires remplies`, JSON.stringify(a));
    if (nom === 'livre') dit(a.questions.length === 1 && a.questions[0].nom === 'Auteur' && !a.aspects.Auteur, 'B livre : l’auteur, inconnu, se demande');
  }

  // ── C. LES JUGEMENTS ──
  const c = (id, nom, ch) => ({ id, nom, chemin: ch + ' > ' + nom });
  const Fv = MODE + ' > Femmes > Vêtements', Hv = MODE + ' > Hommes > Vêtements';
  const robe = { catalogId: '1056', chemin: A.cheminArbreVinted('1056') };
  const j1 = V.jugerCategories({ ...robe, regle: [c('900001', 'Robes', Fv)], titre: [c('900001', 'Robes', Fv)] });
  dit(j1.etat === 'exact', 'C1 accord ⇒ exact', j1.etat);
  const j2 = V.jugerCategories({ ...robe, regle: [c('900001', 'Robes', Fv)], titre: [c('900009', 'Jupes', Fv)] });
  dit(j2.etat === 'proche' && j2.choix.id === '900001' && j2.candidats.length === 1, 'C2 deux feuilles de la même famille ⇒ la plus proche, l’autre à un toucher', JSON.stringify(j2));
  const j3 = V.jugerCategories({ catalogId: '1767', chemin: A.cheminArbreVinted('1767'), regle: [c('910', 'Briques', 'Jouets et jeux > Autres')], titre: [c('911', 'Tentes', 'Sports, vacances > Camping')] });
  dit(j3.etat === 'question' && !!j3.choix, 'C3 familles différentes ⇒ une question, avec une proposition', JSON.stringify(j3));
  const j4 = V.jugerCategories({ ...robe, regle: [c('920', 'Chemises', Hv)], titre: [c('920', 'Chemises', Hv)] });
  dit(j4.etat === 'question', 'C4 un autre genre n’est jamais pris, même à l’unanimité', j4.etat);
  const m = await V.trouverCategorieEbay({ ...robe, titre: 'Robe', chercher: async () => null });
  dit(m.etat === 'passu' && !m.choix, 'C5 eBay muet ⇒ « pas su », rien choisi', m.etat);
  let n5 = 0; const m2 = await V.trouverCategorieEbay({ ...robe, titre: 'Robe', chercher: async (q) => { n5++; return q === 'Robe' ? null : [c('900001', 'Robes', Fv)]; } });
  dit(m2.etat === 'question' && m2.incomplet === true && !!m2.choix, 'C6 une lecture sur deux ⇒ montrée, jamais dite sûre', JSON.stringify(m2.etat));
  const mem = C.retenir(null, '1056', 'ebay', 'categorie', { id: '900009', nom: 'Jupes', chemin: '' });
  let appels = 0; const m3 = await V.trouverCategorieEbay({ memoire: C.lireMemoire(mem).cat['1056'].ebay, ...robe, titre: 'x', chercher: async () => { appels++; return []; } });
  dit(m3.etat === 'memoire' && m3.choix.id === '900009' && !appels, 'C7 SA réponse sert aux suivants, sans rien redemander à eBay');
  const plan = P.planEbay({ cle: 'x', numero: '12', conflits: {}, sources: [], champs: { titre: { v: 'T', s: 'x' }, prix: { v: '20', s: 'x' }, photos: { v: ['p'], s: 'x' }, etat: { v: 'Bon état' } } }, null, { corr: mem }, robe);
  dit(plan.etat === 'pret' && plan.valeurs.categorie.id === '900009', 'C8 … et le plan eBay la reprend', plan.etat);
  const planQ = P.planEbay({ cle: 'x', numero: '12', conflits: {}, sources: [], champs: { titre: { v: 'T', s: 'x' }, prix: { v: '20', s: 'x' }, photos: { v: ['p'], s: 'x' }, etat: { v: 'Bon état' } } }, null, {}, robe);
  dit(planQ.etat === 'question' && planQ.questions.filter((q) => q.champ === 'categorieEbay').length === 1, 'C9 automatique : sans réponse ni avis, une seule question', planQ.etat);

  // ── D. JAMAIS INVENTÉ ──
  const d = (attributs, faits, chemin = robe.chemin, plus = {}) => V.completerAspects(attributs, { faits, chemin, categorie: '900001', ...plus });
  const d1 = d([asp('Marque', ['Marque X', 'Sans marque'], true, 'FREE_TEXT')], {});
  dit(!d1.aspects.Marque && d1.questions.length === 1, 'D1 marque absente ⇒ demandée, jamais « Sans marque » d’office', JSON.stringify(d1));
  dit(!d([asp('Marque', ['Marque X'])], { marque: 'Marque Z' }).aspects.Marque, 'D2 liste fermée sans SA marque ⇒ demandée');
  dit(d([asp('Marque', ['Marque X'], true, 'FREE_TEXT')], { marque: 'Marque Z' }).aspects.Marque === 'Marque Z', 'D3 valeur libre ⇒ celle de Vinted');
  dit(!d([asp('Taille US', ['36', '38'])], { taille: '38' }).aspects['Taille US'], 'D4 une taille française n’est jamais posée dans un champ US');
  dit(!d([asp('Taille', ['36', '38', '40'])], { taille: '38' }, robe.chemin, { siteFr: false }).aspects.Taille, 'D5 … ni sur un site eBay d’un autre pays');
  const d6 = d([asp('Style', ['Bohème', 'Chic'])], {}); dit(d6.questions.length === 1 && d6.questions[0].valeurs.length === 2, 'D6 liste fermée sans équivalent ⇒ une question avec les valeurs d’eBay', JSON.stringify(d6.questions));
  const d6b = d([asp('Style', ['Montante', 'Basse'], true, 'FREE_TEXT')], {}, 'Hommes > Chaussures > Baskets'); dit(!d6b.aspects.Style && d6b.questions.length === 1, 'D6 bis « Style » n’est jamais rempli avec le type d’article', JSON.stringify(d6b.aspects));
  const rep = V.retenirReponse(null, { categorie: '900001', nom: 'Style', valeur: 'Chic', faits: {} });
  dit(d([asp('Style', ['Bohème', 'Chic'])], {}, robe.chemin, { memoire: rep }).aspects.Style === 'Chic', 'D7 SA réponse est retenue pour la suite');
  const rc = V.retenirReponse(null, { categorie: '900001', nom: 'Couleur', valeur: 'Vert', faits: { couleur: 'Abricot' } });
  dit(!d([asp('Couleur', ['Vert', 'Noir'])], { couleur: 'Corail' }, robe.chemin, { memoire: rc }).aspects.Couleur, 'D8 une couleur retenue ne vaut que pour CETTE couleur');
  dit(d([asp('Marque')], { marque: 'B' }, robe.chemin, { deja: { Marque: 'A' } }).aspects.Marque === 'A', 'D9 ce qui est rempli ne change jamais');
  const L = (...ids) => ids.map((id) => ({ id, label: id }));
  const e1 = V.etatPourCategorie('Neuf sans étiquette', L('1000', '3000')); dit(e1 && e1.id === '3000' && e1.proche, 'D10 neuf sans étiquette, catégorie « neuf / occasion » ⇒ occasion, jamais mieux', JSON.stringify(e1));
  dit(V.etatPourCategorie('Satisfaisant', L('1000', '2750')) === null, 'D11 rien d’acceptable ⇒ demandé');
  dit((V.etatPourCategorie('Très bon état', L('1000', '3000')) || {}).id === '3000' && (V.etatPourCategorie('Bon état', L('4000', '5000')) || {}).id === '5000', 'D12 chaque état va vers un état accepté');
  const rang = { 1000: 0, 1500: 1, 2750: 2, 2990: 2, 4000: 3, 3000: 3, 5000: 4, 3010: 5, 6000: 5 }, plein = L('1000', '1500', '2750', '2990', '3000', '3010', '4000', '5000', '6000');
  const plancherE = { 'Neuf avec étiquette': 0, 'Neuf sans étiquette': 1, 'Très bon état': 3, 'Bon état': 3, 'Satisfaisant': 3 };
  let mieux = ''; for (const [et, p] of Object.entries(plancherE)) for (let i = 0; i < 512; i++) { const r = V.etatPourCategorie(et, plein.filter((_, k) => i & (1 << k))); if (r && i && rang[r.id] < p) mieux = et + ' → ' + r.id; }
  dit(!mieux, 'D13 jamais meilleur que le vrai, pour toute liste d’eBay', mieux);
}

function branchements() {
  const p2 = lire('src/publier/PublierDeuxSites.jsx'), at = lire('src/atelier/Publier.jsx'), ag = lire('src/ecrans/PublierAgent.jsx'), co = lire('src/CorrespondancesPartout.jsx'), au = lire('src/ebay/AutomatismesEbay.jsx'), ch = lire('src/ebay/ChoixCategorieEbay.jsx'), sv = lire('api/_lib/ebay-vinted-auto.js'), eb = lire('src/ecrans/Ebay.jsx');
  dit([p2, at, ag, co].every((s) => /<ChoixCategorieEbay/.test(s)) && /<QuestionsVersEbay/.test(au), 'E1 le même choix sur tous les écrans qui publient vers eBay, et les questions automatiques');
  dit(/data-cve-reessayer/.test(ch) && /cve\.passu/.test(ch) && /data-cve-saisie/.test(ch) && /cve\.aVerifier/.test(ch), 'E2 « à vérifier », recherche libre, eBay muet dit avec « Réessayer »');
  dit(/trouverCategorieEbay\(/.test(sv) && /completerAspects\(/.test(sv) && /etatPourCategorie\(/.test(sv) && /planEbay\(/.test(sv), 'E3 la publication automatique suit la même règle');
  dit(/proposerCategorieEbay\(/.test(eb) && /aVerifier: true/.test(eb), 'E4 le brouillon (série, import) reçoit la proposition, « à vérifier »');
  dit(/'vrm_ebay_reponses',/.test(lire('src/App.jsx')) && /rep:data->vrm_ebay_reponses/.test(sv), 'E5 SES réponses suivent sur ses appareils et au serveur');
  const l = lire('src/ebay/versEbay.js') + lire('src/ebay/planVersEbay.js') + lire('src/ebay/versEbayApp.js');
  dit(!/\b(id|categoryId)\s*:\s*'\d{3,}'/.test(l), 'E6 aucun identifiant de catégorie eBay écrit dans la règle');
  dit(!/freeshipping|livraison gratuite|ShippingDetails/i.test(l + ch), 'E7 rien sur la livraison (§2.8)');
  for (const g of ['en', 'es', 'it', 'de']) { const k = (s) => [...s.matchAll(/^ {2}"([^"]+)":/gm)].map((x) => x[1]).sort().join(); dit(k(lire(`src/i18n/langues/${g}/versEbay.js`)) === k(lire('src/i18n/langues/fr/versEbay.js')), 'E8 textes complets · ' + g); }
}

(async () => {
  await controler(ROOT); branchements();
  // ── F. MUTATIONS : la règle affaiblie ⇒ rouge ──
  const T = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-ve-'));
  fs.cpSync(path.join(ROOT, 'src'), path.join(T, 'src'), { recursive: true }); fs.cpSync(path.join(ROOT, 'api'), path.join(T, 'api'), { recursive: true }); fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(T, 'package.json'));
  const MUT = [
    ['deux genres acceptés', 'src/ebay/versEbay.js', "const tient = (c) => !!c && c.genre !== 'non' &&", 'const tient = (c) => !!c &&'],
    ['familles différentes prises quand même', 'src/ebay/versEbay.js', "  return rendre('question', choix);\n}", "  return rendre('proche', choix);\n}"],
    ['silence d’eBay dit sûr', 'src/ebay/versEbay.js', "etat: 'question', incomplet: true, requete }", 'incomplet: true, requete }'],
    ['une marque hors liste fermée', 'src/ebay/versEbay.js', "return !t ? '' : dansListe(l, t) || (fermee(a) ? '' : ", "return !t ? '' : dansListe(l, t) || ("],
    ['taille française dans un champ US', 'src/ebay/versEbay.js', "if (sys && !['fr', 'eu'].includes(sys)) return '';", ''],
    ['état meilleur que le vrai', 'src/ebay/versEbay.js', "  1: ['1500',", "  1: ['1000', '1500',"],
    ['le plan bloque à nouveau', 'src/ebay/planVersEbay.js', 'bloque: !facultatif', 'bloque: true'],
    ['SA réponse oubliée', 'src/ebay/versEbay.js', "if (cat(memoire)) return { ...jugerCategories({ memoire }), requete: '' };", ''],
  ];
  const rates0 = [...rates]; muet = true; const [ok0, ko0] = [ok, ko]; const bilans = [];
  for (const [nom, f, de, a] of MUT) {
    const cible = path.join(T, f), src = fs.readFileSync(cible, 'utf8');
    if (src.split(de).length !== 2) { bilans.push([nom, false, 'texte à muter introuvable']); continue; }
    // Chaque mutation dans SON dossier : un module déjà chargé ne se recharge pas.
    const D = fs.mkdtempSync(path.join(os.tmpdir(), 'vrm-vm-')); fs.cpSync(T, D, { recursive: true }); fs.writeFileSync(path.join(D, f), src.replace(de, () => a));
    ok = 0; ko = 0; rates.length = 0; let err = '';
    try { await controler(D); } catch (e) { err = e.message; ko++; }
    const neufs = rates.filter((n) => !rates0.includes(n)); bilans.push([nom, neufs.length > 0 || !!err, neufs[0] || err]); fs.rmSync(D, { recursive: true, force: true });
  }
  fs.rmSync(T, { recursive: true, force: true });
  muet = false; ok = ok0; ko = ko0;
  for (const [nom, rouge, quoi] of bilans) dit(rouge, 'F mutation rouge : ' + nom + (rouge ? ' (' + String(quoi).slice(0, 60) + ')' : ''), quoi);
  console.log(`\n${ok} ✅ · ${ko} ❌`); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error("❌", e.stack); process.exit(1); });
