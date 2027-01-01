// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  PUBLIER SUR VINTED ET eBAY EN MÊME TEMPS — LES RÈGLES PURES (23 déc. 2026, lot publier-deux-sites)
//  Julien : « publier à la fois en même temps sur eBay et sur Vinted… si c'est pas bon sur Vinted, je publie quand même sur
//  eBay… attendre pour Vinted si l'extension n'est pas encore connectée » ; « voir le déroulé pour les deux : le titre, le côté
//  Vinted, le côté eBay à chaque fois ».
//  Module PUR (aucune lecture, aucun rendu, aucune langue) : l'écran est src/publier/PublierDeuxSites.jsx ; le banc
//  scripts/bancs/publier-deux-sites.cjs EXÉCUTE ces règles. Rien ici n'invente une valeur : « Appliquer aussi » ne recopie
//  que ce qui a un sens de l'autre côté, sinon il le dit (`raison`).
//  · Chaque site est INDÉPENDANT : son plan (`planSite`) ne lit jamais l'autre site.
//  · Vinted : l'extension, par la file existante (`vrm_aussi_file`) — connectée : part maintenant ; pas connectée pour une raison
//    passagère : ENREGISTRÉE, part à l'allumage (« en attente », jamais « en ligne » avant relecture).
//  · eBay : son API (brouillon `VRM-{N°}` puis mise en ligne), jamais par la file ; livraison gérée par eBay, payée par
//    l'acheteur (§2.8 : jamais gratuite, jamais d'étiquette achetée par VRM).
// ══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════
import { etatPourCategorie } from '../ebay/versEbay.js';   // (1er janv. 2027, v22-vers-ebay) un état que CETTE catégorie accepte, jamais meilleur que le vrai
import { manquesDepot, ETATS_DEPOT } from '../depot/regles.js';

export const SITES_DEUX = Object.freeze(['vinted', 'ebay']);
export const ETAPES_DEUX = Object.freeze(['photos', 'titre', 'specificites', 'prix', 'apercu']);
export const TITRE_MAX_EBAY = 80;            // la limite d'eBay (Trading API, Title) ; Vinted : sa règle est celle du dépôt
export const PHOTOS_MAX = Object.freeze({ vinted: 20, ebay: 24 });
// Les états qu'eBay propose pour des chaussures et vêtements (ConditionID) ; la catégorie dit lesquels elle accepte.
export const ETATS_EBAY = Object.freeze([{ id: '1000', cle: 'neuf' }, { id: '1500', cle: 'neufSans' }, { id: '3000', cle: 'occasion' }]);
// La livraison eBay — une constante, pas un réglage : gérée par eBay, payée par l'acheteur (§2.8, mot pour mot de Julien).
export const LIVRAISON_EBAY = Object.freeze({ gereeParEbay: true, payeeParAcheteur: true, gratuite: false, etiquetteAchetee: false });

const str = (v) => String(v == null ? '' : v).trim();
const norm = (v) => str(v).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// ── LE FORMULAIRE ────────────────────────────────────────────────────────────────────────────────────────────────────
// Le côté Vinted = la fiche elle-même (titre, catégorie, marque, taille, état, couleurs, colis, description, prix) ;
// le côté eBay = `fiche.sites.ebay` (catégorie choisie parmi celles d'eBay, attributs, + titre, prix, état eBay).
export function formDepuisFiche(fiche) {
  const f = fiche && typeof fiche === 'object' ? fiche : {};
  const e = (f.sites && f.sites.ebay) || {};
  const coul = Array.isArray(f.couleurs) ? f.couleurs : f.couleur ? [f.couleur] : [];
  const prix = f.prix == null || f.prix === '' ? '' : String(f.prix).replace('.', ',');
  return {
    vinted: { titre: str(f.titre), categorie: str(f.categorie), catalogId: str(f.catalogId), marque: str(f.marque), taille: str(f.taille), etat: str(f.etat),
      couleur: str(coul[0]), colis: str(f.colis), description: String(f.description == null ? '' : f.description), prix },
    ebay: { titre: str(e.titre), prix: e.prix == null ? '' : String(e.prix).replace('.', ','), etat: str(e.etat),
      categorie: e.categorie && /^\d{1,9}$/.test(str(e.categorie.id)) ? { id: str(e.categorie.id), nom: str((e.categorie.noms || [])[(e.categorie.noms || []).length - 1] || e.categorie.nom), ...(str(e.categorie.chemin) ? { chemin: str(e.categorie.chemin) } : {}), ...(e.categorie.aVerifier ? { aVerifier: true } : {}) } : null,
      aspects: e.attributs && typeof e.attributs === 'object' ? { ...e.attributs } : {} },
  };
}
// Ce que le formulaire écrit sur la fiche (`modifierArticleEnAttente`) : jamais un prix d'achat, jamais un champ d'un autre site.
export function ficheDepuisForm(F, ficheAvant = {}) {
  const v = (F && F.vinted) || {}, e = (F && F.ebay) || {};
  const prixN = (p) => { const t = str(p).replace(/\s|€/g, '').replace(',', '.'); return /^\d{1,5}(\.\d{1,2})?$/.test(t) && Number(t) > 0 ? Number(t) : null; };
  const sitesAvant = (ficheAvant && ficheAvant.sites && typeof ficheAvant.sites === 'object') ? ficheAvant.sites : {};
  const out = { titre: str(v.titre), categorie: str(v.categorie), marque: str(v.marque), taille: str(v.taille), etat: str(v.etat), couleurs: str(v.couleur) ? [str(v.couleur)] : [],
    colis: str(v.colis), description: String(v.description == null ? '' : v.description) };
  if (str(v.catalogId)) out.catalogId = str(v.catalogId);
  const pv = prixN(v.prix); if (pv != null) out.prix = pv;
  out.sites = { ...sitesAvant, ebay: { ...(sitesAvant.ebay || {}), titre: str(e.titre), prix: prixN(e.prix), etat: str(e.etat),
    categorie: e.categorie && e.categorie.id ? { id: str(e.categorie.id), noms: [str(e.categorie.nom) || str(e.categorie.id)], ...(str(e.categorie.chemin) ? { chemin: str(e.categorie.chemin) } : {}), ...(e.categorie.aVerifier ? { aVerifier: true } : {}) } : null, attributs: { ...(e.aspects || {}) } } };
  return out;
}

// ── « APPLIQUER AUSSI À eBAY / À VINTED », CHAMP PAR CHAMP ────────────────────────────────────────────────────────────
// Rend { F (le formulaire après), ok, raison } — `raison` dit pourquoi rien n'a été recopié ('vide' · 'sansEquivalent' ·
// 'pasDansCategorie' · 'tronque' quand le titre a été coupé à 80 au dernier mot).
export function etatEbayDeVinted(etatVinted) {
  const e = norm(etatVinted);
  if (!e) return '';
  if (/neuf avec/.test(e)) return '1000';
  if (/neuf sans/.test(e)) return '1500';
  if (/(tres bon|bon etat|satisfaisant)/.test(e)) return '3000';
  return '';
}
// eBay → Vinted : « Occasion » couvre trois états Vinted : rien n'est choisi à sa place.
export function etatVintedDeEbay(id) { return id === '1000' ? ETATS_DEPOT[0] : id === '1500' ? ETATS_DEPOT[1] : ''; }
export function titrePourEbay(t) {
  const s = str(t).replace(/\s+/g, ' ');
  if (s.length <= TITRE_MAX_EBAY) return { titre: s, tronque: false };
  const coupe = s.slice(0, TITRE_MAX_EBAY + 1);
  const i = coupe.lastIndexOf(' ');
  // (1er janv. 2027) … coupé à la dernière virgule quand il en reste assez : « …, portée deux » (sans « fois ») disait autre chose.
  const v = coupe.slice(0, TITRE_MAX_EBAY).lastIndexOf(',');
  if (v >= 50) return { titre: s.slice(0, v).trim(), tronque: true };
  return { titre: (i > 40 ? coupe.slice(0, i) : s.slice(0, TITRE_MAX_EBAY)).trim(), tronque: true };
}
// Les champs du côté Vinted qui ont un attribut eBay de même sens (par le NOM de l'attribut d'eBay, jamais deviné).
const ASPECTS_DE = { marque: ['marque', 'brand'], taille: ['pointure eu', 'taille', 'pointure', 'size', 'us shoe size'], couleur: ['couleur', 'colour', 'color'] };
export function aspectDe(champ, champsEbay) {
  const l = Array.isArray(champsEbay) ? champsEbay : [];
  for (const nom of ASPECTS_DE[champ] || []) { const c = l.find((x) => x && norm(x.nom) === nom); if (c) return c; }
  return null;
}
export const CHAMPS_APPLIQUER = Object.freeze(['titre', 'prix', 'etat', 'marque', 'taille', 'couleur']);
export function appliquerAussi(F, champ, vers, { champsEbay = null, conditions = null } = {}) {
  const G = { vinted: { ...(F && F.vinted) }, ebay: { ...(F && F.ebay), aspects: { ...((F && F.ebay && F.ebay.aspects) || {}) } } };
  const de = vers === 'ebay' ? 'vinted' : 'ebay';
  if (!SITES_DEUX.includes(vers) || !CHAMPS_APPLIQUER.includes(champ)) return { F: G, ok: false, raison: 'sansEquivalent' };
  if (champ === 'titre' || champ === 'prix') {
    const v = str(G[de][champ]); if (!v) return { F: G, ok: false, raison: 'vide' };
    if (champ === 'titre' && vers === 'ebay') { const t = titrePourEbay(v); G.ebay.titre = t.titre; return { F: G, ok: true, raison: t.tronque ? 'tronque' : '' }; }
    G[vers][champ] = v; return { F: G, ok: true, raison: '' };
  }
  if (champ === 'etat') {
    if (vers === 'ebay') {
      const id = (etatPourCategorie(G.vinted.etat, conditions) || {}).id || ''; if (!id) return { F: G, ok: false, raison: str(G.vinted.etat) ? 'sansEquivalent' : 'vide' };
      G.ebay.etat = id; return { F: G, ok: true, raison: '' };
    }
    const e = etatVintedDeEbay(G.ebay.etat); if (!e) return { F: G, ok: false, raison: str(G.ebay.etat) ? 'sansEquivalent' : 'vide' };
    G.vinted.etat = e; return { F: G, ok: true, raison: '' };
  }
  // marque · taille · couleur : un attribut d'eBay de même nom, dans SA liste si la liste est fermée.
  const c = aspectDe(champ, champsEbay);
  if (!c) return { F: G, ok: false, raison: champsEbay ? 'pasDansCategorie' : 'sansEquivalent' };
  if (vers === 'ebay') {
    const v = str(G.vinted[champ]); if (!v) return { F: G, ok: false, raison: 'vide' };
    const liste = c.valeurs || [];
    const trouve = liste.find((x) => norm(x) === norm(v));
    if (!trouve && c.mode === 'SELECTION_ONLY') return { F: G, ok: false, raison: 'pasDansCategorie' };
    G.ebay.aspects[c.nom] = trouve || v.slice(0, 65); return { F: G, ok: true, raison: '' };
  }
  const v = str(G.ebay.aspects[c.nom]); if (!v) return { F: G, ok: false, raison: 'vide' };
  G.vinted[champ] = v; return { F: G, ok: true, raison: '' };
}

// ── CE QUI MANQUE À UN SITE, NOMMÉ, AVANT TOUT ENVOI ──────────────────────────────────────────────────────────────────
// Rend [{ champ, etape }] — un champ nommé, et l'étape où il se remplit. eBay : « pas su » (attributs pas encore lus) n'est
// jamais « prêt » : 'champs' manque.
const ETAPE_DE = { photos: 'photos', titre: 'titre', description: 'titre', prix: 'prix' };
export function manquesSite(site, F, { nPhotos = 0, champsEbay, etatsEbay = null, grille = null } = {}) {
  if (site === 'vinted') {
    const v = (F && F.vinted) || {};
    const m = manquesDepot({ ...v, couleurs: str(v.couleur) ? [str(v.couleur)] : [], prix: str(v.prix).replace(',', '.') }, nPhotos, 'publier', grille);
    return m.manque.map((k) => ({ champ: k, etape: ETAPE_DE[k] || 'specificites' }));
  }
  if (site !== 'ebay') return [];
  const e = (F && F.ebay) || {};
  const out = [];
  if (!(Number(nPhotos) > 0)) out.push({ champ: 'photos', etape: 'photos' });
  const t = str(e.titre);
  if (!t) out.push({ champ: 'titre', etape: 'titre' });
  else if (t.length > TITRE_MAX_EBAY) out.push({ champ: 'titreLong', etape: 'titre' });
  if (!e.categorie || !/^\d{1,9}$/.test(str(e.categorie.id))) out.push({ champ: 'categorieEbay', etape: 'specificites' });
  // (1er janv. 2027) Les états de SA catégorie quand eBay les a donnés (elles n'ont pas toutes les mêmes) ; sinon les trois généraux.
  if (!(Array.isArray(etatsEbay) && etatsEbay.length ? etatsEbay : ETATS_EBAY).some((x) => str(x.id) === str(e.etat))) out.push({ champ: 'etatEbay', etape: 'specificites' });
  if (e.categorie && e.categorie.id) {
    if (champsEbay === null || champsEbay === undefined) out.push({ champ: 'champs', etape: 'specificites' });
    else for (const c of champsEbay) if (c && c.requis && !str((e.aspects || {})[c.nom])) out.push({ champ: 'aspect', nom: c.nom, etape: 'specificites' });
  }
  const p = str(e.prix).replace(/\s|€/g, '').replace(',', '.');
  if (!(/^\d{1,5}(\.\d{1,2})?$/.test(p) && Number(p) > 0)) out.push({ champ: 'prix', etape: 'prix' });
  return out;
}

// ── LE PLAN D'ENVOI D'UN SITE — INDÉPENDANT DE L'AUTRE ────────────────────────────────────────────────────────────────
// `x` = { choisi, ouvert (la plateforme ouverte à CE compte : eBay « Bientôt » pour un client), verrou ('' · 'offre' · 'compte'),
//         verdict (la porte `agirMaintenant`), plusTard (le verdict permet « enregistrer pour plus tard »), manque ([…]), deja }.
// Rend { quoi, ...} :
//   'non'      pas choisi ;            'ferme'    eBay « Bientôt » pour ce compte (rien ne part, aucun bouton) ;
//   'verrou'   hors de SON offre ;     'bloque'   un champ exigé manque (nommé : `manque`) — rien ne part pour CE site ;
//   'deja'     une annonce de CET article est déjà en ligne ou en route sur ce site (jamais une seconde) ;
//   'porte'    la porte refuse pour une raison durable (dite) ;
//   'file'     Vinted, extension pas connectée : enregistrée, part à l'allumage ;
//   'maintenant' part tout de suite.
export function planSite(site, x = {}) {
  const v = x || {};
  if (!SITES_DEUX.includes(site) || !v.choisi) return { quoi: 'non' };
  if (v.ouvert === false) return { quoi: 'ferme' };
  if (v.verrou) return { quoi: 'verrou', verrou: v.verrou };
  if (v.deja) return { quoi: 'deja' };
  if (Array.isArray(v.manque) && v.manque.length) return { quoi: 'bloque', manque: v.manque };
  const ok = !!(v.verdict && v.verdict.ok);
  if (ok) return { quoi: 'maintenant' };
  if (site === 'vinted' && v.plusTard) return { quoi: 'file', raison: str(v.verdict && v.verdict.raison) };
  return { quoi: 'porte', raison: str(v.verdict && v.verdict.raison) };
}
export const PART = Object.freeze(['maintenant', 'file']);
// Le bouton plein : « Publier sur 2 sites » · « Publier sur Vinted » · « Publier sur eBay » · « Enregistrer pour plus tard ».
export function libelleDeux(plans) {
  const partent = SITES_DEUX.filter((s) => plans && plans[s] && PART.includes(plans[s].quoi));
  if (!partent.length) return { cle: 'rien', sites: [] };
  if (partent.every((s) => plans[s].quoi === 'file')) return { cle: 'plusTard', sites: partent };
  return { cle: partent.length === 2 ? 'deux' : partent[0], sites: partent };
}

// ── L'ÉTAT D'UN CÔTÉ APRÈS L'ENVOI, D'UN MOT ─────────────────────────────────────────────────────────────────────────
// À partir de l'état du suivi (src/atelier/publier.js `etatSite`) : 'enligne' (RELUE) · 'cours' · 'file' · 'refus' (motif +
// geste) · 'geste' (un toucher à lui : frais, vérifier, champ) · 'attente'.
export function motCote(plan, etat) {
  if (plan && plan.quoi && !PART.includes(plan.quoi) && plan.quoi !== 'deja') return plan.quoi === 'non' ? 'non' : plan.quoi === 'bloque' ? 'geste' : 'refus';
  const e = etat || {};
  if (e.etat === 'enligne') return 'enligne';
  if (e.etat === 'cours') return 'cours';
  if (e.etat === 'file') return 'file';
  if (e.etat === 'arret') return 'refus';
  if (e.etat === 'geste') return e.geste === 'ebay' && e.code === 'refus' ? 'refus' : 'geste';
  return 'attente';
}

// ── UN SEUL ENVOI PAR SITE (double clic, retour, réseau coupé) ────────────────────────────────────────────────────────
// La garde synchrone de l'écran : `prendre(site)` rend vrai une seule fois tant que l'envoi n'est pas fini. Les chemins
// derrière sont eux-mêmes idempotents (la file refuse une seconde tâche active pour ce site et ce N° ; le brouillon eBay est
// unique par N° ; sa mise en ligne garde son UUID d'envoi et relit avant de renvoyer).
export function gardeEnvoi() {
  const en = new Set();
  return { prendre: (k) => { if (en.has(k)) return false; en.add(k); return true; }, rendre: (k) => { en.delete(k); }, tient: (k) => en.has(k) };
}
