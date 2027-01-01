// api/_lib/ebay-encore-capture.js — LA VENTE VINTED QUE L'EXTENSION VIENT DE CAPTER ⇒ L'ANNONCE eBAY RETIRÉE DANS LA MINUTE (31 déc. 2026).
// Le corps ne prouve RIEN : il dit seulement « regarde ». Le contrôle du serveur (api/_lib/ebay-encore-serveur.js `controleVendeur`)
// relit les transactions rangées de CE vendeur et juge par identité — les mêmes gardes qu'à l'heure. Le détail de la vente pas encore
// capté ⇒ rien ici : le passage de 15 min la reprend. Toute panne se tait (la vente, elle, est déjà notifiée).
import { controleVendeur } from './ebay-encore-serveur.js';
import { lireProjection, comptesActifs, lireDonnee, modifierDonnee, lireComptes, lireReglageVendeur, accessToken } from './ebay.js';
import { avecAppelsEbay } from './ebay-appels.js';
import { accesVendeur } from './abonnement.js';
import { sendPushToAll } from './push.js';

export async function retirerEbayApresCapture(body, owner, deps = {}) {
  try {
    const l = body && Array.isArray(body.evenements) ? body.evenements : [];
    if (!owner || !l.some((e) => e && e.s === 'vente' && e.p === 'vinted')) return null;
    const reg = await lireComptes(owner);
    if (!reg || !(comptesActifs(reg) || []).length) return null;       // pas d'eBay relié : une lecture, rien d'autre
    if ((await accesVendeur(owner)) === false) return null;
    return await avecAppelsEbay(owner, () => controleVendeur(owner, { lireDonnee, modifierDonnee, lireComptes, comptesActifs, lireProjection, lireReglageVendeur, accessToken,
      pousser: (o, n) => sendPushToAll(n), maintenant: Date.now(), nouvelles: true, finA: Date.now() + 8000, ...deps }));
  } catch (_) { return null; }
}
