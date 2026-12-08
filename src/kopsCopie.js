// ═══════════════════════════════════════════════════════════════════════════
// « IMPORTER UNE COPIE KOPS » — la copie de la petite VRM Kops ⇒ des achats (8 déc.) — module PUR
// ═══════════════════════════════════════════════════════════════════════════
// Julien (8 déc.) : « C'est juste pour copier, un peu comme avec Vintex, tout copier et pouvoir l'insérer dans la grande
// après. » La petite (vrm-kops-copieur/) copie ce que ses pages Kops ont REÇU ({ url, method, status, at, page, body }) ;
// ici chaque réponse passe par la MÊME lecture que l'extension (src/kopsLecture.js, recopie de tiers-forme.js) :
//   · un achat n'est tiré que s'il porte SON identité Vinted (n° de transaction, id d'article) — jamais une ressemblance ;
//   · rien n'est inventé : un champ hors liste blanche n'est pas lu, un montant douteux reste « incertain » ;
//   · une réponse qui parle d'achats sans rien donner de sûr est NOTÉE (son chemin réduit, aucune valeur), jamais devinée ;
//   · l'état le plus FRAIS gagne : `etatLuLe` = l'heure où la page a reçu la réponse.
// Le résultat a la forme des enregistrements de l'import CSV (src/importAchatsCsv.js) : même aperçu, même écriture.
// ═══════════════════════════════════════════════════════════════════════════
import { lectureKops } from './kopsLecture.js';
import { recCapte } from './kopsCapte.js';
import { fusionnerRec, identitesRec } from './importAchatsCsv.js';

export const FORMAT_COPIE_KOPS = 'vrm-kops-copie';
export const TAILLE_MAX_COPIE = 200 * 1024 * 1024;
const RE_INDICE = /transaction|tracking|purchase|achat|commande|order|parcel|shipment|colis|suivi/i;

// Le texte d'un fichier ⇒ la copie, ou `null` (ce n'est pas une copie VRM Kops).
export function lireCopieKops(texte) {
  try {
    const t = String(texte == null ? '' : texte).replace(/^﻿/, '').trim();
    if (t[0] !== '{') return null;
    const c = JSON.parse(t);
    return c && c.format === FORMAT_COPIE_KOPS && Array.isArray(c.elements) ? c : null;
  } catch (_) { return null; }
}

// Le corps d'une réponse ⇒ un objet JSON, ou `null` (texte, flux, page HTML : pas lu).
function json(body) {
  let t = String(body == null ? '' : body).trim();
  if (/^\d{1,3}[[{]/.test(t)) t = t.replace(/^\d{1,3}/, '');   // trame socket.io « 42[…] »
  if (!(t[0] === '{' || t[0] === '[')) return null;
  try { return JSON.parse(t); } catch (_) { return null; }
}

// Les NOMS de champs d'une réponse (jamais une valeur), pour dire si elle parle d'achats.
function nomsDe(d, n = { k: [], vus: 0 }, prof = 0) {
  if (!d || typeof d !== 'object' || prof > 6 || n.vus > 2000) return n;
  for (const [k, v] of Object.entries(d)) { n.vus++; if (!Array.isArray(d)) n.k.push(k); if (v && typeof v === 'object') nomsDe(v, n, prof + 1); if (n.vus > 2000) break; }
  return n;
}

// La copie ⇒ { recs, reponses, lues, avecAchats, ecartes: { raison: n }, formesInconnues: [chemin], comptes, pagesVues }.
export function achatsDeCopieKops(copie) {
  const els = copie && Array.isArray(copie.elements) ? copie.elements : [];
  const tries = els.map((e, i) => ({ e, i, t: Date.parse(e && e.at) })).sort((a, b) => (Number.isFinite(a.t) && Number.isFinite(b.t) ? a.t - b.t : a.i - b.i)).map((x) => x.e);
  const recs = []; const idx = new Map();
  const ecartes = {}; const inconnues = new Set(); const comptes = new Set(); const cheminsAvecAchats = new Set();
  let lues = 0, avecAchats = 0;
  for (const e of tries) {
    if (!e || typeof e !== 'object' || typeof e.url !== 'string') continue;
    const d = json(e.body);
    if (d == null) continue;
    lues++;
    const L = lectureKops(typeof e.page === 'string' && e.page ? e.page : 'https://kops.gg/');
    const chemin = L.cheminCtx(e.url);
    let r;
    try { r = L.capterDe(d, chemin); } catch (_) { r = null; }
    if (!r) continue;
    for (const [k, n] of Object.entries(r.ecartes || {})) ecartes[k] = (ecartes[k] || 0) + n;
    for (const c of r.comptes || []) { const k = c && (c.id ? 'id:' + c.id : c.pseudo ? 'p:' + c.pseudo : ''); if (k) comptes.add(k); }
    const lus = (r.recs || []).map((x) => recCapte({ ...x, etatLuLe: e.at }, 'kops')).filter(Boolean);
    if (lus.length) { avecAchats++; cheminsAvecAchats.add(chemin); }
    // Notée seulement si la réponse PARLE d'achats (un nom de champ), sans rien donner de sûr : jamais devinée.
    else if (RE_INDICE.test(nomsDe(d).k.join(' ')) && inconnues.size < 50) inconnues.add(chemin);
    for (const rec of lus) {
      const k = identitesRec(rec).map((x) => idx.get(x)).find((x) => x != null);
      if (k == null) { const n = recs.push(rec) - 1; for (const x of identitesRec(rec)) idx.set(x, n); continue; }
      recs[k] = { ...fusionnerRec(recs[k], rec), via: 'kops' };
      for (const x of identitesRec(recs[k])) idx.set(x, k);
    }
  }
  return {
    recs, reponses: els.length, lues, avecAchats, ecartes,
    formesInconnues: [...inconnues].filter((c) => !cheminsAvecAchats.has(c)),   // un chemin qui a donné ses achats n'est pas « inconnu »
    comptes: comptes.size,
    pagesVues: Array.isArray(copie && copie.pagesVues) ? copie.pagesVues.length : 0,
  };
}

// L'aperçu d'une copie, de la forme de `apercuImportCsv` (src/importAchatsCsv.js) : aucune écriture.
export function apercuCopieKops({ copie, existants = {}, captes = null, identitesCommande }) {
  const a = achatsDeCopieKops(copie);
  const idsCaptes = new Set(); if (Array.isArray(captes) && identitesCommande) for (const o of captes) for (const k of identitesCommande(o)) idsCaptes.add(k);
  const idsExistants = new Set(); for (const e of Object.values(existants || {})) for (const k of identitesRec(e)) idsExistants.add(k);
  let nouveaux = 0, connus = 0, dejaImportes = 0;
  for (const rec of a.recs) {
    const ids = identitesRec(rec);
    if (ids.some((k) => idsCaptes.has(k))) connus++;
    else if (ids.some((k) => idsExistants.has(k))) dejaImportes++;
    else nouveaux++;
  }
  const ecartees = {};
  if (a.ecartes['sans-identite']) ecartees['sans-identite'] = a.ecartes['sans-identite'];
  if (a.ecartes['autre-devise']) ecartees['autre-devise'] = a.ecartes['autre-devise'];
  const nEcartees = Object.values(ecartees).reduce((x, y) => x + y, 0);
  return {
    copie: a, entetes: { suffisant: true, manquantes: [], raison: '' },
    recs: a.recs, nouveaux, connus, dejaImportes, ecartees, nEcartees, ventes: a.ecartes.vente || 0, devises: [], lignes: a.reponses, capteSu: Array.isArray(captes),
  };
}
