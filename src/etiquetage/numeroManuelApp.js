// ── LE N° MODIFIÉ AU TOUCHER (24 déc. 2026, lot etiquetage-depart) ───────────────────────────────────────────────────
// Julien : « il faut un emplacement dédié pour chaque article, même s'il n'y a pas de numéro ; on peut à chaque fois le
// modifier à la main en cliquant dessus ». La règle : src/etiquetage/modeles.js `numeroManuel` (pure, exécutée par l'audit).
// Ici les lectures et l'écriture, comme le lien « relier » de Paramètres (ReglagesPanneaux.jsx) :
//   · la porte de l'offre d'abord (`numerosVrm`, 19,99 € et 24,99 € ; plan `null` = tout) : fermée ⇒ RIEN, l'écran propose l'offre ;
//   · la numérotation relue (`numerotationPermise`), aucune écriture de N° en vol, les N° servis relus (`numerosServisLus`) — pas su ⇒ rien ;
//   · un N° porté par un AUTRE article ⇒ refusé (deux articles sous un N°) ; un N° déjà servi ⇒ refusé (jamais redonné) ; la lettre
//     de l'archive ⇒ refusée ;
//   · l'écriture : la fiche de CETTE annonce Vinted (par son identifiant), `manuelAt`, `auto: false` ; le N° tapé entre au pool
//     (append-only) ; l'ancien N° reste au pool (brûlé, jamais redonné). Le journal des N° le note (`noterJournalNumeros`).
// (24 déc., etiquetage-design) Un article SANS annonce Vinted (Leboncoin, eBay — `SITES_NUMEROTES_ICI`) : son N° s'écrit sur SON
// identité, comme la numérotation des sites (src/articles/numerosSites.js) : `vrm_lbc_liens[id] = N°`, `vrm_ebay_liens[id] =
// { numero, propre: true }` (un lien vers une fiche Vinted ⇒ c'est la fiche qui porte le N°) et `vrm_articles_sites`. eBay : la
// marque `sku` du lien est retirée, le SKU « VRM-{N°} » suit par le chemin de toujours (App.jsx `poserSkuEbayNumerotees`, une fois,
// la route de SON clic « Relier ») — sinon eBay garderait l'ancien N°. Vestiaire : « depuis sa fiche » (rien écrit).
import { load, save, prefixeNumeros, cleNum, entreePool, triPool, noterJournalNumeros, numerotationPermise, CLES_ECRITURE_NUMEROS, _saveTimers, numerosServisLus, archiveNumeros, emettreClesRelues } from '../App.jsx';
import { numeroManuel, lireModele, CLE_MODELE } from './modeles.js';
import { cleSite } from '../articles/modele.js';
import { SITES_NUMEROTES_ICI, CLE_LIENS_SITE } from '../articles/numerosSites.js';
import { numerosVrmPermis } from '../abonnement/numerosOffre.js';
import { reglePlanCourante } from '../abonnement/planVentes.js';

export const offreNumerosOuverte = () => { try { return numerosVrmPermis((reglePlanCourante() || {}).plan); } catch (_) { return false; } };

// L'identifiant de l'annonce VINTED d'un article (src/articles/modele.js : `annonces[].site`, `.id`) ; '' si aucune.
export function annonceVintedDe(a) {
  const l = Array.isArray(a && a.annonces) ? a.annonces : [];
  const v = l.find((x) => x && x.site === 'vinted' && /^\d{1,15}$/.test(String(x.id || '')));
  return v ? String(v.id) : '';
}

// L'annonce d'un AUTRE site qui porte le N° de cet article (Leboncoin, eBay), quand il n'a pas d'annonce Vinted ; null sinon.
export function annonceSiteDe(a) {
  const l = Array.isArray(a && a.annonces) ? a.annonces : [];
  const v = l.find((x) => x && SITES_NUMEROTES_ICI.includes(x.site) && /^[\w-]{1,40}$/.test(String(x.id || '')));
  return v ? { site: v.site, id: String(v.id) } : null;
}

// Le clavier du champ : des chiffres tant que SON modèle et le N° de l'article n'ont pas de lettre ; sinon le clavier à lettres.
export function clavierNumeroManuel(a) {
  try {
    if (/[A-Za-z]/.test(String((a && a.numero) || ''))) return 'text';
    const m = lireModele(load(CLE_MODELE, null), prefixeNumeros());
    return m && !['simple', 'zeros3', 'zeros4'].includes(m.id) ? 'text' : (prefixeNumeros() ? 'text' : 'numeric');
  } catch (_) { return 'text'; }
}

const sansSku = (o) => { const c = { ...o }; delete c.sku; return c; };
// Le N° d'un article sans annonce Vinted, sur SON identité Leboncoin / eBay.
async function poserNumeroSite(a, saisie, s) {
  if (!numerotationPermise() || CLES_ECRITURE_NUMEROS.some((k) => _saveTimers[k])) return { ok: false, refus: 'pasSu' };
  const kl = CLE_LIENS_SITE[s.site];
  const liens = load(kl, {}) || {};
  const deja = liens[s.id];
  if (deja && typeof deja === 'object' && deja.pairId) return { ok: false, refus: 'site' };   // reliée à une fiche Vinted : sa fiche porte le N°
  const servisLus = await numerosServisLus();
  if (!servisLus) return { ok: false, refus: 'pasSu' };
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const actuel = String(a.numero || '');
  const porteurs = (k) => (Object.keys(fiches).find((x) => fiches[x] && cleNum(fiches[x].numero) === k)
    || Object.keys(liens).find((x) => x !== s.id && cleNum(typeof liens[x] === 'object' && liens[x] ? liens[x].numero : liens[x]) === k) || '');
  const d = numeroManuel({ saisie, actuel, servis: servisLus.cles, porteurs, archive: archiveNumeros() || 'B' });
  if (!d.ok) return d;
  const at = new Date().toISOString();
  // Le pool d'abord (append-only) : le N° tapé entre, l'ancien y reste (brûlé, jamais redonné).
  const pool = (load('vinted_used_numeros', []) || []).slice();
  const ep = entreePool(d.numero);
  if (ep != null && !pool.map(cleNum).includes(cleNum(ep))) { pool.push(ep); save('vinted_used_numeros', pool.sort(triPool)); }
  const apresLien = s.site === 'leboncoin' ? d.numero
    : { ...(deja && typeof deja === 'object' ? sansSku(deja) : {}), numero: d.numero, propre: true, at, manuelAt: at, ...(actuel ? { numeroRendu: { de: actuel, at } } : {}) };
  save(kl, { ...liens, [s.id]: apresLien });
  const faits = load('vrm_articles_sites', {}) || {};
  const kf = cleSite(s.site, s.id), av = faits[kf] && typeof faits[kf] === 'object' ? faits[kf] : {};
  save('vrm_articles_sites', { ...faits, [kf]: { ...av, numero: { valeur: d.numero, at, auto: false, ecrit: null, manuel: true } } });
  try { emettreClesRelues(['vinted_used_numeros', kl, 'vrm_articles_sites']); } catch (_) {}
  return { ok: true, numero: d.numero };
}

// Rend { ok, numero } ou { ok: false, refus }.
export async function poserNumeroManuel(a, saisie) {
  if (!offreNumerosOuverte()) return { ok: false, refus: 'offre' };
  const id = annonceVintedDe(a);
  if (!id) { const s = annonceSiteDe(a); return s ? poserNumeroSite(a, saisie, s) : { ok: false, refus: 'site' }; }
  if (!numerotationPermise() || CLES_ECRITURE_NUMEROS.some((k) => _saveTimers[k])) return { ok: false, refus: 'pasSu' };
  const servisLus = await numerosServisLus();
  if (!servisLus) return { ok: false, refus: 'pasSu' };
  const fiches = load('vinted_annonce_numeros', {}) || {};
  const f = fiches[id] || {};
  const porteurs = (k) => Object.keys(fiches).find((x) => x !== id && fiches[x] && cleNum(fiches[x].numero) === k) || '';
  const d = numeroManuel({ saisie, actuel: f.numero || '', servis: servisLus.cles, porteurs, archive: archiveNumeros() || 'B' });
  if (!d.ok) return d;
  const at = new Date().toISOString();
  const apres = { ...fiches, [id]: { ...f, numero: d.numero, auto: false, manuelAt: at, ...(f.numero ? { numeroRendu: { de: String(f.numero), at } } : {}) } };
  noterJournalNumeros(fiches, apres);
  save('vinted_annonce_numeros', apres);
  const pool = (load('vinted_used_numeros', []) || []).slice();
  const ep = entreePool(d.numero);
  if (ep != null && !pool.map(cleNum).includes(cleNum(ep))) { pool.push(ep); save('vinted_used_numeros', pool.sort(triPool)); }
  try { emettreClesRelues(['vinted_annonce_numeros', 'vinted_used_numeros']); } catch (_) {}
  return { ok: true, numero: d.numero };
}
