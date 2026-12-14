// ════════════════════════════════════════════════════════════════════════════
//  LE COMPTE VESTIAIRE, TOUT EN UN COUP D'ŒIL (11 déc. 2026) — module PUR (exécuté par scripts/audit-vestiaire-tout.cjs).
//  Julien : « quand je me connecte sur Vestiaire Collective, je veux tout voir dans VRM » — son compte (pseudo, photo), ses
//  infos (badge, articles vendus, conformité, vacances), ses messages, ses offres, ses ventes en cours et annulées, ses achats.
//  §2.11 : les mêmes informations que Vinted. Ce module ne LIT rien : il range ce que l'écran a lu (projections).
//  Les trois états partout : `undefined` en cours · `null` pas su (« — ») · valeur lue. « Rien lu » ne vaut jamais 0.
//  Les sources (mesurées en lecture seule le 11 déc., formes seulement) :
//    · `profils_sites.vestiaire[id]` = { photo: { url }, nom }   — écrit par l'extension 5.608 (photo + PSEUDO public) ;
//    · `sante_sites.vestiaire[id]`   = { badge, vendus, passRate, vacances, at } — la page du compte, lue par l'extension ;
//    · `vc_messages.compteurs[id]`   = { messages, at }          — les messages non lus que la page affiche ;
//    · `vc_offres.offres`            = { [id]: … }               — les offres reçues lues dans la messagerie ;
//    · `vc_ventes.ventes`            = { [productId]: … }        — une vente PROUVÉE (`venteVcProuvee`), jamais devinée ;
//    · `vc_achats`                   = { achats, lecture }       — ligne absente = jamais lus (pas « aucun »).
// ════════════════════════════════════════════════════════════════════════════
import { venteVcProuvee, vcVenteAnnulee, etapeMotVc, SOURCES_PREUVE_VC } from '../../api/_lib/vestiaire-regle.js';

const objet = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
export const ID_COMPTE_VC = /^\d{1,15}$/;
// La même règle que l'extension (vc.js, background.js `pseudoSiteValide`) : un pseudo public, jamais un prénom ni un e-mail.
export const PSEUDO_VC = /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u;
// Une photo de profil Vestiaire : sous images.vestiairecollective.com et `/profil/` (aussi redimensionnée), rien d'autre.
export const PHOTO_VC = /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/i;

// `profils_sites.vestiaire` projetée ⇒ { [id]: { nom, photo } } — seulement des valeurs valides.
export function profilsVcDe(carte) {
  const out = {};
  if (!objet(carte)) return out;
  for (const [id, e] of Object.entries(carte)) {
    if (!ID_COMPTE_VC.test(id) || !objet(e)) continue;
    const nom = typeof e.nom === 'string' && PSEUDO_VC.test(e.nom.trim()) ? e.nom.trim() : '';
    const photo = objet(e.photo) && typeof e.photo.url === 'string' && PHOTO_VC.test(e.photo.url) ? e.photo.url : '';
    if (nom || photo) out[id] = { nom, photo };
  }
  return out;
}

// Le nom à afficher : le pseudo LU, sinon le n° du compte (son identité) — jamais un nom deviné.
export const nomCompteVc = (id, profils) => (profils && profils[id] && profils[id].nom) || (ID_COMPTE_VC.test(String(id || '')) ? 'n° ' + id : '');

// Les infos du compte (la page du compte, `sante_sites`) : chaque champ lu ou null.
export function infosCompteVc(sante) {
  if (!objet(sante)) return null;
  const n = (x) => (typeof x === 'number' && Number.isFinite(x) && x >= 0 ? x : null);
  const pass = n(sante.passRate);
  return {
    badge: typeof sante.badge === 'string' && /^[\w -]{1,40}$/.test(sante.badge) ? sante.badge : null,
    vendus: n(sante.vendus),
    // `passRate` : un taux (0–1) ou un pourcentage (0–100) selon la page — écrit en pourcentage, jamais au-delà de 100.
    conformite: pass == null ? null : pass <= 1 ? Math.round(pass * 100) : pass <= 100 ? Math.round(pass) : null,
    vacances: sante.vacances === true ? true : sante.vacances === false ? false : null,
    at: typeof sante.at === 'string' ? sante.at : null,
  };
}

// Les ventes de CE compte : par identité (`compte`). Une vente sans compte relevé ne compte que s'il n'y a qu'UN compte connu
// (sinon on ne sait pas à qui elle est : elle n'entre dans aucun compte, jamais devinée).
export function ventesDuCompteVc(ventes, id, comptesConnus = 1) {
  if (!objet(ventes)) return null;
  const out = [];
  for (const [pid, v] of Object.entries(ventes)) {
    if (!objet(v)) continue;
    const c = String(v.compte || '');
    if (c ? c !== String(id) : comptesConnus !== 1) continue;
    const x = { ...v, productId: v.productId || pid };
    // Écrite par Vestiaire (sa liste de ventes ou l'e-mail, par l'identifiant de l'article) : vendue PROUVÉE, ou annulée
    // par SON mot (`venteVcProuvee` écarte les annulées : on les garde ici pour la case « Annulées », jamais comptées vendues).
    const ecrite = /^\d{3,15}$/.test(String(x.productId)) && (Array.isArray(x.sources) ? x.sources : []).some((s) => SOURCES_PREUVE_VC.includes(s));
    if (venteVcProuvee(x) || (ecrite && vcVenteAnnulee(x))) out.push(x);
  }
  return out;
}

// Les cases de Ventes (src/ventes/quatreCases.js : En cours · Terminées · Annulées · Retours) pour Vestiaire, par la règle de
// Vestiaire (`etapeMotVc`, `vcVenteAnnulee`) — la même que la liste « Toutes ».
export function casesVentesVc(liste) {
  if (!Array.isArray(liste)) return null;
  const n = { cours: 0, terminees: 0, annulees: 0 };
  for (const v of liste) {
    if (vcVenteAnnulee(v)) n.annulees++;
    else if (['terminee', 'versee'].includes(etapeMotVc(v))) n.terminees++;
    else n.cours++;
  }
  return n;
}

// Tout le compte : { id, nom, photo, infos, nonLus, offres, ventes: {cours, terminees, annulees} | null, achats: n | null }.
// `lu` : { profils, sante, messages, offres, ventes, achats } — chacun `undefined` (en cours), `null` (pas su) ou la projection.
export function resumeCompteVc(id, lu, comptesConnus = 1) {
  const L = lu || {};
  const profils = L.profils === undefined ? undefined : L.profils === null ? null : profilsVcDe(L.profils);
  const p = profils && profils[id] ? profils[id] : null;
  const sante = L.sante === undefined ? undefined : L.sante === null ? null : infosCompteVc(objet(L.sante) ? L.sante[id] : null);
  const cpt = L.messages === undefined ? undefined : L.messages === null ? null : (objet(L.messages) && objet(L.messages[id]) && Number.isFinite(Number(L.messages[id].messages)) ? Number(L.messages[id].messages) : null);
  const offres = L.offres === undefined ? undefined : L.offres === null ? null : objet(L.offres) ? Object.keys(L.offres).length : null;
  const ventes = L.ventes === undefined ? undefined : L.ventes === null ? null : casesVentesVc(ventesDuCompteVc(L.ventes, id, comptesConnus));
  // Achats : ligne absente (`false`) = jamais lus ⇒ null (« — », jamais « 0 »). Une lecture ENTIÈRE à 0 vaut 0.
  let achats;
  if (L.achats === undefined) achats = undefined;
  else if (L.achats === null || L.achats === false || !objet(L.achats)) achats = null;
  else {
    const a = objet(L.achats.achats) ? Object.values(L.achats.achats).filter((x) => objet(x) && (!x.compte || x.compte === String(id))) : [];
    achats = a.length ? a.length : (objet(L.achats.lecture) && L.achats.lecture.complet === true ? 0 : null);
  }
  return { id: String(id), nom: nomCompteVc(id, profils || {}), pseudoLu: !!(p && p.nom), photo: p ? p.photo : '', infos: sante, nonLus: cpt, offres, ventes, achats };
}

// Les achats Vestiaire à montrer (Achats) : identité = l'identifiant de l'achat ; la photo seulement sous images.vestiairecollective.com.
export function achatsVcListe(achats) {
  if (!objet(achats)) return [];
  return Object.entries(achats).filter(([id, a]) => /^[\w-]{1,40}$/.test(id) && objet(a)).map(([id, a]) => ({
    id, productId: String(a.productId || ''), nom: String(a.nom || ''), etat: String(a.etat || ''), date: String(a.date || ''),
    photo: typeof a.photo === 'string' && /^https:\/\/images\.vestiairecollective\.com\//i.test(a.photo) ? a.photo : '', compte: String(a.compte || '') }))
    .sort((x, y) => (Date.parse(y.date) || 0) - (Date.parse(x.date) || 0));
}
