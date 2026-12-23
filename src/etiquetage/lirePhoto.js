// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LIRE LE N° SUR UNE PHOTO — gratuit et LOCAL (22 déc. 2026, lot extension-etiquetage)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
// CLAUDE.md §2.9 (28 nov. : « je ne veux pas avoir à mettre de clé ») : JAMAIS l'IA en ligne, jamais une clé.
// (23 déc., grille du train app 6) L'IA n'est lue QUE si l'offre l'ouvre : `iaPermise` (api/_lib/plan-regle.js), par la porte
// unique de l'app `iaPermiseParOffre` (src/iaNavigateur.js ← src/abonnement/porteIa.js). Fermée (Gratuit, 9,99 €, pas su) ⇒ le
// moteur d'image n'est même pas appelé : seuls les moteurs de texte lisent, et la photo n'est JAMAIS retirée (ils ne savent pas
// dire « une étiquette seule »). Aucune liste d'offres ici.
//   1. l'IA DU NAVIGATEUR sur image (Prompt API multimodale de Chrome, src/iaNavigateur.js), si elle se dit prête : elle
//      rend le N° lu, le texte, et si la photo n'est QU'UNE étiquette (aucun article visible), avec sa confiance ;
//   2. sinon le détecteur de texte du navigateur, puis Tesseract exécuté DANS la page (src/depensesTicket.js
//      `lireTexteTicket`, la lecture déjà utilisée pour les tickets) : le texte seul — ces moteurs ne savent pas dire
//      qu'aucun article n'est visible (`etiquetteSeule` toujours faux : la photo ne sera JAMAIS retirée sur eux seuls) ;
//   3. sinon RIEN (« pas lue »), dit.
// Les octets d'une photo Vinted arrivent par l'extension (`vmrPhoto`, le CDN n'a pas de CORS) : ce module reçoit un dataURL.
// `moteurs` est INJECTABLE (scripts/audit-numero-vendeur.cjs y passe un faux moteur d'image).
import { imageDisponible, ouvrirSessionImage, demanderJSONImage, fermerSession, iaPermiseParOffre } from '../iaNavigateur.js';
import { lireTexteTicket } from '../depensesTicket.js';
import { lecturePhotoRecue } from './numeroVendeur.js';

// Une confiance prudente pour les moteurs de texte (ils n'en rendent pas) : le détecteur du navigateur passe le seuil de
// lecture, Tesseract reste en dessous ⇒ une QUESTION, jamais un N° posé seul sur une lecture approximative.
export const CONFIANCE_DETECTEUR = 0.85, CONFIANCE_TESSERACT = 0.7;

const SCHEMA = { type: 'object', properties: { numero: { type: 'string' }, texte: { type: 'string' }, etiquetteSeule: { type: 'boolean' }, confiance: { type: 'number' } }, required: ['numero', 'etiquetteSeule', 'confiance'] };
const CONSIGNE = 'Tu regardes la photo d’une annonce de vêtement ou de chaussures. Le vendeur y a peut-être écrit ou étiqueté son numéro de rangement ou un SKU (ex. « A45 », « SKU-118 »). '
  + 'Réponds en JSON : numero = le code lu exactement (chaîne vide si aucun), texte = tout le texte lisible, etiquetteSeule = true seulement si la photo ne montre QU’une étiquette ou un papier avec le numéro, sans l’article (ou presque rien d’autre), confiance = 0 à 1.';

async function dataUrlEnBlob(dataUrl) { try { const r = await fetch(dataUrl); return await r.blob(); } catch (_) { return null; } }

async function moteurIa(dataUrl) {
  if (!(await imageDisponible())) return null;
  const s = await ouvrirSessionImage({ systeme: CONSIGNE });
  if (!s) return null;
  try {
    const b = await dataUrlEnBlob(dataUrl);
    if (!b) return null;
    const r = await demanderJSONImage(s, 'Lis le numéro de cette photo.', [b], SCHEMA);
    if (!r.ok) return null;
    const o = r.objet || {};
    return { etat: 'lu', moteur: 'ia', numero: String(o.numero || ''), texte: String(o.texte || o.numero || ''), etiquetteSeule: o.etiquetteSeule === true, confiance: Number(o.confiance) };
  } finally { fermerSession(s); }
}
async function moteurTexte(dataUrl) {
  const r = await lireTexteTicket(dataUrl, { delai: 30000 });
  if (!r || !r.moteur) return { etat: 'rien', raison: (r && r.raison) || 'moteur' };
  if (!String(r.texte || '').trim()) return { etat: 'rien', raison: 'aucunTexte' };
  return { etat: 'lu', moteur: r.moteur, texte: r.texte, numero: '', etiquetteSeule: false, confiance: r.moteur === 'navigateur' ? CONFIANCE_DETECTEUR : CONFIANCE_TESSERACT };
}
export const MOTEURS = Object.freeze({ ia: moteurIa, texte: moteurTexte });

// Rend la lecture (forme de `lecturePhotoRecue`) ou null (pas lue). Jamais une erreur qui remonte.
// `ia` : la porte de l'offre (`iaPermise`, par `iaPermiseParOffre`) — injectable pour l'audit, jamais une liste.
export async function lirePhotoNumero(dataUrl, { moteurs = MOTEURS, ia = iaPermiseParOffre() } = {}) {
  if (typeof dataUrl !== 'string' || !/^data:image\//.test(dataUrl)) return null;
  try { const a = ia === true && moteurs.ia ? await moteurs.ia(dataUrl) : null; const l = lecturePhotoRecue(a); if (l && l.etat === 'lu') return l; } catch (_) { /* IA du navigateur absente ou en panne : le texte */ }
  try { return lecturePhotoRecue(moteurs.texte ? await moteurs.texte(dataUrl) : null); } catch (_) { return null; }
}
