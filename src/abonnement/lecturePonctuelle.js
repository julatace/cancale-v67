// ═══════════════════════════════════════════════════════════════════════════
// LA LECTURE À L'OUVERTURE (22 déc., « gratuits légers »)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (22 déc.) : au Gratuit, les annonces se mettent à jour SEULEMENT quand il ouvre l'app (ou le panneau de
// l'extension) — une lecture ponctuelle, rien en arrière-plan. À l'ouverture et à chaque retour au premier plan,
// l'app prévient le serveur (`POST /api/compte?mode=lecture-ponctuelle`, api/_lib/lecture-ponctuelle.js), qui ouvre
// une fenêtre de 10 min où la route `lignes-geste` accepte ses annonces actuelles, et note sa dernière utilisation
// (l'effacement après 3 mois sans utilisation, ÉTEINT par défaut). Au plus une fois toutes les 5 minutes.
// Offres payantes, propriétaire : le serveur répond sans rien ouvrir (aucun effet).
// ⚠️ « Pas su » ne casse rien : réseau coupé ⇒ silence, l'app marche comme avant.
// ═══════════════════════════════════════════════════════════════════════════
export const ROUTE_LECTURE = '/api/compte?mode=lecture-ponctuelle';
export const ESPACEMENT_MS = 5 * 60 * 1000;

// (23 déc., budget-vitesse) `vrmInvalideSiChange: true` : la route n'écrit AUCUNE ligne que l'app lit (sa fenêtre et sa date
// vivent côté serveur, rpc `vrm_ouverture_noter`). Sans ce drapeau, src/lecturesPartagees.js vidait TOUTES les lectures en vol
// à ce passage du démarrage : les transactions (harvest_*_txn_*) repartaient une 2ᵉ fois sur chaque écran (mesuré, train 6).
let _dernier = 0;
export async function signalerOuverture({ entetes = {}, fetcher = (typeof fetch === 'function' ? fetch : null), maintenant = Date.now() } = {}) {
  if (!fetcher || maintenant - _dernier < ESPACEMENT_MS) return null;
  _dernier = maintenant;
  try {
    const r = await fetcher(ROUTE_LECTURE, { method: 'POST', headers: { ...entetes, 'Content-Type': 'application/json' }, body: '{}', cache: 'no-store', vrmInvalideSiChange: true });
    const j = r ? await r.json().catch(() => null) : null;
    return j && j.ok === true ? j : null;
  } catch (_) { return null; }
}

// Branche le signal : maintenant, puis à chaque retour au premier plan. Rend la fonction qui débranche.
export function brancherLectureOuverture(entetes, doc = (typeof document !== 'undefined' ? document : null)) {
  const go = () => { try { signalerOuverture({ entetes: typeof entetes === 'function' ? entetes() : entetes }); } catch (_) {} };
  go();
  if (!doc || !doc.addEventListener) return () => {};
  const vu = () => { if (doc.visibilityState === 'visible') go(); };
  doc.addEventListener('visibilitychange', vu);
  return () => doc.removeEventListener('visibilitychange', vu);
}
export const _remiseAZero = () => { _dernier = 0; };
