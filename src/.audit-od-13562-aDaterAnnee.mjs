// ══ UNE VENTE « À DATER » VENDUE CETTE ANNÉE EST REÇUE CETTE ANNÉE (6 nov.) ══
// MESURÉ sur sa base (lecture seule, 6 nov.) : 1 772 ventes Vinted finalisées
// n'ont pas de date de versement (« à dater ») — toutes d'un même compte, vendues
// de mai 2025 à juin 2026. Le CA de l'année (seuils TVA et micro, revenus, DAC7)
// ne les comptait nulle part : « Reçu en 2026 : au moins 13 786 € » quand ses
// ventes finalisées de 2026 pèsent quatre fois plus, et la jauge de TVA à 16 %.
// ⚠️ CE N'EST PAS UNE DATE DEVINÉE. Le versement d'une vente finalisée tombe
//    entre sa VENTE et l'instant où on la LIT finalisée (on ne finalise pas une
//    vente avant de l'avoir faite, ni après l'avoir lue finalisée). Vendue en
//    2026 et lue finalisée en 2026 ⇒ versée en 2026 : c'est PROUVÉ pour l'ANNÉE.
//    Pour le MOIS, rien n'est prouvé : la vente reste « à dater », dans aucun
//    mois (§5, le CA déclaré daté au versement), et dite.
// ⚠️ Vendue l'année d'AVANT (ou date de vente illisible) : le versement peut
//    être de l'une ou l'autre année ⇒ toujours « au moins », nommée.
// Règle PURE (aucun accès au navigateur) : l'écran Ventes (publication de
// `vinted_urssaf_mois.aDater.annees`), Compta (src/microEntreprise.js,
// src/seuilsAnnee.js, src/dac7Comptes.js) et `scripts/audit-onglets-d.cjs`
// l'appellent (§11 : une règle, un propriétaire).

const anneeDe = (t) => Number(jourParis(new Date(t).toISOString()).slice(0, 4)) || new Date(t).getFullYear();   // l'année de PARIS

// ⚠️ (27 déc., Julien : « aucune rigueur dans les calculs, le plafond de la micro 9 % ») LA RÈGLE EST CELLE DE src/versementPeriode.js, la seule :
//    versement ≥ vente, et ≤ l'instant où la liste a dit « finalisée ». Les deux dans la même année ⇒ PROUVÉ. Une année PASSÉE dont on n'a
//    pas gardé cette vue : la borne haute est le plus long délai admis (`DELAI_VERSEMENT_MAX_J`, 45 j ; mesuré sur 504 ventes : 34 au plus,
//    9 de médiane). Vendue le 20 août 2025 et finalisée ⇒ 2025 ; vendue le 10 décembre ⇒ l'une ou l'autre année : « à dater », dite.
import { jourParis } from './versementReleve.js';
import { fenetreVersement, dansPeriode, DELAI_VERSEMENT_MAX_J } from './versementPeriode.js';

// L'année SÛRE du versement d'une vente finalisée sans date de versement, sinon `null`. `vueA` : la première vue « finalisée » si on l'a.
export const anneeSureDeVente = (tsVente, tsLecture, vueA = null) => {
  const v = Number(tsVente), l = Number(tsLecture);
  if (!(v > 0) || !(l > 0) || v > l) return null;
  const y = String(anneeDe(v)), iso = (t) => new Date(t).toISOString(), dit = (a) => dansPeriode(fenetreVersement({ vente: iso(v), vueA: iso(a) }), y) === 'dedans', vu = Date.parse(vueA || '');
  return dit(vu > 0 && vu < l ? vu : l) || dit(Math.min(l, v + DELAI_VERSEMENT_MAX_J * 86400000)) ? Number(y) : null;
};
// La même question pour une ligne « à dater » de `ventesDeclarables`, avec la preuve d'une lecture faite pendant l'année finie.
export const anneeVersee = (l, { prouve = null, vues = null, maintenant = Date.now() } = {}) => {
  const y = anneeSureDeVente(tsVenteADater(l), maintenant, vues && l && l.plateforme === 'Vinted' ? vues.get(txDe(l)) : null);
  return y != null ? y : prouveeParLecture(l, prouve);
};
// TOUTES les ventes à dater, réparties une seule fois :
//   · `sures[AAAA]` : comptées dans l'année AAAA (la base du plafond micro, de la TVA, de DAC7, des cotisations et du reste) ;
//   · `peut[AAAA]`  : elles PEUVENT être de AAAA (vendues en AAAA ou l'année d'avant, pas sûres) : jamais comptées, dites ;
//   · `sansDate`    : date de vente illisible (peut être de n'importe quelle année).
export const repartirADater = (aDater, { prouve = null, vues = null, maintenant = Date.now() } = {}) => {
  const sur = [], doute = {}, Y = anneeDe(maintenant); let sansDate = 0;
  for (const l of (aDater || [])) {
    if (!l || !Number.isFinite(caLigneADater(l))) continue;
    const t = tsVenteADater(l); if (t == null) { sansDate += 1; continue; }
    if (anneeVersee(l, { prouve, vues, maintenant }) != null) { sur.push(l); continue; }
    for (const y of [anneeDe(t), anneeDe(t) + 1]) if (y <= Y) (doute[y] || (doute[y] = [])).push(l);
  }
  return { sures: aDaterParAnnee(sur).annees, peut: Object.fromEntries(Object.entries(doute).map(([y, L]) => { const q = { n: 0, ca: 0, par: {} }; for (const l of L) { const v = caLigneADater(l), p = q.par[l.plateforme] || (q.par[l.plateforme] = { n: 0, ca: 0 }); q.n += 1; q.ca += v; p.n += 1; p.ca += v; } q.ca = r2(q.ca); for (const p of Object.values(q.par)) p.ca = r2(p.ca); return [y, q]; })), sansDate };
};

// La date de VENTE d'une ligne « à dater » de `ventesDeclarables` (Vinted :
// `dateVente`, la date de la commande). Illisible ⇒ `null`.
export const tsVenteADater = (l) => {
  if (!l) return null;
  const t = typeof l.tsVente === 'number' ? l.tsVente : Date.parse(l.dateVente || '');
  return Number.isFinite(t) && t > 0 ? t : null;
};

const r2 = (x) => Math.round(x * 100) / 100;
// Le montant d'une ligne « à dater » : le PRIX DE VENTE (`ca`, avant les frais du site) quand il existe, comme dans les mois.
const caLigneADater = (l) => { const v = l && l.ca != null ? l.ca : l && l.eur; return v == null ? NaN : Number(v); };

// Ce que la publication (`vinted_urssaf_mois.aDater`) ajoute : les ventes à dater
// réparties par ANNÉE DE VENTE (`annees[AAAA] = { n, ca, par: { plateforme: { n, ca } } }`),
// et la période où elles ont été vendues (`de`, `a` : ms ; `sansDate` : date illisible).
export const aDaterParAnnee = (aDater) => {
  const annees = {};
  let de = null, a = null, sansDate = 0;
  for (const l of (aDater || [])) {
    const v = caLigneADater(l); if (!l || !Number.isFinite(v)) continue;
    const t = tsVenteADater(l);
    if (t == null) { sansDate += 1; continue; }
    if (de == null || t < de) de = t;
    if (a == null || t > a) a = t;
    const y = String(anneeDe(t));
    const q = annees[y] || (annees[y] = { n: 0, ca: 0, par: {} });
    q.n += 1; q.ca += v;
    const p = q.par[l.plateforme] || (q.par[l.plateforme] = { n: 0, ca: 0 });
    p.n += 1; p.ca += v;
  }
  for (const q of Object.values(annees)) { q.ca = r2(q.ca); for (const p of Object.values(q.par)) p.ca = r2(p.ca); }
  return { annees, de, a, sansDate };
};

// ── (27 déc., chiffres) LE 1er JANVIER N'EFFACE PAS LA PREUVE DE L'ANNÉE FINIE ──────────────────────────────
// MESURÉ sur une copie réelle : 888 ventes de 2026 sans date de versement, prouvées « reçues en 2026 » parce qu'on les
// lit finalisées en 2026. Le 1er janvier 2027, l'instant de lecture change d'année : les 37 500 € sortaient du CA 2026,
// au moment même où il le déclare. La lecture de décembre, elle, a bien eu lieu : on en garde ce qu'il faut pour la rejouer.
//   suivi   { y, u: { compte: [vente la plus ancienne lue, la plus récente] (ms) }, o: [transactions vendues en y, PAS encore finalisées] }
//           écrit à chaque publication ; il change seulement quand les ventes changent.
//   prouve  { 'AAAA': { u, o } } : le dernier `suivi` publié pendant l'année AAAA, figé au changement d'année.
// Une vente Vinted « à dater » vendue en AAAA est alors versée en AAAA si cette lecture-là la voyait déjà finalisée :
// vendue entre la plus ancienne et la plus récente vente lues de SON compte, et absente des ventes en cours. Sinon : « au moins ».
const txDe = (l) => String((l && l.id) || '').replace(/^vinted:/, '');
export const suiviAnnee = (ventes, { finie = () => false, perdue = () => false, uidDe = () => '', maintenant = Date.now() } = {}) => {
  const y = anneeDe(maintenant), u = {}, o = [];
  for (const v of (ventes || [])) {
    if (!v) continue;
    const uid = String(uidDe(v) || ''), t = Date.parse(v.date || '');
    if (!uid || !(t > 0)) continue;
    const b = u[uid] || (u[uid] = [t, t]); if (t < b[0]) b[0] = t; if (t > b[1]) b[1] = t;
    if (anneeDe(t) === y && v.transaction_id != null && !finie(v) && !perdue(v)) o.push(String(v.transaction_id));
  }
  return { y, u, o: o.sort() };
};
export const preuvesAnnees = (avant, maintenant = Date.now()) => {
  const ad = (avant && avant.aDater) || {}, out = {};
  const Y = anneeDe(maintenant);
  for (const [k, q] of Object.entries(ad.prouve && typeof ad.prouve === 'object' ? ad.prouve : {})) if (Number(k) < Y && Number(k) >= Y - 3 && q) out[k] = q;
  const s = ad.suivi, at = Number(avant && avant.at);
  if (s && at > 0 && s.y === anneeDe(at) && s.y < Y && s.u && Array.isArray(s.o)) out[String(s.y)] = { u: s.u, o: s.o };
  return Object.keys(out).length ? out : null;
};
export const prouveeParLecture = (l, prouve) => {
  if (!l || l.plateforme !== 'Vinted' || !prouve) return null;
  const t = tsVenteADater(l);
  if (t == null) return null;
  const y = anneeDe(t), q = prouve[String(y)], b = q && q.u ? q.u[String(l.compteVinted || '')] : null;
  return Array.isArray(b) && t >= b[0] && t <= b[1] && Array.isArray(q.o) && !q.o.includes(txDe(l)) ? y : null;
};

// La part PROUVÉE de l'année dans une ligne publiée : lue par `caAnnee`
// (src/microEntreprise.js, qui la porte — sa copie d'audit n'a pas d'import).
export { aDaterSurDansAnnee } from './.audit-od-13562-microEntreprise.mjs';

// « vendues de mai 2025 à juin 2026 » : la période des ventes à dater, en mots.
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const moisAn = (t) => { const d = new Date(t); return `${MOIS[d.getMonth()]} ${d.getFullYear()}`; };
export const periodeADater = (ad) => {
  if (!ad || !(Number(ad.de) > 0) || !(Number(ad.a) > 0)) return '';
  const a = moisAn(Number(ad.de)), b = moisAn(Number(ad.a));
  return a === b ? `vendues en ${a}` : `vendues de ${a} à ${b}`;
};
