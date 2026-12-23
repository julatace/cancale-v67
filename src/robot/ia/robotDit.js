// ══════════════════════════════════════════════════════════════════════════════
//  LE ROBOT, VISAGE DE L'IA — LE JOURNAL DE L'IA ET `robotDit` (22 déc. 2026, robot-ia)
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (22 déc.) : « le robot maintenant devient l'IA, l'IA du site ». Tout ce que l'IA de VRM fait (réponses aux
//  acheteurs, négociation par paliers, offres aux favoris, relances, annonce préparée depuis les photos, prix de départ,
//  blocage qui revient à lui) est DIT par le robot, au même endroit (« Demander au robot » → « Ce que j'ai fait ») et dans
//  le même style (une phrase courte, le robot à gauche).
//
//  L'INTERFACE UNIQUE (appelée par les branches IA : réponses, annonce complète, pack IA) :
//
//    import { robotDit } from '../robot/ia/robotDit.js';
//    robotDit({ type: 'negociation', texte: 'Je négocie sur ta veste : 54 €, mon minimum', conversation: '123', article: 'vinted:456', gravite: 'info' });
//
//    type        un des TYPES_IA (liste FERMÉE) — inconnu ⇒ refusé (rend null, rien n'est écrit) ;
//    texte       la phrase DÉJÀ traduite par l'appelant (tr()), 140 signes au plus, sans balise ; vide ⇒ refusé ;
//    conversation, article   identités facultatives (jamais un pseudo, jamais un titre) : 64 signes au plus ;
//    gravite     'info' (le journal seul) · 'geste' (le journal + une notification signée du robot) ·
//                'blocage' (il faut Julien : le journal + la notification, qui reste jusqu'à son toucher).
//    → l'entrée écrite { id, type, texte, conversation, article, gravite, at, x } ; null si refusée.
//
//  Le même fait (type + conversation + article + texte) dans les 10 minutes ne fait pas une 2e ligne : il compte (×n) et
//  ne renotifie pas. 40 entrées au plus, 7 jours de vie. Le journal vit sur CET appareil, rangé par compte VRM
//  (`vrm_robot_ia_journal:{uid}`) : un autre compte connecté ne le lit jamais ; sans compte connu, en mémoire seulement.
//  Rien ne part à un serveur. PUR à part le stockage passé par `brancherJournal` (scripts/audit-robot-ia.cjs l'exécute).
// ══════════════════════════════════════════════════════════════════════════════

export const TYPES_IA = Object.freeze(['reponse', 'negociation', 'offre-favoris', 'relance', 'annonce', 'prix', 'blocage', 'conseil']);
export const GRAVITES_IA = Object.freeze(['info', 'geste', 'blocage']);
export const JOURNAL_MAX = 40;
export const JOURNAL_VIE_MS = 7 * 86400e3;
export const FUSION_MS = 10 * 60e3;
export const TEXTE_MAX = 140;
const ID_MAX = 64;

const propre = (s, max) => String(s == null ? '' : s).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const ident = (s) => { const t = propre(s, ID_MAX); return /^[\w:.\-|]+$/.test(t) ? t : ''; };

// Une entrée valide, ou null (type hors liste, texte vide).
export function normaliserFait(evt, maintenant) {
  if (!evt || typeof evt !== 'object') return null;
  const type = String(evt.type || '');
  if (!TYPES_IA.includes(type)) return null;
  const texte = propre(evt.texte, TEXTE_MAX);
  if (!texte) return null;
  const gravite = GRAVITES_IA.includes(evt.gravite) ? evt.gravite : type === 'blocage' ? 'blocage' : 'info';
  return { type, texte, conversation: ident(evt.conversation), article: ident(evt.article), gravite, at: Number(maintenant) || 0, x: 1 };
}

// Le journal propre : un tableau d'entrées, les plus récentes d'abord, bornées en nombre et en âge.
export function normaliserJournal(j, maintenant) {
  const t = Number(maintenant) || 0;
  return (Array.isArray(j) ? j : []).filter((e) => e && TYPES_IA.includes(e.type) && typeof e.texte === 'string' && e.texte
    && Number.isFinite(Number(e.at)) && (!t || t - Number(e.at) < JOURNAL_VIE_MS))
    .sort((a, b) => Number(b.at) - Number(a.at)).slice(0, JOURNAL_MAX);
}

const memeFait = (a, b) => a.type === b.type && a.texte === b.texte && a.conversation === b.conversation && a.article === b.article;

// Ajoute un fait. Rend { journal, entree, neuf } — `neuf` faux quand il a fusionné avec le même fait récent (×n).
export function ajouterFait(journal0, evt, maintenant) {
  const f = normaliserFait(evt, maintenant);
  const j = normaliserJournal(journal0, maintenant);
  if (!f) return { journal: j, entree: null, neuf: false };
  const i = j.findIndex((e) => memeFait(e, f) && f.at - Number(e.at) < FUSION_MS);
  if (i >= 0) {
    const e = { ...j[i], at: f.at, x: (Number(j[i].x) || 1) + 1, gravite: f.gravite };
    const suite = [e, ...j.slice(0, i), ...j.slice(i + 1)];
    return { journal: suite, entree: e, neuf: false };
  }
  const e = { id: `${f.at.toString(36)}-${(j.length + 1).toString(36)}`, ...f };
  return { journal: [e, ...j].slice(0, JOURNAL_MAX), entree: e, neuf: true };
}

// La notification signée du robot (l'île du haut, src/natif/ile.js) : le visage du robot à gauche, « Robot VRM » en
// petite ligne. `signature` = tr('rbia.signe') passé par l'appelant (ce module ne traduit rien).
export function signerNotification(n, signature = 'Robot VRM') {
  if (!n || typeof n !== 'object') return null;
  const blocage = n.gravite === 'blocage';
  return { ...n, t0: signature, robot: blocage ? 'souci' : 'bien', signe: 'robot', attendre: true, ...(blocage ? { garder: true } : {}),
    attrs: { ...(n.attrs || {}), 'data-robot-ia': n.type || '', 'data-robot-ia-gravite': n.gravite || 'info' } };
}

// ── LE TENANT DANS LA PAGE ─────────────────────────────────────────────────────────────────────────────────────────
// `brancherJournal({ uid, stockage, notifier, signature })` — posé par la coque (App.jsx, `RobotIAHote`) :
//   uid()       le compte VRM connecté (cloisonnement) ;
//   stockage    { lire(cle) → texte|null, ecrire(cle, texte) } (localStorage) ;
//   notifier(n) montre l'île (src/natif/ile.js `montrerIle`) ;
//   signature() « Robot VRM » traduit.
const ETAT = { memoire: [], abonnes: new Set(), branche: null };
export const cleJournal = (uid) => `vrm_robot_ia_journal:${uid}`;
const uidCourant = () => { try { const u = ETAT.branche && ETAT.branche.uid ? ETAT.branche.uid() : ''; return /^[\w-]{6,64}$/.test(String(u || '')) ? String(u) : ''; } catch (_) { return ''; } };

export function brancherJournal(b) { ETAT.branche = b && typeof b === 'object' ? b : null; ETAT.memoire = []; emettre(); return () => { if (ETAT.branche === b) ETAT.branche = null; }; }

export function lireJournalIA(maintenant = Date.now()) {
  const uid = uidCourant();
  const s = ETAT.branche && ETAT.branche.stockage;
  if (uid && s) {
    try { const t = s.lire(cleJournal(uid)); return normaliserJournal(t ? JSON.parse(t) : [], maintenant); } catch (_) { return normaliserJournal(ETAT.memoire, maintenant); }
  }
  return normaliserJournal(ETAT.memoire, maintenant);
}
function ecrireJournal(j) {
  const uid = uidCourant();
  const s = ETAT.branche && ETAT.branche.stockage;
  ETAT.memoire = j;
  if (uid && s) { try { s.ecrire(cleJournal(uid), JSON.stringify(j)); } catch (_) { /* stockage plein ou refusé : la mémoire garde */ } }
}
function emettre() { const j = lireJournalIA(); ETAT.abonnes.forEach((f) => { try { f(j); } catch (_) {} }); }
export function abonnerJournalIA(f) { ETAT.abonnes.add(f); return () => ETAT.abonnes.delete(f); }

// L'INTERFACE. Voir l'en-tête.
export function robotDit(evt, { maintenant = Date.now() } = {}) {
  const { journal, entree, neuf } = ajouterFait(lireJournalIA(maintenant), evt, maintenant);
  if (!entree) return null;
  ecrireJournal(journal);
  emettre();
  if (neuf && entree.gravite !== 'info' && ETAT.branche && typeof ETAT.branche.notifier === 'function') {
    const sig = (() => { try { return ETAT.branche.signature ? ETAT.branche.signature() : 'Robot VRM'; } catch (_) { return 'Robot VRM'; } })();
    try { ETAT.branche.notifier(signerNotification({ cle: 'rbia:' + entree.id, t1: entree.texte, type: entree.type, gravite: entree.gravite }, sig)); } catch (_) { /* l'île absente : le journal garde le fait */ }
  }
  try { if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('vrm:robot-dit', { detail: { id: entree.id, type: entree.type, gravite: entree.gravite } })); } catch (_) { /* hors navigateur */ }
  return entree;
}

// Les branches qui ne veulent pas importer ce module (l'extension, un script) : `window.__vrmRobotDit(evt)`.
if (typeof window !== 'undefined') { try { window.__vrmRobotDit = (e) => robotDit(e); } catch (_) { /* rien */ } }
