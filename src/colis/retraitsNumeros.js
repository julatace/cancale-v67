// ════════════════════════════════════════════════════════════════════════════
//  LES COLIS À RETIRER, PAR LEURS NUMÉROS (21 déc. 2026, décision de Julien)
//  Julien : « Tu me dégages tous les trucs sans titre, sans numéro de suivi, sans transporteur. Tu me mets que les
//  trucs où il y a des numéros. Et si les numéros tu arrives à les relier avec un article, là tu relies. Mais c'est
//  que les numéros que tu prends. » · « Si tu les as plus, tu les dégages. » · délai passé ⇒ retiré de la liste.
//  Remplace, pour les colis à retirer, « un colis douteux va dans à vérifier » (CLAUDE.md §5) :
//   1. Un colis à retirer N'EXISTE que s'il a un n° de suivi, ou un code de retrait relié à un n° de suivi ou à une
//      transaction (le code Vinted Go lu dans la conversation de SA commande). Sans numéro ⇒ aucune carte, aucun
//      compte (la ligne reste en base, elle sert encore à relier : `ecartes`).
//   2. Fini ⇒ sorti. Une fin prouvée par UNE identité du colis (retiré, reparti, incident « a quitté le point »), ou
//      la date limite passée — celle LUE (transporteur, e-mail), sinon l'arrivée + la garde de son transporteur
//      (`trop_long`), sauf une lecture « disponible » fraîche du transporteur (`leverGarde`, en amont).
//   3. Identité seulement : deux lignes au même n°, au même code (relié), à la même transaction = UN colis
//      (`grouperParIdentite`, src/retraitPreuves.js). Jamais le titre, le prix ni le point.
//   4. L'article : la commande reliée par identité. Une seule ⇒ reliée ; aucune ⇒ « Article non relié » + le n° ;
//      deux ou plus ⇒ montré UNE fois, « Relier » (SON toucher relie). Un lien posé à la main (`manuel`) tranche.
//  Pure : aucune lecture, aucune écriture. L'appelant (pickupUnion, src/ecrans/Comptabilite.jsx) normalise les
//  identités ; l'audit `audit-retraits-numeros.cjs` l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { grouperParIdentite } from '../retraitPreuves.js';

const liste = (v) => [...new Set((Array.isArray(v) ? v : [v]).map((x) => String(x == null ? '' : x).trim()).filter(Boolean))];

// Les états qui FINISSENT un colis (une seule voix suffit, elle est une preuve) et ceux qui l'écartent sans le finir.
export const FINS = Object.freeze(['retire', 'reparti', 'incident', 'expire', 'coche']);

// `e` : { ref, kind: 'email'|'vinted', suivis, codes, tx, fin, etat, limiteLue, fiable, score, candidats, manuel }
//   suivis    : ses n° de suivi (le sien ET ceux de SA commande reliée par identité), normalisés ;
//   codes     : ses codes de retrait (le sien, celui de la conversation de SA commande), normalisés ;
//   tx        : la transaction de SA commande (reliée par identité), sinon '' ;
//   fin       : null ou une des FINS (preuve déjà jugée par l'appelant) ;
//   etat      : l'état de retrait (`etatRetrait` + `leverGarde`) : 'a_retirer' · 'delai_depasse' · 'trop_long' ;
//   limiteLue : la date limite vient d'une lecture (transporteur, e-mail) — jamais une estimation ;
//   candidats : les transactions qui portent un de ses n° (plusieurs ⇒ ambigu) ;
//   manuel    : la transaction reliée par SON toucher pour ce n° (`colis_suivi_*` + tx), sinon ''.
// Rend { colis, ecartes, finis } — `colis[i]` = { membres, rep, suivis, codes, tx, candidats, relier }.
export function aUnNumero(e) {
  if (!e) return false;
  if (liste(e.suivis).length) return true;
  return liste(e.codes).length > 0 && !!String(e.tx || '').trim();
}

export function finDuGroupe(membres) {
  for (const m of membres) if (m && m.fin && FINS.includes(m.fin)) return m.fin;
  // Une date limite LUE et passée, sur n'importe quelle ligne du colis : fini.
  if (membres.some((m) => m && m.limiteLue && m.etat === 'delai_depasse')) return 'expire';
  // Sans limite lue : la garde du transporteur dépassée sur TOUTES les lignes qui portent une arrivée.
  const avecLimite = membres.some((m) => m && m.limiteLue);
  if (!avecLimite) {
    const jugees = membres.filter((m) => m && (m.etat === 'trop_long' || m.etat === 'a_retirer' || m.etat === 'delai_depasse'));
    if (jugees.length && jugees.every((m) => m.etat === 'trop_long' || m.etat === 'delai_depasse')) return 'expire';
  }
  return null;
}

export function colisAvecNumeros(entrees, { maintenant = Date.now() } = {}) {   // eslint-disable-line no-unused-vars
  const ecartes = [], gardes = [];
  for (const e of entrees || []) {
    if (!e) continue;
    if (e.ecarte) { ecartes.push({ entree: e, raison: e.ecarte }); continue; }
    if (!aUnNumero(e)) { ecartes.push({ entree: e, raison: 'sans_numero' }); continue; }
    gardes.push(e);
  }
  const groupes = grouperParIdentite(gardes, { codesDe: (e) => liste(e.codes), suiviDe: (e) => liste(e.suivis), txDe: (e) => String(e.tx || '') });
  const colis = [], finis = [];
  for (const ids of groupes) {
    const membres = ids.map((i) => gardes[i]);
    const fin = finDuGroupe(membres);
    if (fin) { finis.push({ membres, raison: fin }); continue; }
    // La ligne qui fait foi : celle du transporteur / de l'e-mail (sa date est lue), puis la plus complète.
    const rep = [...membres].sort((a, b) => (b.fiable ? 1 : 0) - (a.fiable ? 1 : 0) || (Number(b.score) || 0) - (Number(a.score) || 0))[0];
    const suivis = liste(membres.flatMap((m) => liste(m.suivis)));
    const codes = liste(membres.flatMap((m) => liste(m.codes)));
    const txs = liste(membres.map((m) => m.tx));
    const manuels = liste(membres.map((m) => m.manuel));
    const candidats = liste([...txs, ...membres.flatMap((m) => liste(m.candidats))]);
    // L'article : le lien posé à la main gagne ; sinon UNE transaction, sinon personne (deux ⇒ « Relier »).
    const tx = manuels.length === 1 ? manuels[0] : (candidats.length === 1 ? candidats[0] : '');
    const relier = !tx && candidats.length > 1 ? candidats : null;
    colis.push({ membres, rep, suivis, codes, tx, candidats, relier });
  }
  return { colis, ecartes, finis };
}

// ── L'ANNEAU : LE TEMPS QUI RESTE AVANT LA DATE LIMITE (21 déc., « comme Kops ») ───────────────────────────────
// `limiteMs` : la fin du dernier jour (lue, sinon estimée : arrivée + garde) ; `arriveeMs` : l'arrivée au point.
// Rend { fraction (0..1), jours (entiers restants, 0 = dernier jour), dernierJour, estimee } ou null (rien à dire).
// Plein = tout le temps devant soi ; presque vide = le dernier jour. Jamais une date inventée : sans limite ni
// arrivée, null (l'anneau se tait).
export const JOUR_MS = 86400000;
export function anneauRetrait({ limiteMs = null, arriveeMs = null, gardeJ = null, estimee = false } = {}, maintenant = Date.now()) {
  let fin = Number.isFinite(limiteMs) ? limiteMs : null;
  let est = !!estimee;
  // (30 déc., revue colis n° 2) Sans limite, l'estimation exige une garde DONNÉE (celle du transporteur) : jamais 7 j par défaut.
  if (fin == null && Number(gardeJ) > 0 && Number.isFinite(arriveeMs) && arriveeMs > 0) { fin = arriveeMs + Number(gardeJ) * JOUR_MS; est = true; }
  if (fin == null) return null;
  const debut = Number.isFinite(arriveeMs) && arriveeMs > 0 && arriveeMs < fin ? arriveeMs : fin - (Number(gardeJ) || 7) * JOUR_MS;
  const total = Math.max(fin - debut, JOUR_MS);
  const reste = fin - maintenant;
  if (reste <= 0) return { fraction: 0, jours: -1, dernierJour: false, depasse: true, estimee: est };
  const fraction = Math.max(0.04, Math.min(1, reste / total));
  const jours = Math.floor(reste / JOUR_MS);
  return { fraction, jours, dernierJour: jours === 0, depasse: false, estimee: est };
}
