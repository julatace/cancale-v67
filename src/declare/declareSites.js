// ═══════════════════════════════════════════════════════════════════════════
// « COMBIEN JE DÉCLARE », DANS L'APP — SITE PAR SITE, SANS RIEN SAISIR (15 déc. 2026)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (sur la page publique) : « Ça ne doit pas demander le relevé, ça doit aller le chercher sur Vinted. » Dans l'app,
// Argent → Déclarer dit déjà LE montant de la période (la ligne publiée `vinted_urssaf_mois`, `usePrevisionUrssaf`) ; ici,
// le même montant DÉCOMPOSÉ par site, lu dans la MÊME ligne : les mois de la période (`mois[].par[site] = { n, ca }`, l'argent
// REÇU, compté le jour où il est reçu — `ventesDeclarables`), sans aucune saisie.
// AUCUNE règle neuve (§5, §11) : on ne fait que sommer, par site, les mois que la carte somme déjà. Un site que VRM n'a pas
// lu à la publication (`sources[site] === 'pasSu'` : Leboncoin, eBay, Vestiaire) vaut `null` (« — »), avec SA raison et le
// geste qui le lit (ouvrir son écran) — jamais 0, jamais un champ à remplir. Vinted est toujours lu (la ligne n'existe pas sans).
// Module PUR : exécuté par scripts/audit-combien-declare.cjs (A2).
// ═══════════════════════════════════════════════════════════════════════════
import { PLATEFORMES } from '../seuilsAnnee.js';

const cts = (x) => { const n = Number(x); return Number.isFinite(n) ? Math.round(n * 100) : null; };

// ligne : la ligne publiée `vinted_urssaf_mois` (ou null) ; yms : les mois « AAAA-MM » de la période.
// → null (rien de publié) · [{ site, etat: 'lu' | 'pasLu', n, centimes }] dans l'ordre fixe des sites, ceux qui comptent :
//   un site lu SANS vente dans la période n'est pas montré (aucune rangée « 0 € » qui ne dit rien), un site pas lu l'est
//   toujours (c'est ce qui manque au total).
export function sitesDeclarer({ ligne, yms } = {}) {
  if (!ligne || !Array.isArray(ligne.mois) || !Array.isArray(yms) || !yms.length) return null;
  const src = ligne.sources && typeof ligne.sources === 'object' ? ligne.sources : {};
  const set = new Set(yms);
  const acc = {};
  for (const m of ligne.mois) {
    if (!m || !set.has(m.ym) || !m.par || typeof m.par !== 'object') continue;
    for (const [p, v] of Object.entries(m.par)) {
      if (!v) continue;
      const c = cts(v.ca);
      if (c == null) continue;
      const q = acc[p] || (acc[p] = { n: 0, centimes: 0 });
      q.n += Number(v.n) || 0; q.centimes += c;
    }
  }
  const noms = [...new Set([...PLATEFORMES, ...Object.keys(acc)])];
  const out = [];
  for (const p of noms) {
    if (src[p] === 'pasSu') { out.push({ site: p, etat: 'pasLu', n: null, centimes: null }); continue; }
    const q = acc[p];
    if (q && (q.n > 0 || q.centimes !== 0)) out.push({ site: p, etat: 'lu', n: q.n, centimes: q.centimes });
  }
  return out;
}
