// ════════════════════════════════════════════════════════════════════════════
//  « LE PLUS UTILISÉ » : UN OUI OU UN NON, MESURÉ (26 déc. 2026, demande de Julien)
// ════════════════════════════════════════════════════════════════════════════
//  L'écrire sans abonnés serait une pratique commerciale trompeuse (L121-2 du Code de la consommation). La carte Pro dit donc
//  « Notre choix », et « Le plus utilisé » seulement quand le SERVEUR rend `true` :
//    · au moins SEUIL_ABONNES abonnements PAYANTS et ACTIFS (payés : ni essai, ni mode test, ni propriétaire, ni résilié échu), et
//    · Pro STRICTEMENT devant chaque autre offre payante.
//  Rien d'autre ne sort d'ici : aucun nombre, aucun classement (la route publique est lue par tout le monde). Base muette, réponse
//  incomplète (la page est coupée), forme inattendue ⇒ `false` ⇒ « Notre choix ».
//  scripts/audit-plus-utilise.cjs rejoue la règle et ses mutations.
// ════════════════════════════════════════════════════════════════════════════
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';

export const SEUIL_ABONNES = 20;
const PAYANTES = ['extension', 'pro', 'illimite'];

// `lignes` : les lignes d'`abonnements` ({ owner, statut, plan, mode_test, fin_periode }). `maintenant` en ms.
export function proEnTete(lignes, { maintenant = Date.now(), proprietaire = null } = {}) {
  if (!Array.isArray(lignes)) return false;
  const n = { extension: 0, pro: 0, illimite: 0 };
  const vus = new Set();
  for (const l of lignes) {
    if (!l || l.statut !== 'active' || l.mode_test === true || !PAYANTES.includes(l.plan)) continue;
    if (!l.owner || l.owner === proprietaire || vus.has(l.owner)) continue;
    const fin = Date.parse(l.fin_periode || '');
    if (!Number.isFinite(fin) || fin <= maintenant) continue;   // une période finie n'est plus un abonnement actif
    vus.add(l.owner); n[l.plan]++;
  }
  return n.extension + n.pro + n.illimite >= SEUIL_ABONNES && n.pro > n.extension && n.pro > n.illimite;
}

const PAGE = 1000;
let memo = null;   // { le, oui } — au plus une lecture par heure et par instance (la route est aussi en cache public)
export async function proLePlusUtilise({ lire = null, maintenant = Date.now(), proprietaire = null, url = process.env.SUPABASE_URL, cle = process.env.SUPABASE_SERVICE_KEY } = {}) {
  if (!lire && !(url && cle)) return false;
  if (!lire && memo && maintenant - memo.le < 3600e3) return memo.oui;
  let oui = false;
  try {
    const lignes = lire ? await lire() : await (async () => {
      const r = await fetchAvecDelai(`${url}/rest/v1/abonnements?select=owner,statut,plan,mode_test,fin_periode&statut=eq.active&limit=${PAGE}`, { headers: sbCle(cle) });
      const j = r.ok ? await r.json() : null;
      return Array.isArray(j) && j.length < PAGE ? j : null;   // une page pleine est peut-être coupée : pas su ⇒ non
    })();
    oui = proEnTete(lignes, { maintenant, proprietaire });
  } catch (_) { oui = false; }
  if (!lire) memo = { le: maintenant, oui };
  return oui;
}
