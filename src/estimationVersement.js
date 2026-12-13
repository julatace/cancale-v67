// ══ LE CA D'UNE ANNÉE, ESTIMATION COMPRISE (13 déc., lot compta-estimation) ═══════════════════════════
// MESURÉ en production (lecture seule, 13 déc.) : un vendeur NEUF installe l'extension ; ses 214 ventes Vinted
// sont lues (67 vendues en 2025), mais le CA déclaré est daté au VERSEMENT (§5) et l'extension lit les dates
// une vente à la fois (≈ 20 par heure, les plus récentes d'abord) : 8 sur 214 lues ⇒ toutes ses ventes de 2025
// sont « à dater », dans AUCUN mois, et Compta montrait une année 2025 VIDE — comme cassée.
// DÉCISION DE JULIEN (13 déc., « Corrige tout ») :
//   1. Compta dit, ANNÉE PAR ANNÉE, où en est la lecture : « 12 ventes datées sur 67 · lecture en cours ».
//   2. Tant que la date de versement d'une vente finalisée n'est pas lue, elle est PLACÉE dans l'année (et le mois)
//      où elle a été VENDUE, marquée « estimation », et passe à sa vraie date dès qu'elle est lue.
// ⚠️ CE QUI NE BOUGE PAS (§5, intouchable) :
//   · la règle du CA déclaré (`ventesDeclarables`, daté au versement) et tout ce qui la lit : le montant
//     « à déclarer » de l'URSSAF, le registre « J'ai déclaré ce mois » (`vrm_urssaf_declare`), les seuils,
//     DAC7, `caAnnee` — AUCUN n'additionne une estimation ;
//   · une vente annulée, retournée, pas une vente (`PAS_UNE_VENTE`) n'est jamais finalisée ⇒ jamais « à dater »
//     ⇒ jamais estimée ; un compte exclu n'est dans aucune liste ; Leboncoin et eBay gardent leur règle ;
//   · jamais présenté complet : le total de l'année dit À CÔTÉ la part estimée (« dont 1 240 € estimés ») et
//     combien de ventes attendent leur date ; « pas su » reste « — ».
// UNE règle, UN propriétaire (§11) : ce module. La publication de Ventes (`vinted_urssaf_mois.aDater`, écrite par
// src/ecrans/Comptabilite.jsx) y prend `dateesAnnees` et `parMoisCa` ; l'écran Compta (src/composants/CaParAnnee.jsx)
// y lit l'année. Module PUR (aucun accès au navigateur) : exécuté tel quel par scripts/audit-compta-estimation.cjs.
import { valeurSue } from './sommeConnue.js';

const c = (x) => Math.round(Number(x) * 100);
const r2 = (x) => Math.round(x * 100) / 100;
const pad = (n) => String(n).padStart(2, '0');

// La date de VENTE d'une ligne de `ventesDeclarables` : `tsVente` (eBay, Vestiaire, importées), sinon `dateVente`
// (Vinted : la date de la commande) ; Leboncoin et « vendu ailleurs » sont DATÉS au jour de la vente (`ts`).
// Illisible ⇒ `null` (la vente n'est dans aucune année : jamais devinée).
export const tsVenteLigne = (l) => {
  if (!l) return null;
  if (typeof l.tsVente === 'number' && l.tsVente > 0) return l.tsVente;
  const d = Date.parse(l.dateVente || '');
  if (Number.isFinite(d) && d > 0) return d;
  if ((l.plateforme === 'Leboncoin' || l.plateforme === 'Ailleurs') && Number(l.ts) > 0) return Number(l.ts);
  return null;
};

// PUBLICATION (écran Ventes). Les ventes DATÉES (une date de versement lue, ou déclarées) par ANNÉE DE VENTE :
// `{ 'AAAA': n }`. Avec `aDater.annees[AAAA].n` (les mêmes ventes finalisées, sans date), le total de l'année.
export const dateesParAnnee = (lignes) => {
  const out = {};
  for (const l of (lignes || [])) {
    const t = tsVenteLigne(l);
    if (t == null) continue;
    const y = String(new Date(t).getFullYear());
    out[y] = (out[y] || 0) + 1;
  }
  return out;
};

// PUBLICATION (écran Ventes). Le montant des ventes À DATER par MOIS DE VENTE (`{ 'AAAA-MM': € }`) — le pendant
// en euros de `aDater.parMois` (le nombre) : c'est là que l'estimation les place.
export const caADaterParMois = (aDater) => {
  const out = {};
  for (const l of (aDater || [])) {
    if (!l || !Number.isFinite(Number(l.eur))) continue;
    const t = tsVenteLigne(l);
    if (t == null) continue;
    const d = new Date(t), k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
    out[k] = (out[k] || 0) + Number(l.eur);
  }
  for (const k of Object.keys(out)) out[k] = r2(out[k]);
  return out;
};

// Les années dont la publication parle (reçu daté, à dater, datées), la plus récente d'abord.
export const anneesPubliees = (ligne) => {
  const s = new Set();
  if (!ligne || typeof ligne !== 'object') return [];
  for (const m of (Array.isArray(ligne.mois) ? ligne.mois : [])) if (m && /^\d{4}-\d{2}$/.test(String(m.ym))) s.add(Number(String(m.ym).slice(0, 4)));
  const ad = ligne.aDater && typeof ligne.aDater === 'object' ? ligne.aDater : null;
  for (const k of Object.keys((ad && ad.annees) || {})) if (/^\d{4}$/.test(k)) s.add(Number(k));
  for (const k of Object.keys((ad && ad.dateesAnnees) || {})) if (/^\d{4}$/.test(k)) s.add(Number(k));
  return [...s].sort((a, b) => b - a);
};

// L'ANNÉE `annee` lue dans la ligne publiée (`vinted_urssaf_mois`). Rend `null` sans ligne (pas su — jamais 0), sinon :
//   dateC    le reçu DATÉ au versement (somme des mois de l'année), centimes — la règle §5, inchangée ;
//   estC     les ventes finalisées SANS date de versement VENDUES cette année (estimation), centimes ; estN leur nombre ;
//   totalC   dateC + estC (le total affiché, TOUJOURS avec « dont estC estimés » à côté quand estC > 0) ;
//   dateesN  les ventes vendues cette année qui ONT leur date (null : publication d'avant ce lot ⇒ « pas su ») ;
//   totalN   dateesN + estN (null si dateesN est pas su) ;
//   partiel  un site pas lu, un mois au chiffre illisible : le total est un minimum (« au moins ») ;
//   mois     les 12 mois : { ym, dateC (null : rien de daté), estC, estN } — estC null quand la publication
//            ne porte pas encore les montants par mois (`parMoisCa`) : « pas su », jamais 0.
export const estimationAnnee = (ligne, annee) => {
  if (!ligne || typeof ligne !== 'object' || !Array.isArray(ligne.mois)) return null;
  const Y = String(annee);
  const mois = Array.from({ length: 12 }, (_, i) => ({ ym: `${Y}-${pad(i + 1)}`, dateC: null, dateN: 0, estC: 0, estN: 0 }));
  let dateC = 0, illisibles = 0;
  for (const m of ligne.mois) {
    if (!m || typeof m.ym !== 'string' || m.ym.slice(0, 4) !== Y) continue;
    const i = Number(m.ym.slice(5, 7)) - 1;
    const v = valeurSue(m.ca);
    if (v == null) { illisibles += 1; continue; }
    dateC += c(v);
    if (i >= 0 && i < 12) { mois[i].dateC = (mois[i].dateC || 0) + c(v); mois[i].dateN += Number(m.n) || 0; }
  }
  const ad = ligne.aDater && typeof ligne.aDater === 'object' ? ligne.aDater : null;
  const q = ad && ad.annees && typeof ad.annees === 'object' ? ad.annees[Y] : null;
  const estN = q && Number(q.n) > 0 ? Number(q.n) : 0;
  const estC = estN && Number.isFinite(Number(q.ca)) ? c(q.ca) : 0;
  const pmC = ad && ad.parMoisCa && typeof ad.parMoisCa === 'object' ? ad.parMoisCa : null;
  const pmN = ad && ad.parMois && typeof ad.parMois === 'object' ? ad.parMois : {};
  for (const x of mois) {
    x.estN = Number(pmN[x.ym]) || 0;
    x.estC = pmC ? (Number.isFinite(Number(pmC[x.ym])) ? c(pmC[x.ym]) : 0) : (x.estN ? null : 0);
  }
  const dateesN = ad && ad.dateesAnnees && typeof ad.dateesAnnees === 'object' ? (Number(ad.dateesAnnees[Y]) || 0) : null;
  const src = ligne.sources && typeof ligne.sources === 'object' ? ligne.sources : {};
  const pasSu = Object.keys(src).filter((k) => src[k] === 'pasSu');
  // La part Vinted des ventes à dater (celles que l'extension date une par une : le délai se compte sur elles).
  const vintedN = q && q.par && q.par.Vinted && Number(q.par.Vinted.n) > 0 ? Number(q.par.Vinted.n) : 0;
  return {
    annee: Number(annee), dateC, estC, estN, vintedN, totalC: dateC + estC,
    dateesN, totalN: dateesN == null ? null : dateesN + estN,
    partiel: pasSu.length > 0 || illisibles > 0, pasSu, illisibles,
    complet: estN === 0, mois,
  };
};
