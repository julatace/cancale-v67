// ── L'ÉTAPE « COMMUNAUTÉ » D'UN NOUVEAU COMPTE (26 déc.) : QUAND ELLE SE MONTRE ────────────────────────────
// Julien : « au moment de son inscription, il doit dire est-ce que tu voudrais t'afficher dans la carte de tous les
// resellers… et après il peut remodifier dans les paramètres ». Une étape courte, UNE fois :
//   · un compte créé AVANT cette version ne la voit jamais ; une date de création pas lue ⇒ jamais (« pas su » n'est pas « nouveau ») ;
//   · la mémoire est le réglage SYNCHRONISÉ `vrm_communaute_accueil` { v, vu, choix, carte, classement, groupe } (SYNC_KEYS),
//     posé dès qu'elle s'ouvre : montrée sur un appareil, plus jamais nulle part, répondue ou non ;
//   · nuage pas lu, abonnement pas lu ou fermé, une autre feuille ouverte ⇒ elle attend, rien n'est marqué.
export const CLE_ACCUEIL_COMMUNAUTE = 'vrm_communaute_accueil';
export const COMPTES_DEPUIS = '2026-12-27T00:00:00.000Z';

export function etapeAMontrer({ user = null, etat = null, nuageLu = false, acces = null, occupe = false } = {}) {
  if (nuageLu !== true || acces !== true || occupe) return false;
  if (etat && typeof etat === 'object' && (etat.vu || etat.choix)) return false;
  const cree = Date.parse((user && user.created_at) || '');
  return Number.isFinite(cree) && cree >= Date.parse(COMPTES_DEPUIS);
}
export const marquerVue = (etat, maintenant = Date.now()) => ({ ...(etat && typeof etat === 'object' ? etat : {}), v: 1, vu: (etat && etat.vu) || new Date(maintenant).toISOString() });

// Les choix au départ : TOUT éteint. Le classement affiche un pseudo et une ville, et la base (019) demande d'être sur la
// carte : l'allumer allume la carte (dit à l'écran) ; éteindre la carte éteint le classement.
export const CHOIX_DEPART = Object.freeze({ carte: false, classement: false });
export function changerChoix(c, cle, oui) {
  const n = { ...c, [cle]: oui === true };
  if (cle === 'classement' && n.classement) n.carte = true;
  if (cle === 'carte' && !n.carte) n.classement = false;
  return n;
}
