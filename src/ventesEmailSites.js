// (10 déc.) La règle des ventes Leboncoin / eBay / Vestiaire connues par e-mail a UN propriétaire, partagé avec le serveur
// (widget, rappels) : api/_lib/ventes-email-sites.js — importée telle quelle, jamais recopiée.
export * from '../api/_lib/ventes-email-sites.js';
import { venduDe, aMontrer } from '../api/_lib/ventes-email-sites.js';
// (26 déc.) La part d'UN site (l'espace d'un site ne montre que le sien) ; '' = tous. Aucune règle : la même liste, filtrée.
// (28 déc.) `site` peut être une LISTE de sites (les plateformes ouvertes à ce compte) : la même liste, filtrée par SITE.
export function ventesEmailDuSite(etat, site) {
  if (!site || !etat) return etat;
  const garde = Array.isArray(site) ? new Set(site) : null;
  const f = (l) => (Array.isArray(l) ? l.filter((x) => x && (garde ? garde.has(x.site) : x.site === site)) : l);
  const r = { ...etat, sures: f(etat.sures), aConfirmer: f(etat.aConfirmer), anciennes: f(etat.anciennes) };
  return { ...r, vendu: venduDe(r), nMontrer: aMontrer(r).length };
}
