// ── src/favorisModeles.js — SES MODÈLES DE MESSAGES AUX FAVORIS, ÉCRITS DANS L'APP (8 déc., ext. 5.580 `modelestirage`) ──
// Julien (8 déc.) : « je veux que les messages soient mieux personnalisables » — plusieurs modèles (2 à 5, jusqu'à 8), un tiré au
// hasard à chaque envoi, jamais le même deux fois de suite ; sous la case, des boutons qui insèrent une variable au curseur ; un
// aperçu VRAI sur son premier favori.
// Règles PURES (aucune lecture, aucun envoi) ; l'écran : src/favorisPilote/ModelesFavoris.jsx ; la ligne : ./favorisModelesLigne.js.
//  · UNE valeur rangée, la même que le panneau de l'extension : `vinted_bleam.comptes[uid].favMessages.un` (ligne
//    `vrm_reglages_auto`). Le TIRAGE est celui du moteur (`choisirMessageFavori` → `fpTirerVersion`, src/favorisPerso.js).
//  · Rien d'écrit encore ici ⇒ SES textes d'avant (`vrm_favoris_reglages_{uid}` : message + variantes) deviennent les modèles
//    1, 2… (ids `a1`… : leurs statistiques et « jamais deux fois de suite » suivent), À LA LECTURE — jamais un drapeau local.
//    Son message lot de « comme Bleam » reste le sien (`lotAvant`).
//  · L'aperçu passe par la chaîne de l'envoi (`choisirMessageFavori` puis `personnaliserMessageFavori`) : une variable sans
//    valeur pour ce favori est rendue comme elle partirait (pseudo, marque, taille retirés de la phrase ; {prix_offre} ou
//    {remise} sans offre ⇒ ce modèle ne part pas pour lui, dit). Jamais une valeur inventée.
import { fpReglage, FP_VERSIONS_MAX, FP_TEXTE_MAX } from './reglagesAutoLigne.js';
import { choisirMessageFavori, fpErreurTexte, fpVersionSure, fpLireVariables } from './favorisPerso.js';
import { personnaliserMessageFavori } from './favorisMessage.js';

export const MODELES_MAX = FP_VERSIONS_MAX;
export const MODELE_TEXTE_MAX = FP_TEXTE_MAX;
// Les boutons sous la case, dans l'ordre de sa demande. La variable insérée est celle que le moteur remplace.
export const VARIABLES_MODELE = Object.freeze([
  ['pseudo', 'fpm.v.pseudo'], ['article', 'fpm.v.article'], ['taille', 'fpm.v.taille'], ['marque', 'fpm.v.marque'],
  ['prix', 'fpm.v.prix'], ['remise', 'fpm.v.remise'], ['prix_offre', 'fpm.v.prix_offre'],
]);

// Les modèles à montrer : ses versions « 1 article » de l'app/du panneau, sinon ses textes d'avant (lus, jamais perdus).
// fm : `favMessages` lu (ou null) ; ancien : { message, variantes } lus de `vrm_favoris_reglages_{uid}` (ou null : rien).
export function modelesInitiaux(fm, ancien) {
  const R = fm && typeof fm === 'object' ? fpReglage(fm) : null;
  if (R && R.un.length) return { source: 'perso', modeles: R.un.map((v) => ({ id: v.id, texte: v.texte })) };
  const a = ancien && typeof ancien === 'object' ? ancien : {};
  const l = [a.message].concat(Array.isArray(a.variantes) ? a.variantes : []).slice(0, 5);
  const modeles = l.map((t, i) => ({ id: 'a' + (i + 1), texte: typeof t === 'string' ? t.trim() : '' })).filter((v) => v.texte);
  return { source: modeles.length ? 'ancien' : 'rien', modeles };
}

// Insère {nom} à la place de la sélection [debut, fin) ; un espace de part et d'autre si un mot touche (comme le panneau).
// → { texte, curseur } (le curseur juste après la variable).
export function insererVariable(texte, debut, fin, nom) {
  const t = String(texte == null ? '' : texte);
  const a = Number.isInteger(debut) && debut >= 0 && debut <= t.length ? debut : t.length;
  const b = Number.isInteger(fin) && fin >= a && fin <= t.length ? fin : a;
  const mot = '{' + String(nom) + '}';
  const avant = t.slice(0, a), apres = t.slice(b);
  const sep = avant && !/\s$/.test(avant) ? ' ' : '', sep2 = apres && !/^[\s,.!?;:)]/.test(apres) ? ' ' : '';
  const out = (avant + sep + mot + sep2 + apres).slice(0, FP_TEXTE_MAX);
  return { texte: out, curseur: Math.min(out.length, (avant + sep + mot).length) };
}

// Le message que CE favori recevrait avec CE modèle, par la chaîne de l'envoi.
// fav : { pseudo, titre|article, prix, marque, taille } ; offre : { prix } (le prix de l'offre calculé) ou null ; sur(texte) → bool.
// → { ok: true, texte, neutre } | { ok: false, raison: 'vide'|'erreur'|'interdit'|'variable', erreur?, manque? }
export function apercuModele(texte, fav, offre, sur) {
  const t = String(texte == null ? '' : texte);
  if (!t.trim()) return { ok: false, raison: 'vide' };
  const e = fpErreurTexte(t);
  if (e) return { ok: false, raison: 'erreur', erreur: e };
  const f = fav && typeof fav === 'object' ? fav : {};
  const fv = { pseudo: String(f.pseudo || ''), article: String(f.titre || f.article || ''), prix: Number(f.prix) > 0 ? Number(f.prix) : null, marque: String(f.marque || ''), taille: String(f.taille || '') };
  const of = offre && Number(offre.prix) > 0 ? { prix: Number(offre.prix) } : null;
  const r = choisirMessageFavori({ reglage: { un: [{ id: 'apercu', texte: t }] }, fav: fv, offre: of, ctx: {}, sur: typeof sur === 'function' ? sur : () => true, hasard: () => 0 });
  if (!r.ok) return { ok: false, raison: r.raison === 'variable' ? 'variable' : 'interdit', manque: r.manque || [] };
  const out = personnaliserMessageFavori(r.version.texte, fv.pseudo, () => 0, { article: fv.article, prix: of ? of.prix : fv.prix }).slice(0, FP_TEXTE_MAX);
  return { ok: true, texte: out, neutre: r.neutre === true };
}

// Ce qui empêche d'enregistrer : { ok: true } | { ok: false, code, index } (index = n° du modèle fautif, 0 = le 1er).
export function verifierModeles(modeles, sur) {
  const s = typeof sur === 'function' ? sur : () => true;
  const l = (Array.isArray(modeles) ? modeles : []).map((v) => String((v && v.texte) || ''));
  const pleins = l.map((t, i) => ({ t, i })).filter((x) => x.t.trim());
  if (!pleins.length) return { ok: false, code: 'aucun', index: 0 };
  if (pleins.length > MODELES_MAX) return { ok: false, code: 'trop', index: MODELES_MAX };
  for (const x of pleins) {
    const e = fpErreurTexte(x.t);
    if (e) return { ok: false, code: e, index: x.i };
    if (!s(x.t)) return { ok: false, code: 'interdit', index: x.i };
  }
  if (!pleins.some((x) => fpVersionSure(x.t))) return { ok: false, code: 'sure', index: 0 };
  return { ok: true };
}

// La valeur `favMessages` à écrire : ses modèles à la place des versions « 1 article » ; « lot », règles et réserve gardés.
// Rien d'écrit encore (source 'ancien' ou 'rien') ⇒ `lotAvant` : son message lot de « comme Bleam » continue de partir.
export function favMessagesAvecModeles(fmActuel, modeles) {
  const avant = fmActuel && typeof fmActuel === 'object' ? fpReglage(fmActuel) : null;
  const neuf = !(avant && avant.un.length);
  const un = (Array.isArray(modeles) ? modeles : []).filter((v) => v && String(v.texte || '').trim()).map((v) => ({ id: v.id, texte: String(v.texte).trim() }));
  const base = avant || { lot: [], regles: [] };
  return fpReglage(Object.assign({}, base, { un }, neuf && !base.lot.length ? { lotAvant: true } : {}));
}

// La copie « d'avant » (`vrm_favoris_reglages_{uid}` : message + variantes) : ses modèles sûrs (le panneau fait la même).
export function copieAncienne(modeles) {
  const surs = (Array.isArray(modeles) ? modeles : []).map((v) => String((v && v.texte) || '').trim()).filter((t) => t && fpVersionSure(t)).map((t) => t.replace(/\{prénom\}/g, '{pseudo}'));
  return surs.length ? { message: surs[0], variantes: surs.slice(1, 5) } : null;
}

// Les variables d'un modèle (pour marquer les boutons déjà utilisés).
export const variablesDe = (texte) => [...fpLireVariables(texte).vars];

// Un id neuf pour un modèle ajouté (forme acceptée par `fpReglage` : [a-z0-9]{1,16}).
export const nouvelIdModele = (pris) => { const s = new Set(pris || []); let n = 1; while (s.has('m' + n)) n++; return 'm' + n; };
