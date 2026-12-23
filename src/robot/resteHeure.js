// ═══════════════════════════════════════════════════════════════════════════
// CE QU'IL RESTE POUR L'HEURE, ET DEUX COPIES DE VRM (23 déc., ext. 5.775 `resteheure`, `copieseule`)
// ═══════════════════════════════════════════════════════════════════════════
// La SOURCE est ce que l'extension pose dans SA présence : `data.heure` = { [compte]: { r: reste, m: plafond de l'heure
// (SA cadence, la prudence, la montée), z: réserve de ses gestes, f: en file, p: prochaine (ms), j: plafond du jour } }
// (background.js `heurePourPresence`, la règle du compteur en essai) ; `data.copie` = { retrait, autre }. Rien n'est
// calculé ici : relu, borné, dit. Un nombre absent ou faux ⇒ « — » (jamais un 0 inventé).
const ENTIER = (x, max) => (Number.isInteger(x) && x >= 0 && x <= max ? x : null);
export function heureLue(heure, maintenant = Date.now()) {
  if (!heure || typeof heure !== 'object' || Array.isArray(heure)) return null;
  const out = [];
  for (const [compte, x] of Object.entries(heure).slice(0, 3)) {
    if (!/^\d{1,20}$/.test(compte) || !x || typeof x !== 'object') continue;
    const p = Number(x.p);
    out.push({ compte, reste: ENTIER(x.r, 1000), max: ENTIER(x.m, 1000), reserve: ENTIER(x.z, 100), file: ENTIER(x.f, 10000),
      prochaine: Number.isFinite(p) && p > maintenant - 60000 && p < maintenant + 7 * 864e5 ? p : null, jour: x.j === 1, retrait: x.rt === 1 });
  }
  return out.length ? out : null;
}
export function phraseHeure(h, tr, heureCourte) {
  if (!h) return '';
  if (h.jour) return tr('extp.heure.jour');
  const a = h.reste == null ? tr('extp.heure.reste_passu') : tr('extp.heure.reste', { n: h.reste });
  const b = h.file == null ? tr('extp.heure.file_passu') : tr('extp.heure.file', { m: h.file });
  const c = h.file && h.prochaine ? ', ' + tr('extp.heure.prochaine', { h: heureCourte(h.prochaine) }) : '';
  return `${a} · ${b}${c}`;
}
export function copieLue(copie) {
  return copie && typeof copie === 'object' && copie.retrait === true ? { retrait: true } : null;
}
