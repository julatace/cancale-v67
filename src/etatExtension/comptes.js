// ── src/etatExtension/comptes.js — LES COMPTES DE LA FEUILLE « L'EXTENSION » (31 déc. 2026, v19-extfeuille) ─────────────────
// Julien (31 déc., capture de l'iPhone) : 11 comptes = 8 écrans, les comptes jamais utilisés avant ceux qui comptent.
// Règle PURE : l'ordre (ouvert maintenant, puis le plus d'annonces, puis la vente la plus récente) et le repli (un compte SANS
// annonce ET sans vente depuis 30 jours). « Pas su » ne replie jamais : un compte dont on n'a pas lu les annonces ou les ventes reste
// visible. Aucune identité devinée : la clé est `site:id`.
// `infos` : { annonces: { uid: { enligne, aconfirmer, masquees } } | null | undefined, ventes: { uid: ms | 0 } | null | undefined }.
export const VENTE_RECENTE_MS = 30 * 86400000;
const n = (v) => (Number.isInteger(v) && v >= 0 ? v : null);

// { enligne, aconfirmer, masquees, total, vente } — `null` = pas su ; `vente` 0 = liste lue, aucune vente ; `total` sans les masquées.
export function infosCompte(c, infos) {
  const id = String((c && c.id) || '');
  const a = c && c.site === 'vinted' && infos && infos.annonces ? infos.annonces[id] : null;
  const v = c && c.site === 'vinted' && infos && infos.ventes ? infos.ventes[id] : null;
  const e = a ? n(a.enligne) : null, k = a ? n(a.aconfirmer) : null, m = a ? n(a.masquees) : null;
  return { enligne: e, aconfirmer: k, masquees: m, total: e === null || k === null ? null : e + k, vente: Number.isFinite(v) && v >= 0 ? v : null };
}

export function compteEnSommeil(c, i, maintenant) {
  if (!c || c.ouvert === true || c.etat === 'agit') return false;
  if (i.total === null || i.masquees === null || i.vente === null) return false;   // pas su ⇒ visible
  return i.total === 0 && i.masquees === 0 && maintenant - i.vente > VENTE_RECENTE_MS;
}

// Rend { visibles, replies } de { c, i }. Tous en sommeil ⇒ rien n'est replié (jamais une liste vide).
export function rangerComptes(comptes, infos, maintenant = Date.now()) {
  const l = (Array.isArray(comptes) ? comptes : []).map((c, rang) => ({ c, i: infosCompte(c, infos), rang }));
  const vie = (x) => (x.c.etat === 'agit' ? 2 : x.c.ouvert === true ? 1 : 0);
  l.sort((a, b) => vie(b) - vie(a) || (b.i.total === null ? -1 : b.i.total) - (a.i.total === null ? -1 : a.i.total)
    || (b.i.vente || 0) - (a.i.vente || 0) || (Number(b.c.lu) || 0) - (Number(a.c.lu) || 0) || a.rang - b.rang);
  const visibles = l.filter((x) => !compteEnSommeil(x.c, x.i, maintenant)), replies = l.filter((x) => compteEnSommeil(x.c, x.i, maintenant));
  return visibles.length ? { visibles, replies } : { visibles: l, replies: [] };
}

// La vente la plus récente de chaque compte : les trois premières dates de sa liste (la plus récente y est), jamais la liste entière.
export const REQUETE_VENTES_RECENTES = 'app_data?id=like.harvest_*_orders_sold&select=id,cap:meta->>capturedAt,a:data->payload->my_orders->0->>date,b:data->payload->my_orders->1->>date,c:data->payload->my_orders->2->>date&order=id.asc&limit=200';
export function ventesRecentesDe(rows) {
  if (!Array.isArray(rows)) return null;
  const out = {};
  for (const r of rows) {
    const m = /^harvest_(\d{1,20})_orders_sold$/.exec(String((r && r.id) || '')); if (!m || !r.cap) continue;
    const d = [r.a, r.b, r.c].map((x) => Date.parse(String(x || ''))).filter((t) => Number.isFinite(t) && t > 0);
    out[m[1]] = d.length ? Math.max(...d) : 0;
  }
  return out;
}

// ── CE QUI ATTEND L'EXTENSION : les commandes gardées (24 h) et celles qu'elle fait, par geste. `null` = pas su. ─────────────
export const REQUETE_GARDES = 'app_data?or=(id.like.cmd_dist_*,id.like.cmd_prix_*)&meta->>etat=in.(attente,pris)&select=id,etat:meta->>etat,geste:meta->>geste,expire:meta->>expire,prisLe:meta->>prisLe&limit=300';
const PRIS_MS = 15 * 60000;   // prise sans issue depuis 15 min : pas « en cours » (la règle de src/aDistance.js)
export function gestesGardes(rows, maintenant = Date.now()) {
  if (!Array.isArray(rows)) return null;
  const par = new Map(), cours = new Set(); let n2 = 0, fin = 0;
  for (const r of rows) {
    const id = String((r && r.id) || ''); if (!/^cmd_(dist|prix)_[a-z0-9]{8,40}$/.test(id)) continue;
    if (r.etat === 'pris') { if (maintenant - (Number(r.prisLe) || 0) < PRIS_MS) cours.add(id); continue; }
    const e = Number(r.expire) || 0;
    if (r.etat !== 'attente' || !(e > maintenant)) continue;
    const g = id.startsWith('cmd_prix_') ? 'prix' : String(r.geste || '');
    par.set(g, (par.get(g) || 0) + 1); n2++;
    if (!fin || e < fin) fin = e;
  }
  return { n: n2, fin, gestes: [...par].map(([geste, k]) => ({ geste, n: k })).sort((a, b) => b.n - a.n || (a.geste < b.geste ? -1 : 1)), cours: [...cours] };
}
