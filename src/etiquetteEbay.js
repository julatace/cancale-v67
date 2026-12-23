// ════════════════════════════════════════════════════════════════════════════
//  L'ÉTIQUETTE eBAY DANS COLIS (4 déc., chantier F3 `bordereau-ebay`, extension 5.538 `etiquetteebay`)
//
//  §2.8 (11 oct., mot pour mot) : « pour ebay on est d'accord c'est l'acheteur qui paye le bordereau ». Son compte est
//  en livraison GÉRÉE par eBay : l'acheteur paie le port à eBay, eBay fournit l'étiquette PRÉPAYÉE. VRM n'en achète
//  JAMAIS : il la RÉCUPÈRE et l'imprime avec les bordereaux Vinted (« Imprimer N bordereaux »), tamponnée de son N°.
//
//  Deux sources, par le SEUL n° de commande eBay (§5, jamais le titre) :
//   · l'e-mail d'eBay qui porte le PDF (`email_bordebay_{n°}`, api/email-inbound.js) — d'abord ;
//   · l'extension, sur SON toucher « Récupérer le bordereau » (`ebay_label_{n°}`, background.js
//     `etiquetteEbayCommande`) : la page d'expédition de CETTE commande lue, le PDF existant téléchargé (GET).
//  Le PDF n'est jamais lu à la liste (§4.4) : on projette `meta->>_pdf`, l'octet ne part qu'à l'impression.
// ════════════════════════════════════════════════════════════════════════════
import { PREFIXE_ETIQUETTE_EBAY, PREFIXE_ETIQUETTE_EBAY_EXT, ORDRE_EBAY } from '../api/_lib/ebay-livraison.js';
// (22 déc., ebay-poli) La TROISIÈME source : l'étiquette ACHETÉE chez eBay sur SON toucher (réglage allumé, api/_lib/ebay-etiquette-achat.js),
// rangée `ebay_achat_label_{n°}` dans la même forme que l'e-mail (pdfB64) — elle s'imprime avec les autres bordereaux.
export const PREFIXE_ETIQUETTE_EBAY_ACHAT = 'ebay_achat_label_';
import { tr } from './i18n/index.js';

// La lecture des deux sources, projetée (aucun PDF).
export const REQUETE_ETIQUETTES_EBAY = `or=(id.like.${PREFIXE_ETIQUETTE_EBAY}*,id.like.${PREFIXE_ETIQUETTE_EBAY_EXT}*,id.like.${PREFIXE_ETIQUETTE_EBAY_ACHAT}*)&select=id,pdf:meta->>_pdf,suivi:meta->>suiviPdf,transporteur:meta->>transporteurPdf`;

const porteUnPdf = (v) => v === true || (typeof v === 'string' && v !== '' && v !== 'false');

// Les lignes lues ⇒ { [n° de commande]: { id, source, suivi, transporteur } }. `null` si la lecture a raté (« pas su »
// n'est pas « aucune étiquette »). L'e-mail gagne sur l'extension pour la même commande ; une ligne sans PDF ne compte
// pas ; une ligne de l'extension ne vaut que sous un n° de commande eBay bien formé (elle n'en écrit pas d'autre).
export function etiquettesEbayDesLignes(lignes) {
  if (!Array.isArray(lignes)) return null;
  const out = {};
  for (const x of lignes) {
    const id = String((x && x.id) || '');
    let source = null, k = '';
    if (id.startsWith(PREFIXE_ETIQUETTE_EBAY)) { source = 'email'; k = id.slice(PREFIXE_ETIQUETTE_EBAY.length); }
    else if (id.startsWith(PREFIXE_ETIQUETTE_EBAY_ACHAT)) { source = 'achat'; k = id.slice(PREFIXE_ETIQUETTE_EBAY_ACHAT.length); if (!ORDRE_EBAY.test(k)) continue; }
    else if (id.startsWith(PREFIXE_ETIQUETTE_EBAY_EXT)) { source = 'extension'; k = id.slice(PREFIXE_ETIQUETTE_EBAY_EXT.length); if (!ORDRE_EBAY.test(k)) continue; }
    if (!source || !k || !porteUnPdf(x.pdf)) continue;
    if (out[k] && out[k].source === 'email') continue;
    out[k] = { id, source, suivi: String(x.suivi || ''), transporteur: String(x.transporteur || '') };
  }
  return out;
}

// Le bouton « Récupérer le bordereau » n'apparaît que si CE navigateur a une extension qui sait le faire, à jour
// (`extSait('etiquetteebay') === 'ok'`), pour une commande eBay bien formée qui n'a pas encore d'étiquette. Sinon :
// le lien vers la page d'expédition eBay reste (rien de promis à une extension absente ou en retard).
export function peutRecupererEtiquetteEbay({ sait, orderId, aDeja }) {
  return sait === 'ok' && !aDeja && ORDRE_EBAY.test(String(orderId || ''));
}

// Les raisons rendues par l'extension (codes de `RAISONS_ETIQ_EBAY`), dites dans la langue de l'app.
const CODES = ['page-muette', 'captcha', 'connexion', 'achat', 'commande', 'compte', 'introuvable', 'ambigu', 'pas-pdf', 'adresse', 'ecriture', 'annule', 'delai', 'onglet', 'en-cours', 'plafond', 'lecture', 'stockage', 'marche', 'invalide'];
// (23 déc.) `autorisation-ebay` : l'autorisation eBay facultative de l'extension n'est pas donnée (src/autorisationEbay.js).
export const raisonEtiquetteEbay = (code, brute) => (String(code || '') === 'autorisation-ebay' ? tr('ebayAut.raison') : CODES.includes(String(code || '')) ? tr('eb9.r.' + code) : (brute ? String(brute) : tr('eb9.echec')));

// LE GESTE (sur SON toucher). Dépendances données par l'écran : `envoyer(msg, ms)` (vmrCmd), `attendreFin(jobId, ms)`
// (rend la dernière étape connue du travail, ou null), `relire()` (relit les étiquettes), `dire(texte)` (toast).
// Rend { etat } : 'muette' · 'refus' · 'deja' · 'fait' · 'echec' · 'delai'. Rien n'est jamais acheté : la commande
// `etiquetteEbay` de l'extension ne lit qu'une étiquette EXISTANTE (garde d'achat en dur, background.js).
export async function recupererEtiquetteEbay({ orderId, domaine, pseudo = '', envoyer, attendreFin, relire, dire }) {
  if (!ORDRE_EBAY.test(String(orderId || ''))) { dire(tr('eb9.r.invalide')); return { etat: 'refus' }; }
  let r = null;
  try { r = await envoyer({ cmd: 'etiquetteEbay', orderId: String(orderId), domaine: String(domaine || 'www.ebay.fr'), pseudo: String(pseudo || '') }, 10000); } catch (_) { r = null; }
  if (!r || typeof r !== 'object') { dire(tr('eb9.muette')); return { etat: 'muette' }; }
  if (r.accepte !== true) { dire(raisonEtiquetteEbay(r.code, r.raison)); return { etat: 'refus', code: r.code || null }; }
  if (r.etape === 'deja') { try { await relire(); } catch (_) {} dire(tr('eb9.deja')); return { etat: 'deja' }; }
  dire(tr(r.apprendre ? 'eb9.apprendre' : 'eb9.enCours'));
  let fin = null;
  try { fin = await attendreFin(r.jobId, r.apprendre ? 200000 : 90000); } catch (_) { fin = null; }
  if (fin && fin.etape === 'fait') { try { await relire(); } catch (_) {} dire(tr('eb9.fait')); return { etat: 'fait' }; }
  if (fin && fin.etape === 'echec') { dire(raisonEtiquetteEbay(fin.code, fin.raison)); return { etat: 'echec', code: fin.code || null }; }
  dire(tr('eb9.delai'));
  return { etat: 'delai' };
}
