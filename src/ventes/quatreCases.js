// ════════════════════════════════════════════════════════════════════════════
//  VENTES EN QUATRE CASES (10 déc. 2026) — module PUR (exécuté par scripts/audit-ventes-quatre-cases.cjs, avec mutations).
//  Julien : « Pareil pour les ventes : ventes annulées, en cours, litige, retour. Du coup, retour va avec litige. »
//  Chaque vente est dans UNE case ; la somme des cases = « Toutes » :
//    · « cours »     — à envoyer, en route (et ce dont l'état n'est pas su : jamais « terminée » par défaut) ;
//    · « terminees » — vendue, finalisée ;
//    · « annulees »  — annulée PROUVÉE par la règle de SA plateforme (src/ventesAnnulees.js, par identité `site:n°`), dont le
//                      motif n'est ni un retour, ni un colis non réclamé, ni un litige ;
//    · « litiges »   — (27 déc. soir, à part) motif `litige`, ou transaction SUSPENDUE (motif `suspendue`, 15 déc.), ou l'état lu qui le dit ;
//    · « retours »   — la même preuve avec un motif de retour (`MOTIFS_RETOUR` : retour, non réclamée), ou l'état lu en retour.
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
export const MOTIF_SUSPENDUE = 'suspendue';

// La case d'UNE ligne de « Toutes » (src/ecrans/VentesToutes.jsx) : { cle, etat, annul: { motif, sorte } | undefined }.
// Rend { c: la case, aVerifier: le mot dit « annulée » sans la preuve }.
export function caseDeVente(l) {
  if (!l) return null;
  if (l.retourSuivi === true) return { c: 'retours', aVerifier: false };   // (1er janv. 2027) un retour lu chez le site pour CETTE commande (src/ventes/retoursSuivisSites.js)
  const a = l.annul || null;
  // (15 déc., ventes-iphone — capture de Julien : « Suspendue » sous « Annulées ») Une transaction SUSPENDUE n'est pas annulée : Vinted
  // la suspend le temps d'un signalement (430 « Transaction suspendue - en attente », src/litiges.js : un litige, « attends sa
  // réponse »). Elle reste hors du Vendu (ventesAnnulees, PAS_UNE_VENTE : inchangé) mais se range dans Litiges — jamais dite « annulée » avant que Vinted tranche.
  if (a) return { c: a.motif === MOTIF_SUSPENDUE || a.motif === 'litige' ? 'litiges' : a.sorte === 'retour' || MOTIFS_RETOUR.includes(a.motif) ? 'retours' : 'annulees', aVerifier: false };
  if (l.litige === true) return { c: 'litiges', aVerifier: false };   // l'état écrit par le site le dit (src/litiges.js `statutEnLitige`)
  const cat = categorieVente(l.etat ? motEtatVente(l.etat) : '');
  if (cat === 'litige') return { c: /litige|suspend|disput|controvers|streit/i.test(String(l.etat || '')) ? 'litiges' : 'retours', aVerifier: false };
  if (cat === 'terminee') return { c: 'terminees', aVerifier: false };
  if (cat === 'annulee') return { c: 'cours', aVerifier: true };
  return { c: 'cours', aVerifier: false };
}
export const caseVente = (l) => { const x = caseDeVente(l); return x ? x.c : ''; };

// Le partage : { cours, terminees, annulees, retours (les lignes), aVerifier (les lignes d'En cours à vérifier), n: {…}, total }.
// Une ligne sans clé n'existe pas ; une clé vue deux fois n'est comptée qu'une fois (l'identité, jamais le titre).
export function quatreCases(lignes) {
  const out = { cours: [], terminees: [], litiges: [], retours: [], annulees: [] };
  const aVerifier = [], vus = new Set();
  for (const l of lignes || []) {
    if (!l || l.cle == null || vus.has(String(l.cle))) continue;
    vus.add(String(l.cle));
    const x = caseDeVente(l);
    out[x.c].push(l);
    if (x.aVerifier) aVerifier.push(l);
  }
  const n = { cours: out.cours.length, terminees: out.terminees.length, annulees: out.annulees.length, retours: out.retours.length, litiges: out.litiges.length };
  return { ...out, aVerifier, n, total: n.cours + n.terminees + n.annulees + n.retours + n.litiges };
}
