// ── LES NOMBRES DES CASES D'UN ESPACE DE SITE (17 déc., onglet-vinted-carre) ──────────────────────────────────────────────
// Module PUR : il LIT les publications de leurs propriétaires, il ne compte rien (§5, une règle par notion). Trois états :
// `undefined` (on lit) · `null` (pas su : « — ») · un nombre. Jamais 0 pour « pas su ».
//   ventes    `vrm_colis_aposter[site]` (Colis, src/ecrans/Comptabilite.jsx) — frais selon `publicationColisFraiche`, la règle
//             du badge de Ventes ; pas de publication ⇒ on lit encore ; trop vieille ou site illisible (`null`) ⇒ pas su.
//   achats    `vrm_colis_retirer.total` (Vinted) — la règle du badge d'Achats (`lireRetraitsBadge`, App.jsx : moins de 12 h).
//             Achats · Vinted est l'écran qui montre TOUS les retraits (src/retirerSite.js, « sans filtre ») : même nombre.
//   messages  Vinted : les non lues de la coque (`vivants.nonLus`).
//   annonces  Vinted : `vivants.online` ; Leboncoin, Vestiaire : le nombre publié par SA liste (src/plateformes/nombresAnnonces.js).
//   favoris, republier : pas de nombre (rien ne le possède) — la case reste, sans chiffre.
import { publicationColisFraiche } from '../design/carteChiffres.js';

const RETIRER_MAX_MS = 12 * 3600000;
const nb = (v) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : v === undefined ? undefined : null);

// `pret` : la base est arrivée (`onCloudReady`) — une publication encore absente ne viendra plus d'elle seule ⇒ pas su.
export function nombresEspace(site, { aposter, retirer, annonces = {}, online, nonLus, pret = false } = {}, maintenant = Date.now()) {
  const out = {};
  const absente = pret ? null : undefined;
  // À envoyer : la part de CE site dans la publication de Colis.
  if (aposter === undefined || aposter === null) out.ventes = absente;
  else if (!publicationColisFraiche(aposter, maintenant)) out.ventes = null;
  else out.ventes = nb(aposter[site] === undefined ? null : aposter[site]);
  if (site === 'vinted') {
    out.achats = retirer == null ? absente : (Number.isFinite(retirer.total) && maintenant - (Number(retirer.at) || 0) < RETIRER_MAX_MS ? retirer.total : null);
    out.messages = nb(nonLus);
    out.annonces = nb(online);
  } else {
    const a = annonces && Object.prototype.hasOwnProperty.call(annonces, site) ? annonces[site] : undefined;
    out.annonces = a === undefined ? null : nb(a);
  }
  return out;
}

// Ce qu'une case écrit : son état, le texte du chiffre (« 1 234 », espace fine insécable), la clé de son unité.
const UNITES = { ventes: 'esc.u.ventes', achats: 'esc.u.achats', messages: 'esc.u.messages', annonces: 'esc.u.annonces' };
const FINE = '\u202f';
export const texteNombre = (n) => String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, FINE);
export function chiffreCase(cle, n) {
  if (!UNITES[cle]) return { etat: 'sans', texte: '', unite: '', n: null };
  if (n === undefined) return { etat: 'lecture', texte: '', unite: UNITES[cle], n: null };
  if (n === null || !Number.isFinite(n)) return { etat: 'passu', texte: '—', unite: UNITES[cle], n: null };
  return { etat: 'lu', texte: texteNombre(n), unite: UNITES[cle], n };
}
