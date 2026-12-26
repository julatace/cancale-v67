// ═══════════════════════════════════════════════════════════════════════════
// LE NOM D'UN COMPTE SANS PSEUDO (17 déc. 2026, sites-suite #2180 ; repris seul le 24 déc.)
// ═══════════════════════════════════════════════════════════════════════════
// (relecture du 17 déc. : « n° 8442aaaa » à l'écran est illisible) Un compte SANS pseudo lu se dit « Compte Leboncoin 1, 2… » : son
// rang parmi les comptes sans pseudo du MÊME site, rangés par identifiant (stable : ni l'ordre de lecture ni l'arrivée d'un compte
// nommé ne le change). Module PUR : `scripts/audit-mes-comptes-sites.cjs` l'exécute et le mute.
// (24 déc.) Le rangement de « Mes comptes » par site de #2180 n'est PAS repris ici (voir docs/passation/2026-12-24-vieilles-pr-a.md).

// `aPseudo(nom)` : vrai pour un pseudo LU (src/comptesLies.js `aPseudoLu`, jamais « n° … »). ⇒ Map(`site:id` → rang).
export function rangsSansPseudo(lignes, aPseudo = (n) => !!n) {
  const par = new Map();
  for (const r of Array.isArray(lignes) ? lignes : []) {
    if (!r || r.id == null || aPseudo(r.nom)) continue;
    const l = par.get(r.site) || []; if (!l.includes(String(r.id))) l.push(String(r.id)); par.set(r.site, l);
  }
  const out = new Map();
  for (const [site, ids] of par) ids.sort().forEach((id, i) => out.set(site + ':' + id, i + 1));
  return out;
}
