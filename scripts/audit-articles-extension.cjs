#!/usr/bin/env node
// ════════════════════════════════════════════════════════════════════════════
// AUDIT — « NOUVEL ARTICLE », « BROUILLONS » ET « PUBLIER » DANS L'EXTENSION (12 déc., ext. 5.630.0 `articlesext` ; 5.633.0 `articlesmarque`)
// Julien : « dans l'extension, on puisse ajouter un article, publier un article sur les plateformes en prenant les photos de
// studio avec le numéro du coup déjà étiqueté … mettre en brouillon plein d'articles et après on les publie après. »
// ════════════════════════════════════════════════════════════════════════════
//  Le VRAI background.js dans une VM (scripts/_fond-vm.cjs), une fausse base à état, aucune donnée réelle :
//   1. N° : réservé par la règle des réservations, au-dessus de TOUT ce qui est servi (pool, fiches de l'app, réservations,
//      articles de l'extension), jamais redonné (deux articles ⇒ deux N° montants) ; « je numérote moi-même » ⇒ rien de pris ;
//      base muette ⇒ rien de pris ; ligne pleine ⇒ refusé AVANT de prendre un N° ;
//   2. la porte du studio : seule la page vrm-studio.html de l'extension crée un article (une page de site est refusée) ;
//   3. la marque : chaque photo porte la marque à clé du vendeur et l'identifiant du dossier (relue par `lireMarqueCle`) ;
//      « Marquer mes photos » éteint ⇒ aucune marque ; (5.633.0) la marque RELUE sur le JPEG produit, ratée / sans toile /
//      sans clé ⇒ RIEN (dit), jamais une photo sans marque ; l'enregistrement relit chaque photo ; l'identifiant arrive dans
//      `vrm_fiches_neuves` par la reprise ;
//   4. l'enregistrement : les photos dans la ligne studio du N°, la fiche à jour ; la ligne `main` n'est JAMAIS écrite ;
//   5. la liste : les brouillons de l'app (« Pas encore en ligne ») ET ceux de l'extension, par N° ; une fiche en ligne sortie ;
//   6. publier : sans confirmation rien ; un champ qui manque ⇒ RIEN d'écrit (dit par article) ; Vinted au nom du compte de
//      l'onglet ; une demande par article × site, jamais deux ; mode « Brouillon Vinted » porté ;
//   7. la file : une tâche à la fois, puis 1 à 3 min au hasard avant la suivante (tous sites confondus) ;
//      « Brouillon Vinted » ⇒ « faite » avec le brouillon (jamais « en ligne ») ;
//   8. la reprise par VRM (src/articlesExtension.js, exécutée) : fiche + N° au pool ; jamais écrasée ; SES saisies
//      appliquées une fois ; un N° déjà porté par une autre fiche ⇒ rien de repris.
//  Preuve : `--src <background.js d'avant>` doit être ROUGE ; `--prouve` rejoue des MUTATIONS (au moins un rouge chacune).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const jpeg = require('jpeg-js');
const { faireFond } = require('./_fond-vm.cjs');
const R = path.join(__dirname, '..');
const BG = path.join(R, 'vinted-sync-extension/background.js');
const REPRISE = path.join(R, 'src/articlesExtension.js');
const cleNum = (v) => { let s = String(v == null ? '' : v).trim().toUpperCase().replace(/[\s\-_.]/g, ''); if (/^\d+$/.test(s)) s = String(parseInt(s, 10)); else s = s.replace(/^([A-Z]+)0+(?=\d+$)/, '$1'); return s; };
const STUDIO = { id: 'x', url: 'chrome-extension://x/vrm-studio.html' };
const PAGE_VINTED = { id: 'x', url: 'https://www.vinted.fr/', tab: { id: 7, url: 'https://www.vinted.fr/' } };
const CLE = 'a1b2c3d4e5f60718293a4b5c6d7e8f90'.repeat(2);   // une clé inventée (64 hexadécimaux)

// Une photo inventée (dégradé + bruit, 600×800) et une fausse toile (jpeg-js) : la marque est posée et RELUE pour de vrai.
function photoInventee(graine = 1) {
  const w = 600, h = 800, d = Buffer.alloc(w * h * 4);
  let s = graine >>> 0; const r = () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 2 ** 32; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4; d[i] = 90 + (x * 120 / w) + r() * 30; d[i + 1] = 80 + (y * 100 / h) + r() * 30; d[i + 2] = 120 + r() * 40; d[i + 3] = 255; }
  return 'data:image/jpeg;base64,' + Buffer.from(jpeg.encode({ data: d, width: w, height: h }, 90).data).toString('base64');
}
function fausseToile() {
  class FauxBitmap { constructor(img) { this.width = img.width; this.height = img.height; this.data = img.data; } close() {} }
  const createImageBitmap = async (blob) => { const b = Buffer.from(await blob.arrayBuffer()); const img = jpeg.decode(b, { useTArray: true, formatAsRGBA: true }); return new FauxBitmap(img); };
  class OffscreenCanvas {
    constructor(w, h) { this.width = w; this.height = h; this.px = new Uint8ClampedArray(w * h * 4); }
    getContext() { const c = this; return { fillStyle: '', fillRect() {}, drawImage(bm) { c.px.set(bm.data.subarray(0, c.px.length)); }, getImageData() { return { data: new Uint8ClampedArray(c.px) }; }, putImageData(d) { c.px.set(d.data); } }; }
    async convertToBlob({ quality = 0.84 } = {}) { const out = jpeg.encode({ data: Buffer.from(this.px), width: this.width, height: this.height }, Math.round(quality * 100)).data; return new Blob([out], { type: 'image/jpeg' }); }
  }
  return { createImageBitmap, OffscreenCanvas, Blob, atob: (s) => Buffer.from(s, 'base64').toString('binary'), btoa: (s) => Buffer.from(s, 'binary').toString('base64') };
}
const lue = (F, id) => (F.lignes[id] === undefined ? null : F.lignes[id]);

async function controles({ bg = BG, reprise = REPRISE, bavard = false } = {}) {
  let ok = 0, ko = 0; const rouges = [];
  const dit = (c, m, d) => { if (c) { ok++; if (bavard) console.log('✅ ' + m); } else { ko++; rouges.push(m); if (bavard) console.log('❌ ' + m + (d ? `\n   ${String(d).slice(0, 400)}` : '')); } };
  if (!fs.existsSync(bg)) { dit(false, 'background.js lisible'); return { ok, ko, rouges }; }
  const mainBase = () => ({ vinted_used_numeros: [1, 2, 3, 40, 41], vinted_annonce_numeros: { 7000000001: { numero: '41' } }, vinted_sale_overrides: {},
    vrm_fiches_neuves: { eappbrouil1: { id: 'eappbrouil1', numero: '43', origine: 'en-attente', creeAt: '2026-12-10T09:00:00.000Z', titre: 'Air Max 90', prix: 65, marque: 'Nike', description: '', photos: [], depot: { photos: ['eappbrouil1-0', 'eappbrouil1-1'], couverture: 'eappbrouil1-0' } },
      eappenlign1: { id: 'eappenlign1', numero: '44', origine: 'en-attente', creeAt: '2026-12-09T09:00:00.000Z', titre: 'Dunk Low', prix: 80, photos: [], depot: { photos: ['p'] }, vinted: { draftId: '7000000099', publieAt: '2026-12-10T10:00:00Z' } } },
    vrm_cle_marque: { cle: CLE } });
  const monter = (o = {}) => {
    const lignes = { main: o.main || mainBase(), panel_num_reserves: o.resa || { attente: { 45: { at: '2026-12-11T08:00:00.000Z' } }, items: {} }, vrm_aussi_file: { v: 1, jobs: {} }, ...(o.lignes || {}) };
    const F = faireFond({ src: bg, connecte: '111', lignes, onglets: [{ id: 7, url: 'https://www.vinted.fr/', status: 'complete' }], globales: o.toile ? fausseToile() : null });
    F.ctx.compteConnecte = async () => o.compte === undefined ? '111' : o.compte;
    F.ctx.ongletCarte = (s) => (s && s.tab ? s.tab : null);
    F.ctx.notifierApp = () => {};
    return F;
  };
  // ── 1. Le N° ──
  const A = monter({ toile: true });
  const mainAvant = JSON.stringify(A.lignes.main);
  if (typeof A.ctx.articleNouveau !== 'function') { dit(false, 'background.js : `articleNouveau` existe (« Nouvel article » de l’extension)'); return { ok, ko, rouges }; }
  const r1 = await A.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
  const resa = lue(A, 'panel_num_reserves') || {};
  dit(r1 && r1.ok && r1.numero === '46', 'le N° part du plus haut servi (pool 41, fiches 43–44, réservé 45) ⇒ 46', JSON.stringify(r1));
  dit(!!(resa.attente && resa.attente['46'] && resa.attente['46'].article === (r1 && r1.id)), 'le N° est RÉSERVÉ dans la règle des réservations, au nom de l’article', JSON.stringify(resa));
  const r2 = await A.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
  dit(r2 && r2.ok && r2.numero === '47' && r2.id !== r1.id, 'un deuxième article ⇒ un N° neuf (47), jamais le même', JSON.stringify(r2));
  const ext = lue(A, 'vrm_articles_ext') || {};
  dit(ext.articles && ext.articles[r1.id] && ext.articles[r1.id].numero === '46' && ext.articles[r1.id].origine === 'en-attente' && ext.articles[r2.id], 'la fiche est posée dans la ligne de l’extension (origine « en attente », son N°)', JSON.stringify(ext).slice(0, 300));
  dit(r1.marque === true && Number(ext.articles[r1.id].marqueId) > 0 && ext.articles[r1.id].marqueId !== ext.articles[r2.id].marqueId, 'un identifiant de marque tiré par dossier (jamais deux fois le même)');
  const B = monter({ main: { ...mainBase(), vrm_numero_ecrit: { actif: true } } });
  const rb = await B.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
  const resaB = lue(B, 'panel_num_reserves') || {};
  dit(rb && !rb.ok && rb.code === 'ecrit' && !(resaB.attente || {})['46'], '« je numérote moi-même » ⇒ refusé, aucun N° pris', JSON.stringify(rb));
  const Cm = monter(); Cm.ctx.lireMain = async () => null;
  const rc = await Cm.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
  dit(rc && !rc.ok && rc.code === 'lecture' && !((lue(Cm, 'panel_num_reserves') || {}).attente || {})['46'], 'base muette ⇒ « pas su », aucun N° pris', JSON.stringify(rc));
  const plein = {}; for (let i = 0; i < 300; i++) { const id = 'eplein' + String(i).padStart(4, '0'); plein[id] = { id, numero: String(1000 + i), origine: 'en-attente', creeAt: new Date().toISOString() }; }
  const Dp = monter({ lignes: { vrm_articles_ext: { v: 1, articles: plein, modifs: {} } } });
  const rd = await Dp.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
  const resaD = (lue(Dp, 'panel_num_reserves') || {}).attente || {};
  dit(rd && !rd.ok && rd.code === 'plein' && Object.keys(resaD).length === 1, 'ligne pleine ⇒ refusé AVANT de prendre un N° (jamais un N° réservé sans fiche)', JSON.stringify(rd));
  // ── 2. La porte du studio ──
  const E = monter();
  const re = await E.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, { id: 'x', url: 'https://www.vinted.fr/items/new' });
  const re2 = await E.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, { id: 'autre', url: 'chrome-extension://autre/vrm-studio.html' });
  dit(re && re.code === 'origine' && re2 && re2.code === 'origine' && !lue(E, 'vrm_articles_ext') && !((lue(E, 'panel_num_reserves') || {}).attente || {})['46'], 'seule la page vrm-studio.html de l’extension crée un article (une page de site, une autre extension : refusées, rien de pris)', JSON.stringify([re, re2]));
  // ── 3. La marque ──
  const FC = await import('file://' + path.join(R, 'src/enAttente/filigraneCle.js'));   // le LECTEUR de l'app
  const img = photoInventee(7);
  const rm = await A.envoyer({ from: 'vrm-studio', action: 'articleMarquer', id: r1.id, img }, STUDIO);
  let luM = null;
  if (rm && typeof rm.img === 'string') { const px = jpeg.decode(Buffer.from(rm.img.split(',')[1], 'base64'), { useTArray: true, formatAsRGBA: true }); luM = FC.lireMarqueCle(px.data, px.width, px.height, CLE); }
  dit(rm && rm.ok && rm.marquee === true && luM && luM.etat === 'lu' && Number(luM.id) === Number(ext.articles[r1.id].marqueId), 'chaque photo porte la marque à clé du vendeur, relue : l’identifiant de CE dossier', JSON.stringify({ marquee: rm && rm.marquee, lu: luM }));
  const Ao = monter({ toile: true, main: { ...mainBase(), vrm_marquer_photos: { actif: false } } });
  const ro = await Ao.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
  const rmo = ro && ro.ok ? await Ao.envoyer({ from: 'vrm-studio', action: 'articleMarquer', id: ro.id, img }, STUDIO) : null;
  dit(ro && ro.ok && ro.marque === false && rmo && rmo.marquee === false && rmo.img === img, '« Marquer mes photos » éteint : aucun identifiant tiré, la photo telle quelle', JSON.stringify({ ro, m: rmo && rmo.marquee }));
  // (5.633.0) 3b. La marque RELUE : une toile qui l'efface (compression) ⇒ RIEN, jamais la photo sans marque ; sans toile ⇒ RIEN.
  {
    const Ab = monter({ toile: true }); const rb1 = await Ab.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
    const t = fausseToile(); const conv = t.OffscreenCanvas.prototype.convertToBlob;
    t.OffscreenCanvas.prototype.convertToBlob = async function () { this.px.fill(200); return conv.call(this, { quality: 0.84 }); };   // la marque n'y survit pas
    Object.assign(Ab.ctx, { OffscreenCanvas: t.OffscreenCanvas });
    const rmb = rb1 && rb1.ok ? await Ab.envoyer({ from: 'vrm-studio', action: 'articleMarquer', id: rb1.id, img }, STUDIO) : null;
    dit(rmb && rmb.ok === false && rmb.code === 'marque' && !rmb.img, '3b marque non relue sur le JPEG produit ⇒ RIEN (dit « Filigrane non posé »), jamais la photo sans marque', JSON.stringify(rmb && { ok: rmb.ok, code: rmb.code, marquee: rmb.marquee }));
    const As = monter({}); const rs1 = await As.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
    const rms = rs1 && rs1.ok ? await As.envoyer({ from: 'vrm-studio', action: 'articleMarquer', id: rs1.id, img }, STUDIO) : null;
    dit(rms && rms.ok === false && rms.code === 'marque' && !rms.img, '3c sans toile dans ce navigateur ⇒ RIEN, dit (plus de repli sans marque)', JSON.stringify(rms && { ok: rms.ok, code: rms.code }));
    const mk = mainBase(); delete mk.vrm_cle_marque;
    const Ak = monter({ toile: true, main: mk }); const rk = await Ak.envoyer({ from: 'vrm-studio', action: 'articleNouveau' }, STUDIO);
    dit(rk && rk.ok === false && rk.code === 'cle' && !((lue(Ak, 'panel_num_reserves') || {}).attente || {})['46'], '3d « Marquer » allumé (par défaut) sans clé ⇒ aucun article, aucun N° pris, dit', JSON.stringify(rk));
  }
  // ── 4. L'enregistrement ──
  // (5.633.0) 4b. Une photo SANS la marque de CET article ⇒ RIEN n'est rangé (ni ligne studio, ni fiche).
  {
    const rx = await A.envoyer({ from: 'vrm-studio', action: 'articleEnregistrer', id: r2.id, photos: [img], marquees: true, vignette: '' }, STUDIO);
    const rx2 = await A.envoyer({ from: 'vrm-studio', action: 'articleEnregistrer', id: r2.id, photos: [rm.img], marquees: true, vignette: '' }, STUDIO);
    dit(rx && rx.ok === false && rx.code === 'marque' && rx2 && rx2.ok === false && rx2.code === 'marque' && !lue(A, 'studio_photos_47'), '4b une photo sans la marque de CET article (brute, ou celle d’un autre) ⇒ rien n’est rangé, dit', JSON.stringify([rx && rx.code, rx2 && rx2.code]));
  }
  const photos = [rm.img, rm.img];
  const rr = await A.envoyer({ from: 'vrm-studio', action: 'articleEnregistrer', id: r1.id, photos, marquees: true, vignette: '' }, STUDIO);
  const st = lue(A, 'studio_photos_46') || {};
  const ext2 = (lue(A, 'vrm_articles_ext') || {}).articles || {};
  dit(rr && rr.ok && rr.n === 2 && Array.isArray(st.photos) && st.photos.length === 2 && st.numero === '46' && st.photos.every((p) => String(p.id).startsWith(r1.id + '-')), 'les photos vont dans la ligne studio du N° (studio_photos_46), au nom du dossier', JSON.stringify({ rr, n: st.photos && st.photos.length }));
  dit(ext2[r1.id] && ext2[r1.id].depot && ext2[r1.id].depot.photos.length === 2 && ext2[r1.id].depot.couverture === ext2[r1.id].depot.photos[0] && ext2[r1.id].marquees === true, 'la fiche dit l’ordre du dépôt, la couverture et « marquées »', JSON.stringify(ext2[r1.id] && ext2[r1.id].depot));
  dit(JSON.stringify(A.lignes.main) === mainAvant, 'la ligne `main` n’est JAMAIS écrite par l’extension (§5)');
  // ── 5. La liste ──
  const rl = await A.envoyer({ from: 'vrm-badge', action: 'articlesLister' }, PAGE_VINTED);
  const ids = rl && rl.ok ? rl.articles.map((a) => a.id) : [];
  dit(rl && rl.ok && ids.includes('eappbrouil1') && ids.includes(r1.id) && ids.includes(r2.id) && !ids.includes('eappenlign1'), 'Brouillons : ceux de l’app ET ceux de l’extension, une fiche en ligne sortie', JSON.stringify(ids));
  const a1 = rl && rl.ok ? rl.articles.find((a) => a.id === r1.id) : null;
  dit(a1 && a1.numero === '46' && a1.nPhotos === 2 && a1.manque.vinted.includes('titre') && a1.manque.vinted.includes('prix') && !a1.manque.vinted.includes('photos'), 'chaque brouillon dit son N°, ses photos, et ce qui MANQUE (rien de deviné)', JSON.stringify(a1 && { n: a1.nPhotos, m: a1.manque }));
  // ── 6. Publier ──
  const sansConf = await A.envoyer({ from: 'vrm-badge', action: 'articlesPublier', ids: [r1.id], sites: ['leboncoin'] }, PAGE_VINTED);
  dit(sansConf && !sansConf.ok && sansConf.code === 'confirmation' && !Object.keys(((lue(A, 'vrm_aussi_file') || {}).jobs) || {}).length, 'sans SA confirmation : rien n’est parti');
  const manque = await A.envoyer({ from: 'vrm-badge', action: 'articlesPublier', ids: [r1.id, 'eappbrouil1'], sites: ['leboncoin'], confirme: true }, PAGE_VINTED);
  dit(manque && !manque.ok && manque.code === 'manque' && (manque.manques[r1.id] || []).includes('titre') && !Object.keys(((lue(A, 'vrm_aussi_file') || {}).jobs) || {}).length, 'un champ manque ⇒ RIEN n’est écrit (dit par article), même pour l’article complet', JSON.stringify(manque));
  const rmod = await A.envoyer({ from: 'vrm-badge', action: 'articleModifier', id: r1.id, champs: { titre: 'Jordan 1 Mid', prix: '72,50', etat: 'Inventé' } }, PAGE_VINTED);
  dit(rmod && !rmod.ok && rmod.code === 'refus' && !(((lue(A, 'vrm_articles_ext') || {}).modifs || {})[r1.id]), 'une valeur hors liste (état inventé) ⇒ refusée, rien n’est changé', JSON.stringify(rmod));
  const rmod2 = await A.envoyer({ from: 'vrm-badge', action: 'articleModifier', id: r1.id, champs: { titre: 'Jordan 1 Mid', prix: '72,50' } }, PAGE_VINTED);
  dit(rmod2 && rmod2.ok && (((lue(A, 'vrm_articles_ext') || {}).modifs || {})[r1.id] || {}).champs.prix === 72.5, 'SES saisies du panneau rangées dans la ligne de l’extension (prix 72,50 ⇒ 72.5)', JSON.stringify(rmod2));
  const autre = await A.envoyer({ from: 'vrm-badge', action: 'articlesPublier', ids: [r1.id], sites: ['vinted'], vintedMode: 'brouillon', confirme: true }, { id: 'x', url: 'https://www.leboncoin.fr/', tab: { id: 9, url: 'https://www.leboncoin.fr/' } });
  dit(autre && !autre.ok && autre.code === 'compte', 'Vinted : sans onglet vinted.fr connecté, rien ne part', JSON.stringify(autre));
  const pub = await A.envoyer({ from: 'vrm-badge', action: 'articlesPublier', ids: [r1.id, 'eappbrouil1'], sites: ['vinted', 'leboncoin'], vintedMode: 'brouillon', confirme: true }, PAGE_VINTED);
  const jobs = ((lue(A, 'vrm_aussi_file') || {}).jobs) || {};
  const jv = Object.values(jobs).filter((j) => j.site === 'vinted'), jl = Object.values(jobs).filter((j) => j.site === 'leboncoin');
  dit(pub && pub.ok && pub.poses.length === 4 && Object.keys(jobs).length === 4, 'une demande par article × site (2 × 2 = 4)', JSON.stringify(pub));
  dit(jv.length === 2 && jv.every((j) => j.compte === '111' && j.mode === 'brouillon') && jl.every((j) => !j.mode), 'Vinted au nom du compte de l’onglet, « Brouillon Vinted » porté (Leboncoin sans mode)', JSON.stringify(jv));
  const pub2 = await A.envoyer({ from: 'vrm-badge', action: 'articlesPublier', ids: [r1.id], sites: ['leboncoin'], confirme: true }, PAGE_VINTED);
  dit(pub2 && !pub2.ok && pub2.code === 'deja' && Object.keys(((lue(A, 'vrm_aussi_file') || {}).jobs) || {}).length === 4, 'jamais deux : une demande déjà en file n’est pas reposée', JSON.stringify(pub2));
  // ── 7. La file : une à la fois, le rythme au hasard, « brouillon » ──
  if (typeof A.ctx.aussiFileTickUn !== 'function') dit(false, 'background.js : `aussiFileTickUn` existe');
  else {
    const runs = [];
    A.ctx.relaisSessionOwner = async () => 'owner-banc';
    A.ctx.lireVentesProuvees = async () => ({ echec: false, vendus: new Set() });
    A.ctx.photosStudioToutes = async (cle) => (String(cle) === '46' ? [0, 1].map((k) => ({ id: r1.id + '-' + k, img: rm.img })) : [0, 1].map((k) => ({ id: 'eappbrouil1-' + k, img: rm.img })));
    A.ctx.depotTick = async () => { const a = (await A.ctx.chrome.storage.local.get('vrmDepotLot')).vrmDepotLot; runs.push({ site: 'vinted', mode: a.mode, ids: a.ids }); for (const id of a.ids) a.fiches[id] = { etape: 'fait', draftId: '7100000001', enLigne: false, itemId: '' }; a.etat = 'fini'; await A.ctx.chrome.storage.local.set({ vrmDepotLot: a }); };
    A.ctx.publierUnAussi = async (site) => { runs.push({ site }); return { ok: true, id: '2900000001', lien: 'https://www.leboncoin.fr/ad/x/2900000001' }; };
    A.ctx.deroulerAussi = A.ctx.publierUnAussi;
    // Les fiches complètes (le banc juge la FILE, pas le formulaire) : la fiche de l'extension reçoit tout ce que Vinted exige.
    await A.envoyer({ from: 'vrm-badge', action: 'articleModifier', id: r1.id, champs: { description: 'Très belle paire.', categorie: 'Baskets', marque: 'Nike', taille: '42', etat: 'Très bon état', couleur: 'Blanc', colis: 'moyen' } }, PAGE_VINTED);
    await A.envoyer({ from: 'vrm-badge', action: 'articleModifier', id: 'eappbrouil1', champs: { description: 'Très belle paire.', categorie: 'Baskets', taille: '42', etat: 'Très bon état', couleur: 'Blanc', colis: 'moyen' } }, PAGE_VINTED);
    const tr = []; for (let i = 0; i < 3; i++) tr.push(await A.ctx.aussiFileTickUn());
    const rythme = (await A.ctx.chrome.storage.local.get('vrmFaRythme')).vrmFaRythme;
    const ecart = rythme ? Number(rythme.prochain) - Date.now() : 0;
    dit(runs.length === 1, 'une tâche à la fois : trois passages rapprochés ⇒ UNE publication', JSON.stringify({ runs, tr }));
    dit(ecart > 55e3 && ecart <= 180e3, 'la suivante attend 1 à 3 min au hasard (le rythme du dépôt)', String(ecart));
    await A.ctx.chrome.storage.local.set({ vrmFaRythme: { prochain: Date.now() - 1 } });
    await A.ctx.aussiFileTick('onglet');
    dit(runs.length === 2, 'le délai passé ⇒ la suivante part (une seule)', JSON.stringify(runs));
    const tir = []; for (let i = 0; i < 40; i++) { await A.ctx.faRythmePoser(); tir.push(Math.round(((await A.ctx.chrome.storage.local.get('vrmFaRythme')).vrmFaRythme.prochain - Date.now()) / 1000)); }
    dit(new Set(tir).size > 10 && Math.min(...tir) >= 59 && Math.max(...tir) <= 180, 'le délai est tiré au hasard entre 1 et 3 min (jamais deux fois le même rythme)', JSON.stringify(tir.slice(0, 12)));
    const jobsV = Object.values(((lue(A, 'vrm_aussi_file') || {}).jobs) || {}).filter((j) => j.site === 'vinted' && j.etat === 'fait');
    if (runs.some((x) => x.site === 'vinted')) dit(jobsV.length >= 1 && jobsV.every((j) => j.brouillon === true && /\/edit$/.test(String(j.lien || ''))), '« Brouillon Vinted » ⇒ « faite » avec le brouillon (marqué brouillon, jamais « en ligne »)', JSON.stringify(jobsV));
    else dit(runs.every((x) => x.site === 'leboncoin'), 'deux tâches Leboncoin passées l’une après l’autre');
  }
  // ── 8. La reprise par VRM ──
  const RP = await import('file://' + reprise + '?v=' + Date.now()).catch(() => null);
  if (!RP || typeof RP.reprendreArticlesExt !== 'function') dit(false, 'src/articlesExtension.js : `reprendreArticlesExt` existe (la reprise par VRM)');
  else {
    const entreePool = (v) => { const k = cleNum(v); return /^\d+$/.test(k) ? Number(k) : k || null; };
    const L = lue(A, 'vrm_articles_ext');
    const f0 = mainBase().vrm_fiches_neuves;
    const x = RP.reprendreArticlesExt({ fiches: f0, pool: [1, 2, 3, 40, 41], ligne: L, cleNum, entreePool });
    dit(x.change && x.fiches[r1.id] && x.fiches[r1.id].numero === '46' && x.pool.includes(46) && x.pool.includes(47), 'VRM reprend la fiche (même id) et son N° entre au pool', JSON.stringify(x.pool));
    dit(Number(x.fiches[r1.id].marqueId) === Number(L.articles[r1.id].marqueId) && Number(x.fiches[r1.id].marqueId) > 0 && x.fiches[r1.id].marquees === true, '8b l’identifiant de marque et « marquées » arrivent dans `vrm_fiches_neuves` (la reconnaissance par la marque le lit)', JSON.stringify({ m: x.fiches[r1.id].marqueId, q: x.fiches[r1.id].marquees }));
    dit(x.fiches[r1.id].titre === 'Jordan 1 Mid' && x.fiches[r1.id].prix === 72.5 && x.fiches.eappbrouil1.colis === 'moyen' && x.fiches.eappbrouil1.titre === 'Air Max 90', 'SES saisies du panneau appliquées (aussi aux brouillons de l’app), le reste gardé', JSON.stringify(x.fiches.eappbrouil1));
    const y = RP.reprendreArticlesExt({ fiches: { ...x.fiches, [r1.id]: { ...x.fiches[r1.id], titre: 'Changé dans VRM' } }, pool: x.pool, ligne: L, cleNum, entreePool });
    dit(!y.change && y.fiches[r1.id].titre === 'Changé dans VRM', 'repris une fois : une fiche changée dans VRM n’est jamais écrasée (les saisies ne repassent pas)');
    const z = RP.reprendreArticlesExt({ fiches: { eautre00001: { id: 'eautre00001', numero: '46' } }, pool: [], ligne: { articles: { [r1.id]: L.articles[r1.id] } }, cleNum, entreePool });
    dit(!z.fiches[r1.id] && z.conflits.some((c) => c.raison === 'double'), 'un N° déjà porté par une AUTRE fiche ⇒ rien n’est repris (jamais deux fiches sous un N°)', JSON.stringify(z.conflits));
  }
  return { ok, ko, rouges };
}

async function prouver() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'art-ext-'));
  const src = fs.readFileSync(BG, 'utf8'), rep = fs.readFileSync(REPRISE, 'utf8');
  const MUT = [
    ['N° redonné (réservation ignorée)', 'bg', 'numero = prochainNumeroDe(mainPourNumero(main, L0), r);', "numero = prochainNumeroDe(mainPourNumero(main, L0), { attente: {}, items: {} });"],
    ['porte du studio ouverte', 'bg', "if (!pageStudio) { sendResponse({ ok: false, code: 'origine' }); return; }", 'void pageStudio;'],
    ['marque jamais posée', 'bg', "if (!FILIGRANE_CLE.poserMarqueCle(d.data, c.width, c.height, { cle, id: Number(marqueId) })) return null;", 'return { img, marquee: false };'],
    ['marque pas relue', 'bg', "if ((await idMarqueBlob(out, cle)) !== Number(marqueId)) return null;", ''],
    ['repli sans marque', 'bg', "if (!m) { noterDiag('article_marque_ratee'); return { ok: false, code: 'marque', raison: 'Filigrane non posé : rien n’est enregistré.' }; }", "if (!m) return { ok: true, img, marquee: false };"],
    ['rangées sans vérifier', 'bg', "for (const u of imgs) { const b = blobPhotoFiche(u);", "for (const u of []) { const b = blobPhotoFiche(u);"],
    ['sans clé, créé quand même', 'bg', "if (!cle) return { ok: false, code: 'cle', raison: 'Ouvre VRM une fois pour créer ta clé de filigrane : aucun N° n’est pris.' };", ''],
    ['éteint par défaut', 'bg', "return !(r && typeof r === 'object' && 'actif' in r && !r.actif); };", "return !!(r && typeof r === 'object' && r.actif); };"],
    ['un manque n’arrête plus', 'bg', "if (m.length) manques[id] = m; else choisis.push(x);", 'choisis.push(x);'],
    ['plus de rythme', 'bg', "if (await faRythmeAttend()) return { saute: 'rythme' };", ''],
    ['brouillon oublié', 'bg', "...(site === 'vinted' ? { mode } : {})", '...{}'],
    ['reprise écrase', 'rep', "if (!f || !m || typeof m !== 'object' || !(Number(m.at) > 0) || Number(m.at) <= Number(f.majExtAt || 0)) continue;", "if (!f || !m || typeof m !== 'object') continue;"],
    ['reprise sans contrôle de doublon', 'rep', "if (autre && autre !== id) { conflits.push({ id, numero: g.numero, raison: 'double' }); continue; }", ''],
  ];
  let tous = true;
  for (const [nom, ou, a, b] of MUT) {
    const base = ou === 'bg' ? src : rep;
    if (!base.includes(a)) { console.log(`❌ mutation « ${nom} » : motif introuvable`); tous = false; continue; }
    const f = path.join(tmp, (ou === 'bg' ? 'background' : 'articlesExtension') + '-' + nom.replace(/\W+/g, '-') + (ou === 'bg' ? '.js' : '.mjs'));
    fs.writeFileSync(f, base.replace(a, b));
    const r = await controles(ou === 'bg' ? { bg: f } : { reprise: f });
    console.log(`${r.ko ? '✅' : '❌'} mutation « ${nom} » : ${r.ko} rouge(s)${r.ko ? ' — ' + r.rouges[0] : ''}`);
    if (!r.ko) tous = false;
  }
  return tous;
}

(async () => {
  const i = process.argv.indexOf('--src');
  const bg = i > 0 ? path.resolve(process.argv[i + 1]) : BG;
  const j = process.argv.indexOf('--reprise');
  const r = await controles({ bg, reprise: j > 0 ? path.resolve(process.argv[j + 1]) : REPRISE, bavard: true });
  console.log(`\n${r.ko ? '❌' : '✅'} audit-articles-extension : ${r.ok} vert(s), ${r.ko} rouge(s)`);
  if (process.argv.includes('--prouve')) { const p = await prouver(); console.log(p ? '✅ chaque mutation est rouge' : '❌ une mutation reste verte'); if (!p) process.exitCode = 1; }
  if (r.ko) process.exitCode = 1;
})();
