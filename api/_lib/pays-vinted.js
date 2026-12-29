// LES PAYS VINTED DU SERVEUR — la liste est RECOPIÉE de l'extension par `node scripts/pays-vinted.cjs` (jamais à la main ; contrôle :
// `--verifie`, scripts/audit-pays-euro.cjs). `pl` reste accepté pour les comptes reliés avant (pays hors euro, plus proposé).
// Un jeton ne part JAMAIS vers un autre pays que le sien : un domaine inconnu rend '' et l'appelant le dit — jamais vinted.fr à la place.
export const PAYS_VINTED = Object.freeze(['fr', 'com', 'it', 'de', 'be', 'nl', 'es', 'pt', 'at', 'lu', 'ie', 'fi', 'sk', 'lt', 'gr', 'hr']);
const AVANT = ['pl'];
export const HOTES_SITE = Object.freeze([...PAYS_VINTED, ...AVANT].map((p) => `www.vinted.${p}`));
export const HOTES_API = Object.freeze([...PAYS_VINTED, ...AVANT].map((p) => `api.vinted.${p}`));
// Aucun domaine donné (ancienne ligne) ⇒ www.vinted.fr, comme toujours ; donné mais inconnu ⇒ ''.
export const hoteSiteVinted = (domain) => (domain == null || domain === '' ? 'www.vinted.fr' : HOTES_SITE.includes(String(domain)) ? String(domain) : '');
