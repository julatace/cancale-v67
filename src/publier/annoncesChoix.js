// ═══════════════════════════════════════════════════════════════════════════
// « UNE ANNONCE DÉJÀ EN LIGNE » — LE CHOIX (20 déc., lot autre-site)
// ═══════════════════════════════════════════════════════════════════════════
// Julien (20 déc., à l'ordinateur) : Nouveau → Publier → « Une annonce déjà en ligne » ne proposait RIEN, et « Nike » dans la
// recherche non plus. La liste ne venait que des fiches N° (`vinted_annonce_numeros`) en ligne sur Vinted (`useEbayPaires`) :
// ses annonces sans fiche, et toutes celles de Leboncoin et de Vestiaire, n'y étaient jamais.
// Ici : les annonces EN LIGNE de chaque site, telles que l'écran Annonces les lit (`lireAnnoncesEgalite`, forme unique de
// src/articles/sources.js), UNE rangée par article. Le même article sur deux sites n'est regroupé que par IDENTITÉ (§5) :
// l'annonce Vinted (son id, ou le lien `vintedId` posé par l'app) puis le N° lu sur l'annonce — jamais le titre, jamais la
// ressemblance. Module PUR (le banc l'exécute).
// ═══════════════════════════════════════════════════════════════════════════
const str = (v) => (v == null ? '' : String(v).trim());
const arr = (a) => (Array.isArray(a) ? a : []);
// La clé d'un N° (§5 « Numéros à lettres » : « 007 » = « 7 », « B007 » = « B7 ») — la même règle que cleNum (src/ebay/skuLot.js).
const cleDefaut = (v) => { let s = str(v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
export const SITES_CHOIX = ['vinted', 'leboncoin', 'vestiaire', 'ebay'];
// « En ligne » = la règle de l'écran Annonces (en ligne, ou à confirmer : lue il y a plus de 24 h, jamais « vendue »).
const EN_LIGNE = new Set(['enligne', 'aconfirmer']);
const ORDRE_SITE = { vinted: 0, leboncoin: 1, vestiaire: 2, ebay: 3 };

// La date de mise en ligne en millisecondes : un nombre (secondes ou millisecondes) ou une date ISO ; pas su ⇒ null.
export function depuisMs(v) {
  if (typeof v === 'number' && Number.isFinite(v) && v > 0) return v < 1e12 ? v * 1000 : v;
  if (typeof v === 'string' && v.trim()) { if (/^\d+$/.test(v.trim())) return depuisMs(Number(v.trim())); const t = Date.parse(v); return Number.isFinite(t) ? t : null; }
  return null;
}
// Le prix en nombre : 45, "45.0", { amount: "45.0" } ; pas su ⇒ null (jamais 0).
export function prixNombre(p) {
  const v = p && typeof p === 'object' ? (p.amount != null ? p.amount : p.valeur != null ? p.valeur : p.value) : p;
  const n = Number(String(v == null ? '' : v).replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : null;
}
const sansAccent = (s) => str(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

// `annonces` : la forme de src/articles/sources.js ({ site, id, titre, marque, taille, prix, photo, photos?, depuis, etat, numero,
// vintedId, compte }). Rend [{ cle, sites, annonces, vinted, site, id, titre, marque, taille, prix, photo, photos, numero, depuis }],
// la mise en ligne la plus récente d'abord (une date pas sue en dernier).
export function annoncesAProposer(annonces, { cle = cleDefaut } = {}) {
  const enLigne = arr(annonces).filter((a) => a && str(a.id) && SITES_CHOIX.includes(a.site) && EN_LIGNE.has(str(a.etat)));
  const groupes = new Map(), parNum = new Map();
  const nouveau = (k) => { const g = { cle: k, annonces: [] }; groupes.set(k, g); return g; };
  // Vinted d'abord : chaque annonce est SON article (son id) ; son N° (lu sur sa fiche) sert d'identité aux autres sites.
  for (const a of enLigne.filter((x) => x.site === 'vinted')) {
    const k = 'v:' + str(a.id);
    const g = groupes.get(k) || nouveau(k); g.annonces.push(a);
    const n = cle(a.numero); if (n && !parNum.has(n)) parNum.set(n, k);
  }
  for (const a of enLigne.filter((x) => x.site !== 'vinted')) {
    const v = str(a.vintedId), n = cle(a.numero);
    let k = v && groupes.has('v:' + v) ? 'v:' + v : (n && parNum.has(n) ? parNum.get(n) : '');
    if (!k) { k = n ? 'n:' + n : a.site + ':' + str(a.id); if (n) parNum.set(n, k); }
    (groupes.get(k) || nouveau(k)).annonces.push(a);
  }
  const out = [];
  for (const g of groupes.values()) {
    const l = [...g.annonces].sort((a, b) => ORDRE_SITE[a.site] - ORDRE_SITE[b.site]);
    const p = l[0];
    const dates = l.map((x) => depuisMs(x.depuis)).filter((x) => x != null);
    const photos = [...new Set(l.flatMap((x) => [...arr(x.photos), x.photo]).map(str).filter(Boolean))];
    out.push({ cle: g.cle, annonces: l, sites: [...new Set(l.map((x) => x.site))], vinted: l.find((x) => x.site === 'vinted') || null,
      site: p.site, id: str(p.id), compte: str(p.compte), titre: str(l.map((x) => x.titre).find(str)), marque: str(l.map((x) => x.marque).find(str)), taille: str(l.map((x) => x.taille).find(str)),
      prix: prixNombre(p.prix) != null ? prixNombre(p.prix) : (l.map((x) => prixNombre(x.prix)).find((x) => x != null) ?? null),
      photo: photos[0] || null, photos, numero: str(l.map((x) => x.numero).find(str)), depuis: dates.length ? Math.max(...dates) : null });
  }
  return out.sort((a, b) => (b.depuis ?? -Infinity) - (a.depuis ?? -Infinity) || (ORDRE_SITE[a.site] - ORDRE_SITE[b.site]) || (a.cle < b.cle ? -1 : 1));
}

// La recherche : chaque mot tapé doit se trouver dans le titre, la marque, la taille ou le N° (majuscules et accents ignorés).
// « 156 », « N°156 », « n156 » : le N° exact d'abord, s'il existe.
export function chercherAnnonces(liste, q, cle = cleDefaut) {
  const l = arr(liste);
  const t = sansAccent(q);
  if (!t) return l;
  const k = cle(t.replace(/^n[°o]?\s*/i, ''));
  if (k && /^[a-z]{0,3}\d+$/i.test(k)) { const exact = l.filter((x) => x.numero && cle(x.numero) === k); if (exact.length) return exact; }
  const mots = t.split(/\s+/).filter(Boolean);
  return l.filter((x) => { const foin = sansAccent([x.titre, x.marque, x.taille, x.numero, x.numero ? 'n°' + x.numero : ''].join(' ')); return mots.every((m) => foin.includes(m)); });
}

// Les sites qu'il vend (`vendus`) dont les annonces n'ont pas pu être lues (`manque` de la lecture) : chacun sera DIT, avec
// son geste (ouvrir le site dans un onglet). Un site qu'il ne vend pas ne se dit pas.
export function sitesPasLus(manque, vendus) {
  const m = new Set(arr(manque));
  const v = arr(vendus).length ? arr(vendus) : ['vinted'];
  return SITES_CHOIX.filter((s) => m.has(s) && v.includes(s));
}

// La « fiche pour les autres sites » (src/vendrePartout/VendrePartout.jsx `source`) bâtie de CET article : ce qui est LU, rien
// d'inventé. `paire` : l'article Vinted numéroté (useEbayPaires, par SON id) quand il existe — sa description, ses photos, son
// prix minimum. `sur` : les sites qui le portent déjà (par identité), `null` = site pas lu (pas su).
export function sourceDuChoix(g, { paire = null, pasLus = [] } = {}) {
  if (!g) return null;
  const p = paire || {};
  const photos = arr(p.photos).length ? arr(p.photos) : arr(g.photos);
  const v = g.vinted;
  const source = { numero: str(p.num) || g.numero, titre: str(p.title) || g.titre, description: str(p.desc), marque: str(p.marque) || g.marque, taille: str(p.taille) || g.taille,
    etat: str(p.etat), prix: g.prix, min: p.min != null ? p.min : null, achat: null, photos, vinted: v ? { id: str(v.id), compte: str(v.compte) } : null };
  const sur = {};
  for (const s of ['leboncoin', 'vestiaire', 'ebay']) sur[s] = g.sites.includes(s) ? true : arr(pasLus).includes(s) ? null : false;
  return { source, sur };
}
