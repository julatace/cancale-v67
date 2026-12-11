// ════════════════════════════════════════════════════════════════════════════
//  VENTES EN QUATRE CASES (10 déc. 2026) — module PUR (exécuté par scripts/audit-ventes-quatre-cases.cjs, avec mutations).
//  Julien : « Pareil pour les ventes : ventes annulées, en cours, litige, retour. Du coup, retour va avec litige. »
//  Chaque vente est dans UNE case ; la somme des quatre = « Toutes » :
//    · « cours »     — à envoyer, en route (et ce dont l'état n'est pas su : jamais « terminée » par défaut) ;
//    · « terminees » — vendue, finalisée ;
//    · « annulees »  — annulée PROUVÉE par la règle de SA plateforme (src/ventesAnnulees.js, par identité `site:n°`), dont le
//                      motif n'est ni un retour, ni un colis non réclamé, ni un litige ;
//    · « retours »   — Retours et litiges : la même preuve avec un motif de retour (`MOTIFS_RETOUR` : retour, non réclamée,
//                      litige), ou une vente que SON état lu dit en retour / en litige / suspendue (`categorieVente`).
//                      Un retour remboursé y reste.
//  AUCUNE règle d'état ici : « annulée » vient de `ventesAnnulees` (chaque plateforme par SA règle, celle qui sort déjà la vente
//  du Vendu, du Reçu et de l'URSSAF), l'état de `categorieVente` (src/ventesEcran.js) sur le mot de la ligne.
//  ⚠️ UNE VENTE N'EST « ANNULÉE » QUE PROUVÉE. Un mot qui RESSEMBLE à une annulation (« annulée », « remboursée ») sans la preuve
//  de la règle (ex. Leboncoin : rôle vendeur pas lu) ne range pas la vente dans Annulées : elle reste En cours, marquée « à
//  vérifier » (`aVerifier`) — visible, jamais cachée, jamais sortie d'un total par un mot.
//  Rien n'est rangé par ressemblance : la ligne porte SA clé (`site:n°`), deux ventes au même titre restent deux ventes.
// ════════════════════════════════════════════════════════════════════════════
import { CASES_VENTES } from './caseVentes.js';
import { categorieVente, motEtatVente } from '../ventesEcran.js';
import { MOTIFS_RETOUR } from '../ventesAnnulees.js';

export { CASES_VENTES };

// La case d'UNE ligne de « Toutes » (src/ecrans/VentesToutes.jsx) : { cle, etat, annul: { motif, sorte } | undefined }.
// Rend { c: la case, aVerifier: le mot dit « annulée » sans la preuve }.
export function caseDeVente(l) {
  if (!l) return null;
  const a = l.annul || null;
  if (a) return { c: a.sorte === 'retour' || MOTIFS_RETOUR.includes(a.motif) ? 'retours' : 'annulees', aVerifier: false };
  const cat = categorieVente(l.etat ? motEtatVente(l.etat) : '');
  if (cat === 'litige') return { c: 'retours', aVerifier: false };
  if (cat === 'terminee') return { c: 'terminees', aVerifier: false };
  if (cat === 'annulee') return { c: 'cours', aVerifier: true };
  return { c: 'cours', aVerifier: false };
}
export const caseVente = (l) => { const x = caseDeVente(l); return x ? x.c : ''; };

// (10 déc., bugs iPhone) LES VENTES « EN COURS » QUE NI « À ENVOYER » NI « EN ROUTE » NE MONTRENT. La liste « En route » s'arrête à
// 45 jours (`LIMITE_ENVOYES_J`, Comptabilite.jsx) : une vente « en acheminement » plus ancienne était comptée dans « Toutes »
// (60 en cours) et montrée nulle part (48) — 12 ventes dans aucune case sur la base de 1 000. Ici : chaque ligne d'En cours qui
// n'est pas à vérifier, dont l'état est « à envoyer » / « en route » ET dont l'IDENTITÉ (`site:n°`, jamais le titre) est
// une rangée montrée, est déjà dessinée ; toutes les autres sont rendues (« les autres en cours »), jamais cachées.
// `cours` : les lignes publiées par la liste ({ cle, cat, aVerifier, … }) ; `rangs` : les rangées À envoyer + En route montrées.
export const identiteRangee = (r) => {
  if (!r) return '';
  if (r.preuve && r.preuve.site && r.preuve.tx) return String(r.preuve.site) + ':' + String(r.preuve.tx);
  return r.site === 'vinted' && r.tx ? 'vinted:' + String(r.tx) : '';
};
// Une ligne « à envoyer / en route » RÉCENTE (≤ `limiteJ`) qu'aucune rangée ne porte encore n'est pas rendue ici : sa rangée arrive
// quand son site est lu (eBay, Leboncoin… après Vinted) — la rendre puis la retirer faisait sauter l'écran (onglets-v3 V1 à 1512,
// « Autres en cours · 12 » apparu puis disparu). Au-delà de `limiteJ`, aucune rangée ne viendra jamais : elle est rendue.
const LIMITE_ROUTE_J = 45;   // = LIMITE_ENVOYES_J (src/ecrans/Comptabilite.jsx), la fenêtre de la liste « En route »
const msDe = (t) => { const x = Array.isArray(t) ? t.find((y) => y != null) : t; const n = typeof x === 'number' ? x : x ? Date.parse(x) : NaN; return Number.isFinite(n) ? n : null; };
export function autresEnCours(cours, rangs, { limiteJ = LIMITE_ROUTE_J, maintenant = Date.now() } = {}) {
  if (!Array.isArray(cours)) return null;
  const vus = new Set((rangs || []).map(identiteRangee).filter(Boolean));
  const ancienne = (l) => { const ms = msDe(l.t); return ms != null && (maintenant - ms) / 86400000 > limiteJ; };
  return cours.filter((l) => l && (l.aVerifier || !['envoyer', 'route'].includes(l.cat) || (!vus.has(String(l.cle)) && ancienne(l))));
}

// Le partage : { cours, terminees, annulees, retours (les lignes), aVerifier (les lignes d'En cours à vérifier), n: {…}, total }.
// Une ligne sans clé n'existe pas ; une clé vue deux fois n'est comptée qu'une fois (l'identité, jamais le titre).
export function quatreCases(lignes) {
  const out = { cours: [], terminees: [], annulees: [], retours: [] };
  const aVerifier = [], vus = new Set();
  for (const l of lignes || []) {
    if (!l || l.cle == null || vus.has(String(l.cle))) continue;
    vus.add(String(l.cle));
    const x = caseDeVente(l);
    out[x.c].push(l);
    if (x.aVerifier) aVerifier.push(l);
  }
  const n = { cours: out.cours.length, terminees: out.terminees.length, annulees: out.annulees.length, retours: out.retours.length };
  return { ...out, aVerifier, n, total: n.cours + n.terminees + n.annulees + n.retours };
}
