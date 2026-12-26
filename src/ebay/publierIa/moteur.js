// ════════════════════════════════════════════════════════════════════════════
//  L'IA REMPLIT L'ANNONCE eBAY — LE DÉROULÉ (23 déc. 2026, lot ebay-publier-ia)
// ════════════════════════════════════════════════════════════════════════════
// UNE session = UNE génération (src/iaEnLigne.js : jusqu'à 8 demandes pour 1 crédit) : au plus 3 demandes —
//   1. le texte (titre, description, requête de catégorie, défauts vus ; + la catégorie, l'état, les caractéristiques
//      et les mesures quand la catégorie est déjà connue : alors UNE seule demande) ;
//   2. la catégorie, SEULEMENT parmi celles qu'eBay propose (`chercherCategories`, l'API d'eBay, sans IA) ;
//   3. l'état et les caractéristiques de CETTE catégorie (`lireCategorie`, l'API d'eBay), les mesures d'un vêtement.
// L'objet `api` a la forme de l'API Prompt (Chrome, l'IA en ligne, ou `apiAvecRepli`) ; les fonctions d'eBay sont
// injectées (l'audit les simule, aucun appel réel). Une demande qui échoue arrête la suite : ce qui a été validé est
// rendu (`partiel`), le reste « À vérifier » ; aucune demande ⇒ { ok: false, raison } (l'écran le DIT, le serveur rend
// le crédit : `vrm_ia_rendre`).
// ════════════════════════════════════════════════════════════════════════════
import { extraireJson } from '../../iaNavigateur.js';
import { schemaPasse, textePasse, validerReponse, PHOTOS_PASSE } from './passe.js';
import { formeVetement } from './mesures.js';

const raisonDe = (e) => { const m = String((e && e.message) || ''); return /^[a-z-]{2,30}$/.test(m) ? m : 'panne'; };

export async function remplirAnnonceIa({ api, images = [], faits = {}, catalogue = {}, chercherCategories = null, lireCategorie = null, surEtape = null } = {}) {
  if (!api || typeof api.create !== 'function') return { ok: false, raison: 'aucun-moteur' };
  let session;
  try { session = await api.create({}); } catch (e) { return { ok: false, raison: raisonDe(e) }; }
  const imgs = (Array.isArray(images) ? images : []).filter(Boolean).slice(0, PHOTOS_PASSE);
  let cat = { id: String(catalogue.categorieId || ''), chemin: String(catalogue.chemin || ''), conditions: catalogue.conditions || null, attributs: catalogue.attributs || [] };
  let suggestions = Array.isArray(catalogue.suggestions) ? catalogue.suggestions : [];
  const prop = {}; let aVerifier = []; let defautsVus = []; let demandes = 0; let arret = '';
  const demander = async (etape, cat0, sugg) => {
    const forme = etape === 'categorie' ? '' : formeVetement(cat0.chemin);
    const schema = schemaPasse({ etape, suggestions: sugg, conditions: cat0.conditions, attributs: cat0.attributs, forme });
    const texte = textePasse({ etape, faits, suggestions: sugg, forme });
    const contenu = [{ type: 'text', value: texte }, ...imgs.map((b) => ({ type: 'image', value: b }))];
    if (surEtape) { try { surEtape(etape); } catch (_) {} }
    demandes++;
    const sortie = await session.prompt([{ role: 'user', content: contenu }], { responseConstraint: schema });
    const o = extraireJson(sortie);
    if (!o) throw new Error('forme');
    return validerReponse(o, { suggestions: sugg, conditions: cat0.conditions, attributs: cat0.attributs, forme });
  };
  try {
    // 1. le texte (et tout le reste si la catégorie est déjà là)
    const r1 = await demander('texte', cat, cat.id ? [] : suggestions);
    Object.assign(prop, r1.prop); aVerifier.push(...r1.aVerifier); defautsVus = r1.defautsVus;
    // 2. la catégorie, parmi les propositions d'eBay
    if (!cat.id && !prop.categorie) {
      if (!suggestions.length && r1.requete && typeof chercherCategories === 'function') {
        if (surEtape) { try { surEtape('recherche'); } catch (_) {} }
        const l = await chercherCategories(r1.requete);
        suggestions = Array.isArray(l) ? l.filter((c) => c && c.id).slice(0, 12) : [];
      }
      if (suggestions.length) {
        const r2 = await demander('categorie', { id: '', chemin: '', conditions: null, attributs: [] }, suggestions);
        aVerifier = aVerifier.filter((k) => k !== 'categorie');
        Object.assign(prop, r2.prop); aVerifier.push(...r2.aVerifier);
      } else aVerifier.push('categorie');
    }
    // 3. l'état et les caractéristiques de la catégorie choisie par l'IA
    if (!cat.id && prop.categorie && typeof lireCategorie === 'function') {
      if (surEtape) { try { surEtape('lecture'); } catch (_) {} }
      const c = await lireCategorie(prop.categorie);
      const s = suggestions.find((x) => String(x.id) === prop.categorie) || {};
      if (c && (c.conditions || (c.attributs && c.attributs.length))) {
        cat = { id: prop.categorie, chemin: String(c.chemin || s.chemin || s.nom || ''), conditions: c.conditions || null, attributs: c.attributs || [] };
        const r3 = await demander('details', cat, []);
        Object.assign(prop, r3.prop); aVerifier.push(...r3.aVerifier);
      } else aVerifier.push('etat');
    }
  } catch (e) {
    arret = raisonDe(e);
  } finally {
    try { if (session && typeof session.destroy === 'function') session.destroy(); } catch (_) {}
  }
  if (!Object.keys(prop).length && arret) return { ok: false, raison: arret, demandes };
  return { ok: true, partiel: !!arret, raison: arret || null, prop, aVerifier: [...new Set(aVerifier)].filter((k) => !(k in prop)), defautsVus, demandes, categorie: cat, suggestions };
}
