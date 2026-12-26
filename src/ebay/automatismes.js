// ════════════════════════════════════════════════════════════════════════════
//  LES AUTOMATISMES eBAY (28 nov. 2026, lot ebay-automatismes) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien : « copie tous les concurrents, fais pareil pour eBay ». Ce que Sixbit, inkFrog, Vendoo, 3Dsellers et
// le Seller Hub font seuls, VRM le fait par l'API OFFICIELLE d'eBay (jamais l'extension), côté serveur :
//   E1 · la BAISSE PAR RÈGLE (−5/−10/−15 % après 7/14/30 j sans vente) — la MÊME règle que Vinted, Leboncoin et
//        Vestiaire (`baisseDue`, src/reglesAuto.js), plancher compris ;
//   E2 · l'OFFRE AUX OBSERVATEURS automatique (après N heures d'observateurs, −x %, une fois par annonce et par
//        période) — la même lecture que son clic (`jugerOffre`, api/_lib/ebay-offre.js) ;
//   E3 · la CONTRE-OFFRE PAR PALIERS (la règle `palierSuivant` de src/negociationPaliers.js, telle quelle) — jamais
//        une acceptation : c'est eBay qui accepte, à SON seuil (§3) ;
//   E4 · la REMISE EN VENTE des invendus (RelistFixedPriceItem : eBay recopie l'annonce, SKU `VRM-{n°}` compris) et
//        « Vendre un similaire » (un BROUILLON prérempli, sans N° : il choisit la paire, donc un nouveau N°) ;
//   E5 · le PRIX AJUSTÉ pour eBay (+x % pour couvrir les frais) : proposé à la publication, et le plancher des trois
//        moteurs est remonté d'autant (jamais descendu) ;
//   E6 · la MODIFICATION EN MASSE (cocher N annonces ⇒ −x %, un nouveau prix, ou la fin), récapitulatif puis SON
//        clic — le chemin `revise` / `terminerannonce` d'api/ebay.js, ligne par ligne.
// Chacun est ÉTEINT par défaut, réglé par compte eBay (page eBay › Automatismes), plafonné, journalisé.
//
// LE PLANCHER (jamais franchi) : le prix mini posé à côté du N°, sinon ta règle générale ; ni l'un ni l'autre ⇒ AUCUN
// geste automatique sur cette annonce. Il est PUBLIÉ par l'app (`vrm_planchers_ebay`, synchronisé, §11 : un
// propriétaire, des lecteurs) par N° (cleNum) — le serveur ne le recalcule jamais. L'annonce eBay désigne son N°
// par son SKU `VRM-{n°}` lu chez eBay (traduit par la numérotation 013) : jamais un titre (§5).
// Une publication de plus de 72 h ⇒ « plancher pas relu » ⇒ rien (« pas su » ne vaut pas « oui »).
//
// Ce module ne fait AUCUN appel : l'app (src/ebay/AutomatismesEbay.jsx, src/ecrans/Ebay.jsx) et le serveur
// (api/_lib/ebay-automatismes.js) l'importent. `scripts/audit-ebay-automatismes.cjs` l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { plancherBaisse } from '../reglesAuto.js';
import { regleGeneralePct } from '../plancherPrix.js';

// ── LES CHOIX (un toucher chacun, jamais une saisie libre) ──────────────────
export const BAISSE_PCT = Object.freeze([5, 10, 15]);
export const BAISSE_JOURS = Object.freeze([7, 14, 30]);
export const OFFRE_PCT = Object.freeze([5, 10, 15, 20]);
export const OFFRE_HEURES = Object.freeze([24, 48, 72]);
export const OFFRE_PERIODE_JOURS = Object.freeze([7, 14, 30]);
export const PALIERS_PRESETS = Object.freeze({ doux: Object.freeze([30, 60, 100]), standard: Object.freeze([50, 80, 100]), direct: Object.freeze([100]) });
export const RELANCE_PAR_JOUR = Object.freeze([3, 5, 10]);
export const MAJORATION_PCT = Object.freeze([0, 5, 8, 10, 12, 15]);
export const MASSE_PCT = Object.freeze([5, 10, 15, 20]);
export const MASSE_MAX = 25;                 // lignes par modification en masse
export const PLANCHERS_AGE_MAX_MS = 72 * 3600000;
export const MAJORATION_CLE = 'vrm_ebay_majoration';
export const PLANCHERS_CLE = 'vrm_planchers_ebay';
// (9 déc., lot vinted-vers-ebay) E8 · `vinted` : chaque NOUVELLE annonce Vinted publiée aussi sur eBay (src/ebay/vintedVersEbay.js).
export const VINTED_PCT = Object.freeze([0, 5, 10, 15, 20]);
export const MOTEURS = Object.freeze(['baisse', 'offres', 'paliers', 'relance', 'seuil', 'vinted', 'ia']);
// (22 déc., lot ebay-poli) `ia` : les réponses aux questions des acheteurs, le message des offres aux observateurs et la
// phrase des contre-offres (src/ebay/iaEbay.js) — ÉTEINT par défaut, un ton par compte.
export const IA_PROFILS = Object.freeze(['cordial', 'bref', 'chaleureux']);

export const DEFAUT = Object.freeze({
  baisse: Object.freeze({ actif: false, pct: 5, jours: 14 }),
  offres: Object.freeze({ actif: false, pct: 10, heures: 48, periode: 7 }),
  paliers: Object.freeze({ actif: false, preset: 'standard' }),
  relance: Object.freeze({ actif: false, parJour: 3, gratuitSeul: true }),
  seuil: Object.freeze({ actif: false }),
  // `depuis` : l'heure de l'allumage, posée par le SERVEUR seulement (jamais lue d'un navigateur) ; seules les annonces
  // Vinted mises en ligne après comptent.
  // (22 déc. soir, Julien : « tous les articles de ce compte-là, particulièrement Vinted, tu les mets tous sur eBay, et pas les
  // autres ») `sources` : LES COMPTES SOURCES, { [uidVinted]: true } — TOUS ÉTEINTS par défaut ; un compte absent n'envoie
  // jamais rien. `sourcesDepuis` / `stock` : posés par le SERVEUR seulement (l'heure où il a allumé ce compte ; l'heure où il
  // a CONFIRMÉ « mettre aussi les articles déjà en ligne »).
  vinted: Object.freeze({ actif: false, pct: 0, gratuitSeul: true, depuis: null, sources: Object.freeze({}), sourcesDepuis: Object.freeze({}), stock: Object.freeze({}) }),
  ia: Object.freeze({ actif: false, profil: 'cordial' }),
});

const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const dans = (liste, v, d) => (liste.includes(Number(v)) ? Number(v) : d);

// Les réglages d'UN compte, toujours complets (éteints par défaut ; une valeur hors des choix ⇒ le défaut).
export function reglagesCompte(brut) {
  const b = obj(brut) || {};
  const ba = obj(b.baisse) || {}, of = obj(b.offres) || {}, pa = obj(b.paliers) || {}, re = obj(b.relance) || {}, se = obj(b.seuil) || {}, vi = obj(b.vinted) || {}, ia = obj(b.ia) || {};
  return {
    baisse: { actif: ba.actif === true, pct: dans(BAISSE_PCT, ba.pct, DEFAUT.baisse.pct), jours: dans(BAISSE_JOURS, ba.jours, DEFAUT.baisse.jours) },
    offres: { actif: of.actif === true, pct: dans(OFFRE_PCT, of.pct, DEFAUT.offres.pct), heures: dans(OFFRE_HEURES, of.heures, DEFAUT.offres.heures), periode: dans(OFFRE_PERIODE_JOURS, of.periode, DEFAUT.offres.periode) },
    paliers: { actif: pa.actif === true, preset: Object.prototype.hasOwnProperty.call(PALIERS_PRESETS, pa.preset) ? pa.preset : DEFAUT.paliers.preset },
    relance: { actif: re.actif === true, parJour: dans(RELANCE_PAR_JOUR, re.parJour, DEFAUT.relance.parJour), gratuitSeul: re.gratuitSeul !== false },
    seuil: { actif: se.actif === true },
    vinted: { actif: vi.actif === true, pct: dans(VINTED_PCT, vi.pct, DEFAUT.vinted.pct), gratuitSeul: vi.gratuitSeul !== false,
      depuis: vi.actif === true && Number.isFinite(Number(vi.depuis)) && Number(vi.depuis) > 0 ? Number(vi.depuis) : null,
      sources: sourcesPropres(vi.sources), sourcesDepuis: heuresPropres(vi.sourcesDepuis, vi.sources), stock: heuresPropres(vi.stock, vi.sources) },
    ia: { actif: ia.actif === true, profil: IA_PROFILS.includes(ia.profil) ? ia.profil : DEFAUT.ia.profil },
  };
}
// Les réglages après SON geste (`maj` : { moteur: { champ: valeur } }) : seules les clés connues passent.
export function avecReglages(avant, maj) {
  const r = reglagesCompte(avant);
  const m = obj(maj) || {};
  const out = {};
  for (const k of MOTEURS) out[k] = { ...r[k], ...(obj(m[k]) || {}) };
  // (9 déc.) L'heure de l'allumage ne vient JAMAIS de son geste (ni du navigateur) : celle d'avant, que le serveur
  // remplace quand il allume (`regler`, api/_lib/ebay-automatismes.js).
  out.vinted.depuis = r.vinted.depuis;
  // (22 déc. soir) Les heures d'allumage d'un compte source et la confirmation du stock ne viennent JAMAIS du navigateur.
  out.vinted.sourcesDepuis = r.vinted.sourcesDepuis;
  out.vinted.stock = r.vinted.stock;
  if (obj(m.vinted) && obj(m.vinted.sources)) out.vinted.sources = { ...r.vinted.sources, ...m.vinted.sources };
  return reglagesCompte(out);
}
// ── (22 déc. soir) LES COMPTES SOURCES ──
const UID_SOURCE = /^\d{1,15}$/;
export function sourcesPropres(v) {
  const o = {};
  for (const [u, on] of Object.entries(obj(v) || {})) if (UID_SOURCE.test(u) && on === true) o[u] = true;
  return o;
}
function heuresPropres(v, sources) {
  const s = sourcesPropres(sources), o = {};
  for (const [u, t] of Object.entries(obj(v) || {})) if (s[u] && Number.isFinite(Number(t)) && Number(t) > 0) o[u] = Number(t);
  return o;
}
// Les comptes sources que SON geste ALLUME (le serveur exige sa confirmation et pose leur heure).
export const sourcesAllumees = (avant, apres) => Object.keys(reglagesCompte(apres).vinted.sources).filter((u) => !reglagesCompte(avant).vinted.sources[u]);
// Un moteur que SON geste ALLUME (éteint ⇒ allumé) : le serveur exige sa confirmation.
export const allumes = (avant, apres) => MOTEURS.filter((k) => !reglagesCompte(avant)[k].actif && reglagesCompte(apres)[k].actif);
export const unAllume = (r) => MOTEURS.some((k) => reglagesCompte(r)[k].actif);

// ── E1 : la règle de la baisse, sous la forme qu'attend `regleBaisseDe` (src/reglesAuto.js) ──
export const regleBaissePour = (r) => { const b = reglagesCompte(r).baisse; return { comptes: { ebay: { actif: b.actif, pct: b.pct, jours: b.jours } } }; };
// ── E3 : les réglages de paliers, sous la forme qu'attend `palierSuivant` (src/negociationPaliers.js) ──
export const reglagesPaliersPour = (r) => { const p = reglagesCompte(r).paliers; return { actif: p.actif, remiseMax: null, paliers: [...PALIERS_PRESETS[p.preset]], arrondi: true }; };

// ── E5 : LA MAJORATION eBAY ────────────────────────────────────────────────
// `vrm_ebay_majoration` = { v: 1, comptes: { [ref]: pct } } (ref : 'principal' ou la clé du compte).
export function majorationDe(v, ref) {
  const c = obj(obj(v) && v.comptes);
  // (22 déc., lot ebay-plus-22dec) SON choix de prix (src/ebay/prixMemeNet.js `choixPrixEbay`) : un autre choix que
  // « Prix Vinted + X % » ⇒ aucune majoration (le + x % rangé reste, pour le jour où il y revient).
  const m = obj(obj(v) && v.modes);
  if (m && typeof m[String(ref || 'principal')] === 'string' && m[String(ref || 'principal')] !== 'pct') return 0;
  return c ? dans(MAJORATION_PCT, c[String(ref || 'principal')], 0) : 0;
}
export function avecMajoration(v, ref, pct) {
  const c = { ...((obj(obj(v) && v.comptes)) || {}) };
  c[String(ref || 'principal')] = dans(MAJORATION_PCT, pct, 0);
  // (22 déc.) Les autres champs (son choix de prix `modes`, les frais publiés `frais`) sont gardés.
  return { ...(obj(v) || {}), v: 1, comptes: c };
}
// Le prix proposé pour eBay : le prix + x %, à l'euro SUPÉRIEUR (le prix ne descend jamais sous celui qu'il a choisi).
// Rend des euros, ou null (prix illisible).
export function prixMajore(prix, pct) {
  const p = Number(String(prix == null ? '' : prix).replace(',', '.'));
  if (!(Number.isFinite(p) && p > 0 && p < 100000)) return null;
  const k = dans(MAJORATION_PCT, pct, 0);
  if (!k) return Math.round(p * 100) / 100;
  return Math.ceil(Math.round(p * (100 + k)) / 100 - 1e-9);
}

// (28 nov., lot cote-entonnoir-prix) LE PRIX eBAY AJUSTÉ, PROPOSÉ AILLEURS QUE DANS LE FORMULAIRE eBAY (« Prix partout »,
// « Publier sur… ») : SEULEMENT pour eBay (les autres sites gardent leur prix), sur SON réglage par compte. Rend
// { prix, base, pct } (euros) — `pct` 0 ⇒ le prix tel quel — ou null (prix illisible). Le prix ajusté n'est jamais
// SOUS la base (arrondi à l'euro supérieur) : un plancher que la base respecte reste respecté ; la règle du plancher
// (`plancherBaisse` : prix mini, sinon ta règle générale) n'est pas touchée.
export function prixEbayAjuste(base, pct) {
  const b = Number(String(base == null ? '' : base).replace(',', '.'));
  if (!(Number.isFinite(b) && b > 0 && b < 100000)) return null;
  const k = dans(MAJORATION_PCT, pct, 0);
  const prix = prixMajore(b, k);
  if (prix == null) return null;
  return { prix: prix < b ? Math.round(b * 100) / 100 : prix, base: Math.round(b * 100) / 100, pct: k };
}

// ── LE PLANCHER ────────────────────────────────────────────────────────────
// Ce que l'app publie : `{ v: 1, at, parNum: { [cleNum]: [miniC|null, achatC|null] }, presents: [cleNum…] | null }`.
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const NUM_OK = /^([A-Z]{1,3})?\d{1,6}$/;
const centimes = (v) => { if (v == null || typeof v === 'object' || typeof v === 'boolean') return null; const t = String(v).replace(/\s|€/g, '').replace(',', '.'); if (!t) return null; const n = Number(t); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null; };
// LA PUBLICATION (côté app). `fiches` : `vinted_annonce_numeros` ; `achatParNum` : `vinted_buyprice_by_num` ;
// `physiques` : `vinted_nums_physiques` (les paires présentes, la liste de l'écran Annonces). Deux fiches au même N° ⇒ le
// plancher le PLUS HAUT (jamais le plus bas : un N° porté deux fois ne fait jamais baisser plus bas que l'une d'elles).
// (23 déc., Julien) `regle` : SA règle générale (`vrm_regle_prix`), publiée telle quelle ; l'achat reste un REPÈRE affiché, jamais un plancher.
export function planchersAPublier(fiches, achatParNum, physiques, maintenant = Date.now(), regle = null) {
  const parNum = {};
  const haut = (a, b) => (a == null ? b : b == null ? a : Math.max(a, b));
  for (const f of Object.values(obj(fiches) || {})) {
    if (!f || typeof f !== 'object') continue;
    const k = cleNum(f.numero);
    if (!k || !NUM_OK.test(k)) continue;
    const mini = centimes(f.min);
    const brut = f.buyPrice != null && String(f.buyPrice).trim() !== '' ? f.buyPrice : (obj(achatParNum) ? achatParNum[String(f.numero).trim()] : null);
    const achat = centimes(brut);
    if (mini == null && achat == null) continue;
    const a = parNum[k] || [null, null];
    parNum[k] = [haut(a[0], mini), haut(a[1], achat)];
  }
  // Un achat rangé sous un N° sans fiche (paire achetée, pas encore sur Vinted) compte aussi.
  for (const [n, v] of Object.entries(obj(achatParNum) || {})) {
    const k = cleNum(n); const achat = centimes(v);
    if (!k || !NUM_OK.test(k) || achat == null) continue;
    const a = parNum[k] || [null, null];
    parNum[k] = [a[0], haut(a[1], achat)];
  }
  const p = obj(physiques);
  // Les paires EN VENTE quelque part (Vinted, Leboncoin, une autre annonce eBay) : la preuve qu'elle est chez lui.
  // `enVente` (publié avec la liste par l'écran Annonces) ; absent ⇒ null (pas su : aucune remise en vente auto).
  const ev = p && Array.isArray(p.enVente) ? p.enVente : null;
  const presents = ev ? [...new Set(ev.map(cleNum).filter((k) => k && NUM_OK.test(k)))].sort() : null;
  const rg = regleGeneralePct(regle) != null ? { v: 1, pct: regleGeneralePct(regle) } : null;
  return { v: 1, at: maintenant, parNum, presents, presentsAt: ev && Number(p.at) > 0 ? Number(p.at) : null, regle: rg };
}
// Deux publications disent-elles la même chose (sans l'heure) ? L'app ne republie que si quelque chose change, ou après 12 h.
export const memesPlanchers = (a, b) => !!(obj(a) && obj(b)) && JSON.stringify([a.parNum, a.presents, a.regle || null]) === JSON.stringify([b.parNum, b.presents, b.regle || null]);
// LA LECTURE (côté serveur) : null si la publication peut servir, sinon pourquoi (rien ne bouge).
export function planchersDit(pub, maintenant = Date.now()) {
  const p = obj(pub);
  if (!p || p.v !== 1 || !obj(p.parNum)) return 'absent';
  const at = Number(p.at);
  if (!Number.isFinite(at) || maintenant - at > PLANCHERS_AGE_MAX_MS || at > maintenant + 120000) return 'perime';
  return null;
}
// Le plancher eBay d'un N° (centimes) : la règle `plancherBaisse` (prix mini, remonté de la majoration eBay, arrondi au
// centime SUPÉRIEUR ; sinon SA règle générale sur le prix eBay affiché `prixC` — 23 déc. : l'achat + 10 % est RETIRÉ).
// null = aucun plancher ⇒ aucun geste automatique.
export function plancherEbay(pub, num, majPct = 0, prixC = null) {
  const p = obj(pub);
  const e = p && obj(p.parNum) ? p.parNum[cleNum(num)] : null;
  const k = dans(MAJORATION_PCT, majPct, 0);
  const mini = Array.isArray(e) && e[0] != null ? plancherBaisse({ min: e[0] / 100 }, null) : null;
  if (mini && Number.isInteger(mini.c) && mini.c > 0) return { c: k ? Math.ceil(mini.c * (100 + k) / 100) : mini.c, de: mini.de, majoration: k };
  if (!p || !p.regle || !Number.isInteger(prixC) || prixC <= 0) return null;
  const r = plancherBaisse({}, { prixC, regle: p.regle });
  return r && Number.isInteger(r.c) && r.c > 0 ? { c: r.c, de: r.de, majoration: 0 } : null;
}
// La paire est-elle prouvée chez lui (en vente ailleurs) ? true · false · null (pas su).
export function presente(pub, num, maintenant = Date.now()) {
  const p = obj(pub);
  if (!p || !Array.isArray(p.presents)) return null;
  const at = Number(p.presentsAt);
  if (!Number.isFinite(at) || maintenant - at > 48 * 3600000) return null;
  return p.presents.includes(cleNum(num));
}

// ── E6 : UNE LIGNE DE LA MODIFICATION EN MASSE (le récapitulatif ET la route, la même règle) ──
// `op` : 'pct' (−x %) · 'prix' (un nouveau prix) · 'fin' (terminer). `prixC` : le prix lu (centimes) ;
// `plancher` : { c } ou null. Rend { ok, apresC, raison } — sous le plancher ⇒ refusée (jamais remontée en silence).
export function ligneMasse({ op, prixC, valeur, plancher }) {
  if (op === 'fin') return { ok: true, apresC: null };
  if (!Number.isInteger(prixC) || prixC <= 0) return { ok: false, raison: 'prix-pas-lu' };
  let v;
  if (op === 'pct') { const k = Number(valeur); if (!MASSE_PCT.includes(k)) return { ok: false, raison: 'pct' }; v = Math.floor(prixC * (100 - k) / 100); }
  else if (op === 'prix') { v = centimes(valeur); if (v == null) return { ok: false, raison: 'prix' }; }
  else return { ok: false, raison: 'op' };
  if (v < 100) return { ok: false, raison: 'trop-bas', apresC: v };
  if (v === prixC) return { ok: false, raison: 'inchange', apresC: v };
  if (plancher && Number.isInteger(plancher.c) && v < plancher.c) return { ok: false, raison: 'sous-plancher', apresC: v, plancherC: plancher.c };
  return { ok: true, apresC: v };
}

// ── LE JOURNAL (ce qui a été fait en son nom, lu sur la page) ──────────────
export const JOURNAL_MAX = 300;
export const ETATS_JOURNAL = Object.freeze(['fait', 'incertain', 'refuse', 'saute']);

// ── E7 (4 déc., chantier F1 « offres acceptées seules ») : LE SEUIL NATIF D'eBAY = SON PRIX MINI ──────────────────
// Allumé (Réglages → Offres acceptées seules, SA confirmation « une offre acceptée vend la paire »), le passage pose
// `BestOfferAutoAcceptPrice` = le prix mini du N° (SKU `VRM-{n°}`), remonté de la majoration eBay comme le plancher :
// c'est eBAY qui accepte (§3), VRM n'appelle aucune route d'acceptation. PAS DE PRIX MINI ⇒ RIEN (ta règle générale ne
// fait jamais accepter). Une règle posée par SON clic (autre montant, pas posée par VRM) n'est JAMAIS remplacée.
// Éteint (ou le prix mini retiré) : la règle que VRM a posée est RETIRÉE, seulement si eBay montre encore SON montant.
// Le seuil voulu d'un N° (centimes) : null sans prix mini.
export function seuilMiniEbay(pub, num, majPct = 0) {
  const p = obj(pub);
  const e = p && obj(p.parNum) ? p.parNum[cleNum(num)] : null;
  if (!Array.isArray(e) || !(Number.isInteger(e[0]) && e[0] > 0)) return null;
  const k = dans(MAJORATION_PCT, majPct, 0);
  return k ? Math.ceil(e[0] * (100 + k) / 100) : e[0];
}
// LA DÉCISION sur UNE annonce RELUE chez eBay. `lu` : { prixC, accepteC (null = aucune), refuseC (null = aucun) } ;
// `voulu` : centimes ou null (éteint / sans mini) ; `notre` : le dernier montant que VRM a posé (centimes) ou null.
// Rend { quoi: 'poser'|'retirer'|null, raison }.
export function jugerSeuil({ lu, voulu, notre }) {
  if (!lu || !(Number.isInteger(lu.prixC) && lu.prixC > 0)) return { quoi: null, raison: 'pas-relue' };
  const a = Number.isInteger(lu.accepteC) ? lu.accepteC : null;
  const n = Number.isInteger(notre) ? notre : null;
  const aNous = a != null && n != null && a === n;
  if (voulu == null) return aNous ? { quoi: 'retirer', raison: 'eteint' } : { quoi: null, raison: a == null ? 'rien-pose' : 'regle-a-toi' };
  if (a === voulu) return { quoi: null, raison: 'deja' };
  if (a != null && !aNous) return { quoi: null, raison: 'regle-a-toi' };
  if (voulu >= lu.prixC) return { quoi: aNous ? 'retirer' : null, raison: 'mini-au-prix' };
  if (Number.isInteger(lu.refuseC) && lu.refuseC >= voulu) return { quoi: null, raison: 'refus-au-dessus' };
  return { quoi: 'poser', raison: a == null ? 'nouvelle' : 'mini-change' };
}
// Des règles posées par VRM restent-elles à retirer (moteur éteint) ? Le passage doit alors visiter le compte.
export const seuilsARetirer = (c) => !!c && !reglagesCompte(c.reglages).seuil.actif && Object.values(obj(c.seuils) || {}).some((x) => obj(x) && Number.isInteger(x.c) && ['fait', 'incertain', 'en-cours'].includes(x.etat));
