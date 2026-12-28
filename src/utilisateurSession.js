// CE QUE LA SESSION GARDE DU COMPTE (28 déc., audit 5.818) — la session ne rangeait que `id` et `email` : sans la date
// d'inscription, tout l'accueil d'un nouveau vendeur restait muet, et le prénom, le pays et le parrain tapés à
// l'inscription se perdaient quand le lien était ouvert ailleurs. Rien d'autre du compte n'est rangé sur l'appareil.
// `public/recuperation.js` (hors du paquet) porte la même liste ; scripts/audit-v18-demarrage.cjs exécute les deux.
export const CHAMPS_COMPTE = ['prenom', 'pays', 'parrain', 'parrain_montrer', 'partenaire', 'groupe'];
export function utilisateurDe(u) {
  if (!u || typeof u.id !== 'string') return null;
  const m = u.user_metadata && typeof u.user_metadata === 'object' ? u.user_metadata : {}, garde = {};
  for (const k of CHAMPS_COMPTE) if (m[k] !== undefined && m[k] !== null && m[k] !== '') garde[k] = m[k];
  return { id: u.id, email: u.email, ...(u.created_at ? { created_at: u.created_at } : {}), ...(Object.keys(garde).length ? { user_metadata: garde } : {}) };
}
