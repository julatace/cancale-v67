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
// ⚠️ (12 déc., audit de prod) Le sujet et la date filtrés sur `meta` (scalaires du déclencheur `vrm_meta`, migration 004),
// écrits AVANT `data->>brut` : à coût égal Postgres garde l'ordre écrit, et `data` n'est alors décompressé que pour les
// « Commande mise à jour » de la fenêtre (EXPLAIN de la vraie base : 157 → 14 ms, 10 300 → 2 370 blocs ; avant, la
// requête tout en `data->>` : 424 ms en moyenne, 2,4 s au pire). Un sujet de plus de 600 octets n'est pas dans `meta` :
// ces lignes sont relues à part (`requeteRecuesSansSujet`, bornée, filtre sur `meta` seul), triées ici par la MÊME règle.
export const MAX_SANS_SUJET = 40;
const SEL_GARDEES = 'id,subject:data->>subject,receivedAt:data->>receivedAt,brut:data->>brut';
// (27 déc.) À l'HEURE ronde : à la milliseconde, l'adresse changeait à chaque appel et la même lecture n'était jamais partagée.
const depuisRecues = (maintenant) => new Date(Math.floor((maintenant - FENETRE_RECUES_J * 86400000) / 3600000) * 3600000).toISOString();
export const requeteRecuesGardees = (maintenant = Date.now()) => {
  const depuis = depuisRecues(maintenant);
  return `id=like.email_inconnu_*&meta->>receivedAt=gte.${encodeURIComponent(depuis)}&meta->>subject=ilike.*Commande%20mise*&data->>brut=ilike.*re%C3%A7u%20sa%20commande*`
    + `&select=${SEL_GARDEES}&order=id.asc&limit=${MAX_GARDEES}`;
};
export const requeteRecuesSansSujet = (maintenant = Date.now()) => `id=like.email_inconnu_*&meta->>subject=is.null`
  + `&or=(meta->>receivedAt.gte.${encodeURIComponent(depuisRecues(maintenant))},meta->>receivedAt.is.null)`
  + `&select=${SEL_GARDEES}&order=id.asc&limit=${MAX_SANS_SUJET}`;
export function recueSansSujetRetenue(r, maintenant = Date.now()) {
  const recu = String((r && r.receivedAt) || '');
  return !!recu && recu >= depuisRecues(maintenant) && /Commande mise/i.test(String((r && r.subject) || '')) && /reçu sa commande/i.test(String((r && r.brut) || ''));
}

// lire(query) → tableau | null (lireTout de l'app). Rend { lignes, acheteurs } — chacun null s'il n'a pas été lu.
export async function lireRecuesAcheteur(lire, maintenant = Date.now()) {
  const sur = async (q) => { try { const r = await lire(q); return Array.isArray(r) ? r : null; } catch (_) { return null; } };
  const [rangees, gardeesMeta, sansSujet, acheteurs] = await Promise.all([sur(sansTable(REQ_RECUES)), sur(requeteRecuesGardees(maintenant)), sur(requeteRecuesSansSujet(maintenant)), sur(sansTable(REQ_ACHETEURS))]);
  // Une des deux lectures des e-mails gardés ratée ⇒ « pas su » pour eux (jamais une demi-liste).
  const vus = new Set((gardeesMeta || []).map((r) => r && r.id));
  const gardees = gardeesMeta && sansSujet ? [...gardeesMeta, ...sansSujet.filter((r) => r && !vus.has(r.id) && recueSansSujetRetenue(r, maintenant))] : null;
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
