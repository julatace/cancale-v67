// ═════════════════════════════════════════════════════════════════════
//  LES VILLES DES POINTS RELAIS DE « À RETIRER » — déplacé tel quel de src/CarteRelais.jsx (29 nov., aujourdhui-leger)
//  Comptabilite lit `selecteurVilles` dans son rendu ; la carte (CarteRelais.jsx, 100 Ko) se charge à la demande, avec
//  « À retirer » seulement. Les deux lisent ICI le même cache et les mêmes communes : une seule réponse, comme avant.
// ═════════════════════════════════════════════════════════════════════
import { requetesBan } from './relaisColis.js';
import { villeDuPoint as villeDuPointRegle, villesDesPoints as villesDesPointsRegle, selecteurVilles as selecteurVillesRegle, pointsSansVille as pointsSansVilleRegle } from './villeRelais.js';

// (1er nov., « plus fiable ») le cache des repères de la carte (src/CarteRelais.jsx l'écrit).
export const CACHE = 'vrm_geo_relais_v2';
export const lireCache = () => { try { return JSON.parse(localStorage.getItem(CACHE) || '{}') || {}; } catch (_) { return {}; } };
export const cleAdr = (a) => String(a || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// (3 nov., Julien : « si il y a 2 villes sur la carte, je veux que l'on puisse sélectionner une ville »)
// (3 nov., 18 h 59 : « il ne reconnaît pas les villes ») LA RÈGLE est dans src/villeRelais.js : la ville
// LUE (avec ou sans code postal — les consignes Vinted Go n'en écrivent jamais), normalisée (casse,
// accents, tirets, « St », arrondissements) ; un code postal seul ⇒ la table officielle (Base Adresse)
// ou le géocodage sûr au même code postal ; plusieurs communes ⇒ le code postal seul. Ici : ses deux
// sources de ce navigateur (communes par code postal, ville des repères trouvés), les mêmes pour la
// carte sombre de Colis et pour le sélecteur (une seule réponse).
export const CACHE_COMMUNES = 'vrm_cp_communes_v1';
export const lireCommunes = () => { try { const c = JSON.parse(localStorage.getItem(CACHE_COMMUNES) || '{}') || {}; const o = {}; for (const [k, v] of Object.entries(c)) if (v && Array.isArray(v.noms)) o[k] = v.noms; return o; } catch (_) { return {}; } };
function villeDeLaCarte(p) {
  const reqs = requetesBan(p);
  if (!reqs.length) return '';
  const c = lireCache()[cleAdr(reqs[0].q)];
  return c && c.lat != null && c.villeLue && /^\d{5}$/.test(String(p.cp || '')) && c.cpLu === String(p.cp) ? c.villeLue : '';
}
const optionsVille = () => ({ communes: lireCommunes(), villeCarte: villeDeLaCarte });
export const villeDuPoint = (p) => villeDuPointRegle(p, optionsVille());
export const villesDesPoints = (vue) => villesDesPointsRegle(vue, optionsVille());
// (8 nov.) Le sélecteur de « À retirer » : les villes où un colis attend (urgence, puis nombre), puis « Autres ».
export const selecteurVilles = (vue) => selecteurVillesRegle(vue, optionsVille());
export const pointsSansVille = (vue) => pointsSansVilleRegle(vue, optionsVille());
