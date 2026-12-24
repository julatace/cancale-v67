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

// (22 déc., canal test — docs/passation/2026-12-22-canal-test.md) `&canal=1` : la MÊME configuration, plus `canal` = l'état
// des nouveautés « en test » de l'extension ({ id: 'test'|'tous'|'retire' }, api/_lib/canal-test.js `etatsExtension`).
// Seules les extensions qui la connaissent (5.799.0+ ; codé en 5.748, jamais servi) le demandent : une plus ancienne refuserait la clé `canal` ENTIÈRE
// (`formeConfig`), elle reçoit donc toujours la configuration d'avant, octet pour octet. La version monte à chaque
// « Valider » ou « Retirer » (`versionCanal`) — une extension refuse une version plus basse que celle déjà reçue.
// Canal pas lu ⇒ 503 : l'extension garde ce qu'elle a (rien de neuf ne s'allume sur une lecture ratée).
export const CANAL_FACTEUR = 1000;
export function configAvecCanal(data, { config = CONFIG_EXTENSION, etats } = {}) {
  const vc = data && Number.isSafeInteger(data.versionCanal) && data.versionCanal >= 0 ? data.versionCanal % CANAL_FACTEUR : 0;
  return { ...config, version: config.version * CANAL_FACTEUR + vc, canal: etats || {} };
}

export function routeConfigExtension(req, res, repondre, { lireCanal = null, etatsExtension = null } = {}) {
  if (req.method !== 'GET') return repondre(res, 405, { ok: false, erreur: 'GET seulement' });
  const veutCanal = !!(req.query && req.query.canal === '1');
  if (!veutCanal || typeof lireCanal !== 'function') {
    const env = enveloppeConfig();
    if (!env) return repondre(res, 503, { ok: false, raison: 'cle_absente' });
    return repondre(res, 200, env);
  }
  const cle = clePriveeConfig();
  if (!cle) return repondre(res, 503, { ok: false, raison: 'cle_absente' });
  return Promise.resolve(lireCanal()).then((d) => {
    if (d === undefined) return repondre(res, 503, { ok: false, raison: 'canal_pas_lu' });
    return repondre(res, 200, enveloppeConfig(configAvecCanal(d, { etats: etatsExtension ? etatsExtension(d) : {} }), cle));
  }, () => repondre(res, 503, { ok: false, raison: 'canal_pas_lu' }));
}
