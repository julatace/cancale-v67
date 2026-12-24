// ── OUVRIR « PUBLIER SUR 2 SITES » D'UN GESTE, DEPUIS N'IMPORTE QUEL ÉCRAN (23 déc., lot publier-deux-sites) ─────────────────────
// JS pur, aucune dépendance : la coque (src/App.jsx `HotePublication`) écoute l'évènement et monte le formulaire à la demande
// (src/publier/PublierDeuxSites.jsx). Point d'entrée convenu avec la nouvelle navigation (agent « vinted-ebay-archi ») :
//   ouvrirPublication({ article, sites, depuis, sourceRect })
//    · article    : la fiche de l'article en attente (`vrm_fiches_neuves`) — seul son `id` est transmis (la feuille relit la fiche),
//                   ou null pour une annonce neuve (les photos d'abord) ;
//    · sites      : ce qui est coché au départ, parmi 'vinted' et 'ebay' (vide ⇒ les deux) ;
//    · depuis     : 'creer' · 'publier-aussi' · 'fiche' · … (un mot court, rangé sur la feuille, `data-p2-depuis`) ;
//    · sourceRect : (facultatif) le DOMRect de la vignette d'où part le geste ; rendu tel quel dans `vrm:publication-lancee`
//                   pour que l'animation de la navigation parte de là (sans lui : un fondu).
// À la validation, la feuille émet `vrm:publication-lancee` { ficheId, numero, sites: { vinted, ebay }, depuis, sourceRect }.
export const EVT_PUBLICATION = 'vrm:publication';
export const EVT_PUBLICATION_LANCEE = 'vrm:publication-lancee';
export const SITES_DEUX = Object.freeze(['vinted', 'ebay']);

const rectSimple = (r) => {
  if (!r || typeof r !== 'object') return null;
  const n = (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v * 10) / 10 : null);
  const o = { x: n(r.x != null ? r.x : r.left), y: n(r.y != null ? r.y : r.top), width: n(r.width), height: n(r.height) };
  return o.x == null || o.y == null || o.width == null || o.height == null ? null : o;
};

export function detailPublication(opts = {}) {
  const o = opts && typeof opts === 'object' ? opts : {};
  const a = o.article && typeof o.article === 'object' ? o.article : null;
  const sites = (Array.isArray(o.sites) ? o.sites : []).filter((s) => SITES_DEUX.includes(s));
  return {
    ficheId: a && a.id != null ? String(a.id) : (typeof o.ficheId === 'string' ? o.ficheId : ''),
    sites: sites.length ? [...new Set(sites)] : SITES_DEUX.slice(),
    depuis: /^[a-z][a-z-]{0,23}$/.test(String(o.depuis || '')) ? String(o.depuis) : '',
    sourceRect: rectSimple(o.sourceRect),
  };
}

export function ouvrirPublication(opts = {}) {
  try { window.dispatchEvent(new CustomEvent(EVT_PUBLICATION, { detail: detailPublication(opts) })); } catch (_) {}
}
