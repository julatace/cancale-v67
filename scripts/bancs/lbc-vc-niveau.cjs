require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  BANC « lbc-vc-niveau » (22 déc.) — Leboncoin et Vestiaire au niveau de Vinted dans l'onglet d'un site
//  (src/ecrans/EspaceSite.jsx ; grille : docs/passation/2026-12-22-grille-plateformes.md).
//    L1 l'onglet Leboncoin a la tuile Messages, et elle dit les non lus RELEVÉS par l'extension (`lbc_messages.compteurs`) :
//       un compte vu sous ses deux identifiants (`{id}` et `lbc-account:{id}`) compte une fois (3 + 2 = 5, jamais 8) ;
//    V1 l'onglet Vestiaire a la tuile Messages : 2 + 1 = 3 (`vc_messages.compteurs`) ;
//    P1 rien relevé ⇒ la tuile dit « — » (jamais 0) et sa raison sous « Pourquoi ? » ;
//    O1 l'onglet Leboncoin a la tuile Offres : l'offre en attente du fil (`lbc_fil_*.offres`), comptée par Aujourd'hui ;
//    T1 la tuile se touche : elle ouvre Messages ; X aucune erreur de page.
//  Base INVENTÉE (`design-passe.cjs`, rien ne sort). 390 clair, 390 sombre, 1512 sombre. `SHOTS=dossier` garde les captures ;
//  `BANC_DIST=<dist d'avant>` : L1, V1 rouges (aucune tuile Messages hors Vinted).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, base, srv, PORT, chromium } = P;
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-lbc-vc-niveau');
fs.mkdirSync(SHOTS, { recursive: true });
let ok = 0, ko = 0;
const dit = (c, m, d) => { if (c) { ok++; console.log('  ✅ ' + m); } else { ko++; console.log('  ❌ ' + m + (d !== undefined ? ' — ' + (typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 700) : '')); } return c; };
const aller = async (pg, t) => { await pg.evaluate((x) => { history.pushState({ vrmTab: x }, '', '/?tab=' + x); window.dispatchEvent(new PopStateEvent('popstate', { state: { vrmTab: x } })); }, t); await pg.waitForTimeout(2500); };
const iso = (ms) => new Date(Date.now() - ms).toISOString();

function profil(b0, { releves = true } = {}) {
  const b = JSON.parse(JSON.stringify(b0));
  b.main[0].data.vrm_plateformes_affichees = { sites: ['vinted', 'leboncoin', 'vestiaire'], at: iso(86400e3) };
  b.rows = b.rows.filter((r) => !['lbc_messages', 'vc_messages', 'lbc_accounts', 'vc_session'].includes(r.id));
  b.rows.push({ id: 'lbc_accounts', data: { accounts: { 'lbc-account:8442c3e8': { name: 'boutique_essai', type: 'particulier' }, 'lbc-account:77aa01': { name: 'second_essai', type: 'particulier' } } } });
  b.rows.push({ id: 'vc_session', data: { id: 'a1', at: iso(3600e3), comptes: { a1: iso(3600e3), b2: iso(7200e3) }, capturedAt: iso(3600e3) } });   // deux comptes Vestiaire reliés (src/comptesLies.js `comptesVcLies`)
  if (releves) {
    b.rows.push({ id: 'lbc_messages', data: { comptes: {}, compteurs: { '8442c3e8': { unread: 3, at: iso(600e3) }, 'lbc-account:8442c3e8': { unread: 3, at: iso(600e3) }, 'lbc-account:77aa01': { unread: 2, at: iso(900e3) } } } });
    b.rows.push({ id: 'lbc_fil_conv-essai-1', meta: { compte: 'lbc-account:8442c3e8', n: '1' }, data: { compte: 'lbc-account:8442c3e8', annonce: '2712345678', messages: [], offres: [{ id: 'off-1', c: 4500, at: iso(1800e3), deMoi: false, s: '' }] } });
    b.rows.push({ id: 'vc_messages', data: { compteurs: { a1: { messages: 2, at: iso(600e3) }, b2: { messages: 1, at: iso(700e3) } } } });
  }
  return b;
}

const lireOnglet = (pg) => pg.evaluate(() => {
  const vis = (x) => !!x && x.getClientRects().length > 0;
  const page = [...document.querySelectorAll('[data-esc-v]')].find(vis);
  if (!page) return null;
  const tuiles = [...page.querySelectorAll('[data-espace-site-rubrique]')].filter(vis).map((x) => ({ cle: x.getAttribute('data-espace-site-rubrique'), etat: x.getAttribute('data-esc-etat'), n: x.getAttribute('data-esc-n'),
    val: (x.querySelector('.svd-case-val') || {}).textContent || '', h: Math.round(x.getBoundingClientRect().height), aria: x.getAttribute('aria-label') || '' }));
  const pq = page.querySelector('[data-esc-pourquoi]');
  return { site: page.getAttribute('data-espace-site'), tuiles, pourquoi: pq ? pq.getAttribute('data-esc-pourquoi') : null };
});

async function un(nav, b0, W, sombre) {
  const t = `[${W} ${sombre ? 'sombre' : 'clair'}]`;
  const nom = `${W}-${sombre ? 'sombre' : 'clair'}`;
  {
    // Aujourd'hui d'abord (le propriétaire qui compte les offres sans réponse), puis l'onglet Leboncoin.
    const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b: profil(b0), url: '/?tab=journee' });
    await pg.waitForSelector('.vrm-main', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(6000);
    await aller(pg, 'espace_leboncoin');
    await pg.waitForSelector('[data-esc-v]', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3500);
    const l = await lireOnglet(pg);
    await pg.screenshot({ path: path.join(SHOTS, `leboncoin-${nom}.png`), fullPage: W < 600 });
    const m = l && l.tuiles.find((x) => x.cle === 'messages');
    dit(!!m && m.etat === 'lu' && m.n === '5' && m.h >= 44 && /5/.test(m.aria), `L1 ${t} Leboncoin : tuile Messages = 5 non lus (un compte sous deux identifiants compte une fois)`, l);
    const o = l && l.tuiles.find((x) => x.cle === 'offres');
    dit(!!o && o.etat === 'lu' && o.n === '1', `O1 ${t} Leboncoin : tuile Offres = 1 (l'offre en attente du fil)`, l);
    await aller(pg, 'espace_vestiaire'); await pg.waitForTimeout(2000);
    const v = await lireOnglet(pg);
    await pg.screenshot({ path: path.join(SHOTS, `vestiaire-${nom}.png`), fullPage: W < 600 });
    const mv = v && v.tuiles.find((x) => x.cle === 'messages');
    dit(!!mv && mv.etat === 'lu' && mv.n === '3', `V1 ${t} Vestiaire : tuile Messages = 3 non lus`, v);
    if (mv) {
      await pg.click('[data-esc-v] [data-espace-site-rubrique="messages"]').catch(() => {});
      await pg.waitForTimeout(2500);
      await pg.screenshot({ path: path.join(SHOTS, `vestiaire-apres-toucher-${nom}.png`) });
      const ici = await pg.evaluate(() => { const vis = (x) => !!x && x.getClientRects().length > 0;
        return { espace: [...document.querySelectorAll('[data-esc-v]')].some(vis), tab: (history.state && history.state.vrmTab) || new URL(location.href).searchParams.get('tab') || '',
          titre: ([...document.querySelectorAll('.vrm-main h1')].find(vis) || {}).textContent || '' }; });
      dit(!ici.espace && /messages|cat_msg/i.test(ici.tab + ' ' + ici.titre), `T1 ${t} la tuile ouvre Messages (${ici.tab} · ${ici.titre})`, ici);
    }
    dit(!erreurs.length, `X ${t} aucune erreur de page`, erreurs);
    await ctx.close();
  }
  {
    const { ctx, pg, erreurs } = await ouvrir(nav, { W, sombre, b: profil(b0, { releves: false }), url: '/?tab=espace_leboncoin' });
    await pg.waitForSelector('[data-esc-v]', { timeout: 40000 }).catch(() => {}); await pg.waitForTimeout(3500);
    const l = await lireOnglet(pg);
    await pg.screenshot({ path: path.join(SHOTS, `leboncoin-pas-releve-${nom}.png`), fullPage: W < 600 });
    const m = l && l.tuiles.find((x) => x.cle === 'messages');
    dit(!!m && m.etat === 'passu' && m.val.trim() === '—' && !!l.pourquoi && l.pourquoi.split(',').includes('messages'), `P1 ${t} rien relevé ⇒ « — » (jamais 0) et sa raison sous « Pourquoi ? »`, l);
    dit(!erreurs.length, `X ${t} aucune erreur de page (pas relevé)`, erreurs);
    await ctx.close();
  }
}

(async () => {
  await new Promise((r) => srv.listen(PORT, r));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  const b0 = base();
  try { for (const [W, s] of [[390, false], [390, true], [1512, true]]) await un(nav, b0, W, s); }
  catch (e) { dit(false, 'le banc s’est déroulé', String(e && e.stack || e)); }
  await nav.close(); srv.close();
  console.log(`\n${ok} verts, ${ko} rouges. Captures : ${SHOTS}`);
  process.exit(ko ? 1 : 0);
})();
