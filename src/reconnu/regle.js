// ══════════════════════════════════════════════════════════════════════════════
//  « RECONNU PAR VRM » — LA MARQUE SUIT LA PAIRE D'UN COMPTE À L'AUTRE (14 déc. 2026, lot filigrane-dossiers)
// ══════════════════════════════════════════════════════════════════════════════
// Julien (14 déc.) : « Il va pouvoir reconnaître, même si on publie sur un autre compte, qu'on a supprimé une annonce mais
// qu'on l'a republiée sur un autre. Grâce au filigrane, ça va attribuer un numéro et tout reconnaître. » Puis : « Si on ne
// prévient pas l'application […] elle doit reconnaître le filigrane et dire à l'utilisateur : "j'ai reconnu que tu as publié
// l'annonce sur un autre compte, voici le numéro", puis attribuer le numéro comme d'habitude. »
//
// Module PUR (aucun DOM, aucune lecture). La numérotation (src/ecrans/Comptabilite.jsx, <numerotation-passage>) l'appelle ;
// scripts/audit-reconnu-filigrane.cjs EXÉCUTE ce bloc avec ces fonctions. L'IDENTITÉ est celle de src/enAttente.js
// (`identiteEnAttente` : la marque à clé « k »+marqueId LUE par l'extension, jamais un titre, jamais une ressemblance).
//
// CE QUE CE MODULE AJOUTE :
//   1. `republiables` — les dossiers marqués dont l'annonce a DISPARU (supprimée ou remplacée, pas vendue) : une annonce neuve,
//      sur N'IMPORTE QUEL compte, attend la lecture de ses photos avant de recevoir un N° neuf (sinon le N° neuf partait avant que
//      l'extension ait lu la marque, et la paire republiée sur un autre compte changeait de N°) ;
//   2. `reprenableParMarque` — le filet : une annonce qui a quand même reçu un N° NEUF automatique (pas écrit sur le carton, pas
//      posé à la main, aucune vente) reprend le N° de SON dossier quand sa marque est lue ; le N° neuf reste brûlé (pool, §5) ;
//   3. `classerReconnue` — ce qu'on DIT : republiée (une ancienne annonce du même dossier n'est plus là) ou publiée ;
//   4. `refuseePour` — SON « Ce n'est pas la même paire » : la marque ne relie plus CETTE annonce à CE dossier.
const str = (v) => String(v == null ? '' : v).trim();
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };

export const CLE_HISTORIQUE = 'vrm_reconnu_historique';   // [{ id, sorte, numero, item, de, vers, ancien, fiche, photo, titre, at, defait? }]
export const CLE_REFUS = 'vrm_reconnu_refus';             // { [itemId]: { fiche, numero, at } } — SON « Ce n'est pas la même paire »
export const CLE_EXPLIQUE = 'vrm_filigrane_explique';     // { at } — la courte explication vue une fois (tous appareils)
export const HISTORIQUE_MAX = 120;

// Les dossiers MARQUÉS dont aucune annonce présente ne porte plus le N° (et qu'aucune vente ne porte) : une annonce neuve peut
// être SA republication, sur n'importe quel compte. `porte(cleN)` : une AUTRE annonce présente porte ce N° ; `vendu(cleN)`.
export function republiables(ouvertes, { porte = () => false, vendu = () => false, dejaVus = new Set(), cle = cleDefaut } = {}) {
  const out = new Set();
  for (const f of Array.isArray(ouvertes) ? ouvertes : []) {
    if (!f || f.retireeAt || !f.marquees || f.marqueId == null || !str(f.numero)) continue;
    const k = cle(f.numero);
    if (!dejaVus.has(k)) continue;          // jamais publiée : la règle d'avant (le compte choisi) s'applique
    if (porte(k) || vendu(k)) continue;     // encore en ligne ailleurs, ou vendue : pas une republication
    out.add(String(f.id));
  }
  return out;
}

// Une annonce DÉJÀ numérotée peut-elle reprendre le N° de son dossier ? Seulement un N° NEUF donné automatiquement, qu'il
// n'a pas encore écrit sur un carton (« C'est écrit »), sans vente, jamais posé à la main, ni déjà repris / relié.
export function reprenableParMarque(cur, { vendu = () => false, cle = cleDefaut } = {}) {
  if (!cur || !str(cur.numero)) return false;
  if (!cur.auto || cur.manuelAt || cur.enAttente || cur.recreeDe || cur.sansFiligrane) return false;
  if (cur.nouveau && cur.nouveau.ecrit) return false;
  return !vendu(cle(cur.numero));
}

// SON « Ce n'est pas la même paire » pour CETTE annonce et CE dossier.
export function refuseePour(refus, itemId, ficheId) {
  const r = refus && typeof refus === 'object' ? refus[str(itemId)] : null;
  return !!(r && ficheId != null && str(r.fiche) === str(ficheId));
}

// Ce qu'on dit d'une annonce reliée PAR LA MARQUE. `numeros` : les fiches d'annonces (après le passage) ; `presents` : Set des
// annonces présentes ; `uid` : le compte de l'annonce. Rend { sorte: 'republiee' | 'publiee', de, vers, ancien }.
//   republiee : une AUTRE annonce porte ce N° et n'est plus présente (supprimée, remplacée) — la plus récente est « l'ancienne » ;
//   publiee   : la première annonce de ce dossier.
export function classerReconnue({ itemId, uid, numero, numeros = {}, presents = new Set(), cle = cleDefaut } = {}) {
  const k = cle(numero), id = str(itemId);
  const anciennes = Object.entries(numeros && typeof numeros === 'object' ? numeros : {})
    .filter(([x, e]) => x !== id && e && cle(e.numero) === k && !presents.has(String(x)))
    .sort((a, b) => String(b[1].numberedAt || '').localeCompare(String(a[1].numberedAt || '')));
  if (!anciennes.length) return { sorte: 'publiee', de: '', vers: str(uid), ancien: '' };
  const [ancien, e] = anciennes[0];
  return { sorte: 'republiee', de: str(e.accountId), vers: str(uid), ancien: String(ancien) };
}

// L'historique : ajoute les événements jamais vus (par `id`), le plus récent d'abord, borné. Rend { liste, neufs }.
export function ajouterHistorique(liste, evts) {
  const l = Array.isArray(liste) ? liste.filter((x) => x && x.id) : [];
  const vus = new Set(l.map((x) => String(x.id)));
  // (16 déc., repub-reconnu) `vus` : les identifiants qu'un événement dit AUSSI (« l'ancienne est encore en ligne » dit déjà
  // « N° 12 reconnu » : ce dernier ne se redit pas ensuite). L'inverse non : l'avertissement reste à dire.
  for (const x of l) for (const v of Array.isArray(x.vus) ? x.vus : []) vus.add(String(v));
  const neufs = (Array.isArray(evts) ? evts : []).filter((x) => x && x.id && !vus.has(String(x.id)) && (vus.add(String(x.id)), (Array.isArray(x.vus) ? x.vus : []).forEach((v) => vus.add(String(v))), true));
  return { liste: [...neufs, ...l].slice(0, HISTORIQUE_MAX), neufs };
}
// L'identifiant d'un événement : une annonce, un N° (une reconnaissance par annonce, jamais répétée) ; un conflit, sa paire.
export const idEvenement = (sorte, item, numero) => `${sorte === 'conflit' ? 'conflit' : 'annonce'}:${str(item)}:${cleDefaut(numero)}`;
