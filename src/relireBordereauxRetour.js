// ════════════════════════════════════════════════════════════════════════════
//  LES BORDEREAUX SE RELISENT AU RETOUR SUR L'APP (11 déc., Julien, iPhone, 18 h 27 :
//  « j'ai reçu par e-mail le bordereau d'une vente, mais dans VRM la vente ne se met pas
//  à jour et je ne peux pas l'imprimer »).
// ════════════════════════════════════════════════════════════════════════════
//  Mesuré sur la vraie base (lecture seule, docs/passation/2026-12-11-choisir-bordereaux.md) :
//  l'e-mail était rangé (`email_bord_{tx}`, PDF, n° de transaction, date limite) une heure
//  AVANT la capture ; la vente était lue (liste Vinted relue au retour). Mais la liste des
//  bordereaux, elle, n'était relue qu'au montage de l'écran, sur un signal de la veille
//  (src/tempsReel.js — sa fenêtre ne couvre que les 10 dernières minutes) ou sur une
//  étiquette lue. Une app iPhone gelée en arrière-plan plus de 10 min ne voyait JAMAIS le
//  bordereau arrivé pendant ce temps : vente « vers le 15 déc. » (estimation), sans PDF,
//  pas imprimable — jusqu'à fermer et rouvrir l'app.
//  Règle : au retour au premier plan après au moins `RETOUR_MIN_MS` caché (la même garde
//  que la relecture des ventes au retour), la liste des bordereaux est relue (scalaires,
//  `fetchEmailBordereaux({ force: true })`). Une lecture ratée ne change rien.
// ════════════════════════════════════════════════════════════════════════════
export const RETOUR_MIN_MS = 20000;

// `cacheDepuis` : l'heure où la page a été cachée (0 = jamais) · `maintenant` : l'heure du retour.
export function relireAuRetour(cacheDepuis, maintenant) {
  const a = Number(cacheDepuis), b = Number(maintenant);
  if (!Number.isFinite(a) || a <= 0 || !Number.isFinite(b)) return false;
  return b - a >= RETOUR_MIN_MS;
}

// Branche la relecture sur la page : `relire()` au retour (ou `plusTard()` si l'écran est gardé caché).
// Rend la fonction qui débranche.
export function brancherRelectureRetour({ relire, estCache = () => false, plusTard = null, doc = (typeof document !== 'undefined' ? document : null), horloge = () => Date.now() }) {
  if (!doc || typeof relire !== 'function') return () => {};
  let cacheDepuis = 0;
  const vis = () => {
    if (doc.hidden) { cacheDepuis = horloge(); return; }
    const ok = relireAuRetour(cacheDepuis, horloge());
    cacheDepuis = 0;
    if (!ok) return;
    if (estCache()) { if (typeof plusTard === 'function') plusTard(); return; }
    relire();
  };
  doc.addEventListener('visibilitychange', vis);
  return () => doc.removeEventListener('visibilitychange', vis);
}
