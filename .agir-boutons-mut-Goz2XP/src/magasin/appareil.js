// ════════════════════════════════════════════════════════════════════════════
//  LA COPIE DE L'APPAREIL DU MAGASIN (30 nov., lot S1a — décision de Julien du 30 nov., « ok fais tout »)
// ════════════════════════════════════════════════════════════════════════════
//  « Au démarrage, VRM affiche tout de suite les valeurs gardées sur l'appareil, marquées discrètement (« relu il y a
//  2 h ») tant qu'elles ne sont pas relues, puis les met à jour SANS déplacer l'écran. »
//
//  Chaque lecture large RÉUSSIE d'une famille est gardée sur l'appareil, dans la base IndexedDB des copies qui existe
//  déjà (`vrm_copies`, src/copieLignes.js : clé et valeur portent l'uid, un autre compte VRM efface tout, la
//  déconnexion efface tout — `effacerCopies`). Aucune nouvelle base. Au démarrage, elle est posée dans le magasin en
//  `source:'appareil'` : visible seulement par `useLigne` (marquée « relu il y a… »), JAMAIS servie à une lecture
//  réseau, jamais dans un total sûr ni dans un geste qui écrit (src/magasin/servir.js ne sert que `source:'serveur'`).
//  Un « pas de ligne » (null) n'est pas gardé : une copie de l'appareil est toujours une valeur lue.
// ════════════════════════════════════════════════════════════════════════════
import { stockageApp, MAX_LIGNE } from '../copieLignes.js';
import { magasinApp } from './magasin.js';

export const FAMILLE_COPIE = 'magasin';

const gardable = (row) => {
  try { const t = JSON.stringify(row); return typeof t === 'string' && t.length <= MAX_LIGNE && !/"pdfB64"\s*:\s*"[^"]/.test(t); } catch (_) { return false; }
};

// `lignes` : [[id, { id, owner, data } | null]] lues À L'INSTANT du serveur, pour le compte `uid`.
export async function garderSurAppareil(uid, lignes, lu, stockage = stockageApp()) {
  if (!uid || !stockage || !Array.isArray(lignes)) return false;
  const aEcrire = [], aRetirer = [];
  for (const [id, row] of lignes) { if (row && gardable(row)) aEcrire.push({ id, v: lu, row }); else aRetirer.push(id); }
  try {
    if (aEcrire.length) await stockage.ecrire(uid, FAMILLE_COPIE, aEcrire);
    if (aRetirer.length) await stockage.retirer(uid, FAMILLE_COPIE, aRetirer);
    return true;
  } catch (_) { return false; }
}

// Pose dans le magasin les copies de l'appareil de ces lignes (`source:'appareil'`) — sans jamais remplacer une valeur
// déjà relue du serveur (`plusRiche`). Rend le nombre de lignes posées.
export async function chargerDepuisAppareil(uid, ids, { stockage = stockageApp(), magasin = magasinApp() } = {}) {
  if (!uid || !stockage || !Array.isArray(ids) || !ids.length) return 0;
  let m;
  try { m = await stockage.lire(uid, FAMILLE_COPIE, ids); } catch (_) { return 0; }
  let n = 0;
  for (const [id, x] of (m || new Map())) {
    if (!x || !x.row || typeof x.row !== 'object' || x.row.id !== id || !Number.isFinite(Number(x.v))) continue;
    if (magasin.poser(id, x.row, { source: 'appareil', lu: Number(x.v) })) n++;
  }
  return n;
}
