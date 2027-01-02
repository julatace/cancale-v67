// ════════════════════════════════════════════════════════════════════════════
//  LA CATÉGORIE SE CHOISIT SEULE, JUSQU'À LA FEUILLE (2 janv. 2027, lot v26-categorie-ia)
//  Julien : « Ça me demande de trouver la catégorie. Donc ce n'est pas à moi de faire ça. […] c'est à l'intelligence
//  artificielle de tout faire. » La DERNIÈRE marche, après l'IA (en ligne, puis celle de Chrome) : une règle qui rend TOUJOURS
//  une catégorie finale de la liste RÉELLE de Vinted, marquée « à vérifier » dès qu'elle n'est pas certaine.
//   · jamais un identifiant hors de la liste reçue ; liste pas lue (null ou vide) ⇒ null : « pas su », à l'appelant de la relire ;
//   · `exclues` : les catégories que Vinted vient de refuser (jamais reproposées) ;
//   · dans l'ordre : l'identifiant ou le chemin connus (sûr) · le chemin dit par l'IA, s'il ne désigne qu'une feuille · les mots
//     (titre, modèle, marque, description) · SES annonces aux mêmes mots, puis à la même marque · sa catégorie la plus fréquente ·
//     la feuille « Autres » du rayon. Aucun mot, aucune marque, aucun passé ⇒ null (rien sur quoi s'appuyer).
//  Le prix n'est jamais lu ici. SON choix n'est jamais repassé ici (`reparerFiche`). Module PUR, recopié dans l'extension
//  (scripts/recopier-gardes-extension.cjs) ; scripts/audit-categorie-seule.cjs l'EXÉCUTE sur les 2 519 feuilles publiques.
// ════════════════════════════════════════════════════════════════════════════
import { categorieVersArbre } from './categorieIA.js';

const str = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const plat = (s) => str(s).replace(/›/g, '>').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s*>\s*/g, ' > ');
const VIDES = new Set('les des une pour avec sans par sur dans aux est son ses mes tes nos vos leur cette ces tres bon bonne bien etat neuf neuve neuves porte portee jamais peu excellent parfait taille pointure couleur prix envoi rapide vend vends vente lot vintage original originale authentique the and for with autre autres divers diverse noir noire blanc blanche bleu rouge vert gris rose beige marron jaune black white blue red green homme hommes femme femmes enfant enfants fille filles garcon garcons bebe men women mens womens kids vinted article'.split(' '));
const racine = (m) => (m.length > 3 && /[sx]$/.test(m) ? m.slice(0, -1) : m);
const mots = (t) => [...new Set(plat(t).replace(/\bt[\s-]?shirts?\b/g, 'tshirt').replace(/\btee[\s-]?shirts?\b/g, 'tshirt').split(/[^a-z0-9]+/).filter((m) => m.length >= 3 && !VIDES.has(m) && !/^\d+$/.test(m)).map(racine))];
const chaussure = (c) => /> (chaussures|baskets)\b/.test(c);

// Ce que les vendeurs écrivent ⇒ la feuille de Vinted (motif sur le chemin). Une marque seule pèse peu : Nike fait aussi des sweats.
// Jamais de lookbehind `(?<!…)` : Safari < 16.4 refuse de lire tout le fichier (audit-safari).
const DITS = [
  [/\b(survetements?|tracksuits?|tech fleece|ensemble jogging)\b/, /survetements?$|sport.* > ensembles?$/, 12],
  [/\b(joggings?|joggers?|bas de survet\w*|sweatpants)\b/, /> jogging$|vetements de sport > pantalons & leggings$|> pantalons de jogging$/, 11],
  [/\b(hoodies?|sweats? (a )?capuches?|zip hoodie|pulls? (a )?capuches?)\b/, /> pulls et pulls a capuche$|> sweats & sweats a capuche$|> sweats? .*capuche$|sweats a capuche$/, 12],
  [/\b(sweats?|sweatshirts?|crewnecks?)\b/, /> sweats$|> sweats & sweats a capuche$|> sweat-?shirts?/, 9],
  [/\b(pulls?|pullovers?|sweaters?|knits?|mailles?)\b/, /> pulls ras de cou$|> pulls d'hiver$|> pulls?$/, 8],
  [/\b(maillots? de bain|bikinis?|swim\w*)\b/, /maillots? de bain/, 14],
  [/\b(maillots?|jerseys?)\b/, /vetements de sport[^>]* > maillots$/, 14],
  [/\b(t-?\s?shirts?|tee-?\s?shirts?|tees?)\b/, /> t-shirts$|> autres t-shirts$|> t-shirts imprimes$/, 10],
  [/\bpolos?\b/, /> polos$|> polos?\b/, 11],
  [/\bchemises?\b|^(?!.*\b(?:t|tee)[- ]?shirts? (?:oxford|flanelle)).*\bshirts? (?:oxford|flanelle)\b/, /> chemises$|> autres chemises$|> chemises unies$/, 9],
  [/\b(doudounes?|puffers?|nuptse|down jackets?)\b/, /> doudounes$/, 13],
  [/\b(parkas?)\b/, /> parkas$/, 13], [/\b(trenchs?|trench-?coats?)\b/, /> trenchs$/, 13],
  [/\b(coupe-?vents?|windbreakers?|k-?way)\b/, /> vestes coupe-vent$/, 12], [/\b(polaires?|fleeces?)\b/, /> vestes polaires$/, 11],
  [/\b(perfectos?|blousons? (en )?cuir)\b/, /> perfectos et blousons/, 13], [/\b(bombers?|aviateurs?)\b/, /> blousons aviateur$/, 12], [/\b(teddys?|varsity)\b/, /> blousons teddy$/, 12],
  [/\b(vestes?|blousons?|jackets?) (en )?(jeans?|denim)\b/, /> vestes en jean$/, 20], [/\brobes? longues?\b/, /> robes longues$/, 10],
  [/\b(vestes?|jackets?|blousons?)\b/, /manteaux et vestes > vestes > (vestes coupe-vent|vestes militaires|vestes chemises)/, 6],
  [/\b(manteaux?|coats?|pardessus)\b/, /> pardessus et manteaux longs$/, 9],
  [/\b(jeans?|denim|levi'?s 5\d\d|501)\b/, /> jeans droits$|> jeans coupe droite$|> jeans$/, 9],
  [/\b(pantalons?|chinos?|cargos?|trousers|pants)\b/, /> autres pantalons$|> chinos$/, 8],
  [/\bleggings?\b/, /> leggings$/, 12], [/\b(shorts?|bermudas?)\b/, /vetements > shorts > autres shorts$/, 9],
  [/\b(robes?|dress)\b/, /> robes > autres robes$|> robes casual$/, 7], [/\b(jupes?|skirts?)\b/, /> jupes$/, 9],
  [/\b(casquettes?|caps?|snapbacks?|59fifty|new era)\b/, /> casquettes$/, 13], [/\b(bonnets?|beanies?)\b/, /> bonnets$/, 13], [/\b(bobs?|bucket)\b/, /> (bobs|chapeaux)$/, 11],
  [/\b(sacoches?|bandouli\w+|crossbody|messenger)\b/, /> sacs a bandouliere$|> sacoches/, 11], [/\b(sacs? a dos|backpacks?|cartables?|eastpak)\b/, /> sacs a dos$/, 14], [/\b(sacs? a main|handbags?|speedy|neverfull)\b/, /> sacs a main$/, 14], [/\b(sacs? bananes?)\b/, /> sacs banane$/, 14],
  [/\bsacs?\b/, /femmes > sacs > sacs a main$|sacs et sacoches/, 6], [/\b(porte-?feuilles?|wallets?|porte-?cartes?)\b/, /> porte-?feuilles?|> porte-monnaie$/, 13], [/\bceintures?\b/, /> ceintures$/, 13],
  [/\b(montres?|watch|g-?shock|casio|seiko)\b/, /> montres$/, 11], [/\b(lunettes?( de soleil)?|sunglasses|ray-?ban)\b/, /> lunettes de soleil$/, 11], [/\bchaussettes?\b/, /> chaussettes$/, 11],
  [/\b(escarpins?|talons?|heels)\b/, /> chaussures a talons$/, 12], [/\b(mocassins?|loafers?)\b/, /> mocassins/, 13], [/\b(claquettes?|tongs?|slides?|yeezy slide|adilette)\b/, /> claquettes/, 14], [/\b(sandales?|birkenstock)\b/, /> sandales$/, 12], [/\b(crocs?|sabots?|mules?|boston)\b/, /> mules et sabots$/, 13], [/\b(chaussons?|pantoufles?)\b/, /> chaussons et pantoufles$/, 13],
  [/\b(bottines?|boots?|dr\.? martens|timberland)\b/, /> bottines( chelsea.*| a lacets)?$/, 11], [/\bbottes?\b/, /> bottes hautes$|> bottes mi-hautes$/, 9], [/\b(derby|derbies|richelieus?|oxfords?)\b/, /> chaussures (habillees|a lacets)$/, 12],
  [/\b(crampons?|mercurial|predator|phantom gt|tiempo)\b/, /> chaussures de foot$/, 14],
  [/\b(baskets?|sneakers?|tennis|runners?|trainers)\b/, /> baskets( > baskets a lacets)?$/, 11],
  [/\b(dunks?|jordans? ?\d*|air ?force|af1|air ?max|blazer mid|vapormax|cortez|p-?6000|vomero|tn|requin|sambas?|gazelles?|campus|stan ?smith|superstars?|spezial|ultra ?boost|yeezys?|forum (low|mid)|ozweego|nmd|new balance|nb ?\d{3,4}|xt-?6|speedcross|gel-\w+|kayano|old ?skool|chuck|all ?star|sk8|veja|autry|hoka|on cloud\w*|onitsuka|tiger|990|2002r|1906r?|550|9060|530|shox|huarache|foam runner|triple s|slip-?on)\b/, /> baskets( > baskets a lacets)?$/, 9],
  [/\b(coques?|housses?|etuis?) .*(iphone|samsung|galaxy|telephone)/, /> (coques|etuis|housses)[^>]*$/, 24], [/\b(casques?(?! (gaming|moto|velo|ski|de))|ecouteurs?|airpods?|headphones?)\b/, /> casques audio et ecouteurs$/, 13], [/\bpoussettes?\b/, /> poussettes?\b/, 13], [/\b(foulards?|echarpes?|carre hermes|scarf)\b/, /accessoires > (foulards|echarpes)/, 12],
  [/\b(iphones?|smartphones?|galaxy s\d+|pixel \d|xiaomi|redmi)\b/, /> (smartphones|telephones portables|telephones mobiles)$|telephones portables et .* > telephones/, 13],
  [/\b(ps[345]|playstation|xbox|switch|nintendo|game ?boy|consoles?)\b/, /> consoles/, 9], [/\b(jeux? (ps\d|switch|xbox|videos?)|jeux?)\b/, /jeux video et consoles > jeux/, 7],
  [/\b(pokemon|yu-?gi-?oh|cartes? (a )?(jouer|collection\w*))\b/, /cartes a collectionner > (cartes a l'unite|cartes)/, 11], [/\b(romans?|livres?|tomes?|mangas?|bd|bandes? dessinees?)\b/, /livres et medias > livres > (litterature|fiction|romans|autres)/, 9], [/\b(parfums?|eau de (toilette|parfum))\b/, /> parfums?$/, 13], [/\blego\b/, /jeux de construction|> lego/, 12],
  [/\b(nike|adidas|puma|reebok|asics|saucony|salomon|converse|vans|diadora|mizuno|le coq sportif|fila|jordan)\b/, /> baskets( > baskets a lacets)?$/, 2.5],
];
// Ce qu'un rayon ajoute et que l'article n'a pas dit (un manteau n'est pas un manteau de chien).
const CONTEXTES = [/\b(animaux|chiens?|chats?)\b/, /\b(maternite|grossesse|allaitement)\b/, /\b(deguisements?|costumes et tenues particulieres|vetements specialises)\b/, /\b(pieces|entretien|coques?|etuis?|housses?|supports?|chargeurs?)\b/, /\b(outils?|bricolage|quincaillerie|fabrication|loisirs creatifs)\b/, /\b(accessoires de jeux|rangements?)\b/, /\b(poupees?|figurines?)\b/, /\bconnectee?s?\b/, /\b(equitation|ski|snowboard|moto|cyclisme|danse|golf|escalade|patins?|basketball|handball|rugby|hockey)\b/, /\bsoins?\b/];
const GENRES = [['femme', /\b(femmes?|women'?s?|wmns|dames?|feminin|ladies)\b/, /^femmes\b/], ['homme', /\b(hommes?|men'?s?|masculin)\b/, /^hommes\b/],
  ['fille', /\b(filles?|girls?)\b/, /> vetements pour filles/], ['garcon', /\b(garcons?|boys?)\b/, /> vetements pour garcons/], ['enfant', /\b(enfants?|kids?|junior|bebes?|baby|toddler|ps\b|gs\b)\b/, /^enfants\b/]];
const PETITS = ['fille', 'garcon', 'enfant'];
const genreTexte = (t) => { const l = GENRES.filter(([, re]) => re.test(t)).map(([g]) => g); const f = l.filter((g) => g !== 'enfant'); return f.length === 1 ? f[0] : l.length === 1 ? l[0] : ''; };
const genreChemin = (c) => { for (const g of ['fille', 'garcon', 'femme', 'homme', 'enfant']) if (GENRES.find((x) => x[0] === g)[2].test(c)) return g; return ''; };
const genreVa = (voulu, f) => (!voulu || !f ? 0 : voulu === f ? 4 : PETITS.includes(voulu) && PETITS.includes(f) ? (voulu === 'enfant' || f === 'enfant' ? 3 : -8) : -14);

const prets = new WeakMap();
// Les feuilles reçues ([{ id, chemin }] dans l'app, [[id, chemin]] dans l'extension), prêtes à comparer.
function preparer(source) {
  if (!Array.isArray(source)) return [];
  let p = prets.get(source); if (p) return p;
  p = source.map((f) => (Array.isArray(f) ? { id: str(f[0]), chemin: str(f[1]) } : { id: str(f && f.id), chemin: str(f && f.chemin) })).filter((f) => /^\d{1,9}$/.test(f.id) && f.chemin).map((f) => {
    const c = plat(f.chemin), niv = c.split(' > '), fin = niv[niv.length - 1];
    return { id: f.id, chemin: f.chemin, c, fin: mots(fin), tout: new Set(mots(niv.slice(1, -1).join(' '))), genre: genreChemin(c), autre: /^autres?\b/.test(fin), hors: CONTEXTES.map((re) => re.test(c)), prof: niv.length };
  });
  prets.set(source, p); return p;
}
const communs = (a, b) => a.reduce((n, m) => n + (b.has(m) ? 1 : 0), 0);
const rend = (f, par, sur = false) => ({ id: f.id, chemin: f.chemin, sur, par });

// `max` : rendre les `max` meilleures (la courte liste montrée à l'IA) au lieu d'une seule.
export function choisirCategorieSeule({ feuilles, article = {}, passe = [], exclues = [], max = 0 } = {}) {
  const non = new Set((exclues || []).map(str));
  const F = preparer(feuilles).filter((f) => !non.has(f.id));
  if (!F.length) return null;
  const a = article && typeof article === 'object' ? article : {};
  const parId = new Map(F.map((f) => [f.id, f]));
  // 1. Connue : l'identifiant, ou le chemin exact.
  const idv = str(a.catalogId); if (parId.has(idv)) return rend(parId.get(idv), 'connue', true);
  const dit = plat(a.categorie), exact = dit ? F.find((f) => f.c === dit) : null;
  if (exact) return rend(exact, 'connue', true);
  // 2. Le chemin dit (par l'IA, par un autre site) s'il ne désigne qu'UNE feuille.
  const pr = dit ? categorieVersArbre(F, a.categorie) : null;
  if (pr && parId.has(pr.id)) return rend(parId.get(pr.id), 'dite');
  // 3. Les mots.
  const titre = plat([a.titre, a.modele].map(str).join(' ')), marque = plat(a.marque), desc = plat(str(a.description).slice(0, 600));
  const tete = `${titre} ${marque} ${dit}`.trim(), tout = `${tete} ${desc}`;
  const connus = (Array.isArray(passe) ? passe : []).map((x) => { const f = x && (parId.get(str(x.catalogId)) || (x.categorie ? F.find((y) => y.c === plat(x.categorie)) : null)); return f ? { f, m: mots([x.titre, x.modele].map(str).join(' ')), marque: plat(x.marque) } : null; }).filter(Boolean);
  if (!tete.trim() && !desc && !connus.length) return null;
  const mT = new Set(mots(titre)), mD = new Set(mots(dit)), mX = new Set(mots(desc));
  const nT = Number((str(a.taille).match(/\d{2}(?:[.,]\d)?/) || [''])[0].replace(',', '.')) || 0;
  let genre = genreTexte(tete) || genreTexte(desc);
  const regles = DITS.map(([re, va, n]) => (re.test(titre) || re.test(dit) ? [va, n] : re.test(marque) ? [va, Math.min(n, 9)] : re.test(desc) ? [va, n * 0.3] : null)).filter(Boolean);
  const absents = CONTEXTES.map((re) => !re.test(tout));
  // SES annonces : mêmes mots (au moins les deux tiers de ceux de l'article), même marque, puis l'habitude.
  const bonus = new Map(), plus = (f, n) => bonus.set(f.id, Math.max(bonus.get(f.id) || 0, n)); const foisM = new Map(), fois = new Map();
  for (const x of connus) {
    fois.set(x.f.id, (fois.get(x.f.id) || 0) + 1);
    if (marque && x.marque === marque) foisM.set(x.f.id, (foisM.get(x.f.id) || 0) + 1);
    const n = communs([...mT], new Set(x.m)); if (n >= 2 && n / mT.size >= 0.66) plus(x.f, 9 + 5 * (n / mT.size)); else if (n >= 2) plus(x.f, 3);
  }
  const tete1 = (m) => [...m.entries()].sort((p, q) => q[1] - p[1])[0] || null;
  const hM = tete1(foisM), h = tete1(fois);
  if (hM) bonus.set(hM[0], (bonus.get(hM[0]) || 0) + 1.5);
  if (!genre && h) { const par = {}; for (const [id, n] of fois) { const g = parId.get(id).genre; if (g) par[g] = (par[g] || 0) + n; } const g = Object.entries(par).sort((p, q) => q[1] - p[1])[0]; if (g && g[1] / connus.length > 0.6) genre = '~' + g[0]; }
  const doux = genre.startsWith('~') || !genre, gv = genre.replace('~', '') || 'homme';
  let best = null; const notes = [];
  for (const f of F) {
    let n = bonus.get(f.id) || 0;
    for (const [va, v] of regles) if (va.test(f.c)) n += v;
    const c1 = communs(f.fin, mT), c2 = communs(f.fin, mD), c3 = communs(f.fin, mX);
    if (c1) n += 4 * c1 + (c1 === f.fin.length ? 2 : 0) - Math.min(2, f.fin.length - c1);
    n += 5 * c2 + Math.min(1.5, c3 * 0.5);
    if (!n) continue;
    n += Math.min(3, communs([...f.tout], mT)) + Math.min(6, communs([...f.tout], mD) * 2);
    n += doux ? genreVa(gv, f.genre) * 0.35 : genreVa(gv, f.genre);
    if (nT && chaussure(f.c)) { if (nT < 35) n += PETITS.includes(f.genre) ? 9 : -4; else if (PETITS.includes(f.genre)) n -= 6; if (doux && nT < 39 && nT >= 35 && f.genre === 'femme') n += 2; }
    f.hors.forEach((o, i) => { if (o && absents[i]) n -= 6; });
    if (/^sport\b/.test(f.c) && !/\bsports?\b/.test(tout)) n -= 3;
    if (f.autre) n -= 0.5;
    n -= f.prof * 0.05;
    if (max && n > 0) notes.push({ f, n });
    if (!best || n > best.n) best = { f, n };
  }
  if (max) return notes.sort((p, q) => q.n - p.n || p.f.chemin.localeCompare(q.f.chemin, 'fr')).slice(0, max).map((x) => ({ id: x.f.id, chemin: x.f.chemin }));
  if (best && best.n >= 3) return rend(best.f, (bonus.get(best.f.id) || 0) >= 9 ? 'pareille' : 'mots');
  // 4. Rien de lisible : la même marque, son habitude, puis « Autres » du rayon.
  if (hM) return rend(parId.get(hM[0]), 'marque');
  if (best) return rend(best.f, 'mots');
  if (h) return rend(parId.get(h[0]), 'habitude');
  const reste = F.filter((f) => f.autre && genreVa(gv, f.genre) > 0).sort((p, q) => p.prof - q.prof)[0] || F.find((f) => f.autre) || F[0];
  return rend(reste, 'rayon');
}

// L'IA D'ABORD, quand elle est permise (l'appelant passe par la porte de l'offre) : UNE question, la courte liste des meilleures
// feuilles (identifiants RÉELS), une réponse contrainte et revérifiée. Hors liste, vide, illisible ⇒ null : la règle décide.
export const CANDIDATES_IA = 40;
export function demandeIACategorie({ feuilles, article = {}, passe = [], exclues = [] } = {}) {
  const l = choisirCategorieSeule({ feuilles, article, passe, exclues, max: CANDIDATES_IA });
  if (!Array.isArray(l) || l.length < 2) return null;   // connue, ou rien à départager
  const a = article || {}, ligne = (n, v, k = 200) => (str(v) ? `${n} : ${str(v).slice(0, k)}\n` : '');
  return { candidates: l, consigne: 'Tu ranges un article d’occasion dans le catalogue de Vinted. Tu choisis UNIQUEMENT un identifiant de la liste, celui de la catégorie qui correspond le mieux ; aucune ne va : une chaîne vide.',
    texte: ligne('Titre', a.titre) + ligne('Marque', a.marque) + ligne('Modèle', a.modele) + ligne('Taille', a.taille, 40) + ligne('Catégorie dite', a.categorie) + ligne('Description', a.description, 600) + 'Catégories (identifiant = chemin) :\n' + l.map((x) => `${x.id} = ${x.chemin}`).join('\n'),
    schema: { type: 'object', properties: { choix: { type: 'string', enum: [...l.map((x) => x.id), ''] } }, required: ['choix'] } };
}
export function reponseIACategorie(brut, demande) {
  let o = brut; if (typeof brut === 'string') { const i = brut.indexOf('{'), j = brut.lastIndexOf('}'); try { o = i >= 0 && j > i ? JSON.parse(brut.slice(i, j + 1)) : null; } catch (_) { o = null; } }
  const f = o && typeof o === 'object' && demande ? demande.candidates.find((x) => x.id === str(o.choix)) : null;
  return f ? { id: f.id, chemin: f.chemin, sur: false, par: 'ia' } : null;
}

// SES articles passés dont la catégorie est sûre (une proposition de VRM pas vérifiée n'apprend rien).
export function passeDesFiches(fiches, sauf = '') {
  return Object.values(fiches || {}).filter((f) => f && f.id !== sauf && str(f.categorie) && !(f.remplisVRM && f.remplisVRM.categorie)).slice(-400)
    .map((f) => ({ titre: f.titre, modele: f.modele, marque: f.marque, categorie: f.categorie, catalogId: f.catalogId }));
}

// UNE FICHE dont la catégorie manque, ou n'est pas dans la liste de Vinted ⇒ le champ à poser (+ « à vérifier »), ou null (rien à
// faire, ou liste pas lue). Une catégorie qui EST dans la liste ne bouge jamais, la sienne comme celle de VRM.
export function reparerFiche({ fiche, feuilles, passe = [], exclues = [] } = {}) {
  const f = fiche && typeof fiche === 'object' ? fiche : null; const F = preparer(feuilles);
  if (!f || !F.length) return null;
  const c = plat(f.categorie), ok = c ? F.find((x) => x.c === c) : null;
  if (ok && !(exclues || []).map(str).includes(ok.id)) return null;
  const r = choisirCategorieSeule({ feuilles, article: { ...f, catalogId: '' }, passe, exclues });
  if (!r) return null;
  return { categorie: r.chemin, catalogId: r.id, remplisVRM: { ...(f.remplisVRM && typeof f.remplisVRM === 'object' ? f.remplisVRM : {}), categorie: 'verifier' }, par: r.par };
}

// UNE QUESTION de catégorie posée par l'extension (`questionRepub` : options [[id, chemin]]) ⇒ la réponse de VRM, toujours une des options.
// `arbre` : les vraies feuilles si elles sont lues — le chemin complet d'une option se lit là.
export function repondreCategorie({ question, article, passe = [], arbre = null } = {}) {
  const q = question && typeof question === 'object' ? question : null;
  if (!q || q.champ !== 'catalog_id' || !Array.isArray(q.options) || !q.options.length) return null;
  const noms = new Map(preparer(arbre).map((f) => [f.id, f.chemin]));
  const options = q.options.filter(Array.isArray).map(([id, t]) => ({ id: str(id), chemin: noms.get(str(id)) || str(t) }));
  const r = choisirCategorieSeule({ feuilles: options, article, passe });
  return r ? { v: r.id, t: r.chemin, par: r.par } : null;
}
