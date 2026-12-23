// ── src/ouEstDemande.js — « Où est-elle ? » : la DEMANDE, sans rien d'autre (2 déc., main-vert) ──────────────────────────
// Sorti tel quel de src/ouEstLaPaire.js (qui le réexporte) : l'hôte monté dans la coque, la pop d'événements et la lecture des
// doublons n'ont besoin que de ceci — la règle de l'emplacement (paireASortir.js) se charge avec la feuille, à la demande.
export const EVT_OU_EST = 'vrm:ou-est';
const estObjet = (o) => !!o && typeof o === 'object' && !Array.isArray(o);

// Les N° en double publiés par l'app (`vrm_num_doublons` = { nums: [...] }) ⇒ Set de clés (`cle` : la clé des numéros).
export function doublonsAvecCle(dbl, cle) {
  const l = estObjet(dbl) && Array.isArray(dbl.nums) ? dbl.nums : [];
  return new Set(l.map((x) => cle(x)).filter(Boolean));
}

// Le geste des écrans : demander la feuille pour CE N° (rien n'est cherché ici ; un N° vide ne demande rien).
export function demanderOuEst(num, extra = {}) {
  const n = num == null ? '' : String(num).trim();
  if (!n || n.length > 32) return false;
  try { window.dispatchEvent(new CustomEvent(EVT_OU_EST, { detail: { num: n, titre: typeof extra.titre === 'string' ? extra.titre.slice(0, 120) : '', photo: typeof extra.photo === 'string' ? extra.photo : '' } })); return true; } catch (_) { return false; }
}
