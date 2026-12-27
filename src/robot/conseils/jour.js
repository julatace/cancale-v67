// ══════════════════════════════════════════════════════════════════════════════
//  LE CONSEIL DU JOUR DU ROBOT ET LE BILAN DU LUNDI (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « il vient donner des conseils » ; « il faut que ce soit intelligent ». Le robot donne AU PLUS UN
//  conseil par jour, DANS SA ZONE (la rangée du robot de Ma journée et la feuille « Demander au robot » — jamais en
//  surimpression), tiré des DONNÉES RÉELLES, chacun avec SON geste (un écran qui existe, ouvert sur SON toucher).
//  §2.10 « pratique, pas chiant » :
//    · « Plus tard » ⇒ pas avant 7 jours ; « Ne plus me le dire » ⇒ jamais plus (ce conseil) ;
//    · un conseil vu aujourd'hui RESTE le conseil du jour (aucun autre ce jour-là, même écarté) ;
//    · le lundi, le BILAN DE LA SEMAINE tient lieu de conseil du jour (son action conseillée est LE conseil) ;
//    · le robot qui guide (src/robot/guide.js, l'île) a déjà dit un conseil aujourd'hui ⇒ pas de second (`autreDitAujourdhui`) ;
//    · la mémoire `vrm_robot_conseil_jour` est synchronisée (SYNC_KEYS) : la même d'un appareil à l'autre ;
//    · pas de chiffre ⇒ pas de conseil : chaque règle ne lit QU'UNE publication d'un écran propriétaire (ou `saisonDe`) ;
//      absente, périmée ou illisible ⇒ silence.
//  LISTE FERMÉE (`CONSEILS_JOUR`), une règle pure par conseil. LISTE NOIRE (`LISTE_NOIRE`, refus de Julien du 11 oct.,
//  CLAUDE.md §3) : jamais dite, même ajoutée au catalogue par erreur (`choisirConseil` la filtre).
//  L'IA ne sert qu'à FORMULER (facultatif) : le chiffre et le geste viennent d'ici. PUR : scripts/audit-robot-ia.cjs.
// ══════════════════════════════════════════════════════════════════════════════
import { jourParis, jourDecale } from '../../dateParis.js';
import { gestesSemaine } from '../../gestesSemaine.js';
import { sujetDe, colisSurs } from '../parole.js';

export const LIGNE_CONSEIL_JOUR = 'vrm_robot_conseil_jour';
export const PLUS_TARD_JOURS = 7;
const J = 86400e3;
const FRAIS_COLIS_MS = 12 * 3600e3, FRAIS_2J = 2 * J, FRAIS_3J = 3 * J;

// Refus de Julien du 11 oct. (CLAUDE.md §3) et les cartes de reproche (§2.10) : JAMAIS un conseil du robot.
// (22 déc.) « saisonnalité » en est SORTIE pour le robot seulement (le conseil `saison`, mesuré : ./saison.js).
export const LISTE_NOIRE = Object.freeze(['messages-sans-reponse', 'evaluations', 'achat-jamais-arrive', 'argent-bloque', 'bonne-affaire',
  'imprimer-journee', 'widget-enrichi', 'sauvegarde-hebdo', 'resume-soir', 'resume-matin', 'acheteurs-fideles', 'prix-conseille', 'etiquettes-qr']);

const entier = (x) => (x !== null && x !== '' && Number.isFinite(Number(x)) ? Math.round(Number(x)) : null);
const frais = (p, ms, t) => !!p && typeof p === 'object' && Number.isFinite(Number(p.at)) && t - Number(p.at) < ms && t - Number(p.at) > -ms;

// ── LE CATALOGUE : { id, geste (tab), juger(donnees, maintenant) → null | { ev, v } } ───────────────────────────────
//   donnees = { colis: vrm_colis_aposter, republier: vrm_republier_proposees, stock: vrm_stats_stock, saison: saisonDe(…),
//               prixBas: partentTropVite(…) }
export const CONSEILS_JOUR = Object.freeze([
  // Des colis à déposer avant demain : la date limite LUE (l'e-mail du bordereau), jamais une estimation (§5).
  { id: 'colis-demain', geste: 'cat_bord', vif: true, juger: (d, t) => {
    const p = d.colis;
    if (!frais(p, FRAIS_COLIS_MS, t) || !Array.isArray(p.liste)) return null;
    const demain = jourDecale(jourParis(t), 1);
    const n = colisSurs(p, d.ventesFraiches || (() => false)).filter((c) => !c.estimee && String(c.jour || '').slice(0, 10) === demain).length;
    return n > 0 ? { ev: demain + ':' + n, v: { n } } : null;
  } },
  // La saison mesurée de SES ventes (./saison.js) : rien sans un écart net sur un an de données.
  { id: 'saison', geste: 'republier', juger: (d) => {
    const s = d.saison;
    if (!s || typeof s.famille !== 'string' || !(Number(s.ratio) >= 1.6) || !Number.isInteger(s.mois)) return null;
    return { ev: `${s.famille}:${s.mois}`, v: { famille: s.famille, mois: s.mois, ratio: s.ratio } };
  } },
  // Ce qui part trop vite (./prixBas.js) : le geste est un RÉGLAGE pour les PROCHAINES annonces ('prix-prochaines'),
  // jamais une hausse d'une annonce en ligne.
  { id: 'prix-bas', geste: 'prix-prochaines', juger: (d) => {
    const g = d.prixBas;
    if (!g || !g.marque || !g.famille || !(Number(g.n) >= 5) || !Number.isFinite(Number(g.mediane))) return null;
    return { ev: `${g.cle}:${g.taille || ''}`, v: { marque: g.marque, famille: g.famille, taille: g.taille || '', n: g.n, mediane: g.mediane, medianeVendeur: g.medianeVendeur, hausse: g.hausse } };
  } },
  // Des articles que la règle « à republier » propose (Annonces, `quoiRepublier`, publiée `vrm_republier_proposees`).
  { id: 'republier', geste: 'republier', vif: true, juger: (d, t) => {
    const p = d.republier; const n = p ? entier(p.n) : null;
    return frais(p, FRAIS_2J, t) && n >= 3 ? { ev: 'n' + Math.min(n, 99), v: { n } } : null;
  } },
  // En ligne depuis 60 jours ou plus (`stockQuiDort`, publiée `vrm_stats_stock`) : « au moins » si des dates manquent.
  { id: 'dorment-60', geste: 'annonces', vif: true, juger: (d, t) => {
    const p = d.stock;
    const s = frais(p, FRAIS_3J, t) && p.dort && p.dort.seuils ? p.dort.seuils[60] : null;
    const n = s ? entier(s.n) : null;
    if (!(n >= 3)) return null;
    return { ev: 'n' + Math.min(n, 99), v: { n, auMoins: Number(p.dort.datesConnues) < Number(p.dort.total) } };
  } },
]);
export const IDS_CONSEILS = Object.freeze(CONSEILS_JOUR.map((c) => c.id));

// ── LA MÉMOIRE ───────────────────────────────────────────────────────────────────────────────────────────────────────
// { v: 1, jour: { j, id, ev, v, geste } , m: { [id]: { etat: 'plustard'|'jamais'|'fait', at } }, lundi: { lu }, reglages: { lundi } }
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export function normaliserMemoire(m) {
  const x = obj(m);
  return { v: 1, jour: obj(x.jour), m: obj(x.m), lundi: obj(x.lundi), reglages: obj(x.reglages), prixDepart: obj(x.prixDepart) };
}
const barre = (m, id, t) => {
  const e = m.m[id];
  if (!e) return false;
  if (e.etat === 'jamais') return true;
  if (e.etat === 'plustard') return t - Number(e.at || 0) < PLUS_TARD_JOURS * J;
  return false;
};

// LE CHOIX. `memoire` undefined ⇒ pas encore lue (rien n'est dit : un autre appareil a peut-être déjà parlé).
// Rend { conseil: { id, geste, v, ev } | null, memoire } — la mémoire avec le conseil du jour posé (à écrire si changée).
export function choisirConseil({ donnees = {}, memoire, maintenant = Date.now(), catalogue = CONSEILS_JOUR, lundi = false, autreDitAujourdhui = false, dejaDits = null } = {}) {
  if (memoire === undefined) return { conseil: null, memoire };
  const m = normaliserMemoire(memoire);
  const j = jourParis(maintenant);
  if (m.jour.j === j) {
    // Déjà choisi aujourd'hui : le même, tant qu'il n'est pas écarté ; jamais un autre.
    const id = m.jour.id;
    const faitAuj = !!m.m[id] && m.m[id].etat === 'fait' && jourParis(Number(m.m[id].at)) === j;
    if (!id || id === 'lundi' || LISTE_NOIRE.includes(id) || barre(m, id, maintenant) || faitAuj) return { conseil: null, memoire: m };
    // (26 déc., <robot-parle-vrai>) … tant qu'il est VRAI : les colis déposés à midi, « 3 colis à déposer avant demain » restait affiché
    // toute la journée. Une règle qui lit une publication (`vif`) est rejugée ; plus vraie ⇒ rien, et le nombre suit.
    const regle = (Array.isArray(catalogue) ? catalogue : []).find((c) => c && c.id === id);
    if (regle && regle.vif) {
      let r = null; try { r = regle.juger(donnees || {}, maintenant); } catch (_) { r = null; }
      return { conseil: r ? { id, geste: m.jour.geste, v: obj(r.v), ev: m.jour.ev } : null, memoire: m };
    }
    return { conseil: { id, geste: m.jour.geste, v: obj(m.jour.v), ev: m.jour.ev }, memoire: m };
  }
  if (lundi) return { conseil: null, memoire: { ...m, jour: { j, id: 'lundi' } } };
  if (autreDitAujourdhui) return { conseil: null, memoire: m };
  for (const c of Array.isArray(catalogue) ? catalogue : []) {
    if (!c || !c.id || LISTE_NOIRE.includes(c.id) || barre(m, c.id, maintenant)) continue;
    if (dejaDits && dejaDits.has(sujetDe(c.id))) continue;   // (26 déc.) « à envoyer » déjà dit aujourd'hui par une autre voix
    let r = null;
    try { r = c.juger(donnees || {}, maintenant); } catch (_) { r = null; }
    if (!r) continue;
    const conseil = { id: c.id, geste: c.geste, v: obj(r.v), ev: String(r.ev || '') };
    return { conseil, memoire: { ...m, jour: { j, id: c.id, ev: conseil.ev, v: conseil.v, geste: c.geste } } };
  }
  return { conseil: null, memoire: m };
}

// SA réponse : 'plustard' · 'jamais' · 'fait' (il a touché le geste).
export function repondreConseil(memoire, id, etat, maintenant = Date.now()) {
  const m = normaliserMemoire(memoire);
  if (!id || !['plustard', 'jamais', 'fait'].includes(etat)) return m;
  if (m.m[id] && m.m[id].etat === 'jamais') return m;   // « Ne plus me le dire » est définitif
  return { ...m, m: { ...m.m, [id]: { etat, at: maintenant } } };
}

// ── LE BILAN DU LUNDI ────────────────────────────────────────────────────────────────────────────────────────────────
// Le lundi (heure de Paris), le robot présente le bilan de la semaine PASSÉE — le MÊME que l'e-mail du dimanche/lundi
// (api/_lib/bilan-semaine.js) et l'écran « Ma semaine » : ses chiffres viennent de `maSemaine` (src/maSemaine.js, qui
// borne comme le serveur et compte par `journalSemaine`), « qui dorment » de `dormentDe`, l'action conseillée de
// `gestesSemaine` (src/gestesSemaine.js, la règle de l'e-mail : la PREMIÈRE, la plus urgente). Il disparaît dès qu'il est
// lu (`lundi.lu`), se coupe dans Paramètres → Le robot (`reglages.lundi === false`). Aucune notification.
export const estLundi = (maintenant) => new Date(Date.parse(jourParis(maintenant) + 'T12:00:00Z')).getUTCDay() === 1;

// `M` : le résultat de `maSemaine({ lundi: <lundi d'avant> … })` ; `colis` : `aExpedierPourCarte(vrm_colis_aposter)`.
export function carteLundi({ M, colis = null, memoire, maintenant = Date.now() } = {}) {
  if (memoire === undefined || !estLundi(maintenant)) return null;
  const m = normaliserMemoire(memoire);
  if (m.reglages.lundi === false) return null;
  const j = jourParis(maintenant);
  if (m.lundi.lu === j) return null;
  if (!M || !M.chiffres) return null;
  const ventes = M.chiffres.ventes || null, vendu = M.chiffres.vendu || null, brut = M.chiffres.brut || null;
  const dorment = M.dorment || { etat: 'pas-su', n: null, auMoins: false };
  const prix = brut && brut.n != null && brut.nCout != null ? Math.max(0, brut.n - brut.nCout) : null;
  // L'action conseillée : la règle de l'e-mail (`gestesDuBilan` → `gestesSemaine`), la première = la plus urgente.
  const action = gestesSemaine({ colis, prix, dorment })[0] || null;
  return { lundi: M.lundi, ventes, vendu, dorment, action, prix, colis };
}
export function lireCarteLundi(memoire, maintenant = Date.now()) { const m = normaliserMemoire(memoire); return { ...m, lundi: { lu: jourParis(maintenant) } }; }
export function reglerLundi(memoire, actif) { const m = normaliserMemoire(memoire); return { ...m, reglages: { ...m.reglages, lundi: !!actif } }; }
