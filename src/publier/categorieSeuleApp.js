// ── LA CATÉGORIE SANS LA DEMANDER, CÔTÉ APP (2 janv. 2027, Julien : « Ça me demande de trouver la catégorie. Donc ce n'est pas à
// moi de faire ça. ») La règle est src/publier/categorieSeule.js (la même dans l'extension). Ici : la liste à lire, l'analyse d'un
// article, et les fiches déjà préparées sans catégorie. Une catégorie posée par lui n'est jamais réécrite.
import { choisirCategorieSeule, passeDesFiches, reparerFiche } from './categorieSeule.js';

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
let enVol = null;
export function reparerFichesSansCategorie(M) {
  if (enVol) return enVol;
  enVol = (async () => {
    if (!M || typeof M.load !== 'function' || typeof M.modifierArticleEnAttente !== 'function') return 0;
    const fiches = M.load('vrm_fiches_neuves', {}) || {}, l = Object.values(fiches).filter(aReparer);
    if (!l.length) return 0;
    const feuilles = await feuillesPourChoisir(typeof M.feuillesVinted === 'function' ? await M.feuillesVinted() : null); if (!feuilles) return 0;   // pas lue : la prochaine ouverture réessaie
    const passe = passeDesFiches(fiches); let n = 0;
    for (const f of l) { const r = reparerFiche({ fiche: f, feuilles, passe }); if (!r) continue; const patch = { categorie: r.categorie, catalogId: r.catalogId, remplisVRM: r.remplisVRM, majChamps: { ...(f.majChamps || {}), categorie: 1 } };   // l'heure la plus ancienne : SON choix dans le panneau gagne toujours
      if (M.modifierArticleEnAttente(f.id, patch)) n++; }
    return n;
  })().catch(() => 0).finally(() => { enVol = null; });
  return enVol;
}
