// ── LE PARCOURS D'UN ARTICLE EN ATTENTE (3 déc., lot photos-parcours) ───────────────────────────────────────────────
// Julien (3 déc.) : « préparer mes photos, ça peut être mieux. On peut avoir un meilleur rendu, un meilleur accompagnement, un
// meilleur suivi ». Cinq étapes, dans l'ordre où il les fait : Photos → N° → Infos → Achat → Publier. Chaque article dit où il
// en est (pastilles dans la liste, frise en tête de la fiche) ; l'étape « en cours » est la 1re qui n'est pas faite.
//
// Règle PURE (aucune lecture) : elle ne fait que LIRE la fiche et ce que l'écran sait déjà. Aucune étape n'est cochée sur une
// ressemblance : l'achat est « fait » par SON lien (`buyFromId`, la règle `etatAchat`) ou par un prix d'achat qu'il a SAISI ;
// « Publier » est « fait » seulement si l'annonce est RECONNUE par identité (N° porté par une annonce / vente, lien, référence,
// marque lue) ; « J'ai posté » sans annonce vue = « en cours », jamais « fait ». Le nombre de photos pas su ⇒ « à faire »
// (jamais « fait » sur une supposition) — sauf une annonce qu'il a POSTÉE ou qui est RECONNUE : un site n'accepte pas une
// annonce sans photo, les photos ont donc été faites (VRM ne les a seulement pas toutes).
import { etatAchat } from '../publier/avantPublier.js';

export const ETAPES = Object.freeze(['photos', 'numero', 'infos', 'achat', 'publier']);

// Le nombre de photos CONNU de la fiche : celles déposées à la création (`depot.photos`), celles d'une reprise
// (`photosOrigine`), sinon `nConnu` (la couverture lue dans le dossier photo ⇒ au moins 1). Rien de connu ⇒ 0.
export function photosConnues(f, nConnu = 0) {
  const x = f && typeof f === 'object' ? f : {};
  const a = x.depot && Array.isArray(x.depot.photos) ? x.depot.photos.length : 0;
  const b = Array.isArray(x.photosOrigine) ? x.photosOrigine.filter(Boolean).length : 0;
  const c = Number.isFinite(Number(nConnu)) ? Math.max(0, Math.floor(Number(nConnu))) : 0;
  return Math.max(a, b, c);
}

// `f` : la fiche (avec le prix d'achat saisi déjà fusionné — `ficheAvecSaisie`) ; `reconnue` : le N° est porté par une annonce /
// vente reconnue PAR IDENTITÉ (l'écran le sait : `etat.portes`) ; `nPhotos` : ce que l'écran sait des photos (voir plus haut).
// Rend { etapes: [{ cle, etat }], faites, total, courante } — etat : 'fait' · 'en-cours' · 'a-faire'.
export function parcoursArticle(f, { reconnue = false, nPhotos = 0 } = {}) {
  const x = f && typeof f === 'object' ? f : {};
  const prix = Number(String(x.prix == null ? '' : x.prix).replace(',', '.'));
  const a = etatAchat(x);
  const faits = {
    photos: photosConnues(x, nPhotos) > 0 || reconnue === true || !!x.posteAt,
    numero: String(x.numero == null ? '' : x.numero).trim() !== '',
    infos: String(x.titre || '').trim() !== '' && Number.isFinite(prix) && prix > 0,
    achat: a.relie === true || a.etat === 'saisi',
    publier: reconnue === true,
  };
  const courante = ETAPES.find((k) => !faits[k]) || '';
  const etapes = ETAPES.map((k) => ({ cle: k, etat: faits[k] ? 'fait' : k === 'publier' && x.posteAt ? 'en-cours' : k === courante ? 'en-cours' : 'a-faire' }));
  return { etapes, faites: ETAPES.filter((k) => faits[k]).length, total: ETAPES.length, courante };
}
