// ════════════════════════════════════════════════════════════════════════════
//  TOUTE CATÉGORIE VINTED VERS eBAY (1er janv. 2027, lot v22-vers-ebay)
// ════════════════════════════════════════════════════════════════════════════
// Julien : « on doit pouvoir bien publier un article de Vinted à eBay, même si les catégories ne sont pas exactement les
// mêmes. Ça doit être faisable. L'application doit pouvoir s'adapter. »
//
// Avant : 23 catégories Vinted écrites dans une table ; toute autre (une robe, un bijou, une assiette) bloquait.
// Ici, UNE règle pour toutes, du CHEMIN de la catégorie Vinted (un fait de l'annonce) :
//   1. `requetesEbay`          : chemin → les recherches à faire chez eBay (la feuille, son parent, le genre) ;
//   2. `trouverCategorieEbay`  : ces recherches + celle du titre → LA meilleure catégorie qu'eBay propose, les autres, et
//                                si c'est sûr (`exact`), proche (`proche`) ou une question (`question`) ;
//   3. `completerAspects`      : les caractéristiques qu'eBay exige, depuis la fiche, avec les équivalents ÉCRITS ici ;
//   4. `etatPourCategorie`     : l'état Vinted → un état ACCEPTÉ par cette catégorie, jamais meilleur que le vrai.
// CE QUI NE S'INVENTE JAMAIS : un identifiant eBay (il vient toujours de l'API Taxonomy), une marque, une taille, une
// authenticité, une valeur absente d'une liste FERMÉE d'eBay.
// Module PUR (la recherche est injectée) : l'app, le serveur et scripts/audit-vers-ebay-categories.cjs exécutent CES fonctions.
// ⚠️ src/correspondances.js et src/publier/agent.js sont recopiés dans l'extension : ce module les complète sans les changer.
import { TABLE_VINTED } from '../correspondances.js';
import { idEtatVinted } from './justesse.js';
import { lireTailleVetement, lettreNormale, estTailleVetement } from './taillesVetements.js';

const str = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const arr = (v) => (Array.isArray(v) ? v : []);
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
export const plat = (s) => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/œ/g, 'oe');
const ID = /^\d{1,9}$/;

// ── LES MOTS ────────────────────────────────────────────────────────────────
const VIDES = new Set(['de', 'du', 'des', 'd', 'la', 'le', 'les', 'l', 'et', 'ou', 'a', 'au', 'aux', 'en', 'pour', 'avec', 'sans', 'sur', 'par', 'un', 'une', 'autre', 'autres', 'article', 'articles', 'divers', 'tout', 'tous', 'toutes', 'type', 'accessoire', 'accessoires', 'vetement', 'vetements']);
// Singulier : « chevaux » n'existe pas ici ; un « s » ou un « x » final suffit pour comparer deux libellés de sites.
const racine = (m) => (m.length > 3 ? m.replace(/(?:s|x)$/, '') : m);
export const motsDe = (s) => plat(s).split(/[^a-z0-9]+/).filter((m) => m.length > 1 && !VIDES.has(m)).map(racine);

// ── LE GENRE (dit par le chemin, jamais par le titre) ───────────────────────
// 'femme' · 'homme' · 'fille' · 'garcon' · 'bebe' · 'enfant' · ''.
export function genreDuChemin(chemin) {
  const p = plat(chemin).split(/\s*[>›]\s*/);
  if (/^femmes?$/.test(p[0])) return 'femme';
  if (/^hommes?$/.test(p[0])) return 'homme';
  if (/^enfants?$/.test(p[0])) {
    const s = p.slice(1).join(' ');
    if (/\b(vetements|chaussures|mode)\b/.test(s)) { if (/\bbebes?\b/.test(s)) return 'bebe'; if (/\bfilles?\b/.test(s)) return 'fille'; if (/\bgarcons?\b/.test(s)) return 'garcon'; }
    return 'enfant';
  }
  return '';
}
const MOT_GENRE = { femme: 'femme', homme: 'homme', fille: 'fille', garcon: 'garçon', bebe: 'bébé', enfant: 'enfant' };
// Le genre que DIT une catégorie eBay : un ensemble ; vide = elle n'en dit aucun.
const GENRES_DITS = [['femme', /\bfemmes?\b|\bdames?\b/], ['homme', /\bhommes?\b/], ['fille', /\bfilles?\b/], ['garcon', /\bgarcons?\b/], ['bebe', /\bbebes?\b/], ['enfant', /\benfants?\b/]];
const genresDits = (t) => new Set(GENRES_DITS.filter(([, re]) => re.test(plat(t))).map(([g]) => g));
const PETITS = ['fille', 'garcon', 'bebe', 'enfant'];
// Compatible ? 'oui' (elle le dit) · 'muet' (elle ne dit rien) · 'non' (elle dit un autre genre).
export function accordGenre(genre, categorie) {
  const nom = genresDits(categorie.nom), tout = nom.size ? nom : genresDits(categorie.chemin);
  if (!genre || !tout.size) return 'muet';
  if (tout.has(genre)) return 'oui';
  if (PETITS.includes(genre)) { if (tout.has('enfant') || genre === 'enfant' && PETITS.some((g) => tout.has(g))) return 'oui'; if (genre === 'bebe' || tout.has('bebe')) return [...tout].some((g) => PETITS.includes(g)) ? 'muet' : 'non'; }
  return 'non';
}

// Le chemin d'une catégorie dans le catalogue que Vinted sert ({ catalogs: [{ id, title, catalogs }] }) ; '' si elle n'y est pas.
export function cheminDuCatalogue(catalogue, id) {
  const pile = arr(catalogue && catalogue.catalogs).map((c) => [c, '']); let n = 0;
  while (pile.length && n++ < 30000) {
    const [c, avant] = pile.pop(); if (!obj(c)) continue;
    const ici = (avant ? avant + ' > ' : '') + str(c.title);
    if (String(c.id) === String(id)) return ici;
    for (const e of arr(c.catalogs)) pile.push([e, ici]);
  }
  return '';
}

// ── LA FAMILLE (ce que c'est), lue dans les mots d'un chemin, des deux côtés ─
// Le dernier niveau qui la dit gagne (« Femmes › Chaussures › … › Accessoires » reste ce que dit sa feuille).
const FAMILLES = [
  ['chaussures', /\bchaussur|\bbaskets?\b|\bbottes?\b|\bbottines?\b|\bsandales?\b|\bescarpins?\b|\bmocassins?\b|\bballerines?\b|\bchaussons?\b|\bsneakers?\b/],
  ['montres', /\bmontres?\b/],
  ['bijoux', /\bbijou|\bcolliers?\b|\bbagues?\b|\bbracelets?\b|\bboucles? d'oreilles?\b|\bbroches?\b/],
  ['sacs', /\bsacs?\b|\bsacoches?\b|\bpochettes?\b|\bcartables?\b|\bvalises?\b|\bbagage|\bmaroquinerie\b|\bportefeuilles?\b|\bporte-monnaie\b/],
  ['livres', /\blivres?\b|\bromans?\b|\bbandes? dessinees?\b|\bmangas?\b|\bbd\b|\bmagazines?\b/],
  ['musique', /\bcd\b|\bvinyles?\b|\binstruments?\b|\bmusique\b/],
  ['video', /\bdvd\b|\bblu-?ray\b|\bfilms?\b/],
  ['jeuxvideo', /\bjeux video\b|\bconsoles?\b|\bmanettes?\b/],
  ['jouets', /\bjouets?\b|\bpeluches?\b|\bpoupees?\b|\bpuzzles?\b|\bjeux de societe\b|\bfigurines?\b|\bjeux de construction\b|\bjeux et jouets\b|\bloisirs creatifs\b|\bcartes a (collectionner|jouer)\b/],
  ['puericulture', /\bpuericulture\b|\bpoussettes?\b|\bsieges? auto\b|\bporte-bebe\b|\bbiberons?\b|\ballaitement\b/],
  ['beaute', /\bbeaute\b|\bmaquillage\b|\bparfums?\b|\bsoins?\b|\bcosmetiques?\b|\bcoiffure\b/],
  ['high-tech', /\btelephon|\bordinateurs?\b|\btablettes?\b|\bcasques? audio\b|\bappareils? photo\b|\binformatique\b|\belectronique\b|\bimage, son\b/],
  ['electromenager', /\belectromenager\b|\bpetits? appareils?\b|\baspirateurs?\b/],
  ['maison', /\bmaison\b|\bcuisine\b|\bvaisselle\b|\barts de la table\b|\bdecoration\b|\blinge de (lit|maison|table)\b|\bmeubles?\b|\bjardin\b|\bbricolage\b|\bluminaires?\b/],
  ['animaux', /\banimaux\b|\banimalerie\b|\bchiens?\b|\bchats?\b/],
  ['velos', /\bcyclisme\b|\bvelos?\b/],
  ['sport', /\bsports?\b|\bfitness\b|\bgolf\b|\bequitation\b|\braquettes?\b|\brandonnee\b|\bcamping\b/],
  ['collection', /\bcollections?\b|\btimbres?\b|\bmonnaies?\b|\bcartes postales\b|\bantiquites\b/],
  ['vetements', /\bvetements?\b|\brobes?\b|\bjeans?\b|\bpantalons?\b|\bt-shirts?\b|\bchemis|\bpulls?\b|\bsweats?\b|\bmanteaux?\b|\bvestes?\b|\bjupes?\b|\bshorts?\b|\blingerie\b|\bsous-vetements\b|\bpyjamas?\b|\bmaillots? de bain\b|\bcostumes?\b|\bgilets?\b/],
  ['accessoires', /\baccessoires\b|\bceintures?\b|\bgants?\b|\bechar|\bfoulards?\b|\blunettes?\b|\bchapeaux?\b|\bcasquettes?\b|\bbonnets?\b|\bcravates?\b|\bparapluies?\b/],
];
export function familleDuTexte(chemin) {
  // « Accessoires » tout seul ne dit pas de quoi (pièces de batterie, housse de tablette) : le mot n'est lu qu'à défaut du reste.
  const p = plat(chemin).split(/\s*[>›]\s*/).filter(Boolean), nu = p.map((x) => x.replace(/\baccessoires\b/g, ' '));
  for (const l of [nu, p]) for (let i = l.length - 1; i >= 0; i--) { const f = FAMILLES.find(([, re]) => re.test(l[i])); if (f) return f[0]; }
  return '';
}
// La famille d'un chemin VINTED : un rayon « Enfants » sans famille écrite (pots, veilleuses, barrières) est de la puériculture.
const familleVinted = (ch) => { const n = ch.split(/\s*[>›]\s*/); return familleDuTexte(n.slice(1).join(' > ')) || familleDuTexte(ch) || (/^enfants?$/.test(plat(n[0])) ? 'puericulture' : ''); };
// Deux familles que les sites rangent l'une dans l'autre (eBay met les casquettes dans « Accessoires », les chaussons aux vêtements…).
const COUSINES = [['accessoires', 'vetements'], ['accessoires', 'sacs'], ['accessoires', 'bijoux'], ['montres', 'bijoux'], ['sport', 'velos'], ['electromenager', 'maison'], ['puericulture', 'maison'], ['puericulture', 'vetements'], ['jouets', 'collection'], ['jouets', 'puericulture'], ['musique', 'high-tech'], ['jeuxvideo', 'high-tech'], ['livres', 'collection'], ['beaute', 'maison'], ['animaux', 'maison'], ['collection', 'maison'], ['sport', 'vetements'], ['sport', 'chaussures'], ['sport', 'accessoires'], ['musique', 'video'], ['sport', 'sacs'], ['high-tech', 'sacs'], ['sacs', 'vetements'], ['bijoux', 'vetements'], ['montres', 'accessoires'], ['chaussures', 'vetements'], ['jouets', 'maison'], ['beaute', 'electromenager'], ['high-tech', 'electromenager'], ['high-tech', 'maison'], ['video', 'high-tech'], ['maison', 'sport'], ['jouets', 'sport'], ['jouets', 'high-tech'], ['livres', 'jouets']];
export const famillesVont = (a, b) => !a || !b || a === b || COUSINES.some(([x, y]) => (x === a && y === b) || (x === b && y === a));

// ── LES ÉQUIVALENTS ÉCRITS : le mot de Vinted → celui qu'on cherche chez eBay ─
// Clé = le libellé d'un niveau Vinted (sans accent ni casse). Seulement là où les deux sites ne disent PAS le même mot, ou
// quand le libellé seul ne dit pas de quoi il s'agit. Tout le reste part tel quel.
const EQUIV = Object.freeze({
  // vêtements
  'sweats a capuche': 'sweat à capuche', 'sweat-shirts et sweats a capuche': 'sweat à capuche', 'sweats et sweats a capuche': 'sweat à capuche', 'sweats zippes': 'sweat zippé', 'hauts et t-shirts': 'haut t-shirt', 'blouses': 'blouse chemisier',
  'crop tops': 'top court', 'debardeurs': 'débardeur', 'caracos': 'caraco top', 'tops dos nu': 'top dos nu', 'pulls sans manches': 'pull sans manches', 'sweats et pulls': 'pull', 'combinaisons et combishorts': 'combinaison', 'ensembles et tailleurs': 'tailleur', 'costumes et blazers': 'costume',
  'doudounes': 'doudoune', 'parkas': 'parka', 'cabans': 'caban manteau', 'duffle-coats': 'duffle-coat manteau', 'vestes en jean': 'veste en jean', 'blousons aviateur': 'blouson aviateur', 'teddys': 'veste teddy', 'surchemises': 'surchemise chemise', 'coupe-vent': 'veste coupe-vent',
  'vetements de nuit': 'pyjama', 'lingerie et pyjamas': 'lingerie', 'sous-vetements et chaussettes': 'sous-vêtement', 'joggings': 'pantalon de jogging', 'pantacourts et chinos': 'pantalon chino', 'maternite': 'vêtement grossesse', 'maillots': 'maillot de sport', 'vetements de sport': 'vêtement de sport',
  'deguisements et costumes': 'déguisement', 'deguisements et tenues particulieres': 'déguisement', 'barboteuses': 'barboteuse bébé', 'bodies': 'body', 'gigoteuses': 'gigoteuse', "robes d'ete": 'robe été', 'robes longues': 'robe longue', 'mini': 'robe courte', 'midi': 'robe midi',
  // accessoires, sacs, bijoux, montres
  'bananes': 'sac banane', 'sacs bandouliere': 'sac bandoulière', 'sacs et sacoches': 'sacoche', 'pochettes': 'pochette sac', 'besaces': 'sac besace', 'cabas': 'sac cabas', 'tote bags': 'tote bag sac', 'porte-monnaie': 'porte-monnaie', 'bobs': 'bob chapeau', 'echarpes et chales': 'écharpe', 'bandanas et foulards': 'foulard', 'bandanas et foulards pour cheveux': 'foulard cheveux',
  'bijoux de corps': 'bijou piercing', 'charms et pendentifs': 'pendentif', "boucles d'oreilles": "boucles d'oreilles", 'chaines de cheville': 'bracelet de cheville', "parures": 'parure de bijoux', "porte-cles": 'porte-clés', 'mouchoirs de poche': 'mouchoir pochette costume',
  // enfants
  'jeux et jouets': 'jouet', "jouets d'eveil": "jouet d'éveil bébé", 'jouets en bois': 'jouet en bois', 'poussettes': 'poussette', 'sieges auto': 'siège auto', 'sommeil et literie': 'literie bébé', 'bain et change': 'bain bébé', 'allaitement et alimentation': 'repas bébé', 'securite bebe et enfant': 'sécurité bébé',
  'changing mats & covers': 'matelas à langer', 'bath tubs & seats': 'baignoire bébé', 'washcloths': 'gant de toilette bébé', 'pregnancy support belts': 'ceinture de grossesse', 'crash pads': 'crash pad escalade', 'rongeurs & co': 'rongeur', 'gamelles & distributeurs': 'gamelle distributeur animal', 'cages & accessoires': 'cage rongeur',
  // maison
  'arts de la table': 'vaisselle', 'vaisselle': 'assiette vaisselle', 'couverts': 'couverts ménagère', 'verres': 'verre à boire', 'tasses et mugs': 'mug tasse', 'textiles': 'linge de maison', 'plaids et couvertures': 'plaid couverture', 'petits appareils de cuisine': 'petit électroménager cuisine', 'cuisson et patisserie': 'ustensile pâtisserie', 'outils de cuisine': 'ustensile de cuisine', 'entretien de la maison': 'entretien maison', 'celebrations et fetes': 'décoration fête', 'fournitures de bureau': 'fourniture de bureau', 'exterieur et jardin': 'jardin', 'outils et bricolage': 'outil bricolage', 'cadres photo et photos': 'cadre photo',
  // livres, médias, loisirs, électronique
  'litterature et fiction': 'roman littérature', 'non-fiction': 'livre documentaire', 'enfants et jeunes adultes': 'livre jeunesse', 'bd, mangas et comics': 'bande dessinée manga', 'manuels scolaires et ressources pedagogiques': 'manuel scolaire', 'jeux': 'jeu vidéo', 'consoles': 'console de jeux vidéo', 'manettes': 'manette de jeu', 'cartes a collectionner': 'carte à collectionner', 'cartes a collectionner a l\'unite': 'carte à collectionner', 'pieces de monnaie et billets': 'pièce de monnaie', 'telephones portables': 'téléphone portable smartphone', 'casques audio et ecouteurs': 'casque audio écouteurs', 'ordinateurs portables': 'ordinateur portable',
  'argile et pate a modeler': 'pâte à modeler', 'loisirs creatifs': 'loisirs créatifs', 'instruments de musique et equipement': 'instrument de musique', 'skateboards et trottinettes': 'skateboard trottinette', 'boxe et arts martiaux': 'arts martiaux', 'fitness, course a pied et yoga': 'fitness', 'sports de raquette': 'raquette', 'sports d\'hiver': 'ski',
  // soins
  'soins visage': 'soin visage', 'soins corps': 'soin corps', 'outils et accessoires de beaute': 'accessoire beauté', 'apres-rasage et eau de cologne': 'après-rasage',
});
// Un libellé qui ne dit RIEN tout seul : une coupe, une longueur, une occasion, une matière, un « Autre » — son parent le nomme.
const SANS_NOM = /^(a |au |aux |en |avec |sans |pour |mi-|tres |plus )|^(mini|midi|maxi|court(e|es|s)?|longue?s?|slim|skinny|droits?|droites?|larges?|evase(e|es|s)?|coupe |taille |imprimes?|unis?|unies?|rayures?|rayees?|a carreaux|classiques?|casual|decontracte(e|es|s)?|chics?|soirees?|cocktail|mariage|occasions? speciales?|hiver|ete|automne|manches? (longues?|courtes?)|col |noirs?|blancs?|petits?|petites?|grands?|grandes?|ensembles?|accessoires?|pieces?|lots?|hommes?|femmes?|enfants?|filles?|garcons?|bebes?|unisexe|standard|basiques?|boyfriend|cargo|imitation|velours|cuir|dentelle|satin|soie|laine|coton|lin)\b/;
const EST_AUTRE = /^autres?\b|^divers\b|\b(et )?autres?$/;
const RAYON = /^(bebes?( (filles?|garcons?))?|vetements?( pour (filles|garcons|bebes))?|chaussures( pour .*)?|filles?|garcons?|accessoires( de mode)?|articles? de createurs?|soins?|beaute|maison|electronique|loisirs( et collections?)?|sports?|divertissement|livres et medias|femmes?|hommes?|enfants?|animaux)$/;

const sansGenre = (s) => s.replace(/\s+pour (femmes?|hommes?|filles?|gar[cç]ons?|b[ée]b[ée]s?|enfants?)\b/gi, '').trim();
const equiv = (niveau) => { const n = sansGenre(str(niveau)); return EQUIV[plat(n)] || n; };
// « T-shirts » → « t-shirt » : eBay comprend les deux ; le singulier colle mieux à ses libellés courts. Les accents restent.
const court = (s) => str(s).replace(/,/g, ' ').replace(/\s+/g, ' ').trim().toLowerCase();
// Un mot une seule fois (« lingerie accessoires de lingerie »), et jamais coupé au milieu d'un mot.
const propre = (q) => { const vus = new Set(); const m = str(q).split(' ').filter((w) => { const k = racine(plat(w)); if (w.length > 3 && vus.has(k)) return false; vus.add(k); return true; }).join(' '); return (m.length <= 80 ? m : m.slice(0, 81).replace(/\s+\S*$/, '')).replace(/(\s+(et|ou|de|du|des|d'|à|au|aux|en|pour|&))+$/i, ''); };
const unique = (l) => { const vus = new Set(); return l.map(propre).filter((x) => { const k = plat(x); if (!k || vus.has(k)) return false; vus.add(k); return true; }); };

// Les recherches à faire chez eBay pour CE chemin, de la plus précise à la plus large. Jamais vide pour un chemin lisible.
export function requetesEbay({ catalogId = '', chemin = '' } = {}) {
  const t = TABLE_VINTED[str(catalogId)] || null;
  const ch = str(chemin) || (t ? t.chemin : '');
  const niveaux = ch.split(/\s*[>›]\s*/).map(str).filter(Boolean);
  const genre = genreDuChemin(ch), famille = familleVinted(ch);
  // Le mot ajouté : le genre pour la mode ; « jouet » / « bébé » au rayon Enfants ; rien pour un soin (sauf un parfum).
  const g = famille === 'jouets' && genre === 'enfant' ? 'jouet' : famille === 'puericulture' && genre === 'enfant' ? 'bébé' : famille === 'beaute' && !/parfum|cologne/.test(plat(ch)) ? '' : MOT_GENRE[genre] || '';
  const out = [];
  if (t && t.ebay && t.ebay.requete) out.push(t.ebay.requete);
  const avecG = (q) => { const c = court(q); return c ? (g && !new RegExp('\\b' + plat(g)).test(plat(c)) ? `${c} ${g}` : c) : ''; };
  const utiles = niveaux.slice(1);                                       // le premier niveau est le rayon (Femmes, Maison…)
  const feuille = utiles[utiles.length - 1] || niveaux[niveaux.length - 1] || '';
  const parents = utiles.slice(0, -1).reverse();
  const nomme = parents.find((p) => !RAYON.test(plat(p)) && !EST_AUTRE.test(plat(p))) || '';
  const f = plat(feuille), connu = !!EQUIV[plat(sansGenre(feuille))];
  if (feuille && !EST_AUTRE.test(f)) {
    // Hors de la mode, un mot seul ne dit pas de quoi (« Chaînes », « Plumes », « Distributeurs ») : son parent d'abord.
    const seul = !connu && !SANS_NOM.test(f) && !/^(femmes?|hommes?|enfants?)$/.test(plat(niveaux[0])) && !/[\s-]/.test(f);
    if (!connu && SANS_NOM.test(f) && nomme) out.push(avecG(`${equiv(nomme)} ${feuille}`));
    if (seul && nomme) out.push(avecG(`${equiv(feuille)} ${equiv(nomme)}`));
    out.push(avecG(equiv(feuille)));
    if (nomme && !seul && !SANS_NOM.test(f)) out.push(avecG(`${equiv(feuille)} ${equiv(nomme)}`));
  }
  // « Autres accessoires beauté » dit encore de quoi ; « Autres accessoires » non : son parent le nomme.
  else if (feuille) { const reste = feuille.replace(/^autres?\s+/i, ''); if (reste !== feuille && motsDe(reste).length) out.push(avecG(equiv(reste))); }
  const mode = /^(femmes?|hommes?|enfants?)$/.test(plat(niveaux[0])) && !['beaute', 'puericulture', 'jouets'].includes(famille);
  parents.forEach((p, i) => { if (!mode && plat(p) === 'accessoires') { const q = parents.slice(i + 1).find((x) => plat(x) !== 'accessoires') || niveaux[0]; out.push(avecG(`accessoires ${equiv(q)}`)); } });
  for (const p of parents) if (!mode && plat(p) === 'accessoires') continue; else if (!EST_AUTRE.test(plat(p)) && (EQUIV[plat(p)] || !SANS_NOM.test(plat(p)) || RAYON.test(plat(p)))) out.push(avecG(equiv(p)));
  if (niveaux.length) out.push(avecG(equiv(niveaux[0])));
  return { genre, famille, requetes: unique(out), feuille, chemin: ch };
}

// ── LE CLASSEMENT DE CE QU'eBAY PROPOSE ─────────────────────────────────────
// Plus c'est haut, plus c'est proche. Rien ici ne crée une catégorie : on ne fait que trier celles qu'eBay a rendues.
const cat = (c) => (obj(c) && ID.test(str(c.id)) ? { id: str(c.id), nom: str(c.nom).slice(0, 120), chemin: str(c.chemin).slice(0, 300) } : null);
function noter(c, r, mots) {
  const nom = new Set(motsDe(c.nom)), tout = new Set([...motsDe(c.chemin), ...nom]);
  const g = accordGenre(r.genre, c), fam = familleDuTexte(`${c.chemin} > ${c.nom}`);
  let n = 0;
  for (const m of mots) n += nom.has(m) ? 3 : tout.has(m) ? 1 : 0;
  const nomsEnTrop = [...nom].filter((m) => !mots.has(m) && !GENRES_DITS.some(([x]) => racine(x) === m)).length;
  n -= Math.min(2, nomsEnTrop * 0.5);
  if (g === 'oui') n += 2;
  if (fam && r.famille) n += fam === r.famille ? 3 : famillesVont(fam, r.famille) ? 0 : -8;
  return { ...c, note: n, genre: g, famille: fam };
}
// La branche d'eBay : le premier niveau de son chemin (« Vêtements, accessoires »). Chemin pas rendu ⇒ '' (pas su).
export const brancheEbay = (c) => plat(str(c && c.chemin).split(/\s*[>›]\s*/)[0]);
const memeFamille = (a, b) => !!(brancheEbay(a) && brancheEbay(a) === brancheEbay(b) && famillesVont(a.famille, b.famille) && JSON.stringify([...genresDits(a.nom + ' ' + a.chemin)].sort()) === JSON.stringify([...genresDits(b.nom + ' ' + b.chemin)].sort()));

// `regle` : ce qu'eBay rend pour la catégorie Vinted · `titre` : pour le titre — des listes [{ id, nom, chemin }], ou null (pas su).
// Rend { etat: 'memoire' | 'exact' | 'proche' | 'question' | 'passu' | 'rien', choix, candidats } — `choix` est posé dès qu'une
// proposition tient (même pour une question : l'écran la montre « à vérifier ») ; `candidats` : tout le reste, dans l'ordre.
export function jugerCategories({ memoire = null, regle = null, titre = null, catalogId = '', chemin = '' } = {}) {
  const m = cat(memoire);
  if (m) return { etat: 'memoire', choix: m, candidats: [] };
  if (!Array.isArray(regle) && !Array.isArray(titre)) return { etat: 'passu', choix: null, candidats: [] };
  const r = requetesEbay({ catalogId, chemin });
  const A = arr(regle).map(cat).filter(Boolean), B = arr(titre).map(cat).filter(Boolean);
  const mots = new Set(motsDe(equiv(r.feuille) + ' ' + r.feuille));
  const vus = new Map();
  A.forEach((c, i) => { const x = noter(c, r, mots); x.note += Math.max(0, 3 - i * 0.75); x.regle = i; vus.set(c.id, x); });
  B.forEach((c, i) => { const x = vus.get(c.id) || noter(c, r, mots); x.note += Math.max(0, 2 - i * 0.5) + (vus.has(c.id) ? 2 : 0); x.titre = i; vus.set(c.id, x); });
  const tous = [...vus.values()].sort((a, b) => b.note - a.note || (a.regle ?? 99) - (b.regle ?? 99));
  if (!tous.length) return { etat: 'rien', choix: null, candidats: [] };
  const bons = tous.filter((c) => c.genre !== 'non' && famillesVont(c.famille, r.famille));
  const nu = (c) => (c ? { id: c.id, nom: c.nom, chemin: c.chemin } : null);
  const rendre = (etat, c) => ({ etat, choix: nu(c), candidats: [c, ...bons, ...tous].filter((x, i, l) => l.findIndex((y) => y.id === x.id) === i).slice(1).map(nu) });
  const a1 = A[0] && vus.get(A[0].id), b1 = B[0] && vus.get(B[0].id);
  const tient = (c) => !!c && c.genre !== 'non' && famillesVont(c.famille, r.famille);
  // Les deux avis d'accord… sauf sur une famille seulement VOISINE (« Bijoux homme » pour une montre) quand eBay en propose une de la bonne.
  const voisine = (c) => !!(c.famille && r.famille && c.famille !== r.famille && bons[0] && bons[0].famille === r.famille);
  if (a1 && b1 && a1.id === b1.id && tient(a1) && !voisine(a1)) return rendre('exact', a1);
  if (!bons.length) return rendre('question', tous[0]);
  const choix = bons[0];
  // Proche : les deux avis tombent dans la même famille d'eBay (même branche, même genre) — la plus proche des deux est prise.
  if (tient(a1) && tient(b1) && memeFamille(a1, b1) && memeFamille(choix, a1)) return rendre('proche', choix);
  // Un seul avis utilisable (eBay n'a rien pour le titre, ou le titre part ailleurs que la catégorie Vinted) : accepté seulement
  // si la catégorie eBay porte le NOM de la feuille Vinted — sinon c'est une question.
  const nomme = [...mots].some((w) => motsDe(choix.nom).includes(w));
  if (nomme && choix === a1 && (!b1 || !tient(b1) && Array.isArray(titre) && !B.some((c) => tient(vus.get(c.id))) && a1.famille && a1.famille === r.famille)) return rendre('proche', choix);
  return rendre('question', choix);
}

// LA RECHERCHE ENTIÈRE. `chercher(q)` → [{ id, nom, chemin }] · [] (eBay n'a rien) · null (pas su) : l'API Taxonomy, côté app ou serveur.
// Au plus 4 recherches pour la catégorie (on s'arrête à la première qui rend quelque chose) + 1 pour le titre.
// `second` (facultatif) : un autre second avis que le titre — (première de la règle) → { id, nom } | null.
export async function trouverCategorieEbay({ memoire = null, catalogId = '', chemin = '', titre = '', chercher, second = null } = {}) {
  if (cat(memoire)) return { ...jugerCategories({ memoire }), requete: '' };
  const r = requetesEbay({ catalogId, chemin });
  let regle = null, muet = false, requete = r.requetes[0] || '';
  const sur = async (q) => { try { const l = await chercher(q); return Array.isArray(l) ? l : null; } catch (_) { return null; } };
  const leTitre = str(titre).slice(0, 80);
  const pTitre = typeof second === 'function' ? null : leTitre ? sur(leTitre) : Promise.resolve([]);
  for (const q of r.requetes.slice(0, 4)) {
    const l = await sur(q);
    if (l === null) { muet = true; break; }                    // eBay n'a pas répondu : on ne conclut rien de son silence
    regle = l;
    if (l.length) { requete = q; break; }
  }
  const t = pTitre ? await pTitre : await Promise.resolve().then(() => second((regle || [])[0] || null)).then((c) => (cat(c) ? [cat(c)] : null), () => null);
  const j = jugerCategories({ regle, titre: t, catalogId, chemin });
  // Une des deux lectures a manqué : ce qui est lu se MONTRE, mais rien n'est dit sûr.
  if ((muet || t === null || (!r.requetes.length && !leTitre)) && ['exact', 'proche'].includes(j.etat)) return { ...j, etat: 'question', incomplet: true, requete };
  return { ...j, ...(muet || t === null ? { incomplet: true } : {}), requete };
}

// ── LES CARACTÉRISTIQUES ────────────────────────────────────────────────────
// Couleur Vinted → les mots qu'eBay peut employer, du plus juste au plus large. La valeur posée est TOUJOURS dans la liste d'eBay.
const COULEURS = { 'noir': [], 'blanc': [], 'gris': ['gris foncé', 'anthracite'], 'argente': ['argent', 'gris'], 'dore': ['or', 'jaune'], 'creme': ['ivoire', 'blanc cassé', 'écru', 'beige', 'blanc'], 'beige': ['crème', 'taupe'], 'camel': ['beige', 'marron'], 'abricot': ['orange'], 'orange': [], 'corail': ['orange', 'rose'],
  'rouge': [], 'bordeaux': ['rouge'], 'rose': [], 'fuchsia': ['rose'], 'rose fuchsia': ['rose'], 'violet': ['mauve'], 'lila': ['lilas', 'violet'], 'lilas': ['violet'], 'mauve': ['violet'], 'bleu clair': ['bleu ciel', 'bleu'], 'bleu': [], 'marine': ['bleu marine', 'bleu'], 'turquoise': ['bleu turquoise', 'bleu'], 'menthe': ['vert'], 'vert': [], 'vert fonce': ['vert'], 'kaki': ['vert'],
  'marron': ['brun'], 'moutarde': ['jaune'], 'jaune': [], 'multicolore': ['multi', 'multicolores', 'multi-couleur'], 'transparent': ['clair', 'incolore'] };
const MATIERES = { 'synthetique': ['polyester', 'matière synthétique'], 'cuir': ['cuir véritable'], 'cuir synthetique': ['similicuir', 'cuir artificiel', 'simili cuir'], 'faux cuir': ['similicuir', 'cuir artificiel'], 'elasthanne': ['spandex', 'lycra'], 'daim': ['suède', 'cuir suédé'], 'suede': ['daim', 'cuir suédé'], 'fausse fourrure': ['fourrure synthétique'], 'denim': ['jean', 'jeans', 'coton'], 'jean': ['denim'], 'maille': ['tricot'], 'nylon': ['polyamide'], 'polyamide': ['nylon'], 'viscose': ['rayonne'], 'cachemire': ['laine cachemire'], 'argent': ['argent sterling', 'argent 925'], 'acier inoxydable': ['acier'], 'faience': ['céramique'], 'gres': ['céramique'] };
const DEPARTEMENTS = { femme: ['femme', 'femmes', 'women', 'damen', 'donna', 'mujer'], homme: ['homme', 'hommes', 'men', 'herren', 'uomo', 'hombre'], fille: ['fille', 'filles', 'girls', 'mädchen', 'enfant', 'enfants', 'unisexe enfant', 'unisexe enfants', 'enfant unisexe'], garcon: ['garçon', 'garçons', 'boys', 'jungen', 'enfant', 'enfants', 'unisexe enfant', 'unisexe enfants', 'enfant unisexe'], bebe: ['bébé', 'bébés', 'baby', 'bébé unisexe', 'bébé et tout-petit', 'unisexe bébé', 'unisexe bébé & tout-petits', 'enfant', 'enfants'], enfant: ['enfant', 'enfants', 'unisexe enfant', 'unisexe enfants', 'enfant unisexe'] };
// Les rôles : le NOM qu'eBay donne (fr, en, de, it, es).
const ROLE = [
  ['marque', /^(marque|brand|marke|marca)$/], ['couleur', /^(couleur|colou?r|farbe|colore|color)\b/], ['matiere', /\b(matiere|material|materiale|matiere exterieure|metal)\b/],
  ['genre', /^(departement|department|abteilung|reparto|departamento|genre|gender|tranche d'age|sexe)$/], ['type', /^(type|typ|tipo|style|stil|stile|estilo|produit|produktart|sous-type|type de (produit|bijou|vetement|sac|jouet|objet|livre))$/],
];
export const roleAspectEbay = (nom) => { const n = plat(nom); if (/genre (musical|litteraire)|genre du jeu/.test(n)) return ''; const r = ROLE.find(([, re]) => re.test(n)); if (r) return r[0]; if (estTailleVetement(nom) || /pointure|shoe size/.test(n)) return 'taille'; return ''; };
const fermee = (a) => a.mode === 'SELECTION_ONLY';
const dansListe = (l, v) => { const n = plat(v); return n ? arr(l).find((x) => plat(x) === n) || '' : ''; };
const limite = (a) => (Number(a.longueurMax) > 0 ? Number(a.longueurMax) : 65);
const premier = (l, mots) => { for (const m of mots) { const v = dansListe(l, m); if (v) return v; } return ''; };
const SANS_MARQUE = /^(sans marque|aucune marque|no brand|unbranded|ohne marke|sin marca|senza marca)$/;
// « Type » : la valeur d'eBay qui porte les MÊMES mots que la feuille Vinted (ou son équivalent), et UNE seule.
function typeDansListe(l, chemin) {
  const p = str(chemin).split(/\s*[>›]\s*/).slice(1).reverse();
  for (const niv of p) {
    if (RAYON.test(plat(niv)) || EST_AUTRE.test(plat(niv))) continue;
    for (const t of [niv, equiv(niv)]) { const w = [...new Set(motsDe(t))].sort().join(' '); if (!w) continue; const h = arr(l).filter((x) => [...new Set(motsDe(x))].sort().join(' ') === w); if (h.length === 1) return h[0]; }
    const w = new Set(motsDe(equiv(niv) + ' ' + niv)); const h = arr(l).filter((x) => { const m = motsDe(x); return m.length && m.every((y) => w.has(y)); });
    if (h.length === 1) return h[0];
  }
  return '';
}
// Une taille, dans LE système d'eBay : la lettre (la même partout), le jean, la taille unique, l'âge ou les centimètres d'un enfant,
// la pointure. Un chiffre de Vinted.fr est français : il ne va que dans un champ qui dit FR/EU, ou qui ne dit aucun système et
// dont la liste le contient. Jamais converti.
function tailleEbay(a, taille, siteFr) {
  const t = str(taille); if (!t) return '';
  const n = plat(a.nom), sys = (/(?:^|[^a-z])(fr|eu|it|uk|us|de)(?:[^a-z]|$)/.exec(n) || [])[1] || '';
  if (sys && !['fr', 'eu'].includes(sys)) return '';
  const l = arr(a.valeurs), x = lireTailleVetement(t), poser = (v) => dansListe(l, v) || (fermee(a) ? '' : v.length <= limite(a) ? v : '');
  if (!sys && !siteFr && /^\d{2}$/.test(t) && estTailleVetement(a.nom) && !/pointure|shoe|schuh|scarp|calzad/.test(n)) return '';   // un chiffre français sur un autre site : pas le même vêtement
  const exact = dansListe(l, t) || dansListe(l, t.replace('.', ',')) || dansListe(l, t.replace(',', '.')); if (exact) return exact;
  const bouts = t.split(/\s*\/\s*/).map(str).filter(Boolean);
  if (x && x.lettre) { const v = l.find((y) => lettreNormale(y) === x.lettre); if (v) return v; const fr = bouts.find((b) => /^\d{2}$/.test(b)); if (fr && siteFr) { const w = dansListe(l, fr) || dansListe(l, 'FR ' + fr) || dansListe(l, 'EU ' + fr); if (w) return w; } return fermee(a) ? '' : x.lettre; }
  if (x && x.unique) return l.find((y) => /unique|one size|einheits|unica|única/i.test(y)) || (fermee(a) ? '' : 'Taille unique');
  if (x && x.jean) return poser('W' + x.jean.w + (x.jean.l ? ' L' + x.jean.l : '')) || dansListe(l, String(x.jean.w));
  for (const b of bouts) { const v = dansListe(l, b) || dansListe(l, b.replace(/(\d)\s*(cm|ans?|mois)/i, '$1 $2')); if (v) return v; }   // « 6 ans / 116 cm » : l'un ou l'autre, tel qu'écrit
  if (/\d/.test(t) && !fermee(a)) return t.slice(0, limite(a));
  return '';
}
// La clé d'une réponse retenue : la valeur de Vinted quand il y en a une (« Menthe » → « Vert »), sinon « * » pour ce qui tient à la
// CATÉGORIE (le type, le département) ; '' ⇒ la réponse ne vaut que pour cet article (un auteur, une taille).
export function cleReponse(nom, faits = {}) {
  const r = roleAspectEbay(nom);
  if (r === 'couleur') return plat(arr(faits.couleurs)[0] || faits.couleur) || '';
  if (r === 'matiere') return plat(arr(faits.matieres)[0] || faits.matiere) || '';
  if (r === 'marque') return plat(faits.marque) || '';
  if (r === 'taille') return plat(faits.taille) || '';
  return r === 'type' || r === 'genre' ? '*' : '';
}
// `deja` : ce qui est déjà rempli (jamais changé). `memoire` : ses réponses (`lireReponses`). `articles` : ses réponses pour CET article.
// Rend { aspects, ajouts: { nom: valeur }, questions: [{ nom, valeurs, libre }] } — une question par obligatoire que rien ne remplit.
export function completerAspects(attributs, { deja = {}, faits = {}, chemin = '', categorie = '', memoire = null, articles = null, siteFr = true } = {}) {
  const aspects = {}, ajouts = {}, questions = [];
  for (const [k, v] of Object.entries(obj(deja) || {})) if (Array.isArray(v) ? v.length : str(v)) aspects[k] = v;
  const rep = lireReponses(memoire), F = obj(faits) || {};
  const couleurs = arr(F.couleurs).length ? F.couleurs.map(str) : str(F.couleur) ? str(F.couleur).split(/\s*[,/]\s*/) : [];
  const matieres = arr(F.matieres).length ? F.matieres.map(str) : str(F.matiere) ? [str(F.matiere)] : [];
  const genre = genreDuChemin(chemin) || str(F.genre);
  for (const a of arr(attributs)) {
    if (!obj(a) || !a.nom || aspects[a.nom] != null) continue;
    const l = arr(a.valeurs), role = roleAspectEbay(a.nom);
    const garder = (v) => { const t = str(v); return !t ? '' : dansListe(l, t) || (fermee(a) ? '' : t.length <= limite(a) ? t : ''); };
    let v = garder((obj(articles) || {})[a.nom]);
    if (!v) { const k = cleReponse(a.nom, { ...F, couleurs, matieres }); if (k) v = garder((((rep.asp[str(categorie)] || {})[plat(a.nom)]) || {})[k]); }
    if (!v && role === 'marque') { const m = str(F.marque); if (SANS_MARQUE.test(plat(m))) v = l.find((x) => /^(sans marque|unbranded|ohne marke|markenlos|sin marca|senza marca)/.test(plat(x))) || ''; else v = garder(m); }
    if (!v && role === 'couleur' && couleurs.length) {
      const de = (c) => dansListe(l, c) || premier(l, COULEURS[plat(c)] || []) || (fermee(a) ? '' : garder(c));
      v = couleurs.length > 1 ? premier(l, ['multicolore', 'multi', 'multi-couleur']) || de(couleurs[0]) : de(couleurs[0]);   // Vinted range la principale en premier
    }
    if (!v && role === 'matiere' && matieres.length) v = dansListe(l, matieres[0]) || premier(l, MATIERES[plat(matieres[0])] || []) || (fermee(a) ? '' : garder(matieres[0]));
    if (!v && role === 'genre' && genre) v = premier(l, DEPARTEMENTS[genre] || []) || (!l.length && !fermee(a) ? garder(MOT_GENRE[genre] ? MOT_GENRE[genre][0].toUpperCase() + MOT_GENRE[genre].slice(1) : '') : '');
    if (!v && role === 'taille') v = tailleEbay(a, F.taille, siteFr);
    if (!v && role === 'type' && chemin) { v = typeDansListe(l, chemin); if (!v && a.requis && !fermee(a) && !/^(style|stil|stile|estilo)$/.test(plat(a.nom))) { const niv = str(chemin).split(/\s*[>›]\s*/).slice(1).reverse().find((n) => !EST_AUTRE.test(plat(n)) && !SANS_NOM.test(plat(n)) && !RAYON.test(plat(n))); v = garder(niv); } }
    if (v) { aspects[a.nom] = v; ajouts[a.nom] = v; }
    else if (a.requis === true) questions.push({ nom: str(a.nom).slice(0, 65), valeurs: l.map(str).filter(Boolean).slice(0, 200), libre: !fermee(a) });
  }
  return { aspects, ajouts, questions };
}

// ── L'ÉTAT ──────────────────────────────────────────────────────────────────
// Les états d'eBay, du meilleur au moins bon (ConditionID). Pour chaque état de Vinted, ceux qui ne disent jamais MIEUX que lui,
// dans l'ordre de ressemblance. « 3000 » (Occasion) est l'état d'occasion général. « 7000 » (pour pièces) n'est jamais posé seul.
const ETATS_PROCHES = Object.freeze({
  6: ['1000', '1500', '2750', '4000', '2990', '3000', '5000'],         // neuf avec étiquette
  1: ['1500', '2750', '2990', '4000', '3000', '5000'],                 // neuf sans étiquette
  2: ['3000', '4000', '5000', '3010', '6000'],                         // très bon état
  3: ['3000', '5000', '3010', '6000'],                                 // bon état
  4: ['3010', '6000', '3000'],                                         // satisfaisant
});
// `conditions` : la liste d'eBay pour CETTE catégorie ([{ id, label }]). Pas lue ⇒ l'état général, comme avant (eBay vérifie).
// Rend { id, proche } ou null (rien d'acceptable : une question).
export function etatPourCategorie(etat, conditions, etatId = null) {
  const v = idEtatVinted(etat, etatId);
  if (v == null) return null;
  const general = { 6: '1000', 1: '1500', 2: '3000', 3: '3000', 4: '3000' }[v];
  const l = arr(conditions).map((c) => str(c && c.id)).filter(Boolean);
  if (!l.length) return { id: general, proche: false };
  const id = ETATS_PROCHES[v].find((x) => l.includes(x));
  return id ? { id, proche: id !== general } : null;
}

// ── SES RÉPONSES AUX CARACTÉRISTIQUES ───────────────────────────────────────
// `vrm_ebay_reponses` (synchronisée, écrite sur SON toucher) : { v: 1, asp: { [catégorie eBay]: { [nom]: { [valeur Vinted | '*']: valeur } } },
//   art: { [identifiant Vinted]: { [nom]: valeur } } }. La réponse à la CATÉGORIE vit dans `vrm_correspondances` (src/correspondances.js).
export const CLE_REPONSES_EBAY = 'vrm_ebay_reponses';
export function lireReponses(brut) {
  const b = obj(brut) || {}, out = { v: 1, asp: {}, art: {} };
  const ok = (v) => { const t = str(v); return t && t.length <= 65 && !/[<>]/.test(t) ? t : ''; };
  for (const [c, noms] of Object.entries(obj(b.asp) || {}).slice(-400)) { if (!ID.test(c)) continue; for (const [n, vals] of Object.entries(obj(noms) || {})) for (const [k, v] of Object.entries(obj(vals) || {})) if (ok(v) && n && k) { ((out.asp[c] = out.asp[c] || {})[n] = out.asp[c][n] || {})[k] = ok(v); } }
  for (const [id, noms] of Object.entries(obj(b.art) || {}).slice(-200)) { if (!/^\d{1,15}$/.test(id)) continue; for (const [n, v] of Object.entries(obj(noms) || {})) if (n && ok(v)) (out.art[id] = out.art[id] || {})[n] = ok(v); }
  return out;
}
export function retenirReponse(brut, { categorie = '', nom = '', valeur = '', faits = {}, vintedId = '', cle = '' } = {}) {
  const r = lireReponses(brut), n = str(nom), v = str(valeur);
  if (!n || !v) return r;
  const k = str(cle) || cleReponse(n, faits);
  if (k && ID.test(str(categorie))) { const c = (r.asp[str(categorie)] = r.asp[str(categorie)] || {}); c[plat(n)] = { ...(c[plat(n)] || {}), [k]: v }; }
  if (/^\d{1,15}$/.test(str(vintedId))) r.art[str(vintedId)] = { ...(r.art[str(vintedId)] || {}), [n]: v };
  return lireReponses(r);
}
