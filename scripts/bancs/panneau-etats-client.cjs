#!/usr/bin/env node
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  LE PANNEAU CHEZ QUELQU'UN D'AUTRE (27 déc., dernier passage avant l'ouverture)
//  Le vrai panneau sur le vrai fond (_pont-panneau.cjs), dans les états d'un nouveau client : déconnecté de Vinted, pause 429,
//  vérification demandée, base muette, compte neuf lu et vide, compte pas encore lu, quota du mois fini. Chaque état doit être VRAI et dire quoi faire.
//  BANC_EXT=<arbre>/vinted-sync-extension : le code d'avant. Données inventées.
// ════════════════════════════════════════════════════════════════════════════
const path = require('path');
const { chromium } = require('playwright');
const P = require('./_pont-panneau.cjs');
let ko = 0; const dit = (c, m, d) => { console.log((c ? '  ✅ ' : '  ❌ ') + m + (c || !d ? '' : ' — ' + String(d).replace(/\s+/g, ' ').slice(0, 260))); if (!c) ko++; };
(async () => {
  const R = await import(path.join(__dirname, '..', '..', 'api', '_lib', 'plan-regle.js'));
  const N = Date.now(), iso = (t) => new Date(t).toISOString();
  const abo = (plan, fini) => ({ ok: true, plan, obligatoire: true, droits: R.droitsDuPlan(plan), ouvertes: ['vinted', 'ebay'], comptesVinted: { plafond: 1, utilises: 1 },
    quotas: plan === 'gratuit' ? Object.fromEntries(['republication', 'favori', 'offre'].map((k) => [k, { plafond: 5, utilise: fini ? 5 : 0, periode: 'mois', cle: '2026-12' }])) : null });
  const vide = { main: {} }; for (const [t, p] of [['listings', { items: [], pagination: { total_entries: 0 } }], ['orders_sold', { my_orders: [] }], ['orders_purchased', { my_orders: [] }], ['inbox', { conversations: [] }]]) vide[`harvest_555_${t}`] = { type: t, capturedAt: iso(N - 6e5), nItems: 0, domain: 'www.vinted.fr', payload: p };
  const nav = await chromium.launch({ executablePath: process.env.VRM_CHROMIUM_PATH || '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server', '--disable-dev-shm-usage'] });
  const jouer = async (o, plan, fini, faire) => {
    o.store = Object.assign({ vrmChoixComptes: { 111: { choix: 'oui', at: 1 }, 555: { choix: 'oui', at: 1 } } }, o.store || {});
    let w = null; o.vrm = async (q) => (q.mode === 'abonnement' ? { status: 200, body: abo(plan, fini) } : w ? w.sv.vrm(q) : null);
    w = await P.monde(o); const t = await P.ouvrir(nav, w, { scheme: 'dark' }); await t.montrer(); await t.pg.waitForTimeout(1500);
    const lire = (s) => t.pg.evaluate((q) => { const r = document.getElementById('vrm-badge').shadowRoot, e = q ? r.querySelector(q) : r.querySelector('.carte'); return e ? (e.innerText || e.textContent || 'vu') + (e.href ? ' ' + e.href : '') : ''; }, s);
    const page = async (k) => { await t.pg.evaluate((q) => { const e = document.getElementById('vrm-badge').shadowRoot.querySelector(`.side6 .nav6[data-onglet-b="${q}"]`); if (e) e.click(); }, k); await t.pg.waitForTimeout(700); };
    await faire(lire, page); dit(!t.erreurs.length, '   aucune erreur de page', t.erreurs.join(' | ')); await t.fermer();
  };
  await jouer({ connecte: null, lignes: { main: {} } }, 'extension', false, async (l) => { dit(/vinted\.fr\/member\/signup/.test(await l('[data-connecter-vinted]')), 'déconnecté de Vinted : le geste « Connecte-toi à Vinted »', await l()); });
  await jouer({ store: { vrmPauseVinted: { jusqua: N + 9e5, statut: 429, depuis: N, niveau: 1 } } }, 'extension', false, async (l, p) => { dit(/reprise à \d/.test(await l('[data-etat-panneau="pause"]')), 'pause 429 : dite dans l’accueil, avec l’heure', await l('[data-page]')); await p('messages'); dit(!!(await l('[data-etat-panneau="pause"]')), 'pause 429 : dite aussi dans Messages'); });
  await jouer({ store: { vrmCaptcha: { 111: { depuis: N - 6e4, quoi: 'captcha' } } } }, 'extension', false, async (l) => { const x = await l('[data-etat-panneau="captcha"]'); dit(/vérification/.test(x) && /Réponds/.test(x), 'vérification demandée : dite, avec le geste', x); });
  await jouer({ lectureKO: () => true }, 'extension', false, async (l) => { dit(/ne répond pas/.test(await l('[data-etat-panneau="base"]')), 'base muette : « VRM ne répond pas », pas « pas encore lu » seul'); dit(!/au moins 0/.test(await l()), 'jamais « au moins 0 »'); });
  await jouer({}, 'extension', false, async (l) => { dit(!(await l('[data-etat-panneau]')), 'tout va bien : aucune bande', await l('[data-etat-panneau]')); });
  await jouer({ connecte: '555', lignes: vide }, 'extension', false, async (l, p) => {
    await p('ventes'); dit(/Aucune vente/.test(await l('[data-ventes="0"]')), 'compte neuf lu : « Aucune vente », pas « pas encore lue »', await l('[data-ventes="0"]'));
    await p('messages'); dit(/Aucune conversation/.test(await l('[data-messages="0"]')), 'compte neuf lu : « Aucune conversation »', await l('[data-messages="0"]'));
    await p('annonces'); dit(/sur ce compte/.test(await l('[data-annonces-filtre="0"]')), 'compte neuf lu : aucune annonce « sur ce compte », pas « pour ce filtre »', await l('[data-annonces-filtre="0"]')); });
  await jouer({ connecte: '555', lignes: { main: {} } }, 'gratuit', false, async (l, p) => { dit(/première fois/.test(await l('[data-etat-panneau="neuf"]')), 'compte pas encore lu : la première lecture est dite', await l());
    await p('annonces'); dit(/pas encore lues/.test(await l('[data-annonces-filtre="0"]')) && !/0/.test(await l('[data-ann-n]')), 'compte pas encore lu : jamais « 0 article »', await l('[data-ann-n]')); });
  await jouer({ lignes: { main: { vinted_offres_auto: true } } }, 'gratuit', true, async (l) => { const x = await l('[data-mz-auto="offres"]'); dit(/Quota atteint/.test(x), 'quota fini : l’automatisation allumée dit « Quota atteint », pas « Allumé »', x); });
  await nav.close(); console.log(ko ? `\n${ko} contrôle(s) en échec` : '\nLe panneau dit vrai chez un nouveau client.'); process.exit(ko ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
