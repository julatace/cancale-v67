// ════════════════════════════════════════════════════════════════════════════
//  LE MOTEUR D'IA D'UNE PUBLICATION — UNE SEULE PORTE (22 déc. 2026, annonce-complete, revue)
//  `choisirMoteur` (src/iaNavigateur.js) décide ; ICI on lit ce qu'il lui faut (l'état du modèle de Chrome, l'IA en
//  ligne de SON abonnement) et on rend l'objet « API Prompt » que TOUS les modules utilisent : `iaToutRemplir`
//  (iaPublier.js), `proposerCategorie` (categoriePropose.js), `ecrireDescriptionIA` (annonceVinted.js), la lecture de la
//  photo (atelier/iaFiche.js). Aucun de ces modules ne teste plus l'appareil : un abonné payé a l'IA en ligne sur son
//  téléphone ; Chrome n'est pris que PRÊT ; Chrome en panne ⇒ l'IA en ligne reprend (`apiAvecRepli`).
//  Aucune clé ici : seulement l'en-tête de SA session VRM (`poserEntetesIA`, posé une fois par App.jsx).
// ════════════════════════════════════════════════════════════════════════════
import { apiModele, etatModele, imageDisponible, choisirMoteur } from '../iaNavigateur.js';
import { apiEnLigne, etatEnLigne, enLigneActive } from '../iaEnLigne.js';

let entetesIA = null;
export function poserEntetesIA(fn) { entetesIA = typeof fn === 'function' ? fn : null; }

// L'état de l'IA en ligne, relu au plus toutes les 5 minutes (une seule requête pour une série entière).
let memoEnLigne = { t: 0, etat: undefined };
export function oublierEtatEnLigne() { memoEnLigne = { t: 0, etat: undefined }; }
async function lireEnLigne({ fetcher, maintenant = Date.now() } = {}) {
  if (memoEnLigne.etat !== undefined && maintenant - memoEnLigne.t < 5 * 60000) return memoEnLigne.etat;
  let e = null;
  try { e = await etatEnLigne({ fetcher, entetes: entetesIA || {} }); } catch (_) { e = null; }
  memoEnLigne = { t: maintenant, etat: e };
  return e;
}

// Un objet « API Prompt » qui essaie `premiere`, et passe à `repli` si sa session ne s'ouvre pas ou si une question
// échoue (Chrome en panne ⇒ l'IA en ligne, pour un abonné). Sans repli : `premiere` telle quelle.
export function apiAvecRepli(premiere, repli) {
  if (!repli) return premiere;
  if (!premiere) return repli;
  return {
    availability: async (...a) => { try { return await premiere.availability(...a); } catch (_) { return 'available'; } },
    async create(opts) {
      let s = null;
      try { s = await premiere.create(opts); } catch (_) { s = null; }
      let secours = null;
      const deSecours = async () => { if (!secours) secours = await repli.create(opts); return secours; };
      if (!s) return deSecours();
      return {
        async prompt(entree, o) {
          try { return await s.prompt(entree, o); }
          catch (e) { if (o && o.signal && o.signal.aborted) throw e; const r = await deSecours(); return r.prompt(entree, o); }
        },
        measureInputUsage: typeof s.measureInputUsage === 'function' ? (...a) => s.measureInputUsage(...a) : undefined,
        get inputQuota() { return s.inputQuota; },
        clone: typeof s.clone === 'function' ? async (...a) => s.clone(...a) : undefined,
        destroy() { try { s.destroy && s.destroy(); } catch (_) {} try { secours && secours.destroy && secours.destroy(); } catch (_) {} },
      };
    },
  };
}

// LE moteur. Rend { moteur: 'chrome'|'en-ligne'|'telecharger'|'regles', api, image, abonne, etatChrome }.
// `article` : l'identité stable de l'article (une génération en ligne par article). `w`, `fetcher` : bancs et audits.
export async function moteurIA({ article = 'article', w, fetcher, langue = 'fr' } = {}) {
  let etatChrome = 'absente';
  try { etatChrome = await etatModele({ langue, w }); } catch (_) { etatChrome = 'absente'; }
  const enLigneEtat = await lireEnLigne({ fetcher });
  const abonne = enLigneActive(enLigneEtat);
  const moteur = choisirMoteur({ etatChrome, enLigne: abonne });
  const enLigne = abonne ? apiEnLigne({ sorte: 'annonce', article, fetcher, entetes: () => (entetesIA ? entetesIA() : {}) }) : null;
  if (moteur === 'chrome') {
    let image = false; try { image = await imageDisponible({ w }); } catch (_) { image = false; }
    return { moteur, api: apiAvecRepli(apiModele(w), enLigne), image: image || !!enLigne, abonne, etatChrome };
  }
  if (moteur === 'en-ligne') return { moteur, api: enLigne, image: true, abonne, etatChrome };
  // Chrome à télécharger (pas d'abonnement) : PROPOSÉ — l'API n'est rendue que pour un appel fait sous SON geste
  // (`telecharger: true` ; Chrome refuse le téléchargement sans geste, l'appelant passe alors aux règles).
  if (moteur === 'telecharger') return { moteur, api: apiModele(w), image: false, abonne, etatChrome, telecharger: true };
  return { moteur, api: null, image: false, abonne, etatChrome };
}

// La phrase de Julien (« L'IA marche sur Chrome pour ordinateur. ») : JAMAIS pour un abonné (il a l'IA en ligne partout) ;
// pour les autres sans IA ici, dite UNE fois clairement ('dire'), puis seulement sous « Pourquoi ? » ('pourquoi').
// `memo` : la mémoire synchronisée `vrm_suggestion_chrome` (champ `phraseDite`).
export function phraseSansIA({ moteur, abonne, memo } = {}) {
  if (abonne || moteur === 'chrome' || moteur === 'en-ligne' || moteur === 'telecharger') return null;
  return memo && memo.phraseDite ? 'pourquoi' : 'dire';
}
export function noterPhraseDite(memo, maintenant = Date.now()) { return { ...(memo && typeof memo === 'object' ? memo : {}), phraseDite: maintenant }; }
