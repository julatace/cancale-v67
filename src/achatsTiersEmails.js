// ═══════════════════════════════════════════════════════════════════════════
// LES ACHATS LUS SUR KOPS / VTOOLS, RELIÉS À LEURS E-MAILS PAR IDENTITÉ (7 déc., ext. 5.578) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (7 déc.) : « relier, si tu y arrives, avec les mails qu'on reçoit … avec le numéro de transaction ». Les e-mails
// Vinted reçus par VRM (api/email-inbound.js) sont rangés en lignes `email_*`. FORME MESURÉE en lecture seule sur la base
// le 7 déc. (projection de scalaires, jamais `select=data`) :
//   · `email_achat_*`     : data.transaction (11 chiffres, 134/251 remplis), data.receivedAt (ISO) — le reçu de Vinted ;
//   · `email_rembachat_*` : data.transaction (11 chiffres, 16/16), data.montant (nombre), data.receivedAt ;
//   · `email_track_*`     : data.suivi (majuscules, 392/519), data.code (173), data.limite (AAAA-MM-JJ), data.status
//                           (available | delivered | transit | info), data.lieu, data.carrier, data.emailAt / receivedAt,
//                           data.arriveLe, data.retireLe, data.sens (« sortant » = une VENTE, ou absent) ; AUCUN n° de
//                           transaction (son `conv` est un uuid de 36 signes, pas un n° de conversation Vinted).
// Donc, et SEULEMENT par ces identités EXACTES (jamais un titre, jamais un montant — CLAUDE.md §5) :
//   · n° de transaction ⇒ le reçu de Vinted (`email_achat`) et le remboursement (`email_rembachat`) ;
//   · n° de suivi, sinon code de retrait ⇒ l'e-mail du colis (`email_track`).
// Une identité qui désigne DEUX achats (ou un e-mail dont le n° de suivi et le code désignent deux achats différents) ⇒
// RIEN n'est relié, l'e-mail est compté « à vérifier » avec sa raison. Un e-mail d'une VENTE (`sens: 'sortant'`) n'est
// jamais relié à un achat. L'adresse de réception a déjà décidé à qui est l'e-mail (§5 Emails : la ligne est celle du
// vendeur, la quarantaine reste au propriétaire neutre, aucun e-mail n'est jeté ni réécrit ici : lecture seule).
// Ce qu'un e-mail relié COMPLÈTE : suivi, code de retrait, date limite, point, dates d'étape, état (jamais en arrière) ;
// plus FRAIS que la dernière lecture de l'outil (`vuLe`) il REMPLACE code, limite et point, sinon il ne comble que le vide.
// « Pas su » ≠ « rien » : des e-mails pas lus (`null`) ⇒ rien relié, `passu: true`.
// ═══════════════════════════════════════════════════════════════════════════

import { rangStatut, statutTexte } from './importAchatsCsv.js';

export const SELECT_EMAIL_ACHAT = 'id,tx:data->>transaction,at:data->>receivedAt';
export const SELECT_EMAIL_REMB = 'id,tx:data->>transaction,montant:data->>montant,at:data->>receivedAt';
export const SELECT_EMAIL_TRACK = 'id,suivi:data->>suivi,code:data->>code,limite:data->>limite,status:data->>status,lieu:data->>lieu,carrier:data->>carrier,emailAt:data->>emailAt,at:data->>receivedAt,arriveLe:data->>arriveLe,retireLe:data->>retireLe,sens:data->>sens';

const TX = (v) => { const t = String(v == null ? '' : v).trim(); return /^\d{5,20}$/.test(t) ? t : ''; };
const SUIVI = (v) => { const t = String(v == null ? '' : v).replace(/\s+/g, '').toUpperCase(); return /^[A-Z0-9-]{6,40}$/.test(t) ? t : ''; };
const CODE = (v) => { const t = String(v == null ? '' : v).replace(/\s+/g, '').toUpperCase(); return /^[A-Z0-9]{3,24}$/.test(t) ? t : ''; };
const ms = (v) => { const t = Date.parse(String(v || '')); return Number.isFinite(t) ? t : 0; };
const TRANSP = { mondialrelay: 'Mondial Relay', chronopost: 'Chronopost', shop2shop: 'Chronopost Shop2Shop', colissimo: 'Colissimo', dpd: 'DPD', vinted: 'Vinted Go', relaiscolis: 'Relais Colis', inpost: 'InPost', ups: 'UPS', gls: 'GLS' };

// Les trois familles lues (projetées) ⇒ une forme propre ; une famille pas lue ⇒ null (pas su).
export function emailsPropres({ achats, rembs, tracks } = {}) {
  if (!Array.isArray(achats) || !Array.isArray(rembs) || !Array.isArray(tracks)) return null;
  return {
    achats: achats.map((e) => ({ id: String(e && e.id || ''), tx: TX(e && e.tx), at: ms(e && e.at) })).filter((e) => e.id && e.tx),
    rembs: rembs.map((e) => ({ id: String(e && e.id || ''), tx: TX(e && e.tx), montant: Number(e && e.montant), at: ms(e && e.at) })).filter((e) => e.id && e.tx),
    tracks: tracks.map((e) => ({ id: String(e && e.id || ''), suivi: SUIVI(e && e.suivi), code: CODE(e && e.code), limite: /^\d{4}-\d{2}-\d{2}$/.test(String(e && e.limite || '')) ? String(e.limite) : '',
      status: String(e && e.status || ''), lieu: String(e && e.lieu || '').slice(0, 200), carrier: String(e && e.carrier || ''), at: ms(e && e.emailAt) || ms(e && e.at),
      arrive: ms(e && e.arriveLe), retire: ms(e && e.retireLe), sortant: String(e && e.sens || '') === 'sortant' })).filter((e) => e.id && (e.suivi || e.code)),
  };
}

const iso = (t) => (t ? new Date(t).toISOString() : '');
// Pose une étape si elle AVANCE l'achat (jamais en arrière).
function avancer(r, rang, phrase) { if (rangStatut(statutTexte(r)) < rang) { r.formulation = phrase; return true; } return false; }

// recs : { [cle]: rec } (achats Kops / VTools, déjà revérifiés) · emails : `emailsPropres(...)` ou null.
// Rend { recs, relies, liens, ambigus: [{ id, raison }], passu }. Seuls les achats `via` (lus sur un outil) sont complétés.
export function relierEmailsTiers(recs, emails, { seulementVia = true } = {}) {
  if (!recs || typeof recs !== 'object') return { recs, relies: 0, liens: 0, ambigus: [], passu: true };
  if (!emails) return { recs, relies: 0, liens: 0, ambigus: [], passu: true };
  const out = {}; for (const [k, r] of Object.entries(recs)) out[k] = r && typeof r === 'object' ? { ...r } : r;
  const cibles = Object.entries(out).filter(([, r]) => r && (!seulementVia || r.via));
  const idx = { tx: new Map(), suivi: new Map(), code: new Map() };
  const poser = (m, v, k) => { if (!v) return; if (!m.has(v)) m.set(v, new Set()); m.get(v).add(k); };
  for (const [k, r] of cibles) { poser(idx.tx, TX(r.tx), k); poser(idx.suivi, SUIVI(r.suivi), k); poser(idx.code, CODE(r.codeRetrait), k); }
  const ambigus = []; const reliesK = new Set(); let liens = 0;
  const un = (m, v) => { const s = v ? m.get(v) : null; return !s ? '' : s.size === 1 ? [...s][0] : null; };   // '' rien · null deux · clé
  const lier = (k, id) => { const r = out[k]; r.emails = [...new Set([...(r.emails || []), id])].slice(0, 12); reliesK.add(k); liens++; };
  // 1. Le reçu de Vinted : son n° de transaction.
  for (const e of emails.achats) {
    const k = un(idx.tx, e.tx); if (k === '') continue;
    if (k === null) { ambigus.push({ id: e.id, raison: 'transaction-deux-achats' }); continue; }
    lier(k, e.id); const r = out[k];
    r.recuVinted = e.id;
    if (!r.commandee && e.at) { r.commandee = iso(e.at); r.commandeeDe = 'email'; }
  }
  // 2. Le remboursement : son n° de transaction ⇒ « annulée · remboursée » (rang 5), le montant rendu.
  for (const e of emails.rembs) {
    const k = un(idx.tx, e.tx); if (k === '') continue;
    if (k === null) { ambigus.push({ id: e.id, raison: 'transaction-deux-achats' }); continue; }
    lier(k, e.id); const r = out[k];
    if (avancer(r, 5, 'Commande annulée')) r.etatEmail = 'rembourse';
    r.rembourse = true;
    if (Number.isFinite(e.montant) && e.montant >= 0) r.rembourseC = Math.round(e.montant * 100);
    if (e.at) r.rembourseLe = iso(e.at);
  }
  // 3. Le colis : son n° de suivi, sinon son code de retrait — les deux, s'ils sont lus, désignent le MÊME achat.
  for (const e of emails.tracks) {
    const ks = un(idx.suivi, e.suivi), kc = un(idx.code, e.code);
    if (ks === '' && kc === '') continue;
    if (e.sortant) { ambigus.push({ id: e.id, raison: 'vente' }); continue; }
    if (ks === null || kc === null || (ks && kc && ks !== kc)) { ambigus.push({ id: e.id, raison: ks && kc && ks !== kc ? 'suivi-code-deux-achats' : 'identite-deux-achats' }); continue; }
    const k = ks || kc;
    lier(k, e.id); const r = out[k];
    const frais = e.at && e.at > ms(r.vuLe);
    if (e.suivi && !r.suivi) r.suivi = e.suivi;
    if (e.carrier && !r.transporteur && TRANSP[e.carrier]) r.transporteur = TRANSP[e.carrier];
    if (e.status === 'available') {
      if (e.code && (frais || !r.codeRetrait)) r.codeRetrait = e.code;
      if (e.limite && (frais || !r.limite)) r.limite = e.limite;
      if (e.lieu && (frais || !r.point)) { r.point = e.lieu; delete r.adressePoint; }
      if (!r.disponible) r.disponible = iso(e.arrive || e.at);
      avancer(r, 3, 'Colis disponible au point relais');
    } else if (e.status === 'delivered') {
      if (!r.livree) r.livree = iso(e.retire || e.at);
      avancer(r, 4, 'Commande livrée');
    } else if (e.status === 'transit') {
      if (!r.expediee && e.at) r.expediee = iso(e.at);
      avancer(r, 2, 'Commande expédiée');
    }
  }
  return { recs: out, relies: reliesK.size, liens, ambigus, passu: false };
}
