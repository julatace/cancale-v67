// ═══════════════════════════════════════════════════════════════════════════
// LIRE UNE ANNONCE VINTED PAR L'EXTENSION — commande `lireAnnonce` (ext. 5.818.0, capacité `lireannonce`)
// ═══════════════════════════════════════════════════════════════════════════
// 28 déc. (Julien : « des erreurs comme ça, on ne peut pas en avoir d'autres » — VRM lui demandait d'ouvrir une annonce sur
// Vinted alors que l'extension était connectée). Quand eBay ou Republier attend la DESCRIPTION ou les PHOTOS d'une annonce,
// l'app demande à l'extension de la lire (une lecture de SA propre annonce par la page vinted.fr, budget de lecture, une
// requête à la fois ; la fiche est rangée dans `vinted_item_details`, la ligne que le serveur eBay lit) et continue.
// Pas possible d'ici ⇒ la raison PRÉCISE (`lireAnnonce.raison.*`), jamais « ouvre-la sur Vinted ».
// Règle pure (aucune lecture, aucune langue) + l'envoi par la fonction de commande donnée (`vmrCmd`).
// Exécutée par scripts/audit-lire-annonce.cjs.

export const CAP_LIRE_ANNONCE = 'lireannonce';
export const RAISONS_LECTURE = Object.freeze(['absente', 'retard', 'pasConnecte']);

// `sait` : extSait('lireannonce') — 'ok' · 'retard' · 'absente' ; `connecte` : l'extension est connectée à CE compte Vinted ici
// (true · false), ou null quand le compte n'est pas connu (l'extension le vérifie elle-même : compte de l'onglet, son dressing).
export function voieLireAnnonce({ sait, connecte = null } = {}) {
  if (sait === 'absente') return { ok: false, raison: 'absente' };
  if (sait !== 'ok') return { ok: false, raison: 'retard' };
  if (connecte === false) return { ok: false, raison: 'pasConnecte' };
  return { ok: true, raison: null };
}
export const cleRaisonLecture = (r) => 'lireAnnonce.raison.' + (RAISONS_LECTURE.includes(r) ? r : 'retard');

// Rend { ok: true, photos, description } quand la fiche est RANGÉE ; sinon { ok: false, raison (phrase de l'extension) | null, code }.
export async function lireAnnonceExt(cmd, { uid = '', id } = {}, delaiMs = 60000) {
  if (typeof cmd !== 'function' || !/^\d{4,15}$/.test(String(id || ''))) return { ok: false, raison: null, code: 'invalide' };
  let r = null;
  try { r = await cmd({ cmd: 'lireAnnonce', ...(/^\d{1,20}$/.test(String(uid || '')) ? { uid: String(uid) } : {}), id: String(id) }, delaiMs); } catch (_) { r = null; }
  if (r && r.accepte === true && r.etape === 'fait') return { ok: true, photos: Number(r.photos) || 0, description: r.description === true };
  return { ok: false, raison: r && typeof r.raison === 'string' && r.raison.trim() ? r.raison.trim() : null, code: String((r && (r.code || r.etape)) || 'muette') };
}

// Une seule lecture par annonce et par écran ouvert (pas de rafale ; l'extension, elle, n'en fait partir qu'une à la fois) : `memo`
// est une Map gardée par l'appelant ; rend la promesse en cours ou déjà finie pour CET identifiant.
export function lireUneFois(memo, cmd, { uid = '', id } = {}) {
  const k = String(id || '');
  if (memo && memo.has(k)) return memo.get(k);
  const p = lireAnnonceExt(cmd, { uid, id });
  if (memo) memo.set(k, p);
  return p;
}
