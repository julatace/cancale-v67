// ── src/vestiaire/acheteurVc.js — L'ACHETEUR D'UNE VENTE VESTIAIRE ET LA PERSONNE D'UNE CONVERSATION (11 déc., vestiaire-egalite) ──
// Julien (vente du sac, 7 déc.) : « la photo de l'acheteur n'apparaît pas ». Mesuré le 11 déc. (lecture seule) : `vc_ventes` ne
// portait rien de l'acheteur, `vc_messages.conversations[].photo` est la photo de l'ARTICLE. Ce que Vestiaire donne :
//   · la frise de la vente : l'IDENTIFIANT de l'acheteur (`contact.customerId`) — rangé par l'extension 5.610 en `acheteurId` ;
//   · la clé d'une conversation : `{identifiant de la personne}-{article}` (mesuré : la conversation de l'acheteur porte SON id) ;
//   · la photo et le pseudo d'une personne, PAR SON IDENTIFIANT (`vc_personnes.personnes[id]`, extension 5.610).
// Règle : la personne n'est jamais devinée — ni par le titre, ni par la conversation « la plus probable » ; seul l'identifiant
// relie. Sans photo connue ⇒ ses initiales (pseudo) ; sans pseudo ni photo ⇒ rien (jamais un faux visage).
// Module PUR, sans import.
const txt = (v) => (v == null ? '' : String(v).trim());
export const RE_PHOTO_PERSONNE_VC = /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i;
const RE_ID = /^\d{3,12}$/;
const RE_PSEUDO = /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u;

// L'identifiant de l'acheteur d'une vente (`vc_ventes.ventes[id].acheteurId`, lu sur SA frise) ; '' = pas su.
export function acheteurIdVenteVc(v) {
  const id = txt(v && v.acheteurId);
  return RE_ID.test(id) ? id : '';
}

// La personne d'une conversation : la première moitié de sa clé, SEULEMENT si la seconde moitié est l'article de la
// conversation (`pid`). Une clé d'une autre forme ⇒ '' (rien n'est tiré d'ailleurs).
export function personneIdConvVc(conv, pid) {
  const m = /^(\d{3,12})-(\d{3,15})$/.exec(txt(conv));
  if (!m) return '';
  const p = txt(pid);
  if (p && p !== m[2]) return '';
  return m[1];
}

// `{ photo, pseudo }` de la personne `id` dans `personnes` (`vc_personnes.personnes`), ou null (pas connue).
// `photo` : une adresse sous images.vestiairecollective.com/…/profil/…, sinon null (pas de photo ⇒ initiales).
export function personneVc(id, personnes) {
  const k = txt(id);
  if (!RE_ID.test(k) || !personnes || typeof personnes !== 'object') return null;
  const p = personnes[k];
  if (!p || typeof p !== 'object') return null;
  // L'image « pas de photo » de Vestiaire (`…/profil/missing_avatar.gif`, mesurée 89 fois sur 107) n'est PAS une photo.
  const photo = RE_PHOTO_PERSONNE_VC.test(txt(p.photo)) && !/missing_avatar|default_avatar|avatar_default/i.test(txt(p.photo)) ? txt(p.photo) : null;
  const pseudo = RE_PSEUDO.test(txt(p.pseudo)) ? txt(p.pseudo) : '';
  if (!photo && !pseudo) return null;
  return { id: k, photo, pseudo };
}

// L'acheteur d'une vente Vestiaire : `{ id, photo, pseudo }` par SON identifiant, ou null.
export const acheteurVenteVc = (v, personnes) => personneVc(acheteurIdVenteVc(v), personnes);
