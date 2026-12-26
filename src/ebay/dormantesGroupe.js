// ════════════════════════════════════════════════════════════════════════════
//  eBAY › QUI DORMENT ET MODIFIER PLUSIEURS (9 déc. 2026, lot ebay-dormantes-groupe) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien : « Vas-y fais tout » (inspiré de Nifty, Vendoo, List Perfectly). Deux gestes, toujours SON choix et SON
// toucher, jamais seuls :
//   1 · RECRÉER une annonce qui dort : en ligne depuis N jours (30 par défaut), aucune vente ⇒ sur SA case et SA
//       confirmation, VRM la TERMINE puis la REMET EN VENTE telle quelle (RelistFixedPriceItem, l'identifiant seul :
//       même fiche, photos, prix, livraison gérée par eBay, SKU `VRM-{n°}` recopié par eBay — le N° ne change jamais).
//       Une nouvelle annonce : ses observateurs sont perdus (dit dans la confirmation). Aucun automatisme : la
//       « remise en vente des invendus » (E4) ne couvre que les annonces DÉJÀ terminées, pas celles en ligne.
//   2 · MODIFIER PLUSIEURS annonces : prix (un montant ou un %), quantité, délai d'envoi, un texte ajouté en fin
//       de description ; aperçu avant/après par annonce, puis une par une, résultat ligne par ligne.
//       Le prix passe TOUJOURS par la garde (src/gardePrix.js) : sous le plancher (prix mini, sinon ta règle générale)
//       ⇒ refusé, même confirmé ; une chute ou un ×10 ⇒ à confirmer au centime près.
// Ce module ne fait AUCUN appel : l'écran (src/ebay/DormantesGroupeEbay.jsx) et le serveur
// (api/_lib/ebay-dormantes.js) l'importent ; scripts/audit-ebay-dormantes-groupe.cjs l'exécute.
// ════════════════════════════════════════════════════════════════════════════
import { gardePrixRegle } from '../gardePrix.js';

export const DORMANT_JOURS = Object.freeze([14, 30, 60, 90]);
export const DORMANT_DEFAUT = 30;
export const DELAIS_ENVOI = Object.freeze([1, 2, 3, 5, 10]);   // jours ouvrés (DispatchTimeMax)
export const GROUPE_MAX = 25;                                   // annonces par modification
export const RECREER_MAX = 25;                                  // annonces par recréation (une requête chacune)
export const TEXTE_MAX = 1000;
export const QUANTITE_MAX = null;   // (22 déc.) aucun plafond VRM : seule la limite d'eBay compte
export const PCT_BORNES = Object.freeze([-90, 100]);
const JOUR = 86400000;

const entier = (v) => { const s = String(v == null ? '' : v).trim(); return /^-?\d{1,6}$/.test(s) ? Number(s) : null; };
// Des euros tapés (« 45 », « 45,50 ») en centimes, sinon null.
export const centimesTapes = (v) => {
  const s = String(v == null ? '' : v).trim().replace(',', '.');
  if (!/^\d{1,6}(?:\.\d{1,2})?$/.test(s)) return null;
  const n = Math.round(Number(s) * 100);
  return n > 0 ? n : null;
};

// ── QUI DORT ? ───────────────────────────────────────────────────────────────
// Jours en ligne depuis la mise en ligne LUE chez eBay (StartTime) ; null = pas su (jamais 0).
export function joursEnLigne(debut, maintenant = Date.now()) {
  const t = Date.parse(String(debut || ''));
  if (!Number.isFinite(t) || t > maintenant + 3600000) return null;
  return Math.floor((maintenant - t) / JOUR);
}
export const joursDormant = (v) => (DORMANT_JOURS.includes(Number(v)) ? Number(v) : DORMANT_DEFAUT);
// Une annonce dort si eBay dit 0 vente ET qu'elle est en ligne depuis au moins `jours`. Une vente pas lue (null)
// n'est pas « 0 » : l'annonce est montrée « ventes pas lues », jamais proposée à recréer d'office.
export function etatDormant(a, jours, maintenant = Date.now()) {
  const j = joursEnLigne(a && a.debut, maintenant);
  if (j == null) return { dort: false, raison: 'debut-pas-lu', jours: null };
  if (j < jours) return { dort: false, raison: 'recente', jours: j };
  if (a.vendus == null) return { dort: false, raison: 'ventes-pas-lues', jours: j };
  if (a.vendus > 0) return { dort: false, raison: 'a-vendu', jours: j };
  return { dort: true, raison: '', jours: j };
}
// La liste, la plus ancienne d'abord. `jours` 0 ⇒ toutes les annonces en ligne (pour « Modifier plusieurs »).
export function dormantesDe(annonces, { jours = DORMANT_DEFAUT, maintenant = Date.now() } = {}) {
  const out = [];
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || !a.itemId) continue;
    const e = jours === 0 ? { dort: true, raison: '', jours: joursEnLigne(a.debut, maintenant) } : etatDormant(a, jours, maintenant);
    if (jours === 0 || e.dort || e.raison === 'ventes-pas-lues') out.push({ ...a, jours: e.jours, dort: e.dort, raisonDort: e.raison });
  }
  return out.sort((x, y) => (y.jours ?? -1) - (x.jours ?? -1) || String(x.itemId).localeCompare(String(y.itemId)));
}
// Peut-on la proposer à recréer ? Une identité (le N° lu dans son SKU) et 0 vente LUE. Jamais par titre.
export const recreable = (a) => !!(a && a.num && a.dort === true);

// ── MODIFIER PLUSIEURS ───────────────────────────────────────────────────────
// `changes` : { prix: { mode: 'montant' | 'pct', valeur } | null, quantite, delai, texte } (vide = inchangé).
export function changesNormaux(c) {
  const x = c && typeof c === 'object' ? c : {};
  const out = { prix: null, quantite: null, delai: null, texte: '' };
  if (x.prix && typeof x.prix === 'object' && ['montant', 'pct'].includes(x.prix.mode) && String(x.prix.valeur ?? '').trim() !== '') out.prix = { mode: x.prix.mode, valeur: String(x.prix.valeur).trim() };
  if (String(x.quantite ?? '').trim() !== '') out.quantite = String(x.quantite).trim();
  if (String(x.delai ?? '').trim() !== '') out.delai = String(x.delai).trim();
  if (typeof x.texte === 'string' && x.texte.trim()) out.texte = x.texte.trim();
  return out;
}
export const aDesChanges = (c) => { const n = changesNormaux(c); return !!(n.prix || n.quantite != null || n.delai != null || n.texte); };
// Le prix d'après (centimes) : un montant tapé, ou le prix lu ± x % (arrondi au centime). null = illisible.
export function prixApres(prix, avantC) {
  if (!prix) return null;
  if (prix.mode === 'montant') return centimesTapes(prix.valeur);
  const k = entier(String(prix.valeur).replace(/^\+/, '').replace('−', '-'));
  if (k == null || k === 0 || k < PCT_BORNES[0] || k > PCT_BORNES[1] || !Number.isInteger(avantC) || avantC <= 0) return null;
  return Math.round(avantC * (100 + k) / 100);
}
// Le texte ajouté, tel qu'il part dans la description (HTML d'eBay) : échappé, retours à la ligne gardés.
export function blocTexte(texte) {
  const t = String(texte || '').trim().slice(0, TEXTE_MAX);
  if (!t) return '';
  const e = t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  return '<p>' + e.replace(/\r?\n/g, '<br>') + '</p>';
}
export const dejaAjoute = (description, texte) => { const b = blocTexte(texte); return !!b && String(description || '').trimEnd().endsWith(b); };

// UNE LIGNE (l'aperçu ET la route : la même règle). `lu` = ce qu'eBay rend de l'annonce :
//   { prixC, quantite (disponible), delai, description (null = pas lue), num }
// `plancher` = { c, de } ou null ; `plancherEtat` = 'ok' | 'absent' | 'perime' | 'pas-su' (la publication des
// planchers) ; `confirmeC` = le prix qu'il a confirmé (la garde). Rend :
//   { ok, aConfirmer, refus: [{ champ, raison, … }], apres: { prixC?, quantite?, delai?, texte? }, champs, garde }
// Une ligne avec UN refus n'envoie RIEN (jamais une annonce à moitié modifiée).
export function ligneGroupe({ lu, changes, plancher = null, plancherEtat = 'ok', confirmeC = null }) {
  const c = changesNormaux(changes);
  const refus = [], apres = {}, champs = [];
  let aConfirmer = false, garde = null;
  if (!lu || typeof lu !== 'object') return { ok: false, aConfirmer: false, refus: [{ champ: 'annonce', raison: 'pas-lue' }], apres, champs, garde };
  if (c.prix) {
    const v = prixApres(c.prix, lu.prixC);
    if (!Number.isInteger(lu.prixC) || lu.prixC <= 0) refus.push({ champ: 'prix', raison: 'prix-pas-lu' });
    else if (v == null) refus.push({ champ: 'prix', raison: 'prix-illisible' });
    else if (!lu.num) refus.push({ champ: 'prix', raison: 'sans-numero' });
    else if (plancherEtat !== 'ok') refus.push({ champ: 'prix', raison: 'plancher-pas-lu' });
    else if (v !== lu.prixC) {
      garde = gardePrixRegle({ prixC: v, actuelC: lu.prixC, plancher, mode: 'main', confirmeC });
      // Le PLANCHER ne se franchit jamais, même confirmé.
      if (garde.raisons.includes('plancher')) refus.push({ champ: 'prix', raison: 'sous-plancher', apresC: v, plancherC: garde.plancherC });
      else if (garde.raisons.includes('zero') || garde.bloque) refus.push({ champ: 'prix', raison: 'garde', apresC: v });
      else { apres.prixC = v; champs.push('prix'); if (!garde.ok) aConfirmer = true; }
    }
  }
  if (c.quantite != null) {
    const q = entier(c.quantite);
    if (q == null || !Number.isSafeInteger(q) || q < 1 || (QUANTITE_MAX != null && q > QUANTITE_MAX)) refus.push({ champ: 'quantite', raison: 'quantite' });
    else if (!Number.isInteger(lu.quantite)) refus.push({ champ: 'quantite', raison: 'quantite-pas-lue' });
    else if (q !== lu.quantite) { apres.quantite = q; champs.push('quantite'); }
  }
  if (c.delai != null) {
    const d = entier(c.delai);
    if (d == null || !DELAIS_ENVOI.includes(d)) refus.push({ champ: 'delai', raison: 'delai' });
    else if (d !== lu.delai) { apres.delai = d; champs.push('delai'); }
  }
  if (c.texte) {
    if (c.texte.length > TEXTE_MAX) refus.push({ champ: 'texte', raison: 'texte-long' });
    // Une description PAS LUE n'est jamais remplacée par le seul texte ajouté (elle serait effacée).
    else if (typeof lu.description !== 'string' || !lu.description.trim()) refus.push({ champ: 'texte', raison: 'description-pas-lue' });
    else if (!dejaAjoute(lu.description, c.texte)) {
      const neuve = lu.description.trimEnd() + blocTexte(c.texte);
      if (neuve.length > 100000) refus.push({ champ: 'texte', raison: 'texte-long' });
      else { apres.texte = c.texte; champs.push('texte'); }
    }
  }
  const ok = refus.length === 0 && champs.length > 0;
  return { ok, aConfirmer: ok && aConfirmer, refus, apres, champs, garde, inchangee: refus.length === 0 && champs.length === 0 };
}

// ── SANS VUE NI OBSERVATEUR DEPUIS 30 JOURS (11 déc. 2026, lot ebay-apres-vente) ──────────────────────────────
// eBay rend les deux chiffres PAR ANNONCE : les observateurs (`WatchCount` de GetMyeBaySelling) et les vues des 30 derniers
// jours (Analytics `traffic_report`, LISTING_VIEWS_TOTAL). Une annonce n'est « sans vue ni observateur » que si les DEUX sont
// LUS et valent 0 ; l'un des deux pas dit (annonce absente du rapport, `WatchCount` absent) ⇒ null (« pas su »), jamais
// « 0 vue ». Le rapport couvre 30 jours : le critère ne se juge que sur 30 jours (`VUES_JOURS`).
export const VUES_JOURS = 30;
export function sansVueNiObservateur(a, vues) {
  if (!a) return null;
  const v = vues && typeof vues === 'object' && Number.isInteger(vues[a.itemId]) ? vues[a.itemId] : null;
  const o = Number.isInteger(a.observateurs) ? a.observateurs : null;
  if ((v != null && v > 0) || (o != null && o > 0)) return false;
  if (v == null || o == null) return null;
  return true;
}
// La liste du critère : { liste, pasSu } — `vues` null (rapport pas rendu) ⇒ null (rien n'est dit « sans vue »).
export function sansVueDe(annonces, vues) {
  if (!vues || typeof vues !== 'object') return null;
  const liste = [], pasSu = [];
  for (const a of Array.isArray(annonces) ? annonces : []) {
    if (!a || a.dort !== true || !(Number.isInteger(a.jours) && a.jours >= VUES_JOURS)) continue;
    const s = sansVueNiObservateur(a, vues);
    if (s === true) liste.push(a); else if (s === null) pasSu.push(a);
  }
  return { liste, pasSu };
}
