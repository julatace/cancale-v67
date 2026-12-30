import { localeCourante } from './i18n/index.js';
import { normRue } from './relaisColis.js';
import { jourParis } from './dateParis.js';
// ════════════════════════════════════════════════════════════════════════════
//  COLIS À RETIRER, LA VUE (20 nov., Julien : « Colis à retirer beaucoup plus visuel, c'est pas exceptionnel,
//  tu peux encore faire »). Règles PURES de présentation, aucune lecture, aucune donnée inventée :
//  les points viennent de `pointsARetirer` (src/relaisColis.js) sur la liste `pickupUnion` ; ici on les TRIE
//  (le plus urgent d'abord), on les RÉSUME (« 15 colis · 6 points · 2 à retirer avant demain »), on écrit le
//  COMPTE À REBOURS d'une date limite LUE (« demain · 10 h », « dans 4 j ») et le lien « Itinéraire ».
//  Pas lu ⇒ rien (jamais une date estimée présentée comme lue : `jours` vient de la limite lue de CE colis).
// ════════════════════════════════════════════════════════════════════════════

// Le délai du point : la date limite LUE la plus proche de ses colis comptés (`jours`, posé par l'écran),
// sinon `null` (pas su). L'heure, quand une source la donne (Vinted Go `limiteAt`) : « 10 h ».
export function limiteDuPoint(p) {
  let best = null;
  for (const x of (p && p.arrives) || []) {
    if (!x || x.aVerifier || x.horsCompte) continue;
    // Une limite ESTIMÉE (garde du transporteur, « vers le ») n'est jamais un compte à rebours (src/contenuColis.js `limiteDuColis`).
    if (x.limite && typeof x.limite === 'object' && x.limite.source && x.limite.source !== 'lue') continue;
    const j = Number.isFinite(x.jours) ? x.jours : null;
    if (j == null) continue;
    const at = (x.limite && typeof x.limite === 'object' && x.limite.at) || x.limiteAt;
    if (!best || j < best.jours) best = { jours: j, heure: heureLimite(at) };
    else if (j === best.jours && !best.heure) best.heure = heureLimite(at);
  }
  return best;
}
// « 10 h », « 18 h 30 » (heure de Paris) depuis une date ISO ; '' si absente ou minuit pile (une date sans heure).
export function heureLimite(iso) {
  const ms = Date.parse(String(iso || ''));
  if (!Number.isFinite(ms)) return '';
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat(localeCourante(), { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
    const H = Number(p.hour), M = Number(p.minute);
    if (!Number.isFinite(H) || (H === 0 && M === 0)) return '';
    return M ? `${H} h ${String(M).padStart(2, '0')}` : `${H} h`;
  } catch (_) { return ''; }
}
// Le compte à rebours : { cle, n, heure, ambre } — la phrase est écrite par l'écran (`tr`). Pas su ⇒ null.
//   jours < 0 ⇒ 'depasse' · 0 ⇒ 'aujourdhui' · 1 ⇒ 'demain' (ambre) · n ⇒ 'dans' (neutre)
export function compteARebours(lim) {
  if (!lim || !Number.isFinite(lim.jours)) return null;
  const j = lim.jours, heure = lim.heure || '';
  if (j < 0) return { cle: 'depasse', n: -j, heure: '', ambre: true };
  if (j === 0) return { cle: 'aujourdhui', n: 0, heure, ambre: true };
  if (j === 1) return { cle: 'demain', n: 1, heure, ambre: true };
  return { cle: 'dans', n: j, heure: '', ambre: false };
}

// Le plus urgent d'abord : la limite lue la plus proche, puis le tri de l'écran (`triPoint` : la garde de son
// transporteur), puis le plus chargé, puis le nom. Un point sans colis compté n'est pas une carte.
export function trierPoints(points) {
  // Un point dont aucun colis ne compte (tous « à vérifier ») passe après les autres.
  const cle = (p) => { if (!(p.arrives || []).some((x) => colisCompte(x))) return 1000; const l = limiteDuPoint(p); return l ? l.jours : (Number.isFinite(p.triPoint) ? p.triPoint : 99); };
  return [...(points || [])].sort((a, b) => cle(a) - cle(b) || (b.arrives || []).length - (a.arrives || []).length || String(a.nom || '').localeCompare(String(b.nom || ''), 'fr'));
}

// La bande en tête : { colis, points, urgents } — urgents = colis dont la limite LUE tombe aujourd'hui ou demain
// (ou est passée) : « à retirer avant demain ».
// + `verif` : les colis « à vérifier » montrés dans les cartes (date limite dépassée…) — dits à part, jamais comptés.
export function resumeRetraits(points) {
  let colis = 0, urgents = 0, n = 0, verif = 0;
  for (const p of points || []) {
    const l = (p.arrives || []).filter((x) => x && !x.aVerifier && !x.horsCompte);
    verif += (p.arrives || []).filter(colisRetenu).length;
    if (!l.length) continue;
    n++; colis += l.length;
    urgents += l.filter((x) => Number.isFinite(x.jours) && x.jours <= 1).length;
  }
  return { colis, points: n, urgents, verif };
}

// ── RÉTENTION (20 nov., Julien) ─────────────────────────────────────────────
// « Le code de retrait ET le QR restent affichés tant que le colis n'est pas FINI » : retiré (preuve) OU reparti /
// commande annulée (statut PROUVÉ : « retour expéditeur », « non réclamé », annulation). Ces fins-là sont jugées
// en amont, PAR IDENTITÉ (`pickupUnion`, App.jsx : `finsColis`, `finParIdentite`, `finCommandeAchat`) : un colis
// fini n'arrive jamais ici. Tout ce qui arrive reste dans la carte de son point, avec son code et son QR ; une date
// limite dépassée (ou une garde dépassée) n'est PAS une fin : le colis reste, « date limite dépassée · à vérifier »,
// hors du compte (§5 : un colis caché est un colis perdu). Seul un colis RÉACHEMINÉ (`redirige`) a sa propre ligne.
// Ce que la rétention GARDE est le code et le QR : un « à vérifier » qui n'a ni code ni QR lus (un achat dont le code n'est
// pas encore lu, un compte pas relu…) n'a rien à garder — il reste dans « Tout le détail des retraits » avec sa raison
// (14 nov., Julien : « je ne veux pas que tu affiches des colis sans code »).
export const colisCompte = (x) => !!x && !x.aVerifier && !x.horsCompte && !x.redirige;
export const colisRetenu = (x) => !!x && !x.redirige && !colisCompte(x) && !!(x.code || x.qrDispo || (Array.isArray(x.codesDesaccord) && x.codesDesaccord.length > 1));
export function colisDuPoint(p) {
  const l = ((p && p.arrives) || []).filter((x) => x && !x.redirige);
  return { comptes: l.filter(colisCompte), verif: l.filter(colisRetenu) };
}
// Pourquoi un colis montré est « à vérifier » — une clé, la phrase est écrite par l'écran (`tr`).
export function mentionVerif(x) {
  if (!x || colisCompte(x)) return '';
  const r = String(x.raisonCode || '');
  if (r === 'delai_depasse') return 'depasse';
  if (r === 'trop_long') return 'trop-long';
  if (r === 'sans_code') return 'sans-code';
  if (r === 'transporteur') return 'transporteur';
  if (r === 'doute_meme_relais') return 'doute';
  // (19 déc.) les deux états qui tombaient sur un « À vérifier » sans raison
  if (r === 'sms_inconnu') return 'sms-inconnu';
  if (r === 'sans_suivi') return 'sans-suivi';
  return 'autre';
}

// « Itinéraire » : Plans sur un appareil Apple, Google Maps ailleurs (aucune clé, un lien). Le repère SÛR du point
// (`repere`, calculé par l'écran : liste Vinted ou Base Adresse jugée) d'abord, sinon l'adresse écrite ; rien ⇒ ''.
export function lienItineraire(p, { apple = false } = {}) {
  if (!p) return '';
  const r = p.repere && Number.isFinite(Number(p.repere.lat)) && Number.isFinite(Number(p.repere.lon)) ? `${Number(p.repere.lat)},${Number(p.repere.lon)}` : '';
  const adr = [p.nom, p.adresse].filter(Boolean).join(', ').trim();
  const cible = r || (p.adresse ? adr : '');
  if (!cible) return '';
  return apple ? `https://maps.apple.com/?daddr=${encodeURIComponent(cible)}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cible)}`;
}
export const appareilApple = (ua = (typeof navigator !== 'undefined' ? navigator.userAgent : '')) => /iPhone|iPad|iPod|Macintosh/.test(String(ua || ''));

// ── LA BARRE DE GARDE (3 déc., Julien : « faire une barre de progression, c'est plus beau que du gros texte ») ──────────
// Combien de la garde du point il RESTE, depuis deux dates LUES seulement : l'arrivée au point (`arrivee`, ms lue : e-mail
// du transporteur ou état Vinted sûr) et la date limite LUE (`limite.source === 'lue'`, `jours` posé par l'écran). Rend
//   { etat: 'barre', part, jours, cle }      part = la part ÉCOULÉE (0..1) ; cle 'reste' · 'dernier' (jours 0) · 'depasse' ;
//   { etat: 'sans-arrivee', jours, cle }     la limite est lue mais pas l'arrivée : la phrase seule, jamais une barre devinée ;
//   { etat: 'inconnue' }                     limite pas lue (ou seulement ESTIMÉE par la garde du transporteur) : pas de barre.
// Le dernier jour (et au-delà) la barre est pleine. Aucune date n'est inventée : sans les deux bornes, pas de barre.
const finDuJour = (jour) => { const ms = Date.parse(String(jour || '') + 'T23:59:59'); return Number.isFinite(ms) ? ms : null; };
export function barreRetrait(x, maintenant = Date.now()) {
  if (!x || typeof x !== 'object') return { etat: 'inconnue' };
  const lim = x.limite && typeof x.limite === 'object' ? x.limite : null;
  if (lim && lim.source && lim.source !== 'lue') return { etat: 'inconnue' };
  const j = Number.isFinite(x.jours) ? x.jours : null;
  if (j == null) return { etat: 'inconnue' };
  const cle = j < 0 ? 'depasse' : j === 0 ? 'dernier' : 'reste';
  let fin = Date.parse(String((lim && lim.at) || x.limiteAt || ''));
  if (!Number.isFinite(fin)) fin = finDuJour(lim && lim.jour);
  const arr = x.arrivee == null ? NaN : Number(x.arrivee);
  if (!Number.isFinite(fin) || !Number.isFinite(arr) || arr <= 0 || arr >= fin) return { etat: 'sans-arrivee', jours: j, cle };
  const part = cle === 'reste' ? Math.min(1, Math.max(0, (maintenant - arr) / (fin - arr))) : 1;
  return { etat: 'barre', part, jours: j, cle };
}
// La barre d'un point : celle de son colis COMPTÉ le plus pressé (la plus petite limite lue) ; une barre complète passe
// devant une phrase seule au même nombre de jours. Aucun colis compté ⇒ 'inconnue' (les « à vérifier » le disent en étiquette).
export function barrePoint(p, maintenant = Date.now()) {
  let best = null;
  for (const x of colisDuPoint(p).comptes) {
    const b = barreRetrait(x, maintenant);
    if (b.etat === 'inconnue') continue;
    if (!best || b.jours < best.jours || (b.jours === best.jours && b.etat === 'barre' && best.etat !== 'barre')) best = b;
  }
  return best || { etat: 'inconnue' };
}

// ── LES BANDES (3 déc. soir, Julien choisit la proposition B : « tri par transporteur et point relais ») ────────────────
// L'échéance d'UN colis, en jours depuis aujourd'hui : la limite LUE d'abord (`jours` posé par l'écran), sinon le jour de la
// limite (lue, ou ESTIMÉE par la garde du transporteur — dite « ≈ » par l'écran, jamais présentée comme lue). Rend
// { jours, source: 'lue' | 'estimee' | 'inconnue' } ; rien ⇒ { jours: null, source: 'inconnue' }.
export function echeanceColis(x, maintenant = Date.now()) {
  if (!x || typeof x !== 'object') return { jours: null, source: 'inconnue' };
  const lim = x.limite && typeof x.limite === 'object' ? x.limite : null;
  const source = lim && lim.source ? lim.source : (Number.isFinite(x.jours) ? 'lue' : 'inconnue');
  if (source === 'lue' && Number.isFinite(x.jours)) return { jours: x.jours, source };
  const m = Date.parse(String((lim && lim.jour) || '') + 'T12:00:00');
  if (!Number.isFinite(m) || source === 'inconnue') return { jours: null, source: 'inconnue' };
  // (30 déc., revue colis n° 2) « Aujourd'hui » est le jour de PARIS, comme les limites lues (`jours`) : à l'heure de l'appareil, une
  // limite estimée au même jour comptait 1 j hors de France (ou entre minuit et 1 h), et se rangeait derrière une lue.
  const auj = Date.parse(jourParis(maintenant) + 'T12:00:00');
  if (!Number.isFinite(auj)) return { jours: null, source: 'inconnue' };
  return { jours: Math.round((m - auj) / 86400000), source };
}
// La clé de tri d'un colis : ses jours restants (le dépassé d'abord), une échéance inconnue en dernier.
export const INCONNUE = 1e6;
export const cleUrgence = (x, maintenant = Date.now()) => { const e = echeanceColis(x, maintenant); return e.jours == null ? INCONNUE : e.jours; };
// Le transporteur NOMMÉ d'un point (« autre » = l'e-mail de Vinted, qui ne le nomme pas) ; '' = pas su.
export const transporteurDuPoint = (p) => ((p && p.transporteurs) || []).find((k) => k && k !== 'autre') || '';
// (4 déc., Julien : « le plus récent en haut et le plus vieux en bas ») LA DATE QUI RANGE un colis à retirer : son arrivée au
// point LUE (`arrivee`, ms : e-mail du transporteur ou arrivée prouvée par Vinted ; `arriveLe` si la ligne la porte), sinon la
// date de son dernier état PROUVÉ (`etatAt`, ou la plus récente étape LUE de son trajet). Rien de lu ⇒ { ms: null } : en bas,
// dit « date inconnue » — aucune date n'est inventée. Rend { ms, source: 'arrivee' | 'etat' | 'inconnue' }.
const msLu = (v) => { const m = typeof v === 'number' ? v : (v ? Date.parse(String(v)) : NaN); return Number.isFinite(m) && m > 0 ? m : null; };
export function dateRangeColis(x) {
  if (!x || typeof x !== 'object') return { ms: null, source: 'inconnue' };
  const a = msLu(x.arrivee) ?? msLu(x.arriveLe);
  if (a != null) return { ms: a, source: 'arrivee' };
  let e = msLu(x.etatAt);
  for (const s of (x.trajet && Array.isArray(x.trajet.etapes) ? x.trajet.etapes : [])) { if (!s || !s.lue) continue; const m = msLu(s.at); if (m != null && (e == null || m > e)) e = m; }
  return e != null ? { ms: e, source: 'etat' } : { ms: null, source: 'inconnue' };
}
// Le plus récent d'abord ; une date inconnue en dernier.
const parRecent = (a, b) => (a == null ? (b == null ? 0 : 1) : b == null ? -1 : b - a);
// Les GROUPES : par transporteur, puis par point dans chaque transporteur. (4 déc., remplace « le plus pressé d'abord ») Dans un
// point, les colis du plus RÉCENT au plus vieux (`dateRangeColis`), la date inconnue en bas ; un point se range par son colis le
// plus récent, un transporteur par son point le plus récent ; à date égale, l'ordre reçu (tri stable) puis le nom. Le retard
// garde son signal (mots, barre) : seule sa place change. Rend [{ transp, cle, points: [{ p, cle, colis: [x…] }] }], `cle` = la
// date (ms) qui range, ou null. Les colis sont ceux que montre la carte (comptés + retenus).
export function grouperBandes(points) {
  const nom = (p) => String((p && p.nom) || '');
  const groupes = new Map();
  for (const p of points || []) {
    const d = colisDuPoint(p);
    const colis = [...d.comptes, ...d.verif].map((x, i) => ({ x, i, k: dateRangeColis(x).ms })).sort((a, b) => parRecent(a.k, b.k) || a.i - b.i);
    if (!colis.length) continue;
    const t = transporteurDuPoint(p);
    if (!groupes.has(t)) groupes.set(t, []);
    groupes.get(t).push({ p, cle: colis[0].k, colis: colis.map((o) => o.x) });
  }
  const parCle = (a, b) => parRecent(a.cle, b.cle) || nom(a.p).localeCompare(nom(b.p), 'fr');
  return [...groupes.entries()].map(([transp, pts]) => { pts.sort(parCle); return { transp, cle: pts[0].cle, points: pts }; })
    // un transporteur pas su passe après les nommés à date égale
    .sort((a, b) => parRecent(a.cle, b.cle) || (a.transp ? 0 : 1) - (b.transp ? 0 : 1) || String(a.transp).localeCompare(String(b.transp)));
}

// ── LE TRI PAR POINT RELAIS, PUIS PAR TRANSPORTEUR (7 déc., Julien : « Pour les codes de retrait, tri quand même, par point de
// relais s'il te plaît et par transporteur ») ─────────────────────────────────────────────────────────────────────────────────
// Une présentation seulement : les points sont ceux de `pointsARetirer` (un point = une carte, PAR SON ADRESSE — jamais par la
// ressemblance des noms), les colis ceux que la carte montre (`colisDuPoint` : comptés + « à vérifier » qui gardent un code) ;
// aucun colis n'est écarté, aucun n'est fusionné. L'ordre est PRÉVISIBLE :
//   · les points par leur NOM (ordre alphabétique, sans accents ni casse), puis leur ville, puis leur clé (stable) ; un point sans
//     nom se range par son adresse ; le point INCONNU (lieu pas lu) en dernier, toujours visible (« Point relais inconnu ») ;
//   · dans un point, un sous-groupe par TRANSPORTEUR du colis (`x.transporteur`, le sien — jamais deviné d'après le point), par
//     son nom affiché ; un transporteur pas dit en dernier ;
//   · dans un transporteur, le plus RÉCENT en haut (4 déc., `dateRangeColis`), la date inconnue en bas, puis l'ordre reçu.
// Rend [{ p, inconnu, cle, transporteurs: [{ transp, colis: [x…] }], colis: [x…] }] (`colis` : tous, dans l'ordre affiché).
export const normTri = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
export const transporteurDuColis = (x) => { const t = String((x && x.transporteur) || '').trim(); return t && t !== 'autre' ? t : ''; };
const pointInconnu = (p) => !!(p && (p.inconnu || (!String(p.nom || '').trim() && !String(p.adresse || '').trim() && !String(p.rue || '').trim())));
export const nomTriPoint = (p) => normTri((p && (p.nom || p.adresse || p.rue || p.ville)) || '');
const compareTexte = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
// `colisDe` (17 déc., D7) : la règle des colis d'un point — celle des cartes par défaut ; la vitrine d'Achats passe la sienne (sans code compris).
export function grouperParPointTransporteur(points, { nomTransporteur = (k) => k, colisDe = colisDuPoint } = {}) {
  const nomT = (k) => { if (!k) return ''; let n = ''; try { n = nomTransporteur(k) || ''; } catch (_) { n = ''; } return normTri(n || k); };
  const out = [];
  (points || []).forEach((p, rang) => {
    const d = colisDe(p);
    const tous = [...d.comptes, ...d.verif];
    if (!tous.length) return;
    const parT = new Map();
    tous.forEach((x, i) => { const t = transporteurDuColis(x); if (!parT.has(t)) parT.set(t, []); parT.get(t).push({ x, i, k: dateRangeColis(x).ms }); });
    const transporteurs = [...parT.entries()]
      .sort(([a], [b]) => (a ? 0 : 1) - (b ? 0 : 1) || compareTexte(nomT(a), nomT(b)) || compareTexte(a, b))
      .map(([transp, l]) => ({ transp, colis: l.sort((a, b) => parRecent(a.k, b.k) || a.i - b.i).map((o) => o.x) }));
    out.push({ p, rang, inconnu: pointInconnu(p), cle: String((p && (p.cle || p.numero)) || rang), transporteurs, colis: transporteurs.flatMap((t) => t.colis) });
  });
  return out.sort((a, b) => (a.inconnu ? 1 : 0) - (b.inconnu ? 1 : 0)
    || compareTexte(nomTriPoint(a.p), nomTriPoint(b.p))
    || compareTexte(normTri(a.p && a.p.ville), normTri(b.p && b.p.ville))
    || compareTexte(a.cle, b.cle) || a.rang - b.rang)
    .map(({ rang, ...g }) => g)   // eslint-disable-line no-unused-vars
    .reduce(serrerMemeAdresse, []);
}
// (19 déc. soir, captures de Julien : « Casier 24/7 Intermarché » et « Intermarche » de la même ville, deux cartes éloignées) LA MÊME
// ADRESSE : un casier et l'accueil du même magasin sont DEUX lieux de retrait (deux points, souvent deux transporteurs) — jamais
// fusionnés ; mais ils se suivent, et le second dit « même adresse ». Même adresse = même code postal ET même rue (normRue), et
// jamais deux identifiants de point différents. Rien n'est deviné sur le nom : sans rue ni code postal, aucune adresse.
export const cleAdressePoint = (p) => {
  const cp = String((p && p.cp) || '').trim(), rue = normRue((p && p.rue) || '');
  return /^\d{5}$/.test(cp) && rue ? cp + '|' + rue : '';
};
function serrerMemeAdresse(out, g) {
  const k = g.inconnu ? '' : cleAdressePoint(g.p);
  const pid = String((g.p && g.p.pointId) || '');
  const meme = k ? out.map((o) => o.adresseCle === k) : [];
  // Un identifiant de point différent dans le groupe (lu chez le transporteur) ⇒ un AUTRE lieu : rien n'est dit, la carte reste à sa place.
  const contredit = pid && out.some((o, j) => meme[j] && o.p && o.p.pointId && String(o.p.pointId) !== pid);
  const i = k && !contredit ? meme.lastIndexOf(true) : -1;
  const g2 = { ...g, adresseCle: k };
  if (i < 0) { out.push(g2); return out; }
  out.splice(i + 1, 0, { ...g2, memeAdresse: out[i].memeAdresse || out[i].cle });
  return out;
}
// La même règle sur une liste PLATE de codes (mode relais, hors ligne) : { lieu, transporteur } par colis. Le lieu écrit range
// (sans accents ni casse), le lieu pas lu en dernier ; puis le transporteur (pas dit en dernier) ; puis l'ordre reçu.
export function trierCodesParPoint(colis, { nomTransporteur = (k) => k } = {}) {
  const L = Array.isArray(colis) ? colis.filter(Boolean) : [];
  const nomT = (k) => { if (!k) return ''; let n = ''; try { n = nomTransporteur(k) || ''; } catch (_) { n = ''; } return normTri(n || k); };
  return L.map((c, i) => ({ c, i, l: normTri(c.lieu), t: transporteurDuColis(c) }))
    .sort((a, b) => (a.l ? 0 : 1) - (b.l ? 0 : 1) || compareTexte(a.l, b.l) || (a.t ? 0 : 1) - (b.t ? 0 : 1) || compareTexte(nomT(a.t), nomT(b.t)) || a.i - b.i)
    .map((o) => o.c);
}
