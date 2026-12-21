// ─────────────────────────────────────────────────────────────────────────────
// L'E-MAIL « VOTRE ARTICLE A ÉTÉ EXPÉDIÉ » DE VESTIAIRE (16 déc., vestiaire-suivi)
//
// Julien (16 déc.) : « Le bordereau a bien été capté, l'annonce a bien été envoyée, mais […] lorsque le mail de
// confirmation d'envoi est arrivé, ça n'a pas mis à jour dans VRM comme quoi ça a bien été expédié. »
// Mesuré dans le code : cet e-mail n'avait AUCUNE forme apprise — il finissait « Vestiaire : forme pas encore apprise »
// (gardé entier, rien de rangé). Sa forme RÉELLE n'est pas dans le dépôt (aucun exemple reçu) : la lecture ci-dessous
// ne suppose donc aucune mise en page, seulement ce qui fait une PREUVE :
//   · le SUJET constate l'envoi au passé (« a été expédié », « est en route », « has been shipped »…) — jamais une
//     condition ni un rappel (« expédiez », « il vous reste », « avant le », « reminder ») ;
//   · une IDENTITÉ (§5) : la réf « #N » du sujet et/ou la « Réf » du corps (le productId, la clé de `vc_ventes`) —
//     deux réf différentes ⇒ rien ; ou un n° de suivi écrit dans l'e-mail ÉGAL au n° rangé sur UNE vente.
//     Jamais un titre, une marque, un prix.
// Ce qui est rangé : `expedieEmail = { at }` sur CETTE vente (l'heure de l'e-mail ; la première gardée), et son n° de
// suivi s'il manquait et que l'e-mail en écrit UN, de la forme propre de Chronopost (le transporteur MESURÉ de
// Vestiaire). `aExpedier`, l'état, le montant ne sont jamais touchés : c'est la règle (`expeditionVc`) qui lit la preuve.
// Aucune vente reliée, deux possibles, une réf et un n° qui désignent deux ventes, une vente annulée ⇒ RIEN rangé :
// l'e-mail est gardé entier « à vérifier » avec la raison (un colis caché est un colis perdu).
// Fonctions PURES : scripts/audit-vestiaire-expedition.cjs les exécute avec la vraie route.
// ─────────────────────────────────────────────────────────────────────────────
import { estEmailVestiaire } from './vestiaire-email.js';
import { normaliserSuivi } from './etat-colis-email.js';
import { FORME_CHRONOPOST_PROPRE } from './suivi-colis.js';
import { etapeMotVc } from './vestiaire-regle.js';

const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const plat = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’`]/g, "'").toLowerCase();

// L'envoi CONSTATÉ (sujet, sans accents, minuscules).
const SUJET_ENVOI = /\b(?:a (?:bien )?ete (?:expedie|envoye|depose|remis|pris en charge)e?s?|(?:est|sont) (?:bien )?(?:en route|en chemin|parti)e?s?|expedition confirmee|envoi confirme|(?:has|have) been (?:shipped|sent|dispatched|dropped off)|was (?:shipped|sent|dispatched)|(?:is|are) on (?:its|their|the) way|shipment confirmed|you(?:'ve| have)? shipped)\b/;
// Ce qui n'est PAS un envoi constaté : un rappel, une condition, une étape d'après (annulation, retour, livraison).
const SUJET_PAS_ENVOI = /\b(?:expediez|expedier|il (?:vous|te) reste|avant le|n'oubliez|pensez a|rappel|reminder|remember|ship by|annul\w*|cancel\w*|rembours\w*|refund\w*|retour\w*|return\w*|livre\w*|deliver\w*|authentifi\w*|litige\w*)\b/;

export function estSujetExpeditionVc(sujet) {
  const s = plat(sujet).replace(/^\s*(?:tr|fwd?|re)\s*:\s*/, '');
  return SUJET_ENVOI.test(s) && !SUJET_PAS_ENVOI.test(s);
}

const refsDe = (sujet, texte) => [...new Set([
  ...[...String(sujet || '').matchAll(/#\s*(\d{4,15})\b/g)].map((m) => m[1]),
  ...[...String(texte || '').matchAll(/R[ée]f(?:[ée]rence)?\s*\.?\s*:?\s*#?\s*(\d{4,15})\b/gi)].map((m) => m[1]),
])];
// Les jetons qui PEUVENT être un n° de suivi (lettres et chiffres, 8 à 30, au moins un chiffre) : comparés à l'EXACT
// n° rangé sur une vente, jamais interprétés seuls (sauf la forme propre de Chronopost, pour compléter un n° manquant).
const jetonsDe = (sujet, texte) => [...new Set((String(sujet || '') + ' ' + String(texte || '')).toUpperCase().match(/\b[A-Z0-9]{8,30}\b/g) || [])]
  .filter((x) => /\d/.test(x)).slice(0, 400);

// Rend null (pas cet e-mail), { ok: false, raison } (reconnu, aucune identité sûre : gardé), ou
// { ok: true, type: 'expediee', productId, jetons, chronopost }.
export function lireEmailExpeditionVc(mail, texte) {
  if (!estEmailVestiaire(mail)) return null;
  const sujet = String((mail && mail.subject) || '');
  if (!estSujetExpeditionVc(sujet)) return null;
  const refs = refsDe(sujet, texte);
  if (refs.length > 1) return { ok: false, raison: `expédition : deux références différentes (${refs.join(' / ')}) : VRM ne choisit pas` };
  const jetons = jetonsDe(sujet, texte).filter((x) => !refs.includes(x));
  const cp = jetons.filter((x) => FORME_CHRONOPOST_PROPRE.test(x));
  if (!refs.length && !jetons.length) return { ok: false, raison: 'expédition : ni référence ni n° de suivi dans l’e-mail' };
  return { ok: true, type: 'expediee', productId: refs[0] || '', jetons, chronopost: cp.length === 1 ? cp[0] : '' };
}

// LE RANGEMENT (pur) sur `vc_ventes` lu. Rend { statut, id, data, change, raison }.
//   statut : 'rangee' (la vente porte la preuve) · 'aucune' · 'ambigue' · 'contredit'.
export function rangerExpeditionVc(cur, lu, emailAt, maintenant = new Date().toISOString()) {
  const ventes = objet(cur && cur.ventes);
  const rien = (statut, raison) => ({ statut, id: '', data: cur, change: false, raison });
  if (!lu || !lu.ok) return rien('aucune', 'e-mail illisible');
  if (!ventes) return rien('aucune', 'aucune vente Vestiaire rangée');
  const entrees = Object.entries(ventes).filter(([, v]) => objet(v));
  const pid = String(lu.productId || '');
  const jetons = new Set(Array.isArray(lu.jetons) ? lu.jetons.map(normaliserSuivi).filter(Boolean) : []);
  const parPid = pid ? entrees.filter(([id, v]) => id === pid || String(v.productId == null ? '' : v.productId) === pid) : [];
  const parSuivi = entrees.filter(([, v]) => { const s = normaliserSuivi(v.suivi); return s && s.length >= 8 && jetons.has(s); });
  let choisie = null;
  if (pid) {
    if (!parPid.length) return rien('aucune', `expédition : aucune vente Vestiaire réf ${pid} dans VRM`);
    if (parPid.length > 1) return rien('ambigue', `expédition : réf ${pid} portée par deux ventes`);
    choisie = parPid[0];
    // Un n° de suivi écrit dans l'e-mail qui est celui d'une AUTRE vente : deux identités contraires ⇒ rien.
    if (parSuivi.some(([id]) => id !== choisie[0])) return rien('contredit', `expédition : la réf ${pid} et le n° de suivi désignent deux ventes`);
  } else {
    if (!parSuivi.length) return rien('aucune', 'expédition : aucun n° de suivi de l’e-mail n’est celui d’une vente Vestiaire');
    if (parSuivi.length > 1) return rien('ambigue', 'expédition : le n° de suivi est porté par deux ventes');
    choisie = parSuivi[0];
  }
  const [id, v] = choisie;
  if (etapeMotVc(v) === 'annulee') return rien('contredit', 'expédition : cette vente est annulée chez Vestiaire');
  const at = Number.isFinite(Date.parse(emailAt || '')) ? new Date(Date.parse(emailAt)).toISOString() : maintenant;
  const prev = objet(v.expedieEmail);
  const nv = { ...v };
  if (!(prev && prev.at)) nv.expedieEmail = { at, recuLe: maintenant };
  // Le n° manquant : seulement celui de la forme propre de Chronopost, UN dans l'e-mail ; un n° rangé n'est jamais remplacé.
  if (!normaliserSuivi(v.suivi) && lu.chronopost) { nv.suivi = lu.chronopost; if (!v.transporteur) nv.transporteur = 'Chronopost'; nv.suiviDe = 'email'; }
  const change = JSON.stringify(nv) !== JSON.stringify(v);
  return { statut: 'rangee', id, data: change ? { ...cur, ventes: { ...ventes, [id]: nv } } : cur, change, raison: '' };
}
