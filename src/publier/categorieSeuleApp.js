// ── LA CATÉGORIE SANS LA DEMANDER, CÔTÉ APP (2 janv. 2027, Julien : « Ça me demande de trouver la catégorie. Donc ce n'est pas à
// moi de faire ça. ») La règle est src/publier/categorieSeule.js (la même dans l'extension). Ici : la liste à lire, l'analyse d'un
// article, et les fiches déjà préparées sans catégorie. Une catégorie posée par lui n'est jamais réécrite.
import { choisirCategorieSeule, passeDesFiches, reparerFiche, demandeIACategorie } from './categorieSeule.js';

// La liste de Vinted : celle captée par l'extension ; pas lue ⇒ l'arbre public relevé (src/ebay/arbreVinted.js). L'extension
// revérifie toujours contre la liste du jour avant d'envoyer.
export async function feuillesPourChoisir(lues = null) {
  if (Array.isArray(lues) && lues.length) return lues;
  try { const l = await (await import('./categoriesVinted.js')).lireFeuillesVinted(); if (Array.isArray(l) && l.length) return l; } catch (_) {}
  try { return (await import('../ebay/arbreVinted.js')).feuillesArbreVinted(); } catch (_) { return null; }
}
const plein = (x) => !!String(x == null ? '' : x).trim();

// APRÈS L'ANALYSE : le doute sur la catégorie n'est plus une question. `dites` : ce que l'IA puis les règles ont lu, dans l'ordre ;
// `pose` : la catégorie déjà trouvée dans la liste (props.categorie). Rend { plan, categorie: { valeur, catalogId, sur } | null }.
export function categorieSansQuestion({ plan, pose = null, dites = [], feuilles, article = {}, passe = [] } = {}) {
  const douteux = !!(plan && plan.doutes && plan.doutes.includes('categorie'));
  let p = plan;
  if (douteux) {
    const doutes = plan.doutes.filter((k) => k !== 'categorie');
    let question = plan.question;
    if (question && question.champ === 'categorie' && (question.type === 'choix-categorie' || question.type === 'categorie')) question = plan.apresCategorie || null;
    p = { ...plan, doutes, question, pret: !question };
  }
  if (plan && plan.champs && plan.champs.categorie && plan.champs.categorie.par === 'saisi') return { plan: p, categorie: null };   // la sienne
  const posee = pose && plein(pose.valeur) ? pose : null;
  if (posee && !douteux) return { plan: p, categorie: posee };
  let c = posee ? { chemin: posee.valeur, id: posee.catalogId || '' } : null;
  for (const d of c ? [] : [...dites.filter(plein), '']) { const r = choisirCategorieSeule({ feuilles, article: { ...article, categorie: d, catalogId: '' }, passe }); if (r && (!d || r.par === 'connue' || r.par === 'dite')) { c = r; break; } }
  if (!c) for (const d of dites.filter(plein)) { c = choisirCategorieSeule({ feuilles, article: { ...article, categorie: d, catalogId: '' }, passe }); if (c) break; }
  if (c && !posee && p && p.champs && p.champs.categorie) p = { ...p, champs: { ...p.champs, categorie: { ...p.champs.categorie, sur: false } } };   // dite par les deux, absente de la liste : la plus proche, « à vérifier »
  return { plan: p, categorie: c ? { valeur: c.chemin, catalogId: String(c.id || ''), sur: false } : null };
}

// UN ARTICLE EN SAISIE sans catégorie (titre ou marque écrits depuis) ⇒ { categorie, catalogId } ou null.
export async function categorieDepuisSaisie(article, fiches, sauf = '') {
  if (!article || !(plein(article.titre) || plein(article.marque) || plein(article.modele))) return null;
  const c = choisirCategorieSeule({ feuilles: await feuillesPourChoisir(), article: { ...article, categorie: '', catalogId: '' }, passe: passeDesFiches(fiches, sauf) });
  return c ? { categorie: c.chemin, catalogId: c.id } : null;
}

// LES FICHES DÉJÀ PRÉPARÉES, bloquées faute de catégorie : complétées à l'ouverture, « à vérifier ». Jamais une fiche partie, jamais
// une catégorie écrite par lui, jamais sans un titre ou une marque. Rend le nombre de fiches complétées.
export const aReparer = (f) => !!(f && typeof f === 'object' && f.id && !f.retireeAt && !f.posteAt && !f.publieAt && (plein(f.titre) || plein(f.marque))
  && (!plein(f.categorie) || (f.remplisVRM && f.remplisVRM.categorie)));
// L'IA que SON offre permet (la porte unique src/publier/moteurIA.js : en ligne, ou celle de Chrome déjà prête) choisit parmi les
// meilleures feuilles RÉELLES ; porte fermée, silence, hors liste ⇒ null : la règle garde la main.
async function categorieParIA(M, fiche, feuilles, passe) {
  const d = demandeIACategorie({ feuilles, article: fiche, passe }); if (!d) return null;
  let session = null, P = null;
  try {
    P = await import('./categoriePropose.js');
    const mo = typeof M.moteurIA === 'function' ? await M.moteurIA() : await (await import('./moteurIA.js')).moteurIA({ sorte: 'categorie', numero: fiche.numero || null, brouillon: fiche.id });
    if (!mo || !mo.api || mo.telecharger) return null;
    session = await P.ouvrir(mo.api, 'vinted', false); if (!session) return null;
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try { const i = await P.choisirUn(session, P.resumeArticle(fiche) + '\nWhich Vinted category?', d.candidates.map((c) => c.chemin), { signal: ctl.signal }); return i >= 0 ? d.candidates[i] : null; } finally { clearTimeout(t); }
  } catch (_) { return null; } finally { if (session && P) P.fermer(session); }
}
export const IA_PAR_OUVERTURE = 10;
let enVol = null;
export function reparerFichesSansCategorie(M) {
  if (enVol) return enVol;
  enVol = (async () => {
    if (!M || typeof M.load !== 'function' || typeof M.modifierArticleEnAttente !== 'function') return 0;
    const fiches = M.load('vrm_fiches_neuves', {}) || {}, l = Object.values(fiches).filter(aReparer);
    if (!l.length) return 0;
    const feuilles = await feuillesPourChoisir(typeof M.feuillesVinted === 'function' ? await M.feuillesVinted() : null); if (!feuilles) return 0;   // pas lue : la prochaine ouverture réessaie
    const passe = passeDesFiches(fiches); let n = 0, ia = 0;
    for (const f of l) { const r = reparerFiche({ fiche: f, feuilles, passe }); if (!r) continue;
      const x = ia++ < IA_PAR_OUVERTURE ? await categorieParIA(M, f, feuilles, passe) : null; if (x) { r.categorie = x.chemin; r.catalogId = x.id; }
      const la = (M.load('vrm_fiches_neuves', {}) || {})[f.id]; if (!la || String(la.categorie || '') !== String(f.categorie || '')) continue;   // il l'a choisie pendant ce temps
      const patch = { categorie: r.categorie, catalogId: r.catalogId, remplisVRM: { ...(la.remplisVRM || {}), categorie: 'verifier' }, majChamps: { ...(la.majChamps || {}), categorie: 1 } };   // l'heure la plus ancienne : SON choix dans le panneau gagne toujours
      if (M.modifierArticleEnAttente(f.id, patch)) n++; }
    return n;
  })().catch(() => 0).finally(() => { enVol = null; });
  return enVol;
}
