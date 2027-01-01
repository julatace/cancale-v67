// ── AU RÉVEIL : CE QUI EST ARRIVÉ PENDANT LES HEURES CALMES (5 nov.) ─────────
// Pendant ses heures calmes, rien ne sonne : la notification est rangée dans la
// cloche (`push_journal`, état `calme`) et ne sonnait JAMAIS ensuite — il ne la
// voyait qu'en ouvrant VRM. À la fin des heures calmes, UNE notification dit ce
// qui attend : « Pendant tes heures calmes : 2 ventes · 1 offre », et ouvre la
// cloche. Rien n'est inventé : seules les entrées `calme` des dernières 24 h,
// encore NON LUES, sont comptées ; zéro ⇒ rien ne part.
//
// Le déclencheur : `api/ship-reminders.js?moment=reveil`, appelé toutes les
// 30 minutes le matin (`.github/workflows/reveil-notifs.yml`). La fenêtre est
// de 3 heures après la fin des heures calmes (un appel GitHub peut être en
// retard) ; un seul récapitulatif par jour (`push_reveil`, écrit AVANT l'envoi :
// un envoi raté ne part pas deux fois).
import { reglageCalme, minutesParis, FAMILLES, reglageJours, jourCalme } from './notif-textes.js';

export const ID_REVEIL = 'push_reveil';
export const FENETRE_MIN = 180;
const HHMM = /^([01]\d|2[0-3]):([0-5]\d)$/;
const minutesDe = (h) => { const m = HHMM.exec(String(h || '')); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };

// La date de Paris (AAAA-MM-JJ) d'un instant.
export function jourParis(t) {
  try {
    const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(t));
    const v = (k) => (p.find((x) => x.type === k) || {}).value;
    return `${v('year')}-${v('month')}-${v('day')}`;
  } catch (_) { return null; }
}

const estLue = (e, lu) => {
  const j = Number.isSafeInteger(lu && lu.luJusqua) ? lu.luJusqua : 0;
  return e.seq <= j || (Array.isArray(lu && lu.lus) && lu.lus.includes(e.seq));
};
// Le singulier de chaque famille, écrit à la main (« colis » ne perd pas son s).
const SINGULIER = { ventes: 'vente', offres: 'offre', messages: 'message', poster: 'colis à poster', arrives: 'code de retrait', doublevente: 'double vente', rappels: 'rappel', pannes: 'panne', parrainage: 'gain de parrainage', autres: 'autre' };
const PLURIEL = { doublevente: 'doubles ventes' };
const accord = (n, id, titre) => (n > 1 ? `${n} ${PLURIEL[id] || titre.toLowerCase()}` : `1 ${SINGULIER[id] || titre.toLowerCase()}`);

// ⚠️⚠️ (29 déc., Julien : « c'est marqué ce qui s'est passé pendant ta nuit, j'ai eu 4 codes de retrait, mais ils
// sont arrivés pendant la journée d'hier, pas pendant la nuit, donc c'est pas vrai ») LE TITRE DIT LA VRAIE FENÊTRE.
// Une entrée `calme` n'est pas toujours née la nuit : une notification de l'après-midi qui attendait le résumé
// (`attente`) et dont la fenêtre se vide pendant les heures calmes passe `calme` en gardant SON heure ; un jour calme
// aussi ; un e-mail de l'après-midi traité en retard. Le titre « Cette nuit » ne regardait aucune de ces heures.
// Désormais chaque entrée comptée a une heure PROUVÉE (`heureDe` : l'heure de l'objet — `fait`, la date de l'e-mail,
// posée par la route des e-mails — sinon l'heure où le serveur l'a rangée ; aucune heure ⇒ pas comptée), et le titre
// part de la PLUS ANCIENNE comptée :
//   · toutes dans les dernières heures calmes (de leur début à leur fin) ⇒ « Cette nuit : 4 notifications »
//     (« Pendant tes heures calmes » si ces heures ne sont pas la nuit) ;
//   · une seule d'avant la nuit ⇒ « À ton réveil : 4 notifications », et sa famille dit « (hier) » ; depuis plus d'un jour ⇒
//     « Pendant ta pause » (31 déc.). Jamais « cette nuit » pour un fait de la journée ; `depuis` rend l'heure exacte.
// L'heure PROUVÉE d'une entrée (ms) ou NaN. `fait` (l'heure de l'objet lui-même : la date de l'e-mail) n'est crue
// que si elle ne dépasse pas l'heure de rangement (une horloge fausse ne rajeunit rien) et reste dans les 30 jours.
export function heureDe(e) {
  const at = Date.parse(String((e && e.at) || ''));
  if (!Number.isFinite(at)) return NaN;
  const q = e && Number.isSafeInteger(e.fait) ? e.fait : NaN;
  return Number.isFinite(q) && q <= at + 60e3 && at - q <= 30 * 86400e3 ? Math.min(q, at) : at;
}
// Le début (ms) des heures calmes qui viennent de finir : leur fin la plus récente (minutes de Paris) moins leur
// durée, recalé sur l'heure de Paris (un changement d'heure dans la nuit ne décale rien).
export function debutDesDernieresHeuresCalmes(maintenant, d, f) {
  const m = minutesParis(maintenant);
  if (m == null) return NaN;
  const finMs = Math.floor(maintenant / 60e3) * 60e3 - ((m - f + 1440) % 1440) * 60e3;
  let x = finMs - ((f - d + 1440) % 1440) * 60e3;
  const md = minutesParis(x);
  if (md == null) return NaN;
  x -= (((((md - d) % 1440) + 1440 + 720) % 1440) - 720) * 60e3;
  return x;
}

// Rend `{ envoyer: false, raison }` ou `{ envoyer: true, jour, title, body, url, n }`.
// `lu` : `null` = pas su ⇒ on ne compte rien (« pas su » n'invente pas un nombre).
// (11 nov.) LES JOURS CALMES : un jour calme, rien ne part (le réveil attend le
// premier matin non calme) ; ce matin-là, tout ce qui a été gardé depuis le
// dernier récapitulatif (`dejaSeq`, le plus grand numéro déjà dit) est compté —
// un week-end entier, des congés — au plus 30 jours (la cloche n'en garde pas plus).
// Sans `dejaSeq` (mémo d'avant) : depuis le dernier récapitulatif (`dejaAt`) ; sans
// aucun récapitulatif, 30 jours si des jours calmes sont posés, sinon 24 h comme avant.
// Toujours les seules NON LUES.
export function resumeReveil({ prefs, journal, lu, dejaJour, dejaSeq = null, dejaAt = null, maintenant }) {
  const c = reglageCalme(prefs);
  const rj = reglageJours(prefs);
  if (!c.actif && !rj.jours.length && !rj.conges) return { envoyer: false, raison: 'calme-eteint' };
  // (7 déc., lot notifs-serveur) UN JOUR CALME, l'urgent seul : une notification gardée par les HEURES calmes dont
  // l'échéance (`ech`) tombe dans les 24 h et n'est pas passée (« Dernier jour » d'un retrait, colis du jour) — la même
  // règle que `calmePourLeJour`. Avant, le réveil d'un jour calme ne disait rien : le dernier jour sonnait le LENDEMAIN.
  // Le curseur (`seq`) n'avance pas : le reste est dit au premier matin non calme.
  const calmeJour = jourCalme(prefs, maintenant);
  if (calmeJour && !c.actif) return { envoyer: false, raison: 'jour-calme' };
  const f = minutesDe(c.fin), d = minutesDe(c.debut), m = minutesParis(maintenant);
  if (f == null || d == null || m == null || d === f) return { envoyer: false, raison: 'reglage' };
  const depuisFin = (m - f + 1440) % 1440;
  if (depuisFin >= FENETRE_MIN) return { envoyer: false, raison: 'pas-l-heure' };
  const jour = jourParis(maintenant);
  if (!jour) return { envoyer: false, raison: 'reglage' };
  if (dejaJour === jour) return { envoyer: false, raison: 'deja' };
  if (lu === null || journal === null) return { envoyer: false, raison: 'pas-su' };
  const entrees = journal && Array.isArray(journal.entrees) ? journal.entrees : [];
  const parFamille = new Map();
  // (31 déc., Julien : « 4 codes de retrait arrivés la veille en journée, pas la nuit ») « CETTE NUIT » SE PROUVE : le fait
  // (`fait` : l'e-mail reçu, le colis arrivé ; sinon l'heure où VRM l'a su) est dans les dernières heures calmes. VRM peut
  // apprendre à 23 h un colis arrivé à 14 h : il est dit « hier », jamais « cette nuit ».
  const nuitDebut = debutDesDernieresHeuresCalmes(maintenant, d, f);   // recalé sur l'heure de Paris
  const veille = jourParis(maintenant - 86400e3);
  const avantNuit = new Map();   // famille → { n, hier }
  let seule = null, seqMax = Number.isSafeInteger(dejaSeq) ? dejaSeq : 0, seqBas = Infinity, plusVieuxCompte = Infinity;
  const depuis = Date.parse(String(dejaAt || ''));
  const ageMax = Number.isSafeInteger(dejaSeq) ? 30 * 86400e3
    : Number.isFinite(depuis) ? Math.min(30 * 86400e3, Math.max(0, maintenant - depuis))
    : (rj.jours.length || rj.conges) ? 30 * 86400e3 : 86400e3;
  for (const e of entrees) {
    if (!e || e.etat !== 'calme' || !Number.isSafeInteger(e.seq)) continue;
    if (Number.isSafeInteger(dejaSeq) && e.seq <= dejaSeq) continue;
    const at = Date.parse(e.at);
    if (!Number.isFinite(at) || at > maintenant || maintenant - at > ageMax) continue;
    seqMax = Math.max(seqMax, e.seq); seqBas = Math.min(seqBas, e.seq);
    if (estLue(e, lu || {})) continue;
    // (7 déc., lot notifs-serveur) Un rappel dont l'échéance est PASSÉE ne sonne plus (« Dernier jour » du
    // dimanche dit le lundi : colis déjà reparti, déplacement pour rien). Il reste dans la cloche.
    if (Number.isSafeInteger(e.ech) && e.ech < maintenant) continue;
    if (calmeJour && !(Number.isSafeInteger(e.ech) && e.ech - maintenant <= 86400e3)) continue;
    // (29 déc.) Son heure prouvée : sans elle, l'entrée n'est pas comptée (jamais « supposée de cette nuit »).
    const h = heureDe(e);
    if (!Number.isFinite(h)) continue;
    plusVieuxCompte = Math.min(plusVieuxCompte, h);
    parFamille.set(e.famille, (parFamille.get(e.famille) || 0) + 1);
    const fait = h;   // l'heure prouvée (`heureDe`)
    if (fait < nuitDebut) { const v = avantNuit.get(e.famille) || { n: 0, hier: true }; avantNuit.set(e.famille, { n: v.n + 1, hier: v.hier && jourParis(fait) === veille }); }
    seule = e;
  }
  const n = [...parFamille.values()].reduce((a, b) => a + b, 0);
  if (!n) return { envoyer: false, raison: calmeJour ? 'jour-calme' : 'rien', jour };
  // Un jour calme : le curseur reste avant tout ce qui n'a pas été dit (jamais au-delà de ce qui attend encore).
  if (calmeJour) seqMax = Number.isSafeInteger(dejaSeq) ? dejaSeq : Math.max(0, seqBas - 1);
  // « 4 codes de retrait (hier) », « 5 ventes (2 hier) » : seulement ce qui date d'avant la nuit, et seulement quand ça se sait.
  const quand = (id) => { const v = avantNuit.get(id); if (!v) return ''; const mot = v.hier ? 'hier' : 'avant cette nuit'; return v.n === parFamille.get(id) ? ` (${mot})` : ` (${v.n} ${mot})`; };
  const morceaux = FAMILLES.filter((x) => parFamille.get(x.id)).map((x) => accord(parFamille.get(x.id), x.id, x.titre) + quand(x.id));
  const autres = n - FAMILLES.reduce((a, x) => a + (parFamille.get(x.id) || 0), 0);
  if (autres > 0) morceaux.push(accord(autres, 'autres', 'Autres'));
  // (8 nov.) UNE seule gardée : elle sonne telle quelle (son titre, son geste, son
  // écran) — « 1 notification · 1 code de retrait » ne disait pas lequel.
  if (n === 1 && seule && seule.titre) {
    return { envoyer: true, jour, n, seq: seqMax, title: seule.titre, body: seule.texte || '', url: typeof seule.url === 'string' && seule.url.startsWith('/') ? seule.url : '/?tab=journee&cloche=1' };
  }
  // (31 déc.) UN TITRE, une règle : gardées depuis plus d'un jour ⇒ « Pendant ta pause » ; une seule d'avant la nuit ⇒ « À ton réveil »,
  // et la famille dit « (hier) » ; toutes de la nuit ⇒ « Cette nuit » (« Pendant tes heures calmes » si ces heures ne sont pas la nuit).
  // `depuis` : l'heure PROUVÉE de la plus ancienne, rendue avec le bilan (jamais « cette nuit » d'un fait de la journée).
  const nuit = (d >= 18 * 60 || d < 6 * 60) && f <= 13 * 60;
  const fenetre = maintenant - plusVieuxCompte > 86400e3 ? 'Pendant ta pause' : avantNuit.size ? 'À ton réveil' : nuit ? 'Cette nuit' : 'Pendant tes heures calmes';
  return {
    envoyer: true, jour, n, seq: seqMax,
    // Gardées depuis plus d'un jour (week-end, congés) : « Pendant ta pause ».
    title: `${fenetre} : ${n} notification${n > 1 ? 's' : ''}`,
    depuis: Number.isFinite(plusVieuxCompte) ? new Date(plusVieuxCompte).toISOString() : null,
    body: morceaux.join(' · '),
    url: '/?tab=journee&cloche=1',
  };
}
