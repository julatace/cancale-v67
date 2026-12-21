#!/usr/bin/env node
// (19 déc., clic-partout, 2e tour) BANC DES RESTES DU CLIC PARTOUT — ce que la revue du coordinateur a relevé
// après le premier passage, joué dans la VRAIE app (dist), avec les fixtures du banc clic-partout (aucune donnée réelle).
//
//   R1  `?tab=messages&site=leboncoin` ne montre QUE Leboncoin (la ligne « Seulement Leboncoin » est là, aucune
//       conversation d'un autre site) ; `site=vinted` ne montre que Vinted, et au moins une.
//   R2  Base injoignable : « Imprimer les bordereaux » d'Aujourd'hui est ÉTEINT avec sa raison (data-v2-geste-jour=panne),
//       entière (pas coupée), et le toucher ne mène nulle part.
//   R3  Base injoignable : Ventes dit la panne UNE fois (une ligne `data-ventes-panne`, la phrase une seule fois).
//   R4  L'ancien écran `?tab=sales` mène à Ventes.
//   R5  En anglais, les textes relevés ne sont plus en français (Leboncoin, eBay, promotion eBay, Mes comptes, fraîcheur),
//       et leur version anglaise EST là (un écran vide ne passe pas).
//   R6  « Translate » (.vrm-trad-btn, mesuré DANS la conversation ouverte, là où la couche v3 le rabattait à 40 px) et
//       « Clear » (.n-v4a-lien, posé avec un contenu d'une lettre : c'est la largeur minimale qui se mesure) : 44 px de cible.
//   R7  Les deux options du stock (Ventes, .vv-opt-deux) passent à la ligne au lieu d'être coupées.
//   R8  À 1512 px, le geste d'un e-mail (« bordereau prêt ») n'est jamais coupé.
//   R9  Mes comptes → un compte : le pseudo d'un acheteur passe sur deux lignes (data-n-lignes=2), sans coupure.
//   R10 Messages en anglais : le séparateur de jour d'une conversation n'est pas « Aujourd'hui ».
//
// Usage : node scripts/bancs/clic-restes.cjs   (BANC_DIST=<dist> pour un autre arbre ; le banc rapporte, il ne meurt pas)
process.env.BANC_DESIGN_V2 = process.env.BANC_DESIGN_V2 || 'defaut';
const path = require('path');
const P = require('./design-passe.cjs');
const CP = require('./clic-partout.cjs');
const SHOTS = process.env.SHOTS || path.join(require('os').tmpdir(), 'banc-clic-restes');
require('fs').mkdirSync(SHOTS, { recursive: true });

const res = [];
const note = (id, ok, detail) => { res.push({ id, ok: !!ok, detail }); console.log(`${ok ? '✅' : '❌'} ${id} ${detail}`); };
const PANNE_FR = "Je n'ai pas pu lire tes données — rien n'est perdu, c'est la lecture qui a échoué.";

async function avec(nav, cfg, url, opts, fn) {
  let o = null;
  try { o = await CP.ouvrir(nav, { W: 390, sombre: true, langue: 'fr', ...cfg }, url, opts || {}); await o.pg.waitForTimeout(2500); await fn(o.pg, o); }
  catch (e) { note(url, false, 'erreur : ' + String(e && e.message || e).slice(0, 160)); }
  finally { if (o) await o.pg.screenshot({ path: path.join(SHOTS, url.replace(/[^a-z0-9]+/gi, '_').slice(0, 60) + '-' + (cfg.W || 390) + '-' + (cfg.langue || 'fr') + '.jpg'), type: 'jpeg', quality: 55 }).catch(() => {}); if (o) await o.pg.context().close().catch(() => {}); }
}
const texteVisible = (pg) => pg.evaluate(() => document.body.innerText);

(async () => {
  await new Promise((r) => P.srv.listen(P.PORT, r));
  const nav = await P.chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox', '--use-angle=swiftshader', '--no-proxy-server'] });

  // R1 — le site du lien
  await avec(nav, {}, '/?tab=messages&site=leboncoin', null, async (pg) => {
    const r = await pg.evaluate(() => ({ lien: (document.querySelector('[data-msg-site-lien]') || {}).dataset?.msgSiteLien || '',
      autres: [...document.querySelectorAll('[data-fil-sites]')].filter((e) => e.offsetParent && !e.dataset.filSites.split(',').includes('leboncoin')).length }));
    note('R1a', r.lien === 'leboncoin' && r.autres === 0, `site=leboncoin : ligne « ${r.lien} », ${r.autres} conversation(s) d'un autre site`);
  });
  await avec(nav, {}, '/?tab=messages&site=vinted', null, async (pg) => {
    const r = await pg.evaluate(() => { const v = [...document.querySelectorAll('[data-fil-sites]')].filter((e) => e.offsetParent);
      return { lien: (document.querySelector('[data-msg-site-lien]') || {}).dataset?.msgSiteLien || '', n: v.length, autres: v.filter((e) => !e.dataset.filSites.split(',').includes('vinted')).length }; });
    note('R1b', r.lien === 'vinted' && r.n > 0 && r.autres === 0, `site=vinted : ligne « ${r.lien} », ${r.n} conversation(s), ${r.autres} d'un autre site`);
  });

  // R2 — Aujourd'hui, base injoignable
  await avec(nav, {}, '/?tab=journee', { panne: () => true }, async (pg) => {
    const r = await pg.evaluate(() => { const g = document.querySelector('[data-v2-geste-jour]'); const b = g && (g.matches('button') ? g : g.querySelector('button'));
      const coupes = b ? [...b.querySelectorAll('*')].filter((e) => e.children.length === 0 && e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) : [];
      return { etat: g ? g.dataset.v2GesteJour : '', eteint: !!b && (b.disabled || b.getAttribute('aria-disabled') === 'true'), coupes }; });
    const avant = await pg.evaluate(() => (history.state || {}).vrmTab || new URLSearchParams(location.search).get('tab'));
    await pg.locator('[data-v2-geste-jour]').first().click({ timeout: 2500 }).catch(() => {});
    await pg.waitForTimeout(1500);
    const apres = await pg.evaluate(() => ({ tab: (history.state || {}).vrmTab || new URLSearchParams(location.search).get('tab'), dlg: document.querySelectorAll('[role=dialog]').length }));
    note('R2', r.etat === 'panne' && r.eteint && !r.coupes.length && apres.tab === avant && apres.dlg === 0, `geste « ${r.etat} », éteint=${r.eteint}, coupé : ${r.coupes.join(', ') || 'non'}, après le toucher : onglet ${apres.tab} (avant ${avant}), ${apres.dlg} feuille(s)`);
  });

  // R3 — Ventes, base injoignable
  await avec(nav, {}, '/?tab=ventes', { panne: () => true }, async (pg) => {
    const r = await pg.evaluate((ph) => ({ lignes: [...document.querySelectorAll('[data-ventes-panne]')].filter((e) => e.offsetParent).length, fois: document.body.innerText.split(ph).length - 1 }), PANNE_FR);
    note('R3', r.lignes === 1 && r.fois === 1, `${r.lignes} ligne(s) de panne, la phrase ${r.fois} fois`);
  });

  // R4 — ?tab=sales
  await avec(nav, {}, '/?tab=sales', null, async (pg) => {
    const e = await pg.evaluate(() => (document.querySelector('.vrm-main') || {}).dataset?.ecran || '');
    note('R4', e === 'ventes', `?tab=sales ouvre « ${e} »`);
  });

  // R5 — anglais
  const EN = [
    ['/?tab=annonces&site=leboncoin', /\d,\d\d\s€|CA finalisé|En attente ·|à publier sur Leboncoin|Publier sur Leboncoin|déjà reconnue|Annonce Vinted|Depuis ton ordinateur|^Lu /m, /to publish on Leboncoin/],
    ['/?tab=annonces&site=ebay', /Ouvrir sur Vinted|en ligne ·|Aucun brouillon eBay|pas encore lue|à l’instant|à l'instant/, /online|Open on Vinted|No eBay drafts/],
    ['/?tab=plat_ebay&section=promo', /UNIQUEMENT si/, /ONLY if the item sells/],
    ['/?tab=vintedaccounts', /il y a \d|à l'instant|à l’instant/, /ago|just now|Read/],
  ];
  for (const [url, fr, en] of EN) await avec(nav, { langue: 'en' }, url, null, async (pg) => {
    const t = await texteVisible(pg); const m = t.match(fr);
    note('R5 ' + url, !m && en.test(t), m ? `français restant : « ${m[0]} »` : en.test(t) ? 'aucun texte relevé en français, l\'anglais est là' : 'texte anglais attendu absent (écran vide ?)');
  });

  // R6b + R7 — règles posées dans la page réelle (Annonces : la feuille de style v4-annonces ne se charge qu'avec son écran)
  await avec(nav, {}, '/?tab=annonces&site=vinted', null, async (pg) => {
    const r = await pg.evaluate(() => {
      const hote = document.querySelector('.vrm-main') || document.body;
      const mk = (html) => { const d = document.createElement('div'); d.innerHTML = html; hote.appendChild(d); return d; };
      const a = null, b = mk('<button type="button" class="n-v4a-lien">x</button>');
      const c = mk('<div class="n-v3-ligne vv-opt-deux" style="width:180px"><span class="n-v3-ligne-titre">69 labels already handled and more words</span></div>');
      const R = (e) => e.getBoundingClientRect(); const t = c.querySelector('.n-v3-ligne-titre');
      const out = { clear: [R(b.firstChild).width, R(b.firstChild).height], ws: getComputedStyle(t).whiteSpace, coupe: t.scrollWidth > t.clientWidth + 1 };
      b.remove(); c.remove(); return out; });
    note('R6b', Math.min(...r.clear) >= 44, `Clear (une lettre) ${r.clear.map(Math.round).join('×')}`);
    note('R7', r.ws === 'normal' && !r.coupe, `option du stock : white-space ${r.ws}, coupée=${r.coupe}`);
  });

  // R8 — e-mails à 1512
  await avec(nav, { W: 1512 }, '/?tab=emails', null, async (pg) => {
    const r = await pg.evaluate(() => { const g = [...document.querySelectorAll('.n-mail-geste')].filter((e) => e.offsetParent); return { n: g.length, coupes: g.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent).slice(0, 3) }; });
    note('R8', r.n > 0 && !r.coupes.length, `${r.n} geste(s), coupé(s) : ${r.coupes.join(', ') || 'aucun'}`);
  });

  // R9 — Mes comptes → compte → pseudo
  await avec(nav, {}, '/?tab=vintedaccounts', null, async (pg) => {
    await pg.locator('.n-rangee-corps').first().click({ timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const r = await pg.evaluate(() => { const t = [...document.querySelectorAll('[data-adist-conv] .n-rangee-titre')].filter((e) => e.offsetParent);
      return { n: t.length, deux: t.filter((e) => e.dataset.nLignes === '2').length, coupes: t.filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent).slice(0, 3) }; });
    note('R9', r.n > 0 && r.deux === r.n && !r.coupes.length, `${r.n} conversation(s), ${r.deux} sur deux lignes, coupé(s) : ${r.coupes.join(', ') || 'aucun'}`);
  });

  // R10 — séparateur de jour en anglais
  await avec(nav, { langue: 'en' }, '/?tab=messages&site=vinted', null, async (pg) => {
    await pg.locator('[data-fil]').first().click({ timeout: 3000 }).catch(() => {});
    await pg.waitForTimeout(2500);
    const s = await pg.evaluate(() => [...document.querySelectorAll('[data-jour-sep]')].map((e) => e.textContent.trim()));
    const t = await pg.evaluate(() => [...document.querySelectorAll('.vrm-trad-btn')].filter((e) => e.offsetParent).map((e) => { const b = e.getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; }));
    note('R6a', t.length > 0 && t.every(([w, h]) => w >= 44 && h >= 44), `Translate dans la conversation : ${t.map((x) => x.join('×')).join(', ') || 'aucun'}`);
    note('R10', s.length > 0 && !s.some((x) => /Aujourd|Hier/.test(x)), `séparateurs : ${s.slice(0, 3).join(' | ') || 'aucun'}`);
  });

  await nav.close(); P.srv.close();
  const rouges = res.filter((x) => !x.ok);
  console.log(`\n${rouges.length ? '❌' : '✅'} clic-restes : ${res.length - rouges.length} vert(s), ${rouges.length} rouge(s)  (captures : ${SHOTS})`);
  process.exit(rouges.length ? 1 : 0);
})();
