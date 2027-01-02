// ════════════════════════════════════════════════════════════════════════════
//  TOUTE CATÉGORIE eBAY VERS VINTED (1er janv. 2027, lot v25-deux-sens) — l'inverse de ./versEbay.js
// ════════════════════════════════════════════════════════════════════════════
// Julien : « publier de eBay à Vinted et de Vinted à eBay, dans un sens et dans l'autre ».
// eBay dit le CHEMIN de la catégorie de l'annonce (« Vêtements, accessoires:Femmes: chaussures:Baskets », GetItem). Vinted a un arbre
// fermé et connu (./arbreVinted.js) : on CLASSE ses feuilles, on n'en invente aucune. Les mots viennent de la même règle que l'aller
// (`requetesEbay` : ce que chaque feuille Vinted s'appelle chez eBay), lue à l'envers.
//   · `choix` : la plus proche, toujours « à vérifier » ; `candidats` : les suivantes ; SA réponse passée (`memoire`) gagne.
//   · chemin eBay muet et titre muet ⇒ `rien` : l'écran demande (jamais une catégorie au hasard).
// Module PUR : l'app et scripts/audit-deux-sens.cjs exécutent CES fonctions.
import { requetesEbay, motsDe, plat, genreDuChemin, familleDuTexte, famillesVont } from './versEbay.js';

const str = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const ID = /^\d{1,9}$/;
export const CLE_CATEGORIES_VINTED = 'vrm_ebay_vers_vinted';
export const CANDIDATS_MAX = 12;

// « Vêtements, accessoires:Femmes: chaussures:Baskets » → ['Vêtements, accessoires', 'Femmes: chaussures', 'Baskets'].
// eBay sépare les niveaux par « : » SANS espace ; « : » suivi d'une espace est dans un nom.
export const niveauxEbay = (chemin) => str(chemin).split(/\s*[>›]\s*|:(?!\s)/).map((x) => str(x)).filter(Boolean);

const GENRES = [['femme', /\bfemmes?\b|\bdames?\b|\bwomen\b/], ['homme', /\bhommes?\b|\bmen\b/], ['fille', /\bfilles?\b|\bgirls?\b/], ['garcon', /\bgarcons?\b|\bboys?\b/], ['bebe', /\bbebes?\b|\bbaby\b/], ['enfant', /\benfants?\b|\bkids?\b/]];
const PETITS = new Set(['fille', 'garcon', 'bebe', 'enfant']);
// Le genre : le chemin d'eBay d'abord (le dernier niveau qui le dit), puis « Département », puis le titre. Plusieurs ⇒ '' (pas su).
export function genreEbay({ chemin = '', specifics = null, titre = '' } = {}) {
  const dit = (t) => { const l = GENRES.filter(([, re]) => re.test(plat(t))).map(([g]) => g); const u = l.length > 1 ? l.filter((g) => g !== 'enfant') : l; return u.length === 1 ? u[0] : ''; };
  for (const n of niveauxEbay(chemin).reverse()) { const g = dit(n); if (g) return g; }
  const s = specifics && typeof specifics === 'object' ? Object.entries(specifics).find(([k]) => /^(departement|department|genre|sexe|gender|abteilung|reparto|departamento)$/.test(plat(k))) : null;
  return (s && dit(Array.isArray(s[1]) ? s[1].join(' ') : s[1])) || dit(titre);
}
const genreVa = (voulu, feuille) => (!voulu || !feuille ? 0 : voulu === feuille ? 3 : PETITS.has(voulu) && PETITS.has(feuille) ? (voulu === 'enfant' || feuille === 'enfant' ? 2 : -6) : -12);

// Les feuilles Vinted, prêtes à comparer : bâties une fois par arbre.
const prets = new WeakMap();
function preparer(feuilles) {
  let p = prets.get(feuilles); if (p) return p;
  p = feuilles.filter((f) => f && ID.test(str(f.id)) && str(f.chemin)).map((f) => {
    const r = requetesEbay({ catalogId: str(f.id), chemin: f.chemin }), niv = f.chemin.split(/\s*>\s*/);
    return { id: str(f.id), chemin: f.chemin, nom: niv[niv.length - 1], genre: genreDuChemin(f.chemin), famille: r.famille, autre: /^autres?\b/.test(plat(niv[niv.length - 1])), prof: niv.length, parent: new Set(motsDe(niv[niv.length - 2] || '').filter((m) => !MOTS_GENRE.has(m))),
      feuille: new Set(motsDe(niv[niv.length - 1])), dits: r.requetes.slice(0, 2).map((q) => new Set(motsDe(q))), tout: new Set([...motsDe(niv.slice(1).join(' ')), ...r.requetes.flatMap(motsDe)]) };
  });
  prets.set(feuilles, p); return p;
}
// Ce qu'un rayon Vinted ajoute et qu'eBay n'a pas dit : un manteau n'est pas un manteau de chien, un jean n'est pas un jean de grossesse.
const CONTEXTES = [/\b(animaux|chiens?|chats?)\b/, /\b(sports?|cyclisme|basketball|fitness)\b/, /\b(bebes?|enfants?)\b/, /\b(accessoires?|pieces|entretien|etuis?|coques?|housses?|supports?)\b/, /\b(maternite|grossesse|allaitement)\b/,
  /\b(connecte(e|s|es)?)\b/, /\bfixes?\b/, /\b(vierges?)\b/, /\b(deguisements?|costumes et tenues particulieres)\b/, /\b(massage)\b/, /\b(loisirs creatifs|fabrication)\b/, /\b(outils?|bricolage|quincaillerie)\b/, /\b(ski|neige)\b/];
// Le mot d'eBay ⇒ celui de Vinted, là où ils diffèrent (les deux sont comparés par racine).
const DITS = [[/\bescarpins?\b/, 'talons hauts'], [/\b(mobiles?|smartphones?)\b/, 'portables'], [/\bhoodies?\b|\bcapuches?\b/, 'sweats capuche'], [/\bpulls?\b|\bsweaters?\b/, 'pull'], [/\bsneakers?\b/, 'baskets'], [/\blego\b/, 'jeux de construction'],
  [/\bblu-?ray\b/, 'blu-ray video'], [/\b(tee-?shirts?|tshirts?)\b/, 't-shirts'], [/(?:^|[^\w-]|\b(?!t-|tee-|sweat-)\w+-)shirts?\b/, 'chemises'], [/\bdress(es)?\b/, 'robes'], [/\bportefeuilles?\b/, 'portefeuilles porte-monnaie'], [/\b(sac a main|handbags?)\b/, 'sacs a main'], [/\bcosta?rd\b/, 'costumes'], [/\blunettes de soleil\b/, 'lunettes de soleil']];
const enVinted = (t) => str(t) + ' ' + DITS.filter(([re]) => re.test(plat(t))).map(([, m]) => m).join(' ');
const MOTS_GENRE = new Set(['femme', 'homme', 'fille', 'garcon', 'bebe', 'enfant', 'dame']);
const communs = (a, b) => { let n = 0; for (const m of a) if (b.has(m)) n++; return n; };

// La proposition. `feuilles` : [{ id, chemin }] (les feuilles de l'arbre Vinted) ; `memoire` : SA réponse pour CETTE catégorie eBay.
// Rend { etat: 'memoire' | 'proche' | 'question' | 'rien', choix, candidats }.
export function categorieVintedPour({ categorieId = '', chemin = '', titre = '', specifics = null, feuilles = [], memoire = null } = {}) {
  const F = preparer(Array.isArray(feuilles) ? feuilles : []);
  const sa = memoire && ID.test(str(memoire.id)) ? F.find((f) => f.id === str(memoire.id)) : null;
  const rend = (f) => ({ id: f.id, chemin: f.chemin, nom: f.nom });
  const niv = niveauxEbay(chemin), genre = genreEbay({ chemin, specifics, titre });
  const sans = (l) => new Set(l.filter((m) => !MOTS_GENRE.has(m)));
  const dernier = sans(motsDe(enVinted(niv[niv.length - 1] || ''))), avant = sans(motsDe(niv.slice(0, -1).join(' ')));
  const type = specifics && typeof specifics === 'object' ? Object.entries(specifics).filter(([k]) => /^(type|style|coupe|produit|type de produit)$/.test(plat(k))).map(([, v]) => (Array.isArray(v) ? v.join(' ') : v)).join(' ') : '';
  const t = sans(motsDe(enVinted(str(titre) + ' ' + type)));
  // La famille : eBay la dit dans son chemin ; sinon le titre.
  const fam = familleDuTexte(niv.join(' > ')) || familleDuTexte(titre);
  const tx = plat([...niv, titre, type].join(' ')), absents = CONTEXTES.filter((re) => !re.test(tx));
  const notes = [];
  for (const f of F) {
    let n = 0;
    const nu = new Set([...f.feuille].filter((m) => !MOTS_GENRE.has(m)));
    const c1 = communs(dernier, nu);
    if (dernier.size && c1) n += 6 * c1 + (c1 === nu.size && c1 === dernier.size ? 5 : 0) - Math.min(3, (nu.size - c1) * 1.5);
    n += 2.5 * Math.max(0, ...f.dits.map((d) => communs(dernier, d)));
    n += Math.min(3, communs(avant, f.tout)) + Math.min(6, 2.5 * communs(t, nu)) + Math.min(2, communs(t, f.tout) * 0.5);
    if (!n) continue;
    if (fam && f.famille) n += fam === f.famille ? 4 : famillesVont(fam, f.famille) ? -1 : -9;
    n += genreVa(genre, f.genre);
    // eBay s'arrête au parent (« Robes », « Jeans ») : la feuille « Autres » de ce parent, sauf si le titre dit la coupe.
    const cp = communs(dernier, f.parent), titreDit = communs(t, new Set([...nu].filter((m) => !f.parent.has(m))));
    if (dernier.size && cp === f.parent.size && cp) n += (cp === dernier.size ? 5 * cp + 2 : 3) + (f.autre ? 3 : 0) + titreDit * 4;
    else if (f.autre) n -= 0.5;
    const trop = absents.filter((re) => re.test(plat(f.chemin))).length; n -= trop * 5;
    notes.push({ f, n: n - f.prof * 0.05, trop });
  }
  notes.sort((a, b) => b.n - a.n || a.f.chemin.localeCompare(b.f.chemin, 'fr'));
  let l = notes.filter((x) => x.n > 0);
  // Rien d'assez proche, mais le rayon est su : les « Autres » de ce rayon (jamais un article nommé au hasard).
  if (!l.length && fam) l = F.filter((f) => f.autre && f.famille === fam && genreVa(genre, f.genre) >= 0).map((f) => ({ f, n: 0.1 }));
  const cands = l.slice(0, CANDIDATS_MAX).map((x) => rend(x.f));
  if (sa) return { etat: 'memoire', choix: rend(sa), candidats: cands.filter((c) => c.id !== sa.id), genre, famille: fam };
  if (!cands.length) return { etat: 'rien', choix: null, candidats: [], genre, famille: fam };
  const sur = l.length === 1 || l[0].n - l[1].n >= 2;
  return { etat: sur && l[0].n >= 9 && !l[0].trop && (!l[0].f.genre || genre) ? 'proche' : 'question', choix: cands[0], candidats: cands.slice(1), genre, famille: fam };
}

// ── SA RÉPONSE, PAR CATÉGORIE eBAY : { v:1, cat: { [id eBay]: { id, chemin, at } } } ─
export const lireChoixVinted = (brut, categorieId) => { const c = brut && typeof brut === 'object' && brut.cat && typeof brut.cat === 'object' ? brut.cat[str(categorieId)] : null; return c && ID.test(str(c.id)) ? { id: str(c.id), chemin: str(c.chemin) } : null; };
export function retenirChoixVinted(brut, categorieId, choix, maintenant = Date.now()) {
  const cat = { ...((brut && typeof brut === 'object' && brut.cat) || {}) };
  if (ID.test(str(categorieId)) && choix && ID.test(str(choix.id))) cat[str(categorieId)] = { id: str(choix.id), chemin: str(choix.chemin).slice(0, 300), at: maintenant };
  return { v: 1, cat };
}
