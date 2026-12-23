// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR D'IA D'UNE PUBLICATION — UNE SEULE PORTE (22 déc. 2026, annonce-complete, revue)
//  Bâti sur l'interface STABLE de src/iaNavigateur.js (`etatMoteurs` → `choisirMoteur`, `apiAvecRepli`) et de
//  src/iaEnLigne.js (`apiEnLigne`, `identiteArticle`). TOUS les modules de la publication passent par ICI : `iaToutRemplir`
//  (iaPublier.js), `proposerCategorie` (categoriePropose.js), `ecrireDescriptionIA` (annonceVinted.js), la lecture de la photo
//  (atelier/iaFiche.js). Aucun ne teste plus l'appareil : un abonné payé a l'IA en ligne sur son téléphone ; Chrome n'est pris
//  que PRÊT ; Chrome en panne ⇒ l'IA en ligne reprend (`apiAvecRepli`) si elle est permise.
//  Chrome seulement téléchargeable, sans abonnement ⇒ 'telecharger' : PROPOSÉ (le téléchargement exige SON geste).
//  Aucune clé ici : seulement l'en-tête de SA session VRM (`poserEntetesIA`, posé une fois par App.jsx).
// ════════════════════════════════════════════════════════════════════════════
import { apiModele, etatMoteurs, apiAvecRepli, imageDisponible } from '../iaNavigateur.js';
import { apiEnLigne, etatEnLigne, identiteArticle } from '../iaEnLigne.js';

let entetesIA = null;
export function poserEntetesIA(fn) { entetesIA = typeof fn === 'function' ? fn : null; }
const entetes = () => (entetesIA ? entetesIA() : {});
export const entetesSession = entetes;

// L'état de l'IA en ligne, relu au plus toutes les 5 minutes (une seule requête pour une série entière).
let memo = { t: 0, etat: undefined };
export function oublierEtatEnLigne() { memo = { t: 0, etat: undefined }; }
async function lireEnLigneMemo({ fetcher } = {}) {
  const maintenant = Date.now();
  if (memo.etat !== undefined && maintenant - memo.t < 5 * 60000) return memo.etat;
  let e = null; try { e = await etatEnLigne({ fetcher, entetes: entetes() }); } catch (_) { e = null; }
  memo = { t: maintenant, etat: e };
  return e;
}

// LE moteur. `sorte` : 'annonce' | 'categorie' ; `numero`, `annonce` : l'identité de l'article (le serveur la vérifie).
// Rend { moteur: 'chrome'|'en-ligne'|'telecharger'|'regles', api, image, abonne, chrome, enLigne, telecharger? }.
export async function moteurIA({ sorte = 'annonce', numero = null, annonce = null, w, fetcher, langue = 'fr', lireEnLigne = null } = {}) {
  const m = await etatMoteurs({ sorte, langue, w, fetcher, lireEnLigne: lireEnLigne || ((o) => lireEnLigneMemo(o)) });
  const abonne = m.enLigne === 'credit';
  const fabrique = () => apiEnLigne({ sorte, article: identiteArticle({ numero, annonce }), fetcher, entetes });
  if (m.moteur === 'chrome') {
    let image = false; try { image = await imageDisponible({ w }); } catch (_) { image = false; }
    return { moteur: 'chrome', api: apiAvecRepli({ apiChrome: apiModele(w), fabriqueEnLigne: fabrique, enLignePermise: abonne }), image: image || abonne, abonne, chrome: m.chrome, enLigne: m.enLigne };
  }
  if (m.moteur === 'en-ligne') return { moteur: 'en-ligne', api: fabrique(), image: true, abonne, chrome: m.chrome, enLigne: m.enLigne };
  // Chrome à télécharger, pas d'abonnement : l'API n'est rendue que pour un appel fait sous SON geste (Chrome refuse sans).
  if (m.chrome === 'telechargeable' || m.chrome === 'telechargement') return { moteur: 'telecharger', api: apiModele(w), image: false, abonne, chrome: m.chrome, enLigne: m.enLigne, telecharger: true };
  return { moteur: 'regles', api: null, image: false, abonne, chrome: m.chrome, enLigne: m.enLigne };
}

// La phrase de Julien (« L'IA marche sur Chrome pour ordinateur. ») : JAMAIS pour un abonné (il a l'IA en ligne partout) ;
// pour les autres sans IA ici, dite UNE fois clairement ('dire'), puis seulement sous « Pourquoi ? » ('pourquoi').
// `memo` : la mémoire synchronisée `vrm_suggestion_chrome` (champ `phraseDite`).
// (23 déc., intégration) Sur téléphone, JAMAIS le mot « IA » (décision du 21 déc., banc nouvel-article) : rien à dire.
export function phraseSansIA({ moteur, abonne, memo: m, mobile = false } = {}) {
  if (mobile || abonne || moteur === 'chrome' || moteur === 'en-ligne' || moteur === 'telecharger') return null;
  return m && m.phraseDite ? 'pourquoi' : 'dire';
}
export function noterPhraseDite(m, maintenant = Date.now()) { return { ...(m && typeof m === 'object' ? m : {}), phraseDite: maintenant }; }
