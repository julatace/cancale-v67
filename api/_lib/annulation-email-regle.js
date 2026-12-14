// ════════════════════════════════════════════════════════════════════════════
//  (13 déc. 2026, annulation-email) « L'ACHETEUR A ANNULÉ » — LA RÈGLE QUE L'APP ET LE SERVEUR PARTAGENT
// ════════════════════════════════════════════════════════════════════════════
// Julien (13 déc.) : « Regarde l'acheteur a annulé je veux que ça soit mis à jour avant de capter sur Vinted ».
// Le serveur (api/email-inbound.js, lecture : api/_lib/annulation-email.js) range UNE ligne par vente annulée
// constatée par e-mail : `vente_annulee_email_{tx}` — reliée à SA transaction par la CONVERSATION du lien
// « Aller sur la conversation », jamais par le titre.
// Ici : ce que l'app lit (scalaires de `meta`, §4.4) et comment une commande lue devient « annulée ».
//
// L'ÉTAT LE PLUS FRAIS GAGNE (§5) : la liste des ventes relue APRÈS l'e-mail (`capturedAt` de SA ligne) fait foi ;
// relue avant (ou date inconnue), l'e-mail constate l'annulation. La commande prend alors l'état « Commande
// annulée » et `transaction_user_status: 'failed'` — ce que Vinted écrit d'une vente annulée : toutes les règles
// existantes (`PAS_UNE_VENTE`, `classifyOrderStatus`, `aExpedier`, la preuve de vente) la voient revenue, sans
// qu'aucune d'elles change. L'état lu reste sur `statut_avant_annulation_email`.
//
// Module PUR, sans import (budget de vitesse de l'app). Contrôlé par scripts/audit-annulation-email.cjs.
// ════════════════════════════════════════════════════════════════════════════
export const PREFIXE_ANNULEE_EMAIL = 'vente_annulee_email_';
export const STATUT_ANNULEE_EMAIL = 'Commande annulée';
export const SELECT_ANNULEES = 'tx:meta->>tx,at:meta->>emailAt,uid:meta->>uid';
export const REQ_ANNULEES = `id=like.${PREFIXE_ANNULEE_EMAIL}*&select=${SELECT_ANNULEES}`;
const str = (v) => String(v == null ? '' : v).trim();
const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };

// Les lignes lues ⇒ Map tx → { at (ms), uid } ; `null` (pas su) ⇒ null. Une ligne sans n° ou sans date ne vaut rien.
export function indexAnnulees(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = new Map();
  for (const l of lignes) {
    const tx = str(l && l.tx), at = msDe(l && l.at);
    if (!/^\d{4,20}$/.test(tx) || at == null) continue;
    const a = out.get(tx);
    if (!a || at < a.at) out.set(tx, { at, uid: str(l.uid) });
  }
  return out;
}

// Une commande, et la date de lecture de SA liste ⇒ l'annulation qui s'applique, ou null.
export function annulationDe(o, index, capturedAt, uid = '') {
  if (!o || o.transaction_id == null || !(index instanceof Map)) return null;
  const a = index.get(str(o.transaction_id));
  if (!a) return null;
  // Le compte rangé par le serveur contredit celui de la liste : l'identité est douteuse, rien.
  if (a.uid && str(uid) && a.uid !== str(uid)) return null;
  const cap = msDe(capturedAt);
  // La liste relue APRÈS l'e-mail fait foi (qu'elle dise annulée ou non).
  if (cap != null && cap > a.at) return null;
  return a;
}

// La liste des commandes d'une ligne ⇒ la même liste (même objet si rien ne change), annulées par e-mail posées.
export function annulerParEmail(commandes, index, capturedAt, uid = '') {
  if (!Array.isArray(commandes) || !(index instanceof Map) || !index.size) return commandes;
  let change = false;
  const out = commandes.map((o) => {
    if (o && o.annulee_par_email) return o;
    const a = annulationDe(o, index, capturedAt, uid);
    if (!a) return o;
    change = true;
    return { ...o, status: STATUT_ANNULEE_EMAIL, transaction_user_status: 'failed', statut_avant_annulation_email: o.status == null ? '' : o.status, annulee_par_email: new Date(a.at).toISOString() };
  });
  return change ? out : commandes;
}
