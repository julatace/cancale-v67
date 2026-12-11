// ═══════════════════════════════════════════════════════════════════════════
// LES COMPTES VUS PAR KOPS SEULEMENT (11 déc., ext. 5.615 `kopsbilan`) — module PUR + une petite mémoire de la page
// ═══════════════════════════════════════════════════════════════════════════
// Julien (11 déc.) : un compte qu'on ne connaît QUE par Kops (aucun onglet vinted.fr, aucune session de l'extension sur
// lui) doit le dire clairement : « Kops · achats » — un compte d'ACHAT, vu par Kops seulement, sans connexion directe,
// donc VRM ne peut rien y faire.
// La source se DÉCIDE sur les données rangées, jamais devinée :
//   · `directs` = les comptes Vinted reliés à VRM (`vinted_accounts`, lus) : { ids, noms } ; `null` = pas su ;
//   · `tiers`   = les comptes lus sur l'outil (src/kopsCapte.js `comptesDeLignesTiers`) : [{ id, pseudo, via }] ; `null` = pas su.
// kopsSeul({ id, nom }) rend :
//   'kops' | 'vtools'  vu par l'outil, et AUCUN compte relié n'a cet identifiant ni ce pseudo ;
//   false              le même identifiant est relié directement (ce n'est pas « Kops seulement ») ;
//   null               pas su (une des deux listes pas lue, compte absent de l'outil, ou un pseudo seul égal à celui d'un
//                      compte relié : ambigu) ⇒ AUCUNE étiquette plutôt qu'une fausse.
const RE_ID = /^\d{1,20}$/;
const bas = (x) => String(x == null ? '' : x).trim().toLowerCase();

export function sourcesComptes(directs, tiers) {
  const d = Array.isArray(directs) ? { ids: new Set(), noms: new Set() } : null;
  if (d) for (const a of directs) {
    const id = String((a && (a.vinted_user_id != null ? a.vinted_user_id : a.id)) || '');
    if (RE_ID.test(id)) d.ids.add(id);
    const n = bas(a && (a.login || a.nom || a.pseudo)); if (n) d.noms.add(n);
  }
  const t = Array.isArray(tiers) ? tiers.filter((e) => e && (e.via === 'kops' || e.via === 'vtools') && (RE_ID.test(String(e.id || '')) || bas(e.pseudo))) : null;
  return { directs: d, tiers: t };
}

export function kopsSeul(sources, { id = '', nom = '' } = {}) {
  const s = sources || {};
  if (!s.directs || !Array.isArray(s.tiers)) return null;
  const i = RE_ID.test(String(id || '')) ? String(id) : '';
  const n = bas(nom);
  let e = i ? s.tiers.find((x) => String(x.id || '') === i) : null;
  if (!e && n) { const l = s.tiers.filter((x) => bas(x.pseudo) === n); if (l.length === 1) e = l[0]; }
  if (!e) return null;
  if (e.id && s.directs.ids.has(String(e.id))) return false;
  if (i && s.directs.ids.has(i)) return false;
  if (bas(e.pseudo) && s.directs.noms.has(bas(e.pseudo))) return null;   // même pseudo qu'un compte relié : on ne sait pas
  return e.via;
}

// (11 déc., revue) Ce que la rangée d'un compte « Kops seulement » dit d'UTILE : combien d'achats l'outil a rangés pour CE
// compte et quand il a été lu. Par l'IDENTITÉ du compte dans l'outil : son identifiant Vinted s'il en a un, sinon (un compte
// que l'outil ne montre que par son pseudo) son pseudo DANS l'outil — jamais rapproché d'un autre compte.
// `lignes` = les lignes `achats_tiers_*` lues ; pas lues ⇒ null (la rangée ne dit rien plutôt qu'un 0).
export function infosOutil(lignes, { id = '', nom = '', via = '' } = {}) {
  if (!Array.isArray(lignes)) return null;
  const i = RE_ID.test(String(id || '')) ? String(id) : '';
  const n = bas(nom);
  if (!i && !n) return null;
  const VIA = { kops: 't3', vtools: 't2' };
  const cles = new Set(); let lu = 0, vu = false;
  for (const l of lignes) {
    if (!l || typeof l !== 'object') continue;
    if (via && VIA[via] && !new RegExp('_achats_tiers_' + VIA[via] + '$').test(String(l.id || ''))) continue;
    const a = l.achats && typeof l.achats === 'object' ? l.achats : {};
    const c = l.comptes && typeof l.comptes === 'object' ? l.comptes : {};
    const est = (cid, ps) => (i ? String(cid || '') === i : !String(cid || '') && bas(ps) === n);
    let ici = Object.values(c).some((e) => e && est(e.id, e.pseudo));
    for (const [k, r] of Object.entries(a)) if (r && est(r.compteId, r.compte)) { cles.add(r.cle || k); ici = true; }
    if (ici) { vu = true; const t = Date.parse(l.capturedAt || '') || 0; if (t > lu) lu = t; }
  }
  return vu ? { n: cles.size, lu: lu || null } : null;
}

// La mémoire de la page : posée par l'app (après la session) quand les deux listes sont LUES ; les sélecteurs de compte
// la lisent. Rien de posé ⇒ `null` partout (aucune étiquette).
let _directs = null, _tiers = null, _sources = null;
const _abonnes = new Set();
const _changer = () => { _sources = sourcesComptes(_directs, _tiers); for (const f of _abonnes) { try { f(); } catch (_) { /* rien */ } } };
export function poserComptesDirects(l) { if (Array.isArray(l)) { _directs = l; _changer(); } }
export function poserComptesTiers(l) { if (Array.isArray(l)) { _tiers = l; _changer(); } }
export const kopsSeulDe = (q) => kopsSeul(_sources, q);
export function abonnerKopsSeul(f) { _abonnes.add(f); return () => _abonnes.delete(f); }
