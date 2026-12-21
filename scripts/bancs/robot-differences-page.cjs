// ════════════════════════════════════════════════════════════════════════════
//  BANC — LE ROBOT DE LA PAGE NOMME CE QUI CHANGE (20 déc., `robotdiff`)
//
//  Julien (20 déc.) : « 1 nouvelle vente : Nike Air Max 90, 45 € » au lieu de « Lu : 49 annonces ».
//  Le VRAI vrm-capte.js sur une fausse page vinted.fr, relié au VRAI fond (background.js en vm, `_pont-panneau.cjs`) ; données
//  inventées (dépôt public). Chaque lecture passe par la VRAIE capture passive (`storeHarvest`) :
//   D1  la 1re lecture du dressing (point de départ), puis la même relue 5 fois ⇒ plus rien n'est dit ;
//   D2  une annonce passée en pause ⇒ « 1 annonce passée en pause : Asics Gel-Kayano 14 » (titre LU, par identité) ;
//   D3  une nouvelle vente ⇒ « 1 nouvelle vente : Nike Air Max 90, 45 € » ;
//   D4  la page en anglais ⇒ la même phrase en anglais.
//  Images : --sortie=<dossier> (défaut scripts/bancs/captures/robot-differences) — 1512 clair, 390 Orion, 390 sombre.
//  `BANC_EXT=<arbre>/vinted-sync-extension` : le code d'avant (rouge).
// ════════════════════════════════════════════════════════════════════════════
'use strict';
require('./_porte-banc.cjs');
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
const P = require('./_pont-panneau.cjs');
const arg = (n) => { const a = process.argv.find((x) => x.startsWith('--' + n + '=')); return a ? a.slice(n.length + 3) : null; };
const SORTIE = arg('sortie') || path.join(__dirname, 'captures', 'robot-differences');
let ko = 0, ok = 0;
const dit = (bon, quoi, detail) => { if (bon) { ok++; console.log(`  ✅ ${quoi}`); } else { ko++; console.log(`  ❌ ${quoi}${detail ? ' — ' + String(detail).slice(0, 500) : ''}`); } };
const net = (t) => String(t || '').replace(/[\u00a0\u202f]/g, ' ');
const PID = '90111';
const PAGE = `<div style="max-width:980px;margin:24px auto;font:14px/1.4 -apple-system,Helvetica,Arial,sans-serif;color:#171717">
  <h1 style="font-size:22px">Mon dressing</h1>
  <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:16px">${Array.from({ length: 8 }, (_, i) => `<div><div style="aspect-ratio:3/4;background:#e8e5df;border-radius:4px"></div><div style="margin-top:6px">Article ${i + 1}</div><b>${40 + i * 5},00 €</b></div>`).join('')}</div></div>`;
const LIRE = () => { const h = document.querySelector('vrm-robot'); const r = h && h.shadowRoot; if (!r) return null; const c = r.querySelector('[data-coin]'); return { parle: c.hasAttribute('data-parle'), dit: (r.querySelector('[data-dit]') || {}).textContent || '', change: c.getAttribute('data-lu-change') || '' }; };
async function ecouter(pg, ms) {
  const vus = []; const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.parle && e.dit && !vus.includes(e.dit)) vus.push(e.dit); await pg.waitForTimeout(70); }
  return vus;
}
async function attendreDit(pg, texte, ms = 9000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) { const e = await pg.evaluate(LIRE).catch(() => null); if (e && e.parle && net(e.dit) === texte) return e; await pg.waitForTimeout(60); }
  return null;
}
const photo = async (pg, n) => { fs.mkdirSync(SORTIE, { recursive: true }); await pg.screenshot({ path: path.join(SORTIE, n + '.png') }); };
const TITRES = ['Nike Air Max 90', 'Asics Gel-Kayano 14', 'Vans Old Skool', 'Adidas Samba OG', 'New Balance 550', 'Puma Suede'];
const annonce = (k, o = {}) => Object.assign({ id: 710000 + k, title: TITRES[k], price: { amount: String(40 + k * 5) + '.0', currency_code: 'EUR' }, size_title: '42', created_at_ts: Math.floor((Date.now() - 20 * 864e5) / 1000), is_closed: false, is_hidden: false, is_draft: false, is_reserved: false }, o);
const dressing = (items) => JSON.stringify({ items, pagination: { current_page: 1, total_pages: 1, total_entries: items.length, per_page: 96 } });
const vente = (tx, titre, prix, date) => ({ transaction_id: tx, title: titre, price: { amount: String(prix), currency_code: 'EUR' }, status: 'Bordereau d’envoi disponible', date, item_id: 820000 + tx });
const ventes = (l) => JSON.stringify({ my_orders: l, pagination: { current_page: 1, total_pages: 1, total_entries: l.length, per_page: 20 } });

async function monde() {
  const T0 = Date.now();
  const st = { vrmChoixComptes: { [P.UID]: { choix: 'oui', login: 'shop_sophie', at: T0 - P.J } }, vrmSession: { access_token: 'jeton.banc', refresh_token: 'r', user_id: P.OWNER, email: 'banc@vrm.test', expires_at: T0 + 3600e3 },
    vrmCapteAllume: { vinted: T0, leboncoin: T0, vestiaire: T0, ebay: T0 } };
  const m = await P.monde({ url: 'https://www.vinted.fr/member/111', store: st });
  const V = String(m.f.ctx.chrome.runtime.getManifest().version || '');
  await m.f.ctx.chrome.storage.local.set({ vrmVersionServie: { v: V, at: T0 } });
  const fe = m.f.ctx.fetch;
  m.f.ctx.fetch = (u, o) => {
    if (/\/auth\/v1\/token/.test(String(u))) return Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/json' }, text: async () => '{}', json: async () => ({ access_token: 'jeton.neuf', refresh_token: 'r2', expires_in: 3600, user: { id: P.OWNER } }) });
    if (/extension-version\.json/.test(String(u))) return Promise.resolve({ ok: true, status: 200, headers: { get: () => 'application/json' }, json: async () => ({ version: V }) });
    return fe(u, o);
  };
  m.f.ctx.activeAccountId = async () => P.UID;
  m.f.ctx.profilIdRange = async () => PID;
  m.f.ctx.commandesParServeur = async () => 'absent';
  return m;
}
const CFG = { largeur: 1512, hauteur: 900, robot: true, corps: PAGE, url: 'https://www.vinted.fr/member/111' };
const VUES = [{ nom: '1512', largeur: 1512, hauteur: 900 }, { nom: '390-orion', largeur: 390, hauteur: 844, mobile: true, orion: true }, { nom: '390-sombre', largeur: 390, hauteur: 844, mobile: true, scheme: 'dark' }, { nom: '1512-en', largeur: 1512, hauteur: 900, langue: 'en' }];

(async () => {
  const nav = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--use-angle=swiftshader', '--no-sandbox', '--no-proxy-server'] });
  try {
    for (const V of VUES) {
      console.log(`\n── ${V.nom}`);
      const en = V.langue === 'en';
      const m = await monde(); const t = await P.ouvrir(nav, m, Object.assign({}, CFG, V));
      try {
        await ecouter(t.pg, 4000);   // « Allumé sur Vinted · shop_sophie »
        const d0 = [0, 1, 2, 3, 4, 5].map((k) => annonce(k));
        await m.f.ctx.storeHarvest('www.vinted.fr', 'listings', PID, dressing(d0));
        await m.f.ctx.storeHarvest('www.vinted.fr', 'orders_sold', '', ventes([vente(93001, 'Puma Suede', 40, new Date(Date.now() - 3 * 864e5).toISOString())]));
        // le point de départ (dit une fois) : attendu jusqu'à ce qu'il soit dit puis fini — la page peut parler encore de « Allumé »
        const depart = en ? /^Read, in VRM/ : /^Lu, dans VRM/;
        let vuDepart = false; const finD = Date.now() + 15000;
        while (Date.now() < finD) { const e = await t.pg.evaluate(LIRE).catch(() => null); if (e && e.parle && depart.test(e.dit)) { vuDepart = true; break; } await t.pg.waitForTimeout(70); }
        dit(vuDepart, `D0 ${V.nom} : la 1re lecture (point de départ) est dite`);
        const finS = Date.now() + 12000;
        while (Date.now() < finS) { const e = await t.pg.evaluate(LIRE).catch(() => null); if (!e || !e.parle) break; await t.pg.waitForTimeout(70); }
        await t.pg.waitForTimeout(400);
        for (let i = 0; i < 5; i++) await m.f.ctx.storeHarvest('www.vinted.fr', 'listings', PID, dressing(d0));
        const redit = await ecouter(t.pg, 3000);
        dit(redit.length === 0, `D1 ${V.nom} : la même lecture relue 5 fois ⇒ rien n'est redit`, JSON.stringify(redit));
        // D2 une annonce passée en pause
        await m.f.ctx.storeHarvest('www.vinted.fr', 'listings', PID, dressing(d0.map((a) => (a.id === 710001 ? Object.assign({}, a, { is_hidden: true }) : a))));
        const p2 = en ? '1 listing paused: Asics Gel-Kayano 14' : '1 annonce passée en pause : Asics Gel-Kayano 14';
        const e2 = await attendreDit(t.pg, p2);
        dit(!!e2, `D2 ${V.nom} : « ${p2} »`, JSON.stringify(await t.pg.evaluate(LIRE)));
        await t.pg.waitForTimeout(300); await photo(t.pg, `d2-${V.nom}-pause`);
        await ecouter(t.pg, 2500);
        // D3 une nouvelle vente
        await m.f.ctx.storeHarvest('www.vinted.fr', 'orders_sold', '', ventes([vente(93002, 'Nike Air Max 90', 45, new Date(Date.now() - 5 * 60000).toISOString()), vente(93001, 'Puma Suede', 40, new Date(Date.now() - 3 * 864e5).toISOString())]));
        const p3 = en ? '1 new sale: Nike Air Max 90, €45' : '1 nouvelle vente : Nike Air Max 90, 45 €';
        const e3 = await attendreDit(t.pg, p3);
        dit(!!e3, `D3 ${V.nom} : « ${p3} »`, JSON.stringify(await t.pg.evaluate(LIRE)));
        await t.pg.waitForTimeout(300); await photo(t.pg, `d3-${V.nom}-vente`);
        dit(t.erreurs.length === 0, `${V.nom} : aucune erreur de page`, t.erreurs.join(' | '));
      } finally { await t.fermer(); }
    }
  } finally { await nav.close(); }
  console.log(`\n${ko ? '❌' : '✅'} robot-differences-page : ${ok} vert(s), ${ko} rouge(s) — images : ${SORTIE}`);
  process.exit(ko ? 1 : 0);
})();
