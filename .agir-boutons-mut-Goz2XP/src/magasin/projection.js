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
//  (5 déc.) `limit=N` (avec `offset` absent ou 0) = la première page de `lireTout`, bornée à N lignes.
//  Tout ce qui n'est pas exactement cela (autre table, `or=`, `like.`, un autre `order=`, un `offset` non nul, chemin imbriqué
//  `data->a->b`, transtypage `::`, `select=data`, une clé absente de la famille, un id hors famille) ⇒ `null` : la
//  lecture n'est pas servie, elle part telle quelle (rien ne change pour elle).
// ════════════════════════════════════════════════════════════════════════════

const RE_CLE = /^[A-Za-z_][A-Za-z0-9_]*$/;
const RE_COL = /^(?:([A-Za-z_][A-Za-z0-9_]*):)?(id|owner|data(?:(->>?)([A-Za-z_][A-Za-z0-9_]*))?)$/;

const dec = (x) => { try { return decodeURIComponent(String(x).replace(/\+/g, '%20')); } catch (_) { return null; } };

// `select=` ⇒ [{ alias, col: 'id'|'owner'|'data', cle, texte }] ou null.
export function lireSelect(sel) {
  if (sel == null || sel === '' || /[()*\s"]|::/.test(sel)) return null;
  const out = [];
  for (const brut of String(sel).split(',')) {
    const m = RE_COL.exec(brut);
    if (!m) return null;
    if (m[2] === 'id' || m[2] === 'owner') out.push({ alias: m[1] || m[2], col: m[2] });
    else if (m[2] === 'data') out.push({ alias: m[1] || 'data', col: 'donnees' });
    else out.push({ alias: m[1] || m[4], col: 'data', cle: m[4], texte: m[3] === '->>' });
  }
  const alias = new Set(out.map((c) => c.alias));
  return alias.size === out.length ? out : null;
}

// La lecture `chemin` (ce qui suit `/rest/v1/`) ⇒ { groupes, ids, colonnes, owner, scalaires } ou null (pas servie).
// `familles` : src/magasin/familles.js. `scalaires` : la lecture ne demande que des textes (`->>`), `id`, `owner` —
// une telle lecture (« la version », « la date de capture ») est servie si le groupe est frais, mais ne déclenche
// JAMAIS la lecture large (elle partirait plus lourde qu'avant).
export function analyser(chemin, familles) {
  const c = String(chemin || '');
  const q = c.indexOf('?');
  if (q < 0 || c.slice(0, q) !== 'app_data') return null;
  let ids = null, colonnes = null, owner = null, ordre = null, limite = null;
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
    } else if (k === 'order') {
      // `lireTout` ajoute `order=id.asc` (un ordre stable d'une page à l'autre) : servi trié par id.
      if (ordre != null || !/^id(\.(asc|desc))?$/.test(v)) return null;
      ordre = v === 'id.desc' ? 'desc' : 'asc';
    } else if (k === 'limit') {
      // (5 déc., vitesse) `lireTout` met sa page dans l'adresse (`limit=` / `offset=`, plus `Range` : Chromium refusait la
      // compression). La PREMIÈRE page (`offset` absent ou 0) se sert comme `Range: 0-(N-1)` : bornée à N lignes.
      if (limite != null || !/^[1-9]\d*$/.test(v)) return null;
      limite = Number(v);
    } else if (k === 'offset') {
      // Une AUTRE page ⇒ pas servie : elle part telle quelle, comme avant.
      if (v !== '0') return null;
    } else return null;
  }
  if (!ids || !ids.length || !colonnes || ids.some((x) => !x)) return null;
  const groupes = groupesDe(ids, familles);
  if (!groupes) return null;
  // Chaque clé demandée doit être CONNUE de chaque groupe touché (PostgREST applique la projection à toutes les lignes) :
  // un groupe lu entier connaît tout ; un groupe projeté, seulement ses clés.
  for (const col of colonnes) {
    if (col.col === 'donnees') { if (!groupes.every((g) => g.entiere)) return null; continue; }
    if (col.col === 'data' && !groupes.every((g) => g.entiere || g.cles.includes(col.cle))) return null;
  }
  const scalaires = colonnes.every((col) => col.col === 'id' || col.col === 'owner' || (col.col === 'data' && col.texte));
  return { groupes, ids: [...new Set(ids)], colonnes, owner, scalaires, ordre, limite };
}

// Les GROUPES lus d'un coup qui portent toutes ces lignes, ou null (une ligne hors des familles).
//   · famille à `ids` (une liste fixe, ex. Vestiaire) : le groupe est la famille entière (une lecture `in.(…)`) ;
//   · famille à `motif` (ex. `ebay_orders` + le suffixe d'un compte) : chaque ligne est son propre groupe (une lecture
//     `eq.` — on ne lit jamais les lignes des autres comptes pour en servir une) ;
//   · `entiere: true` : des lignes LÉGÈRES lues entières (`data`) — jamais une ligne qui porte un PDF, une photo ou une
//     liste longue (§4.4) ; toute clé, et `select=data`, s'en servent.
export function groupesDe(ids, familles) {
  const out = new Map();
  for (const id of new Set(ids.map(String))) {
    let g = null;
    for (const [nom, f] of Object.entries(familles || {})) {
      if (f.ids && f.ids.includes(id)) { g = { nom, ids: f.ids, cles: f.cles || [], entiere: f.entiere === true }; break; }
      if (f.motif && f.motif.test(id)) { g = { nom: nom + ':' + id, ids: [id], cles: f.cles || [], entiere: f.entiere === true }; break; }
    }
    if (!g) return null;
    out.set(g.nom, g);
  }
  return [...out.values()];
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
  // Comme Postgres sur une colonne texte (`id`, collation C de Supabase) : ordre des octets.
  const triees = demande.ordre ? lignes.slice().sort((a, b) => { const x = String(a && a.id), y = String(b && b.id); return (x < y ? -1 : x > y ? 1 : 0) * (demande.ordre === 'desc' ? -1 : 1); }) : lignes;
  for (const l of triees) {
    if (!l || typeof l !== 'object') continue;
    if (demande.owner != null && String(l.owner) !== demande.owner) continue;
    const r = {};
    for (const c of demande.colonnes) {
      if (c.col === 'id') r[c.alias] = l.id;
      else if (c.col === 'donnees') r[c.alias] = l.data && typeof l.data === 'object' ? l.data : null;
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

// La lecture LARGE d'un groupe : une requête, toutes ses lignes, toutes les clés que l'app en lit (ou `data` entière
// pour un groupe de lignes légères).
export function selectLarge(groupe) {
  if (groupe.entiere) return 'id,owner,data';
  for (const k of groupe.cles) if (!RE_CLE.test(k)) throw new Error('clé de famille invalide : ' + k);
  return 'id,owner,' + groupe.cles.map((k) => `d_${k}:data->${k}`).join(',');
}
export function cheminLarge(groupe) {
  const filtre = groupe.ids.length === 1 ? `eq.${groupe.ids[0]}` : `in.(${groupe.ids.join(',')})`;
  return `app_data?id=${filtre}&select=${selectLarge(groupe)}`;
}
// La réponse de la lecture large ⇒ Map(id → { id, owner, data }) ou null (forme inattendue : rien n'est posé).
export function lignesDeLarge(rows, groupe) {
  if (!Array.isArray(rows)) return null;
  const m = new Map();
  for (const r of rows) {
    if (!r || typeof r !== 'object' || typeof r.id !== 'string' || !groupe.ids.includes(r.id) || m.has(r.id)) return null;
    let data;
    if (groupe.entiere) {
      if (r.data !== null && (typeof r.data !== 'object' || Array.isArray(r.data))) return null;
      data = r.data;
    } else {
      data = {};
      for (const k of groupe.cles) { const v = r['d_' + k]; if (v !== null && v !== undefined) data[k] = v; }
    }
    m.set(r.id, { id: r.id, owner: r.owner === undefined ? null : r.owner, data });
  }
  return m;
}
