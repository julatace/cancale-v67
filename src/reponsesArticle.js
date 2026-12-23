// ── LES RÉPONSES DE CHAQUE ARTICLE (23 déc. 2026, ext. 5.783 `reponsesarticle`) ──
// Julien (« vas-y fais tout », idée 1) : sur la fiche d'un article (app) et dans le panneau, SES réponses notées (taille,
// mesures, boîte, défauts…), rangées par IDENTITÉ de l'article (l'identifiant d'annonce Vinted), dans la ligne dédiée
// `vrm_reponses_article` (jamais `main`, `withOwner`, comparer-et-échanger sur `rev`). Dans une conversation sur CET
// article, elles sont proposées en un toucher ; la réponse automatique aux acheteurs les prend EN PRIORITÉ et ne contredit
// jamais une réponse notée : un sujet demandé qui a une réponse notée ⇒ c'est ELLE qui part, mot pour mot ; une question qui
// mêle un sujet noté et un sujet sans réponse ⇒ rien d'automatique, la conversation est à lui. Aucune réponse inventée.
// Le bloc ci-dessous est recopié tel quel dans background.js (node scripts/audit-reponses-article.cjs --recopie).
// <reponses-article-regle>
const RART_LIGNE = 'vrm_reponses_article';
const RART_SUJETS = ['taille', 'mesures', 'boite', 'defauts', 'etat', 'envoi', 'autre'];
const RART_TEXTE_MAX = 600, RART_PAR_ARTICLE = 12, RART_ARTICLES_MAX = 2000;
// Un sujet demandé est « couvert » par une réponse notée de l'un de ces sujets (jamais l'inverse : une taille ne répond pas
// à des mesures).
const RART_COUVERT_PAR = { taille: ['taille', 'mesures'], mesures: ['mesures'], boite: ['boite'], defauts: ['defauts'], etat: ['etat', 'defauts'], envoi: ['envoi'] };
// Les catégories des réponses rapides (src/reponsesRapides.js `rrQuestions`) ⇒ sujets.
const RART_DE_CATEGORIE = { taille: ['taille'], etat: ['etat'], envoi: ['envoi'], authenticite: ['boite'] };
// Les mots propres à ces sujets (les catégories des réponses rapides ne les ont pas). Liste FERMÉE, mots entiers.
const RART_MOTS = {
  mesures: ['mesure', 'mesures', 'mesurer', 'longueur', 'cm', 'centimetres', 'semelle interieure', 'measurement', 'measurements', 'insole', 'medidas', 'misure', 'masse', 'lange'],
  boite: ['boite', 'boite d origine', 'carton', 'box', 'original box', 'caja', 'scatola', 'karton', 'ovp'],
  defauts: ['defaut', 'defauts', 'tache', 'taches', 'rayure', 'rayures', 'abime', 'abimee', 'usure', 'use', 'flaw', 'flaws', 'stain', 'damage', 'damaged', 'defecto', 'defectos', 'difetto', 'difetti', 'macchia', 'mangel', 'fleck'],
};
const rartNorm = (t) => ' ' + String(t == null ? '' : t).toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[’'`´]/g, ' ').replace(/[^a-z0-9]+/g, ' ').replace(/\s+/g, ' ').trim() + ' ';
const rartObj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
// Une réponse notée, bornée ; `null` si elle ne se garde pas (sujet inconnu, texte vide ou trop long).
function rartNote(x) {
  const o = rartObj(x); if (!o) return null;
  const sujet = RART_SUJETS.includes(String(o.sujet)) ? String(o.sujet) : null;
  const texte = String(o.texte == null ? '' : o.texte).replace(/\r\n?/g, '\n').trim();
  if (!sujet || !texte || texte.length > RART_TEXTE_MAX) return null;
  const id = /^[a-z0-9]{4,24}$/.test(String(o.id || '')) ? String(o.id) : '';
  return { id, sujet, texte, at: Number(o.at) > 0 ? Number(o.at) : 0 };
}
// La ligne relue, toujours sous la même forme : { v: 1, articles: { [itemId]: [note] } } (identifiant d'annonce, chiffres).
function rartLigneNormale(d) {
  const a = rartObj(d && d.articles) || {};
  const out = {};
  for (const [k, l] of Object.entries(a)) {
    if (!/^[1-9]\d{3,19}$/.test(k) || !Array.isArray(l)) continue;
    const n = l.map(rartNote).filter(Boolean).slice(0, RART_PAR_ARTICLE);
    if (n.length) out[k] = n;
  }
  return { v: 1, articles: out };
}
// Les réponses de CET article (identité seulement) ; `null` si la ligne n'a pas été lue (« pas su » ≠ « aucune »).
function rartNotesDe(ligne, itemId) {
  if (ligne === null || ligne === undefined) return null;
  const k = String(itemId == null ? '' : itemId);
  if (!/^[1-9]\d{3,19}$/.test(k)) return [];
  return rartLigneNormale(ligne).articles[k] || [];
}
// Les sujets d'une question : ceux des catégories des réponses rapides + les mots propres.
function rartSujetsQuestion(question, cats) {
  const out = new Set();
  for (const c of Array.isArray(cats) ? cats : []) for (const s of RART_DE_CATEGORIE[String(c && c.cat != null ? c.cat : c)] || []) out.add(s);
  const n = rartNorm(question);
  if (n.trim()) for (const [s, mots] of Object.entries(RART_MOTS)) if (mots.some((m) => n.includes(' ' + m + ' '))) out.add(s);
  return RART_SUJETS.filter((s) => out.has(s));
}
// LA DÉCISION pour une question : null (aucun sujet noté demandé : rien ne change) ·
// { texte, sujets } (TOUS les sujets demandés sont couverts : ses réponses, mot pour mot, dans l'ordre des sujets) ·
// { aLui: true, manque: [sujets] } (un sujet noté ET un sujet sans réponse : rien d'automatique, jamais l'IA en complément).
// `autres` : les AUTRES catégories demandées (prix, lot, dispo, échange… : celles qu'aucune réponse notée ne peut couvrir) —
// une seule ⇒ « à lui » aussi (jamais une moitié de réponse notée collée à une moitié inventée).
function rartDecision(notes, sujets, autres) {
  const l = Array.isArray(notes) ? notes.map(rartNote).filter(Boolean) : [];
  const dem = (Array.isArray(sujets) ? sujets : []).filter((s) => RART_COUVERT_PAR[s]);
  if (!l.length || !dem.length) return null;
  const couverts = dem.filter((s) => l.some((n) => RART_COUVERT_PAR[s].includes(n.sujet)));
  if (!couverts.length) return null;
  const manque = dem.filter((s) => !couverts.includes(s)).concat((Array.isArray(autres) ? autres : []).map(String).filter((c) => c && !RART_DE_CATEGORIE[c]));
  if (manque.length) return { aLui: true, manque };
  const textes = [];
  for (const s of dem) for (const n of l) if (RART_COUVERT_PAR[s].includes(n.sujet) && !textes.includes(n.texte)) textes.push(n.texte);
  return { texte: textes.join('\n'), sujets: dem };
}
// Les catégories des réponses rapides qu'une réponse notée COUVRE : leur modèle générique n'est plus proposé (jamais deux
// réponses qui pourraient se contredire côte à côte).
function rartCategoriesCouvertes(notes) {
  const l = Array.isArray(notes) ? notes.map(rartNote).filter(Boolean) : [];
  return Object.keys(RART_DE_CATEGORIE).filter((c) => RART_DE_CATEGORIE[c].some((s) => l.some((n) => RART_COUVERT_PAR[s].includes(n.sujet))));
}
// Poser / retirer une réponse dans la ligne relue (null = pas de ligne). Rend la donnée à écrire, ou undefined (rien).
function rartAvecNote(d, itemId, note, retirerId) {
  const k = String(itemId == null ? '' : itemId);
  if (!/^[1-9]\d{3,19}$/.test(k)) return undefined;
  const L = rartLigneNormale(d || {});
  const cur = (L.articles[k] || []).slice();
  if (retirerId) {
    const n = cur.filter((x) => x.id !== String(retirerId));
    if (n.length === cur.length) return undefined;
    if (n.length) L.articles[k] = n; else delete L.articles[k];
  } else {
    const x = rartNote(note);
    if (!x || !x.id) return undefined;
    const i = cur.findIndex((y) => y.id === x.id);
    if (i >= 0) cur[i] = x; else { if (cur.length >= RART_PAR_ARTICLE) return undefined; cur.push(x); }
    L.articles[k] = cur;
    const cles = Object.keys(L.articles);
    if (cles.length > RART_ARTICLES_MAX) return undefined;
  }
  return Object.assign({}, rartObj(d) || {}, L);
}
// </reponses-article-regle>
export { RART_LIGNE, RART_SUJETS, RART_TEXTE_MAX, RART_PAR_ARTICLE, rartNote, rartLigneNormale, rartNotesDe, rartSujetsQuestion, rartDecision, rartCategoriesCouvertes, rartAvecNote };
