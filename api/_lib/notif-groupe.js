// api/_lib/notif-groupe.js
// ────────────────────────────────────────────────────────────────────────────
// (11 nov., lot `notifs-groupees`) UN RÉSUMÉ AU LIEU DE PLUSIEURS ALERTES.
//
// Principe de Julien : « plus beau, simple, surtout PRATIQUE : les gens doivent
// gagner du temps ». Trois bordereaux, deux codes et une offre en dix minutes
// faisaient six sonneries. Désormais :
//
// 1. LA FENÊTRE (15 min par défaut, réglable : 15 · 30 · 60 ; `push_prefs.groupe.fenetre`).
//    La PREMIÈRE notification sonne tout de suite. Celles qui suivent dans la
//    fenêtre attendent (cloche : « Dans le prochain résumé »). À la fin de la
//    fenêtre, UNE notification les dit toutes : « 2 colis à poster · 1 colis à
//    retirer ». Elle part au prochain envoi, ou au passage de 15 min
//    (`api/ship-reminders.js?moment=groupe`, .github/workflows/notifs-groupees.yml).
//    Seuls les ÉVÉNEMENTS par objet se mettent en attente (les genres de
//    api/_lib/notif-belle.js : bordereau, vente, versement, arrivée, offre,
//    message). Un rappel (matin, soir, URSSAF…) est déjà un résumé : il sonne.
//    `regrouper: false` posé à la main ⇒ aucune fenêtre (son choix est gardé).
// 2. L'URGENT PASSE TOUT DE SUITE : une échéance (date limite d'envoi ou de
//    retrait) dans moins de 24 h, ou la double vente. Jamais mis en attente.
// 3. JAMAIS DEUX FOIS LA MÊME CHOSE : une clé par objet ET par jour (Paris) —
//    `cle` posée par l'émetteur, sinon son étiquette d'objet (`tag`) et le fait
//    (le titre). Déjà rangée aujourd'hui ⇒ rien ne part, rien n'est rangé.
// 4. LES CHIFFRES DU RÉSUMÉ ne sont pas recalculés : ce sont les objets
//    annoncés (un par clé), chacun déjà décidé par la règle de son émetteur
//    (§5 « un propriétaire »). Le résumé dit « 2 colis à poster », jamais un
//    total d'écran qu'il ne connaît pas.
// Pur : aucune lecture, aucune écriture — l'app (Paramètres) l'importe aussi.
// ────────────────────────────────────────────────────────────────────────────
import { regrouper, minutesParis } from './notif-textes.js';
import { GENRES, genreDe, couper, sansEmoji, TITRE_MAX, CORPS_MAX } from './notif-belle.js';
import { phraseResume, corpsGroupe, langueNotif, libelleAction } from './notif-redaction.js';

export const FENETRES = [15, 30, 60];
// `0` posé à la main (bancs, ou un vendeur qui veut le regroupement par genre
// sans attente) : aucune fenêtre. L'écran propose 15 · 30 · 60 ou « Non ».
export const FENETRE_DEFAUT = 15;
export const URGENCE_MS = 24 * 3600e3;

// La fenêtre du vendeur, en minutes (0 = chaque notification sonne seule).
export function fenetreGroupe(prefs) {
  if (!regrouper(prefs)) return 0;
  const g = prefs && prefs.groupe && typeof prefs.groupe === 'object' ? prefs.groupe : {};
  const f = Number(g.fenetre);
  return f === 0 || FENETRES.includes(f) ? f : FENETRE_DEFAUT;
}

const msDe = (v) => (typeof v === 'number' ? v : Date.parse(String(v || '')));
// Urgent : la double vente, ou une échéance FUTURE dans moins de 24 h.
export function estUrgent({ cat = null, echeance = null } = {}, t = Date.now()) {
  if (cat === 'doublevente') return true;
  const e = msDe(echeance);
  return Number.isFinite(e) && e > t && e - t <= URGENCE_MS;
}

// Ce qui peut attendre dans la fenêtre : un événement par objet (un genre).
export const enAttentePossible = (tag) => !!genreDe(tag);

// La date de Paris (AAAA-MM-JJ) d'un instant.
export function jourDeParis(t = Date.now()) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(t));
    const v = (k) => (p.find((x) => x.type === k) || {}).value;
    return `${v('year')}-${v('month')}-${v('day')}`;
  } catch (_) { return null; }
}
// ── (24 déc., proposition 252) LE PLAFOND DU JOUR ──────────────────────────
// Un vendeur qui fait 20 ventes par jour finit par couper TOUTES les notifications, urgentes comprises. Au-delà de
// N sonneries dans la journée (Paris), une notification qui peut attendre (rien d'urgent : ni échéance < 24 h, ni double
// vente, ni mise à jour) ne sonne plus : elle va dans la cloche (« Dans le prochain résumé ») et part dans le résumé du
// lendemain matin (8 h, ou au réveil des heures calmes). L'urgent passe toujours. Réglage : `push_prefs.plafondJour`
// (5 · 8 · 12 ; `0` = sans plafond) ; défaut 8. Une SONNERIE = une notification partie (`envoyee`) ou un résumé (les
// entrées `groupee` d'un même instant `dans`) : un résumé de six choses compte pour une.
export const PLAFONDS_JOUR = [5, 8, 12];
export const PLAFOND_JOUR_DEFAUT = 8;
export const HEURE_MATIN_PLAFOND = 8 * 60;
export function plafondJour(prefs) {
  const v = prefs && typeof prefs === 'object' ? prefs.plafondJour : undefined;
  if (v === 0 || v === '0') return 0;
  const n = Number(v);
  return PLAFONDS_JOUR.includes(n) ? n : PLAFOND_JOUR_DEFAUT;
}
// Les sonneries déjà faites aujourd'hui (Paris), lues sur les entrées de la cloche.
export function sonsDuJour(entrees, t = Date.now()) {
  const jour = jourDeParis(t);
  if (!jour) return 0;
  const vus = new Set();
  for (const x of Array.isArray(entrees) ? entrees : []) {
    if (!x || typeof x !== 'object') continue;
    const at = x.etat === 'envoyee' ? x.at : x.etat === 'groupee' ? x.dans : null;
    const ms = Date.parse(String(at || ''));
    if (!Number.isFinite(ms) || ms > t || jourDeParis(ms) !== jour) continue;
    vus.add(new Date(ms).toISOString());
  }
  return vus.size;
}
// Le prochain matin (8 h, Paris) après `t` : l'heure où le résumé du plafond part.
export function prochainMatin(t = Date.now()) {
  const jour = jourDeParis(t);
  const pas = 15 * 60e3;
  const depart = Math.floor(t / pas) * pas;
  for (let k = 1; k <= 4 * 40; k++) {
    const x = depart + k * pas;
    if (jourDeParis(x) !== jour && minutesParis(x) === HEURE_MATIN_PLAFOND) return x;
  }
  return t + 24 * 3600e3;
}

const norm = (s) => sansEmoji(s).toLowerCase().replace(/\d+(?:[.,]\d+)?\s*€/g, '€').slice(0, 60);
// La clé d'idempotence : objet + jour. Sans objet nommé (ni `cle`, ni `tag`) ⇒
// `null` : rien à comparer, la notification n'est pas dédoublonnée ici.
export function cleDuJour({ cle = '', tag = '', title = '' } = {}, t = Date.now()) {
  const jour = jourDeParis(t);
  if (!jour) return null;
  const c = String(cle || '').trim();
  const g = String(tag || '').trim();
  const objet = c || (g ? `${g}|${norm(title)}` : '');
  return objet ? `${jour}|${objet}`.slice(0, 160) : null;
}

// ── LE TEXTE DU RÉSUMÉ ──────────────────────────────────────────────────────
// Une phrase par genre (dans cet ordre : ce qui presse d'abord). Les mêmes mots
// que l'écran : « à poster » (Ventes · À expédier), « à retirer » (Achats).
// (15 nov.) Les phrases viennent de la règle de rédaction (5 langues) : `phraseResume`.
const PHRASE = Object.fromEntries(['bordereau', 'arrivee', 'vente', 'argent', 'offre', 'message'].map((g) => [g, (k, l) => phraseResume(g, k, l)]));
const GESTE = { bordereau: 'Colis à poster', arrivee: 'Colis à retirer', vente: 'Ventes', argent: 'Ventes', offre: 'Offres', message: 'Messages' };
export const ORDRE_GENRES = ['bordereau', 'arrivee', 'vente', 'argent', 'offre', 'message'];

// `entrees` : les notifications du résumé (rangées dans la cloche, avec leur
// `genre`, `titre`, `texte`, `url`). Rend `null` (rien) ou
// `{ title, body, url, actions, n, parGenre }`.
//   · une seule ⇒ elle-même (son titre, son écran) ;
//   · un seul genre ⇒ le titre du genre (« 3 bordereaux prêts à imprimer ») et sa liste ;
//   · plusieurs genres ⇒ « 2 colis à poster · 1 colis à retirer », l'écran du
//     premier genre, et un geste par genre (Android ; iOS ouvre le premier).
export function resumeDeGroupe(entrees, langue = 'fr') {
  const lg = langueNotif(langue);
  const l = (Array.isArray(entrees) ? entrees : []).filter((e) => e && typeof e === 'object');
  if (!l.length) return null;
  if (l.length === 1) {
    const e = l[0];
    return { title: couper(e.titre || 'VRM', TITRE_MAX), body: couper(e.texte || '', CORPS_MAX), url: e.url || '/', actions: [], n: 1, parGenre: { [e.genre || 'autre']: 1 } };
  }
  const par = new Map();
  for (const e of l) { const g = e.genre && PHRASE[e.genre] ? e.genre : 'autre'; par.set(g, (par.get(g) || 0) + 1); }
  const genres = [...ORDRE_GENRES.filter((g) => par.has(g)), ...(par.has('autre') ? ['autre'] : [])];
  const derniere = l.reduce((a, b) => ((b.seq || 0) > (a.seq || 0) ? b : a), l[0]);
  // (15 nov.) « La plus récente : <son titre> » — le titre dit déjà le fait (≤ 40).
  const detail = corpsGroupe(derniere.titre || derniere.texte || '', lg);
  const parGenre = Object.fromEntries(par);
  const urlDe = (g) => { const G = GENRES.find((x) => x.id === g); return G ? G.url : (derniere.url || '/'); };
  if (genres.length === 1) {
    const g = genres[0], k = par.get(g);
    const G = GENRES.find((x) => x.id === g);
    const memeUrl = l.every((e) => e.url === l[0].url) ? l[0].url : null;
    return { title: couper(G ? G.titre(k, lg) : phraseResume('notifs', k, lg), TITRE_MAX), body: couper(detail, CORPS_MAX), url: memeUrl || urlDe(g), actions: [], n: l.length, parGenre };
  }
  const phrases = genres.map((g) => (g === 'autre' ? phraseResume('autre', par.get(g), lg) : PHRASE[g](par.get(g), lg)));
  let title = '';
  for (let i = 0; i < phrases.length; i++) {
    const t = phrases.slice(0, i + 1).join(' · ');
    if (t.length > TITRE_MAX) break;
    title = t;
  }
  const restes = phrases.slice(title ? title.split(' · ').length : 0);
  if (!title) title = phraseResume('notifs', l.length, lg);
  const body = couper([restes.join(' · '), detail].filter(Boolean).join(' · '), CORPS_MAX);
  const actions = genres.filter((g) => g !== 'autre').slice(0, 2).map((g) => ({ action: `g-${g}`, title: libelleAction(GESTE[g], lg), url: urlDe(g) }));   // (7 déc.) dans sa langue
  return { title, body, url: urlDe(genres.find((g) => g !== 'autre') || genres[0]), actions, n: l.length, parGenre };
}
