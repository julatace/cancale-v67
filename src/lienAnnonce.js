// ════════════════════════════════════════════════════════════════════════════
// LE LIEN « CETTE ANNONCE » DE L'EXTENSION (24 déc., train app 7 — demandé par le train ext 19, `numtuile`)
// ════════════════════════════════════════════════════════════════════════════
// Le panneau pose un emplacement N° sur chaque tuile ; le toucher ouvre VRM sur
// `?tab=annonces&site=vinted&annonce=<id>&numero=modifier`. L'app ouvre la fiche de CETTE annonce :
//   · l'annonce a un N° (la fiche de l'annonce, `vinted_annonce_numeros[id].numero`, par SON identifiant) ⇒ la fiche
//     de ce N° (la loupe, ouverture directe) ;
//   · sans N° ⇒ la loupe sur SON identifiant (« Annonces sans N° », une entrée par identifiant).
// Jamais par le titre. Rien n'est écrit : le N° ne change que par SON geste dans la fiche.
// `numero=modifier` est gardé (`modifier: true`) pour l'éditeur du N° de la fiche.
// ════════════════════════════════════════════════════════════════════════════
export const ID_ANNONCE = /^[0-9]{3,15}$/;
// La demande « modifier le N° » gardée le temps qu'Annonces lise SA liste (src/ecrans/AnnoncesEgalite.jsx l'ouvre puis l'efface).
export const CLE_LIEN_NUMERO = 'vrm_lien_numero';

export function lireLienAnnonce(params) {
  try {
    const p = params instanceof URLSearchParams ? params : new URLSearchParams(String(params || ''));
    const id = String(p.get('annonce') || '').trim();
    if (!ID_ANNONCE.test(id)) return null;
    const site = String(p.get('site') || 'vinted');
    if (site !== 'vinted') return null;   // une annonce eBay a son SKU, Leboncoin sa référence : pas ce lien
    return { id, modifier: p.get('numero') === 'modifier' };
  } catch (_) { return null; }
}

// Ce que la loupe doit chercher : le N° de la fiche de CETTE annonce s'il est su, sinon son identifiant.
export function rechercheDuLien(lien, fiches) {
  if (!lien || !ID_ANNONCE.test(String(lien.id || ''))) return null;
  const f = fiches && typeof fiches === 'object' ? fiches[lien.id] : null;
  const n = f && f.numero != null ? String(f.numero).trim() : '';
  return n && n.length <= 64 ? { q: n, par: 'numero' } : { q: lien.id, par: 'annonce' };
}
