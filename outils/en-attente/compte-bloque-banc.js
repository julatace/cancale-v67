// Le banc ne charge pas l'app : les comptes bloqués viennent des dépendances du banc (`deps.useComptesBloques`).
export const useComptesBloques = () => ({ etats: {}, choix: {}, pause: new Set(), bloques: new Set() });
