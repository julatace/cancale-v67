// ════════════════════════════════════════════════════════════════════════════
//  LES VISITES DE L'ACCUEIL PUBLIC — LA RÈGLE (5 déc. 2026, Administration lot 2)
// ════════════════════════════════════════════════════════════════════════════
// Julien veut savoir « le trafic » de vrm.center. Ce qui sort du navigateur d'un
// visiteur, et RIEN d'autre (la MÊME fonction pour la page et le serveur, §11) :
//   · `e` l'événement   ∈ EVENEMENTS (vue de la page, toucher « Essayer », « Se connecter ») ;
//   · `p` la page       ∈ PAGES ;
//   · `d` la provenance ∈ PROVENANCES : le DOMAINE d'où vient le visiteur, réduit à une
//     liste fermée (un moteur, un réseau, une plateforme), sinon « autre » ; « direct »
//     sans provenance. Jamais l'adresse complète, jamais un chemin, jamais une requête.
// Pas de cookie, pas d'empreinte, pas de stockage, aucun identifiant : un événement est
// un COMPTE de plus dans une case (jour, e, p, d). Une valeur hors liste ⇒ rien.
// Module PUR. Banc : scripts/audit-visites-accueil.cjs.

export const EVENEMENTS = Object.freeze(['vue', 'essayer', 'connexion']);
export const PAGES = Object.freeze(['accueil', 'tarifs']);
export const PROVENANCES = Object.freeze(['direct', 'google', 'bing', 'duckduckgo', 'ecosia', 'qwant', 'yahoo', 'facebook', 'instagram', 'tiktok', 'youtube', 'x', 'reddit', 'pinterest', 'linkedin', 'discord', 'whatsapp', 'vinted', 'leboncoin', 'autre']);
const DOMAINES = [
  ['google', /(^|\.)google\.[a-z.]+$/], ['bing', /(^|\.)bing\.com$/], ['duckduckgo', /(^|\.)duckduckgo\.com$/], ['ecosia', /(^|\.)ecosia\.org$/],
  ['qwant', /(^|\.)qwant\.com$/], ['yahoo', /(^|\.)yahoo\.[a-z.]+$/], ['facebook', /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/],
  ['instagram', /(^|\.)instagram\.com$/], ['tiktok', /(^|\.)tiktok\.com$/], ['youtube', /(^|\.)(youtube\.com|youtu\.be)$/], ['x', /(^|\.)(x\.com|twitter\.com|t\.co)$/],
  ['reddit', /(^|\.)reddit\.com$/], ['pinterest', /(^|\.)pinterest\.[a-z.]+$/], ['linkedin', /(^|\.)(linkedin\.com|lnkd\.in)$/], ['discord', /(^|\.)(discord\.com|discord\.gg)$/],
  ['whatsapp', /(^|\.)(whatsapp\.com|wa\.me)$/], ['vinted', /(^|\.)vinted\.[a-z.]+$/], ['leboncoin', /(^|\.)leboncoin\.fr$/],
];
// La provenance d'un `document.referrer` : `null` si elle vient du site lui-même (rien à compter).
export function provenanceDe(referrer, hoteSite = '') {
  const r = String(referrer || '').trim();
  if (!r) return 'direct';
  let h = '';
  try { h = new URL(r).hostname.toLowerCase(); } catch (_) { return 'autre'; }
  if (!h) return 'autre';
  if (hoteSite && (h === String(hoteSite).toLowerCase())) return null;
  for (const [nom, re] of DOMAINES) if (re.test(h)) return nom;
  return 'autre';
}
// Le seul objet accepté : { e, p, d } aux valeurs des listes — sinon `null`.
export function normaliserVisite(corps) {
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return null;
  const e = String(corps.e || ''), p = String(corps.p || ''), d = String(corps.d || '');
  if (!EVENEMENTS.includes(e) || !PAGES.includes(p) || !PROVENANCES.includes(d)) return null;
  return { e, p, d };
}
export const cleVisite = (v) => `${v.e}|${v.p}|${v.d}`;
export function lireCleVisite(k) {
  const [e, p, d] = String(k || '').split('|');
  return normaliserVisite({ e, p, d });
}
export const ROUTE_VISITE = '/api/compte?mode=visite';
