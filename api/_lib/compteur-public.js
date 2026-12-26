// ═══════════════════════════════════════════════════════════════════════════
// LE COMPTEUR PUBLIC — « AU MOINS N VENDEURS ONT RELIÉ UN COMPTE À VRM » (24 déc. 2026, prop. 94)
// `GET /api/compte?mode=compteur-public` (public, sans session)
// ═══════════════════════════════════════════════════════════════════════════
// Décision de Julien du 24 déc. : « lu au serveur, agrégé et anonyme, en cache ; s'il n'est pas sûr, n'affiche rien ».
// CE QU'IL COMPTE : les comptes VRM DISTINCTS qui ont au moins un compte de revente relié (`vinted_accounts.owner`), le
// propriétaire NEUTRE (quarantaine) écarté. Un fait vérifiable en base, jamais une estimation.
// CE QU'IL REND : `{ ok: true, vendeurs: n | null }` — un NOMBRE seul (aucun identifiant, aucune liste), ARRONDI VERS LE BAS
// à la dizaine (« au moins », jamais un chiffre gonflé), et `null` (la page n'affiche rien) quand :
//   · la lecture a raté ou n'est pas complète (« pas su » ne vaut pas un nombre) ;
//   · le total est sous SEUIL_VENDEURS (un petit nombre ne rassure personne et se recoupe trop facilement).
// LÉGER : une lecture d'une seule colonne, paginée (`lireTout`), gardée 1 h en mémoire par instance, et la réponse porte
// `Cache-Control: public, s-maxage=3600` (la base ne voit qu'une lecture par heure, quel que soit le nombre de visiteurs).
// Exécuté par scripts/audit-compteur-public.cjs (route EXÉCUTÉE contre une fausse base, `--prouve`).
// ═══════════════════════════════════════════════════════════════════════════
import { fetchAvecDelai } from './fetch-delai.js';
import { lireTout } from './pilotage.js';

export const SEUIL_VENDEURS = 20;
export const PAS_ARRONDI = 10;
export const CACHE_MS = 60 * 60 * 1000;
const NEUTRE = '00000000-0000-0000-0000-000000000000';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Les comptes VRM distincts parmi les lignes lues ; `null` si rien n'a été lu.
export function compterVendeurs(lignes) {
  if (!Array.isArray(lignes)) return null;
  const vus = new Set();
  for (const x of lignes) { const o = x && String(x.owner || ''); if (UUID.test(o) && o !== NEUTRE) vus.add(o.toLowerCase()); }
  return vus.size;
}
// Ce qui peut s'afficher : arrondi VERS LE BAS, et rien sous le seuil.
export function nombrePublic(n) {
  if (!Number.isInteger(n) || n < SEUIL_VENDEURS) return null;
  return Math.floor(n / PAS_ARRONDI) * PAS_ARRONDI;
}

let memo = null;
export const viderMemoireCompteur = () => { memo = null; };
export async function compteurPublic({ env = process.env, fetcher = fetchAvecDelai, maintenant = Date.now() } = {}) {
  if (memo && maintenant - memo.at < CACHE_MS) return memo.corps;
  let lignes = null;
  try { lignes = await lireTout(env, fetcher, 'vinted_accounts?owner=not.is.null&select=owner'); } catch (_) { lignes = null; }
  const corps = { ok: true, vendeurs: nombrePublic(compterVendeurs(lignes)) };
  // Une lecture ratée n'est pas gardée une heure : la suivante réessaie.
  if (lignes) memo = { at: maintenant, corps };
  return corps;
}
export async function routeCompteurPublic(req, res, deps = {}) {
  if (String((req && req.method) || 'GET').toUpperCase() !== 'GET') { res.status(405).json({ erreur: 'GET seulement' }); return; }
  const corps = await compteurPublic(deps);
  try { res.setHeader('Cache-Control', corps.vendeurs == null ? 'public, s-maxage=300' : 'public, s-maxage=3600, stale-while-revalidate=86400'); } catch (_) {}
  res.status(200).json(corps);
}
