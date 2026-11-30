// ════════════════════════════════════════════════════════════════════════════
//  UNE LECTURE DE LIGNE, QUELLE QUE SOIT SA PROJECTION (30 nov., lot S1a)
// ════════════════════════════════════════════════════════════════════════════
//  Ce module, pur (aucun réseau, aucun React), dit si une lecture GET de `app_data` peut être servie par le magasin,
//  et la sert : la CLÉ du cache est la ligne (son `id`) — plus l'adresse —, et une projection plus pauvre
//  (`liens:data->liens`) se fabrique depuis la projection large déjà lue (`items, liens, capturedAt…`) exactement
//  comme PostgREST la rendrait :
//    · `alias:data->clé`  ⇒ la valeur JSON (absente ⇒ null) ;
//    · `alias:data->>clé` ⇒ son TEXTE : chaîne telle quelle, booléen `true`/`false`, entier sûr en décimal, null ⇒ null ;
//      un objet, un tableau ou un nombre à virgule ⇒ PAS servi (le texte de Postgres ne se refabrique pas à l'octet près :
//      la lecture part sur le réseau comme avant) ;
//    · `id`, `owner` (avec ou sans alias) ;
//    · filtre `owner=eq.X` appliqué sur la colonne `owner` lue.
//  Tout ce qui n'est pas exactement cela (autre table, `or=`, `like.`, `order=`, `limit=`, chemin imbriqué
//  `data->a->b`, transtypage `::`, `select=data`, une clé absente de la famille, un id hors famille) ⇒ `null` : la
//  lecture n'est pas servie, elle part telle quelle (rien ne change pour elle).
// ════════════════════════════════════════════════════════════════════════════

const RE_CLE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const RE_COL = /^(?:([A-Za-z_][A-Za-z0-9_]*):)?(id|owner|data(->>?)([A-Za-z_][A-Za-z0-9_]*))$/;

const dec = (x) => { try { return decodeURIComponent(String(x).replace(/\+/g, '%20')); } catch (_) { return null; } };

// `select=` ⇒ [{ alias, col: 'id'|'owner'|'data', cle, texte }] ou null.
export function lireSelect(sel) {
  if (sel == null || sel === '' || /[()*\s"]|::/.test(sel)) return null;
  const out = [];
  for (const brut of String(sel).split(',')) {
    const m = RE_COL.exec(brut);
    if (!m) return null;
    if (m[2] === 'id' || m[2] === 'owner') out.push({ alias: m[1] || m[2], col: m[2] });
    else out.push({ alias: m[1] || m[4], col: 'data', cle: m[4], texte: m[3] === '->>' });
  }
  const alias = new Set(out.map((c) => c.alias));
  return alias.size === out.length ? out : null;
}

// La lecture `chemin` (ce qui suit `/rest/v1/`) ⇒ { famille, ids, colonnes, owner } ou null (pas servie).
// `familles` : { nom: { ids: [...], cles: [...] } } (src/magasin/familles.js).
export function analyser(chemin, familles) {
  const c = String(chemin || '');
  const q = c.indexOf('?');
  if (q < 0 || c.slice(0, q) !== 'app_data') return null;
  let ids = null, colonnes = null, owner = null;
  for (const morceau of c.slice(q + 1).split('&')) {
    if (!morceau) continue;
    const i = morceau.indexOf('=');
    if (i < 0) return null;
    const k = dec(morceau.slice(0, i)), v = dec(morceau.slice(i + 1));
    if (k == null || v == null) return null;
    if (k === 'id') {
      if (ids) return null;
      if (v.startsWith('eq.')) ids = [v.slice(3)];
      else if (/^in\.\([^()]*\)$/.test(v)) ids = v.slice(4, -1).split(',').map((x) => x.replace(/^"|"$/g, ''));
      else return null;
    } else if (k === 'select') {
      if (colonnes) return null;
      colonnes = lireSelect(v);
      if (!colonnes) return null;
    } else if (k === 'owner') {
      if (owner != null || !v.startsWith('eq.') || !v.slice(3)) return null;
      owner = v.slice(3);
    } else return null;
  }
  if (!ids || !ids.length || !colonnes || ids.some((x) => !x)) return null;
  for (const [nom, f] of Object.entries(familles || {})) {
    if (!ids.every((x) => f.ids.includes(x))) continue;
    if (!colonnes.every((col) => col.col !== 'data' || f.cles.includes(col.cle))) return null;
    return { famille: nom, ids: [...new Set(ids)], colonnes, owner };
  }
  return null;
}

// Le texte d'une valeur JSON comme le rend `->>`, ou `undefined` (ne se refabrique pas sûrement).
export function texteDe(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'string') return v;
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (typeof v === 'number' && Number.isSafeInteger(v)) return String(v);
  return undefined;
}

// Les lignes `{ id, owner, data }` ⇒ la réponse de PostgREST à la projection demandée, ou null (pas servie).
export function projeter(lignes, demande) {
  const out = [];
  for (const l of lignes) {
    if (!l || typeof l !== 'object') continue;
    if (demande.owner != null && String(l.owner) !== demande.owner) continue;
    const r = {};
    for (const c of demande.colonnes) {
      if (c.col === 'id') r[c.alias] = l.id;
      else if (c.col === 'owner') r[c.alias] = l.owner === undefined ? null : l.owner;
      else {
        const d = l.data && typeof l.data === 'object' ? l.data : {};
        const v = Object.prototype.hasOwnProperty.call(d, c.cle) ? d[c.cle] : null;
        if (c.texte) { const t = texteDe(v); if (t === undefined) return null; r[c.alias] = t; }
        else r[c.alias] = v === undefined ? null : v;
      }
    }
    out.push(r);
  }
  return out;
}

// La lecture LARGE d'une famille : une requête, toutes ses lignes, toutes les clés que l'app en lit.
export function selectLarge(famille) {
  for (const k of famille.cles) if (!RE_CLE.test(k)) throw new Error('clé de famille invalide : ' + k);
  return 'id,owner,' + famille.cles.map((k) => `d_${k}:data->${k}`).join(',');
}
export function cheminLarge(famille) {
  return `app_data?id=in.(${famille.ids.join(',')})&select=${selectLarge(famille)}`;
}
// La réponse de la lecture large ⇒ Map(id → { id, owner, data }) ou null (forme inattendue : rien n'est posé).
export function lignesDeLarge(rows, famille) {
  if (!Array.isArray(rows)) return null;
  const m = new Map();
  for (const r of rows) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !famille.ids.includes(r.id)) return null;
    const data = {};
    for (const k of famille.cles) { const v = r['d_' + k]; if (v !== null && v !== undefined) data[k] = v; }
    m.set(r.id, { id: r.id, owner: r.owner === undefined ? null : r.owner, data });
  }
  return m;
}
