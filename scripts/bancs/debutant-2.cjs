require(require('path').join(__dirname, '..', '_horloge-notif.cjs'));   // heures calmes : midi (Paris)
require('./_porte-banc.cjs');
// ════════════════════════════════════════════════════════════════════════════
//  MESSAGES ET STOCK POUR UN DÉBUTANT (1er déc., lot debutant-2) — jugés sur l'app RENDUE.
//  Récit : docs/passation/2026-12-01-debutant-2.md. Base INVENTÉE (`_base-messages-stock.cjs` : 1 000
//  conversations, 1 000 paires en ligne) + 36 « N° à écrire » (des paires présentes). Aucune donnée réelle.
//  La RÈGLE, jamais un libellé seul :
//   S1  Stock : la liste « N° à écrire » est REPLIÉE par défaut — aucune rangée `[data-numero-a-ecrire]`
//       visible au chargement ; la ligne « À faire » (`[data-ui-afaire]`) compte les 36 et tient dans le
//       premier écran ; la bande porte le chiffre « à écrire » (36).
//   S2  Stock : la ligne ouverte montre la liste (au moins une rangée « Écris N° … » et son « C'est fait »).
//   S3  Stock : la fraîcheur est DITE (`data-stock-lu` ou `data-stock-pas-lu`) — plus la puce « Pas tout lu ».
//   P1  Stock : la feuille « Ranger en rangée R, colonne C » (case vide touchée) — mini-plan, rangées ≥ 64 px, aucune
//       pastille « N° » sur les vignettes, le N° sur sa plaque, « Déjà rangés » REPLIÉ, la recherche par N° trouve la paire.
//   M1  Messages : le statut de l'extension tient sur UNE ligne (≤ 56 px) ; sa phrase est sous « Pourquoi ? ».
//   M2  Messages : aucune pastille « Lecture seule » dans la liste (un cadenas, nommé au lecteur d'écran).
//   M3  Conversation fermée : le champ dit pourquoi et le geste (`data-mp-compose-ro="raison"`), aucun bandeau en tête.
//   M4  Le bouton de l'en-tête du fil dit ce qu'il fait (« Masquer »).
//   M5  Ordinateur : l'état vide du volet de droite (`data-msg-vide`), illustré.
//  390 tactile et 1512, clair et sombre. `SHOTS=` les captures, `DSF=2` des captures nettes. Un banc ne meurt pas, il rapporte.
// ════════════════════════════════════════════════════════════════════════════
'use strict';
const path = require('path'), fs = require('fs');
const P = require('./design-passe.cjs');
const { ouvrir, pret, srv, PORT, chromium } = P;
const B = require('./_base-messages-stock.cjs');
const liste = (v, d) => String(process.env[v] || d).split(',').map((x) => x.trim()).filter(Boolean);
const LARGEURS = liste('LARGEURS', '390,1512').map(Number);
const THEMES = liste('THEMES', 'clair,sombre');
const ECRANS = liste('ECRANS', 'stock,messages');
const DSF = Number(process.env.DSF || 1);
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-debutant-2');
fs.mkdirSync(SHOTS, { recursive: true });
function base() {
  const b = B.baseVolume();
  // (P) Un meuble de 6 × 10 et trois paires déjà rangées : la feuille « Ranger en rangée 10, colonne 6 ».
  b.main[0].data.vrm_meubles = [{ id: 'm1', name: 'Étagère du garage', cols: 6, rows: 10, ordre: 0 }];
  b.main[0].data.vrm_slots = { '1300': { m: 'm1', i: 0 }, '1301': { m: 'm1', i: 1 }, '1302': { m: 'm1', i: 2 } };
  b.main[0].data.vrm_numeros_a_ecrire = { v: 1, items: Array.from({ length: 36 }, (_, i) => ({ numero: String(1200 + i), id: String(7600000000 + i), at: new Date().toISOString() })) };
  return b;
}
let rouges = 0;
const dit = (ok, quoi, detail) => { if (!ok) rouges++; console.log(`${ok ? '✓' : '✗'} ${quoi}${!ok && detail != null ? '  — ' + String(detail).slice(0, 300) : ''}`); };
const VIS = `const vis = (e) => { if (!e || !e.isConnected) return false; if (e.closest('details:not([open]) > :not(summary)')) return false; const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 1 && r.height > 1 && s.visibility !== 'hidden' && s.display !== 'none' && r.bottom > 0 && r.top < innerHeight; };`;

(async () => {
  await new Promise((ok) => srv.listen(PORT, ok));
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox'] });
  for (const W of LARGEURS) for (const theme of THEMES) {
    const suf = `${W}-${theme}`; const tel = W < 600;
    if (ECRANS.includes('stock')) {
      let o;
      try {
        o = await ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '/?tab=garage', api: B.apiVolume, dsf: DSF });
        await pret(o.pg); await o.pg.waitForSelector('[data-stock-actuelles]', { timeout: 40000 }).catch(() => {});
        await o.pg.waitForFunction(() => { const e = document.querySelector('[data-stock-actuelles]'); return e && /^\d+$/.test(e.getAttribute('data-stock-actuelles') || ''); }, null, { timeout: 40000 }).catch(() => {});
        await o.pg.waitForTimeout(2500);
        const m = await o.pg.evaluate(new Function(`${VIS}
          const lignes = [...document.querySelectorAll('[data-numero-a-ecrire]')].filter(vis).length;
          const af = [...document.querySelectorAll('[data-ui-afaire]')].find(vis);
          const bande = document.querySelector('[data-stock-a-ecrire]');
          const pasToutLu = [...document.querySelectorAll('.vrm-main button, .vrm-main span')].filter(vis).some((e) => e.children.length === 0 && /^Pas tout lu$/.test((e.textContent || '').trim()));
          const frais = !!document.querySelector('[data-stock-lu], [data-stock-pas-lu]');
          return { lignes, af: af ? { n: af.getAttribute('data-ui-afaire'), ecrire: af.getAttribute('data-stock-afaire-ecrire'), bas: Math.round(af.getBoundingClientRect().bottom) } : null,
            bande: bande ? bande.getAttribute('data-stock-a-ecrire') : null, pasToutLu, frais };`));
        await o.pg.screenshot({ path: path.join(SHOTS, `stock-${suf}.png`) });
        dit(m.lignes === 0, `S1 ${suf} : « N° à écrire » replié par défaut (aucune rangée visible)`, JSON.stringify(m));
        dit(!!m.af && m.af.ecrire === '36' && Number(m.af.n) >= 36 && (!tel || m.af.bas <= 844), `S1 ${suf} : la ligne « À faire » compte les 36 N°, au premier écran`, JSON.stringify(m.af));
        dit(m.bande === '36', `S1 ${suf} : la bande porte « 36 à écrire »`, m.bande);
        dit(!m.pasToutLu && m.frais, `S3 ${suf} : la fraîcheur dite, plus « Pas tout lu »`, JSON.stringify({ p: m.pasToutLu, f: m.frais }));
        await o.pg.locator('[data-ui-afaire]').first().click({ timeout: 8000 }).catch(() => {});
        await o.pg.waitForTimeout(1200);
        const ouv = await o.pg.evaluate(new Function(`${VIS} const f = document.querySelector('[data-ui-afaire-feuille]') || document;
          return { lignes: [...f.querySelectorAll('[data-numero-a-ecrire]')].filter(vis).length, fait: [...f.querySelectorAll('[data-numeros-fait]')].filter(vis).length };`));
        await o.pg.screenshot({ path: path.join(SHOTS, `stock-afaire-${suf}.png`) });
        dit(ouv.lignes >= 1 && ouv.fait >= 1, `S2 ${suf} : la ligne ouverte montre les N° à écrire et leur « C'est fait »`, JSON.stringify(ouv));
        // P1 — la feuille « Ranger en rangée 10, colonne 6 »
        await o.pg.keyboard.press('Escape').catch(() => {}); await o.pg.waitForTimeout(600);
        const vide = o.pg.locator('[data-case-ici="m1:59"]').first();
        await vide.scrollIntoViewIfNeeded({ timeout: 8000 }).catch(() => {});
        await vide.click({ timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-placer], [data-stock-modale]', { timeout: 10000 }).catch(() => {}); await o.pg.waitForTimeout(900);
        const pl = await o.pg.evaluate(new Function(`${VIS} const f = document.querySelector('[data-placer]'); if (!f) return null;
          const l = [...f.querySelectorAll('.vrm-placer-ligne')].filter(vis);
          return { plan: !!f.querySelector('[data-placer-plan] .is-vise'), case: (f.querySelector('[data-placer-case]') || {}).getAttribute ? f.querySelector('[data-placer-case]').getAttribute('data-placer-case') : '',
            n: l.length, hMin: l.length ? Math.min(...l.map((x) => Math.round(x.getBoundingClientRect().height))) : 0, pastilles: f.querySelectorAll('.vrm-s2d-num').length,
            plaques: l.filter((x) => x.querySelector('.n-plaque')).length, ranges: (f.querySelector('[data-placer-groupe="ranges"]') || {}).getAttribute ? f.querySelector('[data-placer-groupe="ranges"]').getAttribute('data-placer-ouvert') : null };`));
        await o.pg.screenshot({ path: path.join(SHOTS, `stock-placer-${suf}.png`) });
        dit(!!pl && pl.plan && pl.n >= 3 && pl.hMin >= 64 && pl.pastilles === 0 && pl.plaques === pl.n && pl.ranges === '0', `P1 ${suf} : la feuille « Ranger en rangée R, colonne C » aérée, plaques, « Déjà rangés » replié`, JSON.stringify(pl));
        if (pl) {
          await o.pg.fill('[data-placer-cherche]', '1201').catch(() => {}); await o.pg.waitForTimeout(400);
          const tr1 = await o.pg.evaluate(() => [...document.querySelectorAll('[data-placer] .vrm-placer-ligne')].map((x) => x.getAttribute('data-placer-num')));
          dit(tr1.length >= 1 && tr1.every((x) => x.startsWith('1201')), `P1 ${suf} : la recherche « 1201 » trouve la paire`, JSON.stringify(tr1.slice(0, 5)));
        }
        if (o.erreurs.length) dit(false, `${suf} stock : aucune erreur JS`, o.erreurs.join(' | '));
      } catch (e) { dit(false, `ÉCHEC stock ${suf}`, e.message); } finally { if (o) await o.ctx.close().catch(() => {}); }
    }
    if (ECRANS.includes('messages')) {
      let o;
      try {
        o = await ouvrir(nav, { W, sombre: theme === 'sombre', b: base(), url: '/?tab=messages', api: B.apiVolume, dsf: DSF });
        await pret(o.pg); await o.pg.waitForSelector('.vg-fil', { timeout: 40000 }).catch(() => {}); await o.pg.waitForTimeout(3000);
        const m = await o.pg.evaluate(new Function(`${VIS}
          const s = document.querySelector('[data-msg-statut]'); const r = s ? s.getBoundingClientRect() : null;
          const pastilles = [...document.querySelectorAll('.vrm-agir-badge')].filter(vis).filter((e) => /Lecture seule/.test(e.textContent || '')).length;
          const vide = [...document.querySelectorAll('[data-msg-vide]')].some(vis);
          return { statutH: r ? Math.round(r.height) : null, phraseVisible: !!document.querySelector('[data-msg-statut-phrase]'), pastilles, vide };`));
        await o.pg.screenshot({ path: path.join(SHOTS, `messages-liste-${suf}.png`) });
        dit(m.statutH != null && m.statutH <= 56 && !m.phraseVisible, `M1 ${suf} : le statut tient sur une ligne, la phrase sous « Pourquoi ? »`, JSON.stringify(m));
        dit(m.pastilles === 0, `M2 ${suf} : aucune pastille « Lecture seule » dans la liste`, m.pastilles);
        if (!tel) dit(m.vide, `M5 ${suf} : l'état vide du volet de droite, illustré`, JSON.stringify(m));
        await o.pg.locator('.vg-fil').first().click({ timeout: 8000 }).catch(() => {});
        await o.pg.waitForSelector('[data-agir-composer]', { timeout: 20000 }).catch(() => {}); await o.pg.waitForTimeout(1500);
        const c = await o.pg.evaluate(new Function(`${VIS}
          const ro = document.querySelector('[data-mp-compose-ro]'); const b = [...document.querySelectorAll('[data-mp-bandeau]')].filter(vis).length;
          const rt = document.querySelector('[data-conv-retirer]');
          return { ro: ro ? ro.getAttribute('data-mp-compose-ro') : null, texte: ro ? ro.innerText.trim() : '', bandeaux: b, geste: !!document.querySelector('[data-mp-ouvrir], [data-mp-ro-geste], [data-mp-panneau-ouvrir]'), retirer: rt ? rt.innerText.trim() : null };`));
        await o.pg.screenshot({ path: path.join(SHOTS, `messages-fil-${suf}.png`) });
        dit(c.ro === 'raison' && c.texte && !/Réponse désactivée/.test(c.texte) && c.geste && c.bandeaux === 0, `M3 ${suf} : le champ fermé dit pourquoi et le geste, aucun bandeau en tête`, JSON.stringify(c));
        dit(c.retirer === 'Masquer', `M4 ${suf} : le bouton du fil dit « Masquer »`, c.retirer);
        await o.pg.locator('[data-mp-ro-pourquoi]').first().click({ timeout: 5000 }).catch(() => {});
        await o.pg.waitForTimeout(500);
        await o.pg.screenshot({ path: path.join(SHOTS, `messages-fil-pourquoi-${suf}.png`) });
        if (o.erreurs.length) dit(false, `${suf} messages : aucune erreur JS`, o.erreurs.join(' | '));
      } catch (e) { dit(false, `ÉCHEC messages ${suf}`, e.message); } finally { if (o) await o.ctx.close().catch(() => {}); }
    }
  }
  console.log(rouges ? `✗ ROUGE — ${rouges} défauts` : '✓ VERT — Messages et Stock lisibles par un débutant');
  console.log('captures :', SHOTS);
  await nav.close(); srv.close();
  process.exit(rouges ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(2); });
