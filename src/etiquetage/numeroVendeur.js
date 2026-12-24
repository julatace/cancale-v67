// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LE N° DU VENDEUR — SA numérotation à lui, reconnue par VRM (22 déc. 2026, lot extension-etiquetage)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « ce qu'on met, c'est pas l'étiquetage VRM, on met l'étiquetage de la personne […] elle met dans son
// titre un numéro […] sur la dernière photo elle met un numéro SKU, et VRM va reconnaître qu'il y a eu un numéro et ça va
// attribuer ce numéro-là à l'annonce » ; « si VRM voit que [la dernière photo] c'est juste pour avoir le numéro, elle dégage
// la dernière photo de l'annonce » ; « ou dans la description, dans le titre, comme [il] a envie ». Pour TOUTES les offres
// payantes, jamais le Gratuit (`etiquetagePermis` ci-dessous, LU dans `droitsDuPlan` : aucune règle d'offre de plus).
//
// CE MODULE EST PUR (aucune lecture, aucun React) : scripts/audit-numero-vendeur.cjs l'EXÉCUTE.
// Il RÉUTILISE les lectures qui existent (aucune copie) :
//   · `numerosMarques` (src/numeroEcrit.js) : « #A45 », « N° 123 », « Réf 88 » — les formes strictes du 7 nov., qui écartent
//     déjà une pointure, un prix, une référence de modèle (« Réf. CW2288-111 ») ;
//   · `codesApresPrefixe` (src/impression/tampons.js, lot etiquetage du 20 déc.) : le code écrit après SON préfixe
//     (« SKU- », « Code »…), réglé par lui.
//
// ⚠️ CLAUDE.md §5 — LE N° DU VENDEUR EST UN CHAMP À PART (`vrm_numeros_vendeur`, clé « site:id » de l'annonce, par SON
// identifiant — jamais par le titre). Il n'entre JAMAIS dans le pool append-only des N° de VRM, ne change aucun N° de VRM,
// ne touche pas `doublonsAReattribuer`, ne passe pas par `prochainLibre`. Il est affiché, tamponné, et deux annonces
// présentes du même site sous le même N° du vendeur sont une ALERTE (rouge permis : pour lui c'est le même risque que deux
// paires sous un N° de VRM).
// ⚠️ MIEUX VAUT UN BLANC QU'UN FAUX : deux numéros différents, ou une lecture de photo douteuse ⇒ RIEN n'est posé seul,
// c'est une QUESTION (« N° lu : A45 ou A46 ? ») ; un N° saisi à la main n'est JAMAIS écrasé ; un N° posé reste modifiable.
// ⚠️ LA PHOTO-ÉTIQUETTE ne se retire que si c'est SÛR (N° lu ET l'IA du navigateur dit « une étiquette seule », confiance
// ≥ `SEUIL_ETIQUETTE`) ; jamais la première photo, jamais la seule ; l'ordre des autres est gardé ; la PREMIÈRE fois il
// confirme (`retirerPhotoAccord`). Le doute ⇒ la photo reste et on lui demande.
import { numerosMarques, cleNumero } from '../numeroEcrit.js';
import { codesApresPrefixe } from '../impression/tampons.js';
import { droitsDuPlan } from '../../api/_lib/plan-regle.js';

// (23 déc., reprise sur la grille du train app 6) L'OFFRE : l'étiquetage du vendeur suit le droit « N° de rangement » de
// l'offre (`droitsDuPlan(plan).numerosVrm`, lu dans `LIMITES_OFFRES` — Gratuit non, 9,99 € et au-dessus oui) — AUCUNE ligne
// d'offre de plus, aucune liste recopiée. `undefined` (offre pas encore lue) ⇒ non ; `null` (abonnement pas exigé) ⇒ comme
// `droitsDuPlan(null)` (tout). L'IA (la lecture « étiquette seule » d'une photo) a SA porte, `iaPermise` (src/etiquetage/lirePhoto.js).
// (24 déc.) SON numéro à lui reste à 9,99 € (Essentiel, décision de Julien du 23 déc. 22 h 30 : « à 9,99 : pas de numérotation VRM »,
// mais le N° du vendeur, sa règle, oui) : la porte suit l'app COMPLÈTE (Gratuit = aperçu), plus `numerosVrm` (fermé à 9,99 depuis).
export const etiquetagePermis = (plan) => { if (plan === undefined) return false; try { return droitsDuPlan(plan).app === 'complete'; } catch (_) { return false; } };

export const CLE_REGLAGE_NUMERO_VENDEUR = 'vrm_numero_vendeur';
export const CLE_NUMEROS_VENDEUR = 'vrm_numeros_vendeur';
export const PHOTOS_LUES = Object.freeze(['derniere', 'toutes', 'aucune']);
export const OU_NUMERO_VENDEUR = Object.freeze(['vrm', 'titre', 'description']);
export const FORMATS_NUMERO_VENDEUR = Object.freeze(['diese', 'ref', 'no']);
export const IMPRIMER = Object.freeze(['vendeur', 'vrm']);
export const MAX_PREFIXES = 5, MAX_PREFIXE = 12, MAX_VALEUR = 24;
export const TITRE_MAX_VINTED = 100, DESCRIPTION_MAX_VINTED = 5000;
// Une lecture de photo en dessous ⇒ « douteuse » (question). Une photo jugée « étiquette seule » en dessous ⇒ gardée.
export const SEUIL_LECTURE = 0.8, SEUIL_ETIQUETTE = 0.9;

const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
// Un N° du vendeur : 1 à 24 signes (lettres, chiffres, « - _ / . »), au moins un chiffre, commence et finit par un signe alphanumérique.
const VALEUR_OK = /^[A-Za-z0-9](?:[A-Za-z0-9_\-/.]{0,22}[A-Za-z0-9])?$/;
export const valeurValide = (v) => typeof v === 'string' && v.length <= MAX_VALEUR && VALEUR_OK.test(v) && /\d/.test(v);
// La clé de comparaison : celle des N° (`cleNumero` : majuscules, sans espace ni tiret, « 007 » = « 7 ») — pour les doublons
// et les questions SEULEMENT ; la valeur affichée et tamponnée est celle qu'il a écrite.
export const cleVendeur = (v) => cleNumero(v);

// ── LE RÉGLAGE ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Lu TOLÉRANT : une valeur inconnue = le défaut. Défauts sûrs : les formes marquées (« #A45 », « N° 12 », « Réf 88 »),
// aucun préfixe, pas de « N° en fin de titre » (une pointure s'y lirait), la DERNIÈRE photo, retirer la photo-étiquette
// (avec SA confirmation la première fois), le N° rangé dans VRM seulement, « #A45 », son N° imprimé.
export function lireReglageNumeroVendeur(brut) {
  const o = estObjet(brut) ? brut : {};
  const prefixes = Array.isArray(o.prefixes) ? [...new Set(o.prefixes.map((p) => String(p == null ? '' : p).replace(/[\r\n\t]+/g, ' ').trim().slice(0, MAX_PREFIXE)).filter(Boolean))].slice(0, MAX_PREFIXES) : [];
  return {
    actif: o.actif !== false,
    motifsDefaut: o.motifsDefaut !== false,
    prefixes,
    finTitre: o.finTitre === true,
    photo: PHOTOS_LUES.includes(o.photo) ? o.photo : 'derniere',
    retirerPhoto: o.retirerPhoto !== false,
    retirerPhotoAccord: typeof o.retirerPhotoAccord === 'string' && Number.isFinite(Date.parse(o.retirerPhotoAccord)) ? o.retirerPhotoAccord : null,
    ou: OU_NUMERO_VENDEUR.includes(o.ou) ? o.ou : 'vrm',
    format: FORMATS_NUMERO_VENDEUR.includes(o.format) ? o.format : 'diese',
    imprimer: IMPRIMER.includes(o.imprimer) ? o.imprimer : 'vendeur',
  };
}
// Un geste sur le réglage : un NOUVEAU réglage (les champs inconnus du patch sont ignorés).
export function avecReglage(reglage, patch) { return lireReglageNumeroVendeur({ ...lireReglageNumeroVendeur(reglage), ...(estObjet(patch) ? patch : {}) }); }

// ── LIRE UN TEXTE ──────────────────────────────────────────────────────────────────────────────────────────────────
// « N° en fin de titre » (réglage, éteint par défaut) : le DERNIER mot, s'il a des lettres ET des chiffres (« A45 ») ou 3 à
// 6 chiffres (« 123 ») ; jamais une année (1990–2039), jamais 2 chiffres ou moins (une pointure, un modèle « 90 »).
function finDeTitre(titre) {
  const mots = String(titre == null ? '' : titre).trim().split(/\s+/);
  const m = (mots[mots.length - 1] || '').replace(/^[(\[«"'#]+/, '').replace(/[)\]»"'.,;:!?]+$/, '');
  if (!m || m.length > MAX_VALEUR) return null;
  if (/^[A-Za-z]{1,3}-?\d{1,6}$/.test(m)) return m;
  if (/^\d{3,6}$/.test(m) && !/^(19[9]\d|20[0-3]\d)$/.test(m)) return m;
  return null;
}
// Les candidats d'UN texte : [{ valeur, cle, source }]. `zone` : 'titre' · 'description' · 'photo'.
export function candidatsTexte(texte, zone, reglage) {
  const r = lireReglageNumeroVendeur(reglage);
  const t = String(texte == null ? '' : texte);
  const out = [];
  if (!t.trim()) return out;
  const ajouter = (v) => { const valeur = String(v || '').trim(); if (valeurValide(valeur)) out.push({ valeur, cle: cleVendeur(valeur), source: zone }); };
  if (r.motifsDefaut) for (const o of numerosMarques(t)) ajouter(o.cle);
  for (const p of r.prefixes) for (const c of codesApresPrefixe(t, p)) ajouter(c);
  if (zone === 'titre' && r.finTitre) { const f = finDeTitre(t); if (f) ajouter(f); }
  // Une photo-étiquette porte souvent le code SEUL (« A45 », « SKU-A45 ») : le texte ENTIER est un code ⇒ lu.
  if (zone === 'photo') { const seul = t.replace(/\s+/g, ' ').trim(); if (!out.length && /^[A-Za-z]{0,6}[-\s]?\d{1,8}[A-Za-z]{0,2}$/.test(seul)) ajouter(seul.replace(/\s+/g, '-')); }
  return out;
}

// ── LA LECTURE D'UNE PHOTO, telle que le moteur local la rend ───────────────────────────────────────────────────────
// `p` : { etat: 'lu', texte, numero?, confiance (0..1), etiquetteSeule?: bool, moteur: 'ia'|'navigateur'|'tesseract' } ·
// { etat: 'rien', raison } · null (pas lue). Une forme inconnue vaut « pas lue » (null), jamais « rien ».
export function lecturePhotoRecue(p) {
  if (!estObjet(p)) return null;
  if (p.etat === 'rien') return { etat: 'rien', raison: String(p.raison || 'rien').slice(0, 40) };
  if (p.etat !== 'lu') return null;
  const conf = Number(p.confiance);
  return { etat: 'lu', texte: String(p.texte == null ? '' : p.texte).slice(0, 400), numero: typeof p.numero === 'string' ? p.numero.trim().slice(0, MAX_VALEUR) : '',
    confiance: Number.isFinite(conf) ? Math.max(0, Math.min(1, conf)) : 0, etiquetteSeule: p.etiquetteSeule === true, moteur: ['ia', 'navigateur', 'tesseract'].includes(p.moteur) ? p.moteur : 'navigateur' };
}

// ── LE N° DU VENDEUR D'UNE ANNONCE ─────────────────────────────────────────────────────────────────────────────────
// `annonce` : { titre, description (undefined = pas lue), photo (la lecture de la photo retenue, `lecturePhotoRecue`) }.
// Rend { etat: 'lu', valeur, cle, sources } · { etat: 'question', choix: [valeur…], raison } · { etat: 'rien', raison }.
export function numeroDuVendeur(annonce, reglage) {
  const r = lireReglageNumeroVendeur(reglage);
  if (!r.actif) return { etat: 'rien', raison: 'eteint' };
  const a = estObjet(annonce) ? annonce : {};
  const cands = [...candidatsTexte(a.titre, 'titre', r), ...(typeof a.description === 'string' ? candidatsTexte(a.description, 'description', r) : [])];
  let douteux = false;
  const ph = r.photo === 'aucune' ? null : lecturePhotoRecue(a.photo);
  if (ph && ph.etat === 'lu') {
    const deLaPhoto = ph.numero && valeurValide(ph.numero) ? [{ valeur: ph.numero, cle: cleVendeur(ph.numero), source: 'photo' }] : candidatsTexte(ph.texte, 'photo', r);
    if (deLaPhoto.length && ph.confiance < SEUIL_LECTURE) douteux = true;
    cands.push(...deLaPhoto);
  }
  if (!cands.length) return { etat: 'rien', raison: typeof a.description === 'string' ? 'aucun' : 'aucunDescriptionPasLue' };
  const parCle = new Map();
  for (const c of cands) { if (!parCle.has(c.cle)) parCle.set(c.cle, { valeur: c.valeur, cle: c.cle, sources: [] }); const e = parCle.get(c.cle); if (!e.sources.includes(c.source)) e.sources.push(c.source); }
  const distincts = [...parCle.values()];
  if (distincts.length > 1) return { etat: 'question', choix: distincts.map((d) => d.valeur), raison: 'plusieurs' };
  if (douteux) return { etat: 'question', choix: [distincts[0].valeur], raison: 'photoDouteuse' };
  return { etat: 'lu', valeur: distincts[0].valeur, cle: distincts[0].cle, sources: distincts[0].sources };
}

// ── CE QUE VRM EN FAIT ─────────────────────────────────────────────────────────────────────────────────────────────
// `actuel` : l'entrée rangée de CETTE annonce (`vrm_numeros_vendeur[site:id]`) ou null. Rend { action, ... } :
//   'garder'   un N° saisi à la main : jamais écrasé ;
//   'rien'     même N° déjà rangé, ou rien lu ;
//   'poser'    rien de rangé, N° lu sûr : il est rangé ;
//   'question' plusieurs numéros, lecture douteuse, ou un N° lu différent de celui déjà posé : SON choix.
export function decisionNumeroVendeur({ lecture, actuel = null } = {}) {
  const a = estObjet(actuel) && valeurValide(actuel.valeur) ? actuel : null;
  if (a && a.manuel === true) return { action: 'garder', valeur: a.valeur };
  if (!lecture || lecture.etat === 'rien') return { action: 'rien' };
  if (lecture.etat === 'question') return { action: 'question', choix: lecture.choix.slice(0, 4), raison: lecture.raison };
  if (a && cleVendeur(a.valeur) === lecture.cle) return { action: 'rien' };
  if (a) return { action: 'question', choix: [a.valeur, lecture.valeur], raison: 'change' };
  return { action: 'poser', valeur: lecture.valeur, source: lecture.sources[0] };
}
// L'entrée rangée. `manuel` : SA saisie ou SON choix dans une question (jamais écrasée ensuite).
export function entreeNumeroVendeur(valeur, { source = 'main', manuel = false, at = new Date().toISOString(), photoRetiree = null } = {}) {
  const v = String(valeur == null ? '' : valeur).trim();
  if (!valeurValide(v)) return null;
  const e = { valeur: v, source: ['titre', 'description', 'photo', 'main'].includes(source) ? source : 'main', manuel: manuel === true, at };
  if (estObjet(photoRetiree) && photoRetiree.id != null) e.photoRetiree = { id: String(photoRetiree.id), at: String(photoRetiree.at || at) };
  return e;
}
export const cleAnnonceVendeur = (site, id) => (['vinted', 'leboncoin', 'ebay', 'vestiaire'].includes(site) && id != null && /^[\w.-]{1,40}$/.test(String(id)) ? `${site}:${id}` : null);

// ── LA PHOTO-ÉTIQUETTE ─────────────────────────────────────────────────────────────────────────────────────────────
// SÛRE seulement si : la photo est lue, un N° y est lu, et le moteur dit « étiquette seule » avec confiance ≥ SEUIL_ETIQUETTE.
// (L'OCR seul ne sait pas dire qu'aucun article n'est visible : il lit le N°, mais la photo reste — question.)
export function photoEtiquetteSure(lecturePhoto, reglage) {
  const p = lecturePhotoRecue(lecturePhoto);
  if (!p || p.etat !== 'lu' || !p.etiquetteSeule || p.confiance < SEUIL_ETIQUETTE) return false;
  const lu = numeroDuVendeur({ titre: '', photo: p }, { ...lireReglageNumeroVendeur(reglage), actif: true, photo: 'derniere' });
  return lu.etat === 'lu';
}
// Les photos SANS l'étiquette, l'ordre des autres GARDÉ. `photos` : [id…] ; `id` : la photo à retirer.
// Rend { ok: true, reste, retiree } · { ok: false, raison: 'absente' | 'premiere' | 'seule' }.
export function planRetraitPhoto(photos, id) {
  const l = Array.isArray(photos) ? photos.map((x) => String(x)) : [];
  const i = l.indexOf(String(id));
  if (i < 0) return { ok: false, raison: 'absente' };
  if (l.length < 2) return { ok: false, raison: 'seule' };
  if (i === 0) return { ok: false, raison: 'premiere' };
  return { ok: true, reste: l.filter((_, k) => k !== i), retiree: l[i] };
}
// LA DÉCISION pour la photo d'une annonce. `photos` : ses photos ; `id` : la photo lue (la dernière par défaut) ;
// `permis` : l'offre le permet (`etiquetagePermis`). Rend { action: 'rien'|'garder'|'question'|'confirmer'|'retirer', raison?, reste? }.
//   'confirmer' : sûre, mais il n'a jamais dit oui (la PREMIÈRE fois, « VRM retirera la photo de l'étiquette… d'accord ? »).
export function decisionPhotoEtiquette({ photos, id, lecturePhoto, reglage, permis = false } = {}) {
  const r = lireReglageNumeroVendeur(reglage);
  if (!permis || !r.actif) return { action: 'rien', raison: permis ? 'eteint' : 'offre' };
  if (!r.retirerPhoto) return { action: 'garder', raison: 'reglage' };
  const p = lecturePhotoRecue(lecturePhoto);
  if (!p || p.etat !== 'lu') return { action: 'rien', raison: 'pasLue' };
  const plan = planRetraitPhoto(photos, id);
  if (!plan.ok) return { action: 'garder', raison: plan.raison };
  if (!photoEtiquetteSure(p, r)) return { action: 'question', raison: 'doute' };
  if (!r.retirerPhotoAccord) return { action: 'confirmer', reste: plan.reste, retiree: plan.retiree };
  return { action: 'retirer', reste: plan.reste, retiree: plan.retiree };
}
// La photo à lire, selon le réglage : la dernière (défaut), toutes, ou aucune. Rend des index.
export function photosALire(photos, reglage) {
  const n = Array.isArray(photos) ? photos.length : 0;
  const r = lireReglageNumeroVendeur(reglage);
  if (!n || r.photo === 'aucune') return [];
  if (r.photo === 'toutes') return Array.from({ length: n }, (_, i) => i);
  return [n - 1];
}

// ── OÙ METTRE LE NUMÉRO (au choix) ─────────────────────────────────────────────────────────────────────────────────
export function numeroFormate(valeur, format = 'diese') {
  const v = String(valeur == null ? '' : valeur).trim();
  if (!valeurValide(v)) return '';
  return format === 'ref' ? `Réf. ${v}` : format === 'no' ? `N° ${v}` : `#${v}`;
}
// Le texte AVEC le N°, ou null quand rien ne change (il y est déjà, ou le N° ne tiendrait pas). Le titre reste dans la limite
// de Vinted (100) : le titre est coupé à un mot pour faire place au N°, jamais le N°.
export function champAvecNumero(texte, valeur, { champ = 'titre', format = 'diese', reglage = null } = {}) {
  const t = String(texte == null ? '' : texte).replace(/\r\n?/g, '\n');
  const ajout = numeroFormate(valeur, format);
  if (!ajout) return null;
  const k = cleVendeur(valeur);
  const r = { ...lireReglageNumeroVendeur(reglage), actif: true, motifsDefaut: true };
  if (candidatsTexte(t, champ === 'titre' ? 'titre' : 'description', r).some((c) => c.cle === k)) return null;
  if (champ === 'titre') {
    let base = t.replace(/\s+/g, ' ').trim();
    const place = TITRE_MAX_VINTED - ajout.length - 1;
    if (place < 1) return null;
    if (base.length > place) { base = base.slice(0, place); const sp = base.lastIndexOf(' '); if (sp > place / 2) base = base.slice(0, sp); base = base.trim(); }
    return (base ? base + ' ' : '') + ajout;
  }
  const d = t.trim();
  const out = d ? `${d}\n\n${ajout}` : ajout;
  return out.length <= DESCRIPTION_MAX_VINTED ? out : null;
}
// Ce qui change sur l'annonce pour son choix « Où mettre le numéro » : { titre } · { description } · null (« VRM seulement »,
// ou déjà écrit). Jamais les deux, jamais un autre champ.
export function modificationNumero({ titre, description, valeur, reglage } = {}) {
  const r = lireReglageNumeroVendeur(reglage);
  if (r.ou === 'titre') { const t = champAvecNumero(titre, valeur, { champ: 'titre', format: r.format, reglage: r }); return t ? { titre: t } : null; }
  if (r.ou === 'description') { if (typeof description !== 'string') return null; const d = champAvecNumero(description, valeur, { champ: 'description', format: r.format, reglage: r }); return d ? { description: d } : null; }
  return null;
}

// ── LES DOUBLONS ───────────────────────────────────────────────────────────────────────────────────────────────────
// `lignes` : [{ id, site, valeur, presente }]. Deux annonces PRÉSENTES du MÊME site sous le même N° du vendeur ⇒ un doublon
// (une même paire peut être en ligne sur deux sites sous son N°). Rend [{ cle, valeur, site, ids }].
export function doublonsNumeroVendeur(lignes) {
  const parCle = new Map();
  for (const l of Array.isArray(lignes) ? lignes : []) {
    if (!l || l.id == null || l.presente === false || !valeurValide(String(l.valeur || ''))) continue;
    const site = String(l.site || 'vinted'), cle = cleVendeur(l.valeur), k = site + '|' + cle;
    if (!parCle.has(k)) parCle.set(k, { cle, valeur: String(l.valeur), site, ids: [] });
    const e = parCle.get(k); if (!e.ids.includes(String(l.id))) e.ids.push(String(l.id));
  }
  return [...parCle.values()].filter((e) => e.ids.length > 1);
}

// ── LE N° IMPRIMÉ SUR LE BORDEREAU ─────────────────────────────────────────────────────────────────────────────────
// « Quel numéro imprimer » : 'vendeur' (défaut) ⇒ SON N°, sinon celui de VRM ; 'vrm' ⇒ celui de VRM, sinon le sien.
// `permis` faux (Gratuit) ⇒ jamais son N° (le comportement d'avant, inchangé). Rend { quoi: 'vendeur'|'vrm'|'aucun', valeur }.
export function numeroImprime({ choix = 'vendeur', numeroVrm = '', numeroVendeur = '', permis = false } = {}) {
  const vrm = String(numeroVrm == null ? '' : numeroVrm).trim();
  const ven = permis && valeurValide(String(numeroVendeur == null ? '' : numeroVendeur).trim()) ? String(numeroVendeur).trim() : '';
  const c = IMPRIMER.includes(choix) ? choix : 'vendeur';
  if (c === 'vendeur' && ven) return { quoi: 'vendeur', valeur: ven };
  if (vrm) return { quoi: 'vrm', valeur: vrm };
  if (ven) return { quoi: 'vendeur', valeur: ven };
  return { quoi: 'aucun', valeur: '' };
}

// ── L'APERÇU AVANT D'ACTIVER ───────────────────────────────────────────────────────────────────────────────────────
// `annonces` : [{ id, site, titre, description?, photo? }]. Ce que le réglage reconnaîtrait — rien n'est écrit.
export function apercuReconnaissance(annonces, reglage) {
  const r = { ...lireReglageNumeroVendeur(reglage), actif: true };
  const out = { total: 0, lus: 0, questions: 0, rien: 0, exemples: [] };
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || a.id == null) continue;
    out.total++;
    const l = numeroDuVendeur(a, r);
    if (l.etat === 'lu') out.lus++; else if (l.etat === 'question') out.questions++; else out.rien++;
    if (l.etat !== 'rien' && out.exemples.length < 6) out.exemples.push({ id: String(a.id), site: String(a.site || 'vinted'), titre: String(a.titre || '').slice(0, 60), etat: l.etat, valeur: l.valeur || '', choix: l.choix || [] });
  }
  return out;
}
