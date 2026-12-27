// ════════════════════════════════════════════════════════════════════════
// UN RÉGLAGE D'AUTOMATISATION PAS ENCORE RECOPIÉ DANS SA LIGNE (7 déc., lot reglages-donnees)
// ════════════════════════════════════════════════════════════════════════
// La ligne `vrm_reglages_auto` est la SEULE source que lit l'extension, et une clé présente dans cette ligne
// gagne sur `main` dans l'app (`superposerReglagesAuto`). Avant : `save` lançait la copie vers la ligne sans
// regarder le résultat ; une copie ratée (réseau coupé, 5xx, jeton expiré) n'était jamais refaite, et au
// retour sur l'onglet la VIEILLE valeur de la ligne écrasait son choix (« offres auto » éteint ⇒ rallumé).
// La règle : un réglage rangé ici est noté « en attente » (sur l'appareil, par compte VRM) jusqu'à ce que la
// ligne l'ait reçu. Tant qu'il est en attente, la ligne ne l'écrase JAMAIS ; on le renvoie à la place.
// Une note d'un autre compte VRM ne compte pas.
export const CLE_RA_ATTENTE = 'vrm_reglages_auto_attente';

const lireBrut = (st) => {
  try { const t = st && st.getItem(CLE_RA_ATTENTE); const o = t ? JSON.parse(t) : null; return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (_) { return {}; }
};
const ecrireBrut = (st, o) => { try { if (Object.keys(o).length) st.setItem(CLE_RA_ATTENTE, JSON.stringify(o)); else st.removeItem(CLE_RA_ATTENTE); } catch (_) {} };

// Les réglages en attente de CE compte VRM : { cle: valeur }.
export function lireAttente(st, owner) {
  if (!owner) return {};
  const o = lireBrut(st)[owner];
  return o && typeof o === 'object' && !Array.isArray(o) ? o : {};
}
export function noterAttente(st, owner, k, v) {
  if (!owner || !k) return;
  const o = lireBrut(st); o[owner] = Object.assign({}, o[owner] || {}, { [k]: v }); ecrireBrut(st, o);
}
// Levée seulement si c'est BIEN la valeur reçue par la ligne (un geste plus récent reste en attente).
export function leverAttente(st, owner, k, v) {
  if (!owner || !k) return;
  const o = lireBrut(st); const p = o[owner];
  if (!p || !Object.prototype.hasOwnProperty.call(p, k) || JSON.stringify(p[k]) !== JSON.stringify(v)) return;
  delete p[k]; if (!Object.keys(p).length) delete o[owner]; ecrireBrut(st, o);
}
// Ce que la ligne relue peut poser sur l'appareil : chaque clé présente, sauf un geste en cours ici ou un réglage
// en attente de copie. Rend { aPoser: [[k, texte]], aRenvoyer: [[k, valeur]], aLever: [[k, valeur]] } (aLever : la ligne
// porte déjà la valeur en attente).
export function decisionLigne(clesLigne, { cles, lireLocal, enCours, attente }) {
  const aPoser = [], aRenvoyer = [], aLever = [];
  const at = attente || {};
  for (const k of cles) {
    if (Object.prototype.hasOwnProperty.call(at, k)) {
      // (26 déc.) Une valeur DATÉE (`at`, la règle des offres) : la ligne plus récente gagne sur la copie en attente ici.
      const lg = clesLigne && clesLigne[k], n = (x) => (x && typeof x === 'object' && Number(x.at) > 0 ? Number(x.at) : 0);
      if (n(at[k]) && n(lg) > n(at[k]) && !(enCours && enCours(k))) { aPoser.push([k, JSON.stringify(lg)]); aLever.push([k, at[k]]); continue; }
      const dansLigne = clesLigne && Object.prototype.hasOwnProperty.call(clesLigne, k) ? JSON.stringify(clesLigne[k]) : undefined;
      if (dansLigne !== JSON.stringify(at[k])) aRenvoyer.push([k, at[k]]); else aLever.push([k, at[k]]);
      continue;
    }
    if (!clesLigne || !Object.prototype.hasOwnProperty.call(clesLigne, k) || (enCours && enCours(k))) continue;
    const txt = JSON.stringify(clesLigne[k]);
    if (lireLocal(k) !== txt) aPoser.push([k, txt]);
  }
  return { aPoser, aRenvoyer, aLever };
}
