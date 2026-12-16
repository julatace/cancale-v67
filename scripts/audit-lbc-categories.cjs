#!/usr/bin/env node
// audit-lbc-categories.cjs — (13 déc., lbc-categories) Julien : « on doit pouvoir passer d'une plateforme à l'autre
// tranquillement, sans avoir de problème […] entre les catégories ».
// EXÉCUTE la vraie règle (bloc <annonce-lbc-regle> de background.js, identique dans l'app), la vraie liste blanche de
// la fiche (`criteresFicheLbc`) et le vrai `choisirCategorie` de lbc.js sur un faux formulaire de dépôt.
// Règles jugées :
//   · chaque chemin de la table est un chemin RÉEL du catalogue Vinted (libellés relevés le 12 déc., structure
//     publique, aucune donnée personnelle) ; chaque cible est un libellé RÉEL de Leboncoin (fdata v7, 23 nov.) ;
//   · un nom que deux rubriques portent n'est JAMAIS donné seul : « Rubrique > Catégorie », la bonne rubrique ;
//   · le chemin Vinted décide, jamais le titre (« Femmes > Beauté » + « basket » au titre ⇒ rien) ;
//   · la mode ne change pas (« Hommes > Chaussures > Baskets » ⇒ « Chaussures ») ;
//   · la fiche accepte chaque cible ; le dépôt clique LA bonne rubrique, et rien quand deux options se ressemblent.
// `--src chemin` / `--lbc chemin` : lancer l'audit sur des copies (mutations).
'use strict';
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const arg = (n, d) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SRC = arg('--src', path.join(__dirname, '..', 'vinted-sync-extension', 'background.js'));
const LBC = arg('--lbc', path.join(__dirname, '..', 'vinted-sync-extension', 'lbc.js'));
const APP = path.join(__dirname, '..', 'src', 'App.jsx');
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('✅ ' + m); } else { ko++; console.log('❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)) : '')); } };
const s = fs.readFileSync(SRC, 'utf8');
const bloc = (t) => { const m = /\/\/ <annonce-lbc-regle>[^\n]*\n([\s\S]*?)\/\/ <\/annonce-lbc-regle>/.exec(t); return m ? m[1] : ''; };
const b = bloc(s);
dit(!!b && bloc(fs.readFileSync(APP, 'utf8')) === b, 'la règle est la MÊME dans l\'app et l\'extension (§11)');

// ── Leboncoin : rubrique → catégories (fdata v7 relevée le 23 nov. 2026, `lbc_catalogue.categories`) ──
const CAT_LBC = {
  'Immobilier': ['Ventes immobilières', 'Immobilier Neuf', 'Locations', 'Colocations', 'Bureaux & Commerces', 'Services de déménagement'],
  'Véhicules': ['Voitures', 'Motos', 'Caravaning', 'Utilitaires', 'Camions', 'Nautisme', 'Vélos', 'Équipement auto', 'Équipement moto', 'Équipement caravaning', 'Équipement nautisme', 'Équipements vélos', 'Services de réparations mécaniques'],
  'Matériel professionnel': ['Tracteurs', 'Matériel agricole', 'BTP - Chantier gros-oeuvre', 'Poids lourds', 'Manutention - Levage', 'Équipements industriels', 'Équipements pour restaurants & hôtels', 'Équipements & Fournitures de bureau', 'Équipements pour commerces & marchés', 'Matériel médical'],
  'Électronique': ['Ordinateurs', 'Accessoires informatique', 'Tablettes & Liseuses', 'Photo, audio & vidéo', 'Téléphones & Objets connectés', 'Accessoires téléphone & Objets connectés', 'Consoles', 'Jeux vidéo', 'Électroménager', 'Services de réparations électroniques'],
  'Maison & Jardin': ['Ameublement', 'Papeterie & Fournitures scolaires', 'Électroménager', 'Arts de la table', 'Décoration', 'Linge de maison', 'Bricolage', 'Jardin & Plantes', 'Services de jardinerie & bricolage'],
  'Famille': ['Équipement bébé', 'Mobilier enfant', 'Vêtements bébé', 'Vêtements enfants', 'Vêtements maternité', 'Chaussures enfants', 'Montres & bijoux enfants', 'Accessoires & bagagerie enfants', 'Jeux & Jouets', 'Baby-Sitting'],
  'Mode': ['Vêtements', 'Chaussures', 'Accessoires & Bagagerie', 'Montres & Bijoux'],
  'Loisirs': ['Antiquités', 'Artistes & Musiciens', 'Billetterie', 'Collection', 'CD - Musique', 'DVD - Films', 'Instruments de musique', 'Livres', 'Modélisme', 'Vins & Gastronomie', 'Jeux & Jouets', 'Loisirs créatifs', 'Sport & Plein air', 'Vélos', 'Équipements vélos'],
  'Animaux': ['Animaux', 'Accessoires animaux', 'Animaux perdus', 'Services aux animaux'],
};
const rubriquesDe = (nom) => Object.keys(CAT_LBC).filter((r) => CAT_LBC[r].includes(nom));
// ── Vinted : univers → catégories (→ sous-catégories relevées) (`vinted_catalogue`, 12 déc. 2026) ──
const VINTED = {
  'Enfants': { 'Jeux et jouets': ['Loisirs créatifs', 'Peluches', 'Jeux de construction'], 'Poussettes, porte-bébé et sièges auto': [], 'Meubles et décoration': [], 'Bain et change': [], 'Sécurité bébé et enfant': [], 'Santé et grossesse': [], 'Allaitement et alimentation': [], 'Sommeil et literie': [], 'Fournitures scolaires': [], 'Autres articles pour bébé et enfant': [] },
  'Maison': { 'Petits appareils de cuisine': [], 'Cuisson et pâtisserie': [], 'Outils de cuisine': [], 'Arts de la table': [], 'Entretien de la maison': [], 'Textiles': [], 'Décoration': [], 'Fournitures de bureau': [], 'Célébrations et fêtes': [], 'Outils et bricolage': [], 'Extérieur et jardin': [], 'Animaux': [] },
  'Livres et médias': { 'Livres': [], 'Magazines': [], 'Musique': [], 'Vidéo': [] },
  'Électronique': { 'Jeux vidéo et consoles': ['Consoles', 'Jeux', 'Manettes', 'Accessoires'], 'Ordinateurs et accessoires': ['Ordinateurs portables', 'Ordinateurs de bureau', 'Souris'], 'Téléphones portables et équipements de communication': ['Téléphones portables', 'Pièces de rechange et accessoires pour téléphones portables', 'Téléphones fixes'], 'Audio, casques et hi-fi': [], 'Appareils photo et accessoires': [], 'Tablettes, liseuses et accessoires': [], 'TV et home cinema': [], 'Produits de beauté et de soins personnels': [], 'Objets connectés': [], 'Autres appareils et accessoires': [] },
  'Sport': { 'Cyclisme': ['Vélos pour enfant'], 'Fitness, course à pied et yoga': [], 'Sports de plein air': [], 'Sports nautiques': [], "Sports d'équipe": [], 'Sports de raquette': [], 'Golf': [], 'Équitation': [], 'Skateboards et trottinettes': [], 'Boxe et arts martiaux': [], 'Sports et jeux de loisir': [], "Sports d'hiver": [] },
  'Loisirs et collections': { 'Cartes à collectionner': [], 'Jeux de société': [], 'Puzzles': [], 'Jeux de plateau et jeux miniatures': [], 'Souvenirs': [], 'Pièces de monnaie et billets': [], 'Timbres': [], 'Cartes postales': [], 'Instruments de musique et équipement': [], 'Loisirs créatifs': [], 'Rangements pour objets de collection': [], 'Accessoires de jeux': [] },
  'Femmes': { 'Vêtements': [], 'Chaussures': ['Baskets'], 'Sacs': [], 'Chapeaux et casquettes': [], 'Beauté': ['Maquillage'] },
  'Hommes': { 'Vêtements': [], 'Chaussures': ['Baskets'], 'Sacs et sacoches': [], 'Chapeaux et casquettes': [], 'Soins': [] },
  'Accessoires de mode': { 'Bijoux': [], 'Montres': [], 'Ceintures': [], 'Gants': [], 'Lunettes de soleil': [] },
};
const cheminsVinted = new Set();
for (const [u, cs] of Object.entries(VINTED)) for (const [c, ss] of Object.entries(cs)) { cheminsVinted.add(`${u} > ${c}`.toLowerCase()); for (const x of ss) cheminsVinted.add(`${u} > ${c} > ${x}`.toLowerCase()); }

const ctx = {}; vm.createContext(ctx);
try { vm.runInContext('const LBC_TITRE_MAX = 50;\n' + b + '\nthis.l = categorieLbcDe; this.T = (typeof LBC_PAR_CHEMIN === "object" ? LBC_PAR_CHEMIN : null);', ctx); }
catch (e) { dit(false, 'la règle se charge', String(e && e.message)); }
const { l, T } = ctx;
dit(!!T && Object.keys(T).length >= 60, 'la table Vinted → Leboncoin couvre les autres univers', T ? Object.keys(T).length : 0);
if (T) {
  const horsVinted = Object.keys(T).filter((k) => !cheminsVinted.has(k));
  dit(!horsVinted.length, 'chaque chemin de la table est un chemin RÉEL du catalogue Vinted', horsVinted);
  const mauvais = []; const ambigusSeuls = [];
  for (const [k, v] of Object.entries(T)) {
    if (v === '') continue;
    const p = v.split('>').map((x) => x.trim());
    const nom = p[p.length - 1]; const rub = p.length > 1 ? p[0] : '';
    const rs = rubriquesDe(nom);
    if (!rs.length || (rub && !rs.includes(rub))) mauvais.push(k + ' → ' + v);
    if (rs.length > 1 && !rub) ambigusSeuls.push(k + ' → ' + v);
  }
  dit(!mauvais.length, 'chaque cible est un libellé RÉEL de Leboncoin (dans la bonne rubrique)', mauvais);
  dit(!ambigusSeuls.length, 'un nom que deux rubriques portent arrive TOUJOURS avec sa rubrique', ambigusSeuls);
}
if (l) {
  const cas = [
    ['Maison > Décoration > Bougies', 'Bougie parfumée', 'Décoration'],
    ['Électronique > Jeux vidéo et consoles > Consoles', 'PS5 slim', 'Consoles'],
    ['Électronique > Jeux vidéo et consoles > Jeux', 'Zelda', 'Jeux vidéo'],
    ['Électronique > Jeux vidéo et consoles > Manettes', 'Manette', ''],
    ['Électronique > Ordinateurs et accessoires > Ordinateurs portables', 'MacBook Air', 'Ordinateurs'],
    ['Électronique > Ordinateurs et accessoires > Souris', 'Souris sans fil', 'Accessoires informatique'],
    ['Enfants > Jeux et jouets > Peluches', 'Peluche lapin', 'Famille > Jeux & Jouets'],
    ['Enfants > Jeux et jouets > Loisirs créatifs', 'Pâte à modeler', 'Loisirs créatifs'],
    ['Loisirs et collections > Puzzles', 'Puzzle 1000 pièces', 'Loisirs > Jeux & Jouets'],
    ['Maison > Petits appareils de cuisine', 'Blender', 'Maison & Jardin > Électroménager'],
    ['Livres et médias > Livres', 'Roman', 'Livres'],
    ['Sport > Golf', 'Club de golf', 'Sport & Plein air'],
    ['Sport > Cyclisme > Vélos pour enfant', 'Vélo 16 pouces', ''],
    ['Femmes > Beauté > Maquillage', 'Palette basket 42', ''],
    ['Hommes > Chaussures > Baskets', 'Nike Air Max 1', 'Chaussures'],
    ['Accessoires de mode > Montres', 'Montre Casio', 'Montres & Bijoux'],
    ['Accessoires de mode > Ceintures', 'Ceinture cuir', 'Accessoires & Bagagerie'],
    ['Hommes > Chapeaux et casquettes', 'Casquette New Era', 'Accessoires & Bagagerie'],
  ];
  for (const [ch, titre, attendu] of cas) {
    let r; try { r = l(titre, '', '', ch, ''); } catch (e) { r = 'ERREUR ' + e.message; }
    dit(r === attendu, `« ${ch} » ⇒ « ${attendu || '(rien, il choisit)'} »`, r);
  }
}

// ── La fiche : la liste blanche accepte chaque cible ──
const fiche = (() => { const a = s.indexOf('const LBC_CATEGORIES_FICHE'); const z = s.indexOf('\n}\n', s.indexOf('function criteresFicheLbc', a)); return a < 0 || z < 0 ? '' : s.slice(a, z + 3); })();
const c2 = {}; vm.createContext(c2);
try { vm.runInContext(fiche + '\nthis.cf = criteresFicheLbc;', c2); } catch (e) { dit(false, 'criteresFicheLbc se charge', String(e && e.message)); }
if (c2.cf && T) {
  const refusees = [...new Set(Object.values(T).filter(Boolean))].filter((v) => !c2.cf({ categorie: v }).ok);
  dit(!refusees.length, 'la fiche accepte chaque catégorie de la table', refusees);
  dit(!c2.cf({ categorie: 'Jeux & Jouets' }).ok, 'la fiche refuse un nom ambigu donné seul (« Jeux & Jouets »)');
}

// ── Le dépôt : le vrai choisirCategorie sur un faux formulaire ──
const lsrc = fs.readFileSync(LBC, 'utf8');
const a0 = lsrc.indexOf('  const normCat = (t) =>'); const a1 = lsrc.indexOf('\n  }\n', lsrc.indexOf('function choisirCategorie', a0));
dit(a0 > 0 && a1 > a0, 'choisirCategorie existe dans lbc.js');
function formulaire({ radios = [], options = [], champ = false }) {
  const clics = []; const tape = [];
  const radio = (lab) => ({ disabled: false, checked: false, _lab: lab, getAttribute: () => null, click() { clics.push(lab); }, closest: () => ({ innerText: lab }) });
  const opt = (lab) => ({ innerText: lab, textContent: lab, click() { clics.push('option:' + lab); } });
  const ch = { disabled: false, placeholder: 'Ou choisissez une autre catégorie', value: '', name: '', getAttribute: () => '', focus() {} };
  const document = { querySelectorAll(sel) {
    if (/radio/.test(sel)) return radios.map(radio);
    if (/option|listbox|menuitem/.test(sel)) return options.map(opt);
    if (/input/.test(sel)) return champ ? [ch] : [];
    return [];
  } };
  const c = { document, Date, String, Array, clics, tape };
  vm.createContext(c);
  vm.runInContext('const DANS_ENTETE = () => false; const libelleDe = (el) => el._lab || ""; const setField = (el, v) => { tape.push(v); el.value = v; };\n' + lsrc.slice(a0, a1 + 4) + '\nthis.choisir = choisirCategorie;', c);
  return c;
}
if (a0 > 0 && a1 > a0) {
  let f = formulaire({ radios: ['Loisirs > Jeux & Jouets', 'Famille > Jeux & Jouets'] });
  f.choisir({ category: 'Famille > Jeux & Jouets' });
  dit(f.clics.length === 1 && f.clics[0] === 'Famille > Jeux & Jouets', 'dépôt : « Famille > Jeux & Jouets » coche LA bonne rubrique', f.clics);
  f = formulaire({ radios: ['Famille > Jeux & Jouets', 'Loisirs > Jeux & Jouets'] });
  f.choisir({ category: 'Loisirs > Jeux & Jouets' });
  dit(f.clics.length === 1 && f.clics[0] === 'Loisirs > Jeux & Jouets', 'dépôt : « Loisirs > Jeux & Jouets » coche LA bonne rubrique, dans n\'importe quel ordre', f.clics);
  f = formulaire({ radios: ['Famille > Chaussures enfants', 'Mode > Chaussures'] });
  f.choisir({ category: 'Chaussures' });
  dit(f.clics.length === 1 && f.clics[0] === 'Mode > Chaussures', 'dépôt : la mode inchangée (« Chaussures » ≠ « Chaussures enfants »)', f.clics);
  f = formulaire({ options: ['Électronique > Électroménager', 'Maison & Jardin > Électroménager'], champ: true });
  f.choisir({ category: 'Maison & Jardin > Électroménager' });
  dit(f.clics.length === 1 && f.clics[0] === 'option:Maison & Jardin > Électroménager', 'dépôt (recherche) : LA bonne option parmi deux homonymes', f.clics);
  f = formulaire({ options: ['Électroménager', 'Électroménager'], champ: true });
  f.choisir({ category: 'Maison & Jardin > Électroménager' });
  dit(!f.clics.length, 'dépôt (recherche) : deux options sans rubrique lisible ⇒ rien n\'est cliqué', f.clics);
  f = formulaire({ champ: true });
  f.choisir({ category: 'Famille > Jeux & Jouets' });
  dit(f.tape.length === 1 && f.tape[0] === 'Jeux & Jouets', 'dépôt (recherche) : on tape le nom seul, pas la rubrique', f.tape);
}
console.log(`\n${ok} ✅ · ${ko} ❌`);
process.exit(ko ? 1 : 0);
