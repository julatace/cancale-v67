// L'IA DE CHROME REMPLIT TOUT (22 déc.) — la colle avec les lectures : l'arbre de Vinted, la liste des marques, les couleurs, le
// schéma de LA catégorie, puis src/publier/iaPublier.js (pur, exécuté par scripts/audit-ia-publier.cjs). Aucune IA serveur, aucune clé.
// Rend null quand le modèle n'est pas là (l'écran dit alors le geste une fois et les règles remplissent).
import { iaToutRemplir } from './iaPublier.js';
import { moteurIA } from './moteurIA.js';
import { lireArbreSite } from './arbresLecture.js';
import { lireMarquesVinted, lireChampsVinted, lireCouleursVinted } from './catalogueVintedLecture.js';

// `api` : celui du moteur (src/publier/moteurIA.js, la porte unique) ; absent ⇒ la porte est demandée ici.
export async function iaToutRemplirIci({ images = [], image = false, fiche = null, saisi = {}, delaiMs = 45000, surEtape = null, M = null, api: donnee = null, article } = {}) {
  let api = donnee;
  if (!api) { const m = await moteurIA({ numero: article || null }); api = m.api; if (!m.image) image = false; }
  if (!api) return null;
  const [A, mq, cl] = await Promise.all([
    lireArbreSite('vinted', M).catch(() => null), lireMarquesVinted(M).catch(() => null), lireCouleursVinted(M).catch(() => null)]);
  return iaToutRemplir({ api, images, image, fiche, saisi, arbre: A && A.arbre ? A.arbre : null, marques: mq && mq.marques ? mq.marques : null,
    champsDe: (id) => lireChampsVinted(M, id), couleurs: cl && typeof cl === 'object' ? cl : null, delaiMs, surEtape });
}
