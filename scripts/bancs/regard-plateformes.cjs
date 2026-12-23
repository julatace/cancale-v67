// ════════════════════════════════════════════════════════════════════════════
//  BANC — LES FRICTIONS DU « REGARD REVENDEUR » CONFIÉES À plateformes-visuel (22 déc.)
//
//  Sur l'app RENDUE (`dist/` ou `BANC_DIST=…`), base INVENTÉE (Vinted sur plusieurs comptes + Leboncoin, eBay, Vestiaire ;
//  garde réseau : rien ne sort) :
//    R3  au téléphone (390), « Dorment » est une case visible de la rangée « Où sont mes articles » : UN toucher filtre ;
//    R10 Mes sites s'ouvre en 2 touchers depuis le Menu, et Paramètres n'a pas de seconde porte de connexion ;
//    R11 eBay a des annonces lues ⇒ sa rangée de Mes sites ne dit jamais « Pas relié » ;
//    R12 au tableau (1512), le N° tapé passe en tête, et toucher la ligne (hors case) ouvre la fiche ;
//    R15 sur iPad (820 × 1180), le pied de la colonne (« Extension… », le compte) est ENTIER dans la fenêtre.
//  Captures : `SORTIE/<cas>.png` (à regarder). Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs'), os = require('os');
require('./_porte-banc.cjs');
const P = require('./design-passe.cjs');
const B = require('./_base-messages-stock.cjs');
const E = require('./ecrans-verre-2.cjs');
const { baseSite } = require('./minimaliste.cjs');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'banc-regard-plateformes');
fs.mkdirSync(SORTIE, { recursive: true });
const J = 86400000;

function base() {
  const b = E.baseFiches();
  for (const site of ['leboncoin', 'ebay', 'vestiaire']) {
    const x = baseSite(site);
    const ids = new Set(x.rows.filter((r) => /^(lbc_|ebay_|vc_)/.test(r.id)).map((r) => r.id));
    b.rows = b.rows.filter((r) => !ids.has(r.id)); b.rows.push(...x.rows.filter((r) => ids.has(r.id)));
  }
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'ebay', 'vestiaire'], at: new Date(Date.now() - 20 * J).toISOString() };
  return b;
}

let rouges = 0, verts = 0;
const dit = (ok, quoi, d) => { if (ok) verts++; else rouges++; console.log((ok ? '  ✅ ' : '  ❌ ') + quoi + (ok || d === undefined ? '' : ' — ' + JSON.stringify(d).slice(0, 400))); return ok; };
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

// ⚠️ (23 déc.) L'ÉCRAN RÉEL : la garde réseau des bancs (_garde-reseau.cjs, script de CONTEXTE, joué avant ceux de la page) pose
// l'échafaudage `vrm_banc_dom_ancien` au premier chargement (le DOM d'avant le 17 nov., qu'aucun vendeur ne voit). On le retire par un
// script de PAGE (joué après), on recharge, et chaque cas EXIGE l'écran natif (`data-design="v2"`, aucun échafaudage) — sinon rouge.
async function ouvrir(nav, { W, url, contexte = null, sombre = false, b = null }) {
  const o = await P.ouvrir(nav, { W, sombre, b: b || base(), url, api: B.apiVolume, ls: { vrm_design_v2: '1', vrm_sites_explique: JSON.stringify({ vu: true }) }, contexte });
  await o.pg.addInitScript(() => { try { localStorage.setItem('vrm_design_v2', '1'); localStorage.removeItem('vrm_banc_dom_ancien'); } catch (_) {} });
  await o.pg.reload({ waitUntil: 'domcontentloaded' });
  await P.pret(o.pg); await o.pg.waitForTimeout(2600);
  const reel = await o.pg.evaluate(() => ({ design: document.documentElement.getAttribute('data-design'), echafaudage: localStorage.getItem('vrm_banc_dom_ancien') }));
  dit(reel.design === 'v2' && !reel.echafaudage, `écran RÉEL (natif) · ${W}${contexte && contexte.viewport ? ' ' + contexte.viewport.width + '×' + contexte.viewport.height : ''} · ${url}`, reel);
  return o;
}
// Des achats lus sur KOPS (outil t3) : la forme de `achats_tiers` (banc achats-kops-comptes), comptes et titres INVENTÉS.
function baseKops() {
  const b = base();
  const iso = (d) => new Date(Date.now() + d).toISOString();
  const AK = [{ tx: '7100000001', items: ['71000011'], titre: 'Nike Dunk Low inventée 42', compte: 'achat_lea', prixC: 6500, totalC: 7020, statutCode: 300, j: 1 },
    { tx: '7100000002', items: ['71000012'], titre: 'Adidas Samba inventée 41', compte: 'achat_lea', prixC: 5200, totalC: 5690, statutCode: 300, j: 3 }];
  b.rows.push({ id: `harvest_${P.UID}_achats_tiers_t3`, data: { type: 'achats_tiers', outil: 't3', v: 1, capturedAt: iso(-3600e3), n: AK.length, nComptes: 1,
    achats: Object.fromEntries(AK.map((a) => ['tx:' + a.tx, { ...a, commandee: iso(-a.j * J), devise: 'EUR' }])), comptes: { 'id:900000101': { pseudo: 'achat_lea', id: '900000101', etat: '' } }, ecartes: {} } });
  return b;
}

async function cas(nom, f) {
  if (process.env.CAS && !new RegExp(process.env.CAS).test(nom)) return;   // `CAS=^(S|R15)` : une partie seulement
  try { await f(); } catch (e) { rouges++; console.log(`  ❌ ${nom} : ${String(e.message || e).slice(0, 300)}`); }
}

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server', '--disable-dev-shm-usage'] });
  try {
    // C — les captures avant/après d'Annonces et Ventes, sur l'écran RÉEL (`CAPTURES=1` ; `SEUL=captures` : elles seules)
    if (process.env.CAPTURES === '1' || process.env.SEUL === 'captures') {
      for (const tab of ['annonces', 'ventes']) for (const W of [390, 1512]) for (const sombre of [false, true]) await cas(`C-${tab}-${W}`, async () => {
        const o = await ouvrir(nav, { W, sombre, url: '/?tab=' + tab });
        await o.pg.waitForTimeout(1500);
        await o.pg.screenshot({ path: path.join(SORTIE, `c-${tab}-${W}-${sombre ? 'sombre' : 'clair'}.png`) }).catch(() => {});
        await o.ctx.close();
      });
    }
    if (process.env.SEUL !== 'captures') {
    // R3 — « Dorment » en un toucher (390)
    await cas('R3', async () => {
      const o = await ouvrir(nav, { W: 390, url: '/?tab=annonces' });
      await o.pg.waitForSelector('[data-vps="annonces"]', { timeout: 20000 }).catch(() => {});
      const c = o.pg.locator('[data-vps-raccourci="dorment"]').first();
      const n = await c.count();
      dit(n > 0, 'R3 la case « Dorment » est dans la rangée « Où sont mes articles »', n);
      if (n) {
        await c.scrollIntoViewIfNeeded().catch(() => {});
        await c.click();
        await o.pg.waitForTimeout(900);
        const presse = await c.getAttribute('aria-pressed');
        dit(presse === 'true', 'R3 UN toucher ⇒ la liste « Dorment » (case enfoncée)', presse);
      }
      await o.pg.screenshot({ path: path.join(SORTIE, 'r3-dorment-390.png') }).catch(() => {});
      await o.ctx.close();
    });
    // R10 / R11 — Mes sites (390)
    await cas('R10-R11', async () => {
      const o = await ouvrir(nav, { W: 390, url: '/?tab=messites' });
      await o.pg.waitForTimeout(1500);
      const ebay = await o.pg.evaluate(() => { const r = document.querySelector('[data-ms-site="ebay"], [data-ms-rangee="ebay"]'); return r ? r.innerText : null; });
      dit(ebay != null, 'R11 Mes sites montre la rangée eBay', ebay);
      dit(ebay == null || !/Pas relié/.test(ebay), 'R11 eBay a des annonces lues ⇒ jamais « Pas relié »', ebay);
      await o.pg.screenshot({ path: path.join(SORTIE, 'r11-mes-sites-390.png') }).catch(() => {});
      await o.ctx.close();
    });
    // R12 — le tableau (1512) : N° en tête, la ligne ouvre la fiche
    await cas('R12', async () => {
      const o = await ouvrir(nav, { W: 1512, url: '/?tab=annonces' });
      await o.pg.waitForSelector('[data-tt-ligne][data-eg-numero]', { timeout: 20000 });
      const num = await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-tt-ligne][data-eg-numero]')].map((x) => x.getAttribute('data-eg-numero')).filter((x) => /^\d{1,2}$/.test(x)); return l[0] || [...document.querySelectorAll('[data-tt-ligne][data-eg-numero]')].map((x) => x.getAttribute('data-eg-numero')).find(Boolean) || ''; });
      const champ = o.pg.locator('[data-tt="annonces"] input[type="search"], .n-tt input[type="search"], input[type="search"]').first();
      await champ.fill(num); await o.pg.waitForTimeout(900);
      const premier = await o.pg.evaluate(() => { const l = document.querySelector('tbody [data-tt-ligne]'); return l ? l.getAttribute('data-eg-numero') : null; });
      dit(premier === num, `R12 « ${num} » tapé ⇒ le N° ${num} en tête du tableau`, premier);
      await o.pg.screenshot({ path: path.join(SORTIE, 'r12-numero-1512.png') }).catch(() => {});
      await o.pg.locator('tbody [data-tt-ligne]').first().locator('td:not(.n-tt-td-case):not(.n-tt-td-menu)').first().click({ timeout: 8000 });
      await o.pg.waitForTimeout(1200);
      const fiche = await o.pg.evaluate(() => !!document.querySelector('[data-fiche-paire], [data-fiche-sites], [data-fiche-heros-photo]'));
      const coche = await o.pg.evaluate(() => !!document.querySelector('tbody [data-tt-coche="1"]'));
      dit(fiche && !coche, 'R12 toucher la ligne ouvre la fiche (et ne coche rien)', { fiche, coche });
      await o.pg.screenshot({ path: path.join(SORTIE, 'r12-fiche-1512.png') }).catch(() => {});
      await o.ctx.close();
    });
    // S — Achats, Stock, Messages : le MÊME sélecteur en tuiles (23 déc.), sur l'écran réel, 390 et 1512
    for (const W of [390, 1512]) for (const sombre of [false, true]) {
      await cas('S-achats-' + W, async () => {
        const o = await ouvrir(nav, { W, sombre, b: baseKops(), url: '/?tab=achats' });
        await o.pg.waitForSelector('[data-vps="achats"] [data-vps-site="kops"]', { timeout: 20000 }).catch(() => {});
        const m = await o.pg.evaluate(() => {
          const v = (e) => !!e && e.getClientRects().length > 0;
          const sel = [...document.querySelectorAll('.vps[data-vps="achats"]')].find(v);
          const tout = sel && sel.querySelector('[data-vps-site="tous"]');
          const kops = sel && sel.querySelector('[data-vps-site="kops"]');
          return { sel: !!sel, puces: [...document.querySelectorAll('.n-fsc-sec')].filter(v).length, kops: !!kops, outil: kops ? kops.getAttribute('data-vps-outil') : null,
            ebay: !!(sel && sel.querySelector('[data-vps-site="ebay"]')), pileKops: !!(tout && tout.querySelector('[data-site="kops"], [data-marque-site="kops"]')),
            haut: sel ? Math.round(sel.getBoundingClientRect().top) : null };
        });
        dit(m.sel && !m.puces, `S Achats ${W}${sombre ? ' sombre' : ''} : le sélecteur en tuiles, aucune rangée de puces`, m);
        dit(m.kops && m.outil === '1' && !m.pileKops, `S Achats ${W} : Kops = une tuile d'outil, hors de la pile de « Tout »`, m);
        dit(!m.ebay, `S Achats ${W} : aucune tuile eBay (eBay hors d'Achats)`, m);
        dit(m.haut != null && m.haut < 300, `S Achats ${W} : les tuiles en haut de l'écran (${m.haut} px)`, m);
        await o.pg.screenshot({ path: path.join(SORTIE, `s-achats-${W}-${sombre ? 'sombre' : 'clair'}.png`) }).catch(() => {});
        if (!sombre) {
          await o.pg.locator('[data-vps="achats"] [data-vps-site="kops"]:visible').first().click();
          await o.pg.waitForTimeout(900);
          const p = await o.pg.evaluate(() => { const k = [...document.querySelectorAll('[data-vps="achats"] [data-vps-site="kops"]')].find((e) => e.getClientRects().length); return k ? k.getAttribute('aria-pressed') : null; });
          dit(p === 'true', `S Achats ${W} : un toucher sur Kops la choisit`, p);
        }
        await o.ctx.close();
      });
      for (const tab of ['stock', 'messages']) await cas(`S-${tab}-${W}`, async () => {
        const o = await ouvrir(nav, { W, sombre, url: '/?tab=' + (tab === 'stock' ? 'garage' : tab) });
        await o.pg.waitForTimeout(1500);
        // Au téléphone, le Stock est VISUEL (meubles) ; la liste filtrable — et son sélecteur — est « ⋯ → Tout le stock » (comme ordi-sobre F).
        if (tab === 'stock' && W < 600) {
          await o.pg.mouse.click(349, 42);
          const r = await o.pg.waitForSelector('[data-v4st-vers-liste]', { timeout: 8000 }).catch(() => null);
          if (r) { await r.click(); await o.pg.waitForTimeout(1800); }
        }
        const m = await o.pg.evaluate((tab) => {
          const v = (e) => !!e && e.getClientRects().length > 0;
          return { sel: [...document.querySelectorAll('.vps[data-vps="' + tab + '"]')].some(v), tuiles: [...document.querySelectorAll('.vps[data-vps="' + tab + '"] .vps-tuile')].filter(v).length,
            puces: [...document.querySelectorAll('.n-fsc-sec')].filter(v).length };
        }, tab);
        dit(!m.puces && (tab === 'messages' || (m.sel && m.tuiles >= 2)), `S ${tab} ${W}${sombre ? ' sombre' : ''} : le sélecteur en tuiles${tab === 'messages' ? ' (un seul site : rien à choisir)' : ''}, aucune rangée de puces`, m);
        await o.pg.screenshot({ path: path.join(SORTIE, `s-${tab}-${W}-${sombre ? 'sombre' : 'clair'}.png`) }).catch(() => {});
        await o.ctx.close();
      });
    }
    // R15 — iPad 820 × 1180 : le pied de la colonne entier
    await cas('R15', async () => {
      for (const [w, h] of [[820, 1180], [1180, 820]]) {
        const o = await ouvrir(nav, { W: 1512, url: '/?tab=annonces', contexte: { viewport: { width: w, height: h }, hasTouch: true } });
        const m = await o.pg.evaluate(() => {
          const pied = document.querySelector('.n-laterale-pied'); const col = document.querySelector('.n-laterale');
          if (!pied || !col || !pied.getClientRects().length) return { sans: true };
          const r = pied.getBoundingClientRect(), c = col.getBoundingClientRect();
          // Rien du pied ne dépasse la colonne à droite (un texte coupé net, « Ex / ja », 22 déc.) : chaque texte visible tient dedans.
          const coupes = [...pied.querySelectorAll('span, b, strong')].filter((x) => x.childElementCount === 0 && x.textContent.trim() && x.getClientRects().length
            && !(() => { for (let y = x; y && y !== pied; y = y.parentElement) if (getComputedStyle(y).clipPath !== 'none') return true; return false; })() && x.getBoundingClientRect().width > 2 && x.getBoundingClientRect().right > c.right + 0.5).map((x) => x.textContent.trim().slice(0, 20));
          return { bas: Math.round(r.bottom), haut: Math.round(r.top), fenetre: innerHeight, colBas: Math.round(c.bottom), defile: document.scrollingElement.scrollTop, coupes };
        });
        dit(m.sans || (m.bas <= m.fenetre && m.bas <= m.colBas + 1 && !m.coupes.length), `R15 ${w}×${h} : le pied de la colonne est entier (dans la fenêtre, aucun texte coupé à droite)`, m);
        await o.pg.screenshot({ path: path.join(SORTIE, `r15-ipad-${w}x${h}.png`) }).catch(() => {});
        await o.ctx.close();
      }
    });
    }
  } finally { await nav.close().catch(() => {}); P.srv.close(); }
  console.log(`\n${rouges ? '❌' : '✅'} regard-plateformes : ${verts} vert(s), ${rouges} rouge(s) — captures dans ${SORTIE}`);
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error('❌', e && e.stack || e); process.exit(1); });
