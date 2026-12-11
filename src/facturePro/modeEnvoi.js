// ════════════════════════════════════════════════════════════════════════════
//  ENVOYER LES FACTURES AUX ACHETEURS : AUTOMATIQUE OU « ME DEMANDER », PAR COMPTE PRO (11 déc., lot factures-pro-11dec)
// ════════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « quand on fait une vente sur un compte pro, la personne doit demander, si ce n'est pas mis en
// automatique, l'envoi des factures […] et je veux qu'on améliore également l'envoi des factures en automatique ». Puis :
// « Tout doit être en automatique, parfaitement fait. »
//
// Module PUR, le même dans l'app (le réglage, le pop-up « Envoyer la facture à l'acheteur ? ») et sur le serveur
// (api/_lib/factures-auto.js, l'envoi dès la réception de l'e-mail de vente). Une seule règle (§11).
//
// LE MODE D'UN COMPTE (`modeEnvoiCompte`), dans l'ordre :
//   1. SON choix pour CE compte (`cfg.envoiComptes['vinted:<uid>'] = { mode: 'auto' | 'demander', depuis }`) ;
//   2. SON choix général (la case « Envoyer chaque nouvelle facture tout seul » de « Ma facture ») :
//        · décochée APRÈS le 11 déc. (`envoiAutoChoix: 'demander'`) ⇒ « Me demander » ;
//        · cochée (`envoiAuto: true` + sa date, le réglage d'avant — gardé tel quel) ⇒ automatique depuis SA date ;
//   3. sinon le DÉFAUT (décision de Julien du 11 déc.) : AUTOMATIQUE, pour les ventes arrivées depuis le changement de défaut
//      (`DEFAUT_AUTO_DEPUIS`) — jamais une rafale sur les ventes d'avant, qui restent dans « Factures à envoyer ».
// Ce qui manque pour qu'une facture parte (mentions de « Ma facture », acheteur, canal) n'est PAS un mode : la facture ne
// part pas, elle est gardée, et l'app DEMANDE en disant quoi compléter (repli « Me demander »).
// Un compte pas su (e-mail de vente sans compte reconnu) : le choix général ; si un compte est réglé « Me demander » à la
// main, on demande (jamais d'envoi seul sur un compte qu'on ne sait pas nommer).
export const DEFAUT_AUTO_DEPUIS = '2026-12-11T00:00:00.000Z';
export const MODES = ['auto', 'demander'];
const txt = (v) => String(v == null ? '' : v).trim();
const carte = (cfg) => (cfg && cfg.envoiComptes && typeof cfg.envoiComptes === 'object' && !Array.isArray(cfg.envoiComptes) ? cfg.envoiComptes : {});
export const cleCompteEnvoi = (plateforme, compte) => { const c = txt(compte).toLowerCase(); return c && /^[a-z]+$/.test(String(plateforme || '')) ? `${plateforme}:${c}` : ''; };
const generalAllume = (cfg) => !!(cfg && cfg.envoiAuto === true && Number.isFinite(Date.parse(cfg.envoiAutoDepuis || '')));

export function modeEnvoiCompte(cfg, plateforme = 'vinted', compte = '') {
  const m = carte(cfg);
  const k = cleCompteEnvoi(plateforme, compte);
  const choix = k ? m[k] : null;
  if (choix && MODES.includes(choix.mode)) {
    const d = Number.isFinite(Date.parse(choix.depuis || '')) ? choix.depuis : DEFAUT_AUTO_DEPUIS;
    return { mode: choix.mode, depuis: choix.mode === 'auto' ? d : null, source: 'compte' };
  }
  if (!k && Object.values(m).some((x) => x && x.mode === 'demander')) return { mode: 'demander', depuis: null, source: 'compte-inconnu' };
  if (cfg && cfg.envoiAutoChoix === 'demander') return { mode: 'demander', depuis: null, source: 'general' };
  if (generalAllume(cfg)) return { mode: 'auto', depuis: cfg.envoiAutoDepuis, source: 'general' };
  return { mode: 'auto', depuis: DEFAUT_AUTO_DEPUIS, source: 'defaut' };
}
// Un envoi seul est-il possible pour au moins un compte ? (le passage serveur ne visite que ces vendeurs)
export function autoQuelquePart(cfg) {
  if (!cfg || typeof cfg !== 'object') return false;
  if (Object.values(carte(cfg)).some((x) => x && x.mode === 'auto')) return true;
  return modeEnvoiCompte(cfg, 'vinted', '').mode === 'auto';
}
// Le choix EXPLICITE (un compte ou le général) — un défaut qui n'a jamais été choisi n'en est pas un.
export const autoChoisi = (cfg) => Object.values(carte(cfg)).some((x) => x && x.mode === 'auto') || generalAllume(cfg);
// La date la plus ancienne depuis laquelle un envoi seul vaut (pour lire les e-mails de vente du passage).
export function debutAuto(cfg) {
  const ds = [];
  for (const x of Object.values(carte(cfg))) if (x && x.mode === 'auto') ds.push(Date.parse(x.depuis || DEFAUT_AUTO_DEPUIS));
  const g = modeEnvoiCompte(cfg, 'vinted', '');
  if (g.mode === 'auto') ds.push(Date.parse(g.depuis));
  const ok = ds.filter(Number.isFinite);
  return ok.length ? new Date(Math.min(...ok)).toISOString() : null;
}
// Ce que SON geste écrit : la carte entière, CE compte posé (les autres jamais touchés). `depuis` = maintenant pour « auto ».
export function avecModeCompte(cfg, plateforme, compte, mode, maintenant = Date.now()) {
  const k = cleCompteEnvoi(plateforme, compte);
  const m = { ...carte(cfg) };
  if (!k || !MODES.includes(mode)) return m;
  m[k] = mode === 'auto' ? { mode, depuis: new Date(maintenant).toISOString() } : { mode };
  return m;
}

// ── LE POP-UP « ENVOYER LA FACTURE À L'ACHETEUR ? » ──────────────────────────
// Ce qu'on DEMANDE : les ventes Pro PROUVÉES (état `a-envoyer` de src/facturePro/registre.js — jamais une conversation, jamais
// une vente annulée) d'un compte en « Me demander », de moins de `DEMANDE_JOURS`, pas encore demandées (UNE fois : le registre
// `vrm_facture_demandes`, synchronisé, tx → { at, reponse }). Et les ventes d'un compte AUTOMATIQUE que le serveur n'a pas pu
// envoyer seul faute d'une information (`repli`) : la même question, avec ce qui manque. Plus récentes d'abord.
export const DEMANDE_JOURS = 14;
export const ID_DEMANDES = 'vrm_facture_demandes';
export const DEMANDES_MAX = 400;
export function aDemander(liste, { cfg, demandes = {}, maintenant = Date.now(), repli = new Set() } = {}) {
  const deja = demandes && typeof demandes === 'object' ? demandes : {};
  const out = [];
  for (const it of Array.isArray(liste) ? liste : []) {
    if (!it || it.etat !== 'a-envoyer' || it.refusee) continue;
    const tx = txt(it.tx);
    if (!tx || deja[tx]) continue;
    const t = Date.parse(it.venteLe || '');
    if (!Number.isFinite(t) || maintenant - t > DEMANDE_JOURS * 86400000) continue;
    const m = modeEnvoiCompte(cfg, 'vinted', it.uid);
    if (m.mode === 'demander' || repli.has(tx)) out.push({ ...it, mode: m.mode });
  }
  return out.sort((a, b) => (Date.parse(b.venteLe) || 0) - (Date.parse(a.venteLe) || 0));
}
// Le registre après SA réponse (« plus-tard », « envoyee », « auto ») : borné, les plus récentes gardées.
export function avecDemandes(demandes, txs, reponse, maintenant = Date.now()) {
  const d = { ...(demandes && typeof demandes === 'object' ? demandes : {}) };
  const at = new Date(maintenant).toISOString();
  for (const tx of txs || []) if (/^\d{4,20}$/.test(String(tx))) d[String(tx)] = { at, reponse };
  const garde = Object.entries(d).sort((a, b) => String(b[1] && b[1].at).localeCompare(String(a[1] && a[1].at))).slice(0, DEMANDES_MAX);
  return Object.fromEntries(garde);
}
// Les « Pas maintenant » : la rangée « Factures à envoyer » d'Argent → Factures (aucune relance, §2.10).
export const remisesAPlusTard = (liste, demandes = {}) => (Array.isArray(liste) ? liste : []).filter((it) => it && it.etat === 'a-envoyer' && demandes && demandes[txt(it.tx)] && demandes[txt(it.tx)].reponse === 'plus-tard');

// ── LE CANAL ────────────────────────────────────────────────────────────────
// La facture part PAR E-MAIL, à l'adresse de l'acheteur LUE DANS L'E-MAIL DE VENTE de CETTE transaction (jamais une adresse
// devinée). Aucune adresse lue ⇒ aucun canal : rien ne part, la facture est gardée et l'écran le dit.
export function canalVente(it) {
  const a = it && it.preuve && it.preuve.acheteur ? txt(it.preuve.acheteur.email) : '';
  return /^[^\s@<>"',;()[\]\\]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(a) ? { canal: 'email', a } : { canal: null, a: '' };
}

// ── L'ÉCHEC, DIT AVEC L'ÉTAT RÉEL ───────────────────────────────────────────
// « Envoyée » seulement sur la réponse du serveur d'envoi (`issue === 'envoye'`). Sinon la phrase qui rassure sur ce qui
// EXISTE : la facture est gardée (avec son numéro s'il a été donné), rien n'est perdu, « Réessayer ».
export function issueEnvoi(r) {
  if (r && r.issue === 'envoye') return { etat: 'envoyee' };
  if (r && r.issue === 'incertain') return { etat: 'incertaine', raison: txt(r.raison) };
  return { etat: 'refusee', raison: txt(r && r.raison), numero: txt(r && r.numero) };
}
