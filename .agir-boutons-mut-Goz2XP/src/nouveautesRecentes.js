// « QUOI DE NEUF » — LES SEULES NOUVEAUTÉS QUE LES ÎLES DE L'OUVERTURE PEUVENT MONTRER (15 déc., revue-parfaite-a).
// ⚠️ Ce fichier est REMPLACÉ à chaque build par vite.config.js (`vrm-nouveautes-recentes`) : les lignes de src/nouveautes.js
// datées des RECENTES_JOURS (8) derniers jours (au jour du build) et leurs traductions, en littéral — quelques Ko au lieu des
// ~1 700 lignes. La carte et les îles ne montrent que les CARTE_JOURS (7) derniers jours (`nouveautesCarte`), toujours après le
// build : tout ce qu'elles peuvent montrer est dedans. Hors Vite (audits, bancs esbuild) : la liste complète, ci-dessous.
export { NOUVEAUTES as NOUVEAUTES_RECENTES } from './nouveautes.js';
export { TRADUCTIONS_NOUVEAUTES as TRADUCTIONS_RECENTES } from './nouveautesLangues.js';
// Hors Vite, toutes les traductions sont déjà là : rien à charger par langue (au build, un morceau par langue).
export const chargerTraductionsRecentes = () => Promise.resolve({ default: {} });
