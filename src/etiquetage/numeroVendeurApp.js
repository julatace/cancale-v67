// ── LE N° DU VENDEUR DANS L'APP : lire le réglage, la carte rangée et l'offre (22 déc. 2026, lot extension-etiquetage) ──
// La règle est src/etiquetage/numeroVendeur.js (pure) ; ici, seulement ce que l'app a rangé :
//   · `vrm_numero_vendeur`  : le réglage (synchronisé, SYNC_KEYS d'App.jsx) ;
//   · `vrm_numeros_vendeur` : { "site:id": entrée } — un champ À PART, jamais le pool des N° de VRM (§5) ;
//   · l'offre : `etiquetageVendeurPermis(plan)` (api/_lib/plan-regle.js), le plan tel que le SERVEUR l'a rendu.
import { load } from '../App.jsx';
import { abonnementPublie } from '../abonnement/etatAbonnement.js';
import { etiquetageVendeurPermis, filigranePermis } from '../../api/_lib/plan-regle.js';
import { CLE_REGLAGE_NUMERO_VENDEUR, CLE_NUMEROS_VENDEUR, lireReglageNumeroVendeur, cleAnnonceVendeur, valeurValide } from './numeroVendeur.js';

// Le plan publié : `undefined` tant que le serveur n'a pas répondu (pas su ⇒ rien d'ouvert ici), sinon son `plan`
// (`null` = abonnement pas encore exigé). Le propriétaire de l'installation a tout.
export function planIci() {
  const x = abonnementPublie();
  if (!x || typeof x !== 'object') return undefined;
  if (x.proprietaire === true) return 'pro';
  return x.plan === undefined ? null : x.plan;
}
export const etiquetagePermisIci = () => etiquetageVendeurPermis(planIci());
export const filigranePermisIci = () => filigranePermis(planIci());
export const reglageNumeroVendeurChoisi = () => { try { return lireReglageNumeroVendeur(load(CLE_REGLAGE_NUMERO_VENDEUR, null)); } catch (_) { return lireReglageNumeroVendeur(null); } };
export const numerosVendeurRanges = () => { try { const v = load(CLE_NUMEROS_VENDEUR, null); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch (_) { return {}; } };
// Le N° du vendeur d'UNE annonce, par SON identifiant (jamais le titre), ou ''.
export function numeroVendeurDe(site, id) {
  const k = cleAnnonceVendeur(site, id);
  const e = k ? numerosVendeurRanges()[k] : null;
  return e && valeurValide(String(e.valeur || '')) ? String(e.valeur) : '';
}
