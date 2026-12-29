// L'ADAPTATEUR DE L'EXTENSION pour le moteur des bordereaux de l'app (scripts/recopier-moteur-bordereaux.cjs).
// Ce fichier n'est PAS une règle : il remplace seulement ce que l'app lit dans SA mémoire (localStorage), son message
// (toast) et son chargeur de pdf.js (un script distant, interdit à une extension) par ce que le fond de l'extension lui
// donne (`poserContexte`) : les MÊMES réglages, lus dans la ligne `main` du compte VRM. Aucune décision ici.
let CTX = { donnees: {}, dits: [] };
export const poserContexte = (c) => { CTX = { donnees: (c && c.donnees) || {}, dits: [] }; };
export const ditsDuContexte = () => CTX.dits.slice();
const copie = (v) => (v == null ? v : JSON.parse(JSON.stringify(v)));
// `load` de l'app : la valeur rangée, sinon le défaut (une clé absente ⇒ le défaut, comme `localStorage` vide).
export const load = (k, d) => (Object.prototype.hasOwnProperty.call(CTX.donnees, k) && CTX.donnees[k] != null ? copie(CTX.donnees[k]) : d);
// Rien n'est écrit depuis l'extension : l'impression ne range rien (la place « Toujours ici » se règle dans l'app).
export const save = () => {};
export const toast = (m) => { CTX.dits.push(String(m == null ? '' : m)); };
export const libererOngletPdf = () => {};
export const demanderPlacementTampon = async () => null;
export const memoriserPositionTampon = () => {};
// pdf.js 3.11.174 (celui de l'app), EMBARQUÉ dans le paquet (pdfjs/), injecté avant ce fichier : aucun code distant.
export const chargerPdfjs = async () => { const L = globalThis.pdfjsLib; if (!L) throw new Error('pdf.js'); return L; };
