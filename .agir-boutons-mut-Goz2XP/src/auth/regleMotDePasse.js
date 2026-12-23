// ── LA RÈGLE DU MOT DE PASSE VRM (16 déc., lot securite-connexion) ──────────
// Julien : « qu'on ne puisse pas hacker VRM ». Un mot de passe de 8 signes
// tombe vite quand une liste de mots de passe fuités est essayée en masse.
// UNE règle, un seul propriétaire, lue par : l'inscription et « nouveau mot de
// passe » (écran de connexion), « Changer mon mot de passe » (Réglages) et la
// page de récupération (`public/recuperation.js` en porte une COPIE — page
// statique, pas de bundle — que `audit-securite-connexion.cjs` compare à
// celle-ci sur les mêmes essais).
//
// ⚠️ Ce contrôle dans le navigateur n'est que du CONFORT (il dit tout de suite
//    quoi corriger). La vraie barrière est côté Supabase : Authentication →
//    Providers → Email → « Minimum password length » = 10 et « Password
//    requirements » = lettres et chiffres (geste de Julien, ou
//    `node scripts/configurer-auth-production.mjs --securite --appliquer`).
//    Les deux doivent dire la même chose, sinon l'écran accepte ce que le
//    serveur refuse (ou l'inverse).
export const MDP_MIN = 10;
// bcrypt (Supabase) ne lit que 72 octets ; au-delà, GoTrue refuse.
export const MDP_MAX = 72;

// Les plus fréquents parmi ceux qui passeraient « 10 signes, lettres et
// chiffres » (listes publiques de mots de passe fuités, version courte) : en
// minuscules, comparés sans casse. Pas une protection complète (c'est le rôle
// de la protection « mots de passe divulgués » de Supabase, offre Pro), juste
// les pires.
const TROP_COURANTS = new Set([
  'azerty1234', 'azertyuiop1', 'azerty12345', 'azerty123456', 'qwerty1234', 'qwertyuiop1', 'qwerty12345', 'qwerty123456',
  'password12', 'password123', 'password1234', 'motdepasse1', 'motdepasse12', 'motdepasse123',
  'abcdef1234', 'abcd123456', 'abc1234567', 'a123456789', '1234567890a', '123456789a', 'a1234567890',
  'iloveyou12', 'iloveyou123', 'soleil1234', 'bonjour123', 'bonjour1234', 'doudou1234', 'chouchou12',
  'vinted1234', 'vinted12345', 'vrmcenter1', 'vrm1234567', 'sneakers12', 'sneakers123', 'nike123456',
  'jordan1234', 'jordan12345', 'football12', 'football123', 'marseille13', 'loulou1234', 'nicolas123',
]);

// Au moins une lettre ET un chiffre (toutes langues : \p{L}, \p{N}).
export const lettresEtChiffres = (p) => /[\p{L}]/u.test(String(p || '')) && /[\p{N}]/u.test(String(p || ''));

// Les conditions AFFICHÉES sous le champ (inscription, nouveau mot de passe) : le texte
// et le contrôle viennent d'ici, comme MDP_MIN — l'écran ne peut pas dire autre chose
// que ce que la règle exige (`audit-securite-connexion` §B).
export const REGLES_AFFICHEES = [
  { id: 'longueur', cle: 'auth.regles.longueur', ok: (p) => String(p || '').length >= MDP_MIN },
  { id: 'lettres-chiffres', cle: 'auth.regles.lettresChiffres', ok: lettresEtChiffres },
];

const minuscules = (s) => String(s || '').toLowerCase();

// `null` si le mot de passe convient, sinon la raison (une clé stable) :
// 'court' · 'long' · 'melange' (lettres ET chiffres) · 'courant' · 'adresse'.
export function raisonMotDePasse(p, email = '') {
  if (typeof p !== 'string') return 'court';
  if (p.length < MDP_MIN) return 'court';
  if (new TextEncoder().encode(p).length > MDP_MAX) return 'long';
  if (!lettresEtChiffres(p)) return 'melange';
  const m = minuscules(p);
  if (TROP_COURANTS.has(m)) return 'courant';
  // Un seul signe répété (« aaaaaaaaa1 ») ou une suite simple ne protège rien.
  if (/^(.)\1+\d*$/.test(m) || /^\d*(.)\1+$/.test(m)) return 'courant';
  const local = minuscules(String(email || '').split('@')[0]).replace(/[^\p{L}\p{N}]/gu, '');
  if (local.length >= 4 && m.replace(/[^\p{L}\p{N}]/gu, '').includes(local)) return 'adresse';
  return null;
}

export const motDePasseValide = (p, email = '') => raisonMotDePasse(p, email) === null;

// La clé de texte (tr) de chaque raison.
export const CLE_RAISON = {
  court: 'auth.err.court',
  long: 'auth.err.long',
  melange: 'auth.err.melange',
  courant: 'auth.err.courant',
  adresse: 'auth.err.adresse',
};
