// ═══════════════════════════════════════════════════════════════════════════
// LA VEILLE DES CHIFFRES, CÔTÉ SERVEUR (11 nov., lot agent2-veille)
// ═══════════════════════════════════════════════════════════════════════════
// ⚠️⚠️ (18 déc., Julien : « encore un truc de débile, je viens de recevoir mon récap de mon
// chiffre d'affaires de juin ») LA VEILLE NE SONNE PLUS JAMAIS. Elle comparait le CA publié
// d'un appareil à celui de la veille : le 18 déc. à 10 h, un téléphone qui n'avait pas encore
// lu les prix des ventes Pro a publié juin sans elles (« mises à part, réessaie ») et la veille
// a fait une notification « Ton CA de juin est passé de… » — une comparaison de l'app avec
// elle-même, ni argent ni geste (§2.7, §2.10). La DÉTECTION reste (src/veilleChiffres.js, la
// ligne `vrm_veille_chiffres`), lisible en silence dans Réglages → « Tout va bien ? ».
// Ici ne restent que les lectures/écritures au nom du vendeur (utilisées par d'autres
// notifications : enligne, baisse, essoufflement) et une route muette pour les anciennes
// versions de l'app qui appellent encore `/api/push` action `veille`.
// La porte finale : `CATS_SILENCIEUSES` dans api/_lib/push.js. Ne pas rebrancher.
// ═══════════════════════════════════════════════════════════════════════════
import { proprietaireCourant } from './owner.js';
import { sbCle } from './cle.js';
import { fetchAvecDelai } from './fetch-delai.js';   // (11 nov.) chaque appel sortant a un délai

export const RAISON_SILENCE = 'contrôle interne : jamais notifié';
// Gardée pour l'ancien appelant (cron d'une version déployée avant, audits) : ne lit rien, n'écrit rien, n'envoie rien.
export async function notifierAlertesChiffres() {
  return { envoye: false, n: 0, raison: RAISON_SILENCE };
}

// ── La version « route » (`/api/push`, action `veille`) : au nom du vendeur de la
// session (`contexteVendeur`), clé de service, lignes filtrées par `owner`.
const SUPABASE_URL = process.env.SUPABASE_URL || 'https://lgonxzrzjcqthjtbdpzo.supabase.co';
const cleService = () => process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY || '';
export async function getRowVendeur(id) {
  const owner = proprietaireCourant();
  if (!owner || !cleService()) return undefined;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?id=eq.${encodeURIComponent(id)}&owner=eq.${encodeURIComponent(owner)}&select=data`, { headers: sbCle(cleService()) });
    if (!r.ok) return undefined;
    const j = await r.json();
    if (!Array.isArray(j)) return undefined;
    return (j[0] && j[0].data) || null;
  } catch (_) { return undefined; }
}
export async function ecrireVendeur(id, data) {
  const owner = proprietaireCourant();
  if (!owner || !cleService()) return false;
  try {
    const r = await fetchAvecDelai(`${SUPABASE_URL}/rest/v1/app_data?on_conflict=owner,id`, {
      method: 'POST', headers: { ...sbCle(cleService()), 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify([{ owner, id, data, updated_at: new Date().toISOString() }]),
    });
    return !!(r && r.ok);
  } catch (_) { return false; }
}
export async function notifierAlertesDuVendeur() {
  // Une ancienne app appelle encore cette route : 200, rien envoyé (jamais une erreur qui la ferait réessayer).
  return { status: 200, envoye: false, raison: RAISON_SILENCE };
}
