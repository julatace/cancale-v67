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
export function recentesSource(liste, traductions, maintenant = Date.now()) {
  const r = nouveautesRecentes(liste, traductions, maintenant);
  return `// Fabriqué au build par vite.config.js (vrm-nouveautes-recentes) : les nouveautés depuis le ${r.depuis}.\n`
    + `export const RECENTES_JOURS = ${RECENTES_JOURS};\n`
    + `export const NOUVEAUTES_RECENTES = Object.freeze(${JSON.stringify(r.liste)});\n`
    + `export const TRADUCTIONS_RECENTES = Object.freeze(${JSON.stringify(r.traductions)});\n`;
}
