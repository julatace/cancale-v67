// ════════════════════════════════════════════════════════════════════════════
//  LES ACHATS RETIRÉS (26 déc. 2026) — module PUR (exécuté par scripts/audit-achats-telephone.cjs, avec mutations).
//  Julien : « sur téléphone, les achats retirés, je veux bien les voir aussi ».
//  UNE PREUVE, celles qui existent déjà, par les identités de CET achat (SON n° de transaction, SES n° de suivi) :
//    · le transporteur ou son e-mail dit le colis retiré (`fins`, api/_lib/suivi-colis.js `finsDesLignes` : « un retiré gagne toujours ») ;
//    · la règle des retraits l'a sorti comme retiré (`pickupUnion.txFinis`, src/retraitPreuves.js) ;
//    · SON toucher « Retiré » (`vinted_pickup_done` par transaction, `vrm_colis_collected` par n° de suivi).
//  Une commande finalisée SANS retrait lu n'est pas dite retirée ; livrée à domicile : jamais « retirée ». Date pas lue ⇒ `ms: null`.
//  « Retirés » est une VUE : un achat retiré reste compté une seule fois, dans SON onglet (À confirmer, Terminés). Jamais dans le total.
// ════════════════════════════════════════════════════════════════════════════
const ms = (v) => { const n = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(n) && n > 0 ? n : null; };

// suivis : ses n° normalisés · fins : Map n° → { retire } · transp : Map n° → ligne du transporteur · emails : Map n° → retireLe ·
// clic : la date de SON toucher par transaction · collecte : Map n° → date (ou true) de SON toucher par colis.
// Rend { ms, source: 'transporteur' | 'email' | 'clic' | 'regle' } ou null.
export function preuveDuRetrait({ suivis = [], fins = null, transp = null, emails = null, fini = false, clic = null, collecte = null, livraison = '' } = {}) {
  if (livraison === 'domicile') return null;
  const ks = [...new Set((suivis || []).filter(Boolean))];
  for (const k of ks) { const t = transp && transp.get ? transp.get(k) : null; if (t && (t.etat === 'retire' || t.etat === 'livre') && ms(t.etatAt)) return { ms: ms(t.etatAt), source: 'transporteur' }; }
  for (const k of ks) { const e = emails && emails.get ? ms(emails.get(k)) : null; if (e) return { ms: e, source: 'email' }; }
  if (clic) return { ms: ms(clic), source: 'clic' };
  for (const k of ks) if (collecte && collecte.has && collecte.has(k)) return { ms: ms(collecte.get(k)), source: 'clic' };
  if (fini || ks.some((k) => { const f = fins && fins.get ? fins.get(k) : null; return !!(f && f.retire); })) return { ms: null, source: 'regle' };
  return null;
}

// Les achats retirés parmi ceux en cours ou finalisés (jamais un annulé ni un retour) : chacun UNE fois, le plus récent d'abord, les
// retraits sans date lue à la fin.
export function achatsRetires(P) {
  const p = P || {}, vus = new Set(), out = [];
  for (const t of [...(p.finalises || []), ...(p.cours || [])]) { if (!t || !t.ligne || !t.ligne.retrait || vus.has(String(t.cle))) continue; vus.add(String(t.cle)); out.push(t); }
  return out.sort((a, b) => (b.ligne.retrait.ms || 0) - (a.ligne.retrait.ms || 0));
}
const moisDe = (n) => { const d = new Date(n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
// Par mois : [{ mois: 'AAAA-MM' | '', l }] — '' = la date du retrait n'est pas lue. L'ordre reçu est gardé.
export function retiresParMois(liste) {
  const m = new Map();
  for (const t of liste || []) { const k = t.ligne.retrait.ms ? moisDe(t.ligne.retrait.ms) : ''; if (!m.has(k)) m.set(k, []); m.get(k).push(t); }
  return [...m.entries()].map(([mois, l]) => ({ mois, l }));
}
