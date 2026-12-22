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
    f = f.replace(/^(\S+?)s(?=\s|$)/, (m, a) => (a.length > 2 && !/s$/i.test(a) ? a : m));   // « T-shirts » ⇒ « T-shirt », « Sacs à main » ⇒ « Sac à main »
  }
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
export function modeleSansMarque(marque, modele) {
  const m = s(modele), b = s(marque);
  if (b && norm(m).startsWith(norm(b) + ' ')) return m.slice(b.length).trim();
  if (b && norm(m) === norm(b)) return '';
  return m;
}
// v : { marque, modele, categorie, taille, couleur }. Rend le titre (≤ TITRE_MAX) ou ''.
export function titreVinted(v) {
  const x = v || {};
  const marque = s(x.marque), modele = modeleSansMarque(marque, x.modele);
  let type = typeDe(x.categorie);
  if (type && (contient(modele, type) || contient(modele, type.replace(/s$/, '')))) type = '';
  const taille = s(x.taille), couleur = s(x.couleur);
  if (!marque && !modele && !type) return '';
  const tLong = taille ? tr('av.titre.taille', { t: taille }) : '', tCourt = taille ? tr('av.titre.tailleCourt', { t: taille }) : '';
  const coul = couleur && !contient(modele, couleur) ? couleur.toLowerCase() : '';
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
  const marque = s(x.marque), modele = modeleSansMarque(marque, x.modele);
  const type = typeDe(x.categorie);
  const quoi = [type ? type.charAt(0).toUpperCase() + type.slice(1) : '', marque, modele].filter(Boolean).join(' ');
  if (!marque && !type && !modele) return '';
  const couleurs = [x.couleur, x.couleur2].map(s).filter((c, i, l) => c && l.indexOf(c) === i).map((c) => c.toLowerCase());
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
const MOTS_ETAT = ['neuf avec etiquette', 'neuf sans etiquette', 'tres bon etat', 'bon etat', 'satisfaisant', 'etat neuf', 'comme neuf', 'jamais porte', 'jamais portee', 'jamais portes', 'parfait etat', 'impeccable', 'neuf', 'neuve'];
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
  const ne = norm(x.etat);
  for (const e of MOTS_ETAT) if (contient(d, e) && !ne.includes(e)) { out.push('etat:' + e); break; }
  // Un défaut : seulement s'il est NOMMÉ dans le champ des défauts.
  const ndf = norm(x.defauts);
  for (const w of MOTS_DEFAUT) if (contient(d, w) && !(ndf && contient(ndf, w)) && !contient(norm(x.etat), w)) { out.push('defaut:' + w); break; }
  for (const re of PROMESSES) if (re.test(nd) && !re.test(nc)) { out.push('promesse'); break; }
  return out;
}

// ── L'IA DU NAVIGATEUR RÉÉCRIT, LE CONTRÔLE TRANCHE ──────────────────────────────────────────────────────────────────
const CONSIGNE_DESC = 'Tu écris la description d’une annonce Vinted, en français naturel, courte (3 à 6 lignes), structurée. '
  + 'Tu utilises UNIQUEMENT les informations données, sans rien ajouter : ni authenticité, ni défaut non cité, ni mesure, ni nombre, ni couleur, '
  + 'ni matière non citée, ni délai d’envoi, ni prix, ni hashtag, ni emoji, ni majuscules criardes.';
export function faitsPourIA(v) {
  const x = v || {};
  return [['Type', typeDe(x.categorie)], ['Marque', x.marque], ['Modèle', modeleSansMarque(x.marque, x.modele)], ['Couleur', [x.couleur, x.couleur2].map(s).filter(Boolean).join(', ')],
    ['Taille', x.taille], ['État', x.etat], ['Défauts visibles', x.defauts], ['Matière', x.matiere], ['Mesures', x.mesures]]
    .filter(([, y]) => s(y)).map(([k, y]) => k + ' : ' + s(y)).join('\n');
}
// `api` : l'API du modèle (src/iaNavigateur.js apiModele), ou null. Rend { texte, par: 'ia' } si la sortie passe le contrôle,
// sinon null (l'appelant prend `descriptionVinted`).
export async function ecrireDescriptionIA({ api, v, ctx = null, delaiMs = 20000 } = {}) {
  const faits = faitsPourIA(v);
  if (!api || typeof api.create !== 'function' || !faits) return null;
  let session = null;
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const minuteur = ctl && delaiMs > 0 ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, delaiMs) : null;
  try {
    try { session = await api.create({ initialPrompts: [{ role: 'system', content: CONSIGNE_DESC }] }); } catch (_) { session = null; }
    if (!session || typeof session.prompt !== 'function') return null;
    const schema = { type: 'object', properties: { description: { type: 'string', maxLength: DESCRIPTION_MAX } }, required: ['description'] };
    let sortie; try { sortie = await session.prompt('Informations :\n' + faits, { responseConstraint: schema, ...(ctl ? { signal: ctl.signal } : {}) }); } catch (_) { return null; }
    const t = String(sortie || ''); const a = t.indexOf('{'), b = t.lastIndexOf('}');
    let o = null; if (a >= 0 && b > a) { try { o = JSON.parse(t.slice(a, b + 1)); } catch (_) { o = null; } }
    const texte = o && typeof o.description === 'string' ? o.description.replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim() : '';
    if (!texte || problemesDescription(texte, v, ctx).length) return null;
    return { texte, par: 'ia' };
  } finally { if (minuteur) clearTimeout(minuteur); try { if (session && typeof session.destroy === 'function') session.destroy(); } catch (_) {} }
}

// ── TOUT, CHAMP PAR CHAMP ────────────────────────────────────────────────────────────────────────────────────────────
export const CHAMPS_ANNONCE = Object.freeze(['titre', 'description', 'categorie', 'marque', 'modele', 'taille', 'etat', 'couleur', 'couleur2', 'matiere', 'defauts']);
// `props` : { champ: { valeur, sur, par } } (ce que l'IA et les règles ont lu) ; `saisi` : SES champs (jamais réécrits) ;
// `ctx` : le catalogue capté. Rend { champ: { valeur, sur, par } } : seulement des valeurs DU catalogue, seulement des champs
// qu'il n'a pas tapés, le titre et la description bâtis sur la fiche FINALE (sa saisie d'abord).
export function proposerAnnonce({ props = {}, saisi = {}, ctx = null, descriptionIA = null } = {}) {
  const S = saisi || {}; const out = {};
  const tape = (k) => !!s(S[k]);
  for (const [k, p] of Object.entries(props || {})) {
    if (!p || !s(p.valeur) || tape(k) || k === 'titre' || k === 'description' || k === 'prix') continue;
    const cat = ['marque', 'etat', 'couleur', 'couleur2', 'matiere', 'categorie', 'taille'].includes(k) ? dansCatalogue(k === 'couleur2' ? 'couleur' : k, p.valeur, ctx) : s(p.valeur);
    // Arbre de Vinted pas lu : SA catégorie habituelle garde SON identifiant (déjà vu chez Vinted, src/enAttente/remplirFiche.js).
    const catVue = k === 'categorie' && !cat && p.catalogId && !(ctx && Array.isArray(ctx.feuilles) && ctx.feuilles.length) ? s(p.valeur) : '';
    if (!cat && !catVue) continue;                         // hors catalogue : retirée, jamais forcée
    if (catVue) { out[k] = { ...p }; continue; }
    out[k] = { ...p, valeur: cat };
  }
  const fiche = {}; for (const k of CHAMPS_ANNONCE) fiche[k] = tape(k) ? s(S[k]) : out[k] ? out[k].valeur : '';
  fiche.mesures = s(S.mesures);
  const sur = (ks) => ks.every((k) => tape(k) || !out[k] || out[k].sur);
  if (!tape('titre')) { const t = titreVinted(fiche); if (t) out.titre = { valeur: t, sur: sur(['marque', 'modele', 'categorie', 'taille', 'couleur']), par: 'regles' }; }
  if (!tape('description')) {
    const ia = descriptionIA && s(descriptionIA.texte) && !problemesDescription(descriptionIA.texte, fiche, ctx).length ? descriptionIA.texte : '';
    const d = ia || descriptionVinted(fiche);
    if (d) out.description = { valeur: d, sur: false, par: ia ? 'ia' : 'regles' };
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
