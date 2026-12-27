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
import { apiModele, etatMoteurs, apiAvecRepli, imageDisponible, etatModele, etatChromeCourt } from '../iaNavigateur.js';
import { apiEnLigne, etatEnLigne, identiteArticle, prendreChrome, nouvelleGeneration } from '../iaEnLigne.js';
import { poserTemoinIA } from '../iaNavigateur.js';
import { temoinJournal } from '../ia/temoin.js';
import { USAGES_IA_OFFERTE } from '../../api/_lib/plan-regle.js';

let entetesIA = null;
export function poserEntetesIA(fn) { entetesIA = typeof fn === 'function' ? fn : null; poserTemoinIA(entetesIA ? temoinJournal(() => entetesIA()) : null); }   // (27 déc.) + le journal de l'IA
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

export const etatEnLigneMemo = () => lireEnLigneMemo();   // (27 déc.) la même lecture pour la bande « quelle IA » (src/ia/IaClair.jsx)

// LE moteur. `sorte` : 'annonce' | 'categorie' ; `numero`, `annonce` : l'identité de l'article (le serveur la vérifie).
// Rend { moteur: 'chrome'|'en-ligne'|'telecharger'|'regles', api, image, abonne, chrome, enLigne, telecharger? }.
// (24 déc., Julien : « l'IA de Chrome, elle peut [l']utiliser pour les 10 annonces gratuites ») `brouillon` : l'identité de
// l'article en création (src/iaEnLigne.js `identiteArticle`). `offerte` dans la réponse : l'état de la porte des annonces
// offertes ('offerte' · 'epuise' · 'hors-offre' · 'pas-su' ; `null` = la porte globale décide), pour dire « dès 19,99 € ».
export async function moteurIA({ sorte = 'annonce', numero = null, annonce = null, brouillon = null, w, fetcher, langue = 'fr', lireEnLigne = null } = {}) {
  const lire = lireEnLigne || ((o) => lireEnLigneMemo(o));
  const m = await etatMoteurs({ sorte, langue, w, fetcher, lireEnLigne: lire });
  const abonne = m.enLigne === 'credit';
  const article = identiteArticle({ numero, annonce, brouillon });
  const fabrique = () => apiEnLigne({ sorte, article, fetcher, entetes });
  if (m.moteur === 'chrome') {
    let image = false; try { image = await imageDisponible({ w }); } catch (_) { image = false; }
    return { moteur: 'chrome', api: apiAvecRepli({ apiChrome: apiModele(w), fabriqueEnLigne: fabrique, enLignePermise: abonne, temoin: { sorte, article } }), image: image || abonne, abonne, chrome: m.chrome, enLigne: m.enLigne, offerte: null };
  }
  // (24 déc.) 9,99 € : la porte globale ferme Chrome ; les ANNONCES offertes l'ouvrent pour CET usage (porteIaOffertes.js,
  // règle `porteIaChrome`), la place prise au serveur dans le même compteur avant toute session.
  let offerte = null, chromeOff = null;
  if (USAGES_IA_OFFERTE.includes(sorte)) {
    try {
      const PO = await import('../abonnement/porteIaOffertes.js');
      offerte = PO.porteChromeIci(sorte, m.etatEnLigne);
      if (offerte === 'ouverte') offerte = null;
      if (offerte === 'offerte') {
        const porte = () => true;
        const ch = etatChromeCourt(await etatModele({ langue, w, porte }).catch(() => 'absente'));
        const generation = nouvelleGeneration();
        const api = ch === 'absent' ? null : PO.apiChromeOfferte({ w, prendre: async () => {
          const r = await prendreChrome({ sorte, article, generation, fetcher, entetes });
          if (r && r.ok === true && Number.isInteger(r.utilise) && memo.etat && memo.etat.annonces) memo = { ...memo, etat: { ...memo.etat, annonces: { ...memo.etat.annonces, utilise: r.utilise } } };
          return r;
        } });
        if (api) chromeOff = { api, chrome: ch, image: ch === 'pret' ? await imageDisponible({ w, porte }).catch(() => false) : false };
      }
    } catch (_) { offerte = 'pas-su'; chromeOff = null; }
  }
  if (chromeOff && chromeOff.chrome === 'pret') return { moteur: 'chrome', api: apiAvecRepli({ apiChrome: chromeOff.api, fabriqueEnLigne: fabrique, enLignePermise: abonne, temoin: { sorte, article } }), image: chromeOff.image || abonne, abonne, chrome: chromeOff.chrome, enLigne: m.enLigne, offerte };
  if (m.moteur === 'en-ligne') return { moteur: 'en-ligne', api: fabrique(), image: true, abonne, chrome: m.chrome, enLigne: m.enLigne, offerte };
  // Chrome à télécharger, pas d'abonnement : l'API n'est rendue que pour un appel fait sous SON geste (Chrome refuse sans).
  if (chromeOff) return { moteur: 'telecharger', api: chromeOff.api, image: false, abonne, chrome: chromeOff.chrome, enLigne: m.enLigne, telecharger: true, offerte };
  if (m.chrome === 'telechargeable' || m.chrome === 'telechargement') return { moteur: 'telecharger', api: apiModele(w), image: false, abonne, chrome: m.chrome, enLigne: m.enLigne, telecharger: true, offerte };
  return { moteur: 'regles', api: null, image: false, abonne, chrome: m.chrome, enLigne: m.enLigne, offerte };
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
