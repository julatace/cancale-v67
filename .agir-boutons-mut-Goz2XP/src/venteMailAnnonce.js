// ══════════════════════════════════════════════════════════════════════════════
// LA VENTE VUE PAR E-MAIL ET SON ANNONCE ENCORE « EN LIGNE » (24 nov.)
// ══════════════════════════════════════════════════════════════════════════════
// Julien, 24 nov. (trois captures) : « la vente a été détectée par les mails mais pas encore sur l'extension, donc
// l'annonce n'a pas encore été supprimée des annonces en ligne — comment on peut faire ? » Ventes disait « Autry reelwind
// low noir taille 36 · N° en attente » ; Annonces montrait encore le N° 262 « en ligne » ; la fiche disait « pas lu » trois fois.
// Récit : docs/passation/2026-11-24-vente-mail-annonce.md.
//
// Mesuré (lecture seule, vraie base, 24 nov.) : l'e-mail de vente porte la photo de l'annonce sous la forme
//   images1.vinted.net/t/{dossier}/150x210/{fichier}.jpeg?s=…   ;  l'annonce N° 262 (dressing) :
//   images1.vinted.net/tc/{dossier}/{fichier}.jpeg?s=…           — le MÊME dossier, le MÊME fichier (l'image elle-même),
// seuls le préfixe (/t/ ou /tc/), le dossier de TAILLE et la signature changent. La fiche numérotée porte déjà cette identité
// (`photoK` = « dossier/fichier »). Ce n'était donc pas la photo qui ratait : l'app REFUSAIT de relier une vente à une
// annonce que la dernière lecture du dressing montre encore en ligne (« une paire en ligne n'est pas vendue »,
// `resolvedEntry`) — vrai pour une vente LUE, faux pour une vente prouvée par e-mail AVANT la relecture du dressing.
//
// LA RÈGLE (une seule, pour Ventes, Annonces et la fiche — §11) : une annonce EN LIGNE est « vendue · par e-mail, en
// attente de Vinted » quand un e-mail de VENTE (le compte = l'adresse de RÉCEPTION, §5) la désigne par une IDENTITÉ :
//   1. (24 nov. → 2 déc. : SON clic « Relier à l'annonce » / « Délier » — RETIRÉS le 2 déc., les liens rangés ne sont plus lus) ;
//   2. la PHOTO EXACTE : la même image (`cleImageVinted` : dossier + fichier, jamais une ressemblance visuelle) que
//      l'annonce du MÊME compte — une seule annonce ; deux annonces à la même image ⇒ rien (pas su).
// Et seulement tant que la lecture du dressing qui la montre en ligne est PLUS ANCIENNE que l'e-mail : une lecture faite
// après l'e-mail fait foi (§5 « En ligne » — la vente a pu être annulée, l'annonce remise). Une annonce (re)numérotée
// APRÈS l'e-mail est une paire republiée : rien. Jamais par le titre, la taille ou le prix (§5) : « même avec 50 articles
// identiques », seule l'identité relie. Rien n'est supprimé : l'annonce sort des totaux « en ligne », elle reste lisible.
// Module PUR (audit : scripts/audit-vente-mail-annonce.cjs).

import { preuveVenteEmail } from './venteEmailFraiche.js';

const str = (v) => String(v == null ? '' : v).trim();
export const LIENS_VENTE_MAIL = 'vrm_vente_mail_liens';
export const STATUT_VENDUE_MAIL = 'Vendue · par e-mail, en attente de Vinted';

// L'IDENTITÉ D'UNE IMAGE VINTED : « dossier/fichier » (minuscules, sans extension) — le dossier unique de l'image et son
// fichier, sans l'hôte (images1, images…), sans le préfixe (/t/, /tc/), sans le dossier de taille (150x210, f800…), sans
// la signature. La même clé que `photoKey` (App) et que le `photoK` des fiches. Une adresse qui n'est pas une image
// d'annonce de Vinted ⇒ '' (rien de sûr).
export function cleImageVinted(photo) {
  const u = str(photo && typeof photo === 'object' ? photo.url : photo);
  const m = /^https:\/\/images\d*\.vinted\.net\/tc?\/([^?#\s"'<>]{8,400})/i.exec(u);
  if (!m) return '';
  const segs = m[1].split('/').filter(Boolean).filter((s) => !/^(f\d{2,4}|\d{2,4}x\d{2,4}|thumbnails?)$/i.test(s));
  if (segs.length !== 2) return '';
  const [dossier, fichier0] = segs;
  const fichier = fichier0.replace(/\.(jpe?g|png|webp|gif|avif)$/i, '');
  if (!/^[A-Za-z0-9_-]{8,120}$/.test(dossier) || !/^[A-Za-z0-9_-]{6,80}$/.test(fichier)) return '';
  return (dossier + '/' + fichier).toLowerCase();
}

// UNE VENTE E-MAIL, normalisée : { cle, tx, uid, t, photo } — d'une ligne d'e-mail projetée (`requeteVentesEmail` :
// id, type, tx, uid, at, photo) ou d'une ligne de Ventes (`ventesEmailFraiches` : `_venteEmail`). La clé est celle de
// Ventes (le n° de transaction, sinon « email:{id de la ligne} »). Rien de sûr ⇒ null.
export function venteMailNormale(v) {
  if (!v || typeof v !== 'object') return null;
  if (v._venteEmail) {
    const cle = str(v.transaction_id); const uid = str(v._acc && v._acc.vinted_user_id); const t = Number(v._t);
    if (!cle || !/^\d+$/.test(uid) || !Number.isFinite(t)) return null;
    return { cle, tx: str(v._txMail), uid, t, photo: str(v.photo) };
  }
  const p = preuveVenteEmail(v);
  return p ? { cle: p.cle, tx: p.tx, uid: p.uid, t: p.t, photo: str(v.photo) } : null;
}

const msLu = (v) => (v == null || v === '' ? NaN : Number(v));   // null n'est pas l'heure 0 (« pas su »)
const tsFiche = (f) => { const t = Date.parse(str(f && (f.repriseAt || f.numberedAt))); return Number.isFinite(t) ? t : null; };

// (18 déc.) L'annonce `a` ({ id, uid, lu }) peut-elle être celle de la vente `n` ({ uid, t }) ? Même compte, lue AVANT
// l'e-mail (une lecture plus récente fait foi), pas (re)numérotée après (une paire republiée). Exportée : la même règle
// sert au lien par n° de transaction (src/ventesEmailAnnonces.js).
export function annonceAdmise(a, n, fiches = {}) {
  if (!a || !n || str(a.uid) !== str(n.uid)) return false;
  const lu = msLu(a.lu); if (!Number.isFinite(lu) || !(lu < n.t)) return false;
  const tf = tsFiche(fiches && fiches[str(a.id)]); if (tf != null && tf > n.t) return false;
  return true;
}

// LES ANNONCES VENDUES PAR E-MAIL.
//   ventes   : les e-mails de vente (lignes projetées et/ou lignes de Ventes) ; pas un tableau ⇒ rien (pas su) ;
//   annonces : les annonces EN LIGNE de la dernière lecture complète — [{ id, uid, photo, lu }] (`lu` : l'heure de cette
//              lecture, ms ; inconnue ⇒ l'annonce ne se relie pas : on ne sait pas si la lecture est d'avant l'e-mail) ;
//   liens    : `vrm_vente_mail_liens` — (2 déc.) PLUS LUS (le lien est l'identité seule) ; fiches : `vinted_annonce_numeros` (la date du N°).
// Rend Map id d'annonce → { cle, tx, uid, t, via: 'photo' }.
export function venduesParMail({ ventes, annonces, liens = {}, fiches = {} } = {}) {
  const out = new Map();
  if (!Array.isArray(ventes) || !Array.isArray(annonces)) return out;
  void liens;   // (2 déc.) plus lus : voir plus bas
  const parCle = new Map();
  for (const v of ventes) { const n = venteMailNormale(v); if (!n) continue; const d = parCle.get(n.cle); if (!d || n.t < d.t || (!d.photo && n.photo)) parCle.set(n.cle, d ? { ...n, photo: n.photo || d.photo, t: Math.min(n.t, d.t) } : n); }
  const parId = new Map();
  for (const a of annonces) { const id = str(a && a.id); if (id && !parId.has(id)) parId.set(id, a); }
  // L'annonce peut-elle être celle de cette vente ? même compte, lue AVANT l'e-mail, pas (re)numérotée après.
  const admise = (a, n) => annonceAdmise(a, n, fiches);
  const prises = new Map();   // id → [{ via, n }]
  const prendre = (id, via, n) => { const l = prises.get(id) || []; l.push({ via, n }); prises.set(id, l); };
  const parImage = new Map();
  for (const a of parId.values()) { const k = cleImageVinted(a.photo); if (!k) continue; const l = parImage.get(k) || []; l.push(a); parImage.set(k, l); }
  for (const n of parCle.values()) {
    // (2 déc., lot ventes-relier-achat — Julien : « On ne relie jamais une vente à une annonce, puisque l'application le fait
    // automatiquement ») Les liens posés à la main (« Relier à l'annonce » / « Délier », 24 nov. → 2 déc.) ne sont PLUS lus : le lien
    // est l'identité seule (l'image exacte ici, l'identifiant de Vinted dans l'app). Mesuré le 2 déc. : la seule trace en base était
    // un « Délier » posé le jour même sur une vente dont l'image désigne UNE annonce — il lui retirait son N° sans retour possible
    // (le geste n'existe plus). Un lien « relié » à la main sans photo redevient « en attente » : un blanc, jamais un faux.
    const k = cleImageVinted(n.photo); if (!k) continue;
    const memes = (parImage.get(k) || []).filter((a) => str(a.uid) === n.uid);
    if (memes.length !== 1) continue;                                   // aucune, ou deux annonces à la même image : pas su
    if (admise(memes[0], n)) prendre(str(memes[0].id), 'photo', n);
  }
  for (const [id, l] of prises) {
    const mains = l.filter((x) => x.via === 'main');
    const choix = mains.length ? mains : l;
    if (choix.length !== 1) continue;                                   // deux ventes pour une annonce : rien de choisi
    const { via, n } = choix[0];
    out.set(id, { cle: n.cle, tx: n.tx, uid: n.uid, t: n.t, via });
  }
  return out;
}

// La vente → son annonce (l'inverse de `venduesParMail`).
export const annonceDeVente = (vendues) => { const m = new Map(); for (const [id, x] of (vendues || new Map())) m.set(x.cle, id); return m; };

// (2 déc., lot ventes-relier-achat) `candidatsRelier` (les propositions de « Relier à l'annonce ») est RETIRÉ avec le geste :
// Julien — « On ne relie jamais une vente à une annonce, puisque l'application le fait automatiquement ». Plus aucune proposition
// par ressemblance vente → annonce n'existe ; le lien est l'identité (l'image exacte ci-dessus, l'identifiant de Vinted).

// La FORME d'un lien posé à la main AVANT le 2 déc. (`vrm_vente_mail_liens`) : toujours LUE par `venduesParMail` (son clic d'alors,
// une identité §5) ; aucun écran ne l'écrit plus (scripts/audit-ventes-relier-achat.cjs le vérifie).
// Les écritures (les bancs et les audits les posent pour servir la forme). Rendent un nouvel objet.
export const relierVenteMail = (liens, cle, item, at = Date.now()) => ({ ...(liens || {}), [str(cle)]: { item: str(item), at } });
export const delierVenteMail = (liens, cle, at = Date.now()) => ({ ...(liens || {}), [str(cle)]: { aucun: true, at } });
