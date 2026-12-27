// ════════════════════════════════════════════════════════════════════════════
//  DANS QUELLE PÉRIODE UNE VENTE A-T-ELLE ÉTÉ PAYÉE ? (27 déc., lot v18-releves)
// ════════════════════════════════════════════════════════════════════════════
// Le CA déclaré est daté au jour du VERSEMENT (§5). Ce jour se lit vente par vente (détail 450) : long.
// Mais la PÉRIODE (année, trimestre, mois) se PROUVE souvent sans aucune lecture, par encadrement :
//   · l'argent n'est jamais libéré avant la vente            ⇒ versement ≥ date de vente ;
//   · la liste des ventes, lue à l'instant T, dit « finalisée » ⇒ versement ≤ T.
// Les deux bornes dans la même période ⇒ le versement y est. Rien n'est deviné, aucun jour n'est inventé.
// MESURÉ (lecture seule, 27 déc.) : 504 détails 450, aucun avant la vente, aucun après la lecture de la liste ;
//   453 ventes à la fois datées et encadrées dans 2026 : 453 bien versées en 2026, 0 contre-exemple.
//   Délai vente → versement : 9 j (médiane), 34 j au plus.
// ⚠️ Ce module ne donne JAMAIS une date : une vente encadrée dans l'année peut rester « à dater » dans le mois.
// ⚠️ Identité seulement : la date lue vient de `datesDeVersement` (n° de transaction). Règle PURE (app et serveur).
import { jourParis } from './versementReleve.js';

// Au-delà du plus long délai mesuré (34 j), avec une marge : sert à DIRE et à ORDONNER (`proches`), jamais à dater.
export const DELAI_VERSEMENT_MAX_J = 45;

// Le champ machine de Vinted d'abord (le texte change de langue : « Order completed successfully… »), le texte ensuite ;
// une annulation, un retour ou une suspension l'emporte toujours.
const PAS_FINIE = /annul|cancel|refus|rembours|refund|retour|return|suspen|[ée]chou|failed/i;
export function estFinalisee(o) {
  if (!o || PAS_FINIE.test(String(o.status || ''))) return false;
  const m = String(o.transaction_user_status || '');
  return m ? m === 'completed' : /finalis/i.test(String(o.status || ''));
}

// La fenêtre du versement, en jours de Paris : { de, a, lu } · `null` = pas su.
//   versement : date LUE (gagne toujours, la fenêtre est ce jour-là) ; vente : date de vente ;
//   vueA : l'instant où la liste QUI PORTE « finalisée » a été lue — `vueLaPlusAncienne(vues, tx, cap)` ci-dessous.
export function fenetreVersement({ versement, vente, vueA } = {}) {
  const lu = versement ? jourParis(versement) : null;
  if (lu) return { de: lu, a: lu, lu: true };
  const de = jourParis(vente), a = jourParis(vueA);
  if (!de || !a || de > a) return null;
  return { de, a, lu: false };
}

// La PREMIÈRE vue « finalisée » de chaque vente, figée par l'extension (`harvest_{uid}_versement_vues`) : { [instant]: [tx] } ⇒ Map tx → instant.
// Sans elle, la première relecture de janvier ferait perdre « payée en 2026 » à toute l'année. rows : [{ v: data->vues }] · `null` = pas su.
export const VERSEMENT_VUES_SELECT = 'id=like.harvest_%25_versement_vues&select=id,v:data->vues';
export function vuesFinalisees(rows) {
  if (!Array.isArray(rows)) return null;
  const m = new Map();
  for (const r of rows) for (const [t, l] of Object.entries((r && r.v) || {})) {
    if (!Number.isFinite(Date.parse(t)) || !Array.isArray(l)) continue;
    for (const x of l) { const a = m.get(String(x)); if (a === undefined || Date.parse(t) < Date.parse(a)) m.set(String(x), t); }
  }
  return m;
}
// vues (Map ou null) ; cap : `data.capturedAt` de la ligne `harvest_{uid}_orders_sold` qui porte la vente « finalisée ». La plus ancienne gagne.
export function vueLaPlusAncienne(vues, tx, cap) {
  const a = vues instanceof Map ? vues.get(String(tx)) : undefined;
  const ta = Date.parse(String(a || '')), tc = Date.parse(String(cap || ''));
  if (!Number.isFinite(ta)) return Number.isFinite(tc) ? cap : null;
  return Number.isFinite(tc) && tc < ta ? cap : a;
}

// Les bornes (jours compris) de « 2026 », « 2026-T1 » ou « 2026-03 ». `null` = période illisible.
export function bornesPeriode(p) {
  const m = /^(\d{4})(?:-(?:T([1-4])|(0[1-9]|1[0-2])))?$/.exec(String(p || ''));
  if (!m) return null;
  const an = Number(m[1]);
  const m1 = m[2] ? (Number(m[2]) - 1) * 3 + 1 : m[3] ? Number(m[3]) : 1;
  const m2 = m[2] ? m1 + 2 : m[3] ? m1 : 12;
  const fin = new Date(Date.UTC(an, m2, 0)).getUTCDate();
  const dd = (x) => String(x).padStart(2, '0');
  return { de: `${an}-${dd(m1)}-01`, a: `${an}-${dd(m2)}-${dd(fin)}` };
}

// 'dedans' (prouvé) · 'dehors' (prouvé) · 'pas-su' (la fenêtre déborde, ou pas de fenêtre).
export function dansPeriode(fen, p) {
  const b = bornesPeriode(p);
  if (!b || !fen) return 'pas-su';
  if (fen.de >= b.de && fen.a <= b.a) return 'dedans';
  if (fen.a < b.de || fen.de > b.a) return 'dehors';
  return 'pas-su';
}

// LE COMPTE D'UNE PÉRIODE. ventes : [{ eur, versement, vente, vueA }] (finalisées seulement, déjà dédoublonnées).
// Rend { n, ca, lues, encadrees, sansMontant, pasSu, caPasSu, proches, caProches, complet } :
//   n, ca      = PROUVÉES dans la période (« au moins ») ; lues = par une date lue, encadrees = par la fenêtre ;
//   pasSu      = pourraient y être ; proches = parmi elles, vendues dans la période ou ≤ 45 j avant (les seules plausibles) ;
//   complet    = plus aucune vente pas sue, plus aucun montant manquant : le total est exact.
export function compterPeriode(ventes, p) {
  const b = bornesPeriode(p);
  if (!Array.isArray(ventes) || !b) return null;
  const r = { n: 0, cts: 0, lues: 0, encadrees: 0, sansMontant: 0, pasSu: 0, ctsPasSu: 0, proches: 0, ctsProches: 0 };
  const seuil = new Date(Date.parse(`${b.de}T00:00:00Z`) - DELAI_VERSEMENT_MAX_J * 86400000).toISOString().slice(0, 10);
  for (const v of ventes) {
    if (!v) continue;
    const e = v.eur == null || v.eur === '' ? NaN : Number(v.eur);
    const c = Number.isFinite(e) ? Math.round(e * 100) : null;
    const f = fenetreVersement(v), ou = dansPeriode(f, p);
    if (ou === 'dehors') continue;
    if (c === null) r.sansMontant += 1;
    if (ou === 'dedans') { r.n += 1; r.cts += c || 0; if (f.lu) r.lues += 1; else r.encadrees += 1; continue; }
    r.pasSu += 1; r.ctsPasSu += c || 0;
    const jv = jourParis(v.vente);
    if (!jv || (jv >= seuil && jv <= b.a)) { r.proches += 1; r.ctsProches += c || 0; }
  }
  const { cts, ctsPasSu, ctsProches, ...n } = r;
  return { ...n, ca: cts / 100, caPasSu: ctsPasSu / 100, caProches: ctsProches / 100, complet: r.pasSu === 0 && r.sansMontant === 0 };
}
