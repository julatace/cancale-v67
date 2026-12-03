// ═══════════════════════════════════════════════════════════════════════════
// LA BARRE DES SITES D'AUJOURD'HUI (3 déc., Julien : « la pastille ça doit être beau »)
// ═══════════════════════════════════════════════════════════════════════════
// Quatre pilules, toujours dans cet ordre : Vinted · Leboncoin · Vestiaire · eBay. Ce module ne LIT rien et ne
// recalcule rien (§5 « une règle, un propriétaire ») : il range, site par site, les lignes de `lignesFraicheur`
// (src/fraicheurComptes.js) que la ligne de fraîcheur de la coque PUBLIE (`publierFraicheur`, champ `comptes`).
// Un site prend l'état de son compte le PLUS en retard :
//   · `pas-connecte` : un compte jamais relu ou délié (le geste : se connecter / relier) ;
//   · `ancien`       : un compte à relire (plus de 24 h, `A_RELIRE_MS`) ou ses ventes en retard — l'âge du plus ancien ;
//   · `frais`        : tout est relu — l'âge du compte relu le moins récemment (jamais le plus flatteur) ;
//   · `encours`      : la ligne de fraîcheur lit encore (rien n'est affirmé) ;
//   · `passu`        : la lecture de ce site a échoué — « — », jamais « ok ».
// Un compte masqué par lui ou banni ne compte pas (même tri que `fraicheurUnique`). Un site où il n'a AUCUN compte
// n'est pas montré ; s'il n'en a aucun nulle part, les quatre sont montrés « pas connecté » (le geste : brancher).
export const SITES_BARRE = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
const NOMS = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire', ebay: 'eBay' };

const tsDe = (v) => { const t = typeof v === 'number' ? v : Date.parse(String(v || '')); return Number.isFinite(t) && t > 0 ? t : null; };

// L'âge court d'une lecture : { n, u } avec u = 'instant' | 'min' | 'h' | 'j' (mêmes paliers qu'`ageCourt`, EtatComptes).
export function ageCompact(t, maintenant = Date.now()) {
  const x = tsDe(t); if (x == null) return null;
  const min = Math.max(0, Math.round((maintenant - x) / 60000));
  if (min <= 1) return { n: 0, u: 'instant' };
  if (min < 60) return { n: min, u: 'min' };
  const h = Math.round(min / 60);
  if (h < 48) return { n: h, u: 'h' };
  return { n: Math.round(h / 24), u: 'j' };
}

// `f` : la fraîcheur publiée (`fraicheurPubliee()`), `undefined` tant qu'elle n'a rien dit.
// Rend `null` quand la barre se tait (hors ligne, base injoignable : l'état existant parle), sinon
// [{ site, nom, etat, lu, age, n }] dans l'ordre fixe.
export function etatsSites(f, maintenant = Date.now()) {
  if (f && f.etat === 'cache' && (f.raison === 'hors-ligne' || f.raison === 'base')) return null;
  const c = f && f.comptes;
  if (!f || f.etat === 'encours' || !c || !Array.isArray(c.lignes)) return SITES_BARRE.map((site) => ({ site, nom: NOMS[site], etat: 'encours', lu: null, age: null, n: 0 }));
  const passu = new Set((Array.isArray(c.passu) ? c.passu : []).map((x) => String(x).toLowerCase()));
  const actives = c.lignes.filter((l) => l && SITES_BARRE.includes(l.plateforme) && !String(l.bloque || '').startsWith('masqué') && l.etat !== 'banni');
  const aucun = !actives.length && !passu.size;
  const out = [];
  for (const site of SITES_BARRE) {
    const ls = actives.filter((l) => l.plateforme === site);
    if (passu.has(NOMS[site].toLowerCase())) { out.push({ site, nom: NOMS[site], etat: 'passu', lu: null, age: null, n: ls.length }); continue; }
    if (!ls.length) { if (aucun) out.push({ site, nom: NOMS[site], etat: 'pas-connecte', lu: null, age: null, n: 0, aucunCompte: true }); continue; }
    const jamais = ls.filter((l) => l.etat === 'jamais' || l.etat === 'delie');
    const gestes = ls.filter((l) => l.geste && l.etat !== 'jamais' && l.etat !== 'delie');
    if (jamais.length && jamais.length === ls.length) { out.push({ site, nom: NOMS[site], etat: 'pas-connecte', lu: null, age: null, n: ls.length }); continue; }
    if (gestes.length || jamais.length) {
      // Le plus ancien : la lecture du compte (ou de ses ventes, quand ce sont elles qui sont en retard).
      const dates = gestes.map((l) => (l.etat === 'a-relire' ? tsDe(l.lu) : (l.ventesRetard ? tsDe(l.ventesRetard.lu) : tsDe(l.lu)))).filter((x) => x != null);
      const lu = dates.length ? Math.min(...dates) : null;
      out.push({ site, nom: NOMS[site], etat: 'ancien', lu, age: ageCompact(lu, maintenant), n: ls.length });
      continue;
    }
    const dates = ls.map((l) => (l.etat === 'ouvert' ? (tsDe(l.lu) || maintenant) : tsDe(l.lu))).filter((x) => x != null);
    const lu = dates.length ? Math.min(...dates) : null;
    out.push({ site, nom: NOMS[site], etat: lu == null ? 'passu' : 'frais', lu, age: ageCompact(lu, maintenant), n: ls.length });
  }
  return out;
}
