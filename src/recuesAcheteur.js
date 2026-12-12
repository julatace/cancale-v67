// ════════════════════════════════════════════════════════════════════════════
//  « <ACHETEUR> A REÇU SA COMMANDE » — CE QUE L'APP LIT (11 déc., colis-deduits)
//  La règle est api/_lib/recues-relier.js (`relierRecues`), la MÊME que le widget et les rappels
//  (api/_lib/depart-vente.js `lirePreuvesDepart`). Ce module lit, rien d'autre :
//    · les lignes rangées par le serveur (`email_recu_*`, scalaires) ;
//    · les e-mails GARDÉS avant cette règle (`email_inconnu_*`, famille « Commande mise à jour »,
//      corps coupé à 2 000 caractères : le lien de la conversation y est), relus par la même règle ;
//      une ligne déjà rangée (même clé) gagne toujours ;
//    · le pseudo de l'acheteur et la conversation des ventes EN COURS (le détail de SA transaction,
//      trois champs projetés — jamais `select=data`).
//  Une lecture ratée ⇒ `null` pour elle (« pas su ») : la preuve manque, la vente reste à envoyer.
//  Rien n'est écrit : c'est une relecture, idempotente.
// ════════════════════════════════════════════════════════════════════════════
import { relierRecues, REQ_RECUES, REQ_ACHETEURS } from '../api/_lib/recues-relier.js';
// La lecture d'un e-mail gardé (api/_lib/commande-recue.js) n'est chargée QUE s'il y en a un à relire (budget de vitesse).
const lecteur = () => import('../api/_lib/commande-recue.js');

export const FENETRE_RECUES_J = 14;   // Vinted finalise seule ~2 jours après la réception : au-delà, l’e-mail ne sort plus rien (et le relire coûte ~2 Ko chacun)
export const MAX_GARDEES = 80;
const sansTable = (q) => String(q).replace(/^app_data\?/, '');
export const requeteRecuesGardees = (maintenant = Date.now()) => {
  const depuis = new Date(maintenant - FENETRE_RECUES_J * 86400000).toISOString();
  return `id=like.email_inconnu_*&data->>subject=ilike.*Commande%20mise*&data->>brut=ilike.*re%C3%A7u%20sa%20commande*&data->>receivedAt=gte.${encodeURIComponent(depuis)}`
    + `&select=id,subject:data->>subject,receivedAt:data->>receivedAt,brut:data->>brut&order=id.asc&limit=${MAX_GARDEES}`;
};

// lire(query) → tableau | null (lireTout de l'app). Rend { lignes, acheteurs } — chacun null s'il n'a pas été lu.
export async function lireRecuesAcheteur(lire, maintenant = Date.now()) {
  const sur = async (q) => { try { const r = await lire(q); return Array.isArray(r) ? r : null; } catch (_) { return null; } };
  const [rangees, gardees, acheteurs] = await Promise.all([sur(sansTable(REQ_RECUES)), sur(requeteRecuesGardees(maintenant)), sur(sansTable(REQ_ACHETEURS))]);
  if (!rangees) return { lignes: null, acheteurs };
  const deja = new Set(rangees.map((r) => r && r.cle).filter(Boolean));
  const relues = [];
  const { recueDUnGarde } = gardees && gardees.length ? await lecteur() : { recueDUnGarde: null };
  for (const g of gardees || []) {
    const l = recueDUnGarde(g);
    if (!l || deja.has(l.cleLigne)) continue;
    deja.add(l.cleLigne);
    relues.push({ cle: l.cleLigne, pseudo: l.pseudo, conv: l.conv, tx: l.transaction, at: l.emailAt, r: l.receivedAt, relue: true });
  }
  return { lignes: [...rangees, ...relues], acheteurs };
}

// La liaison, pour l'écran : { parTx, nonRelies } ou null. `ventes` : les commandes lues (conversation),
// `enAttente` : les n° que Vinted dit « à expédier ».
export function recuesLiees(lu, { ventes = [], enAttente = [] } = {}) {
  if (!lu || !Array.isArray(lu.lignes)) return null;
  const convParTx = {};
  for (const o of Array.isArray(ventes) ? ventes : []) if (o && o.transaction_id != null && o.conversation_id != null) convParTx[String(o.transaction_id)] = String(o.conversation_id);
  return relierRecues(lu.lignes, { acheteurs: lu.acheteurs, convParTx, enAttente });
}
