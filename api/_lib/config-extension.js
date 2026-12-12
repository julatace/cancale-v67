// api/_lib/config-extension.js — 5.613 (`configdistante`, 11 déc.)
// ────────────────────────────────────────────────────────────────────────────
// Julien : « L'extension doit pouvoir surtout s'adapter seule. » La CONFIGURATION DISTANTE de l'extension : des DONNÉES
// (jamais du code — Manifest V3 et le Chrome Web Store l'interdisent), servies par GET /api/compte?mode=config-extension,
// SIGNÉES ici (ECDSA P-256 / SHA-256) avec la clé privée posée dans la variable Vercel `VRM_CONFIG_CLE_PRIVEE` (PEM),
// vérifiées par l'extension avec la clé publique qu'elle porte (`CONFIG_CLES_PUBLIQUES`, background.js).
//
// Ce que la configuration PEUT dire (la forme exacte est jugée par l'extension, `formeConfig` ; toute autre clé ⇒ refusée
// entière, l'extension garde ses valeurs intégrées) :
//   · apprendre.commandes : OÙ la page « Mes commandes » de Vinted envoie sa liste (chemins à cases `{n}`, `v{n}`) — la
//     requête reste APPRISE de la page (règle de la 5.533), jamais fabriquée ;
//   · champs.commande / champs.listeCommandes : d'autres noms pour des champs que le code lit déjà ;
//   · statuts : un morceau de phrase (toutes langues) ⇒ une phrase FRANÇAISE que les règles connaissent ;
//   · versionsMin : la version minimale par capacité (ne peut que dire « trop ancienne »).
// Ce qu'elle ne peut PAS : ajouter une écriture, viser un autre hôte que vinted.*, retirer une garde, monter un plafond.
//
// Modifier la configuration : changer CONFIG ci-dessous, MONTER `version` (une version plus basse que celle déjà reçue est
// refusée), lancer `node scripts/audit-config-distante.cjs`, PR, merge : les extensions 5.617+ (codée en 5.613, jamais servie) la prennent dans les 6 h.
// Sans la clé (variable absente ou illisible) : 503, et les extensions gardent leurs valeurs intégrées.
import crypto from 'crypto';

export const CONFIG_EXTENSION = Object.freeze({
  format: 1,
  nom: 'vrm-config-extension',
  version: 1,
  emise: '2026-12-11',
  expire: '2027-06-01',
  // La liste que la page « Mes commandes » charge aujourd'hui (déjà connue du code : rien ne change tant qu'elle ne bouge pas).
  apprendre: { commandes: ['/escrow-orders/api/v{n}/current-user/escrow-orders'] },
  champs: { commande: {}, listeCommandes: [] },
  statuts: [],
  // La lecture des ventes et achats par la nouvelle liste, sur l'hôte d'API de Vinted : 5.583 (PR #1994, 11 déc.).
  versionsMin: { commandes: '5.583.0' },
});
export const CONFIG_CLE_ID = 'c1';

// La clé privée (PEM) de la variable, ou null. Les « \n » écrits à plat sont rétablis.
export function clePriveeConfig(env = process.env) {
  const brut = String((env && env.VRM_CONFIG_CLE_PRIVEE) || '').trim();
  if (!brut) return null;
  const pem = brut.includes('\\n') && !brut.includes('\n') ? brut.replace(/\\n/g, '\n') : brut;
  try { const k = crypto.createPrivateKey(pem); return k.asymmetricKeyType === 'ec' ? k : null; } catch (_) { return null; }
}

// L'enveloppe signée : { format: 1, cle, charge (le JSON exact), sig (base64, r||s) } — ou null sans clé.
export function enveloppeConfig(config = CONFIG_EXTENSION, cle = clePriveeConfig()) {
  if (!cle) return null;
  const charge = JSON.stringify(config);
  const sig = crypto.sign('sha256', Buffer.from(charge, 'utf8'), { key: cle, dsaEncoding: 'ieee-p1363' }).toString('base64');
  return { format: 1, cle: CONFIG_CLE_ID, charge, sig };
}

export function routeConfigExtension(req, res, repondre) {
  if (req.method !== 'GET') return repondre(res, 405, { ok: false, erreur: 'GET seulement' });
  const env = enveloppeConfig();
  if (!env) return repondre(res, 503, { ok: false, raison: 'cle_absente' });
  return repondre(res, 200, env);
}
