// ════════════════════════════════════════════════════════════════════════════
//  RELIER UN ACHAT : LE LIEN EST ENREGISTRÉ POUR DE BON (1er déc. 2026)
//
//  Julien : « je veux que quand on relie les achats ça soit bien enregistré ».
//  Récit et mesures : docs/passation/2026-12-01-relier-achats-enregistre.md.
//  Base À ÉTAT et à la vraie forme (`_base-ecritures.cjs` : PATCH conditionnel
//  sur `data.rev`, garde-fou 017) ; un compte, douze ventes et leurs douze achats
//  arrivés, TOUS INVENTÉS (aucune `fx/`). Les liens sont posés À L'ÉCRAN : Ventes
//  ⋯ ▸ « Relier en série », « Relier » puis « Oui » (la feuille « Lier à un achat »).
//
//   S  série de 10 : dix « Oui » ⇒ dix liens en base (ligne `main`,
//      `vinted_sale_overrides[tx].buyFromId` = le n° de SON achat, par identité) ;
//   R  rechargé : les dix sont encore là (navigateur ET base) ;
//   B  un autre appareil ouvert ensuite les a (son navigateur, lu du nuage) ;
//   X  l'extension écrit ensuite (une vente à expédier et un achat neufs dans les
//      lignes `harvest_*`), l'app les relit : les dix liens restent, la vente neuve
//      reçoit son N° ;
//   A  Achats ▸ « N achats arrivés sans vente · Les relier en série » : trois liens ;
//   P  retour à Ventes (l'écran resté monté AVANT ces liens) : « + prix » sur la vente
//      à expédier ⇒ son prix en base ET les liens posés depuis Achats restent (la
//      cause mesurée : une carte d'écran périmée réécrite en entier) ;
//   T  deux onglets relient chacun une vente (le 2ᵉ ouvert AVANT le 1er lien) :
//      les deux liens en base ;
//   F  la base REFUSE l'écriture : la pilule dit « Pas enregistré » + « Réessayer »
//      (jamais la coche) ; la panne levée, « Réessayer » ⇒ le lien en base.
//
//  §6.1 : rouge sur le build d'avant (`BANC_DIST=<dist de main>`), vert après ;
//  mutation : `BANC_MUTATION=garde` (la garde des liens et le réveil des écrans éteints dans la page) ⇒ rouge.
//  Lancer : NODE_OPTIONS="--require $PWD/scripts/bancs/_porte-banc.cjs" node scripts/bancs/relier-enregistre.cjs
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_meta.cjs');
const H = require('./_base-ecritures.cjs');
const sc = require('./_scenario-colis.cjs');
const fs = require('node:fs'), path = require('node:path'), os = require('node:os');
const CAPT = process.env.SHOTS || path.join(os.tmpdir(), 'vrm-bancs', 'relier-enregistre');
fs.mkdirSync(CAPT, { recursive: true });
let ko = 0, ok = 0;
const dit = (c, m, d) => { if (c) ok++; else ko++; console.log((c ? 'OK  ' : 'KO  ') + m + (!c && d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); return c; };
const SEUL = (process.env.BANC_SEUL || '').split(',').filter(Boolean);
const joue = (x) => !SEUL.length || SEUL.includes(x);
const MUTATION = process.env.BANC_MUTATION || '';   // 'garde' : la garde des liens éteinte dans la page

const UID = '3150002222';
const J = 86400e3, NOW = Date.now();
const iso = (ms) => new Date(ms).toISOString();
const MODELES = ['Adidas Handball Spezial bleu', 'Nike Air Force 1 blanc', 'Salomon XT-6 noir', 'Asics Gel Kayano 14 argent', 'New Balance 550 vert', 'Nike Dunk Low panda',
  'Adidas Samba beige', 'Puma Suede classic noir', 'Nike Air Max 90 rouge', 'Asics Novablast 4 bleu', 'Saucony Triumph 21 gris', 'New Balance 9060 rose',
  'Adidas Gazelle vert', 'Nike Pegasus 41 orange', 'Salomon Speedcross 6 kaki', 'Reebok Club C blanc'];
const TAILLES = ['38', '39', '40', '41', '42', '43', '44', '45', '36', '37', '46', '47', '38', '39', '40', '41'];
// Une vente (finalisée, il y a 20 à 31 j : aucune n'attend de N°) et SON achat arrivé 15 j avant, au même modèle.
const VENTES = MODELES.map((m, i) => ({ ...sc.ordre({ tx: String(96100001 + i), titre: `${m} taille ${TAILLES[i]}`, prix: 60 + i, statut: sc.STATUT_FINAL, dateMs: NOW - (20 + i) * J }), size_title: TAILLES[i] }));
const ACHATS = MODELES.map((m, i) => ({ ...sc.ordre({ tx: String(91100001 + i), conv: String(97100001 + i), titre: `${m} ${TAILLES[i]}`, prix: 20 + i, statut: sc.STATUT_FINAL, dateMs: NOW - (35 + i) * J }), size_title: TAILLES[i] }));
const ACHAT_DE = new Map(VENTES.map((v, i) => [v.transaction_id, ACHATS[i].transaction_id]));
// Ce que l'extension écrira ensuite (X) : une vente À EXPÉDIER (elle reçoit un N°) et un achat neuf.
const VENTE_NEUVE = sc.ordre({ tx: '96199999', titre: 'Nike Vomero 5 gris taille 42', prix: 80, statut: sc.STATUT_AEXP, tus: 'needs_action', dateMs: NOW - 3600e3 });
const VENTE_NEUVE2 = sc.ordre({ tx: '96199998', titre: 'Adidas Campus 00s gris taille 40', prix: 70, statut: sc.STATUT_AEXP, tus: 'needs_action', dateMs: NOW - 1800e3 });
const ACHAT_NEUF = sc.ordre({ tx: '91199999', conv: '97199999', titre: 'Nike Vomero 5 gris 42', prix: 30, statut: sc.STATUT_RELAIS, dateMs: NOW - 2 * J });

function fabriquer() {
  const at = '2026-11-01T10:00:00.000Z';
  return H.creerBase({
    accounts: [{ id: 1, vinted_user_id: UID, login: 'boutique_banc', domain: 'www.vinted.fr', updated_at: iso(NOW - 600e3), created_at: iso(NOW - 90 * J) }],
    lignes: [
      // Deux anciennes paires numérotées (vendues, hors ligne) : la numérotation automatique ne part que si des fiches existent.
      { id: 'main', data: { vinted_dark: false, vinted_annonce_numeros: { 7100000001: { numero: '1', title: 'Ancienne paire 1', numberedAt: iso(NOW - 80 * J) }, 7100000002: { numero: '2', title: 'Ancienne paire 2', numberedAt: iso(NOW - 80 * J) } }, vinted_sale_overrides: {}, vinted_used_numeros: ['1', '2'], vinted_buyprice_by_num: {},
        vrm_bienvenue_vue: { at }, vrm_visite_vue: { at }, vrm_je_vends: { choix: 'sneakers', at }, vrm_configuration: { etat: 'fait', at, statut: null, version: 1 },
        vrm_parcours: { etat: 'fini', at }, vrm_bilan_minute: { vu: at, fin: 'vu' }, vrm_plateformes_affichees: { sites: ['vinted'], at }, vrm_numerotation: { version: 2, archive: 'B', coupure: '2026-10-09T00:00:00Z' } } },
      { id: `harvest_${UID}_orders_sold`, data: { capturedAt: iso(NOW - 120e3), nItems: VENTES.length, payload: { my_orders: VENTES } } },
      { id: `harvest_${UID}_orders_purchased`, data: { capturedAt: iso(NOW - 120e3), nItems: ACHATS.length, payload: { my_orders: ACHATS } } },
      { id: `harvest_${UID}_listings`, data: { capturedAt: iso(NOW - 120e3), nItems: 0, payload: { items: [], pagination: { total_entries: 0 } } } },
      { id: `harvest_${UID}_profile`, data: { capturedAt: iso(NOW - 120e3), payload: { user: { id: Number(UID), login: 'boutique_banc' } } } },
    ],
  });
}
// Les liens d'une ligne `main` : { tx de la vente → n° de l'achat } (fiches ET ventes).
const liensDe = (d) => {
  const out = {};
  for (const [tx, e] of Object.entries((d && d.vinted_sale_overrides) || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out[tx] = String(e.buyFromId);
  for (const [id, e] of Object.entries((d && d.vinted_annonce_numeros) || {})) if (e && e.buyFromId != null && String(e.buyFromId) !== '') out['f:' + id] = String(e.buyFromId);
  return out;
};
const liensLocaux = (pg) => pg.evaluate(() => { const o = {}; try { const v = JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}') || {}; for (const [tx, e] of Object.entries(v)) if (e && e.buyFromId) o[tx] = String(e.buyFromId); } catch (_) { return null; } return o; });
// Tous les liens posés sont JUSTES : la vente porte l'achat de SON modèle (jamais un autre).
const justes = (l) => Object.entries(l).filter(([tx]) => ACHAT_DE.has(tx)).every(([tx, a]) => ACHAT_DE.get(tx) === a);
const n = (l) => Object.keys(l).length;

const sansToasts = async (pg) => { await pg.keyboard.press('Escape').catch(() => {}); await pg.waitForTimeout(200); };
const attendrePg = async (pg, f, ms = 15000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await pg.evaluate(f, arg).catch(() => false)) return true; await pg.waitForTimeout(250); } return false; };
const ouvrirVentes = async (pg, url) => {
  await pg.goto(url + '/?tab=ventes', { waitUntil: 'domcontentloaded' });
  return attendrePg(pg, () => document.querySelectorAll('[data-vt-relier="libre"]').length > 0, 40000);
};
// Ventes ⋯ ▸ « Relier en série », puis `combien` fois « Relier » + « Oui » sur la meilleure proposition.
async function serie(pg, combien) {
  await pg.evaluate(() => window.scrollTo(0, 0));
  await pg.locator('[data-vn-plus]').first().click({ timeout: 8000 }).catch(() => {});
  if (!await attendrePg(pg, () => !!document.querySelector('[data-vn-serie-relier]'), 8000)) return { ouvert: false, faits: 0 };
  await pg.locator('[data-vn-serie-relier]').first().click();
  let faits = 0;
  for (let k = 0; k < combien + 6 && faits < combien; k++) {
    if (!await attendrePg(pg, () => !!document.querySelector('[data-la-serie]') && !!document.querySelector('[data-la-grille] [data-la-achat]'), 15000)) break;
    await pg.waitForTimeout(300);
    const s = await pg.evaluate(() => ({ serie: (document.querySelector('[data-la-serie]') || { getAttribute: () => '' }).getAttribute('data-la-serie'), best: !!document.querySelector('[data-la-meilleure] [data-la-relier]') }));
    if (!s.best) { await pg.locator('[data-la-passer]').click().catch(() => {}); await pg.waitForTimeout(600); continue; }
    await pg.locator('[data-la-meilleure] [data-la-relier]').click(); await pg.waitForTimeout(250);
    await pg.locator('[data-la-oui]').click({ timeout: 5000 }).catch(() => {});
    faits++;
    await attendrePg(pg, (a) => { const x = document.querySelector('[data-la-serie]'); return !x || x.getAttribute('data-la-serie') !== a; }, 10000, s.serie);
  }
  await pg.locator('[data-relier-fermer]').first().click({ timeout: 3000 }).catch(() => {});
  await pg.waitForTimeout(500);
  return { ouvert: true, faits };
}
// Un seul lien (la 1re vente qui a une meilleure proposition), par la même série — rend le tx relié ou ''.
async function unLien(pg) {
  const avant = await liensLocaux(pg);
  const r = await serie(pg, 1);
  await pg.waitForTimeout(800);
  const apres = await liensLocaux(pg) || {};
  return { ...r, tx: Object.keys(apres).find((t) => !(avant || {})[t]) || '' };
}

(async () => {
  const srv = await H.serveur(process.env.BANC_PORT || 0);
  const nav = await H.lancer();
  const base = fabriquer();
  const init = {};
  const errs = [];
  // La mutation : le correctif éteint dans la page (la garde des liens ET le réveil des autres écrans).
  const mut = async (ctx) => { if (MUTATION === 'garde') await ctx.addInitScript(() => { globalThis.__vrmSansGardeLiens = true; globalThis.__vrmSansReveilVentes = true; }); };
  try {
    const A = await H.appareil(nav, base, { nom: 'A', init }); await mut(A.ctx);
    const pA = await A.ouvrir('A'); errs.push(pA.errs);
    const okV = await ouvrirVentes(pA.pg, srv.url);
    dit(okV, 'Ventes s\'ouvre, les ventes sans achat sont là');

    // ── S : série de 10 ─────────────────────────────────────────────────────
    if (joue('S') || joue('R') || joue('B') || joue('X')) {
      const r = await serie(pA.pg, 10);
      dit(r.ouvert, 'S Ventes ⋯ ▸ « Relier en série » s\'ouvre');
      dit(r.faits === 10, `S dix « Relier » + « Oui » faits à l'écran (${r.faits})`);
      await H.attendre(() => n(liensDe(H.dataMain(base))) >= 10, 15000);
      await pA.pg.waitForTimeout(2500);
      const l = liensDe(H.dataMain(base));
      await pA.pg.screenshot({ path: path.join(CAPT, 'S-apres-serie.png') });
      dit(n(l) === 10, `S dix liens en base (${n(l)})`, l);
      dit(justes(l), 'S chaque vente porte l\'achat de SON modèle (par identité)', l);
      const loc = await liensLocaux(pA.pg);
      dit(loc && n(loc) === 10, `S et dix dans le navigateur (${loc ? n(loc) : 'illisible'})`);
    }
    // ── X : l'extension écrit ensuite les lignes d'achats et de ventes ─────
    if (joue('X')) {
      const avant = liensDe(H.dataMain(base));
      const sold = base.lignes.get(`harvest_${UID}_orders_sold`), purch = base.lignes.get(`harvest_${UID}_orders_purchased`);
      sold.data = { ...sold.data, capturedAt: iso(Date.now()), nItems: VENTES.length + 1, payload: { my_orders: [VENTE_NEUVE, ...VENTES] } };
      purch.data = { ...purch.data, capturedAt: iso(Date.now()), nItems: ACHATS.length + 1, payload: { my_orders: [ACHAT_NEUF, ...ACHATS] } };
      sold.updated_at = purch.updated_at = iso(Date.now());
      // Le signal que le pont de l'extension envoie après une capture (`vrm:ext` · maj) : TOUS les écrans montés relisent
      // (Ventes et sa section « À expédier », montées AVANT les liens — sans rechargement).
      const t0 = Date.now();
      await pA.pg.evaluate((uid) => { for (const quoi of ['ventes', 'achats']) window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi, uid } })); }, UID);
      await attendrePg(pA.pg, () => /Vomero/.test(document.body.innerText), 20000);
      await H.attendre(() => { const o = (H.dataMain(base) || {}).vinted_sale_overrides || {}; return !!(o['96199999'] && o['96199999'].numero); }, 15000);
      await pA.pg.waitForTimeout(4000);
      const neuve = ((H.dataMain(base) || {}).vinted_sale_overrides || {})['96199999'];
      dit(!!(neuve && neuve.numero), `X la vente neuve de l'extension est relue et reçoit son N° (${neuve && neuve.numero})`);
      if (n(liensDe(H.dataMain(base))) !== n(avant)) console.log('    écritures de main depuis X : ' + H.ecrituresMain(base, t0).map((e) => e.page + ':' + e.meth + '→' + e.resultat).join(', '));
      const l = liensDe(H.dataMain(base));
      const loc = await liensLocaux(pA.pg);
      dit(Object.keys(avant).every((k) => l[k] === avant[k]), `X après les écritures de l'extension : les ${n(avant)} liens restent en base (${n(l)})`, { perdus: Object.keys(avant).filter((k) => l[k] !== avant[k]) });
      dit(loc && Object.keys(avant).filter((k) => !k.startsWith('f:')).every((k) => loc[k] === avant[k]), 'X … et dans le navigateur');
      await pA.pg.screenshot({ path: path.join(CAPT, 'X-apres-extension.png') });
    }
    // ── A : « N achats arrivés sans vente · Les relier en série » (Achats), l'écran Ventes resté monté derrière ─────────
    if (joue('A') || joue('Y') || joue('P')) {
      const avant = liensDe(H.dataMain(base));
      // Dans l'app (sans recharger) : la barre ▸ Achats. Ventes reste montée (écran gardé), avec SA carte des ventes.
      await pA.pg.evaluate(() => { const x = [...document.querySelectorAll('a, button, [role="tab"], [role="link"]')].find((e) => e.getClientRects().length && /^\s*Achats\s*\d*\s*$/.test(e.textContent || '')); if (x) x.click(); });
      const vu = await attendrePg(pA.pg, () => !!document.querySelector('[data-achats-serie]'), 30000);
      dit(vu, `A Achats ▸ « N achats arrivés sans vente · Les relier en série »`);
      let faits = 0;
      if (vu) {
        await pA.pg.locator('[data-achats-serie]').first().click();
        for (let k = 0; k < 10 && faits < 3; k++) {
          if (!await attendrePg(pA.pg, () => !!document.querySelector('[data-la-serie-achats] [data-la-relier]'), 15000)) break;
          await pA.pg.waitForTimeout(300);
          const best = await pA.pg.locator('[data-la-serie-achats] [data-la-meilleure] [data-la-relier]').count();
          const avantTx = await pA.pg.evaluate(() => (document.querySelector('[data-relier-achat]') || { getAttribute: () => '' }).getAttribute('data-relier-achat'));
          if (!best) { await pA.pg.locator('[data-la-passer]').first().click().catch(() => {}); await pA.pg.waitForTimeout(700); continue; }
          await pA.pg.locator('[data-la-serie-achats] [data-la-meilleure] [data-la-relier]').first().click(); await pA.pg.waitForTimeout(250);
          await pA.pg.locator('[data-la-oui]').first().click({ timeout: 5000 }).catch(() => {});
          faits++;
          await attendrePg(pA.pg, (a) => { const x = document.querySelector('[data-relier-achat]'); return !x || x.getAttribute('data-relier-achat') !== a; }, 10000, avantTx);
        }
        await pA.pg.locator('[data-relier-fermer]').first().click({ timeout: 3000 }).catch(() => {});
      }
      await H.attendre(() => n(liensDe(H.dataMain(base))) >= n(avant) + faits, 12000);
      await pA.pg.waitForTimeout(2500);
      const l = liensDe(H.dataMain(base));
      await pA.pg.screenshot({ path: path.join(CAPT, 'A-achats-serie.png') });
      dit(faits === 3 && n(l) === n(avant) + 3 && justes(l), `A trois achats reliés depuis Achats, en base (${n(avant)} → ${n(l)})`, l);
      // Y — toujours sur Achats : l'extension capte une 2ᵉ vente à expédier ; tous les écrans montés relisent les ventes
      // (Achats, ses colis, « À retirer ») et la numérotent — leurs cartes des ventes réécrites ne retirent aucun lien.
      if (joue('Y') || joue('P')) {
        const avantY = liensDe(H.dataMain(base));
        const sold = base.lignes.get(`harvest_${UID}_orders_sold`);
        sold.data = { ...sold.data, capturedAt: iso(Date.now()), nItems: sold.data.payload.my_orders.length + 1, payload: { my_orders: [VENTE_NEUVE2, ...sold.data.payload.my_orders] } }; sold.updated_at = iso(Date.now());
        const t0 = Date.now();
        await pA.pg.evaluate((uid) => { for (const quoi of ['ventes', 'achats']) window.dispatchEvent(new CustomEvent('vrm:ext', { detail: { type: 'maj', quoi, uid } })); }, UID);
        await H.attendre(() => { const o = (H.dataMain(base) || {}).vinted_sale_overrides || {}; return !!(o['96199998'] && o['96199998'].numero); }, 20000);
        await pA.pg.waitForTimeout(4000);
        const lY = liensDe(H.dataMain(base));
        const o2 = ((H.dataMain(base) || {}).vinted_sale_overrides || {})['96199998'];
        dit(!!(o2 && o2.numero), `Y la 2ᵉ vente captée est relue sur Achats et reçoit son N° (${o2 && o2.numero})`);
        dit(Object.keys(avantY).every((k) => lY[k] === avantY[k]), `Y les ${n(avantY)} liens restent en base (${n(lY)})`, { perdus: Object.keys(avantY).filter((k) => lY[k] !== avantY[k]), ecritures: H.ecrituresMain(base, t0).map((e) => e.page + ':' + e.meth + '→' + e.resultat).join(', ') });
      }
      // Retour à Ventes, dans l'app : l'écran gardé reprend.
      await pA.pg.evaluate(() => { const x = [...document.querySelectorAll('a, button, [role="tab"], [role="link"]')].find((e) => e.getClientRects().length && /^\s*Ventes\s*\d*\s*$/.test(e.textContent || '')); if (x) x.click(); });
      await attendrePg(pA.pg, () => !!document.querySelector('[data-vt-plus-prix]'), 20000);
      await pA.pg.waitForTimeout(1500);
    }
    // ── P : retour à Ventes (l'écran monté AVANT les liens d'Achats) : « + prix » sur une vente libre ───────────
    if (joue('P')) {
      const avant = liensDe(H.dataMain(base));
      const t0 = Date.now();
      // La ligne : celle d'une vente libre (pas une vente à expédier, qui a un N°) ; son n° se lit par son TITRE inventé, unique ici.
      const titre = await pA.pg.evaluate(() => {
        for (const b of document.querySelectorAll('[data-vt-plus-prix]')) {
          if (!b.getClientRects().length) continue;
          let r = b; for (let i = 0; i < 10 && r && !/taille \d+/.test(r.textContent || ''); i++) r = r.parentElement;
          const t = r ? ((r.textContent || '').match(/([A-Z][^\n]*? taille \d+)/) || [])[1] || '' : '';
          if (!t || /Vomero|Campus/.test(t)) continue;
          b.scrollIntoView({ block: 'center' }); b.click(); return t;
        }
        return '';
      });
      const vente = VENTES.find((v) => titre && titre.includes(v.title));
      const cible = vente ? vente.transaction_id : '';
      let tape = false;
      if (cible && await attendrePg(pA.pg, () => !!document.querySelector('[data-vt-prix-champ]'), 6000)) {
        const ch = pA.pg.locator('[data-vt-prix-champ]').first();
        await ch.fill('30'); await ch.press('Enter'); tape = true;
      }
      dit(tape, `P « + prix » sur une vente libre de Ventes (${cible}) : il tape 30 €`);
      await H.attendre(() => { const o = ((H.dataMain(base) || {}).vinted_sale_overrides || {})[cible]; return !!(o && /30/.test(String(o.buyPrice || ''))); }, 10000);
      await pA.pg.waitForTimeout(2500);
      const l = liensDe(H.dataMain(base));
      const o = ((H.dataMain(base) || {}).vinted_sale_overrides || {})[cible] || {};
      await pA.pg.screenshot({ path: path.join(CAPT, 'P-prix-tape.png') });
      dit(/30/.test(String(o.buyPrice || '')), `P son prix est en base (${o.buyPrice})`);
      dit(Object.keys(avant).every((k) => l[k] === avant[k]), `P les ${n(avant)} liens posés avant RESTENT (${n(l)} en base)`, { perdus: Object.keys(avant).filter((k) => l[k] !== avant[k]), ecritures: H.ecrituresMain(base, t0).map((e) => e.page + ':' + e.meth + '→' + e.resultat).join(', ') });
      const loc = await liensLocaux(pA.pg);
      dit(loc && Object.keys(avant).every((k) => loc[k] === avant[k]), 'P … et dans le navigateur');
    }
    // ── R : rechargé ────────────────────────────────────────────────────────
    if (joue('R')) {
      const avant = liensDe(H.dataMain(base));
      await pA.pg.reload({ waitUntil: 'domcontentloaded' });
      await attendrePg(pA.pg, () => document.querySelectorAll('.vrm-sale-row, [data-vt-relier]').length > 0, 40000);
      await pA.pg.waitForTimeout(4000);
      const loc = await liensLocaux(pA.pg);
      const l = liensDe(H.dataMain(base));
      dit(n(avant) >= 10 && loc && Object.keys(avant).every((tx) => loc[tx] === avant[tx]), `R rechargé : les ${n(avant)} liens sont dans le navigateur`, { avant, loc });
      dit(n(l) === n(avant), `R rechargé : la base les garde (${n(l)})`);
      await pA.pg.screenshot({ path: path.join(CAPT, 'R-recharge.png') });
    }
    // ── B : un autre appareil ──────────────────────────────────────────────
    if (joue('B')) {
      const B = await H.appareil(nav, base, { nom: 'B', init }); await mut(B.ctx);
      const pB = await B.ouvrir('B'); errs.push(pB.errs);
      await ouvrirVentes(pB.pg, srv.url);
      await attendrePg(pB.pg, (k) => { try { return Object.keys(JSON.parse(localStorage.getItem('vinted_sale_overrides') || '{}') || {}).length >= k; } catch (_) { return false; } }, 20000, 10);
      await pB.pg.waitForTimeout(2000);
      const loc = await liensLocaux(pB.pg);
      const l = liensDe(H.dataMain(base));
      dit(n(l) >= 10 && loc && Object.keys(l).filter((k) => !k.startsWith('f:')).every((tx) => loc[tx] === l[tx]), `B l'autre appareil a les ${n(l)} liens`, { l, loc });
      const libres = await pB.pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-vt-relier="libre"]')].map((e) => { const r = e.closest('[data-tx]'); return r ? r.getAttribute('data-tx') : '?'; }))]);
      dit(libres.length > 0 && !libres.some((tx) => l[tx]), `B ses Ventes ne proposent « Relier » sur aucune vente reliée (${libres.length} libres)`, libres);
      await pB.pg.screenshot({ path: path.join(CAPT, 'B-autre-appareil.png') });
      await B.fermer();
    }
    // ── T : deux onglets relient chacun une vente ──────────────────────────
    if (joue('T')) {
      const t1 = await A.ouvrir('T1'), t2 = await A.ouvrir('T2'); errs.push(t1.errs, t2.errs);
      await ouvrirVentes(t1.pg, srv.url); await ouvrirVentes(t2.pg, srv.url);
      await t2.pg.waitForTimeout(1500);
      const avant = liensDe(H.dataMain(base));
      const r1 = await unLien(t1.pg);
      await t1.pg.waitForTimeout(600);
      const r2 = await unLien(t2.pg);
      await H.attendre(() => n(liensDe(H.dataMain(base))) >= n(avant) + 2, 12000);
      await t2.pg.waitForTimeout(2500);
      const l = liensDe(H.dataMain(base));
      dit(!!r1.tx && !!r2.tx && r1.tx !== r2.tx, `T chaque onglet a relié SA vente (${r1.tx} · ${r2.tx})`);
      dit(!!r1.tx && !!r2.tx && l[r1.tx] === ACHAT_DE.get(r1.tx) && l[r2.tx] === ACHAT_DE.get(r2.tx), 'T les deux liens sont en base', { r1: r1.tx, r2: r2.tx, l });
      dit(Object.keys(avant).every((k) => l[k] === avant[k]), `T et aucun lien d'avant n'est perdu (${n(l)} en base)`);
      await t1.pg.close(); await t2.pg.close();
    }
    // ── F : la base refuse ─────────────────────────────────────────────────
    if (joue('F')) {
      const C = await H.appareil(nav, base, { nom: 'C', init }); await mut(C.ctx);
      const pC = await C.ouvrir('C'); errs.push(pC.errs);
      await ouvrirVentes(pC.pg, srv.url); await pC.pg.waitForTimeout(2500);
      const avant = liensDe(H.dataMain(base));
      // Toute écriture de `main` refusée (400 P0001, comme un garde-fou de la base) tant que la panne dure.
      C.etat.faute = (u, meth) => (meth === 'PATCH' && /id=eq\.main/.test(u) ? { status: 400, body: JSON.stringify({ code: 'P0001', message: 'vrm_banc_refus' }) } : null);
      await pC.pg.evaluate(() => window.scrollTo(0, 0));
      await pC.pg.locator('[data-vn-plus]').first().click({ timeout: 8000 }).catch(() => {});
      await attendrePg(pC.pg, () => !!document.querySelector('[data-vn-serie-relier]'), 8000);
      await pC.pg.locator('[data-vn-serie-relier]').first().click().catch(() => {});
      await attendrePg(pC.pg, () => !!document.querySelector('[data-la-meilleure] [data-la-relier]'), 15000);
      await pC.pg.locator('[data-la-meilleure] [data-la-relier]').click().catch(() => {}); await pC.pg.waitForTimeout(250);
      await pC.pg.locator('[data-la-oui]').click({ timeout: 5000 }).catch(() => {});
      await pC.pg.waitForTimeout(400);
      await pC.pg.locator('[data-relier-fermer]').first().click({ timeout: 3000 }).catch(() => {});
      const vu = await attendrePg(pC.pg, () => !!document.querySelector('[data-pilule-etat="echec"] [data-pilule-reessayer]'), 20000);
      const p = await pC.pg.evaluate(() => { const x = document.querySelector('[data-pilule]'); return x ? { etat: x.getAttribute('data-pilule-etat'), texte: x.textContent.trim(), coche: !!x.querySelector('.vrm-pil-ic:not(.is-alerte)') } : null; });
      await pC.pg.screenshot({ path: path.join(CAPT, 'F-refus.png') });
      dit(vu && p && /Pas enregistré/.test(p.texte) && !p.coche, 'F la base refuse : « Pas enregistré » + « Réessayer », jamais la coche', p);
      dit(n(liensDe(H.dataMain(base))) === n(avant), 'F rien n\'est écrit en base pendant le refus');
      C.etat.faute = null;
      await pC.pg.locator('[data-pilule-reessayer]').first().click({ timeout: 4000 }).catch(() => {});
      await H.attendre(() => n(liensDe(H.dataMain(base))) === n(avant) + 1, 15000);
      dit(n(liensDe(H.dataMain(base))) === n(avant) + 1 && justes(liensDe(H.dataMain(base))), `F « Réessayer », la panne levée : le lien est en base (${n(liensDe(H.dataMain(base)))})`);
      await C.fermer();
    }
    await A.fermer();
  } catch (e) { dit(false, 'le banc a rencontré une erreur', String((e && e.stack) || e)); }
  const e = errs.flat().filter((x) => !/ResizeObserver/.test(x));
  dit(!e.length, 'aucune erreur de page', e.slice(0, 3));
  await nav.close(); srv.fermer();
  console.log(`\n${ok} vert(s), ${ko} rouge(s) — captures : ${CAPT}`);
  process.exit(ko ? 1 : 0);
})();
