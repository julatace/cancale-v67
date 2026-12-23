// ════════════════════════════════════════════════════════════════════════════
//  LES ACHATS À VÉRIFIER AVANT LA DATE LIMITE (29 nov., lot achats-plus — retenu le 11 oct.)
//  Après la livraison, Vinted laisse un délai pour signaler un problème ; passé ce délai la commande se valide seule.
//  Module PUR : l'écran lit, ce module range.
//
//  MESURÉ (lecture seule, 29 nov.) :
//   · la DURÉE : les 95 e-mails « … - Confirmation requise » disent « Tu as jusqu'au JJ mmm HH:MM pour signaler un
//     problème » — l'heure dite est l'heure de RÉCEPTION de l'e-mail + 48 h (à 1–3 minutes près, 95 sur 95) ;
//     ces e-mails ne portent AUCUNE identité de l'achat (ni n° de transaction, ni lien) : ils ne relient rien (§5) ;
//   · l'INSTANT de la livraison, par identité : le suivi Vinted de l'achat (`harvest_{uid}_suivi_{tx}`, écrit par
//     l'extension, son n° de transaction dans le nom de la ligne) : la dernière étape `dernier` = { code, at } ;
//     `code: 'delivered'` ⇒ livré à `at`. Aucun champ « fin du délai » n'existe dans la transaction ni dans le suivi.
//  ⇒ « à vérifier avant » = livré (prouvé par SON suivi) + 48 h, tant que ce n'est pas passé et que l'achat n'est ni
//    finalisé ni annulé. Livré sans instant lu ⇒ compté à part (« délai pas lu »), jamais une date inventée.
//  ⚠️ PAS d'alerte « achat jamais arrivé » (refusée le 11 oct.) : seuls les achats LIVRÉS dont le délai court.
// ════════════════════════════════════════════════════════════════════════════
export const DELAI_SIGNALER_MS = 48 * 3600e3;
// La projection (scalaires, §4.4) : le n° de la transaction (nom de la ligne) et la dernière étape du suivi Vinted.
export const SELECT_SUIVIS_VINTED = 'id=like.harvest_%25_suivi_%25&select=id,dc:data->dernier->>code,dat:data->dernier->>at';

const str = (v) => (v == null ? '' : String(v)).trim();
const FINI = /^(?:completed|failed)$/i;
// « Commande livrée » dit par Vinted (le statut de la liste « Mes achats ») : livré, instant pas dit.
const LIVREE_STATUT = /commande\s+livr[ée]e|\bdelivered\b/i;

// Lignes projetées ⇒ Map tx → instant de livraison (ms). `null` (lecture ratée) reste `null` : pas su.
export function livraisonsDeLignes(rows) {
  if (!Array.isArray(rows)) return null;
  const m = new Map();
  for (const r of rows) {
    const tx = (/_suivi_(\d{6,20})$/.exec(str(r && r.id)) || [])[1];
    if (!tx || str(r.dc) !== 'delivered') continue;
    const t = Date.parse(str(r.dat));
    if (Number.isFinite(t)) m.set(tx, Math.max(m.get(tx) || 0, t));
  }
  return m;
}

// `achats` : les commandes d'achat (`buysBase`) · `livraisons` : livraisonsDeLignes(...) · `maintenant` : ms.
// Rend null (pas su) ou { liste: [{ o, tx, livreLe, limite }] (la plus proche d'abord), sansInstant: [{ o, tx }] }.
export function achatsAVerifier({ achats, livraisons, maintenant = Date.now() }) {
  if (!Array.isArray(achats) || !(livraisons instanceof Map)) return null;
  const liste = [], sansInstant = [], vus = new Set();
  for (const o of achats) {
    if (!o || o.transaction_id == null) continue;
    const tx = str(o.transaction_id);
    if (!/^\d{6,}$/.test(tx) || vus.has(tx)) continue;
    vus.add(tx);
    if (FINI.test(str(o.transaction_user_status))) continue;          // validé ou annulé : plus rien à signaler
    const livre = livraisons.get(tx);
    if (Number.isFinite(livre)) {
      const limite = livre + DELAI_SIGNALER_MS;
      if (limite > maintenant && livre <= maintenant + 60e3) liste.push({ o, tx, livreLe: livre, limite });
      continue;
    }
    if (LIVREE_STATUT.test(str(o.status))) sansInstant.push({ o, tx });
  }
  liste.sort((a, b) => a.limite - b.limite || (a.tx < b.tx ? -1 : 1));
  return { liste, sansInstant };
}

// Le lien « Signaler un problème » : la conversation de CET achat sur Vinted (son n°), sinon sa transaction. Aucune écriture.
export const lienSignaler = (o) => (o && o.conversation_id != null && str(o.conversation_id)
  ? `https://www.vinted.fr/inbox/${encodeURIComponent(str(o.conversation_id))}`
  : `https://www.vinted.fr/member/transactions/${encodeURIComponent(str(o && o.transaction_id))}`);
