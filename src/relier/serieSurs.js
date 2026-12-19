// ── src/relier/serieSurs.js — la série « achats arrivés sans vente » commence par les SÛRS (18 déc. 2026, publier-relier-gestes n°8)
// Audit d'usage (18 déc.) : la série ouvrait d'abord les achats sans indice (« Nike achat 0 ») ; l'achat dont l'article est « Très
// probable » (la règle de src/liaisonAchat.js, `affecterPropositions` → `parAchat`) venait au hasard de sa date. Ici, un ORDRE
// seulement (§5 : rien n'est relié, c'est SON toucher « C'est le même » qui relie) : les achats qui ont une proposition « très
// probable » d'abord, puis les autres — chaque groupe garde l'ordre reçu (le plus récent d'abord). `parAchat` absent (affectation
// pas encore calculée, ou ratée) ⇒ l'ordre reçu, tel quel (pas su ne vaut pas « aucun sûr »).
// `montrable(key)` (facultatif) : la proposition ne compte que si son article est dans la feuille.
export function serieSursDabord(liste, parAchat, montrable = null) {
  const l = Array.isArray(liste) ? liste.map(String) : [];
  if (!parAchat || typeof parAchat !== 'object') return l;
  const sur = (tx) => {
    const p = parAchat[tx];
    const p0 = Array.isArray(p) ? p[0] : null;
    if (!p0 || p0.niveau !== 'tres-probable') return false;
    if (typeof montrable === 'function') { try { return !!montrable(String(p0.key)); } catch (_) { return false; } }
    return true;
  };
  const surs = [], autres = [];
  for (const tx of l) (sur(tx) ? surs : autres).push(tx);
  return surs.concat(autres);
}
