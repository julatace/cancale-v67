// ── À QUI APPARTIENT UNE LIGNE ÉCRITE PAR LE SERVEUR ? ────────────────────────
// Les routes `api/*` tournent sans vendeur connecté : un email qui arrive, un
// rappel d'expédition, un abonnement aux notifications. Tant que la base n'est
// pas cloisonnée, la question ne se pose pas — il n'y a qu'un jeu de données.
//
// ⚠️ Dès que la migration multi-vendeurs est passée (colonne `owner` + RLS),
// une ligne écrite SANS propriétaire n'appartient à personne : le vendeur ne la
// verra jamais, et l'email arrivé pendant la nuit sera silencieusement perdu.
// La clé de service contourne bien RLS pour ÉCRIRE, mais elle ne devine pas à
// qui la ligne est destinée.
//
// Réglage : `VRM_OWNER_UID` (variable d'environnement Vercel) = l'identifiant du
// vendeur propriétaire de cette installation. Tant qu'elle n'est pas définie, on
// n'ajoute rien et le comportement reste EXACTEMENT celui d'aujourd'hui.
//
// ⚠️ Limite assumée, à dire clairement : ceci couvre **une installation, un
// vendeur**. Pour héberger plusieurs vendeurs sur la même instance, il faudra
// rattacher chaque email entrant à un vendeur (par l'adresse de réception) —
// c'est un chantier à part, pas une variable d'environnement.
const OWNER = process.env.VRM_OWNER_UID || '';

// ── LE VENDEUR DE LA REQUÊTE EN COURS ────────────────────────────────────────
// ⚠️ Vit ICI et pas dans email-inbound : `_lib/push.js` en a besoin AUSSI. Sans
// ça, les notifications d'une vente partaient sur les appareils de TOUS les
// vendeurs (la ligne `push_subs` était lue sans filtre) — le genre de fuite
// qu'on ne voit qu'en recevant la notification de quelqu'un d'autre.
// AsyncLocalStorage et pas une variable de module : une fonction serverless
// traite plusieurs requêtes en parallèle dans la même instance.
import { AsyncLocalStorage } from 'node:async_hooks';
export const contexteVendeur = new AsyncLocalStorage();
export const proprietaireCourant = () => (contexteVendeur.getStore() || {}).owner || '';
// Toute lecture métier exige un propriétaire explicite, même si le schéma
// est ancien ou indisponible. Une erreur ne doit jamais élargir les droits.
export async function duVendeur(url, _cloisonnee) {
  const owner = proprietaireCourant();
  if (!owner) throw new Error('Propriétaire de la requête requis');
  return url + (url.includes('?') ? '&' : '?') + `owner=eq.${encodeURIComponent(owner)}`;
}

// Ajoute le propriétaire à une ligne à écrire (sans effet s'il n'est pas réglé).
// (17 déc., securite-serveur, S3-8) Le VENDEUR DE LA REQUÊTE d'abord : estampiller `VRM_OWNER_UID` pendant le tour d'un
// autre vendeur écrirait chez le propriétaire de l'installation, sans aucune erreur. `VRM_OWNER_UID` ne sert plus
// qu'hors de tout tour de vendeur (emails non cloisonnés, mémos de l'installation), comme avant.
const ownerEcriture = () => proprietaireCourant() || OWNER;
export const withOwner = (row) => { const o = ownerEcriture(); return o ? { owner: o, ...row } : row; };

// Idem pour un lot de lignes.
export const withOwnerAll = (rows) => (Array.isArray(rows) ? rows.map(withOwner) : rows);

// La cible d'upsert change avec la clé primaire : `(owner, id)` une fois migré.
export const conflictTarget = (base = 'id') => (ownerEcriture() ? `owner,${base}` : base);

export const ownerConfigured = () => !!OWNER;
