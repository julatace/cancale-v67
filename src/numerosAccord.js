// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  VRM PROPOSE LE N°, IL ACCEPTE — OU « TOUJOURS ACCEPTER » (30 déc. 2026, décision de Julien)
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  Julien (30 déc.) : « même si l'extension est connectée après que l'article a été posté, il faut quand même que l'article
//  ait un numéro automatique. L'extension doit proposer le numéro. Et après, on choisit si on accepte tout le temps que VRM a
//  attribué un numéro ou pas. »
//
//  CE QUE ÇA CHANGE — seulement le N° NEUF (le prochain libre, `prochainLibre` / son modèle) :
//    ⚠️⚠️ (30 déc. soir, décision de Julien : « Donner le N° tout seul ») LE DÉFAUT EST AUTOMATIQUE, pour tous (nouveaux et
//      existants) : réglage absent, illisible, ou `toujours` absent ⇒ le N° neuf est donné tout seul (la plaque le frappe, une
//      ligne discrète au journal : « N° 42 donné à <titre> »). Seul un `toujours: false` POSÉ par SON geste (« Me demander à
//      chaque fois », Réglages ou panneau) fait PROPOSER. Ne pas remettre « proposer » par défaut (audit-numeros-accord §A0).
//    · « Donner le N° tout seul » (`toujours` ≠ false) ⇒ le N° neuf est donné tout seul ;
//    · « Me demander à chaque fois » (`toujours: false`) ⇒ VRM PROPOSE le N° (« VRM propose N° 104 ») ; SON « Accepter » le
//      donne — ce N°-là, et seulement s'il est encore le prochain libre (sinon la proposition change, rien n'est écrit).
//  Ne change pas : un N° qui vient d'une IDENTITÉ (vente de la même annonce, N° réservé à la publication, annonce republiée,
//  même photo, filigrane, SA saisie) se pose toujours tout seul — ce n'est pas VRM qui attribue, c'est le N° de l'article.
//  Ce n'est pas une invitation à écrire un N° sur un carton (décision du 11 déc., `audit-numeros-sans-suggestion`) : la
//  proposition parle de VRM qui ATTRIBUE un N°, jamais de l'écrire.
//
//  LE RÉGLAGE : la clé synchronisée `vrm_numeros_accord` (une par compte VRM) — dans `main` quand l'app la range, dans la ligne
//  `vrm_reglages_auto` quand le panneau la range (src/reglagesAutoLigne.js : la ligne gagne). Jamais un drapeau du navigateur.
//    { v: 1, toujours: bool, at, acceptes: { [idAnnonce]: { n: 'N°', at } } }   (200 acceptations au plus, les plus récentes)
//  JS pur : scripts/audit-numeros-accord.cjs l'EXÉCUTE (et le bloc <numerotation-passage>), mutations comprises.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const CLE_ACCORD_NUM = 'vrm_numeros_accord';
export const ACCEPTES_MAX = 200;
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// L'identité d'un N° : la même que `cleNum` d'App.jsx (« 007 » = « 7 », « B007 » = « B7 »).
const cleDefaut = (v) => {
  let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, '');
  if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1');
  return s;
};
const NUM_FORME = /^([A-Z]{1,3})?\d{1,6}$/;

// Le réglage, toujours complet. Absent ou illisible ⇒ donner tout seul (le défaut, 30 déc. soir) ; `toujours: false` posé ⇒ proposer.
export function lireAccordNum(brut) {
  const o = objet(brut) || {};
  const acceptes = {};
  for (const [id, x] of Object.entries(objet(o.acceptes) || {})) {
    if (!/^\d{1,20}$/.test(id)) continue;
    const n = objet(x) ? x.n : x;
    const c = cleDefaut(n);
    if (!c || !NUM_FORME.test(c)) continue;
    acceptes[id] = { n: String(n).trim().slice(0, 12), at: objet(x) && Number.isFinite(Number(x.at)) ? Number(x.at) : 0 };
  }
  return { toujours: o.toujours !== false, at: Number.isFinite(Number(o.at)) ? Number(o.at) : 0, acceptes };
}

// Le N° neuf `numero` pour l'annonce `id` : 'donner' (toujours, ou SON acceptation de CE N°) · 'proposer' (rien n'est écrit).
// Une acceptation d'un AUTRE N° (le prochain libre a changé depuis) ne donne rien : la proposition change, il l'accepte à nouveau.
export function decisionNeufAccord({ accord, id, numero, cle = cleDefaut } = {}) {
  const a = lireAccordNum(accord);
  if (a.toujours) return 'donner';
  const x = a.acceptes[String(id == null ? '' : id)];
  const k = cle(numero);
  return x && k && cle(x.n) === k ? 'donner' : 'proposer';
}

// SON geste ⇒ la nouvelle valeur du réglage. `demande` : { toujours?: bool, accepter?: { [id]: N° } }. Rend { ok, valeur } ou
// { ok: false, code }. « Toujours » se règle dans les deux sens ; une acceptation est gardée (les plus récentes), jamais un N°
// d'une autre forme. Rien d'autre n'est écrit : le N° lui-même est donné par la numérotation (app ou serveur), qui relit tout.
export function accordAvec(actuelle, demande, maintenant = Date.now()) {
  const d = objet(demande);
  if (!d) return { ok: false, code: 'forme' };
  const a = lireAccordNum(actuelle), t = Number(maintenant) || 0;
  if (d.toujours != null && typeof d.toujours !== 'boolean') return { ok: false, code: 'forme' };
  const acceptes = { ...a.acceptes };
  const acc = objet(d.accepter);
  if (d.accepter != null && !acc) return { ok: false, code: 'forme' };
  for (const [id, n] of Object.entries(acc || {})) {
    const c = cleDefaut(n);
    if (!/^\d{1,20}$/.test(id) || !c || !NUM_FORME.test(c)) return { ok: false, code: 'forme' };
    acceptes[id] = { n: String(n).trim().slice(0, 12), at: t };
  }
  const garde = Object.entries(acceptes).sort((x, y) => (y[1].at - x[1].at) || x[0].localeCompare(y[0])).slice(0, ACCEPTES_MAX);
  return { ok: true, valeur: { v: 1, toujours: d.toujours == null ? a.toujours : d.toujours, at: t, acceptes: Object.fromEntries(garde) } };
}

// Les propositions d'un passage : [{ id, numero, titre, photo, uid }] ⇒ une carte { [id]: N° } (ce que le serveur rend).
export const carteePropositions = (l) => Object.fromEntries((Array.isArray(l) ? l : []).filter((x) => x && x.id != null && x.numero).map((x) => [String(x.id), String(x.numero)]));
