// ════════════════════════════════════════════════════════════════════════════
//  LA LIGNE `vrm_gestion` : LE DÉTAIL QUE L'APP PUBLIE POUR LE PANNEAU (26 déc., ro-gestion) — module PUR
//  Propriétaire : l'écran Ventes (il a toutes les sources). Une ligne à elle (jamais `main`), lue PROJETÉE, mois par mois :
//    { v:1, at, pays, pc: { types, typesVinted }, fe: les frais eBay hors vente,
//      m: { m2026_12: { d: [lignes de `ventesDeclarables`], r: [lignes du relevé de Ventes] } },   ⇐ le détail d'UN mois
//      s: { … }  (statistiques, voir `statsPubliees`) }
//  Aucun calcul : les lignes mêmes des règles, resserrées. L'an dernier et cette année (comme le relevé).
// ════════════════════════════════════════════════════════════════════════════
export const LIGNE_GESTION = 'vrm_gestion';
export const cleMois = (ym) => 'm' + String(ym).replace('-', '_');
const SITES = ['Vinted', 'Leboncoin', 'eBay', 'Vestiaire', 'Ailleurs'];
const nb = (x) => (x == null || !Number.isFinite(Number(x)) ? null : Math.round(Number(x) * 100) / 100);

// Une ligne de `ventesDeclarables` → [id, site, ts, reçu €, prix € | null, frais € | null, date de vente ms | null, drapeaux, mois du versement, compte]
const serrer = (l, compte) => [String(l.id), SITES.indexOf(l.plateforme) >= 0 ? SITES.indexOf(l.plateforme) : String(l.plateforme || ''), l.ts == null ? null : Number(l.ts), nb(l.eur), nb(l.ca), nb(l.frais), Date.parse(l.dateVente || '') || null, (l.declaree ? 'd' : '') + (l.apres ? 'a' : ''), l.ymVers || '', String(compte || ''), String(l.titre || '').slice(0, 80)];
const deplier = (t, ym) => ({ id: t[0], plateforme: typeof t[1] === 'number' ? SITES[t[1]] : t[1], ts: t[2], ym, eur: t[3], ...(t[4] == null ? {} : { ca: t[4] }), frais: t[5] == null ? undefined : t[5], dateVente: t[6] ? new Date(t[6]).toISOString() : '', declaree: String(t[7]).includes('d'), apres: String(t[7]).includes('a'), ymVers: t[8] || '', titre: t[10] || '' });

export function publicationMois({ lignes, releve, compteDe = () => '', depuis }) {
  if (!Array.isArray(lignes) || !Array.isArray(releve)) return null;
  const m = {}, ou = new Map(), de = (ym) => m[cleMois(ym)] || (m[cleMois(ym)] = { d: [], r: [] });
  for (const l of lignes) { if (!l || !l.id || !l.ym || String(l.ym) < depuis) continue; de(l.ym).d.push(serrer(l, compteDe(l))); ou.set(String(l.id), l.ym); }
  for (const r of releve) { const k = r[0] === 'Vinted' ? 'vinted:' + r[2] : String(r[2]), ym = ou.get(k); if (ym) de(ym).r.push(r); }
  return m;
}
// Le mois `ym` de la ligne lue : null = pas lu. Un mois absent d'une ligne lue ENTIÈRE est vide ; le lecteur pose `m[clé] = null` pour « pas lu ».
export function declDuMois(pub, ym) {
  if (!pub || !pub.m) return null;
  const x = pub.m[cleMois(ym)]; if (x === null) return null;
  const d = x && Array.isArray(x.d) ? x.d : [];
  return { lignes: d.map((t) => deplier(t, ym)), aDater: [], ecartees: [], comptes: Object.fromEntries(d.filter((t) => t[9]).map((t) => [t[0], t[9]])) };
}
export const relevesDuMois = (pub, ym) => { const x = pub && pub.m ? pub.m[cleMois(ym)] : null; return x && Array.isArray(x.r) ? x.r : null; };
