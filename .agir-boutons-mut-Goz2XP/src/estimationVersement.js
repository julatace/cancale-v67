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
// ⚠️ SEULES les ventes VINTED sont estimées : ce sont elles dont l'extension lit la date de versement une par une. Une
//    vente Leboncoin, eBay ou Vestiaire « à dater » garde sa règle d'avant (dans aucun mois) ; l'année qui en a se dit
//    « au moins » (partielle), jamais estimée.
// ⚠️ URSSAF (choix du 13 déc., écrit dans docs/passation/2026-12-13-compta-estimation.md) : le montant « à déclarer »
//    d'une période reste STRICT (les ventes datées seulement) ; l'estimation des mois de la période se dit À CÔTÉ
//    (« + 240 € estimés, pas comptés », `estimeSurMois`), jamais additionnée, jamais écrite dans le registre.
// UNE règle, UN propriétaire (§11) : ce module. La publication de Ventes (`vinted_urssaf_mois.aDater`, écrite par
// src/ecrans/Comptabilite.jsx) y prend `dateesAnnees` et `estMois` ; l'écran Compta (src/composants/CaParAnnee.jsx)
// y lit l'année, Déclarer y lit `estimeSurMois`. Module PUR (aucun accès au navigateur) : exécuté tel quel par
// scripts/audit-compta-estimation.cjs.
import { valeurSue } from './sommeConnue.js';
import { tsVenteADater } from './aDaterAnnee.js';

const c = (x) => Math.round(Number(x) * 100);
const pad = (n) => String(n).padStart(2, '0');
const ymDe = (t) => { const d = new Date(t); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; };

// La plateforme dont l'estimation est permise (voir en tête).
export const PLATEFORME_ESTIMEE = 'Vinted';

// La date de VENTE d'une ligne DATÉE de `ventesDeclarables` : `tsVente` (eBay, Vestiaire, importées), sinon `dateVente`
// (Vinted : la date de la commande) ; Leboncoin et « vendu ailleurs » sont DATÉS au jour de la vente (`ts`).
// Illisible ⇒ `null` (la vente n'est dans aucune année : jamais devinée).
export const tsVenteLigne = (l) => {
  if (!l) return null;
  const t = tsVenteADater(l);
  if (t != null) return t;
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

// PUBLICATION (écran Ventes). Les ventes VINTED À DATER par MOIS DE VENTE : `{ 'AAAA-MM': { n, ca } }` (ca en euros,
// au centime). C'est là que l'estimation les place. Les autres plateformes n'y sont jamais (voir en tête) ; une date
// de vente illisible non plus (jamais devinée).
export const estimationParMois = (aDater) => {
  const out = {};
  for (const l of (aDater || [])) {
    if (!l || l.plateforme !== PLATEFORME_ESTIMEE) continue;
    const v = valeurSue(l.eur);
    if (v == null) continue;
    const t = tsVenteADater(l);
    if (t == null) continue;
    const k = ymDe(t);
    const q = out[k] || (out[k] = { n: 0, c: 0 });
    q.n += 1; q.c += c(v);
  }
  const res = {};
  for (const k of Object.keys(out)) res[k] = { n: out[k].n, ca: out[k].c / 100 };
  return res;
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

const estMoisDe = (ligne) => {
  const ad = ligne && ligne.aDater && typeof ligne.aDater === 'object' ? ligne.aDater : null;
  return ad && ad.estMois && typeof ad.estMois === 'object' ? ad.estMois : null;
};

// L'ANNÉE `annee` lue dans la ligne publiée (`vinted_urssaf_mois`). Rend `null` sans ligne (pas su — jamais 0), sinon :
//   dateC    le reçu DATÉ au versement (somme des mois de l'année), centimes — la règle §5, inchangée ;
//   estC     les ventes Vinted finalisées SANS date de versement VENDUES cette année (estimation), centimes ; estN leur nombre ;
//   totalC   dateC + estC (le total affiché, TOUJOURS avec « dont estC estimés » à côté quand estC > 0) ;
//   autresN  les ventes à dater d'une autre plateforme vendues cette année : jamais estimées ⇒ le total est « au moins » ;
//   dateesN  les ventes vendues cette année qui ONT leur date (null : publication d'avant ce lot ⇒ « pas su ») ;
//   totalN   dateesN + estN + autresN (null si dateesN est pas su) ;
//   partiel  un site pas lu, un mois au chiffre illisible, des ventes d'un autre site à dater : le total est un minimum ;
//   mois     les 12 mois : { ym, dateC (null : rien de daté), estC, estN } — estC/estN null quand la publication ne porte
//            pas encore les mois estimés (`estMois`) : « pas su », jamais 0.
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
  const toutesN = q && Number(q.n) > 0 ? Number(q.n) : 0;
  const qv = q && q.par && q.par[PLATEFORME_ESTIMEE] ? q.par[PLATEFORME_ESTIMEE] : null;
  const estN = qv && Number(qv.n) > 0 ? Number(qv.n) : 0;
  const vEst = estN ? valeurSue(qv.ca) : 0;
  const estC = vEst == null ? 0 : c(vEst);
  const autresN = Math.max(0, toutesN - estN);
  const em = estMoisDe(ligne);
  for (const x of mois) {
    if (!em) { x.estN = null; x.estC = null; continue; }
    const e = em[x.ym];
    x.estN = e && Number(e.n) > 0 ? Number(e.n) : 0;
    const ve = e ? valeurSue(e.ca) : 0;
    x.estC = ve == null ? null : c(ve);
  }
  const dateesN = ad && ad.dateesAnnees && typeof ad.dateesAnnees === 'object' ? (Number(ad.dateesAnnees[Y]) || 0) : null;
  const src = ligne.sources && typeof ligne.sources === 'object' ? ligne.sources : {};
  const pasSu = Object.keys(src).filter((k) => src[k] === 'pasSu');
  return {
    annee: Number(annee), dateC, estC, estN, autresN, vintedN: estN, totalC: dateC + estC,
    dateesN, totalN: dateesN == null ? null : dateesN + toutesN,
    partiel: pasSu.length > 0 || illisibles > 0 || autresN > 0 || vEst == null, pasSu, illisibles,
    complet: toutesN === 0, mois,
  };
};

// L'ESTIMATION SUR LES MOIS D'UNE PÉRIODE URSSAF (`P.mois`) : `{ c, n }` (centimes, nombre) — À CÔTÉ du montant à
// déclarer, JAMAIS dedans (choix du 13 déc.). `null` : pas su (pas de ligne, ou publication sans `estMois`).
export const estimeSurMois = (ligne, listeMois) => {
  const em = estMoisDe(ligne);
  if (!em) return null;
  let cc = 0, n = 0;
  for (const ym of (listeMois || [])) {
    const e = em[ym];
    if (!e) continue;
    const v = valeurSue(e.ca);
    if (v == null) return null;
    cc += c(v); n += Number(e.n) || 0;
  }
  return { c: cc, n };
};
