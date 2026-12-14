// api/_lib/sites-relies.js
// ════════════════════════════════════════════════════════════════════════════
// « A-T-IL RELIÉ UN SITE ? » — LA MÊME RÉPONSE POUR TOUS LES E-MAILS DU CYCLE
// (7 déc., fix-mails-cycle — §2.11 : « Vinted n'est pas la plateforme principale des autres vendeurs »).
// ════════════════════════════════════════════════════════════════════════════
// Avant : la série des inscrits (inscrits-mails.js) et l'e-mail « ce qui n'est pas relié » de l'essai
// (relances-essai.js) ne lisaient QUE `vinted_accounts` : un vendeur Leboncoin, eBay ou Vestiaire seul, déjà branché,
// recevait « Branche ton premier compte, ouvre Vinted » et jamais « Tes données t'attendent ».
// Ici, au nom d'UN vendeur (owner explicite, clé de service) : Vinted (`vinted_accounts`), Leboncoin (`lbc_accounts`),
// Vestiaire (`vc_session`), eBay (`ebay_comptes`, un compte encore relié) — les règles de l'app (src/comptesLies.js),
// projections scalaires seulement (jamais `select=data`).
// Trois états par site : true relié · false aucun compte · null pas su. Puis `un` : true dès qu'UN site est relié ;
// false seulement si les quatre sont LUS sans compte ; sinon null (pas su ⇒ aucun e-mail ne promet rien).
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';
import { comptesLbcLies, comptesVcLies, comptesEbayLies } from '../../src/comptesLies.js';

const SUPABASE_URL = () => process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const SERVICE = () => process.env.SUPABASE_SERVICE_KEY || '';
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {});

async function lireReel(chemin) {
  if (!SERVICE()) return null;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL()}/rest/v1/${chemin}`, { headers: { ...sbCle(SERVICE()) } });
    if (!r.ok) return null;
    const j = await r.json();
    return Array.isArray(j) ? j : null;
  } catch (_) { return null; }
}

// Le résumé pur, sur des lectures déjà faites (null = lecture ratée).
export function resumeSites({ vinted, lbc, vc, ebay }) {
  const sites = {
    vinted: Array.isArray(vinted) ? vinted.length > 0 : null,
    leboncoin: Array.isArray(lbc) ? comptesLbcLies(objet(lbc[0] && lbc[0].a), {}).length > 0 : null,
    vestiaire: Array.isArray(vc) ? comptesVcLies(vc[0] || null).filter((c) => !c.nonIdentifie).length > 0 : null,
    ebay: Array.isArray(ebay) ? comptesEbayLies({ comptes: ebay[0] && ebay[0].comptes }).filter((c) => !c.delie).length > 0 : null,
  };
  const v = Object.values(sites);
  const un = v.includes(true) ? true : v.every((x) => x === false) ? false : null;
  return { ...sites, un };
}

// Les quatre lectures de CE vendeur. `lire(chemin)` rend un tableau ou null (injectable au banc).
export async function sitesRelies(owner, { lire = lireReel } = {}) {
  const o = encodeURIComponent(String(owner || ''));
  if (!o) return { vinted: null, leboncoin: null, vestiaire: null, ebay: null, un: null };
  const [vinted, lbc, vc, ebay] = await Promise.all([
    lire(`vinted_accounts?owner=eq.${o}&select=vinted_user_id&limit=1`),
    lire(`app_data?owner=eq.${o}&id=eq.lbc_accounts&select=a:data->accounts&limit=1`),
    lire(`app_data?owner=eq.${o}&id=eq.vc_session&select=id:data->>id,at:data->>at,comptes:data->comptes&limit=1`),
    lire(`app_data?owner=eq.${o}&id=eq.ebay_comptes&select=comptes:data->comptes&limit=1`),
  ]);
  return resumeSites({ vinted, lbc, vc, ebay });
}
