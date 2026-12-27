// ══════════════════════════════════════════════════════════════════════════════
//  LES CONSEILS DU ROBOT QUI GUIDE — CATALOGUE, RYTHME ET MÉMOIRE (19 déc. 2026, app-intelligente)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (19 déc.) : « avec les conseils du robot : “tu peux connecter ton compte Leboncoin si tu en as envie”, “bravo,
//  je vois que tu as 4 comptes Vinted connectés”, “bravo, je vois que tu as un compte professionnel”, “je vois que tu es
//  sur Kops, j'importe tes données, tu les retrouveras à tel endroit”… un accompagnement pour les utilisateurs perdus ».
//  Et pour ce qui ne va pas (Part C) : « il faut pas que ce soit du spamming, et il faut que ça soit expliqué ».
//  PUR (aucun React, aucun stockage, aucune date implicite) : scripts/audit-robot-conseils.cjs l'exécute et le mute.
//
//  UN MESSAGE = { id, sorte, ecrans, evenement, vars, geste, preuve }
//    sorte     : 'anomalie' (ce qui ne va pas) · 'explique' (je vois X, voici où) · 'bravo' (un palier) · 'suggere' (facultatif)
//                · 'astuce' (adaptée à SON usage) ;
//    evenement : l'empreinte PROUVÉE de ce qu'il dit (« 4 comptes », « colis 123,456 », « compte 77:1734… ») — un message est
//                dit UNE fois par événement ;
//    textes    : `rg.<id>.t0` (titre), `rg.<id>.t1` (≤ 8 mots), `rg.<id>.p` (« Pourquoi je te dis ça »), `rg.<id>.g` (LE geste).
//  LE RYTHME (§2.10 « pratique, pas chiant ») — `choisir` :
//    · UN message à la fois, au moment CALME (`calme`, jugé par le composant : rien d'ouvert, rien d'affiché, rien de tapé) ;
//    · jamais la nuit (22 h – 8 h, heure de Paris) ;
//    · sur un écran où il sert (`ecrans`) ;
//    · une anomalie attend sa GRÂCE (vue depuis `grace` ms : un onglet fermé une minute ne compte pas) ;
//    · dit une fois par événement ; « Plus tard » ⇒ pas avant 7 jours ; « Non merci » ⇒ plus jamais (ce message) ;
//      « Ignorer » (anomalie) ⇒ cet événement plus jamais ;
//    · au plus 1 conseil (hors anomalie) par jour, 2 anomalies par jour ;
//    · il APPREND : un message refusé deux fois dans sa sorte rend la sorte plus rare (`sortesFreinees`) ; une astuce ne
//      parle que d'un écran JAMAIS ouvert ; un écran souvent ouvert passe ses conseils devant.
//  LA MÉMOIRE (`vrm_robot_guide`, synchronisée par la ligne `main` : SYNC_KEYS, d'un appareil à l'autre) :
//    { v: 1, coupe, m: { id: { ev, etat: 'dit'|'plustard'|'non'|'fait'|'ignore', at } }, ign: { 'id|ev': at },
//      vu: { 'id|ev': premièreFoisVu }, jour: { j, n, na }, u: { f: { ecran: n }, filtres: { ecran: { val, n } } } }
// ══════════════════════════════════════════════════════════════════════════════
import { jourParis } from '../dateParis.js';
import { anomaliesDe } from './anomalies.js';
import { raisonTaire, noterSujet } from './parole.js';

export const LIGNE_GUIDE = 'vrm_robot_guide';
export const PLUS_TARD_MS = 7 * 86400e3;
export const PLAFOND_JOUR = 1;            // conseils (hors anomalies) par jour
// (les anomalies : le plafond commun à toutes ses voix, src/robot/parole.js PAROLES_JOUR — 2 par jour)
export const NUIT = Object.freeze({ debut: 22, fin: 8 });
export const SORTES = Object.freeze(['anomalie', 'explique', 'bravo', 'suggere', 'astuce']);
const RANG = { anomalie: 0, explique: 1, bravo: 2, suggere: 3, astuce: 4 };
const MAX_VU = 80, MAX_M = 60;

// L'heure de Paris (0–23) d'un instant — la règle européenne de l'heure d'été (dernier dimanche de mars 1 h UTC → dernier
// dimanche d'octobre 1 h UTC, la même que src/dateParis.js), jamais l'heure ni la langue de l'appareil.
const dernierDimanche = (an, mois) => { const d = new Date(Date.UTC(an, mois + 1, 0)); return Date.UTC(an, mois, d.getUTCDate() - d.getUTCDay(), 1); };
export function heureParis(ms) {
  const t = Number(ms);
  if (!Number.isFinite(t)) return 12;
  const an = new Date(t).getUTCFullYear();
  const ete = t >= dernierDimanche(an, 2) && t < dernierDimanche(an, 9);
  return new Date(t + (ete ? 2 : 1) * 3600e3).getUTCHours();
}
export const estNuit = (ms) => { const h = heureParis(ms); return h >= NUIT.debut || h < NUIT.fin; };

// ⚠️ (26 déc., <robot-parle-vrai>, src/robot/parole.js) CE QU'IL DIT DE LUI-MÊME : une anomalie qui demande un geste, ou — la
//    PREMIÈRE SEMAINE seulement — où trouver ce qui vient d'être relié (`utile: 'evenement'`). Les félicitations (« 9 comptes Vinted
//    reliés »), les invitations et les astuces n'apprennent rien et ne demandent rien : elles restent dans « Demander au robot ».
//    « Tu n'as jamais ouvert Republier / Favoris » était FAUX (ces écrans vivent aussi dans Annonces, le site et l'extension : une
//    ouverture non comptée ne prouve rien) : la phrase dit ce que ça fait, plus ce qu'il n'aurait pas fait.
const neuf = (p) => p.anciennete === 'semaine1';
// ── LE CATALOGUE ─────────────────────────────────────────────────────────────────────────────────────────────────────
//   juger(profil) → null (silence) · { evenement, vars?, geste? }. Chaque règle ne lit que des signaux LUS (src/robot/profil.js).
export const CATALOGUE = Object.freeze([
  // ── je vois… voici où (explique) ──
  { id: 'kops', sorte: 'explique', ecrans: ['journee', 'achats'],
    juger: (p) => (p.outils.kops === true ? { evenement: 'kops', geste: { tab: 'achats' }, utile: neuf(p) ? 'evenement' : '' } : null) },
  { id: 'vtools', sorte: 'explique', ecrans: ['journee', 'achats'],
    juger: (p) => (p.outils.vtools === true ? { evenement: 'vtools', geste: { tab: 'achats' }, utile: neuf(p) ? 'evenement' : '' } : null) },
  { id: 'pro', sorte: 'explique', ecrans: ['journee', 'compta', 'ventes'],
    juger: (p) => (p.pro === true ? { evenement: 'pro', vars: { compte: p.comptesPro[0] || '' }, geste: { tab: 'invoices' }, utile: '' } : null) },   // (27 déc., « c'est une fois ») la feuille le dit déjà : ici, seulement quand on demande au robot
  { id: 'orion', sorte: 'bravo', ecrans: ['journee', 'annonces'],
    juger: (p) => (p.telephone && p.orion === true ? { evenement: 'orion' } : null) },
  // ── les paliers (bravo) ──
  { id: 'vinted-n', sorte: 'bravo', ecrans: ['journee', 'annonces', 'ventes'],
    juger: (p) => (Number.isInteger(p.nVinted) && p.nVinted >= 2 ? { evenement: 'n' + p.nVinted, vars: { n: p.nVinted }, geste: { tab: 'vintedaccounts' } } : null) },
  { id: 'vinted-1', sorte: 'bravo', ecrans: ['journee', 'annonces'],
    juger: (p) => (p.nVinted === 1 && p.anciennete === 'semaine1' ? { evenement: 'un', geste: { tab: 'annonces' }, utile: 'evenement' } : null) },
  { id: 'sites-n', sorte: 'bravo', ecrans: ['journee'],
    juger: (p) => (Number.isInteger(p.nSites) && p.nSites >= 2 ? { evenement: 's' + p.nSites, vars: { n: p.nSites }, geste: { tab: 'messites' } } : null) },
  // ── facultatif (suggere) : un site qu'il n'a PAS choisi dans « Où vends-tu ? » (ceux qu'il a choisis, la carte de
  //    Mes sites les dit déjà, src/mesSites/regle.js `entreeAMontrer`) ; jamais au tout premier jour (le parcours parle) ──
  ...['leboncoin', 'vestiaire', 'ebay'].map((s) => ({ id: 'relier-' + s, sorte: 'suggere', ecrans: ['journee', 'annonces'],
    juger: (p) => (p.nVinted >= 1 && p.autres[s] === false && p.anciennete === 'habitue' && !(p.fermes || []).includes(s) && !(p.plateformes || []).includes(s)
      ? { evenement: s, geste: { tab: 'messites' } } : null) })),
  // ── adapté à lui (astuce) : particulier ou pro, et ce qu'il n'a JAMAIS ouvert ──
  { id: 'particulier', sorte: 'astuce', ecrans: ['journee', 'compta'],
    juger: (p) => (p.pro === false && p.anciennete === 'habitue' && !(p.usage.compta > 0) ? { evenement: 'dac7', geste: { tab: 'compta' } } : null) },
  { id: 'republier', sorte: 'astuce', ecrans: ['annonces', 'journee'],
    juger: (p) => (p.nVinted >= 1 && p.anciennete === 'habitue' && !p.telephone && p.ext === 'ok' && !(p.usage.republier > 0) ? { evenement: 'jamais', geste: { tab: 'republier' } } : null) },
  { id: 'favoris', sorte: 'astuce', ecrans: ['annonces', 'messages', 'journee'],
    juger: (p) => (p.nVinted >= 1 && p.anciennete === 'habitue' && !p.telephone && p.ext === 'ok' && !(p.usage.favoris > 0) ? { evenement: 'jamais', geste: { tab: 'favoris' } } : null) },
]);
export const IDS_CATALOGUE = Object.freeze(CATALOGUE.map((r) => r.id));

// ── LA MÉMOIRE ───────────────────────────────────────────────────────────────────────────────────────────────────────
const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
export function normaliserGuide(m) {
  const x = obj(m);
  const u = obj(x.u);
  return { v: 1, coupe: x.coupe === true, m: obj(x.m), ign: obj(x.ign), vu: obj(x.vu), jour: obj(x.jour), u: { f: obj(u.f), filtres: obj(u.filtres) } };
}
const borne = (o, max) => Object.fromEntries(Object.entries(o).sort((a, b) => (Number(b[1] && b[1].at || b[1]) || 0) - (Number(a[1] && a[1].at || a[1]) || 0)).slice(0, max));
// Sa réponse à un message : 'dit' (montré) · 'plustard' · 'non' · 'fait' (geste touché) · 'ignore' (anomalie : cet événement).
export function repondre(m0, msg, etat, maintenant) {
  const m = normaliserGuide(m0);
  if (!msg || !msg.id) return m;
  const cle = msg.id + '|' + msg.evenement;
  if (etat === 'ignore') m.ign = borne({ ...m.ign, [cle]: maintenant }, MAX_VU);
  // `ids` : les identités déjà dites par CE message (un colis de plus ou de moins dans la liste ne redit pas les autres).
  const avantIds = obj(m.m[msg.id]).ids;
  const ids = Array.isArray(msg.ids) ? [...new Set([...(Array.isArray(avantIds) ? avantIds : []), ...msg.ids.map(String)])].slice(-60) : null;
  m.m = borne({ ...m.m, [msg.id]: { ev: String(msg.evenement), etat, at: maintenant, s: msg.sorte, ...(ids ? { ids } : {}) } }, MAX_M);
  if (etat === 'dit') {
    const j = jourParis(maintenant);
    const jr = m.jour.j === j ? m.jour : { j, n: 0, na: 0 };
    m.jour = msg.sorte === 'anomalie' ? { ...jr, na: (jr.na || 0) + 1 } : { ...jr, n: (jr.n || 0) + 1 };
    return noterSujet(m, msg.id, maintenant);
  }
  return m;
}
// Vu pour la première fois (la grâce d'une anomalie part de là).
export function noterVu(m0, msgs, maintenant) {
  const m = normaliserGuide(m0);
  let change = false;
  const vu = { ...m.vu };
  for (const x of msgs || []) { const k = x.id + '|' + x.evenement; if (!vu[k]) { vu[k] = maintenant; change = true; } }
  return change ? { ...m, vu: borne(vu, MAX_VU) } : m;
}
// CE QU'IL UTILISE (l'apprentissage) : chaque écran ouvert, chaque filtre posé.
export function noterEcran(m0, ecran) {
  const m = normaliserGuide(m0);
  if (!/^[a-z_]{2,30}$/.test(String(ecran || ''))) return m;
  const f = { ...m.u.f, [ecran]: Math.min(9999, (Number(m.u.f[ecran]) || 0) + 1) };
  return { ...m, u: { ...m.u, f: borne(f, 60) } };
}
export function retenirFiltre(m0, ecran, val, maintenant = 0) {
  const m = normaliserGuide(m0);
  if (!/^[a-z_]{2,30}$/.test(String(ecran || '')) || !/^[\w:.-]{1,40}$/.test(String(val || ''))) return m;
  const a = obj(m.u.filtres[ecran]);
  const n = a.val === val ? Math.min(99, (Number(a.n) || 0) + 1) : 1;
  return { ...m, u: { ...m.u, filtres: borne({ ...m.u.filtres, [ecran]: { val: String(val), n, at: maintenant } }, 30) } };
}
// Le filtre HABITUEL d'un écran : posé 3 fois de suite ⇒ l'écran s'ouvre dessus. Sinon null (l'écran garde son défaut).
export const FILTRE_HABITUEL_N = 3;
export function filtreHabituel(m0, ecran) {
  const a = obj(normaliserGuide(m0).u.filtres[ecran]);
  return a.val && Number(a.n) >= FILTRE_HABITUEL_N ? String(a.val) : null;
}
// Une sorte refusée deux fois (« Non merci ») se fait plus rare : elle ne parle plus que sur Ma journée.
export function sortesFreinees(m0) {
  const n = {};
  for (const x of Object.values(normaliserGuide(m0).m)) if (x && x.etat === 'non' && x.s) n[x.s] = (n[x.s] || 0) + 1;
  return new Set(Object.entries(n).filter(([s, k]) => s !== 'anomalie' && k >= 2).map(([s]) => s));
}

// ── LES CANDIDATS (catalogue + anomalies), puis LE CHOIX ─────────────────────────────────────────────────────────────
export function candidats({ profil, anomaliesEntree = null, maintenant = Date.now() } = {}) {
  const out = [];
  if (profil) for (const r of CATALOGUE) {
    let j = null; try { j = r.juger(profil); } catch (_) { j = null; }
    if (j && j.evenement) out.push({ id: r.id, sorte: r.sorte, ecrans: r.ecrans, evenement: String(j.evenement), vars: j.vars || {}, geste: j.geste || null, grace: 0, utile: j.utile || '' });
  }
  if (anomaliesEntree) for (const a of anomaliesDe(anomaliesEntree, maintenant)) out.push(a);
  return out;
}

// Pourquoi un message se tait (pour l'audit et Réglages → Robot). null = il peut parler.
export function raisonSilence(msg, { memoire, ecran, maintenant, calme = true } = {}) {
  const m = normaliserGuide(memoire);
  if (m.coupe && msg.sorte !== 'anomalie') return 'coupe';
  if (!calme) return 'pas-calme';
  if (estNuit(maintenant)) return 'nuit';
  if (Array.isArray(msg.ecrans) && !msg.ecrans.includes(ecran)) return 'ecran';
  if (sortesFreinees(m).has(msg.sorte) && ecran !== 'journee') return 'freine';
  const cle = msg.id + '|' + msg.evenement;
  if (m.ign[cle]) return 'ignore';
  const r = m.m[msg.id];
  if (r && r.etat === 'non') return 'non';
  if (r && String(r.ev) === String(msg.evenement)) {
    // (23 déc., « une fois, pas tout le temps ») « Plus tard » ne revient jamais pour CET événement (avant : 7 jours).
    if (r.etat === 'plustard') return 'plustard';
    else return 'deja-dit';
  }
  if (Array.isArray(msg.ids) && msg.ids.length && r && Array.isArray(r.ids) && msg.ids.every((x) => r.ids.includes(String(x)))) return 'deja-dit';
  if (msg.grace > 0) { const vu = Number(m.vu[cle]); if (!Number.isFinite(vu) || maintenant - vu < msg.grace) return 'grace'; }
  const j = jourParis(maintenant);
  const jr = m.jour.j === j ? m.jour : { n: 0, na: 0 };
  if (msg.sorte !== 'anomalie' && (jr.n || 0) >= PLAFOND_JOUR) return 'plafond';
  // LA PORTE (src/robot/parole.js) : utile, frais, pas déjà dit par une autre voix aujourd'hui, deux messages par jour au plus.
  return raisonTaire(msg, { memoire: m, maintenant });
}
// LE message à dire maintenant (un seul), ou null.
export function choisir({ candidats: cs, memoire, ecran, maintenant = Date.now(), calme = true } = {}) {
  const m = normaliserGuide(memoire);
  const usage = m.u.f;
  const possibles = (cs || []).filter((x) => !raisonSilence(x, { memoire: m, ecran, maintenant, calme }));
  if (!possibles.length) return null;
  // Ce qui ne va pas d'abord, puis « je vois », les paliers, le facultatif, les astuces ; à sorte égale, le message dont un
  // écran est le plus ouvert (ce qu'il utilise passe devant), puis l'ordre du catalogue.
  const poids = (x) => Math.max(0, ...(x.ecrans || []).map((e) => Number(usage[e]) || 0));
  const ordre = (x) => { const i = IDS_CATALOGUE.indexOf(x.id); return i < 0 ? 0 : i; };
  return [...possibles].sort((a, b) => RANG[a.sorte] - RANG[b.sorte] || poids(b) - poids(a) || ordre(a) - ordre(b))[0];
}

// Réglages → Robot : chaque message du catalogue et ce qu'il est devenu.
export function etatsCatalogue(memoire) {
  const m = normaliserGuide(memoire);
  return CATALOGUE.map((r) => ({ id: r.id, sorte: r.sorte, etat: (m.m[r.id] && m.m[r.id].etat) || 'jamais' }));
}
export const remettreAZero = (memoire) => ({ ...normaliserGuide(null), coupe: normaliserGuide(memoire).coupe, u: normaliserGuide(memoire).u });
