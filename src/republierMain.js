// ════════════════════════════════════════════════════════════════════════════
//  REPUBLIER À LA MAIN, SANS EXTENSION — L'ORDRE, LA SUPPRESSION, L'IDENTITÉ (1er déc. 2026)
// ════════════════════════════════════════════════════════════════════════════
// Julien (1er déc.) : « Je veux pouvoir republier à la main depuis mes annonces, même quand l'extension n'est pas
// connectée. Je supprime l'annonce moi-même, ou VRM le fait la prochaine fois que j'ouvre et que l'extension est
// connectée. Ensuite ça modifie mes photos avec les réglages prédéfinis (ceux de Republier), et ça envoie les photos
// dans la galerie pour que je publie moi-même sur Vinted. Je veux aussi pouvoir republier d'un compte à l'autre. »
// Puis : « le filigrane est OBLIGATOIRE sur les photos préparées » (reconnaître l'article sans risque, même avec 50
// paires identiques).
//
// Le suivi vit dans la clé EXISTANTE `vrm_repub_main` ({ [ancienId]: suivi }, synchronisée) ; ce module y ajoute :
//   · `dest`      — l'uid Vinted du compte où il republie (le même par défaut, ou un autre de SES comptes) ;
//   · `marqueId`  — l'identifiant OPAQUE de la marque à clé (src/enAttente/filigraneCle.js, 20 bits au hasard, jamais
//                   le N°, jamais celui d'un autre suivi ni d'une fiche « En attente ») posée sur CHAQUE photo préparée ;
//   · `photosAt`  — ses photos ENREGISTRÉES chez lui (le partage a réussi, ou le téléchargement est parti) ;
//     `photosOuiAt` — SA confirmation explicite « j'ai déjà mes photos » ;
//   · `supp`      — SA demande de suppression de l'ancienne : { voie: 'ext' | 'differe' | 'moi', cmd, at }.
// L'ORDRE (CLAUDE.md §3, jamais inversé) : photos et textes préparés et ENREGISTRÉS chez lui AVANT toute suppression.
// Une suppression ne part que sur SON clic, confirmée « sans retour », par la file « À distance » (`cmd_dist_*`, geste
// `supprimer`, exécuté par l'extension au nom du compte de l'onglet, sous ses gardes) — jamais automatique.
// L'IDENTITÉ (§5) : la nouvelle annonce est reliée à l'ancienne par la marque LUE sur ses photos (« k »+marqueId, écrite
// par l'extension dans `photo_marque_{uid}`), sur le compte de destination, UNE seule annonce — sinon rien (« pas su »),
// et SON clic relie (suggestion permise). Jamais par titre ni par ressemblance.
// Module PUR (aucun DOM, aucune requête) : l'app et scripts/audit-republier-main.cjs exécutent les MÊMES fonctions.

const str = (v) => String(v == null ? '' : v).trim();
const idMarqueOk = (id) => Number.isInteger(id) && id > 0 && id < (1 << 20);
const idAnnonceOk = (x) => /^\d{4,15}$/.test(str(x));
const uidOk = (x) => /^\d{1,15}$/.test(str(x));

// ── L'IDENTIFIANT DE MARQUE ─────────────────────────────────────────────────
// Tous les identifiants déjà donnés : aux fiches « En attente » (`vrm_fiches_neuves[*].marqueId`) ET aux suivis.
export function idsMarquePris({ fiches, suivis } = {}) {
  const s = new Set();
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) { const n = Number(f && f.marqueId); if (idMarqueOk(n)) s.add(n); }
  for (const x of Object.values(suivis && typeof suivis === 'object' ? suivis : {})) { const n = Number(x && x.marqueId); if (idMarqueOk(n)) s.add(n); }
  return s;
}
export function marqueDe(s) { const n = Number(s && s.marqueId); return idMarqueOk(n) ? n : null; }

// ── L'ORDRE : RIEN NE SE SUPPRIME AVANT LES PHOTOS ──────────────────────────
// Ses photos sont chez lui : enregistrées (partage réussi / téléchargées) ou SA confirmation explicite.
export function photosChezLui(s) { return !!(s && (str(s.photosAt) || str(s.photosOuiAt))); }
// Rend { ok } · { ok: false, raison: 'photos' | 'deja' | 'annulee' | 'suivi' }.
export function peutSupprimer(s) {
  if (!s || typeof s !== 'object') return { ok: false, raison: 'suivi' };
  if (s.annulee) return { ok: false, raison: 'annulee' };              // vente annulée : rien à supprimer chez Vinted
  if (!photosChezLui(s)) return { ok: false, raison: 'photos' };
  if (s.supp && ['ext', 'differe', 'moi'].includes(s.supp.voie) && s.supp.etat !== 'refaire') return { ok: false, raison: 'deja' };
  return { ok: true };
}
// La voie : l'extension connectée à CE compte (la porte `peutAgir` dit oui) ⇒ tout de suite ; sinon différée (la file
// attend que CE compte soit ouvert dans un Chrome avec l'extension). `porte` : le verdict de `agirMaintenant`.
export function voieSuppression(porte) { return porte && porte.ok === true ? 'ext' : 'differe'; }
// Le patch à écrire sur SON clic (confirmé « sans retour » pour 'ext' et 'differe'). null ⇒ rien n'est écrit.
export function demandeSuppression(s, { voie, cmd = '', at = new Date().toISOString(), confirme = false } = {}) {
  if (!peutSupprimer(s).ok || !['ext', 'differe', 'moi'].includes(voie)) return null;
  if (voie !== 'moi' && (confirme !== true || !/^cmd_dist_[a-z0-9]{8,40}$/.test(str(cmd)))) return null;
  return { supp: { voie, ...(voie !== 'moi' ? { cmd: str(cmd) } : {}), at } };
}
// Où en est la suppression. `vue` : la commande relue (`vueCommandeDistance` : attente · pris · fait · refuse ·
// incertain · perimee · annulee), undefined (en lecture) ou null (pas su). `ancienne` : 'partie' (lecture COMPLÈTE de
// CE compte) · 'en-ligne' · undefined (pas su).
//   'a-faire' · 'attente' · 'faite' · 'refusee' · 'perimee' · 'pas-su' · 'moi'
export function etatSuppression(s, { vue, ancienne } = {}) {
  const sp = s && s.supp;
  if (ancienne === 'partie') return 'faite';                           // la lecture le prouve, quelle que soit la voie
  if (!sp || !sp.voie || sp.etat === 'refaire') return 'a-faire';
  if (sp.voie === 'moi') return 'moi';
  if (vue === undefined) return 'attente';
  if (vue === null || typeof vue !== 'object') return 'pas-su';
  const e = str(vue.etat);
  if (e === 'fait') return 'faite';
  if (e === 'attente' || e === 'pris') return 'attente';
  if (e === 'perimee') return 'perimee';
  if (e === 'refuse' || e === 'annulee') return 'refusee';
  return 'pas-su';                                                     // incertain : « peut-être », jamais « faite »
}

// ── L'IDENTITÉ : LA MARQUE LUE SUR LA NOUVELLE ANNONCE ──────────────────────
// `marques` : { [idAnnonce]: code } lu par l'extension (src/enAttente/marquesLues.js) — null = pas su ⇒ rien.
// `compteDe(idAnnonce)` : l'uid du compte qui porte l'annonce (sa lecture du dressing), '' inconnu.
// `fiches` : `vrm_fiches_neuves` (une marque partagée avec une fiche ⇒ jamais reliée seule).
// Rend { [ancienId]: { nouvelId } | { doute: 'deux' | 'collision' } }.
export function liensParMarque(suivis, { marques, compteDe, fiches } = {}) {
  const out = {};
  if (!suivis || typeof suivis !== 'object' || !marques || typeof marques !== 'object') return out;
  const qui = typeof compteDe === 'function' ? compteDe : () => '';
  // Combien de fois chaque identifiant est donné (suivis + fiches) : deux fois ⇒ aucune identité.
  const nb = new Map();
  for (const x of Object.values(suivis)) { const m = marqueDe(x); if (m != null) nb.set(m, (nb.get(m) || 0) + 1); }
  for (const f of Object.values(fiches && typeof fiches === 'object' ? fiches : {})) { const m = Number(f && f.marqueId); if (idMarqueOk(m)) nb.set(m, (nb.get(m) || 0) + 1); }
  // Les annonces par code lu.
  const parCode = new Map();
  for (const [id, code] of Object.entries(marques)) { if (!idAnnonceOk(id)) continue; const c = str(code); if (!/^k\d{1,7}$/.test(c)) continue; (parCode.get(c) || parCode.set(c, []).get(c)).push(String(id)); }
  for (const [anc, s] of Object.entries(suivis)) {
    const m = marqueDe(s);
    if (m == null || !s.marquees || !idAnnonceOk(anc)) continue;
    if ((nb.get(m) || 0) > 1) { out[anc] = { doute: 'collision' }; continue; }
    const dest = uidOk(s.dest) ? str(s.dest) : str(s.uid);
    const ids = (parCode.get('k' + m) || []).filter((id) => id !== String(anc) && uidOk(dest) && str(qui(id)) === dest);
    if (ids.length === 1) out[anc] = { nouvelId: ids[0] };
    else if (ids.length > 1) out[anc] = { doute: 'deux' };
  }
  return out;
}
// Les suivis tels que la reprise du N° les lit : un lien par marque REMPLIT `nouvelId` (par: 'marque') d'un suivi qui
// n'en a pas ; un lien posé par SON clic reste le sien. Rien n'est écrit : c'est une lecture dérivée.
export function suivisAvecMarques(suivis, liens) {
  if (!suivis || typeof suivis !== 'object') return suivis;
  const l = liens && typeof liens === 'object' ? liens : {};
  let change = false; const out = { ...suivis };
  for (const [anc, x] of Object.entries(l)) {
    const s = suivis[anc];
    if (!s || s.nouvelId || !x || !x.nouvelId || String(s.marqueRefusee || '') === x.nouvelId) continue;   // SON « ce n'est pas elle » gagne
    // Une annonce déjà désignée pour une AUTRE ancienne n'est jamais prise deux fois.
    if (Object.entries(suivis).some(([k, y]) => k !== anc && y && String(y.nouvelId || '') === x.nouvelId)) continue;
    out[anc] = { ...s, nouvelId: x.nouvelId, par: 'marque' }; change = true;
  }
  return change ? out : suivis;
}
// Le compte où chercher la nouvelle (les candidats de SON clic) : la destination, sinon le compte d'origine.
export function compteDestination(s, uidOrigine) { return s && uidOk(s.dest) ? str(s.dest) : str(uidOrigine); }
