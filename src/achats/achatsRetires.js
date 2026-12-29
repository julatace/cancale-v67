// ════════════════════════════════════════════════════════════════════════════
//  LES ACHATS RETIRÉS (26 déc. 2026) — module PUR (exécuté par scripts/audit-achats-telephone.cjs, avec mutations).
//  Julien : « sur téléphone, les achats retirés, je veux bien les voir aussi ».
//  UNE PREUVE, celles qui existent déjà, par les identités de CET achat (SON n° de transaction, SES n° de suivi) :
//    · le transporteur ou son e-mail dit le colis retiré (`fins`, api/_lib/suivi-colis.js `finsDesLignes` : « un retiré gagne toujours ») ;
//    · la règle des retraits l'a sorti comme retiré (`pickupUnion.txFinis`, src/retraitPreuves.js) ;
//    · SON toucher « Retiré » (`vinted_pickup_done` par transaction, `vrm_colis_collected` par n° de suivi).
//  Une commande finalisée SANS retrait lu n'est pas dite retirée ; livrée à domicile : jamais « retirée ». Date pas lue ⇒ `ms: null`.
//  (27 déc., Julien : « les colis retirés, mets-les dans les achats ») « Retirés » est une CASE : retiré PROUVÉ et validé. Retiré mais pas encore
//  validé ⇒ « À confirmer » (sa définition du 19 déc.), avec sa date de retrait. Terminé sans retrait lu ⇒ « Terminés ». Jamais deux cases.
//  Le bloc <retrait-prouve-regle> est recopié TEL QUEL dans l'extension (background.js) par scripts/recopie-retrait-prouve.cjs.
// ════════════════════════════════════════════════════════════════════════════
// <retrait-prouve-regle>
const msRetrait = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; };

// suivis : ses n° normalisés · fins : Map n° → { retire } · transp : Map n° → ligne du transporteur · emails : Map n° → retireLe ·
// clic : la date de SON toucher par transaction · collecte : Map n° → date (ou true) de SON toucher par colis.
// Rend { ms, source: 'transporteur' | 'email' | 'clic' | 'regle' } ou null.
function preuveDuRetrait({ suivis = [], fins = null, transp = null, emails = null, fini = false, clic = null, collecte = null, livraison = '' } = {}) {
  if (livraison === 'domicile') return null;
  const ks = [...new Set((suivis || []).filter(Boolean))];
  for (const k of ks) { const t = transp && transp.get ? transp.get(k) : null; if (t && (t.etat === 'retire' || t.etat === 'livre') && msRetrait(t.etatAt)) return { ms: msRetrait(t.etatAt), source: 'transporteur' }; }
  for (const k of ks) { const e = emails && emails.get ? msRetrait(emails.get(k)) : null; if (e) return { ms: e, source: 'email' }; }
  if (clic) return { ms: msRetrait(clic), source: 'clic' };
  for (const k of ks) if (collecte && collecte.has && collecte.has(k)) return { ms: msRetrait(collecte.get(k)), source: 'clic' };
  if (fini || ks.some((k) => { const f = fins && fins.get ? fins.get(k) : null; return !!(f && f.retire); })) return { ms: null, source: 'regle' };
  return null;
}
// </retrait-prouve-regle>
export { preuveDuRetrait };

// Les achats retirés, chacun une fois : `achatsRetires` (./ongletsAchats.js, à côté du partage qui les compte).
export { achatsRetires } from './ongletsAchats.js';
const moisDe = (n) => { const d = new Date(n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
// Par mois : [{ mois: 'AAAA-MM' | '', l }] — '' = la date du retrait n'est pas lue. L'ordre reçu est gardé.
// (29 déc., Julien : « En chemin » comme la page Retirés) Les achats EN CHEMIN par mois de COMMANDE (`t.t`), le plus récent d'abord ;
// sans date lue ⇒ le dernier groupe (« '' »), jamais rangé dans un mois deviné.
export function parMoisCommande(liste) {
  const l = [...(liste || [])].sort((a, b) => (Number(b && b.t) || 0) - (Number(a && a.t) || 0));
  const m = new Map();
  for (const t of l) { const k = Number(t && t.t) > 0 ? moisDe(Number(t.t)) : ''; if (!m.has(k)) m.set(k, []); m.get(k).push(t); }
  return [...m.entries()].sort((x, y) => (x[0] === '' ? 1 : y[0] === '' ? -1 : y[0].localeCompare(x[0]))).map(([mois, l2]) => ({ mois, l: l2 }));
}
export function retiresParMois(liste) {
  const m = new Map();
  for (const t of liste || []) { const k = t.ligne.retrait.ms ? moisDe(t.ligne.retrait.ms) : ''; if (!m.has(k)) m.set(k, []); m.get(k).push(t); }
  return [...m.entries()].map(([mois, l]) => ({ mois, l }));
}

// ⚠️ (29 déc., lot kops-achats — Julien : « des articles marqués en cours de livraison alors qu'ils sont censés être retirés ») UN
// RETRAIT PROUVÉ GAGNE SUR UN ÉTAT EN CHEMIN PLUS ANCIEN. Le statut d'un achat lu sur un outil d'achat (Kops) est celui du jour où sa
// page a été lue ; le transporteur, l'e-mail du même n° ou SON toucher « Retiré » le disent ensuite retiré : « l'état le plus frais
// gagne » (§5). Un achat payé ou en route (step 1-2, ni retour, ni litige, ni reparti, ni annulé) dont le retrait est PROUVÉ (`preuve`,
// `preuveDuRetrait` ci-dessus) devient « Arrivé » (step 4, sans `valide` : « À confirmer » tant que Vinted ne l'a pas finalisé).
// Sans preuve : rien ne change (« pas su » ne devient jamais « retiré »). Même règle que l'extension (background.js `caseDAchat` :
// payé / expédié + retrait ⇒ « confirmer »).
export function etapeAvecRetrait(st, preuve) {
  if (!st || !preuve || (preuve.source !== 'transporteur' && preuve.source !== 'email' && preuve.source !== 'clic' && preuve.source !== 'regle' && preuve.source !== 'vinted')) return st;
  if (!(st.step === 1 || st.step === 2) || st.retour || st.litige || st.nonRetire || st.suspendue || st.inconnu || st.aVerifier) return st;
  return { ...st, label: 'Arrivé', cleLabel: undefined, step: 4, color: st.color, valide: false, parRetrait: preuve.source };
}
