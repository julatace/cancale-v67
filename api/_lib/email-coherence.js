// ═══════════════════════════════════════════════════════════════════════════
// LA VÉRIFICATION DE COHÉRENCE DES E-MAILS (22 déc. 2026, lot emails-ia)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : « l'IA doit dire s'il y a un problème de cohérence entre des informations ».
// D'abord par RÈGLES déterministes (ce fichier, pur) : ce que l'e-mail dit est comparé à ce que VRM sait déjà.
//   code         un code de retrait DIFFÉRENT pour le même colis (même ligne, même n°) ;
//   lieu         le point de l'e-mail ≠ celui que le transporteur affiche (codes postaux différents) ;
//   limite-tr    la date limite de l'e-mail ≠ celle du transporteur (une date SÛRE chez lui) ;
//   montant      un montant versé différent de celui déjà lu pour la MÊME transaction ;
//   suivi-2      un n° de suivi rattaché à DEUX ventes (deux bordereaux, deux transactions) ;
//   annulee      un e-mail de livraison pour une vente ANNULÉE ;
//   passee       une date limite déjà passée à l'arrivée de l'e-mail.
// Chaque incohérence = UNE alerte courte, au vendeur de l'e-mail (l'adresse de réception l'a décidé), avec les deux
// valeurs, leurs sources et un geste. RIEN N'EST CORRIGÉ EN SILENCE : la valeur la plus fraîche d'une source sûre est
// PROPOSÉE (`propose`), jamais imposée quand l'identité est en jeu (deux ventes pour un n° : aucune n'est proposée).
// Dite UNE fois (§2.10, pas de carte de reproche récurrente) : sa clé (`cle`) entre dans la liste du vendeur
// (`email_incoherences`) une seule fois ; son choix (« Garder 7730 ») est SON toucher, rangé sur l'entrée.
// L'IA n'est pas utilisée ici : chaque cas a un nom et une phrase fixes (5 langues dans l'app, `inc.*` de src/i18n).
// ═══════════════════════════════════════════════════════════════════════════
import { empreinte } from './empreinte.js';
import { normaliserCode } from './forme-code-retrait.js';

export const ID_INCOHERENCES = 'email_incoherences';
export const INCOHERENCES_MAX = 100;
export const SORTES_INCOHERENCE = Object.freeze(['code', 'lieu', 'limite-tr', 'montant', 'suivi-2', 'annulee', 'passee']);
const cps = (t) => { const o = []; for (const m of String(t || '').matchAll(/(?:^|[^\d])(\d{5})(?!\d)/g)) if (!o.includes(m[1])) o.push(m[1]); return o; };
const jour = (v) => { const s = String(v || ''); const m = /^(\d{4}-\d{2}-\d{2})/.exec(s); if (m) return m[1]; const t = Date.parse(s); return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null; };
const montantNb = (v) => { const n = Number(String(v == null ? '' : v).replace(/\s|€|eur/gi, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null; };
const val = (valeur, source, at) => ({ valeur: String(valeur == null ? '' : valeur).slice(0, 200), source, ...(at ? { at } : {}) });
const fait = (sorte, ident, avant, apres, extra = {}) => ({ cle: empreinte(`inc|${sorte}|${ident}|${avant ? avant.valeur : ''}|${apres ? apres.valeur : ''}`), sorte, avant, apres, ...extra });

// Le code d'un même colis : l'ancien (ligne déjà rangée, lu dans un e-mail) et celui de CET e-mail, tous deux lus par les
// RÈGLES. Le plus frais (date de l'e-mail) est proposé ; sans date des deux côtés, aucun n'est proposé.
export function incoherenceCode({ ligne, suivi, avant, avantAt, nouveau, nouveauAt }) {
  const a = normaliserCode(avant), b = normaliserCode(nouveau);
  if (!a || !b || a === b) return null;
  const ta = Date.parse(avantAt || ''), tb = Date.parse(nouveauAt || '');
  const propose = Number.isFinite(ta) && Number.isFinite(tb) ? (tb >= ta ? 'apres' : 'avant') : null;
  return fait('code', ligne || suivi || '', val(a, 'email', avantAt), val(b, 'email', nouveauAt), { ligne: ligne || '', suivi: suivi || '', propose });
}
// Le lieu de l'e-mail contre le point que le transporteur affiche : codes postaux comparés (jamais un nom deviné). Le
// transporteur (son site, lu après l'e-mail) est la source sûre la plus fraîche ⇒ proposé.
export function incoherenceLieu({ ligne, suivi, lieuEmail, transp }) {
  if (!transp || !lieuEmail) return null;
  const ce = cps(lieuEmail), ct = [transp.lieuCp].filter((x) => /^\d{5}$/.test(String(x || '')));
  if (!ce.length || !ct.length || ce.includes(ct[0])) return null;
  const tlieu = [transp.lieuNom, transp.lieuRue, [transp.lieuCp, transp.lieuVille].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  return fait('lieu', suivi || ligne, val(lieuEmail, 'email'), val(tlieu || transp.lieuCp, 'transporteur', transp.etatAt || null), { ligne: ligne || '', suivi: suivi || '', propose: 'apres' });
}
export function incoherenceLimiteTransporteur({ ligne, suivi, limiteEmail, transp }) {
  if (!transp || !limiteEmail || !(transp.limiteSure === true || transp.limiteSure === 'true')) return null;
  const a = jour(limiteEmail), b = jour(transp.limite);
  if (!a || !b || a === b) return null;
  return fait('limite-tr', suivi || ligne, val(a, 'email'), val(b, 'transporteur', transp.limiteAt || null), { ligne: ligne || '', suivi: suivi || '', propose: 'apres' });
}
// Le montant versé pour UNE transaction : déjà lu (ligne d'avant, même identité) contre celui de cet e-mail.
export function incoherenceMontant({ transaction, avant, avantAt, nouveau, nouveauAt }) {
  const a = montantNb(avant), b = montantNb(nouveau);
  if (!transaction || a == null || b == null || a === b) return null;
  return fait('montant', transaction, val(avant, 'email', avantAt), val(nouveau, 'email', nouveauAt), { transaction: String(transaction), propose: null });
}
// Un n° de suivi porté par deux ventes : l'identité est en jeu, AUCUNE n'est proposée (SON toucher seul).
export function incoherenceSuiviDeuxVentes({ suivi, transactions }) {
  const tx = [...new Set((transactions || []).map((x) => String(x || '')).filter((x) => /^\d{3,20}$/.test(x)))].sort();
  if (!suivi || tx.length < 2) return null;
  return fait('suivi-2', suivi, val(tx[0], 'bordereau'), val(tx[1], 'bordereau'), { suivi, propose: null, transactions: tx.slice(0, 5) });
}
// Un e-mail de livraison (en route, arrivé, livré) pour une vente que Vinted a annulée (ligne `vente_annulee_email_{tx}`).
export function incoherenceVenteAnnulee({ transaction, statut, annuleeLe, emailAt }) {
  if (!transaction || !annuleeLe || !['transit', 'available', 'delivered'].includes(String(statut || ''))) return null;
  return fait('annulee', transaction, val('annulée', 'vinted', annuleeLe), val(statut, 'email', emailAt || null), { transaction: String(transaction), propose: null });
}
// Une date limite déjà passée quand l'e-mail arrive (comparée au JOUR de réception, heure de Paris).
export function incoherenceLimitePassee({ ligne, suivi, limite, recuLe }) {
  const l = jour(limite), r = recuLe ? new Date(Date.parse(recuLe)).toLocaleDateString('fr-CA', { timeZone: 'Europe/Paris' }) : null;
  if (!l || !r || !(l < r)) return null;
  return fait('passee', suivi || ligne, val(l, 'email'), val(r, 'reception'), { ligne: ligne || '', suivi: suivi || '', propose: null });
}

// La phrase en français (notification, journal) — l'app la refait dans la langue du vendeur avec `inc.<sorte>`.
export function phraseIncoherence(x) {
  const a = x && x.avant ? x.avant.valeur : '', b = x && x.apres ? x.apres.valeur : '';
  switch (x && x.sorte) {
    case 'code': return { titre: 'Code de retrait changé', texte: `Le code de retrait a changé : ${a} → ${b}. Lequel est bon ?` };
    case 'lieu': return { titre: 'Point de retrait différent', texte: `L’e-mail dit « ${a} », le transporteur dit « ${b} ». Lequel est bon ?` };
    case 'limite-tr': return { titre: 'Date limite différente', texte: `L’e-mail dit ${a}, le transporteur dit ${b}. Laquelle est bonne ?` };
    case 'montant': return { titre: 'Montant différent', texte: `Deux montants pour la même vente : ${a} et ${b}. Lequel est bon ?` };
    case 'suivi-2': return { titre: 'Un colis pour deux ventes', texte: `Le même n° de suivi est sur deux ventes (${a} et ${b}). Vérifie le bordereau.` };
    case 'annulee': return { titre: 'Livraison d’une vente annulée', texte: 'Un e-mail de livraison est arrivé pour une vente annulée. Vérifie la vente.' };
    case 'passee': return { titre: 'Date limite déjà passée', texte: `La date limite (${a}) est déjà passée. Vérifie le colis.` };
    default: return { titre: 'Incohérence', texte: 'Deux informations ne vont pas ensemble. Vérifie.' };
  }
}

// L'ajout, PUR, à la liste du vendeur : une clé déjà là n'est JAMAIS redite (rend `nouvelles` vide), rien n'est retiré
// sauf au-delà de INCOHERENCES_MAX (les plus anciennes sortent). Rend { data | undefined, nouvelles }.
export function ajouterIncoherences(cur, faits, at = new Date().toISOString()) {
  const liste = Array.isArray(cur && cur.liste) ? cur.liste.slice() : [];
  const vues = new Set(liste.map((x) => x && x.cle));
  const nouvelles = [];
  for (const f of faits || []) {
    if (!f || !f.cle || vues.has(f.cle) || !SORTES_INCOHERENCE.includes(f.sorte)) continue;
    vues.add(f.cle);
    const e = { ...f, at, choix: null };
    nouvelles.push(e); liste.unshift(e);
  }
  if (!nouvelles.length) return { data: undefined, nouvelles };
  return { data: { ...(cur || {}), liste: liste.slice(0, INCOHERENCES_MAX) }, nouvelles };
}
// SON choix (« Garder 7730 ») : rangé sur l'entrée, rien d'autre ne change. `choix` ∈ avant | apres | vu.
export function choisirIncoherence(cur, cle, choix, at = new Date().toISOString()) {
  if (!['avant', 'apres', 'vu'].includes(choix)) return { data: undefined, entree: null };
  const liste = Array.isArray(cur && cur.liste) ? cur.liste.slice() : [];
  const i = liste.findIndex((x) => x && x.cle === cle);
  if (i < 0) return { data: undefined, entree: null };
  if (liste[i].sorte === 'suivi-2' && choix !== 'vu') return { data: undefined, entree: null };   // l'identité : jamais choisie ici
  liste[i] = { ...liste[i], choix, choisiLe: at };
  return { data: { ...(cur || {}), liste }, entree: liste[i] };
}
