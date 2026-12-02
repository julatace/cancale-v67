// ─────────────────────────────────────────────────────────────────────────────
// L'ÉTIQUETTE eBAY DÉPOSÉE SUR LA VENTE — règle PURE, SANS IMPORT (1er déc., ebay-envoi ; 2 déc. : seule ici pour être
// chargée au geste par src/ebayEtiquetteDepot.js, jamais au démarrage de l'app — budget-vitesse).
// Le n° de commande eBay a la forme de `NUMERO_COMMANDE_EBAY` (api/_lib/ebay-livraison.js) : la même, recopiée
// (scripts/audit-ebay-envoi.cjs vérifie qu'elles sont identiques).
// ─────────────────────────────────────────────────────────────────────────────
const NUMERO_COMMANDE_EBAY = /\b(\d{2}-\d{5}-\d{5})\b/g;
export const NUMERO_COMMANDE_DEPOSEE = NUMERO_COMMANDE_EBAY;
// Julien (1er déc.) : « les étiquettes doivent arriver dans Imprimer, dans les ventes ». Aucune API publique d'eBay
// ne rend l'étiquette PRÉPAYÉE d'une commande (l'API Logistics ACHÈTE, et ne sert que ce qu'elle a acheté —
// refusée, §2.8) ; l'e-mail n'est pas garanti. Il la télécharge dans eBay (« Étiquette sur eBay »), puis la dépose
// sur CETTE vente (son toucher RELIE, §5). La règle refuse ce qui la ferait aller sur la mauvaise paire :
//   · pas un PDF (en-tête `%PDF-`), vide, ou plus lourd que `ETIQUETTE_MAX_OCTETS` ⇒ refusé ;
//   · le texte du PDF (lu sans IA, `texteDuPdf`) porte un n° de commande eBay qui n'est PAS celui de cette vente
//     ⇒ refusé (« l'étiquette d'une autre commande ») ; il porte le sien ⇒ `verifiee` ;
//   · le n° de suivi lu sur le PDF est celui de l'étiquette d'une AUTRE commande déjà rangée ⇒ refusé ;
//   · une étiquette déjà rangée pour CETTE commande n'est jamais écrasée (`deja`).
// Le texte illisible ne refuse rien (son toucher relie) : `verifiee: false`. Rend { ok, raison?, verifiee }.
export const ETIQUETTE_MAX_OCTETS = 3_000_000;
const normSuivi = (v) => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
export function verdictEtiquetteDeposee({ octets = null, texte = null, orderId = '', suiviPdf = '', autres = [], deja = false } = {}) {
  const id = String(orderId || '').trim();
  if (!id) return { ok: false, raison: 'sansCommande' };
  if (deja) return { ok: false, raison: 'deja' };
  const u = octets instanceof Uint8Array ? octets : null;
  if (!u || !u.length) return { ok: false, raison: 'vide' };
  if (u.length > ETIQUETTE_MAX_OCTETS) return { ok: false, raison: 'tropLourd' };
  let tete = ''; for (let i = 0; i < Math.min(1024, u.length); i++) tete += String.fromCharCode(u[i]);
  if (!/%PDF-\d/.test(tete)) return { ok: false, raison: 'pasPdf' };
  const t = typeof texte === 'string' ? texte : '';
  const ns = [...new Set([...t.matchAll(NUMERO_COMMANDE_EBAY)].map((m) => m[1]))];
  if (ns.length && !ns.includes(id)) return { ok: false, raison: 'autreCommande', lu: ns[0] };
  const su = normSuivi(suiviPdf);
  if (su && (Array.isArray(autres) ? autres : []).some((a) => a && String(a.orderId || '') !== id && normSuivi(a.suivi) === su)) return { ok: false, raison: 'suiviAilleurs' };
  return { ok: true, verifiee: ns.includes(id) };
}

