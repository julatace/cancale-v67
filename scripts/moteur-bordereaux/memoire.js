// L'adaptateur de src/memoireLocale.js pour l'extension : la valeur rangée vient du contexte posé par le fond (app.js).
import { load } from './app.js';
export const lireValeur = (k) => load(k, undefined);
export const lireBrut = (k) => { const v = load(k, undefined); return v === undefined ? null : JSON.stringify(v); };
