// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LES ARBRES DE CATÉGORIES DE CHAQUE SITE, TELS QUE LE SITE LES SERT (16 déc., fiche-sites — Julien : « est-ce que dans
// l'application, on a toutes les catégories de tous les sites pour pouvoir les sélectionner en amont ? […] ça fait des
// écritures, ça fait pas des cases à cocher […] je dois les écrire à la main […] Je veux pouvoir avoir la fiche pour
// pouvoir mettre en ligne sur chaque plateforme parfaitement »).
//
// Module PUR (aucune lecture, aucune écriture). Chaque arbre vient d'une réponse du SITE, captée telle quelle :
//   · Vinted     : `vinted_catalogue` (la page vinted.fr, capté par l'extension) — `catalogs[]` imbriqués { id, title } ;
//   · Leboncoin  : `lbc_catalogue` → l'endpoint `…/data/v7/fdata` (sa page) — `categories[]` { id, label, subcategories } ;
//   · Vestiaire  : `vc_catalogue.deposit_catalog` (sa page « Vendre ») — `data[]` { id, title, categories[] { subCategories[] } } ;
//   · eBay       : la Taxonomy API (get_category_tree), compactée par le serveur (api/_lib/ebay-arbre.js) — [id, nom, parent, feuille].
// AUCUN identifiant n'est écrit à la main ici : une forme inconnue rend `null` (« pas su »), jamais une liste inventée.
//
// Un arbre : { site, racines: [Noeud], n } ; un Noeud : { id: '53', t: 'Chaussures', e: [Noeud] | null } (null = une
// FEUILLE : la seule chose qu'on peut choisir — un site ne publie jamais dans une catégorie qui a des sous-catégories).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════

export const SITES_ARBRE = Object.freeze(['vinted', 'leboncoin', 'vestiaire', 'ebay']);
const MAX_NOEUDS = 80000;
const PROF_ARBRE = 12;   // 13 crans : Vinted en sert 5 à 6
const texte = (v) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
const idOk = (v) => { const s = String(v == null ? '' : v).trim(); return /^[A-Za-z0-9_-]{1,24}$/.test(s) ? s : ''; };
// Casse, accents et blancs mis à part ; « › » vaut « > ».
export const normArbre = (s) => String(s == null ? '' : s).replace(/›/g, '>').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const parse = (c) => { if (c && typeof c === 'object') return c; try { return JSON.parse(String(c)); } catch (_) { return null; } };

// Un arbre générique : chaque nœud a un identifiant, un libellé, et ses enfants sous l'une des clés données.
function construire(site, liste, { titre, enfants }) {
  let n = 0, coupe = false;   // (22 déc.) un arbre plus grand ou plus profond que les bornes est DIT coupé, jamais montré comme complet
  const faire = (l, prof) => {
    const out = []; const vus = new Set();
    for (const c of Array.isArray(l) ? l : (l && typeof l === 'object' ? Object.values(l) : [])) {
      if (!c || typeof c !== 'object') continue;
      if (++n > MAX_NOEUDS) { coupe = true; continue; }
      const id = idOk(c.id), t = texte(titre.map((k) => c[k]).find((x) => typeof x === 'string' && x.trim()));
      if (prof > PROF_ARBRE) { coupe = true; continue; }
      if (!id || !t || vus.has(id)) continue;
      vus.add(id);
      const sous = enfants.map((k) => c[k]).find((x) => (Array.isArray(x) && x.length) || (x && typeof x === 'object' && !Array.isArray(x) && Object.keys(x).length));
      const e = sous ? faire(sous, prof + 1) : [];
      out.push({ id, t, e: e.length ? e : null });
    }
    return out;
  };
  const racines = faire(liste, 0);
  return racines.length ? { site, racines, n: compter(racines), ...(coupe ? { coupe: true } : {}) } : null;
}
const compter = (l) => { let k = 0; const p = [...l]; while (p.length) { const x = p.pop(); k++; if (x.e) p.push(...x.e); } return k; };

// Vinted : la forme servie (`catalogs` imbriqués, `title`).
export function arbreVinted(corps) {
  const j = parse(corps);
  return j && Array.isArray(j.catalogs) ? construire('vinted', j.catalogs, { titre: ['title'], enfants: ['catalogs'] }) : null;
}
// Leboncoin : `categories` ([] ou { id: … }), `label` (ou `name`), enfants `subcategories`. La racine « Toutes catégories »
// (id 0), si le site la sert, n'est pas une catégorie : ses enfants montent d'un cran.
export function arbreLeboncoin(corps) {
  const j = parse(corps);
  const l = j && (j.categories || (j.data && j.data.categories));
  if (!l || typeof l !== 'object') return null;
  const a = construire('leboncoin', l, { titre: ['label', 'name', 'title'], enfants: ['subcategories', 'subCategories', 'children'] });
  if (!a) return null;
  const racines = a.racines.flatMap((r) => (r.id === '0' && r.e ? r.e : [r]));
  return { site: 'leboncoin', racines, n: compter(racines), ...(a.coupe ? { coupe: true } : {}) };
}
// Vestiaire : le catalogue de DÉPÔT (`data[]` univers → `categories[]` → `subCategories[]`, `title`).
export function arbreVestiaire(corps) {
  const j = parse(corps);
  return j && Array.isArray(j.data) ? construire('vestiaire', j.data, { titre: ['title', 'name'], enfants: ['categories', 'subCategories'] }) : null;
}
// eBay : la forme compacte rangée par VRM (`noeuds` : [[id, nom, parentId, feuille 0|1]] dans l'ordre d'eBay, `racine` : l'id
// de la racine de l'arbre, jamais montrée). Un parent inconnu ⇒ le nœud est écarté (jamais rattaché ailleurs).
export function arbreEbay(compact) {
  const c = parse(compact);
  const l = c && Array.isArray(c.noeuds) ? c.noeuds : null;
  if (!l || !l.length) return null;
  const racine = idOk(c.racine) || '0';
  const parId = new Map(); const enfantsDe = new Map();
  for (const x of l.slice(0, MAX_NOEUDS)) {
    if (!Array.isArray(x)) continue;
    const id = idOk(x[0]), t = texte(x[1]), p = idOk(x[2]) || racine;
    if (!id || !t || parId.has(id) || id === racine) continue;
    const nd = { id, t, e: null, f: x[3] === 1 || x[3] === true };
    parId.set(id, nd);
    if (!enfantsDe.has(p)) enfantsDe.set(p, []);
    enfantsDe.get(p).push(nd);
  }
  for (const [p, e] of enfantsDe) { const nd = parId.get(p); if (nd) nd.e = e; }
  const racines = enfantsDe.get(racine) || [];
  // Une catégorie qu'eBay dit « feuille » n'a pas d'enfants ; une qui n'en a aucun ici n'est choisissable que si eBay l'a dite feuille.
  const nettoyer = (nd) => { const out = { id: nd.id, t: nd.t, e: nd.e && nd.e.length ? nd.e.map(nettoyer) : null }; if (!out.e && !nd.f) out.vide = true; return out; };
  const r = racines.map(nettoyer);
  return r.length ? { site: 'ebay', racines: r, n: compter(r) } : null;
}
export function arbreDe(site, brut) {
  if (site === 'vinted') return arbreVinted(brut);
  if (site === 'leboncoin') return arbreLeboncoin(brut);
  if (site === 'vestiaire') return arbreVestiaire(brut);
  if (site === 'ebay') return arbreEbay(brut);
  return null;
}

// ── PARCOURIR ─────────────────────────────────────────────────────────────────────────────────────────────────────
// Les nœuds sous un chemin d'identifiants ([] = les racines) ; un identifiant absent ⇒ null.
export function enfantsDe(arbre, ids) {
  let l = arbre ? arbre.racines : null;
  for (const id of Array.isArray(ids) ? ids : []) {
    const nd = (l || []).find((x) => x.id === String(id));
    if (!nd || !nd.e) return null;
    l = nd.e;
  }
  return l;
}
// Le chemin (nœuds) d'un identifiant de FEUILLE (ou de branche), ou null.
export function cheminDe(arbre, id) {
  if (!arbre) return null;
  const pile = arbre.racines.map((r) => [r, [r]]);
  let n = 0;
  while (pile.length && n++ < MAX_NOEUDS * 2) {
    const [nd, ch] = pile.pop();
    if (nd.id === String(id)) return ch;
    if (nd.e) for (const s of nd.e) pile.push([s, [...ch, s]]);
  }
  return null;
}
// Toutes les feuilles : { id, ids: [...], noms: [...] } (dans l'ordre du site).
export function feuillesArbre(arbre) {
  const out = [];
  const marcher = (l, ids, noms) => { for (const nd of l || []) { const i2 = [...ids, nd.id], n2 = [...noms, nd.t]; if (nd.e) marcher(nd.e, i2, n2); else if (!nd.vide) out.push({ id: nd.id, ids: i2, noms: n2 }); } };
  if (arbre) marcher(arbre.racines, [], []);
  return out;
}
// La recherche : chaque mot tapé dans le chemin (« robe ete » ⇒ « Femmes > Vêtements > Robes > Robes d'été ») ; les feuilles
// dont le DERNIER nom contient un mot passent d'abord. Rien d'autre (jamais une catégorie « voisine »).
export function chercherArbre(arbre, q, max = 40) {
  const mots = normArbre(q).split(' ').filter((w) => w && w !== '>');
  if (!mots.length || !arbre) return [];
  const l = feuillesArbre(arbre).filter((f) => { const c = normArbre(f.noms.join(' > ')); return mots.every((w) => c.includes(w)); });
  const fin = (f) => (mots.some((w) => normArbre(f.noms[f.noms.length - 1]).includes(w)) ? 0 : 1);
  return l.map((f, i) => [fin(f), i, f]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, max).map((x) => x[2]);
}
// Le choix rangé sur la fiche : { id, ids, noms, at } — `at` : la date de lecture de l'arbre (l'arbre a pu changer depuis).
export function choixFeuille(arbre, id, at) {
  const ch = cheminDe(arbre, id);
  if (!ch || ch[ch.length - 1].e || ch[ch.length - 1].vide) return null;
  const nom = normArbre(ch[ch.length - 1].t);
  // Un même nom porté par deux feuilles (« Jeux & Jouets » : Famille et Loisirs) : le dépôt l'écrira « Parent › Nom », jamais seul.
  const ambigu = feuillesArbre(arbre).filter((f) => normArbre(f.noms[f.noms.length - 1]) === nom).length > 1;
  return { id: String(id), ids: ch.map((x) => x.id), noms: ch.map((x) => x.t), at: String(at || ''), ...(ambigu ? { ambigu: true } : {}) };
}
// Le choix est-il encore une feuille de l'arbre lu (même identifiant, même chemin) ? true · false · null (arbre pas lu).
export function choixValide(arbre, choix) {
  if (!arbre) return null;
  if (!choix || !choix.id) return false;
  const ch = cheminDe(arbre, choix.id);
  return !!ch && !ch[ch.length - 1].e && ch.map((x) => x.id).join('/') === (choix.ids || []).join('/');
}
export const cheminTexte = (choix, sep = ' > ') => (choix && Array.isArray(choix.noms) ? choix.noms.join(sep) : '');

// ── LES CHAMPS QUE CHAQUE SITE DEMANDE, ET CE QUI MANQUE ──────────────────────────────────────────────────────────
// Leboncoin : le formulaire de dépôt de LA catégorie (`lbc_formulaires[id]`, lu par l'extension sur SA page de dépôt :
// { champs: [{ cle, libelle, obligatoire, choix: [libellés] }] }). Pas encore vu ⇒ null (« pas su »).
export function champsLeboncoin(formulaires, idCategorie) {
  const f0 = formulaires && typeof formulaires === 'object' ? (formulaires.formulaires && typeof formulaires.formulaires === 'object' ? formulaires.formulaires : formulaires) : null;
  const f = f0 && idCategorie ? f0[String(idCategorie)] : null;
  if (!f || !Array.isArray(f.champs)) return null;
  return f.champs.filter((c) => c && /^[a-z][a-z0-9_]{0,59}$/.test(String(c.cle || '')) && texte(c.libelle) && Array.isArray(c.choix) && c.choix.length)
    .map((c) => ({ cle: String(c.cle), nom: texte(c.libelle), requis: !!c.obligatoire, mode: 'SELECTION_ONLY', valeurs: c.choix.map(texte).filter(Boolean) }));
}
// eBay : les caractéristiques de LA catégorie (`lireAspects` du serveur : { nom, requis, mode, valeurs, multi }).
export function champsEbay(aspects) {
  if (!Array.isArray(aspects)) return null;
  return aspects.filter((a) => a && texte(a.nom)).map((a) => ({ cle: texte(a.nom), nom: texte(a.nom), requis: !!a.requis, recommande: !!a.recommande, mode: a.mode === 'SELECTION_ONLY' ? 'SELECTION_ONLY' : 'FREE_TEXT',
    valeurs: (Array.isArray(a.valeurs) ? a.valeurs : []).map(texte).filter(Boolean), complete: a.complete !== false }));
}
// Une valeur posée pour un champ : dans SA liste (casse et accents mis à part) ; un texte libre seulement là où le SITE en accepte.
export function valeurChamp(champ, valeur) {
  const v = texte(valeur);
  if (!v || !champ) return '';
  const l = champ.valeurs || [];
  const trouve = l.find((x) => normArbre(x) === normArbre(v));
  if (trouve) return trouve;
  return champ.mode === 'FREE_TEXT' || (l.length && champ.complete === false && champ.mode !== 'SELECTION_ONLY') ? v.slice(0, 65) : '';
}
// CE QUI MANQUE POUR UN SITE (hors Vinted, dont la règle est celle du dépôt : src/depot/regles.js `manquesDepot`).
//   s : la part du site sur la fiche { categorie: choix, attributs: { cle: valeur } } ;
//   champs : la liste des champs de SA catégorie (champsLeboncoin / champsEbay), null = pas encore lue, undefined = sans objet.
// Rend { pret, manque: [{ cle, nom }], pasSu: bool } — « pas su » ne vaut jamais « prête ».
export function etatSite(s, champs) {
  const p = s && typeof s === 'object' ? s : {};
  if (!p.categorie || !p.categorie.id) return { pret: false, manque: [{ cle: 'categorie', nom: '' }], pasSu: false };
  if (champs === null) return { pret: false, manque: [{ cle: 'champs', nom: '' }], pasSu: true };
  const a = p.attributs && typeof p.attributs === 'object' ? p.attributs : {};
  const manque = (Array.isArray(champs) ? champs : []).filter((c) => c.requis && !valeurChamp(c, a[c.cle])).map((c) => ({ cle: c.cle, nom: c.nom }));
  return { pret: !manque.length, manque, pasSu: false };
}

// ── CE QUI PART : LES CHOIX DE LA FICHE DANS LA DEMANDE DE PUBLICATION ────────────────────────────────────────────
// Leboncoin et Vestiaire passent par la file (`vrm_aussi_file`, la même règle que « Publier aussi ») : SES choix deviennent
// les réponses de la tâche (`site|champ` : valeur), au libellé EXACT du site — l'agent les retient (`retenirReponses`) et le
// dépôt les pose. Les noms de champs de l'agent : leboncoin sous / univers / type / taille / etat / couleur / marque (le
// formulaire de la catégorie les nomme par leur LIBELLÉ : la même règle que l'agent, `champsFormulaireLbc`) ; vestiaire
// univers / categorie / sous. + l'identifiant de la catégorie choisie (la preuve de SON choix, relue avant « Publier »).
const CHAMP_AGENT_LBC = [['univers', /^univers/i], ['type', /^type/i], ['taille', /^(taille|pointure)/i], ['etat', /^[ée]tat/i], ['couleur', /^couleur/i], ['marque', /^marque/i]];
export function reponsesSite(fiche, site, champs) {
  const s = fiche && fiche.sites && fiche.sites[site];
  if (!s || !s.categorie || !Array.isArray(s.categorie.noms) || !s.categorie.noms.length) return {};
  const n = s.categorie.noms;
  const out = {};
  if (site === 'leboncoin') {
    const sous = n[n.length - 1];
    out['leboncoin|sous'] = n.length > 1 && s.categorie.ambigu ? `${n[n.length - 2]} › ${sous}` : sous;
    out['leboncoin|categorieId'] = s.categorie.id;
    const a = s.attributs || {};
    for (const c of Array.isArray(champs) ? champs : []) {
      const v = valeurChamp(c, a[c.cle]);
      const k = (CHAMP_AGENT_LBC.find(([, re]) => re.test(c.nom)) || [])[0];
      if (v && k) out['leboncoin|' + k] = v;
    }
  } else if (site === 'vestiaire') {
    if (n.length >= 3) { out['vestiaire|univers'] = n[0]; out['vestiaire|categorie'] = n[1]; out['vestiaire|sous'] = n[n.length - 1]; }
    out['vestiaire|categorieId'] = s.categorie.id;
  }
  return out;
}
// eBay : la catégorie (son identifiant) et SES caractéristiques, telles qu'eBay les accepte (liste, ou texte libre là où eBay le permet).
export function ebayDepuisFiche(fiche, champs) {
  const s = fiche && fiche.sites && fiche.sites.ebay;
  if (!s || !s.categorie || !/^\d{1,9}$/.test(String(s.categorie.id || ''))) return null;
  const aspects = {};
  const a = s.attributs || {};
  for (const c of Array.isArray(champs) ? champs : []) { const v = valeurChamp(c, a[c.cle]); if (v) aspects[c.cle] = v; }
  return { categorie: { id: String(s.categorie.id), nom: s.categorie.noms[s.categorie.noms.length - 1] || '', chemin: s.categorie.noms.join(' > ') }, aspects };
}
// Vinted : la feuille choisie devient le chemin EXACT de la fiche (le dépôt relit l'identifiant par ce chemin, dans le même
// catalogue : même chemin ⇒ même identifiant) et son identifiant (`catalogId`).
export function vintedDepuisChoix(choix) {
  if (!choix || !/^\d{1,9}$/.test(String(choix.id || ''))) return null;
  return { categorie: choix.noms.join(' > '), catalogId: String(choix.id) };
}
