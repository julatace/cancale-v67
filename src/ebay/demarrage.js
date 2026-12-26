// ── src/ebay/demarrage.js — LE PREMIER LANCEMENT eBAY EN 3 ÉTAPES (23 déc., lot ebay-bases) ─────────────────────────────────
// Julien : « eBay n'était pas utilisable ; fais tout, ça doit être incroyable ». Un vendeur qui arrive sur eBay a trois gestes :
//   1 relier   son compte eBay (la connexion se fait chez eBay) ;
//   2 politiques ses règles de vente posées chez eBay (retour, expédition — §2.8 : VRM ne pose jamais « livraison gratuite ») ;
//   3 importer  TOUTES ses annonces (api/_lib/ebay-import-annonces.js, au-delà de 1 000) et l'historique de ses ventes
//               (api/_lib/ebay-historique.js), pour CHAQUE compte eBay relié ; la couverture est dite : « ventes depuis le … ».
// Chaque étape a un état PROUVÉ : 'fait' · 'afaire' · 'encours' (lecture ou import en marche) · 'passu' (« — », jamais fait).
// Aucune règle de N° ici : les annonces importées reçoivent leur N° par l'app (src/articles/numerosSites.js).
// Module PUR : scripts/audit-ebay-demarrage.cjs l'exécute (+ --prouve).

export const ETAPES_DEMARRAGE = Object.freeze(['relier', 'politiques', 'importer']);
const objet = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : null);
const vrai = (v) => v === true || v === 'true';
const entier = (v) => { const n = Number(v); return v != null && v !== '' && Number.isInteger(n) && n >= 0 ? n : null; };

// La clé d'un compte depuis l'identifiant de sa ligne (`ebay_listings`, `import_ebay`, `import_ebay_annonces` + `_{16 hex}`).
export function compteDeLigne(id, base) {
  const s = String(id || '');
  if (s === base) return 'principal';
  const m = new RegExp('^' + base + '_([0-9a-f]{16})$').exec(s);
  return m ? m[1] : null;
}

// Les comptes ACTIFS du registre `ebay_comptes` (projection `c:data->comptes`) : undefined en lecture · null pas su · [clé].
export function comptesDuRegistre(rows) {
  if (rows === undefined) return undefined;
  if (!Array.isArray(rows)) return null;
  const c = rows[0] && Array.isArray(rows[0].c) ? rows[0].c : [];
  const out = [];
  for (const x of c) {
    if (!objet(x) || x.deconnecteLe) continue;
    const k = x.principal ? 'principal' : /^[0-9a-f]{16}$/.test(String(x.cle || '')) ? String(x.cle) : null;
    if (k && !out.includes(k)) out.push(k);
  }
  // Le principal sous-entendu tant que son identité n'est pas apprise (la MÊME règle que la route).
  return out.length ? out : ['principal'];
}

// Les lignes projetées des deux imports ⇒ par compte : { compte, annonces, ventes } (chacun null = pas encore commencé).
//   rowsAnnonces : [{ id, fini, complet, lues, total, cause, debut, fin }] (`import_ebay_annonces*`)
//   rowsVentes   : [{ id, fini, lus, borne, raisonFin, cause, debut }]     (`import_ebay*`, l'historique)
export function importsParCompte(comptes, rowsAnnonces, rowsVentes) {
  if (comptes === undefined || rowsAnnonces === undefined || rowsVentes === undefined) return undefined;
  if (!Array.isArray(comptes) || !Array.isArray(rowsAnnonces) || !Array.isArray(rowsVentes)) return null;
  const parA = new Map(), parV = new Map();
  for (const r of rowsAnnonces) { const k = compteDeLigne(r && r.id, 'import_ebay_annonces'); if (k) parA.set(k, r); }
  for (const r of rowsVentes) { const k = compteDeLigne(r && r.id, 'import_ebay'); if (k) parV.set(k, r); }
  return comptes.map((compte) => {
    const a = parA.get(compte), v = parV.get(compte);
    return {
      compte,
      annonces: a ? { fini: vrai(a.fini), complet: a.complet == null ? null : vrai(a.complet), lues: entier(a.lues), total: entier(a.total), cause: a.cause || null } : null,
      ventes: v ? { fini: vrai(v.fini), lus: entier(v.lus), borne: v.borne || null, raisonFin: v.raisonFin || null, cause: v.cause || null } : null,
    };
  });
}

// « Ventes depuis le … » : la date la plus ANCIENNE que la lecture a atteinte, et pourquoi elle s'arrête là.
//   { depuis: ISO | null, pourquoi: 'ebay' (eBay ne remonte pas plus loin) | 'max' (3 ans) | null }
export function couvertureVentes(v) {
  if (!v || !v.fini) return null;
  const t = Date.parse(v.borne || '');
  return { depuis: Number.isFinite(t) ? new Date(t).toISOString() : null, pourquoi: v.raisonFin === 'ebay' || v.raisonFin === 'max' ? v.raisonFin : null };
}

// L'import d'UN compte : 'fait' (annonces ET ventes finies) · 'pause' (une cause : eBay freine, base, forme) · 'encours' · 'attente'.
export function etatImportCompte(x) {
  if (!x) return 'attente';
  const a = x.annonces, v = x.ventes;
  if (a && a.fini && v && v.fini) return 'fait';
  if ((a && a.cause) || (v && v.cause)) return 'pause';
  if (a || v) return 'encours';
  return 'attente';
}

// Le prochain appel à faire (une étape à la fois) : d'abord les annonces de chaque compte, puis ses ventes.
// Un compte en pause n'est pas relancé tout seul (son geste : « Réessayer »).
export function prochainAppel(imports) {
  if (!Array.isArray(imports)) return null;
  for (const x of imports) {
    if (etatImportCompte(x) === 'pause') continue;
    if (!x.annonces || !x.annonces.fini) return { compte: x.compte, action: 'importannonces' };
    if (!x.ventes || !x.ventes.fini) return { compte: x.compte, action: 'historique' };
  }
  return null;
}

// Les trois étapes, dans l'ordre. `relie` true/false/null/undefined · `politiques` : la lecture de src/ecrans/EspaceEbay.jsx
// ({ retour:[], expedition:[], activees } | null pas su | undefined en lecture) · `imports` : importsParCompte(...).
export function etapesDemarrage({ relie, politiques, imports } = {}) {
  const e = (cle, etat, extra = {}) => Object.freeze({ cle, etat, ...extra });
  const out = [];
  out.push(relie === true ? e('relier', 'fait') : relie === false ? e('relier', 'afaire') : e('relier', relie === undefined ? 'encours' : 'passu'));
  if (relie !== true) { out.push(e('politiques', 'attente')); out.push(e('importer', 'attente')); return out; }
  if (politiques === undefined) out.push(e('politiques', 'encours'));
  else if (!objet(politiques) || !Array.isArray(politiques.retour) || !Array.isArray(politiques.expedition)) out.push(e('politiques', 'passu'));
  else {
    const manque = [politiques.activees === false ? 'activer' : null, politiques.retour.length ? null : 'retour', politiques.expedition.length ? null : 'expedition'].filter(Boolean);
    out.push(manque.length ? e('politiques', 'afaire', { manque }) : e('politiques', 'fait'));
  }
  if (imports === undefined) out.push(e('importer', 'encours'));
  else if (!Array.isArray(imports) || !imports.length) out.push(e('importer', 'passu'));
  else {
    const etats = imports.map(etatImportCompte);
    const annonces = imports.reduce((s, x) => (x.annonces && Number.isInteger(x.annonces.lues) ? s + x.annonces.lues : s), 0);
    const incomplet = imports.some((x) => x.annonces && x.annonces.fini && x.annonces.complet === false);
    const couv = imports.map((x) => couvertureVentes(x.ventes)).filter(Boolean);
    // La couverture COMMUNE : la date la plus RÉCENTE des bornes (un total sur plusieurs comptes ne remonte pas plus loin que le moins couvert).
    const depuis = couv.length === imports.length && couv.every((c) => c.depuis) ? couv.map((c) => c.depuis).sort().slice(-1)[0] : null;
    const extra = { annonces, incomplet, depuis, comptes: imports.length };
    if (etats.every((x) => x === 'fait')) out.push(e('importer', 'fait', extra));
    else if (etats.includes('pause')) out.push(e('importer', 'pause', { ...extra, cause: (imports.find((x) => etatImportCompte(x) === 'pause') || {}).compte }));
    else out.push(e('importer', etats.some((x) => x === 'encours') ? 'encours' : 'afaire', extra));
  }
  return out;
}

// La carte se montre tant qu'une étape n'est pas faite (« pas su » la garde visible, jamais cachée comme faite).
export const demarrageFini = (etapes) => Array.isArray(etapes) && etapes.length === 3 && etapes.every((x) => x.etat === 'fait');

// « eBay à jour il y a 2 min » : la lecture la plus ANCIENNE des listes des comptes (un compte pas relu rend la phrase prudente).
//   rows : [{ id, at }] (`ebay_listings*`, `at:data->>capturedAt`) · comptes : [clé] ⇒ ms | null (pas su).
export function fraicheurEbay(rows, comptes) {
  if (!Array.isArray(rows) || !Array.isArray(comptes) || !comptes.length) return null;
  let min = null;
  for (const k of comptes) {
    const r = rows.find((x) => compteDeLigne(x && x.id, 'ebay_listings') === k);
    const t = r ? (typeof r.at === 'number' ? r.at : /^\d+$/.test(String(r.at || '')) ? Number(r.at) : Date.parse(r.at || '')) : NaN;
    if (!Number.isFinite(t)) return null;
    min = min == null ? t : Math.min(min, t);
  }
  return min;
}
// Les minutes écoulées, arrondies vers le bas (« il y a 2 min ») ; null si pas su.
export function minutesDepuis(ms, maintenant = Date.now()) {
  if (!Number.isFinite(ms)) return null;
  return Math.max(0, Math.floor((maintenant - ms) / 60000));
}
