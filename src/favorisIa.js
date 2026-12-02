// ── « ÉCRIRE AVEC L'IA » : LES MESSAGES AUX FAVORIS AVEC LA CLÉ DU VENDEUR, CÔTÉ APP (1er déc.) ──
// L'écran (src/FavorisIaReglage.jsx) parle à /api/compte?mode=favoris-ia. Le navigateur n'a JAMAIS la clé : il
// l'envoie une fois (`poser`), puis il ne sait que « rangée · le fournisseur · ses 4 derniers caractères · la date ·
// le dernier essai ». Toutes les règles (coffre, essai, plafond du jour, relecture du message) vivent sur le serveur
// (api/_lib/favoris-ia.js). Ici : la forme des appels et les liens pour créer une clé. Module PUR (aucun React).

export const ROUTE = '/api/compte?mode=favoris-ia';
// Où créer la clé : dit en TEXTE (`favia.ouCle.<cle>`), jamais un lien ni un appel — la liste des hôtes que VRM
// nomme dans son code est fermée (audit-politique-hotes).
export const FOURNISSEURS = Object.freeze([
  { cle: 'claude', nom: 'Claude' },
  { cle: 'chatgpt', nom: 'ChatGPT' },
  { cle: 'gemini', nom: 'Gemini' },
]);
export const TONS = Object.freeze(['poli', 'court', 'decontracte']);
export const nomFournisseur = (c) => (FOURNISSEURS.find((f) => f.cle === c) || { nom: '' }).nom;
// L'exemple de « Essayer » : écrit ici, jamais rangé nulle part (aucune donnée inventée en base).
export const EXEMPLE = Object.freeze({ article: { titre: 'Veste en jean', taille: 'M', prix: 30 }, offrePct: 10, langue: 'fr' });

// TROIS états : `undefined` en cours (posé par l'appelant) · `null` pas su · l'objet du serveur.
export async function lireFavorisIa(entete) {
  try {
    const r = await fetch(ROUTE, { headers: entete || {}, cache: 'no-store' });
    if (!r.ok) return null;
    const j = await r.json();
    return j && j.ok && typeof j.etat === 'string' ? j : null;
  } catch (_) { return null; }
}
// `{code, j}` ; une coupure rend `code: 0`.
export async function appelFavorisIa(entete, corps) {
  try {
    const r = await fetch(ROUTE, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(entete || {}) }, body: JSON.stringify(corps) });
    const j = await r.json().catch(() => null);
    return { code: r.status, j: j || {} };
  } catch (_) { return { code: 0, j: {} }; }
}
// La clé de traduction d'une issue (essai ou message) : `favia.raison.<code>`, connue ou non.
export const RAISONS = Object.freeze(['ok', 'refusee', 'credit', 'limite', 'modele', 'indisponible', 'injoignable', 'requete', 'illisible', 'refus', 'pas-su',
  'pas-de-cle', 'eteint', 'plafond', 'sortie-refusee', 'autre-fournisseur', 'cle', 'coffre', 'base', 'abonnement', 'changee', 'session']);
export function cleRaison(code) { return RAISONS.includes(code) ? `favia.raison.${code}` : null; }
