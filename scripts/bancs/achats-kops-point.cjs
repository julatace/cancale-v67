require('./_porte-banc.cjs');
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
//  KOPS : LE POINT RELAIS DE CHAQUE ACHAT DANS ACHATS ET « À RETIRER » (21 déc. 2026, lot kops-tout)
//  Julien : « on capte également les points relais, enfin, on capte absolument tout de Kops ».
//  Base INVENTÉE (dépôt public) : la ligne `harvest_{uid}_achats_tiers_t3` telle que l'extension la range désormais
//  (scripts/audit-kops-tout-capter.cjs) — un achat Kops à retirer dans une CONSIGNE (n° de suivi, code, point en morceaux,
//  vendeur, autres champs) et un achat Kops payé, pas encore expédié, SANS n° de suivi, avec son point relais.
//  Mesures RENDUES (data-*), vue tableau, feuille « Suivi du colis » :
//    Q1 l'achat à retirer : « Arrive à » connu, source outil, sorte consigne, SON point (nom, code postal) ;
//    Q2 l'achat payé sans n° : « Arrive à » connu dès la commande, source outil, sorte relais, SON point ;
//    Q3 « Détails » : lu dans Kops, le vendeur, tout ce que Kops montre (ses autres champs) ;
//    Q4 l'achat Kops « prêt à retirer » (sans e-mail du transporteur) est sous « À retirer », jamais « À vérifier » (21 déc.) ;
//    Q5 aucune erreur de page, aucun défilement horizontal.
//  `BANC_DIST=<dist d'avant>` le juge sur l'ancien build (il DOIT rougir) ; `SHOTS=` les captures.
// ═════════════════════════════════════════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium, UID } = P;
const SHOTS = process.env.SHOTS || process.env.BANC_SHOTS || path.join(os.tmpdir(), 'banc-achats-kops-point');
fs.mkdirSync(SHOTS, { recursive: true });
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARG = liste('VUES', '390,1512').map(Number);
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const attendre = async (pg, f, ms = 40000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(300); } return false; };
const H = 3600e3, J = 24 * H;
const iso = (d) => new Date(Date.now() + d).toISOString();
const K1 = { tx: '7400000001', items: ['74000011'], titre: 'Nike Dunk banc consigne 42', compte: 'achat_lea', compteId: '900000101', prixC: 6500, totalC: 7020, devise: 'EUR', nb: 1,
  codeStatut: 'ready_for_pickup', groupe: 'ready_for_pickup', formulation: 'Colis disponible au point relais', transporteur: 'Mondial Relay', suivi: 'MR00001111', codeRetrait: '481516',
  point: 'Locker Banc Gare', adressePoint: '3 place de la Gare Banc, 75010 Paris', ruePoint: '3 place de la Gare Banc', cpPoint: '75010', villePoint: 'Paris', typePoint: 'consigne', livraison: 'consigne',
  idPoint: 'FR-01234', horairesPoint: 'Lun-Dim 06:00-23:00', transporteurPoint: 'Mondial Relay', etapeSuivi: 'Disponible au Point Relais', vendeur: 'vendeuse_exemple', vendeurId: '61000001',
  commandee: iso(-4 * J), expediee: iso(-3 * J), disponible: iso(-5 * H), limite: iso(5 * J), etatLuLe: iso(-H), vuLe: iso(-H),
  autres: { autocoprule: 'regle_banc', purchaselatencyms: 840, isbundle: false, kopsscore: 7 } };
const K2 = { tx: '7400000002', items: ['74000012'], titre: 'Adidas Samba banc relais 41', compte: 'achat_lea', compteId: '900000101', prixC: 5200, totalC: 5690, devise: 'EUR', nb: 1,
  codeStatut: 'paid', groupe: 'preparation', formulation: 'Payée', transporteur: 'Relais Colis',
  point: 'Tabac Banc', adressePoint: '5 avenue Banc, 69002 Lyon', ruePoint: '5 avenue Banc', cpPoint: '69002', villePoint: 'Lyon', typePoint: 'relais', livraison: 'relais', idPoint: 'RC77',
  commandee: iso(-1 * J), etatLuLe: iso(-H), vuLe: iso(-H) };
const photo = (tx) => `https://images1.vinted.net/t/k${tx}/f800/p.jpeg`;
function baseApp() {
  const b = base();
  b.rows.push({ id: `harvest_${UID}_achats_tiers_t3`, data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(-H), n: 2, nComptes: 1,
    achats: Object.fromEntries([K1, K2].map((a) => ['tx:' + a.tx, { ...a, cle: 'tx:' + a.tx, photo: photo(a.tx) }])),
    comptes: { 'id:900000101': { pseudo: 'achat_lea', id: '900000101', etat: '', pays: 'FR', actif: true, nbCommandes: 57 } }, ecartes: {} } });
  return b;
}
async function monter(nav, W, b) {
  const o = await ouvrir(nav, { W, sombre: true, b, url: '/?tab=achats', dsf: W < 600 ? 2 : 1 });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); localStorage.removeItem('vrm_filtres_achats'); localStorage.removeItem('vrm_achats_onglet');
    localStorage.setItem('vrm_achats_vue', 'tableau'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); localStorage.setItem('vrm_achats_vue_v2', '1'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await o.pg.waitForSelector('.vrm-main', { timeout: 30000 }).catch(() => {});
  return o;
}
const releve = () => {
  const vis = (e) => !!e && e.getClientRects().length > 0;
  const c = [...document.querySelectorAll('[data-ak-suivi] [data-arrive-a], [data-fd-arrive-a][data-arrive-a], [data-fd-arrive-a] [data-arrive-a]')].filter(vis).pop(); if (!c) return null;
  const t = (s) => ((c.querySelector(s) || {}).textContent || '').trim();
  return { etat: c.getAttribute('data-arrive-a'), sorte: c.getAttribute('data-aa-sorte') || '', source: c.getAttribute('data-aa-source') || '', nom: t('[data-aa-nom]'), adresse: t('[data-aa-adresse]') };
};
async function ouvrirSuivi(pg, tx) {
  await pg.evaluate(() => { const b = document.querySelector('[data-ak-onglet="toutes"]'); if (b && b.getAttribute('aria-selected') !== 'true') b.click(); }).catch(() => {});
  await pg.waitForTimeout(500);
  const vu = await attendre(pg, (t) => { const e = document.querySelector(`[data-achat-tx="${t}"] [data-ak-geste="suivi"]`); if (!e) { document.querySelectorAll('[data-tt-voir-plus]').forEach((b) => b.click()); return false; } e.scrollIntoView({ block: 'center' }); e.click(); return true; }, 15000, String(tx));
  if (!vu) return false;
  return attendre(pg, () => !!document.querySelector('[data-ak-suivi] [data-arrive-a]'), 10000);
}
// Téléphone : la vitrine (rangées par paquets, « Voir plus » ; chaque segment du haut essayé) puis la fiche de l'achat.
async function ouvrirFiche(pg, tx) {
  const segs = await pg.evaluate(() => [...document.querySelectorAll('[role="tab"], [data-av-segment], [data-ak-onglet], [data-av3-tuile]')].filter((e) => e.getClientRects().length).length);
  for (let i = -1; i < segs; i++) {
    if (i >= 0) { await pg.evaluate((k) => { const l = [...document.querySelectorAll('[role="tab"], [data-av-segment], [data-ak-onglet], [data-av3-tuile]')].filter((e) => e.getClientRects().length); if (l[k]) l[k].click(); }, i); await pg.waitForTimeout(700); }
    const vu = await attendre(pg, (t) => {
      const e = document.querySelector(`[data-av-rangee-tx="${t}"] .apt-ouvrir, button[data-av-rangee-tx="${t}"], .ak-carte-tel[data-achat-tx="${t}"] .n-ct-ouvrir, [data-av-tuile="${t}"] .ra-zone, [data-av-tuile="${t}"] .n-v3-ligne-corps, [data-achat-tx="${t}"]`);
      if (!e) { document.querySelectorAll('[data-av-plus]').forEach((b) => b.click()); return false; }
      e.scrollIntoView({ block: 'center' }); e.click(); return true; }, 5000, String(tx));
    if (vu && await attendre(pg, () => !!document.querySelector('[data-fd-arrive-a] [data-arrive-a], [data-fd-arrive-a][data-arrive-a], [data-ak-suivi] [data-arrive-a]'), 8000)) return true;
  }
  return false;
}
async function fermer(pg) { await pg.keyboard.press('Escape').catch(() => {}); await attendre(pg, () => !document.querySelector('[data-ak-suivi]'), 5000); }

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] }).catch(() => chromium.launch({ args: ['--no-sandbox'] }));
  try {
    for (const W of LARG) {
      console.log(`\n── Achats · point Kops · ${W} · sombre`);
      const { ctx, pg, erreurs } = await monter(nav, W, baseApp());
      await attendre(pg, () => !!document.querySelector('[data-achats-tableau], [data-achat-tx]'), 45000);
      await pg.waitForTimeout(1500);
      await pg.screenshot({ path: path.join(SHOTS, `achats-${W}.png`) });
      const tel = W < 600;
      // Q4 (téléphone, l'écran qu'il voit : la vitrine d'Achats) — l'achat Kops « prêt à retirer » est une rangée COMPTÉE de la
      // section « À retirer » (data-av-compte="1"), avec SON code, pas une rangée « à vérifier ». Puis le tableau (Q1-Q4 ci-dessous).
      if (tel) {
        await pg.evaluate(() => { const b = document.querySelector('[data-av3-tuile="retirer"]'); if (b) b.click(); });
        await pg.waitForTimeout(900);
        const rv = await pg.evaluate((t) => { const e = [...document.querySelectorAll(`[data-av-rangee-tx="${t}"]`)].find((x) => x.getClientRects().length); return e ? { compte: e.getAttribute('data-av-compte'), code: (e.getAttribute('data-av-rangee-code') || '').replace(/\s/g, ''), verif: e.getAttribute('data-av-verif-raison') || '', date: e.getAttribute('data-av-date') || '', lue: !!e.querySelector('[data-av-limite-texte="lue"]') } : null; }, K1.tx);
        dit(rv && rv.compte === '1' && rv.code === K1.codeRetrait && !rv.verif && /^\d{4}-\d{2}-\d{2}/.test(rv.date) && rv.lue, `Q4 (vitrine) l'achat Kops « prêt à retirer » compté sous « À retirer », SON code (${rv && rv.code}), SA date limite lue (${rv && rv.date}), jamais « à vérifier » (${rv && rv.verif})`, rv);
        await pg.screenshot({ path: path.join(SHOTS, `vitrine-retirer-${W}.png`) });
      }
      // Q1
      // (v25) Au téléphone, toucher un colis à retirer ouvre « Au comptoir » (le grand code), pas la fiche : SON point se lit en tête de son groupe
      // (nom court, adresse entière) puis au comptoir. La fiche « Arrive à » reste jugée en Q2 (en livraison) et sur l'ordinateur.
      if (tel) {
        const g = await pg.evaluate((t) => { const e = [...document.querySelectorAll(`[data-av-rangee-tx="${t}"]`)].find((x) => x.getClientRects().length); let n = e; while (n && !/\d{5}/.test(n.innerText || '')) n = n.parentElement; const txt = n ? n.innerText.replace(/\s+/g, ' ') : ''; const b = e && e.querySelector('.apt-ouvrir'); if (b) b.click(); return { txt: txt.slice(0, 200), points: n ? (n.innerText.match(/\b\d{5}\s+\S+/g) || []).length : 0 }; }, K1.tx);
        await pg.waitForSelector('[data-gc]', { timeout: 10000 }).catch(() => {});
        const c = await pg.evaluate(() => { const e = document.querySelector('[data-gc]'); return e ? e.innerText.replace(/\s+/g, ' ') : ''; });
        dit(/Banc Gare/.test(g.txt) && /3 Place de la Gare Banc, 75010 Paris/i.test(g.txt) && g.points === 1 && /Banc Gare/.test(c) && c.replace(/\s/g, '').includes(K1.codeRetrait) && /consigne/i.test(c), `Q1 à retirer : SON point de Kops en tête de groupe (adresse entière), puis au comptoir avec son code`, { g, c });
        await pg.screenshot({ path: path.join(SHOTS, `comptoir-k1-${W}.png`) });
        await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(700);
        await pg.evaluate(() => { const b = document.querySelector('[data-av3-tuile="route"]'); if (b) b.click(); }); await pg.waitForTimeout(900);
      }
      let vu = tel ? false : await ouvrirSuivi(pg, K1.tx); await pg.waitForTimeout(500);
      const c1 = vu ? await pg.evaluate(releve) : null;
      if (!tel) dit(c1 && c1.etat === 'connu' && c1.source === 'outil' && c1.sorte === 'consigne' && /Locker Banc Gare/i.test(c1.nom) && /75010/.test(c1.adresse), `Q1 à retirer : SON point de Kops (« ${c1 && c1.nom} · ${c1 && c1.adresse} », ${c1 && c1.source}, ${c1 && c1.sorte})`, c1);
      if (vu) {
        await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-ak-suivi] [data-arrive-a], [data-fd-arrive-a]')].pop(); if (e) e.scrollIntoView({ block: 'center' }); });
        await pg.screenshot({ path: path.join(SHOTS, `suivi-k1-${W}.png`) });
        await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-ak-suivi] [data-arrive-a], [data-fd-arrive-a]')].pop(); const b = e && e.querySelector('[data-aa-action="details"]'); if (b) b.click(); });
        await pg.waitForTimeout(400);
        const det = await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-ak-suivi] [data-arrive-a], [data-fd-arrive-a]')].pop(); return e ? { d: [...e.querySelectorAll('[data-aa-d]')].map((x) => x.getAttribute('data-aa-d')), autres: [...e.querySelectorAll('[data-aa-autre]')].map((x) => x.getAttribute('data-aa-autre')), source: ((e.querySelector('[data-aa-d="source"] dd') || {}).textContent || '') } : null; });
        dit(det && det.source === 'Kops' && det.d.includes('vendeur') && det.d.includes('id') && det.d.includes('horaires') && det.autres.includes('autocoprule'), `Q3 « Détails » : lu dans ${det && det.source}, vendeur, n° et horaires du point, ${det && det.autres.length} autre(s) champ(s) de Kops`, det);
        await pg.evaluate(() => { const e = [...document.querySelectorAll('[data-aa-details]')].pop(); if (e) e.scrollIntoView({ block: 'center' }); });
        await pg.screenshot({ path: path.join(SHOTS, `suivi-k1-details-${W}.png`) });
        if (tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); } else await fermer(pg);
      }
      // Q2
      if (tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); }
      vu = tel ? await ouvrirFiche(pg, K2.tx) : await ouvrirSuivi(pg, K2.tx); await pg.waitForTimeout(500);
      const c2 = vu ? await pg.evaluate(releve) : null;
      dit(c2 && c2.etat === 'connu' && c2.source === 'outil' && c2.sorte === 'relais' && /Tabac Banc/i.test(c2.nom) && /69002/.test(c2.adresse), `Q2 payé, sans n° de suivi : SON point dès la commande (« ${c2 && c2.nom} · ${c2 && c2.adresse} »)`, c2);
      if (vu) { await pg.screenshot({ path: path.join(SHOTS, `suivi-k2-${W}.png`) }); if (tel) { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(600); } else await fermer(pg); }
      // Q4 — (21 déc., décision de Julien) un achat que Kops dit « prêt à retirer » (ready_for_pickup), sans e-mail ni ligne du
      // transporteur, est « À retirer » — pas « À vérifier » : l'état « au point » lu par l'outil sur CET achat (son n° de
      // transaction) est la preuve d'arrivée (§5). Jugé sur l'onglet où tombe la ligne de l'achat (data-*), jamais un libellé.
      // (un onglet absent — « À vérifier » vide n'est pas montré — ne contient pas la ligne : rien n'est cliqué, réponse « non »)
      // (v25) la fiche se juge sur le VRAI écran du téléphone (la vitrine) ; l'ancien tableau, que plus personne n'ouvre, n'est posé qu'ici, pour Q4.
      if (tel) {
        await pg.evaluate(() => { try { localStorage.setItem('vrm_achats_vue_tel_v3', '1'); localStorage.setItem('vrm_achats_vue_tel_v4', '1'); localStorage.setItem('vrm_achats_vue_tel', 'tableau'); window.dispatchEvent(new Event('vrm:achats-vue')); } catch (_) {} });
        await attendre(pg, () => !!document.querySelector('[data-achats-tableau], [data-ak-onglet]'), 15000);
        await pg.waitForTimeout(900);
      }
      const ongletDe = async (o) => { const la = await pg.evaluate((x) => { const b = document.querySelector(`[data-ak-onglet="${x}"]`); if (b) b.click(); return !!b; }, o); if (!la) return false; await pg.waitForTimeout(900);
        return pg.evaluate((t) => [...document.querySelectorAll(`[data-achat-tx="${t}"]`)].some((e) => e.getClientRects().length), K1.tx); };
      const enVerif = await ongletDe('averifier');
      const enRetirer = await ongletDe('retirer');
      dit(enRetirer && !enVerif, `Q4 l'achat Kops « prêt à retirer » est sous « À retirer » (${enRetirer ? 'oui' : 'non'}), pas sous « À vérifier » (${enVerif ? 'oui' : 'non'})`, { enRetirer, enVerif });
      await pg.screenshot({ path: path.join(SHOTS, `a-retirer-${W}.png`) });
      const deb = await pg.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      dit(deb <= 0, `Q5 aucun défilement horizontal (${deb})`);
      dit(!erreurs.length, `Q5 aucune erreur de page (${erreurs.length})`, erreurs);
      await ctx.close();
    }
  } catch (e) { dit(false, 'le banc a levé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ko ? '❌' : '✅'} achats-kops-point : ${ok} vert(s), ${ko} rouge(s) — captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
