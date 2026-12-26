// ════════════════════════════════════════════════════════════════════════════
//  SCANNER POUR RETROUVER — LES SOURCES ET L'OUVERTURE (15 nov.)
//  Module léger (dans le JS de l'app) : le scanner lui-même (src/ScannerRetrouver.jsx,
//  la caméra, ZXing) se charge à la demande.
//
//  Les écrans qui ONT les données s'enregistrent : Ventes / Achats (`Comptabilite
//  only="bordereaux"` : ventes et bordereaux Vinted, achats et colis à retirer, retours,
//  Vestiaire), la coque (Leboncoin). `fn()` ⇒ { pret, enregistrements, manques } ; chaque
//  enregistrement : { sorte, site, cle, suivis: [n°…], titre, num, photo, taille, compte,
//  etat, aFaire, detail, code, lieu, lien }. Le scanner les lit AU MOMENT du scan.
//  ⚠️ Les n° de suivi d'un enregistrement sont ceux que VRM a LUS (bordereau, e-mail du
//  transporteur, suivi de l'extension, lien de suivi) — jamais un titre (§5).
// ════════════════════════════════════════════════════════════════════════════
const SOURCES = new Map();
export function enregistrerSourceColis(nom, fn) {
  if (!nom || typeof fn !== 'function') return () => {};
  SOURCES.set(nom, fn);
  nourrirIndexBientot();
  return () => { if (SOURCES.get(nom) === fn) SOURCES.delete(nom); };
}
// (21 déc., scanner-colis) L'index hors ligne (plus bas) se nourrit SANS attendre un scan : tant qu'un écran a des sources,
// elles sont relues (ce qu'il a déjà en mémoire, aucune requête) 8 s après son arrivée puis toutes les 45 s, page visible.
let _nourrirT = 0, _nourrirI = 0;
function nourrirIndexBientot() {
  if (typeof window === 'undefined') return;
  const tour = () => {
    if (!SOURCES.size) { clearInterval(_nourrirI); _nourrirI = 0; return; }
    try { if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return; } catch (_) { /* rien */ }
    try { lireSourcesColis(); } catch (_) { /* une source en panne n'empêche rien */ }
  };
  clearTimeout(_nourrirT); _nourrirT = setTimeout(tour, 8000);
  if (!_nourrirI) _nourrirI = setInterval(tour, 45000);
}
// La source principale (ventes, achats, retours) vient d'un écran Ventes / Achats monté.
export const sourcePrincipalePresente = () => [...SOURCES.keys()].some((k) => k.startsWith('comptabilite'));
// Toutes les sources, un enregistrement (sorte + clé) une fois. `pret` : la source principale est là
// ET chaque source a fini de lire ; sinon le scanner attend (« pas lu » n'est jamais « rien »).
export function lireSourcesColis() {
  const enregistrements = [], manques = [], chercheurs = []; let pret = sourcePrincipalePresente(); let regles = null;
  const vus = new Set();
  for (const fn of SOURCES.values()) {
    let r = null; try { r = fn(); } catch (_) { r = null; }
    if (!r) continue;
    if (!r.pret) pret = false;
    if (typeof r.chercher === 'function') chercheurs.push(r.chercher);
    // (24 nov., lot scanner-universel) Les règles du N° (`cleNum`, la lettre d'archive) : celles de l'app, données par la
    // source des paires (src/App.jsx) — le scanner ne réécrit pas la clé d'un N° (§11).
    if (!regles && r.regles && typeof r.regles.cleNum === 'function') regles = r.regles;
    for (const m of (Array.isArray(r.manques) ? r.manques : [])) if (m && !manques.includes(m)) manques.push(m);
    for (const e of (Array.isArray(r.enregistrements) ? r.enregistrements : [])) {
      if (!e || e.cle == null) continue;
      const k = `${e.sorte || ''}:${e.cle}`; if (vus.has(k)) continue; vus.add(k); enregistrements.push(e);
    }
  }
  // L'index FUSIONNE (une lecture partielle n'efface rien de ce qui a été vu) : il se nourrit de ce qui est lu, même avant
  // que toutes les sources aient fini (une source Leboncoin jamais lue laisserait sinon l'index vide pour toujours).
  if (enregistrements.length) garderIndexScan(enregistrements);
  return { pret, enregistrements, manques, chercheurs, regles };
}

// (21 déc., scanner-colis) L'INDEX HORS LIGNE DU SCANNER. Julien : « je vise le code-barres d'un colis, VRM me montre l'article ».
// Au point relais ou à la cave, le réseau manque : à chaque lecture des sources, les colis connus (ventes,
// achats, retours, colis à retirer) lus sont gardés sur CET appareil (`vrm_scan_index`, effacé à la déconnexion comme tout `vrm_*`) :
// n° de suivi, sorte, titre, N°, photo, état, lien — ce que les écrans ont DÉJÀ lu (aucune lecture de plus, aucun `select=data`).
// ⚠️ Jamais le CODE DE RETRAIT ni le lieu : ils vivent dans le coffre chiffré (src/coffreHorsLigne.js). Hors ligne, le scanner
// reconnaît un colis par CE n° EXACT et dit de quand datent les données ; en ligne il relit toujours les vraies sources.
export const CLE_INDEX_SCAN = 'vrm_scan_index';
export const INDEX_SCAN_MAX = 2000;
const SORTES_INDEX = new Set(['vente', 'achat', 'retour', 'colis']);
const txt = (v, n) => (v == null ? '' : String(v).slice(0, n));
let _indexScanAt = 0;
export function indexScanDe(enregistrements) {
  const L = [];
  for (const e of (Array.isArray(enregistrements) ? enregistrements : [])) {
    if (!e || e.cle == null || !SORTES_INDEX.has(e.sorte) || !Array.isArray(e.suivis)) continue;
    const suivis = e.suivis.map((x) => txt(x, 60)).filter(Boolean).slice(0, 6);
    if (!suivis.length) continue;
    L.push({ sorte: e.sorte, site: txt(e.site, 20), cle: txt(e.cle, 120), suivis, titre: txt(e.titre, 160), num: txt(e.num, 20),
      photo: typeof e.photo === 'string' && /^https?:\/\//.test(e.photo) && e.photo.length <= 600 ? e.photo : null, taille: txt(e.taille, 40), compte: txt(e.compte, 80),
      etat: txt(e.etat, 80), aFaire: !!e.aFaire, detail: txt(e.detail, 120), lien: txt(e.lien, 300) });
    if (L.length >= INDEX_SCAN_MAX) break;
  }
  return L;
}
// Les écrans montés ne sont pas tous là en même temps (Ventes lit ses ventes, Achats ses achats) : l'index FUSIONNE par
// sorte + clé — ce qui vient d'être lu remplace, ce qui a été vu ailleurs reste au plus 14 jours (`vu` par article). `at` = la
// donnée la PLUS ANCIENNE gardée : « données du … » ne rajeunit jamais ce qu'il montre. Réécrit au plus toutes les 30 s, sauf
// si un article neuf arrive.
export const INDEX_SCAN_GARDE_MS = 14 * 24 * 3600 * 1000;
let _indexScanCles = new Set();
const cleIndex = (e) => `${e.sorte}:${e.cle}`;
export function garderIndexScan(enregistrements, maintenant = Date.now()) {
  const neufs = indexScanDe(enregistrements);
  if (!neufs.length) return;
  const nouveau = neufs.some((e) => !_indexScanCles.has(cleIndex(e)));
  if (!nouveau && maintenant - _indexScanAt < 30000) return;
  _indexScanAt = maintenant;
  try {
    const avant = lireIndexScan();
    const parCle = new Map();
    for (const e of neufs) parCle.set(cleIndex(e), { ...e, vu: maintenant });
    if (avant) for (const e of avant.l) {
      const vu = Number(e && e.vu) || avant.at;
      if (!e || e.cle == null || parCle.has(cleIndex(e)) || !(maintenant - vu < INDEX_SCAN_GARDE_MS)) continue;
      if (parCle.size >= INDEX_SCAN_MAX) break;
      parCle.set(cleIndex(e), { ...e, vu });
    }
    const l = [...parCle.values()].slice(0, INDEX_SCAN_MAX);
    _indexScanCles = new Set(l.map(cleIndex));
    const at = l.reduce((m, e) => Math.min(m, e.vu), maintenant);
    localStorage.setItem(CLE_INDEX_SCAN, JSON.stringify({ at, l }));
  } catch (_) { /* stockage plein ou refusé */ }
}
// { at, l } ou null (rien de gardé ici : « pas su », jamais « aucun colis »).
export function lireIndexScan() {
  try { const v = JSON.parse(localStorage.getItem(CLE_INDEX_SCAN) || 'null'); return v && Array.isArray(v.l) && v.l.length && Number(v.at) > 0 ? { at: Number(v.at), l: v.l } : null; } catch (_) { return null; }
}
export const horsLigneScan = () => { try { return typeof navigator !== 'undefined' && navigator.onLine === false; } catch (_) { return false; } };
// (17 nov., lot scan-bordereau-vente) Un code lu qui n'est pas un n° de suivi connu : chaque source qui sait
// chercher dans ses étiquettes (`chercher(code)` ⇒ { etat, enregistrements, pasLus }) le cherche ; les trouvés
// sont réunis (sorte + clé une fois). Rend { etat: 'un' | 'plusieurs' | 'aucun' | 'pasSu', trouves }.
// (18 déc.) `opts` : { brut, suivi } — le code tel que lu et le n° de suivi qu'on en a tiré (les codes-barres du PDF).
export async function chercherCodeSources(code, chercheurs, opts = {}) {
  const vus = new Map(); let pasSu = false;
  for (const f of (Array.isArray(chercheurs) ? chercheurs : [])) {
    let r = null; try { r = await f(code, opts); } catch (_) { r = null; }
    if (!r) { pasSu = true; continue; }
    if (r.etat === 'pasSu') pasSu = true;
    for (const e of (Array.isArray(r.enregistrements) ? r.enregistrements : [])) if (e && e.cle != null) vus.set(`${e.sorte || ''}:${e.cle}`, e);
  }
  const trouves = [...vus.values()];
  if (trouves.length === 1) return { etat: 'un', trouves };
  if (trouves.length > 1) return { etat: 'plusieurs', trouves };
  return { etat: pasSu ? 'pasSu' : 'aucun', trouves: [] };
}

// L'ouverture : le disque « + » ⇒ Scanner, et les boutons de Ventes et d'Achats.
// (16 nov., lot scan-achat) `code` : un code DÉJÀ lu (la douchette) — le scanner s'ouvre sur son résultat.
export const EV_RETROUVER = 'vrm:retrouver';
// (20 nov., lot arrivee-scan) `mode` 'arrivee' : le scanner de l'arrivée d'un colis (achats seulement ⇒ l'écran d'arrivée).
export function ouvrirRetrouver(depuis = '', code = '', mode = '') { try { window.dispatchEvent(new CustomEvent(EV_RETROUVER, { detail: { depuis, code: String(code || ''), mode: mode === 'arrivee' ? 'arrivee' : '' } })); } catch (_) {} }
export const ouvrirScanArrivee = (depuis = '') => ouvrirRetrouver(depuis, '', 'arrivee');
// Un code lu par la douchette PENDANT que le scanner est ouvert : il le résout comme un code tapé.
export const EV_RETROUVER_CODE = 'vrm:retrouver-code';
export const scannerRetrouverOuvert = () => { try { return document.documentElement.hasAttribute('data-scan-retrouver'); } catch (_) { return false; } };
// (16 nov., lot scan-achat) « Colis inconnu · Relier à un achat » : le choix de l'achat (la feuille de Achats → À
// retirer, src/relierColis.js) s'ouvre sur CE n°. SON clic choisit l'achat ; le n° devient l'identité de cet achat.
// Le premier écran qui sait relier prend la demande (`prendre`) : une seule feuille, jamais deux.
export const EV_RELIER_COLIS = 'vrm:relier-colis';
// (26 déc.) `oui` : l'achat proposé sur la carte et accepté d'un toucher (« C'est cet achat ? · Oui ») — relié tout de suite, avec « Annuler ».
// (21 déc.) `candidats` : les transactions qui portent ce n° (un colis à retirer ambigu) — la feuille ne propose qu'elles.
export function demanderRelierColis({ suivi, transporteur = '', nom = '', candidats = null, oui = '' } = {}) {
  const d = { suivi: String(suivi || ''), transporteur: String(transporteur || ''), nom: String(nom || ''), candidats: Array.isArray(candidats) ? candidats.map(String) : null, oui: String(oui || ''), pris: false };
  if (!d.suivi) return false;
  try { window.dispatchEvent(new CustomEvent(EV_RELIER_COLIS, { detail: d })); } catch (_) {}
  return d.pris;
}
