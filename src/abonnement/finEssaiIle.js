// ── src/abonnement/finEssaiIle.js — L'ÎLE DE FIN D'ESSAI : TES VENTES PENDANT L'ESSAI (24 déc. 2026) ─────────────────────
// Julien, 24 déc. : « l'argent gagné, c'est plus intéressant ». La veille ou le jour de la fin de l'essai de 3 jours, UNE île
// (src/natif/ile.js) dit au client ce qu'il a VENDU pendant son essai : « 240 € de ventes pendant ton essai ».
//
// Les règles (CLAUDE.md §5 « Les chiffres ») :
//   · le chiffre vient de `ventesFaites` (date de VENTE, toutes plateformes) — les lignes `venduLignes` que la coque publie
//     dans `liveStatsVus` (UN propriétaire, aucune seconde règle). Vendu n'est pas reçu : on dit « de ventes », jamais
//     « gagné », jamais « encaissé », jamais « grâce à VRM » ;
//   · la fenêtre est CELLE de l'essai (`periodeEssai`, src/accueilReste/essaiBilan.js : début lu chez Stripe, ou déduit
//     seulement quand c'est sûr) ; un début pas sûr ⇒ rien (on compterait des ventes d'avant l'essai) ;
//   · « pas su » ⇒ RIEN ne s'affiche, jamais 0 € : ventes pas lues (`venduPasSu`), un site encore en lecture
//     (`venduEnAttente`) ou pas lu (`venduManque`), une vente sans date (`venduSansDate`), une vente FAITE dont l'argent ne se
//     lit pas datée dans l'essai OU sans date (`venduNonComptees`) — le total serait partiel ; aucune vente pendant l'essai
//     ⇒ rien non plus (« 0 € » ne se dit jamais) ;
//   · UNE fois par essai (marqueur synchronisé `vrm_ile_fin_essai`, la date de fin de CET essai), refermable (un bouton
//     « Fermer », le balayage) ; un toucher ouvre le choix de l'offre (Paramètres → Compte et abonnement → Abonnement) ;
//   · jamais en mode exemple.
// JS pur, sans DOM : scripts/audit-fin-essai-ile.cjs l'exécute.
import { periodeEssai } from '../accueilReste/essaiBilan.js';

export const CLE_ILE_FIN_ESSAI = 'vrm_ile_fin_essai';
const JOUR_MS = 86400000;

// Le jour calendaire à Paris ('AAAA-MM-JJ') — la veille et le jour se comptent comme lui les vit, pas en tranches de 24 h.
export function jourParis(ts) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(ts));
    const g = (t) => (p.find((x) => x.type === t) || {}).value || '';
    return `${g('year')}-${g('month')}-${g('day')}`;
  } catch (_) { return ''; }
}

// 'jour' (l'essai finit aujourd'hui), 'veille' (demain), sinon null — essai fini, pas en essai, ou pas su.
export function momentFinEssai(periode, maintenant = Date.now()) {
  if (!periode || !Number.isFinite(periode.fin) || periode.fin <= maintenant) return null;
  const a = Date.parse(jourParis(maintenant) + 'T00:00:00Z'), b = Date.parse(jourParis(periode.fin) + 'T00:00:00Z');
  if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
  const d = Math.round((b - a) / JOUR_MS);
  return d === 0 ? 'jour' : d === 1 ? 'veille' : null;
}

// La somme des ventes FAITES pendant l'essai : { eur, n } — ou null dès que la valeur n'est pas sûre (jamais un partiel).
export function ventesPendantEssai(vendu, periode, maintenant = Date.now()) {
  if (!vendu || typeof vendu !== 'object' || !periode || periode.debutSur !== true || !Number.isFinite(periode.debut)) return null;
  if (vendu.venduPasSu || vendu.venduEnAttente) return null;
  if (Array.isArray(vendu.venduManque) && vendu.venduManque.length) return null;
  if (Number(vendu.venduSansDate) > 0) return null;
  if (!Array.isArray(vendu.venduLignes)) return null;
  const debut = periode.debut, fin = Math.min(periode.fin, maintenant);
  const dans = (t) => Number.isFinite(t) && t >= debut && t <= fin;
  for (const x of (Array.isArray(vendu.venduNonComptees) ? vendu.venduNonComptees : [])) {
    const t = x && x.ts != null ? Number(x.ts) : null;
    if (t == null || !Number.isFinite(t) || t === 0 || dans(t)) return null;   // datée dans l'essai, ou sans date : le total serait partiel
  }
  let c = 0, n = 0;
  for (const l of vendu.venduLignes) {
    if (!l || !dans(Number(l.ts))) continue;
    const e = Number(l.eur);
    if (!Number.isFinite(e) || e < 0) return null;
    c += Math.round(e * 100); n += 1;
  }
  return { eur: c / 100, n };
}

// La décision : { montrer: true, eur, n, moment, fin } — ou null (rien à dire).
export function decisionFinEssai({ abo, vendu, marqueur, exemple = false, maintenant = Date.now() } = {}) {
  if (exemple) return null;
  const p = periodeEssai(abo, maintenant);
  if (!p) return null;
  const moment = momentFinEssai(p, maintenant);
  if (!moment) return null;
  const finIso = new Date(p.fin).toISOString();
  if (marqueur && typeof marqueur === 'object' && marqueur[finIso]) return null;   // déjà montrée pour CET essai
  const v = ventesPendantEssai(vendu, p, maintenant);
  if (!v || !(v.eur > 0) || v.n < 1) return null;   // pas su, ou rien vendu : jamais « 0 € »
  return { montrer: true, eur: v.eur, n: v.n, moment, fin: finIso };
}

// Le marqueur après l'avoir montrée (les essais d'avant gardés, 6 au plus).
export function marquerFinEssai(marqueur, finIso, maintenant = Date.now()) {
  const m = marqueur && typeof marqueur === 'object' ? { ...marqueur } : {};
  m[finIso] = new Date(maintenant).toISOString();
  return Object.fromEntries(Object.entries(m).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 6));
}

// Le montant dit dans la langue choisie : « 240 € », « 39,50 € » (jamais arrondi à zéro).
export function montantFinEssai(eur, locale = 'fr-FR') {
  const entier = Math.abs(eur - Math.round(eur)) < 0.005;
  try { return new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR', minimumFractionDigits: entier ? 0 : 2, maximumFractionDigits: entier ? 0 : 2 }).format(eur); }
  catch (_) { return `${entier ? Math.round(eur) : eur.toFixed(2).replace('.', ',')} €`; }
}
