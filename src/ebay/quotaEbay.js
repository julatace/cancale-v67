// ── LE QUOTA eBAY DE TOUT VRM, CÔTÉ APP (24 déc. 2026, lot ebay-quota) ───────────────────────────────────────────────
// Le serveur compte les appels eBay de toute l'application (api/_lib/ebay-quota.js) et `/api/sante` en dit le résumé
// (`ebay` : { niveau, panne, pct, api } ou `null` = pas su). Ici, UNE lecture (gardée 5 min, la réponse est aussi au cache
// de Vercel 30 s) et UNE publication, `ebay.quota` (src/accompagnement.js) : le robot (src/ebay/conseils.js) et la ligne de
// fraîcheur (src/fraicheur.js) la lisent pour ne JAMAIS dire « Tout est à jour » au-dessus d'un quota épuisé ou d'une panne
// d'eBay. Rien n'est écrit. Une lecture ratée publie `null` (pas su), jamais « ok ».
import { publierChiffre } from '../accompagnement.js';

export const CHIFFRE_QUOTA = 'ebay.quota';
export const GARDE_MS = 5 * 60e3;
let derniere = 0, enCours = null;

// Le dernier publié, frais (15 min) : undefined pas publié ou trop vieux · null pas su · { niveau, panne, pct, api }.
export const QUOTA_FRAIS_MS = 15 * 60000;
export function quotaFrais(v, maintenant = Date.now()) {
  if (!v || typeof v !== 'object' || !Number.isFinite(v.at)) return undefined;
  if (maintenant - v.at > QUOTA_FRAIS_MS || v.at > maintenant + 60000) return undefined;
  if (!['ok', 'proche', 'epuise'].includes(v.niveau)) return null;
  return v;
}
let dernierPublie;
export const quotaCourant = (maintenant = Date.now()) => quotaFrais(dernierPublie, maintenant);
export function publierQuotaEbay(ebay, maintenant = Date.now()) {
  const v = ebay && typeof ebay === 'object' && ['ok', 'proche', 'epuise'].includes(ebay.niveau)
    ? { at: maintenant, niveau: ebay.niveau, panne: ebay.panne === true, pct: Number(ebay.pct) || 0, api: ebay.api || null }
    : { at: maintenant, niveau: null };
  derniere = maintenant;
  dernierPublie = v;
  publierChiffre(CHIFFRE_QUOTA, v);
  try { window.dispatchEvent(new CustomEvent('vrm:ebay-quota', { detail: v })); } catch (_) {}
  return v;
}

// Une lecture au plus toutes les 5 min (plusieurs écrans qui la demandent en même temps n'en font qu'une).
// `base` ({ url, entetes }) : sans compte eBay chez le vendeur (aucune ligne eBay de VRM), rien n'est publié — le robot ne
// parle pas d'eBay à qui n'en a pas. Base pas lue ⇒ on lit quand même le quota (« pas su » n'efface rien).
export function chargerQuotaEbay(base = null, maintenant = Date.now()) {
  if (enCours) return enCours;
  if (maintenant - derniere < GARDE_MS) return Promise.resolve(null);
  derniere = maintenant;
  enCours = (async () => {
    if (base && base.url && typeof base.entetes === 'function') {
      try {
        const r = await fetch(`${base.url}/rest/v1/app_data?id=in.(ebay_comptes,ebay_connexion,ebay_orders)&select=id&limit=1`, { headers: base.entetes(), cache: 'no-store' });
        const l = r.ok ? await r.json().catch(() => null) : null;
        if (Array.isArray(l) && !l.length) { dernierPublie = undefined; publierChiffre(CHIFFRE_QUOTA, undefined); return null; }
      } catch (_) { /* pas lu : on lit le quota */ }
    }
    let j = null;
    try { const r = await fetch('/api/sante', { cache: 'no-store' }); j = r.ok ? await r.json().catch(() => null) : null; } catch (_) { j = null; }
    return publierQuotaEbay(j && j.ok === true ? j.ebay : null);
  })().finally(() => { enCours = null; });
  return enCours;
}
