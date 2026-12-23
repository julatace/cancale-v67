// ═══════════════════════════════════════════════════════════════════════════
// « VU DANS TES MAILS · PAS ENCORE CONNECTÉ » (14 déc., lot comptes-par-mails) — module PUR, exécuté par
// scripts/audit-comptes-par-mails.cjs et le banc scripts/bancs/comptes-par-mails.cjs
// ═══════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « je veux que ça incite à mettre des nouveaux comptes Vinted si on en a. Si on reçoit juste les mails
// de ces comptes mais qu'on n'a pas eu accès avec l'extension, ça propose de les connecter avec l'extension ou alors de
// connecter sur Kops si ce sont des comptes d'achat ou sur VTools. »
//
// D'OÙ ÇA VIENT. Ses e-mails rangés (`email_reception_*`, à SON nom : l'adresse de réception a décidé, §5 Emails) portent,
// pour un e-mail de Vinted, la marque `cv` (api/_lib/compte-mail-vu.js) : { a: l'adresse à laquelle Vinted a écrit,
// u: le compte reconnu parmi ses comptes liés, s: la source, p: le pseudo salué }. Projection de scalaires seulement
// (`SELECT_RECEPTIONS_MAILS`), jamais `select=data`.
//
// L'IDENTITÉ (CLAUDE.md §5) : L'ADRESSE. Vinted n'accepte qu'un compte par adresse : une adresse = un compte. Un compte est
// « vu dans tes mails, pas encore connecté » SEULEMENT si, pour son adresse :
//   1. au moins un e-mail de Vinted l'a SALUÉ (`p`) — la preuve que Vinted écrit à quelqu'un ; sans salut, pas su ;
//   2. AUCUN e-mail de cette adresse n'a été reconnu comme l'un de SES comptes (`u` vide partout) — un seul `u` ⇒ c'est un
//      compte connu, jamais « nouveau » ;
//   3. aucun « ambigu » (deux comptes possibles ⇒ pas su) ;
//   4. l'adresse n'est pas déjà celle d'un compte (`vinted_account_emails`, le registre que lit le serveur) ;
//   5. un seul pseudo salué (deux pseudos pour une adresse ⇒ pas su : on n'affirme rien).
// Le pseudo salué n'est qu'un NOM affiché : il ne relie JAMAIS ce compte à un compte existant, même identique au caractère
// près (`memeNom` le DIT seulement : la rangée passe « à vérifier », Aujourd'hui ne le propose pas, et c'est SON toucher
// « C'est un de mes comptes » qui relie l'adresse — `relierAdresse`, le registre existant).
//
// SON RÔLE (achat ou vente), d'après les e-mails reçus à cette adresse — rien d'affirmé sans preuve :
//   · 'vente' : au moins une vente, une finalisation, un bordereau, une offre reçue, un favori, un colis sortant ;
//   · 'achat' : au moins un achat (reçu de Vinted) et aucun signe de vente — ou l'adresse marquée « compte acheteur » par lui ;
//   · null    : on ne sait pas (messages seuls) — l'écran ne dit ni « achat » ni « vente ».
//
// SES DÉCISIONS (`vrm_comptes_mails`, synchronisée, écrite sur SON toucher seulement) : { [adresse]: { d, at, cle?, vu? } }
//   d : 'ajoute' (ajouté à « Mes comptes », `cle` = la clé de l'entrée de `vrm_comptes_ajoutes`) · 'plustard' (rangé) ·
//       'pasmoi' (« Ce n'est pas à moi » : plus jamais proposé) ; `vu` : la suggestion d'Aujourd'hui a été montrée (une fois).
//
// QUAND L'EXTENSION LE VOIT : dès qu'un e-mail de cette adresse est reconnu comme l'un de ses comptes (`u`), l'adresse sort
// de la liste (règle 2) et `connectesDepuis` rend { adresse, uid } — un uid UNIQUE pour toute l'adresse, reconnu par la
// règle du serveur — pour que l'entrée ajoutée « à confirmer » reçoive cet identifiant (« Connecté », la coche se dessine).
// Trois états partout : `undefined` on lit · `null` pas su · valeur lue.
// ═══════════════════════════════════════════════════════════════════════════

export const CLE_COMPTES_MAILS = 'vrm_comptes_mails';
export const SELECT_RECEPTIONS_MAILS = 'at:data->>at,type:data->>type,cv:data->cv,sens:data->resume->>sens';
export const DECISIONS = Object.freeze(['ajoute', 'plustard', 'pasmoi']);
const RE_EMAIL = /^[a-z0-9._%+-]{1,64}@[a-z0-9-]{1,63}(?:\.[a-z0-9-]{1,63})*\.[a-z]{2,24}$/;
const RE_PSEUDO = /^[\p{L}\p{N}._-]{2,40}$/u;
const TYPES_VENTE = new Set(['vente', 'finalisation', 'bordereau', 'offre', 'favori']);
const TYPES_ACHAT = new Set(['achat']);
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
export const adressePropre = (v) => { const t = String(v == null ? '' : v).trim().toLowerCase(); return t.length <= 254 && RE_EMAIL.test(t) ? t : ''; };
const sansEtiquette = (a) => a.replace(/\+[^@]*@/, '@');

// Une marque `cv` propre (liste blanche) — null si elle n'a pas la forme attendue.
export function marquePropre(cv) {
  const o = objet(cv); if (!o) return null;
  const a = adressePropre(o.a);
  const u = /^\d{1,20}$/.test(String(o.u || '')) ? String(o.u) : '';
  const s = ['salut', 'adresse', 'pseudo', 'ambigu', 'inconnu'].includes(o.s) ? o.s : '';
  const p = RE_PSEUDO.test(String(o.p || '')) ? String(o.p) : '';
  if (!a || !s) return null;
  return { a, u, s, p };
}

export function decisionsPropres(v) {
  const o = objet(v) || {}; const out = {};
  for (const [k, x] of Object.entries(o)) {
    const a = adressePropre(k); const e = objet(x); if (!a || !e) continue;
    const d = DECISIONS.includes(e.d) ? e.d : '';
    const r = {};
    if (d) r.d = d;
    if (typeof e.cle === 'string' && e.cle.length <= 120) r.cle = e.cle;
    if (Number.isSafeInteger(Number(e.at)) && Number(e.at) > 0) r.at = Number(e.at);
    if (Number.isSafeInteger(Number(e.vu)) && Number(e.vu) > 0) r.vu = Number(e.vu);
    if (r.d || r.vu) out[a] = r;
  }
  return out;
}
// Poser une décision (SON toucher) : la nouvelle carte — jamais une autre adresse touchée.
export function decider(decisions, adresse, d, extra = {}, maintenant = Date.now()) {
  const a = adressePropre(adresse); if (!a || !DECISIONS.includes(d)) return undefined;
  const m = decisionsPropres(decisions);
  return { ...m, [a]: { ...(m[a] || {}), d, at: maintenant, ...(extra && typeof extra.cle === 'string' ? { cle: extra.cle } : {}) } };
}
export function marquerVu(decisions, adresse, maintenant = Date.now()) {
  const a = adressePropre(adresse); if (!a) return undefined;
  const m = decisionsPropres(decisions);
  if (m[a] && m[a].vu) return undefined;
  return { ...m, [a]: { ...(m[a] || {}), vu: maintenant } };
}

// Le regroupement par adresse (ligne de réception projetée ⇒ marque propre).
function parAdresse(lignes) {
  const par = new Map();
  for (const l of lignes) {
    const cv = marquePropre(l && l.cv); if (!cv) continue;
    const e = par.get(cv.a) || { adresse: cv.a, n: 0, dernier: '', uids: new Set(), surs: new Set(), ambigu: false, pseudos: new Map(), types: new Set(), sortant: false };
    e.n++;
    const at = String((l && l.at) || ''); if (at > e.dernier) e.dernier = at;
    if (cv.u) e.uids.add(cv.u);
    if (cv.u && (cv.s === 'salut' || cv.s === 'adresse')) e.surs.add(cv.u);
    if (cv.s === 'ambigu') e.ambigu = true;
    if (cv.p && !cv.u) { const k = cv.p.toLowerCase(); if (!e.pseudos.has(k)) e.pseudos.set(k, cv.p); }
    const t = String((l && l.type) || ''); if (t) e.types.add(t);
    if (t === 'suivi' && String((l && l.sens) || '') === 'sortant') e.sortant = true;
    par.set(cv.a, e);
  }
  return par;
}
export function roleDe(types, sortant) {
  const T = types instanceof Set ? types : new Set(types || []);
  if (sortant || [...T].some((t) => TYPES_VENTE.has(t))) return 'vente';
  if ([...T].some((t) => TYPES_ACHAT.has(t))) return 'achat';
  return null;
}

// lignes        : SES lignes de réception projetées (`SELECT_RECEPTIONS_MAILS`) · null · undefined
// comptesEmails : `vinted_account_emails` { uid: adresse } · null · undefined
// connus        : [{ id, nom }] les comptes Vinted VUS (table, onglet, outils) — pour DIRE un nom identique, jamais relier
// acheteurs     : `vrm_adresses_acheteur` { adresse: {...} }
// decisions     : `vrm_comptes_mails`
// Rend [{ cle, adresse, nom, n, dernier, role, plusTard, vu, memeNom }] (les « pas à moi » et les ajoutés n'y sont plus).
export function comptesVusParMails({ lignes, comptesEmails, connus = [], acheteurs = null, decisions = null } = {}) {
  if (lignes === undefined || comptesEmails === undefined) return undefined;
  if (!Array.isArray(lignes) || !objet(comptesEmails)) return null;
  const relies = new Set(Object.values(comptesEmails).map(adressePropre).filter(Boolean));
  const ach = new Set(Object.keys(objet(acheteurs) || {}).map(adressePropre).filter(Boolean));
  const dec = decisionsPropres(decisions);
  const noms = new Set((Array.isArray(connus) ? connus : []).map((c) => String((c && c.nom) || '').toLowerCase()).filter(Boolean));
  const out = [];
  for (const e of parAdresse(lignes).values()) {
    if (e.uids.size || e.ambigu) continue;                                  // un compte connu, ou pas su
    if (relies.has(e.adresse) || relies.has(sansEtiquette(e.adresse))) continue;   // déjà l'adresse d'un compte
    if (e.pseudos.size !== 1) continue;                                      // aucun salut, ou deux pseudos : pas su
    const d = dec[e.adresse] || {};
    if (d.d === 'pasmoi' || d.d === 'ajoute') continue;
    const nom = [...e.pseudos.values()][0];
    const role = roleDe(e.types, e.sortant) || (ach.has(e.adresse) ? 'achat' : null);
    out.push({ cle: 'mail:' + e.adresse, adresse: e.adresse, nom, n: e.n, dernier: e.dernier, role, plusTard: d.d === 'plustard', vu: !!d.vu, memeNom: noms.has(nom.toLowerCase()) });
  }
  return out.sort((x, y) => (x.plusTard - y.plusTard) || (x.dernier < y.dernier ? 1 : x.dernier > y.dernier ? -1 : 0) || x.adresse.localeCompare(y.adresse));
}

// La suggestion d'Aujourd'hui : UNE, la plus récente, jamais montrée, ni rangée, ni au nom d'un compte déjà vu (doute ⇒ on
// ne pousse pas). `null` si rien.
export function suggestionDuJour(liste) {
  if (!Array.isArray(liste)) return null;
  return liste.find((c) => !c.vu && !c.plusTard && !c.memeNom) || null;
}

// Les adresses AJOUTÉES depuis les mails (décision 'ajoute' avec sa clé d'entrée) qu'un e-mail reconnaît désormais comme
// UN de ses comptes : { adresse, cle, uid }. Deux uid pour une adresse ⇒ rien (pas su) ; seul un compte reconnu par l'adresse
// ou par le salut EXACT de la règle du serveur compte (un pseudo seulement cité dans le texte ne suffit pas).
export function connectesDepuis({ lignes, decisions } = {}) {
  if (!Array.isArray(lignes)) return [];
  const dec = decisionsPropres(decisions);
  const out = [];
  for (const e of parAdresse(lignes).values()) {
    const d = dec[e.adresse];
    if (!d || d.d !== 'ajoute' || !d.cle || e.uids.size !== 1 || e.surs.size !== 1 || e.ambigu) continue;
    out.push({ adresse: e.adresse, cle: d.cle, uid: [...e.surs][0] });
  }
  return out;
}

// Les adresses que les e-mails reconnaissent comme UN de ses comptes (un seul uid, aucun « ambigu ») — pour dire « Connecté »
// sur la rangée qui vient de quitter la liste. Pas su ⇒ aucune.
export function adressesReconnues(lignes) {
  const out = new Set();
  if (!Array.isArray(lignes)) return out;
  for (const e of parAdresse(lignes).values()) if (e.uids.size === 1 && !e.ambigu) out.add(e.adresse);
  return out;
}
