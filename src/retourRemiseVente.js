// ── src/retourRemiseVente.js — « REMETTRE EN VENTE » UN RETOUR, EN UN TOUCHER (22 déc., concurrents-vinted) ──────────────────
// Le retour revenu chez lui (remis en stock) a SON annonce Vinted d'origine, VENDUE puis revenue : par identité (l'annonce de
// la vente, `itemId`), jamais par titre. Le toucher envoie UNE commande `remettre` (extension 5.770, `remettreretour`) : le moteur
// de republication remet l'annonce en ligne DEPUIS LE COFFRE en mode `dupliquer` — l'annonce vendue n'est jamais supprimée,
// toutes les gardes de l'extension tiennent (compte de l'onglet, plafonds, captcha, prudence, pause 403/429).
// Le N° : celui de la remise (`remis.num`, gardé par identité) ; un N° d'ARCHIVE (013) ne se redonne jamais ⇒ la nouvelle annonce
// part sans N° repris (il en prendra un neuf, §5) ; pas de N° ⇒ rien n'est deviné.
// Ce module ne fait que DÉCIDER (aucune lecture, aucun envoi) : { ok, item, uid, num } ou { ok:false, raison }.

export function planRemiseRetour({ plateforme = '', item = '', uid = '', num = '', archive = false, remis = true } = {}) {
  if (plateforme !== 'vinted') return { ok: false, raison: 'site' };
  if (!remis) return { ok: false, raison: 'pas-remis' };
  const id = String(item == null ? '' : item);
  if (!/^\d{4,15}$/.test(id)) return { ok: false, raison: 'sans-annonce' };
  const compte = String(uid == null ? '' : uid);
  if (!/^\d{1,15}$/.test(compte)) return { ok: false, raison: 'sans-compte' };
  const n = String(num == null ? '' : num).trim();
  return { ok: true, item: id, uid: compte, num: n && !archive ? n.slice(0, 12) : '' };
}
