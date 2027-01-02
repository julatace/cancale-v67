// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
// LA CATÉGORIE PROPOSÉE, SUR CHAQUE SITE, JUSQU'À LA FEUILLE (22 déc., ia-categories — Julien : « c'est bien d'utiliser l'IA
// gratuite de Google, c'est elle qui doit aussi faire toutes les catégories »).
//
// Pour Vinted, Leboncoin, Vestiaire et eBay : à partir du titre et de la description (et de la photo si l'entrée image existe
// ICI), une PROPOSITION de catégorie complète (catégorie › sous-catégorie › … › feuille) DANS l'arbre RÉEL du site
// (src/publier/arbres.js), puis la marque, la taille et l'état dans les valeurs que CE site sert pour CETTE catégorie.
//
//   · L'IA DU NAVIGATEUR (src/iaNavigateur.js, Gemini Nano sur l'appareil — §2.9 : aucun serveur, aucune clé) : descente cran par
//     cran ; à chaque cran, une réponse CONTRAINTE (`responseConstraint`, enum des enfants + « aucune »), REVÉRIFIÉE ici (un
//     libellé hors liste ⇒ rien). On s'arrête à une FEUILLE ; « aucune », une panne ⇒ pas d'IA, on passe aux règles.
//   · SANS IA (iPhone, Safari, Firefox, modèle absent ou en panne) : les RÈGLES par mots-clés (`proposerParRegles`) — les mots du
//     titre et de la description retrouvés dans le NOM de la feuille (et ses parents) ; au plus 3 candidates à égalité ; un mot
//     de genre (homme, femme, enfant…) départage ; rien de lisible ⇒ rien (mieux vaut un blanc qu'une catégorie fausse).
//   · TOUJOURS une proposition : l'écran la montre « Proposé », il la valide d'un toucher. Rien n'est posé en silence, SON choix
//     n'est jamais remplacé, le prix n'est jamais demandé.
// Module PUR : l'API du modèle est passée (`api`) ; scripts/audit-categorie-proposee.cjs l'EXÉCUTE (faux modèle, vrais arbres
// de forme réelle construits par arbres.js).
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { direTemoin } from '../iaNavigateur.js';
import { feuillesArbre, choixFeuille, normArbre, valeurChamp } from './arbres.js';

export const AUCUNE = 'aucune';
export const ENUM_MAX = 200;
export const PROF_MAX = 12;
export const CANDIDATES_MAX = 3;
const NOMS_SITE = { vinted: 'Vinted', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective', ebay: 'eBay' };
const court = (v, n) => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, n);

// ── LES MOTS ──────────────────────────────────────────────────────────────────────────────────────────────────────
// Des mots qui ne disent rien de la catégorie (ils sont partout, ou décrivent l'état, la taille, le prix).
const VIDES = new Set(['les', 'des', 'une', 'pour', 'avec', 'sans', 'par', 'sur', 'dans', 'aux', 'est', 'son', 'ses', 'mes', 'tes', 'nos', 'vos',
  'leur', 'cette', 'ces', 'très', 'tres', 'bon', 'bonne', 'bien', 'etat', 'neuf', 'neuve', 'neufs', 'neuves', 'porte', 'portee', 'portes', 'portees',
  'jamais', 'peu', 'excellent', 'parfait', 'taille', 'pointure', 'couleur', 'prix', 'envoi', 'rapide', 'vend', 'vends', 'vente', 'lot', 'vintage',
  'original', 'originale', 'authentique', 'the', 'and', 'for', 'with', 'autre', 'autres', 'divers', 'diverse']);
// Synonymes : le mot lu ⇒ des mots qu'un site emploie pour la même chose (jamais une catégorie voisine : la même chose).
const SYNONYMES = {
  sneaker: ['basket'], basket: ['sneaker'], tennis: ['basket'], running: ['basket', 'course'],
  teeshirt: ['tshirt'], tee: ['tshirt'], tshirt: ['teeshirt'],
  sweatshirt: ['sweat'], hoodie: ['sweat', 'capuche'], jogging: ['survetement', 'pantalon'],
  jean: ['jeans'], jeans: ['jean'], doudoune: ['manteau', 'veste'], blouson: ['veste'], parka: ['manteau'],
  sac: ['sacoche'], sacoche: ['sac'], montre: ['montres'], lunette: ['lunettes'],
  iphone: ['telephone', 'smartphone', 'portable'], smartphone: ['telephone', 'portable'],
};
// Le genre : un mot lu ⇒ les mots qu'un arbre emploie pour ce rayon.
const GENRES = [
  [/^(homme|hommes|men|mens|masculin)$/, ['homme']],
  [/^(femme|femmes|women|womens|feminin|dame|dames)$/, ['femme']],
  [/^(enfant|enfants|kid|kids|junior|bebe|fille|filles|garcon|garcons)$/, ['enfant', 'fille', 'garcon', 'bebe']],
];
// Un mot ramené à sa forme courte : casse, accents, pluriel (s, x) ; « t-shirt » = « tshirt ».
export function racine(m) {
  let w = normArbre(m).replace(/[^a-z0-9]/g, '');
  if (w.length > 4 && /(s|x)$/.test(w)) w = w.slice(0, -1);
  return w;
}
export function motsDe(texte) {
  const brut = normArbre(texte).replace(/\bt[\s-]?shirts?\b/g, 'tshirt').replace(/\btee[\s-]?shirts?\b/g, 'teeshirt').split(/[^a-z0-9]+/);
  const out = [];
  for (const b of brut) { const w = racine(b); if (w.length >= 3 && !VIDES.has(w) && !VIDES.has(b) && !/^\d+$/.test(w) && !out.includes(w)) out.push(w); }
  return out;
}
const genreDe = (mots) => { for (const m of mots) for (const [re, g] of GENRES) if (re.test(m) || re.test(m + 's')) return g; return null; };
const avecSynonymes = (mots) => { const s = new Set(mots); for (const m of mots) for (const x of (SYNONYMES[m] || [])) s.add(racine(x)); return s; };

// ── SANS IA : LES RÈGLES ──────────────────────────────────────────────────────────────────────────────────────────
// Rend [{ id, ids, noms, score }] (au plus 3, la meilleure d'abord) — [] si aucun mot du texte n'est dans le NOM d'une feuille.
// Une feuille compte si un mot lu est dans SON nom (×3) ; ses parents ajoutent ×1 ; le genre lu départage (+2, et −2 si la
// feuille est dans un AUTRE rayon de genre). Les « Autres … » passent après une feuille nommée.
export function proposerParRegles(arbre, texte, { max = CANDIDATES_MAX } = {}) {
  const mots = motsDe(texte);
  if (!arbre || !mots.length) return [];
  const lus = avecSynonymes(mots);
  const genre = genreDe(mots);
  const notes = [];
  for (const f of feuillesArbre(arbre)) {
    const nomFeuille = motsDe(f.noms[f.noms.length - 1]);
    const dansFeuille = nomFeuille.filter((w) => lus.has(w)).length;
    if (!dansFeuille) continue;
    const parents = new Set(f.noms.slice(0, -1).flatMap(motsDe));
    let score = dansFeuille * 3 + [...parents].filter((w) => lus.has(w)).length;
    if (genre) {
      const tous = new Set([...parents, ...nomFeuille]);
      const rayons = GENRES.map(([, g]) => g).filter((g) => g.some((x) => tous.has(x)));
      if (rayons.some((g) => g === genre)) score += 2; else if (rayons.length) score -= 2;
    }
    if (/^autre/.test(normArbre(f.noms[f.noms.length - 1]))) score -= 1;
    notes.push({ id: f.id, ids: f.ids, noms: f.noms, score });
  }
  if (!notes.length) return [];
  notes.sort((a, b) => b.score - a.score || a.noms.length - b.noms.length);
  const meilleur = notes[0].score;
  if (meilleur <= 0) return [];
  // Seules les feuilles AU NIVEAU de la meilleure (à égalité) : une moins bonne n'est jamais proposée à côté.
  return notes.filter((n) => n.score === meilleur).slice(0, Math.max(1, max));
}

// ── AVEC L'IA DU NAVIGATEUR ───────────────────────────────────────────────────────────────────────────────────────
function libellesUniques(l) {
  const vus = new Map(); const out = [];
  for (const t of l) { const b = court(t, 80) || '?'; const k = normArbre(b); const n = (vus.get(k) || 0) + 1; vus.set(k, n); out.push(n > 1 ? `${b} (${n})` : b); }
  return out;
}
function lireJson(s) {
  const t = String(s == null ? '' : s); const a = t.indexOf('{'), b = t.lastIndexOf('}');
  if (a < 0 || b <= a) return null; try { const o = JSON.parse(t.slice(a, b + 1)); return o && typeof o === 'object' ? o : null; } catch (_) { return null; }
}
// UNE question à choix CONTRAINT — LA SEULE de VRM (22 déc., revue : iaPublier.js l'emprunte). Rend les index choisis ([] =
// aucune, hors liste, panne, trop long). Jamais un index hors liste.
//   · Gemini Nano a une petite fenêtre : chaque question part dans une session NEUVE (`clone()` de la session qui ne porte
//     que la consigne ; sinon la session elle-même), jamais à la suite des précédentes ;
//   · les valeurs sont DANS le schéma (`enum`) seulement, jamais recopiées dans le texte ;
//   · la taille est MESURÉE avant l'envoi (`measureInputUsage` contre `inputQuota − inputUsage`, s'ils existent) : trop long ⇒
//     la question n'est pas posée (rien, jamais une réponse tronquée) ;
//   · la photo n'est jointe que là où l'appelant la passe (là où elle sert).
export async function choisirDansListe(session, question, options, { multi = false, max = 1, images = null, signal } = {}) {
  const lib = libellesUniques(options || []);
  if (!session || typeof session.prompt !== 'function' || !lib.length || lib.length > ENUM_MAX) return [];
  const valeurs = [...lib, AUCUNE];
  const n = Math.max(1, Math.min(max, 10));
  const schema = multi
    ? { type: 'object', properties: { choix: { type: 'array', items: { type: 'string', enum: valeurs }, maxItems: n } }, required: ['choix'] }
    : { type: 'object', properties: { choix: { type: 'string', enum: valeurs } }, required: ['choix'] };
  const texte = String(question || '') + '\nAnswer with one value of the schema (a French label), copied word for word, or "' + AUCUNE + '".';
  const entree = images && images.length ? [{ role: 'user', content: [{ type: 'text', value: texte }, ...images.slice(0, 3).map((b) => ({ type: 'image', value: b }))] }] : texte;
  const opts = { responseConstraint: schema, ...(signal ? { signal } : {}) };
  let q = session, neuve = false;
  if (typeof session.clone === 'function') { try { const c = await session.clone(signal ? { signal } : undefined); if (c && typeof c.prompt === 'function') { q = c; neuve = true; } } catch (_) {} }
  try {
    if (typeof q.measureInputUsage === 'function' && Number.isFinite(q.inputQuota)) {
      let besoin = NaN; try { besoin = await q.measureInputUsage(entree, opts); } catch (_) { besoin = NaN; }
      const reste = q.inputQuota - (Number(q.inputUsage) || 0);
      if (Number.isFinite(besoin) && besoin > reste) return [];
    }
    let sortie;
    try { sortie = await q.prompt(entree, opts); } catch (_) { return []; }
    if (!session.vrmTemoin) direTemoin(entree, sortie, { sorte: 'categorie' });   // (27 déc.) le journal de l'IA
    const o = lireJson(sortie); if (!o) return [];
    const brut = multi ? (Array.isArray(o.choix) ? o.choix : []) : [o.choix];
    const out = [];
    for (const x of brut) { if (typeof x !== 'string') continue; const i = lib.indexOf(x); if (i >= 0 && !out.includes(i)) out.push(i); }   // EXACT, revérifié
    return multi ? out.slice(0, n) : out.slice(0, 1);
  } finally { if (neuve) { try { q.destroy && q.destroy(); } catch (_) {} } }
}
export async function choisirUn(session, question, options, { images = null, signal } = {}) {
  const [i] = await choisirDansListe(session, question, options, { images, signal });
  return i == null ? -1 : i;
}
// (22 déc., fusion ia-qualite) consigne en ANGLAIS comme le train ext 11 (langue d'entrée documentée de la Prompt API) ; les libellés restent en français.
export const consigne = (site) => 'You help a seller list a second-hand item on ' + (NOMS_SITE[site] || 'a selling site')
  + '. Answer ONLY with one of the given French labels, copied word for word, never translated. If none fits with certainty, answer "' + AUCUNE + '".';
// LE résumé de l'article (le seul : iaPublier.js l'emprunte) — titre, marque, modèle, couleur, matière, description, ce qu'il a dit.
export function resumeArticle(article) {
  const a = article || {};
  const parts = [['Title', court(a.titre, 160)], ['Brand', court(a.marque, 60)], ['Model', court(a.modele, 80)], ['Colour', court(a.couleur, 60)], ['Material', court(a.matiere, 60)],
    ['Description', court(a.description, 300)], ['Seller notes', court(a.texte, 300)]]
    .filter(([, x]) => x).map(([k, x]) => k + ': ' + x);
  return parts.length ? 'Item: ' + parts.join(' | ') + '.' : '';
}
// LA descente dans l'arbre — la SEULE de VRM (22 déc., annonce-complete : src/publier/iaPublier.js l'emprunte pour Vinted).
// Rend l'identifiant de la FEUILLE (ou null) ; `detail: true` ⇒ { id, ids, noms } ; `surCran(noms)` : chaque cran choisi.
export async function descendreArbre(session, arbre, site, resume, { images = null, signal, surCran = null, detail = false } = {}) {
  if (!arbre || !Array.isArray(arbre.racines) || !arbre.racines.length) return null;
  let l = arbre.racines; const noms = [], ids = [];
  for (let prof = 0; prof < PROF_MAX; prof++) {
    const choix = l.filter((nd) => nd && (nd.e || !nd.vide));
    const q = resume + '\n' + (prof ? 'Inside "' + noms.join(' > ') + '", which ' + (NOMS_SITE[site] || '') + ' subcategory?' : 'Which ' + (NOMS_SITE[site] || '') + ' category?');
    const i = await choisirUn(session, q, choix.map((nd) => nd.t), { images: prof === 0 ? images : null, signal });
    if (i < 0) return null;
    const nd = choix[i]; noms.push(nd.t); ids.push(String(nd.id));
    if (surCran) { try { surCran(noms.slice()); } catch (_) {} }
    if (!nd.e) return detail ? { id: String(nd.id), ids, noms } : nd.id;
    l = nd.e;
  }
  return null;
}
export async function ouvrir(api, site, avecImage) {
  if (!api || typeof api.create !== 'function') return null;
  try { return await api.create({ initialPrompts: [{ role: 'system', content: consigne(site) }], ...(avecImage ? { expectedInputs: [{ type: 'text' }, { type: 'image' }] } : {}) }); }
  catch (_) { return null; }
}
export const fermer = (s) => { try { if (s && typeof s.destroy === 'function') s.destroy(); } catch (_) {} };

// ── LA PROPOSITION DE CATÉGORIE ───────────────────────────────────────────────────────────────────────────────────
// Rend { par: 'ia'|'regles', candidates: [choix] } — `choix` : la forme de src/publier/arbres.js `choixFeuille` (id, ids, noms, at).
// `api` : l'API du modèle, SEULEMENT si elle est prête ici (sinon null ⇒ règles) ; `images` : [Blob], lues si `image`.
// `signal` : l'arrêt voulu par l'écran (une nouvelle saisie, l'écran fermé) — la descente s'arrête au cran suivant.
export async function proposerCategorie({ site, arbre, at = '', article = {}, api = null, image = false, images = [], delaiMs = 40000, signal = null } = {}) {
  const vide = { par: '', candidates: [] };
  if (!arbre) return vide;
  const texte = [article.titre, article.marque, article.modele, article.description].filter(Boolean).join(' ');
  const resume = resumeArticle(article);
  if (api && (resume || (image && images.length))) {
    const avecImage = !!(image && images && images.length);
    const session = await ouvrir(api, site, avecImage);
    if (session) {
      const ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const minuteur = ctl && delaiMs > 0 ? setTimeout(() => { try { ctl.abort(); } catch (_) {} }, delaiMs) : null;
      const suivre = () => { try { ctl && ctl.abort(); } catch (_) {} };
      if (signal) { if (signal.aborted) suivre(); else try { signal.addEventListener('abort', suivre, { once: true }); } catch (_) {} }
      try {
        if (signal && signal.aborted) return vide;
        const id = await descendreArbre(session, arbre, site, resume || 'Item: see the photo.', { images: avecImage ? images : null, signal: ctl ? ctl.signal : undefined });
        const c = id ? choixFeuille(arbre, id, at) : null;     // revérifié : une FEUILLE de CET arbre, sinon rien
        if (c) return { par: 'ia', candidates: [c] };
      } finally { if (minuteur) clearTimeout(minuteur); try { signal && signal.removeEventListener('abort', suivre); } catch (_) {} fermer(session); }
      if (signal && signal.aborted) return vide;
    }
  }
  const r = proposerParRegles(arbre, texte).map((x) => choixFeuille(arbre, x.id, at)).filter(Boolean);
  return r.length ? { par: 'regles', candidates: r } : vide;
}

// ── MARQUE, TAILLE, ÉTAT DANS LES VALEURS DU SITE ─────────────────────────────────────────────────────────────────
// Quel champ du site dit quoi (par SON libellé, comme l'agent) : marque · taille · etat.
export function roleChamp(c) {
  const n = normArbre(c && (c.nom || c.cle));
  if (/^(marque|brand)\b/.test(n)) return 'marque';
  if (/^(taille|pointure|size|us shoe size|eu shoe size|shoe size)\b/.test(n) || /pointure/.test(n)) return 'taille';
  if (/^(etat|condition)\b/.test(n)) return 'etat';
  return '';
}
// Les mots d'état de VRM (src/depot/regles.js ETATS_DEPOT, et ce qu'on écrit) ⇒ ce qu'un site écrit pour la même chose.
const ETATS = [
  [/neuf avec (etiquette|emballage)|neuf etiquete|jamais porte|new with (tags|box)/, ['neuf avec etiquette', 'etat neuf', 'neuf', 'new with tags', 'new with box', 'new']],
  [/neuf sans (etiquette|emballage)|new without/, ['neuf sans etiquette', 'tres bon etat', 'new without tags', 'new without box']],
  [/tres bon etat|excellent etat|comme neuf|very good|like new/, ['tres bon etat', 'very good', 'pre-owned', 'occasion']],
  [/\bbon etat\b|good condition|\bgood\b/, ['bon etat', 'good', 'pre-owned', 'occasion']],
  [/satisfaisant|etat correct|\buse(e|es|s)?\b|\bfair\b/, ['etat satisfaisant', 'satisfaisant', 'fair', 'pre-owned', 'occasion']],
];
function etatDans(champ, texte) {
  const t = normArbre(texte);
  if (!t) return '';
  for (const [re, cibles] of ETATS) {
    if (!re.test(t)) continue;
    for (const c of cibles) { const v = (champ.valeurs || []).find((x) => normArbre(x) === c); if (v) return v; }
    return '';                                   // l'état lu n'a pas d'équivalent EXACT dans la liste : rien
  }
  return '';
}
function tailleDans(champ, taille, texte) {
  const nombres = [];
  const lire = (s) => { for (const m of String(s || '').replace(',', '.').matchAll(/(?:^|[^\d.])(\d{2}(?:\.5)?)(?![\d])/g)) { const n = Number(m[1]); if (n >= 15 && n <= 55 && !nombres.includes(m[1])) nombres.push(m[1]); } };
  lire(taille);
  if (!nombres.length) { const t = normArbre(texte); for (const m of t.matchAll(/\b(?:taille|pointure|t|eu|fr|size)\s?(\d{2}(?:[.,]5)?)\b/g)) lire(' ' + m[1]); }
  if (nombres.length !== 1) return '';            // deux tailles lues : on ne choisit pas
  const n = nombres[0], nv = n.replace('.', ',');
  const l = (champ.valeurs || []).filter((x) => { const s = normArbre(x).replace(/\s+/g, ' '); return new RegExp('(^|[^\\d.,])(' + n.replace('.', '\\.') + '|' + nv + ')(?![\\d.,])').test(s); });
  if (l.length === 1) return l[0];
  if (!l.length && champ.mode === 'FREE_TEXT') return nv;
  return '';
}
function marqueDans(champ, marque, texte) {
  if (court(marque, 60)) { const v = valeurChamp(champ, marque); if (v) return v; }
  const t = ' ' + normArbre(texte).replace(/[^a-z0-9]+/g, ' ') + ' ';
  const l = (champ.valeurs || []).filter((x) => { const c = normArbre(x).replace(/[^a-z0-9]+/g, ' ').trim(); return c.length >= 3 && t.includes(' ' + c + ' '); });
  // La plus longue qui ne soit pas contenue dans une autre (« Nike Air » plutôt que « Nike ») ; deux marques distinctes ⇒ rien.
  const fin = l.filter((x) => !l.some((y) => y !== x && normArbre(y).includes(normArbre(x))));
  return fin.length === 1 ? fin[0] : '';
}
// Les attributs proposés par les règles : { cle: valeur } — seulement les champs SANS valeur, seulement une valeur de LA liste
// (texte libre seulement là où le site l'accepte), seulement ce qui est lisible sans doute.
export function proposerAttributsRegles(champs, article = {}, dejaPoses = {}) {
  const out = {};
  const texte = [article.titre, article.description].filter(Boolean).join(' ');
  for (const c of Array.isArray(champs) ? champs : []) {
    if (!c || court(dejaPoses && dejaPoses[c.cle], 80)) continue;
    const r = roleChamp(c);
    const v = r === 'marque' ? marqueDans(c, article.marque, texte)
      : r === 'taille' ? tailleDans(c, article.taille, texte)
        : r === 'etat' ? (etatDans(c, article.etat) || etatDans(c, texte)) : '';
    const sur = v ? valeurChamp(c, v) : '';
    if (sur) out[c.cle] = sur;
  }
  return out;
}
// Les attributs avec l'IA (pour ce que les règles n'ont pas trouvé) : une question CONTRAINTE par champ marque/taille/état.
export async function proposerAttributsIA({ api, site, champs, article = {}, dejaPoses = {}, signal = null } = {}) {
  const resume = resumeArticle(article);
  const aPoser = (Array.isArray(champs) ? champs : []).filter((c) => c && roleChamp(c) && !court(dejaPoses[c.cle], 80) && Array.isArray(c.valeurs) && c.valeurs.length && c.valeurs.length <= ENUM_MAX);
  if (!api || !resume || !aPoser.length) return {};
  const session = await ouvrir(api, site, false);
  if (!session) return {};
  const out = {};
  try {
    for (const c of aPoser) {
      if (signal && signal.aborted) break;
      const i = await choisirUn(session, resume + '\n« ' + court(c.nom, 60) + ' » de cet article ?', c.valeurs, { signal });
      if (i >= 0) out[c.cle] = c.valeurs[i];
    }
  } finally { fermer(session); }
  return out;
}
