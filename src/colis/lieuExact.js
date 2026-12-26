// ── LE LIEU EXACT D'UN POINT « À RETIRER » (22 déc. 2026, retrait-lieu-exact) ──────────────────────────────────────────────────
// Julien : « chaque carte doit montrer le lieu EXACT : le nom du commerce ou du casier, l'adresse complète, la ville, les horaires,
// avec un bouton Itinéraire ». Pure, sans import d'écran : l'écran Achats (AchatsV3), le banc `retraits-lieu-exact` et
// `audit-retrait-lieu-exact` lisent la même règle.
//
// Ce qui est montré vient de ce qui a été LU, jamais deviné :
//   · le NOM : le commerce ou le casier (`enteteDuPoint`, jamais le réseau « Point Chronopost ») ;
//   · l'ADRESSE : la rue lue, puis « code postal ville » (le point de `pointsARetirer`, qui a déjà pris l'adresse du transporteur du
//     MÊME n° quand elle est plus fraîche — api/_lib/suivi-colis.js `fusionTransporteur`) ;
//   · la SOURCE : 'transporteur' si un colis du point a pris son lieu sur le site du transporteur (`lieuSource`/`lieuDuTransporteur`),
//     sinon 'email', sinon 'vinted' (la conversation ou la commande Vinted) ; rien lu ⇒ null ;
//   · l'ÉCART : l'e-mail et le transporteur ne disent pas le même point (`lieuEcart`) ou pas la même date limite (`limiteEcart`) :
//     les deux valeurs sont rendues pour que l'écran le DISE, avec celle qui a gagné (la lecture la plus fraîche) ;
//   · l'ITINÉRAIRE : un lien universel (Plans sur Apple, Google Maps ailleurs), sans clé ; seulement avec une adresse LUE (rue ou
//     code postal) ou un repère sûr — jamais sur un nom seul ;
//   · ce qui MANQUE est nommé (`manque` : 'adresse', 'horaires') : l'écran dit « adresse pas lue », jamais un blanc muet.
import { enteteDuPoint, lisibleVille } from './enteteRetrait.js';
import { horairesDuPoint, etatOuverture, phraseOuverture, horairesDuJour, texteHoraires } from '../../api/_lib/horaires-relais.js';
import { lienSuivi } from '../../api/_lib/suivi-colis.js';
import { cleTransporteur } from '../transporteursVisuels.js';

const propre = (s) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
const ligneDe = (x) => (x && x.src && x.src.t) || null;

export function sourceDuLieu(g) {
  const colis = (g && g.colis) || (g && g.p && g.p.arrives) || [];
  let email = false, vinted = false;
  for (const x of colis) {
    const t = ligneDe(x);
    // le colis lui-même : son lieu complété par le suivi du transporteur (`lieuComplete`, src/relaisColis.js, Comptabilite.jsx)
    if ((x && x.lieuComplete === 'transporteur') || (t && (t.lieuSource === 'transporteur' || t.lieuDuTransporteur))) return 'transporteur';
    if (t && propre(t.lieu)) email = true;
    if (!t && x && x.src && x.src.o) vinted = true;
  }
  return email ? 'email' : vinted ? 'vinted' : null;
}

export function ecartsDuPoint(g) {
  const colis = (g && g.colis) || (g && g.p && g.p.arrives) || [];
  const out = [];
  for (const x of colis) {
    const t = ligneDe(x);
    if (!t) continue;
    const e = t.lieuEcart;
    if (e && propre(e.email) && propre(e.transporteur) && !out.some((o) => o.sorte === 'lieu')) out.push({ sorte: 'lieu', email: propre(e.email), transporteur: propre(e.transporteur), gagne: e.gagne === 'email' ? 'email' : 'transporteur' });
    const d = t.limiteEcart;
    if (d && /^\d{4}-\d{2}-\d{2}/.test(String(d.email || '')) && /^\d{4}-\d{2}-\d{2}/.test(String(d.transporteur || '')) && !out.some((o) => o.sorte === 'limite')) out.push({ sorte: 'limite', email: String(d.email).slice(0, 10), transporteur: String(d.transporteur).slice(0, 10), gagne: d.gagne === 'email' ? 'email' : 'transporteur' });
  }
  return out;
}

// Le lien « Itinéraire » : le repère sûr d'abord, sinon « nom, adresse » ; une adresse LUE est exigée (rue ou code postal).
export function lienItineraireLieu(p, { apple = false } = {}) {
  if (!p) return '';
  const r = p.repere && Number.isFinite(Number(p.repere.lat)) && Number.isFinite(Number(p.repere.lon)) ? `${Number(p.repere.lat)},${Number(p.repere.lon)}` : '';
  const rue = propre(p.rue), cp = /^\d{5}$/.test(propre(p.cp)) ? propre(p.cp) : '';
  const adresse = propre(p.adresse) || [rue, [cp, propre(p.ville)].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const adresseLue = !!(rue || cp || /\b\d{5}\b/.test(adresse));
  const cible = r || (adresseLue ? [propre(p.nom), adresse].filter(Boolean).join(', ') : '');
  if (!cible) return '';
  return apple ? `https://maps.apple.com/?daddr=${encodeURIComponent(cible)}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cible)}`;
}

// (23 déc., Julien : « je sais toujours pas où aller ») ADRESSE PAS REÇUE, MAIS LE COMMERCE ET LA VILLE SONT LUS : « Itinéraire » sur
// « Commerce, Ville » — seulement SANS AMBIGUÏTÉ : le nom est un COMMERCE (jamais le réseau « Point Chronopost », `enteteDuPoint`),
// la ville est lue, l'e-mail et le transporteur ne se contredisent pas sur le lieu (`lieuEcart`), et le point n'est pas « inconnu ».
// Sinon '' : rien plutôt qu'un plan vers le mauvais commerce. (Une adresse lue passe toujours par `lienItineraireLieu`.)
export function lienItineraireNomVille(g, { apple = false } = {}) {
  if (!g || g.inconnu || !g.p) return '';
  const e = enteteDuPoint(g);
  if (!e.commerce || !e.ville || e.manque) return '';
  if (ecartsDuPoint(g).some((x) => x.sorte === 'lieu')) return '';
  const cible = `${e.commerce}, ${e.ville}`;
  return apple ? `https://maps.apple.com/?daddr=${encodeURIComponent(cible)}` : `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(cible)}`;
}

// (23 déc.) LE GESTE QUI DONNE L'ADRESSE quand elle n'est pas reçue : la page de suivi DU TRANSPORTEUR (`lienSuivi`, site: true —
// Chronopost, Mondial Relay, Vinted Go), sur le n° de suivi d'un colis de CE point. Jamais une recherche web présentée comme le
// transporteur ; aucun n° ou transporteur pas su ⇒ null (l'écran ne propose rien).
export function suiviDuPoint(g) {
  const colis = (g && g.colis) || (g && g.p && g.p.arrives) || [];
  for (const x of colis) {
    if (!x) continue;
    const t = ligneDe(x);
    const n = String(x.suiviColis || (t && (t.suivi || t.su)) || '').trim();
    const k = (x.transp && !x.trInconnu && x.transp.cle) || cleTransporteur(x.transporteur || (t && t.carrier) || '') || '';
    if (!n || !k) continue;
    const l = lienSuivi(k, n);
    if (l && l.site) return { url: l.url, transporteur: k };
  }
  return null;
}

// `g` : un groupe de `grouperParPointTransporteur` ; `horaires` : la phrase d'ouverture LUE (calculée par l'écran), '' sinon.
export function lieuExactDuPoint(g, { horaires = '', apple = false } = {}) {
  const p = g && !g.inconnu ? g.p || null : null;
  const e = enteteDuPoint(g);
  if (!p) return { nom: '', rue: '', cpVille: '', ville: '', horaires: '', source: null, ecarts: [], itineraire: '', itineraireSur: '', suivi: suiviDuPoint(g), manque: ['adresse', 'horaires'], entete: e };
  const rue = propre(p.rue);
  const cp = /^\d{5}$/.test(propre(p.cp)) ? propre(p.cp) : '';
  const ville = lisibleVille(p.ville);
  let cpVille = [cp, ville].filter(Boolean).join(' ');
  // Une adresse écrite d'un bloc (sans rue ni CP séparés) : gardée telle quelle, sans le nom qu'elle répète.
  let rueAff = rue;
  if (!rue && !cp && propre(p.adresse)) { rueAff = propre(p.adresse); cpVille = ''; }
  // (23 déc., « je sais toujours pas où aller ») Une VILLE seule n'est pas une adresse (elle est déjà dans l'en-tête) : sans rue ni
  // code postal, « Adresse pas reçue » et le geste qui la donne — jamais la ville répétée comme si c'était une adresse.
  if (!rueAff && !cp) cpVille = '';
  const h = propre(horaires);
  const manque = [];
  if (!rueAff && !cpVille) manque.push('adresse');
  if (!h) manque.push('horaires');
  const parAdresse = lienItineraireLieu(p, { apple });
  const parNom = parAdresse ? '' : lienItineraireNomVille(g, { apple });
  return { nom: e.commerce, rue: rueAff, cpVille, ville, horaires: h, source: sourceDuLieu(g), ecarts: ecartsDuPoint(g), itineraire: parAdresse || parNom,
    itineraireSur: parAdresse ? 'adresse' : parNom ? 'nom-ville' : '', suivi: manque.includes('adresse') ? suiviDuPoint(g) : null, manque, entete: e };
}

// Les horaires LUS du point (e-mail ou transporteur des colis de CE point, le plus frais), dits comme les cartes d'avant
// (« ouvert maintenant · ferme à 19 h · aujourd'hui 8 h–19 h »), à l'heure de Paris (api/_lib/horaires-relais.js). Pas lus ⇒ ''.
export function horairesLusDuPoint(g, maintenant = Date.now()) {
  try {
    const colis = (g && g.colis) || (g && g.p && g.p.arrives) || [];
    const l = colis.map((x) => { const t = ligneDe(x); return t && t.horaires ? { horaires: t.horaires, ms: Date.parse((t.horairesDuTransporteur && t.horairesAt) || t.emailAt || t.receivedAt || '') } : null; }).filter(Boolean);
    const h = l.length ? horairesDuPoint(l, (c) => c.ms) : null;
    if (!h) return '';
    const e = etatOuverture(h, maintenant), jour = horairesDuJour(h, maintenant);
    if (e && e.ouvert && /^(?:minuit|0 h(?: 0\d)?)–(?:23 h 5\d|minuit)$/.test(jour)) return '24 h/24';
    return [phraseOuverture(e) || (e ? '' : texteHoraires(h)), jour].filter(Boolean).join(' · ');
  } catch (_) { return ''; }
}

// L'ouverture LUE du point (les mêmes horaires, le plus frais), telle quelle : { ouvert, fermeA, ouvreA, dans, jour, toujours } ou null.
export function ouvertureLueDuPoint(g, maintenant = Date.now()) {
  try {
    const colis = (g && g.colis) || (g && g.p && g.p.arrives) || [];
    const l = colis.map((x) => { const t = ligneDe(x); return t && t.horaires ? { horaires: t.horaires, ms: Date.parse((t.horairesDuTransporteur && t.horairesAt) || t.emailAt || t.receivedAt || '') } : null; }).filter(Boolean);
    const h = l.length ? horairesDuPoint(l, (c) => c.ms) : null; if (!h) return null;
    const e = etatOuverture(h, maintenant); if (!e) return null;
    return { ...e, toujours: !!e.ouvert && /^(?:minuit|0 h(?: 0\d)?)–(?:23 h 5\d|minuit)$/.test(horairesDuJour(h, maintenant)) };
  } catch (_) { return null; }
}
export { heureDite } from '../../api/_lib/horaires-relais.js';
