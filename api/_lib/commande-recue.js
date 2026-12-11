// ════════════════════════════════════════════════════════════════════════════
//  « <ACHETEUR> A REÇU SA COMMANDE » — LA VENTE REÇUE PAR L'ACHETEUR (11 déc.)
// ════════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : « L'application doit deviner comme avant, en regardant chez le transporteur : retirer
// des colis à retirer ceux qui ont été retirés ; retirer de "à expédier" ceux qui ont été expédiés. […] On
// reçoit aussi des e-mails du genre "machin a reçu sa commande". Tu peux enregistrer le nom de l'utilisateur,
// l'associer directement à la commande, et dire : telle commande a été reçue par la personne. »
//
// MESURÉ (lecture seule, comptages seulement — docs/passation/2026-12-11-colis-deduits.md) :
//   · 149 e-mails Vinted au VENDEUR, sujet « Commande mise à jour pour <titre> », corps
//     « <pseudo> a reçu sa commande. » (127) ou « <pseudo> a bien reçu sa commande. » (22), tous rangés
//     « connu, sans action » (`email_inconnu_*`, corps gardé 2 000 caractères) ;
//   · AUCUN n° de transaction ni n° de suivi dans l'e-mail ; le lien « Aller sur la conversation »
//     (`links.vinted.com/t/<base64>` ⇒ `vinted.fr/inbox/<id>`) porte la CONVERSATION de la commande dans
//     149 e-mails sur 149 ;
//   · 136 conversations sur 149 sont celles d'une vente déjà lue (124 par le détail de la transaction,
//     `user_msg_thread_id` ; 12 de plus par la liste « Mes ventes », `conversation_id`) ;
//   · le pseudo de l'e-mail est celui de l'acheteur de CETTE transaction (`buyer.login`) dans 123 cas
//     sur 124 reliés par la conversation (le 124e : un pseudo que la lecture ne découpe pas pareil).
//
// LA RÈGLE — un e-mail « reçue » se relie à UNE vente, par identité, dans cet ordre :
//   1. le n° de TRANSACTION lu dans ses liens (aucun aujourd'hui ; gardé si Vinted l'ajoute) ;
//   2. la CONVERSATION de son lien = celle de la vente (`conversation_id` de la liste, `user_msg_thread_id`
//      du détail). Deux ventes à la même conversation ⇒ on ne choisit pas ;
//   3. sinon le PSEUDO de l'acheteur, seulement s'il désigne UNE seule vente EN COURS, et seulement si
//      aucune vente en attente d'envoi n'a d'acheteur inconnu (elle pourrait être au même acheteur). Un
//      pseudo est l'identité de l'ACHETEUR, pas de l'article : deux ventes en cours au même acheteur ⇒
//      rien n'est relié, et la raison est rendue (`pseudo-ambigu`). Une vente dont la conversation est
//      connue et AUTRE que celle de l'e-mail n'est jamais candidate.
//   Jamais par le titre du sujet (22 % de titres en double, §5), jamais par une date voisine.
//   « Pas su » ne fait rien et le dit (`nonRelies`, avec la raison).
// Le pseudo de l'acheteur d'une vente n'est jamais deviné : il vient du détail de SA transaction
// (`buyer.login`, lu par l'extension), une source prouvée.
//
// Module PUR (aucune lecture, aucune écriture) : le serveur (api/email-inbound.js, la ligne
// `email_recu_*` ; api/_lib/depart-vente.js, le départ) et l'app (src/recuesAcheteur.js) l'importent.
// Contrôlé par scripts/audit-colis-deduits.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { decoder64, texteDuBrut } from './achat-arrive-relais.js';

export const PREFIXE_RECUE = 'email_recu_';
const SUJET = /^\s*(?:(?:TR|Fwd?|Re)\s*:\s*)*Commande mise [àa] jour pour\s+(.+?)\s*$/i;
// « <pseudo> a reçu sa commande. » · « <pseudo> a bien reçu sa commande. » — la phrase CONSTATE (passé
// composé, point final). « n'a pas reçu », « a reçu la commande retournée », « recevra » ne la font pas.
const PHRASE = /(?:^|[\s>,;:(«"'])([\p{L}\p{N}][\p{L}\p{N}_.\-]{0,59})\s+a\s+(bien\s+)?re[çc]u\s+sa\s+commande\s*[.!]/u;
const plat = (s) => String(s || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
const str = (v) => String(v == null ? '' : v).trim();
const msDe = (v) => { if (Number.isFinite(v)) return v; const x = Date.parse(String(v || '')); return Number.isFinite(x) ? x : null; };

// Les liens d'un e-mail (directs ou de suivi Vinted, décodés) : conversations et transactions.
const INBOX = /vinted\.[a-z.]{2,8}(?:\/|%2F)inbox(?:\/|%2F)([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}|\d{3,20})(?![0-9a-z-])/gi;
const TRANSACTION = /vinted\.[a-z.]{2,8}(?:\/|%2F)(?:member(?:\/|%2F))?transactions(?:\/|%2F)(\d{6,20})(?!\d)/gi;
const SUIVI_LIEN = /links\.vinted\.com\/(?:e\/)?t\/([A-Za-z0-9_\-+/]{16,}={0,2})/g;
export function identitesDesLiens(brut) {
  const t = String(brut || '').replace(/=\r?\n/g, '').replace(/&amp;/g, '&');
  const conv = new Set(), tx = new Set();
  const lire = (s) => { for (const m of s.matchAll(INBOX)) conv.add(m[1].toLowerCase()); for (const m of s.matchAll(TRANSACTION)) tx.add(m[1]); };
  lire(t);
  for (const m of t.matchAll(SUIVI_LIEN)) lire(decoder64(m[1]));
  // Deux conversations (ou deux transactions) dans le même e-mail ⇒ aucune : on ne choisit pas.
  return { conv: conv.size === 1 ? [...conv][0] : '', tx: tx.size === 1 ? [...tx][0] : '', nConv: conv.size, nTx: tx.size };
}

// La phrase lue dans un texte ⇒ { pseudo, bien } ou null.
export function phraseRecue(texte) {
  const m = PHRASE.exec(plat(texte));
  return m ? { pseudo: m[1], bien: !!m[2] } : null;
}

// L'e-mail complet ⇒ { pseudo, conv, tx, titre, forme } ou null (ce n'est pas un « reçue »).
// `mail` : { subject, text, html } ; `texte` : le texte utile (sinon `mail.text`).
export function lireCommandeRecue(mail, texte) {
  const sujet = str(mail && mail.subject);
  const ms = SUJET.exec(sujet);
  if (!ms) return null;
  const ph = phraseRecue(texte != null ? texte : (mail && mail.text) || '');
  if (!ph) return null;
  const id = identitesDesLiens(`${(mail && mail.html) || ''}\n${(mail && mail.text) || ''}\n${texte || ''}`);
  return { pseudo: ph.pseudo, conv: id.conv, tx: id.tx, titre: ms[1].slice(0, 140), forme: ph.bien ? 'bien' : 'simple' };
}

function empreinte(s) {
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = (h1 * 33) ^ c; h2 = (h2 * 33) ^ c; }
  return (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
// La clé de la ligne : la conversation (une commande = une conversation), sinon la transaction, sinon le
// Message-ID. Jamais le titre seul. La MÊME au serveur et dans l'app (une relecture retombe sur la ligne).
export function cleRecue(lu, messageId) {
  if (lu && lu.conv) return `${PREFIXE_RECUE}conv-${lu.conv}`;
  if (lu && lu.tx) return `${PREFIXE_RECUE}tx-${lu.tx}`;
  const m = str(messageId);
  return `${PREFIXE_RECUE}mid-${empreinte(m || `${lu ? lu.pseudo : ''}|${lu ? lu.titre : ''}`)}`;
}
// La ligne rangée (`email_recu_*`) : des scalaires seulement (la colonne `meta` les recopie).
export function ligneRecue(lu, { cle, emailAt = null, recuLe = null, account = '', uid = '' } = {}) {
  return {
    type: 'recue', pseudo: str(lu.pseudo).slice(0, 60), conv: str(lu.conv), transaction: str(lu.tx), article: str(lu.titre),
    forme: lu.forme || '', emailAt: emailAt || recuLe || null, receivedAt: recuLe || emailAt || null,
    account: str(account), uid: str(uid), cleLigne: cle || cleRecue(lu, ''),
  };
}
// La relecture d'un e-mail GARDÉ avant cette règle (`email_inconnu_*` : sujet, `brut` coupé à 2 000
// caractères — le lien de la conversation y est, mesuré 149 sur 149). Rien de lisible ⇒ null.
export function recueDUnGarde(row) {
  const d = row || {};
  const subject = str(d.subject);
  const brut = String(d.brut || '');
  const text = texteDuBrut(brut) || brut.replace(/\\n/g, '\n');
  if (!subject || !text) return null;
  const lu = lireCommandeRecue({ subject, text, html: brut }, text);
  if (!lu) return null;
  const mid = (/"messageId"\s*:\s*"([^"]{3,300})"/.exec(brut) || [])[1] || '';
  const emailAt = (/"sourceDate"\s*:\s*"(\d{4}-[^"]+)"/.exec(brut) || [])[1] || d.receivedAt || null;
  const cle = cleRecue(lu, mid || d.id || '');
  return { ...ligneRecue(lu, { cle, emailAt, recuLe: d.receivedAt || emailAt }), relueDansEmailGarde: true };
}

// ── LE RAPPROCHEMENT, PAR IDENTITÉ ───────────────────────────────────────────
// Les états d'une vente encore EN COURS (détail de la transaction) : payée, suspendue, retour initié.
// Une vente finalisée (450), annulée (≥ 500) ou en échec (220) n'est plus candidate par le pseudo.
export const ETATS_EN_COURS = Object.freeze(['230', '430', '440']);
// lignes     : les e-mails « reçue » (`ligneRecue` / `recueDUnGarde`, ou les scalaires du serveur
//              { cle, pseudo, conv, tx|transaction, at|emailAt, r|receivedAt }) — null = pas su ;
// acheteurs  : le détail des transactions [{ tx, th (conversation), bl (pseudo), s (état), side }] —
//              null = pas su (le pseudo ne relie alors rien) ;
// convParTx  : { tx → conversation } de la liste des ventes (facultatif) ;
// enAttente  : les transactions que Vinted dit encore « à expédier » (Set / tableau, facultatif) : une
//              d'elles sans acheteur connu interdit le rapprochement par pseudo.
// Rend { parTx: Map tx → { at, par, pseudo, cle }, nonRelies: [{ cle, pseudo, raison, n }] } ou null.
export function relierRecues(lignes, { acheteurs = null, convParTx = null, enAttente = null } = {}) {
  if (!Array.isArray(lignes)) return null;
  const ventes = new Map();   // tx → { conv, pseudo, enCours }
  const vente = (tx) => { const k = str(tx); if (!/^\d{6,20}$/.test(k)) return null; if (!ventes.has(k)) ventes.set(k, { conv: '', pseudo: '', enCours: false }); return ventes.get(k); };
  if (Array.isArray(acheteurs)) for (const a of acheteurs) {
    if (!a || (a.side != null && str(a.side) !== 'seller')) continue;
    const v = vente(a.tx); if (!v) continue;
    if (str(a.th)) v.conv = str(a.th).toLowerCase();
    if (str(a.bl)) v.pseudo = str(a.bl);
    if (ETATS_EN_COURS.includes(str(a.s))) v.enCours = true;
  }
  if (convParTx && typeof convParTx === 'object') for (const [tx, c] of (convParTx instanceof Map ? convParTx : Object.entries(convParTx))) {
    const v = vente(tx); if (v && str(c) && !v.conv) v.conv = str(c).toLowerCase();
  }
  const attente = new Set([...(enAttente instanceof Set ? enAttente : Array.isArray(enAttente) ? enAttente : [])].map(str).filter(Boolean));
  for (const tx of attente) { const v = vente(tx); if (v) v.enCours = true; }
  const parConv = new Map(), parPseudo = new Map();
  for (const [tx, v] of ventes) {
    if (v.conv) { if (!parConv.has(v.conv)) parConv.set(v.conv, new Set()); parConv.get(v.conv).add(tx); }
    if (v.pseudo && v.enCours) { const k = v.pseudo.toLowerCase(); if (!parPseudo.has(k)) parPseudo.set(k, new Set()); parPseudo.get(k).add(tx); }
  }
  // Une vente qui attend l'envoi, dont l'acheteur n'est pas lu : elle peut être au même acheteur.
  const inconnus = [...attente].filter((tx) => { const v = ventes.get(tx); return !v || !v.pseudo; });
  const parTx = new Map(), nonRelies = [];
  const poser = (tx, l, par) => {
    const at = msDe(l.at != null ? l.at : l.emailAt) ?? msDe(l.r != null ? l.r : l.receivedAt);
    const a = parTx.get(tx);
    if (!a || (at != null && (a.at == null || at < a.at))) parTx.set(tx, { at, par, pseudo: str(l.pseudo), cle: str(l.cle || l.cleLigne) });
  };
  for (const l of lignes) {
    if (!l || typeof l !== 'object') continue;
    const cle = str(l.cle || l.cleLigne), pseudo = str(l.pseudo), conv = str(l.conv).toLowerCase(), tx = str(l.tx != null ? l.tx : l.transaction);
    // 1. le n° de transaction de l'e-mail : l'identité de la vente.
    if (/^\d{6,20}$/.test(tx)) { poser(tx, l, 'transaction'); continue; }
    // 2. la conversation de l'e-mail.
    if (conv) {
      const s = parConv.get(conv);
      if (s && s.size === 1) { poser([...s][0], l, 'conversation'); continue; }
      if (s && s.size > 1) { nonRelies.push({ cle, pseudo, raison: 'conversation-ambigue', n: s.size }); continue; }
    }
    // 3. le pseudo de l'acheteur, s'il désigne UNE vente en cours (et rien d'inconnu à côté).
    if (!pseudo) { nonRelies.push({ cle, pseudo, raison: 'sans-identite', n: 0 }); continue; }
    if (!Array.isArray(acheteurs)) { nonRelies.push({ cle, pseudo, raison: 'acheteurs-pas-lus', n: 0 }); continue; }
    const cands = [...(parPseudo.get(pseudo.toLowerCase()) || [])].filter((t) => { const v = ventes.get(t); return !(conv && v && v.conv && v.conv !== conv); });
    if (cands.length > 1) { nonRelies.push({ cle, pseudo, raison: 'pseudo-ambigu', n: cands.length }); continue; }
    if (inconnus.length) { nonRelies.push({ cle, pseudo, raison: 'acheteur-inconnu', n: inconnus.length }); continue; }
    if (cands.length === 1) { poser(cands[0], l, 'pseudo'); continue; }
    nonRelies.push({ cle, pseudo, raison: 'aucune-vente', n: 0 });
  }
  return { parTx, nonRelies };
}

// ── CE QUE LE SERVEUR ET L'APP LISENT (scalaires, §4.4) ─────────────────────
export const SELECT_RECUE = 'cle:id,pseudo:meta->>pseudo,conv:meta->>conv,tx:meta->>transaction,at:meta->>emailAt,r:meta->>receivedAt,account:meta->>account';
export const REQ_RECUES = `app_data?id=like.${PREFIXE_RECUE}*&select=${SELECT_RECUE}`;
// Le détail des transactions EN COURS, côté vendeur : la conversation et le pseudo de l'acheteur (projection
// de trois champs : jamais `select=data`, une ligne de détail pèse ~26 Ko).
export const REQ_ACHETEURS = `app_data?id=like.harvest_*_txn_*&meta->>status=in.(${ETATS_EN_COURS.join(',')})&select=tx:meta->>id,s:meta->>status,side:data->payload->transaction->>user_side,th:data->payload->transaction->>user_msg_thread_id,bl:data->payload->transaction->buyer->>login`;
