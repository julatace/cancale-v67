// ════════════════════════════════════════════════════════════════════════════
//  PUBLICATION GROUPÉE ET VENTE EN LOT (23 déc. 2026, lot ebay-publier-ia) — RÈGLES PURES
// ════════════════════════════════════════════════════════════════════════════
// Julien (23 déc.) : « publication groupée (N articles choisis, d'un coup, compte rendu) » ; « vente en lot (articles
// choisis par LUI) ».
//  · Les articles sont CEUX QU'IL A COCHÉS (identité : l'id de la fiche / le N°, jamais une ressemblance) ; rien n'est
//    ajouté. Un article déjà en ligne sur eBay est sauté et dit.
//  · Pour chacun, dans l'ordre, une génération IA (un crédit au plus) remplit un BROUILLON eBay (`ebay_brouillons`,
//    partagé téléphone / ordinateur) ; la publication part ensuite par le geste existant « Publier les brouillons
//    cochés » (src/ecrans/Ebay.jsx), un par un, avec son récapitulatif — jamais sans SON toucher.
//  · Crédit épuisé ⇒ on s'arrête, le reste est dit « pas fait » (jamais compté) ; un échec de l'IA ⇒ dit pour CET
//    article, la suite continue, rien n'est compté (le serveur rend le crédit).
//  · Le compte rendu : une ligne par article, l'état (« prêt à publier », « à vérifier : N », « échec : raison »,
//    « déjà en ligne », « pas fait »).
// ════════════════════════════════════════════════════════════════════════════

export const GROUPE_MAX = 25;
export const LOT_MIN = 2, LOT_MAX = 20;
export const ETATS_GROUPE = Object.freeze(['pret', 'verifier', 'echec', 'deja', 'pasFait']);

// Les articles cochés, sans doublon, bornés ; `dejaSurEbay(article)` vrai ⇒ sauté.
export function planGroupe(articles, { dejaSurEbay = null } = {}) {
  const vus = new Set(); const a = []; const sautes = [];
  for (const x of Array.isArray(articles) ? articles : []) {
    const id = x && (x.id != null ? String(x.id) : '');
    if (!id || vus.has(id)) continue;
    vus.add(id);
    if (typeof dejaSurEbay === 'function' && dejaSurEbay(x)) { sautes.push({ id, num: x.num || '', etat: 'deja' }); continue; }
    a.push(x);
  }
  return { a: a.slice(0, GROUPE_MAX), trop: Math.max(0, a.length - GROUPE_MAX), sautes };
}

// Le déroulé. `remplir(article)` ⇒ { ok, aVerifier: [], raison } ; s'arrête sur la raison 'epuise' (plus de crédit).
export async function executerGroupe({ articles = [], remplir, dejaSurEbay = null, surLigne = null } = {}) {
  const { a, sautes, trop } = planGroupe(articles, { dejaSurEbay });
  const lignes = [...sautes];
  let stop = false;
  for (const x of a) {
    const id = String(x.id);
    if (stop) { lignes.push({ id, num: x.num || '', etat: 'pasFait', raison: 'epuise' }); continue; }
    let r;
    try { r = await remplir(x); } catch (e) { r = { ok: false, raison: (e && e.message) || 'panne' }; }
    const l = !r || r.ok !== true ? { id, num: x.num || '', etat: 'echec', raison: (r && r.raison) || 'panne' }
      : { id, num: x.num || '', etat: (r.aVerifier || []).length ? 'verifier' : 'pret', nVerifier: (r.aVerifier || []).length, brouillonId: r.brouillonId || null };
    if (l.etat === 'echec' && l.raison === 'epuise') stop = true;
    lignes.push(l);
    if (surLigne) { try { surLigne(l); } catch (_) {} }
  }
  const compte = Object.fromEntries(ETATS_GROUPE.map((k) => [k, lignes.filter((l) => l.etat === k).length]));
  return { lignes, compte, trop };
}

// UN LOT : les articles qu'il a cochés (≥ 2), leurs N°, leurs faits ; l'IA écrit le titre et la description DU LOT.
export function planLot(articles) {
  const vus = new Set(); const l = [];
  for (const x of Array.isArray(articles) ? articles : []) {
    const id = x && x.id != null ? String(x.id) : '';
    if (!id || vus.has(id)) continue; vus.add(id); l.push(x);
  }
  if (l.length < LOT_MIN) return { ok: false, raison: 'tropPeu' };
  if (l.length > LOT_MAX) return { ok: false, raison: 'tropGrand' };
  return { ok: true, articles: l, numeros: l.map((x) => x.num).filter(Boolean), faits: l.map((x) => ({ titre: x.titre || '', marque: x.marque || '', taille: x.taille || '' })) };
}
// Les faits d'un lot pour la passe (texte seulement : ce qui est ÉCRIT dans ses fiches).
export function faitsDuLot(plan) {
  if (!plan || !plan.ok) return {};
  return { titre: 'Lot de ' + plan.articles.length + ' articles', description: plan.faits.map((f, i) => (i + 1) + '. ' + [f.titre, f.marque, f.taille].filter(Boolean).join(' · ')).join('\n') };
}
