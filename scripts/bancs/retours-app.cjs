// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE RETOUR D'UNE ACTION DANS VRM : LE ROBOT QUI PARLE (11 déc., ext. 5.599 `retourrassurant`)
//
//  Julien : « quand j'appuie depuis VRM pour republier quelque chose, je veux que quand une action réussit, on reçoit le
//  pop-up ou une info […] et même quand ça réussit pas, dire un peu où ça en est », avec le petit robot ; puis, en voyant la
//  feuille (et sa croix VIDE) : « Tu peux juste faire le robot qui parle ».
//  LA VRAIE APP (`dist/`, `BANC_DIST`, la coque, la barre d'onglets, le vendeur inventé de _base-volume) ; une extension
//  INVENTÉE répond à l'app (ping, `etat`) avec les retours que le VRAI background.js publie (`etatPourApp().retours`, en vm).
//   A1  échec intact : UNE bulle à côté du robot (souci), role=alert, « Ton annonce est toujours en ligne. Rien n'a changé. »,
//       Réessayer ; la croix a un TRAIT VISIBLE (dessin ≥ 6 px, contraste avec la bulle) et 44 px ; aucun voile (le reste de
//       l'écran se touche) ; 390 : au-dessus de la barre d'onglets, sur aucun bouton plein ; 1512 : en bas à droite ;
//   A2  échec changé : « Reprendre » ; A3  pas su : « Je n'ai pas pu vérifier », le robot aux yeux éteints ;
//   A4  réussi prouvé : role=status, le robot sourit, la bulle part seule ;
//   A5  « en cours » et un geste AUTOMATIQUE ne sont jamais dits ;
//   A6  la croix ferme ; rechargée, l'app ne le redit pas ;
//   A8  trois retours : UNE bulle « 3 retours » qui se déplie ; Échap la ferme ;
//   A7  (pièces, esbuild) une commande de VRM : la phrase rassurante sous son état, et RIEN sans retour de l'extension.
//  ⚠️ (12 déc., notifs-iphone — Julien : « Le robot, ce n'est pas du tout ce que je veux », « comme quand je reçois un message »)
//  plus de robot : la bulle est une NOTIFICATION D'IPHONE EN HAUT (icône de VRM, « VRM · maintenant »). L'humeur se juge sur la
//  DONNÉE `data-retour-humeur` (souci, doute, content) ; la place : en haut, toute la largeur moins 8 px au téléphone, 380 px en
//  haut au centre de la zone de contenu à l'ordinateur (revue du 12 déc.) ; aucune tête de robot (`.vrm-robot`).
//  `SHOTS=<dossier>` (ou `--sortie=`) ; `VUES=tel,tel-sombre,ordi,ordi-sombre` ;
//  `MUTATION=croix` (le trait de la croix caché) ⇒ A1 doit être ROUGE ; `BANC_DIST=<dist d'avant>` ⇒ ROUGE (pas de bulle).
// ════════════════════════════════════════════════════════════════════════════
// ⚠️ (24 déc., Julien : « les pop-ups ne sont plus en Dynamic Island, ce sont des blocs en haut ») Le retour d'une action n'est
//   PLUS une carte du haut (`.n-retour-bulle`) : il passe par l'ÎLE (src/natif/ile.js, src/retourAction/RetoursAction.jsx
//   `ileDesRetours`). La FORME et la PLACE (A1 place, croix, entête, A8 la bulle « 3 retours ») sont jugées désormais par
//   scripts/bancs/ile-en-haut.cjs (P1 à P4) et scripts/audit-ile-en-haut.cjs (R) ; les contrôles de ce banc qui lisent
//   `[data-retour-bulle] .n-retour-*` sont à refaire sur l'île (les mots, l'issue et la porte n'ont pas changé).
'use strict';
require('./_porte-banc.cjs');
const { build } = require('esbuild');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), http = require('http');
const { faireFond } = require('../_fond-vm.cjs');
const B = require('./_bt-commun.cjs');
const R = path.join(__dirname, '..', '..');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || process.env.SHOTS || path.join(__dirname, 'captures', 'retours-app');
const VUES = (process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',').filter(Boolean);
const MUTATION = process.env.MUTATION || '';
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 400) : ''}`); } };

// Les retours tels que l'extension les publie (le vrai fond).
async function retoursPublies() {
  const f = faireFond({ connecte: '4242' });
  const c = f.ctx; c.notifierApp = async () => {};
  const E = (a, x) => c.echecRassurant(a, x);
  await c.publierRetour(E('republier', { code: 'reseau', etape: 'coffre', lu: { enLigne: true } }), { origine: 'app', cible: '5550001' });
  const a = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('republier', { code: 'reseau', etape: 'supprimee' }), { origine: 'app', cible: '5550002' });
  const b = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('republier', { code: 'reseau', etape: 'brouillon', lu: null }), { origine: 'app', cible: '5550003' });
  const d = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(c.reussiteRetour('prix', { prix: 49 }), { origine: 'app' });
  const e = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('prix', { code: 'reseau', prixAvant: 60, lu: { prix: 60 } }), { origine: 'app', cible: '5550004' });
  const p2 = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('message', { code: 'reseau' }), { origine: 'app' });
  const p3 = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(c.coursRetour('republier', { etape: 'brouillon' }), { origine: 'app' });
  const g = (await c.retoursPourApp()).slice(-1)[0];
  await c.publierRetour(E('prix', { code: 'reseau', prixAvant: 60, lu: { prix: 60 } }), { origine: 'auto' });
  const h = (await c.retoursPourApp()).slice(-1)[0];
  const plat = c.retourAPlat(E('prix', { code: 'refus', prixAvant: 60, prixVoulu: 49, lu: { prix: 60 } }));
  return { intact: a, change: b, inconnu: d, ok: e, cours: g, auto: h, plat, prix: p2, message: p3 };
}

const ENTREE = `
import React from 'react';
import { createRoot } from 'react-dom/client';
import './src/natif/index.js';
import { retoursAMontrer, lireRetoursVus } from './src/retourAction/aMontrer.js';
import { retourDeCommande } from './src/aDistance.js';
import { PhraseRetour } from './src/retourAction/RetoursAction.jsx';
function Banc() {
  const liste = JSON.parse(localStorage.getItem('banc_retours') || '[]');
  const montrer = retoursAMontrer(liste, lireRetoursVus());
  const cmd = JSON.parse(localStorage.getItem('banc_commande') || 'null');
  const r = cmd ? retourDeCommande(cmd) : null;
  return <main className="n-page" style={{ padding: 20, minHeight: '100vh', background: 'var(--n-fond)', color: 'var(--n-encre)' }}>
    <h1 style={{ fontSize: 28, margin: '8px 0 16px' }}>Aujourd’hui</h1>
    {cmd ? <p className="vrm-agir-issue vrm-mb-etat" data-banc-commande="" data-a-retour={r ? '1' : '0'}><span data-mb-mot="">Refusé par Vinted</span>{r ? <React.Suspense fallback={null}><PhraseRetour retour={r}/></React.Suspense> : null}</p> : null}
    <output data-montres="">{montrer.map((x) => x.id).join(',')}</output>
  </main>;
}
createRoot(document.getElementById('root')).render(<Banc/>);
`;


// ── L'extension inventée : elle répond « prête » (5.619.0) et donne son état, avec les retours posés par le banc ──
const extension = (pg) => pg.addInitScript(() => {
  const ID = 'abcdefghijklmnopabcdefghijklmnop', version = '5.619.0';
  try { localStorage.setItem('vrm_langue', 'fr'); localStorage.removeItem('vrm_conseils_appareil'); localStorage.setItem('vrm_banc_conseils', '1'); } catch (_) {}
  const etat = () => ({ ok: true, version, code: version, ext: ID, vrm: { ok: true, connecte: true, email: 'banc@vrm.test', user_id: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' }, cmds: {},
    retours: (() => { try { return JSON.parse(localStorage.getItem('banc_retours') || '[]'); } catch (_) { return []; } })() });
  window.addEventListener('message', (e) => {
    const d = e.data; if (e.source !== window || !d || typeof d !== 'object') return;
    if (d.__vmr === 'ping') window.postMessage({ __vmr: 'ready', version, canal: 'direct', id: ID }, '*');
    if (d.__vmr === 'authEtat') window.postMessage({ __vmr: 'authEtat:result', reqId: d.reqId, etat: { ok: true, connecte: true, expiree: false, email: 'banc@vrm.test', user_id: '0b0b0b0b-0b0b-4b0b-8b0b-0b0b0b0b0b0b' } }, '*');
    if (d.__vmr === 'etat') window.postMessage({ __vmr: 'etat:result', reqId: d.reqId, resp: etat() }, '*');
  });
});
// Poser des retours « publiés » puis le dire à l'app comme l'extension (`maj · retour-action`).
const publier = (pg, liste) => pg.evaluate((l) => { localStorage.setItem('banc_retours', JSON.stringify(l)); window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi: 'retour-action' } })); }, liste);

const LIRE = () => {
  const b = document.querySelector('[data-retour-bulle]');
  if (!b) return { bulle: null, couche: !!document.querySelector('.n-feuille-couche [data-retour]') };
  const p = b.querySelector('.n-retour-parole'), rp = p.getBoundingClientRect(), rb = b.getBoundingClientRect();
  const croix = b.querySelector('[data-retour-fermer]');
  const trait = croix && croix.querySelector('svg path');
  const tb = trait ? trait.getBoundingClientRect() : null;
  const visible = (el) => { if (!el) return false; const s = getComputedStyle(el); return s.display !== 'none' && s.visibility !== 'hidden' && Number(s.opacity) > 0.1; };
  const rgb = (c) => (String(c).match(/[\d.]+/g) || [0, 0, 0]).map(Number);
  const lum = (c) => { const m = rgb(c); return (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255; };
  const coul = trait ? getComputedStyle(trait).stroke : '';
  // (12 déc.) la parole n'a plus de fond propre : la carte entière (la bulle) porte le fond.
  const fondP = /rgba\(.*, 0\)$/.test(getComputedStyle(p).backgroundColor) ? getComputedStyle(b).backgroundColor : getComputedStyle(p).backgroundColor;
  const croixVue = !!(croix && trait && tb && tb.width >= 6 && tb.height >= 6 && visible(trait) && visible(trait.closest('svg')) && coul && coul !== 'none' && Math.abs(lum(coul) - lum(fondP)) > 0.3);
  const H = innerHeight, W = innerWidth;
  const barre = [...document.querySelectorAll('[data-n-onglets]')].map((x) => x.getBoundingClientRect()).filter((r) => r.height > 0 && r.top > H / 2).sort((a, c) => a.top - c.top)[0] || null;
  const pleins = [...document.querySelectorAll('.sb-btn-plein, [data-v4d-principal], .n-bouton[data-n-variante="plein"]')].filter((x) => x.getClientRects().length && !b.contains(x)).map((x) => x.getBoundingClientRect());
  const coupe = (a, c) => !(a.right <= c.left || c.right <= a.left || a.bottom <= c.top || c.bottom <= a.top);
  const centre = document.elementFromPoint(W / 2, H / 3);
  const lignes = [...b.querySelectorAll('.n-retour-ligne')].map((l) => ({ issue: l.getAttribute('data-retour'), etat: l.getAttribute('data-retour-etat') || '',
    quoi: ((l.querySelector('[data-retour-quoi]') || {}).textContent || '').replace(/\s/g, ' '), phrase: ((l.querySelector('[data-retour-rassure]') || {}).textContent || '').replace(/\s/g, ' '),
    geste: (l.querySelector('[data-retour-geste]') || {}).textContent || '', cleGeste: (l.querySelector('[data-retour-geste]') || { getAttribute: () => '' }).getAttribute('data-retour-geste') || '' }));
  return { bulle: { role: b.getAttribute('role'), n: Number(b.getAttribute('data-retour-n')), robot: ({ souci: 'souci', doute: 'passu', content: 'bien', regarde: 'afaire' })[b.getAttribute('data-retour-humeur')] || '', tete: !!b.querySelector('.vrm-robot, [data-robot-attitude]'), app: !!b.querySelector('[data-retour-app]'), entete: ((b.querySelector('[data-retour-entete]') || {}).textContent || '').trim(), haut: Math.round(rb.top),
    croixVue, croixH: croix ? croix.offsetHeight : 0, croixW: croix ? croix.offsetWidth : 0, gesteH: [...b.querySelectorAll('[data-retour-geste]')].map((x) => x.offsetHeight),
    compte: ((b.querySelector('[data-retour-compte]') || {}).textContent || '').trim(),
    place: { W, gauche: Math.round(rb.left), droite: Math.round(W - rb.right), bas: Math.round(H - rb.bottom), w: Math.round(rp.width) },
    surBarre: barre ? Math.round(Math.max(rp.bottom, rb.bottom) - barre.top) : null, surPlein: pleins.some((r) => coupe(r, rp) || coupe(r, rb)),
    voile: !!document.querySelector('.n-feuille-couche [data-retour], .n-voile:not([hidden])') && !!(centre && centre.closest('.n-feuille-couche')),
    centreLibre: !!(centre && !b.contains(centre) && !centre.closest('.n-feuille-couche')), lignes } };
};
async function attendre(pg, cond, max = 8000) {
  const fin = Date.now() + max; let e = null;
  while (Date.now() < fin) { e = await pg.evaluate(LIRE).catch(() => null); if (e && cond(e)) return e; await pg.waitForTimeout(80); }
  return e;
}

async function vraieApp(R0) {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  fs.mkdirSync(SORTIE, { recursive: true });
  try {
    for (const vue of VUES) {
      const nom = vue; const tel = /tel/.test(vue);
      const { pg, ctx, J } = await B.ouvrir(nav, vue, B.fabriquer({}));
      const photo = (n) => pg.screenshot({ path: path.join(SORTIE, `app-${tel ? 390 : 1512}-${/sombre/.test(vue) ? 'sombre' : 'clair'}-${n}.png`) });
      try {
        await extension(pg);
        if (MUTATION === 'croix') await pg.addInitScript(() => { const s = document.createElement('style'); s.textContent = '.n-retour-croix-trait{visibility:hidden!important}'; document.addEventListener('DOMContentLoaded', () => document.head.appendChild(s)); });
        await B.demarrer(pg, ICI, 'journee');
        // A1
        await publier(pg, [R0.intact]);
        await attendre(pg, (e) => e.bulle && e.bulle.lignes.length);
        await pg.waitForTimeout(500);   // l'arrivée (320 ms) finie : la place se mesure posée
        const a1 = await pg.evaluate(LIRE);
        const b1 = a1 && a1.bulle, l1 = b1 && b1.lignes[0];
        dit(!!l1 && l1.issue === 'echec' && l1.etat === 'intact' && /^La republication n’a pas abouti\./.test(l1.quoi) && l1.phrase === 'Ton annonce est toujours en ligne. Rien n’a changé.' && l1.cleGeste === 'reessayer' && b1.robot === 'souci' && b1.role === 'alert',
          `${nom} · A1 le robot (souci) parle : « …n'a pas abouti. » · « Ton annonce est toujours en ligne. Rien n'a changé. » · Réessayer, role=alert`, JSON.stringify(a1));
        dit(!!b1 && b1.croixVue && b1.croixH >= 44 && b1.croixW >= 44 && b1.gesteH.every((h) => h >= 36), `${nom} · A1 la croix a un trait VISIBLE et fait 44 px ; le geste ≥ 36 (cible 44)`, JSON.stringify(b1 && { v: b1.croixVue, h: b1.croixH, g: b1.gesteH }));
        dit(!!b1 && !b1.voile && b1.centreLibre && !a1.couche, `${nom} · A1 aucun voile, aucune feuille : le reste de l'écran se touche`, JSON.stringify(b1 && { voile: b1.voile, c: b1.centreLibre }));
        dit(!!b1 && b1.haut <= 20 && (tel ? b1.place.gauche >= 6 && b1.place.droite >= 6 && b1.place.gauche <= 10 : Math.abs((b1.place.gauche + (b1.place.W - b1.place.droite)) / 2 - (b1.place.W / 2 + 120)) <= 4 && b1.place.w <= 380),
          `${nom} · A1 place (12 déc.) : une notification en haut — ${tel ? 'toute la largeur moins 8 px' : 'au centre du contenu, ≤ 380 px'}`, JSON.stringify(b1 && { p: b1.place, haut: b1.haut }));
        dit(!!b1 && !b1.tete && b1.app && /VRM/.test(b1.entete) && /maintenant/.test(b1.entete), `${nom} · A1 (12 déc.) l’icône de VRM et « VRM · maintenant », aucune tête de robot`, JSON.stringify(b1 && { tete: b1.tete, app: b1.app, entete: b1.entete }));
        await photo('1-intact');
        // A6 la croix ferme ; rechargée, plus rien
        await pg.click('[data-retour-fermer]');
        const a6 = await attendre(pg, (e) => !e.bulle, 3000);
        dit(a6 && !a6.bulle, `${nom} · A6 la croix ferme la bulle`);
        await pg.reload({ waitUntil: 'domcontentloaded' }); await pg.waitForTimeout(4500);
        const a6b = await pg.evaluate(LIRE);
        dit(a6b && !a6b.bulle, `${nom} · A6 rechargée : l'app ne le redit pas`, JSON.stringify(a6b));
        // A2
        await publier(pg, [R0.intact, R0.change]);
        const a2 = await attendre(pg, (e) => e.bulle && e.bulle.lignes.some((l) => l.etat === 'change'));
        const l2 = a2 && a2.bulle && a2.bulle.lignes.find((l) => l.etat === 'change');
        dit(!!l2 && /touche Reprendre/.test(l2.phrase) && l2.cleGeste === 'reprendre' && a2.bulle.n === 1, `${nom} · A2 changé : « …touche Reprendre… » · Reprendre`, JSON.stringify(a2 && a2.bulle));
        await pg.waitForTimeout(450); await photo('2-change');
        await pg.click('[data-retour-fermer]'); await attendre(pg, (e) => !e.bulle, 3000);
        // A3
        await publier(pg, [R0.intact, R0.change, R0.inconnu]);
        const a3 = await attendre(pg, (e) => e.bulle && e.bulle.lignes.some((l) => l.etat === 'inconnu'));
        const l3 = a3 && a3.bulle && a3.bulle.lignes.find((l) => l.etat === 'inconnu');
        dit(!!l3 && /^Je n’ai pas pu vérifier\./.test(l3.phrase) && !/toujours en ligne/.test(l3.phrase) && a3.bulle.robot === 'passu', `${nom} · A3 pas su : « Je n'ai pas pu vérifier… », le robot aux yeux éteints`, JSON.stringify(a3 && a3.bulle));
        await pg.waitForTimeout(450); await photo('3-inconnu');
        await pg.click('[data-retour-fermer]'); await attendre(pg, (e) => !e.bulle, 3000);
        // A4
        await publier(pg, [R0.intact, R0.change, R0.inconnu, R0.ok]);
        const a4 = await attendre(pg, (e) => e.bulle && e.bulle.lignes.some((l) => l.issue === 'ok'));
        const l4 = a4 && a4.bulle && a4.bulle.lignes[0];
        dit(!!l4 && l4.quoi === 'Prix passé à 49 €' && a4.bulle.robot === 'bien' && a4.bulle.role === 'status' && !l4.geste, `${nom} · A4 réussi : « Prix passé à 49 € », le robot sourit, role=status`, JSON.stringify(a4 && a4.bulle));
        await pg.waitForTimeout(300); await photo('4-reussi');
        const a4b = await attendre(pg, (e) => !e.bulle, 8000);
        dit(a4b && !a4b.bulle, `${nom} · A4 la bulle d'un réussi part seule`);
        // A5
        await publier(pg, [R0.intact, R0.change, R0.inconnu, R0.ok, R0.cours, R0.auto]);
        await pg.waitForTimeout(2500);
        const a5 = await pg.evaluate(LIRE);
        dit(a5 && !a5.bulle, `${nom} · A5 « en cours » et un geste automatique : le robot ne dit rien`, JSON.stringify(a5));
        // A8
        await publier(pg, [R0.intact, R0.change, R0.inconnu, R0.ok, R0.cours, R0.auto, R0.prix, R0.message, Object.assign({}, R0.prix, { id: R0.prix.id + 'b', at: Date.now() })]);
        const a8 = await attendre(pg, (e) => e.bulle && e.bulle.n === 3);
        dit(!!a8 && a8.bulle && a8.bulle.lignes.length === 1 && /^3 retours/.test(a8.bulle.compte), `${nom} · A8 trois retours : UNE bulle « 3 retours », jamais une pile`, JSON.stringify(a8 && a8.bulle));
        await pg.click('[data-retour-compte]');
        const a8b0 = await attendre(pg, (e) => e.bulle && e.bulle.lignes.length === 3, 3000); await pg.waitForTimeout(300); const a8b = a8b0 && a8b0.bulle ? await pg.evaluate(LIRE) : a8b0;
        dit(a8b && a8b.bulle && a8b.bulle.lignes.length === 3 && a8b.bulle.haut <= 20, `${nom} · A8 « 3 retours » se déplie dans la même bulle, toujours à sa place`, JSON.stringify(a8b && a8b.bulle && { n: a8b.bulle.lignes.length, p: a8b.bulle.place, b: a8b.bulle.surBarre }));
        await pg.waitForTimeout(350); await photo('8-plusieurs');
        await pg.focus('[data-retour-fermer]'); await pg.keyboard.press('Escape');
        const a8c = await attendre(pg, (e) => !e.bulle, 3000);
        dit(a8c && !a8c.bulle, `${nom} · A8 Échap ferme la bulle`);
        dit(!J.erreurs.filter((x) => /pageerror/.test(x)).length, `${nom} · aucune erreur JS`, J.erreurs.slice(0, 2).join(' | '));
      } catch (err) { dit(false, `${nom} · le banc a levé`, String(err && err.stack || err)); }
      await ctx.close().catch(() => {});
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
}

// ── A7 (pièces) : la phrase d'une commande de VRM (Agir, EtatEnvoi ⇒ PhraseRetour), montée seule par esbuild ──
const LIRE7 = () => {
  const ph = document.querySelector('[data-banc-commande] [data-retour-rassure]');
  return { commande: ph ? ph.textContent.replace(/\s/g, ' ') : null, aRetour: (document.querySelector('[data-banc-commande]') || { getAttribute: () => '' }).getAttribute('data-a-retour') };
};
async function pieces(R0) {
  const res = await build({ stdin: { contents: ENTREE, loader: 'jsx', resolveDir: R }, bundle: true, write: false, format: 'iife', outdir: '/tmp/vrm-retours-banc', entryNames: 'banc', external: ['/brands/*', '/fonts/*', '/*.svg', '/*.png'], loader: { '.png': 'dataurl', '.svg': 'dataurl', '.woff2': 'dataurl' }, define: { 'process.env.NODE_ENV': '"production"', 'import.meta.env.DEV': 'false', 'import.meta.env.PROD': 'true', 'import.meta.env.MODE': '"production"' }, logLevel: 'error' });
  const js = res.outputFiles.find((f) => f.path.endsWith('.js')).text;
  const css = (res.outputFiles.find((f) => f.path.endsWith('.css')) || { text: '' }).text;
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>@layer vrm-natif, vrm-v3;${css}</style></head><body><div id="root"></div><script>${js.replace(/<\/script/g, '<\\/script')}</script></body></html>`;
  const serveur = http.createServer((q, r) => { r.setHeader('content-type', 'text/html; charset=utf-8'); r.end(html); });
  await new Promise((ok) => serveur.listen(0, '127.0.0.1', ok));
  const base = 'http://127.0.0.1:' + serveur.address().port;
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  try {
    const ctx = await nav.newContext({ viewport: { width: 390, height: 844 }, locale: 'fr-FR' });
    const pg = await ctx.newPage(); const erreurs = []; pg.on('pageerror', (e) => erreurs.push(String(e && e.message)));
    const poser = async (cmd) => { await pg.goto(base); await pg.evaluate((c) => { localStorage.setItem('vrm_langue', 'fr'); localStorage.setItem('banc_retours', '[]'); localStorage.setItem('banc_commande', JSON.stringify(c)); }, cmd); await pg.reload(); await pg.waitForTimeout(400); };
    await poser(Object.assign({ id: 'cmd_dist_banc0001', etat: 'refuse' }, R0.plat));
    let a7 = null; for (let i = 0; i < 50 && !(a7 && a7.commande); i++) { a7 = await pg.evaluate(LIRE7); await pg.waitForTimeout(80); }
    dit(a7 && a7.commande === 'Ton prix n’a pas changé : 60 €.', `pièces · A7 la commande de VRM dit l'état relu : « Ton prix n'a pas changé : 60 €. »`, JSON.stringify(a7));
    await poser({ id: 'cmd_dist_banc0002', etat: 'fait' });
    const a7b = await pg.evaluate(LIRE7);
    dit(a7b && a7b.aRetour === '0' && a7b.commande === null, `pièces · A7 une commande sans retour de l'extension ⇒ aucune phrase devinée`, JSON.stringify(a7b));
    dit(erreurs.length === 0, `pièces · aucune erreur de page`, erreurs.join(' | '));
    await ctx.close();
  } finally { await nav.close(); serveur.close(); }
}

(async () => {
  const R0 = await retoursPublies();
  if (!process.env.SANS_APP) await vraieApp(R0);
  if (!process.env.SANS_PIECES) await pieces(R0);
  console.log(`\n${ko ? '❌' : '✅'} retours-app : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}${MUTATION ? ' — MUTATION=' + MUTATION : ''}`);
  process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
