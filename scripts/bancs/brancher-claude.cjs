// ════════════════════════════════════════════════════════════════════════════
//  BANC « BRANCHER CLAUDE » (28 déc., lot v18-mcp) — le rendu de la carte de Paramètres et de l'écran d'accord.
//  Vendeur INVENTÉ (`_bt-commun.cjs`), routes /api interceptées, vrai `dist/` (`BANC_DIST`), 390 tactile et 1512, clair et sombre.
//   B1 Paramètres → Mon compte → « Brancher Claude » : l'adresse https://vrm.center/mcp ENTIÈRE (rien de coupé), les étapes,
//      SES deux connexions (hôte, date), « Couper » sur chacune, « Tout couper » ; aucun jeton dans la page ;
//   B2 une réponse sans `connexions` ⇒ « pas su » (jamais « Aucune connexion ») ;
//   B3 « Couper » envoie { action:'couper', id } à etape=connexions (SA session) ;
//   B4 `/?claude=<demande>` : la demande quitte l'adresse aussitôt ; l'écran d'accord dit l'hôte et « lecture seule » ;
//      UN bouton plein (« Autoriser ») ; « Autoriser » envoie { demande, decision:'oui' } à etape=accord ;
//   B5 une demande périmée (etape=voir ⇒ 410) ⇒ la phrase « expiré », aucun bouton « Autoriser ».
//  SHOTS=<dossier> : captures JPEG. VUES=tel,ordi,tel-sombre,ordi-sombre (défaut : les quatre).
// ════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs');
const J = B.journal('brancher-claude');
const VUESL = String(process.env.VUES || 'tel,ordi,tel-sombre,ordi-sombre').split(',').map((x) => x.trim()).filter(Boolean);
const SHOTS = process.env.SHOTS || '';
const DEMANDE = 'vrmd_' + Buffer.from(JSON.stringify({ c: 'banc', r: 'https://claude.ai/api/mcp/auth_callback', e: 9e12 })).toString('base64url') + '.' + 'S'.repeat(43);
const CONNEXIONS = { ok: true, adresse: 'https://vrm.center/mcp', connexions: [
  { id: 'a1b2c3d4e5f6a1b2c3d4e5f6', client: 'Claude', hote: 'claude.ai', cree: '2026-12-20T09:12:00.000Z', renouvele: '2026-12-28T08:40:00.000Z', expire: '2027-01-27T08:40:00.000Z' },
  { id: 'f6e5d4c3b2a1f6e5d4c3b2a1', client: 'Claude', hote: 'claude.ai', cree: '2026-12-27T18:03:00.000Z', renouvele: null, expire: '2027-01-26T18:03:00.000Z' },
] };
const cliche = async (pg, nom) => { if (!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); await pg.screenshot({ path: path.join(SHOTS, nom + '.jpg'), type: 'jpeg', quality: 70, fullPage: false }).catch(() => {}); };

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of VUESL) {
      // B1–B3 — la carte de Paramètres
      { const o = await B.ouvrir(nav, vue, B.fabriquer());
        const envois = [];
        await o.pg.route(/mode=claude&etape=connexions/, (r) => { const rq = r.request(); if (rq.method() === 'POST') envois.push(rq.postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(CONNEXIONS) }); });
        await B.demarrer(o.pg, ICI, 'settings');
        await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-contient*=" claude "], [data-categorie-ouvrir="compte"]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
        await o.pg.waitForTimeout(900);
        await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-reglage-claude]')].find((e) => e.getClientRects().length); if (l) (l.querySelector('button, [role="button"]') || l).click(); }).catch(() => {});
        await o.pg.waitForSelector('[data-brancher-claude="2"]', { timeout: 12000 }).catch(() => {});
        await o.pg.waitForTimeout(600);
        const r = await o.pg.evaluate(() => {
          const c = document.querySelector('[data-brancher-claude]'); if (!c) return null;
          const a = c.querySelector('[data-claude-adresse]');
          return { etat: c.dataset.brancherClaude, adresse: a ? a.textContent : '', entiere: a ? a.scrollWidth <= a.clientWidth + 1 : false,
            connexions: c.querySelectorAll('[data-claude-connexion]').length, couper: c.querySelectorAll('[data-claude-couper]').length, tout: !!c.querySelector('[data-claude-tout-couper]'),
            texte: c.innerText, page: document.body.innerText };
        }).catch(() => null);
        await o.pg.evaluate(() => { const c = document.querySelector('[data-brancher-claude]'); if (c) c.scrollIntoView({ block: 'start' }); }).catch(() => {});
        await o.pg.waitForTimeout(300);
        await cliche(o.pg, `reglage-${vue}`);
        J.dit(vue, 'B1 la carte : adresse entière, deux connexions, « Couper » chacune, « Tout couper »', r && r.etat === '2' && r.adresse === 'https://vrm.center/mcp' && r.entiere && r.connexions === 2 && r.couper === 2 && r.tout, r ? JSON.stringify({ ...r, texte: undefined, page: undefined }) : 'carte absente');
        J.dit(vue, 'B1 ni jeton ni « paire » dans la page', r && !/vrm[akrd]_/.test(r.page) && !/\bpaires?\b/i.test(r.texte), r ? (r.texte.match(/vrm[akrd]_\S*|\bpaires?\b/i) || [''])[0] : '');
        await o.pg.evaluate(() => { const b = document.querySelector('[data-claude-couper="a1b2c3d4e5f6a1b2c3d4e5f6"]'); if (b) b.click(); }).catch(() => {});
        await o.pg.waitForTimeout(900);
        J.dit(vue, 'B3 « Couper » ⇒ { action: couper, id } à etape=connexions', envois.some((x) => { try { const j = JSON.parse(x); return j.action === 'couper' && j.id === 'a1b2c3d4e5f6a1b2c3d4e5f6'; } catch (_) { return false; } }), envois.join(' | ').slice(0, 200));
        { const err = o.J.erreurs.filter((x) => !/Service Worker registration blocked/.test(x));   // (28 déc.) l'avertissement du banc (Playwright bloque le service worker), pas une erreur de l'app — comme les autres bancs
        J.dit(vue, 'B1 aucune erreur dans la page', !err.length, err.join(' | ').slice(0, 200)); }
        await o.ctx.close(); }
      // B2 — une réponse sans `connexions`
      if (vue === 'tel' || vue === 'ordi') { const o = await B.ouvrir(nav, vue, B.fabriquer());
        await o.pg.route(/mode=claude&etape=connexions/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
        await B.demarrer(o.pg, ICI, 'settings');
        await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-categorie-ouvrir="compte"]')].find((e) => e.getClientRects().length); if (l) l.click(); }).catch(() => {});
        await o.pg.waitForTimeout(900);
        await o.pg.evaluate(() => { const l = [...document.querySelectorAll('[data-reglage-claude]')].find((e) => e.getClientRects().length); if (l) (l.querySelector('button, [role="button"]') || l).click(); }).catch(() => {});
        await o.pg.waitForSelector('[data-brancher-claude="passu"]', { timeout: 12000 }).catch(() => {});
        const etat = await o.pg.evaluate(() => { const e = document.querySelector('[data-brancher-claude]'); return e ? { e: e.dataset.brancherClaude, t: e.innerText } : null; }).catch(() => null);
        J.dit(vue, 'B2 sans `connexions` ⇒ « pas su », jamais « Aucune connexion »', etat && etat.e === 'passu' && !/Aucune connexion/.test(etat.t), JSON.stringify(etat && etat.e));
        await o.ctx.close(); }
      // B4 — l'écran d'accord
      { const o = await B.ouvrir(nav, vue, B.fabriquer());
        const accords = [];
        await o.pg.route(/mode=claude&etape=voir/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, client: 'Claude', hote: 'claude.ai', portee: 'vrm.lecture', lectureSeule: true }) }));
        await o.pg.route(/mode=claude&etape=accord/, (r) => { accords.push(r.request().postData() || ''); return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, redirection: 'https://claude.ai/api/mcp/auth_callback?code=vrmk_banc&state=s' }) }); });
        await o.pg.goto(`${ICI}/?tab=journee&claude=${encodeURIComponent(DEMANDE)}`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-claude-accord="pret"]', { timeout: 60000 }).catch(() => {});
        await o.pg.waitForTimeout(700);
        const r = await o.pg.evaluate(() => {
          const f = document.querySelector('[data-claude-accord]'); if (!f) return null;
          const pleins = [...document.querySelectorAll('.sb-btn-plein, [data-variante="primaire"]')].filter((e) => e.getClientRects().length && f.contains(e)).length;
          return { etat: f.dataset.claudeAccord, adresse: location.search, hote: (f.querySelector('[data-claude-hote]') || {}).textContent || '', lecture: !!f.querySelector('[data-claude-lecture-seule]'), autoriser: !!f.querySelector('[data-claude-autoriser]'), pleins, texte: f.innerText };
        }).catch(() => null);
        await cliche(o.pg, `accord-${vue}`);
        J.dit(vue, 'B4 la demande quitte l’adresse ; l’accord dit claude.ai et « lecture seule »', r && r.etat === 'pret' && !/claude=/.test(r.adresse) && /claude\.ai/.test(r.hote) && r.lecture && r.autoriser, r ? JSON.stringify({ ...r, texte: undefined }) : 'écran absent');
        J.dit(vue, 'B4 au plus UN bouton plein dans l’écran d’accord ; pas de « paire »', r && r.pleins <= 1 && !/\bpaires?\b/i.test(r.texte), r && `${r.pleins} plein(s)`);
        await o.pg.evaluate(() => { const b = document.querySelector('[data-claude-autoriser]'); if (b) b.click(); }).catch(() => {});
        await o.pg.waitForTimeout(1200);
        J.dit(vue, 'B4 « Autoriser » ⇒ { demande, decision: oui } à etape=accord', accords.some((x) => { try { const j = JSON.parse(x); return j.decision === 'oui' && j.demande === DEMANDE; } catch (_) { return false; } }), accords.join(' | ').slice(0, 160));
        await o.ctx.close(); }
      // B5 — une demande périmée
      if (vue === 'tel' || vue === 'ordi-sombre') { const o = await B.ouvrir(nav, vue, B.fabriquer());
        await o.pg.route(/mode=claude&etape=voir/, (r) => r.fulfill({ status: 410, contentType: 'application/json', body: JSON.stringify({ ok: false, erreur: 'demande' }) }));
        await o.pg.goto(`${ICI}/?tab=journee&claude=${encodeURIComponent(DEMANDE)}`, { waitUntil: 'domcontentloaded' });
        await o.pg.waitForSelector('[data-claude-accord="perimee"]', { timeout: 60000 }).catch(() => {});
        await o.pg.waitForTimeout(500);
        const r = await o.pg.evaluate(() => { const f = document.querySelector('[data-claude-accord]'); return f ? { e: f.dataset.claudeAccord, autoriser: !!f.querySelector('[data-claude-autoriser]'), t: f.innerText } : null; }).catch(() => null);
        await cliche(o.pg, `accord-perime-${vue}`);
        J.dit(vue, 'B5 demande périmée ⇒ « expiré », aucun « Autoriser »', r && r.e === 'perimee' && !r.autoriser && /expir/i.test(r.t), JSON.stringify(r && { e: r.e, autoriser: r.autoriser }));
        await o.ctx.close(); }
    }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  process.exit(J.fin(SHOTS || null) ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
