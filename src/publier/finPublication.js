// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// « PRÉPARER SUR LE TÉLÉPHONE, ELLE ATTEND, ELLE SE PUBLIE DÈS QUE L'EXTENSION EST CONNECTÉE » (22 déc., annonce-complete).
// Branché sur l'EXISTANT, aucune deuxième file : la file `vrm_aussi_file` (src/enAttente/fileAussi.js — une tâche par site et
// par N°, jamais deux ; le compte CHOISI, refusée « autre-compte » si l'onglet est sur un autre compte ; plafonds, prudence,
// arrêt au captcha de l'extension), la programmation (src/serie/programme.js `progDemande`, ext. `publierprog`), la
// notification « en ligne » unique par article (api/_lib/enligne-notif.js, mémo `vrm_enligne_dit`).
// Règle PURE : scripts/audit-fin-publication.cjs l'exécute.
//   · Trois choix à la fin : « dès que mon ordinateur est connecté » (par défaut si l'extension n'est pas connectée ICI),
//     « Programmer », « Publier à la main ».
//   · L'état de l'annonce : « En attente de l'extension » · « Programmée » · « En cours » · « Publiée, à confirmer » ·
//     « En ligne ✓ » (SEULEMENT quand la relecture du dressing a relié SON identifiant) · « Refusée : raison ».
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
export const CHOIX_FIN = Object.freeze(['connecte', 'programmer', 'main']);
export function choixParDefaut({ extConnectee = false } = {}) { return extConnectee ? '' : 'connecte'; }

// `job` : la tâche de la file (ou absente) ; `idsLus` : Set des identifiants d'annonces Vinted RELUS dans le dressing ;
// `maintenant` : ms. Rend { etat, raison? } — etat : 'aucune' · 'programmee' · 'attente' · 'en-cours' · 'a-confirmer' ·
// 'en-ligne' · 'refusee' · 'annulee'.
export function etatAnnonceFile(job, idsLus = null, maintenant = Date.now()) {
  const j = job && typeof job === 'object' ? job : null;
  if (!j) return { etat: 'aucune' };
  const raison = String(j.raison || '').slice(0, 240);
  if (j.etat === 'annule') return { etat: 'annulee' };
  if (j.etat === 'fait') {
    const vu = idsLus && typeof idsLus.has === 'function' && j.id && idsLus.has(String(j.id));
    return { etat: vu ? 'en-ligne' : 'a-confirmer' };
  }
  if (j.etat === 'en-cours' || j.etat === 'brouillon') return { etat: 'en-cours' };
  if (j.etat === 'pas-su' || j.etat === 'arrete') return { etat: 'refusee', raison };
  if (j.etat === 'a-choisir') return { etat: 'refusee', raison: raison || 'a-choisir' };
  const a = j.prog && Number(j.prog.a);
  if (Number.isFinite(a) && a > maintenant) return { etat: 'programmee', a };
  return { etat: 'attente', ...(raison ? { raison } : {}) };
}
// Les identifiants relus dans le dressing (la carte des annonces reliées par la lecture : `vinted_annonce_numeros`).
export function idsLusDe(carte) { return new Set(Object.keys(carte && typeof carte === 'object' ? carte : {}).filter((k) => /^\d{3,14}$/.test(k))); }
