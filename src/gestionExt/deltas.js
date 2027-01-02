// ════════════════════════════════════════════════════════════════════════════
//  CE QUE LE PANNEAU POSE, ET QUE L'APP REPREND (26 déc., ro-gestion) — module PUR
//  L'extension n'écrit JAMAIS la ligne `main` (§5). Depuis « Comptabilité », sur SON clic, elle range dans SA ligne `vrm_gestion_ext` :
//    { v:1, d: { 'AAAA-MM': { at, r: {…la déclaration…} | null (annulée) } }, g: { vinted_regime: { at, v }, vinted_urssaf_freq: { at, v } } }
//  L'app (et le rappel du serveur) la SUPERPOSENT à `main` : ce qui est plus récent que `vrm_gestion_ext_lu` (la date du dernier geste déjà
//  repris, dans `main`). Une fois repris, le registre de l'app fait foi : une annulation dans l'app n'est jamais ressuscitée.
// ════════════════════════════════════════════════════════════════════════════
export const LIGNE_EXT = 'vrm_gestion_ext', CLE_LU = 'vrm_gestion_ext_lu';
export const REGLAGES_EXT = { vinted_regime: ['particulier', 'micro', 'societe', 'marge'], vinted_urssaf_freq: ['mensuel', 'trimestriel'] };
const objet = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const RE_YM = /^\d{4}-(0[1-9]|1[0-2])$/;
const declOk = (r) => r === null || (!!r && Array.isArray(r.ids) && Number.isFinite(Number(r.ca)));

// Les gestes pas encore repris : { cles: { clé: valeur neuve }, at } (rien ⇒ cles vide).
export function gestesARependre(main, ext) {
  const m = objet(main), e = objet(ext), lu = Number(m[CLE_LU]) || 0, cles = {}; let at = lu;
  let reg = null;
  for (const [ym, x] of Object.entries(objet(e.d))) {
    if (!RE_YM.test(ym) || !x || !(Number(x.at) > lu) || !declOk(x.r)) continue;
    if (!reg) reg = { ...objet(m.vrm_urssaf_declare) };
    if (x.r === null) delete reg[ym]; else reg[ym] = x.r;
    at = Math.max(at, Number(x.at));
  }
  if (reg) cles.vrm_urssaf_declare = reg;
  for (const [k, permis] of Object.entries(REGLAGES_EXT)) { const x = objet(e.g)[k]; if (x && Number(x.at) > lu && permis.includes(x.v)) { cles[k] = x.v; at = Math.max(at, Number(x.at)); } }
  return { cles, at };
}
// (2 janv. 2027 — Julien : « que les données de l'extension soient que pour le compte là précis ») LES STATISTIQUES D'UN SEUL COMPTE : les lignes de
// `vrm_gestion.s` du compte de l'onglet (`cible` : { site, noms: [son pseudo, son identifiant] }), AVANT de les donner au panneau. Ce qui est
// publié pour tous les comptes ensemble (points relais, transporteurs, envois, offres, stock) n'est pas à ce compte : retiré, jamais deviné.
export function statsDuCompte(s, cible) {
  if (!s || !Array.isArray(s.v) || !s.d || !cible || !cible.site) return null;
  const noms = (cible.noms || []).map(String).filter(Boolean), vinted = cible.site === 'Vinted'; if (vinted && !noms.length) return null;
  const iS = (s.d.site || []).indexOf(cible.site), aLui = (c) => !vinted || noms.includes(String(c || ''));
  const v = iS < 0 ? [] : s.v.filter((t) => t[2] === iS && aLui((s.d.cpt || [])[t[3]])).map((t) => { const x = t.slice(); x[2] = 0; x[3] = 0; return x; });
  const rj = {}; for (const [k, J] of Object.entries(objet(s.rj))) { const i = k.indexOf('|'); if (k.slice(0, i) === cible.site && aLui(k.slice(i + 1))) for (const [j, x] of Object.entries(objet(J))) { const y = rj[j] || (rj[j] = [0, 0]); y[0] += Number(x[0]) || 0; y[1] += Number(x[1]) || 0; } }
  return { d: { ...s.d, site: [cible.site], cpt: [vinted ? noms[0] : ''] }, v, coupe: s.coupe || 0, top: (Array.isArray(s.top) ? s.top : []).filter((t) => t[5] === cible.site && (!vinted || (t[7] != null && aLui(t[7])))), pts: null, stock: null, tr: null, env: null, off: null, rj: s.rj ? rj : null, seul: { site: cible.site, nom: vinted ? noms[0] : '' } };
}
export const superposerDeltas = (main, ext) => ({ ...objet(main), ...gestesARependre(main, ext).cles });

// La ligne d'après un geste. `lu` et les dates déjà rangées bornent l'heure : une horloge en retard n'efface jamais le geste.
export function ligneAvecGeste(ext, { declare = null, annuler = null, reglage = null, lu = 0, maintenant = Date.now() } = {}) {
  const e = objet(ext), d = { ...objet(e.d) }, g = { ...objet(e.g) };
  const at = Math.max(maintenant, (Number(lu) || 0) + 1, ...[...Object.values(d), ...Object.values(g)].map((x) => (Number(x && x.at) || 0) + 1));
  for (const [ym, r] of Object.entries(objet(declare))) if (RE_YM.test(ym) && declOk(r)) d[ym] = { at, r };
  for (const ym of annuler || []) if (RE_YM.test(ym)) d[ym] = { at, r: null };
  if (reglage && REGLAGES_EXT[reglage.cle] && REGLAGES_EXT[reglage.cle].includes(reglage.v)) g[reglage.cle] = { at, v: reglage.v };
  // Ce que l'app a déjà repris n'a plus à voyager.
  const net = (o) => Object.fromEntries(Object.entries(o).filter(([, x]) => Number(x && x.at) > (Number(lu) || 0)));
  return { v: 1, d: net(d), g: net(g), at };
}
