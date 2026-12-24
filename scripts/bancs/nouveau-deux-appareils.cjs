process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));
require('./_porte-banc.cjs');
'use strict';
// ══════════════════════════════════════════════════════════════════════════════
//  « NOUVEAU » ENTRE DEUX APPAREILS (23 déc. 2026, src/vu/) — Julien : « je suis sur mon téléphone, je l'éteins, je rallume sur
//  mon ordi 1 h après : toutes les nouvelles choses doivent être surlignées et mises en avant ».
//  DEUX contextes de navigateur (un iPhone 390 tactile, un ordinateur 1512) sur LE MÊME nuage servi : la ligne `main` à la vraie
//  forme (`data.vrm_captes_vus` = { v, depuis, vus }) GARDE ce que chaque appareil écrit (`garderEcritures`), le journal de
//  l'extension est une ligne `capte_journal_{navigateur}` ({ e: [{ p, c, s, id, t }] }, projection `e:data->e`). Données
//  inventées (base de démonstration v4), vrai `dist/`.
//    D0 l'ordinateur la veille : Messages ouvert un instant (il garde ce qu'il a vu de l'écran, rien n'est noté vu) ;
//    A  le téléphone voit des conversations (≥ 1 s à l'écran) ⇒ notées vues dans le nuage ; puis il s'éteint ;
//       pendant ce temps l'extension range une vente (le journal) ;
//    A1 l'ordinateur rallumé : la diode « Nouveau » de Messages ne compte plus ce que le téléphone a vu ;
//    B1 la vente rangée pendant l'absence allume la diode de Ventes à l'ouverture (écran jamais calculé ici) ;
//    C  l'ordinateur RESTÉ OUVERT : le téléphone voit d'autres conversations ⇒ la diode de l'ordinateur baisse au signal du
//       nuage (l'événement distant), sans recharger ;
//    D  une lecture du nuage RATÉE (la ligne `main` refuse) : au milieu de la session, rien ne s'éteint ni ne s'allume ; à
//       l'ouverture, aucune diode (jamais le nombre d'hier), aucune marque, rien d'écrit ; le journal illisible ne change rien ;
//    A2/B2 l'ordinateur ouvre Messages : ce que le téléphone a vu n'est pas surligné, le reste l'est (teinte de la rangée).
//  `SHOTS=<dossier>` : les captures. Une prise du verrou des bancs par lancement (flock /tmp/claude-0/verrous/banc.lock).
// ══════════════════════════════════════════════════════════════════════════════
const path = require('path');
const P = require('./design-passe.cjs');
const J = require('./_comme-julien.cjs');
const B = require('./_base-messages-stock.cjs');
const pw = require(path.join(__dirname, '..', '..', 'node_modules', 'playwright'));
const URL = () => `http://localhost:${P.PORT}`;
let ko = 0;
const dire = (ok, l) => { if (!ok) ko++; console.log(`${ok ? '✅' : '❌'} ${l}`); };
const cap = async (pg, nom) => { if (process.env.SHOTS) await pg.screenshot({ path: path.join(process.env.SHOTS, nom + '.png') }).catch(() => {}); };

const HIER = Date.now() - 86400e3;
const UID_VINTED = J.COMPTES[0].uid;
const b = J.base();
b.garderEcritures = true;
b.main[0].data.vrm_captes_vus = { v: 1, depuis: { emails: HIER, messages: HIER, retraits: HIER, ventes: Date.now() - 30 * 86400e3, annonces: HIER, favoris: HIER, achats: HIER, expedier: HIER }, vus: {} };
const registreNuage = () => JSON.parse(JSON.stringify((b.main[0].data || {}).vrm_captes_vus || null));

async function ouvrir(nav, { W, tab, etat = null }) {
  const tel = W < 600;
  const o = await P.ouvrir(nav, { W, sombre: true, dsf: 1, b, url: '/manifest.webmanifest', api: B.apiVolume, ls: J.ls(), vignette: J.vignette,
    contexte: { ...(J.contexte(W, pw) || {}), ...(etat ? { storageState: etat } : {}), ...(tel ? {} : { viewport: { width: 1512, height: 950 } }) } });
  await o.pg.goto(`${URL()}/?tab=${tab}`, { waitUntil: 'domcontentloaded' }).catch(() => {});
  await P.pret(o.pg);
  return o;
}
const marques = (pg, genre) => pg.evaluate((g) => [...document.querySelectorAll(`[data-nouveau="${g}"]`)].map((m) => {
  const r = m.getBoundingClientRect(); const h = m.closest('[data-vrm-nouveau]');
  let haut = 0, bas = innerHeight;
  for (let p = m.parentElement; p; p = p.parentElement) { const o = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(o.overflowY)) { const q = p.getBoundingClientRect(); haut = Math.max(haut, q.top); bas = Math.min(bas, q.bottom); } }
  const vu = Math.min(r.bottom, bas) - Math.max(r.top, haut);
  return { id: m.getAttribute('data-nouveau-id'), phase: m.getAttribute('data-nouveau-phase'), visible: r.width > 0 && vu >= r.height * 0.99, hote: h ? h.getAttribute('data-vrm-nouveau') : '' };
}), genre);
const diode = (pg, ecran) => pg.evaluate((e) => { const d = document.querySelector(`[data-nav-nouveaux="${e}"]`); return d ? Number(d.getAttribute('data-n')) : 0; }, ecran);
// (24 déc., navigation par espaces) Ventes de Vinted est DANS l'espace Vinted : en tête, la diode du site (`compteEspace`).
const diodeVentes = async (pg) => Math.max(await diode(pg, 'ventes'), await diode(pg, 'vinted'), await diode(pg, 'vinted:ventes'));
const signalNuage = (pg) => pg.evaluate(() => { window.dispatchEvent(new CustomEvent('vrm:neuf', { detail: { quoi: [{ quoi: 'nuage' }] } })); });
const vusMessages = () => { const r = registreNuage(); return new Set(r && r.vus && r.vus.messages ? Object.keys(r.vus.messages) : []); };
const attendre = async (f, ms = 12000) => { const t0 = Date.now(); for (;;) { const v = await f(); if (v || Date.now() - t0 > ms) return v; await new Promise((r) => setTimeout(r, 300)); } };

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await pw.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });
  try {
    // ── D0 l'ordinateur la veille : Messages ouvert en arrière-plan, l'état de l'appareil gardé (rien n'est vu) ──
    let etatOrdi;
    {
      const o = await ouvrir(nav, { W: 1512, tab: 'journee' });
      // Un coup d'œil sans regard : la page est « cachée » (onglet en arrière-plan) — rien n'est noté vu, quelle que soit la
      // lenteur de la machine (la règle ne note jamais vu une page cachée).
      await o.pg.addInitScript(() => { try { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); } catch (_) {} });
      await o.pg.goto(`${URL()}/?tab=messages`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await o.pg.waitForSelector('[data-nouveau="messages"]', { timeout: 25000 }).catch(() => {});
      etatOrdi = await o.ctx.storageState();
      const m = await marques(o.pg, 'messages');
      dire(m.length >= 10, `D0 l'ordinateur la veille : ${m.length} conversations portent « Nouveau »`);
      await o.ctx.close().catch(() => {});
      dire(vusMessages().size === 0, `D0 rien n'est noté vu par ce passage éclair (${vusMessages().size})`);
    }
    // ── A le téléphone voit des conversations ⇒ notées vues dans le nuage, puis il s'éteint ──
    let V = new Set();
    {
      const o = await ouvrir(nav, { W: 390, tab: 'messages' });
      await o.pg.waitForSelector('[data-nouveau="messages"]', { timeout: 25000 }).catch(() => {});
      const m0 = await marques(o.pg, 'messages');
      await cap(o.pg, 'deux-appareils-1-telephone-avant');
      await o.pg.waitForTimeout(1600);
      V = await attendre(async () => { const s = vusMessages(); return s.size ? s : null; }, 15000) || new Set();
      const visibles = m0.filter((x) => x.visible).map((x) => x.id);
      dire(V.size > 0 && visibles.every((id) => V.has(id)), `A le téléphone a vu ${visibles.length} conversations ⇒ ${V.size} notées vues DANS LE NUAGE`);
      dire(V.size < m0.length, `A celles hors de l'écran du téléphone restent nouvelles (${m0.length - V.size})`);
      await cap(o.pg, 'deux-appareils-2-telephone-apres');
      await o.ctx.close().catch(() => {});
    }
    // Pendant que le téléphone est éteint, l'extension (un Chrome) range une vente : le journal.
    b.rows.push({ id: 'capte_journal_00000000000000aa', data: { e: [{ p: 'vinted', c: UID_VINTED, s: 'ventes', id: '8800000001', t: Date.now() - 20 * 60e3 }] } });

    const totalConv = 14;
    // ── A1 / B1 l'ordinateur rallumé, sur Aujourd'hui (Messages et Ventes pas encore ouverts) ──
    const o = await ouvrir(nav, { W: 1512, tab: 'journee', etat: etatOrdi });
    await o.pg.waitForTimeout(2500);
    const nMsg = await attendre(async () => { const n = await diode(o.pg, 'messages'); return n === totalConv - V.size ? n : null; }, 8000) ?? await diode(o.pg, 'messages');
    await cap(o.pg, 'deux-appareils-3-ordinateur-ouverture');
    dire(nMsg === totalConv - V.size, `A1 vu sur le téléphone ⇒ plus compté sur l'ordinateur : la diode de Messages dit ${nMsg} (attendu ${totalConv - V.size}, pas ${totalConv})`);
    const nVentes = await attendre(async () => { const n = await diodeVentes(o.pg); return n >= 1 ? n : null; }, 8000) ?? 0;
    dire(nVentes >= 1, `B1 la vente rangée pendant que le téléphone était éteint allume Ventes à l'ouverture (diode ${nVentes})`);

    // ── C l'ordinateur reste ouvert ; le téléphone voit d'autres conversations ──
    {
      const t = await ouvrir(nav, { W: 390, tab: 'messages' });
      await t.pg.waitForSelector('[data-nouveau="messages"]', { timeout: 25000 }).catch(() => {});
      // Faire défiler la liste jusqu'au bout, pause à chaque écran (≥ 1 s : vu).
      for (let i = 0; i < 6; i++) { await t.pg.mouse.wheel(0, 500); await t.pg.evaluate(() => { const l = [...document.querySelectorAll('*')].filter((e) => e.scrollHeight > e.clientHeight + 40 && /(auto|scroll)/.test(getComputedStyle(e).overflowY)); for (const e of l) e.scrollTop += 500; window.scrollBy(0, 500); }); await t.pg.waitForTimeout(1300); }
      await attendre(async () => vusMessages().size > V.size, 15000);
      await t.pg.waitForTimeout(2500);
      await t.ctx.close().catch(() => {});
    }
    const V2 = vusMessages();
    dire(V2.size > V.size, `C le téléphone a vu ${V2.size - V.size} conversations de plus (nuage : ${V2.size})`);
    // Le signal de la veille (« nuage » a changé) ; la relecture peut céder le pas à un envoi en cours (relireNuage) : comme la sonde
    // de 60 s de l'app, on redonne le signal toutes les 3 s, 30 s au plus.
    let nTour = 0;
    const nC = await attendre(async () => { if (nTour++ % 10 === 0) await signalNuage(o.pg); const n = await diode(o.pg, 'messages'); return n === totalConv - V2.size ? n : null; }, 30000) ?? await diode(o.pg, 'messages');
    await cap(o.pg, 'deux-appareils-4-ordinateur-ouvert');
    dire(nC === totalConv - V2.size, `C l'ordinateur resté ouvert suit le nuage : diode ${nMsg} → ${nC} (attendu ${totalConv - V2.size})`);

    // ── D au milieu de la session : la relecture du nuage échoue ⇒ rien ne change ──
    {
      const avant = registreNuage();
      b.refuser = /id=eq\.main\b/;
      // un autre appareil a tout vu (le nuage le dit) — mais l'ordinateur ne peut pas le lire
      const r = registreNuage(); r.vus.messages = r.vus.messages || {};
      const tout = await o.pg.evaluate(() => { try { const l = JSON.parse(localStorage.getItem('vrm_captes_listes') || 'null'); return l && l.l && l.l.messages ? l.l.messages.items.map((x) => x[0]) : []; } catch (_) { return []; } });
      for (const id of tout) r.vus.messages[id] = Date.now();
      b.main[0].data.vrm_captes_vus = r;
      await signalNuage(o.pg); await o.pg.waitForTimeout(3000);
      const nD = await diode(o.pg, 'messages');
      dire(nD === nC, `D relecture ratée au milieu de la session : la diode ne bouge pas (${nC} → ${nD})`);
      b.refuser = null;
      let k = 0;
      const nD2 = await attendre(async () => { if (k++ % 10 === 0) await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:actualiser', { detail: {} }))); const n = await diode(o.pg, 'messages'); return n === 0 ? 0 : null; }, 30000);
      dire(nD2 === 0 || tout.length === 0, `D la base revient : tout vu ailleurs ⇒ la diode s'éteint (${nD2 == null ? await diode(o.pg, 'messages') : nD2})`);
      b.main[0].data.vrm_captes_vus = avant;   // on remet l'état d'avant (la suite de A2/B2)
      await o.pg.evaluate(() => window.dispatchEvent(new CustomEvent('vrm:actualiser', { detail: {} })));
      await o.pg.waitForTimeout(2500);
    }

    // ── A2 / B2 l'ordinateur ouvre Messages ──
    {
      const vusAvant = vusMessages();
      await o.pg.goto(`${URL()}/?tab=messages`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      // Les marques se relèvent pendant que la liste se pose (toutes les 150 ms, 8 s) : une rangée vue ≥ 1 s par l'ordinateur est
      // notée vue puis s'efface — une seule image prise après coup ne la voit plus.
      const vuesM = new Map();
      for (let i = 0; i < 53; i++) { for (const x of await marques(o.pg, 'messages')) if (!vuesM.has(x.id)) vuesM.set(x.id, x); await o.pg.waitForTimeout(150); }
      const m = [...vuesM.values()];
      await cap(o.pg, 'deux-appareils-5-ordinateur-messages');
      const ids = new Set(m.map((x) => x.id));
      dire([...V2].every((id) => !ids.has(id)), `A2 aucune des ${V2.size} conversations vues sur le téléphone n'est surlignée sur l'ordinateur`);
      // Les jamais vues : surlignées à l'ouverture (celles que l'ordinateur voit ≥ 1 s sont ensuite notées vues par LUI, c'est la règle).
      const U = (await o.pg.evaluate(() => { try { const l = JSON.parse(localStorage.getItem('vrm_captes_listes') || 'null'); return l && l.l && l.l.messages ? l.l.messages.items.map((x) => x[0]) : []; } catch (_) { return []; } })).filter((id) => !V2.has(id));
      // (la liste est fenêtrée : une rangée pas encore montée n'a pas de marque ; le menu, lui, les a comptées — C/D ci-dessus)
      const notesIci = [...vusMessages()].filter((id) => !vusAvant.has(id));
      dire(U.length === totalConv - V2.size && (m.length >= 1 || U.every((id) => !notesIci.includes(id))) && m.every((x) => U.includes(x.id)) && notesIci.every((id) => ids.has(id)) && m.every((x) => x.hote === '1' || x.hote === 'vu'), `B2 les jamais vues (${U.length}) sont surlignées à l'ouverture, et elles seules (rangée teintée) : ${m.length} marques montées, ${JSON.stringify(m.slice(0, 3).map((x) => x.hote))}`);
      if (o.erreurs.length) dire(false, `erreurs de page (ordinateur) : ${o.erreurs.slice(0, 2).join(' | ')}`);
      await o.ctx.close().catch(() => {});
    }

    // ── D à l'ouverture : la ligne `main` illisible ⇒ aucune diode, aucune marque, rien d'écrit ──
    {
      const avant = JSON.stringify(registreNuage());
      b.refuser = /id=eq\.main\b/;
      const x = await ouvrir(nav, { W: 1512, tab: 'journee', etat: etatOrdi });
      await x.pg.waitForTimeout(3500);
      const nD = await diode(x.pg, 'messages');
      await cap(x.pg, 'deux-appareils-6-nuage-illisible');
      dire(nD === 0, `D nuage illisible à l'ouverture : aucune diode (pas le nombre d'hier) — Messages ${nD}`);
      await x.pg.goto(`${URL()}/?tab=messages`, { waitUntil: 'domcontentloaded' }).catch(() => {});
      await x.pg.waitForTimeout(6000);
      const m = await marques(x.pg, 'messages');
      dire(m.length === 0, `D nuage illisible : aucune ligne surlignée (${m.length})`);
      dire(JSON.stringify(registreNuage()) === avant, 'D nuage illisible : le registre du nuage n’est pas touché');
      await x.ctx.close().catch(() => {});
      b.refuser = null;
    }
    // ── D le journal de l'extension illisible : rien d'allumé de plus, le reste inchangé ──
    {
      b.refuser = /capte_journal/;
      const x = await ouvrir(nav, { W: 1512, tab: 'journee', etat: etatOrdi });
      await x.pg.waitForTimeout(3500);
      const nV = await diodeVentes(x.pg), nM = await diode(x.pg, 'messages');
      dire(nV === 0 && nM === totalConv - vusMessages().size, `D journal illisible : Ventes ${nV} (rien d'allumé sur un doute), Messages ${nM} (inchangé)`);
      await x.ctx.close().catch(() => {});
      b.refuser = null;
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(ko ? `❌ nouveau-deux-appareils : ${ko} rouge(s)` : '✅ nouveau-deux-appareils : tout est vert');
  process.exit(ko ? 1 : 0);
})();
