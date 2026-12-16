// ══════════════════════════════════════════════════════════════════════════════
//  « N° 12 RECONNU » ET « L'ANCIENNE ANNONCE EST ENCORE EN LIGNE » (16 déc. 2026, lot repub-reconnu)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (16 déc.) : « Pour les repu ça doit être bien fait et je veux que quand l'extension reconnaît un numéro elle dit
// qu'elle a reconnu et elle dit si tu as oublié de supprimer l'annonce originale. » Puis : « ce n'est pas l'extension qui
// republie, c'est également dans l'application » — l'app (l'île « Reconnu par VRM ») ET le robot de l'extension le disent.
//
// <ancienne-regle>
//   · RECONNU = PAR IDENTITÉ SEULEMENT : la marque à clé « k »+marqueId LUE sur les photos de CETTE annonce désigne UN seul
//     dossier ouvert — un suivi « Republier à la main » (`vrm_repub_main`, ouvert, de CE compte de destination, avec un N°)
//     ou une fiche « En attente » marquée (`vrm_fiches_neuves`, avec un N°). Deux dossiers sous la même marque ⇒ rien
//     (« pas su »). Jamais un titre, jamais une ressemblance (§5) : 50 paires identiques, une seule désignée.
//   · L'ANCIENNE : le suivi la NOMME (sa clé) ; une fiche, par les annonces qui portent SON N° (`vinted_annonce_numeros`,
//     posé par identité). Jamais l'annonce elle-même (une marque reprise peut être sur l'ancienne aussi).
//   · ENCORE EN LIGNE = PROUVÉ : `enLigne(id)` rend true seulement si la lecture COMPLÈTE la plus récente de son compte, de
//     moins de 24 h, la montre ouverte (<enligne-regle>) ; false si cette lecture prouve qu'elle n'y est plus ; null « pas
//     su » (lecture partielle, trop vieille, ratée). Pas su ⇒ AUCUN avertissement — jamais un faux.
//   · UNE FOIS par annonce : les identifiants `idReconnu` / `idAncienne` (l'historique de l'app, le mémo de l'extension).
//   · RIEN N'EST SUPPRIMÉ : le bouton ouvre l'ancienne annonce ; supprimer reste SON clic, confirmé (§3).
// </ancienne-regle>
// Module PUR : l'app (src/ecrans/Comptabilite.jsx), l'extension (recopie par scripts/recopier-gardes-extension.cjs) et
// scripts/audit-repub-reconnu.cjs exécutent les MÊMES fonctions.

const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const idMarqueOk = (n) => Number.isInteger(n) && n > 0 && n < (1 << 20);
const idAnnonceOk = (x) => /^\d{4,15}$/.test(str(x));
const uidOk = (x) => /^\d{1,15}$/.test(str(x));
const marqueDe = (s) => { const n = Number(s && s.marqueId); return idMarqueOk(n) ? n : null; };
const destDe = (s) => (s && uidOk(s.dest) ? str(s.dest) : str(s && s.uid));

// Le dossier que la marque lue désigne pour CETTE annonce. Rend null (rien, ou deux dossiers) ou
//   { par: 'repub' | 'fiche', numero, anciens: [ids], uidAncien }.
export function dossierReconnu({ itemId, uid, code, suivis, fiches, numeros, cle = cleDefaut } = {}) {
  const m = /^k(\d{1,7})$/.exec(str(code)); const x = m ? Number(m[1]) : null;
  const id = str(itemId), u = str(uid);
  if (!idMarqueOk(x) || !idAnnonceOk(id)) return null;
  const S = suivis && typeof suivis === 'object' ? suivis : {}, F = fiches && typeof fiches === 'object' ? fiches : {};
  const ouverts = Object.entries(S).filter(([anc, s]) => s && anc !== id && marqueDe(s) === x && (!str(s.nouvelId) || str(s.nouvelId) === id) && !s.annulee && s.marquees && str(s.num));
  const fichesX = Object.values(F).filter((f) => f && !f.retireeAt && Number(f.marqueId) === x && str(f.numero));
  if (ouverts.length + fichesX.length !== 1) return null;                 // aucun, ou deux dossiers sous une marque : pas su
  if (ouverts.length) {
    const [anc, s] = ouverts[0];
    if (!uidOk(u) || destDe(s) !== u || !idAnnonceOk(anc)) return null;  // pas le compte où il republie : rien de deviné
    return { par: 'repub', numero: str(s.num), anciens: [str(anc)], uidAncien: str(s.uid) };
  }
  const f = fichesX[0], k = cle(f.numero);
  const N = numeros && typeof numeros === 'object' ? numeros : {};
  const anciens = Object.entries(N).filter(([a, e]) => a !== id && idAnnonceOk(a) && e && str(e.numero) && cle(e.numero) === k).map(([a]) => str(a));
  return { par: 'fiche', numero: str(f.numero), anciens, uidAncien: '' };
}

// L'ancienne PROUVÉE encore en ligne (la première), sinon null. `enLigne(id)` : true · false · null (pas su).
export function ancienneEnLigne(dossier, enLigne) {
  if (!dossier || !Array.isArray(dossier.anciens) || typeof enLigne !== 'function') return null;
  for (const a of dossier.anciens) { let v = null; try { v = enLigne(a); } catch (_) { v = null; } if (v === true) return a; }
  return null;
}

// Ce qu'on DIT pour CETTE annonce (une fois chacun) : « N° 12 reconnu », et l'avertissement s'il est prouvé.
export const idReconnu = (itemId, numero, cle = cleDefaut) => `repub:${str(itemId)}:${cle(numero)}`;
export const idAncienne = (itemId, numero, cle = cleDefaut) => `ancienne:${str(itemId)}:${cle(numero)}`;
export function aDire({ itemId, uid, code, suivis, fiches, numeros, enLigne, cle = cleDefaut } = {}) {
  const d = dossierReconnu({ itemId, uid, code, suivis, fiches, numeros, cle });
  if (!d) return null;
  const ancien = ancienneEnLigne(d, enLigne);
  return { item: str(itemId), uid: str(uid), numero: d.numero, par: d.par, ancien: ancien || '',
    id: ancien ? idAncienne(itemId, d.numero, cle) : idReconnu(itemId, d.numero, cle), idReconnu: idReconnu(itemId, d.numero, cle) };
}
