// ═════════════════════════════════════════════════════════════════════════════
//  BANC « RETIRÉE PARTOUT » — LES SITES OUVERTS SEULEMENT (28 déc., Julien : « j'ai Vinted, Le Bon Coin, Vestiaire Collective et
//  pourquoi j'ai pas eBay ? C'est débile. Enlève Le Bon Coin et Vestiaire Collective. »). Vrai build, données INVENTÉES
//  (_base-volume.cjs + une vente N° 17 vendue sur Vinted, encore en ligne sur Leboncoin, eBay et Vestiaire), 390 tactile et 1512,
//  clair ET sombre :
//   S1 la carte de Ma journée : « Vendue sur Vinted », 0 sur 1 (eBay seul : Leboncoin et Vestiaire, fermés, ne comptent pas) ;
//   S2 la feuille : UNE ligne, eBay ; aucune ligne Leboncoin ni Vestiaire ; eBay « pour moi » (l'API) ;
//   S3 eBay relu « en pause » au journal (quantité 0, l'option « en rupture » activée) ⇒ coché, « mise en pause » ;
//   S4 Automatismes → « Vendu ailleurs » : Vinted (masquer), « Retrait sur eBay » ALLUMÉ (son défaut du 9 déc.) ; ni Leboncoin ni
//      Vestiaire ; allumer demande la feuille (rien d'écrit avant SON « Allumer ») ;
//   S5 rien ne déborde, cibles ≥ 44 px, aucune erreur de page.
//  BANC_DIST=<dist d'avant> ⇒ ROUGE (l'écran d'avant montrait Leboncoin et Vestiaire, pas eBay dans Automatismes).
// ═════════════════════════════════════════════════════════════════════════════
const B = require('./_bt-commun.cjs');
const path = require('path'), fs = require('fs'), os = require('os');
const SORTIE = process.env.SORTIE || path.join(os.tmpdir(), 'vrm-bancs', 'retirer-sites-ouverts');
fs.mkdirSync(SORTIE, { recursive: true });
const J = B.journal('retirer-sites-ouverts');
const RISQUES_SRC = (() => { for (const f of ['api/_lib/risques.js']) { try { return fs.readFileSync(path.join(B.R, f), 'utf8'); } catch (_) {} } return ''; })();
const LBC = 'aaaaaaaa-1111-4222-8333-444444444444';
const ID = { leboncoin: '2600000017', ebay: '330000000017', vestiaire: '71000017' };
const PHOTO = 'data:image/svg+xml;utf8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect width="120" height="120" fill="#e9ebee"/><path d="M14 78c18 0 26-20 40-20 10 0 14 10 30 12 12 2 22 6 22 14v6H14z" fill="#2b2f36"/></svg>');
const liste = () => ({ v: 1, at: Date.now(), complet: true, banc: true, ambigus: 0, pasSurs: [], items: [
  { site: 'leboncoin', id: ID.leboncoin, compte: LBC, compteNom: 'Atelier Sophie', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true, titre: 'Nike Dunk Low Panda', taille: '42', photo: PHOTO, prixC: 6000, venteC: 5800, lien: 'https://www.leboncoin.fr/vi/2600000017.htm' },
  { site: 'ebay', id: ID.ebay, compte: 'principal', compteNom: 'sophie-kicks', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true, titre: 'Nike Dunk Low Panda', taille: '42', photo: PHOTO, prixC: 6200, venteC: 5800, lien: 'https://www.ebay.fr/itm/330000000017' },
  { site: 'vestiaire', id: ID.vestiaire, compte: '5555', compteNom: 'Sophie VC', num: '17', venduSur: 'Vinted', enLigne: true, prouve: true, titre: 'Nike Dunk Low Panda', taille: '42', photo: PHOTO, prixC: 6500, venteC: 5800, lien: 'https://fr.vestiairecollective.com/' },
] });
const semer = (base) => {
  base.rows = base.rows.filter((r) => !/^(vrm_retraits_partout|vinted_masquees_vrm|ebay_retraits_auto|presence_|ext_appareil_)/.test(r.id));
  base.rows.push({ id: 'vrm_retraits_partout', data: { v: 1, rev: 1, items: {} } }, { id: 'vinted_masquees_vrm', data: { items: {} } }, { id: 'ebay_retraits_auto', data: { items: [] } });
};
const ligne = (base, id) => base.rows.find((r) => r.id === id);
const DEBORDE = (sel) => { const W = document.documentElement.clientWidth; return [...document.querySelectorAll(sel)].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > W + 1 || b.left < -1); }).map((e) => String(e.className || e.tagName).slice(0, 40)).slice(0, 5); };
// Cibles au DOIGT 44 px (§7) ; à la souris (1512, pointeur fin) 32 px — le gabarit de l'ordinateur.
const PETITS = (sel) => { const min = matchMedia('(pointer: coarse)').matches ? 44 : 32; return [...document.querySelectorAll(sel)].filter((e) => e.getClientRects().length && !e.disabled).map((e) => { const b = e.getBoundingClientRect(); return { t: (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 30), h: Math.round(b.height), l: Math.round(b.width) }; }).filter((x) => x.h < min || x.l < min); };
const garderListe = (l) => {
  try {
    const S = Storage.prototype, poser = S.setItem;
    S.setItem = function (k, v) { if ((k === 'vrm_retirer_partout' || k === 'vrm_colis_aposter') && !String(v).includes('"banc":true')) return; return poser.call(this, k, v); };
    poser.call(localStorage, 'vrm_retirer_partout', JSON.stringify(l));
    poser.call(localStorage, 'vrm_colis_aposter', JSON.stringify({ banc: true, at: Date.now(), total: 1, vinted: 1, liste: [{ nom: 'Nike Dunk Low Panda', num: '17', jour: '', heure: '', estimee: true, retard: false }] }));
    localStorage.removeItem('vrm_retraits_main'); localStorage.removeItem('vrm_retrait_fini_vu'); localStorage.removeItem('vrm_ebay_retrait_auto');
  } catch (_) {}
};

async function journee(nav, ICI, vue) {
  const base = B.fabriquer(); semer(base);
  const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
  await pg.addInitScript(garderListe, liste());
  const appels = [];
  await pg.route('**/api/ebay', async (r) => {
    let c = {}; try { c = JSON.parse(r.request().postData() || '{}'); } catch (_) {}
    if (c.action === 'retirer') {
      appels.push(c);
      setTimeout(() => { ligne(base, 'ebay_retraits_auto').data.items.push({ itemId: ID.ebay, sku: 'VRM-17', at: Date.now(), ou: 'Vinted', mode: 'pause', quantiteAvant: 1, rupture: true, par: 'clic' }); }, 1200);
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mode: 'pause', rupture: true }) });
    }
    return r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"comptes":[{"ref":"principal","relie":true,"pseudo":"sophie-kicks","jeton":{"etat":"ok"}}]}' });
  });
  await B.demarrer(pg, ICI, 'journee');
  const carte = pg.locator('[data-rpg-carte-num="17"]').first();
  await carte.waitFor({ timeout: 15000 }).catch(() => {});
  const c = await pg.evaluate(() => { const e = document.querySelector('[data-rpg-carte-num="17"]'); return e ? { txt: e.textContent, p: e.querySelector('[data-rpg-carte-progres]')?.dataset.rpgCarteProgres } : null; });
  J.dit(vue, 'S1 la carte de Ma journée : « Vendue sur Vinted », 0 sur 1 (eBay seul)', c && /Vendue sur Vinted/.test(c.txt) && c.p === '0/1' && !/Leboncoin|Vestiaire/.test(c.txt), JSON.stringify(c));
  await pg.screenshot({ path: path.join(SORTIE, `${vue}-1-carte.png`) });
  if (!c) { await ctx.close().catch(() => {}); return; }
  await carte.locator('.rpg-carte-ouvrir').click().catch(() => {});
  await pg.waitForSelector('[data-rpg-feuille="17"]', { timeout: 8000 }).catch(() => {});
  await pg.waitForTimeout(1500);
  const f = await pg.evaluate(() => { const e = document.querySelector('[data-rpg-feuille="17"]'); if (!e) return null; return { total: e.dataset.rpgTotal, lignes: [...e.querySelectorAll('[data-rpg-ligne]')].map((l) => l.dataset.rpgLigne), txt: e.textContent, pourMoi: Number(document.querySelector('[data-rpg-pour-moi]')?.dataset.rpgPourMoi || 0) }; });
  J.dit(vue, 'S2 la feuille : une ligne, eBay ; ni Leboncoin ni Vestiaire ; eBay « pour moi »', f && f.total === '1' && f.lignes.join(',') === 'ebay' && !/Leboncoin|Vestiaire/.test(f.txt) && f.pourMoi === 1, JSON.stringify(f && { ...f, txt: undefined }));
  J.dit(vue, 'S5 feuille : rien ne déborde, cibles ≥ 44 px au doigt (32 à la souris)', !(await pg.evaluate(DEBORDE, '.rpg-feuille *')).length && !(await pg.evaluate(PETITS, '.rpg-feuille button, .rpg-feuille a')).length,
    JSON.stringify({ d: await pg.evaluate(DEBORDE, '.rpg-feuille *'), p: await pg.evaluate(PETITS, '.rpg-feuille button, .rpg-feuille a') }));
  await pg.screenshot({ path: path.join(SORTIE, `${vue}-2-feuille.png`) });
  if (f && f.pourMoi) {
    await pg.locator('[data-rpg-pour-moi]').click(); await pg.waitForTimeout(600);
    await pg.locator('[data-rpg-oui]').click().catch(() => {});
    await pg.waitForFunction(() => document.querySelector('[data-rpg-ligne="ebay"]')?.dataset.rpgEtat === 'vu' || document.querySelector('[data-rpg-fini="1"]'), null, { timeout: 40000 }).catch(() => {});
    await pg.waitForTimeout(1200);
    const fin = await pg.evaluate(() => ({ fini: document.querySelector('[data-rpg-feuille]')?.dataset.rpgFini, sous: document.querySelector('.rpg-fin-sous')?.textContent || '' }));
    J.dit(vue, 'S3 eBay relu « en pause » (quantité 0) ⇒ coché, « annonce eBay mise en pause »', appels.length === 1 && appels[0].pause === true && fin.fini === '1' && /eBay mise en pause/.test(fin.sous), JSON.stringify({ fin, appels: appels.length }));
    await pg.screenshot({ path: path.join(SORTIE, `${vue}-3-fini.png`) });
  }
  const err = JJ.erreurs.filter((e) => !/ResizeObserver|supabase\.co\/realtime|WebSocket|Service Worker registration blocked by Playwright/.test(e));
  J.dit(vue, 'S5 Ma journée : aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
  await ctx.close().catch(() => {});
}

async function automatismes(nav, ICI, vue) {
  const base = B.fabriquer(); semer(base);
  const { pg, ctx, J: JJ } = await B.ouvrir(nav, vue, base);
  await pg.addInitScript(garderListe, liste());
  // Les risques liés aux plateformes : déjà acceptés sur ce compte (la feuille de risques a son propre banc).
  const VERSION_RISQUES = (/RISQUES_VERSION\s*=\s*['"]([^'"]+)['"]/.exec(RISQUES_SRC) || [])[1] || '';
  await pg.route('**/api/compte?mode=risques**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, accepte: true, version: VERSION_RISQUES }) }));
  await B.demarrer(pg, ICI, 'automatisations');
  await pg.waitForSelector('[data-auto-groupe="ailleurs"]', { timeout: 20000 }).catch(() => {});
  await pg.evaluate(() => document.querySelector('[data-auto-groupe="ailleurs"]')?.scrollIntoView({ block: 'start' }));
  await pg.waitForTimeout(800);
  const g = await pg.evaluate(() => { const s = document.querySelector('[data-auto-groupe="ailleurs"]'); if (!s) return null;
    const cartes = [...s.querySelectorAll('[data-auto-carte]')].map((e) => e.dataset.autoCarte);
    const eb = s.querySelector('[data-auto-cle="retirerEbay"]');
    return { cartes, ebay: eb ? { etat: eb.dataset.autoEtatA, sw: !!s.querySelector('[data-auto-switch="retirerEbay"]'), txt: eb.textContent } : null, txt: s.textContent }; });
  J.dit(vue, 'S4 Vendu ailleurs : Vinted et « Retrait sur eBay » (allumé, son interrupteur) ; ni Leboncoin ni Vestiaire',
    g && g.cartes.includes('masquer') && g.cartes.includes('retirerEbay') && !g.cartes.includes('retirerLbc') && !g.cartes.includes('retirerVc') && g.ebay && g.ebay.etat === 'on' && g.ebay.sw && !/Leboncoin|Vestiaire/.test(g.txt),
    JSON.stringify(g && { ...g, txt: undefined }));
  J.dit(vue, 'S5 Automatismes : rien ne déborde, cibles ≥ 44 px au doigt (32 à la souris)', !(await pg.evaluate(DEBORDE, '[data-auto-groupe="ailleurs"] *')).length && !(await pg.evaluate(PETITS, '[data-auto-groupe="ailleurs"] button, [data-auto-groupe="ailleurs"] [role="switch"]')).length,
    JSON.stringify({ d: await pg.evaluate(DEBORDE, '[data-auto-groupe="ailleurs"] *'), p: await pg.evaluate(PETITS, '[data-auto-groupe="ailleurs"] button, [data-auto-groupe="ailleurs"] [role="switch"]') }));
  await pg.screenshot({ path: path.join(SORTIE, `${vue}-4-automatismes.png`) });
  // Éteindre (tout de suite), puis rallumer : la feuille d'abord, rien d'écrit avant SON « Allumer ».
  const sw = pg.locator('[data-auto-switch="retirerEbay"]').first();
  if (await sw.count()) {
    await sw.click().catch(() => {}); await pg.waitForTimeout(600);
    const off = await pg.evaluate(() => ({ v: localStorage.getItem('vrm_ebay_retrait_auto'), e: document.querySelector('[data-auto-cle="retirerEbay"]')?.dataset.autoEtatA }));
    await sw.click().catch(() => {}); await pg.waitForTimeout(900);
    const feuille = await pg.evaluate(() => ({ f: !!document.querySelector('[data-auto-feuille="retirerEbay"][data-auto-feuille-mode="allumer"]'), v: localStorage.getItem('vrm_ebay_retrait_auto') }));
    J.dit(vue, 'S4 éteindre ⇒ éteint tout de suite ; rallumer ⇒ la feuille, rien d’écrit avant « Allumer »', off.v === 'false' && off.e === 'off' && feuille.f && feuille.v === 'false', JSON.stringify({ off, feuille }));
    await pg.screenshot({ path: path.join(SORTIE, `${vue}-5-feuille-ebay.png`) });
    await pg.locator('[data-auto-allumer="retirerEbay"]').first().click().catch(() => {});
    await pg.waitForTimeout(1200);
    const on = await pg.evaluate(() => localStorage.getItem('vrm_ebay_retrait_auto'));
    J.dit(vue, 'S4 « Allumer » ⇒ allumé, écrit', on === 'true', String(on));
  }
  const err = JJ.erreurs.filter((e) => !/ResizeObserver|supabase\.co\/realtime|WebSocket|Service Worker registration blocked by Playwright/.test(e));
  J.dit(vue, 'S5 Automatismes : aucune erreur de page', !err.length, err.slice(0, 3).join(' | '));
  await ctx.close().catch(() => {});
}

(async () => {
  const { srv, ICI } = await B.serveur(); const nav = await B.navigateur();
  try {
    for (const vue of (process.env.VUES || 'tel,tel-sombre,ordi,ordi-sombre').split(',')) { await journee(nav, ICI, vue); await automatismes(nav, ICI, vue); }
  } finally { await nav.close().catch(() => {}); srv.close(); }
  const ko = J.fin(SORTIE);
  console.log('captures : ' + SORTIE);
  process.exit(ko ? 1 : 0);
})();
