// ════════════════════════════════════════════════════════════════════════════
//  « VENDRE PARTOUT, 1 FICHE » — LA RÈGLE (17 déc. 2026, lot vendre-partout ; ext. 5.677.0 `partoutfiche`)
// ════════════════════════════════════════════════════════════════════════════
// Depuis la fiche d'UN article déjà numéroté (en ligne sur Vinted, ou « toujours chez moi ») : Leboncoin, Vestiaire et eBay
// d'un toucher. Rien n'est réinventé — chaque site part par SON chemin existant :
//   · Leboncoin, Vestiaire ⇒ la FILE PAR SITE `vrm_aussi_file` (src/enAttente/fileAussi.js), que l'extension lance quand un
//     onglet de ce site est ouvert et connecté (formulaire rempli par la page, relu avant « Publier », « fait » seulement avec
//     l'identifiant rendu par le site, jamais deux, annulée si l'article est vendu entre-temps, plancher jamais franchi) ;
//   · eBay ⇒ le BROUILLON `VRM-{N°}` (src/enAttente/sites.js `preparerEbayEnAttente`) : livraison gérée par eBay, aucune
//     étiquette achetée par VRM, jamais « livraison gratuite » (§2.8) ; la mise en ligne reste celle de ses brouillons eBay.
// La file publie une FICHE (son identifiant) : pour un article déjà en ligne, c'est une fiche « partout » rangée À PART
// (`vrm_partout_fiches`, jamais `vrm_fiches_neuves` : un article en ligne n'est pas un article « neuf », il n'entre ni dans
// « En attente », ni dans « À publier », ni dans la fiche produit comme une fiche neuve). Elle COPIE l'article, par identité :
// son N° INCHANGÉ (aucun N° neuf, rien au pool), ses photos d'origine par leurs adresses (aucune retouche), son prix, son prix
// mini, son achat, et SES choix de catégorie dans l'arbre RÉEL de chaque site (src/publier/arbres.js, `sites`).
// « Il manque » nomme EXACTEMENT le champ manquant, site par site (`etatSite`, la même règle que la fiche de l'atelier).
// Module PUR : la feuille (src/vendrePartout/VendrePartout.jsx) et scripts/audit-vendre-partout.cjs l'EXÉCUTENT.
import { etatSite, reponsesSite, ebayDepuisFiche } from '../publier/arbres.js';
import { faCle } from '../enAttente/fileAussi.js';

export const SITES_VP = Object.freeze(['leboncoin', 'vestiaire', 'ebay']);
export const CLE_VP = 'vrm_partout_fiches';
const VP_MAX = 300;
const str = (v) => String(v == null ? '' : v).trim();
const obj = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const cleDefaut = (v) => { let s = str(v).toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const euros = (v) => { const n = Number(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null; };
const https = (u) => { const s = typeof u === 'string' ? u : u && (u.url || u.full_size_url); return /^https:\/\/[^\s]{4,590}$/.test(str(s)) ? str(s) : ''; };
const ID_OK = /^vp[a-z0-9]{4,30}$/;

// ── LA FICHE « PARTOUT » D'UN ARTICLE ─────────────────────────────────────────
// `source` : { numero, titre, description, marque, taille, etat, couleur, prix, min, achat, photos, vinted: { id, compte } } ;
// `fiches` : `vrm_partout_fiches` (une fiche par N° : celle d'un N° déjà ouvert est REPRISE, ses choix de sites gardés).
// Rend { ok, fiche, nouvelle } · { ok: false, raison } — 'sans-numero' · 'sans-photo' · 'sans-prix' · 'lecture' (fiches pas lues).
export function fichePartout(source, { fiches = {}, cle = cleDefaut, maintenant = new Date().toISOString(), idDe = () => 'vp' + Date.now().toString(36) } = {}) {
  if (fiches === null) return { ok: false, raison: 'lecture' };
  const s = obj(source) || {};
  const n = cle(s.numero);
  if (!n || !/^[A-Z]{0,3}\d{1,7}$/.test(n)) return { ok: false, raison: 'sans-numero' };
  const photos = (Array.isArray(s.photos) ? s.photos : []).map(https).filter(Boolean);
  const uniques = [...new Set(photos)].slice(0, 20);
  if (!uniques.length) return { ok: false, raison: 'sans-photo' };
  const prix = euros(s.prix);
  if (prix == null) return { ok: false, raison: 'sans-prix' };
  const avant = Object.values(obj(fiches) || {}).find((f) => f && !f.retireeAt && cle(f.numero) === n) || null;
  const id = avant && ID_OK.test(str(avant.id)) ? str(avant.id) : str(idDe());
  if (!ID_OK.test(id)) return { ok: false, raison: 'id' };
  const min = euros(s.min), achat = euros(s.achat);
  const v = obj(s.vinted) || {};
  const fiche = {
    id, numero: str(s.numero), origine: 'partout', creeAt: (avant && avant.creeAt) || maintenant, majAt: maintenant,
    titre: str(s.titre).slice(0, 200), description: String(s.description == null ? '' : s.description).slice(0, 5000), marque: str(s.marque).slice(0, 60),
    taille: str(s.taille).slice(0, 40), etat: str(s.etat).slice(0, 60), ...(str(s.couleur) ? { couleurs: [str(s.couleur).slice(0, 30)] } : {}),
    prix, ...(min != null ? { min } : {}), ...(achat != null ? { buyPrice: achat } : {}),
    photosOrigine: uniques, photos: [], empreintes: [],
    source: { site: 'vinted', id: /^\d{3,20}$/.test(str(v.id)) ? str(v.id) : '', compte: str(v.compte).slice(0, 30) },
    sites: obj(avant && avant.sites) ? avant.sites : {},
  };
  return { ok: true, fiche, nouvelle: !avant };
}
// SON choix pour un site (catégorie dans l'arbre réel, champs) posé sur la fiche — rien d'autre ne change.
export function poserSite(fiche, site, part) {
  if (!obj(fiche) || !SITES_VP.includes(site)) return fiche;
  const p = obj(part) || {};
  return { ...fiche, sites: { ...(obj(fiche.sites) || {}), [site]: { categorie: obj(p.categorie), attributs: obj(p.attributs) || {} } } };
}
// La ligne `vrm_partout_fiches` après l'écriture d'une fiche (au plus VP_MAX fiches : les plus anciennes retirées d'abord).
export function avecFiche(fiches, fiche) {
  const t = { ...(obj(fiches) || {}) };
  t[fiche.id] = fiche;
  const l = Object.values(t).sort((a, b) => String(b.majAt || b.creeAt || '').localeCompare(String(a.majAt || a.creeAt || '')));
  return Object.fromEntries(l.slice(0, VP_MAX).map((f) => [f.id, f]));
}

// ── L'ÉTAT DE CHAQUE SITE ─────────────────────────────────────────────────────
// `sur` : { leboncoin, vestiaire, ebay } — l'article y est DÉJÀ (par identité : SKU, référence, lien posé ; null = pas su) ;
// `champs` : { leboncoin, ebay } — les champs de la catégorie choisie (undefined lecture · null pas lus · [champs]) ;
// `taches` : `vrm_aussi_file` (null = pas lue) ; `ebayBrouillon` : true si un brouillon `VRM-{N°}` existe déjà (null = pas su).
// Rend { [site]: { etat, manque: [{ cle, nom }], tache? } } — etat : 'deja' · 'en-file' · 'pret' · 'manque' · 'pas-su' · 'lecture'.
// (29 déc., revue) `taches` PASSÉ undefined = la file encore en lecture (« rien lu » ≠ « rien ») : Leboncoin et Vestiaire « en lecture »,
// jamais « Prête » ; absent de l'appel = aucune file (les anciens appels).
export function etatsVendre(o = {}) {
  // `ebayBrouillon` : true = un brouillon attend · false/absent = aucun · 'lecture' = en lecture · null PASSÉ = pas su (jamais « Prête »).
  const { fiche, sur = {}, champs = {}, ebayBrouillon = false, cle = cleDefaut } = o || {};
  const taches = o && 'taches' in o ? o.taches : {};
  const out = {};
  const f = obj(fiche) || {};
  for (const site of SITES_VP) {
    const ici = obj(sur) ? sur[site] : null;
    if (ici === true) { out[site] = { etat: 'deja', manque: [] }; continue; }
    if (site !== 'ebay') {
      if (taches === undefined) { out[site] = { etat: 'lecture', manque: [] }; continue; }
      if (taches === null) { out[site] = { etat: 'pas-su', manque: [{ cle: 'file', nom: '' }] }; continue; }
      const t = f.numero ? obj(taches) && taches[faCle(site, f.numero, cle)] : null;
      if (t && t.etat === 'fait') { out[site] = { etat: 'deja', manque: [], tache: t }; continue; }
      if (t && ['attente', 'en-cours', 'pas-su'].includes(t.etat)) { out[site] = { etat: 'en-file', manque: [], tache: t }; continue; }
    } else if (ebayBrouillon === true) { out[site] = { etat: 'en-file', manque: [] }; continue; }
    else if (ebayBrouillon === 'lecture') { out[site] = { etat: 'lecture', manque: [] }; continue; }
    else if (ebayBrouillon === null) { out[site] = { etat: 'pas-su', manque: [{ cle: 'file', nom: '' }] }; continue; }
    const s = obj(f.sites) ? f.sites[site] : null;
    const ch = site === 'vestiaire' ? [] : obj(champs) ? champs[site] : undefined;
    if (s && s.categorie && ch === undefined) { out[site] = { etat: 'lecture', manque: [] }; continue; }
    const e = etatSite(s, ch === undefined ? [] : ch);
    const manque = [...e.manque];
    // eBay : le SKU `VRM-{N°}` est l'identité — un N° à lettres (archive « B ») ne s'y écrit pas (§5, `preparerEbayEnAttente`).
    if (site === 'ebay' && f.numero && !/^\d{1,7}$/.test(str(f.numero))) manque.push({ cle: 'numero', nom: '' });
    out[site] = { etat: e.pasSu ? 'pas-su' : manque.length ? 'manque' : 'pret', manque };
    if (ici === null && out[site].etat === 'pret') out[site] = { etat: 'pas-su', manque: [{ cle: 'deja', nom: '' }] };   // « déjà en ligne ? » pas su ⇒ jamais prête
  }
  return out;
}

// Les sites qui PARTENT sur SON toucher : ceux qu'il a cochés ET prêts (jamais un « il manque », jamais « pas su », jamais deux).
export const sitesPartants = (etats, coches) => SITES_VP.filter((s) => (coches || []).includes(s) && etats && etats[s] && etats[s].etat === 'pret');

// Les demandes de la file (Leboncoin, Vestiaire) : SES réponses de la fiche (catégorie de l'arbre réel, champs) au libellé du site.
export function demandesVendre(fiche, sites, champsLbc) {
  const f = obj(fiche);
  if (!f || !ID_OK.test(str(f.id))) return [];
  return (sites || []).filter((s) => s === 'leboncoin' || s === 'vestiaire')
    .map((s) => ({ site: s, brouillon: f.id, numero: str(f.numero), reponses: reponsesSite(f, s, s === 'leboncoin' ? champsLbc : []), pct: 0 }));
}
// eBay : la catégorie choisie et SES caractéristiques (null = pas prête).
export const ebayVendre = (fiche, champsEbay) => ebayDepuisFiche(fiche, champsEbay);
