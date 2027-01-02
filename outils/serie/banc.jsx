// La page du banc scripts/bancs/publier-serie.cjs (21 déc., lot publier-serie) : le VRAI « Publier en série » (src/serie/Serie.jsx)
// sur une base INVENTÉE. La file de publication est tenue ICI avec les VRAIES règles de la file (src/enAttente/fileAussi.js
// `faLigne`, `faDemande`) ; la réservation des N° est celle du banc (append-only, jamais un N° redonné). Aucune donnée réelle.
//   ?plan=pro      l'abonnement Tout VRM servi (sinon : « pas su » ⇒ la ligne de l'offre)
//   ?ia=1          l'IA du navigateur SIMULÉE (l'API Prompt de Chrome), une réponse par article, dans l'ordre
//   ?masque=forme  le détourage du banc (la forme dessinée, sans modèle) ; sans : le VRAI U²-Net local (le banc sert le modèle)
//   ?theme=dark
import React from 'react';
import { createRoot } from 'react-dom/client';
import { ICON_PATHS } from 'vrm-icones-app';
import { ajouterSourceApp } from '../../src/i18n/index.js';
import frNatif from '../../src/i18n/langues/fr/natif.js';
import frEA from '../../src/i18n/langues/fr/enAttente.js';
import frATV from '../../src/i18n/langues/fr/atelierVente.js';
import frPG from '../../src/i18n/langues/fr/publierGuide.js';
import frSE from '../../src/i18n/langues/fr/serie.js';
import frMS from '../../src/i18n/langues/fr/masse.js';   // (24 déc., publier-masse)
import frSC from '../../src/i18n/langues/fr/styleClarte.js';
import frET from '../../src/i18n/langues/fr/etatChoisi.js';   // (27 déc.) l'état de l'article
import frAV from '../../src/i18n/langues/fr/annonceVinted.js';   // (24 déc.) « Pourquoi ? » (natif.pourquoi)
import frIAC from '../../src/i18n/langues/fr/iaClair.js';   // (28 déc.) la bande « IA claire » (27 déc.) : ses mots, sinon des clés crues
import frPUB from '../../src/i18n/langues/fr/publications.js';   // (1er janv.) « Voir la liste » : une clé crue s'affichait dans le banc
import frREG from '../../src/i18n/langues/fr/reglesArticle.js';   // (1er janv. 2027) les règles par article, le filigrane
import { poserIcone } from '../../src/natif/index.js';
import { publierAbonnement } from '../../src/abonnement/etatAbonnement.js';
// (23 déc., photos-en-vrac) la porte de l'IA, posée comme par l'entrée de l'app (src/abonnement/porteIa.js) : sans elle, le plan
// « Tout VRM » servi ici n'ouvrait plus l'IA simulée (porte unifiée du train app 6) et chaque article retombait sur les règles.
import '../../src/abonnement/porteIa.js';
import Serie from '../../src/serie/Serie.jsx';
import { faLigne, faDemande, FA_MAX, faAnnuler } from '../../src/enAttente/fileAussi.js';
import { reprogrammer } from '../../src/serie/programme.js';
import * as SERIE from '../../src/serie/serie.js';
import { workerActif } from '../../src/serie/traitement.js';

ajouterSourceApp(frREG); ajouterSourceApp(frIAC); ajouterSourceApp(frPUB); ajouterSourceApp(frET); ajouterSourceApp(frNatif); ajouterSourceApp(frEA); ajouterSourceApp(frATV); ajouterSourceApp(frPG); ajouterSourceApp(frSE); ajouterSourceApp(frMS); ajouterSourceApp(frSC); ajouterSourceApp(frAV);
const Icon = ({ name, size = 24 }) => { const d = ICON_PATHS[name]; if (!d) return null;
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>; };
poserIcone(Icon);
const P = new URLSearchParams(location.search);
document.documentElement.setAttribute('data-theme', P.get('theme') === 'dark' ? 'dark' : 'light');
if (P.get('plan') === 'pro') publierAbonnement({ ok: true, plan: 'pro', acces: true, statut: 'active', obligatoire: true });
if (P.get('plan') === 'illimite') publierAbonnement({ ok: true, plan: 'illimite', acces: true, statut: 'active', obligatoire: true });   // (24 déc.) 24,99 € : Vinted ET eBay
if (P.get('plan') === 'gratuit') publierAbonnement({ ok: true, plan: 'gratuit', acces: true, statut: 'active', obligatoire: true });
window.__serie = SERIE; window.__serieWorker = workerActif;

// L'IA SIMULÉE : un article par appel, dans l'ordre (inventés).
const SORTIES = [
  { marque: 'Nike', modele: 'Dunk Low Retro', taille: '42', etat: 'Très bon état', couleur: 'Blanc', description: 'Nike Dunk Low blanche, portée quelques fois. Semelle propre.', tSur: true },
  { marque: 'Adidas', modele: 'Samba OG', taille: '41', etat: 'Bon état', couleur: 'Noir', description: 'Adidas Samba noire, bon état général, lacets d’origine.', tSur: false },
  { marque: 'New Balance', modele: '550', taille: '43', etat: 'Très bon état', couleur: 'Blanc', description: 'New Balance 550 blanche et verte, très propre.', tSur: true },
  { marque: 'Asics', modele: 'Gel-Kayano 14', taille: '44', etat: 'Neuf sans étiquette', couleur: 'Gris', description: 'Asics Gel-Kayano 14 grise, jamais portée dehors.', tSur: true },
  { marque: 'Converse', modele: 'Chuck 70', taille: '40', etat: 'Bon état', couleur: 'Beige', description: 'Converse Chuck 70 beige, toile en bon état.', tSur: false },
  { marque: 'Veja', modele: 'V-10', taille: '39', etat: 'Très bon état', couleur: 'Blanc', description: 'Veja V-10 blanche, cuir souple.', tSur: true },
];
// (1er janv. 2027, scripts/bancs/serie-etats.cjs) `?jeu=varies` : un vêtement, une chaussure, un enfant, un livre (sans taille), le
// catalogue et les grilles servis par le banc (scripts/bancs/_publier-monde.cjs). Tout est inventé.
if (P.get('jeu') === 'varies') SORTIES.splice(0, SORTIES.length,
  { marque: 'Sézane', modele: 'Gaspard', taille: 'M', etat: 'Très bon état', couleur: 'Vert', description: 'Robe d’été verte, portée deux fois.', tSur: true, categorie: "Femmes > Vêtements > Robes > Robes d'été" },
  { marque: 'Nike', modele: 'Dunk Low', taille: '42', etat: 'Bon état', couleur: 'Marron', description: 'Nike Dunk Low marron, semelle propre.', tSur: true, categorie: 'Hommes > Chaussures > Baskets' },
  { marque: 'Petit Bateau', modele: 'Marinière', taille: '4 ans / 104 cm', etat: 'Très bon état', couleur: 'Rose', description: 'Robe d’enfant rose, très propre.', tSur: true, categorie: 'Enfants > Filles > Robes' },
  { marque: '', modele: '', taille: '', etat: 'Bon état', couleur: 'Bleu', description: 'Roman broché, couverture un peu usée.', tSur: false, categorie: 'Divertissement > Livres > Littérature et fiction' });
// L'IA de `?jeu=varies` REGARDE la photo : sa couleur au centre dit lequel des quatre c'est (plusieurs questions par article).
const parCouleur = async (m) => {
  let b = null; const voir = (x) => { if (!x || b) return; if (x instanceof Blob || x instanceof ImageBitmap || x instanceof HTMLCanvasElement) { b = x; return; } if (typeof x === 'object') Object.values(x).forEach(voir); }; voir(m);
  if (!b) return SORTIES[3];
  const im = b instanceof Blob ? await createImageBitmap(b) : b, c = document.createElement('canvas'); c.width = c.height = 1; const x = c.getContext('2d'); x.drawImage(im, im.width * .47, im.height * .5, im.width * .06, im.height * .04, 0, 0, 1, 1);
  const p = x.getImageData(0, 0, 1, 1).data, cs = [[63, 107, 87], [138, 75, 47], [169, 96, 124], [53, 82, 122]], d = cs.map((q) => q.reduce((t, v, i) => t + (v - p[i]) ** 2, 0)); return SORTIES[d.indexOf(Math.min(...d))];
};
let nIa = 0; window.__iaAppels = 0;
if (P.get('ia') === '1') {
  const ms = Number(P.get('iams')) || 500;
  window.LanguageModel = { availability: async () => 'available', create: async () => ({ prompt: (m) => new Promise(async (ok) => { const x = P.get('jeu') === 'varies' ? await parCouleur(m) : SORTIES[nIa % SORTIES.length]; nIa++; window.__iaAppels = nIa;
    setTimeout(() => ok(JSON.stringify({ marque: { valeur: x.marque, sur: true }, modele: { valeur: x.modele, sur: true }, taille: { valeur: x.taille, sur: x.tSur }, etat: { valeur: x.etat, sur: true },
      couleur: { valeur: x.couleur, sur: true }, categorie: { valeur: x.categorie || 'Hommes > Chaussures > Baskets', sur: true }, description: { valeur: x.description, sur: true }, ...(P.get('defaut') === '1' ? { defautsVus: [{ type: 'tache', phrase: 'Tache nette sur le talon', confiance: 0.95, photo: 0 }] } : {}) })), ms); }), destroy() {} }) };
}
// Le détourage du banc : la forme (tout ce qui s'écarte du coin de la photo) — un masque déterministe, sans modèle.
if (P.get('masque') === 'forme') {
  window.__vrmSerieMasque = async (src, { largeur = 900 } = {}) => {
    const im = await new Promise((ok, ko) => { const i = new Image(); i.onload = () => ok(i); i.onerror = ko; i.src = src; });
    const w = Math.min(largeur, im.naturalWidth), h = Math.round(w * im.naturalHeight / im.naturalWidth);
    const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, w, h);
    // Le masque du BANC (le vrai est U²-Net, ORT_DIST) : le sol de CHAQUE rangée lu sur les bords (médiane gauche/droite),
    // l'écart à ce sol, puis les grandes taches seulement (les traces du sol et les objets coupés au bord tombent).
    const d = x.getImageData(0, 0, w, h).data; const m = new Float32Array(w * h); const bord = Math.max(4, Math.round(w * 0.04));
    const med = (l) => l.sort((p, q) => p - q)[l.length >> 1];
    for (let y = 0; y < h; y++) {
      const R = [], G = [], B = [];
      for (let k = 0; k < bord; k++) for (const xx of [k, w - 1 - k]) { const i = (y * w + xx) * 4; R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]); }
      const r0 = med(R), g0 = med(G), b0 = med(B);
      for (let xx = 0; xx < w; xx++) { const i = (y * w + xx) * 4; const e = Math.abs(d[i] - r0) + Math.abs(d[i + 1] - g0) + Math.abs(d[i + 2] - b0); m[y * w + xx] = e > 110 ? 1 : e > 70 ? (e - 70) / 40 : 0; }
    }
    const tache = new Int32Array(w * h); let n = 0, taille = 0; const pile = []; const tailles = [0];
    for (let i0 = 0; i0 < w * h; i0++) { if (m[i0] < 0.5 || tache[i0]) continue; n++; let t = 0; pile.push(i0); tache[i0] = n;
      while (pile.length) { const i = pile.pop(); t++; const xx = i % w, yy = (i / w) | 0;
        for (const j of [xx > 0 ? i - 1 : -1, xx < w - 1 ? i + 1 : -1, yy > 0 ? i - w : -1, yy < h - 1 ? i + w : -1]) if (j >= 0 && !tache[j] && m[j] >= 0.5) { tache[j] = n; pile.push(j); } }
      tailles.push(t); if (t > taille) taille = t; }
    const garde = (k) => k > 0 && tailles[k] >= taille * 0.2;   // les grandes taches (le dessus ET la semelle), pas les traces
    // les grandes taches, pleines (les trous fermés rangée par rangée), le reste effacé
    for (let y = 0; y < h; y++) { let a = -1, z = -1; for (let xx = 0; xx < w; xx++) if (garde(tache[y * w + xx])) { if (a < 0) a = xx; z = xx; }
      for (let xx = 0; xx < w; xx++) { const i = y * w + xx; m[i] = a >= 0 && xx >= a && xx <= z ? 1 : 0; } }
    window.__masques = (window.__masques || 0) + 1;
    return { ok: true, im, masque: m, w, h, modele: 'banc' };
  };
}
// SES fiches inventées : deux Dunk Low à 60 et 70 € (le prix proposé = 65), la catégorie habituelle.
const store = { vrm_fiches_neuves: {
  h1: { id: 'h1', numero: '1', categorie: 'Hommes > Chaussures > Baskets', catalogId: '1242', colis: 'moyen', titre: 'Inventé 1', marque: 'Nike', modele: 'Dunk Low Retro', prix: 60 },
  h2: { id: 'h2', numero: '2', categorie: 'Hommes > Chaussures > Baskets', catalogId: '1242', colis: 'moyen', titre: 'Inventé 2', marque: 'Nike', modele: 'Dunk Low Retro', prix: 70 } },
  vinted_used_numeros: ['1', '2', '5', '230'], vrm_marquer_photos: true };
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase(); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); return s; };
let file = { v: 1, jobs: {} };
// (28 déc.) Depuis le 27 déc. (src/enAttente/fileAussi.js `faPlace`), seules les tâches QUI ATTENDENT prennent la place : la file presque
// pleine est faite de tâches en attente ; `pleineFaite=1` : de publications finies (elles ne bloquent plus, les plus anciennes sortent).
if (Number(P.get('filePleine')) > 0) for (let i = 0; i < Number(P.get('filePleine')); i++) file.jobs['vinted:' + (9000 + i)] = { site: 'vinted', brouillon: 'eautre' + i, numero: String(9000 + i), etat: P.get('pleineFaite') === '1' ? 'fait' : 'attente', at: 1, maj: 1, compte: '111', reponses: {}, pct: 0 };
window.__store = store;
// (1er janv. 2027) LA VRAIE marque : posée par src/enAttente/photos.js, relue par src/marqueRapide.js (aucune simulation), sur une photo inventée.
window.__marqueVraie = async (img, cle, id) => { const P2 = await import('../../src/enAttente/photos.js'), R2 = await import('../../src/marqueRapide.js'); const m = (await P2.marquerPhotosCle([img], { cle, id }))[0]; if (!m) return { pose: false };
  const t = performance.now(); const lu = await R2.lireMarqueRapide(m, cle); const ms = Math.round(performance.now() - t); return { pose: true, lu, ms, nue: await R2.lireMarqueRapide(img, cle), autreCle: await R2.lireMarqueRapide(m, 'ef'.repeat(32)) }; };
if (window.__cleMarque) store.vrm_cle_marque = { cle: window.__cleMarque }; if (window.__fichesAvant) store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, ...window.__fichesAvant };   // (1er janv. 2027) une clé, des articles déjà dans VRM
window.__file = () => file; window.__crees = []; window.__originaux = []; window.__ecritures = 0;
window.__verdict = { ok: true };
const M = {
  banc: true,
  load: (k, d) => (store[k] === undefined || store[k] === null ? d : store[k]), save: (k, v) => { store[k] = v; }, emettreClesRelues: () => {}, cleNum,
  comptesSerie: async () => [{ uid: '111', login: 'sneakers_julie' }, { uid: '222', login: 'vestiaire_paul' }],
  verdictSerie: () => window.__verdict,
  creerArticleEnAttente: async (c) => {
    const pris = new Set((store.vinted_used_numeros || []).map(cleNum));
    let n = Math.max(...[...pris].map(Number).filter(Number.isFinite)) + 1; while (pris.has(String(n))) n++;
    store.vinted_used_numeros = [...store.vinted_used_numeros, String(n)];
    const id = 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    const fiche = { id, numero: String(n), creeAt: new Date().toISOString(), titre: c.titre || '', marque: c.marque || '', description: c.description || '', prix: Number(String(c.prix || '').replace(',', '.')) || undefined, compte: c.compte, site: c.site, depot: { photos: c.photos.map((_, i) => id + '-' + i), couverture: id + '-0' } };
    // (1er janv. 2027, v25-publier) Comme la vraie création (src/ecrans/GestesDifferes.js) : `marquer` ⇒ la fiche dit `marquees` quand TOUTES
    // les photos portent la marque ; `__marqueRate` : le marquage rate (une photo, le stockage), la fiche ne le dit pas.
    if (c.marquer && c.photos.length && typeof c.photosDe === 'function') { fiche.marqueId = 1000 + Number(n); if (!window.__marqueRate) fiche.marquees = true; }
    store.vrm_fiches_neuves = { ...store.vrm_fiches_neuves, [id]: fiche };
    window.__crees.push({ marquer: !!c.marquer, compte: c.compte, prix: c.prix, prixAchat: c.prixAchat || '', numero: fiche.numero, titre: fiche.titre, photos: c.photos.length, photosTraitees: c.photos.filter((p) => /^data:image\/jpeg/.test(p)).length });
    return { ok: true, numero: fiche.numero, fiche, photosOk: true };
  },
  modifierArticleEnAttente: (id, ch) => { const t = store.vrm_fiches_neuves; if (!t[id]) return false; store.vrm_fiches_neuves = { ...t, [id]: { ...t[id], ...ch } }; return true; },
  garderOriginaux: async (numero, l) => { window.__originaux.push({ numero, n: l.length, ids: l.map((x) => x.id) }); },
  lireFileAussi: async () => (P.get('fileKo') === '1' ? null : JSON.parse(JSON.stringify(file.jobs))),
  mettreEnFileAussi: async (demandes) => {
    window.__ecritures++;
    const L = faLigne(file);
    for (const d of demandes) { const x = faDemande(d, L, Date.now(), cleNum); if (!x.ok) return { ok: false, raison: x.code }; L.jobs[x.cle] = x.job; }
    // (28 déc.) Comme la vraie écriture (src/enAttente/fileAussiApp.js) : aucune limite à l'écriture, la ligne se replie par `faLigne`
    // (au-delà de FA_MAX, les plus anciennes tâches FINIES sortent ; une tâche qui attend ne sort jamais) — la place se juge à la demande.
    file = faLigne({ v: 1, jobs: L.jobs }); return { ok: true };
  },
  // (22 déc., publication-programmee) SES gestes sur la file, par les VRAIES règles (faAnnuler, reprogrammer)
  annulerFileAussi: async (cles) => { window.__ecritures++; const x = faAnnuler(file, cles, Date.now()); if (!x.ok) return { ok: false, raison: x.code }; file = { v: 1, jobs: x.jobs }; return { ok: true }; },
  reprogrammerFileAussi: async (quoi, cles) => { window.__ecritures++; const x = reprogrammer(faLigne(file).jobs, quoi, cles, Date.now()); if (!x.ok) return { ok: false, raison: x.code }; file = { v: 1, jobs: x.jobs }; return { ok: true }; },
  // (1er janv. 2027) Le dossier de la fiche relu et marqué (src/filigraneGarde.js) : il rate tant que `__marqueRate` est posé.
  garantirMarque: async (f) => { window.__garanties = (window.__garanties || 0) + 1; if (window.__marqueRate) return { ok: false, raison: 'marque' }; M.modifierArticleEnAttente(f.id, { marquees: true }); return { ok: true, posee: 1 }; },
  extConnait: (k) => (window.__extConnait || []).includes(k),
  lireMarqueRapide: window.__marquesLues ? async (f) => { const id = window.__marquesLues[(f && f.name) || '']; return id ? { etat: 'lu', id } : { etat: 'rien' }; } : undefined,
  extSait: (k) => (window.__extSait && window.__extSait[k]) || window.__extProg || 'ok',
  // (24 déc., publier-masse) LE JOURNAL dans VRM (base inventée, gardée dans le localStorage du banc : elle survit au rechargement,
  // comme la vraie ligne) ; `?journalKo=1` : l'écriture ne répond pas (« pas su ») ; le PRIX de l'IA simulé (`?prixia=1`).
  lireJournal: async () => { if (P.get('journalKo') === '1') return null; try { return JSON.parse(localStorage.getItem('banc_journal') || 'null') || { articles: [] }; } catch (_) { return null; } },
  ecrireJournal: async (j) => { window.__journalEcritures = (window.__journalEcritures || 0) + 1; if (P.get('journalKo') === '1') return null; localStorage.setItem('banc_journal', JSON.stringify(j)); return true; },
  prixIA: P.get('prixia') === '1' ? async (ch) => { window.__prixIA = (window.__prixIA || 0) + 1; const base = { Nike: 65, Adidas: 55, 'New Balance': 80, Asics: 70, Converse: 40, Veja: 60 }[ch.marque] || 45; return { estimation: { prix: base, min: base - 10, max: base + 10, confiance: 'moyenne', raison: 'D’après 4 ventes proches, vendues en 9 jours' } }; } : false,
};
// (24 déc., publier-masse) eBay INVENTÉ : la route photo rend une adresse, le brouillon est rangé ici (un par N°, jamais deux).
window.__nFiches = () => Object.values(store.vrm_fiches_neuves || {}).filter((f) => f && !/^h\d$/.test(f.id)).map((f) => f.numero);   // les fiches CRÉÉES (gardées au rechargement avec ?garder=1)
window.__ebay = [];
M.appelEbay = async (c) => (c && c.action === 'photo' ? { j: { ok: true, url: 'https://i.ebayimg.com/banc/' + Math.random().toString(36).slice(2, 8) + '.jpg' } } : { j: { ok: false } });
M.photosDeFiche = async () => ['data:image/jpeg;base64,/9j/4AAQ'];
M.preparerBrouillonEbay = async (p, o) => { const d = window.__ebay.find((x) => x.num === p.num); if (d) return { accepte: true, deja: true, brouillonId: d.id, manque: [] };
  const id = 'eb' + p.num; window.__ebay.push({ id, num: p.num, titre: o.titre, prix: o.prix, photos: p.photos.length, sku: 'VRM-' + p.num }); return { accepte: true, brouillonId: id, manque: [] }; };
// (24 déc.) La file qui refuse UNE écriture (`__fileKoUneFois`) : la coupure entre la création des fiches et la mise en file.
const mefOrig = M.mettreEnFileAussi;
M.mettreEnFileAussi = async (d) => { if (window.__fileKoUneFois) { window.__fileKoUneFois = false; window.__fileRefusee = (window.__fileRefusee || 0) + 1; return { ok: false, raison: 'ecriture' }; } return mefOrig(d); };
// La file survit au rechargement (comme la vraie ligne `vrm_aussi_file`) quand `?garder=1`.
if (P.get('garder') === '1') { try { const f = JSON.parse(localStorage.getItem('banc_file') || 'null'); if (f && f.jobs) file = f; const st = JSON.parse(localStorage.getItem('banc_store') || 'null'); if (st) Object.assign(store, st); } catch (_) {}
  setInterval(() => { try { localStorage.setItem('banc_file', JSON.stringify(file)); localStorage.setItem('banc_store', JSON.stringify({ vrm_fiches_neuves: store.vrm_fiches_neuves, vinted_used_numeros: store.vinted_used_numeros, vrm_modeles_annonce: store.vrm_modeles_annonce })); } catch (_) {} }, 150); }
if (P.get('modeles') === '1' && !store.vrm_modeles_annonce) store.vrm_modeles_annonce = { v: 1, familles: { chaussures: { titre: '{marque} {modèle} - taille {taille} - {couleur}', description: 'Paire de {type} {marque} {modèle}, coloris {couleur}.\nPointure {taille}, {état}.\nDéfauts : {défauts}.', mentions: 'Envoi soigné sous boîte.\nLavées avant envoi.' } } };
// Le banc fait « passer » le temps de la file : la tâche N prise par l'extension (en cours), ou la plage d'une tâche passée.
window.__fileMaj = (f) => { file = { v: 1, jobs: f(JSON.parse(JSON.stringify(file.jobs))) }; };
window.__ouvrir = () => window.dispatchEvent(new Event('banc-ouvrir'));
// (23 déc., photos-en-vrac) `?juge=1` : l'IA qui lit les images SIMULÉE — chaque verdict est une requête TENUE jusqu'à
// `__relacherJuge()` ; la réponse vient de `__jugeReponse(avant, apres)` (le banc connaît la vérité de SON jeu inventé).
window.__jugeAppels = 0; window.__jugeTenu = false;
if (P.get('juge') === '1') {
  M.jugeVrac = async () => ({ async trancher() { window.__jugeAppels++; window.__jugeTenu = true; await new Promise((ok) => { window.__relacherJuge = ok; }); window.__jugeTenu = false; return window.__jugeReponse ? window.__jugeReponse() : null; }, fermer() {} });
}
// (23 déc.) Des photos choisies au « + » : `__monterFichiers([{ nom, b64, lastModified }])` remonte la feuille avec elles.
window.__monterFichiers = (l) => { const fs = l.map((x) => { const b = Uint8Array.from(atob(x.b64), (c) => c.charCodeAt(0)); return new File([b], x.nom, { type: 'image/jpeg', lastModified: x.lastModified }); }); window.dispatchEvent(new CustomEvent('banc-fichiers', { detail: fs })); };
// (23 déc.) Une lecture TENUE : tant que `__tenirLecture` est vrai, le début de chaque fichier (l'EXIF) n'arrive pas.
const abOrig = Blob.prototype.arrayBuffer;
Blob.prototype.arrayBuffer = async function () { while (window.__tenirLecture) { window.__lectureTenue = true; await new Promise((ok) => setTimeout(ok, 30)); } window.__lectureTenue = false; return abOrig.call(this); };
function Page() {
  const [o, setO] = React.useState(true);
  const [fs, setFs] = React.useState({ n: 0, l: null });
  React.useEffect(() => { const f = () => setO(true); window.addEventListener('banc-ouvrir', f); return () => window.removeEventListener('banc-ouvrir', f); }, []);
  React.useEffect(() => { const f = (e) => { setFs((x) => ({ n: x.n + 1, l: e.detail })); setO(true); }; window.addEventListener('banc-fichiers', f); return () => window.removeEventListener('banc-fichiers', f); }, []);
  return (<div className="n-coque" data-n-coque="" style={{ minHeight: '100dvh', background: 'var(--n-fond)' }}>
    <Serie key={fs.n} M={M} ouverte={o} fichiers={fs.l} onFermer={() => setO(false)}/>
  </div>);
}
createRoot(document.getElementById('r')).render(<Page/>);
