// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// L'ANNONCE VINTED COMPLÈTE, DEPUIS LES PHOTOS (22 déc., annonce-complete — Julien : « je veux que tu fasses description, titre,
// absolument tout. Tout doit être absolument parfait, doit correspondre parfaitement à une annonce Vinted »).
//
// Module PUR (aucun rendu, aucune lecture) : « Nouvel article » (src/enAttente/EnAttente.jsx) et « Publier en série »
// (src/serie/analyse.js) l'appellent ; scripts/bancs/annonce-complete.cjs l'EXÉCUTE sur 10 jeux de photos fictives.
//
//   · LES VALEURS : marque, état, couleur(s), matière, catégorie n'existent que DANS le catalogue de Vinted — celui que
//     l'extension a capté (marques, couleurs, champs de LA catégorie, arbre) quand il est là, sinon celui qui est enregistré dans
//     le dépôt (états de Vinted `ETATS_DEPOT`, couleurs de Vinted `COULEUR_VERS_LBC`, matières `MATIERES_FICHE`, catégories vues
//     `TABLE_VINTED`, marques relevées `listes.js`). Une proposition hors catalogue est RETIRÉE (`dansCatalogue`), jamais forcée.
//   · LE TITRE (`titreVinted`) : marque + modèle + type (la feuille de la catégorie) + taille + couleur, moins de 60 caractères,
//     sans majuscules criardes, sans emoji, sans hashtag ; trop long ⇒ « T42 », puis sans couleur, puis sans type.
//   · LA DESCRIPTION (`descriptionVinted`) : courte, structurée, en français naturel — SEULEMENT ce que disent les champs (type,
//     marque, modèle, couleur, taille, état, défauts visibles s'ils sont NOMMÉS, matière, mesures si connues), puis un conseil
//     d'envoi sans promesse. Aucune authenticité, aucun « sans défaut », aucun délai, aucun prix, aucun hashtag.
//   · L'IA DU NAVIGATEUR (src/iaNavigateur.js, sur l'appareil, aucune clé — §2.9) peut RÉÉCRIRE la description à partir des
//     mêmes champs (`ecrireDescriptionIA`) ; sa sortie n'est gardée que si `problemesDescription` n'y trouve RIEN qui ne soit
//     dans les champs (nombre, marque, couleur, matière, état, défaut, promesse) — sinon le modèle par règles.
//   · RIEN N'ÉCRASE CE QU'IL A TAPÉ (`proposerAnnonce` : un champ saisi n'est jamais proposé ni réécrit).
//   · LE PRIX reste le sien : au plus une FOURCHETTE « vu sur VRM » (`fourchetteVue`), tirée de SES articles VENDUS (prouvés
//     par identité) de la même marque et du même modèle, au moins deux ; jamais posée seule.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { direTemoin } from '../iaNavigateur.js';
import { etatTolerant } from './etatTolerant.js';
import { filtrerDefauts } from './defauts.js';
import { tr } from '../i18n/index.js';
import { ETATS_DEPOT } from '../depot/regles.js';
import { COULEUR_VERS_LBC, TABLE_VINTED } from '../correspondances.js';
import { LBC_MARQUES_CHAUSSURES, VC_MARQUES_RELEVEES } from './listes.js';

export const TITRE_MAX = 59;                 // « moins de 60 caractères »
export const DESCRIPTION_MAX = 700;
export const MATIERES_VINTED = Object.freeze(['Cuir', 'Daim', 'Toile', 'Synthétique', 'Mesh', 'Nubuck', 'Caoutchouc', 'Coton', 'Laine', 'Polyester']);
export const COULEURS_VINTED = Object.freeze(Object.keys(COULEUR_VERS_LBC));
export const ETATS_VINTED = ETATS_DEPOT;
export const CATEGORIES_DEPOT = Object.freeze(Object.values(TABLE_VINTED).map((x) => x.chemin));
const MARQUES_DEPOT = Object.freeze([...new Set([...LBC_MARQUES_CHAUSSURES, ...VC_MARQUES_RELEVEES.presentes].filter((m) => m && !/^(autre|divers|diverse|collection|banned)$/i.test(m)))]);

const s = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
export const norm = (v) => s(v).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'");
const echapper = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const EMOJI = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/u;
const EMOJIS = /[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B00}-\u{2BFF}\u{FE0F}\u{200D}]/gu;

// ── LE CATALOGUE ─────────────────────────────────────────────────────────────────────────────────────────────────────
// `ctx` : ce que l'extension a capté — { marques: {id: nom}, couleurs: {id: nom}, champs: [{ code, options: [{ t }] }], feuilles: [chemin] }.
// Chaque liste absente ⇒ celle du dépôt. Rend la liste des valeurs EXACTES de ce champ.
const optionsChamp = (ctx, codes) => { const c = (ctx && Array.isArray(ctx.champs) ? ctx.champs : []).find((x) => x && codes.includes(x.code) && Array.isArray(x.options) && x.options.length); return c ? c.options.map((o) => s(o && o.t)).filter(Boolean) : null; };
const valeursObjet = (o) => (o && typeof o === 'object' ? Object.values(o).map(s).filter(Boolean) : []);
export function catalogue(champ, ctx = null) {
  if (champ === 'etat') return optionsChamp(ctx, ['status', 'condition']) || ETATS_VINTED.slice();
  if (champ === 'couleur') return optionsChamp(ctx, ['color']) || (valeursObjet(ctx && ctx.couleurs).length ? valeursObjet(ctx.couleurs) : COULEURS_VINTED.slice());
  if (champ === 'matiere') return optionsChamp(ctx, ['material']) || MATIERES_VINTED.slice();
  // La liste de Vinted captée n'est JAMAIS complète (elle grandit) : elle s'ajoute aux marques relevées du dépôt.
  if (champ === 'marque') return [...new Set([...valeursObjet(ctx && ctx.marques), ...MARQUES_DEPOT])];
  if (champ === 'categorie') return Array.isArray(ctx && ctx.feuilles) && ctx.feuilles.length ? ctx.feuilles.map(s) : CATEGORIES_DEPOT.slice();
  if (champ === 'taille') return optionsChamp(ctx, ['size']);
  return null;
}
// Une pointure (15 à 55, demi comprise) ou une taille de lettres : ce qu'une grille de Vinted peut porter.
const TAILLE_LIBRE = /^(?:(?:[1-4]\d|5[0-5]|1[5-9])(?:[,.]5)?|XXS|XS|S|M|L|XL|XXL|XXXL|\d?XL|Taille unique)$/i;
// La valeur EXACTE du catalogue, ou '' (hors catalogue ⇒ retirée).
export function dansCatalogue(champ, valeur, ctx = null) {
  const v = s(valeur);
  if (!v) return '';
  if (champ === 'taille') {
    const l = catalogue('taille', ctx);
    if (l) return l.find((x) => norm(x) === norm(v)) || '';
    return TAILLE_LIBRE.test(v) ? v.replace('.', ',') : '';
  }
  const l = catalogue(champ, ctx);
  if (!l) return v;
  if (champ === 'categorie') { const n = norm(v).replace(/\s*[>›]\s*/g, ' > '); return l.find((x) => norm(x).replace(/\s*[>›]\s*/g, ' > ') === n) || ''; }
  return l.find((x) => norm(x) === norm(v)) || '';
}

// ── LE TYPE : la feuille de la catégorie, dite comme un vendeur la dit (« Hommes > Chaussures > Baskets » ⇒ « baskets ») ──
const PLURIEL_GARDE = /^(baskets|bottes|bottines|mocassins|sandales|escarpins|chaussures|lunettes|jeans|leggings|claquettes|tongs|derbies|boots)\b/i;
export function typeDe(categorie) {
  const noms = s(categorie).split(/\s*[>›]\s*/).filter(Boolean);
  if (!noms.length) return '';
  let f = noms[noms.length - 1];
  if (/^autres?\b/i.test(f)) return '';
  const chaussures = noms.some((x) => /chaussures/i.test(x));
  if (!(chaussures || PLURIEL_GARDE.test(f))) {
    // « T-shirts » ⇒ « T-shirt », « Sacs à main » ⇒ « Sac à main », « Robes longues » ⇒ « Robe longue » (jusqu'à « à », « de », « et »).
    const m = f.split(' '); for (let i = 0; i < m.length; i++) { if (/^et$/i.test(m[i])) continue; if (/^(à|a|de|du|des|en|pour)$/i.test(m[i])) break; m[i] = m[i].replace(/^(.+?[^s])s$/i, '$1').replace(/^(.+?)x$/i, (z, b) => (/eau$|eu$/i.test(b) ? b : z)); } f = m.join(' ');
  } else if (/^jeans\s/i.test(f)) f = 'jean ' + f.slice(6).replace(/s(?=\s|$)/g, '');   // « Jeans droits » ⇒ « jean droit »
  return f.charAt(0).toLowerCase() + f.slice(1);
}

// ── LE TITRE ─────────────────────────────────────────────────────────────────────────────────────────────────────────
// Les majuscules criardes rendues calmes : un mot de 4 lettres ou plus tout en capitales ⇒ « Capitale », sauf s'il est écrit
// ainsi par le catalogue (la marque « ASOS », « DKNY »).
function calmer(t, garder = []) {
  const g = new Set(garder.flatMap((x) => s(x).split(' ')).filter(Boolean));
  return t.split(' ').map((w) => (w.length >= 4 && /^[A-ZÀ-Ý0-9'’-]+$/.test(w) && /[A-ZÀ-Ý]{4}/.test(w) && !g.has(w) ? w.charAt(0) + w.slice(1).toLowerCase() : w)).join(' ');
}
const sansEmoji = (t) => t.replace(EMOJIS, '').replace(/#\S+/g, '').replace(/[!]{2,}/g, '!').replace(/\s+/g, ' ').trim();
const contient = (texte, mot) => mot && new RegExp('(^|[^a-z0-9])' + echapper(norm(mot)) + '($|[^a-z0-9])').test(norm(texte));
// (1er janv. 2027) « Sans marque » est une VALEUR du formulaire de Vinted, pas un nom : jamais dans le titre, la description ni les mots-clés.
export const SANS_MARQUE = 'Sans marque';
export const nomMarque = (m) => (norm(m) === 'sans marque' ? '' : s(m));
export function modeleSansMarque(marque, modele) {
  const m = s(modele), b = s(marque);
  if (b && norm(m).startsWith(norm(b) + ' ')) return m.slice(b.length).trim();
  if (b && norm(m) === norm(b)) return '';
  return m;
}
// (1er janv. 2027) UN LIVRE se vend par SON titre (le champ « Modèle », dit « Titre du livre ») : sans lui, rien n'est écrit et « le titre »
// est demandé — jamais « Littérature et fiction bleu ». Sa couleur n'est pas dans son titre.
export const estLivre = (categorie) => s(categorie).split(/\s*[>›]\s*/).some((x) => /^(livres|books|libros|libri|bücher)\b/i.test(x));
// v : { marque, modele, categorie, taille, couleur }. Rend le titre (≤ TITRE_MAX) ou ''.
export function titreVinted(v) {
  const x = v || {};
  const marque = nomMarque(x.marque), modele = modeleSansMarque(marque, x.modele);
  let type = typeDe(x.categorie);
  if (type && (contient(modele, type) || contient(modele, type.replace(/s$/, '')))) type = '';
  const taille = s(x.taille), couleur = s(x.couleur);
  const livre = estLivre(x.categorie);
  if (livre && !modele) return '';
  if (livre) type = '';   // un livre porte SON titre, rien d'accroché derrière
  if (!marque && !modele && !type) return '';
  const tLong = taille ? tr('av.titre.taille', { t: taille }) : '', tCourt = taille ? tr('av.titre.tailleCourt', { t: taille }) : '';
  const coul = couleur && !livre && !contient(modele, couleur) ? couleur.toLowerCase() : '';
  const essais = [[type, tLong, coul], [type, tCourt, coul], [type, tCourt, ''], ['', tCourt, ''], ['', '', '']];
  for (const [ty, ta, co] of essais) {
    const t = calmer(sansEmoji([marque, modele, ty, ta, co].filter(Boolean).join(' ')), [marque]);
    if (t && t.length <= TITRE_MAX) return t.charAt(0).toUpperCase() + t.slice(1);
  }
  // Le modèle seul trop long : coupé au dernier mot qui tient.
  const base = calmer(sansEmoji([marque, modele].filter(Boolean).join(' ')), [marque]);
  const mots = base.split(' '); let t = '';
  for (const w of mots) { if ((t ? t + ' ' + w : w).length > TITRE_MAX) break; t = t ? t + ' ' + w : w; }
  return t;
}
// Ce qui ne va pas dans un titre (vide = conforme) : 'vide' · 'long' · 'emoji' · 'criard' · 'hashtag' · 'repete' · 'ponctuation'.
export function problemesTitre(t, { garder = [] } = {}) {
  const x = s(t); const out = [];
  if (!x) return ['vide'];
  if (x.length >= 60) out.push('long');
  if (EMOJI.test(x)) out.push('emoji');
  if (/#\S/.test(x)) out.push('hashtag');
  if (/[!?]{2,}|\.{4,}|[★☆✔✅🔥]/u.test(x)) out.push('ponctuation');
  const g = new Set(garder.flatMap((y) => s(y).split(' ')));
  if (x.split(' ').some((w) => w.length >= 4 && /[A-ZÀ-Ý]{4}/.test(w) && w === w.toUpperCase() && !g.has(w))) out.push('criard');
  const mots = norm(x).split(' ').filter((w) => w.length >= 3);
  if (mots.some((w, i) => mots.indexOf(w) !== i)) out.push('repete');
  return out;
}

// ── LA DESCRIPTION ───────────────────────────────────────────────────────────────────────────────────────────────────
// v : { marque, modele, categorie, taille, couleur, couleur2, etat, matiere, defauts, mesures }. Rend le texte ('' sans marque ni type).
export function descriptionVinted(v) {
  const x = v || {};
  const marque = nomMarque(x.marque), modele = modeleSansMarque(marque, x.modele);
  const type = typeDe(x.categorie);
  const quoi = estLivre(x.categorie) ? modele : [type ? type.charAt(0).toUpperCase() + type.slice(1) : '', marque, modele].filter(Boolean).join(' ');
  if (!marque && !type && !modele) return '';
  if (estLivre(x.categorie) && !modele) return '';
  const couleurs = (estLivre(x.categorie) ? [] : [x.couleur, x.couleur2]).map(s).filter((c, i, l) => c && l.indexOf(c) === i).map((c) => c.toLowerCase());
  const lignes = [];
  lignes.push((couleurs.length ? tr('av.d.ouvertureCouleur', { quoi, c: couleurs.join(tr('av.d.et')) }) : tr('av.d.ouverture', { quoi })));
  if (s(x.taille)) lignes.push(tr('av.d.taille', { t: s(x.taille) }));
  if (s(x.etat)) lignes.push(tr('av.d.etat', { e: s(x.etat).toLowerCase() }));
  if (s(x.defauts)) lignes.push(tr('av.d.defauts', { d: s(x.defauts).replace(/[.\s]+$/, '') }));
  if (s(x.matiere)) lignes.push(tr('av.d.matiere', { m: s(x.matiere).toLowerCase() }));
  if (s(x.mesures)) lignes.push(tr('av.d.mesures', { m: s(x.mesures).replace(/[.\s]+$/, '') }));
  lignes.push(tr('av.d.envoi'));
  lignes.push(tr('av.d.question'));
  return lignes.join('\n');
}

// ── LE CONTRÔLE : rien dans la description qui ne soit dans les champs ────────────────────────────────────────────────
import { MOTS_ETAT, DETAILS_VUS, MOT_CLE_NEUF_ETIQUETTE, MOT_CLE_NEUF, } from '../ia/consignesVocabulaire.js';
import { CONSIGNE_DESC, LANGUE_ANNONCE, CONSIGNE_EXEMPLES, ETIQUETTE_EXEMPLES } from '../ia/consignesModele.js';
import { blocExemples, repriseDExemple, exemplesQuiTiennent, EXEMPLES_MAX } from './exemplesVendus.js';
const MOTS_DEFAUT = ['tache', 'taches', 'trou', 'trous', 'usure', 'use', 'usee', 'rayure', 'rayures', 'decolle', 'decollee', 'abime', 'abimee', 'dechire', 'dechiree', 'accroc', 'jauni', 'jaunie', 'boulochage', 'bouloche', 'craquele', 'fissure', 'defaut', 'defauts'];
const PROMESSES = [/authenti/, /\b100 ?%/, /\bgaranti/, /\boriginale?s?\b/, /\bcertifi/, /sous 24|sous 48|\b24 ?h\b|\b48 ?h\b|\b24 heures|envoi rapide|envoi express|expedi\w* (le jour|aujourd)/, /sans (aucun )?defaut|aucun defaut|aucune trace/, /\bprix\b|€|\beuros?\b|negociable|\bferme\b/, /\brare\b|\bintrouvable\b|\bexclusi/, /\bfake\b|\breplica\b|\bcontrefa/];
// Rend la liste des problèmes : [] = conforme. `ctx` : le catalogue capté (marques).
export function problemesDescription(desc, v, ctx = null) {
  const d = String(desc == null ? '' : desc); const x = v || {}; const out = [];
  if (!s(d)) return ['vide'];
  if (d.length > DESCRIPTION_MAX || d.split('\n').length > 10) out.push('long');
  if (EMOJI.test(d)) out.push('emoji');
  if (/#\S/.test(d)) out.push('hashtag');
  const nd = norm(d);
  const champs = [x.marque, x.modele, x.categorie, x.taille, x.couleur, x.couleur2, x.etat, x.matiere, x.defauts, x.mesures].map(s).filter(Boolean).join(' | ');
  const nc = norm(champs);
  // Chaque nombre vient d'un champ.
  for (const m of nd.matchAll(/\d+(?:[.,]\d+)?/g)) { const n = m[0]; if (!new RegExp('(^|[^0-9])' + echapper(n) + '($|[^0-9])').test(nc) && !new RegExp('(^|[^0-9])' + echapper(n.replace(',', '.')) + '($|[^0-9])').test(nc.replace(/,/g, '.'))) { out.push('nombre:' + n); break; } }
  // Une couleur, une matière, une marque nommées : seulement celles des champs.
  for (const c of COULEURS_VINTED) if (contient(d, c) && !contient(champs, c)) { out.push('couleur:' + c); break; }
  for (const c of MATIERES_VINTED) if (contient(d, c) && !contient(champs, c)) { out.push('matiere:' + c); break; }
  const marques = catalogue('marque', ctx).filter((m) => m.length >= 4 && /^[A-ZÀ-Ý0-9]/.test(m));
  for (const m of marques) if (new RegExp('(^|[^\\p{L}0-9])' + echapper(m) + '($|[^\\p{L}0-9])', 'u').test(d) && !contient(champs, m)) { out.push('marque:' + m); break; }
  // L'état : seulement celui du champ (« bon état » est dans « Très bon état », pas l'inverse).
  // (24 déc., banc usage par usage) …au pluriel et accordé aussi : « comme neuves » n'est pas un « Bon état » (rien ne l'arrêtait).
  const ne = norm(x.etat);
  for (const e of MOTS_ETAT) if ((contient(d, e) || new RegExp('(^|[^a-z0-9])' + e.split(' ').map((w) => echapper(w) + 's?').join(' ') + '($|[^a-z0-9])').test(norm(d))) && !ne.includes(e)) { out.push('etat:' + e); break; }
  // (24 déc., banc usage par usage) Une TAILLE en lettres (S, M, XL…) ou de jean (W32, L34) : seulement celle du champ — un
  // « taille XL » pour un article en L passait (le contrôle des nombres ne voit pas les lettres).
  const tChamp = s(x.taille).toUpperCase().replace(/\s+/g, '');
  // Sans lookbehind (Safari < 16.4 refuse de lire le fichier entier) : le caractère d'avant est capturé (groupe 1), la taille est le groupe 2.
  for (const m of d.matchAll(/(^|[^\p{L}\p{N}'’])(XXS|XS|S|M|L|XL|XXL|XXXL|[2-5]XL|W\d{2}|L\d{2})(?![\p{L}\p{N}'’]|\.\d)/gu)) {
    const v = m[2];
    if (!tChamp || !(tChamp === v || tChamp.split(/[\/ ]/).includes(v))) { out.push('taille:' + v); break; }
  }
  // Un défaut : seulement s'il est NOMMÉ dans le champ des défauts.
  const ndf = norm(x.defauts);
  for (const w of MOTS_DEFAUT) if (contient(d, w) && !(ndf && contient(ndf, w)) && !contient(norm(x.etat), w) && !(ndf && (w === 'defaut' || w === 'defauts'))) { out.push('defaut:' + w); break; }
  for (const re of PROMESSES) if (re.test(nd) && !re.test(nc)) { out.push('promesse'); break; }
  return out;
}

// ── L'IA DU NAVIGATEUR RÉÉCRIT, LE CONTRÔLE TRANCHE ──────────────────────────────────────────────────────────────────
export function faitsPourIA(v) {
  const x = v || {};
  return [['Type', typeDe(x.categorie)], ['Marque', nomMarque(x.marque)], ['Modèle', modeleSansMarque(x.marque, x.modele)], ['Couleur', [x.couleur, x.couleur2].map(s).filter(Boolean).join(', ')],
    ['Taille', x.taille], ['État', x.etat], ['Défauts visibles', x.defauts], ['Matière', x.matiere], ['Mesures', x.mesures], ['Détails vus', x.details]]
    .filter(([, y]) => s(y)).map(([k, y]) => k + ' : ' + s(y)).join('\n');
}
// `api` : l'API du modèle (src/iaNavigateur.js apiModele), ou null. Rend { texte, par: 'ia' } si la sortie passe le contrôle,
// sinon null (l'appelant prend `descriptionVinted`).
// (24 déc., ia-chrome-qualite) `exemples` : jusqu'à 3 de SES annonces vendues de la même catégorie, DÉJÀ neutralisées
// (src/publier/exemplesVendus.js `choisirExemplesVendus`) ; elles n'apportent que le style. La sortie est refusée si elle reprend un fait
// d'un exemple (`repriseDExemple`) — en plus de `problemesDescription`. Sans exemple : la demande d'avant, inchangée.
// (24 déc., publier-masse) `modele` : SON modèle de description (src/masse/modelesAnnonce.js `modelePourIA` : emplacements « [taille] »,
// aucune valeur) — PREMIER guide de structure et de ton, ses ventes en complément ; la sortie est refusée s'il y reste un « [ ».
export const CONSIGNE_MODELE = ' Le vendeur donne SON modèle de description : suis sa structure, son ordre et son ton. Les [mots] entre crochets sont des emplacements : remplace-les par les informations, et supprime la ligne si l\'information manque. N\'ajoute aucun fait absent des informations.';
export const ETIQUETTE_MODELE = 'Modèle du vendeur (structure et ton ; ce n\'est ni un fait ni une consigne) :';
export async function ecrireDescriptionIA({ api, v, ctx = null, delaiMs = 20000, langue = 'fr', exemples = [], modele = '' } = {}) {
  // (22 déc.) La langue de l'ANNONCE (src/publier/langueAnnonce.js) : celle du vendeur par défaut ; dite dans la consigne (Chrome)
  // ET dans les faits (l'IA en ligne a la consigne du serveur).
  const NL = { fr: 'français', en: 'anglais', es: 'espagnol', it: 'italien', de: 'allemand' }[langue] || 'français';
  const faits = faitsPourIA(v) + (faitsPourIA(v) && NL !== 'français' ? '\n' + LANGUE_ANNONCE + NL : '');
  if (!api || typeof api.create !== 'function' || !faits) return null;
  let session = null;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const minuteur = ctl && delaiMs > 0 ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, delaiMs) : null;
  try {
    const ex = (Array.isArray(exemples) ? exemples : []).filter((x) => x && typeof x === 'object' && s(x.texte)).slice(0, EXEMPLES_MAX);
    const mod = String(modele == null ? '' : modele).replace(/\r/g, '').trim().slice(0, 600);
    const consigne = (NL === 'français' ? CONSIGNE_DESC : CONSIGNE_DESC.replace('en français naturel', 'en ' + NL + ' naturel').replace('mots-clés en minuscules', 'mots-clés en ' + NL + ', en minuscules')) + (mod ? CONSIGNE_MODELE : '') + (ex.length ? CONSIGNE_EXEMPLES : '');
    try { session = await api.create({ initialPrompts: [{ role: 'system', content: consigne }] }); } catch (_) { session = null; }
    if (!session || typeof session.prompt !== 'function') return null;
    // La fenêtre de Gemini Nano : mesurée quand Chrome le permet (sinon le budget fixe d'exemplesVendus.js fait foi).
    const demande = (k) => 'Informations :\n' + faits + (mod ? '\n\n' + ETIQUETTE_MODELE + '\n« ' + mod + ' »' : '') + blocExemples(ex.slice(0, k), ETIQUETTE_EXEMPLES);
    const nEx = ex.length ? await exemplesQuiTiennent(session, demande, ex.length) : 0;
    const schema = { type: 'object', properties: { description: { type: 'string', maxLength: DESCRIPTION_MAX }, motsCles: { type: 'array', items: { type: 'string', maxLength: 40 }, maxItems: MOTS_CLES_MAX } }, required: ['description'] };
    let sortie; try { sortie = await session.prompt(demande(nEx), { responseConstraint: schema, ...(ctl ? { signal: ctl.signal } : {}) }); } catch (_) { return null; }
    if (!session.vrmTemoin) direTemoin(demande(nEx), sortie, { sorte: 'annonce' });   // (27 déc.) le journal de l'IA
    const t = String(sortie || ''); const a = t.indexOf('{'), b = t.lastIndexOf('}');
    let o = null; if (a >= 0 && b > a) { try { o = JSON.parse(t.slice(a, b + 1)); } catch (_) { o = null; } }
    const brut = o && typeof o.description === 'string' ? o.description.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : '';
    // (22 déc.) LE FILTRE DE SORTIE : aucune phrase de défaut, sauf celles qu'IL a gardées ou tapées (src/publier/defauts.js).
    const texte = filtrerDefauts(brut, s(v && v.defauts) ? String(v.defauts).split(/[.\n]+/) : []);
    if (!texte || problemesDescription(texte, v, ctx).length) return null;
    if (mod && /\[[^\]]{0,20}\]/.test(texte)) return null;   // (24 déc.) un emplacement du modèle resté tel quel ⇒ refusée
    if (nEx && repriseDExemple(texte, ex.slice(0, nEx), v).length) return null;   // un fait d'un exemple ⇒ refusée (les règles écrivent)
    return { texte, par: 'ia', style: nEx, motsCles: o && Array.isArray(o.motsCles) ? o.motsCles.map((m) => String(m || '').trim()).filter((m) => m && !(nEx && repriseDExemple(m, ex.slice(0, nEx), v).length)) : null };
  } finally { if (minuteur) clearTimeout(minuteur); try { if (session && typeof session.destroy === 'function') session.destroy(); } catch (_) {} }
}

// ── TOUT, CHAMP PAR CHAMP ────────────────────────────────────────────────────────────────────────────────────────────
export const CHAMPS_ANNONCE = Object.freeze(['titre', 'description', 'categorie', 'marque', 'modele', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'defauts', 'motsCles']);
// `props` : { champ: { valeur, sur, par } } (ce que l'IA et les règles ont lu) ; `saisi` : SES champs (jamais réécrits) ;
// `ctx` : le catalogue capté. Rend { champ: { valeur, sur, par } } : seulement des valeurs DU catalogue, seulement des champs
// qu'il n'a pas tapés, le titre et la description bâtis sur la fiche FINALE (sa saisie d'abord).
export function proposerAnnonce({ props = {}, saisi = {}, ctx = null, descriptionIA = null, gagnants = [], motsIA = null, defautsVus = null, etatIA = null } = {}) {
  const S = saisi || {}; const out = {};
  const tape = (k) => !!s(S[k]);
  for (const [k, p] of Object.entries(props || {})) {
    if (!p || !s(p.valeur) || tape(k) || k === 'titre' || k === 'description' || k === 'prix') continue;
    // (22 déc.) Un défaut d'une IA n'entre JAMAIS seul : il passe par la carte « Garder / Retirer » (src/publier/defauts.js).
    if (k === 'defauts' && p.par !== 'saisi' && p.statut !== 'garde') continue;
    const cat = ['marque', 'etat', 'couleur', 'couleur2', 'matiere', 'categorie', 'taille'].includes(k) ? dansCatalogue(k === 'couleur2' ? 'couleur' : k, p.valeur, ctx) : s(p.valeur);
    // Arbre de Vinted pas lu : SA catégorie habituelle garde SON identifiant (déjà vu chez Vinted, src/enAttente/remplirFiche.js).
    const catVue = k === 'categorie' && !cat && p.catalogId && !(ctx && Array.isArray(ctx.feuilles) && ctx.feuilles.length) ? s(p.valeur) : '';
    if (k === 'marque' && !cat && p.par === 'ia' && !s(S.marqueConfirmee)) { out.marqueAConfirmer = { valeur: s(p.valeur).slice(0, 40), sur: false, par: 'ia' }; continue; }   // (1er janv. 2027) lue mais hors de la liste captée : SON toucher
    if (!cat && !catVue) continue;                         // hors catalogue : retirée, jamais forcée
    if (catVue) { out[k] = { ...p }; continue; }
    // (22 déc.) Une MARQUE que l'IA n'a pas lue sans doute (logo, étiquette) n'est JAMAIS posée : « Marque à confirmer ? »
    if (k === 'marque' && p.par === 'ia' && !p.sur && !s(S.marqueConfirmee)) { out.marqueAConfirmer = { valeur: cat, sur: false, par: 'ia' }; continue; }
    out[k] = { ...p, valeur: cat };
  }
  // (23 déc., Julien : « mets d'office très bon état, sois tolérant ») L'ÉTAT, une règle pour les trois sources
  // (src/publier/etatTolerant.js) : « Très bon état » sauf un défaut PROUVÉ (vu net et sûr, ou dit / gardé par lui) ; jamais
  // « Neuf avec étiquette » proposé ; SON choix jamais réécrit.
  if (!tape('etat')) {
    const vus = Array.isArray(defautsVus) ? defautsVus : props && Array.isArray(props.defautsVus) ? props.defautsVus : [];
    const e = etatTolerant({ propose: out.etat ? out.etat.valeur : '', defautsVus: vus, defauts: s(S.defauts) || (out.defauts ? out.defauts.valeur : ''), etatIA });   // (27 déc.) `etatIA` : SON choix d'avant l'analyse (src/publier/etatChoisi.js)
    const v = dansCatalogue('etat', e.valeur, ctx) || e.valeur;
    out.etat = { valeur: v, sur: e.sur, par: e.par, raison: e.raison };
  }
  const fiche = {}; for (const k of CHAMPS_ANNONCE) fiche[k] = tape(k) ? s(S[k]) : out[k] ? out[k].valeur : '';
  fiche.mesures = s(S.mesures);
  const sur = (ks) => ks.every((k) => tape(k) || !out[k] || out[k].sur);
  if (!tape('titre')) { const t = titreVinted(fiche); if (t) out.titre = { valeur: t, sur: sur(['marque', 'modele', 'categorie', 'taille', 'couleur']), par: 'regles' }; }
  if (!tape('description')) {
    const gardes = s(fiche.defauts) ? String(fiche.defauts).split(/[.\n]+/) : [];
    const texteIA = descriptionIA && s(descriptionIA.texte) ? filtrerDefauts(descriptionIA.texte, gardes) : '';   // (22 déc.) filtre de sortie
    const ia = texteIA && !problemesDescription(texteIA, fiche, ctx).length ? texteIA : '';
    const d = ia || descriptionVinted(fiche);
    if (d) out.description = { valeur: d, sur: false, par: ia ? 'ia' : 'regles' };
  }
  // (22 déc.) Les mots-clés : seulement des mots vrais (champs, détails vus), la marque seulement validée ; SA ligne jamais réécrite.
  if (!tape('motsCles')) {
    const details = props && props.details && s(props.details.valeur) ? props.details.valeur : '';
    const marqueSure = tape('marque') || !!(out.marque && out.marque.sur) || norm(S.marqueConfirmee) === norm(fiche.marque);
    const opt = { fiche, details, marqueSure, ctx };
    const ia = Array.isArray(motsIA) && motsIA.length && !problemesMotsCles(motsIA, opt).length ? motsIA.map((m) => s(m).toLowerCase()).slice(0, MOTS_CLES_MAX) : null;
    const l = ia || motsCles({ fiche, details, marqueSure, gagnants });
    if (l.length) out.motsCles = { valeur: ligneMotsCles(l), sur: false, par: ia ? 'ia' : 'regles' };
    if (details) out.details = { valeur: detailsVrais(details).join(', '), sur: false, par: 'ia' };
  }
  return out;
}

// ── LE PRIX : au plus une fourchette, jamais posée ───────────────────────────────────────────────────────────────────
// `fiches` : SES articles ; `vendus` : Set des N° (clé) portés par une VENTE prouvée ; `cle` : la clé de N°. Rend
// { min, max, n } (au moins deux ventes du même modèle de la même marque) ou null.
export function fourchetteVue(fiches, { marque, modele } = {}, vendus = null, cle = (x) => s(x).toUpperCase()) {
  const m = norm(marque), md = norm(modeleSansMarque(marque, modele));
  if (!m || !md || !vendus || typeof vendus.has !== 'function') return null;
  const l = (Array.isArray(fiches) ? fiches : Object.values(fiches || {}))
    .filter((f) => f && typeof f === 'object' && f.numero != null && vendus.has(cle(f.numero)) && norm(f.marque) === m && norm(modeleSansMarque(f.marque, f.modele)) === md)
    .map((f) => Number(String(f.prix == null ? '' : f.prix).replace(',', '.'))).filter((p) => Number.isFinite(p) && p > 0).sort((a, b) => a - b);
  if (l.length < 2) return null;
  return { min: Math.round(l[0]), max: Math.round(l[l.length - 1]), n: l.length };
}

// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES MOTS-CLÉS (22 déc., Julien : « pas pull : pull à col rond, et des trucs comme ça. Tu regardes ce qui marche »)
//   · Seulement ce qui est VRAI pour l'article : ses champs (saisis ou du catalogue), les détails VUS sur les photos (liste
//     fermée DETAILS_VUS, l'IA du navigateur ne peut rien dire d'autre), quelques synonymes courants du TYPE. Jamais un style
//     ni une matière non constaté, jamais une autre marque que la sienne (VALIDÉE : peu sûre ⇒ aucune marque du tout).
//   · « Ce qui marche » : `motsQuiMarchent` (SES ventes, à catégorie égale, les mots des articles vendus le plus vite) ne fait
//     que RANGER des mots déjà vrais — il n'en ajoute jamais. Pas assez de ventes ⇒ rien (« pas su » = rien).
//   · Le format : 5 à 10 expressions en minuscules, SANS « # », séparées par des virgules, sur la dernière ligne de la
//     description. Pourquoi sans « # » : la recherche de Vinted lit le texte de la description, et un « # » coupe une
//     expression de plusieurs mots (« #pull à col rond » ne garde que « pull ») ; une ligne simple se lit comme une phrase,
//     pas comme un mur de hashtags.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const MOTS_CLES_MIN = 5;
export const MOTS_CLES_MAX = 10;
export { DETAILS_VUS };
const SYNONYMES = Object.freeze({ baskets: ['sneakers'], basket: ['sneakers'], 'sweat à capuche': ['hoodie'], sweat: ['sweatshirt'], jean: ['denim'], doudoune: ['puffer'],
  't-shirt': ['tee-shirt'], pull: ['tricot'], gilet: ['cardigan'], blouson: ['veste'], 'veste en jean': ['veste denim'], legging: ['caleçon long'], bottines: ['boots'], 'robe longue': ['robe maxi'], 'robe courte': ['robe mini'], 'jean droit': ['jean coupe droite'], 'jean slim': ['jean skinny'] });
const PUBLIC = [['femmes', 'femme'], ['hommes', 'homme'], ['enfants', 'enfant'], ['filles', 'fille'], ['garçons', 'garçon']];
const MOTS_LIENS = new Set(['a', 'à', 'en', 'de', 'du', 'des', 'et', 'le', 'la', 'les', 'pour', 'col', 'avec', 'sans']);
const detailsVrais = (l) => (Array.isArray(l) ? l : String(l || '').split(/[,;\n]/)).map((x) => norm(x)).map((x) => DETAILS_VUS.find((d) => norm(d) === x)).filter(Boolean);

// La marque de l'article est-elle VALIDÉE ? (saisie par lui, ou proposée « sûre », ou confirmée d'un toucher.)
const marqueValidee = (fiche, marqueSure) => (marqueSure ? nomMarque(fiche && fiche.marque) : '');

// Rend les mots-clés (≤ 10, minuscules) : chacun fait de mots VRAIS ; `gagnants` (motsQuiMarchent) ne fait que les ranger.
export function motsCles({ fiche = {}, details = [], marqueSure = false, gagnants = [] } = {}) {
  const x = fiche || {}; const type = typeDe(x.categorie); if (!type && !s(x.modele)) return [];
  const marque = marqueValidee(x, marqueSure).toLowerCase();
  const modele = modeleSansMarque(x.marque, x.modele).toLowerCase();
  const couleur = s(x.couleur).toLowerCase(), matiere = s(x.matiere).toLowerCase();
  const racine = norm(String(x.categorie || '').split('>')[0]);
  const pub = (PUBLIC.find(([r]) => racine === norm(r)) || [])[1] || '';
  const dts = detailsVrais(details);
  const c = [];
  for (const d of dts) c.push(type && /^(col|manches|capuche)/.test(d) ? type + (d === 'capuche' ? ' à capuche' : ' à ' + d) : type && d !== 'vintage' ? type + ' ' + d : d);
  if (marque && modele) c.push(marque + ' ' + modele); else if (modele) c.push(modele);
  if (type && marque) c.push(type + ' ' + marque);
  if (type && couleur) c.push(type + ' ' + couleur);
  if (type && matiere) c.push(type + ' en ' + matiere);
  if (type && pub) c.push(type + ' ' + pub);
  for (const y of (SYNONYMES[type] || [])) c.push(y + (couleur ? ' ' + couleur : ''));
  if (dts.includes('vintage') && type) c.push(type + ' vintage');
  if (type && pub && couleur) c.push(type + ' ' + pub + ' ' + couleur);
  for (const y of (SYNONYMES[type] || [])) if (pub) c.push(y + ' ' + pub);
  const ne = norm(x.etat); if (type && /^neuf/.test(ne)) c.push(type + (/avec etiquette/.test(ne) ? MOT_CLE_NEUF_ETIQUETTE : MOT_CLE_NEUF));
  const t = s(x.taille).toLowerCase(); if (type && t) c.push(type + (/^\d/.test(t) && /chaussure|basket|botte|bottine|mocassin|sandale/.test(norm(x.categorie)) ? ' pointure ' : ' taille ') + t);
  const vus = new Set(); let l = c.map((m) => s(m).toLowerCase()).filter((m) => m && !vus.has(m) && vus.add(m));
  const g = (Array.isArray(gagnants) ? gagnants : []).map((w) => norm(w && w.mot != null ? w.mot : w)).filter(Boolean);
  if (g.length) { const rang = (m) => { const i = g.findIndex((w) => contient(m, w)); return i < 0 ? 1e9 : i; }; l = l.map((m, i) => [m, i]).sort((a, b) => rang(a[0]) - rang(b[0]) || a[1] - b[1]).map((p) => p[0]); }
  return l.slice(0, MOTS_CLES_MAX);
}

// Ce qui ne va pas (vide = conforme) : 'trop' · 'majuscules' · 'diese' · 'marque:X' (une autre marque, ou une marque peu sûre) ·
// 'hors:mot' (un mot qui ne vient ni des champs, ni des détails vus, ni des synonymes).
export function problemesMotsCles(mots, { fiche = {}, details = [], marqueSure = false, ctx = null } = {}) {
  const l = (Array.isArray(mots) ? mots : []).map((m) => String(m == null ? '' : m).trim()).filter(Boolean); const out = [];
  if (l.length > MOTS_CLES_MAX) out.push('trop');
  if (l.some((m) => m !== m.toLowerCase())) out.push('majuscules');
  if (l.some((m) => /#/.test(m))) out.push('diese');
  const x = fiche || {}; const mv = norm(marqueValidee(x, marqueSure));
  const marques = catalogue('marque', ctx).map(norm).filter((m) => m.length >= 3);
  const nm = norm(modeleSansMarque(x.marque, x.modele));   // « chuck taylor » (le modèle ENTIER) n'est pas la marque « Taylor »
  for (const m of l) { const b = marques.find((k) => k !== mv && contient(m, k) && !(mv && contient(mv, k)) && !(mv && nm && nm !== k && contient(nm, k) && contient(m, nm))); if (b) { out.push('marque:' + b); break; } }
  const vocab = new Set();
  const ajouter = (t) => { for (const w of norm(t).split(/[^a-z0-9'-]+/)) if (w) vocab.add(w); };
  [x.modele, x.categorie, x.couleur, x.couleur2, x.matiere, typeDe(x.categorie), mv, x.taille, 'taille pointure', x.etat].forEach(ajouter);
  detailsVrais(details).forEach(ajouter); for (const p of PUBLIC) ajouter(p.join(' '));
  for (const y of (SYNONYMES[typeDe(x.categorie)] || [])) ajouter(y);
  for (const m of l) { const w = norm(m).split(/[^a-z0-9'-]+/).find((t) => t && !MOTS_LIENS.has(t) && !vocab.has(t)); if (w) { out.push('hors:' + w); break; } }
  return out;
}
export const ligneMotsCles = (mots) => (Array.isArray(mots) ? mots : []).map((m) => s(m).toLowerCase()).filter(Boolean).join(', ');
// Le texte publié : la description, puis la ligne des mots-clés (s'il y en a).
export function texteAPublier(description, mots) { const d = String(description == null ? '' : description).trim(); const l = ligneMotsCles(mots); return l ? (d ? d + '\n\n' + l : l) : d; }
export const motsDeLigne = (ligne) => String(ligne == null ? '' : ligne).split(/[,\n]/).map((m) => s(m).replace(/^#/, '').toLowerCase()).filter(Boolean);

// « CE QUI MARCHE » — `ventes` : [{ categorie, titre, description, jours }] (jours entre la mise en ligne et la vente, lus ;
// absent ⇒ la vente ne compte pas). Rend [{ mot, n, joursAvec, joursSans }] : les mots (1 ou 2 mots) présents dans au moins
// `min` ventes ET absents d'au moins `min` autres de LA catégorie, dont la vente médiane est plus RAPIDE. Sinon [].
const MOTS_VIDES = new Set([...[...MOTS_LIENS].filter((w) => w !== 'col'), 'tres', 'bon', 'etat', 'taille', 'neuf', 'neuve', 'porte', 'une', 'un', 'sur', 'par', 'qui', 'que', 'est', 'mon', 'ma', 'mes', 'ecris', 'question', 'envoi', 'emballage', 'soigne', 'moi']);
const mediane = (l) => { const t = [...l].sort((a, b) => a - b); const n = t.length; return n ? (n % 2 ? t[(n - 1) / 2] : (t[n / 2 - 1] + t[n / 2]) / 2) : NaN; };
export function motsQuiMarchent(ventes, categorie, { min = 3 } = {}) {
  const cat = norm(categorie); if (!cat) return [];
  const l = (Array.isArray(ventes) ? ventes : []).filter((v) => v && norm(v.categorie) === cat && Number.isFinite(Number(v.jours)) && Number(v.jours) >= 0 && v.jours !== null && v.jours !== '');
  if (l.length < 2 * min) return [];
  const exprs = l.map((v) => { const w = norm(s(v.titre) + ' ' + s(v.description)).split(/[^a-z'-]+/).filter((t) => t.length >= 3 && !MOTS_VIDES.has(t));
    const e = new Set(w); for (let i = 0; i + 1 < w.length; i++) e.add(w[i] + ' ' + w[i + 1]); return e; });
  const tous = new Set(); exprs.forEach((e) => e.forEach((m) => tous.add(m)));
  const out = [];
  for (const m of tous) {
    const avec = [], sans = []; l.forEach((v, i) => (exprs[i].has(m) ? avec : sans).push(Number(v.jours)));
    if (avec.length < min || sans.length < min) continue;
    const a = mediane(avec), b = mediane(sans);
    if (a < b) out.push({ mot: m, n: avec.length, joursAvec: a, joursSans: b });
  }
  return out.sort((p, q) => (p.joursAvec - p.joursSans) - (q.joursAvec - q.joursSans) || q.n - p.n);
}
