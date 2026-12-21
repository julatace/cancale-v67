// La porte `peutAgir` et l'envoi du banc scripts/bancs/repub-reconnu-ile.cjs (20 déc., repub-reconnu-20dec) : le verdict de CHAQUE
// compte est posé par le banc (`window.__porte = { 'vinted:111': true }`) ; un compte absent ⇒ « l'extension n'a pas ce compte ».
// L'envoi ne part nulle part : il est NOTÉ (`window.__envois`). La règle elle-même : scripts/audit-agir-si-connecte.cjs.
export function agirMaintenant(site, compte, geste, par) {
  (window.__portes = window.__portes || []).push({ site, compte: String(compte), geste, par });
  const p = window.__porte || {};
  if (p[site + ':' + compte]) return { ok: true, voie: 'file', par: 'file' };
  return { ok: false, lecture: true, raison: 'ici-absente', cle: 'agir.raison.ici-absente', vars: { compte: String(compte), site }, geste: null };
}
export async function envoyerGeste(x) { (window.__envois = window.__envois || []).push(x); return { ok: true, id: 'cmd_dist_banc' + String((window.__envois || []).length).padStart(4, '0') }; }
