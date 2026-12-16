// ══════════════════════════════════════════════════════════════════════════════
//  « N° 117 · RELIÉ PAR … » — CE QUI A RELIÉ UNE ANNONCE À SON N° (16 déc. 2026, repub-reconnu)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (16 déc.) : « Est-ce que quand on va sur les annonces on peut avoir le robot qui nous dit qu'il a relié l'annonce avec
// le numéro grâce à quoi, et après il nous dit de recharger l'extension quand même ? »
//
// <pourquoi-regle> — module PUR (aucun DOM, aucune lecture), le même dans l'app (fiche du N°) et dans l'extension (le robot de
// la page de l'annonce, par GARDES_APP). LA RAISON N'EST JAMAIS RE-DEVINÉE : la numérotation (src/ecrans/Comptabilite.jsx,
// <numerotation-passage>) l'ÉCRIT sur la fiche de l'annonce (`relie: { par, at }`) au moment même où elle pose le N°, par
// l'identité qui l'a posé (§5). Une fiche numérotée AVANT ce lot n'a pas de raison : on dit le N°, sans « relié par » (jamais
// une raison inventée). Un N° posé à la main garde sa trace d'avant (`manuelAt`) : « par toi ».
//
// LE CONSEIL, seulement quand il est utile ET vrai (jamais sur chaque page, jamais quand tout est frais) :
//   · « Mets l'extension à jour » — l'extension est PROUVÉE en retard (`majDue === true`) ;
//   · « Recharge la page pour confirmer » — la dernière lecture COMPLÈTE du compte de l'annonce a plus de 24 h, ou le lien
//     ne vient QUE de l'e-mail de vente et aucune lecture complète ne l'a suivi ;
//   · lecture « pas sue » (`lueMs === null`) : rien n'est dit (« pas su » ne vaut pas « vieux »).
// UNE FOIS par annonce : `id` (annonce, N°, raison) — l'appelant garde ceux déjà dits.

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

// Les identités qui posent un N° (§5), dans les mots de Julien.
export const RAISONS_RELIE = Object.freeze(['filigrane', 'photo', 'annonce', 'reprise', 'toi', 'email', 'reference', 'ecrit', 'neuf']);
export const FRAIS_LECTURE_MS = 24 * 3600 * 1000;

// La trace écrite sur la fiche, au moment où le N° est posé (`at` : maintenant). Rend un objet à fusionner dans la fiche.
export function trace(par, at = new Date().toISOString()) {
  return RAISONS_RELIE.includes(par) ? { relie: { par, at: str(at) } } : {};
}

// La raison d'une fiche : 'filigrane' | … (écrite), 'toi' (posé à la main, trace d'avant), '' (N° d'avant ce lot : pas de
// raison connue), null (aucun N°).
export function raisonNumero(fiche) {
  if (!fiche || typeof fiche !== 'object' || !str(fiche.numero)) return null;
  const r = fiche.relie && typeof fiche.relie === 'object' ? str(fiche.relie.par) : '';
  if (RAISONS_RELIE.includes(r)) return r;
  if (fiche.manuelAt) return 'toi';
  return '';
}

// Ce que l'on dit d'UNE annonce. `lueMs` : la dernière lecture COMPLÈTE de son compte (ms), 0 = jamais, null = pas su.
// Rend { item, numero, raison, conseil: null | 'recharger' | 'maj', id }.
export function pourquoiAnnonce({ item, fiche, lueMs = null, maintenant = Date.now(), majDue = false, cle = cleDefaut } = {}) {
  const numero = fiche && typeof fiche === 'object' ? str(fiche.numero) : '';
  const raison = raisonNumero(fiche);
  let conseil = null;
  if (numero && majDue === true) conseil = 'maj';   // pas de N° : « N° pas encore relié », rien d'autre
  else if (numero && lueMs !== null && lueMs !== undefined && Number.isFinite(Number(lueMs))) {
    const lu = Number(lueMs);
    const at = Date.parse((fiche.relie && fiche.relie.at) || fiche.numberedAt || '') || 0;
    const vieille = !(lu > 0) || maintenant - lu > FRAIS_LECTURE_MS;
    const emailSeul = raison === 'email' && !(lu > 0 && at > 0 && lu >= at);
    if (vieille || emailSeul) conseil = 'recharger';
  }
  return { item: str(item), numero, raison, conseil, id: `pourquoi:${str(item)}:${numero ? cle(numero) : '-'}:${raison == null ? 'aucun' : raison || 'avant'}` };
}

// Les clés de texte (tr) d'un « pourquoi » : t0 « N° 117 · relié par … » (ou « N° pas encore relié »), t1 le conseil.
export function clesPourquoi(p) {
  if (!p || !p.numero) return { t0: 'rel.pasRelie', t1: '' };
  const t0 = p.raison ? `rel.${p.raison}` : 'rel.numero';
  return { t0, t1: p.conseil === 'maj' ? 'rel.maj' : p.conseil === 'recharger' ? 'rel.recharger' : '' };
}

// Les dernières lectures complètes, publiées par l'écran qui les lit (Comptabilite, la liste des annonces) et lues par la
// fiche du N° : { [uid]: ms }. Rien de publié ⇒ null (« pas su » : aucun conseil).
let _lues = null;
export function publierLues(lues) { _lues = lues && typeof lues === 'object' ? { ...lues } : null; }
export function lueDe(uid) {
  if (!_lues) return null;
  const v = Number(_lues[str(uid)]);
  return Number.isFinite(v) && v > 0 ? v : 0;
}
