// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES VRAIS CHOIX DE VINTED DANS LA FICHE (20 déc., catalogue-vinted — Julien : « il faut absolument que l'extension capte un
// coup toutes les marques proposées par Vinted, pour après pouvoir faire une liste déroulante quand on veut créer une annonce.
// Pareil pour les catégories, pour les tailles, pour les états, pour tout […] en fonction de chaque catégorie, il faut que
// l'extension puisse s'adapter à ce que Vinted demande »).
//
// Module PUR (aucune lecture, aucune écriture) : l'app l'importe, l'extension en porte la copie empaquetée
// (scripts/recopier-gardes-extension.cjs, bloc <gardes-app> — jamais réécrite à la main). Tout vient de ce que SA page
// vinted.fr a reçu :
//   · le schéma d'UNE catégorie : la réponse de `POST /api/v2/item_upload/attributes` que la page « Vendre » demande quand
//     une catégorie est choisie (déjà apprise depuis la 5.414, `grilleTailles`) — chaque attribut : son code, son nom,
//     obligatoire ou non, une ou plusieurs valeurs, SES valeurs { id, titre } ;
//   · les marques : les réponses que la page reçoit quand il tape une marque (une adresse qui finit par `/brands`, apprise
//     de la page, jamais écrite ici) — Vinted ne sert les marques que par recherche : la liste GRANDIT, elle n'est jamais
//     dite complète ;
//   · l'arbre des catégories (`item_upload/catalogs`, 5.243) — une capture partielle n'écrase jamais une complète.
// AUCUN identifiant n'est écrit à la main : une forme inconnue rend null (« pas su »), jamais une liste inventée.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

const texte = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
export const normVinted = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const idNum = (v) => { const n = Number(v); return Number.isSafeInteger(n) && n > 0 && n < 1e12 ? n : 0; };
const parse = (c) => { if (c && typeof c === 'object') return c; try { return JSON.parse(String(c)); } catch (_) { return null; } };
const oui = (o) => !!(o && (o.required === true || o.is_required === true || o.mandatory === true));

export const MARQUES_MAX = 60000;
export const OPTIONS_MAX = 400;
// Les codes que le formulaire de VRM connaît déjà sous un autre nom (la fiche : taille, état, couleur, marque).
export const CODES_FICHE = Object.freeze({ size: 'taille', status: 'etat', condition: 'etat', color: 'couleur', brand: 'marque', material: 'matiere' });

// ── LE FORMULAIRE QUI SUIT LA CATÉGORIE (26 déc. ; la règle entière et son pourquoi : champsCategorie.js, qui le réexporte) ──
export const CHAMPS_BASE = Object.freeze(['marque', 'etat', 'couleur']);
const RE_MESURE = /^measurements?(_|$)/;
export const estMesure = (code) => RE_MESURE.test(String(code || ''));
const MESURES = Object.freeze({ measurement_length: 'longueur', measurement_width: 'largeur' });
// Une mesure saisie en centimètres : nombre de 0,1 à 999,9, sinon null.
export function mesureLue(v) {
  const t = String(v == null ? '' : v).trim().replace(',', '.').replace(/\s*cm$/i, '');
  if (!/^\d{1,3}(\.\d)?$/.test(t)) return null;
  const n = Number(t); return n > 0 ? n : null;
}

// Les champs à montrer pour CE schéma. Rend { lu, mesures: [clé], champs: [{ cle, code, nom, requis, multi, max, options }] }.
// `cle` : taille · etat · couleur · marque · matiere · mesures · 'attr:<code>'.
export function formulaireCategorie(champs) {
  const vide = (cle) => ({ cle, code: '', nom: '', requis: false, multi: false, max: 1, options: [] });
  if (!Array.isArray(champs)) return { lu: false, mesures: [], champs: CHAMPS_BASE.map(vide) };
  const out = []; const mes = [];
  for (const c of champs) {
    if (!c || typeof c.code !== 'string' || !c.code) continue;
    if (estMesure(c.code)) {
      const k = MESURES[c.code];
      if (k) { if (!mes.includes(k)) mes.push(k); } else for (const x of ['longueur', 'largeur']) if (!mes.includes(x)) mes.push(x);
      const deja = out.find((x) => x.cle === 'mesures');
      if (deja) deja.requis = deja.requis || c.requis === true;
      else out.push({ ...vide('mesures'), code: 'measurements', nom: MESURES[c.code] ? '' : c.nom || '', requis: c.requis === true });
      continue;
    }
    const cle = CODES_FICHE[c.code] || 'attr:' + c.code;
    if (out.some((x) => x.cle === cle)) continue;
    const options = Array.isArray(c.options) ? c.options : [];
    if (cle.startsWith('attr:') && !options.length && !c.requis) continue;   // rien à choisir, rien d'exigé : rien à montrer
    out.push({ cle, code: c.code, nom: c.nom || '', requis: c.requis === true, multi: c.multi === true, max: c.multi ? c.max || 10 : 1, options });
  }
  if (!out.some((x) => x.cle === 'marque')) out.unshift(vide('marque'));
  if (!out.some((x) => x.cle === 'couleur')) { const i = out.findIndex((x) => x.cle === 'etat'); out.splice(i < 0 ? out.length : i + 1, 0, vide('couleur')); }
  return { lu: true, mesures: mes, champs: out };
}

// ── LE SCHÉMA D'UNE CATÉGORIE ─────────────────────────────────────────────────────────────────────────────────────────
// Un attribut = un objet qui porte un `code` (minuscules, soulignés) et une configuration, des valeurs ou un drapeau
// « obligatoire ». Ses valeurs : les objets { id numérique, title | name | label } sous lui — jamais ceux d'un AUTRE attribut
// imbriqué. Rend [{ code, nom, requis, multi, options: [{ id, t }] }] (dans l'ordre de Vinted), ou null (forme inconnue).
function estAttribut(o) {
  return !!(o && typeof o === 'object' && !Array.isArray(o) && typeof o.code === 'string' && /^[a-z][a-z0-9_]{1,39}$/.test(o.code)
    && (o.configuration || o.options || o.values || o.required != null || o.is_required != null || o.mandatory != null));
}
function valeursSous(o) {
  const out = []; const vus = new Set();
  const prendre = (x, prof) => {
    if (!x || typeof x !== 'object' || prof > 9 || out.length >= OPTIONS_MAX) return;
    if (Array.isArray(x)) { for (const y of x) prendre(y, prof + 1); return; }
    if (prof > 0 && estAttribut(x)) return;   // un autre attribut : ses valeurs sont les siennes
    const id = idNum(x.id);
    const t = texte([x.title, x.name, x.label, x.value].find((v) => typeof v === 'string' && v.trim()));
    if (id && t && t.length <= 60 && !vus.has(id)) { vus.add(id); out.push({ id, t }); }
    for (const k of Object.keys(x)) if (x[k] && typeof x[k] === 'object') prendre(x[k], prof + 1);
  };
  for (const k of Object.keys(o)) if (k !== 'code' && o[k] && typeof o[k] === 'object') prendre(o[k], 1);
  return out;
}
export function champsGrilleVinted(json) {
  const j = parse(json);
  if (!j || typeof j !== 'object') return null;
  const out = []; const vus = new Set();
  const chercher = (o, prof) => {
    if (!o || typeof o !== 'object' || prof > 8 || out.length >= 40) return;
    if (Array.isArray(o)) { for (const x of o) chercher(x, prof + 1); return; }
    if (estAttribut(o)) {
      if (o.code !== 'category' && !vus.has(o.code)) {
        vus.add(o.code);
        const c = o.configuration && typeof o.configuration === 'object' ? o.configuration : {};
        const nom = texte([o.title, o.name, o.label, c.title, c.name, c.label].find((v) => typeof v === 'string' && v.trim())).slice(0, 60);
        const sel = String(c.selection_type || o.selection_type || '').toLowerCase();
        const max = Number(c.max_selection != null ? c.max_selection : o.max_selection);
        const multi = sel === 'multi' || sel === 'multiple' || c.multiple === true || o.multiple === true || (Number.isFinite(max) && max > 1);
        out.push({ code: o.code, nom, requis: oui(o) || oui(c), multi, ...(Number.isFinite(max) && max > 1 ? { max: Math.min(max, 10) } : {}), options: valeursSous(o) });
      }
      return;
    }
    for (const k of Object.keys(o)) if (o[k] && typeof o[k] === 'object') chercher(o[k], prof + 1);
  };
  chercher(j, 0);
  return out;
}
// « Plus riche » : plus de valeurs au total (une réponse coupée en a moins) ; à égalité, la plus récente.
export const poidsChamps = (champs) => (Array.isArray(champs) ? champs.reduce((n, c) => n + 1 + (Array.isArray(c.options) ? c.options.length : 0), 0) : 0);
export function champsAGarder(ancien, nouveau) {
  if (!Array.isArray(nouveau) || !nouveau.length) return false;
  if (!Array.isArray(ancien) || !ancien.length) return true;
  return poidsChamps(nouveau) >= poidsChamps(ancien);
}

// ── LES MARQUES ───────────────────────────────────────────────────────────────────────────────────────────────────────
// Une réponse de recherche de marques : `brands: [{ id, title }]` (ou un tableau nu). Rend [[id, nom]] ou null (forme inconnue).
export function marquesDeReponse(json) {
  const j = parse(json);
  const l = Array.isArray(j) ? j : j && Array.isArray(j.brands) ? j.brands : j && Array.isArray(j.items) ? j.items : null;
  if (!l) return null;
  const out = [];
  for (const b of l.slice(0, 2000)) {
    if (!b || typeof b !== 'object') continue;
    const id = idNum(b.id); const t = texte(b.title != null ? b.title : b.name);
    if (id && t && t.length <= 80) out.push([id, t]);
  }
  return out;
}
// Le cache qui GRANDIT : { id: nom } ∪ les nouvelles ; jamais une marque retirée (une recherche ne rend qu'une partie).
// Rend { marques, n, ajout } — `ajout` : combien de nouvelles.
export function fusionMarques(ancien, nouvelles) {
  const m = Object.assign({}, ancien && typeof ancien === 'object' && !Array.isArray(ancien) ? ancien : {});
  let n = Object.keys(m).length, ajout = 0;
  for (const [id, t] of Array.isArray(nouvelles) ? nouvelles : []) {
    const k = String(idNum(id) || ''); const nom = texte(t);
    if (!k || !nom) continue;
    if (!(k in m)) { if (n >= MARQUES_MAX) continue; n++; ajout++; }
    m[k] = nom.slice(0, 80);
  }
  return { marques: m, n, ajout };
}
// La recherche dans le cache : le début du nom d'abord, puis le mot n'importe où. Rend [{ id, t }].
export function chercherMarques(marques, q, max = 60) {
  const l = Object.entries(marques && typeof marques === 'object' ? marques : {}).map(([id, t]) => ({ id: Number(id), t: String(t) }));
  const c = normVinted(q);
  if (!c) return l.sort((a, b) => a.t.localeCompare(b.t, 'fr')).slice(0, max);
  const debut = [], dedans = [];
  for (const x of l) { const n = normVinted(x.t); if (n.startsWith(c)) debut.push(x); else if (n.includes(c)) dedans.push(x); }
  const tri = (a, b) => a.t.length - b.t.length || a.t.localeCompare(b.t, 'fr');
  return [...debut.sort(tri), ...dedans.sort(tri)].slice(0, max);
}
// L'adresse de recherche APPRISE de la page : le chemin (qui finit par `/brands`) et le nom du paramètre qui porte ce qu'il a
// tapé (la seule valeur qui n'est pas un nombre). Rien d'appris ⇒ null (aucune requête ne part). Les autres paramètres
// (taille de page…) sont rejoués tels quels ; `page` jamais.
export function adresseMarquesApprise(url) {
  let U; try { U = new URL(String(url || ''), 'https://www.vinted.fr'); } catch (_) { return null; }
  if (!/(^|\.)vinted\.[a-z.]+$/i.test(U.hostname) || !/^\/api\/v\d+\/(?:[a-z_]+\/){0,2}brands\/?$/.test(U.pathname)) return null;
  const texteTape = [...U.searchParams.entries()].filter(([k, v]) => /^[a-z_]{1,30}$/.test(k) && v && !/^\d+$/.test(v));
  if (texteTape.length !== 1) return null;
  const cle = texteTape[0][0];
  const autres = {};
  for (const [k, v] of U.searchParams.entries()) if (k !== cle && k !== 'page' && /^[a-z_]{1,30}$/.test(k) && /^\d{1,4}$/.test(v)) autres[k] = v;
  return { chemin: U.pathname, cle, autres };
}
export function urlMarques(adresse, q) {
  const t = texte(q).slice(0, 40);
  if (!adresse || !/^\/api\/v\d+\/(?:[a-z_]+\/){0,2}brands\/?$/.test(String(adresse.chemin || '')) || !/^[a-z_]{1,30}$/.test(String(adresse.cle || '')) || t.length < 2) return '';
  const p = new URLSearchParams();
  p.set(adresse.cle, t);
  for (const [k, v] of Object.entries(adresse.autres || {})) if (/^[a-z_]{1,30}$/.test(k) && /^\d{1,4}$/.test(String(v))) p.set(k, String(v));
  return `${adresse.chemin}?${p.toString()}`;
}

// ── L'ARBRE DES CATÉGORIES : UNE CAPTURE PARTIELLE N'ÉCRASE JAMAIS UNE COMPLÈTE ──────────────────────────────────────────
export function nFeuillesCatalogue(corps) {
  const j = parse(corps);
  if (!j || !Array.isArray(j.catalogs)) return 0;
  let n = 0, k = 0; const pile = [...j.catalogs];
  while (pile.length && k++ < 60000) { const c = pile.pop(); if (!c || typeof c !== 'object') continue; if (Array.isArray(c.catalogs) && c.catalogs.length) pile.push(...c.catalogs); else if (idNum(c.id)) n++; }
  return n;
}
// ancien : { n, taille } (scalaires de la ligne rangée ; `n` absent sur une ligne d'avant ce lot) ; nouveau : { n, taille }.
export function catalogueAGarder(ancien, nouveau) {
  const nn = Number(nouveau && nouveau.n) || 0;
  if (!nn) return false;
  const an = Number(ancien && ancien.n) || 0, at = Number(ancien && ancien.taille) || 0;
  if (an) return nn >= an;
  if (at) return Number(nouveau.taille) >= at * 0.6;
  return true;
}

// ── LA FICHE : LES IDENTIFIANTS QUE VINTED ATTEND ─────────────────────────────────────────────────────────────────────
// L'identifiant d'un libellé dans SA liste : exact (casse et accents mis à part) et UNIQUE, sinon 0 — jamais « le plus proche ».
export function idExact(options, libelle) {
  const c = normVinted(libelle);
  if (!c) return 0;
  const l = (Array.isArray(options) ? options : []).filter((o) => o && normVinted(o.t) === c);
  const ids = [...new Set(l.map((o) => Number(o.id)))];
  return ids.length === 1 ? ids[0] : 0;
}
const champDe = (champs, codes) => (Array.isArray(champs) ? champs.find((c) => codes.includes(c.code)) : null) || null;
// Les champs que la fiche montre pour CETTE catégorie : exactement ceux de Vinted (taille, état, matière, et chacun des autres),
// la couleur et la marque toujours (le formulaire de Vinted les demande à part). null = schéma pas encore lu.
export function champsFiche(champs) {
  if (!Array.isArray(champs)) return null;
  const taille = champDe(champs, ['size']), etat = champDe(champs, ['status', 'condition']), matiere = champDe(champs, ['material']);
  const autres = champs.filter((c) => !['size', 'status', 'condition', 'material', 'color', 'brand'].includes(c.code) && !estMesure(c.code));   // (26 déc.) les mesures : `formulaireCategorie`
  return { taille, etat, matiere, couleur: champDe(champs, ['color']), marque: champDe(champs, ['brand']), autres };
}
// La fiche ⇒ { catalog_id, brand_id, brand, size_id, status_id, color_ids, attributs: { code: [ids] } } : seulement ce qui
// est sûr (identifiant choisi, ou libellé EXACT et unique dans la liste de Vinted). `ctx` : { champs, marques: {id: nom},
// couleurs: {id: nom} } — chaque liste null = pas lue (rien n'est déduit).
export function idsVintedFiche(f, ctx = {}) {
  const fiche = f || {};
  const out = {};
  const cat = idNum(fiche.catalogId);
  if (cat) out.catalog_id = cat;
  const choix = fiche.choixVinted && typeof fiche.choixVinted === 'object' ? fiche.choixVinted : {};
  // La marque : SON choix dans la liste (id + nom), toujours ; sinon le nom tapé, exact et unique dans le cache.
  const marques = ctx.marques && typeof ctx.marques === 'object' ? ctx.marques : null;
  if (idNum(choix.brand_id) && normVinted(choix.brand) === normVinted(fiche.marque)) { out.brand_id = idNum(choix.brand_id); out.brand = texte(choix.brand); }
  else if (marques && texte(fiche.marque)) { const id = idExact(Object.entries(marques).map(([i, t]) => ({ id: Number(i), t })), fiche.marque); if (id) { out.brand_id = id; out.brand = marques[String(id)]; } }
  const F = champsFiche(ctx.champs);
  if (F && cat) {
    if (F.taille && texte(fiche.taille)) { const id = idExact(F.taille.options, fiche.taille); if (id) out.size_id = id; }
    if (F.etat && texte(fiche.etat)) { const id = idExact(F.etat.options, fiche.etat); if (id) out.status_id = id; }
    if (F.matiere && Array.isArray(fiche.matieres) && fiche.matieres.length) { const ids = fiche.matieres.map((m) => idExact(F.matiere.options, m)).filter(Boolean); if (ids.length === fiche.matieres.length) out.attributs = { ...(out.attributs || {}), material: ids }; }
    // (26 déc.) Les mesures : seulement celles que CETTE catégorie propose (champsCategorie.js) ; sinon gardées sur la fiche, jamais envoyées.
    const prop = formulaireCategorie(ctx.champs).mesures; const mc = fiche.mesuresCm && typeof fiche.mesuresCm === 'object' ? fiche.mesuresCm : {};
    const mes = {}; for (const k of prop) { const n = mesureLue(mc[k]); if (n != null) mes[k] = n; }
    if (Object.keys(mes).length) out.mesures = mes;
    const a = choix.attributs && typeof choix.attributs === 'object' ? choix.attributs : {};
    for (const c of F.autres) {
      const ids = (Array.isArray(a[c.code]) ? a[c.code] : []).map(idNum).filter((x) => x && c.options.some((o) => o.id === x));
      if (ids.length) out.attributs = { ...(out.attributs || {}), [c.code]: ids.slice(0, c.multi ? (c.max || 10) : 1) };
    }
  }
  const coul = (F && F.couleur && F.couleur.options.length) ? F.couleur.options : (ctx.couleurs && typeof ctx.couleurs === 'object' ? Object.entries(ctx.couleurs).map(([i, t]) => ({ id: Number(i), t })) : null);
  const noms = (Array.isArray(fiche.couleurs) ? fiche.couleurs : []).map(texte).filter(Boolean).slice(0, 2);
  if (coul && noms.length) { const ids = noms.map((n) => idExact(coul, n)); if (ids.every(Boolean)) out.color_ids = ids; }
  return out;
}
// Ce que la fiche n'a pas encore pour CETTE catégorie (les obligatoires de Vinted), en codes : [{ code, nom }].
// champs null ⇒ { pasSu: true } — « pas su » ne vaut jamais « prête ».
export function manqueVinted(ids, champs) {
  if (!ids || !ids.catalog_id) return { manque: [{ code: 'catalog_id', nom: '' }], pasSu: false };
  if (!Array.isArray(champs)) return { manque: [], pasSu: true };
  const m = [];
  for (const c of champs) {
    if (!c.requis) continue;
    const a = ids.attributs || {};
    const ok = c.code === 'size' ? !!ids.size_id : (c.code === 'status' || c.code === 'condition') ? !!ids.status_id : c.code === 'color' ? !!(ids.color_ids && ids.color_ids.length) : c.code === 'brand' ? !!ids.brand_id : !!(a[c.code] && a[c.code].length);
    if (!ok) m.push({ code: c.code, nom: c.nom });
  }
  return { manque: m, pasSu: false };
}
// Ce que le dépôt de l'extension (`creerVintedFiche`) reçoit comme SES réponses : les mêmes clés que la question
// (`catalog_id`, `size`, `condition`, `color`, `brand`), validées là-bas contre les listes de Vinted, plus le reste tel quel.
export function reponsesDepuisIds(ids) {
  const i = ids || {};
  const r = {};
  if (idNum(i.catalog_id)) r.catalog_id = String(idNum(i.catalog_id));
  if (idNum(i.size_id)) r.size = String(idNum(i.size_id));
  if (idNum(i.status_id)) r.condition = String(idNum(i.status_id));
  if (Array.isArray(i.color_ids) && idNum(i.color_ids[0])) r.color = String(idNum(i.color_ids[0]));
  if (idNum(i.brand_id)) { r.brand = String(idNum(i.brand_id)); if (texte(i.brand)) r.brandNom = texte(i.brand).slice(0, 80); }
  return r;
}
// Les identifiants rangés sur la fiche portent les LIBELLÉS d'où ils viennent : le panneau de l'extension peut changer un champ
// ensuite (src/publier/pretRobot.js, le plus récent gagne) — un identifiant dont le libellé n'est plus celui de la fiche ne part
// JAMAIS (le dépôt reprend alors le libellé, exact, ou demande).
export function idsAvecLibelles(ids, fiche) {
  const f = fiche || {};
  return { ...ids, libelles: { catalogId: String(f.catalogId || ''), marque: texte(f.marque), taille: texte(f.taille), etat: texte(f.etat),
    couleurs: (Array.isArray(f.couleurs) ? f.couleurs : []).map(texte).filter(Boolean).slice(0, 2).join('|'), matieres: (Array.isArray(f.matieres) ? f.matieres : []).map(texte).join('|') } };
}
export function idsPourDepot(fiche) {
  const f = fiche || {};
  const v = f.vintedIds && typeof f.vintedIds === 'object' ? f.vintedIds : null;
  if (!v || !v.libelles || !idNum(v.catalog_id) || String(v.catalog_id) !== String(f.catalogId || '') || String(v.libelles.catalogId) !== String(f.catalogId || '')) return null;
  const L = v.libelles; const n = (a, b) => normVinted(a) === normVinted(b);
  const coul = (Array.isArray(f.couleurs) ? f.couleurs : []).map(texte).filter(Boolean).slice(0, 2).join('|');
  const out = { catalog_id: idNum(v.catalog_id) };
  if (idNum(v.brand_id) && n(L.marque, f.marque)) { out.brand_id = idNum(v.brand_id); out.brand = texte(v.brand); }
  if (idNum(v.size_id) && n(L.taille, f.taille)) out.size_id = idNum(v.size_id);
  if (idNum(v.status_id) && n(L.etat, f.etat)) out.status_id = idNum(v.status_id);
  if (Array.isArray(v.color_ids) && v.color_ids.length && n(L.couleurs, coul)) out.color_ids = v.color_ids.map(idNum).filter(Boolean).slice(0, 2);
  if (v.mesures && typeof v.mesures === 'object') { const m = {}; for (const k of ['longueur', 'largeur']) { const n = mesureLue(v.mesures[k]); if (n != null) m[k] = n; } if (Object.keys(m).length) out.mesures = m; }
  if (v.attributs && typeof v.attributs === 'object') {
    const a = {};
    for (const [k, ids] of Object.entries(v.attributs)) { if (!/^[a-z][a-z0-9_]{1,39}$/.test(k) || !Array.isArray(ids)) continue; if (k === 'material' && !n(L.matieres, (Array.isArray(f.matieres) ? f.matieres : []).map(texte).join('|'))) continue; const l = ids.map(idNum).filter(Boolean).slice(0, 10); if (l.length) a[k] = l; }
    if (Object.keys(a).length) out.attributs = a;
  }
  return out;
}
