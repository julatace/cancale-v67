// ═════════════════════════════════════════════════════════════════════════════
//  UNE OFFRE LEBONCOIN QUI ATTEND SA RÉPONSE (30 nov. 2026, extension 5.466.0 — `lbcaccepteroffre`)
// ═════════════════════════════════════════════════════════════════════════════
// Julien : « fait pareil pour leboncoin » (après « Accepter » dans les messages Vinted, 5.463.0 : « c'est à l'extension
// d'aller appuyer sur accepter, elle doit tout faire »).
//
// Les offres d'une conversation Leboncoin sont celles que l'extension a CAPTÉES dans le fil (5.435, `lbc-inject.js`
// `offreMsgLbc`) et rangées dans `lbc_fil_{conv}.offres` : { id (n° du message), at, deMoi, c (centimes ou null), s (le
// statut tel que Leboncoin l'écrit, ou '') }. ⚠️ Aucune offre Leboncoin n'a encore été MESURÉE : le statut est lu tel quel,
// jugé par des mots (accept / refus / expir / attente) ; un statut qu'aucun mot ne reconnaît vaut « inconnu » ⇒ AUCUN
// bouton (jamais deviné). Un statut absent (`''`) vaut « attente » : l'extension revérifie À L'ÉCRAN (le bouton appris doit
// être là) avant tout clic.
//
// Règle PURE, la même dans l'app (boutons), le fond de l'extension (garde avant d'ouvrir l'onglet) et lbc-ecrire.js (garde
// dans la page) : le bloc <offre-lbc-regle> est RECOPIÉ tel quel (`node scripts/audit-lbc-accepter-offre.cjs --recopie`).
// ═════════════════════════════════════════════════════════════════════════════

// <offre-lbc-regle>
const OFFRE_LBC_ACCEPTEE = /accept/i;
const OFFRE_LBC_REFUSEE = /declin|refus|reject|denied|deny|cancel|annul|withdraw|retir/i;
const OFFRE_LBC_EXPIREE = /expir|outdated|time[ _-]?out|closed|ferm|obsolete|perim/i;
const OFFRE_LBC_ATTENTE = /pending|waiting|attente|open|new|created|sent|proposed|submitted|ongoing|en[ _-]?cours|in[ _-]?progress|to[ _-]?answer|unanswered/i;
// L'état d'UNE offre, par son statut lu : 'attente' · 'acceptee' · 'refusee' · 'expiree' · 'inconnu'.
function etatOffreLbc(s) {
  const t = String(s == null ? '' : s).trim();
  if (!t) return 'attente';
  if (OFFRE_LBC_ACCEPTEE.test(t)) return 'acceptee';
  if (OFFRE_LBC_REFUSEE.test(t)) return 'refusee';
  if (OFFRE_LBC_EXPIREE.test(t)) return 'expiree';
  if (OFFRE_LBC_ATTENTE.test(t)) return 'attente';
  return 'inconnu';
}
// L'offre du fil qui attend SA réponse : la DERNIÈRE offre du fil, faite par l'autre personne (`deMoi === false` — « pas
// su » ne vaut pas « de lui »), encore en attente, avec un montant LU (centimes). Sinon null : aucun bouton.
// (Une offre plus récente — la sienne, une contre-offre, une autre de l'acheteur — remplace la précédente.)
function offreLbcEnAttente(offres) {
  const l = (Array.isArray(offres) ? offres : []).filter((o) => o && /^[\w-]{1,64}$/.test(String(o.id || '')));
  if (!l.length) return null;
  const t = (o) => { const x = Date.parse(String(o.at || '')); return Number.isFinite(x) ? x : 0; };
  const der = l.slice().sort((a, b) => t(a) - t(b))[l.length - 1];
  if (der.deMoi !== false) return null;
  if (etatOffreLbc(der.s) !== 'attente') return null;
  if (!(Number.isInteger(der.c) && der.c >= 100 && der.c < 10000000)) return null;
  return { id: String(der.id), c: der.c, at: String(der.at || ''), s: String(der.s || '') };
}
// Les offres qui ne sont plus à trancher se disent (sans bouton) : 'acceptee' · 'refusee' · 'expiree' · 'inconnu', ou null.
function offreLbcTranchee(offres) {
  const l = (Array.isArray(offres) ? offres : []).filter((o) => o && /^[\w-]{1,64}$/.test(String(o.id || '')));
  if (!l.length) return null;
  const t = (o) => { const x = Date.parse(String(o.at || '')); return Number.isFinite(x) ? x : 0; };
  const der = l.slice().sort((a, b) => t(a) - t(b))[l.length - 1];
  if (der.deMoi !== false) return null;
  const e = etatOffreLbc(der.s);
  return e === 'attente' ? null : { id: String(der.id), etat: e, c: Number.isInteger(der.c) ? der.c : null };
}
// </offre-lbc-regle>

// Le plancher d'une annonce Leboncoin (la même règle que la garde de l'extension, `plancherPourGarde`) : le N° posé par
// IDENTITÉ (`vrm_lbc_liens[annonce]`), sa fiche (une seule fiche pour ce N°), puis `plancherBaisse` (prix mini, sinon achat
// + 10 %). Rend { c, de } · null (aucun plancher connu) · undefined (pas su : N° porté par deux fiches).
function plancherOffreLbc({ annonce, liens, fiches, achats, cleNum, plancherBaisse }) {
  const l = liens && typeof liens === 'object' ? liens[String(annonce)] : null;
  const n = l == null ? '' : typeof l === 'object' ? String(l.numero || l.num || '') : String(l);
  if (!n || typeof cleNum !== 'function' || typeof plancherBaisse !== 'function') return null;
  const k = cleNum(n);
  const memes = Object.values(fiches && typeof fiches === 'object' ? fiches : {}).filter((f) => f && typeof f === 'object' && f.numero != null && cleNum(f.numero) === k);
  if (memes.length > 1) return undefined;
  return plancherBaisse(memes[0] || { numero: n }, achats || null);
}

export { OFFRE_LBC_ACCEPTEE, OFFRE_LBC_REFUSEE, OFFRE_LBC_EXPIREE, OFFRE_LBC_ATTENTE, etatOffreLbc, offreLbcEnAttente, offreLbcTranchee, plancherOffreLbc };
