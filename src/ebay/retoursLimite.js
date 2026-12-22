// ── src/ebay/retoursLimite.js — LA DATE LIMITE D'UN RETOUR eBAY, DITE DANS LA LISTE (22 déc., ebay-plus-22dec) ──
// Julien : « liste avec ce qu'il faut faire et la date limite ». La date est celle qu'eBay donne
// (`sellerResponseDue.respondByDate`, lue par api/_lib/ebay-apres-vente.js `retoursEbay` → `limite`) — jamais devinée :
// absente alors qu'eBay attend sa décision ⇒ « délai pas lu », dit. Un retour clos ou déjà remboursé ne dit rien.
import { tr, date as dateTr } from '../i18n/index.js';

// Rend { cle, t } : 'avant' (à venir) · 'passe' (dépassée) · 'pasLu' (eBay attend, date absente) · '' (rien à dire).
export function limiteRetour(r, maintenant = Date.now()) {
  if (!r || r.rembourse) return { cle: '', t: null };
  const e = String(r.etat || '').toUpperCase();
  if (/CLOSED|REFUND_ISSUED/.test(e)) return { cle: '', t: null };
  const t = Date.parse(r.limite || '');
  if (Number.isFinite(t)) return { cle: t < maintenant ? 'passe' : 'avant', t };
  return { cle: e === 'RETURN_REQUESTED' ? 'pasLu' : '', t: null };
}
export function limiteRetourTexte(r, maintenant = Date.now()) {
  const l = limiteRetour(r, maintenant);
  if (!l.cle) return '';
  return tr('eret.limite.' + l.cle, l.t != null ? { d: dateTr(l.t, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }) } : {});
}
