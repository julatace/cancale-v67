// ════════════════════════════════════════════════════════════════════════════
//  RÉÉCRIRE LE TITRE D'UNE ANNONCE À LA REPUBLICATION, PAR L'IA DU NAVIGATEUR (22 déc., concurrents-vinted)
// ════════════════════════════════════════════════════════════════════════════
//  Facultatif, sur SON toucher, offres IA comprise (19,99 et 24,99) (src/abonnement/reecritureOffre.js). L'IA est celle du navigateur
//  (src/iaNavigateur.js : sur l'appareil, aucune clé, §2.9) ; sans elle, rien n'est proposé et c'est dit (pas de repli).
//  La proposition est « à vérifier » : elle ne part QUE s'il la garde (elle devient alors le réglage « remplacer » du titre,
//  la règle existante de la republication, src/republier/reglagesRepub.js). La source de l'IA n'est jamais affichée.
//  Garde (le modèle peut inventer) : 5 à 80 caractères, une ligne ; aucun NOMBRE absent du titre d'origine (une taille, une
//  pointure, un prix inventés seraient un mensonge à l'acheteur) ; la marque d'origine gardée quand elle est dite ; pas
//  identique à l'original. Hors garde ⇒ rien n'est proposé.
// ════════════════════════════════════════════════════════════════════════════
import { etatModele, ouvrirSession, demanderJSON, fermerSession } from '../iaNavigateur.js';

export const TITRE_MAX = 80;
const nombres = (t) => (String(t || '').match(/\d+(?:[.,]\d+)?/g) || []).map((n) => n.replace(',', '.'));
const plat = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// Le titre proposé, s'il passe la garde ; sinon ''.
export function titreSur(propose, origine, { marque = '' } = {}) {
  const t = String(propose == null ? '' : propose).replace(/[\r\n\t]+/g, ' ').replace(/\s{2,}/g, ' ').trim().replace(/^["«»“”']+|["«»“”']+$/g, '').trim();
  if (t.length < 5 || t.length > TITRE_MAX) return '';
  if (plat(t) === plat(origine).trim()) return '';
  const avant = new Set(nombres(origine));
  if (nombres(t).some((n) => !avant.has(n))) return '';
  const m = plat(marque).trim();
  if (m && plat(origine).includes(m) && !plat(t).includes(m)) return '';
  return t;
}

const SCHEMA = { type: 'object', properties: { titre: { type: 'string' } }, required: ['titre'], additionalProperties: false };
const consigne = (langue) => `Tu réécris le titre d'une annonce de vente d'occasion, en ${langue === 'fr' ? 'français' : langue}. `
  + `Garde la marque, le modèle, la taille et l'état tels quels ; n'ajoute aucun chiffre ni aucune information ; ${TITRE_MAX} caractères au plus. `
  + 'Réponds en JSON : {"titre": "..."}';

// { ok: true, titre } ou { ok: false, raison: 'offre'|'pas-su'|'absente'|'telechargeable'|'panne'|'garde' }.
// `porte` : le verdict de reecritureDansOffre ; `ia` remplaçable (audit).
export async function proposerTitre({ titre, marque = '', langue = 'fr', porte, ia = null } = {}) {
  if (!porte || porte.ok !== true) return { ok: false, raison: (porte && porte.raison) || 'pas-su' };
  const origine = String(titre || '').trim();
  // Le réglage « remplacer » porte 80 caractères : un titre plus long ne serait remplacé qu'en partie ⇒ rien n'est proposé.
  if (origine.length < 3 || origine.length > TITRE_MAX) return { ok: false, raison: 'garde' };
  const I = ia || { etatModele, ouvrirSession, demanderJSON, fermerSession };
  const etat = await I.etatModele({ langue });
  if (etat !== 'disponible' && etat !== 'telechargeable') return { ok: false, raison: 'absente' };
  const session = await I.ouvrirSession({ systeme: consigne(langue), langue });
  if (!session) return { ok: false, raison: 'panne' };
  try {
    const r = await I.demanderJSON(session, origine, SCHEMA);
    if (!r || !r.ok) return { ok: false, raison: 'panne' };
    const t = titreSur(r.objet && r.objet.titre, origine, { marque });
    return t ? { ok: true, titre: t } : { ok: false, raison: 'garde' };
  } finally { I.fermerSession(session); }
}
// Le réglage du titre qui part s'il GARDE la proposition (la règle existante « remplacer » : tout l'ancien titre par le nouveau).
export const reglageTitre = (origine, propose) => ({ mode: 'remplacer', chercher: String(origine || '').slice(0, 80), valeur: String(propose || '').slice(0, 80) });
