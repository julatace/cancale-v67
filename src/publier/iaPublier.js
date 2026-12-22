// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
// L'IA GRATUITE DE CHROME REMPLIT TOUT À LA PUBLICATION (22 déc., publier-refonte — Julien : « c'est bien d'utiliser l'IA
// gratuite de Google, et du coup, c'est elle qui doit aussi faire toutes les catégories et tout ça »).
// Gemini Nano, DANS le navigateur (src/iaNavigateur.js, l'API Prompt) : aucun serveur, aucune clé (CLAUDE.md §2.9).
//
// LA RÈGLE : l'IA ne CHOISIT que dans les listes que Vinted sert — jamais un texte libre qui deviendrait un identifiant.
//   · CATÉGORIE : descente cran par cran dans l'arbre LU (`vinted_catalogue`) : à chaque cran, une question dont la réponse est
//     CONTRAINTE (`responseConstraint`, `enum` des enfants + « aucune ») ; la réponse est revérifiée ici ; on s'arrête à une
//     FEUILLE (son identifiant). Une réponse hors liste, « aucune », une panne ⇒ PAS de catégorie (jamais un cran deviné).
//   · MARQUE : dans la liste de Vinted captée (`vinted_catalogue_marques`) : le nom lu sur la photo, EXACT et unique ⇒ cette
//     marque ; sinon l'IA choisit parmi au plus 12 marques de la liste qui contiennent ce nom (enum) ; sinon RIEN.
//   · TAILLE, ÉTAT, COULEUR, MATIÈRE et chaque AUTRE attribut OBLIGATOIRE de LA catégorie (`vinted_champs_{id}`) : enum des
//     valeurs de Vinted pour CETTE catégorie ; une réponse hors liste ⇒ vide.
//   · Un champ qu'IL a tapé n'est jamais demandé ni réécrit (`saisi`). Le PRIX n'est jamais demandé à l'IA (refus du 11 oct.).
//   · Tout ce qui sort d'ici est une PROPOSITION (« à vérifier ») : rien n'est publié sans lui.
// Module PUR : l'API du modèle est passée (`api`), l'arbre, les marques et les champs aussi — scripts/audit-ia-publier.cjs l'EXÉCUTE
// avec un faux modèle.
// ═══════════════════════════════════════════════════════════════════════════════════════════════════════
export const AUCUNE = 'aucune';
export const ENUM_MAX = 200;          // au-delà, la liste ne tient pas dans la fenêtre du modèle : la question n'est pas posée
export const PROF_MAX = 12;
export const MARQUES_CHOIX = 12;
const norm = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

// (22 déc., train ext 11) LA CONSIGNE EST EN ANGLAIS : la langue d'entrée documentée de la Prompt API de Chrome (fiable en
// anglais, pas en français). Les valeurs du catalogue de Vinted restent des DONNÉES en français, rendues TELLES QUELLES (l'enum
// de `responseConstraint` les impose ; une valeur hors catalogue est rejetée ici). `LANGUES_IA` : déclarées à la création.
const CONSIGNE = 'You help a seller list a second-hand item on Vinted France. Answer with exactly one of the given French labels, '
  + 'copied word for word, never translated. If none fits with certainty, answer "' + AUCUNE + '".';
export const LANGUES_IA = Object.freeze({ expectedInputs: [{ type: 'text', languages: ['en'] }], expectedOutputs: [{ type: 'text', languages: ['en'] }] });

// Des libellés UNIQUES pour l'enum (deux frères au même nom : « Nom (2) »), et le chemin inverse libellé → index.
function libellesUniques(l) {
  const vus = new Map(); const out = [];
  for (const t of l) { const b = court(t, 80) || '?'; const k = norm(b); const n = (vus.get(k) || 0) + 1; vus.set(k, n); out.push(n > 1 ? `${b} (${n})` : b); }
  return out;
}
function lireJson(s) {
  const t = String(s == null ? '' : s); const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null; try { const o = JSON.parse(t.slice(a, b + 1)); return o && typeof o === 'object' ? o : null; } catch (_) { return null; }
}

// UNE question à choix CONTRAINT. Rend les index choisis ([] = aucune / hors liste / panne). Jamais un index hors liste.
export async function choisirDans(session, question, options, { multi = false, max = 1, signal, images = null } = {}) {
  const lib = libellesUniques(options || []);
  if (!session || typeof session.prompt !== 'function' || !lib.length || lib.length > ENUM_MAX) return [];
  const valeurs = [...lib, AUCUNE];
  const schema = multi
    ? { type: 'object', properties: { choix: { type: 'array', items: { type: 'string', enum: valeurs }, maxItems: Math.max(1, Math.min(max, 10)) } }, required: ['choix'] }
    : { type: 'object', properties: { choix: { type: 'string', enum: valeurs } }, required: ['choix'] };
  const texte = question + '\nAllowed French labels: ' + valeurs.map((x) => '"' + x + '"').join(', ') + '.';
  const entree = images && images.length ? [{ role: 'user', content: [{ type: 'text', value: texte }, ...images.slice(0, 3).map((b) => ({ type: 'image', value: b }))] }] : texte;
  let sortie;
  try { sortie = await session.prompt(entree, { responseConstraint: schema, ...(signal ? { signal } : {}) }); } catch (_) { return []; }
  const o = lireJson(sortie); if (!o) return [];
  const brut = multi ? (Array.isArray(o.choix) ? o.choix : []) : [o.choix];
  const out = [];
  for (const x of brut) {
    if (typeof x !== 'string') continue;
    const i = lib.indexOf(x);                 // EXACT : la contrainte a pu être ignorée par un modèle ancien ⇒ revérifiée ici
    if (i >= 0 && !out.includes(i)) out.push(i);
  }
  return multi ? out.slice(0, Math.max(1, Math.min(max, 10))) : out.slice(0, 1);
}

// L'article décrit pour chaque question (ce qui est déjà su : SES champs d'abord, puis ce que l'IA a lu).
export function resumeArticle(fiche, saisi) {
  const s = saisi || {}; const f = fiche || {};
  const v = (k) => court(s[k], 80) || court(f[k] && typeof f[k] === 'object' ? f[k].valeur : f[k], 80);
  const parts = [['Brand', v('marque')], ['Model', v('modele')], ['Colour', v('couleur')], ['Material', v('matiere')], ['Description', court(v('description'), 300)], ['Seller notes', court(s.texte, 300)]]
    .filter(([, x]) => x).map(([k, x]) => k + ': ' + x);
  return parts.length ? 'Item: ' + parts.join(' | ') + '.' : 'Item: see the photo.';
}

// LA CATÉGORIE : cran par cran jusqu'à une FEUILLE. Rend { id, ids, noms } ou null.
export async function descendreArbre(session, arbre, resume, { signal, images = null, surCran = null } = {}) {
  if (!arbre || !Array.isArray(arbre.racines) || !arbre.racines.length) return null;
  let l = arbre.racines; const ids = [], noms = [];
  for (let prof = 0; prof < PROF_MAX; prof++) {
    const choix = l.filter((nd) => nd && (nd.e || !nd.vide));
    const q = resume + '\n' + (prof ? 'Inside "' + noms.join(' > ') + '", which Vinted subcategory?' : 'Which Vinted category?');
    const [i] = await choisirDans(session, q, choix.map((nd) => nd.t), { signal, images: prof === 0 ? images : null });
    if (i == null) return null;
    const nd = choix[i]; ids.push(String(nd.id)); noms.push(nd.t);
    if (surCran) { try { surCran(noms.slice()); } catch (_) {} }
    if (!nd.e) return { id: String(nd.id), ids, noms };
    l = nd.e;
  }
  return null;   // plus profond que PROF_MAX : jamais une branche rendue comme feuille
}

// LA MARQUE dans la liste de Vinted ({ id: nom }). `lu` : le nom lu par l'IA. Rend { id, t } ou null.
export async function choisirMarque(session, marques, lu, resume, { signal } = {}) {
  const m = marques && typeof marques === 'object' ? marques : null;
  const c = norm(lu);
  if (!m || !c) return null;
  const l = Object.entries(m).map(([id, t]) => ({ id: Number(id), t: String(t) })).filter((x) => Number.isSafeInteger(x.id) && x.id > 0 && x.t);
  const exactes = l.filter((x) => norm(x.t) === c);
  if (exactes.length === 1) return { id: exactes[0].id, t: exactes[0].t };
  const cand = (exactes.length > 1 ? exactes : l.filter((x) => norm(x.t).includes(c) || c.includes(norm(x.t)) && norm(x.t).length >= 3))
    .sort((a, b) => a.t.length - b.t.length).slice(0, MARQUES_CHOIX);
  if (!cand.length) return null;
  const [i] = await choisirDans(session, resume + '\nWhich brand from the Vinted list?', cand.map((x) => x.t), { signal });
  return i == null ? null : { id: cand[i].id, t: cand[i].t };
}

// LES ATTRIBUTS de LA catégorie : taille, état, couleur, matière, et chaque autre attribut OBLIGATOIRE qui a des valeurs.
// `champs` : [{ code, nom, requis, multi, max, options: [{ id, t }] }] (src/publier/catalogueVinted.js). `saisi` : SES champs.
// Rend { taille, etat, couleur, matiere: { id, t } | absent, autres: { code: [ids] } }.
const CLE_FICHE = { size: 'taille', status: 'etat', condition: 'etat', color: 'couleur', material: 'matiere' };
export async function choisirAttributs(session, champs, saisi, resume, { signal, couleurs = null, surChamp = null } = {}) {
  const out = { autres: {} };
  const s = saisi || {};
  const l = Array.isArray(champs) ? champs : [];
  const aPoser = l.filter((c) => c && c.code !== 'brand' && Array.isArray(c.options) && c.options.length && (CLE_FICHE[c.code] || c.requis));
  // La couleur : celle de la catégorie, sinon la liste générale des couleurs de Vinted.
  if (!l.some((c) => c && c.code === 'color') && couleurs && typeof couleurs === 'object') {
    const opts = Object.entries(couleurs).map(([id, t]) => ({ id: Number(id), t: String(t) })).filter((x) => x.id > 0 && x.t);
    if (opts.length) aPoser.push({ code: 'color', nom: 'Couleur', requis: false, options: opts });
  }
  for (const c of aPoser) {
    const cle = CLE_FICHE[c.code];
    if (cle && court(s[cle], 80)) continue;                                                  // IL l'a tapé : jamais réécrit
    if (!cle && s.attributs && Array.isArray(s.attributs[c.code]) && s.attributs[c.code].length) continue;
    const q = resume + '\n' + 'Vinted field "' + (c.nom ? court(c.nom, 60) : c.code) + '" for this item?';
    const multi = !cle && !!c.multi;
    const idx = await choisirDans(session, q, c.options.map((o) => o.t), { multi, max: c.max || 1, signal });
    if (!idx.length) continue;
    if (cle) out[cle] = { id: Number(c.options[idx[0]].id), t: c.options[idx[0]].t };
    else out.autres[c.code] = idx.map((i) => Number(c.options[i].id));
    if (surChamp) { try { surChamp(cle || c.code); } catch (_) {} }
  }
  return out;
}

// TOUT, pour UN article, dans UNE session (le modèle garde la photo d'une question à l'autre). `delaiMs` : le temps maximum
// (en série, un article ne retient jamais la file) — au-delà, ce qui est choisi reste, le reste est vide.
// `api` : l'API du modèle (src/iaNavigateur.js apiModele) ; `image` : l'entrée image existe ici ; `fiche` : ce que l'IA a déjà lu
// (src/atelier/iaFiche.js validerFiche) ; `champsDe(id)` : le schéma de la catégorie (promesse) ; `saisi` : SES champs.
// Rend { categorie, marque, attributs, fini: bool, raison }.
export async function iaToutRemplir({ api, images = [], image = false, fiche = null, saisi = {}, arbre = null, marques = null, champsDe = null, couleurs = null,
  delaiMs = 45000, surEtape = null } = {}) {
  const vide = { categorie: null, marque: null, attributs: { autres: {} }, fini: false };
  if (!api || typeof api.create !== 'function') return { ...vide, raison: 'absente' };
  const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const minuteur = ctl && delaiMs > 0 ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, delaiMs) : null;
  const signal = ctl ? ctl.signal : undefined;
  let session = null;
  const etape = (k, x) => { if (surEtape) { try { surEtape(k, x); } catch (_) {} } };
  try {
    const avecImage = !!(image && images && images.length);
    try { session = await api.create({ initialPrompts: [{ role: 'system', content: CONSIGNE }], expectedInputs: avecImage ? [{ type: 'text', languages: ['en'] }, { type: 'image' }] : LANGUES_IA.expectedInputs, expectedOutputs: LANGUES_IA.expectedOutputs }); } catch (_) { session = null; }
    if (!session) return { ...vide, raison: 'absente' };
    const resume = resumeArticle(fiche, saisi);
    const out = { ...vide };
    // 1. La catégorie (sauf s'il l'a choisie) — c'est elle qui dit quels attributs Vinted demande.
    let catId = court(saisi && saisi.catalogId, 12);
    if (!catId) {
      etape('categorie');
      const c = await descendreArbre(session, arbre, resume, { signal, images: avecImage ? images : null, surCran: (noms) => etape('cran', noms) });
      if (c) { out.categorie = c; catId = c.id; etape('categorie-ok', c); }
    }
    // 2. La marque (sauf s'il l'a tapée).
    if (!court(saisi && saisi.marque, 80)) {
      const lu = fiche && fiche.marque ? (typeof fiche.marque === 'object' ? fiche.marque.valeur : fiche.marque) : '';
      etape('marque');
      out.marque = await choisirMarque(session, marques, lu, resume, { signal });
    }
    // 3. Les attributs de LA catégorie.
    if (catId && typeof champsDe === 'function') {
      let ch = null; try { ch = await champsDe(catId); } catch (_) { ch = null; }
      const champs = ch && Array.isArray(ch.champs) ? ch.champs : null;
      etape('attributs');
      out.attributs = await choisirAttributs(session, champs, saisi, resume, { signal, couleurs, surChamp: (k) => etape('attribut', k) });
      if (!champs) out.raison = 'champs-pas-lus';
    }
    out.fini = !(signal && signal.aborted);
    if (!out.fini) out.raison = 'temps';
    return out;
  } finally {
    if (minuteur) clearTimeout(minuteur);
    try { if (session && typeof session.destroy === 'function') session.destroy(); } catch (_) {}
  }
}

// La fusion dans les propositions de la fiche ({ champ: { valeur, sur, par } }, src/enAttente/remplirFiche.js `propositions`) :
// les choix CONTRAINTS remplacent le texte libre de l'IA ; tout est « à vérifier » ; un champ qu'IL a tapé n'est jamais touché.
// Rend { props, choixVinted } — `choixVinted` : { brand_id, brand, attributs } à ranger sur la fiche (src/publier/catalogueVinted.js).
export function fusionnerIA(props, tout, saisi = {}, titreDe = null) {
  const p = { ...(props || {}) }; const s = saisi || {};
  const libre = (k) => !court(s[k], 200);
  const choixVinted = {};
  if (tout && tout.categorie && libre('categorie') && !court(s.catalogId, 12)) p.categorie = { valeur: tout.categorie.noms.join(' > '), sur: false, par: 'ia', catalogId: tout.categorie.id };
  if (tout && libre('marque')) {
    if (tout.marque) { p.marque = { valeur: tout.marque.t, sur: false, par: 'ia' }; choixVinted.brand_id = tout.marque.id; choixVinted.brand = tout.marque.t; }
  }
  const a = (tout && tout.attributs) || {};
  for (const k of ['taille', 'etat', 'couleur', 'matiere']) if (a[k] && libre(k)) p[k] = { valeur: a[k].t, sur: false, par: 'ia' };
  if (a.autres && Object.keys(a.autres).length) choixVinted.attributs = { ...a.autres };
  // Le titre suit la marque de Vinted (le nom exact de la liste), sauf s'il l'a tapé.
  if (typeof titreDe === 'function' && libre('titre') && p.marque && p.marque.par === 'ia') {
    const t = court(titreDe({ marque: p.marque.valeur, modele: p.modele ? p.modele.valeur : (s.modele || '') }), 200);
    if (t) p.titre = { valeur: t, sur: false, par: 'ia' };
  }
  return { props: p, choixVinted };
}
