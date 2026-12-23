// (15 déc., revue-parfaite-a) Le module que vite.config.js (`vrm-nouveautes-recentes`) sert à la place de
// src/nouveautesRecentes.js : les nouveautés datées des RECENTES_JOURS derniers jours (jour de Paris du build) et leurs
// traductions, en littéral. Pur, exécuté par scripts/audit-nouveautes-recentes.cjs. Jamais chargé par l'app elle-même.
import { jourParis } from './dateParis.js';
export const RECENTES_JOURS = 8;   // CARTE_JOURS (7) + un jour de marge (fuseaux, minuit de Paris)
export function nouveautesRecentes(liste, traductions, maintenant = Date.now(), jours = RECENTES_JOURS) {
  const depuis = jourParis(Number(maintenant) - jours * 864e5);
  const l = (Array.isArray(liste) ? liste : []).filter((n) => n && typeof n.date === 'string' && n.date >= depuis);
  const t = {}; for (const n of l) if (traductions && traductions[n.id]) t[n.id] = traductions[n.id];
  return { liste: l, traductions: t, depuis };
}
// (18 déc., train) Les traductions des îles ne partent plus TOUTES avec elles : un morceau PAR LANGUE (en, es, it, de), chargé
// avec les îles pour la langue de l'app (src/nouveautesIles.js `chargerLangue`). Mesuré : les quatre langues pesaient 34 Ko des
// 46 Ko compressés des îles ; un vendeur n'en lit qu'une (le français : aucune). Mêmes lignes, mêmes textes.
export const LANGUES_RECENTES = ['en', 'es', 'it', 'de'];
// (le nom du morceau vient du dernier segment : « nouveautes-en-… », jamais « en-… », le nom des dictionnaires — audit-langue-hors-ligne)
export const ID_LANGUE_RECENTE = 'virtual:vrm-nouveautes-recentes/nouveautes-';
export function recentesSource(liste, traductions, maintenant = Date.now()) {
  const r = nouveautesRecentes(liste, traductions, maintenant);
  const cas = LANGUES_RECENTES.map((l) => `    case '${l}': return import('${ID_LANGUE_RECENTE}${l}');`).join('\n');
  return `// Fabriqué au build par vite.config.js (vrm-nouveautes-recentes) : les nouveautés depuis le ${r.depuis}.\n`
    + `export const RECENTES_JOURS = ${RECENTES_JOURS};\n`
    + `export const NOUVEAUTES_RECENTES = Object.freeze(${JSON.stringify(r.liste)});\n`
    + `export const TRADUCTIONS_RECENTES = Object.freeze({});\n`
    + `export const chargerTraductionsRecentes = (l) => {\n  switch (l) {\n${cas}\n    default: return Promise.resolve({ default: {} });\n  }\n};\n`;
}
// Le morceau d'UNE langue : { id: { [langue]: [titre, phrase] } }, la même forme que TRADUCTIONS_NOUVEAUTES.
export function traductionsRecentesLangue(liste, traductions, maintenant = Date.now(), langue = 'en') {
  const r = nouveautesRecentes(liste, traductions, maintenant);
  const t = {}; for (const [id, o] of Object.entries(r.traductions)) if (o && o[langue]) t[id] = { [langue]: o[langue] };
  return t;
}
export function recentesLangueSource(liste, traductions, maintenant = Date.now(), langue = 'en') {
  return `export default Object.freeze(${JSON.stringify(traductionsRecentesLangue(liste, traductions, maintenant, langue))});\n`;
}
