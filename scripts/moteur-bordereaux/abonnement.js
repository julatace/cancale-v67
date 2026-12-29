// L'adaptateur de src/abonnement/etatAbonnement.js pour l'extension : `abonnementPublie()` rend la RÉPONSE BRUTE du serveur
// (/api/compte?mode=abonnement, la même route que l'app), donnée par le fond ; pas lue ⇒ undefined (« pas su », comme l'app
// avant sa première réponse). L'état (lecture seule, etc.) est calculé par la règle de l'app (`etatAbonnement`), recopiée.
import { etatAbonnement as etatApp } from '../../src/abonnement/etatAbonnement.js?vrai';
let _abo; const _ecoutes = new Set();
export const poserAbonnement = (x) => { _abo = x && typeof x === 'object' ? x : undefined; _ecoutes.forEach((f) => { try { f(_abo); } catch (_) {} }); };
export const abonnementPublie = () => _abo;
export function suivreAbonnement(f) { _ecoutes.add(f); return () => _ecoutes.delete(f); }
export const etatAbonnement = etatApp;
export const lectureSeuleActive = () => etatApp(_abo).lectureSeule === true;
