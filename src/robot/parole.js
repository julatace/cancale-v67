// ══════════════════════════════════════════════════════════════════════════════
//  LA PORTE DE LA PAROLE DU ROBOT (26 déc. 2026, robot-parle-vrai) <robot-parle-vrai>
// ══════════════════════════════════════════════════════════════════════════════
//  Julien (26 déc.) : « le robot parle toujours, j'espère il dit pas de la merde ou des fausses annonces ? Parce qu'il dit
//  beaucoup de la merde quand même. » MESURÉ sur la copie de son compte : « 9 comptes Vinted reliés, VRM les lit » (8 pas lus
//  depuis deux jours et plus), « tu n'as jamais ouvert Republier » (il s'en sert tous les jours, ailleurs), un message par compte
//  pas ouvert depuis 24 h, « colis au point depuis 47 jours » d'après une liste vieille de 40 jours…
//  UNE porte pour TOUTES ses voix dans l'app (l'île du guide, les notifications du conseiller, la vente lue, ce que l'extension
//  a capté). Il ne parle DE LUI-MÊME que si :
//    a. la donnée est lue en entier et FRAÎCHE (`lu` et `frais`) ;
//    b. le fait est PROUVÉ (chaque règle le garantit par identité ; pas su ⇒ elle rend null) ;
//    c. c'est UTILE : `utile: 'geste'` (un geste presse) ou `'evenement'` (il vient de se passer quelque chose) ;
//    d. ce n'est PAS DÉJÀ DIT : chaque identité une fois, un même SUJET une fois par jour, toutes voix confondues ;
//    e. le chiffre est celui que l'écran publie (aucune règle ne recompte ici).
//  Et au plus PAROLES_JOUR messages par jour. Sinon il se tait — rien n'est perdu : ce qu'il voit reste lisible dans « Demander
//  au robot » (`lireVus`), et ce que l'extension a fait dans son journal. PUR : scripts/audit-robot-parle-vrai.cjs l'exécute.
// ══════════════════════════════════════════════════════════════════════════════
import { jourParis } from '../dateParis.js';

export const PAROLES_JOUR = 2;
const J = 86400e3;
export const FRAIS_COLIS_MS = 12 * 3600e3;       // les publications de colis (PUB_COLIS_MAX_MS)
export const FRAIS_SITE_MS = 3 * J;              // la lecture d'un site où un article serait « encore en ligne »
export const FRAIS_EVENEMENT_MS = 48 * 3600e3;   // « nouvelle vente » : née il y a moins de 48 h (la même que src/robotChangements.js)
export const LECTURE_ARRETEE_MS = 2 * J;         // aucun compte relu depuis 48 h : l'extension ne lit plus

// Lu il y a moins de `ms` ? Une date absente ou dans le futur ⇒ non (« pas su » ne vaut pas « oui »).
export const lectureFraiche = (lu, ms, maintenant) => { const t = Number(lu); return Number.isFinite(t) && t > 0 && maintenant - t < ms && t - maintenant < 3600e3; };
export const evenementRecent = (t, maintenant) => lectureFraiche(t, FRAIS_EVENEMENT_MS, maintenant);

// LES COLIS À ENVOYER DONT L'ÉTAT EST SÛR. La liste publiée par Ventes est recalculée à chaque ouverture, mais l'état de chaque vente
// date de la dernière lecture de SON compte : une liste de ventes pas relue depuis 5 jours faisait dire « 2 colis en retard » pour des
// colis peut-être partis. `ventesFraiches(uid)` : la liste des ventes de CE compte a été relue depuis moins de 24 h (pas su ⇒ non).
export const FRAIS_VENTES_MS = 24 * 3600e3;
export function colisSurs(pub, ventesFraiches) {
  const l = pub && Array.isArray(pub.liste) ? pub.liste : [];
  return l.filter((x) => { try { return !!x && !!x.uid && ventesFraiches(String(x.uid)) === true; } catch (_) { return false; } });
}
// La même chose à partir des comptes à relire (`comptesARelireDe`, src/aTrancher.js : les ventes de plus d'un jour) ; pas su ⇒ aucun n'est sûr.
export const ventesFraichesSauf = (aRelire) => { if (!Array.isArray(aRelire) || aRelire.some((c) => c && !c.uid)) return () => false; const v = new Set(aRelire.map((c) => String(c && c.uid))); return (uid) => !v.has(uid); };

// Le SUJET d'un message : « colis à envoyer » se disait par trois voix (la notification, l'île, le conseil du jour).
const SUJETS = { 'colis-envoyer': 'envoyer', 'colis-demain': 'envoyer', 'vente-sans-bordereau': 'envoyer', 'ebay-envoyer': 'envoyer', 'colis-retirer': 'retirer', 'colis-garde': 'retirer',
  'offres-attente': 'offres', 'ebay-offres': 'offres', 'lecture-arretee': 'lecture', 'compte-a-relire': 'lecture', extension: 'lecture' };
export const sujetDe = (id) => SUJETS[id] || String(id || '');

// ── CE QUI A ÉTÉ DIT AUJOURD'HUI, toutes voix confondues (dans la mémoire du guide : `jour.s`, synchronisée) ───────────────
export function ditsDuJour(memoire, maintenant) {
  const jr = memoire && memoire.jour && memoire.jour.j === jourParis(maintenant) ? memoire.jour : null;
  return { n: jr ? Math.max((Number(jr.n) || 0) + (Number(jr.na) || 0), Array.isArray(jr.s) ? jr.s.length : 0) : 0, sujets: new Set(jr && Array.isArray(jr.s) ? jr.s : []) };
}
export function noterSujet(memoire, id, maintenant) {
  const m = memoire && typeof memoire === 'object' ? memoire : {};
  const j = jourParis(maintenant), jr = m.jour && m.jour.j === j ? m.jour : { j, n: 0, na: 0 };
  return { ...m, jour: { ...jr, s: [...new Set([...(Array.isArray(jr.s) ? jr.s : []), sujetDe(id)])].slice(-12) } };
}

// ── LA PORTE. `f` = { id, utile, lu?, frais? } ; `memoire` = celle du guide. Rend null (il peut parler) ou la raison du silence. ─
export function raisonTaire(f, { memoire = null, maintenant = Date.now() } = {}) {
  if (!f || !f.id) return 'rien';
  if (f.utile !== 'geste' && f.utile !== 'evenement') return 'inutile';
  if (f.frais != null && !lectureFraiche(f.lu, f.frais, maintenant)) return 'vieux';
  const d = ditsDuJour(memoire, maintenant);
  if (d.sujets.has(sujetDe(f.id))) return 'deja-dit';
  if (d.n >= PAROLES_JOUR) return 'plafond';
  return null;
}

// LE conseil à pousser parmi ceux d'un écran (déjà triés par src/conseils/moteur.js) : UN au plus, le plus pressé qui passe la porte.
//   eBay (src/ebay/conseils.js) n'écrit pas `utile` : à envoyer, offres et autorisation demandent un geste ; quota et panne
//   « reprennent seuls », le reste (titres courts, niveau…) se lit sur son écran.
const EBAY_UTILES = new Set(['ebay-envoyer', 'ebay-offres', 'ebay-autorisation']);
export function conseilADire(liste, { memoire = null, maintenant = Date.now() } = {}) {
  return (Array.isArray(liste) ? liste : []).find((c) => c && !raisonTaire({ id: c.id, utile: c.utile || (EBAY_UTILES.has(c.id) ? 'geste' : '') }, { memoire, maintenant })) || null;
}

// ── CE QU'IL VOIT, DIT OU PAS : la liste que lit « Demander au robot » (une voix = une source ; textes déjà traduits) ─────────
//   [{ id, titre, texte, pourquoi?, geste?: { libelle, detail } }] — `detail` : la destination (la navigation de l'app).
const vus = new Map(), abonnes = new Set();
export function publierVus(source, liste) {
  const l = (Array.isArray(liste) ? liste : []).filter((x) => x && x.id && x.texte);
  const sig = JSON.stringify(l.map((x) => [x.id, x.titre, x.texte]));
  const avant = vus.get(source);
  if (avant && avant.sig === sig) return;
  vus.set(source, { sig, l });
  abonnes.forEach((f) => { try { f(); } catch (_) {} });
}
export function lireVus() {
  const out = [], pris = new Set();
  for (const { l } of vus.values()) for (const x of l) { if (pris.has(x.id)) continue; pris.add(x.id); out.push(x); }
  return out;
}
export function abonnerVus(f) { abonnes.add(f); return () => abonnes.delete(f); }

// ── UNE VENTE, ANNONCÉE UNE FOIS : la fête, l'île « l'extension a capté » et la bulle de l'écran Ventes disaient la même vente. ─
//   Par n° de transaction, sur cet appareil ; stockage muet ⇒ la mémoire de la page.
const CLE_VENTES_DITES = 'vrm_robot_ventes_dites';
let ventesPage = null;
const lireVentes = () => { if (ventesPage) return ventesPage; try { const o = JSON.parse(localStorage.getItem(CLE_VENTES_DITES) || '{}'); ventesPage = o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { ventesPage = {}; } return ventesPage; };
export const venteDejaDite = (tx) => !!tx && !!lireVentes()[String(tx)];
export function noterVentesDites(txs, maintenant = Date.now()) {
  const o = { ...lireVentes() };
  for (const t of txs || []) if (t != null && /^[\w-]{1,40}$/.test(String(t))) o[String(t)] = maintenant;
  ventesPage = Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 300));
  try { localStorage.setItem(CLE_VENTES_DITES, JSON.stringify(ventesPage)); } catch (_) { /* la mémoire de la page garde */ }
}
