// ════════════════════════════════════════════════════════════════════════════
//  LE PLAN eBAY D'UN ARTICLE, POUR TOUTE CATÉGORIE VINTED (1er janv. 2027, lot v22-vers-ebay)
// ════════════════════════════════════════════════════════════════════════════
// `planSite` (src/publier/agent.js) ne connaît que les catégories de sa table (23) : pour eBay, tout le reste s'arrêtait à « Quelle
// catégorie ? ». Leboncoin et Vestiaire gardent cette règle (leurs listes sont écrites) ; eBay, lui, sait chercher : il suffit du
// CHEMIN de la catégorie Vinted (./versEbay.js). Ce module enveloppe `planSite('ebay')` sans y toucher (agent.js est recopié dans
// l'extension, qui ne publie pas sur eBay). Module PUR : l'app et le serveur exécutent CES fonctions.
import { planSite, envoiPour, titrePour, refVrm, lireMemoireAgent } from '../publier/agent.js';
import { CATEGORIES_VRM } from '../publier/tables.js';
import { lireMemoire as lireCorr, TABLE_VINTED } from '../correspondances.js';
import { requetesEbay } from './versEbay.js';

const str = (v) => String(v == null ? '' : v).trim();
const arr = (v) => (Array.isArray(v) ? v : []);
const val = (f, k) => (f && f.champs && f.champs[k] ? f.champs[k].v : null);

// La catégorie Vinted de CET article : { id, chemin } ou null (jamais lue). `catalogId` : lu sur l'annonce ; `chemin` : son chemin.
export function categorieVintedDe(fiche, { catalogId = '', chemin = '' } = {}) {
  const cle = val(fiche, 'categorie'), C = cle ? CATEGORIES_VRM[cle] : null;
  // SA réponse « c'est telle catégorie » (un conflit entre deux sites) passe devant l'annonce.
  const id = C && fiche.champs.categorie.de === 'reponse' ? C.vinted : str(catalogId) || (C ? C.vinted : '');
  const ch = (TABLE_VINTED[id] && TABLE_VINTED[id].chemin) || (id === str(catalogId) ? str(chemin) : '') || str(chemin);
  return /^\d{1,7}$/.test(id) || ch ? { id: /^\d{1,7}$/.test(id) ? id : '', chemin: ch } : null;
}
// Comme `planSite(f, 'ebay', …)`, avec en plus `catalogId`, `chemin`, `requete` pour TOUTE catégorie Vinted.
// `facultatif` (à la main) : la catégorie non choisie n'arrête rien — le brouillon prend celle qu'eBay propose, « à vérifier ».
export function planEbay(fiche, memoire, ctx = {}, vinted = {}, { facultatif = false } = {}) {
  const p = planSite(fiche, 'ebay', memoire, ctx);
  if (p.etat === 'deja' || p.etat === 'refus') return p;
  const V = categorieVintedDe(fiche, vinted);
  if (!V) return p;                                                     // aucune catégorie lue nulle part : la question d'avant reste
  const cle = val(fiche, 'categorie'), mem = lireMemoireAgent(memoire), corr = lireCorr(ctx.corr);
  const memo = (V.id && corr.cat[V.id] && corr.cat[V.id].ebay) || (cle && CATEGORIES_VRM[cle].vinted === V.id && mem.cat[cle] && mem.cat[cle].ebay) || null;
  const out = { ...p, catalogId: V.id, chemin: V.chemin, requete: requetesEbay({ catalogId: V.id, chemin: V.chemin }).requetes[0] || '', valeurs: { ...p.valeurs }, origine: { ...p.origine } };
  out.questions = p.questions.filter((q) => q.champ !== 'categorie' && q.champ !== 'categorieEbay');
  if (memo) { out.valeurs.categorie = memo; out.origine.categorie = 'memoire'; }
  else { delete out.valeurs.categorie; out.questions.push({ champ: 'categorieEbay', site: 'ebay', choix: [], bloque: !facultatif, saisie: 'ebay', catalogId: V.id, chemin: V.chemin }); }
  out.etat = out.questions.some((q) => q.bloque) ? 'question' : 'pret';
  return out;
}
// Comme `envoiPour`, pour un article dont la catégorie n'est pas dans la table de VRM.
export function envoiEbay(fiche, plan) {
  if (!fiche || !plan || plan.site !== 'ebay' || plan.etat !== 'pret' || (!plan.valeurs.categorie && !plan.chemin && !plan.catalogId)) return null;
  const e = val(fiche, 'categorie') ? envoiPour(fiche, plan) : null;
  const n = fiche.numero; if (!n) return null;
  const d0 = str(val(fiche, 'description'));
  const taille = val(fiche, 'pointure') || val(fiche, 'taille') || '';
  const couleurs = arr(val(fiche, 'couleurs')).map(str).filter(Boolean), matieres = arr(val(fiche, 'matieres')).map(str).filter(Boolean);
  const p = e ? e.p : { id: fiche.cle, num: n, title: titrePour('ebay', val(fiche, 'titre')), marque: val(fiche, 'marque') || '', couleur: couleurs[0] || '', etat: val(fiche, 'etat') || '',
    desc: new RegExp('VRM-' + n + '(?!\\d)').test(d0) ? d0 : (d0 ? d0 + '\n\n' : '') + refVrm(n), photos: arr(val(fiche, 'photos')).slice(0, 24) };
  return { voie: 'ebay-brouillon', categorie: plan.valeurs.categorie || null, p: { ...p, taille, tailleVinted: taille, ...(couleurs.length ? { couleurs } : {}), ...(matieres.length ? { matiere: matieres[0] } : {}), catalogId: plan.catalogId || p.catalogId || '', cheminVinted: plan.chemin || '' } };
}
