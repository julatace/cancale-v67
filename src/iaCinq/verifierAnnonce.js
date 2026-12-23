// ══════════════════════════════════════════════════════════════════════════════
//  VÉRIFIER L'ANNONCE AVANT DE PUBLIER (22 déc. 2026, lot ia-cinq-idees) — gratuit, local, sans IA (§2.9)
// ══════════════════════════════════════════════════════════════════════════════
//  Une ligne par problème, chacune avec SA correction d'un toucher quand elle existe (`appliquerCorrection`).
//  BLOQUANT seulement pour un champ obligatoire manquant (photo, titre, description, catégorie, état, prix) ; tout le
//  reste est un AVERTISSEMENT qui n'empêche jamais de publier.
//
//  SOURCES (lues le 22 déc. 2026 dans l'extrait du moteur de recherche — vinted.fr n'est pas joignable depuis la session) :
//   · https://www.vinted.fr/catalog-rules « Règles du catalogue » : les articles interdits ; une annonce non conforme
//     est masquée ou supprimée, la récidive bloque le compte ;
//   · https://www.vinted.fr/help/307 « Authenticité des articles » : contrefaçons interdites ; ne pas utiliser de
//     marques sans rapport avec l'article dans la marque, le titre, la description ou les hashtags, ni « inspiré par
//     [marque] » ou « semblable à [marque] » ;
//   · https://www.vinted.fr/help/349 « Règles de la communauté » : ne pas divulguer d'informations privées (téléphone,
//     adresse, coordonnées bancaires). Une règle EXPLICITE sur les coordonnées dans la DESCRIPTION : pas trouvée — la
//     ligne le dit comme un risque, jamais comme une interdiction citée.
//  Module PUR. Exécuté par scripts/audit-ia-cinq-idees.cjs.
// ══════════════════════════════════════════════════════════════════════════════
import { familleDe } from './formatColis.js';

export const SOURCES_VERIFIER = Object.freeze([
  Object.freeze({ url: 'https://www.vinted.fr/catalog-rules', quoi: 'articles interdits, annonce masquée ou supprimée', lu: '2026-12-22' }),
  Object.freeze({ url: 'https://www.vinted.fr/help/307', quoi: 'contrefaçon, marque sans rapport, « inspiré par », « semblable à »', lu: '2026-12-22' }),
  Object.freeze({ url: 'https://www.vinted.fr/help/349', quoi: 'informations privées (téléphone, adresse, banque)', lu: '2026-12-22' }),
]);
export const CHAMPS_OBLIGATOIRES = Object.freeze(['photos', 'titre', 'description', 'categorie', 'etat', 'prix']);
export const PRIX_MAX_RAISONNABLE = 20000;
export const PRIX_MIN_RAISONNABLE = 1;

// Les marques reconnues (la liste de VRM, src/agentEbay.js MARQUES_CONNUES, recopiée ici pour rester PUR) + SES marques.
export const MARQUES_VERIFIER = Object.freeze(['Nike', 'Jordan', 'Adidas', 'New Balance', 'Asics', 'Salomon', 'Puma', 'Reebok', 'Converse', 'Vans', 'Autry', 'Veja', 'Hoka', 'Saucony', 'Mizuno', 'Onitsuka Tiger', 'Diadora', 'Le Coq Sportif', 'Timberland', 'Dr. Martens', 'Birkenstock', 'Ralph Lauren', 'Lacoste', 'The North Face', 'Carhartt', 'Stone Island', 'Moncler', 'Balenciaga', 'Gucci', 'Louis Vuitton', 'Dior', 'Prada', 'Golden Goose', 'Common Projects', 'Yeezy', "Arc'teryx", 'Patagonia', "Levi's", 'Supreme', 'Palace', 'Stüssy', 'Zara', 'H&M', 'Chanel', 'Hermès', 'Celine', 'Off-White']);
// Les mots qui font masquer une annonce (contrefaçon) — un seul suffit.
const MOTS_INTERDITS = ['contrefacon', 'replica', 'replique', 'reps', 'fake', 'imitation', 'copie conforme', 'dupe', 'non authentique', 'pas authentique', 'factice'];
// Les tournures « comme une autre marque » (help/307) : suivies d'une marque.
const TOURNURES = ['style', 'facon', 'type', 'inspire', 'inspiree', 'inspire par', 'inspire de', 'semblable a', 'similaire a', 'comme', 'look', 'genre', 'esprit'];
// Payer ou parler hors de Vinted.
const HORS_VINTED = ['whatsapp', 'paypal', 'lydia', 'virement', 'western union', 'telegram', 'snapchat', 'paiement en main propre hors'];

const str = (v) => String(v == null ? '' : v);
const plat = (s) => str(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'");
const echap = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const reMot = (m) => new RegExp('(^|[^a-z0-9])' + echap(plat(m)).replace(/\s+/g, '\\s+') + '(?=$|[^a-z0-9])', 'i');
const prixEuros = (p) => { const v = p && typeof p === 'object' ? p.amount : p; if (v == null || str(v).trim() === '') return null; const n = Number(str(v).replace(',', '.')); return Number.isFinite(n) ? n : null; };
const motsCles = (a) => (Array.isArray(a.motsCles) ? a.motsCles : str(a.motsCles).split(/[\s,]+/)).map((x) => str(x).replace(/^#/, '').trim()).filter(Boolean);

export const RE_EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
export const RE_TEL = /(?:\+33\s?|0033\s?|\b0)[1-9](?:[\s.-]?\d{2}){4}\b/g;
export const RE_LIEN = /\b(?:https?:\/\/|www\.)[^\s]+|\b[a-z0-9-]+\.(?:com|fr|net|org|shop|store|io)\b(?:\/[^\s]*)?/gi;

// La marque déclarée et ses mots (« New Balance » ⇒ « new balance »).
const marqueDe = (a) => plat(a.marque).trim();
function autresMarques(texte, marque, marques) {
  const t = plat(texte);
  return marques.filter((m) => { const pm = plat(m); return pm && pm !== marque && !marque.includes(pm) && !pm.includes(marque || '\u0000') && reMot(pm).test(t); });
}
// Retire une tournure « style Nike » (et l'espace en trop) d'un texte, en gardant le reste tel quel.
const souple = (w) => echap(w).replace(/\s+/g, '\\s+').replace(/e/g, '[eéèê]').replace(/a/g, '[aàâ]').replace(/c/g, '[cç]');
function sansTournure(texte, marque) {
  let t = str(texte);
  for (const w of [...TOURNURES].sort((x, y) => y.length - x.length)) t = t.replace(new RegExp('\\s*\\b' + souple(w) + '\\s+' + echap(marque) + '\\b', 'gi'), '');
  return nettoyer(t);
}
const nettoyer = (t) => str(t).replace(/[ \t]{2,}/g, ' ').replace(/\s+([,.;!?])/g, '$1').replace(/,([.;!?])/g, '$1').replace(/(^|\n)[ \t]*[,.;]\s*/g, '$1').trim();
const casse = (t) => { const s = str(t).toLowerCase(); return s.charAt(0).toUpperCase() + s.slice(1); };
const majusculesEnTrop = (t) => { const l = str(t).replace(/[^A-Za-zÀ-ÖØ-öø-ÿ]/g, ''); if (l.length < 8) return false; const maj = l.replace(/[^A-ZÀ-ÖØ-Þ]/g, '').length; return maj / l.length > 0.7; };

// LA RÈGLE. `annonce` : { titre, description, marque, categorie, etat, prix, photos: [], motsCles: [] | 'texte' } ;
// `opts.marques` : SES marques en plus. Rend [{ code, niveau: 'bloquant' | 'avertissement', champ, vars, correction }].
// `correction` : { champ, valeur } posée d'un toucher (`appliquerCorrection`) — ou null (rien d'automatique à proposer).
export function verifierAnnonce(annonce, opts = {}) {
  const a = annonce && typeof annonce === 'object' ? annonce : {};
  const out = [];
  const pousse = (code, niveau, champ, vars = {}, correction = null) => out.push({ code, niveau, champ, vars, correction });
  // 1. Champs obligatoires (les seuls BLOQUANTS).
  const photos = Array.isArray(a.photos) ? a.photos.filter(Boolean) : [];
  if (!photos.length) pousse('photo_manquante', 'bloquant', 'photos');
  if (!str(a.titre).trim()) pousse('champ_manquant', 'bloquant', 'titre', { champ: 'titre' });
  if (!str(a.description).trim()) pousse('champ_manquant', 'bloquant', 'description', { champ: 'description' });
  if (!str(a.categorie && typeof a.categorie === 'object' ? (a.categorie.titre || a.categorie.chemin) : a.categorie).trim()) pousse('champ_manquant', 'bloquant', 'categorie', { champ: 'categorie' });
  if (!str(a.etat).trim()) pousse('champ_manquant', 'bloquant', 'etat', { champ: 'etat' });
  const prix = prixEuros(a.prix);
  if (prix == null || prix <= 0) pousse('prix_manquant', 'bloquant', 'prix');
  else if (prix < PRIX_MIN_RAISONNABLE || prix > PRIX_MAX_RAISONNABLE) pousse('prix_absurde', 'avertissement', 'prix', { prix });
  const marque = marqueDe(a);
  const marques = [...new Set([...MARQUES_VERIFIER, ...(Array.isArray(opts.marques) ? opts.marques : [])].map(str).filter((m) => m.trim().length >= 2))];
  const champsTexte = [['titre', a.titre], ['description', a.description]];
  // 2. Mots interdits (contrefaçon) — dans le titre, la description ou les mots-clés.
  for (const [champ, texte] of [...champsTexte, ['motsCles', motsCles(a).join(' ')]]) {
    const vus = MOTS_INTERDITS.filter((m) => reMot(m).test(plat(texte)));
    if (vus.length) pousse('mot_interdit', 'avertissement', champ, { mots: vus.join(', ') }, null);
  }
  // 3. La marque d'un AUTRE : une tournure « style Nike » dans le texte, ou une autre marque dans les mots-clés.
  for (const [champ, texte] of champsTexte) {
    const t = plat(texte);
    for (const m of autresMarques(texte, marque, marques)) {
      const pm = plat(m);
      if (TOURNURES.some((w) => new RegExp('\\b' + echap(w).replace(/\s+/g, '\\s+') + '\\s+' + echap(pm) + '\\b').test(t))) {
        pousse('marque_autre', 'avertissement', champ, { marque: m }, { champ, valeur: sansTournure(texte, m) });
      }
    }
  }
  const mc = motsCles(a);
  const mcAutres = mc.filter((k) => autresMarques(k, marque, marques).length);
  if (mcAutres.length) pousse('marque_autre_mots_cles', 'avertissement', 'motsCles', { mots: mcAutres.join(', ') }, { champ: 'motsCles', valeur: mc.filter((k) => !mcAutres.includes(k)) });
  // 4. Catégorie incohérente avec le titre : la famille lue dans le TITRE n'est pas celle de la catégorie.
  const famCat = familleDe(a.categorie), famTitre = familleDe(a.titre);
  const compatibles = (x, y) => x === y || [x, y].every((f) => ['chaussure', 'botte'].includes(f)) || [x, y].every((f) => ['sac', 'sac-a-dos'].includes(f));
  if (famCat && famTitre && !compatibles(famCat, famTitre)) pousse('categorie_incoherente', 'avertissement', 'categorie', { titre: famTitre, categorie: famCat });
  // 5. Titre en majuscules.
  if (majusculesEnTrop(a.titre)) pousse('majuscules', 'avertissement', 'titre', {}, { champ: 'titre', valeur: casse(a.titre) });
  // 6. Coordonnées, liens, paiement hors de Vinted, dans la description ou le titre.
  for (const [champ, texte] of champsTexte) {
    const t = str(texte);
    const trouve = [...(t.match(RE_EMAIL) || []), ...(t.match(RE_TEL) || []), ...(t.match(RE_LIEN) || [])];
    const hors = HORS_VINTED.filter((m) => reMot(m).test(plat(t)));
    if (trouve.length || hors.length) {
      const propre = nettoyer(t.replace(RE_EMAIL, '').replace(RE_TEL, '').replace(RE_LIEN, ''));
      pousse('coordonnees', 'avertissement', champ, { n: trouve.length + hors.length }, trouve.length ? { champ, valeur: propre } : null);
    }
  }
  const ordre = { bloquant: 0, avertissement: 1 };
  return out.sort((x, y) => ordre[x.niveau] - ordre[y.niveau]);
}
// Peut-on publier ? Seulement sans BLOQUANT (un avertissement ne bloque jamais).
export const peutPublier = (problemes) => !(Array.isArray(problemes) ? problemes : []).some((p) => p && p.niveau === 'bloquant');
// La correction d'UN problème, d'un toucher : une NOUVELLE annonce (l'ancienne n'est pas touchée).
export function appliquerCorrection(annonce, probleme) {
  const c = probleme && probleme.correction;
  if (!c || !c.champ) return annonce;
  return { ...(annonce || {}), [c.champ]: c.valeur };
}
