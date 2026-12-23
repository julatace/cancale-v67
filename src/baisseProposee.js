// ═══════════════════════════════════════════════════════════════════════════
// « PERSONNE N'A VU CETTE ANNONCE DEPUIS N JOURS → BAISSER À X € ? » — LA RÈGLE (1er déc. 2026, lot baisse-notif)
// ═══════════════════════════════════════════════════════════════════════════
// Validé par Julien le 1er déc. Une PROPOSITION (jamais une baisse faite seule) : une notification et une carte dans
// Annonces, un bouton « Baisser » (SON toucher, puis sa confirmation avant | après) et « Ne plus proposer pour cette paire ».
//
// QUI (une annonce Vinted EN LIGNE, `etat === 'enligne'` de <enligne-regle>) :
//   · « personne ne l'a vue depuis N jours » = la règle « Plus vue depuis N j » (src/plusVue.js, réglage `joursPlusVue`,
//     défaut 5) sur SES relevés quotidiens : deux relevés LUS au même nombre de vues séparés d'au moins N jours, le dernier
//     d'aujourd'hui ou d'hier — jamais sur un jour non lu (« pas su » ⇒ aucune proposition) ;
//   · le compte n'a PAS la baisse par règle allumée (elle baisse déjà seule, dans l'extension : jamais deux mécanismes) ;
//   · pas « Ne plus proposer » pour CETTE annonce (identité site:compte:id, jamais un titre — §5) ;
//   · aucune proposition pour elle dans la PÉRIODE (les jours de SA règle de compte : 7 · 14 · 30, défaut 14) ; une
//     proposition déjà faite reste montrée tant que la période court et que le prix n'est pas descendu au prix proposé.
// X (le prix proposé) = LA règle de baisse existante (src/reglesAuto.js `baisseDue`) avec le % de SA règle de compte
// (5 · 10 · 15 %, défaut 5 %) : arrondi à l'euro inférieur, remonté au PLANCHER (prix mini, sinon ta règle générale —
// `gardePlancher`, la même règle que `plancherBaisse`) ; ni l'un ni l'autre ⇒ AUCUNE proposition ; déjà au plancher ⇒
// aucune. Puis LA garde du prix (src/gardePrix.js, mode `auto`) : un prix qu'elle bloquerait n'est jamais proposé.
// L'EXÉCUTION n'est pas ici : « Baisser » passe par LA porte (`envoyerGeste`, src/agir/porte.js : le compte de l'onglet,
// la file de l'extension, 45/h, réserve 5, prix relu avant et après, garde revérifiée) — sinon le panneau de l'extension.
// Module PUR : aucune lecture, aucune écriture, aucune langue. Exécuté par scripts/audit-baisse-proposee.cjs.
// ═══════════════════════════════════════════════════════════════════════════
import { baisseDue, regleBaisseDe, regleDuCompte, REGLE_JOURS } from './reglesAuto.js';
import { gardePlancher, gardePrixRegle } from './gardePrix.js';
import { prixReferenceDe } from './plancherPrix.js';   // (23 déc.) la base de SA règle générale : le prix de référence

export const CLE_BAISSE_JAMAIS = 'vrm_baisse_jamais';         // { [cle]: at } — « Ne plus proposer » (SON toucher, SYNC_KEYS)
export const CLE_BAISSE_PROPOSEES = 'vrm_baisse_proposees';   // { [cle]: { at, prixC, vouluC } } — la période (SYNC_KEYS)
export const CAT_BAISSE = 'baisse';                           // la catégorie du serveur (famille « Rappels »)
export const MEMO_BAISSE_DIT = 'vrm_baisse_dit';              // la mémoire du SERVEUR (une notification par annonce et par période)
export const PERIODE_MIN_J = 7, PERIODE_MAX_J = 30;
export const MAX_PROPOSITIONS = 40;
const JOUR = 864e5;
const RE_UID = /^\d{1,20}$/, RE_ID = /^\d{4,15}$/;
const str = (v) => (v == null ? '' : String(v).trim());
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});
const centimes = (v) => { if (v == null || v === '' || typeof v === 'boolean') return null; const n = Number(typeof v === 'object' ? v.amount : String(v).replace(',', '.')); return Number.isFinite(n) && n > 0 && n < 1e6 ? Math.round(n * 100) : null; };

export const cleBaisse = (compte, id) => (RE_UID.test(str(compte)) && RE_ID.test(str(id)) ? `vinted:${str(compte)}:${str(id)}` : '');
export const periodeJours = (regles, compte) => { const j = regleDuCompte(regles, compte).jours; return Math.min(PERIODE_MAX_J, Math.max(PERIODE_MIN_J, Number(j) || 14)); };

// LA proposition pour UNE annonce. `jours` : les jours sans vue MESURÉS (src/plusVue.js) ou null. Rend
// { cle, compte, id, prixC, vouluC, plancher, jours, pct, periode } · { non: raison }.
// (23 déc.) `regleGenerale` : SA règle générale (`vrm_regle_prix`) ; `prixRefs` : la ligne synchronisée `vrm_prix_ref` (refs) —
//    le plancher sans prix mini se calcule sur le PRIX DE RÉFÉRENCE (le plus haut vu), jamais sur le prix du moment.
export function propositionDe({ article, annonce, jours, regles = null, jamais = null, proposees = null, seuilGarde = undefined, regleGenerale = null, prixRefs = null, maintenant = Date.now() } = {}) {
  const x = objet(annonce), a = objet(article);
  if (x.site !== 'vinted' || x.etat !== 'enligne') return { non: 'pas-en-ligne' };
  const cle = cleBaisse(x.compte, x.id);
  if (!cle) return { non: 'identite' };
  if (!(Number.isInteger(jours) && jours > 0)) return { non: 'vue' };
  if (regleBaisseDe(regles, x.compte)) return { non: 'regle' };
  if (objet(jamais)[cle]) return { non: 'jamais' };
  const prixC = centimes(x.prix);
  if (prixC == null) return { non: 'prix' };
  const periode = periodeJours(regles, x.compte);
  const deja = objet(objet(proposees)[cle]);
  const dejaAt = Number(deja.at);
  const dansPeriode = Number.isFinite(dejaAt) && dejaAt > 0 && maintenant - dejaAt < periode * JOUR;
  // Dans la période : la proposition déjà faite reste (même prix d'avant) ; le prix a bougé (baissé, remonté) ⇒ plus rien.
  if (dansPeriode && !(Number.isInteger(deja.prixC) && deja.prixC === prixC)) return { non: 'periode' };
  const plancher = gardePlancher(centimes(a.prixMini), { prixC: prixReferenceDe(prixRefs, 'vinted:' + str(x.id), prixC), regle: regleGenerale });
  if (!plancher) return { non: 'sans-plancher' };
  const pct = regleDuCompte(regles, x.compte).pct;
  const due = baisseDue({ prixC, depuis: 1, regle: { pct, jours: REGLE_JOURS[0] }, plancher, maintenant });
  if (due.non) return { non: due.non };
  const g = gardePrixRegle({ prixC: due.vouluC, actuelC: prixC, plancher, mode: 'auto', seuil: seuilGarde });
  if (!g.ok) return { non: 'garde' };
  return { cle, compte: str(x.compte), id: str(x.id), num: str(a.numero || x.numero), prixC, vouluC: due.vouluC, plancher, jours, pct, periode, deja: dansPeriode };
}

// Les propositions de tous les articles. `joursDe(annonce)` → jours mesurés (src/plusVue.js) ou null.
// `comptesExclus` : les comptes qui ne vendent pas (rôle « achats »). Rend les propositions, les plus longues sans vue d'abord.
export function propositionsBaisse(articles, { joursDe, regles = null, jamais = null, proposees = null, seuilGarde, comptesExclus = null, regleGenerale = null, prixRefs = null, maintenant = Date.now() } = {}) {
  if (!Array.isArray(articles) || typeof joursDe !== 'function') return [];
  const out = [], vus = new Set();
  for (const a of articles) {
    if (!a || !Array.isArray(a.annonces)) continue;
    for (const x of a.annonces) {
      if (!x || x.site !== 'vinted' || (comptesExclus && comptesExclus.has(str(x.compte)))) continue;
      const p = propositionDe({ article: a, annonce: x, jours: joursDe(x), regles, jamais, proposees, seuilGarde, regleGenerale, prixRefs, maintenant });
      if (p.non || vus.has(p.cle)) continue;
      vus.add(p.cle);
      out.push({ ...p, titre: str(a.titre).slice(0, 80) });
    }
  }
  return out.sort((p, q) => q.jours - p.jours || (p.cle < q.cle ? -1 : 1)).slice(0, MAX_PROPOSITIONS);
}

// La période notée pour les propositions NEUVES (`deja: false`) : { [cle]: { at, prixC, vouluC } }, les vieilles (> 60 j) retirées.
export function noterProposees(proposees, props, maintenant = Date.now()) {
  const o = {};
  for (const [k, v] of Object.entries(objet(proposees))) { const at = Number(objet(v).at); if (Number.isFinite(at) && maintenant - at < 60 * JOUR) o[k] = v; }
  let neuves = 0;
  for (const p of Array.isArray(props) ? props : []) if (p && !p.deja && p.cle) { o[p.cle] = { at: maintenant, prixC: p.prixC, vouluC: p.vouluC }; neuves++; }
  return { proposees: o, neuves };
}
// « Ne plus proposer pour cette paire » : SON toucher, par identité.
export function avecJamais(jamais, cle, maintenant = Date.now()) {
  const o = { ...objet(jamais) };
  if (/^vinted:\d{1,20}:\d{4,15}$/.test(String(cle || ''))) o[cle] = maintenant;
  return o;
}

// ── LE TEXTE DE LA NOTIFICATION (serveur, en français ; jamais un titre d'annonce ni un acheteur) ──
const euros = (c) => (Number.isInteger(c) ? (c % 100 ? (c / 100).toFixed(2).replace('.', ',') : String(c / 100)) + ' €' : '');
export function texteBaisse(props) {
  const l = (Array.isArray(props) ? props : []).filter((p) => p && Number.isInteger(p.vouluC) && Number.isInteger(p.prixC) && Number.isInteger(p.jours));
  if (!l.length) return null;
  if (l.length === 1) {
    const p = l[0];
    return { title: `Personne n’a vu cette annonce depuis ${p.jours} jours`, body: `${p.num ? `N°${p.num} · ` : ''}Baisser de ${euros(p.prixC)} à ${euros(p.vouluC)} ? Touche pour décider.` };
  }
  return { title: `${l.length} annonces que personne n’a vues depuis des jours`, body: `Une baisse est proposée pour chacune, jamais sous ton plancher. Touche pour décider.` };
}
// La liste qu'envoie l'app au serveur, rebâtie champ par champ (aucun titre) ; une entrée mal formée est écartée.
export function propositionsPropres(l) {
  const out = [];
  for (const p of Array.isArray(l) ? l.slice(0, MAX_PROPOSITIONS) : []) {
    const o = objet(p);
    if (!/^vinted:\d{1,20}:\d{4,15}$/.test(String(o.cle || ''))) continue;
    const prixC = Number(o.prixC), vouluC = Number(o.vouluC), jours = Number(o.jours), periode = Number(o.periode);
    if (!Number.isInteger(prixC) || !Number.isInteger(vouluC) || !(vouluC >= 100 && vouluC < prixC && prixC < 1e8)) continue;
    if (!Number.isInteger(jours) || jours < 1 || jours > 365) continue;
    out.push({ cle: o.cle, prixC, vouluC, jours, num: /^[A-Za-z0-9]{1,12}$/.test(String(o.num || '')) ? String(o.num) : '', periode: Number.isInteger(periode) ? Math.min(PERIODE_MAX_J, Math.max(PERIODE_MIN_J, periode)) : 14 });
  }
  return out;
}
