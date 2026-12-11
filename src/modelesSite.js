// ════════════════════════════════════════════════════════════════════════════
//  MODÈLES DE DESCRIPTION PAR SITE (9 déc. 2026, lot modeles-fiche-photo — Julien : « Vas-y fais tout »)
// ════════════════════════════════════════════════════════════════════════════
// Il range ses modèles (src/modelesDescription.js, clé synchronisée `vrm_modeles_desc`) ; chacun peut être LE modèle par
// défaut d'un ou plusieurs sites (`defautPour`). À la création d'une fiche sur un site, la description VIDE reçoit le
// modèle de ce site, rempli avec ce que l'ARTICLE sait déjà :
//   {marque} {modèle} {taille} {état} {défauts} {couleur} {type} {titre} {N°} (et les noms sans accent, {numero}, {prix}…).
// ⚠️ Rien n'est inventé : un champ que l'article ne connaît pas RESTE ÉCRIT tel quel (« {défauts} ») et il est nommé
// (`manques`) pour qu'il le complète avant d'envoyer ; un nom qu'aucune règle ne connaît reste aussi (`inconnues`).
// Un texte qu'il a écrit n'est JAMAIS remplacé (seulement une description vide, ou SON toucher).
// Ordre (le plus précis gagne) : modèle de CE modèle (marque + modèle) > modèle de CETTE marque > défaut du SITE >
// défaut général (la portée de src/depot/regles.js, inchangée).
// Module PUR : exécuté par scripts/audit-modeles-fiche-photo.cjs.
import { SITES_MODELE, lireModeles } from './modelesDescription.js';
import { choisirModele, pointureEu, couleursDe } from './depot/regles.js';

export { SITES_MODELE };
export const NOM_SITE_MODELE = Object.freeze({ vinted: 'Vinted', ebay: 'eBay', leboncoin: 'Leboncoin', vestiaire: 'Vestiaire Collective' });
// Les champs proposés dans l'éditeur (dans cet ordre).
export const VARIABLES_ARTICLE = Object.freeze(['marque', 'modèle', 'taille', 'état', 'défauts', 'couleur', 'type', 'titre', 'N°']);

const str = (v) => String(v == null ? '' : v).trim();
// Un nom de champ tel qu'il l'a écrit ⇒ le champ (casse, accents et blancs mis à part).
const plat = (s) => str(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, '_');
const ALIAS = {
  marque: 'marque', modele: 'modele', taille: 'taille', pointure: 'taille', pointure_eu: 'pointure_eu', etat: 'etat',
  defauts: 'defauts', defaut: 'defauts', couleur: 'couleur', couleurs: 'couleurs', type: 'type', categorie: 'type',
  titre: 'titre', 'n°': 'N°', no: 'N°', numero: 'numero', prix: 'prix', colis: 'colis',
};
export const champDe = (nom) => { const k = plat(nom); return k === 'n°' || k === 'n' ? 'N°' : (ALIAS[k] || ''); };

const prixDe = (p) => { const n = Number(String(p == null ? '' : (typeof p === 'object' ? p.amount : p)).replace(',', '.')); return Number.isFinite(n) && n > 0 && n < 100000 ? Math.round(n * 100) / 100 : null; };
const COLIS = { petit: 'petit', moyen: 'moyen', grand: 'grand' };

// Ce que l'ARTICLE sait (fiche VRM, fiche en attente, brouillon) — rien d'autre. Un champ vide = pas su.
export function valeursArticle(a) {
  const f = a && typeof a === 'object' ? a : {};
  const c = couleursDe(f);
  const d = Array.isArray(f.defauts) ? f.defauts.map(str).filter(Boolean).join(', ') : str(f.defauts);
  const prix = prixDe(f.prix);
  const n = str(f.numero);
  return {
    marque: str(f.marque), modele: str(f.modele), taille: str(f.taille), pointure_eu: pointureEu(f.taille), etat: str(f.etat),
    defauts: d, couleur: c[0] || '', couleurs: c.join(' et '), type: str(f.type || f.categorie), titre: str(f.titre),
    'N°': n ? `N°${n}` : '', numero: n, prix: prix == null ? '' : String(prix).replace('.', ','), colis: COLIS[str(f.colis)] || '',
  };
}

// Le texte rempli. Rend { texte, manques, inconnues } : un champ connu SANS valeur reste écrit « {defauts} » et est dans
// `manques` ; un nom inconnu reste tel qu'il l'a écrit et est dans `inconnues`.
const RE = /\{\s*([^{}\n]{1,24}?)\s*\}/g;
export function remplirArticle(texte, article) {
  const val = valeursArticle(article);
  const manques = [], inconnues = [];
  const out = String(texte == null ? '' : texte).replace(RE, (tout, nom) => {
    const k = champDe(nom);
    if (!k) { if (!inconnues.includes(nom)) inconnues.push(nom); return tout; }
    // Pas su : le champ RESTE écrit, sous son nom sans accent (« {défauts} » ⇒ « {defauts} ») — la forme que la garde du
    // dépôt (src/depot/regles.js `variablesRestantes`, recopiée dans l'extension) reconnaît : rien ne part avec un trou.
    if (!val[k]) { if (!manques.includes(k)) manques.push(k); return '{' + k + '}'; }
    return val[k];
  });
  return { texte: out, manques, inconnues };
}

// LE modèle par défaut d'un site (un seul ; deux par erreur ⇒ le plus récemment modifié).
export function modeleDuSite(modeles, site) {
  if (!SITES_MODELE.includes(site)) return null;
  const l = lireModeles(modeles).filter((m) => Array.isArray(m.defautPour) && m.defautPour.includes(site));
  l.sort((a, b) => String(b.majAt || '').localeCompare(String(a.majAt || '')));
  return l[0] || null;
}

// Il fait de `id` le modèle par défaut de `site` (oui) ou le retire (non). Un site n'a qu'un défaut : les autres le perdent.
export function poserDefautSite(modeles, id, site, oui = true) {
  if (!SITES_MODELE.includes(site)) return lireModeles(modeles);
  return lireModeles(modeles).map((m) => {
    const l = (m.defautPour || []).filter((x) => x !== site);
    if (m.id === String(id) && oui) l.push(site);
    const defautPour = SITES_MODELE.filter((x) => l.includes(x));
    const n = { ...m }; delete n.defautPour;
    return defautPour.length ? { ...n, defautPour } : n;
  });
}

// La description proposée pour CET article sur CE site, ou null (aucun modèle ne le concerne).
// Rend { texte, manques, inconnues, modeleId, portee: 'modele' | 'marque' | 'site' | 'defaut', site }.
export function descriptionPourSite(modeles, article, site) {
  const l = lireModeles(modeles);
  const ch = choisirModele(l, article || {});
  const duSite = modeleDuSite(l, site);
  let m = null, portee = '';
  if (ch.modele && (ch.portee === 'modele' || ch.portee === 'marque')) { m = ch.modele; portee = ch.portee; }
  else if (duSite) { m = duSite; portee = 'site'; }
  else if (ch.modele) { m = ch.modele; portee = ch.portee; }
  if (!m) return null;
  return { ...remplirArticle(m.texte, article), modeleId: String(m.id), portee, site: SITES_MODELE.includes(site) ? site : '' };
}

// À la création : la description qu'on POSE seule — seulement si elle est vide. Sinon null (son texte ne bouge pas).
export function descriptionACreation(modeles, article, site, descriptionActuelle) {
  if (str(descriptionActuelle)) return null;
  return descriptionPourSite(modeles, article, site);
}
