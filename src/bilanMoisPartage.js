// ════════════════════════════════════════════════════════════════════════════
//  LE BILAN DU MOIS, PARTAGEABLE (22 déc. 2026, lot bilan-vacances) — « VRM t'a fait gagner 6 h, 14 ventes, dont 3 grâce
//  aux favoris ». Module PUR (aucune lecture, aucun React) : la feuille src/natif/BilanPartage.jsx le dessine, l'image
//  partageable est dessinée depuis `lignesImage` SEULEMENT (rien d'autre n'y entre).
//
//  AUCUNE RÈGLE NEUVE POUR UN CHIFFRE (CLAUDE.md §5, « une seule règle par notion ») — chaque nombre est DEMANDÉ à son
//  propriétaire :
//    ventes, vendu  `resume` (src/statsVendeur.js, « Mes chiffres ») sur les articles vendus du mois (`articlesVendus`,
//                   les lignes du relevé = `ventesFaites`, date de VENTE) ; un CA partiel se dit « au moins » ;
//    favoris        `ventesApresFavoris` (src/statsVendeur.js → `fvEnvoiDeVente` de src/favorisVentes.js) : la MÊME
//                   annonce, vendue dans les 14 jours après SON message, même acheteur quand il est lu — par identité,
//                   jamais par titre ; envois pas lus ⇒ « — » ;
//    temps gagné    la table des durées de RÉFÉRENCE de src/accueil/tempsGagne.js (raisonnées, écrites et justifiées
//                   là-bas) — rien n'est chronométré ici :
//                     · chaque vente : les gestes « par vente » et le suivi de SON colis (`GESTES` bordereaux, numeros,
//                       urssaf, suivi) — ce que fait `tempsSemaine` de Ma semaine, au mois ;
//                     · chaque message parti à un favori (`secondesGeste('favori')`) ;
//                     · chaque republication et chaque baisse de prix du journal de l'extension (`secondesGeste`).
//                   PRUDENT : arrondi VERS LE BAS (5 min sous l'heure, la demi-heure au-delà), une source pas lue ⇒
//                   « au moins » (elle compte 0, et c'est dit), aucune vente sue ⇒ « — ». C'est une ESTIMATION, dite.
//  L'IMAGE : le mois, les nombres et « vrm.center ». Jamais un pseudo (acheteur ni vendeur), un titre, un compte, un
//  numéro de rangement ; aucun montant quand il a décoché « Montrer les montants ». Exécuté par
//  scripts/audit-bilan-partage.cjs.
// ════════════════════════════════════════════════════════════════════════════
import { GESTES, secondesGeste } from './accueil/tempsGagne.js';
import { resume, ventesApresFavoris } from './statsVendeur.js';

// Les gestes de la table repris pour CHAQUE vente (une vente = un colis envoyé).
export const GESTES_PAR_VENTE = Object.freeze(['bordereaux', 'numeros', 'urssaf', 'suivi']);
export function secondesParVente() {
  return GESTES.filter((g) => GESTES_PAR_VENTE.includes(g.id)).reduce((s, g) => s + Math.max(0, g.sans - g.avec), 0);
}
const sec = (type) => { const x = secondesGeste(type); return x == null ? 0 : x; };

// L'arrondi PRUDENT (vers le bas) d'une durée en minutes : { h, m } — sous l'heure à 5 min près, au-delà à la demi-heure.
export function arrondiPrudent(minutes) {
  if (minutes == null || !Number.isFinite(Number(minutes)) || minutes < 0) return null;
  const m = Math.floor(Number(minutes));
  if (m < 60) return { h: 0, m: Math.floor(m / 5) * 5 };
  const demi = Math.floor(m / 30) * 30;
  return { h: Math.floor(demi / 60), m: demi % 60 };
}

// Le temps gagné du mois. `ventes` : nombre (null = pas su) ; `envoyes` / `republications` / `baisses` : nombre, ou null
// (source pas lue : comptée 0, « au moins »). Rend { minutes, arrondi, partiel, estimation, detail } — minutes null = pas su.
export function tempsMois({ ventes = null, envoyes = null, republications = null, baisses = null } = {}) {
  if (ventes == null || !Number.isFinite(Number(ventes))) return { minutes: null, arrondi: null, partiel: false, estimation: true, detail: null };
  const spv = secondesParVente(), sf = sec('favori'), sr = sec('republication'), sb = sec('baisse_prix');
  const n = (v) => (v == null || !Number.isFinite(Number(v)) ? 0 : Math.max(0, Math.round(Number(v))));
  const s = n(ventes) * spv + n(envoyes) * sf + n(republications) * sr + n(baisses) * sb;
  const manque = [envoyes == null ? 'favoris' : '', republications == null ? 'republications' : '', baisses == null ? 'baisses' : ''].filter(Boolean);
  const minutes = Math.floor(s / 60);
  return { minutes, arrondi: arrondiPrudent(minutes), partiel: manque.length > 0, manque, estimation: true,
    detail: { ventes: n(ventes), spv, envoyes: envoyes == null ? null : n(envoyes), sf, republications: republications == null ? null : n(republications), sr, baisses: baisses == null ? null : n(baisses), sb } };
}

// Les bornes du mois : 'courant' (du 1er à la fin du mois, en cours) ou 'precedent' (le mois d'avant, entier). Minuit local.
export function bornesMois(quel = 'courant', maintenant = Date.now()) {
  const d = new Date(maintenant);
  const k = quel === 'precedent' ? -1 : 0;
  const de = new Date(d.getFullYear(), d.getMonth() + k, 1).getTime();
  const a = new Date(d.getFullYear(), d.getMonth() + k + 1, 1).getTime();
  return { quel: k ? 'precedent' : 'courant', de, a, enCours: a > maintenant };
}

const dans = (t, de, a) => Number.isFinite(t) && t >= de && t < a;
const compteDans = (liste, de, a) => (Array.isArray(liste) ? liste.filter((e) => e && dans(Number(e.t), de, a)).length : null);

// LE BILAN. `arts` : `articlesVendus(lignes)` (undefined en lecture, null pas su) ; `envois` : les envois aux favoris
// (`lireEnvoisFavoris`, undefined en lecture, null pas lus) ; `journal` : `lireJournalGestes` ({ republications, baisses },
// undefined en lecture, null pas lu). Trois états partout : undefined en lecture · null pas su · valeur.
export function bilanMois({ arts, envois, journal, quel = 'courant', maintenant = Date.now() } = {}) {
  const B = bornesMois(quel, maintenant);
  if (arts === undefined) return { ...B, lecture: true, ventes: undefined, ca: undefined, favoris: undefined, temps: undefined };
  const A = Array.isArray(arts) ? arts.filter((x) => x && dans(Number(x.ts), B.de, B.a)) : null;
  const R = A ? resume(A) : null;
  const AF = envois === undefined ? undefined : (A && Array.isArray(envois) ? ventesApresFavoris({ envois, arts: A, de: B.de, a: B.a }) : null);
  const ventes = R ? R.n : null;
  const ca = R ? { valeur: R.ca.valeur, partiel: !!R.ca.partiel, k: R.ca.k, n: R.ca.n } : null;
  const favoris = AF === undefined ? undefined : AF ? { valeur: AF.n, envoyes: AF.envoyes, verifies: AF.verifies, aVerifier: AF.aVerifier || 0, auMoins: !!AF.auMoins } : null;
  const reps = journal ? compteDans(journal.republications, B.de, B.a) : null;
  const bais = journal ? compteDans(journal.baisses, B.de, B.a) : null;
  const temps = tempsMois({ ventes, envoyes: AF ? AF.envoyes : null, republications: reps, baisses: bais });
  return { ...B, lecture: false, ventes, ca, favoris, temps };
}

// Une durée lisible (tr reçu en paramètre) : « 6 h », « 5 h 30 », « 45 min ».
export function texteDuree(arrondi, tr) {
  if (!arrondi) return '—';
  if (!arrondi.h) return tr('bilanPartage.min', { n: arrondi.m });
  return arrondi.m ? tr('bilanPartage.hm', { h: arrondi.h, m: arrondi.m }) : tr('bilanPartage.h', { n: arrondi.h });
}

// LES LIGNES DE L'IMAGE — rien d'autre n'est dessiné. `montant(v)` : le format monétaire de l'app. Chaque ligne :
// { cle, lib, val } ; « pas su » = « — » ; `montants` faux ⇒ aucune ligne d'argent.
export function lignesImage(bilan, { tr, montant = (v) => String(v), montants = true, titreMois = '' } = {}) {
  if (!bilan || bilan.lecture) return null;
  const T = bilan.temps;
  const L = [
    { cle: 'temps', lib: tr('bilanPartage.l.temps'), val: T && T.arrondi ? (T.partiel ? tr('bilanPartage.auMoins', { v: texteDuree(T.arrondi, tr) }) : texteDuree(T.arrondi, tr)) : '—', note: tr('bilanPartage.estimation') },
    { cle: 'ventes', lib: tr('bilanPartage.l.ventes'), val: bilan.ventes == null ? '—' : String(bilan.ventes) },
    { cle: 'favoris', lib: tr('bilanPartage.l.favoris'), val: bilan.favoris == null ? '—' : bilan.favoris.auMoins ? tr('bilanPartage.auMoins', { v: String(bilan.favoris.valeur) }) : String(bilan.favoris.valeur) },
  ];
  if (montants) {
    const c = bilan.ca;
    L.push({ cle: 'vendu', lib: tr('bilanPartage.l.vendu'), val: !c || c.valeur == null ? '—' : c.partiel ? tr('bilanPartage.auMoins', { v: montant(c.valeur) }) : montant(c.valeur) });
  }
  return { titre: tr('bilanPartage.image.titre'), mois: titreMois, lignes: L, pied: 'vrm.center' };
}

// LA PHRASE À PARTAGER (le texte qui accompagne l'image) : seulement ce qui est su.
export function phraseBilan(bilan, { tr } = {}) {
  if (!bilan || bilan.lecture) return '';
  const T = bilan.temps;
  const parts = [];
  if (T && T.arrondi && T.minutes > 0) parts.push(tr(T.partiel ? 'bilanPartage.p.tempsAuMoins' : 'bilanPartage.p.temps', { d: texteDuree(T.arrondi, tr) }));
  if (bilan.ventes != null) {
    const v = tr('bilanPartage.p.ventes', { n: bilan.ventes });
    parts.push(bilan.favoris && bilan.favoris.valeur > 0 ? v + ' ' + tr('bilanPartage.p.dontFavoris', { n: bilan.favoris.valeur }) : v);
  }
  return parts.length ? parts.join(', ') + '.' : '';
}

// ── UNE FOIS PAR MOIS, DANS L'APP (22 déc., ajout de Julien relayé : « une fois par mois, dans l'app ») ─────────────────
// Du 1er au 10 du mois, Aujourd'hui montre UNE rangée « Ton bilan de {mois} » (src/natif/RappelBilanMois.jsx), tant
// qu'il ne l'a pas ouverte. Son toucher ouvre Statistiques → Mes chiffres → la feuille du MOIS DERNIER (aucun chiffre neuf :
// `bilanMois` ci-dessus). Ouverte ⇒ plus rien jusqu'au mois suivant ; après le 10, plus rien (jamais une carte qui insiste).
// `vu` : la clé 'AAAA-MM' du dernier mois ouvert (rangée sur CET appareil). Rend la clé du mois à proposer, ou null.
export const CLE_BILAN_VU = 'vrm_bilan_mois_vu';
export const CLE_BILAN_OUVRIR = 'vrm_bilan_mois_ouvrir';
export const JOUR_MAX_RAPPEL = 10;
export const cleMois = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
export function bilanAProposer({ maintenant = Date.now(), vu = null } = {}) {
  const d = new Date(maintenant);
  if (!Number.isFinite(d.getTime()) || d.getDate() > JOUR_MAX_RAPPEL) return null;
  const k = cleMois(bornesMois('precedent', maintenant).de);
  return vu === k ? null : k;
}
// La demande d'ouverture posée par la rangée et lue par Statistiques : valable 10 minutes (jamais une feuille qui s'ouvre
// seule des jours plus tard).
export function demandeValide(dem, maintenant = Date.now()) {
  if (!dem || typeof dem !== 'object' || typeof dem.k !== 'string' || !Number.isFinite(Number(dem.t))) return null;
  const age = maintenant - Number(dem.t);
  return age >= 0 && age <= 10 * 60 * 1000 ? dem.k : null;
}
