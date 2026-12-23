// ══════════════════════════════════════════════════════════════════════════════
//  « DEMANDER AU ROBOT » — COMPRENDRE LA QUESTION (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  La question (en français, ou dans la langue de l'app) devient UN OUTIL d'une liste FERMÉE de lectures (./outils.js),
//  avec au plus deux réglages : la période (jour · semaine · mois · année) et un mot (le nom d'un article cherché dans les
//  colis). JAMAIS un chiffre : les chiffres viennent des règles de l'app, l'outil ne fait que les LIRE.
//
//  Deux voies, le même résultat :
//   · `comprendreMots(q)` — les mots-clés, sans IA (toujours là, et le repli de l'IA) ;
//   · `consigneIA` + `schemaIA` + `validerChoixIA(o)` — l'IA (Chrome, ou en ligne pour un abonné) CHOISIT l'outil dans la
//     liste ; sa sortie est validée ici : un outil hors liste, une période inconnue ⇒ rejetée, on repasse aux mots-clés.
//  PUR : scripts/audit-robot-ia.cjs l'exécute.
// ══════════════════════════════════════════════════════════════════════════════

export const OUTILS_IDS = Object.freeze(['vendu', 'ventes', 'recu', 'benefice', 'declarer', 'urssafapayer', 'aposter', 'retirer', 'colis-article', 'attente', 'enligne', 'dorment', 'stock', 'aide']);
export const PERIODES = Object.freeze(['jour', 'semaine', 'mois', 'annee']);

// Minuscules, sans accents, sans ponctuation.
export const normal = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9€ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const a = (t, mots) => mots.some((m) => (' ' + t + ' ').includes(' ' + m + ' ') || (m.length >= 6 && t.includes(m)));

// Les mots, par langue mêlée (fr d'abord ; en, es, it, de pour les mots les plus courants). Ordre = priorité.
import { REGLES_MOTS, MOTS_PERIODE } from '../../ia/consignesVocabulaire.js';
const AIDE = ['comment', 'ou trouver', 'ou est le reglage', 'ca marche', 'how', 'como', 'come si', 'wie'];

export function periodeDe(t) {
  if (a(t, MOTS_PERIODE.jour)) return 'jour';
  if (a(t, MOTS_PERIODE.semaine)) return 'semaine';
  if (a(t, MOTS_PERIODE.annee)) return 'annee';
  return 'mois';
}
// « depuis 45 jours », « 2 mois » : la durée demandée, en jours (null sinon).
export function joursDe(t) {
  const m = /(\d{1,3}) ?(jours?|j|days?|dias?|giorni|tage?n?)\b/.exec(t);
  if (m) return Number(m[1]);
  const n = /(\d{1,2}) ?(mois|months?|meses|mesi|monate?n?)\b/.exec(t);
  return n ? Number(n[1]) * 30 : null;
}
const VIDES = new Set(['le', 'la', 'les', 'l', 'de', 'du', 'des', 'd', 'mon', 'ma', 'mes', 'ton', 'ta', 'tes', 'un', 'une', 'en', 'est', 'colis', 'ou', 'pour', 'the', 'my', 'of', 'el', 'il', 'der', 'die', 'das']);
// Le mot cherché dans « où en est le colis de la veste ? » ⇒ « veste ».
export function motDe(t) {
  const m = /colis (?:de|du|des|pour|of|for)\s+(.+)$/.exec(t) || /(?:ou en est|where is|wo ist)\s+(.+)$/.exec(t);
  if (!m) return '';
  return m[1].split(' ').filter((w) => w && !VIDES.has(w) && !/^\d+$/.test(w)).slice(0, 3).join(' ').slice(0, 30);
}

// → { outil, periode, jours, mot } ; outil null = « je ne sais pas encore répondre à ça ».
export function comprendreMots(question) {
  const t = normal(question);
  if (!t) return { outil: null, periode: 'mois', jours: null, mot: '' };
  const periode = periodeDe(t), jours = joursDe(t);
  for (const [outil, mots] of REGLES_MOTS) {
    if (!a(t, mots)) continue;
    if (outil === 'colis-article') { const mot = motDe(t); if (mot) return { outil, periode, jours, mot }; continue; }
    if (outil === 'aposter' && /\bcolis\b/.test(t) && /retir|relais/.test(t)) return { outil: 'retirer', periode, jours, mot: '' };
    return { outil, periode, jours, mot: '' };
  }
  if (a(t, AIDE)) return { outil: 'aide', periode, jours, mot: '' };
  return { outil: null, periode, jours, mot: '' };
}

// ── LA VOIE DE L'IA ──────────────────────────────────────────────────────────────────────────────────────────────────
export { consigneIA } from '../../ia/consignesModele.js';
export const schemaIA = () => ({
  type: 'object',
  properties: { outil: { type: 'string', enum: [...OUTILS_IDS, 'inconnu'] }, periode: { type: 'string', enum: [...PERIODES] }, mot: { type: 'string', maxLength: 30 } },
  required: ['outil', 'periode'],
});
// La sortie de l'IA, VALIDÉE : rend { outil, periode, mot } ou null (hors liste ⇒ les mots-clés décident).
export function validerChoixIA(o) {
  if (!o || typeof o !== 'object') return null;
  if (o.outil === 'inconnu') return { outil: null, periode: 'mois', mot: '' };
  if (!OUTILS_IDS.includes(o.outil)) return null;
  const periode = PERIODES.includes(o.periode) ? o.periode : 'mois';
  const mot = o.outil === 'colis-article' ? normal(o.mot).split(' ').filter((w) => w && !VIDES.has(w) && !/\d/.test(w)).slice(0, 3).join(' ').slice(0, 30) : '';
  if (o.outil === 'colis-article' && !mot) return null;
  return { outil: o.outil, periode, mot };
}

// La phrase de l'IA autour du chiffre (facultative) : elle ne doit porter AUCUN chiffre ni symbole d'argent (le chiffre
// s'affiche à part, venu de la règle). Une phrase avec un chiffre ⇒ rejetée (la phrase de la règle reste).
export function phraseIAValide(p) {
  const t = String(p == null ? '' : p).replace(/\s+/g, ' ').trim();
  if (!t || t.length > 90) return '';
  if (/[0-9€$£%]/.test(t) || /\b(zero|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|cent|mille|two|three|ten|hundred)\b/i.test(t)) return '';
  return t;
}
