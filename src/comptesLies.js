// ══════════════════════════════════════════════════════════════════════════════
// COMPTES LIÉS — TOUTES LES PLATEFORMES (3 novembre)
// ══════════════════════════════════════════════════════════════════════════════
// Julien : « Comptes liés : il doit y avoir les comptes Leboncoin, Vestiaire et
// eBay ; tout ce qui est fait pour Vinted doit être fait pour le reste ».
// Une liste, groupée par plateforme, la MÊME carte pour chaque compte. Ce module
// ne lit rien : il range ce que l'écran a lu (règles testables à part).
//
// D'où vient chaque compte (mesuré en lecture seule sur sa base le 3 nov.) :
//   · Vinted     : table `vinted_accounts` (+ profil capté, `panel_comptes_etat`) ;
//   · Leboncoin  : `lbc_accounts.accounts` (id, name, type, seenAt, sessionAt) —
//                  `8442…` et `lbc-account:8442…` sont LE MÊME compte ;
//                  `lbc_listings.lectures[id].at` = dernière liste complète lue ;
//   · Vestiaire  : `vc_session` ({ id, at, comptes: { id: date } }) — jamais un
//                  nom (Vestiaire ne le donne pas, l'extension ne le garde pas) ;
//                  une capture SANS compte relevé ⇒ la carte « non identifié » ;
//   · eBay       : `ebay_comptes.comptes` (pseudo, principal, deconnecteLe, site,
//                  type) ; `ebay_orders{_clé}.capturedAt` = dernière lecture.
//
// L'ÉTAT d'un compte (`etatCompteLie`), le plus fort d'abord :
//   banni (RELEVÉ, Vinted seulement) · délié (eBay déconnecté) · ouvert (la
//   session de l'onglet) · jamais lu · à relire (> 24 h, la règle « en ligne ») ·
//   lu (avec son âge). « Pas su » ne fait jamais « banni ».
import { SANS_COMPTE_VC } from '../api/_lib/comptes-exclus.js';

export const A_RELIRE_MS = 24 * 3600e3;
export const PLATEFORMES_COMPTES = Object.freeze([
  { id: 'vinted', nom: 'Vinted' },
  { id: 'vestiaire', nom: 'Vestiaire Collective' },
  { id: 'leboncoin', nom: 'Leboncoin' },
  { id: 'ebay', nom: 'eBay' },
]);

const ts = (x) => {
  if (x == null || x === '') return null;
  const n = typeof x === 'number' ? x : (/^\d{10,}$/.test(String(x)) ? Number(x) : Date.parse(String(x)));
  return Number.isFinite(n) && n > 0 ? n : null;
};
const plusRecent = (...xs) => { let m = null; for (const x of xs) { const t = ts(x); if (t != null && (m == null || t > m)) m = t; } return m; };
const idLbc = (x) => String(x == null ? '' : x).trim().replace(/^lbc-account:/i, '');

export function etatCompteLie({ banni = false, delie = false, ouvert = false, lu = null, maintenant = Date.now() } = {}) {
  if (banni) return 'banni';
  if (delie) return 'delie';
  if (ouvert) return 'ouvert';
  const t = ts(lu);
  if (t == null) return 'jamais';
  if (maintenant - t > A_RELIRE_MS) return 'a-relire';
  return 'lu';
}

// (19 déc., clic partout) Les mots d'un compte sans nom dans la langue de l'app : le fichier est aussi lu par le serveur (api/),
// qui n'a pas la traduction — l'app pose `tr` au démarrage (`poserTraductionComptes`), le serveur garde le français.
let traduireComptes = null;
export function poserTraductionComptes(f) { traduireComptes = typeof f === 'function' ? f : null; }
const motCompte = (cle, fr) => { if (!traduireComptes) return fr; try { const t = traduireComptes(cle); return t && t !== cle ? t : fr; } catch (_) { return fr; } };

// « il y a 3 h », « il y a 2 j » — l'âge d'une lecture, jamais une date inventée.
export function ageLecture(lu, maintenant = Date.now()) {
  const t = ts(lu); if (t == null) return '';
  const min = Math.max(0, Math.round((maintenant - t) / 60000));
  // (19 déc., clic partout) Dans la langue de l'app quand elle a posé sa traduction (`poserTraductionComptes`) ; le serveur : français.
  const age = (cle, fr, n) => { if (!traduireComptes) return fr; try { const t = traduireComptes(cle, { n }); return t && t !== cle ? t : fr; } catch (_) { return fr; } };
  if (min < 60) return min <= 1 ? age('autoT.maintenant', 'à l’instant') : age('autoT.min', `il y a ${min} min`, min);
  const h = Math.round(min / 60);
  if (h < 48) return age('autoT.h', `il y a ${h} h`, h);
  const j = Math.round(h / 24);
  return age('autoT.j', `il y a ${j} j`, j);
}

// (17 déc., sites-suite #2180 — audit S1.5 : le compte Leboncoin s'appelait « Moi » ; repris le 24 déc.) Un libellé de MENU lu à la
// place du pseudo (« Moi », « Mon compte », « Profil »…) n'est pas un nom : il est écarté, et le compte retombe sur son identifiant
// (`nomCompteLie`) — jamais un pseudo deviné. `audit-mes-comptes-sites.cjs` le vérifie.
const NOMS_MENU = /^(moi|me|mon compte|mon profil|profil|compte|my account|account|profile|mi cuenta|perfil|io|il mio account|ich|mein konto)$/i;
// Un pseudo LU (pas un libellé de menu, pas le numéro de repli « n° … » de `nomCompteLie`).
export const nomLu = (x) => { const t = typeof x === 'string' ? x.trim() : ''; return t && !NOMS_MENU.test(t) ? t.slice(0, 64) : ''; };
export const aPseudoLu = (x) => !!nomLu(x) && !/^n° /.test(String(x).trim());

// ── LEBONCOIN ── un compte par identité ; le nom tel que Leboncoin l'a donné.
export function comptesLbcLies(accounts, lectures, ouvert = '') {
  const par = new Map();
  for (const [cle, a] of Object.entries(accounts && typeof accounts === 'object' ? accounts : {})) {
    if (!a || typeof a !== 'object') continue;
    const id = idLbc(a.id || cle);
    if (!id) continue;
    const p = par.get(id) || { plateforme: 'leboncoin', id, nom: '', type: '', session: null, vu: null };
    if (!p.nom && nomLu(a.name)) p.nom = nomLu(a.name);
    if (!p.type && (a.type === 'pro' || a.type === 'particulier')) p.type = a.type;
    p.session = plusRecent(p.session, a.sessionAt);
    p.vu = plusRecent(p.vu, a.seenAt);
    par.set(id, p);
  }
  const lec = {};
  for (const [k, v] of Object.entries(lectures && typeof lectures === 'object' ? lectures : {})) { const id = idLbc(k); if (id && v) lec[id] = plusRecent(lec[id], v.at); }
  const ouv = idLbc(ouvert);
  // (15 déc., premier-jour) `annoncesLues` : la LECTURE de « Mes annonces » seule (sans la session vue) — la preuve de l'étape
  // « Leboncoin » de Premiers pas (src/premiersPas/regle.js) : une session vue n'est pas des annonces lues.
  return [...par.values()].map((p) => ({ ...p, lu: plusRecent(lec[p.id], p.session), annoncesLues: lec[p.id] == null ? null : plusRecent(lec[p.id]), ouvert: !!ouv && ouv === p.id }));
}

// ── VESTIAIRE ── l'identifiant seul ; « non identifié » quand une capture existe
// sans compte relevé (c'est le cas chez lui le 3 nov. : `vc_session` jamais écrit).
// (11 déc., vestiaire-tout) `profils` : `profils_sites.vestiaire` projetée — le PSEUDO public lu par l'extension 5.608
// (`{ [id]: { nom } }`) devient le nom du compte ; sans pseudo lu, rien n'est deviné (« n° … » par `nomCompteLie`).
export function comptesVcLies(session, { captures = [], sansCompte = false, profils = null } = {}, ouvert = '') {
  const s = session && typeof session === 'object' ? session : {};
  const vus = new Map();
  for (const [id, at] of Object.entries(s.comptes && typeof s.comptes === 'object' ? s.comptes : {})) if (/^[\w-]{1,40}$/.test(id)) vus.set(id, plusRecent(vus.get(id), at));
  if (/^[\w-]{1,40}$/.test(String(s.id || ''))) vus.set(String(s.id), plusRecent(vus.get(String(s.id)), s.at));
  const pseudo = (id) => { const e = profils && typeof profils === 'object' ? profils[id] : null; const n = e && typeof e.nom === 'string' ? e.nom.trim() : ''; return /^[\p{L}\p{N}][\p{L}\p{N}._ -]{0,39}$/u.test(n) ? n : ''; };
  // (11 déc.) La photo de profil lue par l'extension (`profils_sites.vestiaire[id].photo.url`), sur l'hôte d'images de Vestiaire seulement.
  const photo = (id) => { const e = profils && typeof profils === 'object' ? profils[id] : null; const u = e && e.photo && typeof e.photo.url === 'string' ? e.photo.url : ''; return /^https:\/\/images\.vestiairecollective\.com\/(?:[\w=,.%-]{1,60}\/){0,6}profil\/[\w.-]{1,120}$/.test(u) ? u : ''; };
  const out = [...vus.entries()].map(([id, lu]) => { const ph = photo(id); return { plateforme: 'vestiaire', id, nom: pseudo(id), lu, ouvert: !!ouvert && ouvert === id, ...(ph ? { photo: ph } : {}) }; });
  const cap = plusRecent(...captures);
  if (sansCompte || (!out.length && cap != null)) out.push({ plateforme: 'vestiaire', id: SANS_COMPTE_VC, nom: '', nonIdentifie: true, lu: cap, ouvert: false });
  return out;
}

// ── eBAY ── le registre (comptes déconnectés compris : ils se relient d'ici).
export function comptesEbayLies(registre, captures = {}) {
  const l = (registre && Array.isArray(registre.comptes) ? registre.comptes : []).filter((e) => e && typeof e === 'object');
  const out = [];
  for (const e of l) {
    const principal = e.principal === true;
    const cle = /^[0-9a-f]{16}$/.test(String(e.cle || '')) ? String(e.cle) : '';
    if (!principal && !cle) continue;
    const ref = principal ? 'principal' : cle;
    out.push({ plateforme: 'ebay', id: ref, ref, cle, principal, nom: String(e.pseudo || '').slice(0, 64), type: e.type === 'pro' || e.type === 'particulier' ? e.type : '',
      site: typeof e.site === 'string' ? e.site : '', delie: !!Number(e.deconnecteLe), lu: plusRecent(captures[ref]) });
  }
  return out;
}

// La référence d'un compte eBay d'après l'identifiant de sa ligne de commandes.
export const refDeLigneEbay = (id) => { const m = String(id || '').match(/^ebay_orders(?:_([0-9a-f]{16}))?$/); return !m ? null : (m[1] || 'principal'); };

// Le nom affiché : celui LU ; sinon l'identifiant (jamais un nom deviné).
export function nomCompteLie(c) {
  if (!c) return '';
  if (nomLu(c.nom)) return nomLu(c.nom);
  // (19 déc., audit de design : « n° compteVc » sous Mes comptes) sans pseudo lu, le compte se NOMME (le site), son numéro après
  // quand il en a un (chiffres) ; un identifiant d'une autre forme ne s'écrit pas.
  if (c.plateforme === 'vestiaire') { if (c.nonIdentifie) return motCompte('messages.compteNonIdentifie', 'Compte non identifié'); const vc = motCompte('msgf.compteVestiaire', 'Compte Vestiaire'); return /^\d{1,15}$/.test(String(c.id)) ? `${vc} n° ${c.id}` : vc; }
  if (c.plateforme === 'ebay') return c.principal ? motCompte('msgf.ebayPrincipal', 'Compte principal') : `n° ${String(c.id).slice(0, 8)}`;
  return `n° ${String(c.id).slice(0, 8)}`;
}

export const LIBELLE_ETAT = Object.freeze({ banni: 'Banni', delie: 'Délié', ouvert: 'Ouvert', jamais: 'Jamais lu', 'a-relire': 'À relire', lu: 'Lu', passu: '—', lecture: '…' });
// (29 déc., revue-parametres #23) La pastille d'état dans la langue de l'app (`cl.etat.<etat>`, 5 langues) ; le serveur : français.
export const libelleEtat = (etat) => (LIBELLE_ETAT[etat] ? motCompte(`cl.etat.${etat}`, LIBELLE_ETAT[etat]) : '');
// (29 déc., revue-parametres #7) L'état d'un compte Leboncoin se juge sur la LECTURE de « Mes annonces » (`annoncesLues`) : une
// session vue n'est pas des annonces lues ⇒ « Ouvert » (onglet ouvert) ou « À relire », jamais « Lu ».
export function etatCompteLbc(c, maintenant = Date.now()) {
  if (!c) return 'jamais';
  if (c.annoncesLues != null) return etatCompteLie({ ouvert: c.ouvert, lu: c.annoncesLues, maintenant });
  if (c.ouvert) return 'ouvert';
  return ts(c.lu) != null ? 'a-relire' : 'jamais';
}
