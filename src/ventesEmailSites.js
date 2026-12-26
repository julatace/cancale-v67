// (10 déc.) La règle des ventes Leboncoin / eBay / Vestiaire connues par e-mail a UN propriétaire, partagé avec le serveur
// (widget, rappels) : api/_lib/ventes-email-sites.js — importée telle quelle, jamais recopiée.
export * from '../api/_lib/ventes-email-sites.js';
import { pourVendu, aMontrer } from '../api/_lib/ventes-email-sites.js';
// (26 déc.) La part d'UN site (l'espace d'un site ne montre que le sien) ; '' = tous. Aucune règle : la même liste, filtrée.
export function ventesEmailDuSite(etat, site) {
  if (!site || !etat) return etat;
  const f = (l) => (Array.isArray(l) ? l.filter((x) => x && x.site === site) : l);
  const r = { ...etat, sures: f(etat.sures), aConfirmer: f(etat.aConfirmer) };
  return { ...r, vendu: pourVendu(r.sures), nMontrer: aMontrer(r).length };
}
