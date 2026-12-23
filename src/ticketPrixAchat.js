// ═══════════════════════════════════════════════════════════════════════════
// LA PHOTO D'UN TICKET DE CAISSE ⇒ DES PRIX D'ACHAT PROPOSÉS (22 déc. 2026, idée validée par Julien)
// docs/passation/2026-12-22-ticket-prix-achat.md
// ═══════════════════════════════════════════════════════════════════════════
// Friperie, magasin, vide-grenier : il photographie le ticket depuis la saisie des prix d'achat
// (« Coût d'achat · N/M renseigné » → « Photo du ticket »). Règles PURES, sans React, sans réseau ;
// la lecture de l'image vit dans src/ticketLecture.js (IA de Chrome sur l'appareil, sinon le
// détecteur de texte du navigateur, sinon « Lecture impossible ici »).
//
// CE QUI NE CHANGE JAMAIS (CLAUDE.md §2.5, §3 « Prix d'achat », §5 « L'identité d'une paire ») :
//   • UN TICKET N'IDENTIFIE AUCUN ARTICLE. Chaque ligne lue est une PROPOSITION ; une suggestion
//     d'article peut user de la ressemblance (libellé, date proche de celle du ticket), mais c'est
//     SON toucher (« Relier ») qui relie, puis SON « Enregistrer ». Une ligne non reliée ne pose rien.
//   • UNE SAISIE N'EST JAMAIS ÉCRASÉE : un article qui a déjà un prix (sa fiche, ou la table par N° —
//     la même lecture que `prixAchatDe`) refuse le prix du ticket ; l'écriture le revérifie sur la
//     valeur relue au moment d'écrire (`ecritureEncorePermise`).
//   • UN ARTICLE RELIÉ À UN ACHAT (`buyFromId`) n'est pas touché : son prix vient de SON achat.
//   • UN LOT N'EST JAMAIS DIVISÉ : une ligne qui couvre plusieurs articles (« LOT 3 PIÈCES 15,00 »,
//     « 2 x … », quantité lue ≥ 2) se relie COMME LOT (la trace `buyTicket.lot` sur chaque article,
//     AUCUN prix posé) ou reste à saisir. Jamais 15 ÷ 3.
//   • LE TOTAL EST COMPARÉ : la somme des lignes lues contre le total lu ; un écart est DIT.
//   • LA SOURCE EST NOTÉE : `buyPriceSource: 'ticket'` + `buyTicket { date, magasin, libelle }`.
// ─────────────────────────────────────────────────────────────────────────────
import { dateDuTicket, lieuDuTicket, montantDuTicket } from './depensesTicket.js';
import { videTk as vide } from './ticketPrixRegles.js';

export const SOURCE_TICKET = 'ticket';
export const LIGNES_MAX = 60;

// La forme demandée à l'IA de Chrome (sortie CONTRAINTE, puis relue par `normaliserLecture` : jamais affichée telle quelle).
export const SCHEMA_TICKET = Object.freeze({
  type: 'object',
  properties: {
    lignes: { type: 'array', maxItems: LIGNES_MAX, items: { type: 'object', properties: { libelle: { type: 'string' }, prix: { type: 'string' }, quantite: { type: 'integer' } }, required: ['libelle', 'prix'] } },
    total: { type: ['string', 'null'] },
    date: { type: ['string', 'null'] },
    magasin: { type: ['string', 'null'] },
  },
  required: ['lignes'],
});
export const CONSIGNE_TICKET = "Tu lis la photo d'un ticket de caisse. Rends chaque ligne d'article avec son libellé et son prix tels qu'ils sont écrits, "
  + "la quantité seulement si elle est écrite, le total payé, la date d'achat (JJ/MM/AAAA) et le nom du magasin. "
  + "N'invente rien : ce qui n'est pas écrit vaut null. Aucune ligne de sous-total, TVA, paiement, rendu ou remise dans les lignes.";

const str = (v) => String(v == null ? '' : v);
const sansAccent = (x) => str(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Un montant en centimes, ou null : « 12,50 », « 12.50 € », « 12 », 12.5 (nombre). Négatif (remise) : centimes < 0.
// Jamais un nombre deviné dans du texte (« 2x30 », « env. 25 » ⇒ null).
export function centimesDe(v) {
  if (typeof v === 'number') {
    if (!Number.isFinite(v) || Math.abs(v) >= 100000) return null;
    const c = Math.round(v * 100);
    return Math.abs(c - v * 100) < 1e-6 ? c : null;
  }
  const t = str(v).replace(/[\u00a0\u202f]/g, ' ').trim();
  const m = /^([-−–]?)\s*(\d{1,5}(?:[ .]\d{3})*|\d{1,5})(?:[,.](\d{1,2}))?\s*(?:€|eur|euros?)?$/i.exec(t);
  if (!m) return null;
  const entier = parseInt(m[2].replace(/[ .]/g, ''), 10);
  const cts = m[3] == null ? 0 : parseInt(m[3].length === 1 ? m[3] + '0' : m[3], 10);
  const c = entier * 100 + cts;
  if (!Number.isSafeInteger(c) || c >= 10000000) return null;
  return m[1] ? -c : c;
}
export const texteCentimes = (c) => `${c < 0 ? '−' : ''}${Math.floor(Math.abs(c) / 100)},${String(Math.abs(c) % 100).padStart(2, '0')}`;

// Une ligne qui n'est PAS un article : total, TVA, paiement, rendu…
const PAS_ARTICLE = /total|sous[\s-]?tot|\btva\b|\bht\b|\bttc\b|\bcb\b|carte\s*(?:bancaire|bleue)?$|^carte\b|esp[eè]ces|rendu|monnaie|[aà]\s+rendre|r[eé]glement|paiement|pay[eé]|avoir|fid[eé]lit|net\s+[aà]|[aà]\s+payer|montant|solde|acompte|ch[eè]que|virement|merci/i;
const REMISE = /remise|r[eé]duc|rabais|promo|[ée]conomie|bon\s+d/i;

// Combien d'articles une ligne couvre, LU dans son libellé : « LOT 3 PIÈCES » ⇒ 3, « 2 x JEAN » ⇒ 2, « LOT DE CHAUSSURES » ⇒
// lot sans nombre (null). { lot: bool, nombre: int|null }. « x1 » n'est pas un lot.
export function lotDeLigne(libelle, quantite = null) {
  const t = sansAccent(libelle);
  let n = null;
  const m = /\b(\d{1,3})\s*(?:pieces?|pcs?|articles?|paires?|pces?|unites?)\b/.exec(t)
    || /^\s*(\d{1,3})\s*[x×*]\s/.exec(t) || /\b(\d{1,3})\s*[x×*]\s*\D/.exec(t) || /\b[x×*]\s*(\d{1,3})\b/.exec(t) || /\bqte?\s*:?\s*(\d{1,3})\b/.exec(t);
  if (m) n = parseInt(m[1], 10);
  if (Number.isInteger(quantite) && quantite >= 1 && (n == null || quantite > n)) n = quantite;
  const motLot = /\blots?\b/.test(t);
  if (n != null && n >= 2) return { lot: true, nombre: n };
  return motLot ? { lot: true, nombre: null } : { lot: false, nombre: null };
}

const propreLibelle = (l) => str(l).replace(/[^\p{L}\p{N}&'’ ./%-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
const lettres = (l) => (str(l).match(/\p{L}/gu) || []).length;
const ligneDe = (n, libelle, centimes, quantite) => {
  const remise = centimes < 0 || REMISE.test(libelle);
  const L = remise ? { lot: false, nombre: null } : lotDeLigne(libelle, quantite);
  return { n, libelle, centimes, remise, lot: L.lot, nombre: L.nombre };
};
const magasinPropre = (m) => { const t = propreLibelle(m).slice(0, 40); return lettres(t) >= 2 ? t : null; };

// L'objet rendu par l'IA, RELU : { lignes, total, date, magasin, illisibles }. Rien n'est complété ni deviné :
// un prix illisible ⇒ la ligne est écartée et COMPTÉE (`illisibles`) ; une date future ou invalide ⇒ null.
export function normaliserLecture(objet, aujourdhui = new Date()) {
  const o = objet && typeof objet === 'object' && !Array.isArray(objet) ? objet : {};
  const brutes = Array.isArray(o.lignes) ? o.lignes.slice(0, LIGNES_MAX) : [];
  const lignes = []; let illisibles = 0;
  for (const b of brutes) {
    if (!b || typeof b !== 'object') { illisibles++; continue; }
    const libelle = propreLibelle(b.libelle);
    const c = centimesDe(b.prix);
    if (c == null || c === 0) { illisibles++; continue; }
    if (lettres(libelle) < 2 || PAS_ARTICLE.test(libelle)) continue;
    const q = Number.isInteger(b.quantite) ? b.quantite : null;
    lignes.push(ligneDe(lignes.length, libelle, c, q));
  }
  const tot = centimesDe(o.total);
  const date = vide(o.date) ? null : dateDuTicket(str(o.date), aujourdhui);
  return { lignes, total: tot != null && tot > 0 ? tot : null, date, magasin: vide(o.magasin) ? null : magasinPropre(o.magasin), illisibles };
}

// Le TEXTE d'un ticket (détecteur de texte du navigateur), relu par règles : une ligne d'article = un libellé puis UN montant
// en fin de ligne. Total, date, enseigne : les règles de la boîte à dépenses (src/depensesTicket.js), jamais un « plus grand nombre ».
const MONTANT_FIN = /^(.*?)\s+([-−–]?\s?\d{1,4}(?:[\s.]\d{3})*[,.]\d{2})\s*(?:€|eur|euros?)?\s*[a-z*]?\s*$/i;
export function lectureDepuisTexte(texte, aujourdhui = new Date()) {
  const lignes = [];
  for (const brute of str(texte).split(/\r?\n/)) {
    if (lignes.length >= LIGNES_MAX) break;
    const l = brute.replace(/[\u00a0\u202f]/g, ' ').replace(/\s+/g, ' ').trim();
    const m = MONTANT_FIN.exec(l);
    if (!m) continue;
    const libelle = propreLibelle(m[1]);
    if (lettres(libelle) < 3 || PAS_ARTICLE.test(libelle)) continue;
    const c = centimesDe(m[2].replace(/\s/g, ''));
    if (c == null || c === 0) continue;
    lignes.push(ligneDe(lignes.length, libelle, c, null));
  }
  const date = dateDuTicket(texte, aujourdhui);
  const total = montantDuTicket(texte);
  return { lignes, total, date, magasin: lieuDuTicket(texte, { connueSeulement: total == null && !date }), illisibles: 0 };
}

// La somme des lignes contre le total lu. { etat: 'juste' | 'ecart' | 'sansTotal' | 'vide', somme, total, ecart }.
export function comparerTotal(lecture) {
  const L = lecture && Array.isArray(lecture.lignes) ? lecture.lignes : [];
  if (!L.length) return { etat: 'vide', somme: null, total: lecture ? lecture.total ?? null : null, ecart: null };
  const somme = L.reduce((t, x) => t + x.centimes, 0);
  const total = lecture && Number.isSafeInteger(lecture.total) ? lecture.total : null;
  if (total == null) return { etat: 'sansTotal', somme, total: null, ecart: null };
  if (somme === total) return { etat: 'juste', somme, total, ecart: 0 };
  return { etat: 'ecart', somme, total, ecart: total - somme };
}

export { articlesSansPrix, ecritureEncorePermise } from './ticketPrixRegles.js';

// ── LA SUGGESTION (ressemblance PERMISE ici : elle ne fait que proposer) ─────────────────────────────────────────────────
const VIDES = new Set(['lot', 'lots', 'piece', 'pieces', 'article', 'articles', 'paire', 'paires', 'taille', 'les', 'des', 'une', 'pour', 'avec', 'sans', 'pcs', 'homme', 'femme', 'enfant', 'neuf', 'occasion', 'inventee', 'invente']);
const mots = (t) => new Set(sansAccent(t).split(/[^a-z0-9]+/).filter((m) => m.length >= 3 && !VIDES.has(m) && !/^\d+$/.test(m)));
const JOUR = 86400000;
const jourDe = (v) => { const d = Date.parse(str(v).length === 10 ? str(v) + 'T12:00:00Z' : str(v)); return Number.isFinite(d) ? d : null; };
// Les meilleures propositions d'article pour UNE ligne : [{ key, score, mots, jours }], 3 au plus. Un article déjà relié dans
// cette feuille (`pris`) n'est plus proposé ; un article numéroté PLUS d'un jour avant la date du ticket non plus (il était déjà
// chez lui). Ni libellé commun ni date ⇒ rien. N'écrit rien.
export function suggestionsLigne({ ligne, articles, dateTicket = null, pris = null, max = 3 } = {}) {
  if (!ligne || ligne.remise || !Array.isArray(articles)) return [];
  const P = pris instanceof Set ? pris : new Set(pris || []);
  const M = mots(ligne.libelle);
  const dT = jourDe(dateTicket);
  const out = [];
  for (const a of articles) {
    if (!a || P.has(a.key)) continue;
    const dA = jourDe(a.dateRef);
    const jours = dT != null && dA != null ? Math.floor((dA - dT) / JOUR) : null;
    if (jours != null && jours < -1) continue;
    let communs = 0; for (const m of mots(a.titre)) if (M.has(m)) communs++;
    const proche = jours == null ? 0 : Math.max(0, 30 - Math.max(0, jours)) / 30;
    const score = communs * 2 + proche;
    if (score <= 0) continue;
    out.push({ key: a.key, score: Math.round(score * 1000) / 1000, mots: communs, jours });
  }
  out.sort((x, y) => (y.score - x.score) || ((x.jours ?? 1e9) - (y.jours ?? 1e9)) || x.key.localeCompare(y.key));
  return out.slice(0, max);
}

// ── LES ÉCRITURES (après SON « Enregistrer ») ───────────────────────────────────────────────────────────────────────────
// `liaisons` : { [n de ligne]: [clés d'article] } — posées par SES touchers. `ficheDe(clé)` : la fiche LUE (sinon null) ;
// `prixDe(fiche)` : son prix d'achat par la règle de l'app (nombre | null). Rend { ecritures, refus } :
//   ecritures : [{ n, key, numero, etat: 'prix' | 'lot', patch }] — 'prix' pose buyPrice ; 'lot' ne pose QUE la trace du lot ;
//   refus     : [{ n, key, etat: 'deja' | 'relie' | 'inconnu' | 'doublon' | 'plusieurs' | 'remise' }].
export function ecrituresTicket({ lecture, liaisons, ficheDe, prixDe } = {}) {
  const out = { ecritures: [], refus: [] };
  if (!lecture || !Array.isArray(lecture.lignes) || !liaisons || typeof liaisons !== 'object' || typeof ficheDe !== 'function' || typeof prixDe !== 'function') return out;
  const parN = new Map(lecture.lignes.map((l) => [String(l.n), l]));
  const usages = new Map();
  for (const [n, cles] of Object.entries(liaisons)) for (const k of (Array.isArray(cles) ? cles : [])) usages.set(str(k), (usages.get(str(k)) || 0) + 1);
  const trace = { date: lecture.date || null, magasin: lecture.magasin || null };
  for (const [n, cles0] of Object.entries(liaisons)) {
    const l = parN.get(String(n));
    const cles = [...new Set((Array.isArray(cles0) ? cles0 : []).map(str).filter(Boolean))];
    if (!l || !cles.length) continue;
    if (l.remise || !Number.isSafeInteger(l.centimes) || l.centimes <= 0) { for (const k of cles) out.refus.push({ n: l.n, key: k, etat: 'remise' }); continue; }
    if (!l.lot && cles.length !== 1) { for (const k of cles) out.refus.push({ n: l.n, key: k, etat: 'plusieurs' }); continue; }
    for (const k of cles) {
      const e = ficheDe(k);
      if ((usages.get(k) || 0) > 1) { out.refus.push({ n: l.n, key: k, etat: 'doublon' }); continue; }
      if (!e || typeof e !== 'object') { out.refus.push({ n: l.n, key: k, etat: 'inconnu' }); continue; }
      if (!vide(e.buyFromId)) { out.refus.push({ n: l.n, key: k, etat: 'relie' }); continue; }
      if (prixDe(e) != null) { out.refus.push({ n: l.n, key: k, etat: 'deja' }); continue; }
      const numero = str(e.numero).trim();
      if (l.lot) {
        out.ecritures.push({ n: l.n, key: k, numero, etat: 'lot', patch: { buyTicket: { ...trace, libelle: l.libelle, lot: true, centimesLot: l.centimes, nombre: l.nombre, relies: cles.length } } });
      } else {
        out.ecritures.push({ n: l.n, key: k, numero, etat: 'prix', patch: { buyPrice: texteCentimes(l.centimes), buyFromId: null, buyFrom: null, buyPriceSource: SOURCE_TICKET, buyTicket: { ...trace, libelle: l.libelle, centimes: l.centimes } } });
      }
    }
  }
  return out;
}

